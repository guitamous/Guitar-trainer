/* voicing.js 테스트 (컴핑 · 코드 보이싱, 12-13): node tests/voicing.test.js */
const path = require('path');
['theory', 'fretboard', 'voicing'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { theory: TH, fretboard: FB, voicing: V } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const ch = (t) => TH.parseChord(t);

console.log('보이싱 (voicing.js)');
// 드롭2 4 · 3 · 2 · 1번줄 (C maj7: G C E B = 4번줄 5 · 3번줄 5 · 2번줄 5 · 1번줄 7)
const DROP2 = { id: 'd2', notes: V.notesFromCells([{ string: 4, fret: 5 }, { string: 3, fret: 5 }, { string: 2, fret: 5 }, { string: 1, fret: 7 }]) };

test('개방현 음높이가 지판과 같다', () => {
  for (let s = 1; s <= 6; s++) eq(FB.midiAt(s, 0) - FB.midiAt(s, 0), 0);
  const p = V.placements({ id: 'x', notes: [[6, '1']] }, ch('E'));
  ok(p.some((q) => q.cells[0].fret === 0 && q.cells[0].midi === FB.midiAt(6, 0)), '6번줄 개방 = E');
});

test('C maj7 기준으로 찍은 자리 → 줄마다 도수 · 이름', () => {
  eq(DROP2.notes, [[4, '5'], [3, '1'], [2, '3'], [1, '7']]);
  eq(V.autoName(DROP2.notes), '4321줄 · 5 1 3 7');
  eq(V.degOfRef(62), '9');
  eq(V.degOfRef(69), '13');
});

test('maj7 하나로 다른 코드 종류가 저절로 (도수가 역할을 따라 ♯ · ♭)', () => {
  const lab = (t) => V.placements(DROP2, ch(t))[0].cells.map((c) => c.label);
  eq(lab('Dm7'), ['5', '1', '♭3', '♭7']);
  eq(lab('G7'), ['5', '1', '3', '♭7']);
  eq(lab('Bm7b5'), ['♭5', '1', '♭3', '♭7']);
  eq(lab('C6'), ['5', '1', '3', '6']);
  eq(lab('Cdim7'), ['♭5', '1', '♭3', '°7']);
  eq(lab('C7sus4'), ['5', '1', '4', '♭7']);
  eq(lab('C'), ['5', '1', '3', '1'], '3화음은 7도 자리에 근음을 겹친다');
});

test('놓을 자리: 음이 맞고 네 칸(다섯 프렛) 안 · Dm7 드롭2는 7 · 7 · 6 · 8프렛', () => {
  const ps = V.placements(DROP2, ch('Dm7'));
  ok(ps.length >= 1);
  ps.forEach((p) => {
    p.cells.forEach((c) => eq(FB.midiAt(c.string, c.fret), c.midi));
    ok(p.hi - p.lo <= V.SPAN, '네 칸 안');
    p.cells.forEach((c) => ok(c.fret >= 0 && c.fret <= FB.MAX_FRET));
  });
  ok(ps.some((p) => p.cells.map((c) => c.fret).join(',') === '7,7,6,8'));
  const g7 = V.placements(DROP2, ch('G7')).map((p) => p.cells.map((c) => c.fret).join(','));
  ok(g7.includes('0,0,0,1'), 'G7은 개방현 자리도');
});

test('손이 안 닿는 틀은 자리가 없다', () => {
  const wide = { id: 'w', notes: [[6, '1'], [1, '3']] }; // 6번줄 근음 · 1번줄 3도: 어느 코드든 C면 8프렛 · 12프렛처럼 벌어지면 빠진다
  V.placements(wide, ch('Cmaj7')).forEach((p) => ok(p.hi - p.lo <= V.SPAN));
});

test('보이스 리딩: ii–V–I을 가까이 잇는다 (음마다 두 반음 안쪽으로 움직임)', () => {
  const SHELL = { id: 's', notes: V.notesFromCells([{ string: 5, fret: 3 }, { string: 4, fret: 2 }, { string: 3, fret: 4 }]) }; // 5번줄 근음 · 3도 · 7도 (C E B)
  const prog = ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'].map(ch);
  const path = V.lead(prog, [DROP2, SHELL], { mode: 'near', center: 5 });
  ok(path.every(Boolean), '칸마다 하나');
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1].cand.cells.map((c) => c.midi);
    const b = path[i].cand.cells.map((c) => c.midi);
    const mv = b.reduce((s, m) => s + Math.min(...a.map((x) => Math.abs(x - m))), 0) / b.length;
    ok(mv <= 2, `${i}번째로 평균 ${mv.toFixed(1)}반음`);
  }
});

test('보이스 리딩 탑노트 (드롭2 네 자리바꿈): 가장 높은 음이 크게 뛰지 않는다', () => {
  const prog = ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Em7', 'A7', 'Dm7', 'G7'].map(ch);
  const INV = [['5', '1', '3', '7'], ['7', '3', '5', '1'], ['1', '5', '7', '3'], ['3', '7', '1', '5']].map((d, i) => ({ id: 'i' + i, notes: [[4, d[0]], [3, d[1]], [2, d[2]], [1, d[3]]] })); // 드롭2 네 자리바꿈
  const path = V.lead(prog, INV, { mode: 'top', center: 7 });
  for (let i = 1; i < path.length; i++) ok(Math.abs(path[i].cand.top - path[i - 1].cand.top) <= 4, `${i}: ${path[i - 1].cand.top} → ${path[i].cand.top}`);
});

test('제외한 코드 종류는 그 틀을 안 쓴다 · 쓸 틀이 없으면 그 칸은 비운다', () => {
  const off = { d2: { m7: true } };
  ok(!V.usable(DROP2, ch('Dm7'), off));
  ok(V.usable(DROP2, ch('G7'), off));
  const path = V.lead(['Dm7', 'G7'].map(ch), [DROP2], { off });
  eq(path[0], null);
  ok(path[1]);
});

test('자리바꿈: 같은 줄들에서 도수를 한 칸씩 (5137 → 7351 → 1573 → 3715) · 넷이면 칸마다 네 프렛 안에서 이어진다 · 개방현은 피한다', () => {
  let n = DROP2.notes;
  const T = [DROP2];
  for (let r = 0; r < 3; r++) { n = V.rotate(n); T.push({ id: 'r' + r, notes: n }); }
  eq(T.map((t) => t.notes.map((x) => x[1]).join('')), ['5137', '7351', '1573', '3715']);
  const path = V.lead(['Dm7', 'G7', 'Cmaj7', 'Am7', 'Dm7', 'G7', 'Em7', 'A7'].map(ch), T, { center: 5 });
  for (let i = 1; i < path.length; i++) ok(Math.abs(path[i].cand.w - path[i - 1].cand.w) <= 4, `${i}: ${path[i - 1].cand.w} → ${path[i].cand.w}`);
  path.forEach((p) => ok(p.cand.cells.every((c) => c.fret > 0), '개방현 없이'));
});

test('코드 종류만 고친 모양(byQ): 그 종류에서는 고친 모양, 다른 종류는 CM7에서 옮긴 모양', () => {
  const cm7 = ch('Cm7');
  // Cm7에서 ♭3을 2번줄 대신 3번줄 8프렛(E♭)으로, 근음은 빼고: 4번줄 5 · 3번줄 ♭3 · 1번줄 ♭7
  const n = V.notesFromCellsFor([{ string: 4, fret: 5 }, { string: 3, fret: 8 }, { string: 1, fret: 6 }], cm7);
  eq(n, [[4, '5'], [3, '3'], [1, '7']]);
  const tpl = Object.assign({}, DROP2, { byQ: { m7: n } });
  eq(V.placements(tpl, ch('Dm7'))[0].cells.map((c) => `${c.string}:${c.label}`), ['4:5', '3:♭3', '1:♭7'], 'm7은 고친 모양');
  eq(V.placements(tpl, ch('G7'))[0].cells.map((c) => c.label), ['5', '1', '3', '♭7'], '7은 그대로');
  eq(V.notesFromCellsFor([{ string: 2, fret: 5 }], cm7), [[2, 'M3']], '마이너 위의 장3도는 따로 (M3)');
  eq(V.labelFor('M3', cm7), '3');
});

test('도수표: ♭ · ♯ 고른 것 → 코드 이름 · 겹치는 음은 막고 · 어보이드 표시 · 보이싱이 그 코드로', () => {
  const G = (g) => V.gridChord(Object.assign(V.GRID_CM7(), g));
  eq(G({}).symbol, 'CM7');
  eq(G({ 3: 'b', 7: 'b' }).symbol, 'Cm7');
  eq(G({ 3: 'b', 5: 'b', 7: 'b' }).quality, 'm7b5');
  eq(G({ 3: 'b', 5: 'b', 7: null, 13: 'n' }).symbol, 'C°7');
  eq(G({ 7: null, 13: 'n' }).symbol, 'C6');
  eq(G({ 3: null, 11: 'n', 7: 'b' }).symbol, 'C7sus4');
  eq(G({ 7: 'b', 9: 'b', 13: 'n' }).symbol, 'C7(♭9,13)');
  const cells = V.gridCells(Object.assign(V.GRID_CM7(), { 3: 'b' }));
  const cell = (c, v) => cells.find((x) => x.col === c).cells.find((x) => x.v === v);
  ok(!cell('9', 's').ok, '♭3이 있으면 ♯9(같은 음)는 막는다');
  ok(cell('9', 'b').avoid, '도미넌트가 아니면 ♭9는 어보이드');
  ok(V.gridCells(V.GRID_CM7()).find((x) => x.col === '11').cells.find((x) => x.v === 'n').avoid, '장3도 위의 11은 어보이드');
  eq(V.placements(DROP2, G({ 3: 'b', 7: 'b' }))[0].cells.map((c) => c.label), ['5', '1', '♭3', '♭7']);
  const T9 = { id: 't', notes: [[4, '7'], [3, '3'], [2, '13'], [1, '9']] };
  eq(V.placements(T9, G({ 7: 'b', 9: 'b', 13: 'b' }))[0].cells.map((c) => c.label), ['♭7', '3', '♭13', '♭9'], '보이싱의 텐션도 도수표의 ♭ · ♯을 따라');
});

test('같은 줄 텐션 선택지: 한 줄에 텐션을 둘 찍으면 처음 것이 그 줄의 음 · 나머지는 바꿔 칠 수 있는 선택지 · 보이스 리딩은 둘 다 놓아 본다', () => {
  // 4번줄 B(7) · 3번줄 E(3) · 2번줄 A(13) · 1번줄 D(9) + 2번줄 F♯(♯11)
  const cells = [{ string: 4, fret: 9 }, { string: 3, fret: 9 }, { string: 2, fret: 10 }, { string: 1, fret: 10 }, { string: 2, fret: 7 }];
  eq(V.notesFromCells(cells), [[4, '7'], [3, '3'], [2, '13'], [1, '9']]);
  eq(V.optsFromCells(cells), [[2, '♯11']]);
  const tpl = { id: 'o', notes: V.notesFromCells(cells), opts: V.optsFromCells(cells) };
  eq(V.variants(tpl, ch('Cmaj7')).map((v) => v.map((n) => n[1]).join(' ')), ['7 3 13 9', '7 3 ♯11 9']);
  eq(V.autoName(tpl.notes, tpl.opts), '4321줄 · 7 3 13 9 (2번줄 ♯11로도)');
  const path = V.lead(['Cmaj7', 'Fmaj7'].map(ch), [tpl], { center: 8 });
  ok(path.every((p) => p && p.cand.cells.length === 4), '선택지 가운데 하나만 (한 줄에 한 음)');
});

test('음마다 자리 매핑: 코드에 맞는 음의 자리를 모아 모양째 옮김 · 안 찍은 음은 같은 무리에서 반음 · 한 줄에 두 음이면 못 잡음', () => {
  const map = { '1': [3, 5], '3': [2, 5], '♭3': [2, 4], '5': [4, 5], '7': [1, 7], '♭7': [1, 6] };
  const tpl = { id: 'm', map };
  const at = (t) => V.placements(tpl, ch(t))[0].cells.map((c) => `${c.string}:${c.fret}${c.auto ? '*' : ''}`).join(' ');
  eq(at('Cmaj7'), '3:5 2:5 4:5 1:7');
  eq(at('Cm7'), '3:5 2:4 4:5 1:6');
  eq(at('Cm7b5'), '3:5 2:4 4:4* 1:6', '♭5는 5에서 반음 내린 자리');
  eq(at('Dm7'), '3:7 2:6 4:7 1:8', '근음만큼 모양째');
  eq(V.keysFor(V.gridChord(Object.assign(V.GRID_CM7(), { 7: 'b', 9: 'b' }))), ['1', '3', '5', '♭7', '♭9']);
  eq(V.placements({ id: 'x', map: { '1': [3, 5], '♭5': [3, 11], '3': [2, 5] } }, ch('Cm7b5')).length, 0, '1과 ♭5가 같은 줄');
  const path = V.lead(['Dm7', 'G7', 'Cmaj7'].map(ch), [tpl], { center: 5 });
  ok(path.every(Boolean));
});

test('3도 줄의 4 (sus4): 도수표 3♯ 칸 = 4 · sus4 코드는 4 자리 (11을 찍었으면 그 자리)', () => {
  eq(V.gridKey('3', 's'), '4');
  eq(V.gridChord(Object.assign(V.GRID_CM7(), { 3: 's', 7: 'b' })).symbol, 'C7sus4');
  const map = { '1': [3, 5], '4': [2, 6], '5': [4, 5], '♭7': [1, 6] };
  eq(V.placements({ id: 's', map }, ch('C7sus4'))[0].cells.map((c) => c.label), ['1', '4', '5', '♭7']);
  eq(V.placements({ id: 's2', map: { '1': [3, 5], '11': [2, 6], '5': [4, 5] } }, ch('Csus4'))[0].cells.map((c) => `${c.string}:${c.fret}`), ['3:5', '2:6', '4:5']);
});

test('안 쓰는 줄(skip): 5도 안 씀이면 어느 코드든 5도 무리를 빼고 · 파워코드는 1 · 5만', () => {
  const map = { '1': [5, 3], '3': [4, 2], '♭3': [4, 1], '5': [3, 0], '7': [3, 4], '♭7': [3, 3] };
  const shell = { id: 's', map, skip: ['5'] };
  eq(V.placements(shell, ch('Cmaj7'))[0].cells.map((c) => c.label), ['1', '3', '7']);
  eq(V.placements(shell, ch('Cm7b5'))[0].cells.map((c) => c.label), ['1', '♭3', '♭7']);
  eq(V.mapName(map, ['5']), '543줄 · 1 3 7 (음 6개 매핑 · 5도 안 씀)');
  const power = { id: 'p', map: { '1': [6, 8], '5': [5, 10] }, skip: ['3', '7', '9', '11', '13'] };
  eq(V.placements(power, ch('G7'))[0].cells.map((c) => c.label), ['1', '5']);
});

test('자동 텐션: 끄면 적힌 것만 · 켜면 이유가 있을 때만(키 안의 텐션, 마이너로 가는 V7은 ♭9 · ♭13) · 얼터드는 계획(colorPlan)대로 · 둘까지 쌓고 반음 부딪힘은 안 쌓음', () => {
  const map = { '1': [5, 3], '3': [4, 2], '♭3': [4, 1], '5': [3, 0], '7': [3, 4], '♭7': [3, 3], '9': [2, 3], '13': [1, 5], '11': [2, 6], '♭9': [2, 2], '♯9': [2, 4], '♭13': [1, 4] };
  const shell = { id: 's', map, skip: ['5'] };
  const prog = ['Dm7', 'G7', 'Cmaj7', 'A7', 'Dm7', 'G7', 'Cmaj7', 'Cmaj7'].map(ch);
  eq(V.lead(prog, [shell], { center: 5, tension: false }).filter((p) => p.cand.ten).length, 0, '끄면 (적힌 텐션이 없는 곡) 텐션 없음');
  const on = V.lead(prog, [shell], { center: 5, tension: true });
  ok(on.every((p) => (p.cand.ten || '').split(',').filter(Boolean).length <= 2), '둘까지만 쌓는다');
  ok(!on[3].cand.ten || on[3].cand.ten.split(',').every((t) => ['♭9', '♭13'].includes(t)), `A7 → Dm7은 ♭9 · ♭13만 (${on[3].cand.ten})`);
  // 계획: 메이저로 풀리는 V7만, 바퀴마다 다르게 · 같은 바퀴는 같은 답
  const plans = Array.from({ length: 12 }, (_, c) => V.colorPlan(prog, c));
  plans.forEach((pl) => { [0, 2, 3, 4, 6, 7].forEach((i) => eq(pl[i], null, `계획은 G7(→C)에만 (${prog[i].symbol})`)); });
  ok(plans.some((pl) => pl[1]) && plans.some((pl) => !pl[1]), '바퀴마다 얼터드로 갈 때 · 안 갈 때가 섞인다');
  eq(JSON.stringify(V.colorPlan(prog, 3)), JSON.stringify(V.colorPlan(prog, 3)), '같은 바퀴는 같은 계획');
  const pl = plans.find((x) => x[1]);
  const withPlan = V.lead(prog, [shell], { center: 5, tension: true, plan: pl });
  const t1 = (withPlan[1].cand.ten || '').split(',');
  ok(pl[1].some((t) => t1.includes(t)), `계획한 얼터드를 컴핑이 친다 (${pl[1]} → ${withPlan[1].cand.ten})`);
  ok(!t1.includes('9') && !t1.includes('13'), '얼터드 칸에는 9 · 13을 안 넣는다');
  eq(V.lead(prog, [shell], { center: 5, tension: false, plan: pl })[1].cand.ten, undefined, '자동 텐션을 끄면 계획도 안 따른다');
  const g13 = V.lead([ch('G13')], [shell], { center: 5, tension: false })[0];
  eq(g13.cand.ten, '13', '끔이어도 악보에 적힌 G13은 13');
  const full = { id: 'f', map: { '1': [5, 3], '3': [4, 2], '5': [3, 0], '7': [2, 0], '9': [5, 5] } };
  const t9 = V.tensionShapes(full, ch('Cmaj7'), ['9']);
  ok(t9.length && t9[0].cells.some((c) => c.label === '9') && !t9[0].cells.some((c) => c.label === '1'), '줄이 차 있으면 9는 근음 자리에 바꿔 끼운다');
});

test('텐션을 넣어 손가락이 넷 넘게 필요하면 근음을 뺀다 (바레로 안 될 때) · 매핑 보이싱 리딩', () => {
  const map = { '1': [6, 8], '3': [4, 9], '♭3': [4, 8], '7': [3, 9], '♭7': [3, 8], '11': [2, 6], '9': [1, 10] };
  const tpl = { id: 'u', map, skip: ['5'] };
  const both = V.tensionShapes(tpl, ch('Dm7'), ['9', '11'], true).find((x) => x.ten === '9,11');
  ok(both && both.noRoot && !both.cells.some((c) => c.label === '1'), 'Dm7 + 9 + 11은 근음을 빼고');
  ok(V.fingers(both.cells) <= 4);
  eq(V.fingers([{ fret: 5 }, { fret: 5 }, { fret: 5 }, { fret: 7 }, { fret: 8 }]), 3, '같은 프렛 셋은 바레 하나');
  const path = V.lead(['Dm7', 'G7', 'Cmaj7'].map(ch), [{ id: 'm', map: { '1': [5, 3], '3': [4, 2], '♭3': [4, 1], '7': [3, 4], '♭7': [3, 3] } }], { center: 5 });
  ok(path.every(Boolean), '매핑 보이싱 리딩이 멈추지 않는다');
});

test('자리바꿈(invertMap): 줄마다 같은 줄의 다음 도수로 · 안 쓰는 줄은 건너뜀 · 쉘은 한 번, 드롭2는 차례로 · 벌어지면 null', () => {
  const shell = { '1': [5, 3], '3': [4, 2], '7': [3, 4] };
  eq(V.invertMap(shell, ['5'], 1), { '3': [5, 7], '7': [4, 9], '1': [3, 5] });
  eq(V.invertMap(V.invertMap(shell, ['5'], 1), ['5'], 1), null, '쉘의 두 번째 자리바꿈은 다섯 프렛 넘게 벌어진다');
  const withT = V.invertMap(Object.assign({ '9': [2, 3], '13': [2, 5], '♭9': [2, 2] }, shell), ['5'], 1);
  ok(withT['9'] && withT['9'][0] === 2 && withT['13'] && withT['13'][0] === 2, '텐션은 원래 줄에서 새 모양 가까이');
  ok(!withT['♭9'], '네 프렛 넘게 먼 텐션은 뺀다');
  let d = { '5': [4, 5], '1': [3, 5], '3': [2, 5], '7': [1, 7] };
  d = V.invertMap(d, [], 1);
  eq(Object.keys(d).sort(), ['1', '3', '5', '7']);
  ok(d['1'][0] === 1 && d['5'][0] === 2, '드롭2: 1번줄 7 → 1, 2번줄 3 → 5');
  const path = V.lead(['Dm7', 'G7', 'Cmaj7'].map(ch), [{ id: 'a', map: shell, skip: ['5'] }, { id: 'b', map: V.invertMap(shell, ['5'], 1), skip: ['5'] }], { center: 5 });
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1].cand.cells.map((c) => c.midi);
    const b = path[i].cand.cells.map((c) => c.midi);
    const mv = b.reduce((t, m) => t + Math.min(...a.map((x) => Math.abs(x - m))), 0) / b.length;
    ok(mv <= 2, `쉘 + 자리바꿈이면 음마다 두 반음 안쪽으로 이어진다 (${mv.toFixed(1)})`);
  }
});

test('이 모양 빼기(ban): 열쇠는 손 모양 그대로 (줄 · 프렛 차이) · 같은 줄 같은 모양을 자리만 옮긴 것은 같이 빠지고 나머지는 산다', () => {
  const shell = { '1': [5, 3], '3': [4, 2], '♭3': [4, 1], '7': [3, 4], '♭7': [3, 3] };
  const T = [{ id: 'a', map: shell, skip: ['5'] }, { id: 'b', map: V.invertMap(shell, ['5'], 1), skip: ['5'] }];
  const prog = ['Dm7', 'G7', 'Cmaj7', 'Am7'].map(ch);
  const first = V.lead(prog, T, { center: 5 });
  const k = V.banKey(first[0].cand);
  ok(/^shape:/.test(k), k);
  const moved = { cells: first[0].cand.cells.map((c) => Object.assign({}, c, { fret: c.fret + 5 })) };
  eq(V.banKey(moved), k, '자리만 옮기면 같은 열쇠');
  const after = V.lead(prog, T, { center: 5, ban: new Set([k]) });
  ok(after.every((p) => !p || V.banKey(p.cand) !== k), '뺀 모양은 어느 칸에도 안 나온다 (Am7도 같은 모양이면 같이)');
  ok(after[0] && V.banKey(after[0].cand) !== k, 'Dm7은 다른 모양으로');
  ok(after[1] && after[2], '모양이 다른 G7 · Cmaj7은 그대로 산다');
  const g7 = V.banKey(first[1].cand);
  ok(g7 !== k, 'm7과 7은 3도 · 7도 프렛이 달라 다른 모양');
});

test('손 박스(가까이): 네 프렛 + 좌우 한 프렛 안에서만 잡는다 · 박스를 옮기면 그 자리로 · 여섯 프렛 넘게 벌어진 모양은 안 쓴다', () => {
  const shell = { '1': [5, 3], '3': [4, 2], '♭3': [4, 1], '7': [3, 4], '♭7': [3, 3] };
  const s6 = { '1': [6, 8], '7': [4, 9], '♭7': [4, 8], '3': [3, 9], '♭3': [3, 8] };
  const T = [{ id: 'a', map: shell, skip: ['5'] }, { id: 'b', map: V.invertMap(shell, ['5'], 1), skip: ['5'] }, { id: 'c', map: s6, skip: ['5'] }];
  const prog = ['Dm7', 'G7', 'Cmaj7', 'Am7', 'D7', 'Gm7', 'C7', 'Fmaj7'].map(ch);
  const outN = (cells, lo) => cells.filter((c) => c.fret < lo - 1 || c.fret > lo + 4).length;
  [3, 5, 8].forEach((lo) => {
    const path = V.lead(prog, T, { box: lo });
    let inside = 0;
    path.forEach((p, i) => {
      ok(p, `${lo}프렛 박스에서 ${prog[i].symbol} 모양이 있다`);
      const best = V.lead([prog[i]], T, { box: lo })[0]; // 그 코드 혼자서 박스에 가장 잘 드는 모양
      eq(outN(p.cand.cells, lo), outN(best.cand.cells, lo), `${lo}프렛 박스: ${prog[i].symbol}은 박스 안에 드는 모양이 있으면 그것 (없으면 가장 가까운 밖)`);
      if (!outN(p.cand.cells, lo)) inside++;
    });
    ok(inside >= prog.length / 2, `${lo}프렛 박스: 반 넘게 박스 안 (${inside}/${prog.length})`);
  });
  ok(V.spanOk([{ fret: 3 }, { fret: 7 }]) && !V.spanOk([{ fret: 3 }, { fret: 8 }]), '다섯 프렛까지 · 여섯 프렛은 못 잡음');
  ok(V.spanOk([{ fret: 0 }, { fret: 7 }, { fret: 3 }]), '개방현은 벌어짐에 안 셈');
  eq(V.boxCost([{ fret: 5 }, { fret: 8 }], 5), 0, '박스 안');
  eq(V.boxCost([{ fret: 4 }, { fret: 9 }], 5), 4, '좌우 한 프렛은 조금');
  ok(V.boxCost([{ fret: 10 }], 5) >= 30, '박스 밖은 크게');
});

test('기본 원형(presets): 쉘 · 드롭2 · 드롭3 · 3화음 + 자리바꿈 · 같은 음 두 번 안 잡음 · 텐션은 대중적인 자리 · 3화음은 7도 코드에 안 씀', () => {
  const P = V.presets();
  ok(P.length >= 20, `원형 ${P.length}개`);
  eq([...new Set(P.map((p) => p.kind))].sort(), ['drop2', 'drop3', 'shell', 'triad']);
  const cellsOf = (id, sym) => { const t = P.find((p) => p.id === id); const c = ch(sym); const ts = V.writtenTensions(c); const ps = ts.length ? V.tensionShapes(t, c, ts, true).filter((x) => x.ten === ts.join(',')) : V.placements(t, c); return ps.length ? ps.sort((a, b) => Math.abs(a.lo - 5) - Math.abs(b.lo - 5))[0].cells.slice().sort((a, b) => b.string - a.string).map((x) => `${x.string}@${x.fret}`).join(' ') : null; };
  eq(cellsOf('p20', 'Cm11'), '5@3 4@1 3@3 1@1', '5번줄 쉘 Cm11 = x31x1 (11은 1번줄)');
  eq(cellsOf('p40', 'C13'), '5@3 4@7 3@3 2@5', '드롭2 C13: 13이 5도 자리에');
  eq(cellsOf('p40', 'Cmaj9'), '5@5 4@5 3@4 2@5', '드롭2 Cmaj9: 9가 근음 자리에');
  eq(cellsOf('p60', 'C13'), '6@8 4@8 3@9 2@10', '드롭3 C13 = 8x89 10x');
  eq(cellsOf('p10', 'C7(♯9)'), '6@8 5@7 4@8 3@8', '6번줄 쉘 C7♯9 = 8788');
  P.forEach((t) => ['Cmaj7', 'C7', 'Cm7', 'C'].forEach((sym) => V.placements(t, ch(sym)).forEach((x) => {
    const pcs = x.cells.map((c) => c.midi % 12);
    ok(new Set(pcs).size === pcs.length, `${t.name} ${sym}: 같은 음을 두 번 안 잡는다`);
  })));
  const path = V.lead(['Dm7', 'G7', 'Cmaj7', 'C', 'F', 'G'].map(ch), P, { box: 5, tension: true });
  ok(path.every(Boolean), '다 잡는다');
  ok(path.slice(0, 3).every((p) => p.tpl.kind !== 'triad'), '7도 코드에는 3화음 원형을 안 쓴다');
  path.forEach((p) => { ok(V.spanOk(p.cand.cells) && V.fingers(p.cand.cells) <= 4, `${p.tpl.name}: 다섯 프렛 · 손가락 넷 안`); });
});

test('탑노트 라인(원형): 맨 위 음은 3 · 7도로 반음 · 온음씩 내려가거나 붙잡고(가이드톤 라인), 손은 두 프렛 안쪽으로 움직인다', () => {
  const P = V.presets();
  ['Dm7 G7 Cmaj7 Cmaj7', 'Cm7 F7 B♭maj7 E♭maj7 Am7♭5 D7 Gm7 Gm7', 'Dm7♭5 G7 Cm7 Cm7'].forEach((s) => {
    const prog = s.split(' ').map(ch);
    const path = V.lead(prog, P, { mode: 'top', center: 5 });
    const tops = path.map((p) => p.cand.cells.reduce((a, b) => (a.midi > b.midi ? a : b)));
    const guide = tops.filter((t) => ['3', '♭3', '7', '♭7', '6'].includes(t.label)).length;
    ok(guide >= prog.length - 1, `${s}: 맨 위가 거의 다 3 · 7도 (${tops.map((t) => t.label).join(' ')})`);
    for (let i = 1; i < path.length; i++) {
      ok(Math.abs(tops[i].midi - tops[i - 1].midi) <= 2, `${s}: 맨 위 음이 두 반음 안 (${prog[i].symbol})`);
      const m = (p) => (p.cand.lo + p.cand.hi) / 2;
      ok(Math.abs(m(path[i]) - m(path[i - 1])) <= 2, `${s}: 손이 두 프렛 안 (${prog[i].symbol})`);
    }
  });
});

test('바퀴마다 이어 가기: 앞 바퀴 마지막 모양에서 출발(prev) · 바퀴마다 다른 라인(jitter · avoid) · 방향(dir) · 경계에서도 맨 위 음은 두 반음 안', () => {
  const P = V.presets();
  ['Dm7 G7 Cmaj7 Cmaj7', 'Cm7 F7 B♭maj7 E♭maj7 Am7♭5 D7 Gm7 Gm7'].forEach((s) => {
    const prog = s.split(' ').map(ch);
    let prev = null; let last = null; let dir = -1;
    const lines = [];
    for (let c = 0; c < 6; c++) {
      if (prev) { const t = prev.cand.top; dir = t < 61 ? 1 : t > 70 ? -1 : dir; }
      const path = V.lead(prog, P, { mode: 'top', center: 5, prev, jitter: c, dir, avoid: last });
      ok(path.every(Boolean), `${s}: ${c}바퀴 다 잡는다`);
      if (prev) ok(Math.abs(path[0].cand.top - prev.cand.top) <= 2, `${s}: ${c}바퀴 경계에서 맨 위 음이 두 반음 안 (${prev.cand.top} → ${path[0].cand.top})`);
      for (let i = 1; i < path.length; i++) ok(Math.abs(path[i].cand.top - path[i - 1].cand.top) <= 2, `${s}: ${c}바퀴 안에서 맨 위 음이 두 반음 안`);
      lines.push(path.map((p) => p.cand.top).join(','));
      last = path; prev = path[path.length - 1];
    }
    ok(new Set(lines).size >= 3, `${s}: 여섯 바퀴에 라인이 셋 넘게 (${new Set(lines).size})`);
  });
});

test('낮은 음역 간격(lowMud): 표대로 — 5번줄 쉘 x324(C3 · E3)는 괜찮고, 낮은 자리 6 · 5번줄 쉘 G7 323(G2 · B2)은 탁하다', () => {
  const c = (s, f) => ({ string: s, fret: f, midi: FB.midiAt(s, f) });
  eq(V.lowMud([c(5, 3), c(4, 2), c(3, 4)]), 0, 'x 3 2 4');
  eq(V.lowMud([c(6, 8), c(4, 9), c(3, 9)]), 0, '8 x 9 9');
  eq(V.lowMud([c(6, 8), c(5, 7), c(4, 9)]), 0, '8 7 9 (C3 · E3는 장3도 한계 B♭2 위)');
  ok(V.lowMud([c(6, 3), c(5, 2), c(4, 3)]) > 2, '3 2 3 (G2 · B2)');
});

/* 컴핑 파트너 (12-24, voicing.js partnerShells · topLine · docs/comping.md '컴핑 파트너'): 1단계 쉘 · 2단계 쉘 그대로 + 윗줄 한 음 */
const PT = (txt, key, o = {}) => { const cs = txt.split(' ').map(ch); const sh = V.lead(cs, V.partnerShells(), Object.assign({ mode: 'top', startTop: 60, bare: true }, o.lead || {})); return { cs, sh, top: V.topLine(sh, cs, Object.assign({ keys: cs.map(() => key) }, o.top || {})) }; };
const fretsOf = (x) => [6, 5, 4, 3, 2, 1].map((st) => { const c = x.cand.cells.find((q) => q.string === st); return c ? c.fret : 'x'; }).join(' ');
test('컴핑 파트너 1단계 — 쉘: 원형은 643줄 · 543줄 둘 · ii–V–I은 x535 → 3x34 → x324 (근음 · 3 · 7도만) · 적힌 텐션도 안 넣는다', () => {
  eq(V.partnerShells().map((p) => p.id), ['p00', 'p20']);
  const { sh } = PT('Dm7 G7 Cmaj7', { pc: 0, mode: 'major' });
  eq(sh.map(fretsOf), ['x 5 3 5 x x', '3 x 3 4 x x', 'x 3 2 4 x x']);
  const w = PT('Dm7 G7(b9) Cmaj7', { pc: 0, mode: 'major' }).sh;
  ok(w.every((x) => x.cand.cells.length === 3 && x.cand.cells.every((c) => ['1', '3', '♭3', '7', '♭7'].includes(c.label))), '쉘은 1 · 3 · 7만');
});
test('컴핑 파트너 2단계 — 탑노트: 쉘은 그대로 · 바로 윗줄에 한 음 · 손은 네 프렛 안 · ii–V–I은 9 → 13 → 9 (미 · 미 · 레) · 맨 위 음은 코드톤이거나 키 안의 텐션', () => {
  const key = { pc: 0, mode: 'major' }, r = PT('Dm7 G7 Cmaj7', key);
  eq(r.top.map(fretsOf), ['x 5 3 5 5 x', '3 x 3 4 5 x', 'x 3 2 4 3 x']);
  eq(r.top.map((x) => x.cand.topAdd), ['9', '13', '9']);
  for (const txt of ['Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7', 'Dm7b5 G7 Cm7 Cm7 Fm7 Bb7 Ebmaj7 G7(b9)', 'C G Am F', 'Cdim7 F6 E7 Am6 D7sus4 G7 Cmaj7 C7', 'F7 Bb7 F7 Cm7 F7 Bb7 Bdim7 F7 D7 Gm7 C7']) for (const jitter of [1, 2, 3, 4]) {
    const k = /Cm7/.test(txt) && !/F7 Bb7 F7/.test(txt) ? { pc: 0, mode: 'minor' } : key, p = PT(txt, k, { top: { jitter } });
    p.top.forEach((x, i) => {
      const s0 = p.sh[i], top = x.cand.cells.filter((c) => c.top);
      eq(x.cand.cells.filter((c) => !c.top), s0.cand.cells, '쉘은 그대로'); eq(x.shell, s0);
      ok(top.length === 1, `${txt} ${i}: 얹은 음 하나 (${top.length})`);
      const t = top[0], fr = x.cand.cells.map((c) => c.fret).filter((f2) => f2 > 0);
      eq(t.string, Math.min(...s0.cand.cells.map((c) => c.string)) - 1, '바로 윗줄');
      ok(Math.max(...fr) - Math.min(...fr) <= 3 && V.fingers(x.cand.cells) <= 4, '네 프렛 · 네 손가락 안');
      ok(t.midi === x.cand.top && t.midi > s0.cand.top, '맨 위 음');
      const c = p.cs[i], semis = (((t.midi - c.rootPc) % 12) + 12) % 12, allowed = c.tones.map((q) => (((q.pc - c.rootPc) % 12) + 12) % 12).concat(V.tensionsFor(c, p.cs[(i + 1) % p.cs.length]).concat(V.writtenTensions(c)).map((n) => ({ '9': 2, '11': 5, '13': 9, '♭9': 1, '♯9': 3, '♯11': 6, '♭13': 8 })[n]));
      ok(allowed.includes(semis), `${c.symbol}: 얹은 음 ${t.label}`);
    });
    const tops = p.top.map((x) => x.cand.top), jumps = tops.slice(1).filter((m, i) => Math.abs(m - tops[i]) > 4).length;
    ok(jumps <= 1, `${txt}: 맨 위 음이 4반음 넘게 뛰는 자리 ${jumps}`);
  }
});
test('컴핑 파트너 2단계 — 적힌 텐션이 손에 닿으면 그 음이 맨 위 · 3화음은 5도부터 (화음을 먼저 채운다) · iii의 9도(키 밖)는 안 얹는다 · 같은 씨앗이면 같은 줄', () => {
  const key = { pc: 0, mode: 'major' };
  eq(PT('Dm7 G7(13) Cmaj7', key).top[1].cand.topAdd, '13');
  const tri = PT('C G Am F', key).top.map((x) => x.cand.topAdd);
  ok(tri.filter((x) => x === '5').length >= 3, '3화음의 맨 위 음: ' + tri.join(' '));
  for (const jitter of [1, 2, 3, 4, 5, 6]) { const e = PT('Cmaj7 Em7 Am7 Dm7', key, { top: { jitter } }).top[1]; ok(e.cand.topAdd !== '9', 'Em7 위에 F♯은 안 얹는다'); }
  eq(PT('Cmaj7 Am7 Dm7 G7', key, { top: { jitter: 7 } }).top.map(fretsOf), PT('Cmaj7 Am7 Dm7 G7', key, { top: { jitter: 7 } }).top.map(fretsOf));
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
if (fail) process.exit(1);
