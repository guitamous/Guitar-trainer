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

  // ---------- 설정 ----------
  const DEFAULTS = {
    mode: 'free', bpm: 90, volume: 0.8,
    chords: true, bass: true, click: true, countIn: false, targetSound: false,
    jam: false,          // 잼 파트너 (12-10): [시작] 옆 단추. 켜면 치고 끄면 끝 (슬라이더 · 난이도 없음)
    jamShow: false,      // 잼 파트너가 치는 음을 지판에 보이기 (설정 창. 기본은 끔: 소리로만 받게)
    jamHand: true,       // 잼 파트너의 손 자리를 지판에 흐린 띠로 (12-10 오후, 사용자: "정확히 어딘지는 모르고 손이 거기 있으니까 대강 보는 거였지")
    jamMind: true,       // 잼 파트너의 생각을 악보 아래에 보이기 (12-10 오후, 사용자: "잼 파트너의 머릿속을 좀 보여 주는 거야")
    jamHabitsOn: [], // 습관 박물관에서 켜 둔 '처음에는 꺼 둔' 습관(4차부터: 경우의 수로 만든 것)의 id
    jamHabitsOff: [], // 습관 박물관에서 꺼 둔 시퀀스 습관의 id
    jamSeq: 0, // 습관: 스케일 시퀀스로 치는 말의 비율 (0~1. 임시 게이지, 12-10 밤)
    jamDense: 0.5, jamOut: 0.5, jamMix: null, // 잼 파트너 게이지 (12-10 밤): 간단 ↔ 복잡 · 가이드톤 ↔ 우주 (0~1, 가운데면 예전 그대로) · 말투 비율 { bebop, melody, blues } (null이면 곡을 보고)
    jamTheme: true,      // 곡에 멜로디가 있으면 잼 파트너가 테마와 가깝게 · 멀게를 섞어 치기 (12-10 밤). 끄면 멜로디를 안 본다
    jamStyles: true,     // 잼 파트너가 말투(비밥 · 노래하듯 · 블루지)를 바꿔 가며 치기 (12-10 오후). 끄면 오전 판처럼 한 가지로
    scaleView: 'scale', targetSet: ['3', '7'], tensionColor: true, guideRing: true, endTonic: true, rhythmKind: 'click', labelMode: 'note', showNext: true, showLinks: true, showPrev: true, showNow: true, scoreRows: 'one', autoAdvance: true, panelOpen: true,
    pearlAll: false,     // 작곡: 고른 목표음과 같은 음(모든 옥타브·모든 줄)을 지판 전체에 진주로. 고른 음을 따라가되 옥타브·자리는 자유롭게
    cellTarget: 'degree', // 진행 줄 칸의 목표음: 'degree' 도수만 · 'both' 음이름+도수 · 'note' 음이름만
    quiet: false,        // 조용히 듣기 (압축을 세게: 작게 틀어도 약한 음·저음이 들리게)
    targetOct: 'off',    // 목표음 '소리'만 옥타브 위로: 'off' · 'low' 낮은 음(G3 아래)만 · 'always' 늘 (지판·도수는 그대로)
    harmLevel: 2,        // 목표음 먼저 → 코드: 후보 범위 0 I·IV·V · 1 키 안 · 2 세컨더리(+키 밖 ii) · 3 대리
    harmScore: true,     // 후보 칩에 점수 색 (연두 흔함 · 보라 희귀)
    bassStyle: 'simple', // 베이스: 'simple' 1박 근음·3박 5도 · 'auto' 드럼 패턴 따라 (워킹·투필·셔플 부기·발라드·보사·8비트·펑크). 곡마다 그루브에 같이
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
    chordVol: 1, bassVol: 1, clickVol: 1, targetVol: 1,
    // 라인 (프리, licks.js): 지금 켠 라인(곡이 그 진행일 때만), 라인 소리, 패널 열림
    lickId: null, lickSound: true, lickVol: 0.8, lickOpen: true, lickOct: 0, // lickOct: 라인 전체 옥타브 (−2 ~ +2, 지판 안에서만)
    // 라인 연습 흐름: 키 돌기(0 끔 · N바퀴마다 4도 위 키로), 느리게 시작(라인 템포 −20에서 바퀴마다 +4), 한 바퀴씩 혼자(라인 소리 켜고 끄고)
    lickRotate: 0, lickRamp: false, lickAlt: false,
    // 곡 안에 넣은 라인 (프리): 긴 곡의 마디에 골라 넣은 라인 { sig: 곡 진행 모양(키 기준), list: [{ id, bar }] }
    lickPlaced: null,
    // 학습 코스 (2026-12-03): 지금 몇 번째 걸음(0부터), N바퀴 치면 다음 걸음으로 (0 = 직접)
    learnPos: 0, learnAuto: 0,
    // 작곡 패널 탭: 'chords' 코드 · 목표음 · 'drill' 연습 (12-07 저녁, 솔로 만들기 자리). 연습 소리 (라인 소리 음량을 같이 쓴다)
    composeTab: 'chords', drillSound: true,
    viewMore: false, // 지판 아래 [보기 ▾]를 펼쳐 두었나 (12-04)
    // 연습 (drill.js): 단계 연습의 지금 단계 · 박스({ set: 줄, fret: 검지 프렛 | null 키에 맞춘 자리 } | null) · 템포 사다리 · 단계 통과 기록 { 단계 id: { bpm, at } }
    //  drillMode: 'song' 이 곡 연습(곡에 붙은 내 연습, song.drills) · 'stage' 단계 연습 (12-07 밤). drillPick: 이 곡 연습에서 고른 연습 id
    drill: { stage: 'gt2', box: null }, drillLadder: false, drillRotate: 0, drillSlide: 0, boxLab: { tool: 'drag', cells: [], list: [] }, drillDone: {}, drillMode: 'song', drillPick: null, trashOut: [], drillView: 'off', // drillView: 연습 탭에서 지판에 보일 음 (기본 끔: 연습 음과 박스만)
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
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 저장할 수 없는 환경 */ } };
  /* 그루브 = 템포·드럼 설정. 곡마다 들고 있다가 곡을 부르면 같이 불러온다 (블루스면 셔플 드럼).
   * 작곡에서 템포·드럼을 바꾸면 지금 곡의 그루브도 바뀐다 */
  const GROOVE_KEYS = ['bpm', 'drums', 'click', 'drumPattern', 'drumSwing', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'bandReact'];
  // 내장 진행의 드럼 스타일마다 처음 템포 (곡에서 바꾸면 그 곡에 남는다)
  const STYLE_BPM = { swing: 120, two: 120, hat24: 120, ballad: 66, bossa: 130, shuffle: 100, rock8: 100, funk16: 96 };
  const clampNum = (v, lo, hi, def, int) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, int ? Math.round(n) : n)) : def; };
  if (!['free', 'line', 'learn'].includes(S.mode)) S.mode = DEFAULTS.mode;
  S.bpm = clampNum(S.bpm, 40, 240, DEFAULTS.bpm, true);
  S.volume = clampNum(S.volume, 0, 1, DEFAULTS.volume);
  if (!['off', 'scale', 'penta', 'chord', 'guide'].includes(S.scaleView)) S.scaleView = DEFAULTS.scaleView;
  if (!['off', 'scale', 'penta', 'chord', 'guide'].includes(S.drillView)) S.drillView = DEFAULTS.drillView;
  if (!['degree', 'key', 'note'].includes(S.labelMode)) S.labelMode = DEFAULTS.labelMode;
  if (typeof S.endTonic !== 'boolean') S.endTonic = true;
  if (!['click', 'drums'].includes(S.rhythmKind)) S.rhythmKind = S.drums ? 'drums' : 'click';
  ['tensionColor', 'guideRing'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = true; }); // 지판의 색: 텐션 청록 · 가이드톤 금색 고리
  S.targetSet = Array.isArray(S.targetSet) ? TARGET_DEGS.filter((x) => S.targetSet.includes(x)) : ['3', '7']; // 타겟음: 켜 둔 도수들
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
  ['chords', 'bass', 'click', 'countIn', 'targetSound', 'showNext', 'showLinks', 'showPrev', 'showNow', 'autoAdvance', 'panelOpen', 'drums', 'drumComp', 'drumHuman', 'pearlAll', 'bandReact', 'jam', 'jamShow', 'jamHand', 'jamMind', 'jamStyles', 'jamTheme']
    .forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
  S.drumVolume = clampNum(S.drumVolume, 0, 1, DEFAULTS.drumVolume);
  ['chordVol', 'bassVol', 'clickVol', 'targetVol'].forEach((k) => { S[k] = clampNum(S[k], 0, 1, DEFAULTS[k]); });
  S.jamDense = clampNum(S.jamDense, 0, 1, 0.5);
  S.jamOut = clampNum(S.jamOut, 0, 1, 0.5);
  S.jamSeq = clampNum(S.jamSeq, 0, 1, 0);
  S.jamHabitsOff = Array.isArray(S.jamHabitsOff) ? S.jamHabitsOff.filter((x) => typeof x === 'string').slice(0, 1000) : [];
  S.jamHabitsOn = Array.isArray(S.jamHabitsOn) ? S.jamHabitsOn.filter((x) => typeof x === 'string').slice(0, 1000) : [];
  S.jamMix = S.jamMix && ['bebop', 'melody', 'blues'].every((k) => Number.isFinite(S.jamMix[k]) && S.jamMix[k] >= 0) && S.jamMix.bebop + S.jamMix.melody + S.jamMix.blues > 0 ? { bebop: S.jamMix.bebop, melody: S.jamMix.melody, blues: S.jamMix.blues } : null;
  if (typeof S.lickId !== 'string' || !LK.get(S.lickId)) S.lickId = null;
  ['lickSound', 'lickOpen', 'lickRamp', 'lickAlt'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  if (![0, 1, 2, 4].includes(S.lickRotate)) S.lickRotate = 0;
  S.learnPos = clampNum(S.learnPos, 0, 9999, 0, true);
  if (![0, 4, 8].includes(S.learnAuto)) S.learnAuto = 0;
  if (S.composeTab === 'solo') S.composeTab = 'drill'; // 12-07: 솔로 만들기 탭 → 연습 탭
  if (!['chords', 'drill'].includes(S.composeTab)) S.composeTab = DEFAULTS.composeTab;
  if (typeof S.viewMore !== 'boolean') S.viewMore = DEFAULTS.viewMore;
  if (!S.labelStd) { S.labelMode = 'note'; S.labelStd = 1; } // 점 안 글자의 기본을 음이름으로 (12-09 밤, 사용자: "음이름을 스탠다드로"). 이 기기에서 한 번만 바꾼다: 그 뒤에 고른 것은 그대로
  if (!S.countStd) { S.countIn = false; S.countStd = 1; } // 카운트인의 기본을 끔으로 (12-10, 사용자: "카운트다운은 일단 기본적으로 꺼주고"). 이 기기에서 한 번만 끈다: 그 뒤에 설정에서 켠 것은 그대로
  ['drillSound', 'drillLadder'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  { // 박스 만들기: cells ['줄:프렛'] · list [{ name, cells }]
    const okCell = (c) => typeof c === 'string' && /^[1-6]:(\d|1[0-5])$/.test(c);
    const b = S.boxLab && typeof S.boxLab === 'object' ? S.boxLab : {};
    S.boxLab = { tool: b.tool === 'click' ? 'click' : 'drag', cells: (Array.isArray(b.cells) ? b.cells : []).filter(okCell), list: (Array.isArray(b.list) ? b.list : []).filter((x) => x && typeof x.name === 'string' && Array.isArray(x.cells)).map((x) => ({ name: x.name.slice(0, 40), cells: x.cells.filter(okCell) })) };
  }
  if (!['one', 'all'].includes(S.scoreRows)) S.scoreRows = 'one'; // 악보: 한 줄(지금 4마디만) · 여러 줄(곡 전체)
  if (![0, 1, 2, 4].includes(S.drillRotate)) S.drillRotate = 0; // 연습 탭의 키 돌기: 0 끔 · N바퀴마다 4도 위 키로 (휴지통)
  if (![0, 1, 2, 4].includes(S.drillSlide)) S.drillSlide = 0;   // 연습 탭의 박스 밀기: 0 끔 · N바퀴마다 박스를 한 프렛 위로
  S.drill = (() => {
    const D = window.TT.drill;
    const d = S.drill && typeof S.drill === 'object' ? S.drill : {};
    // 예전 '직접 바꾸기'(custom)는 이 곡 연습으로 옮겼고, '시작 자리'(start)는 박스로 바꿨다 (12-08): 둘 다 버린다
    return { stage: D && D.stageById(d.stage) ? d.stage : DEFAULTS.drill.stage, box: D && d.box && typeof d.box === 'object' ? D.cleanBox(d.box) : null };
  })();
  if (!['song', 'stage'].includes(S.drillMode)) S.drillMode = DEFAULTS.drillMode;
  S.trashOut = (Array.isArray(S.trashOut) ? S.trashOut : []).filter((id) => typeof id === 'string' && TT.trash && TT.trash.byId(id)); // 휴지통에서 꺼내 쓰는 기능 (이 기기)
  if (TT.trash && TT.trash.byId('shape-box') && !S.trashOut.includes('shape-box')) S.boxShape = 'off'; // 모양 상자: 휴지통에 있는 동안은 꺼 둔다
  if (typeof S.drillPick !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(S.drillPick)) S.drillPick = null;
  S.drillDone = (() => { const o = {}; const d = S.drillDone && typeof S.drillDone === 'object' ? S.drillDone : {}; Object.keys(d).forEach((k) => { const x = d[k]; if (x && Number.isFinite(x.bpm)) o[k] = { bpm: clampNum(x.bpm, 40, 240, 60, true), at: String(x.at || '').slice(0, 10) }; }); return o; })();
  delete S.soloSet; // 예전 솔로 만들기 설정 (12-07에 뺐다)
  delete S.soloSound;
  if (!(S.lickPlaced && typeof S.lickPlaced.sig === 'string' && Array.isArray(S.lickPlaced.list))) S.lickPlaced = null;
  else S.lickPlaced.list = S.lickPlaced.list.filter((p) => p && typeof p.id === 'string' && Number.isInteger(p.bar) && p.bar >= 0);
  S.lickVol = clampNum(S.lickVol, 0, 1, DEFAULTS.lickVol);
  S.lickOct = clampNum(S.lickOct, -2, 2, 0, true);
  if (!DR.FILLS.includes(S.drumFill)) S.drumFill = DEFAULTS.drumFill;
  S.drumCustom = S.drumCustom ? DR.normalize(S.drumCustom) : null;
  if (typeof S.drumPattern !== 'string') S.drumPattern = DEFAULTS.drumPattern;
  if (!['all', 'range', 'once'].includes(S.repeat)) S.repeat = DEFAULTS.repeat;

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
  S.prog = cleanProg(S.prog) || (S.prog ? (startNotice = '저장해 둔 진행을 읽지 못해서 기본 진행(ii–V–I)을 열었어요.', presetProg('ii-v-i', 0)) : presetProg('ii-v-i', 0));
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
  let song = null;      // 작곡 모드의 곡 (TT.Song). 고른 칸은 song.cur (끝 자리 = '코드 붙이기')
  let drillShown = '';  // 연습 패널을 그린 상태 (같으면 다시 그리지 않는다: 재생 중 칸마다 다시 그리지 않게)
  const drillOpen = { list: false, manual: false }; // 연습 패널: 단계 목록을 펼쳐 두었나
  let stageSpan = null; // 단계 연습에서 고른 구간 { a, b, sid: 그 곡의 표 } (다른 곡이면 안 쓴다)
  const drillSaved = new Map(); // 연습 줄을 이번에 내 라인으로 저장한 것: 곡의 표(sid) · 단계 · 규칙 → 라인 id (같은 것을 또 저장하면 그 라인을 고친다)
  // 곡 표(sid): 새 빈 곡 · 곡 고르기 · 내 곡 불러오기는 같은 Song을 통째로 바꿔 쓰므로, 그때마다 새 표를 붙여 '다른 곡'으로 친다
  let sidSeq = 0;
  const songSid = () => song.sid || (song.sid = ++sidSeq);
  const newSongSid = () => { song.sid = ++sidSeq; };
  let songAway = null;  // 학습 ↔ 프리·작곡: 지금 안 쓰는 쪽의 곡 (TT.Song, 되돌리기째로). 처음에는 S.songAway(JSON)에서 읽는다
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
  const isLearn = () => S.mode === 'learn'; // 학습: 프리처럼 반주하며, 라인 패널 · 코스가 있다
  // 프리와 작곡은 지금 연 곡 하나를 같이 쓴다 (프리는 목표음 없이 코드만)
  const cycleLen = () => song.length;
  const barsPerCycle = () => song.barsTotal;
  const isEmpty = () => cycleLen() === 0; // 빈 곡
  const atEnd = () => isLine() && sel >= song.length; // 끝 자리(코드 붙이기)를 고른 중
  const rangeSpan = () => (isLine() && range ? [Math.min(range.a, range.b), Math.max(range.a, range.b)] : null);
  const keyNow = () => song.key;
  // 칸 하나. 프리는 진행 그대로, 작곡은 곡의 칸 (cycle = 몇 번째로 도는 중인지, key = 그 자리의 키)
  function slotAt(k) {
    const n = cycleLen();
    const i = mod(k, n);
    return Object.assign(song.view(i), { k, cycle: Math.floor(k / n) }, isLine() && !drillOn() ? {} : { target: null }); // 연습 탭: 목표음은 곡에 남겨 두고 안 보인다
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
  const romanText = (s) => (s.key.tonicized && !LN.sameKey(s.key, keyNow()) ? `${TH.romanOf(s.chord, s.key)} · ${keyShort(s.key)} 키` : TH.romanOf(s.chord, keyNow()));

  // ---------- 지판 ----------
  const PLACES = Array.from({ length: 12 }, (_, pc) => LN.placesOfPc(pc)); // 음이름마다 지판 자리
  const cellKey = (c) => `${c.string}-${c.fret}`;
  // box(모양 상자)가 있으면 타겟(금색)은 상자 안 자리에서만. 상자 밖 자리의 3·7도는 코드톤(흰 점)으로 그대로 둔다
  // 상자 안 타겟을 '코드톤 전부'로 두면 1·5도도 상자 안에서 금색
  /* 지판에 보일 음 (12-08 밤): 끔 · 스케일 · 펜타 · 코드톤 · 3·7도. 연습 탭은 따로 기억한다 (S.drillView, 기본 끔: 연습 음과 박스만 보이게)
   *  사용자: "스케일 펜타 코드톤 3,7도 있는데 끄기도 만들고, 일단 연습에서는 꺼야겠어" */
  const viewKey = () => (drillOn() ? 'drillView' : 'scaleView');
  const viewNow = () => S[viewKey()];
  /* 타겟음 (12-09 밤, 사용자: "지판에 보일 음 버튼이랑 타겟음으로 보일 음 부분을 구분해서" → "3도 5도 7도 9도 11도 13도 on off. 조합은 내가 하고"):
   *  금색 타겟과 다음 코드 고리를 어느 도수에 둘지 도수마다 켜고 끈다 (S.targetSet: 켜 둔 도수들. 처음은 3 · 7 = 가이드톤).
   *  손은 익숙한 자리에 두고 내리는 음만 바꿔 본다 (낯선 박스로 모는 대신). 도수는 ♭ · ♯을 떼고 센다 (♭9도 9도).
   *  3 · 5 · 7은 그 코드의 코드톤일 때만 (3화음에 7도 타겟은 없다). 6 코드의 6도는 7도 자리로 친다 */
  const targetHit = (t) => {
    const n = String(t.degree).replace(/[♭♯b#]/g, '');
    const on = (d) => S.targetSet.includes(d);
    if (n === '3' || n === '5' || n === '7') return on(n) && t.kind === 'chord';
    if (n === '6') return t.kind === 'chord' ? on('7') : on('13');
    return on(n);
  };
  const targetIsGuide = () => S.targetSet.join() === '3,7';
  const targetName = () => (S.targetSet.length ? S.targetSet.map((x) => (x === 'R' ? '근음' : x)).join('·') + (S.targetSet.join() === 'R' ? '' : '도') : '없음');
  const boxTarget = (t, box) => (!targetIsGuide() ? targetHit(t) : t.kind === 'chord' && (t.guide || (!!box && S.boxTones === 'chord')));
  /* 끝은 1도음 (12-09 밤, 사용자: "곡의 마지막에 키의 1도음으로 끝내게끔 … 전체 반복일 때 바퀴마다 뜨게 하고 싶은 게 핵심이야.
   *  정신없이 따라가다 보면 곡이 끝나고 두 번째 반복인데 구분 못 지어서 흐름을 못 따라가는 거지"):
   *  곡의 마지막 칸이 토닉(근음이 키의 으뜸음이고 메이저 키면 장3도 · 마이너 키면 단3도인 코드)이면, 그 칸의 타겟은 키의 1도음 하나.
   *  앞 칸에서는 다음 코드 고리가 1도음 자리에 떠서 끝이 온다는 게 미리 보인다. 턴어라운드로 끝나는 곡(블루스의 V7 등)에서는 아무 일도 없다 */
  function endTonicPc(slot) {
    if (!S.endTonic || !song || cycleLen() < 2 || slot.i !== cycleLen() - 1) return null;
    const key = song.key;
    const tonic = mod(key.pc, 12);
    if (mod(TH.pcOf(slot.chord.root), 12) !== tonic) return null;
    const third = mod(tonic + (key.mode === 'minor' ? 3 : 4), 12);
    return TH.keyChordScale(slot.chord, slot.key).tones.some((t) => t.kind === 'chord' && t.pc === third) ? tonic : null;
  }
  function scaleDots(chord, key, { guideAsTarget, box = null, tonic = null }) {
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
    // 라인(프리): 같은 모양을 라인이 사는 옥타브로. 라인을 적는 중에는 보통 상자 (자리를 고르는 데 쓰니까)
    const lk0 = S.boxRange !== 'all' && !lkEdit ? lickNow() : null;
    const lk = lk0 && lk0.notes.length ? lk0 : null;
    const sig = [key.pc, key.mode, S.boxShape, S.boxFamily, S.boxString, S.boxRange, lk ? `${lk.def.id}:${lk.notes[0].midi}:${lk.notes.length}` : ''].join('|');
    if (boxCache.sig !== sig) boxCache = { sig, res: lk ? lickBoxes(lk, key) : SH.boxesFor({ key, shape: S.boxShape, family: S.boxFamily, string: S.boxString, range: S.boxRange }) };
    return boxCache.res && boxCache.res.boxes.length ? boxCache.res : null;
  }
  /* 라인을 켰을 때의 상자: 같은 모양을 지판 전체에 놓아 보고(제한 없음) 라인 음이 가장 많이 들어가는 상자를 고른다
   * (번갈아 잇기면 이어진 두 상자). 1도 줄을 6번줄로 두면 상자가 C3 음역이라 C4~C5에 사는 라인이 하나도 안 들어갔다 */
  function lickBoxes(lk, key) {
    const all = SH.boxesFor({ key, shape: S.boxShape, family: S.boxFamily, string: S.boxString, range: 'all' });
    if (!all || !all.boxes.length) return all;
    const has = (b, n) => SH.cellsOf(b, mod(n.midi, 12)).some((c) => FB.midiAt(c.string, c.fret) === n.midi);
    const count = (bs) => lk.notes.filter((n) => bs.some((b) => has(b, n))).length;
    const fretOf = (b) => b.cells.reduce((a, c) => a + c.fret, 0) / b.cells.length;
    // 음을 가장 많이 담는 상자 (같으면 낮은 프렛 쪽: 같은 음역이면 6번줄 13프렛보다 4번줄 3프렛)
    const pick = (cands, base) => cands.reduce((best, b) => {
      const c = count(base.concat([b]));
      return !best || c > best.c || (c === best.c && fretOf(b) < fretOf(best.b)) ? { b, c } : best;
    }, null);
    if (isCombo(S.boxShape)) { // 번갈아 잇기: 이어진 두 상자
      let bi = 0;
      let best = -1;
      for (let i = 0; i + 2 <= all.boxes.length; i++) {
        const c = count(all.boxes.slice(i, i + 2));
        if (c > best || (c === best && fretOf(all.boxes[i]) < fretOf(all.boxes[bi]))) { best = c; bi = i; }
      }
      return Object.assign({}, all, { boxes: all.boxes.slice(bi, bi + 2), range: 'pair', lick: true });
    }
    // 한 모양: 가장 많이 담는 상자 하나, 라인이 한 옥타브를 넘어 넘친 음이 둘 넘게 남으면 그 음들을 담는 상자 하나 더 (2옥타브처럼)
    const first = pick(all.boxes, []);
    const boxes = [first.b];
    if (first.c < lk.notes.length) {
      const second = pick(all.boxes.filter((b) => b !== first.b), [first.b]);
      if (second && second.c - first.c >= 2) boxes.push(second.b);
    }
    return Object.assign({}, all, { boxes, range: boxes.length > 1 ? '2' : '1', lick: true });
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
      const moved = bx.lick ? ' · 라인 음역에 맞춘 자리' : bx.asked !== bx.string ? ` (${bx.asked}번줄에선 다 안 들어가서 ${bx.string}번줄)` : '';
      const reach = bx.range === 'chain' ? `줄이 남는 데까지${starts > 1 ? ' · 1도마다' : ''}` : '2옥타브';
      return `${keyText} ${chainText(bx)} · ${FB.placeLabel(b0.root.string, b0.root.fret)}부터 · ${reach}${moved}${tonesText()} (상아 1번 · 분홍 2번)`;
    }
    if (bx.range === 'all') {
      const strs = [...new Set(bx.boxes.map((b) => b.root.string))].sort((a, b) => b - a);
      where = `${strs.join('·')}번줄 1도마다 · 제한 없음`;
    } else {
      where = `${FB.placeLabel(b0.root.string, b0.root.fret)}부터 · ${bx.range === '2' ? '2옥타브' : '1옥타브'}`;
    }
    const moved = bx.lick ? ' · 라인 음역에 맞춘 자리' : bx.asked !== bx.string ? ` (${bx.asked}번줄에선 다 안 들어가서 ${bx.string}번줄)` : '';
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
  function renderBoard(k) {
    const s = slotAt(k);
    const n = slotAt(nextK(k));
    const pearlTone = targetTone(s);
    const bx = drillOn() ? null : boxNow(); // 연습 탭: 모양 상자 대신 연습 박스
    const dbx = drillOn() ? drillBoxDraw() : null;
    const dots = scaleDots(s.chord, s.key, { guideAsTarget: !pearlTone, box: bx, tonic: endTonicPc(s) });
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
      item.rings = ringsOf(n.chord, new Set(dots.map(cellKey)), n.key, bx, endTonicPc(n));
    }
    if (isLine() && !drillOn() && !playing && S.showPrev) { // 고치는 중: 앞 목표음 자리와 거기서 오는 화살표 (끄면 다음 코드로 가는 길만)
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
    if (isLine() && atEnd() && pendingNotes.length && !playing) item = pendingItem(item); // 끝 자리에서 먼저 찍은 음
    const lk = melodyNow();
    if (lk) item.lick = lickOverlay(lk, k); // 라인(학습) · 솔로(작곡): 재생 중 지금 음·다음 음, 멈춰 있으면 이 칸의 음들
    if (dbx) item.boxes = [dbx];
    board.render(item);
    board.setSoon(false);
    $('board').classList.toggle('editable', isLine());
    $('board').setAttribute('aria-label', boardLabel(s, n, pearlTone) + (item.twins && item.twins.length ? `. 같은 음 ${item.twins.length}자리 더` : '') + (bx ? `. 모양 상자 ${boxSummary(bx)}` : ''));
    if (item.pearl) keepInView(item.pearl.fret);
    else if (bx) keepInView(boxFocusFret(bx));
    else if (dbx) keepInView(dbx.rows[0].lo + 1);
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

  // ---------- 지금 칸 (위쪽) ----------
  // all: 상자 안 타겟이 코드톤 전부(1·3·5·7)일 때는 코드톤 넷을 다 적는다
  function guideList(chord, cls = '', all = false) {
    const g = all ? chord.tones : LN.guideTones(chord);
    const note = !all && g.length < 2 ? '<span class="gl-note">3화음이라 7도가 없어요</span>' : '';
    return `<div class="guides ${cls}">${g.map((t) => `<span class="gt">${noteHTML(t.spell)}<span class="deg${t.guide ? ' guide' : ''}">${esc(t.degree)}</span></span>`).join('')}${note}</div>`;
  }
  function linkText(from, to) {
    return LN.guideLinks(from, to).filter((l) => l.to).map((l) => `<span class="lk${l.d === 0 ? ' same' : Math.abs(l.d) <= 2 ? ' near' : ''}">`
      + `${esc(l.from.name)}<i>(${esc(l.from.degree)})</i>→${esc(l.to.name)}<i>(${esc(l.to.degree)})</i> <b>${esc(LN.shortStep(l.d))}</b></span>`).join('');
  }
  function renderNow(k) {
    const s = slotAt(k);
    const n = slotAt(nextK(k));
    const bars = barsPerCycle();
    // 작곡의 끝 자리(코드 붙이기)를 고른 중: 큰 칸은 마지막 칸을 보여 주지만, 지판을 누르면 새 마디의 음이 찍힌다
    const ending = isLine() && !playing && atEnd();
    $('nowBar').textContent = ending ? `${s.bar + 1}마디(마지막) · 다음은 새 ${bars + 1}마디` : `${s.bar + 1} / ${bars}마디`;
    $('nowTag').textContent = s.changed ? '바꾼 코드' : '';
    $('chordNow').innerHTML = chordHTML(s.chord);
    $('romanNow').textContent = romanText(s) + (s.changed ? ` · 원래 ${s.baseChord.symbol}` : '');
    if (drillOn()) { renderNowDrill(s, n); return; }
    const t = targetTone(s);
    if (t) {
      const p = song.prevTarget(s.i);
      const motion = p && p.i !== s.i ? `앞 목표음에서 ${LN.motionText(LN.midiOf(p.place), s.target.midi)}` : '처음 목표음';
      $('nowTarget').innerHTML = '<p class="nt-label">목표음</p>'
        + `<div class="note-big">${noteHTML(t.spell, s.target.midi)}</div>`
        + `<p class="nt-meta"><span class="deg${t.guide ? ' guide' : ''}">${esc(t.degree)}</span><span class="place">${FB.placeLabel(s.target.string, s.target.fret)}</span></p>`
        + `<p class="motion">${esc(motion)}${t.kind === 'out' ? ' · 스케일 밖 음' : t.kind === 'scale' ? ' · 지나가는 음(어보이드)' : ''}</p>`;
    } else {
      const all = allTonesOn();
      $('nowTarget').innerHTML = `<p class="nt-label">${isLine() ? '목표음 없음 · ' : ''}타겟 (${all ? '코드톤 · 상자 안' : '3·7도'})</p>${guideList(s.chord, '', all)}`
        + (isLine() ? `<p class="motion">${playing ? '이 칸은 비어 있어서 3·7도를 보여 줘요' : ending ? '지판을 누르면 새 마디의 음이 먼저 찍혀요' : '지판을 눌러 정해요'}</p>` : '');
    }
    let next = `<p class="next-label">다음</p><div class="chord-next">${chordHTML(n.chord)}</div>`;
    const nt = isLine() ? targetTone(n) : null;
    if (nt) {
      const motion = s.target ? LN.motionText(s.target.midi, n.target.midi) : '';
      next += `<p class="next-target">${noteHTML(nt.spell, n.target.midi)}<span class="deg sm${nt.guide ? ' guide' : ''}">${esc(nt.degree)}</span>${motion ? `<span class="np">${esc(motion)}</span>` : ''}</p>`;
    } else {
      next += guideList(n.chord, 'sm', allTonesOn());
      if (S.showLinks && !t) next += `<p class="links">${linkText(s.chord, n.chord)}</p>`;
    }
    // 끝 자리: 다음은 처음 마디가 아니라 새 마디 (아직 코드가 없다)
    if (ending) next = '<p class="next-label">다음</p><p class="next-new">새 마디 — 오른쪽 후보에서 코드를 고르거나, 지판에서 음을 먼저 찍어요</p>';
    $('nowNext').innerHTML = next;
    $('nowNext').classList.remove('soon');
  }

  // 연습 탭: 큰 칸에는 이 칸의 착지 음 (목표음 자리), 다음 칸의 착지 음
  function renderNowDrill(s, n) {
    const dr = drillFit();
    const ns = dr ? drillNotesIn(dr, s.i) : [];
    const L = ns[0];
    if (L) {
      const x = LN.toneOf(s.chord, mod(L.midi, 12), s.key);
      $('nowTarget').innerHTML = '<p class="nt-label">착지 음 · 연습</p>'
        + `<div class="note-big">${noteHTML(x.spell, L.midi)}</div>`
        + `<p class="nt-meta"><span class="deg${x.guide ? ' guide' : ''}">${esc(x.degree)}</span>${L.place ? `<span class="place">${FB.placeLabel(L.place.string, L.place.fret)}</span>` : ''}</p>`
        + `<p class="motion">${esc(DRL.describe(dr.rule))}</p>`;
    } else $('nowTarget').innerHTML = '<p class="nt-label">연습</p>';
    const nl = dr && ns.length ? dr.notes[(ns[ns.length - 1].i + 1) % dr.notes.length] : dr ? drillNotesIn(dr, n.i)[0] : null; // 이 칸 다음 음 (여러 바퀴면 다음 바퀴로 넘어가도)
    let next = `<p class="next-label">다음</p><div class="chord-next">${chordHTML(n.chord)}</div>`;
    if (nl) {
      const y = LN.toneOf(n.chord, mod(nl.midi, 12), n.key);
      next += `<p class="next-target">${noteHTML(y.spell, nl.midi)}<span class="deg sm${y.guide ? ' guide' : ''}">${esc(y.degree)}</span>${ns.length ? `<span class="np">${esc(LN.motionText(ns[ns.length - 1].midi, nl.midi))}</span>` : ''}</p>`;
    }
    $('nowNext').innerHTML = next;
    $('nowNext').classList.remove('soon');
  }

  // ---------- 라인 (licks.js): 진행 위에 박자까지 적어 둔 라인을 프리에서 따라 친다 ----------
  //  곡이 그 라인의 진행(옮긴 것 포함)일 때만 켜진다. 다른 진행을 고르거나 고치면 저절로 꺼진다.
  //  지판: 같은 음높이의 자리를 다(상자가 켜져 있으면 상자 안). 재생 중에는 지금 음(진주)·다음 음 둘(점선),
  //  멈춰 있으면 보던 칸에서 시작하는 음들에 차례 번호. 진행 줄 칸 아래에는 16분 박자 띠
  let lickCache = { sig: '', res: null };
  let lickShown = -1; // 재생 중 지금 울리는 라인 음 번호 (-1: 쉼표·멈춤)
  let lickShownT = 0; // 그 음이 울리기 시작한 때 (오디오 시계): 연습의 '톡 치고 사라지기'를 다시 그려도 이어지게
  /* 연습: 친 음은 톡 커졌다가 작아지며 바로 사라진다 (12-09, 사용자: "음이 나오고 있는데도 시선이 다음 거에 가 있어").
   *  false로 바꾸면 예전처럼 음이 울리는 동안 빨간 진주가 남는다 (사용자: "이거는 롤백 가능성 다분하다") */
  const DRILL_NOW_FLASH = true;
  let lickNext = 0;   // 쉼표일 때 다음에 올 음 번호
  let lickQueue = []; // 재생: 라인 음이 시작·끝나는 시각 (화면을 소리에 맞춘다)
  let lickCycle = -1; // 재생: 바퀴 수를 마지막으로 센 바퀴
  const lickHeard = new Set(); // 재생: 이번 바퀴에 실제로 울린 넣은 라인 (바퀴가 끝나면 이 라인들만 센다)
  // 내 라인 적기 (프리): 지판을 눌러 음을 끝에 하나씩 붙인다. 적는 동안은 이 초안이 라인 자리를 차지한다 (소리·지판·박자 띠 그대로)
  //  { id: 'mine:…'(고치기) | null(새로), name, memo, text·key(지금 곡의 진행), bars, events: [{ midi(쉼표 null), len }], dur(고른 길이),
  //    rev(바뀔 때마다 +1), prev(적기 전에 켜 둔 라인), arm(모두 지우기를 한 번 눌렀다) }
  let lkEdit = null;
  const editTotal = () => lkEdit.events.reduce((a, e) => a + e.len, 0);
  function draftDef() {
    const r = LK.parseNotes(LK.textOf(lkEdit.events, lkEdit.bars));
    return {
      id: '__draft', draft: true, mine: true, name: lkEdit.name.trim() || '새 라인', memo: lkEdit.memo, text: lkEdit.text, key: lkEdit.key,
      bpm: S.bpm, drum: null, progName: '내 라인', shape: LN.chordShape(TH.parseProgression(lkEdit.text).slots),
      bars: r.bars, progBars: lkEdit.bars, notes: r.notes.map((n, i) => Object.assign({ i }, n)), errors: r.errors,
    };
  }
  function lickFit() {
    if (!song || isEmpty()) return null;
    if (lkEdit) {
      const sig = `edit|${lkEdit.rev}|${song.toText()}|${song.key.pc}:${song.key.mode}`;
      if (lickCache.sig !== sig) {
        const def = draftDef();
        const f = LK.fit(def, song.toSlots());
        lickCache = { sig, res: f ? Object.assign({ def, oct: 0, base: f.notes }, f) : null };
      }
      return lickCache.res;
    }
    if (!S.lickId) return placedFit();
    const def = LK.get(S.lickId);
    if (!def) return null;
    const sig = `${def.id}|${song.toText()}|${song.key.pc}:${song.key.mode}|${S.lickOct}`;
    if (lickCache.sig !== sig) {
      const f = LK.fit(def, song.toSlots());
      let res = f ? Object.assign({ def, oct: 0, base: f.notes }, f) : null;
      // 라인 전체를 옥타브째 올리고 내리기 (음마다 옥타브를 따로 바꾸지 않는다: 멜로디가 달라지니까). 지판 밖으로 나가면 그대로
      if (res && S.lickOct && octOk(res.base, S.lickOct)) res = Object.assign(res, { oct: S.lickOct, notes: res.base.map((n) => Object.assign({}, n, { midi: n.midi + 12 * S.lickOct })) });
      lickCache = { sig, res };
    }
    return lickCache.res;
  }
  const octOk = (notes, oct) => notes.every((n) => n.midi + 12 * oct >= LK.LO && n.midi + 12 * oct <= LK.HI);
  const lickNow = () => (isLearn() ? lickFit() : null); // 라인은 학습 모드에서만 보이고 들린다
  // ---------- 연습의 음 (drill.js): 작곡의 [연습] 탭에서만 보이고 들린다 ----------
  const DRL = window.TT.drill || null;
  const drillOn = () => isLine() && S.composeTab === 'drill' && !!DRL && !inTrash('drill-all'); // 연습 탭 전체가 휴지통에 있으면 꺼진 것 (12-09 밤)
  // 연습 탭은 둘: 'song' 이 곡 연습(곡에 붙은 내 연습: 구간 · 규칙을 내가 고른다, song.drills) · 'stage' 단계 연습(앱이 짠 단계)
  const drillSongMode = () => S.drillMode === 'song';
  /* 휴지통 (trash.js, 12-08): 숨겨 둔 기능인가. 설정 창에서 꺼내 쓰면(S.trashOut) 다시 보인다 */
  const inTrash = (id) => !!(TT.trash && TT.trash.byId(id)) && !S.trashOut.includes(id);
  // 단계 목록: 꾸밈이 휴지통에 있으면 꾸밈을 쓰는 단계(4부)는 뺀다
  const drillStages = () => (inTrash('orn') ? DRL.STAGES.filter((s) => s.rule.appr === 'none') : DRL.STAGES);
  const drillStage = () => { const L = drillStages(); return L.find((s) => s.id === S.drill.stage) || L[0]; };
  // 이 곡 연습에서 고른 연습 (고른 게 없어졌으면 첫 연습, 하나도 없으면 null)
  function drillPr() {
    if (!song) return null;
    const list = song.drills;
    return list.find((d) => d.id === S.drillPick) || list[0] || null;
  }
  // 마디 a~b → 곡 안으로 줄인 [a, b] (곡 전체거나 없으면 null)
  function spanIn(a, b) {
    const n = song ? song.barsTotal : 0;
    if (a == null || b == null || !n) return null;
    const lo = Math.max(0, Math.min(n - 1, Math.min(a, b)));
    const hi = Math.max(0, Math.min(n - 1, Math.max(a, b)));
    return lo === 0 && hi === n - 1 ? null : [lo, hi];
  }
  // 단계 연습에서 고른 구간 (그 곡에서만: 곡을 바꾸면 풀린다)
  const stageSpanNow = () => (stageSpan && song && stageSpan.sid === songSid() ? spanIn(stageSpan.a, stageSpan.b) : null);
  /* 지금 연습의 바탕 { kind: 'song' | 'stage', p | st, rule, box, span: [a, b] | null, bpm: [처음, 목표] }
   *  이 곡 연습: 고른 연습 (없으면 null) · 단계 연습: 지금 단계 + 단계 연습에서 고른 구간(stageSpan) */
  /* 고정 박스 (12-09 회사, 사용자: "처음 박스는 기타 세상은 5개의 프렛밖에 없다로 고정해야겠어 … 4 5 6 7 8프렛 쓰고 1 2 3번줄 외에는 절대 안 쓰는 거야").
   *  모든 연습이 3·2·1번줄 4~8프렛 박스를 쓴다 (키가 바뀌어도 그 자리). 곡 · 설정에 저장된 박스는 지우지 않고 안 쓸 뿐이다.
   *  되돌리려면 null (예전처럼 줄 묶음 · 검지를 고른다) */
  /* 같은 날 넓힘: 12음이 다 들어오는 고정 자리 여섯(2줄 둘 · 3줄 · 4줄 · 5줄 · 6줄, drill.js BOX_FIXED) 가운데 고른다. 처음은 3줄(fix5).
   *  예전 박스(줄 묶음 · 검지)는 회색. 연습에 저장된 박스가 고정 자리가 아니면 fix5로 본다 */
  const DRILL_BOX_FIXED = 'fix5';
  const BOX_FIXED_TIP = '지금은 12음이 다 들어오는 고정 자리(2줄 ~ 6줄)만 써요. 키가 바뀌어도 자리는 그대로예요';
  /* 박스 밀기 (12-09 밤): 고정 자리를 처음 자리에서 drillSlideO걸음(프렛) 위로 민 자리. 저장하지 않는다 (새로 고침하면 처음 자리). drill.js boxSlideShift */
  let drillSlideO = 0;
  const slideN = () => (inTrash('drill-slide') ? 0 : S.drillSlide); // 박스 밀기도 휴지통에 (숨겨 둔 동안은 안 밀리고 처음 자리)
  const slideBox = (b, o = inTrash('drill-slide') ? 0 : drillSlideO) => { const sh = DRL.boxSlideShift(b.set, o); return sh ? { set: b.set, fret: null, shift: sh } : b; };
  const fixBox = (b) => { const c = DRL.cleanBox(b); return c.set === 'free' ? c : slideBox({ set: DRL.BOX_FIXED[c.set] ? c.set : DRILL_BOX_FIXED, fret: null }); }; // 내 박스(free)는 그대로
  function drillSrc() {
    if (!DRL || !song) return null;
    if (drillSongMode()) {
      const p = drillPr();
      return p ? { kind: 'song', p, rule: p.rule, box: DRILL_BOX_FIXED ? fixBox(p.box) : p.box, span: spanIn(p.a, p.b), bpm: p.bpm } : null;
    }
    const st = drillStage();
    return { kind: 'stage', st, rule: st.rule, box: DRILL_BOX_FIXED ? fixBox(S.drill.box) : S.drill.box, span: stageSpanNow(), bpm: st.bpm };
  }
  // 연습 탭의 구간 [a, b] (곡 전체면 null): 진행 줄에 구간으로 보이고, 재생은 이 구간만 되풀이
  const drillSpanNow = () => { const src = drillOn() ? drillSrc() : null; return src ? src.span : null; };
  /* 구간 특훈 (12-09): 연습 구간(Shift+클릭으로 잡은 마디)만 잠깐 느리게. 곡의 템포는 그대로 둔다 — 구간을 풀면(Esc) 원래 빠르기로 돌아온다. 저장하지 않는다
   *  사용자: "시프트로 구간 반복 잡으면 일시 템포 기능 넣어서 1/2 모드 이런 거 만들자 … 전체 속도 낮추면 다시 복귀하기 귀찮아지니까 여기만 특훈하고" */
  const SPAN_SLOW = [[1, '원래'], [0.75, '3/4'], [0.5, '1/2']];
  let spanSlow = { id: '', f: 1 }; // 어느 연습(단계 연습은 'stage')의 구간에 건 것인지 · 배수
  const spanSlowId = () => { const src = drillOn() ? drillSrc() : null; return src && src.span ? (src.kind === 'song' ? src.p.id : 'stage') : ''; };
  const spanSlowNow = () => { const id = spanSlowId(); return id && id === spanSlow.id ? spanSlow.f : 1; };
  const bpmPlay = () => S.bpm * spanSlowNow(); // 실제로 치는 빠르기
  let drillCache = { sig: '', res: null };
  let drillNext = { from: '', sig: '', res: null, sg: null }; // 키 돌기: 다음 키의 줄을 미리 (from: 어느 줄의 다음인지 · sg: 그 키로 옮긴 곡의 복사본)
  let drillCyc = 0; // 여러 바퀴 연습 줄(박스를 끊지 않고 오르내려서 몇 바퀴에 한 줄): 지금 보이는(재생 중이면 치는) 바퀴
  /* 지금 곡의 연습 줄: 라인과 같은 { def, notes } (+ rule · 구간 a~b · bars · cycles 몇 바퀴에 한 줄 · box). 음마다 지판 자리(place).
   *  빈 곡 · 이 곡 연습이 없으면 null. 구간이면 그 마디들의 칸만으로 만든다 (구간 끝 → 구간 처음이 이어지게). 음의 마디 번호는 곡 처음부터, 바퀴는 cyc */
  // 곡 sg(지금 곡 · 키 돌기로 올 다음 키의 곡)의 마디 a~b로 만든 연습 줄. sig가 같으면 같은 줄
  const drillSigOf = (sg, src, a, b) => `${sg.key.pc}:${sg.key.mode}|${sg.toSlots().map((x) => `${x.chord.symbol}:${x.beats}`).join(' ')}|${a}-${b}|${JSON.stringify(src.rule)}|${JSON.stringify(src.box)}`;
  function drillBuild(sg, src, a, b) {
    const i0 = sg.barSlots(a)[0];
    const i1 = sg.barSlots(b)[1];
    const slots = [];
    for (let i = i0, t = 0; i <= i1; i++) { const v = sg.view(i); slots.push({ chord: v.chord, key: v.key, start: t, len: v.beats * 4 }); t += v.beats * 4; }
    const bl = DRL.build(slots, src.rule, { key: sg.key, box: src.box }); // 지판 자리까지 (박스 칸)
    bl.notes.forEach((n) => { n.bar += a; });
    return { def: { id: '__drill', drill: true, name: '연습', bpm: S.bpm }, notes: bl.notes, total: bl.total, rule: bl.rule, oct: 0, a, b, bars: b - a + 1, cycles: bl.cycles || 1, box: bl.box, fit: bl.fit || null };
  }
  function drillFit() {
    if (!DRL || !song || isEmpty()) return null;
    const src = drillSrc();
    if (!src) return null;
    const a = src.span ? src.span[0] : 0;
    const b = src.span ? src.span[1] : song.barsTotal - 1;
    const sig = drillSigOf(song, src, a, b);
    if (drillCache.sig !== sig) {
      drillCache = { sig, res: drillNext.sig === sig ? drillNext.res : drillBuild(song, src, a, b) }; // 키 돌기: 미리 만들어 둔 다음 키의 줄이면 그대로
      drillCyc = 0;
      lickQueue = []; // 음 목록이 바뀌었다 (재생 중이면 다음 박부터 새 음)
      lickShown = -1;
      lickNext = 0;
    }
    return drillCache.res;
  }
  /* 키 돌기로 올 다음 키의 연습 줄 { res, sg } (곡은 그대로 두고 복사본으로 만든다. 없으면 null).
   *  키가 넘어가기 전에 '올 음'을 새 키의 음으로 미리 보여 주려고 쓴다. 키가 넘어가면 drillFit이 이 줄을 그대로 이어받는다 */
  function drillNextFit() {
    const cur = drillFit();
    const src = cur ? drillSrc() : null;
    if (!src) return null;
    const slide = !!slideN();
    const from = `${slide ? 'slide' : 'rot'}|${drillCache.sig}`;
    if (drillNext.from !== from) {
      const sg = slide ? song : song.rotated(mod(keyAfter(song.key).pc - song.key.pc, 12)); // 박스 밀기: 곡은 그대로, 박스만 다음 자리
      const src2 = slide ? Object.assign({}, src, { box: slideBox({ set: src.box.set, fret: null }, DRL.boxSlideNext(src.box.set, drillSlideO)) }) : src;
      drillNext = { from, sig: drillSigOf(sg, src2, cur.a, cur.b), res: drillBuild(sg, src2, cur.a, cur.b), sg };
    }
    return drillNext;
  }
  // 지판 · 진행 줄 띠 · 소리로 낼 음: 학습은 라인, 작곡의 연습 탭은 연습 줄
  const melodyNow = () => (isLearn() ? lickFit() : drillOn() ? drillFit() : tuneFit()); // 프리: 멜로디 찍기를 켜 둔 동안 곡의 멜로디
  // 곡이 라인의 진행이 아니게 되면(다른 진행·내 곡을 불렀다, 코드를 고쳤다) 라인을 끈다
  function syncLick() {
    if (!isLearn()) return; // 라인 · 넣은 라인 · 적는 초안은 학습 곡에만 붙어 있다 (프리·작곡 곡을 고쳐도 그대로)
    if (lkEdit) { // 적는 중: 키만 옮겼으면 초안도 같이 옮기고, 진행이 바뀌었으면 적기를 끝낸다 (음이 있으면 저장해 둔다)
      const f = song && !isEmpty() ? LK.fit(draftDef(), song.toSlots()) : null;
      if (!f) { endEdit('song'); return; }
      if (f.semis) {
        lkEdit.events = lkEdit.events.map((e) => (e.tri ? { tri: e.tri.map((m) => (m == null ? null : m + f.shift)), len: e.len } : e.midi == null ? e : { midi: e.midi + f.shift, len: e.len })); // 셋잇단 무리도
        lkEdit.text = song.toText();
        lkEdit.key = { pc: song.key.pc, mode: song.key.mode };
        lkEdit.rev++;
        lickCache.sig = '';
      }
      return;
    }
    if (S.lickId && song && !isEmpty() && !lickFit()) { S.lickId = null; save(); lickCache.sig = ''; }
    // 곡을 고쳤다(곡 모양이 바뀜, 이름은 그대로): 넣은 라인 중 아직 그 자리가 그 진행인 것만 남겨 새 모양으로 옮긴다.
    // 다른 곡을 불렀으면(이름이 다르다) 그대로 둔다 (그 곡에서는 안 보인다)
    const P = S.lickPlaced;
    if (P && song && !isEmpty() && P.list.length && (P.sig === placeSig() || (P.name && P.name === (song.name || '')))) {
      const slots = song.toSlots();
      const keep = P.list.filter((p) => { const d = LK.get(p.id); return !!d && LK.findIn(d, slots).some((w) => w.bar === p.bar); });
      if (P.sig !== placeSig() || keep.length !== P.list.length) {
        S.lickPlaced = keep.length ? { sig: placeSig(), name: song.name || '', list: keep } : null;
        save();
        lickNotesChanged();
      }
    }
  }
  // ---------- 곡 안에 라인 넣기 (프리): 긴 곡 안에서 라인 진행이 나오는 마디를 찾아 보여 주고, 고른 라인만 그 마디에 넣는다 ----------
  //  앱이 고르지 않는다: 들어맞는 자리와 라인을 늘어놓고, 넣을지는 사용자가 정한다. 넣지 않은 마디는 비어 있다(직접 이어 치는 자리)
  const placeSig = () => song.toSlots().map((x) => `${mod(x.chord.rootPc - song.key.pc, 12)}${x.chord.quality}:${x.beats}:${x.bar}`).join(' ');
  const placedList = () => (S.lickPlaced && song && !isEmpty() && S.lickPlaced.sig === placeSig() ? S.lickPlaced.list : []);
  let matchCache = { sig: '', res: [] };
  // 이 곡 안에서 들어맞는 [{ def, bar, bars, slot, semis }] (곡 전체가 그 진행인 것은 빼고: 그건 위 목록에서 고른다)
  function lickMatches() {
    if (!song || isEmpty() || song.barsTotal < 8) return []; // 긴 곡(8마디 이상)에서만: 짧은 진행은 위 목록에서 고른다
    const mine = LK.mine.list();
    const sig = `${placeSig()}|${mine.map((x) => x.id + x.notesText).join(',')}`;
    if (matchCache.sig !== sig) {
      const slots = song.toSlots();
      const total = song.barsTotal;
      const res = [];
      mine.concat(LK.all()).forEach((def) => LK.findIn(def, slots).forEach((w) => { if (w.bars < total) res.push(Object.assign({ def }, w)); }));
      matchCache = { sig, res };
    }
    return matchCache.res;
  }
  // 넣은 라인들을 한 줄로 (마디를 곡 기준으로 옮기고, 자리마다 키를 맞춘다)
  function placedFit() {
    const list = placedList();
    if (!list.length) return null;
    const sig = `place|${placeSig()}|${song.key.pc}|${JSON.stringify(list)}|${S.lickOct}|${LK.mine.list().map((x) => x.id + x.notesText).join(',')}`;
    if (lickCache.sig === sig) return lickCache.res;
    const slots = song.toSlots();
    const base = [];
    const parts = [];
    list.forEach((p) => {
      const def = LK.get(p.id);
      const j = slots.findIndex((x) => x.bar === p.bar);
      if (!def || j < 0) return;
      const f = LK.fit(def, slots.slice(j, j + def.shape.length));
      if (!f) return;
      parts.push({ def, bar: p.bar, bars: def.progBars });
      f.notes.forEach((n) => base.push(Object.assign({}, n, { bar: n.bar + p.bar, pid: def.id }))); // pid: 어느 라인의 음인지 (바퀴 세기)
    });
    if (!parts.length) { lickCache = { sig, res: null }; return null; }
    base.sort((a, b) => a.bar * 16 + a.at - (b.bar * 16 + b.at));
    base.forEach((n, i) => { n.i = i; });
    const oct = S.lickOct && octOk(base, S.lickOct) ? S.lickOct : 0;
    const notes = oct ? base.map((n) => Object.assign({}, n, { midi: n.midi + 12 * oct })) : base;
    const def = { id: '__placed', placed: true, name: '이 곡에 넣은 라인', bpm: S.bpm, notes, parts };
    lickCache = { sig, res: { def, oct, base, notes, semis: 0, shift: 0 } };
    return lickCache.res;
  }
  // 라인 음 목록이 바뀌었다 (넣기 · 빼기 · 적기): 캐시와 재생 중 '지금 음' 번호를 비운다 (번호가 새 목록과 어긋나지 않게)
  function lickNotesChanged() {
    lickCache.sig = '';
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
  }
  // 넣기 · 빼기 (같은 마디에 겹치는 라인은 새로 넣은 것으로 바꾼다)
  function togglePlace(id, bar) {
    const def = LK.get(id);
    if (!def || !song || isEmpty()) return;
    let list = placedList().slice();
    const i = list.findIndex((p) => p.id === id && p.bar === bar);
    if (i >= 0) list.splice(i, 1);
    else {
      list = list.filter((p) => { const d = LK.get(p.id); const pb = d ? d.progBars : 0; return p.bar + pb <= bar || bar + def.progBars <= p.bar; });
      list.push({ id, bar });
      list.sort((a, b) => a.bar - b.bar);
    }
    S.lickPlaced = { sig: placeSig(), name: song.name || '', list };
    if (S.lickId) S.lickId = null; // 곡 전체 라인 대신 넣은 라인으로
    save();
    lickNotesChanged();
    renderTimeline();
    renderStep(viewK);
    renderLegend();
    renderLickPanel();
    notice(i >= 0 ? `${bar + 1}마디의 ‘${def.name}’을(를) 뺐어요.` : `‘${def.name}’을(를) ${bar + 1}–${bar + def.progBars}마디에 넣었어요. 나머지 마디는 직접 이어 쳐 봐요.`, 4000);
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
  // 라인 음 하나가 그 순간 코드의 무엇인지 (점 안 글자와 같은 설정: 코드 도수 · 키 도수 · 음이름)
  function lickLabel(n, sg = song) { // sg: 키 돌기로 올 다음 키의 곡 (칸 자리는 지금 곡과 같다)
    const v = sg.view(slotOf16(n.bar * 16 + n.at));
    return toneLabel(LN.toneOf(v.chord, mod(n.midi, 12), v.key));
  }
  // 같은 음높이의 자리 (상자가 켜져 있으면 상자 안. 상자 음역 밖 음이면 상자 밖 자리 그대로)
  function lickPlaces(midi, bx) {
    const all = FB.placesOf(midi);
    if (!bx) return all;
    const seen = new Set();
    const inside = bx.boxes.flatMap((b) => SH.cellsOf(b, mod(midi, 12)))
      .filter((c) => FB.midiAt(c.string, c.fret) === midi && !seen.has(cellKey(c)) && seen.add(cellKey(c)));
    return inside.length ? inside : all;
  }
  // 치는 중: 앞으로 올 연습 음이 울릴 시각 (오디오 시계). 방금 예약한 박에서 박 수로 센다 (4/4. 스윙 · 템포 사다리가 걸린 자리는 조금 어긋날 수 있다)
  function drillNoteTime(n) {
    if (!playing || !sched || !sched.win) return null;
    const wl = sched.win.wl;
    const gPrev = sched.win.ws + mod(sched.rel0 + sched.beat - 1, wl); // 가장 최근에 예약한 박
    let d = n.bar * 4 + n.at / 4 - gPrev;
    d -= Math.floor(d / wl) * wl;
    return sched.nextTime - sched.spb + d * sched.spb;
  }
  function lickOverlay(lk, k) {
    const bx = boxNow();
    const at = (n, extra, sg) => (n.place ? [n.place] : lickPlaces(n.midi, bx)).map((p) => Object.assign({ string: p.string, fret: p.fret, label: lickLabel(n, sg) }, extra));
    const notes = lk.notes;
    /* 연습 (12-08 밤): 지금 울리는 음은 빨간 진주, 앞으로 올 음 셋을 점선 고리로 — 가까울수록 진하게 (칸을 넘어서도 이어진다).
     *  멈춰 있으면 이 칸의 첫 음부터 셋. 사용자와 세 번 고쳤다:
     *   ① 이 칸의 음 전부(번호) + 친 음 흐리게 + 바로 다음 음 + 다음 칸 모양 → "너무 복잡해"
     *   ② 이 칸의 음 전부를 점선으로 + 지금 음 진주 → "한 번에 보여 주는 모습이 문제가 있는 것 같다"
     *   ③ "다시 미래 것들을 점진적으로 보여 주는 거로" (지금) */
    if (lk.def.drill) {
      const AHEAD = 3;
      if (!notes.length) return { next: [] };
      const now = playing && lickShown >= 0 ? notes[lickShown] : null;
      let from;
      if (playing) from = now ? lickShown + 1 : lickNext;
      else { // 멈춤: 고른 칸의 첫 음부터 (여러 바퀴 줄이면 보고 있는 바퀴)
        const i = mod(k, cycleLen());
        const s0 = slotStart16(i);
        const s1 = s0 + song.view(i).beats * 4;
        from = notes.findIndex((n) => (!(lk.cycles > 1) || n.cyc === drillCyc) && n.bar * 16 + n.at >= s0 && n.bar * 16 + n.at < s1);
        if (from < 0) return { next: [] }; // 연습 구간 밖 칸
      }
      const nowExtra = (t0) => (DRILL_NOW_FLASH ? { flash: Math.round((t0 - (backing.now - backing.latency)) * 1000) / 1000 } : { pop: true });
      const out = { now: now ? at(now, nowExtra(lickShownT)) : [], next: [], base: [] };
      /* 키 돌기 (12-09 밤): 소리는 조금 앞서 예약해서, 키가 넘어가는 바퀴 끝에서는 줄이 먼저 새 키의 것이 되고 화면은 아직 앞 키의 마지막 박에 있다 (gap).
       *  그 틈에는 앞 키의 마지막 음 진주만 남기고(drillGap), 이 마디의 회색 점은 비운다 (새 줄의 그 마디 음이 아니다) */
      const gap = playing && !!sched && sched.cyc0 > viewCyc();
      if (gap && !now && drillGap) out.now = [Object.assign({ string: drillGap.place.string, fret: drillGap.place.fret, label: drillGap.label }, nowExtra(drillGap.t))];
      /* 바탕 (사용자: "해당 마디에 쳐야 할 거 회색 점"): 이 마디에서 칠 자리는 작은 회색 점. 가만히 있는 지도이고, 그 위로 청록 → 빨강 → 진주가 덮으며 지나간다.
       *  치는 중에는 이미 친 음(지금 울리는 음까지)의 자리를 뺀다 — 남은 회색 점이 '이 마디에서 아직 칠 자리'. 같은 자리를 또 칠 거면 남는다.
       *  다음 마디 자리(회색 점선, 마지막 박에 뿅)도 해 봤는데 "너무 복잡해진다"고 해서 뺐다 */
      if (!gap) {
        const bar = song.view(mod(k, cycleLen())).bar;
        const done = !playing ? -1 : lickShown >= 0 ? lickShown : lickNext >= notes.length ? -1 : lickNext - 1; // 여기까지 쳤다 (줄 끝에서 처음으로 넘어가는 틈은 -1)
        const cells = new Map();
        notes.forEach((n) => { if (n.bar === bar && (!(lk.cycles > 1) || n.cyc === drillCyc) && n.place && n.i > done) cells.set(`${n.place.string}:${n.place.fret}`, n.place); });
        cells.forEach((p) => out.base.push({ string: p.string, fret: p.fret }));
      }
      const seen = new Set(); // 더 가까운 음이 이미 있는 자리는 건너뛴다
      /* 치는 중 (사용자: "템포를 낮췄는데도 따라 치기 매우 어렵네 … fade in으로 리듬 게임처럼 나타나거나 작아지는 거에서 커지는 애니메이션"):
       *  올 음마다 작고 흐린 점에서 자라나서, 그 음이 울리는 순간 제 크기가 된다 (그때 빨간 진주로 바뀐다). 언제 칠지가 크기로 보인다.
       *  다듬기(같은 날, "점은 미리 생겼는데 칠 때 가까이 될 때 확 온다든지, 색을 바꿔 준다든지"): 두 박 전에 작은 청록 점으로 미리 나타나 천천히 있다가,
       *  마지막 한 박 안쪽에서 주황으로 바뀌며 확 커진다. 울리는 순간의 진주는 한 번 톡 튄다 (pop).
       *  자라는 시간(lead)은 두 박. 그림은 음이 바뀔 때마다 다시 그리므로, 시작 시각을 오디오 시계에서 계산해 이어지게 한다 (delay가 음수면 자라는 중) */
      const lead = playing && sched ? Math.max(0.7, Math.min(2, sched.spb * 2)) : 0; // 두 박 전에 나타난다
      const tVis = playing ? backing.now - backing.latency : 0;
      /* 키 돌기: 올 음이 키가 넘어간 뒤의 것이면 다음 키의 줄에서 가져온다 (사용자가 다듬은 '두 박 전부터 미리 보이기'가 키 경계에서도 이어지게).
       *  올 음을 차례로 보면서 줄 처음으로 돌아가면(자리가 앞으로 간다) 다음 바퀴로 센다. 그 바퀴가 rot.at부터면 다음 키 줄의 첫 음부터 */
      const rot = drillTurnNow();
      let nx = null; // 다음 키의 줄 (넘어가는 음이 있을 때만 만든다: 키마다 한 번, 넘어가기 전 마디에서)
      let pc = null; // 올 음이 울릴 바퀴
      let pos0 = 0;
      let sub = 0;   // 다음 키의 줄에서 가져온 음 수
      for (let q = 0; q < Math.min(playing ? AHEAD + 1 : AHEAD, notes.length); q++) {
        let n = notes[mod(from + q, notes.length)];
        let sg;
        if (rot) {
          const pos = n.bar * 4 + n.at / 4;
          if (pc == null) pc = gap ? sched.cyc0 : pos >= viewBeat() ? viewCyc() : viewCyc() + 1;
          else if (pos <= pos0) pc++;
          pos0 = pos;
          if (pc >= rot.at) {
            nx = nx || drillNextFit();
            n = nx ? nx.res.notes[sub++] : null;
            if (!n) break;
            sg = nx.sg;
          }
        }
        const T = playing ? drillNoteTime(n) : null;
        // 바로 다음 음(first)은 청록이 아니라 빨간 점: 올 음들 사이에서 '다음은 이것'이 바로 보이게 (큰 고리 · 조여 오는 고리 · 선, 날아다니는 길잡이는 해 보고 뺐다)
        const extra = T == null ? { n: q + 1, lab: true } : { n: 1, lab: true, first: q === 0, grow: { lead: Math.round(lead * 1000) / 1000, delay: Math.round((T - lead - tVis) * 1000) / 1000 } };
        at(n, extra, sg).forEach((p) => { const key = `${p.string}:${p.fret}`; if (!seen.has(key)) { seen.add(key); out.next.push(p); } });
      }
      return out;
    }
    if (playing) {
      const cur = lickShown >= 0 ? notes[lickShown] : null; // 재생 중 음 목록이 줄었으면 없을 수 있다
      const from = cur ? lickShown + 1 : lickNext;
      const next = [];
      for (let q = 0; q < 2 && notes.length; q++) next.push(...at(notes[mod(from + q, notes.length)], { n: q + 1 }));
      return { now: cur ? at(cur, {}) : [], next };
    }
    const i = mod(k, cycleLen());
    const s0 = slotStart16(i);
    const s1 = s0 + song.view(i).beats * 4;
    const steps = [];
    notes.filter((n) => (!(lk.cycles > 1) || n.cyc === drillCyc) && n.bar * 16 + n.at >= s0 && n.bar * 16 + n.at < s1).forEach((n, q) => steps.push(...at(n, { n: q + 1 })));
    if ((lkEdit || lk.def.tune) && notes.length) return { steps, now: at(lk.def.tune && lk.def.selI >= 0 ? notes[lk.def.selI] : notes[notes.length - 1], {}) }; // 적는 중: 마지막에 붙인 음(지금 손 자리)도. 음 수정 중이면 고른 음
    return { steps };
  }
  // 진행 줄 칸 아래 박자 띠: 칸의 16분 칸 위에 음 블록 (이 칸에서 시작하는 음엔 그 코드의 도수, 앞 칸에서 넘어온 음은 꼬리만)
  //  프리의 멜로디(멜로디 찍기, 12-10 밤)는 지판 점과 같은 글자 (설정 창의 점 안 글자: 기본은 음이름). 사용자: "그냥 음 길이랑 음만 나오는 칸 모양 악보"
  function lickStrip(lk, s) {
    const s0 = slotStart16(s.i);
    const len = s.beats * 4;
    const blocks = lk.notes.filter((n) => { const a = n.bar * 16 + n.at; return (!(lk.cycles > 1) || n.cyc === drillCyc) && a < s0 + len && a + n.len > s0; }).map((n) => {
      const a0 = n.bar * 16 + n.at;
      const a = Math.max(a0, s0);
      const b = Math.min(a0 + n.len, s0 + len);
      const t = a0 >= s0 ? LN.toneOf(s.chord, mod(n.midi, 12), s.key) : null;
      const tu = lk.def.tune ? ` data-at="${a0}"${a0 === tuneSelAt ? ' data-sel="1"' : ''}` : ''; // 멜로디: 누르면 음 수정 (시작 자리로 찾는다)
      return `<i class="lk-n${a0 >= s0 ? '' : ' tail'}${lk.def.tune && a0 === tuneSelAt ? ' sel' : ''}" data-ln="${n.i}"${tu} style="left:${((a - s0) / len) * 100}%;width:${((b - a) / len) * 100}%">${t ? esc(lk.def.tune ? toneLabel(t) : t.degree) : ''}</i>`;
    }).join('');
    // 멜로디: 박스와 박스 사이(박자 경계) 손잡이. 칸이 시작하는 자리의 경계는 그 칸 왼쪽 끝에, 곡 끝의 경계는 마지막 칸 오른쪽 끝에
    const end = song.barsTotal * 16;
    const handles = lk.def.tune ? tuneBounds().filter((x) => (x.p >= s0 && x.p < s0 + len) || (x.p === end && s0 + len === end))
      .map((x) => `<b class="lk-h${tuneDrag && tuneDrag.p === x.p ? ' drag' : ''}" data-k="${x.k}" style="left:${((x.p - s0) / len) * 100}%" title="끌어서 박자 길이 (16분 칸)"></b>`).join('') : '';
    return `<span class="lk-strip" style="--cells:${len}" aria-hidden="true">${blocks}${handles}</span>`;
  }
  function markLickStrip() {
    $('timeline').querySelectorAll('.lk-n.on').forEach((el) => el.classList.remove('on'));
    if (lickShown >= 0) $('timeline').querySelectorAll(`.lk-n[data-ln="${lickShown}"]`).forEach((el) => el.classList.add('on'));
  }
  // 재생: 이 박에서 시작하는 라인 음을 예약 (스윙 패턴이면 8분 뒷박을 드럼과 같이 늦춘다)
  function scheduleLick(lk, s, info, t, spb, cyc = 0) {
    const swing = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const beat = info.beatInBar;
    // 한 바퀴씩 혼자: 홀수 바퀴는 소리 없이. 연습은 [연습 소리]만 본다 (학습에서 라인 소리 음량을 0으로 해 두었어도 들리게)
    const loud = lk.def.drill ? S.drillSound : lk.def.tune ? true : S.lickSound && S.lickVol > 0 && !(S.lickAlt && lickSolo(cyc)); // 멜로디는 늘 (학습의 라인 소리 설정과 상관없이)
    const vol = lk.def.drill ? S.lickVol || 0.8 : lk.def.tune ? TUNE_VOL : S.lickVol;
    lk.notes.forEach((n) => {
      if (n.bar !== s.bar || Math.floor(n.at / 4) !== beat) return;
      if (lk.cycles > 1 && n.cyc !== mod(cyc, lk.cycles)) return; // 여러 바퀴 연습 줄: 이번 바퀴의 음
      const st = LK.beatTime(n.at, swing) - beat;
      const en = LK.beatTime(n.at + n.len, swing) - beat;
      const t0 = t + st * spb;
      if (loud) backing.lead(t0, Math.max(0.05, (en - st) * spb * 0.92), n.midi, vol);
      lickQueue.push({ t: t0, i: n.i }, { t: t + en * spb - 0.005, i: n.i, off: true });
    });
  }
  // ---------- 라인 연습 흐름: 키 돌기 · 느리게 시작 · 한 바퀴씩 혼자 ----------
  //  바퀴 = 진행 한 바퀴. 재생을 시작한 바퀴가 0 (중간에서 시작했으면 0번 바퀴는 짧다)
  const RAMP_FROM = 20; // 느리게 시작: 라인 템포보다 이만큼 느리게
  const RAMP_STEP = 4;  // 바퀴마다 이만큼 빠르게 (라인 템포까지)
  const rampStart = (def) => Math.max(40, def.bpm - RAMP_FROM);
  const lickSolo = (cyc) => mod(cyc, 2) === 1; // 한 바퀴씩 혼자: 0번 바퀴는 소리와 같이, 1번은 혼자 …
  const keyAfter = (k) => ({ pc: mod(k.pc + 5, 12), mode: k.mode }); // 다음 키: 4도 위 (C → F → B♭ …, 12번이면 처음 키)
  function nextKey(auto = false) {
    transposeTo(keyAfter(song.key).pc, auto ? (k) => `키 돌기: ${keyLabel(k)}로 옮겼어요. 그다음은 ${keyLabel(keyAfter(k))}.` : null);
  }
  // 새 바퀴의 첫 박을 예약하기 직전 (소리보다 0.1초쯤 먼저): 이 박부터 새 템포·새 키
  function lickTurn(b) {
    const cyc = beatAt(b).cyc;
    if (cyc <= sched.cyc) return;
    sched.cyc = cyc;
    if (drillOn()) { drillTurn(cyc); return; } // 연습: 템포 사다리
    const lk = lickNow();
    if (!lk) return;
    if (S.lickRamp && !lk.def.placed && !lk.def.draft && S.bpm < lk.def.bpm) setBpm(Math.min(lk.def.bpm, S.bpm + RAMP_STEP));
    if (S.lickRotate && cyc % S.lickRotate === 0 && !learnAdvancing(lk)) nextKey(true); // 이 경계에서 다음 라인으로 넘어가면 키는 그대로
  }
  // 패널에 보일 지금 흐름 (재생 중이면 이번 바퀴 기준)
  function lickFlowText(lk) {
    const on = playing && lickCycle >= 0;
    const out = [];
    if (S.lickAlt) out.push(on ? (lickSolo(lickCycle) ? '이번 바퀴: <b>혼자</b> (라인 소리 없이)' : '이번 바퀴: <b>소리와 같이</b>') : '한 바퀴는 소리와 같이, 한 바퀴는 혼자');
    if (S.lickRotate) {
      const nx = esc(keyLabel(keyAfter(song.key)));
      const left = on ? S.lickRotate - mod(lickCycle, S.lickRotate) : S.lickRotate;
      out.push(on ? (left === 1 ? `이번 바퀴가 끝나면 ${nx}로` : `${left}바퀴 뒤 ${nx}로`) : `${S.lickRotate}바퀴마다 다음 키 (${esc(keyLabel(song.key))} → ${nx} …)`);
    }
    if (S.lickRamp && !lk.def.placed && !lk.def.draft) out.push(S.bpm < lk.def.bpm ? `템포 ${S.bpm} → ${lk.def.bpm} (바퀴마다 +${RAMP_STEP})` : `템포 ${S.bpm} (다 올렸어요)`);
    return out.join(' · ');
  }
  // ---------- 학습 코스 (2026-12-03): 레벨 1~8의 라인을 차례로, 마지막은 레벨 9 '곡 안에서' ----------
  //  사용자가 정한 것: 프리 · 작곡처럼 학습 모드에 들어가 순서대로. [◀ 이전] [다음 ▶], 원하면 N바퀴 치면 다음으로.
  //  익숙해요 표시한 라인도 건너뛰지 않는다(✓만). 목록에서 아무 라인이나 골라도 되고, 그러면 코스 자리가 그 라인으로
  const FORMS = ['aaba-standard', 'minor-16', 'blues-bird', 'rhythm-changes']; // 레벨 9 곡 (곡 안에서 꺼내 쓰기)
  let courseCache = null;
  function course() {
    if (!courseCache) {
      courseCache = LK.index().flatMap((lv) => lv.progs.flatMap((g) => g.lines.map((l) => ({ type: 'line', id: l.id, level: lv.level, levelName: lv.name, progName: g.name }))));
      courseCache.push({ type: 'forms', level: 9, levelName: (PR.levelInfo(9) || {}).name || '곡 형식', progName: '곡 안에서 꺼내 쓰기' });
    }
    return courseCache;
  }
  const courseStep = () => course()[Math.min(S.learnPos, course().length - 1)];
  S.learnPos = Math.min(S.learnPos, course().length - 1); // 예전 백업 등으로 코스보다 큰 자리면 마지막으로
  let learnCycles = 0; // 지금 코스 라인을 이번에 친 바퀴 (N바퀴 치면 다음으로)
  // 이번 바퀴가 끝나면 코스가 다음 라인으로 넘어가나 (그 경계에서는 키 돌기를 하지 않는다)
  function learnAdvancing(lk) {
    if (!isLearn() || !S.learnAuto || !lk || lk.def.placed || lk.def.draft) return false;
    const st = courseStep();
    return st.type === 'line' && st.id === lk.def.id && learnCycles + 1 >= S.learnAuto && S.learnPos + 1 < course().length;
  }
  // 코스의 pos번째로 간다: 라인이면 그 라인으로 곡을 시작하고, 마지막(곡 안에서)이면 레벨 9 곡을 고르게 한다
  //  템포: 지금 라인을 라인 템포보다 느리게(빠르게) 치고 있었으면 다음 라인도 같은 비율로 (느리게 시작을 켰으면 그쪽대로)
  function learnGo(pos, { auto = false } = {}) {
    const n = course().length;
    const prev = song && !isEmpty() ? lickFit() : null;
    const ratio = prev && !prev.def.placed && !prev.def.draft && !S.lickRamp && prev.def.bpm > 0 ? S.bpm / prev.def.bpm : 1;
    S.learnPos = Math.max(0, Math.min(n - 1, pos));
    learnCycles = 0;
    save();
    const st = courseStep();
    if (st.type === 'line') {
      startLick(LK.get(st.id), { ratio });
      if (auto) notice(`${S.learnAuto}바퀴를 쳤어요. 코스 ${S.learnPos + 1}/${n}: ‘${LK.get(st.id).name}’로 넘어갔어요.`, 5000);
      return;
    }
    // 곡 안에서: 라인을 끄고 (넣은 라인은 곡마다 그대로) 곡을 고르게
    if (S.lickId) { S.lickId = null; lickNotesChanged(); }
    save();
    renderTimeline();
    renderStep(viewK);
    renderLegend();
    renderLickPanel();
    notice('마지막 단계: 긴 곡을 골라 익힌 라인을 그 안에 넣어 쳐 봐요.', 5000);
  }
  // 학습에 들어왔을 때: 켜진 라인이 코스 라인이면 코스 자리를 그 라인으로.
  //  학습 곡이 비었으면(처음 들어옴) 코스의 지금 라인을 연다. 열었으면 true (학습에서 고른 곡은 그대로 둔다)
  function learnEnsure() {
    if (!isLearn() || lkEdit) return false;
    const lk = song && !isEmpty() ? lickFit() : null;
    if (lk && !lk.def.placed && !lk.def.draft) {
      const ci = course().findIndex((x) => x.id === lk.def.id);
      if (ci >= 0 && ci !== S.learnPos) { S.learnPos = ci; learnCycles = 0; save(); renderCourse(); }
    }
    if (song && !isEmpty()) return false;
    const st = courseStep();
    if (st.type !== 'line') return false;
    learnGo(S.learnPos);
    return true;
  }
  // 바퀴를 하나 다 쳤다 (apply에서): 코스 라인이면 세고, N바퀴면 다음으로
  function learnCycleDone(lk) {
    if (!isLearn() || !S.learnAuto || !lk || lk.def.placed || lk.def.draft) return;
    const st = courseStep();
    if (st.type !== 'line' || st.id !== lk.def.id) return;
    learnCycles++;
    renderCourse();
    if (learnCycles >= S.learnAuto && S.learnPos + 1 < course().length) setTimeout(() => learnGo(S.learnPos + 1, { auto: true }), 0);
  }
  function renderCourse() {
    const box = $('lkCourse');
    if (!isLearn() || lkEdit) { box.innerHTML = ''; return; }
    const n = course().length;
    const st = courseStep();
    const lk = lickFit();
    const here = st.type === 'line' ? !!lk && lk.def.id === st.id : !(lk && !lk.def.placed);
    const done = course().filter((x) => x.type === 'line' && LK.progress.get(x.id).done).length;
    const lines = n - 1;
    let note = '';
    if (!here && lk && !lk.def.placed) note = `<p class="lk-c-note">지금 라인(‘${esc(lk.def.name)}’)은 코스 밖이에요. <button type="button" class="btn small" data-learn="here">코스 ${S.learnPos + 1}번으로</button></p>`;
    else if (!here && st.type === 'line') note = `<p class="lk-c-note">코스 ${S.learnPos + 1}번은 ‘${esc((LK.get(st.id) || {}).name || '')}’이에요. <button type="button" class="btn small" data-learn="here">이 라인 열기</button></p>`;
    else if (st.type === 'line' && S.learnAuto) note = `<p class="lk-c-note">${S.learnAuto}바퀴 치면 다음 라인으로 넘어가요 (이번에 ${learnCycles}바퀴).</p>`;
    const songs = st.type === 'forms'
      ? '<p class="lk-c-note">지금까지 익힌 라인을 긴 곡 안에서 써 봐요. 곡을 고르면 아래 ‘이 곡 안에서’에 라인이 들어맞는 마디가 나와요. 넣고 싶은 라인을 눌러 그 마디에 넣고, 나머지 마디는 직접 이어 쳐요.</p>'
        + `<div class="lk-c-songs">${FORMS.map((id) => { const p = PR.byId(id); return p ? `<button type="button" class="btn small" data-learn-song="${esc(id)}">${esc(p.name)}</button>` : ''; }).join('')}<button type="button" class="btn small" data-learn="pick">다른 곡 ▾</button></div>`
      : '';
    box.innerHTML = `<p class="lk-c-top"><b>코스 ${S.learnPos + 1}/${n}</b> <span class="lk-c-lv">레벨 ${st.level} · ${esc(st.levelName)} · ${esc(st.progName)}</span></p>`
      + `<div class="lk-c-bar" title="익숙해요 ${done}/${lines}"><i style="width:${Math.round(((S.learnPos + 1) / n) * 100)}%"></i></div>`
      + '<div class="lk-c-ctrl">'
      + `<button type="button" class="btn small" data-learn="prev"${S.learnPos > 0 ? '' : ' disabled'}>◀ 이전</button>`
      + `<button type="button" class="btn small" data-learn="next"${S.learnPos + 1 < n ? '' : ' disabled'}>다음 ▶</button>`
      + `<span class="lk-c-lv">익숙해요 ${done}/${lines}</span>`
      + `<label title="코스 라인을 정한 바퀴만큼 치면 저절로 다음 라인으로 넘어가요">다음으로 <select id="learnAuto">${[[0, '직접'], [4, '4바퀴 치면'], [8, '8바퀴 치면']].map(([v, t]) => `<option value="${v}"${S.learnAuto === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
      + '</div>' + note + songs;
  }
  $('lkCourse').addEventListener('click', (e) => {
    const b = e.target.closest('[data-learn], [data-learn-song]');
    if (!b || b.disabled) return;
    if (b.dataset.learnSong) { const p = PR.byId(b.dataset.learnSong); if (p) startSongFrom(presetProg(p.id, p.key.pc)); return; }
    const act = b.dataset.learn;
    if (act === 'pick') { openPicker({ currentTarget: b, detail: e.detail }); return; }
    if (act === 'prev') learnGo(S.learnPos - 1);
    else if (act === 'next') learnGo(S.learnPos + 1);
    else if (act === 'here') learnGo(S.learnPos);
    if (byKeyboard(e)) { // 키보드로 눌렀으면 다시 그린 막대에서 같은 단추(못 쓰면 옆 단추)에 초점
      const box = $('lkCourse');
      const nb = box.querySelector(`[data-learn="${act}"]:not([disabled])`) || box.querySelector('[data-learn="prev"]:not([disabled]), [data-learn="next"]:not([disabled])');
      if (nb) nb.focus();
    }
  });
  $('lkCourse').addEventListener('change', (e) => {
    if (e.target.id !== 'learnAuto') return;
    S.learnAuto = [0, 4, 8].includes(Number(e.target.value)) ? Number(e.target.value) : 0;
    learnCycles = 0;
    save();
    renderCourse();
    notice(S.learnAuto ? `코스 라인을 ${S.learnAuto}바퀴 치면 다음 라인으로 넘어가요.` : '다음 라인으로는 [다음 ▶]을 눌러 넘어가요.', 3500);
  });
  // 라인을 골라 시작: 그 진행으로 곡을 시작하고(되돌리기 가능) 라인에 맞는 그루브(템포·드럼)
  function startLick(def, { ratio = 1 } = {}) {
    if (!def) return;
    if (!startSongFrom({ source: 'lick', id: def.id, name: `${def.progName} · ${def.name}`, text: def.text, key: def.key })) return;
    const ci = course().findIndex((x) => x.id === def.id); // 목록에서 골라도 코스 자리를 그 라인으로 (다음 ▶이 거기서 이어진다)
    if (ci >= 0 && ci !== S.learnPos) { S.learnPos = ci; learnCycles = 0; }
    S.lickId = def.id;
    S.lickOct = 0;
    lickCache.sig = '';
    const pat = DR.presetById(def.drum);
    const bpm = S.lickRamp ? rampStart(def) : clampNum(def.bpm * ratio, 40, 240, def.bpm, true); // 느리게 시작이면 라인 템포보다 느리게
    if (pat) applyGroove({ bpm, drums: true, click: false, drumPattern: def.drum, drumSwing: Math.round(pat.swing * 100), drumFill: S.drumFill, drumComp: !!pat.comp, drumHuman: S.drumHuman });
    else setBpm(bpm);
    song.groove = grooveNow();
    keepSong();
    save();
    renderTimeline();
    renderStep(viewK);
    renderLegend();
    renderLickPanel();
    notice(`라인 ‘${def.name}’ · ${keyLabel(song.key)} · ${grooveText()}. [시작]을 누르고 따라 쳐요.`, 6000);
  }
  function lickMetaText(x) {
    const p = LK.progress.get(x.id);
    return [x.mine ? `${x.progBars}마디 · ${keyLabel(x.key)}` : '', p.done ? '✓ 익숙해요' : '', p.cycles ? `${p.cycles}바퀴` : ''].filter(Boolean).join(' · ');
  }
  let delArm = null; // 내 라인 지우기: 한 번 누른 라인 id (한 번 더 누르면 지운다)
  // ---------- 실제 재즈 솔로에서 (jazzstats.js: Weimar Jazz Database를 센 숫자, docs/jazz-stats.md) ----------
  //  ii–V–I 라인 → ii–V–I 숫자, 마이너 ii–V–i 라인 → 마이너 숫자, 나머지 → 그 진행에 나오는 코드 종류별 첫 음
  const JZ = window.TT.jazzStats || null;
  const JZ_IIVI = new Set(['ii-v-i', 'ii-v-i-short', 'ii-v-12keys', 'ii-v-whole-down', 'thirds-ii-v', 'ii-v-chromatic']);
  const JZ_IIVI_MIN = new Set(['ii-v-i-minor', 'ii-v-i-minor-a', 'bossa-minor', 'minor-turn', 'ii-v-minor-chain']);
  const JZ_FAM = { maj: 'maj7·6', min7: 'm7', dom: '도미넌트 7', hdim: 'm7♭5', min: '마이너', min6: 'm6', dim: 'dim7', sus: 'sus' };
  const jzFam = (q) => ({ maj7: 'maj', 6: 'maj', maj: 'maj', 'maj7#5': 'maj', m7: 'min7', m7b5: 'hdim', m: 'min', mMaj7: 'min', m6: 'min6', dim7: 'dim', dim: 'dim', sus4: 'sus', '7sus4': 'sus' }[q] || (/^7/.test(q) ? 'dom' : null));
  const jzDeg = (d) => (d === 'R' ? '근음' : /^\d+$/.test(d) ? `${d}도` : d);
  const jzTop = (t, k) => t.top.slice(0, k).map(([d, v]) => `${jzDeg(d)} ${v}%`).join(' · ');
  function jazzHTML(def) {
    if (!JZ) return '';
    let head = '';
    const rows = [];
    if (JZ_IIVI.has(def.prog)) {
      const o = JZ.iiVI;
      head = `ii–V–I의 I 첫 음은 ${jzTop(o.onI, 3)}`;
      rows.push(`I 코드 첫 박 음 (${o.onI.n}번): ${jzTop(o.onI, 6)}`);
      rows.push(`V7 첫 박 음: ${jzTop(o.onV, 6)}. ♭9는 ${JZ.vTens.maj['♭9']}%, ♭13은 ${JZ.vTens.maj['♭13']}%뿐이에요 (마이너 ii–V–i에서는 ${JZ.vTens.min['♭9']}% · ${JZ.vTens.min['♭13']}%)`);
      rows.push(`V7 → I로 넘어가는 음정: ${jzTop(o.into, 3)}, 한 걸음(반음·온음)이 ${o.into.step}%`);
      rows.push(`V7의 마지막 음이 ♭7이면 ${o.from7.pct}%가 I의 3도로 내려가요 (${o.from7.n}번 중 ${o.from7.to3}번)`);
      if (JZ.ends) {
        rows.push(`V7 마지막 음 → I 첫 음, 많았던 순서 (C 키로 옮겨서, ${JZ.ends.n}번 중): ${JZ.ends.one.slice(0, 5).map(([t, p]) => `${t} ${p}%`).join(' · ')}`);
        rows.push(`V7 마지막 세 음 → I 첫 음, 많았던 모양: ${JZ.ends.four.slice(0, 5).map(([t, d, n]) => `${t} (${d}, ${n}번)`).join(' · ')}. 거의 다 한 걸음씩 내려와 I의 코드톤에 닿아요`);
      }
    } else if (JZ_IIVI_MIN.has(def.prog)) {
      const o = JZ.iiVImin;
      head = `마이너 V7 첫 음에 ♭9 ${JZ.vTens.min['♭9']}% · ♭13 ${JZ.vTens.min['♭13']}%`;
      rows.push(`i 코드 첫 박 음 (${o.onI.n}번): ${jzTop(o.onI, 6)}`);
      rows.push(`V7 첫 박 음: ${jzTop(o.onV, 6)}. 메이저 ii–V–I의 V7은 반대로 13도 ${JZ.vTens.maj['13']}% · 9도 ${JZ.vTens.maj['9']}%가 많고 ♭9는 ${JZ.vTens.maj['♭9']}%예요`);
      rows.push(`V7 → i로 넘어갈 때 한 걸음(반음·온음)이 ${o.into.step}%`);
      if (JZ.endsMin) {
        rows.push(`V7 마지막 음 → i 첫 음, 많았던 순서 (C 마이너로 옮겨서, ${JZ.endsMin.n}번 중): ${JZ.endsMin.one.slice(0, 4).map(([t, p]) => `${t} ${p}%`).join(' · ')}`);
        rows.push(`V7 마지막 세 음 → i 첫 음, 가장 많았던 모양: ${JZ.endsMin.four.slice(0, 2).map(([t, d, n]) => `${t} (${d}, ${n}번)`).join(' · ')}`);
      }
    } else {
      const fams = [];
      const slots = TH.parseProgression(def.text).slots;
      slots.forEach((x) => { const f = jzFam(x.chord.quality); if (f && JZ.first[f] && !fams.includes(f)) fams.push(f); });
      // 다음 코드가 4도 위 마이너인 도미넌트(VI7 → ii, III7 → vi, V7 → i …)가 있으면: ♭9 · ♭13
      const domMin = JZ.domTo && slots.some((x, i) => { const y = slots[(i + 1) % slots.length]; return jzFam(x.chord.quality) === 'dom' && ['min7', 'min', 'min6', 'hdim'].includes(jzFam(y.chord.quality)) && mod(y.chord.rootPc - x.chord.rootPc, 12) === 5; });
      if (domMin) {
        rows.push(`다음 코드가 마이너인 도미넌트(A7 → Dm7 같은) 위 모든 음: ♭9 ${JZ.domTo.min['♭9']}% · ♭13 ${JZ.domTo.min['♭13']}% · 9도 ${JZ.domTo.min['9']}% · 13도 ${JZ.domTo.min['13']}%. 메이저로 가는 V7은 반대로 9도 ${JZ.domTo.maj['9']}% · 13도 ${JZ.domTo.maj['13']}% · ♭9 ${JZ.domTo.maj['♭9']}% · ♭13 ${JZ.domTo.maj['♭13']}%`);
      }
      if (!fams.length) return '';
      head = `${JZ_FAM[fams[0]]} 코드 첫 음은 ${jzTop(JZ.first[fams[0]], 3)}`;
      fams.slice(0, 3).forEach((f) => rows.push(`${JZ_FAM[f]} 코드 첫 박 음 (${JZ.first[f].n}번): ${jzTop(JZ.first[f], 6)}`));
      rows.push(`새 코드의 첫 음으로 들어갈 때: 한 걸음(반음·온음) ${JZ.approach.step}% · 3도 ${(JZ.approach.top.find((x) => x[0] === '3도') || [0, 0])[1]}%`);
      const s = JZ.strong[fams[0]];
      if (s) rows.push(`${JZ_FAM[fams[0]]} 위 1·3박 음 중 코드톤은 ${s[0]}% (약박 ${s[1]}%). 센 박에도 텐션이 꽤 많아요`);
    }
    return `<details class="lk-stats"><summary><b>실제 재즈 솔로에서</b> ${esc(head)}</summary><ul>${rows.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`
      + `<p class="lk-st-src">바이마르 재즈 데이터베이스(솔로 ${JZ.solos}개)에서 코드가 바뀐 첫 박 안에 처음 시작한 음을 세었어요. 리드 시트 코드 기준이라 반주가 실제로 친 코드와 조금 다를 수 있어요. Contains information from the Weimar Jazz Database (ODbL).</p></details>`;
  }
  // 라인 카드: 내장 라인은 들어 볼 소리·해 볼 것, 내 라인은 메모. 단추·연습 흐름은 같이
  // 넣은 라인 카드: 자리마다 [빼기], 소리 · 다음 키 · 옥타브 · 연습 흐름(느리게 시작은 빼고)
  function placedCardHTML(lk) {
    const parts = lk.def.parts;
    return `<p class="lk-group">이 곡에 넣은 라인 · ${esc(keyLabel(song.key))}</p>`
      + `<h3 class="lk-name">라인 ${parts.length}개를 넣었어요</h3>`
      + '<ul class="lk-placed">' + parts.map((p) => `<li><span class="lk-pl-bars">${p.bar + 1}–${p.bar + p.bars}마디</span> <span class="lk-pl-name">${esc(p.def.name)}</span>`
        + `<button type="button" class="btn small" data-lk="unplace" data-id="${esc(p.def.id)}" data-bar="${p.bar}" title="이 자리에서 빼요">빼기</button></li>`).join('') + '</ul>'
      + '<p class="lk-keynote">넣지 않은 마디는 비어 있어요. 익힌 라인 사이를 직접 이어 쳐 보는 자리예요.</p>'
      + '<div class="lk-ctrl">'
      + `<label class="lt-check"><input type="checkbox" id="lkSound"${S.lickSound ? ' checked' : ''}> 라인 소리</label>`
      + `<input type="range" class="lk-vol" id="lkVol" min="0" max="1" step="0.05" value="${S.lickVol}" aria-label="라인 소리 음량">`
      + '<button type="button" class="btn small" data-lk="key" title="곡과 라인을 4도 위 키로 옮겨요 (C → F → B♭ …)">다음 키 ▸</button>'
      + `<span class="lk-oct" role="group" aria-label="라인 옥타브"><button type="button" class="btn small" data-lk="oct-"${octOk(lk.base, lk.oct - 1) ? '' : ' disabled'} title="라인 전체를 한 옥타브 아래로">옥타브 ▼</button>`
      + `<button type="button" class="btn small" data-lk="oct+"${octOk(lk.base, lk.oct + 1) ? '' : ' disabled'} title="라인 전체를 한 옥타브 위로">▲</button></span>`
      + '<button type="button" class="btn small" data-lk="unplaceall" title="넣은 라인을 모두 빼요 (곡은 그대로)">모두 빼기</button>'
      + '</div>'
      + '<p class="lk-label">연습 흐름</p><div class="lk-flow">'
      + `<label class="lk-rot" title="정한 바퀴 수를 칠 때마다 곡과 라인이 4도 위 키로 옮겨 가요">키 돌기 <select id="lkRotate">${[[0, '끔'], [1, '1바퀴마다'], [2, '2바퀴마다'], [4, '4바퀴마다']].map(([v, t]) => `<option value="${v}"${S.lickRotate === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
      + `<label class="lt-check" title="한 바퀴는 라인 소리와 같이, 다음 바퀴는 소리 없이 혼자 쳐요"><input type="checkbox" id="lkAlt"${S.lickAlt ? ' checked' : ''}> 한 바퀴씩 혼자</label>`
      + '</div><p class="lk-flow-now" id="lkFlow"></p>'
      + '<p class="lk-meta" id="lkMeta"></p>';
  }
  function lickCardHTML(lk) {
    if (lk.def.placed) return placedCardHTML(lk);
    const def = lk.def;
    const p = LK.progress.get(def.id);
    const head = def.mine
      ? `<p class="lk-group">내 라인 · ${esc(keyLabel(song.key))} · ${def.progBars}마디</p>`
      : `<p class="lk-group">레벨 ${def.level} · ${esc(def.progName)} · ${esc(keyLabel(song.key))}</p>`;
    const body = def.mine
      ? (def.memo ? `<p class="lk-label">메모</p><p class="lk-focus">${esc(def.memo)}</p>` : '<p class="lk-keynote">메모가 없어요. [고치기]에서 적을 수 있어요.</p>')
      : (song.key.pc !== def.key.pc ? `<p class="lk-keynote">설명의 음이름은 ${esc(keyLabel(def.key))} 기준이에요. 도수(3도·♭7 …)는 지금 키에서도 같아요.</p>` : '')
        + `<p class="lk-label">들어 볼 소리</p><p class="lk-focus">${esc(def.focus)}</p>`
        + `<p class="lk-label">해 볼 것</p><ol class="lk-coach">${def.coach.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>`;
    return head + `<h3 class="lk-name">${esc(def.name)}</h3>` + body + jazzHTML(def)
      + '<div class="lk-ctrl">'
      + `<label class="lt-check"><input type="checkbox" id="lkSound"${S.lickSound ? ' checked' : ''}> 라인 소리</label>`
      + `<input type="range" class="lk-vol" id="lkVol" min="0" max="1" step="0.05" value="${S.lickVol}" aria-label="라인 소리 음량">`
      + '<button type="button" class="btn small" data-lk="key" title="곡과 라인을 4도 위 키로 옮겨요 (C → F → B♭ …). 같은 라인을 다른 자리에서">다음 키 ▸</button>'
      + `<span class="lk-oct" role="group" aria-label="라인 옥타브"><button type="button" class="btn small" data-lk="oct-"${octOk(lk.base, lk.oct - 1) ? '' : ' disabled'} title="라인 전체를 한 옥타브 아래로">옥타브 ▼</button>`
      + `<button type="button" class="btn small" data-lk="oct+"${octOk(lk.base, lk.oct + 1) ? '' : ' disabled'} title="라인 전체를 한 옥타브 위로">▲</button></span>`
      + `<button type="button" class="btn small${p.done ? ' is-on' : ''}" data-lk="done" aria-pressed="${p.done}" title="이제 익숙하다 싶으면 표시해 둬요 (다시 누르면 풀려요)">${p.done ? '✓ 익숙해요' : '익숙해요'}</button>`
      + '<button type="button" class="btn small" data-lk="off" title="라인 표시와 소리를 끄고 곡은 그대로 둬요">라인 끄기</button>'
      + (def.mine
        ? '<button type="button" class="btn small" data-lk="edit" title="이 라인을 지판에서 고쳐요 (지금 키 그대로)">고치기</button>'
          + `<button type="button" class="btn small${delArm === def.id ? ' is-warn' : ''}" data-lk="del" title="내 라인에서 지워요 (한 번 더 눌러야 지워져요)">${delArm === def.id ? '한 번 더 누르면 지워요' : '지우기'}</button>`
        : '<button type="button" class="btn small" data-lk="copy" title="이 라인을 내 라인으로 복사해서 지판에서 고쳐 써요 (지금 키·옥타브 그대로)">복사해서 고쳐 쓰기</button>')
      + '</div>'
      + '<p class="lk-label">연습 흐름</p><div class="lk-flow">'
      + `<label class="lk-rot" title="정한 바퀴 수를 칠 때마다 곡과 라인이 4도 위 키로 옮겨 가요 (C → F → B♭ …). 12번 옮기면 처음 키예요">키 돌기 <select id="lkRotate">${[[0, '끔'], [1, '1바퀴마다'], [2, '2바퀴마다'], [4, '4바퀴마다']].map(([v, t]) => `<option value="${v}"${S.lickRotate === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
      + `<label class="lt-check" title="라인을 고를 때(또는 이걸 켤 때) 라인 템포보다 ${RAMP_FROM} 느리게 시작해서, 한 바퀴마다 ${RAMP_STEP}씩 빨라져 라인 템포까지 가요"><input type="checkbox" id="lkRamp"${S.lickRamp ? ' checked' : ''}> 느리게 시작</label>`
      + `<label class="lt-check" title="한 바퀴는 라인 소리와 같이, 다음 바퀴는 소리 없이 혼자 쳐요. 지판의 라인 표시는 그대로예요"><input type="checkbox" id="lkAlt"${S.lickAlt ? ' checked' : ''}> 한 바퀴씩 혼자</label>`
      + '</div><p class="lk-flow-now" id="lkFlow"></p>'
      + '<p class="lk-meta" id="lkMeta"></p>';
  }
  function renderLickPanel() {
    if (!isLearn() || !S.lickOpen) return;
    renderCourse();
    $('lkList').hidden = !!lkEdit;
    if (lkEdit) { // 적는 중: 카드가 적는 칸이 되고 목록은 숨긴다
      if (!$('lkEdPos')) $('lkCard').innerHTML = editorHTML();
      renderEditor();
      return;
    }
    const lk = lickFit();
    const def = lk ? lk.def : null;
    if (delArm && (!def || def.id !== delArm)) delArm = null;
    $('lkCard').innerHTML = def ? lickCardHTML(lk)
      : '<p class="lk-intro">아래에서 라인을 고르면 그 진행으로 곡이 시작되고, 지판에 라인 음이, 진행 줄 칸 아래에 박자가 나와요. 금색 점을 보며 많이 쳐서 귀와 손에 익히는 연습이에요. 라인마다 <b>들어 볼 소리</b>와 <b>해 볼 것</b>이 있어요. 레벨 차례로 놓여 있지만 아무거나 골라도 돼요.</p>';
    const item = (x) => {
      const on = !!def && def.id === x.id;
      return `<button type="button" class="lk-item${on ? ' is-on' : ''}" data-lick="${esc(x.id)}" aria-pressed="${on}">`
        + `<span class="lk-i-name">${esc(x.name)}</span><span class="lk-i-meta">${esc(lickMetaText(x))}</span></button>`;
    };
    const mine = LK.mine.list();
    $('lkList').innerHTML = practiceHTML(item) + matchesHTML() + '<section class="lk-lv lk-mine"><div class="lk-lv-head"><h4>내 라인</h4>'
      + `<button type="button" class="btn small" data-lk-new${isEmpty() ? ' disabled' : ''} title="지금 곡의 진행 위에 지판을 눌러 라인을 직접 적어요">+ 이 진행에 적기</button></div>`
      + (mine.length ? mine.map(item).join('') : '<p class="lk-empty">아직 없어요. 지금 곡의 진행 위에 직접 적거나, 아래 라인을 골라 [복사해서 고쳐 쓰기]로 시작해요.</p>')
      + '</section>'
      + LK.index().map((lv) => `<section class="lk-lv"><h4>레벨 ${lv.level} · ${esc(lv.name)}</h4>`
        + lv.progs.map((g) => `<div class="lk-grp"><h5>${esc(g.name)}</h5>${g.lines.map(item).join('')}</div>`).join('')
        + '</section>').join('');
    renderLickMeta();
  }
  /* 연습 기록: 오늘 · 최근 7일 바퀴 수, 오늘 친 라인, 다시 꺼내 볼 라인(익숙해요 표시 후 7일 넘게 안 친 것)
   *  시험이 아니라 다시 손에 올려 볼 목록. 누르면 그 라인으로 (item: 목록 단추 만드는 함수) */
  const REVISIT_DAYS = 7;
  function practiceHead() {
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const today = LK.log.since(1);
    const week = sum(LK.log.since(7));
    const any = sum(today) || week || Object.keys(LK.log.since(90)).length; // 오래된 기록만 있어도 숫자로
    return any ? `오늘 ${sum(today)}바퀴 (라인 ${Object.keys(today).length}개) · 최근 7일 ${week}바퀴` : '아직 기록이 없어요';
  }
  function practiceHTML(item) {
    const today = LK.log.since(1);
    const todayIds = Object.keys(today).filter((id) => LK.get(id)).sort((a, b) => today[b] - today[a]);
    const cutoff = LK.dayKey(Date.now() - (REVISIT_DAYS - 1) * 864e5);
    const revisit = LK.all().concat(LK.mine.list()).filter((d) => LK.progress.get(d.id).done)
      .map((d) => ({ d, last: LK.log.lastDay(d.id) })).filter((x) => x.last && x.last < cutoff) // 기록이 없는 라인은 모른다 (기록은 12-02부터)
      .sort((a, b) => a.last.localeCompare(b.last)).slice(0, 6);
    const head = practiceHead();
    const body = (todayIds.length ? `<div class="lk-grp"><h5>오늘 친 라인</h5>${todayIds.map((id) => item(LK.get(id))).join('')}</div>` : '')
      + (revisit.length ? `<div class="lk-grp"><h5>다시 꺼내 볼 라인 (익숙해요 표시한 라인 중 마지막으로 친 지 ${REVISIT_DAYS}일 넘은 것)</h5>${revisit.map((x) => item(x.d)).join('')}</div>` : '')
      + (!todayIds.length && !revisit.length ? '<p class="lk-empty">라인을 고르고 [시작]으로 한 바퀴를 돌면 날마다 여기에 쌓여요. 익숙해요로 표시한 라인은 한동안 안 치면 다시 꺼내 볼 라인으로 올라와요.</p>' : '');
    return `<details class="lk-lv lk-log"><summary><h4>연습 기록</h4> <span class="lk-log-sum">${esc(head)}</span></summary>${body}</details>`;
  }
  // '이 곡 안에서': 자리(마디)마다 들어맞는 라인. 익힌 라인(익숙해요 · 쳐 본 바퀴)이 먼저
  function matchesHTML() {
    const ms = lickMatches();
    if (!ms.length) return '';
    const placed = placedList();
    const learned = (d) => { const p = LK.progress.get(d.id); return (p.done ? 1000 : 0) + p.cycles; };
    const groups = new Map();
    ms.forEach((m) => { const k = `${m.bar}:${m.bars}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
    const slots = song.toSlots();
    const rows = [...groups.values()].sort((a, b) => a[0].bar - b[0].bar || a[0].bars - b[0].bars).map((g) => {
      const m0 = g[0];
      const chords = slots.slice(m0.slot, m0.slot + m0.def.shape.length).map((x) => x.chord.symbol).join(' ');
      g.sort((a, b) => learned(b.def) - learned(a.def) || (a.def.level || 0) - (b.def.level || 0));
      return `<div class="lk-grp"><h5>${m0.bar + 1}–${m0.bar + m0.bars}마디 · ${esc(chords)}</h5>` + g.map((m) => {
        const on = placed.some((p) => p.id === m.def.id && p.bar === m.bar);
        const meta = [m.def.mine ? '내 라인' : m.def.progName, lickMetaText(m.def)].filter(Boolean).join(' · ');
        return `<button type="button" class="lk-item lk-place${on ? ' is-on' : ''}" data-place-id="${esc(m.def.id)}" data-place-bar="${m.bar}" aria-pressed="${on}">`
          + `<span class="lk-i-name">${on ? '✓ ' : '+ '}${esc(m.def.name)}</span><span class="lk-i-meta">${esc(meta)}</span></button>`;
      }).join('') + '</div>';
    });
    return `<details class="lk-lv lk-here" open><summary><h4>이 곡 안에서 (${groups.size}곳)</h4></summary>`
      + '<p class="lk-empty">이 곡의 마디 중에 아래 라인의 진행과 같은 곳이에요. 눌러서 그 마디에만 넣어요(다시 누르면 빼기). 익힌 라인이 먼저 나와요.</p>'
      + rows.join('') + '</details>';
  }
  function renderLickMeta() {
    const lk = lickFit();
    if (!lk || !$('lkMeta')) return;
    const p = LK.progress.get(lk.def.id);
    $('lkMeta').textContent = lk.def.placed ? `${song.barsTotal}마디 중 ${lk.def.parts.reduce((a, x) => a + x.bars, 0)}마디에 라인이 있어요.`
      : `처음 템포 ${lk.def.bpm} BPM부터 (익숙해지면 올려요) · 지금까지 ${p.cycles}바퀴`;
    const fl = lickFlowText(lk);
    $('lkFlow').innerHTML = fl;
    $('lkFlow').hidden = !fl;
    if (!lk.def.placed) $('lkList').querySelectorAll(`[data-lick="${lk.def.id}"] .lk-i-meta`).forEach((el) => { el.textContent = lickMetaText(lk.def); });
    const logSum = $('lkList').querySelector('.lk-log-sum'); // 연습 기록 머리글도 바퀴마다
    if (logSum) logSum.textContent = practiceHead();
  }
  $('lkList').addEventListener('click', (e) => {
    if (e.target.closest('[data-lk-new]')) { startEdit(null); return; }
    const pl = e.target.closest('[data-place-id]');
    if (pl) { togglePlace(pl.dataset.placeId, Number(pl.dataset.placeBar)); return; }
    const b = e.target.closest('[data-lick]');
    if (b) startLick(LK.get(b.dataset.lick));
  });
  $('lkCard').addEventListener('click', (e) => {
    const ed = e.target.closest('[data-ed], [data-ed-len]');
    if (ed && lkEdit) { // 내 라인 적기
      if (ed.dataset.edLen) { lkEdit.dur = Number(ed.dataset.edLen); lkEdit.arm = false; renderEditor(); } else editAct(ed.dataset.ed);
      return;
    }
    const b = e.target.closest('[data-lk]');
    const lk = lickFit();
    if (!b || !lk) return;
    const act = b.dataset.lk;
    if (act !== 'del') delArm = null;
    if (act === 'oct-' || act === 'oct+') {
      const o = lk.oct + (act === 'oct+' ? 1 : -1);
      if (!octOk(lk.base, o)) return;
      S.lickOct = o;
      save();
      lickCache.sig = '';
      renderTimeline();
      renderStep(viewK);
      renderLickPanel();
      notice(o ? `라인을 원래보다 한 옥타브 ${o > 0 ? '위' : '아래'}로${Math.abs(o) > 1 ? ` (${Math.abs(o)}옥타브)` : ''} 옮겼어요.` : '라인을 원래 옥타브로 돌렸어요.', 3000);
    } else if (act === 'key') {
      nextKey();
    } else if (act === 'done') {
      LK.progress.setDone(lk.def.id, !LK.progress.get(lk.def.id).done);
      renderLickPanel();
    } else if (act === 'off') {
      S.lickId = null;
      save();
      lickCache.sig = '';
      renderTimeline();
      renderStep(viewK);
      renderLegend();
      renderLickPanel();
      notice('라인을 껐어요. 곡은 그대로예요.', 3000);
    } else if (act === 'unplace') {
      togglePlace(b.dataset.id, Number(b.dataset.bar));
    } else if (act === 'unplaceall') {
      S.lickPlaced = null;
      save();
      lickNotesChanged();
      renderTimeline();
      renderStep(viewK);
      renderLegend();
      renderLickPanel();
      notice('넣은 라인을 모두 뺐어요. 곡은 그대로예요.', 3000);
    } else if (act === 'copy' || act === 'edit') {
      startEdit(lk);
    } else if (act === 'del') {
      if (delArm !== lk.def.id) { delArm = lk.def.id; renderLickPanel(); return; }
      delArm = null;
      const name = lk.def.name;
      LK.mine.remove(lk.def.id);
      S.lickId = null;
      save();
      lickCache.sig = '';
      renderTimeline();
      renderStep(viewK);
      renderLegend();
      renderLickPanel();
      notice(`‘${name}’을(를) 내 라인에서 지웠어요.`, 3500);
    }
  });
  $('lkCard').addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'lkSound') { S.lickSound = e.target.checked; save(); return; }
    const lk = lickFit();
    if (id === 'lkRotate') {
      S.lickRotate = [0, 1, 2, 4].includes(Number(e.target.value)) ? Number(e.target.value) : 0;
      notice(S.lickRotate ? `키 돌기: ${S.lickRotate}바퀴마다 4도 위 키로 옮겨요 (${keyLabel(song.key)} → ${keyLabel(keyAfter(song.key))} …).` : '키 돌기를 껐어요.', 3500);
    } else if (id === 'lkRamp') {
      S.lickRamp = e.target.checked;
      if (S.lickRamp && lk) { setBpm(rampStart(lk.def)); notice(`템포 ${S.bpm}에서 시작해 바퀴마다 ${RAMP_STEP}씩, ${lk.def.bpm}까지 올려요.${playing ? ' (다음 코드부터)' : ''}`, 4000); }
    } else if (id === 'lkAlt') {
      S.lickAlt = e.target.checked;
      if (S.lickAlt) notice('한 바퀴는 라인 소리와 같이, 다음 바퀴는 혼자 쳐요. 지판의 라인 표시는 그대로예요.', 4000);
    } else return;
    save();
    renderLickMeta();
  });
  $('lkCard').addEventListener('input', (e) => {
    const id = e.target.id;
    if (lkEdit && id === 'lkEdName') { lkEdit.name = e.target.value; return; }
    if (lkEdit && id === 'lkEdMemo') { lkEdit.memo = e.target.value; return; }
    if (id !== 'lkVol') return;
    S.lickVol = clampNum(e.target.value, 0, 1, DEFAULTS.lickVol);
    if (S.lickVol > 0 && !S.lickSound) { S.lickSound = true; $('lkSound').checked = true; }
    save();
  });

  // ---------- 내 라인 적기 ----------
  //  지판을 누르면 고른 길이의 음이 끝에 붙는다 (쉼표·늘이기·지우기로 박자). 진행은 지금 곡, 키를 옮기면 초안도 같이 옮겨 간다
  const ED_LENS = [[1, '16분'], [2, '8분'], [3, '점8분'], [4, '4분'], [6, '점4분'], [8, '2분'], [16, '온음표']];
  const mineName = () => `내 라인 ${LK.mine.list().length + 1}`;
  const editCursorSlot = () => slotOf16(Math.min(editTotal(), lkEdit.bars * 16 - 1));
  // 16분 위치 → '2마디 3박' (뒷박이면 '&', 16분이면 'e'·'a')
  const posLabel = (t) => `${Math.floor(t / 16) + 1}마디 ${Math.floor((t % 16) / 4) + 1}박${['', ' e', ' &', ' a'][t % 4]}`;
  function startEdit(from) { // from: null(지금 진행에 새로) | 지금 켠 라인(복사해서 고쳐 쓰기 · 내 라인 고치기)
    if (!song || isEmpty() || !isLearn()) return;
    const def = from ? from.def : null;
    lkEdit = {
      id: def && def.mine ? def.id : null,
      name: def ? (def.mine ? def.name : `${def.name} (내 버전)`) : '',
      memo: def && def.mine ? def.memo || '' : '',
      text: song.toText(), key: { pc: song.key.pc, mode: song.key.mode }, bars: song.barsTotal,
      events: from ? LK.eventsOf(from.notes) : [], dur: 2, rev: 0, prev: S.lickId, arm: false,
    };
    lickCache.sig = '';
    delArm = null;
    renderTimeline();
    renderStep(playing || from ? viewK : 0);
    renderLegend();
    renderLickPanel();
    notice(from ? '지금 라인을 그대로 가져왔어요. ⌫로 끝에서부터 지우고 지판을 눌러 다시 적어요.' : '지판을 누르면 고른 길이의 음이 끝에 하나씩 붙어요. 재생하면서 적어도 돼요.', 5000);
  }
  function editorHTML() {
    const e = lkEdit;
    return '<p class="lk-group" id="lkEdHead"></p>'
      + `<input type="text" class="lk-ed-name" id="lkEdName" maxlength="60" placeholder="라인 이름 (비우면 ‘${esc(mineName())}’)" value="${esc(e.name)}" aria-label="라인 이름">`
      + '<p class="lk-ed-help">지판을 누르면 고른 길이의 음이 끝에 붙어요. 멈춰 있으면 지판이 다음 음이 들어갈 칸의 코드를 보여 줘요 (진주 = 마지막에 붙인 음). Backspace = 마지막 음 지우기.</p>'
      + `<div class="lk-ed-lens" role="group" aria-label="음 길이">${ED_LENS.map(([v, t]) => `<button type="button" class="btn small" data-ed-len="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`
      + '<div class="lk-ed-acts">'
      + '<button type="button" class="btn small" data-ed="rest" title="고른 길이만큼 쉼표를 붙여요">쉼표</button>'
      + '<button type="button" class="btn small" data-ed="longer" title="마지막 음(쉼표)을 고른 길이만큼 더 길게 (마디를 넘으면 붙임줄)">늘이기 +</button>'
      + '<button type="button" class="btn small" data-ed="back" title="마지막 음(쉼표)을 지워요 (Backspace)">⌫ 지우기</button>'
      + '<button type="button" class="btn small" data-ed="clear" id="lkEdClear">모두 지우기</button>'
      + '</div>'
      + '<p class="lk-ed-pos" id="lkEdPos"></p>'
      + '<details class="lk-ed-more"><summary>글로 보기 · 고치기</summary><textarea id="lkEdText" rows="4" spellcheck="false" aria-label="라인 글"></textarea>'
      + '<div class="lk-ed-row"><button type="button" class="btn small" data-ed="text">글 적용</button><span class="lk-ed-err" id="lkEdErr" role="alert"></span></div>'
      + '<p class="lk-ed-help">마디는 |, 음은 이름옥타브:길이 (16분 칸 수: 8분 = 2, 4분 = 4), 쉼표 r:길이, 앞 음을 이어 끌 때 ~. 마디마다 16칸. 예: D4:2 F4:2 A4:4 r:8</p></details>'
      + `<textarea class="lk-ed-memo" id="lkEdMemo" rows="2" maxlength="400" placeholder="메모: 들어 볼 소리, 해 볼 것 (안 적어도 돼요)" aria-label="메모">${esc(e.memo)}</textarea>`
      + '<div class="lk-ed-save"><button type="button" class="btn primary small" data-ed="save">저장</button><button type="button" class="btn small" data-ed="cancel">취소</button></div>';
  }
  function renderEditor() {
    if (!lkEdit || !$('lkEdPos')) return;
    const e = lkEdit;
    const tot = editTotal();
    const end = e.bars * 16;
    const n = e.events.reduce((a, x) => a + LK.evNotes(x).length, 0);
    $('lkEdHead').textContent = `${e.id ? '내 라인 고치기' : '내 라인 적기'} · ${keyLabel(song.key)} · ${e.bars}마디`;
    $('lkEdPos').innerHTML = tot >= end ? `음 ${n}개 · <b>끝까지 찼어요</b>. 저장하거나 ⌫로 지워요.`
      : `음 ${n}개 · 다음 자리 <b>${posLabel(tot)}</b> (${esc(song.view(slotOf16(tot)).chord.symbol)}) · 남은 박 ${+((end - tot) / 4).toFixed(2)}`;
    if (document.activeElement !== $('lkEdText')) $('lkEdText').value = LK.textOf(e.events, e.bars);
    $('lkCard').querySelectorAll('[data-ed-len]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.edLen) === e.dur)));
    $('lkEdClear').textContent = e.arm ? '한 번 더 누르면 다 지워요' : '모두 지우기';
    $('lkEdClear').classList.toggle('is-warn', e.arm);
  }
  // 초안이 바뀌었다: 다시 그린다. 멈춰 있으면 다음 음이 들어갈 칸을 보여 준다
  function editChanged() {
    lkEdit.rev++;
    lkEdit.arm = false;
    lickNotesChanged();
    renderTimeline();
    renderStep(playing ? viewK : editCursorSlot());
    renderLegend();
    renderEditor();
  }
  function editAdd(midi) {
    const room = lkEdit.bars * 16 - editTotal();
    if (room <= 0) { notice('라인이 끝까지 찼어요. ⌫로 지우거나 저장해요.', 3000); return; }
    lkEdit.events.push({ midi, len: Math.min(lkEdit.dur, room) });
    editChanged();
    backing.preview({ target: midi, targetVol: S.lickVol > 0 ? S.lickVol : 0.8, dur: 0.5 }).catch(() => {});
  }
  function editAct(act) {
    const e = lkEdit;
    if (!e) return;
    const room = e.bars * 16 - editTotal();
    const full = () => notice('라인이 끝까지 찼어요. ⌫로 지우거나 저장해요.', 3000);
    if (act === 'rest') { if (room <= 0) return full(); e.events.push({ midi: null, len: Math.min(e.dur, room) }); }
    else if (act === 'longer') { const last = e.events[e.events.length - 1]; if (!last) return; if (last.tri) { notice('셋잇단 무리는 늘릴 수 없어요. 글로 고치거나 ⌫로 지워요.', 3000); return; } if (room <= 0) return full(); last.len += Math.min(e.dur, room); }
    else if (act === 'back') { if (!e.events.length) return; e.events.pop(); }
    else if (act === 'clear') { if (!e.events.length) return; if (!e.arm) { e.arm = true; renderEditor(); return; } e.events = []; }
    else if (act === 'text') {
      const r = LK.parseNotes($('lkEdText').value);
      const err = r.errors.length ? r.errors.slice(0, 2).join(' · ')
        : r.bars > e.bars ? `${r.bars}마디예요. 이 진행은 ${e.bars}마디예요.`
          : r.notes.some((x) => x.midi < LK.LO || x.midi > LK.HI) ? '지판 밖 음이 있어요 (E2~G5).' : '';
      $('lkEdErr').textContent = err;
      if (err) return;
      e.events = LK.eventsOf(r.notes);
    } else if (act === 'save') { endEdit('save'); return; }
    else if (act === 'cancel') { endEdit('cancel'); return; }
    else return;
    editChanged();
  }
  /* 적기를 끝낸다. how: 'save' 저장하고 그 라인을 켠다 · 'cancel' 버리고 적기 전 라인으로
   * · 'song' 곡이 다른 진행이 됐다 (음이 있으면 내 라인에 저장해 둔다. 곡이 바뀐 뒤라 그리기는 부른 쪽이) */
  function endEdit(how) {
    if (!lkEdit) return;
    const e = lkEdit;
    let id = null;
    if (how === 'save' || (how === 'song' && e.events.some(LK.evHasNote))) {
      id = LK.mine.save({ id: e.id, name: e.name.trim() || mineName(), memo: e.memo, text: e.text, key: e.key, notes: LK.textOf(e.events, e.bars), bpm: S.bpm, drum: S.drums ? S.drumPattern : null });
      if (!id && how === 'save') { notice('저장하지 못했어요 (브라우저 저장 공간을 쓸 수 없어요).', 0); return; }
    }
    lkEdit = null;
    lickCache.sig = '';
    if (how === 'save') { S.lickId = id; S.lickOct = 0; }
    else if (how === 'cancel') S.lickId = e.prev;
    else S.lickId = null;
    if (S.lickId && !lickFit()) S.lickId = null; // 적기 전 라인이 지금 진행이 아니면 끈다
    save();
    if (how === 'song') { notice(id ? `진행이 바뀌어서 적던 라인을 ‘${LK.get(id).name}’(으)로 내 라인에 저장해 뒀어요.` : '진행이 바뀌어서 라인 적기를 그만뒀어요.', 6000); return; }
    renderTimeline();
    renderStep(viewK);
    renderLegend();
    renderLickPanel();
    notice(how === 'save' ? `‘${LK.get(id).name}’을(를) 내 라인에 저장했어요. [시작]을 누르고 따라 쳐 봐요.` : '적던 라인을 버렸어요.', 4000);
  }
  $('lickClose').addEventListener('click', () => { S.lickOpen = false; save(); renderPanel(); });
  $('lickBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.lickOpen = true; save(); renderPanel(); });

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
    let cells = list.map((slots, b) => `<div class="tl-bar${b === list.length - 1 && !isLine() ? ' last' : ''}" data-bar="${slots[0].bar}"><span class="tl-num">${slots[0].bar + 1}</span><div class="tl-slots">`
      + slots.map((s) => cellHTML(s)).join('') + '</div></div>').join('');
    if (isLine()) {
      cells += `<div class="tl-bar last tl-bar-add"><span class="tl-num">${n ? '' : '1'}</span><div class="tl-slots">`
        + `<button type="button" class="tl-cell tl-add" data-i="${n}" style="--beats:4" aria-label="끝에 코드 붙이기">＋ 코드 붙이기</button></div></div>`;
    }
    $('timeline').innerHTML = `<div class="tl-loop"><div class="tl-bars">${cells}</div></div>`;
    $('timeline').classList.toggle('one-row', S.scoreRows === 'one');
    $('timeline').classList.toggle('show-tune', tuneOn()); // 멜로디 찍기: 칸 아래 박자 띠를 보인다 (악보는 평소 코드만)
    $('scoreSeg').querySelectorAll('button').forEach((b) => press(b, b.dataset.rows === S.scoreRows));
    markTimeline();
    markLickStrip(); // 다시 그렸으면 띠의 지금 음도 다시
    if (playing && barProgAt) barProgress(barProgAt.bar, barProgAt.beat, barProgAt.count, true); // 다시 그렸으면 게이지도 다시
  }
  function cellHTML(s) {
    let sub;
    const t = isLine() ? targetTone(s) : null;
    if (drillOn()) { // 연습: 목표음 대신 이 칸의 연습 박자 띠
      const dr = drillFit();
      sub = dr ? lickStrip(dr, s) : '';
    } else if (isLine()) {
      // 목표음: 그 칸 코드의 도수 (설정에 따라 음이름도)
      if (t) {
        const nt = S.cellTarget !== 'degree' ? noteHTML(t.spell, s.target.midi) : '';
        const dg = S.cellTarget !== 'note' ? `<span class="d${t.guide ? ' guide' : ''}">${esc(t.degree)}</span>` : '';
        sub = `<span class="tl-t tl-t-${S.cellTarget}">${nt}${dg}</span>`;
      } else sub = '<span class="tl-empty">＋</span>';
    } else {
      const lk = lickNow() || tuneFit(); // 학습의 라인 · 프리의 멜로디 (멜로디 찍기를 켜 둔 동안)
      sub = lk ? lickStrip(lk, s) // 라인 · 멜로디: 이 칸의 박자 띠
        : `<span class="tl-g">${LN.guideTones(s.chord).map((g) => esc(TH.pretty(g.name))).join(' · ')}</span>`;
    }
    const label = `${s.bar + 1}마디 ${s.chord.symbol}${isLine() && !drillOn() ? (t ? `, 목표음 ${t.name}` : ', 목표음 없음') : ''}`;
    const un = isLine() ? unresMap.get(s.i) : null;
    return `<button type="button" class="tl-cell b${s.beats}${s.changed ? ' changed' : ''}${s.target ? ' has-t' : ''}${un ? ' unres' : ''}" data-i="${s.i}" style="--beats:${s.beats}" aria-label="${esc(label + (un ? `, ${un}` : ''))}">`
      + `<span class="tl-sym">${chordHTML(s.chord)}</span>${sub}${un ? `<span class="tl-unres" title="${esc(un)}">↛</span>` : ''}</button>`;
  }
  function markTimeline() {
    const n = cycleLen();
    const now = n ? mod(viewK, n) : -1;
    const sp = drillOn() ? drillSpanNow() : rangeSpan(); // 연습 탭: 연습 구간 (코드 탭의 범위는 그대로 남겨 둔다)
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
      const bars = [...$('timeline').querySelectorAll('.tl-bars:not(.tl-ghost) > .tl-bar')];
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
      bars.forEach((el, j) => { const r = Math.floor(j / 4); el.classList.toggle('off-row', r !== row && r !== next); el.classList.toggle('next-row', r === next); el.style.order = r === next ? '2' : r === row ? '1' : ''; });
    }
    keepCellInView(isLine() ? sel : now);
  }
  $('markSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    S[b.dataset.mark] = !S[b.dataset.mark];
    save();
    renderViewTools();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  $('endTonic').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    S.endTonic = !S.endTonic;
    save();
    renderViewTools();
    renderBoard(playing || !isLine() ? viewK : sel);
  });
  $('tgtSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (e.detail) b.blur();
    const d = b.dataset.tgt;
    S.targetSet = TARGET_DEGS.filter((x) => (x === d ? !S.targetSet.includes(x) : S.targetSet.includes(x))); // 도수마다 켜고 끄기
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
  const labOn = () => !isLine() && !isLearn() && S.boxLab.cells.length > 0;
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
    if (!labEdit || isLine() || isLearn() || S.boxLab.tool !== 'drag' || e.button > 0) return;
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
   *  휴지통의 학습 모드에 있던 '내 라인 적기'를 꺼내 고쳤다 (사용자가 골랐다. 학습 모드는 휴지통에 그대로):
   *   - 지판을 누르면 고른 길이의 음이 끝에 하나씩 붙는다. 쉼표 · 늘이기 · ⌫(Backspace) · 모두 지우기 · 글로 보기 · 고치기
   *   - 멜로디는 '내 라인'이 아니라 곡에 붙는다 (song.tune: 곡과 같이 저장 · 공유 링크 · 조옮김 · 마디 따라가기). 누른 자리도 적어서 지판에 그 자리로 보인다
   *   - 켜 둔 동안만 멜로디가 지판에 보이고 소리로 들린다 (melodyNow → 학습의 라인과 같은 길: 재생 중 지금 음 · 다음 음, 멈추면 이 칸의 음과 차례). 잼 파트너는 쉰다
   *  tuneEdit: 켜 둔 동안 { events: [{ midi(쉼표 null), len(16분 칸), place }] (셋잇단은 { tri, len, tp }), arm(모두 지우기를 한 번 눌렀다), sig(맞춰 둔 곡의 멜로디) }.
   *  events는 끝의 쉼표까지 든 '적는 차례'다 (곡에는 쉼표로 채워 적힌다). 곡의 멜로디가 밖에서 바뀌면(조옮김 · 되돌리기 · 다른 곡) 곡에서 다시 읽는다 */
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
  const tuneOn = () => !!tuneEdit && !isLine() && !isLearn() && !!song && !isEmpty();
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
  // 지판 · 소리 · 범례가 보는 멜로디 (학습의 라인과 같은 모양: place = 지판에 보일 자리). 켜 둔 동안만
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
    const rest = S.jam && tuneOn();
    $('jamTog').classList.toggle('is-rest', rest);
    $('jamTog').title = rest ? `${JAM_TITLE} (멜로디 찍기를 켜 둔 동안은 쉬어요)` : JAM_TITLE;
  }
  function renderTune() {
    const on = tuneOn();
    syncJamRest();
    const has = !!song && !isEmpty();
    const b = $('tuEdit');
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '멜로디 찍기 ✓ (지판을 눌러요)' : '멜로디 찍기';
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
    if (tuneDragJust) { tuneDragJust = false; return; } // 방금 박자 경계를 끌었다
    if (tuneOn() && e.target.closest('.lk-strip') && !e.target.closest('.tl-ghost')) { // 멜로디의 띠: 박스는 음 수정, 손잡이 · 빈 칸은 아무 일 없음
      const blk = e.target.closest('.lk-n[data-at]');
      if (blk) tuneSelect(Number(blk.dataset.at));
      return;
    }
    const cell = e.target.closest('.tl-cell');
    if (!cell) return;
    const i = Number(cell.dataset.i);
    if (isLine() && e.shiftKey && i < song.length) { // Shift: 마디 범위 고르기 (시작 마디는 고른 칸의 마디)
      if (drillOn()) { drillSpanClick(song.posOf(i).bar); return; } // 연습 탭: 연습 구간
      const anchor = range ? range.a : song.posOf(Math.min(sel, song.length - 1)).bar;
      setRange({ a: anchor, b: song.posOf(i).bar });
      return;
    }
    if (playing) { if (i < cycleLen()) seek(i); return; } // 재생 중에는 그 칸으로 건너뛰기
    if (isLine()) { if (range && !drillOn()) setRange(null, { quiet: true }); select(i); } else renderStep(i);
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
    renderNow(k);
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
    $('nowBar').textContent = '빈 곡';
    $('nowTag').textContent = '';
    $('chordNow').innerHTML = '';
    $('romanNow').textContent = '';
    $('nowTarget').innerHTML = `<p class="nt-label">코드가 없어요</p><p class="motion">${isLine() ? '작곡 패널에서 근음을 누르면 코드가 붙어요. 위쪽 곡 이름(▾)으로 진행을 가져와서 시작해도 돼요.' : '위쪽 곡 이름(▾)으로 진행을 가져오거나 내 곡을 불러와요. 작곡에서 코드를 붙여도 돼요.'}</p>`;
    $('nowNext').innerHTML = '';
    $('posText').textContent = '';
    markTimeline();
    syncBoxText();
  }
  function renderAll() {
    document.body.classList.toggle('is-line', isLine());
    document.body.classList.toggle('is-free', !isLine());
    document.body.classList.toggle('is-learn', isLearn());
    document.querySelectorAll('input[name="mode"]').forEach((r) => { r.checked = r.value === S.mode; if (r.value === 'learn') r.closest('label').style.display = inTrash('learn-mode') ? 'none' : ''; }); // 학습 모드는 휴지통에 (12-09 밤)
    renderProgBits();
    renderTimeline();
    renderLineTools();
    renderViewTools();
    renderLegend();
    renderHowto();
    renderBoxLab();
    renderTune();
    renderRepeat();
    renderPanel();
    renderStep(isLine() && !playing ? sel : viewK);
  }
  function renderLegend() {
    const items = [];
    if (isLine() && !drillOn()) items.push(['pearl', S.pearlAll ? '고른 목표음 (같은 음 전부)' : '고른 목표음'], ['next', '다음 목표음'], ['from', '앞 목표음']);
    const mel = melodyNow();
    if (mel && mel.def.drill && playing) items.push(['lick', DRILL_NOW_FLASH ? '지금 친 음 (톡 치고 사라져요)' : '지금 음'], ['lick-soon', '바로 다음 음 (확 커지면 칠 때)'], ['lick-far', '그다음에 올 음'], ['lick-base', '이 마디에서 아직 칠 자리']);
    else if (mel && mel.def.drill) items.push(['lick-next', '이 칸의 첫 세 음 (먼저 칠수록 진하게)'], ['lick-base', '이 마디에서 칠 자리']); // 멈춰 있을 때: 지판에 실제로 보이는 것만
    else if (mel && mel.def.tune) items.push(['lick', playing ? '멜로디 지금 음' : tuneSelAt != null ? '멜로디: 고른 음(음 수정) · 이 칸의 음(차례)' : '멜로디: 마지막에 찍은 음 · 이 칸의 음(차례)'], ['lick-next', '멜로디 다음 음']);
    else if (mel) items.push(['lick', '라인 음 (재생 중 지금 음 · 멈추면 이 칸의 음과 차례)'], ['lick-next', '라인 다음 음']);
    const view = viewNow();
    if (view !== 'off') items.push(['target', `${!targetIsGuide() ? `타겟 ${targetName()}` : allTonesOn() ? '타겟 1·3·5·7' : '타겟 3·7도'}${isLine() && !drillOn() ? ' (빈 칸)' : ''}`]);
    if (view !== 'guide' && view !== 'off') items.push(['chord', '코드톤']);
    if (view === 'scale' || view === 'penta') items.push(['tension', '텐션'], ['scale', '지나가는 음']);
    if (S.showNext && view !== 'off') items.push(['ring', '다음 코드 타겟']);
    const bx = boxNow();
    if (bx) items.push(['box', `모양 상자: ${esc(boxSummary(bx))}`]);
    $('legend').innerHTML = items.map(([c, t]) => `<li class="lg-${c}">${t}</li>`).join('');
  }
  function renderViewTools() {
    $('viewSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === viewNow())));
    $('labelSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.label === S.labelMode)));
    $('markSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.mark])));
    $('endTonic').setAttribute('aria-pressed', String(S.endTonic));
    $('tgtSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(S.targetSet.includes(b.dataset.tgt))));
    $('pearlSeg').hidden = !isLine(); // 고른 목표음은 작곡에만 있다
    $('pearlSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pearl === 'all') === S.pearlAll)));
    renderBoxTools();
    document.querySelector('.stage').classList.toggle('no-now', !S.showNow || inTrash('now-big')); // 큰 코드 칸은 휴지통에 (12-09 밤): 악보가 그 자리로
    $('showNow').closest('label').style.display = inTrash('now-big') ? 'none' : '';
    { const off = viewNow() === 'off' && !drillOn(); $('boardScroll').hidden = off; $('legend').hidden = off; } // 지판에 보일 음이 [끔]이면 지판도 끈다 (12-09 밤, 사용자: "끔이면 지판도 꺼 버려"). 연습 탭의 끔은 연습 음만 보는 것이라 그대로
    $('beats').style.display = inTrash('beat-dots') ? 'none' : ''; // [시작] 옆 박 점도 휴지통에: 박은 악보의 마디 게이지로 본다
    // [보기 ▾] 접힌 줄에 지금 고른 것 (점 글자 · 상자 · 진주)
    const lab = { degree: '코드 도수', key: '키 도수', note: '음이름' }[S.labelMode] || '';
    const box = inTrash('shape-box') ? '' : S.boxShape === 'off' ? '상자 끔' : `상자 ${{ 1: '1번', 2: '2번', 12: '1+2', 21: '2+1' }[S.boxShape] || S.boxShape}`; // 모양 상자: 휴지통 (trash.js)
    $('viewMoreSum').textContent = [lab, box, isLine() && S.pearlAll ? '같은 음 전부' : ''].filter(Boolean).join(' · ');
    if (!$('viewMore').open) $('viewMore').open = true; // 설정 창으로 옮겼다 (12-09 밤): 늘 펼쳐 둔다
  }
  $('viewMore').addEventListener('toggle', () => { if (S.viewMore !== $('viewMore').open) { S.viewMore = $('viewMore').open; save(); } });
  $('viewMore').querySelector('summary').addEventListener('click', (e) => { if (e.detail) { const sm = e.currentTarget; setTimeout(() => sm.blur(), 0); } }); // 마우스로 펼쳤으면 Space는 그대로 시작·정지
  function renderHowto() {
    $('howto').textContent = drillOn()
      ? (inTrash('drill-notes') ? '진행 줄 칸을 누르면 그 칸의 첫 음들이 지판에 나와요.' : '진행 줄 칸을 누르면 그 칸의 연습 음이 패널에 나와요.') + ' 진행 줄을 Shift+클릭하면 연습 구간(마디)을 골라 그 구간만 되풀이해요(구간 템포로 그 구간만 느리게도). ' + (DRILL_BOX_FIXED ? '박스는 12음이 다 들어오는 고정 자리예요(2줄 ~ 6줄 가운데 골라요. 그 안에서만 오르내려요).' : '지판을 누르면 그 프렛이 박스의 검지 자리가 돼요(박스 4프렛 안에서만 오르내려요).') + ' 이 탭에서는 곡의 목표음을 숨겨 둬요([코드 · 목표음] 탭에 그대로). ← → 칸 옮기기 · Shift+← → 구간 끝 · Ctrl+Z 되돌리기 · Esc 연습 구간 풀기(곡 전체로) · Space 시작/정지'
      : isLine()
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
    newSongSid();
    song.saved = false; // 새 곡: 처음 저장할 때 이름을 묻는다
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
      onClose: () => { if (keyboard && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true }); },
    });
  }
  $('progBtn').addEventListener('click', (e) => openPicker(e));
  // 키: 곡 전체(코드·목표음)를 가까운 쪽으로 옮긴다
  // say: 알림 글을 바꿀 때 (옮긴 키 → 글). 없으면 '곡을 F로 옮겼어요 (+5반음)'
  // rotate: 연습 탭의 키 돌기 (song.rotateKey: 되돌리기 한 번에 돌기 전 곡 · 목표음은 12키 돌면 제자리)
  function transposeTo(pc, say = null, rotate = false) {
    let semis = mod(pc - song.key.pc, 12);
    if (semis > 6) semis -= 12;
    if (!(rotate ? song.rotateKey(semis) : song.transpose(semis))) return false;
    if (!rotate && playing && sched && rotN() && drillOn()) sched.rot0 = sched.cyc + 1; // 키 돌기 중에 손으로 키를 골랐다: 그 키에서 N바퀴를 온전히 (지금 바퀴는 세지 않는다)
    afterSongEdit();
    const sh = song.lastShift != null ? song.lastShift : semis;
    const msg = say ? say(song.key) : `곡을 ${keyLabel(song.key)}로 옮겼어요 (코드·목표음 ${sh > 0 ? '+' : ''}${sh}반음).`;
    if (isLine()) ltStatus(msg); // 프리에서는 알리지 않는다: 키 · 코드가 바뀐 것이 보인다
    return true;
  }
  $('key').addEventListener('change', () => transposeTo(Number($('key').value)));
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
  // 학습의 곡과 프리·작곡의 곡은 따로 (2026-12-03): 학습에서 라인을 열어도 작곡하던 곡은 그대로 남는다.
  //  쪽을 건너가면 지금 곡과 그루브(템포·드럼)를 넣어 두고 다른 쪽 것을 꺼낸다. 되돌리기 기록도 곡마다 (다시 열면 없다)
  const sideOf = (m) => (m === 'learn' ? 'learn' : 'main');
  function swapSong(to) {
    let other = songAway || (S.songAway ? Song.fromJSON(S.songAway) : null);
    if (!other && to === 'learn' && !isEmpty() && lickFit()) other = Song.fromJSON(song.toJSON()); // 예전 프리에서 켜 둔 라인 · 넣은 라인은 학습으로 따라온다
    if (!other && to === 'learn') other = new Song({ key: { pc: song.key.pc, mode: song.key.mode } }); // 빈 곡 → 코스의 지금 라인
    if (!other) { other = Song.fromProgression(S.prog) || new Song({ key: S.prog.key }); if (!other.name) other.name = S.prog.name; }
    const g = S.grooveAway;
    S.grooveAway = grooveNow();
    songAway = song;
    S.songAway = song.toJSON();
    song = other;
    if (!applyGroove(g) && song.groove) applyGroove(song.groove);
    if (!song.groove) song.groove = grooveNow();
    song.select(0, 0);
    sel = 0;
    pendingNotes = [];
    pendingJoin = [];
    lastBeatSig = beatSig();
    lickCache.sig = '';
    keepSong();
  }
  function setMode(m) {
    if (!['free', 'line', 'learn'].includes(m) || m === S.mode) return;
    if (m === 'learn' && inTrash('learn-mode')) return; // 휴지통에 있는 동안은 안 들어간다
    const was = playing;
    const cross = sideOf(m) !== sideOf(S.mode);
    let at = isLine() ? Math.min(sel, Math.max(0, song.length - 1)) : mod(viewK, Math.max(1, song.length));
    if (playing) stop();
    S.mode = m;
    save();
    if (cross) { swapSong(sideOf(m)); at = 0; setRange(null, { quiet: true, restart: false }); }
    if (m === 'line') { sel = Math.min(at, song.length); song.selectIndex(sel); if (song.groove) applyGroove(song.groove); }
    else setRange(null, { quiet: true, restart: false });
    viewK = at;
    timeline = makeTimeline();
    if (cross) { syncLick(); lickNotesChanged(); }
    renderAll();
    if (m === 'learn' && learnEnsure()) return; // 학습 곡이 비었으면(처음) 코스의 지금 라인을 연다
    if (was && !cross && !isEmpty()) play({ countIn: false, from: at }); // 다른 곡으로 건너갔으면 [시작]을 다시 누른다
  }
  document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', () => { if (r.checked) setMode(r.value); }));

  // ---------- 작곡: 곡 고치기 ----------
  // 고치는 칸은 늘 sel (재생 중에는 sel이 지금 연주되는 칸을 따라간다). 곡의 고른 칸(song.cur)도 같이 맞춘다
  function select(i, { focus = false } = {}) {
    sel = Math.max(0, Math.min(song.length, i));
    if (sel < song.length) { pendingNotes = []; pendingJoin = []; }
    else if (song.length && drillOn()) { setComposeTab('chords'); ltStatus('끝 자리에서는 코드를 붙여요: [코드 · 목표음] 탭으로 바꿨어요.'); } // 연습 탭에는 코드 후보가 없다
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
    syncLick(); // 곡이 켜 둔 라인의 진행이 아니게 됐으면 라인을 끈다 (키만 옮긴 건 그대로 따라 옮긴다)
    renderLickPanel();
    // 곡의 고른 칸은 동작이 옮겨 둔 그대로 (select()를 다시 부르면 '방금 채운 칸' 표시가 풀려서 근음을 이어 누를 수 없다)
    if (advance) song.selectIndex(Math.min(drillOn() ? Math.max(0, song.length - 1) : song.length, sel + 1)); // 연습 탭: 끝 자리(코드 붙이기)로는 안 간다
    else if (at != null) song.selectIndex(Math.min(song.length, at));
    if (fromTop) { pendingNotes = []; pendingJoin = []; }
    if (playing && isLine() && !fromTop && song.length) { sel = Math.min(mod(viewK, song.length), song.length - 1); song.selectIndex(sel); }
    else sel = song.curIndex;
    if (drillOn() && song.length && sel >= song.length) { sel = song.length - 1; song.selectIndex(sel); } // 연습 탭에는 끝 자리(코드 붙이기)가 없다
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
    if (drillOn()) { renderRepeat(); drillRewindow(); } // 되돌리기 등으로 연습 구간이 바뀌었으면 새 구간으로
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
    if (!quiet && range) { const sp = rangeSpan(); ltStatus(`${sp[0] + 1}~${sp[1] + 1}마디를 골랐어요 (${sp[1] - sp[0] + 1}마디). Esc로 풀어요.`); }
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
    renderComposeTabs();
    if (drillOn()) { renderDrill(); return; }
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

  // ---------- 작곡 패널 탭 · 연습 (2026-12-07 저녁, drill.js · docs/drills.md) ----------
  //  앱은 솔로를 만들지 않는다 (사용자: "솔로를 제작하려고 하면 음악적이지 않을 수밖에 … 연습하는 거나 만들어야 했던 거였어").
  //  코드 진행 위의 하농: 단계(앱이 골라 둔 규칙 하나)를 진행 전체에 똑같이. [시작]으로 반주와 같이 친다.
  //  지판 · 진행 줄 띠 · 소리는 라인과 같은 길(melodyNow). 이 탭에서는 곡의 목표음을 안 보여 준다 (곡에는 그대로 남는다)
  function renderComposeTabs() {
    const dr = drillOn();
    $('ltTabs').hidden = !DRL || inTrash('drill-all'); // 탭이 하나뿐이면 탭 줄도 숨긴다
    $('ltTabs').querySelectorAll('[data-tab]').forEach((b) => { const on = (b.dataset.tab === 'drill') === dr; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $('ltChordsPane').hidden = dr;
    $('ltDrillPane').hidden = !dr;
  }
  function setComposeTab(t) {
    if (!['chords', 'drill'].includes(t) || t === S.composeTab) return;
    if (t === 'drill' && inTrash('drill-all')) return;
    S.composeTab = t;
    save();
    if (t === 'drill' && song.length && sel >= song.length && !playing) { // 연습 탭에는 끝 자리(코드 붙이기)가 없다: 마지막 칸으로
      sel = song.length - 1;
      song.selectIndex(sel);
      pendingNotes = [];
      pendingJoin = [];
    }
    drillShown = '';
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
    renderTimeline();
    renderLineTools();
    renderLegend();
    renderViewTools(); // 지판에 보일 음은 탭마다 따로
    renderHowto();
    renderStep(playing || !isLine() ? viewK : sel);
    renderRepeat();
    drillRewindow(); // 재생 중: 연습 구간 ↔ 곡 전체(코드 탭의 범위)
    if (t === 'drill' && !isEmpty()) {
      ltStatus(!drillSongMode() ? '단계를 고르고 [시작]을 눌러요. 지판을 누르면 그 자리에서 시작해요.'
        : song.drills.length ? '이 곡 연습: 연습을 고르고 [시작]. 진행 줄 Shift+클릭으로 구간, 칩으로 규칙을 바꿔요.'
          : '이 곡 연습: [＋ 새 연습 만들기]로 시작하거나, [단계 연습]에서 단계를 골라 가져와요.');
    }
  }
  $('ltTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    if (e.detail) b.blur();
    setComposeTab(b.dataset.tab);
  });
  $('ltTabs').addEventListener('keydown', (e) => { // 탭 목록: ←→로 옮긴다
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    const t = S.composeTab === 'drill' ? 'chords' : 'drill';
    setComposeTab(t);
    $('ltTabs').querySelector(`[data-tab="${t}"]`).focus();
  });

  const drillIndex = (id) => drillStages().findIndex((s) => s.id === id);
  const spanText = (sp) => (sp ? barsText(sp) : '곡 전체');
  const prSpan = (p) => spanIn(p.a, p.b);
  const prTitle = (p) => p.name || spanText(prSpan(p));
  const prMeta = (p) => (p.name ? `${spanText(prSpan(p))} · ` : '') + DRL.describe(p.rule);
  // 템포 사다리: [처음, 목표] (단계는 단계의 것, 이 곡 연습은 연습마다 고친 것). 짧은 구간(4마디 이하)은 2바퀴마다, 긴 구간은 바퀴마다 +4
  const LADDER_STEP = 4;
  function drillLadder() {
    const src = drillSrc();
    const span = src ? src.bpm : [60, 120];
    const dr = drillFit();
    return { from: span[0], to: span[1], every: (dr ? dr.bars : song.barsTotal) <= 4 ? 2 : 1 };
  }
  // 재생을 시작할 때: 사다리를 켰으면 지금 템포가 사다리 밖일 때만 처음 템포로 (멈췄다 이어 치면 그 템포 그대로)
  function drillLadderStart() {
    if (!drillOn() || !S.drillLadder || !drillSrc()) return;
    const L = drillLadder();
    if (S.bpm < L.from || S.bpm > L.to) setBpm(L.from);
  }
  // 새 바퀴 (lickTurn): 사다리를 켰으면 N바퀴마다 +4 (목표 템포까지)
  function drillTurn(cyc) {
    if (!drillSrc()) return;
    const L = S.drillLadder ? drillLadder() : null;
    if (L && cyc > 0 && cyc % L.every === 0 && S.bpm < L.to) {
      setBpm(Math.min(L.to, S.bpm + LADDER_STEP));
      drillShown = '';
      renderDrill();
    }
    if (slideN()) { if (cyc - sched.rot0 >= slideN()) drillSlideTurn(cyc); } // 박스 밀기가 먼저 (둘을 같이 켜지 않는다)
    else if (rotN() && cyc - sched.rot0 >= rotN()) drillKeyTurn(cyc);
  }
  /* 연습 탭의 키 돌기 (12-09 밤, 사용자: "일단 키 돌기 붙여 보자". 목적 ②: 여러 키를 연습하는 방법):
   *  N바퀴(바퀴 = 연습 구간이나 곡 한 번)마다 곡을 4도 위 키로 (C → F → B♭ …, 12번이면 처음 키). 고정 박스라 키가 돌아도 자리는 그대로다.
   *  학습 모드의 키 돌기와 같은 흐름(lickTurn)인데 세 가지를 더 챙긴다:
   *  - 곡은 song.rotateKey로 옮긴다: 되돌리기 한 번에 돌기 전 곡, 목표음은 12키 돌면 제자리 (작곡의 곡은 사용자가 만든 것이라)
   *  - 새 키의 줄은 첫 바퀴부터 (sched.cyc0). 여러 바퀴에 한 줄이어도 키마다 같은 자리에서 시작한다
   *  - 키가 넘어가기 전부터 '올 음'은 새 키의 음 (lickOverlay의 rot · drillNextFit). 안 그러면 넘어가는 순간에야 첫 음이 보인다
   *  소리는 0.1초쯤 앞서 예약해서, 화면은 그만큼 일찍 새 키가 된다 (학습과 같다). 그 틈(gap)에는 앞 키의 마지막 음 진주만 남긴다 (drillGap) */
  const DRILL_ROTATE = [[0, '끔'], [1, '1바퀴마다'], [2, '2바퀴마다'], [4, '4바퀴마다']];
  const keyRound = (k) => { const k1 = keyAfter(k); return `${keyShort(k)} → ${keyShort(k1)} → ${keyShort(keyAfter(k1))} …`; };
  const rotN = () => (inTrash('drill-rot') ? 0 : S.drillRotate); // 키 돌기는 휴지통에 (꺼내면 다시 돈다)
  let drillGap = null; // 키 · 박스가 막 넘어간 틈: 앞 줄의 마지막 음 { place, label, t(울리기 시작한 때) }
  const gapNow = () => { const lk = drillCache.res; const cur = lk && lickShown >= 0 ? lk.notes[lickShown] : null; return cur && cur.place ? { place: cur.place, label: lickLabel(cur), t: lickShownT } : null; };
  /* 박스 밀기 (12-09 밤, 사용자: "반복할 때마다 키가 바뀌는 게 아니라 박스가 밀려나는 거야"): N바퀴마다 박스를 한 프렛 위로. 곡 · 키 · 반주는 그대로다.
   *  키 돌기와 같은 틀을 쓴다 (새 줄은 첫 바퀴부터 sched.cyc0 · 넘어가기 전부터 올 음은 새 자리의 음 drillNextFit · 넘어가는 틈 drillGap). 곡을 고치지 않으니 되돌리기와는 상관없다 */
  const slideRange = (set, o) => { const g = DRL.boxGeom(slideBox({ set, fret: null }, o), song.key); return `${g.fret}~${g.fret + g.width - 1}프렛`; };
  function drillSlideTurn(cyc) {
    const src = drillSrc();
    const next = DRL.boxSlideNext(src.box.set, drillSlideO);
    if (next === drillSlideO) return;
    drillGap = gapNow();
    sched.cyc0 = cyc;
    sched.rot0 = cyc;
    drillSlideO = next;
    drillChanged(`박스 밀기: ${slideRange(src.box.set, next)}으로 옮겼어요. 그다음은 ${slideRange(src.box.set, DRL.boxSlideNext(src.box.set, next))}.`);
  }
  function drillSetSlide(v) {
    if (v === 'home') { // 처음 자리로
      if (!drillSlideO) return;
      drillSlideO = 0;
      if (playing && sched) sched.rot0 = sched.cyc + 1;
      drillChanged('박스를 처음 자리로 돌려놨어요.');
      return;
    }
    if (!DRILL_ROTATE.some(([x]) => x === v) || v === S.drillSlide) return;
    S.drillSlide = v;
    if (v) S.drillRotate = 0;
    save();
    if (playing && sched) sched.rot0 = sched.cyc; // 치는 중에 바꾸면 지금 바퀴부터 센다
    const src = drillSrc();
    drillChanged(v ? `박스 밀기: ${v}바퀴마다 박스가 한 프렛 위로 가요 (${src ? `${slideRange(src.box.set, drillSlideO)} → ${slideRange(src.box.set, DRL.boxSlideNext(src.box.set, drillSlideO))} …` : ''}). 키와 반주는 그대로예요.${S.repeat === 'once' ? ' 재생이 [한 번]이면 안 밀려요: [전체 반복]으로 바꿔요.' : playing ? '' : ' [시작]하면 밀려요.'}` : '박스 밀기를 껐어요. 박스는 지금 자리에 있어요.');
  }
  function drillKeyTurn(cyc) {
    const gap = gapNow(); // 옮기기 전에 (도수는 앞 키의 코드로)
    const was = [sched.cyc0, sched.rot0];
    sched.cyc0 = cyc; // 옮기면서 화면을 다시 그리니까 먼저
    sched.rot0 = cyc;
    drillGap = gap;
    if (transposeTo(keyAfter(song.key).pc, (k) => `키 돌기: ${keyLabel(k)}로 옮겼어요. 그다음은 ${keyLabel(keyAfter(k))}.`, true)) return;
    [sched.cyc0, sched.rot0] = was;
    drillGap = null;
  }
  // 화면이 지금 치는 바퀴(재생을 시작한 바퀴가 0)와 박(시간표의 박 번호). 소리 예약(sched.cyc)보다 조금 늦다
  const viewCyc = () => (viewEv ? Math.floor(viewEv.k / cycleLen()) : 0);
  const viewBeat = () => (viewEv ? timeline.starts[viewEv.info.slot] + viewEv.info.beatInSlot : sched ? sched.win.ws + mod(sched.rel0, sched.win.wl) : 0);
  // 키 돌기: 지금 줄이 끝나는 바퀴(at: 그 바퀴부터 다음 키) · 화면 기준으로 몇 바퀴 남았나(left). 안 돌면 null
  function drillTurnNow() {
    const n = slideN() || rotN();
    if (!playing || !sched || !n || sched.once || !drillOn()) return null;
    const at = Math.max(sched.rot0 + n, sched.cyc + 1);
    return { at, left: Math.max(1, at - Math.max(viewCyc(), sched.cyc0)) };
  }
  function drillSetRotate(v) {
    if (!DRILL_ROTATE.some(([x]) => x === v) || v === S.drillRotate) return;
    S.drillRotate = v;
    if (v) S.drillSlide = 0;
    save();
    if (playing && sched) sched.rot0 = sched.cyc; // 치는 중에 바꾸면 지금 바퀴부터 센다
    drillShown = '';
    renderDrill();
    if (playing) renderBoard(viewK); // 올 음 미리 보기도
    ltStatus(v ? `키 돌기: ${v}바퀴마다 4도 위 키로 옮겨요 (${keyRound(song.key)}). 박스는 그 자리 그대로예요.${S.repeat === 'once' ? ' 재생이 [한 번]이면 안 돌아요: [전체 반복]으로 바꿔요.' : playing ? '' : ' [시작]하면 돌아요.'}` : '키 돌기를 껐어요. 지금 키에 머물러요.');
  }
  const drBtn = (act, text, { off = false, title = '', cls = 'btn small', on = null } = {}) =>
    `<button type="button" class="${cls}" data-dl="${act}" data-dl-key="${act}"${on == null ? '' : ` aria-pressed="${on}"`}${off ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${text}</button>`;
  // 칸 i에서 시작하는 연습 음들
  function drillNotesIn(dr, i) {
    const s0 = slotStart16(i);
    const len = song.view(i).beats * 4;
    return dr.notes.filter((n) => { const t = n.bar * 16 + n.at; return (!(dr.cycles > 1) || n.cyc === drillCyc) && t >= s0 - 1e-6 && t < s0 + len - 1e-6; });
  }
  // 이 칸의 음: 음이름 + 그 코드의 도수. 착지는 굵게, 들어가려고 고친 음은 점선 밑줄, 재료 밖 음은 물결 밑줄
  function drillNotesHTML(dr, i) {
    const v = song.view(i);
    const ns = drillNotesIn(dr, i);
    if (!ns.length) return `<span class="so-ch">${chordHTML(v.chord)}</span> <span class="so-hint">연습 구간 밖 칸이에요 (${spanText(dr.a > 0 || dr.b < song.barsTotal - 1 ? [dr.a, dr.b] : null)})</span>`;
    return `<span class="so-ch">${chordHTML(v.chord)}</span> ` + ns.map((n) => {
      const x = LN.toneOf(v.chord, mod(n.midi, 12), v.key);
      const tip = `${x.intervalName || x.degree}${n.land ? ' · 착지' : ''}${n.orn ? ' · 꾸밈음 (다음 음으로 들어가는 음)' : n.x ? ' · 재료 밖 (들어가려고 끼운 음)' : n.ap ? ' · 착지로 들어가려고 고친 음' : ''}${n.place ? ` · ${FB.placeLabel(n.place.string, n.place.fret)}` : ''}`;
      return `${n.tri && n.tri.k === 0 ? '<span class="so-3" title="셋잇단">³</span>' : ''}<span class="so-nt k-${x.kind}${n.land ? ' dl-land' : ''}${n.orn ? ' dl-orn' : n.x ? ' so-x' : n.ap ? ' dl-ap' : ''}" title="${esc(tip)}">${esc(x.name)}<small>${esc(x.degree)}</small></span>`;
    }).join(' ');
  }
  const drillNotesBlock = (dr, at) => (!dr ? '' : (dr.cycles > 1 ? `<p class="so-hint dl-cyc">박스를 끊지 않고 오르내려서 <b>${dr.cycles}바퀴</b>마다 같은 줄이 돌아와요. ${playing ? '지금' : '아래는'} <b>${drillCyc + 1}바퀴째</b> 줄이에요 ([악보 보기]에 ${dr.cycles}바퀴가 다 있어요).</p>` : '')
    + `<p class="so-notes" data-at="${at}:${drillCyc}" aria-label="이 칸의 연습 음">${drillNotesHTML(dr, at)}</p>`
    + (dr.notes.some((n) => n.orn) ? '<p class="so-hint">굵은 음이 착지, 작고 흐린 음은 꾸밈음(다음 음으로 들어가는 음)이에요. 나머지가 뼈대(재료 음)예요.</p>' : dr.notes.some((n) => n.x) ? '<p class="so-hint">굵은 음이 착지, 점선 밑줄은 착지로 들어가려고 고친 음, 물결 밑줄은 재료 밖 음(들어가려고 끼운 반음)이에요.</p>' : '<p class="so-hint">굵은 음이 코드가 바뀌는 첫 박의 착지예요. 진행 줄 칸을 누르면 그 칸의 음이 나와요.</p>'));
    const dlShort = (axis, v) => (axis === 'sq' ? (Number(v) === 1 ? '걷기' : `${v}음`) : axis === 'mat' && v === 'guide' ? '가이드톤' : DRL.NAMES[axis][v]);
  /* 축 칩 (이 곡 연습). 맞춤(12-08 밤): 재료 · 착지 · 꾸밈 · 처음 방향만 고르고 박자는 앱이 코드마다 맞춘다.
   *  박자 · 모양 · 착지 음 길이는 [직접 고치기] 안에 접어 둔다 (직접이면 펼쳐 둔다). fit: 앱이 고른 박자 (칸마다 { rh, hold }) */
  // 6줄 전체 박스에서는 가이드톤을 안 쓴다 (12-08 밤, 사용자: "역시 가이드톤이 필요 없다. 회색으로만"): 서로 회색 (이 곡 연습에서만)
  const GUIDE_WIDE = '6줄 전체에서는 가이드톤을 안 써요. 가이드톤은 3줄 박스에서 (줄을 먼저 바꿔요)';
  function drillAxesHTML(r, fit, set) {
    const desc = (axis, v) => { const d = DRL.DESC[axis]; return typeof d === 'object' ? d[v] : d; };
    /* 지금 못 쓰는 칩은 숨기지 않고 회색으로 (12-08 밤, 사용자: "숨기지 말고 회색으로 표시하는 거로 하자"): [까닭, 고른 값 표시를 남길지]
     *  - 방향: 착지가 '이어서'일 때 (흘러가듯 가서 고를 게 없다)
     *  - 꾸밈 자리: 꾸밈을 고르기 전 · 착지: 맞춤 가이드톤은 늘 '이어서' · 모양 · 착지 음 길이: 박자를 앱이 맞출 때 · 가이드톤: 6줄 전체 박스 */
    const offOf = (axis, v) => {
      if (axis === 'at' && r.appr === 'none') return ['꾸밈(윗음에서 · 반음 아래에서 …)을 먼저 골라요. 그러면 꾸밈음을 어디에 붙일지 고를 수 있어요', false];
      if (axis === 'land' && r.fit && r.mat === 'guide') return ['가이드톤은 늘 이어서 가요: 코드가 바뀔 때 같은 음이면 그대로, 아니면 가까운 음으로. 코드톤 · 3·5·7·9에서 착지를 골라요', true];
      if (axis === 'dir' && r.land === 'any') return ['이어서는 흘러가듯 가요: 가던 쪽으로 계속 가고 박스 끝에서만 돌아요. 착지(3도 · 근음 …)를 고르면 코드마다 그 음에서 위로 · 아래로를 정할 수 있어요', false];
      if ((axis === 'sq' || axis === 'hold') && r.fit) return ['박자를 앱이 맞출 때는 안 써요 (걷기만, 착지 음 길이는 앱이). 위의 [직접]을 누르면 고를 수 있어요', false];
      if (axis === 'mat' && v === 'guide' && set === 'all' && r.mat !== 'guide') return [GUIDE_WIDE, true];
      return null;
    };
    const row = (axis, label) => `<div class="so-row" role="group" aria-label="${DRL.AXIS_NAMES[axis]}"><span class="so-rh">${label || DRL.AXIS_NAMES[axis]}</span><div class="so-chips">`
      + DRL.AXES[axis].map((v) => {
        const off = offOf(axis, v);
        const on = String(r[axis]) === String(v) && (!off || off[1]);
        return `<button type="button" class="so-chip${off ? ' dim' : ''}" data-dl-axis="${axis}" data-dl-val="${v}" data-dl-key="ax:${axis}:${v}" aria-pressed="${on}"${off ? ' disabled' : ''} title="${esc(off ? off[0] : desc(axis, v) || '')}">${esc(dlShort(axis, v))}</button>`;
      }).join('')
      + '</div></div>';
    let how = '';
    if (r.fit && fit && fit.length) {
      const seen = [...new Set(fit.map((x) => DRL.NAMES.rh[x.rh] + (x.hold ? ' (착지 음 길게)' : '')))];
      how = `<p class="so-hint dl-fit">박자는 앱이 코드마다 맞췄어요: <b>${esc(seen.join(' · '))}</b>. 박스 안 재료 음을 한 번쯤 훑는 빠르기예요.</p>`;
    }
    const open = !r.fit || drillOpen.manual;
    const manual = `<details class="dl-more dl-manual" data-dl-det="manual"${open ? ' open' : ''}><summary>직접 고치기 <small>${r.fit ? '박자를 내가 정할 때 · 묶음(하농)' : '박자 · 모양 · 착지 음 길이를 내가 정해요'}</small></summary>`
      + row('fit') + row('rh', r.fit ? '가장 빠르게' : '') + row('sq') + row('hold') + '</details>';
    const main = inTrash('orn') ? ['mat', 'land', 'dir'] : ['mat', 'land', 'appr', 'at', 'dir']; // 꾸밈: 휴지통 (trash.js)
    return '<div class="dl-axes">' + main.map((axis) => row(axis)).join('') + how + (inTrash('drill-manual') ? '' : manual) + '</div>';
  }
  function drillListHTML() {
    const STG = drillStages();
    const done = STG.filter((s) => S.drillDone[s.id]).length;
    const cur = drillStage().id;
    return `<details class="dl-more" data-dl-det="list"${drillOpen.list ? ' open' : ''}><summary>단계 목록 (${inTrash('drill-pass') ? `${STG.length}단계` : `${done}/${STG.length} 통과`})</summary>`
      + DRL.PARTS.filter((p) => STG.some((s) => s.part === p.n)).map((p) => `<p class="dl-part"><b>${p.n}부 ${esc(p.name)}</b> <small>${esc(p.desc)}</small></p><div class="dl-stages">`
        + STG.map((s, k) => (s.part !== p.n ? '' : `<button type="button" class="dl-st" data-dl-stage="${s.id}" data-dl-key="st:${s.id}" aria-pressed="${s.id === cur}" title="${esc(DRL.describe(s.rule))}">${k + 1}. ${esc(s.name)}${S.drillDone[s.id] ? ` <span class="dl-ok">✓ ♩${S.drillDone[s.id].bpm}</span>` : ''}</button>`)).join('')
        + '</div>').join('') + '</details>';
  }
  // 구간: 첫 마디 ~ 끝 마디 (진행 줄 Shift+클릭으로도). sp: [a, b] | null(곡 전체)
  // 구간 칸(첫 마디 ~ 끝 마디 · [곡 전체])은 12-08 밤에 지웠다 (사용자: UI가 맘에 안 든다, 진행 줄 Shift+클릭이 낫다). 구간은 진행 줄 Shift+클릭 · Shift+← →로 고르고 Esc로 푼다
  // 구간 특훈: 구간을 잡았을 때만 켜진다 (곡 전체면 회색). [원래 · 3/4 · 1/2]
  function drillSlowHTML() {
    const on = !!spanSlowId();
    const now = spanSlowNow();
    return '<div class="dl-axes dl-slow"><div class="so-row" role="group" aria-label="구간 템포"><span class="so-rh">구간 템포</span><div class="so-chips">'
      + SPAN_SLOW.map(([f, name]) => `<button type="button" class="so-chip${on ? '' : ' dim'}" data-dl-slow="${f}" data-dl-key="slow:${f}" aria-pressed="${on && f === now}"${on ? '' : ' disabled'} title="${esc(on ? (f === 1 ? `곡 템포 그대로 (♩${S.bpm})` : `이 구간만 ${name} 빠르기로 (♩${Math.round(S.bpm * f)}). 구간을 풀면(Esc) 원래 템포로 돌아와요`) : '진행 줄에서 마디를 누르고 Shift+클릭으로 구간을 잡으면 그 구간만 느리게 칠 수 있어요')}">${esc(name)}${on && f !== 1 ? ` <small>♩${Math.round(S.bpm * f)}</small>` : ''}</button>`).join('')
      + '</div></div></div>';
  }
  function drillSetSlow(f) {
    const id = spanSlowId();
    if (!id || !SPAN_SLOW.some(([x]) => x === f)) return;
    spanSlow = { id, f };
    drillShown = '';
    renderDrill();
    ltStatus(f === 1 ? `구간 템포: 원래대로 ♩${S.bpm}.` : `구간 템포: ♩${S.bpm} → ♩${Math.round(S.bpm * f)} (${SPAN_SLOW.find(([x]) => x === f)[1]}). 이 구간만이에요. Esc로 구간을 풀면 원래 템포로 돌아와요.${playing ? ' 다음 코드부터 바뀌어요.' : ''}`);
  }
  function drillLadderCheck(L, withRange) {
    return `<label class="lt-check"><input type="checkbox" data-dl="ladder" data-dl-key="ladder"${S.drillLadder ? ' checked' : ''}> 템포 사다리${withRange ? ` ♩${L.from} → ♩${L.to}` : ''} (${L.every === 1 ? '바퀴마다' : `${L.every}바퀴마다`} +${LADDER_STEP})</label>`
      + `<span class="so-hint">${S.drillLadder ? (S.bpm >= L.to ? '목표 템포예요! 이 템포로 되면 [통과]' : `지금 ♩${S.bpm}${playing ? ' · 치는 대로 올라가요' : ' · [시작]하면 올라가요'}`) : `지금 ♩${S.bpm}`}</span>`;
  }
  // 박스: 줄 · 검지 프렛 (자동 = 키에 맞춘 자리: C면 2프렛). 지판을 누르면 그 프렛이 검지 자리
  function drillBoxHTML(src) {
    const g = DRL.boxGeom(src.box, song.key);
    const chip = (kind, val, on, label, tip, off) => `<button type="button" class="so-chip${off ? ' dim' : ''}" data-dl-box="${kind}" data-dl-val="${val}" data-dl-key="box:${kind}:${val}" aria-pressed="${on}"${off ? ' disabled' : ''} title="${esc(off ? (typeof off === 'string' ? off : GUIDE_WIDE) : tip)}">${esc(label)}</button>`;
    const fx = !!DRILL_BOX_FIXED; // 고정 박스: 박스 줄 · 검지는 회색
    const noWide = src.kind === 'song' && src.rule.mat === 'guide' && g.set !== 'all';
    const fixTip = (k) => { const gg = DRL.boxGeom({ set: k }, song.key); return `12음이 다 들어오는 자리: ${gg.rows.map((x) => `${x.string}번줄 ${x.lo}~${x.hi}`).join(' · ')}프렛 (칸 ${[...gg.mainAll.values()].reduce((n, c) => n + c.length, 0)}개). 키가 바뀌어도 그대로예요`; };
    const sets = DRL.BOX_SET_ORDER.filter((k) => fx || !DRL.BOX_FIXED[k]).map((k) => chip('set', k, k === g.set, DRL.BOX_SET_NAMES[k], DRL.BOX_FIXED[k] ? fixTip(k) : `박스 줄: ${DRL.BOX_SET_NAMES[k]}`, fx ? (DRL.BOX_FIXED[k] ? false : BOX_FIXED_TIP) : k === 'all' && noWide)).join('');
    /* 내 박스 (12-09 밤, 사용자: "몇 개의 프렛, 몇 개의 줄, 몇 번째 프렛에서 시작, 몇 번줄에서 시작 이걸 정해서 … 부족하게 코드 진행을 연습"): 박스 줄의 [내 박스]를 고르면 네 줄이 나온다 */
    const isFree = src.box.set === 'free';
    const fr = isFree ? src.box.free : null;
    const freeSet = chip('set', 'free', isFree, '내 박스', '줄 수 · 첫 줄 · 프렛 수 · 첫 프렛을 내가 정하는 박스예요. 12음이 다 안 들어와도 돼요: 부족한 음으로 치는 연습', false);
    const fchip = (k, v, label, tip, off) => `<button type="button" class="so-chip${off ? ' dim' : ''}" data-dl-free="${k}" data-dl-val="${v}" data-dl-key="free:${k}:${v}" aria-pressed="${fr[k] === v}"${off ? ' disabled' : ''} title="${esc(tip)}">${esc(label)}</button>`;
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const maxF = isFree ? FB.MAX_FRET - fr.w + 1 : 0;
    const freeRows = !isFree ? '' : `<div class="so-row" role="group" aria-label="내 박스 줄 수"><span class="so-rh">줄 수</span><div class="so-chips dl-frets">${range(1, 6).map((v) => fchip('n', v, String(v), `${v}줄`)).join('')}</div></div>`
      + `<div class="so-row" role="group" aria-label="내 박스 첫 줄"><span class="so-rh">첫 줄</span><div class="so-chips dl-frets">${range(1, 6).reverse().map((v) => fchip('s', v, String(v), `${v}번줄부터 가는 줄 쪽으로 (지금 ${fr.n}줄)${v < fr.n ? `. ${v}번줄부터면 ${v}줄까지만 돼서 줄 수가 줄어요` : ''}`)).join('')}</div></div>`
      + `<div class="so-row" role="group" aria-label="내 박스 프렛 수"><span class="so-rh">프렛 수</span><div class="so-chips dl-frets">${range(1, DRL.FREE_MAX_W).map((v) => fchip('w', v, String(v), `${v}프렛`)).join('')}</div></div>`
      + `<div class="so-row" role="group" aria-label="내 박스 첫 프렛"><span class="so-rh">첫 프렛</span><div class="so-chips dl-frets">${range(0, FB.MAX_FRET).map((v) => fchip('f', v, String(v), v > maxF ? `${fr.w}프렛 박스는 ${maxF}프렛까지에서 시작해요 (지판이 ${FB.MAX_FRET}프렛까지)` : v === 0 ? '개방현부터' : `${v}프렛부터 (${v}~${v + fr.w - 1}프렛)`, v > maxF)).join('')}</div></div>`;
    const freeHint = !isFree ? '' : `${DRL.freeName(fr)} · 칸 ${fr.n * fr.w}개 · 12음 가운데 ${new Set([...g.main.keys()].map((m) => mod(m, 12))).size}음. 이 안에서만 쳐요 (코드의 음이 박스에 없으면 있는 음으로 쳐요) · 지판을 누르면 그 칸이 굵은 줄 쪽 첫 프렛`;
    const auto = DRL.boxAutoFret(song.key, g.set);
    let frets = chip('fret', 'auto', g.auto, fx ? '자동' : `자동 ${auto}`, `이 키의 자리: 키가 바뀌면 박스가 따라가요 (지금 키 · 이 줄에서는 검지 ${auto}프렛)`, fx ? BOX_FIXED_TIP : false);
    for (let f = 1; f <= 12; f++) frets += chip('fret', f, !g.auto && f === g.fret, String(f), fx ? BOX_FIXED_TIP : `검지 ${f}프렛 (${f}~${f + g.width - 1}프렛 박스)`, fx ? (f === g.fret ? false : BOX_FIXED_TIP) : false);
    // 키 12개: 누르면 곡이 그 키로 옮겨 가고(위쪽 [키]와 같다), 자동 박스는 그 키의 자리로 따라간다
    const minor = song.key.mode === 'minor';
    const keys = (minor ? TH.MINOR_KEY_NAMES : TH.MAJOR_KEY_NAMES).map((nm, pc) => chip('key', pc, pc === song.key.pc, TH.pretty(nm) + (minor ? 'm' : ''),
      fx ? `곡을 ${keyLabel({ pc, mode: song.key.mode })}로 옮겨요 · 박스는 그 자리 그대로` : `곡을 ${keyLabel({ pc, mode: song.key.mode })}로 옮겨요 · 이 줄의 자동 자리는 검지 ${DRL.boxAutoFret({ pc, mode: song.key.mode }, g.set)}프렛`)).join('');
    // 키 돌기 (12-09 밤): N바퀴마다 4도 위 키로. 치는 중에는 몇 바퀴 뒤 어느 키로 가는지
    const k1 = keyAfter(song.key);
    const rn = drillTurnNow();
    const rotTip = (v) => (v ? `${v}바퀴(연습 구간이나 곡 한 번)를 칠 때마다 곡이 4도 위 키로 옮겨 가요 (${keyRound(song.key)}). 12번이면 처음 키예요. 박스는 그 자리 그대로` : '키를 돌지 않고 지금 키에 머물러요');
    const rots = DRILL_ROTATE.map(([v, name]) => `<button type="button" class="so-chip" data-dl-rot="${v}" data-dl-key="rot:${v}" aria-pressed="${v === S.drillRotate}" title="${esc(rotTip(v))}">${esc(name)}</button>`).join('');
    const sl = S.drillSlide;
    const slNext = slideRange(g.set, DRL.boxSlideNext(g.set, drillSlideO));
    const slides = !fx ? '' : DRILL_ROTATE.map(([v, name]) => `<button type="button" class="so-chip" data-dl-slide="${v}" data-dl-key="slide:${v}" aria-pressed="${v === sl}" title="${esc(v ? `${v}바퀴(연습 구간이나 곡 한 번)를 칠 때마다 박스가 한 프렛 위로 가요. 키와 반주는 그대로예요. 한 프렛 빼고는 같은 음이라 조금씩 새 자리에 익숙해져요. 지판 끝에 닿으면 아래로 내려와 이어 가요` : '박스를 밀지 않고 지금 자리에 둬요')}">${esc(name)}</button>`).join('')
      + (drillSlideO ? `<button type="button" class="so-chip" data-dl-slide="home" data-dl-key="slide:home" aria-pressed="false" title="박스를 처음 자리(${esc(slideRange(g.set, 0))})로 돌려놔요">처음 자리로</button>` : '')
      + `<span class="so-hint dl-rot-now">${esc(sl && rn ? (rn.left === 1 ? `이번 바퀴가 끝나면 ${slNext}으로` : `${rn.left}바퀴 뒤 ${slNext}으로`) : sl && S.repeat === 'once' ? '재생이 [한 번]이면 안 밀려요' : `지금 ${slideRange(g.set, drillSlideO)}${sl ? ` → ${slNext} … 한 프렛씩` : ''}`)}</span>`;
    const rotNow = !S.drillRotate ? '' : `<span class="so-hint dl-rot-now">${esc(rn ? (rn.left === 1 ? `이번 바퀴가 끝나면 ${keyShort(k1)}로` : `${rn.left}바퀴 뒤 ${keyShort(k1)}로`) : S.repeat === 'once' ? '재생이 [한 번]이면 안 돌아요' : `${keyRound(song.key)} 4도씩`)}</span>`;
    return '<div class="dl-axes dl-box">'
      + `<div class="so-row" role="group" aria-label="키"><span class="so-rh">키</span><div class="so-chips dl-frets">${keys}</div></div>`
      + (inTrash('drill-rot') ? '' : `<div class="so-row" role="group" aria-label="키 돌기"><span class="so-rh">키 돌기</span><div class="so-chips">${rots}${rotNow}</div></div>`)
      + (fx && !inTrash('drill-slide') ? `<div class="so-row" role="group" aria-label="박스 밀기"><span class="so-rh">박스 밀기</span><div class="so-chips">${slides}</div></div>` : '')
      + `<div class="so-row" role="group" aria-label="박스 줄"><span class="so-rh">박스</span><div class="so-chips">${fx ? freeSet : ''}${sets}</div></div>`
      + freeRows
      + `<div class="so-row" role="group" aria-label="박스 검지 프렛"><span class="so-rh">검지</span><div class="so-chips dl-frets">${frets}</div></div>`
      + `<p class="so-hint">${isFree ? esc(freeHint) : fx ? `${g.rows.map((x) => `${x.string}번줄 ${x.lo}~${x.hi}`).join(' · ')}프렛에 고정이에요. 12음이 다 들어와요. 12키 모두 이 자리에서 오르내려요` : `${g.fret}~${g.fret + g.width - 1}프렛 안에서만 오르내려요 · 지판을 누르면 그 프렛이 검지 자리`}</p>`
      + '</div>';
  }
  // 연습 탭 지판의 박스 테두리 (박스 안 연습일 때)
  function drillBoxDraw() {
    const src = drillSrc();
    if (!src || isEmpty()) return null;
    const g = DRL.boxGeom(src.box, song.key);
    return { rows: g.rows.map((x) => ({ string: x.string, lo: x.lo, hi: x.hi })), root: null };
  }
  const drillKeepHTML = () => (inTrash('drill-keep') ? '' : '<section class="so-sec"><h4>저장 · 다른 곳에서 연습</h4><div class="so-acts">'
    + drBtn('save', '내 라인으로 저장', { title: '이 연습 줄을 진행 · 키와 같이 내 라인에 저장해요 (학습 모드의 키 돌기 · 느리게 시작 · 바퀴 수로 연습)' })
    + drBtn('learn', '학습에서 연습 ▸', { title: '내 라인으로 저장하고 학습 모드로 가서 그 라인을 켜요 (12키 돌기 · 느리게 시작)' })
    + `<label class="lt-check"><input type="checkbox" data-dl="sound" data-dl-key="sound"${S.drillSound ? ' checked' : ''}> 연습 소리</label>`
    + '</div></section>');
  /* 이 곡 연습 (12-07 밤, 사용자: "내가 원한 진행을 만났을 때 커스텀하고 싶은 게 필요 … 원하는 곡에서 해당 진행에서 연습하기"):
   *  연습 목록 + 고른 연습 고치기 (구간 · 규칙 축 · 템포 · 시작 자리). 연습은 곡에 붙어서 같이 저장된다 (내 곡 · 링크 · 백업) */
  function drillSongHTML(dr, at) {
    const list = song.drills;
    const p = drillPr();
    const nm = song.name ? `‘${esc(song.name)}’` : '이 곡';
    if (!p) {
      return '<section class="so-sec dl-sec">'
        + `<p class="so-intro">${nm}의 진행에서 연습할 거리를 직접 짜 두는 곳이에요. 박스(줄 · 검지)와 재료 · 착지 · 방향을 고르면 박자는 앱이 맞춰요. 연습은 곡에 붙어서 같이 저장돼요.</p>`
        + `<div class="so-acts">${drBtn('add', '＋ 새 연습 만들기')}</div>`
        + '<p class="so-hint">진행 줄을 Shift+클릭해 마디를 고르면 그 구간으로 바로 만들어요. [단계 연습]에서 단계를 골라 [이 곡 연습에 넣기]로 가져와도 돼요.</p>'
        + '</section>';
    }
    const k = list.indexOf(p);
    const sp = prSpan(p);
    const r = p.rule;
    const L = drillLadder();
    const rows = list.map((x, j) => `<button type="button" class="dl-pr" data-dl-pick="${esc(x.id)}" data-dl-key="pk:${esc(x.id)}" aria-pressed="${x.id === p.id}">`
      + `<b>${j + 1}</b> <span class="dl-prt">${esc(prTitle(x))}</span> <small>${esc(prMeta(x))}</small>${x.done ? ` <span class="dl-ok">✓ ♩${x.done.bpm}</span>` : ''}</button>`).join('');
    const listSec = `<section class="so-sec dl-sec"><div class="dl-prs" role="group" aria-label="이 곡의 연습">${rows}</div>`
      + `<div class="so-acts">${drBtn('add', '＋ 새 연습', { title: '고른 연습을 복사해서 하나 더 만들어요 (구간 · 규칙을 바꿔요)' })}<span class="so-hint">연습은 곡에 붙어 있어요: [저장] · 링크로 보내기에 같이 가요</span></div></section>`;
    const head = '<div class="so-head">'
      + `<p class="so-where"><b>${k + 1}번 연습</b> · ${esc(spanText(sp))}${p.done ? ` · <span class="dl-ok">✓ ♩${p.done.bpm} 통과</span>` : ''}<br><span class="dl-name">${esc(p.name || DRL.describe(r))}</span></p>`
      + drBtn('rename', '이름', { title: '이 연습에 이름을 붙여요 (비우면 구간으로 보여요)' })
      + drBtn('del', '빼기', { title: '이 연습을 곡에서 빼요 (되돌리기로 돌아와요)' })
      + '</div>';
    // 휴지통 (trash.js): 규칙 한 줄 · 이 칸의 음 / 악보 보기 / 통과 · 템포
    const body = drillAxesHTML(r, dr ? dr.fit : null, (DRILL_BOX_FIXED ? fixBox(p.box) : DRL.cleanBox(p.box)).set) + (inTrash('drill-notes') ? '' : `<p class="so-now">${esc(DRL.describe(r))}</p>` + drillNotesBlock(dr, at));
    const acts = inTrash('drill-tab') && inTrash('drill-pass') ? '' : '<div class="so-acts">'
      + (inTrash('drill-tab') ? '' : drBtn('tab', '악보 보기', { off: !dr, title: '이 연습 줄을 TAB 악보로 (금색은 착지). 인쇄도 돼요' }))
      + (inTrash('drill-pass') ? '' : drBtn('pass', p.done && p.done.bpm >= S.bpm ? `통과 ✓ (♩${p.done.bpm})` : `통과 ✓ ♩${S.bpm}`, { title: `지금 템포(♩${S.bpm})로 이 연습을 쳤다고 남겨요. 목표는 ♩${L.to}` }))
      + '</div>';
    const tempo = inTrash('drill-pass') ? '' : '<div class="so-acts dl-ladder">'
      + `<span class="so-rh">템포</span><label class="dl-bpm">♩<input type="number" data-dl="bpm0" data-dl-key="bpm0" min="40" max="240" step="1" value="${p.bpm[0]}" aria-label="처음 템포"></label><span>→</span><label class="dl-bpm">♩<input type="number" data-dl="bpm1" data-dl-key="bpm1" min="40" max="240" step="1" value="${p.bpm[1]}" aria-label="목표 템포"></label>`
      + drillLadderCheck(L, false)
      + '</div>';
    return listSec + `<section class="so-sec dl-edit">${head}${drillSlowHTML()}${drillBoxHTML(drillSrc())}${body}${acts}${tempo}</section>`;
  }
  // 단계 연습: 앱이 짠 단계 (◀ ▶ · 할 것 · 들을 것 · 통과 · 단계 목록). 구간은 이번에만 (곡을 바꾸면 풀린다)
  function drillStageHTML(dr, at) {
    const st = drillStage();
    const k = drillIndex(st.id);
    const N = drillStages().length;
    const part = DRL.PARTS.find((p) => p.n === st.part);
    const rec = S.drillDone[st.id];
    const L = drillLadder();
    const head = '<div class="so-head">' + drBtn('prev', '◀', { off: k <= 0, title: '앞 단계' })
      + `<p class="so-where"><b>${k + 1}단계</b> / ${N} · ${part.n}부 ${esc(part.name)}${rec ? ` · <span class="dl-ok">✓ ♩${rec.bpm} 통과</span>` : ''}<br><span class="dl-name">${esc(st.name)}</span></p>`
      + drBtn('next', '▶', { off: k >= N - 1, title: '다음 단계' }) + '</div>';
    const body = `<p class="dl-goal">${esc(st.goal)}</p><p class="dl-ear"><b>들을 것</b> ${esc(st.ear)}</p>`
      + `<p class="so-now">${esc(DRL.describe(st.rule))}</p>` + (inTrash('drill-notes') ? '' : drillNotesBlock(dr, at)); // 이 칸의 음: 휴지통 (이 곡 연습과 같게)
    const acts = '<div class="so-acts">'
      + (inTrash('drill-tab') ? '' : drBtn('tab', '악보 보기', { title: '연습 줄 전체를 TAB 악보로 (금색은 착지). 인쇄도 돼요' }))
      + (inTrash('drill-pass') ? '' : drBtn('pass', rec && rec.bpm >= S.bpm ? `통과 ✓ (♩${rec.bpm})` : `통과 ✓ ♩${S.bpm}`, { title: `지금 템포(♩${S.bpm})로 이 단계를 쳤다고 남겨요. 목표는 ♩${L.to}` }))
      + drBtn('next2', '다음 단계 ▶', { off: k >= N - 1 })
      + drBtn('tosong', '이 곡 연습에 넣기', { title: '이 단계의 규칙 · 구간을 이 곡 연습으로 가져와요. 거기서 구간 · 축을 바꿔요' })
      + '</div>';
    const ladder = inTrash('drill-pass') ? '' : `<div class="so-acts dl-ladder">${drillLadderCheck(L, true)}</div>`;
    const sp = stageSpanNow();
    return `<section class="so-sec dl-sec">${head}${body}${acts}${ladder}${drillSlowHTML()}${drillBoxHTML(drillSrc())}</section>` + drillListHTML();
  }
  function renderDrill() {
    const box = $('dlBody');
    syncBpmOut(); // 구간 · 연습 · 탭이 바뀌면 구간 템포 표시도
    const dr = drillFit();
    const at = isEmpty() ? -1 : Math.max(0, Math.min(song.length - 1, playing ? mod(viewK, song.length) : sel));
    const rn = drillTurnNow();
    const sig = [drillCache.sig, S.drillRotate, S.drillSlide, drillSlideO, inTrash('drill-rot'), inTrash('drill-slide'), rn ? rn.left : '', S.repeat, spanSlowId(), spanSlowNow(), playing, S.drillSound, S.drillLadder, S.bpm, S.drillMode, S.drillPick, JSON.stringify(S.drill), JSON.stringify(S.drillDone), JSON.stringify(song.drills), JSON.stringify(stageSpanNow()), song.barsTotal, song.name, drillOpen.list, isEmpty(), !!dr, drillCyc, song.key.pc, song.key.mode].join('|');
    if (sig === drillShown && box.childElementCount) { drillNotesNow(box, dr, at); return; }
    drillShown = sig;
    const fk = box.contains(document.activeElement) ? document.activeElement.dataset.dlKey : null;
    if (isEmpty()) {
      box.innerHTML = '<p class="so-intro">빈 곡이에요. [코드 · 목표음] 탭에서 코드를 넣거나, 위쪽 곡 이름(▾)으로 진행을 골라요. 그 진행 위에서 연습해요.</p>';
      return;
    }
    const songMode = drillSongMode();
    const n = song.drills.length;
    const modes = '<div class="dl-modes" role="group" aria-label="연습 고르기">'
      + `<button type="button" class="dl-mode" data-dl="m-song" data-dl-key="m-song" aria-pressed="${songMode}" title="이 곡의 진행(구간)에서 내가 짠 연습. 곡과 같이 저장돼요">이 곡 연습${n ? ` <small>${n}</small>` : ''}</button>`
      + `<button type="button" class="dl-mode" data-dl="m-stage" data-dl-key="m-stage" aria-pressed="${!songMode}" title="앱이 짠 ${drillStages().length}단계: 규칙 하나를 진행에 똑같이">단계 연습 <small>${drillStages().length}단계</small></button>`
      + '</div>';
    box.innerHTML = modes + (songMode ? drillSongHTML(dr, at) : drillStageHTML(dr, at)) + (dr ? drillKeepHTML() : '');
    if (fk) {
      let el = box.querySelector(`[data-dl-key="${fk}"]`);
      if (!el || el.disabled) el = box.querySelector('button:not([disabled])');
      if (el) el.focus();
    }
  }
  // 이 칸의 음만 다시 (재생 중 칸이 바뀔 때는 패널 전체를 다시 그리지 않는다: 템포 칸에 적는 중이어도 그대로)
  function drillNotesNow(box, dr, at) {
    const el = box.querySelector('.so-notes');
    if (!el || !dr || el.dataset.at === `${at}:${drillCyc}`) return;
    el.innerHTML = drillNotesHTML(dr, at);
    el.dataset.at = `${at}:${drillCyc}`;
  }
  // 연습 줄이 바뀌었다 (단계 · 연습 · 구간 · 축 · 시작 자리): 진행 줄 띠 · 지판 · 패널 · 재생 방식 단추를 다시
  function drillChanged(msg = null) {
    drillShown = '';
    renderTimeline();
    renderStep(playing ? viewK : sel);
    renderDrill();
    renderRepeat();
    renderLegend(); // 연습이 생기거나 없어지면 범례의 '연습 음'도
    if (msg) ltStatus(msg);
  }
  // 재생 중 재생 구간이 바뀌었으면(연습 · 구간 · 탭을 바꿨다) 새 구간으로 다시 친다
  function drillRewindow() {
    if (!playing || !sched || isEmpty()) return;
    const w = playWindow();
    if (w.first === sched.win.first && w.last === sched.win.last) return;
    const at = isLine() ? Math.min(sel, song.length - 1) : mod(viewK, song.length);
    stop();
    play({ countIn: false, from: w.range ? w.first : at });
  }
  // 이 곡 연습 고치기: 곡을 고치는 동작 (되돌리기 한 번 · 곡과 같이 저장)
  function drillSongEdit(fn, msg = null) {
    drillShown = '';
    const r = songAct(fn, { msg });
    if (r) { drillRewindow(); renderLegend(); } // 범례의 '연습 음'도 (연습이 생기거나 없어졌다)
    return r;
  }
  function drillSetMode(m) {
    if (!['song', 'stage'].includes(m) || m === S.drillMode) return;
    S.drillMode = m;
    save();
    const p = drillPr();
    const st = drillStage();
    drillChanged(m === 'song' ? (p ? `이 곡 연습 · ${song.drills.indexOf(p) + 1}번: ${prTitle(p)} · ${DRL.describe(p.rule)}` : '이 곡 연습: [＋ 새 연습 만들기]로 시작해요. 진행 줄 Shift+클릭으로 구간을 골라도 돼요.')
      : `단계 연습 · ${drillIndex(st.id) + 1}단계 ‘${st.name}’. ${st.goal}`);
    drillRewindow();
  }
  function drillPickPr(id) {
    const p = song.drillById(id);
    if (!p) return;
    if (S.drillPick === id && drillPr() === p) return;
    S.drillPick = id;
    save();
    drillChanged(`${song.drills.indexOf(p) + 1}번 연습: ${prTitle(p)} · ${DRL.describe(p.rule)}`);
    drillRewindow();
  }
  /* 새 연습: 단계 연습에서(그 단계의 규칙 · 템포 · 구간) · 고른 연습을 복사 · 처음이면 지금 단계의 규칙으로
   *  (처음 만들 때 코드 탭에서 고른 마디 범위가 있으면 그 구간). span을 주면 그 구간으로 (진행 줄 Shift+클릭) */
  function drillAdd({ fromStage = false, span } = {}) {
    const cur = drillSongMode() ? drillPr() : null;
    const st = drillStage();
    let x;
    let how;
    if (fromStage || !drillSongMode()) {
      x = { rule: st.rule, bpm: st.bpm.slice(), box: S.drill.box, sp: stageSpanNow() };
      how = `${drillIndex(st.id) + 1}단계 ‘${st.name}’에서 가져왔어요`;
    } else if (cur) {
      x = { rule: cur.rule, bpm: cur.bpm.slice(), box: cur.box, sp: prSpan(cur) };
      how = `${song.drills.indexOf(cur) + 1}번 연습을 복사했어요`;
    } else {
      x = { rule: DRL.cleanRule({ mat: 'guide', land: 'any', rh: 'e8', fit: 1 }), bpm: [60, 120], box: DRL.cleanBox(S.drill.box).set === 'all' ? { set: '321', fret: null } : S.drill.box, sp: rangeSpan() }; // 처음 연습: 맞춤 · 가이드톤부터 (6줄 전체면 3·2·1번줄로: 가이드톤은 3줄 박스에서)
      how = '가이드톤 · 3줄 박스에서 시작해요. 박자는 앱이 박스에 맞춰요';
    }
    if (span !== undefined) x.sp = span;
    let id = null;
    const ok = drillSongEdit(() => {
      id = song.addDrill({ name: '', a: x.sp ? x.sp[0] : null, b: x.sp ? x.sp[1] : null, rule: x.rule, bpm: x.bpm, box: x.box });
      if (id) { S.drillPick = id; S.drillMode = 'song'; save(); }
      return id;
    });
    if (!ok) { ltStatus('연습을 더 만들 수 없어요 (한 곡에 50개까지).'); return; }
    ltStatus(`${song.drills.length}번 연습을 만들었어요: ${spanText(spanIn(x.sp ? x.sp[0] : null, x.sp ? x.sp[1] : null))} · ${how}. 박스 · 재료 · 착지 · 방향을 바꿔 봐요. 구간은 진행 줄 Shift+클릭.`);
  }
  function drillRename() {
    const p = drillPr();
    if (!p) return;
    const n = window.prompt('연습 이름 (비우면 구간으로 보여요)', p.name || '');
    if (n == null) return;
    const name = n.replace(/\s+/g, ' ').trim().slice(0, 40);
    drillSongEdit(() => song.setDrill(p.id, { name }), name ? `이름을 ‘${name}’(으)로 바꿨어요.` : '이름을 지웠어요.');
  }
  function drillDelete() {
    const p = drillPr();
    if (!p) return;
    const list = song.drills;
    const k = list.indexOf(p);
    if (!window.confirm(`${k + 1}번 연습(${prTitle(p)})을 곡에서 뺄까요? 되돌리기로 돌아올 수 있어요.`)) return;
    const next = list[k + 1] || list[k - 1] || null;
    drillSongEdit(() => { const ok = song.removeDrill(p.id); if (ok) { S.drillPick = next ? next.id : null; save(); } return ok; }, `${k + 1}번 연습을 뺐어요. 되돌리기(Ctrl+Z)로 돌아와요.`);
  }
  // 구간 바꾸기 (sp: [a, b] | null 곡 전체): 이 곡 연습은 그 연습의 구간(곡에 저장), 단계 연습은 이번 구간만
  //  이 곡 연습이 하나도 없으면 그 구간으로 새 연습을 만든다
  function drillSetSpan(sp) {
    const s2 = sp ? spanIn(sp[0], sp[1]) : null;
    if (!s2) spanSlow = { id: '', f: 1 }; // 구간을 풀면 구간 템포도 원래대로 (다시 잡으면 원래 빠르기에서)
    const msg = s2 ? `연습 구간: ${barsText(s2)} (${s2[1] - s2[0] + 1}마디만 되풀이)` : '연습 구간: 곡 전체';
    if (drillSongMode()) {
      const p = drillPr();
      if (!p) { if (s2) drillAdd({ span: s2 }); return; }
      drillSongEdit(() => song.setDrill(p.id, { a: s2 ? s2[0] : null, b: s2 ? s2[1] : null }), `${song.drills.indexOf(p) + 1}번 ${msg}. 되돌리기(Ctrl+Z)로 돌아와요.`);
      return;
    }
    if (JSON.stringify(s2) === JSON.stringify(stageSpanNow())) return;
    stageSpan = s2 ? { a: s2[0], b: s2[1], sid: songSid() } : null;
    drillChanged(msg);
    drillRewindow();
  }
  // 진행 줄 Shift+클릭 (연습 탭): 구간 처음(없으면 고른 칸의 마디)부터 누른 마디까지
  function drillSpanClick(bar) {
    const sp = drillSpanNow();
    const from = sp ? sp[0] : song.posOf(Math.min(sel, song.length - 1)).bar;
    drillSetSpan([Math.min(from, bar), Math.max(from, bar)]);
  }
  function drillSetBpm(which, v) {
    const p = drillPr();
    const num = Number(v);
    if (!p || v === '' || !Number.isFinite(num)) { drillShown = ''; renderDrill(); return; }
    const bpm = p.bpm.slice();
    bpm[which] = Math.max(40, Math.min(240, Math.round(num)));
    if (bpm[0] > bpm[1]) { if (which === 0) bpm[1] = bpm[0]; else bpm[0] = bpm[1]; }
    if (!drillSongEdit(() => song.setDrill(p.id, { bpm }), `템포 사다리: ♩${bpm[0]} → ♩${bpm[1]}`)) { drillShown = ''; renderDrill(); }
  }
  function drillGo(id) {
    const st = DRL.stageById(id);
    if (!st) return;
    S.drill = Object.assign({}, S.drill, { stage: st.id });
    save();
    drillChanged(`${drillIndex(st.id) + 1}단계 ‘${st.name}’. ${st.goal}`);
  }
  // 이 곡 연습의 축 하나 바꾸기. 박자를 바꾸면 템포 사다리도 그 박자에 맞게 (템포를 안 고쳤을 때만)
  function drillAxis(axis, val) {
    const p = drillPr();
    if (!p) return;
    const rule = DRL.cleanRule(Object.assign({}, p.rule, { [axis]: val }));
    if (rule.fit && rule.mat === 'guide') rule.land = 'any'; // 맞춤 가이드톤: 착지는 늘 이어서 (칩도 숨긴다)
    const patch = { rule };
    if (axis === 'rh') { const was = DRL.tempoOf(p.rule); if (p.bpm[0] === was[0] && p.bpm[1] === was[1]) patch.bpm = DRL.tempoOf(rule); }
    drillSongEdit(() => song.setDrill(p.id, patch), `${DRL.AXIS_NAMES[axis]}: ${dlShort(axis, rule[axis])} → ${DRL.describe(rule)}`);
  }
  function drillPass() {
    const L = drillLadder();
    const today = new Date().toISOString().slice(0, 10);
    const goal = S.bpm < L.to ? `목표 템포 ♩${L.to}까지 올려 봐요.` : '목표 템포까지 왔어요.';
    if (drillSongMode()) {
      const p = drillPr();
      if (!p) return;
      const prev = p.done;
      const msg = `${song.drills.indexOf(p) + 1}번 연습 ♩${S.bpm} 통과를 남겼어요${prev && prev.bpm > S.bpm ? ` (전에 ♩${prev.bpm}까지 했어요)` : ''}. ${goal}`;
      if (!drillSongEdit(() => song.setDrill(p.id, { done: { bpm: Math.max(S.bpm, prev ? prev.bpm : 0), at: today } }), msg)) ltStatus(msg);
      return;
    }
    const st = drillStage();
    const prev = S.drillDone[st.id];
    S.drillDone = Object.assign({}, S.drillDone, { [st.id]: { bpm: Math.max(S.bpm, prev ? prev.bpm : 0), at: today } });
    save();
    drillShown = '';
    renderDrill();
    ltStatus(`${drillIndex(st.id) + 1}단계 ‘${st.name}’ ♩${S.bpm} 통과를 남겼어요${prev && prev.bpm > S.bpm ? ` (전에 ♩${prev.bpm}까지 했어요)` : ''}. ${S.bpm < L.to ? goal : '목표 템포까지 왔어요. 다음 단계로 ▶'}`);
  }
  // 박스 바꾸기 (patch: { set } | { fret: 1~12 | null 키에 맞춘 자리 }): 이 곡 연습은 그 연습에(곡에 저장), 단계 연습은 설정에
  function drillSetBox(patch) {
    const free = patch.set === 'free' || !!patch.free; // 내 박스: 크기 · 자리를 내가 정한다
    if (DRILL_BOX_FIXED && !free && !(patch.set && DRL.BOX_FIXED[patch.set])) { ltStatus(BOX_FIXED_TIP + '.'); return; }
    const p = drillSongMode() ? drillPr() : null;
    if (drillSongMode() && !p) { ltStatus('먼저 [＋ 새 연습 만들기]로 연습을 만들어요. 그다음 박스를 옮겨요.'); return; }
    if (DRILL_BOX_FIXED) drillSlideO = 0; // 다른 자리: 박스 밀기는 처음 자리부터
    let box;
    if (free) {
      const cur = drillSrc().box;
      const g0 = DRL.boxGeom(cur, song.key); // 처음 켜면 지금 박스의 줄 · 프렛에서 시작
      const base = cur.set === 'free' ? cur.free : { s: Math.max(...g0.strings), n: g0.strings.length, f: g0.fret, w: Math.min(DRL.FREE_MAX_W, g0.width) };
      const fr = Object.assign({}, base, patch.free || {});
      if (patch.free && patch.free.n != null) fr.s = Math.max(fr.s, fr.n); // 줄 수를 늘리면 첫 줄을 굵은 쪽으로
      if (patch.free && patch.free.s != null) fr.n = Math.min(fr.n, fr.s);
      if (patch.free && patch.free.w != null) fr.f = Math.min(fr.f, FB.MAX_FRET - fr.w + 1);
      box = DRL.cleanBox({ set: 'free', free: fr });
    } else box = DRILL_BOX_FIXED ? { set: patch.set, fret: null } : DRL.cleanBox(Object.assign({}, DRL.cleanBox(p ? p.box : S.drill.box), patch));
    const g = DRL.boxGeom(box, song.key);
    const msg = box.set === 'free' ? `내 박스: ${DRL.freeName(box.free)} · 칸 ${box.free.n * box.free.w}개 · 12음 가운데 ${new Set([...g.main.keys()].map((m) => mod(m, 12))).size}음.` : g.fixed ? `박스: ${DRL.BOX_SET_NAMES[g.set]} · ${g.rows.map((x) => `${x.string}번줄 ${x.lo}~${x.hi}`).join(' · ')}프렛. 12음이 다 들어오는 자리예요.` : `박스: ${DRL.BOX_SET_NAMES[g.set]} · 검지 ${g.fret}프렛 (${g.fret}~${g.fret + g.width - 1}프렛${g.auto ? ' · 키에 맞춘 자리' : ''}).`;
    if (p) { drillSongEdit(() => song.setDrill(p.id, { box }), msg); return; }
    S.drill = Object.assign({}, S.drill, { box });
    save();
    drillChanged(msg);
  }
  // 지판 누르기 (연습 탭): 누른 프렛이 박스의 검지 자리
  function drillBoxAt(cell) {
    backing.preview({ target: heard(FB.midiAt(cell.string, cell.fret)), targetVol: S.targetVol }).catch(() => {});
    { const src = drillSrc(); if (src && src.box.set === 'free') { drillSetBox({ free: { f: Math.min(cell.fret, FB.MAX_FRET - src.box.free.w + 1), s: Math.max(cell.string, src.box.free.n) } }); return; } } // 내 박스: 누른 칸이 굵은 줄 쪽 첫 프렛
    if (DRILL_BOX_FIXED) { const src = drillSrc(); const g = DRL.boxGeom(src ? src.box : { set: DRILL_BOX_FIXED }, song.key); ltStatus(g.rows.some((x) => x.string === cell.string && cell.fret >= x.lo && cell.fret <= x.hi) ? `박스 안 음이에요 (${FB.placeLabel(cell.string, cell.fret)}).` : `박스 밖이에요. ${BOX_FIXED_TIP}.`); return; }
    drillSetBox({ fret: Math.max(1, Math.min(12, cell.fret)) });
  }

  // ---------- 연습 악보 (TAB): 마디마다 코드 · 프렛 번호(지판에 놓은 자리 그대로) · 음 길이 선 · 금색 착지 ----------
  //  연습 구간의 마디만, 4마디마다 새 줄. 마디를 누르면 창을 닫고 그 칸을 고른다 (소리는 안 낸다: 밖에서 이어폰 없이 볼 때)
  const TAB = { W: 13, L: 8, R: 4, TOP: 30, GAP: 11 };
  TAB.BW = TAB.L + 16 * TAB.W + TAB.R;
  TAB.H = TAB.TOP + TAB.GAP * 5 + 30;
  function drillTabHTML(dr) {
    const { W, L, BW, H, TOP, GAP } = TAB;
    const slots = [];
    for (let i = 0, t = 0; i < song.length; i++) { const v = song.view(i); slots.push({ t, v, i }); t += v.beats * 4; }
    const yOf = (string) => TOP + (string - 1) * GAP;
    const xOf = (at) => L + at * W + W / 2;
    const fretMark = (x, string, fret, cls) => { const w = fret >= 10 ? 14 : 9; return `<rect class="tab-bg" x="${x - w / 2}" y="${yOf(string) - 6}" width="${w}" height="12"/><text class="tab-f${cls}" x="${x}" y="${yOf(string) + 0.5}">${fret}</text>`; };
    const dur = (a, b, cls) => `<line class="tab-dur${cls}" x1="${L + a * W + 2}" x2="${Math.max(L + a * W + 4, L + b * W - 2)}" y1="${TOP + GAP * 5 + 11}" y2="${TOP + GAP * 5 + 11}"/>`;
    let html = '';
    const K = dr.cycles || 1;
    for (let cy = 0; cy < K; cy++) {
    if (K > 1) html += `<div class="tab-cyc">${cy + 1}바퀴째</div>`;
    const inCy = (n) => K < 2 || n.cyc === cy;
    for (let b = dr.a; b <= dr.b; b++) {
      if (b > dr.a && (b - dr.a) % 4 === 0) html += '<div class="tab-br" aria-hidden="true"></div>';
      let g = '';
      for (let st = 1; st <= 6; st++) g += `<line class="tab-st" x1="0" x2="${BW}" y1="${yOf(st)}" y2="${yOf(st)}"/>`;
      g += `<line class="tab-bl" x1="${BW - 0.5}" x2="${BW - 0.5}" y1="${yOf(1)}" y2="${yOf(6)}"/>`;
      g += `<text class="tab-no" x="${L}" y="10">${b + 1}</text>`;
      slots.filter((x) => x.t >= b * 16 && x.t < b * 16 + 16).forEach((x) => { // 코드 이름 + 착지 도수(금색)
        const land = dr.notes.find((n) => n.land && inCy(n) && Math.abs(n.bar * 16 + n.at - x.t) < 1e-6);
        const dg = land ? LN.toneOf(x.v.chord, mod(land.midi, 12), x.v.key).degree : '';
        g += `<text class="tab-ch" x="${L + (x.t - b * 16) * W}" y="24">${esc(x.v.chord.symbol)}${dg ? `<tspan class="tab-dg" dx="4">${esc(dg)}</tspan>` : ''}</text>`;
      });
      for (let q = 0; q < 4; q++) g += `<text class="tab-beat" x="${xOf(q * 4)}" y="${H - 3}">${q + 1}</text>`;
      const tri3 = new Set(); // 셋잇단 무리마다 '3' 한 번
      dr.notes.forEach((n) => {
        if (n.bar !== b || !n.place || !inCy(n)) return;
        if (n.tri) {
          const g0 = DRL.snap3(n.at - (n.tri.k * n.tri.s) / 3);
          if (!tri3.has(g0)) { tri3.add(g0); g += `<text class="tab-3" x="${L + (g0 + n.tri.s / 2) * W}" y="${TOP + GAP * 5 + 21}">3</text>`; }
        }
        const cls = n.land ? ' is-t' : '';
        g += dur(n.at, Math.min(16, n.at + n.len), cls);
        g += fretMark(xOf(n.at), n.place.string, n.place.fret, cls);
      });
      html += `<svg class="tab-bar" data-bar="${b}" data-cyc="${cy}" viewBox="0 0 ${BW} ${H}" width="${BW}" height="${H}" role="img" aria-label="${K > 1 ? `${cy + 1}바퀴째 ` : ''}${b + 1}마디">${g}</svg>`;
    }
    }
    return html;
  }
  // 연습 이름 (악보 제목 · 내 라인 이름): 'N번 연습 이름' 또는 'N단계 단계 이름'
  const drillWhat = (src) => (src.kind === 'song' ? `${song.drills.indexOf(src.p) + 1}번 연습${src.p.name ? ` ${src.p.name}` : ''}` : `${drillIndex(src.st.id) + 1}단계 ${src.st.name}`);
  const drillSpanOf = (dr) => (dr.a > 0 || dr.b < song.barsTotal - 1 ? [dr.a, dr.b] : null);
  function drillTabOpen() {
    const dr = drillFit();
    if (!dr || !dr.notes.length) { ltStatus('악보로 볼 연습 줄이 없어요. 코드를 먼저 넣어요.'); return; }
    const sp = drillSpanOf(dr);
    $('soTabTitle').textContent = drillWhat(drillSrc());
    const bx = dr.box ? (dr.box.fixed ? `박스 ${DRL.BOX_SET_NAMES[dr.box.set]}` : `박스 ${DRL.BOX_SET_NAMES[dr.box.set]} ${dr.box.fret}~${dr.box.fret + (dr.box.width || 4) - 1}프렛`) : '';
    $('soTabMeta').textContent = [song.name || '', keyLabel(song.key), `♩=${S.bpm}`, sp ? `${barsText(sp)} (${dr.bars}마디)` : `${song.barsTotal}마디`, DRL.describe(dr.rule), bx, dr.cycles > 1 ? `${dr.cycles}바퀴에 한 줄` : ''].filter(Boolean).join(' · ');
    $('soTabBody').innerHTML = drillTabHTML(dr);
    $('soTabDlg').showModal();
  }
  $('soTabClose').addEventListener('click', () => $('soTabDlg').close());
  $('soTabDlg').addEventListener('click', (e) => {
    if (e.target === $('soTabDlg')) { $('soTabDlg').close(); return; } // 바깥(어두운 곳)
    const bar = e.target.closest && e.target.closest('.tab-bar');
    if (!bar) return;
    const b = Number(bar.dataset.bar);
    const cy = Number(bar.dataset.cyc || 0);
    $('soTabDlg').close();
    if (!(b >= 0 && b < song.barsTotal)) return;
    if (!playing && drillOn() && cy !== drillCyc) { drillCyc = cy; drillShown = ''; renderTimeline(); } // 그 바퀴의 줄을 본다
    const i = song.barSlots(b)[0];
    if (!playing) select(i); else renderLineTools();
    ltStatus(`${b + 1}마디로 왔어요: 아래 패널에 이 칸의 음이 나와요.`);
  });
  $('soTabPrint').addEventListener('click', () => {
    document.body.classList.add('tab-print');
    const done = () => { document.body.classList.remove('tab-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000); // afterprint가 안 오는 브라우저
  });

  // 내 라인으로 저장 (진행 글 · 키 · 템포 · 드럼과 같이. 구간이면 그 마디들만). learn이면 학습 모드로 가서 그 라인을 켠다
  //  같은 곡(이번에 열린 그 곡) · 같은 연습 · 같은 규칙 · 구간을 또 저장하면 그 라인을 고친다
  function drillSave({ learn = false } = {}) {
    const dr = drillFit();
    if (!dr || !dr.notes.length) { ltStatus('저장할 연습 줄이 없어요. 코드를 먼저 넣어요.'); return; }
    const src = drillSrc();
    const sp = drillSpanOf(dr);
    const K = dr.cycles || 1; // 여러 바퀴 줄: 진행을 K번 되풀이한 라인으로
    const rel = dr.notes.map((n) => Object.assign({}, n, { bar: (n.cyc || 0) * dr.bars + n.bar - dr.a }));
    const notes = LK.textOf(LK.eventsOf(rel), dr.bars * K);
    const one = song.toSlots().filter((x) => x.bar >= dr.a && x.bar <= dr.b);
    const rows = [];
    for (let c = 0; c < K; c++) one.forEach((x) => rows.push(Object.assign({}, x, { bar: c * dr.bars + x.bar - dr.a })));
    const text = TH.progressionText(rows);
    const name = `${drillWhat(src)} · ${song.name || '내 곡'}${sp ? ` ${barsText(sp)}` : ''}${K > 1 ? ` (${K}바퀴)` : ''}`.slice(0, 60);
    const memo = `연습: ${DRL.describe(dr.rule)}.${src.kind === 'stage' ? ` ${src.st.goal}` : ''}`.slice(0, 400);
    const key = `${songSid()}|${src.kind === 'song' ? `p:${src.p.id}` : `s:${src.st.id}`}|${JSON.stringify(dr.rule)}|${JSON.stringify(src.box)}|${dr.a}-${dr.b}`;
    const was = drillSaved.get(key);
    const again = !!was && !!LK.mine.get(was);
    const id = LK.mine.save({ id: again ? was : null, name, memo, text, key: { pc: song.key.pc, mode: song.key.mode }, notes, bpm: S.bpm, drum: S.drums ? S.drumPattern : null });
    if (!id) { ltStatus('내 라인에 저장하지 못했어요 (저장 공간이 가득 찼거나 곡을 읽지 못했어요).'); return; }
    drillSaved.set(key, id);
    if (!learn) { ltStatus(`내 라인 ‘${name}’${again ? '을(를) 고쳐 저장했어요' : '(으)로 저장했어요'}. 학습 모드의 내 라인에서 키 돌기 · 느리게 시작으로 연습해요.`); return; }
    setMode('learn');
    startLick(LK.get(id));
  }
  $('dlBody').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (e.detail) b.blur(); // 마우스로 눌렀으면 Space는 그대로 시작·정지
    if (b.dataset.dlStage) { drillGo(b.dataset.dlStage); return; }
    if (b.dataset.dlPick) { drillPickPr(b.dataset.dlPick); return; }
    if (b.dataset.dlAxis) { drillAxis(b.dataset.dlAxis, b.dataset.dlVal); return; }
    if (b.dataset.dlSlow) { drillSetSlow(Number(b.dataset.dlSlow)); return; }
    if (b.dataset.dlBox === 'key') { if (Number(b.dataset.dlVal) !== song.key.pc) transposeTo(Number(b.dataset.dlVal)); return; }
    if (b.dataset.dlRot != null) { drillSetRotate(Number(b.dataset.dlRot)); return; }
    if (b.dataset.dlFree) { drillSetBox({ free: { [b.dataset.dlFree]: Number(b.dataset.dlVal) } }); return; }
    if (b.dataset.dlSlide != null) { drillSetSlide(b.dataset.dlSlide === 'home' ? 'home' : Number(b.dataset.dlSlide)); return; }
    if (b.dataset.dlBox) { const v = b.dataset.dlVal; drillSetBox(b.dataset.dlBox === 'set' ? { set: v } : { fret: v === 'auto' ? null : Number(v) }); return; }
    const act = b.dataset.dl;
    const k = drillIndex(drillStage().id);
    if (act === 'm-song' || act === 'm-stage') drillSetMode(act === 'm-song' ? 'song' : 'stage');
    else if (act === 'prev' || act === 'next' || act === 'next2') { const to = drillStages()[k + (act === 'prev' ? -1 : 1)]; if (to) drillGo(to.id); }
    else if (act === 'pass') drillPass();
    else if (act === 'tab') drillTabOpen();
    else if (act === 'add') drillAdd();
    else if (act === 'tosong') drillAdd({ fromStage: true });
    else if (act === 'rename') drillRename();
    else if (act === 'del') drillDelete();
    else if (act === 'save' || act === 'learn') drillSave({ learn: act === 'learn' });
  });
  $('dlBody').addEventListener('change', (e) => {
    const t = e.target;
    const v = t.dataset.dl;
    if (v === 'sound') { S.drillSound = t.checked; save(); drillShown = ''; }
    else if (v === 'ladder') {
      S.drillLadder = t.checked;
      save();
      drillShown = '';
      renderDrill();
      if (S.drillLadder) { const L = drillLadder(); ltStatus(`템포 사다리: ♩${L.from}에서 ${L.every === 1 ? '바퀴마다' : `${L.every}바퀴마다`} +${LADDER_STEP}, ♩${L.to}까지. [시작]하면 올라가요.`); }
    } else if (v === 'bpm0' || v === 'bpm1') drillSetBpm(v === 'bpm0' ? 0 : 1, t.value);
  });
  $('dlBody').addEventListener('toggle', (e) => { // 단계 목록을 펼쳐 둔 것은 다시 그려도 그대로
    const d = e.target.closest && e.target.closest('details[data-dl-det]');
    if (d) drillOpen[d.dataset.dlDet] = d.open;
  }, true);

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
    if (labEdit && !isLine() && !isLearn()) { if (S.boxLab.tool === 'click') { const c = board.cellAt(e.clientX, e.clientY); if (c) labToggle(c); } return; } // 박스 만들기: 클릭 커서면 누른 칸을 넣고 뺀다 (드래그 커서는 아래 pointer 처리)
    if (!isLine()) { // 학습: 내 라인을 적는 중이면 누른 음을 끝에 붙인다 · 프리: 멜로디를 찍는 중이면 누른 자리의 음을 멜로디 끝에
      if (tuneOn()) { const c = board.cellAt(e.clientX, e.clientY); if (c) { board.hover(null); tuneAdd(c); } return; }
      if (isLearn() && lkEdit && !isEmpty()) { const c = board.cellAt(e.clientX, e.clientY); if (c) editAdd(FB.midiAt(c.string, c.fret)); }
      return;
    }
    const cell = board.cellAt(e.clientX, e.clientY);
    if (!cell) return;
    if (drillOn()) { board.hover(null); drillBoxAt(cell); return; } // 연습: 누른 프렛이 박스의 검지 자리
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
    const editing = tuning || (isLearn() && !!lkEdit && !isEmpty()); // 학습에서 내 라인을 적는 중: 다음 음이 들어갈 칸의 코드로
    if (!editing && (!isLine() || isEmpty() || atEnd())) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(hoverRaf);
    hoverRaf = requestAnimationFrame(() => {
      const cell = board.cellAt(clientX, clientY);
      if (!cell) { board.hover(null); return; }
      const s = editing ? song.view(tuning ? tuneFocusSlot() : editCursorSlot()) : song.view(sel);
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
  $('ltNew').addEventListener('click', () => {
    if (!song.reset('')) return;
    newSongSid();
    song.saved = false;
    setRange(null, { quiet: true, restart: false });
    afterSongEdit({ structural: true, select: 0, fromTop: true });
    ltStatus('새 빈 곡이에요. 근음을 누르면 코드가 붙어요. 되돌리기로 앞 곡으로 돌아갈 수 있어요.');
  });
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
    newSongSid();
    song.bars = g.bars;
    song.drills = g.drills; // 그 곡의 연습 (마디 다음에)
    song.tune = g.tune;     // 그 곡의 멜로디 (마디 다음에. 빠뜨리면 앞 곡의 멜로디가 마디 자리대로 남는다: 12-10 밤에 찾음)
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
  // 템포 글자. 구간 특훈이면 '곡 템포 → 지금 치는 템포'
  function syncBpmOut() { $('bpmOut').textContent = spanSlowNow() === 1 ? `${S.bpm} BPM` : `${S.bpm} → ${Math.round(bpmPlay())} BPM`; }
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
    document.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.key])));
    document.querySelectorAll('.mix-vol').forEach((r) => {
      const k = r.dataset.vol;
      if (document.activeElement !== r) r.value = String(S[k]);
      r.setAttribute('aria-valuetext', `${Math.round(S[k] * 100)}%`);
      r.closest('.mix').classList.toggle('is-off', !S[r.previousElementSibling.dataset.key]);
    });
    $('bassStyleTop').value = S.bassStyle;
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
  //  프리에서도 (12-10 밤: 12-09부터 프리만 쓰는데 작곡에서만 남겨서, 프리에서 고른 드럼이 곡에 안 붙었다. 학습의 곡은 따로라 뺀다)
  function grooveTouched() { if (!isLearn() && song) { song.groove = grooveNow(); keepSong(); } }
  // 내장 진행의 그루브: 어울리는 드럼(블루스 = 셔플)을 켜고 그 스타일의 템포로. 드럼 정보가 없는 연습용 진행은 null(그대로)
  function presetGroove(id) {
    const p = PR.byId(id);
    const pat = p && p.drum && DR.presetById(p.drum);
    if (!pat) return null;
    return { bpm: STYLE_BPM[p.drum] || S.bpm, drums: true, click: false, drumPattern: p.drum, drumSwing: Math.round(pat.swing * 100), drumFill: S.drumFill, drumComp: !!pat.comp, drumHuman: S.drumHuman };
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
    const vk = { chords: 'chordVol', bass: 'bassVol', click: 'clickVol', drums: 'drumVolume', targetSound: 'targetVol' }[k];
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
    S.jam = !S.jam;
    if (!S.jam) { jamSes = null; jamQueue = []; mindQueue = []; phraseNow = null; board.jam(null); board.hand(null); }
    save();
    syncTop();
    syncJamRest();
    syncMind(); // 켜고 끈 것은 단추에 보여서 알리지 않는다 (12-10 오후)
  });

  /* 잼 파트너의 생각 (12-10 오후, 사용자: "잼 파트너의 머릿속을 좀 보여 주는 거야. 잼 파트너가 이 멜로디를 재생할 땐 이런 생각을 갖고 있군 (기계적이어도 돼)
   *  … 귀로만 모니터링하면 그거 그거..! 할 수밖에 없으니까"). 악보 아래 한 줄: 말이 울리기 시작하면 그 말을 지을 때 머신이 정한 것(말투 · 갈래 · 모양 · 겨냥 · 들어가는 법 · 주법)을,
   *  말이 끝나면 흐리게 남긴다. 잼 파트너를 켜 두면 멈춰 있어도 자리를 지킨다 (치기 시작하고 멈출 때 지판이 위아래로 밀리지 않게). 글은 jam.js의 describe */
  let mindQueue = []; // [{ t(말이 울리기 시작하는 시각), end(끝나는 시각), id(log의 말), ses }]
  let mindShown = null; // { end, rest }
  let phraseNow = null; // 지금 울리는 말 { end, hand, rest }: 끝나면 생각 줄 · 손 자리를 흐리게
  /* 잼 파트너 게이지 (12-10 밤): 잼 파트너를 켜 두면 생각 줄 아래에 나온다. 움직이면 다음 말부터 달라진다 (잼을 새로 시작하지 않는다).
   *  말투 비율은 셋이 100%를 나눠 먹는다: 하나를 움직이면 나머지 둘이 제 비율대로 줄고 는다. [곡 보고 알아서]면 예전처럼 곡을 보고 뽑는다 */
  function syncDials() {
    $('jamDials').hidden = !(JAM && S.jam) || isLine();
    const gone = inTrash('jam-dials'); // 게이지는 휴지통에: [습관 박물관]만 남는다
    $('jamDials').querySelectorAll(':scope > :not(#jdMuseum)').forEach((el) => { el.hidden = gone; });
    $('jdDense').value = String(S.jamDense);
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
  $('jdDense').addEventListener('input', () => { S.jamDense = clampNum($('jdDense').value, 0, 1, 0.5); save(); syncDials(); });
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
  function renderMuseum() {
    $('jdMuseum').setAttribute('aria-pressed', String($('museumDlg').open));
    if (!$('museumDlg').open || !JAM) return;
    const pool = inTrash('jam-dials'); // 게이지가 휴지통에 있으면 켜 둔 습관만으로 친다
    const can = (h) => h.seq || pool;
    const list = JAM.MUSEUM.filter(can);
    const onN = list.filter(habitOn).length;
    $('hmMeta').textContent = `${JAM.MUSEUM.length}개 가운데 ${onN}개 씀 · ${pool ? '[쓰기]를 켜 둔 습관으로만 쳐요 (말마다 그 가운데 하나). 센 자리는 지판 아래 타겟음으로' : '시퀀스 습관은 [쓰기]로 켜고 꺼요 ([시퀀스] 게이지를 올리면 써요)'}`;
    $('hmAllOn').disabled = onN === list.length;
    $('hmAllOff').disabled = onN === 0;
    const groups = []; // 차수마다 묶어서, 새로 넣은 차수가 맨 위로 (새로 쌓이는 게 먼저 보이게)
    JAM.MUSEUM.forEach((h) => { const g = groups.find((x) => x.since === h.since); if (g) g.list.push(h); else groups.push({ since: h.since, list: [h] }); });
    const openNow = new Set([...$('hmList').querySelectorAll('details[open]')].map((x) => x.dataset.since));
    const first = !$('hmList').querySelector('details');
    $('hmList').innerHTML = groups.reverse().map((g, gi) => { // 차수마다 접는 묶음 (처음 열면 맨 위 차수만 펼쳐 둔다), 한 줄에 하나씩
      const rows = g.list.map((h) => {
        const off = can(h) && !habitOn(h);
        return `<div class="hm-item${off ? ' is-off' : ''}"><button type="button" class="btn small" data-hm="${h.id}" title="눌러서 들어 보기">▶ ${esc(h.name)}</button>`
          + `<span class="hm-since">${h.where ? `<b class="hm-where" title="이 습관을 꺼내는 자리 (곡을 분석하지 않고 잴 수 있는 것으로)">${esc(h.where)}</b> · ` : ''}${h.n ? `${h.n}음 묶음 · ` : ''}${esc(h.since)}</span>`
          + (can(h) ? `<label title="잼 파트너가 이 습관을 쓸지"><input type="checkbox" data-hm-on="${h.id}"${off ? '' : ' checked'}> 쓰기</label>` : '<label></label>') + '</div>';
      }).join('');
      const on = g.list.filter((h) => can(h) && habitOn(h)).length;
      return `<details class="hm-group" data-since="${esc(g.since)}"${(first ? gi === 0 : openNow.has(g.since)) ? ' open' : ''}><summary>${esc(g.since)} · ${g.list.length}개 (${on}개 씀)</summary>${rows}</details>`;
    }).join('');
  }
  $('jdMuseum').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); $('museumDlg').showModal(); renderMuseum(); });
  // 전체 켜기 · 끄기 (사용자: "전체 끄기 켜기를 만들어 줘야지 한 개만 켜지~~~~"). 게이지를 꺼내 쓰는 중이면 [쓰기]가 있는 시퀀스 습관만
  const museumCan = () => JAM.MUSEUM.filter((h) => h.seq || inTrash('jam-dials'));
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
    const pickId = item && item.family ? item.family[Math.floor(Math.random() * item.family.length)] : null; // 가족: 누를 때마다 그 가운데 하나
    const one = pickId ? JAM.HABITS.find((h) => h.id === pickId) : null;
    const ms = JAM.demo(one ? one.id : b.dataset.hm, s.chord, s.key);
    if (!ms.length) return;
    const step = 60 / Math.min(S.bpm, 110) / 2; // 8분음표. 빠른 곡이어도 알아들을 만하게
    /* 자리 습관(세컨더리 · 라인 클리셰 · 빌려 온 코드 · 릴레이티드 투)은 지금 코드가 아니라 그 자리를 그 키에서 만들어 깔고 들려준다.
     * pads: [[코드 이름, 그 코드가 시작하는 음 번호]] · lens: 음 길이(8분음표 수. 끝 음은 빼고) */
    let items;
    let pads = null;
    let lens = null;
    if (item && item.sec) { const c = JAM.demoChords(item.id, s.key); pads = [[c[0], 0], [c[1], ms.length - 1]]; lens = JAM.SECDOMS.find((x) => x.id === item.id).notes.map((x) => x[1]); }
    else if (item && item.ctx) { pads = JAM.demoPads(item.id, s.key); lens = JAM.demoLens(item.id); }
    const padCh = (pads || []).map(([nm, at]) => [TH.parseChord(nm), at]).filter((x) => x[0]);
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
    $('hmText').textContent = `${one ? `${one.name} — ` : ''}${pads ? padCh.map((x) => x[0].symbol).join(' → ') : s.chord.symbol}에서: ${ms.map((m) => TH.pretty(LK.nameOf(m).replace(/-?\d$/, ''))).join(' ')}`;
  });
  function syncMind() {
    syncDials();
    renderMuseum();
    const el = $('jamMindLine');
    const on = !!JAM && S.jam && S.jamMind;
    el.hidden = !on;
    if (!on) { el.innerHTML = ''; el.title = ''; mindShown = null; return; }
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
  function renderBackup() {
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
  $('settingsDlg').addEventListener('close', () => { if (settingsByKeyboard) $('settingsBtn').focus({ preventScroll: true }); });
  $('settingsDlg').addEventListener('click', (e) => { if (e.target === $('settingsDlg')) $('settingsDlg').close(); }); // 바깥(어두운 곳)을 누르면 닫기

  // ---------- 작곡 패널 (오른쪽. 모달이 아니다: 열어 둔 채 연주) ----------
  //  프리에서는 같은 자리에 라인 패널 (손잡이 [◀ 라인])
  function renderPanel() {
    const open = isLine() && S.panelOpen;
    const lickOpen = isLearn() && S.lickOpen;
    document.body.classList.toggle('panel-open', open || lickOpen);
    $('lineTools').hidden = !open;
    $('panelBtn').hidden = !isLine() || S.panelOpen;
    $('lickPanel').hidden = !lickOpen;
    $('lickBtn').hidden = !isLearn() || S.lickOpen;
    if (lickOpen) renderLickPanel();
  }
  // 패널은 위쪽 막대 아래부터 (막대 높이는 화면 폭에 따라 바뀐다)
  const topbarH = () => document.documentElement.style.setProperty('--tb-h', `${document.querySelector('.topbar').offsetHeight}px`);
  if (window.ResizeObserver) new ResizeObserver(topbarH).observe(document.querySelector('.topbar'));
  topbarH();
  $('panelClose').addEventListener('click', () => { S.panelOpen = false; save(); renderPanel(); });
  $('panelBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); S.panelOpen = true; save(); renderPanel(); renderLineTools(); });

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
  const FORM_KEYS = ['volume', 'quiet', 'targetOct', 'countIn', 'jamShow', 'jamHand', 'jamMind', 'jamStyles', 'jamTheme', 'showNow', 'cellTarget', 'showNext', 'showLinks', 'showPrev', 'pearlAll', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'bandReact'].concat(BOX_KEYS);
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
    if (k === 'quiet') backing.setQuiet(S.quiet);
    if (k === 'jamShow' && !S.jamShow) { jamQueue = []; board.jam(null); }
    if (k === 'jamStyles' || k === 'jamTheme') { jamSes = null; jamQueue = []; mindQueue = []; board.jam(null); } // 말투를 켜고 끄면 잼을 새로 시작한다 (치는 중이면 한 마디 안에 다시 친다)
    if (k === 'jamMind' || k === 'jamStyles') { mindQueue = []; syncMind(); }
    if (k === 'jamHand' && !S.jamHand) board.hand(null);
    save();
    updateOutputs();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
    if (k === 'bassStyle') syncTop(); // [베이스] 게이지 옆 칸도 같은 값으로
    if (k === 'showNow') renderViewTools(); // 지판 위 큰 코드 칸 보이기·숨기기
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
    if (id === 'learn-mode' && !e.target.checked && isLearn()) setMode('free'); // 학습 모드에 있었으면 프리로
    save();
    drillShown = '';
    renderAll();
    const t = TT.trash.byId(id);
    notice(e.target.checked ? `‘${t.name}’을(를) 휴지통에서 꺼냈어요. ${t.where}에 다시 보여요.` : `‘${t.name}’을(를) 휴지통에 다시 넣었어요.`, 4000);
  });
  $('trashList').addEventListener('input', (e) => e.stopPropagation());
  renderTrash();
  $('settings').addEventListener('input', onSetting);
  $('settings').addEventListener('change', onSetting);
  $('settings').addEventListener('submit', (e) => e.preventDefault());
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
    const sp = drillOn() ? drillSpanNow() : S.repeat === 'range' ? rangeSpan() : null; // 연습 탭: 연습 구간만 되풀이 (한 번이면 한 번)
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
  let bandSt = null;   // 반주 베이스: 앞 칸이 남긴 것 (셔플 부기의 오름·내림)
  /* 잼 파트너 (12-10, jam.js · docs/jam.md): 재생하는 동안 말(짧은 멜로디)을 지어 소리로 들려준다. 지판에는 설정에서 켰을 때만 보인다 (아래 jamShow)
   *  박은 재생 구간의 처음부터 이어서 센다 (sched.rel0 + b). 라인 · 연습 줄을 들려주는 중에는 쉰다 */
  const JAM_VOL = 1; // 처음 값. 음량 게이지는 두지 않는다 (사용자: "슬라이더 이런 것도 없어")
  let jamSes = null; // 이번 재생의 잼 (재생을 시작할 때 · 끌 때 비운다)
  /* 지판에 보이기 (설정의 jamShow, 기본 끔): 머신의 음마다 손이 덜 움직이는 자리를 골라 그 음이 울릴 때 연보라 고리를 띄운다.
   *  사용자: "보여주기에 코스트가 없다면 보여주기, 일단 안보여주기 해도 상관없어". Claude는 처음엔 소리로만 받기를 권해서 꺼 둔 채로 넣었다 */
  let jamQueue = []; // [{ t(울리는 시각), dur(초), place }]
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
  const jamOn = () => !!JAM && S.jam && !melodyNow();
  /* 잼 파트너에게 주는 것 (말마다 읽는다). 게이지가 휴지통에 있으면(12-10 밤부터) 타겟음과 습관으로만:
   *  habits = 박물관에서 켜 둔 습관 · targets = 지판 아래 타겟음 단추에서 켜 둔 도수. 게이지를 꺼내면 예전처럼 게이지 값 + 시퀀스 습관의 켬 · 끔 */
  // 습관을 쓰는가: 처음부터 켜 둔 습관은 꺼 둔 목록에 없으면, 처음에는 꺼 둔 습관(auto: 경우의 수로 만든 것)은 켜 둔 목록에 있으면
  const habitOn = (h) => (h.auto ? S.jamHabitsOn.includes(h.id) : !S.jamHabitsOff.includes(h.id));
  // 주법(해머링 · 풀링 · 슬라이드 · 벤딩 · 겹음)은 안 쓴다: 휴지통이 아니라 참고 목록으로 옮겼다 (12-11, docs/jam.md '주법 참고 목록'). 아무 음에나 붙이던 예전 방식(jam.js articulate)은 꺼 둔다
  const jamDials = () => Object.assign({ noTech: true, endTonic: S.endTonic }, inTrash('jam-dials') // 주법도 휴지통에 있으면 뺀다
    ? { habits: [].concat(...JAM.MUSEUM.filter(habitOn).map((h) => h.family || [h.id])), targets: S.targetSet } // 가족(4차의 변형들)은 한 줄로 켜고 끈다
    : { dense: S.jamDense, out: S.jamOut, mix: S.jamMix, seq: S.jamSeq, habitsOff: [].concat(...JAM.MUSEUM.filter((h) => h.seq && !habitOn(h)).map((h) => h.family || [h.id])) });
  function jamNew(from) {
    const at = (abs) => {
      const wl = sched.win.wl;
      const info = timeline.beats[sched.win.ws + mod(abs, wl)] || timeline.beats[0];
      const s = slotAt(Math.floor(abs / wl) * cycleLen() + info.slot);
      return { chord: s.chord, key: s.key, start: info.beatInSlot === 0, beatInBar: info.beatInBar };
    };
    /* 곡의 멜로디(테마)를 잼 파트너에게 (12-10 밤, 사용자: "이제 메인 멜로디랑 연관을 지어 볼까!"): [a, b) 틱에서 시작하는 테마 음.
     * 잼의 틱은 재생을 시작한 창(곡 전체나 구간)을 되풀이해 센다: 창의 첫 박이 곡의 ws번째 박. 멜로디는 16분 칸 = 3틱 */
    const T = S.jamTheme && song.tune ? tuneNotes().map((n) => ({ tick: Math.round((n.bar * 16 + n.at) * 3), len: Math.max(1, Math.round(n.len * 3)), midi: n.midi })) : [];
    const theme = !T.length ? null : (a, b) => {
      const C = sched.win.wl * 12;
      const w0 = sched.win.ws * 12;
      const out = [];
      for (let c = Math.floor(a / C); c <= Math.floor(b / C); c++) T.forEach((x) => { const t = c * C + x.tick - w0; if (x.tick >= w0 && x.tick < w0 + C && t >= a && t < b) out.push({ tick: t, len: x.len, midi: x.midi }); });
      return out;
    };
    return JAM.create({ at, from, bpm: () => bpmPlay(), styles: S.jamStyles, cycle: sched.win.wl, theme, dials: jamDials, home: () => song.key }); // 말투는 곡 한 바퀴마다 다시 생각한다. 게이지는 말마다 읽는다
  }
  let starting = false;
  let playBus = null; // 이 재생의 출력. 정지할 때 이것을 닫는다 (드럼 창의 칸 소리가 backing.bus를 바꿔 놓아도 맞는 것을 닫게)
  let playGen = 0; // 시작 준비가 겹칠 때 늦게 끝난 앞 준비를 버린다
  let cancelStart = false;
  let frameGen = 0;
  // 보던 칸(작곡은 고른 칸, from을 주면 그 칸)이 든 마디의 처음부터. countIn: false면 바로 (재생 중에 바꿔서 이어 칠 때)
  async function play({ countIn = S.countIn, from = null } = {}) {
    if (playing || starting || isEmpty()) return;
    backing.stopPreview(); // 잇기 듣기 · 후보 듣기가 곡 위에 겹치지 않게
    starting = true;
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
    drillLadderStart(); // 연습 템포 사다리: 사다리 밖 템포면 처음 템포로
    playing = true;
    keepAwake(true);
    document.body.classList.add('is-playing');
    renderLegend(); // 범례는 치는 중 · 멈춤이 다르다 (연습)
    $('playText').textContent = '정지';
    const n = cycleLen();
    let start = mod(from != null ? from : isLine() ? Math.min(sel, n - 1) : isLearn() && lkEdit ? 0 : tuneOn() ? tuneFrom() : viewK, n); // 학습에서 내 라인을 적는 중이면 라인 처음부터 듣는다 · 멜로디를 찍는 중이면 마지막 음이 든 줄의 처음부터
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
      spb: 60 / bpmPlay(), // 한 박 길이. 템포를 바꾸면 다음 코드부터 (구간 특훈이면 그 배수로)
      timer: 0,
      cyc: 0, // 예약한 마지막 바퀴 (라인 연습 흐름이 새 바퀴를 안다)
      cyc0: 0, // 연습 탭의 키 돌기: 지금 줄이 시작한 바퀴 (새 키의 줄은 첫 바퀴부터)
      rot0: 0, // 키 돌기: 이 바퀴부터 N바퀴를 센다
    };
    queue = [];
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
    lickCycle = -1;
    lickHeard.clear();
    viewEv = null;
    drillGap = null;
    if (drillCyc) { drillCyc = 0; renderTimeline(); drillShown = ''; } // 여러 바퀴 연습 줄은 첫 바퀴부터
    bandLast = null;
    bandSt = null;
    jamSes = null;
    jamQueue = [];
    mindQueue = [];
    jamHand = { string: 3, fret: 7 };
    if (isLine()) { sel = start; song.selectIndex(sel); }
    renderStep(start);
    if (isLine()) renderLineTools();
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
    keepAwake(false);
    clearInterval(sched.timer);
    backing.stop(playBus || undefined);
    playBus = null;
    backing.stopPreview(); // 재생 중에 찍은 목표음 미리 듣기도
    queue = [];
    lickQueue = [];
    jamQueue = [];
    mindQueue = [];
    phraseNow = null;
    mindRest();
    board.jam(null);
    board.hand(null);
    lickShown = -1;
    lickCycle = -1;
    viewEv = null;
    drillGap = null;
    markLickStrip();
    renderLickMeta(); // 연습 흐름 글을 '재생 전' 글로
    document.body.classList.remove('is-playing');
    $('playText').textContent = '시작';
    setBeat(-1);
    barProgress(null);
    $('status').textContent = '';
    board.setSoon(false);
    if (isLine()) { renderLineTools(); renderStep(sel); } else renderStep(mod(viewK, cycleLen()));
    renderLegend();
  }
  // 재생 중 그 칸으로 건너뛰기 (카운트인 없이 그 칸이 든 마디부터). 구간 반복 중이면 구간 밖은 구간 처음으로
  function seek(i) {
    if (!playing) return;
    stop();
    if (isLine()) sel = i; else viewK = i;
    play({ countIn: false, from: i });
  }
  const togglePlay = () => (playing || starting ? stop() : play());
  $('playBtn').addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); togglePlay(); });

  // 재생 방식: 전체 반복 / 구간 반복(작곡에서 마디를 골랐을 때) / 한 번
  //  프리에는 마디 범위를 고르는 곳이 없어서 구간 반복은 늘 꺼져 있었다: 프리에서는 단추를 숨긴다
  function renderRepeat() {
    const dr = drillOn();
    const canRange = isLine() && !!rangeSpan();
    if (S.repeat === 'range' && !canRange && !dr) S.repeat = 'all';
    const eff = dr && S.repeat === 'range' ? 'all' : S.repeat; // 연습 탭: 구간 반복 = 연습 구간 되풀이 (전체 반복 단추로 보인다)
    const dsp = dr ? drillSpanNow() : null;
    $('repeatSeg').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.repeat === eff));
      if (b.dataset.repeat === 'range') {
        b.hidden = !isLine() || dr;
        b.disabled = !canRange;
        b.title = canRange ? `${barsText(rangeSpan())}만 반복` : '작곡에서 진행 줄을 Shift+클릭해 마디 범위를 고르면 그 구간만 반복해요';
      }
      if (b.dataset.repeat === 'all') b.title = dsp ? `연습 구간(${barsText(dsp)})을 되풀이` : '곡(진행) 끝에서 처음으로 계속';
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
    const horizon = now + (document.hidden ? 1.5 : 0.12);
    while (sched.nextTime < horizon) {
      if (sched.once && sched.beat >= 0 && sched.rel0 + sched.beat >= sched.win.wl) { sched.endTime = sched.nextTime; return; } // 한 번: 끝까지 쳤다
      if (sched.beat >= 0) lickTurn(sched.beat); // 라인 연습 흐름: 새 바퀴면 키 돌기·템포 올리기 (이 박부터 새 키·새 템포)
      if (chordStartsAt(sched.beat)) sched.spb = 60 / bpmPlay();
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
    if (S.click) backing.click(t, info.beatInBar === 0, S.clickVol);
    if (S.drums && drumPat) { // 마디 번호는 처음부터 이어서 세고, '진행 끝마다' 필인은 구간(곡·진행) 한 바퀴마다
      DR.scheduleBeat(backing, drumPat, { t, spb, beat: info.beatInBar, bar: cyc * sched.win.bars + s.bar - sched.win.bar0, barCount: sched.win.bars },
        { swing: S.drumSwing / 100, fill: S.drumFill, comp: S.drumComp, human: S.drumHuman, volume: S.drumVolume });
    }
    if (info.beatInSlot === 0) {
      const dur = s.beats * spb;
      if (S.chords) backing.chord(t, dur, AU.padVoicing(s.chord), S.chordVol);
      const bm = S.bass && BAND ? BAND.bassMode(S.bassStyle, S.drumPattern, drumPat && drumPat.feel) : 'simple';
      if (S.bass && bm !== 'simple') { // 드럼 따라: 칸마다 그때그때 (다음 칸을 보고 접근음). 바퀴마다 다르다. docs/band.md
        const nk = sched.once && mod(k, cycleLen()) === sched.win.last ? null : nextK(k); // '한 번'의 마지막 칸은 다음이 없다(근음을 길게)
        const nx = nk == null ? null : slotAt(nk);
        // 필인 마디를 끝내는 칸이면 다음 근음으로 올라가는 필 (드럼과 같은 마디 번호, 드럼 소리를 꺼도)
        const fill = !!nx && info.beatInBar + s.beats >= 4 && DR.isFillBar(cyc * sched.win.bars + s.bar - sched.win.bar0, sched.win.bars, S.drumFill);
        // 목표음 반응(작곡): 이 칸·다음 칸 목표음. 목표음을 비워 둔 칸은 조금 더 움직인다(곡에 목표음이 있을 때)
        const react = isLine() && S.bandReact;
        const line = BAND.bassLine({
          style: bm, chord: s.chord, beats: s.beats, next: nx ? nx.chord : null, key: s.key, prev: bandLast, state: bandSt, rng: Math.random, at: info.beatInBar,
          swing: drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5, fill,
          target: react && s.target ? s.target.midi : null, nextTarget: react && nx && nx.target ? nx.target.midi : null,
          move: react && !s.target && song.filled > 0 ? 0.65 : 0.5,
        });
        line.notes.forEach((q) => backing.bassPluck(t + q.beat * spb, q.dur * spb, q.midi, S.bassVol * q.vel));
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
    if (jamOn()) { // 잼 파트너: 이 박에서 시작하는 음 (엇박은 드럼의 스윙만큼 뒤로)
      if (!jamSes) { jamSes = jamNew(sched.rel0 + b); jamKeep = { ses: jamSes, bar0: sched.win.bar0, bars: sched.win.bars, name: song.name || '내 곡', key: keyLabel(song.key), bpm: S.bpm, at: 0 }; }
      jamKeep.at = sched.rel0 + b;
      jamSes.notesAt(sched.rel0 + b, { swing: drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5 })
        .forEach((q) => {
          backing.jam(t + q.beat * spb, q.dur * spb, q.midi, JAM_VOL * q.vel, q); // q에 주법(겹음 · 벤딩 · 슬라이드 · 해머링)이 붙어 온다
          if (S.jamShow) { const place = q.place || jamPlace(q.midi); if (place) jamQueue.push({ t: t + q.beat * spb, dur: q.dur * spb, place }); } // 자리는 잼 파트너가 말 단위로 정한 줄 · 프렛
          if (q.phrase && (S.jamMind || S.jamHand)) mindQueue.push({ t: t + q.beat * spb, end: t + (q.beat + q.span) * spb, id: q.phrase, hand: q.hand, ses: jamSes }); // 말의 첫 음: 생각 줄 · 손 자리
        });
    } else if (jamSes) jamSes = null;
    const lk = melodyNow();
    const dcy = lk && lk.def.drill ? cyc - sched.cyc0 : cyc; // 연습: 키 돌기로 줄이 새로 시작한 바퀴부터 센다
    if (lk) scheduleLick(lk, s, info, t, spb, dcy); // 라인(학습) · 솔로(작곡): 이 박에서 시작하는 음
    queue.push({ t, k, info, dcy, c0: sched.cyc0 });
  }
  function frame(gen) {
    if (!playing || gen !== frameGen) return;
    const now = backing.now - backing.latency;
    let last = null;
    while (queue.length && queue[0].t <= now) last = queue.shift(); // 밀린 게 여럿이면 마지막 것만 그린다
    if (last) apply(last);
    // 라인 음: 시작하면 지금 음으로, 끝나면(쉼표) 지금 음 없이 다음 음만. 밀린 건 모아서 한 번에 그린다
    let lickMoved = false;
    while (lickQueue.length && lickQueue[0].t <= now) {
      const e = lickQueue.shift();
      if (!e.off) {
        lickShown = e.i;
        lickShownT = e.t;
        lickMoved = true;
        const lk = lickNow();
        const n = lk && lk.def.placed ? lk.notes[e.i] : null;
        if (n && n.pid) lickHeard.add(n.pid);
      } else if (lickShown === e.i) { lickShown = -1; lickNext = e.i + 1; lickMoved = true; }
    }
    if (lickMoved) { renderBoard(viewK); markLickStrip(); }
    // 잼 파트너의 음 (지판에 보이기를 켰을 때): 울리기 시작하면 그 자리에 고리. 밀린 것은 마지막 것만
    if (jamQueue.length && jamQueue[0].t <= now) {
      let j = null;
      while (jamQueue.length && jamQueue[0].t <= now) j = jamQueue.shift();
      if (j.t + j.dur > now) board.jam(j.place, j.t + j.dur - now);
    }
    // 잼 파트너의 말: 울리기 시작하면 생각 줄 · 손 자리를, 말이 끝나면 둘 다 흐리게
    if (mindQueue.length && mindQueue[0].t <= now) {
      let m = null;
      while (mindQueue.length && mindQueue[0].t <= now) m = mindQueue.shift();
      phraseNow = { end: m.end, hand: m.hand, rest: false };
      if (S.jamMind) showMind(m);
      if (S.jamHand && m.hand) board.hand(m.hand, 'on');
    }
    if (phraseNow && !phraseNow.rest && now >= phraseNow.end) {
      phraseNow.rest = true;
      mindRest();
      if (S.jamHand && phraseNow.hand) board.hand(phraseNow.hand, 'rest');
    }
    if (sched.endTime && !queue.length && now >= sched.endTime) { // 한 번: 끝나면 멈추고 시작한 칸으로
      const back = sched.startAt;
      stop();
      if (isLine()) { sel = back; song.selectIndex(back); renderLineTools(); }
      renderStep(back);
      return;
    }
    requestAnimationFrame(() => frame(gen));
  }
  function apply(ev) {
    if (ev.count) {
      setBeat(ev.count - 1);
      barProgress(slotAt(viewK).bar, ev.count - 1, true);
      $('status').textContent = `카운트인 ${ev.count}`;
      return;
    }
    if (ev.info.beatInSlot === 0 || $('status').textContent.startsWith('카운트인')) $('status').textContent = '';
    viewEv = ev;
    if (drillGap && ev.c0 === sched.cyc0) drillGap = null; // 화면도 새 키의 바퀴에 들어왔다
    if (ev.k !== viewK) {
      if (isLine()) { sel = mod(ev.k, song.length); song.selectIndex(sel); } // 재생 중에는 지금 연주되는 칸을 고친다
      renderStep(ev.k);
      if (isLine()) renderLineTools();
      const lk = lickNow();
      if (lk) { // 라인: 한 바퀴를 다 돌 때마다 센다 (패널의 'N바퀴')
        const cyc = Math.floor(ev.k / cycleLen());
        if (lickCycle < 0) { lickCycle = cyc; renderLickMeta(); }
        else if (cyc > lickCycle) {
          lickCycle = cyc;
          if (lk.def.placed) { lickHeard.forEach((id) => LK.progress.addCycle(id)); lickHeard.clear(); } // 곡 안에 넣은 라인: 그 바퀴에 울린 라인마다 한 바퀴
          else if (!lk.def.draft) LK.progress.addCycle(lk.def.id);
          renderLickMeta();
          learnCycleDone(lk);
        }
        markLickStrip();
      } else if (drillOn()) { // 연습: 여러 바퀴 줄이면 이번 바퀴의 줄로 (진행 줄 띠 · 패널)
        const dr = drillFit();
        const cy = dr && dr.cycles > 1 ? mod(ev.dcy, dr.cycles) : 0;
        if (ev.c0 === sched.cyc0 && cy !== drillCyc) { drillCyc = cy; renderTimeline(); drillShown = ''; renderDrill(); } // 키가 넘어가기 전에 예약한 박이면 그대로 (새 키의 줄은 첫 바퀴)
        markLickStrip();
      }
    }
    setBeat(ev.info.beatInBar);
    barProgress(slotAt(ev.k).bar, ev.info.beatInBar);
    // 코드의 마지막 박: 다음 코드 타겟을 밝게 (한 박짜리 코드는 그대로)
    const s = slotAt(ev.k);
    const soon = s.beats >= 2 && ev.info.beatInSlot === s.beats - 1;
    board.setSoon(soon);
    $('nowNext').classList.toggle('soon', soon);
  }
  function setBeat(i) {
    $('beats').querySelectorAll('i').forEach((el, j) => el.classList.toggle('on', j === i));
  }

  // ---------- 키보드 ----------
  document.addEventListener('keydown', (e) => {
    if ((PE && PE.isOpen) || (PK && PK.isOpen) || (DE && DE.isOpen) || $('settingsDlg').open || $('soTabDlg').open || $('museumDlg').open) return; // 창이 열려 있으면 창이 처리한다
    const t = e.target;
    const field = t.closest && t.closest('input, select, textarea');
    if (e.key === 'Escape' && isLine() && !field && !range && atEnd() && pendingNotes.length) { e.preventDefault(); clearPending(); return; }
    if (e.key === 'Escape' && drillOn() && !field) { if (drillSpanNow()) { e.preventDefault(); drillSetSpan(null); } return; } // 연습 탭: 구간을 풀어 곡 전체로 (이 곡 연습은 되돌리기로 돌아온다)
    if (e.key === 'Escape' && isLine() && range && !field) { e.preventDefault(); setRange(null); ltStatus('범위를 풀었어요.'); return; }
    const mod2 = e.ctrlKey || e.metaKey;
    if (lkEdit && isLearn() && !field && !mod2 && !e.altKey && e.key === 'Backspace') { e.preventDefault(); editAct('back'); return; } // 내 라인 적기: 마지막 음 지우기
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
      if (k === 'c' && !drillOn() && song.barsTotal && !(window.getSelection && String(window.getSelection()))) { e.preventDefault(); copyBars(); return; }
      if (k === 'v' && !drillOn() && song.clip) { e.preventDefault(); pasteBars(e.shiftKey); return; } // Ctrl+Shift+V 덮어쓰기 (연습 탭에서는 곡을 안 고친다)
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
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      if (playing || isEmpty()) return; // 재생 중에는 진행 줄을 눌러 건너뛴다
      e.preventDefault();
      if (isLine() && e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { // Shift+화살표: 범위를 마디 하나씩
        if (drillOn()) { // 연습 탭: 연습 구간의 끝을 마디 하나씩
          const cb = song.posOf(Math.min(sel, song.length - 1)).bar;
          const sp = drillSpanNow() || [cb, cb];
          const b2 = Math.max(sp[0], Math.min(song.barsTotal - 1, sp[1] + (e.key === 'ArrowRight' ? 1 : -1)));
          drillSetSpan([sp[0], b2]);
          return;
        }
        const base = range || { a: song.posOf(Math.min(sel, song.length - 1)).bar, b: song.posOf(Math.min(sel, song.length - 1)).bar };
        const b2 = Math.max(0, Math.min(song.barsTotal - 1, base.b + (e.key === 'ArrowRight' ? 1 : -1)));
        setRange({ a: base.a, b: b2 });
        return;
      }
      const n = cycleLen();
      const last = isLine() ? n : n - 1; // 작곡은 끝 자리까지
      const cur = isLine() ? sel : mod(viewK, n);
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? last : mod(cur + (e.key === 'ArrowRight' ? 1 : -1), last + 1);
      if (isLine()) { if (range && !drillOn()) setRange(null, { quiet: true }); select(to, { focus: !!(t.closest && t.closest('.tl-cell')) }); }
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
    const digit = /^(Digit|Numpad)([3-6])$/.exec(e.code);
    if (digit && S.boxShape !== 'off' && !e.shiftKey) {
      e.preventDefault();
      const n = Number(digit[2]);
      if (SH.stringsFor(S.boxShape, SH.familyOf(keyNow(), S.boxFamily)).includes(n)) setBox('boxString', n, { tell: true });
      else notice(`${BOX_SHAPE_TEXT[S.boxShape]} 모양은 ${n}번줄에서 시작하면 상자가 다 안 들어가요.`, 3000);
      return;
    }
    if (!isLine() || drillOn()) return;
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
  syncLick(); // 지난번에 켠 라인: 곡이 아직 그 진행이면 그대로
  renderAll();
  learnEnsure(); // 학습으로 열었는데 곡이 코스 라인이 아니면 코스의 지금 라인을
  keepSong();
  try { const m = sessionStorage.getItem(BK_NOTICE); if (m) { sessionStorage.removeItem(BK_NOTICE); startNotice = m; } } catch (e) { /* 없으면 그만 */ }
  if (startNotice) notice(startNotice, 0);
  /* [테스트 기간 · 2026-12-08] 내 컴퓨터에서 파일로 열면(file://) 연습 테스트 곡 · 작곡 → [연습] 탭으로 시작한다 (docs/test-song.md).
   *  사용자: "테스트 기간 동안은 새로고침이든 하면 맨 처음 그 곡이 자동으로 열리게끔 하자"
   *  - 올려 둔 사이트(https)에서는 안 한다: 거기서 치던 곡을 새로고침마다 바꾸지 않게
   *  - 지금 곡이 이미 그 곡이면 다시 불러오지 않는다 (만들어 둔 이 곡 연습이 새로고침에 남게)
   *  - 링크로 받은 곡(#song=…)이 있으면 그 곡이 먼저. 테스트가 끝나면 TEST_SONG을 null로 (또는 이 덩이를 지운다) */
  const TEST_SONG = 'drill-test';
  if (isLine()) setMode('free'); // 새로 열면 늘 프리 모드부터 (12-09 밤, 사용자: "기본은 프리 모드로 가게 해 줘"). 곡은 그대로다 (프리와 작곡은 같은 곡)
  if (TEST_SONG && !inTrash('test-song-auto') && location.protocol === 'file:' && !/^#song=/.test(location.hash)) { // 휴지통에 (12-09 밤)
    const p = PR.byId(TEST_SONG);
    if (p) {
      if (!isLine()) setMode('line');
      if (song.name !== p.name) startSongFrom(Object.assign({}, p, { source: 'preset' }));
      setComposeTab('drill');
    }
  }
  openSongLink(); // 링크로 받은 곡 (#song=…)
  syncMind(); // 잼 파트너의 생각 줄 (잼 파트너가 켜져 있으면 자리를 잡아 둔다)
  if (isLearn() && inTrash('learn-mode')) setMode('free'); // 학습 모드로 닫았던 기기: 프리로 연다
  { const st = document.querySelector('.stage'); st.insertBefore(document.querySelector('.work'), $('boardScroll')); st.classList.add('score-top'); } // 악보(진행 줄)를 지판 위로 (12-09 밤). 되돌리려면 이 줄을 뺀다
  window.TT.app = { get S() { return S; }, get song() { return song; }, get range() { return range; }, get viewK() { return viewK; }, get sel() { return sel; }, get playing() { return playing; }, get lkEdit() { return lkEdit; } }; // 점검용
})();
