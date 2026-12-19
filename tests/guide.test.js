/* guide.js 단위 테스트 — node tests/guide.test.js (잼 파트너, 전 가이드톤 친구) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'lines', 'jamdata', 'guide'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;

let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => {
  const cs = bar.split(/\s+/); const beats = 4 / cs.length;
  return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) };
});
// 코드 칸이 시작하는 자리 (8분 칸) · 음이 속한 코드: 앞당긴 음은 바로 다음 칸에서 시작하는 코드 (12-19: 마디 안에서 바뀔 때도 앞당긴다)
const startsOf = (bars) => { const s = []; bars.forEach((bar, b) => bar.cells.forEach((c) => s.push({ abs: b * 8 + Math.round(c.start * 2), chord: c.chord }))); return s; };
const chordOfNote = (bars, q, b) => {
  const abs = b * 8 + q.at * 2, s = startsOf(bars);
  if (q.ant) { const nx = s.find((x) => x.abs === abs + 1); return nx ? nx.chord : bars[0].cells[0].chord; }
  let c = s[0]; s.forEach((x) => { if (x.abs <= abs) c = x; }); return c.chord;
};

console.log('잼 파트너 (guide.js)');
test('리듬 표: 한 마디에 음 1 ~ 3개 (가운데 마디는 빈 마디도)', () => {
  const S = G.sparse();
  ok(S.first.length > 20 && S.mid.length > 20 && S.last.length > 20, '표가 있다');
  [...S.first, ...S.last].forEach(([r]) => { const n = [...r].filter((c) => c === 'x').length; ok(n >= 1 && n <= 3, r); });
  ok(S.mid.some(([r]) => !r.includes('x')), '숨(빈 마디)');
});
test('가이드톤만 친다: 그 자리 코드의 3 · 7도 (앞당긴 음은 다음 마디 첫 코드의) · 음역 G3 ~ D5 · 한 마디 3음 이하', () => {
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C6 | Am7 | Dm7 G7sus4 | C |']) {
    const bars = barsOf(text);
    let state = null;
    for (let cyc = 0; cyc < 6; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 31 + text.length), state, nextFirst: bars[0].cells[0].chord });
      r.bars.forEach((notes, b) => {
        ok(notes.length <= 3, `${text} ${b} ${notes.length}음`);
        notes.forEach((q) => {
          ok(q.midi >= G.LO && q.midi <= G.HI, '음역 ' + q.midi);
          const chord = chordOfNote(bars, q, b);
          ok(LN.guideTones(chord).some((t) => t.pc === ((q.midi % 12) + 12) % 12), `${chord.symbol} 위의 ${q.midi} (${q.degree})`);
        });
      });
      state = r.state;
    }
  }
});
test('코드가 바뀔 때 대개 가까이 (같은 음 · 반음 · 온음이 넷에 셋 넘게) · 한 코드 안에서 같은 음이 다섯 번 넘게 잇따르는 일은 드물게', () => {
  // 12-19: 전에는 이름과 달리 모든 음 사이를 쟀다. 한 코드 안에서 3 ↔ 7도로 옮겨 타는 뜀(4 ~ 7반음)은 일부러 둔 것이라 코드가 바뀌는 자리만 잰다
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  const chordOf = (q, b) => chordOfNote(bars, q, b);
  let state = null, near = 0, all = 0, prev = null;
  for (let cyc = 0; cyc < 20; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 7), state, nextFirst: bars[0].cells[0].chord });
    r.bars.forEach((notes, b) => notes.forEach((q) => {
      const chord = chordOf(q, b);
      if (prev && prev.chord.symbol !== chord.symbol) { all++; if (Math.abs(q.midi - prev.midi) <= 2) near++; }
      prev = { midi: q.midi, chord };
    }));
    state = r.state;
  }
  ok(all > 50 && near / all > 0.75, `${near}/${all}`);
  // 한 코드가 오래 가는 곡: 같은 음이 쌓일수록 다른 쪽 가이드톤으로 옮겨 탄다
  const vamp = barsOf('| Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Dm7 | Dm7 | G7 | G7 |');
  let notes = 0, long = 0;
  state = null;
  for (let cyc = 0; cyc < 30; cyc++) {
    const r = G.planCycle(vamp, { rng: rngOf(cyc + 100), state, nextFirst: vamp[0].cells[0].chord });
    let run = 0, last = null, lastChord = null;
    r.bars.forEach((ns, b) => ns.forEach((q) => {
      notes++;
      const chord = chordOf.call(null, q, b);
      run = q.midi === last && lastChord === chord.symbol ? run + 1 : 1;
      if (run === 6) long++;
      last = q.midi; lastChord = chord.symbol;
    }));
    state = r.state;
  }
  ok(long / notes < 0.01, `여섯 번째 같은 음 ${long}/${notes}`);
});
test('앞당기기: 코드가 바뀌기 8분 앞(마디 끝 4&, 마디 안에서 바뀔 때는 그 앞 &)의 음은 다음 코드 것 · 바뀌는 자리의 음과 이으면 그 자리에 음이 또 나오지 않고 한 박 넘게 끈다 · 바퀴 끝에서 앞당기면 다음 바퀴 첫 박과 잇는다', () => {
  let mid = 0;
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| Cmaj7 A7 | Dm7 G7 | Em7 A7 | Dm7 G7 |']) {
    const bars = barsOf(text), starts = startsOf(bars), END = bars.length * 8;
    for (const feel of ['swing', 'straight']) {
      let state = null, tied = 0;
      for (let cyc = 0; cyc < 30; cyc++) {
        const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + text.length), state, nextFirst: bars[0].cells[0].chord, feel });
        if (state && state.tie && r.rhythms[0][0] === 'x') ok(!r.bars[0].some((q) => q.at === 0), '바퀴 넘어 이은 첫 박에 음이 또 나왔다');
        const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ abs: b * 8 + q.at * 2 }, q))));
        f.forEach((q) => {
          if (!q.ant) return;
          ok(starts.some((x) => x.abs === q.abs + 1) || q.abs + 1 === END, '앞당김은 코드가 바뀌기 8분 앞 ' + q.abs);
          if (q.abs % 8 !== 7) mid++;
          if (q.abs + 1 === END) { ok(q.dur === 1.5 && r.state.tie, '바퀴 끝 앞당김은 3칸 · 다음 바퀴와 잇기'); return; }
          if (r.rhythms[Math.floor((q.abs + 1) / 8)][(q.abs + 1) % 8] === 'x') { tied++; ok(q.dur >= 1, `이은 앞당김이 ${q.dur}박`); ok(!f.some((x) => x.abs === q.abs + 1), '이은 자리에 음이 또'); }
        });
        state = r.state;
      }
      if (feel === 'swing') ok(tied > 5, text + ' 이은 앞당김 ' + tied);
    }
  }
  ok(mid > 3, '마디 안에서 바뀔 때 앞당김 ' + mid);
});
test('코드가 바뀌는 자리: 다음 코드 위로 끌려 들어가는 음은 그 코드의 코드톤일 때만 (아니면 바뀌는 자리에서 놓는다) · 스윙 · 스트레이트 · 꾸밈 · 코드톤 모두', () => {
  for (const text of ['| C G | Am F | C G | F G |', '| Cmaj7 A7 | Dm7 G7 | Em7 A7 | Dm7 G7 |', '| Cmaj7 | C7 | Fmaj7 | Fm7 |', '| C Am Dm G | Em A7 Dm G7 |']) {
    const bars = barsOf(text), starts = startsOf(bars);
    for (const o of [{ feel: 'swing' }, { feel: 'straight' }, { feel: 'swing', orn: true, ct: true }, { feel: 'straight', orn: true, ct: true }]) {
      let state = null;
      for (let cyc = 0; cyc < 20; cyc++) {
        const r = G.planCycle(bars, Object.assign({ rng: rngOf(cyc + 300), state, nextFirst: bars[0].cells[0].chord }, o));
        state = r.state;
        r.bars.forEach((ns, b) => ns.forEach((q) => {
          const abs = b * 8 + q.at * 2, end = abs + q.dur * 2;
          const own = q.ant ? abs + 1 : Math.max(...starts.filter((x) => x.abs <= abs).map((x) => x.abs));
          starts.filter((x) => x.abs > own && x.abs < end - 1e-9).forEach((x) => ok(x.chord.tones.some((t) => t.pc === ((q.midi % 12) + 12) % 12), `${JSON.stringify(o)} ${text}: ${q.midi}이 ${x.chord.symbol} 위로`));
        }));
      }
    }
  }
});
test('스트레이트: 코드마다 가이드톤 (그 코드 첫 박에, 넷에 하나쯤은 8분 앞당겨) · 음은 다음 음까지 길게 · 네 마디 끝은 가끔 숨', () => {
  let cells = 0, hit = 0, ant = 0, notes = 0, long = 0, breath = 0, groups = 0;
  for (const text of ['| C G | Am F | C G | F G |', '| Cmaj7 A7 | Dm7 G7 | Em7 A7 | Dm7 G7 |', '| C Am Dm G | Em A7 Dm G7 | C | C |', '| Fmaj7 | Fmaj7 | Bb7 | Bb7 | Am7 D7 | Gm7 C7 | F | F |']) {
    const bars = barsOf(text), starts = startsOf(bars);
    let state = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 7 + text.length), state, nextFirst: bars[0].cells[0].chord, feel: 'straight' });
      state = r.state;
      const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ abs: b * 8 + q.at * 2 }, q))));
      starts.forEach((x) => { cells++; const q = f.find((y) => y.abs === x.abs || (y.ant && y.abs === x.abs - 1)) || (x.abs === 0 && cyc > 0 ? { tiedFromLast: true } : null); if (q) hit++; });
      f.forEach((q, i) => { notes++; if (q.ant) ant++; const nx = f[i + 1]; if (nx && q.abs + q.dur * 2 >= nx.abs - 1e-9) long++; });
      for (let b = 3; b < bars.length; b += 4) { groups++; const last = f.filter((q) => Math.floor(q.abs / 8) === b).pop(); const nx = f.find((q) => q.abs > (last ? last.abs : 1e9)); const nxAbs = nx ? nx.abs : bars.length * 8; if (last && last.abs + last.dur * 2 <= nxAbs - 2) breath++; }
    }
  }
  ok(hit === cells, `가이드톤이 나온 코드 ${hit}/${cells}`);
  ok(ant / notes > 0.12 && ant / notes < 0.4, `앞당김 ${(100 * ant / notes).toFixed(0)}%`);
  ok(long / notes > 0.6, `다음 음까지 이어 끈 음 ${(100 * long / notes).toFixed(0)}%`);
  ok(breath / groups > 0.15, `네 마디 끝 숨 ${breath}/${groups}`);
});
test('되풀이: 두 마디 묶음의 리듬이 앞 묶음과 같은 때가 있다 · 같은 씨앗이면 같은 줄', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const r = G.planCycle(bars, { rng: rngOf(3) });
  const pairs = [0, 2, 4, 6].map((b) => r.rhythms[b] + r.rhythms[b + 1]);
  const r2 = G.planCycle(bars, { rng: rngOf(3) });
  ok(JSON.stringify(r.bars) === JSON.stringify(r2.bars), '같은 씨앗');
  let rep = 0;
  for (let s = 0; s < 40; s++) { const x = G.planCycle(bars, { rng: rngOf(s) }); for (let b = 2; b < 8; b += 2) if (x.rhythms[b] + x.rhythms[b + 1] === x.rhythms[b - 2] + x.rhythms[b - 1]) rep++; }
  ok(rep > 10 && pairs.length === 4, '되풀이 ' + rep);
});

test('꾸밈: 가이드톤 바로 앞 8분 칸에 1 ~ 2음 · 마지막 꾸밈은 목표에서 3반음 안 · 꾸밈 없이도 목표는 늘 가이드톤 · 꾸밈은 다섯에 둘 넘게', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  let state = null, orn = 0, tgt = 0;
  for (let cyc = 0; cyc < 10; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + 1), state, nextFirst: bars[0].cells[0].chord, orn: true });
    const flat = [];
    r.bars.forEach((notes, b) => notes.forEach((q) => flat.push(Object.assign({ abs: b * 8 + q.at * 2, b }, q))));
    flat.forEach((q, i) => {
      if (!q.orn) { tgt++; const chord = chordOfNote(bars, q, q.b); ok(LN.guideTones(chord).some((t) => t.pc === ((q.midi % 12) + 12) % 12), '목표는 가이드톤'); return; }
      orn++;
      const nx = flat.slice(i + 1).find((x) => !x.orn);
      ok(nx && nx.abs - q.abs <= 2, '꾸밈 뒤 두 칸 안에 목표');
      if (!flat[i + 1].orn) ok(nx.abs - q.abs === 1 && Math.abs(nx.midi - q.midi) <= 3, `마지막 꾸밈 ${q.midi} → ${nx.midi}`);
    });
    state = r.state;
  }
  ok(orn > tgt * 0.4, `꾸밈 ${orn} · 목표 ${tgt}`);
});

// 코드톤 (3층, 12-19): 달라붙는 음
const turnsOf = (seq) => { let n = 0, dir = 0; for (let i = 1; i < seq.length; i++) { const d = Math.sign(seq[i] - seq[i - 1]); if (!d) continue; if (dir && d !== dir) n++; dir = d; } return n; };
const flatOf = (bars, r) => { const f = []; r.bars.forEach((notes, b) => notes.forEach((q) => f.push(Object.assign({ b, abs: b * 8 + q.at * 2, chord: chordOfNote(bars, q, b) }, q)))); return f.sort((a, b) => a.abs - b.abs); };
test('코드톤 3판 (동기): 꾸밈 없이 켜면 모든 음이 그 순간 코드의 코드톤 · 마디 첫 음과 코드가 바뀌는 자리는 가이드톤 · 음역 F3 ~ F5 · 안 겹침 · 마디당 음이 뼈대보다 많음 · 가이드톤으로 들어갈 때 평균 4반음 안', () => {
  let nCt = 0, nSk = 0; const into = [];
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C6 | Am7 | Dm7 G7sus4 | C |', '| Bm7b5 E7 | Am6 | D7alt | Gmaj7 |', '| C G | Am F | C G | F G |']) {
    const bars = barsOf(text), starts = startsOf(bars);
    for (const feel of ['swing', 'straight']) {
      let s0 = null, s1 = null;
      for (let cyc = 0; cyc < 20; cyc++) {
        const o = (st) => ({ rng: rngOf(cyc * 17 + text.length), state: st, nextFirst: bars[0].cells[0].chord, feel });
        const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { ct: true }));
        s0 = r0.state; s1 = r1.state;
        r0.bars.forEach((ns) => { nSk += ns.length; });
        const f = flatOf(bars, r1);
        nCt += f.length;
        const firstOfBar = new Set(); r1.bars.forEach((ns, b) => { if (ns.length) firstOfBar.add(b * 8 + ns[0].at * 2); });
        f.forEach((q, i) => {
          const pc = ((q.midi % 12) + 12) % 12;
          ok(q.chord.tones.some((t) => t.pc === pc), `${q.chord.symbol} 위의 ${q.midi}`);
          ok(q.midi >= G.LO - 2 && q.midi <= G.HI + 3, '음역 ' + q.midi);
          const nx = f[i + 1];
          if (nx) ok(q.abs + q.dur * 2 <= nx.abs + 1e-9, '겹침');
          const atChange = q.ant || starts.some((x) => x.abs === q.abs) || firstOfBar.has(q.abs) || (f[i - 1] && q.chord !== f[i - 1].chord);
          if (atChange) { ok(!q.ct && LN.guideTones(q.chord).some((t) => t.pc === pc), `바뀌는 자리 ${q.chord.symbol} 위의 ${q.midi}는 가이드톤`); if (f[i - 1]) into.push(Math.abs(q.midi - f[i - 1].midi)); }
        });
      }
    }
  }
  ok(nCt / nSk > 1.5, `음 수 ${(nCt / nSk).toFixed(2)}배`);
  const avg = into.reduce((a, x) => a + x, 0) / into.length;
  ok(avg <= 4, `가이드톤으로 들어갈 때 평균 ${avg.toFixed(2)}반음`);
});
test('코드톤 3판: 옮기기 — 동기를 두 번째로 말한 마디는 첫 번째와 리듬이 같고 걸음 방향(위 · 아래)도 대개 같다 · 세 번째는 가지치기 · 한 동기는 2 ~ 4마디', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 | A7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |');
  let pairs = 0, same = 0, third = 0, varied = 0, state = null; const lens = {};
  let run = 0;
  for (let cyc = 0; cyc < 30; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 500), state, nextFirst: bars[0].cells[0].chord, ct: true });
    state = r.state;
    r.plan.forEach((p, b) => {
      if (p.breath || p.said === 0) { if (run) lens[run] = (lens[run] || 0) + 1; run = p.breath ? 0 : 1; return; }
      run++;
      const q = r.plan[b - 1];
      if (!q || q.breath) return;
      if (p.said === 1) {
        ok(p.rhythm === q.rhythm, '두 번째 말은 같은 리듬');
        const A = r.bars[b - 1], B = r.bars[b];
        if (A.length === B.length && A.length > 1) { pairs++; const dirs = (ns) => ns.slice(1).map((x, k) => (x.ct ? Math.sign(x.midi - ns[k].midi) : 'g')).join(); if (dirs(A) === dirs(B)) same++; } // 동기 걸음만 (코드가 바뀌어 가이드톤으로 들어가는 음은 빼고)
      }
      if (p.said === 2) { third++; if (p.rhythm !== q.rhythm || JSON.stringify(p.shape) !== JSON.stringify(p.base)) varied++; }
    });
  }
  ok(pairs > 30 && same / pairs > 0.6, `두 번째 말의 걸음 방향 같음 ${same}/${pairs}`);
  ok(third > 10 && varied / third > 0.7, `세 번째 말의 가지치기 ${varied}/${third}`);
  Object.keys(lens).forEach((k) => ok(Number(k) >= 1 && Number(k) <= 4, '동기 길이 ' + k));
});
test('코드톤 3판 + 꾸밈: 바뀌는 자리 가이드톤 바로 앞 8분 음을 반음 접근으로 (가이드톤과 1반음) · 꾸밈을 켜고 꺼도 리듬은 그대로', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  let orns = 0, s0 = null, s1 = null;
  for (let cyc = 0; cyc < 30; cyc++) {
    const o = (st) => ({ rng: rngOf(cyc + 70), state: st, nextFirst: bars[0].cells[0].chord, ct: true });
    const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { orn: true }));
    s0 = r0.state; s1 = r1.state;
    ok(JSON.stringify(r0.bars.map((ns) => ns.map((q) => q.at))) === JSON.stringify(r1.bars.map((ns) => ns.map((q) => q.at))), '리듬 그대로');
    const f = flatOf(bars, r1);
    f.forEach((q, i) => { if (!q.orn) return; orns++; const nx = f[i + 1]; ok(nx && !nx.ct && !nx.orn && nx.abs === q.abs + 1 && Math.abs(nx.midi - q.midi) === 1, '반음 접근 → 가이드톤'); });
  }
  ok(orns > 20, '반음 접근 ' + orns);
});

// 코드톤 4판 (12-19): 실제 연주자의 코드톤 빌리기 — 마디 책(js/ctdata.js)을 여기서 불러온다 (위의 3판 시험은 책 없이)
require(path.join(__dirname, '..', 'js', 'ctdata.js'));
const chordAtNote4 = (bars, q, b) => {
  const bar = bars[b];
  let ch = bar.cells[0]; bar.cells.forEach((x) => { if (q.at >= x.start - 1e-9) ch = x; });
  if (!q.ant) return ch.chord;
  const nx = bar.cells.find((x) => x.start > q.at + 1e-9);
  return nx ? nx.chord : (b + 1 < bars.length ? bars[b + 1].cells[0].chord : bars[0].cells[0].chord);
};
test('코드톤 4판 (빌려 치기): 마디마다 실제 솔로의 한 마디를 빌려 옴 (코드가 바뀌는 자리가 같은 마디) · 꾸밈 없이 켜면 모든 음이 그 순간 코드의 코드톤 · 같은 솔로를 이어 가는 마디가 셋에 하나 넘게 · 음역 · 안 겹침 · 같은 음 잇따름 15% 아래', () => {
  const B = G.ctBook();
  ok(B.ok && B.d.solos.length > 300, '마디 책');
  let notes = 0, rep = 0, picks = 0, cont = 0, steps = 0;
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C G | Am F | C G | F G |', '| Bm7b5 E7 | Am6 | D7alt | Gmaj7 | C6 | G7sus4 | C | C |']) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) {
      let st = null;
      for (let cyc = 0; cyc < 15; cyc++) {
        const r = G.planCycle(bars, { rng: rngOf(cyc * 31 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 150 });
        st = r.state;
        ok(r.learned, '4판으로');
        r.plan.forEach((p, b) => {
          if (!p) return;
          picks++;
          const inf = B.info[p.s][p.b];
          ok(inf.chords.map((c) => c.pos).join() === bars[b].cells.map((c) => Math.round(c.start)).join(), '코드가 바뀌는 자리가 같은 마디');
          const q = r.plan[b - 1]; if (q && q.s === p.s && q.b === p.b - 1) cont++;
        });
        const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ abs: b * 4 + q.at, b }, q))));
        f.sort((a, x) => a.abs - x.abs);
        f.forEach((q, k) => {
          notes++;
          const chord = chordAtNote4(bars, q, q.b);
          ok(chord.tones.some((t) => t.pc === ((q.midi % 12) + 12) % 12), `${chord.symbol} 위의 ${q.midi}`);
          ok(q.midi >= G.LO - 2 && q.midi <= G.HI + 3, '음역 ' + q.midi);
          const nx = f[k + 1];
          if (nx) { ok(q.abs + q.dur <= nx.abs + 1e-9, '겹침'); steps++; if (nx.midi === q.midi) rep++; }
        });
      }
    }
  }
  ok(notes > 500, '음 ' + notes);
  ok(cont / picks > 1 / 3, `같은 솔로 이어 가기 ${cont}/${picks}`);
  ok(rep / steps < 0.15, `같은 음 잇따름 ${(100 * rep / steps).toFixed(0)}%`);
});
test('코드톤 4판 + 꾸밈: 원래 꾸밈음 자리를 다음 음과의 원래 간격(1 ~ 2반음)대로 다시 입힘 · 꾸밈을 켜고 꺼도 빌려 온 마디는 같다', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  let orns = 0, s0 = null, s1 = null;
  for (let cyc = 0; cyc < 20; cyc++) {
    const o = (st) => ({ rng: rngOf(cyc + 70), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 150 });
    const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { orn: true }));
    s0 = r0.state; s1 = r1.state;
    ok(JSON.stringify(r0.plan) === JSON.stringify(r1.plan), '빌려 온 마디 그대로');
    const f = []; r1.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ abs: b * 4 + q.at }, q))));
    f.sort((a, x) => a.abs - x.abs);
    f.forEach((q, k) => { if (!q.orn) return; orns++; const nx = f[k + 1]; ok(nx && !nx.orn && Math.abs(nx.midi - q.midi) >= 1 && Math.abs(nx.midi - q.midi) <= 2, '다시 입힌 꾸밈음 → 다음 음 1 ~ 2반음'); });
  }
  ok(orns > 30, '다시 입힌 꾸밈음 ' + orns);
});
test('코드톤 4판: 빠르기가 비슷한 실제 솔로를 고른다 (원래 빠르기 ÷ 곡 빠르기가 0.65 ~ 1.55 안이 대부분)', () => {
  const B = G.ctBook();
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  for (const bpm of [100, 180]) {
    let inside = 0, all = 0, st = null;
    for (let cyc = 0; cyc < 20; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
      st = r.state;
      r.plan.forEach((p) => { if (!p) return; all++; const x = B.d.solos[p.s].bpm / bpm; if (x > 0.65 && x < 1.55) inside++; });
    }
    ok(inside / all > 0.8, `${bpm}: ${inside}/${all}`);
  }
});
test('코드톤 4판: 재구성 리듬 — 8분 · 셋잇단 칸에만 (16분은 16분 줄에서만) · 한 박 안에서 8분과 셋잇단이 안 섞임 · 170 넘게는 셋잇단 없이 · 260 넘게는 정박만 · 문장 안의 음은 다음 음까지 이어 끔', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let tri = 0;
  for (const feel of ['swing', 'straight']) for (const bpm of [100, 150, 200, 280]) {
    let st = null;
    for (let cyc = 0; cyc < 12; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm, feel });
      st = r.state;
      const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push({ s: b * 4 + q.at, d: q.dur, six: !!q.six, seq3: !!q.seq3 })));
      f.sort((a2, x) => a2.s - x.s);
      const byBeat = new Map();
      f.forEach((q) => {
        const fr = Math.round((q.s % 1) * 12);
        if (q.six) { ok([0, 3, 6, 9].includes(fr) && bpm <= 150, `16분 줄 ${bpm}: ${fr}`); return; } // 16분은 16분 줄에서만 (빠르기 150 아래)
        ok([0, 4, 6, 8].includes(fr), `${feel} ${bpm}: ${fr}/12박 자리`);
        if (bpm > 170) ok(fr === 0 || fr === 6, `${bpm}: 셋잇단 자리`);
        if (bpm > 260) ok(fr === 0, `${bpm}: 정박만`);
        if (fr === 4 || fr === 8) tri++;
        const k = Math.floor(q.s + 1e-9); if (!byBeat.has(k)) byBeat.set(k, new Set()); byBeat.get(k).add(fr);
      });
      byBeat.forEach((set) => ok(!(set.has(6) && (set.has(4) || set.has(8))), '한 박에 8분 뒷박과 셋잇단이 같이'));
      f.forEach((q, k) => { const nx = f[k + 1]; if (nx && nx.s - q.s <= 1 + 1e-9 && !nx.six) ok(q.d >= (nx.s - q.s) * 0.5 - 1e-9 || q.d >= 0.24, `문장 안에서 ${q.d.toFixed(2)}박만 끔 (다음 음까지 ${(nx.s - q.s).toFixed(2)})`); });
    }
  }
  ok(tri > 50, '셋잇단도 나온다 ' + tri);
});
test('코드톤 4판: 16분 줄 (사용자가 가르쳐 준 것) — 코드톤 사다리를 빈틈없이 밟는 16분 3 · 4 · 5 · 7 · 8개 뒤 다음 박 정박의 목표 (4 · 5 · 6 · 8 · 9음) · 5음까지는 한쪽으로, 6음부터는 한 번 꺾여 올라갔다 내려와(내려갔다 올라와) 목표에 · 6음 넘게는 빠르기 135 아래 · 150 넘으면 없음', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  const lens = {}; let up = 0, down = 0;
  for (const bpm of [100, 130, 145]) {
    let st = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 7 + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
      st = r.state;
      const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: b * 4 + q.at, b }, q))));
      f.sort((a2, x) => a2.s - x.s);
      for (let k = 0; k < f.length; k++) {
        if (!f[k].six || (k > 0 && f[k - 1].six && Math.abs(f[k].s - f[k - 1].s - 0.25) < 1e-9)) continue;
        let j = k; while (j + 1 < f.length && f[j + 1].six && Math.abs(f[j + 1].s - f[j].s - 0.25) < 1e-9) j++;
        const run = f.slice(k, j + 1), T = f[j + 1], m = run.length;
        ok([3, 4, 5, 7, 8].includes(m), '16분 개수 ' + m);
        ok(T && !T.six && Math.abs(T.s - run[m - 1].s - 0.25) < 1e-9 && Math.abs(T.s - Math.round(T.s)) < 1e-9, '16분 다음 정박에 목표');
        if (m >= 5) ok(bpm <= 135, '6음 넘게는 135 아래');
        const seq = run.concat([T]);
        run.forEach((x) => { const ch = chordAtNote4(bars, x, x.b); ok(ch.tones.some((t) => t.pc === ((x.midi % 12) + 12) % 12), '16분은 코드톤'); });
        // 앞 음은 자기 코드의 사다리로 다음 음에 다가간다 (코드 경계를 넘어도)
        for (let i = 1; i < m; i++) { const ch = chordAtNote4(bars, run[i - 1], run[i - 1].b), pcs = ch.tones.map((t) => t.pc); for (let mm = Math.min(run[i - 1].midi, run[i].midi) + 1; mm < Math.max(run[i - 1].midi, run[i].midi); mm++) ok(!pcs.includes(mm % 12), '사다리를 빈틈없이'); }
        const dirs = seq.slice(1).map((x, i) => Math.sign(x.midi - seq[i].midi));
        ok(dirs.every((d) => d !== 0), '같은 음 없이');
        const turns = dirs.slice(1).filter((d, i) => d !== dirs[i]).length;
        ok(m <= 4 ? turns === 0 : turns === 1, `꺾임 ${turns} (${m + 1}음) ` + seq.map((x) => x.midi).join(' '));
        lens[m + 1] = (lens[m + 1] || 0) + 1;
        if (dirs[0] > 0) up++; else down++;
        k = j;
      }
    }
  }
  ok(Object.keys(lens).length >= 4, '여러 길이 ' + JSON.stringify(lens));
  ok(up > 5 && down > 5, `올라가기 ${up} · 내려가기 ${down}`);
  for (const bpm of [160, 220]) { const r = G.planCycle(bars, { rng: rngOf(bpm), nextFirst: bars[0].cells[0].chord, ct: true, bpm }); ok(!r.bars.flat().some((q) => q.six), bpm + '에는 16분 없음'); }
});
test('코드톤 4판: 셋잇단 시퀀스 — 박마다 코드톤 사다리 세 음(셋잇단), 다음 박은 시작을 한 칸 옮겨 같은 모양 (두세 박) → 다음 박 정박의 목표 · 빠르기 170 아래', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let seqs = 0, up = 0, down = 0;
  for (const bpm of [100, 140, 165]) {
    let st = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 5 + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
      st = r.state;
      const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: b * 4 + q.at, b }, q))));
      f.sort((a2, x) => a2.s - x.s);
      for (let k = 0; k < f.length; k++) {
        if (!f[k].seq3 || (k > 0 && f[k - 1].seq3 && f[k].s - f[k - 1].s < 0.34)) continue;
        let j = k; while (j + 1 < f.length && f[j + 1].seq3 && f[j + 1].s - f[j].s < 0.34) j++;
        const run = f.slice(k, j + 1), T = f[j + 1];
        ok(run.length === 6 || run.length === 9, '두세 박 ' + run.length);
        ok(Math.abs(run[0].s - Math.round(run[0].s)) < 1e-9, '정박에서 시작');
        run.forEach((x, i) => ok(Math.abs(x.s - (run[0].s + Math.floor(i / 3) + (i % 3) / 3)) < 1e-6, '셋잇단 자리'));
        ok(T && !T.seq3 && Math.abs(T.s - (run[0].s + run.length / 3)) < 1e-6, '다음 박 정박에 목표');
        const groups = []; for (let i = 0; i < run.length; i += 3) groups.push(run.slice(i, i + 3));
        const dir = Math.sign(groups[0][1].midi - groups[0][0].midi);
        ok(dir !== 0, '방향');
        groups.forEach((g2) => { ok(Math.sign(g2[1].midi - g2[0].midi) === dir && Math.sign(g2[2].midi - g2[1].midi) === dir, '한 박 안은 한쪽으로'); const ch = chordAtNote4(bars, g2[0], g2[0].b), pcs = ch.tones.map((t) => t.pc); g2.forEach((x) => ok(pcs.includes(((x.midi % 12) + 12) % 12), '코드톤')); });
        for (let i = 1; i < groups.length; i++) ok(Math.sign(groups[i][0].midi - groups[i - 1][0].midi) === dir, '시작이 한 칸씩 같은 쪽으로');
        ok(Math.sign(T.midi - groups[groups.length - 1][0].midi) === dir, '목표도 그쪽');
        if (bpm > 170) ok(false, '170 넘게');
        seqs++; if (dir > 0) up++; else down++;
        k = j;
      }
    }
  }
  ok(seqs > 10 && up > 2 && down > 2, `시퀀스 ${seqs} (오르기 ${up} · 내리기 ${down})`);
  const r = G.planCycle(bars, { rng: rngOf(9), nextFirst: bars[0].cells[0].chord, ct: true, bpm: 200 }); ok(!r.bars.flat().some((q) => q.seq3), '200에는 시퀀스 없음');
});
test('코드톤 4판: 음역 — 네 마디마다 음역 가운데를 옮겨 다니고(낮게 정한 묶음이 높게 정한 묶음보다 평균 5반음 넘게 낮다) · 네 마디 안에서 한 옥타브 넘게 오르내린다 · 옥타브 넘게 뛰는 건 2% 아래', () => {
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) {
    const bars = barsOf(text);
    let st = null, steps = 0, leaps = 0; const lo = [], hi = [], spans = [];
    for (let cyc = 0; cyc < 50; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + 5), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 130 });
      st = r.state;
      for (let g = 0; g < 2; g++) { const ms = r.bars.slice(g * 4, g * 4 + 4).flat().map((q) => q.midi); if (ms.length < 4) continue; const m = ms.reduce((a2, x) => a2 + x, 0) / ms.length; spans.push(Math.max(...ms) - Math.min(...ms)); if (r.centers[g] < 64) lo.push(m); else if (r.centers[g] > 64) hi.push(m); }
      const f = r.bars.flat(); f.forEach((q, i) => { if (i) { steps++; if (Math.abs(q.midi - f[i - 1].midi) > 12) leaps++; } });
    }
    const avg = (a2) => a2.reduce((x, y) => x + y, 0) / a2.length;
    ok(lo.length > 5 && hi.length > 5 && avg(hi) - avg(lo) > 5, `${text.slice(0, 12)} 낮게 ${avg(lo).toFixed(1)} · 높게 ${avg(hi).toFixed(1)}`);
    ok(avg(spans) > 12, '네 마디 폭 ' + avg(spans).toFixed(1));
    ok(leaps / steps < 0.02, '옥타브 넘게 뜀 ' + (100 * leaps / steps).toFixed(1) + '%');
  }
});
test('코드톤 4판: 멜로디답게 (12-19, Weimar 솔로와 같은 잣대) — 같은 음 연달음 6% 아래 · 세 번 넘게 같은 음 0.5% 아래 · 앞앞 음으로 되돌아오기(A B A) 17% 아래 · 7반음 넘게 뛴 뒤 반대로 65% 넘게 · 마디 안 다른 음 몫 0.7 넘게', () => {
  let pairs = 0, rep = 0, rep3 = 0, notes = 0, tri = 0, aba = 0, l7 = 0, r7 = 0; const distinct = [];
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) {
    const bars = barsOf(text);
    for (const bpm of [120, 180]) {
      let st = null;
      for (let cyc = 0; cyc < 15; cyc++) {
        const r = G.planCycle(bars, { rng: rngOf(cyc * 11 + bpm + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
        st = r.state;
        r.bars.forEach((ns) => { if (ns.length >= 3) distinct.push(new Set(ns.map((q) => q.midi)).size / ns.length); });
        const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push({ s: b * 4 + q.at, m: q.midi })));
        f.sort((a2, x) => a2.s - x.s);
        let run = 1;
        f.forEach((q, k) => {
          notes++;
          const p0 = f[k - 1];
          if (!p0 || q.s - p0.s > 1 + 1e-9) { run = 1; return; }
          pairs++;
          if (q.m === p0.m) { rep++; run++; if (run >= 3) rep3++; } else run = 1;
          const pp = f[k - 2]; if (pp && q.s - pp.s <= 2) { tri++; if (q.m === pp.m && q.m !== p0.m) aba++; }
          const nx = f[k + 1], d = q.m - p0.m;
          if (nx && nx.s - q.s <= 1 + 1e-9 && Math.abs(d) >= 7) { l7++; const nd = Math.sign(nx.m - q.m); if (nd && nd !== Math.sign(d)) r7++; }
        });
      }
    }
  }
  const avg = distinct.reduce((a2, x) => a2 + x, 0) / distinct.length;
  ok(rep / pairs < 0.06, `같은 음 연달음 ${(100 * rep / pairs).toFixed(1)}%`);
  ok(rep3 / notes < 0.005, `세 번 넘게 ${(100 * rep3 / notes).toFixed(2)}%`);
  ok(aba / tri < 0.17, `A B A ${(100 * aba / tri).toFixed(1)}%`);
  ok(r7 / l7 > 0.65, `7반음 넘게 뛴 뒤 반대로 ${(100 * r7 / l7).toFixed(0)}%`);
  ok(avg > 0.7, '마디 안 다른 음 몫 ' + avg.toFixed(2));
});
test('사이 음: 켜고 꺼도 코드톤 연주는 그대로 — 코드톤 줄의 모든 음(높이 · 자리)과 다음 바퀴로 넘기는 것이 같고, 더해진 음은 사이 음뿐', () => {
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| C G | Am F | C G | F G |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |']) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) {
      let s0 = null, s1 = null, passN = 0;
      for (let cyc = 0; cyc < 12; cyc++) {
        const o = (st) => ({ rng: rngOf(cyc * 3 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 130 });
        const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { pass: true }));
        ok(JSON.stringify(r0.state) === JSON.stringify(r1.state), '다음 바퀴로 넘기는 것');
        s0 = r0.state; s1 = r1.state;
        r0.bars.forEach((ns, b) => {
          const on = r1.bars[b];
          ns.forEach((q) => { const twin = on.find((x) => Math.abs(x.at - q.at) < 1e-9 && !x.pass); ok(twin && twin.midi === q.midi, `코드톤 줄 그대로 (${b}마디 ${q.at})`); });
          on.forEach((x) => { if (x.pass) passN++; else ok(ns.some((q) => Math.abs(q.at - x.at) < 1e-9), '더해진 음은 사이 음뿐'); });
        });
      }
      ok(passN > 30, `${text.slice(0, 10)} ${feel} 사이 음 ${passN}`);
    }
  }
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  ok(!G.planCycle(bars, { rng: rngOf(1), pass: true }).bars.flat().some((q) => q.pass), '[코드톤]이 꺼져 있으면 사이 음 없음');
});
test('사이 음: 4분 틈은 늘 그 사이 약박에 · 8분 사이의 16분은 가끔 (한 마디에 셋까지 · 바로 이어서는 없음 · 빠르기 120 · 140에서 마디당 0.5 ~ 1.5개) · 150 넘으면 16분 없음', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  for (const bpm of [120, 140]) {
    let quarter = 0, qGot = 0, six = 0, barsN = 0, s0 = null, s1 = null;
    for (let cyc = 0; cyc < 25; cyc++) {
      const o = (st) => ({ rng: rngOf(cyc + 41 + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
      const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { pass: true }));
      s0 = r0.state; s1 = r1.state; barsN += bars.length;
      const f0 = []; r0.bars.forEach((ns, b) => ns.forEach((q) => f0.push(Object.assign({ s: b * 4 + q.at }, q)))); f0.sort((a2, x) => a2.s - x.s);
      const p1 = []; r1.bars.forEach((ns, b) => ns.forEach((q) => { if (q.pass) p1.push({ s: b * 4 + q.at, wp: !!q.wp, b }); }));
      f0.forEach((q, k) => { const nx = f0[k + 1]; if (!nx || q.six || q.seq3 || nx.six || nx.seq3) return; const ad = Math.abs(nx.midi - q.midi); if (Math.abs(nx.s - q.s - 1) < 1e-6 && ad >= 3 && ad <= 7 && Math.abs(q.s - Math.round(q.s)) < 1e-6) { quarter++; if (p1.some((t) => t.s > q.s && t.s < nx.s)) qGot++; } });
      const w = p1.filter((t) => t.wp).sort((a2, x) => a2.s - x.s);
      six += w.length;
      const perBar = {}; w.forEach((t) => { perBar[t.b] = (perBar[t.b] || 0) + 1; ok(perBar[t.b] <= 3, '한 마디에 셋까지'); });
      w.forEach((t, k) => { if (k) ok(t.s - w[k - 1].s > 0.5 + 1e-6, '16분 사이 음이 바로 이어서'); });
    }
    if (quarter) ok(qGot / quarter > 0.9, `4분 틈 ${qGot}/${quarter}`);
    ok(six / barsN > 0.5 && six / barsN < 1.5, `${bpm}: 16분 사이 음 마디당 ${(six / barsN).toFixed(2)}`);
  }
  const r = G.planCycle(bars, { rng: rngOf(5), nextFirst: bars[0].cells[0].chord, ct: true, bpm: 190, pass: true });
  ok(!r.bars.some((ns) => ns.some((q) => q.pass && q.wp)), '190에는 16분 사이 음 없음');
});
test('사이 음: 약박에만 · 앞뒤 음 사이를 한 걸음씩 (앞뒤 음 사이 높이, 같은 음이면 1 ~ 3반음 이웃음) · 앞뒤 음과 다른 음 · 1 ~ 2반음 걸음이 늘어난다', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let steps0 = 0, steps1 = 0, pairs0 = 0, pairs1 = 0, s0 = null, s1 = null;
  for (let cyc = 0; cyc < 30; cyc++) {
    const o = (st) => ({ rng: rngOf(cyc + 77), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140 });
    const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { pass: true }));
    s0 = r0.state; s1 = r1.state;
    const flat = (r) => { const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: b * 4 + q.at }, q)))); return f.sort((a2, x) => a2.s - x.s); };
    const f0 = flat(r0), f1 = flat(r1);
    [[f0, 0], [f1, 1]].forEach(([f, k]) => f.forEach((q, j) => { const p0 = f[j - 1]; if (!p0 || q.s - p0.s > 1 + 1e-9) return; const st2 = Math.abs(q.midi - p0.midi) >= 1 && Math.abs(q.midi - p0.midi) <= 2; if (k) { pairs1++; if (st2) steps1++; } else { pairs0++; if (st2) steps0++; } }));
    for (let j = 0; j < f1.length; j++) {
      if (!f1[j].pass) continue;
      let e = j; while (e + 1 < f1.length && f1[e + 1].pass && f1[e + 1].s - f1[e].s <= 0.5 + 1e-6) e++; // 바로 붙은(반 박 안) 사이 음끼리만 한 묶음
      const run = f1.slice(j, e + 1), A = f1[j - 1], B = f1[e + 1];
      ok(A && B && run[0].s - A.s <= 1 + 1e-9 && B.s - run[run.length - 1].s <= 1 + 1e-9, '앞뒤 음이 한 박 안');
      run.forEach((x) => { ok(Math.abs(x.s - Math.round(x.s)) > 1e-6, '약박에만 ' + x.s); ok(x.midi !== A.midi && x.midi !== B.midi, '앞뒤 음과 다른 음'); });
      if (A.midi !== B.midi) run.forEach((x) => ok(x.midi > Math.min(A.midi, B.midi) && x.midi < Math.max(A.midi, B.midi), `앞뒤 음 사이 ${A.midi} ${x.midi} ${B.midi}`));
      else run.forEach((x) => ok(Math.abs(x.midi - A.midi) >= 1 && Math.abs(x.midi - A.midi) <= 3, '이웃음'));
      j = e;
    }
  }
  ok(steps1 / pairs1 > steps0 / pairs0 + 0.08 && steps1 / pairs1 > 0.28, `1 ~ 2반음 걸음 ${(100 * steps0 / pairs0).toFixed(0)}% → ${(100 * steps1 / pairs1).toFixed(0)}%`);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
