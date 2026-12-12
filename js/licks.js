/*
 * licks.js — 음 글: 멜로디를 글로 적고 읽는다 (프리 모드의 [멜로디 찍기], app.js tune… · song.js tune). 화면·소리 없음
 *  - 12-11: 학습 모드의 라인(내장 라인 44개 · 코스 · 곡에 맞춰 옮기기 · 내 라인 · 연습 기록)을 지우고 음 글 읽기 · 쓰기와 박자만 남겼다
 *    (휴지통 9번. 지우기 전 모습은 커밋 8ae5973). 이름 licks · LK는 그대로 둔다
 *  - 음 목록 [{ bar, at(마디 안 16분 칸 0~15), len(16분 칸 수), midi }]. 음높이만 적는다 (누른 자리는 song.js tune.places)
 *  - 글로 적는다: 마디는 '|', 음은 '이름옥타브:길이' (C4 = 가온 도, 길이 = 16분 칸 수: 2 = 8분, 4 = 4분, 8 = 2분, 16 = 온음),
 *    쉼표 'r:길이', '~이름옥타브:길이'는 바로 앞 음을 이어서 끈다(붙임줄: 다음 코드를 엇박에서 미리 치고 넘어갈 때)
 *    셋잇단 '3(음 음 음):길이' (12-04): 박 머리에서, 길이(16분 칸 4 · 8)를 셋으로 똑같이. 4면 8분 셋잇단(한 박에 셋), 8이면 4분 셋잇단(두 박에 셋), 쉼표는 r. 뒤에 붙임줄은 못 쓴다
 *      음 목록에서는 음마다 자리 · 길이가 16분 칸의 3분의 1 단위(소수)이고 tri: { s(무리 길이), k(0~2) } 표시가 붙는다. 차례(events)에서는 무리 하나 { tri: [음|null ×3], len: s }
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const mod = (n, m) => ((n % m) + m) % m;
  const LO = 40; // 6번줄 개방 E2
  const HI = 79; // 1번줄 15프렛 G5

  // ---------- 음이름 ----------
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  // 'C4' → 60, 'Bb3' → 58, 'C#5' → 73, 'Cb5' → 71 (글자의 옥타브: Cb5는 C5에서 반음 아래)
  function midiOfName(s) {
    const m = /^([A-G])(#|b|♯|♭)?(-?\d)$/.exec(s);
    if (!m) return null;
    const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
    return (Number(m[3]) + 1) * 12 + LETTER[m[1]] + acc;
  }
  const nameOf = (midi) => NAMES[mod(midi, 12)] + (Math.floor(midi / 12) - 1); // 60 → 'C4' (검은 건반은 ♭ 이름)
  // 셋잇단 자리는 16분 칸의 3분의 1 단위: 거기에 맞춘다 (소수 오차가 쌓여도 정수 자리는 정확히 정수로)
  const snap3 = (x) => Math.round(x * 3) / 3;
  const TRI_SPANS = [4, 8]; // 셋잇단 무리 길이 (16분 칸): 8분 셋잇단(한 박) · 4분 셋잇단(두 박). 박 머리에서만 시작한다 (박 안을 고르게 나눠서 스윙과 어긋나지 않게)
  const TOKEN = /~?3\([^)]*\):\d+|\S+/g; // 마디 안 낱말: 셋잇단 무리(괄호 안 띄어쓰기 포함) 또는 띄어쓰기 없는 낱말

  // ---------- 글 읽기 ----------
  function parseNotes(text) {
    const raw = String(text).split('|').map((b) => b.trim());
    while (raw.length && !raw[0]) raw.shift();
    while (raw.length && !raw[raw.length - 1]) raw.pop();
    const notes = [];
    const errors = [];
    raw.forEach((bar, bi) => {
      let pos = 0;
      (bar.match(TOKEN) || []).forEach((tok) => {
        const g = /^3\(([^)]*)\):(\d+)$/.exec(tok);
        if (g) { // 셋잇단: 무리 길이를 셋으로 똑같이 (붙임줄은 안 된다)
          const span = Number(g[2]);
          const parts = g[1].trim().split(/\s+/).filter(Boolean);
          if (parts.length !== 3 || !TRI_SPANS.includes(span) || pos % 4 || parts.some((p) => p !== 'r' && midiOfName(p) == null)) errors.push(`${bi + 1}마디 '${tok}': 셋잇단은 박 머리에서 3(음 음 음):4 · 8`);
          else parts.forEach((p, k) => { if (p !== 'r') notes.push({ bar: bi, at: snap3(pos + (k * span) / 3), len: span / 3, midi: midiOfName(p), tri: { s: span, k } }); });
          pos += span;
          return;
        }
        const m = /^(~?)([^:]+):(\d+)$/.exec(tok);
        if (!m) { errors.push(`${bi + 1}마디 '${tok}'`); return; }
        const len = Number(m[3]);
        if (m[2] === 'r') { pos += len; return; }
        const midi = midiOfName(m[2]);
        if (midi == null || !len) { errors.push(`${bi + 1}마디 '${tok}'`); return; }
        if (m[1]) { // 붙임줄: 바로 앞 음이 같은 음높이이고 여기까지 이어져 있어야
          const last = notes[notes.length - 1];
          if (last && last.tri) errors.push(`${bi + 1}마디 '${tok}': 셋잇단 뒤에는 붙임줄을 쓸 수 없어요`);
          else if (!last || last.midi !== midi || last.bar * 16 + last.at + last.len !== bi * 16 + pos) errors.push(`${bi + 1}마디 '${tok}': 이어 끌 앞 음이 없어요`);
          else last.len += len;
        } else {
          notes.push({ bar: bi, at: pos, len, midi });
        }
        pos += len;
      });
      if (pos !== 16) errors.push(`${bi + 1}마디: 16분 칸이 ${pos}개 (16이어야 해요)`);
    });
    return { notes, bars: raw.length, errors };
  }
  // 음 목록 ↔ 차례 [{ midi(쉼표는 null), len }] (멜로디 찍기: 끝에 하나씩 붙이고 뺀다). 셋잇단은 무리 하나 { tri: [음|null ×3], len }
  function eventsOf(notes) {
    const ev = [];
    let pos = 0;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const a = snap3(n.bar * 16 + n.at);
      if (n.tri) { // 같은 무리(시작 자리 · 길이가 같은)의 음을 모은다. 빠진 자리는 쉼표
        const sp = n.tri.s;
        const start = (x) => snap3(x.bar * 16 + x.at - (x.tri.k * sp) / 3);
        const g = start(n);
        const tri = [null, null, null];
        let j = i;
        while (j < notes.length && notes[j].tri && notes[j].tri.s === sp && start(notes[j]) === g) { tri[notes[j].tri.k] = notes[j].midi; j++; }
        if (g > pos) ev.push({ midi: null, len: snap3(g - pos) });
        ev.push({ tri, len: sp });
        pos = snap3(g + sp);
        i = j - 1;
        continue;
      }
      if (a > pos) ev.push({ midi: null, len: snap3(a - pos) });
      ev.push({ midi: n.midi, len: n.len });
      pos = snap3(a + n.len);
    }
    return ev;
  }
  // 차례 → 글 (마디를 넘는 음은 붙임줄로 나누고, 남는 칸은 쉼표로 채운다. bars마디를 넘는 건 버린다)
  function textOf(events, bars) {
    const out = Array.from({ length: bars }, () => []);
    const end = bars * 16;
    let pos = 0;
    events.forEach((e) => {
      if (e.tri) { // 셋잇단 무리는 나누지 않는다 (마디를 넘으면 적을 수 없어서 쉼표로: 만드는 쪽에서 막는다)
        if (pos >= end) return;
        if ((pos % 16) + e.len <= 16) out[Math.floor(pos / 16)].push('3(' + e.tri.map((m) => (m == null ? 'r' : nameOf(m))).join(' ') + '):' + e.len);
        else for (let left = e.len, p = pos; left > 0 && p < end;) { const len = Math.min(left, 16 - (p % 16)); out[Math.floor(p / 16)].push('r:' + len); p += len; left -= len; }
        pos += e.len;
        return;
      }
      let left = e.len;
      let first = true;
      while (left > 0 && pos < end) {
        const len = Math.min(left, 16 - (pos % 16));
        out[Math.floor(pos / 16)].push(e.midi == null ? `r:${len}` : `${first ? '' : '~'}${nameOf(e.midi)}:${len}`);
        pos += len;
        left -= len;
        first = false;
      }
    });
    while (pos < end) { const len = 16 - (pos % 16); out[Math.floor(pos / 16)].push(`r:${len}`); pos += len; }
    return out.map((b) => b.join(' ')).join(' | ');
  }

  // ---------- 박자 ----------
  // 박 안 16분 위치(0~3) → 박 안 시각(박 단위). 스윙이면 8분 뒷박(2)을 swing만큼 늦추고, 16분(1·3)은 그 사이 가운데
  const subTime = (sub, swing = 0.5) => (sub === 0 ? 0 : sub === 2 ? swing : sub === 1 ? swing / 2 : (1 + swing) / 2);
  // 마디 처음부터 16분 위치 p(넘어가도 된다) → 마디 처음부터 박 단위 시각
  //  셋잇단 자리(16분 칸의 3분의 1)는 박 안에서 고르게: 스윙으로 늦추지 않는다 (셋잇단이 이미 스윙의 뼈대)
  const beatTime = (p, swing = 0.5) => { const q = snap3(p); const b = Math.floor(q / 4); const sub = q - b * 4; return b + (Number.isInteger(sub) ? subTime(sub, swing) : sub / 4); };


  // ---------- 잼 파트너의 기록 → 곡의 멜로디 (12-12 밤, 기록 모드) ----------
  /* notes: [{ tick, len, midi, place? }] (잼의 틱: 한 박 12틱, 기록 곡의 처음이 0) → { bars: [마디마다 음 글], places: [마디마다 [[줄, 프렛] | null, …]] }
   *  박마다: 셋잇단 자리(4 · 8틱)가 있는 박은 8분 셋잇단 한 무리로, 아니면 16분 칸에 맞춘다 (밀고 당김은 반듯하게).
   *  같은 칸에 둘이 오면(겹음 · 16분 셋잇단) 앞의 것만. 음은 다음 음이 시작하면 끝난다 */
  function tuneOfTicks(notes, bars) {
    const src = notes.filter((n) => n && n.tick >= 0 && n.tick < bars * 48 && n.midi != null).slice().sort((a, b) => a.tick - b.tick);
    const byBeat = new Map();
    src.forEach((n) => { const b = Math.floor(n.tick / 12); if (!byBeat.has(b)) byBeat.set(b, []); byBeat.get(b).push(n); });
    const out = [];
    [...byBeat.keys()].sort((a, b) => a - b).forEach((b) => {
      const ns = byBeat.get(b);
      const tri = ns.some((n) => mod(n.tick, 12) % 3 !== 0);
      if (tri) {
        const seen = new Set();
        ns.forEach((n) => {
          const k = Math.min(2, Math.round(mod(n.tick, 12) / 4));
          if (seen.has(k)) return;
          seen.add(k);
          out.push({ a: b * 4 + (k * 4) / 3, len: 4 / 3, midi: n.midi, place: n.place || null, tri: { s: 4, k } });
        });
      } else {
        ns.forEach((n) => out.push({ a: Math.round(n.tick / 3), len: Math.max(1, Math.round(n.len / 3)), midi: n.midi, place: n.place || null }));
      }
    });
    out.sort((x, y) => x.a - y.a);
    const list = [];
    out.forEach((n) => {
      const prev = list[list.length - 1];
      if (prev && snap3(n.a) <= snap3(prev.a)) return; // 같은 칸
      if (prev && !prev.tri) {
        const room = snap3(n.a - prev.a);
        if (room < 1) { if (n.tri) list.pop(); else return; } // 16분 하나도 못 되는 앞 음은 셋잇단에 자리를 내준다
        else prev.len = Math.min(prev.len, Math.floor(room));
      }
      list.push(n);
    });
    // 16분 칸에서 셋잇단 무리 사이로 끝이 걸치면 무리 앞에서 끊는다 (위에서 이미). 무리 뒤 음은 무리가 끝난 뒤라 겹치지 않는다
    const LN = list.map((n) => { const bar = Math.floor(n.a / 16); return Object.assign({ bar, at: snap3(n.a - bar * 16) }, n); });
    const text = textOf(eventsOf(LN), bars).split(' | ');
    const places = text.map(() => []);
    LN.forEach((n) => { if (n.bar < bars) places[n.bar].push(n.place ? [n.place.string, n.place.fret] : null); });
    return { bars: text, places };
  }

  TT.licks = { LO, HI, tuneOfTicks, parseNotes, midiOfName, nameOf, eventsOf, textOf, subTime, beatTime, snap3, TRI_SPANS };
})(typeof window !== 'undefined' ? window : globalThis);
