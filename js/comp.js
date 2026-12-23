/*
 * comp.js — 컴핑 리듬 (12-14, docs/band.md 3 · 4 · 6단계 · docs/comping.md)
 *  사용자: "컴핑리듬 기능이나 만들고 전체적으로 퀄리티 올리는거에 최선을 다해야할것같네" → "네가 가능한 만큼, 최대한 만들어볼래?"
 *  - 마디마다 리듬 조각 하나를 고른다 (느낌마다 묶음, 밀도에 맞는 것이 잘 나온다). 코드는 칸마다 적어도 한 번 울린다
 *  - 앞당김: 코드가 바뀌기 바로 앞 엇박(4& · 2&)에서 다음 코드를 미리 친다. 그러면 그 코드의 머리는 다시 치지 않는다
 *  - 필인 마디는 뒤 절반을 쉬고(드럼 필인에 자리를 내준다), 다음 마디 1박에 세게 착지한다
 *  - 목표음 칸(작곡)은 그 칸의 머리를 비운다 (band.md 5단계 반응 1)
 *  - 에너지(−1 ~ 1): 바퀴 묶음의 곡선이나 잼 파트너의 자동 곡선. 밀도 · 세기에
 *  - 화면도 소리도 없다. 자리는 박 단위 스트레이트(0.5 = 8분 엇박). 스윙은 치는 쪽(app.js)이 드럼과 같은 비율로 민다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const frac = (x) => x - Math.floor(x);

  // 드럼 패턴 → 컴핑 느낌 (내 패턴은 스윙 느낌이면 스윙, 아니면 8비트 팝)
  const FEEL_OF = { swing: 'swing', hat24: 'swing', two: 'two', shuffle: 'shuffle', ballad: 'ballad', bossa: 'bossa', rock8: 'pop8', funk16: 'funk' };
  const feelOf = (pattern) => (!pattern ? 'swing' : FEEL_OF[pattern.id] || (pattern.feel === 'swing' ? 'swing' : 'pop8'));
  const FEEL_NAMES = { swing: '스윙', two: '투필', shuffle: '셔플', ballad: '발라드', bossa: '보사', pop8: '8비트', funk: '펑크' };

  // 리듬 조각: [자리(박), 길이(박), 세기, 표시] · a = 활동(0 쉼 ~ 1 바쁨). 표시 'u' 업 스트로크(위에서 아래로 · 조금 약하게) · 'arp' 펼치기 · 'm' 뮤트 스크래치(아주 짧고 약하게)
  const P = (name, a, hits, o = {}) => Object.freeze(Object.assign({ name, a, hits: hits.map(([at, len, v, f]) => Object.freeze({ at, len, v: v == null ? 0.8 : v, up: f === 'u', arp: f === 'arp', mute: f === 'm' })) }, o));
  const PATTERNS = Object.freeze({
    // 재즈 기타 · 피아노 컴핑: 짧게 끊어 치고(엇박은 더 짧게), 찰스턴 · 앞당김이 뼈대
    swing: [
      P('길게', 0.05, [[0, 3.4, 0.72]]),
      P('1 · 3박', 0.2, [[0, 1.3, 0.74], [2, 1.3, 0.7]]),
      P('앞당김만', 0.24, [[3.5, 1.2, 0.84]]),
      P('2& 길게', 0.28, [[1.5, 2.1, 0.8]]),
      P('찰스턴', 0.35, [[0, 0.85, 0.84], [1.5, 0.45, 0.7]]),
      P('뒤집은 찰스턴', 0.4, [[0.5, 0.45, 0.74], [2, 1.1, 0.78]]),
      P('2 · 4', 0.45, [[1, 0.4, 0.7], [3, 0.4, 0.72]]),
      P('2& · 4&', 0.55, [[1.5, 0.42, 0.74], [3.5, 0.6, 0.84]]),
      P('1& · 3&', 0.55, [[0.5, 0.38, 0.7], [2.5, 0.4, 0.74]]),
      P('찰스턴 + 4', 0.65, [[0, 0.7, 0.84], [1.5, 0.4, 0.7], [3, 0.45, 0.72]]),
      P('1 · 2& · 4&', 0.72, [[0, 0.6, 0.84], [1.5, 0.38, 0.7], [3.5, 0.55, 0.84]]),
      P('엇박 넷', 0.9, [[0.5, 0.3, 0.64], [1.5, 0.3, 0.7], [2.5, 0.3, 0.64], [3.5, 0.45, 0.8]]),
      P('쉬기', 0, [], { rest: true }),
    ],
    // 투필: 더 성기게, 길게
    two: [
      P('길게', 0.1, [[0, 3.4, 0.72]]),
      P('1 · 3박', 0.3, [[0, 1.6, 0.74], [2, 1.6, 0.7]]),
      P('앞당김만', 0.3, [[3.5, 1.2, 0.84]]),
      P('찰스턴', 0.45, [[0, 1, 0.82], [1.5, 0.5, 0.7]]),
      P('뒤집은 찰스턴', 0.5, [[0.5, 0.5, 0.74], [2, 1.4, 0.78]]),
      P('2& 길게', 0.4, [[1.5, 2.2, 0.8]]),
      P('2& · 4&', 0.65, [[1.5, 0.45, 0.74], [3.5, 0.6, 0.84]]),
      P('쉬기', 0, [], { rest: true }),
    ],
    // 셔플 블루스: 2 · 4 짧게 끊기 · 찰스턴
    shuffle: [
      P('길게', 0.05, [[0, 3.4, 0.74]]),
      P('앞당김만', 0.25, [[3.5, 1, 0.84]]),
      P('찰스턴', 0.35, [[0, 0.85, 0.84], [1.5, 0.42, 0.7]]),
      P('2 · 4 짧게', 0.45, [[1, 0.28, 0.8], [3, 0.28, 0.8]]),
      P('2& · 4&', 0.55, [[1.5, 0.35, 0.74], [3.5, 0.5, 0.84]]),
      P('1 · 2& · 4', 0.62, [[0, 0.55, 0.84], [1.5, 0.32, 0.7], [3, 0.32, 0.76]]),
      P('엇박 넷', 0.88, [[0.5, 0.24, 0.62], [1.5, 0.24, 0.7], [2.5, 0.24, 0.62], [3.5, 0.34, 0.78]]),
    ],
    // 발라드: 길게 깔고, 가끔 펼쳐 올라가기
    ballad: [
      P('길게', 0.1, [[0, 4, 0.7]]),
      P('2분 둘', 0.3, [[0, 2, 0.7], [2, 2, 0.64]]),
      P('3박 + 4박', 0.4, [[0, 3, 0.7], [3, 1.1, 0.62]]),
      P('1 · 2&', 0.45, [[0, 1.5, 0.7], [1.5, 2.5, 0.7]]),
      P('펼쳐 올라가기', 0.6, [[0, 4, 0.6, 'arp']]),
      P('1 · 3 · 4&', 0.62, [[0, 2, 0.7], [2, 1.5, 0.64], [3.5, 1, 0.72]]),
    ],
    // 보사노바: 두 마디로 엇갈리는 싱코페이션 (pair 0 · 1 마디)
    bossa: [
      P('1 · 2& · 4', 0.5, [[0, 0.45, 0.74], [1.5, 0.45, 0.7], [3, 0.45, 0.7]], { pair: 0 }),
      P('1 · 2& · 3&', 0.55, [[0, 0.45, 0.74], [1.5, 0.45, 0.7], [2.5, 0.45, 0.7]], { pair: 0 }),
      P('1& · 3', 0.4, [[0.5, 0.45, 0.7], [2, 0.9, 0.72]], { pair: 1 }),
      P('2 · 3&', 0.42, [[1, 0.45, 0.7], [2.5, 0.45, 0.72]], { pair: 1 }),
      P('1& · 2& · 4', 0.6, [[0.5, 0.4, 0.7], [1.5, 0.4, 0.7], [3, 0.45, 0.72]], { pair: 1 }),
      P('1 · 3', 0.25, [[0, 1.2, 0.72], [2, 1.2, 0.7]]),
      P('길게', 0.05, [[0, 3.6, 0.66]]),
    ],
    // 8비트 팝: 스트로크 (엇박은 업)
    pop8: [
      P('길게', 0.05, [[0, 3.8, 0.74]]),
      P('2분 둘', 0.25, [[0, 1.8, 0.76], [2, 1.8, 0.7]]),
      P('1 · 2& 길게', 0.35, [[0, 1.4, 0.8], [1.5, 2.4, 0.72]]),
      P('1 · 2& · 4', 0.45, [[0, 1.4, 0.8], [1.5, 1.4, 0.7], [3, 0.9, 0.7]]),
      P('4분 넷', 0.5, [[0, 0.9, 0.8], [1, 0.9, 0.64], [2, 0.9, 0.74], [3, 0.9, 0.64]]),
      P('다운 · 다운업 · 업다운업', 0.75, [[0, 0.9, 0.8], [1, 0.45, 0.66], [1.5, 0.45, 0.55, 'u'], [2.5, 0.45, 0.55, 'u'], [3, 0.45, 0.7], [3.5, 0.45, 0.55, 'u']]),
      P('8분 여덟', 0.95, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((at) => [at, 0.42, at % 1 ? 0.52 : at % 2 ? 0.66 : 0.78, at % 1 ? 'u' : ''])),
    ],
    // 16비트 펑크: 짧은 칩 · 뮤트 스크래치
    funk: [
      P('엇박 둘', 0.25, [[0.75, 0.18, 0.72], [2.75, 0.18, 0.72]]),
      P('뒷박 칩', 0.3, [[1, 0.15, 0.8], [3, 0.15, 0.8]]),
      P('1 · 2&', 0.35, [[0, 0.38, 0.84], [1.5, 0.28, 0.7]]),
      P('16분 B', 0.55, [[0.5, 0.15, 0.7], [1.5, 0.2, 0.75], [2.25, 0.15, 0.6], [3.5, 0.15, 0.7]]),
      P('16분 A', 0.6, [[0, 0.2, 0.84], [0.75, 0.15, 0.6], [1.5, 0.15, 0.7], [2.5, 0.15, 0.64], [3.25, 0.15, 0.6]]),
      P('16분 바쁨', 0.9, [[0, 0.15, 0.84], [0.25, 0.08, 0.36, 'm'], [0.75, 0.15, 0.6], [1.25, 0.08, 0.36, 'm'], [1.5, 0.15, 0.7], [2, 0.15, 0.6], [2.75, 0.15, 0.64], [3.5, 0.15, 0.7]]),
    ],
  });
  /* 느낌마다: ant 앞당김 확률 · repeat 앞 마디와 같은 조각에 곱하는 무게(재즈는 바꿔 가며, 팝 · 펑크 · 보사는 그루브를 지키며)
   *  max 한 마디 타격 수 · strum 줄 사이 시간(초, 아래 줄부터) · slow 박 길이가 이보다 짧으면(빠른 곡) 성기게 */
  const FEELS = Object.freeze({ // hand: 오른손 — 'finger' 손가락(엄지 + 세 손가락) · 'pick' 피크
    swing: { ant: 0.72, repeat: 0.55, max: 4, strum: 0.009, fast: 190, hand: 'finger' },
    two: { ant: 0.6, repeat: 0.7, max: 3, strum: 0.01, fast: 190, hand: 'finger' },
    shuffle: { ant: 0.55, repeat: 1.1, max: 4, strum: 0.008, fast: 170, hand: 'pick' },
    ballad: { ant: 0.35, repeat: 0.8, max: 3, strum: 0.022, fast: 120, hand: 'finger' },
    bossa: { ant: 0.55, repeat: 1.4, max: 4, strum: 0.006, fast: 180, pairs: true, hand: 'finger' },
    pop8: { ant: 0.45, repeat: 2.4, max: 8, strum: 0.012, fast: 170, hand: 'pick' },
    funk: { ant: 0.5, repeat: 2.4, max: 8, strum: 0.004, fast: 130, hand: 'pick' },
  });

  /* 오른손 (12-14, 사용자: "기타는 오른손 4개로 동시에 음 칠수있는거 외에는 스트로크같은걸로 미묘하게 차이있게 눌리잖아 그런것도 반영해볼까?"):
   *  손가락(재즈 · 발라드 · 보사): 넷까지는 엄지 + 세 손가락으로 한 번에 (손가락마다 0 ~ 4ms 어긋남), 다섯부터는 엄지로 쓸어내리기(조금 느리게).
   *  피크(팝 · 펑크 · 셔플): 늘 긁기 — 다운은 낮은 줄부터, 업은 높은 줄부터(위쪽 세 줄 위주, 그 아래는 약하게 스친다).
   *  줄 사이: 세게 칠수록 빠르게(6 ~ 18ms), 펑크 0.6배 · 발라드 1.6배, 줄마다 ±20%. 다운은 뒤 줄로 갈수록 조금 약하게(−10%). 뮤트는 빠르게.
   *  → [{ i(낮은 음부터 번호), dt(초), g(세기 배율) }] · bright(피킹 밝기 0 ~ 1) */
  function strokeOf({ n = 0, hand = 'pick', up = false, mute = false, v = 0.8, feel = 'swing' } = {}, rng = Math.random) {
    if (!n) return [];
    const idx = Array.from({ length: n }, (_, i) => i);
    if (hand === 'finger' && n <= 4 && !mute) return idx.map((i) => ({ i, dt: i === 0 ? 0 : rng() * 0.004, g: 1 })); // 한 번에 (엄지가 먼저 닿고 손가락이 거의 같이)
    const speed = (feel === 'funk' ? 0.6 : feel === 'ballad' ? 1.6 : 1) * (hand === 'finger' ? 1.4 : 1) * (mute ? 0.5 : 1);
    const gap = (0.006 + (1 - clamp(v, 0, 1)) * 0.012) * speed;
    const order = up ? idx.slice().reverse() : idx;
    let at = 0;
    return order.map((i, k) => {
      if (k) at += gap * (0.8 + rng() * 0.4);
      return { i, dt: at, g: up ? (k < 3 ? 1 - 0.05 * k : 0.4) : 1 - 0.1 * (k / Math.max(1, n - 1)) };
    });
  }
  const brightOf = ({ hand = 'pick', up = false, v = 0.8 } = {}) => clamp(0.25 + 0.55 * v + (hand === 'pick' ? 0.1 : -0.05) + (up ? 0.05 : 0), 0, 1);

  /* 밀도(0 ~ 1): 가운데 0.45. 에너지가 높으면 바쁘게, 빠른 곡이면 성기게,
   *  잼 파트너가 이 마디에서 빽빽하면(8음 넘게) 비켜 주고, 쉬면 채운다 (주고받기) */
  function densityOf({ feel = 'swing', bpm = 120, energy = 0, jamNotes = null } = {}) {
    const F = FEELS[feel] || FEELS.swing;
    let d = 0.45 + 0.25 * energy;
    if (bpm > F.fast) d -= Math.min(0.3, (bpm - F.fast) / 150);
    if (jamNotes != null) d += jamNotes >= 8 ? -0.15 : jamNotes === 0 ? 0.15 : 0;
    return clamp(d, 0.02, 0.98);
  }
  /* 에너지(−1 ~ 1): 잼 파트너가 자동이면 그 곡선(autoPos 0.5 ~ 3.5)을 그대로, 아니면 네 바퀴 묶음 — 얌전 → 활발 → 더 → 줄이기 (band.md 6단계).
   *  바퀴가 짧은 곡(8마디 아래)은 8마디를 한 바퀴로 친다 */
  const ARC = [-0.45, 0.1, 0.45, -0.1];
  function energyAt({ bar = 0, cycleBars = 8, autoPos = null } = {}) {
    if (autoPos != null) return clamp((autoPos - 2) / 1.5, -1, 1);
    const unit = Math.max(8, cycleBars || 8);
    const c = Math.floor(Math.max(0, bar) / unit) % 4;
    const inside = (Math.max(0, bar) % unit) / unit; // 바퀴 안에서 끝으로 갈수록 조금 더 (다음 바퀴로 밀어 준다)
    return clamp(ARC[c] + (c === 3 ? -0.1 : 0.12) * inside, -1, 1);
  }

  const weightedIdx = (ws, rng) => { const t = ws.reduce((x, y) => x + y, 0); let r = rng() * t; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; };

  /* 마디 하나 짓기.
   *  ctx = { feel, density, segs: [{ at 마디 안 시작 박, beats, starts 이 마디에서 시작하는 코드인가, avoid 머리를 비울 칸(목표음) }],
   *          nextChange 다음 마디 첫 박에 코드가 바뀌는가, prevAnticipated 앞 마디가 이 마디 첫 코드를 미리 쳤나, prevEmpty 앞 마디를 쉬었나,
   *          fillBar 필인 마디, landing 필인 다음 마디(착지), bassOn 베이스가 울리나, last 앞 마디의 조각 이름, bar 마디 번호(보사 두 마디 짝) }
   *  → { name, hits: [{ at, len, v, seg(칸 번호) | next(다음 마디 첫 코드), up, arp, mute }], anticipated, empty } */
  /* 10차 (컴핑 공부, 연주자 모드): 박 위 조각을 더 (실제 스윙 MIDI 113곡의 컴핑은 박 위 55% · 1 · 3박이 가장 많고 2 · 4박도 13%씩, 앱은 2& 24% · 박 위 44%) */
  const EXTRA = Object.freeze({
    // 12차 (보사 공부): 4&에서 다음 마디 코드를 미리 (실제 보사 MIDI 11곡: 코드가 바뀌는 자리의 30%가 앞당김 · 4& 11%, 앱 6% · 4& 0%)
    bossa: [
      P('1 · 2& · 4&', 0.55, [[0, 0.9, 0.74], [1.5, 0.9, 0.7], [3.5, 0.9, 0.72]], { pair: 0 }),
      P('1& · 3 · 4&', 0.55, [[0.5, 0.9, 0.7], [2, 0.9, 0.72], [3.5, 0.9, 0.72]], { pair: 1 }),
      P('2 · 3& · 4&', 0.5, [[1, 0.9, 0.7], [2.5, 0.9, 0.72], [3.5, 0.9, 0.72]], { pair: 1 }),
      P('1 · 3 · 4&', 0.5, [[0, 1.4, 0.74], [2, 1.4, 0.7], [3.5, 0.9, 0.72]], { pair: 0 }),
    ],
    // 11차 (발라드 공부): 1박 길게만이 아니라 2 · 4박 · 엇박에도, 짧게도 (실제 발라드 MIDI 43곡의 화음 타격: 1박 26 · 1& 8 · 2 12 · 2& 7 · 3 18 · 3& 11 · 4 12 · 4& 6%, 앱은 1박 52%)
    ballad: [
      P('1 · 3&', 0.35, [[0, 2.3, 0.7], [2.5, 1.4, 0.64]]),
      P('2 · 4', 0.4, [[1, 0.9, 0.64], [3, 0.9, 0.64]]),
      P('1& · 3', 0.4, [[0.5, 1.4, 0.66], [2, 1.8, 0.68]]),
      P('1 · 2 · 3', 0.48, [[0, 0.9, 0.7], [1, 0.45, 0.62], [2, 1.8, 0.66]]),
      P('1 · 1& · 3', 0.5, [[0, 0.45, 0.7], [0.5, 1.3, 0.64], [2, 1.8, 0.66]]),
      P('1 · 3 · 4', 0.55, [[0, 1.8, 0.7], [2, 0.9, 0.66], [3, 0.45, 0.62]]),
      P('1 · 2& · 3&', 0.5, [[0, 1.4, 0.7], [1.5, 0.9, 0.62], [2.5, 1.4, 0.64]]),
      P('2& · 3&', 0.38, [[1.5, 0.9, 0.64], [2.5, 1.4, 0.66]]),
    ],
    swing: [
      P('1 · 3 · 4', 0.6, [[0, 0.8, 0.84], [2, 0.8, 0.76], [3, 0.45, 0.72]]),
      P('1 · 2 · 3', 0.62, [[0, 0.6, 0.84], [1, 0.45, 0.7], [2, 0.7, 0.76]]),
      P('2 · 3 · 4&', 0.6, [[1, 0.45, 0.72], [2, 0.6, 0.78], [3.5, 0.55, 0.84]]),
      P('1 · 3&', 0.4, [[0, 1.2, 0.84], [2.5, 0.45, 0.72]]),
      P('1 · 2& · 3 · 4', 0.78, [[0, 0.6, 0.84], [1.5, 0.4, 0.7], [2, 0.6, 0.76], [3, 0.45, 0.72]]),
      P('넷 (1 · 2 · 3 · 4)', 0.85, [[0, 0.45, 0.8], [1, 0.4, 0.68], [2, 0.45, 0.76], [3, 0.4, 0.7]]),
    ],
  });
  function planBar(ctx, rng = Math.random) {
    const feel = PATTERNS[ctx.feel] ? ctx.feel : 'swing';
    const F = FEELS[feel];
    const SC = !ctx.study ? null : ctx.study.byFeel && ctx.study.byFeel[feel] ? ctx.study.byFeel[feel] : !ctx.study.feels || ctx.study.feels.includes(feel) ? ctx.study : null; // 10차 규칙 (js/study.js rules.comp: 스윙) · 11차부터 느낌마다 byFeel (발라드), 없으면 예전 그대로. 연주자 모드와 study.js는 12-17 밤에 지워서 지금은 늘 없음
    const segs = ctx.segs && ctx.segs.length ? ctx.segs : [{ at: 0, beats: 4, starts: true }];
    const fastBack = SC && SC.fastBack && ctx.bpm > F.fast ? SC.fastBack * Math.min(0.3, (ctx.bpm - F.fast) / 150) : 0; // 14차: 빠른 곡에서 densityOf가 줄인 몫을 조금 돌려준다 (실제 빠른 스윙 컴핑도 마디당 2.3번, 앱 1.7)
    const d = clamp((ctx.density == null ? 0.45 : ctx.density) + (SC && SC.densAdd ? SC.densAdd : 0) + fastBack, 0, 1);
    // 쉬는 조각은 베이스가 울릴 때 · 앞 마디를 쉬지 않았을 때 · 착지 · 필인이 아닐 때만, 그리고 코드가 이 마디에서 바뀌지 않을 때만 (코드를 놓치지 않게)
    const newChords = segs.filter((s) => s.starts).length;
    const pool = SC && SC.more && EXTRA[feel] ? PATTERNS[feel].concat(EXTRA[feel]) : PATTERNS[feel];
    let list = pool.filter((p) => !p.rest || (ctx.bassOn && !ctx.prevEmpty && !ctx.landing && !ctx.fillBar && newChords <= 1 && !(segs[0] && segs[0].starts && !ctx.prevAnticipated)));
    if (ctx.fillBar) list = list.filter((p) => p.a <= 0.5 && !p.rest);
    const ws = list.map((p) => {
      let w = Math.exp(-((p.a - d) ** 2) / (2 * 0.18 * 0.18)) + 0.006; // 밀도에서 먼 조각은 아주 드물게
      if (SC && SC.patMul && SC.patMul[p.name] != null) w *= SC.patMul[p.name]; // 10차: 엇박에 몰린 조각은 덜
      if (SC && SC.headW && segs[0].starts && !ctx.prevAnticipated && segs[0].at === 0) w *= p.hits.some((h) => h.at === 0) ? SC.headW : 1; // 12차: 새 코드가 마디 머리에서 시작하면 1박을 치는 조각을 더 (보사: 코드가 바뀌는 자리의 54%를 그 자리에서)
      if (ctx.last && p.name === ctx.last) w *= F.repeat;
      if (F.pairs && p.pair != null && ctx.bar != null) w *= p.pair === ((ctx.bar % 2) + 2) % 2 ? 1.7 : 0.5;
      return w;
    });
    const pat = list[weightedIdx(ws, rng)] || PATTERNS[feel][0];
    const segOf = (at) => { let k = 0; segs.forEach((s, i) => { if (s.at <= at + 1e-6) k = i; }); return k; };
    let hits = pat.hits.map((h) => Object.assign({}, h, { seg: segOf(h.at), next: false }));
    // 필인 마디: 뒤 절반은 드럼에게 (앞당김도 안 한다: 착지에서 친다)
    if (ctx.fillBar) hits = hits.filter((h) => h.at < 2).map((h) => Object.assign(h, { len: Math.min(h.len, 2 - h.at) }));
    // 앞당김: 코드가 바뀌기 바로 앞 엇박이면 바뀔 코드를 미리
    hits.forEach((h) => {
      if (h.arp || frac(h.at) !== 0.5) return;
      const nextAt = h.at + 0.5;
      const si = segs.findIndex((s) => Math.abs(s.at - nextAt) < 1e-6 && s.starts);
      const antP = F.ant * (SC && SC.antMul != null ? SC.antMul : 1); // 10차: 앞당김을 덜 (실제 코드가 바뀌는 자리의 18%, 앱 32%)
      if (si > 0 && rng() < antP) { h.seg = si; h.ant = true; }
      else if (nextAt >= 4 - 1e-6 && ctx.nextChange && !ctx.fillBar && rng() < antP) { h.next = true; h.ant = true; h.seg = null; }
    });
    // 미리 친 코드의 머리는 다시 치지 않는다 (앞 마디가 이 마디 첫 코드를 미리 쳤거나, 이 마디 안에서 미리 쳤거나)
    const antSeg = new Set(hits.filter((h) => h.ant && h.seg != null).map((h) => h.seg));
    hits = hits.filter((h) => !(h.ant === undefined && ((ctx.prevAnticipated && h.seg === 0 && Math.abs(h.at - segs[0].at) < 1e-6 && segs[0].starts) || (antSeg.has(h.seg) && Math.abs(h.at - segs[h.seg].at) < 1e-6))));
    // 목표음 칸: 그 칸의 머리를 비운다
    hits = hits.filter((h) => !(h.seg != null && segs[h.seg].avoid && Math.abs(h.at - segs[h.seg].at) < 1e-6));
    // 착지: 1박을 세게 (없으면 넣는다. 앞 마디가 미리 쳤거나 목표음 칸이면 그대로)
    if (ctx.landing && !ctx.prevAnticipated && !(segs[0].avoid)) {
      const h0 = hits.find((h) => h.at === 0);
      if (h0) h0.v = Math.min(1, h0.v + 0.14);
      else hits.unshift({ at: 0, len: 1, v: 0.92, seg: 0, next: false, up: false, arp: false, mute: false, land: true });
    }
    // 코드마다 한 번은: 이 마디에서 시작하는 칸이 안 울렸으면 그 머리(목표음 칸이면 반 박 뒤)에
    segs.forEach((s, i) => {
      if (!s.starts) return;
      if (i === 0 && ctx.prevAnticipated) return;
      if (hits.some((h) => h.seg === i)) return;
      const at = s.avoid ? s.at + 0.5 : s.at;
      if (ctx.fillBar && at >= 2) { // 필인 마디의 뒤 절반에서 바뀌는 코드는 짧게 하나만
        hits.push({ at, len: 0.4, v: 0.62, seg: i, next: false, up: false, arp: false, mute: false, add: true });
        return;
      }
      hits.push({ at, len: Math.min(s.beats - (at - s.at), 1.4), v: 0.74, seg: i, next: false, up: false, arp: false, mute: false, add: true });
    });
    // 두 마디를 이어서 쉬지 않는다 · 베이스가 없으면 쉬지 않는다
    if (!hits.length && (ctx.prevEmpty || !ctx.bassOn)) hits.push({ at: segs[0].avoid ? 0.5 : 0, len: 1.4, v: 0.72, seg: 0, next: false, up: false, arp: false, mute: false, add: true });
    hits.sort((a, b) => a.at - b.at);
    // 같은 자리 둘 · 너무 많은 타격 정리 (덧붙인 것과 앞당김은 남긴다)
    hits = hits.filter((h, i) => i === 0 || Math.abs(h.at - hits[i - 1].at) > 1e-6);
    while (hits.length > F.max) { const k = hits.findIndex((h) => !h.add && !h.ant && !h.land && h.at !== 0); if (k < 0) break; hits.splice(k, 1); }
    // 길이: 다음 타격 바로 앞까지만 (펼치기는 다음 타격까지 다 끈다). 10차: 조금 더 길게 (실제 반 박 아래 44% · 1 ~ 2박 16%, 앱 59% · 6%)
    hits.forEach((h, i) => {
      const lenP = SC && SC.lenFastP != null && ctx.bpm > F.fast ? SC.lenFastP : SC && SC.lenP != null ? SC.lenP : 1; // 14차: 빠른 곡은 길게 누르기를 덜 (실제 2박 넘게 6%, 앱 16%)
      if (SC && SC.lenMul && rng() < lenP) h.len *= SC.lenMul; // 짧게 끊는 것과 길게 누르는 것이 섞이게 (몇 개만)
      const nx = hits[i + 1];
      const room = (nx ? nx.at : h.next ? 4.6 : 4.4) - h.at - 0.06;
      h.len = Math.max(0.08, Math.min(h.len, room));
    });
    return { name: pat.name, hits, anticipated: hits.some((h) => h.next), empty: hits.length === 0 };
  }

  TT.comp = { FEEL_OF, FEEL_NAMES, FEELS, PATTERNS, EXTRA, feelOf, densityOf, energyAt, planBar, strokeOf, brightOf };
})(typeof window !== 'undefined' ? window : globalThis);
