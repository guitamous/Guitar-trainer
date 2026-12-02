/*
 * lines.js — 타겟 라인(솔로 만들기) 모델과 프리 모드 도우미. 화면 없이 돈다
 *  - 진행 × 반복 횟수만큼 칸을 펼친다 (ii–V–I–I × 2 = 8칸). 칸마다 내가 정한 목표음 자리(줄·프렛)와, 그 칸만 바꾼 코드
 *  - 목표음은 지판 자리를 그대로 기억한다 (같은 음이라도 줄이 다르면 다른 자리)
 *  - 도수로 고르면(3도, 7도…) 앞 목표음에서 가장 가까운 그 음을 찾아 준다. 고르는 건 사용자, 찾는 건 앱
 *  - 저장한 라인은 이 브라우저에 (내 라인)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const FB = () => TT.fretboard;
  const mod = (n, m) => ((n % m) + m) % m;

  const MAX_LOOPS = 8;
  const MAX_UNDO = 200;
  const DEFAULT_ANCHOR = Object.freeze({ string: 3, fret: 5 }); // 앞 목표음이 없을 때 기준 자리 (3번줄 5프렛 = C4)

  // ---------- 지판 자리 ----------
  const midiOf = (p) => FB().midiAt(p.string, p.fret);
  const validPlace = (p) => !!p && Number.isInteger(p.string) && p.string >= 1 && p.string <= 6
    && Number.isInteger(p.fret) && p.fret >= 0 && p.fret <= FB().MAX_FRET;
  // 음이름(pc)이 나는 자리 전부: 1번줄부터, 낮은 프렛부터
  function placesOfPc(pc) {
    const out = [];
    FB().STRINGS.forEach((s) => {
      for (let f = 0; f <= FB().MAX_FRET; f++) if (mod(FB().midiAt(s, f), 12) === mod(pc, 12)) out.push({ string: s, fret: f });
    });
    return out;
  }
  // 같은 음높이의 자리 중 ref에 가장 가까운 자리 (프렛 거리 우선, 같으면 줄 거리)
  function closestPlace(midi, ref) {
    let best = null;
    let bestCost = Infinity;
    FB().placesOf(midi).forEach((p) => {
      const cost = Math.abs(p.fret - ref.fret) + Math.abs(p.string - ref.string) * 0.6;
      if (cost < bestCost - 1e-9) { best = p; bestCost = cost; }
    });
    return best;
  }
  /* ref에서 가장 가까운 음높이의 pc → 그 음높이를 ref 가까운 자리에서.
   * 위·아래가 같으면(트라이톤) home(라인이 시작한 음역) 쪽으로. 그래야 라인이 바퀴마다 한 옥타브씩 흘러내리지 않는다.
   * 그다음은 손이 덜 움직이는 자리 */
  function nearestPlace(pc, ref, home = null) {
    const r = midiOf(ref);
    const h = home ? midiOf(home) : r;
    const lo = FB().midiAt(6, 0);
    const hi = FB().midiAt(1, FB().MAX_FRET);
    const down = r - mod(r - pc, 12);
    const up = r + mod(pc - r, 12);
    const cands = [];
    [down, up, down - 12, up + 12].forEach((m) => { if (m >= lo && m <= hi && !cands.includes(m)) cands.push(m); });
    let best = null;
    cands.forEach((m) => {
      const place = closestPlace(m, ref);
      if (!place) return;
      const cost = Math.abs(m - r) * 100 + Math.abs(m - h) * 4 + Math.abs(place.fret - ref.fret) + Math.abs(place.string - ref.string) * 0.6;
      if (!best || cost < best.cost - 1e-9) best = { place, cost };
    });
    return best ? best.place : null;
  }

  // ---------- 도수 ----------
  // 이 코드에서 쓸 수 있는 음: 키 기준 스케일 (코드톤 + 텐션 + 어보이드). 도수 단추와 '도수로 채우기'가 함께 쓴다
  const scaleOf = (chord, key) => TH().keyChordScale(chord, key);
  const normLabel = (s) => String(s).replace(/♭/g, 'b').replace(/♯/g, '#').trim().toLowerCase();
  /* 도수 이름 → 이 코드의 음 (없으면 null)
   *  1·R 근음, 3 3도 자리(sus4의 4, sus2의 2), 5 5도, 7 7도 자리(6화음의 6)
   *  9·2, 11·4, 13·6: 스케일의 9·11·13 (♭9·♯9·♯11·♭13도). 9는 9 → ♭9 → ♯9 차례로 찾는다
   *  b9·#11·b13·b3·b7 처럼 적으면 그 표기와 같은 음 */
  const ROLE = { 1: 'root', r: 'root', 3: 'third', 5: 'fifth', 7: 'seventh' };
  const TENSION = { 9: ['9', 'b9', '#9'], 2: ['9', 'b9', '#9'], 11: ['11', '#11'], 4: ['11', '#11'], 13: ['13', 'b13'], 6: ['13', 'b13'] };
  function degreeTone(chord, key, deg) {
    const d = normLabel(deg);
    const tones = scaleOf(chord, key).tones;
    if (ROLE[d]) return tones.find((t) => t.kind === 'chord' && t.role === ROLE[d]) || null;
    // 4·6·2는 코드톤일 때 먼저 (sus4의 4, 6화음의 6, sus2의 2)
    if (['4', '6', '2'].includes(d)) {
      const ct = tones.find((t) => t.kind === 'chord' && normLabel(t.label) === d);
      if (ct) return ct;
    }
    if (TENSION[d]) {
      for (const lab of TENSION[d]) {
        const t = tones.find((x) => normLabel(x.label) === lab);
        if (t) return t;
      }
      // 13을 찾는데 6화음이면 6, 11을 찾는데 sus4면 4 (코드톤으로 들어 있다)
      const simple = { 9: '2', 2: '2', 11: '4', 4: '4', 13: '6', 6: '6' }[d];
      return tones.find((t) => t.kind === 'chord' && normLabel(t.label) === simple) || null;
    }
    return tones.find((t) => normLabel(t.label) === d) || null;
  }
  // 도수 단추: 코드톤 4개(또는 3개) + 스케일의 나머지 음, 각각 이 코드의 표기로.
  // hotkey는 숫자 키 (코드톤 1·3·5·7, 텐션 2=9·4=11·6=13). 누르면 그 음(pc)을 앞 목표음 가까이에서 (Line.pickPc)
  function degreeButtons(chord, key) {
    const tones = scaleOf(chord, key).tones;
    const order = { root: 0, third: 1, fifth: 2, seventh: 3 };
    const chordTones = tones.filter((t) => t.kind === 'chord').sort((a, b) => order[a.role] - order[b.role]);
    const others = tones.filter((t) => t.kind !== 'chord');
    const hotkeyOf = (t) => ['1', '3', '5', '7', '2', '4', '6'].find((k) => { const x = degreeTone(chord, key, k); return x && x.pc === t.pc; }) || null;
    return chordTones.concat(others).map((t) => ({ tone: t, chordTone: t.kind === 'chord', hotkey: hotkeyOf(t) }));
  }
  /* 펜타토닉: 코드의 3도에 따라 키 기준 스케일에서 5음을 고른다 (도수 표기로)
   *  장3도 → 메이저 펜타 R 9 3 5 13 (도미넌트도. 5도가 없는 얼터드는 R ♯9 3 ♭13 ♭7)
   *  단3도 + 완전5도 → 마이너 펜타 R ♭3 11 5 ♭7 (6화음이면 ♭7 대신 6)
   *  단3도 + ♭5 (m7♭5·dim) → R ♭3 11 ♭5 + 7도 자리
   *  sus → R 9 4 5 + 7도 자리
   *  스케일에 없는 도수는 빠진다. 돌려주는 건 스케일 음(tones)의 부분집합 */
  function pentaTones(chord, key) {
    const tones = scaleOf(chord, key).tones;
    const has = (lab) => tones.some((t) => t.label === lab);
    const third = (tones.find((t) => t.kind === 'chord' && t.role === 'third') || {}).label;
    const seventh = tones.find((t) => t.kind === 'chord' && t.role === 'seventh');
    let want;
    if (third === '3') want = has('5') ? ['R', '9', '3', '5', '13'] : ['R', '#9', '3', 'b13', 'b7'];
    else if (third === 'b3') want = has('5') ? ['R', 'b3', '11', '5', seventh && seventh.label === '6' ? '6' : 'b7'] : ['R', 'b3', '11', 'b5', seventh ? seventh.label : 'b7'];
    else want = ['R', '9', third || '4', '5', '13'];
    // 스케일에 그 도수가 없으면 바뀐 도수로 (프리지안 도미넌트의 9 → ♭9, 13 → ♭13)
    const ALT = { 9: ['b9', '#9'], 13: ['b13'], 11: ['#11'], 5: ['b5', '#5'], b7: ['7', '6'] };
    const out = [];
    want.forEach((lab) => {
      const t = tones.find((x) => x.label === lab) || (ALT[lab] || []).map((a) => tones.find((x) => x.label === a)).find(Boolean);
      if (t && !out.includes(t)) out.push(t);
    });
    return out;
  }
  // 목표음 먼저 → 코드 후보는 harmony.js (candidates: 어휘·단계, rate: 점수)
  // 음 하나가 이 코드에서 무엇인지 (스케일 밖이면 반음 거리 표기, kind 'out')
  const toneOf = (chord, pc, key) => TH().toneOf(chord, pc, key);

  // ---------- 움직임 말 ----------
  const STEP_NAMES = ['같은 음', '반음', '온음', '단3도', '장3도', '완전4도', '트라이톤', '완전5도', '단6도', '장6도', '단7도', '장7도', '옥타브'];
  function motionText(a, b) {
    const d = b - a;
    const n = Math.abs(d);
    if (!n) return '같은 음';
    const name = n <= 12 ? STEP_NAMES[n] : `옥타브+${STEP_NAMES[n - 12] || `${n - 12}반음`}`;
    return `${name} ${d > 0 ? '위로' : '아래로'}`;
  }
  // 반음 거리 짧은 말 (-6~+6): 그대로, 반음·온음·단3도·장3도·완전4도·트라이톤 + 위/아래
  const shortStep = (d) => (d === 0 ? '그대로' : `${STEP_NAMES[Math.abs(d)]} ${d > 0 ? '위' : '아래'}`);

  /* 가이드톤 연결: 지금 코드의 3·7도 → 다음 코드의 3·7도.
   * 둘 다 3·7도가 있으면 두 음이 서로 다른 음으로 가는 짝 두 가지 중 덜 움직이는 짝 (같으면 가장 크게 움직이는 음이 작은 짝).
   * 한쪽이 3화음이면 각자 가장 가까운 음으로. 반음 거리 -6~+5
   * [{ from: 지금 코드의 음, to: 다음 코드의 음, d: 반음 거리 }] */
  const guideTones = (chord) => chord.tones.filter((t) => t.guide);
  const stepTo = (a, b) => mod(b.pc - a.pc + 6, 12) - 6;
  function guideLinks(from, to) {
    const a = guideTones(from);
    const b = guideTones(to);
    if (!b.length) return a.map((t) => ({ from: t, to: null, d: null }));
    if (a.length === 2 && b.length === 2) {
      const pairs = [[0, 1], [1, 0]].map(([x, y]) => {
        const ds = [stepTo(a[0], b[x]), stepTo(a[1], b[y])];
        return { ds, to: [b[x], b[y]], total: Math.abs(ds[0]) + Math.abs(ds[1]), max: Math.max(Math.abs(ds[0]), Math.abs(ds[1])) };
      });
      const best = pairs[1].total < pairs[0].total || (pairs[1].total === pairs[0].total && pairs[1].max < pairs[0].max) ? pairs[1] : pairs[0];
      return a.map((t, i) => ({ from: t, to: best.to[i], d: best.ds[i] }));
    }
    return a.map((t) => {
      let best = null;
      b.forEach((u) => {
        const d = stepTo(t, u);
        if (!best || Math.abs(d) < Math.abs(best.d)) best = { to: u, d };
      });
      return { from: t, to: best.to, d: best.d };
    });
  }

  /* ---------- 진행 안의 잠깐 바뀌는 키 ----------
   * 키를 옮겨 다니는 진행(12키 ii–V–I, 장3도 순환, 이어지는 ii–V 등)에서 코드마다 스케일을 정할 키를 찾는다.
   * 그래서 C 키 진행의 Emaj7이 E 아이오니안으로(C 키를 휜 F·A·C가 아니라) 보인다.
   *  1) ii–V 짝 (m7·m7♭5 → 4도 위 도미넌트)
   *     - 키 안의 세컨더리: ii와 V가 풀린 코드가 둘 다 진행 키 안의 코드면(C 키 Em7 A7 → Dm7) ii는 진행 키 그대로,
   *       V는 풀린 코드의 키(마이너면 마이너: A7은 프리지안 도미넌트)
   *     - 그 밖(풀리지 않거나 키 밖으로 가는 ii–V): ii·V와 풀린 으뜸화음까지 그 키로 (tonicized).
   *       장·단조는 V가 풀린 으뜸화음으로, 없으면 ii로 (m7♭5면 마이너)
   *  2) 혼자 있는 V → I: 도미넌트는 풀린 코드의 키(도미넌트로 풀리면 그 근음의 메이저 키). 풀린 코드가 키 밖이면
   *     그 코드도 그 키로 (tonicized). 으뜸음 위의 도미넌트(블루스의 I7)는 그대로
   *  3) 같은 코드가 이어지면 그 키도 이어진다. 나머지는 진행의 키
   * 진행은 끝에서 처음으로 이어서 본다. tonicized가 붙은 키만 화면에 'F 키'처럼 적는다
   * (키 안의 세컨더리 도미넌트는 스케일만 바꾸고 도수는 진행 키로 VI7처럼) */
  const DOMINANTS = new Set(['7', '7b5', '7#5', '7alt', '7sus4']);
  const MINORISH = new Set(['m', 'm7', 'm6', 'mMaj7', 'm7b5', 'dim', 'dim7']);
  const TONIC_LIKE = new Set(['maj7', '6', 'maj', 'm7', 'm6', 'm', 'mMaj7', 'maj7#5', 'aug']);
  function localKeys(chords, key) {
    const n = chords.length;
    const home = { pc: mod(key.pc, 12), mode: key.mode === 'minor' ? 'minor' : 'major' };
    if (n < 2) return chords.map(() => home);
    const at = (i) => chords[mod(i, n)];
    const resolves = (a, b) => mod(b.rootPc - a.rootPc, 12) === 5; // a가 5도 아래(4도 위) b로
    const K = (pc, minor, tonicized) => ({ pc: mod(pc, 12), mode: minor ? 'minor' : 'major', tonicized });
    const inHome = (ch) => TH().chordCategory(ch, home).id === 'diatonic';
    const isPair = (i) => ['m7', 'm7b5'].includes(at(i).quality) && DOMINANTS.has(at(i + 1).quality) && resolves(at(i), at(i + 1));
    const out = chords.map(() => null);
    const put = (i, k) => { const j = mod(i, n); if (!out[j]) out[j] = k; };
    for (let i = 0; i < n; i++) { // 1) ii–V
      if (!isPair(i)) continue;
      const ii = at(i);
      const v = at(i + 1);
      const res = at(i + 2);
      // 백도어 ii–V (C 키 Fm7 B♭7 → C): V가 온음 위의 으뜸화음으로 간다 — 다른 키가 아니라 같은 으뜸음의 마이너에서 빌려온 iv·♭VII7.
      // 진행 키 그대로 두면 키 스케일이 빌려온 코드로 알아서 휜다(F 도리안·B♭ 믹솔리디안), 도수도 iv7·♭VII7
      if (mod(res.rootPc - v.rootPc, 12) === 2 && res.rootPc === home.pc && TONIC_LIKE.has(res.quality)) { put(i, home); put(i + 1, home); continue; }
      const real = resolves(v, res) && !DOMINANTS.has(res.quality); // 실제로 풀린 코드
      if (real && inHome(ii) && inHome(res)) {
        put(i, home);
        put(i + 1, v.rootPc === home.pc ? home : K(v.rootPc + 5, MINORISH.has(res.quality), false));
        continue;
      }
      const resIsII = real && isPair(i + 2);
      const k = K(v.rootPc + 5, real && !resIsII ? MINORISH.has(res.quality) : ii.quality === 'm7b5', true);
      put(i, k);
      put(i + 1, k);
      if (real && !resIsII && TONIC_LIKE.has(res.quality)) put(i + 2, k);
    }
    for (let i = 0; i < n; i++) { // 2) V → I
      const v = at(i);
      const res = at(i + 1);
      if (out[i] || !DOMINANTS.has(v.quality) || !resolves(v, res)) continue;
      if (DOMINANTS.has(res.quality)) { put(i, v.rootPc === home.pc ? home : K(res.rootPc, false, false)); continue; }
      const outside = !inHome(res);
      const k = K(res.rootPc, MINORISH.has(res.quality), outside);
      put(i, v.rootPc === home.pc && !outside ? home : k);
      if (outside && TONIC_LIKE.has(res.quality) && !isPair(i + 1)) put(i + 1, k);
    }
    // 3) 같은 코드가 이어지면(D7 | D7, Fmaj7 | Fmaj7) 그 키도 앞뒤로 이어진다
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n - 1; i++) {
        const a = chords[i];
        const b = chords[i + 1];
        if (a.rootPc !== b.rootPc || a.quality !== b.quality) continue;
        if (out[i] && !out[i + 1]) out[i + 1] = out[i];
        else if (out[i + 1] && !out[i]) out[i] = out[i + 1];
      }
    }
    // 4) 블루스: 메이저 키에서 진행에 I7과 IV7이 다 있으면 진행 키 칸에 blues를 붙인다 (theory.keyChordScale이 IV7을 믹솔리디안으로)
    const isDomOn = (pc) => chords.some((c) => c.rootPc === pc && DOMINANTS.has(c.quality));
    const blues = home.mode === 'major' && isDomOn(home.pc) && isDomOn(mod(home.pc + 5, 12));
    return out.map((k) => {
      const kk = k || home;
      return blues && kk.pc === home.pc && kk.mode === home.mode ? Object.assign({}, kk, { blues: true }) : kk;
    });
  }
  const sameKey = (a, b) => a.pc === b.pc && a.mode === b.mode;
  /* 진행의 코드 모양: 근음(절대 음높이)·종류·박. 기억해 둔 라인을 되살릴 때 지금 진행이 같은 모양을 몇 반음 옮긴 것인지 본다
   * (키 이름만 바꾼 것이면 0반음 — 목표음은 그대로) */
  const chordShape = (slots) => slots.map((s) => [s.chord.rootPc, s.chord.quality, s.beats]);
  // 두 모양이 같은 진행을 몇 반음 옮긴 것인지 (아니면 null)
  chordShape.shift = (a, b) => {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return null;
    const s = mod(b[0][0] - a[0][0], 12);
    return a.every((x, i) => mod(b[i][0] - x[0], 12) === s && b[i][1] === x[1] && b[i][2] === x[2]) ? s : null;
  };

  // ---------- 라인 ----------
  const clampLoops = (n) => Math.min(MAX_LOOPS, Math.max(1, Math.round(Number(n)) || 1));
  const cellOf = (c) => ({ target: c && validPlace(c.target) ? { string: c.target.string, fret: c.target.fret } : null, chord: c && c.chord ? c.chord : null });

  class Line {
    // slots: 진행을 읽은 칸들 (theory.parseProgression), barCount: 진행 마디 수
    constructor({ slots, barCount, key, loops = 1 }) {
      this.base = slots.map((s) => ({ chord: s.chord, beats: s.beats, bar: s.bar }));
      this.barCount = barCount;
      this.key = { pc: mod(key.pc, 12), mode: key.mode === 'minor' ? 'minor' : 'major' };
      this.loops = clampLoops(loops);
      this.cells = Array.from({ length: this.base.length * this.loops }, () => cellOf(null));
      this.anchor = Object.assign({}, DEFAULT_ANCHOR);
      this.undoStack = [];
      this.redoStack = [];
      this._keys = null;
    }
    get length() { return this.cells.length; }
    get barsTotal() { return this.barCount * this.loops; }
    get perLoop() { return this.base.length; }

    // 칸마다 그 자리의 키 (localKeys). 코드를 바꾸면 다시 센다
    localKey(i) {
      if (!this._keys) this._keys = localKeys(this.cells.map((c, j) => c.chord || this.base[j % this.base.length].chord), this.key);
      return this._keys[mod(i, this.length)];
    }
    // 칸 하나 (i는 0 ~ length-1. 넘으면 이어서 돈다)
    slot(i) {
      const n = this.base.length;
      const k = mod(i, this.length);
      const b = this.base[k % n];
      const c = this.cells[k];
      const loop = Math.floor(k / n);
      const t = c.target;
      const midi = t ? midiOf(t) : null;
      return {
        i: k, loop, baseIndex: k % n, beats: b.beats,
        bar: loop * this.barCount + b.bar, barInLoop: b.bar,
        chord: c.chord || b.chord, baseChord: b.chord, changed: !!c.chord, key: this.localKey(k),
        target: t ? { string: t.string, fret: t.fret, midi, pc: mod(midi, 12) } : null,
      };
    }
    get filled() { return this.cells.filter((c) => c.target).length; }
    get changedCount() { return this.cells.filter((c) => c.chord).length; }
    // 라인이 이어서 돌기 때문에 0번 칸 앞은 마지막 칸
    prevTarget(i) {
      for (let d = 1; d < this.length; d++) {
        const j = mod(i - d, this.length);
        if (this.cells[j].target) return { i: j, place: this.cells[j].target };
      }
      return null;
    }
    nextTarget(i) {
      for (let d = 1; d < this.length; d++) {
        const j = mod(i + d, this.length);
        if (this.cells[j].target) return { i: j, place: this.cells[j].target };
      }
      return null;
    }
    /* 도수로 고를 때 가까운 음을 찾는 기준: 이 칸 앞(라인 처음까지)의 가장 가까운 목표음 → 이 칸의 목표음
     * → 라인 끝 쪽(이어서 돌 때 앞이 되는 칸)의 목표음 → 마지막으로 고른 자리.
     * 첫 칸을 다시 고를 때 끝 칸을 기준으로 삼으면 다시 채울 때마다 음역이 흘러가서, 이 칸 자신을 먼저 본다 */
    refFor(i) {
      const k = mod(i, this.length);
      for (let j = k - 1; j >= 0; j--) if (this.cells[j].target) return this.cells[j].target;
      if (this.cells[k].target) return this.cells[k].target;
      const p = this.prevTarget(k);
      return p ? p.place : this.anchor;
    }
    // 라인이 시작한 음역: 맨 앞 목표음 (없으면 기준 자리). 트라이톤처럼 위·아래가 같을 때 이쪽으로
    homeFor() {
      const c = this.cells.find((x) => x.target);
      return c ? c.target : this.anchor;
    }

    // ---------- 되돌리기 ----------
    _snap() { return JSON.stringify(this.toJSON()); }
    _push() {
      this.undoStack.push(this._snap());
      if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
      this.redoStack = [];
      this._keys = null;
    }
    get canUndo() { return this.undoStack.length > 0; }
    get canRedo() { return this.redoStack.length > 0; }
    undo() {
      if (!this.undoStack.length) return false;
      this.redoStack.push(this._snap());
      this._apply(JSON.parse(this.undoStack.pop()));
      return true;
    }
    redo() {
      if (!this.redoStack.length) return false;
      this.undoStack.push(this._snap());
      this._apply(JSON.parse(this.redoStack.pop()));
      return true;
    }

    // ---------- 고치기 (바뀌었으면 true) ----------
    setTarget(i, place) {
      if (!validPlace(place)) return false;
      const c = this.cells[mod(i, this.length)];
      if (c.target && c.target.string === place.string && c.target.fret === place.fret) return false;
      this._push();
      c.target = { string: place.string, fret: place.fret };
      this.anchor = Object.assign({}, c.target);
      return true;
    }
    clearTarget(i) {
      const c = this.cells[mod(i, this.length)];
      if (!c.target) return false;
      this._push();
      c.target = null;
      return true;
    }
    // 이 칸만 코드 바꾸기. null이거나 원래 코드와 같으면 원래대로
    setChord(i, chord) {
      const k = mod(i, this.length);
      const c = this.cells[k];
      const base = this.base[k % this.base.length].chord;
      const next = chord && chord.ascii !== base.ascii ? chord : null;
      if ((c.chord && c.chord.ascii) === (next && next.ascii)) return false;
      this._push();
      c.chord = next;
      return true;
    }
    // 도수로 고르기: 앞 목표음에서 가장 가까운 그 음. { ok, tone } / { ok: false, why }
    pickDegree(i, deg) {
      const s = this.slot(i);
      const tone = degreeTone(s.chord, s.key, deg);
      if (!tone) return { ok: false, why: `${s.chord.symbol}에는 ${TH().pretty(deg)} 음이 없어요.` };
      const place = nearestPlace(tone.pc, this.refFor(i), this.homeFor());
      if (!place) return { ok: false, why: '지판에서 그 음을 찾지 못했어요.' };
      this.setTarget(i, place);
      return { ok: true, tone, place };
    }
    // 음이름(pc)으로 고르기: 앞 목표음에서 가장 가까운 그 음 (도수 단추)
    pickPc(i, pc) {
      const place = nearestPlace(pc, this.refFor(i), this.homeFor());
      if (!place) return { ok: false, why: '지판에서 그 음을 찾지 못했어요.' };
      this.setTarget(i, place);
      return { ok: true, place };
    }
    // 같은 음을 한 옥타브 위·아래로 (지금 자리에서 가까운 자리)
    shiftOctave(i, dir) {
      const t = this.cells[mod(i, this.length)].target;
      if (!t) return false;
      const place = closestPlace(midiOf(t) + 12 * dir, t);
      return place ? this.setTarget(i, place) : false;
    }
    // 같은 음높이의 다른 자리로 차례로 (1번줄 쪽부터)
    cyclePlace(i) {
      const t = this.cells[mod(i, this.length)].target;
      if (!t) return false;
      const places = FB().placesOf(midiOf(t));
      if (places.length < 2) return false;
      const at = places.findIndex((p) => p.string === t.string && p.fret === t.fret);
      return this.setTarget(i, places[(at + 1) % places.length]);
    }
    // 반복 횟수: 늘리면 새 바퀴에 마지막 바퀴의 목표음을 복사한다 (바꾼 코드는 복사하지 않는다)
    setLoops(n) {
      n = clampLoops(n);
      if (n === this.loops) return false;
      this._push();
      const per = this.base.length;
      if (n < this.loops) this.cells = this.cells.slice(0, per * n);
      else {
        const last = this.cells.slice(per * (this.loops - 1));
        for (let l = this.loops; l < n; l++) last.forEach((c) => this.cells.push({ target: c.target ? Object.assign({}, c.target) : null, chord: null }));
      }
      this.loops = n;
      return true;
    }
    // 한 바퀴의 목표음을 다른 바퀴에 (to 생략하면 다른 모든 바퀴에)
    copyLoop(from, to = null) {
      const per = this.base.length;
      const targets = this.cells.slice(per * from, per * (from + 1)).map((c) => c.target);
      const dests = to == null ? Array.from({ length: this.loops }, (_, l) => l).filter((l) => l !== from) : [to];
      const same = dests.every((l) => targets.every((t, j) => {
        const c = this.cells[l * per + j].target;
        return (!t && !c) || (t && c && t.string === c.string && t.fret === c.fret);
      }));
      if (same) return false;
      this._push();
      dests.forEach((l) => targets.forEach((t, j) => { this.cells[l * per + j].target = t ? Object.assign({}, t) : null; }));
      return true;
    }
    clearAll() {
      if (!this.cells.some((c) => c.target || c.chord)) return false;
      this._push();
      this.cells.forEach((c) => { c.target = null; c.chord = null; });
      return true;
    }
    /* 도수로 한꺼번에: '3 7 3 7 1 1 1 1'을 start 칸부터. 도수마다 바로 앞 목표음에서 가장 가까운 음
     *  - 는 그 칸 비우기, . 는 그대로 두기. 칸이 끝나면 멈춘다 (되돌리기 한 번에 다 돌아간다)
     *  repeat면 적은 도수가 모자랄 때 처음부터 되풀이해서 라인 끝까지
     *  { count: 바뀐 칸 수, used: 지나간 칸 수('.'·'-' 포함), skipped: [{ i, token, why }] } */
    fillDegrees(start, text, { repeat = false } = {}) {
      const tokens = String(text).split(/[\s,|]+/).filter(Boolean);
      const out = { count: 0, used: 0, skipped: [] };
      if (!tokens.length) return out;
      const before = this._snap();
      const undo = this.undoStack.slice();
      const span = repeat ? this.length - start : Math.min(tokens.length, this.length - start);
      for (let j = 0; j < span; j++) {
        const tok = tokens[j % tokens.length];
        const i = start + j;
        out.used++;
        if (tok === '.') continue;
        const had = this.cells[i].target;
        if (tok === '-') { if (had) { this.cells[i].target = null; out.count++; } continue; }
        const s = this.slot(i);
        const tone = degreeTone(s.chord, s.key, tok);
        if (!tone) { out.skipped.push({ i, token: tok, why: `${s.chord.symbol}에는 ${TH().pretty(tok)} 음이 없어요` }); continue; }
        const place = nearestPlace(tone.pc, this.refFor(i), this.homeFor());
        if (!place) { out.skipped.push({ i, token: tok, why: '자리를 찾지 못했어요' }); continue; }
        this.cells[i].target = place;
        this.anchor = Object.assign({}, place);
        if (!had || had.string !== place.string || had.fret !== place.fret) out.count++;
      }
      if (this._snap() !== before) {
        this.undoStack = undo;
        this.undoStack.push(before);
        if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
        this.redoStack = [];
      }
      return out;
    }

    // ---------- 저장 ----------
    toJSON() {
      return {
        v: 1,
        loops: this.loops,
        cells: this.cells.map((c) => ({ t: c.target ? [c.target.string, c.target.fret] : null, o: c.chord ? c.chord.ascii : null })),
      };
    }
    _apply(d) {
      const per = this.base.length;
      this.loops = clampLoops(d.loops);
      this.cells = Array.from({ length: per * this.loops }, (_, i) => {
        const x = d.cells && d.cells[i];
        const t = x && Array.isArray(x.t) ? { string: x.t[0], fret: x.t[1] } : null;
        const chord = x && typeof x.o === 'string' ? TH().parseChord(x.o) : null;
        return cellOf({ target: t, chord });
      });
      this._keys = null;
    }
    fits(d) {
      return !!d && Array.isArray(d.cells) && d.cells.length === this.base.length * clampLoops(d.loops);
    }
    // 저장한 라인 읽기 (되돌리기는 비운다). 칸 수가 이 진행과 다르면 false (그대로 둔다)
    load(d) {
      if (!this.fits(d)) return false;
      this._apply(d);
      this.undoStack = [];
      this.redoStack = [];
      const last = this.cells.slice().reverse().find((c) => c.target);
      if (last) this.anchor = Object.assign({}, last.target);
      return true;
    }
    // 지금 라인을 다른 라인으로 바꾸기 (되돌리기로 돌아올 수 있다: 저장한 라인과 지금 라인 비교)
    replace(d) {
      if (!this.fits(d)) return false;
      if (JSON.stringify(d) === this._snap()) return true;
      this._push();
      this._apply(d);
      return true;
    }
  }

  /* 라인 조옮김: 목표음은 모두 같은 반음 수만큼 옮긴다(같은 줄에 남을 수 있으면 같은 줄). 바꾼 코드도 함께 옮긴다.
   * 위로 갈지 아래로 갈지는 라인의 평균 음높이가 지판 가운데(D4 근처)에 가까워지는 쪽 — 그래서 C → F♯ → C처럼
   * 오가도 제자리로 돌아온다. shift를 주면 그만큼 (코드는 그대로인데 키 이름만 바뀐 경우 0) */
  // 가까운 쪽(−5~+5반음). 트라이톤은 곡 모델(song.js)과 같은 규칙: 출발 키 으뜸음이 C~F면 아래로, G♭~B면 위로
  // (그래야 오가도 제자리. 평균 음높이로 정하면 위·아래가 대칭이 아니라 목표음 하나짜리 라인이 한 옥타브씩 흘렀다)
  function chooseShift(d, fromKey, toKey) {
    const up = mod(toKey.pc - fromKey.pc, 12);
    if (!up) return 0;
    if (up === 6) return mod(fromKey.pc, 12) <= 5 ? -6 : 6;
    return up > 6 ? up - 12 : up;
  }
  function transposeData(d, fromKey, toKey, shift = null) {
    if (shift == null) shift = chooseShift(d, fromKey, toKey);
    const lo = FB().midiAt(6, 0);
    const hi = FB().midiAt(1, FB().MAX_FRET);
    return {
      v: 1,
      loops: d.loops,
      cells: d.cells.map((c) => {
        let t = null;
        if (c.t) {
          const from = { string: c.t[0], fret: c.t[1] };
          let m = midiOf(from) + shift;
          if (m < lo) m += 12;
          if (m > hi) m -= 12;
          const same = from.fret + (m - midiOf(from));
          const place = same >= 0 && same <= FB().MAX_FRET ? { string: from.string, fret: same } : closestPlace(m, from);
          t = place ? [place.string, place.fret] : null;
        }
        let o = null;
        if (c.o) {
          const ch = TH().parseChord(c.o);
          o = ch ? TH().transposeChord(ch, fromKey, toKey).ascii : null;
        }
        return { t, o };
      }),
    };
  }

  // ---------- 내 라인 (이 브라우저에 저장) ----------
  const LIB_KEY = 'chordtone-target/lines/v1';
  const okKey = (k) => !!k && Number.isInteger(k.pc) && k.pc >= 0 && k.pc < 12;
  const validEntry = (x) => !!x && typeof x.id === 'string' && typeof x.name === 'string' && !!x.prog
    && typeof x.prog.text === 'string' && okKey(x.prog.key) && !!x.data && Array.isArray(x.data.cells);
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
    // 같은 이름이면 덮어쓴다. prog: { source, id, name, text, key }, data: Line.toJSON()
    save({ name, prog, data }) {
      const a = this._raw();
      const i = a.findIndex((x) => validEntry(x) && x.name === name);
      const id = i >= 0 ? a[i].id : `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const entry = {
        id, name,
        prog: { source: prog.source, id: prog.id || null, name: prog.name, text: prog.text, key: { pc: prog.key.pc, mode: prog.key.mode } },
        data, updated: Date.now(),
      };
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
  };

  TT.lines = {
    MAX_LOOPS, DEFAULT_ANCHOR, Line, library, LIB_KEY,
    midiOf, validPlace, placesOfPc, closestPlace, nearestPlace,
    degreeTone, degreeButtons, pentaTones, toneOf, motionText, shortStep, guideTones, guideLinks, transposeData, chooseShift,
    localKeys, sameKey, chordShape,
  };
})(typeof window !== 'undefined' ? window : globalThis);
