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
test('코드톤 2판: 꾸밈 없이 켜면 모든 음이 그 순간 코드의 코드톤 · 마디당 음이 뼈대의 1.6배 넘게 · 코드톤 음은 앞뒤 음에서 7반음 안 · 가이드톤에 내려앉는 코드톤은 평균 4반음 안 · 음끼리 안 겹침 · 숨 마디는 그대로 · 음역 F3 ~ F5', () => {
  let nCt = 0, nSk = 0, lands = [];
  for (const text of ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', '| C6 | Am7 | Dm7 G7sus4 | C |', '| Bm7b5 E7 | Am6 | D7alt | Gmaj7 |', '| C G | Am F | C G | F G |']) {
    const bars = barsOf(text);
    for (const feel of ['swing', 'straight']) {
      let s0 = null, s1 = null;
      for (let cyc = 0; cyc < 20; cyc++) {
        const o = (st) => ({ rng: rngOf(cyc * 17 + text.length), state: st, nextFirst: bars[0].cells[0].chord, feel });
        const r0 = G.planCycle(bars, o(s0)), r1 = G.planCycle(bars, Object.assign(o(s1), { ct: true }));
        s0 = r0.state; s1 = r1.state;
        r0.bars.forEach((ns, b) => { nSk += ns.length; if (!r0.rhythms[b].includes('x')) ok(!r1.bars[b].length, '숨 마디에 음'); });
        const f = flatOf(bars, r1);
        nCt += f.length;
        f.forEach((q, i) => {
          ok(q.chord.tones.some((t) => t.pc === ((q.midi % 12) + 12) % 12), `${q.chord.symbol} 위의 ${q.midi} (${q.ct ? '코드톤' : '가이드톤'})`);
          ok(q.midi >= G.LO - 2 && q.midi <= G.HI + 3, '음역 ' + q.midi);
          const nx = f[i + 1];
          if (nx) ok(q.abs + q.dur * 2 <= nx.abs + 1e-9, `겹침 ${q.abs}+${q.dur * 2} > ${nx.abs}`);
          if (!q.ct) return;
          const pv = f[i - 1];
          if (pv) ok(Math.abs(q.midi - pv.midi) <= 7, `앞 음에서 ${Math.abs(q.midi - pv.midi)}반음`);
          if (nx) ok(Math.abs(nx.midi - q.midi) <= 7, `다음 음까지 ${Math.abs(nx.midi - q.midi)}반음`);
          if (nx && !nx.ct && !nx.orn) lands.push(Math.abs(nx.midi - q.midi));
        });
      }
    }
  }
  ok(nCt / nSk > 1.6, `음 수 ${(nCt / nSk).toFixed(2)}배`);
  const avg = lands.reduce((a, x) => a + x, 0) / lands.length;
  ok(avg <= 4, `가이드톤에 내려앉기 평균 ${avg.toFixed(2)}반음`);
});
test('코드톤 2판: 되풀이 — 뼈대가 두 마디 앞 리듬을 되풀이하면 촘촘한 리듬도 자주 되풀이하고, 그때 도수 자리(1 · 3 · 5 · 7)가 대개 같다', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  let eligible = 0, rhythmRep = 0, roleSame = 0, roleAll = 0, state = null;
  for (let cyc = 0; cyc < 60; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 900), state, nextFirst: bars[0].cells[0].chord, ct: true });
    state = r.state;
    const ctOf = (b) => r.bars[b].filter((q) => q.ct);
    for (let b = 2; b < bars.length; b++) {
      if (r.rhythms[b] !== r.rhythms[b - 2] || !ctOf(b).length || !ctOf(b - 2).length) continue;
      eligible++;
      const A = ctOf(b - 2), B = ctOf(b);
      if (A.map((q) => q.at).join() !== B.map((q) => q.at).join()) continue;
      rhythmRep++;
      A.forEach((q, k) => { roleAll++; const ca = chordOfNote(bars, q, b - 2), cb = chordOfNote(bars, B[k], b); if (ca.tones.findIndex((t) => t.pc === q.midi % 12) === cb.tones.findIndex((t) => t.pc === B[k].midi % 12)) roleSame++; });
    }
  }
  ok(eligible > 20 && rhythmRep / eligible > 0.4, `리듬 되풀이 ${rhythmRep}/${eligible}`);
  ok(roleSame / roleAll > 0.6, `도수 자리 같음 ${roleSame}/${roleAll}`);
});
test('코드톤 2판: 네 마디 곡선 — 네 마디 묶음마다 코드톤 음이 오르내린다 (가장 높은 음과 낮은 음이 평균 6반음 넘게 벌어짐)', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | Cmaj7 | A7 |');
  let spans = [], state = null;
  for (let cyc = 0; cyc < 30; cyc++) {
    const r = G.planCycle(bars, { rng: rngOf(cyc + 40), state, nextFirst: bars[0].cells[0].chord, ct: true });
    state = r.state;
    for (let g = 0; g < 2; g++) { const ms = r.bars.slice(g * 4, g * 4 + 4).flat().filter((q) => q.ct).map((q) => q.midi); if (ms.length >= 4) spans.push(Math.max(...ms) - Math.min(...ms)); }
  }
  const avg = spans.reduce((a, x) => a + x, 0) / spans.length;
  ok(avg > 6, `네 마디 안 폭 평균 ${avg.toFixed(1)}반음`);
});
test('코드톤을 켜고 꺼도 뼈대 · 꾸밈은 그대로 (같은 씨앗) · 둘 다 켜면 코드톤 → 꾸밈 → 가이드톤 차례', () => {
  const bars = barsOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  const strip = (r, keep) => r.bars.map((ns) => ns.filter(keep).map((q) => [q.at, q.midi, !!q.orn]));
  let s0 = null, s1 = null, s2 = null, both = 0;
  for (let cyc = 0; cyc < 20; cyc++) {
    const opt = (st, o) => Object.assign({ rng: rngOf(cyc + 50), state: st, nextFirst: bars[0].cells[0].chord }, o);
    const r0 = G.planCycle(bars, opt(s0, {})), r1 = G.planCycle(bars, opt(s1, { orn: true })), r2 = G.planCycle(bars, opt(s2, { orn: true, ct: true }));
    s0 = r0.state; s1 = r1.state; s2 = r2.state;
    ok(JSON.stringify(strip(r2, (q) => !q.ct)) === JSON.stringify(strip(r1, () => true)), '꾸밈까지 그대로 ' + cyc);
    ok(JSON.stringify(strip(r2, (q) => !q.ct && !q.orn)) === JSON.stringify(strip(r0, () => true)), '뼈대 그대로 ' + cyc);
    const f = flatOf(bars, r2);
    f.forEach((q, i) => {
      if (q.orn) ok(f[i + 1] && !f[i + 1].ct, '꾸밈 뒤엔 꾸밈이나 가이드톤');
      if (q.ct && f[i + 1] && f[i + 1].orn) both++;
    });
  }
  ok(both > 5, '코드톤 → 꾸밈으로 이어진 곳 ' + both);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
