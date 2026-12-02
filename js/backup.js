/*
 * backup.js — 내보내기 · 가져오기: 이 브라우저에 저장된 것을 파일 하나로 옮긴다 (회사 PC ↔ 집 ↔ 폰)
 *  - 파일: { app: 'chordtone-target', format: 1, exported: ISO 시각, data: { 저장 키: 저장된 글 그대로 } }
 *  - 가져오기는 합친다 (지우지 않는다)
 *    목록(내 곡 · 내 진행 · 내 드럼 · 내 라인): id가 같으면 더 최근 것(updated·made)을. 둘 다 시각이 없으면(내 드럼) 가져온 쪽을.
 *      내 곡 · 내 진행 · 내 드럼은 이름이 같아도 같은 것으로 본다 (저장할 때 이름이 같으면 덮어쓰니까. id는 이 기기 것을 남긴다)
 *    연습 기록(라인 바퀴 수 · 익숙해요): 바퀴 수는 큰 쪽, 익숙해요는 어느 한쪽이라도 켜져 있으면
 *    설정·지금 곡: 고른 때만 덮어쓴다
 *  - 화면 없음. 단추·파일 읽기는 app.js
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const APP = 'chordtone-target';
  const FORMAT = 1;
  const SETTINGS = 'chordtone-target/v2';
  const PROGRESS = 'chordtone-target/licks/v1';
  const DAYS = 'chordtone-target/licks/days/v1'; // 날마다 친 바퀴 수 (연습 기록)
  // 목록 저장소: 키 → 이름 · 같은 것으로 볼 기준
  const LISTS = Object.freeze([
    { key: 'chordtone-target/songs/v1', name: '내 곡', sameName: true },
    { key: 'chordtone-target/progressions/v1', name: '내 진행', sameName: true }, // 내 진행 · 내 드럼도 저장할 때 이름이 같으면 덮어쓴다
    { key: 'chordtone-target/drums/v1', name: '내 드럼', sameName: true },
    { key: 'chordtone-target/licks/mine/v1', name: '내 라인', sameName: false },
  ]);
  const KEYS = Object.freeze([SETTINGS, PROGRESS, DAYS].concat(LISTS.map((l) => l.key)));

  const parse = (s, def) => { try { const v = JSON.parse(s); return v == null ? def : v; } catch (e) { return def; } };
  const stamp = (x) => Number(x && (x.updated || x.made)) || 0;
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  // 이 브라우저에 있는 것 (화면에 보일 수)
  function count(storage) {
    const out = {};
    LISTS.forEach((l) => { const a = parse(storage.getItem(l.key), []); out[l.name] = Array.isArray(a) ? a.length : 0; });
    const p = parse(storage.getItem(PROGRESS), {});
    out['연습 기록'] = isObj(p) ? Object.keys(p).length : 0;
    return out;
  }
  // 내보낼 파일 내용 (글)
  function make(storage, now = new Date()) {
    const data = {};
    KEYS.forEach((k) => { const v = storage.getItem(k); if (v != null) data[k] = v; });
    return JSON.stringify({ app: APP, format: FORMAT, exported: now.toISOString(), data }, null, 1);
  }
  const fileName = (now = new Date()) => {
    const p = (n) => String(n).padStart(2, '0');
    return `chordtone-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
  };
  // 파일 글 → { ok, data, exported } 또는 { ok: false, error }
  function read(text) {
    const o = parse(text, null);
    if (!isObj(o) || o.app !== APP || !isObj(o.data)) return { ok: false, error: '이 앱에서 내보낸 백업 파일이 아니에요.' };
    if (Number(o.format) > FORMAT) return { ok: false, error: '더 새 버전에서 내보낸 파일이에요. 앱을 새로 받은 다음 가져와요.' };
    const data = {};
    KEYS.forEach((k) => { if (typeof o.data[k] === 'string') data[k] = o.data[k]; });
    return { ok: true, data, exported: typeof o.exported === 'string' ? o.exported : '' };
  }
  // 목록 둘을 합친다 → { list, added, updated }
  function mergeList(mine, theirs, sameName) {
    const list = mine.slice();
    let added = 0;
    let updated = 0;
    theirs.forEach((x) => {
      if (!isObj(x) || typeof x.id !== 'string') return;
      let i = list.findIndex((y) => isObj(y) && y.id === x.id);
      if (i < 0 && sameName && typeof x.name === 'string') i = list.findIndex((y) => isObj(y) && y.name === x.name);
      if (i < 0) { list.push(x); added++; return; }
      if (JSON.stringify(list[i]) === JSON.stringify(x)) return;
      // 더 최근 것으로. 둘 다 시각이 없으면(내 드럼) 가져온 파일 쪽으로 (가져오기는 그 기기 것을 들여오려고 하는 일)
      const sx = stamp(x);
      const sy = stamp(list[i]);
      if (sx > sy || (!sx && !sy)) { list[i] = sameName ? Object.assign({}, x, { id: list[i].id }) : x; updated++; }
    });
    return { list, added, updated };
  }
  /* 가져오기: 파일의 data를 이 브라우저에 합친다. withSettings: 설정·지금 곡도 덮어쓰기
   * → 바뀐 것 [{ name, added, updated }] (설정은 { name: '설정', replaced: true }) */
  function merge(storage, data, { withSettings = false } = {}) {
    const report = [];
    LISTS.forEach((l) => {
      if (typeof data[l.key] !== 'string') return;
      const theirs = parse(data[l.key], []);
      if (!Array.isArray(theirs) || !theirs.length) return;
      const mine = parse(storage.getItem(l.key), []);
      const r = mergeList(Array.isArray(mine) ? mine : [], theirs, l.sameName);
      if (r.added || r.updated) storage.setItem(l.key, JSON.stringify(r.list));
      report.push({ name: l.name, added: r.added, updated: r.updated });
    });
    if (typeof data[PROGRESS] === 'string') {
      const theirs = parse(data[PROGRESS], {});
      const mine = parse(storage.getItem(PROGRESS), {});
      const out = isObj(mine) ? Object.assign({}, mine) : {};
      let changed = 0;
      if (isObj(theirs)) {
        Object.keys(theirs).forEach((id) => {
          const t = theirs[id];
          if (!isObj(t)) return;
          const m = isObj(out[id]) ? out[id] : { cycles: 0, done: false };
          const cycles = Math.max(Number.isInteger(m.cycles) ? m.cycles : 0, Number.isInteger(t.cycles) ? t.cycles : 0);
          const done = !!(m.done || t.done);
          if (cycles !== m.cycles || done !== !!m.done || !isObj(out[id])) changed++;
          out[id] = { cycles, done };
        });
      }
      if (changed) storage.setItem(PROGRESS, JSON.stringify(out));
      report.push({ name: '연습 기록', added: 0, updated: changed });
    }
    if (typeof data[DAYS] === 'string') { // 날마다 기록: 같은 날 같은 라인은 큰 쪽
      const theirs = parse(data[DAYS], {});
      const out = isObj(parse(storage.getItem(DAYS), {})) ? parse(storage.getItem(DAYS), {}) : {};
      let changed = 0;
      if (isObj(theirs)) {
        Object.keys(theirs).forEach((day) => {
          if (!/^\d{4}-\d\d-\d\d$/.test(day) || !isObj(theirs[day])) return;
          out[day] = isObj(out[day]) ? out[day] : {};
          Object.keys(theirs[day]).forEach((id) => {
            const t = theirs[day][id];
            if (!Number.isInteger(t) || t <= 0) return;
            const m = Number.isInteger(out[day][id]) ? out[day][id] : 0;
            if (t > m) { out[day][id] = t; changed++; }
          });
        });
      }
      if (changed) storage.setItem(DAYS, JSON.stringify(out));
      report.push({ name: '날마다 기록', added: 0, updated: changed });
    }
    if (withSettings && typeof data[SETTINGS] === 'string' && isObj(parse(data[SETTINGS], null))) {
      storage.setItem(SETTINGS, data[SETTINGS]);
      report.push({ name: '설정·지금 곡', replaced: true });
    }
    return report;
  }
  // 바뀐 것 → 한 줄 글
  function summary(report) {
    const parts = report.map((r) => (r.replaced ? `${r.name} 바꿈`
      : r.added || r.updated ? `${r.name} ${[r.added ? `+${r.added}` : '', r.updated ? `${r.updated}개 새로` : ''].filter(Boolean).join(' · ')}` : ''))
      .filter(Boolean);
    return parts.length ? parts.join(', ') : '새로 들어온 게 없어요 (이미 다 있어요)';
  }

  TT.backup = { APP, FORMAT, KEYS, LISTS, SETTINGS, PROGRESS, DAYS, count, make, fileName, read, mergeList, merge, summary };
})(typeof window !== 'undefined' ? window : globalThis);
