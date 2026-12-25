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

/* 컴핑 파트너 (12-24, voicing.js partner · docs/comping.md '컴핑 파트너' · '손잡이'): 모양 [자동 | 바레 | 쉘] · 오픈코드 · 베이스 · 베이스 라인 · 탑 라인 */
const KC = { pc: 0, mode: 'major' };
const PT = (txt, o = {}) => { const cs = txt.split(' ').map(ch); return { cs, r: V.partner(cs, Object.assign({ center: 4, keys: cs.map(() => KC) }, o)) }; };
const frets = (x) => [6, 5, 4, 3, 2, 1].map((st) => { const c = x.cand.cells.find((q) => q.string === st); return c ? c.fret : 'x'; }).join('');
const lowPc = (x) => ((x.cand.bass % 12) + 12) % 12;
test('컴핑 파트너 — 모양: 쉘은 ii–V–I이 x535 → 3x34 → x324 · 바레는 6 · 5번줄 근음 폼 (G = 355433 · C = x35553 · G7 = 353433 · Cmaj7 = x35453) · 자동은 7도 코드에 쉘, 3화음에 바레 · 바레 여섯 줄로 못 잡는 코드(m7♭5)는 네 음 폼으로', () => {
  eq(PT('Dm7 G7 Cmaj7', { shape: 'shell' }).r.map(frets), ['x535xx', '3x34xx', 'x324xx']);
  eq(PT('C G', { shape: 'barre' }).r.map(frets), ['x35553', '355433']);
  eq(PT('G7 Cmaj7', { shape: 'barre' }).r.map(frets), ['353433', 'x35453']);
  eq(PT('Dm7 G7 Cmaj7').r.map((x) => x.cand.fam), ['shell', 'shell', 'shell']);
  eq(PT('C G F').r.map((x) => x.cand.fam), ['barre', 'barre', 'barre']);
  eq(PT('Bm7b5 E7', { shape: 'barre' }).r.map((x) => x.cand.fam), ['barre', 'barre']); // 12-25: m7♭5는 네 음 폼으로 (전에는 쉘로)
  eq(PT('Dm7b5 G7', { shape: 'barre', center: 5 }).r.map(frets)[0], 'x5656x', 'm7♭5의 5번줄 근음 폼: 1 ♭5 ♭7 ♭3');
  ok(PT('Bm7b5 E7', { shape: 'barre', center: 7 }).r[0].cand.cells.length === 4, 'm7♭5의 6번줄 근음 폼도 네 음');
  eq(PT('C F G', { shape: 'shell' }).r.map((x) => x.cand.cells.map((c) => c.label).join(' ')), ['1 3 5', '1 3 5', '1 3 5'], '3화음의 쉘은 근음 · 3도 · 5도');
});
test('컴핑 파트너 — 오픈코드: 켜면 사전에 있는 코드는 오픈으로 (C x32010 · G 320003 · Am x02210 · Dm7 xx0211), 없는 코드는 고른 모양으로 · 끄면 개방현을 안 쓴다', () => {
  const on = PT('C G Am F Dm7 Ebmaj7', { open: true }).r;
  eq(on.slice(0, 3).map(frets), ['x32010', '320003', 'x02210']); eq(frets(on[4]), 'xx0211');
  eq(on.map((x) => x.cand.fam === 'open'), [true, true, true, false, true, false]);
  for (const sh of ['auto', 'barre', 'shell']) ok(PT('C G Am F Em D A E Dm7 G7 Cmaj7 A7', { shape: sh }).r.every((x) => x.cand.cells.every((c) => c.fret > 0)), sh + ': 끄면 개방현 없음');
});
test('컴핑 파트너 — 베이스: 켜면 맨 아래가 근음 · 악보에 G/B로 적혀 있으면 그 음 (오픈이면 x20003 · C/E 032010) · 끄면 근음을 뺀 윗폼 (쉘은 3 · 7도만, 바레는 위 네 줄)', () => {
  for (const sh of ['auto', 'barre', 'shell']) { const p = PT('C Am Dm7 G7 Cmaj7 F E7 Am7', { shape: sh }); p.r.forEach((x, i) => eq(lowPc(x), p.cs[i].rootPc, p.cs[i].symbol + ' 맨 아래')); }
  const s = PT('C G/B Am C/G F C/E');
  eq(s.r.map(lowPc), [0, 11, 9, 7, 5, 4]);
  eq(PT('C G/B Am C/E', { open: true }).r.map(frets), ['x32010', 'x20003', 'x02210', '032010']);
  eq(PT('Dm7 G7 Cmaj7', { shape: 'shell', bass: false }).r.map(frets), ['xx35xx', 'xx34xx', 'xx24xx']);
  ok(PT('C G Am F', { shape: 'barre', bass: false }).r.every((x) => x.cand.cells.length === 4 && x.cand.cells.every((c) => c.string <= 4)), '바레의 윗폼은 위 네 줄');
});
test('컴핑 파트너 — 베이스 라인: 3화음에서 베이스가 반음 · 온음으로 이어질 때만 3도 · 5도를 아래에 · 끄면 늘 근음 · 7도 코드는 근음 그대로', () => {
  const off = PT('C G Am F C G F G'), on = PT('C G Am F C G F G', { bassLine: true });
  off.r.forEach((x, i) => eq(lowPc(x), off.cs[i].rootPc));
  const inv = on.r.filter((x, i) => lowPc(x) !== on.cs[i].rootPc);
  ok(inv.length >= 1, '자리바꿈이 하나는 나온다');
  on.r.forEach((x, i) => { if (lowPc(x) === on.cs[i].rootPc) return; ok(on.cs[i].tones.some((t) => t.pc === lowPc(x)), '아래 음은 코드톤'); const pv = on.r[i - 1], nx = on.r[i + 1]; ok([pv, nx].some((y) => y && Math.abs(y.cand.bass - x.cand.bass) >= 1 && Math.abs(y.cand.bass - x.cand.bass) <= 2), on.cs[i].symbol + ': 이웃 베이스와 걸음'); });
  const j = PT('Dm7 G7 Cmaj7 A7', { bassLine: true }); j.r.forEach((x, i) => eq(lowPc(x), j.cs[i].rootPc, '7도 코드는 근음'));
});
test('컴핑 파트너 — 탑 라인: 손 자리는 그대로 · 쉘 ii–V–I 위에 한 음씩 (자동 텐션을 켜면 9 · 13이 섞인다) · 얹는 음은 코드톤이거나 키 안의 텐션 · 바레는 위쪽 줄을 덜 친다 · 베이스 주자가 없으면 근음을 안 뺀다', () => {
  const p = PT('Dm7 G7 Cmaj7', { top: true, tension: true }); // 12-25: 텐션은 [자동 텐션]을 켰을 때만
  eq(p.r.map((x) => x.base.cells.length), [3, 3, 3], '쉘 세 음 위에'); ok(p.r.every((x) => x.cand.cells.length === 4) && p.r.filter((x) => x.cand.ten).length >= 2, '윗줄에 한 음씩, 텐션이 섞인다 (9 · 13 — 코드톤으로 줄이 이어지면 코드톤) ' + p.r.map(frets).join(' ')); // 12-25 전형 라인(임시)부터: 13 자리는 5도가 될 수도
  { const t = p.r.map((x) => x.cand.top); ok(Math.max(...t.slice(1).map((v, i) => Math.abs(v - t[i]))) <= 2, '맨 위 음은 걸음 안에서 ' + t.join(' ')); }
  for (const txt of ['Dm7 G7 Cmaj7', 'Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm6 Gm6', 'Cmaj7 Am7 Dm7 G7']) PT(txt, { top: true, shape: 'shell' }).r.forEach((x) => ok(!x.cand.ten, txt + ': 자동 텐션을 끄면 맨 위 음은 코드톤만'));
  { const q = PT('Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm6 Gm6', { top: true, tension: true, shape: 'shell' }).r.map((x) => x.cand.top), d = q.slice(1).map((t, i) => t - q[i]); ok(d.filter((x) => x === 0).length >= 3 && d.filter((x) => x < 0).length > d.filter((x) => x > 0).length, '전형 라인 (임시): 공통음은 붙잡고 움직일 때는 내려가는 쪽이 많다 ' + q.join(' ')); }
  const semi = { '9': 2, '11': 5, '13': 9, '♭9': 1, '♯9': 3, '♯11': 6, '♭13': 8 };
  for (const txt of ['Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7', 'Dm7b5 G7 Cm7 Cm7 Fm7 Bb7 Ebmaj7 G7(b9)', 'C G Am F', 'C G/B Am C/G F C/E Dm7 G7', 'Cdim7 F6 E7 Am6 D7sus4 G7 Cmaj7 C7']) for (const sh of ['auto', 'barre', 'shell']) for (const bass of [true, false]) for (const bp of [false, true]) for (const jitter of [1, 2]) {
    const o = { shape: sh, bass, jitter }, a = PT(txt, o), b = PT(txt, Object.assign({ top: true, bassPlayer: bp }, o));
    b.r.forEach((x, i) => {
      const c = b.cs[i], tag = txt + ' ' + sh + ' ' + c.symbol;
      eq(x.base.cells, a.r[i].cand.cells, tag + ': 손 자리는 탑 라인과 상관없이 같다');
      ok(x.cand.fam === x.base.fam && x.cand.form === x.base.form, tag + ': 같은 갈래 · 같은 폼');
      const fr = x.cand.cells.map((q) => q.fret).filter((f2) => f2 > 0);
      ok(V.fingers(x.cand.cells) <= 4 && Math.max(...fr) - Math.min(...fr) <= 3, tag + ': 손가락 넷 · 프렛 네 칸 안 ' + frets(x));
      const add = x.cand.cells.filter((q) => q.top);
      ok(add.length <= 1, tag + ': 얹는 음은 하나까지');
      if (add.length) { const s2 = (((add[0].midi - c.rootPc) % 12) + 12) % 12, allowed = c.tones.map((q) => (((q.pc - c.rootPc) % 12) + 12) % 12).concat(V.tensionsFor(c, b.cs[(i + 1) % b.cs.length]).concat(V.writtenTensions(c)).map((n2) => semi[n2])); ok(allowed.includes(s2), tag + ': 얹은 음 ' + add[0].label); ok(add[0].midi === x.cand.top, tag + ': 얹은 음이 맨 위'); }
      if (x.cand.noRoot) ok(bp && bass && add.length && add[0].ten, tag + ': 근음은 베이스 주자가 있고 텐션을 얹을 때만 뺀다');
      if (!x.cand.noRoot && x.cand.fam === 'shell') x.base.cells.forEach((q) => ok(x.cand.cells.some((y) => y.string === q.string && y.fret === q.fret), tag + ': 쉘은 그대로'));
      if (x.cand.fam === 'barre') ok(x.cand.cells.every((q) => x.base.cells.some((y) => y.string === q.string && y.fret === q.fret)) && x.cand.cells.length >= 3, tag + ': 바레는 덜 칠 뿐');
    });
  }
  eq(PT('Dm7 G7(13) Cmaj7', { shape: 'shell', top: true }).r[1].cand.topAdd, '13', '적힌 텐션이 먼저');
  for (const jitter of [1, 2, 3, 4]) ok(PT('Cmaj7 Em7 Am7 Dm7', { shape: 'shell', top: true, jitter }).r[1].cand.topAdd !== '9', 'Em7 위에 F♯은 안 얹는다');
});
test('컴핑 파트너 — 다 잡을 수 있는 모양 · 코드의 음만 · 같은 씨앗이면 같은 줄 · 앞 바퀴에서 이어받는다', () => {
  const songs = ['Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7', 'Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm6 Gm6', 'C G Am F', 'Am F C G/B Dm7 E7 Am Am/G', 'F7 Bb7 F7 Cm7 F7 Bb7 Bdim7 F7 D7 Gm7 C7', 'Ebmaj7 Bbm7 Eb7 Abmaj7 Abm7 Db7 Ebmaj7 Cm7 Fm7 Bb7'];
  for (const txt of songs) for (const sh of ['auto', 'barre', 'shell']) for (const open of [false, true]) for (const bass of [true, false]) for (const bassLine of [false, true]) for (const top of [false, true]) {
    const o = { shape: sh, open, bass, bassLine, top, jitter: 3 }, p = PT(txt, o);
    p.r.forEach((x, i) => {
      const c = p.cs[i], tag = txt + ' ' + JSON.stringify(o) + ' ' + c.symbol;
      ok(x && x.cand.cells.length >= 2, tag + ': 모양이 있다');
      const fr = x.cand.cells.map((q) => q.fret).filter((f2) => f2 > 0);
      ok(V.fingers(x.cand.cells) <= 4 && (!fr.length || Math.max(...fr) - Math.min(...fr) <= 3), tag + ': 잡을 수 있다 ' + frets(x));
      ok(new Set(x.cand.cells.map((q) => q.string)).size === x.cand.cells.length, tag + ': 한 줄에 한 음');
      const wb = c.bass ? ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[c.bass.letter] + (c.bass.acc || 0) + 12) % 12 : -1; // 악보에 적힌 베이스 (Am/G의 솔)
      x.cand.cells.filter((q) => !q.top).forEach((q) => { const pc = ((q.midi % 12) + 12) % 12; ok(c.tones.some((t) => t.pc === pc) || pc === wb, tag + ': 코드의 음 ' + frets(x)); });
    });
    eq(PT(txt, o).r.map(frets), p.r.map(frets), '같은 씨앗이면 같은 줄');
  }
  const a = PT('Dm7 G7 Cmaj7 A7', { shape: 'shell' }), far = { mid: 11, fam: 'shell', bass: 55, top: 70 };
  const b = PT('Dm7 G7 Cmaj7 A7', { shape: 'shell', prev: far, center: 11 });
  ok(b.r[0].cand.mid > a.r[0].cand.mid + 3, '앞 바퀴가 높은 자리에서 끝났으면 그 곁에서 잇는다');
});

test('컴핑 파트너 [작게] — 위쪽 줄의 작은 폼: 3화음은 붙은 세 줄 · 7도 코드는 드롭2 네 줄 · 코드의 음만 · [탑 라인]을 켜면 맨 위 음이 걸음으로', () => {
  for (const txt of ['C G Am F', 'Dm7 G7 Cmaj7 A7', 'Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm6 Gm6', 'Am F C G/B Dm7 E7 Am Am/G']) {
    const jump = { false: [], true: [] };
    for (const top of [false, true]) {
      const o = { shape: 'small', top, jitter: 3, center: 6 }, p = PT(txt, o);
      p.r.forEach((x, i) => {
        const c = p.cs[i], tag = txt + ' 탑 ' + top + ' ' + c.symbol, st = x.cand.cells.map((q) => q.string).sort((a2, b2) => a2 - b2);
        eq(x.cand.fam, 'small', tag + ': 작은 폼');
        eq(st.length, c.tones.length >= 4 ? 4 : 3, tag + ': 3화음 세 음 · 7도 코드 네 음');
        ok(st[st.length - 1] <= 5 && st[st.length - 1] - st[0] === st.length - 1, tag + ': 위쪽의 붙은 줄 ' + frets(x));
        const fr = x.cand.cells.map((q) => q.fret);
        ok(V.fingers(x.cand.cells) <= 4 && Math.max(...fr) - Math.min(...fr) <= 3 && Math.min(...fr) > 0, tag + ': 잡을 수 있다 ' + frets(x));
        eq(new Set(x.cand.cells.map((q) => ((q.midi % 12) + 12) % 12)).size, st.length, tag + ': 음이 안 겹친다');
        x.cand.cells.forEach((q) => ok(c.tones.some((t) => t.pc === ((q.midi % 12) + 12) % 12), tag + ': 코드의 음 ' + frets(x)));
        if (i) jump[top].push(Math.abs(x.cand.top - p.r[i - 1].cand.top));
      });
      eq(PT(txt, o).r.map(frets), p.r.map(frets), '같은 씨앗이면 같은 줄');
    }
    const avg = (a2) => a2.reduce((x, y) => x + y, 0) / a2.length;
    ok(Math.max(...jump.true) <= 4 && avg(jump.true) <= avg(jump.false) + 1e-9, txt + ': 탑 라인을 켜면 맨 위 음이 덜 뛴다 (' + avg(jump.true).toFixed(1) + ' ↔ ' + avg(jump.false).toFixed(1) + ')');
  }
});

test('컴핑 파트너: 판이 얼터드로 연 칸 (alt) — 맨 위에 5도를 얹지 않고 · [자동 텐션]이면 ♭9 · ♯9 · ♭13을 얹는다 · 안 연 칸과 alt를 안 넘긴 길은 그대로', () => {
  const txt = 'Dm7b5 G7 Cm7 Cm7 Fm7 Bb7 Ebmaj7 G7', cs = txt.split(' ').map(ch), KM = { pc: 0, mode: 'minor' }, keys = cs.map(() => KM);
  const alt = cs.map((c, i) => i === 1 || i === 7); // G7 두 칸
  let five0 = 0, five1 = 0, altTen = 0, n = 0;
  for (let j = 1; j <= 24; j++) {
    const o = { top: true, shape: 'shell', bass: true, center: 3 + (j % 6), jitter: j, keys };
    const a0 = V.partner(cs, Object.assign({ tension: true }, o)), a1 = V.partner(cs, Object.assign({ tension: true, alt }, o)), b1 = V.partner(cs, Object.assign({ tension: false, alt }, o)), none = V.partner(cs, Object.assign({ tension: true, alt: cs.map(() => false) }, o));
    eq(JSON.stringify(none.map((p) => p.cand.cells)), JSON.stringify(a0.map((p) => p.cand.cells)), '아무 칸도 안 열면 예전과 같다');
    [1, 7].forEach((i) => {
      n++;
      const top = (p) => p.cand.cells.reduce((m, c) => (c.midi > m.midi ? c : m)), deg = (c) => ((c.midi - cs[i].rootPc) % 12 + 12) % 12;
      if (deg(top(a0[i])) === 7) five0++;
      if (deg(top(a1[i])) === 7 || deg(top(b1[i])) === 7) five1++;
      const t1 = top(a1[i]); if (t1.ten) { altTen++; ok(['♭9', '♯9', '♭13'].includes(t1.label), '열린 칸의 텐션은 얼터드: ' + t1.label); }
      ok(!b1[i].cand.cells.some((c) => c.ten), '자동 텐션을 끄면 열린 칸에도 텐션 없음');
    });
  }
  ok(five1 === 0, `열린 칸에는 맨 위 5도가 없다 (${five1})`); ok(altTen > n * 0.5, `[자동 텐션]이면 열린 칸의 절반 넘게 얼터드 텐션 (${altTen}/${n})`);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
if (fail) process.exit(1);
