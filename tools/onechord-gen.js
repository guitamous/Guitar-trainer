/* 원코드 잼 — 잼 파트너가 한 코드 곡에서 지금 무엇을 치나 (12-23 밤, docs/guide.md '원코드 잼 공부')
 *   node tools/onechord-gen.js                 # [연주]까지 켠 줄 (들리는 그대로)
 *   node tools/onechord-gen.js "G.setCalm(false)" '{}'      # 첫 인자: 먼저 돌릴 JS · 둘째: planCycle에 더할 옵션(JSON) — 이 보기는 뼈대 전체
 *   SEEDS=6 node tools/onechord-gen.js
 * 실제 쪽 같은 잣대: python3 -I tools/onechord-pitch.py (음 재료 · 바깥으로 나갔다 들어오기 · 숨은 턴어라운드) · python3 -I tools/onechord-motif.py (되풀이 · 리듬 · 숨 · 음역).
 * 곡: 한 코드 32마디 (Dm7 ♩120 · Dm7 ♩160 · D7 ♩120 · Cmaj7 ♩120) + 견줄 것으로 움직이는 화성 32마디 (♩135).
 * 찍는 것 — 재료(코드톤 · 스케일 음 · 바깥, 박 위 · 박 사이, 펜타 안) · 아이디어 가운데 바로 앞의 변주 · 마디 리듬 꼴이 앞 마디 · 두 마디 앞 · 네 마디 앞과 닮은 몫(자카드 0.75 넘게, 음 셋부터인 마디) ↔ 우연 ·
 *   빽빽함(마디당 음 · 빈 마디 · 네 마디 묶음마다) · 음역(네 마디 묶음의 평균 높이가 옮기는 폭) · 문장 길이 · 숨 · 긴 음 · 긴 쉼 · 빌려 온 실제 마디가 몇 군데서 왔나.
 * 스케일은 코드 갈래마다 (마이너 7 → 도리안 · 도미넌트 → 믹솔리디안 · 메이저 → 아이오니안) — 실제 쪽 도구와 같은 정의. */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (process.argv[2]) eval(process.argv[2]);
const OPTS = JSON.parse(process.argv[3] || '{"pass":true,"orn":true}');
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const rep = (bar, n) => Array.from({ length: n }, () => bar).join(' | ');
const A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', B8 = 'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7';
const SONGS = [
  ['Dm7 한 코드 ♩120', '| ' + rep('Dm7', 32) + ' |', 120, { pc: 2, mode: 'minor' }],
  ['Dm7 한 코드 ♩160', '| ' + rep('Dm7', 32) + ' |', 160, { pc: 2, mode: 'minor' }],
  ['D7 한 코드 ♩120', '| ' + rep('D7', 32) + ' |', 120, { pc: 2, mode: 'major' }],
  ['Cmaj7 한 코드 ♩120', '| ' + rep('Cmaj7', 32) + ' |', 120, { pc: 0, mode: 'major' }],
  ['움직이는 화성 ♩135', '| ' + [A8, A8, B8, A8].join(' | ') + ' |', 135, { pc: 0, mode: 'major' }],
];
const SCALE = { M: [0, 2, 4, 5, 7, 9, 11], d: [0, 2, 4, 5, 7, 9, 10], m: [0, 2, 3, 5, 7, 9, 10] }, PENT = { M: [0, 2, 4, 7, 9], d: [0, 2, 4, 7, 9], m: [0, 3, 5, 7, 10] };
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '–');
const SEEDS = Number(process.env.SEEDS) || 4, CYC = Number(process.env.CYC) || 12;
for (const [name, text, bpm, key] of SONGS) {
  const bars = withFn(barsOf(text), key), nb = bars.length, spb = 60 / bpm;
  const M = { n: 0, ct: 0, sc: 0, out: 0, on: 0, onCt: 0, onSc: 0, onOut: 0, pent: 0, long: 0 };
  const MS = { ideas: 0, imm: 0, far: 0 };
  let barsN = 0, empty = 0, restLong = 0, snd = 0, tot = 0; const blocks = Array.from({ length: nb / 4 }, () => [0, 0]), regMove = [], phLen = [], brLen = [], srcs = new Map(); let picks = 0, runs = 0, again64 = 0, again32 = 0;
  const sim = { p1: [0, 0], p2: [0, 0], p4: [0, 0], rnd: [0, 0], cont1: [0, 0] }, sim8 = { p1: [0, 0], p2: [0, 0], p4: [0, 0], rnd: [0, 0] }; // sim8: 8분 칸 여덟 (실제 자료는 스윙 8분을 여러 칸으로 적어서 48칸으로는 닮음이 낮게 나온다 — 견줄 때는 8분 칸으로)
  for (let seed = 1; seed <= SEEDS; seed++) {
    let st = null; const f = [], slots = [], slots8 = [], shapes = [], hist = [];
    for (let cyc = 0; cyc < CYC; cyc++) {
      const r = G.planCycle(bars, Object.assign({ rng: rngOf(seed * 1000 + cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, pan: { bars: nb, at: 0 } }, OPTS));
      st = r.state;
      if (r.mstat) { MS.ideas += r.mstat.ideas; MS.imm += r.mstat.imm; MS.far += r.mstat.far; }
      let last = null; (r.plan || []).forEach((c) => { if (!c) { last = null; return; } picks++; srcs.set(c.s, (srcs.get(c.s) || 0) + 1); { const k = c.s + ':' + c.b, i = hist.lastIndexOf(k); if (i >= 0 && hist.length - i <= 64) again64++; if (i >= 0 && hist.length - i <= 32) again32++; hist.push(k); } if (!last || last.s !== c.s || last.b !== c.b - 1) runs++; last = c; });
      r.bars.forEach((ns, b) => {
        barsN++; if (!ns.length) empty++;
        const cell = (at) => { let c = bars[b].cells[0]; bars[b].cells.forEach((x) => { if (x.start <= at + 1e-9) c = x; }); return c; };
        const set = new Set(), set8 = new Set(), ps = [];
        ns.slice().sort((x, y) => x.at - y.at).forEach((q) => {
          const c = cell(q.at), fam = G.famOf(c.chord), rel = modN(q.midi - c.chord.rootPc, 12), isCt = c.chord.tones.some((t) => t.pc === modN(q.midi, 12)), inSc = (SCALE[fam] || SCALE.M).includes(rel), onb = Math.abs(q.at - Math.round(q.at)) < 1e-6;
          M.n++; if (isCt) M.ct++; else if (inSc) M.sc++; else M.out++;
          if (onb) { M.on++; if (isCt) M.onCt++; else if (inSc) M.onSc++; else M.onOut++; }
          if ((PENT[fam] || PENT.M).includes(rel)) M.pent++;
          if (q.dur > 1 + 1e-9) M.long++;
          set.add(Math.round(q.at * 12) % 48); set8.add(Math.floor(q.at * 2 + 1e-9)); ps.push(q.midi);
          f.push(Object.assign({ s: (cyc * nb + b) * 4 + q.at }, q));
          blocks[Math.floor(b / 4)][0]++;
        });
        blocks[Math.floor(b / 4)][1]++;
        slots.push(set); slots8.push(set8); shapes.push(ps);
      });
    }
    f.sort((a, b) => a.s - b.s);
    // 리듬 꼴이 닮은 마디 (음 셋부터): 앞 마디 · 두 마디 앞 · 네 마디 앞 ↔ 우연
    const jac = (a, b) => { let i = 0; a.forEach((x) => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); };
    const rnd = rngOf(seed * 7 + 5);
    slots.forEach((s2, i) => {
      if (s2.size < 3) return;
      [[1, sim.p1], [2, sim.p2], [4, sim.p4]].forEach(([k, acc]) => { const o = slots[i - k]; if (!o || o.size < 3) return; acc[1]++; if (jac(s2, o) > 0.75) acc[0]++; });
      const o1 = slots[i - 1]; if (o1 && o1.size >= 3 && jac(s2, o1) > 0.75) { const dir = (p) => p.slice(1).map((x, k) => Math.sign(x - p[k])).join(','); sim.cont1[1]++; if (dir(shapes[i]) === dir(shapes[i - 1])) sim.cont1[0]++; }
      const j = Math.floor(rnd() * slots.length); if (j !== i && slots[j].size >= 3) { sim.rnd[1]++; if (jac(s2, slots[j]) > 0.75) sim.rnd[0]++; }
      const e = slots8[i]; [[1, sim8.p1], [2, sim8.p2], [4, sim8.p4]].forEach(([k, acc]) => { const o = slots[i - k]; if (!o || o.size < 3) return; acc[1]++; if (jac(e, slots8[i - k]) > 0.75) acc[0]++; });
      if (j !== i && slots[j].size >= 3) { sim8.rnd[1]++; if (jac(e, slots8[j]) > 0.75) sim8.rnd[0]++; }
    });
    // 문장 · 숨 · 쉼
    let cur = null; const P = [];
    f.forEach((q, i) => { const pv = f[i - 1]; if (!cur || q.ps || (pv && pv.pe)) { cur = []; P.push(cur); } cur.push(q); if (pv && q.s - (pv.s + pv.dur) > 2 + 1e-9) restLong++; });
    P.forEach((p, i) => { const a = p[0], z = p[p.length - 1], len = z.s + z.dur - a.s; snd += len; if (p.length >= 2) phLen.push(len); const nx = P[i + 1]; if (nx) brLen.push(nx[0].s - (z.s + z.dur)); });
    tot += f.length ? f[f.length - 1].s + f[f.length - 1].dur - f[0].s : 0;
    // 음역: 네 마디 묶음의 평균 높이가 옮기는 폭
    const reg = []; for (let g = 0; g * 16 < CYC * nb * 4; g++) { const xs = f.filter((q) => q.s >= g * 16 && q.s < g * 16 + 16).map((q) => q.midi); if (xs.length >= 4) reg.push(xs.reduce((a, x) => a + x, 0) / xs.length); else reg.push(null); }
    for (let g = 1; g < reg.length; g++) if (reg[g] != null && reg[g - 1] != null) regMove.push(Math.abs(reg[g] - reg[g - 1]));
  }
  const top = [...srcs.entries()].sort((a, b) => b[1] - a[1]), SO = globalThis.TT.ctData.solos;
  console.log(`\n== ${name} (마디 ${barsN} · 음 ${M.n})`);
  console.log(`  재료: 코드톤 ${pct(M.ct, M.n)} · 스케일 음 ${pct(M.sc, M.n)} · 바깥 ${pct(M.out, M.n)}% — 박 위 ${pct(M.onCt, M.on)} · ${pct(M.onSc, M.on)} · ${pct(M.onOut, M.on)}% · 박 사이 ${pct(M.ct - M.onCt, M.n - M.on)} · ${pct(M.sc - M.onSc, M.n - M.on)} · ${pct(M.out - M.onOut, M.n - M.on)}% · 펜타 안 ${pct(M.pent, M.n)}%`);
  console.log(`  아이디어 ${MS.ideas}: 바로 앞의 변주 ${pct(MS.imm, MS.ideas)}% · 더 앞 ${pct(MS.far, MS.ideas)}%`);
  console.log(`  마디 리듬 꼴이 닮음: 앞 마디 ${pct(sim.p1[0], sim.p1[1])}% · 두 마디 앞 ${pct(sim.p2[0], sim.p2[1])}% · 네 마디 앞 ${pct(sim.p4[0], sim.p4[1])}% ↔ 우연 ${pct(sim.rnd[0], sim.rnd[1])}% · 닮은 앞 마디와 오르내림까지 같음 ${pct(sim.cont1[0], sim.cont1[1])}%`);
  console.log(`  8분 칸으로 (실제와 견줄 때): 앞 마디 ${pct(sim8.p1[0], sim8.p1[1])}% · 두 마디 앞 ${pct(sim8.p2[0], sim8.p2[1])}% · 네 마디 앞 ${pct(sim8.p4[0], sim8.p4[1])}% ↔ 우연 ${pct(sim8.rnd[0], sim8.rnd[1])}%   (실제 한 코드 17 · 18 · 17 ↔ 13 · 움직이는 데 20 · 19 · 18 ↔ 17)`);
  console.log(`  빽빽함: 마디당 ${(M.n / barsN).toFixed(2)}음 · 빈 마디 ${pct(empty, barsN)}% · 네 마디 묶음마다 ${blocks.map(([n, b]) => (n / b).toFixed(1)).join(' ')}`);
  console.log(`  문장 길이 가운데 ${med(phLen).toFixed(1)}박 (${(med(phLen) * spb).toFixed(1)}초) · 숨 ${med(brLen).toFixed(2)}박 (${(med(brLen) * spb).toFixed(2)}초) · 소리 나는 몫 ${pct(snd, tot)}% · 한 박 넘게 끄는 음 ${pct(M.long, M.n)}% · 두 박 넘는 쉼 100마디마다 ${(100 * restLong / barsN).toFixed(1)}`);
  console.log(`  음역: 네 마디 묶음의 평균 높이가 옮기는 폭 가운데 ${med(regMove).toFixed(1)}반음`);
  console.log(`  빌려 온 실제 마디: 솔로 ${srcs.size}곳 · 가장 많이 빌린 솔로의 몫 ${pct(top[0][1], picks)}% · 위 다섯 ${pct(top.slice(0, 5).reduce((a, x) => a + x[1], 0), picks)}% · 한 연주자를 이어 간 마디 ${(picks / runs).toFixed(2)} · 같은 실제 마디를 32마디 안에 또 ${pct(again32, picks)}% · 64마디 안에 또 ${pct(again64, picks)}%`);
  if (process.env.WHO) console.log('    ' + top.slice(0, 5).map(([i, n]) => `${SO[i] ? SO[i].p + ' — ' + SO[i].t + ' ♩' + SO[i].bpm : i} ${pct(n, picks)}%`).join(' · '));
}
