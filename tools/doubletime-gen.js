/* 느린 곡 더블타임 — 엔진의 dt 옵션(guide.js planCycle의 opts.dt)을 끈 것 ↔ 켠 것을 같은 잣대로 (12-24, docs/guide.md '느린 곡은 실제의 절반만 친다')
 *   node tools/doubletime-gen.js                          # [연주]까지 켠 줄 · 스윙 · ♩62 · 80 · 100
 *   STAGE=1 node tools/doubletime-gen.js                  # 1 = [코드톤]만 · 2 = [접근음]까지 · 3 = [연주]까지 (기본) · ALL=1이면 셋 다
 *   FEEL=straight BPMS=72,90 node tools/doubletime-gen.js # 스트레이트 · 다른 빠르기
 *   node tools/doubletime-gen.js "G.setDt(false)"         # 첫 인자: 먼저 돌릴 JS (G = TT.guide의 시험용 다이얼 — setDt(문장 길이를 곡의 빠르기로, 타겟음을 곡의 8분 칸에서만))
 *   OLD=1 node tools/doubletime-gen.js                    # 엔진을 안 고치고 밖에서 감싸던 12-24의 실험(마디를 펴서 두 배 빠르기로 부르고 접기)도 같이 찍는다
 * 찍는 것: 마디당 음 (초마다) · 9음 넘는 마디(더블타임) · 3음 아래 마디 · 음의 자리 · 빠르기가 먼 솔로에서 빌린 마디 · 코드톤 몫 · 문장 길이 · 숨(초, 가운데) ·
 *   가장 짧은 음 사이 · 1초 동안 가장 많이 친 음 수 (사람이 칠 수 있는 빠르기인가 — 스윙을 입히기 전 자리로) · 한 바퀴를 짓는 데 든 시간(판 검수의 다시 짓기까지, CPU ms).
 * 실제 쪽: python3 -I tools/tempo-density.py */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (process.argv[2]) eval(process.argv[2]);
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); c.slot = i; }); return bars; };
// 12-24의 실험: 엔진 밖에서 곡의 마디 하나 → 엔진 마디 둘 (칸의 박을 두 배로, 마디 줄에서 가른다) · 두 배 빠르기로 짓고 접기 (OLD=1)
const doubleBars = (bars) => { const out = []; bars.forEach((bar) => { const a = { cells: [] }, b = { cells: [] }; bar.cells.forEach((c) => { const s = c.start * 2, e = s + c.beats * 2; if (s < 4) a.cells.push(Object.assign({}, c, { start: s, beats: Math.min(4, e) - s })); if (e > 4) b.cells.push(Object.assign({}, c, { start: Math.max(4, s) - 4, beats: e - Math.max(4, s) })); }); out.push(a, b); }); return out; };
const wrapOld = (bars, o) => { const r = G.planCycle(doubleBars(bars), Object.assign({}, o, { bpm: o.bpm * 2, pan: o.pan ? { bars: o.pan.bars * 2, at: o.pan.at * 2 } : o.pan })); const fold = bars.map(() => []); r.bars.forEach((ns, eb) => ns.forEach((q) => fold[eb >> 1].push(Object.assign({}, q, { at: ((eb & 1) * 4 + q.at) / 2, dur: q.dur / 2 })))); return Object.assign({}, r, { bars: fold, eng: { plan: r.plan } }); };
const A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', B8 = 'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7';
const SONGS = [['재즈 32마디', '| ' + [A8, A8, B8, A8].join(' | ') + ' |', { pc: 0, mode: 'major' }], ['Dm7 한 코드 8마디', '| ' + Array.from({ length: 8 }, () => 'Dm7').join(' | ') + ' |', { pc: 2, mode: 'minor' }], ['1564 3화음 4마디', '| C | G | Am | F |', { pc: 0, mode: 'major' }]];
const STAGES = { 1: ['[코드톤]', {}], 2: ['[접근음]', { orn: true }], 3: ['[연주]', { orn: true, pass: true, ten: true, pent: true }] };
const stages = process.env.ALL ? [1, 2, 3] : [Number(process.env.STAGE) || 3];
const feel = process.env.FEEL === 'straight' ? 'straight' : 'swing';
const bpms = (process.env.BPMS || '62,80,100').split(',').map(Number);
const SEEDS = Number(process.env.SEEDS) || 3, BARS = Number(process.env.BARS) || 192;
const SO = globalThis.TT.ctData.solos, PSO = globalThis.TT.popData ? globalThis.TT.popData.solos : null;
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const row = (name, bpm, mode, st) => {
  const bars = withFn(barsOf(name[1]), name[2]), nb = bars.length, key = name[2], panB = Math.max(32, nb);
  const BOOK = G.styleGuess(bars, key) === 'pop' && PSO ? PSO : SO; // 엔진이 빌려 오는 책 (단순한 3화음 곡은 팝 책)
  let notes = 0, barsN = 0, far = 0, picks = 0, ct = 0, busy = 0, thin = 0, cpu = 0, cycles = 0, peak = 0; const pos = { '정박': 0, '8분 뒷박': 0, '16분': 0, '그 밖': 0 }, lens = [], brs = [], iois = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    let state = null; const fl = [];
    for (let c = 0; c < Math.ceil(BARS / nb); c++) {
      const o = Object.assign({ rng: rngOf(seed * 100 + c), state, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, feel, pan: { bars: panB, at: (c * nb) % panB } }, STAGES[st][1]);
      const c0 = process.cpuUsage().user, r = mode === 'old' ? wrapOld(bars, o) : G.planCycle(bars, Object.assign(o, mode === 'dt' ? { dt: true } : {}));
      cpu += (process.cpuUsage().user - c0) / 1000; cycles++; state = r.state;
      const eBpm = mode === 'off' ? bpm : bpm * 2; // 빌린 마디: 엔진 쪽 것을 엔진 쪽 빠르기와 견준다 (더블타임이면 두 배)
      ((r.eng && r.eng.plan) || r.plan || []).forEach((p) => { if (!p) return; const so = BOOK[p.s]; if (!so || !so.bpm) return; picks++; const rt = so.bpm / eBpm; if (!(rt > 0.65 && rt < 1.55)) far++; });
      r.bars.forEach((ns, b) => { barsN++; notes += ns.length; if (ns.length >= 9) busy++; if (ns.length < 3) thin++;
        ns.forEach((q) => { const f = q.at - Math.floor(q.at + 1e-9); if (f < 0.02 || f > 0.98) pos['정박']++; else if (Math.abs(f - 0.5) < 0.02) pos['8분 뒷박']++; else if (Math.abs(f - 0.25) < 0.02 || Math.abs(f - 0.75) < 0.02) pos['16분']++; else pos['그 밖']++;
          let cell = bars[b].cells.reduce((a2, x) => (x.start <= q.at + 1e-9 ? x : a2), bars[b].cells[0]);
          if (q.ant) cell = bars[b].cells.find((x) => x.start > q.at + 1e-9) || bars[(b + 1) % nb].cells[0]; // 앞당긴 음은 바로 다음 칸의 코드
          if (cell.chord.tones.some((t) => t.pc === modN(q.midi, 12))) ct++; fl.push(Object.assign({}, q, { s: (c * nb + b) * 4 + q.at })); }); });
    }
    fl.sort((a, b) => a.s - b.s);
    const spb = 60 / bpm, ph = []; let cur = null;
    fl.forEach((q, i) => { const pv = fl[i - 1]; if (pv) iois.push((q.s - pv.s) * spb); if (!cur || q.ps || (pv && pv.pe)) { cur = []; ph.push(cur); } cur.push(q); });
    ph.forEach((p, i) => { if (p.length >= 2) lens.push((p[p.length - 1].s + p[p.length - 1].dur - p[0].s) * spb); const nx = ph[i + 1]; if (nx) brs.push(Math.max(0, nx[0].s - (p[p.length - 1].s + p[p.length - 1].dur)) * spb); });
    for (let i = 0, j = 0; i < fl.length; i++) { while (fl[j].s * spb < fl[i].s * spb - 1 + 1e-9) j++; peak = Math.max(peak, i - j + 1); } // 1초 창 안의 음 수
  }
  const io = iois.filter((x) => x > 1e-6).sort((a, b) => a - b);
  console.log(`  ${STAGES[st][0]} ${mode === 'dt' ? '더블타임' : mode === 'old' ? '밖에서 감싼' : '지금    '}: 마디당 ${(notes / barsN).toFixed(1)}음 (초마다 ${(notes / barsN / (240 / bpm)).toFixed(1)}) · 9음 넘는 마디 ${(100 * busy / barsN).toFixed(0)}% · 3음 아래 ${(100 * thin / barsN).toFixed(0)}% · 자리 ` + Object.entries(pos).map(([k, v]) => `${k} ${(100 * v / notes).toFixed(0)}`).join(' · ') + `% · 빠르기가 먼 마디 ${(100 * far / Math.max(1, picks)).toFixed(0)}% · 코드톤 ${(100 * ct / notes).toFixed(0)}% · 문장 ${med(lens).toFixed(1)}초 · 숨 ${med(brs).toFixed(2)}초 · 가장 짧은 음 사이 ${io[0].toFixed(3)}초 (아래 1% ${io[Math.floor(io.length / 100)].toFixed(3)}) · 1초에 가장 많이 ${peak}음 · 한 바퀴 ${(cpu / cycles).toFixed(0)}ms`);
};
for (const name of SONGS) for (const bpm of bpms) {
  console.log(`${name[0]} ♩${bpm} ${feel === 'straight' ? '스트레이트' : '스윙'}`);
  for (const st of stages) for (const mode of ['off', 'dt'].concat(process.env.OLD ? ['old'] : [])) row(name, bpm, mode, st);
}
console.log('실제 (마디당 음 가운데 · 9음 넘는 마디): ♩75 아래 13.3 · 71% / ♩75 ~ 95 9.5 · 51% / ♩95 ~ 115 8.6 · 42% / ♩115 ~ 150 6.8 · 31%');
