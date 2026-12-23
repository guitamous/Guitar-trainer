/*
 * song.js — 곡 모델 (화면 없이 돈다. 코드진행 편집이 고치고 재생이 읽는다. 예전 이름 '작곡 모드의 곡')
 *  - 곡 = 마디를 한 줄로 늘어놓은 것. 마디 = 코드 칸 1~4개(박을 더하면 4박). 칸마다 코드·박·목표음(지판 자리)
 *  - 코드 넣고 고치기는 진행 편집 초안(Draft)을 그대로 쓴다: 근음·종류·박 나누기·칸/마디 지우기·글 입력·되돌리기.
 *    목표음은 칸(slot)에 target으로 붙어서 마디를 지우거나 복사하면 같이 지워지고 복사된다. 되돌리기에도 들어간다
 *  - 범위(마디 a~b): 복사 → 끼워넣기·덮어쓰기, 마디 지우기, 목표음 지우기, 조옮김
 *  - 칸 번호 i: 앞에서부터 센 칸 (0 ~ length-1). length 자리는 끝의 '코드 붙이기' 자리
 *  - 곡마다 그루브(템포·드럼 설정)를 들고 다닌다: groove = { bpm, drums, click, drumPattern, drumSwing, drumFill, drumComp, drumHuman, drumCustom? }
 *    되돌리기에는 들어가지 않는다 (코드·목표음만)
 *  - 내 곡은 이 브라우저에 (예전 '내 라인'은 처음 한 번 곡으로 옮긴다)
 *  - 코드마다 스케일 (12-17 밤, scales.js): 칸에 scale(스케일 id). 비면 앱이 정한 기본. 곡 JSON에는 칸마다 sc.
 *  - 칸마다 4음 모양 (12-17 밤, four.js): 칸에 shape([[줄, 프렛] …]), 곡 JSON에는 칸마다 sh. 근음을 바꾸면 비운다.
 *    4음 보기(four.js)는 12-21 밤에 지웠다: 지금은 쓰는 화면이 없고 sh는 읽고 쓰기만 한다
 *  - 칸마다 타겟 자리는 예전부터 있던 목표음(target, JSON t)을 쓴다: 12-17 밤 도수의 길에서 지판을 눌러 찍었다 (한 코드에 하나).
 *    도수의 길은 12-21 밤에 지웠다: 지금은 찍는 화면이 없고 t는 읽고 쓰기만 한다.
 *    근음을 바꾸면 비운다 (코드 종류만 바꾸면 그대로: 새 코드와 부딪히는 스케일은 앱이 기본으로 그린다)
 *  - 12-17 밤에 지운 것 (멜로디 찍기 · 잼 파트너 · 솔로 기능을 지우며): 멜로디(tune) · 스탠더드 표시(std) · 솔로 잇기(칸의 o) · 솔로 계획(plan) ·
 *    앱이 고른 도수로 찍은 목표음 표시(ta) · 목표음 먼저 코드 붙이기 · 진행 불러오기. 예전 곡 JSON에 있으면 읽을 때 버린다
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
  const slotOfChord = (ch, beats, target = null) => ({
    root: { letter: ch.root.letter, acc: ch.root.acc }, quality: ch.quality, beats,
    tail: ch.tail, bass: ch.bass, autoQ: false, target: copyPlace(target),
  });

  class Song extends Draft {
    constructor(opts = {}) {
      super(opts);
      this.clip = null;      // 복사해 둔 마디들
      this.groove = null;    // 템포·드럼 (app이 정하고 읽는다)
      this.anchor = Object.assign({}, LN().DEFAULT_ANCHOR);
      this._keyCache = { sig: '', keys: [] };
    }
    /* 되돌리기에는 곡 이름과 '내 곡에 저장한 곡인가'도 넣는다: 내 곡을 불러오거나 새 곡을 시작한 뒤 되돌리면
     * 내용만 앞 곡으로 돌아가고 이름은 불러온 곡으로 남아서, 저장(Ctrl+S)하면 불러온 곡을 앞 곡 내용으로 덮어썼다 */
    // 지판 기준 자리(anchor: 다음 목표음 · 목표음 도우미가 가까운 자리를 찾는 곳)도 같이: 되돌린 목표음 자리에서 이어 가지 않게
    _state() { return Object.assign(super._state(), { name: this.name, saved: !!this.saved, anchor: copyPlace(this.anchor) }); }
    _load(st) {
      super._load(st);
      if ('name' in st) this.name = st.name;
      if ('saved' in st) this.saved = st.saved;
      if (st.anchor) this.anchor = copyPlace(st.anchor);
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
    get editIndex() { const p = this.editPos; return this.indexOf(p.bar, p.slot); } // 손보는 칸 번호 (끝 자리면 마지막 칸, 빈 곡이면 0 = length)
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
        scale: x.s.scale || null, shape: Array.isArray(x.s.shape) ? x.s.shape.map((c) => c.slice()) : null,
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
      x.s.target = copyPlace(place);
      this.anchor = copyPlace(place);
      return true;
    }
    clearTarget(i) {
      const x = this._flat()[i];
      if (!x || !x.s.target) return false;
      this._record();
      x.s.target = null;
      return true;
    }
    clearAll() { return this.clearTargets(0, this.bars.length - 1) > 0; }
    // 여러 칸의 목표음을 한 번에 (되돌리기 한 번): list = [{ i, place }]. 바꾼 칸 수
    setTargets(list) {
      const f = this._flat();
      const ok = (list || []).filter((x) => x && f[x.i] && LN().validPlace(x.place) && !samePlace(f[x.i].s.target, x.place));
      if (!ok.length) return 0;
      this._record();
      ok.forEach((x) => { f[x.i].s.target = copyPlace(x.place); });
      this.anchor = copyPlace(ok[ok.length - 1].place);
      return ok.length;
    }

    // ---------- 초안 동작에 목표음 지키기 ----------
    // 근음: 그 칸을 새 코드로 바꿔도 목표음 자리는 그대로 (도수만 새 코드 기준으로). 끝 자리면 새 마디가 붙는다 (커서는 계속 끝 자리, draft.js)
    setRoot(spell) {
      const end = this.atEnd, was = end ? null : this.slot, old = was ? was.target || null : null;
      super.setRoot(spell);
      const s = end ? this.editSlot : this.slot;
      if (s) { s.target = copyPlace(old); delete s.scale; delete s.shape; } // 새 코드: 스케일 · 4음 모양은 비운다
      return true;
    }
    // 여러 칸의 4음 모양을 한 번에 (12-19 [돌리기], 되돌리기 한 번): list = [{ i, cells }]. 바뀐 칸이 있으면 true
    setSlotShapes(list) {
      const f = this._flat();
      const ok = (cells) => Array.isArray(cells) && cells.every((c) => Array.isArray(c) && LN().validPlace({ string: c[0], fret: c[1] }));
      const ch = (list || []).filter((x) => x && f[x.i] && ok(x.cells) && JSON.stringify(f[x.i].s.shape || null) !== JSON.stringify(x.cells.map((c) => [c[0], c[1]])));
      if (!ch.length) return false;
      this._record();
      ch.forEach((x) => { f[x.i].s.shape = x.cells.map((c) => [c[0], c[1]]); });
      return true;
    }
    // 칸 i의 4음 모양 (12-17 밤, four.js: [[줄, 프렛] …], null이면 앱이 고른다). 바뀌었으면 true (되돌리기 한 번)
    setSlotShape(i, cells) {
      const x = this._flat()[i];
      if (!x) return false;
      const v = Array.isArray(cells) && cells.every((c) => Array.isArray(c) && LN().validPlace({ string: c[0], fret: c[1] })) ? cells.map((c) => [c[0], c[1]]) : null;
      if (JSON.stringify(x.s.shape || null) === JSON.stringify(v)) return false;
      this._record();
      if (v) x.s.shape = v; else delete x.s.shape;
      return true;
    }
    /* 칸 i의 스케일 (null이면 앱이 정한 기본). 바뀌었으면 true (되돌리기 한 번).
     *  tens: 코드에 적을 텐션 ['♭9', '♭13'] (12-17 밤: 스케일을 고르면 코드도 G7(♭9,♭13)으로). 주면 코드의 괄호 텐션을 그것으로 바꾼다 (빈 배열이면 뺀다) */
    setSlotScale(i, id, tens = null) {
      const x = this._flat()[i];
      const v = id && TT.scales && TT.scales.byId(id) ? id : null;
      if (!x) return false;
      let tail = x.s.tail;
      if (Array.isArray(tens)) {
        const ch = this.chord(x.s);
        const [head, bass] = ch.ascii.split('/');
        const base = head.replace(/\(.*\)$/, '');
        const t = tens.map((d) => String(d).replace(/♭/g, 'b').replace(/♯/g, '#')).join(',');
        const nc = TH().parseChord(`${base}${t ? `(${t})` : ''}${bass ? '/' + bass : ''}`);
        if (nc && nc.quality === ch.quality) tail = nc.tail;
      }
      if ((x.s.scale || null) === v && tail === x.s.tail) return false;
      this._record();
      if (v) x.s.scale = v; else delete x.s.scale;
      x.s.tail = tail;
      return true;
    }

    // 박 나누기: 늘어난 칸은 목표음 없이
    setPattern(pattern) {
      const bi = this.atEnd ? this.bars.length - 1 : this.cur.bar, bar = this.bars[bi]; // 끝 자리면 마지막 마디
      const old = bar ? bar.length : 0;
      if (!super.setPattern(pattern)) return false;
      this.bars[bi].forEach((s, i) => { if (i >= old) s.target = null; });
      return true;
    }
    // 글로 바꾸기: 칸 순서대로 목표음을 그대로 (칸이 줄면 뒤쪽은 버린다)
    setText(text) {
      const keep = this._flat().map((x) => copyPlace(x.s.target));
      const r = super.setText(text);
      if (r.ok && !r.same) this._flat().forEach((x, i) => { x.s.target = keep[i] || null; });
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
      return true;
    }
    // 새 빈 곡 (키는 그대로)
    reset(name = '') {
      if (!this.bars.length && !name) return false;
      this._record();
      this.bars = [];
      this.name = name;
      this.cur = { bar: 0, slot: 0 };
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
      return true;
    }
    // 마디 at부터 덮어쓰기 (끝을 넘으면 늘어난다)
    pasteOver(at) {
      if (!this.clip || !this.clip.length) return false;
      const i = Math.max(0, Math.min(this.bars.length, at));
      this._record();
      this.bars.splice(i, Math.min(this.clip.length, this.bars.length - i), ...clone(this.clip));
      this.cur = { bar: i, slot: 0 };
      return true;
    }
    deleteBars(a, b) {
      const sp = this._span(a, b);
      if (!sp) return false;
      this._record();
      this.bars.splice(sp[0], sp[1] - sp[0] + 1);
      this.cur = { bar: Math.min(sp[0], this.bars.length), slot: 0 };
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
      for (let bi = sp[0]; bi <= sp[1]; bi++) this.bars[bi].forEach((s) => { s.target = null; });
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
          if (s.scale) e.sc = s.scale; // 고른 스케일 (있을 때만)
          if (s.shape) e.sh = s.shape.map((c) => c.slice()); // 4음 모양 (있을 때만)
          return e;
        })),
      };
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
        const slot = slotOfChord(TH().parseChord(s.c), s.b, ok ? t : null);
        if (typeof s.sc === 'string' && TT.scales && TT.scales.byId(s.sc)) slot.scale = s.sc;
        if (Array.isArray(s.sh) && s.sh.length <= 6 && s.sh.every((c) => Array.isArray(c) && LN().validPlace({ string: c[0], fret: c[1] }))) slot.shape = s.sh.map((c) => [c[0], c[1]]);
        return slot;
      }));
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
