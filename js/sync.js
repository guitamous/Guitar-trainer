/*
 * sync.js — 저장소의 data/ 폴더를 DB처럼: 앱을 켤 때마다 읽고, 바뀌면 저절로 쓴다 (12-13)
 *  사용자: "어플 킬떄마다 DB JS?과 항시 연동하기 해서 자동저장되는 시스템이어야해 물론 폰에서는 안되고 pc에서만"
 *          · "두개로 가자 성격이 다르니까" · "핸드정도가 아니라 아예 DB로 가야할거야 각종 기본세팅되어야하는 설정이 계속 저장되면 좋을것같아서"
 *  - 파일 둘: data/db.js (손 모양 · 문장 · 기피 · 게이지 + 기본 설정) · data/songs.js (내 곡 · 내 진행 · 내 드럼)
 *    기기마다 다른 것(음량 · 지금 연 곡과 그 그루브 · 보기 상태)은 넣지 않는다 (LOCAL)
 *  - 읽기: index.html이 <script>로 두 파일을 먼저 불러 둔다 (파일로 열어도 · GitHub Pages에서도 · 폰에서도 읽힌다).
 *    파일의 savedAt이 이 브라우저가 마지막으로 맞춘 것보다 새로우면(다른 컴퓨터에서 쓰고 git으로 받아 온 것) 이 브라우저 저장 공간에 들인다. app.js가 읽기 전에
 *  - 쓰기: PC의 크롬 · 엣지에서 [폴더 연결]로 data/ 폴더를 한 번 고르면 (File System Access), 저장 공간이 바뀔 때마다 1초 모았다가 두 파일을 쓴다.
 *    폴더는 IndexedDB에 기억한다. 크롬이 다시 허락을 물으면 앱을 처음 누를 때 묻는다
 *  - 커밋 · 푸시는 사용자가 말할 때 (CLAUDE.md)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const SETTINGS = 'chordtone-target/v2';
  const LISTS = ['chordtone-target/songs/v1', 'chordtone-target/progressions/v1', 'chordtone-target/drums/v1'];
  const META = 'chordtone-target/sync'; // { db: 마지막으로 맞춘 파일의 savedAt, songs: … }
  // 기기마다 다른 것: 음량 · 소리 크기 · 지금 연 곡과 그 그루브 · 보기 상태
  const LOCAL = ['volume', 'chordVol', 'bassVol', 'clickVol', 'targetVol', 'jamVol', 'jamSound', 'drumVolume', 'soloVol', 'quiet', 'chords', 'bass', 'targetSound',
    'mode', 'panelOpen', 'viewMore', 'jamRecOn', 'song', 'prog', 'customProg', 'drumCustom',
    'bpm', 'drums', 'click', 'drumPattern', 'drumSwing', 'drumFill', 'drumComp', 'drumHuman', 'bassStyle', 'compTone', 'jamTone', 'bandReact',
    'wipe1217', 'shufLeft', 'shufAll', 'hideScore', 'hideBoard']; // shufLeft · shufAll: 셔플 주머니는 기기마다 (12-22) // wipe1217: 12-17 밤 곡 비우기는 기기마다 한 번 (db.js로 넘어가면 다른 컴퓨터의 지금 곡이 안 비워진다)
  const PARTS = {
    db: { file: 'db.js', keys: [SETTINGS] },
    songs: { file: 'songs.js', keys: LISTS },
  };
  const LS = root.localStorage;
  const rawSet = LS ? Storage.prototype.setItem : null;
  const parse = (s, def) => { try { const v = JSON.parse(s); return v == null ? def : v; } catch (e) { return def; } };
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : isObj(v) ? Object.keys(v).sort().reduce((o, k) => { o[k] = sortKeys(v[k]); return o; }, {}) : v);
  const meta = () => parse(LS && LS.getItem(META), {}) || {};
  const setMeta = (m) => { if (LS) rawSet.call(LS, META, JSON.stringify(m)); };

  // 이 브라우저 저장 공간 → 파일에 담을 것
  function payload(part) {
    if (part === 'db') {
      const s = parse(LS.getItem(SETTINGS), {}) || {};
      const o = {};
      Object.keys(s).forEach((k) => { if (!LOCAL.includes(k)) o[k] = s[k]; });
      return { settings: sortKeys(o) };
    }
    const lists = {};
    LISTS.forEach((k) => { const a = parse(LS.getItem(k), null); if (Array.isArray(a)) lists[k] = a; });
    return { lists };
  }
  /* 파일 → 이 브라우저 저장 공간 (기기 것(LOCAL)은 남긴다).
   *  first: 이 브라우저가 처음 맞추는 때 — 이 브라우저에만 있던 것을 잃지 않게 합친다 (손 모양 · 기피는 모양마다 열쇠를 합치고, 내 곡 · 진행 · 드럼은 백업 가져오기처럼).
   *  그 뒤로는 파일 그대로 (한쪽에서 지운 것이 다른 쪽에서 되살아나지 않게) */
  function apply(part, data, first) {
    if (part === 'db' && isObj(data.settings)) {
      const mine = parse(LS.getItem(SETTINGS), {}) || {};
      const next = Object.assign({}, data.settings);
      LOCAL.forEach((k) => { if (k in mine) next[k] = mine[k]; else delete next[k]; });
      if (first) ['shapeFix', 'shapeAvoid'].forEach((k) => {
        const a = isObj(mine[k]) ? mine[k] : {};
        const b = isObj(next[k]) ? next[k] : {};
        const o = {};
        new Set(Object.keys(a).concat(Object.keys(b))).forEach((f) => { o[f] = Object.assign({}, isObj(a[f]) ? a[f] : {}, isObj(b[f]) ? b[f] : {}); });
        next[k] = o;
      });
      rawSet.call(LS, SETTINGS, JSON.stringify(next));
    }
    if (part === 'songs' && isObj(data.lists)) LISTS.forEach((k) => {
      if (!Array.isArray(data.lists[k])) return;
      let list = data.lists[k];
      if (first && TT.backup) { const mine = parse(LS.getItem(k), []); list = TT.backup.mergeList(data.lists[k], Array.isArray(mine) ? mine : [], true).list; }
      rawSet.call(LS, k, JSON.stringify(list));
    });
  }
  const fileText = (part, data) => `/* 자동 저장 파일 (js/sync.js가 씀 · 손으로 고치지 않아요) */\nwindow.TT_DATA = window.TT_DATA || {};\nwindow.TT_DATA.${part} = ${JSON.stringify(data, null, 1)};\n`;
  const fromText = (text) => { const m = /window\.TT_DATA\.\w+ = /.exec(text); const j = text.lastIndexOf(';'); if (!m || j < m.index) return null; return parse(text.slice(m.index + m[0].length, j), null); };

  /* 1) 켤 때: <script>로 읽어 둔 파일이 더 새로우면 들인다 (app.js보다 먼저) */
  const applied = [];
  if (LS) {
    const m = meta();
    const files = root.TT_DATA || {};
    Object.keys(PARTS).forEach((part) => {
      const f = files[part];
      if (!isObj(f) || !(Number(f.savedAt) > (m[part] || 0))) return;
      apply(part, f, !m[part]);
      m[part] = Number(f.savedAt);
      applied.push(part);
    });
    if (applied.length) setMeta(m);
  }

  /* 2) 폴더 연결 (PC 크롬 · 엣지) */
  const supported = typeof root.showDirectoryPicker === 'function' && typeof indexedDB !== 'undefined';
  let dir = null;          // 연결된 폴더
  let need = false;        // 폴더는 기억하는데 허락을 다시 받아야 한다
  let lastWrite = 0;
  let lastErr = '';
  const listeners = [];
  const changed = () => listeners.forEach((f) => { try { f(status()); } catch (e) { /* */ } });
  const idb = (fn) => new Promise((res, rej) => {
    const rq = indexedDB.open('chordtone-sync', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('h');
    rq.onerror = () => rej(rq.error);
    rq.onsuccess = () => { let tx; let r; try { tx = rq.result.transaction('h', 'readwrite'); r = fn(tx.objectStore('h')); } catch (e) { rej(e); return; } tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
  });
  async function readPart(part) {
    try { const fh = await dir.getFileHandle(PARTS[part].file); return fromText(await (await fh.getFile()).text()); } catch (e) { return null; }
  }
  // 연결된 폴더의 파일이 이 브라우저가 맞춘 것보다 새로우면 들이고 다시 연다 (한 번만)
  async function pull() {
    const m = meta();
    let got = false;
    for (const part of Object.keys(PARTS)) {
      const f = await readPart(part);
      if (isObj(f) && Number(f.savedAt) > (m[part] || 0)) { apply(part, f, !m[part]); m[part] = Number(f.savedAt); got = true; }
    }
    if (got) {
      setMeta(m);
      if (!sessionStorage.getItem('chordtone-sync/reloaded')) { sessionStorage.setItem('chordtone-sync/reloaded', '1'); root.location.reload(); return true; }
    }
    return false;
  }
  const timers = {};
  const written = {}; // 파일에 마지막으로 쓴 내용 (savedAt 빼고)
  /* 저장 기다리는 중 (12-13, 사용자: "자동저장 텀 동안 저장안되고있는 표시는 따로있어?"): 바뀐 게 아직 파일에 안 들어간 동안 (1초 남짓) 단추의 점이 빈 고리 */
  const pending = new Set();
  const setPending = (part, on) => { const was = pending.size > 0; if (on) pending.add(part); else pending.delete(part); if (was !== pending.size > 0) changed(); };
  function schedule(part) {
    if (!dir) return;
    clearTimeout(timers[part]);
    setPending(part, true);
    timers[part] = setTimeout(() => { write(part); }, 1000);
  }
  // 창을 닫거나 다른 데로 갈 때는 기다리지 않고 바로 쓴다 (1초 안에 닫아도 잃지 않게)
  const flush = () => { pending.forEach((part) => { clearTimeout(timers[part]); write(part); }); };
  root.addEventListener('pagehide', flush);
  if (root.document) root.document.addEventListener('visibilitychange', () => { if (root.document.visibilityState === 'hidden') flush(); });
  async function write(part) {
    if (!dir) return;
    const body = payload(part);
    const sig = JSON.stringify(body);
    if (written[part] === sig) { setPending(part, false); return; }
    const data = Object.assign({ savedAt: Date.now() }, body);
    try {
      // 바로 전 파일을 한 벌 남긴다 (db.bak.js · songs.bak.js): 잘못 지워진 것을 되살릴 수 있게 (12-13, 보이싱이 날아간 일 뒤에)
      try { const old = await (await (await dir.getFileHandle(PARTS[part].file)).getFile()).text(); if (old && old.includes('savedAt')) { const bh = await dir.getFileHandle(PARTS[part].file.replace('.js', '.bak.js'), { create: true }); const bw = await bh.createWritable(); await bw.write(old); await bw.close(); } } catch (e) { /* 처음이라 파일이 없다 */ }
      const fh = await dir.getFileHandle(PARTS[part].file, { create: true });
      const w = await fh.createWritable();
      await w.write(fileText(part, data));
      await w.close();
      written[part] = sig;
      setPending(part, false);
      const m = meta(); m[part] = data.savedAt; setMeta(m);
      lastWrite = data.savedAt; lastErr = '';
    } catch (e) { lastErr = '폴더에 쓰지 못했어요'; }
    changed();
  }
  async function begin(d) {
    dir = d; need = false;
    if (await pull()) return;
    // 지금 것과 파일이 같은지 맞춰 두고 (같으면 안 쓴다), 다르면 쓴다
    for (const part of Object.keys(PARTS)) {
      const f = await readPart(part);
      if (isObj(f)) { const { savedAt, ...rest } = f; written[part] = JSON.stringify(rest); }
      await write(part);
    }
    changed();
  }
  /* 고른 폴더가 맞나 (12-13. 엉뚱한 폴더에는 묻지도 않고 저장하지 않는다, 사용자: "data를 정확하게 고르지 않으면 님 제대로 고른거맞음? 원래 데이터안에도 자료가 없는데? 하고 검증좀 해줘"):
   *  저장소의 data 폴더에는 처음부터 db.js · songs.js(자동 저장 파일)가 들어 있다. 둘 다 없으면 묻는다.
   *  저장소 폴더(Guitar-trainer)를 골랐으면 안의 data 폴더를 쓸지 묻는다 */
  async function isDataDir(h) {
    let n = 0;
    for (const f of ['db.js', 'songs.js']) { try { const t = await (await (await h.getFileHandle(f)).getFile()).text(); if (t.includes('window.TT_DATA')) n++; } catch (e) { /* 없음 */ } }
    return n > 0;
  }
  async function connect(pick = () => root.showDirectoryPicker({ id: 'chordtone-data', mode: 'readwrite' }), ask = (m) => root.confirm(m), say = (m) => root.alert(m)) {
    if (!supported) return false;
    let d = null;
    for (let tries = 0; !d && tries < 5; tries++) { // [취소]면 고르는 창을 다시 연다 (창을 닫으면 pick이 던져서 끝난다)
      const h = await pick();
      if (await isDataDir(h)) { d = h; break; }
      let sub = null;
      try { sub = await h.getDirectoryHandle('data'); } catch (e) { /* 없음 */ }
      if (sub && (await isDataDir(sub))) { if (ask(`고른 '${h.name}' 폴더는 저장소 폴더 같아요. 그 안의 data 폴더에 저장할까요?\n\n[확인] 안의 data 폴더에 저장 · [취소] 다시 고르기`)) d = sub; }
      else say(`고른 '${h.name}' 폴더는 저장소의 data 폴더가 아니에요 (자동 저장 파일 db.js · songs.js가 없어요). 엉뚱한 폴더에는 저장하지 않아요.\n\n다시 고르는 창이 떠요: Guitar-trainer 안의 data 폴더를 골라 주세요.`); // 엉뚱한 폴더에는 절대 저장하지 않는다 (12-13, 사용자: "엉뚱한 폴더에는 절대(?) 저장안되게할래")
    }
    if (!d) return false;
    try { await idb((st) => st.put(d, 'dir')); } catch (e) { /* 기억 못 해도 이번엔 쓴다 */ }
    await begin(d);
    return true;
  }
  async function disconnect() {
    dir = null; need = false;
    try { await idb((st) => st.delete('dir')); } catch (e) { /* */ }
    changed();
  }
  async function regrant() { // 사용자가 누른 때만 (크롬이 허락 창을 띄울 수 있다)
    const d = await idb((st) => st.get('dir'));
    if (!d) return;
    if ((await d.requestPermission({ mode: 'readwrite' })) === 'granted') await begin(d);
  }
  if (supported && LS) {
    idb((st) => st.get('dir')).then(async (d) => {
      if (!d) return;
      const p = await d.queryPermission({ mode: 'readwrite' });
      if (p === 'granted') { await begin(d); return; }
      need = true; changed();
      // 크롬이 다시 물어야 하면: 앱을 처음 누를 때 (따로 단추를 띄우지 않는다)
      const once = () => { root.removeEventListener('pointerdown', once, true); regrant().catch(() => {}); };
      root.addEventListener('pointerdown', once, true);
    }).catch(() => {});
    // 저장 공간에 쓸 때마다 (앱의 save · 내 곡 저장 …) 해당 파일을 1초 뒤에 쓴다
    Storage.prototype.setItem = function (k, v) {
      rawSet.call(this, k, v);
      if (this !== LS) return;
      Object.keys(PARTS).forEach((part) => { if (PARTS[part].keys.includes(k)) schedule(part); });
    };
  }
  function status() { return { supported, connected: !!dir, need, pending: pending.size > 0, name: dir ? dir.name : '', lastWrite, error: lastErr, applied: applied.slice() }; }
  TT.sync = { LOCAL, PARTS, status, connect, disconnect, regrant, onChange: (f) => listeners.push(f), payload, fileText, fromText, _begin: begin }; // _begin: 시험용 (가짜 폴더를 끼운다)
})(typeof window !== 'undefined' ? window : globalThis);
