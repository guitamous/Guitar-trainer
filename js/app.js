/*
 * app.js — 화면과 재생 제어 (v2)
 *  모드 단추는 없다 (12-13). 코드진행 편집 패널을 열었는가가 곧 방식이고, 아래 주석의 '프리' · '작곡'은 그 두 상태의 옛 이름이다:
 *  - 프리 (S.mode 'free', 패널 닫힘): 악보 → 지판 → 단추 줄(지판 · 잼 파트너 · 컴핑). 지판에서 지금 코드의 스케일 · 타겟(3·7도)과
 *    다음 코드의 타겟(점선 고리)을 보며 반주 · 잼 파트너 위에서 친다
 *  - 작곡 (S.mode 'line', 패널 열림 = 코드진행 편집): 곡(마디를 한 줄로)을 패널에서 만들고 고친다. 지판과 그 아래 줄은 접고 잼 파트너는 쉰다 (12-23 밤).
 *    마디 범위(Shift)로 복사·끼워넣기·덮어쓰기·지우기·조옮김. 칸마다 지판을 눌러 찍던 목표음(진주 · 도수의 길)은 지웠다 (12-17 밤 · 12-21 밤)
 *  - 재생: [시작]은 멈춘 판을 이어서, 새 판은 곡 불러오기 창의 [다시 짜기] · 곡 바꾸기 (12-21 밤). 반복을 고르는 단추는 없다 —
 *    곡 전체 되풀이 / Shift로 붙잡은 구간 되풀이 / 처음부터 끝까지 고르면 한 번 (repeatMode).
 *    재생 중에는 고친 칸 = 지금 연주되는 칸. 진행 줄을 누르면 거기로 건너뛴다
 */
(function () {
  'use strict';
  const { theory: TH, fretboard: FB, audio: AU, lines: LN, Fretboard, Song } = window.TT;
  const BAND = window.TT.band; // 반주 밴드: 스타일별 베이스 · 프레이즈 필 · 목표음 반응 (docs/band.md)
  const FM = window.TT.forms; // 손 자리: 네 프렛 박스 · 6줄 폼 · 5줄 폼 (12-17 밤, jam.js에서 옮김)
  const SONGS = window.TT.songLibrary;
  const PK = window.TT.ProgPicker;
  const DR = window.TT.drums;
  const DE = window.TT.DrumEditor;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mod = (n, m) => ((n % m) + m) % m;
  // ---------- 설정 ----------
  const DEFAULTS = {
    mode: 'free', bpm: 90, volume: 0.8,
    guideDt: true, // 잼 파트너 [더블타임] (12-24): 느린 곡(♩112까지)을 [연주]에서 16분으로 — 처음부터 켜 둠
    soloInst: 'guitar', chordInst: 'guitar', // 소리 (12-20 저녁 하나로 → 12-21 밤 솔로 · 코드 따로, 사용자: "기타 눌렀을떄 백킹음이랑 피아노 눌렀을떄 솔로음이랑 이거 두개의 조합을원해"): 'guitar' 지금 소리 · 'piano'
    chords: true, bass: true, click: true, countIn: false,
    jamHold: 'free', jamHoldLo: 5, // 손 자리 (12-12): 'free' 자유 · 'guide' 박스 · 'loose' 6줄 · 5줄 폼 · 'classic' 클래식 운지 (12-23), 박스의 검지 프렛 (네 프렛: lo ~ lo+3)
    voicePreset: 0, voicings: [], voiceOff: {}, voiceBan: [], // 예전 컴핑의 내 보이싱 자료 (12-13 ~ 12-24). 화면 · 쓰는 코드는 12-24에 지웠고 자료만 그대로 둔다 (되살리면 다시 보이게, 지우기 전 모습은 커밋 6fce687)
    compPartner: false, compShape: 'auto', compOpen: false, compBass: true, compBassLine: false, compTop: false, compTen: false, /* compTen: [자동 텐션] (12-25) 탑 라인의 재료로만 · 쉘에만 */ compOnBoard: true, /* 지판에 컴핑 폼 보이기 (12-25) */ compBeat: 'once', /* 박자 (12-25): 'once' 코드마다 한 번 · 'feel' 곡의 느낌대로 · 'boom' 붐칙 */ compHearBass: false, compHearTop: false, // 듣기 (12-25): 맨 아래 음만 · 맨 위 음만 (둘 다 켜면 두 음만, 가운데가 빠진다) // compRhythm: [박자] (12-24 밤) 끄면 코드마다 한 번 · 켜면 곡의 느낌대로 // 컴핑 파트너 (12-24): 켜면 코드를 짚어 준다 · 손잡이 — 모양 'auto' | 'barre' | 'shell' · 오픈코드 · 베이스(맨 아래 음을 책임지나) · 베이스 라인 · 탑 라인 (docs/comping.md '손잡이')
    chordView: 'chord', // 악보의 코드 보기 (12-12 밤): 'chord' 코드 이름 · 'degree' 키의 도수 (ii7 V7 Imaj7)
    jamHoldShape: '1-1', // 손 자리 모양 (12-12 밤): 'box' 네 프렛 박스(끌어 옮김) · '1-1' 6줄 폼 · '1-2' 5줄 폼 (곡의 키를 따라 저절로)
    scaleView: 'scale', targetSet: ['3', '7'], targetMode: 'guide', tensionColor: true, guideRing: true, rhythmKind: 'click', labelMode: 'note', showNext: true, scoreRows: 'one', panelOpen: true,
    quiet: false,        // 조용히 듣기 (압축을 세게: 작게 틀어도 약한 음·저음이 들리게)
    bandScenes: true, // 장면 바꾸기 (12-14 밤, scene.js)
    bassStyle: 'auto', // 베이스: 'simple' 1박 근음·3박 5도 · 'auto' 드럼 패턴 따라 (워킹·투필·셔플 부기·발라드·보사·8비트·펑크). 곡마다 그루브에 같이
    // 드럼머신 (drums.js): 패턴은 기본 패턴 id, 'mine:<id>'(내 패턴), 'custom'(편집한 패턴 S.drumCustom)
    drums: false, drumPattern: 'swing', drumFeel: '', drumSwing: 64, drumFill: '8', drumComp: true, drumHuman: true, drumVolume: 0.7,
    jamStyle: '', // 잼 파트너 스타일 (12-23): '' 곡을 보고 짐작 · 'jazz' · 'modern' · 'pop'. 곡마다 (그루브에 같이)
    loopStep: 5, // 구간 연습 (12-23 밤): 빠르기 게이지를 낮췄을 때 바퀴마다 몇 BPM씩 올릴지 (0 = 그대로)
    soloVol: 0.8,
    panLen: 1, // 판 길이 (12-22, 사용자: "긴 생성모드 만들어줘도 괜찮을듯 예를들어 64마디 판이라던지 더 해도 될것같은데 대충 차에서 들어보면 곡이 몇번은 반복되면 좋겠다"): 기본 판의 1 · 2 · 4배
    shufLeft: [], shufAll: [], // 셔플 주머니 (12-22, 기기마다): 이번 바퀴에 아직 안 나온 곡 · 주머니를 채울 때 본 곡
    shuffle: false, // 셔플 (12-21 밤): 다음 곡을 무작위로 // 솔로(잼 파트너) 음량 (12-21 밤, 사용자: "솔로악기음 파라미터도 만들어줘"): 0.8이 예전 크기
    // 반주 파트 음량 (설정 EQ 탭의 게이지. 처음엔 위쪽 막대에 있었다). 1이 예전 크기
    chordVol: 1, bassVol: 1, clickVol: 1,
    hideScore: false, hideBoard: false, // 악보 · 지판 숨기기 (12-24 밤, 기기마다)
    viewMore: false, // [보기 ▾]를 펼쳐 두었나 (12-04. 12-09 밤에 설정 창으로 옮긴 뒤로는 늘 펼쳐 두고 단추는 숨김)
  };  const STORE = 'chordtone-target/v2';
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
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 저장할 수 없는 환경 */ } };
  /* 그루브 = 템포·드럼 설정. 곡마다 들고 있다가 곡을 부르면 같이 불러온다 (블루스면 셔플 드럼).
   * 작곡에서 템포·드럼을 바꾸면 지금 곡의 그루브도 바뀐다 */
  const GROOVE_KEYS = ['bpm', 'drums', 'click', 'drumPattern', 'drumFeel', 'drumSwing', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'jamStyle'];
  const clampNum = (v, lo, hi, def, int) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, int ? Math.round(n) : n)) : def; };
  if (!['free', 'line'].includes(S.mode)) S.mode = DEFAULTS.mode;
  if (S.mode === 'line' && !S.panelOpen) S.mode = 'free'; // 패널이 닫혀 있으면 프리 (모드 = 코드진행 편집 패널을 열었는가)
  if (S.jamHold !== 'free' && S.jamHold !== 'classic') S.jamHold = S.jamHoldShape === 'box' ? 'guide' : 'loose'; // 손 자리: 자유 · 박스(기준) · 6줄 · 5줄 폼(느슨) · 클래식
  delete S.compLead; delete S.compBox; delete S.compBoxLo; // 컴핑의 [박스로 자리 잡기]는 12-25 낮에 지움 (사용자: "이건 연습파트너를 만들어서 이런 오밀조밀 연습을 하는게 맞다 … 컴핑 파트너는 아예 이 버튼을 삭제하자")
  if (!S.bassAutoV1) { S.bassStyle = 'auto'; S.bassAutoV1 = true; } // 베이스를 '드럼 따라'로 한 번 옮긴다 (12-14 밤: 장면이 베이스까지 바꾸려면). 그 뒤로 고른 것은 그대로
  if (typeof S.bandScenes !== 'boolean') S.bandScenes = true;
  S.compPartner = !!S.compPartner; // 컴핑 파트너 (12-24)
  if (S.compStage != null) { if (Number(S.compStage) >= 2) S.compTop = true; delete S.compStage; } // 같은 날 낮의 단계 [쉘] › [탑노트] → 손잡이
  if (!['auto', 'barre', 'shell', 'small'].includes(S.compShape)) S.compShape = 'auto';
  S.compOpen = !!S.compOpen; S.compBass = S.compBass !== false; S.compBassLine = !!S.compBassLine; S.compTop = !!S.compTop; S.compTen = !!S.compTen; S.compOnBoard = S.compOnBoard !== false; if (S.compRhythm != null) { if (S.compRhythm) S.compBeat = 'feel'; delete S.compRhythm; } if (!['auto', 'once', 'feel', 'boom'].includes(S.compBeat)) S.compBeat = 'once'; S.compHearBass = !!S.compHearBass; S.compHearTop = !!S.compHearTop; delete S.compHear;
  S.bpm = clampNum(S.bpm, 40, 240, DEFAULTS.bpm, true);
  S.volume = clampNum(S.volume, 0, 1, DEFAULTS.volume);
  if (!['off', 'scale', 'penta', 'chord', 'guide'].includes(S.scaleView)) S.scaleView = DEFAULTS.scaleView; // 4음(four)은 12-21 밤 지움
  if (!['degree', 'key', 'note'].includes(S.labelMode)) S.labelMode = DEFAULTS.labelMode;
  if (!['click', 'drums'].includes(S.rhythmKind)) S.rhythmKind = S.drums ? 'drums' : 'click';
  S.guideOn = !!S.guideOn; // 잼 파트너 (12-19, 가이드톤 친구에서 이름을 되돌림. 설정 이름은 그대로)
  S.guideDt = S.guideDt !== false; // [더블타임] (12-24, 처음 켜짐): 느린 곡에서만 쓰인다 (dtWant)
  S.guideCt = !!S.guideCt; // 잼 파트너 1단계 [코드톤] (12-19, 처음 꺼짐)
  S.guidePass = !!S.guidePass && S.guideCt; // 3단계 [연주] (전 [사이 음], 12-19 · 12-23 밤 이름 · 뜻 바뀜)
  S.guideOrn = S.guideCt && (S.guidePass || !!S.guideOrn); // 2단계 [접근음] (전 [꾸밈]). 단계는 계단: 연주 ⊃ 접근음 ⊃ 코드톤 (12-23 밤) — 예전 설정도 여기서 계단에 맞춘다
  S.guideVar = !!S.guideVar; // 잼 파트너의 [블루노트] (12-20 오후 [변주]로 만들어 이름을 바꿈, 처음 꺼짐 · b3 · b5, 키 하나인 곡에서만)
  S.guideMi = !!S.guideMi; // 잼 파트너의 [모달 인터체인지] (12-20 오후, 처음 꺼짐 · b6 · b7, 키 하나인 곡에서만)
  S.guideAlt = !!S.guideAlt; // 잼 파트너의 [얼터드] (12-20 오후, 처음 꺼짐 · V7 → I에서 연주자가 친 얼터드 그대로)
  delete S.guideFill; // [필인] 단추는 [연주]에 합침 (12-23 밤)
  S.panLen = [1, 2, 4].includes(S.panLen) ? S.panLen : 1;
  S.shufLeft = Array.isArray(S.shufLeft) ? S.shufLeft.filter((x) => typeof x === 'string') : [];
  S.shufAll = Array.isArray(S.shufAll) ? S.shufAll.filter((x) => typeof x === 'string') : [];
  S.panAfter = ['next', 'stay', 'same'].includes(S.panAfter) ? S.panAfter : 'next'; // 12-21 밤: 'same' 같은 판 반복 (사용자: "한곡 새판반복이랑 한곡 같은곡 반복이 있어야겠구만!!!") // 판이 끝나면 (12-21, 사용자: "다음곡으로 넘어가는 모드랑 한곡 주구장창듣기" → "다음곡 한곡계속만 버튼 만들어두자"): 'next' 다음 곡 · 'stay' 같은 곡에서 다음 판을 멈추지 않고
  S.seenNew = Array.isArray(S.seenNew) ? S.seenNew.filter((x) => typeof x === 'string') : []; // 알아본 새 단추 (12-19)
  ['tensionColor', 'guideRing'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = true; }); // 지판의 색: 텐션 청록 · 가이드톤 금색 고리
  /* 타겟음: 끔 · 코드톤(1 · 3 · 5 · 7도) · 가이드톤(3 · 7도). 12-17 밤에는 선택(지판에서 칸마다 눌러 고른 도수)까지 넷이었다 (사용자: "타겟음에 끔, 선택, 코드톤, 가이드톤 이 구분으로 진주를보여줘야겟는데" · "일단 타겟음을 각 코드에서 찍어야해") */
  if (!['off', 'chord', 'guide'].includes(S.targetMode)) S.targetMode = 'guide'; // 같은 밤 잠깐 둔 [선택](custom · pick)은 지웠다 (그 뒤 칸마다 찍던 도수의 길도 12-21 밤에 지움)
  delete S.targetPick; // 같은 밤 잠깐 둔 '모든 칸에 같이' 고른 것 (칸마다로 바꿨다)
  const targetSetOf = (m) => (m === 'off' ? [] : m === 'chord' ? ['R', '3', '5', '7'] : ['3', '7']);
  S.targetSet = targetSetOf(S.targetMode);
  if (typeof S.quiet !== 'boolean') S.quiet = DEFAULTS.quiet;
  if (!['simple', 'auto'].includes(S.bassStyle)) S.bassStyle = DEFAULTS.bassStyle;
  ['chords', 'bass', 'click', 'countIn', 'showNext', 'panelOpen', 'drums', 'drumComp', 'drumHuman'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
  S.drumVolume = clampNum(S.drumVolume, 0, 1, DEFAULTS.drumVolume);
  S.soloVol = clampNum(S.soloVol, 0, 1, DEFAULTS.soloVol);
  if (!['', 'jazz', 'modern', 'pop'].includes(S.jamStyle)) S.jamStyle = '';
  if (![0, 2, 5, 10].includes(S.loopStep)) S.loopStep = 5; delete S.loopShow; delete S.loopSlow; delete S.loopFrom; // 구간 빠르기 게이지는 붙잡을 때마다 제 빠르기에서 (저장 안 함)
  S.shuffle = !!S.shuffle;
  ['chordVol', 'bassVol', 'clickVol'].forEach((k) => { S[k] = clampNum(S[k], 0, 1, DEFAULTS[k]); });
  if (!['free', 'guide', 'loose', 'tight', 'classic'].includes(S.jamHold)) S.jamHold = 'free';
  S.jamHoldLo = clampNum(S.jamHoldLo, 1, FB.MAX_FRET - 3, 5, true);
  if (!['box', '1-1', '1-2'].includes(S.jamHoldShape)) S.jamHoldShape = '1-1';
  if (!['chord', 'degree'].includes(S.chordView)) S.chordView = 'chord';
  S.hideScore = !!S.hideScore; S.hideBoard = !!S.hideBoard;
  if (typeof S.viewMore !== 'boolean') S.viewMore = DEFAULTS.viewMore;
  delete S.chordTry; // 12-24 밤 잠깐 둔 코드 소리 후보
  if (!S.labelStd) { S.labelMode = 'note'; S.labelStd = 1; } // 점 안 글자의 기본을 음이름으로 (12-09 밤, 사용자: "음이름을 스탠다드로"). 이 기기에서 한 번만 바꾼다
  if (!S.countStd) { S.countIn = false; S.countStd = 1; } // 카운트인의 기본을 끔으로 (12-10). 이 기기에서 한 번만
  if (S.sound) S.soloInst = S.sound; // 12-21 밤: 하나였던 소리는 솔로로 (코드는 기본 기타 소리: 사용자가 원한 조합). 읽고 지우니 한 번만
  delete S.sound;
  if (!['guitar', 'piano'].includes(S.soloInst)) S.soloInst = 'guitar'; // 이름이 soloInst인 까닭: soloSound는 12-11에 지운 기능의 설정 이름이라 읽자마자 지워진다
  if (!['guitar', 'piano'].includes(S.chordInst)) S.chordInst = 'guitar';
  if (!['one', 'all'].includes(S.scoreRows)) S.scoreRows = 'one'; // 악보: 한 줄(지금 4마디만) · 여러 줄(곡 전체)
  // 지운 기능의 설정 (12-11 학습 모드 · 연습 탭, 12-17 밤 잼 파트너 · 연주자 모드 · 멜로디 · 목표음 · 모양 상자 · 박스 만들기 · 진행 돌리기 · 공부)
  ['trashOut', 'guideTen', 'tenMerged', 'pathOn', 'pathLog', 'octReview', 'fourTen', 'fourWide', 'fourRange', 'fourReview', 'fourRandom', 'fourDir', 'fourBoxNeed', 'fourNoRepeat', 'fourStrings', 'soloSet', 'soloSound', 'lickId', 'lickSound', 'lickVol', 'lickOpen', 'lickOct', 'lickRotate', 'lickRamp', 'lickAlt', 'lickPlaced', 'learnPos', 'learnAuto', 'composeTab',
    'drillSound', 'drill', 'drillLadder', 'drillRotate', 'drillSlide', 'drillDone', 'drillMode', 'drillPick', 'drillView', 'songAway', 'grooveAway',
    'jam', 'jamShow', 'jamHand', 'jamSentW', 'jamSentRec', 'takeSlots', 'perfJam', 'perfBpmReco', 'perfBpm', 'perfHead', 'perfStory', 'perfHeat', 'perfEngine', 'perfVoice', 'recoAt',
    'shapeFix', 'shapeAvoid', 'jamRecOn', 'rollLevel', 'rollBars', 'jamMind', 'jamHabitsOn', 'jamHabitsOff', 'jamSeq', 'jamDense', 'jamDenseAuto', 'jamOut', 'jamMix', 'jamTheme', 'jamStyles',
    'targetSound', 'targetVol', 'targetOct', 'pearlAll', 'cellTarget', 'autoAdvance', 'harmLevel', 'harmScore', 'bandReact', 'endTonic', 'jamTone', 'jamVol', 'jamSound', 'study', 'perf',
    'boxShape', 'boxFamily', 'boxString', 'boxTones', 'boxRange', 'boxLab', 'gtrTone', 'repeat', 'showLinks', 'showPrev', 'compTone', 'compToneSet', 'compShow', 'compSound', 'compAuto', 'compFeel', 'compTension', 'chordStyle'].forEach((k) => { delete S[k]; });
  if (!DR.FILLS.includes(S.drumFill)) S.drumFill = DEFAULTS.drumFill;
  S.drumCustom = S.drumCustom ? DR.normalize(S.drumCustom) : null;
  if (typeof S.drumPattern !== 'string') S.drumPattern = DEFAULTS.drumPattern;
  if (!['', 'straight', 'swing'].includes(S.drumFeel)) S.drumFeel = ''; // 곡의 스트레이트 · 스윙 (12-19): '' = 고른 패턴 본래 느낌

  // ---------- 진행 ----------
  let startNotice = '';

  // ---------- 상태 ----------
  const board = new Fretboard($('board'));
  let backing = new AU.Backing(); // let: 미디로 받기(12-22)가 판을 소리 없이 한 번 돌 때 받아 적는 반주로 잠깐 바꿔 끼운다
  let song = null;      // 작곡 모드의 곡 (TT.Song). 고른 칸은 song.cur (끝 자리 = '코드 붙이기')
  let range = null;     // Shift로 고른 마디 범위 { a: 시작한 마디, b: 끝 마디 } (a > b일 수 있다)
  let timeline = null;  // 박 단위 시간표
  let viewK = 0;        // 화면에 보이는 칸 (한 바퀴를 넘어서도 이어서 센 번호)
  let sel = 0;          // 작곡에서 고치는 칸 (0 ~ song.length. length는 끝 자리). 재생 중에는 지금 연주되는 칸
  let playing = false;
  let sched = null;
  let queue = [];
  const isLine = () => S.mode === 'line';
  // 프리와 작곡은 지금 연 곡 하나를 같이 쓴다 (프리는 목표음 없이 코드만)
  const cycleLen = () => song.length;
  const rowsNow = () => (S.mode === 'line' ? 'all' : S.scoreRows); // 악보 보기: 코드진행 편집 중에는 늘 여러 줄 (12-23 밤, 사용자: "코드는 여러줄모드"), 고른 값은 그대로 둔다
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
  /* 편집 패널 맨 위 한 줄 (12-24): 자리는 늘 잡혀 있고(CSS .lt-status) 한 줄을 안 넘는다 — 전에는 글이 뜰 때마다 패널 전체가 21 ~ 41px 내려갔다 7초 뒤 올라왔다.
   *  화면에 이미 보이는 변화(범위를 골랐다 · 지웠다 · 끼워넣었다 · 반음 올렸다 · 키를 바꿨다 · 불러왔다 …)는 알리지 않는다. 남은 것은 복사 확인 · 링크로 보내기 · 오류.
   *  그 줄이 지금 안 보이거나(패널을 내렸다 · 편집을 닫았다 · 창에 가렸다) 글이 한 줄을 넘으면(링크로 보내기) 위에 따로 뜨는 알림(notice)으로 넘긴다 */
  let ltTimer = 0;
  function ltStatus(msg) {
    const el = $('ltStatus');
    clearTimeout(ltTimer);
    el.textContent = msg || '';
    if (!msg) return;
    const r = el.getBoundingClientRect();
    const seen = r.height > 0 && document.elementFromPoint(r.left + 4, r.top + r.height / 2) === el;
    if (!seen || el.scrollWidth > el.clientWidth) { el.textContent = ''; notice(msg, msg.length > 40 ? 0 : 7000); return; }
    ltTimer = setTimeout(() => { el.textContent = ''; }, 7000);
  }

  // ---------- 초점 ----------
  // 마우스로 누른 단추·라디오·체크 상자에 초점이 남으면 Space·화살표·숫자 키가 그리로 가서(메트로놈이 다시 켜지고,
  // 보기가 바뀌고…) 시작·정지가 안 된다. 창 밖에서 마우스로 누른 것은 누른 다음 초점을 뺀다 (키보드로 누른 건 그대로)
  document.addEventListener('click', (e) => {
    if (!e.detail) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body || (ae.closest && ae.closest('dialog'))) return;
    if (ae.matches('button, input[type="radio"], input[type="checkbox"], summary, [role="button"]')) ae.blur();
  });
  /* 창을 열면 초점은 창 자체에 (12-24): showModal은 창 안 첫 단추에 초점을 줘서, 연 직후 Space(시작 · 정지 하려던 것)가 그 단추를 눌렀다 —
   *  판 구성은 [미디로 받기](파일이 내려받아짐), 설정은 ×(닫힘). 창 자체에 두면 Space는 아무것도 안 누르고, Tab은 첫 단추부터, Esc는 그대로 닫는다
   *  (창마다 tabindex="-1" · 테두리는 css의 dialog.editor:focus가 지운다. 곡 불러오기 창은 지금 곡 줄 · 찾기 칸에 두는 것이 맞아서 그대로) */
  function showDialog(dlg) {
    dlg.showModal();
    dlg.focus({ preventScroll: true });
  }
  // 선택 칸(드럼 패턴·필인)과 라벨로 누른 라디오·체크 상자는 바뀐 다음에 초점을 뺀다 — 마우스로 바꿨을 때만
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
  /* 점 안 글자: 'degree' 코드 기준 도수 · 'key' 키 기준 도수 · 'note' 음이름.
   *  키 도수: 키 안의 음은 반음으로, 키 밖의 음은 글자 이름으로 (♭3 · ♯4 …). 모양 상자(shapes.js)를 지우며 옮겨 옴 (12-17 밤) */
  const KEY_BY_SEMIS = [[1, 0], [2, -1], [2, 0], [3, -1], [3, 0], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0], [7, -1], [7, 0]];
  const KEY_MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const degLab = (deg, acc) => (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc)) + deg;
  function keyDegreeLabel(pc, spell, key) {
    const semis = mod(pc - key.pc, 12);
    const inKey = TH.keyScale(key).some((sp) => TH.pcOf(sp) === mod(pc, 12)) || (key.mode === 'minor' && semis === 11);
    if (inKey || !spell) return degLab(...KEY_BY_SEMIS[semis]);
    const tonic = TH.keyTonic(key.pc, key.mode);
    const ld = mod(TH.LETTERS.indexOf(spell.letter) - TH.LETTERS.indexOf(tonic.letter), 7);
    const acc = mod(pc - key.pc - KEY_MAJOR[ld] + 6, 12) - 6;
    return Math.abs(acc) >= 2 ? degLab(...KEY_BY_SEMIS[semis]) : degLab(ld + 1, acc);
  }
  const toneLabel = (t) => (S.labelMode === 'note' ? t.name : S.labelMode === 'key' ? keyDegreeLabel(t.pc, t.spell, keyNow()) : t.degree);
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
  /* 타겟음 (12-13, 사용자: "도수칩 가이드톤 빼고는 다 정리해버리자.."): 금색 점과 다음 코드 고리를 어느 도수에 둘지. S.targetSet = 가이드톤 3 · 7 · 코드톤 1 · 3 · 5 · 7.
   *  3 · 5 · 7은 그 코드의 코드톤일 때만 (3화음에 7도 타겟은 없다). 6 코드의 6도는 7도 자리로 친다 */
  const hitIn = (set) => (t) => {
    const n = String(t.degree).replace(/[♭♯b#]/g, '');
    const on = (d) => set.includes(d);
    if (n === '3' || n === '5' || n === '7') return on(n) && t.kind === 'chord';
    if (n === '6') return t.kind === 'chord' ? on('7') : on('13');
    return on(n);
  };
  const targetHit = (t) => hitIn(S.targetSet)(t);
  const targetIsGuide = () => S.targetSet.join() === '3,7';
  const targetName = () => (S.targetMode === 'chord' ? '코드톤' : S.targetMode === 'off' ? '끔' : '가이드톤');
  const isTarget = (t) => (!targetIsGuide() ? targetHit(t) : t.kind === 'chord' && t.guide);
  /* 코드마다 스케일 · 타겟 도수 (12-17 밤, 사용자: "'코드마다 스케일 고르기'를 만들자는거잖아? + 타겟음 정하기..."):
   *  칸에 고른 스케일이 그 코드와 안 부딪히면 그 스케일 음으로, 아니면 앱의 기본(키에 맞춘 스케일). 고른 타겟 도수가 있으면 그 도수만 금색 */
  const SCL = TT.scales;
  function tonesOfSlot(s, chord, key) {
    if (s && s.scale && SCL.fit(s.chord, s.scale) !== 'closed') return SCL.tonesFor(s.chord, s.scale);
    return TH.keyChordScale(chord, key).tones;
  }
  function scaleDots(chord, key, slot = null) {
    const view = viewNow();
    if (view === 'off') return []; // 끔: 스케일 · 코드톤 점을 안 그린다
    const sc = { tones: tonesOfSlot(slot, chord, key) };
    const dots = [];
    const penta = view === 'penta' ? new Set(LN.pentaTones(chord, key).map((t) => t.pc)) : null;
    sc.tones.forEach((t) => {
      const guide = t.kind === 'chord' && t.guide;
      const tgt = isTarget(t);
      if (!tgt) { // 타겟음은 '지판에 보일 음'이 무엇이든 그린다 (코드톤만 보면서 9 · 13도에 내릴 수 있게)
        if (penta && !penta.has(t.pc)) return;
        if (view === 'chord' && t.kind !== 'chord') return;
        if (view === 'guide' && !guide) return;
      }
      PLACES[t.pc].forEach((p) => dots.push({ string: p.string, fret: p.fret, kind: tgt ? 'target' : t.kind, label: toneLabel(t), guide }));
    });
    return dots;
  }
  // 다음 코드의 타겟 고리. 아래에 점이 없는 자리에는 그 음의 도수(또는 이름)를 적는다
  function ringsOf(chord, taken, key, slot = null) {
    const out = [];
    const ring = (t, p) => out.push({ string: p.string, fret: p.fret, label: taken.has(cellKey(p)) ? null : toneLabel(t) });
    if (!targetIsGuide()) tonesOfSlot(slot, chord, key).filter(targetHit).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p)));
    else LN.guideTones(chord).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p)));
    return out;
  }
  // into: 다른 지판(설정의 미리 보기)에 그린다. over: 그동안만 바꿔 볼 설정 값 { tensionColor, guideRing }
  function renderBoard(k, { into = null, over = null } = {}) {
    if (!song || isEmpty()) return; // 빈 곡이면 그릴 코드가 없다 (12-24: 빈 곡에서 [보이싱] · 컴핑 단추를 누르면 오류가 났다)
    const keep = {};
    if (over) Object.keys(over).forEach((x) => { keep[x] = S[x]; S[x] = over[x]; });
    const s = slotAt(k);
    const n = slotAt(nextK(k));
    const sc = compChordFor(s); // 컴핑이 텐션을 붙였으면 그 스케일로 (12-13, 사용자: "그것도 맞춰보자 얼터드를 잘 이해하지 못했으니 스케일보면 알겠지")
    const dots = scaleDots(sc, s.key, s);
    const item = { dots, rings: [], boxes: [] };
    if (S.showNext && viewNow() !== 'off') item.rings = ringsOf(compChordFor(n), new Set(dots.map(cellKey)), n.key, n); // 끔이면 다음 코드 타겟 고리도 안 그린다
    // 색 켜고 끄기 (사용자: "텐션 청록색 on off, 가이드톤 금색 고리 on off"): 끄면 그 음들도 다른 음처럼 회색 동그라미
    if (!S.tensionColor || !S.guideRing) item.dots.forEach((d) => { if (!S.tensionColor && d.kind === 'tension') d.kind = 'chord'; if (!S.guideRing) d.guide = false; });
    /* 손 자리 (12-12, 사용자: "동일한 음이 박스 안과 밖에 동시에 있으면 박스 안에꺼로 표기해줘. 그럼 더더욱 정갈하게 보일꺼야"):
     *  박스(네 프렛) · 폼 안에서도 나는 음은 밖의 같은 음 자리(같은 음높이 · 다른 줄)를 그리지 않는다. 박스에서 안 나는 음(더 높거나 낮은 옥타브)은 밖에 그대로 */
    if (holdOn()) {
      const inBand = holdMidi();
      const dup = (p) => !holdInside(p) && inBand.has(FB.midiAt(p.string, p.fret));
      item.dots = item.dots.filter((d) => !dup(d));
      item.rings = item.rings.filter((r) => !dup(r));
      const f = holdForm();
      if (f) item.boxes = item.boxes.concat([{ rows: f.rows, cut: f.cut, cls: 'hold' }]); // 폼의 테두리 (줄마다 이어 붙인 계단)
    }
    if (partnerOn() && S.compOnBoard) { // 컴핑 파트너: 지금 코드의 모양 · 다음 코드의 모양 (보이스 리딩으로 고른 것) · [지판에 보이기]를 껐으면 소리만 (12-25)
      const vp = compPath(s.cycle);
      const vn = compPath(n.cycle);
      // [탑 라인]을 켰으면 맨 위 음은 늘 금색 (12-25, 사용자: "탑라인 금색표시는 추가로 붙힌애한테만 나오는거야? / 다 표시해주는건 어때?"): 얹은 음이든 폼에 원래 있던 음이든 — 이어지는 줄이 눈에 보이게. 그림만 (소리 · 폼은 그대로)
      // [베이스만 듣기] · [탑만 듣기] (12-25): 소리 나는 음만 진하게, 나머지는 흐리게 (dim)
      const gold = (x) => { const cs = x ? x.cand.cells : []; if (!cs.length) return cs; const hi = Math.max(...cs.map((c) => c.midi)), lo = Math.min(...cs.map((c) => c.midi)), part = S.compHearBass || S.compHearTop; return cs.map((c) => Object.assign({}, c, S.compTop && c.midi === hi ? { top: true } : null, part && !((S.compHearBass && c.midi === lo) || (S.compHearTop && c.midi === hi)) ? { dim: true } : null)); };
      if (vp) item.voice = { now: gold(vp[s.i]), next: n.i !== s.i || n.cycle !== s.cycle ? gold(vn && vn[n.i]) : [] };
    }
    if (into) { if (over) Object.assign(S, keep); into.render(item); return; } // 설정의 미리 보기: 그리기만
    board.render(item);
    compNoteNow(s, sc);
    if (setBoardOpen()) setBoardShow(); // 지판 설정 탭이 열려 있으면 미리 보기도
    board.setSoon(false);
    $('board').setAttribute('aria-label', boardLabel(s, n));
  }
  function boardLabel(s, n) {
    const guides = LN.guideTones(s.chord).map((g) => `${g.name}(${g.degree})`).join('·');
    return `기타 지판 전체. ${s.chord.symbol} 스케일, 타겟 ${guides}. 다음 ${n.chord.symbol}의 타겟 ${LN.guideTones(n.chord).map((g) => g.name).join('·')}`;
  }
  const compToneNow = () => 'synth'; // 컴핑 소리: 예전 합성 소리 (기타 줄 소리는 12-16 휴지통 → 12-17 밤 지움: 사용자가 들어 보고 합성 소리가 제일 좋다고)
  /* 소리 고르기 (12-20 저녁, 사용자: "피아노로 듣기모드나 만들자 / 그냥 사운드 선택하는수준 정도로만"): 잼 파트너 · 컴핑을 기타(지금 소리) · 피아노로. 베이스 · 드럼은 그대로 */
  ['solo', 'chord'].forEach((w) => document.getElementById(w + 'SoundSeg').addEventListener('click', (e) => { // [기타 | 피아노]를 솔로 · 코드 따로 (12-21 밤)
    const b = e.target.closest('[data-sound]');
    if (!b) return;
    S[w + 'Inst'] = b.dataset.sound; save(); renderTones();
    if (b.dataset.sound === 'piano') backing.warmPiano(); // 음마다 버퍼를 미리 (치는 중에 처음 짓지 않게)
  }));
  function renderTones() { backing.compTone = compToneNow(); backing.soloSound = S.soloInst; backing.chordSound = S.chordInst; ['solo', 'chord'].forEach((w) => document.querySelectorAll(`#${w}SoundSeg [data-sound]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sound === S[w + 'Inst'])))); }
  // ---------- 진행 줄 ----------
  // 마디마다 칸. 코드진행 편집이면 끝에 '코드 붙이기' 자리(data-i = 곡 칸 수)
  /* 한 줄 보기의 한 줄 = 4마디, 넓은 화면(CSS 1500px 넘게, 진행 줄이 8칸으로 펼쳐질 때)이면 8마디 (12-19, 사용자: "4k 모니터쓸때는 한 행에 8줄까지 써도 문제없을것같아 / 4줄쓰니까 칸이 너무남는다").
   *  그 전엔 CSS는 8칸인데 여기서는 4마디씩 묶어서 지금 줄 옆에 다음 줄이 붙어 보였다 */
  const WIDE_SCORE = window.matchMedia ? window.matchMedia('(min-width: 1500px)') : null;
  const scorePerRow = () => (WIDE_SCORE && WIDE_SCORE.matches ? 8 : 4);
  if (WIDE_SCORE && WIDE_SCORE.addEventListener) WIDE_SCORE.addEventListener('change', () => { rowShown = -1; renderTimeline(); markTimeline(viewK); });
  function renderTimeline() {
    const n = cycleLen();
    const bars = [];
    for (let i = 0; i < n; i++) {
      const s = slotAt(i);
      (bars[s.barInLoop] = bars[s.barInLoop] || []).push(s);
    }
    const list = bars.filter(Boolean);
    /* 판 표시 (12-21, 사용자: "판 통채로 짓기에서 도돌이표 기능은 말고 그래픽으로만 표기해줘 … 마침에서 마치는 세로줄?? 그거만 보여줘 / 무한반복일때도 마침줄은 표시를 해줘 이 판이 끝난다는거 가늠만 하게 / 막 그렇게 눈에 띄게 보진 않아도 괜찮아서"):
     *  판이 곡 한 바퀴면 끝에 마침줄만, 여러 바퀴면 처음 ‖: · 끝 :‖ + ×바퀴 수 (판의 마지막 바퀴에서만 끝이 마침줄로, markTimeline). 그림만이고 재생은 그대로 */
    const pc = !isLine() && list.length ? panCycles(list.length) : 0;
    const edge = !isLine() ? (bar) => `${bar === 0 ? ' sg-first' : ''}${bar === list.length - 1 ? ' sg-last pan-end' : ''}${bar === 0 && pc > 1 ? ' rep-start' : ''}` : () => ''; // 곡의 처음 · 끝 세로줄을 굵게 · 판 표시
    let cells = list.map((slots, b) => `<div class="tl-bar${b === list.length - 1 && !isLine() ? ' last' : ''}${edge(slots[0].bar)}" data-bar="${slots[0].bar}"><span class="tl-num">${slots[0].bar + 1}</span>${b === list.length - 1 && pc > 1 ? `<span class="tl-rep" aria-hidden="true" title="판 하나 = 곡 ${pc}바퀴">×${pc}</span>` : ''}<div class="tl-slots">`
      + slots.map((s) => cellHTML(s)).join('') + '</div></div>').join('');
    /* 한 줄 보기에서 마지막 줄 다음 (다시 처음으로 돌아가는 줄): 첫 줄을 한 벌 더 그려 두고(tl-wrap), markTimeline이 되감길 때만 아랫줄로 쓴다. 눌러지지 않는 미리 보기 */
    if (rowsNow() === 'one' && list.length) {
      cells += list.slice(0, scorePerRow()).map((slots, wi) => `<div class="tl-bar tl-wrap${wi === 0 ? ' wrap-first' : ''} off-row${edge(slots[0].bar)}" aria-hidden="true"><span class="tl-num">${slots[0].bar + 1}</span><div class="tl-slots">`
        + slots.map((x) => cellHTML(x).replace(/ data-i="\d+"/g, '').replace('<button ', '<button tabindex="-1" ')).join('') + '</div></div>').join('');
    }
    if (isLine()) {
      cells += `<div class="tl-bar last tl-bar-add"><span class="tl-num">${n ? '' : '1'}</span><div class="tl-slots">`
        + `<button type="button" class="tl-cell tl-add" data-i="${n}" style="--beats:4" aria-label="끝에 코드 붙이기">＋ 코드 붙이기</button></div></div>`;
      /* 빈 자리 깔아 두기 (12-23 밤, 사용자: "어차피 그럼 공간이 남으니까 한 32마디 깔아놓을까 그냥 공간만?"): 편집 중에는 ＋ 뒤로 32마디까지 빈 마디 틀을 깔아 둔다 (눌러지지 않는 그림).
       *  곡이 32마디를 넘으면 그 줄 끝(네 마디 단위)까지만. 붙일 때마다 틀이 하나씩 채워져서 악보가 밀리지 않는다 */
      const total = Math.max(32, Math.ceil((list.length + 1) / 4) * 4);
      for (let b = list.length + 1; b < total; b++) cells += `<div class="tl-bar tl-blank" aria-hidden="true"><span class="tl-num">${b + 1}</span><div class="tl-slots"><span class="tl-void"></span></div></div>`;
    }
    /* 빈 곡의 빈 틀 (12-24): 곡이 없어도 악보 자리를 곡이 있을 때와 같은 높이로 잡아 둔다 — 두 줄 보기면 지금 줄 · 다음 줄, 여러 줄 보기면 한 줄.
     *  전에는 악보 자리가 2px이라 곡을 불러오면 지판부터 아래가 168px 밀렸다. 편집 중 빈 마디 틀(tl-blank)과 같은 그림이고 눌러지지 않는다.
     *  틀 안의 빈 칸은 진짜 칸과 같은 이름(tl-cell)에 안 보이는 코드 글자를 넣어서, 화면 폭마다 다른 칸 크기 규칙을 그대로 탄다. 그 위에 한 줄 안내 */
    const blank = !isLine() && !list.length;
    if (blank) {
      const per = scorePerRow();
      for (let b = 0; b < per * (rowsNow() === 'one' ? 2 : 1); b++) cells += `<div class="tl-bar tl-blank${b >= per ? ' next-row' : ''}" aria-hidden="true"><span class="tl-num">${b + 1}</span><div class="tl-slots"><span class="tl-cell tl-hollow" style="--beats:4"><span class="tl-sym"><span class="cs">&nbsp;</span></span></span></div></div>`;
      cells += '<p class="tl-empty"><span>[곡 불러오기]로 곡을 고르거나 [코드진행 편집]으로 코드를 넣어요</span></p>';
    }
    $('playBtn').disabled = !list.length; // [시작]: 빈 곡이면 회색 — 눌러도 칠 것이 없다 (12-24, 전에는 금색인 채 눌러도 아무 일이 없었다)
    $('timeline').innerHTML = `<div class="tl-loop"><div class="tl-bars${blank ? ' is-blank' : ''}">${cells}</div></div>`;
    $('timeline').classList.toggle('one-row', rowsNow() === 'one');
    $('stName').textContent = song ? songName() : ''; // 악보 위 곡 제목 · 키 (12-13)
    $('panMidi').disabled = !song || isEmpty(); // 미디로 받기: 빈 곡이면 회색 (12-22)
    const hasKey = !!song && !isEmpty();
    $('kbRoot').innerHTML = hasKey ? keyRootHTML(song.key.pc, song.key.mode) : '–'; // 키 상자: 으뜸음 크게 · 메이저 / 마이너 작게
    $('kbMode').textContent = hasKey ? (song.key.mode === 'minor' ? '마이너' : '메이저') : ''; // 보이는 글만 한글로 (편집 판의 [메이저 ↔ 마이너] 단추 · 알림 글과 같은 말). 저장 값 · 곡 JSON은 그대로 'major' · 'minor'
    $('stKeyBox').classList.toggle('off', !hasKey);
    $('scoreSeg').querySelectorAll('button').forEach((b) => { press(b, b.dataset.rows === rowsNow()); b.disabled = isLine(); }); // 편집 중에는 늘 여러 줄 (단추는 회색)
    $('chordSeg').querySelectorAll('button').forEach((b) => press(b, b.dataset.view === S.chordView));
    markTimeline();
    if (playing && barProgAt) barProgress(barProgAt.bar, barProgAt.beat, barProgAt.count, true); // 다시 그렸으면 게이지도 다시
  }
  function cellHTML(s) {
    const label = `${s.bar + 1}마디 ${s.chord.symbol}`;
    return `<button type="button" class="tl-cell b${s.beats}${s.changed ? ' changed' : ''}" data-i="${s.i}" style="--beats:${s.beats}" aria-label="${esc(label)}">`
      + `<span class="tl-sym" title="${esc(TH.pretty(s.chord.symbol || ''))}">${symHTML(s)}</span></button>`;
  }
  function markTimeline() {
    const n = cycleLen();
    const now = n ? mod(viewK, n) : -1;
    { // 판 표시: 판의 마지막 바퀴(무한 반복이어도 판 길이마다)에서만 끝이 마침줄, 그 전엔 도돌이표 (12-21)
      const bt = song && song.length && !isLine() ? barsPerCycle() : 0, pc = bt ? panCycles(bt) : 0;
      const lastCyc = pc <= 1 || (playing && n > 0 && mod(Math.floor(viewK / n), pc) === pc - 1);
      $('timeline').querySelectorAll('.tl-bar.pan-end').forEach((el) => { el.classList.toggle('fin', lastCyc); el.classList.toggle('rep-end', !lastCyc); });
    }
    const sp = rangeSpan();
    $('timeline').querySelectorAll('.tl-bar[data-bar]').forEach((el) => {
      const b = Number(el.dataset.bar);
      const on = !!sp && b >= sp[0] && b <= sp[1];
      el.classList.toggle('in-range', on);
      el.classList.toggle('range-start', on && b === sp[0]);
      el.classList.toggle('range-end', on && b === sp[1]);
    });
    syncPanAfter();
    const ag = agreeMarks(n); // 컴핑이 적힌 코드와 다르게 치는 칸 (모달 인터체인지로 바꾼 코드 · 얹은 텐션): 치는 중 지금 바퀴에서만
    $('timeline').querySelectorAll('.tl-cell').forEach((el) => {
      const i = Number(el.dataset.i);
      const a = ag && ag[i];
      if (a || el.classList.contains('agree')) { // 바뀐 코드를 적힌 코드 자리에 보라로 얹는다 (적힌 코드는 작게 · 흐리게 위로)
        const sym = el.querySelector('.tl-sym'); let sc = sym && sym.querySelector('.tl-subc');
        el.classList.toggle('agree', !!a);
        if (a && sym) { if (!sc) { sc = document.createElement('span'); sc.className = 'tl-subc'; sym.appendChild(sc); } if (el.dataset.ag !== a.t) { sc.innerHTML = a.html; el.dataset.ag = a.t; el.dataset.orig = a.orig; } }
        else { if (sc) sc.remove(); if (el.dataset.ag != null) { delete el.dataset.ag; delete el.dataset.orig; } }
      }
      el.classList.toggle('is-now', n > 0 && i === now && !(isLine() && !playing && atEnd()));
      el.classList.toggle('is-next', n > 1 && i === mod(now + 1, n) && !(isLine() && !playing));
      el.classList.toggle('is-sel', isLine() && i === sel);
      el.classList.toggle('is-tail', isLine() && !playing && atEnd() && n > 0 && i === n - 1); // 붙이는 중(커서가 끝 자리): 종류 · ♭♯이 닿는 방금 붙인 칸
      if (i === now) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
      el.setAttribute('aria-pressed', String(isLine() && i === sel));
    });
    /* 한 줄 보기 (12-09 밤, 사용자: "악보를 위로 올려서 한 줄, 4개 마디 보는 걸로 … 악보 편집하거나 전체적으로 코드 보고 싶을 때는 악보 여러 줄 보기 모드"):
     *  지금 칸(작곡에서 멈춰 있으면 고른 칸)이 든 줄(4마디)만 보인다. 치는 대로 다음 줄로 넘어간다 */
    if (rowsNow() === 'one' && !n) rowShown = -1; // 빈 곡: 빈 틀은 renderTimeline이 지금 줄 · 다음 줄로 그려 둔 그대로 (넘길 줄이 없다, 12-24)
    else if (rowsNow() === 'one') {
      const cur = isLine() && !playing ? sel : now;
      const bars = [...$('timeline').querySelectorAll('.tl-bars:not(.tl-ghost) > .tl-bar:not(.tl-wrap)')];
      const wraps = [...$('timeline').querySelectorAll('.tl-bars:not(.tl-ghost) > .tl-bar.tl-wrap')];
      const curBar = cur >= 0 && cur < n ? slotAt(cur).bar : bars.length - 1; // 끝 자리(코드 붙이기)는 마지막 줄
      const idx = bars.findIndex((el) => Number(el.dataset.bar) === curBar);
      const per = scorePerRow();
      const row = Math.floor((idx < 0 ? bars.length - 1 : idx) / per);
      // 다음 줄도 작게 (사용자: "두 줄로 가 볼까 … 두 번째 줄이 좀 작게"): 넷째 마디를 칠 때 다음 코드가 보이게. 마지막 줄 다음은 첫 줄 (되풀이해서 칠 때)
      const rows = Math.ceil(bars.length / per);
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
      const wrapNext = wrap && wraps.length > 0 && row === rows - 1; // 되감기는 아랫줄은 다음 바퀴 첫 줄을 그린 한 벌(tl-wrap)로 (한 줄짜리 곡도)
      bars.forEach((el, j) => { const r = Math.floor(j / per); const nx = r === next && !wrapNext; el.classList.toggle('off-row', r !== row && !nx); el.classList.toggle('next-row', nx); el.style.order = nx ? '2' : r === row ? '1' : ''; });
      // 한 줄짜리 곡(4마디 이하)에 기록이 없으면 아랫줄은 같은 마디의 되풀이일 뿐이라 자리만 두고 안 보이게 (12-13, 사용자: "4개마디밖에 없는건 다음회차도 어차피 반복이니까 … 공간은 가지고 있어야해 / 지금 4마디곡 켜봤는데 8마디같아서")
      const idle = rows === 1 && !wraps.some((el) => el.classList.contains('tk'));
      wraps.forEach((el) => { el.classList.toggle('off-row', !wrapNext); el.classList.toggle('next-row', wrapNext); el.classList.toggle('wrap-idle', wrapNext && idle); el.style.order = wrapNext ? '2' : ''; });
    }
    keepCellInView(isLine() ? sel : now);
  }
  /* 지판 설정 탭 (12-13, 사용자: "지판설정이라는 탭을 만들어서 지판을 또 똑같이 안에다가 그려줘 … 설정에서 눌러보고 반영? 저장? 하면 저장되게끔" ·
   *  이어서 타겟음 · 지판에 보일 음 · 점 안 글자 · 다음 코드 미리 보기 등 지판 표시를 다 이 탭으로): 단추는 예전처럼 바로 바꾸고(미리 보기 · 뒤의 연주 화면에 보임),
   *  창을 열 때 값을 찍어 두었다가(boardSnap) [저장]이면 그대로 두고, 저장하지 않고 닫거나 [처음대로]면 찍어 둔 값으로 되돌린다 */
  const BOARD_KEYS = ['tensionColor', 'guideRing', 'scaleView', 'labelMode', 'showNext'];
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
  $('tgtMode').addEventListener('click', (e) => { // 자동 · 코드톤 · 가이드톤
    const b = e.target.closest('[data-tmode]');
    if (!b) return;
    if (e.detail) b.blur();
    S.targetMode = b.dataset.tmode;
    S.targetSet = targetSetOf(S.targetMode);
    save();
    renderViewTools();
    renderLegend();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  // 컴핑 파트너: 화면을 처음 그릴 때부터 쓰여서 위에 둔다 (아래 '컴핑 파트너')
  const VO = window.TT.voicing;
  let compCache = { base: null, map: new Map() }; // 바퀴마다의 컴핑 경로 (compPath)
  let compSeed = Math.floor(Math.random() * 1e6); // 이번 재생의 씨앗: 첫 바퀴의 출발 음역 · 방향 · 흔들림 · 얼터드 계획 ([시작]마다 새로)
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
  /* 악보 · 지판 숨기기 (12-24 밤): 숨긴 동안 그것만 만지는 단추(두 줄 · 코드 보기 / 지판 줄)는 회색. 코드진행 편집 중에는 늘 악보만 보이니 두 단추가 회색 */
  function syncHide() {
    const line = isLine(), sc = S.hideScore && !line, bd = S.hideBoard && !line;
    document.body.classList.toggle('hide-score', sc);
    document.body.classList.toggle('hide-board', bd);
    ['hideScore', 'hideBoard'].forEach((id) => { $(id).disabled = line; $(id).setAttribute('aria-pressed', String(!!S[id])); });
    ['scoreSeg', 'chordSeg'].forEach((id) => { $(id).inert = sc; });
    $('jamDials').inert = bd;
  }
  ['hideScore', 'hideBoard'].forEach((id) => $(id).addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    S[id] = !S[id];
    save(); syncHide();
    if (!S[id]) { rowShown = -1; renderTimeline(); renderStep(playing || !isLine() ? viewK : sel); } // 다시 보일 때: 숨어 있는 동안 못 잰 것(줄 넘김 · 자리)을 새로
  }));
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
  $('timeline').addEventListener('click', (e) => {
    const cell = e.target.closest('.tl-cell');
    if (!cell || cell.dataset.i == null) return; // 되감기 미리 보기 줄의 칸은 번호가 없다 (눌러도 아무 일 없음)
    const i = Number(cell.dataset.i);
    if (e.shiftKey && i < song.length) { // Shift: 마디 범위 고르기 (시작 마디는 고른 칸의 마디). 고르면 그 구간만 반복
      const anchor = range ? range.a : isLine() ? song.posOf(Math.min(sel, song.length - 1)).bar : slotAt(mod(viewK, cycleLen())).bar;
      setRange({ a: anchor, b: song.posOf(i).bar });
      return;
    }
    if (playing) { if (i < cycleLen()) seek(i); return; } // 재생 중에는 그 칸으로 건너뛰기
    if (range) setRange(null); // 그냥 누르면 구간이 풀린다
    if (isLine()) select(i); else renderStep(i);
    if (i < cycleLen()) previewChord(slotAt(i));
  });
  // 코드 칸을 누르면 그 코드를 들려준다
  function previewChord(s) {
    if (!s || !s.chord) return;
    backing.preview(Object.assign(previewVols(), { chord: AU.padVoicing(s.chord), bass: AU.bassNotes(s.chord).root })).catch(() => {});
  }

  // ---------- 화면 한 칸 ----------
  function renderStep(k) {
    if (isEmpty()) { renderEmpty(); return; }
    if (isLine() && k >= song.length && !playing) k = song.length - 1; // 끝 자리를 고르면 마지막 칸을 보여 준다
    viewK = k;
    renderBoard(k);
    markTimeline();
    const s = slotAt(k);
    if (!playing) $('srNow').textContent = `${s.chord.symbol}, 타겟 ${LN.guideTones(s.chord).map((g) => `${g.name} ${g.degree}`).join(', ')}`;
  }
  // 빈 곡: 지판은 비우고 위에 안내만
  function renderEmpty() {
    viewK = 0;
    board.render({ dots: [], rings: [] });
    board.setSoon(false);
    markTimeline();
  }
  function renderAll() {
    document.body.classList.toggle('is-line', isLine());
    document.body.classList.toggle('is-free', !isLine());
    syncHide();
    renderProgBits();
    renderTimeline();
    renderLineTools();
    renderViewTools();
    renderLegend();
    renderHowto();
    renderTones();
    renderPanel();
    renderStep(isLine() && !playing ? sel : viewK);
  }
  /* 범례 (12-13, 사용자: "이거 행이 있다없다해서그런지 끔이랑 아닐때랑 막 버튼이 왔다갔다해"): 항목을 빼지 않고 늘 같은 차례로 두고, 지금 안 나오는 것만 흐리게 */
  function renderLegend() {
    const view = viewNow();
    const off = view === 'off';
    /* [타겟음] 단추도 본다 (12-24): 전에는 [지판에 보일 음]만 봐서, 타겟음을 꺼도 '타겟 끔'이 금색으로 켜져 있었다.
     *  끔 = 금색 점 · 다음 코드 고리가 없다 · 코드톤 = 코드톤이 다 금색이라 흰 점이 없다 · [3·7도]만 보면서 타겟음을 끄면 3 · 7도가 흰 점으로 나온다 */
    const tm = S.targetMode;
    const items = [
      ['target', !targetIsGuide() ? `타겟 ${targetName()}` : '타겟 3·7도', off || tm === 'off'],
      ['chord', '코드톤', off || tm === 'chord' || (view === 'guide' && tm !== 'off')],
      ['tension', '텐션', !(view === 'scale' || view === 'penta')],
      ['scale', '지나가는 음', !(view === 'scale' || view === 'penta')],
      ['ring', '다음 코드 타겟', off || tm === 'off' || !S.showNext],
    ];
    $('legend').innerHTML = items.map(([c, t, dim]) => `<li class="lg-${c}${dim ? ' lg-off' : ''}">${t}</li>`).join('');
  }
  function renderViewTools() {
    $('viewSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === viewNow())));
    $('labelSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.label === S.labelMode)));
    $('tgtMode').querySelectorAll('[data-tmode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tmode === S.targetMode)));
    $('boardScroll').hidden = false; $('legend').hidden = false; // [끔]이어도 지판은 보인다 (12-13)
    $('viewMoreSum').textContent = { degree: '코드 도수', key: '키 도수', note: '음이름' }[S.labelMode] || ''; // [보기 ▾] 접힌 줄에 지금 고른 점 글자
    if (!$('viewMore').open) $('viewMore').open = true; // 설정 창으로 옮겼다 (12-09 밤): 늘 펼쳐 둔다
  }
  $('viewMore').addEventListener('toggle', () => { if (S.viewMore !== $('viewMore').open) { S.viewMore = $('viewMore').open; save(); } });
  $('viewMore').querySelector('summary').addEventListener('click', (e) => { if (e.detail) { const sm = e.currentTarget; setTimeout(() => sm.blur(), 0); } }); // 마우스로 펼쳤으면 Space는 그대로 시작·정지
  function renderHowto() {
    $('howto').textContent = isLine()
      ? '코드 칸을 고르면 고치기: 근음·종류 단추를 몇 번 눌러도 그 칸만 바뀌어요. 끝의 ＋ 자리를 고르면 붙이기: 근음을 누를 때마다 새 마디가 붙고, 종류·♭♯은 방금 붙인 코드에 닿아요. , . 로 칸을 옮기고 마지막 칸에서 . 를 한 번 더 누르면 ＋ 자리로 가요. 아래 스케일을 누르면 그 칸의 스케일과 텐션이 바뀌어요. 편집하는 동안 지판은 접어 두고 잼 파트너는 쉬어요 (닫으면 돌아와요). 진행 줄을 Shift+클릭하면 마디 범위를 골라 복사·끼워넣기·덮어쓰기·지우기·조옮김, 그 구간만 반복해요. ← → 도 칸 옮기기 · Shift+← → 범위 · Ctrl+C/V 복사·끼워넣기(Ctrl+Shift+V 덮어쓰기) · Ctrl+Z 되돌리기 · Esc 범위 풀기 · Space 시작/정지'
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
  // 지판 위 큰 코드·목표음 칸 끄기: 지판과 진행 줄만 보고 칠 때. 카운트인·안내 글은 그대로 보인다
  $('labelSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView('labelMode', b.dataset.label); });

  // ---------- 진행 고르기·키 ----------
  const songName = () => song.name || '이름 없는 곡';
  function renderProgBits() {
    const key = keyNow();
    const minor = key.mode === 'minor';
    $('keyMode').textContent = minor ? '마이너' : '메이저';
  }
  // 곡 불러오기 창: 내 곡 불러오기 · 새 빈 곡 · '지금 곡' 띠 (내장 진행 가져오기는 12-17 밤에 지움)
  // 키보드로 열었으면 닫을 때 연 단추로 초점을 돌려준다 (마우스면 Space가 시작·정지로 가게 그대로)
  // 지금 곡이 내 곡에 저장한 곡이면 고르기 창을 그 칸에서 연다. 아니면 null
  function pickSelNow() {
    if (!song || !song.name || !song.saved) return null;
    const e = SONGS.list().find((x) => x.name === song.name);
    return e ? `song:${e.id}` : null;
  }
  /* 곡 불러오기 + 주문서 한 창 (12-25, 사용자: "곡 불러오기에 주문서가 붙어있어야하는데 두 모달을 잘 합쳐줄래?"): 위쪽 [곡 불러오기]가 이 창을 연다 (잼 파트너 줄의 [주문서] 단추는 같은 날 없앰: "굿 주문서 버튼 없애버리고").
   *  열면 음악이 멈춘다 (주문서의 약속: "주문서를 열면(모달이열리는쪽) 음악이 멈추고 곡이 처음부터 다시 시작되는거야").
   *  목록에서 고른 곡이 주문서 머리에 뜬다 (orderSel). [이 곡 불러오기] = 곡만 바꾸고 닫기 (전처럼), [이대로 짜기] = 고른 곡을 불러와 새 판을 처음부터 */
  let orderSel = null, styleTouched = false; // 목록에서 고른 곡 · 이 창을 연 뒤 스타일 칩을 만졌나 (다른 곡을 불러와 짤 때 그 곡에 저장된 스타일 대신 방금 고른 것을 쓰려고)
  function openPicker(e) {
    const opener = e && e.currentTarget;
    const keyboard = byKeyboard(e);
    if (opener && !keyboard) opener.blur();
    if (playing || starting) stop();
    orderSel = null; styleTouched = false;
    if (TT._styleReady) { syncStyle(); syncComp(); renderPanTable(); }
    PK.open({
      at: pickSelNow(),
      onSelect: (p) => { orderSel = p; if (TT._styleReady) syncStyle(); },
      /* 곡을 지웠다 (12-24, 창 아래 줄 [이 곡 지우기]): 지금 띄워 둔 곡이면 화면의 곡 · 치는 판은 그대로 두고 '저장 안 한 곡'으로만 ([저장]이 이름을 다시 묻는다).
       *  셔플 주머니에서도 뺀다 (같은 이름으로 다시 저장하면 새 곡으로 쳐서 이번 바퀴에 들어가게). 앞뒤 곡 기록(songHist)은 꺼낼 때 목록에 없는 이름을 건너뛰니 그대로.
       *  곡이 하나만 남으면 ⏮ ⏭ 가 회색이 되게 다시 맞춘다 */
      onDeleteSong: (x) => {
        if (song.saved && song.name === x.name) { song.saved = false; S.song = song.toJSON(); }
        S.shufLeft = S.shufLeft.filter((n) => n !== x.name);
        S.shufAll = S.shufAll.filter((n) => n !== x.name);
        save();
        syncSongNav();
      },
      onUse: (p) => { const x = SONGS.get(p.id); if (x) loadSongEntry(x); },
      onNew: () => newEmptySong(),
      onClose: () => { if (keyboard && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true }); },
    });
  }
  /* 악보 위 곡 제목을 누르면 곡 이름 바꾸기 (12-20, 사용자: "이제 곡제목부분 클릭하면 그냥 곡 제목 바꾸게 해줘 곡불러오기가 위에버튼으로 있는게 낫다").
   *  곡 고르기는 위쪽 [곡 불러오기]. 내 곡에 저장된 곡이면 저장된 것도 새 이름으로 (같은 이름의 다른 곡이 있으면 물어요) */
  function renameSong() {
    if (!song) return;
    const old = song.name || '';
    const n = window.prompt('곡 이름', old);
    if (n == null) return;
    const name = n.trim().slice(0, 40);
    if (!name || name === old) return;
    if (song.saved) {
      const same = SONGS.list().find((x) => x.name === name);
      if (same && !window.confirm(`‘${name}’ 곡이 이미 있어요. 덮어쓸까요?`)) return;
      const prev = SONGS.list().find((x) => x.name === old);
      song.name = name;
      song.groove = grooveNow();
      const r = SONGS.save({ name, data: song.toJSON() });
      if (!r) { notice('저장하지 못했어요. 이 브라우저에서는 저장소를 쓸 수 없어요.', 0); return; }
      if (prev && prev.id !== r.entry.id) SONGS.remove(prev.id);
    } else song.name = name;
    keepSong();
    renderProgBits();
    renderTimeline(); // 악보 위 곡 제목
  }
  $('stName').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); renameSong(); });
  $('loadBtn').addEventListener('click', (e) => openPicker(e)); // 위쪽 [곡 불러오기] (12-19 밤, 사용자: "코드진행 편집 왼쪽에 곡불러오기 버튼 만들어줘 자꾸 여기누르려고하네..")
  // 키: 곡 전체(코드·목표음)를 가까운 쪽으로 옮긴다
  function transposeTo(pc) {
    let semis = mod(pc - song.key.pc, 12);
    if (semis > 6) semis -= 12;
    if (!song.transpose(semis)) return false;
    afterSongEdit(); // 알리지 않는다: 키 상자 · 코드가 바뀐 것이 보인다
    return true;
  }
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
    list.innerHTML = Array.from({ length: 12 }, (_, i) => mod(song.key.pc + i, 12)).map((pc) => `<button type="button" class="kb-item${pc === song.key.pc ? ' on' : ''}" data-pc="${pc}"><span class="kb-root">${keyRootHTML(pc, md)}</span><span class="kb-mode">${md === 'minor' ? '마이너' : '메이저'}</span></button>`).join(''); // 키 상자와 같은 말 (보이는 글만)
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
    afterSongEdit(); // 알리지 않는다: [메이저 · 마이너]와 키 상자가 바뀐다
  });

  // ---------- 방식 ----------
  // 프리와 작곡은 같은 곡을 쓴다 (학습 모드는 12-11에 지웠다: 학습 곡을 따로 두던 swapSong도 같이)
  function setMode(m) {
    if (!['free', 'line'].includes(m) || m === S.mode) return;
    const was = playing;
    const at = isLine() ? Math.min(sel, Math.max(0, song.length - 1)) : mod(viewK, Math.max(1, song.length));
    if (playing) stop();
    const sigNow = song ? song.toText() + '|' + beatSig() + '|' + songGen : '';
    if (m === 'line') editStash = { play: lastPlay, sig: sigNow }; // 편집을 열 때: 멈춘 판을 맡아 둔다
    else { lastPlay = editStash && editStash.sig === sigNow ? editStash.play : null; editStash = null; board.jam(null); } // 닫을 때: 안 고쳤으면 그 판을 이어서, 고쳤으면 새 판
    S.mode = m;
    save();
    if (m === 'line') { sel = Math.min(at, song.length); song.selectIndex(sel); if (song.groove) applyGroove(song.groove); }
    viewK = at; // 구간은 모드를 바꿔도 그대로 (프리에서도 구간 반복, 12-13)
    timeline = makeTimeline();
    renderAll();
    syncDials(); // 지판 줄 (손 자리 · 타겟음)
    if (was && !isEmpty()) play({ countIn: false, from: at });
  }

  // ---------- 코드진행 편집 (옛 이름 작곡): 곡 고치기 ----------
  // 고치는 칸은 늘 sel (재생 중에는 sel이 지금 연주되는 칸을 따라간다). 곡의 고른 칸(song.cur)도 같이 맞춘다
  function select(i, { focus = false } = {}) {
    sel = Math.max(0, Math.min(song.length, i));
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
  let songGen = 0; // 다른 곡을 불러올 때마다 하나씩 (12-22: 같은 곡이면 층 · 빠르기 · 코드를 고쳐도 [시작]은 같은 판을 이어서, 다른 곡이면 새 판)
  function afterSongEdit({ advance = false, select: at = null, structural = false, fromTop = false } = {}) {
    ltStatus(''); // 곡이 바뀌면 패널 맨 위 알림 한 줄(복사했어요 …)은 지운다 (12-24: 전에는 다음 알림이 덮어썼다)
    if (TT._styleReady) setTimeout(syncStyle, 0); // 코드가 바뀌면 스타일 짐작도 (12-23)
    if (fromTop) { songGen++; loopBase = null; loopHold = null; }
    keepSong();
    // 곡의 고른 칸은 동작이 옮겨 둔 그대로 (끝 자리에서 붙였으면 계속 끝 자리)
    if (advance) song.selectIndex(Math.min(song.length, sel + 1));
    else if (at != null) song.selectIndex(Math.min(song.length, at));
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
  /* 좋은 라인 붙잡기 (12-22, 사용자: "평소에는 퇴근후 멍때리면서 지금처럼 연주 재생되고 있으면 거기에 얹어서 나도 대충 땡땡 거리는거야 / 그러다가 좋은라인 있으면 멈춰서 반복모드로 따라쳐"
   *    → "다시짜기 말고도 자동으로 돌려지는부분 있으면 확인해서 없애주고"): 전에는 구간을 고르면 새 판을 짰다 (방금 그 라인이 사라짐).
   *  이제 구간을 고르면 방금 들은 바퀴(loopHold)의 그 마디들을 잼 파트너 · 컴핑 · 베이스 · 드럼까지 그대로 되풀이하고, 구간을 풀면 붙잡기 전 판(loopBase)의 그 바퀴로 돌아가 이어 친다.
   *  고른 구간이 지금 치는 마디보다 뒤면 그 마디는 앞 바퀴에서 들은 것이라 앞 바퀴를 붙잡는다 */
  let loopBase = null; // 구간을 고르기 전의 판 자리 (keepNow 꼴, 곡 전체)
  let loopHold = null; // 구간 반복이 되풀이하는 바퀴
  function setRange(r, { restart = true } = {}) {
    const was = !!rangeSpan();
    range = r && song.barsTotal ? r : null;
    const now = !!rangeSpan();
    if (!was && now) { // 붙잡기: 치는 중이면 지금 자리, 멈췄으면 멈춘 자리에서
      const base = playing && sched && !sched.win.range ? keepNow() : lastPlay && lastPlay.gen === songGen && lastPlay.keep && lastPlay.keep.hold == null ? lastPlay.keep : null;
      loopBase = base;
      if (base) { const cur = base.cg - (base.loopOff || 0), nowBar = slotAt(mod(viewK, Math.max(1, cycleLen()))).bar; loopHold = rangeSpan()[0] > nowBar && cur > 0 ? cur - 1 : cur; } else loopHold = null;
    }
    const back = was && !now && loopBase && loopHold != null ? Object.assign({}, loopBase, { cg: loopHold + (loopBase.loopOff || 0), hold: null }) : null; // 풀기: 붙잡았던 바퀴에서 원래 판으로
    if (was && !now) { loopBase = null; loopHold = null; if (back && !playing) lastPlay = { gen: songGen, keep: back }; }
    if (now && !was) { loopFrom = 100; loopBpm = null; } // 새로 붙잡으면 제 빠르기에서 (게이지 맨 오른쪽)
    markTimeline();
    renderLineTools();
    if (restart && playing) { const at = viewK; stop(); play({ countIn: false, from: rangeSpan() ? song.barSlots(rangeSpan()[0])[0] : at, keep: back }); }
    syncLoopRow(); // 고른 범위는 알리지 않는다: 악보의 청록 칸과 패널의 [범위] 줄에 보인다 (12-24)
  }
  /* 구간 연습 줄 (12-23 밤, 사용자와 같이 정함: "2,3번 필요없어 / 1번 4번 만들면 되겠다!" · 좋아요로 재료에 무게 주기는 "본질이 흐려질것같네! 그건 기각!" ·
   *    문장 보기(붙잡은 문장을 지판에 미리 깔기)는 만들어 보고 "어우 문장보기 뭐야 ㅋㅋㅋ" → "일단빼자").
   *  빠르기 게이지 (사용자: "느리게부터는 파라미터를 줘야지 게이지바를 준다음에 0에두면 거의 뭐 40템포에 맞춰야하나? / 거기서부터 100%까지 가는데 퍼센테이지보다 바퀴마다 몇씩올릴껀지 선택할수있게 / 제 템포에 도달하면 냅두고"
   *    → 3판: "학습뿐만이 아니라 그냥 들어보고 싶었을수도있으니까 그냥 원래 템포를 기준으로 시작하되 게이지를 낮추면 낮아지는걸로, 그래서 굳이 느리게부터 버튼이 없어도 작동하면 될것같아"):
   *    구간을 붙잡으면 게이지는 맨 오른쪽 = 곡의 제 빠르기 (그냥 듣기). 낮추면 그 빠르기 (맨 왼쪽 40 BPM)에서 시작해 바퀴마다 S.loopStep BPM씩 (그대로 · +2 · +5 · +10), 제 빠르기에 닿으면 머문다. 켜고 끄는 단추는 없다.
   *    곡의 빠르기(S.bpm · 그루브)는 안 건드리고 재생 박 길이에만 곱한다. 게이지를 만지면 그 빠르기부터 다시, 멈췄다 [시작]하면 하던 데서. 게이지 자리는 저장하지 않는다 (붙잡을 때마다 제 빠르기) */
  const LOOP_MIN = 40;
  const LOOP_HINT = 'Shift로 마디를 골라요'; // 12-25: 위쪽 막대에 들어가게 짧게 (풀어 쓴 글은 풍선말에)
  const LOOP_TIP = 'Shift를 누른 채 악보의 마디를 고르면 그 구간만 되풀이해요. Esc로 풀어요';
  let loopFrom = 100; // 게이지 (0 = 40 BPM ~ 100 = 곡의 제 빠르기)
  const loopStart = () => (S.bpm <= LOOP_MIN || loopFrom >= 100 ? S.bpm : Math.round(LOOP_MIN + (loopFrom / 100) * (S.bpm - LOOP_MIN)));
  let loopBpm = null; // 지금 구간의 빠르기 (null이면 게이지의 빠르기부터)
  function slowK(win) { if (loopFrom >= 100 || !win || !win.range || offline) return 1; if (loopBpm == null) loopBpm = loopStart(); return Math.min(1, loopBpm / S.bpm); }
  function loopStep() { if (loopFrom >= 100 || loopBpm == null || loopBpm >= S.bpm) return; loopBpm = Math.min(S.bpm, loopBpm + S.loopStep); syncLoopRow(); }
  function syncLoopRow() {
    if (!TT._loopReady) return; // 앱이 다 붙은 뒤부터 (처음 곡을 여는 동안엔 아직)
    const sp = rangeSpan(), on = !!sp && repeatMode() === 'range', slow = on && loopFrom < 100 && loopStart() < S.bpm;
    $('loopRow').classList.toggle('off', !on);
    $('loopWhat').dataset.wide = LOOP_HINT; // 칸 폭은 늘 안내 글 폭 (CSS가 이 글을 안 보이게 깔아 폭을 잡는다): 붙잡는 순간 뒤의 게이지 · 단추가 옮겨 가지 않게 (12-24)
    $('loopWhat').title = LOOP_TIP;
    $('loopWhat').textContent = on ? `${barsText(sp)} 되풀이` : LOOP_HINT;
    if (document.activeElement !== $('loopFrom') || !on) $('loopFrom').value = String(on ? loopFrom : 100);
    $('loopFromOut').textContent = slow ? `${loopStart()} BPM${S.loopStep ? '부터' : ''}` : '제 빠르기';
    $('loopStep').querySelectorAll('[data-step]').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.step) === S.loopStep)); b.disabled = !slow; }); // 제 빠르기면 올릴 게 없으니 회색
    $('loopStep').parentElement.classList.toggle('idle', !slow);
    ['loopFrom', 'loopOff'].forEach((id) => { $(id).disabled = !on; });
    const cur = loopBpm == null ? loopStart() : Math.min(S.bpm, loopBpm);
    $('loopNow').textContent = !slow ? '' : cur >= S.bpm ? `지금 ${S.bpm} BPM (제 빠르기)` : S.loopStep ? `지금 ${cur} → ${S.bpm} BPM` : cur !== loopStart() ? `지금 ${cur} BPM` : '';
  }
  $('loopFrom').addEventListener('input', (e) => { loopFrom = clampNum(e.target.value, 0, 100, 100, true); loopBpm = null; syncLoopRow(); });
  $('loopStep').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (!b || b.disabled) return; if (e.detail) b.blur(); S.loopStep = Number(b.dataset.step); save(); syncLoopRow(); });
  $('loopOff').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setRange(null); });
  // 범위가 있으면 범위, 없으면 고른 칸의 마디
  function targetBars() {
    const sp = rangeSpan();
    if (sp) return sp;
    if (!song.barsTotal) return null;
    const b = song.posOf(Math.min(sel, song.length - 1)).bar;
    return [b, b];
  }
  const barsText = (sp) => (sp[0] === sp[1] ? `${sp[0] + 1}마디` : `${sp[0] + 1}~${sp[1] + 1}마디`);

  // ---------- 코드진행 편집 패널 그리기 ----------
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
    /* 커서 자리가 곧 하는 일 (12-23 밤, 사용자: "기준이 애매해서 자꾸 수정하려는데 새로 생성되고 새로 생성하려는데 수정되고 이런느낌이라서"):
     *  커서가 코드 칸 위 = 고치기 (근음 · 종류 · ♭♯ 모두 그 칸만) · 끝 자리('＋ 코드 붙이기') = 붙이기 (근음마다 새 마디, 커서는 계속 끝 자리 · 종류 · ♭♯ · 박 나누기 · 스케일은 방금 붙인 마지막 칸에). draft.js */
    const cur = song.slot; // 커서가 놓인 칸 (끝 자리면 null: 근음은 붙이기)
    const slot = song.editSlot; // 손보는 칸 (끝 자리면 방금 붙인 마지막 칸, 빈 곡이면 null)
    const rootPc = cur ? TH.pcOf(cur.root) : null; // 붙이는 중에는 눌린 근음이 없다 (누르면 새로 붙는다)
    $('cmRoots').querySelectorAll('.ed-root').forEach((b) => press(b, rootPc === Number(b.dataset.pc)));
    $('cmRoots').querySelectorAll('.ed-alter').forEach((b) => { b.disabled = !slot; });
    $('cmQuals').querySelectorAll('.ed-q').forEach((b) => press(b, !!slot && slot.quality === b.dataset.q));
    const pat = song.patternOf(song.editPos.bar);
    $('cmPattern').querySelectorAll('button').forEach((b, i) => { press(b, !!pat && PATTERNS[i].join() === pat.join()); b.disabled = !pat; });
    $('cmAuto').checked = song.autoQuality;
    const has = song.barsTotal > 0;
    const sp = targetBars();
    { // 지금 하는 일 한 줄: [고치기] 3마디 · Dm7 / [붙이기] 끝 · 근음을 누르면 새 마디 (종류 · ♭♯은 방금 붙인 G7에)
      const symOf = (i) => (i >= 0 && i < song.length ? song.view(i).chord.symbol : '');
      const mode = rangeSpan() ? 'range' : !has || atEnd() ? 'add' : 'edit';
      $('cmMode').textContent = mode === 'range' ? '범위' : mode === 'add' ? '붙이기' : '고치기';
      $('ltNow').dataset.mode = mode;
      $('cmWhere').textContent = mode === 'range' ? barsText(sp) : !has ? '빈 곡 · 근음을 누르면 코드가 붙어요'
        : mode === 'add' ? `끝 · 근음을 누르면 새 마디 · 종류 · ♭♯은 방금 붙인 ${symOf(song.length - 1)}에`
        : `${song.cur.bar + 1}마디${song.bars[song.cur.bar].length > 1 ? ` ${song.cur.slot + 1}번째 칸` : ''} · ${symOf(song.curIndex)}`;
    }
    $('cmWhere').classList.toggle('is-range', !!rangeSpan());
    ['cmDelSlot'].forEach((id) => { $(id).disabled = !slot; });
    ['cmDelBar', 'cmCopy', 'cmDown', 'cmUp'].forEach((id) => { $(id).disabled = !has; });
    ['cmPaste', 'cmPasteOver'].forEach((id) => { $(id).disabled = !song.clip; });
    if (song.clip) $('cmPaste').title = `복사한 ${song.clip.length}마디를 ${rangeSpan() ? '범위' : '고른 마디'} 뒤에 끼워넣기 (Ctrl+V)`;
    $('cmDelBar').textContent = rangeSpan() ? '범위 마디 지우기' : '마디 지우기';
    $('ltUndo').disabled = !song.canUndo;
    $('ltRedo').disabled = !song.canRedo;
    if (!$('cmTextBox').open || document.activeElement !== $('cmText')) $('cmText').value = song.toText();
    renderScaleChips(slot ? song.view(song.editIndex) : null);
  }
  /* 고른 칸의 스케일 단추 (12-17 밤). 늘 같은 자리: [기본] + 21개 (코드와 부딪히면 회색, 블루스 · 마이너 펜타를 도미넌트 위에 치면 흐림) */
  function renderScaleChips(v) {
    const chip = (cls, data, label, { on = false, off = false, title = '' } = {}) => `<button type="button" class="cm-chip${cls}" ${data} aria-pressed="${on}"${off ? ' disabled' : ''}${title ? ` title="${title}"` : ''}>${label}</button>`;
    const fitOf = (id) => (v ? SCL.fit(v.chord, id) : 'closed');
    $('cmScales').innerHTML = chip(' auto', 'data-scale=""', '기본', { on: !!v && !v.scale, off: !v, title: '앱이 정한 스케일 (키에 맞춰서)' })
      + SCL.SCALES.map((sc) => { const f = fitOf(sc.id); return chip(f === 'loose' ? ' loose' : '', `data-scale="${sc.id}"`, sc.name, { on: !!v && v.scale === sc.id, off: f === 'closed', title: f === 'loose' ? '칠 수는 있지만 코드의 3도가 없어요' : '' }); }).join('');
  }
  $('cmScales').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-scale]');
    if (!b || b.disabled) return;
    // 코드에도 그 스케일의 특징 텐션을 적는다 (12-17 밤, 사용자: "어차피 코드진행 편집이니까 자동텐션 말고 코드편집에서 넣는거지"). 기본이면 적힌 텐션을 뺀다
    const v = song.view(song.editIndex); // 손보는 칸 (끝 자리면 방금 붙인 칸)
    const id = b.dataset.scale || null;
    const ts = id ? SCL.colorTensions(v.chord, id) : [];
    songAct(() => song.setSlotScale(song.editIndex, id, ts), { listen: true });
  });

  // ---------- 코드진행 편집 패널 동작 ----------
  // 곡을 고치는 동작 하나: 바뀌었으면 다시 그리고, 고른 칸의 코드를 들려준다(멈춰 있을 때)
  function songAct(fn, { listen = false } = {}) {
    if (playing && isLine() && sel < song.length) song.selectIndex(sel); // 재생 중: 지금 연주되는 칸
    const r = fn();
    if (!r) return false;
    afterSongEdit();
    if (listen && !playing && song.length) previewChord(slotAt(atEnd() ? song.length - 1 : sel)); // 붙이는 중(끝 자리)이면 방금 붙인 칸을 들려준다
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
    if (songAct(() => song.deleteBars(sp[0], sp[1]))) setRange(null);
  });
  function copyBars() {
    const sp = targetBars();
    if (!sp) return;
    const n = song.copyBars(sp[0], sp[1]);
    renderLineTools();
    ltStatus(`${barsText(sp)}(${n}마디)를 복사했어요.`); // 복사는 화면만 봐서는 모른다 (한 줄에 들어가게 짧게: 붙이는 법은 [끼워넣기] · [덮어쓰기] 풍선말에)
  }
  function pasteBars(over) {
    if (!song.clip) return;
    const sp = rangeSpan();
    const curBar = atEnd() ? song.barsTotal : song.posOf(sel).bar;
    const at = over ? (sp ? sp[0] : curBar) : (sp ? sp[1] + 1 : Math.min(song.barsTotal, curBar + 1));
    const n = song.clip.length;
    if (songAct(() => (over ? song.pasteOver(at) : song.pasteInsert(at)))) setRange({ a: at, b: at + n - 1 }); // 붙인 마디가 범위로 잡혀 보인다
  }
  $('cmCopy').addEventListener('click', copyBars);
  $('cmPaste').addEventListener('click', () => pasteBars(false));
  $('cmPasteOver').addEventListener('click', () => pasteBars(true));
  function shiftBars(semis) {
    const sp = targetBars();
    if (sp) songAct(() => song.transposeBars(sp[0], sp[1], semis), { listen: !rangeSpan() });
  }
  $('cmDown').addEventListener('click', () => shiftBars(-1));
  $('cmUp').addEventListener('click', () => shiftBars(1));
  // 글로 입력: 곡 전체를 글로 고친다 (칸 순서대로 목표음은 그대로)
  function applyText() {
    const r = song.setText($('cmText').value);
    if (r.errors) { $('cmTextErr').textContent = r.errors.slice(0, 3).join(' '); return; }
    $('cmTextErr').textContent = '';
    if (!r.same) afterSongEdit({ structural: true });
  }
  $('cmTextApply').addEventListener('click', applyText);
  $('cmText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); applyText(); } });

  // 미리 듣기 음량: 설정 EQ 탭의 게이지를 따른다 (꺼 둔 코드 · 베이스는 소리 내지 않는다)
  const previewVols = () => ({ chordVol: S.chords ? S.chordVol : 0, bassVol: S.bass ? S.bassVol : 0 });

  $('ltUndo').addEventListener('click', () => songUndo(false));
  $('ltRedo').addEventListener('click', () => songUndo(true));
  function songUndo(redo) {
    if (!(redo ? song.redo() : song.undo())) return;
    afterSongEdit();
  }
  // 새 빈 곡 (코드진행 편집 · 곡 불러오기 창의 [새 빈 곡]). 코드는 편집 패널에서 붙이니 닫혀 있었으면 패널을 연다 (12-13)
  function newEmptySong() {
    if (playing || starting) stop();
    if (!isLine()) setMode('line');
    if (!song.reset('')) return;
    song.saved = false;
    setRange(null, { restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true }); // 알리지 않는다: 악보가 비고, 패널의 [붙이기] 줄이 '빈 곡 · 근음을 누르면 코드가 붙어요'로 바뀐다
  }
  $('ltNew').addEventListener('click', () => newEmptySong());
  // 내 곡 저장 (코드진행 편집 맨 위 줄의 [저장], Ctrl+S): 이미 저장한 곡이면 같은 이름에 덮어쓰고, 처음이면 이름을 묻는다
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
    syncSongNav(); // 둘째 곡을 저장하면 ⏮ ⏭ 가 켜지게 (12-24)
    notice(`‘${name}’ ${r.overwritten ? '저장했어요(덮어씀)' : '저장했어요'} · ${grooveText()}`, 3500);
  }
  $('saveBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); saveSong({ ask: e.shiftKey }); });
  // 불러오기: 지금 곡과 바꾼다. 되돌리기로 방금 곡으로 돌아가 비교할 수 있다
  //  saved: 내 곡에 있는 곡인가 (링크로 받은 곡은 아니다: [저장]하면 이름을 묻는다)
  function loadSongEntry(e, { saved = true } = {}) {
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
    setRange(null, { restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true });
    return true; // 불러온 것은 알리지 않는다: 곡 제목 · 악보가 바뀐다 (12-24)
  }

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
    if (touch && navigator.share) { // 폰: 공유 창 (카톡 나와의 채팅 등). 제목은 지금 앱 이름 '지파너'로 (예전 '기타 목표음 트레이너')
      try { await navigator.share({ title: `${name} · 지파너`, url }); ltStatus(`‘${name}’ 링크를 보냈어요. ${sent}`); return; }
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
    if (!loadSongEntry({ name: String(d.name || ''), data: d }, { saved: false })) return;
    const msg = `링크로 받은 ‘${songName()}’을(를) 열었어요. 코드진행 편집의 [저장]을 누르면 이 기기의 내 곡에 남아요. 되돌리기로 앞 곡으로 돌아갈 수 있어요.`; // [저장]은 위쪽 막대가 아니라 편집 패널 맨 위 줄에 있다 (바로 위에서 패널을 열어 둔다)
    notice(msg, 0);
  }
  window.addEventListener('hashchange', openSongLink);
  function syncBpmOut() { $('bpmOut').textContent = `${S.bpm} BPM`; $('bpm').style.setProperty('--p', `${((S.bpm - 40) / 200) * 100}%`); } // --p: 게이지의 찬 만큼 (금색). 12-17 밤에 덜어 내며 이 줄이 빠져 금색이 핸들을 안 따라왔다 (사용자 12-19: "메트로놈 게이지가 핸들따라서 안오네")
  function syncTop() {
    $('bpm').value = String(S.bpm);
    syncBpmOut();
    syncSubBtn();
    $('bpm').setAttribute('aria-valuetext', `${S.bpm} BPM`);
    syncLoopRow(); // 구간 연습 줄의 'NN BPM부터' · '지금 → 제 빠르기'는 곡의 빠르기를 따라간다
    { /* 리듬 (12-09 밤, 사용자: "메트로놈 드럼 전환은 드럼머신 버튼에서 하자. 메트로놈 드럼으로 흡수!"): 게이지는 하나 (지금은 설정 EQ 탭의 한 줄).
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
    document.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.key])));
    document.querySelectorAll('.mix-vol').forEach((r) => {
      const k = r.dataset.vol, mix = r.closest('.mix'), out = mix.querySelector('.mix-out');
      if (document.activeElement !== r) r.value = String(S[k]);
      r.setAttribute('aria-valuetext', `${Math.round(S[k] * 100)}%`);
      if (out) out.textContent = `${Math.round(S[k] * 100)}%`; // EQ 탭의 % (12-21 밤)
      mix.classList.toggle('is-off', !S[mix.querySelector('.tog').dataset.key]);
    });
    $('bassStyleTop').value = S.bassStyle;
    syncSongDrums();
    if ($('prevSong')) syncSongNav(); // 이전 곡 · 다음 곡 · 셔플 (12-21 밤)
    if (TT._styleReady) syncStyle(); // 스타일 칩: 곡이 바뀌면 짐작도 (12-23)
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
    const k = r.closest('.mix').querySelector('.tog').dataset.key;
    S[vk] = clampNum(r.value, 0, 1, S[vk]);
    const on = S[vk] > 0;
    if (on !== S[k]) {
      S[k] = on;
      if (k === 'drums' && on && S.click) S.click = false; // 드럼을 켜면 메트로놈은 끈다 (EQ 탭의 그 줄이 드럼으로 바뀌어 보여서 알리지 않는다)
      if (k === 'guideOn') { if (!on) board.jam(null); syncGuide(); } else grooveTouched(); // 솔로 = 잼 파트너 (12-21 밤)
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
  // 그루브를 지금 설정으로 (재생 중이면 템포는 다음 코드부터, 드럼은 다음 박부터)
  function applyGroove(g) {
    if (!g || typeof g !== 'object') return false;
    GROOVE_KEYS.forEach((k) => { if (k in g && typeof g[k] === typeof DEFAULTS[k]) S[k] = g[k]; });
    if (!('drumFeel' in g) || !['', 'straight', 'swing'].includes(S.drumFeel)) S.drumFeel = '';
    if (!('jamStyle' in g) || !['', 'jazz', 'modern', 'pop'].includes(S.jamStyle)) S.jamStyle = ''; // 예전 곡은 곡을 보고 짐작 (앞 곡의 스타일이 따라오지 않게) // 예전 곡은 패턴 본래 느낌 (앞 곡의 스트레이트 · 스윙이 따라오지 않게)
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
    const vk = { chords: 'chordVol', bass: 'bassVol', click: 'clickVol', drums: 'drumVolume', guideOn: 'soloVol' }[k];
    if (vk && S[k] && S[vk] === 0) S[vk] = DEFAULTS[vk]; // 0까지 내려서 끈 파트를 다시 켜면 기본 음량으로
    if (k === 'guideOn') { if (!S.guideOn) board.jam(null); syncGuide(); } // 솔로 = 잼 파트너 (12-21 밤)
    if (k === 'drums' && S.drums && S.click) S.click = false; // 드럼을 켜면 메트로놈은 끈다 (겹치지 않게. 게이지가 드럼으로 바뀌어 보여서 알리지 않는다)
    save();
    syncTop();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
  });
  /* 지판 줄 (12-16 밤): 지판에 보일 음 · 손 자리 · 타겟음. UI가 없다가 갑자기 나타나지 않게 늘 자리를 잡아 둔다 */
  function syncDials() {
    renderBrief();
    $('jdHold').querySelectorAll('[data-hand]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hand === handNow())));
    holdBand();
  }
  /* 손 자리 (12-12, 사용자: "파트너의 손자리가 대충어디가있는지 보여주는거 고정할수가 있으려나? 지금은 자유모드, 고정모드하면 내가 드래그해서 자리를 옮길 수있어"):
   *  [자유 · 기준 · 느슨 · 꽉] (사용자가 낸 다섯 단계에서 1 · 2번을 합쳤다: 네 프렛만으로는 줄 사이마다 반음이 비어서). 박스는 네 프렛 네모 (대각선 아님).
   *  자유가 아니면 지판의 손 자리 띠가 늘 박스 자리에 있고 (치는 중이 아니면 흐리게), 띠를 좌우로 끌면 한 프렛씩 옮겨진다. 잼 파트너의 고리도 그 안 자리에 (12-20, guidePlace: 소리는 그대로, 그림만) */
  // 잼 파트너를 꺼도 (12-15 밤, 사용자: "잼파트너 아닐때도 손 자리 활성화해줘 잼 파트너 꺼놓고 혼자 할떄도 내 박스위치 보면서 하려고!"): 지판의 박스 띠 · 폼 테두리 · 끌어 옮기기가 그대로
  const holdOn = () => S.jamHold !== 'free' && S.jamHold !== 'classic'; // 코드진행 편집을 열어도 (12-17 밤, 사용자: "코드진행 편집모드에서도 손자리 보이게해주고") · 클래식은 박스 · 폼이 아니다 (손이 문장을 따라간다)
  /* 클래식 (12-23 집, 사용자: "막 우리 스케일치는 블럭??이라던지 코드는 꼭 어떤손가락으로 어떻게 잡아야한다던지 이런 법칙을 강요해놓은것들이 있잖아 그것들로 틀을 잡고 우리는 어디까지 풀어줄수있는지 보고싶은것도 있었어" → "비교해볼래!"):
   *  잼 파트너 고리를 클래식 운지 법칙(fingering.js classicPath)대로 짚고, 박스 띠가 그 손(포지션)을 따라 움직인다. 소리는 그대로, 그림만. 지판 점은 [자유]처럼 다 그린다 */
  const holdClassic = () => S.jamHold === 'classic';
  let classicLo = null; // 클래식: 지금 손(검지) 프렛 — 띠가 따라간다
  const holdBox = () => S.jamHoldShape === 'box'; // 네 프렛 박스 (아니면 1번 폼)
  const holdZone = () => ({ lo: S.jamHoldLo, hi: S.jamHoldLo + 3 });
  // 1번 폼 (12-12 밤): 곡의 키를 따라 정해지는 칸들 (jam.js formOf: cells 음높이 → 자리 · wide ♭까지의 음높이 · rows 테두리)
  const holdForm = () => (holdBox() || !song ? null : FM.formOf({ mode: S.jamHold, shape: S.jamHoldShape }, song.key));
  // 박스(네 프렛) · 1번 폼 안에서 나는 음높이들 · 그 음의 안 자리 (박스 안에 같은 음높이는 한 자리뿐: 이웃 줄은 4도라 네 프렛 안에서 겹치지 않는다. 1번 폼도 ♭까지 음마다 한 자리)
  const holdMidi = () => { const f = holdForm(); if (f) return f.wide; const m = new Set(); for (let s = 1; s <= 6; s++) for (let fr = S.jamHoldLo; fr <= S.jamHoldLo + 3; fr++) m.add(FB.midiAt(s, fr)); return m; };
  const holdInside = (p) => { const f = holdForm(); if (!f) return p.fret >= S.jamHoldLo && p.fret <= S.jamHoldLo + 3; const c = f.cells.get(FB.midiAt(p.string, p.fret)); return !!c && c.string === p.string && c.fret === p.fret; };
  let holdShown = null; // 지판 점을 박스 · 폼에 맞춰 마지막으로 그린 상태 (바뀌면 다시 그린다)
  function holdBand() {
    board.hand(holdOn() && holdBox() ? holdZone() : holdClassic() ? { lo: classicLo || S.jamHoldLo, hi: (classicLo || S.jamHoldLo) + 3 } : null, 'on'); // 폼이면 띠 대신 폼 테두리 (renderBoard) · 클래식이면 손을 따라가는 띠
    const sig = holdOn() ? `${S.jamHold}|${S.jamHoldShape}|${S.jamHoldLo}|${song ? song.key.pc + song.key.mode : ''}` : null;
    if (sig !== holdShown) { holdShown = sig; if (song && song.length) renderBoard(viewK); } // 빈 곡이면 그리지 않는다 (12-21: 처음 여는 기기에서 빈 곡으로 열리면 여기서 멈춰 앱 뒷부분이 안 붙었다) // 박스 밖의 같은 음 자리를 빼고 · 폼 테두리를 그리기 (옮기거나 바꾸거나 켜고 끌 때)
  }
  // 손 자리 네 가지 (12-13): 자유 · 박스(= 기준 + 박스) · 6줄 폼 · 5줄 폼(= 느슨 + 폼). 속 값(jamHold · jamHoldShape)은 그대로 쓴다
  const HAND_SET = { free: ['free', null], box: ['guide', 'box'], '1-1': ['loose', '1-1'], '1-2': ['loose', '1-2'], classic: ['classic', null] };
  function handNow() { return S.jamHold === 'free' ? 'free' : S.jamHold === 'classic' ? 'classic' : S.jamHoldShape === 'box' ? 'box' : S.jamHoldShape; }
  $('jdHold').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hand]');
    if (!b || b.dataset.hand === handNow()) return;
    if (e.detail) b.blur();
    const [hold, shape] = HAND_SET[b.dataset.hand];
    S.jamHold = hold;
    if (shape) S.jamHoldShape = shape;
    save();
    syncDials();
  });
  let holdDrag = null; // 띠를 끄는 중 { grab: 띠 안에서 잡은 자리(0~3), moved }
  const holdHit = (e) => { if (!holdOn() || !holdBox()) return null; const f = board.fretAt(e.clientX, e.clientY); return f != null && f >= S.jamHoldLo && f <= S.jamHoldLo + 3 ? f : null; };
  $('board').addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const f = holdHit(e);
    if (f == null) return;
    holdDrag = { grab: f - S.jamHoldLo, moved: false };
    try { $('board').setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 끌 수는 있다 */ }
    $('board').classList.add('hold-dragging');
    e.preventDefault();
  });
  $('board').addEventListener('pointermove', (e) => {
    if (!holdDrag) { $('board').classList.toggle('hold-grab', holdHit(e) != null); return; }
    const f = board.fretAt(e.clientX, e.clientY, true);
    if (f == null) return;
    const lo = Math.max(1, Math.min(FB.MAX_FRET - 3, f - holdDrag.grab));
    if (lo === S.jamHoldLo) return;
    S.jamHoldLo = lo;
    holdDrag.moved = true;
    holdBand();
  });
  const holdDragEnd = () => { if (!holdDrag) return; const moved = holdDrag.moved; holdDrag = null; $('board').classList.remove('hold-dragging'); if (moved) save(); return moved; };
  /* 새로 생긴 단추 표시 (12-19): data-new="이름"이 붙은 것은 아직 안 눌러 봤으면 분홍 테두리. 그 안을 한 번 누르면 알아본 것으로 쳐서 원래 색 (기기마다 · 자동 저장 DB로 두 컴퓨터가 같이) */
  /* 지금 새것 (12-19, 사용자: "새로 만들면 이제 걔만 핑크고 전에꺼는 원래색으로 돌려놔줘야지"): 이 목록에 든 것만 분홍. 새 기능을 만들 때마다 목록을 그것으로 바꾼다 (그 전 것은 원래 색) */
  const NEW_NOW = ['beat-auto']; // 12-25 낮 박자 [자동] (그 전 것 — [주문서] · 컴핑 [폼 보이기] — 는 원래 색으로) // // 12-24 밤 악보 위 [악보 숨기기] · [지판 숨기기] (그 전 것 — [이 곡 지우기] · [더블타임] · 컴핑 파트너 — 는 원래 색으로)
  function markNew() { document.querySelectorAll('[data-new]').forEach((el) => el.classList.toggle('is-new', NEW_NOW.includes(el.dataset.new) && !S.seenNew.includes(el.dataset.new))); }
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-new]');
    if (!el || S.seenNew.includes(el.dataset.new)) return;
    S.seenNew.push(el.dataset.new);
    save();
    markNew();
  }, true);
  markNew();
  /* 판 구성표 (12-21, 사용자: "곡 구성이 괜찮은지 나왔으면좋겠어"): 이번 판(재생을 시작할 때 통째로 지은 것)을 네 마디마다 — 구간(세기) · 앞 아이디어를 받는 자리 · 끝맺음 */
  const PAN_ROLE = { breath: '숨 고르기', calm: '잔잔', mid: '조금', build: '쌓기', peak: '꼭대기', down: '내려놓기' };
  const PAN_STORY = { arch: '산', build: '쌓아 올리기', hot: '처음부터 뜨겁게', waves: '파도', rebuild: '숨 고르고 다시', calm: '잔잔하게', terrace: '계단', plateau: '꼭대기에서 버티기', hill: '일찍 오르고 풀기' };
  const PAN_OP = { rhythm: '리듬 그대로', contour: '윤곽 그대로', head: '앞만', bend: '휜 모양', transpose: '옮기기', fit: '같은 도수', repeat: '그대로' };
  function renderPanTable() {
    const out = $('panTable');
    const P = panShown;
    if (!P) { out.innerHTML = '<p class="hint">곡 전체로 재생하면, 시작할 때 짠 판을 여기서 보여 줘요. (잼 파트너를 꺼도 판은 있어요. 켜면 줄마다 음 수 · 받는 아이디어까지)</p>'; $('pnCount').textContent = ''; return; }
    const total = P.cycles * P.bars;
    const roles = [], story = [], bars = []; let any = false; // 구간 · 줄거리는 판의 것, 음은 잼 파트너가 지은 바퀴에서 (꺼져 있으면 없음)
    for (let c = 0; c < P.cycles; c++) { const p = P.plans[c] || guideCache.cycles[(P.c0 || 0) + c] || null; for (let b = 0; b < P.bars; b++) { const i = c * P.bars + b; roles.push(P.flow ? P.flow.role[i] : p && p.flow ? p.flow.role[b] : null); story.push(P.flow ? P.flow.story[i] : p && p.flow ? p.flow.story[b] : null); bars.push(p && jamOn() ? p.bars[b] || [] : null); if (p && jamOn()) any = true; } }
    const sec = Math.round((total * 4 * 60) / Math.max(30, P.bpm));
    $('pnCount').textContent = `${P.no ? `${P.no + 1}번째 판 · ` : ''}${esc(P.name || '')} · ${P.cycles > 1 ? `곡 한 바퀴 × ${P.cycles} = ` : ''}${total}마디 · 약 ${sec}초 · 줄거리 ${story.filter((x, i) => x && x !== story[i - 1]).map((x) => `‘${PAN_STORY[x] || x}’`).join(' → ')}${P.box != null ? ` · 박스 ${P.box} ~ ${P.box + 3}프렛` : ''}`;
    const rows = [];
    for (let g = 0; g * 4 < total; g++) {
      const got = bars.slice(g * 4, g * 4 + 4), ns = got.filter(Boolean).flat(), none = !got.some(Boolean);
      const role = PAN_ROLE[roles[g * 4]] || '';
      const mo = ns.filter((q) => q.motif);
      const kinds = [...new Set(mo.map((q) => `${q.motifTyp === 'far' ? '더 앞' : '바로 앞'} · ${PAN_OP[q.motif] || q.motif}`))];
      const longN = ns.filter((q) => q.dur >= 1.5).length;
      rows.push(`<tr><td>${g * 4 + 1} ~ ${Math.min(total, g * 4 + 4)}마디</td><td>${esc(role)}</td><td>${none ? '' : `${ns.length}음`}</td><td>${none ? '' : kinds.length ? esc(kinds.join(' / ')) : '새 말'}</td><td>${longN ? `긴 음 ${longN}` : ''}</td></tr>`);
    }
    rows.push(S.panAfter === 'same' ? `<tr><td>${total + 1}마디 첫 박</td><td>같은 판</td><td></td><td>멈추지 않고 이 판을 처음부터 똑같이 다시 (같은 판 반복)</td><td></td></tr>` : S.panAfter === 'stay' ? `<tr><td>${total + 1}마디 첫 박</td><td>다음 판</td><td></td><td>멈추지 않고 같은 곡에서 다음 연주자가 새 판으로 이어받아요 (새 판 반복)</td><td></td></tr>` : `<tr><td>${total + 1}마디 첫 박</td><td>끝</td><td></td><td>밴드가 마지막 코드 · 잼 파트너는 그 코드의 1도(가끔 5 · 3도)로 맺어요 → 다음 곡</td><td></td></tr>`);
    out.innerHTML = `<table class="pt-grid pan-tbl"><thead><tr><th>자리</th><th>구간</th><th>음</th><th>앞 아이디어 받기</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }
  /* 주문서 (12-25): 열면 음악이 멈춘다 (사용자: "주문서를 열면(모달이열리는쪽) 음악이 멈추고 곡이 처음부터 다시 시작되는거야"). [이대로 짜기](#pkReroll)가 판을 새로 짜서 곡 처음부터.
   *  ×로 그냥 닫으면 멈춘 채 — [시작]은 치던 판을 이어서 (실수로 열었을 때 판을 잃지 않게) */
  $('panLen').addEventListener('click', (e) => { const b = e.target.closest('button[data-len]'); if (!b || b.disabled) return; if (e.detail) b.blur(); S.panLen = Number(b.dataset.len); save(); syncPanAfter(); renderTimeline(); }); // 판 길이 (12-22): 다음 판부터 (치는 판은 그대로)
  $('panAfter').addEventListener('click', (e) => { const b = e.target.closest('button[data-after]'); if (!b || b.disabled) return; if (e.detail) b.blur(); S.panAfter = b.dataset.after; save(); syncPanAfter(); if (PK && PK.isOpen) renderPanTable(); }); // [다음 곡 | 새 판 | 같은 판] (12-21, 같은 판은 12-21 밤): 치는 중에 바꾸면 이번 판 끝에서부터
  /* [텐션]은 [사이 음]에 합침 (12-20 오후, 사용자: "사이음이 일단 직관적이니까 좋다. 합쳐주고"): [사이 음]이 텐션 층도 켠다 (따로 켜는 [텐션]은 12-21 밤 휴지통과 같이 지움) */
  /* 스타일 칩 [재즈 | 모던 | 팝] (12-23, docs/guide.md '스타일 나누기'): 빌려 오는 재료만 갈아 끼운다. 안 골랐으면 곡을 보고 짐작한 쪽이 눌려 보인다 (흐린 테두리).
   *  고르면 곡에 저장 (그루브). 치는 중에 바꿔도 지금 판은 그대로 — 새 판([다시 짜기] · [새 판]의 다음 판 · 곡 바꾸기)부터. [코드톤]을 켰을 때만 */
  const STYLE_NAME = { jazz: '재즈', modern: '모던', pop: '팝' };
  /* 지금 주문 (12-25 낮, 사용자: "두줄 여러줄 있는 맨 왼쪽에 작게 브리핑좀 해줘 / 어떤어떤게 켜진 주문서로 나온곡인지 알고싶어서 / 주저리주저리 말고 뭐 켜져있는지만 보이면 좋을듯"):
   *  악보 위 줄 맨 왼쪽에 주문서에서 켜 둔 것만 작은 칩으로 — 판(스타일 · 길이) · 솔로(색 · 더블타임) · 컴핑(모양 · 켠 손잡이 · 박자). 파트가 꺼져 있으면 그 묶음은 흐리게 */
  /* 지금 주문의 불 (같은 날, 사용자: "불이 들어오게 하면 코스트가 큰가? / 모달쓸때 불이들어왔다가 뭐 텐션들어갈때 켜졌다가 / 뭐 상시켜져있는건 딱히 안해도되는데"):
   *  가끔만 쓰이는 주문은 실제로 쓰이는 순간에 칩에 불이 들어온다 — 블루노트 · 모달 인터체인지 · 얼터드(그 음을 칠 때 · 모달 인터체인지는 컴핑이 바꾼 코드를 칠 때도) · 더블타임(잘게 치는 음 · 다 같이 가는 마디) · 자동 텐션(텐션을 얹은 폼을 칠 때).
   *  늘 켜져 있는 것(모양 · 베이스 · 탑 라인 · 박자)은 불이 없다. 소리가 나는 시각에 맞춰 켜고 그 음 길이만큼 (적어도 0.22초) */
  const briefTimers = new Map();
  function briefFlash(key, at, durSec) {
    if (offline || !backing || !backing.ctx) return;
    setTimeout(() => {
      if (!playing) return;
      const el = $('orderBrief') && $('orderBrief').querySelector(`[data-k="${key}"]`); if (!el) return;
      el.classList.add('ob-lit'); clearTimeout(briefTimers.get(key));
      briefTimers.set(key, setTimeout(() => el.classList.remove('ob-lit'), Math.max(220, durSec * 1000)));
    }, Math.max(0, (at - backing.ctx.currentTime) * 1000));
  }
  function renderBrief() {
    const el = $('orderBrief'); if (!el) return;
    try {
      const chip = (t) => { const k = { 블루노트: 'blue', '모달 인터체인지': 'mi', 얼터드: 'alt', 더블타임: 'dt', '자동 텐션': 'ten' }[t]; return `<span class="ob-c"${k ? ` data-k="${k}"` : ''}>${esc(t)}</span>`; }, grp = (name, items, off) => `<span class="ob-g${off ? ' ob-off' : ''}"><b>${name}</b>${items.length ? items.map(chip).join('') : '<span class="ob-none">–</span>'}</span>`;
      const lenBtn = $('panLen').querySelector('[aria-pressed="true"]'), small = S.compShape === 'small';
      const pan = [S.jamStyle ? STYLE_NAME[S.jamStyle] : '자동', lenBtn ? lenBtn.textContent.trim() : ''].filter(Boolean);
      const solo = [S.guideVar && '블루노트', S.guideMi && '모달 인터체인지', S.guideAlt && '얼터드', S.guideDt && '더블타임'].filter(Boolean);
      const comp = [{ auto: '자동', barre: '바레', shell: '쉘', small: '작게' }[S.compShape] || '자동', !small && S.compOpen && '오픈코드', !small && S.compBass && '베이스', !small && S.compBass && S.compBassLine && '베이스 라인', S.compTop && '탑 라인', compTenOn() && '자동 텐션', S.compBeat === 'auto' ? '박자 자동' : BEAT_NAME[S.compBeat]].filter(Boolean);
      el.innerHTML = grp('판', pan) + grp('솔로', solo, !S.guideOn || !S.guideCt) + grp('컴핑', comp, !S.compPartner);
    } catch (e) { /* 처음 그릴 때는 아직 안 만들어진 것이 있다 — 다음 동기화 때 그린다 */ }
  }
  function syncStyle() {
    renderBrief();
    const guess = song && song.length && TT.guide.styleGuess ? TT.guide.styleGuess(guideBars(), { pc: song.key.pc, mode: song.key.mode }) : 'jazz';
    $('jamStyle').querySelectorAll('[data-style]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === S.jamStyle)));
    $('pkAutoIs').textContent = STYLE_NAME[guess]; // 자동이면 이 곡은 무엇으로
    const empty = !song || isEmpty();
    const other = PK && PK.isOpen && orderSel && `song:${orderSel.id}` !== pickSelNow() ? orderSel : null; // 목록에서 지금 곡이 아닌 곡을 골라 두었다: [이대로 짜기]가 그 곡을 불러와서 짠다
    $('pkNowName').textContent = other ? other.name : empty ? '빈 곡' : songName();
    $('pkNowMeta').textContent = other ? '불러와서 짜요' : empty ? '' : `${barsPerCycle()}마디 · ${S.bpm} BPM`;
    if (other) $('pkAutoIs').textContent = ''; // 자동이 무엇이 될지는 불러와야 안다
    $('pkReroll').disabled = empty && !other;
    const off = !S.guideOn || !S.guideCt, held = playing && guideCache.style != null && guideCache.style !== S.jamStyle;
    $('pkNowHint').textContent = held ? '바꾼 주문은 [이대로 짜기]를 누르거나 다음 판부터 반영돼요.' : '';
    $('odSoloState').textContent = !S.guideOn ? '꺼져 있어요 — 지판 아래 [잼 파트너]' : !S.guideCt ? '[코드톤]을 켜야 스타일 · 색이 쓰여요' : ''; // 주문은 꺼져 있어도 미리 해 둘 수 있다 (12-25: 주문서의 단추는 파트를 껐다고 회색이 되지 않는다)
    $('jamStyle').querySelectorAll('[data-style]').forEach((b) => { b.disabled = false; }); // 못 쓰는 동안은 회색 (12-24): 전에는 글만 나오고 칩은 밝아서, 같은 띠의 판 길이 칩(회색)과 달랐다. 색 단추([블루노트] …)와 같은 조건
    // 잼 파트너 줄의 스타일 단추(12-23 밤 #guideStyle)는 12-25에 없앰: 스타일은 주문서 안에서 고른다
    syncDt();
  }
  /* [더블타임] (12-24, 사용자가 고른 안: "단추로 켜고 끄기" · 기획 docs/guide.md '느린 곡은 실제의 절반만 친다 — 더블타임'):
   *  느린 곡(빠르기 띠 DT_BAND 아래 = ♩112까지)에서 잼 파트너가 곡의 마디 하나를 두 마디로 펴서 두 배 빠르기로 짓고 반으로 접는다 (guide.js planCycle의 dt).
   *  [코드톤] · [접근음]은 박마다 타겟음 하나 그대로, [연주]를 켜면 그 사이가 16분으로. 뼈대가 달라지는 일이라 판마다 정하고(guideCache.dt, 빠르기 띠처럼 판 안에서는 그대로)
   *  단추를 누르면 같은 씨앗으로 줄을 새로 짓는다 (guideSig). 못 쓸 때([코드톤]이 꺼짐 · 빠른 곡)는 회색, 설정은 그대로 남는다 */
  /* 문턱은 단추에서 없앰 (12-25, 사용자: "그냥 더블타임의 문턱을 없애주고 어차피 그 이상으로는 안나오니까 냅둬 굳이 껏다켰다 안하게"): 단추는 빠르기와 상관없이 늘 눌러지고 켜 둔 채로 둔다.
   *  안에서는 16분이 실제로 나오는 데까지만 쓴다 — 빠르기 띠(round(♩ ÷ 15)) 8까지 = ♩127까지. 그 위는 엔진이 두 배 빠르기(♩270부터)에서 8분 칸에만 음을 놓아서 켜도 16분이 1%뿐이고
   *  셋잇단 · 빠른 줄만 빠져 줄이 밋밋해지니(잰 것: ♩140 마디당 5.7 → 5.9음) 켜 둬도 평소 줄 그대로 친다. 12-24에는 띠 7(♩112)까지였다 */
  const DT_BAND = 9;
  function dtWant(band) { return !!S.guideDt && band < DT_BAND; }
  function syncDt() {
    const b = $('guideDt');
    const band = playing && guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15); // 치는 중이면 지금 판의 띠 (판 안에서는 빠르기를 바꿔도 그대로)
    b.setAttribute('aria-pressed', String(!!S.guideDt));
    b.disabled = false; // 늘 눌러진다 (12-25: 빠른 곡이라고 회색이 되지 않는다 — 켜 둔 채로 두는 단추)
  }
  $('guideDt').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.guideDt = !S.guideDt; save(); syncGuide(); });
  $('jamStyle').addEventListener('click', (e) => {
    const b = e.target.closest('[data-style]');
    if (!b || b.disabled || b.dataset.style === S.jamStyle) return;
    if (e.detail) b.blur();
    S.jamStyle = b.dataset.style; styleTouched = true;
    save(); syncStyle(); grooveTouched();
  });
  TT._styleReady = true;
  /* 단계 (12-23 밤): [코드톤] › [접근음] › [연주]는 계단 — 위 단계를 켜면 아래 단계도 켜지고, 아래 단계를 끄면 위 단계도 꺼진다.
   *  (12-19에 "층마다 따로 켜고 끄기 (사다리 아님)"로 정했던 것을 사용자가 뒤집음: "뒤집는거 맞아. 단계쪽이 좋다고 동의한다!!!") 색은 지금처럼 따로, [코드톤]을 켰을 때만 */
  const syncGuide = () => { syncStyle(); $('guideBtn').setAttribute('aria-pressed', String(!!S.guideOn)); { const st = $('soloTog'); if (st) { st.setAttribute('aria-pressed', String(!!S.guideOn)); st.closest('.mix').classList.toggle('is-off', !S.guideOn); } } [['guideCt', 'guideCt'], ['guidePass', 'guidePass'], ['guideOrn', 'guideOrn'], ['guideVar', 'guideVar'], ['guideMi', 'guideMi'], ['guideAlt', 'guideAlt']].forEach(([id, k]) => { $(id).setAttribute('aria-pressed', String(!!S[k])); $(id).disabled = !S.guideOn; }); $('guideVar').disabled = $('guideMi').disabled = $('guideAlt').disabled = false; syncPanAfter(); }; // 12-25: 색은 주문서 안 — 잼 파트너 · [코드톤]을 껐어도 미리 정해 둘 수 있다 (들리는 건 [코드톤]을 켰을 때) // 색은 코드톤 줄에 얹는 것이라 [코드톤]을 켰을 때만 (단계 단추는 위 단계를 누르면 아래도 켜지니 늘 누를 수 있다)
  $('guideBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.guideOn = !S.guideOn; if (!S.guideOn) board.jam(null); save(); syncGuide(); compBar = null; syncComp(); if (song && !isEmpty()) renderBoard(viewK); }); // 컴핑의 [자동 텐션]은 잼 파트너를 켜면 쉰다
  const setStep = (n) => { S.guideCt = n >= 1; S.guideOrn = n >= 2; S.guidePass = n >= 3; save(); syncGuide(); }; // 0 가이드톤만 · 1 코드톤 · 2 접근음 · 3 연주
  $('guideCt').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setStep(S.guideCt ? 0 : 1); }); // 1단계: 타겟음 (끄면 다 꺼짐)
  $('guideOrn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setStep(S.guideOrn ? 1 : 2); }); // 2단계: 접근음 (끄면 [연주]도)
  $('guidePass').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setStep(S.guidePass ? 2 : 3); }); // 3단계: 연주 (켜면 셋 다)
  $('guideVar').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.guideVar = !S.guideVar; save(); syncGuide(); }); // 블루노트 (12-20 오후): 키 하나인 곡에 b3 · b5
  $('guideMi').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.guideMi = !S.guideMi; save(); syncGuide(); }); // 모달 인터체인지 (12-20 오후): 키 하나인 곡에 b6 · b7
  $('guideAlt').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.guideAlt = !S.guideAlt; save(); syncGuide(); }); // 얼터드 (12-20 오후): V7 → I에서 연주자가 친 얼터드
  syncGuide();
  $('board').addEventListener('pointerup', () => { holdDragEnd(); }); // 손 자리 박스 끌기 끝 (지판 누르기로 찍던 도수의 길은 12-21 밤 지움)
  $('board').addEventListener('pointercancel', holdDragEnd);
  $('board').addEventListener('pointerleave', () => { if (!holdDrag) $('board').classList.remove('hold-grab'); });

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
    showDialog($('settingsDlg')); // 초점은 창 자체에 (자판으로 열었어도: 전에는 ×에 둬서 Space 한 번에 도로 닫혔다)
  }
  $('settingsBtn').addEventListener('click', openSettings);
  // ---------- 폰 · 낮은 화면: 템포 줄 접기 (CSS가 좁은 화면에서만 단추를 보이고 줄을 숨긴다) ----------
  function syncSubBtn() {
    $('subBpm').textContent = `${S.bpm} BPM`;
    const open = document.body.classList.contains('sub-open');
    $('subBtn').setAttribute('aria-expanded', String(open));
    $('subBtn').lastChild.textContent = open ? ' ▴' : ' ▾';
  }
  $('subBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); document.body.classList.toggle('sub-open'); syncSubBtn(); });
  // 펼친 템포 줄은 제목 · 키 상자 위에 겹쳐 뜬다 (css, 아래를 밀지 않게) → 키 상자의 열두 키처럼 밖을 누르면 접는다. 잡는 단계(true)에서 듣는다: 키 상자처럼 누름을 위로 안 올리는 단추를 눌러도 접히게
  document.addEventListener('click', (e) => { if (document.body.classList.contains('sub-open') && !(e.target.closest && e.target.closest('#tbSub, #subBtn'))) { document.body.classList.remove('sub-open'); syncSubBtn(); } }, true);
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
    $('bkNow').textContent = '이 브라우저: ' + Object.keys(c).filter((k) => k !== '내 진행' || c[k]).map((k) => `${k} ${c[k]}`).join(' · ');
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
    if (boardChanged()) boardRestore(); // 지판 설정을 저장하지 않고 닫았다
    boardSnap = null;
    if (settingsByKeyboard) $('settingsBtn').focus({ preventScroll: true });
  });
  $('setBoardForm').addEventListener('input', onSetting); // 지판 설정 탭의 체크 · 고르기 칸 (다음 코드 미리 보기 · 칸의 목표음 등)
  $('setBoardForm').addEventListener('change', onSetting);
  $('setBoardForm').addEventListener('submit', (e) => e.preventDefault());
  $('settingsDlg').addEventListener('click', (e) => { if (e.target === $('settingsDlg')) $('settingsDlg').close(); }); // 바깥(어두운 곳)을 누르면 닫기

  // ---------- 코드진행 편집 패널 (옛 이름 작곡 패널. 넓은 창은 오른쪽 · 좁은 창은 악보 아래. 모달이 아니다) ----------
  /* 프리 · 작곡의 경계를 없앴다 (12-13): 모드 단추 대신 패널을 여닫는다. 패널이 열려 있는 것 = 작곡, 닫힌 것 = 프리.
   *  여닫는 단추는 위쪽 막대 [코드진행 편집]과 패널 안 [접기 ▶]. 처음엔 오른쪽 끝 손잡이 [◀ 작곡 패널]이었고 (사용자: "작곡패널 단추를 그대로 가져오라고!!!") 같은 날 위쪽 막대로 옮겼다.
   *  12-23 밤부터 여는 동안 지판과 그 아래 줄은 접고 잼 파트너는 쉰다 */
  function renderPanel() {
    const open = isLine();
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

  /* 박자 [자동] (12-25 낮, 사용자: "박자에는 자동을 선택할 수 있게 해줘야겠네"): 곡의 느낌을 보고 — 발라드는 한 번씩 길게 · 투필은 붐칙 · 그 밖은 느낌대로. 판이 구간마다 고르게 되면 여기가 그 자리 (pan.md) */
  const BEAT_AUTO = { ballad: 'once', two: 'boom' }, BEAT_NAME = { once: '한 번', feel: '느낌대로', boom: '붐칙' };
  function beatAuto() { let f = ''; try { f = songFeel(); } catch (e) { /* 처음 그릴 때는 느낌을 아직 모른다 */ } return BEAT_AUTO[f] || 'feel'; }
  function beatNow() { return S.compBeat === 'auto' ? beatAuto() : S.compBeat; }
  const songFeel = () => COMP.feelOf(drumPat); // 곡의 느낌 (스윙 · 투필 · 셔플 · 발라드 · 보사 · 8비트 팝 · 펑크): 편집 패널 '곡' 칸의 느낌. 드럼도 이걸 따른다
  function compChords() { const out = []; for (let i = 0; i < song.length; i++) out.push(song.view(i).chord); return out; }
  function viewCycle() { return song && song.length ? Math.floor(viewK / Math.max(1, cycleLen())) : 0; } // 보는 칸이 몇째 바퀴인가 (곡이 아직 없으면 0)
  /* 컴핑 파트너 (12-24, docs/comping.md '컴핑 파트너'. 사용자: "컴핑 파트너에서는 처음에는 잼파트너를 안쓰고 컴핑아이디어 얻는??? 같은 컴핑을 치고 들으면서 컴핑역량을 키우는역할이야"
   *    · "잼 파트너의 단계처럼, / 컴핑 파트너의 단계를 만들어서 처음에 쉘보이싱으로 1 37 음만 짚어주다가 / 단계를 거듭하면서 막 다채로운 보이싱을 만들고 어쩌구 하는거지"):
   *  코드 소리는 컴핑 파트너가 낸다 (12-24, 사용자: "응 싹빼고 처음부터 반주는 처음부터 만든다고 생각해볼게" — 예전 컴핑(내 보이싱 · 지판에 보이싱 · 반주를 보이싱으로 · 느낌 · 자동 텐션 · 약속한 텐션 ·
   *  코드 리듬 '길게')은 코드째 지움, 지우기 전 모습은 커밋 6fce687). 끄면 드럼 · 베이스만. 켜면 지판에 지금 코드(진한 네모) · 다음 코드(점선)가 보이고 코드가 바뀔 때 한 번씩 길게 친다 (planCompBar).
   *  손잡이 (같은 날 저녁, 사용자: "자동 / 바레코드 or 쉘폼 / 오픈코드는 on off" · "핸들이 어마어마하게 많아지고있어 ㅋㅋ / 일단 시작해보자" — 낮의 단계 [쉘] › [탑노트]를 바꿈): 모양 [자동 | 바레 | 쉘] · [오픈코드] ·
   *  [베이스](맨 아래 음을 책임지나) · [베이스 라인](걸음이 이어지면 3도 · 5도도 아래에) · [탑 라인](맨 위 음이 이어지게) — 모양을 고르는 건 voicing.js partner. 손 자리는 [탑 라인]과 상관없이 같다.
   *  곡 전체 리딩 (바퀴마다, 12-13 사용자: "박스로 자리잡기 끄고 계속 돌려도 리딩이 똑같은 탑노트? 똑같은 라인으로만 연주해! 의도한거야?" · "시작지점부터 일단 랜덤 해야할것같아"):
   *  ① 앞 바퀴의 마지막 모양에서 이어 간다 ② 바퀴마다 비슷하게 좋은 다른 길 (jitter) ③ 크게 옮기는 건 바퀴가 시작하는 자리에서만 (앞 바퀴 끝의 맨 위 음이 A3 ~ E♭5 밖으로 흘렀으면 새로 잡는다)
   *  ④ [시작]마다 새 씨앗 (compSeed): 첫 바퀴의 출발 음역 · 방향. 16바퀴마다 처음으로. 지금 바퀴를 계산하면 다음 바퀴도 미리 (재생 중에 끊기지 않게) */
  const COMP_LOOP = 16;
  function compTenOn() { return !!S.compTen && !!S.compTop && (S.compShape === 'auto' || S.compShape === 'shell'); } /* [자동 텐션]이 지금 먹는가: 탑 라인의 재료라 탑 라인을 켰을 때 · 쉘에만 (사용자: "쉘에만 넣자") ·
   *  12-25 아침에는 잼 파트너를 켜면 쉬게 했다 ("양쪽이 같이 보는 계획이 생길 때까지는 한쪽만" — 사용자: "그니까 약속한 텐션을 지금 만드는것보다 그냥 한쪽을 키면 한쪽을 끄는 반쪽짜리로 만드는게 낫다는거지?" → "그래 오케이").
   *  같은 날 낮에 그 계획이 생겨서 지움: 판이 얼터드로 연 칸을 컴핑도 읽는다 (compPath의 alt). 재 보니 부딪히던 것은 텐션이 아니라 맨 위에 얹은 5도였다 (pan.md '4 · 5') */
  function partnerOn() { return !!S.compPartner && !!VO; } // 함수 선언: renderBoard가 먼저 부를 수 있다
  /* 모달 인터체인지 칸은 반주도 그 코드로 (12-25 낮, Claude가 묻자 사용자: "바꿔치게 해주고 보라색으로 바꾼거로 표시하고 기존거를 흐리게 표시할까"):
   *  잼 파트너가 이 바퀴에 실제로 ♭6 · ♭7을 친 칸(guide.js 결과의 colors: { q: 'm' } IV → iv · { q: '7' } I → I7)에서 컴핑 · 베이스가 그 코드로 친다. 악보에는 바뀐 코드가 보라로, 적힌 코드는 흐리게 (agreeMarks).
   *  예전 '약속한 텐션'(12-21, 12-24에 예전 컴핑과 같이 지움)의 모달 인터체인지 쪽을 컴핑 파트너에 되살린 것. '판이 연 칸'이 아니라 실제로 친 칸만: 열린 칸 넷에 하나에서만 치고, 안 친 칸에서 코드를 바꾸면 솔로의 장3도와 부딪힌다.
   *  이미 지어 둔 바퀴만 본다 (여기서 잼 파트너 줄을 짓게 하지 않는다 — 판은 재생을 시작할 때 통째로 지어 둔다) */
  function miSubs(cycle) {
    if (!jamOn() || !S.guideCt || !S.guideMi || !song || !song.length) return null;
    const p = guideCache.cycles[Math.floor(cycle)];
    if (!p || !p.colors || guideCache.sig !== guideSig()) return null;
    let out = null;
    Object.keys(p.colors).forEach((i) => { const a = p.colors[i], v = Number(i) < song.length ? song.view(Number(i)) : null; if (a && a.q && v && v.chord && a.q !== v.chord.quality) (out = out || {})[i] = TH.makeChord(v.chord.root, a.q); });
    return out;
  }
  /* 악보에 그릴 것 (12-25 낮): 치는 중 지금 바퀴에서 컴핑이 적힌 코드와 다르게 치는 칸 → { 칸: { t 바뀐 이름, html 바뀐 코드, orig 적힌 이름 } }.
   *  ① 모달 인터체인지로 바꾼 코드 (miSubs) ② 컴핑이 얹은 텐션 — 사용자: "자동텐션 작동될때나 어째든 텐션들어가야할때 악보에 표기되는거 못봤어" → 작은 ＋9 칩으로 띄우자
   *  "반대로 칩으로는 원래꺼를 작게 표시해주고 보라색 글씨고 코드를 크게 변형해줘": 텐션을 품은 코드 이름(F7 + 9 → F9 · Cmaj7 + 9 → Cmaj9 · G7 + ♭9 → G7(♭9))을 제자리에 크게 보라로, 적힌 코드는 작은 칩으로.
   *  코드 이름에 이미 적힌 텐션은 뺀다 (악보에 없는데 소리 나는 것만). 바퀴마다 다르다 */
  const TEN_NAME = { '7|9': '9', '7|13': '13', '7|9,13': '13', 'maj7|9': 'maj9', 'maj7|13': 'maj13', 'maj7|9,13': 'maj13', 'm7|9': 'm9', 'm7|11': 'm11', 'm7|9,11': 'm11', '6|9': '6/9', 'm6|9': 'm6/9' };
  function withTensions(ch, ts) { // 코드에 텐션을 붙인 이름 (흔한 것은 줄여서, 나머지는 괄호로)
    const order = ['♭9', '9', '♯9', '11', '♯11', '♭13', '13'], list = ts.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)), short = TEN_NAME[ch.quality + '|' + list.join(',')];
    const sfx = ch.suffix || '';
    const tail = short && sfx === (TH.makeChord(ch.root, ch.quality).suffix || '') ? short : /\)$/.test(sfx) ? sfx.slice(0, -1) + ',' + list.join(',') + ')' : sfx + '(' + list.join(',') + ')';
    try { return TH.makeChord(ch.root, ch.quality, { tail, bass: ch.bass }); } catch (e) { return ch; }
  }
  function agreeMarks(n) {
    if (!playing || !n || !partnerOn() || !S.chords) return null;
    const cyc = Math.floor(viewK / n), sub = miSubs(cyc), vp = compPath(cyc);
    const name = (ch) => (S.chordView === 'degree' && song ? TH.romanOf(ch, degKey(song.key)) || TH.pretty(ch.symbol) : TH.pretty(ch.symbol));
    let out = null;
    for (let i = 0; i < song.length; i++) {
      const orig = song.view(i).chord, base = (sub && sub[i]) || orig, p = vp && vp[i];
      const wr = VO.writtenTensions ? VO.writtenTensions(base) : [], ts = p && p.cand && p.cand.cells ? [...new Set(p.cand.cells.filter((c) => c.ten && c.label && !wr.includes(c.label)).map((c) => c.label))] : [];
      if (base === orig && !ts.length) continue;
      const ch = ts.length ? withTensions(base, ts) : base;
      (out = out || {})[i] = { t: name(ch), html: symHTML({ chord: ch }), orig: name(orig) };
    }
    return out;
  }
  function compPath(cycle = 0, pre = false) { // pre: 미리 계산 (거기서 또 미리 계산하지 않는다: 한 바퀴만 앞서)
    if (!partnerOn() || !song || !song.length) return null;
    const c = mod(Math.floor(cycle), COMP_LOOP);
    const sub = miSubs(cycle), chords = sub ? compChords().map((ch, i) => sub[i] || ch) : compChords(); // 모달 인터체인지 칸은 바뀐 코드로
    const cp = panColorSlice(Math.floor(cycle)), alt = cp ? chords.map((_, i) => cp[i] === 'alt') : null, altSig = alt ? alt.map((x, i) => (x ? i : '')).filter((x) => x !== '').join('.') : ''; // 판이 이 바퀴에서 얼터드로 연 칸 (12-25 낮: 컴핑도 판의 색을 읽는다 — 잼 파트너를 껐어도)
    const base = JSON.stringify([compSeed, compChords().map((x) => (x ? x.symbol : '')), song.key.pc, song.key.mode, S.compShape, S.compOpen, S.compBass, S.compBassLine, S.compTop, compTenOn(), !!S.bass]);
    if (compCache.base !== base) compCache = { base, map: new Map() }; // 곡 · 박스 · 손잡이가 바뀌면 다 버린다 (손 자리는 같은 씨앗이라 [탑 라인]을 켜고 꺼도 같다)
    const ck = c + '|' + altSig + (sub ? '|' + Math.floor(cycle) + ':' + Object.keys(sub).map((i) => i + sub[i].quality).join('.') : ''); // 바퀴마다 판이 연 칸이 달라서 열쇠에 같이
    if (compCache.map.has(ck)) return compCache.map.get(ck);
    const pp = c > 0 ? compPath(Math.floor(cycle) - 1, true) : null; // 앞 바퀴의 마지막 모양에서 이어 간다 (16바퀴마다 처음으로)
    const last = pp ? [...pp].reverse().find(Boolean) : null;
    const path = VO.partner(chords, {
      tension: compTenOn(), phrase: (() => { const st = new Set(TT.guide && TT.guide.formOf ? TT.guide.formOf(guideBars()).map((x) => x.at) : []); return chords.map((_, i) => { const b = song.posOf(i).bar; return (st.size ? st.has(b) : b % 8 === 0) && (i === 0 || song.posOf(i - 1).bar !== b); }); })(), // 구간이 새로 시작하는 자리 (탑 라인이 다시 위에서): 판이 읽은 곡의 형식 (12-25 낮 — 전에는 여덟 마디마다로 박아 둠)
      shape: S.compShape, open: S.compOpen, bass: S.compBass, bassLine: S.compBassLine, top: S.compTop, bassPlayer: !!S.bass, // bassPlayer: EQ의 베이스가 켜져 있나 (라인은 안 보고 있는지만: 사용자 "있다고 치거나 없다고 치거나")
      center: 3 + (compSeed % 6), jitter: compSeed + c, // [시작]마다 다른 자리 둘레에서 (3 ~ 8프렛). 박스로 자리 잡기는 12-25 낮에 지움 (엔진의 box는 그대로 — 연습 파트너의 재료)
      prev: last ? last.base : null, prevTop: last && S.compTop ? last.cand.top : null, avoid: pp && S.compTop ? pp.map((x) => (x ? x.cand.top : null)) : null, keys: chords.map((_, i) => song.localKey(i)), alt,
    });
    compCache.map.set(ck, path);
    if (compCache.map.size > 80) compCache.map.delete(compCache.map.keys().next().value);
    if (playing && !pre) { const nc = Math.floor(cycle) + 1; setTimeout(() => { if (playing) compPath(nc, true); }, 30); } // 다음 바퀴를 미리 (한 바퀴만)
    return path;
  }
  function syncComp() {
    renderBrief();
    const on = partnerOn();
    $('compPartner').setAttribute('aria-pressed', String(on));
    $('compShape').querySelectorAll('[data-shape]').forEach((b) => { b.disabled = false; b.setAttribute('aria-pressed', String(b.dataset.shape === S.compShape)); }); // 12-25 주문서: 손잡이는 컴핑 파트너를 껐어도 미리 정해 둘 수 있다 (서로 기대는 것만 회색)
    $('odCompState').textContent = on ? '' : '꺼져 있어요 — 지판 아래 [컴핑 파트너]';
    $('compOnBoard').setAttribute('aria-pressed', String(!!S.compOnBoard)); $('compOnBoard').disabled = !on;
    [['compOpen', 'compOpen'], ['compBass', 'compBass'], ['compBassLine', 'compBassLine'], ['compTop', 'compTop'], ['compTen', 'compTen'], ['compHearBass', 'compHearBass'], ['compHearTop', 'compHearTop']].forEach(([id, k]) => { $(id).disabled = !on && id.startsWith('compHear'); $(id).setAttribute('aria-pressed', String(!!S[k])); }); // 듣기는 치는 중의 단추라 꺼져 있으면 회색
    $('compBeat').querySelectorAll('[data-beat]').forEach((b) => { b.disabled = false; b.setAttribute('aria-pressed', String(b.dataset.beat === S.compBeat)); });
    $('cpBeatIs').textContent = BEAT_NAME[beatAuto()]; // 자동이면 이 곡은 무엇으로
    if (!S.compTop || !(S.compShape === 'auto' || S.compShape === 'shell')) $('compTen').disabled = true; // 자동 텐션: 탑 라인을 켰을 때 · 쉘에만 (회색, 고른 값은 그대로). 잼 파트너를 켜도 쉬지 않는다 (12-25 낮: 판이 얼터드로 연 칸을 컴핑도 읽는다)
    if (!S.compBass) $('compBassLine').disabled = true; // 베이스 라인은 베이스를 켰을 때만
    if (S.compShape === 'small') ['compOpen', 'compBass', 'compBassLine'].forEach((id) => { $(id).disabled = true; }); // 작게: 위쪽 줄의 작은 폼이라 오픈 · 베이스 손잡이는 안 먹는다 (회색, 고른 값은 그대로)
    $('compNote').dataset.def = !on ? '켜면 코드를 짚어 줘요 (끄면 코드 소리 없이 드럼 · 베이스만)' : ({ feel: (() => { try { return songFeel(); } catch (e) { return ''; } })() === 'bossa' ? '보사: 엄지가 근음 · 5도를, 위 음은 엇박에' : '곡의 느낌대로 쳐요 (재즈 느낌에서는 가끔 반 박 먼저)', boom: '붐칙: 1 · 3박에 베이스, 2 · 4박에 위 음' }[beatNow()] || '코드가 바뀔 때 한 번씩') + (S.compHearBass && S.compHearTop ? ' · 맨 아래 · 맨 위 두 음만 들려요' : S.compHearBass ? ' · 맨 아래 음만 들려요' : S.compHearTop ? ' · 맨 위 음만 들려요' : '') + (!S.chords ? ' · 코드 소리가 꺼져 있어요 (설정 EQ)' : '') + (S.compBass && S.compTop && S.bass ? ' · 베이스(EQ)가 켜져 있어 손이 모자란 텐션에서는 근음을 빼요' : '');
    compNoteNow(song && song.length ? slotAt(viewK) : null);
  }
  // 컴핑 파트너 · 손잡이 (12-24)
  const compTouched = () => { compBar = null; compPrev = {}; save(); syncComp(); if (song && !isEmpty()) renderBoard(viewK); };
  $('compPartner').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compPartner = !S.compPartner; compTouched(); });
  $('compShape').addEventListener('click', (e) => { const b = e.target.closest('[data-shape]'); if (!b || b.disabled || b.dataset.shape === S.compShape) return; if (e.detail) b.blur(); S.compShape = b.dataset.shape; compTouched(); });
  [['compOpen', 'compOpen'], ['compBass', 'compBass'], ['compBassLine', 'compBassLine'], ['compTop', 'compTop'], ['compTen', 'compTen'], ['compHearBass', 'compHearBass'], ['compHearTop', 'compHearTop']].forEach(([id, k]) => $(id).addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S[k] = !S[k]; compTouched(); }));
  $('compBeat').addEventListener('click', (e) => { const b = e.target.closest('[data-beat]'); if (!b || b.disabled || b.dataset.beat === S.compBeat) return; if (e.detail) b.blur(); S.compBeat = b.dataset.beat; compTouched(); });
  $('compOnBoard').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.compOnBoard = !S.compOnBoard; save(); syncComp(); if (song && !isEmpty()) renderBoard(viewK); }); // 지판에 보이기 (12-25, 사용자: "지판에서 컴핑보이고 끄기도 만들어줘야해"): 그림만, 소리 · 폼은 그대로
  syncComp();
  $('panelClose').addEventListener('click', () => setPanel(false));
  $('panelBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setPanel(!isLine()); });

  // 드럼 패턴 (박마다 읽으니 바뀔 때만 다시 찾아 둔다)
  let drumPat = null, drumBase = null; // drumBase: 고른 패턴 그대로 · drumPat: 거기에 곡의 스트레이트 · 스윙(S.drumFeel)을 입힌 것 (12-19). 드럼 · 베이스 · 컴핑 · 잼 파트너의 스윙은 다 drumPat을 본다
  function findDrumPattern() {
    const v = S.drumPattern;
    if (v === 'custom' && S.drumCustom) return S.drumCustom;
    if (v.startsWith('mine:')) { const p = DR.library.get(v.slice(5)); if (p) return p; }
    return DR.presetById(v) || null;
  }
  function refreshDrumPattern() {
    drumBase = findDrumPattern();
    if (!drumBase) { S.drumPattern = DEFAULTS.drumPattern; drumBase = DR.presetById(S.drumPattern); }
    drumPat = S.drumFeel && drumBase && S.drumFeel !== drumBase.feel ? Object.assign({}, drumBase, { feel: S.drumFeel }) : drumBase;
  }
  // 드럼 패턴 다시 찾기 (없는 패턴이면 기본 패턴). 패턴은 드럼머신 창에서 고른다
  function fillDrumSelect() { refreshDrumPattern(); }
  const swingText = (v) => (v <= 50 ? '스트레이트' : `${v}%${v === 67 ? ' (셋잇단)' : ''}`);
  /* 곡의 느낌 (12-24, 사용자: "그러면 곡의 느낌으로 위치를 변경해줘 드럼이 이제 곡의느낌을 보고 따라오는 개념으로"): 느낌(스윙 · 투필 · 발라드 · 보사 · 셔플 · 8비트 · 펑크 …) · [스트레이트 | 스윙] · 스윙 정도는 곡의 것.
   *  드럼 · 베이스 · 잼 파트너 · 컴핑 파트너가 그 느낌을 따른다 (songFeel). 여기서 느낌을 골라도 드럼이 켜지거나 꺼지지 않는다 — 드럼 켜고 끄기는 EQ · 드럼머신 창.
   *  담는 자리는 그대로 S.drumPattern · S.drumFeel · S.drumSwing (곡 JSON의 그루브 이름을 안 바꾸려고). 줄 끝의 필인만 드럼 것.
   *  처음엔 '이 곡의 드럼' (12-19, 코드진행 편집 패널 아래쪽): 패턴 · [스트레이트 | 스윙] · 스윙 정도 · 필인. 곡에 저장되고(grooveTouched → song.groove) 재생 중에도 다음 박부터.
   *  사용자: "코드진행 편집하는곳에서 해당 곡 드럼 설정할 수 있게해야겠다" · "그래도 스트레이트인지 스윙인지는 고르게해줘야지" (어느 패턴이든 고를 수 있게).
   *  패턴을 고르면 그 패턴 본래 느낌으로 돌아간다. 베이스 · 컴핑 · 장면의 스타일은 기본 패턴이면 패턴 이름을 따라서, 느낌을 바꾸면 스윙 시간만 바뀐다 */
  let songDrumSig = null; // 목록을 다시 채울지 (내 패턴 · 고친 패턴이 바뀔 때만)
  function syncSongDrums() {
    const sel = $('ltDrumPat');
    if (!sel) return;
    const mine = DR.library.list();
    const sig = mine.map((p) => p.id + ':' + p.name).join('|') + (S.drumPattern === 'custom' ? '|custom' : '');
    if (sig !== songDrumSig) {
      songDrumSig = sig;
      sel.innerHTML = '<optgroup label="느낌">'
        + DR.PRESETS.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('') + '</optgroup>'
        + (mine.length ? '<optgroup label="내 드럼 패턴">' + mine.map((p) => `<option value="mine:${esc(p.id)}">${esc(p.name)}</option>`).join('') + '</optgroup>' : '')
        + (S.drumPattern === 'custom' ? '<option value="custom">드럼머신에서 고친 패턴</option>' : '');
    }
    sel.value = S.drumPattern;
    const feel = drumPat ? drumPat.feel : 'swing';
    $('ltDrumFeel').querySelectorAll('[data-feel]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.feel === feel)));
    const sw = $('ltDrumSwing');
    sw.disabled = feel !== 'swing'; // 스트레이트면 흐리게 (숨기지 않는다)
    sw.closest('.lt-swing').classList.toggle('is-off', sw.disabled);
    const v = Math.max(51, S.drumSwing);
    if (document.activeElement !== sw) sw.value = String(v);
    sw.setAttribute('aria-valuetext', swingText(v));
    $('ltDrumSwingOut').textContent = swingText(v);
    $('ltDrumFill').value = S.drumFill;
  }
  function songDrumsChanged() {
    refreshDrumPattern();
    compBar = null; compPrev = {}; // 컴핑은 다음 박부터 새 느낌으로
    save();
    syncForm();
    syncTop();
    grooveTouched();
  }
  $('ltDrumPat').addEventListener('change', (e) => {
    S.drumPattern = e.target.value; // 느낌만 바꾼다: 드럼 · 메트로놈을 켜고 끄지 않는다 (12-24)
    S.drumFeel = ''; // 고른 느낌 본래의 스트레이트 · 스윙으로
    songDrumsChanged();
  });
  $('ltDrumFeel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-feel]');
    if (!b) return;
    if (e.detail) b.blur();
    S.drumFeel = drumBase && b.dataset.feel === drumBase.feel ? '' : b.dataset.feel;
    if (b.dataset.feel === 'swing' && !(S.drumSwing > 50)) S.drumSwing = DEFAULTS.drumSwing;
    songDrumsChanged();
  });
  $('ltDrumSwing').addEventListener('input', (e) => {
    S.drumSwing = clampNum(e.target.value, 51, 75, S.drumSwing, true);
    $('ltDrumSwingOut').textContent = swingText(S.drumSwing);
    e.target.setAttribute('aria-valuetext', swingText(S.drumSwing));
    save();
    updateOutputs();
    grooveTouched();
  });
  $('ltDrumFill').addEventListener('change', (e) => {
    if (!DR.FILLS.includes(e.target.value)) return;
    S.drumFill = e.target.value;
    save();
    syncForm();
    grooveTouched();
  });
  const FORM_KEYS = ['volume', 'quiet', 'countIn', 'showNext', 'drumComp', 'drumHuman', 'bassStyle', 'bandScenes'];
  function syncForm() {
    FORM_KEYS.forEach((k) => {
      const el = $(k);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!S[k];
      else el.value = String(S[k]);
    });
    updateOutputs();
  }
  function updateOutputs() {
    $('volumeOut').textContent = `${Math.round(S.volume * 100)}%`;
    $('volume').setAttribute('aria-valuetext', $('volumeOut').textContent);
    $('drumComp').disabled = !drumPat || !drumPat.comp;
    const bassText = !S.bass ? '베이스 꺼짐' : `베이스 ${BAND ? BAND.STYLE_NAMES[BAND.bassMode(S.bassStyle, S.drumPattern, drumPat && drumPat.feel)] : '단순'}`;
    $('dmNow').textContent = drumPat ? `지금 연습 패턴: ${drumPat.name}${drumPat.feel === 'swing' ? ` · 스윙 ${swingText(S.drumSwing)}` : ' · 스트레이트'}${S.drums ? '' : ' (드럼 꺼짐)'} · ${bassText}` : '';
  }
  const VIEW_KEYS = ['showNext'];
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
    if (k === 'quiet') backing.setQuiet(S.quiet);
    save();
    updateOutputs();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
    if (k === 'bassStyle') syncTop(); // [베이스] 게이지 옆 칸도 같은 값으로
    if (VIEW_KEYS.includes(k)) { renderLegend(); renderViewTools(); renderStep(viewK); }
  }
  $('settings').addEventListener('input', onSetting);
  $('settings').addEventListener('change', onSetting);
  $('settings').addEventListener('submit', (e) => e.preventDefault());
  // EQ 탭 (12-13에 EQ 창으로 만들어 설정의 첫 탭으로 합침): 소리 칸은 설정과 같은 처리 (onSetting), 반주 게이지는 .toggles의 처리가 그대로 따라온다
  $('eqForm').addEventListener('input', onSetting);
  $('eqForm').addEventListener('change', onSetting);
  $('eqForm').addEventListener('submit', (e) => e.preventDefault());
  $('dmLive').addEventListener('change', onSetting);
  // 드럼머신: 고친 패턴을 적용하면 '편집한 패턴'으로 드럼을 켠다. 미리 듣기와 연습 재생이 겹치지 않게 재생은 멈춘다
  // 드럼머신 창: 패턴(불러오기·고치기·적용), 스윙, 그리고 '연습할 때'(변주·사람처럼·장면·베이스). 곡마다 패턴 · 스트레이트/스윙 · 필인은 코드진행 편집 '이 곡의 드럼'에서도 (12-19)
  $('openDrumsTop').addEventListener('click', (e) => {
    if (!byKeyboard(e)) e.currentTarget.blur();
    if (playing || starting) stop();
    updateOutputs();
    DE.open({
      pattern: drumPat ? Object.assign({}, drumPat, { swing: S.drumSwing / 100 }) : drumPat, bpm: S.bpm, volume: S.drumVolume, getBacking: () => backing,
      onApply: (p) => {
        const saved = DR.library.get(p.id);
        const preset = DR.presetById(p.id);
        const same = (x) => x && JSON.stringify(Object.assign({}, DR.normalize(x), { swing: 0, feel: '' })) === JSON.stringify(Object.assign({}, p, { swing: 0, feel: '' }));
        let base = p;
        if (preset && same(preset)) { S.drumPattern = preset.id; base = preset; } // 기본 패턴 그대로 (스윙 · 스트레이트만 바꿔도)
        else if (saved && same(saved)) { S.drumPattern = `mine:${p.id}`; base = saved; }
        else { S.drumCustom = p; S.drumPattern = 'custom'; }
        S.drumFeel = base.feel === p.feel ? '' : p.feel; // 스트레이트 · 스윙만 바꿨으면 곡의 느낌으로 (12-19)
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
  // 재생 방식 (12-13, 사용자: "기본은 무조건 전체반복 / 구간반복은 시프트로 구간 설정하면 무조건 구간반복" · "처음부터 끝까지 범위지정하면 한번 반복하는거로하면 되겠네")
  const repeatMode = () => { const sp = rangeSpan(); return !sp ? 'all' : sp[0] === 0 && sp[1] >= song.barsTotal - 1 ? 'once' : 'range'; };
  /* 판 (12-21, docs/guide.md '판 통째로 짓기'. 사용자: "판을 짤때 동기발전 솔로를 아예 전체적으로 짜보고 어디서 끝나는지 어떻게 진행되는지 … 판과 같이 솔로를 다 짜버려" ·
   *  "보통 몇마디 솔로가져가라 이런느낌으로 하니까 마디단위로 셀까?" · "기본길이는 테마 제외하고 제일 많이 나오는 구성으로 해줘 32마디?"):
   *  잼 파트너를 켜고 곡 전체를 돌릴 때(구간 반복이 아닐 때) 연주자 한 명의 솔로 한 판만 치고 맺은 뒤 내 곡 목록의 다음 곡으로.
   *  판 길이 = 곡 형식 한 바퀴 (블루스 12마디는 두 바퀴 · 16마디보다 짧게 도는 곡은 32마디에 가깝게) — 실제 솔로가 가장 흔히 그렇다 (Weimar, 테마 빼고: 32마디 곡 한 바퀴 44% · 블루스 두 바퀴 22% · 16마디 곡 한 바퀴 43%) */
  /* 코드진행 편집을 열면 잼 파트너는 쉰다 (12-23 밤, 사용자: "코드진행 편집누르면 잼파트너 꺼지고 ( 근데 만약 이미 짜놓은게 있는데 아무 편집없이 다시 돌아오면 원래 판이 나오면 좋겠다 실수로 눌렀을수도 있으니)"):
   *  단추([잼 파트너])는 그대로 두고 편집 중에만 소리 · 판을 끈다. 닫으면 다시 치고, 아무것도 안 고쳤으면 멈춰 둔 판을 이어서 (setMode의 editStash) */
  const jamOn = () => !!S.guideOn && !isLine();
  /* 판이 늘 있게 (12-25, docs/pan.md '2. 판이 늘 있게' · 사용자: "우리가 판을짜잖아 그 판이 밴드마스터인거야" · 잼 파트너를 꺼도 판이 있느냐에 "판이 있지 맞아 그거야" → "시작!"):
   *  판은 어느 파트를 켰든 곡 전체로 재생하면 짜인다 (전에는 잼 파트너를 켰을 때만). 코드진행 편집 중 · 구간을 붙잡았을 때는 전처럼 없다.
   *  줄거리(구간 · 마디마다 세기)도 판이 제 씨앗으로 굴려서(panFlowOf) 잼 파트너에게 넘긴다 (guidePlan의 flow) — 전에는 잼 파트너 엔진이 안에서 굴렸다.
   *  아직 줄거리를 읽는 것은 잼 파트너와 구성표뿐 (컴핑 · 드럼 · 베이스는 다음 걸음) */
  function panOn() { return !isLine() && repeatMode() === 'all'; }
  let panBook = { seed: 1, flows: new Map() }; // 이번 재생의 판들: 판 번호 → 줄거리. [시작]으로 새로 틀 때마다 새 씨앗 (건너뛰기 · 이어 치기는 그대로)
  function panFlowOf(no, pan = sched && sched.pan) { // 판 no의 줄거리 { lv, role, story, last } (곡의 마디 수 × 바퀴 수). 판의 씨앗에서만 뽑는다: 다시 열거나 미디로 받아도 같은 판
    if (!TT.guide || !TT.guide.panFlow || !pan || !sched || no < 0) return null;
    const total = pan.cycles * sched.win.bars, key = no + ':' + total + ':' + (pan.n || 1);
    if (!panBook.flows.has(key)) {
      let x = (panBook.seed ^ Math.imul(no + 1, 0x9E3779B1)) | 0;
      const rng = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const prev = no > 0 ? panFlowOf(no - 1, pan) : null; // 앞 판이 끝난 자리에서 이어서 (높게 끝났으면 대개 내려놓고 새로)
      const gb = guideBars(), form = TT.guide.panForm && gb.length * pan.cycles === total ? TT.guide.panForm(gb, pan.cycles) : null; // 판이 곡의 형식을 읽는다 (12-25 '판이 곡을 읽는 법': 구간 · 코러스 줄 → 줄거리의 경계 · 필인)
      panBook.flows.set(key, TT.guide.panFlow(total, (guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15)) * 15, rng, prev ? prev.last : null, pan.n || 1, form));
      if (panBook.flows.size > 24) panBook.flows.delete(panBook.flows.keys().next().value);
    }
    return panBook.flows.get(key);
  }
  function panFlowSlice(cc, bars) { // 바퀴 cc(재생 처음부터 센 번호)의 흐름: 그 바퀴의 마디들 + 다음 바퀴 첫 마디 (엔진이 구간 경계를 보려고)
    const pan = sched && sched.pan; if (!pan) return null;
    const no = Math.floor(cc / pan.cycles), at = (cc % pan.cycles) * bars, F = panFlowOf(no, pan); if (!F) return null;
    const cut = (k) => { const a = F[k].slice(at, at + bars + 1); if (a.length <= bars) { const N = panFlowOf(no + 1, pan); a.push(N && N[k] && N[k].length ? N[k][0] : a[a.length - 1]); } return a; };
    const o = { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last };
    if (F.sk) { o.sk = cut('sk'); o.sl = cut('sl'); o.cho = cut('cho'); } // 곡의 형식 (구간 안 몇째 마디 · 구간 길이 · 뒤가 코러스 줄)
    return o;
  }
  /* 판이 색까지 짠다 (12-25, docs/pan.md '3. 판이 색까지' · 사용자: "색은 사실 어쩌면 전형적인 곡 패턴이 확률적으로 나오는거지. 판이짜는거야" → "판이 색까지 짜기는 바로 시작해줘"):
   *  판을 짤 때 칸마다 어떤 색이 열려 있는지를 판의 씨앗으로 먼저 정하고(TT.guide.panColors), 잼 파트너는 열린 칸에서만 그 색을 쓴다 (guidePlan의 colorPlan). 전에는 잼 파트너가 줄을 지으며 제 주사위로 정했다.
   *  주문서의 색 단추가 주문이다 — 잼 파트너를 껐거나 [코드톤]이 꺼져 있어도 판에는 색이 짜여 있다 (칠 사람이 없을 뿐). 컴핑은 아직 안 읽는다 (다음 걸음) */
  function panColorsOf(no, pan = sched && sched.pan) { // 판 no의 색: 바퀴마다 { 칸 번호: 'alt' | 'blue' | 'mi' }
    if (!TT.guide || !TT.guide.panColors || !pan || !sched || no < 0 || !song || !song.length) return null;
    const F = panFlowOf(no, pan); if (!F) return null;
    const bars = guideBars(), band = guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15);
    const key = 'c' + no + ':' + pan.cycles + ':' + (pan.n || 1) + ':' + band + ':' + (S.guideVar ? 1 : 0) + (S.guideMi ? 1 : 0) + (S.guideAlt ? 1 : 0) + ':' + song.key.pc + song.key.mode + ':' + JSON.stringify(song.toJSON().bars);
    if (!panBook.colors) panBook.colors = new Map();
    if (!panBook.colors.has(key)) {
      let x = (panBook.seed ^ Math.imul(no + 1, 0x85EBCA6B) ^ 0x5bd1e995) | 0; // 줄거리와 다른 주사위 (같은 판이면 늘 같은 색)
      const rng = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      panBook.colors.set(key, TT.guide.panColors(bars, { key: { pc: song.key.pc, mode: song.key.mode }, lv: F.lv, cycles: pan.cycles, blue: !!S.guideVar, mi: !!S.guideMi, alt: !!S.guideAlt, rng, bpm: band * 15, nextFirst: bars[0].cells[0].chord }));
      if (panBook.colors.size > 24) panBook.colors.delete(panBook.colors.keys().next().value);
    }
    return panBook.colors.get(key);
  }
  /* 판이 더블타임을 고른다 (12-25 낮, 사용자: "더블타임 켜놨다고 100% 들어가는게 아니라 지금 색처럼 켜놓으면 판 짤때 선택해서 사용하는거로 하자"):
   *  [더블타임]을 켜 두면 판이 바퀴마다(짧게 도는 곡은 여덟 마디 구간마다) 잘게 칠지를 고른다 — 느릴수록 · 판이 고조된 데일수록 자주 (TT.guide.panDouble). 판이 없으면 전처럼 늘 */
  function panDtOf(no, pan = sched && sched.pan) {
    if (!TT.guide || !TT.guide.panDouble || !pan || !sched || no < 0 || !song || !song.length) return null;
    const F = panFlowOf(no, pan); if (!F) return null;
    const feel = drumPat && drumPat.feel === 'straight' ? 'straight' : 'swing'; // 곡의 느낌: 스트레이트(보사 · 8비트 · 펑크)는 솔로만 잠깐, 스윙은 다 같이만 (12-25 낮)
    const band = guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15), key = 'd' + no + ':' + pan.cycles + ':' + (pan.n || 1) + ':' + band + ':' + feel;
    if (!panBook.dts) panBook.dts = new Map();
    if (!panBook.dts.has(key)) {
      let x = (panBook.seed ^ Math.imul(no + 1, 0xC2B2AE35) ^ 0x27D4EB2F) | 0;
      const rng = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const pv = no > 0 ? panDtOf(no - 1, pan) : null; // 앞 판이 다 같이로 끝났으면 이번 판은 평소로 (왔다 갔다 하지 않게)
      panBook.dts.set(key, TT.guide.panDouble(F.lv, { cycles: pan.cycles, bars: guideBars().length, bpm: band * 15, rng, feel, first: no === 0, prevAll: !!pv && pv.all[pv.all.length - 1] }));
      if (panBook.dts.size > 24) panBook.dts.delete(panBook.dts.keys().next().value);
    }
    return panBook.dts.get(key);
  }
  function panDtAt(cc) { // 바퀴 cc의 더블타임: { all 다 같이 (밴드도) · bars 솔로가 잘게 칠 마디 } (판이 없으면 null)
    const pan = sched && sched.pan; if (!pan) return null;
    const D = panDtOf(Math.floor(cc / pan.cycles), pan); if (!D) return null;
    const c = cc % pan.cycles, nb = sched.win.bars;
    return { all: !!D.all[c], bars: D.bars.slice(c * nb, c * nb + nb) };
  }
  /* 다 같이 더블타임 (12-25 낮, 사용자: "더블타임으로 휘몰아칠때는 분위기 전환해서 더블타임으로 노는마냥 해야겠어" · 베이스도 같이 가느냐에 "다같이가 맞지"):
   *  판이 이 바퀴를 '다 같이'로 골랐으면 드럼 · 베이스도 두 배로 — 곡의 한 마디에 드럼 두 마디, 베이스는 한 박에 두 걸음. 코드가 바뀌는 자리 · 메트로놈 · 컴핑은 곡의 박 그대로.
   *  [더블타임]을 켰고 빠르기가 맞을 때만 (솔로와 같은 조건, 잼 파트너를 껐어도 판이 골랐으면 간다) */
  function bandDt(cyc) { if (!S.guideDt || !sched || sched.hold != null) return false; const band = guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15); if (!dtWant(band)) return false; const D = panDtAt(cyc); return !!D && D.all; }
  function panColorSlice(cc) { // 바퀴 cc(재생 처음부터 센 번호)에서 열린 색. 판이 없으면 null (그때는 잼 파트너가 예전대로 제 주사위로)
    const pan = sched && sched.pan; if (!pan) return null;
    const C = panColorsOf(Math.floor(cc / pan.cycles), pan);
    return C ? C[cc % pan.cycles] || {} : null;
  }
  function panBase(bars) { return bars === 12 ? 2 : bars < 16 ? Math.max(1, Math.round(32 / bars)) : 1; }
  function panCycles(bars) { return panBase(bars) * (S.panLen || 1); } // 판 길이 [기본 | 2배 | 4배] (12-22): 2배 · 4배면 연주자가 곡을 두 · 네 번 도는 동안 줄거리를 이어서 (잼 파트너는 기본 길이마다 줄거리 하나) // 함수 선언: 악보 그리기(앞쪽)에서도 부른다
  /* 판이 끝나면 [다음 곡 | 새 판 | 같은 판] (12-21 [다음 곡 | 한 곡 계속]으로 시작, 사용자: "다음곡으로 넘어가는 모드랑 한곡 주구장창듣기 있을건데" → "다음곡 한곡계속만 버튼 만들어두자 / 짧게 기본 길게는 냅둬봐 일단"):
   *  다음 곡 = 판이 끝나면 맺고 쉬었다가 내 곡 목록의 다음 곡 · 새 판(전 '한 곡 계속') = 판이 끝나도 멈추지 않고 같은 곡에서 다음 연주자가 새 판을 바로 (반주는 그대로 이어서) · 같은 판(12-21 밤) = 이 판을 처음부터 똑같이.
   *  판이 없을 때(코드진행 편집 중 · 구간 반복)는 회색 (12-25부터 잼 파트너를 꺼도 판이 있다). 판 길이는 12-22에 [기본 | 2배 | 4배]로 만들어 곡 불러오기 창 '지금 곡' 띠에 (panCycles) */
  function syncPanAfter() {
    const off = isLine() || !!rangeSpan(); // 판은 잼 파트너를 꺼도 있다 (12-25): 편집 중 · 구간을 붙잡았을 때만 회색
    const base = song && !isEmpty() ? panBase(barsPerCycle()) * barsPerCycle() : 32;
    $('panLen').querySelectorAll('button').forEach((b) => { const m = Number(b.dataset.len), on = m === S.panLen; b.textContent = `${base * m}마디`; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = off; }); // 판 길이: 이 곡이면 몇 마디인지로 (12-22)
    $('panAfter').querySelectorAll('button').forEach((b) => { const on = b.dataset.after === S.panAfter; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = off; });
  }
  /* 판 하나를 통째로 미리 짓기: c0 바퀴부터 (재생을 시작할 때 · 한 곡 계속이면 판마다). 치는 중(c0 > 0)이면 화면 고치기는 소리 예약 뒤로 미룬다 */
  function panPrepare(c0) {
    const jam = jamOn() && !!TT.guide; // 잼 파트너의 줄은 켜져 있을 때만 미리 짓는다 (꺼져 있으면 판의 줄거리만)
    const plans = []; if (jam) for (let c = c0; c < c0 + sched.pan.cycles; c++) plans.push(guidePlan(c));
    panShown = { plans, flow: panFlowOf(sched.pan.no || 0), c0, cycles: sched.pan.cycles, bars: sched.win.bars, bpm: S.bpm, name: songName(), no: sched.pan.no || 0 }; // 판을 통째로 미리 짓는다
    /* 판마다 박스 (12-21, 사용자: "박스내에서 정리만 좀 해줘라 한판을 전체 봤을떄 어떻게 연주하는지 이 박스가 좋겠다 하고, 추천한 위치로 박스를 기본 설정해주고, 사용자가 옮기면 옮기는거고 /
     *    그래서 5줄폼 6줄폼에 오히려 종속되지 않고 곡마다 박스를 바꾸는, 어쩌면 솔로 판마다 박스를 바꾸는"):
     *  판의 음이 4칸 안에 거의 다(97% 넘게, 한 칸 뻗기는 반만 셈) 드는 자리들 가운데 지판 가운데 · 지금 박스에 가까운 쪽으로 손 자리를 박스로 옮긴다. 손 자리를 [자유]로 둔 사람은 그대로 */
    let moved = false;
    if (jam && holdOn()) {
      const ms = []; plans.forEach((p) => p && p.bars.forEach((ns) => (ns || []).forEach((q) => ms.push(q.midi))));
      const best = TT.fingering.recommendBox(ms, S.jamHoldLo); // 음을 거의 다(97% 넘게) 담는 자리들 가운데 지판 가운데(7프렛 둘레) · 지금 박스에 가까운 쪽 (fingering.js로 옮김, 12-23)
      if (best != null) { S.jamHoldShape = 'box'; S.jamHoldLo = best; panShown.box = best; moved = true; }
    }
    const ui = () => { if (moved) { save(); syncDials(); } if (PK && PK.isOpen) renderPanTable(); };
    if (c0) setTimeout(ui, 0); else ui();
  }
  // 한 곡 계속: 판 끝에서 멈추지 않고 같은 곡의 다음 판 (잼 파트너는 판 첫 바퀴에서 새 줄거리: guidePlan의 pan)
  function panAdvance() {
    sched.pan.end += sched.pan.cycles * sched.win.wl;
    if (S.panAfter === 'same') { sched.loopOff = (sched.loopOff || 0) + sched.pan.cycles; return; } // 같은 판 (12-21 밤): 이 판의 바퀴들을 처음부터 다시 (잼 파트너 · 컴핑 · 밴드 장면이 같은 바퀴 번호를 본다)
    sched.pan.no = (sched.pan.no || 0) + 1;
    guideCache.band = Math.round(S.bpm / 15); // 새 판은 지금 빠르기의 솔로에서 (미리 지어 둔 바퀴는 그대로)
    if (!!guideCache.dt !== dtWant(guideCache.band)) { guideCache.dt = dtWant(guideCache.band); guideCache.cycles.length = Math.min(guideCache.cycles.length, sched.pan.no * sched.pan.cycles); } // 빠르기가 더블타임 문턱을 넘었으면 새 판부터 (12-24, 스타일처럼 미리 지어 둔 새 판 바퀴는 다시)
    syncDt();
    if (guideCache.style !== S.jamStyle) { guideCache.style = S.jamStyle; guideCache.cycles.length = Math.min(guideCache.cycles.length, sched.pan.no * sched.pan.cycles); } // 스타일을 바꿨으면 새 판부터 (미리 지어 둔 새 판 바퀴는 버리고 다시)
    if (TT.guide) panPrepare(sched.pan.no * sched.pan.cycles);
  }
  function playWindow() {
    const sp = repeatMode() === 'range' ? rangeSpan() : null;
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
  let compPrev = {}; // 앞 마디의 컴핑 { anticipated 다음 마디 첫 코드를 미리 쳤나, empty, name } ([박자])
  let compBar = null; compPrev = {}; // 지금 마디의 컴핑 { bar(rel0부터 센 마디), plan, segs, next(다음 마디 첫 칸), feel }
  const SCN = TT.scene || null; // 밴드 머리 (12-14 밤, scene.js)
  let sceneMap = new Map(); // 블록 번호 → { scene, stopBars, family } (재생할 때마다 새로)
  let sceneNow = null; // 지금 울리는 장면 (컴핑 줄 끝 글)
  let bandSt = null;   // 반주 베이스: 앞 칸이 남긴 것 (셔플 부기의 오름·내림)
  /* 컴핑과 같은 악보 (12-13, 사용자: "텐션 많이를 갈겨버릴거면 잼 파트너도 막 얼터드 갈겨야하고 그렇게 같이 플레이가 맞아야 맞는거지?" → "바로가보자"):
   *  [반주를 보이싱으로]가 켜져 있으면 그 칸에서 컴핑이 고른 텐션을 코드에 적힌 텐션처럼 붙여 잼 파트너에게 준다.
   *  잼 파트너는 적힌 텐션으로 스케일을 휘니까(theory.js withWritten), 컴핑이 G7에 ♭9를 누르면 파트너도 그 칸을 G7(♭9)로 친다 */
  // 컴핑 줄 끝 글: 컴핑 파트너가 지금 칸에 텐션을 얹었으면 '지금 Dm7(9) · 도리안' (지판이 쓰는 스케일)
  function compNoteNow(s, sc = null) {
    const el = $('compNote');
    if (!el) return;
    const c = s ? sc || compChordFor(s) : null;
    let txt = el.dataset.def || '';
    const band = playing && sceneNow ? ` · 밴드: ${sceneNow.scene.name}` : ''; // 장면 (12-14 밤)
    if (band && !(c && c.compTen)) txt = (el.dataset.def || '') + band;
    if (c && c.compTen) {
      const sc2 = TH.keyChordScale(c, s.key);
      const named = sc2.name && !/키에 맞춘/.test(sc2.name);
      txt = `지금 ${s.chord.symbol}(${c.compTen}) · ${named ? sc2.name : sc2.tones.map((t) => t.degree || t.label).join(' ')}${band}`; // 이름 없는 스케일이면 도수로 (사용자: "얼터드를 잘 이해하지 못했으니 스케일보면 알겠지")
    } // 평소 글은 syncComp가 dataset.def에 (선언 차례에 안 묶이게)
    if (el.textContent !== txt) el.textContent = txt;
  }
  // 컴핑 파트너가 텐션을 얹은 칸이면 그 코드로 (지판의 스케일 점 · 컴핑 줄 끝 글이 같이 본다). 예전의 자동 텐션 · 얼터드 계획은 12-24에 지움
  function compChordFor(s) {
    if (!s || !s.chord || !partnerOn()) return s && s.chord;
    const vp = compPath(s.cycle || 0), c = vp && vp[s.i], ten = c && c.cand.ten;
    if (!ten) return s.chord;
    return Object.assign({}, s.chord, { tail: `${s.chord.tail || ''}(${ten.replace(/♭/g, 'b').replace(/♯/g, '#')})`, compTen: ten });
  }
  let starting = false;
  let playBus = null; // 이 재생의 출력. 정지할 때 이것을 닫는다 (드럼 창의 칸 소리가 backing.bus를 바꿔 놓아도 맞는 것을 닫게)
  let playGen = 0; // 시작 준비가 겹칠 때 늦게 끝난 앞 준비를 버린다
  let cancelStart = false;
  let frameGen = 0;
  // 보던 칸(편집 중이면 고른 칸, from을 주면 그 칸)이 든 마디의 처음부터. countIn: false면 바로 (재생 중에 바꿔서 이어 칠 때)
  async function play({ countIn = S.countIn, from = null, keep: keep0 = null, fresh = false } = {}) {
    if (playing || starting || isEmpty()) return;
    backing.stopPreview(); // 코드 미리 듣기가 곡 위에 겹치지 않게
    starting = true;
    const pgen = ++playGen;
    $('playText').textContent = '준비 중…';
    cancelStart = false;
    let bus = null;
    try { bus = await backing.start(); }
    // 소리를 못 열면 알림으로 한 번 (12-24, 오류는 알리기로 한 것): 전에는 화면에 안 보이는 칸(#status)에만 적어서, 누른 사람은 '준비 중…'이 말없이 '시작'으로 돌아오는 것만 봤다. 알림은 화면 읽기에도 읽힌다 (role="status")
    catch (err) { if (pgen === playGen) { starting = false; $('playText').textContent = '시작'; notice(`소리를 시작하지 못했어요. ${(err && err.message) || ''}`.trim(), 0); } return; }
    if (pgen !== playGen) { backing.stop(bus); return; } // 그사이 멈췄다가 다시 시작했다
    if (bus) backing.bus = bus; // 늦게 끝난 앞 준비가 출력을 바꿔 놓았을 수 있다
    starting = false;
    if (cancelStart) { backing.stop(bus); $('playText').textContent = '시작'; return; }
    playBus = bus;
    backing.setVolume(S.volume);
    playing = true;
    keepAwake(true);
    document.body.classList.add('is-playing');
    $('playText').textContent = '정지';
    const n = cycleLen();
    let start = mod(from != null ? from : isLine() ? Math.min(sel, n - 1) : viewK, n);
    const win = playWindow();
    if (start < win.first || start > win.last) start = win.first; // 구간 밖에서 시작하면 구간 처음부터
    const bar = slotAt(start).bar;
    while (start > win.first && slotAt(start - 1).bar === bar) start--;
    /* 이어서 치기 (12-21 밤, 사용자: "멈췄다가 다시 돌리면 새로돌려버리네 ㅋㅋㅋ 재생이 바로 돌리기버튼이라서" → [시작]은 같은 판을 이어서, 새 판은 [다시 짜기]로):
     *  건너뛰기(keep0)가 아니면 멈춘 자리(lastPlay)를 이어받는다 — 곡 · 잼 파트너 층이 그대로이고([다시 짜기] · 다음 곡이 아니고) 판이 아직 안 끝났을 때 */
    let cand = keep0 || (!fresh && lastPlay && lastPlay.gen === songGen ? lastPlay.keep : null); // 같은 곡이면 층 · 빠르기 · 코드를 고쳤어도 같은 판 (12-22: 전에는 바꾸고 [시작]을 누르면 새 판이었다)
    if (cand && cand.pan && cand.pan.endG <= cand.cg * win.wl + (timeline.starts[start] - win.ws)) cand = null; // 판이 끝난 자리면 새 판
    let keep = cand && cand.ws === win.ws && cand.wl === win.wl ? cand : null; // 같은 구간이면 지금 판을 그대로
    if (win.range && !fresh && loopHold != null) keep = { ws: win.ws, wl: win.wl, cg: 0, loopOff: 0, pan: null, hold: loopHold }; // 구간 반복: 판은 그대로 두고 붙잡은 바퀴를 (12-22)
    sched = {
      beat: countIn ? -4 : 0,
      win,
      cyc0: keep ? keep.cg : 0, // 바퀴 번호의 출발 (건너뛰기면 치던 바퀴)
      loopOff: keep ? keep.loopOff : 0, // 같은 판 반복으로 되돌린 바퀴 수
      hold: win.range ? (keep && keep.hold != null ? keep.hold : 0) : null, // 구간 반복: 이 바퀴만 되풀이 (12-22)
      snap: null, // 구간 반복: 첫 바퀴를 시작할 때 컴핑 · 베이스가 이어받은 것 (바퀴마다 똑같이 시작하게)
      rel0: timeline.starts[start] - win.ws, // 구간 안에서 시작하는 박
      once: repeatMode() === 'once',
      startAt: start, // 한 번: 끝나면 여기로 돌아간다
      endTime: 0,  // 한 번: 끝나는 시각 (다 예약했으면)
      nextTime: backing.now + 0.1,
      spb: 60 / (S.bpm * slowK(win)), // 한 박 길이. 템포를 바꾸면 다음 코드부터 · 구간 연습 줄의 빠르기 게이지를 낮췄으면 그만큼 느리게
      timer: 0,
    };
    queue = [];
    bandLast = null;
    bandSt = null;
    compBar = null; compPrev = {};
    if (!keep) { sceneMap = new Map(); sceneNow = null; }
    if (!keep) panBook = { seed: Math.floor(Math.random() * 1e9), flows: new Map() }; // 새로 틀면 새 판 (줄거리의 씨앗)
    if (!keep) compSeed = panBook.seed % 1000003; // 컴핑 · 드럼 · 베이스의 씨앗도 판의 씨앗에서 (12-25 낮: 씨앗 하나 — 전에는 따로 굴렸다. 12-13 사용자: "시작지점부터 일단 랜덤"은 그대로: 판마다 새로)
    if (!keep) guideCache = { sig: '', cycles: [], seed: Math.floor(Math.random() * 1e9), band: Math.round(S.bpm / 15), style: S.jamStyle, dt: dtWant(Math.round(S.bpm / 15)) }; // 칠 때마다 다른 줄 ([시작]으로 틀 때만, 건너뛰기는 그대로) · band: 이 판이 빌려 올 솔로의 빠르기 띠 (12-22: 판 안에서는 빠르기를 바꿔도 같은 라인)
    if (!keep && win.range) { loopHold = 0; loopBase = TT.guide && !isLine() ? { ws: 0, wl: timeline.perLoop, cg: 0, loopOff: 0, pan: { cycles: panCycles(barsPerCycle()), n: S.panLen || 1, no: 0, endG: panCycles(barsPerCycle()) * timeline.perLoop }, hold: null } : null; } // 구간에서 새 판: 그 판의 첫 바퀴를 되풀이, 풀면 그 판으로
    syncDt(); // [더블타임] 단추: 지금 판의 빠르기 띠로
    guidePlaceLast = null;
    guideTail = null;
    clearTimeout(panNextTimer);
    sched.pan = !panOn() ? null : keep && keep.pan ? { cycles: keep.pan.cycles, n: keep.pan.n || 1, no: keep.pan.no, end: keep.pan.endG - (sched.cyc0 * win.wl + sched.rel0), done: false } // 건너뛰기: 같은 판, 같은 자리에서 맺는다
      : { cycles: panCycles(win.bars), n: S.panLen || 1, end: panCycles(win.bars) * win.wl - sched.rel0, done: false }; // 판: 이 박(재생 처음부터 셈)에서 맺는다
    if (!keep) panShown = null;
    if (sched.pan && TT.guide && !keep) panPrepare(0);
    if (isLine()) { sel = start; song.selectIndex(sel); }
    syncLoopRow(); // 구간 연습 줄
    renderStep(start);
    if (isLine()) renderLineTools();
    sched.nextTime = Math.max(sched.nextTime, backing.now + 0.05); // 판을 통째로 미리 짓느라 늦었어도 첫 박부터 (12-22: 긴 판은 짓는 데 더 걸린다)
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
    try { lastPlay = sched && sched.win ? { gen: songGen, keep: keepNow() } : null; } catch (err) { lastPlay = null; } // 멈춘 자리: [시작]을 다시 누르면 같은 판 이어서 (12-21 밤)
    playing = false;
    keepAwake(false);
    clearInterval(sched.timer);
    backing.stop(playBus || undefined);
    playBus = null;
    backing.stopPreview();
    queue = [];
    board.jam(null); // 잼 파트너 고리
    syncDt();
    holdBand();
    document.body.classList.remove('is-playing');
    $('playText').textContent = '시작';
    barProgress(null);
    $('status').textContent = '';
    board.setSoon(false);
    if (isLine()) { renderLineTools(); renderStep(sel); } else renderStep(mod(viewK, cycleLen()));
    renderLegend();
  }
  // 재생 중 그 칸으로 건너뛰기 (카운트인 없이 그 칸이 든 마디부터). 구간 반복 중이면 구간 밖은 구간 처음으로
  /* 되감기 · 넘겨 보기 (12-21 밤, 사용자: "재생 하면 이미 다 짜여져있는거잖아? 근데 왜 , . 으로 되감기 넘겨보기 이런거 해보면 그때마다 싹 바뀌는거야?" → "좋아 시작단추로"):
   *  새 판은 [시작]으로 틀 때만. 건너뛰기는 지금 판 · 바퀴 번호 · 밴드 장면을 그대로 두고 자리만 옮긴다 (멈췄다 그 칸부터 다시 틀되, 지금 치던 바퀴의 그 칸부터 같은 줄) */
  function keepNow(dc = 0) { // 지금 치는 자리(바퀴 번호 · 판)를 건너뛰기 · 이어서 치기에 넘길 꼴로. dc: 몇 바퀴 옮기나
    const W = sched.win, cg = (sched.cyc0 || 0) + Math.floor((sched.rel0 + Math.max(0, sched.beat - 1)) / W.wl);
    return { ws: W.ws, wl: W.wl, cg: cg + dc, loopOff: sched.loopOff || 0, hold: sched.hold, pan: sched.pan ? { cycles: sched.pan.cycles, n: sched.pan.n || 1, no: sched.pan.no || 0, endG: (sched.cyc0 || 0) * W.wl + sched.rel0 + sched.pan.end } : null };
  }
  // 판 안에서 몇 바퀴 옮길 수 있나 (12-21 밤, 사용자: "4마디곡은 판에서 돌아갈수가없네!!"): 판이 없으면 지금 바퀴 안에서만
  function cycleRoom() {
    if (!playing || !sched || !sched.pan) return { back: 0, fwd: 0 };
    const cur = keepNow().cg - (sched.loopOff || 0), first = (sched.pan.no || 0) * sched.pan.cycles;
    return { back: cur - first, fwd: first + sched.pan.cycles - 1 - cur };
  }
  function seek(i, dc = 0) {
    if (!playing) return;
    const keep = keepNow(dc);
    stop();
    if (isLine()) sel = i; else viewK = i;
    play({ countIn: false, from: i, keep });
  }
  const togglePlay = () => { if (playing || starting) return stop(); return play(); }; // 컴핑 씨앗은 새 판일 때만 새로 (play 안에서, 12-21 밤: [시작]은 이어서 치기)
  $('playBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); togglePlay(); });
  /* [시작] 폭 (12-24): 글이 시작 → 준비 중… → 정지로 바뀔 때 단추가 늘었다 줄며 옆(템포 줄 · 폰의 [셔플])이 밀렸다.
   *  보이는 것(아이콘 + 글)을 한 묶음(.play-in)으로 싸고, 그 밑에 높이 0인 안 보이는 가장 긴 글 '▶ 준비 중…'(.play-size)을 깔아 단추 폭을 그 폭으로 못 박는다 (CSS .play-fit). 글꼴이 달라도 맞는다 */
  { const b = $('playBtn'), wrap = document.createElement('span'), size = document.createElement('span');
    wrap.className = 'play-in'; wrap.append(...b.childNodes);
    size.className = 'play-in play-size'; size.setAttribute('aria-hidden', 'true'); size.innerHTML = '<span class="play-ico"></span><span>준비 중…</span>'; // play()가 적는 글과 같게
    b.append(wrap, size); b.classList.add('play-fit'); }
  /* 이전 곡 · 다음 곡 · 셔플 · 다시 짜기 (12-21 밤, 사용자: "이렇게 되면 다음곡 이전곡 듣기도 있어도 되겠다 셔플도 ㅋㅋㅋㅋㅋ" · "재생이 바로 돌리기버튼이라서" → "시작해줘!!!"):
   *  다음 곡 = 내 곡 목록의 다음 곡 (셔플이면 목록을 한 바퀴 다 돌기 전엔 안 겹치게 무작위) · 이전 곡 = 방금 들은 곡 (들은 순서를 기억, 없으면 목록의 앞 곡).
   *  치는 중이면 그 곡을 바로 새 판으로, 멈춰 있으면 불러오기만. 판이 끝난 뒤의 '다음 곡'도 같은 순서를 쓴다. 다시 짜기 = 새 판 (치는 중이면 지금 칸부터 바로) */
  const songHist = []; // 들은 곡 이름 (이번에 켠 동안)
  /* 셔플 주머니 (12-22, 사용자: "만약에 노래가 10곡이 저장되어있고 셔플을 돌렸으면 소거법? 처럼 10곡을 다 소진해야 새로운 셔플을 만들어서 섞어줘 / 이게 완전랜덤이다보니까 자주 걸리던곡이 많이 나오는 경향이 있었어"):
   *  전에도 한 바퀴 안에서는 안 겹쳤지만 주머니가 화면을 연 동안만 있어서, 앱을 새로 열면 처음부터 다시 섞였다 (그래서 자주 걸리던 곡이 또).
   *  이제 주머니(S.shufLeft)를 기기에 남겨 다 꺼내야 새로 채운다. 셔플을 껐다 켜도 그대로 · 지금 곡은 나온 것으로 · 새로 저장한 곡은 이번 바퀴에 넣는다 */
  function pickNext() {
    const list = SONGS.list();
    if (list.length < 2) return null;
    const i = list.findIndex((x) => x.name === song.name);
    if (!S.shuffle) return list[(i + 1 + list.length) % list.length];
    const names = list.map((x) => x.name);
    let left = S.shufLeft.filter((n) => names.includes(n));
    names.forEach((n) => { if (!S.shufAll.includes(n) && !left.includes(n)) left.push(n); });
    left = left.filter((n) => n !== song.name);
    if (!left.length) left = names.filter((n) => n !== song.name); // 다 꺼냈으면 새로 채운다
    const name = left.splice(Math.floor(Math.random() * left.length), 1)[0];
    S.shufLeft = left; S.shufAll = names; save();
    return list.find((x) => x.name === name) || null;
  }
  function goSong(entry, back) {
    if (!entry) return;
    const was = playing || starting;
    if (was) stop();
    if (!back) songHist.push(song.name);
    if (!loadSongEntry(entry)) return;
    lastPlay = null;
    if (was) play({ countIn: false, fresh: true });
  }
  function syncSongNav() {
    const many = SONGS.list().length > 1;
    $('prevSong').disabled = $('nextSong').disabled = !many; // 곡이 하나뿐이면 회색 (숨기지 않음)
    $('shuffleBtn').setAttribute('aria-pressed', String(!!S.shuffle));
  }
  $('nextSong').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); goSong(pickNext(), false); });
  $('prevSong').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    const list = SONGS.list();
    let name = null;
    while (songHist.length && !name) { const n = songHist.pop(); if (n !== song.name && list.some((x) => x.name === n)) name = n; }
    const i = list.findIndex((x) => x.name === song.name);
    goSong(name ? list.find((x) => x.name === name) : list.length > 1 ? list[i < 0 ? list.length - 1 : (i - 1 + list.length) % list.length] : null, true); // 지금 곡이 내 곡에 없으면 마지막 곡 (12-24: 끝에서 둘째로 갔다)
  });
  $('shuffleBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.shuffle = !S.shuffle; save(); syncSongNav(); }); // 주머니는 그대로 (12-22)
  /* 다시 짜기 (12-23 밤: 위쪽 막대 단추 + 확인 창 → 곡 불러오기 창의 '지금 곡' 띠로. 창을 열고 누른 것이 확인): 창을 닫고 고른 스타일로 새 판을 곡 처음부터.
   *  소리를 켜는 건 누르는 동작 안에서 해야 브라우저가 막지 않는다 */
  $('pkReroll').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    const pickP = PK.selected ? PK.selected() : null, style = S.jamStyle, keepStyle = styleTouched; // 목록에서 고른 곡
    PK.close();
    if (pickP && `song:${pickP.id}` !== pickSelNow()) { // 다른 곡을 골라 두었으면 그 곡을 불러와서 (그 곡에 저장된 스타일이 오지만, 방금 이 창에서 스타일을 골랐으면 고른 것으로)
      const x = SONGS.get(pickP.id); if (x) loadSongEntry(x);
      if (keepStyle && S.jamStyle !== style) { S.jamStyle = style; save(); syncStyle(); grooveTouched(); }
    }
    if (isEmpty()) return;
    if (playing || starting) stop();
    lastPlay = null;
    const first = playWindow().first;
    if (isLine()) sel = first; else viewK = first;
    play({ countIn: false, from: first, fresh: true });
  });
  syncSongNav();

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
    const horizon = now + (document.hidden ? 1.5 : 0.12);
    while (sched.nextTime < horizon) {
      if (sched.once && sched.beat >= 0 && sched.rel0 + sched.beat >= sched.win.wl) { sched.endTime = sched.nextTime; return; } // 한 번: 끝까지 쳤다
      if (sched.pan && !sched.pan.done && sched.beat >= sched.pan.end) { // 판 끝 (12-21)
        if (S.panAfter === 'next') { scheduleEnding(sched.nextTime, sched.spb); sched.pan.done = true; sched.endTime = sched.nextTime + 4 * sched.spb; return; } // 다음 곡: 맺고 울린 뒤 멈춘다
        panAdvance(); // 새 판 · 같은 판 (잼 파트너를 껐어도): 멈추지 않고 같은 곡의 다음 판 · 같은 판
      }
      if (sched.win.range && !offline && sched.beat > 0 && mod(sched.rel0 + sched.beat, sched.win.wl) === 0) loopStep(); // 구간 한 바퀴: 빠르기 게이지를 낮췄으면 고른 만큼 빠르게 (12-23 밤)
      if (chordStartsAt(sched.beat)) sched.spb = 60 / (S.bpm * slowK(sched.win));
      scheduleBeat(sched.beat, sched.nextTime, sched.spb);
      sched.nextTime += sched.spb;
      sched.beat += 1;
    }
  }
  /* 판 끝 (12-21, 사용자: "곡 한판 끝나면 다음곡 재생되게"): 판 다음 박(다음 바퀴 첫 박)에 밴드가 그 자리 코드를 한 번 치고(크래시 · 킥 · 베이스 근음) 울리고,
   *  잼 파트너는 그 코드의 코드톤으로 맺는다 — 1도 먼저 (실제 곡 한 바퀴 솔로의 끝 음: 1도 32 · 5도 17 · 3도 15% · 마디 첫 박 43%, tools/motif-learn.py arc) */
  function scheduleEnding(t, spb) {
    R = beatRand(compSeed ^ 0x2E1D, absBeatOf(sched.pan.end));
    const { g, cyc } = beatAt(sched.pan.end);
    const info = timeline.beats[g];
    const s = slotAt(cyc * cycleLen() + info.slot);
    const len = 3.5 * spb;
    if (S.chords && partnerOn()) { const cv = compVoice(s); if (cv) backing.chord(t, len, cv.midis, S.chordVol); } // 맺는 코드는 컴핑 파트너가 켜져 있을 때만 (12-24)
    if (S.bass) backing.bass(t, len, AU.bassNotes(s.chord).root, S.bassVol);
    if (S.drums && drumPat) { DR.play(backing, 'crash', t, 0.95 * S.drumVolume); DR.play(backing, 'kick', t, 0.9 * S.drumVolume); }
    if (jamOn() && guideTail != null) {
      const W = { root: 0.45, fifth: 0.25, third: 0.2, seventh: 0.1 }, cands = [];
      s.chord.tones.forEach((tn) => { for (let m = guideTail - 7; m <= guideTail + 7; m++) if (mod(m, 12) === tn.pc) cands.push([m, (W[tn.role] || 0.05) * Math.exp(-Math.abs(m - guideTail) / 4)]); });
      if (cands.length) { let x = R() * cands.reduce((a, c) => a + c[1], 0), m = cands[0][0]; for (const c of cands) { x -= c[1]; if (x <= 0) { m = c[0]; break; } } backing.jam(t, len * 0.9, m, 0.9 * (S.soloVol / DEFAULTS.soloVol)); }
    }
  }
  /* 다음 곡 (12-21, 사용자: "진짜 재생모드로 해서 곡들 차례대로 재생되게 해도 좋겠다. 재즈 그냥 틀어놓듯이 / 일단 별 기능 추가하지말고 곡 한판 끝나면 다음곡 재생되게"):
   *  내 곡 목록의 다음 곡 (끝이면 처음으로). 곡이 하나뿐이거나 지금 곡이 목록에 없으면 같은 곡에서 새 판 (사용자: "32마디마다 기타리스트 A가 끝내고 B가 시작했다고 … 생뚱맞지도 않아") */
  function nextPan() {
    if (playing || starting || isLine()) return; // 12-25: 잼 파트너를 꺼도 판이 끝나면 다음 곡으로
    if (S.panAfter === 'next') { const nx = pickNext(); if (nx) { songHist.push(song.name); if (!loadSongEntry(nx)) return; } } // 쉬는 사이에 [새 판 · 같은 판]을 눌렀으면 같은 곡 · 셔플이면 무작위 (12-21 밤)
    play({ countIn: false, fresh: true });
  }
  // 재생 b번째 박(0부터) → 시간표의 박 번호 g와 몇 번째로 도는 중인지
  function beatAt(b) {
    const rel = sched.rel0 + b;
    return { g: sched.win.ws + mod(rel, sched.win.wl), cyc: sched.hold != null ? sched.hold : (sched.cyc0 || 0) - (sched.loopOff || 0) + Math.floor(rel / sched.win.wl) }; // hold: 구간 반복은 붙잡은 바퀴 그대로 (12-22) // cyc0: 되감기 · 넘겨 보기로 다시 시작해도 같은 바퀴 번호 · loopOff: 같은 판 반복 (12-21 밤)
  }
  function chordStartsAt(b) {
    if (b < 0) return b === -4;
    return timeline.beats[beatAt(b).g].beatInSlot === 0;
  }
  /* 밴드 머리 (12-14 밤, scene.js): 이 마디의 장면. 블록(8마디 · 짧은 곡은 바퀴)마다 한 번 고르고, 블록 끝 마디에서 다음 블록을 미리 골라
   *  장면이 바뀌면 그 마디에 필인(눈맞춤) · 다음 블록 첫 박에 같이 착지. 드럼 패턴을 바꾸면(장면 묶음이 바뀌면) 다시 고른다.
   *  (12-15) 8마디 블록은 반(4마디)으로 나눠, 지휘의 세기가 블록 처음보다 0.45 넘게 움직였고 지금 장면이 새 세기에 안 맞으면 뒤 절반에서 장면을 바꾼다
   *  (기타가 나서면 밴드도 장면째 따라간다: 투필 → 4비트 워킹처럼) */
  function bandScene(absBar) {
    if (!SCN || !S.bandScenes || !sched) return null;
    const fam = SCN.familyOf(drumPat);
    const len = SCN.blockBars(geoBars());
    const unit = len === 8 ? 4 : len; // 장면을 다시 볼 수 있는 마디 묶음
    const u = Math.floor(absBar / unit);
    const get = (k) => {
      let e = sceneMap.get(k);
      if (!e || e.family !== fam) {
        const pv = sceneMap.get(k - 1);
        const en = bandEnergy(k * unit);
        if (len === 8 && k % 2 === 1 && pv && pv.family === fam && (Math.abs(en - pv.energy) < 0.45 || SCN.fit(pv.scene, en) > 0.9)) e = { scene: pv.scene, stopBars: 0, family: fam, energy: pv.energy }; // 블록 뒤 절반: 세기가 그대로거나 지금 장면이 새 세기에도 맞으면 그대로 (장면이 너무 자주 바뀌지 않게)
        else {
          const r = SCN.pick({ family: fam, energy: en, prev: pv && pv.family === fam ? pv.scene.id : null, first: !sceneMap.size }, beatRand(compSeed ^ 0x51ED27, k)); // 장면은 블록마다 따로 굴린다 (먼저 고른 쪽이 표에 남아도 박 주사위가 안 어긋나게)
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
    return { scene: e.scene, len: unit, inBlock, change: !!pv && pv.scene.id !== e.scene.id, nextChange: !!nx && nx.scene.id !== e.scene.id, last }; // 스톱 타임은 솔로가 있을 때만이라 (잼 파트너를 지우며) 안 한다
  }
  /* 밴드 에너지 (−1 ~ 1): 판의 세기 하나 (12-25 낮, docs/pan.md '4 · 5' · 사용자: "컴핑과 판을 엮기, 드럼 베이스 판에 얹기 다 시작해보자"):
   *  전에는 반주가 판과 상관없는 네 바퀴 묶음 곡선(comp.js energyAt, 12-14)을 따라서 머리가 둘이었다 — 솔로는 판의 줄거리, 드럼 · 베이스 · 컴핑 박자는 제 곡선.
   *  이제 판이 있으면 그 마디의 판의 세기(panFlowOf의 lv)를 그대로: 장면(scene.js — 잔잔하면 투필 · 사이드 스틱, 꼭대기면 라이드 벨 · 탐) · 드럼의 세기와 변주 · 베이스(워킹 몫 · 고스트) · 컴핑 박자의 밀도가 다 같은 값을 본다.
   *  판이 없을 때(구간을 붙잡았을 때 · 코드진행 편집 중)는 예전 곡선 */
  function panAt(absBar) { // 이 마디가 판의 어디인가 → { F: 그 판의 줄거리, i: 판 안 몇째 마디 } (판이 없으면 null)
    const pan = sched && sched.pan; if (!pan || sched.hold != null || absBar < 0) return null;
    const nb = sched.win.bars, cyc = Math.floor(absBar / nb), F = panFlowOf(Math.floor(cyc / pan.cycles), pan);
    if (!F || !F.lv.length) return null;
    return { F, i: Math.min(F.lv.length - 1, (cyc % pan.cycles) * nb + (absBar % nb)) };
  }
  function bandEnergy(absBar) {
    if (!COMP) return 0;
    const p = panAt(absBar);
    if (p) return Math.max(-1, Math.min(1, p.F.lv[p.i]));
    return COMP.energyAt({ bar: absBar, cycleBars: geoBars() });
  }
  /* 판이 고른 필인 자리 (12-25 낮): 판의 구간이 바뀌며 세기가 오르는 경계의 앞 마디 — 드럼이 필인으로 넘겨 주고 베이스가 다음 근음으로 올라간다 (장면이 바뀌는 자리의 눈맞춤 필인과 같은 길).
   *  솔로는 이런 자리에서 달려 들지 않는다 (실제 솔로를 세어 보니 오르는 자리 앞 마디가 평균: pan.md '판이 곡을 읽는 법') — 넘겨 주는 건 리듬 섹션의 일 */
  function panFillBar(absBar) {
    const a = panAt(absBar), b = panAt(absBar + 1);
    if (!a || !b) return false;
    const ra = a.F.role[a.i], rb = b.F.role[b.i], la = a.F.lv[a.i], lb = b.F.lv[b.i];
    return (ra !== rb || a.F !== b.F) && (lb - la >= 0.3 || (rb === 'peak' && ra !== 'peak'));
  }
  /* 컴핑 마디 짓기: 이 마디에 걸친 칸들 → 컴핑 파트너가 칠 자리. 1 · 2단계는 리듬 없이 코드가 바뀔 때 한 번씩 길게 (손 모양에만 집중하게).
   *  예전 컴핑 리듬(comp.js planBar: 느낌마다 리듬 조각 · 앞당김 · 필인 마디 비우기 · 착지 · 장면의 밀도)은 12-24에 여기서 뗐다 — 3단계 [노래]에서 다시 쓸 재료 (comp.js는 그대로) */
  const COMP_ANT = { swing: 0.55, two: 0.55, shuffle: 0.4, bossa: 1 }; // [박자]의 앞당김 몫: 재즈 느낌만 (팝 · 발라드 · 펑크는 0)
  function planCompBar(b, info, absBar, drumBar = 0, energy = 0) {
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
      segs.push({ at: j, beats: 1, starts: inf.beatInSlot === 0, k, slot: slotAt(k) });
    }
    const lastK = segs.length ? segs[segs.length - 1].k : null;
    const onceEnd = sched.once && segs.length && mod(lastK, cycleLen()) === sched.win.last;
    const segAt = (j) => segs.findIndex((sg) => sg.at <= j && sg.at + sg.beats > j);
    const thumb = (j, len, v) => { const li = segAt(j), alt = j >= 2 && segAt(j - 2) === li && segs[li].at !== j; return { at: j, len, v, seg: li, next: false, up: false, arp: false, mute: false, part: alt ? 'alt' : 'bass' }; }; // 엄지: 그 코드의 첫 베이스는 맨 아래 음, 같은 코드에서 두 박 뒤에 또 치면 5도 (폼에 있으면)
    if (beatNow() === 'boom') { /* 붐칙 (12-25, 사용자: "붐칙은 뭐야 그것도 해봐"): 1 · 3박에 베이스 한 음, 2 · 4박에 위 음들을 짧게. 코드가 2 · 4박에서 바뀌면 그 박은 베이스 */
      const hits = [];
      for (let j = 0; j < 4; j++) { const li = segAt(j); if (li < 0) continue; if (j % 2 === 0 || segs[li].at === j) hits.push(thumb(j, 0.92, 0.82)); else hits.push({ at: j, len: 0.5, v: 0.7, seg: li, next: false, up: false, arp: false, mute: false, part: 'upper' }); }
      return { bar: absBar, plan: { hits }, segs, next: null, feel: songFeel() };
    }
    if (beatNow() === 'feel') { /* [박자] (12-24 밤, 사용자: "일단 후보1 시작해보자" → "그래! 시작"): 곡의 느낌대로 — comp.js의 리듬 조각(12-14)을 다시 쓴다.
       *  늘 한꺼번에 누른다 (사용자: "긁거나 이런건 말고"): 업 · 펼치기는 보통 누르기로, 뮤트 스크래치는 짧고 작게.
       *  앞당김(다음 코드를 반 박 먼저)은 재즈 느낌에서만 가끔 — 리얼북은 코드를 정박에 적고 당기는 건 연주자의 해석, 팝은 당길 거면 악보에 당겨 적는다 (사용자: "보통은 실제 악보에서부터 당겨서 표기되긴하는데").
       *  COMP_ANT는 코드가 바뀌는 자리의 18%쯤이 당겨지게 맞춘 값 (실제 스윙 컴핑 18%, comp.js 10차) */
      const nb = beatAt(b0 + 4), nk = nb.cyc * cycleLen() + timeline.beats[nb.g].slot, next = onceEnd ? null : slotAt(nk), feel = songFeel();
      const fillBar = !!S.drums && DR.isFillBar(drumBar, geoBars(), S.drumFill), landing = !!S.drums && DR.isFillBar(drumBar - 1, geoBars(), S.drumFill);
      const plan = COMP.planBar({ feel, density: COMP.densityOf({ feel, bpm: S.bpm, energy }), segs, nextChange: !!next && nk !== lastK, prevAnticipated: !!compPrev.anticipated, prevEmpty: !!compPrev.empty, fillBar, landing, bassOn: !!S.bass, last: compPrev.name, bar: absBar, bpm: S.bpm, ant: COMP_ANT[feel] || 0 }, R);
      plan.hits.forEach((h) => { if (h.mute) { h.len = Math.min(h.len, 0.22); h.v *= 0.7; } h.mute = false; h.up = false; h.arp = false; });
      if (onceEnd) { const li = segs.length - 1; plan.hits = plan.hits.filter((h) => h.at < segs[li].at - 1e-6 && !h.next).concat([{ at: segs[li].at, len: 4 - segs[li].at + 1.5, v: 0.86, seg: li, next: false, up: false, arp: false, mute: false }]); plan.anticipated = false; } // '한 번'의 마지막 코드는 길게 울리고 끝낸다
      compPrev = { anticipated: plan.anticipated, empty: plan.empty, name: plan.name };
      if (feel === 'bossa' && !onceEnd) { // 보사 (12-25, 사용자: "보사 넣어주고"): 엄지가 1 · 3박에 근음 · 5도를 따로 치고, 리듬 조각은 위 음들만
        plan.hits.forEach((h) => { h.part = 'upper'; });
        plan.hits = plan.hits.concat([0, 2].filter((j) => segAt(j) >= 0).map((j) => thumb(j, 1.4, 0.78))).sort((x, y) => x.at - y.at);
      }
      return { bar: absBar, plan, segs, next, nextK: nk, feel };
    }
    const hits = segs.map((sg, li) => (sg.starts || sg.at === 0 ? { at: sg.at, len: sg.beats, v: 0.8, seg: li, next: false, up: false, arp: false, mute: false } : null)).filter(Boolean);
    if (sched.once && segs.length && mod(lastK, cycleLen()) === sched.win.last) { const h = hits[hits.length - 1]; if (h && h.seg === segs.length - 1) { h.len = 4 - h.at + 1.5; h.v = 0.86; } } // '한 번'의 마지막 코드는 길게 울리고 끝낸다
    return { bar: absBar, plan: { hits }, segs, next: null, feel: songFeel() };
  }
  /* 칸의 컴핑 음: 컴핑 파트너가 고른 모양 = 지판에 보이는 폼 그대로 (얹은 맨 위 음은 텐션이어도 작게 하지 않는다 — 그 음이 주인공).
   *  12-24 밤에 잠깐 폼과 다른 자리(padVoicing)를 울렸다가 되돌림 (사용자: "아니지 아오 그러면 사기친거잖아"): 보이는 것과 들리는 것은 늘 같아야 한다 */
  function compVoice(sl, part = null) {
    if (!sl) return null;
    const vp = compPath(sl.cycle || 0);
    const vc = vp && vp[sl.i] ? vp[sl.i].cand.cells : null;
    if (!vc) return null;
    const ms = vc.map((c) => c.midi);
    /* 듣기 (12-25, 사용자: "베이스라인만 듣기 탑라인만 듣기도 만들어볼까" → "응 시작!"): 폼 · 박자는 그대로 두고 맨 아래 음이나 맨 위 음만 소리 낸다 —
     *  두 줄은 아직 '덜 뛰는 쪽을 고른 결과'라, 한 줄만 꺼내 들어 보고 의도를 어떻게 넣을지 정하려고 */
    const lo = Math.min(...ms), hi = Math.max(...ms); // 켜고 끄기 둘 (사용자: "베이스만 듣기는 베이스에, 탑라인만듣기는 탑라인만 해서 on off로 두게해줘 / 그럼이제 둘다 키면 베이스랑 탑라인만 듣고 중간꺼만 빠지는거야")
    /* 나눠 치기 (보사의 엄지 · 붐칙): bass 맨 아래 음 · alt 그 위가 5도면 그 음(아니면 맨 아래 음 한 번 더) · upper 맨 아래 음을 뺀 나머지. 폼에 있는 음만 친다 (보이는 것과 들리는 것이 같게) */
    const srt = ms.slice().sort((x, y) => x - y), ft = sl.chord.tones.find((t) => t.role === 'fifth'), fifth = srt.length > 2 && ft && mod(srt[1], 12) === ft.pc && mod(srt[0] - sl.chord.rootPc, 12) === 0 ? srt[1] : null; // 그 코드의 5도 (m7♭5면 ♭5: 보사에서 근음 ↔ ♭5로 오간다)
    const pick = part === 'bass' ? [lo] : part === 'alt' ? [fifth != null ? fifth : lo] : part === 'upper' && srt.length > 1 ? srt.slice(1) : ms;
    const heard = (m) => !(S.compHearBass || S.compHearTop) || (S.compHearBass && (m === lo || (part === 'alt' && m === fifth))) || (S.compHearTop && m === hi);
    return { midis: pick.filter(heard), w: null };
  }
  /* 컴핑 한 번 치기: 박 안 자리는 드럼과 같은 스윙으로 밀고, 사람처럼 조금 흔든다 (박 ±5ms · 세기 ±6%, 컴핑은 박에 아주 조금 뒤에 앉는다).
   *  펼치기(arp)는 아래 음부터 8분마다 한 음씩 */
  function playCompHit(h, t, spb, beatInBar, energy) {
    const cb = compBar;
    const sl = h.next ? cb.next : cb.segs[h.seg] && cb.segs[h.seg].slot;
    const v = compVoice(sl, h.part);
    if (!v || !v.midis.length) return;
    { const vp = sl ? compPath(sl.cycle || 0) : null, c = vp && vp[sl.i], sub = sl ? miSubs(sl.cycle || 0) : null; // 지금 주문의 불: 텐션을 얹은 폼 · 모달 인터체인지로 바꾼 코드를 치는 순간
      if (c && c.cand.cells.some((x) => x.ten)) briefFlash('ten', t + (h.at - beatInBar) * spb, h.len * spb);
      if (sub && sub[sl.i]) briefFlash('mi', t + (h.at - beatInBar) * spb, h.len * spb); }
    const sw = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const pos = (x) => { const f = x - Math.floor(x); const sub = Math.round(f * 4); return Math.floor(x) - beatInBar + (Math.abs(f * 4 - sub) < 1e-6 ? DR.subOffset(sub, sw) : f); };
    const human = S.drumHuman ? (R() - 0.5) * 0.01 + 0.003 : 0;
    const vol = S.chordVol * 1.2 * h.v * (1 + 0.15 * energy) * (S.drumHuman ? 0.94 + R() * 0.12 : 1);
    const F = COMP.FEELS[cb.feel] || COMP.FEELS.swing;
    const hand = F.hand || 'pick';
    backing.soloSound = S.soloInst; backing.chordSound = S.chordInst; // 피아노로 듣기 (12-20 저녁, 12-21 밤 솔로 · 코드 따로)
    if (S.soloInst === 'piano' || S.chordInst === 'piano') backing.warmPiano();
    backing.compTone = compToneNow(); // 늘 예전 합성 소리 (기타 줄 소리는 12-17 밤에 지움, compToneNow)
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
    if (h.ant && !offline) { // 당겨 친 코드: 지판도 같이 반 박 먼저 넘긴다 (보이는 것과 들리는 것이 같게)
      const k = h.next ? cb.nextK : cb.segs[h.seg].k, ms = backing.ctx ? Math.max(0, (t + pos(h.at) * spb - backing.ctx.currentTime) * 1000) : 0;
      setTimeout(() => { if (playing && partnerOn() && k > viewK && !isLine()) renderBoard(k); }, ms);
    }
    const stroke = v.midis.map((_, i) => ({ i, dt: 0, g: 1 })); // 긁지 않고 늘 한꺼번에 (12-24 밤, 사용자: "긁지도 말고")
    backing.compHit(t + pos(h.at) * spb + human, h.len * spb, v.midis, vol, v.w, { stroke, up: h.up, mute: h.mute, bright: COMP.brightOf({ hand, up: h.up, v: h.v * (1 + 0.15 * energy) }), tone });
  }
  /* 잼 파트너 (12-19, 가이드톤 친구에서 이름을 되돌림 · guide.js · docs/guide.md): 바퀴마다 줄을 지어 두고(앞 바퀴 끝에서 이어서), 마디 첫 박에 그 마디 음을 예약한다.
   *  8분 뒷박은 드럼과 같은 스윙으로 민다. 소리는 audio.js jam (둥근 재즈 기타), 지판에는 치는 음 자리에 연보라 고리 */
  let guideCache = { sig: '', cycles: [], seed: 1 };
  let editStash = null; // 코드진행 편집을 여는 동안 맡아 둔 판 { play, sig } (12-23 밤)
  let lastPlay = null; // 멈춘 자리 (12-21 밤): [시작]은 같은 판을 이어서, [다시 짜기]를 눌러야 새 판 { sig, keep }
  let guidePlaceLast = null;
  let guideTail = null; // 잼 파트너가 마지막으로 예약한 음 (판 끝 맺음음을 그 둘레에서, 12-21)
  let panNextTimer = 0; // 판이 끝나고 다음 곡으로 넘어가기까지 (12-21)
  let panShown = null; // 구성표에 보여 줄 판 (재생을 시작할 때 미리 지은 것)
  function guideBars() {
    const bars = [];
    for (let i = 0; i < song.length; i++) {
      const v = song.view(i);
      const bar = (bars[v.bar] = bars[v.bar] || { cells: [], used: 0 });
      const fn = v.key && TT.guide.funcOf ? TT.guide.funcOf(mod(v.chord.rootPc - v.key.pc, 12), TT.guide.famOf(v.chord), v.key.mode) : 'x'; // 기능 (12-19 밤): 그 칸의 키(곡 안에서 잠깐 옮긴 키까지)에서 T · S · D · d
      bar.cells.push({ chord: v.chord, start: bar.used, beats: v.beats, scale: tonesOfSlot(v, v.chord, v.key).map((t) => t.pc), fn, slot: i }); // slot: 곡의 몇째 칸 (약속한 텐션을 컴핑 칸에 잇는다, 12-21) // scale: 텐션 · 양념이 고를 스케일, fn: 잼 파트너가 기능이 맞는 실제 마디를 고를 때
      bar.used += v.beats;
    }
    return bars;
  }
  function guideSig() { // 잼 파트너 줄을 다시 지어야 하는지 가르는 열쇠 (곡 · 층 · 키 · 느낌 · 빠르기 띠)
    const feel = drumPat && drumPat.feel === 'straight' ? 'straight' : 'swing';
    return JSON.stringify(song.toJSON().bars) + '|' + S.guideOrn + '|' + S.guideCt + '|' + S.guidePass + '|' + S.guideVar + S.guideMi + S.guideAlt + '|' + song.key.pc + song.key.mode + '|' + feel + '|' + (S.guideDt ? 'dt' : ''); // 빠르기는 빼고 (12-22: 판마다 정한 띠, guideCache.band)
  }
  function guidePlan(c) {
    if (!TT.guide || !song || !song.length) return null;
    const feel = drumPat && drumPat.feel === 'straight' ? 'straight' : 'swing'; // 곡의 느낌 (이 곡의 드럼 · 패턴): 스트레이트면 코드 바뀌는 자리에서 짓는 리듬 (12-19)
    const band = guideCache.band != null ? guideCache.band : Math.round(S.bpm / 15); // 빠르기 띠: [코드톤]이 빠르기가 비슷한 실제 솔로를 고른다. 판을 새로 짤 때 정하고 판 안에서는 그대로 (12-22, 사용자: 좋은 라인을 붙잡아 느리게 따라 쳐도 같은 라인)
    const sig = guideSig();
    if (guideCache.sig !== sig) guideCache = { sig, cycles: [], seed: guideCache.seed, band: guideCache.band, style: guideCache.style, dt: dtWant(band) }; // dt: [더블타임]을 누르면 같은 씨앗으로 새로 (12-24)
    const dt = guideCache.dt != null ? guideCache.dt : dtWant(band); // 판을 새로 짤 때 정한다. 단계와 상관없이 같은 값 (뼈대가 달라지는 일이라 [연주]와 안 묶는다) · [코드톤]이 꺼졌으면 엔진이 무시
    const bars = guideBars();
    for (let cc = guideCache.cycles.length; cc <= c; cc++) {
      let seed = guideCache.seed + cc * 7919;
      const rng = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let tt = Math.imul(seed ^ (seed >>> 15), 1 | seed); tt = (tt + Math.imul(tt ^ (tt >>> 7), 61 | tt)) ^ tt; return ((tt ^ (tt >>> 14)) >>> 0) / 4294967296; };
      const prev = cc > 0 ? guideCache.cycles[cc - 1].state : null;
      guideCache.cycles.push(TT.guide.planCycle(bars, { rng, state: prev, nextFirst: bars[0].cells[0].chord, orn: S.guideOrn && S.guideCt, ct: S.guideCt, pass: S.guidePass && S.guideCt, ten: S.guidePass && S.guideCt, blue: S.guideVar && S.guideCt, mi: S.guideMi && S.guideCt, alt: S.guideAlt && S.guideCt, style: (guideCache.style != null ? guideCache.style : S.jamStyle) || null, /* 스타일은 판을 새로 짤 때 정한다 (12-23, 사용자: "치는중에 스타일칩을 바꾸면 그때 새로짜는거야? 그건 우리 새로짜기 정책에 안맞는데") */ fill: S.guideCt /* 필인은 늘 뼈대에 짓고 [연주]를 켰을 때만 들린다 (12-23 밤) */, pent: S.guidePass && S.guideCt, key: { pc: song.key.pc, mode: song.key.mode }, two: true, pan: sched && sched.pan ? { bars: sched.pan.cycles * bars.length, at: (cc % sched.pan.cycles) * bars.length, n: sched.pan.n || 1 } : null, /* 판 (12-21): 판 첫 바퀴에서 판 길이에 맞춘 줄거리 (한 곡 계속이면 판마다 새로) */ flow: panFlowSlice(cc, bars.length), /* 줄거리는 판이 짜서 넘긴다 (12-25) */ colorPlan: panColorSlice(cc), /* 색도 판이 짜서 넘긴다 (12-25) */ /* 펜타는 [사이 음] 안에 (12-20, 사용자: "사이음, 텐션, 펜타가 서로 같은계열이고 / 꾸밈은 논다이아토닉쓰는 꾸밈단계": 3화음 칸에서만) */ feel, /* 두 마디 묶음이 기본 (12-20 아침, 사용자: "두마디만이 아니라 섞어서 잘 치는거 얘기하는거지? 승인!": 맞는 자리가 없으면 한 마디씩) */ bpm: band * 15, dt: dt && !panDtAt(cc), dtBars: dt && panDtAt(cc) ? panDtAt(cc).bars : null /* [더블타임]을 켰으면 판이 고른 마디만 잘게 (12-25 낮: 다 같이 한 코러스 · 솔로만 몇 마디) · 판이 없으면 전처럼 늘 */ }));
    }
    return guideCache.cycles[c];
  }
  /* 잼 파트너의 고리를 그릴 자리. 손 자리 (12-20, 사용자: "손자리에 6음 5음 박스 / 딱 그래픽만 연관있게 박스 벗어나면 걍 아무렇게나 가도 되니까 (되면하고 안되면 말고) / 박스에 표시되게만 해줘"):
   *  6줄 폼 · 5줄 폼 · 박스를 켰으면 그 안에서 나는 음은 안 자리에 (지판 점도 안 자리에만 그린다: renderBoard). 소리는 그대로, 그림만.
   *  밖의 음은 손 자리에서 덜 벗어난 자리 → 앞 고리에서 가까운 자리. 자유면 전처럼 앞 고리에서 가까운 자리 */
  const holdOff = (p) => { // 손 자리에서 몇 프렛 벗어났나: 박스는 네 프렛 밖으로, 폼은 그 줄의 테두리 밖으로
    const f = holdForm();
    if (!f) return Math.max(0, S.jamHoldLo - p.fret, p.fret - (S.jamHoldLo + 3));
    const r = f.rows.find((x) => x.string === p.string);
    return r ? Math.max(0, r.lo - p.fret, p.fret - r.hi) : 99;
  };
  function guidePlace(midi) {
    const ps = FB.placesOf(midi);
    if (!ps.length) return null;
    const ref = guidePlaceLast || { string: 3, fret: 5 };
    const far = (p) => Math.abs(p.fret - ref.fret) + Math.abs(p.string - ref.string);
    const hold = holdOn();
    const p = (hold && ps.find(holdInside)) || ps.slice().sort((a, b) => (hold ? holdOff(a) - holdOff(b) : 0) || far(a) - far(b))[0];
    guidePlaceLast = p;
    return p;
  }
  /* 손 자리 점수제 (12-21, 사용자와 같이 정함. 사용자: "좌표 점수제같은걸 해가지고 점수 비교해서 더 편한곳을 만들어내는건 어떤가 / 치고있는음 기준으로 어느손가락이 친다고 예상을 해보는거야"
   *    · "4개로 보면될듯!" · "2점이 맞아" · "따로 만들지말고 내장시켜버리면 될꺼야 어차피 지금 치는폼이 거의 참고가 안되고있는게 맞으니"):
   *  ① 닻: 6줄 폼은 6번줄의 7도 프렛, 5줄 폼은 5번줄의 7도 프렛에 검지 (박스는 박스 첫 프렛). 손 4칸 = 검지 · 중지 · 약지 · 새끼가 칸마다 하나씩.
   *     예: C 메이저 6줄 폼이면 검지 7프렛(시) · 4칸 7 ~ 10 → 한 옥타브 위 레는 4번줄 12프렛(손을 옮김)이 아니라 3번줄 7프렛(검지 그대로)
   *  ② 점수 (낮을수록 편함): 4칸 안 0 · 같은 손가락으로 바로 위 줄 같은 칸(굴리기) 1 · 같은 손가락으로 옆 줄 다른 칸(대각선 점프) 2 · 한 칸 뻗기(검지 뒤 · 새끼 앞)는 손가락을 따라 1 ~ 4 (아래 placePath) · 손 옮기기 3 + 옮긴 칸,
   *     빠른 음(간격 0.25초 아래)은 움직임 점수 ×1.5 · 0.75초 넘게 쉬면 손 옮기기는 공짜 · 닻(박스)을 떠나 있으면 음마다 칸당 1 (빌렸다가 돌아오게) · 개방현은 1
   *  ③ 바퀴 하나의 음 전체에서 점수 합이 가장 낮은 길 (동적 계획법). 반 키 낮은 대목처럼 음이 한 칸 비켜 이어지면 손도 저절로 옮겨 가고, 말이 끝나면 닻으로 돌아온다.
   *  그림만: 소리는 그대로 (사용자: "그래야해!"). [자유]는 예전대로 (앞 고리에서 가까운 자리) */
  const placeCache = new Map();
  function holdAnchor() {
    if (holdBox()) return S.jamHoldLo;
    const f = holdForm();
    if (!f) return null;
    const s0 = f.shape === '1-2' ? 5 : 6;
    let a = f.T - FB.midiAt(s0, 0) - 1;
    if (a < 0) a += 12;
    return a;
  }
  function guidePlacements(cyc) {
    if (holdClassic() && song) { // 클래식 운지 (12-23): 닻 없이 법칙대로, 바퀴마다 앞 바퀴 끝 손에서 이어서
      const sigC = (c) => `${c}|classic|${guideCache.seed}|${guideCache.dt ? 1 : 0}|${guideCache.sig}|${S.bpm}`;
      if (placeCache.has(sigC(cyc))) return placeCache.get(sigC(cyc));
      const plan = guidePlan(cyc);
      if (!plan) return null;
      const notes = [];
      plan.bars.forEach((ns, b) => (ns || []).forEach((q) => notes.push({ q, midi: q.midi, t: b * 4 + q.at })));
      notes.sort((a, b) => a.t - b.t);
      const prevMap = placeCache.get(sigC(cyc - 1));
      const out = TT.fingering.classicPath(notes, 'strict', 60 / Math.max(30, S.bpm), prevMap ? prevMap.lastPos : null);
      if (placeCache.size > 48) placeCache.delete(placeCache.keys().next().value);
      placeCache.set(sigC(cyc), out);
      return out;
    }
    if (!holdOn() || !song) return null;
    const anchor = holdAnchor();
    if (anchor == null) return null;
    const sigOf = (c) => `${c}|${S.jamHold}|${S.jamHoldShape}|${S.jamHoldLo}|${song.key.pc}${song.key.mode}|${guideCache.seed}|${guideCache.dt ? 1 : 0}|${guideCache.sig}|${S.bpm}`;
    const sig = sigOf(cyc);
    if (placeCache.has(sig)) return placeCache.get(sig);
    const plan = guidePlan(cyc);
    if (!plan) return null;
    const notes = [];
    plan.bars.forEach((ns, b) => (ns || []).forEach((q) => notes.push({ q, t: b * 4 + q.at })));
    notes.sort((a, b) => a.t - b.t);
    const prevMap = placeCache.get(sigOf(cyc - 1));
    const out = placePath(notes.map((nn) => ({ q: nn.q, midi: nn.q.midi, t: nn.t })), anchor, prevMap && prevMap.lastIdx != null ? prevMap.lastIdx : anchor, 60 / Math.max(30, S.bpm));
    if (placeCache.size > 48) placeCache.delete(placeCache.keys().next().value);
    placeCache.set(sig, out);
    return out;
  }
  /* 음 차례 notes [{ q, midi, t(박) }] → 손 자리 점수가 가장 낮은 길: Map(q → { string, fret }), lastIdx = 끝의 검지 프렛 (guidePlacements · 시험)
   *  한 칸 뻗기 (12-21, 사용자: "검지로 5번프렛 치고있으면 2번줄의 G#이 칸을 벗어나더라도 더 우선권이고 / 검지가 아닐떄는 1번줄의 Ab이 더 우선권 … 검지로 5번프렛을 잡고있는경우는 반음 미끄러지면 되니끼 1번줄 Ab도 상당히 좋아 /
   *    반대로 새끼로는 2번줄 G음 잡고있을때는 그 옆에 G#으로 치는게 좋고" · "이걸 꼭 프렛 꼭짚어서 말고 그 경우의수대로"):
   *  박스 첫 칸의 한 칸 뒤 = 검지 · 끝 칸의 한 칸 앞 = 새끼. 그 손가락이 놀고 있으면 검지 뒤 1.5 · 새끼 앞 2, 같은 손가락이 같은 줄에서 반음 미끄러지면 1,
   *  그 손가락이 다른 줄 음을 잡고 있으면 뻗기 2 + 대각선 점프 2 = 4 */
  function placePath(notes, anchor, startIdx, spb) { return TT.fingering.boxPath(notes, anchor, startIdx, spb); } // 계산은 fingering.js로 옮김 (12-23: 클래식 운지와 같은 자리에서 견주려고)
  function scheduleGuideBar(cyc, songBar, t, spb) {
    const plan = guidePlan(cyc);
    if (songBar === sched.win.bar0 && sched.pan && S.panAfter === 'stay') guidePlan(cyc + sched.pan.cycles); // 한 곡 계속 (12-21): 판 하나만큼 앞 바퀴까지 바퀴마다 한 바퀴씩 미리 지어 둔다 (판 끝에서 한꺼번에 짓다가 소리가 밀리지 않게)
    const placed = guidePlacements(cyc); // 손 자리 점수제로 미리 고른 자리 (박스 · 폼일 때, 12-21)
    const notes = plan && plan.bars[songBar];
    if (!notes || !notes.length) return;
    const sw = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    // sx: 16분 줄은 스윙으로 늦추지 않는다 · wp: 사이 음 16분은 늦춘 8분 뒷박에 맞춰 비례로 (앞 반 박 0 ~ 뒷박, 뒤 반 박 뒷박 ~ 1) (12-19)
    const pos = (x, sx, wp) => { const f = x - Math.floor(x), s8 = DR.subOffset(2, sw); if (sx) return x; if (wp) return Math.floor(x) + (f <= 0.5 ? (f / 0.5) * s8 : s8 + ((f - 0.5) / 0.5) * (1 - s8)); return Math.floor(x) + (Math.abs(f - 0.5) < 1e-6 ? s8 : f); };
    // 스윙을 입힌 뒤 시간 차례로 줄 세우고, 길이는 다음 음 앞에서 놓는다 (12-19: 실제 솔로를 빌려 오면 셋잇단 · 16분이 섞여 8분 뒷박만 늦추면 겹칠 수 있다)
    /* 더블타임 음 (q.dt, 12-24): 자리 · 길이는 곡의 박이고 sx · wp의 뜻은 엔진 쪽 박(곡의 반 박)이라, 스윙은 엔진 쪽 박에서 입히고 반으로 접는다 —
     *  곡의 16분 e · a가 늦춰지고 곡의 8분 뒷박(엔진의 정박)은 제자리: 드럼은 느린 4박 그대로인 위에서 솔로만 두 배로 가는 더블타임 느낌.
     *  [연주]를 끈 판(plan.calm: 타겟음 · 접근음만)은 더블타임을 끈 것과 같은 느낌이어야 해서 곡의 박에서 비례로 — 곡의 8분 뒷박이 드럼의 스윙 뒷박에 앉는다 (스트레이트면 둘 다 제자리) */
    const posQ = (q, x) => (!q.dt ? pos(x, q.sx, q.wp) : plan.calm ? pos(x, false, true) : pos(x * 2, q.sx, q.wp) / 2);
    const items = notes.map((q) => ({ q, s: posQ(q, q.at), e: posQ(q, q.at + q.dur) })).sort((a, b) => a.s - b.s);
    /* 곧은 16분 줄(sx) 바로 앞 음은 스윙으로 늦추지 않는다 (12-24 검토): 늦춘 8분 뒷박(0.64) · 셋잇단(0.67) 뒤에 줄의 a(0.75)가 붙어 40 ~ 66ms 간격이 됐다 (♩62 더블타임 · ♩100 스윙). 줄과 한 덩이로 정박의 반에서 */
    items.forEach((it, i) => {
      const nx = items[i + 1], u = it.q.dt ? 2 : 1;
      if (plan.calm || !nx || it.q.sx || !nx.q.sx) return;
      const x = it.q.at * u, y = nx.q.at * u, b0 = Math.floor(x + 1e-9), half = (b0 + 0.5) / u;
      if (Math.floor(y + 1e-9) === b0 && x - b0 > 0.4 && y - x < 0.26 && it.s > half + 1e-6 && !(i && items[i - 1].s > half - 0.1 / u)) it.s = half;
    });
    items.forEach((it, i) => { const nx = items[i + 1]; if (nx && (it.e > nx.s || Math.abs(it.q.at + it.q.dur - nx.q.at) < 1e-6)) it.e = nx.s; }); // 붙어 있던 음은 스윙 뒤에도 붙게
    items.forEach(({ q, s: ps, e: pe }) => {
      const at = t + ps * spb + (S.drumHuman ? (R() - 0.5) * 0.008 : 0);
      const dur = Math.max(0.04, (pe - ps) * spb * 0.96); // 끝도 스윙 자리로 (12-19: 뒷박 음이 다음 음까지 겹치던 것)
      backing.jam(at, dur, q.midi, 0.95 * Math.pow(10, (q.vel || 0) / 20) * (S.soloVol / DEFAULTS.soloVol)); // 셈여림 (12-19 밤, guide.js addDynamics: 음마다 dB) · 솔로 음량 (12-21 밤, EQ 탭)
      guideTail = q.midi;
      if (q.alt) briefFlash('alt', at, dur); else if (q.vari) briefFlash(q.variKind === 'b3' || q.variKind === 'b5' ? 'blue' : 'mi', at, dur); // 지금 주문의 불: 그 색을 치는 순간
      if (q.dt) briefFlash('dt', at, dur);
      const delay = backing.ctx ? Math.max(0, (at - backing.ctx.currentTime) * 1000) : 0;
      if (!offline) setTimeout(() => { if (!playing || !jamOn()) return; const pq = placed && placed.get(q); if (pq) guidePlaceLast = pq; board.jam(pq || guidePlace(q.midi), dur); if (pq && holdClassic() && pq.pos != null && pq.pos !== classicLo) { classicLo = pq.pos; board.hand({ lo: classicLo, hi: classicLo + 3 }, 'on'); } }, delay); // 클래식이면 띠가 손을 따라 (12-23) // 자리는 그릴 때 정한다 (치는 중에 손 자리를 바꾸거나 박스를 끌어도 바로)
    });
  }
  /* 박마다 주사위 (12-22, 미디로 받기): 컴핑 리듬 · 베이스 · 드럼 · 사람 손맛을 이 판의 씨앗(compSeed) × 박 번호에서 뽑는다.
   *  그래서 판을 처음부터 끊지 않고 들었으면 미디로 받은 것도 들은 그대로. 소리를 만드는 쪽(audio.js)의 흔들림은 이 주사위를 안 쓴다 (받아 적을 때는 그 쪽을 안 지나니까) */
  function beatRand(seed, n) {
    let s = Math.imul((seed | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((n | 0) + 0x632BE5AB, 0xC2B2AE35);
    s ^= s >>> 16;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  let R = Math.random; // 지금 박의 주사위
  const absBeatOf = (b) => { const a = beatAt(b); return a.cyc * timeline.perLoop + a.g; }; // 곡에서 몇째 바퀴의 몇째 박: 되감아도 · 같은 판을 되풀이해도 · 구간으로 붙잡아도 같은 박 번호
  const geoBars = () => (sched.hold != null ? barsPerCycle() : sched.win.bars); // 밴드가 보는 한 바퀴 마디 수: 구간으로 붙잡았으면 곡 전체 (들은 그대로)
  function scheduleBeat(b, t, spb) {
    if (b >= 0) R = beatRand(compSeed, absBeatOf(b));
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
    if (S.click) backing.click(t, info.beatInBar === 0, S.clickVol);
    // 밴드가 같이 보는 것 (12-14): 에너지(바퀴 묶음 곡선) · 프레이즈 안 마디 (드럼 마디 번호로)
    if (sched.hold != null && mod(sched.rel0 + b, sched.win.wl) === 0) { if (!sched.snap) sched.snap = { bandLast, bandSt }; else ({ bandLast, bandSt } = sched.snap); compBar = null; compPrev = {}; } // 구간 반복: 바퀴마다 같은 자리에서 시작 (12-22)
    const absBar = Math.floor(absBeatOf(b) / 4); // 되감아도 · 같은 판을 되풀이해도 같은 장면 (12-21 밤)
    const drumBar = sched.hold != null ? cyc * barsPerCycle() + s.bar : cyc * sched.win.bars + s.bar - sched.win.bar0;
    const energy = bandEnergy(absBar);
    const scn = bandScene(absBar);
    if (scn && info.beatInBar === 0) sceneNow = scn;
    const sceneFill = (!!scn && scn.last && scn.nextChange) || panFillBar(absBar); // 장면이 바뀌기 앞 마디 · 판이 고조되는 경계 앞 마디: 필인으로 신호
    const dtBand = bandDt(cyc), lastBarOfCyc = sched.pan && s.bar === sched.win.bar0 + sched.win.bars - 1, firstBarOfCyc = sched.pan && s.bar === sched.win.bar0;
    const dtEdge = !!lastBarOfCyc && bandDt(cyc + 1) !== dtBand, dtEnter = !!firstBarOfCyc && cyc > 0 && bandDt(cyc - 1) !== dtBand; // 더블타임으로 넘어가거나 돌아오는 바퀴의 앞 마디: 필인 · 첫 마디: 같이 착지
    if (jamOn() && info.beatInBar === 0) scheduleGuideBar(cyc, s.bar, t, spb); // 잼 파트너: 마디마다
    let compSubs = null; // 이 박에서 컴핑이 치는 16분 칸 (드럼 스네어 콤핑이 비켜 간다)
    if (S.chords && partnerOn() && COMP) { // 코드 소리는 컴핑 파트너만 (12-24: 예전 반주 코드 · 컴핑 리듬은 지움, 끄면 드럼 · 베이스만)
      if (!compBar || compBar.bar !== absBar) compBar = planCompBar(b, info, absBar, drumBar, energy);
      const here = compBar.plan.hits.filter((h) => h.at >= info.beatInBar - 1e-6 && h.at < info.beatInBar + 1 - 1e-6);
      compSubs = new Set(here.map((h) => Math.round((h.at - info.beatInBar) * 4)));
      here.forEach((h) => playCompHit(h, t, spb, info.beatInBar, energy));
    }
    if (S.drums && drumPat) { // 마디 번호는 처음부터 이어서 세고, '진행 끝마다' 필인은 구간(곡·진행) 한 바퀴마다
      if (dtBand) { // 다 같이 더블타임: 곡의 한 박에 드럼 두 박 (곡의 한 마디 = 드럼 두 마디)
        briefFlash('dt', t, spb * 1.05);
        for (let h = 0; h < 2; h++) {
          const eb = info.beatInBar * 2 + h, dBar = drumBar * 2 + (eb >= 4 ? 1 : 0), second = eb >= 4;
          DR.scheduleBeat(backing, drumPat, { t: t + h * spb / 2, spb: spb / 2, beat: eb % 4, bar: dBar, barCount: geoBars() * 2 },
            { swing: S.drumSwing / 100, fill: 'none', comp: S.drumComp, human: S.drumHuman, volume: S.drumVolume, vary: true, rng: R, energy, phraseBar: mod(dBar, 4), avoidSubs: null,
              scene: scn ? scn.scene.drum : null, stop: false, forceFill: second && (sceneFill || dtEdge || DR.isFillBar(drumBar, geoBars(), S.drumFill)), blockStart: !second && ((!!scn && scn.inBlock === 0 && (scn.change || absBar === 0)) || dtEnter), blockLast: second && !!scn && scn.last, phraseStart: mod(dBar, 4) === 0 });
        }
      } else DR.scheduleBeat(backing, drumPat, { t, spb, beat: info.beatInBar, bar: drumBar, barCount: geoBars() },
        { swing: S.drumSwing / 100, fill: S.drumFill, comp: S.drumComp, human: S.drumHuman, volume: S.drumVolume, vary: true, rng: R, energy, phraseBar: mod(drumBar, 4), avoidSubs: compSubs,
          scene: scn ? scn.scene.drum : null, stop: false, forceFill: sceneFill || dtEdge, blockStart: (!!scn && scn.inBlock === 0 && (scn.change || absBar === 0)) || dtEnter, blockLast: !!scn && scn.last, phraseStart: mod(drumBar, 4) === 0 });
    }
    if (info.beatInSlot === 0) {
      const dur = s.beats * spb, miNow = miSubs(cyc); // 모달 인터체인지 칸이면 베이스도 바뀐 코드로
      let bm = S.bass && BAND ? BAND.bassMode(S.bassStyle, S.drumPattern, drumPat && drumPat.feel) : 'simple';
      if (bm !== 'simple' && scn && scn.scene.bass) bm = scn.scene.bass; // 장면이 정한 베이스 (워킹 보사 · 근음만 · 투필 …, 12-14 밤)
      if (S.bass && bm !== 'simple') { // 드럼 따라: 칸마다 그때그때 (다음 칸을 보고 접근음). 바퀴마다 다르다. docs/band.md
        const nk = sched.once && mod(k, cycleLen()) === sched.win.last ? null : nextK(k); // '한 번'의 마지막 칸은 다음이 없다(근음을 길게)
        const nx = nk == null ? null : slotAt(nk);
        // 필인 마디를 끝내는 칸이면 다음 근음으로 올라가는 필 (드럼과 같은 마디 번호, 드럼 소리를 꺼도)
        const fill = !!nx && info.beatInBar + s.beats >= 4 && (DR.isFillBar(drumBar, geoBars(), S.drumFill) || sceneFill);
        const chordHere = (miNow && miNow[mod(k, cycleLen())]) || s.chord, bv = 1 + 0.08 * energy; // 에너지 (12-14)
        /* 다 같이 더블타임이면 두 배로 걷는다: 칸을 엔진 박(곡의 반 박)으로 펴서 엔진 마디(네 박)마다 한 줄씩 — 앞 토막의 '다음 코드'는 같은 코드, 마지막 토막만 진짜 다음 코드 */
        const U = dtBand ? 2 : 1, eb0 = info.beatInBar * U, total = s.beats * U;
        for (let e0 = 0; e0 < total; ) {
          const len = dtBand ? Math.min(total - e0, 4 - ((eb0 + e0) % 4)) : total, lastChunk = e0 + len >= total, at = (eb0 + e0) % 4;
          const line = BAND.bassLine({
            style: bm, chord: chordHere, beats: len, next: lastChunk ? (nx ? nx.chord : null) : chordHere, key: s.key, prev: bandLast, state: bandSt, rng: R, at,
            swing: drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5, fill: fill && lastChunk, target: null, nextTarget: null, move: 0.5, energy,
          });
          const bnotes = BAND.ghosts ? BAND.ghosts(line.notes, bm === 'two' && !fill ? 'two' : line.style || bm, R, energy, { bpm: S.bpm * U, at, ballad: bm === 'ballad' }) : line.notes;
          const t0 = t + e0 * (spb / U);
          bnotes.forEach((q) => { // 사람처럼 (드럼과 같은 설정): 박 ±3ms · 세기 ±5%, 1 · 3박은 아주 조금 세게 (12-14)
            const hm = S.drumHuman ? (R() - 0.5) * 0.006 : 0;
            const hv = S.drumHuman ? (0.95 + R() * 0.1) * (Math.abs(((at + q.beat) % 2)) < 1e-6 ? 1.04 : 1) : 1;
            backing.bassPluck(t0 + q.beat * (spb / U) + hm, q.dur * (spb / U), q.midi, S.bassVol * q.vel * bv * hv);
          });
          bandLast = line.last;
          bandSt = line.state;
          e0 += len;
        }
      } else if (S.bass) {
        const bn = AU.bassNotes(s.chord);
        if (s.beats >= 4) {
          backing.bass(t, 2 * spb, bn.root, S.bassVol);
          backing.bass(t + 2 * spb, 2 * spb, bn.fifth, S.bassVol);
        } else {
          backing.bass(t, dur, bn.root, S.bassVol);
        }
      }
    }
    queue.push({ t, k, info });
  }
  /* 미디로 받기 (12-22, 사용자: "오늘은 솔로를 만들어보고싶다 녹음을 하고싶다하면 방법이 2개인데 / 1. 로직에 앱을 연결해서 실제기타 솔로 녹음만 즐기다가 마지막에 앱에서 미디 백킹을 다운받아서 로직에 넣기 /
   *    2. 앱에서 미디를 다운받아서 기본적으로 앱이 생성한 솔로 라인을 참고해서, 앱은끄고 로직에서만 실제녹음 이어가기" → "2번 미디 내보내기 기능은 설명없이 그냥 만들면 되잖아?"):
   *  이번 판(판이 없으면 곡 한 판 길이)을 .mid 하나로 — 솔로(잼 파트너) · 컴핑 · 베이스 · 드럼(GM 10번 채널) 트랙, 템포 · 4/4 · 코드가 바뀌는 자리마다 코드 이름 마커, 끝에 맺음.
   *  재생 스케줄러에 받아 적는 반주를 끼우고 소리 없이 판을 한 번 돈다 (박마다 주사위가 판의 씨앗에서 나와서, 처음부터 끊지 않고 들은 판이면 들은 그대로). 켜 둔 악기만 */
  let offline = false;
  const GM_DRUM = { kick: 36, snare: 38, rim: 37, hat: 42, open: 46, pedal: 44, ride: 51, crash: 49, tomHi: 48, tomLo: 45, brush: 38, shaker: 82, bell: 53, swell: 57 };
  function panEvents() {
    if (!song || isEmpty()) return null;
    const n0 = timeline.perLoop;
    const live = playing && sched && sched.pan ? sched.pan : null;
    const kp = live ? null : loopBase && loopBase.pan ? loopBase.pan : lastPlay && lastPlay.keep && lastPlay.keep.pan ? lastPlay.keep.pan : null; // 구간 반복 중이면 붙잡기 전 판
    const P = live ? live.cycles : kp ? kp.cycles : panShown ? panShown.cycles : panCycles(barsPerCycle());
    const no = live ? live.no || 0 : kp ? kp.no || 0 : panShown ? panShown.no || 0 : 0;
    const spb = 60 / Math.max(30, S.bpm);
    const ev = [], soloK = 0.95 * (S.soloVol / DEFAULTS.soloVol) || 1;
    const put = (tr, t, d, m, v) => { if (m == null || !(d > 0) || !(v > 0)) return; ev.push({ tr, t, d, m: Math.round(m), v }); };
    const rec = {
      ctx: { currentTime: 0 }, bus: true, now: 0, latency: 0,
      click() {}, warmPiano() {}, stopPreview() {},
      chord(t, dur, midis, vol = 1, w = null) { midis.forEach((m, i) => put(1, t, dur, m, (vol / (S.chordVol || 1)) * 0.8 * (w && w[i] != null ? w[i] : 1))); },
      compHit(t, dur, midis, vol = 1, w = null, { stroke = null, strum = 0.01, up = false, mute = false } = {}) { // audio.js compHit과 같은 줄 차례 · 시각
        if (!midis || !midis.length) return;
        const ord = midis.map((m, i) => i).sort((a, b) => midis[a] - midis[b]);
        const plan = stroke || (up ? ord.slice().reverse() : ord).map((i, k) => ({ i: ord.indexOf(i), dt: k * strum, g: up ? 0.82 : 1 }));
        plan.forEach(({ i, dt, g }) => { const j = ord[i]; if (j == null) return; put(1, t + dt, mute ? 0.07 : Math.max(0.06, dur - dt), midis[j], (vol / ((S.chordVol || 1) * 1.2)) * g * (mute ? 0.55 : 1) * (w && w[j] != null ? w[j] : 1)); });
      },
      bass(t, dur, m, vol = 1) { put(2, t, dur, m, vol / (S.bassVol || 1)); },
      bassPluck(t, dur, m, vol = 1) { put(2, t, dur, m, vol / (S.bassVol || 1)); },
      jam(t, dur, m, vol = 1) { put(0, t, dur, m, vol / soloK); },
      rec(inst, t, vel) { if (GM_DRUM[inst]) put(3, t, 0.12, GM_DRUM[inst], vel / (S.drumVolume || 1)); },
    };
    const was = { backing, sched, queue, compBar, bandLast, bandSt, sceneNow, guideTail, guidePlaceLast, R };
    backing = rec; offline = true;
    sched = { beat: 0, win: { ws: 0, wl: n0, first: 0, last: cycleLen() - 1, bar0: 0, bars: barsPerCycle(), range: false }, cyc0: no * P, loopOff: 0, rel0: 0, once: false, startAt: 0, endTime: 0, nextTime: 0, spb, timer: 0, hold: null, pan: { cycles: P, n: (live || kp || {}).n || S.panLen || 1, no, end: P * n0, done: false } };
    queue = []; compBar = null; compPrev = {}; bandLast = null; bandSt = null; guideTail = null; guidePlaceLast = null;
    try {
      for (let b = 0; b < P * n0; b++) scheduleBeat(b, b * spb, spb);
      scheduleEnding(P * n0 * spb, spb);
    } finally {
      ({ backing, sched, queue, compBar, bandLast, bandSt, sceneNow, guideTail, guidePlaceLast, R } = was);
      offline = false;
    }
    const markers = []; let lastSym = null; // 코드가 바뀌는 자리마다 코드 이름 (같은 코드가 이어지면 한 번)
    for (let c = 0; c < P; c++) for (let i = 0; i < cycleLen(); i++) { const sym = slotAt(i).chord.symbol; if (sym !== lastSym) markers.push({ beat: c * n0 + timeline.starts[i], text: sym }); lastSym = sym; }
    return { ev, markers, spb, P, no, beats: P * n0 };
  }
  // 미디 파일 (형식 1 · 480틱): 0 지휘(이름 · 템포 · 박자 · 마커) · 솔로 · 컴핑 · 베이스 · 드럼(채널 10). 빈 트랙은 뺀다. 같은 음이 겹치면 앞 음을 뒤 음 앞에서 놓는다
  function midiBytes({ ev, markers, spb }) {
    const PPQ = 480, tk = (sec) => Math.max(0, Math.round((sec / spb) * PPQ));
    const vlq = (n) => { const o = [n & 0x7f]; n = Math.floor(n / 128); while (n > 0) { o.unshift((n & 0x7f) | 0x80); n = Math.floor(n / 128); } return o; };
    const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const ascii = (s) => Array.from(String(s).replace(/♭/g, 'b').replace(/♯/g, '#').replace(/°/g, 'dim').replace(/ø/g, 'm7b5').replace(/Δ/g, 'maj')).map((ch) => (ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : 63));
    const meta = (type, data) => [0xff, type].concat(vlq(data.length), data);
    const chunk = (items) => {
      items.sort((a, b) => a.tick - b.tick || a.ord - b.ord);
      const body = []; let last = 0;
      items.forEach((it) => { vlq(it.tick - last).forEach((x) => body.push(x)); it.data.forEach((x) => body.push(x)); last = it.tick; });
      [0, 0xff, 0x2f, 0].forEach((x) => body.push(x));
      return [0x4d, 0x54, 0x72, 0x6b].concat(u32(body.length), body);
    };
    const tempo = Math.round(spb * 1e6);
    const tracks = [chunk([{ tick: 0, ord: 0, data: meta(0x03, ascii('Guitar-trainer')) }, { tick: 0, ord: 1, data: meta(0x51, [(tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255]) }, { tick: 0, ord: 2, data: meta(0x58, [4, 2, 24, 8]) }]
      .concat(markers.map((m) => ({ tick: Math.round(m.beat * PPQ), ord: 3, data: meta(0x06, ascii(m.text)) }))))];
    const TR = [{ name: 'Solo (jam partner)', ch: 0, prog: S.soloInst === 'piano' ? 0 : 26, base: 80 }, { name: 'Comping', ch: 1, prog: S.chordInst === 'piano' ? 0 : 26, base: 92 }, { name: 'Bass', ch: 2, prog: 32, base: 100 }, { name: 'Drums', ch: 9, prog: null, base: 100 }];
    TR.forEach((T, tr) => {
      const ns = ev.filter((e) => e.tr === tr).map((e) => ({ s: tk(e.t), e: Math.max(tk(e.t) + 1, tk(e.t + e.d)), m: Math.max(0, Math.min(127, e.m)), v: Math.max(1, Math.min(127, Math.round(T.base * e.v))) })).sort((a, b) => a.s - b.s);
      if (!ns.length) return;
      const lastOf = new Map();
      ns.forEach((n) => { const p = lastOf.get(n.m); if (p && p.e > n.s) p.e = Math.max(p.s + 1, n.s); lastOf.set(n.m, n); });
      const items = [{ tick: 0, ord: 0, data: meta(0x03, ascii(T.name)) }];
      if (T.prog != null) items.push({ tick: 0, ord: 1, data: [0xc0 | T.ch, T.prog] });
      ns.forEach((n) => { items.push({ tick: n.s, ord: 3, data: [0x90 | T.ch, n.m, n.v] }); items.push({ tick: n.e, ord: 2, data: [0x80 | T.ch, n.m, 0] }); });
      tracks.push(chunk(items));
    });
    const head = [0x4d, 0x54, 0x68, 0x64].concat(u32(6), [0, 1, (tracks.length >> 8) & 255, tracks.length & 255, (PPQ >> 8) & 255, PPQ & 255]);
    const all = head.concat(...tracks);
    return new Uint8Array(all);
  }
  function downloadPanMidi() {
    const E = panEvents();
    if (!E) return;
    const bytes = midiBytes(E);
    const safe = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || '곡';
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${safe(songName())} 판${E.no + 1} ${Math.round(S.bpm)}bpm.mid`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  $('panMidi').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); downloadPanMidi(); });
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
    if (sched.endTime && !queue.length && now >= sched.endTime) { // 한 번: 끝나면 멈추고 시작한 칸으로 · 판이 끝났으면 쉬었다가 다음 곡 (12-21)
      const back = sched.startAt, panDone = !!(sched.pan && sched.pan.done);
      stop();
      if (panDone) { clearTimeout(panNextTimer); panNextTimer = setTimeout(nextPan, 1800); }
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

  // ---------- 키보드 ----------
  document.addEventListener('keydown', (e) => {
    if ((PK && PK.isOpen) || (DE && DE.isOpen) || $('settingsDlg').open) { // 창이 열려 있으면 창이 처리한다 (주문서는 곡 불러오기 창 안, 12-25)
      // 다만 초점이 단추 · 입력 칸이 아닌 창 자체에 있을 때(연 직후 · 창의 빈 곳을 누른 뒤)의 Space는 삼킨다: 그대로 두면 창 뒤의 화면이 한 쪽 내려간다 (12-24)
      if (e.code === 'Space' && !(e.target.closest && e.target.closest('button, input, select, textarea, summary, a'))) {
        e.preventDefault();
        if (!e.repeat && $('settingsDlg').open) togglePlay(); // 설정(EQ)은 들으면서 보는 창이라 시작 · 정지가 된다 (12-24). 주문서는 멈춰 두는 창이라 안 된다 (12-25)
      }
      return;
    }
    const t = e.target;
    const field = t.closest && t.closest('input, select, textarea');
    if (e.key === 'Escape' && range && !field) { e.preventDefault(); setRange(null); return; } // 알리지 않는다: 악보의 범위 칸이 풀린 것이 보인다
    const mod2 = e.ctrlKey || e.metaKey;
    if (mod2 && !e.altKey && e.key.toLowerCase() === 's') { // 글 칸에서도: 브라우저의 '페이지 저장' 대신
      e.preventDefault();
      if (isLine()) saveSong({ ask: e.shiftKey }); else notice('내 곡 저장은 코드진행 편집에서 해요 (편집을 연 뒤 Ctrl+S).', 3500);
      return;
    }
    const textField = field && t.type !== 'range'; // 슬라이더는 글 칸이 아니다 (Ctrl+Z · Ctrl+Y는 곡에)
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
    /* 코드 칸 옮기기 (12-13, 사용자: "맥에 로직프로에서는 , .  버튼으로 마디를 오가거든?" · "코드 칸 단위로 가자"): , . 한 칸씩 (끝에서 돌지 않는다), Shift+, . 곡의 처음 · 끝 칸.
     *  치는 중이면 그 칸으로 건너뛴다. 한글 자판이어도 되게 e.code로 */
    if (e.code === 'Comma' || e.code === 'Period') {
      if (isEmpty()) return;
      e.preventDefault();
      const n = cycleLen();
      const back = e.code === 'Comma';
      const cur = isLine() ? Math.min(sel, n - 1) : mod(viewK, n);
      if (playing && !isLine()) { // 치는 중: 판 안에서 바퀴를 넘어 (첫 칸에서 , 는 앞 바퀴 마지막 칸) · Shift는 한 바퀴씩 (12-21 밤)
        const room = cycleRoom();
        if (e.shiftKey) { if (back ? room.back > 0 : room.fwd > 0) seek(cur, back ? -1 : 1); else seek(back ? 0 : n - 1); return; }
        if (back && cur === 0) { if (room.back > 0) seek(n - 1, -1); return; }
        if (!back && cur === n - 1) { if (room.fwd > 0) seek(0, 1); return; }
        seek(cur + (back ? -1 : 1));
        return;
      }
      if (isLine()) { // 편집: 칸 옮기기. 마지막 칸에서 . 를 한 번 더 누르면 끝 자리('＋ 코드 붙이기')로 — 거기서 근음을 누르면 붙는다 (12-23 밤, 사용자: "끝에서 . 누르면 코드붙히기 누른것처럼 새로 붙힐 수 있게"). 치는 중에는 연주되는 칸을 따라가서 끝 자리 없음
        const last = playing ? n - 1 : n, at = Math.min(sel, last), to2 = e.shiftKey ? (back ? 0 : n - 1) : Math.max(0, Math.min(last, at + (back ? -1 : 1)));
        if (range) setRange(null);
        select(to2); if (to2 < n) previewChord(slotAt(to2));
        return;
      }
      const to = e.shiftKey ? (back ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cur + (back ? -1 : 1)));
      if (playing) { if (to !== cur || e.shiftKey) seek(to); } else { renderStep(to); previewChord(slotAt(to)); }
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
      const last = isLine() ? n : n - 1; // 편집 중이면 끝 자리까지
      const cur = isLine() ? sel : mod(viewK, n);
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? last : mod(cur + (e.key === 'ArrowRight' ? 1 : -1), last + 1);
      if (isLine()) { if (range) setRange(null); select(to, { focus: !!(t.closest && t.closest('.tl-cell')) }); }
      else renderStep(to);
      if (to < n) previewChord(slotAt(to));
    }
  });

  // ---------- 시작 ----------
  fillDrumSelect();
  syncForm();
  syncTop();
  backing.setQuiet(S.quiet);
  backing.setVolume(S.volume);
  /* 곡 (12-17 밤, 사용자: "모든곡 싹 지워 연습용이고 어쩌구고" · "새로 곡을 넣어서 치든 냅두든하게"): 이 기기에서 처음 한 번은 지금 열린 곡까지 비우고 빈 곡으로 연다.
   *  그다음부터는 저장해 둔 곡(지금 연 곡)으로 */
  if (!S.wipe1217) { delete S.song; delete S.prog; delete S.customProg; delete S.lineMemo; S.wipe1217 = 1; }
  delete S.prog; delete S.customProg; delete S.lineMemo; // 내장 진행 · 진행 편집 창을 지우며 안 쓰는 값
  song = Song.fromJSON(S.song) || new Song({ key: { pc: 0, mode: 'major' } });
  if (!song.groove) song.groove = grooveNow();
  else if (isLine()) applyGroove(song.groove);
  song.select(0, 0);
  sel = 0;
  lastBeatSig = beatSig();
  timeline = makeTimeline();
  renderAll();
  keepSong();
  try { const m = sessionStorage.getItem(BK_NOTICE); if (m) { sessionStorage.removeItem(BK_NOTICE); startNotice = m; } } catch (e) { /* 없으면 그만 */ }
  if (startNotice) notice(startNotice, 0);
  if (isLine()) setMode('free'); // 새로 열면 늘 프리 모드부터 (12-09 밤, 사용자: "기본은 프리 모드로 가게 해 줘"). 곡은 그대로다
  openSongLink(); // 링크로 받은 곡 (#song=…)
  syncDials(); // 지판 줄 (손 자리 · 타겟음)
  { const st = document.querySelector('.stage'); st.insertBefore(document.querySelector('.work'), $('boardScroll')); st.classList.add('score-top'); } // 악보(진행 줄)를 지판 위로 (12-09 밤). 되돌리려면 이 줄을 뺀다
  { const foot = document.querySelector('.board-foot'); foot.after($('jamDials'), $('guideRow'), $('compRow')); } // 지판 줄 · 컴핑 줄은 지판 아래로: 악보 바로 밑에 지판 (12-17 밤, 사용자: "악보바로밑에 지판이 있어야겠다 잡다하게 누르는게 밑에있어야 잘려도 버튼이 잘리는게 낫다"). 되돌리려면 이 줄을 뺀다
  { /* 구간 연습 줄의 자리 (12-25, 사용자: "구간컨트롤까지 올라가면 좋을까?" → "올라가자!"): 넓은 창은 위쪽 막대 둘째 줄의 곡 제목 오른쪽 — 재생을 다루는 것끼리, 악보 바로 밑에 지판이 붙는다.
     *  1400px 아래 · 낮은 창은 한 줄에 안 들어가서 예전 자리(악보 아래) 그대로 */
    const mq = window.matchMedia ? window.matchMedia('(min-width: 1400px) and (min-height: 501px)') : null;
    const placeLoop = () => { if (mq && mq.matches) $('tbKey').append($('loopRow')); else $('timeline').after($('loopRow')); };
    placeLoop(); if (mq && mq.addEventListener) mq.addEventListener('change', placeLoop);
  }
  TT._loopReady = true;
  syncLoopRow();
  renderBrief(); $('pickDlg').addEventListener('click', () => setTimeout(renderBrief, 0)); $('pickDlg').addEventListener('close', renderBrief); // 지금 주문: 주문서에서 무엇을 누르든 · 닫을 때 다시 그린다
  window.TT.app = { get S() { return S; }, get sched() { return sched; }, get song() { return song; }, get range() { return range; }, get viewK() { return viewK; }, get sel() { return sel; }, get playing() { return playing; }, compPath: (c) => compPath(c), guidePlan: (c) => guidePlan(c), guidePlacements: (c) => guidePlacements(c), placePath: (n, a, i, spb) => placePath(n, a, i, spb), panEvents: () => panEvents(), midiBytes: (e) => midiBytes(e), panColorsOf: (no) => panColorsOf(no), bandAt: (absBar) => { const p = panAt(absBar), sc = bandScene(absBar); return { e: bandEnergy(absBar), role: p ? p.F.role[p.i] : null, scene: sc ? sc.scene.id : null, fill: panFillBar(absBar) }; }, panDtAt: (cc) => panDtAt(cc), bandDt: (cyc) => bandDt(cyc), get panSeed() { return panBook.seed; } }; // compPath · guidePlan: 헤드리스 확인용 (12-21)
})();
