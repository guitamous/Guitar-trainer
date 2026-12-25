/* 곡의 형식과 잼 파트너 — tools/form-study.py와 같은 잣대로 잼 파트너의 줄을 잰다 (12-25 집, docs/pan.md '판이 곡을 읽는 법')
 *   node tools/form-gen.js                 # 지금 엔진 ([연주]까지 · 판이 줄거리를 넘김 · 판 길이 2배 = 두 코러스)
 *   FORM=0 node tools/form-gen.js          # 판이 형식을 안 읽을 때 (견줄 때)
 *   SEEDS=20 node tools/form-gen.js "G.setForm(0.85, 0.3, 0)"   # 필인 몫 · 경계 옮기기를 예전 값으로 — 첫 인자는 먼저 돌릴 JS (G = TT.guide의 시험용 다이얼)
 * 찍는 것: 여덟 마디 구간 안의 자리마다 빽빽함 · 높이 / 구간마다 / 판을 다섯 토막으로 / 마디 줄의 갈래(코러스가 바뀌는 줄 · 구간이 바뀌는 줄 · 구간 안 네 마디 줄 · 그 밖)마다 숨 · 달려 들어가기 · 새 문장.
 * 실제 쪽 숫자는 괄호 안 (python3 -I tools/form-study.py · edge). 빽빽함 = 마디의 음 수 ÷ 그 판의 마디 평균, 높이 = 마디 평균 음 − 판 평균 (반음). */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata'].forEach((f) => require(R + f + '.js'));
require(process.env.GUIDE || R + 'guide.js'); ['ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (process.argv[2]) eval(process.argv[2]);
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const modN = (n, m) => ((n % m) + m) % m;
const barsOf = (text) => { let slot = 0; return text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/), beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats, slot: slot++ })) }; }); };
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells), keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const A8 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', B8 = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
const SONGS = [
  ['AABA 32마디 스윙 ♩135', A8 + A8 + B8 + A8, { pc: 0, mode: 'major' }, 135, 'swing', 8],
  ['12마디 블루스 스윙 ♩120', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', { pc: 5, mode: 'major' }, 120, 'swing', 12],
];
const SEEDS = +(process.env.SEEDS || 12), useForm = process.env.FORM !== '0';
const mean = (xs) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : NaN), pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
for (const [name, text, key, bpm, feel, secLen] of SONGS) {
  const bars = withFn(barsOf(text), key), nb = bars.length, cyc = nb === 12 ? 4 : 2, total = nb * cyc;
  const form = useForm && G.panForm ? G.panForm(bars, cyc) : null;
  const pos = Array.from({ length: 8 }, () => ({ d: [], p: [] })), secs = {}, fifth = Array.from({ length: 5 }, () => ({ d: [], p: [] })), peak = [0, 0, 0, 0, 0];
  const GR = ['코러스가 바뀌는 줄', '구간이 바뀌는 줄', '구간 안 네 마디 줄', '그 밖의 마디 줄'], L = {}; GR.forEach((g) => { L[g] = { n: 0, r1: 0, r2: 0, nogap: 0, pick: 0, on1: 0, newph: 0, dense: 0, run: 0, dB: [], dA: [], jump: [] }; });
  for (let seed = 1; seed <= SEEDS; seed++) {
    const F = G.panFlow(total, bpm, rngOf(seed * 31), null, Math.max(1, Math.round(total / 32)), form);
    let state = null; const notes = [], perBar = [];
    for (let c = 0; c < cyc; c++) {
      const cut = (k) => (F[k] ? F[k].slice(c * nb, c * nb + nb).concat([F[k][(c * nb + nb) % F[k].length]]) : undefined);
      const flow = { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last }; if (F.sk) { flow.sk = cut('sk'); flow.sl = cut('sl'); flow.cho = cut('cho'); }
      const r = G.planCycle(bars, { rng: rngOf(seed * 1000 + c), state, nextFirst: bars[0].cells[0].chord, bpm, key, feel, two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true, pan: { bars: total, at: c * nb, n: Math.max(1, Math.round(total / 32)) }, flow });
      state = r.state;
      r.bars.forEach((ns, b) => { perBar.push(ns); ns.forEach((q) => notes.push({ t: (c * nb + b) * 4 + q.at, e: (c * nb + b) * 4 + q.at + q.dur, m: q.midi, ps: !!q.ps, pe: !!q.pe })); });
    }
    notes.sort((a, b) => a.t - b.t);
    const md = mean(perBar.map((x) => x.length)) || 1, mp = mean(notes.map((n) => n.m));
    const D = perBar.map((x) => x.length / md), P = perBar.map((x) => (x.length ? mean(x.map((q) => q.midi)) - mp : null));
    D.forEach((d, i) => {
      const b = i % nb, k = b % secLen, lab = secLen === 8 ? ['A1', 'A2', 'B1', 'A3'][Math.floor(b / 8)] : ['1 ~ 4마디', '5 ~ 8마디', '9 ~ 12마디'][Math.floor(b / 4)];
      if (secLen === 8) { pos[k].d.push(d); if (P[i] != null) pos[k].p.push(P[i]); }
      (secs[lab] = secs[lab] || { d: [], p: [] }).d.push(d); if (P[i] != null) secs[lab].p.push(P[i]);
      const f5 = Math.min(4, Math.floor((i * 5) / total)); fifth[f5].d.push(d); if (P[i] != null) fifth[f5].p.push(P[i]);
    });
    let best = -1, bi = 0; for (let i = 0; i + 4 <= total; i++) { const v = D[i] + D[i + 1] + D[i + 2] + D[i + 3]; if (v > best + 1e-9) { best = v; bi = i; } } peak[Math.min(4, Math.floor(((bi + 2) * 5) / total))]++;
    for (let i = 1; i < total; i++) {
      const b = i % nb, g = b === 0 ? GR[0] : b % secLen === 0 ? GR[1] : b % 4 === 0 ? GR[2] : GR[3], T = i * 4, x = L[g];
      const before = notes.filter((n) => n.t < T - 1e-6), after = notes.filter((n) => n.t >= T - 1e-6); if (!before.length || !after.length) continue;
      const lb = before[before.length - 1], fa = after[0], gap = T - lb.e, late = fa.t - T;
      x.n++; if (gap >= 1) x.r1++; if (gap >= 2) x.r2++; if (gap <= 0.05) x.nogap++; if (late < 0.3) x.on1++;
      const cont = !fa.ps && fa.t - lb.e < 1.5; // 문장이 줄을 넘어 이어짐
      let st = before.length - 1; while (st > 0 && !before[st].ps) st--; if (cont && T - before[st].t <= 1.5) x.pick++;
      if (fa.ps && late < 1) x.newph++;
      if (D[i - 1] >= 1.5) x.dense++; const la = perBar[i - 1].filter((q) => q.at >= 2).length; if (la >= 4 && gap < 0.5) x.run++;
      x.dB.push(D[i - 1]); x.dA.push(D[i]); if (P[i] != null && P[i - 1] != null) x.jump.push(P[i] - P[i - 1]);
    }
  }
  console.log(`\n■ ${name} · 씨앗 ${SEEDS} · 판 ${total}마디 (${cyc}코러스)${form ? ' · 판이 형식을 읽음' : ''}`);
  if (secLen === 8) { const realD = [0.92, 1.03, 1.02, 1.05, 1.04, 1.14, 1.03, 0.92], realP = [0.9, 0.9, 0.4, 0.2, 0.1, -0.1, -0.9, -0.3]; console.log('  여덟 마디 구간 안의 자리: ' + pos.map((x, k) => `${k + 1}째 ${mean(x.d).toFixed(2)}(${realD[k]}) ${mean(x.p) >= 0 ? '+' : ''}${mean(x.p).toFixed(1)}(${realP[k] >= 0 ? '+' : ''}${realP[k]})`).join(' · ')); }
  const realS = secLen === 8 ? { A1: '0.93 +0.5', A2: '1.04 -0.2', B1: '1.09 +0.4', A3: '1.00 +0.2' } : { '1 ~ 4마디': '0.97 +1.0', '5 ~ 8마디': '1.04 -0.1', '9 ~ 12마디': '1.05 -0.3' };
  console.log('  구간마다: ' + Object.keys(secs).sort().map((k) => `${k} ${mean(secs[k].d).toFixed(2)} ${mean(secs[k].p) >= 0 ? '+' : ''}${mean(secs[k].p).toFixed(1)} (${realS[k]})`).join(' · '));
  console.log('  판을 다섯 토막으로: ' + fifth.map((x) => `${mean(x.d).toFixed(2)} ${mean(x.p) >= 0 ? '+' : ''}${mean(x.p).toFixed(1)}`).join(' · ') + '  (실제 0.92 -0.8 · 1.04 -0.1 · 1.05 +0.6 · 1.05 +1.0 · 0.95 -0.0)');
  console.log('  가장 빽빽한 네 마디의 자리: ' + peak.map((v) => pct(v, SEEDS) + '%').join(' · ') + '  (실제 12 · 24 · 23 · 22 · 19)');
  const REAL = { r1: [15, 17, 14, 12], r2: [13, 10, 8, 6], nogap: [67, 65, 67, 69], pick: [20, 16, 12, 10], on1: [49, 49, 47, 45], newph: [11, 13, 11, 9], dense: [13, 16, 21, 18], run: [35, 41, 41, 41], dB: [0.85, 0.95, 1.03, 1.03], dA: [0.88, 0.94, 1.03, 1.03], jump: [0.56, 0.76, -0.17, -0.27] };
  const row = (label, k, num) => console.log('  ' + label.padEnd(30) + GR.map((g, gi) => (L[g].n ? (num ? mean(L[g][k]).toFixed(2) : pct(L[g][k], L[g].n) + '%') : '–') + ` (${REAL[k][gi]})`).map((s) => s.padStart(14)).join(' |'));
  console.log('  마디 줄의 갈래마다 (줄 수 ' + GR.map((g) => L[g].n).join(' · ') + ')  — ' + GR.join(' | ') + ' · 괄호 = 실제');
  row('앞이 한 박 넘게 빔', 'r1'); row('앞이 두 박 넘게 빔', 'r2'); row('줄 앞에 틈이 없음', 'nogap'); row('줄 바로 앞에서 시작해 넘어감', 'pick'); row('줄 위에서 침 (첫 박)', 'on1'); row('줄 뒤 한 박 안에서 새 문장', 'newph');
  row('앞 마디가 1.5배 넘게 빽빽', 'dense'); row('뒤 두 박에 음 넷 넘게 달려 듦', 'run'); row('앞 마디 빽빽함', 'dB', true); row('뒤 마디 빽빽함', 'dA', true); row('높이가 달라짐 (뒤 − 앞)', 'jump', true);
}
