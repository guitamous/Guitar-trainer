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
  const RSRC = () => (STUDY && STUDY.allBars && TT.jamData.swingAll ? TT.jamData.swingAll : TT.jamData.swing); // 공부 17차: 연주자 모드의 마디 리듬 표는 셋잇단 · 16분이 든 마디까지 센 것 (머신은 8분 칸뿐인 마디로 센 예전 표)
  const mod = (n, m) => ((n % m) + m) % m;

  /* 음역 (기본: 기타의 가운데 G3~G5). 손 자리를 고정하면(아래 boxOf) 말 하나를 짓는 동안만 그 박스에 맞춘 값을 덮어 끼운다 (planNext. KN과 같은 방식) */
  const LO0 = 55; // G3
  const HI0 = 79; // G5
  const MID0 = 66;
  let LO = LO0;
  let HI = HI0;
  let MID = MID0;
  /* 손 자리 고정 (12-12, 사용자: "파트너의 손자리가 대충어디가있는지 보여주는거 고정할수가 있으려나? … 내가 드래그해서 자리를 옮길 수있어"):
   *  말 하나를 짓는 동안의 박스 { lo 검지 프렛, mode, core 네 프렛 안에서 나는 음, wide 좌우 한 프렛까지 나는 음, min · max (wide의 끝), mid (core의 가운데) } 또는 null.
   *  mode — 'tight' 꽉: 음은 다 wide 안 (음역 = 박스), 센 음(타겟)은 core 안 / 'loose' 느슨: 센 음만 core 안, 나머지는 어디든 뻗었다 돌아온다 /
   *  'guide' 기준: 높이와 손이 박스 쪽으로 끌리기만 (센 음도 밖에서 나올 수 있다). 자유('free' · 없음)면 null: 예전과 똑같이 */
  let BOX = null;
  let VIEW = null; // 보이기만 하는 손 자리 (12-16 밤, 주문서: 연주자 모드의 손 자리는 지은 줄을 지판에 그 폼 안 자리로 짚어 보일 뿐, 음 고르기는 안 바꾼다)
  const BOX_MODES = ['tight', 'loose', 'guide'];
  function boxOf(h) {
    const FB = TT.fretboard;
    const lo = Math.max(1, Math.min(FB.MAX_FRET - 3, Math.round(h.lo) || 1));
    const core = new Set();
    const wide = new Set();
    for (let s = 1; s <= 6; s++) for (let f = lo - 1; f <= lo + 4; f++) { // 좌우 한 프렛 벌리기 (1프렛 자리면 개방현까지)
      if (f < 0 || f > FB.MAX_FRET) continue;
      const m = FB.midiAt(s, f);
      wide.add(m);
      if (f >= lo && f <= lo + 3) core.add(m);
    }
    const w = [...wide];
    // 가운데: 위쪽 네 줄(4번줄 검지 ~ 1번줄 새끼)의 가운데. 박스 여섯 줄의 가운데는 낮은 줄 쪽이라 (5~8프렛이면 B3), 실제 솔로처럼 위쪽 줄에 앉게 (E4 둘레)
    const mid = Math.round((FB.midiAt(4, lo) + FB.midiAt(1, lo + 3)) / 2);
    return { lo, mode: h.mode, core, wide, min: Math.min(...w), max: Math.max(...w), mid };
  }
  const inCore = (m) => !BOX || BOX.mode === 'guide' || BOX.core.has(m); // 센 음(타겟)이 앉아도 되는 음: 꽉 · 느슨이면 네 프렛 안
  const tightOut = (m) => !!BOX && BOX.mode === 'tight' && !BOX.wide.has(m); // 꽉인데 박스 · 폼에서 안 나는 음 (음역 안이어도: 잘린 폼의 빈 음)
  /* 1번 폼 통짜 (12-12 밤, 사용자가 박스로 쳐 본 뒤: "쳐보니까 어쩌면 대각선이 더 나을것같은데" → "1번폼이 딱 규칙이 그거야 도레 / 미파솔 / 라시 이렇게 3개의 줄로 해서
   *  같은규칙으로 이어붙힌거야 / 5번줄에서 시작하면 1번줄로 끝나고 / 6번줄에서 시작하면 2번줄로 끝나고 / 근데 그 위아래에 잘린 모양을 조금 더 가져가겠다 이거지").
   *  휴지통의 모양 상자(js/shapes.js) 1번을 여섯 줄 통짜로. shape '1-1' 6번줄에서 시작 · '1-2' 5번줄에서 시작. 2번 폼은 보류.
   *  메인 키(마이너 키면 나란한 메이저: A 마이너 = C 메이저 폼)의 도레를 시작 줄에, 미파솔을 다음 줄에, 라시를 그다음 줄에(같은 줄에 다음 옥타브의 도레가 붙는다) …
   *  그래서 줄마다 [라 시 도 레] · [미 파 솔]이 번갈아 온다 (시작 줄 아래 줄에는 아래 옥타브의 미파솔).
   *  키 밖의 음은 늘 ♭으로 본다 (사용자: "6b 음을 선택할떄 6b으로 봐서 라b 라 시 이렇게 조합할건지 5#으로 봐서 미파솔 솔#으로 조합할건지. 음 무조건 라b으로 가야겠다
   *  일단 고정해놓고 불편을 겪어봐야겠어"): 레♭ · 시♭ · 라♭은 라시도레 줄에, 미♭ · 솔♭은 미파솔 줄에, 그 음 바로 아래 칸.
   *  그러면 낮은 라♭부터 높은 솔까지 반음 하나 안 비고, 같은 음높이가 두 자리에 안 온다 (음이 정해지면 자리가 하나로 정해진다).
   *  자리는 키를 따라 저절로 (끌지 않는다): 15프렛 안에 더 많이 들어가는 옥타브로, 넘치는 칸은 잘린다 (cut).
   *  → boxOf와 같은 모양 { mode, core(폼의 키 음), wide(+ ♭ 음), min, max, mid, cells(음높이 → 자리), near(줄 → 폼의 가운데 프렛), rows(그릴 테두리), cut, shape, lo, hi } */
  const FORM_GROUPS = [{ nat: [-3, -1, 0, 2], flat: [-4, -2, 1] }, { nat: [4, 5, 7], flat: [3, 6] }]; // 라시도레 줄 · 미파솔 줄 (도에서 반음)
  const FORMS = new Map();
  function formOf(h, key) {
    const FB = TT.fretboard;
    const shape = h.shape === '1-2' ? '1-2' : '1-1';
    const K = mod((key && key.pc) || 0, 12) + (key && key.mode === 'minor' ? 3 : 0); // 마이너 키면 나란한 메이저의 도
    const id = `${shape}|${mod(K, 12)}|${h.mode}`;
    if (FORMS.has(id)) return FORMS.get(id);
    const s0 = shape === '1-1' ? 6 : 5;
    const build = (T) => { // T: 시작 줄의 도 (음높이)
      const cells = [];
      for (let s = 1; s <= 6; s++) {
        const g = s0 - s; // 시작 줄에서 몇 줄 위 (아래 줄이면 −1)
        const G = FORM_GROUPS[mod(g, 2)];
        const base = T + 12 * Math.floor(g / 2);
        const put = (o, nat) => { const m = base + o; const f = m - FB.midiAt(s, 0); cells.push({ string: s, fret: f, midi: m, nat }); };
        G.nat.forEach((o) => put(o, true));
        G.flat.forEach((o) => put(o, false));
      }
      return cells;
    };
    const on = (c) => c.fret >= 0 && c.fret <= FB.MAX_FRET;
    const r = mod(K - FB.midiAt(s0, 0), 12);
    const tries = [r, r + 12].map((f) => ({ T: FB.midiAt(s0, 0) + f, cells: build(FB.midiAt(s0, 0) + f) }));
    const pick = tries.reduce((a, b) => (b.cells.filter(on).length > a.cells.filter(on).length ? b : a));
    const all = pick.cells;
    const T = pick.T; // 시작 줄의 도 (조각 0의 도)
    const cells = all.filter(on);
    const nat = cells.filter((c) => c.nat);
    const core = new Set(nat.map((c) => c.midi));
    const wide = new Set(cells.map((c) => c.midi));
    const map = new Map(cells.map((c) => [c.midi, { string: c.string, fret: c.fret }]));
    const rows = [];
    const nearF = {};
    for (let s = 1; s <= 6; s++) {
      const fr = nat.filter((c) => c.string === s).map((c) => c.fret);
      if (!fr.length) continue;
      rows.push({ string: s, lo: Math.min(...fr), hi: Math.max(...fr) });
      nearF[s] = fr.reduce((a, b) => a + b, 0) / fr.length;
    }
    const near = (s) => (nearF[s] != null ? nearF[s] : Object.values(nearF).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(nearF).length));
    /* 음역(꽉): 폼이 지판 끝에 걸려 잘리면 가운데에 빠진 음이 생긴다 (E 메이저 1-1: 6 · 5번줄의 낮은 칸이 0프렛 밑이라 G♯2 · C♯3이 없다).
     * 키 음이 빠진 데서 끊어, 폼의 음이 가장 많이 이어진 덩이만 음역으로 (키 밖의 음만 빠진 데는 이어 본다: C 메이저 1-2의 A♭2처럼) */
    const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((x) => mod(K + x, 12)));
    let run = null;
    let cur = null;
    for (let m = Math.min(...wide); m <= Math.max(...wide) + 1; m++) {
      if (wide.has(m)) { if (!cur) cur = { lo: m, hi: m, n: 0 }; cur.hi = m; cur.n++; continue; }
      if (cur && (scale.has(mod(m, 12)) || m > Math.max(...wide))) { if (!run || cur.n > run.n) run = cur; cur = null; }
    }
    const w = [...wide].filter((m) => m >= run.lo && m <= run.hi);
    const up4 = nat.filter((c) => c.string <= 4).map((c) => c.midi); // 가운데: 위쪽 네 줄 (박스와 같은 생각: 실제 솔로처럼 위쪽 줄에 앉게)
    const mid = Math.round(((up4.length ? Math.max(Math.min(...up4), Math.min(...w)) : Math.min(...w)) + Math.max(...[...core].filter((m) => m <= Math.max(...w)))) / 2);
    const frets = cells.map((c) => c.fret);
    /* 조각 (12-12 밤, 사용자: "대략적인 손위치를 그 도~시로 약하게 조각내서 표시해줄래? 그건 따라다닐 수 있겠다"): 한 옥타브(도 ~ 시) = 세 줄.
     *  조각 u = 도레(시작 줄에서 2u줄 위) · 미파솔(그 위 줄) · 라시(그 위 줄, 같은 줄의 도레는 다음 조각). 음높이로는 T + 12u ~ T + 12u + 11 (♭ 음까지 그 조각)
     *  units: [{ u, rows: [{ string, lo, hi }] }] (지판 안의 칸만. 위아래 잘린 조각도) */
    const units = [];
    for (let u = -1; u <= 3; u++) {
      const parts = [[s0 - 2 * u, [0, 2]], [s0 - 2 * u - 1, [4, 5, 7]], [s0 - 2 * u - 2, [9, 11]]];
      const ur = [];
      parts.forEach(([st, offs]) => {
        if (st < 1 || st > 6) return;
        const fr = offs.map((o) => T + 12 * u + o - FB.midiAt(st, 0)).filter((x) => x >= 0 && x <= FB.MAX_FRET);
        if (fr.length) ur.push({ string: st, lo: Math.min(...fr), hi: Math.max(...fr) });
      });
      if (ur.length) units.push({ u, rows: ur });
    }
    const f = { mode: h.mode, shape, core, wide, min: Math.min(...w), max: Math.max(...w), mid, cells: map, near, rows, cut: cells.length < all.length, lo: Math.max(1, Math.min(...frets)), hi: Math.max(...frets), T, units };
    FORMS.set(id, f);
    return f;
  }
  const TPB = 12; // 한 박의 틱
  const BAR = 48; // 한 마디의 틱

  /* 손잡이: 들어 보고 고치는 숫자 (화면에는 없다. docs/jam.md '손잡이')
   *  귀로 맞춘 값이 아니라 처음 값이다. 실제 솔로의 숫자에서 얼마나 벗어날지를 여기서 정한다 */
  const KNOB = {
    formLean: { '1-1': 3, '1-2': -6 }, // 폼마다 말의 높이 무게 (반음, 12-13. 사용자: "6번줄폼에서는 저음이 바깥으로 삐져나가기떄문에 저음이 덜한게 좋아 / 반대로 5번줄폼에서는 구성상 저음이 더 풍부하고 … 고음이 간간히 1번줄에서 바깥으로 삐져나가야해서 난해해" → "2번은 좋은것같애"). 음역은 그대로 (폼 밖으로 나가는 음은 폼과 폼을 잇는 자리라 남긴다: "밖으로 나간건 폼과 폼의 연결점이 되어서 또 좋거든"). 6줄 폼은 가운데를 위로(저음 덜), 5줄 폼은 아래로(저음 더 · 고음 덜). 더 기울이려면 숫자를 키운다. C 키 ii–V–I에서 잰 것: 6줄 평균 66.2 → 67.9, 5줄 62.0 → 60.3 · 1번줄 밖 고음 3.4% → 1.2% (5줄은 원래 가운데가 낮아 −3으로는 거의 안 움직였다)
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
    repeatBars: 16, // 되풀이 줄이기: 윗 단위(문장 · 통째 릭 · 자리 습관)는 이만큼의 마디 안에 다시 쓰지 않는다 (단어는 그대로 되풀이해도 된다. 0이면 끈다)
                    // 사용자 (12-12): "로우레벨의 단어들은 반복할 수 있는데 상위레벨의 합쳐진 문장은 반복이 안되게끔 해볼까? 반복이 되어도 일정 텀을 두고 한다던지?"
    pickup: 0.3,   // 마디 앞 꾸밈 (22차, 아래 PICKUPS): 마디 첫 박의 센 음(타겟)마다 그 앞 한 박을 꾸밈으로 바꾸는 비율 (켜 둔 꾸밈이 있을 때)
    rules: 0.7,    // 플레이 규칙 (21차, 아래 RULES): 지어서 치는 말에 규칙을 얹는 비율 (켜 둔 규칙이 있을 때)
    rules2: 0.35,  // 규칙을 얹은 말에 다른 갈래의 규칙을 하나 더 얹는 비율
                   // 사용자 (12-12): "비슷비슷한거 양산해놓는것보다는 그건 정리를 하고 오히려 실시간(?) 플레이규칙을 다양하게해서 똑같은거도 다양하게 치면 그건 다르게 들릴것같은데"
    keylick: 0.3,  // 평이한 자리(메이저 키 · 키 안의 코드만)에서 키의 펜타 릭으로 치는 비율 (켜 둔 것이 있을 때)
    context: 0.75, // 라인 클리셰 · 빌려 온 코드 · 릴레이티드 투의 자리에서 그 습관으로 치는 비율 (켜 둔 것이 있을 때)
    secdom: 0.7,   // 세컨더리 도미넌트가 나오는 자리에서 그 차수의 습관(티 내기 · 넘기기)으로 치는 비율 (켜 둔 것이 있을 때)
    final: 0.9,    // 곡의 마지막 코드가 토닉일 때 마무리 습관으로 끝내는 비율의 위쪽 끝 (서른두 마디 넘게 안 끝냈을 때. 여덟 마디 안에는 0 · 열여섯 마디 안에는 ×0.4 · 서른두 마디 안에는 ×0.7)
    cellRun: 0.85, // 코드가 두 박 안에 바뀌는 자리가 이어지면(둘 넘게) 코드 셀로 달리는 비율 (켜 둔 코드 셀이 있을 때)
    ending: 0.65,  // 끝맺음 공식을 쓰는 말의 비율 (습관으로 꾸릴 때, 켜 둔 끝맺음이 있을 때. 밀고 가는 말 · 테마 그대로는 제 끝이 있어서 뺀다)
    pushFit: 1,    // 패턴 밀고 가기의 되풀이를 코드에 맞게 (12-12 밤, 사용자: "뻔뻔하게 말고 패턴이 반복되더라도 코드에 맞게 반복되는게 훨씬 듣기가 좋다"). 0이면 예전의 뻔뻔한 방식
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

  const weightedIdx = (ws, rng) => { const t = ws.reduce((x, y) => x + y, 0); let r = rng() * t; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; }; // 무게 목록에서 번호 하나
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
  // 씨앗이 있는 난수 (규칙은 주 난수와 따로 쓴다: 박물관에서 같은 말을 규칙 없이 · 규칙으로 견줘 들려주려고)
  const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  const ornRate = (bpm) => ({ trip: KN.orn * (bpm < 140 ? 0.1 : 0.06) * (KN.tripMul == null ? 1 : KN.tripMul), six: (bpm > 170 ? (STUDY && STUDY.ornFast ? lerp(STUDY.ornFast, bpm) : 0) : lerp([[90, 0.16], [120, 0.12], [150, 0.08], [170, 0.04]], bpm)) * KN.orn * (KN.sixMul == null ? 1 : KN.sixMul) }); // tripMul · sixMul: 공부 21차 (8 · 16분 섞기 칸) · ornFast: 27차 (♩170 넘게도 16분 꾸밈을 조금: 실제 14 ~ 16%, 기타라 반만)

  // ---------- 리듬 표 (jamdata.js → 고르기 좋은 모양으로. 한 번만 만든다) ----------
  const onsetsOf = (mask) => mask.split('x').length - 1;
  const firstStep = (mask) => mask.indexOf('x');
  const SPARSE = (mask) => Math.exp(-0.5 * Math.max(0, onsetsOf(mask) - 3)); // 노래하는 말: 음이 적은 마디 쪽으로
  const TABS = new Map(); // thin 값마다 따로 (말투마다 thin이 다르다)
  function tables() {
    const d = RSRC();
    const tk = (d === TT.jamData.swing ? '' : 'all|') + KN.thin;
    let TAB = TABS.get(tk);
    if (TAB) return TAB;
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
    TABS.set(tk, TAB);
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
    const d = RSRC();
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
  const shapeAt = (st, p) => (st.flip ? -1 : 1) * shapeRaw(st, p); // flip: 플레이 규칙 '거꾸로' (21차): 오르내림을 뒤집는다
  const shapeRaw = (st, p) => (st.shape === 'plan' ? lerp(st.pts, p) // 문장 틀이 정한 모양 (20차)
    : st.shape === 'rise' ? p * 2 - 1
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
    const id = chord.symbol + (chord.compTen ? '(' + chord.compTen + ')' : '') + '|' + key.pc + key.mode; // 컴핑이 붙인 텐션(compTen)이 있으면 다른 답 (12-13)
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
  const COST_BASE = {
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
  /* 공부 차수 (12-15 밤, study.js · docs/study.md '2차'): 실제 솔로와 견줘 고친 값. setStudy(null)이면 예전 그대로.
   *  cost: 위 COST를 덮어쓰는 값 · enter: 코드가 바뀌는 센 음으로 들어가는 앞 음이 반음 · 온음 옆이 아니면 더하는 값 · wordEnter: 그렇지 않게 끝나는 단어의 무게 몫 ·
   *  leadStrong: 센 음끼리 붙어 있을 때 코드가 바뀌는 음을 앞 음의 걸음 안에서 고르는 덤 · wide: 타겟음 '자동'일 때 3 · 7도 말고 앉는 음의 무게 { role 다른 코드톤, tension 9 · 11 · 13 } */
  let COST = COST_BASE;
  let STUDY = null;
  let PASS_DOWN = 0; // 공부 5 · 17 · 18차: 스케일 밖 음이 반음 아래로 풀리는 길의 덤 (말마다 빠르기에서: vocab.passDown이 [[bpm, 값]…]이면)
  function setStudy(r) { STUDY = r || null; COST = STUDY && STUDY.cost ? Object.assign({}, COST_BASE, STUDY.cost) : COST_BASE; }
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
    return { tick: e.tick, len: e.len, dt: e.dt, straight: !!e.straight, seq: !!e.seq, seqOff: e.seqOff || BAR, anchor: !!e.anchor, chord: c.chord, key: c.key, on, strong: onStrong || antStrong || e.lenD >= 18, midi: null };
  }
  /* 리듬에 음 채우기. events: [{ tick, len, dt, lenD, straight, seq }] → 같은 차례의 [{ tick, len, dt, midi, strong, kind, chord, straight }]
   *  at(beat) → { chord, key, start(이 박에서 코드가 시작), beatInBar }
   *  st: { center 말의 가운데 음높이, shape(+ trend · waves · phase), amp, arp 건너뛰는 기운(0~1), bop 반음 기운(0~1: 지나가는 반음 · 반음 접근 · 감싸기), last 앞 말의 끝 음,
   *        follow(답하는 말: dt → 겨냥할 음. 앞 말의 음을 옮긴 것), seqShift(앞 마디를 받는 마디가 옮겨 가는 반음), tight(받는 세기) } */
  /* 음마다 어느 습관(단어)에서 왔는지 (12-13, 손 모양 고치기: "멜로디마다 밑줄을 그어서 코드나 마디단위를 넘나들어도 그 통째로가 문장이긴하니까"):
   *  wd = { id(습관), n(이 습관이 한 번 쓰인 번호: 같은 n이 한 덩어리) }. 습관이 채운 음과 통째로 치는 릭의 음에 붙는다. 센 음 · 그냥 잇는 음은 없음 */
  let WD_SEQ = 0;
  const wdTag = (id) => ({ id, n: ++WD_SEQ });
  /* 손 모양 열쇠: 습관 + 첫 음이 코드에서 몇 도(반음) + 첫 음에서 센 음 차례. 같은 습관이라도 다른 도수에서 시작하면 다른 열쇠 (사용자: "3연음 하기 방법이 1도음에서하기 2도음에서하기~7도음에서 하기 각각따로")
   *  손 모양 = [[줄, 첫 음 프렛에서 몇 프렛], …] (키 · 자리가 달라도 같은 모양으로 옮겨 짚는다) */
  const shapeKeyOf = (id, ms, root0) => `${id}|${mod(ms[0] - root0, 12)}|${ms.map((m) => m - ms[0]).join(',')}`;
  /* 문장 손 모양 (12-13, 사용자: "안녕하세요 라고 문장으로 나온다면 그건 6번폼에서는 딱 이렇게 치자 … 사용자가 편집해서 정정해준다면 그 규칙을 따라가게"):
   *  이어진 습관 덩어리 둘 넘게를 한 열쇠로 'S:' + 습관들 + 첫 음 도수 + 음 차례. 문장이 맞으면 문장 → 아니면 습관 하나씩 */
  const sentKeyOf = (ids, ms, root0) => `S:${ids.join('+')}|${mod(ms[0] - root0, 12)}|${ms.map((m) => m - ms[0]).join(',')}`;
  /* 열쇠 찾기 (12-13, 사용자: "아무리 폼을 바꿔도 해당 습관 나올때 리셋되네" · "저장 분명히 했는데"): 같은 릭이라도 코드가 바뀌면 첫 음의 도수가 달라 열쇠가 갈렸다
   *  (키의 펜타 무늬 하나가 C · G7 · Dm7 위에서 열쇠 셋). 손 모양은 첫 음에서 몇 프렛으로 저장해 어디로든 옮겨 짚을 수 있으니,
   *  도수까지 같은 열쇠가 없으면 습관 + 음 차례가 같은 것으로 찾는다. obj: { 열쇠: 값 } → 값 (없으면 undefined) */
  /* 옥타브 (12-13): 한때 옥타브마다 따로 저장했다가 (…|o5), 쳐 보고 사용자: "옥타브달라도 일단 같은 모양으로 일단은 가주는게 맞는것같네 … 1번줄에서 옆으로 밀기 6번줄에서 옆으로 밀기만 잘 되면 같은모양이면 되겠는데"
   *  → 다시 하나로 (옥타브 없이 저장). 다른 옥타브에서는 placeBy가 모양을 줄째 옮기고 끝 줄 밖 음은 옆으로 민다. 예전에 옥타브를 붙여 저장한 것도 그대로 찾는다 */
  const octKey = (k, m0) => `${k}|o${Math.floor(m0 / 12)}`;
  const baseKey = (k) => k.split('|').slice(0, 3).join('|');
  const looseOf = (k) => { const a = k.split('|'); return a.length >= 3 ? `${a[0]}|${a[2]}` : k; }; // 도수 · 옥타브를 빼고 습관 + 음 차례
  const LOOSE = new WeakMap();
  function keyFind(obj, k, m0 = null) {
    if (!obj) return undefined;
    let m = null;
    const loose = (x) => { if (!m) { m = LOOSE.get(obj); if (!m) { m = new Map(); Object.keys(obj).forEach((y) => { const l = looseOf(y); if (!m.has(l)) m.set(l, obj[y]); }); LOOSE.set(obj, m); } } return m.get(looseOf(x)); };
    if (m0 != null) { const ko = octKey(k, m0); if (obj[ko] !== undefined) return obj[ko]; const v = loose(ko); if (v !== undefined) return v; } // 이 옥타브에 저장한 것
    if (obj[k] !== undefined) return obj[k];
    return loose(k); // 옥타브 없이 저장한 예전 것
  }
  /* 저장한 모양을 이 음들에 놓아 본다 (못 짚으면 null).
   *  ① 같은 줄들 그대로 (프렛만 옮김) ② 안 되면(다른 옥타브라 지판 밖) 모양을 줄째 옮긴다: 줄마다 같은 만큼 위 · 아래 줄로, 프렛은 그 음이 나는 자리.
   *     1번줄 위 · 6번줄 아래로 넘치는 음은 끝 줄에서 옆으로 민다 (12-13, 사용자: "1번줄 위에 얇은줄이 더 있어야하지만 걔는 걔대로 옆으로 밀면 되니까").
   *     옮긴 것 가운데 프렛 모양이 저장한 것과 가장 닮은 것 (옆으로 민 음이 적을수록) */
  function placeBy(sv, ms) {
    const FBd = TT.fretboard;
    const direct = placeDirect(sv, ms);
    if (direct) return direct;
    let best = null;
    let bc = Infinity;
    [-2, 2, -3, 3, -1, 1, -4, 4, -5, 5].forEach((ds) => {
      let pushed = 0;
      const pl = sv.map((v, j) => {
        let st = v[0] + ds;
        if (st < 1 || st > 6) { st = Math.max(1, Math.min(6, st)); pushed++; }
        return { string: st, fret: ms[j] - FBd.midiAt(st, 0) };
      });
      if (!pl.every((p) => p.fret >= 0 && p.fret <= FBd.MAX_FRET)) return;
      const c = pl.reduce((a, p, j) => a + Math.abs((p.fret - pl[0].fret) - (v1(sv[j]) - v1(sv[0]))), 0) + pushed * 2 + Math.abs(ds) * 0.1;
      if (c < bc) { bc = c; best = pl; }
    });
    return best;
  }
  const v1 = (v) => v[1];
  function placeDirect(sv, ms) {
    const FBd = TT.fretboard;
    const f0 = ms[0] - FBd.midiAt(sv[0][0], 0);
    const pl = sv.map((v) => ({ string: v[0], fret: f0 + v[1] }));
    return pl.every((p, j) => p.fret >= 0 && p.fret <= FBd.MAX_FRET && FBd.midiAt(p.string, p.fret) === ms[j]) ? pl : null;
  }
  function applyShapes(notes, shapes) {
    if (!shapes) return;
    const FBd = TT.fretboard;
    const groups = new Map();
    notes.forEach((x, i) => { if (x.wd) { if (!groups.has(x.wd.n)) groups.set(x.wd.n, []); groups.get(x.wd.n).push(i); } });
    const G = [...groups.values()].sort((p, q) => p[0] - q[0]);
    const done = new Set();
    for (let i = 0; i < G.length; i++) { // 긴 문장부터 (넷 · 셋 · 둘)
      for (let len = Math.min(4, G.length - i); len >= 2; len--) {
        const part = G.slice(i, i + len);
        const idx = [].concat(...part);
        const ns = idx.map((k) => notes[k]);
        if (!ns[0].ch) continue;
        const sv = keyFind(shapes, sentKeyOf(part.map((g) => notes[g[0]].wd.id), ns.map((x) => x.midi), ns[0].ch.rootPc), ns[0].midi);
        const pl = sv && sv.length === ns.length ? placeBy(sv, ns.map((x) => x.midi)) : null;
        if (!pl) continue;
        idx.forEach((k, j) => { notes[k].place = pl[j]; notes[k].shaped = true; });
        part.forEach((g) => done.add(g));
        i += len - 1;
        break;
      }
    }
    groups.forEach((idx) => {
      if (done.has(idx)) return;
      const g = idx.map((i) => notes[i]);
      if (!g[0].ch) return;
      const sv = keyFind(shapes, shapeKeyOf(g[0].wd.id, g.map((x) => x.midi), g[0].ch.rootPc), g[0].midi);
      if (!sv || sv.length !== g.length) return;
      const pl = placeBy(sv, g.map((x) => x.midi)) || [];
      if (pl.length && pl.every((p, j) => p.fret >= 0 && p.fret <= FBd.MAX_FRET && FBd.midiAt(p.string, p.fret) === g[j].midi)) idx.forEach((i, j) => { notes[i].place = pl[j]; notes[i].shaped = true; });
    });
  }
  function assign(events, at, st, rng) {
    const n = events.length;
    if (!n) return [];
    const ev = events.map((e) => contextOf(e, at));
    ev.forEach((e, i) => { e.gap = i > 0 && e.tick > ev[i - 1].tick + ev[i - 1].len; }); // 쉬었다 들어가는 음
    if (st.seqPool || st.sentence) ev.forEach((e) => { e.strong = e.len >= (st.plaster ? 24 : 18); }); // 스케일 시퀀스로 치는 말: 뼈대를 성기게 (말의 처음 · 끝 · 코드가 바뀐 첫 음 · 길게 끄는 음만). 그래야 시퀀스가 두세 묶음 이어진다
    ev[0].strong = true;
    ev[n - 1].strong = true;
    for (let i = 1; i < n; i++) if (ev[i].chord.symbol !== ev[i - 1].chord.symbol || ev[i].anchor) ev[i].strong = true; // 코드가 바뀐 첫 음 · 조각의 첫 음 (규칙 '조각')
    /* 플레이 규칙 '두 코드에 한 번 앉기' (21차): 코드가 바뀐 첫 음을 하나 건너 하나만 센 자리로 (st.skip 1 · 2: 어느 쪽부터 건너뛸지).
     * 해결하는 자리(도미넌트 → 4도 위의 코드) · 길게 끄는 음 · 말의 끝은 늘 앉는다 (사용자와 정한 것: 타겟음은 지킨다) */
    if (st.skip) {
      let c = st.skip - 1;
      for (let i = 1; i < n - 1; i++) {
        if (ev[i].chord.symbol === ev[i - 1].chord.symbol) continue;
        c++;
        const res = DOM.has(ev[i - 1].chord.quality) && mod(ev[i].chord.rootPc - ev[i - 1].chord.rootPc, 12) === 5;
        if (c % 2 === 0 && !res && ev[i].len < 18 && !ev[i].anchor) { ev[i].strong = false; st.skipped = (st.skipped || 0) + 1; }
      }
    }
    // 받을 음: 답하는 말은 앞 말의 같은 자리 음(옮겨서), 앞 마디를 받는 마디는 앞 마디의 같은 자리 음(옮겨서). 조각을 되풀이하는 말은 앞 조각의 같은 자리 음 (seqOff: 앞 조각까지의 틱)
    const byDt = new Map(ev.map((e, i) => [e.dt, i]));
    const wantOf = (e) => {
      if (st.follow && st.follow.has(e.dt)) return st.follow.get(e.dt);
      if (e.seq && byDt.has(e.dt - e.seqOff)) { const m = ev[byDt.get(e.dt - e.seqOff)].midi; return m == null ? null : m + (st.seqShift || 0); }
      return null;
    };
    const clamp = (m) => Math.max(LO + 2, Math.min(HI - 2, m));
    const tight = st.tight || 1; // 받는 세기: 답하는 말 셋에 하나는 앞 말을 거의 그대로 옮긴다 (실제 변주의 24%는 걸음까지 똑같다)
    // 뼈대: 센 자리의 코드톤. 말의 모양을 따라 겨냥 높이를 두고, 가까우면서 구실이 좋은 음을 고른다
    const span = Math.max(1, ev[n - 1].tick - ev[0].tick);
    /* 손 자리 느슨 (12-12, 사용자: "타겟음은 4개 프렛안에서만 나오되, 어디든지 뻗어나갈 수 있다"): 말의 꼭대기(모양이 가장 높은 때)의 약한 음 하나를 '뻗는 자리'로 센 자리에 더한다.
     *  타겟이 아니라서 네 프렛에 묶지 않고, 겨냥을 모양의 1.6배로 잡는다: 박스 밖까지 올라갔다가 다음 타겟에서 박스로 돌아온다. 음이 여덟 넘는 말에서, 앞뒤가 센 자리가 아닌 곳에만 */
    if (BOX && BOX.mode === 'loose' && n >= 8 && !st.follow) {
      let bi = -1;
      let bv = 0.3;
      for (let i = 2; i < n - 2; i++) { if (ev[i].strong || ev[i - 1].strong || ev[i + 1].strong || wantOf(ev[i]) != null) continue; const v = shapeAt(st, (ev[i].tick - ev[0].tick) / span); if (v > bv) { bv = v; bi = i; } }
      if (bi > 0) { ev[bi].strong = true; ev[bi].reach = true; }
    }
    let prev = st.last;
    let weakBefore = 0;
    const strongIdx = ev.map((e, i) => (e.strong && i > 0 ? i : -1)).filter((i) => i > 0);
    // 말 하나에 한 번쯤 크게 뛴다 (4도~옥타브). 음이 몇 개뿐인 짧은 말은 덜 뛰고 겨냥 높이에 더 붙는다 (실제 솔로: 2~3음짜리 말의 음역 폭은 가운데 값이 4반음)
    const leapAt = !st.follow && strongIdx.length && rng() < COST.leapWish * (n <= 3 ? 0 : n <= 5 ? 0.4 : 1) ? strongIdx[Math.floor(rng() * strongIdx.length)] : -1;
    const wAim = n <= 3 ? 0.4 : n <= 5 ? 0.3 : 0.2;
    const G = KN.guide || 0; // 가이드톤에 붙는 정도
    const TG = st.tg || (KN.targets && KN.targets.length ? new Set(KN.targets.map((x) => (x === 'R' ? '1' : String(x)))) : null); // st.tg: 규칙 '앉는 음 바꾸기'가 고른 쪽 (켜 둔 타겟음 가운데 일부)
    const OUT = KN.out || 0; // 게이지 '붙음 ↔ 우주'의 우주 쪽 (0~1): 텐션 · 스케일 밖 반음이 는다 (밖의 음은 여전히 다음 음으로 반음 풀린다)
    ev.forEach((e, i) => {
      if (!e.strong) { weakBefore++; return; }
      const want = wantOf(e);
      const aim = clamp(want != null ? want : st.center + shapeAt(st, (e.tick - ev[0].tick) / span) * st.amp * (e.reach ? 1.6 : 1)); // reach: 느슨의 뻗는 자리
      const wA = want != null ? COST.followAim * tight : wAim;
      const end = i === n - 1;
      const changed = i > 0 && e.chord.symbol !== ev[i - 1].chord.symbol;
      const W = i === 0 ? W_FIRST : end ? W_END : W_STRONG;
      const wT = i === 0 ? W_TENSION.first : end ? W_TENSION.end : W_TENSION.strong;
      let best = null;
      let bs = -Infinity;
      // 손 자리 꽉: 센 음은 다 네 프렛 안 / 느슨: 타겟(말의 처음 · 끝 · 코드가 바뀐 첫 음 · 조각의 첫 음)만 네 프렛 안, 코드 안의 다른 센 음은 뻗어 나가도 된다
      const pin = BOX && BOX.mode !== 'guide' && (BOX.mode === 'tight' || i === 0 || end || changed || e.anchor);
      for (let m = LO; m <= HI; m++) {
        if (pin && !BOX.core.has(m)) continue; // 네 프렛에도 열두 음이 다 한 번은 있어서 늘 고를 음이 있다
        const role = roleOf(e.chord, m);
        let w;
        const gt = role === 'third' || role === 'seventh';
        if (role) w = (W[role] || 0.5) * (1 - G) + (gt ? (end && role === 'seventh' ? 0.8 : 1) : end && role === 'root' ? 0.8 : 0.55) * G;
        else if (kindOf(e.chord, e.key, m) === 'tension') w = wT * (1 - 0.6 * G) * (1 + 2.5 * OUT); // 우주 쪽이면 센 자리에도 텐션
        else continue;
        if (gt && (i === 0 || changed)) w += COST.guideAt * G; // 코드가 바뀐 첫 음 · 말의 첫 음은 3 · 7도로
        const TGe = st.tg || (e.chord.autoTgt ? new Set(e.chord.autoTgt) : TG); // 자동 타겟음: 그 칸의 코드에 붙어 온 도수(3 · 7 + 컴핑의 텐션) (12-13)
        if (TGe) { // 타겟음을 정했으면 (프리 모드의 타겟음 단추): 센 자리는 그 도수로. 다른 코드톤 · 텐션은 드물게
          const d = role ? ROLE_DEG[role] : String(TH().toneOf(e.chord, mod(m, 12), e.key).degree).replace(/[^0-9]/g, '');
          w = TGe.has(d) ? (st.tg ? 2.2 : 1) + (i === 0 || changed ? COST.guideAt : 0) : role ? 0.3 : 0.12; // 규칙 '앉는 음 바꾸기'로 한쪽만 고른 말은 그 도수로 확실히 (한 옥타브에 하나뿐이라 멀어도)
          if (STUDY && STUDY.wide && !st.tg && e.chord.autoTgt && !TGe.has(d)) w = role ? STUDY.wide.role : STUDY.wide.tension; // 공부 2차: 타겟음 '자동'이면 실제 솔로처럼 다른 코드톤 · 텐션에도 앉는다
        }
        if (STUDY && STUDY.endW && end && !st.tg && want == null) w = role ? (STUDY.endW[role] != null ? STUDY.endW[role] : 0.5) : STUDY.endW.tension; // 공부 3차: 말의 끝은 근음 · 3 · 5도 쪽 (실제 솔로의 끝 음: 근음 18 · 3도 17 · 5도 21 · 7도 8 · 텐션 19%)
        let s = w - wA * Math.abs(m - aim) + 0.6 * rng();
        if (BOX && BOX.mode === 'guide' && BOX.core.has(m)) s += 0.3; // 손 자리 기준: 박스 안의 음을 조금 더
        if (prev != null) {
          const d = Math.abs(m - prev);
          const free = e.gap || i === 0 || i === leapAt || want != null; // 쉬었다 들어가면 멀리 가도 된다
          const allow = free ? (n <= 3 ? 5 : n <= 5 ? 7 : 10) : Math.max(5, Math.min(9, 3 + 2 * weakBefore));
          s -= 0.3 * Math.max(0, d - allow) + (d > 12 ? 2 : 0);
          if (i === leapAt && d >= 5 && d <= 12) s += COST.leapBonus + (d >= 8 ? COST.leapWide : 0);
          if (i === 0 && st.join) s -= 0.8 * Math.max(0, d - st.join); // 음역 옮기기: 말의 첫 음은 앞 말 끝 음에서 4도 안으로 (말 안에서 새 높이로 옮겨 간다)
          if (d === 0) s -= weakBefore || e.gap ? COST.repSFree : COST.repS;
          if (changed && d >= 1 && d <= 2 && want == null && i !== leapAt) s += COST.lead * G * (st.far ? -3 : 1); // 코드가 바뀔 때 가까운 음으로 이어 간다 (7도 → 3도)
          if (STUDY && STUDY.leadStrong && (changed || (end && STUDY.leadEnd)) && !weakBefore && !e.gap && want == null && !st.far) s += d <= 2 ? STUDY.leadStrong : d <= 4 ? STUDY.leadStrong * 0.3 : 0; // 공부 2차: 바로 앞 음에서 걸어서 (3차: 말의 끝 음도)
          if (STUDY && STUDY.chgDown && changed && want == null && d >= 1 && d <= 4) s += (m < prev ? 1 : -1) * STUDY.chgDown; // 공부 24차: 코드가 바뀌는 센 음은 앞 센 음에서 한 칸 · 3도 아래로 (실제는 두 박 앞에서 내려 앉기 62 · 올라 30% ↔ 앱 39 · 54%: 7도 → 3도처럼 내려 풀린다). 뜀은 그대로 두어 음역이 가라앉지 않게
          if (st.far && changed && d >= 3 && d <= 9 && want == null) s += 0.6; // 규칙 '멀리 돌아 앉기': 가까운 타겟음 말고 건너편의 타겟음으로 (3도 ~ 6도 건너)
        }
        if (s > bs) { bs = s; best = m; }
      }
      e.midi = best;
      prev = best;
      weakBefore = 0;
    });
    // 살: 센 음 사이의 약한 음. 가장 싼 길을 고른다 (스케일 음 · 코드톤 · 지나가는 반음 · 센 음 앞의 반음 접근 · 감싸기)
    let a = 0;
    /* 기피 (12-13, 사용자: "5번폼에서 이 문장은 기피하기 6번폼에서 이 문장은 기피하기 해서 진짜 어거지로 쳐야하는 라인들은 아예 빼고"):
     *  KN.avoid = { 열쇠: true } (지금 손 자리 모양의 것). 습관 하나의 열쇠와, 이 말에서 앞에 쓴 습관 덩어리(셋까지)와 이은 문장 열쇠를 본다 */
    const grp = [];
    const avoidHit = (id, ms, root) => {
      if (!KN.avoid) return false;
      if (keyFind(KN.avoid, shapeKeyOf(id, ms, root))) return true;
      for (let len = 1; len <= Math.min(3, grp.length); len++) {
        const part = grp.slice(-len);
        if (keyFind(KN.avoid, sentKeyOf(part.map((g) => g.id).concat(id), [].concat(...part.map((g) => g.ms), ms), part[0].root))) return true;
      }
      return false;
    };
    // 공부 2차: 코드가 바뀌는 센 음 앞에서 걸어서 들어가지 않는 단어 · 시퀀스는 덜
    const enterW = (fill, T, b) => (STUDY && STUDY.wordEnter && fill.length && ev[b].chord.symbol !== ev[b - 1].chord.symbol && Math.abs(fill[fill.length - 1] - T) > 2 ? STUDY.wordEnter : 1);
    for (let b = 1; b < n; b++) {
      if (!ev[b].strong) continue;
      const k = b - a - 1;
      /* 자리에 맞는 습관 고르기 (12-10 밤, 사용자: "여기서 이걸 택할 게 아닌데?!? 하는 느낌은 있는데"): 켜 둔 시퀀스 습관마다 이 자리를 채워 보고 맞는 만큼 무게를 준다.
       *  - 길이: 묶음이 두 번은 들어가야 시퀀스로 들린다 (한 번뿐이면 0.45)
       *  - 들어가는 걸음: 앞의 센 음에서 시퀀스의 첫 음으로 한 칸이면 1 · 3도면 0.5 · 그보다 뛰면 0.12 (억지로 뛰어 들어가는 것을 줄인다)
       *  - 빠르기: 빠른 곡(♩150 넘게)에서는 묶음 안에서 4도 넘게 벌어지는 습관을 덜 (0.4)
       *  - 한 말 안에서는 앞 자리에서 쓴 습관을 다시 쓰는 쪽으로 (6배: 같은 무늬가 이어져야 말로 들린다) */
      let sq = null;
      /* 문장 틀 (20차): 이 자리의 구실(들어가기 · 고조 · 유지 · 맺음)을 말 안의 때로 정하고, 그 구실의 켜 둔 단어마다 자리를 채워 보고 맞는 것으로.
       * 그냥 잇기(fill null)를 뽑으면 아래의 가장 싼 길로, 길게 끌기('HOLD')면 앞의 센 음을 다음 센 음까지 끈다 */
      if (st.sentence && k > 0 && wantOf(ev[a + 1]) == null) {
        // 첫 자리는 틀의 첫 구실, 끝 자리는 틀의 끝 구실 (맺음으로 끝나는 틀은 꼭 맺음 단어로 끝난다). 가운데는 말 안의 때로
        const role = b === n - 1 ? st.sentence.last : a === 0 ? st.sentence.first : st.sentence.roleAt(((ev[a].tick + ev[b].tick) / 2 - ev[0].tick) / span);
        const S = ev[a].midi;
        const T = ev[b].midi;
        const c = ev[a + 1];
        const cand = [];
        (st.sentence.pools[role] || []).forEach((wd) => {
          if (k < wd.minK) return;
          const pref = ((st.sentence.prefer && st.sentence.prefer[role] && st.sentence.prefer[role][wd.id]) || 1) * (st.sentence.lastBars && role === 'close' && ENDINGS.some((h) => h.id === wd.id) ? 4 : 1) // 한 바퀴의 끝: 끝맺음 공식으로
            * (st.sentence.cool ? st.sentence.cool(role, wd.id) : 1); // 되풀이 줄이기: 같은 틀에서 최근에 이 구실로 쓴 단어는 덜
          if (wd.fill === null || wd.fill === 'HOLD') { cand.push([[wd, wd.fill], wd.w * pref]); return; }
          const fill = wd.fill(S, T, k, c.chord, c.key, rng);
          if (!fill || fill.length !== k || fill.some((m) => m == null || m < LO || m > HI || tightOut(m))) return;
          if (fill.some((m, j) => kindOf(ev[a + 1 + j].chord, ev[a + 1 + j].key, m) === 'out' && Math.abs((j + 1 < k ? fill[j + 1] : T) - m) !== 1)) return; // 스케일 밖 음은 다음 음으로 반음 풀려야 (코드가 바뀐 자리 포함)
          if (avoidHit(wd.id, fill.concat(T), c.chord.rootPc)) return; // 이 손 자리 모양에서 기피한 단어 · 문장
          const jump = Math.abs(fill[0] - S);
          cand.push([[wd, fill], wd.w * pref * (jump <= 2 ? 1 : jump <= 4 ? 0.5 : 0.12) * (wd === st.lastWord ? 4 : 1) * enterW(fill, T, b)]);
        });
        const pick = cand.length ? weighted(rng, cand) : null;
        const wd = pick ? pick[0] : null;
        (st.words = st.words || []).push({ role, id: wd ? wd.id : 'free' });
        if (wd) st.lastWord = wd;
        if (pick && pick[1] === 'HOLD') { for (let j = 1; j <= k; j++) ev[a + j].drop = true; ev[a].len = ev[b].tick - ev[a].tick; a = b; continue; }
        if (pick && Array.isArray(pick[1])) {
          sq = pick[1];
          st.lastWdId = wd.id;
          if (ENDINGS.some((h) => h.id === wd.id)) st.endUsed = wd.id;
          if (wd.id !== 'free' && wd.id !== 'arp') (st.used = st.used || []).push(wd.id);
        }
      } else if (st.seqPool && wantOf(ev[a + 1]) == null) {
        const cand = [];
        st.seqPool.forEach((h) => {
          if (k < (st.plaster ? Math.max(2, h.g) : Math.max(3, h.g))) return;
          const fill = h.fill ? h.fill(ev[a].midi, ev[b].midi, k, ev[a + 1].chord, ev[a + 1].key) : seqFill(ev[a].midi, ev[b].midi, k, ev[a + 1].chord, ev[a + 1].key, h, rng);
          if (!fill || fill.some(tightOut)) return; // 손 자리 꽉: 폼에서 안 나는 음이 든 채우기는 안 쓴다
          if (avoidHit(h.id, fill.concat(ev[b].midi), ev[a + 1].chord.rootPc)) return; // 기피
          const jump = Math.abs(fill[0] - ev[a].midi);
          const wide = h.offs ? Math.max(...h.offs) - Math.min(...h.offs) : 0;
          const ew = enterW(fill, ev[b].midi, b);
          cand.push([[h, fill], KNOB.fit ? h.w * (k >= 2 * h.g ? 1 : 0.45) * (jump <= 2 ? 1 : jump <= 4 ? 0.5 : 0.12) * (st.quick && wide >= 3 ? 0.4 : 1) * (h === st.lastHabit ? 6 : 1) * ew : h.w * ew]);
        });
        if (cand.length) { const c = weighted(rng, cand); sq = c[1]; st.lastHabit = c[0]; st.lastWdId = c[0].id; (st.used = st.used || []).push(c[0].id); }
      }
      if (sq) { const tag = st.lastWdId ? wdTag(st.lastWdId) : null; const land = tag && !ev[b].wd; sq.forEach((m, j) => { ev[a + 1 + j].midi = m; if (tag) ev[a + 1 + j].wd = tag; }); if (land) ev[b].wd = tag; if (tag) grp.push({ id: tag.id, ms: sq.concat(land ? [ev[b].midi] : []), root: ev[a + 1].chord.rootPc }); st.seqHits = (st.seqHits || 0) + 1; } // 습관이 내려앉는 타겟음도 그 습관 덩어리 (12-13: 손 모양은 '어디서 출발해 어디에 앉는지'까지)
      else if (k > 0) {
        const S = ev[a].midi;
        const T = ev[b].midi;
        const enterB = !!(STUDY && STUDY.enter && ev[b].chord.symbol !== ev[b - 1].chord.symbol); // 공부 2차
        const lo = Math.max(LO, Math.min(S, T) - 6);
        const hi = Math.min(HI, Math.max(S, T) + 6);
        const d0 = a > 0 ? S - ev[a - 1].midi : 0;
        let layer = [{ m: S, dir: Math.sign(d0), leap: Math.abs(d0) >= 5, out: false, c: 0, back: null }];
        for (let j = 1; j <= k; j++) {
          const e = ev[a + j];
          const lastOne = j === k;
          const want = wantOf(e);
          const fx = st.fix && st.fix.has(e.dt) ? st.fix.get(e.dt) : null;
          const nx = new Map();
          for (let m = lo; m <= hi; m++) {
            if (tightOut(m)) continue; // 손 자리 꽉: 박스 · 폼에서 안 나는 음은 안 고른다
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
            if (fx != null && m !== fx) node += 50; // 공부 16차: 앞 말의 처음을 받는 약한 음은 그 음으로 (그 음이 안 되는 자리면 가장 가까운 다른 음)
            if (STUDY && STUDY.vocab && j === k - 1 && m === T) node += STUDY.vocab.preT; // 공부 5차: 목표음 두 음 앞에서 목표음을 치고 옆 음으로 돌아 앉는 맴돌기 (실제의 3배)는 덜
            node += COST.jitter * rng();
            for (const p of layer) {
              const d = m - p.m;
              const ad = Math.abs(d);
              if (p.out && ad !== 1) continue; // 스케일 밖 음에서는 반음으로 나간다
              if (out && ad > 2) continue;     // 스케일 밖 음으로는 한 칸으로 들어간다
              const dir = Math.sign(d) || p.dir;
              let c = p.c + node + stepCost(ad, Math.sign(d), p, false, st, kind === 'chord');
              if (STUDY && STUDY.vocab && p.out && d === -1 && (!STUDY.vocab.downOnly || !p.back || p.back.m > p.m)) c -= Array.isArray(STUDY.vocab.passDown) ? PASS_DOWN : STUDY.vocab.passDown; // 공부 5차: 스케일 밖 음이 반음 아래로 풀리는 길 (비밥 음계의 지나가는 반음: 도 시 → 시♭)은 싸게. 17차 downOnly: 위에서 내려온 지나가는 음만 (옆 음을 쳤다 돌아오는 맴돌기는 싸게 하지 않는다)
              if (ad === 0 && p.back && p.back.m === m) c += COST.rep3;
              if (STUDY && STUDY.vocab && STUDY.vocab.ret && ad >= 1 && ad <= 2 && p.back && p.back.m === m) c += STUDY.vocab.ret; // 공부 21차: 한 음 건너 같은 음으로 돌아오기 (그냥 잇기의 맴돌기: 빽빽한 칸에서 실제의 두 배 넘게)
              if (lastOne && m === T && p.m === m) c += COST.rep3;
              if (lastOne) {
                c += stepCost(Math.abs(T - m), Math.sign(T - m), { dir, leap: ad >= 5 }, true, st, true);
                if (enterB && Math.abs(T - m) > 2) c += STUDY.enter * (Math.abs(T - m) <= 4 ? 0.6 : 1); // 공부 2차: 코드가 바뀌는 음으로는 걸어서 들어간다
                if (enterB && STUDY.enterUp && T - m >= 1 && T - m <= 2) c += STUDY.enterUp; // 공부 24차: 코드가 바뀌는 음으로 아래에서 한 칸 올라 들어가기는 덜 (실제 위 106 · 아래 81 ↔ 앱 93 · 171, 목표음 1000번에)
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
      if (!sq && k > 0) { const tag = wdTag('free'); const ms = []; for (let q = 1; q <= k; q++) if (!ev[a + q].wd) { ev[a + q].wd = tag; ms.push(ev[a + q].midi); } if (!ev[b].wd) { ev[b].wd = tag; ms.push(ev[b].midi); } if (ms.length) grp.push({ id: 'free', ms, root: ev[a + 1].chord.rootPc }); } // 그냥 잇기도 한 덩어리 (손 모양 고치기의 흐린 밑줄)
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
    return ev.filter((e) => !e.drop).map((e) => ({ tick: e.tick, len: e.len, dt: e.dt, midi: e.midi, strong: e.strong, kind: kindOf(e.chord, e.key, e.midi), chord: e.chord.symbol, straight: e.straight, ch: e.chord, key: e.key, wd: e.wd })); // drop: 길게 끌기로 빠진 음 · wd: 어느 습관에서 온 음
  }
  /* 공부 4차 (12-15 밤, docs/study.md '4차'): 말 자리 = 말 머리(말이 시작하는 마디. 3박 반 넘어 시작하면 당겨 시작한 것이라 다음 마디)에서 다음 말 머리까지 몇 마디.
   *  실제 재즈 솔로(Weimar 스윙 347개, 프레이즈 7,955개)는 같은 길이로 받는다: 이어진 두 자리가 같은 길이 27% (따로 뽑으면 17%), 1마디 다음 1마디 41% · 2마디 다음 2마디 36%.
   *  말은 자기 자리를 거의 다 쓰고 끝에서 1.6 ~ 2박 쉰다 (2마디 자리의 80%가 2마디에 걸친 말). 잼 파트너는 말 길이와 숨을 따로 뽑아 이 짝이 없었다 (같은 길이 20%).
   *  SL = STUDY.slots { first 처음 자리 무게, trans 앞 자리(1~8) → 다음 자리 무게 [1~8], span 자리마다 말이 걸치는 마디 무게, pickup 당겨 시작하는 몫 } */
  const headOf = (t, U = BAR) => Math.floor(t / U) + (mod(t, U) >= Math.round(U * 0.625) ? 1 : 0); // U: 자리의 단위 (틱, 27차: 느린 곡 반 마디 · 빠른 곡 한 마디 반)
  function pickSlot(SL, prevS, min, rng, calmL) {
    const row = (prevS && SL.trans[prevS]) || SL.first;
    const pairs = [];
    for (let S = Math.max(1, min); S <= 8; S++) {
      let w = row[S - 1] || 0;
      if (calmL === 0 && S === 1) w *= 0.25; // 잔잔: 짧게 말하고 쉬려면 자리가 두 마디는 돼야 (한 마디 자리는 드물게)
      if (calmL != null && SL.calmMaxS && S > SL.calmMaxS) w *= 0.15; // 6차: 잔잔 · 조금은 짧은 자리 (실제는 성긴 말도 뒤에 2.6박만 쉰다. 두 마디 넘게 쉬는 것 1.3%)
      if (w > 0) pairs.push([S, w]);
    }
    return pairs.length ? weighted(rng, pairs) : Math.max(1, min);
  }
  function pickSpan(SL, S, rng, calmL) {
    if (SL.calmFill && calmL != null) return S >= 3 ? S - 1 : S; // 6차: 잔잔 · 조금도 자리를 거의 채운다 (짧은 자리라 말이 짧다)
    if (calmL === 0) return Math.max(1, Math.round(S / 2)); // 4차: 잔잔: 자리의 절반만 말하고 쉰다 (두 마디 넘게 쉬는 게 실제의 15배라 6차에서 바꿈)
    if (calmL === 1) return Math.max(1, S - 1);             // 조금: 한 마디 덜 말한다
    const t = SL.span[S] || SL.span[8];
    return weighted(rng, Object.keys(t).map((k) => [Number(k), t[k]]));
  }
  /* 공부 3차 (12-15 밤, docs/study.md '3차'): 리듬 칸이 2분 · 4분 · 8분이면 말을 잘게 지은 뒤 박 자리마다 센 음 하나만 남긴다 (capBars).
   *  그러면 센 음 사이를 걸음으로 잇던 음이 빠져 남은 음끼리 뛴다 (2분 칸: 걸음 17% · 5반음 넘게 뜀 52% · 끝 음으로 뜀 52%, 실제 솔로는 걸음 58% · 끝으로 뜀 7%).
   *  남은 음의 자리(박)와 대강의 높이는 그대로 두고, 음만 다시 골라 노래처럼 잇는다: 걸음은 싸게 · 뜀은 비싸게 · 1 · 3박은 코드톤 쪽 · 끝 음은 근음 · 3 · 5도 쪽.
   *  첫 음은 그대로 (앞 말에서 이어 온 자리). P = STUDY.smooth { aim 원래 높이에서 멀어지는 값(반음마다), rep 같은 음, third 3도, leap 4 ~ 5도, wide 6도 넘게 } */
  function smoothLine(notes, P, L = 0) {
    const n = notes.length;
    if (n < 3 || notes.some((x) => !x.ch || !x.key || x.midi == null)) return false;
    const layers = [];
    for (let i = 0; i < n; i++) {
      const x = notes[i];
      const bib = Math.floor(mod(x.tick, BAR) / TPB);
      const strongPos = mod(x.tick, TPB) === 0 && (bib === 0 || bib === 2);
      const end = i === n - 1;
      const cand = [];
      const hold = i === 0 || x.echoed || (STUDY && STUDY.keepOut && (x.kind === 'out' || (i > 0 && notes[i - 1].kind === 'out'))); // 첫 음 · 앞 말의 처음을 받은 음(공부 16차)은 그대로. 18차 keepOut: 스케일 밖 음(반음 접근 · 지나가는 음)과 그 음이 풀리는 다음 음도 (다시 잇기가 8분 칸 말의 반음을 다 지웠다)
      for (let m = hold ? x.midi : Math.max(LO, x.midi - 7); m <= (hold ? x.midi : Math.min(HI, x.midi + 7)); m++) {
        if (tightOut(m)) continue;
        const kind = kindOf(x.ch, x.key, m);
        if (kind === 'out' && !hold) continue;
        let c = (Array.isArray(P.aim) ? P.aim[Math.min(P.aim.length - 1, L)] : P.aim) * Math.abs(m - x.midi); // 칸마다 원래 높이를 따르는 세기 (8분 칸은 원래 줄을 더 남긴다)
        c += kind === 'chord' ? 0 : kind === 'tension' ? (strongPos ? 0.45 : 0.1) : strongPos ? 1 : 0.3;
        if (end) { const r = roleOf(x.ch, m); c += r === 'root' || r === 'third' || r === 'fifth' ? 0 : r ? P.end7 : kind === 'tension' ? P.endT : 1.4; } // 끝 음: 실제 솔로도 다섯에 하나는 텐션으로 열어 둔다
        cand.push({ m, c });
      }
      if (!cand.length) return false;
      const gap = i > 0 && x.tick - (notes[i - 1].tick + notes[i - 1].len) >= TPB; // 쉬었다 들어가면 멀리 가도 된다
      const prev = layers[i - 1];
      layers.push(cand.map((q) => {
        if (!prev) return { m: q.m, c: q.c, back: null };
        let best = null;
        prev.forEach((p) => {
          const d = Math.abs(q.m - p.m);
          let t = d === 0 ? P.rep : d <= 2 ? 0 : d <= 4 ? P.third : d <= 7 ? P.leap : P.wide + 0.2 * (d - 7);
          if (p.back && d && q.m === p.back.m) t += P.ret || 0; // 5차: 한 음 건너 같은 음으로 돌아오기 (도 레 도: 목표음 둘레 맴돌기)는 비싸게 (다시 잇기가 실제의 3배로 만들었다)
          if (p.back && d && p.m !== p.back.m && Math.sign(q.m - p.m) !== Math.sign(p.m - p.back.m)) t += P.turn || 0; // 방향을 자꾸 바꾸지 않게 (실제는 같은 방향으로 두세 음)
          if (gap) t *= 0.5;
          const c = p.c + q.c + t;
          if (!best || c < best.c) best = { m: q.m, c, back: p };
        });
        return best;
      }));
    }
    let z = null;
    layers[n - 1].forEach((q) => { if (!z || q.c < z.c) z = q; });
    for (let i = n - 1; i >= 0; i--, z = z.back) { const x = notes[i]; if (x.midi !== z.m) { x.midi = z.m; x.kind = kindOf(x.ch, x.key, z.m); x.smoothed = true; } }
    return true;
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
  /* 19차 (12-12): 캡처(E7 릭)를 습관의 조합으로 풀고 없던 것만 (사용자가 정한 받는 방식: 분석 → 지금 있는 습관과 대조 → 없는 것만 새 습관).
   *  '곧게 달리기': 겹치는 묶음 없이 스케일을 한 칸씩 쭉 (캡처 1마디: B C♯ D E F♯ A = 5 6 ♭7 1 2 4). 페달 톤은 아래 PEDALS */
  HABITS.push({ id: 'run_scale', since: '19차 · 12-12', name: '스케일로 곧게 달리기 (5 6 ♭7 1 2 …)', offs: [0], w: 20 });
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
      if (m == null || m < LO || m > HI || tightOut(m)) return null;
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
    const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const sharpKey = key.mode === 'major' ? [2, 4, 7, 9, 11].includes(mod(key.pc, 12)) : [4, 6, 9, 11, 1].includes(mod(key.pc, 12)); // 샵이 붙는 키는 코드 이름도 샵으로 (A 키의 C♯m7)
    const n = (d) => (sharpKey ? SHARP : SEC_NM)[mod(key.pc + d, 12)];
    const KL = KEYLICKS.find((x) => x.id === id);
    if (KL) { const idx = []; KL.notes.forEach((x, i) => { if (x[0] != null) idx.push(i); }); return KL.pads.map(([d, q, at]) => [`${n(d)}${q}`, Math.max(0, idx.findIndex((i) => i >= at))]); }
    const PK = PICKUPS.find((x) => x.id === id);
    if (PK) return [[`${n(7)}7`, 0], [`${n(0)}${key.mode === 'minor' ? 'm7' : 'maj7'}`, 1 + PK.at.length]]; // 22차: V7(셋째 박의 음 하나 + 꾸밈) → I의 도
    if (id === 'cl_hold') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 1], [`${n(0)}m7`, 2], [`${n(0)}m6`, 3], [`${n(7)}7`, 4]];
    if (id === 'cl_pattern') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 4], [`${n(0)}m7`, 8], [`${n(0)}m6`, 12], [`${n(7)}7`, 16]];
    if (id === 'cl_dots') return [[`${n(0)}m`, 0], [`${n(0)}mMaj7`, 2], [`${n(0)}m7`, 4], [`${n(0)}m6`, 6], [`${n(7)}7`, 8]];
    if (BORROWS.some((x) => x.id === id)) return [[`${n(5)}m`, 0], [`${n(0)}`, ({ bw_show_hold: 1, bw_show_arp: 3, bw_pass_hold: 1, bw_pass_two: 3 })[id]]]; // iv → I (C 키: Fm → C)
    const r = REL2S.find((x) => x.id === id);
    if (r) return [[`${n(4)}m7`, 0], [`${n(9)}7`, r.notes.findIndex((x) => x[0] === 1)], [`${n(2)}m7`, r.notes.length]];
    return null;
  };
  // 그 예시의 음 길이 (8분음표 수. 끝 음은 빼고)
  const keyLens = (h) => { const out = []; h.notes.forEach((x) => { if (x[0] == null) out[out.length - 1] += x[1] / 2; else out.push(x[1] / 2); }); return out.slice(0, -1); }; // 16분 → 8분 단위. 쉼은 앞 음에 붙이고, 끝 음은 뺀다
  const demoLens = (id) => { const kl = KEYLICKS.find((x) => x.id === id); if (kl) return keyLens(kl);
    const pk = PICKUPS.find((x) => x.id === id);
    if (pk) { const ts = [24].concat(pk.at.map((o) => BAR + o), [BAR]); return ts.slice(1).map((t, i) => (t - ts[i]) / 6); } // 셋째 박의 음 하나, 꾸밈(16분 · 셋잇단), 도 (12-12 밤, 사용자: "의도한거보다는 긴것같은데" → 앞 음을 셋에서 하나로)
    const r = REL2S.find((x) => x.id === id); return r ? r.notes.map((x) => x[2]) : ({ cl_hold: [4, 4, 4, 4], cl_pattern: Array(16).fill(2), cl_dots: Array(8).fill(2), bw_show_hold: [4], bw_show_arp: [1, 1, 2], bw_pass_hold: [4], bw_pass_two: [1, 1, 2] })[id] || null; };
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
  /* 18차 (12-12): 키의 펜타 릭 — 사용자가 채보 악보의 캡처를 주며 "이렇게 캡쳐를 하면 릭을 어플화 시켜서 넣을 수 있어? … 나도 재료를 가져오는 걸 원한 거야".
   *  음을 그대로 옮긴 것이 아니라, 그 연주자가 한 일을 **키의 도수**로 읽어 적었다 (A 메이저의 DM7 · C♯m7 · Bm7 · F♯m7 위에서 코드톤이 아니라 키의 메이저 펜타로 친다).
   *  꼬리표: 메이저 키에서 키 안의 코드만 이어지는 자리 ('plain': 패턴 밀고 가기와 같은 자리).
   *  notes: [키의 으뜸음에서 반음(null = 쉼), 길이(16분음표 수), 주법] — 주법은 그 음에 묶여서만 들어온다 (docs/jam.md '주법 참고 목록': 낱개가 아니라 프레이즈째로).
   *    slide: 그 반음만큼 아래(−) · 위(+)에서 미끄러져 들어간다 (♭3 → 3 해머링도 이것으로) · bend: 반음 아래에서 밀어 올린다
   *  pickup: 참이면 마디 줄 앞에 맞춰 끝나고(끝 음이 다음 마디 첫 박), 거짓이면 마디 첫 박에서 시작한다
   *  pads: 박물관에서 깔 코드 [키에서 반음, 코드 종류, 그 코드가 시작하는 음 번호] (A 키면 캡처와 같은 진행) */
  const KEYLICKS = [
    { id: 'kp_run_up', since: '18차 · 12-12', w: 24, pickup: true, name: '키의 펜타: 달려 올라가 으뜸음에 (미 파 라 도 ♭미→미 솔 라 → 도~)',
      notes: [[4, 1], [5, 1], [9, 1], [12, 1], [16, 1, { slide: -1 }], [19, 1], [21, 1], [24, 8]], pads: [[7, '', 0], [5, 'maj7', 7]] },
    { id: 'kp_top_hold', since: '18차 · 12-12', w: 22, name: '키의 펜타: 꼭대기에서 ♭미 미 도 솔, 미끄러져 솔에 앉아 길게',
      notes: [[15, 1], [16, 1], [12, 1], [7, 1], [7, 14, { slide: -2 }]], pads: [[5, 'maj7', 0], [4, 'm7', 4]] },
    { id: 'kp_turn_hold', since: '18차 · 12-12', w: 22, name: '키의 펜타: 한 음을 아래로 돌고 와서 길게 (레 도 레~)',
      notes: [[2, 1, { slide: 1 }], [0, 1], [2, 14]], pads: [[2, 'm7', 0], [4, 'm7', 2]] },
    { id: 'kp_low_motif', since: '18차 · 12-12', w: 22, pickup: true, name: '키의 펜타: 으뜸음 둘레의 짧은 무늬 (솔 라 | 도 도 라 솔 · 도 레 미 · 솔~)',
      notes: [[-5, 1], [-3, 1], [0, 1], [0, 1], [-3, 1], [-5, 1], [0, 2], [2, 1], [4, 1], [null, 1], [-5, 3]], pads: [[4, 'm7', 0], [5, 'maj7', 2], [4, 'm7', 6]], lead: 2 },
    { id: 'kp_end', since: '18차 · 12-12', w: 20, name: '키의 펜타: 내려와 ♭미를 밀어 미로, 낮은 으뜸음에 (레 도 라 솔 도 ♭미↗미 → 도~)',
      notes: [[2, 1], [0, 1], [-3, 1], [-5, 1], [0, 1], [4, 1, { bend: -1 }], [-12, 8]], pads: [[2, 'm7', 0], [9, 'm7', 6]] },
  ];
  // 라인 클리셰의 '움직이는 음': 코드의 종류 → 근음에서 반음 (3화음은 앞뒤를 보고 정한다)
  const CLICHE_TONE = { mMaj7: 11, m7: 10, m6: 9, aug: 8, 6: 9, 7: 10, maj7: 11 };

  /* 19차 페달 톤 (12-12, 캡처 E7 릭에서): 아래 음 하나(페달)를 되풀이하고 위 음만 움직여 다음 센 음으로 들어간다.
   *  캡처: B F♯ A F♯ → G♯ (위 음 B · A가 스케일로 내려오고, 페달 F♯은 G♯의 한 칸 아래) · C♯ E C♯ D♯ D (페달 C♯ 위에서 E D♯ D가 반음으로 내려옴).
   *  fill(S, T, k): 끝에서 거꾸로 짠다. 페달 = 끝 음 T의 한 칸 아래 스케일 음. 스케일 밖 음은 늘 바로 다음 음으로 반음 풀린다 */
  const scaleLadder = (chord, key) => { const L = []; for (let m = LO - 14; m <= HI + 14; m++) if (kindOf(chord, key, m) !== 'out') L.push(m); return L; };
  const PEDALS = [
    { id: 'pd_scale', since: '19차 · 12-12', g: 4, w: 24, name: '페달 톤: 아래 음을 되풀이하며 위 음이 스케일로 내려오기 (시 파♯ 라 파♯ → 솔♯)',
      fill(S, T, k, chord, key) { // … U2 p U1 p → T
        if (k < 4) return null;
        const L = scaleLadder(chord, key);
        const i = L.indexOf(T);
        if (i < 1) return null;
        const p = L[i - 1];
        const out = [];
        for (let j = 0; j < k; j++) { const d = k - 1 - j; out.push(d % 2 === 0 ? p : L[i + (d + 1) / 2]); }
        return out.every((m) => m != null && m >= LO && m <= HI) && Math.abs(out[0] - S) <= 7 ? out : null;
      } },
    { id: 'pd_chrom', since: '19차 · 12-12', g: 5, w: 18, name: '페달 톤: 앉을 음을 되풀이하며 위 음이 반음으로 내려오기 (도♯ 미 도♯ 레♯ 레 → 도♯)',
      fill(S, T, k, chord, key) { // … T U3 T U2 U1 → T: 페달은 앉을 음 자신 (캡처 그대로), 끝의 두 위 음은 반음씩(T+2 · T+1), 그 위는 스케일
        if (k < 5) return null;
        const L = scaleLadder(chord, key);
        if (L.indexOf(T) < 0) return null;
        const p = T;
        const ups = [T + 1, T + 2];
        let x = T + 2;
        while (ups.length < k) { x = L.find((m) => m > x); if (x == null) return null; ups.push(x); }
        const out = [ups[1], ups[0]];
        let r = 2;
        while (out.length < k) { out.unshift(p); if (out.length < k) out.unshift(ups[r++]); }
        for (let j = 0; j < out.length; j++) if (kindOf(chord, key, out[j]) === 'out' && Math.abs((j + 1 < out.length ? out[j + 1] : T) - out[j]) !== 1) return null;
        return out.every((m) => m != null && m >= LO && m <= HI) && Math.abs(out[0] - S) <= 7 ? out : null;
      } },
  ];

  /* 22차 (12-12 밤): 마디 앞 꾸밈 — 마디 첫 박의 타겟음(센 음) 바로 앞 한 박을 빠른 음(16분 · 셋잇단) 둘~셋으로 바꿔 타겟에 미끄러져 들어간다.
   *  사용자: "마디 시작에서 보통 타겟음으로 갈때 정직하게 딱 타겟음부터 시작하지않고 꾸며가지고 마디 전부터 몇개의 음표 빠르게 들어가
   *          그런 유형들 만들어서 붙히면 훨씬 자연스러운 문장이 나올거야" → "일단 꾸밈부터 만들어주고 박물관에서 들어볼게"
   *  타겟음은 그대로 두고 그 앞 한 박만 바꾼다 (그 박에 음이 없었으면 채운다 · 말의 첫 음이면 앞으로 당겨 들어간다). 스케일 밖 음은 늘 다음 음으로 반음 풀린다.
   *  notes(T, sc, ct): T 타겟 · sc(k) 그 박의 코드 스케일로 T에서 k칸(위 +, 아래 −) · ct(k) 타겟 코드의 코드톤으로 T 아래 k번째 → 타겟 앞에 칠 음들 (차례대로)
   *  at: 마디 첫 박에서 몇 틱 앞에 치나 (한 박 12틱: 16분 3 · 셋잇단 4). 이름은 타겟이 도일 때 */
  const PICKUPS = [
    { id: 'pk_up', w: 26, name: '마디 앞 꾸밈: 스케일로 올라오기 (솔 라 시 → 도, 16분)', at: [-9, -6, -3], notes: (T, sc) => [sc(-3), sc(-2), sc(-1)] },
    { id: 'pk_down', w: 22, name: '마디 앞 꾸밈: 스케일로 내려오기 (파 미 레 → 도, 16분)', at: [-9, -6, -3], notes: (T, sc) => [sc(3), sc(2), sc(1)] },
    { id: 'pk_encl', w: 24, name: '마디 앞 꾸밈: 감싸기 (레 시 → 도, 16분)', at: [-6, -3], notes: (T, sc) => [sc(1), T - 1] },
    { id: 'pk_chrom', w: 18, name: '마디 앞 꾸밈: 반음으로 밀고 오기 (라 시♭ 시 → 도, 16분)', at: [-9, -6, -3], notes: (T) => [T - 3, T - 2, T - 1] },
    { id: 'pk_arp', w: 18, name: '마디 앞 꾸밈: 아르페지오로 튀어 오르기 (미 솔 시 → 도, 16분. 타겟 코드의 코드톤)', at: [-9, -6, -3], notes: (T, sc, ct) => [ct(3), ct(2), ct(1)] },
    { id: 'pk_turn', w: 16, name: '마디 앞 꾸밈: 셋잇단 돌기 (레 도 시 → 도)', at: [-12, -8, -4], notes: (T, sc) => [sc(1), T, T - 1] },
  ];
  PICKUPS.forEach((h) => { h.since = '22차 · 12-12'; });
  // 꾸밈의 음 (그 박의 코드 c와 타겟 코드 tc로). 음역 밖 · 스케일 밖 음이 안 풀리면 null
  function pickupNotes(H, T, c, tc) {
    const L = [];
    for (let m = T - 14; m <= T + 14; m++) if (m === T || kindOf(c.chord, c.key, m) !== 'out') L.push(m);
    const i = L.indexOf(T);
    const sc = (k) => L[i + k];
    const ct = (k) => { let m = T; for (let n = 0; n < k; n++) { m = ctBelow(tc, m); if (m == null) return null; } return m; };
    const ms = H.notes(T, sc, ct);
    if (ms.some((m) => m == null || m < LO || m > HI || tightOut(m))) return null;
    for (let j = 0; j < ms.length; j++) if (kindOf(c.chord, c.key, ms[j]) === 'out' && Math.abs((j + 1 < ms.length ? ms[j + 1] : T) - ms[j]) !== 1) return null;
    return ms;
  }
  // 박물관: 그 키의 V7(앞 세 박은 코드톤 4분음표) → I의 도. 꾸밈은 V7의 마지막 박
  const pickupDemoT = (key) => { let T = 60 + mod(key.pc, 12); if (T < 66) T += 12; return T; };

  /* 20차 (12-12): 문장 틀 — 단어(습관)에 구실을 달고, 말 하나를 구실의 차례(문장 틀)로 엮는다.
   *  사용자: "지금 습관들이 '단어'잖아. 우리는 단어를 랜덤하게 틀어 주는 느낌이고 … 습관 + 습관 조합을 잘 짜는 방법을 설계해 놓을 수는 없을까?
   *          만약에 그게 어렵다면 싹 걷어 내고 이렇게 릭을 추가하는 편이 나은 것 같기도 하고" → Claude가 설계를 내고 "좋아 … 작업 시작!!!"
   *  구실 넷: enter 들어가기 · rise 고조 · hold 유지 · close 맺음. 문장 틀 = 구실의 차례. 말 안의 때를 구실의 몫(ROLE_SHARE)으로 나누고,
   *  ① 뼈대(센 음)의 높낮이를 그 차례대로 (고조에서 올라가고 유지에서 머물고 맺음에서 내려온다: planPts) ② 센 음 사이 자리마다 그 구실의 단어를 고른다 (assign).
   *  맺음은 문장의 끝에서만 나와서, 몰아가다가 뜬금없이 끝내는 일이 없다 (12-10 밤의 숙제 '맺음 · 고조 · 유지').
   *  캡처를 받을 때마다 '없던 단어'와 함께 '그 연주의 문장 틀'을 하나씩 더한다 (src) */
  const ROLE_NAMES = { enter: '들어가기', rise: '고조', hold: '유지', close: '맺음' };
  const ROLE_SHARE = { enter: 0.15, rise: 0.45, hold: 0.3, close: 0.25 };
  const SENTENCES = [
    { id: 'sn_rise_close', since: '20차 · 12-12', w: 26, roles: ['rise', 'close'], name: '문장: 고조 → 맺음' },
    { id: 'sn_enter_rise_close', since: '20차 · 12-12', w: 24, roles: ['enter', 'rise', 'close'], name: '문장: 들어가기 → 고조 → 맺음' },
    { id: 'sn_rise_hold', since: '20차 · 12-12', w: 22, roles: ['rise', 'hold'], prefer: { hold: { hold_long: 4 } }, name: '문장: 고조 → 유지 (달려 올라가 앉아 길게)', src: '캡처 1 (A 메이저 펜타 릭)' },
    { id: 'sn_hold_rise_close', since: '20차 · 12-12', w: 18, roles: ['hold', 'rise', 'close'], name: '문장: 유지 → 고조 → 맺음' },
    { id: 'sn_full', since: '20차 · 12-12', w: 18, roles: ['enter', 'rise', 'hold', 'close'], name: '문장: 들어가기 → 고조 → 유지 → 맺음', src: '캡처 2 (E7 릭: ♭5 슬라이드 → 곧게 달리기 → 페달 톤 → 반음으로 내려와 ♭7)' },
  ];
  /* 23차 · 스윙 ① 어휘 (12-15 밤, docs/study.md '스윙 마스터 ① 어휘'): Weimar 스윙 솔로 347개에서 '박 위의 코드톤(목표음)으로 들어가는 길'을 모아
   *  잼 파트너(연주자 모드)와 견줬다 (1000번 앉을 때 몇 번). 실제 연주자는 자주 쓰는데 잼 파트너는 거의 안 쓰는 길만 단어로 (tools/study/wjwords.py).
   *  여러 연주자(40 ~ 63명)가 같이 쓰는 공용어라 곡의 음이 아니라 길의 모양만 적는다: toks(k) = 목표음 T 앞 k음, 'uN' 목표 코드의 음계 사다리에서 N칸 위 ·
   *  'dN' 아래 · 'u0' 같은 음 · 'h+1' · 'h-1' 다음 음의 반음 위 · 아래 (지나가는 반음: 다음 음으로 반음 풀린다).
   *  사용자: "사실 미디를 넣으면서 바란 이유가 그거야 여러 연주 공부하면서(?) 계속 디벨롭하는거" · "애초에 안녕하세요를 알면 대화가 되는데 ㅇ 이랑 ㅏ 랑 ㄴ 이랑 이런걸 넣은것같기도 하고"
   *  auto: 처음에는 꺼 둔다 (박물관에서 들어 보고 [쓰기]로 고른다) */
  const stepsTo = (k, ch) => [...Array(Math.max(0, k))].map((_, j) => ch + (k - j)); // 'u3','u2','u1' 처럼 목표음 쪽으로
  const SWINGW = [
    { id: 'sw_pass', since: '23차 · 12-15', w: 30, roles: ['close', 'enter'], src: '연주자 63명 · 실제 46번 ↔ 잼 7번 (목표음 1000번에)',
      name: '비밥 내려앉기: 걸어 내려오다 마지막에 반음 끼우기 (레 도 시 → 시♭)', toks: (k) => (k >= 2 && k <= 6 ? stepsTo(k - 1, 'u').concat(['h+1']) : null) },
    { id: 'sw_top', since: '23차 · 12-15', w: 22, roles: ['close'], src: '연주자 53명 · 실제 19번 ↔ 잼 4번',
      name: '반음 위에서 시작해 걸어 내려앉기 (라♭ · 솔 파 → 미)', toks: (k) => (k >= 3 && k <= 6 ? ['h+1'].concat(stepsTo(k - 1, 'u')) : null) },
    { id: 'sw_chrom', since: '23차 · 12-15', w: 18, roles: ['close', 'enter'], src: '연주자 50명 · 실제 12번 ↔ 잼 0.7번',
      name: '반음으로 흘러내려 앉기 (레 도♯ 도 시 → 시♭)', toks: (k) => ({ 3: ['h+1', 'u1', 'h+1'], 4: ['u2', 'h+1', 'u1', 'h+1'], 5: ['h+1', 'u2', 'h+1', 'u1', 'h+1'] })[k] || null },
    { id: 'sw_low', since: '23차 · 12-15', w: 20, roles: ['rise', 'enter'], src: '연주자 44 ~ 48명 · 실제 11번 ↔ 잼 4번',
      name: '반음 아래에서 걸어 올라 앉기 (시 · 도 레 → 미)', toks: (k) => (k >= 2 && k <= 5 ? ['h-1'].concat(stepsTo(k - 1, 'd')) : null) },
    { id: 'sw_rep', since: '23차 · 12-15', w: 12, roles: ['hold'], src: '연주자 50명 · 실제 12번 ↔ 잼 0.2번',
      name: '같은 음으로 말하기 (시♭ 시♭ → 시♭)', toks: (k) => (k >= 2 && k <= 4 ? Array(k).fill('u0') : null) },
  ];
  // 길 → 음 (끝 음 T에서 거꾸로). 지나가는 반음이 끼울 자리가 없으면(반음 사이) · 음역 밖 · 손 자리 밖 · 풀리지 않는 스케일 밖 음이면 null
  function tokPath(toks, T, chord, key) {
    if (!toks) return null;
    const lad = [];
    for (let m = T - 24; m <= T + 24; m++) if (kindOf(chord, key, m) !== 'out') lad.push(m);
    const ti = lad.indexOf(T);
    if (ti < 0) return null;
    const out = [];
    let nx = T;
    for (let j = toks.length - 1; j >= 0; j--) {
      const t = toks[j];
      const m = t[0] === 'h' ? nx + (t[1] === '+' ? 1 : -1) : lad[ti + (t[0] === 'u' ? 1 : -1) * Number(t.slice(1))];
      if (m == null || m < LO || m > HI || tightOut(m)) return null;
      out.unshift(m);
      nx = m;
    }
    for (let j = 0; j < out.length; j++) {
      const nxt = j + 1 < out.length ? out[j + 1] : T;
      if (out[j] === nxt && toks[j] !== 'u0') return null; // 반음 끼울 자리가 없다 (사다리가 이미 반음)
      if (j > 0 && out[j] === out[j - 1] && toks[j] !== 'u0') return null;
      if (kindOf(chord, key, out[j]) === 'out' && Math.abs(nxt - out[j]) !== 1) return null;
    }
    return out;
  }
  // 스윙 단어로 끝 음에: k음짜리 길이 없으면 짧은 길 앞을 스케일로 곧게 채운다
  function swFill(W, S, T, k, chord, key, rng) {
    for (let kk = Math.min(k, 6); kk >= 2; kk--) {
      const P = tokPath(W.toks(kk), T, chord, key);
      if (!P || Math.abs(P[0] - S) > 9) continue;
      if (kk === k) return P;
      const pre = seqFill(S, P[0], k - kk, chord, key, HABITS.find((h) => h.id === 'run_scale'), rng);
      if (pre) return pre.concat(P);
    }
    return null;
  }
  // 단어의 구실 (여럿일 수 있다). 여기 없는 시퀀스 습관(4차의 변형들 포함)은 고조. 감싸기 · 반음 접근 · 블루노트는 곁들임이라 구실이 없다
  const WORD_ROLES = {
    free: ['enter', 'rise', 'hold', 'close'], arp: ['rise'], hold_long: ['hold'],
    neigh3: ['hold'], back4: ['hold'], pd_scale: ['hold'], pd_chrom: ['hold'],
    run_scale: ['rise', 'close'], chr_appr: ['rise'], chr_encl: ['enter', 'close'], chr_run: ['enter', 'close'],
    end_dn: ['close'], end_up: ['enter', 'close'], end_encl: ['enter', 'close'], end_encl3: ['close'], end_chrom: ['enter', 'close'], end_arp: ['close'],
  };
  SWINGW.forEach((h) => { WORD_ROLES[h.id] = h.roles; });
  const rolesOf = (id) => WORD_ROLES[id] || (HABITS.some((h) => h.id === id) ? ['rise'] : []);
  // 아르페지오로 끝 음에: 끝 음 T에서 거꾸로 코드톤을 짚는다 (S에서 T 쪽으로)
  function arpFill(S, T, k, chord) {
    const up = T >= S;
    const out = [];
    let m = T;
    for (let j = 0; j < k; j++) { m = up ? ctBelow(chord, m) : ctAbove(chord, m); if (m == null) return null; out.unshift(m); }
    return Math.abs(out[0] - S) <= 7 ? out : null;
  }
  // 끝맺음 공식으로 끝 음에: 공식의 음이 자리보다 짧으면 앞을 스케일로 곧게 채운다
  function endFill(E, S, T, k, chord, key, rng) {
    const P = endingPath(E, T, chord, key);
    if (!P) return null;
    if (P.length >= k) return k >= 2 ? P.slice(P.length - k) : null;
    const pre = seqFill(S, P[0], k - P.length, chord, key, HABITS.find((h) => h.id === 'run_scale'), rng);
    return pre ? pre.concat(P) : null;
  }
  // 켜 둔 단어들 → 구실마다 [{ id, w, minK, fill }] (fill이 null이면 그냥 잇기, 'HOLD'면 길게 끌기)
  function wordPools(pool) {
    const out = { enter: [], rise: [], hold: [], close: [] };
    const add = (id, w, minK, fill) => rolesOf(id).forEach((r) => out[r].push({ id, w, minK, fill }));
    if (pool.includes('free')) rolesOf('free').forEach((r) => out[r].push({ id: 'free', w: { enter: 20, rise: 25, hold: 30, close: 20 }[r], minK: 1, fill: null })); // 그냥 잇기: 구실마다 조금씩
    if (pool.includes('arp')) add('arp', 30, 2, (S, T, k, c) => arpFill(S, T, k, c));
    if (pool.includes('hold_long')) add('hold_long', 26, 2, 'HOLD'); // 음 둘 넘게를 끌어야 끄는 것으로 들린다
    HABITS.forEach((h) => { if (pool.includes(h.id)) add(h.id, h.w, Math.max(2, h.g), (S, T, k, c, key, rng) => seqFill(S, T, k, c, key, h, rng)); });
    PEDALS.forEach((h) => { if (pool.includes(h.id)) add(h.id, h.w, h.g, h.fill); });
    if (pool.includes('appr')) CHROMS.forEach((h) => { if (pool.includes(h.id)) add(h.id, h.w, h.g, h.fill); });
    ENDINGS.forEach((h) => { if (pool.includes(h.id)) add(h.id, h.w, 2, (S, T, k, c, key, rng) => endFill(h, S, T, k, c, key, rng)); });
    SWINGW.forEach((h) => { if (pool.includes(h.id)) add(h.id, h.w, 2, (S, T, k, c, key, rng) => swFill(h, S, T, k, c, key, rng)); }); // 23차 스윙 단어
    return out;
  }
  // 문장 틀 → 뼈대의 높낮이 점들 [[때, 높이(−1~1)]]과 구실의 자리 [{ role, p0, p1 }]
  function planPts(roles, rng) {
    const tot = roles.reduce((a, r) => a + ROLE_SHARE[r], 0);
    let p = 0;
    let y = roles[0] === 'enter' ? -0.8 : roles[0] === 'hold' ? -0.1 : -0.6;
    const pts = [[0, y]];
    const segs = [];
    roles.forEach((r) => {
      const p1 = p + ROLE_SHARE[r] / tot;
      if (r === 'enter') y = -0.3;
      else if (r === 'rise') y = Math.max(y + 0.9, 0.7 + 0.3 * rng());
      else if (r === 'close') y = -0.7 - 0.2 * rng();
      pts.push([p1, y]); // 유지는 높이 그대로
      segs.push({ role: r, p0: p, p1 });
      p = p1;
    });
    return { pts, segs, roleAt: (q) => (segs.find((x) => q < x.p1) || segs[segs.length - 1]).role };
  }

  /* 21차 (12-12): 플레이 규칙 — 단어를 늘리지 않고, 같은 단어 · 같은 문장도 칠 때마다 다르게 치는 법을 늘린다.
   *  사용자: "같은게 많이많이 되풀이되었는데 이게 습관이 여러개 생성해놨다고 하지만 근본은 비슷비슷한게 많았어 … 특히 그건 특정 진행에서 그런것 같았어 …
   *          비슷비슷한거 양산해놓는것보다는 그건 정리를 하고 오히려 실시간(?) 플레이규칙을 다양하게해서 똑같은거도 다양하게 치면 그건 다르게 들릴것같은데"
   *  사용자: "근데 그래도 타겟음 박는거는 지키는게 맞지?" → 지킨다. 똑같이 들린 것은 타겟음을 박아서가 아니라 늘 같은 음(3 · 7도)을, 늘 같은 때(코드가 바뀌는 첫 박)에, 늘 가까운 쪽으로 박아서다.
   *  그래서 규칙은 앉는 음(켜 둔 타겟음 안에서) · 앉는 때 · 앉는 횟수와 리듬 · 음역 · 방향 · 밀도를 흔든다. 말의 끝과 해결하는 자리(도미넌트 → 4도 위)에는 꼭 앉는다.
   *  말마다 KNOB.rules의 비율로 하나를 뽑고, 가끔(KNOB.rules2) 다른 갈래로 하나 더.
   *  통째로 치는 말(키의 펜타 릭 · 자리 습관 · 코드 셀 · 밀고 가기)에는 whole인 규칙만: 음은 그대로 두고 반 박 당기거나 밀거나 옥타브째 옮긴다
   *  (평이한 진행에서는 말의 절반쯤이 통째 릭과 밀고 가기라서, 똑같이 들리던 것의 큰 몫이 여기였다). 곡의 마무리 · 테마 그대로 · 리프는 제 모양 그대로.
   *  fam: 갈래 (한 말에 갈래마다 하나) · can(c): 이 말에 얹을 수 있나 (c: { div 2면 16분으로 달리는 말, mode, tempo, whole 통째로 치는 말 }) */
  const RULE_FAMS = { aim: '앉는 음', time: '리듬', reg: '음역', dir: '방향', dens: '밀도', frag: '조각' };
  const RULES = [
    { id: 'rl_aim', fam: 'aim', w: 14, name: '앉는 음 바꾸기 (켜 둔 타겟음 가운데 한쪽에만 · 가까운 쪽 말고 건너편으로)' },
    { id: 'rl_skip', fam: 'aim', w: 8, name: '두 코드에 한 번 앉기 (해결하는 자리와 말 끝은 꼭)' },
    { id: 'rl_early', fam: 'time', w: 12, whole: true, name: '반 박 당겨 치기 (코드보다 반 박 먼저 앉는다)' },
    { id: 'rl_late', fam: 'time', w: 6, whole: true, name: '반 박 밀어 치기 (반 박 늦게. 걸린 음은 바로 옆 음으로 풀린다)' },
    { id: 'rl_trip', fam: 'time', w: 9, name: '셋잇단으로 굴리기', can: (c) => c.div === 1 && c.mode !== 'melody' },
    { id: 'rl_breath', fam: 'time', w: 8, name: '말 가운데서 한 번 쉬기' },
    { id: 'rl_reg', fam: 'reg', w: 12, whole: true, name: '음역 옮기기 (높은 데서 · 낮은 데서 · 넓게 오르내리기. 통째 릭은 옥타브째)' },
    { id: 'rl_flip', fam: 'dir', w: 12, name: '거꾸로 (오르내림을 뒤집는다)' },
    { id: 'rl_sparse', fam: 'dens', w: 9, name: '성기게 (엇박을 덜고 길게 울린다)', can: (c) => c.div === 1 && c.mode !== 'melody' },
    { id: 'rl_burst', fam: 'dens', w: 8, name: '한두 박만 촘촘히 (16분으로 우다다)', can: (c) => c.div === 1 && c.tempo <= 150 && c.mode !== 'melody' },
    { id: 'rl_frag', fam: 'frag', w: 10, name: '짧은 조각을 옮기며 되풀이 (첫 한두 박을 두세 번)', can: (c) => c.div === 1 },
  ];
  RULES.forEach((h) => { h.since = '21차 · 12-12'; });
  const RULE_CLASH = [['rl_frag', 'rl_breath'], ['rl_frag', 'rl_sparse'], ['rl_trip', 'rl_sparse']]; // 같이 얹으면 말이 너무 잘게 부서지거나 (조각 · 쉬기 · 성기게), 서로를 지운다 (성기게가 셋잇단을 덜어 낸다)
  // 머릿속 글에 적는 말: 갈래 안에서 어느 쪽이었는지까지 ({ id, v })
  const RULE_SAY = { rl_skip: '두 코드에 한 번 앉기', rl_early: '반 박 당겨 치기', rl_late: '반 박 밀어 치기', rl_trip: '셋잇단으로 굴리기', rl_breath: '말 가운데서 한 번 쉬기', rl_flip: '거꾸로', rl_sparse: '성기게', rl_burst: '한두 박만 촘촘히', rl_frag: '짧은 조각을 옮기며 되풀이' };
  const ruleText = (r) => (r.id === 'rl_aim' ? ({ 3: '3도에만 앉기', 7: '7도에만 앉기', x: '3 · 7도 말고 다른 타겟음에 앉기', far: '멀리 돌아 앉기' })[r.v] || '앉는 음 바꾸기'
    : r.id === 'rl_reg' ? ({ high: '높은 데서', low: '낮은 데서', wide: '넓게 오르내리기' })[r.v] || '음역 옮기기'
    : RULE_SAY[r.id] || r.id);
  const copyEv = (e) => Object.assign({}, e);
  /* 리듬을 바꾸는 규칙들: 말의 리듬(events: [{ tick, len, dt, lenD, straight, seq }])을 받아 새 리듬을 낸다. 얹을 수 없으면 null.
   *  음은 그다음에 평소대로 채운다 (뼈대는 타겟음, 사이는 단어). 16분으로 달리는 말(div 2)은 '쉬기'만 */
  // 말 가운데서 한 번 쉬기: 가운데쯤의 음 하나를 반 박 · 한 박 울리고, 한 박 · 한 박 반 쉰 뒤 이어 간다 (앞뒤로 음이 셋 넘게 남을 때)
  function breathe(E, rng, div = 1) {
    const n = E.length;
    if (n < 8) return null;
    const i = Math.floor(n * (0.4 + 0.2 * rng()));
    const L = rng() < 0.5 ? 6 : 12;
    const R = rng() < 0.6 ? 12 : 18;
    let j = i + 1;
    while (j < n && E[j].tick < E[i].tick + L + R) j++;
    if (i < 3 || j === i + 1 || n - j < 3) return null;
    const out = E.slice(0, i + 1).concat(E.slice(j)).map(copyEv);
    out[i].len = Math.min(L, E[j].tick - E[i].tick);
    out[i].lenD = out[i].len * div;
    return out;
  }
  // 성기게: 박 머리가 아닌 음(엇박 · 꾸밈)을 넷에 셋 덜고, 남은 음은 다음 음까지 울린다 (두 박까지). 말의 처음과 끝은 그대로
  function sparsen(E, rng) {
    const n = E.length;
    const out = E.filter((e, i) => i === 0 || i === n - 1 || mod(e.dt, TPB) === 0 || rng() >= 0.75).map(copyEv);
    if (out.length < 4 || out.length > n - 2) return null;
    out.forEach((e, i) => { const nx = out[i + 1]; if (!nx) return; const gap = nx.tick - e.tick; e.len = gap <= 24 ? gap : Math.max(e.len, 12); e.lenD = e.len; });
    return out;
  }
  // 한두 박만 촘촘히: 8분 둘이 든 박(말의 가운데쯤) 하나를 16분 넷으로. 바로 다음 박도 그러면 절반은 그 박까지 (16분 여덟)
  function burst(E, rng) {
    const n = E.length;
    const pair = (i) => i >= 1 && i + 2 < n && mod(E[i].dt, TPB) === 0 && E[i + 1].dt === E[i].dt + 6 && E[i + 2].tick >= E[i].tick + TPB;
    const c = [];
    for (let i = 1; i < n - 2; i++) if (pair(i)) c.push(i);
    if (!c.length) return null;
    const mid = c.filter((i) => i >= n * 0.25 && i <= n * 0.8);
    const L = mid.length ? mid : c;
    const i0 = L[Math.floor(rng() * L.length)];
    const beats = [i0];
    if (pair(i0 + 2) && E[i0 + 2].tick === E[i0].tick + TPB && rng() < 0.5) beats.push(i0 + 2);
    const out = [];
    for (let i = 0; i < n; i++) {
      if (beats.includes(i)) { [0, 3, 6, 9].forEach((o) => out.push({ tick: E[i].tick + o, len: 3, dt: E[i].dt + o, lenD: 3, straight: true, seq: E[i].seq })); i++; continue; }
      out.push(copyEv(E[i]));
    }
    return out;
  }
  /* 짧은 조각을 옮기며 되풀이: 말의 첫 두 박 안의 음(셋에서 다섯)을 조각으로 잡고, 반 박 넘게 쉰 뒤 같은 리듬으로 두세 번 더. 마지막 조각의 끝 음은 길게 앉는다.
   *  되풀이하는 조각은 앞 조각의 음을 옮겨 받는다 (seq · seqOff: 받는 마디와 같은 길로. 센 음은 그 자리 코드의 타겟음, 조각의 첫 음은 늘 센 자리) */
  function fragment(E, rng) {
    const n = E.length;
    if (n < 6) return null;
    const t0 = E[0].tick;
    let m = 0;
    while (m < n && m < 5 && E[m].tick - t0 < 24) m++;
    if (m < 3) return null;
    const F = E.slice(0, m);
    const span = F[m - 1].tick + Math.min(F[m - 1].len, 6) - t0;
    const P = Math.min(BAR, Math.ceil((span + 6) / TPB) * TPB); // 조각이 다시 시작하는 간격 (박 단위, 한 마디까지)
    let R = Math.max(1, Math.min(3, Math.floor((E[n - 1].tick - t0) / P)));
    if (R === 3 && rng() < 0.4) R = 2;
    const out = [];
    for (let r = 0; r <= R; r++) F.forEach((e, j) => {
      const len = j === m - 1 ? Math.max(1, Math.min(Math.max(e.len, 6), P - (e.tick - t0))) : e.len;
      out.push({ tick: e.tick + r * P, len, dt: e.dt + r * P, lenD: len, straight: e.straight, seq: r > 0, seqOff: P, anchor: j === 0 });
    });
    const z = out[out.length - 1];
    z.len = z.lenD = 18 + 6 * Math.floor(rng() * 2);
    return out;
  }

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
  const WHERE = { plain: '메이저 키에서 키 안의 코드만 이어질 때 (평이한 자리)', cliche: '근음은 그대로인데 코드의 음 하나가 반음씩 움직일 때', borrow: '키 밖의 음이 든 코드가 나올 때 (세컨더리 도미넌트가 아닌 것)', rel2: '세컨더리 도미넌트 앞에 5도 위의 마이너7이 한 마디씩 붙어 있을 때', short: '코드가 두 박 안에 바뀔 때', end: '말의 끝에서 · 한 바퀴의 마지막 두 마디에서는 꼭', fin: '곡의 마지막 코드가 토닉일 때 ([끝은 1도음]과 같은 자리)', pickup: '마디 첫 박의 타겟음(센 음) 앞 한 박' };
  // 그 코드에서 셀의 음들: near에 가장 가까운 옥타브로 (음역 안에서). 근음에서 올라가는 스케일 사다리를 밟는다
  function cellNotes(C, chord, key, near) {
    let best = null;
    for (let R = 36 + mod(chord.rootPc, 12); R <= HI; R += 12) {
      const ladder = [];
      for (let m = R; m <= R + 26; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
      const ms = C.degs.map((d) => ladder[d]);
      if (ms.some((m) => m == null || m < LO || m > HI || tightOut(m))) continue;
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
      PEDALS.map((h) => ({ id: h.id, name: h.name, since: h.since, pedal: true })),
      [{ id: 'hold_long', name: '길게 끌기 (앉은 음을 다음 센 음까지)', since: '20차 · 12-12' }],
      SWINGW.map((h) => ({ id: h.id, name: h.name, since: h.since, swing: true, auto: true, where: `실제 스윙 솔로에서 (Weimar): ${h.src}` })), // 23차: 처음에는 꺼 둔다
      SENTENCES.map((h) => ({ id: h.id, name: h.name, since: h.since, sent: true, where: h.src ? `캡처에서: ${h.src}` : '말 하나의 짜임' })),
      RULES.map((h) => ({ id: h.id, name: h.name, since: h.since, rule: true, famText: RULE_FAMS[h.fam] })), // 21차 플레이 규칙 (박물관의 [규칙] 탭)
      FINALS.map((h) => ({ id: h.id, name: h.name, since: h.since, fin: true, where: WHERE.fin })),
      KEYLICKS.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'keylick', where: WHERE.plain })),
      PICKUPS.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'pickup', where: WHERE.pickup })), // 22차 마디 앞 꾸밈 (박물관은 V7 → I을 깔고)
      CLICHES.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'cliche', where: WHERE.cliche })),
      BORROWS.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'borrow', where: WHERE.borrow })),
      REL2S.map((h) => ({ id: h.id, name: h.name, since: h.since, ctx: 'rel2', where: WHERE.rel2 })),
      SECDOMS.map((h) => ({ id: h.id, name: h.name, since: h.since, sec: true, deg: h.deg, where: SEC_NAMES[h.deg] })), // sec는 참 · 거짓 (I7의 도수가 0이라 도수를 그대로 쓰면 거짓이 된다)
      [{ id: 'auto4', name: `시퀀스 변형 ${HABITS.filter((h) => h.auto).length}가지 (그때그때 섞어서)`, since: '4차 · 12-10', seq: true, auto: true, family: HABITS.filter((h) => h.auto).map((h) => h.id) }])
    .sort((a, b) => (parseInt(a.since, 10) || 0) - (parseInt(b.since, 10) || 0));
  MUSEUM.forEach((h) => { const r = h.sent || h.family ? [] : rolesOf(h.id); if (r.length) h.roleText = r.map((x) => ROLE_NAMES[x]).join(' · '); }); // 박물관 줄에 단어의 구실
  /* 갈래 (12-16 회사, 사용자: "그냥 보고만 들으면 될것같아 / 각종 단어와 사사로운것들?? 그거는 네가 내부데이터로 분류해서 잘 모아주고 / 나는 이제 전체적인거 들으면서 어떤게 좋다 나쁘다 알려주면되겠어 … 네가 기획한대로 정리해줘!"):
   *  박물관 단어 탭은 차수(언제 넣었나) 대신 이 갈래로 묶는다. 차수가 스물셋으로 늘고 공부 차수(1 ~ 18차)와 이름까지 겹쳐 묶음이 뜻을 잃었다. since는 데이터에 남긴다 */
  const MUSEUM_KINDS = [['base', '기본 (그냥 잇기 · 아르페지오 · 감싸기 · 반음 접근 · 블루노트)'], ['seq', '시퀀스'], ['chrom', '반음 길'], ['hold', '길게 끌기 · 페달 톤'], ['end', '끝맺음'], ['pickup', '마디 앞 꾸밈'], ['cell', '코드 셀'], ['fin', '곡의 마무리'], ['sec', '세컨더리 도미넌트'], ['place', '자리 습관 (라인 클리셰 · 빌려 온 코드 · 투 파이브)'], ['keylick', '키의 펜타 릭'], ['swing', '스윙 단어 (실제 연주자들의 공용어)']];
  MUSEUM.forEach((h) => { h.kind = h.rule ? 'rule' : h.sent ? 'sent' : h.seq ? 'seq' : h.chrom ? 'chrom' : h.pedal || h.id === 'hold_long' ? 'hold' : h.end ? 'end' : h.ctx === 'pickup' ? 'pickup' : h.cell ? 'cell' : h.fin ? 'fin' : h.sec ? 'sec' : h.ctx === 'keylick' ? 'keylick' : h.ctx ? 'place' : h.swing ? 'swing' : 'base'; });
  function demo(id, chord, key) {
    let root = 48 + mod(chord.rootPc, 12);
    while (root < LO) root += 12;
    if (root > 64) root -= 12;
    const ladder = [];
    for (let m = root - 14; m <= HI + 12; m++) if (kindOf(chord, key, m) !== 'out') ladder.push(m);
    const tones = chord.tones.map((t) => root + mod(t.pc - chord.rootPc, 12)).sort((a, b) => a - b);
    const above = (m) => ladder.find((x) => x > m) || m + 2;
    const kr = 60 + mod(key.pc, 12) - (mod(key.pc, 12) > 6 ? 12 : 0); // 키의 으뜸음 (가운데 도 둘레)
    const PKD = PICKUPS.find((x) => x.id === id);
    if (PKD) { // 22차: V7의 코드톤 셋(4분음표) → 마지막 박에 꾸밈 → I의 도
      const T = pickupDemoT(key);
      const SH = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
      const V = { chord: TH().parseChord(`${SH[mod(key.pc + 7, 12)]}7`), key };
      const I = TH().parseChord(`${SH[mod(key.pc, 12)]}${key.mode === 'minor' ? 'm7' : 'maj7'}`);
      const pk = (V.chord && I ? pickupNotes(PKD, T, V, I) : null) || PKD.notes(T, (k) => T + 2 * k, (k) => T - 3 * k);
      const lead = [T + 5, T + 2, T - 1, T - 5].filter((m) => m !== pk[0]).reduce((a, b) => (Math.abs(b - pk[0]) < Math.abs(a - pk[0]) ? b : a)); // 꾸밈 첫 음과 겹치지 않는 V7의 코드톤 하나 (셋째 박)
      return [lead].concat(pk, [T]);
    }
    const KL = KEYLICKS.find((x) => x.id === id);
    if (KL) { const lo = Math.min(...KL.notes.filter((x) => x[0] != null).map((x) => x[0])); const T = kr + lo < 52 ? kr + 12 : kr; return KL.notes.filter((x) => x[0] != null).map((x) => T + x[0]); } // 쉼은 빼고 (길이는 demoLens가 쉼을 앞 음에 붙인다)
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
    if (id === 'hold_long') return [tones[0], tones[1], tones[2], tones[3] != null ? tones[3] : tones[0] + 12, tones[1] + 12]; // 달려 올라가 앉아 길게 (끝 음을 길게 들려준다)
    const PD = PEDALS.find((x) => x.id === id);
    if (PD) { const T = 60 + mod(tones[1] - 60, 12); const k = id === 'pd_chrom' ? 5 : 6; const f = PD.fill(T + 7, T, k, chord, key) || PD.fill(T + 4, T, k, chord, key) || []; return [T + 7].concat(f, [T]); } // 3도에 앉는 예시 (가운데 음역)
    const CH = CHROMS.find((x) => x.id === id);
    if (CH) { // 반음 길: 근음에서 위의 코드톤으로
      const T = CH.id === 'chr_appr' ? tones[0] + 12 : tones[2];
      const k = CH.id === 'chr_run' ? Math.min(5, Math.max(2, T - tones[0] - 1)) : CH.id === 'chr_encl' ? 5 : 7;
      return [tones[0]].concat(CH.fill(tones[0], T, k, chord, key) || [], [T]);
    }
    const SW = SWINGW.find((x) => x.id === id);
    if (SW) { // 23차 스윙 단어: 코드톤(7 · 3 · 5 · 근음) 가운데 길이 가장 길게 들어가는 것에 앉는다. 앞에는 코드톤 하나
      for (const k of [5, 4, 3, 2]) for (const T of [tones[3], tones[1], tones[2], tones[0] + 12, tones[0]].filter((m) => m != null)) {
        const P = tokPath(SW.toks(k), T, chord, key);
        if (!P) continue;
        const lead = SW.id === 'sw_low' ? ctBelow(chord, P[0]) : SW.id === 'sw_rep' ? null : ctAbove(chord, P[0]);
        return (lead != null && lead >= LO - 2 && lead <= HI + 2 ? [lead] : []).concat(P, [T]);
      }
      return [];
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
      if (out.some((m) => m == null || m < LO || m > HI || tightOut(m)) || Math.abs(out[0] - S) > 7) continue;
      return out;
    }
    return null;
  }

  /* 리듬 리프의 음: 첫 코드의 코드톤 두셋(가운데 음높이 둘레, 5반음 안)을 정하고 마디 안 무늬(어느 자리에 어느 음)를 정한다.
   *  마디마다 같은 무늬를 치되, 코드가 바뀌면 그 음을 새 코드의 가장 가까운 코드톤으로 옮긴다 (C7의 미 → F7에서는 미♭) */
  function assignRiff(events, at, st, rng) {
    const ev = events.map((e) => contextOf(e, at));
    const tones = (e) => { const out = []; for (let m = LO; m <= HI; m++) if (roleOf(e.chord, m) && inCore(m)) out.push(m); return out; }; // 리프의 음은 다 센 음이라 손 자리 꽉 · 느슨이면 네 프렛 안에서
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
  /* 스윙 8분의 박 안 자리 (잼 파트너가 칠 때 · 앱이 기록을 다시 칠 때 같은 셈): off 엇박 음의 자리(박의 몇) · lay 박 머리를 늦게 치는 만큼.
   *  공부 7차 (12-15 밤, 스윙 마스터 ② 박자감): 실제 스윙 솔로의 엇박은 빠르기에 따라 곧아진다 (Weimar: ♩140 0.589 · ♩180 0.602 · ♩230 0.573 · ♩290 0.529).
   *  예전 셈(드럼 스윙의 0.65배)은 빠르기와 상관없이 0.59라 빠른 곡에서 너무 출렁였다. STUDY.feel.off = [[빠르기, 자리] …] (그 사이는 이어서). 드럼이 덜 스윙하면 그만큼 덜 */
  function feelOf(bpmV, swing) {
    const sw = Math.max(0, Math.min(0.25, swing - 0.5));
    let off = 0.5 + sw * 0.65;
    const T = STUDY && STUDY.feel && STUDY.feel.off;
    if (T && sw > 0) {
      let v = bpmV <= T[0][0] ? T[0][1] : T[T.length - 1][1];
      for (let i = 0; i + 1 < T.length; i++) if (bpmV >= T[i][0] && bpmV < T[i + 1][0]) v = T[i][1] + ((T[i + 1][1] - T[i][1]) * (bpmV - T[i][0])) / (T[i + 1][0] - T[i][0]);
      off = 0.5 + (v - 0.5) * Math.min(1, sw / 0.14);
    }
    const lay = sw > 0 ? layBackOf(bpmV) * Math.min(1, sw / 0.14) : 0;
    return { off, lay };
  }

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
  function bluesify(notes, rate, rng, opt = null) {
    let nBlue = 0;
    let lastBlue = -99;
    for (let i = 1; i < notes.length - 1; i++) {
      if (opt && opt.max != null && (nBlue >= opt.max || i - lastBlue < (opt.gap || 1))) continue; // 공부 25차: 말 하나에 몇 번까지 · 몇 음 간격으로 (E D♯ E D♯처럼 줄줄이 붙지 않게)
      const x = notes[i];
      const y = notes[i + 1];
      const p = notes[i - 1];
      if (x.strong || !x.ch || x.ch !== y.ch || p.blue) continue;
      if (y.tick > x.tick + x.len + 6) continue; // 쉬었다 들어가는 음 앞에서는 안 한다
      const r = mod(y.midi - x.ch.rootPc, 12);
      let b = null;
      let tag = null;
      if (r === 4 && roleOf(x.ch, y.midi) === 'third') { b = y.midi - 1; tag = '♭3'; } else if (r === 7) { b = y.midi - 1; tag = '♭5'; } else if (r === 5) { b = y.midi + 1; tag = '♭5'; }
      else if (opt && opt.b7 && r === 9 && x.ch.tones.some((t) => t.semis === 4) && !x.ch.tones.some((t) => t.semis === 10)) { b = y.midi + 1; tag = '♭7'; } // 공부 25차 (스윙 말투): 장코드 위 ♭7 → 6도 (스윙 시대 3.1 ~ 3.5% · 앱 1.2 ~ 1.5%)
      if (tag && opt && opt[tag === '♭3' ? 'b3' : tag === '♭5' ? 'b5' : 'b7'] != null && rng() >= opt[tag === '♭3' ? 'b3' : tag === '♭5' ? 'b5' : 'b7']) continue; // 갈래마다 몫 (스윙 시대는 ♭5가 비밥 이후보다 적다)
      if (b == null || b === p.midi || Math.abs(b - p.midi) > 4 || b < LO || b > HI || tightOut(b)) continue;
      if (p.kind === 'out' && Math.abs(b - p.midi) !== 1) continue; // 앞 음이 이 음으로 반음 풀리던 스케일 밖 음이면, 블루노트로도 반음으로 풀려야
      if (rng() >= rate) continue;
      x.midi = b;
      x.blue = tag;
      nBlue++;
      lastBlue = i;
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
  const HAND = { reach: 3, stretch: 0.35, open: 0.5, miss: 4, move: 0.3, moveAny: 0.6, reg: 0.45, cross: 0.25, skip: 0.6, legato: 3, bendLow: 1.5, slideLow: 1.5, box: 0.8 }; // box: 손 자리 '기준'에서 박스에서 한 프렛 멀어질 때마다
  const prefLo = (mean) => Math.max(1, Math.min(11, 1 + (mean - 55) * 0.45)); // 음이 높은 말일수록 위쪽 자리 (G3 → 1프렛 · C4 → 3 · E4 → 5 · C5 → 9)
  /* box: 손 자리 고정 (boxOf). 꽉 · 느슨이면 자리는 박스 그대로 (음마다 줄 · 프렛만 고른다), 기준이면 박스 쪽으로 끌리면서 고른다 */
  function positionOf(notes, prevLo, box = null) {
    const FB = TT.fretboard;
    if (box && box.cells) { // 1번 폼: 폼에서 나는 음은 그 칸 하나 (♭까지 음마다 한 자리뿐), 폼에서 안 나는 음(느슨 · 기준의 뻗는 음)은 그 줄의 폼 가운데에서 가까운 자리
      const places = notes.map((x) => {
        const c = box.cells.get(x.midi);
        if (c) return { string: c.string, fret: c.fret };
        let best = null;
        let bc = Infinity;
        FB.placesOf(x.midi).forEach((p) => { const d = Math.abs(p.fret - box.near(p.string)); if (d < bc) { bc = d; best = p; } });
        return best ? { string: best.string, fret: best.fret } : { string: 1, fret: 0 };
      });
      const fr = places.map((p) => p.fret);
      const ss = places.map((p) => p.string);
      // 이 말을 친 조각: 음이 가장 많이 든 조각 (같으면 끝 음의 조각). 폼 밖으로 뻗은 음은 가까운 조각으로 센다
      const us = box.units.map((x) => x.u);
      const uOf = (m) => Math.max(Math.min(...us), Math.min(Math.max(...us), Math.floor((m - box.T) / 12)));
      const cnt = new Map();
      notes.forEach((x) => cnt.set(uOf(x.midi), (cnt.get(uOf(x.midi)) || 0) + 1));
      const uLast = uOf(notes[notes.length - 1].midi);
      const unit = [...cnt.entries()].reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && b[0] === uLast) ? b : a))[0];
      /* 음마다의 조각 (12-12 밤, 사용자: "훼이크가 있어 나온곳과 실제 치는곳이 다른게 있어 … 타겟음이 밑에 박스인데 위에음부터 내려오는 거여서" → 말 하나에 조각 하나가 아니라 치는 음을 따라).
       * 지나가는 음 한두 개로 조각이 깜빡이지 않게: 같은 조각이 이어진 덩이가 음 셋보다 짧으면 앞 덩이(처음이면 뒤 덩이)에 붙인다 (손은 그대로 두고 뻗어서 친다) */
      const runs = [];
      notes.forEach((x) => { const u = uOf(x.midi); const r = runs[runs.length - 1]; if (r && r.u === u) r.n++; else runs.push({ u, n: 1 }); });
      for (let guard = 0; runs.length > 1 && guard < 64; guard++) {
        const i = runs.findIndex((r) => r.n < 3);
        if (i < 0) break;
        runs[i > 0 ? i - 1 : 1].n += runs[i].n;
        runs.splice(i, 1);
        for (let k = runs.length - 1; k > 0; k--) if (runs[k].u === runs[k - 1].u) { runs[k - 1].n += runs[k].n; runs.splice(k, 1); }
      }
      const units = [];
      runs.forEach((r) => { for (let q = 0; q < r.n; q++) units.push(r.u); });
      return { lo: Math.max(1, Math.min(...fr)), hi: Math.max(...fr), s0: Math.min(...ss), s1: Math.max(...ss), move: prevLo == null ? 0 : Math.max(1, Math.min(...fr)) - prevLo, places, unit, units };
    }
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
    if (box && box.mode !== 'guide') lo = box.lo;
    else for (let w = 1; w <= (box ? FB.MAX_FRET - 3 : 11); w++) {
      let c = HAND.reg * Math.abs(w - pref) + (prevLo != null && w !== prevLo ? HAND.moveAny + HAND.move * Math.abs(w - prevLo) : 0) + (box ? HAND.box * Math.abs(w - box.lo) : 0);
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
  const FLIP_NAMES = { fall: '올라가는 말', early: '처음에 내려갔다가 올라오는 말', rise: '내려가는 말', arch: '내려갔다 올라오는 말', valley: '올랐다 내려오는 말', wave: '물결치는 말' };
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
    if (p.voice) parts.push(p.voice === 'swing' ? '스윙 말투' : '비밥 말투'); // 섞기 (12-16 밤): 이 말을 어느 말투로 지었나
    parts.push(p.ctx ? ((KEYLICKS.concat(CLICHES, BORROWS, REL2S).find((x) => x.id === p.ctx) || {}).name || p.mode) + (p.lick ? ' (앞뒤를 이어 한 말로)' : '') : p.mode === 'secdom' ? `${(SECDOMS.find((x) => x.id === p.sec) || {}).name || '세컨더리 도미넌트'}${p.rel ? ' · 릴레이티드 투 있음' : ''}` : p.mode === 'final' ? `${(FINALS.find((x) => x.id === p.fin) || {}).name || '마무리'} · 곡의 끝` : p.mode === 'cell' ? `${(CELLS.find((x) => x.id === p.cell) || {}).name || '코드 셀'} · ${WHERE.short}` : p.mode === 'push' ? `패턴 밀고 가기 (${p.push === 'fit' ? '코드에 맞게 옮기며' : p.push === 'shift' ? '코드를 따라 옮기며' : '음까지 그대로'} ${Math.max(2, p.bars - 1)}마디)` : p.mode === 'riff' ? `리프: 같은 리듬을 음 ${new Set(N.filter((x) => x.dt < BAR).map((x) => x.midi)).size}개로 ${p.bars}마디 되풀이`
      : p.theme === 'near' ? (p.head ? '테마 (첫 바퀴는 곡의 멜로디 그대로)' : '테마 그대로') : p.theme === 'mid' ? '테마를 따라 (리듬은 새로)'
      : p.echo ? `앞 말을 받아 시작 (처음 ${p.echo.k}음${p.echo.shift ? ` · ${Math.abs(p.echo.shift)}반음 ${p.echo.shift > 0 ? '위로' : '아래로'}` : ' · 같은 높이'})` : p.whole ? '앞 말을 받아 답함' : p.motif ? '앞 말의 첫 마디 리듬을 받음' : p.mode === 'melody' ? '노래하는 말 (성기게 · 길게)' : p.theme === 'far' ? '테마에서 멀리 (새 말)' : '새 말');
    if (p.hand) parts.push(`${p.hand.lo}~${p.hand.hi}프렛 자리${p.hand.move ? ` (${Math.abs(p.hand.move)}프렛 ${p.hand.move > 0 ? '올라감' : '내려감'})` : ''}`);
    if (p.arp) parts.push('아르페지오');
    if (p.sent) { // 문장 틀 (20차): 틀 이름과, 구실마다 쓴 단어 (같은 단어가 이어지면 한 번만)
      const sn = SENTENCES.find((x) => x.id === p.sent);
      if (sn) parts.push(sn.name);
      const ws = (p.words || []).filter((w, i, L) => !i || w.role !== L[i - 1].role || w.id !== L[i - 1].id);
      if (ws.length) parts.push(ws.map((w) => `${ROLE_NAMES[w.role]}: ${((MUSEUM.find((x) => x.id === w.id) || {}).name || w.id).replace(/ \(.*\)$/, '')}`).join(' → '));
    } else {
      if (p.ending) { const h = ENDINGS.find((x) => x.id === p.ending); if (h) parts.push(h.name); }
      (p.habits && p.habits.length ? p.habits : p.habit ? [p.habit] : []).forEach((id) => { const h = HABITS.find((x) => x.id === id) || CHROMS.find((x) => x.id === id) || PEDALS.find((x) => x.id === id); if (h) parts.push(h.name); });
    }
    if (p.rules && p.rules.length) parts.push(`규칙: ${p.rules.map(ruleText).join(' · ')}`); // 21차 플레이 규칙 (실제로 얹힌 것만)
    if (p.pickups && p.pickups.length) parts.push(`마디 앞 꾸밈: ${[...new Set(p.pickups)].map((id) => ((PICKUPS.find((h) => h.id === id) || {}).name || id).replace(/^마디 앞 꾸밈: /, '').replace(/ \(.*\)$/, '')).join(' · ')}`); // 22차
    if (p.seq && p.seq.length) parts.push('마디 리듬을 되풀이');
    if (p.div === 2) parts.push('16분으로 달림');
    if (p.pickup) parts.push('당겨 들어감');
    const tr = p.flip ? -p.trend : p.trend; // 규칙 '거꾸로'면 모양 이름도 뒤집어서
    const sh = p.shape === 'wavy' ? (tr > 0 ? '물결치며 내려가는 말' : tr < 0 ? '물결치며 올라가는 말' : '물결치는 말') : (p.flip ? FLIP_NAMES : SHAPE_NAMES)[p.shape];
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
  /* 공부 25차 (스윙 말투): 장코드를 6화음 소리로 (스윙 시대 솔로는 장코드 위에서 6도 10.3% · 장7도 7.4%, 비밥 이후는 8.9 · 10.7%, 앱은 10.4 · 16%).
   *  잼 파트너가 보는 코드만 바꾼다 (반주 · 화면은 그대로). maj7 · 3화음 → 6 (타겟의 7도 자리가 6도가 된다) */
  const sixCache = new Map();
  let SIX_ON = false; // 이 말을 6화음 소리로 짓나 (planNext가 말마다 STUDY.six의 몫으로 정한다)
  function sixOf(v) {
    if (!SIX_ON || !v || !v.chord || !['maj7', 'maj'].includes(v.chord.quality)) return v;
    const ch = v.chord;
    const k = `${ch.symbol}|${ch.autoTgt ? ch.autoTgt.join(',') : ''}|${ch.compTen || ''}`;
    let six = sixCache.get(k);
    if (!six) {
      six = TH().makeChord(ch.root, '6', { bass: ch.bass || null });
      if (ch.autoTgt) six.autoTgt = ch.autoTgt;
      if (ch.compTen) six.compTen = ch.compTen;
      if (sixCache.size > 200) sixCache.clear();
      sixCache.set(k, six);
    }
    return Object.assign({}, v, { chord: six });
  }
  function create({ at: atLive, from = 0, bpm = () => 120, rng = Math.random, rrng = null, styles = false, cycle = 0, theme = null, head = null, dials = null, home = null }) {
    let wdSeq = 0; // 습관 덩어리 번호는 잼마다 1부터 (같은 씨앗이면 같은 줄. 박물관 소리 같은 다른 잼이 끼어도 섞이지 않게 잼마다 따로 센다. 앱은 기록할 때 재생 번호를 앞에 붙인다)
    // rrng: 플레이 규칙의 난수 (없으면 규칙을 처음 뽑을 때 주 난수에서 씨앗 하나를 받는다. 켜 둔 규칙이 없으면 주 난수를 하나도 안 쓴다: 예전과 똑같이)
    // home(): 곡의 키 (세컨더리 도미넌트의 도수는 곡의 키에서 센다. at()의 key는 그 자리의 키라서 A7 밑에서는 풀릴 코드의 키(D 마이너)가 온다)
    // 박 → 코드 읽기는 말 하나를 짓는 동안만 기억해 둔다 (같은 박을 여러 번 묻는다. 곡은 치는 중에도 바뀔 수 있어서 말마다 새로 읽는다)
    let memo = new Map();
    let curSlot = null; // 공부 4차: 지금 짓는 말의 자리 { H 머리 마디, S 다음 머리까지 마디 }
    const at = (b) => { let v = memo.get(b); if (!v) { v = sixOf(atLive(b)); memo.set(b, v); } return v; };
    // free: 앞 말이 끝나는 틱 (다음 말은 여기서 숨을 쉬고 시작한다)
    const st = { curL: null, lastL: null, curPos: null, barUsed: new Map(), last: null, prev: null, center: MID + Math.round((rng() - 0.5) * 6), queue: [], free: from * TPB, now: from, log: [], id: 0, swing: 0.5, style: null, pi: -1, turn: false, why: null, hand: null, slotH: null, slotS: null, slotU: null, capL: null, dtCap: null }; // slotH · slotS: 앞 말의 머리 마디 · 자리 (공부 4차) · slotU: 그 자리의 단위(틱, 27차) · dtCap: 느린 곡 두 배 느낌의 격자 (27차)
    let pendingSnap = null; // 지금 짓는 말의 되감기 자리 (planNext가 적고 finish가 그 말의 기록에 붙인다)
    /* 되풀이 줄이기 (12-12, KNOB.repeatBars): 윗 단위를 마지막으로 쓴 때를 적어 두고, 몇 마디 전인지로 무게를 덜어 낸다. 시간은 이 연주를 시작한 뒤로 센 틱이다.
     *  열쇠: 'id:…' 통째 릭 · 자리 습관 하나 / 'tpl:…' 문장 틀 / '틀|구실|단어' 그 틀에서 그 구실에 쓴 단어 / 'sig:…' 다 지은 문장 하나 (틀 + 구실마다의 단어)
     *  창(W)의 절반 안이면 0.05 · 창 안이면 0.35 · 그 밖이면 1. 문장 틀은 다섯뿐이라 덜 엄하게 (바로 앞이면 0.2 · 여덟 마디 안이면 0.5) */
    const recent = new Map();
    const barsAgo = (key) => { const t = recent.get(key); return t == null ? Infinity : (Math.max(st.free, st.now * TPB) - t) / BAR; };
    const coolF = (key) => { const W = KNOB.repeatBars; const a = barsAgo(key); return !W || a >= W ? 1 : a < W / 2 ? 0.05 : 0.35; };
    const coolW = (h) => h.w * coolF('id:' + h.id);
    const tplW = (h) => { if (!KNOB.repeatBars) return h.w; const a = barsAgo('tpl:' + h.id); return h.w * (a < 4 ? 0.2 : a < 8 ? 0.5 : 1); };
    /* 플레이 규칙 (21차): 이 말에 얹을 규칙 [{ id, fam }]. 켜 둔 것(KN.habitPool에 든 RULES) 가운데 이 말에 얹을 수 있는 것만.
     * 바로 앞(네 마디 안)에 쓴 규칙은 덜 (같은 규칙이 연달아 나오면 그것도 한 가지로 들린다). 박물관에서 들려줄 때(KN.ruleForce)는 그 규칙만 늘 */
    let rrS = null;
    const rr = () => { if (!rrS) rrS = rrng || seeded(Math.floor(rng() * 4294967296)); return rrS(); };
    function pickRules(c) {
      if (!KN.habitPool) return [];
      const on = RULES.filter((h) => KN.habitPool.includes(h.id) && (!c.whole || h.whole) && (!h.can || h.can(c)));
      if (!on.length) return [];
      if (KN.ruleForce) { const f = on.find((h) => h.id === KN.ruleForce); return f ? [{ id: f.id, fam: f.fam }] : []; }
      if (rr() >= KN.rules) return [];
      const coolR = (h) => h.w * (barsAgo('rule:' + h.id) < 4 ? 0.3 : 1);
      const a = weighted(rr, on.map((h) => [h, coolR(h)]));
      const out = [{ id: a.id, fam: a.fam }];
      if (rr() < KN.rules2) {
        const rest = on.filter((h) => h.fam !== a.fam && !RULE_CLASH.some((p) => p.includes(h.id) && p.includes(a.id)));
        if (rest.length) { const b = weighted(rr, rest.map((h) => [h, coolR(h)])); out.push({ id: b.id, fam: b.fam }); }
      }
      return out;
    }
    /* 반 박 당겨 치기 · 밀어 치기: 다 지은 말을 통째로 d틱(−6 · +6) 옮긴다. 음은 원래 자리의 코드로 고른 그대로라서,
     *  당기면 코드가 바뀌기 반 박 전에 다음 코드의 음이 먼저 나오고(재즈에서 흔한 당겨 앉기), 밀면 앞 코드의 음이 새 코드의 첫 박에 걸렸다가 풀린다.
     *  밀 때: 새 코드에 걸린 음이 그 코드의 코드톤 · 텐션이 아니면, 반 박 안에 바로 옆 음(온음 안)으로 풀려야 한다. 아니면 안 옮긴다.
     *  앞 말과 겹치거나 지나간 박으로 가면 안 옮긴다 */
    function shiftNotes(notes, d) {
      if (!notes.length || notes[0].tick + d < Math.max(st.free, st.now * TPB)) return false;
      if (d > 0) {
        for (let i = 0; i < notes.length; i++) {
          const x = notes[i];
          let crossed = null;
          for (let b = Math.floor(x.tick / TPB) + 1; b * TPB <= x.tick + d; b++) if (at(b).start && at(b).chord.symbol !== x.chord) crossed = at(b);
          if (!crossed || ['chord', 'tension'].includes(kindOf(crossed.chord, crossed.key, x.midi))) continue;
          const nx = notes[i + 1];
          if (!nx || nx.tick - x.tick > 6 || Math.abs(nx.midi - x.midi) > 2 || nx.midi === x.midi) return false;
        }
      }
      notes.forEach((x) => { x.tick += d; });
      return true;
    }
    /* 22차 마디 앞 꾸밈: 지어 놓은 말에서 마디 첫 박의 센 음(타겟)마다 KNOB.pickup의 비율로, 그 앞을 켜 둔 꾸밈 하나로 바꾼다 → 쓴 꾸밈 [id].
     *  꾸밈이 시작하는 자리(at의 첫 칸)부터 타겟 앞까지만 바꾸고, 그 앞에서 일찍 끝난 원래 음은 남긴다 (꾸밈 첫 음 전에 끊어서). 그래서 음이 더 빽빽해진다.
     *  (12-12 밤, 사용자: "앞 꾸밈과 해당 원래 마디 연주가 겹치게 될수가 있잖아? 얼만큼 일찍 끝났냐에 따라서 중복해서도 들어오면 좋을것같애 그러면 밀도높은 연주가 되는거지".
     *   처음엔 그 박을 통째로 지웠다)
     *  말의 첫 음이면 앞 말이 일찍 끝났을 때만 꾸밈으로 당겨 들어갈 수 있다 (꾸밈 첫 음 전에 반 박 넘게 비어 있을 때). 앞 말은 끊지 않는다
     *  (같은 밤, 사용자: "앞말은 끊지마 꾸밈이 무조건이 아니라 앞말이 일찍끝났을때 꾸밈으로 들어갈 수 도있다 이거야").
     *  남는 앞 음이 스케일 밖 음이면 꾸밈 첫 음으로 반음 풀릴 때만. 꾸밈마다 음역 · 손 자리 · 반음 풀림이 맞는 것만 (pickupNotes) */
    // 꾸밈이 기피한 것인가: 꾸밈 하나 · 꾸밈 + 내려앉는 음의 습관 덩어리 · 앞 습관 덩어리 + 꾸밈
    function pickAvoid(id, ms, root, notes, i) {
      if (!KN.avoid) return false;
      if (keyFind(KN.avoid, shapeKeyOf(id, ms, root))) return true;
      const grpAt = (j) => { const w = notes[j] && notes[j].wd; return w ? notes.filter((y) => y.wd && y.wd.n === w.n) : null; };
      const nx = grpAt(i);
      if (nx && keyFind(KN.avoid, sentKeyOf([id, nx[0].wd.id], ms.concat(nx.map((y) => y.midi)), root))) return true;
      const pv = grpAt(i - 1);
      if (pv && pv !== nx && pv[0].ch && pv[0].wd.n !== (nx && nx[0].wd.n) && keyFind(KN.avoid, sentKeyOf([pv[0].wd.id, id], pv.map((y) => y.midi).concat(ms), pv[0].ch.rootPc))) return true;
      return false;
    }
    function addPickups(notes) {
      const on = KN.habitPool ? PICKUPS.filter((h) => KN.habitPool.includes(h.id)) : [];
      const used = [];
      if (!on.length) return used;
      for (let i = 0; i < notes.length; i++) {
        const x = notes[i];
        if (!x.strong || mod(x.tick, BAR) !== 0 || !x.ch) continue;
        if (rng() >= KN.pickup * (STUDY && STUDY.pickup && STUDY.pickup.bpm ? lerp(STUDY.pickup.bpm, bpm()) : 1)) continue; // 공부 24차: 빠른 곡일수록 덜 (실제: 마디 첫 박 앞 빠른 음 ♩120 아래 60% · ♩210 넘게 5%)
        const c = at(Math.floor((x.tick - 1) / TPB)); // 꾸밈을 치는 박(타겟 앞 박)의 코드
        const fits = [];
        on.forEach((H) => {
          const ms = pickupNotes(H, x.midi, c, x.ch);
          if (!ms) return;
          if (pickAvoid(H.id, ms, c.chord.rootPc, notes, i)) return; // 이 손 자리 모양에서 기피한 꾸밈 · 꾸밈이 든 문장
          const ps = x.tick + H.at[0]; // 꾸밈이 시작하는 틱
          let j0 = i;
          while (j0 > 0 && notes[j0 - 1].tick >= ps) j0--;
          const before = j0 > 0 ? notes[j0 - 1] : null;
          if (before) { if (before.kind === 'out' && Math.abs(ms[0] - before.midi) !== 1) return; fits.push({ H, ms, ps, j0, before }); return; }
          if (ps < Math.max(st.free + 6, st.now * TPB)) return; // 말의 첫 음 앞: 앞 말이 일찍 끝나 반 박 넘게 비어 있을 때만 (지나간 박이면 못 당긴다)
          fits.push({ H, ms, ps, j0, before: null });
        });
        const PW = STUDY && STUDY.pickup && STUDY.pickup.w; // 공부 24차: 꾸밈마다 무게 (실제 마디 앞 빠른 음의 모양 비율: 아래에서 올라오는 꾸밈이 많았다)
        const fw = PW ? fits.filter((y) => (PW[y.H.id] != null ? PW[y.H.id] : y.H.w) > 0) : fits;
        if (!fw.length) continue;
        const f = weighted(rng, fw.map((y) => [y, PW && PW[y.H.id] != null ? PW[y.H.id] : y.H.w]));
        const ptag = wdTag(f.H.id); // 마디 앞 꾸밈도 한 덩어리 (손 모양 고치기)
        const pn = f.H.at.map((o, k) => ({ tick: x.tick + o, len: (k + 1 < f.H.at.length ? f.H.at[k + 1] : 0) - o, dt: x.dt + o, midi: f.ms[k], strong: false, kind: kindOf(c.chord, c.key, f.ms[k]), chord: c.chord.symbol, straight: true, ch: c.chord, key: c.key, wd: ptag }));
        if (f.before) f.before.len = Math.max(1, Math.min(f.before.len, f.ps - f.before.tick));
        x.wd = ptag; // 꾸밈이 내려앉는 마디 첫 음도 꾸밈 덩어리 (습관이 앉는 타겟음처럼)
        notes.splice(f.j0, i - f.j0, ...pn);
        i = f.j0 + pn.length;
        used.push(f.H.id);
      }
      return used;
    }
    /* 통째로 치는 말에 규칙 얹기 (whole인 규칙: 당겨 · 밀어 치기 · 옥타브째 옮기기). 음의 차례 · 리듬 · 코드에 맞춘 것은 그대로 → 얹힌 규칙 [{ id, v }].
     * 옥타브: 음역(G3~G5)에 다 들어가는 쪽으로. 둘 다 되면 앞 말의 끝 음에서 먼 쪽 (가까운 쪽은 지금 자리와 같아서) */
    function ruleWhole(notes, mode) {
      const applied = [];
      pickRules({ div: 1, mode, tempo: bpm(), whole: true }).forEach((x) => {
        if (x.id === 'rl_reg') {
          if (st.prev && notes[0].tick - st.free < 4 * TPB) return; // 통째 릭을 옥타브째 옮기는 것은 한 마디 넘게 쉰 뒤에만 (숨 없이 옥타브가 튀면 뜬금없이 들린다. 12-12 저녁)
          const lo = notes.reduce((m, q) => Math.min(m, q.midi - Math.max(0, -(q.slide || 0), -(q.bend || 0))), 999);
          const hi = notes.reduce((m, q) => Math.max(m, q.midi), 0);
          const ds = [12, -12].filter((d) => lo + d >= LO && hi + d <= HI && notes.every((q) => !tightOut(q.midi + d))); // 손 자리 꽉: 옮긴 음이 다 폼(박스)에서 나야
          if (!ds.length) return;
          const mean = notes.reduce((a, q) => a + q.midi, 0) / notes.length;
          const d = ds.length === 1 ? ds[0] : (st.last != null ? Math.abs(mean + 12 - st.last) > Math.abs(mean - 12 - st.last) : rr() < 0.5) ? 12 : -12;
          notes.forEach((q) => { q.midi += d; });
          st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(mean + d)));
          applied.push({ id: 'rl_reg', v: d > 0 ? 'high' : 'low' });
        } else if ((x.id === 'rl_early' || x.id === 'rl_late') && shiftNotes(notes, x.id === 'rl_early' ? -6 : 6)) applied.push({ id: x.id });
      });
      return applied;
    }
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
      if (!mix && STUDY && STUDY.styleMul) Object.keys(w).forEach((k) => { if (STUDY.styleMul[k] != null) w[k] *= STUDY.styleMul[k]; }); // 공부 25차: 말투(연주자의 시대)마다 말투 무게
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
    let thFor = ''; // 어느 음역에 맞춰 옮겼나 (손 자리를 고정하거나 옮기면 그 음역으로 다시)
    // 공부 23차: 기타 음역(STUDY.range)으로 솔로를 내려도 테마는 예전 음역까지 (낱낱이 옥타브로 접으면 멜로디가 꺾인다)
    const thLo = () => (STUDY && STUDY.range && !BOX ? Math.min(LO, LO0) : LO);
    const thHi = () => (STUDY && STUDY.range && !BOX ? Math.max(HI, HI0) : HI);
    const themeShift = () => {
      const LO = thLo(), HI = thHi();
      if (thOct != null && thFor === `${LO}-${HI}`) return thOct;
      thFor = `${LO}-${HI}`;
      const all = theme(st.now * TPB, st.now * TPB + Math.max(cycle, 16) * TPB).map((x) => x.midi);
      thOct = 0;
      if (all.length) {
        const out = (d) => all.reduce((n, m) => n + (m + d < LO || m + d > HI ? 1 : 0), 0);
        [0, 12, -12, 24, -24].forEach((d) => { if (out(d) < out(thOct)) thOct = d; });
      }
      return thOct;
    };
    const themeMidi = (m) => { const LO = thLo(), HI = thHi(); let x = m + themeShift(); while (x < LO) x += 12; while (x > HI) x -= 12; return x; };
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
      if (dials) { // 공부 차수 (12-15 밤): 말마다 앱이 고른 차수의 솔로 규칙. 섞기 (12-16 밤): studyAlt를 studyMix의 몫으로 (잼 파트너의 난수: 같은 판은 같은 줄)
        const alt = !!(d && d.study && d.studyAlt && d.studyMix > 0 && rng() < d.studyMix);
        setStudy(d && d.study ? (alt ? d.studyAlt : d.study) : null);
        st.voiceNow = d && d.studyAlt ? (alt ? 'swing' : 'bebop') : null;
      }
      if (!d) return K;
      const x = Math.max(-1, Math.min(1, ((d.dense == null ? 0.5 : d.dense) - 0.5) * 2)); // −1 간단 ~ +1 복잡
      const y = Math.max(-1, Math.min(1, ((d.out == null ? 0.5 : d.out) - 0.5) * 2));     // −1 붙음 ~ +1 우주
      const q = Math.max(0, Math.min(1, d.seq || 0)); // 습관: 스케일 시퀀스 (0이면 없음)
      const hb = d.hand && BOX_MODES.includes(d.hand.mode) ? d.hand : null; // 손 자리 고정 { mode, lo } (자유면 없음)
      const vb = d.view && BOX_MODES.includes(d.view.mode) ? d.view : null; // 보이기만 하는 손 자리 (주문서 연주자 모드)
      if (!x && !y && !q && !d.habits && !d.targets && !d.noTech && !d.endTonic && !d.sentence && !d.ruleForce && !hb && !d.shapes && !d.sentW && !d.sents && !d.avoid && !d.themeMix && !vb) return K;
      const o = Object.assign({}, K);
      if (d.themeMix) { o.themeNear = d.themeMix.near; o.themeMid = d.themeMix.mid; } // 스탠더드의 테마 (12-15 밤): 첫 바퀴 뒤 솔로에서는 테마를 가끔만 (사용자: "파트너가 테마를 조금씩 참고하는 솔로")
      if (hb) o.box = hb.shape === '1-1' || hb.shape === '1-2' ? formOf(hb, home ? home() : null) : boxOf(hb); // 1번 폼은 메인 키를 따라 자리가 정해진다
      if (vb) o.view = vb.shape === '1-1' || vb.shape === '1-2' ? formOf(vb, home ? home() : null) : boxOf(vb);
      if (d.sentence) o.sentForce = d.sentence; // 박물관에서 문장 틀을 들려줄 때: 이 틀로만
      if (d.ruleForce) o.ruleForce = d.ruleForce; // 박물관에서 플레이 규칙을 들려줄 때: 얹을 수 있으면 이 규칙을 늘
      if (d.noTech) o.noTech = true;
      if (d.endTonic) o.endTonic = true; // 앱의 [끝은 1도음] // 주법(겹음 · 벤딩 · 슬라이드 · 해머링 · 풀링) 없이
      if (d.habits) o.habitPool = d.habits; // 켜 둔 습관들 (박물관): 말마다 이 가운데 하나로 친다
      if (d.targets) o.targets = d.targets; // 타겟음 (센 자리의 도수)
      if (d.cap) o.cap = d.cap; // 간단 ↔ 복잡: 마디마다 최대 음 수 (12-14)
      if (d.levels) o.levels = d.levels; // 리듬 칸 { pos 0 ~ 4, auto } (12-14)
      if (d.shapes) o.shapes = d.shapes; // 손 모양 고치기로 고친 습관의 손 모양 (지금 손 자리 모양의 것)
      if (d.sentW != null) o.sentW = d.sentW; // 게이지 단어 ↔ 문장 (−1 단어 위주 · 0 기본 · 1 문장 위주). 양수만큼 저장한 문장을 꺼내 친다 (planNext)
      /* 단어 ↔ 문장을 넓힘 (12-13, 사용자: "내가 의도한게 진짜 단어 문장이긴 했는데" → "맞아 그렇게 해보자"): 완성된 말을 얼마나 쓰나.
       *  문장 쪽: 통째로 치는 릭(키의 펜타 · 라인 클리셰 등 · 세컨더리 · 코드 셀)을 더 (최대 두 배). 단어 쪽: 그 릭을 줄이고(0.2배까지) 문장 틀도 덜 따른다(25%까지: 단어를 자유롭게 잇기) */
      if (d.sentW) {
        const w = Math.max(-1, Math.min(1, d.sentW));
        const f = w > 0 ? 1 + w : 1 + 0.8 * w;
        ['keylick', 'context', 'secdom', 'cellRun'].forEach((k) => { o[k] = Math.min(0.97, K[k] * f); });
        if (w < 0) o.frameP = 1 + 0.75 * w;
      }
      if (d.sents) o.sents = d.sents; // 모든 손 자리 모양에서 저장한 문장 (멜로디 · 리듬)
      if (d.avoid) o.avoid = d.avoid; // 이 손 자리 모양에서 기피한 단어 · 문장
      if (q) { o.scaleSeq = q; o.habitsOff = d.habitsOff || []; }
      if (x < 0) o.simple = -x; // 간단 쪽 (0 ~ 1): 가이드톤 잇기가 섞인다 (planNext)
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
      /* 코드에 맞게 옮기기 (12-12 밤, 사용자: "이전에 뻔뻔하게 패턴밀기 기억나?? 이거 뭔가 들을수록 맘에 안드는것같아 이거는 삭제해야할듯 /
       *  뻔뻔하게 말고 패턴이 반복되더라도 코드에 맞게 반복되는게 훨씬 듣기가 좋다"): KNOB.pushFit이 켜져 있으면(처음 값) 'fit'.
       *  첫 마디 음마다 '그 음이 울릴 때의 코드 근음에서 스케일로 몇 칸 위인가'를 재고, 다음 마디들은 그 자리 코드의 근음(가장 가까운 쪽)에서 같은 칸으로.
       *  그래서 1 · 3 · 5 · 7도는 새 코드에서도 1 · 3 · 5 · 7도 (Cmaj7의 도미솔미 → Am7에서 라도미도). 끄면(0) 예전의 뻔뻔한 방식: 'same' 음까지 그대로 · 'shift' 근음이 움직인 만큼 통째로 */
      const how = KNOB.pushFit ? 'fit' : rng2() < 0.7 ? 'same' : 'shift';
      const ladder = (ch, key) => { const L = []; for (let m = LO - 26; m <= HI + 26; m++) if (kindOf(ch, key, m) !== 'out') L.push(m); return L; };
      const fitTo = (src, c) => {
        const L0 = ladder(src.ch, src.key);
        const R = src.midi - mod(src.midi - src.ch.rootPc, 12); // 그 음 아래(또는 그 음)의 근음
        const i0 = L0.indexOf(R);
        const ix = L0.indexOf(src.midi);
        if (i0 < 0 || ix < 0) return null;
        let d = mod(c.chord.rootPc - src.ch.rootPc, 12);
        if (d > 6) d -= 12;
        const L1 = ladder(c.chord, c.key);
        const j0 = L1.indexOf(R + d);
        if (j0 < 0 || L1[j0 + ix - i0] == null) return null;
        const m = L1[j0 + ix - i0];
        return [0, -12, 12].map((o) => m + o).find((x) => x >= LO && x <= HI && !tightOut(x)) || null; // 음역 · 손 자리 밖이면 옥타브째
      };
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
          const fit = how === 'fit' ? fitTo(src, c) : null;
          let m = fit != null ? fit : clampM(src.midi + d);
          /* 더 뻔뻔하게 (사용자가 듣고: "조금 더 뻔뻔해도 괜찮은 것 같애"): 스케일 안의 음은 새 코드에 덜 맞아도(어보이드여도, 마디 첫 음이어도) 그대로 둔다.
           * 고치는 것은 그 자리의 스케일 밖 음뿐: 반음 옆의 스케일 음으로 */
          if (tightOut(m)) { const t = [1, -1, 2, -2].find((q) => !tightOut(m + q) && m + q >= LO && m + q <= HI && kindOf(c.chord, c.key, m + q) !== 'out'); if (t != null) m += t; } // 손 자리 꽉: 옮긴 음이 폼에서 안 나면 옆 음으로
          if (kindOf(c.chord, c.key, m) === 'out') { // 반음 옆이 음역 밖이거나 또 스케일 밖이면 온음 옆으로 (12-12: G5가 E7 위에서 위로는 음역 밖, 아래 F♯도 스케일 밖이라 안 고쳐지던 것)
            const t = [1, -1, 2, -2].find((q) => kindOf(c.chord, c.key, m + q) !== 'out' && m + q >= LO && m + q <= HI && !tightOut(m + q));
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
        if (m < LO || m > HI || m === lastN.midi || !inCore(m)) continue; // 끝에 찍는 점도 타겟: 손 자리 꽉 · 느슨이면 네 프렛 안
        const role = roleOf(c.chord, m);
        if (role && want.has(ROLE_DEG[role])) { land = m; break; }
      }
      if (land == null) for (let q = 1; q <= 7 && land == null; q++) for (const m of [lastN.midi - q, lastN.midi + q]) if (m >= LO && m <= HI && roleOf(c.chord, m) && inCore(m)) { land = m; break; }
      if (land != null) notes.push({ tick, len: landLen, dt: nb * BAR, midi: land, strong: true, kind: kindOf(c.chord, c.key, land), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key });
      notes.forEach((x, i) => { if (!['chord', 'tension'].includes(x.kind)) x.strong = false; else if (i === 0 || i === notes.length - 1) x.strong = true; });
      return { notes, how, used: [...new Set(stA.used || [])], rest: 2 * TPB };
    }
    const capOf = (capL) => (capL === 2 && STUDY && STUDY.l2 && STUDY.l2.cap && st.rp ? STUDY.l2.cap : capL === 3 && STUDY && STUDY.l3 && STUDY.l3.cap && st.rp ? STUDY.l3.cap : LEVEL_CAP[capL]); // 리듬 칸의 격자 (마디 ÷ 이 수): 공부 15차 8분 칸 · 21차 8 · 16분 칸은 풀어 둔다
    function planNext() {
      if (STUDY && STUDY.vocab && Array.isArray(STUDY.vocab.passDown)) PASS_DOWN = lerp(STUDY.vocab.passDown, bpm()); // 18차: 실제는 빠를수록 반음 끼우기가 잦다 (목표음 1000번에 ♩100 ~ 170 34 · 170 ~ 230 50 · 230 넘게 54)
      // 되감기(rewind)가 돌아올 자리: 이 말을 짓기 전의 이어 가는 값들 (12-15, 미리 짓기)
      pendingSnap = { free: st.free, last: st.last, prev: st.prev, center: st.center, hand: st.hand, lastL: st.lastL, style: st.style, pi: st.pi, turn: st.turn, why: st.why, slotH: st.slotH, slotS: st.slotS, slotU: st.slotU };
      const sty = styles ? styleNow() : null;
      KN = dialled(sty ? Object.assign({}, KNOB, sty.knob) : KNOB);
      SIX_ON = !!(STUDY && STUDY.six) && (STUDY.six === true || rng() < STUDY.six); // 공부 25차: 장코드를 6화음 소리로 (말마다)
      if (STUDY && STUDY.knobMul) { const o = Object.assign({}, KN); Object.keys(STUDY.knobMul).forEach((k) => { if (typeof o[k] === 'number') o[k] *= STUDY.knobMul[k]; }); KN = o; } // 공부 5차: 손잡이에 곱하기 (코드 셀로 달리는 말 덜)
      st.curL = null;
      st.capL = null;
      st.dtCap = null;
      st.rp = null;
      curSlot = null;
      /* 밴드와 같이 (12-15, 사용자: "잼파트너가 지금 바뀐 반주에 관련한 연주도 해??" → "다 좋아 4까지도 다 좋은데?"): at()이 실어 오는 밴드 소식
       *  stop 스톱 타임 마디 · land 장면이 바뀌어 밴드가 같이 들어오는 1박 · shift 장면의 기울기(리듬 칸) · compShift 컴핑이 빽빽하면 −, 쉬면 + */
      memo = new Map();
      const here = Math.max(st.free, st.now * TPB);
      const hereBar = Math.floor(here / BAR);
      const bandOf = (bar) => at(bar * (BAR / TPB)) || {};
      const B0 = bandOf(hereBar);
      const B1 = bandOf(hereBar + 1);
      let brk = null; // 스톱 타임 브레이크 { from 첫 스톱 마디, n 스톱 마디 수 }
      if (KN.levels && (B0.stop || B1.stop)) {
        const sb = B0.stop ? hereBar : hereBar + 1;
        let n = 0;
        while (n < 4 && bandOf(sb + n).stop) n++;
        brk = { from: sb, n };
      }
      let startAt = null;
      let landAt = null;
      if (brk) { startAt = Math.max(here, brk.from * BAR + 6); landAt = (brk.from + brk.n) * BAR; } // 밴드가 '빵' 친 바로 뒤 엇박부터 몰아치고, 밴드가 돌아오는 1박에 착지
      else if (B1.land && (hereBar + 1) * BAR - here <= BAR) startAt = (hereBar + 1) * BAR; // 장면이 바뀌는 1박에 같이 들어간다
      else if (B0.land && here === hereBar * BAR) startAt = here;
      let rp = null; // 연주자의 판이 정한 리듬 줄거리 (12-15 저녁, arrange.js rhythmPath): 있으면 주사위 대신 그것
      const KN0 = KN;
      // 리듬 칸과 그 리듬에 맞춘 손잡이 (forceBar: 말이 실제로 시작한 마디의 줄거리로 다시 정할 때)
      const setup = (forceBar = null) => {
        KN = KN0;
        rp = null;
        st.dtCap = null;
        let landIf = null;
        if (KN.levels) { // 리듬 칸: 이 말의 리듬 하나를 뽑고, 엔진이 그 리듬 쪽으로 짓게 손잡이를 맞춘다
          // 말이 시작할 마디: 정한 자리(같이 들어가는 1박)가 다음 마디거나 지금 마디가 두 박 안 남았으면 다음 마디의 줄거리를 본다
          const sBar = forceBar != null ? forceBar : (startAt != null && startAt >= (hereBar + 1) * BAR) || here - hereBar * BAR >= 2 * TPB ? hereBar + 1 : hereBar;
          rp = bandOf(sBar).rhythm || null;
          st.rp = rp; // 말을 짓는 쪽(planPhrase)도 판의 칸을 안다 (공부 4차: 말 자리)
          let L;
          let pos;
          if (rp) {
            let dropSoon = false; // 곧 리듬이 내려가는 칸이 온다: 폭 안에서 한 칸 위로 바꿔 치지 않는다 (내려가는 경계를 넘지 않게)
            for (let k = 1; k <= 4; k++) { const r2 = bandOf(sBar + k).rhythm; if (r2 && r2.R < rp.R) { dropSoon = true; break; } }
            L = plannedLevel(rp, st.lastL, rng, dropSoon);
            if (brk) L = Math.max(L, rp.hi); // 브레이크: 이 칸에서 가장 잘게 (스톱은 꼭대기에만 있다)
            pos = L;
            const lg = STUDY && STUDY.landGap != null ? STUDY.landGap : 0; // 공부 15차: 한 칸 내려가는 경계는 넘어가도 된다 (실제 프레이즈는 네 마디 칸에서 끊기지 않는다), 두 칸 넘게만 앉고 끝낸다
            if (!brk) for (let k = 1; k <= 4; k++) { const r2 = bandOf(sBar + k).rhythm; if (r2 && L > r2.hi + lg) { landIf = (sBar + k) * BAR; break; } } // 이 리듬이 안 되는 칸이 오면 그 첫 박에 앉고 끝낸다 (16분이 잔잔으로 넘쳐 들어가지 않게)
          } else {
            const pos0 = KN.levels.auto ? (B0.autoPos != null ? B0.autoPos : autoLevelPos(Math.floor(Math.max(st.free, st.now * TPB) / BAR))) : KN.levels.pos; // 자동: 앱의 지휘(모두가 같이 보는 세기)가 있으면 그것, 없으면 16마디 곡선
            pos = Math.max(0, Math.min(4, pos0 + (B0.shift || 0) + (B0.compShift || 0))); // 장면 · 컴핑을 따라 기운다
            L = weightedIdx(levelWeights(pos, st.lastL, bpm()), rng);
            if (brk) { const fw = levelBase(4, bpm()); L = fw[4] >= fw[3] ? 4 : 3; } // 브레이크: 이 빠르기에서 가장 잘게
          }
          st.curL = L; st.curPos = pos; // 앞 말 리듬(lastL)은 실제로 친 말에서만 바꾼다 (finish): 짓다 버린 말이 사슬을 건너뛰게 하지 않게
          const g = KN.gap;
          /* 연주자: 셋잇단 · 16분 칸에서는 통째로 치는 릭(키의 펜타 · 클리셰 · 세컨더리 · 코드 셀 · 밀고 가기: 제 리듬이 대개 8분)을 덜 (12-15 저녁).
           *  판 60개를 세어 보니 셋잇단 칸의 말 셋에 둘, 16분 칸의 말 절반이 그런 릭이라 판이 정한 리듬이 안 들렸다 (16분 칸인데 음/마디 3~4) */
          const lk = rp && L >= 3 ? (L === 3 ? 0.3 : 0.15) : 1;
          if (lk < 1) KN = Object.assign({}, KN, { keylick: KN.keylick * lk, context: KN.context * lk, secdom: KN.secdom * lk, cellRun: KN.cellRun * lk, push: KN.push * lk, pushLong: KN.pushLong * lk });
          const calmStudy = !!(STUDY && STUDY.calm && rp && L <= 1); // 공부 4차: 잔잔한 칸도 실제 솔로처럼 8분으로 짧게 말하고 쉰다 (2분 · 4분으로 치는 말은 실제 1% · 7%)
          st.capL = calmStudy ? 2 : L;
          if (calmStudy) KN = Object.assign({}, KN, STUDY.calm[L]);
          else KN = Object.assign({}, KN, [
            { melody: 1, riff: 0, double: 0, orn: 0, simple: 0, gap: g * 1.6 },      // 2분: 노래하듯 길게
            { melody: 0.6, riff: 0.1, double: 0, orn: 0, simple: 0, gap: g * 1.3 },  // 4분
            STUDY && STUDY.l2 && rp ? { melody: STUDY.l2.melody != null ? STUDY.l2.melody : 0.1, double: 0, orn: KN.orn * STUDY.l2.orn, simple: 0, thin: STUDY.l2.thin != null ? STUDY.l2.thin : -0.3 } // 공부 15차: 8분 말에도 셋잇단 · 16분 꾸밈 (실제 솔로는 잔잔한 첫 바퀴에서도 셋잇단 14 · 16분 23%)
              : { melody: 0.1, double: 0, orn: 0, simple: 0, thin: -0.3 },              // 8분: 음 많은 마디
            STUDY && STUDY.l3 && rp ? { melody: 0, riff: 0, double: STUDY.l3.double, simple: 0, tripAll: false, orn: KN.orn * STUDY.l3.orn, tripMul: STUDY.l3.trip, sixMul: STUDY.l3.six, thin: -0.3, gap: g * 0.7, nbMin: 2 } // 공부 21차: 실제 연주자는 뜨거울 때 셋잇단이 아니라 16분으로 빽빽해진다 (셋잇단은 어느 빽빽함에서도 박의 2 ~ 9%) → 8분 줄에 16분 꾸밈 · 16분으로 달리는 말을 섞고 셋잇단은 가끔
              : { melody: 0, riff: 0, double: 0, simple: 0, tripAll: true, thin: -0.3, gap: g * 0.7, nbMin: 2 }, // 셋잇단: 두 마디 넘게
            { melody: 0, riff: 0, double: 99, simple: 0, gap: g * 0.45, thin: -0.3, nbMin: 4 + Math.floor(rng() * 5) }, // 16분: 우다다다 달리는 말 — 길게(16분 리듬 표 4 ~ 8칸 = 실제 2 ~ 4마디) · 숨 짧게 (12-14, 사용자: "마지막 복잡게이지로가면 우다다다 달리는걸 생각햇는데 프레이즈가 좀 부족한가")
          ][L]);
          /* 공부 27차 (12-16 밤): 느린 곡은 두 배로 느낀다. 실제 느린 솔로(90 BPM 아래)는 말이 짧고(4 ~ 5박) 빽빽하며(박마다 3.2음) 한 박에 5 ~ 8음 넣는 박이 18 ~ 33%다.
           *  잼 파트너는 셋째 · 넷째 칸이 16분으로 2 ~ 4마디를 고르게 달려 말이 길고(8.5 ~ 10박) 한 박 4음에 몰렸다. → 셋째 · 넷째 칸의 말은 두 배 느낌(16분 격자)으로 짓고 (자리도 반 마디 단위: slotUnit),
           *  두 배 느낌의 셋잇단 = 6연음 꾸밈을 섞는다 (dtTrip). 격자는 6연음까지 (dtCap 24) */
          const SDT = STUDY && STUDY.slowDT;
          if (SDT && rp && !calmStudy && L >= 3 && bpm() < SDT.bpm) {
            KN = Object.assign({}, KN, { double: 99, nbMin: 0, tripAll: false, thin: L === 4 ? SDT.thin4 : SDT.thin3, dtTrip: L === 4 ? SDT.trip4 : SDT.trip3 });
            st.dtCap = SDT.cap || 24;
          }
        }
        if (KN.levels && brk) KN = Object.assign({}, KN, { nbMin: st.curL === 4 ? 2 * brk.n : brk.n, push: 0, pushLong: 0 }); // 브레이크는 스톱 마디를 다 덮게
        if (startAt != null || landAt != null) KN = Object.assign({}, KN, { startAt, landAt, riff: 0, push: 0, pushLong: 0, simple: 0 }); // 정한 자리에서 시작하려면 보통 말로
        if (landIf != null && landAt == null) KN = Object.assign({}, KN, { landIf });
        /* 스톱이 두세 마디 뒤에 오면 (12-16, 사용자: "드럼이랑 베이스가 가끔 브레이크를 거는데 잼 파트너가 엥? 브레이크 왜걸어? 하는 느낌으로 아예 몇마디 가만히 있던적있어"):
         *  다음 마디만 보던 탓에 스톱 앞에서 시작한 말이 스톱을 모르고 스톱 첫 마디까지 쳐서, 몰아칠 말은 남은 반 마디에 끼거나 밴드가 돌아온 뒤로 밀렸다. 스톱의 1박에 앉고 끝낸다 */
        if (KN.levels && !brk && landAt == null) for (let k = 2; k <= 4; k++) if (bandOf(hereBar + k).stop) { const t = (hereBar + k) * BAR; if (KN.landIf == null || t < KN.landIf) KN = Object.assign({}, KN, { landIf: t }); break; }
      };
      setup();
      /* 손 자리 고정: 이 말을 짓는 동안만 음역 · 가운데를 박스에 맞춘다. 꽉은 음역이 박스 그대로 (좌우 한 프렛까지),
       * 느슨 · 기준은 박스와 기본 음역(G3~G5)을 합친 데까지 뻗을 수 있고 가운데가 박스로 (말의 높이가 박스 쪽으로 끌린다) */
      BOX = KN.box || null;
      VIEW = KN.view || null;
      if (BOX) { LO = BOX.mode === 'tight' ? BOX.min : Math.min(BOX.min, LO0); HI = BOX.mode === 'tight' ? BOX.max : Math.max(BOX.max, HI0); MID = BOX.mid + ((BOX.mode === 'loose' && BOX.shape && KN.formLean && KN.formLean[BOX.shape]) || 0); } // 폼마다 높이 무게 (KNOB.formLean): 앱의 6줄 · 5줄 폼(느슨)에서만
      else { const R0 = STUDY && STUDY.range ? STUDY.range : null; if (R0) { LO = R0.lo; HI = R0.hi; } const m0 = R0 ? R0.mid : MID0; if (R0 || B0.lift) MID = m0 + (B0.lift ? Math.max(-3, Math.min(4, B0.lift)) : 0); } // 연주자의 판 (12-15, arrange.js): 꼭대기로 갈수록 가운데를 올린다 · 공부 23차: 기타의 음역 (실제 기타 솔로: 5% E3 · 가운데 D#4 · 95% D5 — 관악기보다 네 반음쯤 아래 · 앱의 예전 가운데는 F#4)
      try {
        const before = st.log[st.log.length - 1] || null;
        const snap0 = pendingSnap;
        planPhrase(sty);
        const newest = () => { const p = st.log[st.log.length - 1]; return p && p !== before && p.notes && p.notes.length ? p : null; };
        const redo = (forceBar) => { // 이번에 지은 말을 버리고 다시 짓는다
          const first = st.log[st.log.indexOf(before) + 1];
          if (!first || !first.snap || !first.notes || !first.notes.length) return false;
          rewind(first.notes[0].tick);
          pendingSnap = snap0;
          if (forceBar != null) setup(forceBar);
          planPhrase(sty);
          return true;
        };
        const headNow = () => { const p = newest(); return !!(p && p.head); }; // 첫 바퀴의 테마는 판의 리듬 줄거리 · 검수로 다시 짓지 않는다 (곡의 멜로디 그대로)
        // 숨이 길어 말이 다음 칸에서 시작했는데 그 칸의 줄거리에서 이 리듬이 안 되면, 그 칸의 줄거리로 한 번 다시 짓는다
        if (rp && !headNow()) {
          const p = newest();
          const sb = p ? Math.floor(p.notes[0].tick / BAR) : null;
          const r2 = p ? bandOf(sb).rhythm : null;
          if (r2 && (st.curL > r2.hi || st.curL < r2.lo) && redo(sb)) {
            st.relevels = (st.relevels || 0) + 1;
            // 다시 지은 말이 또 다른 칸에서 시작해 거기서 너무 잘게면 한 번 더 (12-16: 잔잔 칸 앞에서 성기게 → 다시 잘게 → 잔잔에서 시작해 셋잇단이 났다)
            const p2 = newest();
            const sb2 = p2 ? Math.floor(p2.notes[0].tick / BAR) : null;
            const r3 = p2 ? bandOf(sb2).rhythm : null;
            if (r3 && st.curL > r3.hi && redo(sb2)) st.relevels++;
          }
        }
        /* 검수 (12-15 저녁, 사용자: "1판 다 짜놓고 검증도 해봐 갑자기 잼 파트너가 급발진하는지"): 판의 리듬 줄거리를 따랐는데도 튀는 말
         *  (리듬은 그대로인데 앞 말보다 확 빽빽 · 쌓는데 확 성김 · 내려놓는데 확 빽빽)이면 그 말을 버리고 두 번까지 다시 짓는다 */
        for (let tries = 0; rp && !headNow() && tries < 2; tries++) {
          const p = newest();
          if (!p || !rhythmOff(p, before, rp)) break;
          if (!redo(null)) break;
          st.rechecks = (st.rechecks || 0) + 1;
        }
      } finally { KN = KNOB; BOX = null; VIEW = null; LO = LO0; HI = HI0; MID = MID0; }
    }
    // 검수 기준: 말의 빽빽함 = 말이 걸친 길이에서 마디마다 음 수
    function rhythmOff(p, q, rp) {
      if (!q || !q.notes || !q.notes.length) return false;
      const dens = (x) => { const z = x.notes[x.notes.length - 1]; return x.notes.length / Math.max(0.5, (z.tick + z.len - x.notes[0].tick) / BAR); };
      const dp = dens(p);
      const dq = dens(q);
      if (p.level != null && q.level != null && p.level <= q.level && dp > 1.8 * dq + 1) return true; // 리듬은 그대로(또는 내려갔는데) 확 빽빽
      if (rp.dir === 'up' && dp < 0.55 * dq) return true; // 쌓는데 확 성김
      if (rp.dir === 'down' && dp > 1.4 * dq + 0.5) return true; // 내려놓는데 확 빽빽
      return false;
    }
    const slotU = () => { // 27차: 자리의 단위 (틱, 한 박 단위로): 느린 곡 slow 마디 · 빠른 곡 fast 마디 · 그 사이는 한 마디 (예전 그대로)
      const SU = STUDY && STUDY.slotUnit;
      if (!SU) return BAR;
      const b = bpm();
      const v = b < SU.lo ? SU.slow : b >= SU.hi ? SU.fast : 1;
      return Math.max(TPB, Math.round((BAR * v) / TPB) * TPB);
    };
    /* 공부 4차: 이 말의 자리 (연주자의 판이 있고 밴드와 맞춘 자리(같이 들어가는 1박 · 브레이크 착지)가 아닐 때).
     *  머리 = 앞 말 머리 + 앞 말 자리 (앞 말이 넘어갔으면 그다음 머리). 자리 · 말 길이를 실제 표에서 뽑고, 31%는 앞 마디 3박 반부터 당겨 시작 */
    function planSlot() {
      curSlot = null;
      const SL = STUDY && STUDY.slots && st.rp && KN.startAt == null && KN.landAt == null ? STUDY.slots : null;
      if (!SL) return;
      const early = Math.max(st.free + 6, st.now * TPB);
      const U = slotU(); // 27차: 자리의 단위 (말 길이는 박이 아니라 시간: 느린 곡 반 마디 · 빠른 곡 한 마디 반)
      if (st.slotU != null && st.slotU !== U) { st.slotH = null; st.slotS = null; } // 빠르기가 바뀌어 단위가 달라졌으면 머리를 새로
      let H = st.slotH != null && st.slotS ? st.slotH + st.slotS : headOf(early, U);
      if (early >= H * U + Math.round(U * 0.625)) H = headOf(early, U);
      const calmL = STUDY.calm && st.curL != null && st.curL <= 1 ? st.curL : null;
      const minSpan = KN.nbMin ? Math.ceil((KN.nbMin * (KN.double >= 99 ? BAR / 2 : BAR)) / U) : 1; // 셋잇단 · 16분 칸은 길게 달린다 (16분은 반 마디 칸으로 센다)
      let S = pickSlot(SL, st.slotS, 1, rng, calmL);
      let span = Math.max(minSpan, pickSpan(SL, S, rng, calmL));
      if (S === 1 && minSpan <= 1) span = 1; // 한 마디 자리는 한 마디로 (다음 말이 바로 그다음 마디에서 받는다)
      if (STUDY.spanUp && calmL == null && rng() < STUDY.spanUp) { span += 1; if (S < span) S = span; } // 공부 15차: 말을 한 마디 더 (실제 프레이즈는 13음 · 5.6 ~ 6.9박, 잼 파트너 9음 · 4 ~ 5박)
      if (S < span - 1) S = span;
      const pk = Math.round(U * 0.375); // 당겨 시작하는 창 (한 마디면 1박 반)
      const pickup = rng() < SL.pickup && Math.max(early, H * U - pk) < H * U - 3;
      curSlot = { H, S, span, pickup, U, floor: pickup ? Math.max(early, H * U - pk) : Math.max(early, H * U) };
    }
    const A0 = (x) => (curSlot ? Math.max(x, curSlot.floor) : x); // 가장 이른 시작을 자리 머리 창으로
    function planPhrase(sty) {
      memo = new Map();
      let lickHead = null; // 공부 22차: 짧은 통째 릭을 말 가운데에 박아 앞뒤를 문장으로 (연주자 모드 · STUDY.lickTail)
      if (BOX) { const R = BOX.mode === 'guide' ? 7 : 5; st.center = Math.max(MID - R, Math.min(MID + R, st.center)); } // 박스를 처음 정하거나 옮긴 뒤에도 바로 그 둘레에서 (가운데로 천천히 끌리기를 기다리지 않는다). 기준은 조금 더 멀리까지
      const tempo = bpm();
      const P = st.prev;
      // 숨: 앞 말의 끝에서 다음 말의 첫 음까지. 첫 말은 켠 자리에서 한 마디 안에 시작한다
      const br = P ? (P.brkLand ? [3, 18] : breath(rng)) : [0, BAR]; // 브레이크 뒤 밴드가 돌아오는 1박에 앉았으면 쉬지 않고 바로 이어 간다 (12-16: 착지음 하나 뒤 한 마디를 쉬어서 '엥?' 같았다)
      /* 첫 바퀴는 테마 (12-15 밤, 사용자: "뭔노래인지 테마부터 알려주면 더 좋고" → "쳣바퀴에 쳐주는게 좋은것같고"): head 틱 전까지는 테마 프레이즈를 차례로 그대로 치고,
       *  테마가 쉬는 자리는 같이 쉰다 (솔로 말을 끼워 넣지 않는다). 마지막 마디에서 시작하는 테마(다음 바퀴로 들어가는 못갖춘마디)는 머리에서 안 친다 */
      if (theme && head != null && Math.max(st.free, st.now * TPB) < head - BAR) {
        const a = Math.max(st.free, st.now * TPB);
        if (BOX && BOX.mode === 'tight') { LO = Math.min(LO, LO0); HI = Math.max(HI, HI0); } // 손 자리를 꽉 묶었어도 테마는 테마의 음역으로 (박스 안으로 접으면 멜로디가 꺾인다)
        const ph = themePhrase(a, head - BAR);
        if (ph) { // 쉼 없이 이어진 테마는 마지막 마디의 못갖춘마디 · 다음 바퀴 첫 음까지 한 프레이즈로 딸려 온다 (Misty · All the Things): 마지막 마디부터 시작하는 음은 빼고, 첫 바퀴 끝을 넘는 음은 거기서 끊는다
          const cut = ph.filter((x) => x.tick < head - BAR).map((x) => (x.tick + x.len > head ? Object.assign({}, x, { len: head - x.tick }) : x));
          planTheme(cut, sty, P, true);
          return;
        }
        const nx = theme(a, head - BAR);
        st.free = nx.length ? nx[0].tick : head; // 다음 테마까지 (없으면 머리 끝까지) 쉰다
        return;
      }
      if (!(P && P.brkLand)) planSlot(); // 공부 4차: 이 말의 머리 · 자리를 먼저 (통째 릭 · 받는 말도 머리 창 앞에서는 시작하지 않는다: A0)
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
        const a = A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB));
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
      /* 가이드톤 잇기 (12-13, 사용자: "간단에 수준이 거의 가이드톤 파악정도까지 간단해져도 돼"): 간단 쪽으로 갈수록 이 말이 섞이고 간단 끝에서는 거의 이것만.
       *  두 마디 동안 코드가 바뀔 때마다(한 코드가 길면 마디마다) 타겟음(켜 둔 도수, 없으면 3 · 7도) 하나를 앞 음에서 가장 가까운 것으로 골라 다음 바뀜까지 끈다 */
      if (KN.simple > 0 && th !== 'mid' && rng() < Math.pow(KN.simple, 1.3)) {
        const a0 = Math.max(st.free + (P ? 6 : 0), st.now * TPB);
        const b0 = Math.ceil(a0 / TPB);
        const T = (KN.targets && KN.targets.length ? KN.targets : ['3', '7']).map((t) => (t === 'R' ? '1' : t));
        const okRole = (r) => !!r && T.includes(ROLE_DEG[r]);
        const notes = [];
        let ref = st.last != null ? st.last : st.center;
        const bEnd = b0 + 8;
        const edge = (b) => at(b).start || mod(b * TPB, BAR) === 0;
        for (let b = b0; b < bEnd;) {
          let e = b + 1;
          while (e < bEnd && !edge(e)) e++;
          const c = at(b);
          let best = null;
          for (let m = LO; m <= HI; m++) if (okRole(roleOf(c.chord, m)) && (best == null || Math.abs(m - ref) < Math.abs(best - ref))) best = m;
          if (best != null) { notes.push({ tick: b * TPB, len: (e - b) * TPB - 3, midi: best }); ref = best; }
          b = e;
        }
        if (notes.length >= 2 && emit({ id: 'gt_line', mode: 'guide', notes, land: null }, sty, P, th)) return;
      }
      // 15 · 16 · 17차: 라인 클리셰 · 릴레이티드 투 · 빌려 온 코드 (그 자리가 곧 올 때)
      if (KN.habitPool && th !== 'mid') {
        const a = A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB));
        const on = (L) => L.filter((h) => KN.habitPool.includes(h.id));
        const spec = (on(CLICHES).length && clicheSpot(a, on(CLICHES))) || (on(REL2S).length && rel2Spot(a, on(REL2S))) || (on(BORROWS).length && borrowSpot(a, on(BORROWS))) || null;
        if (spec && rng() < KN.context) { const LT = STUDY && STUDY.lickTail; const pre = LT && spec.notes.length <= LT.maxN && rng() < LT.p ? lickNotes(spec) : null; if (pre && !avoidLick(spec.id, pre)) lickHead = { id: spec.id, notes: pre }; else if (emit(spec, sty, P, th)) return; }
      }
      // 세컨더리 도미넌트: 그 코드의 끝에 맞춰 티 내기 · 넘기기 (꼬리표 II7 …. 그 자리가 곧 올 때)
      if (KN.habitPool && th !== 'mid') {
        const secs = SECDOMS.filter((h) => KN.habitPool.includes(h.id));
        const a = A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB));
        const sp = secs.length ? secSpot(a, secs) : null;
        if (!lickHead && sp && rng() < KN.secdom && planSec(sp, a, sty, P, th)) return;
      }
      // 코드가 빨리 바뀌는 자리: 코드 셀로 달린다 (꼬리표 'short'인 습관. 켜 둔 것이 있을 때)
      if (KN.habitPool && th !== 'mid') {
        const cells = CELLS.filter((h) => KN.habitPool.includes(h.id));
        let run = cells.length ? shortRun(A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB))) : null;
        if (run && curSlot) { // 공부 4차: 셀로 달리는 말도 자리 안에서 (자리 끝 다음 마디 1박 언저리까지. 두 칸은 남기고, 그래도 넘치면 이번엔 셀을 안 쓴다)
          const limB = ((curSlot.H + curSlot.S) * curSlot.U) / TPB + 1;
          while (run.segs.length > 2 && run.end > limB) { const g = run.segs.pop(); run.end = g.beat; }
          if (run.end > limB) run = null;
        }
        if (!lickHead && run && rng() < KN.cellRun && planCells(run, weighted(rng, cells.map((h) => [h, coolW(h)])), sty, P, th)) return;
      }
      /* 배운 문장 꺼내 치기 (12-13, 사용자: "문장위주 <----> 낱말위주 … 문장이 많이 쌓였을때는 아는 프레이즈들로 빛이 발휘되는순간이야" · "딱 단어 <-> 문장"):
       *  손 모양 고치기로 저장한 문장(리듬까지 남긴 것)을 게이지(KN.sentW)만큼 꺼내 친다. 세기는 쌓인 문장 수만큼만 (열둘이면 게이지 그대로): 적을 때 같은 것만 되풀이하지 않게.
       *  같은 습관 차례의 문장은 한 가족으로 되풀이 줄이기. 첫 음은 지금 코드에서 그 문장의 도수, 음 차례 · 리듬 · 손 모양은 저장한 그대로 */
      const SP = KN.sents || KN.shapes; // 문장 꾸러미: 어느 손 자리 모양에서 저장했든 멜로디 · 리듬은 다 (12-13, 사용자: "멜로디 자체는 맘에드니까 어느폼이더라도 원하는대로 연주할 수 있게 둘다 예상해서")
      if (!lickHead && KN.sentW > 0 && SP && th !== 'mid') {
        const L = Object.keys(SP).filter((k) => k.startsWith('S:') && Array.isArray(SP[k][0]) && SP[k][0].length >= 4 && !keyFind(KN.avoid, baseKey(k)));
        if (L.length && rng() < KN.sentW * Math.min(1, L.length / 12)) {
          const fam = (k) => 'ls:' + k.split('|')[0].slice(2); // 옥타브가 달라도 한 가족
          const cand = L.filter((k) => coolF('id:' + fam(k)) === 1);
          if (cand.length) {
            const k = cand[Math.floor(rng() * cand.length) % cand.length];
            const sv = SP[k];
            const parts = k.split('|');
            const deg = Number(parts[1]);
            const rel = parts[2].split(',').map(Number);
            const a = A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB));
            const bar = Math.ceil((a - sv[0][2]) / BAR) * BAR;
            if (rel.length === sv.length && bar + sv[0][2] - a <= BAR) {
              const c0 = at(Math.floor((bar + sv[0][2]) / TPB));
              const ref = st.last != null ? st.last : st.center;
              const m0 = [0, -12, 12, -24, 24].map((o) => nearTo(mod(c0.chord.rootPc + deg, 12), ref) + o).find((m) => rel.every((r) => m + r >= LO && m + r <= HI));
              if (m0 != null) {
                const ms = rel.map((r) => m0 + r);
                const own = keyFind(KN.shapes, baseKey(k), ms[0]); // 이 손 자리 모양 · 이 옥타브에 저장한 손 모양 (없으면 손 자리가 정한다: 같은 음 높이, 이 모양의 자리)
                const pl = own ? placeBy(own, ms) : null;
                const notes = sv.map((v, j) => ({ tick: bar + v[2], len: v[3], midi: ms[j], fixPlace: pl ? pl[j] : null }));
                if (emit({ id: fam(k), mode: 'learned', notes, land: null }, sty, P, th)) return;
              }
            }
          }
        }
      }
      // 말의 갈래: 리듬 리프 · 노래하는 말 · 보통 말. 보통 말은 느린 곡일수록 16분으로 달린다
      const roll = rng();
      /* 습관으로 꾸리기 (12-10 밤, 사용자: "게이지 지금 싹 다 휴지통에 집어넣고 타겟음과 습관으로 꾸려 봐도 되겠는데 …
       *  다른 습관 싹 다 쓰기 체크를 해제하고 이웃음 돌기로 도배된 솔로를 들어 보고 싶은 거야"): 켜 둔 습관(KN.habitPool) 가운데 하나를 무게대로 뽑아 이 말을 그 습관으로 친다.
       *  'free' 그냥 잇기 · 'arp' 아르페지오 · 시퀀스 습관들. 시퀀스 · 아르페지오를 뽑은 말은 보통 말로만 짓고(리프 · 노래하는 말 · 앞 말 받기 없이) 그 습관이 들어갈 자리를 넓힌다.
       *  'encl' 감싸기 · 'appr' 반음 접근 · 'blue' 블루노트는 말의 갈래가 아니라 곁들이는 것: 꺼 두면 안 쓴다 */
      let hPick = null;
      if (KN.habitPool) {
        const seqW = HABITS.concat(PEDALS, KN.habitPool.includes('appr') ? CHROMS : []).reduce((a, h) => a + (KN.habitPool.includes(h.id) ? h.w : 0), 0); // 시퀀스 습관은 말에서는 한 덩이로 뽑고, 어느 시퀀스인지는 자리마다 맞는 것으로 (assign)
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
      // 18차: 키의 펜타 릭 (평이한 자리 · 메이저 키)
      if (!lickHead && KN.habitPool && th !== 'mid' && plain && HK.mode === 'major') {
        const kls = KEYLICKS.filter((h) => KN.habitPool.includes(h.id));
        const fresh = kls.some((h) => coolF('id:' + h.id) === 1); // 되풀이 줄이기: 통째 릭을 다 최근에 썼으면 이번에는 건너뛰고 문장으로 짓는다
        if (kls.length && fresh && rng() < KN.keylick) {
          const H = weighted(rng, kls.map((h) => [h, coolW(h)]));
          const a = A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB));
          const ref = st.last != null ? st.last : st.center;
          const fitT = (list) => { const semis = list.filter((x) => x[0] != null).map((x) => x[0]); const t0 = nearTo(HK.pc, ref - semis[0]); return [t0, t0 - 12, t0 + 12].find((t) => semis.every((x) => t + x >= LO && t + x <= HI && !tightOut(t + x))); };
          // 음역(G3~G5)에 안 들어가면 앞의 음을 덜어 낸다 (두 옥타브 가까이 달리는 줄은 키에 따라 안 들어간다. 끝 음 앞에 셋은 남긴다)
          let cut = 0;
          const maxCut = H.pickup && H.lead == null ? H.notes.length - 4 : 0;
          while (fitT(H.notes.slice(cut)) == null && cut < maxCut) cut++;
          const use = H.notes.slice(cut);
          const T = fitT(use);
          const lead = H.pickup ? (H.lead != null ? H.lead : use.length - 1) : 0; // 마디 줄 앞에 놓이는 음 수
          const pre = use.slice(0, lead).reduce((x, y) => x + y[1], 0) * 3;
          const bar = Math.ceil((a + pre) / BAR) * BAR;
          if (T != null && bar - pre - a <= BAR) {
            let t = bar - pre;
            const notes = [];
            use.forEach(([semi, l16, art]) => { if (semi != null) notes.push(Object.assign({ tick: t, len: l16 * 3, midi: T + semi }, art || {})); t += l16 * 3; });
            { const LT = STUDY && STUDY.lickTail; const ks = { id: H.id, mode: 'keylick', notes, land: null }; const pre = LT && notes.length <= LT.maxN && rng() < LT.p ? lickNotes(ks) : null; if (pre && !avoidLick(H.id, pre)) lickHead = { id: H.id, notes: pre }; else if (emit(ks, sty, P, th)) return; }
          }
        }
      }
      // 20차 문장 틀: 켜 둔 틀이 있으면 보통 말은 문장으로 짓는다 (틀 하나를 무게대로. 박물관에서 들려줄 때는 그 틀로만)
      const sents = KN.habitPool ? SENTENCES.filter((h) => KN.habitPool.includes(h.id)) : [];
      let sent = !sents.length ? null : KN.sentForce ? SENTENCES.find((h) => h.id === KN.sentForce) || null : weighted(rng, sents.map((h) => [h, tplW(h)]));
      if (sent && KN.frameP != null && KN.frameP < 1 && !KN.sentForce && rng() >= KN.frameP) sent = null; // 단어 위주: 문장 틀 없이 단어를 자유롭게
      if (sent) hPick = 'sent';
      const push = !lickHead && !!KN.habitPool && th !== 'mid' && plain && !KN.sentForce && rng() < (same8 ? KN.pushLong : KN.push); // 패턴 밀고 가기 (머신이 알아서 가끔. 평이한 자리에서만)
      if (push) { hPick = null; sent = null; }
      const hForce = !!hPick && hPick !== 'free';
      if (hForce) KN = Object.assign({}, KN, { thin: -0.3 }); // 습관을 칠 자리가 나오게 음이 많은 마디를 고른다 (planNext가 말이 끝나면 되돌린다)
      const mode = push ? 'push' : hForce || lickHead ? 'normal' : roll < KN.riff ? 'riff' : roll < KN.riff + KN.melody ? 'melody' : 'normal';
      if (mode === 'riff' && th === 'mid') th = 'far'; // 리프는 제 음 두셋으로 친다: 테마를 따라가지 않는다
      const fast = mode === 'normal' && rng() < KN.double * fastRate(tempo);
      const div = fast ? 2 : 1;
      const unit = BAR / div; // 리듬 표의 한 마디가 실제로 몇 틱인가 (16분으로 달리는 말은 반 마디)
      const stepT = 6 / div;
      const O = ornRate(tempo);
      const orn = fast ? (KN.dtTrip ? { trip: KN.dtTrip, six: 0 } : null) : mode === 'melody' ? { trip: O.trip * 0.3, six: O.six * 0.3 } : O; // 27차: 느린 곡 두 배 느낌의 셋잇단 꾸밈 = 6연음 (16분 꾸밈은 격자에 안 맞아 뺀다)
      // 첫 음이 와도 되는 칸들: 그 칸에서 시작하는 말을 가장 이른 마디에 놓았을 때 첫 음이 숨의 범위 안에 오는 칸 (16분으로 달리는 말은 반 마디가 한 마디)
      const startOf = (t, a) => unit * Math.ceil((a - t) / unit) + t; // 마디 안 t틱에서 시작하는 말의 첫 음이, a 틱 뒤로 처음 올 수 있는 자리
      let a0 = Math.max(st.free + br[0], st.now * TPB);
      let b0 = Math.max(a0 + stepT, st.free + br[1]);
      if (KN.startAt != null && KN.startAt >= Math.max(st.free, st.now * TPB)) { a0 = KN.startAt; b0 = KN.startAt + stepT; } // 밴드와 같이: 정한 자리에서 시작 (12-15)
      /* 공부 4차: 말 자리 (연주자의 판이 있을 때. 정한 자리 · 브레이크 착지 · 테마를 따라가는 말 · 리프는 제 자리대로).
       *  머리는 앞 말의 머리 + 앞 말의 자리. 이 말의 자리를 실제 이어짐 표에서 뽑고, 그 자리를 거의 다 쓰는 길이로 짓는다. 31%는 앞 마디 끝(3박 반부터)에서 당겨 시작 */
      let slotNb = null;
      if (curSlot && th !== 'mid' && mode !== 'riff' && mode !== 'push') { // 첫 음은 머리 창 안 (당겨 시작이면 앞 마디 3박 반부터 머리 마디 앞까지, 아니면 머리 마디 3박까지)
        a0 = curSlot.floor;
        b0 = curSlot.pickup ? curSlot.H * curSlot.U : Math.max(a0 + stepT, curSlot.H * curSlot.U + Math.round(curSlot.U * 0.625));
        slotNb = Math.max(1, Math.round(((curSlot.span + (curSlot.pickup ? 1 : 0)) * div * curSlot.U) / BAR)); // 리듬 표의 마디 수 (16분으로 달리는 말은 반 마디가 한 마디)
      }
      const steps = new Set();
      for (let k = 0; k < 8; k++) if (startOf(k * stepT, a0) < b0) steps.add(k);
      /* 21차 플레이 규칙: 지어서 치는 말(보통 말 · 노래하는 말)에 얹을 규칙을 먼저 뽑는다 (셋잇단은 리듬을 지을 때 들어가서). 테마를 따라가는 말은 테마가 모양을 정해서 뺀다.
       * 규칙의 난수는 따로 쓴다: 규칙을 안 얹은 말과 같은 씨앗이면 리듬까지 같다 (박물관에서 '그대로 → 규칙'을 견줘 들려준다) */
      const rules = (mode === 'normal' || mode === 'melody') && th !== 'mid' ? pickRules({ div, mode, tempo }) : [];
      const ruleOf = (id) => rules.find((x) => x.id === id) || null;
      const applied = []; // 실제로 얹힌 규칙 [{ id, v }] (얹을 수 없었던 것은 빠진다)
      const ornR = KN.tripAll ? { trip: 0.8, six: 0 } : ruleOf('rl_trip') && orn ? { trip: 0.55, six: orn.six * 0.4 } : orn; // 리듬 칸 셋잇단이면 거의 다 셋잇단으로 // 셋잇단으로 굴리기: 8분 둘이 든 박의 절반 넘게를 셋잇단으로
      const r = mode === 'riff' || mode === 'push' ? riffRhythm(rng) : rhythm({ nb: slotNb != null ? slotNb : Math.max(KN.nbMin || 0, fast || hForce ? Math.max(2, barsOf(rng)) : barsOf(rng)), steps, div, orn: ornR, sparse: mode === 'melody' }, hForce ? null : P, rng);
      if (curSlot && r.motif && r.whole && st.slotS) curSlot.S = st.slotS; // 앞 말을 통째로 받아 답하는 말: 자리도 앞 말과 같게 (같은 길이로 받기)
      if (r.motif) { const t = ruleOf('rl_trip'); rules.length = 0; if (t) rules.push(t); } // 앞 말을 받아 답하는 말은 그 자체가 변주다: 규칙을 얹지 않는다 (셋잇단은 리듬에 이미 들어갔으면 그대로)
      /* 공부 16차: 앞 말 받기 (연주자 모드. 문장 틀로 짓는 말은 앞 말을 안 넘겨받아서 받는 말이 0%였다). 실제 스윙 솔로(Weimar 255곡, 전문가가 '생각'마다 단 표시)에서 새 말의 18%가 앞 생각을 받아 시작한다.
       *  받는 모양도 실제대로: 앞 말의 처음 몇 음(echo.len)을 옮겨(varShift) 이 말의 처음으로 치고, 마디 안 자리(echo.at) · 길이(echo.short)도 실제 비율로, 그 뒤는 하던 대로 (문장). 받는 말에는 규칙을 얹지 않는다 (그 자체가 변주) */
      const E16 = STUDY && STUDY.echo;
      const echoOn = !lickHead && !!E16 && !r.motif && !!P && !!P.notes && P.notes.length >= 2 && (mode === 'normal' || mode === 'melody') && th !== 'mid' && (P.echoRun || 0) < 2 && rng() < E16.p;
      if (echoOn || lickHead) rules.length = 0;
      /* 놓을 자리: 첫 음이 숨 뒤에 오는 가장 이른 마디.
       * 앞 말을 받는 말과 리프는 마디 안의 자리가 정해져 있다. 숨을 따로 고르지 않고 그 자리가 처음 오는 마디에 놓는다 (숨이 반 박에서 네 박 반 사이가 된다. 받는 말은 앞 말과 같은 자리에서 시작해야 받는 말로 들린다) */
      const fixed = r.motif || mode === 'riff' || mode === 'push';
      const o = startOf(r.events[0].t / div, fixed ? A0(Math.max(st.free + (P ? 6 : 0), st.now * TPB)) : a0) - r.events[0].t / div;
      const seqBars = new Set(r.seq);
      let events = r.events.map((e) => ({ tick: o + e.t / div, len: Math.max(1, Math.round(e.len / div)), dt: e.t, lenD: e.len, straight: e.straight || fast, seq: seqBars.has(Math.floor(e.t / BAR)) }));
      // 21차: 리듬을 바꾸는 규칙 (쉬기 · 성기게 · 촘촘히 · 조각). 얹을 수 없는 리듬이면 그 규칙은 빠진다
      const reshape = { rl_breath: (E) => breathe(E, rr, div), rl_sparse: (E) => sparsen(E, rr), rl_burst: (E) => burst(E, rr), rl_frag: (E) => fragment(E, rr) };
      rules.forEach((x) => { if (!reshape[x.id]) return; const E2 = reshape[x.id](events); if (E2) { events = E2; applied.push({ id: x.id }); } });
      if (ruleOf('rl_trip') && events.some((e) => [4, 8].includes(mod(e.tick, TPB)))) applied.unshift({ id: 'rl_trip' }); // 셋잇단이 남아 있을 때만 (조각으로 잘려 나가면 빼고)
      let echo = null; // 공부 16차: 앞 말의 처음 k음을 이 말의 처음으로 (리듬은 그대로, 음은 옮겨서). 그 음들이 끝난 뒤의 리듬은 이 말 것 그대로
      if (echoOn) {
        const capL0 = st.capL != null ? st.capL : st.curL; // 이 말의 리듬 격자 (finish의 capBars와 같게): 그보다 촘촘히 이어진 음 앞에서 받기를 끊는다 (격자가 지울 음이라)
        const capN0 = st.dtCap || (capL0 == null ? KN.cap || null : capOf(capL0));
        const gap0 = capN0 ? Math.max(1, Math.floor(BAR / capN0)) : 1;
        const want = weighted(rng, E16.len);
        const src = [];
        for (const x of P.notes) { if (src.length >= want || (src.length && x.tick - src[src.length - 1].tick < gap0)) break; src.push(x); }
        const k = src.length;
        const s0 = events[0].tick;
        let t0 = s0;
        { // 마디 안 자리: 앞 말의 첫 음 자리에서 실제처럼 어긋나게 (E16.at 박: 같은 자리 · 한 박 · 두 박 · 반 박). 이 말이 시작해도 되는 창 안에 놓일 수 있는 것만 그 비율대로
          const lim = Math.max(A0(Math.max(st.free + 6, st.now * TPB)), s0 - 2 * TPB); // 앞 말이 끝나고 반 박 뒤부터 (실제 받는 말은 숨이 짧다: 2.5박 · 새 말 3.0박)
          const top = curSlot ? Math.max(s0, b0 - 1) : s0 + 2 * TPB - 1; // 자리(4차)가 있으면 머리 창 끝까지: 머리 마디가 바뀌면 '같은 길이로 받기'가 깨진다
          const opts = [];
          E16.at.forEach(([d, w]) => { const c = s0 - mod(s0, BAR) + mod(src[0].tick + Math.round(d * TPB), BAR); const cs = [c - BAR, c, c + BAR].filter((t) => t >= lim && t <= top); if (cs.length) opts.push([cs.reduce((x, y) => (Math.abs(x - s0) <= Math.abs(y - s0) ? x : y)), w]); });
          if (opts.length) t0 = weighted(rng, opts);
        }
        const mot = src.map((x, j) => { const tick = t0 + x.tick - src[0].tick; const len = Math.max(1, j + 1 < k ? Math.min(x.len, src[j + 1].tick - x.tick) : x.len); return { tick, len, dt: (tick - o) * div, lenD: len * div, straight: !!x.straight || fast, seq: false }; });
        const endT = mot[k - 1].tick;
        const cut = t0 + Math.max(endT - t0 + TPB, Math.round((events[events.length - 1].tick - s0) * E16.short)); // 받는 말은 짧게: 지으려던 길이의 E16.short (실제 받는 말 4.5박 · 새 말 7.3박), 받은 음 뒤로 한 박은 남긴다
        const rest = events.filter((e) => e.tick >= endT + 3 && e.tick <= cut);
        if (rest.length) { mot[k - 1].len = Math.min(mot[k - 1].len, rest[0].tick - endT); mot[k - 1].lenD = mot[k - 1].len * div; }
        const ctx = mot.map((e) => contextOf(e, at));
        const kd = (j, q) => kindOf(ctx[j].chord, ctx[j].key, q);
        const strongish = mot.map((e, j) => !j || ctx[j].chord.symbol !== ctx[j - 1].chord.symbol || e.len >= 18); // 센 자리 (첫 음 · 코드가 바뀐 음 · 길게 끄는 음): 센 음은 코드톤 · 텐션으로 고쳐지니 옮긴 음이 그래야 모양 그대로
        const lo = src.reduce((m, x) => Math.min(m, x.midi), 999);
        const hi = src.reduce((m, x) => Math.max(m, x.midi), 0);
        const fitOf = (s) => { if (lo + s < LO + 1 || hi + s > HI - 1 || src.some((x) => tightOut(x.midi + s))) return -1; let g = 0; for (let j = 0; j < k; j++) { const q = kd(j, src[j].midi + s); if (strongish[j]) { if (q !== 'chord' && q !== 'tension') return -1; g++; } else if (q !== 'out') g++; } return g / k; };
        const tries = [];
        for (let q = 0; q < 7; q++) { const s = varShift(rng); tries.push(s, -s); } // 옮길 높이: 실제 분포에서 뽑은 차례대로 (안 맞으면 반대쪽 · 다음 것), 다 안 맞으면 첫 것의 한두 반음 옆
        [1, -1, 2, -2].forEach((d) => tries.push(tries[0] + d));
        let shift = null;
        let best = -1;
        for (const s of tries) { const v = fitOf(s); if (v > best + 1e-9) { best = v; shift = s; } if (best >= 0.8) break; }
        if (shift != null) {
          const noOutNow = !!KN.habitPool && !KN.habitPool.includes('appr');
          const raw = src.map((x) => x.midi + shift);
          const tg = raw.slice();
          for (let j = 0; j < k; j++) { // 스케일 밖으로 옮겨진 약한 음은 이웃 스케일 음으로 (오르내림을 지키는 쪽). 지나가는 반음(다음 음으로 반음 풀림)은 반음 접근을 켰을 때 그대로
            if (kd(j, tg[j]) !== 'out') continue;
            if (!noOutNow && j + 1 < k && Math.abs(raw[j + 1] - tg[j]) === 1 && kd(j + 1, raw[j + 1]) !== 'out') continue;
            const d0 = j ? Math.sign(raw[j] - raw[j - 1]) : 0;
            const near = [1, -1, 2, -2].map((q) => tg[j] + q).filter((q) => q >= LO && q <= HI && !tightOut(q) && kd(j, q) !== 'out');
            const same = near.filter((q) => !j || Math.sign(q - tg[j - 1]) === d0);
            if (near.length) tg[j] = (same.length ? same : near)[0];
          }
          events = mot.concat(rest);
          const byDt = new Map(mot.map((e, j) => [e.dt, tg[j]]));
          echo = { k, shift, follow: byDt, fix: byDt, mid: Math.round(tg.reduce((x, y) => x + y, 0) / k) };
        }
      }
      let lick = null; // 공부 22차: 짧은 통째 릭을 이 말 가운데 제자리에 (음 · 리듬 그대로), 그 앞은 이끌고 뒤는 하던 대로 잇는다 (실제 연주자는 릭을 줄 안에 넣는다)
      if (lickHead) {
        const L0 = lickHead.notes;
        const t0 = L0[0].tick;
        const t1 = L0[L0.length - 1].tick;
        const mot = L0.map((x) => ({ tick: x.tick, len: x.len, dt: (x.tick - o) * div, lenD: x.len * div, straight: !!x.straight, seq: false }));
        const LT = STUDY.lickTail;
        const lead = events.filter((e) => e.tick <= t0 - 3 && e.tick >= t0 - (LT.lead || BAR)); // 릭 앞은 이만큼만 이끌고 (실제 말 길이에 맞게)
        const tail = events.filter((e) => e.tick >= t1 + Math.max(3, Math.min(L0[L0.length - 1].len, 12)) && e.tick <= t1 + (LT.tail || 2 * BAR)); // 뒤는 이만큼만 잇는다
        if (lead.length) { const z = lead[lead.length - 1]; z.len = Math.max(1, Math.min(z.len, t0 - z.tick)); z.lenD = z.len * div; }
        if (tail.length) { const z = mot[mot.length - 1]; z.len = Math.max(1, Math.min(z.len, tail[0].tick - t1)); z.lenD = z.len * div; }
        events = lead.concat(mot, tail);
        const byDt = new Map(mot.map((e, j) => [e.dt, L0[j].midi]));
        lick = { id: lickHead.id, k: mot.length, follow: byDt, fix: byDt, ticks: new Set(mot.map((e) => e.tick)), mid: Math.round(L0.reduce((x, y) => x + y.midi, 0) / L0.length) };
      }
      const frag = applied.some((x) => x.id === 'rl_frag');
      let notes;
      let shape = 'riff';
      const keep = { masks: r.masks, events: r.events, div, mode, run: r.motif && P ? P.run + 1 : 0, echo: echo ? { k: echo.k, shift: echo.shift } : null, lick: lick ? { id: lick.id, k: lick.k } : null, ctx: lick ? lick.id : undefined, echoRun: echo ? (P.echoRun || 0) + 1 : 0 }; // echoRun: 받는 말이 셋 넘게 잇따르지 않게
      if (mode === 'push') {
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        const pool = HABITS.filter((h) => KN.habitPool.includes(h.id));
        const pn = pushNotes(events, { center: st.center, last: st.last, seqPool: pool.length ? pool : null, noOut: true }, rng);
        notes = pn.notes;
        ruleWhole(notes, 'push').forEach((x) => applied.push(x)); // 21차: 밀고 가는 말도 통째로 당기거나 밀거나 옥타브째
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
        if ((echo || lick) && !same) follow = (echo || lick).follow; // 공부 16차: 앞 말의 처음을 받는 음 (가운데 높이도 받은 음 둘레로)
        st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(same ? P.center + shift : echo || lick ? (echo || lick).mid + (MID - (echo || lick).mid) * 0.25 : st.center + (rng() - 0.5) * 8 + (MID - st.center) * 0.25)));
        if (thFollow) { follow = thFollow; const v = [...thFollow.values()]; st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(v.reduce((a, b) => a + b, 0) / v.length))); }
        let sh = same ? { shape: P.shape === 'plan' && !P.pts ? 'arch' : P.shape, pts: P.pts, amp: P.amp, trend: P.trend, waves: P.waves, phase: P.phase } // 문장 틀 모양(plan)을 받으면 그 점들도 (12-13: 단어 위주로 틀 없이 답하는 말에서 멈추던 것)
          : events.length >= 12 && rng() < 0.65 ? { shape: 'wavy', trend: weighted(rng, [[1, 50], [0, 30], [-1, 20]]), waves: 1 + rng() * 1.5, phase: rng() * 2 * Math.PI }
          : { shape: weighted(rng, SHAPES) };
        if (!same) sh.amp = (spanFor(events.length) / 2) * (0.6 + 0.8 * rng());
        // 문장 틀: 한 바퀴의 마지막 두 마디에서 끝나는 말은 맺음으로 끝나는 틀로. 뼈대의 모양은 틀이 정한다
        let plan = null;
        if (sent && thFollow) sent = null; // 테마를 따라가는 말은 테마가 모양을 정한다
        if (sent && frag) sent = null; // 조각을 되풀이하는 말은 조각이 모양을 정한다 (문장이 아니라 짧은 말을 옮겨 가며 되풀이)
        if (sent) {
          const endT = events[events.length - 1].tick;
          if (cycle > 8 && mod(endT, cycle * TPB) >= (cycle - 8) * TPB && sent.roles[sent.roles.length - 1] !== 'close' && !KN.sentForce) {
            const closers = sents.filter((h) => h.roles[h.roles.length - 1] === 'close');
            if (closers.length) sent = weighted(rng, closers.map((h) => [h, tplW(h)]));
          }
          plan = planPts(sent.roles, rng);
          sh = { shape: 'plan', pts: plan.pts, amp: (spanFor(events.length) / 2) * (0.9 + 0.5 * rng()) };
        }
        /* 21차: 앉는 음 · 음역 · 방향 규칙.
         *  앉는 음 바꾸기: 켜 둔 타겟음이 둘 넘으면 이번 말은 그 가운데 한쪽에만 (3도만 · 7도만 · 3 · 7도 말고 켜 둔 다른 도수), 또는 가까운 쪽 말고 건너편의 타겟음으로 (멀리 돌아 앉기)
         *  음역 옮기기: 높은 데서(D5 둘레) · 낮은 데서(C4 둘레) · 넓게(오르내림 폭 1.8배). 이미 높은 데 있으면 낮은 쪽을 더 */
        let tg = null;
        let far = false;
        let skip = 0;
        let flip = false;
        let join = 0; // 규칙 '음역 옮기기': 첫 음을 앞 말의 끝 음에서 이 반음 안으로 (4도)
        rules.forEach((x) => {
          if (x.id === 'rl_aim') {
            const TGL = (KN.targets || []).map((t) => (t === 'R' ? '1' : String(t)));
            const other = TGL.filter((t) => t !== '3' && t !== '7');
            const vs = (TGL.length > 1 ? ['3', '7'].filter((t) => TGL.includes(t)) : []).concat(other.length && other.length < TGL.length ? ['x'] : [], ['far']);
            const v = vs[Math.floor(rr() * vs.length)];
            if (v === 'far') far = true; else tg = new Set(v === 'x' ? other : [v]);
            applied.push({ id: 'rl_aim', v });
          } else if (x.id === 'rl_skip') skip = rr() < 0.5 ? 1 : 2;
          else if (x.id === 'rl_reg') { // 지금 높이에서 다섯 반음 넘게 옮길 수 있는 쪽으로만 (위로는 D5, 아래로는 C4까지)
            /* 다듬기 (12-12 저녁, 사용자가 듣고 "되게 뜬금없이 변한 것 같은데" → 재 보니 이 규칙이 얹힌 말의 절반이 앞 말보다 5도 넘게 튀었다):
             * 높이를 옮기는 것(높은 데서 · 낮은 데서)은 두 박 넘게 숨을 쉰 뒤에만. 그리고 첫 음은 앞 말의 끝 음에서 4도 안으로 이어서(join) 말을 건너며 옮겨 간다 */
            const rested = !P || events[0].tick - st.free >= 2 * TPB;
            const up = rested ? Math.min(HI - 5, st.center + 8) - st.center : 0;
            const dn = rested ? st.center - Math.max(LO + 5, st.center - 8) : 0;
            const v = weighted(rr, [['wide', 0.9]].concat(up >= 5 ? [['high', up >= dn ? 1.4 : 1]] : [], dn >= 5 ? [['low', dn > up ? 1.4 : 1]] : []));
            join = 5;
            if (v === 'high') st.center += up;
            else if (v === 'low') st.center -= dn;
            else sh.amp *= 1.8;
            applied.push({ id: 'rl_reg', v });
          } else if (x.id === 'rl_flip') { flip = true; applied.push({ id: 'rl_flip' }); }
        });
        shape = sh.shape;
        const soft = mode === 'melody';
        const seqShift = (1 + Math.floor(rng() * 4)) * (rng() < 0.55 ? -1 : 1);
        const tight = close || frag || echo || lick ? 5 : thFollow ? 3 : r.seq.length ? 2 : 1; // 조각을 되풀이하는 말: 앞 조각을 거의 그대로 옮긴다 (센 음은 그 자리 코드의 코드톤 가운데 가까운 것으로)
        const between = (r, x) => (r ? r[0] + (r[1] - r[0]) * x : x); // 말투가 있으면 그 범위 안에서 (난수를 부르는 차례는 같다)
        const arp = Math.min(1.2, between(sty && sty.arp, rng()) * (soft ? 0.6 : 1) * (STUDY && STUDY.arpMul ? STUDY.arpMul : 1)); // 공부 23차: 아르페지오 기운 (실제 솔로는 3도 27 ~ 29% · 반음 · 온음 52 ~ 57%, 잼은 18 · 69%)
        const bop = KN.habitPool && !KN.habitPool.includes('appr') ? 0 : Math.min(1.6, between(sty && sty.bop, rng()) * (soft ? 0.3 : 1) * (1 - COST.bopCut * KN.guide) * (KN.bopMul == null ? 1 : KN.bopMul) + (KN.bopAdd || 0));
        const endPool = KN.habitPool ? ENDINGS.filter((h) => KN.habitPool.includes(h.id)) : [];
        // 꼬리표: 한 바퀴의 마지막 두 마디에서 끝나는 말은 끝맺음을 꼭 (곡이 한 바퀴 도는 자리의 마무리)
        const endTick = events[events.length - 1].tick;
        const lastBars = cycle > 8 && mod(endTick, cycle * TPB) >= (cycle - 8) * TPB;
        const endPick = !sent && endPool.length && !thFollow && rng() < (lastBars ? 1 : KN.ending) ? weighted(rng, endPool.map((h) => [h, h.w])) : null;
        const seqPool = HABITS.filter((h) => !(KN.habitsOff || []).includes(h.id)); // 박물관에서 꺼 둔 습관은 안 뽑는다
        const hSeq = hPick === 'seq';
        const seqTalk = hPick ? hSeq && !thFollow : KN.scaleSeq > 0 && seqPool.length > 0 && !same && !thFollow && events.length >= 5 && rng() < KN.scaleSeq; // 손잡이가 0이면 난수도 안 쓴다 (예전과 똑같이)
        const arpTalk = hPick ? hPick === 'arp' && !thFollow : !seqTalk && !same && !thFollow && events.length >= 4 && rng() < KN.arp;
        keep.arpTalk = arpTalk;
        const stA = Object.assign({ center: st.center, arp: arpTalk ? 1.1 : arp, arpTalk, bop, seqPool: !seqTalk ? null : hSeq ? HABITS.concat(PEDALS, KN.habitPool.includes('appr') ? CHROMS : []).filter((h) => KN.habitPool.includes(h.id)) : [weighted(rng, seqPool.map((h) => [h, h.w]))], plaster: hSeq || !!sent, quick: tempo > 150, ending: endPick, sentence: sent ? { roleAt: plan.roleAt, first: sent.roles[0], last: sent.roles[sent.roles.length - 1], lastBars, pools: wordPools(KN.habitPool), prefer: sent.prefer || null, cool: null } : null, noOut: !!KN.habitPool && !KN.habitPool.includes('appr'), noEncl: !!KN.habitPool && !KN.habitPool.includes('encl'), last: st.last, follow, seqShift, tight, tg, far, skip, flip, join, fix: echo ? echo.fix : lick ? lick.fix : null }, sh);
        notes = assign(events, at, stA, rng);
        if (echo) notes.slice(0, echo.k).forEach((x) => { x.echoed = true; }); // 공부 16차: 받은 음 (다시 잇기에서 그대로)
        if (lick) { const tag = wdTag(lick.id); notes.forEach((x) => { if (lick.ticks.has(x.tick)) { x.echoed = true; x.wd = tag; } }); } // 공부 22차: 박은 릭의 음 (다시 잇기에서 그대로 · 습관 덩어리 밑줄)
        /* 되풀이 줄이기: 다 지은 문장(틀 + 구실마다의 단어)이 창 안에서 똑같이 나왔던 것이면 한 번 다시 짓는다.
         * 다시 지을 때만 같은 틀에서 최근에 그 구실로 쓴 단어를 덜어 낸다 (단어 하나하나는 막지 않는다: 사용자 "로우레벨의 단어들은 반복할 수 있는데") */
        if (sent && KNOB.repeatBars) {
          const sigOf = (ws) => 'sig:' + sent.id + ':' + (ws || []).filter((w, i, L) => !i || w.role !== L[i - 1].role || w.id !== L[i - 1].id).map((w) => w.role[0] + w.id).join(',');
          if (coolF(sigOf(stA.words)) < 1) {
            const st2 = Object.assign({}, stA, { words: [], used: [], lastWord: null, seqHits: 0, endUsed: null, sentence: Object.assign({}, stA.sentence, { cool: (role, id) => (id === 'free' || coolF(`${sent.id}|${role}|${id}`) === 1 ? 1 : 0.3) }) });
            notes = assign(events, at, st2, rng);
            Object.assign(stA, { words: st2.words, used: st2.used, endUsed: st2.endUsed, seqHits: st2.seqHits, skipped: st2.skipped });
            keep.redo = true;
          }
        }
        if (skip && stA.skipped) applied.push({ id: 'rl_skip' });
        if (stA.endUsed) keep.ending = stA.endUsed;
        if (sent) { keep.sent = sent.id; keep.words = stA.words || []; if (stA.used && stA.used.length) { keep.habits = [...new Set(stA.used)]; keep.habit = keep.habits[0]; } }
        if (stA.seqHits) { keep.habits = [...new Set(stA.used)]; keep.habit = keep.habits[0]; } // 시퀀스가 실제로 들어간 말만 (habit: 처음 쓴 것 · habits: 쓴 것 전부)
        { // 블루노트: 블루지 말투 + 공부 25차 스윙 말투 (STUDY.blue: 어느 말투든 더한다. ♭5는 덜 · 장코드 위 ♭7 → 6도도)
          const bR = (sty && sty.blue ? sty.blue : 0) + (STUDY && STUDY.blue ? STUDY.blue.rate : 0);
          if (bR > 0 && !(KN.habitPool && !KN.habitPool.includes('blue'))) bluesify(notes, Math.min(0.9, bR), rng, STUDY && STUDY.blue);
        }
        const pks = addPickups(notes); // 22차: 마디 앞 꾸밈
        if (pks.length) keep.pickups = pks;
        const tm = ruleOf('rl_early') || ruleOf('rl_late'); // 21차: 반 박 당겨 · 밀어 치기 (다 지은 말을 통째로 옮긴다)
        if (tm && shiftNotes(notes, tm.id === 'rl_early' ? -6 : 6)) applied.push({ id: tm.id });
        Object.assign(keep, sh, { center: st.center, flip });
      }
      keep.rules = applied;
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
        for (let q = 0; q <= 7; q++) { const m = [land.midi - q, land.midi + q].find((x) => x >= LO && x <= HI && mod(x, 12) === pc && inCore(x)); if (m != null) { land.midi = m; break; } }
        land.len = Math.max(18, Math.min(4 * TPB, (fb.end - fb.beat) * TPB - 6));
        land.kind = kindOf(land.ch, land.key, land.midi);
        restAfter = Math.max(0, fb.end * TPB - (land.tick + land.len));
        st.lastFinal = land.tick;
      }
      if (land) notes.push(land);
      notes[0].strong = ['chord', 'tension'].includes(notes[0].kind);
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((a, x) => a + x.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, rest: restAfter, cell: C.id, fin: land && fb ? 'cell' : null };
      if (avoidLick(C.id, notes)) return false; // 기피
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
        const H = weighted(rng, list.map((h) => [h, coolW(h)]));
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
        if (notes.some((q) => q.midi < LO || q.midi > HI || tightOut(q.midi))) continue;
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
        const H = weighted(rng, fits.map((h) => [h, coolW(h)]));
        const X = nearTo(outs[outs.length - 1].pc, ref); // 키 밖의 음 (여럿이면 높은 도수 쪽: 대개 그 코드의 색)
        const notes = [];
        let how = 'near';
        const put = (ms, lens) => { let t = end - lens.reduce((p, q) => p + q, 0) * 6; ms.forEach((m, i) => { notes.push({ tick: t, len: lens[i] * 6, midi: m }); t += lens[i] * 6; }); };
        if (H.id === 'bw_show_hold') { put([X], [4]); how = 'half'; }
        else if (H.id === 'bw_show_arp') { const up = []; let m = X; for (let i = 0; i < 2; i++) { m = ctAbove(g.chord, m); up.unshift(m); } put(up.concat([X]), [1, 1, 2]); how = 'half'; }
        else { const I = nearTo(ins[ins.length - 1].pc, ref); if (H.id === 'bw_pass_hold') put([I], [4]); else { const J = ins.length > 1 ? nearTo(ins[0].pc, I - 4) : I - 12 >= LO ? I - 12 : I + 12; put([J, I, J], [1, 1, 2]); } }
        if (notes[0].tick < a || notes[0].tick < g.b0 * TPB || notes.some((q) => q.midi == null || q.midi < LO || q.midi > HI || tightOut(q.midi))) continue;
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
        const H = weighted(rng, list.map((h) => [h, coolW(h)]));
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
    // 통째로 치는 릭이 이 손 자리 모양에서 기피한 것인가 (릭 전체가 한 습관 덩어리: finish가 붙이는 꼬리표와 같은 열쇠)
    function avoidLick(id, notes) { return !!(KN.avoid && id && notes.length && notes[0].ch && keyFind(KN.avoid, shapeKeyOf(id, notes.map((x) => x.midi), notes[0].ch.rootPc))); }
    function emit(spec, sty, P, th) {
      const notes = lickNotes(spec);
      if (!notes) return false;
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((p, q) => p + q.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'riff', run: 0, center: st.center, ctx: spec.id };
      if (avoidLick(spec.id, notes)) return false; // 이 손 자리 모양에서 기피한 릭
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: spec.mode, shape: null, keep, sty, P, th: th || null, verbatim: true });
      return true;
    }
    function lickNotes(spec) { // 통째로 칠 릭의 음 (착지 음까지). 못 치면 null (공부 22차: 말 가운데에 박을 때도 이것으로)
      const t00 = spec.notes[0].tick;
      const dt0 = t00 - Math.floor(t00 / BAR) * BAR;
      const notes = spec.notes.map((q) => { const c = contextOf({ tick: q.tick, len: q.len, dt: 0, lenD: q.len }, at); const cc = at(Math.floor(q.tick / TPB)); return { tick: q.tick, len: q.len, dt: dt0 + (q.tick - t00), midi: q.midi, strong: false, kind: kindOf(cc.chord, cc.key, q.midi), chord: cc.chord.symbol, straight: !!spec.straight, ch: cc.chord, key: cc.key, _c: c, slide: q.slide || 0, bend: q.bend || 0, fixPlace: q.fixPlace || null }; }); // 주법은 그 음에 묶여 온 것만 · fixPlace: 배운 문장의 손 모양
      notes.forEach((x) => { delete x._c; });
      if (spec.land) {
        const z = notes[notes.length - 1].midi;
        const nc = at(Math.floor(spec.land.tick / TPB));
        const okN = (m) => m >= LO && m <= HI && inCore(m) && ['chord', 'tension'].includes(kindOf(nc.chord, nc.key, m));
        let m = null;
        if (spec.land.how === 'up1' && okN(z + 1)) m = z + 1;
        if (spec.land.how === 'down') m = [z - 1, z - 2].find((q) => okN(q) && roleOf(nc.chord, q)) || null;
        if (spec.land.how === 'half') m = [z - 1, z + 1].find((q) => okN(q)) || null;
        const land = m != null ? { tick: spec.land.tick, len: 18, dt: dt0 + (spec.land.tick - t00), midi: m, strong: true, kind: kindOf(nc.chord, nc.key, m), chord: nc.chord.symbol, straight: false, ch: nc.chord, key: nc.key } : landNote(z, spec.land.tick, dt0 + (spec.land.tick - t00), rng);
        if (land) { land.len = 18; notes.push(land); }
      }
      for (let i = 0; i < notes.length; i++) {
        if (i && notes[i].tick < notes[i - 1].tick + notes[i - 1].len) return null;
        if (notes[i].kind === 'out' && !(notes[i + 1] && Math.abs(notes[i + 1].midi - notes[i].midi) === 1)) return null;
      }
      notes.forEach((x, i) => { x.strong = (i === 0 || i === notes.length - 1) && ['chord', 'tension'].includes(x.kind); });
      return notes;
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
      const H = weighted(rng, fits.map((h) => [h, coolW(h)]));
      const from = st.last != null ? st.last : st.center;
      let R = 36 + mod(sp.chord.rootPc, 12);
      let best = null;
      for (; R <= HI; R += 12) { const ms = H.notes.map((x) => R + x[0]); if (ms.some((m) => m < LO || m > HI - 1 || tightOut(m))) continue; const c = Math.abs(ms[0] - from); if (!best || c < best.c) best = { ms, c }; }
      if (!best) return false;
      const notes = [];
      let t = end - H.notes.reduce((x, y) => x + y[1], 0) * 6;
      const dt0 = t - Math.floor(t / BAR) * BAR;
      const t00 = t;
      H.notes.forEach((x, i) => { const m = best.ms[i]; notes.push({ tick: t, len: x[1] * 6, dt: dt0 + (t - t00), midi: m, strong: false, kind: kindOf(sp.chord, sp.key, m), chord: sp.chord.symbol, straight: false, ch: sp.chord, key: sp.key }); t += x[1] * 6; });
      const z = best.ms[best.ms.length - 1];
      const nc = contextOf({ tick: end, len: 18, dt: dt0 + (end - t00), lenD: 18 }, at);
      const okN = (m) => m >= LO && m <= HI && inCore(m) && ['chord', 'tension'].includes(kindOf(nc.chord, nc.key, m));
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
      if (avoidLick(H.id, notes)) return false; // 기피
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
      for (let q = 0; q <= 12 && T == null; q++) for (const m of [from - q, from + q]) if (m >= LO + 3 && m <= HI - 3 && mod(m, 12) === mod(fs.key.pc, 12) && inCore(m)) { T = m; break; }
      if (T == null) return false;
      const ok = fins.map((h) => [h, endingPath(h, T, fs.chord, fs.key)]).filter((x) => x[1] && !(x[0].major && roleOf(fs.chord, T + 3) === 'third'));
      if (!ok.length) return false;
      const pick = weighted(rng, ok.map((x) => [x, coolW(x[0])]));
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
        if (role && inCore(m) && (pass || want.has(ROLE_DEG[role]))) return { tick, len, dt, midi: m, strong: true, kind: kindOf(c.chord, c.key, m), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key };
      }
      return null;
    }
    // 테마 그대로 치는 말: 테마 프레이즈의 리듬 · 음 그대로 (머신의 음역으로 옥타브만). 세기 · 손 자리 · 주법은 다른 말과 같이
    function planTheme(ph, sty, P, isHead = false) {
      const b0 = Math.floor(ph[0].tick / BAR) * BAR;
      const notes = ph.map((x, i) => {
        const c = contextOf({ tick: x.tick, len: x.len, dt: x.tick - b0, lenD: x.len }, at);
        const midi = themeMidi(x.midi);
        return { tick: x.tick, len: x.len, dt: x.tick - b0, midi, strong: i === 0 || i === ph.length - 1 || x.len >= TPB, kind: kindOf(c.chord, c.key, midi), chord: c.chord.symbol, straight: false, ch: c.chord, key: c.key };
      });
      st.center = Math.max(LO + 7, Math.min(HI - 7, Math.round(notes.reduce((a, x) => a + x.midi, 0) / notes.length)));
      const keep = { masks: [], events: [], div: 1, mode: 'theme', run: 0, center: st.center, head: isHead };
      finish(notes, { r: { masks: [], motif: false, whole: false, seq: [], pickup: false }, div: 1, mode: 'theme', shape: null, keep, sty, P, th: 'near', verbatim: true });
    }
    /* 마디마다 최대 음 수 (12-14, 사용자: "잼 파트너 간단 복잡을 노트의 수? 이런느낌으로 가면 좋은것같은데 예를들어 간단에서는 코드마다 최대 2개 음을 칠수있어 그다음은4개? 그다음은 8개?" →
     *  마디 기준 2 · 4 · 8 · 12 · 16으로 "좋아 승인!"). 넘치는 마디는 약한 음부터 빼고 앞 음을 그만큼 늘인다.
     *  남기는 차례: 말의 첫 음 · 끝 음 → 센 음(타겟) → 박 머리 → 8분 머리 → 나머지 (같으면 앞 음) */
    function capBars(notes, cap) {
      // 가장 짧은 음표도 칸을 따라 (12-14, 사용자: "음표도 가이드를 잡아야할것같은데 8개음이지만 갑자기 뜬금없이 빠른프레이즈가 나와"):
      //  음 사이(시작에서 시작까지)가 마디 ÷ 칸보다 짧으면 약한 쪽을 뺀다 — 2음 2분 · 4음 4분 · 8음 8분 · 12음 셋잇단 8분 · 16음 16분
      const minGap = Math.floor(BAR / cap);
      const pri0 = (i) => { const x = notes[i]; return (i === 0 ? 100 : 0) + (i === notes.length - 1 ? 90 : 0) + (x.strong ? 50 : 0) + (x.tick % TPB === 0 ? 20 : x.tick % (TPB / 2) === 0 ? 10 : 0); };
      if (cap <= 8) { // 2 · 4 · 8음: 음을 그 칸의 박 자리로 옮긴다 (2음 1 · 3박 · 4음 박마다 · 8음 8분 자리). 같은 자리에 모이면 센 음 하나. 박 사이에서 시작한 말도 그 칸 수만큼 칠 수 있게
        const slot = new Map();
        const floor0 = Math.ceil(st.free / minGap) * minGap; // 앞 말이 끝난 뒤로
        notes.forEach((x, i) => {
          const q = Math.max(floor0, Math.round(x.tick / minGap) * minGap);
          const o = slot.get(q);
          if (o == null || pri0(i) > pri0(o)) slot.set(q, i);
        });
        const qs = [...slot.keys()].sort((a2, b2) => a2 - b2);
        const end = notes[notes.length - 1].tick + notes[notes.length - 1].len;
        const kept = qs.map((q, k) => { const x = notes[slot.get(q)]; x.dt += q - x.tick; x.tick = q; x.len = k + 1 < qs.length ? qs[k + 1] - q : Math.max(minGap, end - q); return x; });
        notes.length = 0;
        kept.forEach((x) => notes.push(x));
      }
      { const keep = [];
        notes.forEach((x, i) => {
          const L = keep[keep.length - 1];
          if (L == null || x.tick - notes[L].tick >= minGap) { keep.push(i); return; }
          if (pri0(i) > pri0(L) && L !== 0) keep[keep.length - 1] = i; // 더 센 쪽을 남긴다 (말의 첫 음은 지킨다)
        });
        if (keep.length < notes.length) {
          const kept = [];
          const K = new Set(keep);
          notes.forEach((x, i) => { if (K.has(i)) { kept.push(x); return; } const p = kept[kept.length - 1]; if (p) p.len = Math.max(p.len, x.tick + x.len - p.tick); });
          notes.length = 0;
          kept.forEach((x) => notes.push(x));
        }
      }
      const byBar = new Map();
      notes.forEach((x, i) => { const b = Math.floor(x.tick / BAR); if (!byBar.has(b)) byBar.set(b, []); byBar.get(b).push(i); });
      const drop = new Set();
      const pri = (i) => { const x = notes[i]; return (i === 0 ? 100 : 0) + (i === notes.length - 1 ? 90 : 0) + (x.strong ? 50 : 0) + (x.tick % TPB === 0 ? 20 : x.tick % (TPB / 2) === 0 ? 10 : 0); };
      byBar.forEach((idx, b) => {
        const room = Math.max(0, cap - (st.barUsed.get(b) || 0)); // 앞 말이 이 마디에서 이미 친 음은 빼고
        if (idx.length <= room) return;
        idx.slice().sort((a, b2) => pri(b2) - pri(a) || a - b2).slice(room).forEach((i) => drop.add(i));
      });
      if (!drop.size) return;
      if (drop.size >= notes.length) { const best = notes.map((x, i) => i).sort((a, b) => pri(b) - pri(a) || a - b)[0]; drop.delete(best); } // 다 빠지면 한 음은 남긴다 (말이 비지 않게)
      const kept = [];
      notes.forEach((x, i) => {
        if (!drop.has(i)) { kept.push(x); return; }
        const p = kept[kept.length - 1];
        if (p) p.len = Math.max(p.len, x.tick + x.len - p.tick); // 뺀 음 자리만큼 앞 음을 끈다
      });
      notes.length = 0;
      kept.forEach((x) => notes.push(x));
    }
    // 지은 말을 내놓는다: 세기 · 주법 · 손 자리 · 기록
    function finish(notes, { r, div, mode, shape, keep, sty, P, th, verbatim = false }) {
      if (verbatim && !keep.rules && ['keylick', 'cliche', 'borrow', 'rel2', 'secdom', 'cell'].includes(mode)) keep.rules = ruleWhole(notes, mode); // 21차: 통째로 치는 말에도 규칙 (곡의 마무리 · 테마는 그대로)
      if (st.cutAt != null && mode !== 'final') { // 마무리 자리를 넘어가는 음은 뺀다 (셋은 남을 때만)
        const kept = notes.filter((x) => x.tick + x.len <= st.cutAt);
        while (kept.length && kept[kept.length - 1].kind === 'out') kept.pop(); // 풀릴 음이 잘려 나간 스케일 밖 음은 같이 뺀다
        if (kept.length >= 3 && kept.length < notes.length) { notes.length = 0; kept.forEach((x) => notes.push(x)); const z = notes[notes.length - 1]; if (!['chord', 'tension'].includes(z.kind)) z.strong = false; }
      }
      st.cutAt = null;
      // 리듬 줄거리 (12-15 저녁): 이 리듬이 안 되는 칸으로 넘어가는 말만 그 칸의 첫 박에 앉고 끝낸다 (그 앞에서 끝나는 말은 그대로)
      const crossAt = KN.landAt == null && KN.landIf != null && notes.length && notes[0].tick < KN.landIf - 2 && notes.some((x) => x.tick >= KN.landIf - 2) ? KN.landIf : null;
      const LA = KN.landAt != null ? KN.landAt : crossAt;
      if (LA != null && mode !== 'final' && mode !== 'theme' && notes.length && notes[0].tick < LA) { // 브레이크 착지 (12-15): 밴드가 돌아오는 1박에 코드톤으로 앉고 거기서 끝
        const kept = notes.filter((x) => x.tick < LA - 2);
        const z = kept[kept.length - 1];
        if (z) {
          z.len = Math.min(z.len, LA - z.tick);
          const ln = landNote(z.midi, LA, z.dt + (LA - z.tick), rng);
          notes.length = 0;
          kept.forEach((x) => notes.push(x));
          if (ln) notes.push(ln);
          if (KN.landAt != null && ln) { ln.len = Math.min(ln.len, 12); keep.brkLand = true; } // 브레이크 착지: 1박에 짧게 앉고 바로 다음 말로
        }
      }
      const capL = st.capL != null ? st.capL : st.curL; // 공부 4차: 잔잔한 칸도 8분 격자로 (st.capL)
      const capN = st.dtCap || capOf(capL); // 공부 15 · 21차: 8분 · 8 · 16분 칸은 꾸밈이 남게 격자를 풀어 둔다 · 27차: 느린 곡 두 배 느낌은 6연음까지
      if (st.curL != null && mode !== 'theme') capBars(notes, capN); // 리듬 칸: 그 리듬의 격자 · 마디마다 음 수 (12-14)
      else if (KN.cap && mode !== 'theme') capBars(notes, KN.cap);
      if (STUDY && STUDY.smooth && st.curL != null && capL <= STUDY.smooth.maxL && mode !== 'theme' && mode !== 'final') smoothLine(notes, STUDY.smooth, capL); // 공부 3차: 줄이고 남은 음을 노래처럼 다시 잇는다
      if (STUDY && STUDY.slots && notes.length) { // 공부 4차: 이 말의 머리와 자리를 적어 둔다 (다음 말의 머리 = 머리 + 자리). 자리가 말보다 짧으면 말이 끝난 뒤로 다시 뽑는다
        const U = curSlot ? curSlot.U : slotU(); // 27차: 자리의 단위
        const Hn = headOf(notes[0].tick, U);
        const z = notes[notes.length - 1];
        if (curSlot) { const lim = (Hn + curSlot.S) * U + Math.round(U * 0.375); if (z.tick < lim - 3 && z.tick + z.len > lim) z.len = lim - z.tick; } // 끝 음을 길게 끌어 다음 머리 마디 2박 반을 넘기면 끝 음만 덜 끈다 (음은 빼지 않는다)
        const Smin = Math.max(1, Math.floor((z.tick + z.len - U / 2) / U) - Hn + 1);
        let S = curSlot ? curSlot.S : null; // 릭이 화성 자리를 찾느라 머리가 밀렸어도 짠 자리 길이는 지킨다 (같은 길이로 받기)
        if (S != null && Hn > curSlot.H) S = Math.max(1, S - (Hn - curSlot.H)); // 머리가 밀린 만큼 자리를 줄여 다음 머리는 짜 둔 격자로 돌아온다
        if (S != null && S < Smin) S = Smin; // 짠 자리를 말이 넘어갔다: 가장 작게 늘린다 (자리를 다시 뽑으면 짝이 깨진다)
        if (S == null) S = pickSlot(STUDY.slots, st.slotS, Smin, rng, null);
        if (STUDY.slots.rest) { // 6차: 말이 끝난 뒤 다음 말까지의 쉼을 실제 쉼 분포에서 뽑아, 짠 자리가 그보다 길면 줄인다 (말이 자리보다 짧게 끝나면 남은 만큼 다 쉬던 것: 두 마디 넘게 쉬기 20%, 실제 1.3%)
          const R = STUDY.slots.rest;
          const bin = weighted(rng, R.map((x, i) => [i, x[2]]));
          const restB = (R[bin][0] + (R[bin][1] - R[bin][0]) * rng()) * (U / BAR); // 박 (27차: 쉼도 시간으로 = 단위만큼 늘이고 줄인다. 실제 쉼은 느린 곡 0.6 ~ 1.1박 · 빠른 곡 2.4 ~ 2.8박)
          const Hr = headOf(z.tick + z.len + Math.round(restB * TPB), U);
          const Smax = Math.max(Smin, Hr - Hn);
          if (S > Smax) S = st.slotS && st.slotS >= Smin && st.slotS <= Smax ? st.slotS : Smax; // 줄일 때는 앞 말과 같은 자리 길이를 먼저 (같은 길이로 받기)
        }
        st.slotH = Hn;
        st.slotS = S;
        st.slotU = U;
      }
      curSlot = null;
      notes.forEach((x) => { const b = Math.floor(x.tick / BAR); st.barUsed.set(b, (st.barUsed.get(b) || 0) + 1); }); // 다음 말이 같은 마디에 들어오면 남은 만큼만
      if (st.barUsed.size > 64) [...st.barUsed.keys()].slice(0, st.barUsed.size - 32).forEach((k) => st.barUsed.delete(k));
      /* 리듬을 바꾸는 규칙이 끝까지 남았나 (길게 끌기가 사이 음을 빼거나 마무리 앞에서 잘리면 사라질 수 있다): 남은 것만 적는다 (머릿속 글이 들리는 것과 같게) */
      if (keep.rules && keep.rules.length) {
        const run16 = () => { let r = 0; return notes.some((x, i) => { r = i && x.tick - notes[i - 1].tick === 3 ? r + 1 : 0; return r >= 3; }); };
        const still = { rl_trip: () => notes.some((x) => [4, 8].includes(mod(x.tick, TPB))), rl_burst: run16, rl_breath: () => notes.some((x, i) => i && x.tick - (notes[i - 1].tick + notes[i - 1].len) >= TPB) };
        keep.rules = keep.rules.filter((x) => !still[x.id] || still[x.id]());
      }
      { // 통째로 치는 릭은 말 전체가 한 습관 (테마 · 마무리는 빼고)
        const wid = verbatim && mode !== 'theme' && mode !== 'final' ? keep.cell || keep.ctx || keep.sec || null : null;
        if (wid) { const tag = wdTag(wid); notes.forEach((x) => { if (!x.wd) x.wd = tag; }); }
      }
      { // 남은 꼬리표 없는 음: 둘 이상 이어지면 '그냥 잇기' 한 덩어리 (흐린 밑줄). 홀로 남은 한 음은 그 테이크에서만 고친다 (12-13)
        let run = [];
        const close = () => { if (run.length >= 2) { const tag = wdTag('free'); run.forEach((x) => { x.wd = tag; }); } run = []; };
        notes.forEach((x) => { if (x.wd) close(); else run.push(x); });
        close();
      }
      dynamics(verbatim ? notes : trim(notes, at), rng); // 테마 그대로: 끄는 음을 코드에 맞춰 자르지 않는다 (사용자가 적은 길이 그대로)
      if (sty && !KN.noTech) articulate(notes, sty.tech, at, div, rng); // 주법은 휴지통에 (12-10 밤, 사용자: "아직 얘 쓰는 건 역시 어색해"). 나중에 습관으로
      if (BOX && BOX.mode !== 'guide') notes.forEach((x) => { if (x.strong && !BOX.core.has(x.midi)) x.strong = false; }); // 손 자리 꽉 · 느슨: 타겟(센 음)은 네 프렛 안의 것만 (통째 릭의 첫 음이 벌린 자리에 오면 그 음은 그냥 릭의 음)
      const hand = positionOf(notes, st.hand ? st.hand.lo : null, BOX || VIEW); // 손 자리 (난수를 쓰지 않는다). VIEW: 음은 그대로 두고 자리만 그 폼 안으로
      notes.forEach((x, i) => { x.place = hand.places[i]; if (hand.units) x.unit = hand.units[i]; }); // unit: 1번 폼이면 그 음을 치는 조각 (깜빡이지 않게 고른 것)
      applyShapes(notes, KN.shapes); // 사용자가 고친 손 모양이 있는 습관은 그 모양으로 (12-13)
      notes.forEach((x) => { if (x.fixPlace) { x.place = x.fixPlace; x.shaped = true; } }); // 배운 문장: 저장한 손 모양 그대로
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
      notes.forEach((x) => { x.pid = id; }); // 어느 말의 음인지 (되감기가 그 말째 버린다)
      first.head = id; // 말의 첫 음: notesAt이 phrase(id) · span(말의 길이, 박)을 붙인다
      first.span = (lastN.tick + lastN.len - first.tick) / TPB;
      first.hand = { lo: hand.lo, hi: hand.hi, s0: hand.s0, s1: hand.s1, move: hand.move, unit: hand.unit }; // unit: 1번 폼이면 이 말을 친 조각 (도 ~ 시)
      // 되풀이 줄이기: 이 말이 쓴 윗 단위를 적어 둔다 (문장이면 틀 · 틀에서 구실마다 쓴 단어 · 다 지은 문장의 모양)
      [keep.ctx, keep.sec, keep.cell, keep.fin].forEach((x) => { if (x) recent.set('id:' + x, first.tick); });
      (keep.rules || []).forEach((x) => recent.set('rule:' + x.id, first.tick)); // 플레이 규칙: 바로 다음 말들에는 같은 규칙을 덜
      let sig = null;
      if (keep.sent) {
        recent.set('tpl:' + keep.sent, first.tick);
        (keep.words || []).forEach((w) => recent.set(`${keep.sent}|${w.role}|${w.id}`, first.tick));
        sig = 'sig:' + keep.sent + ':' + (keep.words || []).filter((w, i, L) => !i || w.role !== L[i - 1].role || w.id !== L[i - 1].id).map((w) => w.role[0] + w.id).join(',');
        recent.set(sig, first.tick);
      }
      if (st.curL != null) st.lastL = st.curL;
      st.log.push({ snap: pendingSnap, level: st.curL, rhythmName: st.capL != null && st.curL != null && st.capL !== st.curL ? ['잔잔 (8분 · 짧게)', '조금 (8분 · 짧게)'][st.curL] || null : st.curL === 3 && STUDY && STUDY.l3 && STUDY.l3.name && st.rp ? STUDY.l3.name : null, id, bar, bars: Math.floor(lastN.tick / BAR) - bar + 1, gap, sig, masks: r.masks, div, mode, rules: keep.rules || [], flip: !!keep.flip, pickups: keep.pickups || [], sent: keep.sent || null, words: keep.words || [], ctx: keep.ctx || null, sec: keep.sec || null, rel: !!keep.rel, fin: keep.fin || null, cell: keep.cell || null, push: keep.push || null, ending: keep.ending || null, theme: th || null, head: !!keep.head, voice: st.voiceNow || null, habit: keep.habit || null, habits: keep.habits || [], arp: !!keep.arpTalk, echo: keep.echo || null, lick: keep.lick || null, motif: r.motif, whole: r.whole, seq: r.seq, pickup: r.pickup, shape, trend: keep.trend, hand: first.hand, style: sty ? st.style : null, turn: !!sty && st.turn, why: sty && st.turn ? st.why : null, notes });
      pendingSnap = null; // 한 번 짓기에서 말이 둘 나오면 둘째 말은 되감기 자리가 없다 (첫 말로 함께 되감는다)
      st.turn = false;
      if (st.log.length > 200) st.log.shift();
    }
    function notesAt(beat, { swing = 0.5 } = {}) {
      WD_SEQ = wdSeq;
      try { return notesAtIn(beat, swing); } finally { wdSeq = WD_SEQ; }
    }
    function notesAtIn(beat, swing) {
      st.now = beat;
      st.swing = swing;
      let guard = 0;
      while (beat * TPB + BAR >= st.free && guard++ < 16) planNext(); // 앞 말이 끝나기 한 마디 앞에서 다음 말을 짓는다
      const out = [];
      while (st.queue.length && st.queue[0].tick < beat * TPB) st.queue.shift(); // 지나간 음
      if (!st.queue.length || st.queue[0].tick >= (beat + 1) * TPB) return out;
      const { off, lay } = feelOf(bpm(), swing); // 공부 7차: 엇박 자리는 빠르기따라
      // 틱 → 박: 스윙 8분은 박 머리를 늦게 · 엇박을 드럼보다 조금 앞에. 꾸민 박과 16분으로 달리는 말(straight)은 고르게, 살짝만 늦게
      const pos = (tick, straight) => { const b = Math.floor(tick / TPB); const k = mod(tick, TPB); return b + (straight ? k / TPB + lay * 0.5 : k === 0 ? lay : k === 6 ? off : k / TPB); };
      while (st.queue.length && st.queue[0].tick < (beat + 1) * TPB) {
        const x = st.queue.shift();
        const nx = st.queue[0];
        const t0 = pos(x.tick, x.straight);
        // 음의 끝: 다음 음이 시작하는 자리를 넘지 않는다 (스윙 8분 다음에 고르게 치는 16분 꾸밈이 오면, 스윙으로 센 끝이 다음 음의 시작보다 뒤다)
        const t1 = Math.min(pos(x.tick + x.len, x.straight), nx ? pos(nx.tick, nx.straight) : Infinity);
        const o = { beat: t0 - beat, dur: Math.max(0.1, (t1 - t0) * x.art), midi: x.midi, vel: x.vel, tick: x.tick, len: x.len }; // tick · len: 박자 그대로의 자리 (기록 모드가 곡의 멜로디로 적는다)
        if (x.dyad != null) o.dyad = x.dyad;
        if (x.bend) o.bend = x.bend;
        if (x.slide) o.slide = x.slide;
        if (x.legato) o.legato = x.legato;
        if (x.place) o.place = x.place;
        if (x.unit != null) o.unit = x.unit;
        if (x.straight) o.straight = true; // 기록 모드가 다시 칠 때 같은 자리에 (12-13)
        if (x.shaped) o.shaped = true; // 저장한 손 모양으로 짚은 음 (손 모양 고치기)
        if (x.wd) { o.wd = x.wd; o.root = x.ch ? x.ch.rootPc : null; } // 어느 습관에서 온 음인지 · 그때 코드의 근음 (손 모양 고치기)
        if (x.head) { o.phrase = x.head; o.span = x.span; o.hand = x.hand; }
        out.push(o);
      }
      return out;
    }
    /* 앞으로 칠 음 (12-12 밤, 사용자: "혹시 손이 가있을 위치를 미리 좀 예견해줄수 있나 어느정도 비슷하게 따라치면서 놀고싶다"):
     *  beat부터 beats박 동안 시작하는, 이미 지어 둔 음 [{ tick, midi, unit }]. 꺼내지 않고 보기만 한다 (말은 한 마디쯤 앞서 지어 두니까 두 박 앞까지는 대개 있다) */
    const ahead = (beat, beats = 2) => st.queue.filter((x) => x.tick >= beat * TPB && x.tick < (beat + beats) * TPB).map((x) => ({ tick: x.tick, midi: x.midi, unit: x.unit }));
    /* 미리 짓기 (12-15, 사용자: "첫 바퀴가 재생될동안 다음바퀴를 준비할 수 있냐? 이거야" · "연주를 생성하면서 연주하는게 이게 메모리(?)상 가능한지"):
     *  untilBeat 박까지 말을 지어 둔다. 한 번에 budgetMs 밀리초 안쪽만 (앱이 쉬는 틈마다 부른다: 소리는 오디오 시계에 미리 예약돼 있어 그동안에도 끊기지 않는다).
     *  → 지어 둔 끝(박). notesAt은 지어 둔 것을 꺼내기만 하고, 모자라면 예전처럼 한 마디 앞에서 짓는다 */
    const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    function prepare(untilBeat, budgetMs = 6) {
      const t0 = nowMs();
      WD_SEQ = wdSeq;
      try {
        let guard = 0;
        while (st.free < untilBeat * TPB && guard++ < 64) {
          const f0 = st.free;
          planNext();
          if (st.free <= f0 || nowMs() - t0 >= budgetMs) break;
        }
      } finally { wdSeq = WD_SEQ; }
      return st.free / TPB;
    }
    /* 되감기: fromTick부터 시작하는 말(과 그 뒤 말)을 버리고, 그 말을 짓기 전으로 돌아간다 → 버린 말 수.
     *  설정(손 자리 · 게이지 …)을 바꾸면 앱이 '한 마디 뒤'부터 되감아, 미리 지어 둔 것도 다음 말부터 새 설정으로 (이미 울리기 시작한 말은 그대로) */
    function rewind(fromTick) {
      const k = st.log.findIndex((p) => p.snap && p.notes && p.notes.length && p.notes[0].tick >= fromTick);
      if (k < 0) return 0;
      const drop = st.log.slice(k);
      const ids = new Set(drop.map((p) => p.id));
      st.queue = st.queue.filter((x) => !ids.has(x.pid));
      drop.forEach((p) => p.notes.forEach((x) => { const b = Math.floor(x.tick / BAR); const n = (st.barUsed.get(b) || 0) - 1; if (n > 0) st.barUsed.set(b, n); else st.barUsed.delete(b); }));
      Object.assign(st, drop[0].snap);
      st.log.length = k;
      return drop.length;
    }
    /* 자리만 다시 짚기 (12-16 밤, 주문서): 손 자리(view, 보이기만)가 바뀌면 fromTick부터의 음은 그대로 두고 지판 자리 · 폼 조각만 지금 손 자리로 (난수를 안 쓴다 → 앞으로 지을 줄도 그대로).
     *  → 다시 짚은 말 수 */
    function replace(fromTick) {
      const d = (dials && dials()) || {};
      const vb = d.view && BOX_MODES.includes(d.view.mode) ? d.view : null;
      const V = vb ? (vb.shape === '1-1' || vb.shape === '1-2' ? formOf(vb, home ? home() : null) : boxOf(vb)) : null;
      let prevLo = null;
      let n = 0;
      st.log.forEach((p) => {
        if (!p.notes || !p.notes.length) return;
        if (p.notes[p.notes.length - 1].tick < fromTick) { if (p.hand) prevLo = p.hand.lo; return; }
        const hand = positionOf(p.notes, prevLo, V);
        p.notes.forEach((x, i) => { if (x.tick < fromTick) return; x.place = hand.places[i]; if (hand.units) x.unit = hand.units[i]; else delete x.unit; x.shaped = false; });
        applyShapes(p.notes.filter((x) => x.tick >= fromTick), d.shapes || null);
        p.notes.forEach((x) => { if (x.tick >= fromTick && x.fixPlace) { x.place = x.fixPlace; x.shaped = true; } });
        const h = { lo: hand.lo, hi: hand.hi, s0: hand.s0, s1: hand.s1, move: hand.move, unit: hand.unit };
        p.hand = h;
        if (p.notes[0].tick >= fromTick) p.notes[0].hand = h;
        if (st.log[st.log.length - 1] === p) st.hand = hand;
        prevLo = hand.lo;
        n++;
      });
      return n;
    }
    return { notesAt, ahead, prepare, rewind, replace, get until() { return st.free / TPB; }, get log() { return st.log; }, phrase: (id) => st.log.find((p) => p.id === id) || null,
      get checks() { return { rechecks: st.rechecks || 0, relevels: st.relevels || 0 }; } }; // 리듬 줄거리 검수로 다시 지은 횟수 (테스트 · 디버그)
  }

  /* 박물관에서 문장 틀을 들려줄 때: 그 코드 하나로 된 네 마디에서 그 틀로만 지은 말 하나 → { ms 음들, lens 다음 음까지의 길이(8분음표 수), words, desc }.
   * habits: 사용자가 켜 둔 단어들 (그 단어들로 문장을 짓는다). 못 지으면 null */
  function sentenceDemo(id, chord, key, habits) {
    const beats = [];
    for (let b = 0; b < 16; b++) beats.push({ chord, key, start: b === 0, beatInBar: b % 4 });
    const words = (habits || []).filter((h) => !SENTENCES.some((x) => x.id === h) && !RULES.some((x) => x.id === h)); // 틀만 또렷이 들리게 플레이 규칙은 빼고
    const sn = SENTENCES.find((x) => x.id === id);
    let best = null;
    let bestN = 0;
    for (let tries = 0; tries < 40 && bestN < (sn ? sn.roles.length : 2); tries++) { // 틀의 구실이 다 들어간 말을 찾는다 (못 찾으면 가장 많이 들어간 것)
      const ses = create({ at: (b) => beats[mod(b, 16)], bpm: () => 100, cycle: 16, home: () => key, dials: () => ({ habits: words.concat([id]), targets: ['3', '7'], noTech: true, sentence: id }) });
      for (let b = 0; b < 32; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((q) => { if (q.sent !== id || q.notes.length < 5) return; const nR = new Set(q.words.map((w) => w.role)).size; if (nR > bestN) { bestN = nR; best = q; } });
    }
    return best ? { ms: best.notes.map((x) => x.midi), lens: best.notes.slice(0, -1).map((x, i) => (best.notes[i + 1].tick - x.tick) / 6), words: best.words, desc: describe(best) } : null;
  }

  /* 박물관에서 플레이 규칙을 들려줄 때 (21차): 그 키의 ii–V–I(네 마디)에서 같은 씨앗으로 말 하나를 두 번 짓는다. 한 번은 규칙 없이, 한 번은 그 규칙을 얹어서.
   *  리듬은 규칙이 바꾸기 전까지 같고, 음은 규칙대로 달라진다 (당겨 · 밀어 치기는 음까지 그대로 옮긴 것).
   *  habits: 사용자가 켜 둔 단어들 (문장 틀 포함) · targets: 타겟음.
   *  → { chords: [코드 이름 넷], a, b: [{ t 처음부터 8분음표 수, l 길이(8분), midi }], say: 얹힌 규칙의 글 } 또는 null */
  function ruleDemo(id, key, habits, targets = ['3', '7']) {
    const K = { pc: mod(key.pc, 12), mode: key.mode === 'minor' ? 'minor' : 'major' };
    const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const sharpKey = K.mode === 'major' ? [2, 4, 7, 9, 11].includes(K.pc) : [4, 6, 9, 11, 1].includes(K.pc);
    const n = (d) => (sharpKey ? SHARP : SEC_NM)[mod(K.pc + d, 12)];
    const chords = K.mode === 'minor' ? [`${n(2)}m7b5`, `${n(7)}7`, `${n(0)}m7`, `${n(0)}m7`] : [`${n(2)}m7`, `${n(7)}7`, `${n(0)}maj7`, `${n(0)}maj7`];
    const ch = chords.map((x) => TH().parseChord(x));
    if (ch.some((c) => !c)) return null;
    const beats = [];
    for (let b = 0; b < 16; b++) beats.push({ chord: ch[Math.floor(b / 4)], key: K, start: b % 4 === 0, beatInBar: b % 4 });
    const words = (habits || []).filter((h) => !RULES.some((x) => x.id === h));
    const one = (s, on) => {
      const ses = create({ at: (b) => beats[mod(b, 16)], bpm: () => 100, cycle: 16, home: () => K, rng: seeded(s * 7919), rrng: seeded(s * 104729), dials: () => ({ habits: on ? words.concat([id]) : words, targets, noTech: true, ruleForce: on ? id : null }) });
      for (let b = 0; b < 16; b++) ses.notesAt(b, { swing: 0.5 });
      return ses.log[0] || null;
    };
    const pack = (p) => p.notes.map((x) => ({ t: x.tick / 6, l: x.len / 6, midi: x.midi }));
    // 들을 만한 말: 8분음표로 지은(16분으로 달리지 않는) 음 여덟 넘게 · 한 마디 반 넘게 · 네 마디 안에 끝나는 말. 규칙을 얹은 쪽이 실제로 달라야 한다. 음이 열 넘는 것을 찾으면 바로, 못 찾으면 가장 긴 것
    let best = null;
    for (let s = 1; s <= 60; s++) {
      const A = one(s, false);
      if (!A || A.div !== 1 || A.notes.length < 8 || A.notes[A.notes.length - 1].tick >= 15 * TPB || A.notes[A.notes.length - 1].tick - A.notes[0].tick < 6 * TPB) continue;
      const B = one(s, true);
      const r = B && (B.rules || []).find((x) => x.id === id);
      if (!r || B.notes[B.notes.length - 1].tick >= 15 * TPB) continue;
      const a = pack(A);
      const b = pack(B);
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      if (!best || a.length > best.a.length) best = { chords, a, b, say: ruleText(r) };
      if (a.length >= 10) break;
    }
    return best;
  }

  /* 리듬 칸 (12-14, 사용자: "해당 프레이즈만 나옴상태에서 중간에 칸이 가있다면 15 25 30 25 15% 이만큼의 가중치를 주는거야 … 왼쪽으로 최대한 가있다? 70 25 4 1 0% …
   *  갑자기 빠르게 달리다가 뜬금없이 급브레이크 밟고 한마디 한음프레이즈같은거 나오는것도 약간이상해서 … 자동모드가 있다면 내부적으로 이 게이지가 점점점 오른쪽으로 갔다가 점점점 왼쪽으로가서 잔잔 고조 잔잔"):
   *  말마다 리듬 하나(0 2분 · 1 4분 · 2 8분 · 3 셋잇단 · 4 16분)를 뽑아 그 리듬으로만 친다. 게이지 자리(0 ~ 4)마다 뽑는 확률, 앞 말과 멀수록 깎는다 (급브레이크 막기) */
  /* 확률 (12-14 다시, 사용자: "확률이 왜 예시 그대로야 확률예시는 임시로 만든건데 이게 괜찮아?" → 실제 솔로 데이터로 "좋아 더 보완이 될것같다"):
   *  가운데(고루)는 그 빠르기의 실제 솔로 분포(jamData.ref.subdiv: 120 ~ 140 BPM이면 음의 57%가 8분 · 16분 20% · 셋잇단 6%, 80 아래는 16분 이하가 76%, 빠를수록 8분)를 말 단위로 옮긴 것.
   *  왼쪽 끝은 2분 · 4분(노래하듯), 오른쪽 끝은 가장 빠르게 — 빠르기가 높으면 16분 대신 셋잇단 · 8분 (손이 실제로 그렇게 간다). 칸 사이는 섞는다.
   *  [빠르기, 2분 · 4분 · 8분 · 셋잇단 · 16분] */
  const LEVEL_MID = [[70, [10, 20, 25, 10, 35]], [105, [10, 20, 35, 10, 25]], [140, [10, 20, 45, 10, 15]], [180, [10, 25, 50, 10, 5]], [220, [15, 30, 45, 10, 0]]];
  const LEVEL_FAST = [[70, [0, 0, 10, 15, 75]], [140, [0, 0, 10, 20, 70]], [180, [0, 0, 30, 35, 35]], [220, [0, 5, 45, 50, 0]]];
  const LEVEL_SLOW = [70, 25, 5, 0, 0];
  const byTempo = (T, bpm) => {
    if (bpm <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (bpm <= T[i][0]) { const f = (bpm - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i][1].map((w, k) => T[i - 1][1][k] * (1 - f) + w * f); }
    return T[T.length - 1][1];
  };
  const LEVEL_NEAR = [1, 0.7, 0.3, 0, 0]; // 앞 말과 칸 차이 0 · 1 · 2 · 3 · 4: 세 칸 넘게는 안 뛴다 (자동에서 게이지를 못 따라가다 한 번에 뛰던 것)
  const LEVEL_NAMES = ['2분', '4분', '8분', '셋잇단', '16분'];
  const LEVEL_CAP = [2, 4, 8, 12, 16]; // 마디마다 · 격자 (마디 ÷ 이 수)
  // 게이지 자리 pos(0 ~ 4) · 빠르기에서의 확률 (0 ~ 2: 느리게 → 고루, 2 ~ 4: 고루 → 빠르게)
  const levelBase = (pos, bpm = 140) => {
    const p = Math.max(0, Math.min(4, pos));
    const mid = byTempo(LEVEL_MID, bpm);
    const [a, b, f] = p <= 2 ? [LEVEL_SLOW, mid, p / 2] : [mid, byTempo(LEVEL_FAST, bpm), (p - 2) / 2];
    return a.map((w, i) => w * (1 - f) + b[i] * f);
  };
  const levelWeights = (pos, prevL, bpm = 140) => levelBase(pos, bpm).map((w, i) => w * (prevL == null ? 1 : LEVEL_NEAR[Math.abs(i - prevL)]));
  /* 판의 리듬 줄거리를 따르기 (12-15 저녁, arrange.js rhythmPath): rp = { R 판이 정한 칸, lo · hi 폭, dir 'up' 쌓기 · 'down' 내려놓기, jump 한 번에 바뀌는 칸 }.
   *  거의 R, 가끔(일곱에 하나쯤) 폭 안의 이웃 칸. 앞 말과는 한 칸까지 (한 번에 바뀌는 칸은 두 칸) · 쌓기는 내려가지 않고 내려놓기는 오르지 않는다.
   *  곧 내려가는 칸이 오면(dropSoon) 위로 바꿔 치지 않는다 */
  function plannedLevel(rp, prevL, rng = Math.random, dropSoon = false) {
    const d = rp.jump ? 2 : 1;
    let lo = rp.lo;
    let hi = rp.hi;
    if (prevL != null) {
      lo = Math.max(lo, prevL - d);
      hi = Math.min(hi, prevL + d);
      if (rp.dir === 'up') lo = Math.max(lo, Math.min(prevL, rp.R));
      if (rp.dir === 'down') hi = Math.min(hi, Math.max(prevL, rp.R));
    }
    if (lo > hi) return prevL > rp.hi ? rp.hi : Math.min(rp.hi, prevL + d); // 폭이 앞 말에서 멀다 (드물다: 긴 16분 말이나 쉼 뒤). 앞 말이 너무 잘게면 폭의 꼭대기로 바로 내려온다 (12-16: 예전엔 앞 말 쪽이 이겨 잔잔에 셋잇단이 났다), 너무 성기게면 예전처럼 한 칸씩 따라 오른다 (급발진 막기)
    const want = Math.max(lo, Math.min(hi, rp.R));
    if (lo === hi || rng() >= 0.15) return want;
    const alt = [want - 1].concat(dropSoon ? [] : [want + 1]).filter((x) => x >= lo && x <= hi);
    return alt.length ? alt[Math.floor(rng() * alt.length)] : want;
  }
  // 자동: 16마디에 걸쳐 0.5 → 3.5 → 0.5 (잔잔 → 고조 → 잔잔)
  const autoLevelPos = (bar) => { const ph = (((bar % 16) + 16) % 16) / 16; return 0.5 + 3 * (ph < 0.5 ? ph * 2 : (1 - ph) * 2); };
  TT.jam = { setStudy, feelOf, SWINGW, tokPath, levelBase, LEVEL_NAMES, levelWeights, autoLevelPos, plannedLevel, shapeKeyOf, sentKeyOf, keyFind, looseOf, octKey, baseKey, placeBy, LO, HI, TPB, BAR, KNOB, boxOf, formOf, BOX_MODES, PICKUPS, COST: COST_BASE, STYLES, SENTENCES, ROLE_NAMES, rolesOf, wordPools, planPts, sentenceDemo, RULES, RULE_FAMS, ruleText, ruleDemo, breathe, sparsen, burst, fragment, HABITS, SECDOMS, KEYLICKS, CLICHES, BORROWS, REL2S, demoChords, demoPads, demoLens, FINALS, CHROMS, PEDALS, CELLS, cellNotes, ENDINGS, endingPath, MUSEUM, MUSEUM_KINDS, demo, seqFill, breath, barsOf, fastRate, ornRate, rhythm, riffRhythm, eventsOf, assign, assignRiff, trim, dynamics, layBackOf, songFeel, styleWeights, bluesify, articulate, positionOf, describe, create };
})(typeof window !== 'undefined' ? window : globalThis);
