/*
 * jam.js — 잼 파트너 (2026-12-10): 곡의 진행 위에서 혼자 솔로를 지어 들려주는 머신. 사용자는 듣고 모티브를 얻은 다음, 끄고 혼자 친다
 *  사용자: "내가 멜로디를 100% 따라 할 필요도 없고, 실시간으로 같이 칠 필요도 없고 … 그냥 전체적으로 곡의 진행 보고 분석해서
 *           반쪽씩만 연주하고 여백을 둬서 내가 연주할 기회를 껴 주는 거지 … 슬라이더 이런 것도 없어 … 그냥 머신이 자동 생성하고 싶은 만큼 생성하고 끄면 끄는 거야"
 *  들어 보고 (12-10 점심): "정답은 이거야. 너 혼자 다 해. 잼파트너가 혼자 다 연주하면 되는 거야. 어차피 곡은 계속계속 반복되니까 생성된 연주에 대해서 모티브를 얻고
 *           잼파트너를 끄고 그러고 나 혼자 연주해 보는 거야. 그러다가 레퍼런스가 모자라지면 또 켜고 … 계속 새로 생성하면 돼"
 *  세 단계로 짓는다 (리듬이 먼저, 음은 나중. docs/jam.md)
 *   1. 언제 말하고 언제 숨 쉴지: 혼자 쭉 친다. 말과 말 사이는 실제 솔로만큼만 숨 쉰다 (숨의 길이 · 말이 걸치는 마디 수는 실제 분포 그대로)
 *      (처음에는 절반만 치고 쉬었다. 사용자가 들어 보고: "언제가 내 턴인지 언제가 니 턴인지 알 수가 없다 … 너 혼자 다 해")
 *   2. 리듬: 실제 재즈 솔로에서 센 마디 리듬(js/jamdata.js)을 이어 붙인다. 첫 마디 → 가운데 마디들 → 끝 마디.
 *      실제 프레이즈는 대개 앞 마디 끝에서 당겨 시작해 끝 마디의 첫 박 언저리에 내려앉는다. 그 모양을 그대로 쓴다.
 *      빠르기에 맞춘다: 느린 곡일수록 16분음표로 달리는 말(같은 리듬을 두 배 빠르게)과 셋잇단 · 16분 꾸밈이 는다 (실제가 그렇다)
 *   3. 음: 센 자리(1·3박 · 긴 음 · 코드가 바뀐 첫 음 · 말의 처음과 끝)는 코드톤(가끔 9도 · 13도), 그 사이는 옆 음 · 건너뛰기 · 반음으로 잇는다
 *  말의 갈래: 보통 말 · 앞 말을 받아 답하는 말(리듬을 그대로, 음은 옮겨서) · 한 말 안에서 앞 마디를 받는 되풀이 · 리듬 리프(음 두셋으로 같은 리듬을 되풀이) · 노래하는 말(성기게, 길게)
 *  말투 (12-10 오후, create의 styles): 비밥 · 노래하듯 · 블루지를 곡을 보고 무게를 매겨 뽑고 한 바퀴쯤 지킨다. 블루노트와 주법(겹음 · 벤딩 · 슬라이드 · 해머링)도 말투마다 드물게.
 *    describe(말)는 그 말을 칠 때의 생각을 글로 만든다 (앱의 '잼 파트너의 생각' 줄 · [방금 들은 말 복사])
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
    gap: 1,        // 말과 말 사이 숨의 길이 (1 = 실제 솔로만큼: 절반이 두 박 아래). "숨 쉴 틈이 없어"면 올린다
    layBack: 0.8,  // 박 머리 음을 박보다 늦게 치는 정도 (1 = 실제 솔로 평균만큼: 보통 빠르기에서 박의 10%쯤). "늦게 들려"면 내린다
    dyn: 0.5,      // 세기의 폭 (1 = 실제 솔로만큼: 높은 음은 세게, 끝 음은 여리게). 사용자: "강약도 너무 나대지 않게"
    ring: 0.85,    // 음을 다음 음까지 울리게 두는 비율 (0 = 실제 솔로의 음 길이 그대로: 관악기가 많아 4분음표 자리의 70%를 8분으로 끊고, 말의 끝 음도 59%가 8분 하나).
                   // 사용자가 듣고 (12-10 밤): "너무 뚝뚝 끊기는 부분이 좀 많아". 기타 줄은 울리니까 끊지 않는 쪽을 기본으로. 리프는 그대로 둔다
    arp: 0.45,     // 아르페지오로 치는 말의 비율: 약한 음까지 코드톤(가끔 9도 · 13도)으로, 3도 · 4도로 건너뛰며 (센 음 앞의 반음 접근은 그대로 둔다).
                   // 사용자 (12-10 밤): "코드톤 응용 아르페지오도 많이 넣어줘!"
    context: 0.75, // 라인 클리셰 · 빌려 온 코드 · 릴레이티드 투의 자리에서 그 습관으로 치는 비율 (켜 둔 것이 있을 때)
    secdom: 0.7,   // 세컨더리 도미넌트가 나오는 자리에서 그 차수의 습관(티 내기 · 넘기기)으로 치는 비율 (켜 둔 것이 있을 때)
    final: 0.9,    // 곡의 마지막 코드가 토닉일 때 마무리 습관으로 끝내는 비율의 위쪽 끝 (서른두 마디 넘게 안 끝냈을 때. 여덟 마디 안에는 0 · 열여섯 마디 안에는 ×0.4 · 서른두 마디 안에는 ×0.7)
    cellRun: 0.85, // 코드가 두 박 안에 바뀌는 자리가 이어지면(둘 넘게) 코드 셀로 달리는 비율 (켜 둔 코드 셀이 있을 때)
    ending: 0.65,  // 끝맺음 공식을 쓰는 말의 비율 (습관으로 꾸릴 때, 켜 둔 끝맺음이 있을 때. 밀고 가는 말 · 테마 그대로는 제 끝이 있어서 뺀다)
    pushLong: 0.55, // 한 코드가 두 마디 넘게 이어지는 자리에서의 패턴 밀고 가기 비율
    push: 0.25,    // 패턴 밀고 가기의 비율 (습관으로 꾸릴 때만): 한 마디 무늬를 잡아 코드가 바뀌어도 리듬 · 모양 그대로 두세 마디 밀고 간 뒤 타겟음에 내려앉는다
                   // 사용자 (12-10 밤): "반주 어느 정도 무시하고 완전 다르지만 않으면 그 패턴을 반복하는 경우가 있거든 … 진행보다 패턴감 리듬감이 더 우선" → "지 맘대로 해도 될 것 같은데 ㅋㅋ"
    fit: 1,        // 시퀀스 습관을 자리에 맞게 고른다 (0 = 무게대로 아무거나: 견줘 볼 때)
    scaleSeq: 0,   // 습관: 시퀀스로 치는 말의 비율 (스케일 시퀀스 3~6음 묶음 · 3도 시퀀스: 아래 HABITS에서 뽑는다). 처음은 0 (게이지로 올려 본다)
                   // 사용자 (12-10 밤): "스케일 기준 3연음 도레미 레미파 미파솔로 올라가기 … 습관들을 … 100% 나눠먹기로 이 잼파트너는 어떠한 습관을 많이 갖고 있는 플레이어다"
    themeNear: 0.45, // 곡에 멜로디(테마)가 있을 때: 테마를 그대로 치는 말의 비율 (그 자리의 테마 프레이즈를 리듬 · 음 그대로)
    themeMid: 0.35,  // 테마를 따라가는 말의 비율 (리듬은 새로 짓고, 음은 그 자리의 테마 음 둘레에서 코드에 맞게). 나머지는 지금처럼 자유롭게
                     // 사용자 (12-10 밤): "메인 멜로디 작성해 놓고 테마와 가깝게 치기와 멀게 치기를 섞어서 재밌게 노는 거야"
    guide: 1,      // 가이드톤(3도 · 7도)에 붙는 정도 (0 = 예전: 코드톤 넷을 거의 고르게). 사용자 (12-10 밤): "가이드톤 위주로, 코드와 착 달라붙는 연주가 위주가 되어야 할 것 같아"
                   // 센 자리 · 코드가 바뀐 첫 음은 3 · 7도 쪽으로, 코드가 바뀔 때 가까운 음으로 이어 가고, 박 머리의 약한 음도 코드톤 쪽으로, 스케일 밖 반음은 덜
  };
  /* 지금 쓰는 손잡이: 평소에는 KNOB 그대로. 말투를 바꿔 가며 칠 때는 말 하나를 짓는 동안만 그 말투의 값을 덮어 끼운다 (planNext) */
  let KN = KNOB;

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
  const ornRate = (bpm) => ({ trip: KN.orn * (bpm < 140 ? 0.1 : 0.06), six: bpm > 170 ? 0 : KN.orn * lerp([[90, 0.16], [120, 0.12], [150, 0.08], [170, 0.04]], bpm) });

  // ---------- 리듬 표 (jamdata.js → 고르기 좋은 모양으로. 한 번만 만든다) ----------
  const onsetsOf = (mask) => mask.split('x').length - 1;
  const firstStep = (mask) => mask.indexOf('x');
  const SPARSE = (mask) => Math.exp(-0.5 * Math.max(0, onsetsOf(mask) - 3)); // 노래하는 말: 음이 적은 마디 쪽으로
  const TABS = new Map(); // thin 값마다 따로 (말투마다 thin이 다르다)
  function tables() {
    let TAB = TABS.get(KN.thin);
    if (TAB) return TAB;
    const d = DATA();
    const w = (mask, n) => n * Math.exp(-KN.thin * Math.max(0, onsetsOf(mask) - 4));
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
    TABS.set(KN.thin, TAB);
    return TAB;
  }

  // ---------- 1. 언제 말하고 언제 숨 쉴지 ----------
  /* 혼자 쭉 친다 (12-10 점심, 사용자가 들어 보고: "너 혼자 다 해. 잼파트너가 혼자 다 연주하면 되는 거야 … 생성된 연주에 대해서 모티브를 얻고
   *  잼파트너를 끄고 … 나 혼자 연주해 보는 거야. 그러다가 레퍼런스가 모자라지면 또 켜고").
   *  처음에는 절반만 치고 쉬었다 (쉬는 자리가 사용자 차례). 들어 보니 누구 차례인지 알 수 없었고 연주가 뜬금없이 멈추는 느낌이었다.
   *  이제 실제 솔로처럼 말과 말 사이에 숨만 쉰다: 숨의 길이(앞 말의 끝에서 다음 말의 첫 음까지)와 말이 걸치는 마디 수는 실제 솔로의 분포 그대로 */
  const GAPS = [['<1', 1, 2], ['1-2', 2, 4], ['2-4', 4, 8], ['4-8', 8, 16], ['8+', 16, 21]]; // jamData.ref.gapBeats의 칸 → 8분 걸음 [부터, 앞까지)
  /* 숨의 길이: [가장 짧게, 그 앞까지] (틱). 실제 숨의 칸 하나를 고른다. 그 안에서 어디에 들어갈지는 리듬이 정한다
   * (그 범위에서 시작할 수 있는 첫 마디 가운데 실제로 흔한 것을 고른다: rhythm의 steps) */
  function breath(rng) {
    const g = TT.jamData.ref.gapBeats;
    const b = weighted(rng, GAPS.map((x) => [x, g[x[0]] || 0]));
    const lo = Math.max(1, Math.round(b[1] * KN.gap));
    return [lo * 6, Math.max(lo + 1, Math.round(b[2] * KN.gap)) * 6];
  }
  // 말이 걸치는 마디 수: 실제 프레이즈(8분 칸으로만 된 것)의 분포. 여섯 마디까지
  const barsOf = (rng) => 1 + pickIndex(rng, DATA().touched.slice(0, 6));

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
      const ring = opt.crisp ? 0 : KN.ring;
      if (!nx) { // 끝 음: 울리게 둘 때는 점4분에서 점2분까지 끈다
        let k = 1 + pickIndex(rng, d.final);
        if (rng() < ring) k = Math.max(k, 3 + Math.floor(rng() * 4));
        return { t: x.t, len: 6 * k, straight: x.straight };
      }
      const gap = nx.t - x.t;
      if (gap <= 6) return { t: x.t, len: gap, straight: x.straight };
      const g = Math.max(2, Math.min(8, Math.round(gap / 6)));
      let k = 1 + pickIndex(rng, d.hold[g]);
      if (opt.sparse) k = Math.max(k, 1 + pickIndex(rng, d.hold[g])); // 노래하는 말은 음을 더 끈다
      let len = Math.min(gap, 6 * k);
      if (len < gap && rng() < ring) len = Math.min(gap, Math.max(len, 24)); // 다음 음까지 울리게 (두 박까지)
      return { t: x.t, len, straight: x.straight };
    });
    seq.forEach((j) => { // 받는 마디는 음 길이도 앞 마디대로 (다음 음을 넘지 않게)
      const A = events.filter((e) => e.t >= (j - 1) * BAR && e.t < j * BAR);
      const B = events.filter((e) => e.t >= j * BAR && e.t < (j + 1) * BAR);
      B.forEach((e, i) => { if (!A[i]) return; const nx = events[events.indexOf(e) + 1]; e.len = Math.max(1, Math.min(A[i].len, nx ? nx.t - e.t : A[i].len)); });
    });
    return events;
  }
  /* 말 하나의 리듬: { masks(마디마다 여덟 칸, x = 음이 시작하는 칸), events: [{ t, len, straight }], motif, whole, seq, pickup }
   *  opt: { nb 걸칠 마디 수(1이면 한 마디짜리 말) · steps 첫 음이 와도 되는 칸들(Set, 0~7. 숨이 끝나는 범위. 없으면 아무 칸) · div(2 = 16분으로 달리는 말) · orn(꾸밈 비율) · sparse(노래하는 말) }
   *  - 첫 마디는 steps의 칸에서 시작하는 것 가운데 고른다 (실제로 흔한 만큼). 실제 프레이즈는 마디 뒤쪽에서 당겨 시작하는 것이 더 많다
   *  - KNOB.again의 비율로 앞의 말의 리듬을 다시 쓴다. 넷에 셋은 통째로(whole: 받아 답하는 말), 나머지는 첫 마디만. 세 번 연달아는 안 한다
   *  - KNOB.seq의 비율로 가운데 마디가 앞 마디의 리듬을 받는다. 리듬이 같은 이웃 마디는 음도 받는다 (seq: 그 마디 번호들) */
  function rhythm(opt, prev, rng) {
    const T = tables();
    const d = DATA();
    const div = opt.div || 1;
    const pick = (list) => (opt.sparse ? weightedF(rng, list, SPARSE) : weighted(rng, list));
    // 앞 마디 리듬 다음에 올 마디 리듬: 실제로 그렇게 이어진 횟수가 많을수록 그 표에서, 적으면 그 자리의 흔한 리듬에서
    const next = (pm, role) => { const t = T.next[pm] && T.next[pm][role]; return pick(t && rng() < t.n / (t.n + 20) ? t.list : T[role]); };
    // 음이 한두 개뿐인 말은 드물게: 너무 적으면 몇 번 다시 고른다 (실제 솔로에서 음 넷 아래인 프레이즈는 9%)
    const enough = (ms, min) => ms.reduce((a, m) => a + onsetsOf(m), 0) >= min;
    // steps의 칸에서 시작하는 것 (없으면 아무거나: 그러면 숨이 조금 길어진다)
    const from = (list) => { if (!opt.steps) return list; const c = list.filter((x) => opt.steps.has(firstStep(x[0]))); return c.length ? c : list; };
    let masks;
    let motif = false;
    let whole = false;
    const forced = [];
    const again = !!prev && prev.div === div && prev.mode !== 'riff' && prev.masks.length >= 2 && prev.run < 2 && rng() < KN.again;
    if (again && rng() < 0.75) { masks = prev.masks.slice(); motif = true; whole = true; }
    else {
      motif = again;
      const nb = again ? Math.max(2, opt.nb) : opt.nb;
      for (let i = 0; i < 6; i++) {
        forced.length = 0;
        if (nb === 1) { masks = [pick(from(T.single))]; if (enough(masks, 3)) break; continue; }
        masks = [again ? prev.masks[0] : pick(from(T.first))];
        for (let j = 1; j < nb - 1; j++) {
          const pm = masks[j - 1];
          if (onsetsOf(pm) >= 3 && pm in d.mid && rng() < KN.seq) { masks.push(pm); forced.push(j); }
          else masks.push(next(pm, 'mid'));
        }
        masks.push(next(masks[nb - 2], 'last'));
        if (enough(masks, 4)) break;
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
  function riffRhythm(rng) {
    const cands = tables().mid.filter((x) => { const n = onsetsOf(x[0]); return n >= 3 && n <= 6 && firstStep(x[0]) <= 2; });
    const m = weighted(rng, cands);
    const nb = rng() < 0.35 ? 3 : 2;
    const one = eventsOf([m, m], { crisp: true }, [], rng).filter((e) => e.t < BAR); // 한 마디의 음 길이 (다음 마디의 첫 음까지의 틈을 알도록 두 마디로 만들어 앞 마디만 쓴다)
    const events = [];
    for (let j = 0; j < nb; j++) one.forEach((e) => events.push({ t: e.t + j * BAR, len: e.len, straight: false }));
    return { masks: Array(nb).fill(m), events, motif: false, whole: false, seq: [], pickup: false };
  }

  // ---------- 3. 음 ----------
  /* 센 자리에서 고르는 코드톤의 무게. 실제 솔로에서 프레이즈의 첫 음 · 끝 음은 5도 · 근음 · 3도 차례로 많았다 (끝 음: 근음 25% · 5도 24% · 3도 16%).
   *  가운데의 센 자리는 3도를 조금 앞에 둔다 (이 앱의 타겟이 3 · 7도라서). 텐션(9도 · 13도)도 가끔 */
  const ROLE_DEG = { root: '1', third: '3', fifth: '5', seventh: '7', sixth: '7' }; // 6 코드의 6도는 7도 자리 (앱의 타겟음과 같이)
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
    arpNon: 0.6, arpTension: 0.15, arpSkip: 0.4,             // 아르페지오로 치는 말: 코드톤이 아닌 약한 음 · 텐션
    guideAt: 0.45, lead: 0.3, onBeat: 0.3, bopCut: 0.35, // 가이드톤(KNOB.guide에 곱한다): 코드가 바뀐 첫 음의 3 · 7도 덤 · 가까운 음으로 이어 가는 덤 · 박 머리의 코드톤 아닌 음 · 반음 기운을 줄이는 몫
  };
  function stepCost(ad, dir, p, last, st, ct) {
    const C = COST;
    let c;
    if (ad === 0) c = C.rep;
    else if (ad <= 2) c = C.step * st.arp;
    else if (ad <= 4) c = last ? C.thirdLast - C.thirdLastArp * st.arp : ct ? C.third - C.thirdArp * st.arp : C.third;
    else if (ad <= 7) c = (last ? C.leapLast - C.leapLastArp * st.arp : ct ? C.leap - C.leapArp * st.arp : C.leapNon) + (st.arpTalk ? C.arpSkip : 0); // 아르페지오로 치는 말은 이웃 코드톤으로 (3도씩). 코드톤을 건너뛰는 4 · 5도는 가끔만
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
    if (st.seqPool) ev.forEach((e) => { e.strong = e.len >= (st.plaster ? 24 : 18); }); // 스케일 시퀀스로 치는 말: 뼈대를 성기게 (말의 처음 · 끝 · 코드가 바뀐 첫 음 · 길게 끄는 음만). 그래야 시퀀스가 두세 묶음 이어진다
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
    const G = KN.guide || 0; // 가이드톤에 붙는 정도
    const TG = KN.targets && KN.targets.length ? new Set(KN.targets.map((x) => (x === 'R' ? '1' : String(x)))) : null;
    const OUT = KN.out || 0; // 게이지 '붙음 ↔ 우주'의 우주 쪽 (0~1): 텐션 · 스케일 밖 반음이 는다 (밖의 음은 여전히 다음 음으로 반음 풀린다)
    ev.forEach((e, i) => {
      if (!e.strong) { weakBefore++; return; }
      const want = wantOf(e);
      const aim = clamp(want != null ? want : st.center + shapeAt(st, (e.tick - ev[0].tick) / span) * st.amp);
      const wA = want != null ? COST.followAim * tight : wAim;
      const end = i === n - 1;
      const changed = i > 0 && e.chord.symbol !== ev[i - 1].chord.symbol;
      const W = i === 0 ? W_FIRST : end ? W_END : W_STRONG;
      const wT = i === 0 ? W_TENSION.first : end ? W_TENSION.end : W_TENSION.strong;
      let best = null;
      let bs = -Infinity;
      for (let m = LO; m <= HI; m++) {
        const role = roleOf(e.chord, m);
        let w;
        const gt = role === 'third' || role === 'seventh';
        if (role) w = (W[role] || 0.5) * (1 - G) + (gt ? (end && role === 'seventh' ? 0.8 : 1) : end && role === 'root' ? 0.8 : 0.55) * G;
        else if (kindOf(e.chord, e.key, m) === 'tension') w = wT * (1 - 0.6 * G) * (1 + 2.5 * OUT); // 우주 쪽이면 센 자리에도 텐션
        else continue;
        if (gt && (i === 0 || changed)) w += COST.guideAt * G; // 코드가 바뀐 첫 음 · 말의 첫 음은 3 · 7도로
        if (TG) { // 타겟음을 정했으면 (프리 모드의 타겟음 단추): 센 자리는 그 도수로. 다른 코드톤 · 텐션은 드물게
          const d = role ? ROLE_DEG[role] : String(TH().toneOf(e.chord, mod(m, 12), e.key).degree).replace(/[^0-9]/g, '');
          w = TG.has(d) ? 1 + (i === 0 || changed ? COST.guideAt : 0) : role ? 0.3 : 0.12;
        }
        let s = w - wA * Math.abs(m - aim) + 0.6 * rng();
        if (prev != null) {
          const d = Math.abs(m - prev);
          const free = e.gap || i === 0 || i === leapAt || want != null; // 쉬었다 들어가면 멀리 가도 된다
          const allow = free ? (n <= 3 ? 5 : n <= 5 ? 7 : 10) : Math.max(5, Math.min(9, 3 + 2 * weakBefore));
          s -= 0.3 * Math.max(0, d - allow) + (d > 12 ? 2 : 0);
          if (i === leapAt && d >= 5 && d <= 12) s += COST.leapBonus + (d >= 8 ? COST.leapWide : 0);
          if (d === 0) s -= weakBefore || e.gap ? COST.repSFree : COST.repS;
          if (changed && d >= 1 && d <= 2 && want == null && i !== leapAt) s += COST.lead * G; // 코드가 바뀔 때 가까운 음으로 이어 간다 (7도 → 3도)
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
      /* 자리에 맞는 습관 고르기 (12-10 밤, 사용자: "여기서 이걸 택할 게 아닌데?!? 하는 느낌은 있는데"): 켜 둔 시퀀스 습관마다 이 자리를 채워 보고 맞는 만큼 무게를 준다.
       *  - 길이: 묶음이 두 번은 들어가야 시퀀스로 들린다 (한 번뿐이면 0.45)
       *  - 들어가는 걸음: 앞의 센 음에서 시퀀스의 첫 음으로 한 칸이면 1 · 3도면 0.5 · 그보다 뛰면 0.12 (억지로 뛰어 들어가는 것을 줄인다)
       *  - 빠르기: 빠른 곡(♩150 넘게)에서는 묶음 안에서 4도 넘게 벌어지는 습관을 덜 (0.4)
       *  - 한 말 안에서는 앞 자리에서 쓴 습관을 다시 쓰는 쪽으로 (6배: 같은 무늬가 이어져야 말로 들린다) */
      let sq = null;
      if (st.seqPool && wantOf(ev[a + 1]) == null) {
        const cand = [];
        st.seqPool.forEach((h) => {
          if (k < (st.plaster ? Math.max(2, h.g) : Math.max(3, h.g))) return;
          const fill = h.fill ? h.fill(ev[a].midi, ev[b].midi, k, ev[a + 1].chord, ev[a + 1].key) : seqFill(ev[a].midi, ev[b].midi, k, ev[a + 1].chord, ev[a + 1].key, h, rng);
          if (!fill) return;
          const jump = Math.abs(fill[0] - ev[a].midi);
          const wide = h.offs ? Math.max(...h.offs) - Math.min(...h.offs) : 0;
          cand.push([[h, fill], KNOB.fit ? h.w * (k >= 2 * h.g ? 1 : 0.45) * (jump <= 2 ? 1 : jump <= 4 ? 0.5 : 0.12) * (st.quick && wide >= 3 ? 0.4 : 1) * (h === st.lastHabit ? 6 : 1) : h.w]);
        });
        if (cand.length) { const c = weighted(rng, cand); sq = c[1]; st.lastHabit = c[0]; (st.used = st.used || []).push(c[0].id); }
      }
      if (sq) { sq.forEach((m, j) => { ev[a + 1 + j].midi = m; }); st.seqHits = (st.seqHits || 0) + 1; }
      else if (k > 0) {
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
            if (out && st.noOut) continue; // 반음 접근을 꺼 뒀다 (습관 박물관): 스케일 밖 음을 안 쓴다
            if (out && lastOne && Math.abs(m - T) !== 1) continue; // 스케일 밖 음은 바로 다음 음으로 반음 풀려야 한다
            let node = kind === 'chord' ? 0 : kind === 'tension' ? COST.tension : kind === 'scale' ? COST.avoid : lastOne ? COST.approach - COST.approachBop * st.bop : COST.pass - COST.passBop * st.bop;
            if (lastOne && m === T) node += COST.pre; // 센 음을 미리 치는 것은 가끔만
            if (out && e.on) node += COST.outOnBeat * (1 - OUT);
            if (out) node -= 0.35 * OUT;
            else if (kind === 'chord') node += 0.25 * OUT; // 우주 쪽이면 코드톤에만 머물지 않는다
            if (e.on && kind !== 'chord') node += COST.onBeat * G; // 박 머리의 약한 음도 코드톤 쪽으로
            if (st.arpTalk && kind !== 'chord' && !(lastOne && out)) node += kind === 'tension' ? COST.arpTension : COST.arpNon; // 아르페지오로 치는 말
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
                if ((p.m - T) * (m - T) < 0 && Math.abs(p.m - T) <= 2 && Math.abs(m - T) <= 2) c -= st.noEncl ? 0 : COST.encl * st.bop; // 감싸기: 위 · 아래에서 번갈아 들어간다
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
    /* 끝맺음 (st.ending: ENDINGS의 하나): 끝 음 바로 앞의 음들을 공식으로 바꾼다. 끝 음과 같은 코드 안의 음만 (코드가 바뀐 자리를 넘어가면 공식이 그 코드에서 틀어진다).
     * 공식이 다 안 들어가면 뒤쪽(끝 음에 가까운 쪽)만 쓴다. 두 음도 안 들어가면 안 한다 */
    if (st.ending && n >= 4) {
      const T = ev[n - 1].midi;
      const path = endingPath(st.ending, T, ev[n - 1].chord, ev[n - 1].key);
      if (path) {
        let L = Math.min(path.length, n - 2);
        while (L > 0 && ev[n - 1 - L].chord.symbol !== ev[n - 1].chord.symbol) L--;
        const use = path.slice(path.length - L);
        if (L >= 2) {
          use.forEach((m, j) => { const e = ev[n - 1 - L + j]; e.midi = m; e.strong = false; });
          const b = ev[n - 2 - L]; // 공식 바로 앞 음이 스케일 밖 음이었으면, 풀릴 음이 바뀌었으니 스케일 음으로
          if (b && kindOf(b.chord, b.key, b.midi) === 'out' && Math.abs(use[0] - b.midi) !== 1) { const q = [1, -1].find((x) => kindOf(b.chord, b.key, b.midi + x) !== 'out'); if (q != null) b.midi += q; }
          st.endUsed = st.ending.id;
        }
      }
    }
    return ev.map((e) => ({ tick: e.tick, len: e.len, dt: e.dt, midi: e.midi, strong: e.strong, kind: kindOf(e.chord, e.key, e.midi), chord: e.chord.symbol, straight: e.straight, ch: e.chord, key: e.key }));
  }
  /* 습관: 스케일 시퀀스 (12-10 밤). 센 음 S와 다음 센 음 T 사이의 약한 음 k개를 g음 묶음의 시퀀스로 채운다 (도레미 · 레미파 · 미파솔).
   *  T에서 거꾸로 센다: T가 새 묶음의 첫 음이 되게 맞춰서, 시퀀스가 T에 한 칸 걸음으로 내려앉는다 (뼈대는 그대로 코드에 붙는다).
   *  사다리는 그 코드 · 키의 스케일 음 (스케일 밖 음은 없다). 방향은 S에서 T 쪽. S에서 첫 음으로 5도 넘게 뛰거나 음역을 벗어나면 안 한다 (null → 평소대로 채운다) */
  /* 시퀀스 습관들 (사용자가 스케일 시퀀스를 듣고: "시퀀스 성공적이야 이런 습관으로 연주 많이들 하니까!!!" → 4 · 5 · 6음 묶음 · 3도 시퀀스로 늘림).
   *  묶음마다 한 칸 위(아래)에서 다시 시작한다.
   *  scale3 도레미 · 레미파 · 미파솔 / scale4 도레미파 · 레미파솔 / third2 도미 · 레파 · 미솔 / third3 도미솔 · 레파라 (스케일의 3화음) / third4 도미솔시 · 레파라도 (스케일의 7화음)
   *  w: 시퀀스 말에서 뽑히는 무게 (처음 값. 나눠 먹기 게이지로 갈 자리) */
  /* 틀을 넓혔다 (같은 밤, 사용자: "습관 계속 늘려 보자"): 습관 = 묶음 안의 모양 offs(사다리 칸: 0 = 묶음의 첫 음) + 묶음마다 옮기는 칸 수(늘 한 칸).
   *  [0,1,2] 도레미 · 레미파 / [0,2] 도미 · 레파 / [0,1,2,4] 도레미솔 · 레미파라 / [2,0] 미도 · 파레 … 새 습관은 여기에 한 줄 */
  const HABITS = [
    { id: 'scale3', since: '1차 · 12-10', name: '스케일 시퀀스 (3음 묶음)', offs: [0, 1, 2], w: 30 },
    { id: 'scale4', since: '2차 · 12-10', name: '스케일 시퀀스 (4음 묶음)', offs: [0, 1, 2, 3], w: 25 },
    { id: 'scale5', since: '2차 · 12-10', name: '스케일 시퀀스 (5음 묶음)', offs: [0, 1, 2, 3, 4], w: 7 },
    { id: 'scale6', since: '2차 · 12-10', name: '스케일 시퀀스 (6음 묶음)', offs: [0, 1, 2, 3, 4, 5], w: 7 },
    { id: 'third2', since: '2차 · 12-10', name: '3도 시퀀스 (도미 · 레파)', offs: [0, 2], w: 16 },
    { id: 'third3', since: '2차 · 12-10', name: '3도 시퀀스 (3음: 스케일의 3화음)', offs: [0, 2, 4], w: 10 },
    { id: 'third4', since: '2차 · 12-10', name: '3도 시퀀스 (4음: 스케일의 7화음)', offs: [0, 2, 4, 6], w: 5 },
    { id: 'dig1235', since: '3차 · 12-10', name: '1-2-3-5 패턴 (도레미솔 · 레미파라)', offs: [0, 1, 2, 4], w: 12 },
    { id: 'back4', since: '3차 · 12-10', name: '올라갔다 돌아오기 (도레미레 · 레미파미)', offs: [0, 1, 2, 1], w: 10 },
    { id: 'neigh3', since: '3차 · 12-10', name: '이웃음 돌기 (도레도 · 레미레)', offs: [0, 1, 0], w: 8 },
    { id: 'third2d', since: '3차 · 12-10', name: '3도 시퀀스 (위에서: 미도 · 파레)', offs: [2, 0], w: 10 },
    { id: 'fourth2', since: '3차 · 12-10', name: '4도 시퀀스 (도파 · 레솔)', offs: [0, 3], w: 6 },
    { id: 'sixth2', since: '3차 · 12-10', name: '6도 시퀀스 (도라 · 레시)', offs: [0, 5], w: 4 },
  ];
  /* 4차 (12-10 밤, 사용자: "이런 패턴화 습관 경우의 수 싹 찾고"): 이 틀로 적을 수 있는 모양을 다 만든다.
   *  걸러 낸 것: 한 묶음이 5도 안(사다리 네 칸) · 가장 낮은 음이 0(옮긴 것뿐인 중복 없이) · 같은 음을 연달아 치지 않음 · 묶음 안의 뜀은 3음 묶음 4도 · 4음 묶음 3도까지.
   *  2음 묶음 셋 · 3음 묶음 서른 · 4음 묶음 쉰여섯 가운데 이미 있는 것을 뺀 것. 이름은 계이름으로 첫 두 묶음 (도미레 · 레파미).
   *  auto: 처음에는 꺼 둔다 (들어 보고 [쓰기]로 고른다. 사용자가 고른 것만 쓴다). 무게는 낮게 */
  {
    const SOL = ['도', '레', '미', '파', '솔', '라', '시', '도′', '레′', '미′'];
    const have = new Set(HABITS.map((h) => h.offs.join('')));
    const gen = (g, maxLeap) => { const out = []; const rec = (a) => { if (a.length === g) { if (Math.min(...a) === 0) out.push(a.slice()); return; } for (let v = 0; v <= 4; v++) { if (a.length && (v === a[a.length - 1] || Math.abs(v - a[a.length - 1]) > maxLeap)) continue; a.push(v); rec(a); a.pop(); } }; rec([]); return out; };
    [[3, 0], [0, 4], [4, 0]].concat(gen(3, 3), gen(4, 2)).forEach((offs) => {
      if (have.has(offs.join(''))) return;
      have.add(offs.join(''));
      const grp = (k) => offs.map((o) => SOL[o + k]).join('');
      HABITS.push({ id: `p${offs.join('')}`, since: '4차 · 12-10', name: `${grp(0)} · ${grp(1)}`, offs, w: 0.75, auto: true }); // 무게는 83개를 합쳐 60쯤 (한 가족으로 켜고 끈다: MUSEUM의 auto4)
    });
  }
  /* 5차 (12-10 밤): 새 틀 '오르내리기'. 묶음마다 방향을 바꾼다 (zig): 홀수째 묶음은 모양을 거꾸로 친다.
   *  도미솔 · 라파레 · 미솔시 · 도′라파 (스케일의 3화음을 올라갔다 내려왔다) — 사용자: "새 틀을 늘려 보고 싶다는 얘기였긴 했는데" */
  HABITS.push(
    { id: 'zig3rd2', since: '5차 · 12-10', name: '3도 지그재그 (도미 · 파레 · 미솔 · 라파)', offs: [0, 2], zig: true, w: 16 },
    { id: 'zig3rd3', since: '5차 · 12-10', name: '3화음 오르내리기 (도미솔 · 라파레)', offs: [0, 2, 4], zig: true, w: 14 },
    { id: 'zig3rd4', since: '5차 · 12-10', name: '7화음 오르내리기 (도미솔시 · 도′라파레)', offs: [0, 2, 4, 6], zig: true, w: 7 },
    { id: 'zigsc3', since: '5차 · 12-10', name: '스케일 오르내리기 (도레미 · 파미레)', offs: [0, 1, 2], zig: true, w: 12 },
    { id: 'zigsc4', since: '5차 · 12-10', name: '스케일 4음 오르내리기 (도레미파 · 솔파미레)', offs: [0, 1, 2, 3], zig: true, w: 10 },
  );
  HABITS.forEach((h) => { h.g = h.offs.length; });
  // 습관의 n번째 음이 사다리 몇 칸째인가 (첫 묶음의 첫 음 = offs[0]). 묶음마다 한 칸 위에서 다시, zig면 홀수째 묶음은 거꾸로
  const habitStep = (h, n) => { const q = Math.floor(n / h.g); const r = n % h.g; return q + (h.zig && q % 2 ? h.offs[h.g - 1 - r] : h.offs[r]); };
  /* 6차 (12-10 밤): 새 틀 '끝맺음' — 말의 끝 음(코드톤)으로 들어가는 길을 정해 둔 공식.
   *  사용자: "해결 시퀀스를 좀 만들어 놔도 좋겠네? … 사실 진짜 개똥 같은 연주 해 놓고 해결만 잘하면 그게 재즈지 ㅋㅋㅋㅋ"
   *  path(T, up, dn, ct): 끝 음 T 앞에 칠 음들. up(m, k) · dn(m, k) = m에서 스케일 사다리로 k칸 위 · 아래, ct(m, k) = m 위의 k번째 코드톤. 스케일 밖 음은 늘 다음 음으로 반음 풀리게만 쓴다 */
  const ENDINGS = [
    { id: 'end_dn', since: '6차 · 12-10', name: '끝맺음: 위에서 걸어 내려와 앉기 (파미레 → 도)', w: 30, path: (T, up) => [up(T, 3), up(T, 2), up(T, 1)] },
    { id: 'end_up', since: '6차 · 12-10', name: '끝맺음: 아래에서 걸어 올라와 앉기 (솔라시 → 도)', w: 22, path: (T, up, dn) => [dn(T, 3), dn(T, 2), dn(T, 1)] },
    { id: 'end_encl', since: '6차 · 12-10', name: '끝맺음: 감싸고 앉기 (위 음 · 반음 아래 → 도)', w: 26, path: (T, up) => [up(T, 1), T - 1] },
    { id: 'end_encl3', since: '6차 · 12-10', name: '끝맺음: 내려오다 감싸고 앉기 (미레 · 시 → 도)', w: 18, path: (T, up) => [up(T, 2), up(T, 1), T - 1] },
    { id: 'end_chrom', since: '6차 · 12-10', name: '끝맺음: 반음으로 밀어 올려 앉기 (온음 아래 · 반음 아래 → 도)', w: 16, path: (T) => [T - 2, T - 1] },
    { id: 'end_arp', since: '6차 · 12-10', name: '끝맺음: 코드톤으로 떨어져 앉기 (위의 코드톤 둘 → 도)', w: 16, path: (T, up, dn, ct) => { const a = ct(T, 1); return [ct(a, 1), a]; } },
  ];
  /* 9차 (12-10 밤): '곡의 마무리' — 곡의 마지막 코드가 토닉일 때, 그 직전에 치고 들어가 마지막 코드의 첫 박에 키의 1도음으로 앉는다.
   *  사용자: "곡의 맨 마지막에는 끝은 1도음 만들어 놓은 거 있잖아. 곡의 맨 마지막에 쓰면 좋은 습관들도 여러 개 만들어 볼까?"
   *  앱의 [끝은 1도음]과 같은 자리 (곡의 마지막 칸의 코드가 키의 토닉. 되풀이하면 바퀴마다). 1도음을 길게 끌고 바퀴가 끝날 때까지 쉰다: "여기가 끝"이 귀로 들리게.
   *  path는 끝맺음과 같은 꼴 (T = 앉을 1도음) */
  const FINALS = [
    { id: 'fin_dn', since: '9차 · 12-10', name: '마무리: 솔파미레 → 도 (스케일로 내려와 1도음)', w: 26, path: (T, up) => [up(T, 4), up(T, 3), up(T, 2), up(T, 1)] },
    { id: 'fin_up', since: '9차 · 12-10', name: '마무리: 솔라시 → 도 (걸어 올라가 1도음)', w: 22, path: (T, up, dn) => [dn(T, 3), dn(T, 2), dn(T, 1)] },
    { id: 'fin_arp', since: '9차 · 12-10', name: '마무리: 도′솔미 → 도 (코드톤으로 떨어져 1도음)', w: 20, path: (T, up, dn, ct) => { const a = ct(T, 1); const b = ct(a, 1); return [T + 12, b, a]; } },
    { id: 'fin_encl', since: '9차 · 12-10', name: '마무리: 미레 · 시 → 도 (감싸고 1도음)', w: 20, path: (T, up) => [up(T, 2), up(T, 1), T - 1] },
    { id: 'fin_56', since: '9차 · 12-10', name: '마무리: 미솔라 → 도 (펜타로 올라가 1도음)', w: 16, path: (T, up, dn) => [dn(T, 5), dn(T, 3), dn(T, 2)] },
    { id: 'fin_blue', since: '9차 · 12-10', name: '마무리: 미♭미 솔 라 → 도 (블루스 끝)', w: 14, major: true, path: (T) => [T - 9, T - 8, T - 5, T - 3] },
  ];
  // 끝맺음 공식의 음들 (끝 음 T 앞에 칠 것. 음역을 벗어나거나 풀리지 않는 스케일 밖 음이 생기면 null)
  function endingPath(E, T, chord, key) {
    const ladder = [];
    for (let m = LO - 14; m <= HI + 14; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
    const i = ladder.indexOf(T);
    if (i < 0) return null;
    const up = (m, k) => ladder[ladder.indexOf(m) + k];
    const dn = (m, k) => ladder[ladder.indexOf(m) - k];
    const ct = (m, k) => { let x = m; let c = 0; while (c < k && x < HI + 12) { x++; if (roleOf(chord, x)) c++; } return x; };
    const out = E.path(T, up, dn, ct);
    const all = out.concat([T]);
    for (let j = 0; j < out.length; j++) {
      const m = out[j];
      if (m == null || m < LO || m > HI) return null;
      if (kindOf(chord, key, m) === 'out' && Math.abs(all[j + 1] - m) !== 1) return null;
    }
    return out;
  }

  /* 8차 (12-10 밤): 새 틀 '반음 길' — 비밥 어법. 센 음 사이를 반음이 든 길로 채운다 (사용자: "4번 좋고").
   *  fill(S, T, k, chord, key): 끝 음 T에서 거꾸로 짠다. 스케일 밖 음은 늘 바로 다음 음으로 반음 풀린다 (그래서 어디서 써도 틀린 음으로 남지 않는다).
   *  반음 접근(박물관의 'appr')을 꺼 두면 이 틀도 안 쓴다 */
  const ctBelow = (chord, m) => { for (let x = m - 1; x >= LO - 12; x--) if (roleOf(chord, x)) return x; return null; };
  const ctAbove = (chord, m) => { for (let x = m + 1; x <= HI + 12; x++) if (roleOf(chord, x)) return x; return null; };
  const scAbove = (chord, key, m) => { for (let x = m + 1; x <= m + 3; x++) if (kindOf(chord, key, x) !== 'out') return x; return m + 2; };
  const chromOk = (out, S) => out.length && out.every((m) => m != null && m >= LO && m <= HI) && Math.abs(out[0] - S) <= 7;
  const CHROMS = [
    { id: 'chr_appr', since: '8차 · 12-10', g: 3, w: 40, name: '반음 길: 코드톤마다 반음 아래에서 (시도 · 레♯미 · 파♯솔)',
      fill(S, T, k, chord) { // 올라가며: … c−1 c · T−1 → T (내려갈 때는 위의 코드톤부터)
        const up = T >= S;
        const out = [T - 1];
        let c = T;
        while (out.length < k) {
          c = up ? ctBelow(chord, c) : ctAbove(chord, c);
          if (c == null) return null;
          if (c === out[0]) continue; // 그 코드톤이 바로 뒤의 반음 접근음과 같은 음이면(Cmaj7의 시 → 도) 건너뛴다: 같은 음을 두 번 치지 않게
          out.unshift(c);
          if (out.length < k) out.unshift(c - 1);
        }
        return chromOk(out, S) ? out : null;
      } },
    { id: 'chr_encl', since: '8차 · 12-10', g: 4, w: 28, name: '반음 길: 코드톤마다 감싸기 (레시도 · 파레♯미)',
      fill(S, T, k, chord, key) { // … 위 음 · 반음 아래 · 코드톤 · 위 음 · 반음 아래 → T
        const up = T >= S;
        const out = [scAbove(chord, key, T), T - 1];
        let c = T;
        while (out.length < k) {
          c = up ? ctBelow(chord, c) : ctAbove(chord, c);
          if (c == null) return null;
          if (c === out[0] || c === out[1]) continue;
          out.unshift(c);
          if (out.length < k) out.unshift(c - 1);
          if (out.length < k) out.unshift(scAbove(chord, key, c));
        }
        for (let j = 0; j < out.length - 1; j++) if (kindOf(chord, key, out[j]) === 'out' && Math.abs(out[j + 1] - out[j]) !== 1) return null;
        return chromOk(out, S) ? out : null;
      } },
    { id: 'chr_run', since: '8차 · 12-10', g: 2, w: 22, name: '반음 길: 반음계로 밀고 들어가기 (라 라♯ 시 → 도)',
      fill(S, T, k) { // 반음씩 T로 (다섯 음까지)
        if (k > 5) return null;
        const d = T >= S ? -1 : 1;
        const out = [];
        for (let j = k; j >= 1; j--) out.push(T + d * j);
        return chromOk(out, S) ? out : null;
      } },
  ];

  /* 10차~ (12-11 아침): 세컨더리 도미넌트에 반응하기. 차수 하나에 세컨더리 하나씩 (사용자: "세컨더리도미넌트 목록 쭉 뽑아서 차수하나에 세컨더리 하나씩 가보자").
   *  사용자: "메인 메이저 키 멜로디 위주로 가다가 세컨더리 도미넌트에 반응하는 거 … 꼭 3도음 쳐서 세컨더리 티 내는 경우가 있고 그대로 겹치는 메이저 음 쳐서 부드럽게 넘기는 경우가 있는데"
   *  꼬리표는 잴 수 있는 것으로: 메이저 키에서 도미넌트7 코드이고 근음이 키의 deg 반음 위 (II7 = 2). 곡의 이름표를 보지 않는다.
   *  kind 'show' 티 내기(키 밖의 음 = 그 코드의 3도를 짚는다) · 'pass' 넘기기(키에도 코드에도 있는 음만).
   *  notes: [근음에서 반음, 길이(8분음표 수)] … 그 코드의 끝에 맞춰 치고, land: 다음 코드 첫 박에 내릴 음 ('up1' 반음 위 · 'down' 한두 칸 아래의 코드톤 · 'near' 가까운 타겟음) */
  const SD = (deg, since, rows) => rows.map(([id, kind, w, name, notes, land]) => ({ id, deg, kind, since, w, name, notes, land }));
  const SECDOMS = [].concat(
    // 10차 II7 (C 키의 D7 → G7. 키 밖의 음: 3도 파♯)
    SD(2, '10차 · 12-11', [
      ['sd2_show_hold', 'show', 24, 'II7 티 내기: 3도를 끌다가 반음 위로 (파♯~ → 솔)', [[4, 4]], 'up1'],
      ['sd2_show_753', 'show', 22, 'II7 티 내기: 7-5-3 내려와 반음 위로 (도 라 파♯ → 솔)', [[10, 1], [7, 1], [4, 2]], 'up1'],
      ['sd2_show_3579', 'show', 18, 'II7 티 내기: 3-5-7-9 올라가기 (파♯ 라 도 미)', [[4, 1], [7, 1], [10, 1], [14, 1]], 'down'],
      ['sd2_show_1235', 'show', 16, 'II7 티 내기: 1-2-3-5 (레 미 파♯ 라)', [[0, 1], [2, 1], [4, 1], [7, 1]], 'near'],
      ['sd2_pass_hold', 'pass', 24, 'II7 넘기기: 7도를 끌다가 한 칸 아래로 (도~ → 시)', [[10, 4]], 'down'],
      ['sd2_pass_571', 'pass', 20, 'II7 넘기기: 겹치는 음만 (라 도 레)', [[7, 1], [10, 1], [12, 2]], 'near'],
      ['sd2_pass_penta', 'pass', 18, 'II7 넘기기: 키의 펜타로 (미 레 도 라)', [[14, 1], [12, 1], [10, 1], [7, 2]], 'near'],
    ]),
    // 11차 VI7 (A7 → Dm7. 키 밖의 음: 3도 도♯. 마이너로 풀리니 ♭9(시♭)가 어울린다)
    SD(9, '11차 · 12-11', [
      ['sd6_show_hold', 'show', 24, 'VI7 티 내기: 3도를 끌다가 반음 위로 (도♯~ → 레)', [[4, 4]], 'up1'],
      ['sd6_show_753', 'show', 22, 'VI7 티 내기: 7-5-3 내려와 반음 위로 (솔 미 도♯ → 레)', [[10, 1], [7, 1], [4, 2]], 'up1'],
      ['sd6_show_357b9', 'show', 20, 'VI7 티 내기: 3-5-7-♭9 올라가 반음 아래로 (도♯ 미 솔 시♭ → 라)', [[4, 1], [7, 1], [10, 1], [13, 1]], 'down'],
      ['sd6_show_1235', 'show', 14, 'VI7 티 내기: 1-2-3-5 (라 시 도♯ 미)', [[0, 1], [2, 1], [4, 1], [7, 1]], 'near'],
      ['sd6_pass_hold', 'pass', 24, 'VI7 넘기기: 7도를 끌다가 한 칸 아래로 (솔~ → 파)', [[10, 4]], 'down'],
      ['sd6_pass_571', 'pass', 20, 'VI7 넘기기: 겹치는 음만 (미 솔 라)', [[7, 1], [10, 1], [12, 2]], 'near'],
      ['sd6_pass_penta', 'pass', 18, 'VI7 넘기기: 키의 음으로 내려오기 (시 라 솔 미)', [[14, 1], [12, 1], [10, 1], [7, 2]], 'near'],
    ]),
    // 12차 III7 (E7 → Am7. 키 밖의 음: 3도 솔♯. 9도는 키 밖(파♯)이라 ♭9(파)를 쓴다)
    SD(4, '12차 · 12-11', [
      ['sd3_show_hold', 'show', 24, 'III7 티 내기: 3도를 끌다가 반음 위로 (솔♯~ → 라)', [[4, 4]], 'up1'],
      ['sd3_show_753', 'show', 22, 'III7 티 내기: 7-5-3 내려와 반음 위로 (레 시 솔♯ → 라)', [[10, 1], [7, 1], [4, 2]], 'up1'],
      ['sd3_show_357b9', 'show', 20, 'III7 티 내기: 3-5-7-♭9 올라가 반음 아래로 (솔♯ 시 레 파 → 미)', [[4, 1], [7, 1], [10, 1], [13, 1]], 'down'],
      ['sd3_show_1b235', 'show', 14, 'III7 티 내기: 1-♭2-3-5 (미 파 솔♯ 시)', [[0, 1], [1, 1], [4, 1], [7, 1]], 'near'],
      ['sd3_pass_hold', 'pass', 24, 'III7 넘기기: 7도를 끌다가 한 칸 아래로 (레~ → 도)', [[10, 4]], 'down'],
      ['sd3_pass_571', 'pass', 20, 'III7 넘기기: 겹치는 음만 (시 레 미)', [[7, 1], [10, 1], [12, 2]], 'near'],
      ['sd3_pass_scale', 'pass', 18, 'III7 넘기기: 키의 음으로 내려오기 (미 레 도 시)', [[12, 1], [10, 1], [8, 1], [7, 2]], 'near'],
    ]),
    // 13차 I7 (C7 → Fmaj7. 키 밖의 음: 7도 시♭. 3도는 키 안이라, 여기서는 7도를 짚는 것이 티 내기)
    SD(0, '13차 · 12-11', [
      ['sd1_show_hold', 'show', 24, 'I7 티 내기: 7도를 끌다가 반음 아래로 (시♭~ → 라)', [[10, 4]], 'down'],
      ['sd1_show_1357', 'show', 22, 'I7 티 내기: 1-3-5-7 올라가 반음 아래로 (도 미 솔 시♭ → 라)', [[0, 1], [4, 1], [7, 1], [10, 1]], 'down'],
      ['sd1_show_987', 'show', 18, 'I7 티 내기: 9-8-7 내려와 반음 아래로 (레 도 시♭ → 라)', [[14, 1], [12, 1], [10, 2]], 'down'],
      ['sd1_show_57', 'show', 16, 'I7 티 내기: 5도에서 7도로 (솔 시♭ → 라)', [[7, 2], [10, 2]], 'down'],
      ['sd1_pass_hold', 'pass', 24, 'I7 넘기기: 3도를 끌다가 반음 위로 (미~ → 파)', [[4, 4]], 'up1'],
      ['sd1_pass_135', 'pass', 20, 'I7 넘기기: 겹치는 음만 (도 미 솔)', [[0, 1], [4, 1], [7, 2]], 'near'],
      ['sd1_pass_penta', 'pass', 18, 'I7 넘기기: 키의 펜타로 (라 솔 미 레)', [[9, 1], [7, 1], [4, 1], [2, 1]], 'near'],
    ]),
    // 14차 VII7 (B7 → Em7. 키 밖의 음: 3도 레♯ · 5도 파♯. 겹치는 음은 근음(시)과 7도(라)뿐)
    SD(11, '14차 · 12-11', [
      ['sd7_show_hold', 'show', 24, 'VII7 티 내기: 3도를 끌다가 반음 위로 (레♯~ → 미)', [[4, 4]], 'up1'],
      ['sd7_show_753', 'show', 22, 'VII7 티 내기: 7-5-3 내려와 반음 위로 (라 파♯ 레♯ → 미)', [[10, 1], [7, 1], [4, 2]], 'up1'],
      ['sd7_show_357b9', 'show', 20, 'VII7 티 내기: 3-5-7-♭9 올라가 반음 아래로 (레♯ 파♯ 라 도 → 시)', [[4, 1], [7, 1], [10, 1], [13, 1]], 'down'],
      ['sd7_pass_hold', 'pass', 24, 'VII7 넘기기: 7도를 끌다가 한 칸 아래로 (라~ → 솔)', [[10, 4]], 'down'],
      ['sd7_pass_717', 'pass', 20, 'VII7 넘기기: 겹치는 음만 (라 시 라)', [[10, 1], [12, 1], [10, 2]], 'down'],
      ['sd7_pass_b917', 'pass', 18, 'VII7 넘기기: 키의 음으로 내려오기 (도 시 라 → 솔)', [[13, 1], [12, 1], [10, 2]], 'down'],
    ]),
  );
  const SEC_NAMES = { 2: 'II7이 나올 때 (도미넌트7 · 근음이 키의 2도)', 9: 'VI7이 나올 때 (도미넌트7 · 근음이 키의 6도)', 4: 'III7이 나올 때 (도미넌트7 · 근음이 키의 3도)', 0: 'I7이 나올 때 (도미넌트7 · 근음이 키의 1도)', 11: 'VII7이 나올 때 (도미넌트7 · 근음이 키의 7도)' };
  const SEC_TO = { 2: ['7', [0, 4, 7, 10]], 9: ['m7', [0, 3, 7, 10]], 4: ['m7', [0, 3, 7, 10]], 0: ['maj7', [0, 4, 7, 11]], 11: ['m7', [0, 3, 7, 10]] }; // 풀리는 코드 (근음은 5도 아래 = 4도 위): 종류 · 코드톤
  // 박물관에서 들려줄 때 깔 코드 이름: 그 키의 세컨더리 도미넌트 → 그것이 풀리는 코드 (II7 → V7)
  const SEC_NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  // 박물관에서 15 · 16 · 17차를 들려줄 때 깔 코드들: [[코드 이름, 그 코드가 시작하는 음 번호], …] (C 키: Cm · CmMaj7 · Cm7 · Cm6 / Fm → C / Em7 A7 → Dm7)
  const demoPads = (id, key) => {
    const n = (d) => SEC_NM[mod(key.pc + d, 12)];
    if (id === 'cl_hold') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 1], [`${n(0)}m7`, 2], [`${n(0)}m6`, 3], [`${n(7)}7`, 4]];
    if (id === 'cl_pattern') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 4], [`${n(0)}m7`, 8], [`${n(0)}m6`, 12], [`${n(7)}7`, 16]];
    if (id === 'cl_dots') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 2], [`${n(0)}m7`, 4], [`${n(0)}m6`, 6], [`${n(7)}7`, 8]];
    if (BORROWS.some((x) => x.id === id)) return [[`${n(5)}m`, 0], [`${n(0)}`, ({ bw_show_hold: 1, bw_show_arp: 3, bw_pass_hold: 1, bw_pass_two: 3 })[id]]]; // iv → I (C 키: Fm → C)
    const r = REL2S.find((x) => x.id === id);
    if (r) return [[`${n(4)}m7`, 0], [`${n(9)}7`, r.notes.findIndex((x) => x[0] === 1)], [`${n(2)}m7`, r.notes.length]];
    return null;
  };
  // 그 예시의 음 길이 (8분음표 수. 끝 음은 빼고)
  const demoLens = (id) => { const r = REL2S.find((x) => x.id === id); return r ? r.notes.map((x) => x[2]) : ({ cl_hold: [4, 4, 4, 4], cl_pattern: Array(16).fill(2), cl_dots: Array(8).fill(2), bw_show_hold: [4], bw_show_arp: [1, 1, 2], bw_pass_hold: [4], bw_pass_two: [1, 1, 2] })[id] || null; };
  const demoChords = (id, key) => { const h = SECDOMS.find((x) => x.id === id); return h ? [`${SEC_NM[mod(key.pc + h.deg, 12)]}7`, `${SEC_NM[mod(key.pc + h.deg + 5, 12)]}${SEC_TO[h.deg][0]}`] : null; };
  const REL2 = new Set(['m7', 'm7b5', 'm', 'm6', 'm9']); // 릴레이티드 투가 될 수 있는 코드
  const isSecDom = (chord, key, deg) => key.mode === 'major' && DOM.has(chord.quality) && mod(chord.rootPc - key.pc, 12) === deg;

  /* 15 · 16 · 17차 (12-11 아침, 사용자: "사실 이건 차수 반복하면서 다 하면 되는 거 아닌가?!"). 꼬리표는 다 잴 수 있는 것으로.
   *  15차 라인 클리셰: 근음은 그대로인데 코드의 음 하나가 반음씩 움직이는 자리 (Cm · CmMaj7 · Cm7 · Cm6 = 도 → 시 → 시♭ → 라). 그 움직이는 줄을 따라간다.
   *  16차 빌려 온 코드: 키 밖의 음이 든 코드인데 세컨더리 도미넌트가 아닌 것 (Fm · B♭7 · A♭maj7 · E♭maj7 · D♭maj7 …). 코드마다 따로 적지 않고, 그 코드의 '키 밖의 음'을 재서 티 내기 · 넘기기.
   *  17차 릴레이티드 투: 세컨더리 도미넌트 앞에 5도 위의 마이너7이 한 마디씩 붙은 자리. 투에서 시작해 도미넌트의 3도를 거쳐 푸는 한 덩이 */
  const CLICHES = [
    { id: 'cl_hold', since: '15차 · 12-11', w: 30, name: '라인 클리셰: 움직이는 음을 길게 짚어 따라가기 (도~ 시~ 시♭~ 라~)' },
    { id: 'cl_pattern', since: '15차 · 12-11', w: 30, name: '라인 클리셰: 같은 무늬에 움직이는 음만 바꾸기 (미♭ 솔 도 솔 · 미♭ 솔 시 솔)' },
    { id: 'cl_dots', since: '15차 · 12-11', w: 20, name: '라인 클리셰: 움직이는 음을 찍고 5도로 (도 솔 · 시 솔 · 시♭ 솔)' },
  ];
  const BORROWS = [
    { id: 'bw_show_hold', kind: 'show', since: '16차 · 12-11', w: 26, name: '빌려 온 코드 티 내기: 키 밖의 음을 끌다가 반음으로 풀기 (Fm의 라♭~ → 솔)' },
    { id: 'bw_show_arp', kind: 'show', since: '16차 · 12-11', w: 22, name: '빌려 온 코드 티 내기: 코드톤으로 내려와 키 밖의 음에 (도 라♭ … → 솔)' },
    { id: 'bw_pass_hold', kind: 'pass', since: '16차 · 12-11', w: 24, name: '빌려 온 코드 넘기기: 키에도 있는 코드톤을 끌기 (Fm의 도~)' },
    { id: 'bw_pass_two', kind: 'pass', since: '16차 · 12-11', w: 20, name: '빌려 온 코드 넘기기: 키에도 있는 코드톤만 오가기 (Fm의 파 도 파)' },
  ];
  // 투 · 도미넌트에서 칠 음: [어느 코드(0 투 · 1 도미넌트), 그 코드의 근음에서 반음, 길이(8분음표 수)]. 투의 음은 투의 끝에, 도미넌트의 음은 도미넌트 한 마디를 꽉 채운다
  const REL2S = [
    { id: 'r2_arp', since: '17차 · 12-11', w: 26, land: 'up1', name: '투 파이브: 투의 1-♭3-5-♭7을 올라가 도미넌트의 3도로, 내려와 풀기 (미 솔 시 레 → 도♯~ 미 솔 시♭ 솔 미 도♯ → 레)',
      notes: [[0, 0, 1], [0, 3, 1], [0, 7, 1], [0, 10, 1], [1, 4, 2], [1, 7, 1], [1, 10, 1], [1, 13, 1], [1, 10, 1], [1, 7, 1], [1, 4, 1]] },
    { id: 'r2_guide', since: '17차 · 12-11', w: 24, land: 'down', name: '투 파이브: 가이드톤 줄 (투의 ♭7~ → 도미넌트의 3도~ → 7도~ → 다음 코드의 3도)',
      notes: [[0, 10, 4], [1, 4, 4], [1, 10, 4]] },
    { id: 'r2_down', since: '17차 · 12-11', w: 20, land: 'down', name: '투 파이브: 투의 ♭7-5-♭3-1을 내려와 도미넌트의 3도 · ♭9 · 근음 · 7도로',
      notes: [[0, 10, 1], [0, 7, 1], [0, 3, 1], [0, 0, 1], [1, 4, 2], [1, 1, 2], [1, 0, 2], [1, 10, 2]] },
  ];
  // 라인 클리셰의 '움직이는 음': 코드의 종류 → 근음에서 반음 (3화음은 앞뒤를 보고 정한다)
  const CLICHE_TONE = { mMaj7: 11, m7: 10, m6: 9, aug: 8, 6: 9, 7: 10, maj7: 11 };

  /* 7차 (12-10 밤): 새 틀 '코드 셀' — 코드가 바뀔 때마다 그 코드의 도수로 네 음을 친다 (두 박짜리 코드에 8분음표 넷).
   *  사용자: "7, 8마디 보면 코드 4개가 연달아 나오는데 보통 이때는 확~~ 우다다다 조져 주는 그런 맛이 있는데 얘는 거기에서 연주를 아끼는 편이네"
   *  → "새 축보다는 습관의 꼬리표가 아닐까? 턴어라운드에서 자주 쓰이는 꼬리표" · "어플에서는 세상의 기상천외한 곡들을 대응할 수 없잖아"
   *  꼬리표(where)는 곡을 분석해서가 아니라 잴 수 있는 것으로 적는다: 'short' = 코드가 두 박 안에 바뀌는 자리 (이름이 턴어라운드든 아니든).
   *  degs: 그 코드의 근음에서 센 스케일 사다리 칸 (0 = 근음 · 2 = 3도 · 4 = 5도 · 6 = 7도 · 7 = 옥타브 · 8 = 9도) */
  const CELLS = [
    { id: 'cell1235', since: '7차 · 12-10', name: '코드 셀 1-2-3-5 (코드마다 근음 · 2도 · 3도 · 5도)', degs: [0, 1, 2, 4], w: 30, where: 'short' },
    { id: 'cell1357', since: '7차 · 12-10', name: '코드 셀 1-3-5-7 (코드마다 코드톤 올라가기)', degs: [0, 2, 4, 6], w: 24, where: 'short' },
    { id: 'cell3579', since: '7차 · 12-10', name: '코드 셀 3-5-7-9 (코드마다 3도에서 올라가기)', degs: [2, 4, 6, 8], w: 16, where: 'short' },
    { id: 'cell8753', since: '7차 · 12-10', name: '코드 셀 8-7-5-3 (코드마다 위에서 내려오기)', degs: [7, 6, 4, 2], w: 20, where: 'short' },
    { id: 'cell5321', since: '7차 · 12-10', name: '코드 셀 5-3-2-1 (코드마다 내려와 근음에)', degs: [4, 2, 1, 0], w: 14, where: 'short' },
    { id: 'cell3215', since: '7차 · 12-10', name: '코드 셀 3-2-1-5 (코드마다 3도에서 돌아 5도로)', degs: [2, 1, 0, 4], w: 10, where: 'short' },
  ];
  const WHERE = { cliche: '근음은 그대로인데 코드의 음 하나가 반음씩 움직일 때', borrow: '키 밖의 음이 든 코드가 나올 때 (세컨더리 도미넌트가 아닌 것)', rel2: '세컨더리 도미넌트 앞에 5도 위의 마이너7이 한 마디씩 붙어 있을 때', short: '코드가 두 박 안에 바뀔 때', end: '말의 끝에서 · 한 바퀴의 마지막 두 마디에서는 꼭', fin: '곡의 마지막 코드가 토닉일 때 ([끝은 1도음]과 같은 자리)' };
  // 그 코드에서 셀의 음들: near에 가장 가까운 옥타브로 (음역 안에서). 근음에서 올라가는 스케일 사다리를 밟는다
  function cellNotes(C, chord, key, near) {
    let best = null;
    for (let R = 36 + mod(chord.rootPc, 12); R <= HI; R += 12) {
      const ladder = [];
      for (let m = R; m <= R + 26; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
      const ms = C.degs.map((d) => ladder[d]);
      if (ms.some((m) => m == null || m < LO || m > HI)) continue;
      const cost = Math.abs(ms[0] - near);
      if (!best || cost < best.cost) best = { ms, cost };
    }
    return best ? best.ms : null;
  }

  /* 습관 박물관 (12-10 밤, 사용자: "습관 박물관이 필요할 것 같은데. 그냥 톡 누르면 어떤 느낌인지 알려 주는 … 내가 원하는 습관들을 하나씩 더 늘려 나가고 싶기도 하고")
   *  MUSEUM: 머신이 가진 습관 목록 [{ id, name, shape(글로 적은 모양), seq(시퀀스 습관: 켜고 끌 수 있다) }]. demo(id, chord, key) → 그 코드에서의 예시 음 [midi …] (8분음표로 들려준다).
   *  시퀀스가 아닌 습관(아르페지오 · 감싸기 · 반음 접근 · 블루노트)은 머신 안에서는 값(COST · 말투)으로 녹아 있다: 여기서는 그 습관의 전형을 들려준다 */
  //  since: 언제 넣었나 (몇 차 · 날짜. 사용자: "추가한 날짜(?) 차수(?) 적어 줘. 큰 의미는 없고 … 그냥 새로 쌓이는 게 뭔지 보게"). 새 습관을 넣을 때 차수를 하나 올린다
  const MUSEUM = [{ id: 'free', name: '그냥 잇기 (가까운 음으로 자연스럽게)' }, { id: 'arp', name: '아르페지오 (코드톤 건너뛰기)' }, { id: 'encl', name: '감싸기 (위 · 아래에서 번갈아 들어가기)' }, { id: 'appr', name: '반음 접근 (반음 아래에서 코드톤으로)' }, { id: 'blue', name: '블루노트 (♭3 → 3 · ♭5)' }]
    .map((h) => Object.assign(h, { since: '처음부터' }))
    .concat(HABITS.filter((h) => !h.auto).map((h) => ({ id: h.id, name: h.name, since: h.since, seq: true, n: h.g })),
      // 4차의 83개는 한 줄로 (사용자: "맘에 드는 거 건질 수 없어 ㅋㅋ 이미 너무 불어나서"): 켜 두면 머신이 그 자리에 맞는 변형을 그때그때 고른다. 처음에는 꺼 둔다
      ENDINGS.map((h) => ({ id: h.id, name: h.name, since: h.since, end: true, where: WHERE.end })),
      CELLS.map((h) => ({ id: h.id, name: h.name, since: h.since, cell: true, where: WHERE[h.where] })),
      CHROMS.map((h) => ({ id: h.id, name: h.name, since: h.since, chrom: true })),
      FINALS.map((h) => ({ id: h.id, name: h.name, since: h.since, fin: true, where: WHERE.fin })),
      CLICHES.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'cliche', where: WHERE.cliche })),
      BORROWS.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'borrow', where: WHERE.borrow })),
      REL2S.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'rel2', where: WHERE.rel2 })),
      SECDOMS.map((h) => ({ id: h.id, name: h.name, since: h.since, sec: true, deg: h.deg, where: SEC_NAMES[h.deg] })), // sec는 참 · 거짓 (I7의 도수가 0이라 도수를 그대로 쓰면 거짓이 된다)
      [{ id: 'auto4', name: `시퀀스 변형 ${HABITS.filter((h) => h.auto).length}가지 (그때그때 섞어서)`, since: '4차 · 12-10', seq: true, auto: true, family: HABITS.filter((h) => h.auto).map((h) => h.id) }])
    .sort((a, b) => (parseInt(a.since, 10) || 0) - (parseInt(b.since, 10) || 0));
  function demo(id, chord, key) {
    let root = 48 + mod(chord.rootPc, 12);
    while (root < LO) root += 12;
    if (root > 64) root -= 12;
    const ladder = [];
    for (let m = root - 14; m <= HI + 12; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
    const tones = chord.tones.map((t) => root + mod(t.pc - chord.rootPc, 12)).sort((a, b) => a - b);
    const above = (m) => ladder.find((x) => x > m) || m + 2;
    const kr = 60 + mod(key.pc, 12) - (mod(key.pc, 12) > 6 ? 12 : 0); // 키의 으뜸음 (가운데 도 둘레)
    if (id === 'cl_hold') return [kr + 12, kr + 11, kr + 10, kr + 9, kr + 7];
    if (id === 'cl_pattern') return [3, 7, 12, 7, 3, 7, 11, 7, 3, 7, 10, 7, 3, 7, 9, 7, 7].map((x) => kr + x);
    if (id === 'cl_dots') return [12, 7, 11, 7, 10, 7, 9, 7, 7].map((x) => kr + x);
    if (id === 'bw_show_hold') return [kr + 8, kr + 7];           // iv(Fm)의 라♭ → I의 솔
    if (id === 'bw_show_arp') return [kr + 17, kr + 12, kr + 8, kr + 7];
    if (id === 'bw_pass_hold') return [kr + 12, kr + 12];
    if (id === 'bw_pass_two') return [kr + 5, kr + 12, kr + 5, kr + 4];
    const R2 = REL2S.find((x) => x.id === id);
    if (R2) { // iii–VI7 → ii (C 키: Em7 A7 → Dm7)
      const roots = [kr + 4, kr + 9];
      let prev = kr + 4;
      const ms = R2.notes.map(([c, semi]) => { let m = roots[c] + semi; while (m - prev > 6) m -= 12; while (prev - m > 6) m += 12; prev = m; return m; });
      const up = Math.min(...ms) < 55 ? 12 : 0; // 내려가는 줄이 너무 낮아지면 옥타브 위에서
      const z = ms[ms.length - 1] + up;
      return ms.map((m) => m + up).concat([R2.land === 'up1' ? z + 1 : z - 2]);
    }
    const SD = SECDOMS.find((x) => x.id === id);
    if (SD) { // 세컨더리: 키에서 센다 (지금 코드와 상관없이 그 키의 II7 → V7. 앱이 demoChords로 반주를 깐다)
      let R = 48 + mod(key.pc + SD.deg, 12);
      while (R + SD.notes[0][0] < 60) R += 12;
      const ms = SD.notes.map((x) => R + x[0]);
      const z = ms[ms.length - 1];
      const tr = mod(key.pc + SD.deg + 5, 12); // 풀리는 코드의 코드톤 가운데서 내릴 음
      const isCt = (m) => SEC_TO[SD.deg][1].includes(mod(m - tr, 12));
      const land = SD.land === 'up1' ? z + 1 : SD.land === 'down' ? ([z - 1, z - 2].find(isCt) || z - 1) : ([z - 1, z + 1, z - 2, z + 2, z - 3, z + 3].find(isCt) || z - 2);
      return ms.concat([land]);
    }
    const CH = CHROMS.find((x) => x.id === id);
    if (CH) { // 반음 길: 근음에서 위의 코드톤으로
      const T = CH.id === 'chr_appr' ? tones[0] + 12 : tones[2];
      const k = CH.id === 'chr_run' ? Math.min(5, Math.max(2, T - tones[0] - 1)) : CH.id === 'chr_encl' ? 5 : 7;
      return [tones[0]].concat(CH.fill(tones[0], T, k, chord, key) || [], [T]);
    }
    const CL = CELLS.find((x) => x.id === id);
    if (CL) { const ms = cellNotes(CL, chord, key, root) || []; return ms.concat(ms.length ? [ms[0] > ms[3] ? tones[0] : tones[0] + 12] : []); } // 셀 하나를 치고 근음에
    const E = ENDINGS.find((x) => x.id === id) || FINALS.find((x) => x.id === id);
    if (E) { // 끝맺음: 코드톤 둘을 치다가 공식으로 근음에 앉는다
      const T = [tones[0] + 12, tones[0]].find((m) => endingPath(E, m, chord, key)) || tones[0] + 12; // 음역 안에서 공식이 들어가는 옥타브로
      const upL = (m, k) => { let x = m; for (let i = 0; i < k; i++) x = scAbove(chord, key, x); return x; };
      const raw = E.path(T, upL, (m, k) => m - 2 * k, (m, k) => m + 4 * k); // 이 코드에서는 안 맞는 공식(장3도가 있어야 하는 블루스 끝 등)도 어떤 모양인지는 들려준다
      return [tones[1], tones[2]].concat(endingPath(E, T, chord, key) || raw.filter((m) => Number.isInteger(m)), [T]);
    }
    const fam = MUSEUM.find((x) => x.id === id && x.family);
    const h = HABITS.find((x) => x.id === (fam ? fam.family[0] : id)); // 가족(4차의 변형들)은 그 가운데 첫 번째로
    if (h) { // 시퀀스: 근음에서 세 묶음 올라가서 다음 묶음의 첫 음에 닿는다
      const i0 = Math.max(0, ladder.indexOf(root));
      const out = [];
      for (let n = 0; n <= Math.max(8, Math.min((h.zig ? 4 : 3) * h.g, 16)); n++) { const m = ladder[i0 + habitStep(h, n)]; if (m == null || m > HI + 5) break; out.push(m); }
      return out;
    }
    if (id === 'free') { const i3 = ladder.indexOf(tones[1]); return [0, 1, 2, 3, 2, 1, 0, -1, -2].map((d) => ladder[i3 + d]).filter((m) => m != null); }
    if (id === 'arp') return tones.concat([tones[0] + 12], tones.slice(1).reverse(), [tones[0]]);
    if (id === 'encl') return [].concat(...tones.slice(1, 3).map((t) => [above(t), t - 1, t]), [above(tones[0] + 12), tones[0] + 11, tones[0] + 12]);
    if (id === 'appr') return [].concat(...tones.slice(1).map((t) => [t - 1, t]), [tones[0] + 11, tones[0] + 12]);
    if (id === 'blue') return tones.includes(root + 3) ? [root, root + 3, root + 5, root + 6, root + 7, root + 6, root + 5, root + 3, root] // 마이너 코드: ♭5를 지나간다
      : [root, root + 3, root + 4, root + 7, root + 6, root + 5, root + 3, root];
    return [];
  }
  function seqFill(S, T, k, chord, key, hb, rng) { // hb: 습관(HABITS의 하나) 또는 묶음의 음 수(스케일 걸음)
    const H = typeof hb === 'number' ? { offs: Array.from({ length: hb }, (_, i) => i), g: hb } : hb;
    const g = H.g;
    const ladder = [];
    for (let m = LO - 14; m <= HI + 14; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
    const iT = ladder.indexOf(T);
    if (iT < 0) return null;
    const f = (n) => habitStep(H, n); // 묶음 안의 모양, 묶음마다 한 칸 위에서 다시
    const p = (g - ((k + 1) % g)) % g + (H.zig ? 2 * g : 0); // T가 묶음의 첫 음이 되는 자리 맞춤 (오르내리기는 짝수째 묶음에서 끝나게: 앞으로 두 묶음 밀어도 모양은 같다)
    const first = T === S ? (rng() < 0.5 ? 1 : -1) : Math.sign(T - S);
    for (const dir of [first, -first]) {
      const out = [];
      for (let j = 1; j <= k; j++) out.push(ladder[iT + dir * (f(j + p) - f(k + 1 + p))]);
      if (out.some((m) => m == null || m < LO || m > HI) || Math.abs(out[0] - S) > 7) continue;
      return out;
    }
    return null;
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
    return ev.map((e) => ({ tick: e.tick, len: e.len, dt: e.dt, midi: e.midi, strong: true, kind: kindOf(e.chord, e.key, e.midi), chord: e.chord.symbol, straight: false, ch: e.chord, key: e.key }));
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
      x.art = gap > 0 && x.len <= TPB ? 0.7 + 0.2 * KNOB.ring : 0.95; // 쉼 앞의 짧은 음은 조금 짧게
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

  // ---------- 말투 (12-10 오후) ----------
  /* 사용자: "스타일이 곡에 무조건 따라가는 게 아니고 어느 정도 생각하고 반영되었으면 하는 거야. 뭐 우연을 가장해도 괜찮아.
   *  코드가 재지해도 멜로디 위주로 갈 수도 있고, 지금처럼 약간 비밥처럼 조질 수도 있고, 방법이 다양하잖아. 심지어 2음 화음을 쓰거나 밴딩 슬라이드 해머링 이런 게 들어갈 수도 있고"
   *  곡을 보고(코드 · 반주 느낌 · 빠르기) 말투마다 무게를 매겨 그 무게로 뽑는다 (그래서 재즈 곡에서도 가끔 노래하듯 간다). 한 번 뽑은 말투는 한 바퀴(짧은 곡은 8마디쯤) 지킨다.
   *  말투가 바꾸는 것: 손잡이(KN) · 음 고르기의 기운(arp 건너뛰기 · bop 반음) · 블루노트 · 주법의 비율.
   *  **모두 귀로 맞추지 않은 처음 값이다.** 12-10에 사용자와 정했다: 지금 만들어 두고, 나중에 Fable로 1대1로 들어 보며 고친다 (docs/jam.md '말투') */
  const STYLES = {
    // 비밥으로 몰아치기: 빽빽하게, 느린 곡에서는 16분으로 달리고, 반음 접근 · 감싸기를 많이, 숨은 짧게
    bebop: { name: '비밥', knob: { thin: 0.08, double: 0.75, orn: 0.9, again: 0.25, seq: 0.1, riff: 0.01, melody: 0.02, gap: 0.75, arp: 0.5 }, arp: [0.2, 1], bop: [0.5, 1], blue: 0, tech: { dyad: 0, bend: 0, slide: 0.02, legato: 0.05 } },
    // 노래하듯 (멜로디 위주): 성기게 길게 끌고, 반음은 적게, 앞 말을 받아 다듬고, 숨은 길게. 가끔 겹음 · 슬라이드
    melody: { name: '노래하듯', knob: { thin: 0.5, double: 0.1, orn: 0.35, again: 0.55, seq: 0.2, riff: 0.03, melody: 0.6, gap: 1.5 }, arp: [0.2, 0.8], bop: [0, 0.35], blue: 0, tech: { dyad: 0.12, bend: 0.02, slide: 0.1, legato: 0.04 } },
    // 블루지: 블루노트(♭3 → 3 · ♭5), 리프와 되풀이(말하기 · 되풀이 · 대답), 벤딩 · 슬라이드
    blues: { name: '블루지', knob: { thin: 0.3, double: 0.25, orn: 0.8, again: 0.55, seq: 0.15, riff: 0.22, melody: 0.12, gap: 1.1, guide: 0.5, arp: 0.3 }, arp: [0.3, 1], bop: [0, 0.5], blue: 0.45, tech: { dyad: 0.1, bend: 0.16, slide: 0.08, legato: 0.06 } },
  };
  const STYLE_KEEP = 0.4; // 한 바퀴가 끝날 때 같은 말투를 이어 갈 비율. 나머지는 무게대로 다시 뽑는다 (다시 뽑아도 같을 수 있다)
  const DOM = new Set(['7', '7sus4', '7b5', '7#5', '7alt']);
  const JAZZ = new Set(['m7', 'maj7', 'm7b5', 'dim7', '6', 'm6', 'mMaj7', 'maj7#5']);
  /* 곡 보기: beat0부터 beats박 동안의 코드 · 반주 느낌 · 빠르기 → { dom 도미넌트 박 비율 · bluesI 키의 I7 · IV7 박 비율 · jazz m7 · maj7 · m7♭5 … 박 비율 · moves 마디마다 코드가 바뀌는 수 · straight · bpm } */
  function songFeel(at, beat0, beats, swing, bpm) {
    let dom = 0;
    let bluesI = 0;
    let jazz = 0;
    let moves = 0;
    let prev = null;
    for (let b = beat0; b < beat0 + beats; b++) {
      const c = at(b);
      const q = c.chord.quality;
      if (DOM.has(q)) { dom++; const r = mod(c.chord.rootPc - c.key.pc, 12); if (r === 0 || r === 5) bluesI++; }
      if (JAZZ.has(q)) jazz++;
      if (prev != null && c.chord.symbol !== prev) moves++;
      prev = c.chord.symbol;
    }
    return { dom: dom / beats, bluesI: bluesI / beats, jazz: jazz / beats, moves: moves / (beats / 4), straight: swing < 0.53, bpm };
  }
  // 말투마다 무게 (처음 값): 재즈 코드 · 잦은 코드 바뀜 → 비밥, 스트레이트 반주 · 느린 곡 · 느린 코드 → 노래하듯, I7 · IV7(블루스 진행) · 도미넌트 → 블루지
  function styleWeights(fe) {
    const w = {
      bebop: 1 + 1.2 * fe.jazz + 0.4 * Math.min(2, fe.moves),
      melody: 0.9 + (fe.straight ? 1 : 0) + (fe.bpm < 90 ? 0.4 : 0) + (fe.moves < 0.6 ? 0.3 : 0),
      blues: 0.35 + 2.4 * fe.bluesI + 0.4 * fe.dom,
    };
    if (fe.straight) { w.bebop *= 0.6; w.blues *= 0.7; }
    if (fe.bpm > 200) w.melody *= 0.7;
    return w;
  }
  // 왜 그 말투인가 (머릿속 글에 쓴다). 무게가 낮은데 뽑혔으면 '그냥 한번' (우연을 가장한 것)
  function whyStyle(s, fe, p) {
    if (p < 0.22) return '그냥 한번';
    if (s === 'blues') return fe.bluesI >= 0.25 ? 'I7 · IV7이 많아서' : fe.dom >= 0.4 ? '도미넌트 코드가 많아서' : '블루스 느낌으로';
    if (s === 'melody') return fe.straight ? '스트레이트 반주라서' : fe.bpm < 90 ? '느린 곡이라서' : fe.moves < 0.6 ? '코드가 천천히 바뀌어서' : '노래하듯 가 보려고';
    return fe.jazz >= 0.4 ? '재즈 코드가 많아서' : fe.moves >= 1 ? '코드가 자주 바뀌어서' : '몰아쳐 보려고';
  }
  /* 블루노트 (블루지 말투): 약한 음 하나를 블루노트로 바꿔 다음 음으로 반음 풀리게 한다 (rate: 그럴 수 있는 자리마다의 비율).
   *  ♭3 → 3 (메이저 · 도미넌트 코드의 3도 바로 앞) · ♭5 → 5 · ♭5 → 4. 앞 음에서 4반음 안일 때만 (갑자기 뛰지 않게). 말의 처음 · 끝 · 센 자리는 그대로.
   *  예전 솔로 만들기(12-03, docs/solo-maker.md)의 블루스 음계 규칙을 따랐다: 블루노트는 걸음으로 풀리고, 메이저 블루스의 ♭3은 3으로 간다 */
  function bluesify(notes, rate, rng) {
    for (let i = 1; i < notes.length - 1; i++) {
      const x = notes[i];
      const y = notes[i + 1];
      const p = notes[i - 1];
      if (x.strong || !x.ch || x.ch !== y.ch || p.blue) continue;
      if (y.tick > x.tick + x.len + 6) continue; // 쉬었다 들어가는 음 앞에서는 안 한다
      const r = mod(y.midi - x.ch.rootPc, 12);
      let b = null;
      let tag = null;
      if (r === 4 && roleOf(x.ch, y.midi) === 'third') { b = y.midi - 1; tag = '♭3'; } else if (r === 7) { b = y.midi - 1; tag = '♭5'; } else if (r === 5) { b = y.midi + 1; tag = '♭5'; }
      if (b == null || b === p.midi || Math.abs(b - p.midi) > 4 || b < LO || b > HI) continue;
      if (p.kind === 'out' && Math.abs(b - p.midi) !== 1) continue; // 앞 음이 이 음으로 반음 풀리던 스케일 밖 음이면, 블루노트로도 반음으로 풀려야
      if (rng() >= rate) continue;
      x.midi = b;
      x.blue = tag;
      x.kind = kindOf(x.ch, x.key, b);
    }
    return notes;
  }
  /* 주법 (말투마다 드물게, tech: 그럴 수 있는 음마다의 비율). 음 하나에 하나만.
   *  - 겹음(dyad): 한 박 넘게 끄는 센 음에 3도 · 6도 아래 음을 겹친다. 그 코드의 코드톤 · 텐션이고, 끄는 동안 코드가 바뀌면 거기서도 맞는 음만
   *  - 벤딩(bend): 점8분 넘게 끄는 음을 아래에서 밀어 올린다. 3도는 반음 아래(♭3)에서, 그 밖은 온음 아래에서
   *  - 슬라이드(slide): 8분 넘게 끄는 음에 반음 · 온음 아래(넷에 하나는 온음 위)에서 미끄러져 들어간다. 앞 음에서 뛰어 오거나 쉬었다 들어오는 음만
   *  - 해머링 · 풀링(legato): 앞 음에 붙은 한 칸(반음 · 온음) 걸음의 짧은 음. 올라가면 해머링, 내려가면 풀링
   *  16분으로 달리는 말(div 2)은 해머링 · 풀링만. 귀로 맞춘 값이 아니다 */
  function dyadOf(x, at) {
    for (const d of [3, 4, 8, 9]) { // 3도 아래 먼저, 그다음 6도 아래
      const y = x.midi - d;
      if (y < 50) continue;
      if (!['chord', 'tension'].includes(kindOf(x.ch, x.key, y))) continue;
      let ok = true;
      for (let b = Math.floor(x.tick / TPB) + 1; b * TPB < x.tick + x.len; b++) {
        const c = at(b);
        if (c.start && !['chord', 'tension'].includes(kindOf(c.chord, c.key, y))) { ok = false; break; }
      }
      if (ok) return y;
    }
    return null;
  }
  function articulate(notes, tech, at, div, rng) {
    if (!tech) return notes;
    notes.forEach((x, i) => {
      const p = notes[i - 1];
      const joined = !!p && p.tick + p.len >= x.tick;
      if (div === 1 && x.ch && !x.blue && x.strong && x.len >= TPB + 3 && rng() < tech.dyad) {
        const y = dyadOf(x, at);
        if (y != null) { x.dyad = y; return; }
      }
      if (div === 1 && x.ch && x.len >= 9 && rng() < tech.bend) {
        x.bend = mod(x.midi - x.ch.rootPc, 12) === 4 && roleOf(x.ch, x.midi) === 'third' ? -1 : -2;
        return;
      }
      if (div === 1 && x.len >= 6 && (!p || !joined || Math.abs(x.midi - p.midi) >= 3) && rng() < tech.slide) {
        x.slide = rng() < 0.25 ? 2 : rng() < 0.5 ? -1 : -2;
        return;
      }
      const d = p ? Math.abs(x.midi - p.midi) : 0;
      if (joined && d >= 1 && d <= 2 && x.len <= 6 && rng() < tech.legato) x.legato = x.midi > p.midi ? 'hammer' : 'pull';
    });
    return notes;
  }

  // ---------- 손 자리 (12-10 오후) ----------
  /* 사용자: "실제 사람끼리 1:1로 잼을 한다고 해도 '오 너 이쪽 어디에서 쳤는데? 나도 따라 올라가서 쳐야지? 너 내려가서 쳤는데? 나도 따라가서 내려가야지' 하면서 장난치잖아?
   *  근데 그게 정확히 어딘지는 모르고 손이 거기 있으니까 대강 보는 거였지"
   *  말 하나를 어느 자리(검지가 놓인 프렛 lo부터 네 프렛)에서 칠지 정하고, 음마다 그 자리 안의 줄 · 프렛을 고른다. 난수는 쓰지 않는다 (음은 그대로).
   *  - 자리: 말의 음이 다 손에 닿고(한 프렛 벌리기 · 낮은 자리의 개방현까지), 앞 말의 자리에서 덜 움직이고, 음이 높은 말일수록 지판 위쪽
   *  - 음마다: 자리 안에서 줄을 덜 건너뛰게. 해머링 · 풀링은 앞 음과 같은 줄, 벤딩은 1~3번줄의 4프렛 넘는 자리, 슬라이드는 미끄러질 프렛이 남는 자리
   *  귀로 · 눈으로 맞춘 값이 아니다 (손 자리가 그럴듯한지는 사용자가 지판에서 보고 정한다) */
  const HAND = { reach: 3, stretch: 0.35, open: 0.5, miss: 4, move: 0.3, moveAny: 0.6, reg: 0.45, cross: 0.25, skip: 0.6, legato: 3, bendLow: 1.5, slideLow: 1.5 };
  const prefLo = (mean) => Math.max(1, Math.min(11, 1 + (mean - 55) * 0.45)); // 음이 높은 말일수록 위쪽 자리 (G3 → 1프렛 · C4 → 3 · E4 → 5 · C5 → 9)
  function positionOf(notes, prevLo) {
    const FB = TT.fretboard;
    const cost = (p, lo) => {
      if (p.fret === 0) return lo <= 4 ? HAND.open : null;
      if (p.fret >= lo && p.fret <= lo + HAND.reach) return 0;
      if (p.fret === lo - 1 || p.fret === lo + HAND.reach + 1) return HAND.stretch;
      return null;
    };
    const all = notes.map((x) => FB.placesOf(x.midi));
    const pref = prefLo(notes.reduce((a, x) => a + x.midi, 0) / notes.length);
    let lo = 1;
    let bc = Infinity;
    for (let w = 1; w <= 11; w++) {
      let c = HAND.reg * Math.abs(w - pref) + (prevLo != null && w !== prevLo ? HAND.moveAny + HAND.move * Math.abs(w - prevLo) : 0);
      all.forEach((ps) => { let m = Infinity; ps.forEach((p) => { const k = cost(p, w); if (k != null && k < m) m = k; }); c += m === Infinity ? HAND.miss : m; });
      if (c < bc) { bc = c; lo = w; }
    }
    // 음마다 줄 · 프렛: 가장 싼 길 (자리 안 · 줄 건너뛰기 · 주법)
    let layer = null;
    notes.forEach((x, i) => {
      let ps = all[i].filter((p) => cost(p, lo) != null);
      if (!ps.length) ps = all[i].length ? [all[i].reduce((b, p) => (Math.abs(p.fret - (lo + 1.5)) < Math.abs(b.fret - (lo + 1.5)) ? p : b))] : [{ string: 1, fret: 0 }]; // 손에 안 닿는 음: 자리에서 가장 가까운 곳
      layer = ps.map((p) => {
        let own = cost(p, lo);
        if (own == null) own = HAND.miss / 2;
        if (x.bend && (p.string > 3 || p.fret < 4)) own += HAND.bendLow;
        if (x.slide && (p.fret - Math.abs(x.slide) < 1 || p.fret + x.slide > FB.MAX_FRET)) own += HAND.slideLow;
        let best = null;
        (layer || []).forEach((q) => {
          const ds = Math.abs(p.string - q.p.string);
          const c = q.c + own + HAND.cross * ds + (ds >= 2 ? HAND.skip : 0) + (x.legato && ds ? HAND.legato : 0);
          if (!best || c < best.c) best = { c, back: q };
        });
        return { p, c: best ? best.c : own, back: best ? best.back : null };
      });
    });
    let end = layer.reduce((b, q) => (!b || q.c < b.c ? q : b), null);
    const places = [];
    for (; end; end = end.back) places.unshift({ string: end.p.string, fret: end.p.fret });
    const strings = places.map((p) => p.string);
    return { lo, hi: lo + HAND.reach, s0: Math.min(...strings), s1: Math.max(...strings), move: prevLo == null ? 0 : lo - prevLo, places };
  }

  // ---------- 머릿속 글 (12-10 오후) ----------
  /* 사용자: "잼 파트너의 머릿속을 좀 보여 주는 거야 … 잼 파트너가 이 멜로디를 재생할 땐 이런 생각을 갖고 있군 (기계적이어도 돼)
   *  … 그걸 연주에 써먹는지 아니면 개발에 써먹는지는 몰라. 귀로만 모니터링하면 그거 그거..! 할 수밖에 없으니까"
   *  말 하나(log의 한 줄) → { style 말투 이름(말투를 섞을 때만), why 왜 그 말투인지(말투가 바뀌는 자리에서만), parts [글 조각] }. 머신이 실제로 정한 것만 적는다 */
  const SHAPE_NAMES = { fall: '내려가는 말', early: '처음에 올랐다가 내려오는 말', rise: '올라가는 말', arch: '올랐다 내려오는 말', valley: '내려갔다 올라오는 말', wave: '물결치는 말' };
  const beatsText = (t) => { const b = Math.round((t / TPB) * 2) / 2; return b < 1 ? '반 박' : b % 1 ? `${Math.floor(b)}박 반` : `${b}박`; };
  function degreeOf(x) {
    if (!x || !x.ch) return null;
    const t = TH().toneOf(x.ch, mod(x.midi, 12), x.key);
    return { d: t.label === 'R' ? '근음' : `${t.degree}도`, name: t.name, ro: t.label === 'R' ? '으로' : '로' };
  }
  function describe(p) {
    if (!p || !p.notes || !p.notes.length) return null;
    const N = p.notes;
    const parts = [];
    if (p.gap != null) parts.push(`숨 ${beatsText(p.gap)}`);
    parts.push(p.ctx ? (CLICHES.concat(BORROWS, REL2S).find((x) => x.id === p.ctx) || {}).name || p.mode : p.mode === 'secdom' ? `${(SECDOMS.find((x) => x.id === p.sec) || {}).name || '세컨더리 도미넌트'}${p.rel ? ' · 릴레이티드 투 있음' : ''}` : p.mode === 'final' ? `${(FINALS.find((x) => x.id === p.fin) || {}).name || '마무리'} · 곡의 끝` : p.mode === 'cell' ? `${(CELLS.find((x) => x.id === p.cell) || {}).name || '코드 셀'} · ${WHERE.short}` : p.mode === 'push' ? `패턴 밀고 가기 (${p.push === 'shift' ? '코드를 따라 옮기며' : '음까지 그대로'} ${Math.max(2, p.bars - 1)}마디)` : p.mode === 'riff' ? `리프: 같은 리듬을 음 ${new Set(N.filter((x) => x.dt < BAR).map((x) => x.midi)).size}개로 ${p.bars}마디 되풀이`
      : p.theme === 'near' ? '테마 그대로' : p.theme === 'mid' ? '테마를 따라 (리듬은 새로)'
      : p.whole ? '앞 말을 받아 답함' : p.motif ? '앞 말의 첫 마디 리듬을 받음' : p.mode === 'melody' ? '노래하는 말 (성기게 · 길게)' : p.theme === 'far' ? '테마에서 멀리 (새 말)' : '새 말');
    if (p.hand) parts.push(`${p.hand.lo}~${p.hand.hi}프렛 자리${p.hand.move ? ` (${Math.abs(p.hand.move)}프렛 ${p.hand.move > 0 ? '올라감' : '내려감'})` : ''}`);
    if (p.arp) parts.push('아르페지오');
    if (p.ending) { const h = ENDINGS.find((x) => x.id === p.ending); if (h) parts.push(h.name); }
    (p.habits && p.habits.length ? p.habits : p.habit ? [p.habit] : []).forEach((id) => { const h = HABITS.find((x) => x.id === id) || CHROMS.find((x) => x.id === id); if (h) parts.push(h.name); });
    if (p.seq && p.seq.length) parts.push('마디 리듬을 되풀이');
    if (p.div === 2) parts.push('16분으로 달림');
    if (p.pickup) parts.push('당겨 들어감');
    const sh = p.shape === 'wavy' ? (p.trend > 0 ? '물결치며 내려가는 말' : p.trend < 0 ? '물결치며 올라가는 말' : '물결치는 말') : SHAPE_NAMES[p.shape];
    if (sh) parts.push(sh);
    // 겨냥: 처음 → 코드가 바뀌는 첫 자리 → 끝
    const a = degreeOf(N[0]);
    const z = N.length > 1 ? degreeOf(N[N.length - 1]) : null;
    const k = N.findIndex((x, i) => i > 0 && i < N.length - 1 && x.chord !== N[i - 1].chord);
    const c = k > 0 ? degreeOf(N[k]) : null;
    const aim = [];
    if (a) aim.push(`${N[0].chord}의 ${a.d}(${a.name})에서`);
    if (c) aim.push(`${N[k].chord}의 ${c.d}(${c.name})`);
    if (z) aim.push(`${N[N.length - 1].chord}의 ${z.d}(${z.name})${z.ro} 끝`);
    if (aim.length) parts.push(aim.join(' → '));
    // 들어가는 법: 센 음 바로 앞의 스케일 밖 반음 · 위아래에서 감싸기
    let appr = 0;
    let encl = 0;
    N.forEach((x, i) => {
      if (!x.strong || i === 0) return;
      const q = N[i - 1];
      const r = N[i - 2];
      if (r && (r.midi - x.midi) * (q.midi - x.midi) < 0 && Math.abs(r.midi - x.midi) <= 2 && Math.abs(q.midi - x.midi) <= 2) encl++;
      else if (q.kind === 'out' && !q.blue && Math.abs(q.midi - x.midi) === 1) appr++;
    });
    if (appr) parts.push(`반음 접근 ${appr}번`);
    if (encl) parts.push(`감싸기 ${encl}번`);
    const blue = N.filter((x) => x.blue).map((x) => x.blue);
    if (blue.length) parts.push(`블루노트 ${[...new Set(blue)].join(' · ')}`);
    const tech = [['겹음', N.filter((x) => x.dyad != null).length], ['벤딩', N.filter((x) => x.bend).length], ['슬라이드', N.filter((x) => x.slide).length],
      ['해머링', N.filter((x) => x.legato === 'hammer').length], ['풀링', N.filter((x) => x.legato === 'pull').length]].filter((t) => t[1]);
    if (tech.length) parts.push(tech.map(([nm, n]) => `${nm} ${n}`).join(' · '));
    return { style: p.style ? STYLES[p.style].name : null, why: p.turn ? p.why : null, parts };
  }

  /* 한 번의 연주 (재생을 시작할 때 만든다)
   *  at(beat): 곡 처음부터 센 박 → { chord, key, start, beatInBar } (되풀이하면 계속 이어서 센다)
   *  from: 시작하는 박 · bpm(): 지금 빠르기 · rng. 곡이 되풀이돼도 앞 바퀴의 줄과 상관없이 계속 새로 짓는다
   *  styles: 말투를 바꿔 가며 친다 (기본은 끔 = 예전과 똑같이) · cycle: 곡 한 바퀴의 박 수 (말투를 다시 생각하는 마디 묶음을 곡의 형식에 맞춘다. 없으면 8마디)
   *  notesAt(beat, { swing }) → 그 박 안에서 시작하는 음 [{ beat(박 안 자리 0~1), dur(박), midi, vel }]. 박을 차례로 불러야 한다.
   *    swing: 드럼의 엇박 자리(0.5 = 스윙 없음). 스윙이 있으면 박 머리 음을 살짝 늦게, 엇박 음은 드럼보다 조금 앞에 둔다. 16분 · 셋잇단 자리는 고르게
   *  log: 지은 말들 [{ id, bar(첫 음의 마디), bars(걸친 마디 수), gap(앞 말의 끝에서 첫 음까지의 틱, 첫 말은 null), masks, div, mode, motif, whole, seq, pickup, shape, trend,
   *        style · turn(말투를 다시 생각한 첫 말) · why(그 까닭), notes }] (끝의 200개만)
   *       notes: [{ tick, len, dt, midi, strong, kind, chord, straight, vel, art, ch, key, + blue · dyad · bend · slide · legato }]
   *  notesAt이 내는 음에는 주법(dyad · bend · slide · legato)과 place(줄 · 프렛)가 붙고, 말의 첫 음에는 phrase(log의 id) · span(말의 길이, 박) · hand(손 자리 { lo, hi, s0, s1, move })가 붙는다.
   *  phrase(id) → log의 그 말 */
  /*  theme(a, b): 곡의 멜로디(테마) 가운데 [a, b) 틱에서 시작하는 음 [{ tick, len, midi }] (곡이 되풀이되면 바퀴마다 다시 나온다. 없으면 테마 없이 예전 그대로).
   *    말마다 셋 가운데 하나를 뽑는다 (KNOB.themeNear · themeMid): 가깝게 = 그 자리의 테마 프레이즈를 리듬 · 음 그대로 (쉼으로 끊긴 데까지, 네 마디까지),
   *    따라가기 = 리듬은 새로 짓고 음마다 그 자리에서 울리는 테마 음을 겨냥해서 코드에 맞게, 멀게 = 테마를 안 본다. log의 theme: 'near' · 'mid' · 'far' */
  function create({ at: atLive, from = 0, bpm = () => 120, rng = Math.random, styles = false, cycle = 0, theme = null, dials = null, home = null }) {
    // home(): 곡의 키 (세컨더리 도미넌트의 도수는 곡의 키에서 센다. at()의 key는 그 자리의 키라서 A7 밑에서는 풀릴 코드의 키(D 마이너)가 온다)
    // 박 → 코드 읽기는 말 하나를 짓는 동안만 기억해 둔다 (같은 박을 여러 번 묻는다. 곡은 치는 중에도 바뀔 수 있어서 말마다 새로 읽는다)
    let memo = new Map();
    const at = (b) => { let v = memo.get(b); if (!v) { v = atLive(b); memo.set(b, v); } return v; };
    // free: 앞 말이 끝나는 틱 (다음 말은 여기서 숨을 쉬고 시작한다)
    const st = { last: null, prev: null, center: MID + Math.round((rng() - 0.5) * 6), queue: [], free: from * TPB, now: from, log: [], id: 0, swing: 0.5, style: null, pi: -1, turn: false, why: null, hand: null };
    // 말투를 다시 생각하는 마디 묶음: 곡 한 바퀴 (8~32마디면 그대로, 짧으면 8마디 넘게 몇 바퀴씩, 길면 16마디)
    const cycBars = cycle > 0 ? cycle / 4 : 0;
    const PERIOD = (!cycBars ? 8 : cycBars >= 8 && cycBars <= 32 ? cycBars : cycBars < 8 ? Math.ceil(8 / cycBars) * cycBars : 16) * BAR;
    function styleNow() {
      const pos = Math.max(st.free, st.now * TPB);
      const pi = Math.floor(pos / PERIOD);
      if (pi === st.pi) return STYLES[st.style];
      st.pi = pi;
      const fe = songFeel(atLive, Math.round((pi * PERIOD) / TPB), Math.min(PERIOD / TPB, 128), st.swing, bpm());
      const mix = dials ? (dials() || {}).mix : null;
      const w = mix ? { bebop: Math.max(0, mix.bebop || 0), melody: Math.max(0, mix.melody || 0), blues: Math.max(0, mix.blues || 0) } : styleWeights(fe);
      if (w.bebop + w.melody + w.blues <= 0) w.bebop = 1;
      const keep = !mix && !!st.style && rng() < STYLE_KEEP; // 비율을 정했으면 바퀴마다 그 비율대로 다시 뽑는다
      const s = keep ? st.style : weighted(rng, Object.entries(w));
      st.why = keep ? '이어서' : mix ? '게이지 비율대로' : whyStyle(s, fe, w[s] / (w.bebop + w.melody + w.blues));
      st.turn = true;
      st.style = s;
      return STYLES[s];
    }
    // 테마를 머신의 음역(G3~G5)으로: 한 바퀴의 테마를 보고 옥타브째 옮긴다 (음마다 따로 옮기지 않는다: 멜로디가 달라지니까. 그래도 밖이면 그 음만)
    let thOct = null;
    const themeShift = () => {
      if (thOct != null) return thOct;
      const all = theme(st.now * TPB, st.now * TPB + Math.max(cycle, 16) * TPB).map((x) => x.midi);
      thOct = 0;
      if (all.length) {
        const out = (d) => all.reduce((n, m) => n + (m + d < LO || m + d > HI ? 1 : 0), 0);
        [0, 12, -12, 24, -24].forEach((d) => { if (out(d) < out(thOct)) thOct = d; });
      }
      return thOct;
    };
    const themeMidi = (m) => { let x = m + themeShift(); while (x < LO) x += 12; while (x > HI) x -= 12; return x; };
    /* a 틱 뒤로 처음 시작하는 테마 프레이즈 (쉼이 한 박 반을 넘으면 끊는다. 네 마디까지). by 틱 전에 시작하는 것이 없으면 null.
     *  by는 이번 말의 숨이 끝나는 자리다: 테마를 기다리느라 평소보다 길게 쉬지 않는다.
     *  (처음에는 두 마디까지 기다렸다. 사용자가 앞 8마디만 멜로디를 적은 곡에서: "나머지 8마디는 … 쉬는 빈도가 좀 있네. 잼 파트너도 쉼표로 인식하고 최대한 쉬어 본 건가 ㅋㅋ") */
    function themePhrase(a, by) {
      const N = theme(a, a + 6 * BAR);
      if (!N.length || N[0].tick >= by) return null;
      const out = [N[0]];
      for (let i = 1; i < N.length; i++) {
        const p = out[out.length - 1];
        if (N[i].tick - (p.tick + p.len) > TPB * 1.5 || N[i].tick + N[i].len - N[0].tick > 4 * BAR) break;
        out.push(N[i]);
      }
      return out;
    }
    /* 게이지 (12-10 밤, 사용자: "멜로디 간단 ↔ 복잡, 가이드톤에 아주 달라붙음 ↔ 우주까지 감 (그래도 텐션 해소는 해야 돼) … 일단 내가 파라미터 직접 조절하면서 만져 봐야")
     *  dials() → { dense 0~1, out 0~1, mix { bebop, melody, blues } | null }. 말마다 읽는다 (치는 중에 움직이면 다음 말부터).
     *  가운데(0.5)면 게이지가 없을 때와 똑같다. 말투가 정한 손잡이 위에 얹는다: 게이지가 기준을 옮기고 말투는 그 둘레에서 달라진다.
     *  mix: 말투를 곡을 보고 뽑지 않고 이 비율대로 뽑는다 (사용자: "다른 축의 파라미터로 100% 게이지 나눠먹기 해도 되지 뭐") */
    function dialled(K) {
      const d = dials ? dials() : null;
      if (!d) return K;
      const x = Math.max(-1, Math.min(1, ((d.dense == null ? 0.5 : d.dense) - 0.5) * 2)); // −1 간단 ~ +1 복잡
      const y = Math.max(-1, Math.min(1, ((d.out == null ? 0.5 : d.out) - 0.5) * 2));     // −1 붙음 ~ +1 우주
      const q = Math.max(0, Math.min(1, d.seq || 0)); // 습관: 스케일 시퀀스 (0이면 없음)
      if (!x && !y && !q && !d.habits && !d.targets && !d.noTech && !d.endTonic) return K;
      const o = Object.assign({}, K);
      if (d.noTech) o.noTech = true;
      if (d.endTonic) o.endTonic = true; // 앱의 [끝은 1도음] // 주법(겹음 · 벤딩 · 슬라이드 · 해머링 · 풀링) 없이
      if (d.habits) o.habitPool = d.habits; // 켜 둔 습관들 (박물관): 말마다 이 가운데 하나로 친다
      if (d.targets) o.targets = d.targets; // 타겟음 (센 자리의 도수)
      if (q) { o.scaleSeq = q; o.habitsOff = d.habitsOff || []; }
      if (x) {
        o.thin = Math.round(Math.max(-0.3, Math.min(1.2, K.thin - 0.5 * x)) * 20) / 20; // 빽빽한 마디를 더 · 덜 고른다 (표를 값마다 만들어서 0.05 단위로)
        o.double = K.double * (1 + x);
        o.orn = K.orn * (1 + x);
        o.gap = K.gap * Math.pow(2, -x);                    // 복잡: 숨이 절반까지 · 간단: 두 배까지
        o.melody = Math.min(0.9, K.melody + 0.45 * Math.max(0, -x)); // 간단: 성기게 길게 끄는 말이 는다
        o.riff = K.riff * (1 - 0.5 * Math.max(0, x));
      }
      if (y < 0) { o.bopMul = 1 + y; o.arp = Math.min(0.9, K.arp + 0.3 * -y); o.guide = K.guide * (1 + 0.8 * -y); } // 붙음: 반음 기운 0까지 · 아르페지오 더 · 3 · 7도에 더 세게
      if (y > 0) { o.out = y; o.guide = K.guide * (1 - y); o.bopMul = 1 + 1.5 * y; o.bopAdd = 0.6 * y; o.arp = K.arp * (1 - 0.7 * y); } // 우주: 가이드톤을 놓고 텐션 · 반음
      return o;
    }
    /* 패턴 밀고 가기: 첫 마디를 평소처럼 짓고(켜 둔 시퀀스 습관으로 채운다), 다음 마디들은 그 리듬 · 음을 되풀이한다. 코드가 바뀌어도 무늬가 먼저다.
     *  how 'same' 음까지 그대로 (열에 여섯) · 'shift' 코드의 근음이 움직인 만큼 무늬를 통째로 옮겨서.
     *  "완전 다르지만 않으면": 새 코드에서 스케일 밖인 음은 반음 옆으로, 마디의 첫 음과 한 박 넘게 끄는 음이 어보이드면 가까운 코드톤 · 텐션으로만 고친다. 나머지는 그대로 둔다.
     *  끝에는 다음 마디 첫 박에 타겟음(없으면 3 · 7도)으로 내려앉는다: 빠져나오는 자리가 있어야 일부러 한 것으로 들린다 */
    function pushNotes(events, base, rng2) {
      const first = events.filter((e) => e.dt < BAR);
      const stA = Object.assign({ arp: 0.6, bop: 0, shape: weighted(rng2, SHAPES), amp: 4, plaster: true }, base);
      const A = assign(first, at, stA, rng2);
      const how = rng2() < 0.7 ? 'same' : 'shift';
      const nb = Math.round((events[events.length - 1].dt - (events[events.length - 1].dt % BAR)) / BAR) + 1;
      const clampM = (m) => { let x = m; while (x < LO) x += 12; while (x > HI) x -= 12; return x; };
      const okK = (c, m) => ['chord', 'tension'].includes(kindOf(c.chord, c.key, m));
      const notes = A.map((x) => Object.assign({}, x));
      for (let j = 1; j < nb; j++) {
        const E = events.filter((e) => e.dt >= j * BAR && e.dt < (j + 1) * BAR);
        E.forEach((e, i) => {
          const src = A[i];
          if (!src) return;
          const c = contextOf(e, at);
          let d = 0;
          if (how === 'shift') { d = mod(c.chord.rootPc - A[0].ch.rootPc, 12); if (d > 6) d -= 12; }
          let m = clampM(src.midi + d);
          const k = kindOf(c.chord, c.key, m);
          /* 더 뻔뻔하게 (사용자가 듣고: "조금 더 뻔뻔해도 괜찮은 것 같애"): 스케일 안의 음은 새 코드에 덜 맞아도(어보이드여도, 마디 첫 음이어도) 그대로 둔다.
           * 고치는 것은 그 자리의 스케일 밖 음뿐: 반음 옆의 스케일 음으로 */
          if (k === 'out') {
            const t = [1, -1].find((q) => kindOf(c.chord, c.key, m + q) !== 'out' && m + q >= LO && m + q <= HI);
            if (t != null) m += t;
          }
          notes.push({ tick: e.tick, len: e.len, dt: e.dt, midi: m, strong: i === 0, kind: kindOf(c.chord, c.key, m), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key });
        });
      }
      // 내려앉기: 마지막 마디 다음의 첫 박. 마지막 음은 마디 줄에서 끊는다
      const lastN = notes[notes.length - 1];
      const tick = Math.floor(lastN.tick / BAR) * BAR + BAR;
      lastN.len = Math.max(1, Math.min(lastN.len, tick - lastN.tick));
      /* 끝마무리 (사용자: "밀고 나가고 끝마무리는 잘해 줘야 하거든 … 그냥 종료하지 말고 마지막에 쉬기 전에 안정적이게 코드톤으로 점 찍어 주고 쉬든지"):
       * 다음 마디 첫 박에 코드톤으로 길게(두 박에서 세 박) 점을 찍고, 그 뒤로 두 박은 쉰다 (rest: 다음 말이 바로 붙지 않게).
       * 음은 타겟음 가운데 코드톤(1 · 3 · 5 · 7도)인 것, 없으면 근음 · 3도 · 5도. 텐션으로는 끝내지 않는다. 마지막 음에서 가까운 것으로 */
      const landLen = 24 + 6 * Math.floor(rng2() * 3);
      const c = contextOf({ tick, len: landLen, dt: nb * BAR, lenD: landLen }, at);
      const tg = (KN.targets || []).map((x) => (x === 'R' ? '1' : String(x))).filter((x) => ['1', '3', '5', '7'].includes(x));
      const want = new Set(tg.length ? tg : ['1', '3', '5']);
      let land = null;
      for (let q = 0; q <= 7 && land == null; q++) for (const m of [lastN.midi - q, lastN.midi + q]) {
        if (m < LO || m > HI || m === lastN.midi) continue;
        const role = roleOf(c.chord, m);
        if (role && want.has(ROLE_DEG[role])) { land = m; break; }
      }
      if (land == null) for (let q = 1; q <= 7 && land == null; q++) for (const m of [lastN.midi - q, lastN.midi + q]) if (m >= LO && m <= HI && roleOf(c.chord, m)) { land = m; break; }
      if (land != null) notes.push({ tick, len: landLen, dt: nb * BAR, midi: land, strong: true, kind: kindOf(c.chord, c.key, land), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key });
      notes.forEach((x, i) => { if (!['chord', 'tension'].includes(x.kind)) x.strong = false; else if (i === 0 || i === notes.length - 1) x.strong = true; });
      return { notes, how, used: [...new Set(stA.used || [])], rest: 2 * TPB };
    }
    function planNext() {
      const sty = styles ? styleNow() : null;
      KN = dialled(sty ? Object.assign({}, KNOB, sty.knob) : KNOB);
      try { planPhrase(sty); } finally { KN = KNOB; }
    }
    function planPhrase(sty) {
      memo = new Map();
      const tempo = bpm();
      const P = st.prev;
      // 숨: 앞 말의 끝에서 다음 말의 첫 음까지. 첫 말은 켠 자리에서 한 마디 안에 시작한다
      const br = P ? breath(rng) : [0, BAR];
      // 테마가 있으면: 가깝게 · 따라가기 · 멀게
      let th = null;
      if (theme) { const x = rng(); th = x < KN.themeNear ? 'near' : x < KN.themeNear + KN.themeMid ? 'mid' : 'far'; }
      if (th === 'near') {
        const a = Math.max(st.free + (P ? 6 : 0), st.now * TPB);
        const ph = themePhrase(a, Math.max(st.free + br[1], a + TPB));
        if (ph) { planTheme(ph, sty, P); return; }
        th = 'far'; // 이 언저리에 테마가 없다 (테마가 쉬는 자리): 자유롭게
      }
      // 곡의 마무리: 마지막 코드(토닉)의 첫 박에 1도음으로 앉는다 (꼬리표 'fin'. 그 자리가 곧 올 때)
      if (KN.habitPool && KN.endTonic && cycle > 0 && th !== 'mid') {
        const fins = FINALS.filter((h) => KN.habitPool.includes(h.id));
        const a = Math.max(st.free + (P ? 6 : 0), st.now * TPB);
        const fs = fins.length ? finalSpot(a) : null;
        /* 끝낼지 더 갈지는 확률로 (사용자: "이것도 확률로 해야 할까? 믹솔리디안 록으로 돌려 보면 진짜 마디마다 정직하게 끝내 줘서 ㅋㅋ … 더 가는 걸 할 때도 있어야 하는데 또 끝내고 싶은 경우도 많고").
         * 마지막으로 끝낸 뒤(처음이면 치기 시작한 뒤) 몇 마디가 지났나로 정한다: 여덟 마디 안에는 또 끝내지 않고, 길게 왔을수록 끝낼 마음이 커진다.
         * 그래서 네 마디짜리 곡은 네댓 바퀴에 한 번, 열두 마디 블루스는 두세 바퀴에 한 번, 서른두 마디 곡은 거의 바퀴마다. 자리마다 한 번만 정한다 */
        if (fs && (!st.finRoll || st.finRoll.beat !== fs.beat)) {
          const since = (fs.beat * TPB - (st.lastFinal == null ? from * TPB : st.lastFinal)) / BAR;
          const chance = KN.final * (since < 8 ? 0 : since < 16 ? 0.4 : since < 32 ? 0.7 : 1);
          st.finRoll = { beat: fs.beat, yes: rng() < chance };
        }
        const go = !!fs && st.finRoll.yes;
        if (go && fs.soon && planFinal(fs, fins, a, sty, P, th)) return;
        st.cutAt = go && !fs.soon ? fs.beat * TPB - 30 : null; // 마무리 자리가 다가온다: 이번 말은 그 두 박 반 앞에서 끊어 자리를 비워 둔다
        st.finBeat = go ? fs : null;
      } else { st.cutAt = null; st.finBeat = null; }
      // 15 · 16 · 17차: 라인 클리셰 · 릴레이티드 투 · 빌려 온 코드 (그 자리가 곧 올 때)
      if (KN.habitPool && th !== 'mid') {
        const a = Math.max(st.free + (P ? 6 : 0), st.now * TPB);
        const on = (L) => L.filter((h) => KN.habitPool.includes(h.id));
        const spec = (on(CLICHES).length && clicheSpot(a, on(CLICHES))) || (on(REL2S).length && rel2Spot(a, on(REL2S))) || (on(BORROWS).length && borrowSpot(a, on(BORROWS))) || null;
        if (spec && rng() < KN.context && emit(spec, sty, P, th)) return;
      }
      // 세컨더리 도미넌트: 그 코드의 끝에 맞춰 티 내기 · 넘기기 (꼬리표 II7 …. 그 자리가 곧 올 때)
      if (KN.habitPool && th !== 'mid') {
        const secs = SECDOMS.filter((h) => KN.habitPool.includes(h.id));
        const a = Math.max(st.free + (P ? 6 : 0), st.now * TPB);
        const sp = secs.length ? secSpot(a, secs) : null;
        if (sp && rng() < KN.secdom && planSec(sp, a, sty, P, th)) return;
      }
      // 코드가 빨리 바뀌는 자리: 코드 셀로 달린다 (꼬리표 'short'인 습관. 켜 둔 것이 있을 때)
      if (KN.habitPool && th !== 'mid') {
        const cells = CELLS.filter((h) => KN.habitPool.includes(h.id));
        const run = cells.length ? shortRun(Math.max(st.free + (P ? 6 : 0), st.now * TPB)) : null;
        if (run && rng() < KN.cellRun && planCells(run, weighted(rng, cells.map((h) => [h, h.w])), sty, P, th)) return;
      }
      // 말의 갈래: 리듬 리프 · 노래하는 말 · 보통 말. 보통 말은 느린 곡일수록 16분으로 달린다
      const roll = rng();
      /* 습관으로 꾸리기 (12-10 밤, 사용자: "게이지 지금 싹 다 휴지통에 집어넣고 타겟음과 습관으로 꾸려 봐도 되겠는데 …
       *  다른 습관 싹 다 쓰기 체크를 해제하고 이웃음 돌기로 도배된 솔로를 들어 보고 싶은 거야"): 켜 둔 습관(KN.habitPool) 가운데 하나를 무게대로 뽑아 이 말을 그 습관으로 친다.
       *  'free' 그냥 잇기 · 'arp' 아르페지오 · 시퀀스 습관들. 시퀀스 · 아르페지오를 뽑은 말은 보통 말로만 짓고(리프 · 노래하는 말 · 앞 말 받기 없이) 그 습관이 들어갈 자리를 넓힌다.
       *  'encl' 감싸기 · 'appr' 반음 접근 · 'blue' 블루노트는 말의 갈래가 아니라 곁들이는 것: 꺼 두면 안 쓴다 */
      let hPick = null;
      if (KN.habitPool) {
        const seqW = HABITS.concat(KN.habitPool.includes('appr') ? CHROMS : []).reduce((a, h) => a + (KN.habitPool.includes(h.id) ? h.w : 0), 0); // 시퀀스 습관은 말에서는 한 덩이로 뽑고, 어느 시퀀스인지는 자리마다 맞는 것으로 (assign)
        const pool = [['free', 100], ['arp', 80]].filter((x) => KN.habitPool.includes(x[0])).concat(seqW > 0 ? [['seq', Math.min(160, seqW)]] : []);
        hPick = pool.length ? weighted(rng, pool) : 'free';
      }
      /* 꼬리표 (잴 수 있는 것으로): 한 코드가 두 마디 넘게 이어지는 자리에서는 패턴 밀고 가기를 더 (KNOB.pushLong) — 코드가 안 바뀌면 무늬로 끌고 가는 것이 제격이다 */
      const hereB = Math.ceil(Math.max(st.free, st.now * TPB) / TPB);
      let same8 = true;
      for (let b = hereB + 1; b < hereB + 8 && same8; b++) if (at(b).start && at(b).chord.symbol !== at(hereB).chord.symbol) same8 = false;
      /* 꼬리표: 밀고 가기는 **평이한 자리에서만** (사용자, 12-11 아침: "논다이아토닉이 왔다갔다할 때는 안 쓰고 평이한 코드가 있을 때 메인 반복하는 뻔뻔함이 있어야 하는구나").
       * 앞으로 네 마디(밀고 가는 말이 걸칠 만큼)의 코드가 모두 곡의 키 안의 음으로만 되어 있을 때만. 키 밖의 음이 든 코드(세컨더리 도미넌트 · 빌려 온 코드)가 하나라도 있으면 안 한다 */
      const HK = home ? home() : at(hereB).key;
      const inKey = new Set((HK.mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod(HK.pc + x, 12)));
      let plain = true;
      for (let b = hereB; b < hereB + 16 && plain; b++) if (!at(b).chord.tones.every((t) => inKey.has(mod(t.pc, 12)))) plain = false;
      const push = !!KN.habitPool && th !== 'mid' && plain && rng() < (same8 ? KN.pushLong : KN.push); // 패턴 밀고 가기 (머신이 알아서 가끔. 평이한 자리에서만)
      if (push) hPick = null;
      const hForce = !!hPick && hPick !== 'free';
      if (hForce) KN = Object.assign({}, KN, { thin: -0.3 }); // 습관을 칠 자리가 나오게 음이 많은 마디를 고른다 (planNext가 말이 끝나면 되돌린다)
      const mode = push ? 'push' : hForce ? 'normal' : roll < KN.riff ? 'riff' : roll < KN.riff + KN.melody ? 'melody' : 'normal';
      if (mode === 'riff' && th === 'mid') th = 'far'; // 리프는 제 음 두셋으로 친다: 테마를 따라가지 않는다
      const fast = mode === 'normal' && rng() < KN.double * fastRate(tempo);
      const div = fast ? 2 : 1;
      const unit = BAR / div; // 리듬 표의 한 마디가 실제로 몇 틱인가 (16분으로 달리는 말은 반 마디)
      const stepT = 6 / div;
      const O = ornRate(tempo);
      const orn = fast ? null : mode === 'melody' ? { trip: O.trip * 0.3, six: O.six * 0.3 } : O;
      // 첫 음이 와도 되는 칸들: 그 칸에서 시작하는 말을 가장 이른 마디에 놓았을 때 첫 음이 숨의 범위 안에 오는 칸 (16분으로 달리는 말은 반 마디가 한 마디)
      const startOf = (t, a) => unit * Math.ceil((a - t) / unit) + t; // 마디 안 t틱에서 시작하는 말의 첫 음이, a 틱 뒤로 처음 올 수 있는 자리
      const a0 = Math.max(st.free + br[0], st.now * TPB);
      const b0 = Math.max(a0 + stepT, st.free + br[1]);
      const steps = new Set();
      for (let k = 0; k < 8; k++) if (startOf(k * stepT, a0) < b0) steps.add(k);
      const r = mode === 'riff' || mode === 'push' ? riffRhythm(rng) : rhythm({ nb: fast || hForce ? Math.max(2, barsOf(rng)) : barsOf(rng), steps, div, orn, sparse: mode === 'melody' }, hForce ? null : P, rng);
      /* 놓을 자리: 첫 음이 숨 뒤에 오는 가장 이른 마디.
       * 앞 말을 받는 말과 리프는 마디 안의 자리가 정해져 있다. 숨을 따로 고르지 않고 그 자리가 처음 오는 마디에 놓는다 (숨이 반 박에서 네 박 반 사이가 된다. 받는 말은 앞 말과 같은 자리에서 시작해야 받는 말로 들린다) */
      const fixed = r.motif || mode === 'riff' || mode === 'push';
      const o = startOf(r.events[0].t / div, fixed ? Math.max(st.free + (P ? 6 : 0), st.now * TPB) : a0) - r.events[0].t / div;
      const seqBars = new Set(r.seq);
      const events = r.events.map((e) => ({ tick: o + e.t / div, len: Math.max(1, Math.round(e.len / div)), dt: e.t, lenD: e.len, straight: e.straight || fast, seq: seqBars.has(Math.floor(e.t / BAR)) }));
      let notes;
      let shape = 'riff';
      const keep = { masks: r.masks, events: r.events, div, mode, run: r.motif && P ? P.run + 1 : 0 };
      if (mode === 'push') {
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        const pool = HABITS.filter((h) => KN.habitPool.includes(h.id));
        const pn = pushNotes(events, { center: st.center, last: st.last, seqPool: pool.length ? pool : null, noOut: true }, rng);
        notes = pn.notes;
        shape = null;
        keep.mode = 'riff'; // 다음 말이 이 리듬을 받아 답하지 않게
        keep.push = pn.how;
        keep.rest = pn.rest;
        if (pn.used.length) { keep.habits = pn.used; keep.habit = pn.used[0]; }
      } else if (mode === 'riff') {
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        notes = assignRiff(events, at, { center: st.center }, rng);
      } else {
        // 답하는 말(앞 말의 리듬을 통째로 받은 말): 음도 앞 말을 옮겨서 받는다. 리듬의 첫 마디만 받은 말은 첫 마디의 음만
        const same = r.motif && P && P.notes;
        let follow = null;
        let shift = 0;
        // 테마를 따라가는 말: 음마다 그 자리에서 울리는 테마 음(쉬는 자리면 한 박 안의 가장 가까운 음)을 겨냥한다. 테마가 절반도 안 걸리면 멀게로
        let thFollow = null;
        if (th === 'mid' && !same) {
          const T = theme(events[0].tick - BAR, events[events.length - 1].tick + BAR);
          const m = new Map();
          events.forEach((e) => {
            let best = null;
            let bd = TPB + 1;
            T.forEach((x) => { const d = e.tick < x.tick ? x.tick - e.tick : e.tick >= x.tick + x.len ? e.tick - (x.tick + x.len) + 1 : 0; if (d < bd) { bd = d; best = x; } });
            if (best) m.set(e.dt, themeMidi(best.midi));
          });
          if (m.size * 2 >= events.length) thFollow = m;
        }
        if (th === 'mid' && !thFollow) th = 'far';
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
        if (thFollow) { follow = thFollow; const v = [...thFollow.values()]; st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(v.reduce((a, b) => a + b, 0) / v.length))); }
        const sh = same ? { shape: P.shape, amp: P.amp, trend: P.trend, waves: P.waves, phase: P.phase }
          : events.length >= 12 && rng() < 0.65 ? { shape: 'wavy', trend: weighted(rng, [[1, 50], [0, 30], [-1, 20]]), waves: 1 + rng() * 1.5, phase: rng() * 2 * Math.PI }
          : { shape: weighted(rng, SHAPES) };
        if (!same) sh.amp = (spanFor(events.length) / 2) * (0.6 + 0.8 * rng());
        shape = sh.shape;
        const soft = mode === 'melody';
        const seqShift = (1 + Math.floor(rng() * 4)) * (rng() < 0.55 ? -1 : 1);
        const tight = close ? 5 : thFollow ? 3 : r.seq.length ? 2 : 1;
        const between = (r, x) => (r ? r[0] + (r[1] - r[0]) * x : x); // 말투가 있으면 그 범위 안에서 (난수를 부르는 차례는 같다)
        const arp = between(sty && sty.arp, rng()) * (soft ? 0.6 : 1);
        const bop = KN.habitPool && !KN.habitPool.includes('appr') ? 0 : Math.min(1.6, between(sty && sty.bop, rng()) * (soft ? 0.3 : 1) * (1 - COST.bopCut * KN.guide) * (KN.bopMul == null ? 1 : KN.bopMul) + (KN.bopAdd || 0));
        const endPool = KN.habitPool ? ENDINGS.filter((h) => KN.habitPool.includes(h.id)) : [];
        // 꼬리표: 한 바퀴의 마지막 두 마디에서 끝나는 말은 끝맺음을 꼭 (곡이 한 바퀴 도는 자리의 마무리)
        const endTick = events[events.length - 1].tick;
        const lastBars = cycle > 8 && mod(endTick, cycle * TPB) >= (cycle - 8) * TPB;
        const endPick = endPool.length && !thFollow && rng() < (lastBars ? 1 : KN.ending) ? weighted(rng, endPool.map((h) => [h, h.w])) : null;
        const seqPool = HABITS.filter((h) => !(KN.habitsOff || []).includes(h.id)); // 박물관에서 꺼 둔 습관은 안 뽑는다
        const hSeq = hPick === 'seq';
        const seqTalk = hPick ? hSeq && !thFollow : KN.scaleSeq > 0 && seqPool.length > 0 && !same && !thFollow && events.length >= 5 && rng() < KN.scaleSeq; // 손잡이가 0이면 난수도 안 쓴다 (예전과 똑같이)
        const arpTalk = hPick ? hPick === 'arp' && !thFollow : !seqTalk && !same && !thFollow && events.length >= 4 && rng() < KN.arp;
        keep.arpTalk = arpTalk;
        const stA = Object.assign({ center: st.center, arp: arpTalk ? 1.1 : arp, arpTalk, bop, seqPool: !seqTalk ? null : hSeq ? HABITS.concat(KN.habitPool.includes('appr') ? CHROMS : []).filter((h) => KN.habitPool.includes(h.id)) : [weighted(rng, seqPool.map((h) => [h, h.w]))], plaster: hSeq, quick: tempo > 150, ending: endPick, noOut: !!KN.habitPool && !KN.habitPool.includes('appr'), noEncl: !!KN.habitPool && !KN.habitPool.includes('encl'), last: st.last, follow, seqShift, tight }, sh);
        notes = assign(events, at, stA, rng);
        if (stA.endUsed) keep.ending = stA.endUsed;
        if (stA.seqHits) { keep.habits = [...new Set(stA.used)]; keep.habit = keep.habits[0]; } // 시퀀스가 실제로 들어간 말만 (habit: 처음 쓴 것 · habits: 쓴 것 전부)
        if (sty && sty.blue && !(KN.habitPool && !KN.habitPool.includes('blue'))) bluesify(notes, sty.blue, rng);
        Object.assign(keep, sh, { center: st.center });
      }
      finish(notes, { r, div, mode, shape, keep, sty, P, th });
    }
    /* a 틱 뒤 한 마디 안에서 시작하는 '짧은 코드가 이어지는 자리': 두 박 안에 바뀌는 코드가 둘 넘게 이어진 것.
     * → { segs: [{ beat, len(박), chord, key }], end(그 뒤 첫 박: 긴 코드가 시작하는 자리) } 또는 null. 곡의 이름표를 보지 않고 코드의 길이만 센다 */
    function shortRun(a) {
      const b0 = Math.ceil(a / TPB);
      const lenAt = (b) => { let n = 1; while (n < 8 && !at(b + n).start) n++; return n; };
      for (let b = b0; b < b0 + 4; b++) {
        if (!at(b).start) continue;
        const segs = [];
        let x = b;
        while (segs.length < 8) { const n = lenAt(x); if (n > 2) break; const c = at(x); segs.push({ beat: x, len: n, chord: c.chord, key: c.key }); x += n; }
        if (segs.length >= 2) return { segs, end: x };
        if (segs.length === 0 && lenAt(b) > 2) continue;
      }
      return null;
    }
    // 코드 셀로 달리는 말: 짧은 코드마다 셀 하나(두 박이면 네 음, 한 박이면 첫 음 · 셋째 음)를 8분음표로, 끝은 다음 코드의 첫 박에 코드톤으로 점을 찍고 쉰다
    function planCells(run, C, sty, P, th) {
      const notes = [];
      let near = st.last != null ? st.last : st.center;
      run.segs.forEach((g) => {
        const ms = cellNotes(C, g.chord, g.key, near);
        if (!ms) return;
        const use = g.len >= 2 ? ms : [ms[0], ms[2]];
        use.forEach((m, i) => { const tick = g.beat * TPB + i * 6; notes.push({ tick, len: 6, dt: tick - Math.floor((run.segs[0].beat * TPB) / BAR) * BAR, midi: m, strong: i === 0 && ['chord', 'tension'].includes(kindOf(g.chord, g.key, m)), kind: kindOf(g.chord, g.key, m), chord: g.chord.symbol, straight: false, ch: g.chord, key: g.key }); });
        near = use[use.length - 1];
      });
      if (notes.length < 4) return false; // 셀이 음역에 안 들어간다: 평소대로 짓는다
      const tick = run.end * TPB;
      const land = landNote(notes[notes.length - 1].midi, tick, notes[0].dt + (tick - notes[0].tick), rng);
      const fb = st.finBeat && st.finBeat.beat === run.end ? st.finBeat : null; // 달려서 닿는 자리가 곡의 마지막 코드(토닉)면: 1도음으로 앉고 길게, 바퀴 끝까지 쉰다
      let restAfter = 2 * TPB;
      if (land && fb) {
        const pc = mod(fb.key.pc, 12);
        for (let q = 0; q <= 7; q++) { const m = [land.midi - q, land.midi + q].find((x) => x >= LO && x <= HI && mod(x, 12) === pc); if (m != null) { land.midi = m; break; } }
        land.len = Math.max(18, Math.min(4 * TPB, (fb.end - fb.beat) * TPB - 6));
        land.kind = kindOf(land.ch, land.key, land.midi);
        restAfter = Math.max(0, fb.end * TPB - (land.tick + land.len));
        st.lastFinal = land.tick;
      }
      if (land) notes.push(land);
      notes[0].strong = ['chord', 'tension'].includes(notes[0].kind);
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((a, x) => a + x.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, rest: restAfter, cell: C.id, fin: land && fb ? 'cell' : null };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: 'cell', shape: null, keep, sty, P, th: th || null, verbatim: true });
      return true;
    }
    // ---- 15 · 16 · 17차의 자리 찾기 → { id, mode, notes: [{ tick, len, midi }], land: { tick, how('up1' · 'down' · 'near') } | null } ----
    const homeKey = (b) => (home ? home() : at(b).key);
    const keyPcs = (k) => new Set((k.mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod(k.pc + x, 12)));
    const segAt = (b) => { let b0 = b; while (b0 > b - 16 && !(at(b0).start && at(b0 - 1).chord.symbol !== at(b0).chord.symbol)) b0--; let b1 = b + 1; while (b1 < b + 16 && !(at(b1).start && at(b1).chord.symbol !== at(b1 - 1).chord.symbol)) b1++; return { b0, b1, chord: at(b).chord, key: at(b).key }; };
    const nearTo = (pcM, ref) => { let m = ref - mod(ref - pcM, 12); if (ref - m > 6) m += 12; while (m < LO + 2) m += 12; while (m > HI - 2) m -= 12; return m; };
    // 라인 클리셰: a 뒤 한 마디 안에서 시작하는, 근음이 같은 코드가 셋 넘게 이어지고 '움직이는 음'이 반음씩 한쪽으로 가는 자리
    function clicheSpot(a, list) {
      const bA = Math.ceil(a / TPB);
      for (let b = bA; b < bA + 4; b++) {
        if (!at(b).start) continue;
        const segs = [];
        let x = b;
        while (segs.length < 6) { const g = segAt(x); if (g.b0 !== x || (segs.length && g.chord.rootPc !== segs[0].chord.rootPc)) break; segs.push(g); x = g.b1; }
        if (segs.length < 3) continue;
        const tone = segs.map((g) => CLICHE_TONE[g.chord.quality]);
        if (tone[1] == null) continue;
        if (tone[0] == null) tone[0] = tone[1] === 11 ? 12 : tone[1] === 8 ? 7 : null; // 3화음에서 시작: 내려가는 줄이면 위의 근음, 올라가는 줄이면 5도
        let n = 1;
        while (n < tone.length && tone[n] != null && tone[n - 1] != null && Math.abs(tone[n] - tone[n - 1]) === 1 && (n < 2 || Math.sign(tone[n] - tone[n - 1]) === Math.sign(tone[1] - tone[0]))) n++;
        if (n < 3 || tone[0] == null) continue;
        const H = weighted(rng, list.map((h) => [h, h.w]));
        const root = nearTo(segs[0].chord.rootPc, (st.last != null ? st.last : st.center) - 5);
        const line = (i) => { let m = root + tone[i]; while (m > HI - 1) m -= 12; return m; };
        const fifth = (i) => ctBelow(segs[i].chord, line(i)); // 움직이는 음 바로 아래의 코드톤 (마이너 클리셰에서는 5도. Caug처럼 5도가 없는 코드에서는 그 코드의 음으로)
        const third = (i) => ctBelow(segs[i].chord, fifth(i));
        const notes = [];
        for (let i = 0; i < n; i++) {
          const t0 = segs[i].b0 * TPB; const L = (segs[i].b1 - segs[i].b0) * TPB;
          if (H.id === 'cl_hold') notes.push({ tick: t0, len: Math.min(L, 36), midi: line(i) });
          else if (H.id === 'cl_dots') { notes.push({ tick: t0, len: 12, midi: line(i) }); if (L >= 24) notes.push({ tick: t0 + 12, len: 12, midi: fifth(i) }); }
          else if (L >= 48) [third(i), fifth(i), line(i), fifth(i)].forEach((m, j) => notes.push({ tick: t0 + j * 12, len: 12, midi: m }));
          else [third(i), line(i)].forEach((m, j) => notes.push({ tick: t0 + j * Math.floor(L / 2), len: Math.floor(L / 2), midi: m }));
        }
        if (notes.some((q) => q.midi < LO || q.midi > HI)) continue;
        return { id: H.id, mode: 'cliche', notes, land: segs[n] || at(segs[n - 1].b1).chord.symbol !== segs[n - 1].chord.symbol ? { tick: segs[n - 1].b1 * TPB, how: 'near' } : null };
      }
      return null;
    }
    // 빌려 온 코드: a 뒤 한 마디 반 안에서 끝나는, 키 밖의 음이 든 코드 (도미넌트7 세컨더리는 뺀다)
    function borrowSpot(a, list) {
      const bA = Math.floor(a / TPB);
      for (let b = bA + 1; b <= bA + 10; b++) {
        if (!at(b).start || at(b).chord.symbol === at(b - 1).chord.symbol) continue;
        const g = segAt(b - 1);
        const hk = homeKey(b);
        const inK = keyPcs(hk);
        const outs = g.chord.tones.filter((q) => !inK.has(mod(q.pc, 12)));
        if (!outs.length) continue;
        if (DOM.has(g.chord.quality) && SECDOMS.some((h) => isSecDom(g.chord, hk, h.deg))) continue;
        if (g.chord.rootPc === at(b).chord.rootPc || g.chord.rootPc === at(g.b0 - 1).chord.rootPc) continue; // 근음이 같은 코드 사이(라인 클리셰)는 뺀다
        const end = b * TPB;
        if (end - a > BAR * 1.5 + 2 * TPB) return null;
        const ins = g.chord.tones.filter((q) => inK.has(mod(q.pc, 12)));
        const ref = st.last != null ? st.last : st.center;
        const fits = list.filter((h) => (h.kind === 'pass' ? ins.length > 0 : true));
        const H = weighted(rng, fits.map((h) => [h, h.w]));
        const X = nearTo(outs[outs.length - 1].pc, ref); // 키 밖의 음 (여럿이면 높은 도수 쪽: 대개 그 코드의 색)
        const notes = [];
        let how = 'near';
        const put = (ms, lens) => { let t = end - lens.reduce((p, q) => p + q, 0) * 6; ms.forEach((m, i) => { notes.push({ tick: t, len: lens[i] * 6, midi: m }); t += lens[i] * 6; }); };
        if (H.id === 'bw_show_hold') { put([X], [4]); how = 'half'; }
        else if (H.id === 'bw_show_arp') { const up = []; let m = X; for (let i = 0; i < 2; i++) { m = ctAbove(g.chord, m); up.unshift(m); } put(up.concat([X]), [1, 1, 2]); how = 'half'; }
        else { const I = nearTo(ins[ins.length - 1].pc, ref); if (H.id === 'bw_pass_hold') put([I], [4]); else { const J = ins.length > 1 ? nearTo(ins[0].pc, I - 4) : I - 12 >= LO ? I - 12 : I + 12; put([J, I, J], [1, 1, 2]); } }
        if (notes[0].tick < a || notes[0].tick < g.b0 * TPB || notes.some((q) => q.midi == null || q.midi < LO || q.midi > HI)) continue;
        return { id: H.id, mode: 'borrow', notes, land: { tick: end, how } };
      }
      return null;
    }
    // 릴레이티드 투: 한 마디짜리 마이너7 다음에 한 마디짜리 세컨더리 도미넌트(근음이 5도 아래)가 오는 자리. 투의 끝 · 도미넌트 한 마디
    function rel2Spot(a, list) {
      const bA = Math.ceil(a / TPB);
      for (let b = bA; b <= bA + 6; b++) {
        if (!at(b).start || at(b).chord.symbol === at(b - 1).chord.symbol) continue;
        const V = segAt(b); const ii = segAt(b - 1);
        if (V.b0 !== b || V.b1 - V.b0 !== 4 || ii.b1 - ii.b0 < 4) continue;
        if (!DOM.has(V.chord.quality) || !REL2.has(ii.chord.quality) || mod(ii.chord.rootPc - V.chord.rootPc, 12) !== 7) continue;
        if (!SECDOMS.some((h) => isSecDom(V.chord, homeKey(b), h.deg))) continue; // 키의 V7 앞의 ii는 평소의 투 파이브: 여기서는 세컨더리만
        const H = weighted(rng, list.map((h) => [h, h.w]));
        const n0 = H.notes.filter((x) => x[0] === 0).reduce((p, q) => p + q[2], 0);
        let t = b * TPB - n0 * 6;
        if (t < a || t < ii.b0 * TPB) continue;
        const roots = [ii.chord.rootPc, V.chord.rootPc];
        let prev = st.last != null ? st.last : st.center;
        const notes = H.notes.map(([c, semi, l8]) => { const m = nearTo(roots[c] + semi, prev); prev = m; const q = { tick: t, len: l8 * 6, midi: m }; t += l8 * 6; return q; });
        if (t !== V.b1 * TPB) continue;
        return { id: H.id, mode: 'rel2', notes, land: { tick: V.b1 * TPB, how: H.land } };
      }
      return null;
    }
    // 자리 습관을 내놓는다: 음마다 그 박의 코드로 종류를 매기고, 끝 음을 붙이고, 스케일 밖 음이 반음으로 안 풀리면 그만둔다
    function emit(spec, sty, P, th) {
      const t00 = spec.notes[0].tick;
      const dt0 = t00 - Math.floor(t00 / BAR) * BAR;
      const notes = spec.notes.map((q) => { const c = contextOf({ tick: q.tick, len: q.len, dt: 0, lenD: q.len }, at); const cc = at(Math.floor(q.tick / TPB)); return { tick: q.tick, len: q.len, dt: dt0 + (q.tick - t00), midi: q.midi, strong: false, kind: kindOf(cc.chord, cc.key, q.midi), chord: cc.chord.symbol, straight: false, ch: cc.chord, key: cc.key, _c: c }; });
      notes.forEach((x) => { delete x._c; });
      if (spec.land) {
        const z = notes[notes.length - 1].midi;
        const nc = at(Math.floor(spec.land.tick / TPB));
        const okN = (m) => m >= LO && m <= HI && ['chord', 'tension'].includes(kindOf(nc.chord, nc.key, m));
        let m = null;
        if (spec.land.how === 'up1' && okN(z + 1)) m = z + 1;
        if (spec.land.how === 'down') m = [z - 1, z - 2].find((q) => okN(q) && roleOf(nc.chord, q)) || null;
        if (spec.land.how === 'half') m = [z - 1, z + 1].find((q) => okN(q)) || null;
        const land = m != null ? { tick: spec.land.tick, len: 18, dt: dt0 + (spec.land.tick - t00), midi: m, strong: true, kind: kindOf(nc.chord, nc.key, m), chord: nc.chord.symbol, straight: false, ch: nc.chord, key: nc.key } : landNote(z, spec.land.tick, dt0 + (spec.land.tick - t00), rng);
        if (land) { land.len = 18; notes.push(land); }
      }
      for (let i = 0; i < notes.length; i++) {
        if (i && notes[i].tick < notes[i - 1].tick + notes[i - 1].len) return false;
        if (notes[i].kind === 'out' && !(notes[i + 1] && Math.abs(notes[i + 1].midi - notes[i].midi) === 1)) return false;
      }
      notes.forEach((x, i) => { x.strong = (i === 0 || i === notes.length - 1) && ['chord', 'tension'].includes(x.kind); });
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((p, q) => p + q.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, ctx: spec.id };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: spec.mode, shape: null, keep, sty, P, th: th || null, verbatim: true });
      return true;
    }
    /* a 틱 뒤 한 마디 반 안에서 끝나는(다음 코드로 넘어가는) 세컨더리 도미넌트 → { b0(그 코드가 시작하는 박), b1(다음 코드의 첫 박), chord, key, list(그 차수의 켜 둔 습관) } 또는 null */
    function secSpot(a, secs) {
      const bA = Math.floor(a / TPB);
      for (let b = bA + 1; b <= bA + 10; b++) {
        if (!at(b).start) continue;
        const prev = at(b - 1);
        if (at(b).chord.symbol === prev.chord.symbol) continue;
        const list = secs.filter((h) => isSecDom(prev.chord, home ? home() : prev.key, h.deg));
        if (!list.length) continue;
        let b0 = b - 1;
        while (b0 > bA - 8 && at(b0 - 1).chord.symbol === prev.chord.symbol) b0--;
        if (b * TPB - a > BAR * 1.5 + 2 * TPB) return null;
        /* 꼬리표: 릴레이티드 투가 붙어 있나 (사용자, 12-11 아침: "릴레이트 투 있냐 없냐 보는 꼬리표가 필요할 거 같아"). 잴 수 있는 것으로:
         * 바로 앞 코드가 마이너7 계열이고 그 근음이 이 도미넌트의 근음보다 5도 위 (Em7 → A7).
         * 둘 다 두 박 안이면 투 파이브가 한 덩이로 지나가는 자리다: 도미넌트 혼자 티 내거나 넘기지 않고 코드 셀로 달리게 비켜 준다 (보사노바풍 7 · 8마디에서 세컨더리 습관이 끼어들어 달리기가 끊겼다) */
        const before = at(b0 - 1);
        let p0 = b0 - 1;
        while (p0 > b0 - 9 && at(p0 - 1).chord.symbol === before.chord.symbol) p0--;
        const rel = REL2.has(before.chord.quality) && mod(before.chord.rootPc - prev.chord.rootPc, 12) === 7;
        if (b - b0 <= 2 && b0 - p0 <= 2 && before.chord.symbol !== prev.chord.symbol) return null; // 짧은 코드가 이어지는 자리: 코드 셀의 몫
        return { b0, b1: b, chord: prev.chord, key: prev.key, list, rel };
      }
      return null;
    }
    // 세컨더리 도미넌트의 습관으로 치는 말: 공식의 음들을 그 코드의 끝에 맞춰 놓고, 다음 코드 첫 박에 내린다
    function planSec(sp, a, sty, P, th) {
      const end = sp.b1 * TPB;
      const fits = sp.list.filter((h) => { const n8 = h.notes.reduce((x, y) => x + y[1], 0); const t0 = end - n8 * 6; return t0 >= a && t0 >= sp.b0 * TPB; });
      if (!fits.length) return false;
      const H = weighted(rng, fits.map((h) => [h, h.w]));
      const from = st.last != null ? st.last : st.center;
      let R = 36 + mod(sp.chord.rootPc, 12);
      let best = null;
      for (; R <= HI; R += 12) { const ms = H.notes.map((x) => R + x[0]); if (ms.some((m) => m < LO || m > HI - 1)) continue; const c = Math.abs(ms[0] - from); if (!best || c < best.c) best = { ms, c }; }
      if (!best) return false;
      const notes = [];
      let t = end - H.notes.reduce((x, y) => x + y[1], 0) * 6;
      const dt0 = t - Math.floor(t / BAR) * BAR;
      const t00 = t;
      H.notes.forEach((x, i) => { const m = best.ms[i]; notes.push({ tick: t, len: x[1] * 6, dt: dt0 + (t - t00), midi: m, strong: false, kind: kindOf(sp.chord, sp.key, m), chord: sp.chord.symbol, straight: false, ch: sp.chord, key: sp.key }); t += x[1] * 6; });
      const z = best.ms[best.ms.length - 1];
      const nc = contextOf({ tick: end, len: 18, dt: dt0 + (end - t00), lenD: 18 }, at);
      const okN = (m) => m >= LO && m <= HI && ['chord', 'tension'].includes(kindOf(nc.chord, nc.key, m));
      let landM = null;
      if (H.land === 'up1' && okN(z + 1)) landM = z + 1;
      if (H.land === 'down') landM = [z - 1, z - 2].find((m) => okN(m) && roleOf(nc.chord, m)) || null;
      let land = landM != null ? { tick: end, len: 18, dt: dt0 + (end - t00), midi: landM, strong: true, kind: kindOf(nc.chord, nc.key, landM), chord: nc.chord.symbol, straight: false, ch: nc.chord, key: nc.key } : landNote(z, end, dt0 + (end - t00), rng);
      if (!land) return false;
      land.len = 18;
      notes.push(land);
      for (let i = 0; i < notes.length - 1; i++) if (notes[i].kind === 'out' && Math.abs(notes[i + 1].midi - notes[i].midi) !== 1) return false; // 스케일 밖 음이 안 풀리면 안 한다
      notes[0].strong = ['chord', 'tension'].includes(notes[0].kind);
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((x, y) => x + y.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, sec: H.id, rel: !!sp.rel };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: 'secdom', shape: null, keep, sty, P, th: th || null, verbatim: true });
      return true;
    }
    /* 곡의 마지막 코드가 토닉인가, 그리고 그 첫 박이 a 틱에서 반 박 ~ 한 마디 반 뒤인가 → { beat(마지막 코드가 시작하는 박), end(바퀴가 끝나는 박), chord, key } 또는 null.
     * 잴 수 있는 것만 본다: 한 바퀴(cycle)의 마지막 박의 코드, 그 근음이 키의 으뜸음인지 */
    function finalSpot(a) {
      const c0 = Math.floor(a / (cycle * TPB)) * cycle;
      for (const base of [c0, c0 + cycle]) {
        const end = base + cycle;
        const last = at(end - 1);
        if (mod(last.chord.rootPc - last.key.pc, 12) !== 0) return null;
        let b = end - 1;
        while (b > base && (!at(b).start || at(b - 1).chord.symbol === last.chord.symbol)) b--; // 토닉 코드가 시작하는 박 (같은 코드가 두 마디면 앞 마디의 첫 박)
        const d = b * TPB - a;
        if (d >= 12 && d <= BAR * 6) return { beat: b, end, chord: last.chord, key: last.key, soon: d <= BAR * 1.5 };
      }
      return null;
    }
    // 마무리 습관으로 치는 말: 1도음 앞에 공식의 음들을 8분음표로 (들어갈 자리가 모자라면 뒤쪽만), 1도음은 길게, 그 뒤는 바퀴가 끝날 때까지 쉰다
    function planFinal(fs, fins, a, sty, P, th) {
      const tick = fs.beat * TPB;
      const from = st.last != null ? st.last : st.center;
      let T = null;
      for (let q = 0; q <= 12 && T == null; q++) for (const m of [from - q, from + q]) if (m >= LO + 3 && m <= HI - 3 && mod(m, 12) === mod(fs.key.pc, 12)) { T = m; break; }
      if (T == null) return false;
      const ok = fins.map((h) => [h, endingPath(h, T, fs.chord, fs.key)]).filter((x) => x[1] && !(x[0].major && roleOf(fs.chord, T + 3) === 'third'));
      if (!ok.length) return false;
      const pick = weighted(rng, ok.map((x) => [x, x[0].w]));
      let path = pick[1];
      const room = Math.floor((tick - a) / 6);
      if (room < 2) return false;
      path = path.slice(Math.max(0, path.length - room));
      const notes = path.map((m0, i) => {
        const t = tick - (path.length - i) * 6;
        const c = contextOf({ tick: t, len: 6, dt: 0, lenD: 6 }, at);
        let m = m0;
        const nx = i + 1 < path.length ? path[i + 1] : T;
        if (kindOf(c.chord, c.key, m) === 'out' && Math.abs(nx - m) !== 1) { const q = [1, -1].find((x) => kindOf(c.chord, c.key, m + x) !== 'out'); if (q != null) m += q; } // 치고 들어가는 자리의 코드(대개 V)에서 스케일 밖이면 옆 음으로
        return { tick: t, len: 6, dt: t - Math.floor((tick - path.length * 6) / BAR) * BAR, midi: m, strong: false, kind: kindOf(c.chord, c.key, m), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key };
      });
      const hold = Math.max(18, Math.min(4 * TPB, (fs.end - fs.beat) * TPB - 6)); // 1도음: 네 박까지 길게
      notes.push({ tick, len: hold, dt: notes[0].dt + (tick - notes[0].tick), midi: T, strong: true, kind: kindOf(fs.chord, fs.key, T), chord: fs.chord.symbol, straight: false, ch: fs.chord, key: fs.key });
      notes[0].strong = ['chord', 'tension'].includes(notes[0].kind);
      st.center = Math.max(LO + 7, Math.min(HI - 7, T));
      st.lastFinal = tick;
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, rest: Math.max(0, fs.end * TPB - (tick + hold)), fin: pick[0].id };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: 'final', shape: null, keep, sty, P, th: th || null, verbatim: true });
      return true;
    }
    // 끝에 찍는 점: tick에서 길게 끄는 코드톤 (타겟음 가운데 코드톤, 없으면 근음 · 3도 · 5도. 앞 음에서 가까운 것). 못 찾으면 null
    function landNote(from, tick, dt, rng2) {
      const len = 24 + 6 * Math.floor(rng2() * 3);
      const c = contextOf({ tick, len, dt, lenD: len }, at);
      const tg = (KN.targets || []).map((x) => (x === 'R' ? '1' : String(x))).filter((x) => ['1', '3', '5', '7'].includes(x));
      const want = new Set(tg.length ? tg : ['1', '3', '5']);
      for (const pass of [0, 1]) for (let q = 1; q <= 7; q++) for (const m of [from - q, from + q]) {
        if (m < LO || m > HI) continue;
        const role = roleOf(c.chord, m);
        if (role && (pass || want.has(ROLE_DEG[role]))) return { tick, len, dt, midi: m, strong: true, kind: kindOf(c.chord, c.key, m), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key };
      }
      return null;
    }
    // 테마 그대로 치는 말: 테마 프레이즈의 리듬 · 음 그대로 (머신의 음역으로 옥타브만). 세기 · 손 자리 · 주법은 다른 말과 같이
    function planTheme(ph, sty, P) {
      const b0 = Math.floor(ph[0].tick / BAR) * BAR;
      const notes = ph.map((x, i) => {
        const c = contextOf({ tick: x.tick, len: x.len, dt: x.tick - b0, lenD: x.len }, at);
        const midi = themeMidi(x.midi);
        return { tick: x.tick, len: x.len, dt: x.tick - b0, midi, strong: i === 0 || i === ph.length - 1 || x.len >= TPB, kind: kindOf(c.chord, c.key, midi), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key };
      });
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((a, x) => a + x.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'theme', run: 0, center: st.center };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: 'theme', shape: null, keep, sty, P, th: 'near', verbatim: true });
    }
    // 지은 말을 내놓는다: 세기 · 주법 · 손 자리 · 기록
    function finish(notes, { r, div, mode, shape, keep, sty, P, th, verbatim = false }) {
      if (st.cutAt != null && mode !== 'final') { // 마무리 자리를 넘어가는 음은 뺀다 (셋은 남을 때만)
        const kept = notes.filter((x) => x.tick + x.len <= st.cutAt);
        while (kept.length && kept[kept.length - 1].kind === 'out') kept.pop(); // 풀릴 음이 잘려 나간 스케일 밖 음은 같이 뺀다
        if (kept.length >= 3 && kept.length < notes.length) { notes.length = 0; kept.forEach((x) => notes.push(x)); const z = notes[notes.length - 1]; if (!['chord', 'tension'].includes(z.kind)) z.strong = false; }
      }
      st.cutAt = null;
      dynamics(verbatim ? notes : trim(notes, at), rng); // 테마 그대로: 끄는 음을 코드에 맞춰 자르지 않는다 (사용자가 적은 길이 그대로)
      if (sty && !KN.noTech) articulate(notes, sty.tech, at, div, rng); // 주법은 휴지통에 (12-10 밤, 사용자: "아직 얘 쓰는 건 역시 어색해"). 나중에 습관으로
      const hand = positionOf(notes, st.hand ? st.hand.lo : null); // 손 자리 (난수를 쓰지 않는다)
      notes.forEach((x, i) => { x.place = hand.places[i]; });
      st.hand = hand;
      notes.forEach((x) => st.queue.push(x));
      const first = notes[0];
      const lastN = notes[notes.length - 1];
      const gap = P ? first.tick - (st.free - (P.rest || 0)) : null; // 숨: 앞 말의 끝 음에서 (밀고 간 말 뒤에 쉬는 두 박도 숨이다)
      st.last = lastN.midi;
      st.free = lastN.tick + lastN.len + (keep.rest || 0); // 밀고 간 말은 점을 찍은 뒤 두 박 쉰다
      st.prev = Object.assign(keep, { notes });
      const bar = Math.floor(first.tick / BAR);
      const id = ++st.id;
      first.head = id; // 말의 첫 음: notesAt이 phrase(id) · span(말의 길이, 박)을 붙인다
      first.span = (lastN.tick + lastN.len - first.tick) / TPB;
      first.hand = { lo: hand.lo, hi: hand.hi, s0: hand.s0, s1: hand.s1, move: hand.move };
      st.log.push({ id, bar, bars: Math.floor(lastN.tick / BAR) - bar + 1, gap, masks: r.masks, div, mode, ctx: keep.ctx || null, sec: keep.sec || null, rel: !!keep.rel, fin: keep.fin || null, cell: keep.cell || null, push: keep.push || null, ending: keep.ending || null, theme: th || null, habit: keep.habit || null, habits: keep.habits || [], arp: !!keep.arpTalk, motif: r.motif, whole: r.whole, seq: r.seq, pickup: r.pickup, shape, trend: keep.trend, hand: first.hand, style: sty ? st.style : null, turn: !!sty && st.turn, why: sty && st.turn ? st.why : null, notes });
      st.turn = false;
      if (st.log.length > 200) st.log.shift();
    }
    function notesAt(beat, { swing = 0.5 } = {}) {
      st.now = beat;
      st.swing = swing;
      let guard = 0;
      while (beat * TPB + BAR >= st.free && guard++ < 16) planNext(); // 앞 말이 끝나기 한 마디 앞에서 다음 말을 짓는다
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
        const nx = st.queue[0];
        const t0 = pos(x.tick, x.straight);
        // 음의 끝: 다음 음이 시작하는 자리를 넘지 않는다 (스윙 8분 다음에 고르게 치는 16분 꾸밈이 오면, 스윙으로 센 끝이 다음 음의 시작보다 뒤다)
        const t1 = Math.min(pos(x.tick + x.len, x.straight), nx ? pos(nx.tick, nx.straight) : Infinity);
        const o = { beat: t0 - beat, dur: Math.max(0.1, (t1 - t0) * x.art), midi: x.midi, vel: x.vel };
        if (x.dyad != null) o.dyad = x.dyad;
        if (x.bend) o.bend = x.bend;
        if (x.slide) o.slide = x.slide;
        if (x.legato) o.legato = x.legato;
        if (x.place) o.place = x.place;
        if (x.head) { o.phrase = x.head; o.span = x.span; o.hand = x.hand; }
        out.push(o);
      }
      return out;
    }
    return { notesAt, get log() { return st.log; }, phrase: (id) => st.log.find((p) => p.id === id) || null };
  }

  TT.jam = { LO, HI, TPB, BAR, KNOB, COST, STYLES, HABITS, SECDOMS, CLICHES, BORROWS, REL2S, demoChords, demoPads, demoLens, FINALS, CHROMS, CELLS, cellNotes, ENDINGS, endingPath, MUSEUM, demo, seqFill, breath, barsOf, fastRate, ornRate, rhythm, riffRhythm, eventsOf, assign, assignRiff, trim, dynamics, layBackOf, songFeel, styleWeights, bluesify, articulate, positionOf, describe, create };
})(typeof window !== 'undefined' ? window : globalThis);
