/* 문장 계기판 — 잼 파트너가 지은 줄을 실제 솔로와 같은 잣대로 (12-22 ~ 12-23, docs/guide.md '문장 설계도' · '마디를 고르면서 바로 음까지 짓기')
 *   node tools/phrase-dash.js                       # [코드톤]만 (느린 뼈대)
 *   node tools/phrase-dash.js "G.setCalm(false)"    # 뼈대 전체 (닻 · 채운 길 · 꾸밈 줄 · 필인)
 *   OPTS='{"pass":true,"orn":true}' node tools/phrase-dash.js      # [연주]까지 (들리는 그대로)
 *   BINS=1 SEEDS=12 OPTS='{"pass":true,"orn":true}' node tools/phrase-dash.js "G.setTplLate(false)"   # 시작 높이 묶음마다 · 씨앗 열둘 · 다이얼을 바꿔서
 *   BPM=80 OPTS='{"pass":true,"orn":true,"dt":true}' node tools/phrase-dash.js   # 모든 곡을 ♩80으로 · 더블타임을 켜서 (12-24: 느린 곡의 문장 숫자 — dt를 빼면 끈 것)
 * 첫 인자는 먼저 돌릴 JS (G = TT.guide의 시험용 다이얼). GUIDE= · MOTIF= 로 다른 guide.js · motifdata.js 사본과 견줄 수 있다.
 * 찍는 것: 문장 수 · 마디당 음 · 소리 나는 몫 · 문장 모양(꼭대기 자리 · 끝 아래 3분의 1 · 내려감 · 높게→낮게) · 멜로디(같은 음 · 앞앞 음으로) · 시작 높이 · 손 자리 · 동기 몫.
 * BINS=1이면 시작 높이(E4에서 7반음 넘게 아래 · 3 ~ 7 아래 · 가운데 · 3 ~ 7 위 · 7 넘게 위)마다 모양과 시간 곡선(문장을 여섯으로 나눈 자리에서 울리는 음, 첫 음 기준).
 * 실제 쪽 숫자는 괄호 안 (Weimar 전문가 문장, tools/phrase-shape.py · tools/phrase-plan.py · tools/phrase-traj.py). 문장은 숨 표시(ps · pe)로 끊는다. */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + path.sep;
const G_PATH = process.env.GUIDE || R + 'guide.js', M_PATH = process.env.MOTIF || R + 'motifdata.js';
['theory', 'fretboard', 'lines', 'jamdata'].forEach((f) => require(R + f + '.js'));
require(G_PATH); ['ctdata', 'popdata'].forEach((f) => require(R + f + '.js')); require(M_PATH); require(R + 'phrasedata.js');
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (process.argv[2]) eval(process.argv[2]);
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const A8 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', B8 = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
const SONGS = [[A8 + A8 + B8 + A8, 135], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 135], ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 105]];
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '–');
const P = []; let notes = 0, barsN = 0, snd = 0, tot = 0, same = 0, aba = 0, steps = 0, leapBack = 0, leaps = 0, oct = 0;
let mImm = 0, mFar = 0, ideasN = 0, mNotes = 0; const mLens = [];
const MS = { ideas: 0, open: 0, imm: 0, far: 0, immOpen: 0 };
const T0 = Date.now();
for (const [text, bpm0] of SONGS) {
  const bpm = Number(process.env.BPM) || bpm0; // BPM=: 모든 곡을 이 빠르기로 (느린 곡 · 더블타임을 볼 때)
  const bars = withFn(barsOf(text), { pc: 0, mode: 'major' }), nb = bars.length, panC = Math.max(1, Math.round(32 / nb)), spb = 60 / bpm;
  for (let seed = 1; seed <= (Number(process.env.SEEDS) || 4); seed++) {
    let st = null; const f = [];
    for (let cyc = 0; cyc < Math.ceil(800 / nb); cyc++) {
      const r = G.planCycle(bars, Object.assign({ rng: rngOf(seed * 1000 + cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key: { pc: 0, mode: 'major' }, pan: { bars: panC * nb, at: (cyc % panC) * nb } }, JSON.parse(process.env.OPTS || '{}')));
      st = r.state; barsN += nb;
      r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: (cyc * nb + b) * 4 + q.at, spb }, q))));
      if (r.mstat) { MS.ideas += r.mstat.ideas; MS.open += r.mstat.open; MS.imm += r.mstat.imm; MS.far += r.mstat.far; MS.immOpen += r.mstat.immOpen; }
    }
    f.sort((a, b) => a.s - b.s); notes += f.length;
    f.forEach((q, i) => { const p = f[i - 1], pp = f[i - 2]; if (!p || q.s - p.s > 1 + 1e-9) return; steps++; const d = q.midi - p.midi; if (d === 0) same++; if (Math.abs(d) > 12) oct++; if (pp && p.s - pp.s <= 1 + 1e-9) { if (q.midi === pp.midi && d !== 0) aba++; const d0 = p.midi - pp.midi; if (Math.abs(d0) > 7) { leaps++; if (d * d0 < 0) leapBack++; } } });
    let cur = null;
    f.forEach((q, i) => { const pv = f[i - 1]; if (!cur || q.ps || (pv && pv.pe)) { cur = { ns: [], spb }; P.push(cur); } cur.ns.push(q); });
    // 동기: 같은 변주 묶음
    let i = 0; while (i < f.length) { if (!f[i].motif) { i++; continue; } let j = i; while (j + 1 < f.length && f[j + 1].motif && f[j + 1].motifVar === f[i].motifVar) j++; if (f[i].motifTyp === 'far') mFar++; else mImm++; mLens.push(j - i + 1); mNotes += j - i + 1; i = j + 1; }
    tot += f[f.length - 1].s + f[f.length - 1].dur - f[0].s;
  }
}
P.forEach((p) => { const a = p.ns[0], z = p.ns[p.ns.length - 1]; p.len = z.s + z.dur - a.s; snd += p.len; });
const P4 = P.filter((p) => p.ns.length >= 4);
const hi = [], last = [], desc = [], first = []; let hd = 0, nn = 0;
P4.forEach((p) => { const xs = p.ns.map((n) => n.midi), mx = Math.max(...xs), mn = Math.min(...xs); hi.push(xs.indexOf(mx) / (xs.length - 1)); if (mx > mn) { const l = (xs[xs.length - 1] - mn) / (mx - mn), f0 = (xs[0] - mn) / (mx - mn); last.push(l); first.push(f0); desc.push(xs[xs.length - 1] < xs[0]); nn++; if (f0 >= 2 / 3 && l <= 1 / 3) hd++; } });
// 손 자리: 앞 문장 끝 음 → 다음 문장 첫 음
let hs = 0, h2 = 0, h5 = 0, hN = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1].ns, b = P[i].ns; if (a.length < 2 || b.length < 2 || b[0].s - a[a.length - 1].s > 16) continue; const d = Math.abs(b[0].midi - a[a.length - 1].midi); hN++; if (d === 0) hs++; if (d <= 2) h2++; if (d <= 5) h5++; }
const lens = P.map((p) => p.len * p.spb), cnt = (k) => P.filter((p) => p.ns.length === k).length;
console.log(`문장 ${P.length} · 마디당 음 ${(notes / barsN).toFixed(2)} · 소리 나는 몫 ${pct(snd, tot)}% · 문장 길이 가운데 ${med(lens).toFixed(1)}초 · 8초 넘게 ${pct(lens.filter((x) => x > 8).length, lens.length)}% · 1 · 2 · 3음 문장 ${pct(cnt(1), P.length)} · ${pct(cnt(2), P.length)} · ${pct(cnt(3), P.length)}%`);
console.log(`문장 모양: 꼭대기 자리 ${med(hi).toFixed(2)} · 끝 아래 3분의 1 ${pct(last.filter((x) => x <= 1 / 3).length, last.length)}% · 내려감 ${pct(desc.filter(Boolean).length, desc.length)}% · 높게→낮게 ${pct(hd, nn)}%   (실제 0.29 · 48 · 54 · 26)`);
console.log(`멜로디: 같은 음 ${pct(same, steps)}% · 앞앞 음으로 ${pct(aba, steps)}% · 7반음 넘게 뛴 뒤 반대로 ${pct(leapBack, leaps)}% · 옥타브 넘는 뜀 ${pct(oct, steps)}%   (실제 4 · 12)`);
{ const hs = P4.map((p) => p.ns[0].midi - 64).sort((a, b) => a - b), q = (k) => hs[Math.floor(k * (hs.length - 1))]; const grp = (lo, hi) => { const X = P4.filter((p) => p.ns[0].midi - 64 >= lo && p.ns[0].midi - 64 < hi); return `${pct(X.filter((p) => p.ns[p.ns.length - 1].midi < p.ns[0].midi).length, X.length)}`; };
  console.log(`시작 높이(E4에서): 사분위 ${q(0.25)} · ${q(0.5)} · ${q(0.75)} (실제 −5 · 0 · 5) · 첫 음보다 낮게 끝나는 몫: 7 넘게 위 ${grp(7, 99)}% · 3 ~ 7 위 ${grp(3, 7)}% · 가운데 ${grp(-3, 3)}% · 3 ~ 7 아래 ${grp(-7, -3)}% · 7 넘게 아래 ${grp(-99, -7)}%   (실제 90 · 78 · 54 · 26 · 11)`); }
{ const rows = []; P4.forEach((p) => { const xs = p.ns.map((n) => n.midi), mx = Math.max(...xs), mn = Math.min(...xs); if (mx === mn) return; rows.push([xs[0] - 64, xs.indexOf(mx) / (xs.length - 1), (xs[0] - mn) / (mx - mn), (xs[xs.length - 1] - mn) / (mx - mn), mx - mn, xs.length]); });
  const line = (X, name) => console.log(`  ${name} ${X.length} 꼭대기 ${med(X.map((x) => x[1])).toFixed(2)} · 첫 음 위 3분의 1 ${pct(X.filter((x) => x[2] >= 2 / 3).length, X.length)}% · 끝 아래 3분의 1 ${pct(X.filter((x) => x[3] <= 1 / 3).length, X.length)}% · 높게→낮게 ${pct(X.filter((x) => x[2] >= 2 / 3 && x[3] <= 1 / 3).length, X.length)}% · 음폭 가운데 ${med(X.map((x) => x[4]))} · 음 수 ${med(X.map((x) => x[5]))}`);
  if (process.env.BINS) { line(rows, '전부'); for (const [lo, hi] of [[-99, -7], [-7, -3], [-3, 3], [3, 7], [7, 99]]) line(rows.filter((x) => x[0] >= lo && x[0] < hi), lo + ' ~ ' + hi); } }
if (process.env.BINS) { // 시간 곡선: 문장을 시간으로 여섯으로 나눈 자리에서 울리는 음의 높이 (첫 음 기준, 평균). 실제: 7반음 넘게 아래 +5.6 +7.9 +9.0 +9.5 +9.1 +8.4 · 3 ~ 7 아래 +3.6 +4.6 +4.7 +4.3 +3.9 +3.2 · 가운데 +1.4 +1.2 +0.8 +0.1 −0.8 −1.4 · 3 ~ 7 위 −0.7 −2.3 −3.4 −4.2 −4.9 −5.9 · 7 넘게 위 −2.7 −5.3 −6.9 −8.1 −9.1 −10.3
  console.log('시간 곡선 (첫 음 기준 평균) · 첫 음 위로 5반음 넘게 가는 문장   (실제 92 · 82 · 52 · 18 · 7%)');
  for (const [lo, hi] of [[-99, -7], [-7, -3], [-3, 3], [3, 7], [7, 99]]) {
    const X = P4.filter((p) => p.ns[0].midi - 64 >= lo && p.ns[0].midi - 64 < hi); if (!X.length) continue;
    const acc = [0, 0, 0, 0, 0, 0, 0]; let up5 = 0;
    X.forEach((p) => { const ns = p.ns, t0 = ns[0].s, z = ns[ns.length - 1], t1 = z.s + z.dur; for (let k = 0; k < 7; k++) { const t = t0 + (t1 - t0) * k / 6; let cur = ns[0]; for (const n of ns) { if (n.s <= t + 1e-6) cur = n; else break; } acc[k] += (k === 6 ? z.midi : cur.midi) - ns[0].midi; } if (Math.max(...ns.map((n) => n.midi)) - ns[0].midi > 5) up5++; });
    console.log(`  ${lo} ~ ${hi}  ${X.length}  ${acc.slice(1).map((x) => { const v = x / X.length; return (v >= 0 ? '+' : '') + v.toFixed(1); }).join(' ')}  · ${pct(up5, X.length)}%`);
  }
}
console.log(`손 자리: 같은 음으로 받기 ${pct(hs, hN)}% · 2반음 안 ${pct(h2, hN)}% · 5반음 안 ${pct(h5, hN)}%   (실제 14 · 39 · 63)`);
if (MS.ideas) console.log(`동기 몫 (아이디어 ${MS.ideas}): 바로 앞 ${pct(MS.imm, MS.ideas)}% · 더 앞 ${pct(MS.far, MS.ideas)}% · 문장을 여는 아이디어 ${pct(MS.open, MS.ideas)}% — 여는 것 가운데 변주 ${pct(MS.immOpen, MS.open)}% · 문장 안 것 가운데 ${pct(MS.imm - MS.immOpen, MS.ideas - MS.open)}%   (실제 18.5 · 1.8 · 여는 것 14 · 안 29)`);
console.log(`동기: 변주 ${mImm + mFar} (바로 앞 ${mImm} · 더 앞 ${mFar}) · 변주 음 가운데 ${med(mLens)} · 음 셋 아래 ${pct(mLens.filter((x) => x < 3).length, mLens.length)}% · 변주에 든 음 ${pct(mNotes, notes)}%   · ${((Date.now() - T0) / 1000).toFixed(0)}초`);
