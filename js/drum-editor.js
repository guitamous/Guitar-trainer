/*
 * drum-editor.js — 드럼머신 창 (스텝 시퀀서)
 *  줄 = 악기, 칸 = 16분음표(박마다 1 e & a). 칸을 누르면 끔 → 보통 → 세게 → 약하게 → 끔
 *  [기본 리듬] / [필인 마디] 두 쪽, 길이 1·2마디, 느낌(스윙/스트레이트)과 스윙 비율
 *  미리 듣기(지금 템포로 되풀이, 지금 칸을 비춤), 불러오기, 이 쪽 지우기, 되돌리기·다시 실행, 내 패턴에 저장, 적용
 *  TT.DrumEditor.open({ pattern, bpm, volume, getBacking, onApply, onClose })
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  if (typeof document === 'undefined') return;
  const dlg = document.getElementById('drumDlg');
  if (!dlg) return;
  const D = TT.drums;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LEVEL_NAME = ['끔', '약하게', '보통', '세게'];
  const NEXT_LEVEL = [2, 0, 3, 1]; // 끔 → 보통 → 세게 → 약하게 → 끔
  const SUB_NAME = ['', 'e', '&', 'a'];

  let pat = null;      // 고치는 패턴 (normalize한 사본)
  let page = 'grid';   // 'grid' 기본 리듬 | 'fill' 필인 마디
  let undoStack = [];
  let redoStack = [];
  let opts = {};
  let openedSig = '';
  let focusCell = { inst: D.IDS[0], i: 0 }; // 키보드로 옮겨 다니는 칸
  let preview = null;  // { backing, bus, timer, raf, t0, spb, nextBeat, nextTime }
  let fallbackBacking = null;
  let closedByUs = false;

  const sig = () => JSON.stringify(pat);
  const steps = () => (page === 'fill' ? D.STEPS : D.STEPS * pat.bars);
  // 지금 쪽의 칸들 (읽기만 할 때는 필인이 없어도 만들지 않는다: 열어 보기만 해도 '고침'이 되지 않게)
  const gridOf = (forWrite) => {
    if (page === 'grid') return pat.grid;
    if (!pat.fill && forWrite) pat.fill = {};
    return pat.fill || {};
  };
  const cellsOn = (g, n) => Object.values(g || {}).reduce((sum, r) => sum + r.slice(0, n).filter((v) => v > 0).length, 0);
  const status = (msg) => { $('dmStatus').textContent = msg; };

  // ---------- 되돌리기 ----------
  function record() {
    undoStack.push(sig());
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
  }
  function undo() { if (!undoStack.length) return; redoStack.push(sig()); pat = JSON.parse(undoStack.pop()); render(); }
  function redo() { if (!redoStack.length) return; undoStack.push(sig()); pat = JSON.parse(redoStack.pop()); render(); }

  // ---------- 그리기 ----------
  function fillLoad() {
    const mine = D.library.list();
    $('dmLoad').innerHTML = '<option value="">불러오기…</option><optgroup label="기본 패턴">'
      + D.PRESETS.map((p) => `<option value="preset:${p.id}">${esc(p.name)}</option>`).join('') + '</optgroup>'
      + (mine.length ? '<optgroup label="내 패턴">' + mine.map((p) => `<option value="mine:${esc(p.id)}">${esc(p.name)}</option>`).join('') + '</optgroup>' : '');
  }
  function render() {
    const n = steps();
    const g = gridOf();
    $('dmName').value = pat.name;
    $('dmBars').value = String(pat.bars);
    $('dmFeel').value = pat.feel;
    $('dmSwing').value = String(Math.round(pat.swing * 100));
    $('dmSwing').disabled = pat.feel !== 'swing';
    $('dmSwingOut').textContent = pat.feel === 'swing' ? `${Math.round(pat.swing * 100)}%${Math.abs(pat.swing - 2 / 3) < 0.01 ? ' (셋잇단)' : ''}` : '스트레이트';
    $('dmSwing').setAttribute('aria-valuetext', $('dmSwingOut').textContent);
    document.querySelectorAll('#dmPage button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.page === page)));
    // 필인 쪽은 늘 한 마디라 '길이'를 못 쓴다: 숨기지 않고 회색으로, 누를 수도 없게 (12-24). 전의 hidden은 .ed-keybox의 display: flex에 덮여서 평소처럼 밝았고 눌리기도 했다
    $('dmBars').disabled = page === 'fill';
    $('dmBarsField').title = page === 'fill' ? '필인은 늘 한 마디예요. 길이는 [기본 리듬] 쪽에서 바꿔요' : '';
    // 칸 머리: 마디·박 번호
    const head = Array.from({ length: n }, (_, i) => {
      const beat = Math.floor(i / 4) % 4;
      const sub = i % 4;
      const bar = Math.floor(i / 16);
      const label = sub === 0 ? (pat.bars > 1 && page === 'grid' ? `${bar + 1}.${beat + 1}` : `${beat + 1}`) : SUB_NAME[sub];
      return `<th scope="col" class="dm-h${sub === 0 ? ' beat' : ''}${i % 16 === 0 ? ' bar' : ''}">${label}</th>`;
    }).join('');
    if (!D.IDS.includes(focusCell.inst)) focusCell.inst = D.IDS[0];
    if (focusCell.i >= n) focusCell.i = n - 1;
    const body = D.INSTRUMENTS.map(({ id, name }) => {
      const r = g[id] || [];
      const used = r.some((v) => v > 0);
      const cells = Array.from({ length: n }, (_, i) => {
        const v = r[i] || 0;
        const where = `${pat.bars > 1 && page === 'grid' ? `${Math.floor(i / 16) + 1}마디 ` : ''}${Math.floor(i / 4) % 4 + 1}박${i % 4 ? ` ${SUB_NAME[i % 4]}` : ''}`;
        const tab = focusCell.inst === id && focusCell.i === i ? 0 : -1;
        return `<td class="dm-td${i % 4 === 0 ? ' beat' : ''}${i % 16 === 0 ? ' bar' : ''}"><button type="button" class="dm-cell lvl-${v}" data-inst="${id}" data-i="${i}" tabindex="${tab}"`
          + ` aria-label="${esc(name)} ${where}: ${LEVEL_NAME[v]}"></button></td>`;
      }).join('');
      return `<tr class="${used ? 'used' : ''}"><th scope="row"><button type="button" class="dm-inst" data-inst="${id}" title="이 소리 들어 보기">${esc(name)}</button></th>${cells}</tr>`;
    }).join('');
    $('dmGrid').innerHTML = `<table class="dm-table"><thead><tr><th class="dm-corner">${page === 'fill' ? '필인 마디' : '기본 리듬'}</th>${head}</tr></thead><tbody>${body}</tbody></table>`;
    const on = cellsOn(g, n);
    // 필인을 칠 마디(없음 · 4 · 8마디마다 · 곡 끝)는 12-19부터 코드진행 편집 '이 곡의 드럼' 줄에서 고른다 (예전 글은 '설정의 필인')
    const fillNote = page === 'fill' ? (cellsOn(pat.fill, D.STEPS) ? " · 필인을 칠 마디는 코드진행 편집 '이 곡의 드럼'의 필인에서 골라요" : ' · 비워 두면 필인 없이') : '';
    $('dmSummary').textContent = `${pat.bars}마디 · ${pat.feel === 'swing' ? `스윙 ${Math.round(pat.swing * 100)}%` : '스트레이트'} · 켠 칸 ${on}개${fillNote}`;
    $('dmUndo').disabled = !undoStack.length;
    $('dmRedo').disabled = !redoStack.length;
    $('dmCrash').checked = !!pat.crashAfterFill;
    $('dmComp').checked = !!pat.comp;
  }

  // ---------- 칸 ----------
  function setCell(inst, i, level) {
    if ((((gridOf()[inst]) || [])[i] || 0) === level) return false;
    record();
    const g = gridOf(true);
    const n = steps();
    const r = g[inst] || (g[inst] = Array(n).fill(0));
    while (r.length < n) r.push(0);
    r[i] = level;
    if (!r.some((v) => v > 0)) delete g[inst];
    if (page === 'fill' && !Object.keys(g).length) pat.fill = null;
    return true;
  }
  function focusOn(inst, i) {
    focusCell = { inst, i };
    document.querySelectorAll('#dmGrid .dm-cell').forEach((b) => { b.tabIndex = b.dataset.inst === inst && Number(b.dataset.i) === i ? 0 : -1; });
    const b = $('dmGrid').querySelector(`.dm-cell[data-inst="${inst}"][data-i="${i}"]`);
    if (b) b.focus();
  }
  $('dmGrid').addEventListener('click', (e) => {
    const inst = e.target.closest('.dm-inst');
    if (inst) { audition(inst.dataset.inst); return; }
    const b = e.target.closest('.dm-cell');
    if (!b) return;
    const g = gridOf();
    const cur = (g[b.dataset.inst] || [])[Number(b.dataset.i)] || 0;
    if (setCell(b.dataset.inst, Number(b.dataset.i), e.shiftKey ? 0 : NEXT_LEVEL[cur])) {
      focusCell = { inst: b.dataset.inst, i: Number(b.dataset.i) };
      render();
      focusOn(focusCell.inst, focusCell.i);
      if (!e.shiftKey && NEXT_LEVEL[cur]) audition(b.dataset.inst, NEXT_LEVEL[cur]);
    }
  });
  $('dmGrid').addEventListener('keydown', (e) => {
    const b = e.target.closest('.dm-cell');
    if (!b) return;
    const inst = b.dataset.inst;
    const i = Number(b.dataset.i);
    const n = steps();
    const ri = D.IDS.indexOf(inst);
    const move = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (move) {
      e.preventDefault();
      focusOn(D.IDS[Math.max(0, Math.min(D.IDS.length - 1, ri + move[0]))], Math.max(0, Math.min(n - 1, i + move[1])));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      focusOn(inst, e.key === 'Home' ? 0 : n - 1);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (setCell(inst, i, 0)) { render(); focusOn(inst, i); }
    }
  });

  // ---------- 소리 ----------
  const backingNow = () => (opts.getBacking && opts.getBacking()) || fallbackBacking || (fallbackBacking = new TT.audio.Backing());
  let auditionBus = null;
  async function audition(inst, level = 2) {
    if (preview) return; // 미리 듣기 중에는 칸 소리를 따로 내지 않는다
    const b = backingNow();
    try {
      if (!b.ctx || b.ctx.state !== 'running' || !auditionBus) {
        if (auditionBus) b.stop(auditionBus);
        auditionBus = await b.start();
      }
    } catch (err) { status(err.message); return; }
    D.play(b, inst, b.now + 0.02, D.VEL[level] * (opts.volume == null ? 0.8 : opts.volume), auditionBus);
  }
  function stopAudition() { if (auditionBus) { backingNow().stop(auditionBus); auditionBus = null; } }
  // 미리 듣기: 기본 리듬은 그 패턴만 되풀이, 필인 쪽에서는 기본 리듬 3마디 + 필인 1마디를 되풀이
  async function startPreview() {
    stopPreview();
    stopAudition();
    const backing = backingNow();
    let bus;
    try { bus = await backing.start(); } catch (err) { status(err.message); return; }
    const spb = 60 / (opts.bpm || 100);
    const loopBars = page === 'fill' ? 4 : pat.bars;
    preview = { backing, bus, spb, loopBars, t0: backing.now + 0.12, nextBeat: 0, timer: 0, raf: 0 };
    preview.nextTime = preview.t0;
    const tick = () => {
      const p = preview;
      if (!p) return;
      while (p.nextTime < p.backing.now + 0.15) {
        const bar = Math.floor(p.nextBeat / 4) % p.loopBars;
        D.scheduleBeat({ ctx: p.backing.ctx, bus: p.bus }, pat, { t: p.nextTime, spb: p.spb, beat: p.nextBeat % 4, bar, barCount: p.loopBars },
          { fill: page === 'fill' ? 'loop' : 'none', swing: pat.swing, volume: opts.volume == null ? 0.8 : opts.volume, human: false, comp: false });
        p.nextBeat += 1;
        p.nextTime += p.spb;
      }
    };
    tick();
    preview.timer = setInterval(tick, 25);
    const frame = () => { // 지금 칸 비추기
      const p = preview;
      if (!p) return;
      const elapsed = p.backing.now - p.backing.latency - p.t0;
      document.querySelectorAll('#dmGrid .dm-td.is-now').forEach((td) => td.classList.remove('is-now'));
      if (elapsed >= 0) {
        const beats = elapsed / p.spb;
        const bar = Math.floor(beats / 4) % p.loopBars;
        const showBar = page === 'fill' ? (bar === 3 ? 0 : -1) : bar;
        if (showBar >= 0) {
          const step = showBar * 16 + Math.floor((beats % 4) * 4);
          $('dmGrid').querySelectorAll(`tbody tr`).forEach((tr) => { const td = tr.children[step + 1]; if (td) td.classList.add('is-now'); });
        }
      }
      p.raf = requestAnimationFrame(frame);
    };
    preview.raf = requestAnimationFrame(frame);
    $('dmPlay').textContent = '멈추기';
    $('dmPlay').setAttribute('aria-pressed', 'true');
  }
  function stopPreview() {
    if (!preview) return;
    clearInterval(preview.timer);
    cancelAnimationFrame(preview.raf);
    preview.backing.stop(preview.bus);
    preview = null;
    document.querySelectorAll('#dmGrid .dm-td.is-now').forEach((td) => td.classList.remove('is-now'));
    $('dmPlay').textContent = '미리 듣기';
    $('dmPlay').setAttribute('aria-pressed', 'false');
  }
  const restartPreview = () => { if (preview) startPreview(); };

  // ---------- 머리줄·도구 ----------
  $('dmName').addEventListener('change', () => { const v = $('dmName').value.trim(); if (v && v !== pat.name) { record(); pat.name = v.slice(0, 40); render(); } });
  $('dmBars').addEventListener('change', () => {
    const bars = Number($('dmBars').value) === 2 ? 2 : 1;
    if (bars === pat.bars) return;
    record();
    // 1 → 2마디: 첫 마디를 그대로 이어 붙인다. 2 → 1마디: 둘째 마디를 버린다
    Object.keys(pat.grid).forEach((id) => { const r = pat.grid[id]; pat.grid[id] = bars === 2 ? r.slice(0, 16).concat(r.slice(0, 16)) : r.slice(0, 16); if (!pat.grid[id].some((v) => v > 0)) delete pat.grid[id]; });
    pat.bars = bars;
    render();
    restartPreview();
  });
  $('dmFeel').addEventListener('change', () => { record(); pat.feel = $('dmFeel').value === 'straight' ? 'straight' : 'swing'; if (pat.feel === 'swing' && pat.swing < 0.55) pat.swing = 0.64; render(); restartPreview(); });
  $('dmSwing').addEventListener('input', () => { pat.swing = Math.min(0.75, Math.max(0.5, Number($('dmSwing').value) / 100)); render(); });
  $('dmSwing').addEventListener('change', () => { restartPreview(); });
  $('dmCrash').addEventListener('change', () => { record(); pat.crashAfterFill = $('dmCrash').checked; render(); });
  $('dmComp').addEventListener('change', () => { record(); pat.comp = $('dmComp').checked; render(); });
  $('dmPage').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-page]');
    if (!b || b.dataset.page === page) return;
    page = b.dataset.page;
    render();
    restartPreview();
  });
  $('dmClear').addEventListener('click', () => {
    const g = gridOf();
    if (!Object.keys(g).length) return;
    record();
    if (page === 'fill') pat.fill = null; else pat.grid = {};
    render();
    status(page === 'fill' ? '필인 마디를 비웠어요.' : '기본 리듬을 비웠어요. 되돌리기로 돌아갈 수 있어요.');
  });
  $('dmUndo').addEventListener('click', undo);
  $('dmRedo').addEventListener('click', redo);
  $('dmPlay').addEventListener('click', () => (preview ? stopPreview() : startPreview()));
  $('dmLoad').addEventListener('change', () => {
    const v = $('dmLoad').value;
    if (!v) return;
    const src = v.startsWith('preset:') ? D.presetById(v.slice(7)) : D.library.get(v.slice(5));
    $('dmLoad').value = '';
    if (!src) return;
    record();
    pat = D.clone(D.normalize(src));
    page = 'grid';
    render();
    restartPreview();
    status(`‘${src.name}’을(를) 불러왔어요. 되돌리기로 돌아갈 수 있어요.`);
  });
  $('dmSave').addEventListener('click', () => {
    const name = ($('dmName').value || '').trim() || pat.name;
    const same = D.library.list().find((p) => p.name === name);
    if (same && !window.confirm(`‘${name}’이(가) 이미 있어요. 덮어쓸까요?`)) return;
    pat.name = name;
    const r = D.library.save(pat);
    if (!r) { status('저장하지 못했어요. 이 브라우저에서는 저장소를 쓸 수 없어요.'); return; }
    pat.id = r.pattern.id;
    openedSig = sig();
    fillLoad();
    status(r.overwritten ? `‘${name}’에 덮어썼어요.` : `‘${name}’을(를) 내 패턴에 저장했어요.`);
  });
  $('dmApply').addEventListener('click', () => {
    const cb = opts.onApply;
    const result = D.normalize(pat);
    close();
    if (cb) cb(result);
  });

  // ---------- 열고 닫기 ----------
  function close() {
    if (!dlg.open) return;
    stopPreview();
    stopAudition();
    closedByUs = true;
    dlg.close();
    if (opts.onClose) opts.onClose();
  }
  dlg.addEventListener('close', () => {
    if (closedByUs) { closedByUs = false; return; }
    stopPreview();
    stopAudition();
    if (opts.onClose) opts.onClose();
  });
  function requestClose() {
    if (sig() !== openedSig && !window.confirm('고친 패턴을 버리고 닫을까요?')) return;
    close();
  }
  $('dmCancel').addEventListener('click', requestClose);
  $('dmClose').addEventListener('click', requestClose);
  document.addEventListener('keydown', (e) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    requestClose();
  }, true);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });

  function open(o) {
    opts = o || {};
    pat = D.clone(D.normalize(opts.pattern) || D.normalize(D.PRESETS[0]));
    page = 'grid';
    undoStack = [];
    redoStack = [];
    focusCell = { inst: D.IDS[0], i: 0 };
    openedSig = sig();
    fillLoad();
    status('');
    render();
    dlg.showModal();
    dlg.focus({ preventScroll: true }); // 초점은 창 자체에 (12-24): showModal은 첫 단추 [메트로놈]에 초점을 줘서, 연 직후 Space가 드럼을 메트로놈으로 바꿨다 (app.js showDialog와 같은 일)
  }
  TT.DrumEditor = { open, get isOpen() { return dlg.open; } };
})(typeof window !== 'undefined' ? window : globalThis);
