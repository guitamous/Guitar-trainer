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

  /* 필인 갈래 (12-14, 사용자: "아직도 나는 기계적 루프 틀어놓은것처럼 들렸는데" → 퀄리티 올리기): 프리셋마다 두세 가지.
   *  마디 번호로 고른다(한 마디의 네 박이 같은 필인을 친다). 첫 번째가 프리셋의 필인. 편집한 패턴 · 내 패턴은 제 필인 하나 */
  const FILL_VARIANTS = {
    swing: [SWING_FILL,
      rows({ ride: 'x... X.g. .... ....', pedal: '.... x... .... ....', snare: '.... .... x.gx x.x.', kick: 'g... g... .... ...x' }),
      rows({ ride: 'x... X.g. x... ....', pedal: '.... x... .... ....', snare: '.... .... ..x. x.g.', tomLo: '.... .... .... ..x.', kick: 'g... g... g... ....' })],
    shuffle: [null,
      rows({ hat: 'x.g. x.g. x.g. ....', snare: '.... X... ..x. xxX.', kick: 'x... .... x... ....' })],
    rock8: [null,
      rows({ hat: 'x.x. x.x. .... ....', snare: '.... X... x.x. x.x.', kick: 'x... .... x... ....' }),
      rows({ hat: 'x.x. x.x. x.x. ....', snare: '.... X... .... x...', tomHi: '.... .... .... ..x.', tomLo: '.... .... .... ...x', kick: 'x... .... x.x. ....' })],
    funk16: [null,
      rows({ hat: 'xgxg xgxg .... ....', snare: '.... X..g xxgx ....', tomHi: '.... .... .... xx..', tomLo: '.... .... .... ..xx', kick: 'x..x .... ..x. ....' })],
  };
  FILL_VARIANTS.two = FILL_VARIANTS.swing;
  const barHash = (bar, salt = 0) => { let h = Math.imul((bar | 0) + 1 + salt * 7919, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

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
  /* 변주 다듬기 (12-14, vary): 에너지가 높을수록 · 프레이즈 끝 마디(phraseBar 3)일수록 스네어 콤핑이 잦고, 프레이즈 끝 4박 뒷박에 킥 '밤'이 잦다.
   *  스네어 콤핑의 세기도 고르게 흔든다 (고스트가 많고 가끔 세게) */
  function compHitsVary(beat, rng, energy = 0, phraseBar = null, scene = null) {
    const out = [];
    const more = (1 + 0.7 * energy) * (phraseBar === 3 ? 1.4 : 1);
    const sn = scene && scene.snare != null ? scene.snare : 1; // 장면의 스네어 · 킥 잦기 배율
    const kk = scene && scene.kick != null ? scene.kick : 1;
    if (rng() < Math.min(0.42, 0.2 * more * sn)) out.push({ inst: 'snare', sub: 2, lvl: rng() < 0.6 ? 1 : rng() < 0.85 ? 2 : 3 });
    if (beat === 3 && rng() < Math.min(0.5, 0.12 * more * kk * (phraseBar === 3 ? 1.6 : 1))) out.push({ inst: 'kick', sub: 2, lvl: 2 });
    if (kk > 1.2 && beat === 1 && rng() < 0.1 * kk) out.push({ inst: 'kick', sub: 2, lvl: 1 }); // 킥이 신난 장면: 2박 뒷박에도 가끔
    if (beat === 1 && energy > 0.3 && rng() < 0.12) out.push({ inst: 'snare', sub: 3, lvl: 1 }); // 셋잇단 끝 고스트 (스네어 수다)
    return out;
  }
  /* 한 박에 칠 것들: at = { beat(마디 안 0~3), bar(진행 처음부터 센 마디), barCount }
   * opts = { swing, fill, comp, rng }. 돌려주는 것 [{ inst, sub, lvl, offset(박 안 위치 0~1) }] */
  /* opts.vary (12-14, 앱이 켠다): 필인 갈래 · 반 마디 필인 · 필인 크레센도 · 라이드 변주 · 에너지(opts.energy −1 ~ 1) · 프레이즈 끝(opts.phraseBar 0 ~ 3)의 변주 ·
   *  컴핑이 치는 자리(opts.avoidSubs: 이 박의 16분 칸들)는 스네어 콤핑을 비운다 (band.md 3단계 '드럼의 변주와 서로 비켜 간다') */
  function beatHits(pattern, at, opts = {}) {
    const fill = opts.fill || 'none';
    const fillBar = !!pattern.fill && (isFillBar(at.bar, at.barCount, fill) || (!!opts.vary && !!opts.forceFill)); // forceFill: 장면이 바뀌기 앞 마디 (눈맞춤 신호, scene.js)
    const vary = !!opts.vary;
    const energy = Number.isFinite(opts.energy) ? opts.energy : 0;
    let fillGrid = pattern.fill;
    let halfFill = false;
    if (fillBar && vary) {
      const vs = FILL_VARIANTS[pattern.id];
      if (vs && presetById(pattern.id) === pattern) { const k = Math.floor(barHash(at.bar, 1) * vs.length); fillGrid = vs[k] || pattern.fill; }
      halfFill = energy < 0.2 && barHash(at.bar, 2) < 0.5; // 얌전할 때는 반 마디만 (앞 두 박은 그대로 타임)
    }
    const useFill = fillBar && !(halfFill && at.beat < 2);
    const grid = useFill ? fillGrid : pattern.grid;
    const pbar = useFill ? 0 : ((at.bar % pattern.bars) + pattern.bars) % pattern.bars;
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
    const study = (vary && opts.study) || null; // 공부 차수가 정한 것 (js/study.js, docs/study.md). 둘 다 12-17 밤에 연주자 모드와 같이 지워서 지금은 늘 null
    if (at.beat === 0 && pattern.crashAfterFill && pattern.fill && isFillBar(at.bar - 1, at.barCount, fill) && !(study && study.crashAfterFill === false)) {
      hits.push({ inst: 'crash', sub: 0, lvl: 2 });
      const k = hits.find((h) => h.inst === 'kick' && h.sub === 0);
      if (k) k.lvl = Math.max(k.lvl, 2); else hits.push({ inst: 'kick', sub: 0, lvl: 2 });
    }
    const rng = opts.rng || Math.random;
    /* 공부 19차 (연주자 모드 · 스윙 패턴): 킥 · 스네어를 실제 드러머의 자리 몫으로 (study.groove: 박마다 킥 [박 위, 스윙 엇박] · 스네어 [박 위, 셋잇단 가운데, 스윙 엇박]의 마디당 몫).
     *  실제(GMD 스윙 드러머 넷 · 사람이 친 스윙 편곡 MIDI 102곡)는 킥을 네 박에 깔지 않고 마디에 한두 번, 그 절반 넘게를 엇박(2& · 4&)에 친다. 스네어 컴핑은 박 위 · 셋잇단 가운데 · 엇박에 고루.
     *  그래서 그리드의 네 박 고스트 킥(페더링)과 예전 컴핑(compHitsVary)을 이것으로 바꾼다. 세기 모양은 place가 같은 표(drumfeel)로 입힌다 */
    const G = study && study.groove && pattern.id === 'swing' && !useFill ? study.groove : null;
    if (G) {
      for (let i = hits.length - 1; i >= 0; i--) if (hits[i].inst === 'kick' && hits[i].sub === 0 && hits[i].lvl === 1) hits.splice(i, 1);
      const more = (1 + G.e * energy) * (opts.phraseBar === 3 ? G.end : 1);
      const avoid = opts.avoidSubs || null;
      const add = (inst, sub, p, lvl) => { if (rng() < Math.min(0.75, p) && !hits.some((x) => x.inst === inst && x.sub === sub) && !(inst === 'snare' && avoid && avoid.has(sub))) hits.push({ inst, sub, lvl }); };
      const K = G.kick[at.beat];
      add('kick', 0, K[0] * (1 + G.ke * energy), rng() < 0.5 ? 1 : 2); // 킥은 여리게 · 보통 반반 (실제 킥 세기 0.43 ↔ 라이드 0.59: 앱의 1 · 2 단계를 섞으면 그 비율)
      add('kick', 2, K[1] * (1 + G.ke * energy), rng() < 0.5 ? 1 : 2);
      const N = G.snare[at.beat];
      add('snare', 0, N[0] * more, at.beat === 1 || at.beat === 3 ? 2 : 1);
      add('snare', 1, N[1] * more, 1);
      add('snare', 2, N[2] * more, rng() < 0.6 ? 1 : 2);
    }
    if (opts.comp && pattern.comp && !fillBar && !G) {
      const avoid = opts.avoidSubs || null;
      (vary ? compHitsVary(at.beat, rng, energy, opts.phraseBar, opts.scene) : compHits(at.beat, rng)).forEach((h) => {
        if (avoid && h.inst === 'snare' && avoid.has(h.sub)) return; // 컴핑이 치는 자리는 비켜 준다
        if (!hits.some((x) => x.inst === h.inst && x.sub === h.sub)) hits.push(h);
      });
    }
    if (vary && !useFill) {
      // 라이드 변주 (스윙): 1 · 3박에 가끔 '딩-아' (에너지가 높을수록), 2 · 4박 뒷박(스킵 노트)을 가끔 빼기
      if (grid.ride && pattern.feel === 'swing') {
        if ((at.beat === 0 || at.beat === 2) && rng() < 0.1 + 0.2 * Math.max(0, energy)) hits.push({ inst: 'ride', sub: 2, lvl: 1 });
        if ((at.beat === 1 || at.beat === 3) && rng() < 0.08) { const k = hits.findIndex((h) => h.inst === 'ride' && h.sub === 2); if (k >= 0) hits.splice(k, 1); }
      }
      // 8비트 · 펑크: 프레이즈 끝 마디 4박 뒷박에 가끔 오픈 하이햇
      if ((pattern.id === 'rock8' || pattern.id === 'funk16') && opts.phraseBar === 3 && at.beat === 3 && rng() < 0.35) {
        const k = hits.findIndex((h) => h.inst === 'hat' && h.sub === 2);
        if (k >= 0) hits[k] = { inst: 'open', sub: 2, lvl: 2 };
      }
    }
    let out = hits;
    if (vary && opts.scene) out = sceneHits(out, pattern, at, opts, rng, useFill, fillBar);
    if (vary && opts.stop) out = stopHits(out, pattern, at); // 스톱 타임: 1박에 다 같이 '빵', 나머지는 하이햇만 (장면 안의 사건)
    if (vary && opts.peak && at.beat === 0 && !opts.stop && !out.some((h) => h.inst === 'crash')) { // 같이 쌓아 올린 세기가 꼭대기에 닿는 마디: 크래시 + 킥 (지휘, 12-15)
      out = out.concat([{ inst: 'crash', sub: 0, lvl: 2 }]);
      if (!out.some((h) => h.inst === 'kick' && h.sub === 0)) out.push({ inst: 'kick', sub: 0, lvl: 2 });
    }
    // 필인 크레센도: 필인으로 치는 박은 점점 세게
    if (vary && useFill) { const m = [0.88, 0.95, 1.05, 1.15][at.beat] || 1; out.forEach((h) => { if (h.inst !== 'ride' && h.inst !== 'pedal' && h.inst !== 'hat') h.velMul = m; }); }
    const s = swingOf(pattern, opts.swing);
    return out.map((h) => Object.assign(h, { offset: subOffset(h.sub, s) }));
  }

  /* 장면 (12-14 밤, scene.js): 그루브 위에 장면의 드럼 지시를 얹는다.
   *  ride 'hat' 라이드 대신 닫힌 하이햇 · 'none' 라이드 빼기 / hatToRide 하이햇을 라이드로 / rim 스네어를 사이드 스틱으로 / only 이 악기만 /
   *  bell 라이드 벨(스윙 2 · 4박, 스트레이트 박마다) / crash 블록 · 프레이즈 첫 박 크래시 / hatComp 하이햇 컴핑(스윙: 페달을 네 박 · 4박 뒷박에 열었다 닫기, 스트레이트: 엇박을 가끔 열기) /
   *  hatAll 페달 네 박 / half 하프타임(스네어는 3박만) / shaker 셰이커 16분 / toms 탐 필인(드럼롤) · 그루브에 가끔 탐 / swell 블록 끝 마디 3박에 심벌 스웰 */
  const TOM_ROLL = [
    [['snare', 2], ['snare', 1], ['snare', 2], ['snare', 1]],
    [['snare', 2], ['tomHi', 1], ['tomHi', 2], ['tomHi', 1]],
    [['tomHi', 3], ['tomHi', 2], ['tomLo', 2], ['tomLo', 2]],
    [['tomLo', 3], ['tomLo', 2], ['kick', 2], ['tomLo', 3]],
  ];
  function sceneHits(hits, pattern, at, opts, rng, useFill, fillBar) {
    const sc = opts.scene;
    const swing = pattern.feel === 'swing';
    let h = hits.slice();
    // 탐 필인: 필인 마디의 뒤 두 박(에너지가 높으면 네 박)을 드럼롤로
    if (sc.toms && fillBar && at.beat >= ((opts.energy || 0) > 0.7 ? 0 : 2)) {
      h = TOM_ROLL[at.beat].map(([inst, lvl], sub) => ({ inst, sub, lvl }));
      if (at.beat === 3) h.push({ inst: 'kick', sub: 0, lvl: 2 });
      return h;
    }
    if (sc.ride === 'hat') h = h.map((x) => (x.inst === 'ride' ? Object.assign({}, x, { inst: 'hat' }) : x));
    if (sc.ride === 'none') h = h.filter((x) => x.inst !== 'ride');
    if (sc.hatToRide) h = h.map((x) => (x.inst === 'hat' || x.inst === 'open' ? Object.assign({}, x, { inst: 'ride' }) : x));
    if (sc.rim) h = h.map((x) => (x.inst === 'snare' ? Object.assign({}, x, { inst: 'rim' }) : x));
    if (sc.half && !swing && !useFill) {
      h = h.filter((x) => !(x.inst === 'snare' && x.sub === 0) && !(x.inst === 'kick' && at.beat === 2));
      if (at.beat === 2) h.push({ inst: 'snare', sub: 0, lvl: 3 });
    }
    if (sc.hatAll || (sc.hatComp && swing)) { if (!h.some((x) => x.inst === 'pedal' && x.sub === 0)) h.push({ inst: 'pedal', sub: 0, lvl: at.beat % 2 ? 2 : 1 }); }
    if (sc.hatComp && !useFill) {
      if (swing) { if (at.beat === 3 && rng() < 0.3) h.push({ inst: 'open', sub: 2, lvl: 1 }); }
      else h = h.map((x) => (x.inst === 'hat' && x.sub === 2 && rng() < 0.3 ? Object.assign({}, x, { inst: 'open', lvl: 2 }) : x));
    }
    if (sc.bell && !useFill) {
      if (swing) { if (at.beat % 2 === 1) h.push({ inst: 'bell', sub: 0, lvl: 2 }); }
      else h.push({ inst: 'bell', sub: 0, lvl: at.beat === 0 ? 2 : 1 });
    }
    if (sc.shaker && !useFill) [2, 1, 1, 1].forEach((lvl, sub) => h.push({ inst: 'shaker', sub, lvl }));
    if (sc.toms && !useFill && at.beat === 3 && barHash(at.bar, 5) < 0.25) { h.push({ inst: 'tomHi', sub: 2, lvl: 1 }); h.push({ inst: 'tomLo', sub: 3, lvl: 2 }); }
    const phraseCrash = opts.study && opts.study.phraseCrash != null ? opts.study.phraseCrash : 0.5; // 공부 1차: 실제 편곡은 크래시가 드물다
    if (sc.crash && at.beat === 0 && (opts.blockStart || (opts.phraseStart && rng() < phraseCrash)) && !h.some((x) => x.inst === 'crash')) {
      h.push({ inst: 'crash', sub: 0, lvl: opts.blockStart ? 2 : 1 });
      if (!h.some((x) => x.inst === 'kick' && x.sub === 0)) h.push({ inst: 'kick', sub: 0, lvl: 2 });
    }
    if (sc.swell && opts.blockLast && at.beat === 2) h.push({ inst: 'swell', sub: 0, lvl: 2 });
    if (sc.only) h = h.filter((x) => sc.only.includes(x.inst) || x.inst === 'crash');
    return h;
  }
  function stopHits(hits, pattern, at) {
    if (at.beat === 0) return [{ inst: 'crash', sub: 0, lvl: 2 }, { inst: 'kick', sub: 0, lvl: 3 }, { inst: 'snare', sub: 0, lvl: 2 }];
    if (pattern.feel === 'swing') return at.beat % 2 ? [{ inst: 'pedal', sub: 0, lvl: 1 }] : [];
    return at.beat % 2 ? [{ inst: 'hat', sub: 0, lvl: 1 }] : [];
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
    // 장면에서만 쓰는 소리 (12-14 밤, 편집 창 줄에는 없다): 라이드 벨(높고 짧게 '땡') · 심벌 스웰(천천히 부풀어 다음 마디로)
    bell: (c, o, t, v) => { metal(c, o, t, { peak: 0.08 * v, decay: 0.55, bp: 10500, hp: 7600, mult: 2.35 }); drop(c, o, t, { from: 3800, to: 3750, time: 0.05, peak: 0.05 * v, decay: 0.25, type: 'sine' }); },
    swell: (c, o, t, v) => { noise(c, o, t, { filters: [['highpass', 3800]], peak: 0.11 * v, attack: 0.9, decay: 0.45 }); metal(c, o, t + 0.75, { peak: 0.05 * v, decay: 0.9, bp: 6800, hp: 3800, mult: 1.2 }); },
  };
  /* 악기마다 기본 크기 (12-21 밤, 사용자: "드럼 소리크기 개개별로 조절할수있어?" → "하이헷소리 좀 줄이려고 하이헷만 좀 줄일까 그냥 / 필인이나 심벌은 좋은데 라이드 하이헷은 좀 약하게가고싶어"):
   *  하이햇(닫힘 · 페달) · 라이드는 10 dB쯤, 오픈 하이햇 · 라이드 벨은 9 dB쯤 낮춘다 (4 · 3 dB로 시작해 두 단계 더). 필인(스네어 · 탐) · 크래시 · 킥은 그대로.
   *  이 소리들은 크기가 세기에 그대로 비례해서 소리 결은 안 바뀐다. 악기마다 게이지(EQ 탭)는 만들지 않음 (사용자가 이걸로 충분하다고) */
  const LEVEL = { hat: 0.32, pedal: 0.32, ride: 0.32, open: 0.35, bell: 0.35 }; // 처음 0.63 · 0.7 → 사용자: "더줄여봐 두단계" (한 단계 3 dB, 그래서 하이햇 · 페달 · 라이드 −10 dB쯤 · 오픈 · 벨 −9 dB쯤)
  // 악기 하나 치기. backing: audio.js Backing (ctx, bus) 또는 같은 모양. bus를 따로 주면 거기로
  function play(backing, inst, t, vel, bus) {
    if (backing && backing.rec) { if (!VOICES[inst] || !(vel > 0)) return false; backing.rec(inst, t, Math.min(1.2, vel)); return true; } // 미디로 받기 (12-22, app.js): 소리 대신 받아 적는다
    const out = bus || backing.bus;
    const fn = VOICES[inst];
    if (!out || !fn || !(vel > 0)) return false;
    fn(backing.ctx, out, Math.max(t, backing.ctx.currentTime), Math.min(1.2, vel) * (LEVEL[inst] || 1));
    return true;
  }
  /* 한 박 예약: at = { t(박 시각), spb(박 길이 초), beat, bar, barCount }
   * opts = { swing, fill, comp, human, volume, rng }. 친 것들을 돌려준다 (확인용) */
  /* 실제 드러머의 박자감 (12-15, js/drumfeel.js ← tools/gmd-drums.js, Groove MIDI Dataset CC BY 4.0).
   *  사용자: "드럼과 베이스가 기능들은 준비됐는데 레퍼런스가 부족한거야? 아직도 나는 기계적 루프 틀어놓은것처럼 들렸는데" · "아직 기능구현되어있고 다 너무 어색한상태네"
   *  악기 · 마디 안 자리(16칸)마다 실제 드러머가 친 앞 · 뒤(평균) · 손맛 퍼짐 · 세기 모양을 쓴다. 무작위로 흔들던 것(±4ms · ±10%)을 대신한다.
   *  ms는 묶음 평균을 0으로 맞춘 값이라 박을 지키는 하이햇 · 라이드는 대략 박 위, 다른 악기가 그에 견줘 앞 · 뒤 (베이스 · 컴핑과 어긋나지 않게)
   *  → { ms 앞뒤(±15 안) · jit 손맛 퍼짐(2 ~ 5ms) · vel 세기 배율(0.75 ~ 1.25, 자리의 세기 모양을 반쯤) · vj 세기 퍼짐 } | null (자료 없음: 예전처럼) */
  const FEEL_STYLE = { swing: 'swing', two: 'swing', hat24: 'swing', ballad: 'swing', shuffle: 'shuffle', bossa: 'bossa', rock8: 'rock', funk16: 'funk' };
  const FEEL_ALIAS = { rim: 'snare', bell: 'ride' }; // 그 자리에 자료가 없으면 비슷한 악기로
  function feelOf(pattern, inst, beat, sub) {
    const F = TT.drumFeel;
    if (!F || !F.styles || !pattern) return null;
    const key = FEEL_STYLE[pattern.id] || (pattern.feel === 'swing' ? 'swing' : 'rock');
    const tries = [F.styles[key], key === 'shuffle' ? F.styles.swing : null].filter(Boolean); // 셔플은 자료가 얇아 없는 칸은 스윙에서
    for (const st of tries) {
      for (const k of [inst, FEEL_ALIAS[inst]]) {
        const C = k && st.inst[k];
        if (!C) continue;
        let c = C[beat * 4 + sub];
        for (let d = 1; !c && d < 4; d++) c = C[((beat + d) % 4) * 4 + sub]; // 그 박에 없으면 다른 박의 같은 칸
        if (!c) continue;
        const mv = st.mv[k] || c[3];
        return { ms: Math.max(-15, Math.min(15, c[1])), jit: Math.max(2, Math.min(5, 0.3 * c[2])), vel: Math.max(0.75, Math.min(1.25, Math.sqrt(c[3] / mv))), vj: Math.max(0.04, Math.min(0.12, (0.5 * c[4]) / Math.max(0.1, c[3]))) };
      }
    }
    return null;
  }
  const gauss = (rng) => { let s = 0; for (let i = 0; i < 4; i++) s += rng(); return (s - 2) * Math.sqrt(3); }; // 평균 0 · 퍼짐 1쯤 (네 개 더하기)

  function scheduleBeat(backing, pattern, at, opts = {}) {
    if (!pattern || !backing || !backing.bus) return [];
    const rng = opts.rng || Math.random;
    const hits = place(pattern, at, opts, beatHits(pattern, at, Object.assign({}, opts, { rng })), rng);
    hits.forEach((h) => play(backing, h.inst, h.time, h.vel));
    return hits;
  }
  // 박 안 칠 것들의 시간 · 세기 (h.time · h.vel): 스윙 자리 · 에너지 · 장면 세기 · 사람처럼(실제 드러머의 자리마다 앞 · 뒤 · 세기 모양)
  function place(pattern, at, opts, hits, rng = opts.rng || Math.random) {
    const volume = opts.volume == null ? 0.8 : opts.volume;
    const energy = Number.isFinite(opts.energy) ? opts.energy : 0;
    const touch = opts.vary ? (1 + 0.12 * energy) * (1 + (barHash(at.bar, 3) - 0.5) * 0.08) * (opts.scene && opts.scene.vol ? opts.scene.vol : 1) : 1; // 에너지 · 마디마다 손맛(±4%) · 장면 세기
    hits.forEach((h) => {
      let t = at.t + h.offset * at.spb;
      let v = VEL[h.lvl] * volume * touch * (h.velMul || 1);
      if (opts.human) {
        const fe = opts.vary ? feelOf(pattern, h.inst, at.beat, h.sub) : null;
        if (fe) { // 실제 드러머의 자리마다 앞 · 뒤 · 세기 모양 (12-15)
          t += (fe.ms + gauss(rng) * fe.jit) / 1000;
          v *= fe.vel * (1 + gauss(rng) * fe.vj);
        } else {
          t += (rng() - 0.5) * 0.008;
          v *= 1 + (rng() - 0.5) * 0.2;
          if (opts.vary && (h.inst === 'ride' || h.inst === 'hat')) t -= 0.002; // 라이드 · 하이햇은 박을 아주 조금 앞서 (재즈 드러머의 '앞에서 끌기')
        }
      }
      h.time = t;
      h.vel = v;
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
    row, normalize, clone, presetById, subOffset, swingOf, isFillBar, beatHits, scheduleBeat, countIn, play, library, LIB_KEY, TOM_ROLL, feelOf, place,
  };
})(typeof window !== 'undefined' ? window : globalThis);
