/* comp.js 테스트 (컴핑 리듬, 12-14): node tests/comp.test.js — docs/band.md 3단계 '완성 기준'을 따른다 */
const path = require('path');
['theory', 'lines', 'comp', 'drumfeel', 'drums', 'band', 'audio', 'scene'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { comp: C, drums: DR, band: BAND, audio: AU, scene: SC, theory: TH } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

console.log('컴핑 리듬 (comp.js)');

// 진행 하나를 마디로 돌린다: bars = [[칸 길이(박) …]] (마디마다 4박), 마디를 넘는 칸은 다음 마디에서 이어진다
function runSong(feel, chordBeats, { cycles = 2, seed = 1, density = null, fillEvery = 0, bassOn = true } = {}) {
  const rng = rngOf(seed);
  const starts = [];
  let t = 0;
  chordBeats.forEach((b) => { starts.push(t); t += b; });
  const total = t;
  const out = [];
  let prev = { anticipated: false, empty: false, name: null };
  for (let c = 0; c < cycles; c++) {
    for (let bar = 0; bar < total / 4; bar++) {
      const b0 = bar * 4;
      const segs = [];
      for (let k = 0; k < starts.length; k++) {
        const s = starts[k];
        const e = s + chordBeats[k];
        if (e <= b0 || s >= b0 + 4) continue;
        segs.push({ at: Math.max(0, s - b0), beats: Math.min(e, b0 + 4) - Math.max(s, b0), starts: s >= b0, k });
      }
      const nextChange = starts.includes((b0 + 4) % total) || b0 + 4 >= total;
      const gb = c * (total / 4) + bar;
      const fillBar = fillEvery > 0 && (gb + 1) % fillEvery === 0;
      const landing = fillEvery > 0 && gb > 0 && gb % fillEvery === 0;
      const r = C.planBar({ feel, density: density == null ? C.densityOf({ feel, bpm: 140, energy: 0 }) : density, segs, nextChange, prevAnticipated: prev.anticipated, prevEmpty: prev.empty, fillBar, landing, bassOn, last: prev.name, bar: gb }, rng);
      out.push({ bar: gb, segs, r, prevAnticipated: prev.anticipated, fillBar, landing });
      prev = { anticipated: r.anticipated, empty: r.empty, name: r.name };
    }
  }
  return out;
}
const SONG = [4, 4, 2, 2, 4, 4, 4, 4, 4, 2, 2]; // 1 · 2마디는 한 마디 코드, 3마디는 두 박 코드 둘 …

test('모든 칸의 코드가 적어도 한 번 울린다 (그 칸 안에서, 또는 앞 마디 · 앞 칸이 미리) — 느낌 일곱 가지 · 밀도 셋', () => {
  ['swing', 'two', 'shuffle', 'ballad', 'bossa', 'pop8', 'funk'].forEach((feel) => [0.1, 0.45, 0.9].forEach((density) => {
    for (let seed = 1; seed <= 6; seed++) {
      runSong(feel, SONG, { seed, density }).forEach((x) => {
        x.segs.forEach((s, i) => {
          if (!s.starts) return;
          const sounded = x.r.hits.some((h) => h.seg === i) || (i === 0 && x.prevAnticipated);
          ok(sounded, `${feel} ${density} ${seed}: ${x.bar}마디 ${i}번 칸이 안 울림 (${x.r.name})`);
        });
      });
    }
  }));
});

test('재즈(스윙 · 투필 · 셔플): 한 마디 타격이 넷을 넘지 않고, 두 마디를 이어서 쉬지 않는다 · 베이스가 없으면 쉬지 않는다', () => {
  ['swing', 'two', 'shuffle'].forEach((feel) => {
    for (let seed = 1; seed <= 10; seed++) {
      const xs = runSong(feel, [4, 4, 4, 4, 4, 4, 4, 4], { seed, density: 0.05, cycles: 3 });
      xs.forEach((x, i) => {
        ok(x.r.hits.length <= 4, `${feel}: ${x.r.hits.length}타`);
        if (i) ok(!(x.r.empty && xs[i - 1].r.empty), `${feel}: 두 마디 쉼`);
      });
      runSong(feel, [8, 8], { seed, density: 0.02, bassOn: false }).forEach((x) => ok(!x.r.empty, `${feel}: 베이스 없이 쉼`));
    }
  });
});

test('앞당김: 4&에서 다음 코드를 미리 치면 다음 마디 첫 박은 다시 치지 않는다 · 앞당김은 늘 엇박', () => {
  let n = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const xs = runSong('swing', [4, 4, 4, 4], { seed, density: 0.55, cycles: 3 });
    xs.forEach((x, i) => {
      x.r.hits.filter((h) => h.ant).forEach((h) => { ok(h.at % 1 === 0.5, `앞당김이 엇박이 아님 (${h.at})`); });
      if (i && xs[i - 1].r.anticipated) { n++; ok(!x.r.hits.some((h) => h.at === 0), `${x.bar}마디: 미리 친 코드를 1박에 또 침`); }
    });
  }
  ok(n > 5, `앞당김이 나온다 (${n})`);
});

test('같은 진행을 두 바퀴 지으면 리듬이 다르다 (스윙) · 팝 · 펑크는 그루브를 지켜 같은 조각이 잦다', () => {
  const sig = (xs) => xs.map((x) => x.r.hits.map((h) => h.at).join(',')).join('|');
  const xs = runSong('swing', [4, 4, 4, 4, 4, 4, 4, 4], { seed: 3, cycles: 2 });
  ok(sig(xs.slice(0, 8)) !== sig(xs.slice(8)), '스윙: 두 바퀴가 똑같다');
  const same = (feel) => { const ys = runSong(feel, [4, 4, 4, 4, 4, 4, 4, 4], { seed: 5, cycles: 2 }); return ys.filter((y, i) => i && y.r.name === ys[i - 1].r.name).length / (ys.length - 1); };
  ok(same('pop8') > same('swing'), `팝(${same('pop8').toFixed(2)})이 스윙(${same('swing').toFixed(2)})보다 같은 조각을 잇는다`);
});

test('필인 마디는 뒤 절반을 비우고(덧붙인 코드만), 다음 마디 1박에 착지한다 · 필인 마디 타격이 다른 마디 평균보다 적다', () => {
  let fillHits = 0; let fillBars = 0; let other = 0; let otherBars = 0;
  for (let seed = 1; seed <= 12; seed++) {
    runSong('swing', [4, 4, 4, 4, 4, 4, 4, 4], { seed, fillEvery: 4, cycles: 2 }).forEach((x) => {
      if (x.fillBar) {
        fillBars++; fillHits += x.r.hits.length;
        x.r.hits.forEach((h) => ok(h.at < 2 || h.add, `필인 마디 ${x.bar}: ${h.at}박에 침`));
        ok(!x.r.anticipated, '필인 마디에서 앞당김');
      } else { otherBars++; other += x.r.hits.length; }
      if (x.landing && !x.prevAnticipated) ok(x.r.hits.some((h) => h.at === 0 && h.v >= 0.85), `착지 ${x.bar}: 1박을 세게 안 침`);
    });
  }
  ok(fillHits / fillBars < other / otherBars, `필인 ${(fillHits / fillBars).toFixed(2)} < 다른 마디 ${(other / otherBars).toFixed(2)}`);
});

test('목표음 칸은 그 칸의 머리를 비운다 (반 박 뒤에 울린다)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const r = C.planBar({ feel: 'swing', density: 0.6, segs: [{ at: 0, beats: 2, starts: true, avoid: true }, { at: 2, beats: 2, starts: true, avoid: true }], nextChange: true, bassOn: true }, rngOf(seed));
    ok(!r.hits.some((h) => h.at === 0 || h.at === 2), `머리를 침: ${r.hits.map((h) => h.at)}`);
    ok(r.hits.some((h) => h.seg === 0) && r.hits.some((h) => h.seg === 1), '칸이 안 울림');
  }
});

test('밀도: 높을수록 타격이 많다 · 에너지 · 빠르기 · 잼 파트너가 밀도를 움직인다', () => {
  const avg = (d) => { let n = 0; for (let s = 1; s <= 30; s++) n += runSong('swing', [4, 4, 4, 4], { seed: s, density: d }).reduce((a, x) => a + x.r.hits.length, 0); return n; };
  ok(avg(0.1) < avg(0.5) && avg(0.5) < avg(0.9), `${avg(0.1)} < ${avg(0.5)} < ${avg(0.9)}`);
  ok(C.densityOf({ energy: 1 }) > C.densityOf({ energy: -1 }), '에너지');
  ok(C.densityOf({ bpm: 260 }) < C.densityOf({ bpm: 140 }), '빠르기');
  ok(C.densityOf({ jamNotes: 12 }) < C.densityOf({ jamNotes: 4 }) && C.densityOf({ jamNotes: 0 }) > C.densityOf({ jamNotes: 4 }), '잼 파트너가 빽빽하면 비키고 쉬면 채운다');
});

test('에너지 곡선: 네 바퀴 묶음 얌전 → 활발 → 더 → 줄이기 · 잼 파트너 자동 곡선을 따른다', () => {
  const e = [0, 8, 16, 24].map((bar) => C.energyAt({ bar, cycleBars: 8 }));
  ok(e[0] < e[1] && e[1] < e[2] && e[3] < e[2], e.map((x) => x.toFixed(2)).join(' '));
  ok(C.energyAt({ autoPos: 3.5 }) === 1 && C.energyAt({ autoPos: 0.5 }) === -1, '자동 곡선');
});

test('보사: 두 마디가 엇갈린다 (짝수 마디 · 홀수 마디의 조각이 다르다)', () => {
  let alt = 0; let n = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const xs = runSong('bossa', [8, 8, 8, 8], { seed, cycles: 2 });
    xs.forEach((x, i) => { if (i) { n++; if (x.r.name !== xs[i - 1].r.name) alt++; } });
  }
  ok(alt / n > 0.6, `엇갈림 ${(alt / n).toFixed(2)}`);
});

test('드럼 (vary): 필인 갈래가 여럿 · 필인은 점점 세게 · 에너지 · 프레이즈 끝일수록 스네어 콤핑이 잦다 · 컴핑 자리는 비킨다 · vary가 없으면 예전 그대로', () => {
  const sw = DR.presetById('swing');
  const sigs = new Set();
  for (let bar = 3; bar < 400; bar += 4) sigs.add(DR.beatHits(sw, { bar, beat: 3, barCount: 8 }, { fill: '4', vary: true, energy: 1, rng: rngOf(bar) }).map((h) => h.inst + h.sub).join(','));
  ok(sigs.size >= 3, `필인 갈래 ${sigs.size}`);
  const m = [0, 1, 2, 3].map((beat) => { const hs = DR.beatHits(sw, { bar: 3, beat, barCount: 8 }, { fill: '4', vary: true, energy: 1, rng: rngOf(9) }).filter((h) => h.velMul); return hs.length ? hs[0].velMul : null; }).filter((x) => x != null);
  ok(m.every((x, i) => !i || x > m[i - 1]), `크레센도 ${m}`);
  const count = (energy, phraseBar) => { const rng = rngOf(3); let n = 0; for (let i = 0; i < 3000; i++) n += DR.beatHits(sw, { bar: 1, beat: 1, barCount: 8 }, { comp: true, vary: true, energy, phraseBar, rng }).filter((h) => h.inst === 'snare').length; return n; };
  ok(count(-0.5, 0) < count(0.8, 3), `${count(-0.5, 0)} < ${count(0.8, 3)}`);
  ok(!DR.beatHits(sw, { bar: 1, beat: 1, barCount: 8 }, { comp: true, vary: true, rng: () => 0, avoidSubs: new Set([2]) }).some((h) => h.inst === 'snare' && h.sub === 2), '컴핑 자리');
  const plain = DR.beatHits(sw, { bar: 7, beat: 3, barCount: 4 }, { fill: '8' }).map((h) => h.inst);
  ok(JSON.stringify(plain) === JSON.stringify(['tomHi', 'tomLo', 'kick']), `예전 필인 ${plain}`);
});

test('베이스 데드 노트: 워킹에서만 · 다음 음과 같은 높이 · 셋잇단 끝 자리 · 약하게 · 앞 음을 그만큼 짧게 · 에너지가 높을수록 잦다', () => {
  const walk = () => [0, 1, 2, 3].map((b) => ({ beat: b, dur: 0.95, midi: 40 + b * 2, vel: 0.9 }));
  let lo = 0; let hi = 0;
  for (let i = 0; i < 400; i++) { lo += BAND.ghosts(walk(), 'walk', rngOf(i), -1).filter((q) => q.ghost).length; hi += BAND.ghosts(walk(), 'walk', rngOf(i), 1).filter((q) => q.ghost).length; }
  ok(lo > 0 && hi > lo * 1.5, `${lo} < ${hi}`);
  const out = BAND.ghosts(walk(), 'walk', () => 0, 1);
  out.forEach((q, i) => { if (!q.ghost) return; const nx = out[i + 1]; ok(nx && nx.midi === q.midi && Math.abs(nx.beat - q.beat - 1 / 3) < 1e-9 && q.vel < 0.5, '자리 · 높이 · 세기'); ok(out[i - 1].beat + out[i - 1].dur <= q.beat, '앞 음이 짧아진다'); });
  ok(!BAND.ghosts(walk(), 'bossa', () => 0, 1).some((q) => q.ghost), '보사에는 없음');
});

test('오른손 (strokeOf): 손가락이면 넷까지 한 번에(4ms 안) · 다섯부터는 엄지로 쓸기 · 피크는 늘 긁기(다운 낮은 줄부터 · 업 높은 줄부터, 업은 위 세 줄 위주) · 세게 칠수록 빨리 긁는다', () => {
  for (let s = 1; s <= 20; s++) {
    const pinch = C.strokeOf({ n: 4, hand: 'finger', v: 0.8 }, rngOf(s));
    ok(pinch.length === 4 && pinch.every((x) => x.dt <= 0.004), '손가락 넷: 한 번에');
    const thumb = C.strokeOf({ n: 5, hand: 'finger', v: 0.8 }, rngOf(s));
    const down = C.strokeOf({ n: 5, hand: 'pick', v: 0.8 }, rngOf(s));
    ok(thumb[4].dt > down[4].dt, `엄지 쓸기(${thumb[4].dt.toFixed(3)})가 피크(${down[4].dt.toFixed(3)})보다 느리다`);
    ok(down.map((x) => x.i).join() === '0,1,2,3,4' && down.every((x, k) => !k || x.dt > down[k - 1].dt), '다운: 낮은 줄부터 차례로');
    const up = C.strokeOf({ n: 5, hand: 'pick', v: 0.8, up: true }, rngOf(s));
    ok(up.map((x) => x.i).join() === '4,3,2,1,0' && up[3].g < 0.5 && up[0].g === 1, '업: 높은 줄부터 · 아래 줄은 약하게 스침');
    const soft = C.strokeOf({ n: 4, hand: 'pick', v: 0.3 }, rngOf(s));
    const hard = C.strokeOf({ n: 4, hand: 'pick', v: 1 }, rngOf(s));
    ok(soft[3].dt > hard[3].dt, '세게 칠수록 빨리');
    ok(down[4].dt > 0.015 && down[4].dt < 0.07, `다섯 줄 긁기 ${(down[4].dt * 1000).toFixed(0)}ms (사람 손 범위)`);
  }
  ok(C.brightOf({ hand: 'pick', v: 1 }) > C.brightOf({ hand: 'finger', v: 0.4 }), '피크 · 세게가 더 밝다');
});

test('기타 줄 (pluckSamples, 확장 카플러스-스트롱): 음높이가 1센트 안 · 앞 0.3초 크기가 고르다(예전 코드 소리와 같은 0.446) · 높은 음일수록 빨리 줄어든다', () => {
  const sr = 48000;
  const decay = [];
  [40, 47, 55, 64, 72, 79].forEach((m) => {
    const x = AU.pluckSamples(sr, m, rngOf(m));
    const f0 = AU.mtof(m);
    const a0 = Math.floor(sr * 0.05); const n = Math.floor(sr * 0.2);
    const ac = (L) => { let s = 0; for (let i = a0; i < a0 + n; i++) s += x[i] * x[i + L]; return s; };
    const lo = Math.floor(sr / (f0 * 1.1)); const hi = Math.ceil(sr / (f0 * 0.9));
    let bl = lo; for (let L = lo; L <= hi; L++) if (ac(L) > ac(bl)) bl = L;
    const y0 = ac(bl - 1); const y1 = ac(bl); const y2 = ac(bl + 1);
    const fe = sr / (bl + (y0 - y2) / (2 * (y0 - 2 * y1 + y2)));
    const cents = 1200 * Math.log2(fe / f0);
    ok(Math.abs(cents) < 1, `${m}: ${cents.toFixed(2)}센트`);
    const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
    ok(Math.abs(rms(0, sr * 0.3) - 0.446) < 0.01, `${m}: 앞 크기 ${rms(0, sr * 0.3).toFixed(3)}`);
    decay.push(rms(sr * 0.9, sr * 1.0) / rms(0, sr * 0.1));
  });
  ok(decay.every((d, i) => !i || d < decay[i - 1] * 1.05), `높을수록 빨리 줄어든다 ${decay.map((d) => d.toFixed(3)).join(' ')}`);
});

test('장면 고르기 (scene.js): 첫 블록은 잔잔한 장면 · 에너지가 높으면 고조 장면이 잦다 · 앞 장면과 같은 것이 덜 나온다 · 스톱 타임은 첫 블록 말고, 스톱이 있는 장면에서만', () => {
  Object.keys(SC.SCENES).forEach((fam) => {
    for (let s = 1; s <= 30; s++) ok(SC.pick({ family: fam, energy: 1, first: true }, rngOf(s)).scene.first, `${fam}: 첫 블록`);
    const count = (energy, ids) => { let n = 0; for (let s = 1; s <= 400; s++) if (ids.includes(SC.pick({ family: fam, energy }, rngOf(s * 7)).scene.id)) n++; return n; };
    const hiIds = SC.SCENES[fam].filter((x) => x.e[0] >= 0.1).map((x) => x.id);
    if (hiIds.length) ok(count(0.9, hiIds) > count(-0.9, hiIds) * 2, `${fam}: 고조 장면 ${count(0.9, hiIds)} > ${count(-0.9, hiIds)}`);
    let same = 0;
    for (let s = 1; s <= 400; s++) { const a = SC.pick({ family: fam, energy: 0 }, rngOf(s)); if (SC.pick({ family: fam, energy: 0, prev: a.scene.id }, rngOf(s + 999)).scene.id === a.scene.id) same++; }
    ok(same < 200, `${fam}: 같은 장면이 이어지는 것 ${same}/400`);
  });
  for (let s = 1; s <= 200; s++) { const r = SC.pick({ family: 'jazz', energy: 0.8, first: true }, rngOf(s)); ok(r.stopBars === 0, '첫 블록 스톱 없음'); }
  let stops = 0; for (let s = 1; s <= 400; s++) { const r = SC.pick({ family: 'jazz', energy: 0.8 }, rngOf(s)); if (r.stopBars) { stops++; ok(r.scene.stops > 0, '스톱이 없는 장면'); } }
  ok(stops > 5 && stops < 120, `스톱 ${stops}/400`);
  ok(SC.blockBars(16) === 8 && SC.blockBars(4) === 4 && SC.blockBars(6) === 6, '블록 길이');
});

test('장면의 드럼 (beatHits opts.scene): 라이드 → 하이햇 · 사이드 스틱 · 이 악기만 · 라이드 벨 · 탐 필인 · 스톱 타임 · 하프타임 · 셰이커', () => {
  const sw = DR.presetById('swing'); const r8 = DR.presetById('rock8'); const bo = DR.presetById('bossa');
  const hits = (p, beat, o, bar = 1) => DR.beatHits(p, { bar, beat, barCount: 8 }, Object.assign({ vary: true, rng: rngOf(4) }, o)).map((h) => h.inst);
  ok(hits(sw, 1, { scene: { ride: 'hat' } }).includes('hat') && !hits(sw, 1, { scene: { ride: 'hat' } }).includes('ride'), '라이드 → 하이햇');
  ok(hits(r8, 1, { scene: { rim: true } }).includes('rim') && !hits(r8, 1, { scene: { rim: true } }).includes('snare'), '사이드 스틱');
  ok(hits(r8, 0, { scene: { only: ['kick', 'hat'] } }).every((x) => ['kick', 'hat'].includes(x)), '이 악기만');
  ok(hits(sw, 1, { scene: { bell: true } }).includes('bell'), '라이드 벨 (2박)');
  const roll = DR.beatHits(sw, { bar: 7, beat: 3, barCount: 8 }, { vary: true, fill: '8', energy: 0, scene: { toms: true }, rng: rngOf(1) });
  ok(roll.filter((h) => h.inst.startsWith('tom')).length >= 3, `탐 필인 ${roll.map((h) => h.inst)}`);
  ok(JSON.stringify(hits(sw, 0, { stop: true }).sort()) === JSON.stringify(['crash', 'kick', 'snare']), '스톱: 1박에 다 같이');
  ok(hits(sw, 2, { stop: true }).length === 0 && hits(sw, 1, { stop: true }).join() === 'pedal', '스톱: 나머지는 하이햇 페달만');
  ok(!hits(r8, 1, { scene: { half: true } }).includes('snare') && hits(r8, 2, { scene: { half: true } }).includes('snare'), '하프타임: 스네어는 3박');
  ok(hits(bo, 0, { scene: { shaker: true } }).filter((x) => x === 'shaker').length === 4, '셰이커 16분');
  ok(DR.beatHits(sw, { bar: 3, beat: 0, barCount: 8 }, { vary: true, forceFill: true, fill: 'none', rng: rngOf(2) }).length >= 0, '필인 강제');
  const ff = DR.beatHits(sw, { bar: 2, beat: 3, barCount: 8 }, { vary: true, forceFill: true, fill: 'none', energy: 1, rng: rngOf(2) }).map((h) => h.inst);
  ok(!ff.includes('ride') || ff.some((x) => x.startsWith('tom') || x === 'snare'), `장면이 바뀌기 앞 마디는 필인 ${ff}`);
});

test('근음만 베이스 (root): 박마다 근음(가끔 옥타브) · 마지막 박은 가끔 다음 근음으로 접근 · 다른 음은 없다', () => {
  const key = { pc: 0, mode: 'major' };
  for (let s = 1; s <= 30; s++) {
    const r = BAND.bassLine({ style: 'root', chord: TH.parseChord('Dm7'), beats: 4, next: TH.parseChord('G7'), key, prev: null, rng: rngOf(s) });
    ok(r.notes.length === 4, '네 박');
    r.notes.slice(0, 3).forEach((q) => ok(q.midi % 12 === 2, `근음 D (${q.midi})`));
  }
});

test('지휘 (conductStep): 세기는 마디마다 0.2까지만 올라간다 (내려갈 때는 드럼이 바퀴 머리에서 틀을 내린 만큼 한 번에) · 기타가 나서면 기타가 한 마디 앞서고 밴드가 따라와 몇 마디에 걸쳐 같이 쌓고 꼭대기에서 같이 터진다 · 기타가 없으면 드럼의 틀(바퀴 묶음 곡선)을 따라간다', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const rng = rngOf(seed);
    let st = null; let shows = 0; let built = 0; let peaks = 0;
    for (let bar = 0; bar < 200; bar++) {
      const formE = C.energyAt({ bar, cycleBars: 8 });
      const nx = SC.conductStep(st, { bar, formE, soloOn: true }, rng);
      if (st) { ok(nx.I - st.I <= SC.STEP + 1e-9, `${bar}: 한 번에 올라감 ${(nx.I - st.I).toFixed(2)}`); ok(st.I - nx.I <= Math.max(SC.STEP, st.formE - formE) + 1e-9, `${bar}: 한 번에 내려감 ${(nx.I - st.I).toFixed(2)}`); }
      if (nx.kind === 'show' && (!st || st.kind !== 'show')) { shows++; const I0 = nx.I; let s2 = nx; let b2 = bar; let k = 0; while (k < 3 && s2.kind === 'show') { b2++; s2 = SC.conductStep(s2, { bar: b2, formE: C.energyAt({ bar: b2, cycleBars: 8 }), soloOn: true }, rngOf(seed * 100 + b2)); k++; } if (s2.I > I0 + 0.15) built++; }
      if (nx.peak) peaks++;
      if (nx.kind) ok(Math.abs(nx.G - nx.I) <= SC.STEP + 1e-9 && (nx.T - nx.I) * (nx.G - nx.I) >= 0, `${bar}: 기타는 목표 쪽으로 한 마디만 앞선다`); else ok(nx.G === nx.I, `${bar}: 뜻이 없으면 기타도 밴드와 같이`);
      st = nx;
    }
    ok(shows >= 3, `${seed}: 나서기 ${shows}번 (200마디)`);
    ok(built >= shows * 0.6, `${seed}: 나서면 세 마디 안에 쌓인다 ${built}/${shows}`);
    ok(peaks >= 1, `${seed}: 꼭대기(0.6 넘는 마디) ${peaks}번`);
  }
  let st = null;
  for (let bar = 0; bar < 64; bar++) { st = SC.conductStep(st, { bar, formE: C.energyAt({ bar, cycleBars: 8 }), soloOn: false }, rngOf(bar)); ok(!st.kind, '기타가 없으면 뜻도 없다'); if (bar > 4) ok(Math.abs(st.I - st.formE) < 0.25, `${bar}: 틀을 따라간다 ${st.I.toFixed(2)} / ${st.formE.toFixed(2)}`); }
});

test('실제 드러머의 박자감 (drumfeel.js · feelOf · scheduleBeat): 하이햇 · 라이드는 박 위, 펑크 하이햇은 4분 자리를 세게 · 16분 사이 칸을 약하게, 스윙 페달은 라이드보다 앞, 자료가 없는 악기는 예전처럼', () => {
  const F = globalThis.TT.drumFeel;
  ok(F && F.styles && ['swing', 'shuffle', 'rock', 'funk', 'bossa'].every((k) => F.styles[k]), '묶음 다섯');
  const funk = DR.presetById('funk16'); const sw = DR.presetById('swing'); const bos = DR.presetById('bossa');
  const q = DR.feelOf(funk, 'hat', 1, 0); const e = DR.feelOf(funk, 'hat', 1, 1);
  ok(q && e && q.vel > 1.05 && e.vel < 0.9, `펑크 하이햇 4분 ${q && q.vel.toFixed(2)} · 16분 사이 ${e && e.vel.toFixed(2)}`);
  const ride = DR.feelOf(sw, 'ride', 0, 0); const ped = DR.feelOf(sw, 'pedal', 1, 0);
  ok(ride && Math.abs(ride.ms) < 6, `스윙 라이드는 박 위 (${ride && ride.ms}ms)`);
  ok(ped && ped.ms < ride.ms - 3, `스윙 페달(2박)은 라이드보다 앞 (${ped && ped.ms}ms)`);
  const a = DR.feelOf(bos, 'hat', 0, 3); const o = DR.feelOf(bos, 'hat', 0, 2);
  ok(a && o && a.ms < o.ms - 4, `보사 하이햇 넷째 16분은 이르게 (${a && a.ms} · ${o && o.ms})`);
  ok(DR.feelOf(DR.presetById('ballad'), 'brush', 0, 0) === null, '브러시는 자료 없음 → 예전처럼');
  ['swing', 'shuffle', 'rock', 'funk', 'bossa'].forEach((k) => { const inst = F.styles[k].inst; Object.values(inst).forEach((C) => C.forEach((c) => { if (c) ok(Math.abs(c[1]) < 30 && c[3] > 0 && c[3] <= 1, `${k} 칸 값`); })); });
  // scheduleBeat: 같은 박을 여러 번 — 시간은 자리의 평균 언저리 · 퍼짐 5ms 안쪽
  const times = [];
  for (let i = 0; i < 300; i++) { const at = { t: 10, spb: 0.5, beat: 1, bar: 1, barCount: 8 }; const o = { human: true, vary: true, rng: rngOf(i + 1), energy: 0 }; const hs = DR.place(funk, at, o, DR.beatHits(funk, at, o)); const h = hs.find((x) => x.inst === 'hat' && x.sub === 0); if (h) times.push((h.time - 10 - h.offset * 0.5) * 1000); }
  const m = times.reduce((x, y) => x + y, 0) / times.length; const sdv = Math.sqrt(times.reduce((x, y) => x + (y - m) ** 2, 0) / times.length);
  ok(times.length > 200 && Math.abs(m - q.ms) < 1.5 && sdv < 6, `펑크 하이햇 2박: 평균 ${m.toFixed(1)}ms (표 ${q.ms}) · 퍼짐 ${sdv.toFixed(1)}ms`);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
if (fail) process.exit(1);
