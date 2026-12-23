/*
 * hand-compare.js — 손 자리 견주기 (12-23 집): 우리 박스 점수제 · 대각선 폼 ↔ 클래식 기타 운지 법칙 (js/fingering.js)
 *  사용자: "막 우리 스케일치는 블럭??이라던지 코드는 꼭 어떤손가락으로 어떻게 잡아야한다던지 이런 법칙을 강요해놓은것들이 있잖아
 *    그것들로 틀을 잡고 우리는 어디까지 풀어줄수있는지 보고싶은것도 있었어 / 우리 프랫박스랑 막 대각선 스케일표나 막 내 기준으로 만든거니까" → "비교해볼래!"
 *
 *  node tools/hand-compare.js          잼 파트너 판 (내 곡 전부 × 판 셋) + 음계 (C 메이저 6줄 · 5줄 폼)
 *  node tools/hand-compare.js scale    음계만 (열두 키 모두 · 줄-프렛(손가락))
 *  같은 음 줄을 방식마다 자리 잡고, 손가락은 모두 같은 잣대(fingering.js NEUTRAL)로 붙여 잰다.
 */
'use strict';
global.window = global;
const path = require('path');
const R = (f) => require(path.join(__dirname, '..', f));
['theory', 'fretboard', 'lines', 'scales', 'jamdata', 'ctdata', 'popdata', 'motifdata', 'phrasedata', 'guide', 'forms', 'drums', 'fingering'].forEach((f) => R(`js/${f}.js`));
R('data/songs.js');
const { guide: G, theory: TH, lines: LN, fingering: F, forms: FM, fretboard: FB, drums: DR } = globalThis.TT;
const mod = (n, m) => ((n % m) + m) % m;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SONGS = window.TT_DATA.songs.lists['chordtone-target/songs/v1'];
const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// 앱의 guideBars와 같은 꼴 (칸마다 그 자리 키의 스케일 · 기능)
function barsOfSong(sd) {
  const flat = [];
  sd.bars.forEach((bar, b) => { let u = 0; bar.forEach((c) => { flat.push({ b, chord: TH.parseChord(c.c), start: u, beats: c.b }); u += c.b; }); });
  const keys = LN.localKeys(flat.map((c) => c.chord), sd.key);
  const bars = sd.bars.map(() => ({ cells: [] }));
  flat.forEach((c, i) => {
    const k = keys[i] || sd.key;
    bars[c.b].cells.push({ chord: c.chord, start: c.start, beats: c.beats, scale: TH.keyChordScale(c.chord, k).tones.map((t) => t.pc), fn: G.funcOf(mod(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode), slot: i });
  });
  return bars;
}
const panBase = (n) => (n === 12 ? 2 : n < 16 ? Math.max(1, Math.round(32 / n)) : 1);
// 판 하나 (앱처럼: 층 다 켬 · 두 마디 묶음 · 곡의 느낌 · 빠르기 띠)
function makePan(entry, seed) {
  const sd = entry.data, bars = barsOfSong(sd), cycles = panBase(bars.length), g = sd.groove;
  const pat = DR.PRESETS.find((p) => p.id === g.drumPattern);
  const feel = g.drumFeel || (pat && pat.feel === 'straight' ? 'straight' : 'swing');
  const spb = 60 / g.bpm;
  let st = null;
  const cyc = [];
  for (let cc = 0; cc < cycles; cc++) {
    const r = G.planCycle(bars, { rng: rngOf(seed + cc * 7919), state: st, nextFirst: bars[0].cells[0].chord, orn: true, ct: true, pass: true, ten: true, blue: true, mi: true, alt: true, fill: true, pent: true, key: sd.key, two: true, pan: { bars: cycles * bars.length, at: cc * bars.length, n: 1 }, feel, bpm: Math.round(g.bpm / 15) * 15 });
    st = r.state;
    const ns = [];
    r.bars.forEach((qs, b) => qs.forEach((q) => ns.push({ q, midi: q.midi, t: cc * bars.length * 4 + b * 4 + q.at })));
    ns.sort((a, b) => a.t - b.t);
    cyc.push(ns);
  }
  return { name: entry.name, cyc, all: cyc.flat(), spb, bpm: g.bpm };
}
const METHODS = [
  ['strict', '클래식 엄격'],
  ['closed', '엄격 · 개방현 없이'],
  ['stretch', '+ 한 칸 뻗기'],
  ['jump', '+ 대각선 점프'],
  ['box', '우리 박스 (판마다 박스)'],
  ['free', '자유 (앞 고리 가까이)'],
];
// 방식마다 자리 잡기: 바퀴마다 이어서 (앱처럼)
function place(P) {
  const lo = F.recommendBox(P.all.map((n) => n.midi), 5);
  const res = {};
  { const out = new Map(); let start = lo; P.cyc.forEach((ns) => { const o = F.boxPath(ns, lo, start, P.spb); o.forEach((v, k) => out.set(k, v)); if (o.lastIdx != null) start = o.lastIdx; }); res.box = out; }
  ['strict', 'closed', 'stretch', 'jump'].forEach((lv) => { const out = new Map(); let start = null; P.cyc.forEach((ns) => { const o = F.classicPath(ns, lv, P.spb, start); o.forEach((v, k) => out.set(k, v)); start = o.lastPos; }); res[lv] = out; });
  res.free = F.freePath(P.all);
  return { res, lo };
}
const SUMS = ['n', 'shifts', 'shiftFrets', 'good', 'ext', 'jumps', 'rolls', 'skips', 'open', 'restMoves'];
const blank = () => ({ cost: 0, frets: [], same: 0, inBox: 0, m: Object.fromEntries(SUMS.map((k) => [k, 0])) });
function addTo(acc, P, places, ref, lo) {
  const { path: fp, cost } = F.fingers(places, P.all, P.spb);
  const m = F.measure(fp, P.all, P.spb, cost);
  SUMS.forEach((k) => { acc.m[k] += m[k]; });
  acc.cost += cost;
  fp.forEach((x) => { if (x && x.fret > 0) acc.frets.push(x.fret); });
  places.forEach((p, i) => { if (!p) return; if (ref && ref[i] && ref[i].string === p.string && ref[i].fret === p.fret) acc.same++; if (p.fret >= lo && p.fret <= lo + 3) acc.inBox++; });
  return fp;
}
function row(name, a) {
  const n = a.m.n, per = (v) => ((100 * v) / n).toFixed(1);
  const fr = a.frets.slice().sort((x, y) => x - y), q = (r) => fr[Math.min(fr.length - 1, Math.floor(r * fr.length))];
  return [name.padEnd(16), per(a.m.shifts).padStart(6), (a.m.shifts ? Math.round((100 * a.m.good) / a.m.shifts) + '%' : '-').padStart(6), per(a.m.shiftFrets).padStart(6), per(a.m.ext).padStart(6), per(a.m.jumps).padStart(6), per(a.m.skips).padStart(6), per(a.m.open).padStart(6), per(a.cost).padStart(7), (Math.round((100 * a.inBox) / n) + '%').padStart(6), `${(fr.reduce((x, y) => x + y, 0) / fr.length).toFixed(1)} (${q(0.1)}–${q(0.9)})`.padStart(13), (Math.round((100 * a.same) / n) + '%').padStart(6)].join(' ');
}
const tabOf = (fp, from, to) => {
  const out = [];
  for (let i = from; i < to; i++) { const x = fp[i], pv = fp[i - 1]; if (!x) { out.push('·'); continue; } const mv = pv && x.fret > 0 && pv.pos != null && x.pos !== pv.pos; out.push(`${mv ? '| ' : ''}${x.string}-${x.fret}(${x.finger}${x.ext ? '+' : ''})`); }
  return out.join(' ');
};

function pans() {
  const total = Object.fromEntries(METHODS.map(([k]) => [k, blank()]));
  const perSong = [];
  let example = null;
  SONGS.forEach((sd, si) => {
    const song = Object.fromEntries(METHODS.map(([k]) => [k, blank()]));
    for (const seed of [11, 23, 37]) {
      const P = makePan(sd, seed * 1000 + si);
      const { res, lo } = place(P);
      const ref = P.all.map((n) => res.strict.get(n.q) || null);
      const fps = {};
      METHODS.forEach(([k]) => { const places = P.all.map((n) => res[k].get(n.q) || null); fps[k] = addTo(total[k], P, places, ref, lo); addTo(song[k], P, places, ref, lo); });
      if (!example && sd.name === '251') example = { P, fps, lo };
    }
    perSong.push([sd.name, song]);
  });
  const H = ['방식'.padEnd(16), '손옮김', '좋은%', '옮긴칸', '뻗기', '점프', '줄건넘', '개방현', '손점수', '박스안', '프렛 가운데(10–90%)', '엄격과'].join(' ');
  console.log(`\n잼 파트너 판 — 내 곡 ${SONGS.length}곡 × 판 셋, 음 ${total.strict.m.n}개 (100음마다 · 쉬지 않고 옮긴 것만 · 손가락은 모두 같은 잣대)`);
  console.log(H);
  METHODS.forEach(([k, nm]) => console.log(row(nm, total[k])));
  console.log('\n곡마다 손 옮김 / 100음 (엄격 · 박스 · 자유)  · 박스 안 몫');
  perSong.forEach(([nm, s]) => { const p = (k) => ((100 * s[k].m.shifts) / s[k].m.n).toFixed(1); console.log(`  ${nm.padEnd(22)} ${p('strict').padStart(5)} ${p('box').padStart(5)} ${p('free').padStart(5)}   박스 안 ${Math.round((100 * s.box.inBox) / s.box.m.n)}% · 엄격도 박스 안 ${Math.round((100 * s.strict.inBox) / s.strict.m.n)}%`); });
  if (example) {
    const { P, fps, lo } = example;
    console.log(`\n보기: '251' 첫 판 앞 16음 (줄-프렛(손가락), | = 손 옮김, + = 뻗기) · 추천 박스 ${lo} ~ ${lo + 3}프렛`);
    console.log('  음: ' + P.all.slice(0, 16).map((n) => NAMES[mod(n.midi, 12)] + (Math.floor(n.midi / 12) - 1)).join(' '));
    METHODS.forEach(([k, nm]) => console.log(`  ${nm.padEnd(16)} ${tabOf(fps[k], 0, 16)}`));
  }
}

// 음계: 우리 대각선 폼(6줄 · 5줄)의 자리 ↔ 클래식 법칙으로 같은 음 (8분음표 ♩100)
function scale(keys, detail) {
  const rows = [];
  for (const shape of ['1-1', '1-2']) for (const K of keys) {
    const f = FM.formOf({ mode: 'loose', shape }, { pc: K, mode: 'major' });
    const ms = [...f.core].filter((m) => m >= f.min && m <= f.max).sort((a, b) => a - b);
    const notes = ms.map((m, i) => ({ q: { i }, midi: m, t: i * 0.5 }));
    const spb = 0.6;
    const ours = notes.map((n) => f.cells.get(n.midi) || null);
    const runs = {};
    runs.form = F.fingers(ours, notes, spb);
    ['strict', 'closed'].forEach((lv) => { const o = F.classicPath(notes, lv, spb); const places = notes.map((n) => o.get(n.q) || null); runs[lv] = F.fingers(places, notes, spb); });
    const r = { shape, K, n: notes.length, lo: NAMES[mod(ms[0], 12)] + (Math.floor(ms[0] / 12) - 1), hi: NAMES[mod(ms[ms.length - 1], 12)] + (Math.floor(ms[ms.length - 1] / 12) - 1) };
    Object.entries(runs).forEach(([k, v]) => { r[k] = Object.assign(F.measure(v.path, notes, spb, v.cost), { path: v.path }); });
    rows.push(r);
    if (detail && detail(r)) {
      console.log(`\n${shape === '1-1' ? '6줄 폼' : '5줄 폼'} · ${NAMES[K]} 메이저 · ${r.lo} ~ ${r.hi} (${r.n}음, 오름)`);
      [['form', '우리 폼'], ['strict', '클래식 엄격'], ['closed', '엄격 · 개방현 없이']].forEach(([k, nm]) => console.log(`  ${nm.padEnd(12)} 옮김 ${r[k].shifts} (좋은 ${r[k].good}) · 뻗기 ${r[k].ext} · 점프 ${r[k].jumps} · 손점수 ${Math.round(r[k].per100.cost * r[k].n / 100)}\n    ${tabOf(r[k].path, 0, r.n)}`));
    }
  }
  const sum = (shape, k, f) => rows.filter((r) => r.shape === shape).reduce((a, r) => a + f(r[k]), 0);
  console.log(`\n음계 ${keys.length}키 합 (오름 한 번씩, 폼의 음역 전부)`);
  for (const shape of ['1-1', '1-2']) {
    const n = rows.filter((r) => r.shape === shape).reduce((a, r) => a + r.n, 0);
    [['form', '우리 폼'], ['strict', '클래식 엄격'], ['closed', '엄격 · 개방현 없이']].forEach(([k, nm]) => console.log(`  ${(shape === '1-1' ? '6줄 폼' : '5줄 폼')} ${nm.padEnd(12)} 음 ${n} · 옮김 ${sum(shape, k, (x) => x.shifts)} (좋은 ${sum(shape, k, (x) => x.good)}) · 뻗기 ${sum(shape, k, (x) => x.ext)} · 점프 ${sum(shape, k, (x) => x.jumps)} · 개방현 ${sum(shape, k, (x) => x.open)} · 손점수/100음 ${((100 * sum(shape, k, (x) => x.per100.cost * x.n / 100)) / n).toFixed(1)}`));
  }
}

if (require.main === module) {
  const arg = process.argv[2];
  if (arg === 'scale') scale([...Array(12).keys()], () => true);
  else { pans(); scale([...Array(12).keys()], (r) => r.K === 0); }
} else module.exports = { SONGS, NAMES, barsOfSong, makePan, place, tabOf, mod };
