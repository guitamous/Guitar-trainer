/* drill.js 단위 테스트 — node tests/drill.test.js (연습: 코드 진행 위의 하농) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'drill'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { theory: TH, lines: LN, drill: DR, fretboard: FB } = globalThis.TT;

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
// 칸마다 음 묶기
const bySeg = (b, n) => { const out = Array.from({ length: n }, () => []); b.notes.forEach((x) => out[x.seg].push(x)); return out; };
const t16 = (x) => x.bar * 16 + x.at;

// 한 연습 줄 검사 (규칙 r, 칸 slots)
function check(b, slots, r, tag) {
  const segs = bySeg(b, slots.length);
  const ps = slots.map(DR.prep);
  segs.forEach((ns, i) => {
    ok(ns.length > 0, `${tag} ${i}칸 음 없음`);
    eq(DR.snap3(t16(ns[0])), slots[i].start, `${tag} ${i}칸 첫 음은 칸 처음`);
    eq(DR.snap3(ns.reduce((s, x) => s + x.len, 0)), slots[i].len, `${tag} ${i}칸 길이`);
    ok(ns[0].land && ns.slice(1).every((x) => !x.land), `${tag} 착지 표시`);
    ok(DR.landOf(ps[i], r.land, r.mat).includes(mod(ns[0].midi, 12)), `${tag} ${i}칸 착지 ${ns[0].midi}가 착지 음이 아님`);
    ns.forEach((x) => ok(!x.x || x.ap, `${tag} 재료 밖 음은 들어가기로 고친 음만`));
    if (r.rh === 't8') ns.forEach((x) => { if (x.tri) ok(DR.snap3(t16(x) - (x.tri.k * 4) / 3) % 4 === 0, `${tag} 셋잇단은 박 머리부터`); });
    // 들어가기: 다음 착지 바로 앞 (칸에 음이 셋 이상, 느린 연습 아님)
    const next = segs[(i + 1) % segs.length][0].midi;
    const slow = r.reg === 'home' && ns.length <= 2;
    if (!slow && r.appr === 'below' && ns.length >= 2) eq(ns[ns.length - 1].midi, next - 1, `${tag} ${i}칸 반음 아래에서`);
    if (!slow && r.appr === 'encl' && ns.length >= 3) eq([ns[ns.length - 2].midi, ns[ns.length - 1].midi], [DR.stepBy(next, 1, ps[i].scalePcs), next - 1], `${tag} ${i}칸 감싸기`);
  });
  b.notes.forEach((x) => ok(x.midi >= DR.LO - 1 && x.midi <= DR.HI + 1, `${tag} 지판 밖 ${x.midi}`));
}
const leaps = (b) => { let m = 0; for (let i = 1; i < b.notes.length; i++) m = Math.max(m, Math.abs(b.notes[i].midi - b.notes[i - 1].midi)); return m; };

console.log('연습 (drill.js)');
test('단계: id 겹침 없음 · 부마다 단계 · 규칙은 깨끗한 값 · 템포 처음 < 목표 · 1단계는 가이드톤 2음 제자리', () => {
  eq(new Set(DR.STAGES.map((s) => s.id)).size, DR.STAGES.length, 'id');
  DR.PARTS.forEach((p) => ok(DR.STAGES.some((s) => s.part === p.n), `${p.n}부 단계 없음`));
  DR.STAGES.forEach((s) => { eq(DR.cleanRule(s.rule), Object.assign({}, s.rule), s.id); ok(s.bpm[0] < s.bpm[1] && s.goal && s.ear && s.name, s.id); });
  const s1 = DR.STAGES[0];
  eq([s1.id, s1.rule.mat, s1.rule.rh, s1.rule.reg], ['gt2', 'guide', 'h2', 'home']);
  ok(DR.STAGES.every((s, i) => i === 0 || s.part >= DR.STAGES[i - 1].part), '부 차례');
});
test('규칙 정리: 모르는 값은 기본 · 글자로 온 값(화면 data-*)도 받는다 · 설명 글', () => {
  eq(DR.cleanRule({ mat: 'x', rh: 'q', sq: 9, land: 5, reg: 'up', appr: 'y', hold: 3, dir: 0 }), Object.assign({}, DR.DEFAULT));
  eq(DR.cleanRule({ sq: '3', hold: '4', dir: '-1', land: '3' }), Object.assign({}, DR.DEFAULT, { sq: 3, hold: 4, dir: -1, land: '3' }));
  eq(DR.describe(DR.stageById('g3').rule), '스케일 · 셋잇단 · 3음 묶음 · 코드톤 착지 · 제자리');
  eq(DR.describe(Object.assign({}, DR.DEFAULT, { reg: 'arch', dir: -1 })), '스케일 · 8분 · 코드톤 착지 · 내려갔다 올라오기');
});
test('모든 단계 × 진행 여섯: 칸마다 첫 박 착지 · 길이 · 착지 음 · 들어가기 · 셋잇단 박 머리 · 지판 안 · 크게 안 뜀(8반음까지)', () => {
  PROGS.forEach(([name, text, key]) => {
    const slots = slotsOf(text, key);
    DR.STAGES.forEach((s) => {
      const b = DR.build(slots, s.rule);
      check(b, slots, s.rule, `${name}/${s.id}`);
      ok(leaps(b) <= 8, `${name}/${s.id} 뜀 ${leaps(b)}`);
    });
  });
});
test('축 조합 2,000개 × 진행 여섯: 같은 검사 · 흔한 연습은 12반음 넘게 안 뜀(드문 조합은 1옥타브 반) · 같은 입력이면 같은 줄', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const A = DR.AXES;
  let n = 0;
  for (let k = 0; k < 2000; k++) {
    const r = { mat: A.mat[rnd(5)], rh: A.rh[rnd(5)], sq: A.sq[rnd(8)], land: A.land[rnd(6)], reg: A.reg[rnd(2)], appr: A.appr[rnd(3)], hold: A.hold[rnd(3)], dir: A.dir[rnd(2)] };
    const [name, text, key] = PROGS[k % PROGS.length];
    const slots = slotsOf(text, key);
    const home = k % 3 === 0 ? 48 + rnd(24) : undefined;
    const b = DR.build(slots, r, { home });
    check(b, slots, r, `${name}/${JSON.stringify(r)}`);
    // 흔한 연습(제자리 · 스케일 · 펜타 · 8분 이상 · 걷기 · 묶음 셋까지)은 12반음 안. 드문 조합(코드톤 큰 묶음 · 2분 · 4분+들어가기 · 올라갔다 내려오기의 이음매)은 1옥타브 반 안
    const common = r.reg === 'home' && ['scale', 'pent'].includes(r.mat) && r.sq <= 3 && ['e8', 't8', 's16'].includes(r.rh);
    const span = (r.sq - 1) * { scale: 1.7, pent: 2.4, chord: 3.4, tens: 2.4, guide: 6 }[r.mat]; // 묶음 하나가 덮는 음역 (머리로 돌아가는 뜀)
    const tight = r.mat === 'guide' || r.rh === 'h2' || (r.rh === 'q4' && (r.appr !== 'none' || r.hold > 0)); // 칸마다 자유로운 음이 하나 안팎: 뜀을 못 피한다
    if (!tight) ok(leaps(b) <= (common ? 12 : Math.max(19, span + 12)), `${name}/${JSON.stringify(r)} 뜀 ${leaps(b)}`);
    if (k % 50 === 0) eq(DR.build(slots, r, { home }).notes, b.notes, '같은 줄');
    n++;
  }
  ok(n === 2000);
});
test('1단계 가이드톤 2음(ii–V–I): 3·7도만 · 코드가 바뀔 때 2반음 안(같은 음 · 반음 · 온음) · 이음매도', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, DR.stageById('gt2').rule);
  const segs = bySeg(b, 4);
  const ps = slots.map(DR.prep);
  segs.forEach((ns, i) => { eq(ns.length, 2); ns.forEach((x) => ok(ps[i].guidePcs.includes(mod(x.midi, 12)), '가이드톤만')); });
  for (let i = 0; i < 4; i++) ok(Math.abs(segs[(i + 1) % 4][0].midi - segs[i][1].midi) <= 2, `${i} → ${i + 1}: ${segs[i][1].midi} → ${segs[(i + 1) % 4][0].midi}`);
});
test('제자리: 시작 자리 둘레(1옥타브 반) 안 · 고른 시작 자리를 따라간다', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  [48, 60, 67].forEach((home) => DR.STAGES.filter((s) => s.rule.reg === 'home').forEach((s) => {
    const b = DR.build(slots, s.rule, { home });
    b.notes.forEach((x) => ok(Math.abs(x.midi - b.home) <= 14, `${s.id} home ${home}: ${x.midi}`));
    ok(Math.abs(b.notes[0].midi - home) <= 9, `${s.id} 첫 음 ${b.notes[0].midi} (시작 ${home})`);
  }));
});
test('올라갔다 내려오기: 앞 절반에 가장 높은 음 쪽으로 · 지판을 1옥타브 넘게 쓴다', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, DR.stageById('arch8').rule);
  const ms = b.notes.map((x) => x.midi);
  const top = ms.indexOf(Math.max(...ms));
  ok(top >= ms.length * 0.35 && top <= ms.length * 0.65, `가장 높은 음 자리 ${top}/${ms.length}`);
  ok(Math.max(...ms) - Math.min(...ms) >= 12, '1옥타브 넘게');
  ok(ms[0] < ms[top] - 7 && ms[ms.length - 1] < ms[top] - 7, '처음 · 끝은 아래');
});
test('묶음: 3음 묶음 셋잇단은 박마다 묶음 하나(도레미 · 레미파: 머리가 한 칸씩)', () => {
  const slots = slotsOf('| Cmaj7 | Cmaj7 |');
  const b = DR.build(slots, Object.assign({}, DR.stageById('g3').rule, { land: 'any' }));
  const ms = b.notes.map((x) => x.midi);
  const sc = DR.prep(slots[0]).scalePcs;
  // 첫 박 세 음: 한 칸씩, 둘째 박 머리 = 첫 박 머리 한 칸 옆
  eq(ms[1], DR.stepBy(ms[0], Math.sign(ms[1] - ms[0]), sc));
  eq(ms[3], DR.stepBy(ms[0], Math.sign(ms[1] - ms[0]), sc), '머리가 한 칸');
});
test('지판 자리: 음마다 자리 · 그 음높이 · 15프렛 안 · 한 자리에 머문다(옆 음 사이 프렛 평균 2.5 안)', () => {
  const slots = slotsOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  DR.STAGES.forEach((s) => {
    const b = DR.build(slots, s.rule);
    DR.place(b.notes);
    b.notes.forEach((x) => { ok(x.place && FB.midiAt(x.place.string, x.place.fret) === x.midi && x.place.fret <= 15, `${s.id} 자리 ${x.midi}`); });
    let sum = 0;
    for (let i = 1; i < b.notes.length; i++) sum += Math.abs(b.notes[i].place.fret - b.notes[i - 1].place.fret);
    ok(sum / (b.notes.length - 1) <= 2.5, `${s.id} 프렛 이동 평균 ${(sum / (b.notes.length - 1)).toFixed(2)}`);
  });
  const b = DR.build(slots, DR.stageById('sc8').rule, { home: FB.midiAt(3, 5) });
  DR.place(b.notes, { string: 3, fret: 5 });
  ok(Math.abs(b.notes[0].place.fret - 5) <= 3, '고른 자리 둘레에서 시작');
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
