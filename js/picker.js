/*
 * picker.js — 진행 고르기 창
 *  - 탭: 연습용 / 음악용 / 내 진행(저장한 진행 + 마지막으로 편집한 진행). 찾기 칸에 적으면 모든 탭에서 찾는다
 *  - 왼쪽 목록에서 고르면 오른쪽에 설명과 마디 차트(도수 포함). [이 진행으로] 또는 Enter·두 번 누르기로 바꾼다
 *  - ProgPicker.open({ current, at, tonic, customProg, onUse(prog), onEdit(prog), onClose })
 *    at: 처음 고를 칸(지금 곡이 시작한 진행). 목록에서 그 칸을 고르고 '지금 곡' 표시. current와 달리 [이 진행으로]는 그대로 곡을 새로 시작
 *    prog = { source: 'preset'|'saved'|'custom'|'song', id, name, text, key }
 *  - 탭: 연습용 / 음악용 / 내 진행 / 내 곡 (작곡에서 저장한 곡. 프리에서는 그 곡의 코드로 반주)
 *  - 레벨은 여기서 고르지 않는다 (2026-12-03: 레벨은 학습 모드의 코스 순서). 탭은 연습용 · 음악용 · 내 진행 · 내 곡
 *  - 태그(장르·리듬) 단추로 내장 진행을 거른다. 묶음마다 하나, 다시 누르면 풀린다. 내 진행·내 곡에는 태그가 없다
 *  - 열 때 초점은 지금 곡 줄. 목록에서 글자를 치면 찾기 칸으로 가서 바로 찾는다 (12-04)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = TT.theory;
  const PR = TT.presets;
  const LIB = TT.progLibrary;
  const LN = TT.lines;
  const $ = (id) => document.getElementById(id);
  const dlg = $('pickDlg');
  if (!dlg) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const keyLabel = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? ' 마이너' : ' 메이저');
  const keyShort = (key) => TH.spellText(TH.keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? 'm' : '');
  const DRUM_NAMES = { swing: '스윙', shuffle: '셔플', bossa: '보사노바', ballad: '브러시 발라드', rock8: '록 8비트', funk16: '펑크 16비트' };

  function chordHTML(ch) {
    const r = ch.root;
    const acc = r.acc ? `<span class="acc">${r.acc > 0 ? '♯' : '♭'}</span>` : '';
    const q = ch.suffix ? `<span class="q">${TH.pretty(ch.suffix)}</span>` : '';
    const bass = ch.bass ? `<span class="bs">/${TH.spellText(ch.bass)}</span>` : '';
    return `<span class="cs"><span class="l">${r.letter}</span>${acc}${q}${bass}</span>`;
  }

  let opts = {};
  /* 탭 없음 (12-13, 사용자: "연습용 음악용 그 카테고리를 일단 없애고싶어" → "아니 내진행 내곡도 다 없애는거야 카테고리 속성은 속성인데 구분이 없이 다 나열되는거지"):
   *  내장 진행 · 내 진행 · 내 곡을 한 목록에 다 늘어놓는다. 갈래는 묶음 제목으로만 (ii–V 연습 · … · 내 진행 · 내 곡) */
  const filter = { genre: null, rhythm: null }; // 태그 거르기 (창을 열 때마다 풀린다)
  const TAGS = () => PR.TAG_GROUPS.filter((g) => g.id !== 'level'); // 레벨 태그는 쓰지 않는다
  const filtering = () => Object.values(filter).some(Boolean);
  let tab = 'load'; // 'load' 곡 불러오기 · 'roll' 돌리기 (12-13). 열 때마다 곡 불러오기로
  function setTab(t) {
    tab = t;
    const roll = t === 'roll';
    const reco = t === 'reco';
    $('pkTabs').querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === t)));
    // 탭을 바꿔도 창 크기 · 자리가 그대로이게 (UI가 갑자기 나타나거나 밀리지 않게): 찾기 · 태그 줄 · 아래 단추는 자리를 남긴 채 감추고, 목록 자리에 돌리기 · 추천곡이 들어간다
    dlg.classList.toggle('is-roll', roll);
    dlg.classList.toggle('is-reco', reco);
    dlg.querySelector('.pk-body').hidden = roll || reco;
    $('pkRoll').hidden = !roll;
    $('pkReco').hidden = !reco;
    if (roll && opts.onRoll) opts.onRoll(); // 돌리기 칩은 app.js가 그린다
    // 돌리기 단추는 [이 진행으로 곡 시작] 자리에 (12-13, 사용자: "돌리기 버튼이 곡 불러오기에 이 진행으로 곡 시작 위치에 있어야하고 돌리기를 누르면 그냥 바로 반영되어서 모달 닫히게끔")
    if (roll) { $('pkUse').textContent = '돌리기'; $('pkUse').disabled = false; } else if (reco) renderReco(); else renderList();
    $('pkRollNow').disabled = roll || !opts.onRollGo; // 돌리기 탭에서는 아래 큰 [돌리기]가 같은 일이라 흐리게 (자리는 그대로)
  }
  let selId = null;  // 'preset:<id>' | 'saved:<id>' | 'custom' | 'song:<id>'
  let nowSel = null; // 지금 곡이 시작한 칸 (목록에 '지금 곡')
  let items = [];    // 지금 목록에 보이는 항목 (차례대로)
  let homeKey = false; // 내장 진행을 지금 키(으뜸음) 대신 진행의 원래 키로

  // 항목 하나 → 진행 { source, id, name, text, key }
  function progOf(item) {
    if (item.type === 'preset') {
      const key = PR.keyOf(item.p, homeKey || PR.isStd(item.p) ? item.p.key.pc : opts.tonic); // 스탠더드는 곡의 키로 (12-15 밤: 키도 곡의 일부. 열고 나서 키 상자로 옮길 수 있다)
      return { source: 'preset', id: item.p.id, name: item.p.name, text: PR.textIn(item.p, key.pc), key };
    }
    if (item.type === 'song') return { source: 'song', id: item.e.id, name: item.e.name, text: item.text, key: { pc: item.e.data.key.pc, mode: item.e.data.key.mode === 'minor' ? 'minor' : 'major' } };
    if (item.type === 'saved') return { source: 'saved', id: item.e.id, name: item.e.name, text: item.e.text, key: { pc: item.e.key.pc, mode: item.e.key.mode === 'minor' ? 'minor' : 'major' } };
    return Object.assign({}, opts.customProg, { source: 'custom', id: null });
  }
  const mineItems = () => LIB.list().map((e) => ({ type: 'saved', sel: `saved:${e.id}`, e, name: e.name, group: '내 진행' }))
    .concat(opts.customProg ? [{ type: 'custom', sel: 'custom', name: opts.customProg.name, group: '마지막으로 편집한 진행' }] : []);
  const songItems = () => (TT.songLibrary ? TT.songLibrary.list() : []).map((e) => {
    const g = TT.Song.fromJSON(e.data);
    return g && g.barsTotal ? { type: 'song', sel: `song:${e.id}`, e, name: e.name, group: '내 곡', text: g.toText() } : null;
  }).filter(Boolean);
  // 내장 진행 한 줄 (묶음 제목 아래로)
  const presetItem = (p) => ({ type: 'preset', sel: `preset:${p.id}`, p, name: p.name, group: PR.groupOf(p).name });

  function collect() {
    const q = $('pkSearch').value.trim();
    if (q) {
      const fold = (s) => String(s).toLowerCase().replace(/[\s–—\-·()]/g, '');
      const mine = mineItems().filter((it) => fold(it.name).includes(fold(q)) || (it.type === 'saved' && fold(it.e.text).includes(fold(q))));
      const songs = songItems().filter((it) => fold(it.name).includes(fold(q)) || fold(it.text).includes(fold(q)));
      const presets = PR.search(q).filter((p) => PR.matches(p, filter)).map((p) => presetItem(p));
      return filtering() ? presets : presets.concat(mine, songs); // 태그로 거르면 태그 없는 내 진행·내 곡은 뺀다
    }
    const presets = PR.LIST.filter((p) => PR.matches(p, filter)).map((p) => presetItem(p));
    return filtering() ? presets : presets.concat(mineItems(), songItems()); // 태그로 거르면 태그 없는 내 진행 · 내 곡은 뺀다
  }
  // 태그 단추 줄: 내장 진행이 보일 때만 (내 진행·내 곡 탭에서는 숨김, 찾는 중이면 보임)
  function renderFilters() {
    const box = $('pkFilters');
    const show = true;
    box.hidden = !show;
    if (!show) return;
    box.innerHTML = TAGS().map((g) => `<span class="pk-fgroup" role="group" aria-label="${esc(g.name)}"><span class="pk-fname">${esc(g.name)}</span>`
      + PR.usedTags(g.id).map((v) => `<button type="button" class="pk-chip pk-${g.id}" data-fg="${g.id}" data-fv="${esc(v.id)}" aria-pressed="${filter[g.id] === v.id}" title="${esc(g.id === 'level' ? `레벨 ${v.name}` : v.name)}">${esc(g.id === 'level' ? v.id : v.name)}</button>`).join('')
      + '</span>').join('')
      + (filtering() ? '<button type="button" class="pk-chip pk-clear" data-fclear="1">태그 풀기</button>' : '');
  }
  // 목록 한 줄의 태그 (장르 · 리듬)
  function tagChips(p, lead = '') {
    const tags = PR.tagsOf(p).filter((t) => t.group !== 'level');
    return `<span class="pk-tags">${lead}${tags.map((t) => `<span class="pk-tag pk-${t.group}">${esc(t.group === 'level' ? `레벨 ${t.id}` : t.name)}</span>`).join('')}${PR.isStd(p) ? themeTag(p, '테마') : ''}</span>`;
  }
  /* 스탠더드의 테마 칩 (12-15 밤): 이 컴퓨터에 테마가 있으면 또렷이, 없으면 흐리게 (숨기지 않는다) */
  const themeOf = (p) => (TT.themes && TT.themes[p.id]) || null;
  function themeTag(p, label) {
    const th = themeOf(p);
    const on = !!th && !(opts.reco && opts.reco.themeOn === false);
    const why = !th ? '이 곡의 테마(멜로디)가 이 컴퓨터에 없어요. 테마 없이 처음부터 솔로로 쳐요'
      : !on ? '설정에서 [곡에 멜로디가 있으면 테마와 섞어 치기]가 꺼져 있어요'
        : '첫 바퀴는 잼 파트너가 곡의 멜로디(테마)를 그대로 치고, 그다음 바퀴부터 솔로해요. 솔로에서도 가끔 테마를 인용해요';
    return `<span class="pk-tag pk-theme${on ? '' : ' is-off'}" title="${esc(why)}">${esc(label)}</span>`;
  }
  /* 추천곡 (12-15 밤, 사용자: "야 왔어? 오늘은 뭐할래? 나 : 몰라 피곤해 기타 띵띵이고싶어 잼파트너 : 야 그러면 내가 어텀리브스라는 노래 추천해줄게" →
   *  "추천곡 : 어텀리브스 곡 소개 : 어쩌구 저쩌구 스윙 어쩌구 2-5-1진행과 어쩌구저쩌구 … 곡소개에 어째든 코드진행에 관한얘기를 꼭 넣고 나머지 사사로운 배경지식이나 이런거 설명해줘도 내가 호감쌓고 하기좋겠다"):
   *  잼 파트너가 스탠더드를 하나 권한다 (presets.js RECO 차례). [다른 곡]이면 다음 곡, [좋아, 이 곡으로]면 그 곡을 곡의 키 · 빠르기로 열고 연주자 모드로 시작 (app.js recoGo) */
  let recoAt = 0; // 지금 권하는 곡 (RECO의 차례)
  let recoN = 0;  // 이번에 연 뒤 [다른 곡]을 누른 수 (말을 바꾼다)
  function recoItem() { const L = PR.standards(); return L.length ? L[((recoAt % L.length) + L.length) % L.length] : null; }
  function renderReco() {
    const p = recoItem();
    const box = $('pkReco');
    if (!p) { box.innerHTML = '<p class="pk-empty">권할 곡이 없어요.</p>'; $('pkUse').disabled = true; return; }
    const L = PR.standards();
    const hi = recoN ? ['그럼 이건 어때요?', '이것도 좋아요.', '이건요?'][(recoN - 1) % 3] : '왔어요? 오늘은 이 곡 어때요?';
    box.innerHTML = `<p class="rc-hi"><span class="rc-who">잼 파트너</span>${esc(hi)}</p>`
      + `<div class="rc-row"><span class="rc-lab">추천곡</span><div><h3 class="rc-name">${esc(p.name)}</h3>`
      + `<p class="rc-meta">${esc(keyLabel(PR.keyOf(p, p.key.pc)))} · ${esc(p.form || `${PR.barCount(p)}마디`)} · ${esc(DRUM_NAMES[p.drum] || p.drum)} ${p.bpm || ''} BPM ${themeTag(p, '첫 바퀴는 테마')}</p></div></div>`
      + `<div class="rc-row"><span class="rc-lab">곡 소개</span><div><p class="rc-talk">${esc(p.talk || p.desc)}</p>${p.story ? `<p class="rc-story">${esc(p.story)}</p>` : ''}</div></div>`
      + '<div class="rc-row"><span class="rc-lab"></span><div><button type="button" class="btn small" id="rcNext">다른 곡</button></div></div>';
    $('pkUse').disabled = false;
    $('pkUse').textContent = '좋아, 이 곡으로';
    $('pkSummary').textContent = `${L.indexOf(p) + 1} / ${L.length}`;
  }
  // 목록 한 줄: 이름, 마디 수, 앞 코드 몇 개
  function preview(prog, n = 6) {
    const r = TH.parseProgression(prog.text);
    const shown = r.slots.slice(0, n).map((s) => TH.pretty(s.chord.ascii)).join(' ');
    return { bars: r.barCount, chords: shown + (r.slots.length > n ? ' …' : ''), r };
  }
  function renderList() {
    items = collect();
    const searching = !!$('pkSearch').value.trim();
    renderFilters();
    if (!items.length) {
      $('pkList').innerHTML = `<p class="pk-empty">${filtering() ? '이 태그에 맞는 진행이 없어요. [태그 풀기]로 다시 다 봐요.' : searching ? '찾는 진행이 없어요.' : '진행이 없어요.'}</p>`;
      renderPreview(null);
      return;
    }
    if (!items.some((it) => it.sel === selId)) selId = items[0].sel;
    let group = null;
    const html = [];
    items.forEach((it) => {
      if (it.group !== group) {
        group = it.group;
        html.push(`<h3 class="pk-group${it.groupSub ? ' lv' : ''}">${esc(group)}${it.groupSub ? `<span class="pk-gsub">${esc(it.groupSub)}</span>` : ''}</h3>`);
      }
      const pv = preview(progOf(it));
      const on = it.sel === selId;
      const now = it.sel === nowSel ? '<span class="pk-tag pk-now">지금 곡</span>' : '';
      html.push(`<button type="button" class="pk-item${on ? ' is-sel' : ''}" data-sel="${esc(it.sel)}" aria-pressed="${on}" tabindex="${on ? 0 : -1}">`
        + `<span class="pk-name">${esc(it.name)}</span><span class="pk-bars">${pv.bars}마디</span>`
        + `<span class="pk-chords">${esc(pv.chords)}</span>${it.type === 'preset' ? tagChips(it.p, now) : now ? `<span class="pk-tags">${now}</span>` : ''}</button>`);
    });
    $('pkList').innerHTML = html.join('');
    renderPreview(items.find((it) => it.sel === selId));
  }
  function renderPreview(it) {
    const box = $('pkPreview');
    if (!it) { box.innerHTML = ''; $('pkUse').disabled = true; $('pkEdit').disabled = true; $('pkSummary').textContent = ''; return; }
    const prog = progOf(it);
    const r = TH.parseProgression(prog.text);
    const lk = LN.localKeys(r.slots.map((s) => s.chord), prog.key); // 잠깐 다른 키로 가는 곳은 그 키의 도수로
    const bars = [];
    r.slots.forEach((s, i) => { (bars[s.bar] = bars[s.bar] || []).push(Object.assign({ lk: lk[i] }, s)); });
    const chart = bars.filter(Boolean).map((slots, b) => `<div class="pk-bar"><span class="pk-num">${b + 1}</span><div class="pk-slots">`
      + slots.map((s) => `<span class="pk-slot" style="--beats:${s.beats}">${chordHTML(s.chord)}<span class="pk-roman">${esc(TH.romanOf(s.chord, s.lk.tonicized ? s.lk : prog.key))}${s.lk.tonicized && !LN.sameKey(s.lk, prog.key) ? `<i class="pk-lk">${esc(keyShort(s.lk))}</i>` : ''}</span></span>`).join('')
      + '</div></div>').join('');
    const g = it.type === 'preset' ? PR.groupOf(it.p) : null;
    const desc = it.type === 'preset' ? it.p.desc : it.type === 'saved' ? '내가 저장한 진행이에요.' : it.type === 'song'
      ? (opts.songMode ? '작곡에서 저장한 곡이에요. 목표음까지 그대로 불러와요.' : '작곡에서 저장한 곡이에요. 프리에서는 이 곡의 코드로 반주해요 (목표음은 안 보여요).')
      : '진행 편집 창에서 마지막으로 적용한 진행이에요.';
    const drum = it.type === 'preset' && it.p.drum && it.p.drum !== 'swing' ? `<p class="pk-drum">드럼은 ‘${esc(DRUM_NAMES[it.p.drum] || it.p.drum)}’ 패턴이 잘 맞아요. 이 진행으로 곡을 시작하면 그 드럼으로 켜져요 (바꾸려면 드럼 게이지 옆 [드럼머신…]).</p>` : '';
    const tags = it.type === 'preset' ? `<p class="pk-tags pk-ptags">${PR.tagsOf(it.p).filter((t) => t.group !== 'level').map((t) => `<span class="pk-tag pk-${t.group}">${esc(t.name)}</span>`).join('')}</p>` : '';
    box.innerHTML = `<p class="pk-kicker">${esc(g ? g.name : it.group)}</p>`
      + `<h3 class="pk-title">${esc(it.name)}</h3>`
      + tags
      + `<p class="pk-meta">${r.barCount}마디 · ${esc(keyLabel(prog.key))}</p>`
      + keyChoice(it)
      + `<p class="pk-desc">${esc(desc)}</p>`
      + (it.type === 'preset' && prog.key.pc !== it.p.key.pc ? `<p class="pk-keynote">설명의 음이름은 기본 키(${esc(keyLabel(it.p.key))}) 기준이에요. 차트는 지금 키로 보여 줘요.</p>` : '')
      + drum
      + `<div class="pk-chart">${chart}</div>`
      + (g ? `<p class="pk-gdesc">${esc(g.desc)}</p>` : '');
    if (it.type === 'song') box.innerHTML += `<p class="pk-del"><button type="button" class="btn small" data-del-song="${esc(it.e.id)}">이 곡 지우기</button></p>`;
    const current = opts.current && it.sel === opts.current;
    $('pkUse').disabled = false;
    $('pkEdit').disabled = it.type === 'song' && !!opts.songMode; // 작곡에서 내 곡은 그대로 불러온다
    $('pkUse').textContent = current ? '지금 진행 (닫기)' : it.type === 'song' && opts.songMode ? '이 곡 불러오기' : opts.songMode ? '이 진행으로 곡 시작' : '이 진행으로';
    $('pkSummary').textContent = `${items.findIndex((x) => x.sel === it.sel) + 1} / ${items.length}`;
  }
  // 내장 진행: 지금 키(으뜸음)로 열지, 진행의 원래 키로 열지 (둘이 다를 때만)
  function keyChoice(it) {
    if (it.type !== 'preset') return '';
    const now = PR.keyOf(it.p, opts.tonic);
    if (now.pc === it.p.key.pc) return '';
    const b = (home, key) => `<button type="button" data-home="${home ? 1 : 0}" aria-pressed="${homeKey === home}">${home ? '원래 키' : '지금 키'} (${esc(keyLabel(key))})</button>`;
    return `<div class="pk-keys ed-toggle" role="group" aria-label="이 진행을 열 키">${b(false, now)}${b(true, it.p.key)}</div>`;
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
    renderPreview(items.find((it) => it.sel === sel));
  }

  // ---------- 열고 닫기 ----------
  function open(o) {
    opts = o || {};
    // 처음 고를 칸: 지금 곡이 시작한 진행(at)
    selId = opts.at || opts.current || null;
    nowSel = opts.at || opts.current || null;
    Object.keys(filter).forEach((k) => { filter[k] = null; });
    $('pkSearch').value = '';
    $('pkTitle').textContent = opts.songMode ? '곡 시작 · 불러오기' : '진행 고르기';
    recoAt = opts.reco && Number.isInteger(opts.reco.at) ? opts.reco.at : 0;
    recoN = 0;
    renderList();
    // 앱을 켜고 처음 열 때만 추천곡 탭으로 (12-15 밤: 잼 파트너가 "왔어요?" 하고 맞는다). 그다음부터는 예전처럼 곡 불러오기로
    const first = !opened && !!opts.onReco;
    opened = true;
    setTab(first ? 'reco' : 'load');
    dlg.showModal();
    const el = first ? $('pkUse') : $('pkList').querySelector('.pk-item.is-sel') || $('pkSearch');
    el.focus({ preventScroll: true });
    if (el.classList.contains('pk-item')) el.scrollIntoView({ block: 'center' }); // 지금 진행이 목록 가운데에
  }
  let opened = false; // 이 앱에서 창을 연 적이 있나 (처음만 추천곡 탭으로)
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
    if (tab === 'roll') { const go = opts.onRollGo; close(); if (go) go(); return; } // 돌리기: 곡을 지어 열고 창은 닫는다
    if (tab === 'reco') { // 추천곡: 곡의 키로 열고 연주자 모드로 시작 (app.js recoGo)
      const p = recoItem();
      const cb = opts.onReco;
      if (!p) return;
      const prog = { source: 'preset', id: p.id, name: p.name, text: PR.textIn(p, p.key.pc), key: PR.keyOf(p, p.key.pc) };
      close();
      if (cb) cb(prog);
      return;
    }
    const it = items.find((x) => x.sel === selId);
    if (!it) return;
    const cb = opts.onUse;
    const same = opts.current && it.sel === opts.current;
    const prog = progOf(it);
    close();
    if (cb && !same) cb(prog);
  }
  function edit() {
    const it = items.find((x) => x.sel === selId);
    if (!it) return;
    const cb = opts.onEdit;
    const prog = progOf(it);
    close();
    if (cb) cb(prog);
  }

  // ---------- 입력 ----------
  $('pkTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b || b.dataset.tab === tab) return;
    if (e.detail) b.blur();
    setTab(b.dataset.tab);
  });
  // 찾기·태그로 목록이 바뀌면 맨 위로 (첫 결과가 골라지는데 스크롤이 남아 붙어 있는 묶음 제목 위로 숨었다)
  const toTop = () => { $('pkList').scrollTop = 0; };
  $('pkSearch').addEventListener('input', () => { renderList(); toTop(); });
  // 태그 단추: 묶음마다 하나만. 같은 단추를 다시 누르면 풀린다
  $('pkFilters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.fclear) Object.keys(filter).forEach((k) => { filter[k] = null; });
    else filter[b.dataset.fg] = filter[b.dataset.fg] === b.dataset.fv ? null : b.dataset.fv;
    renderList();
    toTop();
    const again = $('pkFilters').querySelector(b.dataset.fclear ? '.pk-chip' : `[data-fg="${b.dataset.fg}"][data-fv="${b.dataset.fv}"]`);
    if (again && e.detail === 0) again.focus(); // 키보드로 눌렀으면 초점을 그 단추에 둔다
  });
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
      // 목록에 초점이 있어도 글자를 치면 바로 찾기 (창은 지금 곡 줄에 초점을 두고 열린다)
      e.preventDefault();
      const q = $('pkSearch');
      q.value += e.key;
      q.focus();
      renderList();
      toTop();
    } else if (e.key === 'Backspace') { e.preventDefault(); $('pkSearch').focus(); }
  });
  $('pkPreview').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-song]');
    if (del) {
      const entry = TT.songLibrary.get(del.dataset.delSong);
      if (!entry || !window.confirm(`‘${entry.name}’ 곡을 지울까요? 되돌릴 수 없어요.`)) return;
      TT.songLibrary.remove(entry.id);
      if (opts.onDeleteSong) opts.onDeleteSong(entry);
      selId = null;
      renderList();
      return;
    }
    const b = e.target.closest('[data-home]');
    if (!b) return;
    homeKey = b.dataset.home === '1';
    renderList();
  });
  $('pkReco').addEventListener('click', (e) => {
    if (!e.target.closest('#rcNext')) return;
    recoAt = ((recoAt + 1) % PR.standards().length + PR.standards().length) % PR.standards().length;
    recoN++;
    if (opts.onRecoAt) opts.onRecoAt(recoAt);
    renderReco();
    if (!e.detail) $('rcNext').focus(); // 키보드로 눌렀으면 초점을 그 단추에 (다시 그려서 새 단추)
  });
  $('pkUse').addEventListener('click', use);
  $('pkEdit').addEventListener('click', edit);
  $('pkNew').addEventListener('click', () => { const cb = opts.onNew; close(); if (cb) cb(); }); // 새 빈 곡 (12-13)
  $('pkRollNow').addEventListener('click', () => { const go = opts.onRollGo; close(); if (go) go(); }); // 곡 불러오기에서 바로 돌리기: 돌리기 탭의 설정 그대로 (12-13)
  $('pkClose').addEventListener('click', close);
  // Esc: 창 안 어디에 초점이 있든 문서 단계에서 먼저 받는다 (편집 창과 같은 방식)
  document.addEventListener('keydown', (e) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if ($('pkSearch').value && document.activeElement === $('pkSearch')) { $('pkSearch').value = ''; renderList(); return; }
    close();
  }, true);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  TT.ProgPicker = { open, get isOpen() { return dlg.open; } };
})(typeof window !== 'undefined' ? window : globalThis);
