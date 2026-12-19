/* four.js 단위 테스트 — node tests/four.test.js (4음 보기: 코드톤 한 벌의 모양) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'draft', 'lines', 'song', 'four'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { four: F, theory: TH, fretboard: FB, Song } = globalThis.TT;

let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } }
function eq(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const ch = (s) => TH.parseChord(s);

console.log('4음 보기 (four.js)');
test('모양마다 코드톤 한 벌 · 낮은 음부터 이어서 한 옥타브 안 · 손 자리 4프렛 · 줄은 같거나 더 가는 쪽 · 겹치지 않음', () => {
  for (const c of ['Cmaj7', 'Dm7', 'G7', 'Bm7b5', 'C', 'Am']) {
    const chord = ch(c);
    const shapes = F.shapesOf(chord);
    ok(shapes.length > 10, `${c} ${shapes.length}`);
    const keys = new Set();
    shapes.forEach((s) => {
      eq(s.cells.map((x) => x.pc).sort((a, b) => a - b), chord.tones.map((t) => t.pc).sort((a, b) => a - b), c + ' 한 벌');
      s.cells.forEach((x, i) => { eq(FB.midiAt(x.string, x.fret), x.midi); if (i) { ok(x.midi > s.cells[i - 1].midi && x.string <= s.cells[i - 1].string, c + ' 차례'); } });
      ok(s.cells[s.cells.length - 1].midi - s.cells[0].midi < 12, c + ' 한 옥타브');
      ok(s.hi - s.lo <= F.SPAN, c + ' 폭');
      const k = s.cells.map((x) => x.string + '.' + x.fret).join('|'); ok(!keys.has(k)); keys.add(k);
    });
    ok(shapes.every((s, i) => i === 0 || (s.lo + s.hi) >= (shapes[i - 1].lo + shapes[i - 1].hi)), c + ' 왼쪽부터');
  }
});
test('가까운 모양: 앞 모양에서 손이 덜 움직이는 것 (Dm7 → Cmaj7은 같은 자리 둘레) · 저장한 자리 찾기', () => {
  const dm = F.shapesOf(ch('Dm7')), cm = F.shapesOf(ch('Cmaj7'));
  const a = dm[F.nearest(dm, { fret: 5 })];
  const b = cm[F.nearest(cm, a)];
  const mid = (s) => (s.lo + s.hi) / 2;
  ok(Math.abs(mid(a) - mid(b)) <= 2, `${mid(a)} → ${mid(b)}`);
  eq(F.indexOf(cm, F.toSaved(b)), cm.indexOf(b));
  eq(F.indexOf(cm, [[1, 1]]), -1);
});
test('곡: 칸마다 모양 저장 · 읽기 · 되돌리기 · 근음을 바꾸면 비운다 · 이상한 자리는 버린다', () => {
  const g = Song.fromProgression({ text: '| Dm7 | Cmaj7 |', key: { pc: 0, mode: 'major' } });
  const sh = F.toSaved(F.shapesOf(ch('Cmaj7'))[3]);
  ok(g.setSlotShape(1, sh) && !g.setSlotShape(1, sh));
  eq(g.toJSON().bars[1][0].sh, sh);
  eq(Song.fromJSON(JSON.parse(JSON.stringify(g.toJSON()))).view(1).shape, sh);
  g.undo();
  eq(g.view(1).shape, null);
  g.setSlotShape(0, F.toSaved(F.shapesOf(ch('Dm7'))[0]));
  g.select(0, 0); g.setRoot({ letter: 'E', acc: 0 });
  eq(g.view(0).shape, null, '근음을 바꾸면 비운다');
  const bad = g.toJSON(); bad.bars[1][0].sh = [[9, 1]];
  eq(Song.fromJSON(bad).view(1).shape, null);
});

test('검수 목록: 코드 종류마다 이름표 하나씩 (시작 줄 · 시작 도수 · 줄 옮김), 키를 옮겨도 같은 이름표 · 보여 줄 자리는 개방현 없이', () => {
  for (const fam of F.FAMS) {
    const list = F.reviewList(fam.id);
    ok(list.length >= 50 && new Set(list.map((x) => x.key)).size === list.length, fam.id + ' ' + list.length); // 5칸까지면 코드 종류마다 55 ~ 59
    ok(list.every((x) => x.width <= F.SPAN && x.string >= 2), fam.id + ' 벌림 · 시작 줄');
    list.forEach((x) => { const v = F.placeForView(x); ok(v.every((c) => c.fret >= 1 && c.fret <= 15), x.key); });
  }
  const keysC = new Set(F.shapesOf(ch('Cmaj7')).map(F.keyOf)), keysE = new Set(F.shapesOf(ch('E♭maj7')).map(F.keyOf));
  const both = [...keysC].filter((k) => keysE.has(k)).length;
  ok(both / keysC.size > 0.8, `키를 옮겨도 같은 이름표 ${both}/${keysC.size}`);
  ok(!F.reviewList('maj7').some((i) => i.start === '7' && i.steps === '오오왼' && i.string === 2), '6칸을 쓰는 모양(maj7 7부터 오오왼)은 빠진다 (12-18: 5칸까지)');
  eq([F.famOf(ch('Dm7')), F.famOf(ch('G7')), F.famOf(ch('C6'))], ['m7', '7', null]);
});

test('옥타브 잇기: 8음이 다 8칸 안 · 줄을 건너뛰지 않음 · 아래 · 위 모양의 시작 도수가 같고 위 첫 음 = 아래 첫 음 + 옥타브 · 모양마다 5칸 · 1 ~ 15프렛 안에 놓인다 · 이름표가 겹치지 않음', () => {
  for (const fam of F.FAMS) {
    const list = F.octaveList(fam.id);
    ok(list.length > 100 && new Set(list.map((x) => x.key)).size === list.length, fam.id + ' ' + list.length);
    ok(list.some((x) => Math.abs(x.cells[4].fret - x.cells[0].fret) === 7), fam.id + ' 한 줄 위로 길게 뻗는 옥타브도 있다');
    list.forEach((x) => {
      const v = F.placePair(x);
      const mid = v.map((c) => FB.midiAt(c.string, c.fret));
      eq(mid[4] - mid[0], 12, x.key + ' 옥타브');
      ok(Math.max(...v.map((c) => c.fret)) - Math.min(...v.map((c) => c.fret)) <= F.LINE_SPAN, x.key + ' 8음이 8칸 안');
      ok(v.every((c, i) => i === 0 || Math.abs(c.string - v[i - 1].string) <= 1), x.key + ' 줄을 건너뛰지 않는다');
      ok(mid.every((m, i) => i === 0 || m > mid[i - 1]), x.key + ' 차례');
      ok(v.every((c) => c.fret >= 1 && c.fret <= 15), x.key + ' 지판 안');
      [0, 1].forEach((p) => { const f = v.filter((c) => c.part === p).map((c) => c.fret); ok(Math.max(...f) - Math.min(...f) <= F.SPAN, x.key + ' 5칸'); });
    });
  }
});

test('곡: 여러 칸 모양을 한 번에 (돌리기) · 되돌리기 한 번 · 같으면 안 바뀜', () => {
  const g = Song.fromProgression({ text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' } });
  const a = F.toSaved(F.shapesOf(ch('Dm7'))[2]), b = F.toSaved(F.shapesOf(ch('G7'))[5]);
  ok(g.setSlotShapes([{ i: 0, cells: a }, { i: 1, cells: b }]));
  eq([g.view(0).shape, g.view(1).shape], [a, b]);
  ok(!g.setSlotShapes([{ i: 0, cells: a }]), '같으면 안 바뀜');
  g.undo();
  eq([g.view(0).shape, g.view(1).shape], [null, null], '되돌리기 한 번');
});

test('그 자리에 남는 음이 가장 많은 모양: Cmaj7 → C7은 세 음 그대로 · B → 반음 아래 B♭만', () => {
  const C7 = ch('C7');
  F.shapesOf(ch('Cmaj7')).filter((a) => a.hi - a.lo <= 3).forEach((a) => {
    const opts = F.connect(a, C7);
    if (!opts.length) return;
    const b = opts[F.closest(opts, a, (o) => o.shape)].shape;
    eq(F.sharedCells(a, b), 3, a.cells.map((c) => c.string + '/' + c.fret).join(' '));
    const moved = b.cells.find((c) => !a.cells.some((d) => d.string === c.string && d.fret === c.fret));
    const seven = a.cells.find((d) => d.pc === 11); // B
    eq(moved.midi, seven.midi - 1, '바뀐 음은 B에서 반음 아래 B♭ (개방현 B면 다른 줄로)');
  });
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
