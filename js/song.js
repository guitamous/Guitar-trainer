/*
 * song.js — 작곡 모드의 곡 모델 (화면 없이 돈다)
 *  - 곡 = 마디를 한 줄로 늘어놓은 것. 마디 = 코드 칸 1~4개(박을 더하면 4박). 칸마다 코드·박·목표음(지판 자리)
 *  - 코드 넣고 고치기는 진행 편집 초안(Draft)을 그대로 쓴다: 근음·종류·박 나누기·칸/마디 지우기·글 입력·되돌리기.
 *    목표음은 칸(slot)에 target으로 붙어서 마디를 지우거나 복사하면 같이 지워지고 복사된다. 되돌리기에도 들어간다
 *  - 범위(마디 a~b): 복사 → 끼워넣기·덮어쓰기, 마디 지우기, 목표음 지우기, 조옮김
 *  - 칸 번호 i: 앞에서부터 센 칸 (0 ~ length-1). length 자리는 끝의 '코드 붙이기' 자리
 *  - 곡마다 그루브(템포·드럼 설정)를 들고 다닌다: groove = { bpm, drums, click, drumPattern, drumSwing, drumFill, drumComp, drumHuman, drumCustom? }
 *    되돌리기에는 들어가지 않는다 (코드·목표음만)
 *  - 내 곡은 이 브라우저에 (예전 '내 라인'은 처음 한 번 곡으로 옮긴다)
 *  - 솔로 잇기 (2026-12-03, solo.js): 칸에 solo = { p, a, r, x, v } (예비 동작 · 착지 · 리듬 · 앞당김 · 몇 번째 모양).
 *    그 칸 목표음에서 다음 목표음까지 잇는 방법. 목표음을 지우면 같이 지운다(다른 자리로 바꿔 찍으면 그대로). 곡 JSON에는 칸마다 o
 *  - 멜로디 (2026-12-10 밤, 프리 모드의 [멜로디 찍기]): tune = { bars: [마디마다 음 글], places: [마디마다 누른 자리] }. 아래 cleanTune.
 *    마디를 지우거나 끼우면 같은 마디를 따라가고, 조옮김하면 같이 옮긴다. 곡 JSON의 tune, 되돌리기에도 들어간다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const FB = () => TT.fretboard;
  const LN = () => TT.lines;
  const Draft = TT.Draft;
  const mod = (n, m) => ((n % m) + m) % m;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const samePlace = (a, b) => !!a && !!b && a.string === b.string && a.fret === b.fret;
  const copyPlace = (p) => (p ? { string: p.string, fret: p.fret } : null);
  // 솔로 잇기: solo.js가 아는 값만 (모르는 값 · solo.js가 없으면 버린다)
  const cleanSolo = (o) => (o && TT.solo ? TT.solo.cleanPick(o) : null);
  // 잇기: 조합 { p, a, r, x, v } 또는 고정 잇기 { f, id } (클리셰 라인을 놓은 잇기, solo.js cleanFixed)
  const copySolo = (o) => (!o ? null : o.k === 'run' ? { k: 'run', tl: o.tl, mat: o.mat, rh: o.rh, sq: o.sq, dir: o.dir } : o.f ? Object.assign({ f: o.f.map((e) => e.slice()), id: o.id || null }, Number.isInteger(o.n) ? { n: o.n } : {}) : { p: o.p, a: o.a, r: o.r, x: o.x ? 1 : 0, v: o.v | 0 });
  const sameSolo = (a, b) => (!a && !b) || (!!a && !!b && (a.f || b.f || a.k || b.k ? JSON.stringify(copySolo(a)) === JSON.stringify(copySolo(b))
    : a.p === b.p && a.a === b.a && a.r === b.r && !!a.x === !!b.x && (a.v | 0) === (b.v | 0)));

  // 같은 줄에서 반음 수만큼 옮긴 자리 (프렛을 벗어나면 가까운 다른 줄, 지판 밖이면 옥타브를 바꿔서)
  // 조옮김 반음 수 → 목표음을 옮길 반음 수 (가까운 쪽 −5~+5. 트라이톤은 출발 키의 으뜸음이 C~F면 아래로, G♭~B면 위로)
  function nearShift(fromPc, semis) {
    let sh = mod(semis, 12);
    if (sh > 6) sh -= 12;
    if (sh === 6 && fromPc <= 5) sh = -6;
    return sh;
  }
  function shiftPlace(p, semis) {
    if (!p || !semis) return copyPlace(p);
    const lo = FB().midiAt(6, 0);
    const hi = FB().midiAt(1, FB().MAX_FRET);
    let m = FB().midiAt(p.string, p.fret) + semis;
    while (m < lo) m += 12;
    while (m > hi) m -= 12;
    const f = p.fret + (m - FB().midiAt(p.string, p.fret));
    if (f >= 0 && f <= FB().MAX_FRET) return { string: p.string, fret: f };
    return LN().closestPlace(m, p);
  }
  /* 곡의 멜로디 (2026-12-10 밤): 사용자: "메인 멜로디 작성해 놓고 테마와 가깝게 치기와 멀게 치기를 섞어서 재밌게 노는 거야"
   *  (그 놀이는 나중에 잼 파트너에 붙인다. 먼저 사용자가 지판으로 멜로디를 찍어 곡에 적어 두는 것부터: app.js의 tune…)
   *  tune = { bars: [마디마다 음 글], places: [마디마다 [[줄, 프렛] | null, …]] } 또는 null (음이 하나도 없으면 null)
   *   - 음 글은 학습 모드의 라인 글과 같다 (licks.js parseNotes): 음이름옥타브:길이(16분 칸 수: 8분 2 · 4분 4), 쉼표 r:길이,
   *     앞 마디에서 이어 끄는 음은 ~음:길이, 셋잇단 3(음 음 음):4. 마디마다 16칸. 예: 'C5:6 B4:2 A4:4 G4:4'
   *   - places: 그 마디에서 시작하는 음마다 지판을 누른 자리 (글로 고친 음은 null: 앱이 자리를 고른다)
   *  마디 수는 늘 곡의 마디 수와 같다 (모자라면 쉼표 마디 'r:16'). 마디를 지우거나 끼우면 같은 마디(객체)를 따라간다 (syncTune) */
  const REST_BAR = 'r:16';
  const TUNE_LO = 40; // E2: 6번줄 개방 (licks.js LO와 같다)
  const TUNE_HI = 79; // G5: 1번줄 15프렛
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const NOTE_RE = /(^|[\s|~(])([A-G](?:#|b|♯|♭)?-?\d)(?=[:\s)])/g; // 글 속 음이름 (licks.js shiftText와 같다)
  const HAS_NOTE = /(^|[\s(])[A-G](?:#|b|♯|♭)?-?\d(?=[:\s)])/; // 새로 치는 음이 있는 마디 (이어 끄는 ~음은 빼고)
  function midiOfName(nm) {
    const m = /^([A-G])(#|b|♯|♭)?(-?\d)$/.exec(nm);
    if (!m) return null;
    return (Number(m[3]) + 1) * 12 + LETTER[m[1]] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0);
  }
  const nameOfMidi = (m) => NOTE_NAMES[mod(m, 12)] + (Math.floor(m / 12) - 1);
  const tuneMidis = (t) => { const out = []; t.bars.forEach((b) => b.replace(NOTE_RE, (m0, pre, nm) => { out.push(midiOfName(nm)); return m0; })); return out.filter((m) => m != null); };
  const shiftNames = (text, d) => text.replace(NOTE_RE, (m0, pre, nm) => { const m = midiOfName(nm); return m == null ? m0 : pre + nameOfMidi(m + d); });
  // 멜로디 다듬기: nBars마디로 맞추고(모자라면 쉼표 마디), 자리는 지판 안의 것만. 음이 하나도 없으면 null
  function cleanTune(t, nBars) {
    if (!t || typeof t !== 'object' || !Array.isArray(t.bars)) return null;
    const n = Number.isInteger(nBars) ? nBars : t.bars.length;
    const bars = [];
    const places = [];
    for (let i = 0; i < n; i++) {
      const b = t.bars[i];
      bars.push(typeof b === 'string' && b.trim() ? b.replace(/\s+/g, ' ').trim().slice(0, 400) : REST_BAR);
      const row = Array.isArray(t.places) && Array.isArray(t.places[i]) ? t.places[i] : [];
      places.push(row.slice(0, 64).map((x) => (Array.isArray(x) && LN().validPlace({ string: x[0], fret: x[1] }) ? [x[0], x[1]] : null)));
    }
    return bars.some((b) => HAS_NOTE.test(b)) ? { bars, places } : null;
  }
  // tAuto: 솔로 전체가 고른 도수로 찍은 목표음 (다시 만들 때 새 도수로 바꾼다. 지판에서 직접 찍으면 false)
  const slotOfChord = (ch, beats, target = null, solo = null, tAuto = false) => ({
    root: { letter: ch.root.letter, acc: ch.root.acc }, quality: ch.quality, beats,
    tail: ch.tail, bass: ch.bass, autoQ: false, target: copyPlace(target), solo: copySolo(solo), tAuto: !!target && !!tAuto,
  });

  class Song extends Draft {
    constructor(opts = {}) {
      super(opts);
      this.clip = null;      // 복사해 둔 마디들
      this.groove = null;    // 템포·드럼 (app이 정하고 읽는다)
      this.anchor = Object.assign({}, LN().DEFAULT_ANCHOR);
      this._keyCache = { sig: '', keys: [] };
      this.soloPlan = null;  // 솔로 전체의 계획 (solo.js cleanPlan: 길이 · 형식 · 프레이즈 · 잠금 · 프레이즈마다 바꾼 것)
      this.tune = null;      // 이 곡의 멜로디 (cleanTune)
      this.std = null;       // 스탠더드에서 시작한 곡이면 그 id (presets.js, 12-15 밤): 이 컴퓨터에 테마가 있으면 잼 파트너가 친다. 멜로디는 곡에 안 넣는다 (저작권)
    }
    /* 되돌리기에는 곡 이름과 '내 곡에 저장한 곡인가'도 넣는다: 내 곡을 불러오거나 새 곡을 시작한 뒤 되돌리면
     * 내용만 앞 곡으로 돌아가고 이름은 불러온 곡으로 남아서, 저장(Ctrl+S)하면 불러온 곡을 앞 곡 내용으로 덮어썼다 */
    // 지판 기준 자리(anchor: 다음 목표음 · 목표음 도우미가 가까운 자리를 찾는 곳)도 같이: 되돌린 목표음 자리에서 이어 가지 않게
    // 곡의 표(sid: app이 곡을 새로 시작하거나 불러올 때 붙인다)도 같이: 불러오기 너머로 되돌린 곡의 솔로를 저장할 때 다른 곡의 라인을 고치지 않게
    _state() { return Object.assign(super._state(), { name: this.name, saved: !!this.saved, anchor: copyPlace(this.anchor), sid: this.sid, plan: this.soloPlan ? clone(this.soloPlan) : null, tune: this.tune ? clone(this.tune) : null, std: this.std || null }); }
    /* 솔로 전체의 계획은 마디 번호로 잠금 · 프레이즈마다 바꾼 것을 적는다. 계획을 둘 때의 마디들(_planBars)을 같이 두고,
     * 마디를 지우거나 끼우거나 옮기면(syncPlan) 같은 마디(객체)가 간 자리로 번호를 옮긴다. 없어진 마디의 것은 버린다 (덮어쓴 마디도).
     * 곡이 비면 계획도 없앤다. 글로 고치기(setText)는 칸 자리대로 목표음을 남기니까 계획도 자리대로 (Song.setText) */
    get soloPlan() { return this._plan || null; }
    set soloPlan(p) { this._plan = p || null; this._planBars = this.bars ? this.bars.slice() : []; }
    syncPlan() {
      const pb = this._planBars || [];
      if (pb.length === this.bars.length && pb.every((b, i) => b === this.bars[i])) return false;
      const p = this._plan;
      if (p && !this.bars.length) this._plan = null;
      else if (p) {
        const to = (b) => (pb[b] ? this.bars.indexOf(pb[b]) : -1);
        const locks = [...new Set((p.locks || []).map(to).filter((b) => b >= 0))].sort((x, y) => x - y);
        const over = {};
        Object.keys(p.over || {}).forEach((k) => { const nb = to(Number(k)); if (nb >= 0) over[nb] = p.over[k]; });
        const licks = (p.licks || []).map((l) => Object.assign({}, l, { a: to(l.a) })).filter((l) => l.a >= 0);
        this._plan = Object.assign({}, p, { locks, over, licks });
      }
      this._planBars = this.bars.slice();
      return true;
    }
    _load(st) {
      super._load(st);
      if ('name' in st) this.name = st.name;
      if ('saved' in st) this.saved = st.saved;
      if (st.anchor) this.anchor = copyPlace(st.anchor);
      if ('sid' in st) this.sid = st.sid;
      if ('plan' in st) this.soloPlan = st.plan ? clone(st.plan) : null;
      if ('tune' in st) this.tune = st.tune ? clone(st.tune) : null;
      if ('std' in st) this.std = st.std || null;
    }

    /* ---------- 멜로디 (cleanTune) ----------
     * 마디마다 글 · 자리로 적는다. 두었을 때의 마디들(_tuneBars)을 같이 두고, 마디를 지우거나 끼우면 같은 마디(객체)의 멜로디가 그 자리로 간다.
     * 바꿔 끼운 마디(박 나누기 · 덮어쓰기는 마디를 새로 만든다)는 앞뒤 남은 마디 사이의 빈칸 수가 그대로면 자리대로 둔다.
     * 곡을 통째로 새로 만들었으면(글로 고치기) 자리대로. 새로 생긴 마디는 쉼표 마디. 앞 마디가 바뀌어 이어 끌 음이 없어진 ~음은 새로 치는 음으로 */
    get tune() { this.syncTune(); return this._tune; }
    set tune(t) { this._tune = cleanTune(t, this.bars ? this.bars.length : 0); this._tuneBars = this.bars ? this.bars.slice() : []; }
    syncTune() {
      const old = this._tuneBars || [];
      const now = this.bars || [];
      if (old.length === now.length && old.every((b, i) => b === now[i])) return false;
      this._tuneBars = now.slice();
      const t = this._tune;
      if (!t) return false;
      const n = now.length;
      const at = now.map((b) => old.indexOf(b)); // 새 마디 → 옛 마디 번호 (없으면 -1)
      if (!at.some((x) => x >= 0)) at.forEach((x, i) => { at[i] = i < old.length ? i : -1; });
      else {
        for (let i = 0; i < n;) {
          if (at[i] >= 0) { i++; continue; }
          let j = i;
          while (j < n && at[j] < 0) j++;
          const p = i > 0 ? at[i - 1] : -1;
          const q = j < n ? at[j] : old.length;
          if (q - p - 1 === j - i) for (let k = i; k < j; k++) at[k] = p + 1 + (k - i);
          i = j;
        }
      }
      const bars = [];
      const places = [];
      at.forEach((o, i) => {
        if (o < 0 || o >= t.bars.length) { bars.push(REST_BAR); places.push([]); return; }
        let b = t.bars[o];
        const row = (t.places[o] || []).slice();
        if (/^~/.test(b) && !(i > 0 && at[i - 1] === o - 1)) { b = b.replace(/^~/, ''); row.unshift(null); }
        bars.push(b);
        places.push(row);
      });
      this._tune = cleanTune({ bars, places }, n);
      return true;
    }
    // 멜로디 바꾸기 (되돌리기 한 번). t: { bars, places } 또는 null. 바뀌었으면 true
    //  record: false면 되돌리기에 안 남긴다 (박자 경계를 끄는 동안 미리 보기: 놓을 때 한 번만 남긴다)
    setTune(t, { record = true } = {}) {
      const next = cleanTune(t, this.bars.length);
      if (JSON.stringify(next) === JSON.stringify(this.tune)) return false;
      if (record) this._record();
      this.tune = next;
      return true;
    }
    // 멜로디를 d반음 옮긴다 (지판 밖으로 나가는 음이 생기면 옥타브째 반대쪽으로). 누른 자리도 같이. 되돌리기 기록은 부르는 쪽이
    _shiftTune(d) {
      const t = this.tune;
      if (!t || !d) return;
      const ms = tuneMidis(t);
      const lo = Math.min(...ms);
      const hi = Math.max(...ms);
      const ok = [d, d - 12, d + 12].filter((x) => lo + x >= TUNE_LO && hi + x <= TUNE_HI).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
      const sh = ok.length ? ok[0] : d;
      const place = (p) => { const q = shiftPlace({ string: p[0], fret: p[1] }, sh); return q ? [q.string, q.fret] : null; };
      this._tune = { bars: t.bars.map((b) => shiftNames(b, sh)), places: t.places.map((row) => row.map((p) => (p ? place(p) : null))) };
    }

    // 여러 가지를 한 번에 고치기 (되돌리기 한 번): fn 안의 고치기는 되돌리기를 따로 쌓지 않는다. 아무것도 안 바뀌었으면 false (쌓은 것도 뺀다)
    batch(fn) {
      const before = JSON.stringify(this._state());
      const redo = this.redoStack.slice();
      this._record();
      this._record = () => {};
      let r;
      try { r = fn(); } finally { delete this._record; }
      if (JSON.stringify(this._state()) === before) { this.undoStack.pop(); this.redoStack = redo; return false; }
      return r === undefined ? true : r;
    }

    // ---------- 칸 번호 ----------
    _flat() {
      const out = [];
      this.bars.forEach((bar, bi) => bar.forEach((s, si) => out.push({ bar: bi, slot: si, s })));
      return out;
    }
    get length() { return this.bars.reduce((n, b) => n + b.length, 0); }
    get barsTotal() { return this.bars.length; }
    get loops() { return 1; }
    // 칸 번호 → { bar, slot } (length면 끝 자리)
    posOf(i) {
      const f = this._flat();
      if (i >= f.length || i < 0) return { bar: this.bars.length, slot: 0 };
      return { bar: f[i].bar, slot: f[i].slot };
    }
    indexOf(bar, slot = 0) {
      if (bar >= this.bars.length) return this.length;
      let n = 0;
      for (let b = 0; b < bar; b++) n += this.bars[b].length;
      return n + Math.min(slot, this.bars[bar].length - 1);
    }
    get curIndex() { return this.indexOf(this.cur.bar, this.cur.slot); }
    selectIndex(i) { const p = this.posOf(i); this.select(p.bar, p.slot); }
    // 마디 b의 칸 번호 범위 [first, last]
    barSlots(b) { const first = this.indexOf(b, 0); return [first, first + this.bars[b].length - 1]; }

    // 칸마다 그 자리의 키 (잠깐 다른 키로 가는 곳). 코드가 바뀌면 다시 센다
    localKey(i) {
      const chords = this._flat().map((x) => this.chord(x.s));
      const sig = `${this.key.pc}:${this.key.mode}|${chords.map((c) => c.ascii).join(' ')}`;
      if (this._keyCache.sig !== sig) this._keyCache = { sig, keys: LN().localKeys(chords, this.key) };
      return this._keyCache.keys[i];
    }
    // 칸 하나 (화면용). 타겟 라인의 slot(i)과 같은 모양 (이름이 다른 건 Draft의 slot = 고른 칸과 겹치지 않게)
    view(i) {
      const f = this._flat();
      const x = f[mod(i, f.length)];
      const chord = this.chord(x.s);
      const t = x.s.target;
      const midi = t ? FB().midiAt(t.string, t.fret) : null;
      const k = mod(i, f.length);
      return {
        i: k, loop: 0, baseIndex: k, beats: x.s.beats, bar: x.bar, barInLoop: x.bar, slotInBar: x.slot,
        chord, baseChord: chord, changed: false, key: this.localKey(k),
        target: t ? { string: t.string, fret: t.fret, midi, pc: mod(midi, 12) } : null,
      };
    }
    get filled() { return this._flat().filter((x) => x.s.target).length; }
    get changedCount() { return 0; }
    // 곡은 이어서 돌 수 있어서 0번 칸 앞은 마지막 칸
    prevTarget(i) {
      const f = this._flat();
      for (let d = 1; d < f.length; d++) {
        const x = f[mod(i - d, f.length)];
        if (x.s.target) return { i: mod(i - d, f.length), place: x.s.target };
      }
      return null;
    }
    nextTarget(i) {
      const f = this._flat();
      for (let d = 1; d < f.length; d++) {
        const x = f[mod(i + d, f.length)];
        if (x.s.target) return { i: mod(i + d, f.length), place: x.s.target };
      }
      return null;
    }

    // ---------- 목표음 ----------
    setTarget(i, place) {
      if (!LN().validPlace(place)) return false;
      const x = this._flat()[i];
      if (!x || samePlace(x.s.target, place)) return false;
      this._record();
      const midi = (p) => (p ? TT.fretboard.midiAt(p.string, p.fret) : null);
      if (x.s.solo && x.s.solo.f && midi(x.s.target) !== midi(place)) x.s.solo = null; // 클리셰(고정) 잇기는 그 음에서만: 음높이가 바뀌면 뺀다
      x.s.target = copyPlace(place);
      x.s.tAuto = false;
      this.anchor = copyPlace(place);
      return true;
    }
    // 목표음을 지우면 그 칸에서 시작하는 솔로 잇기도 지운다 (잇기는 A에서 시작한다: 나중에 새로 찍은 목표음에 옛 잇기가 살아나지 않게)
    clearTarget(i) {
      const x = this._flat()[i];
      if (!x || !x.s.target) return false;
      this._record();
      x.s.target = null;
      x.s.solo = null;
      x.s.tAuto = false;
      return true;
    }
    clearAll() { return this.clearTargets(0, this.bars.length - 1) > 0; }
    // 여러 칸의 목표음을 한 번에 (되돌리기 한 번): list = [{ i, place }]. 바꾼 칸 수. auto: 고른 도수로 앱이 찍은 것
    setTargets(list, { auto = false } = {}) {
      const f = this._flat();
      const ok = (list || []).filter((x) => x && f[x.i] && LN().validPlace(x.place) && (!samePlace(f[x.i].s.target, x.place) || !!f[x.i].s.tAuto !== !!auto));
      if (!ok.length) return 0;
      this._record();
      ok.forEach((x) => { f[x.i].s.target = copyPlace(x.place); f[x.i].s.tAuto = !!auto; });
      this.anchor = copyPlace(ok[ok.length - 1].place);
      return ok.length;
    }

    // ---------- 솔로 잇기 ----------
    soloOf(i) { const x = this._flat()[i]; return x && x.s.solo ? copySolo(x.s.solo) : null; }
    get soloCount() { return this._flat().filter((x) => x.s.solo).length; }
    // 칸 i의 잇기를 정한다 (null이면 비운다). 바뀌었으면 true (되돌리기 한 번)
    setSolo(i, pick) {
      const x = this._flat()[i];
      const o = pick == null ? null : cleanSolo(pick);
      if (!x || (pick != null && !o) || sameSolo(x.s.solo, o)) return false;
      this._record();
      x.s.solo = o;
      return true;
    }
    // 여러 칸 한 번에 (되돌리기 한 번): list = [{ i, pick | null }]. 바꾼 칸 수
    setSolos(list) {
      const f = this._flat();
      const ch = [];
      (list || []).forEach((y) => {
        if (!y || !f[y.i]) return;
        const o = y.pick == null ? null : cleanSolo(y.pick);
        if ((y.pick != null && !o) || sameSolo(f[y.i].s.solo, o)) return;
        ch.push({ s: f[y.i].s, o });
      });
      if (!ch.length) return 0;
      this._record();
      ch.forEach((y) => { y.s.solo = y.o; });
      return ch.length;
    }
    // 모두 비우기. 비운 칸 수
    clearSolos() {
      const has = this._flat().filter((x) => x.s.solo);
      if (!has.length) return 0;
      this._record();
      has.forEach((x) => { x.s.solo = null; });
      return has.length;
    }

    // ---------- 초안 동작에 목표음 지키기 ----------
    // 근음: 그 칸을 새 코드로 바꿔도 목표음 자리는 그대로 (도수만 새 코드 기준으로)
    setRoot(spell) {
      let pos = this.cur;
      if (this.justFilled) { const p = this._positions(); pos = p[Math.min(p.length - 1, this._index() + 1)]; }
      const was = pos.bar < this.bars.length ? this.bars[pos.bar][pos.slot] : null;
      const old = was ? was.target || null : null;
      const oldSolo = was ? was.solo || null : null;
      const oldAuto = !!(was && was.tAuto);
      super.setRoot(spell);
      const s = this.slot;
      if (s) { s.target = copyPlace(old); s.solo = copySolo(oldSolo); s.tAuto = !!old && oldAuto; }
      return true;
    }
    // 박 나누기: 늘어난 칸은 목표음 없이
    setPattern(pattern) {
      const bar = this.bars[this.cur.bar];
      const old = bar ? bar.length : 0;
      if (!super.setPattern(pattern)) return false;
      this.bars[this.cur.bar].forEach((s, i) => { if (i >= old) { s.target = null; s.solo = null; s.tAuto = false; } });
      return true;
    }
    // 글로 바꾸기: 칸 순서대로 목표음 · 솔로 잇기를 그대로 (칸이 줄면 뒤쪽은 버린다)
    setText(text) {
      const keep = this._flat().map((x) => ({ t: copyPlace(x.s.target), o: copySolo(x.s.solo), a: !!x.s.tAuto }));
      this.syncPlan();
      const keepT = this.tune; // 멜로디도 마디 자리대로
      const r = super.setText(text);
      if (r.ok && !r.same) {
        this._flat().forEach((x, i) => { x.s.target = keep[i] ? keep[i].t : null; x.s.solo = keep[i] ? keep[i].o : null; x.s.tAuto = !!(keep[i] && keep[i].t && keep[i].a); });
        const p = this._plan; // 계획도 자리대로 (새 길이 밖의 잠금 · 바꾼 것은 버린다)
        const n = this.bars.length;
        if (p) this._plan = n ? Object.assign({}, p, { locks: p.locks.filter((b) => b < n), over: Object.fromEntries(Object.entries(p.over || {}).filter(([k]) => Number(k) < n)), licks: (p.licks || []).filter((l) => l.a < n) }) : null;
        this._planBars = this.bars.slice();
        this.tune = keepT;
      }
      return r;
    }
    /* 곡 전체 조옮김 (코드와 목표음 같이). 목표음은 가까운 쪽으로 (−5~+5반음).
     * 트라이톤(±6)은 위·아래가 같아서 키로 정한다: 출발 키의 으뜸음이 C~F면 아래로, G♭~B면 위로.
     * 그래야 C → G♭ → C(아래로 6, 위로 6)처럼 오가도 늘 제자리 (lastShift: 목표음을 실제로 옮긴 반음 수) */
    transpose(semis) {
      const fromPc = mod(this.key.pc, 12);
      if (!super.transpose(semis)) return false;
      const sh = nearShift(fromPc, semis);
      this.lastShift = sh;
      this.bars.forEach((bar) => bar.forEach((s) => { s.target = shiftPlace(s.target, sh); }));
      this._shiftTune(sh); // 멜로디도 같은 쪽으로
      return true;
    }
    // 진행을 가져와서 시작 (목표음 없이. 되돌리기로 돌아갈 수 있다)
    loadProgression({ text, key, name }) {
      const r = this.load({ text, key, name });
      if (r.ok) { this.melody = null; this.soloPlan = null; this.tune = null; this.std = null; } // 다른 곡: 앞 곡의 솔로 계획 · 멜로디를 가져오지 않는다 (스탠더드면 app이 std를 다시 붙인다)
      return r;
    }
    // 새 빈 곡 (키는 그대로)
    reset(name = '') {
      if (!this.bars.length && !name) return false;
      this._record();
      this.bars = [];
      this.melody = null;
      this.soloPlan = null;
      this.tune = null;
      this.std = null;
      this.name = name;
      this.cur = { bar: 0, slot: 0 };
      this.justFilled = false;
      return true;
    }

    // ---------- 목표음 먼저 → 코드 ----------
    // 끝에 한 마디(4박) 붙이기: 코드와 목표음. 고른 칸은 다시 끝 자리 (다음 음을 바로 찍게)
    appendChord(chord, target = null) {
      if (!chord) return false;
      this._record();
      this.bars.push([slotOfChord(chord, 4, target)]);
      this.cur = { bar: this.bars.length, slot: 0 };
      this.justFilled = false;
      if (target) this.anchor = copyPlace(target);
      return true;
    }
    // 끝에 여러 마디를 한 번에 (세트로 붙이기): list = [{ chord, target, beats(4 또는 2, 없으면 4) }].
    //  박을 더해 4가 되는 곳마다 마디를 나눈다 (2·2면 한 마디에 두 칸). 되돌리기 한 번에 다 돌아간다
    appendChords(list) {
      if (!list || !list.length || list.some((x) => !x || !x.chord)) return false;
      const bars = [];
      let fill = 4;
      for (const x of list) {
        const b = x.beats || 4;
        if (fill === 4) { bars.push([]); fill = 0; }
        if (fill + b > 4) return false;
        bars[bars.length - 1].push(slotOfChord(x.chord, b, x.target || null));
        fill += b;
      }
      if (fill !== 4) return false;
      this._record();
      bars.forEach((bar) => this.bars.push(bar));
      this.cur = { bar: this.bars.length, slot: 0 };
      this.justFilled = false;
      const last = list.slice().reverse().find((x) => x.target);
      if (last) this.anchor = copyPlace(last.target);
      return true;
    }
    // 칸 i의 코드만 바꾸기 (박·목표음은 그대로): 같은 음을 다른 코드로 들어 보기
    setSlotChord(i, chord) {
      const x = this._flat()[i];
      if (!x || !chord || this.chord(x.s).ascii === chord.ascii) return false;
      this._record();
      this.bars[x.bar][x.slot] = slotOfChord(chord, x.s.beats, x.s.target, x.s.solo, x.s.tAuto);
      return true;
    }

    // 앱이 고른 도수로 찍은 목표음(tAuto) 지우기: 솔로 전체를 새 도수로 다시 만들 때. keep(마디)가 참인 마디(잠근 프레이즈)는 그대로. 지운 칸 수
    clearAutoTargets(keep = () => false) {
      const f = this._flat().filter((x, i) => x.s.tAuto && x.s.target && !keep(x.bar, i));
      if (!f.length) return 0;
      this._record();
      f.forEach((x) => { x.s.target = null; x.s.solo = null; x.s.tAuto = false; });
      return f.length;
    }
    // 곡 길이를 len마디로 (솔로 전체의 길이): 앞에서부터 되풀이해 늘리거나 뒤를 자른다. 늘린 마디는 코드 · 목표음까지 복사, 잇기는 비운다
    repeatTo(len) {
      const n = this.bars.length;
      if (!n || !Number.isInteger(len) || len < 1 || len === n) return false;
      this._record();
      if (len < n) this.bars = this.bars.slice(0, len);
      else for (let b = n; b < len; b++) this.bars.push(this.bars[b % n].map((s) => Object.assign(clone(s), { solo: null })));
      this.cur = { bar: Math.min(this.cur.bar, this.bars.length - 1), slot: 0 }; // 끝 자리(코드 붙이기)가 아니라 마지막 마디로 (솔로 탭에는 끝 자리가 없다)
      this.justFilled = false;
      return true;
    }

    // ---------- 범위 (마디 a~b) ----------
    _span(a, b) {
      const n = this.bars.length;
      if (!n) return null;
      const lo = Math.max(0, Math.min(a, b));
      const hi = Math.min(n - 1, Math.max(a, b));
      return lo <= hi ? [lo, hi] : null;
    }
    copyBars(a, b) {
      const sp = this._span(a, b);
      if (!sp) return 0;
      this.clip = clone(this.bars.slice(sp[0], sp[1] + 1));
      return this.clip.length;
    }
    // 복사한 마디를 마디 at 앞에 끼워넣기 (at = 마디 수면 끝에). 붙인 첫 마디를 고른다
    pasteInsert(at) {
      if (!this.clip || !this.clip.length) return false;
      const i = Math.max(0, Math.min(this.bars.length, at));
      this._record();
      this.bars.splice(i, 0, ...clone(this.clip));
      this.cur = { bar: i, slot: 0 };
      this.justFilled = false;
      return true;
    }
    // 마디 at부터 덮어쓰기 (끝을 넘으면 늘어난다)
    pasteOver(at) {
      if (!this.clip || !this.clip.length) return false;
      const i = Math.max(0, Math.min(this.bars.length, at));
      this._record();
      this.bars.splice(i, Math.min(this.clip.length, this.bars.length - i), ...clone(this.clip));
      this.cur = { bar: i, slot: 0 };
      this.justFilled = false;
      return true;
    }
    deleteBars(a, b) {
      const sp = this._span(a, b);
      if (!sp) return false;
      this._record();
      this.bars.splice(sp[0], sp[1] - sp[0] + 1);
      this.cur = { bar: Math.min(sp[0], this.bars.length), slot: 0 };
      this.justFilled = false;
      return true;
    }
    // 목표음만 지우기 (코드는 그대로, 그 칸에서 시작하는 솔로 잇기는 같이). 지운 칸 수
    clearTargets(a, b) {
      const sp = this._span(a, b);
      if (!sp) return 0;
      let n = 0;
      for (let bi = sp[0]; bi <= sp[1]; bi++) this.bars[bi].forEach((s) => { if (s.target) n++; });
      if (!n) return 0;
      this._record();
      for (let bi = sp[0]; bi <= sp[1]; bi++) this.bars[bi].forEach((s) => { s.target = null; s.solo = null; s.tAuto = false; });
      return n;
    }
    // 마디 a~b만 반음 단위로 옮기기 (코드와 목표음). 곡의 키는 그대로
    transposeBars(a, b, semis) {
      const sp = this._span(a, b);
      if (!sp || !semis) return false;
      this._record();
      const from = this.key;
      const to = { pc: mod(from.pc + semis, 12), mode: from.mode };
      for (let bi = sp[0]; bi <= sp[1]; bi++) {
        this.bars[bi].forEach((s) => {
          s.root = TH().transposeRoot(s.root, s.quality, from, to);
          const ch = TH().flatIfSubV(TH().makeChord(s.root, s.quality), to);
          if (ch.root.letter !== TH().simplifyRoot(s.root).letter) s.root = { letter: ch.root.letter, acc: ch.root.acc };
          if (s.bass) s.bass = TH().transposeSpell(s.bass, from, to);
          s.target = shiftPlace(s.target, semis);
          s.autoQ = false;
        });
      }
      return true;
    }

    // ---------- 저장 ----------
    toJSON() {
      const out = {
        v: 2, name: this.name, key: { pc: this.key.pc, mode: this.key.mode },
        groove: this.groove ? clone(this.groove) : null,
        saved: !!this.saved,
        bars: this.bars.map((bar) => bar.map((s) => {
          const e = { c: this.chord(s).ascii, b: s.beats, t: s.target ? [s.target.string, s.target.fret] : null };
          if (s.solo) e.o = copySolo(s.solo); // 솔로 잇기 (있을 때만)
          if (s.tAuto && s.target) e.ta = 1; // 고른 도수로 앱이 찍은 목표음
          return e;
        })),
      };
      if (this.soloPlan) out.plan = clone(this.soloPlan); // 솔로 전체의 계획 (있을 때만)
      if (this.tune) out.tune = clone(this.tune); // 이 곡의 멜로디 (있을 때만)
      if (this.std) out.std = this.std; // 스탠더드 id (있을 때만. 테마는 곡에 안 넣는다)
      return out;
    }
    // 읽을 수 있는 곡인가: 마디마다 칸 1~4개, 칸은 { c: 코드 글, b: 1~4 정수 박 }, 박을 더하면 4.
    // 깨진 칸(null, 숫자가 아닌 박)이 있어도 던지지 않고 false (그 곡 하나만 빠지고 나머지 내 곡은 보인다)
    static valid(d) {
      const okSlot = (s) => !!s && typeof s === 'object' && typeof s.c === 'string' && Number.isInteger(s.b) && s.b >= 1 && s.b <= 4 && !!TH().parseChord(s.c);
      return !!d && d.v === 2 && Array.isArray(d.bars) && !!d.key && Number.isInteger(d.key.pc)
        && d.bars.every((bar) => Array.isArray(bar) && bar.length >= 1 && bar.length <= 4 && bar.every(okSlot)
          && bar.reduce((n, s) => n + s.b, 0) === 4);
    }
    static fromJSON(d) {
      if (!Song.valid(d)) return null;
      const song = new Song({ name: String(d.name || ''), key: d.key });
      song.groove = d.groove && typeof d.groove === 'object' ? clone(d.groove) : null;
      song.saved = !!d.saved; // 내 곡에 이 이름으로 저장한 곡 (저장 단추가 이름을 다시 묻지 않는다)
      song.bars = d.bars.map((bar) => bar.map((s) => {
        const t = Array.isArray(s.t) ? { string: s.t[0], fret: s.t[1] } : null;
        const ok = LN().validPlace(t);
        return slotOfChord(TH().parseChord(s.c), s.b, ok ? t : null, ok ? cleanSolo(s.o) : null, ok && s.ta === 1); // 잇기는 목표음이 있는 칸에만
      }));
      song.soloPlan = d.plan && TT.solo ? TT.solo.cleanPlan(d.plan) : null; // 마디 다음에 (계획의 마디 번호가 이 마디들과 짝)
      song.tune = d.tune || null; // 이 곡의 멜로디 (마디 다음에: 마디 수에 맞춘다)
      song.std = typeof d.std === 'string' && /^[a-z0-9-]{1,40}$/.test(d.std) ? d.std : null; // 스탠더드 id
      const last = song._flat().reverse().find((x) => x.s.target);
      if (last) song.anchor = copyPlace(last.s.target);
      return song;
    }
    static fromProgression({ text, key, name = '' }) {
      const r = TH().parseProgression(text);
      if (r.errors.length) return null;
      const song = new Song({ name, key });
      song.bars = Draft.fromSlots(r.slots, song.key).bars;
      return song;
    }
    /* 예전 타겟 라인(진행 × 반복 + 칸별 바꾼 코드 + 목표음) → 곡 한 줄로 펼친다
     *  text·key: 라인을 만든 진행, data: Line.toJSON() { loops, cells: [{ t, o }] } */
    static fromLine({ text, key, data, name = '' }) {
      const r = TH().parseProgression(text);
      if (r.errors.length || !r.slots.length || !data || !Array.isArray(data.cells)) return null;
      const per = r.slots.length;
      const loops = Math.max(1, Math.round(data.cells.length / per));
      const song = new Song({ name, key });
      const bars = [];
      for (let l = 0; l < loops; l++) {
        r.slots.forEach((s, j) => {
          const c = data.cells[l * per + j] || {};
          const ch = (typeof c.o === 'string' && TH().parseChord(c.o)) || s.chord;
          const t = Array.isArray(c.t) ? { string: c.t[0], fret: c.t[1] } : null;
          const bi = l * r.barCount + s.bar;
          (bars[bi] = bars[bi] || []).push(slotOfChord(ch, s.beats, LN().validPlace(t) ? t : null));
        });
      }
      song.bars = bars.filter(Boolean);
      return song;
    }
  }

  // ---------- 내 곡 (이 브라우저에 저장) ----------
  const LIB_KEY = 'chordtone-target/songs/v1';
  const validEntry = (x) => !!x && typeof x.id === 'string' && typeof x.name === 'string' && Song.valid(x.data);
  const library = {
    _raw() {
      try {
        const a = JSON.parse(root.localStorage.getItem(LIB_KEY) || '[]');
        return Array.isArray(a) ? a : [];
      } catch (e) { return []; }
    },
    list() { return this._raw().filter(validEntry); },
    get(id) { return this.list().find((x) => x.id === id) || null; },
    _write(a) {
      try { root.localStorage.setItem(LIB_KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
    },
    // 같은 이름이면 덮어쓴다. data: Song.toJSON()
    save({ name, data }) {
      const a = this._raw();
      const i = a.findIndex((x) => validEntry(x) && x.name === name);
      const id = i >= 0 ? a[i].id : `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const entry = { id, name, data: Object.assign({}, data, { name }), updated: Date.now() };
      if (i >= 0) a[i] = entry; else a.push(entry);
      return this._write(a) ? { entry, overwritten: i >= 0 } : null;
    },
    remove(id) {
      const a = this._raw();
      const i = a.findIndex((x) => validEntry(x) && x.id === id);
      if (i < 0) return false;
      a.splice(i, 1);
      return this._write(a);
    },
    // 예전 '내 라인'을 곡으로 (한 번만. 예전 저장소는 그대로 둔다). 옮긴 개수
    migrateLines() {
      const DONE = LIB_KEY + ':migrated';
      try { if (root.localStorage.getItem(DONE)) return 0; } catch (e) { return 0; }
      let n = 0;
      const a = this._raw();
      LN().library.list().forEach((x) => {
        if (a.some((y) => y && y.name === x.name)) return;
        const song = Song.fromLine({ text: x.prog.text, key: x.prog.key, data: x.data, name: x.name });
        if (!song || !song.bars.length) return;
        a.push({ id: `s${Date.now().toString(36)}${n}${Math.random().toString(36).slice(2, 5)}`, name: x.name, data: song.toJSON(), updated: x.updated || Date.now() });
        n++;
      });
      // 쓰지 못했으면(저장소가 가득 참 등) 끝났다고 적지 않는다: 옮긴 것도 없다고 알리고 다음에 다시 해 본다
      if (n && !this._write(a)) return 0;
      try { root.localStorage.setItem(DONE, '1'); } catch (e) { /* 저장할 수 없는 환경 */ }
      return n;
    },
  };

  TT.Song = Song;
  TT.songLibrary = library;
  TT.songUtil = { shiftPlace };
})(typeof window !== 'undefined' ? window : globalThis);
