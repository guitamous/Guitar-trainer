/*
 * app.js — 화면과 재생 제어 (v2)
 *  - 프리: 지판 전체에 지금 코드의 스케일. 지금 코드의 3·7도(타겟)와 다음 코드의 3·7도(점선 고리)를 보며 자유롭게
 *  - 작곡: 곡(마디를 한 줄로)을 진행 줄 아래 패널에서 바로 만들고 고치며, 칸마다 목표음을 지판을 눌러 정한다.
 *    마디 범위(Shift)로 복사·끼워넣기·덮어쓰기·지우기·조옮김, 그 구간만 반복 재생 (내부 방식 이름은 'line')
 *  - 앱은 타겟을 골라 주지 않는다. 보여 주고(프리), 내가 고른 걸 기억하고 들려준다(작곡)
 *  - 재생: 전체 반복 / 구간 반복 / 한 번. 재생 중에는 고친 칸 = 지금 연주되는 칸. 진행 줄을 누르면 거기로 건너뛴다
 */
(function () {
  'use strict';
  const { theory: TH, fretboard: FB, audio: AU, presets: PR, lines: LN, Fretboard, Song } = window.TT;
  const HM = window.TT.harmony; // 코드 점수 (목표음 먼저 → 코드)
  const BAND = window.TT.band; // 반주 밴드: 스타일별 베이스 · 프레이즈 필 · 목표음 반응 (docs/band.md)
  const JAM = (window.TT.jamData && window.TT.jam) || null; // 잼 파트너: 짧은 멜로디를 지어 들려주고 쉰다. 리듬 표(jamdata.js)가 있어야 한다 (docs/jam.md)
  const SH = window.TT.shapes; // 모양 상자: 타겟(3·7도)이 나오는 자리 (손 모양 1번·2번)
  const LK = window.TT.licks; // 라인 맛보기 (프리): 진행 위에 박자까지 적어 둔 라인을 따라 친다
  const SONGS = window.TT.songLibrary;
  const PE = window.TT.ProgEditor;
  const PK = window.TT.ProgPicker;
  const DR = window.TT.drums;
  const DE = window.TT.DrumEditor;
  const LIB = window.TT.progLibrary;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mod = (n, m) => ((n % m) + m) % m;

  /* 게이지의 칸 (12-13, 사용자: "간단 복잡에서는 단계대로 달라붙게해줘 / 단어 문장도 달라붙는게 낫지? / 유의미한 계단으로 만들어줘"): 값은 그대로 0 ~ 1, 게이지는 칸 번호 */
  const DENSE_STEPS = [
    // 리듬 칸 (12-14, 사용자: "해당 프레이즈만 나옴상태에서 중간에 칸이 가있다면 15 25 30 25 15% … 왼쪽으로 최대한 가있다? 70 25 4 1 0%"): 말마다 리듬 하나(2분 · 4분 · 8분 · 셋잇단 · 16분)를
    //  이 칸의 확률로 뽑아 그 리듬으로만 친다 (jam.js LEVEL_W · levelWeights). v는 예전 경향(숨 · 끌기)을 가운데로 두고 리듬 칸이 정한다. (그 전: 마디마다 최대 음 수 2 · 4 · 8 · 12 · 16)
    // 확률은 빠르기를 따라 (jam.js levelBase: 가운데 = 그 빠르기의 실제 솔로 분포). 이름 옆 숫자는 syncDials가 지금 BPM으로
    { v: 0, name: '느리게', hint: '2분 · 4분 위주 (노래하듯)' },
    { v: 0.25, name: '조금 느리게', hint: '느리게와 고루 사이' },
    { v: 0.5, name: '고루', hint: '이 빠르기의 실제 재즈 솔로처럼', rec: true },
    { v: 0.75, name: '조금 빠르게', hint: '고루와 빠르게 사이' },
    { v: 1, name: '빠르게', hint: '가장 잘게 (느린 곡은 16분 · 빠른 곡은 셋잇단 · 8분으로 달리기)' },
  ];
  const SENT_STEPS = [
    // 넓힌 뜻 (12-13, 사용자: "내가 의도한게 진짜 단어 문장이긴 했는데" → "맞아 그렇게 해보자"): 완성된 말(문장 틀 · 통째 릭 · 저장한 문장)을 얼마나 쓰나
    { v: -1, name: '단어 위주', hint: '문장 틀을 덜 따르고 단어를 그때그때 자유롭게 이어요. 통째로 치는 릭도 줄여요' },
    { v: 0, name: '기본', hint: '지금 연주 그대로 (문장 틀은 켜 둔 대로, 저장한 문장은 안 꺼내요)', rec: true },
    { v: 0.5, name: '문장 자주', hint: '통째로 치는 릭이 더 자주 (1.5배), 저장한 문장도 섞여요 (말 열에 다섯쯤: 문장이 열둘 넘게 쌓였을 때)' },
    { v: 1, name: '문장 위주', hint: '아는 말(통째 릭 두 배 · 저장한 문장)이 가장 많이' },
  ];
  // 추천 칸 (12-13, 사용자: "그렇게 하자 그럼 리셋하면 일단 항상 추천대로 체크되어있는걸로"): 게이지 아래 점 · 더블클릭하면 이 칸으로 · 처음 값
  const recV = (L) => (L.find((x) => x.rec) || L[0]).v;
  let sentFresh = true; // 앱을 열고 처음 그릴 때 단어 ↔ 문장을 추천 칸으로 (추천 칸은 쌓인 문장 수를 봐야 해서 처음 그릴 때 정한다)
  const stepIdx = (L, v) => L.reduce((b, x, i) => (Math.abs(x.v - v) < Math.abs(L[b].v - v) ? i : b), 0);
  // ---------- 설정 ----------
  const DEFAULTS = {
    mode: 'free', bpm: 90, volume: 0.8,
    chords: true, bass: true, click: true, countIn: false, targetSound: false,
    jam: false,          // 잼 파트너 (12-10): [시작] 옆 단추. 켜면 치고 끄면 끝 (슬라이더 · 난이도 없음)
    jamShow: false,      // 잼 파트너가 치는 음을 지판에 보이기 (설정 창. 기본은 끔: 소리로만 받게)
    jamHand: true,       // 잼 파트너의 손 자리를 지판에 흐린 띠로 (12-10 오후, 사용자: "정확히 어딘지는 모르고 손이 거기 있으니까 대강 보는 거였지")
    jamHold: 'free', jamHoldLo: 5, // 손 자리 고정 (12-12): 'free' 자유 · 'guide' 기준 · 'loose' 느슨 · 'tight' 꽉, 박스의 검지 프렛 (네 프렛: lo ~ lo+3)
    jamSentW: 0, // 게이지 단어 ↔ 문장 (12-13): 0 단어(새 조합) ~ 1 문장(저장한 문장 꺼내 치기)
    jamSentRec: null, // 그 게이지의 추천 칸 값 (문장 수를 따라 옮겨 간다: 게이지가 거기 있었으면 같이)
    takeSlots: null, // 테이크 칸 수 (12-13): null이면 곡 길이로 (4 · 3 · 2), 1~4면 그 수
    perfJam: 'with', // 주문서의 잼 파트너 (12-16 밤): 'with' 같이 · 'none' 반주만 (밴드만, 내가 솔로)
    perfBpmReco: true, perfBpm: 120, // 주문서의 빠르기 (12-16 밤): 추천(곡에 맞는 빠르기) · 직접 정한 값. [시작]하면 이 빠르기가 기준 템포 (perfBase)
    perfHead: true, perfStory: 'auto', perfHeat: 0, // 주문서 (12-16 밤): 첫 바퀴는 테마 · 첫 판의 줄거리('auto' 맡기기 · arch · build · hot · waves) · 세기(-1 잔잔하게 · 0 보통 · 1 뜨겁게)
    perfEngine: 'jam', // 잼 파트너 엔진 (12-17): 'jam' 지금 엔진 · 'friend' 새 엔진 '코드톤 친구' (js/friend.js) · 'skel' 코드톤 친구의 뼈대만 (들어 보기용, 12-17 밤)
    perfVoice: 'bebop', // 말투 (12-16 밤, study.js VOICES): 연주자 모드가 쌓는 공부 규칙의 갈래. 'bebop' 지금까지 배운 것 다 · 'swing' 스윙 시대(25차)를 덮는다 · 'mix' 섞기 (말마다 둘 중 하나)
    recoAt: 0, // 잼 파트너가 권할 스탠더드 (12-15 밤): presets.js RECO의 몇째. [좋아]로 치면 다음 곡으로
    shapeFix: {}, // 손 모양 고치기 (12-13): { 손 자리 모양(free · box · 1-1 · 1-2 · both(6줄 · 5줄 폼 공통)): { 습관 열쇠: [[줄, 첫 음에서 몇 프렛], …] } }
    voicePreset: 0, // 기본 원형을 넣은 판 (12-13: 1 = 쉘 · 드롭2 · 드롭3 · 3화음 원형 · 12-14: 2 = 다섯 프렛 벌어지는 자리바꿈을 뺌, voicing.js presets)
    voicings: [], // 컴핑 (12-13, docs/comping.md): 내 보이싱 [{ id, name, notes: [[줄, 도수], …] }] (C maj7 기준으로 찍은 줄마다의 도수: voicing.js)
    voiceOff: {}, // 보이싱을 뺀 코드 종류 { 보이싱 id: { 코드 종류: true } } (사용자: "너무 이상하다 하는건 제외하기")
    voiceBan: [], // 연주 중에 뺀 손 모양 ['shape:줄@프렛차이 …'] (12-13)
    compShow: false, compSound: false, compBox: true, compAuto: false, compFeel: 'auto', compBoxLo: 5, // compBox: 박스로 자리 잡기 · compBoxLo: 그 박스의 검지 프렛 (네 프렛, 12-13). 리딩은 자동 하나 (예전 compLead: 가까이 · 탑노트)
    // compAuto: 자동 텐션 (12-13: 끔 ~ 많이 게이지였다가 켜기 · 끄기로. 이유가 있을 때만 넣고, 얼터드는 잼 파트너와 같은 계획) // 컴핑 줄: 지판에 보이싱 · 반주를 보이싱으로 · 리딩 방식 ('near' 가까이(손 박스) · 'top' 탑노트)
    shapeAvoid: {}, // 기피 (12-13): { 손 자리 모양: { 열쇠: true } } 잼 파트너가 그 모양에서는 이 단어 · 문장을 안 친다
    jamRecOn: true, // 잼 파트너 기록 (12-12 밤): 켜 두고 시작하면 파트너가 친 것을 쌓는다 → [기록 열기]로 곡으로. 처음부터 켬 (사용자: "기록은 항상 켜져있고")
    chordView: 'chord', // 악보의 코드 보기 (12-12 밤): 'chord' 코드 이름 · 'degree' 키의 도수 (ii7 V7 Imaj7)
    rollLevel: 1, rollBars: 0, // 진행 돌리기 (12-12): 복잡성 0~4 · 길이 0 아무거나 · 8 · 16
    jamHoldShape: '1-1', // 손 자리 모양 (12-12 밤): 'box' 네 프렛 박스(끌어 옮김) · '1-1' · '1-2' 1번 폼 통짜(곡의 키를 따라 저절로)
    jamMind: true,       // 잼 파트너의 생각을 악보 아래에 보이기 (12-10 오후, 사용자: "잼 파트너의 머릿속을 좀 보여 주는 거야")
    jamHabitsOn: [], // 습관 박물관에서 켜 둔 '처음에는 꺼 둔' 습관(4차부터: 경우의 수로 만든 것)의 id
    jamHabitsOff: [], // 습관 박물관에서 꺼 둔 시퀀스 습관의 id
    jamSeq: 0, // 습관: 스케일 시퀀스로 치는 말의 비율 (0~1. 임시 게이지, 12-10 밤)
    jamDense: 0.5, jamDenseAuto: false, jamOut: 0.5, jamMix: null, // 잼 파트너 게이지 (12-10 밤): 간단 ↔ 복잡 · 가이드톤 ↔ 우주 (0~1, 가운데면 예전 그대로) · 말투 비율 { bebop, melody, blues } (null이면 곡을 보고)
    jamTheme: true,      // 곡에 멜로디가 있으면 잼 파트너가 테마와 가깝게 · 멀게를 섞어 치기 (12-10 밤). 끄면 멜로디를 안 본다
    jamStyles: true,     // 잼 파트너가 말투(비밥 · 노래하듯 · 블루지)를 바꿔 가며 치기 (12-10 오후). 끄면 오전 판처럼 한 가지로
    scaleView: 'scale', targetSet: ['3', '7'], targetMode: 'guide', tensionColor: true, guideRing: true, endTonic: true, rhythmKind: 'click', labelMode: 'note', showNext: true, showLinks: true, showPrev: true, scoreRows: 'one', autoAdvance: true, panelOpen: true,
    pearlAll: false,     // 작곡: 고른 목표음과 같은 음(모든 옥타브·모든 줄)을 지판 전체에 진주로. 고른 음을 따라가되 옥타브·자리는 자유롭게
    cellTarget: 'degree', // 진행 줄 칸의 목표음: 'degree' 도수만 · 'both' 음이름+도수 · 'note' 음이름만
    quiet: false,        // 조용히 듣기 (압축을 세게: 작게 틀어도 약한 음·저음이 들리게)
    targetOct: 'off',    // 목표음 '소리'만 옥타브 위로: 'off' · 'low' 낮은 음(G3 아래)만 · 'always' 늘 (지판·도수는 그대로)
    harmLevel: 2,        // 목표음 먼저 → 코드: 후보 범위 0 I·IV·V · 1 키 안 · 2 세컨더리(+키 밖 ii) · 3 대리
    harmScore: true,     // 후보 칩에 점수 색 (연두 흔함 · 보라 희귀)
    compTone: 'guitar', jamTone: 'warm', // 컴핑 소리 (12-14): 'guitar' 기타 줄 — 손가락으로 치는 느낌은 재즈 아치탑 · 긁는 느낌은 나일론 · 'synth' 예전 소리(삼각파 + 사인). 잼 파트너 소리: 'warm' · 'archtop' · 'nylon' 기타 줄 · 'synth' 예전 소리
    // (처음 기타 줄 하나였을 때 사용자: "소리가 매우 안좋은데....?!?!" → 결을 들어 보고: "재즈아치탑 손가락 -> 화음 나일론 -> 스트로크 … 아치탑은 기본적인 컴핑 나일론은 스트로크해야할일 있는 코드연주에서 … 따듯하게 아치탑 보사 셋다 솔로연주에는 좋은것같아 … 저거 3개는 일단 써보게 해줄래???")
    chordStyle: 'auto', // 코드 리듬 (12-14, comp.js): 'auto' 드럼 패턴 느낌으로 끊어 치기 · 'pad' 칸마다 한 번 길게 (예전 소리). 곡마다 그루브에 같이
    bandScenes: true, // 장면 바꾸기 (12-14 밤, scene.js)
    study: 'off', // 공부 차수 (12-15 밤, study.js): 'off' 지금 그대로 · 's1' 1차 … 고른 차수에서 배운 것만 밴드가 쓴다
    perf: 'player', // 연주자 · 머신 (12-15, arrange.js): 'player' 연주자 = 판(줄거리)을 미리 짜고 다 같이 그대로 · 'machine' 머신 = 사용자의 설정 그대로 (예전 모습)
    bassStyle: 'auto', // 베이스: 'simple' 1박 근음·3박 5도 · 'auto' 드럼 패턴 따라 (워킹·투필·셔플 부기·발라드·보사·8비트·펑크). 곡마다 그루브에 같이
    bandReact: true,     // 작곡: 반주(베이스)가 목표음에 반응 (목표음 음높이 피하기, 목표음 칸 앞 음 짧게). 곡마다 그루브에 같이
    // 모양 상자 (shapes.js): 켜면 지금 코드의 타겟(금색)과 다음 코드 고리가 상자 안에서만 나온다. 나머지 점은 그대로
    boxShape: 'off',     // 'off' 끔 · '1' 1번 · '2' 2번 · '12' 1번부터 번갈아(1+2+1) · '21' 2번부터 번갈아(2+1+2)
    boxFamily: 'auto',   // 'auto' 키 따라 · 'major' 메이저 모양 · 'minor' 마이너 모양 (키와 다르면 관계조 1도에)
    boxString: 6,        // 1도가 있는 줄 (상자가 시작하는 줄)
    boxTones: 'guide',   // 상자 안 타겟: 'guide' 3·7도 · 'chord' 코드톤 전부(1·3·5·7). 상자가 켜져 있을 때만
    boxRange: '1',       // '1' 1옥타브 · '2' 2옥타브 · 'all' 제한 없음 (1번은 6·4·2 / 5·3·1번줄, 2번은 6·3 / 5·2 / 4·1번줄, 번갈아는 줄이 남는 데까지)
    repeat: 'all', // 재생: 'all' 전체 반복 · 'range' 구간 반복(작곡에서 고른 마디) · 'once' 한 번
    // 드럼머신 (drums.js): 패턴은 기본 패턴 id, 'mine:<id>'(내 패턴), 'custom'(편집한 패턴 S.drumCustom)
    drums: false, drumPattern: 'swing', drumSwing: 64, drumFill: '8', drumComp: true, drumHuman: true, drumVolume: 0.7,
    // 반주 파트 음량 (위쪽 게이지). 1이 예전 크기
    chordVol: 1, bassVol: 1, clickVol: 1, targetVol: 1, jamVol: 1, jamSound: true, // jamVol · jamSound: 잼 파트너 음량 · 소리 켜기 (12-13)
    viewMore: false, // 지판 아래 [보기 ▾]를 펼쳐 두었나 (12-04)
    boxLab: { tool: 'drag', cells: [], list: [] }, trashOut: [], // 박스 만들기 (프리) · 휴지통에서 꺼내 쓰는 기능 (이 기기)
  };
  const STORE = 'chordtone-target/v2';
  const OLD_STORE = 'chordtone-target/v1'; // 예전 버전 설정: 처음 한 번 템포·반주·드럼·진행을 옮겨 온다
  const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const S = (() => {
    const now = readJSON(STORE);
    if (now && typeof now === 'object') return Object.assign({}, DEFAULTS, now);
    const old = readJSON(OLD_STORE) || {};
    const keep = {};
    ['bpm', 'volume', 'chords', 'bass', 'click', 'labelMode', 'drums', 'drumPattern', 'drumSwing', 'drumFill', 'drumComp', 'drumHuman', 'drumVolume', 'drumCustom', 'prog', 'customProg']
      .forEach((k) => { if (k in old) keep[k] = old[k]; });
    return Object.assign({}, DEFAULTS, keep);
  })();
  const TARGET_DEGS = ['R', '3', '5', '7', '9', '11', '13'];
  let setGen = 0; // 설정을 바꾼 횟수 (연주자 모드의 미리 짓기가 바뀐 설정을 알아채 다음 말부터 다시 짓는다, 12-15)
  const save = () => { setGen++; try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 저장할 수 없는 환경 */ } perfGoQueue(); }; // perfGoQueue: [연주자 모드] 단추의 금색 (12-15 저녁)
  /* 그루브 = 템포·드럼 설정. 곡마다 들고 있다가 곡을 부르면 같이 불러온다 (블루스면 셔플 드럼).
   * 작곡에서 템포·드럼을 바꾸면 지금 곡의 그루브도 바뀐다 */
  const GROOVE_KEYS = ['bpm', 'drums', 'click', 'drumPattern', 'drumSwing', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'chordStyle', 'bandReact'];
  // 내장 진행의 드럼 스타일마다 처음 템포 (곡에서 바꾸면 그 곡에 남는다)
  const STYLE_BPM = { swing: 120, two: 120, hat24: 120, ballad: 66, bossa: 130, shuffle: 100, rock8: 100, funk16: 96 };
  const clampNum = (v, lo, hi, def, int) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, int ? Math.round(n) : n)) : def; };
  /* 학습 모드로 닫았던 기기 (12-11에 학습 모드를 지웠다): 학습에 들어가기 전의 곡 · 템포 · 드럼으로 프리에서 연다 (학습 곡은 버린다) */
  if (S.mode === 'learn') {
    const g = S.grooveAway && typeof S.grooveAway === 'object' ? S.grooveAway : {};
    GROOVE_KEYS.forEach((k) => { if (k in g && typeof g[k] === typeof DEFAULTS[k]) S[k] = g[k]; });
    if (g.drumCustom) S.drumCustom = g.drumCustom;
    if (S.songAway) S.song = S.songAway;
    S.mode = 'free';
  }
  delete S.songAway;
  delete S.grooveAway;
  if (!['free', 'line'].includes(S.mode)) S.mode = DEFAULTS.mode;
  if (S.mode === 'line' && !S.panelOpen) S.mode = 'free';
  if (S.jamHold !== 'free') S.jamHold = S.jamHoldShape === 'box' ? 'guide' : 'loose'; // 손 자리 네 가지로 줄임 (12-13): 예전 꽉 · 느슨 · 기준을 맞춘다
  S.jamRecOn = !!S.jam; // 열 때 기록은 늘 켜고 시작 (12-13, 사용자: "새로고침하면 마지막 설정인 녹음 off값을 따라가는데 그냥 무조건 일단 On 시작으로"). 잼 파트너가 꺼져 있으면 기록도 꺼진 채 (켜면 같이 켜진다)
  if (!S.shapeFix || typeof S.shapeFix !== 'object' || Array.isArray(S.shapeFix)) S.shapeFix = {};
  if (!S.shapeAvoid || typeof S.shapeAvoid !== 'object' || Array.isArray(S.shapeAvoid)) S.shapeAvoid = {};
  if (!Array.isArray(S.voicings)) S.voicings = [];
  if (!(Number(S.voicePreset) >= 1) && window.TT.voicing) { S.voicings = window.TT.voicing.presets(); S.voiceOff = {}; S.voiceBan = []; S.voicePreset = 1; }
  if (Number(S.voicePreset) === 1 && window.TT.voicing) { // 2판 (12-14): 손이 다섯 프렛 벌어지는 자리바꿈 넷을 뺀 원형으로. 원형만 바꾸고 직접 찍은 보이싱 · 뺀 모양 · 뺀 코드 종류는 그대로
    const mine = S.voicings.filter((v) => !v.preset);
    S.voicings = window.TT.voicing.presets().concat(mine);
    S.voicePreset = 2;
  } // 12-13, 사용자: "일단 자리바꿈한거 싹 지워주고 … 그냥 모양 싹 지우고 너한테 맡겨볼래" → 찍어 둔 것을 원형으로 바꾼다 (바로 전 것은 data/db.bak.js · git)
  S.voicings = S.voicings.filter((v) => v && typeof v.id === 'string' && ((Array.isArray(v.notes) && v.notes.length) || (v.map && typeof v.map === 'object' && Object.keys(v.map).length))); // 줄마다 도수(notes) · 음마다 자리(map) 둘 다 (12-13: 예전엔 notes만 남겨서 매핑 보이싱이 열 때마다 지워졌다. 사용자: "내 보이싱이 왜 날아갔어?")
  if (!S.voiceOff || typeof S.voiceOff !== 'object' || Array.isArray(S.voiceOff)) S.voiceOff = {};
  if (S.compLead != null) { S.compBox = true; delete S.compLead; } // 리딩을 자동 하나로 (12-13): 박스는 켜고 시작 (사용자: "어차피 같은자리에서 리딩연습을 하는게 좋겠다")
  S.compBox = S.compBox !== false;
  if (S.compTension != null) { S.compAuto = Number(S.compTension) > 0; delete S.compTension; } // 예전 텐션 게이지가 끔이 아니었으면 켬
  S.compAuto = !!S.compAuto;
  if (!S.bassAutoV1) { S.bassStyle = 'auto'; S.bassAutoV1 = true; } // 베이스를 '드럼 따라'로 한 번 옮긴다 (12-14 밤: 장면이 베이스까지 바꾸려면). 그 뒤로 고른 것은 그대로
  if (typeof S.bandScenes !== 'boolean') S.bandScenes = true;
  if (S.study !== 'off' && !(TT.study && TT.study.byId(S.study))) S.study = 'off';
  if (!['auto', 'pad'].includes(S.chordStyle)) S.chordStyle = 'auto'; // 코드 리듬 (12-14)
  if (!['guitar', 'synth'].includes(S.compTone) || !S.compToneSet) S.compTone = 'guitar'; // 직접 고르기 전에는 기타 줄 (손가락 아치탑 · 긁기 나일론)
  if (!['synth', 'warm', 'archtop', 'nylon'].includes(S.jamTone)) S.jamTone = 'warm';
  delete S.gtrTone;
  if (!['auto', 'shell', 'full', 'triad'].includes(S.compFeel)) S.compFeel = 'auto'; // 느낌 (12-13 다음날)
  S.compBoxLo = clampNum(S.compBoxLo, 1, FB.MAX_FRET - 3, 5, true);
  S.voiceBan = Array.isArray(S.voiceBan) ? S.voiceBan.filter((k) => typeof k === 'string' && k.startsWith('shape:')) : []; // 처음 만든 '보이싱|종류|텐션' 열쇠는 너무 넓게 빼서 버림 // 패널이 닫혀 있으면 프리 (12-13: 모드 = 곡 편집 패널을 열었는가)
  S.bpm = clampNum(S.bpm, 40, 240, DEFAULTS.bpm, true);
  S.volume = clampNum(S.volume, 0, 1, DEFAULTS.volume);
  if (!['off', 'scale', 'penta', 'chord', 'guide'].includes(S.scaleView)) S.scaleView = DEFAULTS.scaleView;
  if (!['degree', 'key', 'note'].includes(S.labelMode)) S.labelMode = DEFAULTS.labelMode;
  if (typeof S.endTonic !== 'boolean') S.endTonic = true;
  if (!['click', 'drums'].includes(S.rhythmKind)) S.rhythmKind = S.drums ? 'drums' : 'click';
  ['tensionColor', 'guideRing'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = true; }); // 지판의 색: 텐션 청록 · 가이드톤 금색 고리
  S.targetSet = Array.isArray(S.targetSet) ? TARGET_DEGS.filter((x) => S.targetSet.includes(x)) : ['3', '7']; // 타겟음: 켜 둔 도수들
  // 타겟음 셋 (12-13): 'auto' 자동(3 · 7 + 그 칸 컴핑의 텐션) · 'chord' 코드톤 · 'guide' 가이드톤 · 'custom' 도수마다(휴지통의 칩으로 고른 것)
  if (!['auto', 'chord', 'guide', 'custom'].includes(S.targetMode)) S.targetMode = S.targetSet.join() === 'R,3,5,7' ? 'chord' : 'guide';
  if (S.targetMode === 'custom' && TT.trash && TT.trash.byId('target-degrees') && !(S.trashOut || []).includes('target-degrees')) S.targetMode = 'guide'; // 칩이 휴지통에 있으면 직접 조합은 못 고른다
  if (S.targetMode === 'auto' && TT.trash && TT.trash.byId('target-auto') && !(S.trashOut || []).includes('target-auto')) S.targetMode = 'guide'; // [자동]이 휴지통에 있으면 가이드톤 (12-16 밤)
  if (S.targetMode === 'chord') S.targetSet = ['R', '3', '5', '7'];
  else if (S.targetMode !== 'custom') S.targetSet = ['3', '7']; // 자동도 바탕은 가이드톤
  if (!['degree', 'both', 'note'].includes(S.cellTarget)) S.cellTarget = DEFAULTS.cellTarget;
  if (!['off', 'low', 'always'].includes(S.targetOct)) S.targetOct = DEFAULTS.targetOct;
  if (typeof S.quiet !== 'boolean') S.quiet = DEFAULTS.quiet;
  if (![0, 1, 2, 3].includes(S.harmLevel)) S.harmLevel = DEFAULTS.harmLevel;
  if (typeof S.harmScore !== 'boolean') S.harmScore = DEFAULTS.harmScore;
  if (!['simple', 'auto'].includes(S.bassStyle)) S.bassStyle = DEFAULTS.bassStyle;
  if (!['off', '1', '2', '12', '21'].includes(S.boxShape)) S.boxShape = DEFAULTS.boxShape;
  if (!['auto', 'major', 'minor'].includes(S.boxFamily)) S.boxFamily = DEFAULTS.boxFamily;
  S.boxString = clampNum(S.boxString, 1, 6, DEFAULTS.boxString, true);
  if (!['1', '2', 'all'].includes(S.boxRange)) S.boxRange = DEFAULTS.boxRange;
  if (!['guide', 'chord'].includes(S.boxTones)) S.boxTones = DEFAULTS.boxTones;
  ['chords', 'bass', 'click', 'countIn', 'targetSound', 'showNext', 'showLinks', 'showPrev', 'autoAdvance', 'panelOpen', 'drums', 'drumComp', 'drumHuman', 'pearlAll', 'bandReact', 'jam', 'jamShow', 'jamHand', 'jamMind', 'jamStyles', 'jamTheme']
    .forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
  S.drumVolume = clampNum(S.drumVolume, 0, 1, DEFAULTS.drumVolume);
  ['chordVol', 'bassVol', 'clickVol', 'targetVol', 'jamVol'].forEach((k) => { S[k] = clampNum(S[k], 0, 1, DEFAULTS[k]); });
  if (typeof S.jamSound !== 'boolean') S.jamSound = true;
  S.jamDense = clampNum(S.jamDense, 0, 1, 0.5);
  S.jamDense = recV(DENSE_STEPS); // 열 때는 늘 추천 칸에서 (12-13, 사용자: "새로고침할때 자동으로 점으로 안가있고 지맘대로 가있어")
  S.jamSentW = SENT_STEPS[stepIdx(SENT_STEPS, Number(S.jamSentW) || 0)].v;
  if (S.jamSentRec != null) S.jamSentRec = SENT_STEPS[stepIdx(SENT_STEPS, Number(S.jamSentRec) || 0)].v; // 칸이 바뀐 것에 맞춘다 (12-13)
  S.jamOut = clampNum(S.jamOut, 0, 1, 0.5);
  S.jamSeq = clampNum(S.jamSeq, 0, 1, 0);
  if (!['free', 'guide', 'loose', 'tight'].includes(S.jamHold)) S.jamHold = 'free';
  S.jamHoldLo = clampNum(S.jamHoldLo, 1, FB.MAX_FRET - 3, 5, true);
  if (!['box', '1-1', '1-2'].includes(S.jamHoldShape)) S.jamHoldShape = '1-1';
  if (!['chord', 'degree'].includes(S.chordView)) S.chordView = 'chord';
  if (![0, 1, 2, 3, 4].includes(S.rollLevel)) S.rollLevel = 1;
  if (![0, 8, 16].includes(S.rollBars)) S.rollBars = 0;
  S.jamHabitsOff = Array.isArray(S.jamHabitsOff) ? S.jamHabitsOff.filter((x) => typeof x === 'string').slice(0, 1000) : [];
  S.jamHabitsOn = Array.isArray(S.jamHabitsOn) ? S.jamHabitsOn.filter((x) => typeof x === 'string').slice(0, 1000) : [];
  S.jamMix = S.jamMix && ['bebop', 'melody', 'blues'].every((k) => Number.isFinite(S.jamMix[k]) && S.jamMix[k] >= 0) && S.jamMix.bebop + S.jamMix.melody + S.jamMix.blues > 0 ? { bebop: S.jamMix.bebop, melody: S.jamMix.melody, blues: S.jamMix.blues } : null;
  if (typeof S.viewMore !== 'boolean') S.viewMore = DEFAULTS.viewMore;
  if (!S.labelStd) { S.labelMode = 'note'; S.labelStd = 1; } // 점 안 글자의 기본을 음이름으로 (12-09 밤, 사용자: "음이름을 스탠다드로"). 이 기기에서 한 번만 바꾼다: 그 뒤에 고른 것은 그대로
  if (!S.countStd) { S.countIn = false; S.countStd = 1; } // 카운트인의 기본을 끔으로 (12-10, 사용자: "카운트다운은 일단 기본적으로 꺼주고"). 이 기기에서 한 번만 끈다: 그 뒤에 설정에서 켠 것은 그대로
  { // 박스 만들기: cells ['줄:프렛'] · list [{ name, cells }]
    const okCell = (c) => typeof c === 'string' && /^[1-6]:(\d|1[0-5])$/.test(c);
    const b = S.boxLab && typeof S.boxLab === 'object' ? S.boxLab : {};
    S.boxLab = { tool: b.tool === 'click' ? 'click' : 'drag', cells: (Array.isArray(b.cells) ? b.cells : []).filter(okCell), list: (Array.isArray(b.list) ? b.list : []).filter((x) => x && typeof x.name === 'string' && Array.isArray(x.cells)).map((x) => ({ name: x.name.slice(0, 40), cells: x.cells.filter(okCell) })) };
  }
  if (!['one', 'all'].includes(S.scoreRows)) S.scoreRows = 'one'; // 악보: 한 줄(지금 4마디만) · 여러 줄(곡 전체)
  S.trashOut = (Array.isArray(S.trashOut) ? S.trashOut : []).filter((id) => typeof id === 'string' && TT.trash && TT.trash.byId(id)); // 휴지통에서 꺼내 쓰는 기능 (이 기기)
  if (TT.trash && TT.trash.byId('shape-box') && !S.trashOut.includes('shape-box')) S.boxShape = 'off'; // 모양 상자: 휴지통에 있는 동안은 꺼 둔다
  delete S.soloSet; // 예전 솔로 만들기 설정 (12-07에 뺐다)
  delete S.soloSound;
  // 지운 기능의 설정 (12-11: 학습 모드 · 작곡의 [연습] 탭. 휴지통 1~10번)
  ['lickId', 'lickSound', 'lickVol', 'lickOpen', 'lickOct', 'lickRotate', 'lickRamp', 'lickAlt', 'lickPlaced', 'learnPos', 'learnAuto', 'composeTab',
    'drillSound', 'drill', 'drillLadder', 'drillRotate', 'drillSlide', 'drillDone', 'drillMode', 'drillPick', 'drillView'].forEach((k) => { delete S[k]; });
  if (!DR.FILLS.includes(S.drumFill)) S.drumFill = DEFAULTS.drumFill;
  S.drumCustom = S.drumCustom ? DR.normalize(S.drumCustom) : null;
  if (typeof S.drumPattern !== 'string') S.drumPattern = DEFAULTS.drumPattern;
  if (!['all', 'range', 'once'].includes(S.repeat)) S.repeat = DEFAULTS.repeat;
  if (!['player', 'machine'].includes(S.perf)) S.perf = DEFAULTS.perf;

  // ---------- 진행 ----------
  // S.prog = { source: 'preset'|'saved'|'custom', id, name, text, key: { pc, mode } }
  const okKey = (k) => !!k && Number.isInteger(k.pc) && k.pc >= 0 && k.pc < 12;
  const normKey = (k) => ({ pc: mod(k.pc, 12), mode: k.mode === 'minor' ? 'minor' : 'major' });
  const keyLabel = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? ' 마이너' : ' 메이저');
  const keyShort = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? 'm' : '');
  function presetProg(id, pc) {
    const p = PR.byId(id) || PR.byId('ii-v-i');
    const key = PR.keyOf(p, pc);
    return { source: 'preset', id: p.id, name: p.name, text: PR.textIn(p, key.pc), key };
  }
  function cleanProg(p) {
    if (!p || typeof p.text !== 'string' || !okKey(p.key)) return null;
    if (p.source === 'preset' && PR.byId(p.id)) return presetProg(p.id, p.key.pc);
    if (['saved', 'custom', 'song'].includes(p.source) && !TH.parseProgression(p.text).errors.length) {
      return { source: p.source, id: p.source !== 'custom' ? p.id || null : null, name: String(p.name || '편집한 진행'), text: p.text, key: normKey(p.key) };
    }
    return null;
  }
  let startNotice = '';
  const goneProg = !!S.prog && S.prog.source === 'preset' && !PR.byId(S.prog.id); // 목록에서 지운 내장 진행 (12-11): 알리지 않고 기본 진행으로 (지금 곡은 그대로 열린다)
  S.prog = cleanProg(S.prog) || (S.prog && !goneProg ? (startNotice = '저장해 둔 진행을 읽지 못해서 기본 진행(ii–V–I)을 열었어요.', presetProg('ii-v-i', 0)) : presetProg('ii-v-i', 0));
  S.customProg = (() => { const c = cleanProg(S.customProg && Object.assign({}, S.customProg, { source: 'custom' })); return c && c.source === 'custom' ? c : null; })();
  if (S.prog.source === 'custom') S.customProg = S.prog;
  const shapeOfText = (text) => LN.chordShape(TH.parseProgression(text).slots);

  // 라인을 진행마다 기억해 두는 열쇠: 내장·내 진행은 id, 직접 만든 진행은 코드 모양(키와 상관없이 같은 값)
  function progSig(p) {
    if (p.source === 'preset' || p.source === 'saved' || p.source === 'song') return `${p.source}:${p.id}`;
    const r = TH.parseProgression(p.text);
    return 'custom:' + p.key.mode + ':' + r.slots.map((s) => `${mod(s.chord.rootPc - p.key.pc, 12)}${s.chord.quality}.${s.beats}`).join(' ');
  }

  // ---------- 상태 ----------
  const board = new Fretboard($('board'));
  const backing = new AU.Backing();
  backing.jamTone = S.jamTone === 'synth' || (TT.trash && TT.trash.byId('guitar-tones') && !(S.trashOut || []).includes('guitar-tones')) ? null : S.jamTone; // 잼 파트너 소리 (12-14) · 기타 줄은 휴지통 (12-16, renderTones가 다시 맞춘다)
  let song = null;      // 작곡 모드의 곡 (TT.Song). 고른 칸은 song.cur (끝 자리 = '코드 붙이기')
  let pendingNotes = []; // 작곡: 끝 자리에서 먼저 찍은 목표음들 (하나면 코드 후보, 둘 이상이면 진행 후보. 고르면 한 마디씩 붙는다)
  const MAX_SET = 4;     // 한 번에 찍어 둘 수 있는 음 (= 한 번에 붙일 수 있는 칸)
  let pendingJoin = [];  // 찍은 음 사이 i(i번째와 다음 음)를 한 마디에 묶었는지 (묶으면 2박씩)
  let setCache = { key: '', res: null }; // 진행 후보 계산 (음·곡·단계가 같으면 다시 세지 않는다)
  let candsMore = false;  // 코드 후보: 단계 밖 후보까지 펼쳤는지 (음·칸이 바뀌면 접는다)
  let candsKey = '';
  let candRates = new Map(); // 지금 그린 후보의 점수 (코드 ascii → harmony.rate)
  let range = null;
  let repeatBeforeRange = 'all'; // 범위를 골라 구간 반복이 되기 전의 재생 방식 (풀면 돌아간다)     // 작곡에서 Shift로 고른 마디 범위 { a: 시작한 마디, b: 끝 마디 } (a > b일 수 있다)
  let timeline = null;  // 박 단위 시간표
  let viewK = 0;        // 화면에 보이는 칸 (한 바퀴를 넘어서도 이어서 센 번호)
  let viewEv = null;    // 재생 중 화면에 마지막으로 그린 박 (scheduleBeat가 넣은 { k, info, … }). 멈추면 null
  let sel = 0;          // 작곡에서 고치는 칸 (0 ~ song.length. length는 끝 자리). 재생 중에는 지금 연주되는 칸
  let playing = false;
  let sched = null;
  let queue = [];
  const isLine = () => S.mode === 'line';
  // 프리와 작곡은 지금 연 곡 하나를 같이 쓴다 (프리는 목표음 없이 코드만)
  const cycleLen = () => song.length;
  const barsPerCycle = () => song.barsTotal;
  const isEmpty = () => cycleLen() === 0; // 빈 곡
  const atEnd = () => isLine() && sel >= song.length; // 끝 자리(코드 붙이기)를 고른 중
  const rangeSpan = () => (range ? [Math.min(range.a, range.b), Math.max(range.a, range.b)] : null); // 프리에서도 (12-13: Shift로 고르면 구간 반복)
  const keyNow = () => song.key;
  // 칸 하나. 프리는 진행 그대로, 작곡은 곡의 칸 (cycle = 몇 번째로 도는 중인지, key = 그 자리의 키)
  function slotAt(k) {
    const n = cycleLen();
    const i = mod(k, n);
    return Object.assign(song.view(i), { k, cycle: Math.floor(k / n) }, isLine() ? {} : { target: null });
  }

  // ---------- 알림 ----------
  /* 위에 따로 떴다가 사라진다 (12-10 오후, 사용자: "알린다면 그 전체적으로 어플을 밀면서 내려 보냈다가 다시 줄어들지 말고 별개로 취급됐으면 좋겠어").
   *  예전에는 위쪽 막대 안의 글줄이라, 뜰 때마다 앱 전체가 밀려 내려갔다가 사라지면 다시 올라왔다.
   *  열린 창(설정 · 고르기 …)이 있으면 그 창 위에 띄운다 (모달 창은 맨 위 층이라 밖의 알림이 가려졌다: 설정 창에서 복사해도 "복사했어요"가 안 보였다).
   *  ms가 0이면 오래(12초) 둔다. 화면을 보면 아는 것은 알리지 않는다 (사용자: "쓸데없는 알림은 웬만해서 알려주지 말고") */
  let noticeTimer = 0;
  function notice(msg, ms = 7000) {
    const el = $('notice');
    clearTimeout(noticeTimer);
    if (!msg) { el.classList.remove('show'); return; }
    const host = document.querySelector('dialog[open]') || document.body;
    if (el.parentNode !== host) host.appendChild(el);
    el.textContent = msg;
    void el.offsetWidth; // 옮긴 뒤 한 번 그려야 나타나는 움직임이 산다
    el.classList.add('show');
    noticeTimer = setTimeout(() => el.classList.remove('show'), ms || 12000);
  }
  let ltTimer = 0;
  function ltStatus(msg) {
    $('ltStatus').textContent = msg || '';
    clearTimeout(ltTimer);
    if (msg) ltTimer = setTimeout(() => { $('ltStatus').textContent = ''; }, 7000);
  }

  // ---------- 초점 ----------
  // 마우스로 누른 단추·라디오·체크 상자에 초점이 남으면 Space·화살표·숫자 키가 그리로 가서(메트로놈이 다시 켜지고,
  // 방식이 바뀌고…) 시작·정지가 안 된다. 창 밖에서 마우스로 누른 것은 누른 다음 초점을 뺀다 (키보드로 누른 건 그대로)
  document.addEventListener('click', (e) => {
    if (!e.detail) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body || (ae.closest && ae.closest('dialog'))) return;
    if (ae.matches('button, input[type="radio"], input[type="checkbox"], summary, [role="button"]')) ae.blur();
  });
  // 선택 칸(키·반복·드럼 패턴)과 라벨로 누른 라디오·체크 상자는 바뀐 다음에 초점을 뺀다 — 마우스로 바꿨을 때만
  // (라벨을 누르면 입력 칸은 click이 끝난 뒤에 초점을 받아서 위 click으로는 못 뺀다. 키보드로 고르는 건 그대로)
  // 템포 슬라이더·반주 게이지도 마우스로 놓으면(change) 초점을 뺀다: 남으면 Ctrl+S·Ctrl+Z·Delete가 안 먹고 ←→가 음량을 바꿨다
  let pointerSelect = null;
  let pointerRange = null;
  let lastPointer = 0;
  document.addEventListener('pointerdown', (e) => {
    lastPointer = Date.now();
    pointerSelect = e.target.closest ? e.target.closest('select') : null;
    pointerRange = e.target.closest ? e.target.closest('input[type="range"]') : null;
  }, true);
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.closest || t.closest('dialog')) return;
    const pointer = t.tagName === 'SELECT' ? t === pointerSelect
      : t.type === 'range' ? t === pointerRange
        : (t.type === 'radio' || t.type === 'checkbox') && Date.now() - lastPointer < 1500;
    if (pointer) { t.blur(); pointerSelect = null; pointerRange = null; }
  });
  const byKeyboard = (e) => !!e && e.detail === 0;

  // ---------- 코드·음 그리기 ----------
  function chordHTML(ch) {
    const r = ch.root;
    const acc = r.acc ? `<span class="acc">${r.acc > 0 ? '♯' : '♭'}</span>` : '';
    const q = ch.suffix ? `<span class="q">${TH.pretty(ch.suffix)}</span>` : '';
    const bass = ch.bass ? `<span class="bs">/${TH.spellText(ch.bass)}</span>` : '';
    return `<span class="cs"><span class="l">${r.letter}</span>${acc}${q}${bass}</span>`;
  }
  // 키의 도수로 (♭VII7 → ♭ · VII · 7): 코드 이름과 같은 꼴 (글자 크게, 꼬리 위에 작게)
  function romanHTML(ch, key) {
    const m = /^([♭♯]?)([ivIV]+)(.*)$/.exec(TH.romanOf(ch, key) || '');
    if (!m) return chordHTML(ch);
    // 겹♭을 줄여 글자를 잃은 이름(D♭ 키의 D7 = ♭II7)은 ♯로 읽혀서, 경과 °7이 아니면 ♭ 쪽으로 (♯I → ♭II, ♯II → ♭III, ♯IV → ♭V, ♯V → ♭VI, ♯VI → ♭VII)
    const UP = { I: 'II', II: 'III', IV: 'V', V: 'VI', VI: 'VII' };
    const U = m[2].toUpperCase();
    if (m[1] === '♯' && UP[U] && !['dim7', 'dim'].includes(ch.quality)) { m[1] = '♭'; m[2] = m[2] === U ? UP[U] : UP[U].toLowerCase(); }
    const acc = m[1] ? `<span class="acc">${m[1]}</span>` : '';
    const q = m[3] ? `<span class="q">${esc(m[3])}</span>` : '';
    return `<span class="cs rn">${acc}<span class="l">${m[2]}</span>${q}</span>`;
  }
  // 도수의 기준 키: 마이너 곡이면 나란한 메이저 (12-13, 사용자: "악보보기에서 도수보는거 마이너라도 나란한조 메이저 도수따라줘": A 마이너의 Am7 = vi7 · Dm7 = ii7 · E7 = III7). 폼 · 잼 파트너도 나란한 메이저로 센다
  const degKey = (k) => (k && k.mode === 'minor' ? { pc: (k.pc + 3) % 12, mode: 'major' } : k);
  const symHTML = (s) => (S.chordView === 'degree' && song ? romanHTML(s.chord, degKey(song.key)) : chordHTML(s.chord)); // 곡의 키로 센다 (잠깐 간 키가 아니라: 키가 바뀌어도 한 기준으로)
  function noteHTML(spell, midi) {
    const acc = spell.acc ? `<span class="acc">${spell.acc > 0 ? '♯' : '♭'}</span>` : '';
    const oct = midi == null ? '' : `<span class="o">${FB.octaveOf(midi, spell)}</span>`;
    return `<span class="nt"><span class="l">${spell.letter}</span>${acc}${oct}</span>`;
  }
  // 목표음(자리)이 이 코드에서 무엇인지 (그 자리의 키 기준)
  const targetTone = (s) => (s.target ? LN.toneOf(s.chord, s.target.pc, s.key) : null);
  // 점 안 글자: 'degree' 코드 기준 도수 · 'key' 키 기준 도수(상자가 켜져 있으면 상자의 1도 기준) · 'note' 음이름
  const toneLabel = (t) => (S.labelMode === 'note' ? t.name : S.labelMode === 'key' ? SH.degreeLabel(t.pc, t.spell, labelKey()) : t.degree);
  const labelKey = () => { const bx = boxNow(); return bx ? bx.anchor : keyNow(); };
  // 도수 표기: 잠깐 다른 키로 간 곳(tonicized)은 그 키의 도수와 키 이름, 키 안의 세컨더리 도미넌트는 진행 키의 도수(VI7)

  // ---------- 지판 ----------
  const PLACES = Array.from({ length: 12 }, (_, pc) => LN.placesOfPc(pc)); // 음이름마다 지판 자리
  const cellKey = (c) => `${c.string}-${c.fret}`;
  // box(모양 상자)가 있으면 타겟(금색)은 상자 안 자리에서만. 상자 밖 자리의 3·7도는 코드톤(흰 점)으로 그대로 둔다
  // 상자 안 타겟을 '코드톤 전부'로 두면 1·5도도 상자 안에서 금색
  /* 지판에 보일 음 (12-08 밤): 끔 · 스케일 · 펜타 · 코드톤 · 3·7도
   *  사용자: "스케일 펜타 코드톤 3,7도 있는데 끄기도 만들고, 일단 연습에서는 꺼야겠어" */
  const viewKey = () => 'scaleView';
  const viewNow = () => S[viewKey()];
  /* 타겟음 (12-09 밤, 사용자: "지판에 보일 음 버튼이랑 타겟음으로 보일 음 부분을 구분해서" → "3도 5도 7도 9도 11도 13도 on off. 조합은 내가 하고"):
   *  금색 타겟과 다음 코드 고리를 어느 도수에 둘지 도수마다 켜고 끈다 (S.targetSet: 켜 둔 도수들. 처음은 3 · 7 = 가이드톤).
   *  손은 익숙한 자리에 두고 내리는 음만 바꿔 본다 (낯선 박스로 모는 대신). 도수는 ♭ · ♯을 떼고 센다 (♭9도 9도).
   *  3 · 5 · 7은 그 코드의 코드톤일 때만 (3화음에 7도 타겟은 없다). 6 코드의 6도는 7도 자리로 친다 */
  let tgtNow = null; // 지금 그리는 코드의 자동 타겟 (scaleDots · ringsOf가 코드마다 맞춘다)
  const tgtOf = () => null; // 지판의 금색 점은 자동이어도 3 · 7도만 (12-13, 사용자: "자동이라도 타겟음은 나에게는 3,7도만 보여줘야할것 같기도 하고.....?!"). 컴핑의 텐션은 스케일 점(청록)으로 보이고, 자동 타겟은 잼 파트너만. 되돌리려면: (chord) => (S.targetMode === 'auto' && chord && chord.autoTgt ? chord.autoTgt : null)
  const targetHit = (t) => {
    const n = String(t.degree).replace(/[♭♯b#]/g, '');
    const set = tgtNow || S.targetSet;
    const on = (d) => set.includes(d);
    if (n === '3' || n === '5' || n === '7') return on(n) && t.kind === 'chord';
    if (n === '6') return t.kind === 'chord' ? on('7') : on('13');
    return on(n);
  };
  const targetIsGuide = () => (tgtNow || S.targetSet).join() === '3,7';
  const targetName = () => (S.targetMode === 'auto' ? '3·7도 (잼 파트너는 자동: 컴핑의 텐션도)' : S.targetMode === 'chord' ? '코드톤' : S.targetMode === 'guide' ? '가이드톤' : S.targetSet.length ? S.targetSet.map((x) => (x === 'R' ? '근음' : x)).join('·') + (S.targetSet.join() === 'R' ? '' : '도') : '없음');
  const boxTarget = (t, box) => (!targetIsGuide() ? targetHit(t) : t.kind === 'chord' && (t.guide || (!!box && S.boxTones === 'chord')));
  /* 끝은 1도음 (12-09 밤, 사용자: "곡의 마지막에 키의 1도음으로 끝내게끔 … 전체 반복일 때 바퀴마다 뜨게 하고 싶은 게 핵심이야.
   *  정신없이 따라가다 보면 곡이 끝나고 두 번째 반복인데 구분 못 지어서 흐름을 못 따라가는 거지"):
   *  곡의 마지막 칸이 토닉(근음이 키의 으뜸음이고 메이저 키면 장3도 · 마이너 키면 단3도인 코드)이면, 그 칸의 타겟은 키의 1도음 하나.
   *  앞 칸에서는 다음 코드 고리가 1도음 자리에 떠서 끝이 온다는 게 미리 보인다. 턴어라운드로 끝나는 곡(블루스의 V7 등)에서는 아무 일도 없다 */
  function endTonicPc(slot) {
    if (!S.endTonic || inTrash('end-tonic') || !song || cycleLen() < 2 || slot.i !== cycleLen() - 1) return null; // [끝은 1도음]이 휴지통에 있는 동안은 꺼짐 (12-16 밤)
    const key = song.key;
    const tonic = mod(key.pc, 12);
    if (mod(TH.pcOf(slot.chord.root), 12) !== tonic) return null;
    const third = mod(tonic + (key.mode === 'minor' ? 3 : 4), 12);
    return TH.keyChordScale(slot.chord, slot.key).tones.some((t) => t.kind === 'chord' && t.pc === third) ? tonic : null;
  }
  function scaleDots(chord, key, { guideAsTarget, box = null, tonic = null }) {
    tgtNow = tgtOf(chord);
    const view = viewNow();
    if (view === 'off') return []; // 끔: 스케일 · 코드톤 점을 안 그린다
    const sc = TH.keyChordScale(chord, key);
    const dots = [];
    const penta = view === 'penta' ? new Set(LN.pentaTones(chord, key).map((t) => t.pc)) : null;
    sc.tones.forEach((t) => {
      const guide = t.kind === 'chord' && t.guide;
      const tgt = tonic != null ? t.pc === tonic : boxTarget(t, box); // 곡의 끝: 타겟은 키의 1도음 하나
      if (!(tgt && guideAsTarget)) { // 타겟음은 '지판에 보일 음'이 무엇이든 그린다 (코드톤만 보면서 9·13도에 내릴 수 있게)
        if (penta && !penta.has(t.pc)) return;
        if (view === 'chord' && t.kind !== 'chord') return;
        if (view === 'guide' && !guide) return;
      }
      const inBox = tgt && guideAsTarget && box ? new Set(boxCellsOf(box, t).map(cellKey)) : null;
      PLACES[t.pc].forEach((p) => {
        const kind = tgt ? (guideAsTarget && (!inBox || inBox.has(cellKey(p))) ? 'target' : 'chord') : t.kind;
        dots.push({ string: p.string, fret: p.fret, kind, label: toneLabel(t), guide });
      });
    });
    return dots;
  }
  // 다음 코드의 3·7도 고리. 아래에 점이 없는 자리에는 그 음의 도수(또는 이름)를 적는다. 상자가 있으면 상자 안 자리에만
  function ringsOf(chord, taken, key, box = null, tonic = null) {
    tgtNow = tgtOf(chord);
    const out = [];
    const ring = (t, p) => out.push({ string: p.string, fret: p.fret, label: taken.has(cellKey(p)) ? null : toneLabel(t) });
    if (tonic != null) { TH.keyChordScale(chord, key).tones.filter((t) => t.pc === tonic).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p))); return out; } // 다음이 곡의 끝: 1도음 자리에만
    if (box) {
      TH.keyChordScale(chord, key).tones.filter((t) => boxTarget(t, box)).forEach((t) => boxCellsOf(box, t).forEach((p) => ring(t, p)));
      return out;
    }
    if (!targetIsGuide()) TH.keyChordScale(chord, key).tones.filter(targetHit).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p)));
    else LN.guideTones(chord).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p)));
    return out;
  }

  // ---------- 모양 상자 (shapes.js) ----------
  // 진행 키와 설정으로 상자를 세운다 (같으면 다시 세지 않는다). 끔·빈 곡이면 null
  let boxCache = { sig: '', res: null };
  function boxNow() {
    if (S.boxShape === 'off' || !song || isEmpty()) return null;
    const key = keyNow();
    const sig = [key.pc, key.mode, S.boxShape, S.boxFamily, S.boxString, S.boxRange].join('|');
    if (boxCache.sig !== sig) boxCache = { sig, res: SH.boxesFor({ key, shape: S.boxShape, family: S.boxFamily, string: S.boxString, range: S.boxRange }) };
    return boxCache.res && boxCache.res.boxes.length ? boxCache.res : null;
  }
  // 음 하나(pc)가 상자들 안에서 나오는 자리. 키 밖 음은 반음 아래 키 음 칸 +1과 반음 위 키 음 칸 −1을 다 (같은 음높이 두 자리)
  const boxCellsOf = (bx, t) => {
    const seen = new Set();
    return bx.boxes.flatMap((b) => SH.cellsOf(b, t.pc)).filter((c) => !seen.has(cellKey(c)) && seen.add(cellKey(c)));
  };
  // 색: 번갈아 잇기는 모양마다 (1번 상아색 · 2번 분홍), 한 모양 여러 상자는 이웃끼리 번갈아
  const isCombo = (shape) => shape === '12' || shape === '21';
  const boxDraw = (b, i, all) => ({ rows: SH.rowsOf(b), root: { string: b.root.string, fret: b.root.fret }, cut: !b.full, n: isCombo(all.shape) ? (b.shape === '1' ? 0 : 1) : i % 2 });
  const BOX_SHAPE_TEXT = { 1: '1번', 2: '2번', 12: '1+2', 21: '2+1' };
  // 번갈아 잇기에서 첫 1도 자리부터 이어진 상자들의 모양 ('1+2+1'). 다음 1도 자리는 줄 번호가 다시 커지는 데서 시작한다
  function chainText(bx) {
    const seq = [bx.boxes[0]];
    for (let i = 1; i < bx.boxes.length && bx.boxes[i].root.string < bx.boxes[i - 1].root.string; i++) seq.push(bx.boxes[i]);
    return seq.map((b) => b.shape).join('+');
  }
  // "C 메이저 1번 · 6번줄 8프렛부터 · 1옥타브"
  function boxSummary(bx) {
    const ak = bx.anchor;
    const keyText = `${TH.spellText(TH.keyTonic(ak.pc, ak.mode))} ${ak.mode === 'minor' ? '마이너' : '메이저'}`;
    const b0 = bx.boxes[0];
    let where;
    if (bx.range === 'pair' || bx.range === 'chain') { // 번갈아 잇기: "C 메이저 1+2+1 · 6번줄 8프렛부터 · 줄이 남는 데까지 (상아 1번 · 분홍 2번)"
      const starts = bx.boxes.filter((b) => b.shape === bx.shape[0] && b.root.string === bx.string).length;
      const moved = bx.asked !== bx.string ? ` (${bx.asked}번줄에선 다 안 들어가서 ${bx.string}번줄)` : '';
      const reach = bx.range === 'chain' ? `줄이 남는 데까지${starts > 1 ? ' · 1도마다' : ''}` : '2옥타브';
      return `${keyText} ${chainText(bx)} · ${FB.placeLabel(b0.root.string, b0.root.fret)}부터 · ${reach}${moved}${tonesText()} (상아 1번 · 분홍 2번)`;
    }
    if (bx.range === 'all') {
      const strs = [...new Set(bx.boxes.map((b) => b.root.string))].sort((a, b) => b - a);
      where = `${strs.join('·')}번줄 1도마다 · 제한 없음`;
    } else {
      where = `${FB.placeLabel(b0.root.string, b0.root.fret)}부터 · ${bx.range === '2' ? '2옥타브' : '1옥타브'}`;
    }
    const moved = bx.asked !== bx.string ? ` (${bx.asked}번줄에선 다 안 들어가서 ${bx.string}번줄)` : '';
    return `${keyText} ${BOX_SHAPE_TEXT[bx.shape]} · ${where}${moved}${tonesText()}`;
  }
  const tonesText = () => (S.boxTones === 'chord' ? ' · 타겟 1·3·5·7' : '');
  // 상자가 실제로 있고 상자 안 타겟을 코드톤 전부로 둔 때
  const allTonesOn = () => S.boxShape !== 'off' && S.boxTones === 'chord' && !!boxNow();
  const boxFocusFret = (bx) => { const c = bx.boxes[0].cells; return Math.round(c.reduce((a, x) => a + x.fret, 0) / c.length); };
  let boxShownSig = null; // 범례·설정의 상자 설명을 마지막으로 쓴 상태
  function syncBoxText() {
    const bx = boxNow();
    const sig = S.boxShape === 'off' ? 'off' : bx ? `${boxCache.sig}|${S.boxTones}` : 'none';
    if (sig === boxShownSig) return;
    boxShownSig = sig;
    renderLegend();
    renderBoxForm();
    renderBoxTools();
  }
  // into: 다른 지판(설정의 미리 보기)에 그린다. over: 그동안만 바꿔 볼 설정 값 { tensionColor, guideRing }
  function renderBoard(k, { into = null, over = null } = {}) {
    const keep = {};
    if (over) Object.keys(over).forEach((x) => { keep[x] = S[x]; S[x] = over[x]; });
    const s = slotAt(k);
    const n = slotAt(nextK(k));
    const pearlTone = targetTone(s);
    const bx = boxNow();
    const sc = compChordFor(s); // 컴핑이 텐션을 붙였으면 그 스케일로 (12-13, 사용자: "그것도 맞춰보자 얼터드를 잘 이해하지 못했으니 스케일보면 알겠지")
    const dots = scaleDots(sc, s.key, { guideAsTarget: !pearlTone, box: bx, tonic: endTonicPc(s) });
    let item = { dots, rings: [], links: [], stepKey: `${isLine()}:${k}`, boxes: bx ? bx.boxes.map((b, i) => boxDraw(b, i, bx)) : [] };
    if (pearlTone) {
      item.pearl = { string: s.target.string, fret: s.target.fret, label: toneLabel(pearlTone) };
      // 같은 음 전부: 같은 음이름의 다른 자리(다른 옥타브·같은 음높이 다른 줄)를 다 진주로. 누르면 목표음이 그 자리로 옮겨 찍힌다
      if (S.pearlAll) item.twins = PLACES[mod(s.target.pc, 12)].filter((p) => p.string !== s.target.string || p.fret !== s.target.fret).map((p) => ({ string: p.string, fret: p.fret, label: item.pearl.label }));
    }
    const nextTone = isLine() ? targetTone(n) : null;
    if (nextTone && cycleLen() > 1) {
      item.next = { string: n.target.string, fret: n.target.fret, label: toneLabel(nextTone) };
      if (S.showLinks && item.pearl) item.links.push({ a: item.pearl, b: item.next, r0: 18, r2: 16 });
    } else if (S.showNext && viewNow() !== 'off') { // 끔이면 다음 코드 타겟 고리도 안 그린다
      item.rings = ringsOf(compChordFor(n), new Set(dots.map(cellKey)), n.key, bx, endTonicPc(n));
    }
    if (isLine() && !playing && S.showPrev) { // 고치는 중: 앞 목표음 자리와 거기서 오는 화살표 (끄면 다음 코드로 가는 길만)
      const p = song.prevTarget(s.i);
      if (p && p.i !== s.i) {
        item.from = p.place;
        if (S.showLinks && item.pearl) item.links.push({ a: p.place, b: item.pearl, r0: 17, r2: 19, kind: 'in' });
      }
    }
    /* 박스 만들기 (12-09 밤, 사용자: "박스 밖의 점은 그려 줘야 하고, 타겟음 가이드 잡는 것만 박스 안으로"): 프리 모드에서 만든 박스가 있으면
     *  타겟(금색 점 · 다음 코드 고리)은 박스 칸에만. 지판에 보일 음(스케일 등)은 지판 전체에 그대로 */
    // 색 켜고 끄기 (사용자: "텐션 청록색 on off, 가이드톤 금색 고리 on off"): 끄면 그 음들도 다른 음처럼 회색 동그라미
    if (!S.tensionColor || !S.guideRing) item.dots.forEach((d) => { if (!S.tensionColor && d.kind === 'tension') d.kind = 'chord'; if (!S.guideRing) d.guide = false; });
    const lab = labOn() ? new Set(S.boxLab.cells) : null;
    if (lab) {
      item.dots.forEach((d) => { if (!lab.has(`${d.string}:${d.fret}`)) { if (d.kind === 'target' || d.kind === 'tension') d.kind = 'chord'; d.guide = false; } }); // 박스 밖은 전부 회색 동그라미로: 3·7도의 금색 · 테두리도, 텐션의 청록도 안 준다 (사용자: "텐션도!!!!")
      item.rings = item.rings.filter((r) => lab.has(`${r.string}:${r.fret}`));
      item.boxes = labBoxes();
    }
    /* 손 자리 고정 (12-12, 사용자: "동일한 음이 박스 안과 밖에 동시에 있으면 박스 안에꺼로 표기해줘. 그럼 더더욱 정갈하게 보일꺼야"):
     *  박스(네 프렛) 안에서도 나는 음은 박스 밖의 같은 음 자리(같은 음높이 · 다른 줄)를 그리지 않는다. 박스에서 안 나는 음(더 높거나 낮은 옥타브)은 밖에 그대로 */
    if (holdOn()) {
      const inBand = holdMidi();
      const dup = (p) => !holdInside(p) && inBand.has(FB.midiAt(p.string, p.fret));
      item.dots = item.dots.filter((d) => !dup(d));
      item.rings = item.rings.filter((r) => !dup(r));
      const pv = shapePreview();
      const f = pv ? JAM.formOf({ mode: S.jamHold, shape: pv }, song.key) : holdForm(); // 손 모양 고치기에서 다른 폼으로 옮겨 보는 동안만 그 폼의 테두리 (임시: 판을 닫거나 저장하면 제 폼으로)
      if (f) item.boxes = item.boxes.concat([{ rows: f.rows, root: null, cut: f.cut, cls: 'hold' }]); // 1번 폼의 테두리 (모양 상자처럼 줄마다 이어 붙인 계단)
    }
    if (isLine() && atEnd() && pendingNotes.length && !playing) item = pendingItem(item); // 끝 자리에서 먼저 찍은 음
    const lk = melodyShow(true);
    if (lk) item.lick = lickOverlay(lk, k);
    else if (playing && liveHit && S.jamShow) item.lick = { now: [{ string: liveHit.place.string, fret: liveHit.place.fret, label: liveLabel(liveHit.midi, k), flash: Math.round((liveHit.t - (backing.now - backing.latency)) * 1000) / 1000 }], next: [], base: [] }; // 잼 파트너가 지금 친 음 (기록 재생의 '친 음'과 같은 모양)
    if (S.compShow && !shapeOpen && S.voicings.length) { // 컴핑: 지금 코드의 보이싱 · 다음 코드의 보이싱 (보이스 리딩으로 고른 것)
      const vp = compPath(s.cycle);
      const vn = compPath(n.cycle);
      if (vp) item.voice = { now: vp[s.i] ? vp[s.i].cand.cells : [], next: n.i !== s.i || n.cycle !== s.cycle ? (vn && vn[n.i] ? vn[n.i].cand.cells : []) : [] };
    }
    if (shapeOpen && shapeSel) { // 손 모양 고치기: 고른 습관의 음 자리만 (12-13, 사용자: "박스밖에라도 들어간 모든음은 보여줘야해 ( 해당옥타브만 해서 ) 타겟음이나 이런거는 중요하지않고 이건 손모양만 고치는거야")
      item = { dots: [], rings: [], links: [], stepKey: item.stepKey, boxes: item.boxes, lick: shapeOverlay() }; // 지판의 스케일 · 타겟 점 · 고리는 빼고, 그 습관 음의 자리(같은 음높이, 박스 밖까지)만
    } // 멜로디 찍기: 재생 중 지금 음·다음 음, 멈춰 있으면 이 칸의 음들
    if (into) { if (over) Object.assign(S, keep); into.render(item); return; } // 설정의 미리 보기: 그리기만
    board.render(item);
    board.compHand(compBoxOn() ? S.compBoxLo : null); // 가까이의 손 박스 (끌어 옮김)
    compNoteNow(s, sc);
    if (setBoardOpen()) setBoardShow(); // 지판 설정 탭이 열려 있으면 미리 보기도
    board.setSoon(false);
    $('board').classList.toggle('editable', isLine());
    $('board').setAttribute('aria-label', boardLabel(s, n, pearlTone) + (item.twins && item.twins.length ? `. 같은 음 ${item.twins.length}자리 더` : '') + (bx ? `. 모양 상자 ${boxSummary(bx)}` : ''));
    if (item.pearl) keepInView(item.pearl.fret);
    else if (bx) keepInView(boxFocusFret(bx));
    else if (lab) { const fr = S.boxLab.cells.map((c) => Number(c.split(':')[1])); keepInView(Math.round((Math.min(...fr) + Math.max(...fr)) / 2)); } // 박스 만들기 (폰 세로 화면, 12-10): 지판이 화면보다 넓으면 박스가 보이게 밀어 둔다
    syncBoxText();
  }
  function boardLabel(s, n, t) {
    const guides = LN.guideTones(s.chord).map((g) => `${g.name}(${g.degree})`).join('·');
    const head = `기타 지판 전체. ${s.chord.symbol} 스케일`;
    if (t) return `${head}, 목표음 ${t.name}(${t.degree}) ${FB.placeLabel(s.target.string, s.target.fret)}. 다음 ${n.chord.symbol}`;
    return `${head}, 타겟 ${guides}. 다음 ${n.chord.symbol}의 타겟 ${LN.guideTones(n.chord).map((g) => g.name).join('·')}`;
  }
  // 좁은 화면에서 고른 목표음이 보이게 가로 스크롤
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function keepInView(fret) {
    const box = $('boardScroll');
    if (box.scrollWidth <= box.clientWidth + 2) return;
    const fr = board.focusFraction(fret);
    const x = fr * box.scrollWidth;
    if (x > box.scrollLeft + 40 && x < box.scrollLeft + box.clientWidth - 40) return;
    box.scrollTo({ left: Math.max(0, x - box.clientWidth / 2), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // ---------- 멜로디의 음 (프리의 [멜로디 찍기]): 지판 · 진행 줄 칸 아래 박자 띠 · 소리 ----------
  //  12-11: 학습 모드(라인 · 코스 · 내 라인)와 작곡의 [연습] 탭을 지웠다 (휴지통 1~10번. 지우기 전 모습은 커밋 8ae5973).
  //  둘이 쓰던 길 가운데 멜로디 찍기가 같이 쓰는 것만 남겼다: 음 목록 { def, notes }을 지판 · 박자 띠 · 소리로.
  //  지판: 재생 중에는 지금 음(진주) · 다음 음 둘(점선), 멈춰 있으면 보던 칸에서 시작하는 음들에 차례 번호
  let lickShown = -1; // 재생 중 지금 울리는 멜로디 음 번호 (-1: 쉼표·멈춤)
  let lickShownT = 0; // 그 음이 울리기 시작한 오디오 시각 (팡 터지는 움직임을 이어 그리려고)
  let lickNext = 0;   // 쉼표일 때 다음에 올 음 번호
  let lickQueue = []; // 재생: 멜로디 음이 시작·끝나는 시각 (화면을 소리에 맞춘다)
  /* 휴지통 (trash.js, 12-08): 숨겨 둔 기능인가. 설정 창에서 꺼내 쓰면(S.trashOut) 다시 보인다 */
  const inTrash = (id) => !!(TT.trash && TT.trash.byId(id)) && !S.trashOut.includes(id);
  /* 기타 줄 소리는 휴지통 (12-16, 사용자: "그 기타소리 최근에 넣었잖아? 다 별로고 그냥 원래 사인파였나 그거 합성소리가 제일좋더라고 기타소리 싹 빼자"):
   *  휴지통에 있는 동안은 컴핑 · 잼 파트너 둘 다 예전 합성 소리, 설정의 소리 칸 둘도 숨긴다. 꺼내면 고른 소리 그대로 */
  const gtrGone = () => inTrash('guitar-tones');
  const compToneNow = () => (gtrGone() ? 'synth' : S.compTone);
  const jamToneNow = () => (gtrGone() || S.jamTone === 'synth' ? null : S.jamTone);
  function renderTones() {
    ['compTone', 'jamTone'].forEach((id) => { const f = $(id) && $(id).closest('.field'); if (f) f.hidden = gtrGone(); });
    backing.jamTone = jamToneNow();
    backing.compTone = compToneNow();
  }
  // 지판 · 진행 줄 띠 · 소리로 낼 음: 멜로디 찍기를 켜 둔 동안 곡의 멜로디
  const melodyNow = () => tuneFit();
  // 멜로디 음 목록이 바뀌었다: 재생 중 '지금 음' 번호를 비운다 (번호가 새 목록과 어긋나지 않게)
  function lickNotesChanged() {
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
  }
  // 칸 i가 곡 처음부터 몇 번째 16분에서 시작하는지 (4/4: 마디마다 16칸)
  function slotStart16(i) {
    const v = song.view(i);
    let b = 0;
    for (let j = 0; j < v.slotInBar; j++) b += song.bars[v.bar][j].beats;
    return v.bar * 16 + b * 4;
  }
  function slotOf16(t) {
    for (let i = cycleLen() - 1; i >= 0; i--) if (slotStart16(i) <= t) return i;
    return 0;
  }
  // 16분 자리 → '2마디 3박 &'
  const posLabel = (t) => `${Math.floor(t / 16) + 1}마디 ${Math.floor((t % 16) / 4) + 1}박${['', ' e', ' &', ' a'][t % 4]}`;
  // 멜로디 음 하나가 그 순간 코드의 무엇인지 (점 안 글자와 같은 설정: 코드 도수 · 키 도수 · 음이름)
  // 잼 파트너가 지금 친 음의 글자: 지금 칸의 코드로 (음 높이가 없으면 빈 글자: 예전엔 오류로 화면 그리기가 멈췄다, 12-13 사용자: "재생하다가 소리는 잘나고 뷰가 멈추는경우가있어")
  function liveLabel(midi, k) {
    if (midi == null || !Number.isFinite(midi) || !song || !song.barsTotal) return '';
    const v = song.view(mod(k, cycleLen()));
    return v && v.chord ? toneLabel(LN.toneOf(v.chord, mod(midi, 12), v.key)) : '';
  }
  function lickLabel(n) {
    const v = song.view(slotOf16(n.bar * 16 + n.at));
    return toneLabel(LN.toneOf(v.chord, mod(n.midi, 12), v.key));
  }
  // 같은 음높이의 자리 (상자가 켜져 있으면 상자 안. 상자 음역 밖 음이면 상자 밖 자리 그대로). 멜로디는 누른 자리가 있으면 그 자리만
  function lickPlaces(midi, bx) {
    const all = FB.placesOf(midi);
    if (!bx) return all;
    const seen = new Set();
    const inside = bx.boxes.flatMap((b) => SH.cellsOf(b, mod(midi, 12)))
      .filter((c) => FB.midiAt(c.string, c.fret) === midi && !seen.has(cellKey(c)) && seen.add(cellKey(c)));
    return inside.length ? inside : all;
  }
  // 멜로디 음 하나가 다음에 울릴 오디오 시각 (재생 창 안에서 곡 박 자리로 센다. 창 밖이면 null)
  function lickNoteTime(n, tVis) {
    if (!sched || !sched.win) return null;
    const w = (n.bar * 16 + n.at) / 4 - sched.win.ws; // 창 안의 박
    const wl = sched.win.wl;
    if (!(w >= 0 && w < wl)) return null;
    const spb = sched.spb;
    const curAbs = sched.rel0 + sched.beat; // 다음에 예약할 박
    const visAbs = curAbs - (sched.nextTime - tVis) / spb; // 지금 울리는 박
    let abs = Math.floor(visAbs / wl) * wl + w;
    if (abs < visAbs - 0.02) abs += wl;
    return sched.nextTime + (abs - curAbs) * spb;
  }
  function lickOverlay(lk, k) {
    const bx = boxNow();
    const at = (n, extra) => (n.place ? [n.place] : lickPlaces(n.midi, bx)).map((p) => Object.assign({ string: p.string, fret: p.fret, label: lickLabel(n) }, extra));
    const notes = lk.notes;
    /* 재생 중 (12-13: 지운 작곡 [연습] 탭의 움직임을 멜로디 편집 · 테이크 재생에 되살림. 그때 사용자: "fade in으로 리듬 게임처럼 나타나거나 작아지는 거에서 커지는 애니메이션" ·
     *  "점은 미리 생겼는데 칠 때 가까이 될 때 확 온다든지, 색을 바꿔 준다든지"): 올 음마다 두 박 전에 작은 청록 점으로 나타나 천천히 있다가 마지막에 주황으로 바뀌며 확 커지고,
     *  울리는 순간 진주가 톡 튄다. 바로 다음 음은 빨간 점. 이 마디에서 아직 칠 자리는 작은 회색 점. 그림을 다시 그려도 이어지게 시작 시각을 오디오 시계에서 센다 */
    if (playing) {
      const AHEAD = 3;
      const cur = lickShown >= 0 ? notes[lickShown] : null; // 재생 중 음 목록이 줄었으면 없을 수 있다
      const from = cur ? lickShown + 1 : lickNext;
      // 친 음은 팡 터지며 바로 사라진다 (12-13, 사용자: "치면 팡 터져서 없어져야해 미래꺼를 봐야하는게 중요해서"): 연습 탭의 flash
      const out = { now: cur ? at(cur, { flash: Math.round((lickShownT - (backing.now - backing.latency)) * 1000) / 1000 }) : [], next: [], base: [] };
      if (!notes.length) return out;
      const bar = slotAt(mod(k, cycleLen())).bar;
      const done = cur ? lickShown : lickNext - 1; // 여기까지 쳤다
      const cells = new Map();
      notes.forEach((n) => { if (n.bar === bar && n.i > done) (n.place ? [n.place] : lickPlaces(n.midi, bx)).slice(0, 1).forEach((p) => cells.set(`${p.string}:${p.fret}`, p)); });
      cells.forEach((p) => out.base.push({ string: p.string, fret: p.fret }));
      const lead = sched ? Math.max(0.7, Math.min(2, sched.spb * 2)) : 1; // 두 박 전에 나타난다
      const tVis = backing.now - backing.latency;
      const seen = new Set(); // 더 가까운 음이 이미 있는 자리는 건너뛴다
      for (let q = 0; q < Math.min(AHEAD + 1, notes.length); q++) {
        const n = notes[mod(from + q, notes.length)];
        const T = lickNoteTime(n, tVis);
        const extra = T == null ? { n: q + 1, lab: true } : { n: 1, lab: true, first: q === 0, grow: { lead: Math.round(lead * 1000) / 1000, delay: Math.round((T - lead - tVis) * 1000) / 1000 } };
        at(n, extra).forEach((p) => { const key = `${p.string}:${p.fret}`; if (!seen.has(key)) { seen.add(key); out.next.push(p); } });
      }
      return out;
    }
    const i = mod(k, cycleLen());
    const s0 = slotStart16(i);
    const s1 = s0 + song.view(i).beats * 4;
    const steps = [];
    notes.filter((n) => n.bar * 16 + n.at >= s0 && n.bar * 16 + n.at < s1).forEach((n, q) => steps.push(...at(n, { n: q + 1 })));
    if (notes.length && lk.def.id !== '__take') return { steps, now: at(lk.def.selI >= 0 ? notes[lk.def.selI] : notes[notes.length - 1], {}) }; // 기록의 테이크는 '마지막 음'이 손 자리가 아니라서 빼고 // 마지막에 찍은 음(지금 손 자리)도. 음 수정 중이면 고른 음
    return { steps };
  }
  // 진행 줄 칸 아래 박자 띠: 칸의 16분 칸 위에 음 블록 (이 칸에서 시작하는 음엔 지판 점과 같은 글자, 앞 칸에서 넘어온 음은 꼬리만)
  //  설정 창의 점 안 글자(기본은 음이름)를 쓴다. 사용자: "그냥 음 길이랑 음만 나오는 칸 모양 악보". 블록을 누르면 음 수정 (시작 자리로 찾는다)
  function lickStrip(lk, s) {
    const s0 = slotStart16(s.i);
    const len = s.beats * 4;
    const blocks = lk.notes.filter((n) => { const a = n.bar * 16 + n.at; return a < s0 + len && a + n.len > s0; }).map((n) => {
      const a0 = n.bar * 16 + n.at;
      const a = Math.max(a0, s0);
      const b = Math.min(a0 + n.len, s0 + len);
      const t = a0 >= s0 ? LN.toneOf(s.chord, mod(n.midi, 12), s.key) : null;
      const sel = a0 === tuneSelAt;
      return `<i class="lk-n${a0 >= s0 ? '' : ' tail'}${sel ? ' sel' : ''}" data-ln="${n.i}" data-at="${a0}"${sel ? ' data-sel="1"' : ''} style="left:${((a - s0) / len) * 100}%;width:${((b - a) / len) * 100}%">${t ? esc(toneLabel(t)) : ''}</i>`;
    }).join('');
    // 박스와 박스 사이(박자 경계) 손잡이. 칸이 시작하는 자리의 경계는 그 칸 왼쪽 끝에, 곡 끝의 경계는 마지막 칸 오른쪽 끝에
    const end = song.barsTotal * 16;
    const handles = tuneBounds().filter((x) => (x.p >= s0 && x.p < s0 + len) || (x.p === end && s0 + len === end))
      .map((x) => `<b class="lk-h${tuneDrag && tuneDrag.p === x.p ? ' drag' : ''}" data-k="${x.k}" style="left:${((x.p - s0) / len) * 100}%" title="끌어서 박자 길이 (16분 칸)"></b>`).join('');
    return `<span class="lk-strip" style="--cells:${len}" aria-hidden="true">${blocks}${handles}${shapeLines(lk, s0, len)}</span>`;
  }
  function markLickStrip() {
    $('timeline').querySelectorAll('.lk-n.on').forEach((el) => el.classList.remove('on'));
    if (lickShown >= 0) $('timeline').querySelectorAll(`.lk-n[data-ln="${lickShown}"]`).forEach((el) => el.classList.add('on'));
  }
  // 재생: 이 박에서 시작하는 멜로디 음을 예약 (스윙 패턴이면 8분 뒷박을 드럼과 같이 늦춘다)
  function scheduleLick(lk, s, info, t, spb) {
    const swing = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const beat = info.beatInBar;
    lk.notes.forEach((n) => {
      if (n.bar !== s.bar || Math.floor(n.at / 4) !== beat) return;
      const st = LK.beatTime(n.at, swing) - beat;
      const en = LK.beatTime(n.at + n.len, swing) - beat;
      const t0 = t + st * spb;
      backing.lead(t0, Math.max(0.05, (en - st) * spb * 0.92), n.midi, TUNE_VOL);
      lickQueue.push({ t: t0, i: n.i }, { t: t + en * spb - 0.005, i: n.i, off: true });
    });
  }
  // ---------- 진행 줄 ----------
  // 마디마다 칸. 작곡이면 끝에 '코드 붙이기' 자리(data-i = 곡 칸 수)
  let unresMap = new Map(); // 작곡: 풀리지 않은 세컨더리·대리 칸 (점수 보기를 켰을 때만)
  function renderTimeline() {
    const n = cycleLen();
    unresMap = new Map(isLine() && S.harmScore && song ? HM.unresolved(song).map((x) => [x.i, x.text]) : []);
    const bars = [];
    for (let i = 0; i < n; i++) {
      const s = slotAt(i);
      (bars[s.barInLoop] = bars[s.barInLoop] || []).push(s);
    }
    const list = bars.filter(Boolean);
    const shownC = !recViewing() && takeFit() ? recShownCycle() : null; // 악보에 보이는 테이크: 띠를 그 테이크 색으로
    // 테이크의 첫 마디는 왼쪽 세로줄을 굵게 그 테이크 색으로 + 번호 옆에 'N테이크' (끝 마디는 원래의 겹세로줄). 12-13, 사용자: "테이크 시작과 마지막마디에 표시가 좀 되어있으면 좋겠는데"
    const takeNo = (C) => takeOf(C).n; // 연주자로 기록했으면 판 번호 (판 하나 = 테이크 하나, 12-15)
    const tkLab = (C, bar) => { if (C == null || bar !== rec.bar0) return ''; const t = takeOf(C); return `<span class="tl-take">${t.n}테이크${t.p && t.p.plan ? ` <i>${t.cur}/${t.tot}</i>` : ''}</span>`; }; // 판이면 그 판의 몇째 바퀴
    const tkEnds = (bar) => `${bar === rec.bar0 ? ' tk-first' : ''}${bar === rec.bar0 + rec.bars - 1 ? ' tk-last' : ''}`; // 첫 · 끝 마디 세로줄 (12-13, 사용자: "마지막에도 세로줄 넣어줘")
    const tk = shownC != null ? (bar) => ` tk tk${mod(takeNo(shownC) - 1, REC_COLORS)}${tkEnds(bar)}` : !isLine() && !recViewing() ? (bar) => `${bar === 0 ? ' sg-first' : ''}${bar === list.length - 1 ? ' sg-last' : ''}` // 테이크가 없을 때도 곡의 처음 · 끝 세로줄을 굵게 흰색으로 (12-13, 사용자: "테이크가 없을때도 흰색으로 한 시작과 끝은 표시해주고")
      : recViewing() ? (bar) => { const A = recView.A0 + bar; return ` tk tk${mod(Math.floor(A / recView.take) - recView.cBase, recView.K)}${bar === 0 || mod(A, recView.take) === 0 ? ' tk-first' : ''}`; } : () => ''; // 색 = 테이크 칸 // 기록 곡: 테이크(바퀴)마다 멜로디 색 (12-12 밤, 사용자: "몇마디부터 첫째테이크인지 둘째테이크인지 모르니까 밑에 멜로디를 색으로 구분할까?")
    let cells = list.map((slots, b) => `<div class="tl-bar${b === list.length - 1 && !isLine() ? ' last' : ''}${tk(slots[0].bar)}" data-bar="${slots[0].bar}"><span class="tl-num">${slots[0].bar + 1}${tkLab(shownC, slots[0].bar)}</span><div class="tl-rec" aria-hidden="true"></div><div class="tl-slots">`
      + slots.map((s) => cellHTML(s)).join('') + '</div></div>').join('');
    /* 두 줄 보기에서 마지막 줄 다음 (다시 처음으로 돌아가는 줄): 같은 마디지만 다음 테이크의 멜로디로 (12-13, 사용자: "두줄보기 ui 에서 밑에 예비모양이 다음테이크께 안보이고 같은테이크꺼로 보여").
     *  첫 줄을 한 벌 더 그려 두고(tl-wrap), markTimeline이 되감길 때만 아랫줄로 쓴다. 다음 테이크가 아직 없으면(지금 녹음 중) 빈 띠. 눌러지지 않는 미리 보기 */
    if (S.scoreRows === 'one' && list.length) {
      let nk = null;
      let ncl = '';
      if (shownC != null) {
        const tkk = recTakes();
        const C = shownC + 1;
        nk = tkk && C <= tkk.cB ? { def: { id: '__take', tune: true, name: '기록', selI: -1 }, notes: takeNotes(C), oct: 0 } : EMPTY_MELODY;
        ncl = ` tk tk${mod(takeNo(C) - 1, REC_COLORS)}`;
      }
      if (liveShowable()) nk = { def: { id: '__live', tune: true, name: '잼 파트너', selI: -1 }, notes: liveNotes(liveC + 1), oct: 0 }; // 녹화본처럼 (12-15 밤): 아랫줄은 미리 지어 둔 다음 바퀴
      const nC = shownC != null ? shownC + 1 : null;
      cells += list.slice(0, 4).map((slots, wi) => `<div class="tl-bar tl-wrap${wi === 0 ? ' wrap-first' : ''} off-row${ncl}${nC != null ? tkEnds(slots[0].bar) : tk(slots[0].bar)}" aria-hidden="true"><span class="tl-num">${slots[0].bar + 1}${tkLab(nC, slots[0].bar)}</span><div class="tl-slots">`
        + slots.map((x) => cellHTML(x, nk).replace(/ data-i="\d+"/g, '').replace(/ data-ln="/g, ' data-wln="').replace('<button ', '<button tabindex="-1" ')).join('') + '</div></div>').join('');
    }
    if (isLine()) {
      cells += `<div class="tl-bar last tl-bar-add"><span class="tl-num">${n ? '' : '1'}</span><div class="tl-slots">`
        + `<button type="button" class="tl-cell tl-add" data-i="${n}" style="--beats:4" aria-label="끝에 코드 붙이기">＋ 코드 붙이기</button></div></div>`;
    }
    $('timeline').innerHTML = `<div class="tl-loop"><div class="tl-bars">${cells}</div></div>`;
    $('timeline').classList.toggle('one-row', S.scoreRows === 'one');
    $('timeline').classList.toggle('show-tune', true); // 프리는 늘 멜로디 띠 (비어 있어도) // 멜로디 찍기: 칸 아래 박자 띠를 보인다 (악보는 평소 코드만)
    $('stName').textContent = song ? songName() : ''; // 악보 위 곡 제목 · 키 (12-13)
    const hasKey = !!song && !isEmpty();
    $('kbRoot').innerHTML = hasKey ? keyRootHTML(song.key.pc, song.key.mode) : '–'; // 키 상자: 으뜸음 크게 · major / minor 작게
    $('kbMode').textContent = hasKey ? (song.key.mode === 'minor' ? 'minor' : 'major') : '';
    $('stKeyBox').classList.toggle('off', !hasKey);
    $('scoreSeg').querySelectorAll('button').forEach((b) => press(b, b.dataset.rows === S.scoreRows));
    $('chordSeg').querySelectorAll('button').forEach((b) => press(b, b.dataset.view === S.chordView));
    markTimeline();
    markRec(); // 기록 게이지도 다시
    markLickStrip(); // 다시 그렸으면 띠의 지금 음도 다시
    if (playing && barProgAt) barProgress(barProgAt.bar, barProgAt.beat, barProgAt.count, true); // 다시 그렸으면 게이지도 다시
  }
  function cellHTML(s, lkWrap = null) {
    let sub;
    const t = isLine() ? targetTone(s) : null;
    if (isLine()) {
      // 목표음: 그 칸 코드의 도수 (설정에 따라 음이름도)
      if (t) {
        const nt = S.cellTarget !== 'degree' ? noteHTML(t.spell, s.target.midi) : '';
        const dg = S.cellTarget !== 'note' ? `<span class="d${t.guide ? ' guide' : ''}">${esc(t.degree)}</span>` : '';
        sub = `<span class="tl-t tl-t-${S.cellTarget}">${nt}${dg}</span>`;
      } else sub = '<span class="tl-empty">＋</span>';
      sub += lickStrip(lkWrap || melodyShow() || EMPTY_MELODY, s); // 작곡에서도 멜로디 띠 (12-13, 사용자: "멜로디 띠가 그대로 남는게 좋아")
    } else {
      // 프리의 멜로디 (멜로디 찍기를 켜 둔 동안 · 기록이 있으면 테이크). 비어 있어도 늘 빈 띠를 (12-13, 사용자: "어차피 이제 멜로디 키는걸 기본으로 할꺼니까,
      //  멜로디가 아예 텅텅 비었을때도 항상 멜로디 있는 UI로 나오게해줘"). 예전의 가이드톤 글줄은 뺐다
      const lk = lkWrap || melodyShow() || EMPTY_MELODY;
      sub = lickStrip(lk, s);
    }
    const label = `${s.bar + 1}마디 ${s.chord.symbol}${isLine() ? (t ? `, 목표음 ${t.name}` : ', 목표음 없음') : ''}`;
    const un = isLine() ? unresMap.get(s.i) : null;
    return `<button type="button" class="tl-cell b${s.beats}${s.changed ? ' changed' : ''}${s.target ? ' has-t' : ''}${un ? ' unres' : ''}" data-i="${s.i}" style="--beats:${s.beats}" aria-label="${esc(label + (un ? `, ${un}` : ''))}">`
      + `<span class="tl-sym" title="${esc(TH.pretty(s.chord.symbol || ''))}">${symHTML(s)}</span>${sub}${un ? `<span class="tl-unres" title="${esc(un)}">↛</span>` : ''}</button>`;
  }
  function markTimeline() {
    const n = cycleLen();
    const now = n ? mod(viewK, n) : -1;
    const sp = rangeSpan();
    $('timeline').querySelectorAll('.tl-bar[data-bar]').forEach((el) => {
      const b = Number(el.dataset.bar);
      const on = !!sp && b >= sp[0] && b <= sp[1];
      el.classList.toggle('in-range', on);
      el.classList.toggle('range-start', on && b === sp[0]);
      el.classList.toggle('range-end', on && b === sp[1]);
    });
    $('timeline').querySelectorAll('.tl-cell').forEach((el) => {
      const i = Number(el.dataset.i);
      el.classList.toggle('is-now', n > 0 && i === now && !(isLine() && !playing && atEnd()));
      el.classList.toggle('is-next', n > 1 && i === mod(now + 1, n) && !(isLine() && !playing));
      el.classList.toggle('is-sel', isLine() && i === sel);
      if (i === now) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      el.setAttribute('aria-pressed', String(isLine() && i === sel));
    });
    /* 한 줄 보기 (12-09 밤, 사용자: "악보를 위로 올려서 한 줄, 4개 마디 보는 걸로 … 악보 편집하거나 전체적으로 코드 보고 싶을 때는 악보 여러 줄 보기 모드"):
     *  지금 칸(작곡에서 멈춰 있으면 고른 칸)이 든 줄(4마디)만 보인다. 치는 대로 다음 줄로 넘어간다 */
    if (S.scoreRows === 'one') {
      const cur = isLine() && !playing ? sel : now;
      const bars = [...$('timeline').querySelectorAll('.tl-bars:not(.tl-ghost) > .tl-bar:not(.tl-wrap)')];
      const wraps = [...$('timeline').querySelectorAll('.tl-bars:not(.tl-ghost) > .tl-bar.tl-wrap')];
      const curBar = cur >= 0 && cur < n ? slotAt(cur).bar : bars.length - 1; // 끝 자리(코드 붙이기)는 마지막 줄
      const idx = bars.findIndex((el) => Number(el.dataset.bar) === curBar);
      const row = Math.floor((idx < 0 ? bars.length - 1 : idx) / 4);
      // 다음 줄도 작게 (사용자: "두 줄로 가 볼까 … 두 번째 줄이 좀 작게"): 넷째 마디를 칠 때 다음 코드가 보이게. 마지막 줄 다음은 첫 줄 (되풀이해서 칠 때)
      const rows = Math.ceil(bars.length / 4);
      const wrap = !isLine() || playing;
      const next = row + 1 < rows ? row + 1 : wrap && rows > 1 ? 0 : -1;
      /* 줄 넘김 (사용자: "보던 줄은 위로 올라가면서 사라지고 밑에 줄이 올라가면서 메인이 되는 느낌"):
       *  보던 줄을 그 자리에 복사해 두고(ghost) 위로 올리며 지우고, 아랫줄은 제 자리(한 줄 아래)에서 올라오며 커진다. 새 아랫줄은 밑에서 떠오른다 */
      if (row !== rowShown) {
        const tl = $('timeline');
        const old = rowShown >= 0 ? bars.filter((el) => !el.classList.contains('off-row') && !el.classList.contains('next-row')) : [];
        tl.querySelectorAll('.tl-ghost').forEach((x) => x.remove());
        if (old.length && old[0].offsetParent) {
          const grid = old[0].parentNode;
          const ghost = document.createElement('div');
          ghost.className = 'tl-bars tl-ghost';
          ghost.setAttribute('aria-hidden', 'true');
          ghost.style.cssText = `top:${old[0].offsetTop}px;left:${grid.offsetLeft}px;width:${grid.clientWidth}px`;
          old.forEach((el) => { const c = el.cloneNode(true); c.style.order = ''; c.querySelectorAll('.tl-prog').forEach((x) => x.remove()); c.querySelectorAll('.is-now, .is-next, .is-sel').forEach((x) => x.classList.remove('is-now', 'is-next', 'is-sel')); c.querySelectorAll('button').forEach((x) => { x.tabIndex = -1; }); c.removeAttribute('data-bar'); c.querySelectorAll('[data-i]').forEach((x) => x.removeAttribute('data-i')); ghost.appendChild(c); }); // 복사본은 번호를 떼서 다른 코드가 진짜 마디로 보지 않게
          tl.appendChild(ghost);
          tl.style.setProperty('--page-h', `${old[0].offsetHeight + 8}px`);
          tl.classList.remove('page-turn'); void tl.offsetWidth; tl.classList.add('page-turn');
          clearTimeout(pageTimer);
          pageTimer = setTimeout(() => { tl.classList.remove('page-turn'); tl.querySelectorAll('.tl-ghost').forEach((x) => x.remove()); }, 500);
        }
        rowShown = row;
      }
      const wrapNext = wrap && wraps.length > 0 && row === rows - 1; // 되감기는 아랫줄은 다음 테이크를 그린 한 벌로 (한 줄짜리 곡도)
      bars.forEach((el, j) => { const r = Math.floor(j / 4); const nx = r === next && !wrapNext; el.classList.toggle('off-row', r !== row && !nx); el.classList.toggle('next-row', nx); el.style.order = nx ? '2' : r === row ? '1' : ''; });
      // 한 줄짜리 곡(4마디 이하)에 기록이 없으면 아랫줄은 같은 마디의 되풀이일 뿐이라 자리만 두고 안 보이게 (12-13, 사용자: "4개마디밖에 없는건 다음회차도 어차피 반복이니까 … 공간은 가지고 있어야해 / 지금 4마디곡 켜봤는데 8마디같아서")
      const idle = rows === 1 && !wraps.some((el) => el.classList.contains('tk'));
      wraps.forEach((el) => { el.classList.toggle('off-row', !wrapNext); el.classList.toggle('next-row', wrapNext); el.classList.toggle('wrap-idle', wrapNext && idle); el.style.order = wrapNext ? '2' : ''; });
    }
    keepCellInView(isLine() ? sel : now);
  }
  /* 지판 설정 탭 (12-13, 사용자: "지판설정이라는 탭을 만들어서 지판을 또 똑같이 안에다가 그려줘 … 설정에서 눌러보고 반영? 저장? 하면 저장되게끔" ·
   *  이어서 타겟음 · 지판에 보일 음 · 점 안 글자 · 다음 코드 미리 보기 등 지판 표시를 다 이 탭으로): 단추는 예전처럼 바로 바꾸고(미리 보기 · 뒤의 연주 화면에 보임),
   *  창을 열 때 값을 찍어 두었다가(boardSnap) [저장]이면 그대로 두고, 저장하지 않고 닫거나 [처음대로]면 찍어 둔 값으로 되돌린다 */
  const BOARD_KEYS = ['tensionColor', 'guideRing', 'scaleView', 'labelMode', 'pearlAll', 'showNext', 'showLinks', 'showPrev', 'cellTarget'];
  let boardSnap = null;
  let setBoard = null;
  const snapOf = () => JSON.parse(JSON.stringify(BOARD_KEYS.reduce((o, x) => { o[x] = S[x]; return o; }, {})));
  const boardChanged = () => !!boardSnap && JSON.stringify(snapOf()) !== JSON.stringify(boardSnap);
  const setBoardOpen = () => $('settingsDlg').open && !$('setBoardPane').hidden;
  function setBoardShow() {
    if (!setBoard) setBoard = new Fretboard($('setBoard'));
    $('setBoardSave').disabled = !boardChanged();
    $('setBoardReset').disabled = !boardChanged();
    if (song && !isEmpty()) renderBoard(playing || !isLine() ? viewK : sel, { into: setBoard });
  }
  function boardRestore() {
    if (!boardSnap) return;
    Object.assign(S, JSON.parse(JSON.stringify(boardSnap)));
    save();
    syncForm();
    renderViewTools();
    renderLegend();
    renderTimeline();
    renderBoard(playing || !isLine() ? viewK : sel);
  }
  function setTab(t) {
    $('setTabs').querySelectorAll('[data-stab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stab === t)));
    $('settings').hidden = t !== 'main';
    $('eqForm').hidden = t !== 'eq';
    $('setBoardPane').hidden = t !== 'board';
    $('setJamPane').hidden = t !== 'jam';
    $('setVoicePane').hidden = t !== 'voice';
    setVoiceOpen(t === 'voice'); // 보이싱 탭 (12-13)
    if (t === 'board') setBoardShow();
  }
  $('setTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-stab]'); if (!b) return; if (e.detail) b.blur(); setTab(b.dataset.stab); });
  $('markSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    S[b.dataset.mark] = !S[b.dataset.mark];
    save();
    renderViewTools();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  $('setBoardReset').addEventListener('click', () => { boardRestore(); setBoardShow(); });
  $('setBoardSave').addEventListener('click', () => { save(); boardSnap = snapOf(); setBoardShow(); });
  $('endTonic').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    S.endTonic = !S.endTonic;
    save();
    renderViewTools();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  $('tgtMode').addEventListener('click', (e) => { // 자동 · 코드톤 · 가이드톤
    const b = e.target.closest('[data-tmode]');
    if (!b) return;
    if (e.detail) b.blur();
    S.targetMode = b.dataset.tmode;
    S.targetSet = S.targetMode === 'chord' ? ['R', '3', '5', '7'] : ['3', '7'];
    save();
    renderViewTools();
    renderLegend();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  $('tgtSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    const d = b.dataset.tgt;
    S.targetSet = TARGET_DEGS.filter((x) => (x === d ? !S.targetSet.includes(x) : S.targetSet.includes(x))); // 도수마다 켜고 끄기 (휴지통에서 꺼냈을 때)
    S.targetMode = 'custom';
    save();
    renderViewTools();
    renderLegend();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  /* ---------- 박스 만들기 (12-09 밤) ----------
   *  사용자: "너가 박스 만들기 버튼을 만들어 줘 봐. 그럼 내가 클릭클릭해서 박스 만들고, 너랑 대화하기 위해서 좌표로 뽑기 기능을 만들어서 … json으로 저장해서 임시 db처럼 써도 되고."
   *  박스를 어떻게 정할지는 아직 안 정했다. 이건 그걸 정하려고 쓰는 도구다: 칸을 눌러 아무 모양이나 만들고, 이름 붙여 모아 두고, 좌표를 글 · 파일로 뽑는다.
   *  S.boxLab = { cells: ['줄:프렛'], list: [{ name, cells }] } (이 브라우저에 남는다). 프리 모드에서만 */
  let labEdit = false;
  const labOn = () => !isLine() && S.boxLab.cells.length > 0 && !inTrash('box-lab'); // 박스 만들기는 휴지통에 (12-13): 숨겨 둔 동안 만든 박스는 안 쓴다
  const labSort = (cells) => cells.slice().sort((a, b) => { const [s1, f1] = a.split(':').map(Number); const [s2, f2] = b.split(':').map(Number); return s2 - s1 || f1 - f2; }); // 굵은 줄부터 · 낮은 프렛부터
  // 줄마다 이어진 프렛 묶음 [{ string, lo, hi }]
  function labRuns(cells) {
    const by = new Map();
    cells.forEach((c) => { const [st, fr] = c.split(':').map(Number); if (!by.has(st)) by.set(st, []); by.get(st).push(fr); });
    const out = [];
    [...by.keys()].sort((a, b) => b - a).forEach((st) => { const fs = by.get(st).sort((a, b) => a - b); let lo = fs[0]; fs.forEach((f, i) => { if (i === fs.length - 1 || fs[i + 1] !== f + 1) { out.push({ string: st, lo, hi: f }); lo = fs[i + 1]; } }); });
    return out;
  }
  // 지판에 그릴 테두리: 줄마다 한 묶음이면 한 덩어리(계단 모양), 한 줄에 떨어진 묶음이 있으면 묶음마다
  function labBoxes() {
    const runs = labRuns(S.boxLab.cells);
    const one = new Set(runs.map((r) => r.string)).size === runs.length;
    return one ? [{ rows: runs, root: null, n: 0 }] : runs.map((r) => ({ rows: [r], root: null, n: 0 }));
  }
  const labText = (cells) => labRuns(cells).map((r) => `${r.string}번줄 ${r.lo === r.hi ? r.lo : `${r.lo}~${r.hi}`}`).join(' · ') + (cells.length ? `프렛 (칸 ${cells.length}개 · 12음 가운데 ${new Set(cells.map((c) => { const [st, fr] = c.split(':').map(Number); return mod(FB.midiAt(st, fr), 12); })).size}음)` : '');
  const labJSON = (name, cells) => ({ name, cells: labSort(cells).map((c) => c.split(':').map(Number)), rows: labRuns(cells).map((r) => [r.string, r.lo, r.hi]) }); // cells [줄, 프렛] · rows [줄, 첫 프렛, 끝 프렛]
  function renderBoxLab() {
    $('boxLab').hidden = inTrash('box-lab'); // 휴지통 (12-13)
    if (inTrash('box-lab')) { labEdit = false; $('board').classList.remove('box-edit'); return; }
    const L = S.boxLab;
    $('blEdit').setAttribute('aria-pressed', String(labEdit));
    $('blEdit').textContent = labEdit ? '박스 만들기 ✓ (지판을 눌러요)' : '박스 만들기';
    $('board').classList.toggle('box-edit', labEdit && !isLine());
    $('blTool').hidden = !labEdit;
    $('blTool').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === L.tool)));
    $('blNow').textContent = L.cells.length ? labText(L.cells) : labEdit ? (L.tool === 'drag' ? '지판에서 끌면 그 범위가 박스가 돼요.' : '지판의 칸을 누르면 박스에 들어가요. 다시 누르면 빠져요.') : '박스가 없어요: 타겟이 지판 전체에 나와요';
    ['blClear', 'blSave', 'blCopy'].forEach((id) => { $(id).disabled = !L.cells.length; });
    $('blFile').disabled = !L.list.length && !L.cells.length;
    $('blList').innerHTML = L.list.map((x, i) => `<span class="bl-item"><button type="button" data-bl-load="${i}" title="${esc(labText(x.cells))}">${esc(x.name)}</button><button type="button" class="bl-del" data-bl-del="${i}" aria-label="${esc(x.name)} 지우기" title="목록에서 지워요">×</button></span>`).join('');
    const t = $('blText');
    t.hidden = !L.cells.length || !labEdit;
    if (!t.hidden) t.value = JSON.stringify(labJSON('지금 박스', L.cells));
  }
  function labChanged(msg) { save(); renderBoxLab(); renderBoard(viewK); if (msg) notice(msg, 3000); }
  function labToggle(c) {
    const key = `${c.string}:${c.fret}`;
    const L = S.boxLab;
    L.cells = L.cells.includes(key) ? L.cells.filter((x) => x !== key) : L.cells.concat([key]);
    labChanged();
  }
  /* 박스 커서 (사용자: "기본적으로 드래그로 범위 바로 지정 … 클릭 모드로 지금처럼 추가 제거 … 박스 커서 토글"):
   *  드래그(기본) = 누른 칸에서 놓은 칸까지의 네모가 바로 박스 (앞의 박스를 바꾼다) · 클릭 = 칸 하나씩 넣고 빼기 */
  $('blTool').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    S.boxLab.tool = S.boxLab.tool === 'drag' ? 'click' : 'drag'; // 어느 쪽을 눌러도 서로 바뀐다
    save();
    renderBoxLab();
  });
  let labDrag = null; // 끄는 중: 처음 누른 칸
  const labRect = (a, b) => { const out = []; for (let st = Math.max(a.string, b.string); st >= Math.min(a.string, b.string); st--) for (let fr = Math.min(a.fret, b.fret); fr <= Math.max(a.fret, b.fret); fr++) out.push(`${st}:${fr}`); return out; };
  $('board').addEventListener('pointerdown', (e) => {
    if (!labEdit || isLine() || S.boxLab.tool !== 'drag' || e.button > 0) return;
    const c = board.cellAt(e.clientX, e.clientY);
    if (!c) return;
    labDrag = c;
    try { $('board').setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 끌 수는 있다 */ }
    S.boxLab.cells = labRect(c, c);
    renderBoxLab();
    renderBoard(viewK);
    e.preventDefault();
  });
  $('board').addEventListener('pointermove', (e) => {
    if (!labDrag) return;
    const c = board.cellAt(e.clientX, e.clientY);
    if (!c) return;
    const next = labRect(labDrag, c);
    if (next.length === S.boxLab.cells.length && next[next.length - 1] === S.boxLab.cells[S.boxLab.cells.length - 1] && next[0] === S.boxLab.cells[0]) return;
    S.boxLab.cells = next;
    renderBoxLab();
    renderBoard(viewK);
  });
  const labDragEnd = () => { if (!labDrag) return; labDrag = null; save(); };
  $('board').addEventListener('pointerup', labDragEnd);
  $('board').addEventListener('pointercancel', labDragEnd);
  $('blEdit').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    labEdit = !labEdit;
    if (labEdit && tuneEdit) { tuneEdit = null; lickNotesChanged(); renderTimeline(); renderTune(); renderLegend(); } // 멜로디 찍기와 같이 켜 두지 않는다
    renderBoxLab();
    renderBoard(viewK);
  });
  $('blClear').addEventListener('click', () => { S.boxLab.cells = []; labChanged(); }); // 비운 것은 지판과 박스 글줄에 보여서 알리지 않는다
  $('blSave').addEventListener('click', () => {
    const L = S.boxLab;
    const name = (window.prompt('이 박스의 이름', `박스 ${L.list.length + 1}`) || '').trim().slice(0, 40);
    if (!name) return;
    const at = L.list.findIndex((x) => x.name === name);
    const it = { name, cells: labSort(L.cells) };
    if (at >= 0) L.list[at] = it; else L.list.push(it);
    labChanged(); // 목록에 새 이름이 보여서 알리지 않는다
  });
  $('blCopy').addEventListener('click', () => {
    const text = JSON.stringify(labJSON('지금 박스', S.boxLab.cells));
    const done = () => notice('좌표를 복사했어요. 대화에 붙여 넣어요.', 3000);
    const fallback = () => { const t = $('blText'); t.hidden = false; t.value = text; t.focus(); t.select(); notice('아래 칸의 글을 복사해요 (Ctrl+C).', 4000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  });
  $('blFile').addEventListener('click', () => {
    const L = S.boxLab;
    const data = { made: new Date().toISOString().slice(0, 10), note: 'cells: [줄, 프렛] (프렛 0 = 개방현) · rows: [줄, 첫 프렛, 끝 프렛]', now: L.cells.length ? labJSON('지금 박스', L.cells) : null, boxes: L.list.map((x) => labJSON(x.name, x.cells)) };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = 'boxes.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    notice('boxes.json으로 받았어요. 저장소 폴더(Guitar-trainer)에 두면 Claude가 읽을 수 있어요.', 5000);
  });
  $('blList').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const L = S.boxLab;
    if (b.dataset.blLoad != null) { const x = L.list[Number(b.dataset.blLoad)]; if (x) { L.cells = x.cells.slice(); labChanged(); } }
    else if (b.dataset.blDel != null) { const x = L.list[Number(b.dataset.blDel)]; if (x && window.confirm(`‘${x.name}’을(를) 목록에서 지울까요?`)) { L.list.splice(Number(b.dataset.blDel), 1); labChanged(); } }
  });
  /* ---------- 멜로디 찍기 (12-10 밤, 프리 모드) ----------
   *  사용자: "멜로디 찍는 기능을 먼저 만들어 주고 지판으로 찍어 볼게" — 플라이 미 투 더 문처럼 곡의 메인 멜로디를 적어 두고,
   *  나중에 잼 파트너가 "테마와 가깝게 치기와 멀게 치기를 섞어서" 친다 (그건 Fable로 따로. docs/jam.md '다음 생각').
   *  학습 모드에 있던 '내 라인 적기'를 꺼내 고쳤다 (사용자가 골랐다. 학습 모드는 12-11에 지웠다):
   *   - 지판을 누르면 고른 길이의 음이 끝에 하나씩 붙는다. 쉼표 · 늘이기 · ⌫(Backspace) · 모두 지우기 · 글로 보기 · 고치기
   *   - 멜로디는 '내 라인'이 아니라 곡에 붙는다 (song.tune: 곡과 같이 저장 · 공유 링크 · 조옮김 · 마디 따라가기). 누른 자리도 적어서 지판에 그 자리로 보인다
   *   - 켜 둔 동안만 멜로디가 지판에 보이고 소리로 들린다 (melodyNow: 재생 중 지금 음 · 다음 음, 멈추면 이 칸의 음과 차례). 잼 파트너는 쉰다
   *  tuneEdit: 켜 둔 동안 { events: [{ midi(쉼표 null), len(16분 칸), place }] (셋잇단은 { tri, len, tp }), arm(모두 지우기를 한 번 눌렀다), sig(맞춰 둔 곡의 멜로디) }.
   *  events는 끝의 쉼표까지 든 '적는 차례'다 (곡에는 쉼표로 채워 적힌다). 곡의 멜로디가 밖에서 바뀌면(조옮김 · 되돌리기 · 다른 곡) 곡에서 다시 읽는다 */
  let rec = null; // { play(재생 번호), ws, wl, bars(진행 한 바퀴 마디), keep(남길 바퀴), win: [박마다 { chord, start }], notes: [{ tick, len, midi, place }], at(마지막 박), name, key, mode('perf' · 'machine'), pans(판 묶음) }
  // 연주자 모드의 판 (아래 '연주자 모드'). 테이크 칸이 판을 읽어서 기록 옆으로 올렸다 (12-15: 칸 하나 = 판 하나)
  const ARR = window.TT.arrange || null;
  let perf = null; // 이번 재생의 판들 { plans: [], seq } (재생할 때마다 새로)
  let perfAt = null; // 화면에 그린 박의 재생 마디 (테이크 칸: 판이 어디까지 갔는지 · 다음 판)
  const REC_RGB = ['#e8b04a', '#6fc3b2', '#c98bd9', '#e57a6b', '#7aa5e8', '#b6d36a', '#e88fb4', '#d9d0b8', '#5fd38a', '#b98a6a']; // css .rc0~9와 같은 색
  const REC_COLORS = 10; // 기록 게이지의 색 수 (아래 markRec). 4마디 진행이면 32마디 안에 테이크가 아홉까지 (앞 조각 하나) 걸쳐서 열 색
  /* 테이크를 악보에 바로 (12-13, 사용자: "기록열기가 필요없어진것같기도 한데 … 그냥 줄나오는거 말고 바로 기록열기안에 멜로디 나오게끔 해버릴까??" → 합치기로.
   *  "테이크 단추는 필요하지 지금이 몇테이크인지는 인지하고싶잖아" · 구간 반복은 "기록대로 계속 반복이 맞지"):
   *  기록이 있는 곡이면 칸 아래 박자 띠에 지금 테이크의 멜로디가 나온다 (멈춰 있으면 고른 테이크, 치는 중이면 지금 울리는 테이크).
   *  지판에는 기록대로 칠 때 그 음의 지금 음 · 다음 음 (새로 짓는 동안은 지판에 안 띄운다: 앞에 지어 둔 것이 없다). 소리는 recReplay, 잼 파트너는 쉬지 않는다 */
  let recShowC = null; // 치는 중 지금 울리는 테이크(바퀴). 멈추면 null (고른 테이크를 보인다)
  let recLive = false; // 치는 중 지금이 새로 짓는 곳인가 (기록대로 치는 곳이 아니라)
  let recLoop = null;  // 구간 반복으로 테이크를 기록대로만 되풀이하는 중 { C(테이크 바퀴), d(기록 창 안에서 구간이 시작하는 박) }
  let takeCache = { key: '', rec: null, notes: [] };
  // 기록에서 tick 이상인 첫 음의 번호 (음은 tick 차례)
  function recLower(tick) { const ns = rec.notes; let lo = 0; let hi = ns.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ns[m].tick < tick) lo = m + 1; else hi = m; } return lo; }
  function recShowable() { return !!rec && rec.notes.length > 0 && rec.from != null && !tuneOn() && !recViewing() && recSame(); } // 기록을 꺼도 쌓인 테이크는 보인다 (12-13)
  function recShownCycle() { if (playing && recShowC != null) return recShowC; const tk = recTakes(); return tk ? tk.cycleOf(tk.pick) : null; }
  // 테이크 C의 음 → 멜로디 음 목록 꼴 [{ i, g(기록의 번호), bar(곡의 마디), at · len(16분 칸, 셋잇단은 소수), midi, place }]
  function takeNotes(C) {
    const ns = rec.notes;
    const key = `${C}|${ns.length}|${ns[0].tick}|${ns[ns.length - 1].tick}`;
    if (takeCache.key === key && takeCache.rec === rec) return takeCache.notes;
    const a = C * rec.wl * 12;
    const b = a + rec.wl * 12;
    const out = [];
    for (let g = recLower(a); g < ns.length && ns[g].tick < b; g++) {
      const x = ns[g];
      const nx = ns[g + 1];
      const rel = x.tick - a;
      const len = Math.max(1, nx ? Math.min(x.len, nx.tick - x.tick) : x.len) / 3;
      out.push({ i: out.length, g, bar: rec.bar0 + Math.floor(rel / 48), at: (rel % 48) / 3, len, midi: x.midi, place: x.place || null, wd: x.wd || null, shaped: !!x.shaped });
    }
    takeCache = { key, rec, notes: out };
    return out;
  }
  let takeLook = false; // 멈춘 뒤 지판에 테이크 음(빨간 번호 점)을 보이는가: 테이크 칸을 눌렀을 때만 (12-14, 사용자: "손 모양 고치기 안켜져있는데 곡 멈추니까 얘내가 튀어나오네" → 1번). 다시 시작하면 끈다
  function takeFit(board) {
    if (!recShowable()) return null;
    if (board && playing && (recLive || recShowC == null)) return null;
    if (board && !playing && !takeLook && !shapeOpen) return null; // 멈췄을 때 지판은 테이크를 누르거나 손 모양 고치기를 켰을 때만 (악보 칸 아래 띠는 그대로)
    const C = recShownCycle();
    if (C == null) return null;
    return { def: { id: '__take', tune: true, name: '기록', selI: -1 }, notes: takeNotes(C), oct: 0 };
  }
  /* 연주자 모드의 잼 파트너를 녹화본처럼 (12-15 밤, 사용자: "어차피 잼파트너가 시작과 동시에 이미 기타를 다 쳐놓잖아? 그거 녹화하듯지금 마디 지나가면서 쳐주는데
   *  이미 완성된 상태로 녹화본 재생되듯이 그런식으로 나오면좋겠어 (이러면 지판 애니메이션도 약간 미래에 칠거 점으로 예상줘서 연주자랑 동기화 되기가 쉬워 ㅋㅋㅋ 완전히 따라칠건 아니고!)").
   *  연주자 모드는 판을 통째로 미리 지어 두니(prepStep) 지금 바퀴의 음을 다 안다: 악보 칸 아래 띠에 그 바퀴를 처음부터 다 적고, 지판은 테이크를 다시 틀 때와 같은
   *  미리 보기 (올 음이 두 박 전에 청록 점 → 칠 때 주황으로 커지며 진주). 머신 · 멜로디 찍기 · 기록 그대로 칠 때는 예전 그대로. 지판은 '잼 파트너 음 보이기'를 켰을 때만 */
  let liveC = null; // 보이는 잼 파트너의 바퀴 (재생 창의 몇째 바퀴: 잼의 박 ÷ 창 길이)
  let liveCache = new Map(); // 바퀴 → { key, notes }
  let liveDrawn = ''; // 그려 둔 지금 바퀴 음의 표 (미리 짓기가 지금 바퀴를 바꿨을 때만 다시 그린다)
  let placeGen = 0; // 미리 지은 음의 지판 자리를 다시 짚은 횟수 (손 자리를 바꿀 때, handReplace)
  const liveShowable = () => playing && perfOn() && jamOn() && !!jamSes && !tuneOn() && (recShowC == null || recLive) && liveC != null;
  function liveNotes(C) {
    const log = jamSes.log;
    const last = log[log.length - 1];
    const key = `${log.length}|${last ? last.id : ''}|${last && last.notes.length ? last.notes[last.notes.length - 1].tick : ''}|${holdOn() ? `${S.jamHold}${S.jamHoldShape}${S.jamHoldLo}` : ''}|${placeGen}`; // 손 자리 모양(6줄 · 5줄)도 · 자리를 다시 짚으면(placeGen) 다시
    const hit = liveCache.get(C);
    if (hit && hit.key === key && hit.ses === jamSes) return hit.notes;
    const wl = sched.win.wl;
    const a = C * wl * 12;
    const b = a + wl * 12;
    const all = [];
    for (let k = log.length - 1; k >= 0; k--) { // 말은 시간 차례라 뒤에서부터: 바퀴 앞으로 넘어가면 그만
      const ns = log[k].notes;
      if (!ns || !ns.length) continue;
      if (ns[ns.length - 1].tick < a - 48 * 8) break;
      ns.forEach((x) => { if (x.tick >= a && x.tick < b) all.push(x); });
    }
    all.sort((p, q) => p.tick - q.tick);
    const notes = all.map((x, i) => {
      const nx = all[i + 1];
      const rel = x.tick - a;
      let place = x.place || jamPlace(x.midi);
      if (holdOn() && !x.shaped) place = holdPlace(x.midi, place); // 손 자리를 고정했으면 칠 때와 같은 자리로
      return { i, tick: x.tick, bar: sched.win.bar0 + Math.floor(rel / 48), at: (rel % 48) / 3, len: Math.max(1, nx ? Math.min(x.len, nx.tick - x.tick) : x.len) / 3, midi: x.midi, place: place || null, wd: x.wd || null };
    });
    liveCache.set(C, { key, ses: jamSes, notes });
    if (liveCache.size > 3) liveCache.delete(liveCache.keys().next().value);
    return notes;
  }
  const liveSig = (ns) => `${ns.length}|${ns.length ? `${ns[0].tick}:${ns[ns.length - 1].tick}` : ''}|${ns.reduce((a, x) => a + x.midi, 0)}`;
  function liveFit(board) {
    if (!liveShowable() || (board && !S.jamShow)) return null;
    return { def: { id: '__live', tune: true, name: '잼 파트너', selI: -1 }, notes: liveNotes(liveC), oct: 0 };
  }
  // 미리 짓기가 지금 바퀴의 음을 바꿨으면 (재생을 막 시작해 채우는 중 · 설정을 바꿔 되감았을 때) 악보 띠 · 지판을 다시
  function liveRefresh() {
    if (!liveShowable()) return;
    const sig = liveSig(liveNotes(liveC));
    if (sig === liveDrawn) return;
    liveDrawn = sig;
    renderTimeline();
    renderBoard(viewK);
  }
  // 보이는 멜로디: 멜로디 찍기 · 연주자 모드의 잼 파트너(녹화본처럼) · 기록의 테이크 (소리 · 잼 파트너가 쉬는지는 melodyNow = 멜로디 찍기만)
  const melodyShow = (board) => tuneFit() || liveFit(board) || takeFit(board);
  const EMPTY_MELODY = { def: { id: '__empty', tune: true, name: '', selI: -1 }, notes: [], oct: 0 }; // 칸 아래 빈 띠
  let shapeOpen = false;  // 손 모양 고치기 판 (아래 shape…)
  let shapeSel = null;    // 고른 습관 덩어리 번호 (wd.n). 음수면 습관 없는 낱음 하나 (-(rec.notes 번호 + 1))
  let shapeMulti = [];    // 문장: 이어서 고른 습관 덩어리들 (Shift+밑줄, 시간 차례)
  let shapeDraft = null;  // 고치는 중인 자리 [rec.notes 번호 → 자리]
  // 컴핑 · 보이싱 (12-13): 화면을 처음 그릴 때부터 쓰여서 위에 둔다 (아래 '컴핑 · 보이싱')
  const VO = window.TT.voicing;
  const VREF = TH.parseChord('Cmaj7');
  let voiceOpen = false;
  let voiceSelId = null; // 보고 고치는 저장한 보이싱
  let voiceGrid = null; // 도수표: 고른 코드 { '3': 'b'|'n'|null, '5', '7', '9', '11', '13' } (처음은 CM7)
  let compCache = { base: null, map: new Map(), dir: new Map() }; // 바퀴마다의 컴핑 경로 · 탑노트 방향 (compPath)
  let compSeed = Math.floor(Math.random() * 1e6); // 이번 재생의 씨앗: 첫 바퀴의 출발 음역 · 방향 · 흔들림 · 얼터드 계획 ([시작]마다 새로)
  let shapeDest = null;   // 저장할 곳 (6줄 · 5줄 폼일 때 [공통 · 6줄 폼 · 5줄 폼]: 'both' · '1-1' · '1-2'. null = 지금 손 자리 모양)
  let recView = null; // 기록 곡을 보는 중 { songBars(기록 곡의 마디), back: { entry, saved, tune } } (아래 recClose)
  let tuneEdit = null;
  let tuneDur = 4; // 고른 길이 (16분 칸 수). 처음은 4분음표
  /* 음 수정 (12-10 밤, 사용자: "박스 하나씩 눌러서 음 조절하게 해 줘" → "음 수정이라고 하지!"): 악보 칸 아래 박자 띠의 박스를 누르면 그 음을 고르고,
   *  그동안 지판을 누르면 끝에 붙이는 대신 고른 음이 바뀐다 (길이는 그대로). 같은 박스를 다시 누르거나 Esc면 끝난다. tuneSelAt: 고른 음이 시작하는 16분 자리 */
  let tuneSelAt = null;
  /* 박자 길이 (같은 밤, 사용자: "박스 사이와 사이를 드래그해서 박자 길이 조정하고"): 띠의 박스와 박스 사이(경계)를 끌면 그 경계가 16분 칸 단위로 움직인다.
   *  왼쪽이 길어지면 오른쪽이 그만큼 짧아져서 뒤의 음들은 제자리다 (쉼표가 0이 되면 없어진다. 음은 16분 하나보다 짧아지지 않는다). 마지막 음의 끝은 곡 끝까지.
   *  끄는 동안은 되돌리기에 안 남기고, 놓을 때 한 번 (tuneDrag: { k 경계 번호, base 끌기 전 차례, before 끌기 전 곡의 멜로디, p 지금 자리 }) */
  let tuneDrag = null;
  let tuneDragJust = false; // 방금 끌었다: 뒤따르는 누르기(click)는 박스 고르기가 아니다
  const TUNE_VOL = 0.8;
  const tuneOn = () => !!tuneEdit && !isLine() && !!song && !isEmpty();
  const tuneSig = () => JSON.stringify(song.tune);
  /* 곡의 멜로디 → 음 목록 [{ i, bar, at, len, midi, tri?, place, spot }]
   *  place: 누른 자리 (그 마디에서 몇 번째 음인지로 짝짓는다. 글로 고쳐 음높이가 달라졌으면 null)
   *  spot: 지판에 보일 자리 = 누른 자리, 없으면 앞 음에서 가장 가까운 자리 (같은 음 자리가 전부 뜨지 않게) */
  let tuneCache = { sig: '', notes: [], shown: [] };
  function tuneNotes() {
    const sig = `${tuneSig()}|${song.barsTotal}`;
    if (tuneCache.sig === sig) return tuneCache.notes;
    const t = song.tune;
    const notes = [];
    if (t) {
      const seen = new Map();
      let ref = { string: 3, fret: 5 }; // 첫 음에 누른 자리가 없으면 가운데쯤에서
      LK.parseNotes(t.bars.join(' | ')).notes.forEach((n, i) => {
        const k = seen.get(n.bar) || 0;
        seen.set(n.bar, k + 1);
        const p = t.places[n.bar] && t.places[n.bar][k];
        const place = p && FB.midiAt(p[0], p[1]) === n.midi ? { string: p[0], fret: p[1] } : null;
        const spot = place || LN.closestPlace(n.midi, ref) || null;
        if (spot) ref = spot;
        notes.push(Object.assign({ i, place, spot }, n));
      });
    }
    tuneCache = { sig, notes, shown: notes.map((n) => Object.assign({}, n, { place: n.spot })) };
    return notes;
  }
  // 지판 · 소리 · 범례가 보는 멜로디 ({ def, notes }. place = 지판에 보일 자리). 켜 둔 동안만
  const tuneFit = () => {
    if (!tuneOn()) return null;
    tuneNotes();
    const selI = tuneSelAt == null ? -1 : tuneCache.shown.findIndex((n) => n.bar * 16 + n.at === tuneSelAt);
    return { def: { id: '__tune', tune: true, name: '멜로디', selI }, notes: tuneCache.shown, oct: 0 };
  };
  // 음 목록 → 적는 차례 (누른 자리를 같이 옮긴다)
  function tuneEventsOf(notes) {
    const ev = LK.eventsOf(notes);
    let j = 0;
    ev.forEach((e) => {
      if (e.tri) e.tp = e.tri.map((m) => (m == null ? null : (notes[j++] || {}).place || null));
      else if (e.midi != null) e.place = (notes[j++] || {}).place || null;
    });
    return ev;
  }
  // 곡의 멜로디가 밖에서 바뀌었으면 적는 차례를 곡에서 다시 읽는다 (끝의 쉼표는 없어진다)
  function tuneSync() {
    if (tuneEdit && tuneEdit.sig !== tuneSig()) { tuneEdit.events = tuneEventsOf(tuneNotes()); tuneEdit.sig = tuneSig(); }
    if (tuneSelAt != null && !tuneNotes().some((n) => n.bar * 16 + n.at === tuneSelAt)) tuneSelAt = null; // 고른 음이 없어졌으면 음 수정 끝
  }
  // 차례의 음마다 시작 자리 [{ e, at }] (셋잇단 무리는 하나로)
  const tuneStarts = () => { let pos = 0; return tuneEdit.events.map((e) => { const x = { e, at: pos }; pos += e.len; return x; }); };
  const tuneFocusSlot = () => (tuneSelAt != null ? slotOf16(tuneSelAt) : tuneCursorSlot()); // 지판이 보여 줄 칸: 음 수정 중이면 고른 음의 칸, 아니면 다음 음이 들어갈 칸
  // 끌 수 있는 박자 경계 [{ k, p }]: 차례의 k-1번과 k번 사이 (p: 16분 자리. k가 끝이면 마지막 음의 끝). 한쪽은 음이어야 하고, 셋잇단 옆은 빼고
  function tuneBounds() {
    if (!tuneOn()) return [];
    tuneSync();
    const ev = tuneEdit.events;
    const out = [];
    let p = 0;
    for (let k = 1; k <= ev.length; k++) {
      const L = ev[k - 1];
      const R = ev[k] || null;
      p += L.len;
      if (L.tri || (R && R.tri) || (L.midi == null && (!R || R.midi == null))) continue;
      out.push({ k, p });
    }
    return out;
  }
  // 박스를 눌렀다: 그 음을 고른다 (음 수정). 같은 박스면 끝낸다
  function tuneSelect(at) {
    tuneSync();
    tuneSelAt = tuneSelAt === at ? null : at;
    const n = tuneSelAt != null ? tuneNotes().find((x) => x.bar * 16 + x.at === at) : null;
    if (tuneSelAt != null && !n) tuneSelAt = null;
    renderTimeline();
    renderTune();
    renderLegend();
    if (playing) renderBoard(viewK); else renderStep(tuneFocusSlot());
    if (n && !playing) backing.preview({ target: n.midi, targetVol: TUNE_VOL, dur: 0.5 }).catch(() => {});
  }
  // 경계를 q로 옮긴 차례 (끌기 전 차례에서 센다. 0이 된 쉼표는 없어진다)
  function tuneDragEvents(q) {
    const d = tuneDrag;
    const ev = d.base.map((x) => Object.assign({}, x));
    const delta = q - d.p0;
    ev[d.k - 1].len += delta;
    if (ev[d.k]) ev[d.k].len -= delta;
    return ev.filter((x) => x.len > 0);
  }
  // 포인터 아래의 16분 자리: 그 칸의 띠에서 센다 (칸 밖이면 null)
  function tunePosAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest ? el.closest('.tl-cell[data-i]') : null;
    if (!cell || cell.closest('.tl-ghost')) return null;
    const i = Number(cell.dataset.i);
    if (!(i >= 0 && i < song.length)) return null;
    const r = (cell.querySelector('.lk-strip') || cell).getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (x - r.left) / Math.max(1, r.width)));
    return slotStart16(i) + Math.round(f * song.view(i).beats * 4);
  }
  function tuneDragEnd() {
    const d = tuneDrag;
    if (!d) return;
    tuneDrag = null;
    if (d.moved) tuneDragJust = true; // 뒤따르는 누르기는 무시
    if (d.p === d.p0) { tuneEdit.events = d.base; tuneWrite({ record: false }); renderTimeline(); renderTune(); return; } // 제자리에 놓았다
    if (tuneSelAt === d.p0 && d.base[d.k] && d.base[d.k].midi != null) tuneSelAt = d.p; // 고른 음의 시작을 옮겼으면 따라간다
    song.setTune(d.before, { record: false }); // 되돌리기에는 끌기 전 멜로디 하나만 남게
    tuneChanged(viewK);
  }
  const tuneTotal = () => tuneEdit.events.reduce((a, e) => a + e.len, 0);
  const tuneCursorSlot = () => slotOf16(Math.min(tuneTotal(), song.barsTotal * 16 - 1)); // 다음 음이 들어갈 칸
  // 적는 차례 → 곡 (마디마다 글 · 그 마디에서 시작하는 음의 누른 자리)
  function tuneWrite({ record = true } = {}) {
    const n = song.barsTotal;
    const end = n * 16;
    const bars = LK.textOf(tuneEdit.events, n).split(' | ');
    const places = bars.map(() => []);
    const arr = (p) => (p ? [p.string, p.fret] : null);
    let pos = 0;
    tuneEdit.events.forEach((e) => {
      if (e.tri) { if (pos < end && (pos % 16) + e.len <= 16) e.tri.forEach((m, k) => { if (m != null) places[Math.floor(pos / 16)].push(arr(e.tp && e.tp[k])); }); } // 마디를 넘는 셋잇단은 글에 못 적는다 (textOf가 쉼표로)
      else if (e.midi != null && pos < end) places[Math.floor(pos / 16)].push(arr(e.place));
      pos += e.len;
    });
    song.setTune({ bars, places }, { record });
    tuneEdit.sig = tuneSig();
    if (record) keepSong();
  }
  function tuneChanged(view = null) {
    tuneEdit.arm = false;
    tuneWrite();
    lickNotesChanged();
    renderTimeline();
    renderTune();
    renderStep(playing ? viewK : view != null ? view : tuneFocusSlot());
    renderLegend();
  }
  const tuneFull = () => notice('멜로디가 곡 끝까지 찼어요. ⌫로 지우거나 글로 고쳐요.', 3000);
  function tuneAdd(cell) {
    tuneSync();
    const midi0 = FB.midiAt(cell.string, cell.fret);
    if (tuneSelAt != null) { // 음 수정: 고른 음을 누른 음으로 (길이 · 자리는 그대로)
      const x = tuneStarts().find((y) => y.at === tuneSelAt && y.e.midi != null && !y.e.tri);
      if (x) {
        x.e.midi = midi0;
        x.e.place = { string: cell.string, fret: cell.fret };
        tuneChanged();
        backing.preview({ target: midi0, targetVol: TUNE_VOL, dur: 0.5 }).catch(() => {});
        return;
      }
      tuneSelAt = null;
    }
    const room = song.barsTotal * 16 - tuneTotal();
    if (room <= 0) { tuneFull(); return; }
    const midi = FB.midiAt(cell.string, cell.fret);
    tuneEdit.events.push({ midi, len: Math.min(tuneDur, room), place: { string: cell.string, fret: cell.fret } });
    tuneChanged();
    backing.preview({ target: midi, targetVol: TUNE_VOL, dur: 0.5 }).catch(() => {});
  }
  function tuneAct(act) {
    if (!tuneOn()) return;
    tuneSync();
    const e = tuneEdit;
    if (['rest', 'longer', 'back', 'clear', 'text'].includes(act)) tuneSelAt = null; // 끝에서 하는 일: 음 수정은 끝낸다
    const room = song.barsTotal * 16 - tuneTotal();
    if (act === 'rest') { if (room <= 0) { tuneFull(); return; } e.events.push({ midi: null, len: Math.min(tuneDur, room) }); }
    else if (act === 'longer') {
      const last = e.events[e.events.length - 1];
      if (!last) return;
      if (last.tri) { notice('셋잇단 무리는 늘릴 수 없어요. 글로 고치거나 ⌫로 지워요.', 3000); return; }
      if (room <= 0) { tuneFull(); return; }
      last.len += Math.min(tuneDur, room);
    } else if (act === 'back') { if (!e.events.length) return; e.events.pop(); }
    else if (act === 'clear') { if (!e.events.length) return; if (!e.arm) { e.arm = true; renderTune(); return; } e.events = []; }
    else if (act === 'text') {
      const r = LK.parseNotes($('tuText').value);
      const n = song.barsTotal;
      const err = r.errors.length ? r.errors.slice(0, 2).join(' · ')
        : r.bars > n ? `${r.bars}마디예요. 이 곡은 ${n}마디예요.`
          : r.notes.some((x) => x.midi < LK.LO || x.midi > LK.HI) ? '지판 밖 음이 있어요 (E2~G5).' : '';
      $('tuErr').textContent = err;
      if (err) return;
      const old = new Map(tuneNotes().filter((x) => x.place).map((x) => [`${x.bar * 16 + x.at}:${x.midi}`, x.place])); // 그대로 둔 음은 누른 자리 그대로
      e.events = tuneEventsOf(r.notes.map((x) => Object.assign({}, x, { place: old.get(`${x.bar * 16 + x.at}:${x.midi}`) || null })));
    } else return;
    tuneChanged();
  }
  // [시작]을 누를 때 (멜로디를 찍는 중, 멈춰 있으면): 마지막 음이 든 줄(네 마디)의 처음부터. 방금 찍은 데를 들어 본다
  function tuneFrom() {
    const notes = tuneNotes();
    const bar = notes.length ? notes[notes.length - 1].bar : 0;
    return song.barSlots(Math.min(Math.floor(bar / 4) * 4, song.barsTotal - 1))[0];
  }
  // 멜로디를 찍는 동안 잼 파트너는 쉰다 (jamOn: 멜로디가 있으면 안 친다). 켜 둔 단추는 회색으로 (지금 못 쓰는 칩은 숨기지 않고 회색으로)
  const JAM_TITLE = $('jamTog').title;
  function syncJamRest() {
    const rest = S.jam && (tuneOn() || isLine());
    $('jamTog').classList.toggle('is-rest', rest);
    $('jamTog').title = rest ? `${JAM_TITLE} (멜로디 편집 · 코드진행 편집을 열어 둔 동안은 쉬어요)` : JAM_TITLE;
    $('jdRec').classList.toggle('paused', rest);
    syncJamRecDot(); // 쉬는 동안은 잼 파트너의 빨간 점도 끈다 // 잼 파트너가 쉬는 동안은 기록 칸도 꺼진 모양 (12-13, 사용자: "잼 파트너가 일시정지 상태일때도 꺼짐상태로 보이게")
    $('jamTog').textContent = rest ? '잼 파트너 ⏸' : '잼 파트너'; // 쉬는 느낌 (12-12 밤, 사용자: "기록 재생모드에서 잼파트너가 off 또는 일시정지되는 느낌을 주고")
  }
  function renderTune() {
    const on = tuneOn();
    syncMel(); // 멜로디 패널은 멜로디 찍기를 따라 오르내린다
    syncJamRest();
    const has = !!song && !isEmpty();
    const b = $('tuEdit');
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '멜로디 편집 ✓ (지판을 눌러요)' : '멜로디 편집';
    b.disabled = !has;
    $('tuTools').hidden = !on;
    $('tuMore').hidden = !on;
    $('board').classList.toggle('tune-edit', on);
    const notes = has ? tuneNotes() : [];
    if (!on) { $('tuNow').textContent = !has ? '곡이 비어 있어요' : notes.length ? `이 곡의 멜로디: 음 ${notes.length}개` : ''; return; }
    tuneSync();
    const tot = tuneTotal();
    const end = song.barsTotal * 16;
    const sn = tuneSelAt != null ? tuneNotes().find((x) => x.bar * 16 + x.at === tuneSelAt) : null;
    if (sn) { // 음 수정
      const v = song.view(slotOf16(tuneSelAt));
      const t = LN.toneOf(v.chord, mod(sn.midi, 12), v.key);
      $('tuNow').innerHTML = `<b>음 수정</b> · ${esc(posLabel(tuneSelAt))} ${esc(t.name)} (${esc(v.chord.symbol)}의 ${esc(t.degree)}) · 지판을 누르면 이 음이 바뀌어요. 박스를 다시 누르면(Esc) 끝나요`;
    } else {
      $('tuNow').innerHTML = tot >= end ? `음 ${notes.length}개 · <b>곡 끝까지 찼어요</b>`
        : `음 ${notes.length}개 · 다음 자리 <b>${posLabel(tot)}</b> (${esc(song.view(slotOf16(tot)).chord.symbol)}) · 박스를 누르면 음 수정, 박스 사이를 끌면 박자 길이`;
    }
    $('tuLens').querySelectorAll('[data-tu-len]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.tuLen) === tuneDur)));
    $('tuClear').textContent = tuneEdit.arm ? '한 번 더 누르면 다 지워요' : '모두 지우기';
    $('tuClear').classList.toggle('is-warn', tuneEdit.arm);
    if (document.activeElement !== $('tuText')) $('tuText').value = LK.textOf(tuneEdit.events, song.barsTotal).split(' | ').join(' |\n');
  }
  $('tuEdit').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    tuneSelAt = null;
    if (tuneEdit) tuneEdit = null;
    else {
      if (!song || isEmpty()) return;
      tuneEdit = { events: tuneEventsOf(tuneNotes()), arm: false, sig: tuneSig() };
      if (labEdit) { labEdit = false; renderBoxLab(); } // 박스 만들기도 지판을 누르는 일이라 같이 켜 두지 않는다
      $('tuErr').textContent = '';
    }
    lickNotesChanged();
    renderTimeline();
    renderTune();
    renderLegend();
    renderStep(tuneOn() && !playing ? tuneCursorSlot() : viewK);
  });
  $('tuLens').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tu-len]');
    if (!b) return;
    if (e.detail) b.blur();
    tuneDur = Number(b.dataset.tuLen);
    renderTune();
  });
  $('tuneEd').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tu]');
    if (!b) return;
    if (e.detail) b.blur();
    tuneAct(b.dataset.tu);
  });
  /* 마디 안 박 게이지 (12-09 밤, 사용자: "시작 옆에 박자 세 주는 거 있는데 거기까지 눈이 안 가 … 게이지가 차든지 마디에서 진행되는 게 보여야 해"):
   *  지금 치는 마디의 아래 변이 박마다 차오른다 (한 박 동안 부드럽게). 카운트인은 시작할 마디에 청록으로,
   *  거꾸로 간다: 가득 찬 데서 박마다 줄어 시작 지점(마디의 왼쪽 끝)에 닿으면 곡이 시작한다 (12-10, 사용자: "파란색 바가 거꾸로 시작 지점으로 가는 모습이 좋겠다") */
  let barProgAt = null;
  let rowShown = -1; // 두 줄 보기에서 지금 보이는 줄
  let pageTimer = 0;
  function barProgress(bar, beat, count = false, again = false) {
    const tl = $('timeline');
    let g = tl.querySelector('.tl-prog');
    const el = bar == null ? null : tl.querySelector(`.tl-bar[data-bar="${bar}"]`);
    if (!el) { if (g) g.remove(); barProgAt = null; return; }
    barProgAt = { bar, beat, count };
    if (!g || g.parentNode !== el) { if (g) g.remove(); g = document.createElement('i'); g.className = 'tl-prog'; g.setAttribute('aria-hidden', 'true'); g.appendChild(document.createElement('i')); el.appendChild(g); }
    g.classList.toggle('count', !!count);
    const fill = g.firstChild;
    const spb = sched ? sched.spb : 0.5;
    /* 바탕은 폭을 바꾸지 않고 밀어서(transform) 움직인다 (12-10. 폭을 바꾸면 매 프레임 다시 배치하고 다시 그려서 재생 중 CPU의 3분의 2를 먹었다).
     * 차오른 만큼 f(0~1) → 안쪽 바탕을 (f - 1)만큼 왼쪽으로. 0이면 예전처럼 금색 선(2px)만 왼쪽 끝에 남긴다 */
    const at = (b) => { const f = (count ? 4 - b : b) / 4; return f <= 0 ? 'translateX(calc(2px - 100%))' : `translateX(${(f - 1) * 100}%)`; }; // 카운트인은 거꾸로 (4박 → 0)
    fill.style.transition = 'none';
    fill.style.transform = at(again ? beat + 1 : beat);
    if (again) return;
    void fill.offsetWidth; // 여기서부터 한 박 동안 다음 눈금까지
    fill.style.transition = `transform ${Math.max(0.05, spb * 0.96)}s linear`;
    fill.style.transform = at(beat + 1);
  }
  $('scoreSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    S.scoreRows = S.scoreRows === 'one' ? 'all' : 'one'; // 어느 쪽을 눌러도 서로 바뀐다 (사용자: "on off 토글처럼")
    save();
    renderTimeline();
  });
  $('chordSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    S.chordView = S.chordView === 'chord' ? 'degree' : 'chord'; // 악보 보기처럼 어느 쪽을 눌러도 서로 바뀐다
    save();
    renderTimeline();
  });
  // 진행 줄은 따로 스크롤된다: 지금(고른) 칸이 보이게 진행 줄만 움직인다 (페이지는 그대로)
  function keepCellInView(i) {
    const box = $('timeline');
    if (box.scrollHeight <= box.clientHeight + 2) return;
    const el = box.querySelector(`.tl-cell[data-i="${i}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top + 4) box.scrollTop += r.top - b.top - 28;
    else if (r.bottom > b.bottom - 4) box.scrollTop += r.bottom - b.bottom + 8;
  }
  /* 고치기 판에서 밑줄(습관 덩어리)에 올리면 그 덩어리 전체가 블럭으로 밝아진다 (칸을 넘어도 같이 · 마디 앞 꾸밈이면 뒤 습관까지: 누르면 고를 것 그대로) (12-13, 사용자: "hover기능도 넣을까") */
  let hovN = null;
  function setHover(n) {
    hovN = n; // 같은 것이어도 다시 (악보를 다시 그리면 표시가 지워져서)
    const tl = $('timeline');
    tl.querySelectorAll('.wd-line.hov').forEach((el) => el.classList.remove('hov'));
    if (n == null || !shapeOpen) return;
    const ns = [n];
    const q0 = shapeGroup(n);
    if (q0 && /^pk_/.test(q0.id)) { const all = shapeGroupsAll(); const i = all.findIndex((x) => x.n === n); const nx = all[i + 1]; if (nx && rec.notes[nx.g[0]].tick - rec.notes[q0.g[q0.g.length - 1]].tick <= 48) ns.push(nx.n); }
    ns.forEach((m) => tl.querySelectorAll(`.wd-line[data-wdn="${m}"]`).forEach((el) => el.classList.add('hov')));
  }
  /* 판이 열려 있으면 칸(마디) 높이 전체가 밑줄을 잡는 자리 (12-13, 사용자: "음높이까지가 아니고 마디높이까지 아예 싹다써줘"): 누른 가로 자리에 걸친 그 칸의 밑줄 */
  function wdAtX(e) {
    const cell = e.target.closest('.tl-cell');
    if (!cell || cell.closest('.tl-ghost')) return null;
    let best = null;
    let bw = Infinity;
    cell.querySelectorAll('.wd-line[data-wdn]').forEach((el) => { const r = el.getBoundingClientRect(); if (e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && r.width < bw) { bw = r.width; best = el; } });
    return best;
  }
  $('timeline').addEventListener('mousemove', (e) => {
    if (!shapeOpen) { if (hovN != null) setHover(null); return; }
    const el = e.target.closest('.wd-line[data-wdn]') || wdAtX(e);
    const n = el && !el.closest('.tl-ghost') ? Number(el.dataset.wdn) : null;
    if (n !== hovN || (n != null && !el.classList.contains('hov'))) setHover(n);
  });
  $('timeline').addEventListener('mouseleave', () => setHover(null));
  $('timeline').addEventListener('click', (e) => {
    if (tuneDragJust) { tuneDragJust = false; return; } // 방금 박자 경계를 끌었다
    // 기록 곡을 보는 동안은 띠를 눌러도 그 칸 고르기 (12-12 밤, 사용자: "마디 클릭하면 거기서부터 재생되면 좋겠는데 … 자꾸 다른데서 재생돼": 칸의 아래 절반이 띠라 음 수정으로 먹혔다)
    if (shapeOpen && !e.target.closest('.wd-line[data-wdn]')) { const el = wdAtX(e); if (el) { shapeSelect(Number(el.dataset.wdn), { add: e.shiftKey }); return; } } // 칸 높이 전체로 잡기
    if (e.target.closest('.wd-line[data-wdn]') && !e.target.closest('.tl-ghost') && shapeOpen) { if (!shapeOpen) setShapeOpen(true); shapeSelect(Number(e.target.closest('.wd-line').dataset.wdn), { add: e.shiftKey }); return; } // 밑줄(습관)을 누르면 손 모양 고치기를 열고 그 습관을 고른다. Shift면 이웃 습관을 이어 붙여 문장으로. 판이 닫혀 있고 바로가기가 꺼져 있으면 밑줄도 그냥 칸 누르기 (12-13, 사용자: "손모양 고치기 바로가기가 꺼져있으면 정밀로 눌러도 고치기가 안뜨게 해줘")
    if (shapeOpen && e.target.closest('.lk-n[data-ln]') && !e.target.closest('.tl-ghost')) { // 판이 열려 있을 때 습관 없는 음(밑줄 없는 음)을 누르면 그 낱음만
      const lk = takeFit();
      const n = lk && lk.notes[Number(e.target.closest('.lk-n').dataset.ln)];
      if (n && !n.wd) { shapeSelect(-(n.g + 1)); return; }
    }
    if (tuneOn() && !recViewing() && e.target.closest('.lk-strip') && !e.target.closest('.tl-ghost')) { // 멜로디의 띠: 박스는 음 수정, 손잡이 · 빈 칸은 아무 일 없음
      const blk = e.target.closest('.lk-n[data-at]');
      if (blk) tuneSelect(Number(blk.dataset.at));
      return;
    }
    const cell = e.target.closest('.tl-cell');
    if (!cell || cell.dataset.i == null) return; // 다음 테이크 미리 보기 줄의 칸은 번호가 없다 (눌러도 아무 일 없음)
    const i = Number(cell.dataset.i);
    if (e.shiftKey && i < song.length) { // Shift: 마디 범위 고르기 (시작 마디는 고른 칸의 마디). 프리에서도 (12-13): 고르면 그 구간만 반복
      const anchor = range ? range.a : isLine() ? song.posOf(Math.min(sel, song.length - 1)).bar : slotAt(mod(viewK, cycleLen())).bar;
      setRange({ a: anchor, b: song.posOf(i).bar });
      return;
    }
    if (playing) { if (i < cycleLen()) seek(i); return; } // 재생 중에는 그 칸으로 건너뛰기
    if (!isLine() && shapeOpen && i < cycleLen()) { // 손 모양 고치기가 켜져 있으면 (예전 바로가기): 습관이 있는 칸이면 그 습관으로, 없으면 끈다
      const wn = shapeInCell(i);
      if (wn != null) { if (range) setRange(null, { quiet: true }); viewK = i; if (!shapeOpen) setShapeOpen(true); shapeSelect(wn, { move: false }); previewChord(slotAt(i)); return; }
      if (shapeOpen) setShapeOpen(false);
    }
    if (isLine()) { if (range) setRange(null, { quiet: true }); select(i); } else { if (range) setRange(null, { quiet: true }); renderStep(i); } // 그냥 누르면 구간이 풀린다
    if (i < cycleLen()) previewChord(slotAt(i));
  });
  // 멜로디의 박자 경계 끌기 (위 tuneDrag). 포인터는 악보 줄 전체가 잡는다: 끄는 동안 띠를 다시 그려도 끊기지 않게
  $('timeline').addEventListener('pointerdown', (e) => {
    tuneDragJust = false;
    if (!tuneOn() || e.button > 0) return;
    const h = e.target.closest && e.target.closest('.lk-h');
    if (!h || h.closest('.tl-ghost')) return;
    tuneSync();
    const k = Number(h.dataset.k);
    const base = tuneEdit.events.map((x) => Object.assign({}, x));
    if (!base[k - 1]) return;
    let p0 = 0;
    for (let j = 0; j < k; j++) p0 += base[j].len;
    const L = base[k - 1];
    const R = base[k] || null;
    tuneDrag = {
      k, base, p0, p: p0, moved: false, before: song.tune ? JSON.parse(JSON.stringify(song.tune)) : null,
      lo: p0 - L.len + (L.midi != null ? 1 : 0),                                // 왼쪽 음은 16분 하나까지 (쉼표는 없어질 때까지)
      hi: R ? p0 + R.len - (R.midi != null ? 1 : 0) : song.barsTotal * 16,      // 오른쪽 음도. 마지막 음이면 곡 끝까지
    };
    try { $('timeline').setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 끌 수는 있다 */ }
    h.classList.add('drag');
    e.preventDefault();
    e.stopPropagation();
  });
  $('timeline').addEventListener('pointermove', (e) => {
    if (!tuneDrag) return;
    const p = tunePosAt(e.clientX, e.clientY);
    if (p == null) return;
    const q = Math.max(tuneDrag.lo, Math.min(tuneDrag.hi, p));
    if (q === tuneDrag.p) return;
    tuneDrag.p = q;
    tuneDrag.moved = true;
    tuneEdit.events = tuneDragEvents(q);
    tuneWrite({ record: false }); // 미리 보기 (되돌리기 · 저장은 놓을 때)
    renderTimeline();
    renderTune();
  });
  $('timeline').addEventListener('pointerup', tuneDragEnd);
  $('timeline').addEventListener('pointercancel', tuneDragEnd);
  // 코드 칸을 누르면 그 코드를 들려준다. 타겟 라인에서 목표음을 정한 칸이고 '목표음 소리'가 켜져 있으면 목표음도 같이
  // (목표음을 직접 고를 때의 previewTarget은 이 설정과 상관없이 늘 목표음을 낸다)
  // withTarget: 목표음을 고르는 동작(코드 후보 고르기)이면 '목표음 소리'가 꺼져 있어도 목표음을 같이
  function previewChord(s, { withTarget = false } = {}) {
    if (!s || !s.chord) return;
    const target = isLine() && (S.targetSound || withTarget) && s.target ? heard(s.target.midi) : null;
    backing.preview(Object.assign(previewVols(), { chord: AU.padVoicing(s.chord), bass: AU.bassNotes(s.chord).root, target })).catch(() => {});
  }

  // ---------- 화면 한 칸 ----------
  function renderStep(k) {
    if (isEmpty()) { renderEmpty(); return; }
    if (isLine() && k >= song.length && !playing) k = song.length - 1; // 끝 자리를 고르면 마지막 칸을 보여 준다
    viewK = k;
    renderBoard(k);
    markTimeline();
    const s = slotAt(k);
    $('posText').innerHTML = `${s.bar + 1}/${barsPerCycle()}마디${playing ? `<span class="pos-cyc"> · ${s.cycle + 1}바퀴째</span>` : ''}`;
    if (!playing) {
      const t = targetTone(s);
      $('srNow').textContent = `${s.chord.symbol}, ${t ? `목표음 ${t.name} ${t.degree}, ${FB.placeLabel(s.target.string, s.target.fret)}` : `타겟 ${LN.guideTones(s.chord).map((g) => `${g.name} ${g.degree}`).join(', ')}`}`;
    }
  }
  // 빈 곡: 지판은 비우고 위에 안내만
  function renderEmpty() {
    viewK = 0;
    board.render(isLine() && pendingNotes.length ? pendingItem({ dots: [], rings: [], links: [], stepKey: 'empty' }) : { dots: [], rings: [], links: [], stepKey: 'empty' });
    board.setSoon(false);
    $('board').classList.toggle('editable', isLine());
    $('posText').textContent = '';
    markTimeline();
    syncBoxText();
  }
  function renderAll() {
    document.body.classList.toggle('is-line', isLine());
    document.body.classList.toggle('is-free', !isLine());
    document.querySelectorAll('input[name="mode"]').forEach((r) => { r.checked = r.value === S.mode; });
    renderProgBits();
    renderTimeline();
    renderLineTools();
    renderViewTools();
    renderLegend();
    renderHowto();
    renderBoxLab();
    renderTune();
    renderRepeat();
    renderStudySeg(); // 공부 칸: 휴지통에서 꺼내면 보인다
    renderTones(); // 기타 줄 소리: 휴지통에 있으면 합성 소리 · 칸 숨김 (12-16)
    renderPanel();
    renderStep(isLine() && !playing ? sel : viewK);
  }
  /* 범례 (12-13, 사용자: "이거 행이 있다없다해서그런지 끔이랑 아닐때랑 막 버튼이 왔다갔다해"): 항목을 빼지 않고 늘 같은 차례로 두고, 지금 안 나오는 것만 흐리게.
   *  그래서 보기를 바꿔도 범례 줄 길이 · 줄 수가 그대로라 아래 단추가 오르내리지 않는다 (못 쓰는 칩은 숨기지 않고 회색으로) */
  function renderLegend() {
    const items = [];
    if (isLine()) items.push(['pearl', S.pearlAll ? '고른 목표음 (같은 음 전부)' : '고른 목표음'], ['next', '다음 목표음'], ['from', '앞 목표음']);
    const mel = melodyShow(true);
    if (!isLine()) items.push(['lick', '멜로디 · 기록', !mel], ['lick-next', '다음 음', !mel]); // 글은 늘 같게 (길이가 바뀌면 줄이 바뀐다)
    const view = viewNow();
    const off = view === 'off';
    items.push(['target', `${!targetIsGuide() ? `타겟 ${targetName()}` : allTonesOn() ? '타겟 1·3·5·7' : '타겟 3·7도'}${isLine() ? ' (빈 칸)' : ''}`, off]);
    items.push(['chord', '코드톤', off || view === 'guide']);
    items.push(['tension', '텐션', !(view === 'scale' || view === 'penta')], ['scale', '지나가는 음', !(view === 'scale' || view === 'penta')]);
    items.push(['ring', '다음 코드 타겟', off || !S.showNext]);
    const bx = boxNow();
    if (bx) items.push(['box', `모양 상자: ${esc(boxSummary(bx))}`]);
    $('legend').innerHTML = items.map(([c, t, dim]) => `<li class="lg-${c}${dim ? ' lg-off' : ''}">${t}</li>`).join('');
  }
  function renderViewTools() {
    $('viewSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === viewNow())));
    $('labelSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.label === S.labelMode)));
    $('endTonic').setAttribute('aria-pressed', String(S.endTonic));
    $('endTonic').hidden = inTrash('end-tonic'); // 휴지통 (12-16 밤, 사용자: "끝은 1도음도 삭제해야지")
    $('tgtSeg').hidden = inTrash('target-degrees'); // 도수마다 칩은 휴지통 (12-13)
    $('tgtSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(S.targetMode === 'custom' && S.targetSet.includes(b.dataset.tgt))));
    $('tgtMode').querySelectorAll('[data-tmode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tmode === S.targetMode)));
    { const ab = $('tgtMode').querySelector('[data-tmode="auto"]'); if (ab) ab.hidden = inTrash('target-auto'); } // 타겟음 [자동]은 휴지통 (12-16 밤)
    $('pearlSeg').hidden = !isLine(); // 고른 목표음은 작곡에만 있다
    $('pearlSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pearl === 'all') === S.pearlAll)));
    renderBoxTools();
    $('boardScroll').hidden = false; $('legend').hidden = false; // [끔]이어도 지판은 보인다 (12-13, 사용자: "지판에 보일음 끔 하면 지판도 없애는거 했었는데 그냥 지판 보여주자". 12-09 밤엔 "끔이면 지판도 꺼 버려"였다)
    // [보기 ▾] 접힌 줄에 지금 고른 것 (점 글자 · 상자 · 진주)
    const lab = { degree: '코드 도수', key: '키 도수', note: '음이름' }[S.labelMode] || '';
    const box = inTrash('shape-box') ? '' : S.boxShape === 'off' ? '상자 끔' : `상자 ${{ 1: '1번', 2: '2번', 12: '1+2', 21: '2+1' }[S.boxShape] || S.boxShape}`; // 모양 상자: 휴지통 (trash.js)
    $('viewMoreSum').textContent = [lab, box, isLine() && S.pearlAll ? '같은 음 전부' : ''].filter(Boolean).join(' · ');
    if (!$('viewMore').open) $('viewMore').open = true; // 설정 창으로 옮겼다 (12-09 밤): 늘 펼쳐 둔다
  }
  $('viewMore').addEventListener('toggle', () => { if (S.viewMore !== $('viewMore').open) { S.viewMore = $('viewMore').open; save(); } });
  $('viewMore').querySelector('summary').addEventListener('click', (e) => { if (e.detail) { const sm = e.currentTarget; setTimeout(() => sm.blur(), 0); } }); // 마우스로 펼쳤으면 Space는 그대로 시작·정지
  function renderHowto() {
    $('howto').textContent = isLine()
      ? '칸을 고르고 지판을 누르면 그 칸의 목표음, 근음·종류 단추를 누르면 그 칸의 코드가 돼요. 끝의 ＋ 자리에서 근음을 누르면 코드가 붙어요. 진행 줄을 Shift+클릭하면 마디 범위를 골라 복사·끼워넣기·덮어쓰기·지우기·조옮김, 그 구간만 반복해요. ← → 칸 옮기기 · Shift+← → 범위 · Delete 목표음 비우기 · Ctrl+C/V 복사·끼워넣기(Ctrl+Shift+V 덮어쓰기) · Ctrl+Z 되돌리기 · Esc 범위 풀기 · Space 시작/정지'
      : ''; // 프리 모드의 도움 글은 지웠다 (12-09 밤, 사용자: "이 글씨 지워 줘")
    $('howto').hidden = !$('howto').textContent;
  }
  // 지판 표시 단추 (지판 바로 아래)
  function setView(k, v) {
    if (S[k] === v) return;
    S[k] = v;
    save();
    renderViewTools();
    renderLegend();
    renderTimeline();
    renderLineTools();
    renderStep(viewK);
  }
  $('viewSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView(viewKey(), b.dataset.view); });
  // 모양 상자 켜고 끄기와 1도 줄 (지판 바로 아래). 계열·옥타브는 설정에서. 키보드: B 모양 바꾸기, 3~6 1도 줄
  function renderBoxTools() {
    $('boxSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.box === S.boxShape)));
    const gone = inTrash('shape-box'); // 휴지통에 있으면 단추 · 설정 칸을 다 숨긴다 (늘 꺼져 있다)
    const on = S.boxShape !== 'off' && !gone;
    $('boxSeg').hidden = gone;
    $('boxSet').hidden = gone;
    $('boxStrSeg').hidden = !on;
    $('boxToneSeg').hidden = !on;
    $('boxToneSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tones === S.boxTones)));
    if (!on) return;
    const bx = boxNow();
    const ok = SH.stringsFor(S.boxShape, SH.familyOf(song ? keyNow() : null, S.boxFamily));
    const now = bx ? bx.string : S.boxString;
    $('boxStrSeg').querySelectorAll('button').forEach((b) => {
      const n = Number(b.dataset.str);
      b.disabled = !ok.includes(n);
      b.setAttribute('aria-pressed', String(n === now));
    });
  }
  function setBox(key, v, { tell = false } = {}) {
    if (S[key] === v) return;
    S[key] = v;
    save();
    syncForm();
    renderViewTools();
    renderStep(viewK);
    if (!tell) return;
    const bx = boxNow();
    const msg = S.boxShape === 'off' ? '모양 상자를 껐어요.' : bx ? `모양 상자: ${boxSummary(bx)}` : '모양 상자: 빈 곡이라 아직 없어요.';
    if (isLine()) ltStatus(msg); else notice(msg, 3000);
  }
  const BOX_CYCLE = ['off', '1', '2', '12', '21'];
  $('boxSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setBox('boxShape', b.dataset.box); });
  $('boxStrSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) setBox('boxString', Number(b.dataset.str)); });
  $('boxToneSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setBox('boxTones', b.dataset.tones); });
  // 지판 위 큰 코드·목표음 칸 끄기: 지판과 진행 줄만 보고 칠 때. 카운트인·안내 글은 그대로 보인다
  $('labelSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView('labelMode', b.dataset.label); });
  // 작곡: 고른 목표음 진주 하나 / 같은 음 전부
  $('pearlSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setView('pearlAll', b.dataset.pearl === 'all');
    $('pearlAll').checked = S.pearlAll; // 설정 창의 같은 칸도 맞춘다
  });

  // ---------- 진행 고르기·키 ----------
  const songName = () => song.name || '이름 없는 곡';
  function renderProgBits() {
    const name = songName();
    const bars = song.barsTotal;
    const key = keyNow();
    $('progName').textContent = name;
    $('progMeta').textContent = `${bars}마디`;
    $('progBtn').setAttribute('aria-label', `곡: ${name}, ${bars}마디. 눌러서 진행을 가져오거나 내 곡 불러오기`);
    $('progBtn').title = '진행을 가져와서 곡 시작 · 내 곡 불러오기';
    const minor = key.mode === 'minor';
    $('key').innerHTML = (minor ? TH.MINOR_KEY_NAMES : TH.MAJOR_KEY_NAMES)
      .map((nm, pc) => `<option value="${pc}">${TH.pretty(nm)}${minor ? 'm' : ''}</option>`).join('');
    $('key').value = String(key.pc);
    $('key').setAttribute('aria-label', `키 (${keyLabel(key)}). 바꾸면 조옮김`);
    $('keyMode').textContent = minor ? '마이너' : '메이저';
  }

  // 진행을 가져와 곡을 새로 시작 (되돌리기로 돌아갈 수 있다). 프리·작곡 같이
  function startSongFrom(p) {
    const had = song.length > 0;
    const r = song.loadProgression({ text: p.text, key: normKey(p.key), name: p.name });
    if (r.errors) { notice(`‘${p.name}’을(를) 읽지 못했어요. ${r.errors.slice(0, 2).join(' ')}`, 0); return false; }
    song.saved = false; // 새 곡: 처음 저장할 때 이름을 묻는다
    song.std = p.source === 'preset' && PR.isStd(PR.byId(p.id)) ? p.id : null; // 스탠더드면 그 id (테마는 곡에 안 넣고 이 컴퓨터의 data/private/themes.js에서, 12-15 밤)
    const g = p.source === 'preset' ? presetGroove(p.id) : null;
    if (g) applyGroove(g);
    song.groove = grooveNow();
    if (p.source === 'custom') { S.customProg = { source: 'custom', id: null, name: p.name, text: p.text, key: normKey(p.key) }; save(); }
    setRange(null, { quiet: true, restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true });
    const msg = `‘${p.name}’ · ${keyLabel(song.key)}로 곡을 시작했어요${g ? ` (${grooveText()})` : ''}.${had ? ' 되돌리기로 앞 곡으로 돌아갈 수 있어요(템포·드럼은 그대로).' : ''}`;
    if (isLine()) ltStatus(msg); // 프리에서는 알리지 않는다: 곡 이름 · 키 · 템포가 위쪽 막대에 보인다 (12-10 오후)
    return true;
  }
  // 곡 고르기 창: 진행을 가져와 곡 시작, 또는 내 곡 불러오기 (프리·작곡 같이)
  // 키보드로 열었으면 닫을 때 연 단추로 초점을 돌려준다 (마우스면 Space가 시작·정지로 가게 그대로)
  // 지금 곡이 어디서 왔나 (고르기 창을 그 칸에서 연다): 내 곡에 저장한 곡이면 그 곡, 아니면 이름이 같은 내장 진행
  // (장·단조까지 같아야: '2도씩 올라가기'는 메이저·마이너 둘 다 있다) → 내 진행 → 마지막으로 편집한 진행. 못 찾으면 null
  function pickSelNow() {
    if (!song || !song.name) return null;
    const name = song.name;
    if (song.saved) { const e = SONGS.list().find((x) => x.name === name); if (e) return `song:${e.id}`; }
    const p = PR.LIST.find((x) => x.name === name && x.key.mode === song.key.mode);
    if (p) return `preset:${p.id}`;
    const m = LIB.list().find((x) => x.name === name);
    if (m) return `saved:${m.id}`;
    if (S.customProg && S.customProg.name === name) return 'custom';
    return null;
  }
  function openPicker(e) {
    const opener = e && e.currentTarget;
    const keyboard = byKeyboard(e);
    if (opener && !keyboard) opener.blur();
    $('pkEdit').hidden = inTrash('pick-edit'); // [편집해서 쓰기…]는 휴지통에 (12-13: 작곡과 겹친다)
    PK.open({
      current: null,
      at: pickSelNow(),
      tonic: keyNow().pc,
      customProg: S.customProg,
      songMode: true,
      onDeleteSong: (x) => { if (song.saved && song.name === x.name) { song.saved = false; keepSong(); } },
      onUse: (p) => {
        if (p.source === 'song') { const x = SONGS.get(p.id); if (x) loadSongEntry(x); }
        else startSongFrom(p);
      },
      onEdit: (p) => openEditor(p, { start: true }),
      onRoll: () => renderRoll(), // 돌리기 탭 (12-13)
      onNew: () => newEmptySong(),
      onRollGo: () => rollSong(), // 아래 [돌리기]: 곡을 지어 열고 창은 닫힌다
      reco: { at: S.recoAt, themeOn: !!S.jamTheme }, // 추천곡 탭 (12-15 밤): 잼 파트너가 권하는 스탠더드
      onRecoAt: (i) => { S.recoAt = i; save(); }, // [다른 곡]
      onReco: (p) => recoGo(p), // [좋아]: 그 곡으로 연주자 모드 시작
      onClose: () => { if (keyboard && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true }); },
    });
  }
  $('progBtn').addEventListener('click', (e) => openPicker(e));
  $('stName').addEventListener('click', (e) => openPicker(e)); // 악보 위 곡 제목도 곡 고르기 창을 연다 (위쪽 단추를 이것으로 바꿀 생각, 12-13)
  // 키: 곡 전체(코드·목표음)를 가까운 쪽으로 옮긴다
  function transposeTo(pc) {
    let semis = mod(pc - song.key.pc, 12);
    if (semis > 6) semis -= 12;
    if (!song.transpose(semis)) return false;
    afterSongEdit();
    const sh = song.lastShift != null ? song.lastShift : semis;
    const msg = `곡을 ${keyLabel(song.key)}로 옮겼어요 (코드·목표음 ${sh > 0 ? '+' : ''}${sh}반음).`;
    if (isLine()) ltStatus(msg); // 프리에서는 알리지 않는다: 키 · 코드가 바뀐 것이 보인다
    return true;
  }
  $('key').addEventListener('change', () => transposeTo(Number($('key').value)));
  /* 키 상자의 열두 키 (12-13): 누르면 오른쪽으로 쭉 펼쳐져 위에 겹쳐 뜬다 (다른 것을 밀지 않는다). 고르면 곡을 그 키로 옮기고(가까운 쪽) 접힌다. 메이저 · 마이너는 그대로 */
  // 키 이름 글자: 변화표는 코드 글자처럼 기호 글꼴로 (보기 글꼴의 ♭이 b처럼 보여서)
  function keyRootHTML(pc, md) { const sp = TH.keyTonic(pc, md); return `${sp.letter}${sp.acc ? `<span class="acc">${sp.acc > 0 ? '♯' : '♭'}</span>` : ''}`; }
  function keyListOpen(open) {
    const list = $('kbList');
    const box = $('stKeyBox');
    if (open && (!song || isEmpty())) return;
    box.setAttribute('aria-expanded', String(open));
    if (!open) { list.classList.remove('open'); list.hidden = true; return; }
    const md = song.key.mode;
    list.innerHTML = Array.from({ length: 12 }, (_, i) => mod(song.key.pc + i, 12)).map((pc) => `<button type="button" class="kb-item${pc === song.key.pc ? ' on' : ''}" data-pc="${pc}"><span class="kb-root">${keyRootHTML(pc, md)}</span><span class="kb-mode">${md === 'minor' ? 'minor' : 'major'}</span></button>`).join('');
    list.hidden = false;
    void list.offsetWidth;
    list.classList.add('open');
  }
  $('stKeyBox').addEventListener('click', (e) => { e.stopPropagation(); if (e.detail) e.currentTarget.blur(); keyListOpen($('kbList').hidden); });
  $('kbList').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-pc]');
    if (!b) return;
    keyListOpen(false);
    const pc = Number(b.dataset.pc);
    if (pc !== song.key.pc) transposeTo(pc);
  });
  document.addEventListener('click', () => { if (!$('kbList').hidden) keyListOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('kbList').hidden) { e.stopPropagation(); keyListOpen(false); } }, true);
  /* 메이저 · 마이너 토글 (12-09 밤, 사용자: "마이너 키 저장 시스템이 없어!!!" → "토글 고!"): 누르면 같은 음을 쓰는 키로 (C 메이저 ↔ A 마이너).
   *  코드와 목표음은 그대로 두고 키 이름표만 바꾼다. 자동으로 알아맞히지 않는다: 플라이 미 투 더 문(Am7로 시작해 C로 끝남)처럼 진행만으로는 갈리는 곡이 많다 */
  $('keyMode').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    const k = song.key;
    const to = k.mode === 'minor' ? { pc: mod(k.pc + 3, 12), mode: 'major' } : { pc: mod(k.pc - 3, 12), mode: 'minor' };
    if (!song.setKey(to)) return;
    afterSongEdit();
    const msg = `키를 ${keyLabel(song.key)}로 봐요. 코드는 그대로예요.`;
    if (isLine()) ltStatus(msg); // 프리에서는 알리지 않는다: [메이저 · 마이너]와 키 칸이 바뀐다
  });

  // 편집 창: 고르기 창의 '편집해서 쓰기' — 적용한 진행으로 곡을 새로 시작
  function openEditor(p, { start = false } = {}) {
    PE.open({ name: p.name, text: p.text, key: p.key, origin: { type: p.source, id: p.id } }, {
      onApply: (res) => {
        const q = res.origin.type === 'preset'
          ? presetProg(res.origin.id, res.key.pc)
          : { source: res.origin.type, id: res.origin.id || null, name: res.name, text: res.text, key: res.key };
        if (start) return startSongFrom(q);
        const r = song.setText(q.text);
        if (r.errors) { notice(r.errors.slice(0, 2).join(' '), 0); return false; }
        song.key = normKey(q.key);
        if (q.name && q.name !== songName()) { song.name = q.name; song.saved = false; }
        afterSongEdit({ structural: true });
        return true;
      },
    });
  }

  // ---------- 방식 ----------
  // 프리와 작곡은 같은 곡을 쓴다 (학습 모드는 12-11에 지웠다: 학습 곡을 따로 두던 swapSong도 같이)
  function setMode(m) {
    if (!['free', 'line'].includes(m) || m === S.mode) return;
    const was = playing;
    const at = isLine() ? Math.min(sel, Math.max(0, song.length - 1)) : mod(viewK, Math.max(1, song.length));
    if (playing) stop();
    S.mode = m;
    save();
    if (m === 'line') { sel = Math.min(at, song.length); song.selectIndex(sel); if (song.groove) applyGroove(song.groove); }
    viewK = at; // 구간은 모드를 바꿔도 그대로 (프리에서도 구간 반복, 12-13)
    timeline = makeTimeline();
    renderAll();
    syncMind(); // 잼 줄(손 자리 칩) · 생각 줄 · 고정한 손 자리 띠는 프리에서만 (12-12). syncMind가 syncDials도 부른다
    if (was && !isEmpty()) play({ countIn: false, from: at });
  }
  document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', () => { if (r.checked) setMode(r.value); }));

  // ---------- 작곡: 곡 고치기 ----------
  // 고치는 칸은 늘 sel (재생 중에는 sel이 지금 연주되는 칸을 따라간다). 곡의 고른 칸(song.cur)도 같이 맞춘다
  function select(i, { focus = false } = {}) {
    sel = Math.max(0, Math.min(song.length, i));
    if (sel < song.length) { pendingNotes = []; pendingJoin = []; }
    song.selectIndex(sel);
    renderLineTools();
    renderStep(sel);
    if (focus) {
      const el = $('timeline').querySelector(`.tl-cell[data-i="${sel}"]`);
      if (el) el.focus({ preventScroll: true });
    }
  }
  const beatSig = () => (song ? song.toSlots().map((x) => x.beats).join(',') : '');
  let lastBeatSig = '';
  /* 곡이 바뀐 다음: 저장하고 다시 그린다
   *  advance: 다음 칸으로 (끝 자리까지) · select: 그 칸을 고른다 (없으면 곡이 고른 칸)
   *  칸·박이 바뀌었으면 시간표를 다시 만든다. 재생 중이면 그 자리에서 이어서 */
  // fromTop: 다른 곡으로 바꿨다 — 재생 중이었으면 새 곡 처음부터 (카운트인 설정대로)
  function afterSongEdit({ advance = false, select: at = null, structural = false, fromTop = false } = {}) {
    keepSong();
    renderTune(); // 멜로디 글줄 (곡 · 키가 바뀌면 멜로디도 따라 바뀐다)
    // 곡의 고른 칸은 동작이 옮겨 둔 그대로 (select()를 다시 부르면 '방금 채운 칸' 표시가 풀려서 근음을 이어 누를 수 없다)
    if (advance) song.selectIndex(Math.min(song.length, sel + 1));
    else if (at != null) song.selectIndex(Math.min(song.length, at));
    if (fromTop) { pendingNotes = []; pendingJoin = []; }
    if (playing && isLine() && !fromTop && song.length) { sel = Math.min(mod(viewK, song.length), song.length - 1); song.selectIndex(sel); }
    else sel = song.curIndex;
    const sig = beatSig();
    if (structural || sig !== lastBeatSig) {
      lastBeatSig = sig;
      if (range) { const n = song.barsTotal; if (!n) range = null; else range = { a: Math.min(range.a, n - 1), b: Math.min(range.b, n - 1) }; }
      const was = playing || starting;
      const from = fromTop ? 0 : Math.min(sel, Math.max(0, song.length - 1));
      if (playing || starting) stopNow();
      timeline = makeTimeline();
      renderProgBits();
      renderTimeline();
      renderLineTools();
      renderStep(sel);
      renderRepeat();
      if (was && !isEmpty()) play({ countIn: fromTop ? S.countIn : false, from });
      return;
    }
    renderProgBits();
    renderTimeline();
    renderLineTools();
    renderStep(playing || !isLine() ? viewK : sel);
  }
  // 지금 곡을 설정에 넣어 둔다 (다음에 열면 그대로)
  function keepSong() { S.song = song.toJSON(); save(); }

  // 범위: 진행 줄에서 Shift로 고른 마디들. 고르면 구간 반복으로
  // restart: 재생 중이면 새 구간으로 다시 (곡을 바꿀 때는 false — 곡을 바꾼 쪽에서 처음부터 다시 친다)
  function setRange(r, { quiet = false, restart = true } = {}) {
    range = r && song.barsTotal ? r : null;
    if (range && S.repeat !== 'range') { repeatBeforeRange = S.repeat; S.repeat = 'range'; save(); }
    if (!range && S.repeat === 'range') { S.repeat = repeatBeforeRange === 'once' ? 'once' : 'all'; save(); }
    markTimeline();
    renderLineTools();
    renderRepeat();
    if (restart && playing) { const at = viewK; stop(); play({ countIn: false, from: rangeSpan() ? song.barSlots(rangeSpan()[0])[0] : at }); }
    if (!quiet && range && isLine()) { const sp = rangeSpan(); ltStatus(`${sp[0] + 1}~${sp[1] + 1}마디를 골랐어요 (${sp[1] - sp[0] + 1}마디). Esc로 풀어요.`); }
  }
  // 범위가 있으면 범위, 없으면 고른 칸의 마디
  function targetBars() {
    const sp = rangeSpan();
    if (sp) return sp;
    if (!song.barsTotal) return null;
    const b = song.posOf(Math.min(sel, song.length - 1)).bar;
    return [b, b];
  }
  const barsText = (sp) => (sp[0] === sp[1] ? `${sp[0] + 1}마디` : `${sp[0] + 1}~${sp[1] + 1}마디`);

  // ---------- 작곡 패널 그리기 ----------
  const PATTERNS = window.TT.Draft.PATTERNS;
  const QUAL_GROUPS = [
    ['4화음', ['maj7', 'm7', '7', 'm7b5', 'dim7']],
    ['색이 다른 4화음', ['6', 'm6', 'mMaj7', '7sus4', 'maj7#5']],
    ['변화 도미넌트', ['7b5', '7#5', '7alt']],
    ['3화음', ['maj', 'm', 'dim', 'aug', 'sus4', 'sus2']],
  ];
  const qualLabel = (q) => (q === 'maj' ? '메이저' : TH.pretty(TH.QUALITIES[q].suffix));
  $('cmPattern').innerHTML = PATTERNS.map((pt, i) => `<button type="button" data-pattern="${i}" aria-pressed="false" aria-label="${pt.join('·')}박으로 나누기">${pt.join('·')}</button>`).join('');
  $('cmQuals').innerHTML = QUAL_GROUPS.map(([title, qs]) => `<div class="ed-qgroup"><span class="ed-pad-title">${title}</span><div class="ed-keys">`
    + qs.map((q) => `<button type="button" class="ed-key ed-q" data-q="${q}" aria-pressed="false">${qualLabel(q)}</button>`).join('')
    + '</div></div>').join('');
  let rootMode = 'letter';
  const press = (el, on) => { el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', String(on)); };
  function renderRoots() {
    const scale = TH.keyScale(song.key);
    const order = rootMode === 'letter' ? scale.slice().sort((x, y) => TH.LETTERS.indexOf(x.letter) - TH.LETTERS.indexOf(y.letter)) : scale;
    $('cmRoots').innerHTML = order.map((sp) => {
      const pc = TH.pcOf(sp);
      const label = rootMode === 'letter' ? TH.spellText(sp) : TH.DEGREE_BY_SEMIS[mod(pc - song.key.pc, 12)];
      return `<button type="button" class="ed-key ed-root" data-letter="${sp.letter}" data-acc="${sp.acc}" data-pc="${pc}" aria-pressed="false">${label}</button>`;
    }).join('')
      + '<button type="button" class="ed-key ed-alter" data-alter="-1" aria-label="고른 칸 근음을 반음 내림">♭</button>'
      + '<button type="button" class="ed-key ed-alter" data-alter="1" aria-label="고른 칸 근음을 반음 올림">♯</button>';
    $('cmLetters').setAttribute('aria-pressed', String(rootMode === 'letter'));
    $('cmDegrees').setAttribute('aria-pressed', String(rootMode === 'degree'));
  }
  function renderLineTools() {
    if (!song || !isLine()) return;
    renderRoots();
    const slot = song.slot; // 고른 칸 (끝 자리면 null)
    const rootPc = slot ? TH.pcOf(slot.root) : null;
    $('cmRoots').querySelectorAll('.ed-root').forEach((b) => press(b, rootPc === Number(b.dataset.pc)));
    $('cmRoots').querySelectorAll('.ed-alter').forEach((b) => { b.disabled = !slot; });
    $('cmQuals').querySelectorAll('.ed-q').forEach((b) => press(b, !!slot && slot.quality === b.dataset.q));
    const pat = song.patternOf(song.cur.bar);
    $('cmPattern').querySelectorAll('button').forEach((b, i) => { press(b, !!pat && PATTERNS[i].join() === pat.join()); b.disabled = !pat; });
    $('cmAuto').checked = song.autoQuality;
    const has = song.barsTotal > 0;
    const sp = targetBars();
    renderCands();
    $('cmWhere').textContent = !has ? '빈 곡 · 다음 코드·근음을 누르거나 지판에서 음을 먼저 찍어요' : rangeSpan() ? `범위 ${barsText(sp)}` : atEnd() ? '끝 자리 · 다음 코드·근음을 누르거나 지판에서 음을 먼저 찍어요' : `${song.cur.bar + 1}마디${song.bars[song.cur.bar].length > 1 ? ` ${song.cur.slot + 1}번째 칸` : ''}`;
    $('cmWhere').classList.toggle('is-range', !!rangeSpan());
    ['cmDelSlot'].forEach((id) => { $(id).disabled = !slot; });
    ['cmDelBar', 'cmCopy', 'cmClearT', 'cmDown', 'cmUp'].forEach((id) => { $(id).disabled = !has; });
    ['cmPaste', 'cmPasteOver'].forEach((id) => { $(id).disabled = !song.clip; });
    if (song.clip) $('cmPaste').title = `복사한 ${song.clip.length}마디를 ${rangeSpan() ? '범위' : '고른 마디'} 뒤에 끼워넣기 (Ctrl+V)`;
    $('cmDelBar').textContent = rangeSpan() ? '범위 마디 지우기' : '마디 지우기';
    $('cmClearT').textContent = rangeSpan() ? '범위 목표음 지우기' : '이 마디 목표음 지우기';
    $('ltUndo').disabled = !song.canUndo;
    $('ltRedo').disabled = !song.canRedo;
    $('ltClearAll').disabled = !song.filled;
    $('autoAdvance').checked = S.autoAdvance;
    if (!$('cmTextBox').open || document.activeElement !== $('cmText')) $('cmText').value = song.toText();
  }

  // ---------- 작곡 패널 동작 ----------
  // 곡을 고치는 동작 하나: 바뀌었으면 다시 그리고, 고른 칸의 코드를 들려준다(멈춰 있을 때)
  function songAct(fn, { listen = false, msg = null } = {}) {
    if (playing && isLine() && sel < song.length) song.selectIndex(sel); // 재생 중: 지금 연주되는 칸 ('방금 채운 칸'이면 다음 칸으로 가던 것도 끊는다)
    const r = fn();
    if (!r) return false;
    afterSongEdit();
    if (listen && !playing && !atEnd()) previewChord(slotAt(sel));
    if (msg) ltStatus(typeof msg === 'function' ? msg(r) : msg);
    return r;
  }
  $('cmRoots').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.alter) songAct(() => song.alter(Number(b.dataset.alter)), { listen: true });
    else songAct(() => song.setRoot({ letter: b.dataset.letter, acc: Number(b.dataset.acc) }), { listen: true });
  });
  $('cmQuals').addEventListener('click', (e) => {
    const b = e.target.closest('.ed-q');
    if (b) songAct(() => song.setQuality(b.dataset.q), { listen: true });
  });
  $('cmPattern').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) songAct(() => song.setPattern(PATTERNS[Number(b.dataset.pattern)]), { listen: true });
  });
  $('cmLetters').addEventListener('click', () => { rootMode = 'letter'; renderLineTools(); });
  $('cmDegrees').addEventListener('click', () => { rootMode = 'degree'; renderLineTools(); });
  $('cmAuto').addEventListener('change', () => { song.autoQuality = $('cmAuto').checked; });
  $('cmDelSlot').addEventListener('click', () => songAct(() => song.deleteSlot()));
  $('cmDelBar').addEventListener('click', () => {
    const sp = targetBars();
    if (!sp) return;
    if (songAct(() => song.deleteBars(sp[0], sp[1]), { msg: `${barsText(sp)}를 지웠어요. 되돌리기로 돌아갈 수 있어요.` })) setRange(null, { quiet: true });
  });
  function copyBars() {
    const sp = targetBars();
    if (!sp) return;
    const n = song.copyBars(sp[0], sp[1]);
    renderLineTools();
    ltStatus(`${barsText(sp)}(${n}마디)를 복사했어요. 붙일 마디를 고르고 끼워넣기(뒤에) 또는 덮어쓰기(거기부터).`);
  }
  function pasteBars(over) {
    if (!song.clip) return;
    const sp = rangeSpan();
    const curBar = atEnd() ? song.barsTotal : song.posOf(sel).bar;
    const at = over ? (sp ? sp[0] : curBar) : (sp ? sp[1] + 1 : Math.min(song.barsTotal, curBar + 1));
    const n = song.clip.length;
    if (songAct(() => (over ? song.pasteOver(at) : song.pasteInsert(at)), {
      msg: over ? `${at + 1}마디부터 ${n}마디를 덮어썼어요.` : `${at + 1}마디 자리에 ${n}마디를 끼워넣었어요.`,
    })) setRange({ a: at, b: at + n - 1 }, { quiet: true });
  }
  $('cmCopy').addEventListener('click', copyBars);
  $('cmPaste').addEventListener('click', () => pasteBars(false));
  $('cmPasteOver').addEventListener('click', () => pasteBars(true));
  // 칸 하나의 목표음 지우기
  function clearOneTarget(i) {
    if (!song.clearTarget(i)) return false;
    afterSongEdit();
    return true;
  }
  function clearTargetsIn() {
    const sp = targetBars();
    if (!sp) return;
    const n = song.clearTargets(sp[0], sp[1]);
    if (n) { afterSongEdit(); ltStatus(`${barsText(sp)}의 목표음 ${n}개를 지웠어요.`); } else ltStatus(`${barsText(sp)}에 지울 목표음이 없어요.`);
  }
  $('cmClearT').addEventListener('click', clearTargetsIn);
  function shiftBars(semis) {
    const sp = targetBars();
    if (sp) songAct(() => song.transposeBars(sp[0], sp[1], semis), { listen: !rangeSpan(), msg: `${barsText(sp)}를 반음 ${semis > 0 ? '올렸어요' : '내렸어요'} (코드·목표음).` });
  }
  $('cmDown').addEventListener('click', () => shiftBars(-1));
  $('cmUp').addEventListener('click', () => shiftBars(1));
  // 글로 입력: 곡 전체를 글로 고친다 (칸 순서대로 목표음은 그대로)
  function applyText() {
    const r = song.setText($('cmText').value);
    if (r.errors) { $('cmTextErr').textContent = r.errors.slice(0, 3).join(' '); return; }
    $('cmTextErr').textContent = '';
    if (!r.same) { afterSongEdit({ structural: true }); ltStatus('글로 고친 곡을 적용했어요.'); }
  }
  $('cmTextApply').addEventListener('click', applyText);
  $('cmText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); applyText(); } });

  // 목표음을 정하면 그 칸의 코드와 같이 들려준다 (어울리는지 귀로 확인). 재생 중이면 반주가 이미 코드를 내고 있으니 목표음만
  // 미리 듣기 음량: 위쪽 게이지를 따른다 (꺼 둔 코드·베이스는 소리 내지 않는다. 목표음은 지판을 누를 때 늘 나되 게이지 음량으로)
  // 목표음을 소리 낼 높이: 설정에 따라 한 옥타브 위로 (저음이 작은 스피커에서 안 들릴 때). 지판·도수는 그대로
  const heard = (m) => (S.targetOct === 'always' || (S.targetOct === 'low' && m < 55) ? m + 12 : m);
  const previewVols = () => ({ chordVol: S.chords ? S.chordVol : 0, bassVol: S.bass ? S.bassVol : 0, targetVol: S.targetVol });
  function previewTarget(i) {
    const s = song.view(i);
    if (!s || !s.target) return;
    const opts = playing
      ? { target: heard(s.target.midi), dur: Math.min(1.2, 2 * 60 / S.bpm) }
      : { chord: AU.padVoicing(s.chord), bass: AU.bassNotes(s.chord).root, target: heard(s.target.midi) };
    backing.preview(Object.assign(previewVols(), opts)).catch(() => {});
  }

  // 지판 누르기: 고치는 칸(재생 중이면 지금 마디)의 목표음. 이미 그 자리면 비운다
  // 끝 자리(빈 곡 포함)에서는 음을 먼저 찍는다 → 작곡 패널에 그 음이 들어가는 코드 후보
  $('board').addEventListener('click', (e) => {
    if (labEdit && !isLine()) { if (S.boxLab.tool === 'click') { const c = board.cellAt(e.clientX, e.clientY); if (c) labToggle(c); } return; } // 박스 만들기: 클릭 커서면 누른 칸을 넣고 뺀다 (드래그 커서는 아래 pointer 처리)
    if (!isLine()) { // 프리: 멜로디를 찍는 중이면 누른 자리의 음을 멜로디 끝에
      if (shapeOpen && shapeSel) { const c = board.cellAt(e.clientX, e.clientY); if (c) shapePick(c); return; } // 손 모양 고치기: 누른 자리로
      if (tuneOn()) { const c = board.cellAt(e.clientX, e.clientY); if (c) { board.hover(null); tuneAdd(c); } return; }
      return;
    }
    const cell = board.cellAt(e.clientX, e.clientY);
    if (!cell) return;
    if (atEnd()) {
      if (playing) return;
      board.hover(null);
      // 찍을 때마다 한 음씩 쌓는다 (같은 자리를 또 누르면 그 음을 한 번 더). 빼기는 ⌫·Backspace, 모두 취소는 Esc
      if (pendingNotes.length >= MAX_SET) { ltStatus(`한 번에 ${MAX_SET}음까지예요. ⌫로 마지막 음을 빼거나 줄을 골라 붙여요.`); return; }
      pendingNotes.push({ string: cell.string, fret: cell.fret });
      pendingJoin.length = pendingNotes.length - 1;
      backing.preview({ target: heard(FB.midiAt(cell.string, cell.fret)), targetVol: S.targetVol }).catch(() => {});
      renderLineTools();
      renderStep(sel);
      return;
    }
    board.hover(null);
    const cur = song.view(sel).target;
    if (cur && cur.string === cell.string && cur.fret === cell.fret) { clearOneTarget(sel); return; }
    const changed = song.setTarget(sel, cell);
    previewTarget(sel);
    afterSongEdit({ advance: changed && !playing && S.autoAdvance });
  });
  // 먼저 찍은 음: 하나면 진주, 여럿이면 번호 붙은 진주 (이름은 키에 맞춘 음이름)
  const noteName = (p) => TH.spellText(TH.rootSpellFor(mod(FB.midiAt(p.string, p.fret), 12), 'maj7', song.key));
  function pendingItem(item) {
    const base = Object.assign({}, item, { next: null, from: null, links: [], twins: [] });
    if (pendingNotes.length === 1) { const p = pendingNotes[0]; return Object.assign(base, { pearl: { string: p.string, fret: p.fret, label: noteName(p) } }); }
    const stack = [];
    pendingNotes.forEach((p, i) => {
      const q = stack.find((x) => x.string === p.string && x.fret === p.fret);
      if (q) q.nums.push(i + 1); else stack.push({ string: p.string, fret: p.fret, label: noteName(p), nums: [i + 1] });
    });
    return Object.assign(base, { pearl: null, stack: stack.map((x) => Object.assign(x, { nums: x.nums.join('·') })) });
  }
  function popPending() { pendingNotes.pop(); pendingJoin.length = Math.max(0, pendingNotes.length - 1); renderLineTools(); renderStep(sel); }
  function clearPending() { pendingNotes = []; pendingJoin = []; renderLineTools(); renderStep(sel); }
  // 찍은 음마다 박 수: 옆 음과 한 마디로 묶었으면 2, 아니면 4
  const pendBeats = () => pendingNotes.map((p, i) => (pendingJoin[i - 1] || pendingJoin[i] ? 2 : 4));
  // 머리줄의 음 이름과 사이 단추 (| = 마디줄, 누르면 두 음을 한 마디에 2박씩 · 묶인 곳은 · , 누르면 다시 나눈다)
  function pendNotesHTML() {
    return pendingNotes.map((p, i) => {
      const name = `<b>${esc(noteName(p))}</b>`;
      if (i === pendingNotes.length - 1) return name;
      const on = !!pendingJoin[i];
      const can = on || (!pendingJoin[i - 1] && !pendingJoin[i + 1]);
      return name + `<button type="button" class="cm-join${on ? ' on' : ''}" data-join="${i}"${can ? '' : ' disabled'} aria-label="${on ? '두 마디로 나누기' : '두 음을 한 마디에'}" title="${on ? '다시 두 마디로 나누기' : can ? '두 음을 한 마디에 (2박씩)' : '한 마디에는 두 음까지'}">${on ? '·' : '|'}</button>`;
    }).join('');
  }
  // 찍어 둔 음 빼기 단추 (후보 상자 머리줄)
  const pendTools = () => (atEnd() && pendingNotes.length
    ? `<span class="cm-pend"><button type="button" data-pend="pop" title="마지막 음 빼기 (Backspace)" aria-label="마지막 음 빼기">⌫</button>${pendingNotes.length > 1 ? '<button type="button" data-pend="clear" title="찍은 음 모두 취소 (Esc)">모두 취소</button>' : ''}</span>`
    : '');
  // 코드 후보 그리기 (끝 자리 + 먼저 찍은 음, 또는 목표음이 있는 칸)
  //  단계 버튼까지의 후보만 (＋ N개 더로 펼친다). 점수 보기를 켜면 줄 안에서 점수순 + 칩 색 3단계 (연두 흔함 · 무색 · 보라 희귀)
  //  점수는 이 자리에서 얼마나 흔한 선택인지 (harmony.js). 숫자는 보이지 않고, 마우스를 올리면 이유가 보인다
  const TIER_WORD = { common: '흔함', plain: '', rare: '희귀' };
  // 이유에 가점(+)·감점(−) 기호: '흔함 · + G7의 해결 · − 같은 왕복을 또' (섞여 있으면 어느 쪽인지 안 보였다)
  const whyText = (r) => (r.signed || r.reasons.map((t) => ({ v: 0, t }))).map((x) => (x.v > 0 ? '+ ' : x.v < 0 ? '− ' : '') + x.t).join(' · ');
  const NEXT_SHOW = 6; // 다음 코드(목표음 없이): 점수순으로 처음에 보일 개수. 나머지는 ＋N개 더
  // 후보 칩 하나. head = 마우스를 올리면 보일 첫 줄, tension = 텐션 줄이면 도수를 칩에
  function candChip(x, { head, current = null, tension = false }) {
    const scoreOn = S.harmScore;
    const tier = scoreOn ? x.r.tier : 'plain';
    const why = scoreOn ? `\n${TIER_WORD[tier] ? `${TIER_WORD[tier]} · ` : ''}${whyText(x.r)}` : '';
    return `<button type="button" class="chip-btn cm-cand t-${tier}${x.chord.ascii === current ? ' is-on' : ''}${x.kind !== 'diatonic' ? ' out' : ''}" data-chord="${esc(x.chord.ascii)}" title="${esc(head + why)}">`
      + `${chordHTML(x.chord)}${tension ? `<i>${esc(x.tone.degree)}</i>` : ''}<small>${esc(x.label)}</small></button>`;
  }
  function syncCandTools() {
    $('cmLevel').querySelectorAll('button').forEach((b) => press(b, Number(b.dataset.level) === S.harmLevel));
    $('cmScore').checked = S.harmScore;
    $('cmLegend').hidden = !S.harmScore;
  }
  // 끝 자리에서 음을 아직 안 찍었을 때: 다음에 붙일 코드 (목표음 없이 흐름과 자리만 본다)
  //  점수 보기를 켜면 점수순으로 위에서 NEXT_SHOW개, 끄면 단계 안의 코드를 다 (어휘 차례로)
  function renderNextChords() {
    const ck = `next|${song.length}|${song.key.pc}:${song.key.mode}`;
    if (ck !== candsKey) { candsKey = ck; candsMore = false; }
    const ctx = HM.context(song, song.length);
    const list = HM.vocab(song.key).filter((v) => v.level <= S.harmLevel).map((v) => Object.assign({}, v, { r: HM.rate(v, ctx) }));
    candRates = new Map(list.map((x) => [x.chord.ascii, x.r]));
    if (S.harmScore) list.sort((a, b) => b.r.total - a.r.total || a.level - b.level);
    const shown = S.harmScore && !candsMore ? list.slice(0, NEXT_SHOW) : list;
    const rest = list.length - shown.length;
    $('cmCandsHead').innerHTML = `<b>다음 코드</b> <span>— 누르면 한 마디가 붙어요. 지판에서 음을 먼저 찍으면 그 음이 들어가는 코드로 바뀌어요</span>`;
    syncCandTools();
    $('cmCandsList').innerHTML = `<div class="cm-cand-chips cm-next">${shown.map((x) => candChip(x, { head: x.label })).join('')}</div>`
      + (rest > 0 ? `<button type="button" class="cm-more" data-more="1">＋ ${rest}개 더</button>`
        : candsMore && S.harmScore && list.length > NEXT_SHOW ? '<button type="button" class="cm-more" data-more="0">− 접기</button>' : '');
    $('cmCands').hidden = false;
  }
  // 음을 둘 이상 찍었을 때: 그 음들을 한 마디씩 차례로 담는 진행 후보 8줄 (harmony.progressions)
  //  줄을 누르면 통째로 들려주고(칸마다 2박), [붙이기]로 마디들이 목표음과 같이 한 번에 붙는다 (되돌리기 한 번)
  //  점수 보기를 꺼도 줄은 점수로 고른 것이라 순서는 그대로, 색만 없어진다
  function renderSetRows() {
    const notes = pendingNotes;
    const names = notes.map(noteName);
    const beats = pendBeats();
    const ck = `${song.toText()}|${song.key.pc}:${song.key.mode}|${S.harmLevel}|${notes.map((p) => `${p.string}-${p.fret}`).join(',')}|${beats.join('')}`;
    if (setCache.key !== ck) setCache = { key: ck, res: HM.progressions(notes.map((p) => mod(FB.midiAt(p.string, p.fret), 12)), song, { level: S.harmLevel, rows: 8, beats }) };
    const res = setCache.res;
    const from = song.barsTotal + 1;
    const nBars = beats.reduce((n, b) => n + b, 0) / 4;
    $('cmCandsHead').innerHTML = `<span class="cm-notes">${pendNotesHTML()}</span> 진행 후보`
      + ` <span>— ${nBars > 1 ? `${from}~${from + nBars - 1}마디` : `${from}마디`}. 줄을 누르면 들려주고, [붙이기]로 한 번에 붙어요. 음 사이 | 를 누르면 두 음이 한 마디(2박씩)</span>` + pendTools();
    syncCandTools();
    const scoreOn = S.harmScore;
    $('cmCandsList').innerHTML = !res.rows.length
      ? `<p class="cm-empty">${esc(HM.LEVELS[S.harmLevel].name)} 단계에는 ${esc(names[res.empty])}이(가) 들어가는 코드가 없어요. 단계를 올려 보세요.</p>`
      : res.rows.map((r, i) => {
        const cells = r.chords.map((c, q) => `<span class="chip-btn cm-cand t-${scoreOn ? r.rates[q].tier : 'plain'}${c.kind !== 'diatonic' ? ' out' : ''}${res.beats[q] === 2 ? ' half' : ''}">${chordHTML(c.chord)}<i>${esc(c.tone.degree)}</i></span>`)
          .map((h, q) => (q ? `<span class="cm-arrow" aria-hidden="true">${res.beats[q] === 2 && res.beats[q - 1] === 2 && pendingJoin[q - 1] ? '·' : '›'}</span>` : '') + h).join('');
        const why = scoreOn
          ? r.chords.map((c, q) => `${c.chord.symbol}: ${TIER_WORD[r.rates[q].tier] ? `${TIER_WORD[r.rates[q].tier]} · ` : ''}${whyText(r.rates[q])}`).join('\n')
          : r.chords.map((c) => `${c.chord.symbol} ${c.label}`).join(' → ');
        return `<div class="cm-row" data-row="${i}" role="button" tabindex="0" title="${esc(`눌러서 듣기\n${why}`)}"><span class="cm-row-chords">${cells}</span>`
          + `<button type="button" class="btn small cm-attach" data-attach="${i}">붙이기</button></div>`;
      }).join('');
    $('cmCands').hidden = false;
  }
  let rowTimer = 0;
  function playRow(i) {
    const r = setCache.res && setCache.res.rows[i];
    if (!r) return;
    const spb = 60 / S.bpm; // 한 마디짜리 칸은 2박, 한 마디에 두 칸이면 1박씩
    let at = 0;
    backing.previewSeq(r.chords.map((c, q) => {
      const d = (setCache.res.beats[q] / 2) * spb;
      const it = { at, dur: d * 0.96, chord: AU.padVoicing(c.chord), bass: AU.bassNotes(c.chord).root, target: heard(FB.midiAt(pendingNotes[q].string, pendingNotes[q].fret)) };
      at += d;
      return it;
    }), previewVols()).catch(() => {});
    const total = at;
    $('cmCandsList').querySelectorAll('.cm-row').forEach((el) => el.classList.toggle('is-playing', Number(el.dataset.row) === i));
    clearTimeout(rowTimer);
    rowTimer = setTimeout(() => $('cmCandsList').querySelectorAll('.cm-row.is-playing').forEach((el) => el.classList.remove('is-playing')), total * 1000);
  }
  function attachRow(i) {
    const r = setCache.res && setCache.res.rows[i];
    if (!r || playing) return;
    const list = r.chords.map((c, q) => ({ chord: c.chord, target: { string: pendingNotes[q].string, fret: pendingNotes[q].fret }, beats: setCache.res.beats[q] }));
    const from = song.barsTotal + 1;
    if (!song.appendChords(list)) return;
    pendingNotes = [];
    pendingJoin = [];
    afterSongEdit({ structural: true });
    ltStatus(`${from === song.barsTotal ? from : `${from}~${song.barsTotal}`}마디: ${r.chords.map((c) => c.chord.symbol).join(' → ')} 붙였어요. 되돌리기 한 번이면 같이 돌아가요.`);
  }
  // 목표음이 없는 칸을 골랐을 때: 이 칸 코드를 바꿀 후보 (앞뒤 코드를 보고 매긴다. 목표음을 찍으면 그 음이 들어가는 코드로)
  function renderSlotChords(i, v) {
    const cur = v.chord.ascii;
    const ck = `slot|${i}|${song.toText()}`;
    if (ck !== candsKey) { candsKey = ck; candsMore = false; }
    const ctx = HM.context(song, i);
    const list = HM.vocab(song.key).filter((x) => x.level <= S.harmLevel || x.chord.ascii === cur).map((x) => Object.assign({}, x, { r: HM.rate(x, ctx) }));
    candRates = new Map(list.map((x) => [x.chord.ascii, x.r]));
    if (S.harmScore) list.sort((a, b) => b.r.total - a.r.total || a.level - b.level);
    const top = list.slice(0, NEXT_SHOW);
    const shown = !S.harmScore || candsMore ? list : top.concat(list.filter((x) => x.chord.ascii === cur && !top.includes(x)));
    const rest = list.length - shown.length;
    $('cmCandsHead').innerHTML = `<b>${esc(v.chord.symbol)}</b> 대신 <span>— 앞뒤 코드를 보고 매겨요. 누르면 이 칸 코드만 바뀌어요. 지판을 누르면 목표음이 찍혀요</span>`;
    syncCandTools();
    $('cmCandsList').innerHTML = `<div class="cm-cand-chips cm-next">${shown.map((x) => candChip(x, { head: x.label, current: cur })).join('')}</div>`
      + (rest > 0 ? `<button type="button" class="cm-more" data-more="1">＋ ${rest}개 더</button>`
        : candsMore && S.harmScore && list.length > NEXT_SHOW ? '<button type="button" class="cm-more" data-more="0">− 접기</button>' : '');
    $('cmCands').hidden = false;
  }
  function renderCands() {
    const box = $('cmCands');
    if (!playing && song && atEnd() && !pendingNotes.length) { renderNextChords(); return; }
    if (!playing && song && atEnd() && pendingNotes.length > 1) { renderSetRows(); return; }
    let place = null;
    let current = null;
    let at = 0;
    if (atEnd() && pendingNotes.length === 1) { place = pendingNotes[0]; at = song.length; }
    else if (!atEnd() && song.length) {
      const v = song.view(sel);
      if (!v.target && !playing) { renderSlotChords(sel, v); return; }
      if (v.target) { place = v.target; current = v.chord.ascii; at = sel; }
    }
    if (!place || playing) { box.hidden = true; return; }
    const ck = `${at}|${place.string}-${place.fret}|${current}`;
    if (ck !== candsKey) { candsKey = ck; candsMore = false; }
    const midi = FB.midiAt(place.string, place.fret);
    const pc = mod(midi, 12);
    const name = TH.spellText(TH.rootSpellFor(pc, 'maj7', song.key));
    const scoreOn = S.harmScore;
    const ctx = HM.context(song, at);
    const all = HM.candidates(pc, song.key).map((x) => Object.assign(x, { r: HM.rate(x, ctx) }));
    candRates = new Map(all.map((x) => [x.chord.ascii, x.r]));
    const inLevel = (x) => x.level <= S.harmLevel || x.chord.ascii === current;
    const shown = all.filter((x) => candsMore || inLevel(x));
    const hidden = all.filter((x) => !inLevel(x)).length;
    // 머리줄: 앞 목표음에서 몇 도 움직이는지 (어느 코드를 골라도 같아서 칩마다가 아니라 여기 한 번)
    let prevT = null;
    for (let k = Math.min(at, song.length) - 1; k >= 0 && !prevT; k--) prevT = song.view(k).target;
    const dist = !prevT ? '' : prevT.midi === midi ? '앞 목표음과 같은 음' : `앞 목표음에서 ${LN.motionText(prevT.midi, midi)}`;
    $('cmCandsHead').innerHTML = `<b>${esc(name)}</b>을(를) ${current ? '다르게 듣는 코드' : '무엇으로 들을까'}`
      + (dist ? ` <em class="cm-dist">· ${esc(dist)}</em>` : '')
      + ` <span>— ${current ? '누르면 이 칸 코드만 바뀌어요(목표음 그대로)' : `누르면 그 코드로 한 마디가 붙어요. 음을 더 찍으면 진행 후보로 바뀌어요(${MAX_SET}음까지)`}</span>`
      + pendTools();
    syncCandTools();
    const groups = [];
    shown.forEach((x) => {
      const g = x.role === 'chord' ? x.tone.degree : '텐션';
      let row = groups.find((r) => r.g === g);
      if (!row) groups.push((row = { g, items: [] }));
      row.items.push(x);
    });
    if (scoreOn) groups.forEach((r) => r.items.sort((a, b) => b.r.total - a.r.total || a.level - b.level));
    const chip = (x, tension) => candChip(x, { head: `${x.label} · ${name} = ${x.tone.degree}`, current, tension });
    const outer = HM.LEVELS.filter((l) => l.id > S.harmLevel).map((l) => l.name).join('·');
    $('cmCandsList').innerHTML = (groups.length
      ? groups.map((r) => `<div class="cm-cand-row${r.g === '텐션' ? ' tension' : ''}"><span class="cm-cand-deg">${esc(r.g)}</span><div class="cm-cand-chips">`
        + r.items.map((x) => chip(x, r.g === '텐션')).join('') + '</div></div>').join('')
      : `<p class="cm-empty">${esc(HM.LEVELS[S.harmLevel].name)} 단계에는 ${esc(name)}이(가) 들어가는 코드가 없어요.</p>`)
      + (hidden ? `<button type="button" class="cm-more" data-more="${candsMore ? 0 : 1}">${candsMore ? `− ${esc(outer)} 후보 접기` : `＋ ${hidden}개 더 (${esc(outer)})`}</button>` : '');
    box.hidden = false;
  }
  $('cmCandsHead').addEventListener('click', (e) => {
    const j = e.target.closest('[data-join]');
    if (j) { const i = Number(j.dataset.join); pendingJoin[i] = !pendingJoin[i]; renderCands(); return; }
    const b = e.target.closest('[data-pend]');
    if (!b) return;
    if (b.dataset.pend === 'pop') popPending(); else clearPending();
  });
  $('cmCandsList').addEventListener('keydown', (e) => { // 진행 후보 줄: Enter·Space로 듣기
    const row = e.target.closest('.cm-row');
    if (!row || e.target.closest('button') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    playRow(Number(row.dataset.row));
  });
  $('cmCandsList').addEventListener('click', (e) => {
    const att = e.target.closest('.cm-attach');
    if (att) { attachRow(Number(att.dataset.attach)); return; }
    const row = e.target.closest('.cm-row');
    if (row) { playRow(Number(row.dataset.row)); return; }
    const more = e.target.closest('.cm-more');
    if (more) { candsMore = more.dataset.more === '1'; renderCands(); return; }
    const b = e.target.closest('.cm-cand');
    if (!b) return;
    const ch = TH.parseChord(b.dataset.chord);
    if (!ch) return;
    const r = S.harmScore ? candRates.get(b.dataset.chord) : null;
    const why = r && r.reasons.length ? ` — ${r.reasons[0]}` : '';
    if (atEnd() && pendingNotes.length === 1) {
      const place = pendingNotes[0];
      if (!song.appendChord(ch, place)) return;
      pendingNotes = [];
      afterSongEdit({ structural: true });
      const i = song.length - 1;
      if (!playing) previewChord(Object.assign(slotAt(i), { target: song.view(i).target }), { withTarget: true });
      ltStatus(`${song.barsTotal}마디: ${ch.symbol} 위의 ${song.view(i).target ? LN.toneOf(ch, song.view(i).target.pc, song.view(i).key).degree : ''}${why}. 다음 음을 지판에서 찍어요.`);
    } else if (atEnd()) { // 다음 코드: 목표음 없이 한 마디 붙이고 다시 끝 자리 (목표음은 나중에 그 마디를 골라 찍는다)
      if (!song.appendChord(ch, null)) return;
      afterSongEdit({ structural: true });
      if (!playing) previewChord(slotAt(song.length - 1));
      ltStatus(`${song.barsTotal}마디: ${ch.symbol}${why}. 다음 코드를 고르거나 지판에서 음을 찍어요.`);
    } else if (song.setSlotChord(sel, ch)) {
      afterSongEdit();
      if (!playing) previewChord(slotAt(sel), { withTarget: true });
      if (why) ltStatus(`${ch.symbol}${why}`);
    }
  });
  // 후보 범위 단계 (안정 ↔ 모험) · 점수 보기: 곡마다가 아니라 전체 설정
  $('cmLevel').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-level]');
    if (!b) return;
    S.harmLevel = Number(b.dataset.level);
    candsMore = false;
    save();
    renderCands();
  });
  $('cmScore').addEventListener('change', () => { S.harmScore = $('cmScore').checked; save(); renderCands(); renderTimeline(); });
  let hoverRaf = 0;
  $('board').addEventListener('mousemove', (e) => {
    const tuning = tuneOn(); // 프리에서 멜로디를 찍는 중: 다음 음이 들어갈 칸의 코드로
    if (!tuning && (!isLine() || isEmpty() || atEnd())) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(hoverRaf);
    hoverRaf = requestAnimationFrame(() => {
      const cell = board.cellAt(clientX, clientY);
      if (!cell) { board.hover(null); return; }
      const s = song.view(tuning ? tuneFocusSlot() : sel);
      const t = LN.toneOf(s.chord, mod(FB.midiAt(cell.string, cell.fret), 12), s.key);
      board.hover(cell, toneLabel(t));
    });
  });
  $('board').addEventListener('mouseleave', () => { cancelAnimationFrame(hoverRaf); board.hover(null); });

  $('ltUndo').addEventListener('click', () => songUndo(false));
  $('ltRedo').addEventListener('click', () => songUndo(true));
  function songUndo(redo) {
    if (!(redo ? song.redo() : song.undo())) return;
    afterSongEdit();
  }
  $('ltClearAll').addEventListener('click', () => {
    if (!window.confirm('이 곡의 목표음을 모두 지울까요? 코드는 그대로예요. (되돌리기로 돌아갈 수 있어요)')) return;
    if (song.clearAll()) { afterSongEdit(); ltStatus('목표음을 모두 비웠어요.'); }
  });
  // 새 빈 곡 (작곡의 [새 곡] · 곡 고르기 창의 [새 빈 곡]). 코드는 작곡에서 붙이니 프리였으면 작곡으로 바꾼다 (12-13)
  function newEmptySong() {
    if (playing || starting) stop();
    if (!isLine()) setMode('line');
    if (!song.reset('')) return;
    song.saved = false;
    song.tune = null;
    setRange(null, { quiet: true, restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true });
    ltStatus('새 빈 곡이에요. 근음을 누르면 코드가 붙어요. 되돌리기로 앞 곡으로 돌아갈 수 있어요.');
  }
  $('ltNew').addEventListener('click', () => newEmptySong());
  $('autoAdvance').addEventListener('change', () => { S.autoAdvance = $('autoAdvance').checked; save(); });
  // 내 곡 저장 (위쪽 [저장], Ctrl+S): 이미 저장한 곡이면 같은 이름에 덮어쓰고, 처음이면 이름을 묻는다
  function saveSong({ ask = false } = {}) {
    if (!song.barsTotal) { notice('코드를 하나 이상 넣은 다음 저장해요.', 4000); return; }
    let name = song.saved && song.name && !ask ? song.name : null;
    if (!name) {
      const n = window.prompt('곡 이름', song.name || '');
      if (n == null) return;
      name = n.trim().slice(0, 40);
      if (!name) return;
      const same = SONGS.list().find((x) => x.name === name);
      if (same && !window.confirm(`‘${name}’ 곡이 이미 있어요. 덮어쓸까요?`)) return;
    }
    song.name = name;
    song.saved = true;
    song.groove = grooveNow();
    const r = SONGS.save({ name, data: song.toJSON() });
    if (!r) { notice('저장하지 못했어요. 이 브라우저에서는 저장소를 쓸 수 없어요.', 0); return; }
    keepSong();
    renderProgBits();
    notice(`‘${name}’ ${r.overwritten ? '저장했어요(덮어씀)' : '저장했어요'} · ${grooveText()}`, 3500);
  }
  $('saveBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); saveSong({ ask: e.shiftKey }); });
  // 불러오기: 지금 곡과 바꾼다. 되돌리기로 방금 곡으로 돌아가 비교할 수 있다
  //  saved: 내 곡에 있는 곡인가 (링크로 받은 곡은 아니다: [저장]하면 이름을 묻는다) · quiet: 불러왔다는 안내를 따로 한다
  function loadSongEntry(e, { saved = true, quiet = false } = {}) {
    const g = Song.fromJSON(e.data);
    if (!g) { ltStatus('이 곡을 읽지 못했어요.'); return false; }
    song._record();
    song.bars = g.bars;
    song.tune = g.tune;     // 그 곡의 멜로디 (마디 다음에. 빠뜨리면 앞 곡의 멜로디가 마디 자리대로 남는다: 12-10 밤에 찾음)
    song.std = g.std || null; // 스탠더드로 시작한 곡이면 그 id (테마는 이 컴퓨터의 파일에서, 12-15 밤)
    song.key = g.key;
    song.name = e.name;
    song.saved = saved;
    song.anchor = g.anchor;
    if (g.groove) applyGroove(g.groove);
    song.groove = grooveNow();
    song.select(0, 0);
    setRange(null, { quiet: true, restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true });
    if (quiet) return true;
    const loaded = `‘${e.name}’을(를) 불러왔어요 (${grooveText()}). 되돌리기로 방금 곡으로 돌아갈 수 있어요.`;
    if (isLine()) ltStatus(loaded); // 프리에서는 알리지 않는다: 곡 이름이 위쪽 막대에 보인다
    return true;
  }

  // ---------- 진행 돌리기 (progmaker.js, 12-12) ----------
  // 복잡성만 고르면 진행 · 키 · 빠르기 · 드럼을 지어 곡으로 연다. 창은 열어 둔 채로 다시 돌릴 수 있다 (되돌리기로 앞 곡에)
  const PMK = TT.progmaker;
  function renderRoll() {
    if (!PMK) return;
    const lv = $('rollLevels');
    if (!lv.children.length) {
      lv.innerHTML = PMK.LEVELS.map((L) => `<button type="button" data-level="${L.id}" title="${L.hint}">${L.id} ${L.name}</button>`).join('');
    }
    lv.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.level === S.rollLevel)));
    $('rollBars').querySelectorAll('[data-bars]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.bars === S.rollBars)));
    $('rollHint').textContent = PMK.LEVELS[S.rollLevel].hint;
  }
  function rollSong(level = S.rollLevel, bars = S.rollBars || null) {
    const r = PMK.make({ level, bars });
    const g = Song.fromProgression({ text: r.text, key: r.key, name: r.name });
    if (!g) { ltStatus('진행을 짓지 못했어요.'); return; }
    const pat = DR.presetById(r.drumPattern);
    const data = g.toJSON();
    data.groove = { bpm: r.bpm, drums: true, click: false, drumPattern: r.drumPattern, drumSwing: pat ? Math.round(pat.swing * 100) : S.drumSwing, drumFill: S.drumFill, drumComp: !!(pat && pat.comp), drumHuman: S.drumHuman };
    if (!loadSongEntry({ name: r.name, data }, { saved: false, quiet: true })) return;
  }
  /* 퀵 주사위 (12-14, 사용자: "퀵 주사위 모드로 복잡성 랜덤 길이 랜덤으로 해서 새곡 만드는기능 추가해줘 / 0번 키보드 두번 연타하면 랜덤새곡 퀵으로 나오는거야"):
   *  복잡성 0 ~ 4 · 길이 8 · 16마디를 랜덤으로 진행 돌리기 (돌리기 창의 고른 값은 그대로). 곡 제목 옆 ⚄ · 키보드 0 두 번 */
  function quickDice() {
    if (!PMK) return;
    rollSong(Math.floor(Math.random() * 5), Math.random() < 0.5 ? 8 : 16);
  }
  $('stDice').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); quickDice(); });
  if (!PMK) $('stDice').disabled = true;
  if (PMK) {
    $('rollLevels').addEventListener('click', (e) => { const b = e.target.closest('[data-level]'); if (!b) return; S.rollLevel = +b.dataset.level; save(); renderRoll(); });
    $('rollBars').addEventListener('click', (e) => { const b = e.target.closest('[data-bars]'); if (!b) return; S.rollBars = +b.dataset.bars; save(); renderRoll(); });
  } else $('pkTabs').querySelector('[data-tab="roll"]').hidden = true;

  // ---------- 링크로 보내기 · 받기 (share.js) ----------
  // 저장은 기기 · 브라우저마다 따로: 밖에서 짠 곡(목표음 · 템포 · 드럼)을 링크 하나로 다른 기기에 옮긴다
  async function shareSong() {
    if (!song.barsTotal) { ltStatus('코드를 하나 이상 넣은 다음 보내요.'); return; }
    song.groove = grooveNow();
    let url = null;
    try { url = await TT.share.songLink(song.toJSON(), location.href.split('#')[0]); } catch (err) { url = null; }
    if (!url) { ltStatus('링크를 만들지 못했어요.'); return; }
    const name = songName();
    const sent = '다른 기기에서 열면 그대로 열려요 (카톡 안 브라우저로 열리면 ⋮ → 다른 브라우저로 열기: 평소 쓰는 브라우저에 남게).';
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.share) { // 폰: 공유 창 (카톡 나와의 채팅 등)
      try { await navigator.share({ title: `${name} · 기타 목표음 트레이너`, url }); ltStatus(`‘${name}’ 링크를 보냈어요. ${sent}`); return; }
      catch (err) { if (err && err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); ltStatus(`‘${name}’ 링크를 복사했어요. 카톡 나와의 채팅 등에 붙여 넣어 두고 ${sent}`); }
    catch (err) { window.prompt('이 링크를 복사해서 보내요 (다른 기기에서 열면 이 곡이 그대로 열려요)', url); }
  }
  $('ltShare').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); shareSong(); });
  // 링크로 받은 곡 (#song=…): 작곡 모드에서 지금 곡과 바꾼다 (되돌리기로 앞 곡으로). 주소의 # 부분은 지운다 (새로고침해도 또 열리지 않게)
  async function openSongLink() {
    if (!TT.share || !/^#song=/.test(location.hash)) return;
    let d = null;
    try { d = await TT.share.songFromHash(location.hash); } catch (err) { d = null; }
    try { history.replaceState(null, '', location.href.split('#')[0]); } catch (err) { /* 그대로 */ }
    if (!d || !Song.fromJSON(d)) { notice('링크의 곡을 읽지 못했어요. 링크가 중간에 잘렸을 수 있어요.', 0); return; }
    if (playing || starting) stopNow();
    if (!isLine()) setMode('line');
    if (!loadSongEntry({ name: String(d.name || ''), data: d }, { saved: false, quiet: true })) return;
    const msg = `링크로 받은 ‘${songName()}’을(를) 열었어요. 위쪽 [저장]을 누르면 이 기기의 내 곡에 남아요. 되돌리기로 앞 곡으로 돌아갈 수 있어요.`;
    ltStatus(msg);
    notice(msg, 0);
  }
  window.addEventListener('hashchange', openSongLink);
  // ---------- 위쪽: 템포·반주 단추 ----------
  // 템포 글자
  /* 기준 템포 (12-16 밤, 사용자: "만약에 120bpm으로 설정이 됐으면 빨리듣기위해 천천히듣기위해 템포를 변경해도 120bpm으로 취급해줘 … 막 중간에 연습때문에 템포 오르내리더라도 주문서 기준템포가 있고 거기에 따라가고싶어"):
   *  연주자 모드로 칠 때 잼 파트너 · 판 · 밴드의 빠르기별 규칙 · 스윙 자리는 주문서의 빠르기(perfBase)로 짓는다. 위쪽 템포는 소리 빠르기만 (녹음을 빠르게 · 느리게 트는 것처럼) */
  let perfBase = null; // 이 재생의 기준 템포 (play가 정한다. 연주자가 아니면 null)
  const genBpm = () => (perfOn() && perfBase ? perfBase : S.bpm);
  function recoBpm() { // 곡에 맞는 빠르기: 스탠더드 · 내장 진행은 그 빠르기, 내 곡은 저장한 빠르기 (없으면 null)
    if (!song) return null;
    if (song.std) { const p = PR.byId(song.std); if (p && p.bpm) return p.bpm; }
    const sel = pickSelNow();
    if (sel && sel.startsWith('preset:')) { const p = PR.byId(sel.slice(7)); if (p) return p.bpm || (p.drum && STYLE_BPM[p.drum]) || null; }
    if (sel && sel.startsWith('song:')) { const e = SONGS.get(sel.slice(5)); const g = e && e.data && e.data.groove; if (g && g.bpm) return g.bpm; }
    return null;
  }
  const orderBpm = () => clampNum(S.perfBpmReco ? recoBpm() || S.bpm : S.perfBpm || S.bpm, 40, 240, 120, true); // 추천인데 곡에 추천 빠르기가 없으면 지금 템포 그대로
  function syncBpmOut() { $('bpmOut').textContent = `${S.bpm} BPM`; if ($('bpmBase')) { const show = (playing || starting) && perfBase && perfBase !== S.bpm; $('bpmBase').textContent = show ? `주문 ${perfBase}` : ''; $('bpmBase').title = show ? `잼 파트너 · 밴드는 주문서의 ${perfBase} BPM으로 지어요. 지금은 소리 빠르기만 ${S.bpm}` : ''; } $('bpm').style.setProperty('--p', `${((S.bpm - 40) / 200) * 100}%`); } // --p: 게이지의 찬 만큼 (금색)
  function syncTop() {
    $('bpm').value = String(S.bpm);
    syncBpmOut();
    syncSubBtn();
    $('bpm').setAttribute('aria-valuetext', `${S.bpm} BPM`);
    { /* 리듬 (12-09 밤, 사용자: "메트로놈 드럼 전환은 드럼머신 버튼에서 하자. 메트로놈 드럼으로 흡수!"): 위쪽에는 게이지 하나.
       *  드럼이 켜져 있으면 드럼, 메트로놈이 켜져 있으면 메트로놈, 둘 다 꺼져 있으면 마지막에 고른 쪽(S.rhythmKind)의 단추 · 음량 */
      if (S.drums) S.rhythmKind = 'drums'; else if (S.click) S.rhythmKind = 'click';
      const dr = S.rhythmKind === 'drums';
      $('rhythmTog').dataset.key = dr ? 'drums' : 'click';
      $('rhythmTog').textContent = dr ? '드럼' : '메트로놈';
      $('rhythmTog').title = `${dr ? '드럼' : '메트로놈'} 켜고 끄기 (드럼머신… 에서 메트로놈 · 드럼을 바꿔요)`;
      $('rhythmVol').dataset.vol = dr ? 'drumVolume' : 'clickVol';
      $('rhythmVol').setAttribute('aria-label', dr ? '드럼 음량' : '메트로놈 음량');
      $('dmKind').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === S.rhythmKind)));
    }
    if ($('jamTog')) { // 연주자면 [잼 파트너] = 소리 (12-16 밤)
      const pf = perfOn();
      $('jamTog').dataset.key = 'jam';
      $('jamTog').title = pf ? '잼 파트너: 끄면 소리 · 새로 짓기를 멈추고 밴드만 쳐요 (지은 것은 그대로라 다시 켜면 그 자리에서 이어서). 소리만 끄려면 설정 → EQ의 잼 파트너 음량' : '잼 파트너: 곡의 진행 위에서 혼자 솔로를 지어 쭉 들려줘요. 켜면 치고 끄면 끝이에요';
    }
    document.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.key])));
    document.querySelectorAll('.mix-vol').forEach((r) => {
      const k = r.dataset.vol;
      if (document.activeElement !== r) r.value = String(S[k]);
      r.setAttribute('aria-valuetext', `${Math.round(S[k] * 100)}%`);
      r.closest('.mix').classList.toggle('is-off', !S[r.previousElementSibling.dataset.key]);
    });
    $('bassStyleTop').value = S.bassStyle;
    $('chordStyleTop').value = S.chordStyle;
  }
  // 베이스 리듬은 [베이스] 게이지 옆에서도 고른다 (드럼머신 창 '연습할 때'의 베이스와 같은 값. 거기에만 있어서 워킹 베이스를 찾기 어려웠다)
  // 드럼머신 창의 [메트로놈 · 드럼]: 리듬으로 쓸 쪽을 바꾼다. 켜져 있었으면 새 쪽을 켜고 앞쪽은 끈다 (둘이 겹치지 않게)
  $('dmKind').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.kind === S.rhythmKind) return;
    const on = S.click || S.drums;
    S.rhythmKind = b.dataset.kind;
    S.drums = on && S.rhythmKind === 'drums';
    S.click = on && S.rhythmKind === 'click';
    const vk = S.rhythmKind === 'drums' ? 'drumVolume' : 'clickVol';
    if (on && S[vk] === 0) S[vk] = DEFAULTS[vk];
    save();
    syncTop();
    grooveTouched();
  });
  $('chordStyleTop').addEventListener('change', (e) => { // 코드 리듬: 드럼 따라 · 길게 (12-14)
    const v = e.target.value;
    if (!['auto', 'pad'].includes(v) || S.chordStyle === v) return;
    S.chordStyle = v;
    compBar = null;
    save();
    syncTop();
    grooveTouched();
  });
  $('bassStyleTop').addEventListener('change', (e) => {
    const v = e.target.value;
    if (!['simple', 'auto'].includes(v) || S.bassStyle === v) return;
    S.bassStyle = v;
    save();
    syncForm();
    grooveTouched();
    if (playing && !S.bass) notice('베이스가 꺼져 있어요. [베이스]를 눌러 켜면 들려요.', 3500);
  });
  // 반주 게이지: 음량을 바꾸면 그 파트를 켠다(0이면 끈다). 드럼을 켜면 메트로놈은 끈다
  document.querySelector('.toggles').addEventListener('input', (e) => {
    const r = e.target.closest('.mix-vol');
    if (!r) return;
    const vk = r.dataset.vol;
    const k = r.previousElementSibling.dataset.key;
    S[vk] = clampNum(r.value, 0, 1, S[vk]);
    const on = S[vk] > 0;
    if (on !== S[k]) {
      S[k] = on;
      if (k === 'drums' && on && S.click) S.click = false; // 드럼을 켜면 메트로놈은 끈다 (위쪽 게이지가 드럼으로 바뀌어 보여서 알리지 않는다)
      grooveTouched();
    }
    save();
    syncTop();
  });
  function setBpm(v) {
    S.bpm = clampNum(v, 40, 240, S.bpm, true);
    save();
    syncTop();
    grooveTouched();
  }
  // ---------- 그루브 (곡의 템포·드럼) ----------
  function grooveNow() {
    const g = {};
    GROOVE_KEYS.forEach((k) => { g[k] = S[k]; });
    if (S.drumPattern === 'custom' && S.drumCustom) g.drumCustom = S.drumCustom;
    return g;
  }
  // 작곡 중에 템포·드럼을 바꾸면 지금 곡에 남긴다
  //  프리에서도 (12-10 밤: 12-09부터 프리만 쓰는데 작곡에서만 남겨서, 프리에서 고른 드럼이 곡에 안 붙었다)
  function grooveTouched() { if (song) { song.groove = grooveNow(); keepSong(); } }
  // 내장 진행의 그루브: 어울리는 드럼(블루스 = 셔플)을 켜고 그 스타일의 템포로. 드럼 정보가 없는 연습용 진행은 null(그대로)
  function presetGroove(id) {
    const p = PR.byId(id);
    const pat = p && p.drum && DR.presetById(p.drum);
    if (!pat) return null;
    return { bpm: p.bpm || STYLE_BPM[p.drum] || S.bpm, drums: true, click: false, drumPattern: p.drum, drumSwing: Math.round(pat.swing * 100), drumFill: S.drumFill, drumComp: !!pat.comp, drumHuman: S.drumHuman }; // bpm: 스탠더드는 곡의 빠르기 (12-15 밤)
  }
  // 그루브를 지금 설정으로 (재생 중이면 템포는 다음 코드부터, 드럼은 다음 박부터)
  function applyGroove(g) {
    if (!g || typeof g !== 'object') return false;
    GROOVE_KEYS.forEach((k) => { if (k in g && typeof g[k] === typeof DEFAULTS[k]) S[k] = g[k]; });
    S.bpm = clampNum(S.bpm, 40, 240, DEFAULTS.bpm, true);
    S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
    if (!DR.FILLS.includes(S.drumFill)) S.drumFill = DEFAULTS.drumFill;
    if (!['simple', 'auto'].includes(S.bassStyle)) S.bassStyle = DEFAULTS.bassStyle;
    if (S.drums && !(S.drumVolume > 0)) S.drumVolume = DEFAULTS.drumVolume;
    if (S.click && !(S.clickVol > 0)) S.clickVol = DEFAULTS.clickVol;
    if (g.drumPattern === 'custom' && g.drumCustom) S.drumCustom = DR.normalize(g.drumCustom) || S.drumCustom;
    save();
    fillDrumSelect(); // 없는 패턴(지운 내 패턴)이면 기본 패턴으로
    syncForm();
    syncTop();
    return true;
  }
  const grooveText = () => `${S.bpm} BPM${S.drums && drumPat ? ` · ${drumPat.name}` : ''}`;
  $('bpm').addEventListener('input', () => setBpm($('bpm').value));
  $('tempoDown').addEventListener('click', () => setBpm(S.bpm - 1)); // 슬라이더로 대강, ± 단추로 1씩
  $('tempoUp').addEventListener('click', () => setBpm(S.bpm + 1));
  document.querySelector('.toggles').addEventListener('click', (e) => {
    const b = e.target.closest('.tog');
    if (!b) return;
    const k = b.dataset.key;
    S[k] = !S[k];
    const vk = { chords: 'chordVol', bass: 'bassVol', click: 'clickVol', drums: 'drumVolume', targetSound: 'targetVol', jamSound: 'jamVol' }[k];
    if (vk && S[k] && S[vk] === 0) S[vk] = DEFAULTS[vk]; // 0까지 내려서 끈 파트를 다시 켜면 기본 음량으로
    if (k === 'drums' && S.drums && S.click) S.click = false; // 드럼을 켜면 메트로놈은 끈다 (겹치지 않게. 게이지가 드럼으로 바뀌어 보여서 알리지 않는다)
    if (k === 'targetSound' && S.targetSound && !song.filled) notice('목표음 소리는 목표음을 정한 칸에서 나와요.', 4000);
    save();
    syncTop();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
  });

  /* 잼 파트너가 방금 친 말을 글로 (설정 창의 [방금 들은 말 복사]). 사용자가 집에서 듣고 "이건 별로, 이건 좋다"를 짚을 때 대화에 붙여 넣는다:
   *  소리는 글로 못 옮기니, 어떤 리듬 · 어떤 음이었는지가 있어야 다음 보정의 기준이 된다 (좌표 복사와 같은 생각)
   *  말마다: 시작 마디 · 마디마다의 리듬(여덟 칸, x = 음이 시작하는 칸) · 음(박 자리:음이름, ~는 끈 칸 수) */
  function jamText() {
    const k = jamKeep;
    if (!k) return '';
    const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const SUB = { 0: '', 3: 'e', 6: '&', 9: 'a', 4: '셋2', 8: '셋3' }; // 박 안 자리: 박 머리 · 16분 둘째 · 엇박 · 16분 넷째 · 셋잇단 둘째 · 셋째
    const NL = String.fromCharCode(10);
    const barNo = (abs) => k.bar0 + mod(abs, k.bars) + 1;
    const heard = k.ses.log.filter((p) => p.notes[0].tick <= k.at * 12 + 11).slice(-8);
    if (!heard.length) return '';
    const KIND = { riff: '리듬 리프', melody: '노래하는 말', normal: '보통 말' };
    const lines = heard.map((p, i) => {
      const bars = new Map();
      p.notes.forEach((x) => { const b = Math.floor(x.tick / 48); if (!bars.has(b)) bars.set(b, []); bars.get(b).push(`${mod(Math.floor(x.tick / 12), 4) + 1}${SUB[mod(x.tick, 12)]}:${NAMES[mod(x.midi, 12)]}${Math.floor(x.midi / 12) - 1}${x.len > 6 ? '~' + Math.round((x.len / 6) * 10) / 10 : ''}${artTag(x)}`); });
      const tags = [KIND[p.mode] || p.mode].concat(p.div === 2 ? ['16분으로 달림 (리듬 두 마디가 한 마디)'] : [], p.whole ? ['앞 말을 받아 답함'] : p.motif ? ['앞 말의 첫 마디를 받음'] : [], p.seq.length ? ['앞 마디를 받는 마디가 있음'] : []);
      return [`${i + 1}. ${tags.join(' · ')} · 모양 ${p.shape} · 리듬 ${p.masks.join(' ')}`].concat(mindLine(p), [...bars.entries()].map(([b, ns]) => `   [${barNo(b)}마디] ${ns.join(' ')}`)).join(NL);
    });
    return [`잼 파트너가 방금 친 말 ${heard.length}개 (아래가 최근) — ${k.name} · ${k.key} · ♩${k.bpm}`]
      .concat(lines, ['(리듬: 한 마디 여덟 칸 1 & 2 & 3 & 4 &, x = 음이 시작하는 칸. 꾸밈이 들어가면 음이 더 많다. 음: 박(e = 16분 둘째 · & = 엇박 · a = 16분 넷째 · 셋2 · 셋3 = 셋잇단):음이름, ~숫자 = 끈 길이(8분 칸). js/jam.js · docs/jam.md)']).join(NL);
  }
  $('jamCopy').addEventListener('click', () => {
    const text = jamText();
    if (!text) { notice('복사할 말이 없어요. [잼 파트너]를 켜고 곡을 틀어요.', 4000); return; }
    const done = () => notice('잼 파트너가 방금 친 말을 복사했어요. 대화에 붙여 넣어요.', 3500);
    const fallback = () => { const t = $('jamText'); t.hidden = false; t.value = text; t.focus(); t.select(); notice('아래 칸의 글을 복사해요 (Ctrl+C).', 4000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  });

  // 잼 파트너 켜고 끄기 ([시작] 옆). 치는 중에 켜면 한 마디 안에 치기 시작하고, 끄면 바로 그친다
  $('jamTog').addEventListener('click', () => {
    if (perfOn()) { // 연주자 (12-16 밤, 사용자: "생성 된 이후에 잼파트너를 끄면 음소거 정도 해주고 뒤에 따로 생성을 안하면" → "이번엔 잼파트너 끄고 배경음악만 좋게(?) 연주해보고싶었는데"):
      // 끄면 소리 · 새로 짓기를 멈추고 밴드만 (솔로가 없는 판: 스톱 타임 없음 · 컴핑은 꽉). 지은 것은 지우지 않아서 다시 켜면 그 자리에서 이어서 친다 (지어 둔 것이 없으면 그 자리부터 새로)
      S.jam = !S.jam;
      if (S.jam) { if (!S.jamSound || !(S.jamVol > 0)) { S.jamSound = true; if (!(S.jamVol > 0)) S.jamVol = DEFAULTS.jamVol; } if (!S.compAuto) { S.compAuto = true; syncComp(); } }
      else { jamQueue = []; mindQueue = []; lvQueue = []; phraseNow = null; board.jam(null); board.hand(null); } // 지판 점 · 생각 줄만 비운다 (jamSes는 그대로)
      if (!S.jam && S.jamRecOn) { S.jamRecOn = false; syncRec(); renderTakes(); } // 기록은 잼 파트너를 따라간다 (켜기는 멈춰 있을 때만, 아래 예전 규칙과 같게)
      if (S.jam && !S.jamRecOn && !playing && !starting) { S.jamRecOn = true; syncRec(); renderTakes(); }
      save();
      syncTop();
      syncJamRest();
      syncMind();
      if (S.jam && playing) prepKick(); // 다음 바퀴까지 미리 짓기를 다시
      liveCache = new Map(); liveDrawn = ''; renderTimeline(); renderBoard(viewK); // 악보 띠: 끄면 비우고 켜면 다시
      return;
    }
    S.jam = !S.jam;
    if (S.jam && !S.compAuto) { S.compAuto = true; syncComp(); } // 잼 파트너를 켜면 자동 텐션도 (12-13, 사용자: "잼 파트너가 켜진다면 같이 On 되어야하겠네"). 끌 때는 그대로
    if (!S.jam) { jamSes = null; jamQueue = []; mindQueue = []; lvQueue = []; phraseNow = null; board.jam(null); board.hand(null); }
    // 기록은 잼 파트너를 따라간다 (12-13, 사용자: "잼 파트너가 꺼지면 녹음버튼도 꺼줘"): 끄면 기록도 끄고, 다시 켜면 기록도 켠다 ("기록은 항상 켜져있고")
    if (S.jamRecOn !== S.jam && (!S.jam || (!playing && !starting))) { S.jamRecOn = S.jam; syncRec(); renderTakes(); } // 끄기는 치는 중에도, 켜기는 멈춰 있을 때만 (기록은 시작 전에 켠다)
    save();
    syncTop();
    syncJamRest();
    syncMind(); // 켜고 끈 것은 단추에 보여서 알리지 않는다 (12-10 오후)
  });
  /* 연주자 · 머신 (12-15, 사용자: "머신이냐 연주자냐 두개가 공존해야겠다. 연주자 = 자동 이야 사용자가 의도하고싶다면 사전설정 ( 돌리기 처럼 ) 주문서를 내야지만 그런게 가능한거고
   *  머신 = 사용자의 세팅 / 머신모드에서는 음악적인건 좀 차치하고 내가 16분음표 프레이즈 위주로 듣고싶다 거기서 골라서 쓰고싶다 이런거면 좋을것같은데?" → "응 연주자 머신 그렇게 좋아").
   *  [잼 파트너] 옆 두 칸. 치는 중에 바꾸면 그 자리에서 다시 시작한다 (판 · 미리 지은 것을 새로) */
  function syncPerf() {
    $('perfSeg').querySelectorAll('[data-perf]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.perf === S.perf)));
    $('perfSeg').hidden = machineGone(); // 머신은 휴지통 (12-16 밤): 늘 연주자
    syncDials(); // 리듬 칸: 연주자면 흐리게 (연주자가 정한다)
  }
  $('perfSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-perf]');
    if (!b || b.dataset.perf === S.perf) return;
    if (e.detail) b.blur();
    S.perf = b.dataset.perf;
    save();
    syncPerf();
    renderTakes(); // '다음' 칸: 연주자면 다음 판, 머신이면 흐리게 (쌓인 테이크는 기록한 모드의 모양 그대로, 이어 기록할 때 바뀐다)
    if (playing) { const at = viewK; stop(); play({ countIn: false, from: at }); }
  });
  /* 연주자 모드 한 번에 (12-15 저녁, 사용자: "연주자모드 버튼을 따로 놔줘 다 원클릭으로. 내가 잘 세팅되어있는 상태에서 테스트하는지도 모르겠네"):
   *  [연주자 | 머신] 앞 단추. 누르면 아래 것을 다 맞추고 시작한다. 다 맞게 켜져 있으면 금색, 그 차림으로 치는 중이면 ■(누르면 멈춤).
   *  하나라도 다르면(드럼을 껐다 · 머신 · 구간을 골랐다 …) 흐리고, 단추 설명에 무엇이 다른지. 손 자리 · 타겟음 · 음색 같은 내 취향은 건드리지 않는다 */
  const PERF_READY = [
    ['연주자', () => perfOn(), () => { S.perf = 'player'; }],
    ['잼 파트너 (주문서대로)', () => !!S.jam === (S.perfJam !== 'none'), () => { S.jam = S.perfJam !== 'none'; if (S.jam && !S.compAuto) { S.compAuto = true; syncComp(); } if (!playing && !starting) S.jamRecOn = S.jam; }], // 같이면 [잼 파트너] 단추와 같이 자동 텐션 · 기록도 켠다 · 반주만이면 끈다 (12-16 밤)
    ['드럼', () => !!S.drums && S.drumVolume > 0, () => { S.drums = true; S.click = false; S.rhythmKind = 'drums'; if (!(S.drumVolume > 0)) S.drumVolume = DEFAULTS.drumVolume; }],
    ['베이스 (드럼 따라)', () => !!S.bass && S.bassVol > 0 && S.bassStyle === 'auto', () => { S.bass = true; S.bassStyle = 'auto'; if (!(S.bassVol > 0)) S.bassVol = DEFAULTS.bassVol; }],
    ['코드 (드럼 따라)', () => !!S.chords && S.chordVol > 0 && S.chordStyle === 'auto', () => { S.chords = true; S.chordStyle = 'auto'; compBar = null; if (!(S.chordVol > 0)) S.chordVol = DEFAULTS.chordVol; }],
    ['장면 바꾸기', () => !!S.bandScenes, () => { S.bandScenes = true; }],
    ['드럼 사람처럼', () => !!S.drumHuman, () => { S.drumHuman = true; }],
    ['말투 바꾸기', () => !!S.jamStyles, () => { S.jamStyles = true; jamSes = null; }],
    ['전체 반복', () => !rangeSpan() && S.repeat !== 'once', () => { if (rangeSpan()) setRange(null, { quiet: true, restart: false }); if (S.repeat !== 'all') S.repeat = 'all'; }],
    ['편집 닫기', () => !isLine() && !tuneOn(), () => { if (tuneOn()) setMel(false); if (isLine()) setPanel(false); }],
  ];
  const perfMissing = () => PERF_READY.filter((x) => !x[1]());
  function syncPerfGo() {
    const b = $('perfGo');
    if (!b) return; // 예전 index.html이 캐시에 남아 있으면 (Pages는 10분 캐시) 단추가 없다
    const miss = perfMissing();
    const ready = !miss.length;
    const live = playing || starting; // 치는 중이면 ■ (누르면 멈춤)
    b.classList.toggle('is-ready', ready);
    b.classList.toggle('is-live', live);
    b.title = live ? '연주자 모드로 치는 중이에요. 누르면 멈춰요'
      : ready ? '연주자 모드 준비됐어요 (밴드 · 잼 파트너 · 장면이 다 켜져 있어요). 누르면 시작해요'
        : `누르면 연주자 모드에 맞게 다 켜고 시작해요. 지금 다른 것: ${miss.map((x) => x[0]).join(' · ')}`;
    b.setAttribute('aria-label', live ? '연주자 모드 멈추기' : '연주자 모드로 시작');
  }
  // 설정이 바뀔 때마다 (save) 한 번에 모아서 다시 본다
  function perfGoQueue() {
    if (perfGoQueue.p) return;
    perfGoQueue.p = true;
    queueMicrotask(() => { perfGoQueue.p = false; syncPerfGo(); });
  }
  /* 주문서 (12-16 밤, 사용자: "아예 주문서에서 시작하는거로 하면 어떨까" → "연주자모드 단추 누를 때 뜨자"): [연주자 모드]를 누르면 먼저 주문서.
   *  말투 · 첫 바퀴 테마 · 첫 판의 줄거리 · 세기 · 빠르기를 고르고 [시작]이면 연주자에 맞게 다 켜고 친다 (perfStart). 고른 것은 S에 남아 다음에도 그대로 */
  const ORDER_STORIES = [['auto', '맡기기', '판마다 줄거리를 공부한 비율로 골라요 (실제 솔로: 산 45% · 쌓아 올리기 25% …)'], ['arch', '산', '잔잔 → 쌓기 → 꼭대기 → 내려놓기'], ['build', '쌓아 올리기', '잔잔 → 쌓기 → 꼭대기 (내려놓지 않고 다음 판으로)'], ['hot', '처음부터 뜨겁게', '꼭대기 → 조금 → 내려놓기 → 잔잔'], ['waves', '파도', '조금 → 꼭대기 → 잔잔 → 쌓기 → 꼭대기 → 내려놓기']];
  const HEAT_MUL = { '-1': { calm: 2.5, rebuild: 1.2, waves: 0.7, hot: 0.25, plateau: 0.35 }, 1: { hot: 2.2, plateau: 2, waves: 1.3, calm: 0.25, rebuild: 0.7 } }; // 세기: 줄거리를 고르는 무게에 곱한다
  function perfStoryMul() { // 공부 8차의 줄거리 무게 × 주문서의 세기
    const base = ((studyNow() || { rules: {} }).rules.arrange || {}).storyMul || null;
    const h = HEAT_MUL[String(S.perfHeat)] || null;
    if (!h) return base;
    const o = Object.assign({}, base || {});
    Object.keys(h).forEach((k) => { o[k] = (o[k] == null ? 1 : o[k]) * h[k]; });
    return o;
  }
  function renderOrder() {
    const seg = (id, list, cur, attr) => { $(id).innerHTML = list.map(([v, name, title]) => `<button type="button" data-${attr}="${esc(String(v))}" aria-pressed="${String(v) === String(cur)}"${title ? ` title="${esc(title)}"` : ''}>${esc(name)}</button>`).join(''); };
    $('odSong').textContent = song && song.barsTotal ? `${songName()} · ${keyLabel(song.key)}` : '';
    const none = S.perfJam === 'none';
    $('odJam').querySelectorAll('[data-jam]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.jam === 'none') === none)));
    $('odJamHint').textContent = none ? '밴드만 쳐요 (내가 솔로). 솔로가 없는 판이라 스톱 타임 · 기타 나서기 없이, 컴핑은 비켜 주지 않고 꽉' : '잼 파트너가 솔로하고 밴드가 받쳐요. 치는 중에 [잼 파트너]로 끄고 켤 수 있어요 (지은 것은 그대로)';
    const fr = (S.perfEngine === 'friend' || S.perfEngine === 'skel') && !!TT.friend;
    seg('odEngine', [['jam', '지금', '지금까지의 잼 파트너'], ['friend', '코드톤 친구 (새것)', '레시피 책으로 새로 짓는 잼 파트너'], ['skel', '뼈대만', '코드톤 친구가 지은 말에서 반 마디마다 뼈대 음 하나만 (줄기가 들리는지 들어 보기용)']], fr ? S.perfEngine : 'jam', 'engine');
    $('odEngine').classList.toggle('off', none || !TT.friend);
    $('odEngineHint').textContent = S.perfEngine === 'skel' && fr ? '들어 보기용: 코드톤 친구가 지은 말에서 반 마디마다 뼈대 음 하나만 쳐요 (줄기가 들리는지 · 기초 없이 쌓는 느낌이 뼈대에서 오는지 보려고)' : fr ? '새 엔진 3판: 숨 · 리듬 사슬 · 착지 먼저 · 판 따르기(리듬 단계 · 음역 · 밴드와 같이 앉기 · 스톱 브레이크) · 끝맺음 · 새 낱말 셋 · 첫 바퀴 테마 (말투는 아직 안 따라요)' : '지금까지의 잼 파트너 (말투 · 테마 · 배운 것 다)';
    $('odVoice').classList.toggle('off', none || fr);
    $('odHead').classList.toggle('off', none);
    const vs = TT.study && TT.study.VOICES ? TT.study.VOICES : [{ id: 'bebop', name: '비밥', title: '' }];
    seg('odVoice', vs.map((v) => [v.id, v.name, v.title]), ['swing', 'mix'].includes(S.perfVoice) ? S.perfVoice : 'bebop', 'voice');
    $('odVoiceHint').textContent = S.perfVoice === 'swing' ? '스윙 시대(1930 ~ 40년대) 노랫말: 장코드는 6도 소리 · 블루 노트 · 뜀이 많고 반음 접근은 덜' : S.perfVoice === 'mix' ? '말마다 비밥 · 스윙 가운데 하나로 (반반): 한 연주자가 두 어휘를 다 쓰는 느낌' : '지금까지 배운 것 다: 반음 접근 · 긴 8분 줄이 짙은 비밥 이후 노랫말';
    const std = stdTheme();
    const headOk = !!std && S.jamTheme;
    $('odHead').querySelectorAll('[data-head]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.head === '1') === (S.perfHead !== false))));
    $('odHead').classList.toggle('off', !headOk || none);
    $('odHeadHint').textContent = headOk ? '첫 바퀴는 잼 파트너가 이 곡의 멜로디를 그대로 치고, 둘째 바퀴부터 솔로해요'
      : !S.jamTheme ? '설정에서 [곡에 멜로디가 있으면 테마와 섞어 치기]가 꺼져 있어요'
        : song && song.std ? '이 곡의 테마(멜로디)가 이 컴퓨터에 없어요 (처음부터 솔로)' : '테마가 있는 스탠더드에서만 (곡 고르기 → 추천곡 · 스탠더드)';
    seg('odStory', ORDER_STORIES, S.perfStory || 'auto', 'story');
    const st = ORDER_STORIES.find((x) => x[0] === (S.perfStory || 'auto'));
    $('odStoryHint').textContent = `${st ? st[2] : ''}${S.perfStory && S.perfStory !== 'auto' ? ' · 첫 판만 (그다음 판은 이어서 알아서)' : ''}`;
    $('odHeat').querySelectorAll('[data-heat]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.heat) === (S.perfHeat || 0))));
    $('odHeatHint').textContent = S.perfHeat < 0 ? '잔잔한 줄거리를 더 자주 · 리듬도 한 칸 낮게 (8분 아래로는 안 내려가요)' : S.perfHeat > 0 ? '뜨거운 줄거리(처음부터 뜨겁게 · 꼭대기에서 버티기)를 더 자주 · 리듬도 한 칸 높게' : '공부한 비율 그대로';
    const rb = recoBpm();
    $('odBpmReco').textContent = rb ? `추천 ${rb}` : '추천 없음';
    $('odBpmReco').setAttribute('aria-pressed', String(!!S.perfBpmReco && !!rb));
    $('odBpmReco').closest('.seg-btns').classList.toggle('off', !rb);
    $('odBpm').textContent = `${orderBpm()} BPM`;
    $('odBpmHint').textContent = `${S.perfBpmReco && rb ? '곡에 맞는 빠르기' : rb ? '직접 정함 ([추천]을 누르면 돌아가요)' : '이 곡은 추천 빠르기가 없어요'} · 치는 중에 위쪽 템포를 바꿔도 잼 파트너 · 밴드는 이 빠르기로 지어요 (소리 빠르기만 바뀜)`;
  }
  function openOrder() {
    renderOrder();
    $('orderDlg').showModal();
    $('odGo').focus({ preventScroll: true });
  }
  $('odJam').addEventListener('click', (e) => { const b = e.target.closest('[data-jam]'); if (!b) return; S.perfJam = b.dataset.jam === 'none' ? 'none' : 'with'; save(); renderOrder(); });
  $('odEngine').addEventListener('click', (e) => { const b = e.target.closest('[data-engine]'); if (!b) return; S.perfEngine = ['friend', 'skel'].includes(b.dataset.engine) ? b.dataset.engine : 'jam'; jamSes = null; save(); renderOrder(); });
  $('odVoice').addEventListener('click', (e) => { const b = e.target.closest('[data-voice]'); if (!b) return; S.perfVoice = b.dataset.voice; save(); renderOrder(); });
  $('odHead').addEventListener('click', (e) => { const b = e.target.closest('[data-head]'); if (!b) return; S.perfHead = b.dataset.head === '1'; save(); renderOrder(); });
  $('odStory').addEventListener('click', (e) => { const b = e.target.closest('[data-story]'); if (!b) return; S.perfStory = b.dataset.story; save(); renderOrder(); });
  $('odHeat').addEventListener('click', (e) => { const b = e.target.closest('[data-heat]'); if (!b) return; S.perfHeat = Number(b.dataset.heat) || 0; save(); renderOrder(); });
  $('odBpmReco').addEventListener('click', () => { if (!recoBpm()) return; S.perfBpmReco = true; save(); renderOrder(); });
  const odBpmBy = (d) => { S.perfBpm = clampNum(orderBpm() + d, 40, 240, 120, true); S.perfBpmReco = false; save(); renderOrder(); };
  $('odBpmDn').addEventListener('click', () => odBpmBy(-4));
  $('odBpmUp').addEventListener('click', () => odBpmBy(4));
  $('odCancel').addEventListener('click', () => $('orderDlg').close());
  $('odClose').addEventListener('click', () => $('orderDlg').close());
  $('odGo').addEventListener('click', () => { $('orderDlg').close(); perfStart(); });
  if ($('perfGo')) $('perfGo').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    if (playing || starting) { stop(); syncPerfGo(); return; } // 치는 중이면 늘 멈춘다 (치는 중에 [잼 파트너]를 끄고 켜도: 12-16 밤)
    openOrder();
  });
  function perfStart() {
    setBpm(orderBpm()); // 주문서의 빠르기로 시작 (치는 중에 위쪽 템포를 바꾸면 소리 빠르기만)
    if (S.perfJam !== 'none' && (!S.jamSound || !(S.jamVol > 0))) { S.jamSound = true; if (!(S.jamVol > 0)) S.jamVol = DEFAULTS.jamVol; syncTop(); } // 주문서로 '같이' 시작하면 잼 파트너 소리도
    const miss = perfMissing();
    miss.forEach((x) => x[2]());
    if (miss.length) {
      save();
      syncTop(); syncForm(); syncPerf(); syncRec(); syncJamRest(); syncMind(); renderRepeat(); renderTakes();
      if ($('bandScenes')) $('bandScenes').checked = !!S.bandScenes;
      grooveTouched(); // 드럼 · 베이스 · 코드 리듬은 곡의 그루브에도
    }
    if (playing) { const at = viewK; stop(); play({ countIn: false, from: at }); } // 바꾼 것이 있으면 그 자리에서 새로 (판 · 미리 지은 것도 새로)
    else if (!starting) play();
    syncPerfGo();
  }
  perfGoQueue(); // 처음 모습 (재생 상태 변수가 선언된 뒤에 본다)

  /* 잼 파트너의 생각 (12-10 오후, 사용자: "잼 파트너의 머릿속을 좀 보여 주는 거야. 잼 파트너가 이 멜로디를 재생할 땐 이런 생각을 갖고 있군 (기계적이어도 돼)
   *  … 귀로만 모니터링하면 그거 그거..! 할 수밖에 없으니까"). 악보 아래 한 줄: 말이 울리기 시작하면 그 말을 지을 때 머신이 정한 것(말투 · 갈래 · 모양 · 겨냥 · 들어가는 법 · 주법)을,
   *  말이 끝나면 흐리게 남긴다. 잼 파트너를 켜 두면 멈춰 있어도 자리를 지킨다 (치기 시작하고 멈출 때 지판이 위아래로 밀리지 않게). 글은 jam.js의 describe */
  let mindQueue = []; // [{ t(말이 울리기 시작하는 시각), end(끝나는 시각), id(log의 말), ses }]
  let mindShown = null; // { end, rest }
  let phraseNow = null; // 지금 울리는 말 { end, hand, rest }: 끝나면 생각 줄 · 손 자리를 흐리게
  /* 잼 파트너 게이지 (12-10 밤): 잼 파트너를 켜 두면 생각 줄 아래에 나온다. 움직이면 다음 말부터 달라진다 (잼을 새로 시작하지 않는다).
   *  말투 비율은 셋이 100%를 나눠 먹는다: 하나를 움직이면 나머지 둘이 제 비율대로 줄고 는다. [곡 보고 알아서]면 예전처럼 곡을 보고 뽑는다 */
  function syncDials() {
    // 잼 줄은 프리에서 늘 (12-13, 사용자: "UI가 없다가 갑자기 나타나는거는 말자" · "그래야 갑자기 이동되는 느낌이 없어 밀려나고이런느낌이 있어 지금"). 잼 파트너를 끄면 흐리게
    $('jamDials').hidden = !JAM; // 작곡 패널을 열어도 잼 줄은 그대로 (12-13)
    $('jamDials').classList.toggle('off', !S.jam);
    const gone = inTrash('jam-dials'); // 게이지는 휴지통에: [습관 박물관]만 남는다
    $('jamDials').querySelectorAll(':scope > :not(#jdHoldWrap):not(#viewWrap):not(#jdRecWrap):not(#jdTgtWrap):not(#jdRowTitle):not(#jdSentWrap):not(#jdDenseWrap):not(#jdDenseAuto)').forEach((el) => { el.hidden = gone; }); // 간단 ↔ 복잡은 휴지통에서 꺼냄 (12-13)
    ['jdSentWrap', 'jdDenseWrap', 'jdDenseAuto'].forEach((id) => { if ($(id)) $(id).hidden = inTrash('live-gauges'); }); // 단어 ↔ 문장 · 간단 ↔ 복잡 · 자동은 휴지통 (12-16 밤: 주문서로)
    $('perfSeg').hidden = machineGone(); // 머신은 휴지통 (12-16 밤)
    $('jdHold').querySelectorAll('[data-hand]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hand === handNow())));
    $('jdShape').classList.toggle('off', S.jamHold === 'free'); // 자유면 흐리게 (숨기면 옆 단추가 밀린다, 12-13)
    $('jdShape').querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === S.jamHoldShape)));
    holdBand();
    { const i = stepIdx(DENSE_STEPS, S.jamDense); const g = $('jdDense'); g.value = String(i); g.style.setProperty('--p', `${(i / (DENSE_STEPS.length - 1)) * 100}%`); g.setAttribute('aria-valuetext', DENSE_STEPS[i].name); $('jdDenseN').textContent = S.jamDenseAuto ? '자동' : DENSE_STEPS[i].name; $('jdDenseAuto').setAttribute('aria-pressed', String(!!S.jamDenseAuto)); $('jdDenseWrap').title = `간단 ↔ 복잡: ${DENSE_STEPS[i].name}${DENSE_STEPS[i].rec ? ' (추천)' : ''} — ${DENSE_STEPS[i].hint}${JAM && JAM.levelBase ? ` · 지금 ${S.bpm} BPM에서 말마다 ${JAM.levelBase(i, S.bpm).map((w, k) => `${JAM.LEVEL_NAMES[k]} ${Math.round(w)}`).join(' · ')}%` : ''}. 더블클릭하면 추천 칸으로`;
      // 연주자 모드 (12-15): 리듬 칸은 연주자가 판을 따라 정한다 — 게이지는 흐리게, 손잡이는 연주자가 지금 치는 자리로 저절로 움직인다 (머신으로 바꾸면 손으로)
      const pf = perfOn(); g.disabled = pf; $('jdDenseAuto').disabled = pf; $('jdDenseWrap').classList.toggle('is-perf', pf);
      if (pf) { $('jdDenseN').textContent = '연주자'; $('jdDenseWrap').title = '연주자 모드: 리듬(2분 · 4분 · 8분 · 셋잇단 · 16분)은 연주자가 판(줄거리)을 따라 정해요. 손잡이가 지금 치는 자리로 저절로 움직여요. 손으로 정하려면 위쪽 [머신]으로'; } } // 두꺼운 게이지 · 칸
    $('jdOut').value = String(S.jamOut);
    $('jdSeq').value = String(S.jamSeq);
    $('jdSeqT').textContent = `${Math.round(S.jamSeq * 100)}%`;
    const m = S.jamMix || { bebop: 1, melody: 1, blues: 1 };
    const sum = m.bebop + m.melody + m.blues;
    [['bebop', 'jdMixBT'], ['melody', 'jdMixMT'], ['blues', 'jdMixLT']].forEach(([k, id]) => {
      const v = Math.round((100 * m[k]) / sum);
      const r = $('jdMix').querySelector(`[data-mix="${k}"]`);
      if (document.activeElement !== r) r.value = String(v);
      $(id).textContent = S.jamMix ? `${v}%` : '';
    });
    $('jdMix').classList.toggle('is-auto', !S.jamMix);
    $('jdMix').classList.toggle('is-off', !S.jamStyles);
    $('jdAuto').setAttribute('aria-pressed', String(!S.jamMix));
    $('jdReset').disabled = S.jamDense === 0.5 && S.jamOut === 0.5;
  }
  /* 손 자리 고정 (12-12, 사용자: "파트너의 손자리가 대충어디가있는지 보여주는거 고정할수가 있으려나? 지금은 자유모드, 고정모드하면 내가 드래그해서 자리를 옮길 수있어"):
   *  [자유 · 기준 · 느슨 · 꽉] (사용자가 낸 다섯 단계에서 1 · 2번을 합쳤다: 네 프렛만으로는 줄 사이마다 반음이 비어서). 박스는 네 프렛 네모 (대각선 아님).
   *  자유가 아니면 지판의 손 자리 띠가 늘 박스 자리에 있고 (치는 중이 아니면 흐리게), 띠를 좌우로 끌면 한 프렛씩 옮겨진다. 잼 파트너는 다음 말부터 그 자리로 (jam.js boxOf) */
  // 잼 파트너를 꺼도 (12-15 밤, 사용자: "잼파트너 아닐때도 손 자리 활성화해줘 잼 파트너 꺼놓고 혼자 할떄도 내 박스위치 보면서 하려고!"): 지판의 박스 띠 · 폼 테두리 · 끌어 옮기기가 그대로
  const holdOn = () => !!JAM && S.jamHold !== 'free' && !isLine();
  const holdBox = () => S.jamHoldShape === 'box'; // 네 프렛 박스 (아니면 1번 폼)
  const holdZone = () => ({ lo: S.jamHoldLo, hi: S.jamHoldLo + 3 });
  // 1번 폼 (12-12 밤): 곡의 키를 따라 정해지는 칸들 (jam.js formOf: cells 음높이 → 자리 · wide ♭까지의 음높이 · rows 테두리)
  const holdForm = () => (holdBox() || !song ? null : JAM.formOf({ mode: S.jamHold, shape: S.jamHoldShape }, song.key));
  // 박스(네 프렛) · 1번 폼 안에서 나는 음높이들 · 그 음의 안 자리 (박스 안에 같은 음높이는 한 자리뿐: 이웃 줄은 4도라 네 프렛 안에서 겹치지 않는다. 1번 폼도 ♭까지 음마다 한 자리)
  const holdMidi = () => { const f = holdForm(); if (f) return f.wide; const m = new Set(); for (let s = 1; s <= 6; s++) for (let fr = S.jamHoldLo; fr <= S.jamHoldLo + 3; fr++) m.add(FB.midiAt(s, fr)); return m; };
  const holdInside = (p) => { const f = holdForm(); if (!f) return p.fret >= S.jamHoldLo && p.fret <= S.jamHoldLo + 3; const c = f.cells.get(FB.midiAt(p.string, p.fret)); return !!c && c.string === p.string && c.fret === p.fret; };
  const holdPlace = (midi, p) => {
    if (!p || holdInside(p)) return p;
    const f = holdForm();
    if (f) { const c = f.cells.get(midi); return c ? { string: c.string, fret: c.fret } : p; }
    for (let s = 1; s <= 6; s++) { const fr = midi - FB.TUNING[s - 1]; if (fr >= S.jamHoldLo && fr <= S.jamHoldLo + 3) return { string: s, fret: fr }; }
    return p;
  };
  /* 1번 폼의 지금 조각 (12-12 밤, 사용자: "대략적인 손위치를 그 도~시로 약하게 조각내서 표시해줄래? 그건 따라다닐 수 있겠다"):
   *  말마다 jam.js가 정한 조각(hand.unit: 음이 가장 많이 든 한 옥타브)을 옅게. 박스 모양 · 자유면 지운다 */
  function holdPieceShow(cur, nxt, state) {
    const f = holdOn() ? holdForm() : null;
    const rowsOf = (u) => { const x = f && u != null ? f.units.find((y) => y.u === u) : null; return x ? { rows: x.rows } : null; };
    board.piece(rowsOf(cur), state);
    board.pieceNext(nxt != null && nxt !== cur ? rowsOf(nxt) : null);
  }
  let holdShown = null; // 지판 점을 박스 · 폼에 맞춰 마지막으로 그린 상태 (바뀌면 다시 그린다)
  function holdBand() {
    if (holdOn()) board.hand(holdBox() ? holdZone() : null, !S.jam || (playing && phraseNow && !phraseNow.rest) ? 'on' : 'rest'); // 1번 폼이면 띠 대신 폼 테두리 (renderBoard). 잼 파트너를 껐으면 내 박스라 늘 또렷하게
    else if (playing && S.jamHand && phraseNow && phraseNow.hand) board.hand(phraseNow.hand, phraseNow.rest ? 'rest' : 'on'); // 자유로 돌리면 파트너의 손을 다시 따라간다
    else board.hand(null);
    if (!holdOn() || holdBox()) { board.piece(null); board.pieceNext(null); } // 1번 폼이 아니게 되면 조각을 지운다 (1번 폼이면 frame이 음마다 고친다)
    const sig = holdOn() ? `${S.jamHold}|${S.jamHoldShape}|${S.jamHoldLo}|${song ? song.key.pc + song.key.mode : ''}` : null;
    if (sig !== holdShown) { holdShown = sig; if (song) renderBoard(viewK); } // 박스 밖의 같은 음 자리를 빼고 · 폼 테두리를 그리기 (옮기거나 바꾸거나 켜고 끌 때)
  }
  /* 손 자리를 바꾸면 (12-16 밤, 사용자: "손자리 6줄폼에서 5줄폼으로 서로 실시간에서 바뀌면 모양상의 제한이 안되는거 같아"): 손 자리는 보이기만이라 미리 지은 줄은 되감지 않는데,
   *  그 줄의 지판 자리 · 폼 조각도 예전 손 자리대로 남아 있었다. 아직 안 친 음의 자리만 새 손 자리로 다시 짚는다 (음은 그대로, jam.js replace) */
  function handReplace() {
    if (playing && jamSes && jamSes.replace && perfOn()) jamSes.replace((sched.rel0 + Math.max(0, sched.beat) + 1) * 12);
    placeGen++;
    liveCache = new Map();
    liveDrawn = '';
    liveRefresh();
  }
  $('jdShape').addEventListener('click', (e) => {
    const b = e.target.closest('[data-shape]');
    if (!b || b.dataset.shape === S.jamHoldShape) return;
    if (e.detail) b.blur();
    S.jamHoldShape = b.dataset.shape;
    save();
    syncDials();
    handReplace();
  });
  // 손 자리 네 가지 (12-13): 자유 · 박스(= 기준 + 박스) · 6줄 폼 · 5줄 폼(= 느슨 + 폼). 속 값(jamHold · jamHoldShape)은 그대로 쓴다
  const HAND_SET = { free: ['free', null], box: ['guide', 'box'], '1-1': ['loose', '1-1'], '1-2': ['loose', '1-2'] };
  function handNow() { return S.jamHold === 'free' ? 'free' : S.jamHoldShape === 'box' ? 'box' : S.jamHoldShape; }
  $('jdHold').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hand]');
    if (!b || b.dataset.hand === handNow()) return;
    if (e.detail) b.blur();
    const [hold, shape] = HAND_SET[b.dataset.hand];
    S.jamHold = hold;
    if (shape) S.jamHoldShape = shape;
    compBoxToHand(); // 컴핑 박스도 그 손 자리로 붙인다
    save();
    handReplace();
    shapeDest = null; // 저장할 곳은 새 손 자리 모양으로 (고치던 자리도 다시)
    if (shapeOpen && shapeSel != null) { const q = selGroup(); if (q) shapeDraft = draftOf(q); renderBoard(viewK); }
    syncDials();
    syncShape();
  });
  /* 손 자리를 바꾸면 컴핑 박스도 그 자리로 (12-13, 사용자: "6줄폼 5줄폼 있잖아 걔량 박스로 자리잡기 초기 세팅값이랑 붙혀줄 수 있어? 그니까 일단 줄 폼을 바꾸면 박스도 해당 위치로 일단 붙히는거야"):
   *  6줄 · 5줄 폼이면 폼이 시작하는 도(6번줄 · 5번줄) 한 프렛 아래부터 네 프렛, 잼 파트너 박스면 그 박스 자리. 그다음은 끌어서 옮기면 된다 (붙이는 건 바꿀 때 한 번) */
  function compBoxToHand() {
    if (S.jamHold === 'free' || !song || !JAM) return;
    let lo = null;
    if (S.jamHoldShape === 'box') lo = S.jamHoldLo;
    else {
      const f = JAM.formOf({ mode: S.jamHold, shape: S.jamHoldShape }, song.key);
      if (!f || !f.rows || !f.rows.length) return;
      const s0 = S.jamHoldShape === '1-2' ? 5 : 6; // 폼이 시작하는 줄의 도(f.T) 자리에 검지 다음 손가락이 오게: 6줄 폼 C면 6번줄 8프렛 → 7 ~ 10프렛
      const root = f.T - FB.midiAt(s0, 0);
      lo = Math.max(1, Math.min(FB.MAX_FRET - 3, root - 1));
    }
    if (lo != null && lo !== S.compBoxLo) { S.compBoxLo = lo; renderBoard(viewK); }
  }
  function compBoxOn() { return S.compShow && !shapeOpen && S.voicings.length > 0 && S.compBox && !!song && !isEmpty(); } // 함수 선언: renderBoard가 먼저 부를 수 있다
  const compHit = (e) => { if (!compBoxOn() || labEdit || tuneOn()) return null; const f = board.fretAt(e.clientX, e.clientY); return f != null && f >= S.compBoxLo && f <= S.compBoxLo + 3 ? f : null; };
  let holdDrag = null; // 띠를 끄는 중 { grab: 띠 안에서 잡은 자리(0~3), moved }
  const holdHit = (e) => { if (!holdOn() || !holdBox() || labEdit || tuneOn()) return null; const f = board.fretAt(e.clientX, e.clientY); return f != null && f >= S.jamHoldLo && f <= S.jamHoldLo + 3 ? f : null; };
  $('board').addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    let f = holdHit(e);
    let comp = false;
    if (f == null) { f = compHit(e); comp = f != null; } // 잼 파트너 박스가 먼저, 아니면 컴핑 손 박스
    if (f == null) return;
    holdDrag = { grab: f - (comp ? S.compBoxLo : S.jamHoldLo), moved: false, comp };
    try { $('board').setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 끌 수는 있다 */ }
    $('board').classList.add('hold-dragging');
    e.preventDefault();
  });
  $('board').addEventListener('pointermove', (e) => {
    if (!holdDrag) { $('board').classList.toggle('hold-grab', holdHit(e) != null || compHit(e) != null); return; }
    const f = board.fretAt(e.clientX, e.clientY, true);
    if (f == null) return;
    const lo = Math.max(1, Math.min(FB.MAX_FRET - 3, f - holdDrag.grab));
    if (holdDrag.comp) { if (lo === S.compBoxLo) return; S.compBoxLo = lo; holdDrag.moved = true; renderBoard(viewK); return; } // 컴핑: 리딩이 박스 자리로 다시 고른다
    if (lo === S.jamHoldLo) return;
    S.jamHoldLo = lo;
    holdDrag.moved = true;
    holdBand();
  });
  const holdDragEnd = () => { if (!holdDrag) return; const moved = holdDrag.moved; const comp = holdDrag.comp; holdDrag = null; $('board').classList.remove('hold-dragging'); if (moved) { save(); if (!comp) handReplace(); } };
  $('board').addEventListener('pointerup', holdDragEnd);
  $('board').addEventListener('pointercancel', holdDragEnd);
  $('board').addEventListener('pointerleave', () => { if (!holdDrag) $('board').classList.remove('hold-grab'); });
  $('jdDense').addEventListener('dblclick', () => { S.jamDense = recV(DENSE_STEPS); save(); syncDials(); }); // 추천 칸으로
  $('jdDense').addEventListener('input', () => { S.jamDense = DENSE_STEPS[clampNum($('jdDense').value, 0, DENSE_STEPS.length - 1, 2, true)].v; S.jamDenseAuto = false; save(); syncDials(); }); // 손으로 옮기면 자동은 끈다
  $('jdDenseAuto').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.jamDenseAuto = !S.jamDenseAuto; save(); syncDials(); });
  // 자동이면 게이지 손잡이가 지금 마디의 자리로 저절로 움직인다 (잼 파트너가 쓰는 것과 같은 곡선: jam.js autoLevelPos)
  /* 연주자 (12-15 저녁, 사용자: "아직도 자동에서 간단복합게이지가 왔다갔다하는데"): 손잡이 = 지금 울리는 말의 리듬 (2분 · 4분 · 8분 · 셋잇단 · 16분 = 칸 0 ~ 4).
   *  말이 바뀔 때만 한 칸씩 움직인다 (예전엔 마디마다 판의 기타 세기로 미끄러졌고, 잼 파트너는 거기에 장면의 기울기를 더해 주사위로 뽑아서 들리는 것과 달랐다).
   *  첫 말이 울리기 전에는 판이 정한 첫 칸 */
  let lvQueue = []; // [{ t 말이 울리기 시작하는 시각, L 그 말의 리듬 }]
  let lvShown = false;
  function denseAutoShow(bar) {
    if (!(S.jamDenseAuto || perfOn()) || !JAM || !JAM.autoLevelPos) return; // 연주자 모드면 판이 정한 기타의 세기를 보여 준다 (12-15)
    let pos;
    if (perfOn()) {
      if (lvShown) return;
      const pb = perfBar(bar);
      if (!pb || !pb.rhythm) return;
      pos = pb.rhythm.R;
    } else { const c = condAt(bar); pos = c ? 2 + 1.5 * c.G : JAM.autoLevelPos(bar); } // 머신 · 자동: 지휘가 정한 기타의 세기 (12-15: 기타가 나설 때는 밴드보다 한 마디 앞)
    densePosShow(pos);
  }
  function densePosShow(pos) {
    const g = $('jdDense');
    g.value = String(Math.round(pos));
    g.style.setProperty('--p', `${(pos / (DENSE_STEPS.length - 1)) * 100}%`);
  }
  $('jdOut').addEventListener('input', () => { S.jamOut = clampNum($('jdOut').value, 0, 1, 0.5); save(); syncDials(); });
  $('jdSeq').addEventListener('input', () => { S.jamSeq = clampNum($('jdSeq').value, 0, 1, 0); save(); syncDials(); });
  $('jdReset').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.jamDense = 0.5; S.jamOut = 0.5; save(); syncDials(); });
  $('jdAuto').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.jamMix = S.jamMix ? null : { bebop: 1 / 3, melody: 1 / 3, blues: 1 / 3 }; save(); syncDials(); });
  $('jdMix').addEventListener('input', (e) => {
    const k = e.target.dataset && e.target.dataset.mix;
    if (!k) return;
    const m = S.jamMix || { bebop: 1 / 3, melody: 1 / 3, blues: 1 / 3 };
    const v = clampNum(e.target.value, 0, 100, 33) / 100;
    const rest = ['bebop', 'melody', 'blues'].filter((x) => x !== k);
    const rs = m[rest[0]] + m[rest[1]];
    const next = { [k]: v };
    rest.forEach((x) => { next[x] = rs > 0 ? ((1 - v) * m[x]) / rs : (1 - v) / 2; }); // 나머지 둘이 제 비율대로 나눠 먹는다
    S.jamMix = next;
    if (!S.jamStyles) { S.jamStyles = true; $('jamStyles').checked = true; jamSes = null; } // 말투가 꺼져 있었으면 켠다
    save();
    syncDials();
  });
  /* 습관 박물관 (12-10 밤, 사용자: "습관 박물관이 필요할 것 같은데. 그냥 톡 누르면 어떤 느낌인지 알려 주는"):
   *  습관을 누르면 지금 보고 있는 칸의 코드 위에서 예시(jam.js demo)를 8분음표로 들려주고, 음을 글로 적는다. 시퀀스 습관은 [쓰기]를 꺼서 뺄 수 있다 (S.jamHabitsOff) */
  /* 박물관의 탭 (12-12, 사용자가 문장 틀을 '단어를 붙인 새 줄'로 알아서: "안에서 탭을 나눠서 구분해 보는 게 좋을 것 같애").
   *  words 단어(습관) · sents 문장 틀(단어를 엮는 조합법). [전체 켜기 · 끄기]도 지금 탭의 것만 */
  let museumTab = 'words';
  // rules: 플레이 규칙 (21차, 사용자: "똑같은거도 다양하게 치면 그건 다르게 들릴것같은데"): 같은 단어 · 같은 릭도 칠 때마다 다르게 치는 법
  const TAB_NAMES = { words: '단어', sents: '문장 틀', rules: '규칙' };
  const tabOf = (h) => (h.rule ? 'rules' : h.sent ? 'sents' : 'words');
  const inTab = (h) => tabOf(h) === museumTab;
  function renderMuseum() {
    $('jdMuseum').setAttribute('aria-pressed', String($('museumDlg').open));
    if (!$('museumDlg').open || !JAM) return;
    const pool = inTrash('jam-dials'); // 게이지가 휴지통에 있으면 켜 둔 습관만으로 친다
    const managed = inTrash('museum-use'); // 켜고 끄기는 휴지통 (12-16 밤): Claude가 관리하는 묶음을 보여 주기만
    const can = (h) => !managed && (h.seq || pool);
    const used = (h) => (managed ? !h.auto : can(h) && habitOn(h)); // 잼 파트너가 지금 쓰나
    const all = JAM.MUSEUM.filter(inTab);
    const list = all.filter(can);
    const onN = managed ? all.filter(used).length : list.filter(habitOn).length;
    $('hmTabs').querySelectorAll('[data-tab]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.tab === museumTab));
      const n = JAM.MUSEUM.filter((h) => tabOf(h) === b.dataset.tab).length;
      b.textContent = `${TAB_NAMES[b.dataset.tab]} ${n}`;
    });
    $('hmMeta').textContent = museumTab === 'rules'
      ? `${all.length}개 가운데 ${onN}개 씀 · 말마다 켜 둔 규칙 하나(가끔 둘)를 얹어요. 타겟음은 그대로 (다 끄면 예전처럼)`
      : museumTab === 'sents'
      ? `${all.length}개 가운데 ${onN}개 씀 · 켜 둔 틀 가운데 하나로 말을 지어요 (다 끄면 예전처럼 단어를 자리마다)`
      : `${all.length}개 가운데 ${onN}개 씀 · ${pool ? '[쓰기]를 켜 둔 단어로만 쳐요. 센 자리는 지판 아래 타겟음으로' : '시퀀스 습관은 [쓰기]로 켜고 꺼요 ([시퀀스] 게이지를 올리면 써요)'}`;
    if (managed) $('hmMeta').textContent = `${all.length}개 가운데 ${onN}개 씀 · 잼 파트너가 쓰는 것은 Claude가 공부 결과로 관리해요 (흐린 줄은 지금 안 쓰는 것). 눌러서 들어 보기만 해요`;
    $('hmAllOn').hidden = managed;
    $('hmAllOff').hidden = managed;
    $('hmAllOn').disabled = onN === list.length;
    $('hmAllOff').disabled = onN === 0;
    $('hmAllOn').title = museumTab === 'rules' ? '규칙을 전부 켜요' : museumTab === 'sents' ? '문장 틀을 전부 켜요' : '단어를 전부 켜요';
    $('hmAllOff').title = museumTab === 'rules' ? '규칙을 전부 꺼요 (그다음 하나만 켜서 그 규칙만 얹힌 솔로를 들어요)' : museumTab === 'sents' ? '문장 틀을 전부 꺼요 (다 끄면 문장으로 짓지 않고 예전처럼)' : '단어를 전부 꺼요 (그다음 하나만 켜서 그 단어로 도배된 솔로를 들어요)';
    /* 갈래마다 묶는다 (12-16 회사, 사용자: "각종 단어와 사사로운것들?? 그거는 네가 내부데이터로 분류해서 잘 모아주고 … 네가 기획한대로 정리해줘!"). 예전에는 차수(언제 넣었나)로 묶었는데 차수가 스물셋이 되고 공부 차수와 이름이 겹쳐 뜻을 잃었다.
     * 단어 탭만 갈래 묶음 (처음엔 다 접어 둔다), 문장 틀 · 규칙 탭은 묶음 없이 한 줄에 하나씩 */
    const groups = museumTab === 'words' ? (JAM.MUSEUM_KINDS || []).map(([k, name]) => ({ k, name, list: all.filter((h) => h.kind === k) })).filter((g) => g.list.length) : [{ k: museumTab, name: null, list: all }];
    const openNow = new Set([...$('hmList').querySelectorAll('details[open]')].map((x) => x.dataset.kind));
    // 문장 틀 탭: 어떻게 쓰이는지 한 줄 (단어는 칠 때마다 새로 고른다)
    const help = museumTab === 'rules' ? `<p class="hm-sent-help">규칙은 단어를 늘리지 않고 <b>치는 법</b>을 바꿔요. 타겟음은 지키고 앉는 음 · 때 · 음역 · 방향 · 밀도를 흔들어요. 키의 펜타 릭 · 자리 습관처럼 통째로 치는 릭에는 당겨 · 밀어 치기와 옥타브만 얹어요. 누르면 ii–V–I 위에서 같은 말을 그대로 한 번, 규칙대로 한 번 들려줘요.</p>`
      : museumTab === 'sents' ? `<p class="hm-sent-help">문장 틀은 <b>들어가기 · 고조 · 유지 · 맺음</b>의 차례만 정해 둔 조합법이에요. 칠 때마다 그 자리의 구실에 맞는 단어를 [단어] 탭에서 켜 둔 것 가운데서 새로 골라요. 누르면 지금 코드 위에서 그 틀로 지은 말 하나를 들려줘요 (누를 때마다 달라요).</p>` : '';
    $('hmList').innerHTML = help + groups.map((g) => { // 한 줄에 하나씩
      const rows = g.list.map((h) => {
        const off = managed ? !used(h) : can(h) && !habitOn(h);
        return `<div class="hm-item${off ? ' is-off' : ''}"><button type="button" class="btn small" data-hm="${h.id}" title="눌러서 들어 보기">▶ ${esc(h.name)}</button>`
          + `<span class="hm-since">${[h.famText ? `<b class="hm-role" title="규칙의 갈래">${esc(h.famText)}</b>` : '', h.roleText ? `<b class="hm-role" title="이 단어의 구실 (문장 틀에서 이 자리에 들어가요)">${esc(h.roleText)}</b>` : '', h.where ? `<b class="hm-where" title="이 습관을 꺼내는 자리 (곡을 분석하지 않고 잴 수 있는 것으로)">${esc(h.where)}</b>` : '', h.n ? `${h.n}음 묶음` : ''].filter((x) => x).join(' · ')}</span>` // 언제 넣었나(차수)는 화면에서 뺐다 (데이터의 since는 그대로)
          + (can(h) ? `<label title="잼 파트너가 이 습관을 쓸지"><input type="checkbox" data-hm-on="${h.id}"${off ? '' : ' checked'}> 쓰기</label>` : '<label></label>') + '</div>';
      }).join('');
      const on = g.list.filter(used).length;
      return g.name ? `<details class="hm-group" data-kind="${g.k}"${openNow.has(g.k) ? ' open' : ''}><summary>${esc(g.name)} · ${g.list.length}개 (${on}개 씀)</summary>${rows}</details>` : `<div class="hm-flat">${rows}</div>`;
    }).join('');
  }
  $('jdMuseum').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); $('museumDlg').showModal(); renderMuseum(); });
  // 전체 켜기 · 끄기 (사용자: "전체 끄기 켜기를 만들어 줘야지 한 개만 켜지~~~~"). 게이지를 꺼내 쓰는 중이면 [쓰기]가 있는 시퀀스 습관만
  const museumCan = () => JAM.MUSEUM.filter((h) => inTab(h) && (h.seq || inTrash('jam-dials')));
  $('hmTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b || b.dataset.tab === museumTab) return;
    if (e.detail) b.blur();
    museumTab = b.dataset.tab;
    $('hmList').innerHTML = ''; // 탭이 바뀌면 묶음 펼침을 처음처럼
    $('hmText').textContent = museumTab === 'rules' ? '규칙을 누르면 지금 곡의 키로 ii–V–I를 깔고, 같은 말을 그대로 한 번 · 규칙대로 한 번 들려줘요.' : museumTab === 'sents' ? '문장 틀을 누르면 지금 코드 위에서 그 틀로 지은 말 하나를 들려줘요.' : '습관을 누르면 지금 코드 위에서 어떤 느낌인지 들려줘요.';
    renderMuseum();
  });
  const habitSet = (h, on) => { // 켜고 끄기: 처음부터 켜 둔 습관은 '꺼 둔 목록', 처음에는 꺼 둔 습관은 '켜 둔 목록'으로
    if (h.auto) S.jamHabitsOn = on ? [...new Set(S.jamHabitsOn.concat([h.id]))] : S.jamHabitsOn.filter((x) => x !== h.id);
    else S.jamHabitsOff = on ? S.jamHabitsOff.filter((x) => x !== h.id) : [...new Set(S.jamHabitsOff.concat([h.id]))];
  };
  $('hmAllOn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); museumCan().forEach((h) => habitSet(h, true)); save(); renderMuseum(); });
  $('hmAllOff').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); museumCan().forEach((h) => habitSet(h, false)); save(); renderMuseum(); });
  $('museumClose').addEventListener('click', () => $('museumDlg').close());
  $('museumDlg').addEventListener('click', (e) => { if (e.target === $('museumDlg')) $('museumDlg').close(); }); // 바깥(어두운 곳)
  $('museumDlg').addEventListener('close', () => renderMuseum());
  $('hmList').addEventListener('change', (e) => {
    const id = e.target.dataset && e.target.dataset.hmOn;
    if (!id) return;
    const h = JAM.MUSEUM.find((x) => x.id === id);
    if (!h) return;
    habitSet(h, e.target.checked);
    save();
    renderMuseum();
  });
  $('hmList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hm]');
    if (!b || isEmpty()) return;
    if (e.detail) b.blur();
    const s = slotAt(viewK);
    const item = JAM.MUSEUM.find((x) => x.id === b.dataset.hm);
    if (item && item.rule) { // 21차 플레이 규칙: 지금 곡의 키로 ii–V–I(네 마디)를 깔고 같은 씨앗으로 지은 말을 그대로 한 번 · 규칙대로 한 번
      const rd = JAM.ruleDemo(item.id, s.key, jamDials().habits || JAM.MUSEUM.map((x) => x.id), S.targetSet.length ? S.targetSet : ['3', '7']);
      if (!rd) { $('hmText').textContent = '켜 둔 단어로는 이 규칙을 들려줄 말을 못 지었어요. 단어를 더 켜 보세요.'; return; }
      const step = 60 / Math.min(S.bpm, 110) / 2; // 8분음표. 빠른 곡이어도 알아들을 만하게
      const items = [];
      [rd.a, rd.b].forEach((ph, k) => {
        const t0 = k * 32; // 네 마디(8분음표 서른둘)마다 한 번씩
        rd.chords.forEach((nm, i) => { const ch = TH.parseChord(nm); if (ch) items.push({ chord: AU.padVoicing(ch), bass: AU.bassNotes(ch).root, at: (t0 + i * 8) * step, dur: 8 * step * 0.98 }); });
        ph.forEach((x) => items.push({ lead: x.midi, at: (t0 + x.t) * step, dur: Math.max(0.5, x.l) * step * 0.95 }));
      });
      backing.previewSeq(items, { chordVol: 0.6, bassVol: 0.6, leadVol: 0.9 }).catch(() => {});
      $('hmText').textContent = `${rd.chords.map((x) => TH.pretty(x)).join(' → ')} · 처음은 그대로, 두 번째는 규칙대로: ${rd.say}`;
      return;
    }
    const pickId = item && item.family ? item.family[Math.floor(Math.random() * item.family.length)] : null; // 가족: 누를 때마다 그 가운데 하나
    const one = pickId ? JAM.HABITS.find((h) => h.id === pickId) : null;
    // 문장 틀 (20차): 지금 코드 위에서 그 틀로 지은 말 하나를 켜 둔 단어들로 (누를 때마다 달라진다)
    const sd = item && item.sent ? JAM.sentenceDemo(item.id, s.chord, s.key, jamDials().habits || JAM.MUSEUM.map((x) => x.id)) : null;
    if (item && item.sent && !sd) { $('hmText').textContent = '켜 둔 단어로는 이 문장을 못 지었어요. 단어를 더 켜 보세요.'; return; }
    const ms = sd ? sd.ms : JAM.demo(one ? one.id : b.dataset.hm, s.chord, s.key);
    if (!ms.length) return;
    const step = 60 / Math.min(S.bpm, 110) / 2; // 8분음표. 빠른 곡이어도 알아들을 만하게
    /* 자리 습관(세컨더리 · 라인 클리셰 · 빌려 온 코드 · 릴레이티드 투)은 지금 코드가 아니라 그 자리를 그 키에서 만들어 깔고 들려준다.
     * pads: [[코드 이름, 그 코드가 시작하는 음 번호]] · lens: 음 길이(8분음표 수. 끝 음은 빼고) */
    let items;
    let pads = null;
    let lens = null;
    if (item && item.sec) { const c = JAM.demoChords(item.id, s.key); pads = [[c[0], 0], [c[1], ms.length - 1]]; lens = JAM.SECDOMS.find((x) => x.id === item.id).notes.map((x) => x[1]); }
    else if (item && item.ctx) { pads = JAM.demoPads(item.id, s.key); lens = JAM.demoLens(item.id); }
    else if (sd) { pads = [[s.chord, 0]]; lens = sd.lens; }
    const padCh = (pads || []).map(([nm, at]) => [typeof nm === 'string' ? TH.parseChord(nm) : nm, at]).filter((x) => x[0]);
    if (pads && padCh.length === pads.length && lens && lens.length === ms.length - 1) {
      const pre = 2; // 두 박 먼저 코드를 들려준다
      const times = [];
      let t = pre * step;
      lens.forEach((l) => { times.push(t); t += l * step; });
      times.push(t);
      items = ms.map((m, i) => ({ lead: m, at: times[i], dur: i === ms.length - 1 ? step * 3 : lens[i] * step * 0.95 }));
      padCh.forEach(([ch, at], q) => { const t0 = at === 0 ? 0 : times[at]; const t1 = padCh[q + 1] ? times[padCh[q + 1][1]] : times[times.length - 1] + step * 4; items.push({ chord: AU.padVoicing(ch), bass: AU.bassNotes(ch).root, at: t0, dur: Math.max(step, t1 - t0) }); });
    } else {
      pads = null;
      items = [{ chord: AU.padVoicing(s.chord), bass: AU.bassNotes(s.chord).root, at: 0, dur: step * (ms.length + 2) }]
        .concat(ms.map((m, i) => ({ lead: m, at: i * step, dur: i === ms.length - 1 ? step * 3 : step * 0.95 })));
    }
    backing.previewSeq(items, { chordVol: 0.6, bassVol: 0.6, leadVol: 0.9 }).catch(() => {});
    if (sd) { $('hmText').textContent = `${s.chord.symbol}에서 · ${sd.desc.parts.filter((t) => t.includes(': ') && t.includes('→') && !t.startsWith('문장')).join(' · ') || sd.desc.parts.join(' · ')}`; return; } // 문장: 구실마다 쓴 단어
    $('hmText').textContent = `${one ? `${one.name} — ` : ''}${pads ? padCh.map((x) => x[0].symbol).join(' → ') : s.chord.symbol}에서: ${ms.map((m) => TH.pretty(LN.toneOf(s.chord, mod(m, 12), s.key).name)).join(' ')}`; // 음이름은 곡의 키에 맞는 철자로
  });
  function syncMind() {
    syncDials();
    renderMuseum();
    const el = $('jamMindLine');
    const on = !!JAM && S.jam && S.jamMind;
    $('jamMind').closest('label').hidden = inTrash('jam-mind'); // 설정의 생각 줄 칸도 같이
    el.hidden = !JAM || !S.jamMind || isLine() || inTrash('jam-mind'); // 생각 줄은 휴지통에 (12-13: "전혀 안읽혀"). 자리는 늘 지킨다 (잼 파트너를 꺼도: 켜고 끌 때 아래가 밀리지 않게, 12-13)
    if (!on) { el.innerHTML = el.hidden ? '' : '<span class="jm-wait">잼 파트너를 켜면, 말마다 무슨 생각으로 치는지 여기에 보여요</span>'; el.classList.add('rest'); el.title = ''; mindShown = null; return; }
    if (!mindShown) { el.classList.add('rest'); el.innerHTML = '<span class="jm-wait">잼 파트너가 치기 시작하면, 말마다 무슨 생각으로 치는지 여기에 보여요</span>'; }
  }
  function showMind(m) {
    const p = m && m.ses && m.ses.phrase(m.id);
    const d = p && JAM.describe(p);
    const el = $('jamMindLine');
    if (!d || el.hidden) return;
    mindShown = { end: m.end, rest: false };
    el.classList.remove('rest');
    el.innerHTML = (d.style ? `<span class="jm-style">${esc(d.style)}</span>${d.why ? `<span class="jm-why">${esc(d.why)}</span>` : ''}` : '') + `<span class="jm-text">${esc(d.parts.join(' · '))}</span>`;
    el.title = (d.style ? `${d.style}${d.why ? ` (${d.why})` : ''} · ` : '') + d.parts.join(' · ');
  }
  function mindRest() {
    if (mindShown) mindShown.rest = true;
    $('jamMindLine').classList.add('rest');
  }
  // [방금 들은 말 복사]의 한 줄: 그 말을 칠 때의 생각
  const mindLine = (p) => { const d = JAM && JAM.describe(p); return d ? [`   생각: ${d.style ? `[${d.style}${d.why ? ' · ' + d.why : ''}] ` : ''}${d.parts.join(' · ')}`] : []; };
  // 주법 · 블루노트 꼬리표 (방금 들은 말 복사)
  const artTag = (x) => [x.blue ? `블루${x.blue}` : '', x.dyad != null ? '겹음' : '', x.bend ? '벤딩' : '', x.slide ? '슬라이드' : '', x.legato === 'hammer' ? '해머링' : x.legato === 'pull' ? '풀링' : ''].filter(Boolean).map((s) => `(${s})`).join('');

  // ---------- 설정 (모달) ----------
  // 키보드로 열었으면 닫을 때 설정 단추로 초점을 돌려준다 (마우스면 Space가 시작·정지로 가게 그대로)
  let settingsByKeyboard = false;
  function openSettings(e) {
    settingsByKeyboard = byKeyboard(e);
    if (!settingsByKeyboard && e && e.currentTarget) e.currentTarget.blur();
    syncForm();
    renderBackup();
    boardSnap = snapOf(); // 지판 설정: 열 때 값을 찍어 둔다 (저장하지 않고 닫으면 여기로 되돌린다)
    setTab('eq'); // 설정은 EQ 탭부터 (12-13)
    $('settingsDlg').showModal();
    if (settingsByKeyboard) $('drawerClose').focus({ preventScroll: true });
  }
  $('settingsBtn').addEventListener('click', openSettings);
  // ---------- 폰 · 낮은 화면: 템포·반주 줄 접기 (CSS가 좁은 화면에서만 단추를 보이고 줄을 숨긴다) ----------
  function syncSubBtn() {
    $('subBpm').textContent = `${S.bpm} BPM`;
    const open = document.body.classList.contains('sub-open');
    $('subBtn').setAttribute('aria-expanded', String(open));
    $('subBtn').lastChild.textContent = open ? ' ▴' : ' ▾';
  }
  $('subBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); document.body.classList.toggle('sub-open'); syncSubBtn(); });
  // ---------- 화면 꺼짐 막기: 재생하는 동안 (폰을 보면대에 세워 둘 때). https에서만 되고, 안 되면 그냥 넘어간다 ----------
  let wakeLock = null;
  let wakePending = false;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && !wakePending && navigator.wakeLock && document.visibilityState === 'visible') {
        wakePending = true;
        const w = await navigator.wakeLock.request('screen');
        wakePending = false;
        if (!playing) { await w.release(); return; } // 기다리는 사이에 멈췄다
        wakeLock = w;
        w.addEventListener('release', () => { if (wakeLock === w) wakeLock = null; });
      } else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
    } catch (e) { wakePending = false; wakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && playing) keepAwake(true); });
  /* 창이 오래 가려져 있으면 재생을 멈춘다 (12-10). 사용자가 맥북에서 앱을 켜 둔 채 덮고 잤더니 아침에 배터리가 다 닳아 있었다.
   *  Claude: "재생 중에 창이 10분쯤 가려져 있으면 저절로 멈출까요?" 사용자: "10분쯤 가려져 있으면? 음 그러자".
   *  다른 탭 · 다른 앱으로 가거나 화면이 꺼져서 창이 안 보이는 채로 10분이 지나면 박을 예약하다가(tick) 멈춘다. 돌아오면 왜 멈췄는지 알려 준다.
   *  시계는 Date.now: 컴퓨터가 잠든 동안도 센다 (덮고 자다 깨어났을 때 창이 아직 가려져 있으면 바로 멈춘다) */
  const HIDDEN_STOP_MS = 10 * 60 * 1000;
  let hiddenAt = document.visibilityState === 'hidden' ? Date.now() : 0;
  let stoppedHidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (!hiddenAt) hiddenAt = Date.now(); return; }
    hiddenAt = 0;
    if (stoppedHidden) { stoppedHidden = false; notice('창이 10분 넘게 가려져 있어서 재생을 멈췄어요.', 8000); }
  });
  // ---------- 백업 (backup.js): 파일로 내보내기 · 파일에서 가져와 합치기 ----------
  const BK = window.TT.backup;
  const BK_NOTICE = 'chordtone-target/after-import'; // 가져온 뒤 새로 열 때 보일 알림 (sessionStorage)
  /* 자동 저장 폴더 (sync.js, 12-13) */
  const SY = window.TT.sync;
  function renderSync() {
    if (!SY) return;
    const st = SY.status();
    const t = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
    $('syNow').textContent = !st.supported ? '이 브라우저에서는 폴더에 쓸 수 없어요 (크롬 · 엣지에서 돼요). 파일이 있으면 읽기만 해요.'
      : st.connected ? `연결됨: ${st.name} 폴더${st.lastWrite ? ` · 마지막 저장 ${t(st.lastWrite)}` : ' · 저장할 것 없음 (파일과 같아요)'}${st.error ? ` · ${st.error}` : ''}`
      : st.need ? '연결했던 폴더가 있어요. 크롬이 허락을 다시 물어요: 앱을 아무 데나 누르면 허락 창이 떠요.'
      : '연결 안 됨 (이 브라우저에만 저장돼요)';
    $('syConnect').disabled = !st.supported;
    $('syConnect').textContent = st.connected ? '다른 폴더 연결' : st.need ? '다시 연결' : '폴더 연결';
    $('syOff').disabled = !st.connected && !st.need;
    // 위쪽 [설정] 오른쪽 폴더 단추
    const b = $('syncBtn');
    b.dataset.state = st.connected ? (st.error ? 'err' : 'on') : st.need ? 'need' : 'off';
    b.dataset.pending = st.connected && st.pending ? '1' : '';
    b.disabled = !st.supported;
    b.title = !st.supported ? '자동 저장 폴더: 이 브라우저에서는 못 써요 (PC 크롬 · 엣지)' : st.connected ? `자동 저장 중: ${st.name} 폴더${st.pending ? ' · 저장 기다리는 중' : ''}${st.lastWrite ? ` · 마지막 저장 ${t(st.lastWrite)}` : ''}${st.error ? ` · ${st.error}` : ''} (누르면 설정)` : st.need ? '자동 저장 폴더: 허락을 다시 받아야 해요 (누르면 허락 창)' : '자동 저장 폴더 연결 (저장소의 data 폴더)';
  }
  if (SY) {
    SY.onChange(renderSync);
    $('syncBtn').addEventListener('click', (e) => { // 꺼짐: 연결 · 허락 다시: 허락 창 · 연결됨: 설정의 일반 탭 (자동 저장 칸)
      if (e.detail) e.currentTarget.blur();
      const st = SY.status();
      if (st.connected) { openSettings(e); setTab('main'); return; }
      (st.need ? SY.regrant() : SY.connect()).catch(() => {}).then(renderSync);
    });
    renderSync();
    $('syConnect').addEventListener('click', () => { const st = SY.status(); (st.need && !st.connected ? SY.regrant() : SY.connect()).catch(() => {}).then(renderSync); });
    $('syOff').addEventListener('click', () => { SY.disconnect().then(renderSync); });
  }
  function renderBackup() {
    renderSync();
    let c = {};
    try { c = BK.count(localStorage); } catch (e) { c = {}; }
    $('bkNow').textContent = '이 브라우저: ' + Object.keys(c).map((k) => `${k} ${c[k]}`).join(' · ');
  }
  $('bkExport').addEventListener('click', () => {
    let text;
    try { text = BK.make(localStorage); } catch (e) { $('bkMsg').textContent = '저장된 것을 읽지 못했어요.'; return; }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = BK.fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    $('bkMsg').textContent = `‘${a.download}’로 내보냈어요. 다른 기기의 [파일에서 가져오기]로 열어요.`;
  });
  $('bkImport').addEventListener('click', () => { $('bkFile').value = ''; $('bkFile').click(); });
  $('bkFile').addEventListener('change', () => {
    const f = $('bkFile').files && $('bkFile').files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onerror = () => { $('bkMsg').textContent = '파일을 읽지 못했어요.'; };
    rd.onload = () => {
      const r = BK.read(String(rd.result || ''));
      if (!r.ok) { $('bkMsg').textContent = r.error; return; }
      let report;
      try { report = BK.merge(localStorage, r.data, { withSettings: $('bkSettings').checked }); } catch (e) { $('bkMsg').textContent = '저장 공간에 쓰지 못했어요.'; return; }
      const msg = `가져왔어요${r.exported ? ` (${r.exported.slice(0, 10)}에 내보낸 파일)` : ''}: ${BK.summary(report)}.`;
      stop();
      try { sessionStorage.setItem(BK_NOTICE, msg); } catch (e) { /* 알림만 못 보인다 */ }
      location.reload(); // 다시 열어서 모든 목록·설정을 새로 읽는다
    };
    rd.readAsText(f);
  });
  $('drawerClose').addEventListener('click', () => $('settingsDlg').close());
  $('settingsDlg').addEventListener('close', () => {
    setVoiceOpen(false); // 보이싱 탭을 닫았다
    if (boardChanged()) boardRestore(); // 지판 설정을 저장하지 않고 닫았다
    boardSnap = null;
    if (settingsByKeyboard) $('settingsBtn').focus({ preventScroll: true });
  });
  $('setBoardForm').addEventListener('input', onSetting); // 지판 설정 탭의 체크 · 고르기 칸 (다음 코드 미리 보기 · 칸의 목표음 등)
  $('setBoardForm').addEventListener('change', onSetting);
  $('setBoardForm').addEventListener('submit', (e) => e.preventDefault());
  $('settingsDlg').addEventListener('click', (e) => { if (e.target === $('settingsDlg')) $('settingsDlg').close(); }); // 바깥(어두운 곳)을 누르면 닫기

  // ---------- 작곡 패널 (오른쪽. 모달이 아니다: 열어 둔 채 연주) ----------
  /* 프리 · 작곡의 경계를 없앴다 (12-13): 모드 단추 대신 오른쪽 [◀ 작곡 패널]. 패널이 열려 있는 것 = 작곡, 닫힌 것 = 프리.
   *  손잡이는 예전의 [◀ 작곡 패널] 그대로 (사용자: "작곡패널 단추를 그대로 가져오라고!!!") */
  function renderPanel() {
    const open = isLine();
    syncMel();
    document.body.classList.toggle('panel-open', open);
    $('lineTools').hidden = !open;
    $('panelBtn').setAttribute('aria-pressed', String(open)); // 위쪽 막대의 켜고 끄는 단추 (12-13: 오른쪽 끝 손잡이에서 옮김)
  }
  function setPanel(open) {
    S.panelOpen = open;
    save();
    if (open !== isLine()) setMode(open ? 'line' : 'free');
    renderPanel();
    if (open) renderLineTools();
  }
  // 패널은 위쪽 막대 아래부터 (막대 높이는 화면 폭에 따라 바뀐다)
  const topbarH = () => document.documentElement.style.setProperty('--tb-h', `${document.querySelector('.topbar').offsetHeight}px`);
  if (window.ResizeObserver) new ResizeObserver(topbarH).observe(document.querySelector('.topbar'));
  topbarH();
  /* 멜로디 패널 (12-13): 오른쪽 [▲ 멜로디 패널] → 아래에서 올라오는 판. 올리면 멜로디 찍기가 켜지고, 내리면 꺼진다.
   *  작곡 패널을 열면 내린다 (멜로디 찍기는 프리의 일) */
  /* ---------- 손 모양 고치기 (12-13) ----------
   *  사용자: "손모양 고치기 할때는 코드단위보다 세부적으로, 습관단위를 체크할 수 있게하는건 어때? 멜로디마다 밑줄을 그어서 코드나 마디단위를 넘나들어도 그 통째로가 문장이긴하니까"
   *  · "기본적으로 원래 잼파트너가 짚는 위치가 클릭이 되어있고, 사용자가 다른위치를 클릭하면 수정되게끔 … 사용자가 꼭 6줄폼기준에서는 이 쉐입으로 할래 라고 하면 6줄폼에만 저장되는거야"
   *  판을 올리면 테이크의 멜로디 띠에 습관마다 밑줄. 밑줄을 누르면 그 습관의 음 자리가 지판에 깔리고(골라진 자리 = 번호 진주, 다른 자리 = 회색 점), 누르면 그 음높이의 자리가 바뀐다.
   *  [이 손 모양으로 저장] → 지금 손 자리 모양(자유 · 박스 · 6줄 폼 · 5줄 폼)에 저장, 테이크의 같은 습관(같은 열쇠)도 그 모양으로. 잼 파트너는 다음 말부터 그 모양으로 친다 (jam.js applyShapes) */
  const SHAPE_FORM_NAME = { free: '자유', box: '박스', '1-1': '6줄 폼', '1-2': '5줄 폼' };
  function shapeForm() { return S.jamHold === 'free' ? 'free' : S.jamHoldShape; }
  const HABIT_NAME = (() => { const m = {}; (JAM ? JAM.MUSEUM : []).forEach((h) => { [h.id].concat(h.family || []).forEach((id) => { if (!m[id]) m[id] = h; }); }); return m; })();
  HABIT_NAME.gt_line = HABIT_NAME.gt_line || { id: 'gt_line', name: '가이드톤 잇기 (간단 끝: 코드마다 타겟음 하나를 가까운 음으로)' }; // jam.js가 간단 쪽에서 치는 말 (12-13)
  const habitInfo = (id) => HABIT_NAME[id] || null;
  const habitName = (id) => (String(id).startsWith('ls:') ? `배운 문장 (${String(id).slice(3).split('+').map((x) => (HABIT_NAME[x] ? HABIT_NAME[x].name : x).replace(/\s*\(.*?\)\s*/g, ' ').trim()).join(' + ')})` : (HABIT_NAME[id] ? HABIT_NAME[id].name : id).replace(/\s*\(.*?\)\s*/g, ' ').trim());
  const hueOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  // 기록 전체의 습관 덩어리 [{ n, id, g: [rec.notes 번호], tick }] (시간 차례)
  function shapeGroupsAll() {
    if (!rec || !rec.notes.length) return [];
    const map = new Map();
    rec.notes.forEach((x, g) => { if (!x.wd) return; let q = map.get(x.wd.n); if (!q) { q = { n: x.wd.n, id: x.wd.id, g: [], tick: x.tick }; map.set(x.wd.n, q); } q.g.push(g); });
    return [...map.values()].sort((a, b) => a.tick - b.tick);
  }
  function shapeGroup(n) {
    if (n == null) return null;
    if (n < 0) { const g = -n - 1; return rec && rec.notes[g] ? { n, id: 'note', g: [g], tick: rec.notes[g].tick, note: true } : null; } // 습관 없는 낱음
    return shapeGroupsAll().find((q) => q.n === n) || null;
  }
  // 고른 것 전체 (문장이면 습관 덩어리 여럿을 이어 붙인 것) { n, id, ids, g, multi, note }
  function selGroup() {
    const list = (shapeMulti.length ? shapeMulti : [shapeSel]).map(shapeGroup).filter(Boolean);
    if (!list.length) return null;
    if (list.length === 1) return Object.assign({ ids: [list[0].id], multi: false }, list[0]);
    const g = [].concat(...list.map((q) => q.g)).sort((a, b) => rec.notes[a].tick - rec.notes[b].tick);
    return { n: list[0].n, id: list[0].id, ids: list.map((q) => q.id), g, multi: true, tick: rec.notes[g[0]].tick };
  }
  // 고른 것의 열쇠: 문장 'S:…' · 습관 하나 · 낱음은 없음 (그 테이크에서만 고친다)
  function selKey(q) {
    if (!q || q.note) return null;
    if (!q.multi) return shapeKey(q);
    const ns = q.g.map((g) => rec.notes[g]);
    return JAM.sentKeyOf(q.ids, ns.map((x) => x.midi), ns[0].root != null ? ns[0].root : 0);
  }
  function shapeKey(q) { const ns = q.g.map((g) => rec.notes[g]); const root = ns[0].root != null ? ns[0].root : 0; return JAM.shapeKeyOf(q.id, ns.map((x) => x.midi), root); }
  // 칸 아래 띠의 밑줄: 이 칸에 걸친 습관 덩어리마다 (테이크를 보일 때 · 판이 올라와 있을 때만)
  function shapeLines(lk, s0, len) {
    if (!lk || lk.def.id !== '__take') return ''; // 손 모양 고치기를 꺼도 보인다 (12-13, 사용자: "습관 밑줄 손모양 고치기가 꺼져있어도 보여지게 해줘 좋네이거")
    const by = new Map();
    lk.notes.forEach((n) => { if (n.wd) { if (!by.has(n.wd.n)) by.set(n.wd.n, []); by.get(n.wd.n).push(n); } });
    let html = '';
    by.forEach((ns, wn) => {
      const a0 = Math.min(...ns.map((n) => n.bar * 16 + n.at));
      const a1 = Math.max(...ns.map((n) => n.bar * 16 + n.at + n.len));
      const a = Math.max(a0, s0);
      const b = Math.min(a1, s0 + len);
      if (b <= a) return;
      const first = a0 >= s0 && a0 < s0 + len;
      html += `<b class="wd-line${(shapeMulti.length ? shapeMulti.includes(wn) : shapeSel === wn) ? ' sel' : ''}${ns[0].wd.id === 'free' ? ' free' : ''}${first ? ' first' : ''}${ns.every((n) => n.shaped) ? ' shaped' : ''}" data-wdn="${wn}" style="left:${((a - s0) / len) * 100}%;width:${((b - a) / len) * 100}%;--wh:${hueOf(ns[0].wd.id)}" title="${esc(habitName(ns[0].wd.id))}"></b>`; // 이름 · 설명은 손 모양 고치기 판에서 (12-13, 사용자: "설명은 손모양 고치기 패널에서 설명해주는게 좋을듯")
    });
    return html;
  }
  /* 저장할 곳 (12-13, 사용자: "어디에 저장하기가 기본적으로 펼쳐져있어서 공통, 5줄폼, 6줄폼에 저장할 수있는데 5번에서 생성된거가지고 6줄폼에 저장하려고 하면 님 제대로 저장하는거 맞음? 확인 한번")
   *  6줄 · 5줄 폼일 때만 고른다 (자유 · 박스면 흐리게, 그 모양에 저장). 공통 = 두 폼 다 (폼을 잇는 줄: "5번줄폼과 6번줄폼을 잇는 그런 개념의 줄일경우에는 같이쓸수도"). */
  const isForm = (f) => f === '1-1' || f === '1-2';
  // 다른 폼으로 옮겨 보는 중이면 그 폼 (12-13, 사용자: "테두리도 해당폼으로 옮겨주긴하는데 임시로 옮겨줘 다시 제 폼으로 돌아오게끔")
  function shapePreview() { if (!shapeOpen || shapeSel == null || !shapeDest || shapeDest === 'both') return null; const f = shapeForm(); return (f === '1-1' || f === '1-2') && shapeDest !== f ? shapeDest : null; }
  function shapeDestNow() { const f = shapeForm(); return isForm(f) && shapeDest && (shapeDest === 'both' || isForm(shapeDest)) ? shapeDest : f; }
  const DEST_NAME = (d) => (d === 'both' ? '공통 (6줄 · 5줄 폼)' : SHAPE_FORM_NAME[d]);
  /* 고칠 자리의 처음: 테이크에서 친 자리. 다른 폼에 저장하려고 고르면 그 폼의 자리로 옮겨 본다 (사용자: "같은음 높이 다른자리는 맞아 / 손모양그대로 옮기는건아니야"):
   *  같은 음 높이를 그 폼에서 짚는 자리 (잼 파트너가 그 폼에서 칠 자리와 같은 셈: jam.js positionOf) */
  function draftOf(q) {
    const d = shapeDestNow();
    // 그 저장할 곳에 저장해 둔 손 모양이 있으면 그것부터 (12-13, 사용자: "줄변환할때 저장한애로 보여줘야하는데 계속 새로 변환하고 있나보다")
    const key = q && !q.note ? selKey(q) : null;
    const sk = storedKey(S.shapeFix[d], key, key ? selM0(q) : null);
    const sv = sk ? S.shapeFix[d][sk] : null;
    if (sv && sv.length === q.g.length) {
      const pl = JAM.placeBy(sv, q.g.map((g) => rec.notes[g].midi)); // 다른 옥타브면 모양을 줄째 옮기고 끝 줄 밖 음은 옆으로 (jam.js placeBy)
      if (pl) return new Map(q.g.map((g, j) => [g, pl[j]]));
    }
    if (isForm(d) && d !== shapeForm() && song) {
      const box = JAM.formOf({ mode: 'loose', shape: d }, song.key);
      const pl = JAM.positionOf(q.g.map((g) => ({ midi: rec.notes[g].midi })), null, box).places;
      return new Map(q.g.map((g, j) => [g, pl[j] ? { string: pl[j].string, fret: pl[j].fret } : null]));
    }
    return new Map(q.g.map((g) => [g, rec.notes[g].place ? Object.assign({}, rec.notes[g].place) : null]));
  }
  // 잼 파트너에 넘기는 것: 지금 모양의 손 모양(폼이면 공통 위에 그 폼) · 모든 모양의 문장(멜로디 · 리듬: 어느 폼에서든 꺼내 친다) · 지금 모양의 기피
  /* 저장소에서 이 열쇠로 저장된 실제 열쇠: 똑같은 것, 없으면 습관 + 음 차례가 같은 것 (도수만 다른 것: 같은 릭이 다른 코드 위에서. jam.js keyFind와 같은 규칙) */
  //  m0: 첫 음 높이 → 그 옥타브에 저장한 것 먼저, 없으면 옥타브 없이 저장한 예전 것 (jam.js keyFind와 같은 차례)
  function storedKey(obj, key, m0 = null) {
    if (!obj || !key) return null;
    const find = (k) => { if (obj[k] !== undefined) return k; const l = JAM.looseOf(k); return Object.keys(obj).find((x) => JAM.looseOf(x) === l) || null; };
    return (m0 != null && find(JAM.octKey(key, m0))) || find(key);
  }
  const selM0 = (q) => rec.notes[q.g[0]].midi; // 고른 것의 첫 음 (옥타브)
  function shapesFor(f) { const o = Object.assign({}, isForm(f) ? S.shapeFix.both || {} : {}, S.shapeFix[f] || {}); return Object.keys(o).length ? o : null; }
  function avoidFor(f) { const o = Object.assign({}, isForm(f) ? S.shapeAvoid.both || {} : {}, S.shapeAvoid[f] || {}); return Object.keys(o).length ? o : null; }
  function sentPool(f) {
    const o = {};
    ['free', 'box', '1-1', '1-2', 'both'].forEach((k) => Object.keys(S.shapeFix[k] || {}).forEach((key) => { if (key.startsWith('S:')) o[key] = S.shapeFix[k][key]; }));
    Object.assign(o, shapesFor(f) || {}); // 같은 문장이면 지금 모양에 저장한 것의 리듬으로
    Object.keys(o).forEach((k) => { if (!k.startsWith('S:')) delete o[k]; });
    const av = avoidFor(f) || {};
    Object.keys(av).forEach((k) => { delete o[k]; });
    return Object.keys(o).length ? o : null;
  }
  function shapeSelect(n, { move = true, add = false } = {}) { // move: 그 습관이 든 칸으로 옮겨 간다 (바로가기로 칸을 고른 때는 그 칸에 머문다) · add: Shift — 이웃한 습관을 이어 붙여 문장으로
    const q0 = shapeGroup(n);
    if (!q0) return;
    if (add && shapeSel != null && n >= 0 && shapeSel >= 0) {
      const all = shapeGroupsAll();
      const cur = shapeMulti.length ? shapeMulti : [shapeSel];
      const idx = cur.map((m) => all.findIndex((x) => x.n === m)).concat(all.findIndex((x) => x.n === n)).filter((i) => i >= 0);
      const lo = Math.min(...idx);
      const hi = Math.max(...idx);
      if (hi - lo + 1 > 6) return; // 문장은 습관 여섯까지
      shapeMulti = all.slice(lo, hi + 1).map((x) => x.n); // 사이에 낀 습관도 같이 (이어진 문장)
      shapeSel = shapeMulti[0];
    } else { shapeSel = n; shapeMulti = []; }
    if (!add && n >= 0 && /^pk_/.test(q0.id)) { // 마디 앞 꾸밈은 뒤 습관과 묶어 문장으로 (12-13, 사용자: "꾸밈음도 문장으로 취급해버리냐 마냐 고민이야 문장으로 취급해야겠다...!!")
      const all = shapeGroupsAll();
      const i = all.findIndex((x) => x.n === n);
      const nx = all[i + 1];
      if (nx && rec.notes[nx.g[0]].tick - rec.notes[q0.g[q0.g.length - 1]].tick <= 48) shapeMulti = [n, nx.n];
    }
    const q = selGroup();
    shapeDraft = draftOf(q);
    const C = Math.floor(rec.notes[q.g[0]].tick / 12 / rec.wl); // 그 습관이 든 테이크를 보인다
    const tk = recTakes();
    if (tk && C >= tk.cA && C <= tk.cB) { const k2 = tk.slotOf(C); rec.pick = k2 === tk.now ? null : k2; }
    lickNotesChanged();
    // 그 습관이 든 칸을 고른다: [시작]하면 그 칸의 마디부터 (12-13, 사용자: "습관 클릭해놓고 앞습관 다음습관 해서 재생하는데 습관에서 부터 재생되게 해줘")
    const w = mod(Math.floor(rec.notes[q.g[0]].tick / 12), rec.wl); // 창 안의 박
    const bar = Math.min(song.barsTotal - 1, rec.bar0 + Math.floor(w / 4));
    let k = song.barSlots(bar)[0];
    for (let left = mod(w, 4), i = k; i <= song.barSlots(bar)[1]; i++) { if (left < song.view(i).beats) { k = i; break; } left -= song.view(i).beats; }
    if (!move) k = mod(viewK, cycleLen());
    else if (playing) seek(k, { pick: true }); else viewK = k;
    renderTimeline();
    syncShape();
    if (!playing) renderStep(k);
  }
  // 칸 i(지금 보이는 테이크)에 든 습관 덩어리 번호 (그 칸에서 시작하는 것 먼저, 없으면 걸쳐 있는 것)
  function shapeInCell(i) {
    const lk = takeFit();
    if (!lk) return null;
    const s0 = slotStart16(i);
    const s1 = s0 + song.view(i).beats * 4;
    const start = lk.notes.find((n) => n.wd && n.bar * 16 + n.at >= s0 && n.bar * 16 + n.at < s1);
    if (start) return start.wd.n;
    const over = lk.notes.find((n) => n.wd && n.bar * 16 + n.at < s1 && n.bar * 16 + n.at + n.len > s0);
    return over ? over.wd.n : null;
  }
  function shapeStep(d) {
    const all = shapeGroupsAll();
    if (!all.length) return;
    const last = shapeMulti.length ? shapeMulti[d > 0 ? shapeMulti.length - 1 : 0] : shapeSel;
    const i = all.findIndex((q) => q.n === last);
    const j = i < 0 ? (d > 0 ? 0 : all.length - 1) : Math.max(0, Math.min(all.length - 1, i + d));
    shapeSelect(all[j].n);
  }
  function shapeOverlay() {
    const q = selGroup();
    if (!q) return null;
    const base = [];
    const steps = [];
    const seen = new Set();
    q.g.forEach((g, j) => {
      const x = rec.notes[g];
      const p = shapeDraft.get(g) || FB.placesOf(x.midi)[0];
      if (!p) return;
      const key = `${p.string}:${p.fret}`;
      const lab = lickLabel({ midi: x.midi });
      const old = steps.find((st) => `${st.string}:${st.fret}` === key);
      if (old) old.n = `${old.n}·${j + 1}`; else steps.push({ string: p.string, fret: p.fret, label: lab, n: j + 1 });
      FB.placesOf(x.midi).forEach((c) => { const k2 = `${c.string}:${c.fret}`; if (k2 !== key && !seen.has(k2)) { seen.add(k2); base.push({ string: c.string, fret: c.fret, label: lab, n: 1, lab: true }); } });
    });
    const chosen = new Set(steps.map((st) => `${st.string}:${st.fret}`));
    // 고를 수 있는 다른 자리는 음이름이 적힌 점선 고리 (작은 회색 점은 잘 안 보여서), 골라진 자리는 번호 진주
    return { next: base.filter((b) => !chosen.has(`${b.string}:${b.fret}`)), steps };
  }
  function shapePick(c) {
    const q = selGroup();
    if (!q) return;
    const m = FB.midiAt(c.string, c.fret);
    let hit = false;
    q.g.forEach((g) => { if (rec.notes[g].midi === m) { shapeDraft.set(g, { string: c.string, fret: c.fret }); hit = true; } });
    if (!hit) return;
    backing.preview({ target: m, targetVol: 0.8, dur: 0.4 }).catch(() => {});
    syncShape();
    renderBoard(viewK);
  }
  function shapeSave() {
    const q = selGroup();
    if (!q) return;
    const ps = q.g.map((g) => shapeDraft.get(g));
    if (ps.some((p) => !p)) return;
    if (q.note) { // 습관 없는 낱음: 이 테이크에서만 (다른 곳에서 알아볼 이름표가 없다)
      q.g.forEach((g, j) => { rec.notes[g].place = ps[j]; });
      takeCache.key = '';
      syncShape(); renderTimeline(); renderBoard(viewK);
      return;
    }
    const ns0 = q.g.map((g) => rec.notes[g]);
    const bar0 = Math.floor(ns0[0].tick / 48) * 48;
    // 문장은 리듬까지 남긴다 (게이지가 문장 쪽이면 잼 파트너가 그대로 꺼내 친다): [줄, 첫 음에서 몇 프렛, 첫 음 마디에서 틱, 길이]
    const sv = ps.map((p, j) => (q.multi ? [p.string, p.fret - ps[0].fret, ns0[j].tick - bar0, ns0[j].len] : [p.string, p.fret - ps[0].fret]));
    const form = shapeDestNow();
    const key = selKey(q);
    if (isForm(form) && form !== shapeForm() && song) { // 다른 폼에 저장: 그 폼 밖 자리가 섞였을 때만 묻는다 (12-13, 사용자: "6번줄폼으로 바꾼다음에 6번줄로 저장하는데도 물어보고 그다음에 저장이 안돼!": 고르면 이미 그 폼 자리로 옮겨 보이니 늘 묻지는 않는다)
      const fm = JAM.formOf({ mode: 'loose', shape: form }, song.key);
      const out = ps.filter((p, j) => { const c = fm.cells.get(rec.notes[q.g[j]].midi); return c && (c.string !== p.string || c.fret !== p.fret); }).length; // 그 폼에 자리가 있는데 다른 데를 짚은 음만 (폼에 아예 없는 음은 어쩔 수 없이 밖이라 안 센다)
      if (out && !window.confirm(`${out}개 음이 ${SHAPE_FORM_NAME[form]} 안에 자리가 있는데 다른 데를 짚었어요 (${SHAPE_FORM_NAME[shapeForm()]}에서 짚던 자리가 남았을 수 있어요). 그래도 ${SHAPE_FORM_NAME[form]}에 저장할까요?`)) return;
    }
    const cur = Object.assign({}, S.shapeFix[form] || {});
    const okey = key; // 옥타브 없이 하나로 (12-13: 옥타브마다 따로 했다가 사용자: "옥타브달라도 일단 같은 모양으로 일단은 가주는게 맞는것같네 … 같은모양이어도 되겠는데???!")
    Object.keys(cur).forEach((k) => { if (k !== okey && JAM.looseOf(k) === JAM.looseOf(okey)) delete cur[k]; }); // 이 옥타브의 도수만 다른 같은 것(같은 릭이 다른 코드 위에서)과 옥타브 없이 저장한 예전 것은 이것으로 바꾼다
    if (q.multi) { // 도배 막기 (사용자: "안녕 하세요 / 안녕하세요 / 안녕?하세요 … 같은거 도배될까봐"): 같은 습관 차례의 문장이 이미 있으면 덮어쓸지 묻는다
      const fam = key.split('|')[0] + '|';
      const sim = Object.keys(cur).filter((k) => k !== okey && k.startsWith(fam));
      if (sim.length && window.confirm(`같은 습관 차례(${q.ids.map(habitName).join(' + ')})의 문장이 이미 ${sim.length}개 있어요. 그것을 지우고 이것으로 덮어쓸까요? (취소를 누르면 따로 둬요)`)) sim.forEach((k) => { delete cur[k]; });
    }
    cur[okey] = sv;
    S.shapeFix[form] = cur;
    save();
    // 테이크의 같은 습관(같은 열쇠)도 그 모양으로 (짚을 수 있는 자리면)
    if (form !== shapeForm() && form !== 'both') { syncShape(); renderBoard(viewK); return; } // 다른 폼에 저장: 이 테이크(지금 모양으로 친 것)는 그대로. 판은 그 폼에 머문다 (저장한 게 보이게. 판을 닫거나 저장할 곳 · 손 자리를 바꾸면 제 폼으로)
    if (q.multi) { q.g.forEach((g, j) => { rec.notes[g].place = ps[j]; rec.notes[g].shaped = true; }); }
    else shapeGroupsAll().forEach((o) => {
      if (JAM.looseOf(shapeKey(o)) !== JAM.looseOf(okey)) return; // 다른 코드 · 다른 옥타브의 같은 릭도
      const pl = JAM.placeBy(sv, o.g.map((g) => rec.notes[g].midi));
      if (pl) o.g.forEach((g, j) => { rec.notes[g].place = pl[j]; rec.notes[g].shaped = true; });
    });
    takeCache.key = '';
    syncShape();
    renderTimeline();
    renderBoard(viewK);
  }
  function shapeForget() {
    const q = selGroup();
    if (!q || q.note) return;
    const form = shapeDestNow();
    const key = selKey(q);
    const sk = storedKey(S.shapeFix[form], key, selM0(q)); if (sk) { const o = Object.assign({}, S.shapeFix[form]); delete o[sk]; S.shapeFix[form] = o; save(); }
    syncShape();
  }
  function syncShape() {
    const can = recShowable();
    if (shapeOpen && !can) shapeOpen = false;
    document.body.classList.toggle('shape-open', shapeOpen);
    $('shapeEd').classList.toggle('open', shapeOpen);
    $('jdShapeFix').setAttribute('aria-expanded', String(shapeOpen));
    $('jdShapeFix').setAttribute('aria-pressed', String(shapeOpen));
    $('jdShapeFix').disabled = !can && !shapeOpen; // 테이크가 없으면 흐리게 (못 쓰는 칩은 숨기지 않고 회색으로)
    const q = shapeOpen && shapeSel != null ? selGroup() : null;
    const form = shapeDestNow();
    const saved = q && !q.note && !!storedKey(S.shapeFix[form], selKey(q), selM0(q));
    const avoided = q && !q.note && !!storedKey(S.shapeAvoid[form], selKey(q));
    const other = isForm(form) && form !== shapeForm();
    const changed = q && q.g.some((g) => { const a = shapeDraft.get(g); const b = rec.notes[g].place; return !a || !b || a.string !== b.string || a.fret !== b.fret; });
    if (!q) $('shapeNow').textContent = '악보 칸 아래 멜로디 띠의 밑줄(습관)을 누르세요. 그 습관의 음이 지판에 깔리면, 짚고 싶은 자리를 눌러 바꿔요.';
    else { // 습관 이름 · 설명 · 구실 · 도수 차례 (코드 근음에서). 문장이면 습관들 이름을 + 로
      const info = q.multi || q.note ? null : habitInfo(q.id);
      const full = q.note ? '낱음 (습관에서 오지 않은 음: 이 테이크에서만 고쳐요)' : q.multi ? `문장: ${q.ids.map(habitName).join(' + ')}` : info ? info.name : habitName(q.id);
      const m = q.multi || q.note ? null : /^(.*?)\s*\((.*)\)\s*$/.exec(full);
      const ns = q.g.map((g) => rec.notes[g]);
      const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];
      const degs = ns.map((x) => (x.root != null ? DEG[mod(x.midi - x.root, 12)] : '')).join(' → ');
      $('shapeNow').innerHTML = `<b class="sh-name" style="--wh:${hueOf(q.id)}">${esc(m ? m[1] : full)}</b>${m ? ` <span class="sh-desc">${esc(m[2])}</span>` : ''}`
        + `<br><span class="sh-meta">${info && info.roleText ? `구실 ${esc(info.roleText)} · ` : ''}음 ${q.g.length}개${degs ? ` (${esc(degs)})` : ''} · ${DEST_NAME(form)}에 ${saved ? '저장한 손 모양이 있어요' : '저장한 손 모양 없음'}${avoided ? ` · <b class="sh-avoid">${DEST_NAME(form)}에서 기피</b>` : ''}${other ? ` · <b class="sh-other">${saved ? `${SHAPE_FORM_NAME[form]}에 저장한 자리를 보여 줘요` : `${SHAPE_FORM_NAME[form]} 자리로 옮겨 봤어요 (같은 음 높이)`}</b>` : ''}${ns.every((x) => x.shaped) ? ' · <b class="sh-ok">이 테이크에서 저장한 손 모양으로 쳤어요</b>' : ''}${changed ? ' · 고치는 중' : ''}</span>`;
    }
    $('shapeSave').disabled = !q;
    $('shapeSave').textContent = q && q.note ? '이 테이크에 고치기' : `${q && q.multi ? '이 문장 손 모양' : '이 손 모양'}으로 저장`;
    const formNow = isForm(shapeForm());
    $('shapeDest').classList.toggle('off', !formNow); // 자유 · 박스면 흐리게 (그 모양에 저장)
    $('shapeDest').querySelectorAll('[data-dest]').forEach((b) => { b.disabled = !formNow; b.setAttribute('aria-pressed', String(formNow ? b.dataset.dest === form : false)); });
    $('shapeDestNote').textContent = formNow ? '' : `${SHAPE_FORM_NAME[shapeForm()]}에 저장`;
    $('shapeAvoid').disabled = !q || !!q.note;
    $('shapeAvoid').setAttribute('aria-pressed', String(!!avoided));
    $('shapeAvoid').textContent = `${form === 'both' ? '두 폼' : SHAPE_FORM_NAME[form]}에서 기피`;
    renderShapeList();
    syncSentW();
    $('shapeReset').disabled = !changed;
    $('shapeForget').disabled = !saved;
    $('shapePrev').disabled = !shapeOpen;
    $('shapeNext').disabled = !shapeOpen;
  }
  function setShapeOpen(open) {
    if (open && !recShowable()) return;
    if (open && tuneOn()) setMel(false); // 판은 하나씩
    if (open && voiceOpen) setVoiceOpen(false);
    shapeOpen = open;
    if (open) setTimeout(() => { sheetH(); boardAboveSheet(); }, 280); // 판이 다 올라온 뒤
    if (!open) { shapeSel = null; shapeMulti = []; shapeDraft = null; shapeDest = null; } // 닫으면 저장할 곳 · 옮겨 본 테두리도 제 폼으로
    syncShape();
    renderTimeline();
    renderBoard(viewK);
  }
  /* 저장한 손 모양 목록 (지금 손 자리 모양의 것): 문장 · 습관마다 이름과 도수 차례, 지우기 (사용자: "같은거 도배될까봐" → 목록에서 지운다) */
  function renderShapeList() {
    const box = $('shapeList');
    if (!box) return;
    const form = shapeDestNow();
    const map = S.shapeFix[form] || {};
    const keys = Object.keys(map);
    const av = Object.keys(S.shapeAvoid[form] || {});
    $('shapeListSum').textContent = `저장한 손 모양 (${DEST_NAME(form)}) ${keys.length}개 · 문장 ${keys.filter((k) => k.startsWith('S:')).length}개${av.length ? ` · 기피 ${av.length}개` : ''}`;
    const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];
    const label = (k) => {
      const [head, deg, rels, oc] = k.split('|');
      const ids = head.startsWith('S:') ? head.slice(2).split('+') : [head];
      const d0 = Number(deg);
      const degs = rels.split(',').map((r) => DEG[mod(d0 + Number(r), 12)]).join(' ');
      const octTxt = oc && /^o\d+$/.test(oc) ? ` · ${Number(oc.slice(1)) - 1}옥타브` : ''; // 첫 음의 옥타브 (가운데 도 = 4옥타브)
      return `${head.startsWith('S:') ? '문장 · ' : ''}${ids.map(habitName).join(' + ')} <span class="sh-meta">(${esc(degs)}${octTxt})</span>`;
    };
    const rows = keys.sort().map((k) => `<li>${label(k)} <button type="button" class="btn small" data-forget="${esc(k)}">지우기</button></li>`)
      .concat(av.sort().map((k) => `<li><b class="sh-avoid">기피</b> ${label(k)} <button type="button" class="btn small" data-unavoid="${esc(k)}">풀기</button></li>`));
    box.innerHTML = rows.length ? rows.join('') : '<li class="sh-meta">아직 없어요.</li>';
  }
  $('shapeEd').addEventListener('click', (e) => {
    const u = e.target.closest('[data-unavoid]');
    if (u) { const f = shapeDestNow(); const o = Object.assign({}, S.shapeAvoid[f] || {}); delete o[u.dataset.unavoid]; S.shapeAvoid[f] = o; save(); syncShape(); return; }
    const dd = e.target.closest('[data-dest]');
    if (dd && !dd.disabled) { shapeDest = dd.dataset.dest === shapeForm() ? null : dd.dataset.dest; const q = shapeSel != null ? selGroup() : null; if (q) shapeDraft = draftOf(q); syncShape(); renderBoard(viewK); return; }
    const b = e.target.closest('[data-forget]');
    if (!b) return;
    const form = shapeDestNow();
    const o = Object.assign({}, S.shapeFix[form] || {});
    delete o[b.dataset.forget];
    S.shapeFix[form] = o;
    save();
    syncShape();
  });
  $('jdShapeFix').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setShapeOpen(!shapeOpen); });
  /* 단어 ↔ 문장의 추천 칸은 쌓인 문장 수를 따라 움직인다 (12-13): 열둘 넘게 쌓이면 '가끔 문장', 적으면 '새 조합만'.
   *  사용자: "점이 이동해야한다면, 게이지가 점에 있는지 확인하고 게이지랑 같이 이동해줘 … 만약 사용자가 이동한 경우가 싫다면 그떄 수동으로 옮기면되니까":
   *  게이지가 예전 추천 칸에 있었으면 같이 옮기고, 사용자가 다른 칸에 둔 것은 그대로 */
  const sentCount = () => Object.keys(sentPool(shapeForm()) || {}).length; // 어느 모양에서 저장했든 꺼내 칠 수 있는 문장 (지금 모양에서 기피한 것은 빼고)
  const sentRecV = (n = sentCount()) => (n >= 12 ? 0.5 : 0); // 열둘 넘게 쌓이면 '문장 자주', 아니면 '기본'
  function syncSentW() { // 게이지 단어 ↔ 문장: 값 · 추천 칸 · 쌓인 문장 수
    const n = sentCount();
    const rv = sentRecV(n);
    if (sentFresh) { sentFresh = false; S.jamSentW = rv; S.jamSentRec = rv; save(); } // 열 때는 늘 추천 칸에서
    if (S.jamSentRec !== rv) { // 추천 칸이 옮겨 갔다: 게이지가 예전 추천 칸에 있었으면 같이
      if (S.jamSentRec != null && S.jamSentW === S.jamSentRec) S.jamSentW = rv;
      S.jamSentRec = rv;
      save();
    }
    const i = stepIdx(SENT_STEPS, S.jamSentW || 0);
    const ri = stepIdx(SENT_STEPS, rv);
    const g = $('jdSentW');
    g.value = String(i);
    g.style.setProperty('--p', `${(i / (SENT_STEPS.length - 1)) * 100}%`);
    g.setAttribute('aria-valuetext', SENT_STEPS[i].name);
    $('jdSentWrap').querySelector('.jf-rec').style.setProperty('--r', String(ri / (SENT_STEPS.length - 1)));
    $('jdSentWrap').title = `단어 ↔ 문장: ${SENT_STEPS[i].name}${i === ri ? ' (추천)' : ''} — ${SENT_STEPS[i].hint}. 추천 칸은 저장한 문장이 열둘 넘게 쌓이면 '문장 자주'로 옮겨 가요. 더블클릭하면 추천 칸으로`;
    $('jdSentN').textContent = `${n}개`;
  }
  $('jdSentW').addEventListener('dblclick', () => { S.jamSentW = sentRecV(); save(); syncSentW(); }); // 추천 칸으로 (리셋)
  $('jdSentW').addEventListener('input', () => { S.jamSentW = SENT_STEPS[clampNum($('jdSentW').value, 0, SENT_STEPS.length - 1, 0, true)].v; save(); syncSentW(); });
  $('shapeClose').addEventListener('click', () => setShapeOpen(false));
  $('shapePrev').addEventListener('click', () => shapeStep(-1));
  $('shapeNext').addEventListener('click', () => shapeStep(1));
  $('shapeSave').addEventListener('click', shapeSave);
  $('shapeForget').addEventListener('click', shapeForget);
  $('shapeAvoid').addEventListener('click', () => { // 이 모양(공통이면 두 폼)에서 기피: 잼 파트너가 이 단어 · 문장을 안 친다 (사용자: "진짜 어거지로 쳐야하는 라인들은 아예 빼고")
    const q = selGroup();
    if (!q || q.note) return;
    const f = shapeDestNow();
    const key = selKey(q);
    const o = Object.assign({}, S.shapeAvoid[f] || {});
    const ak = storedKey(o, key);
    if (ak) delete o[ak]; else o[key] = true;
    S.shapeAvoid[f] = o;
    save();
    syncShape();
  });
  $('shapeReset').addEventListener('click', () => { if (shapeSel == null) return; const keep = shapeMulti.slice(); shapeSelect(shapeSel); if (keep.length > 1) { shapeMulti = keep; const q = selGroup(); shapeDraft = draftOf(q); syncShape(); renderTimeline(); renderBoard(viewK); } });
  document.body.appendChild($('shapeEd'));
  /* 판이 지판을 가리지 않게 (12-13, 사용자: "고치기 판이 지판을 침범하는데....!!!"): 판 높이만큼 아래를 비우고, 열 때 지판 아래끝이 판 위로 오게 내린다 */
  const sheetH = () => document.documentElement.style.setProperty('--sheet-h', `${$('shapeEd').offsetHeight}px`);
  if (window.ResizeObserver) new ResizeObserver(sheetH).observe($('shapeEd'));
  sheetH();
  function boardAboveSheet() {
    if (!shapeOpen) return;
    const b = $('board').getBoundingClientRect();
    const top = window.innerHeight - $('shapeEd').offsetHeight - 8;
    if (b.bottom > top) window.scrollBy({ top: b.bottom - top, behavior: 'smooth' });
  }
  document.body.appendChild($('tuneEd')); // 판은 화면에 붙어 있어야 해서 body 바로 밑으로 (안쪽 칸에 들어 있으면 그 칸 기준으로 붙는다)
  function syncMel() {
    const open = tuneOn();
    document.body.classList.toggle('mel-open', open);
    $('tuneEd').classList.toggle('open', open);
    $('melBtn').setAttribute('aria-expanded', String(open));
    // 열어도 같은 자리에서 바로 닫는다 (사용자: "잘못눌렀을때 같은위치에서 바로 끄고싶으니까"). 코드진행 편집 중에는 못 써서 흐리게 (숨기지 않는다)
    $('melBtn').disabled = isLine();
    $('melBtn').setAttribute('aria-pressed', String(open));
  }
  function setMel(open) {
    if (open && isLine()) return;
    if (open && voiceOpen) setVoiceOpen(false);
    if (open !== tuneOn()) $('tuEdit').click(); // 멜로디 찍기 켜고 끄기 (그 단추의 일을 그대로)
    syncMel();
  }
  $('melBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setMel(!tuneOn()); });

  /* ---------- 컴핑 · 보이싱 (12-13, docs/comping.md · js/voicing.js) ----------
   *  사용자: "지판에서 점을 찍어서 만드는게 맞아. 코드 종류마다 보다는 메이져7코드가 기준이라면 그 기준에서 샾 플렛 이렇게쓸거야 단 이거는 절대 너무 이상하다 하는건 제외하기를 또 넣을꺼야"
   *  · "일단 반주기를 내가 만든 보이싱으로 세팅하는건데 소리야 끄든지 말든지" · "보이스리딩 잘 해주면 너무좋지" · "지금 솔로치는것처럼 다음코드 어떻게 칠지 딱 보이고 그러면 외우는데 좋겠지"
   *  [보이싱] → 아래 판: 지판에 C maj7을 찍어 저장 → 코드 종류 칩(C7 · Cm7 …)으로 저절로 생긴 모양 보기 · ✕로 빼기.
   *  컴핑 줄: [지판에 보이싱] 지금 · 다음 코드의 보이싱 · [반주를 보이싱으로] 반주의 코드 음을 그 보이싱으로 · 리딩 [가까이(손 박스) · 탑노트] */
  /* ---------- 보이싱 탭: 음마다 자리 매핑 (12-13) ----------
   *  사용자: "자리보기를 없애고 / 맨처음에는 C 자리만 보여서, 1도 고르기 부터 시작하는거야 / 그다음에 3도 3b도 고르기 각각 자리마다 일일히 눌러주는방식으로 매핑할래 /
   *  5도고르기 그다음에 7도고르기 하면 이제 내가 골라야하는 음만 집중해서 쳐보면서 세팅할 수 있겠지 / 그러면 고른 자리들은 또 흐리게 표기해주면 좋겠어"
   *  차례: 1 → 3 → ♭3 → 5 → ♭5 → ♯5 → 7 → ♭7 → 6 (지판엔 지금 고를 음의 자리만, 고른 자리는 흐리게). 텐션(9 · 11 · 13 무리)은 단추로 골라 찍는다.
   *  도수표에서 코드를 누르면 그 코드에 맞는 음의 자리를 모은 모양을 보여 준다 (안 찍은 음은 같은 무리에서 반음씩 옮긴 자리: 점선 금색) */
  let voiceMap = {}; // 찍는 중인 매핑 { 음: [줄, 프렛] } (C 기준)
  let voiceSkip = []; // 이 보이싱에서 안 쓰는 줄 (['5'] = 5도 안 씀: 셸 보이싱 · 파워코드면 3 · 7 · 9 · 11 · 13)
  let voiceViewSym = null; // 보기: 이 코드로 놓은 모양 (12-13, 사용자: "설정에서 보이싱 프리뷰로 볼때 Cmaj7폼으로 일단 보여주면 될것같아 그냥 다른모양도 보게 코드묶음도 다시 넣어볼까"). 보는 동안은 찍기(voiceStep) 멈춤
  const VIEW_SYMS = ['Cmaj7', 'C7', 'Cm7', 'Cm7♭5', 'C6', 'C7sus4', 'C', 'Cm', 'Cmaj9', 'C13', 'C7(♭9)', 'C7(♯9)', 'Cm9', 'Cm11'];
  const viewLabel = (x) => x.replace('maj7', 'M7').replace('maj9', 'M9');
  let voiceStep = '1'; // 지금 찍는 도수 줄 ('1' · '3' · '5' · '7' · '9' · '11' · '13'). 그 줄의 음들(3이면 3 · ♭3)을 같이 보여 주고 둘 다 찍는다
  /* 줄 하나씩 (12-13, 사용자: "다른도수음을 누르는순간 다른도수는 해제되는거야 / 1도음은 시작이고 / 3도음누르면 1도음 잔상있고 (지금처럼) / 5도음 누르면 3도음 잔상만 남고 5도음고르기 집중모드로 들어가고 /
   *  근데 생각해보니까 어차피 해당 도수음마다 나란히 있으니까 3도랑 3b이랑 같이 보여주고 두개 찍어서 누를 수 있게해줘 / 그런식으로 3도고르고 5도고르고 7도고르고 9도고르고 11도 고르고 13도 고를꺼야!!!") */
  const VLINES = ['1', '3', '5', '7', '9', '11', '13'];
  const lineKeys = (L) => { const g = VO.GRID.find((x) => x[0] === L); return g ? g[1].map((v) => VO.gridKey(L, v)) : []; }; // 그 줄의 음들 (5면 5 · ♭5 · ♯5)
  const prevLine = (L) => VLINES[VLINES.indexOf(L) - 1] || null;
  const CORE = ['1', '3', '♭3', '5', '♭5', '♯5', '7', '♭7', '6'];
  const voiceSaved = () => (voiceSelId ? S.voicings.find((v) => v.id === voiceSelId) || null : null);
  const voiceTpl = () => (Object.keys(voiceMap).length ? { id: voiceSelId || 'draft', map: voiceMap, skip: voiceSkip } : null);
  const voiceQChord = () => { if (!voiceGrid) voiceGrid = VO.GRID_EMPTY(); return VO.gridChord(voiceGrid); };
  const LINES = ['1', '3', '5', '7']; // 도수표에서 차례로 고르는 줄 (텐션 줄은 골라도 되고 안 골라도 되고)
  const gridKeys = () => VO.GRID.filter(([c]) => voiceGrid && voiceGrid[c]).map(([c]) => VO.gridKey(c, voiceGrid[c])); // 도수표에서 고른 음들
  const nextLine = () => (voiceGrid ? LINES.find((c) => !voiceGrid[c]) || null : '1');
  const voiceQ = () => { const c = voiceQChord(); return c.quality === 'maj7' && !c.tensions.length ? 'maj7' : c.quality; };
  // 도수표의 코드로 모은 모양 (찍은 자리들 가운데쯤에 가까운 것)
  function voiceVariant() {
    const tpl = voiceTpl();
    if (!tpl) return null;
    const ps = VO.placements(tpl, voiceQChord());
    if (!ps.length) return null;
    const fr = Object.values(voiceMap).map((x) => x[1]);
    const f0 = fr.reduce((a, b) => a + b, 0) / fr.length;
    return ps.reduce((b, p) => (Math.abs((p.lo + p.hi) / 2 - f0) < Math.abs((b.lo + b.hi) / 2 - f0) ? p : b));
  }
  const mappedOf = (keys) => keys.filter((k) => voiceMap[k]).map((k) => ({ string: voiceMap[k][0], fret: voiceMap[k][1], label: k }));
  // 보기: 그 코드에서 이 보이싱이 놓이는 모양 (적힌 텐션까지, 찍은 자리 가까이). 텐션 자리가 없으면 텐션 없는 모양 + missing
  function voiceViewShape() {
    const tpl = voiceTpl();
    if (!tpl || !voiceViewSym) return null;
    const ch = TH.parseChord(voiceViewSym);
    const ts = VO.writtenTensions(ch);
    let ps = ts.length ? VO.tensionShapes(tpl, ch, ts, true).filter((x) => x.ten.split(',').length === ts.length) : VO.placements(tpl, ch);
    let missing = false;
    if (!ps.length && ts.length) { ps = VO.placements(tpl, ch); missing = true; }
    ps = ps.filter((x) => VO.spanOk(x.cells));
    if (!ps.length) return { cells: [], missing: true, none: true };
    const fr = ['1', '3', '5', '7'].filter((k) => voiceMap[k]).map((k) => voiceMap[k][1]);
    const f0 = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : 5;
    const best = ps.reduce((b, x) => (Math.abs((x.lo + x.hi) / 2 - f0) < Math.abs((b.lo + b.hi) / 2 - f0) ? x : b));
    // 이 폼에서 쓰일 모든 음 (점선): 찍은 자리 + 저절로 옮긴 자리, 놓인 모양과 같은 옥타브로 (12-13, 사용자: "코드보기에서 해당 폼에서 사용될 모든 음도 점선으로 보여줘 CM7이라도 3b음이 어디갈지 보고싶어")
    const kOf = (c) => c.key || c.deg;
    const ref = best.cells.find((c) => kOf(c) && VO.mapCell(voiceMap, kOf(c)));
    const d = ref ? ref.fret - VO.mapCell(voiceMap, kOf(ref)).fret : 0; // 놓인 모양이 찍은 자리에서 옥타브 옮겨졌으면 점선도 같이
    const taken = new Set(best.cells.map((c) => `${c.string}:${c.fret}`));
    const seen = new Set();
    const all = [];
    VO.MAP_KEYS.forEach((k) => {
      if (voiceSkip.includes(VO.MAP_STEPS.find((x) => x[1].includes(k))[0])) return; // 안 쓰는 줄은 빼고
      const c = VO.mapCell(voiceMap, k);
      if (!c) return;
      const f = c.fret + d;
      const at = `${c.string}:${f}`;
      if (f < 0 || f > FB.MAX_FRET || taken.has(at) || seen.has(at)) return;
      seen.add(at);
      all.push({ string: c.string, fret: f, label: k });
    });
    return { cells: best.cells, all, missing, noRoot: !!best.noRoot };
  }
  function voiceEditOverlay() {
    if (!voiceStep) return { now: [] };
    const others = VLINES.filter((L) => L !== voiceStep);
    return { now: mappedOf(lineKeys(voiceStep)), next: mappedOf([].concat(...others.map(lineKeys))), edit: true }; // 이 줄의 찍은 자리 · 다른 줄에서 찍은 자리는 다 잔상(점선)으로 쌓인다 (사용자: "그 점선 잔상은 계속 누적되어야해 이 폼을 구성하는 코드 모양이야")
  }
  // 이 줄의 음들이 나는 자리 (C 기준, 지판 전체): ♮ 금색 · ♭ 청록 · ♯ 회색
  function voiceStepDots() {
    if (!voiceStep) return [];
    const out = [];
    lineKeys(voiceStep).forEach((k) => {
      if (voiceMap[k]) return; // 찍은 음은 자리 점을 끈다 (빼면 다시) (사용자: "1도음 골랐으면 지판에서 1도 보여주는것도 꺼줘야해 … 3도음만 끄고 3플렛음 골랏으면 걔도 꺼주고")
      const pc = VO.KEY_SEMIS[k];
      const kind = k.startsWith('♭') ? 'tension' : k.startsWith('♯') || k === '4' ? 'chord' : 'target';
      for (let s2 = 1; s2 <= 6; s2++) for (let f = 0; f <= FB.MAX_FRET; f++) if (mod(FB.midiAt(s2, f), 12) === pc) out.push({ string: s2, fret: f, kind, label: k });
    });
    return out;
  }
  function voiceToggle(c) {
    if (!voiceStep) return;
    const pc = mod(FB.midiAt(c.string, c.fret), 12);
    const k = lineKeys(voiceStep).find((x) => VO.KEY_SEMIS[x] === pc);
    if (!k) return; // 이 줄의 음 자리만
    const cur = voiceMap[k];
    const m = Object.assign({}, voiceMap);
    if (cur && cur[0] === c.string && cur[1] === c.fret) delete m[k]; // 다시 누르면 빠진다 (자리 점은 그대로 보인다)
    else m[k] = [c.string, c.fret];
    voiceMap = m;
    backing.preview(Object.assign(previewVols(), { target: FB.midiAt(c.string, c.fret), targetVol: 0.8, dur: 0.4 })).catch(() => {});
    syncVoice();
    voiceRender();
  }
  function voiceLoad(id) { // 저장한 보이싱을 펼쳐 놓고 고친다 (예전 '줄마다 도수' 보이싱은 CM7 자리로 매핑으로 바꾼다)
    const v = S.voicings.find((x) => x.id === id);
    if (!v) return;
    voiceSelId = id;
    voiceSkip = (v.skip || []).slice();
    if (v.map) voiceMap = Object.assign({}, v.map);
    else {
      const ps = VO.placements(v, VREF);
      const p = ps.length ? ps.reduce((b, q) => (Math.abs(q.w - 5) < Math.abs(b.w - 5) ? q : b)) : null;
      voiceMap = {};
      if (p) p.cells.forEach((c) => { voiceMap[c.deg] = [c.string, c.fret]; });
    }
    voiceStep = null;
    voiceViewSym = 'Cmaj7'; // 불러오면 CM7 모양부터
    syncVoice();
    voiceRender();
  }
  function voiceSave() {
    const map = Object.assign({}, voiceMap);
    if (Object.keys(map).length < 2) { notice('두 음 넘게 찍어야 저장해요.'); return; }
    const skip = voiceSkip.slice();
    const sig = JSON.stringify(map) + JSON.stringify(skip);
    const same = S.voicings.find((v) => v.id !== voiceSelId && v.map && JSON.stringify(v.map) + JSON.stringify(v.skip || []) === sig);
    if (same) { notice(`이미 있는 보이싱이에요 (${same.name}).`); return; }
    const list = S.voicings.slice();
    if (voiceSelId && list.some((v) => v.id === voiceSelId)) { const i = list.findIndex((v) => v.id === voiceSelId); list[i] = Object.assign({}, list[i], { name: list[i].preset ? list[i].name : VO.mapName(map, skip), map, skip, made: list[i].made || Date.now() }); }
    else { const id = `v${Date.now().toString(36)}`; list.push({ id, name: VO.mapName(map, skip), map, skip, made: Date.now() }); voiceSelId = id; }
    S.voicings = list;
    save();
    syncVoice();
    syncComp();
    voiceRender();
  }
  function voiceForget(id) {
    const v = S.voicings.find((x) => x.id === id);
    if (!v || !window.confirm(`‘${v.name}’ 보이싱을 지울까요?`)) return;
    S.voicings = S.voicings.filter((x) => x.id !== id);
    const off = Object.assign({}, S.voiceOff); delete off[id]; S.voiceOff = off;
    if (voiceSelId === id) { voiceSelId = null; voiceMap = {}; voiceSkip = []; voiceStep = '1'; }
    save();
    syncVoice();
    syncComp();
    voiceRender();
  }
  function voiceOffToggle(q) { // 이 보이싱을 이 코드 종류에서 빼기 · 다시 넣기 (저장한 것만)
    if (!voiceSelId) { notice('저장한 다음에 뺄 수 있어요.'); return; }
    const off = Object.assign({}, S.voiceOff);
    const o = Object.assign({}, off[voiceSelId] || {});
    if (o[q]) delete o[q]; else o[q] = true;
    off[voiceSelId] = o;
    S.voiceOff = off;
    save();
    syncVoice();
    syncComp();
    voiceRender();
  }
  function syncVoice() {
    const tpl = voiceTpl();
    const sel = voiceSaved();
    const L = voiceStep;
    const stat = L ? lineKeys(L).map((k) => (voiceMap[k] ? `${k} ✓ <span class="sh-meta">(${voiceMap[k][0]}번줄 ${voiceMap[k][1]}프렛)</span>` : `${k} <span class="sh-meta">아직</span>`)).join(' · ') : '';
    const vs = voiceViewSym ? voiceViewShape() : null;
    $('voiceNow').innerHTML = voiceViewSym
      ? `<b class="sh-name" style="--wh:170">${esc(viewLabel(voiceViewSym))}</b> 모양${vs && vs.cells.length ? `: ${vs.cells.slice().sort((a, b) => b.string - a.string).map((c) => `${c.string}번줄 ${c.fret} <span class="sh-meta">(${esc(c.label)})</span>`).join(' · ')}${vs.noRoot ? ' · 근음 뺌' : ''}` : ''}${vs && vs.none ? ' · 이 보이싱으로는 못 잡아요' : vs && vs.missing ? ' · 이 보이싱엔 그 텐션 자리가 없어서 텐션 없이' : ''} <span class="sh-meta">· 도수표를 누르면 고치기</span>`
      : L
      ? `<b class="sh-name" style="--wh:170">${L}도 줄</b>${voiceSkip.includes(L) ? ' <b class="sh-avoid">안 씀</b>' : ''}: ${stat}${L === '1' ? ' · 1부터 시작' : ' · 흐린 점선 = 다른 줄에서 찍은 자리 (이 보이싱의 모양)'}`
      : '도수표에서 줄을 골라요.';
    $('voiceSave').disabled = !tpl || Object.keys(voiceMap).length < 2;
    $('voiceSave').textContent = sel ? '고쳐 저장' : '이 보이싱 저장';
    $('voicePlay').disabled = !tpl;
    $('voiceView').querySelectorAll('[data-vview]').forEach((b) => { b.disabled = !tpl; b.setAttribute('aria-pressed', String(b.dataset.vview === voiceViewSym)); }); // 못 쓸 때는 흐리게
    $('voiceInv').disabled = !tpl || ['1', '3', '5', '7'].filter((k) => voiceMap[k] && !voiceSkip.includes(k)).length < 2;
    $('voiceStepOff').disabled = !voiceStep || !lineKeys(voiceStep).some((k) => voiceMap[k]);
    $('voiceLineNext').disabled = !voiceStep || voiceStep === '13';
    const off = (voiceSelId && S.voiceOff[voiceSelId]) || {};
    // 도수표 (12-13): 누르면 그 코드의 모양 보기
    const ch = voiceQChord();
    const cols = VO.gridCells(VO.GRID_EMPTY()); // 줄 하나씩 찍으니 고른 조합(어보이드 · 겹침)은 안 따진다
    const side = { s: '♯ +', n: '', b: '♭ −' };
    let grid = '<div class="vg-table" role="group" aria-label="도수표: 열마다 ♯ · ♮ · ♭">';
    ['s', 'n', 'b'].forEach((v) => {
      grid += `<span class="vg-side">${side[v]}</span>`;
      cols.forEach((col) => {
        const c = col.cells.find((x) => x.v === v);
        grid += !c.exists ? '<span class="vg-cell none"></span>'
          : `<button type="button" class="vg-cell${voiceStep === col.col ? ' cur' : ''}${voiceSkip.includes(col.col) ? ' skip' : ''}${voiceMap[VO.gridKey(col.col, v)] ? ' mapped' : ''}" data-vg="${col.col}:${v}" aria-pressed="${String(voiceStep === col.col)}" title="${col.col}도 줄 찍기${voiceMap[VO.gridKey(col.col, v)] ? ` · ${VO.gridKey(col.col, v)}: ${voiceMap[VO.gridKey(col.col, v)][0]}번줄 ${voiceMap[VO.gridKey(col.col, v)][1]}프렛` : ''}">${esc(c.label)}</button>`;
      });
    });
    // 씀 ○ · 안 씀 ✕: ♯ · ♮ · ♭ 아래에 한 줄 더 (12-13, 사용자: "O X는 샵 플렛있는 그 박스에서 행하나 더 추가한 모습으로 보여줘")
    grid += '<span class="vg-side">씀</span>';
    cols.forEach((col) => { const off2 = voiceSkip.includes(col.col); grid += `<button type="button" class="vg-cell vg-ox${off2 ? ' x' : ''}" data-vskip="${col.col}" aria-pressed="${String(!off2)}" title="${off2 ? `${col.col}도 안 씀 (누르면 씀)` : `${col.col}도 씀 (누르면 안 씀: 이 보이싱에서는 이 줄의 음을 빼요. 찍어 둔 자리는 남아요)`}">${off2 ? '✕' : '○'}</button>`; });
    grid += '</div>';
    $('voiceDerived').innerHTML = grid;
    $('voiceListSum').textContent = `내 보이싱 ${S.voicings.length}개`;
    // 내 보이싱: 같은 줄 묶음(+ 안 쓰는 줄)끼리 묶고, 묶음 안에서는 원래 찍은 것 → 자리바꿈(프렛 낮은 차례) (12-13, 사용자: "같은계열로 같은줄나 어떻게 내 보이싱에서 정렬 잘 되는방법없나")
    const vInfo = (x) => {
      const m = x.map || {};
      const core = ['1', '3', '5', '7'].filter((k) => m[k] && !(x.skip || []).includes(k));
      const strs = [...new Set(core.map((k) => m[k][0]))].sort((a, b) => b - a).join('');
      const fr = core.map((k) => m[k][1]);
      return { key: x.map ? `${x.kind || ''}|${strs}|${(x.skip || []).join(',')}` : `old|${x.id}`, strs, lo: fr.length ? Math.min(...fr) : 0, inv: !!x.family || / · 자리바꿈$/.test(x.name || '') };
    };
    const KIND_NAMES = { shell: '쉘', drop2: '드롭2', drop3: '드롭3', triad: '3화음' };
    const groups = new Map();
    S.voicings.forEach((x) => { const inf = vInfo(x); if (!groups.has(inf.key)) groups.set(inf.key, { strs: inf.strs, skip: x.skip || [], kind: KIND_NAMES[x.kind] || '', items: [] }); groups.get(inf.key).items.push(Object.assign({ x }, inf)); });
    const row = (it, n) => { const x = it.x; const off3 = Object.keys(S.voiceOff[x.id] || {}).length; return `<li class="${x.id === voiceSelId ? 'sel' : ''}${it.inv ? ' inv' : ''}"><button type="button" class="btn small" data-vload="${x.id}">${it.inv ? `자리바꿈 ${'①②③④⑤⑥⑦⑧⑨'[n - 1] || n}` : '기본'} <span class="sh-meta">${esc(x.map ? ['1', '3', '5', '7'].filter((k) => x.map[k] && !(x.skip || []).includes(k)).sort((a, b) => x.map[b][0] - x.map[a][0]).join(' ') : x.name)} · ${it.lo}프렛~</span></button>${off3 ? ` <span class="sh-meta">${off3}종류 뺌</span>` : ''} <button type="button" class="btn small" data-vdel="${x.id}">지우기</button></li>`; };
    $('voiceList').innerHTML = S.voicings.length ? [...groups.values()].map((g) => {
      const items = g.items.slice().sort((a, b) => (a.inv - b.inv) || (a.lo - b.lo));
      let n = 0;
      return `<li class="vgroup"><b>${g.kind ? `${esc(g.kind)} · ` : ''}${g.strs ? `${g.strs}줄 묶음` : '예전 보이싱'}</b>${g.skip.length ? ` <span class="sh-meta">${g.skip.join(' · ')}도 안 씀</span>` : ''} <span class="sh-meta">${items.length}개</span><ul>${items.map((it) => row(it, it.inv ? ++n : 0)).join('')}</ul></li>`;
    }).join('') : '<li class="sh-meta">아직 없어요. 1부터 차례로 찍고 [이 보이싱 저장].</li>';
  }
  /* 설정의 [보이싱] 탭 (12-13, 사용자: "설정안에 보이싱 탭 하나 추가해줘 지판도 넣어줘 지판은 동그라미 안나와도 돼 지판만"): 탭에 있는 동안만 voiceOpen. 위쪽 [보이싱]은 설정을 그 탭으로 */
  let voiceBoard = null;
  function voiceRender() {
    if (voiceOpen) {
      if (!voiceBoard) voiceBoard = new Fretboard($('voiceBoard'));
      const vs = voiceViewSym ? voiceViewShape() : null;
      voiceBoard.render(vs ? { dots: [], voice: { now: vs.cells, next: vs.all || [] } } : { dots: voiceStepDots(), voice: voiceEditOverlay() });
    }
    renderBoard(viewK); // 컴핑 줄의 [지판에 보이싱]이 켜져 있으면 연주 화면 지판도
  }
  function setVoiceOpen(open) {
    if (open === voiceOpen) { if (open) { syncVoice(); voiceRender(); } return; }
    if (open) { voiceStep = '1'; voiceViewSym = null; } // 열 때는 1도 줄부터 (사용자: "1도음은 시작이고")
    voiceOpen = open;
    if (open && !voiceSelId && S.voicings.length) { voiceLoad(S.voicings[0].id); return; } // 저장한 게 있으면 첫 보이싱의 CM7 모양부터
    syncVoice();
    voiceRender();
  }
  $('voiceBoard').addEventListener('click', (e) => { if (!voiceBoard) return; const c = voiceBoard.cellAt(e.clientX, e.clientY); if (c) voiceToggle(c); });
  $('voiceBtn').addEventListener('click', (e) => { openSettings(e); setTab('voice'); });
  $('voiceNew').addEventListener('click', () => { voiceMap = {}; voiceSkip = []; voiceSelId = null; voiceStep = '1'; voiceViewSym = null; syncVoice(); voiceRender(); });
  $('voicePresets').addEventListener('click', () => { // 원형 다시 넣기: 지금 목록을 기본 원형으로 바꾼다
    if (S.voicings.length && !window.confirm('내 보이싱을 지우고 기본 원형(쉘 · 드롭2 · 드롭3 · 3화음)으로 바꿀까요?')) return;
    S.voicings = VO.presets(); S.voiceOff = {}; S.voiceBan = []; S.voicePreset = 2;
    voiceSelId = null; save(); syncComp(); voiceLoad(S.voicings[0].id);
  });
  $('voiceView').addEventListener('click', (e) => { // 보기: 그 코드로 놓은 모양 + 소리
    const b = e.target.closest('[data-vview]');
    if (!b || b.disabled) return;
    if (e.detail) b.blur();
    voiceViewSym = b.dataset.vview; voiceStep = null;
    syncVoice(); voiceRender();
    const vs = voiceViewShape();
    if (vs && vs.cells.length) backing.preview(Object.assign(previewVols(), { chord: vs.cells.map((c) => FB.midiAt(c.string, c.fret)).sort((x, y) => x - y), chordVol: 1, bassVol: 0, dur: 1.4 })).catch(() => {});
  });
  $('voiceLineNext').addEventListener('click', () => { if (!voiceStep) return; voiceStep = VLINES[VLINES.indexOf(voiceStep) + 1] || voiceStep; syncVoice(); voiceRender(); }); // 다음 줄로
  $('voiceStepOff').addEventListener('click', () => { if (!voiceStep) return; const m = Object.assign({}, voiceMap); lineKeys(voiceStep).forEach((k) => delete m[k]); voiceMap = m; syncVoice(); voiceRender(); }); // 이 줄의 찍은 자리 지우기
  $('voiceSave').addEventListener('click', voiceSave);
  // 자리바꿈 만들기 (12-13, 사용자: "6도에서 1도음이 있다고 쳐? 그러면 다음꺼인 3도음을 찾는거야 … 한번 기능은 만들어볼래?"): 위로 · 아래로 차례로 뒤집어 손에 잡히는 것만 새 보이싱으로
  $('voiceInv').addEventListener('click', () => {
    if (Object.keys(voiceMap).length < 2) return;
    if (!voiceSaved()) voiceSave(); // 찍은 것도 같이 저장
    const fam = voiceSelId;
    const core = (m) => JSON.stringify(['1', '3', '5', '7'].map((k) => m[k] || null)); // 기본 네 음 자리 (텐션은 빼고 견준다)
    const skipSig = JSON.stringify(voiceSkip);
    let added = 0;
    let filled = 0;
    let list = S.voicings.slice();
    [1, -1].forEach((dir) => {
      let m = voiceMap;
      for (let i = 0; i < 3; i++) {
        m = VO.invertMap(m, voiceSkip, dir);
        if (!m) break;
        { const core = {}; ['1', '3', '5', '7'].forEach((k) => { if (m[k] && !voiceSkip.includes(k)) core[k] = m[k]; }); m = VO.fillMap(core, voiceSkip.includes('7') ? 'triad' : ''); } // ♭ · ♯ · 텐션은 원형과 같은 규칙으로 (12-13)
        const at = list.findIndex((v) => v.map && core(v.map) === core(m) && JSON.stringify(v.skip || []) === skipSig);
        if (at >= 0) { // 이미 있는 자리바꿈: 새로 더하지 않고 텐션 자리만 채운다 (12-13, 사용자: "그럼 자리바꿈 만들기 다시 만들어야해?")
          const v = list[at];
          const nm = Object.assign({}, m, v.map); // 사용자가 찍어 둔 자리가 먼저
          if (JSON.stringify(nm) !== JSON.stringify(v.map) || !v.family) { list[at] = Object.assign({}, v, { map: nm, family: v.family || (v.id !== fam ? fam : undefined) }); filled += JSON.stringify(nm) !== JSON.stringify(v.map) ? 1 : 0; }
          continue;
        }
        list.push({ id: `v${Date.now().toString(36)}${dir > 0 ? 'u' : 'd'}${i}`, name: `${VO.mapName(m, voiceSkip)} · 자리바꿈`, map: m, skip: voiceSkip.slice(), family: fam, kind: (voiceSaved() || {}).kind, made: Date.now() });
        added++;
      }
    });
    S.voicings = list;
    save();
    notice(added || filled ? `자리바꿈 ${added}개 더함${filled ? ` · ${filled}개에 텐션 자리 채움` : ''}` : '더할 자리바꿈이 없어요 (이미 있거나 손이 안 닿아요).');
    syncVoice(); syncComp(); voiceRender();
  });
  $('voicePlay').addEventListener('click', () => { // 이 줄의 찍은 음 · 바로 앞 줄까지의 기본 모양(1 3 5 7 ♮) 소리 (보는 중이면 그 모양)
    const vs = voiceViewSym ? voiceViewShape() : null;
    if (vs) { if (vs.cells.length) backing.preview(Object.assign(previewVols(), { chord: vs.cells.map((c) => FB.midiAt(c.string, c.fret)).sort((x, y) => x - y), chordVol: 1, bassVol: 0, dur: 1.4 })).catch(() => {}); return; }
    const ms = ['1', '3', '5', '7'].concat(voiceStep ? lineKeys(voiceStep) : []).filter((k, i2, a) => a.indexOf(k) === i2 && voiceMap[k]).map((k) => FB.midiAt(voiceMap[k][0], voiceMap[k][1]));
    if (ms.length) backing.preview(Object.assign(previewVols(), { chord: ms.sort((a, b) => a - b), chordVol: 1, bassVol: 0, dur: 1.4 })).catch(() => {});
  });
  $('setVoicePane').addEventListener('click', (e) => {
    const x = e.target.closest('[data-voff]');
    if (x) { e.stopPropagation(); voiceOffToggle(x.dataset.voff); return; }
    const sk = e.target.closest('[data-vskip]');
    if (sk) { const L2 = sk.dataset.vskip; voiceSkip = voiceSkip.includes(L2) ? voiceSkip.filter((x) => x !== L2) : voiceSkip.concat(L2).sort((a, b) => VLINES.indexOf(a) - VLINES.indexOf(b)); syncVoice(); voiceRender(); return; } // 씀 ○ · 안 씀 ✕ (찍어 둔 자리는 남긴다)
    const gc = e.target.closest('[data-vg]');
    if (gc) { voiceStep = gc.dataset.vg.split(':')[0]; voiceViewSym = null; syncVoice(); voiceRender(); return; } // 도수표: 그 줄 찍기 (다른 줄은 해제, 바로 앞 줄만 잔상)
    const ld = e.target.closest('[data-vload]');
    if (ld) { voiceLoad(ld.dataset.vload); return; }
    const del = e.target.closest('[data-vdel]');
    if (del) voiceForget(del.dataset.vdel);
  });
  /* 곡 전체의 보이스 리딩 (칸마다 { tpl, cand }): 곡 · 보이싱 · 뺀 종류 · 리딩 방식이 바뀔 때만 다시 */
  // 얼터드 계획 (바퀴마다): 자동 텐션이 켜져 있을 때만. 컴핑 · 잼 파트너 · 지판이 같은 것을 본다 (voicing.js colorPlan)
  function compChords() { const out = []; for (let i = 0; i < song.length; i++) out.push(song.view(i).chord); return out; }
  function viewCycle() { return song && song.length ? Math.floor(viewK / Math.max(1, cycleLen())) : 0; } // 보는 칸이 몇째 바퀴인가 (곡이 아직 없으면 0)
  function altPlan(cycle = 0) {
    if (!VO || !S.compAuto || !song || !song.length) return null;
    const p = VO.colorPlan(compChords(), mod(Math.floor(cycle), 16), song.length + compSeed); // compPath와 같은 바퀴 수 (16바퀴마다 처음으로)
    return p.some(Boolean) ? p : null;
  }
  /* 곡 전체 리딩 (바퀴마다). 12-13, 사용자: "박스로 자리잡기 끄고 계속 돌려도 리딩이 똑같은 탑노트? 똑같은 라인으로만 연주해!" → 실제 컴핑처럼
   *  ① 앞 바퀴의 마지막 모양에서 이어 간다 (프레이즈 안에서는 안 뛴다) ② 바퀴마다 비슷하게 좋은 다른 길 (jitter)
   *  ③ 크게 옮기는 건 바퀴가 시작하는 자리에서만: 앞 바퀴 끝의 맨 위 음이 D4 ~ F♯5 밖으로 흘러갔으면 이으지 않고 새로 잡는다.
   *  바퀴는 16바퀴마다 처음으로 (그때도 새로 잡는다: 코러스 경계). 지금 바퀴를 계산하면 다음 바퀴도 미리 (재생 중 끊기지 않게) */
  const COMP_LOOP = 16;
  // 느낌 (12-13 다음날, 사용자: "간간히 쉘보이싱 느낌 풀코드느낌 이런 여러가지 느낌을 원할때가 있잖아 그건 구분해서 쓰는게 나을까" → "둘다 해보자"):
  //  자동 = 다 섞되 한 느낌을 오래 (voicing.js kindMove) · 쉘 · 풀코드(드롭2 · 드롭3) · 3화음(7도 코드에도). 그 느낌의 보이싱이 없으면 다 쓴다
  const feelHas = (f) => S.voicings.some((v) => VO.FEEL_OF[v.kind] === f);
  function feelTpls() {
    if (S.compFeel === 'auto' || !feelHas(S.compFeel)) return S.voicings;
    return S.voicings.filter((v) => VO.FEEL_OF[v.kind] === S.compFeel);
  }
  function compPath(cycle = 0) {
    if (!VO || !S.voicings.length || !song || !song.length) return null;
    const c = mod(Math.floor(cycle), COMP_LOOP);
    const chords = compChords();
    const base = JSON.stringify([compSeed, chords.map((x) => (x ? x.symbol : '')), S.voicings, S.voiceOff, S.compAuto, S.compFeel, S.voiceBan, S.compBox ? S.compBoxLo : null]);
    if (compCache.base !== base) compCache = { base, map: new Map(), dir: new Map() }; // 곡 · 보이싱 · 설정이 바뀌면 다 버린다
    if (compCache.map.has(c)) return compCache.map.get(c);
    let prev = null;
    let pp = null;
    let dir = compSeed % 2 ? 1 : -1; // 탑노트 라인이 가는 쪽: 첫 바퀴는 씨앗대로
    let startTop = null; // 첫 바퀴의 출발 음역 (맨 위 음 E4 ~ E5 가운데 씨앗대로)
    if (c === 0) startTop = 60 + (Math.floor(compSeed / 2) % 13); // C4 ~ C5
    if (c > 0) {
      pp = compPath(c - 1);
      const last = pp ? [...pp].reverse().find(Boolean) : null;
      const top = last ? Math.max(...last.cand.cells.map((x) => x.midi)) : null;
      if (last && top >= 57 && top <= 75) prev = last; // 너무 낮거나 높게 흘렀으면 바퀴 경계에서 새로 잡는다
      // 방향 (12-13, 사용자: "누군가 상행하고있으면 나도 상행 한바퀴 돌아도 계속 상행 … 하행 눈치주면 하행하고"): 낮게 끝났으면 올라가고 높게 끝났으면 내려가고, 가운데면 반쯤은 하던 쪽 그대로
      const pd = compCache.dir.get(c - 1) || -1;
      dir = top == null ? -1 : top < 61 ? 1 : top > 70 ? -1 : ((Math.imul(c, 2654435761) >>> 0) % 100 < 50 ? pd : -pd);
    }
    compCache.dir.set(c, dir);
    // 박스를 끈 채면: 첫 바퀴가 시작한 손 자리를 기준점으로 (거기서 멀어질수록 조금씩 비싸게). 첫 바퀴는 한 번 풀어 시작 자리를 얻고, 그 기준점으로 다시 푼다
    const lopt = { triad7: S.compFeel === 'triad', mode: 'top', off: S.voiceOff, center: 5, prev, jitter: compSeed + c, dir, avoid: pp, startTop, tension: S.compAuto, plan: altPlan(c), ban: new Set(S.voiceBan), box: S.compBox ? S.compBoxLo : null };
    if (!S.compBox) {
      if (compCache.anchor == null) { const first = VO.lead(chords, feelTpls(), lopt).find(Boolean); compCache.anchor = first ? (first.cand.lo + first.cand.hi) / 2 : null; }
      lopt.anchor = compCache.anchor;
    }
    const path = VO.lead(chords, feelTpls(), lopt); // 리딩은 자동(맨 위 라인 + 손 덜 움직이기), 박스를 켜면 그 안에서 · avoid: 앞 바퀴와 같은 맨 위 음은 조금 비싸게
    compCache.map.set(c, path);
    if (playing && !compCache.map.has(mod(c + 1, COMP_LOOP))) setTimeout(() => { if (playing) compPath(c + 1); }, 30); // 다음 바퀴를 미리
    return path;
  }
  function syncComp() {
    const has = S.voicings.length > 0;
    $('compRow').classList.toggle('off', !has);
    ['compShow', 'compSound'].forEach((id) => { $(id).disabled = !has; $(id).setAttribute('aria-pressed', String(has && !!S[id])); });
    $('compBoxTog').disabled = !has;
    $('compFeel').querySelectorAll('[data-feel]').forEach((b) => { b.disabled = !has || (b.dataset.feel !== 'auto' && !feelHas(b.dataset.feel)); b.setAttribute('aria-pressed', String(b.dataset.feel === S.compFeel)); }); // 그 느낌의 보이싱이 없으면 흐리게
    $('compBoxTog').setAttribute('aria-pressed', String(!!S.compBox));
    const vp = has ? compPath(viewCycle()) : null;
    const miss = vp ? vp.filter((x) => !x).length : 0;
    $('compNote').dataset.def = !has ? '[보이싱]에서 하나 이상 만들면 켤 수 있어요' : miss ? `${miss}칸은 쓸 보이싱이 없어요 (패드 소리로)` : `내 보이싱 ${S.voicings.length}개로`;
    compNoteNow(song && song.length ? slotAt(viewK) : null);
    $('compBan').disabled = !has || !(S.compShow || S.compSound); // 보이싱을 보거나 듣고 있을 때만
    $('compBanUndo').disabled = !S.voiceBan.length;
    $('compBanUndo').textContent = S.voiceBan.length ? `되돌리기 (${S.voiceBan.length})` : '되돌리기';
    $('compAuto').setAttribute('aria-pressed', String(!!S.compAuto)); // 보이싱이 없어도 누를 수 있다 (잼 파트너 · 지판의 얼터드는 보이싱 없이도)
  }
  // 자동 텐션 켜기 · 끄기 (12-13: 끔 ~ 많이 게이지였다가)
  $('compAuto').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compAuto = !S.compAuto; save(); syncComp(); renderBoard(viewK); });
  // 이 모양 빼기: 지금 칸(치는 중이면 지금 울리는 칸)의 보이싱 모양을 뺀 목록에. 리딩이 곡 전체를 다시 고른다
  $('compBan').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    const vp = compPath(viewCycle());
    const i = song && song.length ? mod(viewK, cycleLen()) : -1;
    const c = vp && i >= 0 ? vp[song.view(i).i] : null;
    if (!c) return;
    const key = VO.banKey(c.cand);
    if (!S.voiceBan.includes(key)) S.voiceBan = S.voiceBan.concat(key);
    save(); syncComp(); renderBoard(viewK);
  });
  $('compBanUndo').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); if (!S.voiceBan.length) return; S.voiceBan = S.voiceBan.slice(0, -1); save(); syncComp(); renderBoard(viewK); });
  $('compShow').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compShow = !S.compShow; save(); syncComp(); renderBoard(viewK); });
  $('compSound').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compSound = !S.compSound; save(); syncComp(); });
  $('compFeel').addEventListener('click', (e) => { const b = e.target.closest('[data-feel]'); if (!b || b.disabled) return; if (e.detail) b.blur(); S.compFeel = b.dataset.feel; save(); syncComp(); renderBoard(viewK); });
  $('compBoxTog').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compBox = !S.compBox; save(); syncComp(); renderBoard(viewK); });
  syncComp();
  syncVoice();
  $('melClose').addEventListener('click', () => setMel(false));
  $('panelClose').addEventListener('click', () => setPanel(false));
  $('panelBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setPanel(!isLine()); });

  // 드럼 패턴 (박마다 읽으니 바뀔 때만 다시 찾아 둔다)
  let drumPat = null;
  function findDrumPattern() {
    const v = S.drumPattern;
    if (v === 'custom' && S.drumCustom) return S.drumCustom;
    if (v.startsWith('mine:')) { const p = DR.library.get(v.slice(5)); if (p) return p; }
    return DR.presetById(v) || null;
  }
  function refreshDrumPattern() {
    drumPat = findDrumPattern();
    if (!drumPat) { S.drumPattern = DEFAULTS.drumPattern; drumPat = DR.presetById(S.drumPattern); }
  }
  // 드럼 패턴 다시 찾기 (없는 패턴이면 기본 패턴). 패턴은 드럼머신 창에서 고른다
  function fillDrumSelect() { refreshDrumPattern(); }
  const swingText = (v) => (v <= 50 ? '스트레이트' : `${v}%${v === 67 ? ' (셋잇단)' : ''}`);
  // 설정 서랍과 드럼머신 창의 '연습할 때' 칸
  const BOX_KEYS = ['boxShape', 'boxFamily', 'boxString', 'boxRange', 'boxTones'];
  const FORM_KEYS = ['volume', 'quiet', 'targetOct', 'countIn', 'jamShow', 'jamHand', 'jamMind', 'jamStyles', 'jamTheme', 'cellTarget', 'showNext', 'showLinks', 'showPrev', 'pearlAll', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'bandReact', 'compTone', 'jamTone', 'bandScenes'].concat(BOX_KEYS);
  function syncForm() {
    FORM_KEYS.forEach((k) => {
      const el = $(k);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!S[k];
      else el.value = String(S[k]);
    });
    updateOutputs();
    renderBoxForm();
  }
  // 설정의 모양 상자 칸: 이 모양에 다 안 들어가는 1도 줄은 흐리게, 1번+2번은 옥타브 고정, 지금 상자 설명
  function renderBoxForm() {
    const fam = SH.familyOf(song ? keyNow() : null, S.boxFamily);
    const ok = S.boxShape === 'off' ? [6, 5, 4, 3, 2, 1] : SH.stringsFor(S.boxShape, fam);
    [...$('boxString').options].forEach((o) => { o.disabled = !ok.includes(Number(o.value)); });
    // 번갈아 잇기는 두 상자부터: 1옥타브는 막고 2옥타브로 보여 준다(설정 값은 그대로, 한 모양으로 돌아가면 다시 1옥타브)
    const combo = isCombo(S.boxShape);
    const R = $('boxRange');
    R.disabled = S.boxShape === 'off';
    R.querySelector('[value="1"]').disabled = combo;
    R.querySelector('[value="2"]').textContent = combo ? '2옥타브 (두 상자: 1+2 · 2+1)' : '2옥타브 (위 옥타브 1도에서 같은 모양 하나 더)';
    R.querySelector('[value="all"]').textContent = combo ? '제한 없음 (번갈아 줄이 남는 데까지: 1+2+1 · 2+1+2)' : '제한 없음 (같은 줄 계열의 상자 전부)';
    if (combo && S.boxRange === '1') R.value = '2';
    $('boxFamily').disabled = $('boxString').disabled = $('boxTones').disabled = S.boxShape === 'off';
    const bx = boxNow();
    $('boxNow').textContent = S.boxShape === 'off' ? '꺼져 있어요. 타겟(금색)이 지판 전체에 나와요.'
      : bx ? `지금: ${boxSummary(bx)}`
        : !song || isEmpty() ? '빈 곡이라 아직 상자가 없어요. 코드가 생기면 곡의 키에 맞춰 나와요.' : '이 설정으로는 상자를 세울 자리가 없어요.';
  }
  function updateOutputs() {
    $('volumeOut').textContent = `${Math.round(S.volume * 100)}%`;
    $('volume').setAttribute('aria-valuetext', $('volumeOut').textContent);
    $('drumComp').disabled = !drumPat || !drumPat.comp;
    const bassText = !S.bass ? '베이스 꺼짐' : `베이스 ${BAND ? BAND.STYLE_NAMES[BAND.bassMode(S.bassStyle, S.drumPattern, drumPat && drumPat.feel)] : '단순'}`;
    $('dmNow').textContent = drumPat ? `지금 연습 패턴: ${drumPat.name}${drumPat.feel === 'swing' ? ` · 스윙 ${swingText(S.drumSwing)}` : ''}${S.drums ? '' : ' (드럼 꺼짐)'} · ${bassText}` : '';
  }
  const VIEW_KEYS = ['showNext', 'showLinks', 'showPrev', 'pearlAll'];
  function onSetting(e) {
    const el = e.target;
    const k = el.id;
    if (!FORM_KEYS.includes(k)) return;
    const discrete = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio';
    if (e.type === 'input' && discrete) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (typeof DEFAULTS[k] === 'number') v = Number(v);
    if (S[k] === v) return;
    S[k] = v;
    if (k === 'volume') backing.setVolume(S.volume);
    if (k === 'compTone') S.compToneSet = true; // 직접 고름
    if (k === 'jamTone') backing.jamTone = jamToneNow();
    if (k === 'quiet') backing.setQuiet(S.quiet);
    if (k === 'jamShow' && !S.jamShow) { jamQueue = []; board.jam(null); }
    if (k === 'jamStyles' || k === 'jamTheme') { jamSes = null; jamQueue = []; mindQueue = []; lvQueue = []; board.jam(null); } // 말투를 켜고 끄면 잼을 새로 시작한다 (치는 중이면 한 마디 안에 다시 친다)
    if (k === 'jamMind' || k === 'jamStyles') { mindQueue = []; syncMind(); }
    if (k === 'jamHand' && !S.jamHand) board.hand(null);
    save();
    updateOutputs();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
    if (k === 'bassStyle') syncTop(); // [베이스] 게이지 옆 칸도 같은 값으로
    if (k === 'cellTarget') renderTimeline();
    if (VIEW_KEYS.includes(k)) { renderLegend(); renderViewTools(); renderStep(viewK); }
    if (BOX_KEYS.includes(k)) { renderBoxForm(); renderViewTools(); renderStep(viewK); }
  }
  // 설정 창의 휴지통: 숨겨 둔 기능 목록 (trash.js). 꺼내 쓰기는 이 기기에만 남는다
  function renderTrash() {
    const L = TT.trash ? TT.trash.LIST : [];
    $('trashList').innerHTML = L.length ? L.map((t) => `<div class="tr-item"><label class="lt-check"><input type="checkbox" data-trash="${esc(t.id)}"${S.trashOut.includes(t.id) ? ' checked' : ''}> <b>${esc(t.name)}</b> 꺼내 쓰기</label>`
      + `<p class="hint">${esc(t.what)}<br>있던 자리: ${esc(t.where)}<br>넣은 까닭 (${esc(t.since)}): ${esc(t.why)}</p></div>`).join('') : '<p class="hint">휴지통이 비어 있어요.</p>';
  }
  $('trashList').addEventListener('change', (e) => {
    const id = e.target && e.target.dataset ? e.target.dataset.trash : null;
    if (!id) return;
    e.stopPropagation(); // 설정 칸이 아니다 (onSetting으로 가지 않게)
    S.trashOut = S.trashOut.filter((x) => x !== id).concat(e.target.checked ? [id] : []);
    if (id === 'shape-box' && !e.target.checked) S.boxShape = 'off';
    save();
    renderAll();
    const t = TT.trash.byId(id);
    notice(e.target.checked ? `‘${t.name}’을(를) 휴지통에서 꺼냈어요. ${t.where}에 다시 보여요.` : `‘${t.name}’을(를) 휴지통에 다시 넣었어요.`, 4000);
  });
  $('trashList').addEventListener('input', (e) => e.stopPropagation());
  renderTrash();
  $('settings').addEventListener('input', onSetting);
  $('settings').addEventListener('change', onSetting);
  $('settings').addEventListener('submit', (e) => e.preventDefault());
  // EQ 창 (12-13): 소리 칸은 설정과 같은 처리 (onSetting), 반주 게이지는 .toggles의 처리가 그대로 따라온다
  $('eqForm').addEventListener('input', onSetting);
  $('eqForm').addEventListener('change', onSetting);
  $('eqForm').addEventListener('submit', (e) => e.preventDefault());
  $('dmLive').addEventListener('change', onSetting);
  // 드럼머신: 고친 패턴을 적용하면 '편집한 패턴'으로 드럼을 켠다. 미리 듣기와 연습 재생이 겹치지 않게 재생은 멈춘다
  // 드럼 설정은 모두 이 창에서: 패턴(불러오기·고치기·적용), 스윙, 그리고 '연습할 때'(필인·변주·사람처럼)
  $('openDrumsTop').addEventListener('click', (e) => {
    if (!byKeyboard(e)) e.currentTarget.blur();
    if (playing || starting) stop();
    updateOutputs();
    DE.open({
      pattern: drumPat ? Object.assign({}, drumPat, { swing: S.drumSwing / 100 }) : drumPat, bpm: S.bpm, volume: S.drumVolume, getBacking: () => backing,
      onApply: (p) => {
        const saved = DR.library.get(p.id);
        const preset = DR.presetById(p.id);
        const same = (x) => x && JSON.stringify(Object.assign({}, DR.normalize(x), { swing: 0 })) === JSON.stringify(Object.assign({}, p, { swing: 0 }));
        if (preset && same(preset)) S.drumPattern = preset.id; // 기본 패턴 그대로 (스윙만 바꿔도)
        else if (saved && same(saved)) S.drumPattern = `mine:${p.id}`;
        else { S.drumCustom = p; S.drumPattern = 'custom'; }
        S.drumSwing = Math.round(p.swing * 100);
        if (!S.drums) {
          S.drums = true;
          if (S.click) S.click = false; // 메트로놈은 끈다 (알리지 않는다)
        }
        save();
        fillDrumSelect();
        syncForm();
        syncTop();
        grooveTouched();
      },
      onClose: () => { fillDrumSelect(); updateOutputs(); },
    });
  });

  // ---------- 재생 ----------
  function makeTimeline() {
    const beats = [];
    const starts = [];
    const n = cycleLen();
    for (let i = 0; i < n; i++) {
      const s = slotAt(i);
      starts.push(beats.length);
      for (let b = 0; b < s.beats; b++) beats.push({ slot: i, beatInSlot: b, beatInBar: beats.length % 4 });
    }
    return { beats, starts, perLoop: beats.length };
  }
  /* 재생 구간 (박 단위): 구간 반복이면 고른 마디들, 아니면 곡(진행) 전체
   *  { ws: 시작 박, wl: 박 수, first·last: 칸 번호, bar0: 첫 마디, bars: 마디 수, range } */
  function playWindow() {
    const sp = S.repeat === 'range' ? rangeSpan() : null;
    if (sp) {
      const first = song.barSlots(sp[0])[0];
      const last = song.barSlots(sp[1])[1];
      const ws = timeline.starts[first];
      return { ws, wl: timeline.starts[last] + slotAt(last).beats - ws, first, last, bar0: sp[0], bars: sp[1] - sp[0] + 1, range: true };
    }
    return { ws: 0, wl: timeline.perLoop, first: 0, last: cycleLen() - 1, bar0: 0, bars: barsPerCycle(), range: false };
  }
  // 지금 칸 다음에 올 칸 (구간 반복의 끝이면 구간 처음)
  function nextK(k) {
    if (playing && sched && sched.win.range && mod(k, cycleLen()) === sched.win.last) return k - (sched.win.last - sched.win.first);
    return k + 1;
  }
  let bandLast = null; // 반주 베이스: 앞 칸의 마지막 음 (재생을 시작할 때 비운다)
  const COMP = TT.comp || null; // 컴핑 리듬 (12-14, comp.js)
  let compBar = null; // 지금 마디의 컴핑 { bar(rel0부터 센 마디), plan, segs, next(다음 마디 첫 칸), feel }
  let compPrev = { anticipated: false, empty: false, name: null }; // 앞 마디의 컴핑 (앞당김 · 쉼 · 조각)
  const SCN = TT.scene || null; // 밴드 머리 (12-14 밤, scene.js)
  let sceneMap = new Map(); // 블록 번호 → { scene, stopBars, family } (재생할 때마다 새로)
  let sceneNow = null; // 지금 울리는 장면 (컴핑 줄 끝 글)
  let condShown = null; // 지금 마디의 지휘 (컴핑 줄 끝 글: 기타가 나서는 중 · 숨 고르는 중)
  let bandSt = null;   // 반주 베이스: 앞 칸이 남긴 것 (셔플 부기의 오름·내림)
  /* 잼 파트너 (12-10, jam.js · docs/jam.md): 재생하는 동안 말(짧은 멜로디)을 지어 소리로 들려준다. 지판에는 설정에서 켰을 때만 보인다 (아래 jamShow)
   *  박은 재생 구간의 처음부터 이어서 센다 (sched.rel0 + b). 라인 · 연습 줄을 들려주는 중에는 쉰다 */
  const jamVolNow = () => (S.jamSound ? S.jamVol : 0); // 잼 파트너 음량 (12-13, 사용자: "잼파트너 볼륨버튼 만들어야겠다" → 설정 EQ 탭 반주 게이지에. 처음엔 게이지를 두지 않았다: "슬라이더 이런 것도 없어")
  let jamSes = null; // 이번 재생의 잼 (재생을 시작할 때 · 끌 때 비운다)
  /* 지판에 보이기 (설정의 jamShow, 기본 끔): 머신의 음마다 손이 덜 움직이는 자리를 골라 그 음이 울릴 때 연보라 고리를 띄운다.
   *  사용자: "보여주기에 코스트가 없다면 보여주기, 일단 안보여주기 해도 상관없어". Claude는 처음엔 소리로만 받기를 권해서 꺼 둔 채로 넣었다 */
  let jamQueue = []; // [{ t(울리는 시각), dur(초), place, midi }]
  let liveHit = null; // 잼 파트너가 방금 친 음 { place, midi, t } → 지판에 기록 재생과 같은 '친 음' 모션
  let pieceQueue = []; // 1번 폼 (12-12 밤): 예약한 파트너 음마다 [{ t, unit(조각) }] → 지금 조각
  let pieceAhead = []; // 앞으로 두세 박 동안 칠 음의 조각 [{ t, unit }] (jam.js ahead) → 다음 조각 미리 보기
  let pieceNow = null; // 지금 조각
  let jamHand = { string: 3, fret: 7 }; // 머신의 손 자리 (지판 가운데에서 시작)
  function jamPlace(midi) {
    let best = null;
    let bc = Infinity;
    FB.placesOf(midi).forEach((p) => {
      if (p.fret > 15) return;
      const away = Math.abs(p.fret - jamHand.fret);
      const c = Math.max(0, away - 2) * 1.2 + away * 0.15 + 0.35 * Math.abs(p.string - jamHand.string) + (p.fret === 0 ? 0.6 : 0);
      if (c < bc) { bc = c; best = p; }
    });
    if (best) jamHand = { string: best.string, fret: jamHand.fret * 0.75 + best.fret * 0.25 };
    return best;
  }
  let jamKeep = null; // 마지막으로 친 잼 { ses, bar0, bars, name, key, bpm, at(마지막으로 예약한 박) }: 멈춘 뒤에도 [방금 들은 말 복사]가 읽는다
  const jamOn = () => !!JAM && S.jam && !melodyNow() && !isLine(); // 멜로디 편집 · 코드진행 편집 동안은 쉰다 (12-13, 사용자: "코드진행 편집에 들어가도 잼 파트너는 일시정지")
  /* 잼 파트너에게 주는 것 (말마다 읽는다). 게이지가 휴지통에 있으면(12-10 밤부터) 타겟음과 습관으로만:
   *  habits = 박물관에서 켜 둔 습관 · targets = 지판 아래 타겟음 단추에서 켜 둔 도수. 게이지를 꺼내면 예전처럼 게이지 값 + 시퀀스 습관의 켬 · 끔 */
  // 습관을 쓰는가: 처음부터 켜 둔 습관은 꺼 둔 목록에 없으면, 처음에는 꺼 둔 습관(auto: 경우의 수로 만든 것)은 켜 둔 목록에 있으면
  const habitOn = (h) => (h.auto ? S.jamHabitsOn.includes(h.id) : !S.jamHabitsOff.includes(h.id));
  // 주법(해머링 · 풀링 · 슬라이드 · 벤딩 · 겹음)은 안 쓴다: 휴지통이 아니라 참고 목록으로 옮겼다 (12-11, docs/jam.md '주법 참고 목록'). 아무 음에나 붙이던 예전 방식(jam.js articulate)은 꺼 둔다
  let jamStd = false; // 지금 잼 파트너가 스탠더드의 테마를 보고 있나 (jamNew)
  const STD_MIX = { near: 0.1, mid: 0.2 }; // 첫 바퀴 뒤: 말 열에 하나는 그 자리의 테마를 그대로, 둘은 테마를 따라 (리듬은 새로). 내가 적은 멜로디는 예전대로 (KNOB 0.45 · 0.35)
  /* 주문서 연주자 모드 (12-16 밤, 사용자: "실시간 생성기능을 없애고 … 아예 주문서에서 시작하는거로" · "6번줄 모드 이런것들은 단지 라인이 나온걸 지판에서 정갈하게 보여주기위한 수단일뿐이고 라인선택에는 영향을 끼치지 않았으면" ·
   *  "타겟음 이런것도 연주자를 관장하지 않고 그저 나중에 내가 혼자서 타겟음 진주 뜨는거에만 영향" · "박물관이 끄고키는게 큰 의미는 없을것같아 자료가 많아져서 네가 관리해줘야겠어"):
   *  연주자 모드의 잼 파트너는 주문서(말투 · 첫 바퀴 테마 · 줄거리 · 세기 · 빠르기)와 공부한 것만 따른다. 손 자리는 보이기만(view), 타겟음은 공부를 잰 그대로 3 · 7도,
   *  단어는 Claude가 관리하는 묶음(박물관에서 처음부터 켜져 있는 것: 공부 차수를 잴 때와 같은 묶음). 휴지통에서 꺼낸 것(박물관 [쓰기] · 게이지 · 끝은 1도음)은 예전처럼 들어간다 */
  const MANAGED_HABITS = () => [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  /* 맥락 (12-16 밤, 공부의 뼈대): 느낌(드럼 묶음: 재즈 · 셔플 · 발라드 = swing, 보사 = latin) | 시대(말투) | 빠르기(기준 템포: 90 아래 slow · 170 넘게 fast). 프로필이 없는 느낌(팝 · 펑크)은 null */
  function perfCtx(era) {
    const fam = SCN ? SCN.familyOf(drumPat) : 'jazz';
    const feel = ['jazz', 'shuffle', 'ballad'].includes(fam) ? 'swing' : fam === 'bossa' ? 'latin' : null;
    if (!feel) return null;
    const b = genBpm();
    return `${feel}|${era}|${b < 90 ? 'slow' : b <= 170 ? 'mid' : 'fast'}`;
  }
  const voiceRules = (v) => { const era = v === 'swing' ? 'swing' : 'bebop'; return ((TT.study && TT.study.all(era === 'swing' ? 'swing' : null, perfCtx(era))) || { rules: {} }).rules.jam || null; };
  const perfDials = () => ({
    study: voiceRules(S.perfVoice), studyAlt: S.perfVoice === 'mix' ? voiceRules('swing') : null, studyMix: S.perfVoice === 'mix' ? 0.5 : 0, // 섞기: 말마다 반반 (잼 파트너의 난수로) themeMix: jamStd ? STD_MIX : null, noTech: true,
    shapes: shapesFor(shapeForm()), // 손 모양 고치기: 자리만 바꾼다 (보이기)
    view: S.jamHold !== 'free' ? { mode: S.jamHold, shape: S.jamHoldShape, lo: S.jamHoldLo } : null, // 손 자리: 보이기만
    habits: inTrash('museum-use') ? MANAGED_HABITS() : [].concat(...JAM.MUSEUM.filter(habitOn).map((h) => h.family || [h.id])),
    targets: ['3', '7'], // 타겟음 칩은 내 진주에만 (공부는 3 · 7도로 쟀다)
    endTonic: inTrash('end-tonic') ? true : S.endTonic, // 곡의 끝에서 1도음으로 앉는 마무리 습관: 공부를 잴 때처럼 켜 둔다
    sentW: inTrash('live-gauges') ? 0 : S.jamSentW || 0, sents: inTrash('live-gauges') ? null : sentPool(shapeForm()),
    levels: { pos: 2, auto: true }, // 리듬은 판이 정한다
  });
  const jamDials = () => (perfOn() ? perfDials() : machineDials());
  const machineDials = () => Object.assign({ study: (studyNow() || { rules: {} }).rules.jam || null, themeMix: jamStd ? STD_MIX : null, noTech: true, shapes: shapesFor(shapeForm()), sents: sentPool(shapeForm()), avoid: avoidFor(shapeForm()), sentW: S.jamSentW || 0, endTonic: S.endTonic, hand: S.jamHold !== 'free' ? { mode: S.jamHold, shape: S.jamHoldShape, lo: S.jamHoldLo } : null }, inTrash('jam-dials') // 주법도 휴지통에 있으면 뺀다. hand: 손 자리 고정 (12-12)
    ? { habits: [].concat(...JAM.MUSEUM.filter(habitOn).map((h) => h.family || [h.id])), targets: S.targetSet, levels: { pos: stepIdx(DENSE_STEPS, S.jamDense), auto: !!S.jamDenseAuto || perfOn() } } // 리듬 칸 (12-14) · 연주자 모드면 늘 판이 정한 자리 (12-15): 말마다 리듬 하나를 칸의 확률로 · 자동이면 16마디에 걸쳐 잔잔 → 고조 → 잔잔 // 가족(4차의 변형들)은 한 줄로 켜고 끈다 · 간단 ↔ 복잡은 휴지통에서 꺼냄 (12-13)
    : { dense: S.jamDense, out: S.jamOut, mix: S.jamMix, seq: S.jamSeq, habitsOff: [].concat(...JAM.MUSEUM.filter((h) => h.seq && !habitOn(h)).map((h) => h.family || [h.id])) });
  /* 기록 (12-12 밤, 사용자: "잼 파트너 기록모드를 키면 ( 시작 전에 애초에 켜야해 중간에 키려면 멈추고 켜야함 ) 잼 파트너가 친 플레이가 기록이 되면서 쌓이는거야
   *  … 4마디 8마디 12마디 16마디 20마디 늘어나면서 쌓이는거야 / 거기에서 나는 특정부분 반복재생이라던지 속도를 조절해본다던지 하면서 따라쳐보고"
   *  · "기록곡으로 바꿔서 열어주고 … 저장은 안할꺼야 그냥 배우고 땡" · "기록모드를 항상 켜놓고, 우연히 오 이 라인은 따봐야겠다라고 만날것같은데").
   *  켜 두고 [시작]하면 그 재생 동안 파트너가 친 음(박자 그대로의 틱 · 음 · 지판 자리)을 쌓는다. 늘 켜 두는 쓰임이라 테이크 칸(recSlots)만큼만 남기고 앞을 마디 단위로 덮어 쓴다
   *  (처음엔 바퀴 단위였는데 32마디 곡이면 처음으로 돌아올 때 앞 바퀴가 통째로 지워졌다. 사용자: "32마디로 시작해보면 처음으로 돌아왔을때 아예 싹지우고 새로 기록되네").
   *  박은 재생 창의 처음부터 이어서 센다: 마디 번호 A = 박 / 4, 바퀴 = A / (진행 마디 수), 진행 안의 마디 = A % (진행 마디 수).
   *  [기록 열기]: 멈추고, 쌓인 바퀴만큼 진행을 이어 붙인 곡에 파트너의 음을 멜로디(tune)로 넣어 연다 (저장 안 함 · 되돌리기로 앞 곡). 멜로디 찍기를 켜서 지판에 음이 보이고 들린다 (그동안 파트너는 쉰다) */
  /* 테이크 칸 수 (12-13, 사용자: "테이크 만약에 처음꺼로 돌아가면 늘리지말고 다시 1으로 세줘 헷갈린다 1테이크에 덮어씌워지는거니까" ·
   *  "기본적으로 4테이크로 잡고 3마디 곡이라도 12마디하고 13마디부터는 1테이크로 돌아가버리고 / 만약 4테이크하면 32마디가 넘어가면 3테이크로 줄이고 2테이크로 줄이고 /
   *  32마디라도 64마디까지는 2테이크까지는 챙길까?"): 진행 4바퀴가 32마디 안이면 4칸, 3바퀴가 들어가면 3칸, 아니면 2칸 (긴 곡도 2칸).
   *  테이크는 칸 번호로 센다: 칸이 다 차면 1테이크 칸에 한 마디씩 덮어 쓴다 (남기는 마디 = 칸 수 × 진행 마디) */
  function recSlots(bars) { if (S.takeSlots >= 1 && S.takeSlots <= 4) return S.takeSlots; return bars * 4 <= 32 ? 4 : bars * 3 <= 32 ? 3 : 2; } // ▲ ▼로 고른 수가 먼저
  const recOn = () => !!rec && rec.play === playGen && playing;
  function recStart() {
    const w = sched.win;
    const win = [];
    for (let i = 0; i < w.wl; i++) {
      const info = timeline.beats[w.ws + i];
      if (!info) break;
      win.push({ chord: slotAt(info.slot).chord, start: info.beatInSlot === 0 || info.beatInBar === 0 });
    }
    rec = { fill: null, cov: null, covC: null, play: playGen, ws: w.ws, wl: w.wl, bars: w.bars, bar0: w.bar0, songBars: song.bars, sig: recSig(), from: null, off: 0, end: -1, rp: 0, pick: null, K: recSlots(w.bars), keep: recSlots(w.bars) * w.bars, win, notes: [], at: -1, name: song.name || '내 곡', key: Object.assign({}, song.key),
      mode: perfOn() ? 'perf' : 'machine', pans: [], panN: 0, solo: null, resumed: false }; // 연주자로 기록하면 테이크 = 판 (아래 '판 묶음 테이크')
  }
  /* 이어 하기 (12-12 밤, 사용자: "만약 맨처음이라고 새로만들지말고 그 만들어진만큼이 만약 10마디만 만들어져있으면 10마디까지는 그대로 치고 11마디부터 생성되면좋겠다"):
   *  같은 곡 · 같은 구간에 기록이 있으면 다시 [시작]해도 지우지 않는다. 시작한 자리를 기록 안에서 가장 앞에 있는 같은 자리에 맞추고(off),
   *  기록이 있는 곳(end까지)은 기록된 음을 그대로 치고, 그 뒤부터 잼 파트너가 새로 지어 기록에 이어 붙인다 */
  // 기록한 곡과 같은 곡인가: 코드 · 박 · 키로 본다 (기록을 열었다 닫으면 곡을 다시 불러와서 마디 배열이 새것이 된다)
  function recSig() { const d = song.toJSON(); return JSON.stringify([d.key, d.bars.map((b) => b.map((x) => [x.c, x.b]))]); }
  function recSame() { return !!rec && (rec.songBars === song.bars || rec.sig === recSig()); }
  function recResume({ fresh = false } = {}) {
    const w = sched.win;
    if (!rec || !rec.notes.length || !recSame() || rec.ws !== w.ws || rec.wl !== w.wl) return false;
    if (S.jamRecOn && jamOn()) recConvert(); // 다른 모드(연주자 · 머신)로 이어 기록하면 테이크를 그 모드의 모양으로 (지우지 않는다)
    // 고른 테이크(바퀴)의 같은 자리부터 (12-12 밤: 처음엔 늘 남은 기록의 맨 앞이었다 → 사용자가 테이크를 고른다. 처음은 마지막 테이크)
    const tk = recTakes();
    rec.off = (fresh ? Math.floor(rec.at / rec.wl) + 1 : tk.cycleOf(tk.pick)) * rec.wl; // fresh: 기록대로 치지 않고 바로 새 테이크로
    rec.pick = null; // 한 번 쓰면 다시 '마지막 테이크'로
    rec.end = rec.at;
    rec.play = playGen;
    rec.rp = 0;
    rec.solo = null;
    rec.resumed = !fresh; // 이어 하기: 적어 둔 판을 다시 쓴다 (새 테이크면 새 판)
    if (fresh && panRec()) panStopAt(rec.at); // 새 테이크: 짜 두고 못 친 다음 판은 버리고, 치던 판은 거기서 그만
    return true;
  }
  /* 기록의 테이크 (12-13 고침, 사용자: "마지막테이크를 넘어서 다시 1테이크로 넘어왔을때 … 지금처럼 한 도막을 통째로 없애는게 맞는것같기도 하다 …
   *  새로운 1테이크 할때는 1테이크가 아니라 5테이크 6테이크 테이크는 올라가는데 1테이크가 밀려서 삭제되어서 [ 2테이크 / 3테이크 / 4테이크 / 5테이크 ]"):
   *  테이크 번호는 기록을 시작한 바퀴(cBase)부터 올라가기만 한다. 남기는 것은 최근 K테이크(바퀴 통째로): 새 테이크가 시작하면 가장 오래된 테이크가 통째로 빠진다.
   *  slotOf(바퀴) = 테이크 번호, cycleOf(번호) = 바퀴. pick: 이어 하기 · 보기로 고른 번호 (null이면 마지막). step(±1) = 시간 차례로 앞 · 뒤 번호 (없으면 null) */
  function recTakes() {
    if (!rec || rec.from == null || !rec.notes.length) return null;
    const cBase = Math.floor(Math.floor(rec.from / 4) / rec.bars);
    const cB = Math.floor(Math.floor(rec.at / 4) / rec.bars);
    const kept = panRec() ? panKept() : null; // 연주자: 최근 K판이 걸친 바퀴 (판 묶음 테이크)
    const cA = kept && kept.length ? Math.max(cBase, Math.min(cB, panCyc(kept[0]).c0)) : Math.max(cBase, cB - rec.K + 1);
    const slotOf = (c) => c - cBase + 1;
    const cycleOf = (k) => k + cBase - 1;
    const ok = (c) => c >= cA && c <= cB;
    const pick = rec.pick != null && ok(cycleOf(rec.pick)) ? rec.pick : slotOf(cB);
    const step = (d) => { const c = cycleOf(pick) + d; return ok(c) ? slotOf(c) : null; };
    return { K: rec.K, cBase, cA, cB, slotOf, cycleOf, pick, now: slotOf(cB), step };
  }
  /* 판 묶음 테이크 (12-15 회사, 사용자: "1개 칸만 먹어서 1/5사이클 이런식으로 해서 5/5사이클을 채우는거야 그동안에 다음 판을 준비해서 다음테이크 묶음"
   *  · "1사이클당 1칸 기준그대로 5칸으로 늘려도 나쁘지는 않을것같은데 만약 1마디짜리 2-5 반복되는거 32마디 하면 32칸 생길까봐"):
   *  연주자 모드로 기록하면 테이크 하나 = 판 하나 (판은 대개 1분 남짓: 32마디 곡이면 1 ~ 2바퀴, 1마디 2-5는 수십 바퀴라 바퀴마다 칸이면 넘친다).
   *  음은 그대로 바퀴 차례로 쌓고 (보기 · 이어 하기 · , . 는 바퀴 단위 그대로), 판을 기록의 박에 적어 둔다: rec.pans = [{ n 테이크 번호, ob 재생 마디 → 기록 마디, plan }].
   *  남기는 것은 최근 K판 (▼ ▲가 판 수). 이어 하면 적어 둔 판을 다시 써서 밴드도 같은 줄거리 · 같은 꼭대기 자리로 (녹음된 걸 다시 트는 것처럼).
   *  머신으로 쌓은 바퀴 테이크는 연주자로 이어 기록할 때 한 바퀴짜리 칸(plan 없음, b0 · b1)이 된다 */
  const panRec = () => !!rec && rec.mode === 'perf' && Array.isArray(rec.pans);
  const panB0 = (p) => (p.plan ? (p.plan.start + p.ob) * 4 : p.b0); // 기록의 박 [b0, b1)
  const panB1 = (p) => (p.plan ? (p.plan.end + p.ob) * 4 : p.b1);
  function panCyc(p) { const c0 = Math.floor(panB0(p) / rec.wl); return { c0, c1: Math.max(c0 + 1, Math.ceil(panB1(p) / rec.wl)) }; } // 판이 걸친 바퀴 [c0, c1) (바퀴 중간에서 시작했으면 그 바퀴도)
  const panKept = () => rec.pans.filter((p) => panB0(p) <= rec.at).slice(-Math.max(1, rec.K)); // 기록이 닿은 판 가운데 최근 K개 (칸에 보이고 남는 것)
  const panLast = (p) => Math.min(rec.at, p.stop != null ? p.stop - 1 : Infinity, panB1(p) - 1); // 그 판에 기록이 닿은 마지막 박 (stop: 그 판을 그만둔 자리 — 새 테이크 · 머신으로 이어 기록)
  // 바퀴 C가 든 판: 그만둔 판은 기록이 닿은 바퀴까지만. 겹치면 나중 판 (새 테이크가 앞 판의 남은 자리를 덮는다)
  function panC1(p) { const c = panCyc(p); return p.stop != null ? Math.min(c.c1, Math.max(c.c0 + 1, Math.ceil(p.stop / rec.wl))) : c.c1; } // 그 판이 제 것으로 갖는 바퀴의 끝
  function panOfCycle(C) {
    let hit = null;
    for (const p of rec.pans) { if (C >= panCyc(p).c0 && C < panC1(p)) hit = p; }
    return hit;
  }
  // 판을 거기서 그만둔다 (새 테이크 · 머신으로 이어 기록): 아직 안 친 판은 버리고, 치던 판은 기록이 닿은 데까지만 제 바퀴로 (판의 바퀴 수는 짠 대로 보인다: '다시 8/18')
  function panStopAt(at) { rec.pans = rec.pans.filter((p) => panB0(p) <= at); rec.pans.forEach((p) => { if (p.stop == null && panB1(p) > at + 1) p.stop = at + 1; }); }
  // 바퀴 C의 테이크: { n 번호, cur 판 안 몇째 바퀴, tot 판의 바퀴 수, p 판 } (악보의 'N테이크 2/5' · 색)
  function takeOf(C) {
    if (panRec()) {
      const p = panOfCycle(C);
      if (p) { const c = panCyc(p); return { n: p.n, cur: C - c.c0 + 1, tot: c.c1 - c.c0, p }; }
      return { n: rec.panN + 1, cur: 1, tot: 1, p: null }; // 아직 판이 없는 바퀴 (두 줄 보기의 아랫줄): 다음 판의 번호
    }
    return { n: C - Math.floor(Math.floor(rec.from / 4) / rec.bars) + 1, cur: 1, tot: 1, p: null };
  }
  // 기록 중에 판이 짜이면 적어 둔다 (perfPlan). 테이크 1칸이면 채우는 판 하나만 (다음은 그 판을 되풀이)
  function panRegister(plan) {
    if (!rec || rec.play !== playGen || !panRec() || !S.jamRecOn || !jamOn() || recLoop) return plan;
    if (rec.solo && rec.solo.n != null) return plan;
    const p = { n: ++rec.panN, ob: Math.round(rec.off / 4), plan };
    rec.pans.push(p);
    if (rec.solo) rec.solo.n = p.n;
    return plan;
  }
  // 이어 하기 · 기록대로 치기: 적어 둔 판을 이번 재생의 마디로 옮겨 쓴다 (기록 마디 → 재생 마디는 −off/4). 끝의 판(plan 있는 것)들만 이어서
  function panRestore() {
    if (!rec || rec.play !== playGen || !rec.resumed || !panRec() || !recSame()) return [];
    const d = -Math.round(rec.off / 4);
    const run = [];
    for (let i = rec.pans.length - 1; i >= 0 && rec.pans[i].plan && rec.pans[i].stop == null; i--) run.unshift(rec.pans[i]); // 그만둔 판 · 머신 바퀴 앞에서 끊는다
    return run.map((p) => ARR.shift(p.plan, p.ob + d));
  }
  // 다른 모드로 이어 기록할 때: 연주자로 바뀌면 남은 바퀴 테이크마다 한 바퀴짜리 칸을, 머신으로 바뀌면 바퀴 테이크로 본다 (판 기록은 두고)
  function recConvert() {
    const want = perfOn() ? 'perf' : 'machine';
    if (!rec || (rec.mode || 'machine') === want) return;
    if (want === 'perf') {
      const tk = recTakes(); // 머신 모양(바퀴)으로 남은 테이크
      rec.pans = (rec.pans || []).filter((p) => tk && panB1(p) > tk.cA * rec.wl);
      rec.mode = 'perf';
      let n = rec.pans.reduce((m, p) => Math.max(m, p.n), 0);
      if (tk) for (let c = tk.cA; c <= tk.cB; c++) if (!panOfCycle(c)) rec.pans.push({ n: ++n, ob: 0, plan: null, b0: c * rec.wl, b1: (c + 1) * rec.wl });
      rec.pans.sort((a, b) => panB0(a) - panB0(b));
      rec.panN = n;
    } else { if (Array.isArray(rec.pans)) panStopAt(rec.at); rec.mode = 'machine'; } // 머신으로: 판은 여기서 그만 (뒤에 쌓을 바퀴는 머신 바퀴)
  }
  // 기록의 박 abs까지 닿은 판 가운데 최근 K판의 첫 틱 (그 앞 음은 버린다). K판이 안 되면 다 남긴다
  function panFrom(abs) { const st = rec.pans.filter((p) => panB0(p) <= abs); return st.length > rec.K ? panB0(st[st.length - rec.K]) * 12 : -Infinity; }
  /* 테이크 1칸 · 연주자 (단독 모드의 판): 판 하나를 기록하고, 다 차면 그 판을 기록대로 되풀이 (밴드도 같은 판을 되풀이). 덜 찼으면 그 판을 처음부터 마저 채운다.
   *  바퀴 단독 모드와 같은 약속 (12-13, 사용자: "테이크를 1개로만 설정해놓는다면 한번은 녹음하고 다음번 반복때는 재생으로 전환해줘" · "자동으로 녹음버튼 off되게끔해줘"
   *  · "모든 마디를 아직 채우지 않았다면 새로운테이크말고 계속 테이크 채우는 방향") */
  function panLoopSpan(p) { // 되풀이할 자리 (기록의 박): 판이 바퀴 중간에서 시작했으면 다음 바퀴부터 (곡의 자리가 그대로 이어지게)
    const b0 = panB0(p);
    const b1 = panB1(p);
    let L0 = Math.ceil(b0 / rec.wl) * rec.wl;
    if (L0 >= b1) L0 = Math.floor(b0 / rec.wl) * rec.wl;
    return { L0, len: b1 - L0 };
  }
  function panLoopStart(p, off) { const sp = panLoopSpan(p); recLoop = { pan: p.n, L0: sp.L0, len: sp.len, off, C: Math.floor(sp.L0 / rec.wl), d: 0, cache: null }; }
  function panSoloStart() {
    const same = !!rec && rec.notes.length > 0 && rec.from != null && recSame() && rec.ws === sched.win.ws && rec.wl === sched.win.wl;
    if (same) recConvert();
    const last = same && panRec() ? panKept().slice(-1)[0] : null;
    if (last && last.plan && rec.at < panB1(last) - 1) { // 덜 찬 판: 그 판의 되풀이 첫 바퀴부터 (찬 곳은 기록대로, 빈 곳은 새로 지어 기록)
      const tk = recTakes();
      const C = Math.floor(panLoopSpan(last).L0 / rec.wl);
      rec.pick = tk && C >= tk.cA && C <= tk.cB ? tk.slotOf(C) : null;
      recResume();
      rec.solo = { n: last.n };
    } else {
      if (!same || !recResume({ fresh: true })) recStart();
      rec.solo = { n: null }; // 첫 판이 짜이면 그 판
    }
  }
  // 단독 판을 다 채웠으면 여기서부터 되풀이 (scheduleBeat 첫머리: 이 박의 판 · 장면을 읽기 전에)
  function panSoloCheck(nAbs) {
    if (!rec || !rec.solo || rec.solo.n == null || rec.play !== playGen || recLoop || !jamOn()) return;
    const p = rec.pans.find((x) => x.n === rec.solo.n);
    if (!p || nAbs + rec.off < panB1(p)) return;
    panLoopStart(p, rec.off);
    rec.end = rec.at;
    rec.solo = null;
    S.jamRecOn = false; // 다 찼다 → 되풀이로, 기록 단추는 저절로 꺼진다
    save();
    syncRec();
  }
  // 단독 판 되풀이의 판: 기록의 판을 되풀이마다 옮겨 쓴다 (앞 · 뒤 판도 같은 판)
  function panLoopPlan(absBar) {
    const lp = recLoop;
    const p = rec.pans.find((x) => x.n === lp.pan);
    if (!p || !p.plan) return null;
    const bars = lp.len / 4;
    const L0 = lp.L0 / 4;
    const rbar = L0 + mod(absBar + lp.off / 4 - L0, bars); // 이 마디가 울리는 기록의 마디
    const d = absBar - rbar + p.ob;
    if (!lp.cache || lp.cache.d !== d) lp.cache = { d, plan: ARR.shift(p.plan, d), prev: ARR.shift(p.plan, d - bars), next: ARR.shift(p.plan, d + bars) };
    return { plan: lp.cache.plan, prev: lp.cache.prev, next: lp.cache.next };
  }
  /* 판 칸 그리기 (renderTakes): 칸 하나 = 판 하나. 글은 판 이름 · 몇째 바퀴/바퀴 수 (두 줄: 폰에서 칸이 좁다), 바닥 줄은 판이 찬 만큼.
   *  맨 끝 칸은 '다음' (연주자 모드에서 지금 판을 치는 동안 짜 둔 다음 판. 머신 모드면 흐리게, 틀은 늘 그 자리 — 사용자 12-13 "UI가 없다가 갑자기 나타나는거는 말자") */
  const panLab = (short, cur, tot) => `<b>${short}</b><i>${cur}/${tot}</i>`;
  const LIVE_TB = '#9db8b3'; // 기록하지 않는 판 칸의 색 (기록 테이크의 색과 헷갈리지 않게)
  function panCellsHTML(tk) {
    const kept = panKept();
    const shown = recShownCycle();
    const atC = Math.floor(Math.floor(rec.at / 4) / rec.bars);
    const recC = playing && recOn() && !recLoop ? atC : null;
    let html = '';
    for (let i = 0; i < tk.K; i++) {
      const p = kept[i];
      if (!p) { html += '<span class="tb tb-empty"></span>'; continue; }
      const c = panCyc(p);
      const tot = c.c1 - c.c0;
      const on = shown != null && panOfCycle(shown) === p;
      const live = recC != null && recLive && panOfCycle(recC) === p;
      const last = panLast(p);
      const cur = on ? shown - c.c0 + 1 : Math.max(1, Math.min(tot, Math.floor(Math.floor(last / 4) / rec.bars) - c.c0 + 1));
      const fill = Math.max(0, Math.min(1, (last + 1 - panB0(p)) / Math.max(1, panB1(p) - panB0(p))));
      const nm = p.plan ? p.plan.story.short || p.plan.story.name : '';
      const lab = p.plan ? panLab(nm, cur, tot) : `${p.n}테이크`;
      const what = p.plan ? `${p.n}테이크 · ${p.plan.story.name} (${tot}바퀴) · ${cur}바퀴째` : `${p.n}테이크 (머신으로 기록한 한 바퀴)`;
      html += `<button type="button" class="tb${p.plan ? ' tb-pan' : ''}${on ? ' on' : ''}${live ? ' rec' : ''}" data-take="${p.n}" style="--tb:${REC_RGB[mod(tk.K === 1 ? 0 : p.n - 1, REC_COLORS)]};--tf:${fill}" title="${what}${live ? ' (녹음 중)' : ''}: 누르면 이 판을 봐요 (다시 누르면 다음 바퀴) · [시작]하면 여기서부터 기록대로 쳐요">${lab}</button>`;
    }
    return html;
  }
  // 기록하지 않고 연주자로 치는 중 (기록 끔 · 잼 파트너 쉼): 이번 재생의 판이 어디까지 갔는지만 (누를 것 없음)
  function panLiveHTML(K) {
    const st = perf && perfAt != null ? perf.plans.filter((p) => p.start <= perfAt).slice(-K) : [];
    let html = '';
    for (let i = 0; i < K; i++) {
      const p = st[i];
      if (!p) { html += '<span class="tb tb-empty"></span>'; continue; }
      const cy = ARR.cyclesOf(p, perfAt);
      const now = perfAt < p.end;
      const cur = now ? cy.at : cy.n;
      const fill = now ? Math.max(0, Math.min(1, (perfAt + 1 - p.start) / p.len)) : 1;
      html += `<span class="tb tb-pan tb-live${now ? ' on' : ''}" data-take="${p.seq}" style="--tb:${LIVE_TB};--tf:${fill}" title="${p.story.name} (${cy.n}바퀴) · ${cur}바퀴째 — 기록을 켜 두면 테이크로 남아요">${panLab(p.story.short || p.story.name, cur, cy.n)}</span>`;
    }
    return html;
  }
  const panLiveOn = () => playing && perfOn() && !!perf && perfAt != null && perf.plans.some((p) => p.start <= perfAt);
  // '다음' 칸: 치는 중이면 지금 판 다음에 짜 둔 판, 멈춰 있으면 기록에 적어 둔 다음 판 (이어 하면 그 판으로). 단독 판이면 그 판을 되풀이 ↻
  function takeNextHTML() {
    let nx = null;
    let loop = false;
    if (perfOn()) {
      if (playing && recLoop && recLoop.pan != null && rec) { const p = rec.pans.find((x) => x.n === recLoop.pan); if (p && p.plan) { nx = p.plan; loop = true; } }
      else if (playing && rec && rec.solo && rec.solo.n != null && rec.play === playGen) { const p = rec.pans.find((x) => x.n === rec.solo.n); if (p && p.plan) { nx = p.plan; loop = true; } }
      else if (playing && perf && perfAt != null) nx = perf.plans.find((p) => p.start > perfAt) || null;
      else if (!playing && panRec() && recSame() && rec.notes.length) {
        const f = rec.K === 1 ? panKept().slice(-1)[0] : rec.pans.find((p) => p.plan && panB0(p) > rec.at);
        if (f && f.plan) { nx = f.plan; loop = rec.K === 1; }
      }
    }
    const off = !perfOn();
    const tot = nx ? ARR.cyclesOf(nx).n : 0;
    const title = off ? '다음 판 (연주자 모드에서): 지금 판을 치는 동안 다음 판을 미리 짜 둬요'
      : loop ? `다음: ${nx.story.name} 되풀이 (테이크 1칸: 기록한 판을 그대로 다시)`
        : nx ? `다음 판: ${nx.story.name} (${tot}바퀴) — 지금 판이 끝나면 이어서` : '다음 판: [시작]하면 지금 판과 다음 판을 짜 둬요';
    return `<span class="tb tb-next${off ? ' is-off' : ''}${nx ? '' : ' is-wait'}" title="${title}"><i>${loop ? '↻' : '다음'}</i><b>${nx ? nx.story.short || nx.story.name : ''}</b></span>`;
  }
  // 테이크 C가 어디까지 찼는지 (박마다). 이 재생에서 세던 것이 없으면 기록의 처음 · 끝으로 어림한다
  function recFillCov(C) {
    if (rec.covC === C && Array.isArray(rec.cov) && rec.cov.length === rec.wl) return;
    rec.cov = Array.from({ length: rec.wl }, (_, p) => { const b = C * rec.wl + p; return b >= rec.from && b <= rec.at; });
    rec.covC = C;
  }
  const recReplaying = (n) => recOn() && n + rec.off <= rec.end;
  // 기록의 박 tb(기록 창의 박)에서 시작하는 음을 기록대로 친다. 그 테이크가 보이는 중이면 지판의 지금 음 · 다음 음도 (멜로디 찍기와 같은 줄)
  function recReplayAt(tb, t, spb) {
    const a = tb * 12;
    const ns = rec.notes;
    const C = Math.floor(tb / rec.wl);
    const g0 = recLower(C * rec.wl * 12);
    // 박 안 자리는 잼 파트너가 칠 때와 같은 셈으로 (jam.js notesAt의 pos): 스윙 8분은 박 머리를 살짝 늦게 · 엇박을 드럼보다 조금 앞에, 곧게 달린 음은 고르게.
    //  지금 드럼의 스윙 · 빠르기로 세니, 드럼머신에서 스윙을 바꾸면 기록도 따라간다 (12-13: 처음엔 엇박을 드럼 스윙 그대로 둬서 파트너가 친 것보다 더 튀었다)
    const { off, lay } = JAM.feelOf(genBpm(), drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5); // 잼 파트너가 칠 때와 같은 셈 (공부 7차: 엇박은 빠르기따라)
    const pos = (k, st) => (st ? k / 12 + lay * 0.5 : k === 0 ? lay : k === 6 ? off : k / 12);
    for (let g = recLower(a); g < ns.length && ns[g].tick < a + 12; g++) {
      const x = ns[g];
      const nx = ns[g + 1];
      const b0 = pos(x.tick - a, x.st);
      const end = nx ? Math.min(x.len, nx.tick - x.tick) : x.len;
      const dur = x.dur != null ? x.dur : Math.max(0.1, (end / 12) * 0.9);
      if (jamVolNow() > 0) backing.jam(t + b0 * spb, dur * spb, x.midi, jamVolNow() * (x.vel != null ? x.vel : 0.9), x.art || null);
      if (S.jamShow && x.place) jamQueue.push({ t: t + b0 * spb, dur: dur * spb, place: x.place, midi: x.midi }); // midi: 지판의 '친 음' 글자 (없으면 화면이 멈췄다, 12-13)
      lickQueue.push({ t: t + b0 * spb, i: g - g0 }, { t: t + (b0 + dur) * spb - 0.005, i: g - g0, off: true });
    }
  }
  /* 구간 반복이면 테이크를 기록대로만 되풀이한다 (사용자: "기록대로 계속 반복이 맞지"): 구간이 기록한 창 안에 있을 때. 새로 짓지도 기록하지도 않는다 */
  function recLoopStart() {
    const w = sched.win;
    if (!w.range || !rec || !rec.notes.length || !recSame() || w.ws < rec.ws || w.ws + w.wl > rec.ws + rec.wl) return false; // 구간이 잡혀 있을 때만 (지금은 작곡의 범위뿐)
    const tk = recTakes();
    if (!tk) return false;
    recLoop = { C: tk.cycleOf(tk.pick), d: w.ws - rec.ws };
    return true;
  }
  function recBeat(abs) {
    if (!S.jamRecOn || abs <= rec.at) return; // 기록을 꺼 두었으면 쌓지 않는다
    if (rec.from == null) rec.from = abs;
    const A = Math.floor(abs / 4);
    const newBar = Math.floor(rec.at / 4) !== A;
    rec.at = abs;
    const pan = panRec() && rec.pans.length > 0; // 연주자: 테이크 = 판 (12-15)
    const from = pan ? panFrom(abs) : (Math.floor(A / rec.bars) - rec.K + 1) * rec.bars * 48; // 최근 K테이크: 새 테이크가 시작하면 가장 오래된 테이크가 통째로 빠진다 (12-13)
    if (rec.notes.length && rec.notes[0].tick < from) rec.notes = rec.notes.filter((n) => n.tick >= from);
    if (pan && from > -Infinity && panB1(rec.pans[0]) * 12 <= from) rec.pans = rec.pans.filter((p) => panB1(p) * 12 > from); // 빠진 판은 기록에서도 (번호는 판마다 적혀 있어 그대로)
    if (newBar) { syncRecOpen(); renderTakes(); if (recShowable() && Math.floor(abs / rec.wl) === recShowC) renderTimeline(); } // 지금 테이크의 띠가 새로 지은 만큼 찬다
    markRec();
  }
  /* 기록 게이지 (12-12 밤, 사용자: "코드에 레코딩 게이지가 생기게끔 … 처음마디는 첫번째색 두번째마디는 두번쨰색 세번째마디 세번째색인데 첫번째색이 지워지면서 되겠지
   *  만약에 4마디꺼 반복이면 8줄까지 쌓이니까 레코딩 선이 얇아야겠네"): 마디마다 남긴 바퀴 수만큼 가는 선을 쌓는다. 바퀴마다 색이 다르고(여덟 색을 돈다),
   *  지금 바퀴의 선은 친 만큼 차오른다. 줄 자리와 색은 테이크 칸을 따라서, 칸이 다 차면 1테이크 줄이 한 마디씩 다시 찬다 (12-13). 기록을 한 그 곡에서만 보인다 */
  function markRec() {
    syncRecOpen(); // 곡이 바뀌면 [기록 열기 · 닫기]도
    renderTakes();
    const show = false; // 코드 밑의 선(게이지)은 뺐다 (12-13, 사용자: "지금 코드 밑에 선으로 표시되잖아 그건 없애"): 테이크 블럭이 대신한다
    $('timeline').classList.toggle('has-rec', show);
    if (!show) { $('timeline').querySelectorAll('.tl-rec').forEach((el) => { if (el.firstChild) el.innerHTML = ''; }); return; }
    const A1 = Math.floor(rec.at / 4);
    const A0 = Math.max(Math.floor(rec.from / 4), A1 - rec.keep + 1);
    const h = Math.max(2, Math.min(4, Math.floor(10 / rec.K))); // 칸이 많으면 얇게 (4칸 2px · 2칸 4px)
    const cBase = Math.floor(Math.floor(rec.from / 4) / rec.bars);
    $('timeline').querySelectorAll('.tl-bar[data-bar]').forEach((el) => {
      const j = Number(el.dataset.bar) - rec.bar0;
      const box = el.querySelector('.tl-rec');
      if (!box) return;
      if (j < 0 || j >= rec.bars) { if (box.firstChild) box.innerHTML = ''; return; }
      let html = '';
      for (let c = Math.floor(A0 / rec.bars); c <= Math.floor(A1 / rec.bars); c++) {
        const A = c * rec.bars + j;
        if (A < A0 || A > A1) continue;
        const b0 = A * 4;
        const f = Math.max(0, Math.min(1, (Math.min(rec.at + 1, b0 + 4) - Math.max(rec.from, b0)) / 4));
        if (f <= 0) continue;
        const k = mod(c - cBase, rec.K); // 테이크 칸: 줄 자리와 색이 칸을 따른다 (1테이크를 덮어 쓰면 맨 위 줄이 다시 찬다)
        html += `<i class="rc${k}" style="--rf:${f};--rh:${h}px;order:${k}"></i>`;
      }
      if (box.innerHTML !== html) box.innerHTML = html;
    });
  }
  function recNote(q, place) {
    if (!S.jamRecOn || q.tick == null) return;
    // 이어 하기면 기록의 박으로 옮겨 적는다. 다시 칠 때 똑같이 들리게 친 모양도 (곧게 달린 음 · 길이 · 세기 · 주법. 12-13, 사용자: "스윙정도가 잼 파트너가 한거랑 이번에 재생할때랑 안맞는것같아")
    const art = {};
    ['dyad', 'bend', 'slide', 'legato'].forEach((k) => { if (q[k] != null) art[k] = q[k]; });
    const item = { tick: q.tick + rec.off * 12, len: q.len || 3, midi: q.midi, place: place || null, st: !!q.straight, dur: q.dur, vel: q.vel, art, wd: q.wd ? { id: q.wd.id, n: rec.play * 1000000 + q.wd.n } : null, root: q.root != null ? q.root : null, shaped: !!q.shaped }; // wd · root · shaped: 손 모양 고치기 (shaped: 저장한 손 모양으로 친 음)
    const ns = rec.notes;
    if (!ns.length || ns[ns.length - 1].tick <= item.tick) ns.push(item); else ns.splice(recLower(item.tick + 1), 0, item); // 테이크를 채우는 중이면 앞자리에 끼워 넣는다 (음은 늘 tick 차례)
  }
  // 쌓인 기록의 마디 [A0, A1] (첫 음이 든 마디부터 지금 마디까지, 없으면 null)
  function recSpan() {
    if (!rec || !rec.notes.length) return null;
    const A1 = Math.floor(rec.at / 4);
    const kept = panRec() ? panKept() : null; // 연주자: 최근 K판
    const A0 = Math.max(Math.floor(rec.notes[0].tick / 48), kept && kept.length ? panCyc(kept[0]).c0 * rec.bars : (Math.floor(A1 / rec.bars) - rec.K + 1) * rec.bars);
    return [A0, A1];
  }
  function recOpen() {
    const sp = recSpan();
    if (!sp) return;
    if (playing || starting) stop();
    const [A0, A1] = sp;
    const bars = [];
    for (let A = A0; A <= A1; A++) { // 바퀴 중간부터일 수도 있다
      const j = mod(A, rec.bars);
      const bar = [];
      for (let k = 0; k < 4; k++) {
        const x = rec.win[j * 4 + k] || rec.win[rec.win.length - 1];
        const last = bar[bar.length - 1];
        if (!last || x.start) bar.push({ c: x.chord.ascii, b: 1 }); else last.b++;
      }
      bars.push(bar);
    }
    const t0 = A0 * 48;
    const tune = LK.tuneOfTicks(rec.notes.map((n) => Object.assign({}, n, { tick: n.tick - t0 })), bars.length);
    const name = `기록 · ${rec.name}`;
    song.groove = grooveNow();
    const back = { entry: { name: song.name, data: song.toJSON() }, saved: !!song.saved, tune: tuneOn(), rows: S.scoreRows };
    recView = { songBars: null, back, take: rec.bars, A0, K: rec.K, cBase: Math.floor(Math.floor(rec.from / 4) / rec.bars) }; // [기록 닫기]가 돌아갈 곡 · 테이크(바퀴)마다 색 (게이지와 같은 색: 곡의 i번째 마디 = A0 + i번째 마디)
    S.scoreRows = 'all'; // 기록은 여러 줄로 (12-12 밤, 사용자: "기록열기를 누르면 기본적으로 여러줄모드로 옮겨주고")
    if (!loadSongEntry({ name, data: { v: 2, name, key: rec.key, bars, tune } }, { saved: false, quiet: true })) { S.scoreRows = back.rows; recView = null; renderTimeline(); return; }
    recView.songBars = song.bars;
    save();
    renderTimeline(); // 테이크 색 (곡을 불러올 때 그린 것은 아직 기록 곡인 줄 몰랐다)
    markRec(); // 기록 곡에는 게이지가 없다
    if (!tuneOn()) $('tuEdit').click(); // 멜로디 찍기를 켜서 음이 지판에 보이고 들린다
  }
  /* 기록 닫기 (12-12 밤, 사용자: "기록 열기를 닫으려면어떻게해?"): 기록 곡을 보는 동안 [기록 열기]가 [기록 닫기]가 되어, 열기 전의 곡으로 돌아간다
   *  (멜로디 찍기도 열기 전대로. 기록은 그대로 남아서 다시 열 수 있다) */
  function recViewing() { return !!recView && !!song && recView.songBars === song.bars; }
  function recClose() {
    const v = recView;
    recView = null;
    if (!v) return;
    if (playing || starting) stop();
    if (tuneOn() && !v.back.tune) $('tuEdit').click();
    S.scoreRows = v.back.rows; // 악보 보기도 열기 전대로
    save();
    loadSongEntry(v.back.entry, { saved: v.back.saved, quiet: true });
    markRec();
    syncRec();
  }
  // 잼 파트너 단추의 점: 기록이 켜져 있으면 빨강, 지금 새로 기록하는 중이면 숨 쉬기 (12-13)
  function syncJamRecDot() {
    $('jamTog').classList.toggle('is-rec', !!S.jamRecOn && !tuneOn() && !isLine());
    $('jamTog').classList.toggle('is-rec-live', !!S.jamRecOn && playing && recOn() && recLive);
  }
  function syncRec() {
    syncJamRecDot();
    const b = $('jdRec');
    b.setAttribute('aria-pressed', String(!!S.jamRecOn));
    b.title = S.jamRecOn ? '기록 켜짐: 잼 파트너가 친 것을 테이크로 쌓아요 (누르면 꺼요. 치는 중에는 멈추고 바꿔요)' : '기록 꺼짐 (누르면 켜요)'; // 켜면 빨간 점 · 끄면 빈 점 (12-13: 테이크 옆 좁은 칸으로 옮김)
    b.disabled = playing || starting; // 시작 전에만 (사용자: "중간에 키려면 멈추고 켜야함")
    syncRecOpen();
  }
  function syncRecOpen() {
    const sp = recSpan();
    const o = $('jdRecOpen');
    if (recViewing()) { o.hidden = false; o.disabled = false; o.textContent = '기록 닫기'; o.title = '기록을 열기 전의 곡으로 돌아가요 (기록은 남아서 다시 열 수 있어요)'; return; }
    o.title = '쌓인 기록을 곡으로 열어요: 진행을 돈 만큼 이어 붙이고 파트너가 친 음은 멜로디로. 구간 반복 · 템포로 따라 쳐요';
    o.hidden = (!S.jamRecOn && !sp) || inTrash('rec-open'); // 테이크가 악보에 바로 나와서 휴지통에 (12-13)
    o.disabled = !sp;
    o.textContent = sp ? `기록 열기 (${sp[1] - sp[0] + 1}마디)` : '기록 열기';
  }
  /* 테이크 블럭 (12-13, 사용자: "테이크 안내는 두줄 여러줄 있는 그 왼쪽에다가 시각적인 블럭으로 해서 / 1테이크 녹음중에는 [1테이크/      /        /         ] …
   *  [ 2테이크 / 3테이크 / 4테이크 / 5테이크 ]"): K칸. 남은 테이크를 시간 차례로, 빈 칸은 비워 둔다. 보이는(고른 · 울리는) 테이크는 밝게,
   *  녹음 중인 테이크는 빨간 점과 친 만큼 차오르는 바닥. 누르면 그 테이크를 고른다 (치는 중이면 그 테이크의 지금 마디로 건너뛴다) */
  function renderTakes() {
    if (typeof syncShape === 'function') syncShape();
    const box = $('takeBlocks');
    // 틀은 프리에서 늘 보인다: 기록이 없으면 빈 칸만 (12-13, 사용자: "기본적으로 UI가 없다가 갑자기 나타나는거는 말자 … 테이크가 들어갈 틀이 녹음이 없더라도 빈상태로 있는거야").
    //  기록을 꺼 두면 흐리게 (못 쓰는 칩은 숨기지 않고 회색으로)
    box.hidden = !song || isEmpty(); // 작곡 패널을 열어도 그대로 (12-13: "이제 쌍둥이가 아니라 한개를 쓰는거야")
    { const K = rec && recSame() ? rec.K : recSlots(barsPerCycle()); $('takeLess').disabled = playing || starting || K <= 1; $('takeMore').disabled = playing || starting || K >= 4; }
    $('takeWrap').hidden = box.hidden; // 기록 칸도 같이
    const has = !!rec && recSame() && !recViewing(); // 기록을 꺼도 쌓인 테이크는 그대로 (12-13, 사용자: "녹음버튼을 꺼봤더니 기록된 테이크도 숨김이 되었어")
    const tk = has ? recTakes() : null;
    const live = !tk && panLiveOn(); // 기록 없이 연주자로 치는 중: 판이 어디까지 갔는지만 (12-15)
    box.classList.toggle('off', !S.jamRecOn && !(rec && recSame() && rec.notes.length) && !live); // 기록이 꺼져 있고 테이크도 없을 때만 흐리게
    if (box.hidden) return;
    const next = takeNextHTML(); // 맨 끝 '다음' 칸 (12-15: 다음 판)
    if (!tk) {
      const html = (live ? panLiveHTML(recSlots(barsPerCycle())) : '<span class="tb tb-empty"></span>'.repeat(recSlots(barsPerCycle()))) + next;
      box.title = live ? '' : S.jamRecOn ? '기록 테이크: 잼 파트너를 켜고 [시작]하면 여기에 테이크가 쌓여요' : '기록을 꺼 두었어요 ([○ 기록 끔]을 누르면 켜져요)';
      if (box._html !== html) { box._html = html; if (live) takesSwap(box, html); else box.innerHTML = html; }
      return;
    }
    box.title = '';
    if (panRec()) { const html = panCellsHTML(tk) + next; if (box._html !== html) { box._html = html; takesSwap(box, html); } return; } // 연주자: 칸 하나 = 판 하나
    const shown = recShownCycle();
    const recC = playing && recOn() && !recLoop ? Math.floor(Math.floor(rec.at / 4) / rec.bars) : null;
    let html = '';
    for (let i = 0; i < tk.K; i++) {
      const c = tk.cA + i;
      if (c > tk.cB) { html += '<span class="tb tb-empty"></span>'; continue; }
      const n = tk.slotOf(c);
      const live = c === recC && recLive;
      const fill = live ? Math.max(0, Math.min(1, (rec.at + 1 - c * rec.wl) / rec.wl)) : 1;
      const lab = tk.K === 1 ? '1테이크' : `${n}테이크`; // 1칸이면 늘 1테이크 (단독 모드)
      html += `<button type="button" class="tb${c === shown ? ' on' : ''}${live ? ' rec' : ''}" data-take="${n}" style="--tb:${REC_RGB[mod(tk.K === 1 ? 0 : n - 1, REC_COLORS)]};--tf:${fill}" title="${lab}${live ? ' (녹음 중)' : ''}: 누르면 이 테이크를 봐요 · [시작]하면 여기서부터 기록대로 쳐요">${lab}</button>`;
    }
    html += next;
    if (box._html !== html) { box._html = html; takesSwap(box, html); } // 지난번에 쓴 글과 견준다 (움직이는 중의 style 때문에 innerHTML은 늘 달라 보인다)
  }
  /* 테이크가 밀릴 때 (12-13, 사용자: "테이크가 밀려서 삭제되는애는 아래로 떨어지면서 사라지고 나머지는 왼쪽으로 밀리게끔 새 테이크는 오른쪽에서 갑자기 생겨나는거지"):
   *  남는 블럭은 원래 자리에서 왼쪽으로 미끄러지게(FLIP), 새 블럭은 톡 생겨난다. (떨어지는 움직임은 해 보고 뺐다)
   *  움직임은 transform · opacity만 (폰에서도 싸다). 움직임 줄이기를 켠 기기에서는 그냥 바꾼다 */
  function takesSwap(box, html) {
    const nums = (el) => [...el.querySelectorAll('[data-take]')].map((b) => Number(b.dataset.take));
    const before = nums(box);
    const rects = new Map([...box.querySelectorAll('[data-take]')].map((b) => [Number(b.dataset.take), { left: b.offsetLeft, top: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight, abs: b.getBoundingClientRect() }])); // offset*은 움직이는 중의 transform을 안 탄다
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 빠지는 테이크는 따로 움직이지 않고 그냥 사라진다: 남는 블럭이 그 자리를 덮으며 미끄러져 온다 (12-13, 사용자: "뭔가 별로다 떨어지는거 없애면 자연스럽게 사라지지?")
    box.innerHTML = html;
    if (calm || !before.length) return;
    box.querySelectorAll('[data-take]').forEach((b) => {
      const n = Number(b.dataset.take);
      const r0 = rects.get(n);
      if (!r0) { if (!before.includes(n)) b.classList.add('tb-new'); return; } // 새 테이크: 톡
      const dx = r0.left - b.offsetLeft;
      if (Math.abs(dx) < 1) return;
      b.style.transform = `translateX(${dx}px)`; // 원래 자리에서
      void b.offsetWidth;
      b.style.transition = 'transform .38s cubic-bezier(.2, .7, .2, 1)';
      b.style.transform = '';
      b.addEventListener('transitionend', () => { b.style.transition = ''; }, { once: true });
    });
  }
  // 테이크 칸 늘리기 · 줄이기 (멈춰 있을 때). 줄이면 오래된 테이크부터 안 보이고, 다음 기록에서 빠진다
  function takeCount(d) {
    if (playing || starting) return;
    const now = rec && recSame() ? rec.K : recSlots(barsPerCycle());
    const v = Math.max(1, Math.min(4, now + d));
    if (v === now) return;
    S.takeSlots = v;
    save();
    if (rec) { rec.K = v; rec.keep = v * rec.bars; rec.pick = null; }
    takeCache.key = '';
    lickNotesChanged();
    renderTimeline();
    renderStep(viewK);
  }
  $('takeLess').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); takeCount(-1); });
  $('takeMore').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); takeCount(1); });
  $('takeBlocks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-take]');
    if (!b) return;
    if (e.detail) b.blur();
    const tk = recTakes();
    if (!tk) return;
    const n = Number(b.dataset.take);
    if (panRec()) { // 연주자 (12-15): 칸 = 판. 누르면 그 판의 첫 바퀴, 보고 있는 판을 다시 누르면 다음 바퀴 (끝이면 처음으로). 치는 중이면 그 판의 첫 바퀴로 건너뛴다
      const p = rec.pans.find((x) => x.n === n);
      if (!p) return;
      const c = panCyc(p);
      const lo = Math.max(c.c0, tk.cA);
      const hi = Math.min(panC1(p) - 1, tk.cB);
      if (lo > hi) return;
      const shownP = recShownCycle();
      if (playing) {
        if (recShowC != null && panOfCycle(recShowC) === p) return;
        rec.pick = tk.slotOf(lo);
        seek(song.barSlots(Math.min(song.barsTotal - 1, slotAt(mod(viewK, cycleLen())).bar))[0], { pick: true });
        return;
      }
      const C = shownP != null && shownP >= lo && shownP <= hi && panOfCycle(shownP) === p ? (shownP + 1 > hi ? lo : shownP + 1) : lo;
      const k2 = tk.slotOf(C);
      rec.pick = k2 === tk.now ? null : k2;
      takeLook = true;
      lickNotesChanged();
      renderTimeline();
      renderStep(viewK);
      return;
    }
    if (playing) { // 치는 중: 그 테이크의 지금 마디로
      if (recShowC != null && tk.slotOf(recShowC) === n) return;
      rec.pick = n;
      seek(song.barSlots(Math.min(song.barsTotal - 1, slotAt(mod(viewK, cycleLen())).bar))[0], { pick: true });
      return;
    }
    rec.pick = n === tk.now ? null : n;
    takeLook = true; // 눌렀으니 지판에도 그 테이크의 음
    lickNotesChanged();
    renderTimeline();
    renderStep(viewK);
  });
  $('jdRec').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    if (playing || starting) return;
    S.jamRecOn = !S.jamRecOn;
    save();
    syncRec();
    renderTakes();
  });
  $('jdRecOpen').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); if (recViewing()) recClose(); else { recOpen(); syncRec(); } });

  /* 컴핑과 같은 악보 (12-13, 사용자: "텐션 많이를 갈겨버릴거면 잼 파트너도 막 얼터드 갈겨야하고 그렇게 같이 플레이가 맞아야 맞는거지?" → "바로가보자"):
   *  [반주를 보이싱으로]가 켜져 있으면 그 칸에서 컴핑이 고른 텐션을 코드에 적힌 텐션처럼 붙여 잼 파트너에게 준다.
   *  잼 파트너는 적힌 텐션으로 스케일을 휘니까(theory.js withWritten), 컴핑이 G7에 ♭9를 누르면 파트너도 그 칸을 G7(♭9)로 친다 */
  // 컴핑 줄 끝 글: 반주를 보이싱으로 켰고 지금 칸에 컴핑 텐션이 있으면 '지금 G7(♭9) · 믹솔리디안 ♭9' (잼 파트너 · 지판이 쓰는 스케일)
  function compNoteNow(s, sc = null) {
    const el = $('compNote');
    if (!el) return;
    const c = s ? sc || compChordFor(s) : null;
    let txt = el.dataset.def || '';
    const lead = playing && condShown ? (condShown.kind === 'show' ? ' · 기타가 나서는 중 ↑' : condShown.kind === 'lay' ? ' · 기타 숨 고르는 중' : '') : ''; // 지휘 (12-15)
    const story = playing && condShown && condShown.story ? ` · ${condShown.story.name}: ${condShown.roleName}` : ''; // 연주자의 판 (12-15): '산: 쌓기'
    const band = playing && (sceneNow || story) ? `${story}${sceneNow ? ` · 밴드: ${sceneNow.scene.name}${sceneNow.stop ? ' (스톱 타임)' : ''}` : ''}${lead}` : ''; // 장면 (12-14 밤)
    if (band && !(c && c.compTen)) txt = (el.dataset.def || '') + band;
    if (c && c.compTen) {
      const sc2 = TH.keyChordScale(c, s.key);
      const named = sc2.name && !/키에 맞춘/.test(sc2.name);
      txt = `지금 ${s.chord.symbol}(${c.compTen}) · ${named ? sc2.name : sc2.tones.map((t) => t.degree || t.label).join(' ')}${band}`; // 이름 없는 스케일이면 도수로 (사용자: "얼터드를 잘 이해하지 못했으니 스케일보면 알겠지")
    } // 평소 글은 syncComp가 dataset.def에 (선언 차례에 안 묶이게)
    if (el.textContent !== txt) el.textContent = txt;
  }
  //  자동 텐션이 켜져 있으면 얼터드 계획(잼 파트너의 생각)이 먼저: 컴핑을 소리로 안 켜도 파트너 · 지판은 그 얼터드로 (12-13, 사용자: "잼 파트너가 치는 라인은 지맘대로라서 얼터드를 넣고싶다 하는데 텐션을 쳐줘야만 하는거 아니야?")
  function compChordFor(s) {
    if (!s || !s.chord) return s && s.chord;
    const ts = [];
    const plan = altPlan(s.cycle || 0);
    if (plan && plan[s.i]) ts.push(...plan[s.i]);
    if (S.compSound) { const vp = compPath(s.cycle || 0); const c = vp && vp[s.i]; if (c && c.cand.ten) c.cand.ten.split(',').forEach((t) => { if (!ts.includes(t)) ts.push(t); }); }
    if (!ts.length) return s.chord;
    const ten = ts.join(',');
    // 자동 타겟음 (12-13, 사용자: "자동 타겟음 + 자동텐션 해서 코드와 연주를 쫀쫀하게 해줄 수 있어?"): 3 · 7도 + 그 칸의 텐션 (9 · ♭9 → 9, 13 · ♭13 → 13). 잼 파트너 · 지판의 금색 점이 컴핑과 같은 색을 짚는다
    const autoTgt = S.targetMode === 'auto' ? [...new Set(['3', '7'].concat(ts.map((t) => t.replace(/[^0-9]/g, ''))))] : null;
    return Object.assign({}, s.chord, { tail: `${s.chord.tail || ''}(${ten.replace(/♭/g, 'b').replace(/♯/g, '#')})`, compTen: ten }, autoTgt ? { autoTgt } : {});
  }
  /* 스탠더드의 테마 (12-15 밤): 이 컴퓨터에만 있는 data/private/themes.js(tools/study/themes.py가 MIDI에서 뽑는다, 저작권이 있어 저장소에 안 올림)에서.
   *  곡이 그 스탠더드로 시작했고 마디 수가 그대로일 때만. 곡의 키로 옮긴다 (가까운 쪽) → [{ tick(한 박 12), len, midi }] 또는 null */
  function stdTheme() {
    const id = song && song.std;
    const th = id && window.TT.themes && window.TT.themes[id];
    const p = th && PR.byId(id);
    if (!p || !Array.isArray(th.notes) || song.barsTotal !== th.bars) return null;
    const d = mod(song.key.pc - p.key.pc + 6, 12) - 6;
    return th.notes.map(([tick, len, midi]) => ({ tick, len, midi: midi + d }));
  }
  // 추천곡 [좋아] (12-15 밤, 사용자: "야 그러면 내가 어텀리브스라는 노래 추천해줄게 나 : 그래좋아 (잼 파트너와 띵띵띵~~~)"): 그 곡을 열고 연주자 모드로 다 켜고 시작. 다음엔 다음 곡을 권한다
  function recoGo(p) {
    if (playing || starting) stop();
    if (!startSongFrom(p)) return;
    S.recoAt = mod(PR.RECO.indexOf(p.id) + 1, PR.RECO.length);
    save();
    if ($('perfGo')) $('perfGo').click(); else play();
  }
  /* 연주자 모드의 잼 파트너는 늘 '자동' 타겟 (12-16 밤): 3 · 7도 + 그 칸 컴핑의 텐션에 앉고, 공부 2차(study.js wide)처럼 다른 코드톤 · 텐션에도 가끔 앉는다.
   *  타겟 칩([자동]은 휴지통)은 내 진주에만 (사용자: "타겟음 이런것도 연주자를 관장하지 않고 그저 나중에 내가 혼자서 타겟음 진주 뜨는거에만 영향을 끼치는거지").
   *  공부 도구(tools/study/perfdump.js)도 늘 이렇게 재서, 그동안 잰 것 · 번역기가 맞춘 손잡이와 앱이 같아진다 */
  function perfChord(ch) { return !ch || ch.autoTgt ? ch : Object.assign({}, ch, { autoTgt: [...new Set(['3', '7'].concat(ch.compTen ? ch.compTen.split(',').map((t) => t.replace(/[^0-9]/g, '')).filter(Boolean) : []))] }); }
  function jamNew(from) {
    const at = (abs) => {
      const wl = sched.win.wl;
      const info = timeline.beats[sched.win.ws + mod(abs, wl)] || timeline.beats[0];
      const s = slotAt(Math.floor(abs / wl) * cycleLen() + info.slot);
      // 밴드 소식 (12-15): 스톱 타임 · 장면이 바뀌어 같이 들어오는 1박 · 장면의 기울기 · 그 마디 컴핑이 빽빽한지 (jam.js planNext)
      const bar = Math.floor(abs / 4);
      const sc = bandScene(bar);
      const pb = perfOn() ? perfBar(bar) : null; // 연주자의 판 (12-15): 같이 들어가는 1박(구간 · 장면이 바뀌는 자리, 스톱 뒤 밴드가 돌아오는 자리) · 음역
      const cb = compBar && compBar.bar === bar ? compBar.plan.hits.length : null;
      return { chord: perfOn() ? perfChord(compChordFor(s)) : compChordFor(s), key: s.key, start: info.beatInSlot === 0, beatInBar: info.beatInBar,
        stop: !!sc && sc.stop, land: info.beatInBar === 0 && (pb ? !!pb.land : !!sc && sc.inBlock === 0 && sc.change), shift: sc ? sc.scene.jam || 0 : 0, compShift: cb == null ? 0 : cb >= 4 ? -0.4 : cb === 0 ? 0.4 : 0,
        lift: pb ? pb.lift : 0,
        fill: pb ? !!pb.fill : false, // 드럼이 필인을 치는 마디 (12-17 밤: 코드톤 친구가 비켜 준다)
        rhythm: pb ? pb.rhythm : null, // 연주자: 판이 정한 리듬 줄거리 (12-15 저녁, arrange.js rhythmPath). 있으면 잼 파트너가 주사위 대신 그것을 친다
        autoPos: (() => { const c = condAt(bar); return c ? 2 + 1.5 * c.G : null; })() }; // 자동이면 리듬 칸 자리 = 지휘가 정한 기타의 세기 (12-15). 연주자 모드는 늘 판의 기타 세기
    };
    /* 곡의 멜로디(테마)를 잼 파트너에게 (12-10 밤, 사용자: "이제 메인 멜로디랑 연관을 지어 볼까!"): [a, b) 틱에서 시작하는 테마 음.
     * 잼의 틱은 재생을 시작한 창(곡 전체나 구간)을 되풀이해 센다: 창의 첫 박이 곡의 ws번째 박. 멜로디는 16분 칸 = 3틱 */
    const own = S.jamTheme && song.tune ? tuneNotes().map((n) => ({ tick: Math.round((n.bar * 16 + n.at) * 3), len: Math.max(1, Math.round(n.len * 3)), midi: n.midi })) : [];
    /* 스탠더드의 테마 (12-15 밤, 사용자: "쳣바퀴에 쳐주는게 좋은것같고 … 메인멜로디 이그노어로 따로 관리할 수 있게 빼면 파트너가 테마를 조금씩 참고하는 솔로도 짤수있겠다"):
     *  내가 적은 멜로디가 없으면 이 컴퓨터의 테마 파일에서. 이 재생의 첫 바퀴(시작한 자리부터 그 바퀴 끝까지)는 테마를 그대로 치고(head), 그 뒤로는 가끔만 인용한다 (jamDials의 themeMix) */
    const std = S.jamTheme && !own.length ? stdTheme() : null;
    const T = own.length ? own : std || [];
    jamStd = !!std;
    const head = std && S.perfHead !== false ? (Math.floor(sched.rel0 / sched.win.wl) + 1) * sched.win.wl * 12 : null; // 주문서의 [첫 바퀴는 테마] (12-16 밤) // 첫 바퀴가 끝나는 틱 (잼을 나중에 켜거나 새로 만들어도 이 재생의 첫 바퀴까지만)
    const theme = !T.length ? null : (a, b) => {
      const C = sched.win.wl * 12;
      const w0 = sched.win.ws * 12;
      const out = [];
      for (let c = Math.floor(a / C); c <= Math.floor(b / C); c++) T.forEach((x) => { const t = c * C + x.tick - w0; if (x.tick >= w0 && x.tick < w0 + C && t >= a && t < b) out.push({ tick: t, len: x.len, midi: x.midi }); });
      return out;
    };
    if (perfOn() && (S.perfEngine === 'friend' || S.perfEngine === 'skel') && window.TT.friend) return window.TT.friend.create({ at, from, bpm: () => genBpm(), cycle: sched.win.wl, theme, head, dials: jamDials, home: () => song.key, skel: S.perfEngine === 'skel' }); // 새 엔진 '코드톤 친구' (12-17). 첫 바퀴 테마는 친구가 jam.js에 맡긴다 (3판)
    return JAM.create({ at, from, bpm: () => genBpm(), styles: S.jamStyles, cycle: sched.win.wl, theme, head, dials: jamDials, home: () => song.key }); // 말투는 곡 한 바퀴마다 다시 생각한다. 게이지는 말마다 읽는다
  }
  let starting = false;
  let playBus = null; // 이 재생의 출력. 정지할 때 이것을 닫는다 (드럼 창의 칸 소리가 backing.bus를 바꿔 놓아도 맞는 것을 닫게)
  let playGen = 0; // 시작 준비가 겹칠 때 늦게 끝난 앞 준비를 버린다
  let cancelStart = false;
  let frameGen = 0;
  syncRec(); // 기록 단추 처음 모습 (starting · playing을 읽어서 그 선언 뒤에)
  // 보던 칸(작곡은 고른 칸, from을 주면 그 칸)이 든 마디의 처음부터. countIn: false면 바로 (재생 중에 바꿔서 이어 칠 때)
  async function play({ countIn = S.countIn, from = null } = {}) {
    if (playing || starting || isEmpty()) return;
    takeLook = false; // 다시 멈추면 지판엔 테이크를 안 띄운다 (테이크를 누르면 다시)
    backing.stopPreview(); // 잇기 듣기 · 후보 듣기가 곡 위에 겹치지 않게
    starting = true;
    perfBase = perfOn() ? orderBpm() : null; // 기준 템포 (12-16 밤): 주문서의 빠르기
    syncBpmOut();
    const pgen = ++playGen;
    $('playText').textContent = '준비 중…';
    cancelStart = false;
    let bus = null;
    try { bus = await backing.start(); }
    catch (err) { if (pgen === playGen) { starting = false; $('playText').textContent = '시작'; $('status').textContent = err.message; } return; }
    if (pgen !== playGen) { backing.stop(bus); return; } // 그사이 멈췄다가 다시 시작했다
    if (bus) backing.bus = bus; // 늦게 끝난 앞 준비가 출력을 바꿔 놓았을 수 있다
    starting = false;
    if (cancelStart) { backing.stop(bus); $('playText').textContent = '시작'; return; }
    playBus = bus;
    backing.setVolume(S.volume);
    playing = true;
    keepAwake(true);
    document.body.classList.add('is-playing');
    syncPerfGo();
    renderLegend(); // 범례는 치는 중 · 멈춤이 다르다 (멜로디)
    $('playText').textContent = '정지';
    const n = cycleLen();
    let start = mod(from != null ? from : isLine() ? Math.min(sel, n - 1) : tuneOn() && !recViewing() ? tuneFrom() : viewK, n); // 멜로디를 찍는 중이면 마지막 음이 든 줄의 처음부터 (기록 곡은 누른 마디부터)
    const win = playWindow();
    if (start < win.first || start > win.last) start = win.first; // 구간 밖에서 시작하면 구간 처음부터
    const bar = slotAt(start).bar;
    while (start > win.first && slotAt(start - 1).bar === bar) start--;
    sched = {
      beat: countIn ? -4 : 0,
      win,
      rel0: timeline.starts[start] - win.ws, // 구간 안에서 시작하는 박
      once: S.repeat === 'once',
      startAt: start, // 한 번: 끝나면 여기로 돌아간다
      endTime: 0,  // 한 번: 끝나는 시각 (다 예약했으면)
      nextTime: backing.now + 0.1,
      spb: 60 / S.bpm, // 한 박 길이. 템포를 바꾸면 다음 코드부터
      timer: 0,
    };
    recLoop = null;
    recShowC = null;
    liveC = null; liveCache = new Map(); liveDrawn = ''; // 녹화본처럼: 잼 파트너의 바퀴를 비운다
    recLive = false;
    if (rec) rec.fill = null;
    /* 구간과 기록 (12-13, 사용자: "시프트로 선택을 하면 무조건 재생모드인거야 / 단! 처음부터 끝까지 다 범위지정을 한다면 그것만 한번 기록모드로 가는거야!"):
     *  구간(일부) = 재생 모드: 고른 테이크를 기록대로 되풀이만 하고 새로 기록하지 않는다 (기록이 없으면 파트너가 그냥 친다).
     *  처음부터 끝까지 = 한 번 기록: 새 테이크 하나를 기록하며 한 바퀴 치고 멈춘다. 구간 없음 = 늘 하던 대로 (이어 하기 · 쌓기) */
    if (!S.jamRecOn && jamOn() && rec && rec.notes.length) { // 기록을 꺼 둔 채: 쌓인 테이크는 기록대로 치고(구간이면 되풀이), 그 뒤 새로 짓는 건 기록하지 않는다
      const one = recSlots(sched.win.bars) === 1 && recSame() && rec.ws === sched.win.ws && rec.wl === sched.win.wl ? recTakes() : null;
      const oneP = one && panRec() ? panKept().slice(-1)[0] : null; // 연주자로 기록한 판 (12-15)
      if (one && S.repeat === 'all' && oneP && oneP.plan) panLoopStart(oneP, panLoopSpan(oneP).L0); // 테이크 1칸 · 연주자: 그 판을 통째로 되풀이 (밴드도 같은 판)
      else if (one && S.repeat === 'all') recLoop = { C: one.cB, d: 0 }; // 테이크 1칸 (단독 모드): 그 테이크만 되풀이 (같은 날, 사용자: "그냥 1테이크만있으면 의도한 1테이크 단독모드야")
      else if (S.repeat === 'range') recLoopStart();
      else if (S.repeat !== 'once') recResume();
    } else if (S.jamRecOn && jamOn()) {
      if (S.repeat === 'range') recLoopStart();
      else if (S.repeat === 'once') { if (!recResume({ fresh: true })) recStart(); }
      else if (recSlots(sched.win.bars) === 1 && perfOn()) panSoloStart(); // 테이크 1칸 · 연주자: 판 하나를 기록하고 다 차면 그 판을 되풀이 (12-15)
      else if (recSlots(sched.win.bars) === 1) { // 테이크 1칸: 한 바퀴 새로 기록하고, 다음 바퀴부터는 그 테이크를 기록대로 되풀이 (12-13, 사용자: "테이크를 1개로만 설정해놓는다면 한번은 녹음하고 다음번 반복때는 재생으로 전환해줘")
        /* 기록이 켜져 있으면: 그 테이크가 아직 다 안 찼으면 그 테이크를 마저 채우고 (찬 곳은 기록대로, 빈 곳은 새로 지어 기록),
         *  다 차 있으면 새로 한 바퀴 (덮어씀). 다 차면 기록 단추가 저절로 꺼지고 되풀이로 (아래 scheduleBeat의 fill).
         *  사용자: "그러면 자동으로 녹음버튼 off되게끔해줘" · "한테이크 단독모드일떄 모든 마디를 아직 채우지 않았다면 새로운테이크말고 계속 테이크 채우는 방향이었으면 좋겠어" */
        const same = rec && rec.notes.length && rec.from != null && recSame() && rec.ws === sched.win.ws && rec.wl === sched.win.wl;
        let C = null;
        if (same) { recConvert(); const tk = recTakes(); if (tk) { C = tk.cB; recFillCov(C); if (rec.cov.every(Boolean)) C = null; } } // 연주자로 기록한 것이면 바퀴 테이크로 보고
        if (C == null) {
          if (!recResume({ fresh: true })) recStart();
          C = Math.floor((sched.rel0 + rec.off) / rec.wl);
          rec.cov = new Array(rec.wl).fill(false);
          rec.covC = C;
        }
        rec.play = playGen;
        rec.end = -1;
        rec.fill = { C };
      } else if (!recResume()) recStart();
    }
    syncRec(); // 치는 중에는 [기록]을 못 바꾼다
    // ↑ 기록: 이번 재생에서 파트너가 칠 때만 새로 (기록 곡을 멜로디로 따라 치는 동안은 파트너가 쉬니 앞 기록이 남는다)
    queue = [];
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
    viewEv = null;
    bandLast = null;
    bandSt = null;
    compBar = null; compPrev = { anticipated: false, empty: false, name: null };
    sceneMap = new Map(); sceneNow = null;
    cond = { bars: new Map(), last: null }; condShown = null;
    perf = null; perfAt = null; clearTimeout(prepTimer); prepTimer = 0; // 연주자: 판은 첫 마디를 칠 때 짠다 (첫 판 + 다음 판, 12-15). 이어 하기면 기록에 적어 둔 판부터
    barLog = new Map();
    jamSes = null;
    jamQueue = [];
    mindQueue = [];
    lvQueue = []; lvShown = false; // 연주자 게이지 (12-15 저녁)
    pieceQueue = [];
    pieceAhead = [];
    pieceNow = null;
    jamHand = { string: 3, fret: 7 };
    if (isLine()) { sel = start; song.selectIndex(sel); }
    renderStep(start);
    if (isLine()) renderLineTools();
    /* 재생 전에 미리 짓기 (12-16 밤, 사용자: "로딩시점이 애매한거같아 연주중에 로딩할껀 노래가 나오는도중에 미래꺼를 로딩할꺼고 이전에 로딩할꺼면 싹 해놔야하는데? 자꾸 그것때문인지 끊겨!"):
     *  연주자면 소리를 내기 전에 지금 바퀴(아주 긴 곡이면 32마디까지)를 다 지어 두고 시작한다. 예전엔 첫 박에서야 잼 파트너를 만들어 치면서 짓고, 그때마다 악보 띠 · 지판을 다시 그렸다.
     *  그다음 바퀴부터는 치는 동안 쉬는 틈에 조금씩 (prepStep) */
    if (perfOn() && jamOn() && !recLoop) {
      jamSes = jamNew(sched.rel0);
      jamKeep = { ses: jamSes, bar0: sched.win.bar0, bars: sched.win.bars, name: song.name || '내 곡', key: keyLabel(song.key), bpm: S.bpm, at: 0 };
      const C = Math.max(4, sched.win.wl);
      try { jamSes.prepare(Math.min((Math.floor(sched.rel0 / C) + 1) * C, sched.rel0 + 128), 400); } catch (e) { console.error(e); }
      prepKick();
    }
    tick();
    sched.timer = setInterval(tick, 25);
    const gen = ++frameGen;
    requestAnimationFrame(() => frame(gen));
  }
  // 시작 준비 중이어도 확실히 멈춘다 (곡을 바꿀 때)
  function stopNow() { if (starting) { playGen++; starting = false; $('playText').textContent = '시작'; } stop(); }
  function stop() {
    if (starting) { cancelStart = true; return; }
    if (!playing) return;
    playing = false;
    syncBpmOut(); // 멈추면 '주문 120' 표시를 비운다 (자리는 그대로)
    keepAwake(false);
    clearInterval(sched.timer);
    clearTimeout(prepTimer); prepTimer = 0; // 미리 짓기도 멈춘다
    backing.stop(playBus || undefined);
    playBus = null;
    backing.stopPreview(); // 재생 중에 찍은 목표음 미리 듣기도
    queue = [];
    lickQueue = [];
    jamQueue = [];
    mindQueue = [];
    lvQueue = [];
    pieceQueue = [];
    pieceAhead = [];
    pieceNow = null;
    phraseNow = null;
    recShowC = null; // 멈추면 고른 테이크를 보인다
    liveC = null; liveCache = new Map(); liveDrawn = ''; // 녹화본처럼: 잼 파트너의 바퀴를 비운다
    recLive = false;
    recLoop = null;
    perfAt = null;
    if (rec) rec.solo = null; // 단독 판을 채우다 멈췄으면 다음 [시작]이 그 판을 마저 채운다 (panSoloStart)
    syncRec();
    if (recShowable()) { lickNotesChanged(); renderTimeline(); }
    renderTakes(); // 판 칸: 기록하지 않던 판은 비우고, '다음'은 기록에 적어 둔 다음 판으로 (12-15)
    mindRest();
    board.jam(null);
    board.hand(null);
    board.piece(null);
    board.pieceNext(null);
    holdBand();
    lickShown = -1;
    viewEv = null;
    markLickStrip();
    document.body.classList.remove('is-playing');
    syncPerfGo();
    $('playText').textContent = '시작';
    barProgress(null);
    $('status').textContent = '';
    board.setSoon(false);
    if (isLine()) { renderLineTools(); renderStep(sel); } else renderStep(mod(viewK, cycleLen()));
    renderLegend();
  }
  // 재생 중 그 칸으로 건너뛰기 (카운트인 없이 그 칸이 든 마디부터). 구간 반복 중이면 구간 밖은 구간 처음으로
  function seek(i, { pick = false } = {}) {
    if (!playing) return;
    // 기록대로 치는 테이크 안에서 건너뛰면 그 테이크에 머문다 (안 그러면 다시 시작할 때 마지막 테이크로 간다). pick: 부른 쪽이 테이크를 이미 골랐다
    if (!pick && rec && recShowC != null) { const tk = recTakes(); if (tk && tk.cycleOf(tk.slotOf(recShowC)) === recShowC) { const k2 = tk.slotOf(recShowC); rec.pick = k2 === tk.now ? null : k2; } }
    stop();
    if (isLine()) sel = i; else viewK = i;
    play({ countIn: false, from: i });
  }
  const togglePlay = () => { if (playing || starting) return stop(); compSeed = Math.floor(Math.random() * 1e6); return play(); }; // 시작할 때마다 컴핑 리딩의 씨앗을 새로 (12-13, 사용자: "시작지점부터 일단 랜덤 해야할것같아")
  $('playBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); togglePlay(); });

  // 재생 방식: 전체 반복 / 구간 반복(작곡에서 마디를 골랐을 때) / 한 번
  //  프리에는 마디 범위를 고르는 곳이 없어서 구간 반복은 늘 꺼져 있었다: 프리에서는 단추를 숨긴다
  function renderRepeat() {
    /* 재생 방식 단추는 휴지통에 (12-13, 사용자: "전체반복에서 한번으로 가는기능은 절대 안쓴다 없애버리자 / 기본은 무조건 전체반복 / 구간반복은 시프트로 구간 설정하면 무조건 구간반복"):
     *  단추 없이, 구간을 골라 두었으면 구간 반복 · 아니면 전체 반복 */
    if (inTrash('repeat-seg')) {
      $('repeatSeg').hidden = true;
      // 처음부터 끝까지를 구간으로 고르면 한 번만 치고 멈춘다 (같은 날, 사용자: "아 아니다 처음부터 끝까지 범위지정하면 한번 반복하는거로하면 되겠네")
      const sp = rangeSpan();
      S.repeat = !sp ? 'all' : sp[0] === 0 && sp[1] >= song.barsTotal - 1 ? 'once' : 'range';
      return;
    }
    $('repeatSeg').hidden = false;
    const canRange = !!rangeSpan();
    if (S.repeat === 'range' && !canRange) S.repeat = 'all';
    $('repeatSeg').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.repeat === S.repeat));
      if (b.dataset.repeat === 'range') {
        b.disabled = !canRange;
        b.title = canRange ? `${barsText(rangeSpan())}만 반복` : '작곡에서 진행 줄을 Shift+클릭해 마디 범위를 고르면 그 구간만 반복해요';
      }
    });
  }
  $('repeatSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || b.dataset.repeat === S.repeat) return;
    if (e.detail) b.blur();
    S.repeat = b.dataset.repeat;
    save();
    renderRepeat();
    if (playing) { const at = viewK; stop(); play({ countIn: false, from: at }); }
  });

  // 0.12초 앞까지 박을 미리 예약한다 (탭이 숨으면 1.5초). 밀렸으면 지난 박은 건너뛴다.
  // 템포는 코드가 바뀌는 박에서만 바꾼다 (이미 예약한 코드·베이스 길이와 어긋나지 않게)
  function tick() {
    if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_STOP_MS) { stoppedHidden = true; stop(); return; } // 창이 10분 넘게 가려져 있다 (위 visibilitychange)
    const now = backing.now;
    if (sched.endTime) return;
    if (sched.nextTime < now - 0.05) {
      const missed = Math.ceil((now - sched.nextTime) / sched.spb);
      sched.nextTime += missed * sched.spb;
      sched.beat += missed;
      if (sched.beat >= 0) $('status').textContent = '';
    }
    const horizon = now + (document.hidden ? 1.5 : perfOn() ? 0.3 : 0.12); // 연주자면 0.3초 앞까지 예약 (미리 짓기 · 다시 그리기가 겹쳐도 끊기지 않게, 12-16 밤)
    while (sched.nextTime < horizon) {
      if (sched.once && sched.beat >= 0 && sched.rel0 + sched.beat >= sched.win.wl) { sched.endTime = sched.nextTime; return; } // 한 번: 끝까지 쳤다
      if (chordStartsAt(sched.beat)) sched.spb = 60 / S.bpm;
      scheduleBeat(sched.beat, sched.nextTime, sched.spb);
      sched.nextTime += sched.spb;
      sched.beat += 1;
    }
  }
  // 재생 b번째 박(0부터) → 시간표의 박 번호 g와 몇 번째로 도는 중인지
  function beatAt(b) {
    const rel = sched.rel0 + b;
    return { g: sched.win.ws + mod(rel, sched.win.wl), cyc: Math.floor(rel / sched.win.wl) };
  }
  function chordStartsAt(b) {
    if (b < 0) return b === -4;
    return timeline.beats[beatAt(b).g].beatInSlot === 0;
  }
  /* 어색 표시 (12-15, 사용자: "아직 기능구현되어있고 다 너무 어색한상태네 ㅋㅋㅋㅋ 어쩔수없는거잖아? 계속 자연스러움을 위해 개선해나가면 되는거지?"
   *  → Claude: 어색한 순간에 키 하나로 표시해 두면 그때 다들 무엇을 했는지 보고 원인을 찾겠다 → 사용자: "일단 할만큼하고 푸시해").
   *  재생 중 M: 지금 울리는 마디와 앞 두 마디에 밴드가 한 것(코드 · 장면 · 필인 · 스톱 · 세기 · 지휘 · 컴핑 · 베이스 · 박마다 드럼 · 잼 파트너의 말)을
   *  S.awkMarks에 남긴다 (최근 50개). 기본 설정과 같이 자동 저장 DB(data/db.js)로 가서, 올리면 다른 컴퓨터의 Claude도 읽는다. 화면에는 짧은 확인 하나 */
  let barLog = new Map(); // 이번 재생의 마디 → 그 마디에 밴드가 한 것 (최근 것만)
  const AWK_MAX = 50;
  function barNote(absBar, patch) {
    let e = barLog.get(absBar);
    if (!e) { e = { bar: absBar, drums: ['', '', '', ''], jamN: 0, jamP: [] }; barLog.set(absBar, e); if (barLog.size > 24) barLog.delete(barLog.keys().next().value); }
    return Object.assign(e, patch || {});
  }
  const r2n = (x) => Math.round(x * 100) / 100;
  function markAwkward() {
    const now = backing.now;
    let cur = null;
    barLog.forEach((e, b) => { if (e.t != null && e.t <= now && (cur == null || b > cur)) cur = b; });
    if (cur == null) return;
    const bars = [cur - 2, cur - 1, cur].map((b) => barLog.get(b)).filter(Boolean).map((e) => {
      const jam = e.jamP.map((id) => { const p = jamSes && jamSes.phrase(id); if (!p) return null; const d = JAM.describe(p); return `${p.rhythmName || JAM.LEVEL_NAMES[p.level] || ''}${d && d.style ? ' · ' + d.style : ''}${d ? ' · ' + d.parts.join(' · ') : ''}`; }).filter(Boolean);
      return { songBar: e.songBar, chords: e.chords, plan: e.plan || null, scene: e.scene, ev: e.ev, energy: e.energy, cond: e.cond, comp: e.comp, bass: e.bass, drums: e.drums, jam: S.jam ? { notes: e.jamN, phrases: jam } : null };
    });
    const d = new Date(); const p2 = (x) => String(x).padStart(2, '0');
    const pp = perfOn() ? perfPlan(cur) : null; // 연주자: 그때의 판 한 줄 (12-15)
    const m = { at: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`, song: song.name || '내 곡', key: keyLabel(song.key), bpm: S.bpm, drum: S.drumPattern, set: { perf: S.perf, jam: !!S.jam, auto: !!S.jamDenseAuto, scenes: !!S.bandScenes, bass: S.bassStyle, chords: S.chordStyle, human: !!S.drumHuman, study: studyNow() ? studyNow().ids.join('+') : 'off' }, story: pp ? ARR.describe(pp.plan) : null, rhythm: pp && ARR.rhythmLine ? ARR.rhythmLine(pp.plan) : null, bars }; // rhythm: 판의 리듬 줄거리 (12-15 저녁)
    S.awkMarks = (Array.isArray(S.awkMarks) ? S.awkMarks : []).concat([m]).slice(-AWK_MAX);
    save();
    notice(`어색한 곳 표시 ✓ (${bars.length ? bars[bars.length - 1].songBar : ''}마디 언저리)`, 1600);
  }
  /* 연주자 모드 (12-15, arrange.js · docs/band.md '15'. 사용자: "지금 구성을 허겁지겁 만드는게 문제인것같아 … 최소 곡 전체 단위로 어떻게 칠지 봐야하고"
   *  · "머신이냐 연주자냐 두개가 공존해야겠다. 연주자 = 자동 이야 … 머신 = 사용자의 세팅"):
   *  재생을 시작하면 판(줄거리 하나를 바퀴 몇 개에 걸쳐)을 짜 두고, 판이 시작되면 다음 판도 미리 짠다 (이 판의 끝이 다음 판의 첫머리를 알게).
   *  지휘(밴드 · 기타 세기) · 장면 · 필인 · 크래시 · 잼 파트너의 리듬 칸 · 음역을 판에서 읽는다. 머신이면 예전 그대로 (지휘는 리듬 칸 [자동]일 때만) */
  function perfOn() { return !!window.TT.arrange && (machineGone() || S.perf !== 'machine'); } // 머신이 휴지통에 있으면 늘 연주자 (12-16 밤)
  function machineGone() { return !!(window.TT.trash && window.TT.trash.byId('perf-machine')) && !(S.trashOut || []).includes('perf-machine'); } // 함수 선언: 위쪽(syncDials · jamDials)이 먼저 부를 수 있다. ARR · perf는 위(기록 옆)에
  function perfPlan(absBar) {
    if (!perfOn() || !sched) return null;
    if (recLoop && recLoop.pan != null && rec) return panLoopPlan(absBar); // 테이크 1칸 · 연주자: 기록한 판 하나를 되풀이 (12-15)
    if (!perf) { perf = { plans: panRestore(), seq: 0 }; perf.plans.forEach((p) => { p.seq = ++perf.seq; }); } // 이어 하기면 기록에 적어 둔 판부터 (밴드도 같은 줄거리로)
    const L = perf.plans;
    const C = Math.max(1, Math.round(sched.win.wl / 4));
    const fam = SCN ? SCN.familyOf(drumPat) : 'jazz';
    const make = (pv) => { const p = panRegister(ARR.planStory({ start: pv ? pv.end : Math.max(0, absBar), C, bpm: genBpm(), family: fam, soloOn: jamOn(), prev: pv, first: !pv, once: !!sched.once, story: !pv && S.perfStory && S.perfStory !== 'auto' ? S.perfStory : null, storyMul: perfStoryMul(), rhyShift: ((studyNow() || { rules: {} }).rules.arrange || {}).rhyShift || null, sceneFill: ((studyNow() || { rules: {} }).rules.arrange || {}).sceneFill || null, roleBands: ((studyNow() || { rules: {} }).rules.arrange || {}).roleBands || null, slowBands: ((studyNow() || { rules: {} }).rules.arrange || {}).slowBands || null, heat: S.perfHeat || 0, rhyNames: ((studyNow() || { rules: {} }).rules.arrange || {}).rhyNames || null })); p.seq = ++perf.seq; return p; }; // 기록 중이면 기록에도 적는다 (판 묶음 테이크)
    if (!L.length) L.push(make(null));
    if (absBar < L[0].start) return null;
    while (L[L.length - 1].end <= absBar) L.push(make(L[L.length - 1]));
    let i = L.length - 1;
    while (i > 0 && L[i].start > absBar) i--;
    if (i === L.length - 1) L.push(make(L[i])); // 판이 시작되면 다음 판도 짜 둔다
    const p = L[i];
    if (p.family !== fam) { // 재생 중에 드럼 패턴을 바꿨다: 지금 마디부터 장면을 새 묶음으로 (줄거리 · 세기는 그대로)
      ARR.rescene(p, fam, absBar - p.start, Math.random, i > 0 ? L[i - 1] : null);
      for (let j = i + 1; j < L.length; j++) ARR.rescene(L[j], fam, 0, Math.random, L[j - 1]);
    }
    const out = { plan: p, prev: i > 0 ? L[i - 1] : null, next: L[i + 1] || null };
    while (L.length > 6 && L[0].end < absBar - 64) L.shift(); // 오래 지난 판은 버린다 (테이크 칸이 최근 판 넷까지 보여서 여섯은 남긴다)
    return out;
  }
  /* 미리 짓기 (12-15, 사용자: "첫 바퀴가 재생될동안 다음바퀴를 준비할 수 있냐? 이거야" · "연주를 생성하면서 연주하는게 이게 메모리(?)상 가능한지"):
   *  연주자 모드면 잼 파트너가 다음 바퀴 끝까지 미리 지어 둔다 (판도 그만큼 앞서 짜인다). 쉬는 틈마다 한 번에 6ms 안쪽으로 조금씩:
   *  소리는 오디오 시계에 미리 예약돼 있어 그동안에도 끊기지 않는다. 음은 몇 바퀴치라도 몇백 KB 안쪽.
   *  설정을 바꾸면(save) 한 마디 뒤에 시작하는 말부터 버리고 새 설정으로 다시 짓는다 (손 자리를 옮기면 다음 말부터 그 자리)
   *  (12-15 저녁, 사용자: "잼 파트너도 이미 로딩때 멜로디며 모든걸 1판을 다 짜놨으면 좋겠는데"): 다음 바퀴가 아니라 지금 판과 다음 판 끝까지 통째로.
   *  판 하나(40~60마디)를 짓는 데 이 컴퓨터에서 4~12ms (길어야 50ms쯤) — [시작]을 누르면 첫 소리가 나는 동안 다 지어진다.
   *  되감기는 잼 파트너가 읽는 설정(jamDials)이 바뀌었을 때만 (음량 · 화면 설정을 만질 때마다 다시 짓지 않게) */
  let prepTimer = 0;
  let prepSeen = -1; // 미리 지은 것이 본 설정 (save 횟수)
  let prepSig = null; // 미리 지은 것이 본 잼 파트너 설정 (jamDials를 글로)
  const jamSig = () => { try { return JSON.stringify(Object.assign({}, jamDials(), { view: null, shapes: null })); } catch (e) { return String(setGen); } }; // 손 자리 · 손 모양은 보이기만이라 바꿔도 미리 지은 줄을 되감지 않는다 (12-16 밤, 주문서)
  function prepKick() {
    if (prepTimer || !perfOn()) return;
    prepSeen = setGen;
    prepSig = jamSig();
    prepTimer = setTimeout(prepStep, 0);
  }
  function prepStep() {
    prepTimer = 0;
    if (!playing || !sched || !jamSes || !jamSes.prepare || !perfOn() || !jamOn() || recLoop) return;
    const nowBeat = sched.rel0 + Math.max(0, sched.beat);
    if (prepSeen !== setGen) {
      prepSeen = setGen;
      const sig = jamSig();
      if (sig !== prepSig) { prepSig = sig; jamSes.rewind((nowBeat + 4) * JAM.TPB); }
    }
    const C = Math.max(4, sched.win.wl);
    const pp = perfPlan(Math.floor(nowBeat / 4));
    const target = Math.max((Math.floor(nowBeat / C) + 2) * C, pp ? (pp.next || pp.plan).end * 4 : 0); // 지금 판 · 다음 판 끝까지 (적어도 다음 바퀴 끝까지)
    let until = nowBeat;
    try { until = jamSes.prepare(target, 4); } catch (e) { console.error(e); prepTimer = setTimeout(prepStep, 1000); return; } // 한 번에 4ms 안쪽 (12-16 밤: 6 → 4)
    liveRefresh(); // 녹화본처럼 (12-15 밤): 지금 바퀴가 바뀌었으면 악보 띠 · 지판을 다시
    prepTimer = setTimeout(prepStep, until < target ? 40 : 250); // 채우는 동안도 숨 쉴 틈을 (15 → 40ms)
  }
  // 판의 이 마디 (arrange.js barAt + 판 경계의 앞 · 뒤 판)
  function perfBar(absBar) {
    const pp = perfPlan(absBar);
    if (!pp) return null;
    const b = ARR.barAt(pp.plan, absBar);
    if (!b) return null;
    if (b.i === pp.plan.len - 1 && pp.next) { const n0 = pp.next.bars[0]; b.nextChange = !!n0 && n0.change; }
    if (b.i === 0 && pp.prev) { const z = pp.prev.bars[pp.prev.len - 1]; b.landing = !!z && z.fill && !b.stop; }
    return b;
  }
  // 드럼의 늘 치는 필인(설정의 '필인': 4 · 8마디 · 진행 끝)은 연주자 모드의 잔잔한 마디에서는 쉰다 (판이 정한 필인은 그대로. 일이 너무 많이 일어나지 않게)
  function fillModeAt(absBar) {
    const pb = perfOn() ? perfBar(absBar) : null;
    if (pb && pb.I < -0.25 && !pb.fill) return 'none';
    const sb = studyDrumOn() ? studyNow() : null; // 공부 차수: 늘 치는 필인은 정해진 몫만 (판이 정한 필인은 그대로)
    if (sb && !(pb && pb.fill) && !TT.study.keepFill(sb, absBar)) return 'none';
    return S.drumFill;
  }
  /* 공부 차수 (12-15 밤, study.js · docs/study.md): 위쪽 [공부 끔 | 1차 …]. 고른 차수의 규칙만 밴드가 쓴다. 치는 중에 바꾸면 다음 박부터 */
  function studyNow() { // 고른 차수까지 쌓은 규칙 (2차 = 1차 + 2차)
    if (!TT.study) return null;
    if (inTrash('study-seg')) return perfOn() ? TT.study.all(S.perfVoice === 'swing' ? 'swing' : null) : null; // 칸이 휴지통에 있으면 (12-15 밤 처음 값): 연주자 모드는 배운 것을 다 (말투가 스윙이면 25차까지, 12-16 밤), 머신은 예전 그대로
    return S.study !== 'off' ? TT.study.upTo(S.study) : null;
  }
  // 배운 드럼 규칙을 이 드럼 패턴에 쓰나 (1차는 스윙에서 배워서 재즈 · 발라드 패턴에만)
  const studyComp = () => { const sb = studyNow(); return sb && sb.rules.comp ? sb.rules.comp : null; }; // 10차 컴핑 규칙 (없으면 예전 그대로)
  const studyBass = () => { const sb = studyNow(); return sb && sb.rules.bass ? sb.rules.bass : null; }; // 9차 워킹 베이스 규칙 (없으면 예전 그대로)
  function studyDrumOn() {
    const sb = studyNow();
    if (!sb) return false;
    const only = sb.rules.drumPats;
    return !only || !!(drumPat && only.includes(drumPat.id));
  }
  function renderStudySeg() {
    const box = $('studySeg');
    if (!box || !TT.study) return;
    box.hidden = inTrash('study-seg'); // 휴지통 (12-15 밤: "테스트용 차수는 굳이 나누지 않아도 괜찮아")
    const B = TT.study.BATCHES;
    const want = ['off'].concat(B.map((b) => b.id)).join(',');
    if (box.dataset.ids !== want) {
      box.dataset.ids = want;
      box.innerHTML = `<button type="button" data-study="off" title="공부 끔: 지금까지의 밴드 그대로">공부 끔</button>` +
        B.map((b, i) => `<button type="button" data-study="${b.id}" title="${esc(b.title + (i ? ` (앞 차수 ${B.slice(0, i).map((x) => x.name).join(' · ')}까지 같이)` : '') + ': ' + b.facts.filter((f) => f.used).map((f) => `${f.what} (실제 ${f.real} · 앱 ${f.app})`).join(' / ') + ' · 곡: ' + b.songs.join(', '))}">${esc(b.name)}</button>`).join('');
    }
    box.querySelectorAll('[data-study]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.study === S.study)));
  }
  if ($('studySeg')) $('studySeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-study]');
    if (!b || b.dataset.study === S.study) return;
    if (e.detail) b.blur();
    S.study = b.dataset.study;
    save();
    renderStudySeg();
  });
  /* 지휘 (12-15, scene.js conductStep): 모두가 자동(잼 파트너 켬 · 리듬 칸 [자동])일 때 같이 보는 세기 I(−1 ~ 1).
   *  곡의 틀은 드럼(바퀴 묶음 곡선), 짧은 호흡은 기타의 '나서기 · 숨 고르기', 둘을 합친 목표를 향해 마디마다 0.2까지만 — 같이 쌓아 올린다.
   *  마디 차례로 한 번씩 정해 두고(앞을 미리 물어도 같은 값) 드럼 · 컴핑 · 베이스 · 장면 · 잼 파트너가 같이 읽는다.
   *  연주자 모드면 판이 정해 둔 것 (기타가 쌓는 동안 한 마디 앞서는 것 · 나서기 · 숨 고르기도 판에 들어 있다) */
  let cond = { bars: new Map(), last: null };
  function condAt(absBar) {
    if (perfOn()) { const pb = perfBar(absBar); return pb ? { I: pb.I, G: pb.G, kind: pb.kind, peak: pb.peak, role: pb.role, roleName: pb.roleName, story: pb.story, cycle: pb.cycle, cycles: pb.cycles } : null; }
    if (!SCN || !SCN.conductStep || !sched || !jamOn() || !S.jamDenseAuto) return null;
    if (cond.last == null) { cond.last = absBar - 1; cond.bars.set(absBar - 1, null); }
    if (absBar <= cond.last) return cond.bars.get(absBar) || cond.bars.get(cond.last) || null;
    while (cond.last < absBar) {
      const bar = cond.last + 1;
      const st = SCN.conductStep(cond.bars.get(cond.last), { bar, formE: COMP ? COMP.energyAt({ bar, cycleBars: sched.win.bars }) : 0, soloOn: true }, Math.random);
      cond.bars.set(bar, st);
      cond.last = bar;
      if (cond.bars.size > 400) cond.bars.delete(cond.bars.keys().next().value);
    }
    return cond.bars.get(absBar);
  }
  /* 밴드 머리 (12-14 밤, scene.js): 이 마디의 장면. 블록(8마디 · 짧은 곡은 바퀴)마다 한 번 고르고, 블록 끝 마디에서 다음 블록을 미리 골라
   *  장면이 바뀌면 그 마디에 필인(눈맞춤) · 다음 블록 첫 박에 같이 착지. 드럼 패턴을 바꾸면(장면 묶음이 바뀌면) 다시 고른다.
   *  (12-15) 8마디 블록은 반(4마디)으로 나눠, 지휘의 세기가 블록 처음보다 0.45 넘게 움직였고 지금 장면이 새 세기에 안 맞으면 뒤 절반에서 장면을 바꾼다
   *  (기타가 나서면 밴드도 장면째 따라간다: 투필 → 4비트 워킹처럼) */
  function bandScene(absBar) {
    if (!SCN || !S.bandScenes || !sched) return null;
    if (perfOn()) { // 연주자: 판이 구간마다 정해 둔 장면 (스톱 · 필인 · 같이 들어가는 1박도 판에서)
      const pb = perfBar(absBar);
      return pb && pb.scene ? { scene: pb.scene, len: pb.len, inBlock: pb.inBlock, stop: pb.stop && jamOn(), change: pb.change, nextChange: pb.nextChange, last: pb.last, fill: pb.fill, landing: pb.landing, land: pb.land } : null;
    }
    const fam = SCN.familyOf(drumPat);
    const len = SCN.blockBars(sched.win.bars);
    const unit = len === 8 ? 4 : len; // 장면을 다시 볼 수 있는 마디 묶음
    const u = Math.floor(absBar / unit);
    const get = (k) => {
      let e = sceneMap.get(k);
      if (!e || e.family !== fam) {
        const pv = sceneMap.get(k - 1);
        const en = bandEnergy(k * unit);
        if (len === 8 && k % 2 === 1 && pv && pv.family === fam && (Math.abs(en - pv.energy) < 0.45 || SCN.fit(pv.scene, en) > 0.9)) e = { scene: pv.scene, stopBars: 0, family: fam, energy: pv.energy }; // 블록 뒤 절반: 세기가 그대로거나 지금 장면이 새 세기에도 맞으면 그대로 (장면이 너무 자주 바뀌지 않게)
        else {
          const r = SCN.pick({ family: fam, energy: en, prev: pv && pv.family === fam ? pv.scene.id : null, first: !sceneMap.size }, Math.random);
          e = { scene: r.scene, stopBars: r.stopBars, family: fam, energy: en };
        }
        sceneMap.set(k, e);
        if (sceneMap.size > 64) sceneMap.delete(sceneMap.keys().next().value);
      }
      return e;
    };
    const e = get(u);
    const pv = sceneMap.get(u - 1);
    const inBlock = absBar - u * unit;
    const last = inBlock === unit - 1;
    const nx = last ? get(u + 1) : null;
    return { scene: e.scene, len: unit, inBlock, stop: inBlock < e.stopBars && jamOn(), change: !!pv && pv.scene.id !== e.scene.id, nextChange: !!nx && nx.scene.id !== e.scene.id, last };
  }
  /* 밴드 에너지 (−1 ~ 1, 12-14): 모두 자동이면 지휘의 세기(12-15), 아니면 네 바퀴 묶음 곡선 (comp.js energyAt) */
  function bandEnergy(absBar) {
    if (!COMP) return 0;
    const c = condAt(absBar);
    if (c) return c.I;
    return COMP.energyAt({ bar: absBar, cycleBars: sched.win.bars });
  }
  /* 컴핑 마디 짓기 (12-14, comp.js planBar): 이 마디에 걸친 칸들 · 다음 마디 첫 칸 · 필인 · 착지 · 목표음 칸 · 밀도(느낌 · 빠르기 · 에너지 · 잼 파트너) */
  function planCompBar(b, info, absBar, drumBar, energy, scn = null) {
    const b0 = b - info.beatInBar;
    const segs = [];
    for (let j = 0; j < 4; j++) {
      const bb = b0 + j;
      if (bb < 0) continue;
      const at = beatAt(bb);
      const inf = timeline.beats[at.g];
      const k = at.cyc * cycleLen() + inf.slot;
      const last = segs[segs.length - 1];
      if (last && last.k === k) { last.beats++; continue; }
      const sl = slotAt(k);
      segs.push({ at: j, beats: 1, starts: inf.beatInSlot === 0, k, slot: sl, avoid: inf.beatInSlot === 0 && isLine() && S.bandReact && !!sl.target });
    }
    const lastK = segs.length ? segs[segs.length - 1].k : null;
    const nb = beatAt(b0 + 4);
    const nk = nb.cyc * cycleLen() + timeline.beats[nb.g].slot;
    const onceEnd = sched.once && mod(lastK, cycleLen()) === sched.win.last;
    const next = onceEnd ? null : slotAt(nk);
    const feel = COMP.feelOf(drumPat);
    const jamNotes = jamOn() && jamSes && !recLoop ? jamSes.ahead(sched.rel0 + b0, 4).length : null; // 잼 파트너가 이 마디에 지어 둔 음 수 (주고받기)
    const pb = perfOn() ? perfBar(absBar) : null; // 연주자: 판이 정한 필인 · 착지 (장면을 꺼 두어도)
    const fillBar = DR.isFillBar(drumBar, sched.win.bars, fillModeAt(absBar)) || (pb ? pb.fill : !!scn && scn.last && scn.nextChange);
    const landing = DR.isFillBar(drumBar - 1, sched.win.bars, fillModeAt(absBar - 1)) || (pb ? pb.landing : !!scn && scn.inBlock === 0 && scn.change);
    const dens = COMP.densityOf({ feel, bpm: genBpm(), energy, jamNotes }) + (scn && scn.scene.comp.dens ? scn.scene.comp.dens : 0);
    const plan = COMP.planBar({
      feel, density: Math.max(0.02, Math.min(0.98, dens)), segs, nextChange: !!next && nk !== lastK,
      prevAnticipated: compPrev.anticipated, prevEmpty: compPrev.empty, fillBar, landing, bassOn: !!S.bass, last: compPrev.name, bar: absBar,
      bpm: genBpm(), study: studyComp(), // 10차 컴핑 · 14차는 빠르기를 본다 // (연주자 모드 · 스윙: 박 위 조각 · 앞당김 덜 · 조금 더 자주 · 가끔 길게)
    }, Math.random);
    if (scn && scn.stop) { // 스톱 타임: 코드가 시작하는 자리에서 짧고 세게 한 번씩 (1박은 밴드가 다 같이)
      plan.hits = segs.filter((sg) => sg.starts || sg.at === 0).map((sg) => ({ at: sg.at, len: 0.35, v: sg.at === 0 ? 0.95 : 0.8, seg: segs.indexOf(sg), next: false, up: false, arp: false, mute: false }));
      plan.anticipated = false; plan.empty = !plan.hits.length;
    }
    if (onceEnd && segs.length) { // '한 번'의 마지막 마디: 마지막 코드는 그 머리에서 길게 한 번 치고 끝낸다 (band.md 4단계)
      const li = segs.length - 1;
      plan.hits = plan.hits.filter((h) => h.at < segs[li].at - 1e-6 && !h.next).concat([{ at: segs[li].at, len: 4 - segs[li].at + 1.5, v: 0.86, seg: li, next: false, up: false, arp: false, mute: false }]);
      plan.anticipated = false;
    }
    compPrev = { anticipated: plan.anticipated, empty: plan.empty, name: plan.name };
    return { bar: absBar, plan, segs, next, feel };
  }
  // 칸의 컴핑 음: 반주를 보이싱으로면 컴핑 리딩의 모양, 아니면 패드 보이싱
  function compVoice(sl) {
    if (!sl) return null;
    const vp = S.compSound && S.voicings.length ? compPath(sl.cycle || 0) : null;
    const vc = vp && vp[sl.i] ? vp[sl.i].cand.cells : null;
    return vc ? { midis: vc.map((c) => c.midi), w: vc.map((c) => (c.ten ? 0.7 : 1)) } : { midis: AU.padVoicing(sl.chord), w: null };
  }
  /* 컴핑 한 번 치기: 박 안 자리는 드럼과 같은 스윙으로 밀고, 사람처럼 조금 흔든다 (박 ±5ms · 세기 ±6%, 컴핑은 박에 아주 조금 뒤에 앉는다).
   *  펼치기(arp)는 아래 음부터 8분마다 한 음씩 */
  function playCompHit(h, t, spb, beatInBar, energy) {
    const cb = compBar;
    const sl = h.next ? cb.next : cb.segs[h.seg] && cb.segs[h.seg].slot;
    const v = compVoice(sl);
    if (!v || !v.midis.length) return;
    const sw = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const pos = (x) => { const f = x - Math.floor(x); const sub = Math.round(f * 4); return Math.floor(x) - beatInBar + (Math.abs(f * 4 - sub) < 1e-6 ? DR.subOffset(sub, sw) : f); };
    const human = S.drumHuman ? (Math.random() - 0.5) * 0.01 + 0.003 : 0;
    const vol = S.chordVol * 1.2 * h.v * (1 + 0.15 * energy) * (S.drumHuman ? 0.94 + Math.random() * 0.12 : 1);
    const F = COMP.FEELS[cb.feel] || COMP.FEELS.swing;
    const hand = F.hand || 'pick';
    backing.compTone = compToneNow(); // 기타 줄 · 예전 소리 (12-14) · 기타 줄은 휴지통 (12-16)
    const tone = hand === 'finger' ? 'archtop' : 'nylon'; // 결: 손가락 화음은 재즈 아치탑 · 긁기는 나일론 (사용자 12-14)
    if (h.arp) { // 펼치기: 손가락으로 한 음씩 (아래 음부터 8분마다)
      const order = v.midis.map((m, i) => i).sort((x, y) => v.midis[x] - v.midis[y]);
      order.forEach((i, j) => {
        const at = h.at + j * 0.5;
        if (at >= h.at + h.len) return;
        backing.compHit(t + pos(at) * spb + human, (h.at + h.len - at) * spb, [v.midis[i]], vol * 0.9, v.w ? [v.w[i]] : null, { stroke: [{ i: 0, dt: 0, g: 1 }], bright: COMP.brightOf({ hand: 'finger', v: h.v }), tone: 'archtop' });
      });
      return;
    }
    // 오른손: 손가락이면 넷까지 한 번에 · 그 넘게나 피크면 긁기 (comp.js strokeOf)
    const stroke = COMP.strokeOf({ n: v.midis.length, hand, up: h.up, mute: h.mute, v: h.v * (1 + 0.15 * energy), feel: cb.feel }, Math.random);
    backing.compHit(t + pos(h.at) * spb + human, h.len * spb, v.midis, vol, v.w, { stroke, up: h.up, mute: h.mute, bright: COMP.brightOf({ hand, up: h.up, v: h.v * (1 + 0.15 * energy) }), tone });
  }
  function scheduleBeat(b, t, spb) {
    if (b < 0) { // 카운트인 1마디. 메트로놈을 꺼도 들린다 (드럼이 켜져 있으면 스틱 소리)
      if (S.drums) DR.countIn(backing, t, b === -4, S.drumVolume);
      else backing.click(t, b === -4);
      queue.push({ t, count: b + 5 });
      return;
    }
    const { g, cyc } = beatAt(b);
    const info = timeline.beats[g];
    const k = cyc * cycleLen() + info.slot;
    const s = slotAt(k);
    panSoloCheck(sched.rel0 + b); // 테이크 1칸 · 연주자: 판 하나를 다 채웠으면 이 박부터 그 판을 되풀이 (판 · 장면을 읽기 전에, 12-15)
    if (S.click) backing.click(t, info.beatInBar === 0, S.clickVol);
    // 밴드가 같이 보는 것 (12-14): 에너지(바퀴 묶음 곡선 · 잼 파트너 자동 곡선) · 프레이즈 안 마디 (드럼 마디 번호로)
    const absBar = Math.floor((sched.rel0 + b) / 4);
    const drumBar = cyc * sched.win.bars + s.bar - sched.win.bar0;
    const energy = bandEnergy(absBar);
    const condNow = condAt(absBar); // 지휘 (모두 자동일 때)
    if (info.beatInBar === 0) condShown = condNow; // 재생 중에 잼 파트너 · [자동]을 끄면 끝 글도 같이 지운다
    const scn = bandScene(absBar);
    if (scn && info.beatInBar === 0) sceneNow = scn;
    const pb = perfOn() ? perfBar(absBar) : null; // 연주자: 이 마디의 판
    const fillMode = fillModeAt(absBar); // 늘 치는 필인 (연주자의 잔잔한 마디에서는 쉰다)
    const sceneFill = pb ? pb.fill : !!scn && scn.last && scn.nextChange; // 장면이 바뀌기 앞 마디: 필인으로 신호 (연주자: 판이 정한 필인 — 장면 · 세기가 한 번에 바뀌는 경계 · 꼭대기 · 스톱 앞)
    let compSubs = null; // 이 박에서 컴핑이 치는 16분 칸 (드럼 스네어 콤핑이 비켜 간다)
    if (S.chords && S.chordStyle !== 'pad' && COMP) {
      if (!compBar || compBar.bar !== absBar) compBar = planCompBar(b, info, absBar, drumBar, energy, scn);
      const here = compBar.plan.hits.filter((h) => h.at >= info.beatInBar - 1e-6 && h.at < info.beatInBar + 1 - 1e-6);
      compSubs = new Set(here.map((h) => Math.round((h.at - info.beatInBar) * 4)));
      here.forEach((h) => playCompHit(h, t, spb, info.beatInBar, energy));
    }
    if (info.beatInBar === 0) { // 어색 표시가 읽을 마디 기록 (12-15)
      const ev = [];
      if (scn && scn.inBlock === 0 && scn.change) ev.push('장면 바뀜');
      if (scn && scn.stop) ev.push('스톱 타임');
      if (DR.isFillBar(drumBar, sched.win.bars, fillMode) || sceneFill) ev.push('필인 마디');
      if (condNow && condNow.peak) ev.push(pb ? '크래시' : '꼭대기');
      barNote(absBar, { t, songBar: s.bar + 1, chords: [], scene: scn ? scn.scene.name : null, ev, energy: r2n(energy),
        plan: pb ? `${pb.story.name} · ${pb.roleName} (판의 ${pb.i + 1}/${pb.planLen}마디)` : null,
        cond: condNow ? `${condNow.kind === 'show' ? '기타가 나섬' : condNow.kind === 'lay' ? '기타 숨 고름' : '틀대로'} · 밴드 ${r2n(condNow.I)} · 기타 ${r2n(condNow.G)}` : null,
        comp: compBar && compBar.bar === absBar ? `${compBar.plan.name || ''} · ${compBar.plan.hits.length}번` : null });
    }
    if (info.beatInSlot === 0) { const e = barNote(absBar); if (s.chord && s.chord.symbol && e.chords[e.chords.length - 1] !== s.chord.symbol) e.chords.push(s.chord.symbol); }
    if (S.drums && drumPat) { // 마디 번호는 처음부터 이어서 세고, '진행 끝마다' 필인은 구간(곡·진행) 한 바퀴마다
      const dh = DR.scheduleBeat(backing, drumPat, { t, spb, beat: info.beatInBar, bar: drumBar, barCount: sched.win.bars },
        { swing: S.drumSwing / 100, fill: fillMode, comp: S.drumComp, human: S.drumHuman, volume: S.drumVolume, vary: true, energy, phraseBar: mod(drumBar, 4), avoidSubs: compSubs,
          scene: scn ? scn.scene.drum : null, stop: !!scn && scn.stop, forceFill: sceneFill, blockStart: !!scn && scn.inBlock === 0 && (scn.change || absBar === 0), blockLast: !!scn && scn.last, phraseStart: mod(drumBar, 4) === 0,
          peak: !!condNow && condNow.peak, study: studyDrumOn() ? studyNow().rules.drums || null : null });
      barNote(absBar).drums[info.beatInBar] = dh.map((h) => `${h.inst}${h.sub ? '.' + h.sub : ''}`).join(' ');
    }
    if (info.beatInSlot === 0) {
      const dur = s.beats * spb;
      const vp = S.compSound && S.voicings.length ? compPath(s.cycle || 0) : null; // 반주를 내 보이싱으로 (컴핑, 12-13)
      const vc = vp && vp[s.i] ? vp[s.i].cand.cells : null;
      const vm = vc ? vc.map((c) => c.midi) : null;
      if (S.chords && (S.chordStyle === 'pad' || !COMP)) backing.chord(t, dur, vm || AU.padVoicing(s.chord), S.chordVol, vc ? vc.map((c) => (c.ten ? 0.7 : 1)) : null); // 텐션은 조금 작게 (12-13) · 코드 리듬이 '길게'일 때만 (12-14)
      let bm = S.bass && BAND ? BAND.bassMode(S.bassStyle, S.drumPattern, drumPat && drumPat.feel) : 'simple';
      if (bm !== 'simple' && scn && scn.scene.bass) bm = scn.scene.bass; // 장면이 정한 베이스 (워킹 보사 · 근음만 · 투필 …, 12-14 밤)
      if (S.bass) barNote(absBar, { bass: bm });
      if (S.bass && bm !== 'simple' && scn && scn.stop) { // 스톱 타임: 마디 첫 박에 근음 하나 짧게, 나머지는 쉰다
        if (info.beatInBar === 0) { const r0 = AU.bassNotes(s.chord).root; backing.bassPluck(t, 0.45 * spb, r0, S.bassVol * 0.95); bandLast = r0; }
      } else if (S.bass && bm !== 'simple') { // 드럼 따라: 칸마다 그때그때 (다음 칸을 보고 접근음). 바퀴마다 다르다. docs/band.md
        const nk = sched.once && mod(k, cycleLen()) === sched.win.last ? null : nextK(k); // '한 번'의 마지막 칸은 다음이 없다(근음을 길게)
        const nx = nk == null ? null : slotAt(nk);
        // 필인 마디를 끝내는 칸이면 다음 근음으로 올라가는 필 (드럼과 같은 마디 번호, 드럼 소리를 꺼도)
        const fill = !!nx && info.beatInBar + s.beats >= 4 && (DR.isFillBar(cyc * sched.win.bars + s.bar - sched.win.bar0, sched.win.bars, fillMode) || sceneFill);
        // 목표음 반응(작곡): 이 칸·다음 칸 목표음. 목표음을 비워 둔 칸은 조금 더 움직인다(곡에 목표음이 있을 때)
        const react = isLine() && S.bandReact;
        const line = BAND.bassLine({
          style: bm, chord: s.chord, beats: s.beats, next: nx ? nx.chord : null, key: s.key, prev: bandLast, state: bandSt, rng: Math.random, at: info.beatInBar,
          swing: drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5, fill,
          target: react && s.target ? s.target.midi : null, nextTarget: react && nx && nx.target ? nx.target.midi : null,
          move: react && !s.target && song.filled > 0 ? 0.65 : 0.5,
          energy, study: studyBass(), // 9차 워킹 베이스 · 11차 발라드 워킹은 세기(판)를 본다 // (연주자 모드: 같은 음 · 큰 뜀 · 넓은 음역 · 3박은 5도 쪽 · 접근음 갈래)
        });
        const bnotes = BAND.ghosts ? BAND.ghosts(line.notes, bm === 'two' && !fill ? 'two' : line.style || bm, Math.random, energy, { study: studyBass(), bpm: genBpm(), at: info.beatInBar, ballad: bm === 'ballad' }) : line.notes; // 9차: 8분 스킵 · 발라드가 워킹으로 쳤으면 워킹처럼 (11차) // 데드 노트 (12-14)
        const bv = 1 + 0.08 * energy; // 에너지 (12-14)
        bnotes.forEach((q) => { // 사람처럼 (드럼과 같은 설정): 박 ±3ms · 세기 ±5%, 1 · 3박은 아주 조금 세게 (12-14)
          const hm = S.drumHuman ? (Math.random() - 0.5) * 0.006 : 0;
          const hv = S.drumHuman ? (0.95 + Math.random() * 0.1) * (Math.abs(((info.beatInBar + q.beat) % 2)) < 1e-6 ? 1.04 : 1) : 1;
          backing.bassPluck(t + q.beat * spb + hm, q.dur * spb, q.midi, S.bassVol * q.vel * bv * hv);
        });
        bandLast = line.last;
        bandSt = line.state;
      } else if (S.bass) {
        const bn = AU.bassNotes(s.chord);
        if (s.beats >= 4) {
          backing.bass(t, 2 * spb, bn.root, S.bassVol);
          backing.bass(t + 2 * spb, 2 * spb, bn.fifth, S.bassVol);
        } else {
          backing.bass(t, dur, bn.root, S.bassVol);
        }
      }
      if (isLine() && S.targetSound && s.target) backing.guide(t, Math.min(dur, 2 * spb), heard(s.target.midi), S.targetVol);
    }
    const nAbs = sched.rel0 + b;
    let fillP = null; // 테이크 1칸을 채우는 중: 이 박의 테이크 안 자리
    if (rec && rec.fill && rec.play === playGen && !recLoop && jamOn()) {
      if (rec.cov.every(Boolean)) { recLoop = { C: rec.fill.C, d: 0 }; rec.fill = null; rec.end = rec.at; S.jamRecOn = false; save(); syncRec(); } // 다 찼다 → 되풀이로, 기록 단추는 저절로 꺼진다
      else { fillP = mod(nAbs, rec.wl); rec.off = rec.fill.C * rec.wl + fillP - nAbs; } // 몇 바퀴째든 그 한 테이크에
    }
    let tc = null; // 이 박이 울리는 테이크 (화면이 그 테이크를 보인다)
    let live = false;
    if (jamOn() && recLoop && recLoop.pan != null) { // 테이크 1칸 · 연주자: 기록한 판 하나를 기록대로 되풀이 (여러 바퀴, 12-15)
      const rb = recLoop.L0 + mod(nAbs + recLoop.off - recLoop.L0, recLoop.len);
      tc = Math.floor(rb / rec.wl);
      recReplayAt(rb, t, spb);
    } else if (jamOn() && recLoop) { // 구간 반복: 고른 테이크를 기록대로만
      tc = recLoop.C;
      recReplayAt(recLoop.C * rec.wl + recLoop.d + mod(nAbs, sched.win.wl), t, spb);
    } else if (jamOn() && fillP != null && rec.cov[fillP]) { // 채우는 중: 이미 찬 곳은 기록대로
      tc = rec.fill.C;
      recReplayAt(rec.fill.C * rec.wl + fillP, t, spb);
    } else if (jamOn() && fillP == null && recReplaying(nAbs)) { // 기록 이어 하기: 이미 기록된 곳은 기록 그대로 친다 (아래 recResume)
      tc = Math.floor((nAbs + rec.off) / rec.wl);
      recReplayAt(nAbs + rec.off, t, spb);
    } else if (jamOn()) {
      if (recOn() && S.jamRecOn) { tc = Math.floor((nAbs + rec.off) / rec.wl); live = true; } // 잼 파트너: 이 박에서 시작하는 음 (엇박은 드럼의 스윙만큼 뒤로)
      if (!jamSes) { jamSes = jamNew(sched.rel0 + b); jamKeep = { ses: jamSes, bar0: sched.win.bar0, bars: sched.win.bars, name: song.name || '내 곡', key: keyLabel(song.key), bpm: S.bpm, at: 0 }; prepKick(); } // 연주자 모드면 다음 바퀴 끝까지 미리 짓기 시작
      if (recOn()) recBeat(sched.rel0 + b + rec.off);
      if (fillP != null && S.jamRecOn) rec.cov[fillP] = true; // 이 박을 채웠다
      jamKeep.at = sched.rel0 + b;
      if ((S.jamDenseAuto || perfOn()) && mod(sched.rel0 + b, JAM.BAR / JAM.TPB) === 0) denseAutoShow(Math.floor((sched.rel0 + b) / (JAM.BAR / JAM.TPB))); // 자동 리듬 칸 · 연주자: 게이지 손잡이를 지금 마디의 자리로
      jamSes.notesAt(sched.rel0 + b, { swing: drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5 })
        .forEach((q) => {
          // 컴핑을 듣는다 (12-15): 컴핑과 같은 자리에 오는 음은 조금 작게(비켜 말하기), 컴핑이 쉬는 마디는 조금 또렷하게
          const ch = compBar && compBar.bar === absBar ? compBar.plan.hits : null;
          const yieldV = !ch ? 1 : ch.some((h) => Math.abs(h.at - (info.beatInBar + q.beat)) < 0.13) ? 0.88 : ch.length === 0 ? 1.04 : 1;
          if (jamVolNow() > 0) backing.jam(t + q.beat * spb, q.dur * spb, q.midi, jamVolNow() * q.vel * yieldV, q); // q에 주법(겹음 · 벤딩 · 슬라이드 · 해머링)이 붙어 온다
          if (S.jamShow || recOn()) { let place = q.place || jamPlace(q.midi); if (holdOn() && !q.shaped) place = holdPlace(q.midi, place); // 저장한 손 모양으로 친 음은 그 자리 그대로 (12-13)
            if (S.jamShow && place) jamQueue.push({ t: t + q.beat * spb, dur: q.dur * spb, place, midi: q.midi }); if (recOn()) recNote(q, place); } // 자리는 잼 파트너가 말 단위로 정한 줄 · 프렛. 손 자리를 고정했으면 박스 안에서 나는 음은 박스 안 자리로 (12-12)
          if (perfOn() && !tuneOn() && q.tick != null) { // 녹화본처럼 (12-15 밤): 이 음이 그 바퀴의 몇째 음인지 지판 미리 보기에 알린다
            const C = Math.floor(q.tick / (sched.win.wl * 12));
            const ln = liveNotes(C);
            let lo = 0; let hi = ln.length;
            while (lo < hi) { const m = (lo + hi) >> 1; if (ln[m].tick < q.tick) lo = m + 1; else hi = m; }
            if (ln[lo] && ln[lo].tick === q.tick && ln[lo].midi === q.midi) lickQueue.push({ t: t + q.beat * spb, i: lo, c: C }, { t: t + (q.beat + q.dur) * spb - 0.005, i: lo, off: true, c: C });
          }
          if (q.phrase && (S.jamMind || S.jamHand)) mindQueue.push({ t: t + q.beat * spb, end: t + (q.beat + q.span) * spb, id: q.phrase, hand: q.hand, ses: jamSes }); // 말의 첫 음: 생각 줄 · 손 자리
          if (q.phrase && perfOn()) { const ph = jamSes.phrase(q.phrase); if (ph && ph.level != null) lvQueue.push({ t: t + q.beat * spb, L: ph.level }); } // 연주자: 게이지 손잡이 = 울리는 말의 리듬 (12-15 저녁)
          { const e = barNote(absBar); e.jamN++; if (q.phrase && !e.jamP.includes(q.phrase)) e.jamP.push(q.phrase); } // 어색 표시가 읽을 것
          if (q.unit != null) pieceQueue.push({ t: t + q.beat * spb, unit: q.unit }); // 1번 폼: 이 음을 치는 조각
        });
      if (holdOn() && !holdBox()) { const b0 = sched.rel0 + b; pieceAhead = jamSes.ahead(b0 + 1, 3).filter((x) => x.unit != null).map((x) => ({ t: t + (x.tick / 12 - b0) * spb, unit: x.unit })); } // 앞으로 두세 박 (지어 둔 음)
    } else if (jamSes && !(perfOn() && !S.jam && !melodyNow() && !isLine())) jamSes = null; // 연주자로 치는 중에 [잼 파트너]만 끈 것이면 지은 연주를 버리지 않는다 (다시 켜면 이어서, 12-16 밤)
    const lk = melodyNow();
    if (lk) scheduleLick(lk, s, info, t, spb); // 멜로디 찍기: 이 박에서 시작하는 음
    queue.push({ t, k, info, tc, live, ab: absBar, jc: jamOn() && perfOn() && jamSes ? Math.floor((sched.rel0 + b) / sched.win.wl) : null }); // ab: 재생 마디 (테이크 칸의 판, 12-15) · jc: 잼 파트너의 바퀴 (녹화본처럼)
  }
  /* 화면 그리기 (재생 중 한 프레임마다). 한 프레임에서 오류가 나도 다음 프레임은 그린다 (12-13, 사용자: "갑자기 재생하다가 소리는 잘나고 뷰가 멈추는경우가있어": 예전엔 오류 한 번에 그리기가 멈췄다) */
  function frame(gen) {
    if (!playing || gen !== frameGen) return;
    let again = true;
    try { again = frameStep(gen); } catch (e) { console.error(e); }
    if (again && playing && gen === frameGen) requestAnimationFrame(() => frame(gen));
  }
  function frameStep(gen) {
    if (!playing || gen !== frameGen) return;
    const now = backing.now - backing.latency;
    let last = null;
    while (queue.length && queue[0].t <= now) last = queue.shift(); // 밀린 게 여럿이면 마지막 것만 그린다
    if (last) apply(last);
    // 멜로디 음: 시작하면 지금 음으로, 끝나면(쉼표) 지금 음 없이 다음 음만. 밀린 건 모아서 한 번에 그린다
    let lickMoved = false;
    while (lickQueue.length && lickQueue[0].t <= now) {
      const e = lickQueue.shift();
      if (e.c != null && (e.c !== liveC || !liveShowable())) continue; // 잼 파트너의 다른 바퀴 음 (녹화본처럼)
      if (!e.off) { lickShown = e.i; lickShownT = e.t; lickMoved = true; }
      else if (lickShown === e.i) { lickShown = -1; lickNext = e.i + 1; lickMoved = true; }
    }
    if (lickMoved) { renderBoard(viewK); markLickStrip(); }
    // 잼 파트너의 음 (지판에 보이기를 켰을 때): 울리기 시작하면 그 자리에 고리. 밀린 것은 마지막 것만
    if (jamQueue.length && jamQueue[0].t <= now) {
      let j = null;
      while (jamQueue.length && jamQueue[0].t <= now) j = jamQueue.shift();
      if (j.t + j.dur > now) { liveHit = { place: j.place, midi: j.midi, t: j.t }; renderBoard(viewK); } // 녹음 재생과 같은 치는 모션: 진주가 톡 튀며 사라진다 (12-13, 사용자: "파트너가 치는 지판 애니메이션 녹음된거 재생하는 애니메이션이랑 동일해도 되겠다" · "그냥 치는 모션만 비슷하면돼")
    }
    if (lvQueue.length && lvQueue[0].t <= now) { // 연주자: 말이 울리기 시작하면 게이지 손잡이를 그 말의 리듬으로
      let e = null;
      while (lvQueue.length && lvQueue[0].t <= now) e = lvQueue.shift();
      lvShown = true;
      if (perfOn()) densePosShow(e.L);
    }
    // 잼 파트너의 말: 울리기 시작하면 생각 줄 · 손 자리를, 말이 끝나면 둘 다 흐리게
    if (mindQueue.length && mindQueue[0].t <= now) {
      let m = null;
      while (mindQueue.length && mindQueue[0].t <= now) m = mindQueue.shift();
      phraseNow = { end: m.end, hand: m.hand, rest: false };
      if (S.jamMind) showMind(m);
      if (holdOn()) board.hand(holdBox() ? holdZone() : null, 'on'); // 손 자리 고정: 띠는 박스 자리 그대로 (기준은 파트너가 둘레로 나가도 띠는 박스). 1번 폼이면 띠 대신 폼 테두리
      else if (S.jamHand && m.hand) board.hand(m.hand, 'on');
    }
    if (phraseNow && !phraseNow.rest && now >= phraseNow.end) {
      phraseNow.rest = true;
      mindRest();
      if (holdOn()) board.hand(holdBox() ? holdZone() : null, 'rest');
      else if (S.jamHand && phraseNow.hand) board.hand(phraseNow.hand, 'rest');
    }
    /* 1번 폼의 조각 (12-12 밤, 사용자: "훼이크가 있어 나온곳과 실제 치는곳이 다른게 있어" · "손이 가있을 위치를 미리 좀 예견해줄수 있나"):
     *  지금 조각 = 방금 울린 파트너 음의 조각 (말 단위가 아니라 음을 따라. 깜빡이지 않게 jam.js가 고른 것)
     *  다음 조각 = 한 박쯤 안에 다른 조각의 음이 오면 그 조각을 점선으로 미리 (빠른 곡이면 0.6초까지, 두 박을 넘지 않게) */
    if (holdOn() && !holdBox()) {
      while (pieceQueue.length && pieceQueue[0].t <= now) pieceNow = pieceQueue.shift().unit;
      const lead = Math.min(2 * sched.spb, Math.max(sched.spb, 0.6));
      const nx = pieceQueue.concat(pieceAhead).find((x) => x.t > now && x.t <= now + lead && x.unit !== pieceNow);
      holdPieceShow(pieceNow, nx ? nx.unit : null, phraseNow && !phraseNow.rest ? 'on' : 'rest');
    }
    if (sched.endTime && !queue.length && now >= sched.endTime) { // 한 번: 끝나면 멈추고 시작한 칸으로
      const back = sched.startAt;
      stop();
      if (isLine()) { sel = back; song.selectIndex(back); renderLineTools(); }
      renderStep(back);
      return;
    }
    return true;
  }
  function apply(ev) {
    if (ev.count) {
      barProgress(slotAt(viewK).bar, ev.count - 1, true);
      $('status').textContent = `카운트인 ${ev.count}`;
      return;
    }
    if (ev.info.beatInSlot === 0 || $('status').textContent.startsWith('카운트인')) $('status').textContent = '';
    viewEv = ev;
    const barTurn = ev.ab != null && ev.ab !== perfAt;
    if (ev.ab != null) perfAt = ev.ab;
    if (barTurn && perfOn()) renderTakes(); // 판 칸 (12-15): 마디마다 판이 어디까지 갔는지 · 다음 판 (기록 중이 아니어도)
    if ((ev.jc != null ? ev.jc : null) !== liveC) { // 잼 파트너의 바퀴가 바뀌었다 (녹화본처럼): 악보 띠를 그 바퀴로
      liveC = ev.jc != null ? ev.jc : null;
      lickShown = -1; lickNext = 0;
      liveDrawn = liveShowable() ? liveSig(liveNotes(liveC)) : '';
      renderTimeline();
      renderBoard(viewK);
    }
    if (ev.tc !== recShowC || (ev.tc != null && ev.live !== recLive)) { // 울리는 테이크가 바뀌었다 · 기록대로 치다가 새로 짓기 시작했다
      const moved = ev.tc !== recShowC;
      recShowC = ev.tc;
      recLive = !!ev.live;
      syncJamRecDot();
      // 기록하다가 되풀이로 넘어갈 때도 다시 그린다: 마지막 마디에 기록한 음은 다음 마디를 기록할 때 그려지는데, 되풀이로 넘어가면 그때가 안 와서 마지막 마디가 비어 보였다 (12-13, 사용자: "첫기록의 마지막마디가 표시안되는버그")
      lickNotesChanged();
      renderTimeline();
      renderTakes();
      renderBoard(viewK);
    }
    if (ev.k !== viewK) {
      if (isLine()) { sel = mod(ev.k, song.length); song.selectIndex(sel); } // 재생 중에는 지금 연주되는 칸을 고친다
      renderStep(ev.k);
      if (isLine()) renderLineTools();
    }
    barProgress(slotAt(ev.k).bar, ev.info.beatInBar);
    // 코드의 마지막 박: 다음 코드 타겟을 밝게 (한 박짜리 코드는 그대로)
    const s = slotAt(ev.k);
    const soon = s.beats >= 2 && ev.info.beatInSlot === s.beats - 1;
    board.setSoon(soon);
  }

  /* 마우스 휠로 , . (12-13, 사용자: "마우스 휠 기능도 넣어줘 아래로 휠하면 1틱당 . 위로 휠하면 1틱당 ,"): 악보 위에서만 (페이지 스크롤은 그대로).
   *  한 번 굴린 칸(보통 100)마다 한 번. 트랙패드처럼 잘게 오는 것은 모아서 센다. 손 모양 고치기 판이 열려 있으면 습관 하나씩 (, . 와 같다) */
  let wheelAcc = 0;
  function onScoreWheel(e) {
    if (isEmpty() || e.ctrlKey) return; // Ctrl+휠은 확대
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
    const fire = (down) => document.dispatchEvent(new KeyboardEvent('keydown', { code: down ? 'Period' : 'Comma', key: down ? '.' : ',', bubbles: true }));
    if (Math.abs(dy) >= 50) { wheelAcc = 0; fire(dy > 0); return; } // 마우스 휠: 한 칸 = 한 번
    wheelAcc += dy; // 트랙패드: 잘게 오는 것을 모아서
    if (Math.abs(wheelAcc) >= 100) { fire(wheelAcc > 0); wheelAcc = 0; }
  }
  $('timeline').addEventListener('wheel', onScoreWheel, { passive: false });
  document.querySelector('.score-tools').addEventListener('wheel', onScoreWheel, { passive: false });
  // ---------- 키보드 ----------
  let lastZero = 0; // 퀵 주사위: 0을 마지막으로 누른 때
  document.addEventListener('keydown', (e) => {
    if ((PE && PE.isOpen) || (PK && PK.isOpen) || (DE && DE.isOpen) || $('settingsDlg').open || $('museumDlg').open) return; // 창이 열려 있으면 창이 처리한다
    const t = e.target;
    const field = t.closest && t.closest('input, select, textarea');
    if (e.key === 'Escape' && isLine() && !field && !range && atEnd() && pendingNotes.length) { e.preventDefault(); clearPending(); return; }
    if (e.key === 'Escape' && range && !field) { e.preventDefault(); setRange(null); if (isLine()) ltStatus('범위를 풀었어요.'); return; }
    const mod2 = e.ctrlKey || e.metaKey;
    if (tuneOn() && !field && !mod2 && !e.altKey && e.key === 'Backspace') { e.preventDefault(); tuneAct('back'); return; } // 멜로디 찍기: 마지막 음 지우기
    if (tuneOn() && tuneSelAt != null && !field && e.key === 'Escape') { e.preventDefault(); tuneSelect(tuneSelAt); return; } // 음 수정 끝내기
    if (mod2 && !e.altKey && e.key.toLowerCase() === 's') { // 글 칸에서도: 브라우저의 '페이지 저장' 대신
      e.preventDefault();
      if (isLine()) saveSong({ ask: e.shiftKey }); else notice('내 곡 저장은 작곡에서 해요 (작곡으로 바꾼 뒤 Ctrl+S).', 3500);
      return;
    }
    const textField = field && t.type !== 'range'; // 슬라이더는 글 칸이 아니다 (Ctrl+Z·Ctrl+Y는 곡에)
    if (mod2 && !e.altKey && isLine() && !textField) {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); songUndo(e.shiftKey); return; }
      if (k === 'y') { e.preventDefault(); songUndo(true); return; }
      if (k === 'c' && song.barsTotal && !(window.getSelection && String(window.getSelection()))) { e.preventDefault(); copyBars(); return; }
      if (k === 'v' && song.clip) { e.preventDefault(); pasteBars(e.shiftKey); return; } // Ctrl+Shift+V 덮어쓰기
    }
    if (mod2 || e.altKey) return;
    // 슬라이더에 초점이 있어도 Space는 시작/정지
    if (field && !(e.code === 'Space' && t.type === 'range')) return;
    if (e.code === 'Space') {
      if (t.closest && t.closest('button, summary, a') && !t.closest('.tl-cell')) return; // 키보드로 고른 단추는 원래대로 눌린다
      e.preventDefault();
      if (!e.repeat) togglePlay();
      return;
    }
    /* 마디 옮기기 (12-13, 사용자: "맥에 로직프로에서는 , .  버튼으로 마디를 오가거든? … 시프트를 누른상태인 < > 버튼으로는 같은테이크에서 시작과 끝으로 이동 …
     *  끝은끝이고 시작은 시작이게해줘!"): , . 한 마디씩 (끝에서 돌지 않는다), Shift+, . 지금 테이크의 처음 · 끝 (기록 곡이 아니면 곡의 처음 · 끝).
     *  테이크 끝에서 . 은 다음 테이크 처음으로 (마디가 이어져 있어서 그냥 다음 마디). 치는 중이면 그 마디로 건너뛴다. 한글 자판이어도 되게 e.code로 */
    // 코드 칸 단위로 (12-13, 사용자: "코드 칸 단위로 가자 / 애초에 선택자체를 코드단위로 움직이게 해줘도 되겠네 지금은 마디단위잖아 … 좀 글로벌하게 같은 사용방법으로 가고싶어"):
    //  , . 한 칸씩 (끝에서 돌지 않는다), Shift+, . 테이크(진행 한 바퀴) · 곡의 처음 · 끝 칸. 테이크 끝 칸에서 . 은 다음 테이크 첫 칸 (치는 중에도). 프리 · 작곡 같은 쓰임
    if (e.code === 'Comma' || e.code === 'Period') {
      if (isEmpty()) return;
      e.preventDefault();
      const n = cycleLen();
      const back = e.code === 'Comma';
      const cur = isLine() ? Math.min(sel, n - 1) : mod(viewK, n);
      let s0 = 0;
      let s1 = n - 1;
      const tk = recShowable() ? recTakes() : null;
      if (tk) { s0 = song.barSlots(rec.bar0)[0]; s1 = song.barSlots(Math.min(song.barsTotal - 1, rec.bar0 + rec.bars - 1))[1]; } // 테이크 = 진행 한 바퀴
      let to;
      let crossed = false; // 테이크를 넘었다
      if (e.shiftKey) to = back ? s0 : s1;
      else {
        to = Math.max(0, Math.min(n - 1, cur + (back ? -1 : 1)));
        if (tk && (back ? cur === s0 : cur === s1)) {
          const C = (playing && recShowC != null ? recShowC : tk.cycleOf(tk.pick)) + (back ? -1 : 1);
          if (C >= tk.cA && C <= tk.cB && tk.cycleOf(tk.slotOf(C)) === C) {
            const k2 = tk.slotOf(C);
            rec.pick = k2 === tk.now ? null : k2;
            to = back ? s1 : s0;
            crossed = true;
            syncRecOpen();
            lickNotesChanged();
            renderTimeline();
          }
        }
      }
      if (isLine()) { if (range) setRange(null, { quiet: true }); select(to); previewChord(slotAt(to)); return; }
      if (playing) { if (to !== cur || e.shiftKey || crossed) seek(to, { pick: crossed }); } else { renderStep(to); previewChord(slotAt(to)); }
      // 손 모양 고치기 바로가기: 옮겨 간 칸에 습관이 있으면 판이 그 습관으로, 없으면 닫힌다 (12-13, 사용자: ", . 으로 습관단위 넘어가는거 철회하자 / 코드단위 넘어가는거 유지하고 바로가기가 켜져있으니까 패널 나왔다들어갔다 하면되겠네")
      if (shapeOpen && !playing) { const wn = shapeInCell(to); if (wn != null) shapeSelect(wn, { move: false }); else { shapeSel = null; shapeMulti = []; shapeDraft = null; shapeDest = null; syncShape(); renderTimeline(); renderBoard(viewK); } } // 손 모양 고치기가 켜져 있으면 옮겨 간 칸의 습관으로 (없으면 고른 것만 비우고 켠 채: 지나가다 꺼지지 않게)
      return;
    }
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      if (playing || isEmpty()) return; // 재생 중에는 진행 줄을 눌러 건너뛴다
      e.preventDefault();
      if (isLine() && e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { // Shift+화살표: 범위를 마디 하나씩
        const base = range || { a: song.posOf(Math.min(sel, song.length - 1)).bar, b: song.posOf(Math.min(sel, song.length - 1)).bar };
        const b2 = Math.max(0, Math.min(song.barsTotal - 1, base.b + (e.key === 'ArrowRight' ? 1 : -1)));
        setRange({ a: base.a, b: b2 });
        return;
      }
      const n = cycleLen();
      const last = isLine() ? n : n - 1; // 작곡은 끝 자리까지
      const cur = isLine() ? sel : mod(viewK, n);
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? last : mod(cur + (e.key === 'ArrowRight' ? 1 : -1), last + 1);
      if (isLine()) { if (range) setRange(null, { quiet: true }); select(to, { focus: !!(t.closest && t.closest('.tl-cell')) }); }
      else renderStep(to);
      if (to < n) previewChord(slotAt(to));
      return;
    }
    // 모양 상자: B 모양 바꾸기(끔 → 1번 → 2번 → 1+2 → 2+1), 3~6 1도 줄 (켜져 있을 때). 한글 자판이어도 되게 e.code로 본다
    if (e.code === 'KeyB' && !e.shiftKey && !inTrash('shape-box')) {
      e.preventDefault();
      setBox('boxShape', BOX_CYCLE[(BOX_CYCLE.indexOf(S.boxShape) + 1) % BOX_CYCLE.length], { tell: true });
      return;
    }
    if ((e.code === 'Digit0' || e.code === 'Numpad0') && !e.shiftKey && !e.repeat) { // 0 두 번 (0.45초 안): 퀵 주사위
      e.preventDefault();
      const now = performance.now();
      if (now - lastZero < 450) { lastZero = 0; quickDice(); } else lastZero = now;
      return;
    }
    if (e.code === 'KeyM' && !e.shiftKey && !e.repeat) { // 어색 표시 (재생 중, 12-15). 한글 자판이어도 되게 e.code로
      if (!playing) return;
      e.preventDefault();
      markAwkward();
      return;
    }
    const digit = /^(Digit|Numpad)([3-6])$/.exec(e.code);
    if (digit && S.boxShape !== 'off' && !e.shiftKey) {
      e.preventDefault();
      const n = Number(digit[2]);
      if (SH.stringsFor(S.boxShape, SH.familyOf(keyNow(), S.boxFamily)).includes(n)) setBox('boxString', n, { tell: true });
      else notice(`${BOX_SHAPE_TEXT[S.boxShape]} 모양은 ${n}번줄에서 시작하면 상자가 다 안 들어가요.`, 3000);
      return;
    }
    if (!isLine()) return;
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      if (atEnd() && !rangeSpan() && pendingNotes.length) popPending();
      else if (rangeSpan()) clearTargetsIn();
      else if (!atEnd()) clearOneTarget(sel);
    }
  });
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { const s = song && !isEmpty() && slotAt(viewK); if (s && s.target) keepInView(s.target.fret); }, 150); });

  // ---------- 시작 ----------
  fillDrumSelect();
  syncForm();
  syncTop();
  backing.setQuiet(S.quiet);
  backing.setVolume(S.volume);
  // 곡: 저장해 둔 곡 → (처음 한 번) 예전 라인 기억(지금 진행의 라인) → 지금 진행으로 시작
  {
    const moved = SONGS.migrateLines();
    song = Song.fromJSON(S.song);
    if (!song) {
      const memo = S.lineMemo && S.lineMemo[progSig(S.prog)];
      if (memo && memo.data && memo.shape && LN.chordShape.shift(memo.shape, shapeOfText(S.prog.text)) === 0) {
        song = Song.fromLine({ text: S.prog.text, key: S.prog.key, data: memo.data, name: S.prog.name });
      }
      if (!song) song = Song.fromProgression(S.prog) || new Song({ key: S.prog.key });
      if (!song.name) song.name = S.prog.name;
    }
    delete S.lineMemo;
    if (!song.groove) song.groove = grooveNow();
    else if (isLine()) applyGroove(song.groove);
    song.select(0, 0);
    sel = 0;
    lastBeatSig = beatSig();
    if (moved) startNotice = startNotice || `예전 '내 라인' ${moved}개를 '내 곡'으로 옮겼어요 (반복은 한 줄로 펼쳤어요).`;
  }
  timeline = makeTimeline();
  renderAll();
  keepSong();
  try { const m = sessionStorage.getItem(BK_NOTICE); if (m) { sessionStorage.removeItem(BK_NOTICE); startNotice = m; } } catch (e) { /* 없으면 그만 */ }
  if (startNotice) notice(startNotice, 0);
  if (isLine()) setMode('free'); // 새로 열면 늘 프리 모드부터 (12-09 밤, 사용자: "기본은 프리 모드로 가게 해 줘"). 곡은 그대로다 (프리와 작곡은 같은 곡)
  openSongLink(); // 링크로 받은 곡 (#song=…)
  syncMind(); // 잼 파트너의 생각 줄 (잼 파트너가 켜져 있으면 자리를 잡아 둔다)
  syncPerf(); // 연주자 · 머신 (12-15)
  renderStudySeg(); // 공부 차수 (12-15 밤)
  { const st = document.querySelector('.stage'); st.insertBefore(document.querySelector('.work'), $('boardScroll')); st.classList.add('score-top'); } // 악보(진행 줄)를 지판 위로 (12-09 밤). 되돌리려면 이 줄을 뺀다
  window.TT.app = { get S() { return S; }, get song() { return song; }, get range() { return range; }, get viewK() { return viewK; }, get sel() { return sel; }, get playing() { return playing; }, get perf() { return perf; }, get jamSes() { return jamSes; }, get sched() { return sched; }, get rec() { return rec; }, get recLoop() { return recLoop; } }; // 점검용 (perf · jamSes · sched: 연주자 모드의 판 · 미리 지은 것, rec · recLoop: 판 묶음 테이크, 12-15)
})();
