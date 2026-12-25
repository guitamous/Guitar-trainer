/* guide.js 단위 테스트 — node tests/guide.test.js (잼 파트너, 전 가이드톤 친구) · 하나만: ONLY='이름의 일부' node tests/guide.test.js */
'use strict';
const path = require('path');
['theory', 'fretboard', 'lines', 'jamdata', 'guide'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
G.setCalm(false); // 아래 시험들은 뼈대 전체(닻 · 채운 길 · 꾸밈 줄 · 필인)를 본다 — [코드톤]만 켰을 때의 느린 뼈대는 맨 아래 '단계' 시험에서 (12-23 밤)

let pass = 0, fail = 0;
function test(name, fn) { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } }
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

const mod12 = (n) => ((n % 12) + 12) % 12;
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
    for (const o of [{ feel: 'swing' }, { feel: 'straight' }, { feel: 'swing', orn: true, ct: true }, { feel: 'straight', orn: true, ct: true }, { feel: 'swing', orn: true, ct: true, ten: true, pass: true, bpm: 130 }, { feel: 'straight', orn: true, ct: true, ten: true, bpm: 150 }]) {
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
require(path.join(__dirname, '..', 'js', 'ctdata.js')); require(path.join(__dirname, '..', 'js', 'motifdata.js')); require(path.join(__dirname, '..', 'js', 'phrasedata.js')); // 동기 굴리기 표 (12-21)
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
          if (!q.pentSeq) ok(chord.tones.some((t) => t.pc === ((q.midi % 12) + 12) % 12), `${chord.symbol} 위의 ${q.midi}`); // 3화음 마디의 세트(스케일 사다리)는 [연주]에서만 들리는 자리표시 (12-23 밤: 뼈대는 늘 세트로 짓는다)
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
test('코드톤 4판: 재구성 리듬 — 8분 · 셋잇단 칸에만 (16분은 16분 줄 · [접근음]이 되살린 타겟음 앞 16분에서만 · 스트레이트도 8분 칸) · 한 박 안에서 8분과 셋잇단이 안 섞임 · 170 넘게는 셋잇단 없이 · 260 넘게는 정박만 · 문장 안의 음은 다음 음까지 이어 끔', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let tri = 0;
  for (const feel of ['swing', 'straight']) for (const bpm of [100, 150, 200, 280]) for (const orn of [false, true]) {
    let st = null;
    for (let cyc = 0; cyc < 12; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm, feel, orn });
      st = r.state;
      const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push({ s: b * 4 + q.at, d: q.dur, six: !!q.six, seq3: !!q.seq3, res: !!q.res })));
      f.sort((a2, x) => a2.s - x.s);
      const byBeat = new Map();
      f.forEach((q) => {
        const fr = Math.round((q.s % 1) * 12);
        if (q.res) { ok(orn && [3, 9].includes(fr) && bpm < 156, `되살린 접근음 ${bpm}: ${fr}`); return; } // 12-23 밤: [접근음]은 연주자가 타겟음 바로 앞 16분 자리에 친 음을 되살린다 (빠르기 156 아래 · 뼈대에는 없는 자리)
        if (q.six) { ok([0, 3, 6, 9].includes(fr) && bpm <= 150, `16분 줄 ${bpm}: ${fr}`); return; } // 16분은 16분 줄에서만 (빠르기 150 아래)
        ok([0, 4, 6, 8].includes(fr), `${feel} ${bpm}: ${fr}/12박 자리`); // 12-23 밤: 스트레이트도 뼈대는 8분 칸 (12-19 밤의 16분 엇박 e · a 칸은 끔 — 한두 음씩 튀어 "절은 느낌")
        if (bpm > 170) ok(fr === 0 || fr === 6, `${bpm}: 셋잇단 자리`);
        if (bpm > 260) ok(fr === 0, `${bpm}: 정박만`);
        if (fr === 4 || fr === 8) tri++;
        const k = Math.floor(q.s + 1e-9); if (!byBeat.has(k)) byBeat.set(k, new Set()); byBeat.get(k).add(fr);
      });
      byBeat.forEach((set) => { ok(!(set.has(6) && (set.has(4) || set.has(8))), '한 박에 8분 뒷박과 셋잇단이 같이'); ok(!((set.has(3) || set.has(9)) && (set.has(4) || set.has(8))), '한 박에 16분 엇박과 셋잇단이 같이'); ok(!(set.has(0) && set.has(3) && set.has(6) && set.has(9)), '16분 박을 넷 다 채움'); });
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
test('코드톤 4판: 음역 — 흐름의 세기와 뗌 (12-22, 사용자: "흐름 세기에서 떼자 실제로 가자": 잔잔한 네 마디와 꼭대기 네 마디의 평균 높이 차가 2.5반음 안 · 실제 솔로는 높이 ↔ 세기 상관 −0.07. 12-19 밤 ~ 12-22는 세기를 따라 4반음 넘게 달랐다) · 네 마디 안에서 한 옥타브 넘게 오르내린다 · 옥타브 넘게 뛰는 건 2% 아래', () => {
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) {
    const bars = barsOf(text);
    let st = null, steps = 0, leaps = 0; const lo = [], hi = [], spans = [];
    for (let cyc = 0; cyc < 50; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + 5), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 130 });
      st = r.state;
      for (let g = 0; g < 2; g++) { const ms = r.bars.slice(g * 4, g * 4 + 4).flat().map((q) => q.midi); if (ms.length < 4) continue; const m = ms.reduce((a2, x) => a2 + x, 0) / ms.length; spans.push(Math.max(...ms) - Math.min(...ms)); const lv = r.flow.lv.slice(g * 4, g * 4 + 4).reduce((a2, x) => a2 + x, 0) / 4; if (lv < -0.3) lo.push(m); else if (lv > 0.5) hi.push(m); }
      const f = r.bars.flat(); f.forEach((q, i) => { if (i) { steps++; if (Math.abs(q.midi - f[i - 1].midi) > 12) leaps++; } });
    }
    const avg = (a2) => a2.reduce((x, y) => x + y, 0) / a2.length;
    ok(lo.length > 5 && hi.length > 5 && Math.abs(avg(hi) - avg(lo)) < 2.5, `${text.slice(0, 12)} 잔잔 ${avg(lo).toFixed(1)} · 꼭대기 ${avg(hi).toFixed(1)}`);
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
      for (let cyc = 0; cyc < 40; cyc++) { // 40바퀴 (12-22: 15바퀴는 '뛴 뒤 반대로'가 61 ~ 69%로 흔들림, 80바퀴로 재면 66 ~ 69%)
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
// 양념 층 (12-19): 코드톤 줄 위에 얹는 층 — 도우미
const flat4 = (r) => { const f = []; r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: b * 4 + q.at, b }, q)))); return f.sort((a2, x) => a2.s - x.s); };
const pcOf = (m) => ((m % 12) + 12) % 12;
const isOnBeat = (x) => Math.abs(x - Math.round(x)) < 1e-9;
const shapeKind = (ms, t) => { // 꾸밈 음들(앞에서부터) → 목표 t: 반음 하나 · 반음 둘 · 감싸기 · 아니면 null
  const d = ms.map((m) => m - t);
  if (d.length === 1) return Math.abs(d[0]) === 1 ? 'one' : null;
  const [x, y] = d;
  if ((x === 2 && y === 1) || (x === -2 && y === -1)) return 'two';
  if ((x === 1 && y === -1) || (x === -1 && y === 1) || ([2, 3].includes(x) && y === -1) || ([-2, -3].includes(x) && y === 1)) return 'enc';
  return null;
};
const PROG4 = ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |', '| Bm7b5 E7 | Am6 | D7alt | Gmaj7 | C6 | G7sus4 | C | C |'];
test('양념을 위한 뼈대 (사용자: "오히려 양념을 위해서 코드톤 틀을 만드는?"): [사이 음] · [꾸밈]을 켜면 연주자가 코드톤 밖 음을 친 칸(코드톤으로 메우던 칸)만 양념으로 — 음 수 · 자리(리듬) · 닻 · 꾸밈 줄 · 다음 바퀴로 넘기는 것은 그대로 · 꾸밈이 먼저 · [코드톤]이 꺼져 있으면 사이 음 없음', () => {
  let sez = 0, barsN = 0;
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| C G | Am F | C G | F G |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |']) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) {
      const st = { c: null, p: null, o: null, b: null };
      for (let cyc = 0; cyc < 12; cyc++) {
        const o = (x) => ({ rng: rngOf(cyc * 3 + text.length), state: x, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 130 });
        const r0 = G.planCycle(bars, o(st.c)), rP = G.planCycle(bars, Object.assign(o(st.p), { pass: true })), rO = G.planCycle(bars, Object.assign(o(st.o), { orn: true })), rB = G.planCycle(bars, Object.assign(o(st.b), { pass: true, orn: true }));
        [rP, rO, rB].forEach((r) => ok(JSON.stringify(r.state) === JSON.stringify(r0.state), '다음 바퀴로 넘기는 것'));
        st.c = r0.state; st.p = rP.state; st.o = rO.state; st.b = rB.state;
        const f0 = flat4(r0);
        [[rP, 'pass'], [rO, 'orn'], [rB, null]].forEach(([r, only]) => {
          const fAll = flat4(r), f = fAll.filter((x) => !x.res); // 12-23 밤: [연주]는 버려졌던 16분 짝을 되살린다 (res) — 그 음만 더해진 자리
          if (only === 'orn') ok(fAll.every((x) => !x.res || x.orn), '[연주]를 끄면 되살린 음은 접근음뿐');
          ok(f.length === f0.length, '음 수 그대로 (되살린 음 말고)');
          f.forEach((x, k) => {
            const q = f0[k];
            ok(Math.abs(x.s - q.s) < 1e-9, '자리 그대로');
            if (x.srun) { ok(q.six || q.seq3, '스케일 걸음으로 바뀐 줄은 꾸밈 줄 자리에만'); ok(only !== 'orn', '[사이 음]을 켰을 때만'); return; } // 12-23 밤: [사이 음]을 켜면 빠른 줄의 달리는 음은 스케일 걸음으로 (자리 · 내려앉는 닻은 그대로)
            if (x.walk) { ok(q.ct && !q.six && !q.seq3, '스케일 걸음은 메우던 칸에만'); ok(only !== 'orn', '[연주]를 켰을 때만'); return; } // 12-23 밤: 닻 사이 채움 음을 스케일 걸음으로 (모든 코드에서)
            if (x.pass || x.orn) { ok(q.ct && !q.six && !q.seq3, '양념은 메우던 칸에만'); if (only) ok(only === 'pass' ? x.pass : x.orn, '켠 층만'); }
            else ok(x.midi === q.midi, '닻 · 메운 칸 그대로');
          });
        });
        const fO = flat4(rO), fB = flat4(rB), fP = flat4(rP);
        const cutQa = [rO, rB].some((r) => r.qa && r.qa.cut && r.qa.cut.length); // 판 검수(12-21)가 그 바퀴의 층에 토큰을 안 준 바퀴는 뺀다 (7화음 박 위 밖 음이 많으면 [꾸밈] · [사이 음]을 그 바퀴만 쉬게 한다 — 두 층을 다 켠 쪽만 걸릴 수 있다)
        if (!cutQa) fO.filter((x) => x.orn).forEach((x) => ok(fB.some((y) => y.orn && Math.abs(y.s - x.s) < 1e-9 && y.midi === x.midi), '꾸밈이 먼저 (사이 음을 켜도 그대로)'));
        fB.filter((x) => x.pass && !x.srun && !x.res).forEach((x) => { const y = fP.find((z) => z.pass && !z.res && Math.abs(z.s - x.s) < 1e-9); if (y) ok(y.midi === x.midi, '사이 음은 꾸밈을 켜도 같은 자리면 같은 높이'); }); // 되살린 음(res)은 앞뒤 음을 잇는 높이라 곁에 접근음이 붙으면 달라질 수 있다 // 꾸밈이 토큰을 먼저 써서 사이 음 자리는 달라질 수 있다
        sez += fB.filter((x) => (x.pass || x.orn) && !x.srun).length; barsN += bars.length;
      }
    }
  }
  ok(sez / barsN > 0.2, `양념 마디당 ${(sez / barsN).toFixed(2)}`);
  ok(!G.planCycle(barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |'), { rng: rngOf(1), pass: true }).bars.flat().some((q) => q.pass), '[코드톤]이 꺼져 있으면 사이 음 없음');
});
test('사이 음 (연주자의 꼴): 지나가는 음은 앞뒤 음이 다르면 그 사이 · 이웃음은 다음 음 곁 1 ~ 2반음 · 앞뒤 음과 다른 음 · 텐션과 같이 켜면 대부분 박 사이 · 1 ~ 2반음 걸음이 늘어난다', () => {
  let steps0 = 0, steps1 = 0, pairs0 = 0, pairs1 = 0, n = 0, off = 0; const kinds = {};
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) {
    const bars = barsOf(text);
    let s0 = null, s1 = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const o = (st) => ({ rng: rngOf(cyc + 77 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, ten: true, bpm: 130 });
      const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { pass: true }));
      s0 = r0.state; s1 = r1.state;
      const f0 = flat4(r0), f1 = flat4(r1);
      [[f0, 0], [f1, 1]].forEach(([f, k]) => f.forEach((q, j) => { const p0 = f[j - 1]; if (!p0 || q.s - p0.s > 1 + 1e-9) return; const st2 = Math.abs(q.midi - p0.midi) >= 1 && Math.abs(q.midi - p0.midi) <= 2; if (k) { pairs1++; if (st2) steps1++; } else { pairs0++; if (st2) steps0++; } }));
      for (let j = 0; j < f1.length; j++) {
        if (!f1[j].pass || f1[j].srun) continue; // 스케일 걸음으로 바뀐 빠른 줄은 따로 (아래 '빠른 줄을 [사이 음]과 엮기')
        let e = j; while (f1[e + 1] && f1[e + 1].pass && !f1[e + 1].srun) e++;
        const run = f1.slice(j, e + 1), A = f1[j - 1], B = f1[e + 1];
        ok(A && B && run[0].s - A.s <= 1 + 1e-9 && B.s - run[run.length - 1].s <= 1 + 1e-9, '앞뒤 음이 한 박 안');
        const seq = [A, ...run, B]; for (let k = 1; k < seq.length; k++) ok(seq[k].midi !== seq[k - 1].midi, '같은 음 잇따름');
        run.forEach((x) => { n++; kinds[x.passKind] = (kinds[x.passKind] || 0) + 1; if (Math.abs(x.s - Math.round(x.s)) > 1e-9) off++; });
        if (run.length === 1 && run[0].passKind === 'pass' && A.midi !== B.midi && !A.res && !B.res) ok(run[0].midi > Math.min(A.midi, B.midi) && run[0].midi < Math.max(A.midi, B.midi), `지나가는 음은 앞뒤 음 사이 ${A.midi} ${run[0].midi} ${B.midi}`); // 되살린 16분 음(res)은 이 층 뒤에 끼워 넣으니 앞뒤 음으로 안 친다 (12-23 밤: 천에 하나꼴로 닻과 지나가는 음 사이에 낀다)
        if (run.length === 1 && run[0].passKind === 'nb') ok(Math.abs(B.midi - run[0].midi) >= 1 && Math.abs(B.midi - run[0].midi) <= 2, '이웃음은 다음 음 곁');
        j = e;
      }
    }
  }
  ok(n > 40 && kinds.pass > 10 && kinds.nb > 5, '사이 음 ' + JSON.stringify(kinds));
  ok(off / n > 0.6, `박 사이 ${(100 * off / n).toFixed(0)}%`);
  ok(steps1 / pairs1 > steps0 / pairs0 + 0.02, `1 ~ 2반음 걸음 ${(100 * steps0 / pairs0).toFixed(0)}% → ${(100 * steps1 / pairs1).toFixed(0)}%`);
});

test('꾸밈 (연주자의 꼴): 연주자가 뛰어 와서 한 걸음으로 코드톤에 든 칸 · 쉰 뒤 못갖춘마디 → 꾸밈 다음 음은 코드톤(텐션 · 양념 아님) · 마지막 꾸밈 음과 1 ~ 2반음 · 두 칸이면 첫 음도 목표 둘레(4반음 안) · 들어가는 뜀은 7반음까지 · 꼴이 여러 가지', () => {
  const kinds = {}; let groups = 0, barsN = 0;
  for (const text of PROG4) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) for (const bpm of [120, 160]) {
      let st = null;
      for (let cyc = 0; cyc < 12; cyc++) {
        const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + bpm + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, orn: true, feel, bpm });
        st = r.state; barsN += bars.length;
        const f = flat4(r);
        for (let k = 0; k < f.length; k++) {
          if (!f[k].orn || (f[k - 1] && f[k - 1].orn)) continue;
          let j = k; while (f[j + 1] && f[j + 1].orn) j++;
          const grp = f.slice(k, j + 1), T = f[j + 1], pv = f[k - 1];
          ok(grp.length <= 2, '꾸밈은 한두 음');
          ok(T && !T.orn && !T.pass && !T.ten && T.s - grp[grp.length - 1].s <= 1 + 1e-9, '꾸밈 바로 뒤 목표');
          ok(chordAtNote4(bars, T, T.b).tones.some((t) => t.pc === pcOf(T.midi)), '목표는 코드톤');
          const dl = Math.abs(T.midi - grp[grp.length - 1].midi); ok(dl >= 1 && dl <= 2, `마지막 꾸밈 → 목표 ${dl}반음`);
          if (grp.length === 2) ok(Math.abs(grp[0].midi - T.midi) <= 4 && grp[0].midi !== grp[1].midi, '두 칸 꾸밈의 첫 음');
          if (pv && grp[0].s - pv.s <= 1 + 1e-9) ok(Math.abs(grp[0].midi - pv.midi) <= 7 && grp[0].midi !== pv.midi, '들어가는 뜀 7반음까지');
          kinds[grp[0].ornKind] = (kinds[grp[0].ornKind] || 0) + 1; groups++;
          k = j;
        }
      }
    }
  }
  ok(groups / barsN > 0.1, `꾸밈 마디당 ${(groups / barsN).toFixed(2)}`);
  ok(kinds.app > 10 && kinds.app2 > 3, '꼴 ' + JSON.stringify(kinds));
});
test('꾸밈 2판 + 사이 음: 목표 바로 앞 칸은 꾸밈이 먼저 (꾸밈 음 앞뒤엔 사이 음이 안 붙음) · 꾸밈은 사이 음을 켜고 꺼도 그대로 · 한 마디의 꾸밈 음 + 사이 음은 넷까지', () => {
  let passN = 0, ornN = 0;
  for (const text of PROG4.slice(0, 3)) {
    const bars = barsOf(text);
    for (const bpm of [120, 140]) {
      let s1 = null, s2 = null;
      for (let cyc = 0; cyc < 15; cyc++) {
        const o = (st) => ({ rng: rngOf(cyc * 5 + bpm + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, orn: true, bpm });
        const r1 = G.planCycle(bars, o(s1)), r2 = G.planCycle(bars, Object.assign(o(s2), { pass: true }));
        s1 = r1.state; s2 = r2.state;
        const f1 = flat4(r1), f2 = flat4(r2);
        f1.filter((x) => x.orn).forEach((x) => { ornN++; ok(f2.some((y) => y.orn && Math.abs(y.s - x.s) < 1e-9 && y.midi === x.midi), '꾸밈 그대로'); });
        const perBar = {};
        f2.forEach((x, k) => {
          if ((x.orn || x.pass) && !x.srun && !x.res) { perBar[x.b] = (perBar[x.b] || 0) + 1; ok(perBar[x.b] <= 4, '꾸밈 + 사이 음 넷까지'); }
          if (!x.pass) return;
          passN++;
          ok(!(f2[k - 1] && f2[k - 1].orn) && !(f2[k + 1] && f2[k + 1].orn), '꾸밈 앞뒤에 사이 음');
        });
      }
    }
  }
  ok(passN > 50 && ornN > 30, `사이 음 ${passN} · 꾸밈 음 ${ornN}`);
});
const FAMSC = { M: [0, 2, 4, 5, 7, 9, 11], d: [0, 2, 4, 5, 7, 9, 10], m: [0, 2, 3, 5, 7, 9, 10], h: [0, 1, 3, 5, 6, 8, 10], o: [0, 2, 3, 5, 6, 8, 9, 11], a: [0, 2, 4, 6, 8, 10], s: [0, 2, 4, 5, 7, 9, 10] };
const TENS4 = { M: [2, 6, 9], m: [2, 5, 9], d: [1, 2, 3, 6, 8, 9], h: [2, 5, 8], s: [2, 9], o: [2, 5, 8], a: [2, 6] };
test('텐션: 그 연주자가 박 위에 텐션을 친 자리(코드톤만 켜면 채우던 칸)에만 · 그 칸 스케일의 코드톤 밖 음 가운데 코드 종류마다 쓰는 텐션 · 앞뒤 음과 다른 음 · 켜고 꺼도 나머지는 그대로', () => {
  let tens = 0, onb = 0; const labs = {};
  for (const text of PROG4) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) {
      let s0 = null, s1 = null;
      for (let cyc = 0; cyc < 15; cyc++) {
        const o = (st) => ({ rng: rngOf(cyc * 7 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 140 });
        const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { ten: true }));
        ok(JSON.stringify(r0.state) === JSON.stringify(r1.state), '다음 바퀴로 넘기는 것');
        s0 = r0.state; s1 = r1.state;
        const f0 = flat4(r0), f1 = flat4(r1);
        ok(f0.length === f1.length, '음 수 그대로');
        f1.forEach((x, k) => {
          const q = f0[k];
          ok(Math.abs(q.s - x.s) < 1e-9, '자리 그대로');
          if (isOnBeat(x.s)) onb++;
          if (!x.ten) { ok(q.midi === x.midi, '텐션 말고는 그대로'); return; }
          tens++; labs[x.degree] = (labs[x.degree] || 0) + 1;
          ok(isOnBeat(x.s) && q.ct && !q.six && !q.seq3, '텐션은 박 위의 채운 칸에만');
          const ch = chordAtNote4(bars, x, x.b), rel = pcOf(x.midi - ch.rootPc), fam = G.famOf(ch);
          ok(!ch.tones.some((t) => t.pc === pcOf(x.midi)), '텐션은 코드톤 밖');
          ok(TENS4[fam].includes(rel) && FAMSC[fam].includes(rel), `${ch.symbol} 위 ${rel}반음 (${x.degree})`);
          if (f1[k - 1] && x.s - f1[k - 1].s <= 1) ok(f1[k - 1].midi !== x.midi, '앞 음과 같은 음');
          if (f1[k + 1] && f1[k + 1].s - x.s <= 1) ok(f1[k + 1].midi !== x.midi, '뒤 음과 같은 음');
        });
      }
    }
  }
  ok(tens / onb > 0.08 && tens / onb < 0.35, `박 위 음 가운데 텐션 ${(100 * tens / onb).toFixed(0)}% ${JSON.stringify(labs)}`);
  // 칸에 고른 스케일을 따른다: G7 믹솔리디안이면 9 · 13만, 얼터드면 ♭9 · ♯9 · ♯11 · ♭13만
  for (const [scale, want] of [[[7, 9, 11, 0, 2, 4, 5], [2, 9]], [[7, 8, 10, 11, 1, 3, 5], [1, 3, 6, 8]]]) {
    const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 |');
    bars.forEach((bar) => bar.cells.forEach((c) => { if (c.chord.symbol === 'G7') c.scale = scale; }));
    let st = null, n = 0;
    for (let cyc = 0; cyc < 25; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + 900), state: st, nextFirst: bars[0].cells[0].chord, ct: true, ten: true, bpm: 140 });
      st = r.state;
      flat4(r).forEach((x) => { if (!x.ten) return; const ch = chordAtNote4(bars, x, x.b); if (ch.symbol !== 'G7') return; n++; ok(want.includes(pcOf(x.midi - 7)), `G7 (${scale.join(',')}) 위 ${x.degree}`); });
    }
    ok(n > 3, 'G7 위 텐션 ' + n);
  }
  ok(!G.planCycle(barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |'), { rng: rngOf(1), ten: true }).bars.flat().some((q) => q.ten), '[코드톤]이 꺼져 있으면 텐션 없음');
});
test('층 따로: 텐션 · 꾸밈 · 사이 음을 다 켜도 연주자의 닻과 다음 바퀴로 넘기는 것은 그대로 · 텐션은 꾸밈 · 사이 음을 켜고 꺼도 그대로 · 꾸밈의 목표는 텐션이 아닌 코드톤', () => {
  for (const text of PROG4.slice(0, 3)) {
    const bars = barsOf(text);
    let s0 = null, s1 = null, s2 = null;
    for (let cyc = 0; cyc < 12; cyc++) {
      const o = (st) => ({ rng: rngOf(cyc * 3 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 130 });
      const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { ten: true })), r2 = G.planCycle(bars, Object.assign(o(s2), { ten: true, orn: true, pass: true }));
      ok(JSON.stringify(r0.state) === JSON.stringify(r2.state), '다음 바퀴로 넘기는 것');
      s0 = r0.state; s1 = r1.state; s2 = r2.state;
      const f0 = flat4(r0), f1 = flat4(r1), f2 = flat4(r2);
      f0.forEach((q) => { if (!q.ct) ok(f2.some((x) => Math.abs(x.s - q.s) < 1e-9 && x.midi === q.midi && !x.orn && !x.pass), '닻 그대로'); else if (q.six || q.seq3) ok(f2.some((x) => Math.abs(x.s - q.s) < 1e-9 && (x.srun || (x.midi === q.midi && !x.orn && !x.pass))), '꾸밈 줄은 그대로이거나 스케일 걸음으로'); });
      f1.filter((x) => x.ten).forEach((x) => ok(f2.some((y) => y.ten && Math.abs(y.s - x.s) < 1e-9 && y.midi === x.midi), '텐션 그대로'));
      f2.forEach((x, k) => { if (x.orn && !(f2[k + 1] && f2[k + 1].orn)) ok(f2[k + 1] && !f2[k + 1].ten && !f2[k + 1].pass, '꾸밈의 목표는 코드톤'); });
    }
  }
});

// 흐름 (12-19 밤): 코드톤 판
test('흐름 (판): 줄거리 · 구간을 미리 짜서 바퀴를 넘어 잇는다 — 구간은 네 마디 단위(쌓기는 여덟 마디부터) · 세기 −1 ~ 1 · 시간으로 재서 빠를수록 구간이 마디로 길다 · 줄거리가 여러 가지', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  const meanLen = {};
  for (const bpm of [100, 240]) {
    const lv = [], role = [], story = [];
    let st = null;
    for (let cyc = 0; cyc < 120; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc + bpm * 3), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm });
      st = r.state;
      ok(r.flow && r.flow.lv.length === bars.length, '바퀴마다 마디 수만큼');
      lv.push(...r.flow.lv); role.push(...r.flow.role); story.push(...r.flow.story);
    }
    lv.forEach((x) => ok(x >= -1 && x <= 1, '세기 ' + x));
    role.forEach((x) => ok(G.FLOW_ROLES[x], '구간 ' + x));
    const runs = []; let at = 0;
    for (let i = 1; i <= role.length; i++) if (i === role.length || role[i] !== role[i - 1] || story[i] !== story[i - 1]) { runs.push({ role: role[at], story: story[at], n: i - at, last: i === role.length }); at = i; }
    runs.forEach((x) => { if (x.last) return; ok(x.n % 4 === 0, `구간 ${x.role} ${x.n}마디`); if (x.role === 'build') ok(x.n >= 8, '쌓기 ' + x.n); ok(G.FLOW_STORIES.find((y) => y.id === x.story).parts.includes(x.role), '줄거리의 구간'); });
    ok(new Set(story).size >= 5, '줄거리 ' + [...new Set(story)].join(' '));
    meanLen[bpm] = runs.reduce((a2, x) => a2 + x.n, 0) / runs.length;
  }
  ok(meanLen[240] > meanLen[100] * 1.5, `구간 길이 100 BPM ${meanLen[100].toFixed(1)} · 240 BPM ${meanLen[240].toFixed(1)}마디`);
});
test('흐름: 코드톤 줄이 판의 세기를 따른다 — 세기와 마디 음 수가 같이 움직이고 · 꼭대기가 잔잔보다 1.5배 넘게 빽빽하고 · 16분 줄 · 셋잇단 시퀀스는 세기 −0.2 아래엔 없고 · 몰아친 마디 다음 내려앉는 마디도 남는다 · 같은 솔로 이어 가기 셋에 하나 넘게', () => {
  const lvs = [], cnt = [], byRole = {}; let land = 0, busy = 0, cont = 0, picks = 0;
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) {
    const bars = barsOf(text);
    let st = null, prev = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 7 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 130 });
      st = r.state;
      r.bars.forEach((ns, b) => {
        const lv = r.flow.lv[b], ro = r.flow.role[b];
        lvs.push(lv); cnt.push(ns.length); (byRole[ro] = byRole[ro] || []).push(ns.length);
        if (lv <= -0.2) ok(!ns.some((q) => q.six || q.seq3), `세기 ${lv}에 꾸밈 줄`);
        if (prev != null && prev >= 7) { busy++; if (ns.length <= 3) land++; }
        prev = ns.length;
      });
      r.plan.forEach((p, b) => { if (!p) return; picks++; const q = r.plan[b - 1]; if (q && q.s === p.s && q.b === p.b - 1) cont++; });
    }
  }
  const avg = (a2) => a2.reduce((x, y) => x + y, 0) / a2.length, n = lvs.length, mx = avg(lvs), my = avg(cnt);
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (lvs[i] - mx) * (cnt[i] - my); sxx += (lvs[i] - mx) ** 2; syy += (cnt[i] - my) ** 2; }
  const corr = sxy / Math.sqrt(sxx * syy);
  ok(corr > 0.35, '세기 ↔ 마디 음 수 상관 ' + corr.toFixed(2));
  ok(avg(byRole.peak) > 1.5 * avg(byRole.calm), `꼭대기 ${avg(byRole.peak).toFixed(1)}음 · 잔잔 ${avg(byRole.calm).toFixed(1)}음`);
  ok(land / busy > 0.08, `몰아친 마디 다음 내려앉기 ${(100 * land / busy).toFixed(0)}%`);
  ok(cont / picks > 1 / 3, `같은 솔로 이어 가기 ${cont}/${picks}`);
});

/* '양념 토큰' 시험은 12-23 밤에 뺌: 토큰을 걷어냈다 ([코드톤]은 느린 타겟음만, 그 사이는 전부 [연주] — 아래 '단계' 시험). 지우기 전 시험은 git (6dafbcd) */

// 기능 · 정석 (12-19 밤): "토닉 서브도미넌트 도미넌트 챙겼을까?" · "아직도 우리는 정석연주에도 한참모자라거든"
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
test('기능 가리기: 키에서 본 근음 · 코드 갈래로 T · S · D · d (ii-V-I · 백도어 · 트라이톤 서브 · 팝의 V 3화음 · 마이너 · 블루스) · 책에 코드마다 기능, 솔로마다 스타일', () => {
  const lab = (names, key) => withFn(barsOf('| ' + names.join(' | ') + ' |'), key).map((b) => b.cells[0].fn).join(' ');
  ok(lab(['Dm7', 'G7', 'Cmaj7', 'Am7', 'Fmaj7', 'Bb7', 'Db7', 'Cmaj7'], { pc: 0, mode: 'major' }) === 'S D T T S S D T', 'C 메이저 ' + lab(['Dm7', 'G7', 'Cmaj7', 'Am7', 'Fmaj7', 'Bb7', 'Db7', 'Cmaj7'], { pc: 0, mode: 'major' }));
  ok(lab(['C', 'G', 'Am', 'F'], { pc: 0, mode: 'major' }) === 'T D T S', '팝 3화음');
  ok(lab(['Dm7b5', 'G7', 'Cm6', 'Fm7'], { pc: 0, mode: 'minor' }) === 'S D T S', 'C 마이너');
  ok(G.funcOf(9, 'd', 'major') === 'd' && G.funcOf(6, 'o', 'major') === 'd' && G.funcOf(null, 'M', 'major') === 'x', '2차 도미넌트 · 모름');
  const B = G.ctBook(), fns = {}, sts = {};
  B.d.solos.forEach((so, si) => { sts[so.st] = (sts[so.st] || 0) + 1; B.info[si].forEach((inf) => { if (inf) inf.chords.forEach((c) => { fns[c.fn] = (fns[c.fn] || 0) + 1; }); }); });
  ok(fns.T > 5000 && fns.S > 3000 && fns.D > 3000 && fns.d > 2000, '책의 기능 ' + JSON.stringify(fns));
  ok(sts.P > 100 && sts.S > 50 && sts.C > 30, '책의 스타일 ' + JSON.stringify(sts));
});
test('기능이 맞는 마디를 빌린다 (고른 마디의 기능이 맞는 몫 80% 넘게) · 정석 쪽 연주자 (포스트밥 · 퓨전 마디는 20% 아래, 책에선 35%) · 기능의 숨: 토닉은 도미넌트보다 덜 치고 더 쉰다', () => {
  const B = G.ctBook(); let match = 0, known = 0, pf = 0, picks = 0; const S = {};
  for (const sd of [0, 500, 1000, 1500, 2000, 2500]) for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7 |', '| C G | Am F | C G | F G | Am Em | F C | Dm G | C |']) { // 여섯 벌 (12-23 밤: 두 벌로는 박당 음 차이가 0.08 ~ 0.13, 쉼 차이가 3 ~ 4%p로 흔들려 문턱(0.1 · 3%p)에 걸렸다 났다 했다. 여섯 벌로 재면 토닉 1.33 ~ 1.35음 · 쉼 20% / 도미넌트 1.45음 · 쉼 16%) · 그 전 두 벌 (12-22: 한 벌 40바퀴로는 토닉 · 도미넌트 쉼 차이가 2 ~ 5%p로 흔들렸다. 실제 책 ♩110 ~ 150: 토닉 쉼 27.1% · 도미넌트 20.4%)
    const bars = withFn(barsOf(text), { pc: 0, mode: 'major' });
    let st = null;
    for (let cyc = 0; cyc < 40; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + text.length + sd), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 130 });
      st = r.state;
      r.plan.forEach((p, b) => { if (!p) return; picks++; const so = B.d.solos[p.s]; if (so.st === 'P' || so.st === 'F') pf++; B.info[p.s][p.b].chords.forEach((x, i) => { const t = bars[b].cells[i]; if (!t || x.fn === 'x' || t.fn === 'x') return; known++; if (x.fn === t.fn || /^(Dd|dD)$/.test(x.fn + t.fn)) match++; }); });
      bars.forEach((bar, b) => bar.cells.forEach((cell) => { const f = cell.fn === 'd' ? 'D' : cell.fn; if (f !== 'T' && f !== 'D') return; const a = cell.start, e = cell.start + cell.beats, ns = r.bars[b].filter((q) => q.at >= a - 1e-9 && q.at < e - 1e-9 && !q.ant); const x = (S[f] = S[f] || { beats: 0, notes: 0, on: 0 }); x.beats += cell.beats; x.notes += ns.length; for (let t = Math.ceil(a); t < e; t++) if (ns.some((q) => q.at >= t - 1e-9 && q.at < t + 1 - 1e-9)) x.on++; }));
    }
  }
  ok(match / known > 0.8, `기능이 맞는 몫 ${(100 * match / known).toFixed(0)}%`);
  ok(pf / picks < 0.2, `포스트밥 · 퓨전 마디 ${(100 * pf / picks).toFixed(0)}%`);
  const dens = (f) => S[f].notes / S[f].beats, rest = (f) => (S[f].beats - S[f].on) / S[f].beats;
  ok(dens('T') < dens('D') - 0.07 && rest('T') > rest('D') + 0.025, `토닉 박당 ${dens('T').toFixed(2)}음 · 쉼 ${(100 * rest('T')).toFixed(0)}% / 도미넌트 ${dens('D').toFixed(2)}음 · 쉼 ${(100 * rest('D')).toFixed(0)}%`);
});

// 싱코페이션 (12-19 밤): "1번에서 거기에 리듬강화로 싱코페이션같은같은걸 더 공부해서 재미를 더해줘도 좋을것같아"
test('싱코페이션 (12-23 밤 다시 정함, 사용자: "엇박으로 튄다가 맞는것같아 약간 연주하다가 절은느낌으로 하는게 있거든? 자신없는 그루브"): 뼈대는 스트레이트도 8분 칸 — 16분 엇박(e · a)이 16분 줄 말고는 없다 · 8분 당김은 그대로 (5% 넘게) · 쉰 뒤 문장을 엇박에서 여는 몫 42% 넘게 · [연주]를 켜면 16분은 앞뒤가 이어진 짝으로만 (혼자 튀는 16분 엇박 없음) · 예전 규칙(16분 엇박 칸)을 켜면 혼자 튀는 것이 생긴다', () => {
  const run = (feel, bpm, more) => {
    let notes = 0, ea = 0, lone = 0, push = 0, starts = 0, off = 0;
    for (const text of ['| C G | Am F | C G | F G | Am Em | F C | Dm G | C |', '| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |']) {
      const bars = barsOf(text);
      let st = null;
      for (let cyc = 0; cyc < 30; cyc++) {
        const r = G.planCycle(bars, Object.assign({ rng: rngOf(cyc * 13 + bpm + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm }, more));
        st = r.state;
        const on = []; r.bars.forEach((ns, b) => ns.forEach((q) => { if (!q.six && !q.fill) on.push(Math.round((b * 4 + q.at) * 12)); }));
        on.sort((x, y) => x - y);
        const perBeat = {}; on.forEach((t) => { const k = Math.floor(t / 12); perBeat[k] = (perBeat[k] || 0) + 1; });
        on.forEach((t, i) => { notes++; const f = t % 12, nx = on[i + 1], pv = on[i - 1]; if (f === 3 || f === 9) { ea++; ok(perBeat[Math.floor(t / 12)] <= 3, '16분 박은 셋까지'); if (!(nx != null && nx - t <= 3) && !(pv != null && t - pv <= 3)) lone++; } if (f && nx != null && nx > t - f + 12) push++; if (pv == null || t - pv > 12) { starts++; if (f) off++; } });
      }
    }
    return { ea: ea / notes, lone, push: push / notes, off: off / starts };
  };
  const st = run('straight', 110, {}), sw = run('swing', 130, {}), play = run('straight', 110, { orn: true, pass: true, ten: true, pent: true });
  ok(st.ea === 0 && st.push > 0.05, `스트레이트 110 뼈대: e · a ${(100 * st.ea).toFixed(0)}% · 당김 ${(100 * st.push).toFixed(0)}%`);
  ok(sw.ea < 0.1, `스윙 130: e · a ${(100 * sw.ea).toFixed(0)}% (16분 줄 말고)`);
  ok(st.off > 0.42 && sw.off > 0.42, `엇박에서 문장 시작: 스트레이트 ${(100 * st.off).toFixed(0)}% · 스윙 ${(100 * sw.off).toFixed(0)}%`);
  ok(play.ea > 0.01 && play.ea < 0.15 && play.lone === 0, `[연주] 스트레이트 110: e · a ${(100 * play.ea).toFixed(0)}% · 혼자 튀는 것 ${play.lone}`);
  G.setSix16(true); const old = run('straight', 110, {}); G.setSix16(false);
  ok(old.ea > 0.1 && old.lone > 20, `예전 규칙: e · a ${(100 * old.ea).toFixed(0)}% · 혼자 튀는 것 ${old.lone}`);
});

// 기타 필인 (12-19 밤): "우린 기타친구니까 다른 반주악기가 필인을 주지 않는다고 가정하면 / 우리끼리라도 챙겨야해"
test('필인: 흐름이 고조되는 경계 · 곡 한 바퀴 끝에서 코드톤 시퀀스로 이어져 다음 구간 첫 박에 내려앉는다 (바퀴를 넘으면 다음 바퀴 첫 박에) · 필인끼리 네 마디 넘게 떨어짐 · 올라가는 필인은 올라간다 · 꺼져 있으면 없음 · 양념 · 텐션을 켜고 꺼도 필인 · 다음 바퀴로 넘기는 것은 그대로', () => {
  let fills = 0, barsN = 0, landN = 0, landOk = 0, ups = 0, upOk = 0; const kinds = {};
  for (const [text, feel, bpm] of [['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', 'swing', 140], ['| C G | Am F | C G | F G |', 'straight', 110], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 'swing', 200]]) {
    const bars = barsOf(text);
    let s0 = null, s1 = null, prevLand = null, lastFillAbs = -99, abs0 = 0;
    for (let cyc = 0; cyc < 30; cyc++) {
      const o = (st) => ({ rng: rngOf(cyc * 7 + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm, fill: true });
      const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { orn: true, pass: true, ten: true }));
      ok(JSON.stringify(r0.state) === JSON.stringify(r1.state), '다음 바퀴로 넘기는 것');
      const f0 = flat4(r0), f1 = flat4(r1);
      { const spans = (f) => { const o2 = []; f.forEach((x, i) => { if (!x.fill) return; if (!(f[i - 1] && f[i - 1].fill)) o2.push([x.s, 0]); o2[o2.length - 1][1] = Math.round((x.s + x.dur) * 1000) / 1000; }); return JSON.stringify(o2); }; ok(spans(f0) === spans(f1), '[연주]를 켜도 필인의 자리(시작 · 끝)는 그대로 — 음은 스케일 시퀀스로 바뀐다 (12-23 밤)'); }
      if (prevLand != null) { landN++; if (f0[0] && f0[0].s < 1e-9 && f0[0].midi === prevLand) landOk++; }
      prevLand = r0.state.land ? r0.state.land.midi : null;
      s0 = r0.state; s1 = r1.state; barsN += bars.length;
      for (let k = 0; k < f0.length; k++) {
        if (!f0[k].fill || (f0[k - 1] && f0[k - 1].fill)) continue;
        let j = k; while (f0[j + 1] && f0[j + 1].fill) j++;
        const run = f0.slice(k, j + 1), T = f0[j + 1], kind = run[0].fill;
        fills++; kinds[kind] = (kinds[kind] || 0) + 1;
        run.forEach((x) => ok(chordAtNote4(bars, x, x.b).tones.some((t) => t.pc === pcOf(x.midi)), '필인은 코드톤'));
        for (let i = 1; i < run.length; i++) ok(run[i].s - run[i - 1].s <= 0.5 + 1e-9 && run[i].midi !== run[i - 1].midi, '이어지는 문장');
        const nextBeat = Math.floor(run[run.length - 1].s + 1e-9) + 1;
        if (T) ok(Math.abs(T.s - nextBeat) < 1e-9, `다음 구간 첫 박에 내려앉기 ${T.s} / ${nextBeat}`); else ok(nextBeat === bars.length * 4 && r0.state.land, '바퀴 끝 필인은 다음 바퀴 첫 박으로');
        if (kind === 'up') { ups++; const last = T ? T.midi : r0.state.land.midi; if (last > run[0].midi) upOk++; }
        const bar = abs0 + run[0].b; ok(bar - lastFillAbs >= 5, '필인끼리 네 마디 넘게'); lastFillAbs = bar;
        k = j;
      }
      abs0 += bars.length;
    }
  }
  ok(fills >= 8 && barsN / fills > 8 && barsN / fills < 80, `필인 ${fills}번 · ${(barsN / fills).toFixed(1)}마디에 하나 ${JSON.stringify(kinds)}`);
  ok(landN >= 3 && landOk / landN >= 0.8, `바퀴 넘어 내려앉기 ${landOk}/${landN}`);
  ok(ups >= 3 && upOk / ups > 0.8, `올라가는 필인 ${upOk}/${ups}`);
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  let st = null; for (let cyc = 0; cyc < 10; cyc++) { const r = G.planCycle(bars, { rng: rngOf(cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140 }); st = r.state; ok(!r.bars.flat().some((q) => q.fill), '[필인]이 꺼져 있으면 없음'); }
});

// 셈여림 (12-19 밤): "셈여림부터 좋다 셈여림 하고 푸시하고 끝내줘"
test('셈여림: 음마다 세기(dB, ±4.5 안) · 문장 꼭대기가 가운데보다 1dB 넘게 세고 끝은 가운데보다 여림 · 짧은 음은 보통 음보다 여림 · 정박은 셋잇단 · 16분 안쪽보다 셈 · 뼈대(코드톤 끔)에도 · 같은 씨앗이면 같은 세기', () => {
  const cat = {}; const add = (k, v) => { (cat[k] = cat[k] || []).push(v); };
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let st = null;
  for (let cyc = 0; cyc < 40; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 3), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, orn: true, pass: true, ten: true });
    st = r.state;
    const f = flat4(r);
    f.forEach((q) => { ok(typeof q.vel === 'number' && q.vel >= -4.5 && q.vel <= 4.5, '세기 ' + q.vel); add(q.dur < 0.45 ? 'short' : q.dur < 0.95 ? 'mid' : 'long', q.vel); const fr = q.s % 1; add(fr < 1e-6 ? 'on' : Math.abs(fr - 0.5) < 1e-6 ? 'and' : 'inner', q.vel); });
    let a = 0; while (a < f.length) { let e = a; while (e + 1 < f.length && f[e + 1].s - f[e].s <= 1 + 1e-9) e++; let hi = a; for (let i = a; i <= e; i++) if (f[i].midi > f[hi].midi) hi = i; if (e - a >= 2) for (let i = a; i <= e; i++) add(i === hi ? 'peak' : i === e ? 'end' : i === a ? 'first' : 'middle', f[i].vel); a = e + 1; }
  }
  const avg = (k) => cat[k].reduce((x, y) => x + y, 0) / cat[k].length;
  ok(avg('peak') > avg('middle') + 1 && avg('end') < avg('middle'), `꼭대기 ${avg('peak').toFixed(1)} · 가운데 ${avg('middle').toFixed(1)} · 끝 ${avg('end').toFixed(1)}`);
  ok(avg('short') < avg('mid'), `짧은 음 ${avg('short').toFixed(1)} · 보통 음 ${avg('mid').toFixed(1)}`);
  ok(avg('on') > avg('inner'), `정박 ${avg('on').toFixed(1)} · 안쪽 ${avg('inner').toFixed(1)}`);
  const sk = G.planCycle(bars, { rng: rngOf(1), nextFirst: bars[0].cells[0].chord, orn: true });
  ok(sk.bars.flat().every((q) => typeof q.vel === 'number'), '뼈대에도 세기');
  const r1 = G.planCycle(bars, { rng: rngOf(7), nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140 }), r2 = G.planCycle(bars, { rng: rngOf(7), nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140 });
  ok(JSON.stringify(r1.bars) === JSON.stringify(r2.bars), '같은 씨앗이면 같은 줄 · 세기');
});

test('길게 이어 가기 (사용자: "딱 두마디만 하고 끊겨서 아 이래서 3마디가 4마디가 필요하겠구나가 들리기도 했어"): 한 연주자를 맞는 동안 최대 4마디 · 끄면 예전 그대로 · 코드톤만', () => {
  const runs = { true: [], false: [] };
  for (const [text, kpc] of [['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', 0], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 5]]) {
    const bars = withFn(barsOf(text), { pc: kpc, mode: 'major' });
    for (const two of [true, false]) {
      let state = null, prev = null, run = 0;
      for (let cyc = 0; cyc < 15; cyc++) {
        const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + text.length), state, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'swing', bpm: 140, two });
        state = r.state;
        r.bars.forEach((notes, b) => {
          const a = notes.find((q) => q.src != null);
          if (!a) return;
          if (prev === a.src) run++; else { if (run) runs[two].push(run); run = 1; prev = a.src; }
          // 앞당긴 음은 바로 다음에 시작하는 코드 (셋잇단 자리에서 앞당기기도)
          if (two) notes.forEach((q) => { if (q.orn || q.pass || q.ten || q.ct) return; const abs = b * 8 + q.at * 2, st2 = startsOf(bars); let ch = st2[0].chord; st2.forEach((x) => { if (x.abs <= abs + 1e-9) ch = x.chord; }); if (q.ant) { const nx = st2.find((x) => x.abs > abs + 1e-9); ch = nx ? nx.chord : bars[0].cells[0].chord; } ok(ch.tones.some((t) => t.pc === mod12(q.midi)), '코드톤만 ' + q.midi); });
        });
      }
    }
  }
  const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  ok(avg(runs.true) > 2.2, '길게: 한 연주자 평균 ' + avg(runs.true).toFixed(2) + '마디');
  ok(runs.true.some((x) => x >= 4), '4마디까지 이어 가기도');
  ok(avg(runs.false) < avg(runs.true) - 0.4, '끄면 예전처럼 짧게 ' + avg(runs.false).toFixed(2));
});

test('[사이 음] 안의 펜타 · 시퀀스 세트 (사용자: "경과음같은거로,양념쪼긍로" · "4화음에서는 안쓴다고보자" · "연음 시퀀스를 잘 배치할 수 있는 뼈대"): 경과음은 연주자가 코드톤 밖 음을 친 칸만 · 그 코드 근음에서 쌓은 펜타 음 · 같은 음 잇따름 없음 · 7도 화음 곡은 리듬 그대로 · 3화음 마디엔 시퀀스 세트 ("도레미 레미파 미파솔 … 막 세트로": 스케일 · 펜타 사다리 · 끝나면 코드톤 닻)', () => {
  const PM = (x) => [0, 2, 4, 7, 9].map((k) => (x + k) % 12);
  let pn = 0, nonct = 0, seqN = 0;
  for (const [text, kpc] of [['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', 0], ['| C G | Am F | C G | F G | Am Em | F C | Dm G | C |', 0], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 5]]) {
    const bars = withFn(barsOf(text), { pc: kpc, mode: 'major' });
    let s1 = null, s2 = null;
    for (let cyc = 0; cyc < 40; cyc++) { // 40바퀴 (12-22: 15바퀴는 펜타 경과음이 서너 개뿐이라 다른 데를 고칠 때마다 문턱을 낮췄다)
      const o = (st, pent) => ({ rng: rngOf(cyc * 11 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'swing', bpm: 120, two: true, pent });
      const on = G.planCycle(bars, o(s1, true)), off = G.planCycle(bars, o(s2, false));
      s1 = on.state; s2 = off.state;
      const triadSong = bars.some((bar) => bar.cells.some((c) => c.chord.tones.length === 3));
      if (!triadSong) ok(JSON.stringify(on.bars.map((ns) => ns.map((q) => q.at))) === JSON.stringify(off.bars.map((ns) => ns.map((q) => q.at))), '7도 화음 곡은 리듬 · 음 수 그대로');
      const flat = on.bars.flatMap((ns, b) => ns.map((q) => Object.assign({ b }, q)));
      // 펜타 시퀀스 (3화음 마디의 꾸밈 줄): 그 코드 근음 펜타 음 · 시퀀스가 끝나면 다음 음은 코드톤(닻)
      flat.forEach((q, i) => {
        if (!q.pentSeq) return;
        seqN++;
        const abs = q.b * 8 + q.at * 2, st2 = startsOf(bars); let ch = st2[0].chord; st2.forEach((x) => { if (x.abs <= abs + 1e-9) ch = x.chord; });
        ok(ch.tones.length === 3, '펜타 시퀀스는 3화음에서만');
        const minor = ch.tones.some((t) => mod12(t.pc - ch.rootPc) === 3), P = minor ? PM(ch.rootPc + 3) : PM(ch.rootPc);
        const SC = (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod12(x + ch.rootPc)); // 세트는 스케일 사다리가 기본 (시험엔 칸 스케일이 없어서 그 코드 근음의 스케일)
        const nxCh = (() => { const nx2 = flat.slice(i + 1).find((x) => !x.pentSeq); if (!nx2) return null; const a2 = nx2.b * 8 + nx2.at * 2; let c2 = st2[0].chord; st2.forEach((x) => { if (x.abs <= a2 + 1e-9) c2 = x.chord; }); return c2; })();
        const SC2 = nxCh ? ((nxCh.tones.some((t) => mod12(t.pc - nxCh.rootPc) === 3) ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod12(x + nxCh.rootPc))) : [];
        ok(P.includes(mod12(q.midi)) || SC.includes(mod12(q.midi)) || SC2.includes(mod12(q.midi)), '펜타 · 스케일 사다리 음 ' + q.midi + ' ' + ch.symbol);
        const nx = flat[i + 1];
        if (nx && !nx.pentSeq) { const abs2 = nx.b * 8 + nx.at * 2; let ch2 = st2[0].chord; st2.forEach((x) => { if (x.abs <= abs2 + 1e-9) ch2 = x.chord; }); if (!nx.orn && !nx.pass && !nx.pent && !nx.ten) ok(ch2.tones.some((t) => t.pc === mod12(nx.midi)), '시퀀스 뒤 닻은 코드톤'); }
      });
      flat.forEach((q, i) => {
        if (!q.pent) return;
        pn++;
        const abs = q.b * 8 + q.at * 2, st2 = startsOf(bars); let ch = st2[0].chord; st2.forEach((x) => { if (x.abs <= abs + 1e-9) ch = x.chord; });
        const r = ch.rootPc, all = new Set([...PM(r), ...PM(r + 7), ...PM(r + 2), ...PM(r + 3), ...PM(r + 5), ...PM(r + 10), ...PM(r + 6)]);
        ok(all.has(mod12(q.midi)), '그 코드의 펜타 음 ' + q.midi + ' ' + ch.symbol);
        if (!ch.tones.some((t) => t.pc === mod12(q.midi))) nonct++;
        const pv = flat[i - 1], nx = flat[i + 1];
        ok(!pv || pv.midi !== q.midi, '앞 음과 같은 음');
        ok(!nx || nx.midi !== q.midi, '다음 음과 같은 음');
      });
    }
  }
  ok(pn > 3, '펜타 경과음이 나온다 ' + pn); // 12-20: 3화음 마디에 펜타 시퀀스가 토큰을 먼저 써서 경과음은 줄었다 · 12-21: 동기 굴리기로 앞뒤 닻 모양이 바뀌어 경과음 자리가 2할쯤 줄었다 (이 시험 11 → 7) · 12-21 밤: 판 검수가 바퀴마다 주사위를 새로 뽑아 4 ~ 10 사이를 오감
  ok(nonct / pn > 0.7, '대부분 코드톤 밖 펜타 음 (2 · 6도 · 4도) ' + nonct + '/' + pn);
  ok(seqN > 20, '3화음 곡에 펜타 시퀀스 ' + seqN);
});

test('단순한 곡의 3화음 닻은 그 코드의 펜타 기둥 (사용자: "이게 토닉의 닻인것 같기도하고" ·  "한키에서 끝나는 간단한 진행이라고 하면 닻을 펜타토닉으로 이동해야겠어" · "재즈쪽은 건드리지말고"): 키의 솔라도레 · 키 밖 코드가 많은 곡 · 4화음 곡은 그대로 · [사이 음]을 꺼도 그대로', () => {
  // 12-20 오후: 닻은 그 코드의 기둥 (메이저 3화음은 근음의 솔라도레, 마이너는 나란한 메이저의 것, 키 안 음만)
  const K = { pc: 0, mode: 'major' }, KS = [0, 2, 4, 5, 7, 9, 11], coreOf = (ch) => { const r = ch.rootPc + (ch.tones.some((t) => mod12(t.pc - ch.rootPc) === 3) ? 3 : 0); return [7, 9, 0, 2].map((x) => mod12(r + x)).filter((pc) => KS.includes(pc)); };
  const run = (text, pass) => {
    const bars = withFn(barsOf(text), K); bars.forEach((b) => b.cells.forEach((c) => { c.scale = [0, 2, 4, 5, 7, 9, 11]; }));
    let st = null, on = 0, onCore = 0, moved = 0, ends = 0, endsT = 0; const all = [];
    for (let cyc = 0; cyc < 120; cyc++) { // 12-21 밤: 15바퀴는 주사위에 따라 끈 쪽 1도 끝이 28 ~ 42%로 흔들려서 40바퀴 → 12-22: 40바퀴도 +4 ~ +13점으로 흔들려서 120바퀴 (160바퀴: 31 → 45%)
      const r = G.planCycle(bars, { rng: rngOf(cyc * 9 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'straight', bpm: 110, two: true, pass, pent: pass, key: K });
      st = r.state;
      r.bars.forEach((ns, b) => ns.forEach((q) => { if (q.core) moved++; if (Math.abs(q.at - Math.round(q.at)) < 1e-6 && !q.pentSeq) { on++; if (coreOf(chordOfNote(bars, q, b)).includes(mod12(q.midi))) onCore++; } }));
      r.bars.forEach((ns, b) => ns.forEach((q) => all.push(Object.assign({ abs: (cyc * bars.length + b) * 4 + q.at }, q))));
    }
    all.forEach((q, i) => { const nx = all[i + 1]; if (all.some((x) => x.pe) ? q.pe : !nx || nx.abs - (q.abs + q.dur) >= 1 - 1e-6) { ends++; if (mod12(q.midi) === 0) endsT++; } }); // 문장 끝 = 설계도의 문장 끝 음(pe, 12-22: 기타 쪽 숨은 짧아서 한 박 넘는 쉼만 세면 대부분 안 보임) · 바퀴를 넘어 이어서 본다 (12-22 문장 설계도: 문장이 바퀴를 넘어 이어져서, 바퀴마다 끝 음을 문장 끝으로 세면 흐려짐)
    return { share: onCore / on, moved, home: endsT / Math.max(1, ends) };
  };
  const simple = run('| C | G | Am | F |', true), off = run('| C | G | Am | F |', false), nondia = run('| C | E7 | Am | F | C | A7 | Dm | G |', true), jazz = run('| Dm7 | G7 | Cmaj7 | Cmaj7 |', true);
  G.setPop(false, false); const old = run('| C | G | Am | F |', true), oldOff = run('| C | G | Am | F |', false); G.setPop(true, true); // 12-20의 규칙 (타겟음까지 옮김 · 1도 끝맺음은 [사이 음]에서만)
  console.log(`      (기둥: 옮긴 음 ${simple.moved} ↔ 12-20 규칙 ${old.moved} · 박 위 기둥 ${(100 * simple.share).toFixed(0)} ↔ ${(100 * old.share).toFixed(0)}% · 문장 끝 1도 끔 ${(100 * off.home).toFixed(0)} · 켬 ${(100 * simple.home).toFixed(0)} ↔ 12-20 끔 ${(100 * oldOff.home).toFixed(0)} · 켬 ${(100 * old.home).toFixed(0)}%)`);
  ok(simple.moved > 5 && simple.share > 0.6, `단순한 곡 박 위 그 코드의 기둥 ${(100 * simple.share).toFixed(0)}% · 옮긴 음 ${simple.moved}`);
  ok(simple.moved < old.moved * 0.7, `타겟음은 두고 그 사이의 닻만 (12-23 밤): 옮긴 음 ${simple.moved} ↔ 12-20 규칙 ${old.moved}`);
  ok(off.moved === 0, '[연주]를 끄면 안 옮김');
  ok(off.home > oldOff.home + 0.1 && Math.abs(simple.home - off.home) < 0.12, `문장 끝을 1도로 — 뼈대에서 (12-23 밤: [코드톤]만 켜도): 끔 ${(100 * off.home).toFixed(0)} · 켬 ${(100 * simple.home).toFixed(0)}% (12-20 규칙의 끔 ${(100 * oldOff.home).toFixed(0)}%)`);
  ok(nondia.moved === 0, '키 밖 코드가 많은 곡은 그대로');
  ok(jazz.moved === 0, '4화음 곡은 그대로');
});

test('단순한 곡의 문장 끝맺음 (사용자: "문장 끝맺음짓기 이런걸 좀 더 강화해야겠다"): 1도 끝음 앞을 스케일로 내려오고 (2-1 · 3-2-1) · 끝음은 길게 · 뒤는 쉼 · 재즈 곡은 안 건드림', () => {
  const K = { pc: 0, mode: 'major' }, KS = [0, 2, 4, 5, 7, 9, 11];
  const run = (text) => {
    const bars = withFn(barsOf(text), K); bars.forEach((b) => b.cells.forEach((c) => { c.scale = KS; }));
    let st = null, home = 0, cad = 0, long = 0, stepOk = 0, cadN = 0;
    for (let cyc = 0; cyc < 45; cyc++) { // 45바퀴 (12-22 문장 설계도: 문장이 길어져 문장 끝이 줄어서 15바퀴로는 1도 끝음이 열 개 남짓)
      const r = G.planCycle(bars, { rng: rngOf(cyc * 13 + 5), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'straight', bpm: 100, two: true, pass: true, pent: true, key: K });
      st = r.state;
      const f = r.bars.flatMap((ns, b) => ns.map((q) => Object.assign({ abs: b * 4 + q.at }, q)));
      f.forEach((q, i) => {
        if (q.cad) { cadN++; const nx = f[i + 1]; if (nx && (nx.cad || nx.home) && q.midi > nx.midi && q.midi - nx.midi <= 2 && KS.includes(mod12(q.midi))) stepOk++; }
        if (!q.home) return;
        home++; if (f[i - 1] && f[i - 1].cad) cad++;
        const nx = f[i + 1]; if (q.dur >= 1.5 - 1e-6) long++;
        ok(!nx || nx.abs - (q.abs + q.dur) >= 0.5 - 1e-6, '끝음 뒤는 쉼 (반 박 넘게)');
      });
    }
    return { home, cad, long, stepOk, cadN };
  };
  const s1 = run('| C | G | Am | F |'), jz = run('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  ok(s1.home > 12 && s1.cad / s1.home > 0.08, `1도 끝음 앞을 스케일로 ${s1.cad}/${s1.home}`); // 12-21: 동기 굴리기로 말 끝 자리가 조금 바뀌어 1도 끝맺음 수가 16 → 15 (기준 15 → 12) · 12-23 밤: 내려오기는 타겟음이 아닌 음에만 (타겟음은 세 단계가 같게) — 끝 음 앞이 타겟음이면 그대로라 셋에 하나 → 여섯에 하나쯤
  ok(s1.stepOk === s1.cadN, `내려오는 걸음은 키 안 한두 반음 ${s1.stepOk}/${s1.cadN}`);
  ok(s1.long / s1.home > 0.3, `끝음 한 박 반 넘게 (다음 코드와 부딪히면 바뀌는 자리에서 놓음) ${s1.long}/${s1.home}`);
  ok(jz.cadN === 0 && jz.home === 0, '재즈 곡은 그대로');
});

test('[블루노트] · [모달 인터체인지] 키 밖 색 (처음 [변주] 하나 → 둘로 나눔, 사용자: "키가 하나인걸 오히려 다양하게 하려고 색을 넣는생각인거지"): 키 하나인 곡에만 · b3 → 3 · b5 · b6 → 5 · b7 → 6, 늘 다음 음으로 반음 · 온음 풀림 · 리듬 자리 그대로 · 재즈 곡은 그대로', () => {
  const K = { pc: 0, mode: 'major' }, KS = [0, 2, 4, 5, 7, 9, 11];
  const run = (text, vari, feel = 'straight') => {
    const bars = withFn(barsOf(text), K); bars.forEach((b) => b.cells.forEach((c) => { c.scale = KS; }));
    let st = null; const kinds = {}, outs = []; let notes = 0;
    for (let cyc = 0; cyc < 30; cyc++) { // 30바퀴 (12-22: 15바퀴는 색이 15개 언저리라 문턱에 걸렸다)
      const r = G.planCycle(bars, { rng: rngOf(cyc * 17 + 1), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 100, two: true, pass: true, pent: true, key: K, blue: vari, mi: vari });
      st = r.state;
      const f = r.bars.flatMap((ns, b) => ns.map((q) => Object.assign({ abs: b * 4 + q.at }, q)));
      notes += f.length; outs.push(f);
      f.forEach((q, i) => {
        if (!q.vari) return;
        kinds[q.variKind] = (kinds[q.variKind] || 0) + 1;
        ok(!KS.includes(mod12(q.midi)), '키 밖 음 ' + q.variKind + ' ' + q.midi);
        const nx = f[i + 1];
        ok(nx && Math.abs(nx.midi - q.midi) <= 2 && nx.abs - (q.abs + q.dur) < 0.55, '다음 음으로 풀림 ' + q.variKind);
      });
    }
    return { kinds, notes, outs };
  };
  const on = run('| C | G | Am | F | C | F | G | C |', true), off = run('| C | G | Am | F | C | F | G | C |', false);
  const n = Object.values(on.kinds).reduce((a, b) => a + b, 0);
  ok(n > 15 && Object.keys(on.kinds).length >= 3, '여러 색 ' + JSON.stringify(on.kinds));
  ok(n / on.notes < 0.06, '드물게 ' + n + '/' + on.notes);
  // 리듬: 끄면 그 자리는 한 음 (치는 자리는 쪼갠 데 말고 그대로)
  const starts = (fs) => fs.map((f) => new Set(f.map((q) => Math.round(q.abs * 12))));
  const A = starts(off.outs), B = starts(on.outs); let miss = 0;
  A.forEach((s, k) => s.forEach((x) => { if (!B[k].has(x)) miss++; }));
  ok(miss === 0, '끈 쪽의 치는 자리는 켠 쪽에도 있음 (빠진 자리 ' + miss + ')');
  const jz = run('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | E7 | A7 |', true), sw = run('| C | G | Am | F | C | F | G | C |', true, 'swing');
  ok(Object.keys(jz.kinds).length === 0, '키 밖 코드가 많은 곡(재즈)은 그대로');
  ok(Object.keys(sw.kinds).length > 0, '스윙에서도 (셋잇단 8분)');
});

test('[얼터드] 3판 (사용자: "그럼 마이너 251에서만 얼터드가 안정적이게 나오게끔만 정리해보자"): 마이너로 풀리는 도미넌트 7에서만 · 흔드는 마디가 많고(음이 있는 마디의 절반 넘게) 마디 안은 3분의 1쯤 · ♯9도 나옴 · 메이저로 풀리는 도미넌트 · 앞의 ii는 그대로 · i 첫 음은 반음 · 온음으로 돌아옴 · 끄면 없음 · 리듬 그대로', () => {
  const ALT = [1, 3, 6, 8];
  const run = (text, key, alt) => {
    const bars = withFn(barsOf(text), key);
    let st = null; const outs = [], kinds = {}; let altN = 0, wrong = 0, barsWith = 0, barsAlt = 0, inAlt = 0, res = 0, resBad = 0;
    for (let cyc = 0; cyc < 24; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 23 + 7), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'swing', bpm: 120, two: true, pass: true, ten: true, key, alt });
      st = r.state; outs.push(r.bars.flatMap((ns, b) => ns.map((q) => b * 48 + Math.round(q.at * 12))));
      const f = r.bars.flatMap((ns, b) => ns.map((q) => Object.assign({ b }, q)));
      r.bars.forEach((ns, b) => {
        const ch = bars[b].cells[bars[b].cells.length - 1].chord, nx = (bars[b + 1] || bars[0]).cells[0].chord;
        const dom = /7/.test(ch.symbol) && !/maj7|m7/.test(ch.symbol) && mod12(nx.rootPc - ch.rootPc) === 5;
        const a = ns.filter((q) => q.alt);
        if (dom && nx.tones.some((t) => mod12(t.pc - nx.rootPc) === 3) && ns.length) { barsWith++; if (a.length) { barsAlt++; inAlt += ns.length; } }
        a.forEach((q) => { altN++; const c2 = chordOfNote(bars, q, b), rel = mod12(q.midi - c2.rootPc); kinds[q.degree] = (kinds[q.degree] || 0) + 1; const n2 = (bars[b + 1] || bars[0]).cells[0].chord; if (!/7/.test(c2.symbol) || /maj7|m7/.test(c2.symbol) || !ALT.includes(rel) || !n2.tones.some((t) => mod12(t.pc - n2.rootPc) === 3)) wrong++; });
      });
      f.forEach((q, i) => { if (!q.altRes) return; res++; const c2 = chordOfNote(bars, q, q.b), pv = f[i - 1]; if (!c2.tones.some((t) => t.pc === mod12(q.midi)) || !pv || Math.abs(pv.midi - q.midi) > 2) resBad++; });
    }
    return { altN, wrong, kinds, outs, barsWith, barsAlt, inAlt, res, resBad };
  };
  const minor = '| Cm7 | Cm7 | Dm7b5 | G7 | Cm7 | Cm7 | Dm7b5 | G7 | Gm7b5 | C7 | Fm7 | Fm7 | Dm7b5 | G7 | Cm7 | Dm7b5 G7 |', Cm = { pc: 0, mode: 'minor' };
  const on = run(minor, Cm, true), off = run(minor, Cm, false);
  ok(on.wrong === 0, '마이너로 풀리는 도미넌트 7 칸의 얼터드(♭9 · ♯9 · ♭5 · ♭13)만 ' + on.wrong);
  ok(on.barsAlt / on.barsWith > 0.5, '흔드는 마디가 많음 ' + on.barsAlt + '/' + on.barsWith);
  const dens = on.altN / Math.max(1, on.inAlt);
  ok(dens > 0.15 && dens < 0.45, '마디 안은 3분의 1쯤 ' + (100 * dens).toFixed(0) + '%');
  ok((on.kinds['♯9'] || 0) > 3 && (on.kinds['♭9'] || 0) > 3 && (on.kinds['♭13'] || 0) > 3, '갈래가 고루 ' + JSON.stringify(on.kinds));
  ok(on.res > 10 && on.resBad === 0, '돌아오기 ' + on.res + ' (어긋남 ' + on.resBad + ')');
  ok(off.altN === 0, '끄면 없음');
  ok(JSON.stringify(on.outs) === JSON.stringify(off.outs), '리듬 그대로');
  const major = run('| Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', { pc: 0, mode: 'major' }, true);
  ok(major.altN === 0, '메이저로 풀리는 도미넌트는 그대로 ' + major.altN);
  ok(run('| C | G | Am | F |', { pc: 0, mode: 'major' }, true).altN === 0, '도미넌트 7이 없으면 없음');
});
test('약속한 텐션 (사용자: "솔로와, 반주가 서로가 약속하고 쓰는 텐션과 얼터드인거지"): 얼터드를 친 도미넌트 칸 · ♭6을 친 IV · ♭7을 친 I을 칸 번호로 적는다', () => {
  const slotBars = (text) => { const b = barsOf(text); let i = 0; b.forEach((bar) => bar.cells.forEach((c) => { c.slot = i++; })); return b; };
  // 얼터드: V7 → i (12-21 밤 3판부터 마이너로 풀리는 도미넌트에서만)
  const bars = slotBars('| Dm7b5 | G7 | Cm7 | Cm7 | Dm7b5 | G7 | Cm7 | Cm7 |');
  let st = null, nAlt = 0;
  for (let cyc = 0; cyc < 20; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 4400), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, alt: true, key: { pc: 0, mode: 'minor' } });
    st = r.state;
    const hasAlt = r.bars.some((ns, b) => ns.some((q) => q.alt && bars[b].cells[0].chord.symbol === 'G7'));
    if (hasAlt) { nAlt++; ok(r.colors && Object.values(r.colors).some((c) => c.ten && c.ten.length), '얼터드를 친 바퀴엔 약속이 있다'); }
    Object.entries(r.colors || {}).forEach(([slot, c]) => { if (c.ten) { ok(['G7'].includes(bars.flatMap((x) => x.cells)[slot].chord.symbol), '도미넌트 칸만 ' + slot); c.ten.forEach((t) => ok(['♭9', '♯9', '♭13'].includes(t), t)); } });
  }
  ok(nAlt > 3, '얼터드 바퀴 ' + nAlt);
  // 모달 인터체인지: 키 하나인 3화음 곡
  const b2 = slotBars('| C | F | C | G | C | F | G | C |');
  let s2 = null, nq = 0;
  for (let cyc = 0; cyc < 40; cyc++) {
    const r = G.planCycle(b2, { rng: rngOf(cyc + 5500), state: s2, nextFirst: b2[0].cells[0].chord, ct: true, bpm: 100, two: true, key: { pc: 0, mode: 'major' }, mi: true });
    s2 = r.state;
    Object.entries(r.colors || {}).forEach(([slot, c]) => { if (!c.q) return; nq++; const sym = b2.flatMap((x) => x.cells)[slot].chord.symbol; ok((c.q === 'm' && sym === 'F') || (c.q === '7' && sym === 'C'), sym + ' → ' + c.q); });
  }
  ok(nq > 0, '모달 인터체인지 약속 ' + nq);
});
test('동기 굴리기 (사용자: "원래 연주는 같은 동기를 계속 이용해먹어서 뭔가 정갈함이 있었는데" → "실제와 같게"): 앞 아이디어를 받은 음이 실제 몫쯤 · 갈래가 여럿 · 받은 음은 그 자리 코드의 코드톤 · 같은 씨앗이면 같은 줄 · 바퀴를 넘어 기억', () => {
  let notes = 0, mo = 0, bad = 0, crossFar = 0;
  const ops = new Set();
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |']) {
    const bars = barsOf(text);
    let st = null;
    for (let cyc = 0; cyc < 16; cyc++) {
      const o = { rng: rngOf(cyc * 13 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 150 };
      const r = G.planCycle(bars, o), r2 = G.planCycle(bars, Object.assign({}, o, { rng: rngOf(cyc * 13 + text.length) }));
      ok(JSON.stringify(r.bars) === JSON.stringify(r2.bars), '같은 씨앗이면 같은 줄');
      ok(Array.isArray(r.state.motifs) && r.state.mabs === (cyc + 1) * bars.length * 4, '기억을 다음 바퀴로');
      st = r.state;
      r.bars.forEach((ns, b) => ns.forEach((q) => {
        notes++;
        if (!q.motif) return;
        mo++; ops.add(q.motif); if (q.motifTyp === 'far' && b < 2) crossFar++;
        const ch = chordOfNote(bars, q, b);
        if (!ch.tones.some((t) => t.pc === mod12(q.midi))) bad++;
      }));
    }
  }
  ok(mo / notes > 0.1 && mo / notes < 0.4, '앞을 받은 음 몫 ' + (100 * mo / notes).toFixed(0) + '%');
  ok(ops.size >= 4, '갈래 ' + [...ops].join(' '));
  ok(bad / Math.max(1, mo) < 0.03, '받은 음은 코드톤 (아님 ' + bad + ' / ' + mo + ')');
});
test('문장 짜임 2판 (12-22, 사용자: "실제처럼 해줘~~"): 동기 변주는 받은 아이디어 길이 그대로 (음 셋 아래 변주 15% 아래) · 2음 이하 조각 문장 16% 아래 (전 22%, 실제 6%) · 소리 나는 몫 72% 넘게 (전 67%, 실제 82%) · 이음매에서 새 연주자는 앞 연주자가 다시 들어오던 자리 쪽으로 (차이 가운데 0.75박 안)', () => {
  const B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+_', b64 = (c) => B64.indexOf(c);
  const Bk = G.ctBook(), info = (c) => c && Bk.info[c.s] && Bk.info[c.s][c.b];
  const head = (c) => { const inf = info(c); return inf && inf.notes ? b64(inf.notes[0]) / 12 : 4; };
  let vars = 0, short = 0, phN = 0, ph2 = 0, snd = 0, tot = 0; const gaps = [];
  for (const [text, bpm] of [['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 135], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 135], ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 105]]) {
    const bars = withFn(barsOf(text), { pc: 0, mode: 'major' }), nb = bars.length;
    let st = null; const f = [], src = [];
    for (let cyc = 0; cyc < Math.ceil(240 / nb); cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 17 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key: { pc: 0, mode: 'major' } });
      st = r.state;
      r.bars.forEach((ns, b) => { const B0 = cyc * nb + b; src[B0] = r.plan[b]; ns.forEach((q) => f.push({ s: B0 * 4 + q.at, d: q.dur, mo: q.motif || null, mv: q.motifVar })); });
    }
    f.sort((a, b) => a.s - b.s);
    const byV = new Map(); f.forEach((q) => { if (q.mo) byV.set(q.mv, (byV.get(q.mv) || 0) + 1); }); byV.forEach((v) => { vars++; if (v < 3) short++; }); // 변주 = 같은 motifVar의 음 (12-22 문장 설계도: 문장 안 틈이 한 박을 넘을 수 있어 '잇따른 음'으로 묶으면 쪼개짐)
    let cur = null; const ph = [];
    f.forEach((q, i) => { const p = f[i - 1]; if (!p || q.s - (p.s + p.d) >= 1 - 1e-6) { cur = []; ph.push(cur); } cur.push(q); }); // 문장 (쉼 1박)
    phN += ph.length; ph2 += ph.filter((p) => p.length <= 2).length;
    ph.forEach((p) => { snd += p[p.length - 1].s + p[p.length - 1].d - p[0].s; }); tot += f[f.length - 1].s + f[f.length - 1].d - f[0].s;
    for (let b = 1; b < src.length; b++) { const a = src[b - 1], c = src[b]; if (!a || !c || (a.s === c.s && a.b + 1 === c.b) || !info(a)) continue; const nx = { s: a.s, b: a.b + 1 }; gaps.push(Math.abs(head(c) - (info(nx) ? head(nx) : 1))); } // 이음매: 새 연주자 첫머리 ↔ 앞 연주자의 다음 마디 첫머리
  }
  const med = (xs) => xs.slice().sort((x, y) => x - y)[Math.floor((xs.length - 1) / 2)];
  ok(vars > 100, '변주 ' + vars);
  ok(short / vars < 0.15, `음 셋 아래 변주 ${(100 * short / vars).toFixed(0)}%`);
  ok(ph2 / phN < 0.16, `2음 이하 문장 ${(100 * ph2 / phN).toFixed(0)}%`);
  ok(snd / tot > 0.72, `소리 나는 몫 ${(100 * snd / tot).toFixed(0)}%`);
  ok(med(gaps) <= 0.75, `이음매 첫머리 차이 가운데 ${med(gaps).toFixed(2)}박`);
});
test('문장 끝 음 (12-22 밤, 사용자: "그런거는 잘 넣어줘봐"): 실제 끝 음처럼 근음 쪽 (도미넌트 7 근음 33% 넘게 · 7도 21% 아래, 끄면 25%쯤씩) · 바꾼 끝 음은 그 코드의 코드톤 · 앞 음에서 7반음 안 · 끝 음 하나만 (앞 음들 · 리듬 · 음 수는 그대로)', () => {
  const run = (on) => {
    G.setEnd(on);
    let n = 0, root = 0, sev = 0, changed = 0, bad = 0; const shape = [];
    for (const text of ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |']) {
      const bars = withFn(barsOf(text), { pc: 0, mode: 'major' });
      let st = null;
      for (let cyc = 0; cyc < 48; cyc++) { // 12-23 밤: 30 → 48바퀴 (도미넌트 7에서 끝나는 문장이 80개 넘게 모이게 — 줄이 바뀌면 73개까지 줄었다)
        const r = G.planCycle(bars, { rng: rngOf(cyc * 19 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, two: true });
        st = r.state;
        shape.push(r.bars.map((ns) => ns.map((q) => q.at.toFixed(3)).join(',')).join('|'));
        const f = r.bars.flatMap((ns, b) => ns.map((q) => Object.assign({ b }, q)));
        let len = 0;
        f.forEach((q, i) => {
          if (q.ps) len = 0; len++;
          if (!q.pe || len < 4) return;
          const ch = chordOfNote(bars, q, q.b), t = ch.tones.find((x) => x.pc === mod12(q.midi));
          if (q.endTo) { changed++; const pv = f[i - 1]; if (!t || (pv && Math.abs(q.midi - pv.midi) > 7)) bad++; }
          if (ch.tones.length === 4 && ch.tones.some((x) => mod12(x.pc - ch.rootPc) === 4) && ch.tones.some((x) => mod12(x.pc - ch.rootPc) === 10)) { n++; if (t && t.role === 'root') root++; if (t && t.role === 'seventh') sev++; }
        });
      }
    }
    G.setEnd(true);
    return { root: root / n, sev: sev / n, changed, bad, n, shape };
  };
  const on = run(true), off = run(false);
  ok(on.n > 80, '도미넌트 7 끝 음 ' + on.n);
  ok(on.root > 0.33 && on.sev < 0.21, `끝 음 근음 ${(100 * on.root).toFixed(0)}% · 7도 ${(100 * on.sev).toFixed(0)}% (끄면 ${(100 * off.root).toFixed(0)} · ${(100 * off.sev).toFixed(0)}%, 실제 40 · 17%)`);
  ok(on.root > off.root + 0.05, '켜면 근음 끝이 늘어남');
  ok(on.changed > 20 && on.bad === 0, `바꾼 끝 음 ${on.changed} · 코드톤 아님 · 7반음 넘는 뜀 ${on.bad}`);
  ok(off.changed === 0, '끄면 안 바꿈');
  // 같은 바퀴 (같은 상태 · 같은 주사위)에서 켜고 끄면: 리듬 · 음 수는 그대로, 바뀐 음은 문장 끝 음뿐 (다음 바퀴는 끝 음이 달라 이어지는 높이가 달라진다)
  const bars = withFn(barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |'), { pc: 0, mode: 'major' });
  let st = null, diffNotEnd = 0, sameRhythm = true;
  for (let cyc = 0; cyc < 20; cyc++) {
    const o = (s) => ({ rng: rngOf(cyc * 23 + 7), state: s ? JSON.parse(JSON.stringify(s)) : null, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, two: true });
    G.setEnd(false); const b0 = G.planCycle(bars, o(st)); G.setEnd(true); const b1 = G.planCycle(bars, o(st));
    const f0 = b0.bars.flat(), f1 = b1.bars.flat();
    if (JSON.stringify(b0.bars.map((ns) => ns.map((q) => q.at))) !== JSON.stringify(b1.bars.map((ns) => ns.map((q) => q.at)))) sameRhythm = false;
    else f1.forEach((q, i) => { if (q.midi !== f0[i].midi && !q.pe && !q.ps) diffNotEnd++; }); // 끝 음 · 그 뒤 문장 첫 음(같은 음으로 받기가 바뀐 끝 음을 따라감)만
    st = b1.state;
  }
  ok(sameRhythm && diffNotEnd === 0, `같은 바퀴에서 켜고 끄면 리듬 그대로 · 끝 음 말고 바뀐 음 ${diffNotEnd}`);
});
test('판에 맞춘 흐름 (사용자: "판을 짤때 … 어디서 끝나는지 어떻게 진행되는지"): 줄거리 하나를 판 길이에 꼭 맞게 (네 마디 단위) · 판 첫 바퀴에서 그 줄거리로 시작', () => {
  for (const [total, bpm] of [[32, 140], [24, 120], [16, 200], [64, 180], [12, 100], [8, 90]]) {
    for (let seed = 1; seed <= 5; seed++) {
      const f = G.panFlow(total, bpm, rngOf(seed * 31 + total), null);
      ok(f.lv.length === total && f.role.length === total, `${total}마디 → ${f.lv.length}`);
      ok(new Set(f.story).size === 1, '줄거리 하나');
      let run = 1;
      for (let i = 1; i <= total; i++) { if (i < total && f.role[i] === f.role[i - 1]) run++; else { ok(run % 4 === 0 || total < 4, `구간은 네 마디 단위 (${run})`); run = 1; } }
    }
  }
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const r = G.planCycle(bars, { rng: rngOf(9), state: null, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, pan: { bars: 32, at: 0 } });
  ok(r.flow && r.flow.story.every((x) => x === r.flow.story[0]), '판 첫 바퀴는 판 줄거리');
});
test('손 자리에서 받기 (12-22 ①, 사용자: "손이 가있는곳에서 문장을 이어받을것같다"): 쉰 뒤 문장 첫 음이 앞 문장 끝 음 가까이 (2반음 안 30% 넘게 · 같은 음 7% 넘게 · 옥타브 넘게 8% 아래, 실제 36 · 13 · 8%) · 책에 마디마다 아이디어 갈래', () => {
  let n = 0, near2 = 0, same = 0, oct = 0;
  for (const text of ['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | C7 | Fmaj7 | Fm7 | Em7 | A7 | Dm7 G7 | Cmaj7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |']) {
    const bars = withFn(barsOf(text), { pc: 0, mode: 'major' });
    let st = null, last = null;
    for (let cyc = 0; cyc < 30; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 7 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 140, two: true });
      st = r.state;
      const f = r.bars.flatMap((ns, b) => ns.map((q) => ({ s: cyc * 64 + b * 4 + q.at, e: cyc * 64 + b * 4 + q.at + q.dur, m: q.midi }))).sort((a2, x) => a2.s - x.s);
      f.forEach((q) => { if (last && q.s - last.e >= 1 - 1e-6) { n++; const d = Math.abs(q.m - last.m); if (d <= 2) near2++; if (d === 0) same++; if (d > 12) oct++; } last = q; });
    }
  }
  ok(n > 100 && near2 / n > 0.3 && same / n > 0.07 && oct / n < 0.08, `문장 ${n} · 2반음 안 ${(100 * near2 / n).toFixed(0)}% · 같은 음 ${(100 * same / n).toFixed(0)}% · 옥타브 넘게 ${(100 * oct / n).toFixed(1)}%`);
  const B = G.ctBook(); let bars = 0, kinds = 0;
  B.info.forEach((sol) => sol.forEach((inf) => { if (inf && inf.notes) { bars++; if (inf.kind && inf.kind !== '.') kinds++; } }));
  ok(kinds / bars > 0.9, '책의 마디 갈래 ' + kinds + '/' + bars);
});
test('긴 판 (12-22, 사용자: "긴 생성모드 만들어줘도 괜찮을듯 예를들어 64마디 판이라던지"): 줄거리를 기본 길이마다 하나씩 이어서 · 길이 · 네 마디 단위는 그대로', () => {
  let twoKinds = 0, runs = 0;
  for (const [total, n] of [[64, 2], [128, 4], [48, 2], [96, 4]]) {
    for (let seed = 1; seed <= 6; seed++) {
      const f = G.panFlow(total, 160, rngOf(seed * 17 + total), null, n);
      ok(f.lv.length === total && f.role.length === total && f.story.length === total, `${total}마디 → ${f.lv.length}`);
      let run = 1;
      for (let i = 1; i <= total; i++) { if (i < total && f.role[i] === f.role[i - 1]) run++; else { ok(run % 4 === 0, `구간은 네 마디 단위 (${run})`); run = 1; } }
      runs++; if (new Set(f.story).size >= 2) twoKinds++;
    }
  }
  ok(twoKinds >= runs * 0.6, `줄거리가 여럿 (${twoKinds}/${runs})`);
  const one = G.panFlow(32, 140, rngOf(5), null), same = G.panFlow(32, 140, rngOf(5), null, 1);
  ok(JSON.stringify(one) === JSON.stringify(same), '기본 길이는 예전 그대로 (n = 1)');
});
test('칸이 많은 마디 (사용자: "\'간단 스트레이트\' 시뮬좀 돌려봐 얼타고있는게 좀 많은가?"): 맞는 실제 마디가 드문 모양(0 · 2 · 3박)도 바퀴마다 같은 빈 마디로 비지 않음', () => {
  const K = { pc: 0, mode: 'major' }, bars = withFn([
    { cells: [{ chord: TH.parseChord('Cmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('Bm7b5'), start: 2, beats: 1 }, { chord: TH.parseChord('E7'), start: 3, beats: 1 }] },
    { cells: [{ chord: TH.parseChord('Am7'), start: 0, beats: 2 }, { chord: TH.parseChord('Am7'), start: 2, beats: 1 }, { chord: TH.parseChord('C7'), start: 3, beats: 1 }] },
    { cells: [{ chord: TH.parseChord('Fmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('Cmaj7'), start: 2, beats: 2 }] },
    { cells: [{ chord: TH.parseChord('Fmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('G7'), start: 2, beats: 2 }] },
  ], K);
  let st = null, empty = 0, n = 0;
  for (let cyc = 0; cyc < 24; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(1 + cyc * 7919), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'straight', bpm: 105, two: true, key: K });
    st = r.state;
    [0, 1].forEach((b) => { n++; if (r.bars[b].length <= 1) empty++; });
  }
  ok(empty / n < 0.15, '거의 빈 마디 ' + empty + '/' + n);
});

test('색 토큰 (사용자: "비활성화가 아니라 토큰을 안주면 되는거 아닌가?"): [블루노트] · [모달 인터체인지]는 자리마다 자격을 보고 토큰 — 7화음 · 세컨더리 곡은 저절로 0 · 3화음 곡엔 나옴 · 블루스 결이면 도미넌트 칸에서도 블루노트 · 토큰이 안 차오르면 토큰만큼만', () => {
  const run = (text, K, feel, opts = {}) => {
    const bars = withFn(barsOf(text), K);
    let st = null; const kinds = {}; let n = 0;
    for (let cyc = 0; cyc < 20; cyc++) {
      const r = G.planCycle(bars, Object.assign({ rng: rngOf(cyc * 13 + 3), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel, bpm: 110, two: true, pass: true, orn: true, pent: true, key: K, blue: true, mi: true }, opts));
      st = r.state;
      r.bars.flat().forEach((q) => { if (q.vari) { n++; kinds[q.variKind] = (kinds[q.variKind] || 0) + 1; } });
    }
    return { n, kinds };
  };
  const C = { pc: 0, mode: 'major' };
  const sev = run('| Cmaj7 Bm7b5 E7 | Am7 C7 | Fmaj7 Cmaj7 | Fmaj7 G7 |', C, 'straight');
  ok(sev.n === 0, '7화음 · 세컨더리 곡은 색 없음 ' + JSON.stringify(sev.kinds));
  const tri = run('| C | G | Am | F | C | F | G | C |', C, 'straight');
  ok(tri.n > 8, '3화음 곡엔 색 ' + JSON.stringify(tri.kinds));
  const blues = run('| F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | F7 | C7 | Bb7 | F7 | C7 |', { pc: 5, mode: 'major' }, 'swing');
  ok(blues.n > 5 && Object.keys(blues.kinds).every((k) => k === 'b3' || k === 'b5'), '블루스 결이면 블루노트만 ' + JSON.stringify(blues.kinds));
  G.setCol(0, 0);
  const dry = run('| C | G | Am | F | C | F | G | C |', C, 'straight');
  G.setCol(0.12, 0.12);
  ok(dry.n < tri.n && dry.n <= Math.floor(1.5 + 0.02 * 32 * 20), '색 토큰이 안 차오르면 토큰만큼만 (처음 1.5 + 박마다 0.02) ' + dry.n + ' / ' + tri.n);
});

test('판 검수 (사용자: "판 짜면서 어? 블루노트한테 토큰주니까 연주할게 없다고 버티네? 그러면 토큰 안주는쪽으로"): 바퀴마다 검사 · 최근에 빌려 쓴 마디는 다시 안 고름 · 같은 자리 구멍 · 여덟 마디에 하나 넘는 구멍을 셈 · 다시 짜면 나아짐', () => {
  // 검사 잣대
  const cmaj = () => ({ chord: TH.parseChord('Cmaj7'), start: 0, beats: 4 });
  const four = [0, 1, 2, 3].map(() => ({ cells: [cmaj()] }));
  const note = (at, midi) => ({ at, dur: 0.5, midi });
  const fake = { bars: [[note(0, 64), note(1, 67), note(2, 71)], [], [note(0, 64), note(1, 67), note(2, 71)], [note(0, 60)]], plan: [], flow: { role: ['mid', 'mid', 'mid', 'mid'] } };
  const q1 = G.judgeCycle(fake, four, { qaHoles: [1] }), q0 = G.judgeCycle(fake, four, {});
  ok(q1.sys === 1 && q1.score >= 2, '앞 바퀴에 이어 같은 자리 구멍 ' + JSON.stringify(q1));
  ok(q0.sys === 0 && q0.many === 1 && q0.score === 1.5, '여덟 마디에 하나 넘는 구멍 ' + JSON.stringify(q0));
  fake.flow.role[1] = 'breath';
  ok(G.judgeCycle(fake, four, { qaHoles: [1] }).score === 0, '숨 고르기 자리는 구멍이 아님');
  // 되풀이: 네 마디 곡에서 같은 실제 마디를 바퀴마다 같은 자리에 (예전: 238번 솔로의 같은 세 마디를 열 바퀴에 다섯 번)
  const K = { pc: 0, mode: 'major' };
  const bars = withFn([
    { cells: [{ chord: TH.parseChord('Cmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('Bm7b5'), start: 2, beats: 1 }, { chord: TH.parseChord('E7'), start: 3, beats: 1 }] },
    { cells: [{ chord: TH.parseChord('Am7'), start: 0, beats: 2 }, { chord: TH.parseChord('Am7'), start: 2, beats: 1 }, { chord: TH.parseChord('C7'), start: 3, beats: 1 }] },
    { cells: [{ chord: TH.parseChord('Fmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('Cmaj7'), start: 2, beats: 2 }] },
    { cells: [{ chord: TH.parseChord('Fmaj7'), start: 0, beats: 2 }, { chord: TH.parseChord('G7'), start: 2, beats: 2 }] },
  ], K);
  const go = (reroll) => {
    G.setQa(reroll);
    let st = null, prev = null, same = 0, bad = 0, tries = 0;
    for (let cyc = 0; cyc < 24; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(1 + cyc * 7919), state: st, nextFirst: bars[0].cells[0].chord, ct: true, feel: 'straight', bpm: 105, two: true, pass: true, orn: true, key: K, pan: { bars: 32, at: (cyc % 8) * 4 } });
      st = r.state;
      ok(r.qa && r.qa.tries >= 1, '검수 결과가 붙음');
      const pk = r.plan.map((c) => (c ? c.s + ':' + c.b : ''));
      if (prev) pk.forEach((x, b) => { if (x && x === prev[b]) same++; });
      prev = pk; if (r.qa.score > 0) bad++; tries += r.qa.tries;
    }
    G.setQa(2);
    return { same, bad, tries };
  };
  const on = go(2), off = go(0);
  ok(on.same <= 2, '같은 실제 마디를 바퀴마다 같은 자리에 ' + on.same + '/92');
  ok(on.bad <= off.bad, '다시 짜면 걸린 바퀴가 줄거나 같음 ' + on.bad + ' ≤ ' + off.bad);
  ok(on.tries < 24 * 1.6, '다시 짓기는 가끔만 ' + on.tries + '/24');
});

test('스타일 (사용자: "스타일을 구분지어서 얘로 연주해봤다가 쟤로 연주해봤다가"): 모던은 포스트밥 · 퓨전 마디를 재즈보다 훨씬 많이 빌림 · 안 고르면 재즈와 같음 (팝 책이 없을 때)', () => {
  const bars = withFn(barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |'), { pc: 0, mode: 'major' });
  const share = (style) => { let st = null, n = 0, pf = 0; const sig = []; for (let c = 0; c < 12; c++) { const r = G.planCycle(bars, { rng: rngOf(c * 5 + 2), state: st, nextFirst: bars[0].cells[0].chord, ct: true, bpm: 135, two: true, key: { pc: 0, mode: 'major' }, style }); st = r.state; r.plan.forEach((x) => { if (!x) return; n++; const so = globalThis.TT.ctData.solos[x.s]; if (so.st === 'P' || so.st === 'F') pf++; }); sig.push(JSON.stringify(r.bars)); } return { v: pf / n, sig: sig.join('') }; };
  const jazz = share('jazz'), modern = share('modern'), auto = share(null);
  ok(modern.v > jazz.v + 0.25, `모던 ${(100 * modern.v).toFixed(0)}% ↔ 재즈 ${(100 * jazz.v).toFixed(0)}%`);
  ok(auto.sig === jazz.sig, '안 고르면 재즈 그대로');
});

/* 문장 설계도 3단계 (12-23 밤, docs/guide.md '문장 설계도 3단계 · 마무리'): 빠른 줄 · 동기를 문장 단위로 */
const s3Run = (pre, texts, cycles = 60) => { // [코드톤] · [필인]으로 판을 이어 짓고 음을 한 줄로 (s = 박, 판을 넘어 이어서) · 바퀴마다 통계
  if (pre) pre();
  const out = { f: [], ms: { ideas: 0, open: 0, imm: 0, far: 0, immOpen: 0 } };
  for (const [text, bpm] of texts) {
    const bars = withFn(barsOf(text), { pc: 0, mode: 'major' }), nb = bars.length, panC = Math.max(1, Math.round(32 / nb));
    let st = null; const f = [];
    for (let cyc = 0; cyc < Math.ceil(cycles * 8 / nb); cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(cyc * 29 + text.length), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key: { pc: 0, mode: 'major' }, pan: { bars: panC * nb, at: (cyc % panC) * nb } });
      st = r.state;
      if (r.mstat) Object.keys(out.ms).forEach((k) => { out.ms[k] += r.mstat[k]; });
      r.bars.forEach((ns, b) => ns.forEach((q) => f.push(Object.assign({ s: (cyc * nb + b) * 4 + q.at }, q))));
    }
    f.sort((x, y) => x.s - y.s); out.f.push(f);
  }
  return out;
};
const S3_SONGS = [['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 135], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 135], ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 105]];
const s3Devs = (f) => { // 꾸밈 줄(16분 줄 · 셋잇단 시퀀스)마다 { i 첫 음, j 끝 음, tgt 내려앉는 음 번호 }
  const R = [];
  for (let i = 0; i < f.length; i++) { const q = f[i]; if (!(q.six || q.seq3) || q.fill) continue; let j = i; while (j + 1 < f.length && (f[j + 1].six || f[j + 1].seq3) && !f[j + 1].fill && f[j + 1].s - f[j].s <= 0.4 + 1e-9) j++; R.push({ i, j, tgt: j + 1 < f.length ? j + 1 : null, six: !!q.six, ph: q.devPh || '' }); i = j; }
  return R;
};
/* '빠른 줄은 앞 음 곁에서 출발해 실어 나른다' 시험은 12-23 밤에 뺌: 실어 나르기(닻을 사다리에 맞춰 한 옥타브 옮기기)를 걷어냈다 — 닻은 앞 음 가까이 그대로 두고 빠른 줄은 [연주]가 거리에 맞는 꼴로 (아래 '단계 3' 시험) */
test('문장 설계도 3단계 — 빠른 줄의 자리 (실제: 줄의 18 ~ 21%가 문장 첫 반 박 안에서 시작 · 한 문장 안 줄과 줄 사이의 41 ~ 52%가 한 박 안): 문장을 여는 줄 · 닫는 줄 · 잇따르는 줄이 있다 · 여는 줄은 문장 첫 음에서 반 박 안 · 닫는 줄이 내려앉은 음은 문장 끝 음 · 잇따르는 줄은 앞 줄이 내려앉고 한 박 안 · 줄에 든 음의 몫은 그대로 (끈 것의 0.85 ~ 1.3배 — 재 보면 1.15배쯤) · 층을 켜도 줄은 그대로', () => {
  const run = s3Run(() => G.setDev(true), S3_SONGS, 150); // 12-23 밤: 60 → 150바퀴 (몫의 비가 씨앗마다 1.0 ~ 1.4로 흔들려서 — 여덟 씨앗을 합치면 1.15)
  let open = 0, openOk = 0, close = 0, closeOk = 0, chain = 0, chainOk = 0, devN = 0, notes = 0;
  run.f.forEach((f) => { notes += f.length; const D = s3Devs(f); D.forEach((d, k) => {
    devN += d.j - d.i + 1;
    if (d.ph === 'open') { open++; let p = d.i; while (p > 0 && !f[p].ps) p--; if (f[d.i].s - f[p].s <= 0.5 + 1e-9) openOk++; }
    if (d.ph === 'close') { close++; if (d.tgt != null && f[d.tgt].pe) closeOk++; }
    if (d.ph === 'chain') { chain++; const pv = D[k - 1]; if (pv && pv.tgt != null && f[d.i].s - f[pv.tgt].s <= 1 + 1e-9) chainOk++; }
  }); });
  ok(open > 20 && close > 3 && chain > 20, `여는 ${open} · 닫는 ${close} · 잇따르는 ${chain}`);
  ok(openOk / open > 0.75, '여는 줄이 문장 첫머리 ' + openOk + '/' + open);
  ok(closeOk / close > 0.8, '닫는 줄이 문장 끝 ' + closeOk + '/' + close);
  ok(chainOk / chain > 0.6, '잇따르는 줄 ' + chainOk + '/' + chain); // 앞 줄이 음역에 안 맞아 못 지어지면 뒤 줄만 남는다 (넷에 하나쯤)
  const off = s3Run(() => G.setDev(false), S3_SONGS, 150); G.setDev(true);
  let devOff = 0, notesOff = 0; off.f.forEach((f) => { notesOff += f.length; s3Devs(f).forEach((d) => { devOff += d.j - d.i + 1; }); });
  const ratio = (devN / notes) / (devOff / notesOff);
  ok(ratio > 0.85 && ratio < 1.3, '줄에 든 음의 몫 ' + (100 * devN / notes).toFixed(1) + '% ↔ 끈 것 ' + (100 * devOff / notesOff).toFixed(1) + '%');
  // 층 따로: [사이 음](세트가 생기는 3화음 곡 말고) · [꾸밈]을 켜도 꾸밈 줄은 같은 자리 · 같은 음
  const bars = withFn(barsOf(S3_SONGS[0][0]), { pc: 0, mode: 'major' }); let s0 = null, s1 = null;
  for (let cyc = 0; cyc < 10; cyc++) {
    const o = (x, more) => Object.assign({ rng: rngOf(cyc * 7 + 3), state: x, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm: 135, two: true, key: { pc: 0, mode: 'major' } }, more);
    const a = G.planCycle(bars, o(s0, {})), b = G.planCycle(bars, o(s1, { pass: true, orn: true, pent: true })); s0 = a.state; s1 = b.state;
    const dv = (r) => JSON.stringify(r.bars.map((ns) => ns.filter((q) => q.six || q.seq3).map((q) => q.at)));
    ok(dv(a) === dv(b), '층을 켜도 꾸밈 줄의 자리 그대로 (' + cyc + '바퀴)');
    a.bars.forEach((ns, bi) => ns.forEach((q) => { if (!(q.six || q.seq3)) return; const x = b.bars[bi].find((y) => Math.abs(y.at - q.at) < 1e-9); ok(x && (x.srun || x.midi === q.midi), '꾸밈 줄의 음은 그대로이거나 [사이 음]이 스케일 걸음으로'); }));
  }
});
test('한 솔로에 몰리지 않게 (12-23 밤 원코드 잼 — 한 코드가 길게 이어지는 곡은 맞는 실제 마디가 책에 몇 솔로뿐이라 한 솔로를 통째로 베끼다시피 했다: Dm7 한 코드 ♩160에서 빌린 마디의 69%가 한 솔로): 가장 많이 빌린 솔로의 몫이 45% 아래 (끄면 55% 넘게 — 재 보면 34 ↔ 71%) · 빌려 온 솔로 수가 는다 · 코드가 움직이는 곡은 그대로 (가장 많이 빌린 솔로 12% 아래 · 켜고 끈 차이 3%p 안)', () => {
  const run = (text, bpm, key, pen) => {
    G.setSrc(pen);
    const bars = withFn(barsOf(text), key), nb = bars.length, srcs = new Map(); let picks = 0, st = null;
    try { for (let cyc = 0; cyc < 12; cyc++) { const r = G.planCycle(bars, { rng: rngOf(cyc * 31 + 5), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, pan: { bars: nb, at: 0 } }); st = r.state; (r.plan || []).forEach((c) => { if (!c) return; picks++; srcs.set(c.s, (srcs.get(c.s) || 0) + 1); }); } } finally { G.setSrc(); }
    return { top: Math.max(...srcs.values()) / picks, n: srcs.size };
  };
  const one = '| ' + Array.from({ length: 32 }, () => 'Dm7').join(' | ') + ' |', dm = { pc: 2, mode: 'minor' };
  const on = run(one, 160, dm), off = run(one, 160, dm, 0);
  ok(on.top < 0.45 && off.top > 0.55, `한 코드 곡: 가장 많이 빌린 솔로 ${(100 * on.top).toFixed(0)}% ↔ 끄면 ${(100 * off.top).toFixed(0)}%`);
  ok(on.n > off.n, `빌려 온 솔로 ${on.n} ↔ ${off.n}곳`);
  const mv = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', cM = { pc: 0, mode: 'major' };
  const m1 = run(mv, 135, cM), m0 = run(mv, 135, cM, 0);
  ok(m1.top < 0.12 && Math.abs(m1.top - m0.top) < 0.03, `움직이는 곡: 가장 많이 빌린 솔로 ${(100 * m1.top).toFixed(1)}% ↔ 끄면 ${(100 * m0.top).toFixed(1)}%`);
});
test('한 코드 곡에서는 앞 말을 더 받는다 (12-24 원코드 잼 — 실제: 곡이 통째로 한 코드인 솔로는 아이디어의 36%가 바로 앞 아이디어의 변주, 솔로마다 가운데 27%쯤 · 코드가 움직이는 데는 20% · 모드 곡의 8 ~ 31마디 구간은 22%로 차이 없음 — 근거가 세지 않아 솔로마다 고르게 본 쪽에 맞춤): Dm7 한 코드 곡에서 바로 앞의 변주가 아이디어의 20% 넘게 · 끈 것보다 4%p 넘게 (재 보면 32마디 26 ↔ 19% · 8마디 23 ↔ 15%) · 코드가 움직이는 곡 · 8 ~ 31마디 구간이 있는 곡(Dm7 16 · E♭m7 8 · Dm7 8)은 켜나 끄나 같은 줄', () => {
  const run = (text, bpm, key, f, cycles) => {
    G.setStatic(f);
    const bars = withFn(barsOf(text), key), nb = bars.length, ms = { ideas: 0, imm: 0 }, shape = []; let st = null;
    try { for (let cyc = 0; cyc < cycles; cyc++) { const r = G.planCycle(bars, { rng: rngOf(cyc * 37 + 11), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, pan: { bars: nb, at: 0 } }); st = r.state; ms.ideas += r.mstat.ideas; ms.imm += r.mstat.imm; shape.push(JSON.stringify(r.bars.map((ns) => ns.map((q) => q.at + ':' + q.midi)))); } } finally { G.setStatic(); }
    return { imm: ms.imm / ms.ideas, ideas: ms.ideas, shape: shape.join('|') };
  };
  const rep = (c, n) => Array.from({ length: n }, () => c).join(' | ');
  const dm = { pc: 2, mode: 'minor' }, cM = { pc: 0, mode: 'major' };
  for (const n of [32, 8]) { // 한 코드뿐인 곡은 마디 수와 상관없이
    const one = '| ' + rep('Dm7', n) + ' |', cyc = n === 32 ? 72 : 288, on = run(one, 120, dm, undefined, cyc), off = run(one, 120, dm, 1, cyc); // 2,300마디쯤 (아이디어 2,000개 — 700개로는 몫이 ±2%p 흔들려서 차이가 안 보일 때가 있다)
    ok(on.ideas > 1500, '아이디어 ' + on.ideas);
    ok(on.imm > 0.2 && on.imm > off.imm + 0.04, `한 코드 ${n}마디 곡: 바로 앞의 변주 ${(100 * on.imm).toFixed(1)}% ↔ 끄면 ${(100 * off.imm).toFixed(1)}%`);
  }
  const mv = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |';
  ok(run(mv, 135, cM, undefined, 6).shape === run(mv, 135, cM, 1, 6).shape, '코드가 움직이는 곡은 같은 줄');
  const sw = '| ' + rep('Dm7', 16) + ' | ' + rep('Ebm7', 8) + ' | ' + rep('Dm7', 8) + ' |';
  ok(run(sw, 140, dm, undefined, 6).shape === run(sw, 140, dm, 1, 6).shape, '8 ~ 31마디 구간이 있는 곡은 같은 줄');
});
test('곡선을 그 문장의 첫 음 높이로 (12-23 밤, 마디를 고르면서 바로 음까지 짓기 — 실제: 가운데보다 3 ~ 7반음 위에서 시작한 문장은 72%가 첫 음이 꼭대기 · 78%가 낮게 끝남): 가운데(E4)보다 3반음 넘게 위에서 시작한 문장에서 첫 음이 꼭대기(문장 음역 위 3분의 1)인 몫이 는다 (끈 것보다 2%p 넘게 — 재 보면 62 → 68%) · 첫 음보다 낮게 끝나는 몫은 안 준다 (74 → 78%) · 음 수는 그대로 (3% 안)', () => {
  const shape = (on) => {
    const run = s3Run(() => G.setTplLate(on), S3_SONGS, 300); G.setTplLate(true);
    let n = 0, top = 0, low = 0, notes = 0;
    run.f.forEach((f) => {
      notes += f.length;
      const P = []; let cur = null;
      f.forEach((q, i) => { const pv = f[i - 1]; if (!cur || q.ps || (pv && pv.pe)) { cur = []; P.push(cur); } cur.push(q); });
      P.forEach((p) => { if (p.length < 4 || p[0].midi - 64 < 3) return; const xs = p.map((q) => q.midi), mx = Math.max(...xs), mn = Math.min(...xs); if (mx === mn) return; n++; if ((xs[0] - mn) / (mx - mn) >= 2 / 3) top++; if (xs[xs.length - 1] < xs[0]) low++; });
    });
    return { n, top: top / n, low: low / n, notes };
  };
  const on = shape(true), off = shape(false);
  ok(on.n > 600 && off.n > 600, `위에서 시작한 문장 ${on.n} · ${off.n}`);
  ok(on.top > off.top + 0.02, `첫 음이 꼭대기 ${(100 * on.top).toFixed(1)}% ↔ 끈 것 ${(100 * off.top).toFixed(1)}%`);
  ok(on.low > off.low - 0.01, `낮게 끝남 ${(100 * on.low).toFixed(1)}% ↔ 끈 것 ${(100 * off.low).toFixed(1)}%`);
  ok(Math.abs(on.notes - off.notes) / off.notes < 0.03, `음 수 ${on.notes} ↔ ${off.notes}`);
});
test('문장 설계도 3단계 — 동기를 문장 단위로 (전문가 표시 바로 읽기: \'~\'는 붙임 · 더 앞은 번호 참조뿐): 표의 더 앞 몫 5% 아래 · 바로 앞 15 ~ 22% · 아이디어 가운데 바로 앞의 변주 14 ~ 24% · 더 앞 4% 아래 · 문장 안에서 시작하는 아이디어가 문장을 여는 아이디어보다 변주가 많다 (실제 29 ↔ 14%)', () => {
  const MD = globalThis.TT.motifData;
  ok(MD.far < 0.05 && MD.imm > 0.15 && MD.imm < 0.22, `표 바로 앞 ${MD.imm} · 더 앞 ${MD.far}`);
  ok(Array.isArray(MD.pos) && MD.pos[0] < 1 && MD.pos[1] > 1.2, '표의 문장 안 자리 몫 ' + JSON.stringify(MD.pos));
  const ms = s3Run(null, S3_SONGS).ms;
  const imm = ms.imm / ms.ideas, far = ms.far / ms.ideas, pOpen = ms.immOpen / ms.open, pIn = (ms.imm - ms.immOpen) / (ms.ideas - ms.open);
  ok(ms.ideas > 1000, '아이디어 ' + ms.ideas);
  ok(imm > 0.14 && imm < 0.24, '바로 앞의 변주 ' + (100 * imm).toFixed(1) + '%');
  ok(far < 0.04, '더 앞 ' + (100 * far).toFixed(1) + '%');
  ok(pIn > pOpen * 1.4, `문장 안 ${(100 * pIn).toFixed(0)}% ↔ 문장을 여는 것 ${(100 * pOpen).toFixed(0)}%`);
});
test('문장 설계도 마무리 — 걸어서 내려온다 (실제 줄: 4반음 안 걸음의 52 ~ 55%가 내려간다 · 올라감 46 ↔ 내려감 50%. 전에는 48%): 꾸밈 줄 · 필인 밖에서 4반음 안 걸음의 51% 넘게가 내려감 (끄면 50% 아래) · 문장 곡선 표에 시작 높이 · 같은 음 · 앞앞 음으로 되돌아오기는 그대로', () => {
  const meas = (w) => {
    const run = s3Run(() => G.setWalk(w), S3_SONGS); G.setWalk(0.4);
    let dn = 0, n = 0, same = 0, aba = 0, st = 0;
    run.f.forEach((f) => f.forEach((q, i) => {
      const p = f[i - 1], pp = f[i - 2];
      if (!p || q.s - p.s > 1 + 1e-9) return;
      st++; const d = q.midi - p.midi; if (d === 0) same++; if (pp && p.s - pp.s <= 1 + 1e-9 && q.midi === pp.midi && d !== 0) aba++;
      if (q.six || q.seq3 || q.fill || p.six || p.seq3 || p.fill || d === 0 || Math.abs(d) > 4) return;
      n++; if (d < 0) dn++;
    }));
    return { dn: dn / n, same: same / st, aba: aba / st };
  };
  const on = meas(0.4), off = meas(0);
  ok(on.dn > 0.51, '작은 걸음이 내려가는 몫 ' + (100 * on.dn).toFixed(1) + '%');
  ok(off.dn < on.dn - 0.015, '끄면 ' + (100 * off.dn).toFixed(1) + '% ↔ ' + (100 * on.dn).toFixed(1) + '%');
  ok(on.same < 0.06 && on.aba < 0.17, `같은 음 ${(100 * on.same).toFixed(1)}% · 앞앞 음으로 ${(100 * on.aba).toFixed(1)}%`);
  const PD = globalThis.TT.phraseData;
  ok(PD.tpl.every((r) => r.length === 8 && r[7] >= -15 && r[7] <= 15), '곡선 표: 길이 + 여섯 자리 + 시작 높이');
  const hi = PD.tpl.filter((r) => r[7] >= 7), lo = PD.tpl.filter((r) => r[7] <= -7);
  ok(hi.filter((r) => r[6] < 0).length / hi.length > 0.8 && lo.filter((r) => r[6] > 0).length / lo.length > 0.75, '높은 데서 시작한 곡선은 내려가고 낮은 데서 시작한 곡선은 올라간다');
});

/* 단계: [코드톤] › [접근음] › [연주] (12-23 밤, docs/guide.md '단계: 코드톤 → 접근음 → 연주'). 같은 주사위로 세 단계를 지어 견준다 (단계마다 상태를 따로 이어 가도 같아야 한다) */
const STAGE_SONGS = [['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 135, 'swing'], ['| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', 120, 'swing'], ['| Dm7 | G7 | Cmaj7 | A7 |', 105, 'straight']];
const STAGE_POP = [['| C | G | Am | F |', 110, 'straight'], ['| C | Am | F | G7 | C | Am | Dm7 | G7 |', 120, 'straight']]; // 단순한 곡 (3화음 · 키 하나): 12-23 밤부터 타겟음이 세 단계에서 같다
const stageRun = (songs, cycles, each, extra = {}) => { // each(bars, [코드톤, 접근음, 연주, 뼈대 전체], { text, bpm, feel }) · extra: 모든 단계에 더 얹을 옵션 (더블타임 시험의 dt: true)
  try {
    for (const [text, bpm, feel] of songs) {
      const key = { pc: 0, mode: 'major' }, bars = withFn(barsOf(text), key), nb = bars.length; let st = [null, null, null];
      for (let cyc = 0; cyc < Math.ceil(cycles * 8 / nb); cyc++) {
        const o = (k, more) => Object.assign({ rng: rngOf(cyc * 13 + text.length), state: st[k], nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, feel, pan: { bars: Math.max(32, nb), at: (cyc * nb) % Math.max(32, nb) } }, extra, more);
        G.setCalm(false); const sk = G.planCycle(bars, o(0, {}));
        G.setCalm(true); const rs = [G.planCycle(bars, o(0, {})), G.planCycle(bars, o(1, { orn: true })), G.planCycle(bars, o(2, { orn: true, pass: true, ten: true, pent: true }))];
        st = rs.map((r) => r.state);
        each(bars, rs.concat([sk]), { text, bpm, feel });
      }
    }
  } finally { G.setCalm(false); }
};
const sameAt = (f, q) => f.find((x) => Math.abs(x.s - q.s) < 1e-9);
test('단계 1 — [코드톤]은 느린 뼈대 (사용자: "코드톤만으로 끝내주는 연주를 원한게 아니었어 / … 사이음을 끄면 별로 도약하지 않는 느린 코드톤 연주인거야" · "코드톤이 심심해야 뼈대가 되고"): 달리는 음 · 채움 · 필인이 없다 · 다 코드톤 · 박마다 하나쯤 (마디당 1.5 ~ 3.6음, [연주]의 60% 아래 · 8분보다 촘촘한 자리 5% 아래) · 음이 겹치지 않는다 · 타겟음은 [접근음] · [연주]에도 같은 자리 · 같은 높이 · 다음 바퀴로 넘기는 것은 세 단계가 같다', () => {
  const T = { n1: 0, n3: 0, bars: 0, close: 0, long: 0 };
  stageRun(STAGE_SONGS, 30, (bars, [r1, r2, r3, sk]) => {
    ok(JSON.stringify(r1.state) === JSON.stringify(r2.state) && JSON.stringify(r1.state) === JSON.stringify(r3.state) && JSON.stringify(r1.state) === JSON.stringify(sk.state), '다음 바퀴로 넘기는 것은 단계와 상관없이 같다');
    const f1 = flat4(r1), f2 = flat4(r2), f3 = flat4(r3), fs = flat4(sk);
    T.bars += bars.length; T.n1 += f1.length; T.n3 += f3.length;
    f1.forEach((q, i) => {
      ok(!q.six && !q.seq3 && !q.fill && !q.orn && !q.pass && !q.ten && !q.walk && !q.srun, '달리는 음 · 채움 없음');
      ok(chordAtNote4(bars, q, q.b).tones.some((t) => t.pc === pcOf(q.midi)), '코드톤만');
      const y = sameAt(fs, q); ok(y && y.midi === q.midi, '뼈대에서 고른 음 그대로');
      [f2, f3].forEach((f, k) => { const x = sameAt(f, q); ok(x && x.midi === q.midi, '타겟음은 ' + (k ? '[연주]' : '[접근음]') + '에도 같은 자리 · 같은 높이'); });
      const p = f1[i - 1];
      if (p) { ok(p.s + p.dur <= q.s + 1e-6, '앞 음은 다음 음 앞에서 놓는다'); if (q.s - p.s < 0.45) T.close++; }
      ok(q.dur > 0.05, '길이'); if (q.dur >= 1.5) T.long++;
    });
  });
  ok(T.n1 / T.bars > 1.5 && T.n1 / T.bars < 3.6, '마디당 ' + (T.n1 / T.bars).toFixed(1) + '음');
  ok(T.n1 / T.n3 < 0.6, '[연주]의 ' + (100 * T.n1 / T.n3).toFixed(0) + '%');
  ok(T.close / T.n1 < 0.05, '8분보다 촘촘한 자리 ' + (100 * T.close / T.n1).toFixed(1) + '%');
  ok(T.long / T.n1 > 0.1, '길게 끄는 음 ' + (100 * T.long / T.n1).toFixed(0) + '%');
});
test('단계 2 — [접근음] (전 [꾸밈], 사용자: "딱 완전 코드톤에 꾸밈만 붙혀서 초보적인 연주에 알맞은것같기도 하고"): 타겟음은 [코드톤] 그대로 · 접근음은 타겟음 바로 앞 박 사이 자리에 (그 자리는 [연주]에도 음이 있다) · 타겟음에서 4반음 안, 마지막 접근음은 3반음 안 · 반음 접근이 셋에 하나 넘게 · 마디당 0.3 ~ 1.2개', () => {
  const T = { app: 0, last: 0, chrom: 0, bars: 0, half: 0 };
  stageRun(STAGE_SONGS, 30, (bars, [r1, r2, r3]) => {
    const f1 = flat4(r1), f2 = flat4(r2), f3 = flat4(r3); T.bars += bars.length;
    const cutOrn = !!(r3.qa && r3.qa.cut && r3.qa.cut.includes('orn')); T.cyc = (T.cyc || 0) + 1; if (cutOrn) T.cut = (T.cut || 0) + 1; // 판 검수가 [연주] 쪽에서 그 바퀴의 접근음 층을 쉬게 한 바퀴 (7화음 칸 박 위에 코드톤 밖 음이 많을 때 — 드물다)
    ok(f2.filter((q) => !q.orn).length === f1.length, '접근음 말고는 [코드톤]과 같은 음');
    f2.forEach((q, i) => {
      if (!q.orn) { const x = sameAt(f1, q); ok(x && x.midi === q.midi, '타겟음 그대로'); return; }
      T.app++;
      let k = i + 1; while (f2[k] && f2[k].orn) k++;
      const B = f2[k];
      ok(B && B.s - q.s <= (k - i) + 1e-9 && k - i <= 2, '타겟음 앞에 (접근음마다 한 박 안 · 둘까지)');
      const d = Math.abs(q.midi - B.midi);
      ok(d <= 4 && (d >= 1 || k - i === 2), '타겟음에서 4반음 안 (' + d + ') — 두 음 접근의 첫 음은 타겟음과 같은 음일 수 있다 (도 시 도)');
      if (k === i + 1) { T.last++; ok(d <= 3, '마지막 접근음은 3반음 안 (' + d + ')'); if (B.s - q.s <= 0.5 + 1e-9) T.half++; if (d === 1) T.chrom++; } // 연주자가 접근음 꼴로 친 자리는 한 박 앞일 수도 있다
      ok(Math.abs(q.at - Math.round(q.at)) > 1e-9, '박 사이');
      if (!cutOrn) ok(!!sameAt(f3, q), '그 자리는 [연주]에도 음이 있다');
      ok(chordAtNote4(bars, B, B.b).tones.some((t) => t.pc === pcOf(B.midi)), '코드톤으로 들어간다');
    });
  });
  ok(T.app / T.bars > 0.3 && T.app / T.bars < 1.2, '접근음 마디당 ' + (T.app / T.bars).toFixed(2));
  ok(T.chrom / T.last > 0.33, '반음 접근 ' + (100 * T.chrom / T.last).toFixed(0) + '%');
  ok(T.half / T.last > 0.85, '반 박 안에서 붙는 접근음 ' + (100 * T.half / T.last).toFixed(0) + '%');
  ok((T.cut || 0) / T.cyc < 0.05, '판 검수가 [연주]에서 접근음을 쉬게 한 바퀴 ' + (T.cut || 0) + '/' + T.cyc);
});
test('단계 3 — [연주]는 타겟음 사이를 채운다 (전 [사이 음] + [필인], 사용자: "굳이 치기 어려운 코드톤사다리를 막 갖다 붙히는것보다는 실제연주처럼 사이음으로 그 사이들을 채우고 코드톤 플러스는 없어도 되겠다"): 자리는 뼈대 그대로 (필인이 촘촘해지고, 버려졌던 16분 짝이 되살아난다: 마디당 0.1 ~ 0.8 · 한 박에 셋까지) · 1 ~ 2반음 걸음 45% 넘게 (뼈대는 30% 아래, 실제 57%) · 닻 사이 스케일 걸음은 타겟음을 안 건드린다 · 7화음 칸 정박의 코드톤 밖 음(텐션 · 빠른 줄 빼고) 15% 아래 · 빠른 줄: 걸음 65 ~ 92% · 내려앉는 음에 한 걸음 · 줄 앞 음에서 2반음 안 45% 넘게 · 8반음 넘는 뜀 10% 아래 · 필인: 자리 그대로 · 빠르기 150 아래면 마지막 박이 16분 넷', () => {
  const T = { st3: 0, s3: 0, stS: 0, sS: 0, on7: 0, out7: 0, runs: 0, rst: 0, rs2: 0, ent: 0, e2: 0, e8: 0, fills: 0, f16: 0, walk: 0, srun: 0, res: 0, resStep: 0, resApp: 0, bars: 0 };
  stageRun(STAGE_SONGS, 30, (bars, [r1, r2, r3, sk], info) => {
    const f1 = flat4(r1), f3 = flat4(r3), fs = flat4(sk); T.bars += bars.length;
    const steps = (f, a, b) => f.forEach((q, i) => { const p = f[i - 1]; if (!p || q.s - p.s > 1 + 1e-9) return; T[a]++; const d = Math.abs(q.midi - p.midi); if (d >= 1 && d <= 2) T[b]++; });
    steps(f3, 'st3', 's3'); steps(fs, 'stS', 'sS');
    fs.forEach((q) => { if (!q.fill) ok(!!sameAt(f3, q), '뼈대의 자리는 [연주]에도 (' + q.s + ')'); });
    f3.forEach((q) => {
      if (q.res) { // 되살린 16분 짝 (12-23 밤): 연주자가 음을 쳤던 자리 · 타겟음 자리가 아님 · 앞뒤 음이 반 박 남짓 안 · 한 박에 셋까지 · 달리는 음 곁이 아님
        T.res++; const k = f3.indexOf(q), P = f3[k - 1], Q = f3[k + 1], fr = q.at - Math.floor(q.at + 1e-9);
        ok(!sameAt(fs, q) && !sameAt(f1, q), '되살린 음은 뼈대에 없던 자리');
        ok(Math.abs(fr - 0.25) < 1e-9 || Math.abs(fr - 0.75) < 1e-9, '16분 자리 (e · a)');
        ok(P && Q && Q.s - q.s <= 0.76 && q.midi !== Q.midi && (q.orn || (q.s - P.s <= 0.76 && q.midi !== P.midi)), '앞뒤 음 사이에 · 같은 음 아님');
        if (q.orn) { T.resApp++; ok(Math.abs(Q.s - q.s - 0.25) < 1e-6 && sameAt(f1, Q) && Math.abs(q.midi - Q.midi) <= 3, '접근음으로 되살린 음은 타겟음 바로 앞 16분 · 3반음 안'); }
        ok(!(P.six || P.seq3 || P.fill || Q.six || Q.seq3 || Q.fill), '달리는 음 곁이 아님');
        ok(f3.filter((x) => x.b === q.b && Math.floor(x.at + 1e-9) === Math.floor(q.at + 1e-9)).length <= 3, '한 박에 셋까지');
        if (Math.abs(q.midi - P.midi) <= 2 && Math.abs(Q.midi - q.midi) <= 2) T.resStep++;
        ok(info.bpm < 156, '빠른 곡에는 없음');
        return;
      }
      if (!q.fill) ok(!!sameAt(fs, q), '[연주]가 더한 자리 없음 (필인 · 되살린 음 말고)');
      if (q.walk) { T.walk++; ok(!sameAt(f1, q), '스케일 걸음은 타겟음 자리가 아니다'); }
      if (q.srun) { T.srun++; ok(q.six || q.seq3 || q.fill, '스케일로 바뀐 달리는 음은 꾸밈 줄 · 필인의 음'); }
      if (Math.abs(q.at - Math.round(q.at)) < 1e-9 && !q.ant && !q.ten && !q.srun) { const c = chordAtNote4(bars, q, q.b); if (c.tones.length >= 4) { T.on7++; if (!c.tones.some((t) => t.pc === pcOf(q.midi))) T.out7++; } }
    });
    for (let i = 0; i < f3.length; i++) { // 빠른 줄 (꾸밈 줄)
      const q = f3[i]; if (!(q.six || q.seq3) || q.fill) continue;
      let j = i; while (f3[j + 1] && (f3[j + 1].six || f3[j + 1].seq3) && !f3[j + 1].fill && f3[j + 1].s - f3[j].s <= 0.4 + 1e-9) j++;
      const R = f3.slice(i, j + 1), A = f3[i - 1], B = f3[j + 1];
      i = j;
      if (!R[0].srun) continue;
      T.runs++;
      ok(B && Math.abs(B.midi - R[R.length - 1].midi) >= 1 && Math.abs(B.midi - R[R.length - 1].midi) <= 2, '내려앉는 음에 한 걸음');
      ok(sameAt(f1, B) && sameAt(f1, B).midi === B.midi, '내려앉는 음은 타겟음 그대로');
      R.concat([B]).forEach((x, k, arr) => { if (!k) return; const d = Math.abs(x.midi - arr[k - 1].midi); ok(d > 0, '같은 음 잇따름 없음'); T.rst++; if (d <= 2) T.rs2++; });
      if (A && R[0].s - A.s <= 1 + 1e-9 && !R[0].ps) { const e = Math.abs(R[0].midi - A.midi); ok(e > 0 && e <= 7, '줄 앞 음과 같은 음 · 7반음 넘게는 아님 (' + e + ')'); T.ent++; if (e <= 2) T.e2++; }
    }
    for (let i = 0; i < fs.length; i++) { // 필인
      if (!fs[i].fill) continue;
      let j = i; while (fs[j + 1] && fs[j + 1].fill) j++;
      const s0 = fs[i].s, s1 = fs[j].s + fs[j].dur, F = f3.filter((x) => x.fill && x.s >= s0 - 1e-9 && x.s < s1 - 1e-9);
      i = j; T.fills++;
      ok(F.length >= j - (i - (j - i)) || F.length > 0, '필인 자리에 음');
      ok(Math.abs(F[0].s - s0) < 1e-9 && Math.abs(F[F.length - 1].s + F[F.length - 1].dur - s1) < 1e-6, '필인의 시작 · 끝 그대로');
      const lastBeat = Math.round(s1) - 1, inLast = F.filter((x) => x.s >= lastBeat - 1e-9).length;
      if (F[0].srun && info.bpm <= 150 && Math.abs(F[F.length - 1].dur - 0.25) < 1e-6) { T.f16++; ok(inLast === 4, '마지막 박이 16분 넷'); }
      ok(JSON.stringify(r3.state.land || null) === JSON.stringify(sk.state.land || null), '바퀴를 넘는 필인이 내려앉을 음은 그대로');
    }
  });
  ok(T.s3 / T.st3 > 0.45, '[연주] 1 ~ 2반음 걸음 ' + (100 * T.s3 / T.st3).toFixed(0) + '%');
  ok(T.sS / T.stS < 0.3, '뼈대 ' + (100 * T.sS / T.stS).toFixed(0) + '%');
  ok(T.walk > 100 && T.srun > 100, `스케일 걸음 ${T.walk} · 달리는 음 ${T.srun}`);
  ok(T.on7 > 200 && T.out7 / T.on7 < 0.15, '7화음 칸 정박의 코드톤 밖 ' + (100 * T.out7 / T.on7).toFixed(1) + '%');
  ok(T.runs > 30 && T.rs2 / T.rst > 0.65 && T.rs2 / T.rst < 0.92, `빠른 줄 ${T.runs} · 걸음 ${(100 * T.rs2 / T.rst).toFixed(0)}%`);
  ok(T.ent > 20 && T.e2 / T.ent > 0.45, '줄 앞 음에서 2반음 안 ' + T.e2 + '/' + T.ent);
  ok(T.fills >= 4 && T.f16 >= 2, `필인 ${T.fills} · 16분으로 몰아친 것 ${T.f16}`);
  ok(T.res / T.bars > 0.1 && T.res / T.bars < 0.8 && T.resStep / T.res > 0.6 && T.resApp > 5, `되살린 음 마디당 ${(T.res / T.bars).toFixed(2)} · 앞뒤가 다 걸음인 것 ${(100 * T.resStep / T.res).toFixed(0)}% · 접근음으로 ${T.resApp}`);
});
test('단순한 곡에서도 타겟음은 세 단계가 같다 (12-23 밤, 사용자: "아 좋아 1번 2번 찬성" · "아하 타겟음은 두고 사잉의 닻만 옮기기 찬성이야 / 잘 몰라서 타겟음을 옮긴거였어"): [코드톤]만 켜도 문장 끝이 1도로 맺는다 (35% 넘게 · 다 코드톤) · [연주]의 솔라도레 · 2-1 내려오기는 타겟음 자리가 아닌 음에만 · 타겟음은 [접근음] · [연주]에도 같은 자리 · 같은 높이 · 다음 바퀴로 넘기는 것도 같다', () => {
  const T = { n1: 0, ends: 0, endsT: 0, core: 0, cad: 0, home1: 0 };
  stageRun(STAGE_POP, 30, (bars, [r1, r2, r3]) => {
    ok(JSON.stringify(r1.state) === JSON.stringify(r2.state) && JSON.stringify(r1.state) === JSON.stringify(r3.state), '다음 바퀴로 넘기는 것은 단계와 상관없이 같다');
    const f1 = flat4(r1), f2 = flat4(r2), f3 = flat4(r3);
    f1.forEach((q) => {
      T.n1++;
      ok(chordAtNote4(bars, q, q.b).tones.some((t) => t.pc === pcOf(q.midi)), '[코드톤]은 코드톤만 (1도 끝맺음도 그 코드에 1도가 있을 때만)');
      [f2, f3].forEach((f, k) => { const x = sameAt(f, q); ok(x && x.midi === q.midi, '타겟음은 ' + (k ? '[연주]' : '[접근음]') + '에도 같은 자리 · 같은 높이 (' + q.s + ')'); });
      if (q.pe) { T.ends++; if (pcOf(q.midi) === 0) T.endsT++; }
      if (q.home) T.home1++;
    });
    f3.forEach((q) => { if (q.core) { T.core++; ok(!sameAt(f1, q), '솔라도레로 옮긴 음은 타겟음 자리가 아니다'); } if (q.cad) { T.cad++; ok(!sameAt(f1, q), '2-1 · 3-2-1로 내려오는 음은 타겟음 자리가 아니다'); } });
  });
  ok(T.ends > 60 && T.endsT / T.ends > 0.35, `[코드톤]의 문장 끝이 1도 ${T.endsT}/${T.ends}`);
  ok(T.home1 > 20 && T.core > 10, `뼈대에서 1도로 맺은 끝 ${T.home1} · [연주]가 솔라도레로 옮긴 사이 음 ${T.core} · 내려오기 ${T.cad}`);
});

/* 느린 곡 더블타임 (12-24, guide.js planCycle의 opts.dt · docs/guide.md '느린 곡은 실제의 절반만 친다 — 더블타임'. 고른 안 "단추로 켜고 끄기":
 *  "[코드톤] · [접근음]은 지금처럼 박마다 타겟음 하나로 느리게 두고, [연주]를 켰을 때만 마디당 5.6 → 9 ~ 10음"). 엔진은 곡의 마디 하나를 엔진 마디 둘로 펴서 두 배 빠르기로 짓고 접어 돌려준다 */
const barsOfB = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); let at = 0; return { cells: cs.map((c) => { const [sym, bt] = c.split(':'); const beats = bt ? Number(bt) : 4 / cs.length; const cell = { chord: TH.parseChord(sym), start: at, beats }; at += beats; return cell; }) }; }); // 'Am7:2 Am7:1 C7:1'처럼 박을 적은 마디도
const DT_A16 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', DT_BLUES = '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |';
const DT_SONGS = [[DT_A16, 62, 'swing'], [DT_BLUES, 80, 'swing'], ['| Dm7 | G7 | Cmaj7 | A7 |', 100, 'straight']];
const DT_POP = [['| C | G | Am | F |', 72, 'straight'], ['| C | Am | F | G7 | C | Am | Dm7 | G7 |', 90, 'swing']];
test('더블타임 — 꺼진 길은 그대로: dt가 없는 것 · dt: false는 같은 주사위로 같은 줄 · [코드톤] 4판 길이 아니면(가이드톤만 · 3판) dt를 줘도 같은 줄 · 꺼진 길에는 dt 표시가 없다 · dt를 켠 판과 끈 판 사이에서는 다음 바퀴로 넘기는 것을 안 받는다 (새로 시작)', () => {
  const key = { pc: 0, mode: 'major' }, bars = withFn(barsOf('| Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |'), key), J = (r) => JSON.stringify(r);
  const base = (cyc, more) => Object.assign({ rng: rngOf(cyc * 7 + 3), nextFirst: bars[0].cells[0].chord, bpm: 80, key, feel: cyc % 2 ? 'straight' : 'swing', two: true, fill: true, pan: { bars: 32, at: (cyc * 8) % 32 } }, more);
  for (const layer of [{ ct: true }, { ct: true, orn: true, pass: true, ten: true, pent: true, blue: true, mi: true, alt: true }]) {
    let st = [null, null];
    for (let cyc = 0; cyc < 4; cyc++) {
      const a = G.planCycle(bars, base(cyc, Object.assign({ state: st[0] }, layer))), b = G.planCycle(bars, base(cyc, Object.assign({ state: st[1], dt: false }, layer)));
      ok(J(a) === J(b), 'dt: false는 dt가 없는 것과 같다');
      ok(!a.dt && !a.eng && a.state.dt === undefined && a.bars.every((ns) => ns.every((q) => q.dt === undefined)), '꺼진 길에는 dt 표시가 없다');
      st = [a.state, b.state];
    }
  }
  for (const layer of [{}, { orn: true }, { ct: true, learned: false }, { ct: true, learned: false, orn: true }]) { // 가이드톤만 · 책 없이 짓는 3판: dt를 무시한다
    let st = [null, null];
    for (let cyc = 0; cyc < 4; cyc++) {
      const a = G.planCycle(bars, base(cyc, Object.assign({ state: st[0] }, layer))), b = G.planCycle(bars, base(cyc, Object.assign({ state: st[1], dt: true }, layer)));
      ok(J(a) === J(b) && !b.dt, '[코드톤] 4판 길이 아니면 dt를 줘도 같은 줄');
      st = [a.state, b.state];
    }
  }
  const on = G.planCycle(bars, base(0, { ct: true, dt: true, state: null })), off = G.planCycle(bars, base(0, { ct: true, state: null }));
  ok(on.dt === true && on.state.dt === true && J(on.bars) !== J(off.bars), '켠 판에는 dt 표시');
  ok(J(G.planCycle(bars, base(1, { ct: true, state: on.state }))) === J(G.planCycle(bars, base(1, { ct: true, state: null }))), '끈 판은 켠 판이 넘긴 것을 안 받는다');
  ok(J(G.planCycle(bars, base(1, { ct: true, dt: true, state: off.state }))) === J(G.planCycle(bars, base(1, { ct: true, dt: true, state: null }))), '켠 판은 끈 판이 넘긴 것을 안 받는다');
  ok(J(G.planCycle(bars, base(1, { ct: true, dt: true, state: on.state }))) !== J(G.planCycle(bars, base(1, { ct: true, dt: true, state: null }))), '켠 판끼리는 이어받는다');
});
test('더블타임 — 접어서 곡의 마디로: 마디 수 그대로 · 음의 자리 0 ~ 4 (곡의 24분의 1박 칸 = 엔진의 12분의 1박) · 음마다 dt: 1 · 길이는 바퀴 끝을 안 넘는다 · 흐름 · plan · full · rhythms는 곡의 마디 기준 (엔진 쪽은 eng) · 구간은 곡의 네 마디 단위 · [코드톤]의 음은 그 자리 곡 코드의 코드톤 (칸이 3 · 1 · 2 · 1 · 1로 나뉜 마디 · 곡의 마디 한가운데에 놓인 엔진 마디 줄 · 앞당긴 음도) · [코드톤]은 안 겹친다 · 바퀴 끝 필인은 다음 바퀴 첫 박에 내려앉는다 · 같은 씨앗이면 같은 줄', () => {
  const SONGS = [[DT_A16, 62, 'swing'], ['| Am7:2 Am7:1 C7:1 | Fmaj7:3 E7:1 | Am7:1 D7:1 Gmaj7:2 | Bm7b5:1 E7:1 Am7:1 A7:1 | Dm7 G7 | Cmaj7 A7 | Dm7:3 G7:1 | Cmaj7 |', 80, 'swing'], [DT_BLUES, 72, 'straight'], ['| Am7:2 Am7:1 C7:1 | Fmaj7:3 E7:1 | Am7:1 D7:1 Gmaj7:2 | Dm7:3 G7:1 |', 100, 'straight']];
  const T = { notes: 0, sixteenth: 0, ant: 0, land: 0, bound: 0, cyc: 0 };
  try {
    for (const [text, bpm, feel] of SONGS) {
      const key = { pc: 0, mode: 'major' }, bars = withFn(barsOfB(text), key), nb = bars.length; let st = [null, null], land = null;
      for (let cyc = 0; cyc < 8; cyc++) {
        const o = (k, more) => Object.assign({ rng: rngOf(cyc * 17 + text.length + bpm), state: st[k], nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, feel, dt: true, pan: { bars: Math.max(32, nb), at: (cyc * nb) % Math.max(32, nb) } }, more);
        G.setCalm(true);
        const r1 = G.planCycle(bars, o(0, {})), r3 = G.planCycle(bars, o(1, { orn: true, pass: true, ten: true, pent: true })), again = G.planCycle(bars, o(1, { orn: true, pass: true, ten: true, pent: true }));
        T.cyc++;
        ok(JSON.stringify(r3) === JSON.stringify(again), '같은 씨앗이면 같은 줄');
        for (const r of [r1, r3]) {
          ok(r.dt === true && r.state.dt === true, 'dt 표시');
          ok(r.bars.length === nb && r.plan.length === nb && r.full.length === nb && r.rhythms.length === nb && r.flow.lv.length === nb && r.flow.role.length === nb && r.flow.story.length === nb, '곡의 마디 수 그대로');
          ok(r.eng && r.eng.bars === 2 * nb && r.eng.bpm === 2 * bpm && r.eng.plan.length === 2 * nb && r.eng.full.length === 2 * nb, '엔진 쪽은 eng에 (마디 수 두 배 · 빠르기 두 배)');
          ok(r.full.reduce((a, x) => a + x, 0) === r.eng.full.reduce((a, x) => a + x, 0), 'full은 엔진 마디 둘씩 더한 것');
          r.flow.role.forEach((x, b) => { if (b && x !== r.flow.role[b - 1]) { T.bound++; ok((cyc * nb + b) % 4 === 0, '구간은 곡의 네 마디 단위 (' + b + ')'); } });
          flat4(r).forEach((q) => {
            ok(q.at >= -1e-9 && q.at < 4 - 1e-9, '자리 0 ~ 4 (' + q.at + ')');
            ok(Math.abs(q.at * 24 - Math.round(q.at * 24)) < 1e-6, '곡의 24분의 1박 칸 (' + q.at + ')');
            ok(q.dt === 1 && q.dur > 0.02 && q.s + q.dur <= nb * 4 + 0.76, '음마다 dt: 1 · 길이');
          });
        }
        const f1 = flat4(r1), f3 = flat4(r3);
        f1.forEach((q, i) => {
          ok(chordAtNote4(bars, q, q.b).tones.some((t) => t.pc === pcOf(q.midi)), `[코드톤] ${q.s}의 ${q.midi}는 그 자리 곡 코드(${chordAtNote4(bars, q, q.b).symbol})의 코드톤${q.ant ? ' (앞당긴 음)' : ''}`);
          const p = f1[i - 1]; if (p) ok(p.s + p.dur <= q.s + 1e-6, '앞 음은 다음 음 앞에서 놓는다');
          const x = sameAt(f3, q); ok(x && x.midi === q.midi, '타겟음은 [연주]에도 같은 자리 · 같은 높이');
        });
        f3.forEach((q) => { T.notes++; const fr = q.at * 4 - Math.floor(q.at * 4 + 1e-9), odd = Math.round(q.at * 4) % 2 === 1; if (fr < 1e-6 && odd) T.sixteenth++; if (q.ant) T.ant++; });
        if (land) { T.land++; ok(f3.length && f3[0].s < 1e-9, '앞 바퀴 끝 필인이 이 바퀴 첫 박에 내려앉는다'); }
        land = r3.state.land || null;
        ok(JSON.stringify(r1.state) === JSON.stringify(r3.state) && JSON.stringify(r1.flow) === JSON.stringify(r3.flow) && JSON.stringify(r1.plan) === JSON.stringify(r3.plan), '다음 바퀴로 넘기는 것 · 흐름 · 빌린 마디는 단계와 상관없이 같다');
        st = [r1.state, r3.state];
      }
    }
  } finally { G.setCalm(false); }
  ok(T.sixteenth / T.notes > 0.25, '[연주]의 음 가운데 곡의 16분 자리 ' + (100 * T.sixteenth / T.notes).toFixed(0) + '%');
  ok(T.bound >= 4, '구간 경계 ' + T.bound);
});
test('더블타임 — 단계 불변식은 그대로 · 타겟음은 곡의 박마다 하나: [코드톤]은 달리는 음 · 채움 없이 다 코드톤 · 곡의 8분 칸에만 (97% 넘게) · 곡의 8분보다 가까운 짝이 없다 · 한 박에 둘까지 · 마디당 1.5 ~ 3.2음 (dt를 끈 [코드톤]의 0.7 ~ 1.3배) · 타겟음은 [접근음] · [연주] · 뼈대 전체에도 같은 자리 · 같은 높이 · 다음 바퀴로 넘기는 것은 세 단계가 같다 · [접근음]은 타겟음 말고는 접근음뿐 (곡의 8분 칸 사이 · 마디당 0.3 ~ 1.4개) · 단순한 곡도', () => {
  const T = { n1: 0, n3: 0, bars: 0, close: 0, pairs: 0, grid: 0, app: 0, cyc: 0 };
  const each = (bars, [r1, r2, r3, sk]) => {
    const j = JSON.stringify(r1.state);
    ok(r1.dt && r2.dt && r3.dt && sk.dt, '세 단계 다 더블타임');
    ok(j === JSON.stringify(r2.state) && j === JSON.stringify(r3.state) && j === JSON.stringify(sk.state), '다음 바퀴로 넘기는 것은 단계와 상관없이 같다');
    const f1 = flat4(r1), f2 = flat4(r2), f3 = flat4(r3), fs = flat4(sk);
    T.bars += bars.length; T.n1 += f1.length; T.n3 += f3.length; T.cyc++;
    f1.forEach((q, i) => {
      ok(!q.six && !q.seq3 && !q.fill && !q.orn && !q.pass && !q.ten && !q.walk && !q.srun && !q.res, '달리는 음 · 채움 없음');
      ok(chordAtNote4(bars, q, q.b).tones.some((t) => t.pc === pcOf(q.midi)), '코드톤만');
      [f2, f3, fs].forEach((f, k) => { const x = sameAt(f, q); ok(x && x.midi === q.midi, '타겟음은 ' + ['[접근음]', '[연주]', '뼈대 전체'][k] + '에도 같은 자리 · 같은 높이 (' + q.s + ')'); });
      if (Math.abs(q.at * 2 - Math.round(q.at * 2)) < 1e-9) T.grid++;
      const p = f1[i - 1];
      if (p) { T.pairs++; ok(p.s + p.dur <= q.s + 1e-6, '앞 음은 다음 음 앞에서 놓는다'); if (q.s - p.s < 0.5 - 1e-6) T.close++; }
    });
    for (let k = 0; k < bars.length * 4; k++) ok(f1.filter((q) => q.s >= k - 1e-9 && q.s < k + 1 - 1e-9).length <= 2, '곡의 한 박에 타겟음 둘까지 (정박 + 다음 박을 당겨 친 것)');
    ok(f2.filter((q) => !q.orn).length === f1.length, '[접근음]은 접근음 말고는 [코드톤]과 같은 음');
    f2.forEach((q, i) => {
      if (!q.orn) return;
      T.app++;
      ok(Math.abs(q.at * 2 - Math.round(q.at * 2)) > 1e-9, '접근음은 곡의 8분 칸 사이에');
      let k = i + 1; while (f2[k] && f2[k].orn) k++;
      ok(f2[k] && f2[k].s - q.s <= 0.5 * (k - i) + 1e-9 && k - i <= 2 && Math.abs(q.midi - f2[k].midi) <= 4, `타겟음 바로 앞 (접근음마다 곡의 반 박 안 · 둘까지 · 4반음 안): ${q.s} ${q.midi} → ${f2[k] && f2[k].s} ${f2[k] && f2[k].midi} (${k - i}음, ${q.ornKind})`);
    });
  };
  stageRun(DT_SONGS, 14, each, { dt: true });
  stageRun(DT_POP, 12, each, { dt: true });
  const off = { n1: 0, bars: 0 };
  stageRun(DT_SONGS.concat(DT_POP), 6, (bars, [r1]) => { off.bars += bars.length; off.n1 += flat4(r1).length; });
  const per = T.n1 / T.bars, perOff = off.n1 / off.bars;
  ok(per > 1.5 && per < 3.2, '[코드톤] 마디당 ' + per.toFixed(2) + '음');
  ok(per / perOff > 0.7 && per / perOff < 1.3, `dt를 끈 [코드톤] ${perOff.toFixed(2)}음의 ${(per / perOff).toFixed(2)}배`);
  ok(T.close / T.pairs < 0.002, '곡의 8분보다 가까운 짝 ' + T.close + '/' + T.pairs);
  ok(T.grid / T.n1 > 0.97, '곡의 8분 칸 ' + (100 * T.grid / T.n1).toFixed(1) + '%');
  ok(T.n1 / T.n3 < 0.4, '[연주]의 ' + (100 * T.n1 / T.n3).toFixed(0) + '%');
  ok(T.app / T.bars > 0.3 && T.app / T.bars < 1.4, '접근음 마디당 ' + (T.app / T.bars).toFixed(2));
});
test('더블타임 — [연주]의 빽빽함: 느린 곡에서 마디당 음이 dt를 끈 것의 1.4배 넘게 (♩62에서 8.5음 넘게 · 실제 13.3 / ♩100에서 7.5음 넘게 · 실제 8.6) · 9음 넘는 마디가 40% 넘게 (끄면 25% 아래) · 빠르기가 먼 솔로에서 빌린 마디가 준다 (♩62: 끄면 절반 넘게 → 15% 아래) · 문장 길이는 곡의 빠르기대로 (끈 것의 0.75배 넘게 · 엔진 빠르기의 표로 찾으면 더 짧다) · 동기 변주가 숨을 메우지 않는다 (숨 안에 혼자 선 음이 변주를 그대로 둔 것보다 적다)', () => {
  const key = { pc: 0, mode: 'major' }, A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', B8 = 'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7';
  const bars = withFn(barsOf('| ' + [A8, A8, B8, A8].join(' | ') + ' |'), key), nb = bars.length, SO = G.ctBook().d.solos;
  const med = (xs) => xs.slice().sort((x, y) => x - y)[xs.length >> 1];
  const meas = (bpm, dt, pre) => {
    if (pre) pre();
    try {
      let notes = 0, busy = 0, far = 0, picks = 0, lone = 0; const lens = [];
      for (let seed = 1; seed <= 2; seed++) {
        let st = null; const f = [];
        for (let cyc = 0; cyc < 4; cyc++) {
          const r = G.planCycle(bars, { rng: rngOf(seed * 100 + cyc), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm, two: true, key, orn: true, pass: true, ten: true, pent: true, dt, pan: { bars: 32, at: 0 } });
          st = r.state;
          (dt ? r.eng.plan : r.plan).forEach((p) => { if (!p) return; picks++; const x = SO[p.s].bpm / (dt ? 2 * bpm : bpm); if (!(x > 0.65 && x < 1.55)) far++; });
          r.bars.forEach((ns, b) => { notes += ns.length; if (ns.length >= 9) busy++; ns.forEach((q) => f.push(Object.assign({ s: (cyc * nb + b) * 4 + q.at }, q))); });
        }
        f.sort((a, b) => a.s - b.s);
        let cur = null; const ph = [];
        f.forEach((q, i) => { const p = f[i - 1]; if (!cur || q.ps || (p && p.pe)) { cur = []; ph.push(cur); } cur.push(q); if (q.ps && q.pe) lone++; });
        ph.forEach((p) => { if (p.length >= 2) lens.push((p[p.length - 1].s + p[p.length - 1].dur - p[0].s) * 60 / bpm); });
      }
      return { per: notes / (8 * nb), busy: busy / (8 * nb), far: far / picks, len: med(lens), lone: lone / notes };
    } finally { G.setDt(true, true, true); }
  };
  const a62 = meas(62, false), d62 = meas(62, true), e62 = meas(62, true, () => G.setDt(false, true, true)), a100 = meas(100, false), d100 = meas(100, true), m100 = meas(100, true, () => G.setDt(true, true, false));
  ok(d62.per > 8.5 && d62.per / a62.per > 1.4, `♩62 마디당 ${a62.per.toFixed(1)} → ${d62.per.toFixed(1)}음`);
  ok(d100.per > 7.5 && d100.per / a100.per > 1.4, `♩100 마디당 ${a100.per.toFixed(1)} → ${d100.per.toFixed(1)}음`);
  ok(d62.busy > 0.4 && d100.busy > 0.4 && a62.busy < 0.25 && a100.busy < 0.25, `9음 넘는 마디 ♩62 ${(100 * a62.busy).toFixed(0)} → ${(100 * d62.busy).toFixed(0)}% · ♩100 ${(100 * a100.busy).toFixed(0)} → ${(100 * d100.busy).toFixed(0)}%`);
  ok(a62.far > 0.5 && d62.far < 0.15, `빠르기가 먼 솔로에서 빌린 마디 ♩62 ${(100 * a62.far).toFixed(0)} → ${(100 * d62.far).toFixed(0)}%`);
  ok(d62.len > 0.75 * a62.len && d62.len > 1.15 * e62.len, `문장 길이 ♩62: 끔 ${a62.len.toFixed(1)}초 · 켬 ${d62.len.toFixed(1)}초 · 엔진 빠르기의 표로 ${e62.len.toFixed(1)}초`);
  ok(d100.lone < m100.lone - 0.01 && d100.lone < 0.04, `숨 안에 혼자 선 음 ♩100: ${(100 * d100.lone).toFixed(1)}% (변주를 그대로 두면 ${(100 * m100.lone).toFixed(1)}%)`);
});

test('더블타임 — 키 밖 색은 곡의 빠르기로: 엔진이 ♩190을 넘는 ♩105 곡에서도 [블루노트] · [모달 인터체인지]가 나온다 (12-24 검토: 엔진 빠르기로 재서 0개였다) · 곡의 16분보다 짧은 색은 없다', () => {
  const key = { pc: 0, mode: 'major' }, bars = withFn(barsOf('| C | G | Am | F |'), key);
  let vari = 0, short = 0;
  for (let seed = 1; seed <= 3; seed++) {
    let state = null;
    for (let cyc = 0; cyc < 8; cyc++) {
      const r = G.planCycle(bars, { rng: rngOf(seed * 100 + cyc), state, nextFirst: bars[0].cells[0].chord, bpm: 105, key, feel: 'straight', two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true, blue: true, mi: true, dt: true, pan: { bars: 32, at: (cyc * 4) % 32 } });
      state = r.state; r.bars.forEach((ns) => ns.forEach((q) => { if (q.vari) { vari++; if (q.dur < 0.25 - 1e-6) short++; } }));
    }
  }
  ok(vari >= 6, `키 밖 색 ${vari}개`);
  ok(short === 0, `짧은 색 ${short}개`);
});

test('판이 늘 있게 — 판이 준 흐름을 그대로 쓴다: 구간 · 세기가 넘겨준 것과 같다 · 같은 흐름이면 단계와 상관없이 같은 뼈대 · 더블타임에서도 곡의 마디로 · 안 넘겨주면 예전대로', () => {
  const eq = (x, y, msg) => ok(JSON.stringify(x) === JSON.stringify(y), (msg || '') + ': ' + JSON.stringify(x).slice(0, 80) + ' ≠ ' + JSON.stringify(y).slice(0, 80));
  G.setCalm(true); try {
  const key = { pc: 0, mode: 'major' }, A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', bars = withFn(barsOf('| ' + [A8, A8, A8, A8].join(' | ') + ' |'), key), nb = bars.length;
  const F = G.panFlow(nb, 135, rngOf(77), null, 1), cut = (k) => F[k].slice(0, nb).concat([F[k][0]]), flow = { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last };
  eq(F.lv.length, nb, '판의 흐름은 판 길이만큼'); ok(new Set(F.role).size >= 2, '구간이 둘 넘게: ' + [...new Set(F.role)].join(' '));
  const o = (extra) => Object.assign({ state: null, nextFirst: bars[0].cells[0].chord, bpm: 135, key, two: true, fill: true, ct: true, pan: { bars: nb, at: 0, n: 1 } }, extra);
  const run = (seed, extra) => G.planCycle(bars, o(Object.assign({ rng: rngOf(seed) }, extra)));
  for (const seed of [3, 4]) {
    const full = run(seed, { orn: true, pass: true, ten: true, pent: true, flow }), calm = run(seed, { flow }), mid = run(seed, { orn: true, flow });
    eq(full.flow.role, flow.role.slice(0, nb), '구간은 넘겨준 그대로'); eq(full.flow.story, flow.story.slice(0, nb), '줄거리도'); eq(full.flow.lv, flow.lv.slice(0, nb), '세기도');
    eq(JSON.stringify(calm.state), JSON.stringify(full.state), '단계와 상관없이 같은 state'); eq(JSON.stringify(mid.state), JSON.stringify(full.state), '접근음 단계도');
    const at = (r) => new Map(r.bars.flatMap((ns, b) => ns.map((q) => [b + ':' + q.at.toFixed(3), q.midi])));
    const fa = at(full); let miss = 0; at(calm).forEach((m, k) => { if (fa.get(k) !== m) miss++; }); ok(miss === 0, '[코드톤]의 음이 [연주]에 그대로 (' + miss + ')');
    const other = run(seed + 50, { orn: true, pass: true, ten: true, pent: true, flow }); eq(other.flow.role, full.flow.role, '줄을 다른 주사위로 지어도 줄거리는 판의 것');
    const d = G.planCycle(bars, o({ rng: rngOf(seed), bpm: 90, orn: true, pass: true, ten: true, pent: true, dt: true, flow })); eq(d.bars.length, nb, '더블타임: 곡의 마디 수'); eq(d.flow.role, flow.role.slice(0, nb), '더블타임: 구간도 곡의 마디로 그대로');
    const a1 = run(seed, { orn: true, pass: true }), a2 = run(seed, { orn: true, pass: true, flow: null }); eq(JSON.stringify(a1.bars), JSON.stringify(a2.bars), '안 넘겨주면 예전대로');
  }
  const dense = (r, role) => { let n = 0, k = 0; r.bars.forEach((ns, b) => { if (flow.role[b] === role) { n += ns.length; k++; } }); return k ? n / k : null; };
  let pk = 0, cm = 0, np = 0, nc = 0; for (let seed = 10; seed < 30; seed++) { const F2 = G.panFlow(nb, 135, rngOf(seed * 7), null, 1), f2 = { lv: F2.lv.concat([F2.lv[0]]), role: F2.role.concat([F2.role[0]]), story: F2.story.concat([F2.story[0]]), last: F2.last }, r = run(seed, { orn: true, pass: true, flow: f2 }); r.bars.forEach((ns, b) => { if (f2.role[b] === 'peak') { pk += ns.length; np++; } else if (f2.role[b] === 'calm') { cm += ns.length; nc++; } }); }
  ok(np > 20 && nc > 20 && pk / np > cm / nc + 0.5, `판의 꼭대기 구간이 잔잔 구간보다 빽빽하다 (${(pk / np).toFixed(1)} ↔ ${(cm / nc).toFixed(1)}음)`);
  } finally { G.setCalm(false); }
});

test('판이 색까지 — 판이 연 칸에서만 색이 난다: 얼터드는 마이너로 풀리는 도미넌트에만 · 블루노트 · 모달 인터체인지는 3화음 칸에만 · 빈 계획이면 색 없음 · 같은 씨앗이면 같은 색 · 고조될수록 더 열림 · 안 넘겨주면 예전대로', () => {
  const eq = (x, y, msg) => ok(JSON.stringify(x) === JSON.stringify(y), (msg || '') + ': ' + JSON.stringify(x).slice(0, 80) + ' ≠ ' + JSON.stringify(y).slice(0, 80));
  const slotted = (bars) => { let k = 0; bars.forEach((b) => b.cells.forEach((c) => { c.slot = k++; })); return bars; };
  const SONGS = [
    ['| Dm7b5 | G7 | Cm7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | G7 |', { pc: 0, mode: 'minor' }, 130, 'swing'],
    ['| C | G | Am | F |', { pc: 0, mode: 'major' }, 100, 'straight'],
    ['| C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7 |', { pc: 0, mode: 'major' }, 110, 'swing'],
  ];
  let altN = 0, blueN = 0, miN = 0, lowOpen = 0, highOpen = 0;
  for (const [text, key, bpm, feel] of SONGS) {
    const bars = slotted(withFn(barsOf(text), key)), nb = bars.length, cyc = Math.max(1, Math.round(16 / nb)), flat = bars.flatMap((B, b) => B.cells.map((c) => ({ c, t: b * 4 + c.start })));
    eq(G.panColors(bars, { key, lv: [], cycles: cyc, rng: rngOf(1), bpm }).map((x) => Object.keys(x).length), Array(cyc).fill(0), '색을 안 주문하면 빈 계획');
    for (const seed of [2, 3, 4, 5]) {
      const F = G.panFlow(nb * cyc, bpm, rngOf(seed * 31), null, 1), po = { key, lv: F.lv, cycles: cyc, blue: true, mi: true, alt: true, bpm, nextFirst: bars[0].cells[0].chord };
      const plan = G.panColors(bars, Object.assign({ rng: rngOf(seed * 97) }, po));
      eq(plan, G.panColors(bars, Object.assign({ rng: rngOf(seed * 97) }, po)), '같은 씨앗이면 같은 색'); eq(plan.length, cyc, '바퀴마다 하나');
      plan.forEach((cp) => Object.keys(cp).forEach((sl) => { // 열린 칸은 그 색이 될 수 있는 칸
        const i = flat.findIndex((x) => x.c.slot === +sl), c = flat[i].c, nx = (flat[i + 1] || flat[0]).c.chord, k = cp[sl];
        if (k === 'alt') ok(G.famOf(c.chord) === 'd' && modN(nx.rootPc - c.chord.rootPc, 12) === 5 && G.famOf(nx) === 'm', '얼터드는 마이너로 풀리는 도미넌트에만: ' + c.chord.symbol + ' → ' + nx.symbol);
        else if (k === 'mi') ok(c.chord.tones.length === 3 && [0, 5].includes(modN(c.chord.rootPc - key.pc, 12)), '모달 인터체인지는 I · IV 3화음에만: ' + c.chord.symbol);
        else ok(k === 'blue' && (c.chord.tones.length === 3 || G.famOf(c.chord) === 'd'), '블루노트는 3화음 칸(블루스 결이면 도미넌트)에만: ' + c.chord.symbol);
      }));
      let state = null, stateOff = null, stateCalm = null;
      for (let c = 0; c < cyc; c++) {
        const cut = (k) => F[k].slice(c * nb, c * nb + nb).concat([F[k][(c * nb + nb) % F[k].length]]), flow = { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last };
        const o = (extra) => Object.assign({ rng: rngOf(seed * 1000 + c), nextFirst: bars[0].cells[0].chord, bpm, key, feel, two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true, blue: true, mi: true, alt: true, pan: { bars: nb * cyc, at: c * nb, n: 1 }, flow }, extra);
        const r = G.planCycle(bars, o({ state, colorPlan: plan[c] })), cp = plan[c];
        r.bars.forEach((ns, b) => ns.forEach((q) => {
          const k = q.alt ? 'alt' : q.vari ? (q.variKind === 'b3' || q.variKind === 'b5' ? 'blue' : 'mi') : null; if (!k) return;
          if (k === 'alt') altN++; else if (k === 'blue') blueN++; else miN++;
          const t = b * 4 + q.at, here = flat.reduce((a, x) => (x.t <= t + 1e-9 ? x : a), flat[0]), nxt = flat.find((x) => x.t > t + 1e-9 && x.t <= t + 0.76) || (t + 0.76 >= nb * 4 ? flat[flat.length - 1] : null); // 당겨 친 음은 다음 칸의 것 (바퀴 끝에서는 엔진이 마지막 칸으로 봄)
          ok(cp[here.c.slot] === k || (nxt && cp[nxt.c.slot] === k), `판이 안 연 칸에 ${k} (${text.slice(0, 18)} 씨앗 ${seed} 바퀴 ${c} 마디 ${b} ${q.at})`);
        }));
        const none = G.planCycle(bars, o({ state, colorPlan: {} })); ok(!none.bars.some((ns) => ns.some((q) => q.alt || q.vari)), '빈 계획이면 색 단추를 켜도 색 없음');
        const off = G.planCycle(bars, o({ state: stateOff, blue: false, mi: false, alt: false, colorPlan: plan[c] })); ok(!off.bars.some((ns) => ns.some((q) => q.alt || q.vari)), '색 단추를 끄면 판이 열어 놨어도 안 침');
        const calm = G.planCycle(bars, o({ state: stateCalm, orn: false, pass: false, ten: false, pent: false, colorPlan: plan[c] }));
        const strip = (st) => { const x = Object.assign({}, st); delete x.ctok; return JSON.stringify(x); };
        eq(strip(calm.state), strip(r.state), '단계와 상관없이 같은 뼈대'); eq(strip(off.state), strip(r.state), '색을 켜고 꺼도 다음 바퀴로 넘기는 것은 같다');
        state = r.state; stateOff = off.state; stateCalm = calm.state;
      }
      const a1 = G.planCycle(bars, { rng: rngOf(seed), state: null, nextFirst: bars[0].cells[0].chord, bpm, key, feel, two: true, fill: true, ct: true, orn: true, pass: true, blue: true, mi: true, alt: true }), a2 = G.planCycle(bars, { rng: rngOf(seed), state: null, nextFirst: bars[0].cells[0].chord, bpm, key, feel, two: true, fill: true, ct: true, orn: true, pass: true, blue: true, mi: true, alt: true, colorPlan: null });
      eq(JSON.stringify(a1.bars), JSON.stringify(a2.bars), '안 넘겨주면 예전대로');
    }
    if (text.includes('| C | G')) for (let seed = 1; seed <= 20; seed++) { // 세기가 낮은 판 ↔ 높은 판: 고조될수록 색이 더 열린다
      const n = (lv) => G.panColors(bars, { key, lv: Array(nb * 8).fill(lv), cycles: 8, blue: true, mi: true, rng: rngOf(seed * 13), bpm }).reduce((a, x) => a + Object.keys(x).length, 0);
      lowOpen += n(-0.5); highOpen += n(1);
    }
  }
  ok(altN > 10 && blueN > 3, `색이 실제로 난다 (얼터드 ${altN} · 블루노트 ${blueN} · 모달 ${miN})`);
  ok(highOpen > lowOpen * 1.2, `고조된 판이 색을 더 연다 (${highOpen} ↔ ${lowOpen}칸)`);
});

test('판이 곡을 읽는 법 — 형식: AABA · 블루스 · 짧은 루프의 구간을 짐작 · 판의 줄거리에 구간 자리가 실려 간다 · 줄거리의 경계가 구간 줄에 더 자주 · 형식을 받으면 코러스 끝 · 고조되는 경계 앞 필인이 준다 · 단계와 상관없이 같은 뼈대 · 안 넘겨주면 예전대로', () => {
  const eq = (x, y, msg) => ok(JSON.stringify(x) === JSON.stringify(y), (msg || '') + ': ' + JSON.stringify(x).slice(0, 90) + ' ≠ ' + JSON.stringify(y).slice(0, 90));
  const A = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', A2 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7 |', B = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
  const lab = (t) => G.formOf(barsOf(t)).map((x) => x.label + x.len).join(' ');
  eq(lab(A + A2 + B + A), 'A8 A8 B8 A8', 'AABA (끝 두 마디가 달라도 같은 구간)'); eq(lab(A + B), 'A8 B8', 'AB');
  eq(lab('| F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | D7 | Gm7 | C7 | F7 | C7 |'), 'A12', '12마디는 한 구간'); eq(lab('| C | G | Am | F |'), 'A4', '짧은 루프는 통째로');
  eq(lab(A + B + '| C | F | G | C |'), 'A8 B8 C4', '남는 네 마디는 마지막 구간'); eq(lab(A + A + '| C | G |'), 'A8 B10', '넷이 안 되게 남으면 앞 구간에 붙임');
  const key = { pc: 0, mode: 'major' }, bars = withFn(barsOf(A + A2 + B + A), key), nb = bars.length;
  const pf = G.panForm(bars, 2); eq(pf.starts, [0, 8, 16, 24, 32, 40, 48, 56], '판의 구간 줄'); eq(pf.cho.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), [31], '코러스 줄은 바퀴 사이에만 (판 끝은 아님)'); eq([pf.sk[0], pf.sk[7], pf.sk[8], pf.sl[20]], [0, 7, 0, 8], '구간 안 자리');
  const loop = G.panForm(barsOf('| C | G | Am | F |'), 8); eq(loop.starts, [0, 8, 16, 24], '네 마디 루프는 여덟 마디가 한 구간'); ok(!loop.cho.some(Boolean), '짧은 루프에는 코러스 줄이 없다');
  let on = 0, off = 0, n1 = 0, n0 = 0;
  for (let seed = 1; seed <= 200; seed++) { // 줄거리의 경계: 형식을 주면 구간 줄(8의 배수)에 더 자주
    const cutsOf = (F) => { const c = []; for (let i = 1; i < F.role.length; i++) if (F.role[i] !== F.role[i - 1]) c.push(i); return c; };
    const F1 = G.panFlow(32, 135, rngOf(seed * 7), null, 1, G.panForm(bars, 1)); G.setForm(null, null, 0); const F0 = G.panFlow(32, 135, rngOf(seed * 7), null, 1, G.panForm(bars, 1)); G.setForm(); // 경계 옮기기를 끈 것과 견준다
    eq(F1.lv.length, 32, '판 길이'); eq(F1.sk.length, 32, '구간 자리가 줄거리에 실려 간다'); ok(G.panFlow(32, 135, rngOf(seed * 7), null, 1).sk === undefined, '형식을 안 주면 안 실림');
    cutsOf(F1).forEach((c) => { n1++; if (c % 8 === 0) on++; ok(c % 4 === 0, '경계는 네 마디 줄에: ' + c); }); cutsOf(F0).forEach((c) => { n0++; if (c % 8 === 0) off++; });
  }
  ok(on / n1 > off / n0 + 0.08, `줄거리의 경계가 구간 줄에 더 자주 (${(100 * on / n1).toFixed(0)}% ↔ ${(100 * off / n0).toFixed(0)}%)`);
  G.setCalm(true); try {
  let fillF = 0, fill0 = 0, endF = 0, end0 = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const form = G.panForm(bars, 2), F = G.panFlow(64, 135, rngOf(seed * 31), null, 2, form);
    const sl = (c, withForm) => { const cut = (k) => F[k].slice(c * nb, c * nb + nb).concat([F[k][(c * nb + nb) % F[k].length]]); const f = { lv: cut('lv'), role: cut('role'), story: cut('story'), last: F.last }; if (withForm) { f.sk = cut('sk'); f.sl = cut('sl'); f.cho = cut('cho'); } return f; };
    let st = null, st0 = null, stC = null;
    for (let c = 0; c < 2; c++) {
      const o = (extra) => Object.assign({ rng: rngOf(seed * 1000 + c), nextFirst: bars[0].cells[0].chord, bpm: 135, key, two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true, pan: { bars: 64, at: c * nb, n: 2 } }, extra);
      const r = G.planCycle(bars, o({ state: st, flow: sl(c, true) })), r0 = G.planCycle(bars, o({ state: st0, flow: sl(c, false) })), calm = G.planCycle(bars, o({ state: stC, flow: sl(c, true), orn: false, pass: false, ten: false, pent: false }));
      eq(JSON.stringify(calm.state), JSON.stringify(r.state), '형식을 받아도 단계와 상관없이 같은 뼈대');
      const fa = new Map(r.bars.flatMap((ns, b) => ns.map((q) => [b + ':' + q.at.toFixed(3), q.midi]))); let miss = 0; calm.bars.forEach((ns, b) => ns.forEach((q) => { if (fa.get(b + ':' + q.at.toFixed(3)) !== q.midi) miss++; })); ok(miss === 0, '[코드톤]의 음이 [연주]에 그대로 (' + miss + ')');
      const fills = (x) => x.bars.reduce((a, ns) => a + (ns.some((q) => q.fill) ? 1 : 0), 0); fillF += fills(r); fill0 += fills(r0);
      endF += r.bars[nb - 1].length; end0 += r0.bars[nb - 1].length;
      st = r.state; st0 = r0.state; stC = calm.state;
    }
  }
  ok(fillF < fill0, `형식을 받으면 필인이 준다 (${fillF} ↔ ${fill0}마디)`);
  const a1 = G.planCycle(bars, { rng: rngOf(5), state: null, nextFirst: bars[0].cells[0].chord, bpm: 135, key, two: true, fill: true, ct: true, orn: true, pass: true }), F = G.panFlow(32, 135, rngOf(9), null, 1), fl = { lv: F.lv.concat([F.lv[0]]), role: F.role.concat([F.role[0]]), story: F.story.concat([F.story[0]]), last: F.last };
  const b1 = G.planCycle(bars, { rng: rngOf(5), state: null, nextFirst: bars[0].cells[0].chord, bpm: 135, key, two: true, fill: true, ct: true, orn: true, pass: true, flow: fl }), b2 = G.planCycle(bars, { rng: rngOf(5), state: null, nextFirst: bars[0].cells[0].chord, bpm: 135, key, two: true, fill: true, ct: true, orn: true, pass: true, flow: Object.assign({ sk: null, sl: null, cho: null }, fl) });
  eq(JSON.stringify(b1.bars), JSON.stringify(b2.bars), '형식이 비어 있으면 예전대로'); ok(a1.bars.length === nb, '흐름 없이도 그대로 돈다');
  } finally { G.setCalm(false); }
});

test('판이 더블타임을 고른다 — 곡의 느낌으로 가른다: 스트레이트는 솔로만 잠깐(마디 토막 · 느릴수록 많이 · 고조된 데에 더) · 스윙은 다 같이만 (드물게 · 한 덩어리 · 첫 덩어리는 늘 평소 · 판에 한 번) · 같은 씨앗이면 같은 답', () => {
  const eq = (x, y, msg) => ok(JSON.stringify(x) === JSON.stringify(y), (msg || '') + ': ' + JSON.stringify(x).slice(0, 80) + ' ≠ ' + JSON.stringify(y).slice(0, 80));
  const share = (bpm) => { let on = 0, n = 0; for (let s = 1; s <= 300; s++) { const F = G.panFlow(64, bpm, rngOf(s * 7), null, 2), d = G.panDouble(F.lv, { cycles: 2, bars: 32, bpm, rng: rngOf(s * 13), feel: 'straight' }); eq([d.all.length, d.bars.length], [2, 64], '바퀴마다 · 마디마다'); ok(!d.all.some(Boolean), '스트레이트는 다 같이 안 간다'); d.bars.forEach((x) => { n++; if (x) on++; }); } return on / n; };
  const slow = share(62), mid = share(100), fast = share(125);
  ok(slow > mid + 0.15 && mid > fast + 0.08, `스트레이트: 느릴수록 많이 (♩62 ${(100 * slow).toFixed(0)}% · ♩100 ${(100 * mid).toFixed(0)}% · ♩125 ${(100 * fast).toFixed(0)}%)`);
  let hi = 0, lo = 0; for (let s = 1; s <= 300; s++) { const lv = Array(32).fill(-0.5).concat(Array(32).fill(0.8)), d = G.panDouble(lv, { cycles: 2, bars: 32, bpm: 125, rng: rngOf(s * 3), feel: 'straight' }); lo += d.bars.slice(0, 32).filter(Boolean).length; hi += d.bars.slice(32).filter(Boolean).length; }
  ok(hi > lo * 1.5, `스트레이트: 고조된 데에 더 (${hi} ↔ ${lo}마디)`);
  for (const [nb, cyc, len] of [[32, 4, 32], [4, 8, 16], [12, 3, 12], [8, 6, 16]]) { // 스윙: 다 같이만
    let pans = 0; const where = {};
    for (let s = 1; s <= 400; s++) {
      const lv = Array(nb * cyc).fill(0).map((_, i) => (i < nb ? 0.9 : -0.5)), d = G.panDouble(lv, { cycles: cyc, bars: nb, bpm: 110, rng: rngOf(s * 11), feel: 'swing' });
      const on = d.all.map((x, c) => (x ? c : -1)).filter((c) => c >= 0);
      d.bars.forEach((x, b) => eq(x, d.all[Math.floor(b / nb)], '스윙: 솔로만 잠깐은 없다 (다 같이인 바퀴의 마디만)'));
      if (!on.length) continue;
      pans++; ok(on[0] * nb >= len, '판의 첫 덩어리는 평소대로'); ok(on.every((c, k) => k === 0 || c === on[k - 1] + 1), '한 덩어리 (이어진 바퀴들)'); ok(on.length * nb >= Math.min(len, 12) && on.length * nb <= len + nb, '덩어리 길이: ' + on.length * nb); where[on[0]] = (where[on[0]] || 0) + 1;
      eq(d, G.panDouble(lv, { cycles: cyc, bars: nb, bpm: 110, rng: rngOf(s * 11), feel: 'swing' }), '같은 씨앗이면 같은 답');
    }
    ok(pans > 400 * 0.15 && pans < 400 * 0.45, `스윙 ${nb}마디 × ${cyc}: 드물게 — 안 나오는 판이 더 많다 (${pans}/400)`); ok(Object.keys(where).length >= (nb * cyc >= 3 * len ? 2 : 1), '자리는 세기와 상관없이 여러 덩어리에: ' + JSON.stringify(where));
  }
  let a0 = 0, a1 = 0, a2 = 0; for (let s = 1; s <= 400; s++) { const o = { cycles: 1, bars: 32, bpm: 110, feel: 'swing' }; if (G.panDouble(Array(32).fill(0), Object.assign({ rng: rngOf(s) }, o)).all[0]) a0++; if (G.panDouble(Array(32).fill(0), Object.assign({ rng: rngOf(s), first: false }, o)).all[0]) a1++; if (G.panDouble(Array(32).fill(0), Object.assign({ rng: rngOf(s), first: false, prevAll: true }, o)).all[0]) a2++; }
  ok(a0 === 0 && a2 === 0 && a1 > 60 && a1 < 180, `덩어리가 하나뿐인 판(32마디 한 코러스): 첫 판 · 앞 판이 더블타임이었으면 안 가고, 아니면 드물게 판째로 (${a0} · ${a1} · ${a2})`);
});

test('한 바퀴 안에서 몇 마디만 더블타임 (dtBars) — 고른 마디 둘레만 잘게 · 그 밖은 평소 줄 그대로 · 단계와 상관없이 같은 자리에서 잇고 타겟음이 같다 · 음이 마디 안 · 전부 끄면 예전과 같다 · 다음 바퀴로 둘 다 이어진다', () => {
  const eq = (x, y, msg) => ok(JSON.stringify(x) === JSON.stringify(y), (msg || '') + ': ' + JSON.stringify(x).slice(0, 90) + ' ≠ ' + JSON.stringify(y).slice(0, 90));
  const key = { pc: 0, mode: 'major' }, A8 = 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', bars = withFn(barsOf('| ' + [A8, A8, A8, A8].join(' | ') + ' |'), key), nb = bars.length;
  bars.forEach((B, b) => B.cells.forEach((c, i) => { c.slot = b; }));
  const want = bars.map((_, b) => (b >= 8 && b < 11) || (b >= 20 && b < 22));
  G.setCalm(true); try {
  for (const seed of [2, 3, 4]) {
    const o = (extra) => Object.assign({ rng: rngOf(seed), state: null, nextFirst: bars[0].cells[0].chord, bpm: 100, key, two: true, fill: true, ct: true, orn: true, pass: true, ten: true, pent: true }, extra);
    const mix = G.planCycle(bars, o({ dtBars: want })), plain = G.planCycle(bars, o({})), off = G.planCycle(bars, o({ dtBars: bars.map(() => false) })), calm = G.planCycle(bars, o({ dtBars: want, orn: false, pass: false, ten: false, pent: false }));
    const strip = (r) => JSON.stringify(r.bars);
    eq(strip(off), strip(plain), '전부 끄면 예전과 같은 줄'); ok(off.state.mix && off.state.n, '묶은 state');
    ok(mix.mixed && mix.mixed.length === 2, '토막 둘: ' + JSON.stringify(mix.mixed));
    const isD = bars.map(() => false); mix.mixed.forEach(([a, e]) => { ok(Math.abs(a - (a < 15 ? 8 : 20)) <= 1 && e - a >= 1, '고른 마디 둘레 (한 마디 안에서 옮김): ' + a + ' ~ ' + e); for (let b = a; b < e; b++) isD[b] = true; });
    mix.bars.forEach((ns, b) => { ns.forEach((q) => { ok(!!q.dt === isD[b], `더블타임 음은 고른 토막에만 (마디 ${b})`); ok(q.at >= -1e-9 && q.at < 4, '자리가 마디 안'); }); if (!isD[b] && (b === nb - 1 || !isD[b + 1]) && (b === 0 || !isD[b - 1])) eq(JSON.stringify(ns), JSON.stringify(plain.bars[b]), `토막 밖 마디 ${b}는 평소 줄 그대로`); });
    for (let b = 0; b + 1 < nb; b++) if (isD[b] !== isD[b + 1]) mix.bars[b].forEach((q) => ok(q.at + q.dur <= 4 + 1e-9, '이음매를 넘어 울리지 않는다'));
    eq(calm.mixed, mix.mixed, '단계와 상관없이 같은 자리 · 같은 옥타브에서 잇는다'); eq(JSON.stringify(calm.state), JSON.stringify(mix.state), '단계와 상관없이 같은 state');
    const tg = (r) => r.bars.map((ns) => ns.filter((q) => q.tg).map((q) => q.at.toFixed(3) + ':' + q.midi).join(' '));
    const fa = new Map(mix.bars.flatMap((ns, b) => ns.map((q) => [b + ':' + q.at.toFixed(3), q.midi]))); let miss = 0, n = 0; calm.bars.forEach((ns, b) => ns.forEach((q) => { n++; if (fa.get(b + ':' + q.at.toFixed(3)) !== q.midi) miss++; })); ok(miss <= n * 0.03, `[코드톤]의 음이 [연주]에 그대로 (${miss}/${n})`);
    const next = G.planCycle(bars, o({ rng: rngOf(seed + 100), state: mix.state, dtBars: want })); ok(next.state.mix && next.state.n && next.state.d, '다음 바퀴로 평소 줄 · 더블타임 줄이 둘 다 이어진다'); ok(next.bars.length === nb, '다음 바퀴');
    const allD = G.planCycle(bars, o({ dtBars: bars.map(() => true) })), dbl = G.planCycle(bars, o({ dt: true })); eq(strip(allD), strip(dbl), '전부 켜면 바퀴 통째 더블타임과 같다');
  }
  } finally { G.setCalm(false); }
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
