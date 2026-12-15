/* arrange.js 테스트 (연주자 모드의 판, 12-15): node tests/arrange.test.js — docs/band.md '15' */
const path = require('path');
['scene', 'arrange'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { arrange: A, scene: SC } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 판을 n개 이어 짠다 (앱처럼: 앞 판을 prev로)
function chain({ C = 8, bpm = 140, family = 'jazz', n = 4, seed = 1, soloOn = true, start = 0 } = {}) {
  const rng = rngOf(seed);
  const out = [];
  let prev = null;
  let s = start;
  for (let k = 0; k < n; k++) {
    const p = A.planStory({ start: s, C, bpm, family, soloOn, prev, first: !prev }, rng);
    out.push(p);
    prev = p;
    s = p.end;
  }
  return out;
}
const SHAPES = [[4, 120, 'jazz'], [8, 160, 'bossa'], [12, 140, 'shuffle'], [16, 90, 'funk'], [32, 220, 'jazz'], [64, 120, 'jazz'], [6, 100, 'pop'], [3, 70, 'ballad'], [1, 200, 'jazz']];

console.log('연주자 모드의 판 (arrange.js)');

test('판은 바퀴 경계에서 끝나고 판끼리 빈틈없이 이어진다 · 마디마다 세기 · 장면이 있다 (곡 모양 아홉 가지)', () => {
  SHAPES.forEach(([C, bpm, family], i) => {
    const ps = chain({ C, bpm, family, n: 5, seed: 10 + i });
    ps.forEach((p, k) => {
      ok(p.end % C === 0, `${C}마디 바퀴: 판 끝 ${p.end}이 바퀴 경계가 아님`);
      ok(p.len === p.end - p.start && p.bars.length === p.len, '판 길이');
      if (k) ok(p.start === ps[k - 1].end, '판 사이에 빈틈');
      ok(p.len >= 4, `판이 너무 짧다 (${p.len})`);
      p.bars.forEach((B) => { ok(B.I >= -1 && B.I <= 1 && B.G >= -1 && B.G <= 1, '세기 범위'); ok(B.scene && B.scene.name, '장면 없음'); });
      ok(p.parts[0].a === 0 && p.parts[p.parts.length - 1].b === p.len, '구간이 판을 다 덮지 않는다');
      p.parts.forEach((pt, j) => { ok(pt.b - pt.a >= 4, `구간이 네 마디보다 짧다 (${pt.name} ${pt.b - pt.a})`); if (j) ok(pt.a === p.parts[j - 1].b, '구간 사이 빈틈'); });
    });
  });
});

test('판의 길이는 줄거리에 드는 시간으로: 짧은 루프는 여러 바퀴, 긴 곡은 한두 바퀴 · 빠를수록 마디가 많이 든다', () => {
  const avg = (o) => { const ps = chain(Object.assign({ n: 12 }, o)); return ps.reduce((s, p) => s + p.len, 0) / ps.length; };
  const loop4 = chain({ C: 4, bpm: 120, n: 12, seed: 3 });
  ok(loop4.every((p) => p.cycles >= 3), `4마디 루프인데 판이 세 바퀴보다 짧다: ${loop4.map((p) => p.cycles)}`);
  const song32 = chain({ C: 32, bpm: 160, n: 12, seed: 4 });
  ok(song32.every((p) => p.cycles >= 1 && p.cycles <= 3), `32마디 곡의 판: ${song32.map((p) => p.cycles)}`);
  ok(avg({ C: 4, bpm: 240, seed: 5 }) > avg({ C: 4, bpm: 90, seed: 5 }) * 1.6, '빠른 곡의 판이 마디로 더 길어야 한다');
});

test('세기: 한 마디에 0.3 넘게 오르는 건 크래시나 한 번에 바뀌는 경계(앞 마디 필인)뿐 (짧은 쌓기는 0.5까지) · 쌓기는 오르고 내려놓기는 내린다', () => {
  SHAPES.forEach(([C, bpm, family], i) => {
    const ps = chain({ C, bpm, family, n: 6, seed: 40 + i });
    const all = [].concat(...ps.map((p) => p.bars));
    for (let k = 1; k < all.length; k++) {
      const up = all[k].I - all[k - 1].I;
      if (up > 0.3 && !(all[k].role === 'build' && up <= 0.5)) ok(all[k].jump || all[k].crash || all[k].kind || all[k - 1].kind, `${C}마디: ${k}마디에서 ${up.toFixed(2)} 뛰었는데 경계 표시가 없다`);
      if (up > 0.3 && all[k].jump) ok(all[k - 1].fill || all[k - 1].stop, `${C}마디: 한 번에 오르는 경계 앞 마디(${k - 1})에 필인이 없다`);
    }
    ps.forEach((p) => p.parts.forEach((pt) => {
      const a = p.bars[pt.a].I;
      const b = p.bars[pt.b - 1].I;
      if (pt.role === 'build' && pt.b - pt.a >= 4) ok(b > a + 0.25, `쌓기가 안 오른다 (${a.toFixed(2)} → ${b.toFixed(2)})`);
      if (pt.role === 'down' && pt.b - pt.a >= 4) ok(b < a - 0.2, `내려놓기가 안 내려간다 (${a.toFixed(2)} → ${b.toFixed(2)})`);
      if (pt.role === 'peak') ok(p.bars.slice(pt.a, pt.b).every((B) => B.I > 0.5), '꼭대기가 낮다');
      if (pt.role === 'calm') ok(p.bars.slice(pt.a, pt.b).every((B) => B.I < 0), '잔잔이 높다');
    }));
  });
});

test('큰 단위의 다양성: 여러 줄거리가 나오고, 뜨겁게 시작하는 판 · 잔잔하게 시작하는 판이 다 있고, 같은 줄거리가 연달아 잘 안 나온다', () => {
  const ps = chain({ C: 8, bpm: 140, n: 60, seed: 7 });
  const ids = new Set(ps.map((p) => p.story.id));
  ok(ids.size >= 6, `줄거리가 ${ids.size}가지뿐: ${[...ids]}`);
  ok(ps.some((p) => p.bars[0].I > 0.5) && ps.some((p) => p.bars[0].I < -0.3), '뜨겁게 시작 · 잔잔하게 시작이 둘 다 있어야');
  let same = 0;
  for (let k = 1; k < ps.length; k++) if (ps[k].story.id === ps[k - 1].story.id) same++;
  ok(same <= 8, `같은 줄거리가 연달아 ${same}번`);
  // 높게 끝난 판 다음은 대개 내려놓고 새로 (60% 넘게)
  const hiEnd = ps.slice(0, -1).map((p, k) => [p.lastI, ps[k + 1].bars[0].I]).filter(([e]) => e >= 0.5);
  ok(hiEnd.length >= 5 && hiEnd.filter(([, s]) => s < 0.3).length / hiEnd.length >= 0.5, `높게 끝난 뒤 내려놓기: ${hiEnd.map(([e, s]) => `${e.toFixed(1)}→${s.toFixed(1)}`).join(' ')}`);
});

test('다음 판: 짤 때 다음 줄거리를 고른다 · 그 줄거리로 다음 판이 짜인다 · 크게 다르면 판 끝 마디가 필인', () => {
  const ps = chain({ C: 8, bpm: 140, n: 30, seed: 9 });
  for (let k = 1; k < ps.length; k++) {
    ok(ps[k].story.id === ps[k - 1].next, '다음 줄거리가 지켜지지 않았다');
    const z = ps[k - 1].bars[ps[k - 1].len - 1];
    const b0 = ps[k].bars[0];
    if (Math.abs(b0.I - z.I) >= 0.3 || b0.change) ok(z.fill || z.stop, `판 경계(${ps[k].start})가 크게 바뀌는데 앞 마디 필인이 없다`);
  }
});

test('장면: 판 안의 프레이즈 칸에서만 바뀌고 · 바뀌기 앞 마디는 필인 · 일이 너무 잦지 않다 (장면은 평균 여덟 마디 넘게 간다)', () => {
  SHAPES.slice(0, 6).forEach(([C, bpm, family], i) => {
    const ps = chain({ C, bpm, family, n: 6, seed: 70 + i });
    let changes = 0;
    let bars = 0;
    ps.forEach((p) => p.bars.forEach((B, k) => {
      bars++;
      if (!B.change) return;
      changes++;
      const m = (((p.start + k) % C) + C) % C;
      ok(m % p.P === 0, `${C}마디 바퀴: 장면이 프레이즈 칸 밖(${m})에서 바뀐다`);
      if (k > 0) ok(p.bars[k - 1].fill || p.bars[k - 1].stop, '장면이 바뀌기 앞 마디에 필인이 없다');
    }));
    ok(bars / Math.max(1, changes) >= 8, `${C}마디: 장면이 ${(bars / Math.max(1, changes)).toFixed(1)}마디마다 바뀐다`);
  });
});

test('스톱 타임: 꼭대기 첫머리(쌓기 다음)나 긴 꼭대기의 마지막 프레이즈에 두 마디 · 판마다 하나쯤 · 재생 첫 네 마디는 아니다 · 끝나면 크래시로 같이 들어온다', () => {
  let seen = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const ps = chain({ C: 8, bpm: 160, n: 5, seed });
    ps.forEach((p, pi) => {
      const st = p.bars.map((B, k) => (B.stop ? k : -1)).filter((k) => k >= 0);
      if (!st.length) return;
      ok(st.length <= (p.len >= 48 ? 4 : 2), `스톱 마디가 ${st.length}개`);
      st.forEach((k) => { ok(p.bars[k].role === 'peak', '스톱이 꼭대기 밖에'); ok(p.bars[k].scene.stops > 0, '스톱이 없는 장면에서 스톱'); });
      if (pi === 0) ok(st[0] >= 4, '재생 첫 네 마디에 스톱');
      const after = st[st.length - 1] + 1;
      if (after < p.len) ok(p.bars[after].crash && p.bars[after].land, '스톱이 끝나는 마디에 크래시 · 같이 들어가기가 없다');
      seen++;
    });
  }
  ok(seen >= 10, `스톱 타임이 너무 드물다 (${seen})`);
});

test('기타(잼 파트너): 쌓는 동안 한 마디 앞서고 · 나서기는 밴드가 한 마디 늦게 따라오고 · 잼 파트너가 없으면 나서기 · 숨 고르기도 없다', () => {
  const ps = chain({ C: 8, bpm: 140, n: 20, seed: 11 });
  let shows = 0;
  ps.forEach((p) => {
    p.parts.forEach((pt) => {
      if (pt.role !== 'build') return;
      for (let k = pt.a; k < pt.b - 1; k++) ok(Math.abs(p.bars[k].G - p.bars[k + 1].I) < 1e-9 || p.bars[k].kind, '쌓기에서 기타가 한 마디 앞서지 않는다');
    });
    for (let k = 1; k < p.len; k++) {
      if (p.bars[k].kind === 'show' && p.bars[k - 1].kind !== 'show') {
        shows++;
        ok(p.bars[k].G - p.bars[k].I > 0.1, '나서는데 기타가 밴드보다 높지 않다');
      }
    }
  });
  ok(shows >= 3, `나서기가 너무 드물다 (${shows})`);
  const solo0 = chain({ C: 8, bpm: 140, n: 20, seed: 11, soloOn: false });
  ok(solo0.every((p) => p.bars.every((B) => !B.kind)), '잼 파트너가 없는데 나서기 · 숨 고르기가 있다');
});

test('음역 올림: 기타 세기를 따라 −3 ~ +4 반음 · 꼭대기는 높고 잔잔은 낮다', () => {
  const ps = chain({ C: 8, bpm: 140, n: 10, seed: 13 });
  ps.forEach((p) => p.bars.forEach((B) => {
    ok(B.lift >= -3 && B.lift <= 4, '음역 올림 범위');
    if (B.role === 'peak' && !B.kind) ok(B.lift >= 2, `꼭대기인데 음역이 ${B.lift}`);
    if (B.role === 'calm' && !B.kind) ok(B.lift <= -1, `잔잔인데 음역이 ${B.lift}`);
  }));
});

test('판이 바퀴 중간에서 시작해도(곡 중간부터 재생) 그 바퀴의 나머지를 판에 넣고 바퀴 경계에서 끝난다', () => {
  const rng = rngOf(21);
  const p = A.planStory({ start: 13, C: 8, bpm: 140, family: 'jazz', first: true }, rng);
  ok(p.start === 13 && p.end % 8 === 0 && p.end > 13, `${p.start} ~ ${p.end}`);
  const b = A.barAt(p, 13);
  ok(b && b.i === 0 && b.story.id === p.story.id && b.roleName, 'barAt');
  ok(A.barAt(p, 12) === null && A.barAt(p, p.end) === null, '판 밖은 null');
});

test('줄거리를 정해 두면(주문서 · 시험) 그 줄거리 · 구간 차례로 짠다 · 처음부터 뜨겁게는 첫 마디 크래시', () => {
  A.STORIES.forEach((st, i) => {
    const p = A.planStory({ start: 0, C: 8, bpm: 160, story: st.id, first: true }, rngOf(30 + i));
    ok(p.story.id === st.id, '줄거리');
    const roles = p.parts.map((x) => x.role);
    let j = 0;
    roles.forEach((r) => { while (j < st.parts.length && st.parts[j] !== r) j++; ok(j < st.parts.length, `${st.name}: 구간 차례가 어긋남 ${roles}`); j++; });
  });
  const hot = A.planStory({ start: 0, C: 8, bpm: 160, story: 'hot', first: true }, rngOf(5));
  ok(hot.bars[0].crash && hot.bars[0].I > 0.5, '처음부터 뜨겁게: 첫 마디가 크래시 · 높게');
});

test('재생 중 드럼 패턴을 바꾸면(rescene) 그 마디부터 장면만 새 묶음으로 · 앞 마디 · 세기 · 스톱은 그대로', () => {
  const rng = rngOf(41);
  const p = A.planStory({ start: 0, C: 8, bpm: 140, family: 'jazz', first: true }, rng);
  const before = p.bars.map((B) => ({ I: B.I, stop: B.stop, scene: B.scene.id }));
  const from = Math.min(p.len - 1, 8);
  A.rescene(p, 'bossa', from, rng, null);
  ok(p.family === 'bossa', '묶음');
  p.bars.forEach((B, k) => {
    ok(B.I === before[k].I && B.stop === before[k].stop, '세기 · 스톱이 바뀌었다');
    if (k < from) ok(B.scene.id === before[k].scene, '앞 마디 장면이 바뀌었다');
    else ok(SC.SCENES.bossa.includes(B.scene), '새 마디가 보사 장면이 아니다');
  });
  ok(p.bars[from].change || p.bars[from].scene.id === before[from - 1].scene, '바뀐 첫 마디 표시');
});

test('describe · curve: 사람이 읽는 판 한 줄', () => {
  const p = A.planStory({ start: 0, C: 8, bpm: 140, story: 'arch', first: true }, rngOf(2));
  const d = A.describe(p);
  ok(/^산 \(\d+(\.\d)?바퀴\): 잔잔 \d+ · 쌓기 \d+ · 꼭대기 \d+/.test(d) && /→ 다음: /.test(d), d);
  ok(A.curve(p).length === p.len, 'curve 길이');
});

test('판 묶음 테이크 (12-15): 칸에 쓰는 짧은 이름 · 판 옮기기(shift) · 판이 걸친 바퀴(cyclesOf)', () => {
  A.STORIES.forEach((s) => ok(s.short && [...s.short].length <= 3, `${s.name}: 짧은 이름 ${s.short}`));
  const p = A.planStory({ start: 0, C: 8, bpm: 140, story: 'build', first: true }, rngOf(9));
  ok(p.story.short === '올리기', p.story.short);
  // 옮겨도 같은 판: 마디 · 구간을 함께 쓰고, 옮긴 자리에서 읽으면 같은 마디
  const q = A.shift(p, 24);
  ok(q.start === p.start + 24 && q.end === p.end + 24 && q.bars === p.bars && q.parts === p.parts, '옮긴 판');
  for (let b = p.start; b < p.end; b++) ok(JSON.stringify(A.barAt(q, b + 24)) === JSON.stringify(A.barAt(p, b)), `옮긴 판의 ${b}마디`);
  ok(A.shift(p, 0) === p, '0이면 그대로');
  // 바퀴: 바퀴 머리에서 시작한 판 · 바퀴 중간에서 시작한 판(그 바퀴도 센다)
  const c = A.cyclesOf(p, p.start + 9);
  ok(c.c0 === 0 && c.n === Math.round(p.len / 8) && c.at === 2, JSON.stringify(c));
  const m = A.planStory({ start: 5, C: 8, bpm: 140, story: 'arch', first: true }, rngOf(3));
  const cm = A.cyclesOf(m, 5);
  ok(m.end % 8 === 0 && cm.c0 === 0 && cm.n === m.end / 8 && cm.at === 1, `중간 시작 ${JSON.stringify(cm)} (${m.start}~${m.end})`);
  ok(A.cyclesOf(m, m.end - 1).at === cm.n, '마지막 마디는 마지막 바퀴');
  // 1마디 2-5처럼 짧은 루프: 판 하나가 수십 바퀴 (칸이 바퀴마다면 넘친다 — 사용자: "32칸 생길까봐")
  const s1 = A.planStory({ start: 0, C: 1, bpm: 140, first: true }, rngOf(4));
  ok(A.cyclesOf(s1).n >= 16, `1마디 루프의 판: ${A.cyclesOf(s1).n}바퀴`);
});

test('리듬 줄거리 (12-15 저녁): 구간마다 폭 · 잔잔에 셋잇단·16분 없음 · 16분은 꼭대기만 · 쌓기는 오르기만 · 내려놓기는 내리기만 · 이웃 칸은 한 칸(정한 경계는 두 칸) · 판 경계도 · 빠르기', () => {
  let slots = 0; let tops = 0; let peaks = 0;
  SHAPES.forEach(([C, bpm, fam], si) => {
    for (let seed = 1; seed <= 12; seed++) {
      const plans = chain({ C, bpm, family: fam, n: 5, seed: seed * 31 + si });
      const top = A.RHY_TOP(bpm);
      let prevR = null;
      plans.forEach((p, k) => {
        const tag = `${C}마디 ${bpm} ${fam} 판${k} ${A.describe(p)} | ${A.rhythmLine(p)}`;
        ok(p.rhythm && p.rhythm.length && p.lastR === p.rhythm[p.rhythm.length - 1].R, '리듬 줄거리 ' + tag);
        p.bars.forEach((B, i) => ok(B.R != null && B.R >= B.Rlo && B.R <= B.Rhi && B.Rhi <= top && B.Rlo >= 0, `${i}마디 폭 ${B.Rlo}~${B.Rhi} 칸 ${B.R} · ${tag}`));
        p.rhythm.forEach((s, j) => {
          slots++;
          if (['calm', 'breath'].includes(s.role)) ok(s.R <= (bpm <= 92 ? 2 : 1) + (s.kind === 'show' ? 1 : 0), `잔잔에 ${A.RHY_NAMES[s.R]} · ${tag}`);
          if (s.R === 4) ok(s.role === 'peak', `꼭대기 밖 16분 (${s.role}) · ${tag}`);
          const pv = j ? p.rhythm[j - 1].R : prevR;
          if (pv != null) ok(Math.abs(s.R - pv) <= (s.jump ? 2 : 1), `이웃 칸 ${pv} → ${s.R} (jump ${s.jump}) · ${tag}`);
          const inPart = j > 0 && p.rhythm[j - 1].part === s.part; // 오르기만 · 내리기만은 그 구간 안에서
          if (s.dir === 'up' && inPart) ok(s.R >= pv, `쌓다가 내려감 ${pv} → ${s.R} · ${tag}`);
          if (s.dir === 'down' && inPart) ok(s.R <= pv, `내려놓다가 오름 ${pv} → ${s.R} · ${tag}`);
          if (s.dir) ok(s.lo === s.R && s.hi === s.R, '쌓기 · 내려놓기는 칸 하나로 못박음');
        });
        // 꼭대기는 가장 잘게까지 (꼭대기 마지막 칸이 다음 구간으로 두 칸 넘게 떨어져야 하면 한 칸 아래)
        p.parts.filter((pt) => pt.role === 'peak').forEach((pt) => { peaks++; const rs = p.rhythm.filter((s) => s.a >= pt.a && s.a < pt.b).map((s) => s.R); if (Math.max(...rs) >= top - 1) tops++; });
        prevR = p.lastR;
      });
    }
  });
  ok(tops >= peaks * 0.97, `꼭대기가 가장 잘게(또는 한 칸 아래)까지 ${tops}/${peaks}`);
  // 빠르기: 느린 곡은 한 칸 위 · 빠른 곡은 가장 잘게가 셋잇단(166~215) · 8분(216~)
  ok(A.rhythmBand('calm', 66).lo === 1 && A.rhythmBand('calm', 140).lo === 0, '느린 곡의 잔잔은 4분부터');
  ok(A.RHY_TOP(140) === 4 && A.RHY_TOP(200) === 3 && A.RHY_TOP(230) === 2, '빠른 곡의 가장 잘게');
  // 판을 옮겨도 같은 줄거리 (기록한 판을 다시 칠 때)
  const p = A.planStory({ start: 0, C: 8, bpm: 140, story: 'arch', first: true }, rngOf(5));
  const q = A.shift(p, 16);
  for (let b = p.start; b < p.end; b++) ok(JSON.stringify(A.barAt(q, b + 16).rhythm) === JSON.stringify(A.barAt(p, b).rhythm), '옮긴 판의 리듬');
  ok(slots > 500, `칸 ${slots}`);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
if (fail) process.exit(1);
