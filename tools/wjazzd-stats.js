// Weimar Jazz Database → 코드가 바뀐 첫 박의 음 · ii–V–I 착지 · 센 박 코드톤 · 4음 모양(12-04) 통계
// 사용: node tools/wjazzd-stats.js <wjazzd.db> <out.json> [js/jazzstats.js]
//  - wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에는 넣지 않는다)
//  - 셋째 인자를 주면 앱이 읽는 작은 데이터 파일(TT.jazzStats)도 쓴다. 방법과 한계는 docs/jazz-stats.md
//  - node 22.5 이상 (node:sqlite)
'use strict';
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const mod = (n, m) => ((n % m) + m) % m;
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 코드 글 → { root, fam, q } (fam: maj · min · dom · hdim · dim · sus · aug · null)
function parseChord(s) {
  if (!s || s === 'NC') return null;
  const m = /^([A-G])([b#]?)([^/]*)/.exec(s);
  if (!m) return null;
  const root = mod(PC[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0), 12);
  const q = m[3];
  let fam = null;
  if (/^m7b5/.test(q)) fam = 'hdim';
  else if (/^o/.test(q)) fam = 'dim';
  else if (/^sus/.test(q)) fam = 'sus';
  else if (/^\+/.test(q) && !/7/.test(q)) fam = 'aug';
  else if (/^-/.test(q)) fam = /^-j/.test(q) ? 'minmaj' : /^-6/.test(q) ? 'min6' : /^-7|^-9|^-11/.test(q) ? 'min7' : 'min';
  else if (/^j/.test(q) || /^6/.test(q) || q === '' || /^69/.test(q)) fam = 'maj';
  else if (/^\+?7|^9|^13|^alt/.test(q)) fam = 'dom';
  return fam ? { root, fam, q } : null;
}
const isMinTonic = (f) => f === 'min' || f === 'min6' || f === 'min7' || f === 'minmaj';
// 반음 거리 → 도수 이름 (코드 종류에 맞춰)
function degree(semis, fam) {
  switch (semis) {
    case 0: return 'R';
    case 1: return '♭9';
    case 2: return '9';
    case 3: return fam === 'dom' || fam === 'maj' || fam === 'sus' ? '♯9' : '♭3';
    case 4: return '3';
    case 5: return '11';
    case 6: return fam === 'hdim' || fam === 'dim' ? '♭5' : '♯11';
    case 7: return '5';
    case 8: return fam === 'aug' ? '♯5' : '♭13';
    case 9: return fam === 'maj' || fam === 'min6' ? '6' : '13';
    case 10: return '♭7';
    default: return '7';
  }
}
const chordTone = (semis, fam) => ({
  maj: [0, 4, 7, 9, 11], min: [0, 3, 7, 10], min7: [0, 3, 7, 10], min6: [0, 3, 7, 9], minmaj: [0, 3, 7, 11],
  dom: [0, 4, 7, 10], hdim: [0, 3, 6, 10], dim: [0, 3, 6, 9], sus: [0, 5, 7, 10], aug: [0, 4, 8, 10],
}[fam] || []).includes(semis);

const solos = db.prepare('select melid, signature, style from solo_info').all();
const beatsQ = db.prepare('select bar, beat, onset, chord from beats where melid = ? order by onset');
const notesQ = db.prepare('select onset, pitch, duration, bar, beat from melody where melid = ? order by onset');

const count = (o, k) => { o[k] = (o[k] || 0) + 1; };
const st = {
  solos: 0, notes: 0, segs: 0,
  firstByFam: {}, // fam → { 도수: 횟수 } (코드가 바뀐 첫 박 안에 처음 시작한 음)
  strong: {}, // fam → { ct, all } (4/4 1·3박 박 위 음)
  weak: {},
  approach: {}, // 첫 음으로 들어간 음정 (앞 음 → 첫 음): 반음 아래에서/위에서, 온음, 같은 음, 도약
  iiVI: { n: 0, onV: {}, onI: {}, into: {}, from7to3: 0, last7: 0 },
  iiVImin: { n: 0, onV: {}, onI: {}, into: {} },
};
for (const s of solos) {
  const beats = beatsQ.all(s.melid);
  const notes = notesQ.all(s.melid);
  if (!beats.length || !notes.length) continue;
  st.solos++;
  st.notes += notes.length;
  // 코드 구간: 코드 글이 바뀌는 박마다
  const segs = [];
  let cur = null;
  beats.forEach((b, i) => {
    if (b.chord) { cur = parseChord(b.chord); segs.push({ start: b.onset, chord: cur, b0: i }); }
  });
  for (let i = 0; i < segs.length; i++) segs[i].end = i + 1 < segs.length ? segs[i + 1].start : Infinity;
  const beatDur = (t) => { // 그 시각의 한 박 길이
    let i = beats.findIndex((b) => b.onset > t);
    if (i <= 0) i = beats.length - 1;
    return Math.max(0.1, beats[i].onset - beats[i - 1].onset);
  };
  // 음 → 구간
  let k = 0;
  const segOf = (t) => { while (k + 1 < segs.length && segs[k + 1].start <= t + 0.02) k++; return segs[k] && segs[k].start <= t + 0.02 ? k : -1; };
  const firstOf = new Map(); // 구간 → 첫 박 안에 처음 시작한 음 번호
  const lastOf = new Map(); // 구간 → 구간 안 마지막 음 번호
  notes.forEach((n, i) => {
    const j = segOf(n.onset);
    if (j < 0 || !segs[j].chord) return;
    const sg = segs[j];
    const ch = sg.chord;
    const semis = mod(Math.round(n.pitch) - ch.root, 12);
    lastOf.set(j, i);
    if (!firstOf.has(j) && n.onset < sg.start + beatDur(sg.start) * 0.98 && n.onset >= sg.start - 0.05) firstOf.set(j, i);
    // 센 박 (4/4의 1·3박, 박에 맞춘 음) / 약박
    if (s.signature === '4/4') {
      const onBeat = beats.some((b) => Math.abs(b.onset - n.onset) < 0.04 && b.bar === n.bar && b.beat === n.beat);
      const strong = onBeat && (n.beat === 1 || n.beat === 3);
      const o = strong ? st.strong : st.weak;
      o[ch.fam] = o[ch.fam] || { ct: 0, all: 0 };
      o[ch.fam].all++;
      if (chordTone(semis, ch.fam)) o[ch.fam].ct++;
    }
  });
  st.segs += segs.length;
  firstOf.forEach((i, j) => {
    const ch = segs[j].chord;
    const n = notes[i];
    const semis = mod(Math.round(n.pitch) - ch.root, 12);
    st.firstByFam[ch.fam] = st.firstByFam[ch.fam] || {};
    count(st.firstByFam[ch.fam], degree(semis, ch.fam));
    if (i > 0 && n.onset - notes[i - 1].onset < beatDur(n.onset) * 1.6) { // 바로 앞 음에서 이어 들어왔을 때
      const d = Math.round(n.pitch - notes[i - 1].pitch);
      count(st.approach, d === 0 ? '같은 음' : d === -1 ? '반음 위에서' : d === 1 ? '반음 아래에서' : Math.abs(d) === 2 ? '온음' : Math.abs(d) <= 4 ? '3도' : '더 멀리');
    }
  });
  // ii–V–I: 구간 셋이 m7 → 7 → maj (근음 4도씩 위)
  for (let j = 0; j + 2 < segs.length; j++) {
    const [a, b, c] = [segs[j].chord, segs[j + 1].chord, segs[j + 2].chord];
    if (!a || !b || !c) continue;
    const up4 = mod(b.root - a.root, 12) === 5 && mod(c.root - b.root, 12) === 5;
    if (!up4 || b.fam !== 'dom') continue;
    const major = a.fam === 'min7' && c.fam === 'maj';
    const minor = a.fam === 'hdim' && isMinTonic(c.fam);
    if (!major && !minor) continue;
    const o = major ? st.iiVI : st.iiVImin;
    o.n++;
    const fV = firstOf.get(j + 1);
    const fI = firstOf.get(j + 2);
    if (fV != null) count(o.onV, degree(mod(Math.round(notes[fV].pitch) - b.root, 12), b.fam));
    if (fI != null) {
      count(o.onI, degree(mod(Math.round(notes[fI].pitch) - c.root, 12), c.fam));
      const lv = lastOf.get(j + 1);
      if (lv != null && lv === fI - 1 && notes[fI].onset - notes[lv].onset < beatDur(notes[fI].onset) * 1.6) {
        const d = Math.round(notes[fI].pitch - notes[lv].pitch);
        count(o.into, d === 0 ? '같은 음' : Math.abs(d) === 1 ? '반음' : Math.abs(d) === 2 ? '온음' : '도약');
        if (major) {
          const lastSemis = mod(Math.round(notes[lv].pitch) - b.root, 12);
          if (lastSemis === 10) { o.last7++; if (mod(Math.round(notes[fI].pitch) - c.root, 12) === 4) o.from7to3++; }
        }
      }
    }
  }
}
// ---------- ii–V–I 마무리 모양: V7의 마지막 세 음 + I의 첫 음 (도수 · 방향). C 키 음이름으로도 ----------
const V_DEG = ['R', '♭9', '9', '♯9', '3', '11', '♯11', '5', '♭13', '13', '♭7', '7'];
const I_DEG = ['R', '♭9', '9', '♭3', '3', '11', '♯11', '5', '♭13', '6', '♭7', '7'];
const C_NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
// 마무리 모양: 메이저(m7 → 7 → maj) · 마이너(m7♭5 → 7 → 마이너)
const END = { maj: { one: new Map(), four: new Map(), n: 0 }, min: { one: new Map(), four: new Map(), n: 0 } };
// 도미넌트 위 모든 음의 도수: 다음 코드(4도 위)가 마이너인 것(VI7 → ii, V7 → i …) · 메이저인 것(V7 → I)
const domTo = { min: {}, maj: {} };
for (const s of solos) {
  const beats = beatsQ.all(s.melid);
  const notes = notesQ.all(s.melid);
  const segs = [];
  beats.forEach((b) => { if (b.chord) segs.push({ start: b.onset, chord: parseChord(b.chord) }); });
  for (let j = 0; j + 1 < segs.length; j++) {
    const [b0, c0] = [segs[j].chord, segs[j + 1].chord];
    if (!b0 || !c0 || b0.fam !== 'dom' || mod(c0.root - b0.root, 12) !== 5) continue;
    const to = isMinTonic(c0.fam) || c0.fam === 'hdim' ? 'min' : c0.fam === 'maj' ? 'maj' : null;
    if (!to) continue;
    notes.forEach((n) => { if (n.onset >= segs[j].start - 0.02 && n.onset < segs[j + 1].start - 0.02) count(domTo[to], V_DEG[mod(Math.round(n.pitch) - b0.root, 12)]); });
  }
  for (let j = 0; j + 2 < segs.length; j++) {
    const [a, b, c] = [segs[j].chord, segs[j + 1].chord, segs[j + 2].chord];
    if (!a || !b || !c || b.fam !== 'dom') continue;
    if (mod(b.root - a.root, 12) !== 5 || mod(c.root - b.root, 12) !== 5) continue;
    const kind = a.fam === 'min7' && c.fam === 'maj' ? 'maj' : a.fam === 'hdim' && isMinTonic(c.fam) ? 'min' : null;
    if (!kind) continue;
    const E = END[kind];
    const vS = segs[j + 1].start;
    const iS = segs[j + 2].start;
    const inV = notes.filter((n) => n.onset >= vS - 0.02 && n.onset < iS - 0.02);
    const firstI = notes.find((n) => n.onset >= iS - 0.02 && n.onset < iS + 0.6);
    if (inV.length < 3 || !firstI) continue;
    const last3 = inV.slice(-3);
    if (firstI.onset - last3[2].onset > 0.8) continue; // 바로 이어진 것만
    const seq = last3.concat([firstI]);
    const vd = last3.map((n) => mod(Math.round(n.pitch) - b.root, 12));
    const id = mod(Math.round(firstI.pitch) - c.root, 12);
    const dir = seq.slice(1).map((n, k) => (n.pitch > seq[k].pitch ? '↑' : n.pitch < seq[k].pitch ? '↓' : '='));
    // C 키(G7 → Cmaj7)로 옮긴 음이름
    const nm = vd.map((d) => C_NAME[mod(7 + d, 12)]).concat([C_NAME[id]]);
    const k1 = JSON.stringify([V_DEG[vd[2]], I_DEG[id], `${nm[2]} ${dir[2]} ${nm[3]}`]);
    const k4 = JSON.stringify([`${V_DEG[vd[0]]} ${V_DEG[vd[1]]} ${V_DEG[vd[2]]} → ${I_DEG[id]}`, `${nm[0]} ${nm[1]} ${nm[2]} → ${nm[3]}`, dir.join('')]);
    E.one.set(k1, (E.one.get(k1) || 0) + 1);
    E.four.set(k4, (E.four.get(k4) || 0) + 1);
    E.n++;
  }
}
// ---------- 4음 모양 (12-04): 한 코드 안, 박 머리에서 시작해 잇달아 친 네 음 (음 사이 0.2~0.8박: 8분 · 셋잇단 · 16분 언저리) ----------
//  모양 = 첫 음 도수(코드 근음에서 반음) + 세 걸음(반음, 같은 음 · 7반음 넘는 뜀은 뺀다). 도미넌트 · 메이저 · 마이너7 코드마다
const CELL_FAMS = ['dom', 'maj', 'min7'];
const cellQ = db.prepare('select onset, pitch, tatum, beatdur from melody where melid = ? order by onset');
const cells = Object.fromEntries(CELL_FAMS.map((x) => [x, new Map()]));
const cellN = Object.fromEntries(CELL_FAMS.map((x) => [x, 0]));
for (const so of solos) {
  const beats = beatsQ.all(so.melid);
  const notes = cellQ.all(so.melid);
  const segs = [];
  beats.forEach((b) => { if (b.chord) segs.push({ start: b.onset, chord: parseChord(b.chord) }); });
  for (let i = 0; i < segs.length; i++) segs[i].end = i + 1 < segs.length ? segs[i + 1].start : Infinity;
  let k = 0;
  for (let i = 0; i + 3 < notes.length; i++) {
    const n0 = notes[i];
    if (n0.tatum !== 1) continue;
    while (k + 1 < segs.length && segs[k + 1].start <= n0.onset + 0.02) k++;
    const sg = segs[k];
    if (!sg || sg.start > n0.onset + 0.02 || !sg.chord || !cells[sg.chord.fam]) continue;
    const four = notes.slice(i, i + 4);
    if (four[3].onset >= sg.end - 0.02) continue;
    const bd = n0.beatdur > 0 ? n0.beatdur : 0.5;
    let ok = true;
    for (let q = 1; q < 4 && ok; q++) { const ioi = (four[q].onset - four[q - 1].onset) / bd; if (ioi < 0.2 || ioi > 0.8) ok = false; }
    if (!ok) continue;
    const ps = four.map((n) => Math.round(n.pitch));
    const ds = [ps[1] - ps[0], ps[2] - ps[1], ps[3] - ps[2]];
    if (ds.some((d) => d === 0 || Math.abs(d) > 7)) continue;
    const key = mod(ps[0] - sg.chord.root, 12) + '|' + ds.join(',');
    cells[sg.chord.fam].set(key, (cells[sg.chord.fam].get(key) || 0) + 1);
    cellN[sg.chord.fam]++;
  }
}
const cellsOut = Object.fromEntries(CELL_FAMS.map((fam) => {
  const all = [...cells[fam].entries()].sort((x, y) => y[1] - x[1]).map(([key, v]) => { const [s0, ds] = key.split('|'); return [Number(s0), ds.split(',').map(Number), v]; });
  const byFirst = {};
  all.forEach(([s0, ds, v]) => { byFirst[s0] = byFirst[s0] || []; if (byFirst[s0].length < 4 && v >= 15) byFirst[s0].push([ds, v]); });
  return [fam, { n: cellN[fam], all: all.slice(0, 60), byFirst }];
}));
const topEnds = (E, m, k) => [...m.entries()].sort((x, y) => y[1] - x[1]).slice(0, k).map(([key, v]) => JSON.parse(key).concat([v, Math.round((v / E.n) * 1000) / 10]));
const endsOf = (E) => ({ n: E.n, one: topEnds(E, E.one, 6), four: topEnds(E, E.four, 6) });
// 횟수 → 퍼센트 (큰 차례)
const pct = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return { total: t, share: Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k, Math.round((v / t) * 1000) / 10]) }; };
const out = {
  source: 'Weimar Jazz Database (WJazzD) 2.1, Jazzomat Research Project, HfM Franz Liszt Weimar — ODbL 1.0',
  solos: st.solos, notes: st.notes, chordSegments: st.segs,
  firstByFam: Object.fromEntries(Object.entries(st.firstByFam).map(([k, v]) => [k, pct(v)])),
  strongChordTone: Object.fromEntries(Object.entries(st.strong).map(([k, v]) => [k, { n: v.all, pct: Math.round((v.ct / v.all) * 1000) / 10, weakPct: st.weak[k] ? Math.round((st.weak[k].ct / st.weak[k].all) * 1000) / 10 : null }])),
  approach: pct(st.approach),
  iiVI: { n: st.iiVI.n, onV: pct(st.iiVI.onV), onI: pct(st.iiVI.onI), into: pct(st.iiVI.into), from7: { last7: st.iiVI.last7, to3: st.iiVI.from7to3 } },
  iiVImin: { n: st.iiVImin.n, onV: pct(st.iiVImin.onV), onI: pct(st.iiVImin.onI), into: pct(st.iiVImin.into) },
  // [V7 도수, I 도수, 'F ↓ E', 횟수, %] · [도수 모양, C 키 음이름, 방향, 횟수, %]
  ends: endsOf(END.maj),
  endsMin: endsOf(END.min),
  domTo: { min: pct(domTo.min), maj: pct(domTo.maj) },
  cells: cellsOut, // [첫 음 반음(근음에서), [걸음 셋], 횟수]
};
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
// 앱용: 도수마다 반올림 퍼센트, 위에서 몇 개만
if (process.argv[4]) {
  const top = (p, k = 7) => ({ n: p.total, top: p.share.slice(0, k).map(([d, v]) => [d, Math.round(v)]) });
  const tens = (p) => Object.fromEntries(['9', '13', '♭9', '♭13'].map((d) => [d, Math.round((p.share.find((x) => x[0] === d) || [d, 0])[1])])); // V7 위 텐션 넷
  const step = (p) => Math.round(p.share.filter(([k]) => k === '반음' || k === '온음' || k === '반음 위에서' || k === '반음 아래에서').reduce((a, [, v]) => a + v, 0));
  const app = {
    source: 'Weimar Jazz Database (WJazzD) · Jazzomat Research Project, HfM Franz Liszt Weimar · ODbL 1.0',
    solos: out.solos, notes: out.notes,
    first: Object.fromEntries(['maj', 'min7', 'dom', 'hdim', 'min', 'min6', 'dim', 'sus'].filter((f) => out.firstByFam[f]).map((f) => [f, top(out.firstByFam[f])])),
    approach: Object.assign(top(out.approach, 6), { step: step(out.approach) }),
    strong: Object.fromEntries(Object.entries(out.strongChordTone).filter(([, v]) => v.n >= 300).map(([f, v]) => [f, [Math.round(v.pct), Math.round(v.weakPct)]])),
    vTens: { maj: tens(out.iiVI.onV), min: tens(out.iiVImin.onV) },
    ends: { n: out.ends.n, one: out.ends.one.map((x) => [x[2], Math.round(x[4])]), four: out.ends.four.map((x) => [x[1], x[0], x[3]]) },
    endsMin: { n: out.endsMin.n, one: out.endsMin.one.map((x) => [x[2], Math.round(x[4])]), four: out.endsMin.four.map((x) => [x[1], x[0], x[3]]) },
    domTo: { min: Object.assign(tens(out.domTo.min), { n: out.domTo.min.total }), maj: Object.assign(tens(out.domTo.maj), { n: out.domTo.maj.total }) },
    iiVI: { n: out.iiVI.n, onI: top(out.iiVI.onI), onV: top(out.iiVI.onV), into: Object.assign(top(out.iiVI.into, 4), { step: step(out.iiVI.into) }), from7: { n: out.iiVI.from7.last7, to3: out.iiVI.from7.to3, pct: Math.round((out.iiVI.from7.to3 / out.iiVI.from7.last7) * 100) } },
    iiVImin: { n: out.iiVImin.n, onI: top(out.iiVImin.onI), onV: top(out.iiVImin.onV), into: Object.assign(top(out.iiVImin.into, 4), { step: step(out.iiVImin.into) }) },
    // 4음 모양 (12-04): 코드 종류마다 { n, top: [[첫 음 반음, [걸음 셋], %]] (위 10), byFirst: { 첫 음 반음: [[[걸음 셋], %]] (위 4) } }
    cells: Object.fromEntries(Object.entries(out.cells).map(([fam, c]) => [fam, {
      n: c.n,
      top: c.all.slice(0, 10).map(([s0, ds, v]) => [s0, ds, Math.round((v / c.n) * 1000) / 10]),
      byFirst: Object.fromEntries(Object.entries(c.byFirst).map(([s0, list]) => [s0, list.map(([ds, v]) => [ds, Math.round((v / c.n) * 1000) / 10])])),
    }])),
  };
  // 4음 모양은 숫자가 많아서 코드 종류마다 한 줄로 (나머지는 예전 모양 그대로)
  const appJson = (o) => {
    const { cells: c, ...rest } = o;
    const head = JSON.stringify(rest, null, 1);
    const body = Object.entries(c).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n');
    return head.slice(0, -2) + ',\n "cells": {\n' + body + '\n }\n}';
  };
  fs.writeFileSync(process.argv[4], `/*
 * jazzstats.js — 실제 재즈 솔로에서 센 숫자 (tools/wjazzd-stats.js가 만든다. 손으로 고치지 않는다)
 *  자료: Weimar Jazz Database (WJazzD), Jazzomat Research Project, HfM Franz Liszt Weimar. ODbL 1.0
 *  Contains information from the Weimar Jazz Database, which is made available under the Open Database License (ODbL).
 *  방법과 한계: docs/jazz-stats.md
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  TT.jazzStats = Object.freeze(${appJson(app)});
})(typeof window !== 'undefined' ? window : globalThis);
`);
}
console.log(JSON.stringify(out, null, 1).slice(0, 3000));
