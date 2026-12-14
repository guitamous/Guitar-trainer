/*
 * scene.js — 밴드 머리 (12-14 밤): 드럼 · 베이스 · 컴핑이 같이 보는 '지금 이 구간은 이렇게' (장면)
 *  사용자: "드럼과 베이스가 지금은 플레이어보다는 플레이머신이잖아 좀더 생동감있고 항상 같은걸 재생하지 않아도 되니까
 *          좀 하이헷 컴핑이라던지 갑자기 탐에 미친 드럼이라던지 라이드 쓰고 심벌도 활용해본다던지 … 베이스도 이건 보사니까 딱 보사노바 연주 이것뿐만이 아니라
 *          갑자기 드럼이랑 눈맞아서 워킹보사로가자 스윙인데 근음만 찍을래 스윙이 있을수도있고 … 서로가 서로의 시너지가 되는 그런게 있음 재밌겠는데" → "시작!"
 *  - 장면은 블록(8마디. 바퀴가 그보다 짧으면 바퀴, 4마디 아래면 4마디)마다 정한다. 블록 경계에서만 바뀐다 (마디마다 바뀌면 산만하다)
 *  - 장면이 바뀌기 앞 마디는 드럼이 필인으로 신호(눈맞춤), 새 장면 첫 박은 같이 착지 (크래시 · 베이스 근음 · 컴핑 세게)
 *  - 고르기: 에너지(−1 ~ 1)가 장면의 범위에 들수록 잘, 앞 장면과 같으면 덜(늘 같은 걸 치지 않게), 재생의 첫 블록은 잔잔한 장면
 *  - 스톱 타임은 장면 안의 '사건': 블록 첫 두 마디에 가끔 (1박에 다 같이 치고 쉰다. 잼 파트너는 계속 친다: 솔로 브레이크)
 *  - 화면도 소리도 없다. 장면의 drum은 drums.js beatHits(opts.scene), bass는 band.js 스타일, comp는 comp.js 밀도로 간다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  // 드럼 패턴 → 장면 묶음
  const FAMILY_OF = { swing: 'jazz', hat24: 'jazz', two: 'jazz', shuffle: 'shuffle', ballad: 'ballad', bossa: 'bossa', rock8: 'pop', funk16: 'funk' };
  const familyOf = (pattern) => (!pattern ? 'jazz' : FAMILY_OF[pattern.id] || (pattern.feel === 'swing' ? 'jazz' : 'pop'));

  /* 장면: e 어울리는 에너지 [낮음, 높음] · w 무게 · first 재생 첫 블록에 와도 되나
   *  drum: ride 'hat'(라이드 대신 닫힌 하이햇) · 'none' / rim 스네어 → 사이드 스틱 / hatToRide 하이햇 → 라이드 / only [이 악기만] / bell 라이드 벨(2 · 4박) /
   *        crash 블록 · 프레이즈 첫 박에 크래시 / hatComp 하이햇 컴핑 / hatAll 하이햇 페달 네 박 / half 하프타임 / shaker 셰이커 16분 / toms 탐 필인 · 탐 장난 /
   *        swell 블록 끝에 심벌 스웰 / snare · kick 콤핑 잦기 배율 / vol 세기 배율
   *  bass: 'walk' 워킹 · 'two' 2분 · 'root' 근음만 · 'bossa' · 'rock8' · 'funk16' · 'ballad' · 'shuffle' · null(드럼 패턴 그대로) — 베이스가 '드럼 따라'일 때만
   *  comp: dens 밀도 더하기 */
  const S = (id, name, e, w, o = {}) => Object.freeze({ id, name, e, w, first: !!o.first, stops: o.stops || 0, jam: JAM_LEAN[id] || 0, drum: Object.freeze(o.drum || {}), bass: o.bass || null, comp: Object.freeze(o.comp || {}) });
  /* 잼 파트너 기울기 (12-15, 사용자: "다 좋아 4까지도 다 좋은데?"): 장면 id → 잼 파트너 리듬 칸을 몇 칸 옮길지 (잔잔한 장면은 느리게, 고조 장면은 잘게).
   *  같은 id면 묶음이 달라도 같은 기울기 (two · ride · toms · open · walk …) */
  const JAM_LEAN = { two: -0.8, cross: -1, four: 0, hatcomp: 0.2, root: -0.2, peak: 1, toms: 1.3, breath: -1.2, shuffle: 0, ride: 0.8, walk: 0.3, bossa: 0, rim: -0.8, shaker: 0,
    beat: 0, half: -0.8, kickhat: -1, open: 0.5, funk: 0, break: -0.6, rock: -0.3, brush: 0, sparse: -0.8, swell: 0.4 };
  const SCENES = Object.freeze({
    jazz: [
      S('two', '투필로', [-1, 0.15], 1.2, { first: true, drum: { kick: 0.6, snare: 0.6, vol: 0.9 }, bass: 'two', comp: { dens: -0.08 } }),
      S('cross', '사이드 스틱 · 하이햇', [-1, -0.05], 0.8, { first: true, drum: { ride: 'hat', rim: true, snare: 0.5, vol: 0.85 }, bass: 'two', comp: { dens: -0.1 } }),
      S('four', '라이드 워킹', [-0.45, 0.75], 1.4, { stops: 0.08, bass: 'walk' }),
      S('hatcomp', '하이햇 컴핑', [-0.35, 0.6], 0.9, { stops: 0.06, drum: { hatComp: true }, bass: 'walk' }),
      S('root', '근음만 찍는 스윙', [-0.55, 0.45], 0.6, { drum: { hatComp: true, kick: 1.2 }, bass: 'root', comp: { dens: 0.08 } }),
      S('peak', '라이드 벨 · 크래시', [0.3, 1], 1.1, { stops: 0.12, drum: { bell: true, crash: true, snare: 1.5, kick: 1.4, vol: 1.08 }, bass: 'walk', comp: { dens: 0.12 } }),
      S('toms', '탐에 미친 드럼', [0.45, 1], 0.5, { drum: { toms: true, crash: true, snare: 1.3, kick: 1.5, vol: 1.1 }, bass: 'walk', comp: { dens: 0.05 } }),
      S('breath', '숨 고르기', [-1, -0.3], 0.5, { drum: { ride: 'none', hatAll: true, snare: 0.3, kick: 0.4, vol: 0.8 }, bass: 'two', comp: { dens: -0.15 } }),
    ],
    shuffle: [
      S('shuffle', '셔플', [-1, 0.6], 1.4, { first: true, stops: 0.1, bass: null }),
      S('hatcomp', '하이햇 열고 닫기', [-0.3, 0.7], 0.8, { drum: { hatComp: true }, bass: null }),
      S('ride', '라이드 셔플', [0.2, 1], 1, { stops: 0.12, drum: { hatToRide: true, crash: true, vol: 1.06 }, bass: 'shuffle', comp: { dens: 0.1 } }),
      S('walk', '블루스 워킹', [-0.5, 0.6], 0.7, { bass: 'walk' }),
      S('root', '근음만 쿵쿵', [-1, 0.2], 0.5, { drum: { snare: 0.6 }, bass: 'root', comp: { dens: 0.05 } }),
      S('toms', '탐에 미친 드럼', [0.5, 1], 0.45, { drum: { toms: true, crash: true, kick: 1.4 }, bass: null }),
    ],
    bossa: [
      S('bossa', '보사', [-1, 0.6], 1.4, { first: true, bass: 'bossa' }),
      S('rim', '사이드 스틱만', [-1, -0.2], 0.7, { first: true, drum: { only: ['rim', 'hat', 'kick'], vol: 0.85 }, bass: 'bossa', comp: { dens: -0.1 } }),
      S('shaker', '셰이커', [-0.6, 0.35], 0.6, { drum: { shaker: true }, bass: 'bossa' }),
      S('walk', '워킹 보사', [-0.2, 0.85], 0.9, { drum: { shaker: true }, bass: 'walk' }),
      S('ride', '라이드 보사', [0.2, 1], 0.8, { drum: { hatToRide: true, crash: true, vol: 1.05 }, bass: 'bossa', comp: { dens: 0.1 } }),
      S('two', '보사 투필', [-0.5, 0.3], 0.5, { bass: 'two', comp: { dens: 0.05 } }),
    ],
    pop: [
      S('beat', '8비트', [-0.6, 0.7], 1.4, { first: true, stops: 0.08, bass: 'rock8' }),
      S('half', '하프타임', [-1, 0.2], 0.8, { first: true, drum: { half: true }, bass: 'root', comp: { dens: -0.08 } }),
      S('kickhat', '킥 · 하이햇만', [-1, -0.2], 0.6, { drum: { only: ['kick', 'hat', 'pedal'], vol: 0.85 }, bass: 'root', comp: { dens: -0.1 } }),
      S('ride', '라이드 코러스', [0.2, 1], 1, { stops: 0.12, drum: { hatToRide: true, bell: true, crash: true, vol: 1.08 }, bass: 'rock8', comp: { dens: 0.12 } }),
      S('open', '오픈 하이햇', [0.1, 1], 0.8, { drum: { hatComp: true, kick: 1.2 }, bass: 'rock8', comp: { dens: 0.08 } }),
      S('toms', '탐 그루브', [0.45, 1], 0.45, { drum: { toms: true, crash: true }, bass: 'rock8' }),
    ],
    funk: [
      S('funk', '펑크', [-0.6, 0.7], 1.4, { first: true, stops: 0.1, bass: 'funk16' }),
      S('break', '킥 · 하이햇 브레이크', [-1, -0.1], 0.7, { first: true, drum: { only: ['kick', 'hat', 'pedal'], vol: 0.9 }, bass: 'root', comp: { dens: -0.05 } }),
      S('open', '오픈 하이햇', [0.15, 1], 0.9, { drum: { hatComp: true, snare: 1.3 }, bass: 'funk16', comp: { dens: 0.08 } }),
      S('rock', '8비트로 눌러 주기', [-0.4, 0.4], 0.5, { bass: 'rock8' }),
      S('toms', '탐에 미친 드럼', [0.5, 1], 0.45, { drum: { toms: true, crash: true, kick: 1.3 }, bass: 'funk16' }),
    ],
    ballad: [
      S('brush', '브러시', [-1, 0.4], 1.4, { first: true, bass: 'ballad' }),
      S('sparse', '브러시 스윕만', [-1, -0.25], 0.7, { first: true, drum: { only: ['brush', 'pedal', 'kick'], vol: 0.85 }, bass: 'ballad', comp: { dens: -0.1 } }),
      S('swell', '심벌 스웰', [-0.2, 0.8], 0.8, { drum: { swell: true }, bass: 'ballad', comp: { dens: 0.05 } }),
      S('walk', '느린 워킹', [0.1, 1], 0.7, { drum: { swell: true, kick: 1.2 }, bass: 'walk', comp: { dens: 0.08 } }),
      S('two', '2분 베이스', [-0.6, 0.5], 0.6, { bass: 'two' }),
    ],
  });

  // 에너지가 장면의 범위에 드는 만큼 (밖이면 멀수록 덜)
  const fit = (sc, e) => (e < sc.e[0] ? Math.exp(-((sc.e[0] - e) ** 2) / 0.08) : e > sc.e[1] ? Math.exp(-((e - sc.e[1]) ** 2) / 0.08) : 1);
  const weightedIdx = (ws, rng) => { const t = ws.reduce((x, y) => x + y, 0); let r = rng() * t; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; };
  /* 블록 하나의 장면: { family, energy, prev(앞 블록 장면 id), first(재생 첫 블록) } → { scene, stopBars(블록 첫 몇 마디가 스톱 타임) }
   *  앞 장면과 같으면 무게 0.8배(바꿔 가되, 좋으면 이어 간다). 스톱 타임은 앞 블록에서 장면이 바뀔 때만, 재생 첫 블록은 아니게 */
  function pick({ family = 'jazz', energy = 0, prev = null, first = false } = {}, rng = Math.random) {
    const list = SCENES[family] || SCENES.jazz;
    const keep = !first && prev ? list.find((s) => s.id === prev) : null;
    if (keep && fit(keep, energy) > 0.6 && rng() < 0.35) return { scene: keep, stopBars: 0 }; // 에너지가 아직 맞으면 35%는 그대로 이어 간다 (16 · 24마디짜리 장면도)
    const cands = first ? list.filter((s) => s.first) : list;
    const ws = cands.map((s) => s.w * fit(s, energy) * (prev && s.id === prev ? 0.8 : 1) + 1e-4); // 앞 장면과 같으면 0.8배: 바꿔 가되 좋으면 이어 간다 (0.55는 거의 블록마다 바뀌어 조금 산만)
    const scene = cands[weightedIdx(ws, rng)];
    const stopBars = !first && scene.stops > 0 && rng() < scene.stops ? 2 : 0;
    return { scene, stopBars };
  }
  // 블록 길이(마디): 바퀴가 8마디 넘으면 8, 아니면 바퀴(4마디 아래면 4)
  const blockBars = (cycleBars) => (cycleBars >= 8 ? 8 : Math.max(4, cycleBars || 4));
  const byId = (family, id) => (SCENES[family] || []).find((s) => s.id === id) || null;

  /* 지휘 (12-15, 사용자: "아직 잼파트너 자동이 그냥 오르내리는거지? 모두들 자동모드일때 서로의 연주를 바라보게끔 해줘 잼 마스터가 필요한데 드럼이 되어야겠나
   *  전체적인 곡구성으로 보면 드럼이 곡의 틀이 되어야하는데 짧은 프레이즈 호흡으로 보면 기타가 갑자기 나대고싶으면 너무 갑자기가 아니고 서로 빌드업이 있어야할것같은데"):
   *  - 곡의 틀은 드럼이: form = 바퀴 묶음 곡선(comp.js energyAt)이 목표의 바탕
   *  - 짧은 호흡은 기타(잼 파트너)가: 가끔 '나서기'(+0.7, 4 ~ 8마디) · '숨 고르기'(−0.6, 4마디)를 원한다. 한 번 끝나면 네 마디는 쉰다
   *  - 같이 가는 세기 I는 목표(form + 기타의 뜻)를 향해 마디마다 0.2까지만 움직인다: 갑자기 터지지 않고 두세 마디에 걸쳐 같이 쌓는다
   *    내려갈 때만 하나 예외: 드럼이 바퀴 머리에서 틀을 확 내리면(꼭대기 바퀴 다음) 다 같이 그만큼 내려놓는다. 기타가 나서는 중이면 그 뜻만큼은 남는다
   *  - 기타가 뜻을 낸 동안 기타의 세기 G는 밴드보다 한 마디 앞선다: 기타가 먼저 시작하고 밴드가 듣고 따라온다 (밴드는 I, 기타는 G)
   *  state = { I, want, kind('show' | 'lay' | null), until(이 마디부터 뜻이 끝), rest(이 마디까지는 새 뜻 없음) } → 다음 마디의 state (soloOn: 잼 파트너가 치는가) */
  const STEP = 0.2;
  function conductStep(prev, { bar = 0, formE = 0, soloOn = true } = {}, rng = Math.random) {
    const p = prev || { I: formE, want: 0, kind: null, until: -1, rest: bar + 2 };
    let { want, kind, until, rest } = p;
    if (kind && bar >= until) { want = 0; kind = null; rest = bar + 4; }
    if (!kind && soloOn && bar >= rest && rng() < 0.08) { // 기타가 나서고 싶어진다 (마디마다 8%: 대략 열두 마디에 한 번)
      if (rng() < 0.65) { kind = 'show'; want = 0.7; until = bar + 4 + Math.floor(rng() * 5); } else { kind = 'lay'; want = -0.6; until = bar + 4; }
    }
    const T = Math.max(-1, Math.min(1, formE + want));
    const drop = p.formE != null ? Math.max(0, p.formE - formE) : 0; // 드럼이 틀을 내린 만큼은 한 번에 같이 내려간다
    const I = p.I + Math.max(-Math.max(STEP, drop), Math.min(STEP, T - p.I));
    const G = Math.max(-1, Math.min(1, I + (kind ? Math.max(-STEP, Math.min(STEP, T - I)) : 0))); // 기타는 한 마디 앞서 (뜻을 낸 동안만)
    return { I, G, want, kind, until, rest, T, formE, peak: p.I < 0.6 && I >= 0.6 };
  }

  TT.scene = { FAMILY_OF, SCENES, familyOf, pick, fit, blockBars, byId, conductStep, STEP };
})(typeof window !== 'undefined' ? window : globalThis);
