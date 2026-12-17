/* scales.js 단위 테스트 — node tests/scales.test.js (코드마다 스케일 고르기) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'scales', 'draft', 'lines', 'song'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { scales: SC, theory: TH } = globalThis.TT;

let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } }
function eq(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const ch = (s) => TH.parseChord(s);
const open = (c) => SC.SCALES.filter((s) => SC.fit(ch(c), s.id) === 'open').map((s) => s.id);

console.log('코드마다 스케일 (scales.js)');
test('스케일: id가 겹치지 않고, 1도로 시작하고, 도수가 오름차순', () => {
  eq(new Set(SC.SCALES.map((s) => s.id)).size, SC.SCALES.length);
  SC.SCALES.forEach((s) => { const st = s.degs.map(SC.semisOf); ok(s.degs[0] === '1' && st.every((x, i) => i === 0 || x > st[i - 1]), s.id); });
});
test('Dm7에 열리는 것: 도리안 · 프리지안 · 에올리안 · 블루스 · 마이너 펜타, D 이오니안 · 하모닉 마이너는 닫힘', () => {
  eq(open('Dm7'), ['dorian', 'phrygian', 'aeolian', 'blues', 'min-penta']);
});
test('G7에 열리는 것: 믹솔리디안 · 프리지안 도미넌트 · 리디안 도미넌트 · 얼터드(5도 없어도) · 디미니시 반-온 · 홀톤 · 비밥 도미넌트, 블루스는 흐림', () => {
  eq(open('G7'), ['mixolydian', 'phryg-dom', 'lyd-dom', 'altered', 'dim-hw', 'whole', 'bebop-dom']);
  eq([SC.fit(ch('G7'), 'blues'), SC.fit(ch('G7'), 'min-penta'), SC.fit(ch('G7'), 'ionian')], ['loose', 'loose', 'closed'], '블루스 · 마이너 펜타는 흐림 (3도가 없지만 칠 수는 있다)');
});
test('Cmaj7 · Bm7♭5 · Cdim7', () => {
  eq(open('Cmaj7'), ['ionian', 'lydian', 'bebop-maj']);
  eq(open('Bm7b5'), ['locrian', 'locrian-n2']);
  eq(open('Cdim7'), ['dim-wh']);
});
test('음 목록: 코드 기준 이름 · 코드톤은 chord (G7 얼터드: R ♭9 ♯9 3 ♭5 ♭13 ♭7), Dm7 도리안의 13은 텐션 · Cmaj7 이오니안의 11은 어보이드', () => {
  eq(SC.tonesFor(ch('G7'), 'altered').map((t) => t.degree), ['R', '♭9', '♯9', '3', '♭5', '♭13', '♭7']);
  eq(SC.tonesFor(ch('G7'), 'altered').map((t) => t.name), ['G', 'A♭', 'A♯', 'B', 'D♭', 'D♯', 'F']);
  const d = SC.tonesFor(ch('Dm7'), 'dorian');
  eq(d.map((t) => `${t.degree}:${t.kind}`), ['R:chord', '9:tension', '♭3:chord', '11:tension', '5:chord', '13:tension', '♭7:chord']);
  eq(SC.tonesFor(ch('Cmaj7'), 'ionian').find((t) => t.degree === '11').kind, 'scale');
  ok(d.filter((t) => t.guide).map((t) => t.degree).join() === '♭3,♭7', '가이드톤 표시는 코드에서');
});

test('곡: 칸마다 스케일을 저장하고 읽는다 · 되돌리기 · 근음을 바꾸면 비운다 · 모르는 스케일 · 예전 한 줄 타겟 도수(g = ♭3 글)는 버린다', () => {
  const { Song } = globalThis.TT;
  const g = Song.fromProgression({ text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' } });
  ok(g.setSlotScale(0, 'dorian') && g.setSlotScale(1, 'altered'));
  ok(!g.setSlotScale(1, 'altered'), '같으면 안 바뀜');
  eq([g.view(0).scale, g.view(1).scale], ['dorian', 'altered']);
  const back = Song.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));
  eq(back.toJSON(), g.toJSON());
  g.undo();
  eq(g.view(1).scale, null, '되돌리기');
  g.select(0, 0); g.setRoot({ letter: 'E', acc: 0 });
  eq(g.view(0).scale, null, '근음을 바꾸면 비운다');
  const bad = g.toJSON(); bad.bars[0][0].sc = 'nope'; bad.bars[1][0].g = '♭3';
  const r = Song.fromJSON(bad);
  eq([r.view(0).scale, 'g' in r.toJSON().bars[1][0]], [null, false]);
});
test('반주에 얹는 텐션: G7 프리지안 도미넌트 ♭9 · ♭13, 얼터드 ♯9 · ♭13, 리디안 도미넌트 9 · ♯11, Dm7 프리지안은 11만 (♭9는 어보이드)', () => {
  const c = (chord, id) => SC.colorTensions(ch(chord), id).join(',');
  eq([c('G7', 'phryg-dom'), c('G7', 'altered'), c('G7', 'lyd-dom'), c('Dm7', 'phrygian'), c('Cmaj7', 'lydian')], ['♭9,♭13', '♯9,♭13', '9,♯11', '11', '9,♯11']);
  eq(TH.parseChord('G7(b9,b13)').symbol, 'G7(♭9,♭13)');
});

test('스케일을 고르면 코드에도 텐션을 적는다 (G7 → G7(♭9,♭13) → 얼터드 G7(♯9,♭13)), 기본이면 뺀다, 되돌리기 한 번', () => {
  const { Song } = globalThis.TT;
  const g = Song.fromProgression({ text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' } });
  const pick = (i, id) => g.setSlotScale(i, id, id ? SC.colorTensions(g.view(i).chord, id) : []);
  ok(pick(1, 'phryg-dom'));
  eq(g.toText(), '| Dm7 | G7(b9,b13) |');
  pick(1, 'altered');
  eq(g.toText(), '| Dm7 | G7(#9,b13) |');
  g.undo();
  eq([g.toText(), g.view(1).scale], ['| Dm7 | G7(b9,b13) |', 'phryg-dom']);
  pick(1, null);
  eq([g.toText(), g.view(1).scale], ['| Dm7 | G7 |', null]);
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
