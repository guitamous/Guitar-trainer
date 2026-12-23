/* 느린 곡을 두 배 빠르기로 짓고 반으로 접으면 (더블타임) — 엔진은 안 고치고 밖에서 감싸서 재 보는 실험 (12-24, docs/guide.md '느린 곡은 실제의 절반만 친다')
 *   node tools/doubletime-gen.js
 * 곡의 마디 하나를 엔진 마디 둘로 펴서(칸의 박을 두 배) 두 배 빠르기로 planCycle을 부르고, 나온 음의 자리 · 길이를 반으로 접는다.
 * 찍는 것: ♩62 · 80 · 100에서 지금 ↔ 더블타임 — 마디당 음 (초마다) · 음의 자리 · 빠르기가 먼 솔로에서 빌린 마디 · 코드톤 몫 · 문장 길이.
 * 실제 쪽: python3 -I tools/tempo-density.py */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
// 곡의 마디 하나 → 엔진 마디 둘 (칸의 박을 두 배로, 마디 줄에서 가른다)
const doubleBars = (bars) => { const out = []; bars.forEach((bar) => { const a = { cells: [] }, b = { cells: [] }; bar.cells.forEach((c) => { const s = c.start * 2, e = s + c.beats * 2; if (s < 4) a.cells.push(Object.assign({}, c, { start: s, beats: Math.min(4, e) - s })); if (e > 4) b.cells.push(Object.assign({}, c, { start: Math.max(4, s) - 4, beats: e - Math.max(4, s) })); }); out.push(a, b); }); return out; };
const plan = (bars, o, dt) => { if (!dt) return G.planCycle(bars, o); const r = G.planCycle(doubleBars(bars), Object.assign({}, o, { bpm: o.bpm * 2, pan: o.pan ? { bars: o.pan.bars * 2, at: o.pan.at * 2 } : o.pan })); const fold = bars.map(() => []); r.bars.forEach((ns, eb) => ns.forEach((q) => fold[eb >> 1].push(Object.assign({}, q, { at: ((eb & 1) * 4 + q.at) / 2, dur: q.dur / 2 })))); return Object.assign({}, r, { bars: fold }); };
const A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', B8 = 'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7';
const SONGS = [['재즈 32마디', '| ' + [A8, A8, B8, A8].join(' | ') + ' |', { pc: 0, mode: 'major' }], ['Dm7 한 코드 8마디', '| ' + Array.from({ length: 8 }, () => 'Dm7').join(' | ') + ' |', { pc: 2, mode: 'minor' }]];
const SO = globalThis.TT.ctData.solos;
for (const [name, text, key] of SONGS) for (const bpm of [62, 80, 100]) for (const dt of [false, true]) {
  const bars = withFn(barsOf(text), key), nb = bars.length; let notes = 0, barsN = 0, far = 0, picks = 0, ct = 0, sec = 0, snd = 0; const pos = { '정박': 0, '8분 뒷박': 0, '16분': 0, '그 밖': 0 }; const ph = [];
  for (let seed = 1; seed <= 3; seed++) { let st = null; const fl = [];
    for (let c = 0; c < Math.ceil(192 / nb); c++) { const r = plan(bars, { rng: rngOf(seed * 100 + c), state: st, nextFirst: bars[0].cells[0].chord, ct: true, pass: true, orn: true, fill: true, bpm, two: true, key, pan: { bars: Math.max(32, nb), at: (c * nb) % Math.max(32, nb) } }, dt); st = r.state;
      (r.plan || []).forEach((p) => { if (!p) return; picks++; const rt = SO[p.s].bpm / (dt ? bpm * 2 : bpm); if (!(rt > 0.65 && rt < 1.55)) far++; });
      r.bars.forEach((ns, b) => { barsN++; notes += ns.length; ns.forEach((q) => { const f = q.at - Math.floor(q.at + 1e-9); if (f < 0.02 || f > 0.98) pos['정박']++; else if (Math.abs(f - 0.5) < 0.02) pos['8분 뒷박']++; else if (Math.abs(f - 0.25) < 0.02 || Math.abs(f - 0.75) < 0.02) pos['16분']++; else pos['그 밖']++; const cell = bars[b].cells.reduce((a2, x) => (x.start <= q.at + 1e-9 ? x : a2), bars[b].cells[0]); if (cell.chord.tones.some((t) => t.pc === modN(q.midi, 12))) ct++; fl.push(Object.assign({}, q, { s: (c * nb + b) * 4 + q.at })); }); }); }
    fl.sort((a, b) => a.s - b.s); let cur = null; fl.forEach((q, i) => { const pv = fl[i - 1]; if (!cur || q.ps || (pv && pv.pe)) { cur = []; ph.push(cur); } cur.push(q); });
  }
  const lens = ph.filter((p) => p.length >= 2).map((p) => (p[p.length - 1].s + p[p.length - 1].dur - p[0].s) * 60 / bpm).sort((a, b) => a - b);
  console.log(`${name} ♩${bpm} ${dt ? '더블타임' : '지금    '}: 마디당 ${(notes / barsN).toFixed(1)}음 (초마다 ${(notes / barsN / (240 / bpm)).toFixed(1)}) · 자리 ` + Object.entries(pos).map(([k, v]) => `${k} ${(100 * v / notes).toFixed(0)}%`).join(' · ') + ` · 빠르기가 먼 마디 ${(100 * far / picks).toFixed(0)}% · 코드톤 ${(100 * ct / notes).toFixed(0)}% · 문장 길이 가운데 ${lens[lens.length >> 1].toFixed(1)}초`);
}
console.log('실제 (마디당 음 가운데): ♩75 아래 13.3 · ♩75 ~ 95 9.5 · ♩95 ~ 115 8.6 · ♩115 ~ 150 6.8');
