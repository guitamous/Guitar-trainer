/* 문장 짜임 2판 — 잼 파트너 쪽 (12-22 점심, docs/guide.md '문장 짜임 공부 2판'): 실제 솔로와 같은 잣대(쉼 1박에서 끊은 문장)로
 *  쉼 · 문장 안 높낮이 · 짧은 말과 긴 말 · 형식 구간 쉼 · 한 음 문장, 그리고 '같은 구간에서 원래 연주자의 높이 ↔ 우리 높이' (모양이 어디서 지워지나).
 *  node tools/phrase-gen.js   (실제 쪽은 python -I tools/phrase-shape.py more)
 *  사용자 (12-22): "우리 알고리즘으로 설계할때는, 멀리서도 보고, 하나하나씩도 뜯어봐...! 느려도 다 이해하면서 천천히가자 우리는 기초부터 탄탄하게 잡아야해" */
const path = require('path');
const R = path.join(__dirname, '..', 'js') + '/';
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (G.setCalm) G.setCalm(false); // 이 도구는 뼈대 전체(닻 · 채운 길 · 꾸밈 줄 · 필인)를 잰다 — 12-23 밤부터 [코드톤]만 켜면 느린 타겟음만 나오므로 (docs/guide.md '단계')
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const A8 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', B8 = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
const SONGS = [{ name: '32마디 AABA ♩135', text: A8 + A8 + B8 + A8, bpm: 135, sec: [8, 16, 24] }, { name: '블루스 ♩135', text: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', bpm: 135, sec: [] }, { name: '251 루프 ♩105', text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |', bpm: 105, sec: [] }];
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
let rnd = 7; const rr = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
const all = { P: [] };
for (const S of SONGS) {
  const bars = withFn(barsOf(S.text), { pc: 0, mode: 'major' }), nb = bars.length, spb = 60 / S.bpm;
  for (let seed = 1; seed <= 4; seed++) {
    let st = null; const f = [];
    const cycles = Math.ceil(960 / nb);
    for (let cyc = 0; cyc < cycles; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(seed * 1000 + cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm: S.bpm, two: true, key: { pc: 0, mode: 'major' }, pan: cyc % Math.max(1, Math.round(32 / nb)) === 0 ? { bars: Math.max(1, Math.round(32 / nb)) * nb, at: 0 } : null });
      st = r.state;
      r.bars.forEach((ns, b) => ns.forEach((q) => f.push({ s: (cyc * nb + b) * 4 + q.at, d: q.dur, m: q.midi, bar: cyc * nb + b })));
    }
    f.sort((a, b) => a.s - b.s);
    const ph = []; let cur = null;
    f.forEach((q, i) => { const p = f[i - 1]; if (!p || q.s - (p.s + p.d) >= 1 - 1e-6) { cur = { ns: [], song: S.name, spb, nb, sec: S.sec }; ph.push(cur); } cur.ns.push(q); });
    ph.forEach((p) => { const a = p.ns[0], z = p.ns[p.ns.length - 1]; p.start = a.s; p.end = z.s + z.d; p.len = (p.end - p.start) * spb; });
    ph.forEach((p, i) => { const z = p.ns[p.ns.length - 1]; const nx = ph[i + 1]; p.rest = nx ? (nx.start - p.end) * spb : null; p.restB = nx ? nx.start - p.end : null; p.i = i; p.run = ph; p.formcross = !!nx && S.sec.length > 0 && [0, ...S.sec].some((sb) => { for (let k = Math.floor(z.bar / nb); k <= Math.floor(nx.ns[0].bar / nb); k++) { const B = k * nb + sb; if (B > z.bar && B <= nx.ns[0].bar) return true; } return false; }); });
    all.P.push(...ph);
  }
}
const P = all.P;
const R2 = P.filter((p) => p.rest != null && p.restB <= 16); 
console.log('문장', P.length);
console.log(`■ 쉼: 박 가운데 ${med(R2.map((p) => p.restB)).toFixed(2)} · 초 ${med(R2.map((p) => p.rest)).toFixed(2)}`);
const runs = [...new Set(P.map((p) => p.run))];
const cls = (x) => (x < 2 ? 'S' : x >= 4 ? 'L' : 'M');
const restBy = { S: [], M: [], L: [] }; R2.forEach((p) => restBy[cls(p.len)].push(p.rest));
console.log('  앞 문장 길이 따라 쉼 가운데(초): ' + 'SML'.split('').map((k) => `${k} ${med(restBy[k]).toFixed(2)}`).join(' · '));
const fc = R2.filter((p) => p.song.startsWith('32') && p.formcross), nf = R2.filter((p) => p.song.startsWith('32') && !p.formcross);
console.log(`  32마디 곡: 형식 구간이 바뀌는 쉼 ${fc.length}개 가운데 ${med(fc.map((p) => p.restB)).toFixed(2)}박 · 안 바뀌는 쉼 ${med(nf.map((p) => p.restB)).toFixed(2)}박`);
let snd = 0, tot = 0; runs.forEach((run) => { tot += run[run.length - 1].end - run[0].start; run.forEach((p) => { snd += p.end - p.start; }); });
console.log(`  문장이 차지하는 몫 ${(100 * snd / tot).toFixed(0)}% (실제 82%)`);
// 높낮이
const shape = (ps) => { const hi = [], lo = [], first = [], last = [], slope = []; ps.forEach((p) => { const xs = p.ns.map((n) => n.m); const mx = Math.max(...xs), mn = Math.min(...xs); hi.push(xs.indexOf(mx) / (xs.length - 1)); lo.push(xs.indexOf(mn) / (xs.length - 1)); if (mx > mn) { first.push((xs[0] - mn) / (mx - mn)); last.push((xs[xs.length - 1] - mn) / (mx - mn)); slope.push(xs[xs.length - 1] - xs[0]); } }); return { hi, lo, first, last, slope }; };
const shuf = (ps) => ps.map((p) => { const ns = p.ns.slice(); for (let i = ns.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [ns[i], ns[j]] = [ns[j], ns[i]]; } return Object.assign({}, p, { ns }); });
const pct = (xs, f) => (100 * xs.filter(f).length / xs.length).toFixed(0);
console.log('■ 문장 안 높낮이 (괄호 = 음 차례를 섞은 것)');
for (const [name, ps] of [['전부', P.filter((p) => p.ns.length >= 4)], ['짧음 <2초', P.filter((p) => p.ns.length >= 4 && p.len < 2)], ['가운데 2~4초', P.filter((p) => p.ns.length >= 4 && p.len >= 2 && p.len < 4)], ['긺 4초+', P.filter((p) => p.ns.length >= 4 && p.len >= 4)]]) {
  if (!ps.length) { console.log('  ' + name + ' 없음'); continue; }
  const a = shape(ps), b = shape(shuf(ps));
  console.log(`  ${name} n=${ps.length} 가장 높은 음 자리 ${med(a.hi).toFixed(2)} (${med(b.hi).toFixed(2)}) · 가장 낮은 음 ${med(a.lo).toFixed(2)} (${med(b.lo).toFixed(2)}) · 첫 음 위 3분의 1 ${pct(a.first, (x) => x >= 2 / 3)}% (${pct(b.first, (x) => x >= 2 / 3)}) · 끝 음 아래 3분의 1 ${pct(a.last, (x) => x <= 1 / 3)}% (${pct(b.last, (x) => x <= 1 / 3)}) · 내려감 ${pct(a.slope, (x) => x < 0)}% (${pct(b.slope, (x) => x < 0)}) · 끝−첫 가운데 ${med(a.slope)}`);
}
const a0 = shape(P.filter((p) => p.ns.length >= 4)), b0 = shape(shuf(P.filter((p) => p.ns.length >= 4)));
const hd = (s) => (100 * s.first.filter((x, i) => x >= 2 / 3 && s.last[i] <= 1 / 3).length / s.first.length).toFixed(0);
const lu = (s) => (100 * s.first.filter((x, i) => x <= 1 / 3 && s.last[i] >= 2 / 3).length / s.first.length).toFixed(0);
console.log(`  높게 시작해 낮게 끝남 ${hd(a0)}% (${hd(b0)}) · 낮게 시작해 높게 끝남 ${lu(a0)}% (${lu(b0)})`);
// 짧은 말과 긴 말
console.log('■ 짧은 말과 긴 말');
const L = P.map((p) => p.len), E = [0, 1, 2, 3, 5, 8, 999];
console.log('  문장 길이(초) 나눔: ' + E.slice(0, -1).map((e, k) => `${e}~${E[k + 1] < 999 ? E[k + 1] : ''}초 ${(100 * L.filter((x) => x >= e && x < E[k + 1]).length / L.length).toFixed(0)}%`).join(' · '));
const tr = {}, bs = {};
runs.forEach((run) => run.forEach((p, i) => { const n = run[i + 1]; if (!n) return; const k = cls(p.len) + cls(n.len); tr[k] = (tr[k] || 0) + 1; for (let t = 0; t < 5; t++) { const o = run[Math.floor(rr() * run.length)]; const k2 = cls(p.len) + cls(o.len); bs[k2] = (bs[k2] || 0) + 1; } }));
'SML'.split('').forEach((a) => { const t1 = 'SML'.split('').reduce((s, b) => s + (tr[a + b] || 0), 0), t2 = 'SML'.split('').reduce((s, b) => s + (bs[a + b] || 0), 0); console.log(`  앞 ${a} → ` + 'SML'.split('').map((b) => `${b} ${(100 * (tr[a + b] || 0) / t1).toFixed(0)}% (${(100 * (bs[a + b] || 0) / t2).toFixed(0)})`).join(' · ')); });
// 한 음 문장을 빼고 다시 (실제 전문가 문장은 음 둘부터라서)
const P2 = P.filter((p) => p.ns.length >= 2);
const nOne = P.length - P2.length;
const L2 = P2.map((p) => p.len);
console.log(`■ 한 음짜리 문장 ${nOne}개 (${(100 * nOne / P.length).toFixed(0)}%) — 빼고 나눔: ` + E.slice(0, -1).map((e, k) => `${e}~${E[k + 1] < 999 ? E[k + 1] : ''}초 ${(100 * L2.filter((x) => x >= e && x < E[k + 1]).length / L2.length).toFixed(0)}%`).join(' · '));
const cnt = {}; P.forEach((p) => { const k = Math.min(6, p.ns.length); cnt[k] = (cnt[k] || 0) + 1; });
console.log('  문장의 음 수: ' + Object.entries(cnt).map(([k, v]) => `${k}${k === '6' ? '+' : ''}음 ${(100 * v / P.length).toFixed(0)}%`).join(' · '));

// ■ 같은 구간에서 원래 연주자의 높이 ↔ 우리 높이 (한 연주자에서 온 문장 · 동기 굴리기 끔)
console.log('■ 모양이 어디서 지워지나');
{
const B64x = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+_', b64 = (c) => B64x.indexOf(c);
const Bk = G.ctBook();
G.setMotifK(0, 0);
const SONGS2 = [['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 135], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 135], ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 105]];
const med2 = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
const stats = (phs) => { const hi = [], last = [], desc = []; let hd = 0, n = 0; phs.forEach((xs) => { if (xs.length < 4) return; const mx = Math.max(...xs), mn = Math.min(...xs); hi.push(xs.indexOf(mx) / (xs.length - 1)); if (mx > mn) { const l = (xs[xs.length - 1] - mn) / (mx - mn), f0 = (xs[0] - mn) / (mx - mn); last.push(l); desc.push(xs[xs.length - 1] < xs[0]); n++; if (f0 >= 2 / 3 && l <= 1 / 3) hd++; } }); return `꼭대기 ${med2(hi).toFixed(2)} · 끝 아래 ${(100 * last.filter((x) => x <= 1 / 3).length / last.length).toFixed(0)}% · 내려감 ${(100 * desc.filter(Boolean).length / desc.length).toFixed(0)}% · 높게→낮게 ${(100 * hd / n).toFixed(0)}% (n=${hi.length})`; };
const origPh = [], ourPh = [], corr = [];
for (const [text, bpm] of SONGS2) {
  const bars = withFn(barsOf(text), { pc: 0, mode: 'major' }), nb = bars.length;
  for (let seed = 1; seed <= 4; seed++) {
    let st = null;
    const f = [], src = [];
    for (let cyc = 0; cyc < Math.ceil(480 / nb); cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(seed * 1000 + cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm, two: true, key: { pc: 0, mode: 'major' } });
      st = r.state;
      r.bars.forEach((ns, b) => { const B0 = cyc * nb + b; src[B0] = r.plan[b]; ns.forEach((q) => f.push({ s: B0 * 4 + q.at, d: q.dur, m: q.midi, B: B0 })); });
    }
    f.sort((a, b) => a.s - b.s);
    const ph = []; let cur = null;
    f.forEach((q, i) => { const p = f[i - 1]; if (!p || q.s - (p.s + p.d) >= 1 - 1e-6) { cur = []; ph.push(cur); } cur.push(q); });
    ph.forEach((p) => {
      if (p.length < 4) return;
      const B0 = p[0].B, B1 = p[p.length - 1].B;
      // 한 연주자의 이어진 마디에서 왔나
      let ok = true; for (let B = B0; B <= B1; B++) { const a = src[B], z = src[B0]; if (!a || !z || a.s !== z.s || a.b !== z.b + (B - B0)) { ok = false; break; } }
      if (!ok) return;
      const orig = []; let rel = 0;
      for (let B = B0; B <= B1; B++) { const inf = Bk.info[src[B].s][src[B].b]; if (!inf || !inf.notes) continue; for (let i = 0; i + 3 < inf.notes.length; i += 4) { rel += b64(inf.notes[i + 3]) - 24; const t = B * 4 + b64(inf.notes[i]) / 12; if (t >= p[0].s - 1e-6 && t <= p[p.length - 1].s + 1e-6) orig.push(rel); } }
      if (orig.length < 4) return;
      origPh.push(orig); ourPh.push(p.map((q) => q.m));
    });
  }
}
console.log('우리가 끊은 문장 구간에서 · 원래 연주자의 높이: ' + stats(origPh));
console.log('                     · 우리 높이        : ' + stats(ourPh));
console.log('실제 (같은 잣대, 전부)                 : 꼭대기 0.29 · 끝 아래 48% · 내려감 54% · 높게→낮게 26%');

}
