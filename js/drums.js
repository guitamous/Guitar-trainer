/*
 * drums.js — 드럼머신 (합성 드럼 · 패턴 · 스윙 · 필인 · 내 패턴)
 *  - 소리는 전부 Web Audio로 합성한다 (샘플 파일 없음). 반주(audio.js Backing)의 출력(bus)에 연결한다
 *  - 한 마디 = 16칸(16분음표). 패턴은 1마디 또는 2마디. 박을 예약할 때 그 박 안의 칸들을 함께 예약한다 (app.js 스케줄러)
 *  - 박 안 위치: 1칸 0, 3칸(8분 뒷박) s, 2칸 s/2, 4칸 s + (1−s)/2  (s = 스윙 비율, 0.5 스트레이트 ~ 0.75)
 *  - 기획: docs/drum-machine.md
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  // 악기: 편집 창의 줄 순서
  const INSTRUMENTS = Object.freeze([
    { id: 'ride', name: '라이드' }, { id: 'crash', name: '크래시' }, { id: 'open', name: '오픈 하이햇' },
    { id: 'hat', name: '하이햇' }, { id: 'pedal', name: '하이햇 페달' }, { id: 'snare', name: '스네어' },
    { id: 'rim', name: '사이드 스틱' }, { id: 'tomHi', name: '하이 탐' }, { id: 'tomLo', name: '로우 탐' },
    { id: 'kick', name: '킥' }, { id: 'brush', name: '브러시 스윕' }, { id: 'shaker', name: '셰이커' },
  ]);
  const IDS = INSTRUMENTS.map((x) => x.id);
  const STEPS = 16;
  const VEL = [0, 0.45, 0.75, 1]; // 세기 0 끔 · 1 약하게(고스트) · 2 보통 · 3 세게(악센트)
  const SWING_RANGE = [0.5, 0.75];
  const FILLS = Object.freeze(['none', '4', '8', 'loop']);

  // ---------- 패턴 ----------
  // 글로 적은 줄 → 세기 배열. '.' 0, 'g' 1, 'x' 2, 'X' 3. 빈칸·|는 읽기 쉽게 띄운 것
  function row(text) {
    return Array.from(String(text).replace(/[\s|]/g, ''), (ch) => ({ '.': 0, g: 1, x: 2, X: 3 }[ch] || 0));
  }
  const rows = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, row(v)]));
  const SWING_RIDE = 'x... X.g. x... X.g.';
  const SWING_FILL = rows({ ride: 'x... X.g. .... ....', pedal: '.... x... .... ....', snare: '.... .... x.x. ....', tomHi: '.... .... .... x...', tomLo: '.... .... .... ..x.', kick: 'g... g... .... ..x.' });
  const PRESETS = Object.freeze([
    { id: 'swing', name: '스윙 (라이드)', bars: 1, feel: 'swing', swing: 0.64, crashAfterFill: true, comp: true,
      grid: rows({ ride: SWING_RIDE, pedal: '.... x... .... x...', kick: 'g... g... g... g...' }), fill: SWING_FILL },
    { id: 'two', name: '투필', bars: 1, feel: 'swing', swing: 0.64, crashAfterFill: true, comp: true,
      grid: rows({ ride: SWING_RIDE, pedal: '.... x... .... x...', kick: 'x... .... x... ....' }), fill: SWING_FILL },
    { id: 'ballad', name: '발라드 (브러시)', bars: 1, feel: 'swing', swing: 0.62, crashAfterFill: false, comp: false,
      grid: rows({ brush: 'x... x... x... x...', snare: '.... g... .... g...', pedal: '.... g... .... g...', kick: 'g... .... g... ....' }), fill: null },
    { id: 'bossa', name: '보사노바', bars: 2, feel: 'straight', swing: 0.5, crashAfterFill: false, comp: false,
      grid: rows({ rim: 'x.....x.....x... ....x.....x.....', hat: 'x.g.x.g.x.g.x.g. x.g.x.g.x.g.x.g.', kick: 'x.....g.x.....g. x.....g.x.....g.' }), fill: null },
    { id: 'shuffle', name: '셔플 (블루스)', bars: 1, feel: 'swing', swing: 0.67, crashAfterFill: true, comp: false,
      grid: rows({ hat: 'x.g. x.g. x.g. x.g.', snare: '.... X... .... X...', kick: 'x... .... x... ....' }),
      fill: rows({ hat: 'x.g. x.g. .... ....', snare: '.... X... x.x. x.X.', kick: 'x... .... x... ....' }) },
    { id: 'rock8', name: '8비트', bars: 1, feel: 'straight', swing: 0.5, crashAfterFill: true, comp: false,
      grid: rows({ hat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... .... x.x. ....' }),
      fill: rows({ hat: 'x.x. x.x. x.x. ....', snare: '.... X... .... gxxX', kick: 'x... .... x.x. ....' }) },
    { id: 'funk16', name: '16비트 펑크', bars: 1, feel: 'straight', swing: 0.5, crashAfterFill: true, comp: false,
      grid: rows({ hat: 'xgxg xgxg xgxg xgxg', snare: '.... X..g .g.. X..g', kick: 'x..x .... ..x. ....' }),
      fill: rows({ hat: 'xgxg xgxg xgxg ....', snare: '.... X..g .g.. ....', tomHi: '.... .... .... xx..', tomLo: '.... .... .... ..xx', kick: 'x..x .... ..x. ....' }) },
    { id: 'hat24', name: '하이햇 2·4 (재즈 메트로놈)', bars: 1, feel: 'swing', swing: 0.64, crashAfterFill: false, comp: false,
      grid: rows({ pedal: '.... x... .... x...' }), fill: null },
  ].map(Object.freeze));

  // 패턴 다듬기: 모르는 악기는 빼고, 칸 수·세기·값을 맞춘다. 쓸 수 없으면 null
  function normalize(p) {
    if (!p || typeof p !== 'object' || !p.grid || typeof p.grid !== 'object') return null;
    const bars = p.bars === 2 ? 2 : 1;
    const fixRow = (r, n) => Array.from({ length: n }, (_, i) => { const v = Math.round(Number(Array.isArray(r) ? r[i] : 0)); return v >= 1 && v <= 3 ? v : 0; });
    const fixGrid = (g, n) => {
      const out = {};
      IDS.forEach((id) => { if (Array.isArray(g[id]) && g[id].some((v) => Number(v) > 0)) out[id] = fixRow(g[id], n); });
      return out;
    };
    const swing = Number(p.swing);
    const fill = p.fill && typeof p.fill === 'object' ? fixGrid(p.fill, STEPS) : null;
    return {
      id: typeof p.id === 'string' && p.id ? p.id.slice(0, 40) : `d${Date.now().toString(36)}`,
      name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 40) : '내 패턴',
      bars,
      feel: p.feel === 'straight' ? 'straight' : 'swing',
      swing: Number.isFinite(swing) ? Math.min(SWING_RANGE[1], Math.max(SWING_RANGE[0], swing)) : 0.64,
      grid: fixGrid(p.grid, STEPS * bars),
      fill: fill && Object.keys(fill).length ? fill : null,
      crashAfterFill: !!p.crashAfterFill,
      comp: !!p.comp,
    };
  }
  const clone = (p) => JSON.parse(JSON.stringify(p));
  const presetById = (id) => PRESETS.find((p) => p.id === id) || null;

  // ---------- 타이밍 ----------
  // 16분 칸 하나(sub 0~3)의 박 안 위치 (박 길이 = 1)
  function subOffset(sub, s) {
    if (sub === 0) return 0;
    if (sub === 2) return s;
    if (sub === 1) return s / 2;
    return s + (1 - s) / 2;
  }
  const swingOf = (pattern, swing) => (pattern.feel === 'swing' ? (Number.isFinite(swing) ? Math.min(SWING_RANGE[1], Math.max(SWING_RANGE[0], swing)) : pattern.swing) : 0.5);
  // 필인 마디인지: bar = 진행 처음부터 센 마디 번호, barCount = 한 바퀴 마디 수
  function isFillBar(bar, barCount, mode) {
    if (bar < 0) return false;
    if (mode === '4') return (bar + 1) % 4 === 0;
    if (mode === '8') return (bar + 1) % 8 === 0;
    if (mode === 'loop') return barCount > 0 && (bar + 1) % barCount === 0;
    return false;
  }
  // 스윙 변주: 박마다 가끔 스네어 콤핑(뒷박), 4박 뒷박에 가끔 킥 '밤'
  function compHits(beat, rng) {
    const out = [];
    if (rng() < 0.2) out.push({ inst: 'snare', sub: 2, lvl: rng() < 0.5 ? 1 : 2 });
    if (beat === 3 && rng() < 0.12) out.push({ inst: 'kick', sub: 2, lvl: 2 });
    return out;
  }
  /* 한 박에 칠 것들: at = { beat(마디 안 0~3), bar(진행 처음부터 센 마디), barCount }
   * opts = { swing, fill, comp, rng }. 돌려주는 것 [{ inst, sub, lvl, offset(박 안 위치 0~1) }] */
  function beatHits(pattern, at, opts = {}) {
    const fill = opts.fill || 'none';
    const fillBar = !!pattern.fill && isFillBar(at.bar, at.barCount, fill);
    const grid = fillBar ? pattern.fill : pattern.grid;
    const pbar = fillBar ? 0 : ((at.bar % pattern.bars) + pattern.bars) % pattern.bars;
    const hits = [];
    IDS.forEach((inst) => {
      const r = grid[inst];
      if (!r) return;
      for (let sub = 0; sub < 4; sub++) {
        const lvl = r[pbar * STEPS + at.beat * 4 + sub] || 0;
        if (lvl) hits.push({ inst, sub, lvl });
      }
    });
    // 필인 다음 마디 1박: 크래시 + 킥
    if (at.beat === 0 && pattern.crashAfterFill && pattern.fill && isFillBar(at.bar - 1, at.barCount, fill)) {
      hits.push({ inst: 'crash', sub: 0, lvl: 2 });
      const k = hits.find((h) => h.inst === 'kick' && h.sub === 0);
      if (k) k.lvl = Math.max(k.lvl, 2); else hits.push({ inst: 'kick', sub: 0, lvl: 2 });
    }
    if (opts.comp && pattern.comp && !fillBar) compHits(at.beat, opts.rng || Math.random).forEach((h) => { if (!hits.some((x) => x.inst === h.inst && x.sub === h.sub)) hits.push(h); });
    const s = swingOf(pattern, opts.swing);
    return hits.map((h) => Object.assign(h, { offset: subOffset(h.sub, s) }));
  }

  // ---------- 소리 (합성) ----------
  const noiseCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function noiseBuffer(ctx) {
    let b = noiseCache.get(ctx);
    if (!b) {
      b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.5), ctx.sampleRate); // 2.5초: 0.5초까지 늦게 시작해도 크래시 꼬리(1.45초)가 끝까지 남는다
      const d = b.getChannelData(0);
      let x = 22222;
      for (let i = 0; i < d.length; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; d[i] = x / 2147483648 - 1; }
      noiseCache.set(ctx, b);
    }
    return b;
  }
  // 감쇠 봉투: t에 0에서 peak로(attack) 올라갔다가 decay 동안 사라진다
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  // 잡음 한 번: 필터 하나 또는 둘(filters: [[type, freq, Q]])
  function noise(ctx, out, t, { filters, peak, attack = 0.001, decay }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    let node = src;
    filters.forEach(([type, freq, q]) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q == null ? 0.7 : q;
      node.connect(f);
      node = f;
    });
    const g = ctx.createGain();
    env(g, t, peak, attack, decay);
    node.connect(g);
    g.connect(out);
    src.start(t, (t * 7.31) % 0.5); // 잡음 버퍼의 다른 곳부터 (매번 같은 소리가 되지 않게)
    src.stop(t + attack + decay + 0.05);
  }
  // 음높이가 떨어지는 사인 (킥·탐)
  function drop(ctx, out, t, { from, to, time, peak, decay, type = 'sine' }) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + time);
    const g = ctx.createGain();
    env(g, t, peak, 0.003, decay);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
  // 금속성(라이드·크래시): 사각파 여섯 개를 비정수 배음으로 겹쳐 대역·고역 통과
  const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
  function metal(ctx, out, t, { peak, decay, bp, hp, mult = 1 }) {
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = bp;
    bpf.Q.value = 0.8;
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    METAL.forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = f * mult;
      o.connect(bpf);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
    bpf.connect(hpf);
    hpf.connect(g);
    g.connect(out);
  }
  const VOICES = {
    kick: (c, o, t, v) => { drop(c, o, t, { from: 115, to: 46, time: 0.11, peak: 0.8 * v, decay: 0.36 }); noise(c, o, t, { filters: [['highpass', 1600]], peak: 0.1 * v, decay: 0.006 }); },
    snare: (c, o, t, v) => { // 약하게 칠수록 어둡게 (브러시 탭처럼)
      noise(c, o, t, { filters: [['bandpass', 1300 + 1500 * v, 0.7]], peak: 0.42 * v, decay: 0.1 + 0.09 * v });
      drop(c, o, t, { from: 205, to: 165, time: 0.07, peak: 0.28 * v, decay: 0.11, type: 'triangle' });
    },
    rim: (c, o, t, v) => { noise(c, o, t, { filters: [['bandpass', 3200, 5]], peak: 0.55 * v, decay: 0.022 }); drop(c, o, t, { from: 1750, to: 1650, time: 0.02, peak: 0.22 * v, decay: 0.02 }); },
    hat: (c, o, t, v) => noise(c, o, t, { filters: [['highpass', 7200]], peak: 0.24 * v, decay: 0.045 }),
    open: (c, o, t, v) => noise(c, o, t, { filters: [['highpass', 6800]], peak: 0.18 * v, decay: 0.34 }),
    pedal: (c, o, t, v) => noise(c, o, t, { filters: [['highpass', 4800], ['lowpass', 11000]], peak: 0.24 * v, attack: 0.003, decay: 0.035 }),
    ride: (c, o, t, v) => { metal(c, o, t, { peak: 0.1 * v, decay: 0.85, bp: 8200, hp: 5600, mult: 1.6 }); drop(c, o, t, { from: 3400, to: 3300, time: 0.05, peak: 0.035 * v, decay: 0.18, type: 'triangle' }); },
    crash: (c, o, t, v) => { metal(c, o, t, { peak: 0.13 * v, decay: 1.7, bp: 6800, hp: 3800, mult: 1.2 }); noise(c, o, t, { filters: [['highpass', 4200]], peak: 0.1 * v, decay: 1.4 }); },
    tomHi: (c, o, t, v) => { drop(c, o, t, { from: 190, to: 140, time: 0.15, peak: 0.5 * v, decay: 0.32 }); noise(c, o, t, { filters: [['bandpass', 1200, 1]], peak: 0.06 * v, decay: 0.04 }); },
    tomLo: (c, o, t, v) => { drop(c, o, t, { from: 120, to: 85, time: 0.18, peak: 0.55 * v, decay: 0.42 }); noise(c, o, t, { filters: [['bandpass', 900, 1]], peak: 0.06 * v, decay: 0.05 }); },
    brush: (c, o, t, v) => noise(c, o, t, { filters: [['bandpass', 2800, 0.5]], peak: 0.11 * v, attack: 0.085, decay: 0.22 }),
    shaker: (c, o, t, v) => noise(c, o, t, { filters: [['bandpass', 7000, 1.5]], peak: 0.14 * v, attack: 0.008, decay: 0.05 }),
  };
  // 악기 하나 치기. backing: audio.js Backing (ctx, bus) 또는 같은 모양. bus를 따로 주면 거기로
  function play(backing, inst, t, vel, bus) {
    const out = bus || backing.bus;
    const fn = VOICES[inst];
    if (!out || !fn || !(vel > 0)) return false;
    fn(backing.ctx, out, Math.max(t, backing.ctx.currentTime), Math.min(1.2, vel));
    return true;
  }
  /* 한 박 예약: at = { t(박 시각), spb(박 길이 초), beat, bar, barCount }
   * opts = { swing, fill, comp, human, volume, rng }. 친 것들을 돌려준다 (확인용) */
  function scheduleBeat(backing, pattern, at, opts = {}) {
    if (!pattern || !backing || !backing.bus) return [];
    const rng = opts.rng || Math.random;
    const volume = opts.volume == null ? 0.8 : opts.volume;
    const hits = beatHits(pattern, at, Object.assign({}, opts, { rng }));
    hits.forEach((h) => {
      let t = at.t + h.offset * at.spb;
      let v = VEL[h.lvl] * volume;
      if (opts.human) { t += (rng() - 0.5) * 0.008; v *= 1 + (rng() - 0.5) * 0.2; }
      h.time = t;
      play(backing, h.inst, t, v);
    });
    return hits;
  }
  // 카운트인: 스틱 (첫 박 세게)
  function countIn(backing, t, accent, volume = 0.8) { return play(backing, 'rim', t, (accent ? 1 : 0.7) * volume); }

  // ---------- 내 패턴 (이 브라우저에 저장) ----------
  const LIB_KEY = 'chordtone-target/drums/v1';
  const store = () => (typeof localStorage !== 'undefined' ? localStorage : null);
  const library = {
    _raw() {
      try { const a = JSON.parse((store() && store().getItem(LIB_KEY)) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    },
    list() { return this._raw().map(normalize).filter(Boolean); },
    get(id) { return this.list().find((p) => p.id === id) || null; },
    _write(a) { try { store().setItem(LIB_KEY, JSON.stringify(a)); return true; } catch (e) { return false; } },
    // 같은 이름이면 덮어쓴다 (읽지 못하는 항목은 그대로 둔다)
    save(pattern) {
      const p = normalize(pattern);
      if (!p) return null;
      const a = this._raw();
      const i = a.findIndex((x) => normalize(x) && x.name === p.name);
      p.id = i >= 0 && typeof a[i].id === 'string' ? a[i].id : `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      if (i >= 0) a[i] = p; else a.push(p);
      return this._write(a) ? { pattern: p, overwritten: i >= 0 } : null;
    },
    remove(id) {
      const a = this._raw();
      const i = a.findIndex((x) => normalize(x) && x.id === id);
      if (i < 0) return false;
      a.splice(i, 1);
      return this._write(a);
    },
  };

  TT.drums = {
    INSTRUMENTS, IDS, STEPS, VEL, PRESETS, FILLS, SWING_RANGE,
    row, normalize, clone, presetById, subOffset, swingOf, isFillBar, beatHits, scheduleBeat, countIn, play, library, LIB_KEY,
  };
})(typeof window !== 'undefined' ? window : globalThis);
