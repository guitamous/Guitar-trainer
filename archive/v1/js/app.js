/*
 * app.js — 화면과 재생 제어
 *  - 언제 목표음을 보여주고 반주를 울릴지 정한다 (목표음을 고르는 건 engine.js)
 *  - 멈춘 상태에서는 ← → 로 코드를 한 칸씩 넘기며 자기 템포로 연습할 수 있다
 */
(function () {
  'use strict';
  const { theory: TH, fretboard: FB, positions: POS, engine: EN, audio: AU, coach: CO, Fretboard } = window.TT;
  const PE = window.TT.ProgEditor;
  const DR = window.TT.drums;
  const DE = window.TT.DrumEditor;
  const EX = window.TT.Explore;
  const LIB = window.TT.progLibrary;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- 설정 ----------
  // 진행(S.prog)은 따로 다룬다: { source: 'preset'|'saved'|'custom', id, name, text, key: { pc, mode } }
  const DEFAULTS = {
    position: '5', stringTop: 1, stringBottom: 6, move: 'fixed', outside: false, bpm: 80,
    chords: true, bass: true, click: true, guide: false, volume: 0.8,
    preview: true, showSet: 'scale', labelMode: 'degree',
    genMode: 'coach', // 처음에는 코치(1단계 가이드톤 착지)로 시작한다. 저장해 둔 방식이 있으면 그대로
    guideWeight: EN.DEFAULTS.guideWeight,
    closeWeight: EN.DEFAULTS.closeWeight,
    temperature: EN.DEFAULTS.temperature,
    maxRepeat: EN.DEFAULTS.maxRepeat,
    maxLeap: EN.DEFAULTS.maxLeap,
    ruleTones: EN.DEFAULTS.ruleTones.slice(),
    ruleMotions: EN.DEFAULTS.ruleMotions.slice(),
    ruleLoops: EN.DEFAULTS.ruleLoops,
    coachStage: EN.DEFAULTS.coachStage,
    coachBars: EN.DEFAULTS.coachBars,
    // 드럼머신 (drums.js): 패턴은 기본 패턴 id, 'mine:<id>'(내 패턴), 'custom'(편집한 패턴 S.drumCustom)
    drums: false, drumPattern: 'swing', drumSwing: 64, drumFill: '8', drumComp: true, drumHuman: true, drumVolume: 0.7,
  };
  const STORE = 'chordtone-target/v1';
  const S = (() => {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(STORE) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  })();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* 저장할 수 없는 환경 */ } };
  // 저장된 규칙 설정 다듬기: 모르는 값은 빼고 정해진 순서로, 비면 기본값
  const LIST_IDS = { ruleTones: EN.RULE_TONES.map((t) => t.id), ruleMotions: EN.RULE_MOTIONS.map((m) => m.id) };
  Object.keys(LIST_IDS).forEach((k) => {
    const got = Array.isArray(S[k]) ? LIST_IDS[k].filter((id) => S[k].includes(id)) : [];
    S[k] = got.length ? got : DEFAULTS[k].slice();
  });
  if (!['random', 'rule', 'coach', 'melody'].includes(S.genMode)) S.genMode = DEFAULTS.genMode;
  if (![1, 2, 4].includes(Number(S.ruleLoops))) S.ruleLoops = DEFAULTS.ruleLoops;
  if (S.coachStage !== 'all' && !CO.STAGES.some((s) => s.id === S.coachStage)) S.coachStage = DEFAULTS.coachStage;
  if (!CO.BAR_CHOICES.includes(Number(S.coachBars))) S.coachBars = DEFAULTS.coachBars;
  ['stringTop', 'stringBottom'].forEach((k) => { if (![1, 2, 3, 4, 5, 6].includes(Number(S[k]))) S[k] = DEFAULTS[k]; });
  if (!['scale', 'chord', 'none'].includes(S.showSet)) S.showSet = DEFAULTS.showSet;
  if (![3, 5, 7, 12, 0].includes(Number(S.maxLeap))) S.maxLeap = DEFAULTS.maxLeap;
  const clampNum = (v, lo, hi, def, int) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, int ? Math.round(n) : n)) : def; };
  S.bpm = clampNum(S.bpm, 40, 220, DEFAULTS.bpm, true);
  S.volume = clampNum(S.volume, 0, 1, DEFAULTS.volume);
  S.guideWeight = clampNum(S.guideWeight, 0, 4, DEFAULTS.guideWeight);
  S.closeWeight = clampNum(S.closeWeight, 0, 2, DEFAULTS.closeWeight);
  S.temperature = clampNum(S.temperature, 0.2, 2, DEFAULTS.temperature);
  S.maxRepeat = clampNum(S.maxRepeat, 1, 4, DEFAULTS.maxRepeat, true);
  S.position = String(S.position);
  if (S.position !== 'all' && !(/^\d+$/.test(S.position) && Number(S.position) <= POS.MAX_START)) S.position = DEFAULTS.position;
  if (!['fixed', 'up', 'random'].includes(S.move)) S.move = DEFAULTS.move;
  if (!['degree', 'note'].includes(S.labelMode)) S.labelMode = DEFAULTS.labelMode;
  ['chords', 'bass', 'click', 'guide', 'preview', 'outside', 'drums', 'drumComp', 'drumHuman'].forEach((k) => { if (typeof S[k] !== 'boolean') S[k] = DEFAULTS[k]; });
  S.drumSwing = clampNum(S.drumSwing, 50, 75, DEFAULTS.drumSwing, true);
  S.drumVolume = clampNum(S.drumVolume, 0, 1, DEFAULTS.drumVolume);
  if (!DR.FILLS.includes(S.drumFill)) S.drumFill = DEFAULTS.drumFill;
  S.drumCustom = S.drumCustom ? DR.normalize(S.drumCustom) : null;
  if (typeof S.drumPattern !== 'string') S.drumPattern = DEFAULTS.drumPattern;
  delete S.showAll; // 예전 '범위 안 코드톤 모두 보기' → '보여 줄 음'

  // ---------- 진행 ----------
  // 프리셋은 키를 바꾸면 도수로 다시 만들고, 직접 만든·저장한 진행은 조옮김한다
  // 탐구에서 만든 진행은 멜로디(melody: 코드마다 음이름 하나, 'C#' 식)를 함께 가진다
  const keyLabel = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? ' 마이너' : '');
  function presetProg(id, pc) {
    const b = TH.buildPreset(id, pc);
    return { source: 'preset', id: b.preset.id, name: b.preset.name, text: TH.progressionText(b.slots), key: { pc: TH.mod(pc, 12), mode: b.preset.mode } };
  }
  // 멜로디가 진행과 맞으면(음이름을 다 읽고 코드 수와 같으면) 그대로, 아니면 null
  function cleanMelody(melody, text) {
    if (!Array.isArray(melody) || !melody.length || !melody.every((n) => typeof n === 'string' && TH.readNote(n))) return null;
    const r = TH.parseProgression(text);
    return !r.errors.length && r.slots.length === melody.length ? melody.slice() : null;
  }
  const transposeMelody = (melody, from, to) => melody && melody.map((n) => TH.spellText(TH.transposeSpell(TH.readNote(n), from, to), false));
  // 저장해 둔 지금 진행을 다듬는다. 예전 설정(preset·key·custom)도 읽어서 옮긴다
  function initialProg(st) {
    const p = st.prog;
    const okKey = (k) => k && Number.isInteger(k.pc) && k.pc >= 0 && k.pc < 12;
    if (p && typeof p.text === 'string' && okKey(p.key)) {
      if (p.source === 'preset' && TH.PRESETS.some((x) => x.id === p.id)) return presetProg(p.id, p.key.pc);
      if (['saved', 'custom'].includes(p.source) && !TH.parseProgression(p.text).errors.length) {
        return {
          source: p.source, id: p.id || null, name: String(p.name || '편집한 진행'), text: p.text,
          key: { pc: p.key.pc, mode: p.key.mode === 'minor' ? 'minor' : 'major' }, melody: cleanMelody(p.melody, p.text),
        };
      }
      if (p.source === 'custom') st.lostText = p.text;
    }
    if (st.preset === 'custom' && typeof st.custom === 'string') {
      const r = TH.parseProgression(st.custom);
      if (!r.errors.length) return { source: 'custom', id: null, name: '직접 입력한 진행', text: TH.progressionText(r.slots), key: { pc: 0, mode: 'major' } };
      st.lostText = st.custom;
    }
    return presetProg(TH.PRESETS.some((x) => x.id === st.preset) ? st.preset : 'ii-v-i', Number(st.key) || 0);
  }
  S.prog = initialProg(S);
  if (!['random', 'rule', 'coach'].includes(S.lastMode)) S.lastMode = S.genMode === 'melody' ? 'random' : S.genMode;
  if (S.genMode === 'melody' && !S.prog.melody) S.genMode = S.lastMode;
  // 마지막으로 편집한(또는 탐구에서 만든) 진행: 프리셋을 골라도 '편집한 진행'으로 남겨 다시 고를 수 있게
  S.customProg = (() => {
    const c = S.prog.source === 'custom' ? S.prog : S.customProg;
    const okKey = c && c.key && Number.isInteger(c.key.pc) && c.key.pc >= 0 && c.key.pc < 12;
    if (!okKey || typeof c.text !== 'string' || TH.parseProgression(c.text).errors.length) return null;
    return { source: 'custom', id: null, name: String(c.name || '편집한 진행'), text: c.text, key: { pc: c.key.pc, mode: c.key.mode === 'minor' ? 'minor' : 'major' }, melody: cleanMelody(c.melody, c.text) };
  })();
  delete S.preset;
  delete S.key;
  delete S.custom;

  // ---------- 상태 ----------
  const board = new Fretboard($('board'));
  const backing = new AU.Backing();
  let prog = null;      // 진행 { slots, label }
  let eng = null;       // 목표음 엔진
  let timeline = null;  // 박 단위 시간표
  let viewK = 0;        // 화면에 보이는 코드 번호 (반복을 이어서 센 번호)
  let sheetLoop = -1;
  let playing = false;
  let sched = null;
  let queue = [];       // 소리와 맞춰 화면을 바꿀 이벤트
  const newSeed = () => (Math.random() * 4294967296) >>> 0;
  const engineParams = () => ({
    mode: S.genMode,
    guideWeight: S.guideWeight, closeWeight: S.closeWeight, temperature: S.temperature, maxRepeat: S.maxRepeat, maxLeap: S.maxLeap,
    ruleTones: S.ruleTones, ruleMotions: S.ruleMotions, ruleLoops: S.ruleLoops,
    coachStage: S.coachStage, coachBars: S.coachBars,
  });
  const isRule = () => S.genMode === 'rule';
  const isCoach = () => S.genMode === 'coach';
  const isMelody = () => S.genMode === 'melody';
  // 방식 바꾸기. 멜로디가 아닌 방식은 기억해 두었다가 멜로디 방식에서 나올 때 돌아간다
  function setMode(mode) {
    if (!['random', 'rule', 'coach', 'melody'].includes(mode)) mode = 'random';
    if (mode !== 'melody') S.lastMode = mode;
    S.genMode = mode;
  }
  // 엔진에 넘길 멜로디: [{ pc }] (진행에 멜로디가 없으면 null)
  const melodyNotes = () => (S.prog.melody ? S.prog.melody.map((n) => ({ pc: TH.pcOf(TH.readNote(n)) })) : null);

  // ---------- 설정 폼 ----------
  // ---------- 드럼 ----------
  // 지금 칠 드럼 패턴 (박마다 읽으니 바뀔 때만 다시 찾아 둔다)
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
  function fillDrumSelect() {
    const mine = DR.library.list();
    let html = '<optgroup label="기본 패턴">' + DR.PRESETS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('') + '</optgroup>';
    if (mine.length) html += '<optgroup label="내 패턴">' + mine.map((p) => `<option value="mine:${esc(p.id)}">${esc(p.name)}</option>`).join('') + '</optgroup>';
    if (S.drumCustom) html += `<optgroup label="편집한 패턴"><option value="custom">${esc(S.drumCustom.name)}</option></optgroup>`;
    $('drumPattern').innerHTML = html;
    refreshDrumPattern();
    $('drumPattern').value = S.drumPattern;
  }
  const swingText = (v) => (v <= 50 ? '스트레이트' : `${v}%${v === 67 ? ' (셋잇단)' : ''}`);

  function fillSelects() {
    fillDrumSelect();
    $('position').innerHTML = '<option value="all">전체 지판</option>'
      + Array.from({ length: POS.MAX_START + 1 }, (_, s) => `<option value="${s}">${POS.windowAt(s).label}</option>`).join('');
    $('coachStage').innerHTML = `<option value="all">${CO.STAGES.length}단계 차례로 (안정 → 불안정)</option>`
      + CO.STAGES.map((s, i) => `<option value="${s.id}">${i + 1}. ${s.name}만</option>`).join('');
    const strings = [1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}">${n}번줄${n === 1 ? '(가는)' : n === 6 ? '(굵은)' : ''}</option>`).join('');
    $('stringTop').innerHTML = strings;
    $('stringBottom').innerHTML = strings;
  }
  const positionNow = () => POS.fromSetting(S.position, [S.stringTop, S.stringBottom]);
  // 진행 칸: 고르기(프리셋·내 진행·편집한 진행), 키(조옮김), 한 줄 요약
  function renderProgPanel() {
    const saved = LIB.list();
    if (S.prog.source === 'saved' && !saved.some((x) => x.id === S.prog.id)) S.prog = S.customProg = Object.assign({}, S.prog, { source: 'custom', id: null });
    let html = '<optgroup label="프리셋">' + TH.PRESETS.map((p) => `<option value="preset:${p.id}">${esc(p.name)}</option>`).join('') + '</optgroup>';
    if (saved.length) html += '<optgroup label="내 진행">' + saved.map((x) => `<option value="saved:${esc(x.id)}">${esc(x.name)}</option>`).join('') + '</optgroup>';
    if (S.customProg) html += `<optgroup label="편집한 진행"><option value="custom">${esc(S.customProg.name)}</option></optgroup>`;
    $('progSelect').innerHTML = html;
    $('progSelect').value = S.prog.source === 'custom' ? 'custom' : `${S.prog.source}:${S.prog.id}`;
    const minor = S.prog.key.mode === 'minor';
    $('key').innerHTML = (minor ? TH.MINOR_KEY_NAMES : TH.MAJOR_KEY_NAMES)
      .map((n, pc) => `<option value="${pc}">${TH.pretty(n)}${minor ? ' 마이너' : ''}</option>`).join('');
    $('key').value = String(S.prog.key.pc);
    const r = TH.parseProgression(S.prog.text);
    const shown = r.slots.slice(0, 6).map((s) => s.chord.symbol).join(' ') + (r.slots.length > 6 ? ' …' : '');
    $('progInfo').textContent = `${r.barCount}마디 · ${shown}${S.prog.melody ? ' · 멜로디 있음' : ''}`;
  }
  // 진행 바꾸기: 저장하고 다시 만든다 (재생 중이면 지금 마디에서 이어서)
  // 멜로디가 없는 진행으로 바꾸면 멜로디 방식은 무작위로 돌아간다
  function setProg(p) {
    const r = TH.parseProgression(p.text);
    if (r.errors.length || !r.slots.length) { // 읽을 수 없는 진행(예전 규칙으로 저장한 진행 등)이면 지금 진행을 그대로 둔다
      $('progError').textContent = `‘${p.name}’을(를) 읽지 못해서 바꾸지 않았어요.\n` + (r.errors.length ? r.errors : ['코드가 없어요.']).join('\n');
      renderProgPanel();
      return false;
    }
    S.prog = Object.assign({}, p, { melody: cleanMelody(p.melody, p.text) });
    if (S.prog.source === 'custom') S.customProg = S.prog;
    delete S.lostText;
    if (isMelody() && !S.prog.melody) setMode(S.lastMode);
    save();
    renderProgPanel();
    syncMode();
    return restart();
  }
  $('progSelect').addEventListener('change', () => {
    const v = $('progSelect').value;
    if (v.startsWith('preset:')) setProg(presetProg(v.slice(7), S.prog.key.pc));
    else if (v.startsWith('saved:')) {
      const e = LIB.get(v.slice(6));
      if (e) setProg({ source: 'saved', id: e.id, name: e.name, text: e.text, key: e.key, melody: e.melody });
    } else if (v === 'custom' && S.customProg) setProg(S.customProg);
  });
  $('key').addEventListener('change', () => {
    const pc = Number($('key').value);
    const p = S.prog;
    if (p.source === 'preset') { setProg(presetProg(p.id, pc)); return; }
    const to = { pc, mode: p.key.mode };
    const text = TH.transposeText(p.text, p.key, to);
    if (text) setProg(Object.assign({}, p, { text, key: to, melody: transposeMelody(p.melody, p.key, to) }));
  });
  // 편집 창: 멜로디는 초안이 들고 다닌다 (조옮김·칸 지우기·되돌리기·저장에 함께). 적용하면 초안의 멜로디를 그대로
  $('editProg').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    // 지금 고른 내 진행: 편집 창에서 같은 이름으로 덮어쓰고 닫으면(적용 없이) 새 내용으로. 조옮김만 해 둔 건 그대로 둔다
    const before = S.prog.source === 'saved' ? LIB.get(S.prog.id) : null;
    PE.open({ name: S.prog.name, text: S.prog.text, key: S.prog.key, melody: S.prog.melody, origin: { type: S.prog.source, id: S.prog.id } }, {
      onApply: (res) => setProg(res.origin.type === 'preset'
        ? presetProg(res.origin.id, res.key.pc)
        : { source: res.origin.type, id: res.origin.id || null, name: res.name, text: res.text, key: res.key, melody: res.melody }),
      onClose: () => reloadIfSavedChanged(before), // 내 진행을 저장·삭제했을 수 있다
    });
  });
  // 드럼머신: 지금 패턴을 고쳐서 적용하면 '편집한 패턴'으로 드럼을 켠다. 미리 듣기와 연습 재생이 겹치지 않게 재생은 멈춘다
  $('openDrums').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    if (playing || starting) stop();
    DE.open({
      pattern: drumPat, bpm: S.bpm, volume: S.drumVolume, getBacking: () => backing,
      onApply: (p) => {
        // 내 패턴에 저장한 그대로면 그 패턴을 고르고, 고친 게 있으면 '편집한 패턴'으로
        const saved = DR.library.get(p.id);
        if (saved && JSON.stringify(DR.normalize(saved)) === JSON.stringify(p)) S.drumPattern = `mine:${p.id}`;
        else { S.drumCustom = p; S.drumPattern = 'custom'; }
        S.drumSwing = Math.round(p.swing * 100);
        if (!S.drums) {
          S.drums = true;
          if (S.click) { S.click = false; $('drumNote').textContent = '드럼을 켜서 메트로놈은 껐어요. 다시 켤 수 있어요.'; }
        }
        save();
        fillDrumSelect();
        syncForm();
      },
      onClose: () => { fillDrumSelect(); updateEnabled(); }, // 내 패턴을 저장했을 수 있다
    });
  });
  // 탐구: 지금 진행의 키와 연습 범위로 연다. 들어 보기와 연습 재생이 겹치지 않게 재생은 멈춘다
  $('openExplore').addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur();
    if (playing || starting) stop();
    const before = S.prog.source === 'saved' ? LIB.get(S.prog.id) : null;
    EX.open({
      key: S.prog.key, position: positionNow(), bpm: S.bpm, volume: S.volume, getBacking: () => backing,
      prog: S.prog.melody ? { text: S.prog.text, key: S.prog.key, melody: S.prog.melody } : null,
      onUse: (res) => {
        if (res.useMelody) setMode('melody'); // 만든 멜로디를 목표음으로
        else if (isMelody()) setMode(S.lastMode);
        setProg({ source: 'custom', id: null, name: res.name, text: res.text, key: res.key, melody: res.melody });
      },
      onClose: () => reloadIfSavedChanged(before),
    });
  });
  // 지금 고른 내 진행이 창(편집·탐구)에서 같은 이름으로 덮어써졌으면 새 내용으로, 아니면 목록만 다시
  function reloadIfSavedChanged(before) {
    const now = before && LIB.get(before.id);
    if (now && now.updated !== before.updated && S.prog.source === 'saved' && S.prog.id === now.id) {
      setProg({ source: 'saved', id: now.id, name: now.name, text: now.text, key: now.key, melody: now.melody });
      return;
    }
    renderProgPanel();
  }
  function syncForm() {
    Object.keys(DEFAULTS).forEach((k) => {
      const el = $(k);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!S[k];
      else el.value = String(S[k]);
    });
    document.querySelectorAll('input[name="labelMode"]').forEach((r) => { r.checked = r.value === S.labelMode; });
    document.querySelectorAll('input[name="genMode"]').forEach((r) => { r.checked = r.value === S.genMode; });
    Object.keys(LIST_IDS).forEach((k) => {
      document.querySelectorAll(`input[name="${k}"]`).forEach((c) => { c.checked = S[k].includes(c.value); });
    });
    updateOutputs();
    renderMelodyInfo();
    updateEnabled();
  }
  function updateOutputs() {
    $('bpmOut').textContent = `${S.bpm} BPM`;
    $('volumeOut').textContent = `${Math.round(S.volume * 100)}%`;
    $('drumSwingOut').textContent = swingText(S.drumSwing);
    $('drumVolumeOut').textContent = `${Math.round(S.drumVolume * 100)}%`;
    $('maxRepeatOut').textContent = `${S.maxRepeat}번까지`;
    scheduleOutcomes();
    ['bpm', 'volume', 'maxRepeat', 'drumSwing', 'drumVolume'].forEach((id) => $(id).setAttribute('aria-valuetext', $(id + 'Out').textContent));
    renderRuleCount();
    renderCoachPlan();
  }
  /* 무작위 방식 슬라이더 옆에는 가중치 숫자(2.0 같은) 대신 그 설정으로 지금 진행·범위에서 실제로 뽑아 본 결과를 보여 준다
   *  가이드톤 비중 → 목표음 가운데 가이드톤 비율, 가까운 음 선호 → 한 번에 평균 몇 반음 움직이는지,
   *  다양성 → 같은 코드 자리에서 8바퀴 동안 평균 몇 가지 음이 나오는지. 난수 씨앗을 고정해서 같은 설정이면 같은 결과 */
  let outcomeTimer = 0;
  function measureRandom() {
    const params = Object.assign(engineParams(), { mode: 'random' });
    const slots = prog.slots;
    const loops = 8;
    let guide = 0;
    let total = 0;
    let leapSum = 0;
    let leaps = 0;
    let kinds = 0;
    let places = 0;
    [11, 22, 33, 44, 55, 66].forEach((seed) => { // 씨앗 여섯 개: 슬라이더를 조금 움직였을 때 숫자가 거꾸로 흔들리지 않을 만큼
      const e = new EN.TargetEngine({ slots, position: positionNow(), moveMode: 'fixed', params, seed, key: S.prog.key });
      const bySlot = slots.map(() => new Set());
      let prev = null;
      for (let k = 0; k < slots.length * loops; k++) {
        const t = e.get(k).target;
        total++;
        if (t.tone.guide) guide++;
        if (prev != null) { leapSum += Math.abs(t.midi - prev); leaps++; }
        prev = t.midi;
        bySlot[k % slots.length].add(t.midi);
      }
      bySlot.forEach((set) => { kinds += set.size; places++; });
    });
    return { guide: Math.round((100 * guide) / total), leap: leaps ? leapSum / leaps : 0, kinds: kinds / places };
  }
  function renderOutcomes() {
    if (!prog || !eng || S.genMode !== 'random') return;
    const m = measureRandom();
    $('guideWeightOut').textContent = `가이드톤 ${m.guide}%`;
    $('closeWeightOut').textContent = `평균 ${m.leap.toFixed(1)}반음`;
    $('temperatureOut').textContent = `자리마다 ${m.kinds.toFixed(1)}가지`;
    $('guideWeight').setAttribute('aria-valuetext', `목표음의 ${m.guide}%가 가이드톤`);
    $('closeWeight').setAttribute('aria-valuetext', `한 번에 평균 ${m.leap.toFixed(1)}반음 이동`);
    $('temperature').setAttribute('aria-valuetext', `같은 코드 자리에서 8바퀴 동안 평균 ${m.kinds.toFixed(1)}가지 음`);
  }
  // 슬라이더를 끄는 동안 매번 계산하지 않게 잠깐 멈췄을 때 한 번
  function scheduleOutcomes() { clearTimeout(outcomeTimer); outcomeTimer = setTimeout(renderOutcomes, 90); }
  const levelDots = (n) => '●'.repeat(n) + '○'.repeat(5 - n);
  // 코치: 단계 목록과 한 바퀴 길이
  function renderCoachPlan() {
    const fixed = CO.STAGES.find((s) => s.id === S.coachStage);
    const items = CO.STAGES.map((s, i) => `<li${fixed && fixed !== s ? ' class="rc-off"' : ''}>`
      + `<span class="rc-n">${i + 1}</span>${s.name}<span class="rc-level" title="불안정한 정도 ${s.level}/5">${levelDots(s.level)}</span></li>`).join('');
    $('coachPlan').innerHTML = '<p class="rc-total">뼈대 <b>가이드톤 라인</b> + 단계마다 바뀌는 재료</p>'
      + `<ol class="rc-order">${items}</ol>`
      + `<p class="rc-loop">${fixed
        ? `‘${fixed.name}’ 단계만 계속 연습해요.`
        : `${S.coachBars}마디씩 ${CO.STAGES.length}단계, ${S.coachBars * CO.STAGES.length}마디마다 처음으로 돌아가요.`}</p>`;
  }
  // 규칙 방식: 고른 쓸 음 × 움직임 = 경우의 수와 도는 차례
  function renderRuleCount() {
    const cases = EN.ruleCases(engineParams());
    const nt = S.ruleTones.length;
    const nm = S.ruleMotions.length;
    if (cases.length === 1) {
      $('ruleCount').innerHTML = `<p class="rc-total">경우 1가지: <b>${cases[0].label}</b></p><p class="rc-loop">이 규칙을 계속 이어 가요.</p>`;
      return;
    }
    const order = cases.length <= 8
      ? cases.map((c, i) => `<li><span class="rc-n">${i + 1}</span>${c.label}</li>`).join('')
      : `<li><span class="rc-n">1</span>${cases[0].label}</li><li class="rc-more">…</li><li><span class="rc-n">${cases.length}</span>${cases[cases.length - 1].label}</li>`;
    $('ruleCount').innerHTML = `<p class="rc-total">경우의 수 ${nt} × ${nm} = <b>${cases.length}가지</b></p>`
      + `<ol class="rc-order">${order}</ol>`
      + `<p class="rc-loop">${S.ruleLoops}바퀴씩 차례로 돌고, ${cases.length * S.ruleLoops}바퀴마다 처음으로 돌아가요.</p>`;
  }
  // 멜로디 방식: 진행에 멜로디가 있을 때만 고를 수 있다
  function renderMelodyInfo() {
    const m = S.prog.melody;
    $('melodyInfo').innerHTML = m
      ? `<p class="rc-total">탐구에서 만든 멜로디 <b>${m.length}음</b></p><p class="rc-loop">${m.map((n) => esc(TH.spellText(TH.readNote(n)))).join(' · ')}</p>`
      : '<p class="rc-loop">이 진행에는 멜로디가 없어요.</p>';
  }
  function syncMode() {
    document.querySelectorAll('input[name="genMode"]').forEach((r) => { r.checked = r.value === S.genMode; });
    renderMelodyInfo();
    updateEnabled();
  }
  function updateEnabled() {
    document.body.classList.toggle('is-rule', isRule());
    document.body.classList.toggle('is-coach', isCoach());
    document.body.classList.toggle('is-melody', isMelody());
    document.querySelector('input[name="genMode"][value="melody"]').disabled = !S.prog.melody;
    $('melodyWhy').hidden = !!S.prog.melody;
    $('melodyModeLabel').title = S.prog.melody ? '탐구에서 만든 멜로디를 그대로 목표음으로' : '탐구 창에서 만든 진행(멜로디가 있는 진행)에서 고를 수 있어요';
    $('move').disabled = S.position === 'all';
    $('rerollBtn').disabled = S.genMode !== 'random'; // 규칙·코치 방식은 목표음이 정해져 있다
    $('ruleLoops').disabled = S.ruleTones.length * S.ruleMotions.length < 2;
    // 드럼: 스윙은 스윙 패턴에만, 변주는 변주를 쓰는 패턴(스윙·투필)에만
    $('drumSwing').disabled = !drumPat || drumPat.feel !== 'swing';
    $('drumComp').disabled = !drumPat || !drumPat.comp;
  }

  const STRUCTURAL = ['position', 'stringTop', 'stringBottom', 'move'];
  const RANDOM_KEYS = ['guideWeight', 'closeWeight', 'temperature', 'maxRepeat', 'maxLeap'];
  const RULE_KEYS = ['ruleTones', 'ruleMotions', 'ruleLoops', 'maxRepeat', 'maxLeap'];
  const COACH_KEYS = ['coachStage', 'coachBars', 'maxRepeat', 'maxLeap'];
  const ENGINE_KEYS = ['genMode', 'guideWeight', 'closeWeight', 'temperature', 'maxRepeat', 'maxLeap', 'ruleTones', 'ruleMotions', 'ruleLoops', 'coachStage', 'coachBars'];
  const VIEW_KEYS = ['preview', 'showSet', 'outside', 'labelMode'];
  const NAMED_KEYS = ['labelMode', 'genMode', 'ruleTones', 'ruleMotions']; // id 대신 name으로 묶인 입력

  function onSetting(e) {
    const el = e.target;
    const key = NAMED_KEYS.includes(el.name) ? el.name : el.id;
    if (!(key in DEFAULTS)) return;
    const discrete = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio';
    if (e.type === 'input' && discrete) return; // 선택형은 change에서 한 번만 처리
    let value;
    if (key in LIST_IDS) { // 여러 개 고르는 칩: 하나는 꼭 남겨 둔다
      value = Array.from(document.querySelectorAll(`input[name="${key}"]:checked`), (c) => c.value);
      if (!value.length) { el.checked = true; return; }
    } else {
      value = el.type === 'checkbox' ? el.checked : el.value;
      if (typeof DEFAULTS[key] === 'number') value = Number(value);
    }
    if (JSON.stringify(S[key]) === JSON.stringify(value)) return;
    S[key] = value;
    if (key === 'genMode' && value !== 'melody') S.lastMode = value;
    if (key === 'drumPattern') { refreshDrumPattern(); if (drumPat.feel === 'swing') S.drumSwing = Math.round(drumPat.swing * 100); $('drumSwing').value = String(S.drumSwing); }
    $('drumNote').textContent = '';
    if (key === 'drums' && value && S.click) { // 드럼을 켜면 메트로놈은 끈다 (겹치지 않게)
      S.click = false;
      $('click').checked = false;
      $('drumNote').textContent = '드럼을 켜서 메트로놈은 껐어요. 다시 켤 수 있어요.';
    }
    save();
    updateOutputs();
    updateEnabled();

    if (STRUCTURAL.includes(key)) { restart(); return; }
    if (ENGINE_KEYS.includes(key)) { eng.setParams(engineParams(), playing ? viewK + 2 : 0); refresh(); return; }
    if (VIEW_KEYS.includes(key)) { renderStep(viewK); return; }
    if (key === 'volume') backing.setVolume(S.volume);
  }
  $('settings').addEventListener('input', onSetting);
  $('settings').addEventListener('change', onSetting);
  $('settings').addEventListener('submit', (e) => e.preventDefault());
  $('engineReset').addEventListener('click', () => { // 보고 있는 방식의 설정만 되돌린다
    (isRule() ? RULE_KEYS : isCoach() ? COACH_KEYS : RANDOM_KEYS).forEach((k) => { S[k] = Array.isArray(DEFAULTS[k]) ? DEFAULTS[k].slice() : DEFAULTS[k]; });
    save();
    syncForm();
    eng.setParams(engineParams(), playing ? viewK + 2 : 0);
    refresh();
  });

  // ---------- 진행 만들기 ----------
  function buildProgression() {
    const r = TH.parseProgression(S.prog.text);
    r.label = `${S.prog.name} · ${keyLabel(S.prog.key)}`;
    return r;
  }
  function makeTimeline(slots) {
    const beats = [];
    const starts = [];
    slots.forEach((s, i) => {
      starts.push(beats.length);
      for (let b = 0; b < s.beats; b++) beats.push({ slot: i, beatInSlot: b, beatInBar: beats.length % 4 });
    });
    return { beats, starts, perLoop: beats.length };
  }
  // 진행·포지션을 새로 만든다. 읽을 수 없는 진행이면 지금 진행을 그대로 두고 false.
  // 재생 중이면 멈췄다가 지금 마디(같은 번호의 마디)에서 카운트인 없이 바로 이어서 친다
  function restart() {
    const r = buildProgression();
    $('progError').textContent = r.errors.join('\n');
    if (r.errors.length || !r.slots.length) return false;
    const was = playing;
    const bar = prog ? prog.slots[viewK % prog.slots.length].bar : 0;
    if (playing) stop();
    prog = r;
    timeline = makeTimeline(prog.slots);
    eng = new EN.TargetEngine({
      slots: prog.slots, position: positionNow(), moveMode: S.move,
      params: engineParams(), seed: newSeed(), key: S.prog.key, melody: melodyNotes(),
    });
    const at = Math.min(bar, r.barCount - 1);
    viewK = Math.max(0, r.slots.findIndex((s) => s.bar >= at));
    sheetLoop = -1;
    renderStep(viewK);
    if (was) play({ countIn: false });
    scheduleOutcomes();
    return true;
  }

  // ---------- 그리기 ----------
  function chordHTML(ch) {
    const r = ch.root;
    const acc = r.acc ? `<span class="acc">${r.acc > 0 ? '♯' : '♭'}</span>` : '';
    const q = ch.suffix ? `<span class="q">${TH.pretty(ch.suffix)}</span>` : '';
    const bass = ch.bass ? `<span class="bs">/${TH.spellText(ch.bass)}</span>` : '';
    return `<span class="cs"><span class="l">${r.letter}</span>${acc}${q}${bass}</span>`;
  }
  function noteHTML(c) {
    const sp = c.tone.spell;
    const acc = sp.acc ? `<span class="acc">${sp.acc > 0 ? '♯' : '♭'}</span>` : '';
    return `<span class="nt"><span class="l">${sp.letter}</span>${acc}<span class="o">${FB.octaveOf(c.midi, sp)}</span></span>`;
  }

  function renderStep(k) {
    const step = eng.get(k);
    const next = eng.get(k + 1);
    const t = step.target;
    viewK = k;

    $('chordNow').innerHTML = chordHTML(step.chord);
    $('targetNote').innerHTML = noteHTML(t);
    const deg = $('targetDeg');
    deg.textContent = t.tone.degree;
    deg.classList.toggle('guide', t.tone.guide);
    $('targetIvl').textContent = t.tone.guide ? `${t.tone.intervalName}, 가이드톤` : t.tone.intervalName;
    $('targetPlace').textContent = t.place;
    $('targetMotion').textContent = step.prevMidi == null ? '첫 목표음' : `앞 목표음에서 ${EN.motionText(step.prevMidi, t.midi)}${ruleEventText(step)}`;

    const view = CO.view(eng, k); // 코치 방식이 아니면 null
    // 어프로치·감싸기 단계는 다음 목표음을 향해 가는 연습이라 미리 보기를 꺼도 다음 목표음을 보여 준다
    const showNext = S.preview || !!(view && view.needsNext);
    $('nextChord').innerHTML = chordHTML(next.chord);
    $('nextTarget').innerHTML = showNext
      ? `${noteHTML(next.target)}<span class="deg sm${next.target.tone.guide ? ' guide' : ''}">${next.target.tone.degree}</span><span class="np">${next.target.place}</span>`
      : '<span class="np">미리 보기 꺼짐</span>';
    renderRule(step, next);
    renderCoach(view, showNext);

    board.render(Object.assign({
      position: step.position,
      target: t,
      preview: showNext ? next.target : null,
      labelMode: S.labelMode,
      stepKey: step.k,
    }, boardGuides(step, next, view, showNext)));
    keepBoardInView(step);

    $('context').textContent = `${prog.label}, ${step.position.label}`;
    const loop = Math.floor(k / prog.slots.length);
    if (loop !== sheetLoop) renderSheet(loop);
    markSheet(k);
    $('sheet').classList.toggle('hide-next', !showNext);    // 미리 보기를 끄면 다음 칸의 목표음도 가린다
    $('sheet').classList.toggle('hide-future', !S.preview); // 그 뒤 칸들은 미리 보기를 꺼 두면 늘 가린다
    $('loopCount').textContent = `${loop + 1}바퀴째`;
    if (!playing) $('srNow').textContent = `${step.chord.symbol}, 목표음 ${t.name} ${t.tone.degree}, ${t.place}`; // 멈춘 상태에서 넘길 때 읽어 주기
    if ($('inspector').open) renderInspector(step);
    $('prevBtn').disabled = playing || k === 0;
    $('nextBtn').disabled = playing;
  }

  /* 지판에 함께 그릴 가이드
   *  - 범위 안: 코치면 단계 재료, 아니면 '보여 줄 음'(키 기준 스케일 / 코드톤 / 없음)
   *  - 범위 밖(켰을 때): 같은 종류의 음을 흐린 점으로, 지금·다음 목표음과 같은 음의 다른 자리는 고리로 */
  const cellKey = (c) => `${c.string}-${c.fret}`;
  function boardGuides(step, next, view, showNext) {
    const t = step.target;
    const scale = CO.scaleFor(step.chord, next.chord, S.prog.key);
    const zone = CO.zoneCells(step);
    const materials = view ? view.materials
      : S.showSet === 'none' ? [] : CO.markCells(zone, scale, CO.WANT[S.showSet], (c) => c.string === t.string && c.fret === t.fret);
    if (!S.outside) return { materials };
    const inZone = new Set(zone.map(cellKey));
    const kinds = (view && CO.WANT[view.stage.material]) || (!view && CO.WANT[S.showSet]) || CO.WANT.chord;
    const outside = CO.markCells(CO.neckCells(0, FB.MAX_FRET), scale, kinds, (c) => inZone.has(cellKey(c)));
    const others = (n) => FB.placesOf(n.midi).filter((p) => cellKey(p) !== cellKey(n) && cellKey(p) !== cellKey(t));
    return { materials, outside, echoes: others(t), nextEchoes: showNext ? others(next.target) : [] };
  }

  // 규칙 방식: 범위 끝에 닿았을 때 움직임 설명에 덧붙이는 말
  function ruleEventText(step) {
    const r = step.rule;
    if (!r) return '';
    if (r.event === 'wrap') return r.dir > 0 ? ' · 맨 위라서 맨 아래부터 다시' : ' · 맨 아래라서 맨 위부터 다시';
    if (r.event === 'turn') return r.dir < 0 ? ' · 맨 위에 닿아서 이제 내려가요' : ' · 맨 아래에 닿아서 이제 올라가요';
    return '';
  }
  // 규칙 방식: 지금 경우(악보 줄 위)와 다음 바퀴에 바뀔 경우(다음 칸)
  function renderRule(step, next) {
    const r = step.rule;
    const bar = $('ruleBar');
    if (step.coach) { bar.innerHTML = ''; return; } // 코치 방식은 코치 카드가 대신 보여 준다
    if (step.melody) { // 멜로디 방식: 이 목표음이 지금 코드에서 무엇인지
      const t = step.melody.tone;
      bar.innerHTML = '<span class="rb-tag">멜로디</span><strong class="rb-name">탐구에서 만든 멜로디</strong>'
        + `<span class="rb-meta">${esc(t.name)} = ${esc(step.chord.symbol)}의 ${esc(t.degree)}${t.kind === 'tension' ? ' (텐션)' : t.kind === 'scale' ? ' (어보이드)' : t.kind === 'out' ? ' (스케일 밖)' : ''}</span>`
        + (step.melody.outside ? '<span class="rb-new">범위 밖 자리</span>' : step.melody.stretch ? '<span class="rb-new">1프렛 벌림</span>' : '');
      $('nextRule').textContent = '';
      return;
    }
    if (!r) { bar.innerHTML = ''; $('nextRule').textContent = ''; return; }
    const many = r.caseCount > 1;
    const fresh = many && r.loopInCase === 0 && step.loop > 0;
    bar.innerHTML = `<span class="rb-tag">규칙</span><strong class="rb-name">${r.label}</strong>`
      + (fresh ? '<span class="rb-new">새 경우</span>' : '')
      + (many ? `<span class="rb-meta">${r.caseCount}가지 중 ${r.caseIndex + 1}번째</span>` : '')
      + (many && r.loopsPerCase > 1 ? `<span class="rb-meta">${r.loopsPerCase}바퀴 중 ${r.loopInCase + 1}바퀴째</span>` : '')
      + (many ? `<span class="rb-next">다음 경우: ${r.next}</span>` : '');
    const change = next.rule && next.rule.caseIndex !== r.caseIndex;
    $('nextRule').textContent = change ? `다음 바퀴부터 ${next.rule.label}` : '';
  }

  // 코치: 지판 위 카드(이번 단계·할 일·범례·단계 진행)와 다음 칸의 단계 예고
  const LEGEND = {
    none: [],
    chord: [['chord', '코드톤']],
    tension: [['chord', '코드톤'], ['tension', '텐션']],
    scale: [['chord', '코드톤'], ['scale', '스케일 음(경과음)']],
    approach: [['approach', '어프로치: ↑ 반음 아래에서, ↓ 반음 위에서']],
    enclosure: [['approach', '감싸기: 1 위 스케일 음 → 2 아래 반음']],
  };
  function renderBoardLegend(view, showNext) {
    if (view) { $('boardLegend').innerHTML = ''; return; } // 코치 카드에 범례가 있다
    const items = [['target', '목표음(1박)']];
    if (showNext) items.push(['next', '다음 목표음']);
    if (S.showSet !== 'none') items.push(['chord', '코드톤']);
    if (S.showSet === 'scale') items.push(['tension', '텐션'], ['scale', '지나가는 음(어보이드)']);
    $('boardLegend').innerHTML = items.map(([cls, text]) => `<li class="lg-${cls}">${text}</li>`).join('');
  }
  function renderCoach(view, showNext) {
    const box = $('coach');
    renderBoardLegend(view, showNext);
    if (!view) { box.innerHTML = ''; return; }
    const st = view.stage;
    const scale = ['tension', 'scale'].includes(st.material)
      ? ` <span class="coach-scale">지금 스케일: ${view.scale.rootName} ${view.scale.name}</span>` : '';
    const legend = [['target', '목표음(1박)']].concat(showNext ? [['next', '다음 목표음']] : [], LEGEND[st.material])
      .map(([cls, text]) => `<li class="lg-${cls}">${text}</li>`).join('');
    const nextName = CO.STAGES[(view.index + 1) % view.count].name;
    const strip = view.fixed ? '' : '<ol class="coach-strip">' + CO.STAGES.map((s, i) => {
      const cls = i === view.index ? 'is-now' : i < view.index ? 'is-past' : '';
      const fill = i === view.index ? `<i style="width:${Math.round(((view.barInStage + 1) / view.stageBars) * 100)}%"></i>` : '';
      return `<li class="${cls}" title="${s.name}"><span class="cs-n">${i + 1}</span><span class="cs-name">${s.name}</span>${fill}</li>`;
    }).join('') + '</ol>';
    box.innerHTML = '<div class="coach-head">'
      + `<span class="coach-tag">코치 ${view.index + 1}/${view.count}</span>`
      + `<strong class="coach-name">${st.name}</strong>`
      + `<span class="coach-level" title="불안정한 정도 ${st.level}/5">불안정 ${levelDots(st.level)}</span>`
      + (view.fixed ? '' : `<span class="coach-bar">${view.stageBars}마디 중 ${view.barInStage + 1}마디째</span>`)
      + (view.fixed ? '' : `<span class="coach-next">다음 단계: ${nextName}</span>`)
      + '</div>'
      + `<p class="coach-how">${st.how}${scale}</p>`
      + `<ul class="coach-legend">${legend}</ul>`
      + strip;
    $('nextRule').textContent = view.nextStage ? `다음 마디부터 ${view.nextStage.name}` : '';
  }

  // 좁은 화면에서는 지판이 가로로 스크롤되니 연습 범위(전체 지판이면 목표음)가 보이게 맞춘다
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (eng) keepBoardInView(eng.get(viewK)); }, 150); });
  function keepBoardInView(step) {
    const box = $('boardScroll');
    if (box.scrollWidth <= box.clientWidth + 2) return;
    const fr = board.focusFraction(step.position, step.target);
    if (fr == null) return;
    const left = Math.max(0, fr * box.scrollWidth - box.clientWidth / 2);
    if (Math.abs(box.scrollLeft - left) > 4) box.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // 악보 줄: 마디마다 코드와 그 아래 목표음
  function renderSheet(loop) {
    sheetLoop = loop;
    const n = prog.slots.length;
    const base = loop * n;
    const bars = [];
    prog.slots.forEach((s, i) => { (bars[s.bar] = bars[s.bar] || []).push(i); });
    $('sheet').innerHTML = bars.filter(Boolean).map((idxs, b, arr) => {
      const cells = idxs.map((i) => {
        const st = eng.get(base + i);
        return `<button type="button" class="cell b${st.slot.beats}" data-k="${base + i}" style="--span:${st.slot.beats}" tabindex="-1">`
          + `<span class="sym">${chordHTML(st.chord)}</span>`
          + `<span class="tgt">${noteHTML(st.target)}<span class="d">${st.target.tone.degree}</span></span></button>`;
      }).join('');
      return `<div class="measure${b === arr.length - 1 ? ' last' : ''}">${cells}</div>`;
    }).join('');
  }
  function markSheet(k) {
    $('sheet').querySelectorAll('.cell').forEach((el) => {
      const ck = Number(el.dataset.k);
      el.classList.toggle('is-now', ck === k);
      el.classList.toggle('is-next', ck === k + 1);
      el.classList.toggle('is-past', ck < k);
      el.classList.toggle('is-future', ck > k + 1);
      if (ck === k) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
    });
  }
  $('sheet').addEventListener('click', (e) => {
    const cell = e.target.closest('.cell');
    if (!cell) return;
    if (e.detail) cell.blur();
    if (playing) return;
    renderStep(Number(cell.dataset.k));
  });

  // 엔진이 고른 이유
  const fmt = (v) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1);
  function renderInspector(step) {
    if (step.rule) { renderRuleInspector(step); return; }
    if (step.melody) { renderMelodyInspector(step); return; }
    const rows = step.ranked.slice(0, 6).map((c) => {
      const pct = Math.round(c.prob * 100);
      const why = [
        ['역할', c.parts.role], ['음 거리', c.parts.interval], ['손 이동', c.parts.move],
        ['음역', c.parts.range], ['지난 바퀴와 같음', c.parts.variety],
      ].filter(([, v]) => Math.abs(v) >= 0.05).map(([name, v]) => `${name} ${fmt(v)}`).join(', ');
      return `<tr${c.midi === step.target.midi ? ' class="chosen"' : ''}>`
        + `<td>${noteHTML(c)}</td><td>${c.tone.degree}</td><td>${c.place}</td>`
        + `<td>${EN.motionText(step.prevMidi, c.midi, true)}</td>`
        + `<td class="p"><span class="pbar"><i style="width:${Math.max(2, pct)}%"></i></span>${pct}%</td>`
        + `<td class="why">${why}</td></tr>`;
    }).join('');
    const more = step.ranked.length > 6 ? `<p class="note">이 밖에 후보 ${step.ranked.length - 6}개</p>` : '';
    const RELAXED = {
      stay: '같은 코드가 이어지지만, 도약 한도 안에 다른 음이 없어서 같은 음을 유지해요.',
      repeat: '도약 한도 안에 다른 음이 없어서 이번만 같은 음 연속 제한을 풀었어요.',
      far: '도약 한도 안에 칠 수 있는 음이 없어서 이번만 멀리 뛰어요.',
      outside: '범위(고른 프렛·줄) 안에 이 코드의 코드톤이 없어서 범위 밖에서 가장 가까운 자리를 골랐어요.',
    };
    const relaxed = step.relaxed ? `<p class="note">${RELAXED[step.relaxed] || RELAXED.repeat}</p>` : '';
    $('inspectBody').innerHTML = '<table><thead><tr><th>후보</th><th>도수</th><th>자리</th><th>움직임</th><th>뽑힐 확률</th><th>점수 내역</th></tr></thead>'
      + `<tbody>${rows}</tbody></table>${more}${relaxed}`;
  }
  // 규칙 방식: 쓸 음 후보를 높은 음부터 늘어놓고, 앞 목표음의 높이에 줄을 그어 위·아래를 보여 준다
  function renderRuleInspector(step) {
    const r = step.rule;
    const prev = step.k > 0 ? eng.get(step.k - 1).target : null;
    const prevRow = () => `<tr class="prev-row"><td colspan="4">앞 목표음 ${noteHTML(prev)} <span>${prev.place}</span></td></tr>`;
    const rows = [];
    let marked = !prev;
    step.ranked.slice().reverse().forEach((c) => {
      if (!marked && c.midi <= prev.midi) { rows.push(prevRow()); marked = true; }
      rows.push(`<tr${c.midi === step.target.midi ? ' class="chosen"' : ''}>`
        + `<td>${noteHTML(c)}</td><td>${c.tone.degree}</td><td>${c.place}</td>`
        + `<td>${EN.motionText(step.prevMidi, c.midi, true)}</td></tr>`);
    });
    if (!marked) rows.push(prevRow());
    $('inspectBody').innerHTML = `<p class="rule-why"><b>${r.label}</b> ${r.reason}</p>`
      + '<table><thead><tr><th>후보</th><th>도수</th><th>자리</th><th>움직임</th></tr></thead>'
      + `<tbody>${rows.join('')}</tbody></table>`
      + r.notes.map((s) => `<p class="note">${s}</p>`).join('');
  }
  // 멜로디 방식: 음은 정해져 있고, 같은 음의 높이(옥타브) 후보 중 앞 목표음에 가장 가까운 것
  function renderMelodyInspector(step) {
    const m = step.melody;
    const rows = step.ranked.slice().reverse().map((c) => `<tr${c.midi === step.target.midi ? ' class="chosen"' : ''}>`
      + `<td>${noteHTML(c)}</td><td>${c.tone.degree}</td><td>${c.place}</td><td>${EN.motionText(step.prevMidi, c.midi, true)}</td></tr>`).join('');
    $('inspectBody').innerHTML = `<p class="rule-why"><b>멜로디</b> 탐구에서 정한 음 ${esc(m.tone.name)}(${esc(step.chord.symbol)}의 ${esc(m.tone.degree)}). `
      + `${step.prevMidi == null ? '범위 가운데에' : '앞 목표음에'} 가장 가까운 높이를 골랐어요.</p>`
      + '<table><thead><tr><th>같은 음 후보</th><th>도수</th><th>자리</th><th>움직임</th></tr></thead>'
      + `<tbody>${rows}</tbody></table>`
      + m.notes.map((s) => `<p class="note">${esc(s)}</p>`).join('');
  }
  $('inspector').addEventListener('toggle', () => { if ($('inspector').open) renderInspector(eng.get(viewK)); });

  // ---------- 넘기기·다시 뽑기 ----------
  function stepBy(d) { if (!playing) renderStep(Math.max(0, viewK + d)); }
  function refresh() { sheetLoop = -1; renderStep(viewK); }
  function reroll() {
    if (S.genMode !== 'random') return; // 규칙·코치 방식은 목표음이 정해져 있어서 새로 뽑을 게 없다
    eng.reroll(playing ? viewK + 2 : 0, newSeed());
    if (!playing) board.lastKey = null;
    refresh();
  }
  const onButton = (id, fn) => $(id).addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); fn(); });
  onButton('playBtn', () => togglePlay());
  onButton('prevBtn', () => stepBy(-1));
  onButton('nextBtn', () => stepBy(1));
  onButton('rerollBtn', reroll);

  // ---------- 재생 ----------
  let starting = false;    // 반주 장치를 켜는 중 (기다리는 사이에 두 번 시작되지 않게)
  let cancelStart = false; // 켜는 사이에 정지를 눌렀는지
  // countIn: false면 카운트인 없이 바로 (재생 중에 진행을 바꿔서 이어 칠 때)
  async function play({ countIn = true } = {}) {
    if (playing || starting || !eng) return;
    starting = true;
    $('playBtn').textContent = '준비 중…';
    cancelStart = false;
    try { await backing.start(); }
    catch (err) { starting = false; $('playBtn').textContent = '시작'; $('status').textContent = err.message; return; }
    starting = false;
    if (cancelStart) { backing.stop(); $('playBtn').textContent = '시작'; return; }
    backing.setVolume(S.volume);
    playing = true;
    document.body.classList.add('is-playing');
    $('playBtn').textContent = '정지';
    const n = prog.slots.length;
    sched = { // 보고 있던 코드부터 시작
      beat: countIn ? -4 : 0,
      offset: Math.floor(viewK / n) * timeline.perLoop + timeline.starts[viewK % n],
      nextTime: backing.now + 0.1,
      spb: 60 / S.bpm, // 한 박 길이. 템포를 바꾸면 다음 코드부터
      timer: 0,
    };
    queue = [];
    renderStep(viewK);
    tick();
    sched.timer = setInterval(tick, 25);
    const gen = ++frameGen; // 진행을 바꿔 다시 시작해도 화면 갱신 고리는 하나만
    requestAnimationFrame(() => frame(gen));
  }
  let frameGen = 0;
  function stop() {
    if (starting) { cancelStart = true; return; }
    if (!playing) return;
    playing = false;
    clearInterval(sched.timer);
    backing.stop();
    queue = [];
    document.body.classList.remove('is-playing');
    $('playBtn').textContent = '시작';
    setBeat(-1);
    $('status').textContent = '';
    renderStep(viewK);
  }

  const togglePlay = () => (playing || starting ? stop() : play());

  // 0.12초 앞까지 박을 미리 예약한다.
  // 탭이 오래 멈췄다 돌아오는 등으로 예약이 밀렸으면, 지난 박은 한꺼번에 울리지 않고 건너뛴다
  // 템포는 코드가 바뀌는 박(카운트인은 첫 박)에서만 바꾼다. 코드 중간에 바꾸면 이미 예약한 코드·베이스 길이와 어긋난다
  function tick() {
    const now = backing.now;
    if (sched.nextTime < now - 0.05) {
      const missed = Math.ceil((now - sched.nextTime) / sched.spb);
      sched.nextTime += missed * sched.spb;
      sched.beat += missed;
      if (sched.beat >= 0) $('status').textContent = '';
    }
    const horizon = now + (document.hidden ? 1.5 : 0.12);
    while (sched.nextTime < horizon) {
      if (chordStartsAt(sched.beat)) sched.spb = 60 / S.bpm;
      scheduleBeat(sched.beat, sched.nextTime, sched.spb);
      sched.nextTime += sched.spb;
      sched.beat += 1;
    }
  }
  function chordStartsAt(b) {
    if (b < 0) return b === -4;
    return timeline.beats[(sched.offset + b) % timeline.perLoop].beatInSlot === 0;
  }
  function scheduleBeat(b, t, spb) {
    if (b < 0) { // 카운트인 1마디. 메트로놈을 꺼도 들린다 (드럼이 켜져 있으면 스틱 소리)
      if (S.drums) DR.countIn(backing, t, b === -4, S.drumVolume);
      else backing.click(t, b === -4);
      queue.push({ t, count: b + 5 });
      return;
    }
    const g = sched.offset + b;
    const loop = Math.floor(g / timeline.perLoop);
    const info = timeline.beats[g % timeline.perLoop];
    const k = loop * prog.slots.length + info.slot;
    if (S.click) backing.click(t, info.beatInBar === 0);
    if (S.drums && drumPat) { // 마디 번호는 진행 처음부터 (필인·2마디 패턴이 진행과 맞게)
      DR.scheduleBeat(backing, drumPat, { t, spb, beat: info.beatInBar, bar: loop * prog.barCount + prog.slots[info.slot].bar, barCount: prog.barCount },
        { swing: S.drumSwing / 100, fill: S.drumFill, comp: S.drumComp, human: S.drumHuman, volume: S.drumVolume });
    }
    if (info.beatInSlot === 0) {
      const step = eng.get(k);
      eng.get(k + 1);
      const slot = prog.slots[info.slot];
      const dur = slot.beats * spb;
      if (S.chords) backing.chord(t, dur, AU.padVoicing(slot.chord));
      if (S.bass) {
        const bn = AU.bassNotes(slot.chord);
        if (slot.beats >= 4) {
          backing.bass(t, 2 * spb, bn.root);
          backing.bass(t + 2 * spb, 2 * spb, bn.fifth);
        } else {
          backing.bass(t, dur, bn.root);
        }
      }
      if (S.guide) backing.guide(t, Math.min(dur, 2 * spb), step.target.midi);
    }
    queue.push({ t, k, info });
  }
  function frame(gen) {
    if (!playing || gen !== frameGen) return;
    const now = backing.now - backing.latency;
    let last = null;
    while (queue.length && queue[0].t <= now) last = queue.shift(); // 밀린 게 여럿이면 마지막 것만 그린다
    if (last) apply(last);
    requestAnimationFrame(() => frame(gen));
  }
  function apply(ev) {
    if (ev.count) {
      setBeat(ev.count - 1);
      $('status').textContent = `카운트인 ${ev.count}`;
      return;
    }
    if (ev.info.beatInSlot === 0 || $('status').textContent.startsWith('카운트인')) $('status').textContent = '';
    if (ev.k !== viewK) renderStep(ev.k);
    setBeat(ev.info.beatInBar);
  }
  function setBeat(i) {
    $('beats').querySelectorAll('i').forEach((el, j) => el.classList.toggle('on', j === i));
  }

  // ---------- 키보드 ----------
  document.addEventListener('keydown', (e) => {
    if ((PE && PE.isOpen) || (EX && EX.isOpen) || (DE && DE.isOpen)) return; // 편집·탐구·드럼머신 창이 열려 있으면 창이 처리한다
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    const field = t.closest && t.closest('input, select, textarea');
    // 슬라이더에 초점이 있어도 Space는 시작/정지 (슬라이더는 Space를 쓰지 않는다)
    if (field && !(e.code === 'Space' && t.type === 'range')) return;
    if (e.code === 'Space') {
      if (t.closest && t.closest('button, summary') && !t.closest('.cell')) return; // 포커스된 버튼은 원래대로 눌린다 (악보 칸은 늘 시작·정지)
      e.preventDefault();
      if (!e.repeat) togglePlay(); // 누르고 있어도 시작·정지를 한 번만
    } else if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
    else if ((e.code === 'KeyR' || e.key === 'r' || e.key === 'R') && !e.repeat) { reroll(); } // 한글 자판(ㄱ)에서도
  });

  // ---------- 시작 ----------
  fillSelects();
  syncForm();
  renderProgPanel();
  if (!restart()) { // 저장된 진행이 깨져 있으면 기본 진행으로
    S.prog = presetProg('ii-v-i', 0);
    renderProgPanel();
    restart();
  }
  if (typeof S.lostText === 'string' && S.lostText) {
    const why = TH.parseProgression(S.lostText).errors.slice(0, 2).join(' ');
    $('progError').textContent = `예전에 직접 입력한 진행을 지금 규칙으로 읽지 못해서 기본 진행을 열었어요. 진행 편집의 글 칸에 붙여 고쳐 쓸 수 있어요.\n${S.lostText}\n(${why})`;
  }
  save();
})();
