/* drill.js 단위 테스트 — node tests/drill.test.js (연습: 코드 진행 위의 하농 · 곡에 붙은 이 곡 연습 song.drills) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'drill'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { theory: TH, lines: LN, drill: DR, fretboard: FB, Song } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const mod = (n, m) => ((n % m) + m) % m;

function slotsOf(text, key = { pc: 0, mode: 'major' }) {
  const ps = TH.parseProgression(text).slots;
  const keys = LN.localKeys(ps.map((s) => s.chord), key);
  let st = 0;
  return ps.map((s, i) => { const o = { chord: s.chord, key: keys[i], start: st, len: s.beats * 4 }; st += o.len; return o; });
}
const PROGS = [
  ['ii–V–I', '| Dm7 | G7 | Cmaj7 | Cmaj7 |'],
  ['반 마디씩', '| Cmaj7 A7 | Dm7 G7 |'],
  ['블루스', '| C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7 |'],
  ['마이너', '| Dm7b5 | G7b9 | Cm6 | Cm6 |', { pc: 0, mode: 'minor' }],
  ['3화음', '| C | Am | F | G |'],
  ['한 박 코드', '| Cmaj7 Dm7 Em7 Dm7 | G7 |'],
];
// 칸마다 음 묶기 (여러 바퀴 줄이면 바퀴 cy만)
const bySeg = (b, n, cy = 0) => { const out = Array.from({ length: n }, () => []); b.notes.forEach((x) => { if ((x.cyc || 0) === cy) out[x.seg].push(x); }); return out; };
const t16 = (x) => x.bar * 16 + x.at;
const KEYC = { pc: 0, mode: 'major' };
const BOXES = [{ set: 'all' }, { set: '543' }, { set: '321' }, { set: '654', fret: 5 }];

// 한 연습 줄 검사 (규칙 r, 칸 slots): 바퀴마다 칸마다 첫 박 착지 · 길이 · 착지 음 · 들어가기 · 셋잇단 박 머리 · 박스 칸 안
function check(b, slots, r0, tag, box) {
  const r = DR.cleanRule(r0);
  const all = DR.ornAll(r);
  const ps = slots.map(DR.prep);
  const G = DR.boxGeom(box, slots[0].key);
  const K = b.cycles || 1;
  ok(K >= 1 && K <= 24, `${tag} 바퀴 수 ${K}`);
  for (let cy = 0; cy < K; cy++) {
    const segs = bySeg(b, slots.length, cy);
    segs.forEach((ns, i) => {
      ok(ns.length > 0, `${tag} ${cy}바퀴 ${i}칸 음 없음`);
      eq(DR.snap3(t16(ns[0])), slots[i].start, `${tag} ${i}칸 첫 음은 칸 처음`);
      eq(DR.snap3(ns.reduce((s, x) => s + x.len, 0)), slots[i].len, `${tag} ${i}칸 길이`);
      ok(ns[0].land && ns.slice(1).every((x) => !x.land), `${tag} 착지 표시`);
      ok(DR.landOf(ps[i], r.land, r.mat).includes(mod(ns[0].midi, 12)), `${tag} ${cy}바퀴 ${i}칸 착지 ${ns[0].midi}가 착지 음이 아님`);
      ns.forEach((x) => ok(!x.x || x.ap, `${tag} 재료 밖 음은 들어가기로 고친 음만`));
      if (r.rh === 't8') ns.forEach((x) => { if (x.tri) ok(DR.snap3(t16(x) - (x.tri.k * 4) / 3) % 4 === 0, `${tag} 셋잇단은 박 머리부터`); });
      // 들어가기: 다음 착지 바로 앞 (공통음으로 그대로 남는 느린 칸은 빼고)
      const nx = (cy * slots.length + i + 1) % (K * slots.length);
      const next = bySeg(b, slots.length, Math.floor(nx / slots.length))[nx % slots.length][0].midi;
      const last = ns[ns.length - 1].midi;
      const dnOk = !!G.kind(next - 1); // 반음 아래가 박스에 있을 때만
      if (all) { // 음마다 꾸밈: 재료 음(꾸밈음 아닌 음)은 재료나 착지 음 · 꾸밈음 끝은 다음 음 바로 옆(온음 안)
        ns.forEach((x, q) => {
          if (!x.orn) { ok(x.land || !x.x || x.ap, `${tag} ${i}칸 재료 음`); return; }
          ok(x.ap && !x.land, `${tag} 꾸밈음 표시`);
          const to = q + 1 < ns.length ? ns[q + 1] : { midi: next };
          if (!to.orn) ok(Math.abs(to.midi - x.midi) <= 2 && to.midi !== x.midi, `${tag} ${cy}바퀴 ${i}칸 꾸밈음 ${x.midi} → ${to.midi}`);
        });
        return;
      }
      if (r.appr === 'above' && ns.length >= 3 && last !== next && [1, 2].some((dd) => G.kind(next + dd))) ok(last > next && last - next <= 2, `${tag} ${cy}바퀴 ${i}칸 윗음에서 ${last} → ${next}`);
      if (r.appr === 'over' && ns.length >= 2 && last !== next && dnOk && [1, 2].some((dd) => G.kind(next + dd))) ok(Math.abs(last - next) <= 2, `${tag} ${cy}바퀴 ${i}칸 넘었다 돌아오기 ${last} → ${next}`);
      if (r.appr !== 'none' && ns.length === 2 && last !== next && dnOk && [1, 2].some((dd) => G.kind(next + dd))) ok(Math.abs(last - next) <= 2 && last !== ns[0].midi, `${tag} ${cy}바퀴 ${i}칸 두 음 칸의 꾸밈음 ${ns[0].midi} ${last} → ${next}`);
      if (r.appr === 'below' && ns.length >= 3 && last !== next && dnOk) eq(last, next - 1, `${tag} ${cy}바퀴 ${i}칸 반음 아래에서`);
      if (r.appr === 'encl' && ns.length >= 3 && last !== next && dnOk) {
        eq(last, next - 1, `${tag} ${i}칸 감싸기 아래`);
        const up = ns[ns.length - 2].midi;
        if ([1, 2].some((dd) => G.kind(next + dd)) && !(ns.length === 3 && up === next - 2)) ok(up > next && up - next <= 2, `${tag} ${i}칸 감싸기 위 ${up} → ${next}`); // 박스 꼭대기(지판 끝)면 위 음이 없다
      }
    });
  }
  b.notes.forEach((x) => ok(x.place && FB.midiAt(x.place.string, x.place.fret) === x.midi, `${tag} 자리 ${x.midi}`));
  b.notes.forEach((x) => ok(G.fixed ? G.rows.some((w) => w.string === x.place.string && x.place.fret >= w.lo && x.place.fret <= w.hi) : G.strings.includes(x.place.string) && x.place.fret >= G.fret - 1 && x.place.fret <= G.fret + 4, `${tag} 박스 밖 ${x.midi} ${x.place.string}-${x.place.fret}`));
}
const leaps = (b) => { let m = 0; for (let i = 1; i < b.notes.length; i++) m = Math.max(m, Math.abs(b.notes[i].midi - b.notes[i - 1].midi)); return m; };

console.log('연습 (drill.js)');
test('단계: id 겹침 없음 · 부마다 단계 · 규칙은 깨끗한 값 · 템포 처음 < 목표 · 1단계는 가이드톤 2음 · 박스 안', () => {
  eq(new Set(DR.STAGES.map((s) => s.id)).size, DR.STAGES.length, 'id');
  DR.PARTS.forEach((p) => ok(DR.STAGES.some((s) => s.part === p.n), `${p.n}부 단계 없음`));
  DR.STAGES.forEach((s) => { eq(DR.cleanRule(s.rule), Object.assign({}, s.rule), s.id); ok(s.bpm[0] < s.bpm[1] && s.goal && s.ear && s.name, s.id); });
  const s1 = DR.STAGES[0];
  eq([s1.id, s1.rule.mat, s1.rule.rh], ['gt2', 'guide', 'h2']);
  ok(DR.STAGES.every((s) => !('reg' in s.rule)), '음역 축은 없다 (늘 박스 안)');
  ok(DR.STAGES.every((s, i) => i === 0 || s.part >= DR.STAGES[i - 1].part), '부 차례');
});
test('규칙 정리: 모르는 값은 기본 · 글자로 온 값(화면 data-*)도 받는다 · 설명 글', () => {
  eq(DR.cleanRule({ mat: 'x', rh: 'q', sq: 0, land: 4, reg: 'up', appr: 'y', at: 'z', hold: 3, dir: 0 }), Object.assign({}, DR.DEFAULT));
  eq(DR.cleanRule({ sq: '3', hold: '4', dir: '-1', land: '9' }), Object.assign({}, DR.DEFAULT, { sq: 3, hold: 4, dir: -1, land: '9' }));
  eq(DR.describe(DR.stageById('ctg3').rule), '코드톤 · 셋잇단 · 3음 묶음 · 이어서');
  eq(DR.describe(DR.stageById('or-o8').rule), '코드톤 · 8분 · 코드톤 착지 · 위로 · 넘었다 돌아오기 (음마다)');
  eq(DR.describe(DR.stageById('ap-b3').rule), '코드톤 · 8분 · 3도 착지 · 위로 · 반음 아래에서 (착지에)');
  eq(DR.describe(DR.cleanRule({ mat: 'up', rh: 'h2', appr: 'encl', at: 'all' })), '3·5·7·9 · 2분 · 코드톤 착지 · 위로 · 감싸기 (착지에)', '2분은 음마다 붙일 틈이 없다');
});
test('예전 규칙(12-08 밤에 뺀 것)은 가까운 새 규칙으로: 텐션 → 3·5·7·9 · 스케일 → 코드톤 + 음마다 윗음 · 긴 묶음 → 4음 · 음역은 없어짐', () => {
  const D = DR.DEFAULT;
  eq(DR.cleanRule({ mat: 'tens', rh: 'q4' }), Object.assign({}, D, { mat: 'up', rh: 'q4' }));
  eq(DR.cleanRule({ mat: 'scale', rh: 'e8', land: '3', reg: 'arch' }), Object.assign({}, D, { land: '3', appr: 'above', at: 'all' }));
  eq(DR.cleanRule({ mat: 'scale', appr: 'below', land: '3' }), Object.assign({}, D, { land: '3', appr: 'below', at: 'land' }), '골라 둔 들어가기는 그대로 착지에만');
  eq(DR.cleanRule({ mat: 'pent', sq: 7 }), Object.assign({}, D, { sq: 4 }), '펜타토닉 → 코드톤');
  const once = DR.cleanRule({ mat: 'scale', sq: 6, reg: 'home' });
  eq(DR.cleanRule(once), once, '두 번 해도 같다');
  ok(!('reg' in once));
});
test('맞춤(fit): 박자를 코드마다 — 박스 안 재료 음을 한 번쯤 훑게 · 좁은 박스에서 두 음을 떨지 않는다 · 넓은 박스는 고른 박자까지', () => {
  const lens = (text, box, rule) => { const sl = slotsOf(text); const b = DR.build(sl, Object.assign({ land: 'any', rh: 'e8', fit: 1 }, rule), { key: KEYC, box }); return { b, per: bySeg(b, sl.length).map((ns) => ns.map((x) => x.len)), sl }; };
  const II = '| Dm7 | G7 | Cmaj7 | Cmaj7 |';
  // 가이드톤은 음 이름으로 센다: 3·2·1번줄 C 자리(도4~도5)의 Dm7은 도 · 파 · 도지만 두 음 (3도 · 7도 한 번씩)
  const two = [0, 1, 2, 3].map(() => [8, 8]);
  eq(lens(II, { set: '321' }, { mat: 'guide' }).per, two, '가이드톤: 한 마디에 2분 둘');
  const wide = lens(II, { set: 'all' }, { mat: 'guide' });
  eq(wide.per, two, '6줄 전체에서도 두 음 (옥타브를 뛰어다니지 않는다)');
  bySeg(wide.b, 4).forEach((ns, i) => ok(mod(ns[0].midi, 12) !== mod(ns[1].midi, 12), `${i}칸: 3도와 7도 한 번씩`));
  const g321 = bySeg(lens(II, { set: '321' }, { mat: 'guide' }).b, 4);
  eq([g321[0][1].midi, g321[1][1].midi], [g321[1][0].midi, g321[2][0].midi], 'Dm7의 파 → G7의 파 · G7의 시 → Cmaj7의 시 (같은 음은 그대로)');
  eq(lens(II, { set: '321' }, { mat: 'chord' }).per, [0, 1, 2, 3].map(() => [4, 4, 4, 4]), '코드톤: 4분');
  eq(lens('| Dm7 G7 | Cmaj7 A7 |', { set: '321' }, { mat: 'guide' }).per, [0, 1, 2, 3].map(() => [4, 4]), '반 마디 코드: 4분');
  eq(lens('| Cmaj7 Dm7 Em7 Dm7 | G7 |', { set: '321' }, { mat: 'guide' }).per, [[2, 2], [2, 2], [2, 2], [2, 2], [8, 8]], '한 박 코드: 8분 둘');
  eq(lens(II, { set: 'all' }, { mat: 'chord' }).per, [0, 1, 2, 3].map(() => [2, 2, 2, 2, 2, 2, 2, 2]), '6줄 전체 코드톤: 고른 박자(8분)까지');
  eq(lens(II, { set: 'all' }, { mat: 'chord', rh: 'q4' }).per, [0, 1, 2, 3].map(() => [4, 4, 4, 4]), '가장 빠를 때를 4분으로');
  eq(lens(II, { set: '321' }, { mat: 'guide', sq: 3, hold: 8 }).per, two, '묶음 · 착지 음 길이는 맞춤이 정한다');
  // 꾸밈음은 재료 음 자리를 따로: 착지에 반음 아래 = 2분 · 4분 · (꾸밈 4분), 음마다 = 재료 음 4분 · 꾸밈음 4분
  const land = lens(II, { set: '321' }, { mat: 'guide', appr: 'below' });
  eq(land.per, [0, 1, 2, 3].map(() => [8, 4, 4]), '음이 하나 남으면 착지 음을 두 배로');
  const ps = land.sl.map(DR.prep);
  bySeg(land.b, 4).forEach((ns, i) => ns.slice(0, -1).forEach((x) => ok(ps[i].guidePcs.includes(mod(x.midi, 12)), `${i}칸: 꾸밈음 앞은 다 가이드톤 (${x.midi})`)));
  const each = lens(II, { set: '321' }, { mat: 'guide', appr: 'below', at: 'all' });
  eq(each.per, [0, 1, 2, 3].map(() => [4, 4, 4, 4]));
  eq(bySeg(each.b, 4).map((ns) => ns.map((x) => !!x.orn)), [0, 1, 2, 3].map(() => [false, true, false, true]));
  eq(each.b.fit.map((x) => x.rh), ['q4', 'q4', 'q4', 'q4'], '고른 박자를 알려 준다');
  eq(DR.build(land.sl, { mat: 'guide', rh: 'e8' }, { key: KEYC, box: { set: '321' } }).fit, null, '직접이면 없다');
  // 어느 박스 · 재료 · 진행이든: 한 코드 안에서 같은 두 음을 두 번 넘게 오가지 않는다 (직접 8분 가이드톤은 시 파 시 파 …)
  const trill = (b, n) => bySeg(b, n).some((ns) => ns.some((x, i) => i + 4 < ns.length && x.midi === ns[i + 2].midi && x.midi === ns[i + 4].midi && ns[i + 1].midi === ns[i + 3].midi));
  PROGS.forEach(([name, text, key]) => DR.BOX_SET_ORDER.forEach((set) => DR.AXES.mat.forEach((mat) => ['e8', 's16'].forEach((rh) => {
    const sl = slotsOf(text, key);
    for (let cy = 0; cy < 1; cy++) ok(!trill(DR.build(sl, { mat, rh, land: 'any', fit: 1 }, { key: key || KEYC, box: { set } }), sl.length), `${name}/${set}/${mat}/${rh} 떨기`);
  }))));
  ok(trill(DR.build(slotsOf(II), { mat: 'guide', rh: 'e8', land: 'any' }, { key: KEYC, box: { set: '321' } }), 4), '직접(하농)은 그대로 떤다');
  eq(DR.describe(DR.cleanRule({ mat: 'guide', land: 'any', fit: 1, sq: 3, hold: 4 })), '가이드톤(3·7도) · 맞춤 박자 · 이어서');
  ok(DR.STAGES.every((s) => s.rule.fit === 0), '단계는 박자까지 정해 둔 규칙');
});
test('방향: 착지를 정하면 코드마다 착지 음에서 고른 방향으로 다시 시작 · 박스 끝(벽)에서만 돈다 · 이어서는 흘러가듯', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const line = (rule, box) => bySeg(DR.build(slots, Object.assign({ mat: 'chord', rh: 'q4' }, rule), { key: KEYC, box }), 4).map((ns) => ns.map((x) => x.midi));
  // 3·2·1번줄 C 자리(도4~도5). G7의 3도(시)는 박스 꼭대기라 위로를 골라도 내려갈 수밖에 없다
  eq(line({ land: '3', dir: 1 }, { set: '321' }), [[65, 69, 72, 69], [71, 67, 65, 62], [64, 67, 71, 72], [64, 67, 71, 72]], '3도에서 위로');
  eq(line({ land: '3', dir: -1 }, { set: '321' }), [[65, 62, 60, 62], [71, 67, 65, 62], [64, 60, 64, 67], [64, 60, 64, 67]], '3도에서 아래로');
  // 넓은 박스: 벽에 닿기 전에는 방향이 안 바뀐다 (칸 끝을 다음 착지에 맞춰 고치지도 않는다)
  [1, -1].forEach((dir) => DR.AXES.land.filter((l) => l !== 'any').forEach((land) => {
    const b = DR.build(slots, { mat: 'chord', rh: 'e8', land, dir }, { key: KEYC, box: { set: 'all' } });
    const G = DR.boxGeom({ set: 'all' }, KEYC);
    const ps = slots.map(DR.prep);
    for (let cy = 0; cy < b.cycles; cy++) bySeg(b, 4, cy).forEach((ns, i) => {
      const tones = [...G.main.keys(), ...[...G.side.keys()].filter((m) => G.kind(m) === 'side')].filter((m) => ps[i].chordPcs.includes(mod(m, 12))).sort((a, c) => a - c);
      let d = dir;
      ns.forEach((x, j) => {
        ok(!x.ap, `${land}/${dir} 고친 음 없음`);
        if (!j) return;
        const p = ns[j - 1].midi;
        const wall = d > 0 ? p >= tones[tones.length - 1] : p <= tones[0];
        if (wall) d = -d;
        ok(Math.sign(x.midi - p) === d, `${land}/${dir} ${cy}바퀴 ${i}칸 ${j}번째: 벽이 아닌데 방향이 바뀜 (${p} → ${x.midi})`);
      });
    });
  }));
  // 이어서: 방향은 맨 처음만. 코드가 바뀌어도 가던 쪽으로
  const flow = line({ land: 'any', rh: 'q4', dir: 1 }, { set: 'all' });
  ok(flow[1][0] > flow[0][3] && flow[0].every((m, j) => !j || m > flow[0][j - 1]), '이어서는 코드가 바뀌어도 올라가던 쪽으로');
});
test('3·5·7·9: 3도에서 쌓은 아르페지오 (근음 대신 9도) · 3화음은 스케일의 7도 · 9도 착지', () => {
  const names = (text, key) => slotsOf(text, key).map(DR.prep).map((c) => [c.third, c.fifth, c.seventh, c.ninth]);
  eq(names('| Dm7 | G7 | Cmaj7 | C |'), [[5, 9, 0, 4], [11, 2, 5, 9], [4, 7, 11, 2], [4, 7, 4, 2]]);
  const ps = slotsOf('| Dm7 | G7 | Cmaj7 | C | Em7 | G7b9 |').map(DR.prep);
  eq(ps.map((c) => c.upPcs), [[0, 4, 5, 9], [2, 5, 9, 11], [2, 4, 7, 11], [2, 4, 7, 11], [2, 5, 7, 11], [2, 5, 8, 11]], 'C는 미 솔 시 레 · Em7(C키)은 솔 시 레 파 · G7♭9는 라♭');
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, DR.stageById('up8').rule, { key: KEYC, box: { set: '321', fret: 5 } });
  b.notes.forEach((x) => ok(x.ap || ps[Math.min(x.seg, 2)].upPcs.includes(mod(x.midi, 12)), `3·5·7·9만 ${x.midi}`));
  ok(b.notes.some((x) => mod(x.midi, 12) === ps[x.seg === 3 ? 2 : x.seg].ninth), '9도가 나온다');
  const b9 = DR.build(slots, DR.stageById('up8-9').rule, { key: KEYC, box: { set: '321', fret: 5 } });
  eq(bySeg(b9, 4).map((ns) => mod(ns[0].midi, 12)), [4, 9, 2, 2], '첫 박은 9도');
});
test('음마다 꾸밈: 재료 음이 박 머리에 · 꾸밈음은 그 사이 (8분은 하나, 감싸기는 재료 음을 길게 + 둘, 셋잇단은 둘) · 재료는 그대로 코드톤', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const ps = slots.map(DR.prep);
  const G = DR.boxGeom({ set: 'all' }, KEYC);
  ['above', 'below', 'over'].forEach((appr) => {
    const b = DR.build(slots, { mat: 'chord', rh: 'e8', land: 'chord', appr, at: 'all' }, { key: KEYC, box: { set: 'all' } });
    b.notes.forEach((x, i) => {
      eq(!!x.orn, x.at % 4 === 2, `${appr} 엇박만 꾸밈음`);
      if (!x.orn) { ok(ps[x.seg].chordPcs.includes(mod(x.midi, 12)), `${appr} 정박은 코드톤`); return; }
      const cur = b.notes[i - 1].midi;
      const y = b.notes[(i + 1) % b.notes.length].midi;
      ok(x.midi !== cur && x.midi !== y, `${appr} 같은 음 되풀이 ${cur} ${x.midi} ${y}`);
      const up = y > cur || appr === 'above';
      // 규칙 그대로가 아니면: 그 음이 박스에 없거나(꼭대기), 지금 음과 같아서 되풀이를 피한 것
      if (appr === 'below' || (appr === 'over' && y < cur)) { if (x.midi !== y - 1) ok(y - 1 === cur || !G.kind(y - 1), `${appr} ${x.midi} → ${y}`); }
      else if (up && !(x.midi > y && x.midi - y <= 2 && ps[x.seg].scalePcs.includes(mod(x.midi, 12)))) { const u = [y + 1, y + 2].find((m) => ps[x.seg].scalePcs.includes(mod(m, 12))); ok(u === cur || G.kind(u) == null || G.kind(u) === 'grey', `${appr} ${x.midi} → ${y}`); }
    });
  });
  const e8 = DR.build(slots, { mat: 'chord', rh: 'e8', land: 'chord', appr: 'encl', at: 'all' }, { key: KEYC, box: { set: 'all' } });
  eq(e8.notes.filter((x) => x.bar === 0 && x.cyc === 0).map((x) => [x.at, x.len, !!x.orn]), [[0, 4, false], [4, 2, true], [6, 2, true], [8, 4, false], [12, 2, true], [14, 2, true]], '감싸기 8분: 4분 + 8분 둘');
  const t8 = DR.build(slots, DR.stageById('or-e3').rule, { key: KEYC, box: { set: 'all' } });
  t8.notes.forEach((x) => eq(!!x.orn, x.tri.k !== 0, '셋잇단: 박 머리만 재료 음'));
  const hold = DR.build(slots, { mat: 'chord', rh: 'e8', land: '3', appr: 'below', at: 'all', hold: 4 }, { key: KEYC, box: { set: 'all' } });
  eq(hold.notes.filter((x) => x.bar === 0 && x.cyc === 0).map((x) => [x.at, x.len, !!x.orn]), [[0, 4, false], [4, 2, false], [6, 2, true], [8, 2, false], [10, 2, true], [12, 2, false], [14, 2, true]], '길게 잡은 착지 뒤는 꾸밈 없이 바로');
  // 사용자 예: Cmaj7에서 올라가며 — 도 (파)미 (라)솔 / 도 (레#)미 (파#)솔
  const c2 = slotsOf('| Cmaj7 | Cmaj7 |');
  const line = (appr) => DR.build(c2, { mat: 'chord', rh: 'e8', land: 'root', appr, at: 'all' }, { key: KEYC, box: { set: '543' } }).notes.map((x) => x.midi).join(' ');
  ok(line('above').includes('48 53 52 57 55 60 59'), `윗음에서 ${line('above')}`);
  ok(line('below').includes('48 51 52 54 55 58 59'), `반음 아래에서 ${line('below')}`);
});
test('박스 모양: 사용자 그림(C · 5·4·3번줄 · 검지 2프렛) — 초록 4프렛 · 옆 칸 D# · G# · 회색 A#(5번줄 1) · C#(3번줄 6)', () => {
  const G = DR.boxGeom({ set: '543' }, KEYC);
  eq([G.fret, G.auto, G.strings, G.lo, G.hi], [2, true, [5, 4, 3], 47, 60]);
  eq([...G.main.keys()].sort((a, b) => a - b), [47, 48, 49, 50, 52, 53, 54, 55, 57, 58, 59, 60]);
  eq([46, 51, 56, 61].map(G.kind), ['grey', 'side', 'side', 'grey']);
  eq(G.side.get(46), [{ string: 5, fret: 1, grey: true }], 'A#2 = 5번줄 1프렛 (회색)');
  eq(G.side.get(61), [{ string: 3, fret: 6, grey: true }], 'C#4 = 3번줄 6프렛 (회색)');
  eq(G.side.get(56)[0], { string: 4, fret: 6, grey: false }, 'G#3은 4번줄 6프렛 먼저 (3번줄 1프렛은 둘째)');
  eq([48, 45, 62].map(G.kind), ['in', null, null]);
  // 자동 자리: C 아이오니안 검지 2프렛을 키마다 옮긴다 (마이너는 나란한 메이저)
  const keys = [{ pc: 0, mode: 'major' }, { pc: 9, mode: 'minor' }, { pc: 7, mode: 'major' }, { pc: 5, mode: 'major' }, { pc: 10, mode: 'major' }, { pc: 11, mode: 'major' }];
  eq(keys.map((k) => DR.boxAutoFret(k, '543')), [2, 2, 9, 7, 12, 1]);
  eq(keys.map((k) => DR.boxAutoFret(k)), [2, 2, 9, 7, 12, 1], '줄 묶음을 안 주면 6줄 전체');
  // 줄 묶음마다 '이 키의 자리': 3·2·1번줄의 C는 검지 5프렛 (도~도), 반음 올리면 한 프렛 옆
  eq(['all', '654', '543', '432', '321'].map((set) => DR.boxAutoFret(KEYC, set)), [2, 7, 2, 9, 5]);
  eq([0, 1, 5, 7, 8, 11].map((pc) => DR.boxAutoFret({ pc, mode: 'major' }, '321')), [5, 6, 10, 12, 1, 4]);
  const C321 = DR.boxGeom({ set: '321' }, KEYC);
  eq([C321.fret, C321.auto, C321.lo, C321.hi], [5, true, 60, 72], '3·2·1번줄 C: 근음에서 근음까지');
  eq(DR.boxGeom({ set: '321' }, { pc: 1, mode: 'major' }).fret, 6, 'D♭ 곡이면 한 프렛 옆');
  // 자동 자리에서는 어느 키든 그 키의 7음이 4프렛 안에 다 있다 (6줄 전체 · 3줄 묶음 넷)
  DR.BOX_SET_ORDER.forEach((set) => { for (let pc = 0; pc < 12; pc++) { const g = DR.boxGeom({ set }, { pc, mode: 'major' }); const inBox = new Set([...g.main.keys()].map((m) => mod(m, 12))); [0, 2, 4, 5, 7, 9, 11].forEach((x) => ok(inBox.has(mod(pc + x, 12)), `${set} ${pc}키 ${x}`)); } });
  eq(DR.cleanBox({ set: 'x', fret: 13 }), { set: 'all', fret: null });
  eq(DR.cleanBox({ set: '321', fret: 7 }), { set: '321', fret: 7 });
});
test('모든 단계 × 진행 여섯 × 박스 넷: 바퀴마다 칸마다 첫 박 착지 · 길이 · 착지 음 · 들어가기 · 박스 칸 안 · 크게 안 뜀(12반음까지)', () => {
  PROGS.forEach(([name, text, key]) => {
    const slots = slotsOf(text, key);
    BOXES.forEach((box) => DR.STAGES.forEach((s) => {
      const b = DR.build(slots, s.rule, { key: key || KEYC, box });
      check(b, slots, s.rule, `${name}/${box.set}/${s.id}`, box);
      ok(leaps(b) <= 12, `${name}/${box.set}/${s.id} 뜀 ${leaps(b)}`); // 착지를 정한 연습은 코드마다 착지 음으로 돌아간다: 한 옥타브 박스에서는 옥타브까지
    }));
  });
});
test('축 조합 2,000개 × 진행 여섯: 같은 검사 · 같은 입력이면 같은 줄', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const A = DR.AXES;
  let n = 0;
  for (let k = 0; k < 2000; k++) {
    const r = { mat: A.mat[rnd(3)], rh: A.rh[rnd(5)], sq: A.sq[rnd(4)], land: A.land[rnd(8)], appr: A.appr[rnd(5)], at: A.at[rnd(2)], hold: A.hold[rnd(3)], dir: A.dir[rnd(2)], fit: A.fit[rnd(2)] };
    const [name, text, key] = PROGS[k % PROGS.length];
    const slots = slotsOf(text, key);
    const box = { set: DR.BOX_SET_ORDER[rnd(5)], fret: k % 3 === 0 ? 1 + rnd(12) : null };
    const b = DR.build(slots, r, { key: key || KEYC, box });
    check(b, slots, r, `${name}/${JSON.stringify(r)}/${JSON.stringify(box)}`, box);
    const all = DR.ornAll(r);
    const span = (r.sq - 1) * { chord: 3.4, up: 3.4, guide: 6 }[r.mat];
    const free = Math.min(...bySeg(b, slots.length).map((ns) => ns.filter((x) => !x.orn).length)) - 1 - (all || r.appr === 'none' ? 0 : r.appr === 'encl' ? 2 : 1); // 칸마다 자유로운 음 (착지 · 꾸밈음 빼고)
    const tight = r.mat === 'guide' || r.rh === 'h2' || r.rh === 'q4' || free <= 1; // 자유로운 음이 하나 안팎: 뜀을 못 피한다
    const GB = DR.boxGeom(box, key || KEYC); // 줄 사이가 빈 고정 자리(4줄 · 5줄 · 6줄)는 코드 음이 드문드문: 박스 음역까지
    if (!tight) ok(leaps(b) <= Math.max(19, span + 12, GB.fixed ? GB.hi - GB.lo : 0), `${name}/${JSON.stringify(r)}/${JSON.stringify(box)} 뜀 ${leaps(b)}`);
    if (k % 50 === 0) eq(DR.build(slots, r, { key: key || KEYC, box }).notes, b.notes, '같은 줄');
    n++;
  }
  ok(n === 2000);
});
test('박스: 걷기는 박스 꼭대기 · 바닥(그 코드 재료의 끝)에서 돌거나, 착지 음 때문에만 돈다 · 바퀴가 넘어가도 끊기지 않는다', () => {
  const inBox = (G, pcs) => [...G.main.keys(), ...[...G.side.keys()].filter((m) => G.kind(m) === 'side')].filter((m) => pcs.includes(mod(m, 12))).sort((a, b) => a - b);
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 'all'], ['| Dm7 | G7 | Cmaj7 | Cmaj7 |', '543'], ['| C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7 |', 'all']].forEach(([text, set]) => {
    const slots = slotsOf(text);
    const r = DR.stageById('ct8').rule;
    const b = DR.build(slots, r, { key: KEYC, box: { set } });
    const G = DR.boxGeom({ set }, KEYC);
    const ps = slots.map(DR.prep);
    const ns = b.notes;
    let bad = 0;
    for (let i = 1; i < ns.length; i++) {
      const j = (i + 1) % ns.length;
      const d0 = Math.sign(ns[i].midi - ns[i - 1].midi);
      const d1 = Math.sign(ns[j].midi - ns[i].midi);
      if (!d0 || !d1 || d0 === d1) continue;
      const Mp = inBox(G, DR.matOf(ps[ns[i].seg], r.mat));
      const edge = d0 > 0 ? ns[i].midi >= Mp[Mp.length - 1] : ns[i].midi <= Mp[0];
      const byLanding = ns[i].land || ns[j].land || ns[(i + 2) % ns.length].land; // 착지 음 앞뒤 (가던 쪽에 착지 음이 없거나 멀어서)
      if (!edge && !byLanding) bad++;
    }
    ok(bad === 0, `${set} ${text.slice(0, 20)}: 박스 끝도 착지 앞도 아닌 데서 ${bad}번 돎`);
    // 바퀴 이음매: 마지막 음 → 첫 음도 다른 착지처럼 (5반음 안)
    ok(Math.abs(ns[0].midi - ns[ns.length - 1].midi) <= 5, `이음매 ${ns[ns.length - 1].midi} → ${ns[0].midi}`);
  });
});
test('1단계 가이드톤 2음: 3·7도만 · 코드가 바뀔 때 같은 음이 있으면 그대로(공통음) · 바퀴마다 이어짐', () => {
  ['all', '543'].forEach((set) => {
    const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
    const b = DR.build(slots, DR.stageById('gt2').rule, { key: KEYC, box: { set } });
    const ps = slots.map(DR.prep);
    for (let cy = 0; cy < b.cycles; cy++) {
      const segs = bySeg(b, 4, cy);
      segs.forEach((ns, i) => { eq(ns.length, 2); ns.forEach((x) => ok(ps[i].guidePcs.includes(mod(x.midi, 12)), '가이드톤만')); });
      for (let i = 0; i < 3; i++) { // Dm7 → G7 → Cmaj7: 앞 칸 끝 음이 다음 코드의 3·7도면 그 음 그대로
        const q = segs[i][1].midi;
        if (slots[i].chord.symbol !== slots[i + 1].chord.symbol && ps[i + 1].guidePcs.includes(mod(q, 12))) eq(segs[i + 1][0].midi, q, `${set} ${cy}바퀴 ${i}→${i + 1} 공통음`);
      }
    }
  });
});
test('여러 바퀴 줄: 바퀴마다 길이가 같고 차례대로 · 다음 바퀴 첫 음은 앞 바퀴 끝에서 이어진다', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, DR.stageById('up4').rule, { key: KEYC, box: { set: '321', fret: 5 } });
  ok(b.cycles > 1, `바퀴 ${b.cycles}`);
  const per = b.notes.filter((x) => x.cyc === 0).length;
  for (let cy = 0; cy < b.cycles; cy++) eq(b.notes.filter((x) => x.cyc === cy).length, per, `${cy}바퀴 음 수`);
  b.notes.forEach((x, i) => { eq(x.i, i); if (i) ok(x.cyc > b.notes[i - 1].cyc || t16(x) > t16(b.notes[i - 1]), '차례'); });
  for (let cy = 1; cy < b.cycles; cy++) {
    const a = b.notes.filter((x) => x.cyc === cy - 1).pop();
    const c = b.notes.find((x) => x.cyc === cy);
    ok(Math.abs(c.midi - a.midi) <= 5, `${cy}바퀴 이음 ${a.midi} → ${c.midi}`);
  }
});
test('묶음: 코드톤 3음 묶음 셋잇단은 박마다 묶음 하나(1·3·5 · 3·5·7: 머리가 한 칸씩)', () => {
  const slots = slotsOf('| Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, DR.stageById('ctg3').rule, { key: KEYC, box: { set: 'all' } });
  const ms = b.notes.map((x) => x.midi);
  const ct = DR.prep(slots[0]).chordPcs;
  eq(ms[1], DR.stepBy(ms[0], Math.sign(ms[1] - ms[0]), ct));
  eq(ms[3], DR.stepBy(ms[0], Math.sign(ms[1] - ms[0]), ct), '머리가 한 칸');
});
test('지판 자리: 박스 연습은 박스 칸에만(옆 칸은 반음 · 줄 사이 음, 회색은 드물게) · 손이 안 움직인다', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  let grey = 0;
  let all = 0;
  DR.STAGES.forEach((s) => BOXES.forEach((box) => {
    const b = DR.build(slots, s.rule, { key: KEYC, box });
    const G = DR.boxGeom(box, KEYC);
    b.notes.forEach((x) => {
      all++;
      if (x.grey) grey++;
      const main = x.place.fret >= G.fret && x.place.fret <= G.fret + 3;
      ok(main || x.side || x.grey, `${s.id} ${box.set} 옆 칸 표시 ${x.midi}`);
      if (G.main.has(x.midi)) ok(main, `${s.id} 박스 안 음은 박스 칸에 ${x.midi}`);
    });
  }));
  ok(grey / all < 0.01, `회색 ${grey}/${all}`);
});
test('빠르기: 긴 곡(블루스 12마디)도 단계마다 0.3초 안', () => {
  const slots = slotsOf('| C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7 |');
  DR.STAGES.forEach((s) => { const t0 = Date.now(); DR.build(slots, s.rule, { key: KEYC, box: { set: 'all' } }); ok(Date.now() - t0 < 300, `${s.id} ${Date.now() - t0}ms`); });
});

test('고정 박스 fix5 (12-09): 3·2·1번줄 4~8프렛 · 키가 바뀌어도 그 자리 · 12음 다 · 옆 칸 없음 · D#4만 두 자리 · 연습 음은 다 그 칸에', () => {
  for (let pc = 0; pc < 12; pc++) {
    const g = DR.boxGeom({ set: 'fix5', fret: 9 }, { pc, mode: pc % 2 ? 'minor' : 'major' });
    eq([g.fret, g.width, g.strings, g.lo, g.hi, g.side.size, g.fixed, g.auto], [4, 5, [3, 2, 1], 59, 72, 0, true, false], `${pc}키`);
  }
  const g = DR.boxGeom({ set: 'fix5' }, KEYC);
  eq(new Set([...g.main.keys()].map((m) => mod(m, 12))).size, 12, '12음');
  eq([...g.mainAll.entries()].filter(([, c]) => c.length > 1).map(([m, c]) => [m, c.map((x) => `${x.string}-${x.fret}`)]), [[63, ['3-8', '2-4']]], 'D#4 두 자리');
  eq(DR.boxAutoFret({ pc: 7, mode: 'major' }, 'fix5'), 4);
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', KEYC], ['| Gm7 | C7 | Fmaj7 | Fmaj7 |', { pc: 5, mode: 'major' }], ['| Dm7b5 | G7b9 | Cm6 | Cm6 |', { pc: 0, mode: 'minor' }]].forEach(([text, key]) => {
    const slots = slotsOf(text, key);
    DR.STAGES.forEach((s) => {
      const b = DR.build(slots, s.rule, { key, box: { set: 'fix5' } });
      b.notes.forEach((x) => ok(x.place && [1, 2, 3].includes(x.place.string) && x.place.fret >= 4 && x.place.fret <= 8, `${s.id} ${text.slice(0, 8)}: ${x.midi} → ${x.place && `${x.place.string}-${x.place.fret}`}`));
    });
  });
});

test('12음 고정 자리 여섯 (12-09): 줄 수마다 12음이 다 · 2줄 · 6줄은 딱 한 번씩(칸 12) · 키와 상관없이 그 자리 · 연습 음은 다 그 칸에', () => {
  const cellsOf = (g) => [...g.mainAll.values()].reduce((n, c) => n + c.length, 0);
  const want = { fix21: [2, 12], fix32: [2, 12], fix5: [3, 15], fix4: [4, 16], fix3: [5, 15], fix6: [6, 12] };
  eq(Object.keys(DR.BOX_FIXED).sort(), Object.keys(want).sort());
  Object.keys(want).forEach((set) => {
    const g = DR.boxGeom({ set, fret: 9 }, { pc: 3, mode: 'minor' });
    eq([g.strings.length, cellsOf(g), g.side.size, g.fixed, g.auto, g.fret], [want[set][0], want[set][1], 0, true, false, 4], set);
    eq(new Set([...g.main.keys()].map((m) => mod(m, 12))).size, 12, `${set} 12음`);
    if (want[set][1] === 12) eq(g.main.size, 12, `${set} 딱 한 번씩`);
    [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', KEYC], ['| Cm7 F7 | Bbmaj7 |', { pc: 10, mode: 'major' }]].forEach(([text, key]) => {
      const slots = slotsOf(text, key);
      DR.STAGES.forEach((s) => {
        const b = DR.build(slots, s.rule, { key, box: { set } });
        b.notes.forEach((x) => ok(x.place && g.rows.some((w) => w.string === x.place.string && x.place.fret >= w.lo && x.place.fret <= w.hi), `${set} ${s.id}: ${x.midi}`));
      });
    });
  });
});

/* 12-09 회사, 여섯 자리 × 12키 × 화면에 보이는 규칙을 다 만들어 세어 봤다 (줄 1만 개쯤): 줄 사이가 빈 자리(4줄 · 5줄 · 6줄)에서 착지 '이어서'일 때
 *  칸 끝 다듬기가 뜀을 피하려고 코드톤이 아닌 음(다음 착지 옆 반음)을 끼우거나 같은 음을 두 번 쳤다 (6줄 자리의 가이드톤: B♭7에서 레 레).
 *  재료는 가이드톤 · 코드톤 · 3·5·7·9뿐이고 그 자리의 뜀은 그 자리의 성격이다: 뜀을 박스 칸 수로 세고, 재료 음만으로 다듬는다 */
test('고정 자리 여섯 × 12키, 이어서 (12-09): 재료 음만 · 한 코드 안에서 같은 음을 연달아 안 침 · 6줄 자리 가이드톤은 3도와 7도 둘 다', () => {
  const TEXTS = [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', KEYC], ['| C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7 |', KEYC], ['| Dm7b5 | G7b9 | Cm6 | Cm6 |', { pc: 0, mode: 'minor' }], ['| Fm7 Bb7 | Cmaj7 | Bm7b5 E7 | Am7 | C | Am | F | G |', KEYC]];
  const slotsIn = (song) => { const n = song.barSlots(song.barsTotal - 1)[1] + 1; const out = []; for (let i = 0, t = 0; i < n; i++) { const v = song.view(i); out.push({ chord: v.chord, key: v.key, start: t, len: v.beats * 4 }); t += v.beats * 4; } return out; };
  Object.keys(DR.BOX_FIXED).forEach((set) => {
    TEXTS.forEach(([text, key0]) => {
      for (let s = 0; s < 12; s++) {
        const song = Song.fromProgression({ text, key: key0 });
        if (s) song.transpose(s);
        const slots = slotsIn(song);
        ['guide', 'chord', 'up'].forEach((mat) => {
          const b = DR.build(slots, { mat, land: 'any', rh: 'e8', fit: 1 }, { key: song.key, box: { set } });
          const tag = `${set} ${text.slice(0, 12)} +${s} ${mat}`;
          b.notes.forEach((x, i) => {
            ok(!x.x, `${tag}: ${x.seg}칸에 재료 밖 음 ${x.midi}`);
            const y = b.notes[i + 1];
            if (y && y.seg === x.seg && (y.cyc || 0) === (x.cyc || 0)) ok(y.midi !== x.midi, `${tag}: ${x.seg}칸에서 ${x.midi}를 연달아`);
          });
        });
      }
    });
  });
  // 6줄 자리(음이름마다 칸 하나)의 가이드톤: 코드마다 7도 · 3도를 다 치고 공통음은 그대로 (레m7 도 파 · 솔7 파 시 · 도maj7 시 미)
  const b6 = DR.build(slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |'), { mat: 'guide', land: 'any', rh: 'e8', fit: 1 }, { key: KEYC, box: { set: 'fix6' } });
  eq(b6.notes.map((x) => x.midi), [60, 65, 65, 71, 71, 64, 71, 64]);
  // 음이 반음씩 다 이어지는 자리(2줄 · 3줄)는 줄 사이가 빈 자리가 아니다: 예전 박스와 똑같이 다듬는다 (같은 음들이면 같은 줄)
  const a = DR.build(slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |'), { mat: 'chord', land: 'any', rh: 'e8', fit: 1 }, { key: KEYC, box: { set: 'fix5' } });
  ok(a.notes.every((x, i) => i === 0 || Math.abs(x.midi - a.notes[i - 1].midi) <= 7), '3줄 자리의 이어서는 5도 안에서 걷는다');
});

// ---------- 이 곡의 연습 (song.drills, 12-07 밤): 곡에 붙은 내 연습 ----------
const KC = { pc: 0, mode: 'major' };
const song8 = () => Song.fromProgression({ text: '| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 A7 | Dm7 G7 | C | C |', key: KC });
const spans = (g) => g.drills.map((d) => [d.a, d.b]);

test('이 곡 연습: 고르기 · 고친 값만 남기기 (규칙 · 템포 · 곡 전체 · 박스 · 통과)', () => {
  const g = song8();
  const id = g.addDrill({ name: '  브릿지   3도 ', a: 6, b: 4, rule: { mat: 'up', rh: 's16', land: '3', zzz: 1 }, bpm: [300, 10], box: { set: '543', fret: 99 }, done: { bpm: 96, at: '2026-12-07T10:00' } });
  const d = g.drillById(id);
  eq([d.name, d.a, d.b, d.bpm, d.box, d.done], ['브릿지 3도', 4, 6, [40, 240], { set: '543', fret: null }, { bpm: 96, at: '2026-12-07' }]);
  eq(d.rule, Object.assign({}, DR.DEFAULT, { mat: 'up', rh: 's16', land: '3' }), '모르는 축은 버리고 나머지는 기본값');
  const w = g.addDrill({ a: 0, b: 7, rule: { rh: 't8' } });
  eq([g.drillById(w).a, g.drillById(w).b, g.drillById(w).bpm], [null, null, DR.tempoOf({ rh: 't8' })], '곡 전체 구간은 null · 템포는 박자대로');
  ok(g.drillById(w).id !== id, '새 id');
  ok(!g.setDrill(id, { name: '브릿지 3도' }), '같은 값이면 안 바뀜');
  ok(g.setDrill(id, { box: { set: 'all', fret: 5 } }) && g.drillById(id).box.fret === 5, '박스');
  ok(!('start' in g.drillById(id)), '예전 시작 자리는 버린다');
});

test('이 곡 연습: 되돌리기 · 다시 하기 (만들기 · 고치기 · 빼기)', () => {
  const g = song8();
  const id = g.addDrill({ a: 4, b: 5, rule: { mat: 'chord' } });
  g.setDrill(id, { rule: Object.assign({}, g.drillById(id).rule, { rh: 'q4' }) });
  g.removeDrill(id);
  eq(g.drills.length, 0);
  g.undo(); eq(g.drillById(id).rule.rh, 'q4', '빼기 되돌리기');
  g.undo(); eq(g.drillById(id).rule.rh, 'e8', '고치기 되돌리기');
  g.undo(); eq(g.drills.length, 0, '만들기 되돌리기');
  g.redo(); g.redo(); eq(g.drillById(id).rule.rh, 'q4', '다시 하기');
});

test('이 곡 연습: 마디를 지우고 · 끼우고 · 박을 나누고 · 글로 고쳐도 구간이 같은 마디를 따라간다', () => {
  const g = song8();
  g.addDrill({ a: 4, b: 5 }); // Em7 A7 | Dm7 G7
  g.addDrill({ a: 2, b: 2 }); // Cmaj7
  g.addDrill({});              // 곡 전체
  g.deleteBars(0, 1);
  eq(spans(g), [[2, 3], [0, 0], [null, null]], '앞 마디 지우기');
  g.undo(); eq(spans(g), [[4, 5], [2, 2], [null, null]], '되돌리면 구간도');
  g.copyBars(0, 0); g.pasteInsert(5);
  eq(spans(g), [[4, 6], [2, 2], [null, null]], '구간 안에 끼우면 늘어난다');
  g.undo();
  g.select(4, 0); g.setPattern([2, 2]); // 4마디(구간 첫 마디)를 새로 만든다
  eq(spans(g), [[4, 5], [2, 2], [null, null]], '박 나누기 (마디가 새로 생겨도 그 자리)');
  g.select(5, 0); g.setPattern([4]);
  eq(spans(g), [[4, 5], [2, 2], [null, null]], '구간 끝 마디 박 나누기');
  g.deleteBars(5, 5);
  eq(spans(g), [[4, 4], [2, 2], [null, null]], '구간 끝 마디 지우기');
  g.deleteBars(2, 2);
  eq(spans(g), [[3, 3], [null, null], [null, null]], '구간이 다 없어지면 곡 전체로 (연습은 남는다)');
  ok(g.drills.length === 3);
  g.appendChord(TH.parseChord('G7'));
  eq(spans(g)[0], [3, 3], '끝에 붙이기는 그대로');
  const r = g.setText('| Dm7 | G7 | Cmaj7 | Em7 |');
  ok(r.ok);
  eq(spans(g)[0], [3, 3], '글로 고치기: 마디 자리대로');
  g.setText('| Dm7 | G7 |');
  eq(spans(g)[0], [null, null], '새 길이 밖이면 줄이다가 곡 전체');
});

test('이 곡 연습: 곡 JSON에 같이 (저장 · 링크 · 백업) · 다른 곡을 열면 없다', () => {
  const g = song8();
  g.addDrill({ name: 'A', a: 4, b: 5, rule: { mat: 'up', land: '3' }, bpm: [70, 110], box: { set: '321', fret: 7 }, done: { bpm: 88, at: '2026-12-07' } });
  const j = JSON.parse(JSON.stringify(g.toJSON()));
  ok(Array.isArray(j.drills) && j.drills.length === 1, 'JSON에 drills');
  const h = Song.fromJSON(j);
  eq(h.drills, g.drills, '그대로 읽힌다');
  ok(!('drills' in song8().toJSON()), '연습이 없으면 JSON에 안 적는다');
  const bad = Object.assign({}, j, { drills: [{ a: 99, b: 120, rule: 'x' }, null, 5, { id: j.drills[0].id }, { id: j.drills[0].id }] });
  const k = Song.fromJSON(bad);
  eq(k.drills.map((d) => [d.a, d.b]), [[7, 7], [null, null]], '깨진 연습은 고치거나 버리고, 같은 id는 하나만');
  h.loadProgression({ text: '| C | F |', key: KC, name: '새 곡' });
  eq(h.drills.length, 0, '진행 가져오기: 앞 곡 연습 없음');
  h.undo(); eq(h.drills.length, 1, '되돌리면 돌아온다');
  h.reset(''); eq(h.drills.length, 0, '새 빈 곡');
});

test('박스 밀기: 고정 자리를 한 프렛씩 위로, 지판 끝에서는 한 옥타브 아래로 내려와 12걸음에 처음 자리', () => {
  const MAXF = FB.MAX_FRET;
  Object.keys(DR.BOX_FIXED).forEach((set) => {
    const home = DR.boxGeom({ set }, KEYC);
    let o = 0; const seen = [];
    for (let k = 0; k < 12; k++) {
      const sh = DR.boxSlideShift(set, o);
      ok(sh != null, `${set} ${o}걸음은 지판 안`);
      const g = DR.boxGeom({ set, shift: sh }, KEYC);
      ok(g.rows.every((x) => x.lo >= 0 && x.hi <= MAXF), `${set} +${o} 지판 안`);
      eq(g.rows.map((x) => [x.lo, x.hi]), home.rows.map((x) => [x.lo + sh, x.hi + sh]), `${set} +${o}: 모양은 그대로`);
      eq(mod(sh, 12), o, '옮긴 프렛 수는 걸음과 같은 음');
      if (seen.includes(o)) break;
      seen.push(o);
      o = DR.boxSlideNext(set, o);
    }
    eq(o, 0, `${set}: 돌아오면 처음 자리`);
    ok(seen.length >= 9, `${set}: ${seen.length}자리`); // 넓은 2줄 자리(8프렛 폭)는 지판 16프렛에 아홉 자리
  });
  eq([0, 1, 7, 8, 11].map((o) => DR.boxSlideShift('fix5', o)), [0, 1, 7, -4, -1], '3줄 4~8프렛: 11~15 다음은 0~4');
  eq([DR.cleanBox({ set: 'fix5', shift: 3 }), DR.cleanBox({ set: 'fix5', shift: 0 }), DR.cleanBox({ set: 'fix5', shift: 9 }), DR.cleanBox({ set: '321', shift: 2 })],
    [{ set: 'fix5', fret: null, shift: 3 }, { set: 'fix5', fret: null }, { set: 'fix5', fret: null }, { set: '321', fret: null }], '0 · 지판 밖 · 고정 자리가 아니면 적지 않는다');
  // 민 자리에서도 연습 줄은 박스 칸 안
  const slots = slotsOf('| Dm7 G7 | Cmaj7 |');
  [1, 5, -4].forEach((shift) => {
    const G = DR.boxGeom({ set: 'fix5', shift }, KEYC);
    const b = DR.build(slots, { mat: 'chord', land: 'any', rh: 'e8', fit: 1 }, { key: KEYC, box: { set: 'fix5', shift } });
    ok(b.notes.length > 0 && b.notes.every((n) => n.place && G.rows.some((x) => x.string === n.place.string && n.place.fret >= x.lo && n.place.fret <= x.hi)), `+${shift}: 박스 안`);
  });
});

test('내 박스: 줄 수 · 첫 줄 · 프렛 수 · 첫 프렛을 정한 박스. 아주 작아도 줄이 나오고 박스 칸 안에서만', () => {
  eq(DR.cleanBox({ set: 'free' }), { set: 'free', fret: null, free: { s: 3, n: 3, f: 4, w: 5 } }, '처음은 3·2·1번줄 4~8프렛');
  eq(DR.cleanBox({ set: 'free', free: { s: 2, n: 5, f: 14, w: 4 } }).free, { s: 2, n: 2, f: 12, w: 4 }, '줄 수는 첫 줄까지 · 첫 프렛은 지판 안으로');
  eq(DR.cleanBox({ set: 'free', free: { s: 9, n: 0, f: -3, w: 99 } }).free, { s: 6, n: 1, f: 0, w: DR.FREE_MAX_W }, '범위 밖 값은 끝으로');
  eq(DR.cleanBox({ set: 'free', free: 'x' }).free, DR.cleanBox({ set: 'free' }).free, '깨진 값은 처음 박스');
  const g = DR.boxGeom({ set: 'free', free: { s: 2, n: 2, f: 0, w: 2 } }, KEYC);
  eq([g.rows, g.strings, g.fixed, g.side.size, g.main.size], [[{ string: 2, lo: 0, hi: 1 }, { string: 1, lo: 0, hi: 1 }], [2, 1], true, 0, 4], '2줄 × 2프렛 · 개방현부터: 음 넷, 옆 칸 없음');
  eq([DR.freeName({ s: 3, n: 2, f: 4, w: 3 }), DR.freeName({ s: 1, n: 1, f: 5, w: 1 })], ['3·2번줄 4~6프렛', '1번줄 5프렛']);
  const rules = [{ mat: 'guide', land: 'any' }, { mat: 'chord', land: 'any' }, { mat: 'up', land: 'any' }, { mat: 'chord', land: '3' }, { mat: 'chord', land: 'root', dir: -1 }];
  ['| Dm7 G7 | Cmaj7 |', '| Em7 A7 Dm7 G7 | Cmaj7 |', '| C | Am | F | G |'].forEach((text) => {
    const slots = slotsOf(text);
    const total = slots.reduce((n, x) => n + x.len, 0);
    [[1, 1, 5, 1], [1, 1, 0, 2], [2, 2, 0, 2], [3, 2, 4, 3], [3, 3, 4, 2], [6, 6, 4, 2], [4, 2, 7, 4], [6, 1, 0, 8], [6, 6, 8, 8]].forEach(([s0, n, f, w]) => rules.forEach((r) => {
      const box = { set: 'free', free: { s: s0, n, f, w } };
      const G = DR.boxGeom(box, KEYC);
      const b = DR.build(slots, Object.assign({ rh: 'e8', fit: 1 }, r), { key: KEYC, box });
      const tag = `${text} ${DR.freeName(box.free)} ${r.mat}/${r.land}`;
      ok(b.notes.length > 0, `${tag}: 줄이 있다`);
      ok(b.notes.every((x) => x.place && G.rows.some((q) => q.string === x.place.string && x.place.fret >= q.lo && x.place.fret <= q.hi)), `${tag}: 박스 안`);
      eq(b.total, total, `${tag}: 길이`);
    }));
  });
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
