/*
 * prog-editor.js — 진행 편집 창과 '내 진행' 저장소
 *  - 초안(draft.js)을 그리고, 단추·글·키보드 입력을 초안에 넘긴다
 *  - ProgEditor.open({ name, text, key, origin }, { onApply, onClose })
 *    적용하면 onApply({ name, text, key, origin }). 손대지 않은 프리셋·저장한 진행이면 origin을 그대로, 아니면 { type: 'custom' }
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = TT.theory;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const keyLabel = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? ' 마이너' : ' 메이저');

  // ---------- 내 진행 (이 브라우저에 저장) ----------
  const LIB_KEY = 'chordtone-target/progressions/v1';
  const validEntry = (x) => !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.text === 'string'
    && !!x.key && Number.isInteger(x.key.pc) && x.key.pc >= 0 && x.key.pc < 12;
  // 저장소 그대로(읽지 못하는 항목도). 쓸 때는 이걸 고쳐서 써서, 읽지 못하는 항목을 말없이 지우지 않는다
  const library = {
    _raw() {
      try {
        const a = JSON.parse(localStorage.getItem(LIB_KEY) || '[]');
        return Array.isArray(a) ? a : [];
      } catch (e) { return []; }
    },
    list() { return this._raw().filter(validEntry); },
    get(id) { return this.list().find((x) => x.id === id) || null; },
    _write(a) {
      try { localStorage.setItem(LIB_KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
    },
    // 같은 이름이 있으면 덮어쓴다. melody(탐구에서 만든 멜로디: 코드마다 음이름 하나)를 안 넘기면
    // 덮어쓰는 진행의 멜로디를 코드 수가 같을 때만 남긴다 (편집 창에서 같은 이름으로 다시 저장할 때)
    save({ name, text, key, melody }) {
      const a = this._raw();
      const i = a.findIndex((x) => validEntry(x) && x.name === name);
      const id = i >= 0 ? a[i].id : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const count = TH.parseProgression(text).slots.length;
      let mel = melody === undefined && i >= 0 ? a[i].melody : melody;
      if (!Array.isArray(mel) || mel.length !== count || !mel.every((n) => typeof n === 'string')) mel = null;
      const entry = { id, name, text, key: { pc: key.pc, mode: key.mode }, updated: Date.now() };
      if (mel) entry.melody = mel.slice();
      if (i >= 0) a[i] = entry; else a.push(entry);
      return this._write(a) ? { entry, overwritten: i >= 0 } : null;
    },
    // 고른 항목 하나만 지운다 (id가 겹친 항목이 있어도)
    remove(id) {
      const a = this._raw();
      const i = a.findIndex((x) => validEntry(x) && x.id === id);
      if (i < 0) return false;
      a.splice(i, 1);
      return this._write(a);
    },
  };
  TT.progLibrary = library;

  const dlg = $('progEditor');
  if (!dlg) return;

  // ---------- 고정 단추 ----------
  const PATTERNS = TT.Draft.PATTERNS;
  const QUAL_GROUPS = [
    ['4화음', ['maj7', 'm7', '7', 'm7b5', 'dim7']],
    ['색이 다른 4화음', ['6', 'm6', 'mMaj7', '7sus4', 'maj7#5']],
    ['변화 도미넌트', ['7b5', '7#5', '7alt']],
    ['3화음', ['maj', 'm', 'dim', 'aug', 'sus4', 'sus2']],
  ];
  const qualLabel = (q) => (q === 'maj' ? '메이저' : TH.pretty(TH.QUALITIES[q].suffix));
  $('edPattern').innerHTML = PATTERNS.map((p, i) => `<button type="button" data-pattern="${i}" aria-pressed="false" aria-label="${p.join('·')}박으로 나누기">${p.join('·')}</button>`).join('');
  $('edQuals').innerHTML = QUAL_GROUPS.map(([title, qs]) => `<div class="ed-qgroup"><span class="ed-pad-title">${title}</span><div class="ed-keys">`
    + qs.map((q) => `<button type="button" class="ed-key ed-q" data-q="${q}" aria-pressed="false">${qualLabel(q)}</button>`).join('')
    + '</div></div>').join('');
  $('edKey').innerHTML = ['major', 'minor'].map((mode) => `<optgroup label="${mode === 'major' ? '메이저' : '마이너'}">`
    + Array.from({ length: 12 }, (_, pc) => `<option value="${pc}:${mode}">${TH.spellText(TH.keyTonic(pc, mode))}${mode === 'minor' ? ' 마이너' : ''}</option>`).join('')
    + '</optgroup>').join('');

  // ---------- 상태 ----------
  let draft = null;
  let origin = { type: 'custom' };
  let baseline = '';   // 불러온 그대로인지 (적용할 때 프리셋·저장한 진행으로 남길지)
  let openedSig = '';  // 연 뒤로 바뀌었는지 (닫을 때 물어볼지)
  let onApply = null;
  let onClose = null;
  let textErrors = null; // 글 칸에 읽지 못한 글이 있으면 그 오류들
  let textTimer = 0;
  let rootMode = 'letter';
  let rootsFor = '';   // 근음 단추를 마지막으로 그린 키·표시
  const sig = () => `${draft.toText()}@${draft.key.pc}:${draft.key.mode}`;
  const status = (msg) => { $('edStatus').textContent = msg; };

  // ---------- 그리기 ----------
  function chordMarkup(ch) {
    const r = ch.root;
    const acc = r.acc ? `<span class="acc">${r.acc > 0 ? '♯' : '♭'}</span>` : '';
    const q = ch.suffix ? `<span class="q">${TH.pretty(ch.suffix)}</span>` : '';
    const bass = ch.bass ? `<span class="bs">/${TH.spellText(ch.bass)}</span>` : '';
    return `<span class="cs"><span class="l">${r.letter}</span>${acc}${q}${bass}</span>`;
  }
  function renderChart() {
    const bars = draft.bars.map((bar, bi) => {
      const slots = bar.map((s, si) => {
        const ch = draft.chord(s);
        const sel = !draft.atEnd && draft.cur.bar === bi && draft.cur.slot === si;
        return `<button type="button" class="ed-slot${sel ? ' is-sel' : ''}" data-bar="${bi}" data-slot="${si}" style="--beats:${s.beats}"`
          + ` aria-pressed="${sel}" aria-label="${bi + 1}마디 ${si + 1}번째 칸 ${esc(ch.symbol)}, ${s.beats}박">`
          + `${chordMarkup(ch)}<span class="ed-roman">${TH.romanOf(ch, draft.key)}${s.beats !== 4 ? ` · ${s.beats}박` : ''}</span></button>`;
      }).join('');
      return `<div class="ed-bar"><span class="ed-num">${bi + 1}</span><div class="ed-slots">${slots}</div></div>`;
    }).join('');
    const add = `<div class="ed-bar ed-bar-add"><div class="ed-slots"><button type="button" class="ed-slot ed-add${draft.atEnd ? ' is-sel' : ''}"`
      + ` data-bar="${draft.bars.length}" data-slot="0" aria-pressed="${draft.atEnd}">+ 새 마디</button></div></div>`;
    $('edChart').innerHTML = bars + add;
  }
  function renderRoots() {
    const scale = TH.keyScale(draft.key);
    const order = rootMode === 'letter'
      ? scale.slice().sort((a, b) => TH.LETTERS.indexOf(a.letter) - TH.LETTERS.indexOf(b.letter))
      : scale;
    $('edRoots').innerHTML = order.map((sp) => {
      const pc = TH.pcOf(sp);
      const label = rootMode === 'letter' ? TH.spellText(sp) : TH.DEGREE_BY_SEMIS[TH.mod(pc - draft.key.pc, 12)];
      return `<button type="button" class="ed-key ed-root" data-letter="${sp.letter}" data-acc="${sp.acc}" data-pc="${pc}" aria-pressed="false">${label}</button>`;
    }).join('')
      + '<button type="button" class="ed-key ed-alter" data-alter="-1" aria-label="고른 칸 근음을 반음 내림">♭</button>'
      + '<button type="button" class="ed-key ed-alter" data-alter="1" aria-label="고른 칸 근음을 반음 올림">♯</button>';
    rootsFor = `${draft.key.pc}:${draft.key.mode}:${rootMode}`;
    $('edLetters').setAttribute('aria-pressed', String(rootMode === 'letter'));
    $('edDegrees').setAttribute('aria-pressed', String(rootMode === 'degree'));
  }
  const press = (el, on) => { el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', String(on)); };
  function markPads() {
    const s = draft.slot;
    const rootPc = s ? TH.pcOf(s.root) : null;
    $('edRoots').querySelectorAll('.ed-root').forEach((b) => press(b, rootPc === Number(b.dataset.pc)));
    $('edQuals').querySelectorAll('.ed-q').forEach((b) => press(b, !!s && s.quality === b.dataset.q));
    const pat = draft.patternOf(draft.cur.bar);
    $('edPattern').querySelectorAll('button').forEach((b, i) => {
      press(b, !!pat && PATTERNS[i].join() === pat.join());
      b.disabled = !pat;
    });
    $('edRoots').querySelectorAll('.ed-alter').forEach((b) => { b.disabled = !s; });
  }
  function renderBits() {
    const has = draft.bars.length > 0;
    $('edUndo').disabled = !draft.canUndo;
    $('edRedo').disabled = !draft.canRedo;
    $('edDup').disabled = !draft.bars[draft.cur.bar];
    $('edDelSlot').disabled = !has;
    $('edDelBar').disabled = !has;
    $('edClear').disabled = !has;
    $('edApply').disabled = !!textErrors || !has;
    $('edSave').disabled = !!textErrors || !has;
    $('edKey').value = `${draft.key.pc}:${draft.key.mode}`;
    // 탐구에서 만든 멜로디: 코드 칸 수가 같으면 함께 남고, 달라지면 적용할 때 빠진다
    const melody = draft.melody ? (draft._melodyOk() ? ` · 멜로디 ${draft.melody.length}음 함께` : ' · 코드 수가 달라져서 멜로디는 빠져요') : '';
    $('edSummary').textContent = has
      ? `${draft.bars.length}마디 · ${keyLabel(draft.key)}${melody}${textErrors ? ' · 글 칸에 고칠 곳이 있어요' : ''}`
      : '마디가 없어요. 근음 단추를 누르거나 글로 적어 보세요.';
    keepFocus();
  }
  function syncText() {
    $('edText').value = draft.toText();
    textErrors = null;
    $('edError').textContent = '';
  }
  function refresh({ text = true } = {}) {
    if (rootsFor !== `${draft.key.pc}:${draft.key.mode}:${rootMode}`) renderRoots();
    renderChart();
    markPads();
    if (text) syncText();
    renderBits();
  }
  function showSelected(focus) {
    const el = $('edChart').querySelector('.ed-slot.is-sel');
    if (!el) return;
    if (focus) el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }
  // 초안을 고치는 동작: 바뀌었으면 차트·글을 새로 그린다
  function act(fn, { focus = false } = {}) {
    const hadTextErrors = !!textErrors;
    const changed = fn();
    refresh({ text: !!changed });
    if (changed && hadTextErrors) status('글 칸의 읽지 못한 내용 대신 차트 내용을 글로 적었어요.');
    showSelected(focus);
    return changed;
  }
  // 내장 진행(presets.js)을 묶음별로. 고르면 지금 기준 키의 으뜸음으로 (진행의 장·단조는 진행이 정한다)
  const PR = TT.presets;
  function fillLibrary() {
    $('edPreset').innerHTML = '<option value="">내장 진행에서 시작…</option>'
      + PR.CATS.map((c) => PR.GROUPS.filter((g) => g.cat === c.id && PR.LIST.some((p) => p.group === g.id)).map((g) => `<optgroup label="${esc(c.name)} · ${esc(g.name)}">`
        + PR.LIST.filter((p) => p.group === g.id).map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('') + '</optgroup>').join('')).join('');
    const list = library.list();
    $('edSaved').innerHTML = list.length
      ? list.map((x) => `<option value="${esc(x.id)}">${esc(x.name)} · ${esc(keyLabel(x.key))}</option>`).join('')
      : '<option value="">저장한 진행 없음</option>';
    ['edSaved', 'edLoad', 'edRemove'].forEach((id) => { $(id).disabled = !list.length; });
    if (origin.type === 'saved' && list.some((x) => x.id === origin.id)) $('edSaved').value = origin.id;
  }

  // ---------- 열고 닫기 ----------
  function open(prog, opts = {}) {
    onApply = opts.onApply || null;
    onClose = opts.onClose || null;
    const r = TT.Draft.fromText(prog.text || '', prog.key, prog.name || '');
    draft = r.draft || new TT.Draft({ name: prog.name || '', key: prog.key });
    draft.melody = Array.isArray(prog.melody) ? prog.melody.slice() : null;
    draft.select(0, 0);
    origin = prog.origin && prog.origin.type ? { type: prog.origin.type, id: prog.origin.id || null } : { type: 'custom' };
    baseline = sig();
    openedSig = baseline;
    textErrors = null;
    $('edName').value = draft.name;
    $('edAuto').checked = draft.autoQuality;
    fillLibrary();
    status('');
    renderRoots();
    refresh();
    dlg.showModal();
    showSelected(true);
  }
  // 닫기: 정리하고 onClose. 브라우저가 스스로 닫아도(close 이벤트) 같은 정리를 한다
  let closedByUs = false;
  function close() {
    if (!dlg.open) return;
    clearTimeout(textTimer);
    closedByUs = true;
    dlg.close();
    if (onClose) onClose();
  }
  dlg.addEventListener('close', () => {
    if (closedByUs) { closedByUs = false; return; }
    clearTimeout(textTimer);
    if (onClose) onClose();
  });
  function requestClose() {
    // 차트를 바꿨거나, 글 칸에 아직 못 읽은(또는 읽기 전인) 글이 남아 있으면 물어본다
    const dirty = sig() !== openedSig || !!textErrors || $('edText').value.trim() !== draft.toText();
    if (dirty && !window.confirm('편집한 내용을 버리고 닫을까요?')) return;
    close();
  }
  function apply() {
    if (textErrors || !draft.bars.length) return;
    const text = draft.toText();
    let o = { type: 'custom' };
    if (origin.type === 'saved' && sig() === baseline) o = origin;
    if (origin.type === 'preset') {
      const p = PR.byId(origin.id);
      if (p && p.key.mode === draft.key.mode && PR.textIn(p, draft.key.pc) === text) o = origin;
    }
    let name = $('edName').value.trim() || '편집한 진행';
    // 내장 진행 이름 그대로 내용만 바꿨으면 원래 진행과 헷갈리지 않게
    const preset = origin.type === 'preset' && PR.byId(origin.id);
    if (o.type === 'custom' && preset && name === preset.name) name += ' (편집)';
    const result = { name, text, key: { pc: draft.key.pc, mode: draft.key.mode }, origin: o, melody: draft.melody };
    const cb = onApply;
    close();
    if (cb) cb(result);
  }

  // ---------- 입력 ----------
  $('edChart').addEventListener('click', (e) => {
    const b = e.target.closest('.ed-slot');
    if (!b) return;
    draft.select(Number(b.dataset.bar), Number(b.dataset.slot));
    refresh({ text: false });
    showSelected(true);
  });
  $('edRoots').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.alter) act(() => draft.alter(Number(b.dataset.alter)));
    else act(() => draft.setRoot({ letter: b.dataset.letter, acc: Number(b.dataset.acc) }));
  });
  $('edQuals').addEventListener('click', (e) => {
    const b = e.target.closest('.ed-q');
    if (b) act(() => draft.setQuality(b.dataset.q));
  });
  $('edPattern').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) act(() => draft.setPattern(PATTERNS[Number(b.dataset.pattern)]));
  });
  $('edDup').addEventListener('click', () => act(() => draft.duplicateBar()));
  $('edDelSlot').addEventListener('click', () => act(() => draft.deleteSlot()));
  $('edDelBar').addEventListener('click', () => act(() => draft.deleteBar()));
  $('edUndo').addEventListener('click', () => act(() => draft.undo()));
  $('edRedo').addEventListener('click', () => act(() => draft.redo()));
  $('edClear').addEventListener('click', () => act(() => draft.clear()));
  $('edDown').addEventListener('click', () => act(() => draft.transpose(-1)));
  $('edUp').addEventListener('click', () => act(() => draft.transpose(1)));
  $('edKey').addEventListener('change', () => {
    const [pc, mode] = $('edKey').value.split(':');
    act(() => draft.setKey({ pc: Number(pc), mode }));
  });
  $('edLetters').addEventListener('click', () => { rootMode = 'letter'; refresh({ text: false }); });
  $('edDegrees').addEventListener('click', () => { rootMode = 'degree'; refresh({ text: false }); });
  $('edAuto').addEventListener('change', () => { draft.autoQuality = $('edAuto').checked; });
  $('edName').addEventListener('input', () => { draft.name = $('edName').value; });

  // 글 칸: 멈추면 읽어서 차트에 반영. 못 읽으면 오류만 보여 주고 차트는 그대로
  function readText() {
    clearTimeout(textTimer);
    const r = draft.setText($('edText').value);
    if (r.errors) {
      textErrors = r.errors;
      $('edError').textContent = r.errors.join('\n');
      renderBits();
      return false;
    }
    textErrors = null;
    $('edError').textContent = '';
    refresh({ text: false });
    return true;
  }
  $('edText').addEventListener('input', () => { clearTimeout(textTimer); textTimer = setTimeout(readText, 350); });
  // 칸을 떠나면 읽은 그대로의 모양(| 마디 |)으로 다시 적어서 어떻게 읽었는지 보여 준다
  $('edText').addEventListener('blur', () => { if (readText()) syncText(); });

  // 내 진행·프리셋
  $('edPreset').addEventListener('blur', () => { $('edPreset').value = ''; });
  $('edPreset').addEventListener('change', () => {
    const id = $('edPreset').value;
    const p = id && PR.byId(id);
    if (!p) return;
    const key = PR.keyOf(p, draft.key.pc);
    if (draft.load({ text: PR.textIn(p, key.pc), key, name: p.name }).errors) { status('이 진행을 읽지 못했어요.'); return; }
    origin = { type: 'preset', id };
    baseline = sig();
    $('edName').value = draft.name;
    status(`‘${p.name}’을(를) 불러왔어요. 되돌리기로 돌아갈 수 있어요.`);
    refresh();
  });
  $('edLoad').addEventListener('click', () => {
    const e = library.get($('edSaved').value);
    if (!e) return;
    if (draft.load(e).errors) { status('이 진행을 읽지 못했어요.'); return; }
    $('edName').value = e.name;
    origin = { type: 'saved', id: e.id };
    baseline = sig();
    status(`‘${e.name}’을(를) 불러왔어요. 되돌리기로 돌아갈 수 있어요.`);
    refresh();
  });
  $('edRemove').addEventListener('click', () => {
    const e = library.get($('edSaved').value);
    if (!e || !window.confirm(`‘${e.name}’을(를) 내 진행에서 지울까요?`)) return;
    library.remove(e.id);
    if (origin.type === 'saved' && origin.id === e.id) origin = { type: 'custom' };
    fillLibrary();
    status(`‘${e.name}’을(를) 지웠어요.`);
  });
  $('edSave').addEventListener('click', () => {
    if (textErrors || !draft.bars.length) return;
    const name = $('edName').value.trim();
    if (!name) { status('이름을 먼저 적어 주세요.'); $('edName').focus(); return; }
    // 다른 진행이 이미 쓰는 이름이면 덮어쓰기 전에 묻는다 (지금 불러온 그 진행이면 묻지 않고 덮어쓴다)
    const same = library.list().find((x) => x.name === name);
    if (same && !(origin.type === 'saved' && origin.id === same.id) && !window.confirm(`‘${name}’이(가) 이미 있어요. 덮어쓸까요?`)) return;
    const r = library.save({ name, text: draft.toText(), key: draft.key, melody: draft.melody });
    if (!r) { status('저장하지 못했어요. 이 브라우저에서는 저장소를 쓸 수 없어요.'); return; }
    draft.name = name;
    origin = { type: 'saved', id: r.entry.id };
    baseline = sig();
    fillLibrary();
    status(r.overwritten ? `같은 이름이 있어서 ‘${name}’에 덮어썼어요.` : `‘${name}’을(를) 저장했어요.`);
  });

  $('edApply').addEventListener('click', apply);
  $('edCancel').addEventListener('click', requestClose);
  $('edClose').addEventListener('click', requestClose);
  // Esc: 창 안 어디에 초점이 있든(초점 단추가 꺼지면서 body로 빠져도) 문서 단계에서 먼저 받는다.
  // 크롬은 cancel을 두 번째부터 막지 못하게 해서, cancel로만 받으면 '계속 편집'을 골라도 닫혀 버린다
  document.addEventListener('keydown', (e) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    requestClose();
  }, true);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });
  // 초점 단추가 꺼지거나(되돌리기 끝 등) 다시 그려져 사라지면 초점이 창 밖으로 빠진다: 창 안의 단추로 돌려 키보드가 계속 먹게
  // (그냥 다른 칸으로 옮겨 가는 중이면 건드리지 않는다: 마지막으로 초점이 있던 곳이 아직 살아 있으면 그대로)
  let lastFocused = null;
  dlg.addEventListener('focusin', (e) => { lastFocused = e.target; });
  function keepFocus() {
    if (!dlg.open) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && dlg.contains(ae) && !ae.disabled) return;
    if (lastFocused && lastFocused.isConnected && !lastFocused.disabled && dlg.contains(lastFocused) && ae === document.body) return;
    const to = $('edChart').querySelector('.ed-slot.is-sel, .ed-slot') || dlg.querySelector('.ed-tools button:not(:disabled)') || dlg;
    if (to) to.focus({ preventScroll: true });
  }

  // 키보드: ← → 칸 옮기기, Backspace·Delete 칸 지우기, Ctrl+Z 되돌리기, Ctrl+Shift+Z·Ctrl+Y 다시
  dlg.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select')) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); act(() => (e.shiftKey ? draft.redo() : draft.undo())); return; }
    if (mod && k === 'y') { e.preventDefault(); act(() => draft.redo()); return; }
    if (mod || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      draft.move(e.key === 'ArrowRight' ? 1 : -1);
      refresh({ text: false });
      showSelected(true);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      act(() => draft.deleteSlot(), { focus: true });
    }
  });

  TT.ProgEditor = { open, get isOpen() { return dlg.open; } };
})(typeof window !== 'undefined' ? window : globalThis);
