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
    chords: true, bass: true, click: true, countIn: true, targetSound: false,
    scaleView: 'scale', labelMode: 'degree', showNext: true, showLinks: true, showPrev: true, showNow: true, autoAdvance: true, panelOpen: true,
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
    // 작곡 패널 탭 (2026-12-03): 'chords' 코드 · 목표음 · 'solo' 솔로 만들기. 솔로 소리 (라인 소리 음량을 같이 쓴다)
    composeTab: 'chords', soloSound: true,
    viewMore: false, // 지판 아래 [보기 ▾]를 펼쳐 두었나 (12-04)
    soloSet: { degree: 'g', phrase: 2, density: 'mid', flavor: 'bebop', register: 'arc', cliche: 'some' }, // 솔로 전체: 마지막에 고른 큰 틀 (새 곡도 이걸로 시작)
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
  if (!['scale', 'penta', 'chord', 'guide'].includes(S.scaleView)) S.scaleView = DEFAULTS.scaleView;
  if (!['degree', 'key', 'note'].includes(S.labelMode)) S.labelMode = DEFAULTS.labelMode;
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
  ['chords', 'bass', 'click', 'countIn', 'targetSound', 'showNext', 'showLinks', 'showPrev', 'showNow', 'autoAdvance', 'panelOpen', 'drums', 'drumComp', 'drumHuman', 'pearlAll', 'bandReact']
    .forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
  S.drumVolume = clampNum(S.drumVolume, 0, 1, DEFAULTS.drumVolume);
  ['chordVol', 'bassVol', 'clickVol', 'targetVol'].forEach((k) => { S[k] = clampNum(S[k], 0, 1, DEFAULTS[k]); });
  if (typeof S.lickId !== 'string' || !LK.get(S.lickId)) S.lickId = null;
  ['lickSound', 'lickOpen', 'lickRamp', 'lickAlt'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  if (![0, 1, 2, 4].includes(S.lickRotate)) S.lickRotate = 0;
  S.learnPos = clampNum(S.learnPos, 0, 9999, 0, true);
  if (![0, 4, 8].includes(S.learnAuto)) S.learnAuto = 0;
  if (!['chords', 'solo'].includes(S.composeTab)) S.composeTab = DEFAULTS.composeTab;
  if (typeof S.soloSound !== 'boolean') S.soloSound = DEFAULTS.soloSound;
  if (typeof S.viewMore !== 'boolean') S.viewMore = DEFAULTS.viewMore;
  S.soloSet = (window.TT.solo && window.TT.solo.cleanPlan(Object.assign({}, DEFAULTS.soloSet, S.soloSet))) || Object.assign({}, DEFAULTS.soloSet);
  S.soloSet = { degree: S.soloSet.degree, phrase: S.soloSet.phrase, density: S.soloSet.density, flavor: S.soloSet.flavor, register: S.soloSet.register, cliche: S.soloSet.cliche };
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
  let soloAt = null;    // 솔로 만들기: 고치는 잇기 = 이 칸이 든 잇기 (칸을 고르거나 ◀ ▶로 옮긴다. 재생 중에는 따라가지 않는다)
  let soloShown = '';   // 솔로 패널을 그린 상태 (같으면 다시 그리지 않는다: 재생 중 칸마다 다시 그리지 않게)
  const soloSaved = new Map(); // 솔로를 이번에 내 라인으로 저장한 것: 곡의 표(sid) → 라인 id (같은 곡을 또 저장하면 그 라인을 고친다. 이름이 같은 다른 곡은 새로)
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
    return Object.assign(song.view(i), { k, cycle: Math.floor(k / n) }, isLine() ? {} : { target: null });
  }

  // ---------- 알림 ----------
  let noticeTimer = 0;
  function notice(msg, ms = 7000) {
    $('notice').textContent = msg || '';
    clearTimeout(noticeTimer);
    if (msg && ms) noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, ms);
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
  const boxTarget = (t, box) => t.kind === 'chord' && (t.guide || (!!box && S.boxTones === 'chord'));
  function scaleDots(chord, key, { guideAsTarget, box = null }) {
    const sc = TH.keyChordScale(chord, key);
    const dots = [];
    const penta = S.scaleView === 'penta' ? new Set(LN.pentaTones(chord, key).map((t) => t.pc)) : null;
    sc.tones.forEach((t) => {
      if (penta && !penta.has(t.pc)) return;
      const guide = t.kind === 'chord' && t.guide;
      if (S.scaleView === 'chord' && t.kind !== 'chord') return;
      if (S.scaleView === 'guide' && !guide) return;
      const tgt = boxTarget(t, box);
      const inBox = tgt && guideAsTarget && box ? new Set(boxCellsOf(box, t).map(cellKey)) : null;
      PLACES[t.pc].forEach((p) => {
        const kind = tgt ? (guideAsTarget && (!inBox || inBox.has(cellKey(p))) ? 'target' : 'chord') : t.kind;
        dots.push({ string: p.string, fret: p.fret, kind, label: toneLabel(t), guide });
      });
    });
    return dots;
  }
  // 다음 코드의 3·7도 고리. 아래에 점이 없는 자리에는 그 음의 도수(또는 이름)를 적는다. 상자가 있으면 상자 안 자리에만
  function ringsOf(chord, taken, key, box = null) {
    const out = [];
    const ring = (t, p) => out.push({ string: p.string, fret: p.fret, label: taken.has(cellKey(p)) ? null : toneLabel(t) });
    if (box) {
      TH.keyChordScale(chord, key).tones.filter((t) => boxTarget(t, box)).forEach((t) => boxCellsOf(box, t).forEach((p) => ring(t, p)));
      return out;
    }
    LN.guideTones(chord).forEach((t) => PLACES[t.pc].forEach((p) => ring(t, p)));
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
    const bx = boxNow();
    const dots = scaleDots(s.chord, s.key, { guideAsTarget: !pearlTone, box: bx });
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
    } else if (S.showNext) {
      item.rings = ringsOf(n.chord, new Set(dots.map(cellKey)), n.key, bx);
    }
    if (isLine() && !playing && S.showPrev) { // 고치는 중: 앞 목표음 자리와 거기서 오는 화살표 (끄면 다음 코드로 가는 길만)
      const p = song.prevTarget(s.i);
      if (p && p.i !== s.i) {
        item.from = p.place;
        if (S.showLinks && item.pearl) item.links.push({ a: p.place, b: item.pearl, r0: 17, r2: 19, kind: 'in' });
      }
    }
    if (isLine() && atEnd() && pendingNotes.length && !playing) item = pendingItem(item); // 끝 자리에서 먼저 찍은 음
    const lk = melodyNow();
    if (lk) item.lick = lickOverlay(lk, k); // 라인(학습) · 솔로(작곡): 재생 중 지금 음·다음 음, 멈춰 있으면 이 칸의 음들
    board.render(item);
    board.setSoon(false);
    $('board').classList.toggle('editable', isLine());
    $('board').setAttribute('aria-label', boardLabel(s, n, pearlTone) + (item.twins && item.twins.length ? `. 같은 음 ${item.twins.length}자리 더` : '') + (bx ? `. 모양 상자 ${boxSummary(bx)}` : ''));
    if (item.pearl) keepInView(item.pearl.fret);
    else if (bx) keepInView(boxFocusFret(bx));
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

  // ---------- 라인 (licks.js): 진행 위에 박자까지 적어 둔 라인을 프리에서 따라 친다 ----------
  //  곡이 그 라인의 진행(옮긴 것 포함)일 때만 켜진다. 다른 진행을 고르거나 고치면 저절로 꺼진다.
  //  지판: 같은 음높이의 자리를 다(상자가 켜져 있으면 상자 안). 재생 중에는 지금 음(진주)·다음 음 둘(점선),
  //  멈춰 있으면 보던 칸에서 시작하는 음들에 차례 번호. 진행 줄 칸 아래에는 16분 박자 띠
  let lickCache = { sig: '', res: null };
  let lickShown = -1; // 재생 중 지금 울리는 라인 음 번호 (-1: 쉼표·멈춤)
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
  // ---------- 솔로 만들기의 음 (solo.js): 작곡의 [솔로 만들기] 탭에서만 보이고 들린다 ----------
  const SO = window.TT.solo || null;
  const soloOn = () => isLine() && S.composeTab === 'solo' && !!SO;
  let soloCache = { sig: '', res: null };
  // 곡 → solo.js의 칸 목록 (곡 처음부터 16분 시각 · 목표음 음높이 · 고른 잇기)
  function soloSlots() {
    const out = [];
    let start = 0;
    for (let i = 0; i < song.length; i++) {
      const v = song.view(i);
      out.push({ chord: v.chord, key: v.key, start, len: v.beats * 4, target: v.target ? v.target.midi : null, pick: song.soloOf(i) || SO.RUN_DEFAULT }); // 고르지 않은 잇기는 기본 달리기 (12-07)
      start += v.beats * 4;
    }
    return out;
  }
  // 지금 곡의 솔로: 라인과 같은 { def, notes } (+ gaps: 잇기마다 고른 것의 모양). 목표음이 없으면 null
  function soloFit() {
    if (!SO || !song || isEmpty() || !song.filled) return null;
    const sig = `${song.key.pc}:${song.key.mode}|${JSON.stringify(song.bars)}`;
    if (soloCache.sig !== sig) {
      const b = SO.build(soloSlots());
      soloPlaces(b.notes);
      soloCache = { sig, res: { def: { id: '__solo', solo: true, name: '솔로', bpm: S.bpm }, notes: b.notes, gaps: b.gaps, total: b.total, oct: 0 } };
      lickQueue = []; // 음 목록이 바뀌었다 (재생 중이면 다음 박부터 새 음)
      lickShown = -1;
      lickNext = 0;
    }
    return soloCache.res;
  }
  // 솔로 음마다 지판 자리 하나: 목표음은 찍은 자리, 나머지는 앞 음에서 가깝고 다음 목표음 쪽인 자리 (손이 옮겨 가는 길)
  function soloPlaces(notes) {
    const tg = [];
    let t0 = 0;
    for (let i = 0; i < song.length; i++) {
      const v = song.view(i);
      if (v.target) tg.push({ t: t0, midi: v.target.midi, place: { string: v.target.string, fret: v.target.fret } });
      t0 += v.beats * 4;
    }
    if (!tg.length) return;
    const dist = (p, q) => Math.abs(p.fret - q.fret) + 0.5 * Math.abs(p.string - q.string);
    let prev = tg[tg.length - 1].place;
    notes.forEach((n) => {
      const t = n.bar * 16 + n.at;
      const hit = tg.find((x) => x.midi === n.midi && (x.t === t || (t < x.t && x.t < t + n.len))); // 목표음 (앞당겨 친 것도)
      if (hit) { n.place = hit.place; prev = hit.place; return; }
      const goal = (tg.find((x) => x.t > t) || tg[0]).place;
      let best = null;
      let bc = Infinity;
      FB.placesOf(n.midi).forEach((p) => { const c = dist(p, prev) + 0.35 * dist(p, goal) + (p.fret === 0 ? 0.3 : 0); if (c < bc) { bc = c; best = p; } });
      if (best) { n.place = { string: best.string, fret: best.fret }; prev = n.place; }
    });
  }
  // 지판 · 진행 줄 띠 · 소리로 낼 음: 학습은 라인, 작곡의 솔로 탭은 솔로
  const melodyNow = () => (isLearn() ? lickFit() : soloOn() ? soloFit() : null);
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
  function lickLabel(n) {
    const v = song.view(slotOf16(n.bar * 16 + n.at));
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
  function lickOverlay(lk, k) {
    const bx = boxNow();
    const at = (n, extra) => (n.place ? [n.place] : lickPlaces(n.midi, bx)).map((p) => Object.assign({ string: p.string, fret: p.fret, label: lickLabel(n) }, extra));
    const notes = lk.notes;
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
    notes.filter((n) => n.bar * 16 + n.at >= s0 && n.bar * 16 + n.at < s1).forEach((n, q) => steps.push(...at(n, { n: q + 1 })));
    if (lkEdit && notes.length) return { steps, now: at(notes[notes.length - 1], {}) }; // 적는 중: 마지막에 붙인 음(지금 손 자리)도
    return { steps };
  }
  // 진행 줄 칸 아래 박자 띠: 칸의 16분 칸 위에 음 블록 (이 칸에서 시작하는 음엔 그 코드의 도수, 앞 칸에서 넘어온 음은 꼬리만)
  function lickStrip(lk, s) {
    const s0 = slotStart16(s.i);
    const len = s.beats * 4;
    const blocks = lk.notes.filter((n) => { const a = n.bar * 16 + n.at; return a < s0 + len && a + n.len > s0; }).map((n) => {
      const a0 = n.bar * 16 + n.at;
      const a = Math.max(a0, s0);
      const b = Math.min(a0 + n.len, s0 + len);
      const t = a0 >= s0 ? LN.toneOf(s.chord, mod(n.midi, 12), s.key) : null;
      return `<i class="lk-n${a0 >= s0 ? '' : ' tail'}" data-ln="${n.i}" style="left:${((a - s0) / len) * 100}%;width:${((b - a) / len) * 100}%">${t ? esc(t.degree) : ''}</i>`;
    }).join('');
    return `<span class="lk-strip" style="--cells:${len}" aria-hidden="true">${blocks}</span>`;
  }
  function markLickStrip() {
    $('timeline').querySelectorAll('.lk-n.on').forEach((el) => el.classList.remove('on'));
    if (lickShown >= 0) $('timeline').querySelectorAll(`.lk-n[data-ln="${lickShown}"]`).forEach((el) => el.classList.add('on'));
  }
  // 재생: 이 박에서 시작하는 라인 음을 예약 (스윙 패턴이면 8분 뒷박을 드럼과 같이 늦춘다)
  function scheduleLick(lk, s, info, t, spb, cyc = 0) {
    const swing = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const beat = info.beatInBar;
    // 한 바퀴씩 혼자: 홀수 바퀴는 소리 없이. 솔로는 [솔로 소리]만 본다 (학습에서 라인 소리 음량을 0으로 해 두었어도 들리게, 이 잇기 듣기와 같이)
    const loud = lk.def.solo ? S.soloSound : S.lickSound && S.lickVol > 0 && !(S.lickAlt && lickSolo(cyc));
    const vol = lk.def.solo ? S.lickVol || 0.8 : S.lickVol;
    lk.notes.forEach((n) => {
      if (n.bar !== s.bar || Math.floor(n.at / 4) !== beat) return;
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
  const JZ_IIVI_MIN = new Set(['ii-v-i-minor', 'bossa-minor', 'minor-turn', 'ii-v-minor-chain']);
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
    markTimeline();
    markSoloPhrases();
  }
  function cellHTML(s) {
    let sub;
    const t = isLine() ? targetTone(s) : null;
    if (isLine()) {
      // 목표음: 그 칸 코드의 도수 (설정에 따라 음이름도)
      if (t) {
        const nt = S.cellTarget !== 'degree' ? noteHTML(t.spell, s.target.midi) : '';
        const dg = S.cellTarget !== 'note' ? `<span class="d${t.guide ? ' guide' : ''}">${esc(t.degree)}</span>` : '';
        sub = `<span class="tl-t tl-t-${S.cellTarget}">${nt}${dg}</span>`;
      } else sub = '<span class="tl-empty">＋</span>';
      const so = soloOn() ? soloFit() : null;
      if (so) sub += lickStrip(so, s); // 솔로 만들기: 이 칸의 솔로 박자 띠
    } else {
      const lk = lickNow();
      sub = lk ? lickStrip(lk, s) // 라인: 이 칸의 박자 띠
        : `<span class="tl-g">${LN.guideTones(s.chord).map((g) => esc(TH.pretty(g.name))).join(' · ')}</span>`;
    }
    const label = `${s.bar + 1}마디 ${s.chord.symbol}${isLine() ? (t ? `, 목표음 ${t.name}` : ', 목표음 없음') : ''}`;
    const un = isLine() ? unresMap.get(s.i) : null;
    return `<button type="button" class="tl-cell b${s.beats}${s.changed ? ' changed' : ''}${s.target ? ' has-t' : ''}${un ? ' unres' : ''}" data-i="${s.i}" style="--beats:${s.beats}" aria-label="${esc(label + (un ? `, ${un}` : ''))}">`
      + `<span class="tl-sym">${chordHTML(s.chord)}</span>${sub}${un ? `<span class="tl-unres" title="${esc(un)}">↛</span>` : ''}</button>`;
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
    keepCellInView(isLine() ? sel : now);
  }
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
    if (!cell) return;
    const i = Number(cell.dataset.i);
    if (isLine() && e.shiftKey && i < song.length) { // Shift: 마디 범위 고르기 (시작 마디는 고른 칸의 마디)
      const anchor = range ? range.a : song.posOf(Math.min(sel, song.length - 1)).bar;
      setRange({ a: anchor, b: song.posOf(i).bar });
      return;
    }
    if (playing) { if (i < cycleLen()) seek(i); return; } // 재생 중에는 그 칸으로 건너뛰기
    if (isLine()) { if (range) setRange(null, { quiet: true }); select(i); } else renderStep(i);
    if (i < cycleLen()) previewChord(slotAt(i));
  });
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
    document.querySelectorAll('input[name="mode"]').forEach((r) => { r.checked = r.value === S.mode; });
    renderProgBits();
    renderTimeline();
    renderLineTools();
    renderViewTools();
    renderLegend();
    renderHowto();
    renderRepeat();
    renderPanel();
    renderStep(isLine() && !playing ? sel : viewK);
  }
  function renderLegend() {
    const items = [];
    if (isLine()) items.push(['pearl', S.pearlAll ? '고른 목표음 (같은 음 전부)' : '고른 목표음'], ['next', '다음 목표음'], ['from', '앞 목표음']);
    const mel = melodyNow();
    if (mel) { const w = mel.def.solo ? '솔로' : '라인'; items.push(['lick', `${w} 음 (재생 중 지금 음 · 멈추면 이 칸의 음과 차례)`], ['lick-next', `${w} 다음 음`]); }
    items.push(['target', `${allTonesOn() ? '타겟 1·3·5·7' : '타겟 3·7도'}${isLine() ? ' (빈 칸)' : ''}`]);
    if (S.scaleView !== 'guide') items.push(['chord', '코드톤']);
    if (S.scaleView === 'scale' || S.scaleView === 'penta') items.push(['tension', '텐션'], ['scale', '지나가는 음']);
    if (S.showNext) items.push(['ring', '다음 코드 타겟']);
    const bx = boxNow();
    if (bx) items.push(['box', `모양 상자: ${esc(boxSummary(bx))}`]);
    $('legend').innerHTML = items.map(([c, t]) => `<li class="lg-${c}">${t}</li>`).join('');
  }
  function renderViewTools() {
    $('viewSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === S.scaleView)));
    $('labelSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.label === S.labelMode)));
    $('pearlSeg').hidden = !isLine(); // 고른 목표음은 작곡에만 있다
    $('pearlSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pearl === 'all') === S.pearlAll)));
    renderBoxTools();
    document.querySelector('.stage').classList.toggle('no-now', !S.showNow);
    // [보기 ▾] 접힌 줄에 지금 고른 것 (점 글자 · 상자 · 진주)
    const lab = { degree: '코드 도수', key: '키 도수', note: '음이름' }[S.labelMode] || '';
    const box = S.boxShape === 'off' ? '상자 끔' : `상자 ${{ 1: '1번', 2: '2번', 12: '1+2', 21: '2+1' }[S.boxShape] || S.boxShape}`;
    $('viewMoreSum').textContent = [lab, box, isLine() && S.pearlAll ? '같은 음 전부' : ''].filter(Boolean).join(' · ');
    if ($('viewMore').open !== !!S.viewMore) $('viewMore').open = !!S.viewMore;
  }
  $('viewMore').addEventListener('toggle', () => { if (S.viewMore !== $('viewMore').open) { S.viewMore = $('viewMore').open; save(); } });
  $('viewMore').querySelector('summary').addEventListener('click', (e) => { if (e.detail) { const sm = e.currentTarget; setTimeout(() => sm.blur(), 0); } }); // 마우스로 펼쳤으면 Space는 그대로 시작·정지
  function renderHowto() {
    $('howto').textContent = isLine()
      ? '칸을 고르고 지판을 누르면 그 칸의 목표음, 근음·종류 단추를 누르면 그 칸의 코드가 돼요. 끝의 ＋ 자리에서 근음을 누르면 코드가 붙어요. 진행 줄을 Shift+클릭하면 마디 범위를 골라 복사·끼워넣기·덮어쓰기·지우기·조옮김, 그 구간만 반복해요. ← → 칸 옮기기 · Shift+← → 범위 · Delete 목표음 비우기 · Ctrl+C/V 복사·끼워넣기(Ctrl+Shift+V 덮어쓰기) · Ctrl+Z 되돌리기 · Esc 범위 풀기 · Space 시작/정지'
      : '금색 점이 지금 코드의 타겟(3·7도), 점선 고리가 다음 코드의 타겟이에요. 코드가 바뀌기 전에 가까운 고리로 옮겨 가 보세요. 금색 점에 고리가 겹친 자리는 다음 코드에서도 타겟인 공통음이에요. 멈췄을 때 ← → 로 코드를 넘겨 볼 수 있고, 재생 중에 진행 줄을 누르면 거기로 건너뛰어요. Space 시작/정지';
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
  $('viewSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView('scaleView', b.dataset.view); });
  // 모양 상자 켜고 끄기와 1도 줄 (지판 바로 아래). 계열·옥타브는 설정에서. 키보드: B 모양 바꾸기, 3~6 1도 줄
  function renderBoxTools() {
    $('boxSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.box === S.boxShape)));
    const on = S.boxShape !== 'off';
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
    if (isLine()) ltStatus(msg); else notice(msg, 4000);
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
  function transposeTo(pc, say = null) {
    let semis = mod(pc - song.key.pc, 12);
    if (semis > 6) semis -= 12;
    if (!song.transpose(semis)) return false;
    afterSongEdit();
    const sh = song.lastShift != null ? song.lastShift : semis;
    const msg = say ? say(song.key) : `곡을 ${keyLabel(song.key)}로 옮겼어요 (코드·목표음 ${sh > 0 ? '+' : ''}${sh}반음).`;
    if (isLine()) ltStatus(msg); else notice(msg, 3500);
    return true;
  }
  $('key').addEventListener('change', () => transposeTo(Number($('key').value)));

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
    soloAt = sel; // 솔로 만들기: 고친 잇기 = 이 칸이 든 잇기
    if (sel < song.length) { pendingNotes = []; pendingJoin = []; }
    else if (song.length && soloOn()) { setComposeTab('chords'); ltStatus('끝 자리에서는 코드를 붙여요: [코드 · 목표음] 탭으로 바꿨어요.'); } // 솔로 탭에는 코드 후보가 없다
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
  //  resync: 솔로 만들기의 고치는 잇기를 고른 칸으로 다시 맞춘다 (되돌리기: 되돌린 자리로. 재생 중이면 그대로)
  function afterSongEdit({ advance = false, select: at = null, structural = false, fromTop = false, resync = false } = {}) {
    song.syncPlan(); // 마디를 지우거나 끼웠으면 솔로 계획의 잠금 · 프레이즈마다 바꾼 것을 마디가 간 자리로
    keepSong();
    syncLick(); // 곡이 켜 둔 라인의 진행이 아니게 됐으면 라인을 끈다 (키만 옮긴 건 그대로 따라 옮긴다)
    renderLickPanel();
    // 곡의 고른 칸은 동작이 옮겨 둔 그대로 (select()를 다시 부르면 '방금 채운 칸' 표시가 풀려서 근음을 이어 누를 수 없다)
    if (advance) song.selectIndex(Math.min(soloOn() ? Math.max(0, song.length - 1) : song.length, sel + 1)); // 솔로 탭: 끝 자리(코드 붙이기)로는 안 간다
    else if (at != null) song.selectIndex(Math.min(song.length, at));
    if (fromTop) { pendingNotes = []; pendingJoin = []; }
    if (playing && isLine() && !fromTop && song.length) { sel = Math.min(mod(viewK, song.length), song.length - 1); song.selectIndex(sel); }
    else sel = song.curIndex;
    if (soloOn() && song.length && sel >= song.length) { sel = song.length - 1; song.selectIndex(sel); } // 솔로 탭에는 끝 자리(코드 붙이기)가 없다 (다시 만들기로 곡이 짧아져도)
    if (fromTop || (resync && !playing)) soloAt = null; // 다른 곡 · 되돌리기: 고른 칸이 든 잇기로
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
    if (soloOn()) { renderSolo(); return; }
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

  // ---------- 작곡 패널 탭 · 솔로 만들기 (2026-12-03, solo.js · docs/solo-maker.md) ----------
  //  목표음(사용자가 찍은 것) 사이를 '어떻게' 갈지 예비 동작 · 착지 · 리듬 칩으로 골라 바로 보고 듣는다.
  //  고른 것은 잇기의 첫 칸(목표음 A의 칸)에 붙어 곡과 같이 저장된다 (되돌리기 · 마디 복사 · 내 곡)
  function renderComposeTabs() {
    const solo = soloOn();
    $('ltTabs').hidden = !SO;
    $('ltTabs').querySelectorAll('[data-tab]').forEach((b) => { const on = (b.dataset.tab === 'solo') === solo; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $('ltChordsPane').hidden = solo;
    $('ltSoloPane').hidden = !solo;
  }
  function setComposeTab(t) {
    if (!['chords', 'solo'].includes(t) || t === S.composeTab) return;
    S.composeTab = t;
    save();
    if (t === 'solo' && song.length && sel >= song.length && !playing) { // 솔로 탭에는 끝 자리(코드 붙이기)가 없다: 마지막 칸으로
      sel = song.length - 1;
      song.selectIndex(sel);
      pendingNotes = [];
      pendingJoin = [];
    }
    soloAt = sel;
    soloShown = '';
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
    renderTimeline();
    renderLineTools();
    renderLegend();
    renderStep(playing || !isLine() ? viewK : sel);
    if (t === 'solo' && song.length && !song.filled) ltStatus('목표음이 아직 없어요. [솔로 만들기]를 누르면 고른 도수로 목표음을 찍고 솔로까지 짜요 (지판으로 직접 찍어도 돼요).');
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
    const t = S.composeTab === 'solo' ? 'chords' : 'solo';
    setComposeTab(t);
    $('ltTabs').querySelector(`[data-tab="${t}"]`).focus();
  });

  const SO_DEFAULT = { p: 'scale', a: 'step', r: 'e8', x: 0, v: 0 }; // 아직 안 고른 잇기에서 칩을 누를 때 나머지 줄
  const SO_ROWS = [['p', '예비 동작', '예비 동작을'], ['a', '착지', '착지를'], ['r', '리듬', '리듬을']];
  const soloList = (row) => (row === 'p' ? SO.PREPS : row === 'a' ? SO.APPROACHES : SO.RHYTHMS);
  const soloName = (row, id) => (row === 'x' ? '앞당겨 도착' : (soloList(row).find((x) => x.id === id) || {}).name || id);
  const soloLen = (span) => (span % 16 === 0 ? `${span / 16}마디` : `${span / 4}박`);
  // 칸 i가 든 잇기 번호 (A 칸 ≤ i < B 칸. 첫 목표음 앞 칸들은 곡 끝을 넘어오는 마지막 잇기)
  function soloGapAt(so, i) {
    let gi = so.gaps.length - 1;
    so.gaps.forEach((g, n) => { if (g.i <= i) gi = n; });
    return gi;
  }
  // 지금 고치는 잇기 { so, g, gi } (목표음이 없으면 null)
  function soloGap() {
    const so = soloFit();
    if (!so || !so.gaps.length) return null;
    const at = Math.max(0, Math.min(song.length - 1, soloAt == null ? sel : soloAt));
    const gi = soloGapAt(so, at);
    return { so, g: so.gaps[gi], gi };
  }
  // 음 하나: 음이름 + 그 순간 코드의 도수 (t: 잇기 처음부터 16분)
  function soloTone(g, midi, t) {
    const c = g.ctx(t);
    return LN.toneOf(c.chord, mod(midi, 12), c.key);
  }
  function soloNotesHTML(g) {
    const ev = g.res ? g.res.option.events : [{ midi: g.a, len: g.span }];
    const one = (midi, t, cls = '') => { const x = soloTone(g, midi, t); return `<span class="so-nt k-${x.kind}${cls}" title="${esc(x.intervalName || x.degree)}">${esc(x.name)}<small>${esc(x.degree)}</small></span>`; };
    const parts = [];
    let t = 0;
    const xs = new Set(g.res && g.res.option.chrom ? g.res.option.chrom.map((k) => k + 1) : []);
    ev.forEach((e, ei) => {
      if (e.midi == null) parts.push('<span class="so-rest">쉼</span>');
      else parts.push((e.antic ? '<span class="so-arrow">→</span>' : '') + (e.tri && e.tri.k === 0 ? '<span class="so-3" title="셋잇단">³</span>' : '') + one(e.midi, t, (e.antic ? ' so-b' : '') + (xs.has(ei) ? ' so-x' : '')));
      t = SO.snap3(t + e.len);
    });
    if (!(g.res && g.res.option.antic)) parts.push(`<span class="so-arrow">→</span>${one(g.b, g.span, ' so-b')}`);
    return parts.join(' ');
  }
  // 고른 예비 동작이 이 잇기 첫 코드에서 무슨 음인가 (말 → 실제 음: 이름을 익혀 다른 곡에서 꺼내 쓰게)
  function soloPrepInfo(g) {
    const c = g.res && g.res.combo;
    if (!c) return '';
    const x = g.ctx(0);
    const r = x.chord.rootPc;
    const nm = (pc) => esc(LN.toneOf(x.chord, mod(pc, 12), x.key).name);
    const list = (pcs) => pcs.slice().sort((p, q) => mod(p - r, 12) - mod(q - r, 12)).map(nm).join(' ');
    const ch = `<span class="so-ch">${chordHTML(x.chord)}</span>`;
    const more = g.ctx(g.span - 1).start !== x.start ? ' <small>(코드가 바뀌면 그 코드의 것으로)</small>' : '';
    let body = '';
    if (c.p === 'arp') body = `${ch} 코드톤: ${list(x.chordPcs)}${more}`;
    else if (c.p === 'scale') body = `${ch} 스케일: ${list(x.scalePcs)}${more}`;
    else if (c.p === 'pent') body = `${ch} 펜타토닉: ${list(x.pentPcs)}${more}`;
    else if (c.p === 'blues') body = `${ch} 블루스 음계: ${list(x.bluesPcs)}${more}`;
    else if (c.p === 'bebop') {
      const pass = x.bebopPcs.filter((p) => !x.scalePcs.includes(p));
      body = pass.length ? `${ch} 비밥: 스케일 + 경과음 ${pass.map(nm).join(' ')}${more}` : `${ch}에는 경과음 자리가 없어서 스케일로 지나가요`;
    } else if (c.p === 'cell' || c.p === 'up39') {
      const sh = SO.shapeOf(x, c.p);
      if (sh) body = `${ch} ${c.p === 'cell' ? '1·2·3·5' : '3·5·7·9'}: ${sh.map((d) => nm(r + d)).join(' ')}`;
    } else if (c.p === 'jazz4') {
      const s0 = mod(g.a - r, 12);
      const cs = SO.cellsOf(x.chord, s0);
      const one = cs && cs.list[g.res.option.how];
      if (one) body = `${ch} 위 실제 재즈 솔로의 4음 모양: <b>${esc(SO.cellLabel(cs.fam, s0, one[0]))}</b> (박 머리 4음 ${cs.n.toLocaleString()}개 가운데 ${one[1]}%, 바이마르 DB)`;
    } else if (c.p === 'echo' && g.prev && g.prev.res) {
      const pv = g.prev.res.option;
      const at = (i) => g.prev.ctx(i ? pv.prepT[i - 1] : 0);
      body = `따라 하는 앞 잇기의 말: ${[g.prev.a].concat(pv.prep).map((m, i) => esc(LN.toneOf(at(i).chord, mod(m, 12), at(i).key).name)).join(' ')}`;
    }
    return body ? `<p class="so-info">${body}</p>` : '';
  }
  // 실제 재즈 솔로: 이 잇기 첫 코드 종류 위 박 머리 4음 모양 (12-04, docs/jazz-stats.md)
  const CELL_FAM_NAME = { dom: '도미넌트 7', maj: '메이저 7', min7: '마이너 7' };
  function soloCellStatHTML(g) {
    const c = g.ctx(0);
    const fam = SO.cellFam(c.chord);
    const cs = fam && JZ && JZ.cells ? JZ.cells[fam] : null;
    if (!cs) return '';
    return `<p class="so-stat">실제 재즈 솔로(바이마르 DB)에서 ${CELL_FAM_NAME[fam]} 위 박 머리 4음 모양(${cs.n.toLocaleString()}개)은 이게 많았어요: ${cs.top.slice(0, 4).map(([s0, ds, p]) => `${esc(SO.cellLabel(fam, s0, ds))} ${p}%`).join(' · ')}. [재즈 4음]은 A의 도수로 시작하는 모양을 써요.</p>`;
  }
  // 실제 재즈 솔로: 새 코드 첫 음으로 들어가는 음정 (docs/jazz-stats.md)
  function soloStatHTML() {
    const ap = JZ && JZ.approach;
    if (!ap) return '';
    return `<p class="so-stat">실제 재즈 솔로(바이마르 DB, ${ap.n.toLocaleString()}번)에서 새 코드 첫 음으로 들어갈 때: ${ap.top.slice(0, 5).map(([t, p]) => `${esc(t)} ${p}%`).join(' · ')}. 한 걸음(반음·온음)이 ${ap.step}%예요.</p>`;
  }
  const soloBtn = (act, text, { off = false, title = '', cls = 'btn small' } = {}) =>
    `<button type="button" class="${cls}" data-so="${act}" data-so-key="${act}"${off ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${text}</button>`;
  function soloGapHTML({ so, g, gi }) {
    const n = so.gaps.length;
    const va = song.view(g.i);
    const vb = song.view(g.j);
    const ta = targetTone(va);
    const tb = targetTone(vb);
    const at = (v, t) => `${v.bar + 1}마디 <span class="so-ch">${chordHTML(v.chord)}</span>의 <b>${esc(t.name)}</b><small>(${esc(t.degree)})</small>`;
    const res = g.res;
    const combo = res ? res.combo : null;
    const fixed = !!(res && res.option.fixed); // 클리셰 라인을 놓은 잇기
    const fz = SO.feasible(g, g.ctx, fixed ? SO_DEFAULT : combo || SO_DEFAULT);
    const head = '<div class="so-head">'
      + soloBtn('gprev', '◀', { off: n < 2, title: '앞 잇기' })
      + `<p class="so-where"><b>잇기 ${gi + 1}/${n}</b> · ${soloLen(g.span)}${g.wrap && n > 1 ? ' · 곡 끝에서 처음으로' : ''}<br>${at(va, ta)} → ${at(vb, tb)}</p>`
      + soloBtn('gnext', '▶', { off: n < 2, title: '다음 잇기' })
      + '</div>';
    const now = res
      ? `<p class="so-now">${esc(SO.describe(combo, res.option))}${fixed ? ' <span class="so-hint">(칩을 누르면 이 잇기만 조합으로 바꿔요)</span>' : res.exact ? '' : ' <span class="so-warn">(고른 조합이 이 잇기와 안 맞아서 가장 가까운 조합으로 쳐요)</span>'}</p>`
      : `<p class="so-now so-none">아직 안 골랐어요: ${esc(ta.name)}을(를) 다음 목표음까지 길게 끌어요. 아래 칩을 눌러 이어 보세요.</p>`;
    const why = SO.echoWhy(g);
    const whyJ = SO.jazzWhy(g);
    const chip = (row, id, name, desc, on, ok, key = `${row}:${id}`) => `<button type="button" class="so-chip${ok ? '' : ' dim'}" data-so-row="${row}" data-so-val="${id}" data-so-key="${key}" aria-pressed="${on}" title="${esc(desc)}${ok ? '' : row === 'p' && id === 'echo' && why ? ` — ${esc(why)}` : row === 'p' && id === 'jazz4' && whyJ ? ` — ${esc(whyJ)}` : ' — 지금 고른 다른 줄과는 안 맞아요 (누르면 맞게 바꿔요)'}">${esc(name)}</button>`;
    const rows = SO_ROWS.map(([row, title]) => `<div class="so-row" role="group" aria-label="${title}"><span class="so-rh">${title}</span><div class="so-chips">`
      + soloList(row).map((x) => chip(row, x.id, x.name, x.desc || x.name, !!combo && combo[row] === x.id, fz[row][x.id])).join('')
      + (row === 'r' ? chip('x', combo && combo.x ? '0' : '1', '앞당겨 도착', '다음 목표음을 8분음표 하나 먼저 치고 붙임줄로 넘겨요 (마지막이 8분음표인 리듬에서)', !!(combo && combo.x), fz.x, 'x') : '')
      + '</div></div>' + (row === 'a' ? soloStatHTML() : row === 'p' ? soloCellStatHTML(g) : '')).join('');
    const shape = res && res.count > 1
      ? `<div class="so-shape"><span>모양 ${res.combo.v + 1}/${res.count}</span>${soloBtn('vprev', '◀', { title: '앞 모양' })}${soloBtn('vnext', '다른 모양 ▸', { title: '같은 조합의 다른 모양 (방향 · 꺾는 자리 · 착지 쪽). 덜 뛰는 모양부터 나와요' })}</div>`
      : '';
    const acts = '<div class="so-acts">'
      + soloBtn('hear', '▶ 이 잇기 듣기', { off: playing, title: '코드와 같이 지금 템포로 한 번 (재생 중에는 곡에서 들려요)' })
      + soloBtn('loop', '이 잇기만 반복', { title: 'A가 든 마디부터 B가 든 마디까지 구간 반복으로' })
      + soloBtn('reroll', '이 잇기 섞기', { title: '이 잇기만 맞는 조합을 아무렇게나 다시 골라요 (지금 것과 다르게). 누를 때마다 바뀌어요' })
      + soloBtn('clear', '이 잇기 비우기', { off: !res && !song.soloOf(g.i), title: '고른 것을 지우고 A를 B까지 끌어요' })
      + '</div>';
    const all = '<div class="so-acts so-acts-all"><span class="so-rh">곡 전체로</span>'
      + soloBtn('all', '이 조합으로 모두', { off: !res || fixed || n < 2, title: '지금 잇기의 예비 동작 · 착지 · 리듬을 모든 잇기에 (안 맞는 잇기는 가장 가까운 조합으로)' })
      + soloBtn('seq', '이 말을 뒤로 옮기기', { off: !res || fixed || gi >= n - 1 || !(res.option.prep && res.option.prep.length), title: '뒤 잇기를 모두 [앞 잇기 따라]로: 지금 잇기의 말이 코드마다 옮겨 가요 (착지 · 리듬 · 앞당김은 지금 것). 예비 동작이 있는 잇기에서' })
      + '</div>';
    return head + now + soloPrepInfo(g) + rows + shape + `<p class="so-notes">${soloNotesHTML(g)}</p>` + acts + all;
  }
  // ---------- 솔로 전체: 큰 틀 (12-04) — 길이 · 목표음 · 프레이즈 · 밀도 · 색 → [솔로 만들기] → 형식 · 프레이즈 → 세부 ----------
  let soloLenPick = null; // 고른 길이(마디). 없으면 지금 곡 길이
  let soloLenSid = 0; // 그 길이를 고른 곡 (다른 곡 · 새 곡으로 가면 버린다)
  const rngOf = (seed) => { let x = seed % 2147483647 || 1; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
  const newSeed = () => 1 + Math.floor(Math.random() * 2147483645);
  // 진행 한 바퀴: 솔로 전체가 늘린 곡이면 늘리기 전 길이 (지금 곡이 그 배수일 때만)
  const soloBase = () => { const p = song.soloPlan; const n = song.barsTotal; return p && p.base && n % p.base === 0 ? p.base : n; };
  function soloLens() {
    const b = soloBase();
    const out = [1, 2, 4, 8].map((k) => b * k).filter((n) => n <= 64);
    if (!out.includes(song.barsTotal)) out.push(song.barsTotal);
    return [...new Set(out)].sort((p, q) => p - q);
  }
  const soloLenNow = () => (soloLenPick && soloLenSid === songSid() && soloLens().includes(soloLenPick) ? soloLenPick : song.barsTotal);
  // 지금 곡의 계획 (아직 안 만들었으면 고른 설정으로: 프레이즈 나누기를 보여 줄 때)
  const soloPlanOf = () => { song.syncPlan(); return song.soloPlan || SO.cleanPlan(Object.assign({ base: soloBase() }, S.soloSet)); };
  function soloPhraseList() { const plan = soloPlanOf(); return { plan, phs: SO.phrasesOf(song.barsTotal, plan.base || song.barsTotal, plan.phrase) }; }
  const phraseAt = (phs, bar) => Math.max(0, phs.findIndex((p) => bar >= p.a && bar <= p.b));
  // 고른 프레이즈 = 고른 칸이 든 프레이즈 (목표음이 없는 프레이즈를 골라도 그 줄이 골라지게. 잇기는 그 칸을 지나가는 잇기)
  const soloSlotNow = () => Math.max(0, Math.min(song.length - 1, soloAt == null ? sel : soloAt));
  const barsLabel = (p) => `${p.a + 1}${p.b > p.a ? `–${p.b + 1}` : ''}마디`;
  const SOLO_SET_DESC = {
    degree: { g: '코드마다 3도 · 7도 가운데 앞 목표음에서 가까운 쪽 (가이드톤 라인)', 3: '코드마다 3도 (sus는 4도)', 7: '코드마다 7도 (6코드는 6도, 3화음은 3도)', keep: '앱은 목표음을 찍지 않아요. 내가 찍은 목표음 사이만 이어요' },
    phrase: { 1: '1마디마다 말 하나', 2: '2마디마다 말 하나 (질문 → 대답)', 4: '4마디마다 긴 말 하나' },
    density: { low: '길게 · 쉬어 가며 (4분음표 · 점4분 · 숨)', mid: '8분음표 중심, 대답 뒤에 숨', high: '8분 · 16분으로 촘촘하게, 덩어리 끝에서만 숨' },
    flavor: { melodic: '스케일 · 이웃음 · 한 걸음 착지 (노래하듯)', bebop: '코드톤 · 비밥 경과음 · 3·5·7·9 · 감싸기', blues: '블루스 음계 · 펜타토닉 · 반음 아래 착지', mix: '이것저것 섞어서' },
    cliche: { off: '클리셰 라인은 넣지 않아요 (모두 잇기 조합으로)', some: '진행이 맞는 프레이즈 몇 군데(3분의 1쯤)에 내장 클리셰 라인을 그대로 넣어요 (라인 맛보기의 라인. 되풀이 프레이즈는 같은 라인)', often: '진행이 맞는 프레이즈 대부분(3분의 2쯤)에 클리셰 라인을 넣어요' },
    register: { arc: '목표음이 프레이즈 모양(질문은 위로, 대답은 아래로)을 따르고, 덩어리를 지날수록 올라가 솔로의 70%쯤(B · A″)에서 가장 높고(6도쯤 위) 끝에서 조금 내려와요 (8마디 이상 · 앱이 목표음을 찍을 때만)', flat: '처음 자리 둘레에서 목표음을 이어요 (프레이즈 모양만 따라요 · 한 포지션에서 연습할 때)' },
  };
  const soloRow = (title, inner) => `<div class="so-row" role="group" aria-label="${title}"><span class="so-rh">${title}</span><div class="so-chips">${inner}</div></div>`;
  function soloWholeHTML() {
    const set = S.soloSet;
    const L = soloLenNow();
    const base = soloBase();
    const chip = (key, val, name, desc, on) => `<button type="button" class="so-chip" data-so-set="${key}" data-so-val="${val}" data-so-key="set:${key}:${val}" aria-pressed="${on}"${desc ? ` title="${esc(desc)}"` : ''}>${esc(name)}</button>`;
    const lens = soloLens().map((n) => chip('len', n, n === base ? `${n}마디 (진행 한 바퀴)` : `${n}마디`, n === base ? '진행을 한 바퀴' : n % base === 0 ? `진행 ${base}마디를 ${n / base}바퀴 (되풀이해서 늘려요)` : '지금 곡 길이', n === L)).join('');
    const opt = (key) => SO.PLAN_OPTS[key].map((v) => chip(key, v, SO.NAMES[key][v], SOLO_SET_DESC[key][v], set[key] === v)).join('');
    const secs = SO.formOf(L, base);
    const n = SO.phrasesOf(L, base, set.phrase).length;
    const made = !!song.soloPlan && song.soloCount > 0;
    return '<section class="so-sec so-whole"><h4>솔로 전체</h4>'
      + soloRow('길이', lens) + soloRow('목표음', opt('degree')) + soloRow('프레이즈', opt('phrase')) + soloRow('밀도', opt('density')) + soloRow('색', opt('flavor')) + soloRow('음역', opt('register')) + soloRow('클리셰', opt('cliche'))
      + `<p class="so-form">${L}마디 · ${secs.map((x) => `<b>${x.letter}</b> ${x.a + 1}–${x.b + 1}`).join(' · ')} · ${SO.NAMES.phrase[set.phrase]} 프레이즈 ${n}개${L > song.barsTotal ? ` <small>(진행을 되풀이해 ${L}마디로)</small>` : L < song.barsTotal ? ` <small>(뒤를 잘라 ${L}마디로)</small>` : ''}</p>`
      + '<div class="so-acts">'
      + soloBtn('make', made ? '다시 만들기 ▸' : '솔로 만들기 ▸', { cls: 'btn small primary', title: '고른 큰 틀로 곡 전체 솔로를 짜요: 덩어리(A A′ B A″) · 프레이즈(질문 · 대답 · 마무리)마다 규칙을 따라. 잠근 프레이즈는 그대로. 되돌리기 한 번이면 앞 상태로' })
      + soloBtn('filldeg', '목표음만 찍기', { off: set.degree === 'keep' || song.filled >= song.length, title: '솔로는 짜지 않고 빈 칸에 고른 도수로 목표음만' })
      + soloBtn('clearall', '솔로 비우기', { off: !song.soloCount, title: '잇기마다 고른 것을 모두 지워요 (목표음은 그대로)' })
      + '</div></section>';
  }
  // 형식 · 프레이즈: 덩어리마다 프레이즈 줄 (고르기 · 다시 · 잠금)
  function soloPhrasesHTML(cur) {
    const { plan, phs } = soloPhraseList();
    const secs = SO.formOf(song.barsTotal, plan.base || song.barsTotal);
    const at = phraseAt(phs, song.view(soloSlotNow()).bar);
    let html = '<section class="so-sec so-phs"><h4>형식 · 프레이즈</h4>';
    secs.forEach((sec, si) => {
      html += `<p class="so-part"><b>${sec.letter}</b> ${sec.a + 1}–${sec.b + 1}마디 · ${SO.NAMES.letter[sec.letter]}</p>`;
      phs.filter((p) => p.sec === si).forEach((ph) => {
        const lock = plan.locks.includes(ph.a);
        const st = SO.phraseSet(plan, phs, ph);
        const empty = !soloPhraseGaps(ph).length; // 이 프레이즈에서 시작하는 잇기가 없다 (목표음이 없다: 앞 잇기가 지나간다)
        const li = soloLickInfo(ph.a);
        const lkText = li && li.start ? ` <small class="so-lk">클리셰 ‘${esc(lickName(li.id))}’${li.b > ph.b ? ` (${li.a + 1}–${li.b + 1}마디)` : ''}</small>` : li ? ' <small class="so-lk">(클리셰 이어서)</small>' : '';
        const what = empty ? `${SO.NAMES.role[ph.role]} <small>(목표음 없음: 앞 목표음에서 끌어요)</small>`
          : `${SO.NAMES.role[ph.role]} · ${SO.NAMES.shape[st.shape]} · ${SO.NAMES.flavor[st.flavor]} · ${SO.NAMES.density[st.density]} → ${SO.NAMES.end[st.end]}${st.copy >= 0 ? ` <small>(${barsLabel(phs[st.copy])} 따라)</small>` : ''}`;
        html += `<div class="so-ph${ph.idx === at ? ' is-sel' : ''}${lock ? ' is-lock' : ''}">`
          + `<button type="button" class="so-ph-main" data-so="phsel" data-ph="${ph.idx}" data-so-key="phsel:${ph.idx}" aria-pressed="${ph.idx === at}"><b>${barsLabel(ph)}</b> ${what}${lkText}</button>`
          + `<button type="button" class="btn small" data-so="phre" data-ph="${ph.idx}" data-so-key="phre:${ph.idx}"${lock || empty ? ' disabled' : ''} title="이 프레이즈만 새로 짜요 (같은 설정으로)">다시</button>`
          + `<button type="button" class="btn small so-lock" data-so="phlock" data-ph="${ph.idx}" data-so-key="phlock:${ph.idx}" aria-pressed="${lock}" title="잠그면 [다시 만들기]에도 그대로 남아요">${lock ? '잠금 ✓' : '잠금'}</button>`
          + '</div>';
      });
    });
    return html + '</section>';
  }
  // 세부: 고른 프레이즈의 모양 · 밀도 · 색 · 끝 (바꾸면 그 프레이즈만 새로) + 그 안의 잇기 칩
  function soloDetailHTML(cur) {
    const { plan, phs } = soloPhraseList();
    const ph = phs[phraseAt(phs, song.view(soloSlotNow()).bar)];
    const st = SO.phraseSet(plan, phs, ph);
    const lock = plan.locks.includes(ph.a);
    const chip = (key, val, name, on) => `<button type="button" class="so-chip" data-so-ph="${key}" data-so-val="${val}" data-so-key="ph:${key}:${val}" aria-pressed="${on}">${esc(name)}</button>`;
    const opt = (key, list) => list.map((v) => chip(key, v, SO.NAMES[key][v], st[key] === v)).join('');
    return `<section class="so-sec so-detail"><h4>세부 · ${ph.letter} ${barsLabel(ph)} 프레이즈 (${SO.NAMES.role[ph.role]})${lock ? ' · 잠금' : ''}</h4>`
      + soloRow('모양', opt('shape', SO.SHAPES)) + soloRow('밀도', opt('density', SO.PLAN_OPTS.density)) + soloRow('색', opt('flavor', SO.PLAN_OPTS.flavor)) + soloRow('끝', opt('end', SO.ENDS))
      + soloLickRowHTML(plan, phs, ph)
      + '<div class="so-acts">'
      + `<button type="button" class="btn small" data-so="phre" data-ph="${ph.idx}" data-so-key="phre2"${lock ? ' disabled' : ''}>이 프레이즈 다시</button>`
      + `<button type="button" class="btn small" data-so="phcopy" data-ph="${ph.idx}" data-so-key="phcopy"${ph.idx ? '' : ' disabled'} title="바로 앞 프레이즈의 말(잇기마다 고른 것)을 이 프레이즈에서 되풀이해요">앞 프레이즈 따라</button>`
      + `<button type="button" class="btn small" data-so="phloop" data-ph="${ph.idx}" data-so-key="phloop">이 프레이즈만 반복</button>`
      + '</div>'
      + `<p class="so-sub">잇기 (코드 하나씩 · 세밀하게)</p>`
      + soloGapHTML(cur) + '</section>';
  }
  // 세부의 클리셰 줄: [없음] + 이 프레이즈 첫 마디에서 진행이 맞는 내장 라인 (라인이 길면 뒤 프레이즈까지 덮는다). 고른 라인의 '들어 볼 소리'
  function soloLickRowHTML(plan, phs, ph) {
    const li = soloLickInfo(ph.a);
    const cur = li && li.start ? li : null;
    const cands = soloLickCands(ph.a);
    if (!cands.length && !li) return '';
    const chip = (id, name, on, title) => `<button type="button" class="so-chip" data-so-lk="${esc(id)}" data-so-key="lk:${esc(id)}" aria-pressed="${on}"${title ? ` title="${esc(title)}"` : ''}>${esc(name)}</button>`;
    const list = cands.map((c) => chip(c.lick.id, c.lick.name + (c.bars > ph.b - ph.a + 1 ? ` · ${c.bars}마디` : ''), !!cur && cur.id === c.lick.id, c.lick.focus || ''));
    if (cur && !cands.some((c) => c.lick.id === cur.id)) list.unshift(chip(cur.id, lickName(cur.id), true, '지금 놓인 라인'));
    const row = chip('', '없음', !li, '이 프레이즈는 잇기 조합으로') + list.join('');
    const lk = cur ? LK.get(cur.id) : null;
    const note = li && !li.start ? `<p class="so-info">앞에서 시작한 클리셰 ‘${esc(lickName(li.id))}’(${li.a + 1}–${li.b + 1}마디)가 이어지는 자리예요. [없음]이나 다른 라인을 고르면 그 라인은 빠져요.</p>` : '';
    return soloRow('클리셰', row) + note + (lk && lk.focus ? `<p class="so-info">들어 볼 소리: ${esc(lk.focus)}</p>` : '');
  }
  function soloSaveHTML() {
    return '<section class="so-sec"><h4>저장 · 연습</h4><div class="so-acts">'
      + soloBtn('tab', '악보 보기', { off: !song.filled, title: '솔로 전체를 TAB 악보로 (금색은 목표음). 이어폰 없이도 눈으로 보고, 마디를 눌러 그 자리를 고쳐요. 인쇄도 돼요' })
      + soloBtn('save', '내 라인으로 저장', { off: !song.filled, title: '진행 · 키와 같이 내 라인에 저장해요. 학습 모드의 내 라인에서 박자 띠 · 연습 흐름 · 바퀴 수로 연습해요' })
      + soloBtn('learn', '학습에서 연습 ▸', { off: !song.filled, title: '내 라인으로 저장하고 학습 모드로 가서 그 라인을 켜요' })
      + soloBtn('share', '링크로 보내기', { off: !song.barsTotal, title: '이 곡(목표음 · 솔로 · 템포 · 드럼까지)을 링크 하나로. 카톡 나와의 채팅 등에 보내 두고 다른 기기에서 열면 그대로 열려요 (저장은 기기마다 따로예요)' })
      + '</div><div class="so-acts">'
      + `<label class="lt-check"><input type="checkbox" data-so="sound" data-so-key="sound"${S.soloSound ? ' checked' : ''}> 솔로 소리</label>`
      + soloBtn('undo', '되돌리기', { off: !song.canUndo })
      + soloBtn('redo', '다시 실행', { off: !song.canRedo })
      + '</div></section>';
  }
  // 진행 줄의 프레이즈 표시 (솔로 탭에서만): 프레이즈마다 위 띠 색을 번갈아, 첫 마디에 'A1' 같은 이름, 고른 프레이즈는 또렷하게
  function markSoloPhrases() {
    const on = false; // 12-07: 프레이즈 · 전체 솔로는 나중에 (새 뼈대는 잇기 하나씩)
    let phs = [];
    let at = -1;
    if (on) {
      ({ phs } = soloPhraseList());
      const cur = soloGap();
      at = cur ? phraseAt(phs, song.view(soloSlotNow()).bar) : -1;
    }
    $('timeline').querySelectorAll('.tl-bar[data-bar]').forEach((el) => {
      const b = Number(el.dataset.bar);
      const k = on ? phs.findIndex((p) => b >= p.a && b <= p.b) : -1;
      el.classList.toggle('ph-on', k >= 0);
      el.classList.toggle('ph-alt', k >= 0 && k % 2 === 1);
      el.classList.toggle('ph-sel', k >= 0 && k === at);
      const name = k >= 0 && phs[k].a === b ? `${phs[k].letter}${phs[k].k + 1}` : '';
      let tag = el.querySelector(':scope > .tl-ph');
      if (name && !tag) { tag = document.createElement('span'); tag.className = 'tl-ph'; tag.setAttribute('aria-hidden', 'true'); el.appendChild(tag); }
      if (tag) { if (name) tag.textContent = name; else tag.remove(); }
    });
  }
  // ---------- 12-07 새 뼈대: 잇기 하나 = 목표음 길이 · 음 재료 · 박자 · 시퀀스 · 다음 목표음 옥타브 ----------
  const RUN_DESC = {
    tl: '목표음을 첫 박에서 이만큼 끌고, 남은 시간을 달려요 (길게 끌수록 쉬는 느낌)',
    mat: { pent: '그 코드의 펜타토닉으로 달려요', scale: '그 코드의 스케일로 달려요 (Dm7은 도리안 · G7은 믹솔리디안처럼 코드마다)', chord: '코드톤만 밟아요 (한 칸이 3도라 같은 음 수로 더 멀리)', tens: '코드톤에 어울리는 텐션(9 · 11 · 13)을 더해요' },
    rh: '달리는 박자',
    sq: '걷기는 한 칸씩, N음 묶음은 도레미 · 레미파 · 미파솔처럼 묶어서 한 칸씩 옮겨요',
  };
  // 다음 목표음이 가장 가까운 자리에서 몇 옥타브 떨어져 있나
  const octOf = (g) => { const near = g.a + (((mod(g.b - g.a, 12) + 6) % 12) - 6); return Math.round((g.b - near) / 12); };
  function soloRunHTML({ so, g, gi }) {
    const n = so.gaps.length;
    const p = g.res && g.res.combo && g.res.combo.k === 'run' ? g.res.combo : SO.RUN_DEFAULT;
    const va = song.view(g.i);
    const vb = song.view(g.j);
    const ta = targetTone(va);
    const tb = targetTone(vb);
    const at = (v, t) => `${v.bar + 1}마디 <span class="so-ch">${chordHTML(v.chord)}</span>의 <b>${esc(t.name)}</b><small>(${esc(t.degree)})</small>`;
    const head = '<div class="so-head">' + soloBtn('gprev', '◀', { off: n < 2, title: '앞 잇기' })
      + `<p class="so-where"><b>잇기 ${gi + 1}/${n}</b> · ${soloLen(g.span)}<br>${at(va, ta)} → ${at(vb, tb)}</p>`
      + soloBtn('gnext', '▶', { off: n < 2, title: '다음 잇기' }) + '</div>';
    const chip = (row, val, name, on, title = '') => `<button type="button" class="so-chip" data-run="${row}" data-so-val="${val}" data-so-key="run:${row}:${val}" aria-pressed="${on}"${title ? ` title="${esc(title)}"` : ''}>${esc(name)}</button>`;
    const row = (title, key, list, desc) => soloRow(title, list.map((v) => chip(key, v, SO.RUN_NAMES[key][v], String(p[key]) === String(v), typeof desc === 'object' ? desc[v] : desc)).join(''));
    const oc = octOf(g);
    const ocChips = [-2, -1, 0, 1, 2].map((o) => {
      const near = g.b - oc * 12;
      const m = near + o * 12;
      const ok = m >= SO.LO && m <= SO.HI;
      return `<button type="button" class="so-chip${ok ? '' : ' dim'}" data-oct="${o}" data-so-key="oct:${o}" aria-pressed="${o === oc}"${ok ? '' : ' disabled'} title="${o === 0 ? '가장 가까운 자리: 갔다가 돌아와요' : `한 옥타브씩 ${o > 0 ? '위' : '아래'}의 ${esc(tb.name)}로`}">${o > 0 ? `+${o}` : o}</button>`;
    }).join('');
    const dirChips = oc === 0 ? [1, -1].map((d) => chip('dir', d, SO.RUN_NAMES.dir[d], p.dir === d)).join('') : '';
    const res = g.res;
    const fixedOld = res && !res.option.run; // 예전 방식(조합 · 클리셰)으로 고른 잇기
    const now = fixedOld ? `<p class="so-now">${esc(SO.describe(res.combo, res.option))} <span class="so-hint">(예전 방식이에요. 아래에서 고르면 새 방식으로 바뀌어요)</span></p>`
      : `<p class="so-now">${esc(SO.describe(p))}${oc ? ` · 다음 목표음 ${oc > 0 ? `+${oc}` : oc} 옥타브` : ` · ${SO.RUN_NAMES.dir[p.dir]}`}</p>`;
    const chrom = res && res.option.chrom && res.option.chrom.length ? '<p class="so-hint">밑줄 음은 재료 밖 음이에요 (짝을 맞추거나 착지하려고 끼운 반음 · 한 칸).</p>' : '';
    return '<section class="so-sec"><h4>잇기 (목표음 → 다음 목표음)</h4>' + head + now
      + row('목표음', 'tl', SO.RUN_TL, RUN_DESC.tl) + row('재료', 'mat', SO.RUN_MAT, RUN_DESC.mat) + row('박자', 'rh', Object.keys(SO.RUN_RH), RUN_DESC.rh) + row('시퀀스', 'sq', SO.RUN_SQ, RUN_DESC.sq)
      + soloRow('다음 목표음', ocChips + (dirChips ? `<span class="so-gap"></span>${dirChips}` : ''))
      + `<p class="so-notes">${soloNotesHTML(g)}</p>` + chrom
      + '<div class="so-acts">' + soloBtn('hear', '▶ 이 잇기 듣기', { off: playing }) + soloBtn('loop', '이 잇기만 반복') + soloBtn('runall', '이 설정을 모든 잇기에', { title: '목표음 길이 · 재료 · 박자 · 시퀀스 · 방향을 모든 잇기에 (옥타브는 그대로)' }) + '</div></section>';
  }
  // 목표음 찍기 (빈 칸에 고른 도수로): 가이드톤 · 3도 · 7도
  function soloTargetsHTML() {
    const empty = song.length - song.filled;
    return '<section class="so-sec"><h4>목표음</h4>'
      + `<p class="so-form">${song.filled ? `목표음 ${song.filled}개${empty ? ` · 빈 칸 ${empty}개` : ''}` : '목표음이 아직 없어요.'} 지판을 누르면 고른 칸의 목표음이 돼요.</p>`
      + '<div class="so-acts">' + ['g', '3', '7'].map((k) => soloBtn(`fill:${k}`, `${{ g: '가이드톤으로', 3: '3도로', 7: '7도로' }[k]} ${empty < song.length ? '빈 칸 ' : ''}채우기`, { off: !empty })).join('') + '</div></section>';
  }
  function renderSolo() {
    const box = $('soBody');
    const cur = soloGap();
    const sig = [soloCache.sig, song.length, song.filled, cur ? cur.gi : -1, song.length ? song.view(soloSlotNow()).bar : -1, S.soloSound, song.canUndo, song.canRedo, playing, (rangeSpan() || []).join('-'), JSON.stringify(S.soloSet), soloLenNow(), song.barsTotal, soloBase(), JSON.stringify(song.soloPlan)].join('|');
    if (sig === soloShown && box.childElementCount) return;
    soloShown = sig;
    const fk = box.contains(document.activeElement) ? document.activeElement.dataset.soKey : null;
    let html;
    if (isEmpty()) html = '<p class="so-intro">빈 곡이에요. [코드 · 목표음] 탭에서 코드를 먼저 넣어요.</p>';
    else {
      html = soloTargetsHTML();
      if (!cur) html += '<p class="so-intro">목표음을 찍으면 목표음과 다음 목표음 사이(잇기)를 달리기로 채워요: 목표음 길이 · 재료(펜타토닉부터) · 박자 · 시퀀스 · 다음 목표음 옥타브를 골라요.</p>';
      else html += soloRunHTML(cur);
    }
    box.innerHTML = html + soloSaveHTML();
    markSoloPhrases();
    renderLegend(); // 목표음이 생기거나 없어지면 범례의 '솔로 음'도
    if (fk) { // 누른 단추가 꺼졌으면(비우기 다음 등) 같은 줄의 켜진 단추로, 없으면 패널 첫 칩으로
      let el = box.querySelector(`[data-so-key="${fk}"]`);
      if (!el || el.disabled) el = (el && el.closest('.so-acts, .so-chips') || box).querySelector('button:not([disabled])') || box.querySelector('button:not([disabled])');
      if (el) el.focus();
    }
  }
  // 칩 하나 고르기: 그 줄은 누른 값으로, 나머지 줄은 그대로 (안 맞으면 누른 값은 두고 가까운 맞는 조합으로)
  function soloNearest(g, c, keep) {
    const ok = (t) => SO.variants(g, g.ctx, t).length > 0;
    const R = SO.RHYTHMS.map((x) => x.id);
    const A = SO.APPROACHES.map((x) => x.id);
    const P = SO.FALLBACK_P; // 움직이는 것부터 (앞 잇기 따라는 저절로 고르지 않는다)
    const rs = keep === 'r' ? [c.r] : R;
    const xs = keep === 'x' ? [c.x] : c.x ? [c.x, 0] : [0];
    const tries = [];
    xs.forEach((x) => rs.forEach((r) => tries.push(Object.assign({}, c, { r, x }))));
    if (keep !== 'a') A.forEach((a) => xs.forEach((x) => rs.forEach((r) => tries.push(Object.assign({}, c, { a, r, x })))));
    if (keep !== 'p') P.forEach((p) => (keep === 'a' ? [c.a] : A).forEach((a) => xs.forEach((x) => rs.forEach((r) => tries.push(Object.assign({}, c, { p, a, r, x }))))));
    return tries.find(ok) || null;
  }
  function soloChoose(g, row, val) {
    const why = row === 'p' && val === 'echo' ? SO.echoWhy(g) : row === 'p' && val === 'jazz4' ? SO.jazzWhy(g) : null;
    if (why) { ltStatus(`${soloName('p', val)}: ${why}.`); return; }
    const base = g.res && !g.res.option.fixed ? Object.assign({}, g.res.combo) : Object.assign({}, SO_DEFAULT); // 클리셰(고정) 잇기에서 누르면 기본 조합에서
    const want = Object.assign({}, base, { [row]: val, v: 0 });
    const next = SO.variants(g, g.ctx, want).length ? want : soloNearest(g, want, row);
    if (!next) { // 어떻게 해도 안 맞으면 저장하지 않고 까닭만
      ltStatus(row === 'x' && g.wrap ? '곡 끝을 넘어 처음으로 가는 잇기에서는 앞당겨 도착을 할 수 없어요.'
        : `‘${soloName(row, row === 'x' ? 1 : val)}’은(는) 이 잇기에 맞는 모양이 없어요 (잇기가 짧거나 두 목표음이 멀어요).`);
      return;
    }
    const changed = SO_ROWS.filter(([r]) => r !== row && next[r] !== want[r]).map(([r, , obj]) => `${obj} ‘${soloName(r, next[r])}’(으)로`);
    if (row !== 'x' && want.x && !next.x) changed.push('앞당겨 도착은 끄고');
    const i = g.i;
    if (songAct(() => song.setSolo(i, next)) && changed.length) ltStatus(`‘${soloName(row, row === 'x' ? 1 : val)}’에 맞게 ${changed.join(', ')} 바꿨어요.`);
    soloHearNow();
  }
  // 지금 잇기를 코드와 같이 한 번 듣기 (멈춰 있을 때. 재생 중이면 곡에서 들린다)
  function soloHearNow() { const cur = soloGap(); if (cur) soloHear(cur.g); }
  function soloHear(g) { if (g) soloHearGaps([g]); }
  // 잇기 여럿(프레이즈)을 차례로 코드와 같이 한 번 (멈춰 있을 때). 마지막 잇기의 B까지
  function soloHearGaps(gs) {
    if (!gs.length || playing || starting) return;
    const spb = 60 / S.bpm;
    const swing = drumPat ? DR.swingOf(drumPat, S.drumSwing / 100) : 0.5;
    const at = (t16) => LK.beatTime(t16, swing) * spb; // 잇기는 박 머리에서 시작한다
    const items = [];
    let base = 0;
    gs.forEach((g, k) => {
      const ev = g.res ? g.res.option.events : [{ midi: g.a, len: g.span }];
      const tiedIn = k > 0 && gs[k - 1].res && gs[k - 1].res.option.antic && !(ev[0] && ev[0].tri); // 앞 잇기가 앞당겨 쳐 둔 B: 이 잇기의 A는 다시 치지 않는다 (셋잇단 첫 음이면 다시)
      const next = gs[k + 1];
      const nextA = next ? (next.res ? (next.res.option.events[0].tri ? 0 : next.res.option.events[0].len) : next.span) : 0;
      let t = base;
      ev.forEach((e, ei) => {
        if (e.midi != null && !(ei === 0 && tiedIn)) {
          // 앞당겨 도착한 B는 붙임줄로 B 자리를 넘어 끌린다 (곡에서처럼): 그 8분 + 다음 잇기의 A 길이(마지막이면 1박 반)
          const dur = e.antic ? at(t + e.len + nextA) - at(t) + (next ? 0 : spb * 1.5) : Math.max(0.06, (at(t + e.len) - at(t)) * 0.92);
          items.push({ lead: e.midi, at: at(t), dur });
        }
        t += e.len;
      });
      for (let t16 = 0; t16 < g.span;) { // 코드: 잇기 안에서 칸이 바뀌는 자리마다
        const c = g.ctx(t16);
        const left = c.len - c.rel;
        const end = Math.min(g.span, t16 + left) + (next ? 0 : 6);
        items.push({ chord: AU.padVoicing(c.chord), bass: AU.bassNotes(c.chord).root, at: at(base + t16), dur: Math.max(0.2, (at(base + end) - at(base + t16)) * 0.95) });
        t16 += left;
      }
      base += g.span;
    });
    const last = gs[gs.length - 1];
    if (!(last.res && last.res.option.antic)) items.push({ lead: last.b, at: at(base), dur: spb * 1.5 });
    const cB = last.ctx(last.span); // B 칸 코드
    items.push({ chord: AU.padVoicing(cB.chord), bass: AU.bassNotes(cB.chord).root, at: at(base), dur: spb * 1.5 });
    backing.previewSeq(items, Object.assign(previewVols(), { leadVol: S.soloSound ? S.lickVol || 0.8 : 0 })).catch(() => {});
  }
  // 프레이즈의 잇기들 (그 마디들에서 시작하는 잇기)
  function soloPhraseGaps(ph) {
    const so = soloFit();
    return so ? so.gaps.filter((x) => { const bar = song.view(x.i).bar; return bar >= ph.a && bar <= ph.b; }) : [];
  }
  function soloHearPhrase(idx) { const { phs } = soloPhraseList(); if (phs[idx]) soloHearGaps(soloPhraseGaps(phs[idx])); }
  // ---------- 클리셰를 솔로 틀 안에 (12-04) ----------
  //  프레이즈 첫 마디 bar에서 시작해 진행이 맞는 내장 라인들: [{ lick, bars, t0, t1, notes(곡 처음부터 16분 자리) }]
  //  라인 첫 음이 첫 박에 있고, 곡 안에 들어가고, 창 안에 내가 찍은 목표음이 없을 때만. 옥타브는 겨냥 높이(aimMidi)에 가깝게 (지판 안)
  function soloLickCands(bar, aimMidi = null) {
    if (!LK || !song.barsTotal) return [];
    const slots = song.toSlots();
    const f = song._flat();
    const out = [];
    LK.all().forEach((lk) => {
      if (!lk.notes.length || lk.notes[0].bar !== 0 || lk.notes[0].at !== 0) return;
      const hit = LK.findIn(lk, slots).find((h) => h.bar === bar);
      if (!hit || bar + hit.bars > song.barsTotal) return;
      if (f.some((x) => x.bar >= bar && x.bar < bar + hit.bars && x.s.target && !x.s.tAuto)) return;
      const fit = LK.fit(lk, slots.slice(hit.slot, hit.slot + lk.shape.length));
      if (!fit) return;
      const ns = fit.notes.filter((n) => n.bar < hit.bars);
      if (!ns.length) return;
      const ms = ns.map((n) => n.midi);
      const mean = ms.reduce((a, m) => a + m, 0) / ms.length;
      let o = 0;
      if (aimMidi != null) [-12, 12].forEach((d) => { if (Math.min(...ms) + d >= SO.LO && Math.max(...ms) + d <= SO.HI && Math.abs(mean + d - aimMidi) < Math.abs(mean + o - aimMidi)) o = d; });
      out.push({ lick: lk, bars: hit.bars, t0: bar * 16, t1: (bar + hit.bars) * 16, notes: ns.map((n) => ({ t: (bar + n.bar) * 16 + n.at, len: n.len, midi: n.midi + o, tri: n.tri || null })) });
    });
    return out;
  }
  // 후보 하나를 곡에 놓는다 (목표음: 앱이 찍은 것 · 잇기: 고정). 놓았으면 true
  function soloLickPut(c) {
    const lay = SO.lickLayout(soloSlots(), c.notes, c.t0, c.t1, c.lick.id);
    if (!lay) return false;
    const i0 = lay.targets[0].i;
    const pt = song.prevTarget(i0);
    let prev = (pt && pt.place) || song.anchor;
    const targets = [];
    for (const x of lay.targets) {
      const place = LN.closestPlace(x.midi, prev);
      if (!place) return false;
      targets.push({ i: x.i, place });
      prev = place;
    }
    song.setTargets(targets, { auto: true });
    song.setSolos(lay.picks);
    return true;
  }
  const lickName = (id) => { const lk = id && LK ? LK.get(id) : null; return lk ? lk.name : ''; };
  //  표시(프레이즈 줄 · 세부 칩)는 계획이 아니라 실제 칸에서 읽는다: [이 조합으로 모두] · 비우기 · 마디 지우기 · 잠금 뒤에도 들리는 그대로
  function soloLickInfo(bar) {
    const so = soloFit();
    if (!so || !so.gaps.length || bar < 0 || bar >= song.barsTotal) return null;
    const i0 = song.barSlots(bar)[0];
    let k = soloGapAt(so, i0);
    const g = so.gaps[k];
    if (!g || !g.pick || !g.pick.f) return null;
    const id = g.pick.id;
    const same = (h, n) => h && h.pick && h.pick.f && h.pick.id === id && h.pick.n === n;
    while (k > 0 && so.gaps[k].pick.n > 0 && same(so.gaps[k - 1], so.gaps[k].pick.n - 1)) k--; // 라인 첫 잇기로
    let e = k;
    while (e + 1 < so.gaps.length && same(so.gaps[e + 1], so.gaps[e].pick.n + 1)) e++;
    const last = so.gaps[e];
    const flen = last.pick.f.reduce((s2, x) => s2 + x[1], 0);
    const a = song.view(so.gaps[k].i).bar;
    const b = Math.min(song.barsTotal - 1, Math.floor((last.start + Math.min(last.span, flen) - 1) / 16));
    return { id, a, b, start: a === bar && so.gaps[k].i === i0 && so.gaps[k].pick.n === 0 };
  }
  // 솔로 첫 자리(목표음 겨냥의 바닥, midi): 계획에 있으면 그것(다시 만들어도 음역이 밀려 올라가지 않게), 처음이면 내가 찍은 첫 목표음 · 없으면 지판 기준 자리를 E3~G4 안으로
  function soloHome() {
    const p = song.soloPlan;
    if (p && p.home != null) return p.home;
    const mine = song._flat().find((x) => x.s.target && !x.s.tAuto);
    const pl = mine ? mine.s.target : song.anchor;
    return Math.max(52, Math.min(67, FB.midiAt(pl.string, pl.fret)));
  }
  // [솔로 만들기 · 다시 만들기]: 길이(진행 되풀이) → 목표음(고른 도수, 앱이 찍은 것은 새로) → 프레이즈마다 조합. 되돌리기 한 번
  function soloMake() {
    song.syncPlan();
    const set = S.soloSet;
    const L = soloLenNow();
    const base = soloBase();
    const prev = song.soloPlan;
    if (set.degree === 'keep' && !song.filled) { ltStatus('목표음이 없어요. 목표음을 [가이드톤] · [3도] · [7도] 가운데 고르거나 [코드 · 목표음] 탭에서 지판으로 찍은 다음 다시 눌러요.'); return; }
    const same = !!prev && prev.phrase === set.phrase && song.barsTotal === L && (prev.base || L) === base; // 잠금 · 프레이즈마다 바꾼 것은 나누기가 같을 때만 이어 간다
    const phs = SO.phrasesOf(L, base, set.phrase);
    // 잠금: 목표음이 하나도 없는 프레이즈(비운 뒤)는 지킬 것이 없으니 푼다
    const hasTarget = (p) => { for (let b = p.a; b <= p.b && b < song.barsTotal; b++) { const [i0, i1] = song.barSlots(b); for (let i = i0; i <= i1; i++) if (song.view(i).target) return true; } return false; };
    const keepLocks = same ? prev.locks.filter((a) => { const p = phs.find((x) => x.a === a); return !!p && hasTarget(p); }) : [];
    const lostLocks = prev ? prev.locks.length - keepLocks.length : 0;
    const plan = SO.cleanPlan(Object.assign({ base }, set, { home: soloHome(), seed: newSeed(), locks: keepLocks, over: same ? prev.over : {} }));
    const lockedBar = (bar) => phs.some((p) => plan.locks.includes(p.a) && bar >= p.a && bar <= p.b);
    // 잠근 프레이즈의 마지막 잇기가 내려앉는 목표음(다음 프레이즈의 첫 칸, 마지막 프레이즈면 곡 첫 칸)도 그대로 둔다: 잠근 프레이즈 소리가 그대로이게
    const landing = new Set();
    phs.forEach((p, k) => { if (plan.locks.includes(p.a)) landing.add(phs[(k + 1) % phs.length].a); });
    const keepAt = (bar, i) => lockedBar(bar) || (landing.has(bar) && song.barSlots(bar)[0] === i);
    const was = song.barsTotal;
    const lickBars = new Set();
    song.batch(() => {
      if (song.barsTotal !== L) song.repeatTo(L);
      const aim = SO.aimOf(plan, phs, L);
      if (set.degree !== 'keep') {
        // 직접 고른 라인(pin)은 [다시 만들기]에도 그 자리에 다시 놓는다 (빼려면 세부 [없음] · 다른 라인 · [솔로 비우기]. 잇기 하나를 고친 것은 다시 만들면 어차피 새로 짜인다)
        const pinned = same && prev.licks ? prev.licks.filter((l) => l.pin) : [];
        song.clearAutoTargets(keepAt);
        // 클리셰: 잠근 프레이즈 · 이미 놓은 라인과 겹치지 않게. 직접 고른 라인 먼저, 그다음 되풀이 프레이즈 · '클리셰' 정도대로
        const rng2 = rngOf(plan.seed + 7);
        const byPh = new Map();
        const licks = [];
        const slotAt16 = new Map(soloSlots().map((x, i) => [x.start, i]));
        const fits = (c) => {
          for (let b = c.t0 / 16; b < c.t1 / 16; b++) {
            if (lockedBar(b) || lickBars.has(b)) return false;
            if (landing.has(b)) { // 잠근 프레이즈가 내려앉는 칸: 라인 음이 그 목표음과 같을 때만
              const i = slotAt16.get(b * 16);
              const kept = i != null ? song.view(i).target : null;
              const n = c.notes.find((x) => x.t === b * 16);
              if (kept && !(n && n.midi === kept.midi)) return false;
            }
          }
          return true;
        };
        const put = (k, c, pin) => {
          if (!c || !fits(c) || !soloLickPut(c)) return false;
          for (let b = c.t0 / 16; b < c.t1 / 16; b++) lickBars.add(b);
          byPh.set(k, c.lick.id);
          licks.push(pin ? { a: c.t0 / 16, id: c.lick.id, pin: 1 } : { a: c.t0 / 16, id: c.lick.id });
          return true;
        };
        pinned.forEach((pin) => {
          const k = phs.findIndex((p) => p.a === pin.a);
          if (k >= 0) put(k, soloLickCands(pin.a, plan.home + aim.at(pin.a * 16)).find((x) => x.lick.id === pin.id), true);
        });
        phs.forEach((ph, k) => {
          if (lockedBar(ph.a) || lickBars.has(ph.a) || byPh.has(k)) return;
          const st = SO.phraseSet(plan, phs, ph);
          const cands = soloLickCands(ph.a, plan.home + aim.at(ph.a * 16)).filter(fits);
          let c = null;
          if (st.copy >= 0) c = byPh.has(st.copy) ? cands.find((x) => x.lick.id === byPh.get(st.copy)) || null : null;
          else { // 아무렇게나 놓을 때는 프레이즈 밀도에 맞는 라인만 (보통: 마디에 3음 이상 · 촘촘: 4.5음 이상. 온음표 가이드톤 라인은 세부에서 직접)
            const per = { low: 0, mid: 3, high: 4.5 }[st.density] || 0;
            const ok = cands.filter((x) => x.notes.length / x.bars >= per);
            if (ok.length && rng2() < SO.CLICHE_P[plan.cliche]) c = ok[Math.floor(rng2() * ok.length)];
          }
          put(k, c, false);
        });
        licks.sort((p, q) => p.a - q.a);
        plan.licks = licks;
        // 라인 밖 · 잠금 밖에 남은 고정 잇기(반쪽 라인)는 치운다: 그 자리는 조합으로
        song.setSolos(song._flat().map((x, i) => (x.s.solo && x.s.solo.f && !lickBars.has(x.bar) && !lockedBar(x.bar) ? { i, pick: null } : null)).filter(Boolean));
        song.setTargets(soloTargetList(set.degree, (i) => keepAt(song.view(i).bar, i) || lickBars.has(song.view(i).bar), Object.assign({ home: plan.home }, aim)), { auto: true });
      } else plan.licks = same && prev.licks ? prev.licks : []; // '내가 찍은 것만': 라인을 새로 놓지 않는다 (놓아 둔 것은 그대로)
      if (song.filled) song.setSolos(SO.compose(soloSlots(), plan, rngOf(plan.seed)));
      song.soloPlan = plan;
    });
    soloLenPick = null;
    afterSongEdit({ structural: true });
    if (!song.filled) { ltStatus('목표음이 없어요. 목표음을 [가이드톤] · [3도] · [7도] 가운데 고르거나 [코드 · 목표음] 탭에서 지판으로 찍은 다음 다시 눌러요.'); return; }
    const secs = SO.formOf(L, base);
    const locked = plan.locks.length;
    const nl = plan.licks.length;
    ltStatus(`${L}마디 솔로를 짰어요: ${secs.map((x) => x.letter).join(' ')} · ${SO.NAMES.phrase[plan.phrase]} 프레이즈 ${phs.length}개${nl ? ` · 클리셰 ${nl}곳(${[...new Set(plan.licks.map((l) => `‘${lickName(l.id)}’`))].join(', ')})` : ''}${locked ? ` (잠근 프레이즈 ${locked}개는 그대로)` : ''}${lostLocks ? ` (잠금 ${lostLocks}개는 풀었어요: ${same ? '목표음이 비었거나 마디가 옮겨져 프레이즈 자리와 안 맞아서' : '길이나 프레이즈 길이가 바뀌어서'})` : ''}${was !== L ? ` · 진행을 ${L > was ? '되풀이해 늘렸어요' : '잘랐어요'}` : ''}. 시작(Space)으로 들어 보고, 마음에 드는 프레이즈는 잠근 다음 다시 만들어 봐요.`);
  }
  // 프레이즈 하나만 새로: change(모양 · 밀도 · 색 · 끝 · 따라 하기)를 그 프레이즈에 남기고 (잠금은 푼다)
  function soloPhraseRedo(idx, change = null, msg = null) {
    const plan0 = soloPlanOf();
    const phs = SO.phrasesOf(song.barsTotal, plan0.base || song.barsTotal, plan0.phrase);
    const ph = phs[idx];
    if (!ph) return;
    if (!song.filled) { ltStatus('목표음이 없어요. 먼저 [솔로 만들기]나 [목표음만 찍기]로 목표음을 찍어요.'); return; }
    if (!soloPhraseGaps(ph).length) { ltStatus(`${barsLabel(ph)}에는 목표음이 없어서 짤 잇기가 없어요. 지판으로 목표음을 찍거나 [솔로 만들기]의 목표음 줄로 채워요.`); return; }
    const wasLocked = plan0.locks.includes(ph.a);
    const over = Object.assign({}, plan0.over);
    const was = SO.phraseSet(plan0, phs, ph);
    if (!change && was.copy >= 0) { change = { fresh: 1 }; msg = msg || `${barsLabel(ph)} 프레이즈를 새로 짰어요 (${barsLabel(phs[was.copy])}을 되풀이하던 것은 풀었어요).`; } // [다시]는 새 말로
    if (change) {
      const o = Object.assign({}, over[ph.a], change);
      if (!change.copy) delete o.copy; // 직접 바꾸면 따라 하기는 그만
      else delete o.fresh;
      over[ph.a] = o;
    }
    const plan = SO.cleanPlan(Object.assign({}, plan0, { seed: newSeed(), over, locks: plan0.locks.filter((b) => b !== ph.a) }));
    song.batch(() => {
      song.soloPlan = plan;
      song.setSolos(SO.compose(soloSlots(), plan, rngOf(plan.seed), (p) => p.idx === idx));
    });
    afterSongEdit();
    ltStatus(`${msg || `${barsLabel(ph)} 프레이즈를 다시 짰어요.`}${wasLocked ? ' 잠금은 풀었어요.' : ''}`);
    soloHearPhrase(idx);
  }
  function soloLock(idx) {
    const plan0 = soloPlanOf();
    const ph = SO.phrasesOf(song.barsTotal, plan0.base || song.barsTotal, plan0.phrase)[idx];
    if (!ph) return;
    const on = !plan0.locks.includes(ph.a);
    const plan = SO.cleanPlan(Object.assign({}, plan0, { locks: on ? plan0.locks.concat(ph.a) : plan0.locks.filter((b) => b !== ph.a) }));
    song.batch(() => { song.soloPlan = plan; });
    afterSongEdit();
    ltStatus(on ? `${barsLabel(ph)} 프레이즈를 잠갔어요: [다시 만들기]에도 그대로 남아요.` : `${barsLabel(ph)} 프레이즈 잠금을 풀었어요.`);
  }
  // 프레이즈 고르기: 그 프레이즈의 첫 잇기로 (멈춰 있으면 프레이즈를 들려준다)
  function soloPhraseSel(idx) {
    const { phs } = soloPhraseList();
    const ph = phs[idx];
    if (!ph) return;
    const gs = soloPhraseGaps(ph);
    const i = gs.length ? gs[0].i : song.barSlots(ph.a)[0];
    soloAt = i;
    if (!playing) { select(i); soloHearGaps(gs); } else renderLineTools();
    if (!gs.length) ltStatus(`${barsLabel(ph)}에는 목표음이 없어서 앞 잇기가 이 마디를 지나가요. 지판으로 목표음을 찍거나 [솔로 만들기]의 목표음 줄로 채우면 이 프레이즈를 따로 짤 수 있어요.`);
  }
  function soloPhraseLick(idx, id) {
    const plan0 = soloPlanOf();
    const phs = SO.phrasesOf(song.barsTotal, plan0.base || song.barsTotal, plan0.phrase);
    const ph = phs[idx];
    if (!ph) return;
    // 이 프레이즈에 걸친 라인 (실제 칸에서): 앞에서 시작해 이어지는 것 · 이 프레이즈 안에서 시작하는 것
    const old = [];
    for (let b = ph.a; b <= ph.b; b++) { const li = soloLickInfo(b); if (li && !old.some((o) => o.a === li.a)) old.push(li); }
    const cur = old.find((l) => l.a === ph.a && l.start);
    if ((cur ? cur.id : '') === id && old.length === (cur ? 1 : 0)) {
      if (!id) return;
      // 아무렇게나 놓인 라인을 다시 누르면 '직접 고른 것'으로: [다시 만들기]에도 그대로 남는다
      const pins = plan0.licks || [];
      if (pins.some((l) => l.a === ph.a && l.id === id && l.pin)) { ltStatus(`${barsLabel(ph)}의 클리셰 ‘${lickName(id)}’는 이미 골라 두었어요 ([다시 만들기]에도 그대로).`); return; }
      const plan = SO.cleanPlan(Object.assign({}, plan0, { licks: pins.filter((l) => l.a !== ph.a).concat([{ a: ph.a, id, pin: 1 }]) }));
      song.batch(() => { song.soloPlan = plan; });
      afterSongEdit();
      ltStatus(`${barsLabel(ph)}의 클리셰 ‘${lickName(id)}’를 골라 두었어요: [다시 만들기]에도 그대로 남아요.`);
      return;
    }
    const aim = SO.aimOf(plan0, phs, song.barsTotal);
    const home = plan0.home != null ? plan0.home : soloHome();
    const c = id ? soloLickCands(ph.a, home + aim.at(ph.a * 16)).find((x) => x.lick.id === id) : null;
    if (id && !c) { ltStatus('이 프레이즈에는 그 라인을 놓을 수 없어요 (진행 · 내가 찍은 목표음).'); return; }
    // 다시 짤 마디: 이 프레이즈 · 빼는 라인들 · 새 라인이 덮는 마디
    let lo = ph.a;
    let hi = ph.b;
    old.forEach((l) => { lo = Math.min(lo, l.a); hi = Math.max(hi, l.b); });
    if (c) hi = Math.max(hi, c.t1 / 16 - 1);
    const lockIn = phs.filter((p) => plan0.locks.includes(p.a) && p.a <= hi && lo <= p.b);
    if (lockIn.length) { ltStatus(`${lockIn.map(barsLabel).join(', ')} 프레이즈가 잠겨 있어서 바꿀 수 없어요. 잠금을 먼저 풀어요.`); return; }
    const inRange = (bar) => bar >= lo && bar <= hi;
    const licks = (plan0.licks || []).filter((l) => !inRange(l.a)).concat(c ? [{ a: ph.a, id, pin: 1 }] : []);
    const plan = SO.cleanPlan(Object.assign({}, plan0, { home, seed: newSeed(), licks }));
    const keep = plan.degree === 'keep'; // 내가 찍은 것만: 라인이 빠진 자리에 목표음을 새로 찍지 않는다
    song.batch(() => {
      song.clearAutoTargets((bar) => !inRange(bar));
      song.setSolos(song._flat().map((x, i) => (x.s.solo && x.s.solo.f && inRange(x.bar) ? { i, pick: null } : null)).filter(Boolean)); // 내 목표음에 남은 고정 잇기도
      if (c) soloLickPut(c);
      const cover = (bar) => !!c && bar >= ph.a && bar < c.t1 / 16;
      if (!keep) song.setTargets(soloTargetList(plan.degree, (i) => !inRange(song.view(i).bar) || cover(song.view(i).bar), Object.assign({ home }, aim)), { auto: true });
      song.soloPlan = plan;
      song.setSolos(SO.compose(soloSlots(), plan, rngOf(plan.seed), (p) => p.a <= hi && lo <= p.b));
    });
    afterSongEdit();
    ltStatus(c ? `${barsLabel(ph)}에 클리셰 ‘${c.lick.name}’을(를) 놓았어요${c.bars > ph.b - ph.a + 1 ? ` (${c.bars}마디: 뒤 프레이즈까지)` : ''}. 라인 음이 그 자리 목표음이 돼요. [다시 만들기]에도 그대로 남아요.`
      : `${lo + 1}${hi > lo ? `–${hi + 1}` : ''}마디의 클리셰를 뺐어요: ${keep ? '내가 찍은 목표음 사이를 잇기 조합으로 이었어요 (목표음은 새로 찍지 않아요).' : '잇기 조합으로 다시 짰어요.'}`);
    soloHearPhrase(idx);
  }
  // [앞 프레이즈 따라]: 같은 자리 · 같은 길이 잇기(고른 것이 있는)가 하나도 없으면 따라 할 수 없다고만
  function soloPhraseCopy(idx) {
    const { phs } = soloPhraseList();
    const ph = phs[idx];
    const src = phs[idx - 1];
    if (!ph || !src) return;
    const li = soloLickInfo(src.a);
    if (li && li.start && li.b >= src.b) { // 앞 프레이즈가 클리셰: 같은 라인을 이 자리에
      if (soloLickCands(ph.a).some((c) => c.lick.id === li.id)) { soloPhraseLick(idx, li.id); return; }
      ltStatus(`${barsLabel(src)}는 클리셰 ‘${lickName(li.id)}’예요: 진행이 같은 자리에서만 따라 할 수 있어요.`);
      return;
    }
    const mine = soloPhraseGaps(ph);
    const theirs = soloPhraseGaps(src);
    const twin = mine.some((g) => theirs.some((h) => h.start - src.a * 16 === g.start - ph.a * 16 && h.span === g.span && h.pick && !h.pick.f));
    if (!twin) { ltStatus(`${barsLabel(src)}와 목표음 자리 · 길이가 같은 잇기가 없어서 따라 할 수 없어요 (같은 자리 · 같은 길이 잇기끼리 따라 해요).`); return; }
    soloPhraseRedo(idx, { copy: 1 }, `${barsLabel(src)} 프레이즈의 말을 이 프레이즈에서 되풀이했어요 (같은 자리 · 같은 길이 잇기마다 같은 조합).`);
  }
  function soloPhraseLoop(idx) {
    const { phs } = soloPhraseList();
    const ph = phs[idx];
    if (!ph) return;
    setRange({ a: ph.a, b: ph.b }, { quiet: true });
    if (!playing) play({ countIn: S.countIn, from: song.barSlots(ph.a)[0] });
    ltStatus(`${barsLabel(ph)} 프레이즈를 구간 반복으로 들어요. 구간은 진행 줄에서 풀 수 있어요.`);
  }
  function soloSetPick(key, val) {
    const made = !!song.soloPlan && song.soloCount > 0;
    const locks = made ? song.soloPlan.locks.length : 0;
    // 잠금은 프레이즈 나누기(곡 길이 · 프레이즈 길이)가 같을 때만 이어 간다 (soloMake)
    const lockNote = () => (!locks ? '' : soloLenNow() === song.barsTotal && S.soloSet.phrase === song.soloPlan.phrase ? ' (잠근 프레이즈는 그대로)' : ' (길이나 프레이즈 길이가 바뀌어서 잠금은 풀려요)');
    if (key === 'len') {
      const n = Number(val);
      if (!soloLens().includes(n)) { soloShown = ''; renderSolo(); return; } // 곡이 바뀌어 없어진 길이 (그려 둔 칩이 늦었을 때)
      soloLenPick = n;
      soloLenSid = songSid();
      ltStatus(n === song.barsTotal ? `${n}마디 그대로 짜요${lockNote()}.`
        : `${n}마디로 짤게요: [${made ? '다시 만들기' : '솔로 만들기'}]를 누르면 ${n > song.barsTotal ? '진행을 되풀이해 늘려서' : '뒤 마디를 잘라서'} 짜요 (되돌리기 한 번이면 앞 상태로)${lockNote()}.`);
    } else {
      S.soloSet = Object.assign({}, S.soloSet, { [key]: key === 'phrase' ? Number(val) : val });
      save();
      if (made) ltStatus(`[다시 만들기]를 누르면 이 설정으로 새로 짜요${lockNote()}.`);
    }
    soloShown = '';
    renderSolo();
  }
  // 이 잇기만 반복: A가 든 마디부터 B가 든 마디까지
  //  곡 끝을 넘어 처음으로 가는 잇기는 구간으로 묶을 수 없어서 곡 전체를 반복하며 A 마디부터 친다 (뒷부분과 B 착지까지 들리게)
  function soloLoop(g) {
    const last = song.barsTotal - 1;
    const a = Math.floor(g.start / 16);
    if (g.wrap) {
      setRange(null, { quiet: true, restart: false });
      if (S.repeat !== 'all') { S.repeat = 'all'; save(); renderRepeat(); }
      if (playing) stop();
      play({ countIn: S.countIn, from: song.barSlots(a)[0] });
      ltStatus(`이 잇기는 곡 끝을 넘어 처음으로 이어져서 곡 전체를 반복해요 (${a + 1}마디부터).`);
      return;
    }
    const b = Math.min(last, Math.floor((g.start + g.span) / 16));
    setRange({ a, b }, { quiet: true });
    if (!playing) play({ countIn: S.countIn, from: song.barSlots(a)[0] });
    ltStatus(`${a + 1}${b > a ? `–${b + 1}` : ''}마디를 구간 반복해요. 위쪽 [전체 반복]을 누르면 곡 전체로.`);
  }
  // 목표음 도우미: 목표음이 없는 칸마다 그 코드의 3도 · 7도 · 가이드톤(3·7도 중 앞 목표음에서 가까운 쪽)을 앞 목표음에서 가장 가까운 자리로
  function soloDegreePcs(chord, kind) {
    const pcOf = (labels) => { const t = chord.tones.find((x) => labels.includes(x.label)); return t ? t.pc : null; };
    let third = pcOf(['3', 'b3']);
    if (third == null) third = pcOf(['4', '2']);
    if (third == null) third = chord.rootPc;
    let seventh = pcOf(['7', 'b7', 'bb7', '6']);
    if (seventh == null) seventh = third;
    return kind === '3' ? [third] : kind === '7' ? [seventh] : [...new Set([third, seventh])];
  }
  // 빈 칸마다 고른 도수(kind: g 가이드톤 · 3 · 7)를 앞 목표음에서 가까운 자리로: [{ i, place }]. skip(i)인 칸은 건너뛴다 (잠근 프레이즈)
  //  aim({ home, at(t), twin(t) }): 겨냥 높이 = home(솔로 첫 자리) + at(칸 시작 시각, 16분): 음역 흐름 · 프레이즈 모양 (SO.aimOf · SO.targetMidi).
  //   twin: 되풀이 프레이즈(A′ 등)의 칸은 따라 하는 프레이즈 같은 자리의 목표음을 그대로 (그 도수가 이 코드에도 맞을 때)
  function soloTargetList(kind, skip = () => false, aim = null) {
    const n = song.length;
    const list = [];
    if (!n || kind === 'keep') return list;
    const pt = song.prevTarget(0);
    let prev = (song.view(0).target ? { string: song.view(0).target.string, fret: song.view(0).target.fret } : pt && pt.place) || song.anchor;
    const starts = [];
    for (let i = 0, t = 0; i < n; i++) { starts.push(t); t += song.view(i).beats * 4; }
    const slotAt = new Map(starts.map((t, i) => [t, i]));
    const placed = []; // 칸마다 목표음 자리 (있던 것 · 이번에 찍은 것)
    for (let i = 0; i < n; i++) {
      const v = song.view(i);
      if (v.target) { prev = { string: v.target.string, fret: v.target.fret }; placed[i] = prev; continue; }
      if (skip(i)) continue;
      const pcs = soloDegreePcs(v.chord, kind);
      const tw = aim && aim.twin ? aim.twin(starts[i]) : null;
      const j = tw == null ? undefined : slotAt.get(tw);
      let place = j != null && j < i && placed[j] && pcs.includes(mod(FB.midiAt(placed[j].string, placed[j].fret), 12)) ? placed[j] : null;
      if (!place) {
        const pm = FB.midiAt(prev.string, prev.fret);
        const best = SO.targetMidi(pcs, pm, aim ? aim.home + aim.at(starts[i]) : null);
        if (best == null) continue;
        place = LN.closestPlace(best, prev);
        if (!place) continue;
      }
      list.push({ i, place });
      placed[i] = place;
      prev = place;
    }
    return list;
  }
  // [목표음만 찍기]: 솔로는 짜지 않고 빈 칸에 목표음만 (고른 도수, 앱이 찍은 것으로 표시: 다시 만들 때 새 도수로 바뀐다)
  function soloFillTargets(kind) {
    if (kind === 'keep') { ltStatus('목표음을 [가이드톤] · [3도] · [7도] 가운데 고르면 빈 칸에 찍어요.'); return; }
    const what = SO.NAMES.degree[kind];
    const { plan, phs } = soloPhraseList();
    const aim = Object.assign({ home: soloHome() }, SO.aimOf(Object.assign({}, plan, { register: S.soloSet.register }), phs, song.barsTotal));
    if (!songAct(() => song.setTargets(soloTargetList(kind, () => false, aim), { auto: true }), { msg: (r) => `목표음이 없던 칸 ${r}개에 ${what}을(를) 찍었어요. 되돌리기 한 번이면 다 지워져요.` })) ltStatus('목표음이 없는 칸이 없어요.');
  }
  // ---------- 솔로 악보 (TAB, 12-04 오후): 마디마다 코드 · 프렛 번호(지판에 놓은 자리 그대로) · 음 길이 선 · 금색 목표음 · 프레이즈 이름 ----------
  //  덩어리(A A′ B A″)마다 새 줄. 마디를 누르면 창을 닫고 그 마디의 잇기를 고른다 (소리는 안 낸다: 밖에서 이어폰 없이 볼 때)
  const TAB = { W: 13, L: 8, R: 4, TOP: 30, GAP: 11 };
  TAB.BW = TAB.L + 16 * TAB.W + TAB.R;
  TAB.H = TAB.TOP + TAB.GAP * 5 + 30;
  function soloTabHTML(so) {
    const { W, L, BW, H, TOP, GAP } = TAB;
    const { plan, phs } = soloPhraseList();
    const secs = SO.formOf(song.barsTotal, plan.base || song.barsTotal);
    const slots = [];
    for (let i = 0, t = 0; i < song.length; i++) { const v = song.view(i); slots.push({ t, v }); t += v.beats * 4; }
    const tg = slots.filter((x) => x.v.target).map((x) => ({ t: x.t, midi: x.v.target.midi }));
    const isT = (n) => { const t = n.bar * 16 + n.at; return tg.some((x) => x.midi === n.midi && (x.t === t || (t < x.t && x.t < t + n.len))); };
    const yOf = (string) => TOP + (string - 1) * GAP;
    const xOf = (at) => L + at * W + W / 2;
    const fretMark = (x, string, fret, cls) => { const w = fret >= 10 ? 14 : 9; return `<rect class="tab-bg" x="${x - w / 2}" y="${yOf(string) - 6}" width="${w}" height="12"/><text class="tab-f${cls}" x="${x}" y="${yOf(string) + 0.5}">${fret}</text>`; };
    const dur = (a, b, cls) => `<line class="tab-dur${cls}" x1="${L + a * W + 2}" x2="${Math.max(L + a * W + 4, L + b * W - 2)}" y1="${TOP + GAP * 5 + 11}" y2="${TOP + GAP * 5 + 11}"/>`;
    let html = '';
    for (let b = 0; b < song.barsTotal; b++) {
      if (b > 0 && secs.some((x) => x.a === b)) html += '<div class="tab-br" aria-hidden="true"></div>';
      const k = phs.findIndex((p) => b >= p.a && b <= p.b);
      const ph = k >= 0 && phs[k].a === b ? phs[k] : null;
      let g = '';
      for (let st = 1; st <= 6; st++) g += `<line class="tab-st" x1="0" x2="${BW}" y1="${yOf(st)}" y2="${yOf(st)}"/>`;
      g += `<line class="tab-bl" x1="${BW - 0.5}" x2="${BW - 0.5}" y1="${yOf(1)}" y2="${yOf(6)}"/>`;
      g += `<text class="tab-no" x="${L}" y="10">${b + 1}</text>`;
      if (ph) g += `<text class="tab-ph" x="${L + 18}" y="10">${esc(ph.letter + (ph.k + 1))}</text>`;
      slots.filter((x) => x.t >= b * 16 && x.t < b * 16 + 16).forEach((x) => { // 코드 이름 + 목표음 도수(금색)
        const dg = x.v.target ? LN.toneOf(x.v.chord, mod(x.v.target.midi, 12), x.v.key).degree : '';
        g += `<text class="tab-ch" x="${L + (x.t - b * 16) * W}" y="24">${esc(x.v.chord.symbol)}${dg ? `<tspan class="tab-dg" dx="4">${esc(dg)}</tspan>` : ''}</text>`;
      });
      for (let q = 0; q < 4; q++) g += `<text class="tab-beat" x="${xOf(q * 4)}" y="${H - 3}">${q + 1}</text>`;
      const tri3 = new Set(); // 셋잇단 무리마다 '3' 한 번
      so.notes.forEach((n) => {
        const t0 = n.bar * 16 + n.at;
        const t1 = t0 + n.len;
        if (n.tri && n.bar === b) {
          const g0 = SO.snap3(n.at - (n.tri.k * n.tri.s) / 3);
          if (!tri3.has(g0)) { tri3.add(g0); g += `<text class="tab-3" x="${L + (g0 + n.tri.s / 2) * W}" y="${TOP + GAP * 5 + 21}">3</text>`; }
        }
        if (!n.place || t1 <= b * 16 || t0 >= b * 16 + 16) return;
        const cls = isT(n) ? ' is-t' : '';
        if (n.bar === b) { g += dur(n.at, Math.min(16, n.at + n.len), cls); g += fretMark(xOf(n.at), n.place.string, n.place.fret, cls); }
        else { g += dur(0, Math.min(16, t1 - b * 16), cls); g += `<text class="tab-tie${cls}" x="${L + 1}" y="${yOf(n.place.string) + 0.5}">(${n.place.fret})</text>`; }
      });
      html += `<svg class="tab-bar" data-bar="${b}" viewBox="0 0 ${BW} ${H}" width="${BW}" height="${H}" role="img" aria-label="${b + 1}마디${ph ? ` · ${esc(ph.letter + (ph.k + 1))} 프레이즈` : ''}">${g}</svg>`;
    }
    return html;
  }
  function soloTabOpen() {
    const so = soloFit();
    if (!so || !so.notes.length) { ltStatus('악보로 볼 솔로가 없어요. 먼저 [솔로 만들기]를 눌러요.'); return; }
    const plan = song.soloPlan;
    const secs = SO.formOf(song.barsTotal, (plan && plan.base) || song.barsTotal);
    $('soTabTitle').textContent = `${song.name || '내 곡'} 솔로`;
    $('soTabMeta').textContent = [keyLabel(song.key), `♩=${S.bpm}`, `${song.barsTotal}마디`, secs.length > 1 ? secs.map((x) => x.letter).join(' ') : '',
      plan ? `${SO.NAMES.degree[plan.degree]} · ${SO.NAMES.density[plan.density]} · ${SO.NAMES.flavor[plan.flavor]}` : ''].filter(Boolean).join(' · ');
    $('soTabBody').innerHTML = soloTabHTML(so);
    $('soTabDlg').showModal();
  }
  $('soTabClose').addEventListener('click', () => $('soTabDlg').close());
  $('soTabDlg').addEventListener('click', (e) => {
    if (e.target === $('soTabDlg')) { $('soTabDlg').close(); return; } // 바깥(어두운 곳)
    const bar = e.target.closest && e.target.closest('.tab-bar');
    if (!bar) return;
    const b = Number(bar.dataset.bar);
    $('soTabDlg').close();
    if (!(b >= 0 && b < song.barsTotal)) return;
    const i = song.barSlots(b)[0];
    soloAt = i;
    if (!playing) select(i); else renderLineTools();
    ltStatus(`${b + 1}마디로 왔어요: 아래 세부에서 이 자리의 프레이즈 · 잇기를 고쳐요.`);
  });
  $('soTabPrint').addEventListener('click', () => {
    document.body.classList.add('tab-print');
    const done = () => { document.body.classList.remove('tab-print'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000); // afterprint가 안 오는 브라우저
  });

  // 내 라인 메모: 잇기마다 고른 것. 같은 것이 이어지면 묶고(1–4. …), 메모 칸(400자)을 넘으면 잇기 경계에서 자르고 몇 개 남았는지 적는다
  const SOLO_MEMO_MAX = 400;
  function soloMemo(gaps) {
    const items = [];
    gaps.forEach((g, k) => {
      const d = g.res ? SO.describe(g.res.combo) : '길게 끌기';
      const last = items[items.length - 1];
      if (last && last.d === d) last.to = k + 1;
      else items.push({ from: k + 1, to: k + 1, d });
    });
    const parts = items.map((x) => `${x.from === x.to ? x.from : `${x.from}–${x.to}`}. ${x.d}`);
    const full = parts.join(' / ');
    if (full.length <= SOLO_MEMO_MAX) return full;
    let out = '';
    for (let k = 0; k < parts.length; k++) {
      const more = ` / … 잇기 ${gaps.length - items[k].from + 1}개 더 (솔로 만들기에서)`;
      const next = out ? `${out} / ${parts[k]}` : parts[k];
      if (next.length + more.length > SOLO_MEMO_MAX) return out + more;
      out = next;
    }
    return out;
  }
  // 내 라인으로 저장 (진행 글 · 키 · 템포 · 드럼과 같이). learn이면 학습 모드로 가서 그 라인을 켠다
  function soloSave({ learn = false } = {}) {
    const so = soloFit();
    if (!so || !so.notes.length) { ltStatus('저장할 솔로가 없어요. 목표음을 먼저 찍어요.'); return; }
    const notes = LK.textOf(LK.eventsOf(so.notes), song.barsTotal);
    const name = `${song.name || '내 곡'} 솔로`;
    const memo = soloMemo(so.gaps);
    const sid = songSid();
    const was = soloSaved.get(sid);
    const again = !!was && !!LK.mine.get(was); // 같은 곡(이름이 아니라 이번에 열린 그 곡: 되돌려 돌아온 곡도 그 곡)일 때만 고쳐 저장
    const id = LK.mine.save({ id: again ? was : null, name, memo, text: song.toText(), key: { pc: song.key.pc, mode: song.key.mode }, notes, bpm: S.bpm, drum: S.drums ? S.drumPattern : null });
    if (!id) { ltStatus('내 라인에 저장하지 못했어요 (저장 공간이 가득 찼거나 곡을 읽지 못했어요).'); return; }
    soloSaved.set(sid, id);
    if (!learn) { ltStatus(`내 라인 ‘${name}’${again ? '을(를) 지금 솔로로 고쳐 저장했어요' : '(으)로 저장했어요'}. 학습 모드의 내 라인에서 연습해요.`); return; }
    setMode('learn');
    startLick(LK.get(id));
  }
  $('soBody').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (e.detail) b.blur(); // 마우스로 눌렀으면 Space는 그대로 시작·정지
    const cur = soloGap();
    if (b.dataset.run && cur) { // 달리기 줄 하나 바꾸기
      const g0 = cur.g;
      const p0 = g0.res && g0.res.combo && g0.res.combo.k === 'run' ? g0.res.combo : SO.RUN_DEFAULT;
      const key = b.dataset.run;
      const v = key === 'mat' || key === 'rh' ? b.dataset.soVal : Number(b.dataset.soVal);
      songAct(() => song.setSolo(g0.i, Object.assign({}, p0, { [key]: v })));
      soloHearNow();
      return;
    }
    if (b.dataset.oct != null && cur) { // 다음 목표음을 옥타브째 옮긴다 (그 칸 목표음 자리를 바꾼다)
      const g0 = cur.g;
      const o = Number(b.dataset.oct);
      const m = g0.b - octOf(g0) * 12 + o * 12;
      const pl = song.view(g0.i).target;
      const place = LN.closestPlace(m, pl ? { string: pl.string, fret: pl.fret } : song.anchor);
      if (!place) { ltStatus('지판 밖이라 그 옥타브로는 못 가요.'); return; }
      songAct(() => song.setTarget(g0.j, place), { msg: `다음 목표음을 ${o === 0 ? '가장 가까운 자리로' : `${o > 0 ? '+' : ''}${o} 옥타브로`} 옮겼어요.` });
      soloHearNow();
      return;
    }
    if (b.dataset.so && b.dataset.so.startsWith('fill:')) { soloFillTargets(b.dataset.so.slice(5)); return; }
    if (b.dataset.so === 'runall' && cur) {
      const p0 = cur.g.res && cur.g.res.combo && cur.g.res.combo.k === 'run' ? cur.g.res.combo : SO.RUN_DEFAULT;
      songAct(() => song.setSolos(cur.so.gaps.map((x) => ({ i: x.i, pick: p0 }))), { msg: `모든 잇기를 ‘${SO.describe(p0)}’로 바꿨어요.` });
      return;
    }
    if (b.dataset.soRow) { if (cur) soloChoose(cur.g, b.dataset.soRow, b.dataset.soRow === 'x' ? Number(b.dataset.soVal) : b.dataset.soVal); return; }
    if (b.dataset.soSet) { soloSetPick(b.dataset.soSet, b.dataset.soVal); return; }
    if (b.dataset.soLk != null && cur) { const { phs } = soloPhraseList(); soloPhraseLick(phraseAt(phs, song.view(soloSlotNow()).bar), b.dataset.soLk); return; }
    if (b.dataset.soPh && cur) { // 세부: 고른 프레이즈의 모양 · 밀도 · 색 · 끝
      const { plan, phs } = soloPhraseList();
      const idx = phraseAt(phs, song.view(soloSlotNow()).bar);
      const key = b.dataset.soPh;
      const val = b.dataset.soVal;
      soloPhraseRedo(idx, { [key]: val }, `${barsLabel(phs[idx])} 프레이즈를 ‘${SO.NAMES[key][val]}’(으)로 다시 짰어요.`);
      return;
    }
    const ph = b.dataset.ph != null ? Number(b.dataset.ph) : null;
    const act = b.dataset.so;
    const g = cur && cur.g;
    if (act === 'gprev' || act === 'gnext') {
      if (!cur) return;
      const gs = cur.so.gaps;
      const ng = gs[mod(cur.gi + (act === 'gnext' ? 1 : -1), gs.length)];
      soloAt = ng.i;
      if (!playing) { select(ng.i); soloHear(soloGap().g); } else renderLineTools();
    } else if ((act === 'vprev' || act === 'vnext') && g && g.res) {
      const c = g.res.combo;
      songAct(() => song.setSolo(g.i, Object.assign({}, c, { v: mod(c.v + (act === 'vnext' ? 1 : -1), g.res.count) })));
      soloHearNow();
    } else if (act === 'hear') soloHear(g);
    else if (act === 'loop' && g) soloLoop(g);
    else if (act === 'clear' && g) songAct(() => song.setSolo(g.i, null), { msg: '이 잇기를 비웠어요 (A를 B까지 끌어요).' });
    else if (act === 'all' && g && g.res) {
      const c = Object.assign({}, g.res.combo, { v: 0 });
      songAct(() => song.setSolos(cur.so.gaps.map((x) => ({ i: x.i, pick: c }))), { msg: `모든 잇기를 ‘${SO.describe(c)}’로 채웠어요. 안 맞는 잇기는 가장 가까운 조합으로 쳐요.` });
    } else if (act === 'seq' && g && g.res && cur) {
      const c = g.res.combo;
      const pick = { p: 'echo', a: c.a, r: c.r, x: c.x, v: 0 };
      const rest = cur.so.gaps.slice(cur.gi + 1);
      songAct(() => song.setSolos(rest.map((x) => ({ i: x.i, pick }))), { msg: `뒤 잇기 ${rest.length}개를 ‘앞 잇기 따라’로 채웠어요: 이 말이 코드마다 옮겨 가요. 재생해서 들어 보세요.` });
    } else if (act === 'make') soloMake();
    else if (act === 'tab') soloTabOpen();
    else if (act === 'filldeg') soloFillTargets(S.soloSet.degree);
    else if (act === 'phsel' && ph != null) soloPhraseSel(ph);
    else if (act === 'phre' && ph != null) soloPhraseRedo(ph);
    else if (act === 'phlock' && ph != null) soloLock(ph);
    else if (act === 'phcopy' && ph != null) soloPhraseCopy(ph);
    else if (act === 'phloop' && ph != null) soloPhraseLoop(ph);
    else if (act === 'reroll' && g) {
      const list = SO.shuffle(soloSlots(), Math.random, (x) => x.i === g.i);
      if (!list.length || !list[0].pick) { ltStatus('이 잇기에 맞는 다른 조합을 못 찾았어요 (잇기가 짧거나 두 목표음이 멀어요).'); return; }
      songAct(() => song.setSolo(g.i, list[0].pick), { msg: () => `이 잇기를 다시 섞었어요: ${SO.describe(list[0].pick)}.` });
      soloHearNow();
    } else if (act === 'clearall') {
      const locks = song.soloPlan ? song.soloPlan.locks.length : 0;
      songAct(() => song.batch(() => { song.clearSolos(); if (song.soloPlan && (locks || (song.soloPlan.licks || []).length)) song.soloPlan = Object.assign({}, song.soloPlan, { locks: [], licks: [] }); }),
        { msg: `잇기마다 고른 것을 모두 비웠어요 (목표음은 그대로${locks ? ', 잠금도 풀었어요' : ''}).` });
    }
    else if (act === 'save' || act === 'learn') soloSave({ learn: act === 'learn' });
    else if (act === 'share') shareSong();
    else if (act === 'undo' || act === 'redo') songUndo(act === 'redo');
  });
  $('soBody').addEventListener('change', (e) => {
    if (e.target.dataset.so !== 'sound') return;
    S.soloSound = e.target.checked;
    save();
    soloShown = '';
  });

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
  // 칸 하나의 목표음 지우기: 거기서 시작하던 솔로 잇기도 같이 지워지니 그때는 알린다
  function clearOneTarget(i) {
    const had = !!song.soloOf(i);
    if (!song.clearTarget(i)) return false;
    afterSongEdit();
    if (had) ltStatus('목표음을 지워서 여기서 시작하던 솔로 잇기도 지웠어요 (되돌리기로 돌아가요).');
    return true;
  }
  function clearTargetsIn() {
    const sp = targetBars();
    if (!sp) return;
    const so = song.soloCount;
    const n = song.clearTargets(sp[0], sp[1]);
    const lost = so - song.soloCount;
    if (n) { afterSongEdit(); ltStatus(`${barsText(sp)}의 목표음 ${n}개${lost ? `와 거기서 시작하는 솔로 잇기 ${lost}개` : ''}를 지웠어요.`); } else ltStatus(`${barsText(sp)}에 지울 목표음이 없어요.`);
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
    if (!isLine()) { // 학습: 내 라인을 적는 중이면 누른 음을 끝에 붙인다
      if (isLearn() && lkEdit && !isEmpty()) { const c = board.cellAt(e.clientX, e.clientY); if (c) editAdd(FB.midiAt(c.string, c.fret)); }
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
    const editing = isLearn() && !!lkEdit && !isEmpty(); // 학습에서 내 라인을 적는 중: 다음 음이 들어갈 칸의 코드로
    if (!editing && (!isLine() || isEmpty() || atEnd())) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(hoverRaf);
    hoverRaf = requestAnimationFrame(() => {
      const cell = board.cellAt(clientX, clientY);
      if (!cell) { board.hover(null); return; }
      const s = editing ? song.view(editCursorSlot()) : song.view(sel);
      const t = LN.toneOf(s.chord, mod(FB.midiAt(cell.string, cell.fret), 12), s.key);
      board.hover(cell, toneLabel(t));
    });
  });
  $('board').addEventListener('mouseleave', () => { cancelAnimationFrame(hoverRaf); board.hover(null); });

  $('ltUndo').addEventListener('click', () => songUndo(false));
  $('ltRedo').addEventListener('click', () => songUndo(true));
  function songUndo(redo) {
    if (!(redo ? song.redo() : song.undo())) return;
    afterSongEdit({ resync: true });
  }
  $('ltClearAll').addEventListener('click', () => {
    const so = song.soloCount;
    if (!window.confirm(`이 곡의 ${so ? '목표음과 솔로 잇기를' : '목표음을'} 모두 지울까요? 코드는 그대로예요. (되돌리기로 돌아갈 수 있어요)`)) return;
    if (song.clearAll()) { afterSongEdit(); ltStatus(so ? '목표음과 솔로 잇기를 모두 비웠어요.' : '목표음을 모두 비웠어요.'); }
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
    song.soloPlan = g.soloPlan; // 그 곡의 솔로 계획 (잠금 · 프레이즈마다 바꾼 것 · 진행 한 바퀴). 없으면 없게 (앞 곡 것을 남기지 않는다)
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
    if (isLine()) ltStatus(loaded); else notice(loaded, 4000);
    return true;
  }

  // ---------- 링크로 보내기 · 받기 (share.js) ----------
  // 저장은 기기 · 브라우저마다 따로: 밖에서 짠 곡(목표음 · 솔로 · 템포 · 드럼)을 링크 하나로 다른 기기에 옮긴다
  async function shareSong() {
    if (!song.barsTotal) { ltStatus('코드를 하나 이상 넣은 다음 보내요.'); return; }
    song.groove = grooveNow();
    let url = null;
    try { url = await TT.share.songLink(song.toJSON(), location.href.split('#')[0]); } catch (err) { url = null; }
    if (!url) { ltStatus('링크를 만들지 못했어요.'); return; }
    const name = songName();
    const sent = '다른 기기에서 열면 솔로까지 그대로 열려요 (카톡 안 브라우저로 열리면 ⋮ → 다른 브라우저로 열기: 평소 쓰는 브라우저에 남게).';
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.share) { // 폰: 공유 창 (카톡 나와의 채팅 등)
      try { await navigator.share({ title: `${name} · 기타 목표음 트레이너`, url }); ltStatus(`‘${name}’ 링크를 보냈어요. ${sent}`); return; }
      catch (err) { if (err && err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); ltStatus(`‘${name}’ 링크를 복사했어요. 카톡 나와의 채팅 등에 붙여 넣어 두고 ${sent}`); }
    catch (err) { window.prompt('이 링크를 복사해서 보내요 (다른 기기에서 열면 이 곡이 솔로까지 그대로 열려요)', url); }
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
    if (song.soloCount) setComposeTab('solo');
    const msg = `링크로 받은 ‘${songName()}’을(를) 열었어요${song.soloCount ? ' (솔로 잇기까지)' : ''}. 위쪽 [저장]을 누르면 이 기기의 내 곡에 남아요. 되돌리기로 앞 곡으로 돌아갈 수 있어요.`;
    ltStatus(msg);
    notice(msg, 0);
  }
  window.addEventListener('hashchange', openSongLink);
  // ---------- 위쪽: 템포·반주 단추 ----------
  function syncTop() {
    $('bpm').value = String(S.bpm);
    $('bpmOut').textContent = `${S.bpm} BPM`;
    syncSubBtn();
    $('bpm').setAttribute('aria-valuetext', `${S.bpm} BPM`);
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
      if (k === 'drums' && on && S.click) { S.click = false; notice('드럼을 켜서 메트로놈은 껐어요. 다시 켤 수 있어요.', 4000); }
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
  function grooveTouched() { if (isLine() && song) { song.groove = grooveNow(); keepSong(); } }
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
    if (k === 'drums' && S.drums && S.click) { // 드럼을 켜면 메트로놈은 끈다 (겹치지 않게)
      S.click = false;
      notice('드럼을 켜서 메트로놈은 껐어요. 다시 켤 수 있어요.', 4000);
    }
    if (k === 'targetSound' && S.targetSound && !song.filled) notice('목표음 소리는 목표음을 정한 칸에서 나와요.', 4000);
    save();
    syncTop();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
  });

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
  const FORM_KEYS = ['volume', 'quiet', 'targetOct', 'countIn', 'showNow', 'cellTarget', 'showNext', 'showLinks', 'showPrev', 'pearlAll', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'bandReact'].concat(BOX_KEYS);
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
    save();
    updateOutputs();
    if (GROOVE_KEYS.includes(k)) grooveTouched();
    if (k === 'bassStyle') syncTop(); // [베이스] 게이지 옆 칸도 같은 값으로
    if (k === 'showNow') renderViewTools(); // 지판 위 큰 코드 칸 보이기·숨기기
    if (k === 'cellTarget') renderTimeline();
    if (VIEW_KEYS.includes(k)) { renderLegend(); renderViewTools(); renderStep(viewK); }
    if (BOX_KEYS.includes(k)) { renderBoxForm(); renderViewTools(); renderStep(viewK); }
  }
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
          if (S.click) { S.click = false; notice('드럼을 켜서 메트로놈은 껐어요. 다시 켤 수 있어요.', 4000); }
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
  let bandSt = null;   // 반주 베이스: 앞 칸이 남긴 것 (셔플 부기의 오름·내림)
  let starting = false;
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
    backing.setVolume(S.volume);
    playing = true;
    keepAwake(true);
    document.body.classList.add('is-playing');
    $('playText').textContent = '정지';
    const n = cycleLen();
    let start = mod(from != null ? from : isLine() ? Math.min(sel, n - 1) : isLearn() && lkEdit ? 0 : viewK, n); // 학습에서 내 라인을 적는 중이면 라인 처음부터 듣는다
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
      cyc: 0, // 예약한 마지막 바퀴 (라인 연습 흐름이 새 바퀴를 안다)
    };
    queue = [];
    lickQueue = [];
    lickShown = -1;
    lickNext = 0;
    lickCycle = -1;
    lickHeard.clear();
    bandLast = null;
    bandSt = null;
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
    backing.stop();
    backing.stopPreview(); // 재생 중에 찍은 목표음 미리 듣기도
    queue = [];
    lickQueue = [];
    lickShown = -1;
    lickCycle = -1;
    markLickStrip();
    renderLickMeta(); // 연습 흐름 글을 '재생 전' 글로
    document.body.classList.remove('is-playing');
    $('playText').textContent = '시작';
    setBeat(-1);
    $('status').textContent = '';
    board.setSoon(false);
    if (isLine()) { renderLineTools(); renderStep(sel); } else renderStep(mod(viewK, cycleLen()));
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
    const canRange = isLine() && !!rangeSpan();
    if (S.repeat === 'range' && !canRange) S.repeat = 'all';
    $('repeatSeg').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.repeat === S.repeat));
      if (b.dataset.repeat === 'range') {
        b.hidden = !isLine();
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
      if (isLine() && S.targetSound && s.target && !(soloOn() && S.soloSound)) backing.guide(t, Math.min(dur, 2 * spb), heard(s.target.midi), S.targetVol);
    }
    const lk = melodyNow();
    if (lk) scheduleLick(lk, s, info, t, spb, cyc); // 라인(학습) · 솔로(작곡): 이 박에서 시작하는 음
    queue.push({ t, k, info });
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
        lickMoved = true;
        const lk = lickNow();
        const n = lk && lk.def.placed ? lk.notes[e.i] : null;
        if (n && n.pid) lickHeard.add(n.pid);
      } else if (lickShown === e.i) { lickShown = -1; lickNext = e.i + 1; lickMoved = true; }
    }
    if (lickMoved) { renderBoard(viewK); markLickStrip(); }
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
      $('status').textContent = `카운트인 ${ev.count}`;
      return;
    }
    if (ev.info.beatInSlot === 0 || $('status').textContent.startsWith('카운트인')) $('status').textContent = '';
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
      } else if (soloOn()) markLickStrip();
    }
    setBeat(ev.info.beatInBar);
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
    if ((PE && PE.isOpen) || (PK && PK.isOpen) || (DE && DE.isOpen) || $('settingsDlg').open || $('soTabDlg').open) return; // 창이 열려 있으면 창이 처리한다
    const t = e.target;
    const field = t.closest && t.closest('input, select, textarea');
    if (e.key === 'Escape' && isLine() && !field && !range && atEnd() && pendingNotes.length) { e.preventDefault(); clearPending(); return; }
    if (e.key === 'Escape' && isLine() && range && !field) { e.preventDefault(); setRange(null); ltStatus('범위를 풀었어요.'); return; }
    const mod2 = e.ctrlKey || e.metaKey;
    if (lkEdit && isLearn() && !field && !mod2 && !e.altKey && e.key === 'Backspace') { e.preventDefault(); editAct('back'); return; } // 내 라인 적기: 마지막 음 지우기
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
    if (e.code === 'KeyB' && !e.shiftKey) {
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
  syncLick(); // 지난번에 켠 라인: 곡이 아직 그 진행이면 그대로
  renderAll();
  learnEnsure(); // 학습으로 열었는데 곡이 코스 라인이 아니면 코스의 지금 라인을
  keepSong();
  try { const m = sessionStorage.getItem(BK_NOTICE); if (m) { sessionStorage.removeItem(BK_NOTICE); startNotice = m; } } catch (e) { /* 없으면 그만 */ }
  if (startNotice) notice(startNotice, 0);
  openSongLink(); // 링크로 받은 곡 (#song=…)
  window.TT.app = { get S() { return S; }, get song() { return song; }, get range() { return range; }, get viewK() { return viewK; }, get sel() { return sel; }, get playing() { return playing; }, get lkEdit() { return lkEdit; } }; // 점검용
})();
