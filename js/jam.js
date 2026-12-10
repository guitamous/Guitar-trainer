/*
 * jam.js — 잼 파트너 (2026-12-10): 곡의 진행 위에서 짧은 멜로디를 지어 들려주고, 쉬어서 사용자가 칠 자리를 남기는 머신
 *  사용자: "내가 멜로디를 100% 따라 할 필요도 없고, 실시간으로 같이 칠 필요도 없고 … 그냥 전체적으로 곡의 진행 보고 분석해서
 *           반쪽씩만 연주하고 여백을 둬서 내가 연주할 기회를 껴 주는 거지 … 슬라이더 이런 것도 없어 … 그냥 머신이 자동 생성하고 싶은 만큼 생성하고 끄면 끄는 거야"
 *  세 단계로 짓는다 (리듬이 먼저, 음은 나중. docs/jam.md)
 *   1. 언제 말하고 언제 쉴지: 곡 한 바퀴를 덩이(보통 4마디)로 나누고, 덩이마다 한 번 말하고 나머지는 쉰다. 덩이의 마지막 마디는 늘 비운다
 *   2. 리듬: 실제 재즈 솔로에서 센 마디 리듬(js/jamdata.js)을 이어 붙인다. 첫 마디 → 가운데 마디들 → 끝 마디.
 *      실제 프레이즈는 대개 앞 마디 끝에서 당겨 시작해 끝 마디의 첫 박 언저리에 내려앉는다. 그 모양을 그대로 쓴다.
 *      빠르기에 맞춘다: 느린 곡일수록 16분음표로 달리는 말(같은 리듬을 두 배 빠르게)과 셋잇단 · 16분 꾸밈이 는다 (실제가 그렇다)
 *   3. 음: 센 자리(1·3박 · 긴 음 · 코드가 바뀐 첫 음 · 말의 처음과 끝)는 코드톤(가끔 9도 · 13도), 그 사이는 옆 음 · 건너뛰기 · 반음으로 잇는다
 *  말의 갈래: 보통 말 · 앞 말을 받아 답하는 말(리듬을 그대로, 음은 옮겨서) · 한 말 안에서 앞 마디를 받는 되풀이 · 리듬 리프(음 두셋으로 같은 리듬을 되풀이) · 노래하는 말(성기게, 길게)
 *  - 시간은 틱으로 센다: 한 박 = 12틱 (8분 6 · 셋잇단 4 · 16분 3), 한 마디 = 48틱. 스윙과 '박보다 살짝 늦게 치기'는 소리 낼 때 넣는다 (notesAt)
 *  - 화면도 소리도 없다. 난수는 받아서 쓴다 (실제 연주는 Math.random, 테스트는 고정 난수). 사용자의 연주는 듣지 않는다
 *  - 박스 같은 자리 제한은 없다. 음역만 기타의 가운데(G3~G5)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const DATA = () => TT.jamData.swing;
  const mod = (n, m) => ((n % m) + m) % m;

  const LO = 55; // G3
  const HI = 79; // G5
  const MID = 66;
  const TPB = 12; // 한 박의 틱
  const BAR = 48; // 한 마디의 틱

  /* 손잡이: 들어 보고 고치는 숫자 (화면에는 없다. docs/jam.md '손잡이')
   *  귀로 맞춘 값이 아니라 처음 값이다. 실제 솔로의 숫자에서 얼마나 벗어날지를 여기서 정한다 */
  const KNOB = {
    thin: 0.22,    // 빽빽한 마디를 덜 고른다 (0 = 실제 솔로 그대로. 클수록 음이 적다). "너무 빽빽해"면 올리고 "너무 뚝뚝 끊겨"면 내린다
    double: 0.5,   // 16분음표로 달리는 말의 비율 (1 = 실제만큼: ♩90에서 말의 58% · ♩130에서 24%. ♩150 넘으면 안 한다). "너무 정신없어"면 내린다
    orn: 0.7,      // 8분음표 줄에 셋잇단 · 16분 꾸밈을 섞는 정도 (1 = 실제 어림). "꾸밈이 많아"면 내린다
    again: 0.35,   // 앞 말을 받아 답하는 비율 (리듬을 그대로, 음은 옮겨서. 실제: 생각의 23.5%가 앞 생각의 변주)
    seq: 0.12,     // 한 말 안에서 앞 마디의 리듬을 받아 되풀이하는 비율
    riff: 0.04,    // 리듬 리프의 비율: 음 두셋으로 같은 리듬을 되풀이 (실제 3%)
    melody: 0.07,  // 노래하는 말의 비율: 성기게, 길게, 반음 적게 (실제 6.6%)
    single: 0.1,   // 한 마디 안에서 끝나는 짧은 말의 비율 (4마디 덩이에서)
    layBack: 0.8,  // 박 머리 음을 박보다 늦게 치는 정도 (1 = 실제 솔로 평균만큼: 보통 빠르기에서 박의 10%쯤). "늦게 들려"면 내린다
    dyn: 0.5,      // 세기의 폭 (1 = 실제 솔로만큼: 높은 음은 세게, 끝 음은 여리게). 사용자: "강약도 너무 나대지 않게"
  };

  function weighted(rng, items) { // items: [[값, 무게]]
    let total = 0;
    for (const x of items) total += x[1];
    let r = rng() * total;
    for (const x of items) { if ((r -= x[1]) < 0) return x[0]; }
    return items[items.length - 1][0];
  }
  function weightedF(rng, items, f) { // 무게에 f(값)을 곱해서
    let total = 0;
    const w = items.map((x) => { const v = x[1] * f(x[0]); total += v; return v; });
    let r = rng() * total;
    for (let i = 0; i < items.length; i++) { if ((r -= w[i]) < 0) return items[i][0]; }
    return items[items.length - 1][0];
  }
  const pickIndex = (rng, counts) => weighted(rng, counts.map((n, i) => [i, n]));
  // 빠르기 → 값 (점들 사이를 곧게 잇는다)
  const lerp = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
    return pts[pts.length - 1][1];
  };
  /* 16분음표로 달리는 프레이즈의 비율 (실제 스윙 솔로, 빠르기마다: jamData.ref.subdiv의 phraseFast).
   * ♩150 넘으면 안 한다 (16분이 한 초에 열 음을 넘는다. 짧게 말하는 머신에는 과하다) */
  const fastRate = (bpm) => (bpm > 150 ? 0 : lerp([[70, 0.8], [90, 0.58], [110, 0.33], [130, 0.24], [150, 0.18]], bpm));
  // 꾸밈의 비율 (8분 둘이 든 박 하나가 셋잇단 · 16분 모양으로 바뀔 확률). 실제: 셋잇단 박은 ♩80~140에서 6%쯤 · 그 밖은 4%, 16분은 느릴수록 많다
  const ornRate = (bpm) => ({ trip: KNOB.orn * (bpm < 140 ? 0.1 : 0.06), six: bpm > 170 ? 0 : KNOB.orn * lerp([[90, 0.16], [120, 0.12], [150, 0.08], [170, 0.04]], bpm) });

  // ---------- 리듬 표 (jamdata.js → 고르기 좋은 모양으로. 한 번만 만든다) ----------
  const onsetsOf = (mask) => mask.split('x').length - 1;
  const firstStep = (mask) => mask.indexOf('x');
  const SPARSE = (mask) => Math.exp(-0.5 * Math.max(0, onsetsOf(mask) - 3)); // 노래하는 말: 음이 적은 마디 쪽으로
  let TAB = null;
  function tables() {
    if (TAB) return TAB;
    const d = DATA();
    const w = (mask, n) => n * Math.exp(-KNOB.thin * Math.max(0, onsetsOf(mask) - 4));
    const list = (o) => Object.entries(o).map(([mask, n]) => [mask, w(mask, n)]);
    const first = list(d.first);
    TAB = {
      first, mid: list(d.mid), last: list(d.last), single: list(d.single),
      firstPickup: first.filter((x) => firstStep(x[0]) >= 4), // 마디 뒤쪽 절반에서 시작하는 첫 마디 (당겨 들어가기)
      firstEarly: first.filter((x) => firstStep(x[0]) < 4),
      next: {},
    };
    Object.entries(d.next).forEach(([prev, o]) => {
      TAB.next[prev] = {};
      Object.keys(o).forEach((r) => { TAB.next[prev][r] = { n: Object.values(o[r]).reduce((a, b) => a + b, 0), list: list(o[r]) }; });
    });
    return TAB;
  }

  // ---------- 1. 언제 말하고 언제 쉴지 ----------
  // 한 바퀴(마디 수 n)를 덩이로: 보통 4마디씩, 가끔 8마디. 남는 마디는 2 · 3마디 덩이(1마디가 남으면 앞 덩이에 붙인다). 1 · 2마디 진행은 여러 바퀴를 한 덩이로
  function layout(n, rng) {
    if (n <= 2) return rng() < 0.75 ? [4] : [2];
    if (n === 3) return [3];
    const out = [];
    let r = n;
    while (r >= 4) {
      if (r >= 8 && r % 8 === 0 && rng() < 0.25) { out.push(8); r -= 8; } else { out.push(4); r -= 4; }
    }
    if (r === 1) out[out.length - 1] += 1; else if (r) out.push(r);
    return out;
  }
  /* 덩이(c마디)에서 몇 마디쯤 말할지 (나머지는 쉰다. 덩이의 마지막 마디는 늘 쉰다). 절반 넘게는 말하지 않는다 (사용자: "반쪽씩만 연주하고 여백을 둬서 내가 연주할 기회를 껴 주는 거지").
   *  곡에 맞춘다 (사용자: "머신이 섞되 곡마다 어울리는 만큼 쉬기"): 코드가 빨리 바뀌면(한 마디에 둘 넘게) 짧게, 빠른 곡은 마디가 금방 지나가니 조금 길게, 느린 곡은 짧게.
   *  길게 말하는 것은 8마디 덩이에서만 (서너 마디 말하고 네댓 마디 쉰다) */
  function talkBars(c, ctx, rng) {
    if (c <= 2) return 1;
    if (c === 3) return weighted(rng, [[1, 60], [2, 40]]);
    if (c === 5) return weighted(rng, [[2, 70], [3, 30]]);
    if (c >= 8) return weighted(rng, [[2, 25], [3, 45], [4, 30]]);
    let w = [35, 65];
    if (ctx.harm >= 2) w = [50, 50];
    if (ctx.bpm >= 190) w = [20, 80];
    else if (ctx.bpm <= 80) w = [55, 45];
    return weighted(rng, [[1, w[0]], [2, w[1]]]);
  }

  // ---------- 2. 리듬 ----------
  /* 꾸밈: 8분음표 줄의 박 하나를 셋잇단 · 16분 모양으로 바꾼다 (bars: 마디마다 [{ t 마디 안 틱, straight }]).
   *  - 8분 둘이 든 박 → 셋잇단(셋) · 16분 넷 · 8분+16분 둘 · 16분 둘+… (실제 16분 박의 모양 비율: jamData.ref.sixteenthShapes)
   *  - 엇박 하나뿐이고 다음 박 머리에 음이 있는 박 → 16분 둘 · 셋으로 다음 박에 들어간다
   *  꾸민 박의 음은 스윙으로 밀지 않고 고르게 친다 (straight). 말의 끝 음이 든 박은 그대로 둔다 */
  const ORN_BOTH = [[[0, 3, 6, 9], 36], [[0, 6, 9], 7], [[0, 3, 9], 8.5], [[0, 3, 6], 6.5]];
  const ORN_OFF = [[[3, 6, 9], 19], [[6, 9], 10]];
  function ornament(bars, masks, orn, rng) {
    let lastBar = masks.length - 1;
    while (lastBar > 0 && !masks[lastBar].includes('x')) lastBar--;
    const lastBeat = Math.floor(masks[lastBar].lastIndexOf('x') / 2);
    masks.forEach((m, j) => {
      for (let b = 0; b < 4; b++) {
        if (j === lastBar && b === lastBeat) continue;
        const on = m[2 * b] === 'x';
        const off = m[2 * b + 1] === 'x';
        const nextOn = (b < 3 ? m[2 * b + 2] : masks[j + 1] ? masks[j + 1][0] : '.') === 'x';
        let shape = null;
        const r = rng();
        if (on && off) shape = r < orn.trip ? [0, 4, 8] : r < orn.trip + orn.six ? weighted(rng, ORN_BOTH) : null;
        else if (off && !on && nextOn && r < orn.six * 1.2) shape = weighted(rng, ORN_OFF);
        if (!shape) continue;
        bars[j] = bars[j].filter((x) => x.t < b * TPB || x.t >= (b + 1) * TPB).concat(shape.map((o) => ({ t: b * TPB + o, straight: true }))).sort((p, q) => p.t - q.t);
      }
    });
  }
  /* 마디 리듬들 → 음 [{ t 첫 마디 처음부터의 틱, len 틱, straight }]. 한 마디 = 48틱 (8분 한 칸 = 6틱).
   *  음 길이는 실제 솔로에서: 다음 음까지 8분 한 칸 안이면 이어서, 더 멀면 얼마나 끄는지(hold)를 뽑고, 끝 음은 final에서 */
  function eventsOf(masks, opt, seq, rng) {
    const d = DATA();
    const bars = masks.map((m) => { const a = []; for (let i = 0; i < 8; i++) if (m[i] === 'x') a.push({ t: i * 6, straight: false }); return a; });
    if (opt.orn) ornament(bars, masks, opt.orn, rng);
    seq.forEach((j) => { bars[j] = bars[j - 1].map((x) => Object.assign({}, x)); }); // 앞 마디를 받는 마디는 꾸밈까지 그대로
    const on = [];
    bars.forEach((a, j) => a.forEach((x) => on.push({ t: j * BAR + x.t, straight: x.straight })));
    const events = on.map((x, i) => {
      const nx = on[i + 1];
      if (!nx) return { t: x.t, len: 6 * (1 + pickIndex(rng, d.final)), straight: x.straight };
      const gap = nx.t - x.t;
      if (gap <= 6) return { t: x.t, len: gap, straight: x.straight };
      const g = Math.max(2, Math.min(8, Math.round(gap / 6)));
      let k = 1 + pickIndex(rng, d.hold[g]);
      if (opt.sparse) k = Math.max(k, 1 + pickIndex(rng, d.hold[g])); // 노래하는 말은 음을 더 끈다
      return { t: x.t, len: Math.min(gap, 6 * k), straight: x.straight };
    });
    seq.forEach((j) => { // 받는 마디는 음 길이도 앞 마디대로 (다음 음을 넘지 않게)
      const A = events.filter((e) => e.t >= (j - 1) * BAR && e.t < j * BAR);
      const B = events.filter((e) => e.t >= j * BAR && e.t < (j + 1) * BAR);
      B.forEach((e, i) => { if (!A[i]) return; const nx = events[events.indexOf(e) + 1]; e.len = Math.max(1, Math.min(A[i].len, nx ? nx.t - e.t : A[i].len)); });
    });
    return events;
  }
  /* 말 하나의 리듬: { masks(마디마다 여덟 칸, x = 음이 시작하는 칸), events: [{ t, len, straight }], motif, whole, seq, pickup }
   *  opt: { single } 한 마디짜리 말 · { nbPick, nbEarly, capPick, capEarly, want } 걸칠 마디 수 · 가장 길게는 몇 마디(첫 마디가 당겨 들어가는 것일 때 · 아닐 때)와 첫 마디의 갈래
   *       ('any' | 'pickup' 당겨 들어가는 것만 | 'early' 마디 앞쪽에서 시작하는 것만) · div(2 = 16분으로 달리는 말) · orn(꾸밈 비율) · sparse(노래하는 말)
   *  - 첫 마디가 뒤쪽 절반에서 시작하면(pickup) 그 마디는 덩이 앞의 쉬는 마디에 놓인다 (당김 · 가운데 마디들 · 내려앉는 마디)
   *  - KNOB.again의 비율로 앞의 말의 리듬을 다시 쓴다. 걸친 마디 수가 같으면 통째로(whole), 다르면 첫 마디만. 세 번 연달아는 안 한다
   *  - KNOB.seq의 비율로 가운데 마디가 앞 마디의 리듬을 받는다. 리듬이 같은 이웃 마디는 음도 받는다 (seq: 그 마디 번호들) */
  function rhythm(opt, prev, rng) {
    const T = tables();
    const d = DATA();
    const div = opt.div || 1;
    const pick = (list) => (opt.sparse ? weightedF(rng, list, SPARSE) : weighted(rng, list));
    // 앞 마디 리듬 다음에 올 마디 리듬: 실제로 그렇게 이어진 횟수가 많을수록 그 표에서, 적으면 그 자리의 흔한 리듬에서
    const next = (pm, role) => { const t = T.next[pm] && T.next[pm][role]; return pick(t && rng() < t.n / (t.n + 20) ? t.list : T[role]); };
    // 음이 한두 개뿐인 말은 드물게: 너무 적으면 몇 번 다시 고른다 (실제 솔로에서 음 넷 아래인 프레이즈는 9%. 긴 말 사이의 짧은 대꾸라서, 말마다 쉬는 머신에서는 뚝뚝 끊겨 들린다)
    const enough = (ms, min) => ms.reduce((a, m) => a + onsetsOf(m), 0) >= min;
    let masks;
    let motif = false;
    let whole = false;
    const forced = [];
    if (opt.single) { for (let i = 0; i < 6; i++) { masks = [pick(T.single)]; if (enough(masks, 3)) break; } }
    else {
      const okFirst = (m) => (opt.want === 'pickup' ? firstStep(m) >= 4 : opt.want === 'early' ? firstStep(m) < 4 : true);
      const fit = (m) => (firstStep(m) >= 4 ? opt.nbPick : opt.nbEarly); // 걸칠 마디 수
      const again = !!prev && prev.div === div && prev.mode !== 'riff' && prev.masks.length >= 2 && prev.run < 2 && okFirst(prev.masks[0]) && rng() < KNOB.again;
      const cap = firstStep(prev ? prev.masks[0] : '') >= 4 ? opt.capPick : opt.capEarly; // 이 덩이에 들어갈 수 있는 가장 긴 말
      if (again && prev.masks.length <= cap) { masks = prev.masks.slice(); motif = true; whole = true; } // 들어가기만 하면 통째로 받는다 (답하는 말)
      else {
        motif = again;
        for (let i = 0; i < 6; i++) {
          forced.length = 0;
          const first = again ? prev.masks[0] : pick(opt.want === 'pickup' ? T.firstPickup : opt.want === 'early' ? T.firstEarly : T.first);
          const nb = fit(first);
          masks = [first];
          for (let j = 1; j < nb - 1; j++) {
            const pm = masks[j - 1];
            if (onsetsOf(pm) >= 3 && pm in d.mid && rng() < KNOB.seq) { masks.push(pm); forced.push(j); }
            else masks.push(next(pm, 'mid'));
          }
          masks.push(next(masks[nb - 2], 'last'));
          if (enough(masks, 4)) break;
        }
      }
    }
    // 한 말 안에서 앞 마디와 리듬이 같은 마디: 음도 앞 마디를 받아 옮긴다 (일부러 맞춘 것은 늘, 우연히 같은 것은 절반)
    const seq = [];
    for (let j = 1; j < masks.length; j++) if (masks[j] === masks[j - 1] && onsetsOf(masks[j]) >= 3 && (forced.includes(j) || rng() < 0.5)) seq.push(j);
    // 답하는 말의 절반은 음 길이 · 꾸밈까지 똑같다 (실제 변주: 리듬이 똑같은 것이 52%)
    const events = whole && prev.events && rng() < 0.5 ? prev.events.map((e) => Object.assign({}, e)) : eventsOf(masks, opt, seq, rng);
    return { masks, events, motif, whole, seq, pickup: masks.length >= 2 && firstStep(masks[0]) >= 4 };
  }
  /* 리듬 리프: 한 마디 리듬(음 셋에서 여섯, 마디 앞쪽에서 시작)을 두세 마디 되풀이한다. 실제 '리듬' 생각: 음 12개쯤을 서로 다른 음 셋으로 */
  function riffRhythm(c, rng) {
    const cands = tables().mid.filter((x) => { const n = onsetsOf(x[0]); return n >= 3 && n <= 6 && firstStep(x[0]) <= 2; });
    const m = weighted(rng, cands);
    const nb = c >= 5 && rng() < 0.4 ? 3 : 2;
    const one = eventsOf([m, m], {}, [], rng).filter((e) => e.t < BAR); // 한 마디의 음 길이 (다음 마디의 첫 음까지의 틈을 알도록 두 마디로 만들어 앞 마디만 쓴다)
    const events = [];
    for (let j = 0; j < nb; j++) one.forEach((e) => events.push({ t: e.t + j * BAR, len: e.len, straight: false }));
    return { masks: Array(nb).fill(m), events, motif: false, whole: false, seq: [], pickup: false };
  }

  // ---------- 3. 음 ----------
  /* 센 자리에서 고르는 코드톤의 무게. 실제 솔로에서 프레이즈의 첫 음 · 끝 음은 5도 · 근음 · 3도 차례로 많았다 (끝 음: 근음 25% · 5도 24% · 3도 16%).
   *  가운데의 센 자리는 3도를 조금 앞에 둔다 (이 앱의 타겟이 3 · 7도라서). 텐션(9도 · 13도)도 가끔 */
  const W_FIRST = { fifth: 1.0, third: 0.9, root: 0.8, seventh: 0.75 };
  const W_STRONG = { third: 1.0, fifth: 0.85, seventh: 0.8, root: 0.65 };
  const W_END = { root: 1.0, fifth: 0.95, third: 0.85, seventh: 0.5 };
  const W_TENSION = { first: 0.4, strong: 0.5, end: 0.3 };
  // 말의 모양: 실제 프레이즈는 내려가는 쪽이 많고(53%), 가장 높은 음이 앞 3분의 1에 있는 것이 절반을 넘는다(54%).
  // 음이 많은 말(달리는 줄)은 물결치는 것이 많다 (실제 '줄'의 69%가 물결 모양): wavy = 기울기(trend) + 물결(waves번)
  const SHAPES = [['fall', 25], ['early', 20], ['rise', 20], ['arch', 14], ['valley', 11], ['wave', 10]];
  const shapeAt = (st, p) => (st.shape === 'rise' ? p * 2 - 1
    : st.shape === 'fall' ? 1 - p * 2
    : st.shape === 'early' ? (p < 0.25 ? -0.2 + 4.8 * p : 1 - ((p - 0.25) / 0.75) * 2)
    : st.shape === 'arch' ? Math.sin(Math.PI * p) * 2 - 1
    : st.shape === 'valley' ? 1 - Math.sin(Math.PI * p) * 2
    : st.shape === 'wavy' ? st.trend * (1 - 2 * p) * 0.6 + Math.sin(2 * Math.PI * st.waves * p + st.phase) * 0.7
    : Math.sin(2 * Math.PI * p));
  // 음 수에 맞는 음역 폭(반음): 실제 솔로의 가운데 값 (2~3음 4 · 4~5음 7 · 6~8음 9 · 9~12음 11 · 13~20음 13 · 그보다 많으면 18)
  const spanFor = (n) => (n <= 3 ? 4 : n <= 5 ? 7 : n <= 8 ? 9 : n <= 12 ? 11 : n <= 20 ? 13 : 18);
  // 답하는 말이 옮겨 가는 높이(반음). 실제 변주: 그대로 25% · 1~2반음 30% · 3~4 16% · 5~7 15% · 8 넘게 14%, 내려가는 쪽이 조금 많다
  const varShift = (rng) => {
    const k = weighted(rng, [[0, 25], [1, 30], [2, 16], [3, 15], [4, 14]]);
    const size = [0, 1 + Math.floor(rng() * 2), 3 + Math.floor(rng() * 2), 5 + Math.floor(rng() * 3), 8 + Math.floor(rng() * 5)][k];
    return size * (rng() < 0.52 ? -1 : 1);
  };
  /* 그 코드 · 그 키에서 이 음이 무엇인가: 'chord' 코드톤 · 'tension' 텐션 · 'scale' 어보이드 · 'out' 스케일 밖.
   * 말 하나를 지으면서 천 번쯤 묻는다. 같은 코드 · 키 · 음이름의 답은 기억해 둔다 (재생 중에 짓기 때문에 느리면 소리가 밀린다) */
  const KINDS = new Map();
  const kindOf = (chord, key, m) => {
    const id = chord.symbol + '|' + key.pc + key.mode;
    let a = KINDS.get(id);
    if (!a) { if (KINDS.size > 400) KINDS.clear(); a = new Array(12).fill(null); KINDS.set(id, a); }
    const pc = mod(m, 12);
    if (a[pc] == null) { const t = TH().toneOf(chord, pc, key); a[pc] = t ? t.kind : 'out'; }
    return a[pc];
  };
  const roleOf = (chord, m) => { const t = chord.tones.find((x) => x.pc === mod(m, 12)); return t ? t.role : null; };
  /* 두 음 사이 걸음 값 (약한 음을 이을 때). ad 반음 거리 · dir 방향 · p 앞 걸음 { dir, leap } · last 센 음으로 들어가는 걸음 · ct 닿는 음이 코드톤
   *  한 칸(반음 · 온음)이 제일 싸고 3도 · 4도는 코드톤으로 갈 때 싸진다 (arp 0~1, 말마다 다르다: 한 칸씩만 걸으면 스케일 연습처럼 들려서).
   *  크게 뛴 다음에는 돌아오는 쪽이 싸다 (실제 솔로: 5반음 넘게 뛴 다음 67%가 반대쪽으로) */
  /* 이 값들은 귀로 맞춘 것이 아니다. 머신이 지은 줄의 걸음 분포(같은 음 · 반음 · 온음 · 3도 · 4~5도 · 6도 넘게)와 '뛴 다음 돌아오는 비율',
   * '센 음으로 들어가는 걸음'이 실제 솔로(jamData.ref)와 비슷해지도록 맞췄다 (12-10. 견준 표는 docs/jam.md) */
  const COST = {
    rep: 0.5, step: 0.3,                        // 같은 음 · 한 칸(arp가 클수록 조금 비싸게)
    third: 0.52, thirdArp: 0.5,                 // 3도: 코드톤으로 가면 arp만큼 싸게
    leap: 1.0, leapArp: 0.9, leapNon: 1.3,      // 4~5도
    wide: 1.45, wideArp: 0.8, wideNon: 2.2,     // 6도
    thirdLast: 0.52, thirdLastArp: 0.4, leapLast: 0.95, leapLastArp: 0.8, wideLast: 1.9, // 센 음으로 들어가는 걸음
    turn: 0.2, afterLeapSame: 0.03, afterLeapBack: 0, // 방향 바꾸기 · 뛴 다음
    approach: 0.3, approachBop: 0.5,            // 센 음 앞의 스케일 밖 반음 (bop만큼 싸게)
    pass: 0.25, passBop: 0.5,                   // 지나가는 스케일 밖 반음
    encl: 0.7, pre: 0.45, avoid: 0.45, tension: 0.05, jitter: 0.5, // 감싸기 덤 · 센 음 미리 치기 · 어보이드 · 텐션 · 흔들기
    outOnBeat: 0.3, rep3: 2,                    // 스케일 밖 음이 박 머리에 오면 더 비싸게 (비밥: 지나가는 반음은 엇박에) · 같은 음 세 번 연달아
    leapWish: 0.6, leapBonus: 1.2, leapWide: 1.8, repS: 0.3, repSFree: 0.1, // 뼈대: 크게 뛰는 자리의 비율 · 덤 · 6도 넘게 뛰면 더 · 같은 음
    follow: 0.1, followAim: 0.35,               // 받는 말 · 받는 마디: 약한 음이 앞 것의 음에서 멀어지는 값(반음마다) · 센 음이 겨냥에 붙는 세기
  };
  function stepCost(ad, dir, p, last, st, ct) {
    const C = COST;
    let c;
    if (ad === 0) c = C.rep;
    else if (ad <= 2) c = C.step * st.arp;
    else if (ad <= 4) c = last ? C.thirdLast - C.thirdLastArp * st.arp : ct ? C.third - C.thirdArp * st.arp : C.third;
    else if (ad <= 7) c = last ? C.leapLast - C.leapLastArp * st.arp : ct ? C.leap - C.leapArp * st.arp : C.leapNon;
    else if (ad <= 9) c = last ? C.wideLast : ct ? C.wide - C.wideArp * st.arp : C.wideNon;
    else c = 3.2 + 0.3 * (ad - 9);
    if (p.leap && dir) c += dir !== p.dir ? C.afterLeapBack : C.afterLeapSame;
    else if (p.dir && dir && dir !== p.dir) c += C.turn;
    return c;
  }
  /* 음마다 그 자리의 코드와 박 자리. e: { tick(곡 처음부터의 틱), len, dt(말의 첫 마디 처음부터, 리듬 표의 빠르기로 센 틱), lenD }
   *  - 박 자리는 dt로 본다 (16분으로 달리는 말에서는 dt의 한 박이 실제 반 박): on 박 머리 · off 8분 엇박 · 그 밖은 꾸밈 자리
   *  - 박의 뒤쪽 절반에서 시작해 다음 박 너머까지 끄는 음은, 거기서 코드가 바뀌면 다음 코드의 음 (당겨 들어가기) */
  function contextOf(e, at) {
    const beat = Math.floor(e.tick / TPB);
    const here = at(beat);
    let c = here;
    if (mod(e.tick, TPB) >= 6 && e.tick + e.len >= (beat + 1) * TPB + 3) {
      const nb = at(beat + 1);
      if (nb.start && nb.chord.symbol !== here.chord.symbol) c = nb;
    }
    const p = mod(e.dt, TPB);
    const bib = mod(Math.floor(e.dt / TPB), 4);
    const on = p === 0;
    const onStrong = on && (bib === 0 || bib === 2);
    const antStrong = p === 6 && e.lenD >= TPB && (bib === 1 || bib === 3); // 엇박에서 시작해 1 · 3박 너머로 끄는 음
    return { tick: e.tick, len: e.len, dt: e.dt, straight: !!e.straight, seq: !!e.seq, chord: c.chord, key: c.key, on, strong: onStrong || antStrong || e.lenD >= 18, midi: null };
  }
  /* 리듬에 음 채우기. events: [{ tick, len, dt, lenD, straight, seq }] → 같은 차례의 [{ tick, len, dt, midi, strong, kind, chord, straight }]
   *  at(beat) → { chord, key, start(이 박에서 코드가 시작), beatInBar }
   *  st: { center 말의 가운데 음높이, shape(+ trend · waves · phase), amp, arp 건너뛰는 기운(0~1), bop 반음 기운(0~1: 지나가는 반음 · 반음 접근 · 감싸기), last 앞 말의 끝 음,
   *        follow(답하는 말: dt → 겨냥할 음. 앞 말의 음을 옮긴 것), seqShift(앞 마디를 받는 마디가 옮겨 가는 반음), tight(받는 세기) } */
  function assign(events, at, st, rng) {
    const n = events.length;
    if (!n) return [];
    const ev = events.map((e) => contextOf(e, at));
    ev.forEach((e, i) => { e.gap = i > 0 && e.tick > ev[i - 1].tick + ev[i - 1].len; }); // 쉬었다 들어가는 음
    ev[0].strong = true;
    ev[n - 1].strong = true;
    for (let i = 1; i < n; i++) if (ev[i].chord.symbol !== ev[i - 1].chord.symbol) ev[i].strong = true; // 코드가 바뀐 첫 음
    // 받을 음: 답하는 말은 앞 말의 같은 자리 음(옮겨서), 앞 마디를 받는 마디는 앞 마디의 같은 자리 음(옮겨서)
    const byDt = new Map(ev.map((e, i) => [e.dt, i]));
    const wantOf = (e) => {
      if (st.follow && st.follow.has(e.dt)) return st.follow.get(e.dt);
      if (e.seq && byDt.has(e.dt - BAR)) { const m = ev[byDt.get(e.dt - BAR)].midi; return m == null ? null : m + (st.seqShift || 0); }
      return null;
    };
    const clamp = (m) => Math.max(LO + 2, Math.min(HI - 2, m));
    const tight = st.tight || 1; // 받는 세기: 답하는 말 셋에 하나는 앞 말을 거의 그대로 옮긴다 (실제 변주의 24%는 걸음까지 똑같다)
    // 뼈대: 센 자리의 코드톤. 말의 모양을 따라 겨냥 높이를 두고, 가까우면서 구실이 좋은 음을 고른다
    const span = Math.max(1, ev[n - 1].tick - ev[0].tick);
    let prev = st.last;
    let weakBefore = 0;
    const strongIdx = ev.map((e, i) => (e.strong && i > 0 ? i : -1)).filter((i) => i > 0);
    // 말 하나에 한 번쯤 크게 뛴다 (4도~옥타브). 음이 몇 개뿐인 짧은 말은 덜 뛰고 겨냥 높이에 더 붙는다 (실제 솔로: 2~3음짜리 말의 음역 폭은 가운데 값이 4반음)
    const leapAt = !st.follow && strongIdx.length && rng() < COST.leapWish * (n <= 3 ? 0 : n <= 5 ? 0.4 : 1) ? strongIdx[Math.floor(rng() * strongIdx.length)] : -1;
    const wAim = n <= 3 ? 0.4 : n <= 5 ? 0.3 : 0.2;
    ev.forEach((e, i) => {
      if (!e.strong) { weakBefore++; return; }
      const want = wantOf(e);
      const aim = clamp(want != null ? want : st.center + shapeAt(st, (e.tick - ev[0].tick) / span) * st.amp);
      const wA = want != null ? COST.followAim * tight : wAim;
      const end = i === n - 1;
      const W = i === 0 ? W_FIRST : end ? W_END : W_STRONG;
      const wT = i === 0 ? W_TENSION.first : end ? W_TENSION.end : W_TENSION.strong;
      let best = null;
      let bs = -Infinity;
      for (let m = LO; m <= HI; m++) {
        const role = roleOf(e.chord, m);
        let w;
        if (role) w = W[role] || 0.5;
        else if (kindOf(e.chord, e.key, m) === 'tension') w = wT;
        else continue;
        let s = w - wA * Math.abs(m - aim) + 0.6 * rng();
        if (prev != null) {
          const d = Math.abs(m - prev);
          const free = e.gap || i === 0 || i === leapAt || want != null; // 쉬었다 들어가면 멀리 가도 된다
          const allow = free ? (n <= 3 ? 5 : n <= 5 ? 7 : 10) : Math.max(5, Math.min(9, 3 + 2 * weakBefore));
          s -= 0.3 * Math.max(0, d - allow) + (d > 12 ? 2 : 0);
          if (i === leapAt && d >= 5 && d <= 12) s += COST.leapBonus + (d >= 8 ? COST.leapWide : 0);
          if (d === 0) s -= weakBefore || e.gap ? COST.repSFree : COST.repS;
        }
        if (s > bs) { bs = s; best = m; }
      }
      e.midi = best;
      prev = best;
      weakBefore = 0;
    });
    // 살: 센 음 사이의 약한 음. 가장 싼 길을 고른다 (스케일 음 · 코드톤 · 지나가는 반음 · 센 음 앞의 반음 접근 · 감싸기)
    let a = 0;
    for (let b = 1; b < n; b++) {
      if (!ev[b].strong) continue;
      const k = b - a - 1;
      if (k > 0) {
        const S = ev[a].midi;
        const T = ev[b].midi;
        const lo = Math.max(LO, Math.min(S, T) - 6);
        const hi = Math.min(HI, Math.max(S, T) + 6);
        const d0 = a > 0 ? S - ev[a - 1].midi : 0;
        let layer = [{ m: S, dir: Math.sign(d0), leap: Math.abs(d0) >= 5, out: false, c: 0, back: null }];
        for (let j = 1; j <= k; j++) {
          const e = ev[a + j];
          const lastOne = j === k;
          const want = wantOf(e);
          const nx = new Map();
          for (let m = lo; m <= hi; m++) {
            const kind = kindOf(e.chord, e.key, m);
            const out = kind === 'out';
            if (out && lastOne && Math.abs(m - T) !== 1) continue; // 스케일 밖 음은 바로 다음 음으로 반음 풀려야 한다
            let node = kind === 'chord' ? 0 : kind === 'tension' ? COST.tension : kind === 'scale' ? COST.avoid : lastOne ? COST.approach - COST.approachBop * st.bop : COST.pass - COST.passBop * st.bop;
            if (lastOne && m === T) node += COST.pre; // 센 음을 미리 치는 것은 가끔만
            if (out && e.on) node += COST.outOnBeat;
            if (want != null) node += COST.follow * tight * Math.min(5, Math.abs(m - want));
            node += COST.jitter * rng();
            for (const p of layer) {
              const d = m - p.m;
              const ad = Math.abs(d);
              if (p.out && ad !== 1) continue; // 스케일 밖 음에서는 반음으로 나간다
              if (out && ad > 2) continue;     // 스케일 밖 음으로는 한 칸으로 들어간다
              const dir = Math.sign(d) || p.dir;
              let c = p.c + node + stepCost(ad, Math.sign(d), p, false, st, kind === 'chord');
              if (ad === 0 && p.back && p.back.m === m) c += COST.rep3;
              if (lastOne && m === T && p.m === m) c += COST.rep3;
              if (lastOne) {
                c += stepCost(Math.abs(T - m), Math.sign(T - m), { dir, leap: ad >= 5 }, true, st, true);
                if ((p.m - T) * (m - T) < 0 && Math.abs(p.m - T) <= 2 && Math.abs(m - T) <= 2) c -= COST.encl * st.bop; // 감싸기: 위 · 아래에서 번갈아 들어간다
              }
              const key = (m * 3 + dir + 1) * 2 + (ad >= 5 ? 1 : 0);
              const o = nx.get(key);
              if (!o || c < o.c) nx.set(key, { m, dir, leap: ad >= 5, out, c, back: p });
            }
          }
          if (nx.size) layer = [...nx.values()];
          else layer = layer.map((p) => ({ m: p.m, dir: p.dir, leap: false, out: p.out, c: p.c + 2, back: p })); // 갈 음이 없으면(거의 없다) 그 음에 머문다
        }
        let best = null;
        layer.forEach((p) => { if (p.out && Math.abs(p.m - T) !== 1) return; if (!best || p.c < best.c) best = p; });
        if (!best) best = layer[0];
        for (let j = k, p = best; j >= 1; j--, p = p.back) ev[a + j].midi = p.m;
      }
      a = b;
    }
    return ev.map((e) => ({ tick: e.tick, len: e.len, dt: e.dt, midi: e.midi, strong: e.strong, kind: kindOf(e.chord, e.key, e.midi), chord: e.chord.symbol, straight: e.straight }));
  }
  /* 리듬 리프의 음: 첫 코드의 코드톤 두셋(가운데 음높이 둘레, 5반음 안)을 정하고 마디 안 무늬(어느 자리에 어느 음)를 정한다.
   *  마디마다 같은 무늬를 치되, 코드가 바뀌면 그 음을 새 코드의 가장 가까운 코드톤으로 옮긴다 (C7의 미 → F7에서는 미♭) */
  function assignRiff(events, at, st, rng) {
    const ev = events.map((e) => contextOf(e, at));
    const tones = (e) => { const out = []; for (let m = LO; m <= HI; m++) if (roleOf(e.chord, m)) out.push(m); return out; };
    const near = (list, m, not = []) => list.filter((x) => !not.includes(x)).reduce((b, x) => (b == null || Math.abs(x - m) < Math.abs(b - m) ? x : b), null);
    const t0 = tones(ev[0]);
    const p0 = near(t0, st.center + (rng() - 0.5) * 6);
    const up = rng() < 0.5;
    const p1 = near(t0.filter((x) => (up ? x > p0 : x < p0)), p0) || near(t0, p0, [p0]);
    const pool = [p0, p1];
    if (rng() < 0.35) { const p2 = near(t0.filter((x) => Math.abs(x - p0) <= 7), up ? p0 - 3 : p0 + 3, pool); if (p2 != null) pool.push(p2); }
    const k = ev.filter((e) => e.dt < BAR).length;
    const pat = [0];
    for (let i = 1; i < k; i++) pat.push(rng() < 0.5 ? pat[i - 1] : Math.floor(rng() * pool.length));
    if (k >= 3 && pat.every((x) => x === 0)) pat[1 + Math.floor(rng() * (k - 1))] = 1;
    ev.forEach((e, i) => { e.midi = near(tones(e), pool[pat[i % k]]); e.strong = true; });
    return ev.map((e) => ({ tick: e.tick, len: e.len, dt: e.dt, midi: e.midi, strong: true, kind: kindOf(e.chord, e.key, e.midi), chord: e.chord.symbol, straight: false }));
  }

  /* 세기 · 끊기. 실제 솔로: 가장 높은 음이 제일 세고(평균보다 +1.9dB), 끝 음은 여리고(−2.4dB), 첫 음은 조금 세다(+0.9dB). 박 머리와 엇박은 거의 같다.
   *  그 폭의 절반만 쓴다 (KNOB.dyn. 사용자: "강약도 너무 나대지 않게") */
  function dynamics(notes, rng) {
    if (!notes.length) return notes;
    const lo = notes.reduce((m, x) => Math.min(m, x.midi), 999);
    const hi = notes.reduce((m, x) => Math.max(m, x.midi), 0);
    const half = Math.max(3, (hi - lo) / 2);
    const mid = (hi + lo) / 2;
    notes.forEach((x, i) => {
      let db = 1.9 * Math.max(-1, Math.min(1, (x.midi - mid) / half));
      if (i === 0) db += 0.9;
      if (i === notes.length - 1 && notes.length > 1) db -= 2.4;
      x.vel = Math.max(0.6, Math.min(0.97, 0.82 * Math.pow(10, (KNOB.dyn * db) / 20) + (rng() - 0.5) * 0.04));
      const nx = notes[i + 1];
      const gap = nx ? nx.tick - (x.tick + x.len) : BAR;
      x.art = gap > 0 && x.len <= TPB ? 0.7 : 0.95; // 쉼 앞의 짧은 음은 짧게 끊는다
    });
    return notes;
  }

  /* 끄는 음이 코드가 바뀌는 자리를 넘어갈 때: 새 코드에서 어긋나는 음(어보이드 · 스케일 밖)이면 바뀌는 자리에서 끊는다.
   *  (파를 끌고 있는데 Cmaj7이 오면 부딪힌다. 새 코드의 코드톤 · 텐션이면 그대로 끈다) */
  function trim(notes, at) {
    notes.forEach((x) => {
      for (let b = Math.floor(x.tick / TPB) + 1; b * TPB < x.tick + x.len; b++) {
        const c = at(b);
        if (!c.start) continue;
        const k = kindOf(c.chord, c.key, x.midi);
        if (k === 'scale' || k === 'out') { x.len = b * TPB - x.tick; break; }
      }
    });
    return notes;
  }

  /* 박 머리 음을 박보다 얼마나 늦게 치나 (박의 몇 분의 몇). 실제 스윙 솔로의 평균: ♩160까지 0.098 · ♩180쯤 0.092 · ♩230쯤 0.061 · ♩260 넘으면 0.041.
   *  엇박 음은 박의 0.57~0.60 자리였다 (드럼의 스윙보다 덜 민다). 그래서 솔로의 8분음표는 드럼보다 고르게 들린다 */
  const layBackOf = (bpm) => KNOB.layBack * Math.max(0.04, Math.min(0.098, 0.095 - (bpm - 170) * 0.00046));

  /* 한 번의 연주 (재생을 시작할 때 만든다)
   *  at(beat): 곡 처음부터 센 박 → { chord, key, start, beatInBar } (되풀이하면 계속 이어서 센다)
   *  cycle: 한 바퀴의 박 수 · from: 시작하는 박 · bpm(): 지금 빠르기 · rng
   *  notesAt(beat, { swing }) → 그 박 안에서 시작하는 음 [{ beat(박 안 자리 0~1), dur(박), midi, vel }]. 박을 차례로 불러야 한다.
   *    swing: 드럼의 엇박 자리(0.5 = 스윙 없음). 스윙이 있으면 박 머리 음을 살짝 늦게, 엇박 음은 드럼보다 조금 앞에 둔다. 16분 · 셋잇단 자리는 고르게
   *  log: 지은 말들 [{ bar(첫 음의 마디), bars(걸친 마디 수), chunk, chunkBar, masks, div, mode, motif, whole, seq, pickup, shape, notes }] (테스트 · 따져 보기용, 끝의 200개만)
   *       notes: [{ tick, len, dt, midi, strong, kind, chord, straight, vel, art }] */
  function create({ at: atLive, cycle, from = 0, bpm = () => 120, rng = Math.random }) {
    // 박 → 코드 읽기는 말 하나를 짓는 동안만 기억해 둔다 (같은 박을 여러 번 묻는다. 곡은 치는 중에도 바뀔 수 있어서 말마다 새로 읽는다)
    let memo = new Map();
    const at = (b) => { let v = memo.get(b); if (!v) { v = atLive(b); memo.set(b, v); } return v; };
    const barsN = Math.max(1, Math.round(cycle / 4));
    let horizon = from;
    for (let i = 0; i < 8 && at(horizon).beatInBar !== 0; i++) horizon++;
    const st = { last: null, prev: null, prevL: 0, center: MID + Math.round((rng() - 0.5) * 6), queue: [], plan: [], now: from, log: [] };
    // 처음 덩이: 바퀴 중간에서 시작하면 그 덩이의 남은 마디만
    function firstPlan() {
      const lay = layout(barsN, rng);
      if (cycle % 4 !== 0) return lay;
      let bar = mod(Math.round(horizon / 4), barsN);
      for (let i = 0; i < lay.length; i++) {
        if (bar < lay[i]) return [lay[i] - bar].concat(lay.slice(i + 1));
        bar -= lay[i];
      }
      return lay;
    }
    st.plan = firstPlan();
    function harmOf(b0, bars) { // 그 마디들에서 한 마디에 코드가 몇 번 바뀌나
      let n = 0;
      for (let b = b0; b < b0 + bars * 4; b++) if (at(b).start) n++;
      return n / Math.max(1, bars);
    }
    function planChunk() {
      memo = new Map();
      if (!st.plan.length) st.plan = layout(barsN, rng);
      const c = st.plan.shift();
      const h = horizon; // 이 덩이의 첫 박
      horizon += c * 4;
      if (c <= 1) { st.prevL = 0; return; } // 한 마디만 남은 덩이(바퀴 중간에서 켰을 때): 쉰다. 그 마디는 다음 말이 당겨 들어올 자리다
      const tempo = bpm();
      const ctx = { bpm: tempo, harm: harmOf(h, c) };
      const canPickup = h - 2 >= st.now; // 앞 마디의 뒤쪽 절반이 아직 안 지나갔다 (당겨 들어갈 수 있다)
      // 말의 갈래: 리듬 리프 · 노래하는 말 · 보통 말. 보통 말은 느린 곡일수록 16분으로 달린다
      const roll = rng();
      const mode = c >= 3 && roll < KNOB.riff ? 'riff' : roll < KNOB.riff + KNOB.melody ? 'melody' : 'normal';
      const fast = mode === 'normal' && rng() < KNOB.double * fastRate(tempo);
      const div = fast ? 2 : 1;
      const O = ornRate(tempo);
      const orn = fast ? null : mode === 'melody' ? { trip: O.trip * 0.3, six: O.six * 0.3 } : O;
      const want = !canPickup ? 'early' : c === 2 ? 'pickup' : 'any';
      let r;
      let L = 1;
      if (mode === 'riff') { r = riffRhythm(c, rng); L = r.masks.length; }
      else if (fast) {
        L = c >= 3 && rng() < 0.4 ? 2 : 1; // 한 마디나 두 마디를 16분으로 (리듬 표의 두 마디가 실제 한 마디)
        r = rhythm({ nbPick: 2 * L + 1, nbEarly: 2 * L, capPick: c >= 3 ? 5 : 3, capEarly: c >= 3 ? 4 : 2, want: canPickup ? 'any' : 'early', div }, st.prev, rng);
      } else if ((c === 2 && !canPickup) || rng() < (c === 2 ? 0.4 : KNOB.single)) r = rhythm({ single: true, orn, sparse: mode === 'melody' }, st.prev, rng);
      else {
        L = talkBars(c, ctx, rng);
        if (st.prevL >= 3 && L >= 3) L = 2; // 길게 말한 다음에는 짧게
        const cap = c >= 8 ? 5 : 3; // 답하는 말이 앞 말의 길이를 그대로 받을 때의 한도 (절반 넘게는 말하지 않는다)
        r = rhythm({ nbPick: Math.min(L + 1, c), nbEarly: Math.max(2, Math.min(L + 1, c - 1)), capPick: Math.min(c, cap), capEarly: Math.min(c - 1, cap), want, orn, sparse: mode === 'melody' }, st.prev, rng);
      }
      // 당겨 들어가는 첫 마디는 덩이 앞의 쉬는 마디에 (16분으로 달리는 말은 그 마디의 뒤쪽 절반)
      const o = h * TPB - (r.pickup ? BAR / div : 0);
      const seqBars = new Set(r.seq);
      const events = r.events.map((e) => ({ tick: o + e.t / div, len: Math.max(1, Math.round(e.len / div)), dt: e.t, lenD: e.len, straight: e.straight || fast, seq: seqBars.has(Math.floor(e.t / BAR)) }))
        .filter((e) => e.tick >= st.now * TPB);
      if (!events.length) { st.prevL = 0; return; }
      // 끝 음은 덩이의 마지막 마디 앞까지만 끈다 (마지막 마디는 비운다: 쉬는 자리이고, 다음 말이 당겨 들어올 자리)
      const lastE = events[events.length - 1];
      lastE.len = Math.max(1, Math.min(lastE.len, horizon * TPB - BAR - lastE.tick));
      const P = st.prev;
      let notes;
      let shape = 'riff';
      const keep = { masks: r.masks, events: r.events, div, mode, run: r.motif && P ? P.run + 1 : 0 };
      if (mode === 'riff') {
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        notes = assignRiff(events, at, { center: st.center }, rng);
      } else {
        // 답하는 말(앞 말의 리듬을 통째로 받은 말): 음도 앞 말을 옮겨서 받는다. 리듬의 첫 마디만 받은 말은 첫 마디의 음만
        const same = r.motif && P && P.notes;
        let follow = null;
        let shift = 0;
        const close = same && rng() < 0.35; // 답하는 말 셋에 하나는 앞 말을 거의 그대로 옮긴다 (실제 변주의 24%는 걸음까지 똑같다)
        if (same) {
          const src = P.notes.filter((x) => r.whole || x.dt < BAR);
          const lo = src.reduce((m, x) => Math.min(m, x.midi), 999);
          const hi = src.reduce((m, x) => Math.max(m, x.midi), 0);
          const inRange = (s) => lo + s >= LO + 1 && hi + s <= HI - 1;
          // 옮긴 음이 새 코드에 얼마나 맞나 (센 음은 코드톤 · 텐션, 약한 음은 스케일 음까지)
          const byDt = new Map(events.map((e) => [e.dt, e]));
          const fitOf = (s) => { let good = 0; let n = 0; src.forEach((x) => { const e = byDt.get(x.dt); if (!e) return; const c = contextOf(e, at); const k = kindOf(c.chord, c.key, x.midi + s); n++; if (k === 'chord' || k === 'tension' || (!x.strong && k === 'scale')) good++; }); return n ? good / n : 0; };
          shift = varShift(rng);
          if (close) { // 거의 그대로 옮길 때는 옮길 높이를 몇 개 뽑아 새 코드에 가장 잘 맞는 것으로
            let best = inRange(shift) ? fitOf(shift) : -1;
            for (let i = 0; i < 6; i++) { const s = varShift(rng); const v = inRange(s) ? fitOf(s) : -1; if (v > best + 1e-9) { best = v; shift = s; } }
          }
          if (!inRange(shift)) shift = -shift; // 음역을 벗어나면 반대쪽으로 옮긴다
          follow = new Map(src.map((x) => [x.dt, x.midi + shift]));
        }
        // 말마다 가운데 음높이를 조금씩 옮긴다 (가운데로 돌아오려는 힘과 함께). 답하는 말은 앞 말의 가운데에서 옮긴 만큼
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(same ? P.center + shift : st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        const sh = same ? { shape: P.shape, amp: P.amp, trend: P.trend, waves: P.waves, phase: P.phase }
          : events.length >= 12 && rng() < 0.65 ? { shape: 'wavy', trend: weighted(rng, [[1, 50], [0, 30], [-1, 20]]), waves: 1 + rng() * 1.5, phase: rng() * 2 * Math.PI }
          : { shape: weighted(rng, SHAPES) };
        if (!same) sh.amp = (spanFor(events.length) / 2) * (0.6 + 0.8 * rng());
        shape = sh.shape;
        const soft = mode === 'melody';
        const seqShift = (1 + Math.floor(rng() * 4)) * (rng() < 0.55 ? -1 : 1);
        const tight = close ? 5 : r.seq.length ? 2 : 1;
        notes = assign(events, at, Object.assign({ center: st.center, arp: rng() * (soft ? 0.6 : 1), bop: rng() * (soft ? 0.3 : 1), last: st.last, follow, seqShift, tight }, sh), rng);
        Object.assign(keep, sh, { center: st.center });
      }
      dynamics(trim(notes, at), rng);
      notes.forEach((x) => st.queue.push(x));
      st.last = notes[notes.length - 1].midi;
      st.prev = Object.assign(keep, { notes });
      st.prevL = L;
      const bar = Math.floor(notes[0].tick / BAR);
      st.log.push({ bar, bars: Math.floor(notes[notes.length - 1].tick / BAR) - bar + 1, chunk: c, chunkBar: Math.round(h / 4), masks: r.masks, div, mode, motif: r.motif, whole: r.whole, seq: r.seq, pickup: r.pickup, shape, notes });
      if (st.log.length > 200) st.log.shift();
    }
    function notesAt(beat, { swing = 0.5 } = {}) {
      st.now = beat;
      let guard = 0;
      while (beat + 4 >= horizon && guard++ < 16) planChunk(); // 한 마디 앞서 짓는다 (당겨 들어가는 음 때문에)
      const out = [];
      while (st.queue.length && st.queue[0].tick < beat * TPB) st.queue.shift(); // 지나간 음
      if (!st.queue.length || st.queue[0].tick >= (beat + 1) * TPB) return out;
      const sw = Math.max(0, Math.min(0.25, swing - 0.5));
      const off = 0.5 + sw * 0.65;
      const lay = sw > 0 ? layBackOf(bpm()) * Math.min(1, sw / 0.14) : 0;
      // 틱 → 박: 스윙 8분은 박 머리를 늦게 · 엇박을 드럼보다 조금 앞에. 꾸민 박과 16분으로 달리는 말(straight)은 고르게, 살짝만 늦게
      const pos = (tick, straight) => { const b = Math.floor(tick / TPB); const k = mod(tick, TPB); return b + (straight ? k / TPB + lay * 0.5 : k === 0 ? lay : k === 6 ? off : k / TPB); };
      while (st.queue.length && st.queue[0].tick < (beat + 1) * TPB) {
        const x = st.queue.shift();
        const t0 = pos(x.tick, x.straight);
        out.push({ beat: t0 - beat, dur: Math.max(0.1, (pos(x.tick + x.len, x.straight) - t0) * x.art), midi: x.midi, vel: x.vel });
      }
      return out;
    }
    return { notesAt, get log() { return st.log; }, get horizon() { return horizon; } };
  }

  TT.jam = { LO, HI, TPB, BAR, KNOB, COST, layout, talkBars, fastRate, ornRate, rhythm, riffRhythm, eventsOf, assign, assignRiff, trim, dynamics, layBackOf, create };
})(typeof window !== 'undefined' ? window : globalThis);
