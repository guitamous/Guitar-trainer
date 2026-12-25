/*
 * picker.js — 곡 고르기 창 (내 곡)
 *  12-17 밤: 내장 진행 · 연습용 · 스탠더드 · 추천곡 · 돌리기 · 내 진행을 지우고 '내 곡'만 (사용자: "이 어플은 리얼북에 지판달린정도로만 두자" · "모든곡 싹 지워")
 *  - 목록은 코드진행 편집 패널에서 [저장]한 곡. 찾기 칸에 적으면 이름 · 코드로 찾는다
 *  - 목록에서 한 번 누르면 고르기. [이 곡 불러오기] 또는 Enter · 두 번 누르기로 바꾼다
 *  - 아래 줄 'N / M' 옆 [이 곡 지우기]: 고른 곡을 내 곡에서 지운다 (물어보고). 12-24: 가려 둔 오른쪽 미리 보기(마디 차트) 안에만 있어서 못 지우던 것을 옮기고, 미리 보기는 코드째 지움
 *  - 12-25: 주문서와 한 창 (사용자: "곡 불러오기에 주문서가 붙어있어야하는데 두 모달을 잘 합쳐줄래?") — 왼쪽이 이 목록, 오른쪽이 주문서(app.js). 고른 곡이 바뀌면 onSelect(prog)로 알려서 주문서 머리의 곡 이름이 따라간다
 *  - ProgPicker.open({ at, onUse(prog), onSelect(prog | null), onNew(), onDeleteSong(entry), onClose }) · selected() · close()
 *    at: 처음 고를 칸('song:<id>'). prog = { source: 'song', id, name, text, key }
 *  - 열 때 초점은 지금 곡 줄. 목록에서 글자를 치면 찾기 칸으로 가서 바로 찾는다 (12-04)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = TT.theory;
  const $ = (id) => document.getElementById(id);
  const dlg = $('pickDlg');
  if (!dlg) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let opts = {};
  let selId = null;  // 'song:<id>'
  let nowSel = null; // 지금 곡 (목록에 '지금 곡')
  let items = [];    // 지금 목록에 보이는 항목 (차례대로)

  // 항목 하나 → 곡 { source: 'song', id, name, text, key }
  const progOf = (it) => ({ source: 'song', id: it.e.id, name: it.e.name, text: it.text, key: { pc: it.e.data.key.pc, mode: it.e.data.key.mode === 'minor' ? 'minor' : 'major' } });
  const songItems = () => (TT.songLibrary ? TT.songLibrary.list() : []).map((e) => {
    const g = TT.Song.fromJSON(e.data);
    return g && g.barsTotal ? { sel: `song:${e.id}`, e, name: e.name, text: g.toText() } : null;
  }).filter(Boolean);
  function collect() {
    const q = $('pkSearch').value.trim();
    if (!q) return songItems();
    const fold = (s) => String(s).toLowerCase().replace(/[\s–—\-·()]/g, '');
    return songItems().filter((it) => fold(it.name).includes(fold(q)) || fold(it.text).includes(fold(q)));
  }
  function preview(prog, n = 6) {
    const r = TH.parseProgression(prog.text);
    const shown = r.slots.slice(0, n).map((s) => TH.pretty(s.chord.ascii)).join(' ');
    return { bars: r.barCount, chords: shown + (r.slots.length > n ? ' …' : '') };
  }
  function renderList() {
    items = collect();
    const searching = !!$('pkSearch').value.trim();
    if (!items.length) {
      $('pkList').innerHTML = `<p class="pk-empty">${searching ? '찾는 곡이 없어요.' : '아직 곡이 없어요. [새 빈 곡]으로 코드를 넣고, 코드진행 편집의 [저장]으로 남겨요.'}</p>`;
      renderFoot(null);
      return;
    }
    if (!items.some((it) => it.sel === selId)) selId = items[0].sel;
    $('pkList').innerHTML = '<h3 class="pk-group">내 곡</h3>' + items.map((it) => {
      const pv = preview(progOf(it));
      const on = it.sel === selId;
      const now = it.sel === nowSel ? '<span class="pk-tags"><span class="pk-tag pk-tag-now">지금 곡</span></span>' : ''; // 딱지 이름은 아래 '지금 곡' 띠(.pk-now)와 겹치지 않게 (겹쳐서 띠의 격자 · 안쪽 여백이 딱지에 걸려 큰 금색 덩어리가 됐다, 12-24)
      return `<button type="button" class="pk-item${on ? ' is-sel' : ''}" data-sel="${esc(it.sel)}" aria-pressed="${on}" tabindex="${on ? 0 : -1}">`
        + `<span class="pk-name">${esc(it.name)}</span><span class="pk-bars">${pv.bars}마디</span><span class="pk-chords">${esc(pv.chords)}</span>${now}</button>`;
    }).join('');
    renderFoot(items.find((it) => it.sel === selId));
  }
  // 아래 줄: 고른 곡이 몇째인지 · [이 곡 지우기] · [이 곡 불러오기]. 고른 곡이 없으면(빈 목록 · 찾는 곡 없음) 두 단추는 회색 — 숨기지 않는다
  function renderFoot(it) {
    $('pkUse').disabled = $('pkDel').disabled = !it;
    if (opts.onSelect) opts.onSelect(it ? progOf(it) : null); // 주문서 쪽이 '어느 곡의 주문인지'를 따라가게 (12-25)
    $('pkSummary').textContent = it ? `${items.findIndex((x) => x.sel === it.sel) + 1} / ${items.length}` : '';
  }
  function select(sel, focus) {
    selId = sel;
    $('pkList').querySelectorAll('.pk-item').forEach((b) => {
      const on = b.dataset.sel === sel;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) {
        b.scrollIntoView({ block: 'nearest' });
        if (focus) b.focus({ preventScroll: true });
      }
    });
    renderFoot(items.find((it) => it.sel === sel));
  }

  function open(o) {
    opts = o || {};
    selId = opts.at || null;
    nowSel = opts.at || null;
    $('pkSearch').value = '';
    renderList();
    dlg.showModal();
    const el = $('pkList').querySelector('.pk-item.is-sel') || $('pkSearch');
    el.focus({ preventScroll: true });
    if (el.classList.contains('pk-item')) el.scrollIntoView({ block: 'center' }); // 지금 곡이 목록 가운데에
  }
  let closedByUs = false;
  function close() {
    if (!dlg.open) return;
    closedByUs = true;
    dlg.close();
    if (opts.onClose) opts.onClose();
  }
  dlg.addEventListener('close', () => {
    if (closedByUs) { closedByUs = false; return; }
    if (opts.onClose) opts.onClose();
  });
  function use() {
    const it = items.find((x) => x.sel === selId);
    if (!it) return;
    const cb = opts.onUse;
    const prog = progOf(it);
    close();
    if (cb) cb(prog);
  }

  // 찾기로 목록이 바뀌면 맨 위로
  const toTop = () => { $('pkList').scrollTop = 0; };
  $('pkSearch').addEventListener('input', () => { renderList(); toTop(); });
  $('pkSearch').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); const first = $('pkList').querySelector('.pk-item.is-sel') || $('pkList').querySelector('.pk-item'); if (first) select(first.dataset.sel, true); }
    else if (e.key === 'Enter') { e.preventDefault(); use(); }
  });
  $('pkList').addEventListener('click', (e) => {
    const b = e.target.closest('.pk-item');
    if (!b) return;
    if (e.detail >= 2 && b.dataset.sel === selId) { use(); return; } // 두 번 누르면 바로
    select(b.dataset.sel, false);
  });
  $('pkList').addEventListener('keydown', (e) => {
    const all = Array.from($('pkList').querySelectorAll('.pk-item'));
    const i = all.findIndex((b) => b.dataset.sel === selId);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const j = Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      if (all[j]) select(all[j].dataset.sel, true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const b = e.key === 'Home' ? all[0] : all[all.length - 1];
      if (b) select(b.dataset.sel, true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      use();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'Process' || e.isComposing)) {
      $('pkSearch').focus(); // 한글 입력(조합 중): 찾기 칸으로 옮겨 그 칸에서 조합되게
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && e.key !== ' ') {
      e.preventDefault(); // 목록에 초점이 있어도 글자를 치면 바로 찾기
      const q = $('pkSearch');
      q.value += e.key;
      q.focus();
      renderList();
      toTop();
    } else if (e.key === 'Backspace') { e.preventDefault(); $('pkSearch').focus(); }
  });
  // 이 곡 지우기: 목록에서 고른 곡을 (물어보고) 내 곡에서 지운다. 지운 뒤에는 그 자리의 다음 곡을 고른다 (맨 위로 튀지 않게 · 마지막 곡이었으면 그 앞 곡)
  $('pkDel').addEventListener('click', () => {
    const i = items.findIndex((x) => x.sel === selId);
    const entry = i < 0 ? null : TT.songLibrary.get(items[i].e.id);
    if (!entry || !window.confirm(`‘${entry.name}’ 곡을 지울까요? 되돌릴 수 없어요.`)) return;
    if (!TT.songLibrary.remove(entry.id)) return; // 못 지웠으면(저장소를 쓸 수 없는 환경) 목록도 지금 곡도 그대로
    if (opts.onDeleteSong) opts.onDeleteSong(entry);
    const near = items[i + 1] || items[i - 1];
    selId = near ? near.sel : null;
    renderList();
    const el = $('pkList').querySelector('.pk-item.is-sel');
    if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus({ preventScroll: true }); } // 초점은 목록으로: 화살표 · Enter가 이어지고, Space · Enter가 지우기 단추를 또 누르지 않게
    else $('pkSearch').focus({ preventScroll: true });
  });
  $('pkUse').addEventListener('click', use);
  $('pkNew').addEventListener('click', () => { const cb = opts.onNew; close(); if (cb) cb(); }); // 새 빈 곡 (12-13)
  $('pkClose').addEventListener('click', close);
  // Esc: 창 안 어디에 초점이 있든 문서 단계에서 먼저 받는다
  document.addEventListener('keydown', (e) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if ($('pkSearch').value && document.activeElement === $('pkSearch')) { $('pkSearch').value = ''; renderList(); return; }
    close();
  }, true);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  TT.ProgPicker = { open, close, selected: () => { const it = items.find((x) => x.sel === selId); return it ? progOf(it) : null; }, get isOpen() { return dlg.open; } };
})(typeof window !== 'undefined' ? window : globalThis);
