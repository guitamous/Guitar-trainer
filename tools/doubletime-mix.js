/* 더블타임을 판이 고른다 — 실제 솔로와 같은 잣대로 (12-25 낮, docs/pan.md '판이 더블타임을 고른다' · 실제 쪽 숫자는 guide.md '느린 곡은 실제의 절반만 친다' · tools/tempo-density.py)
 *   node tools/doubletime-mix.js                     # 32마디 곡 · 스트레이트(솔로만 잠깐 섞기) · ♩62 · 85 · 105 · 125 · 판 두 코러스 · [연주]까지
 *   FEEL=swing node tools/doubletime-mix.js          # 스윙 (다 같이만 · 드물게: 실제 솔로의 몫과는 일부러 다르다 — 사용자가 듣고 정함)
 *   SEEDS=30 BPMS=100 node tools/doubletime-mix.js "G.setDouble(1.2)"   # 첫 인자: 먼저 돌릴 JS (G.setDouble(솔로만 잠깐의 몫 배율, 세기의 무게))
 *   MODE=cycle node tools/doubletime-mix.js          # 견줄 때: 바퀴 통째로만 (솔로만 잠깐 없이 · 판이 '다 같이'로 고른 바퀴만)
 * 찍는 것: 더블타임 마디(9음 넘게)의 몫 · 그 마디가 이어지는 길이(가운데 · 넷 넘게) · 판을 여덟 토막으로 · 마디당 음 · 줄을 이은 자리(평소 줄 ↔ 더블타임 줄)의 음정 ↔ 그 밖의 마디 줄의 음정.
 * 괄호 = 실제. 마디의 음 수는 [연주]까지 켠 줄로 센다. */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (process.argv[2]) eval(process.argv[2]);
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const modN = (n, m) => ((n % m) + m) % m;
const barsOf = (text) => { let slot = 0; return text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/), beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats, slot: slot++ })) }; }); };
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells), keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const A8 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', B8 = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
const key = { pc: 0, mode: 'major' }, bars = withFn(barsOf(A8 + A8 + B8 + A8), key), nb = bars.length, CYC = 2, total = nb * CYC;
const FEEL = process.env.FEEL || 'straight', SEEDS = +(process.env.SEEDS || 16), BPMS = (process.env.BPMS || '62,85,105,125').split(',').map(Number), MODE = process.env.MODE || 'mix';
const REAL = (bpm) => (bpm < 75 ? { sh: 71, med: 2, long: 33, e8: '54 74 74 77 78 78 74 61', npb: 13.3 } : bpm < 95 ? { sh: 51, med: 2, long: 22, e8: '36 48 59 56 54 52 62 40', npb: 9.5 } : bpm < 115 ? { sh: 42, med: 2, long: 21, e8: '29 38 41 47 52 48 52 29', npb: 8.6 } : { sh: 31, med: 1, long: 16, e8: '19 28 32 34 35 36 34 27', npb: 6.8 });
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; }, pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
for (const bpm of BPMS) {
  let dtBars = 0, allBars = 0, notes = 0, chosen = 0, allCyc = 0, cycN = 0, ms = 0; const runs = [], e8 = Array.from({ length: 8 }, () => [0, 0]), joinIv = [], otherIv = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const form = G.panForm(bars, CYC), F = G.panFlow(total, bpm, rngOf(seed * 31), null, Math.max(1, Math.round(total / 32)), form);
    const D = G.panDouble(F.lv, { cycles: CYC, bars: nb, bpm, rng: rngOf(seed * 53), feel: FEEL });
    let state = null; const cnt = [], src = [], lines = [];
    for (let c = 0; c < CYC; c++) {
      const cut = (k) => F[k].slice(c * nb, c * nb + nb).concat([F[k][(c * nb + nb) % F[k].length]]);
      const want = MODE === 'cycle' ? Array(nb).fill(!!D.all[c]) : D.bars.slice(c * nb, c * nb + nb);
      cycN++; if (D.all[c]) allCyc++; chosen += want.filter(Boolean).length;
      const t0 = process.cpuUsage();
      const r = G.planCycle(bars, { rng: rngOf(seed * 1000 + c), state, nextFirst: bars[0].cells[0].chord, bpm, key, feel: FEEL, two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true, pan: { bars: total, at: c * nb, n: Math.max(1, Math.round(total / 32)) }, flow: { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last, sk: cut('sk'), sl: cut('sl'), cho: cut('cho') }, dtBars: want });
      const u = process.cpuUsage(t0); ms += (u.user + u.system) / 1000;
      state = r.state;
      r.bars.forEach((ns, b) => { cnt.push(ns.length); src.push(ns.some((q) => q.dt) ? 'D' : ns.length ? 'N' : src.length && want[b] ? 'D' : 'N'); lines.push(ns.map((q) => ({ t: (c * nb + b) * 4 + q.at, m: q.midi }))); });
    }
    cnt.forEach((n, i) => { allBars++; notes += n; const k = Math.min(7, Math.floor((i * 8) / total)); e8[k][1]++; if (n >= 9) { dtBars++; e8[k][0]++; } });
    for (let i = 0; i < cnt.length; i++) if (cnt[i] >= 9 && (i === 0 || cnt[i - 1] < 9)) { let e = i; while (e < cnt.length && cnt[e] >= 9) e++; runs.push(e - i); }
    for (let i = 1; i < lines.length; i++) { const a = lines[i - 1], b = lines[i]; if (!a.length || !b.length) continue; const iv = Math.abs(b[0].m - a[a.length - 1].m); (src[i] !== src[i - 1] ? joinIv : otherIv).push(iv); }
  }
  const real = REAL(bpm);
  console.log(`♩${bpm} (${MODE === 'cycle' ? '바퀴 통째로만' : '다 같이 + 솔로만 잠깐'} · 씨앗 ${SEEDS} · ${total}마디 판): 더블타임 마디 ${pct(dtBars, allBars)}% (${real.sh}) · 이어지는 길이 가운데 ${med(runs)}마디 (${real.med}) · 넷 넘게 ${pct(runs.filter((x) => x >= 4).length, runs.length)}% (${real.long}) · 마디당 ${(notes / allBars).toFixed(1)}음 (${real.npb})`);
  console.log(`   판이 고른 마디 ${pct(chosen, allBars)}% · 다 같이 가는 코러스 ${pct(allCyc, cycN)}% · 여덟 토막 ${e8.map((x) => pct(x[0], x[1])).join(' ')} (${real.e8}) · 이은 자리의 음정 가운데 ${med(joinIv)}반음 · 7 넘게 ${pct(joinIv.filter((x) => x > 7).length, joinIv.length)}% (그 밖의 마디 줄 ${med(otherIv)}반음 · ${pct(otherIv.filter((x) => x > 7).length, otherIv.length)}%) · 한 바퀴 짓는 데 ${(ms / cycN).toFixed(0)}ms`);
}
