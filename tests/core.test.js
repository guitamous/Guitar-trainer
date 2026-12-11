/* 핵심 테스트 — 실행: node tests/core.test.js
 *  - 이론(코드 읽기·조옮김·키 기준 스케일), 지판, 진행 편집 초안, 드럼머신: v1에서 옮긴 테스트
 *  - 진행 라이브러리(presets.js), 타겟 라인(lines.js), 프리 모드 도우미: v2 테스트 */
'use strict';
const path = require('path');
for (const f of ['theory', 'fretboard', 'draft', 'drums', 'presets', 'lines', 'song', 'harmony', 'band', 'shapes', 'trash']) require(path.join(__dirname, '..', 'js', f + '.js'));
const { theory: TH, fretboard: FB, Draft } = globalThis.TT;
let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${msg ? msg + ': ' : ''}기대 ${b}, 실제 ${a}`);
}
function ok(cond, msg) { if (!cond) throw new Error(msg || '조건 불만족'); }
const names = (chord) => chord.tones.map((t) => t.name);
console.log('지판');
test('F음 위치: 1-1, 2-6, 3-10은 F4, 4-3은 F3', () => {
  eq([FB.midiAt(1, 1), FB.midiAt(2, 6), FB.midiAt(3, 10), FB.midiAt(4, 3)], [65, 65, 65, 53]);
  eq(FB.placesOf(65).map((p) => `${p.string}-${p.fret}`), ['1-1', '2-6', '3-10', '4-15']);
});
test('5프렛 범위로 넓히면 3·2번줄 사이에 겹침 생김 (5~9프렛: 3-9와 2-5가 E4)', () => {
  eq([FB.midiAt(3, 9), FB.midiAt(2, 5)], [64, 64]);
});

console.log('코드톤 표기');
test('ii–V–I 코드톤', () => {
  eq(names(TH.parseChord('Dm7')), ['D', 'F', 'A', 'C']);
  eq(names(TH.parseChord('G7')), ['G', 'B', 'D', 'F']);
  eq(names(TH.parseChord('Cmaj7')), ['C', 'E', 'G', 'B']);
});
test('도수 규칙 표기', () => {
  eq(names(TH.parseChord('Bdim7')), ['B', 'D', 'F', 'A♭']);
  eq(names(TH.parseChord('F#7')), ['F♯', 'A♯', 'C♯', 'E']);
  eq(names(TH.parseChord('G#7')), ['G♯', 'B♯', 'D♯', 'F♯']);
  eq(names(TH.parseChord('Gbmaj7')), ['G♭', 'B♭', 'D♭', 'F']);
  eq(names(TH.parseChord('Bbm7b5')), ['B♭', 'D♭', 'F♭', 'A♭']);
});
test('더블 샵은 단순 표기 (D♯7의 F𝄪 → G)', () => {
  eq(names(TH.parseChord('D#7')), ['D♯', 'G', 'A♯', 'C♯']);
});
test('도수 라벨과 가이드톤', () => {
  const g7 = TH.parseChord('G7');
  eq(g7.tones.map((t) => t.degree), ['R', '3', '5', '♭7']);
  eq(g7.tones.map((t) => t.guide), [false, true, false, true]);
});

console.log('코드 기호 읽기');
test('여러 표기', () => {
  const cases = {
    Dm7: 'm7', 'D-7': 'm7', Dmi7: 'm7', Dm9: 'm7', G7: '7', G9: '7', G13: '7', G7b9: '7', 'G7#11': '7',
    G7alt: '7alt', 'G7#5': '7#5', 'G+7': '7#5', G7b5: '7b5', G7sus4: '7sus4', G9sus: '7sus4',
    Cmaj7: 'maj7', CM7: 'maj7', 'CΔ': 'maj7', 'CΔ7': 'maj7', Cmaj9: 'maj7', 'Cmaj7#11': 'maj7',
    'C6': '6', 'C6/9': '6', Cm6: 'm6', 'Bø': 'm7b5', Bm7b5: 'm7b5', 'B-7b5': 'm7b5',
    'B°7': 'dim7', Bdim7: 'dim7', Bo7: 'dim7', 'Am(maj7)': 'mMaj7', AmM7: 'mMaj7', 'A-Δ7': 'mMaj7',
    C: 'maj', Cm: 'm', 'C-': 'm', Caug: 'aug', 'C+': 'aug', Csus: 'sus4', Csus2: 'sus2', 'C/E': 'maj',
    'Dm7/G': 'm7', 'B♭7': '7', 'E♭maj7': 'maj7',
    // 3화음 dim과 dim7은 다르다. 5도·3도를 바꾸는 변화음은 코드 종류에 반영
    Bdim: 'dim', 'B°': 'dim', Bo: 'dim', Bmb5: 'dim', 'Cmaj7#5': 'maj7#5', 'C+maj7': 'maj7#5', 'C9+': '7#5',
    'C7(b9,b13)': '7', 'C7(#9,#5)': '7#5', 'C7b5#5': '7alt', C11: '7sus4', 'C9#11': '7', Csus7: '7sus4',
    C2: 'sus2', Cmadd9: 'm', 'Cm69': 'm6', 'Cmajor7': 'maj7', 'C6/9/E': '6',
  };
  for (const [sym, q] of Object.entries(cases)) {
    const c = TH.parseChord(sym);
    ok(c, `${sym} 못 읽음`);
    eq(c.quality, q, sym);
  }
  ok(TH.parseChord('Bb7').root.acc === -1, 'Bb7 루트');
  ok(TH.parseChord('Xm7') === null && TH.parseChord('Dm8') === null, '잘못된 코드는 null');
});
test('지원하지 않는 코드는 틀리게 읽지 않고 이유를 알려 줌', () => {
  for (const sym of ['Cm7#5', 'C7sus2', 'Cmaj7b5', 'C5', 'Cdim(maj7)']) {
    const r = TH.readChord(sym);
    ok(!r.chord && /지원하지 않는/.test(r.error), `${sym}: ${r.error || r.chord.quality}`);
  }
  ok(/읽지 못했어요/.test(TH.readChord('C/X').error), 'C/X');
});
test('적은 표기(텐션·베이스음·쓰는 법)는 그대로 남고 조옮김도 함께', () => {
  eq(['C7(b9,b13)', 'C-7', 'Bø', 'C/E', 'C6/9'].map((s) => TH.parseChord(s).symbol), ['C7(♭9,♭13)', 'C-7', 'Bø', 'C/E', 'C6/9']);
  eq(TH.transposeText('| C7(b9,b13) C/E | Dm7/G | Bø E7(#9) |', { pc: 0, mode: 'major' }, { pc: 3, mode: 'major' }),
    '| Eb7(b9,b13) Eb/G | Fm7/Bb | Dø G7(#9) |');
});
test('괄호 안 쉼표는 코드의 일부 (C7(b9,b13)이 두 코드로 쪼개지지 않음)', () => {
  const r = TH.parseProgression('| C7(b9,b13) | Fmaj7 |');
  eq(r.errors, []);
  eq(r.slots.map((s) => [s.chord.quality, s.beats, s.bar]), [['7', 4, 0], ['maj7', 4, 1]]);
});
test("'/'는 앞 코드를 한 박 더, 마디줄 없이 쓰면 코드 하나가 한 마디", () => {
  const r = TH.parseProgression('| Dm7 / / G7 | Cmaj7 G7 / / |');
  eq(r.slots.map((s) => [s.chord.symbol, s.beats]), [['Dm7', 3], ['G7', 1], ['Cmaj7', 1], ['G7', 3]]);
  eq(TH.progressionText(r.slots), '| Dm7 / / G7 | Cmaj7 G7 / / |');
  eq(TH.parseProgression('Dm7 G7 Cmaj7 Cmaj7').slots.map((s) => [s.chord.symbol, s.beats, s.bar]),
    [['Dm7', 4, 0], ['G7', 4, 1], ['Cmaj7', 4, 2], ['Cmaj7', 4, 3]]);
  eq(TH.parseProgression('| Dm7 / G7 |').errors.length, 1, '4박을 안 채움');
  eq(TH.parseProgression('| / Dm7 / / |').errors.length, 1, '첫 박이 /');
  eq(TH.parseProgression('|: Dm7 | G7 :|| Cmaj7 |').slots.length, 3, '도돌이표 마디줄');
});
test('틀린 마디를 %로 반복해도 오류는 한 번', () => {
  eq(TH.parseProgression('| Q7 | % | % | Dm7 |').errors.length, 1);
});
test('조옮김: 글자 간격까지 옮겨서 맞게 적음 (C→E♭, F 블루스→G♭)', () => {
  const C = { pc: 0, mode: 'major' };
  eq(TH.transposeText('| Dm7 G7 | Cmaj7 | A#dim7 | Bbmaj7 | F#m7b5 |', C, { pc: 3, mode: 'major' }),
    '| Fm7 Bb7 | Ebmaj7 | C#dim7 | Dbmaj7 | Am7b5 |');
  eq(TH.transposeText(TH.progressionText(TH.buildPreset('jazz-blues', 5).slots), { pc: 5, mode: 'major' }, { pc: 6, mode: 'major' }),
    TH.progressionText(TH.buildPreset('jazz-blues', 6).slots));
});
test('도수 표기와 키에 맞는 코드 종류', () => {
  const F = { pc: 5, mode: 'major' };
  eq(TH.buildPreset('jazz-blues', 5).slots.slice(0, 8).map((s) => TH.romanOf(s.chord, F)), ['I7', 'IV7', 'I7', 'v7', 'I7', 'IV7', '♯iv°7', 'I7']);
  eq(TH.buildPreset('ii-v-i-minor', 0).slots.map((s) => TH.romanOf(s.chord, { pc: 0, mode: 'minor' })), ['iiø7', 'V7', 'i7', 'i7']);
  const C = { pc: 0, mode: 'major' };
  eq([0, 2, 4, 5, 7, 9, 11, 1, 10].map((pc) => TH.diatonicQuality(pc, C)), ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5', '7', '7']);
  eq(TH.keyScale({ pc: 3, mode: 'major' }).map((s) => TH.spellText(s)), ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D']);
  eq(TH.keyScale({ pc: 0, mode: 'minor' }).map((s) => TH.spellText(s)), ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭']);
});
test('직접 입력 진행', () => {
  const r = TH.parseProgression('| Dm7 G7 | Cmaj7 | % |');
  eq(r.errors, []);
  eq(r.slots.map((s) => [s.chord.symbol, s.beats, s.bar]), [['Dm7', 2, 0], ['G7', 2, 0], ['Cmaj7', 4, 1], ['Cmaj7', 4, 2]]);
  ok(TH.parseProgression('| Dm7 | Q7 |').errors.length === 1, '오류 1개');
  ok(TH.parseProgression('| C D E F G |').errors.length === 1, '5개 초과');
});

console.log('프리셋');
test('C ii–V–I, C 마이너 ii–V–i', () => {
  eq(TH.buildPreset('ii-v-i', 0).slots.map((s) => s.chord.symbol), ['Dm7', 'G7', 'Cmaj7', 'Cmaj7']);
  eq(TH.buildPreset('ii-v-i-minor', 0).slots.map((s) => s.chord.symbol), ['Dm7♭5', 'G7', 'Cm7', 'Cm7']);
});
test('F 재즈 블루스', () => {
  eq(TH.buildPreset('jazz-blues', 5).slots.map((s) => s.chord.symbol),
    ['F7', 'B♭7', 'F7', 'Cm7', 'F7', 'B♭7', 'Bdim7', 'F7', 'D7', 'Gm7', 'C7', 'F7', 'D7', 'Gm7', 'C7']);
});
test('G♭ 블루스의 IV는 C♭7 대신 B7', () => {
  eq(TH.buildPreset('jazz-blues', 6).slots[1].chord.symbol, 'B7');
});
test('프리셋 → 텍스트 → 다시 읽기', () => {
  for (const p of TH.PRESETS) {
    for (let key = 0; key < 12; key++) {
      const a = TH.buildPreset(p.id, key);
      const b = TH.parseProgression(TH.progressionText(a.slots));
      eq(b.errors, [], `${p.id} ${key}`);
      eq(b.slots.map((s) => s.chord.symbol), a.slots.map((s) => s.chord.symbol), `${p.id} ${key}`);
    }
  }
});

const iiVI = TH.buildPreset('ii-v-i', 0).slots;
const rule = (tones, motions, extra = {}) => ({ params: Object.assign({ mode: 'rule', ruleTones: tones, ruleMotions: motions }, extra) });
console.log('코드 스케일');
const scaleOf = (a, b) => TH.chordScale(TH.parseChord(a), b ? TH.parseChord(b) : null);
const scaleNames = (s) => s.tones.map((t) => t.name);
test('기본 스케일: m7 도리안, 7 믹솔리디안, maj7 아이오니안, dim7 온음-반음', () => {
  eq([scaleOf('Dm7', 'G7').name, scaleNames(scaleOf('Dm7', 'G7'))], ['도리안', ['D', 'E', 'F', 'G', 'A', 'B', 'C']]);
  eq([scaleOf('G7', 'Cmaj7').name, scaleNames(scaleOf('G7', 'Cmaj7'))], ['믹솔리디안', ['G', 'A', 'B', 'C', 'D', 'E', 'F']]);
  eq(scaleNames(scaleOf('Cmaj7')), ['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  eq(scaleNames(scaleOf('Bdim7')), ['B', 'C♯', 'D', 'E', 'F', 'G', 'A♭', 'A♯']);
});
test('마이너로 풀리는 도미넌트는 ♭9·♭13 (G7→Cm7, F 블루스 D7→Gm7)', () => {
  eq([scaleOf('G7', 'Cm7').name, scaleNames(scaleOf('G7', 'Cm7'))], ['프리지안 도미넌트', ['G', 'A♭', 'B', 'C', 'D', 'E♭', 'F']]);
  eq(scaleNames(scaleOf('D7', 'Gm7')), ['D', 'E♭', 'F♯', 'G', 'A', 'B♭', 'C']);
  eq(scaleOf('G7', 'Cmaj7').name, '믹솔리디안', '메이저로 가면 그대로');
});
test('텐션과 어보이드: Cmaj7의 F(11)·G7의 C(11)는 경과음으로만', () => {
  const kinds = (s) => Object.fromEntries(s.tones.map((t) => [t.name, t.kind]));
  eq(kinds(scaleOf('Cmaj7')), { C: 'chord', D: 'tension', E: 'chord', F: 'scale', G: 'chord', A: 'tension', B: 'chord' });
  eq(kinds(scaleOf('G7', 'Cmaj7')).C, 'scale');
  eq(kinds(scaleOf('Dm7', 'G7')).G, 'tension', 'm7의 11은 텐션');
});
test('모든 코드 종류: 스케일 음이 겹치지 않고 코드톤을 다 품음', () => {
  for (const q of Object.keys(TH.QUALITIES)) {
    const chord = TH.makeChord({ letter: 'E', acc: -1 }, q);
    const s = TH.chordScale(chord);
    eq(new Set(s.tones.map((t) => t.pc)).size, s.tones.length, q);
    ok(chord.tones.every((t) => s.tones.some((x) => x.pc === t.pc && x.kind === 'chord')), q + ' 코드톤 빠짐');
  }
});

console.log('키 기준 코드 스케일');
const KC = { pc: 0, mode: 'major' };
const kscale = (sym, key = KC) => TH.keyChordScale(TH.parseChord(sym), key);
const kinds = (s) => Object.fromEntries(s.tones.map((t) => [t.name, t.kind]));
test('C 키: 다이어토닉 코드는 모드가 저절로 (Dm7 도리안, Fmaj7 리디안, Am7 에올리안)', () => {
  eq([kscale('Dm7').name, kscale('Fmaj7').name, kscale('Am7').name, kscale('G7').name], ['도리안', '리디안', '에올리안', '믹솔리디안']);
  eq(kscale('Dm7').tones.map((t) => t.name), ['D', 'E', 'F', 'G', 'A', 'B', 'C']);
  eq([kinds(kscale('Cmaj7')).F, kinds(kscale('Em7')).F, kinds(kscale('Em7')).C, kinds(kscale('Am7')).F], ['scale', 'scale', 'scale', 'scale'], '어보이드');
});
test('코드톤과 글자가 같은 키 음만 바꿈 (A7: C→C♯, E7: G→G♯) — 무엇을 바꿨는지 알려 줌', () => {
  eq([kscale('A7').name, kscale('A7').changes], ['믹솔리디안 ♭6', [{ from: 'C', to: 'C♯' }]]);
  eq([kscale('E7').name, kscale('E7').changes], ['프리지안 도미넌트', [{ from: 'G', to: 'G♯' }]]);
  eq(kscale('G7', { pc: 0, mode: 'minor' }).name, '프리지안 도미넌트', 'C 마이너의 V7 = 하모닉 마이너');
  eq(kscale('Bb7', { pc: 5, mode: 'major' }).name, '리디안 도미넌트', '블루스가 아닌 곳의 IV7');
  eq(kscale('Bb7', { pc: 5, mode: 'major', blues: true }).name, '믹솔리디안', 'F 블루스(I7·IV7이 다 있는 진행)의 IV7: 키의 7도를 내림 (2026-12-01)');
  ok(kscale('Bb7', { pc: 5, mode: 'major', blues: true }).tones.some((t) => t.name === 'E♭'), 'B♭7에 E♭');
  eq(kscale('C7', { pc: 5, mode: 'major', blues: true }).name, '믹솔리디안', '블루스의 V7은 그대로');
});
test('적어 둔 텐션도 스케일에 (G7(b9) → A♭, Cmaj7#11 → F♯, E9 → F♯)', () => {
  ok(kscale('G7(b9)').tones.some((t) => t.name === 'A♭' && t.kind === 'tension'), 'A♭');
  eq(kscale('Cmaj7#11').name, '리디안');
  ok(kscale('E9').tones.some((t) => t.name === 'F♯'), 'F♯');
});
test('빌려온 코드는 반대 조에서 (C 키 Fm7 → F 도리안, D♭7 → 리디안 도미넌트)', () => {
  eq([kscale('Fm7').name, kscale('Fm7').borrowed], ['도리안', true]);
  eq(kscale('Db7').name, '리디안 도미넌트');
  eq(kscale('C#dim7').tones.map((t) => t.name), ['C♯', 'D', 'E', 'F', 'G', 'A', 'B♭'], 'vii°7/ii');
});
test('모든 프리셋·키: 키 기준 스케일은 음이 겹치지 않고 코드톤을 다 품음', () => {
  for (const p of TH.PRESETS) {
    for (let k = 0; k < 12; k++) {
      const key = { pc: k, mode: p.mode };
      TH.buildPreset(p.id, k).slots.forEach((s) => {
        const sc = TH.keyChordScale(s.chord, key);
        eq(new Set(sc.tones.map((t) => t.pc)).size, sc.tones.length, `${p.id} ${k} ${s.chord.symbol}`);
        ok(s.chord.tones.every((t) => sc.tones.some((x) => x.pc === t.pc && x.kind === 'chord')), `${p.id} ${k} ${s.chord.symbol} 코드톤`);
        ok(sc.tones.length >= 6 && sc.tones.length <= 8, `${s.chord.symbol} ${sc.tones.length}개`);
      });
    }
  }
});

console.log('코드 찾기: 이 음을 가이드톤으로 쓰는 코드');
test('C음을 가이드톤으로: Am7(♭3)·Dm7(♭7)이 키 안, A♭maj7(3)은 빌려온 코드, D7(♭7)은 V7/V', () => {
  const list = TH.chordsWithGuideTone(0, KC, TH.parseChord('Cmaj7'));
  const find = (sym) => list.find((c) => c.chord.symbol === sym);
  eq([find('Am7').role, find('Am7').category], ['♭3도', 'diatonic']);
  eq([find('Dm7').role, find('Dm7').category], ['♭7도', 'diatonic']);
  eq([find('A♭maj7').role, find('A♭maj7').category], ['3도', 'borrowed']);
  eq([find('D7').category, find('D7').relation], ['secondary', 'V7/V']);
  eq([find('A♭7').category, find('A♭7').relation], ['subV', 'subV7/V']);
  ok(list.every((c) => c.chord.tones.some((t) => t.pc === 0 && t.guide)), 'C가 가이드톤이 아님');
  for (let i = 1; i < list.length; i++) ok(TH.CATEGORY[list[i - 1].category].order <= TH.CATEGORY[list[i].category].order, '분류 순서');
});

test('키 음 사이의 근음 이름은 코드톤이 덜 어색한 쪽 (C♯°7·C♯m7·A♯°7, D♭7·A♭maj7은 그대로), 도수는 적힌 글자대로', () => {
  eq(['C#dim7', 'Dbdim7', 'F#m7b5', 'G#dim7', 'Db7', 'Gb7'].map((x) => TH.romanOf(TH.parseChord(x), KC)), ['♯i°7', '♭ii°7', '♯ivø7', '♯v°7', '♭II7', '♭V7']);
  eq([1, 3, 8, 10].map((pc) => TH.spellText(TH.rootSpellFor(pc, 'dim7', KC))), ['C♯', 'D♯', 'G♯', 'A♯']);
  eq([1, 3, 8, 10].map((pc) => TH.spellText(TH.rootSpellFor(pc, '7', KC))), ['D♭', 'E♭', 'A♭', 'B♭']);
  eq([[1, 'm7'], [8, 'm7'], [3, 'm7'], [6, 'maj7'], [8, 'maj7']].map(([pc, q]) => TH.spellText(TH.rootSpellFor(pc, q, KC))), ['C♯', 'G♯', 'E♭', 'G♭', 'A♭']);
  eq(['C#m7', 'Gbmaj7', 'F#m7'].map((x) => TH.romanOf(TH.parseChord(x), KC)), ['♯i7', '♭Vmaj7', '♯iv7']);
  eq(TH.romanOf(TH.parseChord('E7'), { pc: 6, mode: 'major' }), '♭VII7', 'G♭ 키의 E7은 F♭7을 줄여 쓴 것: ♭VII7');
});
test('분류: vii°7/x는 세컨더리, C 키의 B♭7은 빌려온 ♭VII7(백도어), 마이너 키의 F7은 V7/♭VII', () => {
  const cat = (sym, key = KC) => { const c = TH.chordCategory(TH.parseChord(sym), key); return c.label ? `${c.id} ${c.label}` : c.id; };
  eq(['C#dim7', 'F#dim7', 'Bdim7', 'Bb7', 'Db7', 'Eb7'].map((x) => cat(x)), ['secondary vii°7/ii', 'secondary vii°7/V', 'secondary vii°7', 'borrowed', 'subV subV7/I', 'subV subV7/ii']);
  const CM = { pc: 0, mode: 'minor' };
  eq(['F7', 'A7', 'D7'].map((x) => cat(x, CM)), ['secondary V7/♭VII', 'subV subV7/♭VI', 'secondary V7/v'], 'ii°(D)로는 풀지 않음');
});

console.log('코드 찾기: 이 음을 다음 코드의 무엇으로 (1·3·5·7도·텐션)');
test('Cmaj7 다음 G음: 줄마다 G가 그 자리인 코드 (Em7 ♭3, Fmaj7(9) 9, D♭7(♯11), B♭7(13) ♭VII7 …)', () => {
  const list = TH.chordsWithTone(7, KC, TH.parseChord('Cmaj7'));
  const find = (sym) => list.find((c) => c.chord.symbol === sym);
  eq(TH.TONE_ROWS.map((r) => r.id), ['1', '3', '5', '7', '9', '11', '13']);
  eq(list.length, TH.TONE_FORMS.length);
  eq([find('G7').row, find('G7').degree, find('G7').category], ['1', 'R', 'diatonic']);
  eq([find('Em7').row, find('Em7').degree, find('Em7').category], ['3', '♭3', 'diatonic']);
  eq([find('E♭maj7').degree, find('E♭maj7').category], ['3', 'borrowed']);
  eq([find('Cmaj7').row, find('Cmaj7').same], ['5', true], '같은 코드도 남김 (한 마디 더)');
  eq([find('C♯dim7').degree, find('C♯dim7').relation], ['♭5', 'vii°7/ii']);
  eq([find('Am7').degree, find('A♭maj7').degree], ['♭7', '7']);
  eq([find('Fmaj7(9)').row, find('Fmaj7(9)').degree, find('Fmaj7(9)').tension, find('Fmaj7(9)').fifthDown], ['9', '9', true, true]);
  eq([find('E7(♯9)').degree, find('E7(♯9)').relation], ['♯9', 'V7/vi']);
  eq([find('G♭7(♭9)').degree, find('G♭7(♭9)').noteName, find('G♭7(♭9)').relation, find('D7sus4').degree, find('D7sus4').tension], ['♭9', 'G', 'subV7/IV', '4', false], '트라이톤 대리는 ♭ 이름');
  eq([find('D♭7(♯11)').degree, find('D♭7(♯11)').relation], ['♯11', 'subV7/I']);
  eq([find('B♭7(13)').degree, find('B♭7(13)').category, find('B7(♭13)').relation, find('B♭6').degree], ['13', 'borrowed', 'V7/iii', '6']);
  for (const c of list) {
    const r = TH.readChord(c.chord.ascii);
    ok(r.chord && r.chord.quality === c.chord.quality && r.chord.symbol === c.chord.symbol, `${c.chord.ascii} 다시 읽기`);
    const inChord = c.chord.tones.some((t) => t.pc === 7);
    const written = TH.tensionsOf(c.chord.tail).some(([, semis]) => TH.mod(c.chord.rootPc + semis, 12) === 7);
    ok(c.tension ? written && !inChord : inChord, `${c.chord.symbol}에서 G가 ${c.degree}`);
    eq(TH.pcOf(c.noteSpell), 7, `${c.chord.symbol} 음이름`);
    const sc = TH.keyChordScale(c.chord, KC).tones.find((t) => t.pc === 7);
    ok(sc && sc.kind !== 'scale', `${c.chord.symbol}의 스케일에서 G가 어보이드가 아님`);
  }
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1];
    const b = list[i];
    if (a.row === b.row) ok(TH.CATEGORY[a.category].order <= TH.CATEGORY[b.category].order, `${a.row}줄 분류 순서`);
  }
});
test('멜로디 음이 코드에서 무엇인지: 코드톤 → 키 기준 스케일 도수 → 스케일 밖은 반음 거리', () => {
  const t = (sym, pc) => { const x = TH.toneOf(TH.parseChord(sym), pc, KC); return `${x.name} ${x.degree} ${x.kind}`; };
  eq([t('Fmaj7(9)', 7), t('Em7', 7), t('Cmaj7', 8), t('Cmaj7', 5), t('A7', 1)], ['G 9 tension', 'G ♭3 chord', 'A♭ ♭13 out', 'F 11 scale', 'C♯ 3 chord']);
  eq(TH.toneOf(TH.parseChord('Fmaj7(9)'), 7, KC).intervalName, '장9도');
  eq(['C#', 'Eb', 'F♯', 'bb', 'H', ''].map((x) => (TH.readNote(x) ? TH.spellText(TH.readNote(x)) : null)), ['C♯', 'E♭', 'F♯', 'B♭', null, null]);
});

console.log('진행 편집 (단추 입력 모델)');
const C_MAJOR = { pc: 0, mode: 'major' };
const sp = (name) => ({ letter: name[0], acc: name.includes('#') ? 1 : name.includes('b') ? -1 : 0 });
test('근음만 네 번: C 키 ii–V–I (D·G·C·C → Dm7 | G7 | Cmaj7 | Cmaj7)', () => {
  const d = new Draft({ key: C_MAJOR });
  ['D', 'G', 'C', 'C'].forEach((n) => d.setRoot(sp(n)));
  eq(d.toText(), '| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  ok(d.atEnd === false && d.cur.bar === 3, '마지막 칸에 있어야 함');
});
test('근음 다음 종류 단추는 방금 넣은 코드를 바꾸고, 다음 근음은 다음 칸으로', () => {
  const d = new Draft({ key: C_MAJOR });
  d.setRoot(sp('A'));
  d.setQuality('7'); // Am7 → A7 (세컨더리 도미넌트)
  d.setRoot(sp('D'));
  d.setRoot(sp('G'));
  eq(d.toText(), '| A7 | Dm7 | G7 |');
});
test('박 나누기: 2·2로 나누면 새 칸이 골라져서 근음이 그 칸에 들어감', () => {
  const d = new Draft({ key: C_MAJOR });
  d.setRoot(sp('E'));
  d.setPattern([2, 2]);
  eq([d.cur.bar, d.cur.slot, d.justFilled], [0, 1, false]);
  d.setRoot(sp('A'));
  d.setQuality('7');
  d.setRoot(sp('D'));
  d.setPattern([2, 2]);
  d.setRoot(sp('G'));
  d.setRoot(sp('C'));
  eq(d.toText(), '| Em7 A7 | Dm7 G7 | Cmaj7 |');
  d.select(0, 0);
  d.setPattern([3, 1]);
  eq(d.toText(), '| Em7 / / A7 | Dm7 G7 | Cmaj7 |');
});
test('칸 지우기는 박을 앞 칸에 넘기고, 끝 자리에서 누르면 바로 앞 칸을 지움', () => {
  const d = Draft.fromText('| Dm7 / G7 / | Cmaj7 |', C_MAJOR).draft;
  d.select(0, 1);
  d.deleteSlot();
  eq(d.toText(), '| Dm7 | Cmaj7 |');
  d.select(2, 0); // 끝 자리
  d.deleteSlot();
  eq([d.toText(), d.atEnd], ['| Dm7 |', true]);
});
test('마디 복제·지우기, 되돌리기·다시', () => {
  const d = Draft.fromText('| Dm7 | G7 |', C_MAJOR).draft;
  d.select(0, 0);
  d.duplicateBar();
  eq(d.toText(), '| Dm7 | Dm7 | G7 |');
  d.deleteBar();
  eq(d.toText(), '| Dm7 | G7 |');
  d.undo();
  eq(d.toText(), '| Dm7 | Dm7 | G7 |');
  d.undo();
  eq(d.toText(), '| Dm7 | G7 |');
  d.redo();
  d.redo();
  eq(d.toText(), '| Dm7 | G7 |');
  ok(!d.canRedo, '더 다시 할 게 없어야 함');
});
test('♭·♯: 근음을 반음 옮기고, 자동으로 들어간 종류면 키에 맞게 다시 고름', () => {
  const d = new Draft({ key: C_MAJOR });
  d.setRoot(sp('B')); // Bm7b5 (vii)
  d.alter(-1);        // B♭ → 키 밖 → 7
  eq(d.toText(), '| Bb7 |');
  d.alter(-1);        // 한 번 더 → 제자리 B
  eq(d.toText(), '| Bm7b5 |');
  d.setQuality('maj7');
  d.alter(1);         // 직접 고른 종류는 그대로
  eq(d.toText(), '| Cmaj7 |', 'B♯ → C');
});
test('조옮김: 반음 올리면 C → D♭, 적은 꼬리·베이스음도 함께', () => {
  const d = Draft.fromText('| Dm7 G7(b9) | Cmaj7/E |', C_MAJOR).draft;
  d.transpose(1);
  eq([d.toText(), d.key], ['| Ebm7 Ab7(b9) | Dbmaj7/F |', { pc: 1, mode: 'major' }]);
  d.transpose(-1);
  eq(d.toText(), '| Dm7 G7(b9) | Cmaj7/E |');
});
test('글 입력: 틀리면 초안은 그대로, 맞으면 바뀜. 같은 내용이면 되돌리기 기록 없음', () => {
  const d = Draft.fromText('| Dm7 | G7 |', C_MAJOR).draft;
  ok(d.setText('| Dm7 | Q7 |').errors.length === 1, '오류');
  eq(d.toText(), '| Dm7 | G7 |');
  ok(d.setText('|Dm7|G7|').same, '같은 내용');
  ok(!d.canUndo, '기록이 남음');
  d.setText('Em7 A7 Dm7 G7');
  eq(d.toText(), '| Em7 | A7 | Dm7 | G7 |');
});
test('프리셋 불러오기: 기준 키의 으뜸음으로, 마이너 프리셋이면 마이너 키', () => {
  const d = new Draft({ key: { pc: 5, mode: 'major' } });
  d.loadPreset('ii-v-i-minor');
  eq([d.toText(), d.key, d.name], ['| Gm7b5 | C7 | Fm7 | Fm7 |', { pc: 5, mode: 'minor' }, 'ii–V–i (마이너)']);
});
test('모든 프리셋·키: 초안 ↔ 글이 그대로 오감', () => {
  for (const p of TH.PRESETS) {
    for (let key = 0; key < 12; key++) {
      const text = TH.progressionText(TH.buildPreset(p.id, key).slots);
      eq(Draft.fromText(text, { pc: key, mode: p.mode }).draft.toText(), text, `${p.id} ${key}`);
    }
  }
});

console.log('점검에서 찾은 문제 (2026-11-25)');
test('키 기준 스케일이 코드톤을 잃지 않음 (E7♯5의 B♯, A♭7♭5의 ♭5, Fdim7의 ♭♭7) — 모든 키 × 종류', () => {
  const sc = (sym, key = KC) => TH.keyChordScale(TH.parseChord(sym), key);
  ok(sc('E7#5').tones.some((t) => t.name === 'B♯' && t.kind === 'chord'), 'E7♯5의 ♯5');
  eq(sc('Ab7b5').tones.find((t) => t.pc === 2).kind, 'chord', 'A♭7♭5의 ♭5(D)');
  eq(sc('Fdim7').tones.find((t) => t.pc === 2).kind, 'chord', 'Fdim7의 ♭♭7(D)');
  for (let pc = 0; pc < 12; pc++) {
    for (const mode of ['major', 'minor']) {
      for (const q of Object.keys(TH.QUALITIES)) {
        const chord = TH.makeChord(TH.spellInKey((pc + 4) % 12, { pc, mode }), q);
        const s = TH.keyChordScale(chord, { pc, mode });
        ok(chord.tones.every((t) => s.tones.some((x) => x.pc === t.pc && x.kind === 'chord')), `${chord.symbol} in ${TH.keyName({ pc, mode })}`);
      }
    }
  }
});
test('조옮김을 오가도 이름이 망가지지 않음 (C♯°7·D♯°7·F♯ø7, G♭ 블루스 → F의 B♭7, 적은 G♭7은 그대로)', () => {
  const C = KC;
  const B = { pc: 11, mode: 'major' };
  const text = '| Cmaj7 C#dim7 | Dm7 D#dim7 | Em7 | F#m7b5 B7 | Gb7 |';
  eq(TH.transposeText(TH.transposeText(text, C, B), B, C), text);
  const d = Draft.fromText(text, C).draft;
  d.transpose(-1);
  d.transpose(1);
  eq(d.toText(), text, '편집 창 ♭·♯ 반음');
  const gb = TH.progressionText(TH.buildPreset('jazz-blues', 6).slots);
  eq(TH.transposeText(gb, { pc: 6, mode: 'major' }, { pc: 5, mode: 'major' }), TH.progressionText(TH.buildPreset('jazz-blues', 5).slots), 'G♭ → F 블루스 = F 블루스 프리셋');
  eq(TH.transposeText('| C#m7 | Cdim7 |', { pc: 1, mode: 'minor' }, { pc: 2, mode: 'minor' }), '| Dm7 | C#dim7 |', 'D 마이너의 vii°7은 C♯°7');
});
test('코드 기호: 6·sus에 5도 변화음은 오류, CMadd9·CM#11은 메이저, :||:는 마디줄, 쉼표만 있는 마디는 오류', () => {
  for (const x of ['C6sus4', 'C6b5', 'C6#5', 'C7sus4#5', 'Csus4#5', 'Csus2b5', 'Caugsus4', 'C+sus4', 'Cdimsus4']) ok(TH.readChord(x).error, `${x}는 오류`);
  eq(['CMadd9', 'CM(add9)', 'CM#11', 'CMa7', 'CMi7', 'CM7', 'C69', 'C11'].map((x) => TH.parseChord(x).quality), ['maj', 'maj', 'maj', 'maj7', 'm7', 'maj7', '6', '7sus4']);
  eq(TH.parseProgression('|: Dm7 | G7 :||: Cmaj7 | A7 :|').slots.map((s) => s.chord.symbol), ['Dm7', 'G7', 'Cmaj7', 'A7']);
  ok(TH.parseProgression('| , |').errors.length && TH.parseProgression('| Dm7 | , | G7 |').errors.length, '쉼표만 있는 마디');
  ok(Draft.fromText('| Dm7 |', KC).draft.setText('| , |').errors, '편집 창 글 칸도');
});
test('적은 텐션: 맨 앞 +는 오그먼트(C+9의 9), B7(♯9)은 먼 코드가 아님, sus2의 3도는 어보이드', () => {
  eq(TH.tensionsOf('+9'), [[2, 2, '9']]);
  const b9 = TH.keyChordScale(TH.parseChord('B7(#9)'), KC);
  ok(!b9.far && b9.tones.some((t) => t.pc === 7 && t.degree === '♭13'), 'B7(♯9)도 C 키에서 G = ♭13');
  eq(TH.keyChordScale(TH.parseChord('Csus2'), KC).tones.find((t) => t.pc === 4).kind, 'scale');
});
test('편집 창 ♭·♯: 같은 쪽을 한 번 더 누르면 제자리 (B → B♯ → B, C → C♭ → C)', () => {
  const d = new Draft({ key: KC });
  d.setRoot(sp('B'));
  d.alter(1);
  eq(d.toText(), '| Cmaj7 |', 'B♯ = C');
  d.alter(1);
  eq(d.toText(), '| Bm7b5 |');
  d.setRoot(sp('C'));
  d.alter(-1);
  d.alter(-1);
  eq(d.toText(), '| Bm7b5 | Cmaj7 |');
});
test('반주 베이스: C/E처럼 베이스음을 적으면 1박은 그 음', () => {
  require(require('path').join(__dirname, '..', 'js', 'audio.js'));
  const bn = globalThis.TT.audio.bassNotes;
  eq([bn(TH.parseChord('C/E')).root % 12, bn(TH.parseChord('C/E')).fifth % 12, bn(TH.parseChord('C')).root % 12], [4, 7, 0]);
});
console.log('1차 보완 (이론·편집 점검)');
test('편집 초안이 멜로디를 들고 다닌다: 조옮김·칸 지우기·마디 복제·박 나누기·되돌리기·불러오기', () => {
  const d = Draft.fromText('| Cmaj7 | Em7 | D7 | Am7 |', KC).draft;
  d.melody = ['C', 'G', 'A', 'C'];
  d.transpose(2);
  eq([d.toText(), d.melody], ['| Dmaj7 | F#m7 | E7 | Bm7 |', ['D', 'A', 'B', 'D']], '조옮김');
  d.undo();
  eq(d.melody, ['C', 'G', 'A', 'C'], '되돌리기');
  d.select(1, 0);
  d.duplicateBar();
  eq(d.melody, ['C', 'G', 'G', 'A', 'C'], '마디 복제');
  d.deleteSlot();
  eq(d.melody, ['C', 'G', 'A', 'C'], '칸 지우기');
  d.select(2, 0);
  d.setPattern([2, 2]);
  eq([d.toText(), d.melody], ['| Cmaj7 | Em7 | D7 D7 | Am7 |', ['C', 'G', 'A', 'A', 'C']], '박 나누기');
  d.select(4, 0);
  d.setRoot({ letter: 'D', acc: 0 });
  eq(d.melody.length, 6, '끝에 새 마디: 앞 음을 이어서');
  d.clear();
  eq(d.melody, null, '모두 지우기');
  d.undo();
  eq(d.melody.length, 6, '되돌리면 멜로디도');
  d.load({ text: '| Dm7 | G7 |', key: KC, melody: ['F', 'F'] });
  eq(d.melody, ['F', 'F'], '불러온 진행의 멜로디');
  d.loadPreset('ii-v-i');
  eq(d.melody, null, '프리셋에는 멜로디 없음');
});
test('마이너 키의 이끎음은 이끎음 글자로 적힌 것만 키 안 (A 마이너 Dm7♭5·Fm6은 키 밖, E7·G♯°7은 키 안)', () => {
  const A = { pc: 9, mode: 'minor' };
  eq(['Dm7b5', 'Fm6', 'E7', 'G#dim7', 'Bm7b5', 'Am7'].map((x) => TH.chordCategory(TH.parseChord(x), A).id), ['other', 'other', 'diatonic', 'diatonic', 'diatonic', 'diatonic']);
});
test('도수: 키 이름이 겹변화표를 줄인 것이면 적힌 글자대로 (D♭ 키 D°7 → ♯i°7), G♭ 키의 E7은 ♭VII7 그대로', () => {
  eq([TH.romanOf(TH.parseChord('Ddim7'), { pc: 1, mode: 'major' }), TH.romanOf(TH.parseChord('E7'), { pc: 6, mode: 'major' }), TH.romanOf(TH.parseChord('C#dim7'), KC)], ['♯i°7', '♭VII7', '♯i°7']);
});
test('조옮김을 오가도 트라이톤 대리는 ♭ 이름 (G♭7·D♭7), 편집 초안도', () => {
  const t = '| Gb7(b9) | Db7(#11) | Ab7 | Cmaj7 |';
  for (const pc of [1, 3, 5, 6, 8, 10]) eq(TH.transposeText(TH.transposeText(t, KC, { pc, mode: 'major' }), { pc, mode: 'major' }, KC), t, `C → ${pc} → C`);
  const d = Draft.fromText('| G7 | F#7 | Fmaj7 |', KC).draft;
  d.transpose(-1);
  d.transpose(1);
  eq(d.toText(), '| G7 | Gb7 | Fmaj7 |', 'F♯7(→F)은 트라이톤 대리라 G♭7로');
});

console.log('1차 보완 (견고함 점검)');
test('조옮김: 프리셋을 어느 키에서 어느 키로 옮겨도 그 키로 만든 프리셋과 같다 (5개 × 12 × 12)', () => {
  for (const p of TH.PRESETS) {
    for (let k1 = 0; k1 < 12; k1++) {
      const a = TH.progressionText(TH.buildPreset(p.id, k1).slots);
      for (let k2 = 0; k2 < 12; k2++) {
        eq(TH.transposeText(a, { pc: k1, mode: p.mode }, { pc: k2, mode: p.mode }), TH.progressionText(TH.buildPreset(p.id, k2).slots), `${p.id} ${k1}→${k2}`);
      }
    }
  }
  const t = '| Cmaj7 | Bbm7 Eb7 | Abmaj7 | Db7 | Gb7 | C#dim7 | Gbmaj7 |';
  for (let pc = 1; pc < 12; pc++) eq(TH.transposeText(TH.transposeText(t, KC, { pc, mode: 'major' }), { pc, mode: 'major' }, KC), t, `C → ${pc} → C`);
  eq(TH.transposeText('| Dm7 | G7 |', KC, { pc: 6, mode: 'major' }), '| Abm7 | Db7 |');
});
test('마디줄 사이가 빈 마디는 오류 (앞뒤 끝의 빈 칸은 괜찮음)', () => {
  eq(TH.parseProgression('| Dm7 | | G7 | Cmaj7 |').errors, ['2마디: 코드가 없어요.']);
  eq(TH.parseProgression('|| Dm7 | G7 ||').errors, []);
  eq(TH.parseProgression('Dm7 G7').slots.length, 2);
});

console.log('3차 점검에서 찾은 회귀');
test('여러 줄로 쓴 진행도 읽힘 (줄 끝 | + 줄바꿈 + 줄 처음 |, :| |:), 한 줄 안의 빈 마디만 오류', () => {
  eq(TH.parseProgression('| Dm7 | G7 |\n| Cmaj7 | Cmaj7 |').slots.map((s) => s.chord.symbol), ['Dm7', 'G7', 'Cmaj7', 'Cmaj7']);
  eq(TH.parseProgression('| Dm7 G7 | Cmaj7 |\r\n| Em7 A7 | Dm7 G7 |').errors, []);
  eq(TH.parseProgression('|: Dm7 | G7 :| |: Cmaj7 :|').slots.length, 3);
  eq(TH.parseProgression('| Dm7 | | G7 |').errors, ['2마디: 코드가 없어요.']);
});
test('마이너 키 이끎음: 쓰임으로 가림 (G♯ 마이너 D♯7, C♯·F♯·G♯ 마이너 vii°7은 키 안, A 마이너 Dm7♭5는 키 밖)', () => {
  const cat = (sym, pc) => TH.chordCategory(TH.parseChord(sym), { pc, mode: 'minor' }).id;
  eq([cat('D#7', 8), cat('Cdim7', 1), cat('Fdim7', 6), cat('Gdim7', 8), cat('E7', 9), cat('G#dim7', 9), cat('AmMaj7', 9), cat('Dm7b5', 9), cat('Fm6', 9)],
    ['diatonic', 'diatonic', 'diatonic', 'diatonic', 'diatonic', 'diatonic', 'diatonic', 'other', 'other']);
});
test('편집 창 ♭·♯: 키에 원래 있던 변화표는 떼지 않고 한 칸 더 (G 키 F♯ + ♯ → G, F 키 B♭ + ♭ → A)', () => {
  const g = new Draft({ key: { pc: 7, mode: 'major' } });
  g.setRoot({ letter: 'F', acc: 1 });
  g.alter(1);
  eq(g.toText(), '| Gmaj7 |');
  g.alter(1);
  eq(g.toText(), '| F#m7b5 |', '한 번 더 누르면 제자리');
  const f = new Draft({ key: { pc: 5, mode: 'major' } });
  f.setRoot({ letter: 'B', acc: -1 });
  f.alter(-1);
  eq(f.toText(), '| Am7 |');
});

console.log('드럼머신');
require(require('path').join(__dirname, '..', 'js', 'drums.js'));
const DR = globalThis.TT.drums;
// 소리 장치 대신: 노드를 만들기만 하고 세어 둔다
function fakeBacking() {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const made = [];
  const node = (kind) => { const n = { kind, connect() {}, start(t) { n.at = t; made.push(n); }, stop() {}, gain: param(), frequency: param(), Q: param() }; return n; };
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createGain: () => node('gain'), createOscillator: () => node('osc'), createBiquadFilter: () => node('filter'), createBufferSource: () => node('noise'),
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
  };
  return { ctx, bus: node('bus'), made, get now() { return 0; } };
}
test('기본 패턴 8가지: 모르는 악기 없음, 칸 수 = 16 × 마디, 필인은 16칸, 세기 0~3', () => {
  eq(DR.PRESETS.map((p) => p.id), ['swing', 'two', 'ballad', 'bossa', 'shuffle', 'rock8', 'funk16', 'hat24']);
  for (const p of DR.PRESETS) {
    ok(Object.keys(p.grid).every((id) => DR.IDS.includes(id)), `${p.id} 악기`);
    ok(Object.values(p.grid).every((r) => r.length === 16 * p.bars && r.every((v) => v >= 0 && v <= 3)), `${p.id} 칸`);
    ok(!p.fill || Object.values(p.fill).every((r) => r.length === 16), `${p.id} 필인`);
    const canon = (g) => g && JSON.stringify(Object.keys(g).sort().map((k) => [k, g[k]]));
    const n = DR.normalize(p);
    eq([n.id, n.bars, n.feel, n.swing, n.crashAfterFill, n.comp, canon(n.grid), canon(n.fill)], [p.id, p.bars, p.feel, p.swing, p.crashAfterFill, p.comp, canon(p.grid), canon(p.fill)], `${p.id} 다듬어도 그대로`);
  }
});
test('스윙 타이밍: 뒷박(&)은 s, e·a는 s에 맞춰 (0.5면 고르게, 0.667이면 셋잇단)', () => {
  eq([0, 1, 2, 3].map((i) => DR.subOffset(i, 0.5)), [0, 0.25, 0.5, 0.75]);
  eq([0, 1, 2, 3].map((i) => +DR.subOffset(i, 2 / 3).toFixed(3)), [0, 0.333, 0.667, 0.833]);
  const sw = DR.presetById('swing');
  eq(DR.beatHits(sw, { bar: 0, beat: 1, barCount: 4 }, {}).map((h) => `${h.inst}@${h.offset}`), ['ride@0', 'ride@0.64', 'pedal@0', 'kick@0']);
  eq(DR.beatHits(sw, { bar: 0, beat: 1, barCount: 4 }, { swing: 0.67 }).find((h) => h.sub === 2).offset, 0.67, '스윙 슬라이더');
  eq(DR.beatHits(DR.presetById('rock8'), { bar: 0, beat: 0, barCount: 4 }, { swing: 0.67 }).find((h) => h.sub === 2).offset, 0.5, '스트레이트 패턴은 스윙을 쓰지 않음');
});
test('필인: 4·8마디마다·진행 끝 바로 앞 마디, 다음 마디 1박 크래시 + 킥(세게), 필인 마디에는 변주 없음', () => {
  eq([...Array(17).keys()].filter((b) => DR.isFillBar(b, 4, '8')), [7, 15]);
  eq([...Array(9).keys()].filter((b) => DR.isFillBar(b, 3, 'loop')), [2, 5, 8]);
  eq([...Array(9).keys()].filter((b) => DR.isFillBar(b, 3, 'none')), []);
  const sw = DR.presetById('swing');
  eq(DR.beatHits(sw, { bar: 7, beat: 3, barCount: 4 }, { fill: '8' }).map((h) => h.inst), ['tomHi', 'tomLo', 'kick']);
  const after = DR.beatHits(sw, { bar: 8, beat: 0, barCount: 4 }, { fill: '8' });
  ok(after.some((h) => h.inst === 'crash') && after.find((h) => h.inst === 'kick' && h.sub === 0).lvl >= 2, '크래시와 킥');
  const always = () => 0; // 변주가 늘 나오게
  ok(DR.beatHits(sw, { bar: 7, beat: 1, barCount: 4 }, { fill: '8', comp: true, rng: always }).every((h) => h.inst !== 'snare' || h.sub !== 2), '필인 마디에는 콤핑 없음');
  ok(DR.beatHits(sw, { bar: 2, beat: 1, barCount: 4 }, { fill: '8', comp: true, rng: always }).some((h) => h.inst === 'snare' && h.sub === 2), '보통 마디에는 콤핑');
  ok(!DR.beatHits(DR.presetById('ballad'), { bar: 2, beat: 1, barCount: 4 }, { comp: true, rng: always }).some((h) => h.inst === 'snare' && h.sub === 2), '변주를 안 쓰는 패턴');
});
test('보사노바(2마디): 마디 번호대로 클라베가 이어진다 (1마디 1·2&·4박, 2마디 2·3&박)', () => {
  const b = DR.presetById('bossa');
  const rim = (bar) => [0, 1, 2, 3].flatMap((beat) => DR.beatHits(b, { bar, beat, barCount: 4 }, {}).filter((h) => h.inst === 'rim').map((h) => `${beat + 1}${h.sub ? '&' : ''}`));
  eq([rim(0), rim(1), rim(2)], [['1', '2&', '4'], ['2', '3&'], ['1', '2&', '4']]);
});
test('박 예약: 박 시각 + 위치 × 박 길이, 음량 0이면 소리 없음, 반주 출력이 없으면 아무것도 안 함', () => {
  const fb = fakeBacking();
  const hits = DR.scheduleBeat(fb, DR.presetById('swing'), { t: 10, spb: 0.5, beat: 1, bar: 0, barCount: 4 }, { human: false });
  eq(hits.map((h) => `${h.inst}@${h.time}`), ['ride@10', 'ride@10.32', 'pedal@10', 'kick@10']);
  ok(fb.made.length > 4, '소리 노드');
  const quiet = fakeBacking();
  DR.scheduleBeat(quiet, DR.presetById('swing'), { t: 10, spb: 0.5, beat: 1, bar: 0, barCount: 4 }, { volume: 0 });
  eq(quiet.made.length, 0);
  eq(DR.scheduleBeat({ ctx: fb.ctx, bus: null }, DR.presetById('swing'), { t: 0, spb: 0.5, beat: 0, bar: 0, barCount: 4 }), []);
  ok(DR.countIn(fakeBacking(), 0, true), '카운트인 스틱');
});
test('패턴 다듬기·내 패턴: 모르는 값은 고치고, 같은 이름은 덮어쓰고, 읽지 못하는 항목은 지우지 않음', () => {
  const p = DR.normalize({ name: '  내 그루브 ', bars: 3, feel: 'x', swing: 9, grid: { ride: [1, 7, '2', -1], foo: [3] }, fill: { snare: [0, 0] } });
  eq([p.name, p.bars, p.feel, p.swing, p.grid.ride.slice(0, 4), Object.keys(p.grid), p.fill], ['내 그루브', 1, 'swing', 0.75, [1, 0, 2, 0], ['ride'], null]);
  eq(DR.normalize({ name: 'x' }), null, '칸이 없으면 못 씀');
  const mem = new Map([[DR.LIB_KEY, JSON.stringify([{ id: 'bad', name: 'broken' }])]]);
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const a = DR.library.save(Object.assign(DR.clone(DR.presetById('swing')), { name: '연습 그루브' }));
  const b = DR.library.save(Object.assign(DR.clone(DR.presetById('bossa')), { name: '연습 그루브' }));
  eq([!!a, b.overwritten, b.pattern.id === a.pattern.id, DR.library.list().length, DR.library.list()[0].bars], [true, true, true, 1, 2]);
  ok(DR.library.remove(a.pattern.id) && DR.library.list().length === 0, '지우기');
  eq(JSON.parse(mem.get(DR.LIB_KEY)).map((x) => x.id), ['bad'], '읽지 못하는 항목은 그대로');
  delete globalThis.localStorage;
});

// ===================== v2 =====================
const PR = globalThis.TT.presets;
const LN = globalThis.TT.lines;
const KEY_C = { pc: 0, mode: 'major' };
const parse = (t) => TH.parseProgression(t);
const sig = (t) => parse(t).slots.map((s) => `${s.chord.rootPc}${s.chord.quality}.${s.beats}`).join(' ');
const mism = (t) => { const s = parse(t).slots; return s.filter((x, i) => s.length > 1 && PR.edgeBad(x.chord, s[(i + 1) % s.length].chord)).length; };

console.log('진행 라이브러리 (presets.js)');
{
  const PRL = globalThis.TT.presets;
  test('레벨: 내장 진행마다 레벨이 딱 하나 (1~9), 레벨마다 진행이 있다', () => {
    const all = PRL.LEVEL_LIST.flatMap(([, ids]) => ids);
    eq(all.filter((id) => !PRL.byId(id)), [], '없는 진행');
    eq(all.filter((id, i) => all.indexOf(id) !== i), [], '두 번 나온 진행');
    eq(PRL.LIST.filter((p) => !PRL.levelOf(p)).map((p) => p.id), [], '레벨 없는 진행');
    eq(PRL.LEVELS.map((l) => PRL.LIST.filter((p) => PRL.levelOf(p) === l.n).length), [2, 5, 2, 2, 2, 9, 2, 10, 4]); // 9: 연습 테스트 곡 (12-08). 12-11: 다이어토닉 · 도미넌트 순환 · 12키 · 온음씩 내려가기 · 연습 테스트 곡을 목록에서 뺐다
  });
  test('레벨별 차례: 레벨 순서, 레벨 안은 쉬운 것부터 (1은 원코드, 3은 ii–V–I, 7은 도리안 뱀프부터)', () => {
    const lv = PRL.byLevel();
    ok(lv.every((p, i) => !i || PRL.levelOf(lv[i - 1]) <= PRL.levelOf(p)));
    eq([lv[0].id, lv.find((p) => PRL.levelOf(p) === 3).id, lv.find((p) => PRL.levelOf(p) === 6).id, lv.find((p) => PRL.levelOf(p) === 7).id], ['dom-vamp', 'ii-v-i', 'blues-basic', 'dorian-vamp']);
  });
  test('태그: 레벨 → 장르 → 리듬 차례. 장르는 묶음·드럼에서, 리듬은 드럼이 있을 때만', () => {
    const t = (id) => PRL.tagsOf(PRL.byId(id)).map((x) => `${x.group}:${x.id}`).join(' ');
    eq(t('jazz-blues'), 'level:6 genre:blues rhythm:swing');
    eq(t('ii-v-i'), 'level:3 genre:practice');
    eq(t('bossa-minor'), 'level:5 genre:bossa rhythm:bossa');
    eq(t('ballad'), 'level:6 genre:ballad rhythm:ballad');
    eq(t('rock-mixo'), 'level:2 genre:pop rhythm:rock8', 'I–♭VII–IV 록은 레벨 2 (2026-12-01)');
    eq(PRL.usedTags('rhythm').map((x) => x.id), ['swing', 'shuffle', 'bossa', 'ballad', 'rock8']);
  });
  test('거르기와 찾기: 재즈+스윙 3개, 레벨 2는 팝 5개(록 포함), "셔플"로 찾고 "레벨 3"으로는 안 찾는다(고르기 창에 레벨이 없다)', () => {
    eq(PRL.LIST.filter((p) => PRL.matches(p, { genre: 'jazz', rhythm: 'swing' })).map((p) => p.id), ['rhythm-changes', 'aaba-standard', 'minor-16']);
    eq(PRL.LIST.filter((p) => PRL.matches(p, { level: '2' })).length, 5);
    eq(PRL.LIST.filter((p) => PRL.matches(p, { level: null, genre: null })).length, PRL.LIST.length);
    eq(PRL.search('레벨 3').length, 0);
    eq(PRL.search('세컨더리').map((p) => p.id), ['secondary'], '레벨 이름으로만 걸리던 진행(기본 블루스 등)은 안 나온다');
    eq(PRL.search('셔플').map((p) => p.id), ['blues-basic']);
  });
}
test('휴지통 (trash.js): 숨겨 둔 기능마다 id · 이름 · 있던 자리 · 무엇 · 코드 자리 · 날짜 · 까닭이 있고 id가 겹치지 않는다', () => {
  const T = globalThis.TT.trash;
  eq(new Set(T.LIST.map((x) => x.id)).size, T.LIST.length, 'id');
  T.LIST.forEach((x) => ok(/^[a-z][a-z0-9-]*$/.test(x.id) && x.name && x.where && x.what && x.code && /^\d{4}-\d{2}-\d{2}$/.test(x.since) && x.why, x.id));
  ok(T.byId('orn') && T.byId('drill-manual') && !T.byId('nope'));
});
test('내장 진행: id가 겹치지 않고, 모두 묶음이 있고, 연습용·음악용 둘 다 넉넉히', () => {
  eq(new Set(PR.LIST.map((p) => p.id)).size, PR.LIST.length);
  ok(PR.LIST.every((p) => PR.GROUPS.some((g) => g.id === p.group) && p.desc && p.name), '묶음·설명·이름');
  ok(PR.inCat('practice').length >= 20, '연습용 ' + PR.inCat('practice').length);
  ok(PR.inCat('music').length >= 12, '음악용 ' + PR.inCat('music').length);
  eq(PR.GROUPS.filter((g) => !PR.LIST.some((p) => p.group === g.id)).map((g) => g.id), ['diatonic-major', 'diatonic-minor'], '빈 묶음은 12-11에 통째로 뺀 다이어토닉 둘뿐');
});
test('내장 진행: 모두 읽히고 12키로 옮겨도 읽힌다 (겹변화표·C♭·F♭·E♯·B♯ 근음 없음, 코드 모양 같음)', () => {
  PR.LIST.forEach((p) => {
    eq(parse(p.text).errors, [], p.id);
    const base = parse(PR.textIn(p, p.key.pc)).slots.map((s) => `${TH.mod(s.chord.rootPc - p.key.pc, 12)}${s.chord.quality}.${s.beats}`).join(' ');
    for (let pc = 0; pc < 12; pc++) {
      const r = parse(PR.textIn(p, pc));
      eq(r.errors, [], `${p.id} ${pc}`);
      eq(r.slots.map((s) => `${TH.mod(s.chord.rootPc - pc, 12)}${s.chord.quality}.${s.beats}`).join(' '), base, `${p.id} ${pc} 모양`);
      r.slots.forEach((s) => {
        ok(Math.abs(s.chord.root.acc) <= 1 && !['Cb', 'Fb', 'E#', 'B#'].includes(TH.spellText(s.chord.root, false)), `${p.id} ${pc} ${s.chord.ascii}`);
      });
    }
  });
});
test('키를 여러 번 바꾸는 진행: 12키로 옮겨도 이웃 코드 글자가 기본 키처럼 맞는다 (C♯m7 G♭7 | B 같은 어긋남 없음)', () => {
  ['ii-v-12keys', 'ii-v-whole-down', 'ii-v-chain', 'ii-v-minor-chain', 'ii-v-chromatic', 'thirds-ii-v', 'thirds-cycle', 'dom-cycle', 'secondary'].forEach((id) => {
    const p = PR.byId(id);
    const m0 = mism(PR.textIn(p, p.key.pc));
    for (let pc = 0; pc < 12; pc++) ok(mism(PR.textIn(p, pc)) <= m0, `${id} ${pc}: ${mism(PR.textIn(p, pc))} > ${m0}`);
  });
});
test('12키 ii–V–I을 G로: …| E♭m7 A♭7 | D♭maj7 | G♯m7 C♯7 | F♯maj7 | C♯m7 F♯7 | Bmaj7 |…', () => {
  const t = PR.textIn(PR.byId('ii-v-12keys'), 7);
  ok(t.includes('| Ebm7 Ab7 | Dbmaj7 | G#m7 C#7 | F#maj7 | C#m7 F#7 | Bmaj7 |'), t);
  ok(t.startsWith('| Am7 D7 | Gmaj7 |'), t);
});
test('12 도미넌트 순환은 이름을 한 번만 바꾼다 (D♭7 → F♯7: G♭7의 F♭을 피해서)', () => {
  eq(PR.textIn(PR.byId('dom-cycle'), 0), '| E7 | A7 | D7 | G7 | C7 | F7 | Bb7 | Eb7 | Ab7 | Db7 | F#7 | B7 |');
  ok(mism(PR.textIn(PR.byId('dom-cycle'), 5)) <= 1, '어딘가 한 번 바뀌거나, 맞는 이름이 어색한 곳에서 바뀐다');
});
test('다이아토닉 순환: 7마디에 키 안의 7코드를 한 번씩 (메이저·마이너)', () => {
  PR.LIST.filter((p) => p.group.startsWith('diatonic') && !p.id.endsWith('fast')).forEach((p) => {
    const r = parse(PR.textIn(p, p.key.pc));
    eq(r.barCount, 7, p.id);
    eq(new Set(r.slots.map((s) => s.chord.rootPc)).size, 7, p.id);
    ok(r.slots.every((s) => TH.chordCategory(s.chord, p.key).id === 'diatonic'), p.id);
  });
});
test('다이아토닉 순환 간격: 2도 위 = +1, 3도 위 = +2, 4도 위 = +3, 5도 위 = +4 (7도 아래 = 2도 위)', () => {
  const step = (id) => {
    const p = PR.byId(id);
    const scale = TH.keyScale(p.key).map(TH.pcOf);
    const degs = parse(p.text).slots.map((s) => scale.indexOf(s.chord.rootPc));
    return degs.slice(1).map((d, i) => TH.mod(d - degs[i], 7));
  };
  eq(step('diatonic-up2'), [1, 1, 1, 1, 1, 1]);
  eq(step('diatonic-down2'), [6, 6, 6, 6, 6, 6]);
  eq(step('diatonic-up3'), [2, 2, 2, 2, 2, 2]);
  eq(step('diatonic-up4'), [3, 3, 3, 3, 3, 3]);
  eq(step('diatonic-up5'), [4, 4, 4, 4, 4, 4]);
  eq(step('minor-up4'), [3, 3, 3, 3, 3, 3]);
});
test('예전 프리셋 5개(id 그대로)는 예전과 같은 코드 (12키)', () => {
  ['ii-v-i', 'ii-v-i-minor', 'i-vi-ii-v', 'iii-vi-ii-v-i', 'jazz-blues'].forEach((id) => {
    for (let pc = 0; pc < 12; pc++) eq(sig(PR.textIn(PR.byId(id), pc)), sig(TH.progressionText(TH.buildPreset(id, pc).slots)), `${id} ${pc}`);
  });
});
test('찾기: 이름·설명·코드 글에서, 대시·띄어쓰기 무시', () => {
  ok(PR.search('ii-v').some((p) => p.id === 'ii-v-i'), 'ii-v');
  ok(PR.search('ii–V').length === PR.search('ii-v').length, '대시');
  ok(PR.search('블루스').every((p) => /블루스/.test(p.name + p.desc + PR.groupOf(p).name)), '블루스');
  ok(PR.search('Db7').some((p) => p.id === 'ii-subv-i'), 'Db7');
  eq(PR.search('없는진행이름').length, 0);
  eq(PR.search('').length, PR.LIST.length);
});
test('편집 창 초안으로 읽어 다시 적어도 내장 진행 글이 같다 (손대지 않은 진행으로 남는다)', () => {
  PR.LIST.forEach((p) => [p.key.pc, 7, 1].forEach((pc) => {
    const t = PR.textIn(p, pc);
    eq(Draft.fromText(t, PR.keyOf(p, pc), p.name).draft.toText(), t, `${p.id} ${pc}`);
  }));
});

console.log('타겟 라인 (lines.js)');
const lineOf = (id, loops = 1, pc = null) => {
  const p = PR.byId(id);
  const key = PR.keyOf(p, pc);
  const r = parse(PR.textIn(p, key.pc));
  return new LN.Line({ slots: r.slots, barCount: r.barCount, key, loops });
};
const show = (L) => Array.from({ length: L.length }, (_, i) => {
  const s = L.slot(i);
  if (!s.target) return `${s.chord.ascii}:-`;
  const t = LN.toneOf(s.chord, s.target.pc, L.key);
  return `${s.chord.ascii}:${FB.noteName(s.target.midi, t.spell, false)}(${t.label})`;
});
test('ii–V–I–I × 2 = 8칸 8마디. 칸마다 코드·마디 번호·바퀴', () => {
  const L = lineOf('ii-v-i', 2);
  eq([L.length, L.barsTotal, L.perLoop], [8, 8, 4]);
  eq(Array.from({ length: 8 }, (_, i) => `${L.slot(i).bar}/${L.slot(i).loop}/${L.slot(i).chord.ascii}`),
    ['0/0/Dm7', '1/0/G7', '2/0/Cmaj7', '3/0/Cmaj7', '4/1/Dm7', '5/1/G7', '6/1/Cmaj7', '7/1/Cmaj7']);
  eq(L.slot(9).i, 1, '넘으면 이어서');
  const T = lineOf('iii-vi-ii-v-i', 1);
  eq(Array.from({ length: T.length }, (_, i) => `${T.slot(i).bar}:${T.slot(i).beats}`), ['0:2', '0:2', '1:2', '1:2', '2:4', '3:4']);
});
test('도수로 채우기 3 7 3 7 1 1 1 1: 도수마다 바로 앞 목표음에서 가장 가까운 음', () => {
  const L = lineOf('ii-v-i', 2);
  const r = L.fillDegrees(0, '3 7 3 7 1 1 1 1');
  eq(r, { count: 8, used: 8, skipped: [] });
  eq(show(L), ['Dm7:F4(b3)', 'G7:F4(b7)', 'Cmaj7:E4(3)', 'Cmaj7:B3(7)', 'Dm7:D4(R)', 'G7:G4(R)', 'Cmaj7:C5(R)', 'Cmaj7:C5(R)']);
  ok(L.undo() && L.filled === 0, '한 번에 되돌리기');
  ok(L.redo() && L.filled === 8, '다시');
});
test('도수로 채우기: - 비우기, . 그대로, 없는 도수는 건너뛰고 알려 준다, 칸 끝에서 멈춘다', () => {
  const L = lineOf('pop-1564', 1);
  L.fillDegrees(0, '3 3 3 3');
  const before = show(L);
  const r = L.fillDegrees(1, '. - 7 3 3 3');
  eq(r.count, 1, '- 하나만 바뀜');
  eq(r.skipped.map((x) => x.i), [3]);
  ok(/F에는 7 음이 없어요/.test(r.skipped[0].why), r.skipped[0].why);
  eq(show(L), [before[0], before[1], 'Am:-', before[3]]);
});
test('도수: sus4의 3은 4, 6화음의 7은 6, 13을 찾으면 6화음은 6, 3화음에 7은 없음, 7alt의 9는 ♭9', () => {
  const t = (sym, d) => { const x = LN.degreeTone(TH.parseChord(sym), KEY_C, d); return x ? x.name : null; };
  eq([t('G7sus4', '3'), t('C6', '7'), t('C6', '13'), t('C', '7'), t('G7alt', '9'), t('G7', '9'), t('G7', '13'), t('Dm7', '11'), t('G7', 'b9')],
    ['C', 'A', 'A', null, 'A♭', 'A', 'E', 'G', null]);
  eq(t('E7(b9)', 'b9'), 'F');
  eq(t('Fmaj7(#11)', '11'), 'B');
});
test('도수 단추: 코드톤(1·3·5·7 차례) 다음 스케일 음, 숫자 키는 중복 없이', () => {
  const b = LN.degreeButtons(TH.parseChord('G7'), KEY_C);
  eq(b.map((x) => `${x.tone.label}:${x.hotkey}`), ['R:1', '3:3', '5:5', 'b7:7', '9:2', '11:4', '13:6']);
  const c6 = LN.degreeButtons(TH.parseChord('C6'), KEY_C);
  eq(c6.map((x) => `${x.tone.label}:${x.hotkey}`), ['R:1', '3:3', '5:5', '6:7', '9:2', '11:4', '7:null']);
});
test('음으로 고르기(도수 단추): 앞 목표음에서 위·아래 중 가까운 쪽, 같은 음높이면 손이 덜 움직이는 자리', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(0, { string: 2, fret: 6 }); // F4
  L.pickPc(1, 11); // B: F4에서 B3(-6)와 B4(+6) 중 손이 덜 움직이는 쪽
  const s = L.slot(1);
  ok([59, 71].includes(s.target.midi), String(s.target.midi));
  ok(Math.abs(s.target.fret - 6) <= 3, `프렛 ${s.target.fret}`);
  L.pickPc(2, 4); // E: B에서 가장 가까운 E
  ok(Math.abs(L.slot(2).target.midi - s.target.midi) <= 6, '가까운 음높이');
});
test('지판 누른 그 자리 그대로 (같은 음높이라도 줄이 다르면 다른 자리), 같은 자리면 바뀌지 않음', () => {
  const L = lineOf('ii-v-i', 1);
  ok(L.setTarget(0, { string: 3, fret: 10 }), '3번줄 10프렛');
  eq([L.slot(0).target.midi, L.slot(0).target.string], [65, 3]);
  ok(!L.setTarget(0, { string: 3, fret: 10 }), '같은 자리');
  ok(!L.setTarget(0, { string: 7, fret: 1 }) && !L.setTarget(0, { string: 1, fret: 16 }), '지판 밖');
});
test('칸 코드 바꾸기: 그 칸만, 원래 코드와 같으면 원래대로. 목표음(자리)은 그대로, 도수만 새 코드 기준', () => {
  const L = lineOf('ii-v-i', 4);
  L.fillDegrees(0, '3 7 3 7');
  ok(L.setChord(11, TH.parseChord('Am7')), '3바퀴 마지막 I → vi');
  eq([L.slot(11).chord.ascii, L.slot(11).changed, L.slot(3).chord.ascii, L.slot(15).chord.ascii], ['Am7', true, 'Cmaj7', 'Cmaj7']);
  eq(L.changedCount, 1);
  ok(L.setTarget(11, { string: 1, fret: 8 }) && LN.toneOf(L.slot(11).chord, L.slot(11).target.pc, KEY_C).label === 'b3', 'C는 Am7의 ♭3');
  ok(L.setChord(11, TH.parseChord('Cmaj7')) && !L.slot(11).changed, '원래 코드와 같으면 원래대로');
  ok(!L.setChord(11, null), '이미 원래대로');
});
test('반복 늘리기: 늘린 바퀴에 마지막 바퀴 목표음 복사(바꾼 코드는 아님). 줄이기·되돌리기', () => {
  const L = lineOf('ii-v-i', 1);
  L.fillDegrees(0, '3 7 3 7');
  L.setChord(3, TH.parseChord('A7'));
  ok(L.setLoops(3), '3바퀴');
  eq(L.length, 12);
  eq(show(L).slice(4, 8), show(L).slice(0, 4).map((x, i) => (i === 3 ? x.replace('A7', 'Cmaj7').replace('(9)', '(7)') : x)));
  eq([L.slot(7).changed, L.slot(11).changed], [false, false]);
  ok(L.setLoops(2) && L.length === 8, '줄이기');
  ok(L.undo() && L.length === 12 && L.loops === 3, '되돌리기');
  ok(!L.setLoops(3), '같으면 그대로');
  eq([L.setLoops(99) && L.loops, L.setLoops(0) && L.loops], [8, 1]);
});
test('바퀴 복사: 한 바퀴 목표음을 다른 모든 바퀴에, 이미 같으면 바뀌지 않음', () => {
  const L = lineOf('ii-v-i', 3);
  L.fillDegrees(4, '1 1 1 1');
  ok(L.copyLoop(1), '2바퀴 → 1·3바퀴');
  eq(show(L).slice(0, 4), show(L).slice(4, 8));
  eq(show(L).slice(8, 12), show(L).slice(4, 8));
  ok(!L.copyLoop(1), '이미 같음');
});
test('옥타브 위·아래(지금 자리 가까이), 다른 자리 차례로, 지판 밖이면 그대로', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(0, { string: 2, fret: 6 }); // F4
  ok(L.shiftOctave(0, 1) && L.slot(0).target.midi === 77, 'F5');
  ok(L.shiftOctave(0, -1) && L.slot(0).target.midi === 65, 'F4');
  const seen = new Set();
  for (let n = 0; n < FB.placesOf(65).length; n++) { ok(L.cyclePlace(0)); seen.add(`${L.slot(0).target.string}-${L.slot(0).target.fret}`); eq(L.slot(0).target.midi, 65); }
  eq(seen.size, FB.placesOf(65).length, '모든 자리를 한 번씩');
  L.setTarget(0, { string: 6, fret: 1 }); // F2: 아래 옥타브 없음
  ok(!L.shiftOctave(0, -1), '지판 밖');
});
test('라인은 이어서 돈다: 0번 칸의 앞 목표음은 마지막 칸 목표음', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(3, { string: 3, fret: 4 }); // B3
  eq(L.prevTarget(0).i, 3);
  eq(L.refFor(0), { string: 3, fret: 4 });
  eq(L.nextTarget(3), null, '자기 자신은 다음이 아님');
  const E = lineOf('ii-v-i', 1);
  eq(E.refFor(0), LN.DEFAULT_ANCHOR, '목표음이 하나도 없으면 기준 자리');
});
test('저장 모양: toJSON → load 그대로 (바꾼 코드 포함), 칸 수가 다르면 읽지 않는다', () => {
  const L = lineOf('ii-v-i', 2);
  L.fillDegrees(0, '3 7 3 7 - 1 . 5');
  L.setChord(6, TH.parseChord('E7(b9)'));
  const d = JSON.parse(JSON.stringify(L.toJSON()));
  const M = lineOf('ii-v-i', 1);
  ok(M.load(d), '읽기');
  eq(show(M), show(L));
  eq(M.slot(6).chord.symbol, 'E7(♭9)');
  ok(!M.canUndo, '읽으면 되돌리기 비움');
  const B = lineOf('jazz-blues', 1);
  ok(!B.load(d), '칸 수가 다름');
  ok(!B.load({ loops: 1 }) && !B.load(null), '깨진 값');
});
test('조옮김 C → G: 목표음은 5반음 아래로(가까운 쪽), 같은 줄에 남을 수 있으면 같은 줄, 바꾼 코드도', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(0, { string: 2, fret: 6 });  // F4 → C4 (2번줄 1프렛)
  L.setTarget(1, { string: 3, fret: 4 });  // B3 → F#3: 3번줄은 -1프렛이라 다른 줄
  L.setChord(2, TH.parseChord('Am7'));
  const d = LN.transposeData(L.toJSON(), KEY_C, { pc: 7, mode: 'major' });
  eq(d.cells[0].t, [2, 1]);
  eq(FB.midiAt(d.cells[1].t[0], d.cells[1].t[1]), 54);
  eq(d.cells[2].o, 'Em7');
  const G = lineOf('ii-v-i', 1, 7);
  ok(G.load(d));
  eq(LN.toneOf(G.slot(0).chord, G.slot(0).target.pc, G.key).label, 'b3', 'Am7의 ♭3 = C');
  const back = LN.transposeData(d, { pc: 7, mode: 'major' }, KEY_C);
  eq(back.cells[0].t, [2, 6], '되돌아오면 같은 자리');
});

console.log('프리 모드 도우미');
test('가이드톤: m7·7·maj7은 3·7도, sus4는 4·♭7, 6화음은 3·6, 3화음은 3도 하나', () => {
  const g = (s) => LN.guideTones(TH.parseChord(s)).map((t) => t.name).join(' ');
  eq([g('Dm7'), g('G7'), g('Cmaj7'), g('G7sus4'), g('C6'), g('C'), g('Am'), g('Bm7b5')], ['F C', 'B F', 'E B', 'C F', 'E A', 'E', 'C', 'D A']);
});
test('가이드톤 연결: Dm7 → G7은 F 그대로·C → B 반음 아래, G7 → Cmaj7은 B 그대로·F → E 반음 아래', () => {
  const l = (a, b) => LN.guideLinks(TH.parseChord(a), TH.parseChord(b)).map((x) => `${x.from.name}>${x.to.name}${x.d}`).join(' ');
  eq(l('Dm7', 'G7'), 'F>F0 C>B-1');
  eq(l('G7', 'Cmaj7'), 'B>B0 F>E-1');
  eq(l('Cmaj7', 'Fmaj7'), 'E>E0 B>A-2');
  eq(l('C', 'G'), 'E>B-5', '3화음은 3도끼리');
  eq(l('G7', 'Db7'), 'B>C♭0 F>F0', '트라이톤 대리는 가이드톤이 같은 소리 (B = C♭)');
});
test('움직임 말', () => {
  eq([LN.motionText(60, 60), LN.motionText(60, 59), LN.motionText(60, 62), LN.motionText(60, 67), LN.motionText(60, 72), LN.motionText(64, 50)],
    ['같은 음', '반음 아래로', '온음 위로', '완전5도 위로', '옥타브 위로', '옥타브+온음 아래로']);
  eq([LN.shortStep(0), LN.shortStep(-1), LN.shortStep(2), LN.shortStep(-3), LN.shortStep(4), LN.shortStep(-5), LN.shortStep(-6)],
    ['그대로', '반음 아래', '온음 위', '단3도 아래', '장3도 위', '완전4도 아래', '트라이톤 아래']);
});
test('음이름 자리: 0~15프렛에서 줄마다 1~2자리, 전부 그 음', () => {
  for (let pc = 0; pc < 12; pc++) {
    const ps = LN.placesOfPc(pc);
    ok(ps.every((p) => TH.mod(FB.midiAt(p.string, p.fret), 12) === pc), String(pc));
    [1, 2, 3, 4, 5, 6].forEach((s) => { const n = ps.filter((p) => p.string === s).length; ok(n >= 1 && n <= 2, `${pc} ${s}번줄 ${n}`); });
  }
});

console.log('내 라인 저장소');
test('저장·덮어쓰기·지우기, 읽지 못하는 항목은 지우지 않는다', () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  store[LN.LIB_KEY] = JSON.stringify([{ broken: true }]);
  const L = lineOf('ii-v-i', 1);
  L.fillDegrees(0, '3 7 3 7');
  const prog = { source: 'preset', id: 'ii-v-i', name: 'ii–V–I', text: PR.textIn(PR.byId('ii-v-i'), 0), key: KEY_C };
  const a = LN.library.save({ name: '첫 라인', prog, data: L.toJSON() });
  ok(a && !a.overwritten);
  const b = LN.library.save({ name: '첫 라인', prog, data: L.toJSON() });
  ok(b.overwritten && b.entry.id === a.entry.id, '같은 이름이면 덮어쓰기');
  eq(LN.library.list().length, 1);
  eq(JSON.parse(store[LN.LIB_KEY]).length, 2, '읽지 못하는 항목은 남긴다');
  const M = lineOf('ii-v-i', 1);
  ok(M.load(LN.library.get(a.entry.id).data) && show(M).join() === show(L).join(), '불러오기');
  ok(LN.library.remove(a.entry.id) && LN.library.list().length === 0, '지우기');
  delete globalThis.localStorage;
});

console.log('점검에서 찾은 문제 (v2 검토)');
test('다시 채워도 음역이 그대로 (F4로 시작한 라인이 F3·F2로 흘러내리지 않는다)', () => {
  const L = lineOf('ii-v-i', 1);
  L.fillDegrees(0, '3 7 3 7');
  const first = show(L);
  L.fillDegrees(0, '3 7 3 7');
  eq(show(L), first, '같은 칸에 다시');
  L.fillDegrees(0, '3 7 3 7');
  eq(show(L), first, '세 번째');
  const B = lineOf('ii-v-i', 2);
  B.fillDegrees(0, '3 7 3 7 1 1 1 1');
  const once = show(B);
  B.fillDegrees(0, '3 7 3 7 1 1 1 1');
  eq(show(B), once, '8칸 다시');
});
test('트라이톤으로 같은 거리면 라인이 시작한 음역 쪽 (×4 3 7 3 7이 바퀴마다 같은 음역)', () => {
  const L = lineOf('ii-v-i', 4);
  L.fillDegrees(0, '3 7 3 7', { repeat: true });
  const s = show(L);
  eq(s.slice(4, 8), s.slice(0, 4));
  eq(s.slice(12, 16), s.slice(0, 4));
  eq(s.slice(0, 4), ['Dm7:F4(b3)', 'G7:F4(b7)', 'Cmaj7:E4(3)', 'Cmaj7:B3(7)']);
});
test('도수로 채우기: 마디줄(|)·쉼표는 칸이 아니다, used는 지나간 칸, 빈 칸 비우기(-)는 바뀐 칸이 아니다', () => {
  const L = lineOf('ii-v-i', 2);
  const r = L.fillDegrees(0, '| 3 7 | 3 7 |');
  eq([r.used, r.count], [4, 4]);
  const r2 = L.fillDegrees(5, '- - 3');
  eq([r2.used, r2.count], [3, 1], '이미 빈 5·6번째');
  const r3 = L.fillDegrees(6, '1 1 1 1 1');
  eq(r3.used, 2, '칸 끝에서 멈춤');
});
test('도수로 채우기 되풀이: 모자라면 처음부터 되풀이해서 라인 끝까지', () => {
  const L = lineOf('ii-v-i', 3);
  const r = L.fillDegrees(2, '3 7', { repeat: true });
  eq([r.used, L.filled], [10, 10]);
  eq(show(L).slice(2, 6).map((x) => x.replace(/.*\(/, '(')), ['(3)', '(7)', '(b3)', '(b7)']);
});
test('도수로 고를 때 첫 칸은 자기 목표음을 먼저 기준으로 (끝 칸 목표음보다)', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(0, { string: 4, fret: 3 }); // F3
  L.setTarget(3, { string: 1, fret: 7 }); // B4
  eq(L.refFor(0), { string: 4, fret: 3 });
  L.pickDegree(0, '7'); // Dm7의 C: F3 가까이 (C3 또는 C4)
  ok([48, 60].includes(L.slot(0).target.midi), String(L.slot(0).target.midi));
  eq(L.refFor(2), { string: L.slot(0).target.string, fret: L.slot(0).target.fret }, '2번째 칸이 비었으면 그 앞 칸');
});
test('가이드톤 연결: 두 음이 한 음으로 몰리지 않게 짝을 고른다 (Cmaj7 → A7은 E → G, B → C♯)', () => {
  const l = (a, b) => LN.guideLinks(TH.parseChord(a), TH.parseChord(b)).map((x) => `${x.from.name}>${x.to.name}${x.d}`).join(' ');
  eq(l('Cmaj7', 'A7'), 'E>G3 B>C♯2');
  eq(l('Cmaj7', 'Em7'), 'E>G3 B>D3', '총 움직임이 같으면 크게 움직이는 음이 작은 짝');
  eq(l('Dm7', 'G7'), 'F>F0 C>B-1');
  let same = 0;
  PR.LIST.forEach((p) => {
    const sl = parse(PR.textIn(p, p.key.pc)).slots;
    sl.forEach((x, i) => {
      const lk = LN.guideLinks(x.chord, sl[(i + 1) % sl.length].chord);
      if (lk.length === 2 && LN.guideTones(sl[(i + 1) % sl.length].chord).length === 2 && lk[0].to.pc === lk[1].to.pc) same++;
    });
  });
  eq(same, 0, '모든 내장 진행에서 두 가이드톤이 같은 음으로 가는 곳');
});
test('잠깐 다른 키: ii–V–I은 그 키로 (12키 ii–V–I의 Emaj7은 E 메이저, F♯m7은 도리안)', () => {
  const p = PR.byId('ii-v-12keys');
  const sl = parse(p.text).slots;
  const keys = LN.localKeys(sl.map((x) => x.chord), p.key);
  const at = (sym) => { const k = keys[sl.findIndex((x) => x.chord.ascii === sym)]; return { pc: k.pc, mode: k.mode }; };
  eq(at('Emaj7'), { pc: 4, mode: 'major' });
  eq(at('F#m7'), { pc: 4, mode: 'major' });
  eq(at('B7'), { pc: 4, mode: 'major' });
  eq(at('Dm7'), { pc: 0, mode: 'major' });
  const sc = (sym, key) => TH.keyChordScale(TH.parseChord(sym), key).tones.map((t) => t.name).join(' ');
  eq(sc('Emaj7', at('Emaj7')), 'E F♯ G♯ A B C♯ D♯');
  eq(sc('F#m7', at('F#m7')), 'F♯ G♯ A B C♯ D♯ E');
});
test('잠깐 다른 키: V → I, 마이너로 풀리는 V7, 브리지의 IV로 가는 ii–V, 다이아토닉은 그대로', () => {
  const lk = (text, key = KEY_C) => LN.localKeys(parse(text).slots.map((x) => x.chord), key).map((k) => `${k.pc}${k.mode[1]}`).join(' ');
  eq(lk('| Dm7 | G7 | Cmaj7 | Cmaj7 |'), '0a 0a 0a 0a');
  eq(lk('| Gm7 | C7 | Fmaj7 | Fmaj7 |'), '5a 5a 5a 5a', 'Gm7 C7 Fmaj7은 F 키 (F 리디안이 아니라 아이오니안)');
  eq(lk('| Cmaj7 A7 | Dm7 G7 |'), '0a 2i 0a 0a', 'A7은 D 마이너로 (프리지안 도미넌트), Dm7은 다음 G7의 ii');
  eq(lk('| Dm7b5 | G7 | Cm7 | Cm7 |', { pc: 0, mode: 'minor' }), '0i 0i 0i 0i');
  eq(lk('| Cmaj7 | Fmaj7 | Bm7b5 | Em7 | Am7 | Dm7 | G7 |'), '0a 0a 0a 0a 0a 0a 0a', '다이아토닉 순환은 모두 C');
  eq(lk('| F7 | Bb7 | F7 | F7 |', { pc: 5, mode: 'major' }), '5a 5a 5a 5a', '블루스의 I7은 그대로 F 키의 I7');
  eq(lk('| E7 | A7 | D7 | G7 |'), '9a 2a 7a 0a', '도미넌트 순환: 다음 도미넌트의 키 (믹솔리디안)');
});
test('잠깐 다른 키: 키 안의 세컨더리 ii–V는 진행 키에 남고(iii–VI7–ii의 Em7은 E 프리지안), V7만 풀릴 코드의 키로', () => {
  const sl = parse('| Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |').slots;
  const ks = LN.localKeys(sl.map((x) => x.chord), KEY_C);
  eq(ks.map((k) => [k.pc, k.mode, !!k.tonicized]), [[0, 'major', false], [2, 'minor', false], [0, 'major', false], [0, 'major', false], [0, 'major', false], [0, 'major', false]]);
  const names = (sym, k) => TH.keyChordScale(TH.parseChord(sym), k).tones.map((x) => x.name).join(' ');
  eq(names('Em7', ks[0]), 'E F G A B C D');
  eq(names('A7', ks[1]), 'A B♭ C♯ D E F G');
  const chain = LN.localKeys(parse('| Em7 A7 | Dm7 G7 | Cm7 F7 | Bbm7 Eb7 |').slots.map((x) => x.chord), KEY_C);
  eq(chain.slice(4).map((k) => [k.pc, !!k.tonicized]), [[10, true], [10, true], [8, true], [8, true]], '키 밖으로 이어지는 ii–V는 그 키로');
  const blues = LN.localKeys(parse('| Fmaj7 | Em7b5 A7 | Dm7 G7 |').slots.map((x) => x.chord), { pc: 5, mode: 'major' });
  eq([blues[1].pc, blues[2].pc, blues[2].mode], [5, 2, 'minor'], '버드 블루스: E∅는 F 키의 vii, A7은 D 마이너로');
});
test('라인의 칸도 그 자리 키로 도수를 센다 (12키에서 Emaj7의 9는 F♯)', () => {
  const L = lineOf('ii-v-12keys', 1);
  const i = Array.from({ length: L.length }, (_, j) => j).find((j) => L.slot(j).chord.ascii === 'Emaj7');
  eq([L.slot(i).key.pc, L.slot(i).key.mode, L.slot(i).key.tonicized], [4, 'major', true]);
  eq(LN.degreeTone(L.slot(i).chord, L.slot(i).key, '9').name, 'F♯');
  ok(L.pickDegree(i, '9').ok);
  eq(TH.mod(L.slot(i).target.midi, 12), 6);
});
test('라인 조옮김: 오가면 제자리 (C → F♯ → C, C → G → C), 키 이름만 바뀌면 그대로(0반음)', () => {
  const L = lineOf('ii-v-i', 1);
  L.setTarget(0, { string: 3, fret: 5 }); // C4
  L.setTarget(1, { string: 2, fret: 0 }); // B3
  const d = L.toJSON();
  const FS = { pc: 6, mode: 'major' };
  const G = { pc: 7, mode: 'major' };
  // 음높이가 제자리 (개방현처럼 같은 줄에서 못 내려가는 음은 줄이 바뀔 수 있다)
  const pitches = (x) => x.cells.slice(0, 2).map((c) => FB.midiAt(c.t[0], c.t[1]));
  eq(pitches(LN.transposeData(LN.transposeData(d, KEY_C, FS), FS, KEY_C)), pitches(d));
  eq(pitches(LN.transposeData(LN.transposeData(d, KEY_C, G), G, KEY_C)), pitches(d));
  eq(LN.transposeData(d, G, G).cells, d.cells);
  eq([LN.chooseShift(d, KEY_C, FS), LN.chooseShift(d, FS, KEY_C), LN.chooseShift(d, KEY_C, G), LN.chooseShift(d, G, KEY_C)], [-6, 6, -5, 5], '가까운 쪽, 트라이톤은 출발 키로 (C~F 아래 · G♭~B 위)');
});
test('코드 모양: 같은 진행을 옮긴 반음 수, 다른 진행이면 null', () => {
  const a = LN.chordShape(parse('| Dm7 | G7 | Cmaj7 | Cmaj7 |').slots);
  eq(LN.chordShape.shift(a, LN.chordShape(parse('| Am7 | D7 | Gmaj7 | Gmaj7 |').slots)), 7);
  eq(LN.chordShape.shift(a, a), 0);
  eq(LN.chordShape.shift(a, LN.chordShape(parse('| Dm7 | G7 | Cmaj7 | Am7 |').slots)), null);
  eq(LN.chordShape.shift(a, LN.chordShape(parse('| Dm7 G7 | Cmaj7 |').slots)), null);
});
test('라인 바꾸기(replace): 저장한 라인을 불러와도 되돌리기로 방금 라인에 돌아온다', () => {
  const L = lineOf('ii-v-i', 1);
  L.fillDegrees(0, '1 1 1 1');
  const mine = show(L);
  const M = lineOf('ii-v-i', 2);
  M.fillDegrees(0, '3 7 3 7 3 7 3 7');
  ok(L.replace(M.toJSON()));
  eq([L.loops, show(L)], [2, show(M)]);
  ok(L.undo());
  eq([L.loops, show(L)], [1, mine]);
  ok(!L.replace(lineOf('jazz-blues', 1).toJSON()), '칸 수가 다르면 안 바꾼다');
});
test('찾기 별칭: 투파이브·251·2-5, 턴어라운드 1625 (12-11: ii–V 12키는 목록에서 뺐다)', () => {
  ['투파이브', '251', '2-5', '2-5-1'].forEach((q) => ok(PR.search(q).some((p) => p.id === 'ii-v-i'), q));
  ok(PR.search('1625').some((p) => p.id === 'i-vi-ii-v'), '1625');
  ok(PR.search('콜트레인').some((p) => p.id === 'thirds-cycle'), '콜트레인');
});
test('캐논 진행은 자리바꿈 코드로 적어 베이스가 한 칸씩 내려간다', () => {
  const sl = parse(PR.textIn(PR.byId('pop-canon'), 0)).slots;
  eq(sl.map((x) => x.chord.bass ? TH.spellText(x.chord.bass, false) : TH.spellText(x.chord.root, false)), ['C', 'B', 'A', 'G', 'F', 'E', 'F', 'G']);
  eq(LN.guideTones(sl[1].chord).map((t) => t.name), ['B'], 'G/B도 타겟은 G 코드의 3도');
});

console.log('작곡 모드 곡 (song.js)');
{
  const { Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const mk = (text) => Song.fromProgression({ text, key: KC });
  const syms = (song) => song.toSlots().map((s) => s.chord.symbol).join(' ');
  test('진행을 가져와 곡으로: 칸·마디 수, 칸 번호 ↔ 마디·칸', () => {
    const g = mk('| Dm7 G7 | Cmaj7 | Am7 |');
    eq([g.length, g.barsTotal], [4, 3]);
    eq(g.posOf(1), { bar: 0, slot: 1 });
    eq(g.posOf(4), { bar: 3, slot: 0 }, '끝 자리');
    eq(g.indexOf(2), 3);
  });
  test('목표음 정하기·지우기, 되돌리기', () => {
    const g = mk('| Dm7 | G7 |');
    ok(g.setTarget(1, { string: 2, fret: 6 }));
    eq(g.view(1).target.midi, FB.midiAt(2, 6));
    ok(!g.setTarget(1, { string: 2, fret: 6 }), '같은 자리면 그대로');
    ok(g.clearTarget(1));
    ok(g.undo());
    eq(g.filled, 1);
  });
  test('근음을 바꿔도 그 칸 목표음 자리는 그대로, 끝 자리에 근음 → 마디가 붙는다', () => {
    const g = mk('| Dm7 | G7 |');
    g.setTarget(1, { string: 3, fret: 4 });
    g.selectIndex(1);
    g.setRoot({ letter: 'B', acc: -1 });
    eq(g.view(1).chord.root.letter, 'B');
    eq(g.view(1).target && [g.view(1).target.string, g.view(1).target.fret], [3, 4]);
    g.selectIndex(g.length);
    g.setRoot({ letter: 'C', acc: 0 });
    eq(syms(g), 'Dm7 B♭7 Cmaj7');
  });
  test('박 나누기로 늘어난 칸은 목표음 없음', () => {
    const g = mk('| Cmaj7 |');
    g.setTarget(0, { string: 2, fret: 1 });
    g.selectIndex(0);
    g.setPattern([2, 2]);
    eq(g.toSlots().map((s) => s.beats), [2, 2]);
    eq([!!g.view(0).target, !!g.view(1).target], [true, false]);
  });
  test('범위 복사 → 끼워넣기 / 덮어쓰기: 목표음도 같이', () => {
    const g = mk('| Dm7 | G7 | Cmaj7 | Am7 |');
    g.setTarget(0, { string: 2, fret: 6 });
    eq(g.copyBars(0, 1), 2);
    ok(g.pasteInsert(2));
    eq(syms(g), 'Dm7 G7 Dm7 G7 Cmaj7 Am7');
    eq(!!g.view(2).target, true, '붙인 마디에 목표음');
    ok(g.pasteOver(5));
    eq(syms(g), 'Dm7 G7 Dm7 G7 Cmaj7 Dm7 G7', '끝을 넘으면 늘어난다');
    ok(g.undo() && g.undo());
    eq(syms(g), 'Dm7 G7 Cmaj7 Am7');
  });
  test('범위 목표음 지우기·마디 지우기', () => {
    const g = mk('| Dm7 | G7 | Cmaj7 |');
    [0, 1, 2].forEach((i) => g.setTarget(i, { string: 2, fret: i + 1 }));
    eq(g.clearTargets(1, 2), 2);
    eq(g.filled, 1);
    eq(g.clearTargets(1, 2), 0, '지울 게 없으면 0');
    ok(g.deleteBars(0, 1));
    eq(syms(g), 'Cmaj7');
  });
  test('범위 조옮김: 코드와 목표음을 같은 반음만큼', () => {
    const g = mk('| Dm7 | G7 | Cmaj7 |');
    g.setTarget(2, { string: 2, fret: 5 });
    ok(g.transposeBars(1, 2, 2));
    eq(syms(g), 'Dm7 A7 Dmaj7');
    eq([g.view(2).target.string, g.view(2).target.fret], [2, 7]);
  });
  test('곡 전체 조옮김: 키·코드·목표음', () => {
    const g = mk('| Dm7 | G7 |');
    g.setTarget(1, { string: 1, fret: 1 });
    g.transpose(-2);
    eq(syms(g), 'Cm7 F7');
    eq(g.key.pc, 10);
    eq(g.view(1).target.midi, FB.midiAt(1, 1) - 2);
  });
  test('키 돌기(rotateKey): 12키를 돌면 곡 · 목표음 · 되돌리기 기록이 돌기 전 그대로, 도는 중에는 되돌리기 한 번에 돌기 전으로', () => {
    const text = '| Dm7 G7 | Cmaj7 C#dim7 | F#m7b5 B7 | Em7 A7b9 |';
    const g = mk(text);
    g.setTarget(0, { string: 2, fret: 6 });  // F4
    g.setTarget(1, { string: 6, fret: 3 });  // G2: 지판 맨 아래 가까이
    g.setTarget(3, { string: 1, fret: 14 }); // F#5: 맨 위 가까이
    g.setTarget(5, { string: 3, fret: 4 });  // B3
    const home = JSON.stringify(g.toJSON());
    const n0 = g.undoStack.length;
    // 그냥 조옮김을 +5씩 12번 하면 목표음이 다른 옥타브로 밀려 있다 (그래서 키 돌기를 따로 둔다)
    const naive = Song.fromJSON(JSON.parse(home));
    for (let k = 0; k < 12; k++) naive.transpose(5);
    ok(JSON.stringify(naive.toJSON()) !== home, '그냥 조옮김 12번은 제자리가 아니다');
    const seen = [];
    for (let k = 1; k <= 12; k++) {
      const was = JSON.stringify(g.toJSON());
      const pre = g.rotated(5).toJSON(); // 미리 보기: 곡은 그대로 두고 다음 키의 곡을 복사본으로
      eq(JSON.stringify(g.toJSON()), was, '미리 보기는 곡을 건드리지 않는다');
      ok(g.rotateKey(5), `${k}번째`);
      eq([pre.key, pre.bars], [g.toJSON().key, g.toJSON().bars], `${k}번째: 미리 본 곡 = 옮긴 곡`);
      seen.push(g.key.pc);
      if (k < 12) {
        eq(g.undoStack.length, n0 + 1, `${k}번째: 기록은 하나만`);
        // 온 길과 상관없다: 돌기 전 곡을 그 키로 바로 옮긴 것과 같다
        const direct = Song.fromJSON(JSON.parse(home));
        let d = (g.key.pc + 12) % 12; if (d > 6) d -= 12;
        direct.transpose(d);
        eq(g.toJSON(), direct.toJSON(), `${k}번째 키 ${g.key.pc}: 바로 옮긴 것과 같다`);
      }
    }
    eq(seen, [5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7, 0], '4도씩 12키');
    eq(JSON.stringify(g.toJSON()), home, '12키를 돌면 제자리');
    eq(g.undoStack.length, n0, '기록도 돌기 전 그대로');
    // 도는 중에 되돌리기 한 번 → 돌기 전
    g.rotateKey(5); g.rotateKey(5); g.rotateKey(5);
    eq([g.key.pc, g.undoStack.length], [3, n0 + 1]);
    ok(g.undo());
    eq(JSON.stringify(g.toJSON()), home, '되돌리기 한 번에 돌기 전');
    ok(g.redo() && g.key.pc === 3, '다시 하기는 마지막 키로');
    // 두 키 돌고 손으로 처음 키로 돌아와도 제자리 (C → F → B♭ → 손으로 C)
    const h = Song.fromJSON(JSON.parse(home));
    h.rotateKey(5); h.rotateKey(5);
    h.transpose(2);
    eq(JSON.stringify(h.toJSON()), home, '손으로 돌아와도 제자리');
  });
  test('키 돌기: 도는 사이에 곡을 고치면 거기가 새 돌기 전 (기록이 따로 남고, 고친 것은 그대로)', () => {
    const g = mk('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
    g.setTarget(0, { string: 2, fret: 6 });
    const n0 = g.undoStack.length;
    g.rotateKey(5); g.rotateKey(5); // C → F → B♭
    eq([syms(g), g.undoStack.length], ['Cm7 F7 B♭maj7 B♭maj7', n0 + 1]);
    g.selectIndex(2); // 칸을 고르는 것은 고친 게 아니다
    g.rotateKey(5);
    eq([g.key.pc, g.undoStack.length], [3, n0 + 1], '칸만 골랐으면 이어진다');
    ok(g.setTarget(2, { string: 1, fret: 3 }), 'E♭ 키에서 목표음을 찍었다'); // G4
    const mid = JSON.stringify(g.toJSON());
    g.rotateKey(5); g.rotateKey(5);
    eq([g.key.pc, g.undoStack.length], [1, n0 + 3], '찍은 것 + 새 돌기 하나');
    ok(g.view(2).target, '찍은 목표음도 같이 옮겨 간다');
    g.undo();
    eq(JSON.stringify(g.toJSON()), mid, '되돌리기 한 번: 목표음을 찍은 E♭ 곡');
    g.undo(); g.undo();
    eq([g.key.pc, syms(g)], [0, 'Dm7 G7 Cmaj7 Cmaj7'], '세 번이면 처음 C');
    ok(!mk('| C |').rotateKey(0) && !mk('| C |').rotateKey(12) && !new Song({ key: KC }).rotateKey(5), '0 · 12반음 · 빈 곡은 안 한다');
  });
  /* 멜로디 (12-10 밤, 프리 모드의 [멜로디 찍기]): 곡에 붙는 마디마다 음 글 + 누른 자리 */
  const TUNE = { bars: ['D4:4 C4:4 A3:8', 'B3:16', '~B3:4 r:4 G3:8'], places: [[[2, 3], [2, 1], [3, 2]], [[2, 0]], [[3, 0]]] }; // 자리는 그 음높이 (2번줄 3프렛 = D4)
  const mkTune = () => { const g = mk('| Dm7 | G7 | Cmaj7 | A7 |'); ok(g.setTune(TUNE), '적었다'); return g; };
  test('멜로디(tune): 적고 저장 → 읽기 그대로 · 마디 수는 곡에 맞춘다(모자라면 쉼표 마디) · 같은 것을 또 적으면 안 바뀜 · 음이 없으면 없음 · 다른 진행을 불러오면 지운다', () => {
    const g = mkTune();
    eq(g.tune.bars, ['D4:4 C4:4 A3:8', 'B3:16', '~B3:4 r:4 G3:8', 'r:16'], '네 마디로');
    eq(g.tune.places[3], [], '쉼표 마디는 자리가 없다');
    ok(!g.setTune(g.tune), '같으면 안 바뀐다 (되돌리기 기록도 안 남는다)');
    const h = Song.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));
    eq(h.tune, g.tune, '저장 → 읽기');
    ok(g.setTune({ bars: ['r:16', 'r:8 r:8'], places: [] }) && g.tune === null && !('tune' in g.toJSON()), '음이 없으면 null, 저장에도 없다');
    const k = mkTune();
    k.setTune({ bars: TUNE.bars, places: [[[2, 3], [9, 1], 'x'], null, [[3, 0]]] });
    eq(k.tune.places.slice(0, 2), [[[2, 3], null, null], []], '지판 밖 자리 · 깨진 자리는 null');
    k.loadProgression({ text: '| C | F |', key: KC });
    eq(k.tune, null, '다른 진행을 불러오면 멜로디도 새로');
  });
  test('멜로디: 조옮김하면 목표음처럼 가까운 쪽으로 같이 (누른 자리도) · 지판 밖(G5 위)으로 나가면 옥타브째 반대쪽 · 되돌리기 · 키 돌기 12번이면 제자리', () => {
    const g = mkTune();
    g.transpose(5); // C → F: 위로 5
    eq(g.tune.bars.slice(0, 3), ['G4:4 F4:4 D4:8', 'E4:16', '~E4:4 r:4 C4:8']);
    eq(g.tune.places.slice(0, 3), [[[2, 8], [2, 6], [3, 7]], [[2, 5]], [[3, 5]]], '누른 자리도 같은 줄에서 5프렛 위');
    ok(g.undo());
    eq(g.tune, mkTune().tune, '되돌리면 처음');
    const hi = mk('| C | G |');
    hi.setTune({ bars: ['E5:4 G5:4 r:8'], places: [[[1, 12], [1, 15]]] });
    hi.transpose(2); // C → D: 위로 2면 G5 → A5 (지판 밖) → 옥타브째 아래로 (아래로 10)
    eq(hi.tune.bars[0], 'Gb4:4 A4:4 r:8', '옥타브째 아래로');
    eq(hi.tune.places[0], [[1, 2], [1, 5]], '자리도 그 음높이 (1번줄 2 · 5프렛)');
    const home = JSON.stringify(g.toJSON());
    for (let i = 0; i < 12; i++) g.rotateKey(5);
    eq(JSON.stringify(g.toJSON()), home, '키 돌기 12번이면 멜로디 · 자리까지 제자리');
  });
  test('멜로디: 마디를 지우면 같은 마디를 따라간다 (앞 마디가 없어져 이어 끌 음이 없으면 새로 치는 음으로) · 박 나누기 · 글로 고치기는 자리대로 · 마디 복제는 쉼표 마디 · 되돌리기', () => {
    let g = mkTune();
    g.select(1, 0); g.deleteBar();
    eq(g.tune.bars, ['D4:4 C4:4 A3:8', 'B3:4 r:4 G3:8', 'r:16'], '2마디를 지우면 3마디가 올라오고 ~B3은 새로 친다');
    eq(g.tune.places[1], [null, [3, 0]], '새로 치는 음은 자리 없음');
    ok(g.undo());
    eq(g.tune, mkTune().tune, '되돌리면 그대로');
    g = mkTune(); g.select(2, 0); g.setPattern([2, 2]);
    eq(g.tune.bars, mkTune().tune.bars, '박 나누기(마디를 새로 만든다)는 자리대로');
    g = mkTune(); g.setText('| Dm7 | G7 | Cmaj7 | A7 | Dm7 G7 |');
    eq(g.tune.bars, mkTune().tune.bars.concat(['r:16']), '글로 고쳐 마디가 늘면 뒤에 쉼표 마디');
    g = mkTune(); g.setText('| Dm7 | G7 |');
    eq(g.tune.bars, ['D4:4 C4:4 A3:8', 'B3:16'], '줄면 뒤를 버린다');
    g = mkTune(); g.select(0, 0); g.duplicateBar();
    eq(g.tune.bars.slice(0, 3), ['D4:4 C4:4 A3:8', 'r:16', 'B3:16'], '복제한 마디는 쉼표 (멜로디는 따라 복제하지 않는다)');
  });
  test('저장 → 읽기 그대로, 글로 바꿔도 칸 순서대로 목표음 유지', () => {
    const g = mk('| Dm7 G7(b9) | Cmaj7/E |');
    g.name = '연습';
    g.setTarget(2, { string: 3, fret: 2 });
    const h = Song.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));
    eq(h.toJSON(), g.toJSON());
    h.setText('| Dm7 G7 | Am7 |');
    eq([syms(h), !!h.view(2).target], ['Dm7 G7 Am7', true]);
    ok(!Song.fromJSON({ v: 2, key: KC, bars: [[{ c: 'Dm7', b: 3 }]] }), '박이 4가 아닌 마디는 못 읽음');
  });
  test('예전 타겟 라인(×2 + 바꾼 코드) → 곡 한 줄', () => {
    const data = { v: 1, loops: 2, cells: [{ t: [2, 6], o: null }, { t: null, o: null }, { t: null, o: null }, { t: null, o: null }, { t: null, o: null }, { t: [3, 5], o: 'Am7' }] };
    const g = Song.fromLine({ text: '| Dm7 G7 | Cmaj7 |', key: KC, data, name: '옛 라인' });
    eq(syms(g), 'Dm7 G7 Cmaj7 Dm7 G7 Am7');
    eq(g.barsTotal, 4);
    eq(g.toSlots().map((s) => s.bar), [0, 0, 1, 2, 2, 3]);
    eq([g.filled, g.view(5).target.fret], [2, 5]);
  });
  test('빈 곡에서 근음만 눌러 붙여 나가기', () => {
    const g = new Song({ key: KC });
    eq(g.length, 0);
    ['D', 'G', 'C'].forEach((l) => g.setRoot({ letter: l, acc: 0 }));
    eq(syms(g), 'Dm7 G7 Cmaj7');
  });
}

console.log('목표음 먼저 → 코드');
test('F의 코드 후보 (C 키): 키 안·세컨더리·대리, 코드톤 먼저, 어보이드는 빠짐', () => {
  const { harmony: H, Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const c = H.candidates(5, KC);
  const pick = (sym) => c.find((x) => x.chord.symbol === sym);
  eq([pick('Fmaj7').tone.degree, pick('Dm7').tone.degree, pick('G7').tone.degree, pick('E♭7').tone.degree], ['R', '♭3', '♭7', '9']);
  ok(!pick('Cmaj7') && !pick('Am7'), 'C 위의 F(11), Am7 위의 F(♭13)는 어보이드');
  ok(c.findIndex((x) => x.role === 'tension') > c.findIndex((x) => x.chord.symbol === 'G7'), '코드톤 먼저');
  const g = new Song({ key: KC });
  ok(g.appendChord(TH.parseChord('Dm7'), { string: 1, fret: 1 }));
  eq([g.length, g.curIndex, g.view(0).target.pc], [1, 1, 5], '붙이고 끝 자리로');
  ok(g.setSlotChord(0, TH.parseChord('G7')));
  eq([g.view(0).chord.symbol, g.view(0).target.fret], ['G7', 1], '코드만 바꾸고 목표음 그대로');
});

console.log('펜타토닉');
test('코드에 맞춘 펜타: 메이저·마이너·m7♭5·프리지안 도미넌트·sus', () => {
  const { lines: L } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const p = (c) => L.pentaTones(TH.parseChord(c), KC).map((t) => t.name).join(' ');
  eq(p('Cmaj7'), 'C D E G A');
  eq(p('Dm7'), 'D F G A C');
  eq(p('G7'), 'G A B D E');
  eq(p('Bm7b5'), 'B D E F A');
  eq(p('E7'), 'E F G♯ B C', 'A7 → Dm7로 가는 E7은 프리지안 도미넌트라 ♭9·♭13');
  eq(p('Csus4'), 'C D F G A');
});

console.log('코드 점수 (harmony.js)');
{
  const { harmony: H, Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const KA = { pc: 9, mode: 'minor' };
  const it = (s, k = KC) => H.classify(TH.parseChord(s), k);
  // 4마디 프레이즈의 bar번째 마디(0부터) 1박에 한 마디짜리 코드. 목표음 없이 흐름·자리만 (검증 기준 1~4·6·11·12)
  const ctx = (k, prev, bar, x = {}) => Object.assign({
    key: k, prev: prev ? it(prev, k) : null, next: null, s: H.strength(bar), sNext: H.strength(bar + 1), sNext2: H.strength(bar + 2),
    lastBar: bar % 4 === 3, nextLastBar: (bar + 1) % 4 === 3,
  }, x);
  const sc = (ch, k, prev, bar, x) => H.rate(it(ch, k), ctx(k, prev, bar, x)).total;
  const best = (k, prev, bar, level) => H.vocab(k).filter((v) => v.level <= level)
    .map((v) => [v.chord.symbol, H.rate(v, ctx(k, prev, bar)).total]).sort((a, b) => b[1] - a[1]);
  test('어휘 4단계 (C 키): I·IV·V / 키 안 / 세컨더리 + 키 밖 ii / 대리', () => {
    const lv = (l) => H.vocab(KC).filter((v) => v.level === l).map((v) => v.chord.symbol).join(' ');
    eq(lv(0), 'Cmaj7 Fmaj7 G7');
    eq(lv(1), 'Dm7 Em7 Am7 Bm7♭5');
    eq(lv(2), 'A7 B7 C7 D7 E7 Em7♭5 F♯m7♭5 Gm7', '키 밖 ii는 A7·B7·C7 앞의 것만 (D7 앞 Am7, E7 앞 Bm7♭5는 키 안)');
    eq(lv(3), 'D♭7 E♭7 F7 G♭7 A♭7 B♭7');
  });
  test('곡의 코드를 어휘로 읽기: 3화음·6화음은 같은 자리의 4화음, 없는 건 other', () => {
    eq([it('G').keyV, it('D').kind, it('Am').kind, it('C6').tonic, it('G7sus4').keyV], [true, 'secondary', 'diatonic', true, true]);
    eq([it('F#dim7').kind, it('Fm6').kind, it('Bb7').kind], ['other', 'other', 'subV']);
  });
  test('기준 1: 앞이 G7이면 Cmaj7 > Am7 > Fmaj7 (해결 > 거짓마침 > 역행)', () => {
    for (let b = 0; b < 4; b++) ok(sc('Cmaj7', KC, 'G7', b) > sc('Am7', KC, 'G7', b) && sc('Am7', KC, 'G7', b) > sc('Fmaj7', KC, 'G7', b), `${b + 1}마디`);
  });
  test('기준 2: 앞이 Dm7이면 키 안 코드 가운데 G7이 가장 높다 (프레이즈 첫 마디 빼고)', () => {
    for (let b = 1; b < 4; b++) { const t = best(KC, 'Dm7', b, 1); ok(t[0][0] === 'G7' && t[0][1] > t[1][1], `${b + 1}마디 ${t.slice(0, 2)}`); }
  });
  test('기준 3: 앞이 A7이면 Dm7이 가장 높고, 첫 마디가 아니면 D7 > Cmaj7', () => {
    for (let b = 0; b < 4; b++) {
      const t = best(KC, 'A7', b, 3);
      ok(t[0][0] === 'Dm7', `${b + 1}마디 ${t.slice(0, 2)}`);
      if (b) ok(sc('D7', KC, 'A7', b) > sc('Cmaj7', KC, 'A7', b), `${b + 1}마디 D7 > Cmaj7`);
    }
  });
  test('기준 4: A7은 둘째·넷째 마디 > 셋째 마디 > 프레이즈 첫 마디', () => {
    const v = [0, 1, 2, 3].map((b) => sc('A7', KC, 'Cmaj7', b));
    ok(v[1] > v[2] && v[3] > v[2] && v[2] > v[0], v.join(' '));
  });
  test('기준 6: 곡의 첫 칸에서는 Cmaj7이 가장 높다', () => {
    eq(best(KC, null, 0, 3)[0][0], 'Cmaj7');
  });
  test('기준 7: 단계를 올리면 후보가 늘기만 한다 (I·IV·V 단계는 I·IV·V만)', () => {
    for (let pc = 0; pc < 12; pc++) {
      const at = (l) => H.candidates(pc, KC).filter((x) => x.level <= l).map((x) => x.chord.ascii);
      ok(at(0).every((a) => ['Cmaj7', 'Fmaj7', 'G7'].includes(a)), `음 ${pc}`);
      for (let l = 1; l < 4; l++) ok(at(l - 1).every((a) => at(l).includes(a)), `음 ${pc} 단계 ${l}`);
    }
  });
  test('기준 11: 가운데 칸을 바꿀 때 뒤가 Dm7이면 A7·E♭7이 뒤가 Cmaj7일 때보다 높다', () => {
    for (const ch of ['A7', 'Eb7']) for (const b of [1, 3]) {
      ok(sc(ch, KC, 'Cmaj7', b, { next: it('Dm7') }) > sc(ch, KC, 'Cmaj7', b, { next: it('Cmaj7') }), `${ch} ${b + 1}마디`);
    }
  });
  test('기준 12: A 마이너에서도 (Bm7♭5 다음 E7, E7 다음 Am7 > Fmaj7 > Dm7)', () => {
    for (let b = 0; b < 4; b++) {
      if (b) { const t = best(KA, 'Bm7b5', b, 1); ok(t[0][0] === 'E7' && t[0][1] > t[1][1], `${b + 1}마디 ${t.slice(0, 2)}`); }
      ok(sc('Am7', KA, 'E7', b) > sc('Fmaj7', KA, 'E7', b) && sc('Fmaj7', KA, 'E7', b) > sc('Dm7', KA, 'E7', b), `${b + 1}마디`);
    }
  });
  test('목표음 역할과 색: 같은 자리면 3도(가이드톤) > 근음, G7 다음 E는 Cmaj7 연두·A7 보라', () => {
    const c = (pc) => H.candidates(pc, KC);
    const one = (pc, sym) => c(pc).find((x) => x.chord.symbol === sym);
    const x = ctx(KC, 'Cmaj7', 1);
    ok(H.rate(one(1, 'A7'), x).total > H.rate(one(9, 'A7'), x).total, 'C♯(3) > A(R)');
    const y = ctx(KC, 'G7', 2);
    eq([H.rate(one(4, 'Cmaj7'), y).tier, H.rate(one(4, 'A7'), y).tier], ['common', 'rare']);
    ok(H.rate(one(4, 'Cmaj7'), y).reasons[0] === 'G7의 해결', H.rate(one(4, 'Cmaj7'), y).reasons.join(' / '));
  });
  test('백도어: B♭7 다음 Cmaj7은 풀린 것으로 (SubV/vi로만 읽어 감점하지 않는다)', () => {
    eq(H.flow(it('Bb7'), it('Cmaj7'), KC)[0], [H.W.resolve, 'B♭7에서 백도어로 I']);
    eq(H.flow(it('Bb7'), it('Am7'), KC)[0][0], H.W.resolve, 'SubV/vi로도 풀린다');
  });
  test('기준 13: 같은 입력이면 같은 결과 · 곡에서 상황 읽기 (끝 자리, 가운데 칸)', () => {
    const g = new Song({ key: KC });
    g.appendChord(TH.parseChord('Cmaj7'), { string: 2, fret: 1 });
    g.appendChord(TH.parseChord('A7'), { string: 2, fret: 2 });
    g.appendChord(TH.parseChord('Dm7'), { string: 2, fret: 3 });
    const end = H.context(g, g.length);
    eq([end.prev.chord.symbol, end.next, end.s, end.sNext], ['Dm7', null, 1, 3], '끝 자리 = 4마디째');
    const mid = H.context(g, 1);
    eq([mid.prev.chord.symbol, mid.next.chord.symbol, mid.s, mid.sNext, mid.nextTone.degree], ['Cmaj7', 'Dm7', 1, 2, 'R']);
    const a7 = H.candidates(1, KC).find((x) => x.chord.symbol === 'A7');
    eq(H.rate(a7, mid), H.rate(a7, mid));
  });
}

console.log('진행 전체 · 세트 (harmony.js)');
{
  const { harmony: H, Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const song = (syms) => { const g = new Song({ key: KC }); syms.forEach((c) => g.appendChord(TH.parseChord(c), null)); return g; };
  const ranked = (g, lv = 2) => { const ctx = H.context(g, g.length); return H.vocab(KC).filter((v) => v.level <= lv).map((v) => [v.chord.symbol, H.rate(v, ctx)]).sort((a, b) => b[1].total - a[1].total); };
  const rowsOf = (pcs, g, level) => H.progressions(pcs, g, { level }).rows.map((r) => r.chords.map((c) => c.chord.symbol).join(' '));
  test('같은 왕복을 또 하면 감점: C G C 다음의 G7에 이유가 붙고, C G C G C 다음엔 G7이 연두에서 내려온다', () => {
    const r4 = ranked(song(['Cmaj7', 'G7', 'Cmaj7']));
    const g7 = r4.find((x) => x[0] === 'G7')[1];
    ok(g7.reasons.some((t) => /같은 왕복/.test(t)), g7.reasons.join(' / '));
    const r6 = ranked(song(['Cmaj7', 'G7', 'Cmaj7', 'G7', 'Cmaj7']));
    eq(r6[0][0], 'Fmaj7', '6마디 1등');
    eq([r6[0][1].tier, r6.find((x) => x[0] === 'G7')[1].tier], ['common', 'plain']);
  });
  test('프레이즈 흐름: 둘째 마디에 서브도미넌트가 아직 없으면 IV·ii 가산, 이미 있으면 없음', () => {
    const r = ranked(song(['Cmaj7'])).find((x) => x[0] === 'Fmaj7')[1];
    ok(r.reasons.includes('프레이즈에 아직 서브도미넌트가 없음'), r.reasons.join(' / '));
    const q = ranked(song(['Dm7', 'Cmaj7'])).find((x) => x[0] === 'Fmaj7')[1];
    ok(!q.reasons.includes('프레이즈에 아직 서브도미넌트가 없음'), q.reasons.join(' / '));
  });
  test('기준 8: 빈 곡에 F · F · E → Dm7 G7 Cmaj7이 위 3줄 안 (키 안 단계 이상)', () => {
    for (const lv of [1, 2, 3]) { const rows = rowsOf([5, 5, 4], new Song({ key: KC }), lv); ok(rows.slice(0, 3).includes('Dm7 G7 Cmaj7'), `단계 ${lv}: ${rows.slice(0, 3).join(' / ')}`); }
  });
  test('기준 9: Cmaj7 다음에 C♯ · D → A7 Dm7이 위 3줄 안 (세컨더리 단계 이상)', () => {
    for (const lv of [2, 3]) { const rows = rowsOf([1, 2], song(['Cmaj7']), lv); ok(rows.slice(0, 3).includes('A7 Dm7'), `단계 ${lv}: ${rows.slice(0, 3).join(' / ')}`); }
  });
  test('기준 10: 세트의 마지막 칸이 도미넌트여도 풀리지 않음 감점이 없다', () => {
    const res = H.progressions([5, 11], new Song({ key: KC }), { level: 3 });
    res.rows.forEach((r) => ok(!r.rates[r.rates.length - 1].parts.some((p) => /풀리지 않음/.test(p[1])) || !r.chords[0].dom, r.chords.map((c) => c.chord.symbol).join(' ')));
  });
  test('세트: 줄은 서로 절반 이상 다르고, 같은 입력이면 같은 결과, 음 넷 대리까지도 빠르다', () => {
    const g = new Song({ key: KC });
    const a = H.progressions([5, 5, 4, 0], g, { level: 3 });
    const b = H.progressions([5, 5, 4, 0], g, { level: 3 });
    eq(a.rows.map((r) => r.score), b.rows.map((r) => r.score));
    eq(a.rows.length, 8);
    a.rows.forEach((x, i) => a.rows.slice(0, i).forEach((y) => ok(x.chords.filter((c, q) => c.chord.ascii !== y.chords[q].chord.ascii).length >= 2, '두 칸 이상 다름')));
    const t0 = Date.now(); H.progressions([4, 1, 2, 11], song(['Cmaj7']), { level: 3 }); ok(Date.now() - t0 < 1500, `${Date.now() - t0}ms`);
    const none = H.progressions([6], new Song({ key: KC }), { level: 0 });
    eq([none.rows.length, none.empty], [0, 0], 'I·IV·V 단계에 F♯이 들어가는 코드는 없다');
  });
  test('세트로 붙이기: 여러 마디를 목표음과 같이, 되돌리기 한 번에', () => {
    const g = song(['Cmaj7']);
    ok(g.appendChords([{ chord: TH.parseChord('Dm7'), target: { string: 1, fret: 1 } }, { chord: TH.parseChord('G7'), target: { string: 1, fret: 1 } }]));
    eq([g.toText().trim(), g.view(2).target.pc, g.curIndex], ['| Cmaj7 | Dm7 | G7 |', 5, 3]);
    ok(g.undo());
    eq(g.toText().trim(), '| Cmaj7 |');
  });
}

console.log('코드 점수 다듬기 (2026-12-01): 키 안 흐름 표 · 반복 감점');
{
  const { harmony: H, Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const KA = { pc: 9, mode: 'minor' };
  const it = (x, k = KC) => H.classify(TH.parseChord(x), k);
  const mk = (syms, k = KC) => { const g = new Song({ key: k }); syms.forEach((c) => g.appendChord(TH.parseChord(c), null)); return g; };
  const ranked = (g, lv = 2) => { const ctx = H.context(g, g.length); return H.vocab(g.key).filter((v) => v.level <= lv).map((v) => [v.chord.symbol, H.rate(v, ctx)]).sort((a, b) => b[1].total - a[1].total); };
  const chordOf = (k, symbol) => H.vocab(k).find((v) => v.chord.symbol === symbol).chord;
  const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  test('V 다음: 거짓마침 Am7(vi)이 Em7(iii)보다 높다 (예전에는 3도 아래 가산이 겹쳐 Em7이 연두였다)', () => {
    for (const pre of [['Dm7', 'G7'], ['Cmaj7', 'G7'], ['Cmaj7', 'Am7', 'Dm7', 'G7']]) {
      const r = ranked(mk(pre));
      const at = (x) => r.findIndex((y) => y[0] === x);
      ok(at('Cmaj7') === 0 && at('Am7') < at('Em7'), pre.join(' ') + ': ' + r.slice(0, 4).map((x) => x[0]).join(' '));
      ok(r.find((y) => y[0] === 'Em7')[1].tier !== 'common', 'Em7은 연두가 아니다');
    }
  });
  test('키 안 흐름 표: iii → vi(5도 아래)는 연두, vii → I은 이끎음, ii → I은 변격 마침이 아니다, IV → I은 변격, A 마이너 ♭VII → i', () => {
    const em = ranked(mk(['Em7'])).find((y) => y[0] === 'Am7')[1];
    eq(em.tier, 'common', em.reasons.join(' / '));
    ok(H.flow(it('Bm7b5'), it('Cmaj7'), KC).some((p) => /이끎음/.test(p[1])), 'vii → I');
    ok(!H.flow(it('Dm7'), it('Cmaj7'), KC).some((p) => /변격/.test(p[1])), 'ii → I');
    ok(H.flow(it('Fmaj7'), it('Cmaj7'), KC).some((p) => /변격/.test(p[1])), 'IV → I');
    ok(H.flow(it('G7', KA), it('Am7', KA), KA).some((p) => /♭VII → i/.test(p[1])), 'A 마이너 ♭VII → i');
  });
  test('1등만 따라 16마디: 두 코드 왕복(A–B–A–B)도, 앞 프레이즈 그대로 되풀이도 없다 · 코드 5개 이상 (C 메이저·A 마이너)', () => {
    for (const k of [KC, KA]) {
      const g = new Song({ key: k });
      while (g.length < 16) g.appendChord(chordOf(k, ranked(g)[0][0]), null);
      const cs = g.toSlots().map((x) => x.chord.ascii);
      const line = k.mode + ': ' + cs.join(' ');
      for (let i = 3; i < cs.length; i++) ok(!(cs[i] === cs[i - 2] && cs[i - 1] === cs[i - 3] && cs[i] !== cs[i - 1]), i + ' ' + line);
      for (let p = 4; p < 16; p += 4) ok(cs.slice(p, p + 4).join() !== cs.slice(p - 4, p).join(), '프레이즈 ' + (p / 4 + 1) + ' ' + line);
      ok(new Set(cs).size >= 5, line);
    }
  });
  test('연두만 골라 16마디 (보이는 6개 가운데 무작위, 200곡): 연두가 없는 자리는 1% 아래, A–B–A–B는 곡당 0.5번 아래, 곡당 코드 5.2개 이상', () => {
    let steps = 0, none = 0, abab = 0, distinct = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rng = rngOf(seed);
      const g = new Song({ key: KC });
      while (g.length < 16) {
        const shown = ranked(g).slice(0, 6);
        const green = shown.filter((x) => x[1].tier === 'common');
        steps++;
        if (!green.length) none++;
        const pool = green.length ? green : shown.slice(0, 1);
        g.appendChord(chordOf(KC, pool[Math.floor(rng() * pool.length)][0]), null);
      }
      const cs = g.toSlots().map((x) => x.chord.ascii);
      for (let i = 3; i < cs.length; i++) if (cs[i] === cs[i - 2] && cs[i - 1] === cs[i - 3] && cs[i] !== cs[i - 1]) abab++;
      distinct += new Set(cs).size;
    }
    ok(none / steps < 0.01, '연두 없음 ' + none + '/' + steps);
    ok(abab / 200 < 0.5, 'A–B–A–B ' + abab);
    ok(distinct / 200 >= 5.2, '곡당 다른 코드 ' + distinct / 200);
  });
  test('이유에 가감 기호: C G C 다음 G7은 − 같은 왕복, Dm7 G7 다음 Cmaj7은 + G7의 해결, 빈 곡 첫 칸은 앞 코드가 없다고 적는다', () => {
    const g7 = ranked(mk(['Cmaj7', 'G7', 'Cmaj7'])).find((y) => y[0] === 'G7')[1];
    ok(g7.signed.some((x) => x.v < 0 && /같은 왕복/.test(x.t)), JSON.stringify(g7.signed));
    const c = ranked(mk(['Dm7', 'G7'])).find((y) => y[0] === 'Cmaj7')[1];
    ok(c.signed[0].v > 0 && c.signed[0].t === 'G7의 해결', JSON.stringify(c.signed));
    const first = ranked(new Song({ key: KC })).find((y) => y[0] === 'Dm7')[1];
    ok(/첫 코드/.test(first.reasons[0]), first.reasons.join(' / '));
  });
  test('앞 프레이즈를 그대로 되풀이하면 감점 (둘째 칸부터, 셋 앞 프레이즈까지)', () => {
    const r = ranked(mk(['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7'])).find((y) => y[0] === 'Am7')[1];
    ok(r.parts.some((p) => /프레이즈를 그대로 되풀이/.test(p[1])), JSON.stringify(r.parts));
    const q = ranked(mk(['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'Dm7', 'G7', 'Cmaj7'])).find((y) => y[0] === 'Am7')[1];
    ok(q.parts.some((p) => /2프레이즈 앞/.test(p[1])), JSON.stringify(q.parts));
  });
  test('같은 코드를 이어 가면(V를 두 마디) 자리 가산을 다시 주지 않는다', () => {
    const r = ranked(mk(['Cmaj7', 'Dm7', 'G7'])).find((y) => y[0] === 'G7')[1];
    ok(!r.parts.some((p) => /약한 자리|반마침/.test(p[1])), JSON.stringify(r.parts));
  });
}

console.log('한 마디에 두 음 · 풀리지 않은 도미넌트');
{
  const { harmony: H, Song } = globalThis.TT;
  const KC = { pc: 0, mode: 'major' };
  const song = (syms) => { const g = new Song({ key: KC }); syms.forEach((c) => g.appendChord(TH.parseChord(c), null)); return g; };
  test('기준 5: 한 마디를 2·2로 나누면 Dm7 G7 순서가 G7 Dm7 순서보다 높다 (마디 1~4)', () => {
    for (let b = 0; b < 4; b++) {
      const g = song(['Cmaj7', 'Cmaj7', 'Cmaj7', 'Cmaj7'].slice(0, b));
      const all = H.progressions([5, 5], g, { level: 1, beats: [2, 2], keepAll: true }).all;
      const sc = (a, c) => all.find((r) => r.chords[0].chord.symbol === a && r.chords[1].chord.symbol === c).score;
      ok(sc('Dm7', 'G7') > sc('G7', 'Dm7'), `${b + 1}마디 ${sc('Dm7', 'G7')} > ${sc('G7', 'Dm7')}`);
    }
  });
  test('2·2 다음 마디: F · F · E를 F·F 한 마디 + E 한 마디로 → Dm7 G7 | Cmaj7이 1등', () => {
    const res = H.progressions([5, 5, 4], song(['Cmaj7']), { level: 2, beats: [2, 2, 4] });
    eq(res.rows[0].chords.map((c) => c.chord.symbol).join(' '), 'Dm7 G7 Cmaj7');
    eq(res.beats, [2, 2, 4]);
  });
  test('박 수를 받아 붙이기: 2·2는 한 마디에 두 칸, 4박을 못 채우면 붙이지 않는다', () => {
    const g = song(['Cmaj7']);
    const c = (s) => TH.parseChord(s);
    ok(!g.appendChords([{ chord: c('Dm7'), beats: 2 }]), '2박만으로는 마디가 안 찬다');
    ok(g.appendChords([{ chord: c('Dm7'), beats: 2 }, { chord: c('G7'), beats: 2 }, { chord: c('Cmaj7') }]));
    eq(g.toText().trim(), '| Cmaj7 | Dm7 G7 | Cmaj7 |');
    eq(g.bars.map((b) => b.map((x) => x.beats).join('·')).join(' '), '4 2·2 4');
  });
  test('풀리지 않은 도미넌트: A7 → Cmaj7은 표시, A7 → Dm7·A7 → D7·B♭7 → Cmaj7(백도어)·키의 V7은 표시 없음', () => {
    eq(H.unresolved(song(['A7', 'Cmaj7'])).map((x) => x.i), [0]);
    eq(H.unresolved(song(['A7', 'Dm7', 'A7', 'D7', 'G7', 'Am7', 'Bb7', 'Cmaj7'])).map((x) => x.i), []);
    eq(H.unresolved(song(['E7', 'E7', 'Fmaj7'])).map((x) => x.i), [1], '같은 코드를 이어 가는 건 아직 안 끝난 것');
  });
}

console.log('반주 밴드: 워킹 베이스 (band.js)');
{
  const { band: B, lines: L, presets: P } = globalThis.TT;
  const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pcm = (m) => ((m % 12) + 12) % 12;
  const run = (id, seed, mode = 'walk', loops = 2) => {
    const p = P.byId(id);
    const slots = TH.parseProgression(p.text).slots;
    const keys = L.localKeys(slots.map((s) => s.chord), p.key);
    const rng = rngOf(seed);
    let prev = null;
    const out = [];
    for (let n = 0; n < loops; n++) slots.forEach((s, i) => {
      const next = slots[(i + 1) % slots.length].chord;
      const r = B.walkLine({ chord: s.chord, beats: s.beats, next, key: keys[i], mode, prev, rng });
      out.push({ s, key: keys[i], next, notes: r.notes });
      prev = r.last;
    });
    return out;
  };
  const IDS = ['jazz-blues', 'ii-v-i', 'rhythm-changes', 'blues-basic'];
  test('완성 기준 1~4: 첫 박 근음 · 4박 접근음 · 음역과 도약 · 1·3박은 코드톤이나 스케일 음 (진행 4개 × 난수 20개)', () => {
    IDS.forEach((id) => { for (let seed = 1; seed <= 20; seed++) {
      const r = run(id, seed);
      let last = null;
      r.forEach((x, n) => {
        const ns = x.notes;
        const bp = x.s.chord.bass ? TH.pcOf(x.s.chord.bass) : x.s.chord.rootPc;
        ok(pcm(ns[0].midi) === bp, `${id} ${x.s.chord.symbol} 첫 박 ${ns[0].midi}`);
        ns.forEach((q) => {
          ok(q.midi >= B.LO && q.midi <= B.HI, `${id} 음역 ${q.midi}`);
          ok(last == null || Math.abs(q.midi - last) <= 12, `${id} 도약 ${last}→${q.midi}`);
          if (q.beat === 0 || q.beat === 2) { const t = L.toneOf(x.s.chord, pcm(q.midi), x.key); ok(t && t.kind !== 'out', `${id} ${x.s.chord.symbol} ${q.beat + 1}박 ${q.midi}`); }
          last = q.midi;
        });
        if (x.s.beats === 4 && r[n + 1]) {
          const d = Math.abs(ns[3].midi - r[n + 1].notes[0].midi);
          const np = x.next.bass ? TH.pcOf(x.next.bass) : x.next.rootPc;
          ok((d >= 1 && d <= 2) || pcm(ns[3].midi - np) === 7, `${id} ${x.s.chord.symbol} 4박 ${ns[3].midi} → ${r[n + 1].notes[0].midi}`);
        }
      });
    } });
  });
  test('완성 기준 5: 같은 난수면 같은 라인, 다르면 30% 넘게 다르다 · 투필은 2분음표', () => {
    const m = (seed) => run('jazz-blues', seed).flatMap((x) => x.notes.map((q) => q.midi));
    eq(m(7), m(7));
    const a = m(7), b = m(8);
    ok(a.filter((x, i) => x !== b[i]).length / a.length > 0.3, '다른 비율');
    const two = run('ii-v-i', 3, 'two', 1);
    ok(two.every((x) => x.notes.every((q) => q.beat === 0 || q.beat === 2)), '투필은 1·3박');
  });
  /* 12-10: 워킹을 다시 썼다. 예전에는 4박(접근음)을 먼저 뽑고 2 · 3박을 그 둘레에서 따로 골라서 방향 없이 맴돌거나 크게 뛰었다
   *  (사용자: "기본 블루스 12에 들어가는 베이스는 준수했어. 재즈가 들어가면 아주 바보야"). 이제 근음에서 다음 근음까지를 한 줄로 잇는다.
   *  접근음 갈래와 음역은 실제 베이스(Weimar Jazz Database, 스윙 솔로 335개의 박마다 적힌 베이스 음)에 맞췄다 */
  test('워킹(12-10 다시 씀): 줄이 방향을 갖고 이어진다(방향을 바꾸는 걸음 45%↓) · 한 칸 걸음이 절반 · 접근음 갈래가 실제 베이스와 비슷 · 반음 경과음은 가던 쪽으로 반음 풀림 · 음역의 가운데가 F2 둘레', () => {
    let turn = 0, pairs = 0, steps = 0, small = 0, osc = 0, quad = 0;
    const into = { below: 0, above: 0, fifth: 0, wAbove: 0, wBelow: 0 };
    const pit = [];
    ['jazz-blues', 'ii-v-i', 'rhythm-changes', 'turn-vi7'].forEach((id) => { for (let seed = 1; seed <= 20; seed++) {
      const flat = [];
      run(id, seed).forEach((x) => x.notes.forEach((q, i) => flat.push({ m: q.midi, first: i === 0, last: i === x.notes.length - 1, x, out: (() => { const tn = L.toneOf(x.s.chord, pcm(q.midi), x.key); return !tn || tn.kind === 'out'; })() })));
      flat.forEach((n, i) => {
        pit.push(n.m);
        const p = flat[i - 1];
        if (!p) return;
        const d = n.m - p.m;
        steps++;
        if (Math.abs(d) <= 2) small++;
        const bp = (ch) => (ch.bass ? TH.pcOf(ch.bass) : ch.rootPc);
        if (n.first && bp(p.x.s.chord) !== bp(n.x.s.chord)) into[d === 1 ? 'below' : d === -1 ? 'above' : d === -2 ? 'wAbove' : d === 2 ? 'wBelow' : 'fifth']++;
        const pp = flat[i - 2];
        if (pp && d && p.m - pp.m) { pairs++; if (Math.sign(d) !== Math.sign(p.m - pp.m)) turn++; }
        if (pp && flat[i - 3]) { quad++; if (n.m === pp.m && p.m === flat[i - 3].m) osc++; }
        // 스케일 밖 음(p): 한 칸으로 들어와 반음으로 나간다. 칸 가운데의 것은 가던 쪽 그대로 (경과음)
        if (p.out) {
          ok(!p.first && Math.abs(d) === 1, `${id} ${p.x.s.chord.symbol}: 스케일 밖 음 ${p.m} → ${n.m}`);
          ok(pp && Math.abs(p.m - pp.m) <= 2, `${id} ${p.x.s.chord.symbol}: 스케일 밖 음으로 들어온 걸음 ${pp && pp.m} → ${p.m}`);
          if (!p.last) ok(Math.sign(d) === Math.sign(p.m - pp.m), `${id} ${p.x.s.chord.symbol}: 경과음이 되돌아간다 ${pp.m} ${p.m} ${n.m}`);
        }
      });
    } });
    const pctOf = (a, b) => (100 * a) / b;
    ok(pctOf(turn, pairs) <= 45, `방향을 바꾸는 걸음 ${pctOf(turn, pairs).toFixed(1)}% (예전 52%)`);
    ok(pctOf(small, steps) >= 45, `한 칸 걸음 ${pctOf(small, steps).toFixed(1)}%`);
    ok(pctOf(osc, quad) <= 3, `두 음을 왔다 갔다 ${pctOf(osc, quad).toFixed(1)}%`);
    const n = Object.values(into).reduce((a, b) => a + b, 0);
    // 실제: 5도에서 27% · 반음 아래 26% · 반음 위 26% · 온음 위 15% · 온음 아래 5%
    ok(pctOf(into.fifth, n) >= 14 && pctOf(into.fifth, n) <= 40 && pctOf(into.below, n) >= 15 && pctOf(into.below, n) <= 38 && pctOf(into.above, n) >= 13 && pctOf(into.above, n) <= 36 && pctOf(into.wBelow, n) <= 14 && into.wAbove > into.wBelow,
      `접근음: 5도 ${pctOf(into.fifth, n).toFixed(0)}% · 반음 아래 ${pctOf(into.below, n).toFixed(0)}% · 반음 위 ${pctOf(into.above, n).toFixed(0)}% · 온음 위 ${pctOf(into.wAbove, n).toFixed(0)}% · 온음 아래 ${pctOf(into.wBelow, n).toFixed(0)}%`);
    pit.sort((a, b) => a - b);
    const q = (x) => pit[Math.floor(pit.length * x)];
    // 실제: 5% B1(35) · 가운데 F#2(42) · 95% C#3(49)
    ok(q(0.5) >= 40 && q(0.5) <= 45 && q(0.05) >= 33, `음역: 5% ${q(0.05)} · 가운데 ${q(0.5)} · 95% ${q(0.95)}`);
  });
  test('연주 방식: 단순은 늘 단순, 드럼 따라면 패턴마다 (스윙·하이햇 워킹, 투필, 셔플, 발라드, 보사, 8비트, 펑크), 내 패턴은 스윙이면 워킹 아니면 8비트', () => {
    eq(['swing', 'shuffle', 'hat24', 'two', 'bossa', 'rock8', 'ballad', 'funk16'].map((d) => B.bassMode('auto', d)), ['walk', 'shuffle', 'walk', 'two', 'bossa', 'rock8', 'ballad', 'funk16']);
    eq([B.bassMode('simple', 'swing'), B.bassMode('auto', 'mine:x', 'swing'), B.bassMode('auto', 'custom', 'straight')], ['simple', 'walk', 'rock8']);
  });

  // ---- 4·5·6단계 (bassLine) ----
  const SW = { walk: 0.64, two: 0.64, ballad: 0.62, shuffle: 0.67, bossa: 0.5, rock8: 0.5, funk16: 0.5 };
  const NEW = ['ballad', 'bossa', 'rock8', 'funk16', 'shuffle'];
  const PROGS = ['ii-v-i', 'jazz-blues', 'blues-basic', 'pop-1645', 'bossa', 'rhythm-changes', 'cliche-minor', 'turn-dim', 'ii-v-12keys'];
  // 진행을 한 스타일로 loops바퀴. fillEvery 마디마다 필인, tgt(i) = 칸 i 목표음 MIDI, noNext = 다음 칸 목표음은 넘기지 않기, end = 마지막 칸이 곡 끝
  const play = (id, seed, style, { loops = 2, fillEvery = 0, tgt = null, noNext = false, end = false } = {}) => {
    const p = P.byId(id);
    const slots = TH.parseProgression(p.text).slots;
    const keys = L.localKeys(slots.map((s) => s.chord), p.key);
    const rng = rngOf(seed);
    let prev = null, state = null, beat = 0;
    const out = [];
    const total = loops * slots.length;
    for (let n = 0; n < total; n++) {
      const i = n % slots.length, s = slots[i];
      const next = end && n === total - 1 ? null : slots[(i + 1) % slots.length].chord;
      const bar = Math.floor(beat / 4);
      const fill = !!fillEvery && (beat + s.beats) % 4 === 0 && (bar + 1) % fillEvery === 0 && next != null;
      const target = tgt ? tgt(i, s) : null;
      const nextTarget = tgt && next && !noNext ? tgt((i + 1) % slots.length, slots[(i + 1) % slots.length]) : null;
      const r = B.bassLine({ style, chord: s.chord, beats: s.beats, next, key: keys[i], prev, state, rng, swing: SW[style], fill, target, nextTarget });
      out.push({ s, key: keys[i], next, notes: r.notes, fill, fillFrom: r.fillFrom, target, nextTarget });
      prev = r.last; state = r.state; beat += s.beats;
    }
    return out;
  };
  // 모든 스타일의 규칙: 첫 박 근음(C/E면 E) · 음역 · 한 옥타브 이내 · 칸 안·겹침 없음 · 0·2박은 코드톤이나 스케일 음(칸 마지막 박 빼고)
  //  strict면 스케일 밖 음은 다음 음으로 반음·온음 안에서 풀린다(칸 마지막 음은 다음 근음의 5도 접근도 된다)
  const rules = (r, label, strict) => {
    let last = null;
    r.forEach((x, n) => {
      const ns = x.notes, bp = x.s.chord.bass ? TH.pcOf(x.s.chord.bass) : x.s.chord.rootPc;
      ok(ns.length >= 1 && ns[0].beat === 0 && pcm(ns[0].midi) === bp, `${label} ${x.s.chord.symbol} 첫 박 근음 ${ns.length && ns[0].midi}`);
      ns.forEach((q, j) => {
        ok(q.midi >= B.LO && q.midi <= B.HI, `${label} 음역 ${q.midi}`);
        ok(last == null || Math.abs(q.midi - last) <= 12, `${label} ${x.s.chord.symbol} 도약 ${last}→${q.midi}`);
        ok(q.beat >= 0 && q.dur > 0 && q.beat + q.dur <= x.s.beats + 1e-9, `${label} ${x.s.chord.symbol} 칸 안 ${q.beat}+${q.dur}`);
        if (j + 1 < ns.length) ok(q.beat + q.dur <= ns[j + 1].beat + 1e-9, `${label} 겹침 ${q.beat}`);
        const t = L.toneOf(x.s.chord, pcm(q.midi), x.key);
        const strong = (Math.abs(q.beat) < 1e-9 || Math.abs(q.beat - 2) < 1e-9) && q.beat < x.s.beats - 1;
        if (strong) ok(t && t.kind !== 'out', `${label} ${x.s.chord.symbol} ${q.beat}박 ${q.midi}`);
        if (strict && (!t || t.kind === 'out')) {
          const isLast = j === ns.length - 1;
          const nx = !isLast ? ns[j + 1].midi : r[n + 1] ? r[n + 1].notes[0].midi : null;
          ok(nx == null || Math.abs(nx - q.midi) <= 2 || (isLast && pcm(q.midi - nx) === 7), `${label} ${x.s.chord.symbol} 밖 음 ${q.midi} → ${nx}`);
        }
        last = q.midi;
      });
    });
  };
  test('6단계 스타일 규칙: 발라드·보사·8비트·펑크·셔플 + 워킹·투필 (진행 9개 × 난수 12개)', () => {
    NEW.concat(['walk', 'two']).forEach((st) => PROGS.forEach((id) => { for (let seed = 1; seed <= 12; seed++) rules(play(id, seed, st), `${st} ${id} ${seed}`, true); }));
  });
  test('스타일 리듬: 8비트는 8분, 펑크는 16분, 보사는 1·2&·3·4&, 셔플 부기는 스윙 8분 두 번씩(오름·내림 번갈아), 발라드는 2분음표 위주', () => {
    const pos = (st, id, seed) => play(id, seed, st).flatMap((x) => x.notes.map((q) => q.beat));
    for (let seed = 1; seed <= 8; seed++) {
      ok(pos('rock8', 'pop-1645', seed).every((b) => Math.abs(b * 2 - Math.round(b * 2)) < 1e-9), '8비트 8분');
      ok(pos('funk16', 'pop-1645', seed).every((b) => Math.abs(b * 4 - Math.round(b * 4)) < 1e-9), '펑크 16분');
      ok(pos('bossa', 'bossa', seed).every((b) => [0, 1.5, 2, 3.5].some((x) => Math.abs(b % 4 - x) < 1e-9) || b === 0), '보사 자리');
      const r = play('blues-basic', seed, 'shuffle');
      const boogie = r.filter((x) => x.notes.length >= 7 && x.notes.some((q) => Math.abs(q.beat % 1 - 0.67) < 1e-9));
      ok(boogie.length >= r.length * 0.4, `부기 ${boogie.length}/${r.length}`);
      r.forEach((x, n) => {
        const y = r[n + 1];
        if (!y || !boogie.includes(x) || !boogie.includes(y) || x.s.chord.symbol !== y.s.chord.symbol) return;
        ok(Math.sign(x.notes[2].midi - x.notes[0].midi) !== Math.sign(y.notes[2].midi - y.notes[0].midi), `오름·내림 번갈아 ${x.s.chord.symbol}`);
      });
      const bal = play('ii-v-i', seed, 'ballad');
      ok(bal.every((x) => x.notes.length <= 3 && x.notes[0].dur >= 1.8 || x.s.beats < 4), '발라드 1박 2분음표');
    }
  });
  test('4단계 프레이즈 필: 필인 마디 끝 칸은 다음 첫 음으로 올라간다 (런은 오름, 마지막 음은 다음 첫 음의 1~3반음 아래) · 다음 칸 1박 근음 · 거의 모든 필 칸에서 친다', () => {
    let n = 0, done = 0;
    NEW.concat(['walk', 'two']).forEach((st) => ['ii-v-i', 'jazz-blues', 'pop-1645', 'bossa', 'blues-basic'].forEach((id) => { for (let seed = 1; seed <= 8; seed++) {
      const r = play(id, seed, st, { fillEvery: 4 });
      rules(r, `${st} ${id} ${seed} 필`, true);
      r.forEach((x, i) => {
        if (!x.fill || !r[i + 1]) return;
        n++;
        if (x.fillFrom == null) return;
        done++;
        const run = x.notes.filter((q) => q.beat >= x.fillFrom - 1e-9).map((q) => q.midi), z = run[run.length - 1], nx = r[i + 1].notes[0].midi;
        ok(run.every((m, j) => j === 0 || m > run[j - 1]), `${st} ${id} ${seed} ${x.s.chord.symbol} 필 런 오름 ${run}`);
        ok(nx - z >= 1 && nx - z <= 3, `${st} ${id} ${seed} ${x.s.chord.symbol} 필 ${z} → ${nx}`);
      });
    } }));
    ok(n > 100 && done / n > 0.95, `필 칸 ${done}/${n}`);
  });
  test("'한 번' 끝: 마지막 칸은 근음 하나를 칸 끝까지", () => {
    NEW.concat(['walk', 'two']).forEach((st) => {
      const r = play('ii-v-i', 3, st, { loops: 1, end: true });
      const x = r[r.length - 1];
      eq(x.notes.length, 1);
      ok(pcm(x.notes[0].midi) === x.s.chord.rootPc && x.notes[0].dur === x.s.beats, `${st} 끝 ${x.notes[0].dur}`);
    });
  });
  test('5단계 목표음 반응(베이스): 목표음 칸에서 첫 음 뒤에 목표음과 같은 음높이가 없다 · 1박은 근음 · 다음 칸이 목표음 칸이면 마지막 음은 0.5박 이하', () => {
    // 목표음을 그 칸 근음(E2~D3 안)으로: 근음 페달이 많은 8비트·보사·펑크에서 가장 많이 부딪친다
    const rootT = (i, s) => { const m = 40 + pcm(s.chord.rootPc - 4); return m <= B.HI ? m : null; };
    const fifthT = (i, s) => { const f = s.chord.tones.find((t) => t.role === 'fifth') || s.chord.tones[0]; const m = 40 + pcm(f.pc - 4); return m <= B.HI ? m : null; };
    let hit = 0;
    NEW.concat(['walk', 'two']).forEach((st) => PROGS.forEach((id) => [rootT, fifthT].forEach((tg) => { for (let seed = 1; seed <= 6; seed++) {
      const r = play(id, seed, st, { tgt: tg, fillEvery: 4 });
      rules(r, `${st} ${id} ${seed} 반응`, true);
      r.forEach((x) => {
        if (x.target != null) x.notes.forEach((q, j) => { if (j > 0) ok(q.midi !== x.target, `${st} ${id} ${seed} ${x.s.chord.symbol} ${q.beat}박이 목표음 ${x.target}`); });
        const q = x.notes[x.notes.length - 1];
        if (x.nextTarget != null && x.notes.length > 1 && q.beat >= x.s.beats - 1) { ok(q.dur <= 0.5 + 1e-9, `${st} 앞 음 길이 ${q.dur}`); hit++; }
      });
    } })));
    ok(hit > 200, `짧게 끊은 칸 ${hit}`);
  });
  test('반응: 목표음이 베이스 음역 밖이고 다음 칸 목표음도 없으면 반응 끈 것과 같은 라인 · 움직임 0.5의 워킹은 walkLine 그대로', () => {
    NEW.concat(['walk', 'two']).forEach((st) => { for (let seed = 1; seed <= 6; seed++) {
      const m = (o) => JSON.stringify(play('jazz-blues', seed, st, o).map((x) => x.notes));
      eq(m({ tgt: () => 64, noNext: true }), m({}), `${st} ${seed}`);
    } });
    const p = P.byId('ii-v-i');
    const slots = TH.parseProgression(p.text).slots;
    const keys = L.localKeys(slots.map((s) => s.chord), p.key);
    for (let seed = 1; seed <= 6; seed++) slots.forEach((s, i) => {
      const o = { chord: s.chord, beats: s.beats, next: slots[(i + 1) % slots.length].chord, key: keys[i], prev: 40 };
      eq(B.bassLine(Object.assign({ style: 'walk', rng: rngOf(seed) }, o)).notes, B.walkLine(Object.assign({ mode: 'walk', rng: rngOf(seed) }, o)).notes);
    });
  });
  test('같은 난수면 같은 라인, 다르면 다르다 (새 스타일)', () => {
    NEW.forEach((st) => {
      const m = (seed) => play('jazz-blues', seed, st).flatMap((x) => x.notes.map((q) => `${q.beat}:${q.midi}`));
      eq(m(5), m(5));
      const a = m(5), b = m(6);
      ok(a.join() !== b.join(), `${st} 다름`);
    });
  });
}

console.log('모양 상자 (shapes.js)');
{
  const SH = globalThis.TT.shapes;
  const C = { pc: 0, mode: 'major' }, Am = { pc: 9, mode: 'minor' };
  const NM = ['도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯', '라', '라♯', '시'];
  // 상자 → '6:도8 레10 | 5:미7 파8 솔10 | 4:라7 시9' (굵은 줄부터)
  const txt = (b) => [6, 5, 4, 3, 2, 1].map((s) => b.cells.filter((c) => c.string === s)).filter((cs) => cs.length)
    .map((cs) => `${cs[0].string}:${cs.map((c) => NM[c.pc] + c.fret).join(' ')}`).join(' | ');
  const one = (o) => SH.boxesFor(Object.assign({ range: '1' }, o));
  const first = (o) => txt(one(o).boxes[0]);
  test('메이저 1번: 1도 줄 6·5·4·3번줄 (4·3번줄은 3번→2번줄에서 한 칸 밀림)', () => {
    eq(first({ key: C, shape: '1', string: 6 }), '6:도8 레10 | 5:미7 파8 솔10 | 4:라7 시9');
    eq(first({ key: C, shape: '1', string: 5 }), '5:도3 레5 | 4:미2 파3 솔5 | 3:라2 시4');
    eq(first({ key: C, shape: '1', string: 4 }), '4:도10 레12 | 3:미9 파10 솔12 | 2:라10 시12');
    eq(first({ key: C, shape: '1', string: 3 }), '3:도5 레7 | 2:미5 파6 솔8 | 1:라5 시7');
  });
  test('한 옥타브: 1도가 처음, 7도가 끝. 상자 밑 시(6번줄 7)와 위 도(4번줄 10)는 상자 밖', () => {
    const b = one({ key: C, shape: '1', string: 6 }).boxes[0];
    ok(!b.cells.some((c) => c.string === 6 && c.fret === 7) && !b.cells.some((c) => c.string === 4 && c.fret === 10));
    eq(b.cells.map((c) => c.degree), [1, 2, 3, 4, 5, 6, 7]);
    eq(b.root, { string: 6, fret: 8, midi: 48 });
  });
  test('메이저 2번: 4번줄 도부터 1번줄 시까지 (C 7~10) · 5번줄은 개방 자리 · 6번줄은 3번줄 시가 4프렛', () => {
    eq(first({ key: C, shape: '2', string: 4 }), '4:도10 | 3:레7 미9 파10 | 2:솔8 라10 | 1:시7');
    eq(first({ key: C, shape: '2', string: 5 }), '5:도3 | 4:레0 미2 파3 | 3:솔0 라2 | 2:시0');
    eq(first({ key: C, shape: '2', string: 6 }), '6:도8 | 5:레5 미7 파8 | 4:솔5 라7 | 3:시4');
  });
  test('마이너 모양: A 1번 6번줄 5 · 2번 4번줄 7 (3번줄 시가 4프렛) · 계열을 바꾸면 관계조 1도에', () => {
    eq(first({ key: Am, shape: '1', string: 6 }), '6:라5 시7 도8 | 5:레5 미7 파8 | 4:솔5');
    eq(first({ key: Am, shape: '2', string: 4 }), '4:라7 | 3:시4 도5 레7 | 2:미5 파6 솔8');
    eq(first({ key: C, shape: '1', family: 'minor', string: 6 }), '6:라5 시7 도8 | 5:레5 미7 파8 | 4:솔5');
    eq(first({ key: Am, shape: '1', family: 'major', string: 6 }), '6:도8 레10 | 5:미7 파8 솔10 | 4:라7 시9');
    eq([SH.familyOf(C, 'auto'), SH.familyOf(Am, 'auto'), SH.familyOf(C, 'minor')], ['major', 'minor', 'minor']);
  });
  test('자리: 상자가 다 들어가는 가장 낮은 곳 (F는 1프렛 개방현 그대로, E는 12프렛, E 마이너는 개방 자리)', () => {
    eq(first({ key: { pc: 5, mode: 'major' }, shape: '1', string: 6 }), '6:파1 솔3 | 5:라0 라♯1 도3 | 4:레0 미2');
    eq(one({ key: { pc: 4, mode: 'major' }, shape: '1', string: 6 }).boxes[0].root.fret, 12);
    eq(one({ key: { pc: 4, mode: 'minor' }, shape: '1', string: 6 }).boxes[0].root.fret, 0);
  });
  test('2옥타브: 위 옥타브 1도에서 같은 모양 하나 더 (1번은 두 줄 위, 2번은 세 줄 위)', () => {
    const r = SH.boxesFor({ key: C, shape: '1', string: 6, range: '2' });
    eq(r.boxes.map(txt), ['6:도8 레10 | 5:미7 파8 솔10 | 4:라7 시9', '4:도10 레12 | 3:미9 파10 솔12 | 2:라10 시12']);
    const r2 = SH.boxesFor({ key: C, shape: '2', string: 6, range: '2' });
    eq(r2.boxes.map((b) => `${b.root.string}-${b.root.fret}${b.full ? '' : ' 잘림'}`), ['6-8', '3-5 잘림']);
  });
  test('제한 없음: 1번 6번줄 = a형(6·4·2번줄), 5번줄 = b형(5·3·1번줄), 1도마다 · 잘린 상자 포함', () => {
    const roots = (o) => SH.boxesFor(Object.assign({ key: C, range: 'all' }, o)).boxes.map((b) => `${b.root.string}-${b.root.fret}${b.full ? '' : '*'}`);
    eq(roots({ shape: '1', string: 6 }), ['6-8', '4-10', '2-1*', '2-13*']);
    eq(roots({ shape: '1', string: 5 }), ['5-3', '5-15*', '3-5', '1-8*']);
    eq(roots({ shape: '2', string: 4 }), ['4-10', '1-8*']);
  });
  test('1+2: 1번부터 2번과 번갈아 두 상자 (C 6번줄이면 7~10프렛, A 마이너면 5~8프렛에 3번줄 4)', () => {
    eq(SH.boxesFor({ key: C, shape: '12', string: 6 }).boxes.map(txt), ['6:도8 레10 | 5:미7 파8 솔10 | 4:라7 시9', '4:도10 | 3:레7 미9 파10 | 2:솔8 라10 | 1:시7']);
    eq(SH.boxesFor({ key: Am, shape: '12', string: 6 }).boxes.map(txt), ['6:라5 시7 도8 | 5:레5 미7 파8 | 4:솔5', '4:라7 | 3:시4 도5 레7 | 2:미5 파6 솔8']);
    eq([SH.boxesFor({ key: C, shape: '12', string: 6, range: '1' }).range, SH.boxesFor({ key: C, shape: '12', string: 6, range: '2' }).range], ['pair', 'pair']);
  });
  test('2+1: 2번부터 1번과 번갈아 (C 6번줄이면 2번이 6번줄 8, 1번이 3번줄 5 → 4~8프렛 자리)', () => {
    eq(SH.boxesFor({ key: C, shape: '21', string: 6, range: '2' }).boxes.map(txt), ['6:도8 | 5:레5 미7 파8 | 4:솔5 라7 | 3:시4', '3:도5 레7 | 2:미5 파6 솔8 | 1:라5 시7']);
    eq(SH.stringsFor('21', 'major'), [6, 5, 4]);
    const r = SH.boxesFor({ key: C, shape: '21', string: 3 });
    eq([r.asked, r.string], [3, 4]);
  });
  test('제한 없음이면 줄이 남는 데까지 번갈아: 1+2+1 · 2+1+2 (마지막은 잘림), 5번줄은 1도마다', () => {
    const seq = (o) => SH.boxesFor(Object.assign({ key: C, range: 'all' }, o)).boxes.map((b) => `${b.shape}@${b.root.string}-${b.root.fret}${b.full ? '' : '*'}`).join(' ');
    eq(seq({ shape: '12', string: 6 }), '1@6-8 2@4-10 1@1-8*');
    eq(seq({ shape: '21', string: 6 }), '2@6-8 1@3-5 2@1-8*');
    eq(seq({ shape: '21', string: 5 }), '2@5-3 1@2-1* 2@5-15 1@2-13*');
    eq(SH.boxesFor({ key: C, shape: '12', string: 6, range: 'all' }).range, 'chain');
  });
  test('1도 줄: 상자가 다 들어가는 줄만 (메이저 2번은 6·5·4번줄). 안 들어가는 줄을 고르면 가장 가까운 줄로', () => {
    eq([SH.stringsFor('1', 'major'), SH.stringsFor('2', 'major'), SH.stringsFor('2', 'minor'), SH.stringsFor('12', 'major')], [[6, 5, 4, 3], [6, 5, 4], [6, 5, 4, 3], [6, 5, 4, 3]]);
    const r = SH.boxesFor({ key: C, shape: '2', string: 3 });
    eq([r.asked, r.string, r.boxes[0].root.string], [3, 4, 4]);
    eq(SH.boxesFor({ key: C, shape: 'off' }), null);
  });
  test('키 밖 음은 같은 글자 키 음 칸에서 한 칸 옆 (C♯ 6-9, D♯ 6-11, E♭ 5-6, G♯ 5-11, A♭ 4-6, B♭ 4-8)', () => {
    const b = one({ key: C, shape: '1', string: 6 }).boxes[0];
    const at = (name) => { const sp = { letter: name[0], acc: name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0 }; const c = SH.cellOf(b, TH.LETTER_PC[sp.letter] + sp.acc, sp); return `${c.string}-${c.fret}${c.bend > 0 ? '↑' : c.bend < 0 ? '↓' : ''}`; };
    eq(['C#', 'Db', 'D#', 'Eb', 'F#', 'G#', 'Ab', 'Bb'].map(at), ['6-9↑', '6-9↓', '6-11↑', '5-6↓', '5-9↑', '5-11↑', '4-6↓', '4-8↓']);
    eq(SH.cellOf(b, 4), { string: 5, fret: 7, degree: 3, bend: 0 });
  });
  test('키 밖 음은 같은 음높이 두 자리를 다: C 1번 D♯ 6-11·5-6, C♯은 6-9 하나, A 마이너 1번 G♯은 4-6 하나 (옥타브 안만)', () => {
    const F = globalThis.TT.fretboard;
    const at = (b, pc) => SH.cellsOf(b, pc).map((c) => `${c.string}-${c.fret}${c.bend > 0 ? '↑' : c.bend < 0 ? '↓' : ''}`);
    const c1 = one({ key: C, shape: '1', string: 6 }).boxes[0];
    eq(at(c1, 3), ['6-11↑', '5-6↓']);
    eq(at(c1, 1), ['6-9↑']);
    eq(at(c1, 8), ['5-11↑', '4-6↓']);
    eq(at(c1, 4), ['5-7']); // 키 음은 그 칸 하나
    const same = SH.cellsOf(c1, 3).map((c) => F.midiAt(c.string, c.fret));
    eq(same[0], same[1]); // 두 자리는 같은 음높이
    const c2 = one({ key: C, shape: '2', string: 4 }).boxes[0];
    eq(at(c2, 1), ['4-11↑', '3-6↓']);
    eq(at(c2, 6), ['3-11↑', '2-7↓']);
    const am1 = one({ key: Am, shape: '1', string: 6 }).boxes[0];
    eq(at(am1, 8), ['4-6↑']); // 위 옥타브 라(2-10)는 상자 밖이라 그 −1(2-9)은 안 쓴다
    eq(at(am1, 1), ['6-9↑', '5-4↓']);
  });
  test('옥타브 안 자리가 16프렛에 걸릴 때만 1도 바로 아래: E 마이너 2번 4번줄 14의 D♯은 4번줄 13', () => {
    const em2 = one({ key: { pc: 4, mode: 'minor' }, shape: '2', string: 4 }).boxes[0];
    eq([em2.root.string, em2.root.fret], [4, 14]);
    eq(SH.cellsOf(em2, 3), [{ string: 4, fret: 13, degree: 1, bend: -1 }]);
    eq(SH.cellOf(em2, 3, { letter: 'D', acc: 1 }), { string: 4, fret: 13, degree: 1, bend: -1 });
    const em2five = one({ key: { pc: 4, mode: 'minor' }, shape: '2', string: 5 }).boxes[0]; // 5번줄 7프렛: 16프렛에 안 걸리면 원래대로 7도(레) 칸 +1
    eq(SH.cellsOf(em2five, 3).map((c) => `${c.string}-${c.fret}`), ['3-8']);
  });
  test('잘린 상자에서 빠진 키 음은 옆 칸에서 빌려 오지 않는다 (2번줄 도1 상자에 시는 없음)', () => {
    const cut = SH.boxesFor({ key: C, shape: '1', string: 6, range: 'all' }).boxes.find((b) => b.root.string === 2 && b.root.fret === 1);
    eq(SH.cellOf(cut, 11), null);
    eq(SH.cellOf(cut, 4), { string: 1, fret: 0, degree: 3, bend: 0 });
  });
  test('키 도수 이름: C 키 F♯ ♯4 · G♭ ♭5 · B♭ ♭7, A 마이너 C ♭3 · G ♭7 · G♯ 7, 표기를 모르면 키에 맞는 이름', () => {
    const sp = (n) => ({ letter: n[0], acc: n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0 });
    const lab = (n, key) => SH.degreeLabel(TH.LETTER_PC[n[0]] + sp(n).acc, sp(n), key);
    eq(['C', 'E', 'F#', 'Gb', 'Bb', 'B'].map((n) => lab(n, C)), ['1', '3', '♯4', '♭5', '♭7', '7']);
    eq(['A', 'C', 'E', 'G', 'G#'].map((n) => lab(n, Am)), ['1', '♭3', '5', '♭7', '7']);
    eq([SH.degreeLabel(6, null, C), SH.degreeLabel(1, null, C)], ['♯4', '♭2']);
    eq(SH.degreeLabel(11, { letter: 'C', acc: -1 }, { pc: 6, mode: 'major' }), '4'); // G♭ 키의 C♭
  });
  test('12키 × 메이저·마이너 × 모양 × 1도 줄: 다 들어간 상자는 7음이 한 번씩, 0~15프렛, 12음 모두 한 자리', () => {
    let n = 0;
    for (let pc = 0; pc < 12; pc++) ['major', 'minor'].forEach((mode) => ['1', '2'].forEach((shape) => SH.stringsFor(shape, mode).forEach((string) => {
      const r = SH.boxesFor({ key: { pc, mode }, shape, string, range: '1' });
      const b = r.boxes[0];
      ok(b && b.full, `${pc} ${mode} ${shape} ${string}`);
      eq(new Set(b.cells.map((c) => c.pc)).size, 7);
      ok(b.cells.every((c) => c.fret >= 0 && c.fret <= 15));
      for (let q = 0; q < 12; q++) {
        ok(SH.cellOf(b, q), `${pc} ${mode} ${shape} ${string} 음 ${q}`);
        const all = SH.cellsOf(b, q);
        ok(all.length >= 1 && all.length <= 2 && all.every((c) => c.fret >= 0 && c.fret <= 15), `${pc} ${mode} ${shape} ${string} 음 ${q} 자리들`);
        ok(new Set(all.map((c) => globalThis.TT.fretboard.midiAt(c.string, c.fret))).size === 1, `${pc} ${mode} ${shape} ${string} 음 ${q} 같은 음높이`);
      }
      n++;
    })));
    eq(n, 12 * (4 + 3 + 4 + 4));
  });
}

console.log('점검에서 찾은 문제 (2026-12-01)');
{
  const { Song, songLibrary: SONGS, harmony: HA, shapes: SH, band: BA, drums: DRM } = globalThis.TT;
  const C = { pc: 0, mode: 'major' };
  const parse = (x) => TH.parseChord(x);
  const midiOf = (p) => FB.midiAt(p.string, p.fret);
  const mem = () => {
    const m = new Map();
    return { m, ls: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } };
  };

  test('내 곡을 불러온 뒤 되돌리면 이름·저장 표시도 앞 곡으로 (되돌린 뒤 Ctrl+S가 불러온 곡을 덮어쓰지 않게)', () => {
    const g = Song.fromProgression({ text: '| Dm7 | G7 |', key: C, name: '' });
    const loaded = Song.fromJSON(Object.assign(Song.fromProgression({ text: '| Am7 | D7 |', key: C, name: 'A' }).toJSON(), { saved: true }));
    // app.js loadSongEntry와 같은 순서
    g._record();
    g.bars = loaded.bars; g.key = loaded.key; g.name = 'A'; g.saved = true;
    ok(g.undo());
    eq([g.name, !!g.saved, g.toSlots().map((x) => x.chord.symbol).join(' ')], ['', false, 'Dm7 G7']);
    ok(g.redo());
    eq([g.name, !!g.saved], ['A', true]);
  });

  test('트라이톤(6반음) 조옮김: 키에 따라 아래·위가 정해져 있어 두 번 하면 목표음이 제자리 (12키)', () => {
    const places = [{ string: 3, fret: 7 }, { string: 2, fret: 8 }, { string: 4, fret: 9 }, { string: 1, fret: 6 }];
    for (let pc = 0; pc < 12; pc++) {
      const g = Song.fromProgression({ text: '| Dm7 | G7 | Cmaj7 | Am7 |', key: { pc: 0, mode: 'major' } });
      if (pc) g.transpose(pc);
      places.forEach((p, i) => g.setTarget(i, p));
      const before = places.map(midiOf);
      ok(g.transpose(6), pc + ' 첫 번');
      const once = [0, 1, 2, 3].map((i) => g.view(i).target.midi);
      eq(once, before.map((m) => m + (pc <= 5 ? -6 : 6)), pc + ' 방향 (0~5는 아래, 6~11은 위)');
      eq(g.lastShift, pc <= 5 ? -6 : 6, pc + ' 알림에 쓰는 반음 수');
      ok(g.transpose(6), pc + ' 두 번');
      eq([g.key.pc, [0, 1, 2, 3].map((i) => g.view(i).target.midi)], [pc, before], pc + ' 제자리');
    }
    eq([0, 3, 5, 6, 9, 11].map((pc) => LN.chooseShift(null, { pc, mode: 'major' }, { pc: (pc + 6) % 12, mode: 'major' })), [-6, -6, -6, 6, 6, 6], '라인 조옮김도 같은 규칙');
  });

  test('곡 읽기: 박이 정수가 아니거나 빈 칸(null)이 있어도 던지지 않고 그 곡만 빠진다', () => {
    const good = Song.fromProgression({ text: '| Dm7 G7 | Cmaj7 |', key: C, name: '좋은 곡' }).toJSON();
    const bad = (fn) => { const d = JSON.parse(JSON.stringify(good)); fn(d); return d; };
    const cases = [
      bad((d) => { d.bars[0][0] = null; }),
      bad((d) => { d.bars[0][0].b = 2.5; d.bars[0][1].b = 1.5; }),
      bad((d) => { d.bars[0][0].b = '2'; }),
      bad((d) => { d.bars[1] = []; }),
      bad((d) => { d.bars[1][0].c = 'H7'; }),
      bad((d) => { d.bars[1][0].c = 7; }),
      bad((d) => { d.key = null; }),
      bad((d) => { d.bars[1] = [{ c: 'C', b: 1 }, { c: 'C', b: 1 }, { c: 'C', b: 1 }, { c: 'C', b: 1 }, { c: 'C', b: 0 }]; }),
    ];
    ok(Song.valid(good));
    cases.forEach((d, i) => { let r; try { r = Song.valid(d); } catch (e) { r = 'throw ' + e.message; } eq(r, false, '경우 ' + i); });
    const { ls } = mem();
    globalThis.localStorage = ls;
    ls.setItem('chordtone-target/songs/v1', JSON.stringify([
      { id: 'a', name: '좋은 곡', data: good }, { id: 'b', name: '깨진 곡', data: cases[0] }, { id: 'c', name: '깨진 곡2', data: cases[1] },
    ]));
    let names;
    try { names = SONGS.list().map((x) => x.name); } finally { delete globalThis.localStorage; }
    eq(names, ['좋은 곡']);
  });

  test('예전 내 라인 옮기기: 저장에 실패하면 끝났다고 적지 않고 다음에 다시 옮긴다', () => {
    const { m, ls } = mem();
    let full = true;
    globalThis.localStorage = Object.assign({}, ls, { setItem: (k, v) => { if (full && k === 'chordtone-target/songs/v1') throw new Error('가득 참'); ls.setItem(k, v); } });
    try {
      const L = lineOf('ii-v-i', 1);
      L.fillDegrees(0, '3 7 3 7');
      const prog = { source: 'preset', id: 'ii-v-i', name: 'ii–V–I', text: PR.textIn(PR.byId('ii-v-i'), 0), key: KEY_C };
      ok(LN.library.save({ name: '옛 라인', prog, data: L.toJSON() }));
      eq(SONGS.migrateLines(), 0, '가득 차면 0');
      eq(m.has('chordtone-target/songs/v1:migrated'), false, '끝났다고 적지 않음');
      full = false;
      eq(SONGS.migrateLines(), 1, '다음에 다시');
      eq([SONGS.list().map((x) => x.name), m.get('chordtone-target/songs/v1:migrated')], [['옛 라인'], '1']);
      eq(SONGS.migrateLines(), 0, '한 번만');
    } finally { delete globalThis.localStorage; }
  });

  test('코드 읽기: E♭maj7은 SubV/ii가 아니고, Csus4는 I(토닉), 3화음 G·Gsus4는 V7', () => {
    const cl = (x) => HA.classify(parse(x), C);
    eq([cl('Ebmaj7').kind, cl('Ebmaj7').dom], ['other', false]);
    eq([cl('Csus4').label, cl('Csus4').tonic, cl('Csus4').dom], ['Imaj7', true, false]);
    eq([cl('G').label, cl('G').dom, cl('Gsus4').label], ['V7', true, 'V7']);
    eq([cl('Cmaj7').tonic, cl('C6').tonic], [true, true]);
  });

  test('흐름: 3화음 Em → A7도 ii–V, B♭(3화음) → C도 백도어', () => {
    const fl = (a, b) => HA.flow(HA.classify(parse(a), C), HA.classify(parse(b), C), C).map((p) => p[1]);
    ok(fl('Em', 'A7').some((t) => t.includes('ii–V')), 'Em → A7');
    ok(fl('Dm', 'G7').some((t) => t.includes('ii–V')), 'Dm → G7');
    ok(fl('Bb', 'C').some((t) => t.includes('백도어')), 'B♭ → C');
    ok(fl('Bb7', 'Cmaj7').some((t) => t.includes('백도어')), 'B♭7 → Cmaj7');
    ok(!fl('Ebmaj7', 'Dm7').some((t) => t.includes('해결')), 'E♭maj7 → Dm7은 해결이 아니다');
  });

  test('백도어 ii–V(Fm7 B♭7 → Cmaj7)는 키를 옮기지 않는다 · 보통 ii–V–I(Gm7 C7 → Fmaj7)는 F로', () => {
    const lk = (prog) => LN.localKeys(prog.map(parse), C).map((x) => x.pc + ':' + x.mode);
    eq(lk(['Cmaj7', 'Fm7', 'Bb7', 'Cmaj7']), ['0:major', '0:major', '0:major', '0:major']);
    eq(lk(['Cmaj7', 'Gm7', 'C7', 'Fmaj7']).slice(1), ['5:major', '5:major', '5:major']);
  });

  test('키 도수 이름: G♭ 키는 C♭이 4·G가 ♯1, G♯ 마이너는 F𝄪(G) 자리가 7·A가 ♭2', () => {
    const Gb = { pc: 6, mode: 'major' };
    const Gsm = { pc: 8, mode: 'minor' };
    const dl = (x, k) => { const c = parse(x); return SH.degreeLabel(c.rootPc, c.root, k); };
    eq(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F', 'G', 'D'].map((x) => dl(x, Gb)), ['1', '2', '3', '4', '5', '6', '7', '♯1', '♯5']);
    eq(['G#', 'A#', 'B', 'C#', 'D#', 'E', 'F#', 'G', 'A', 'D'].map((x) => dl(x, Gsm)), ['1', '2', '♭3', '4', '5', '♭6', '♭7', '7', '♭2', '♭5']);
    eq(SH.degreeLabel(11, null, Gb), '4', '표기를 모르면 키에 맞는 이름');
  });

  test('재즈 블루스를 C로: 경과 디미니시는 F♯dim7 (G♭dim7이 아니다)', () => {
    ok(PR.textIn(PR.byId('jazz-blues'), 0).includes('| F#dim7 |'), PR.textIn(PR.byId('jazz-blues'), 0));
    ok(!PR.edgeBad(parse('F#dim7'), parse('C7')), 'F♯dim7 → C7은 어색하지 않다');
  });

  test('베이스: 한 칸 안에서 같은 음을 연달아 치지 않는다 · 근음이 바뀌는 마디 경계도 (워킹·투필·발라드, 필인 포함)', () => {
    const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const bad = [];
    let cells = 0;
    for (const style of ['walk', 'two', 'ballad']) for (const p of PR.LIST) for (const pc of [0, 5, 10]) {
      const slots = TH.parseProgression(PR.textIn(p, pc)).slots;
      const keys = LN.localKeys(slots.map((x) => x.chord), PR.keyOf(p, pc));
      const bars = slots[slots.length - 1].bar + 1;
      const rng = rngOf(pc * 31 + 7);
      let prev = null, state = null, beat = 0, last = null, lastChord = null;
      for (let k = 0; k < slots.length * 2; k++) {
        const i = k % slots.length, sl = slots[i], nx = slots[(k + 1) % slots.length];
        const fill = (beat % 4) + sl.beats >= 4 && DRM.isFillBar(Math.floor(k / slots.length) * bars + sl.bar, bars, '4');
        const r = BA.bassLine({ style, chord: sl.chord, beats: sl.beats, next: nx.chord, key: keys[i], prev, state, rng, swing: style === 'ballad' ? 0.62 : 0.64, fill });
        cells++;
        if (r.notes.some((q, j) => j > 0 && q.midi === r.notes[j - 1].midi)) bad.push(`${style} ${p.id}@${pc} ${sl.chord.ascii}${fill ? ' 필' : ''}`);
        if (last) {
          const bp = (ch) => (ch.bass ? TH.pcOf(ch.bass) : ch.rootPc);
          if (last[last.length - 1].midi === r.notes[0].midi && bp(lastChord) !== bp(sl.chord)) bad.push(`${style} ${p.id}@${pc} ${lastChord.ascii}|${sl.chord.ascii}`);
        }
        last = r.notes; lastChord = sl.chord;
        prev = r.last; state = r.state; beat += sl.beats;
      }
    }
    ok(cells > 1000, '칸 수 ' + cells);
    eq(bad.slice(0, 5), [], bad.length + '곳');
  });

  test('출력 리미터 곡선: 원래 크기 0.85까지는 그대로, 그 위는 1을 넘지 않고 계속 올라간다 (앞에서 SAFE_PRE로 줄인 만큼 곡선이 되돌린다)', () => {
    require(require('path').join(__dirname, '..', 'js', 'audio.js'));
    const { softClipCurve, SAFE_PRE } = globalThis.TT.audio;
    const c = softClipCurve();
    const at = (x) => c[Math.round((x * SAFE_PRE + 1) / 2 * (c.length - 1))]; // x: 리미터 앞 원래 크기
    ok(Math.abs(at(0.5) - 0.5) < 0.01 && Math.abs(at(-0.8) + 0.8) < 0.01, '선형 구간');
    ok(at(1.2) > at(1.0) && at(1.0) > at(0.9) && at(1.4) < 1, '0.85 위는 부드럽게 1 아래로');
    ok(Math.max(...c) <= 1 && Math.min(...c) >= -1, '±1 안');
    ok(c.every((v, i) => i === 0 || v >= c[i - 1]), '단조');
    ok(SAFE_PRE > 0 && SAFE_PRE < 1);
  });
}

console.log('점검 뒤 정리 (2026-12-01): 블루스 IV7 · 3박 칸 베이스');
{
  const { presets: PRX, band: BX } = globalThis.TT;
  const pcm = (m) => ((m % 12) + 12) % 12;
  const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  test('블루스(I7·IV7이 다 있는 진행)의 IV7은 믹솔리디안: 기본·재즈·버드 블루스 (F·C), 블루스가 아니면 IV7은 리디안 도미넌트', () => {
    for (const [id, pc] of [['blues-basic', 5], ['blues-basic', 0], ['jazz-blues', 5], ['blues-bird', 5]]) {
      const p = PRX.byId(id);
      const slots = TH.parseProgression(PRX.textIn(p, pc)).slots;
      const keys = LN.localKeys(slots.map((s) => s.chord), PRX.keyOf(p, pc));
      const iv = slots.findIndex((s) => s.chord.quality === '7' && s.chord.rootPc === (pc + 5) % 12 && keys[slots.indexOf(s)].pc === pc);
      ok(iv >= 0 && keys[iv].blues, id + '@' + pc + ' 블루스 표시');
      eq(TH.keyChordScale(slots[iv].chord, keys[iv]).name, '믹솔리디안', id + '@' + pc);
    }
    const ch = ['Cmaj7', 'F7', 'Cmaj7', 'G7'].map((x) => TH.parseChord(x));
    const ks = LN.localKeys(ch, KEY_C);
    eq([!!ks[1].blues, TH.keyChordScale(ch[1], ks[1]).name], [false, '리디안 도미넌트']);
    const minor = LN.localKeys(['Cm7', 'Fm7', 'G7', 'Cm7'].map((x) => TH.parseChord(x)), { pc: 0, mode: 'minor' });
    ok(minor.every((k) => !k.blues), '마이너 블루스에는 붙이지 않는다');
  });
  test('3박 칸: 마디 첫 박에서 시작하면 접근음이 마디의 3박(센 박)이라 스케일·코드톤만, 둘째 박에서 시작하면 반음 접근도 (워킹·발라드)', () => {
    let strongOut = 0, weakChrom = 0, cells = 0;
    for (const style of ['walk', 'ballad']) for (const id of ['ii-v-i', 'jazz-blues', 'turn-vi7', 'rhythm-changes']) for (const pc of [0, 3, 7]) {
      const p = PRX.byId(id);
      const slots = TH.parseProgression(PRX.textIn(p, pc)).slots;
      const keys = LN.localKeys(slots.map((s) => s.chord), PRX.keyOf(p, pc));
      for (let seed = 1; seed <= 6; seed++) {
        const rng = rngOf(seed * 13 + pc);
        slots.forEach((s, i) => {
          const nx = slots[(i + 1) % slots.length];
          for (const at of [0, 1]) {
            const o = BX.bassLine({ style, chord: s.chord, beats: 3, next: nx.chord, key: keys[i], prev: 40, rng, swing: 0.64, at });
            const q = o.notes.find((x) => Math.abs(x.beat - 2) < 1e-9);
            if (!q) continue;
            const t = LN.toneOf(s.chord, pcm(q.midi), keys[i]);
            const out = !t || t.kind === 'out';
            if (at === 0) { cells++; if (out) strongOut++; } else if (out) weakChrom++;
          }
        });
      }
    }
    ok(cells > 300, '칸 ' + cells);
    eq(strongOut, 0, '마디 3박의 스케일 밖 접근음');
    ok(weakChrom > 0, '둘째 박에서 시작한 칸(접근음이 4박)은 반음 접근을 그대로 쓴다');
  });
}

console.log('라인 맛보기 (licks.js)');
{
  require(path.join(__dirname, '..', 'js', 'licks.js'));
  const LKX = globalThis.TT.licks;
  test('글 읽기: 이름옥타브:16분 칸 수, 쉼표, 붙임줄(~)은 앞 음을 이어서 · 마디마다 16칸', () => {
    eq([LKX.midiOfName('C4'), LKX.midiOfName('Bb3'), LKX.midiOfName('C#5'), LKX.midiOfName('Cb5'), LKX.midiOfName('H4')], [60, 58, 73, 71, null]);
    const r = LKX.parseNotes('r:4 G4:2 E4:2 r:6 C5:2 | ~C5:4 A4:12');
    eq(r.errors, []);
    eq(r.notes.map((n) => [n.bar, n.at, n.len, n.midi]), [[0, 4, 2, 67], [0, 6, 2, 64], [0, 14, 6, 72], [1, 4, 12, 69]]);
    ok(LKX.parseNotes('C4:8 | D4:16').errors.length === 1, '1마디가 8칸');
    ok(LKX.parseNotes('C4:14 ~D4:2').errors.length === 1, '다른 음은 이어 끌 수 없다');
  });
  test('내장 라인 67개: 모두 읽히고, 마디 수가 진행과 같고, id가 겹치지 않는다 · 레벨 1~8의 진행마다 라인이 있다 (12-02)', () => {
    const all = LKX.all();
    eq(all.length, 67);
    eq(PR.LEVEL_LIST.filter(([n]) => n <= 8).flatMap(([, ids]) => ids).filter((id) => id !== 'ii-v-i-minor-a' && !LKX.inProg(id).length), [], '라인 없는 진행'); // A 마이너 판(12-11)은 학습 모드(휴지통) 뒤에 생겼다
    eq(new Set(all.map((l) => l.id)).size, all.length, 'id 겹침');
    all.forEach((l) => { eq(l.errors, [], l.id); eq(l.bars, l.progBars, l.id + ' 마디 수'); ok(LKX.inProg(l.prog).includes(l), l.id); ok(l.focus && l.coach.length === 3, l.id + ' 설명'); });
  });
  test('목록(2026-12-01): 레벨 차례 → 레벨 안 진행 차례, 모든 라인이 한 번씩. 레벨 1~8에 라인이 있다', () => {
    const idx = LKX.index();
    eq(idx.map((lv) => lv.level), [1, 2, 3, 4, 5, 6, 7, 8]);
    const seen = idx.flatMap((lv) => lv.progs.flatMap((g) => g.lines.map((l) => l.id)));
    eq(seen.slice().sort(), LKX.all().map((l) => l.id).sort());
    idx.forEach((lv) => lv.progs.forEach((g) => g.lines.forEach((l) => { eq(l.level, lv.level, l.id); eq(l.prog, g.prog, l.id); })));
    const order = PR.LEVEL_LIST.flatMap(([, ids]) => ids);
    const progs = idx.flatMap((lv) => lv.progs.map((g) => g.prog));
    eq(progs, order.filter((id) => progs.includes(id)), '진행 차례');
    eq(idx[1].progs.map((g) => g.prog), ['pop-1645', 'pop-1564', 'pop-6415', 'pop-canon', 'rock-mixo'], '레벨 2 팝 진행마다 라인');
  });
  test('같은 말을 여러 키로(seq): 옮길 때마다 첫 음이 [lo, lo+11] 안, 마디 수는 말 × 키 수, 음정은 그대로', () => {
    const cell = 'D5:2 C5:2 A4:2 F4:2 G4:2 B4:2 D5:2 F5:2 | E5:4 D5:2 B4:2 C5:8';
    const keys = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
    const r = LKX.parseNotes(LKX.seq(cell, keys, 62));
    eq([r.errors, r.bars], [[], 24]);
    const c = LKX.parseNotes(cell).notes;
    keys.forEach((k, i) => {
      const part = r.notes.slice(i * c.length, (i + 1) * c.length);
      ok(part[0].midi >= 62 && part[0].midi <= 73, `키 ${k} 첫 음 ${part[0].midi}`);
      eq(part.map((n) => n.midi - part[0].midi), c.map((n) => n.midi - c[0].midi), `키 ${k} 음정`);
      eq(((part[0].midi - c[0].midi) % 12 + 12) % 12, k, `키 ${k} 옮긴 반음`);
    });
    eq(LKX.shiftText('r:4 C4:4 ~C4:4 Bb3:4', 1), 'r:4 Db4:4 ~Db4:4 B3:4', '쉼표·붙임줄은 그대로');
  });
  test('곡 안에서 찾기(2026-12-02): 마디 처음에서 시작해 마디 끝에서 끝나는 자리만, 옮긴 키까지 · B♭6 = Cmaj7 계열', () => {
    const slots = (t) => TH.parseProgression(t).slots;
    const aaba = PR.byId('aaba-standard');
    const song = slots(PR.textIn(aaba, 0));
    const at = (id) => LKX.findIn(LKX.get(id), song).map((w) => [w.bar, w.semis]);
    eq(at('iiVI-arp'), [[16, 5]], '17–20마디 Gm7 C7 Fmaj7 Fmaj7 = F 키 ii–V–I');
    eq(at('fast-guide'), [[6, 0], [14, 0], [28, 0]].filter((x) => LKX.findIn(LKX.get('fast-guide'), song).some((w) => w.bar === x[0])), '턴어라운드');
    ok(at('fast-guide').some((x) => x[0] === 6), '7–8마디 Cmaj7 A7 | Dm7 G7');
    eq(LKX.findIn(LKX.get('iiv-guide'), slots('| C Dm7 | G7 | Dm7 | G7 |')).map((w) => w.bar), [2], '마디 가운데서 시작하는 Dm7은 빼고');
    eq(LKX.findIn(LKX.get('fast-guide'), slots('| Bb6 G7 | Cm7 F7 |')).map((w) => w.semis), [10], 'B♭6 G7을 Cmaj7 A7처럼');
    eq(LKX.shapeShift([[0, 'maj7', 4]], [[2, 'm7', 4]]), null);
    eq(LKX.fit(LKX.get('fast-guide'), slots('| Bb6 G7 | Cm7 F7 |')).semis, 10, '곡 전체도 같은 기준');
  });
  test('연습 기록(12-02): 바퀴마다 그날에 쌓이고, 최근 n일 합 · 마지막으로 친 날 · 90일만 남긴다 · 지우면 같이', () => {
    const mem = new Map();
    globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
    try {
      const day = (s) => new Date(s + 'T12:00:00').getTime();
      LKX.log.add('a', day('2026-12-01'));
      LKX.log.add('a', day('2026-12-02'));
      LKX.log.add('a', day('2026-12-02'));
      LKX.log.add('b', day('2026-11-20'));
      eq(LKX.log.since(1, day('2026-12-02')), { a: 2 });
      eq(LKX.log.since(7, day('2026-12-02')), { a: 3 });
      eq(LKX.log.since(30, day('2026-12-02')), { a: 3, b: 1 });
      eq([LKX.log.lastDay('a'), LKX.log.lastDay('b'), LKX.log.lastDay('c')], ['2026-12-02', '2026-11-20', null]);
      for (let i = 0; i < 100; i++) LKX.log.add('z', day('2026-01-01') + i * 864e5);
      ok(Object.keys(JSON.parse(mem.get(LKX.DAYS))).length === 90, '90일만');
      LKX.progress.addCycle('q');
      eq(LKX.log.since(1)['q'], 1, '바퀴를 세면 오늘에');
      LKX.progress.forget('q');
      eq(LKX.log.since(1)['q'], undefined, '지우면 기록도');
      require(path.join(__dirname, '..', 'js', 'backup.js'));
      const BKY = globalThis.TT.backup;
      const here = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
      BKY.merge(here, { [BKY.DAYS]: JSON.stringify({ '2026-12-02': { a: 1, c: 4 }, 'bad': { a: 9 } }) });
      eq(JSON.parse(mem.get(LKX.DAYS))['2026-12-02'], { a: 2, c: 4 }, '백업 합치기: 같은 날 같은 라인은 큰 쪽');
    } finally { delete globalThis.localStorage; }
  });
  test('내 라인 적기: 차례 ↔ 글 (마디를 넘는 음은 붙임줄로 나누고 남는 칸은 쉼표, 다시 읽으면 같은 차례)', () => {
    const ev = [{ midi: 62, len: 2 }, { midi: null, len: 4 }, { midi: 65, len: 12 }, { midi: 69, len: 3 }];
    const txt = LKX.textOf(ev, 3);
    eq(txt, 'D4:2 r:4 F4:10 | ~F4:2 A4:3 r:11 | r:16');
    const r = LKX.parseNotes(txt);
    eq(r.errors, []);
    eq(LKX.eventsOf(r.notes), ev);
    eq(LKX.textOf([{ midi: 60, len: 40 }], 2), 'C4:16 | ~C4:16', '넘치는 건 버린다');
    eq(LKX.textOf([], 2), 'r:16 | r:16');
    eq([LKX.nameOf(60), LKX.nameOf(61), LKX.nameOf(70), LKX.nameOf(40), LKX.nameOf(79)], ['C4', 'Db4', 'Bb4', 'E2', 'G5']);
  });
  test('내 라인 저장: 진행 글·키와 같이, 마디가 안 맞으면 저장 안 함, 고치면 같은 id, 지우면 바퀴 수도 지운다', () => {
    const mem = new Map();
    globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
    try {
      eq(LKX.mine.list(), []);
      eq(LKX.mine.save({ name: 'x', text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' }, notes: 'F4:16' }), null, '1마디 글 · 2마디 진행');
      const id = LKX.mine.save({ name: ' 내 첫 라인 ', memo: 'C → B', text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' }, notes: 'F4:8 C5:8 | B4:16', bpm: 88, drum: 'swing' });
      ok(/^mine:/.test(id), id);
      const l = LKX.get(id);
      eq([l.mine, l.name, l.memo, l.bars, l.progBars, l.notes.map((n) => n.midi), l.bpm, l.drum], [true, '내 첫 라인', 'C → B', 2, 2, [65, 72, 71], 88, 'swing']);
      const f = LKX.fit(l, TH.parseProgression('| Gm7 | C7 |').slots);
      eq([f.semis, f.notes.map((n) => n.midi)], [5, [70, 77, 76]], 'F 키로 옮기면 따라 옮긴다');
      eq(LKX.fit(l, TH.parseProgression('| Dm7 | G7 | C |').slots), null);
      LKX.progress.addCycle(id);
      eq(LKX.mine.save({ id, name: '고친 이름', text: '| Dm7 | G7 |', key: { pc: 0, mode: 'major' }, notes: 'r:16 | B4:16' }), id);
      eq([LKX.mine.list().length, LKX.get(id).name, LKX.get(id).notes.length], [1, '고친 이름', 1]);
      mem.set(LKX.MINE, JSON.stringify(JSON.parse(mem.get(LKX.MINE)).concat([{ id: 'mine:bad', name: 'b', text: '| C |', key: { pc: 0, mode: 'major' }, notes: 'C4:4' }, { id: 'x', name: 'n' }])));
      eq(LKX.mine.list().map((x) => x.id), [id], '읽을 수 없는 것은 목록에서 뺀다');
      ok(LKX.mine.remove(id));
      eq([LKX.mine.list(), LKX.get(id), LKX.progress.get(id).cycles], [[], null, 0]);
      eq(LKX.fit({ shape: LN.chordShape(TH.parseProgression('| C |').slots), notes: [] }, TH.parseProgression('| D |').slots), { semis: 2, shift: 0, notes: [] }, '빈 라인도 맞춘다');
    } finally { delete globalThis.localStorage; }
  });
  test('음악 규칙: 코드가 바뀌는 첫 박에 시작하는 음은 코드톤이나 텐션, 센 박(칸 안 1·3박)에는 스케일 밖 음이 없다 (반음 어프로치·블루노트는 약박에)', () => {
    LKX.all().forEach((l) => {
      const slots = TH.parseProgression(l.text).slots;
      const keys = LN.localKeys(slots.map((s) => s.chord), l.key);
      const starts = [];
      let acc = 0;
      slots.forEach((s) => { starts.push(acc); acc += s.beats * 4; });
      l.notes.forEach((n) => {
        const t = n.bar * 16 + n.at;
        let i = 0;
        starts.forEach((s0, j) => { if (s0 <= t) i = j; });
        const tone = LN.toneOf(slots[i].chord, n.midi % 12, keys[i]);
        const rel = t - starts[i];
        if (rel === 0) ok(tone.kind === 'chord' || tone.kind === 'tension', `${l.id} ${n.bar + 1}마디 ${slots[i].chord.symbol} 첫 음 ${tone.name}(${tone.degree})`);
        if (rel % 8 === 0) ok(tone.kind !== 'out', `${l.id} ${n.bar + 1}마디 센 박 ${tone.name}`);
      });
    });
  });
  test('옮기기: 12키 모두 지판(E2~G5) 안 · 가까운 쪽으로 · 다른 진행이면 null', () => {
    LKX.all().forEach((l) => {
      for (let pc = 0; pc < 12; pc++) {
        const slots = TH.parseProgression(TH.transposeText(l.text, l.key, { pc, mode: l.key.mode })).slots;
        const f = LKX.fit(l, slots);
        ok(f && f.notes.every((n) => n.midi >= LKX.LO && n.midi <= LKX.HI), `${l.id} 키 ${pc}`);
        ok(f && Math.abs(f.shift) <= 12, `${l.id} 키 ${pc} 옮긴 반음 ${f && f.shift}`);
      }
    });
    const l = LKX.get('iiVI-arp');
    const f = LKX.fit(l, TH.parseProgression('| Gm7 | C7 | Fmaj7 | Fmaj7 |').slots);
    eq([f.semis, f.shift, f.notes[0].midi], [5, -7, 55], 'C → F는 4도 위(+5)지만 라인은 가까운 쪽 아래로(−7)');
    eq(LKX.fit(l, TH.parseProgression('| Dm7 | G7 | Cmaj7 | Am7 |').slots), null, '코드가 다르면 맞지 않는다');
  });
  test('박자: 스윙이면 8분 뒷박이 드럼과 같이 늦다 (0.64박), 16분은 그 사이 · 지금 울리는 음 찾기 (쉼표는 -1)', () => {
    const r3 = (x) => Math.round(x * 1000) / 1000;
    eq([LKX.beatTime(0, 0.64), LKX.beatTime(2, 0.64), LKX.beatTime(4, 0.64), LKX.beatTime(6, 0.64), LKX.beatTime(2)].map(r3), [0, 0.64, 1, 1.64, 0.5]);
    eq([LKX.subTime(1, 0.6), LKX.subTime(3, 0.6)], [0.3, 0.8]);
    const ns = LKX.parseNotes('r:4 G4:2 E4:2 r:8').notes;
    eq([0, 4, 5, 6, 7, 8, 15].map((t) => LKX.noteAt(ns, t)), [-1, 0, 0, 1, 1, -1, -1]);
  });
  test('쳐 본 바퀴 수 · 익숙해요: 라인마다 저장, 읽지 못하는 값은 0', () => {
    const mem = new Map([[LKX.STORE, JSON.stringify({ x: { cycles: 'bad' } })]]);
    globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
    try {
      eq(LKX.progress.get('x'), { cycles: 0, done: false });
      eq([LKX.progress.addCycle('iiVI-arp'), LKX.progress.addCycle('iiVI-arp')], [1, 2]);
      LKX.progress.setDone('iiVI-arp', true);
      eq(LKX.progress.get('iiVI-arp'), { cycles: 2, done: true });
      LKX.progress.clear();
      eq(LKX.progress.get('iiVI-arp'), { cycles: 0, done: false });
    } finally { delete globalThis.localStorage; }
  });
}

console.log('백업 (backup.js): 내보내기 · 가져오기');
{
  require(path.join(__dirname, '..', 'js', 'backup.js'));
  const BKX = globalThis.TT.backup;
  const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
  const SONGS = 'chordtone-target/songs/v1';
  const MINE = 'chordtone-target/licks/mine/v1';
  const PROG = 'chordtone-target/licks/v1';
  const SET = 'chordtone-target/v2';
  test('내보내기: 저장된 키만 글 그대로 · 다시 읽으면 같다 · 다른 파일은 거절', () => {
    const a = mem({ [SONGS]: '[{"id":"s1","name":"a"}]', [SET]: '{"bpm":90}', 'other/key': 'x' });
    const text = BKX.make(a, new Date('2026-12-02T03:00:00Z'));
    const r = BKX.read(text);
    eq([r.ok, Object.keys(r.data).sort(), r.data[SONGS], r.exported], [true, [SONGS, SET].sort(), '[{"id":"s1","name":"a"}]', '2026-12-02T03:00:00.000Z']);
    eq(BKX.read('{"app":"x","data":{}}').ok, false);
    eq(BKX.read('그냥 글').ok, false);
    eq(BKX.read(JSON.stringify({ app: 'chordtone-target', format: 99, data: {} })).ok, false, '새 버전 파일');
    ok(/^chordtone-backup-2026-12-0\d\.json$/.test(BKX.fileName(new Date('2026-12-02T03:00:00Z'))));
  });
  test('가져오기: 목록은 합친다 (새 것 추가 · 같은 id는 최근 것 · 내 곡은 이름이 같으면 같은 곡) · 아무것도 지우지 않는다', () => {
    const here = mem({
      [SONGS]: JSON.stringify([{ id: 's1', name: '가', updated: 5 }, { id: 's2', name: '나', updated: 9 }]),
      [MINE]: JSON.stringify([{ id: 'mine:a', name: 'A', made: 1 }]),
      [SET]: '{"bpm":90}',
    });
    const there = {
      [SONGS]: JSON.stringify([{ id: 'zz', name: '가', updated: 7 }, { id: 's2', name: '나', updated: 3 }, { id: 's3', name: '다', updated: 1 }]),
      [MINE]: JSON.stringify([{ id: 'mine:a', name: 'A2', made: 2 }, { id: 'mine:b', name: 'B', made: 1 }]),
      [SET]: '{"bpm":120}',
    };
    const rep = BKX.merge(here, there);
    const songs = JSON.parse(here.getItem(SONGS));
    eq(songs.map((x) => [x.id, x.name, x.updated]), [['s1', '가', 7], ['s2', '나', 9], ['s3', '다', 1]], '같은 이름은 최근 것으로(id는 이 기기 것), 오래된 건 그대로');
    eq(JSON.parse(here.getItem(MINE)).map((x) => x.name), ['A2', 'B']);
    eq(here.getItem(SET), '{"bpm":90}', '설정은 고르지 않으면 그대로');
    eq(rep.filter((r) => r.name === '내 곡')[0], { name: '내 곡', added: 1, updated: 1 });
    BKX.merge(here, there, { withSettings: true });
    eq(here.getItem(SET), '{"bpm":120}', '고르면 덮어쓴다');
    eq(BKX.summary(BKX.merge(here, there)), '새로 들어온 게 없어요 (이미 다 있어요)', '두 번 가져와도 그대로');
  });
  test('가져오기(리뷰 12-02): 시각이 없는 내 드럼은 가져온 쪽으로 · 내 진행 · 내 드럼도 이름이 같으면 같은 것 (이 기기 id 유지)', () => {
    const DR = 'chordtone-target/drums/v1';
    const PG = 'chordtone-target/progressions/v1';
    const here = mem({ [DR]: JSON.stringify([{ id: 'd1', name: '셔플', steps: 'a' }]), [PG]: JSON.stringify([{ id: 'p1', name: '블루스 연습', text: '| C7 |' }]) });
    BKX.merge(here, { [DR]: JSON.stringify([{ id: 'd1', name: '셔플', steps: 'b' }]), [PG]: JSON.stringify([{ id: 'p9', name: '블루스 연습', text: '| F7 |' }]) });
    eq(JSON.parse(here.getItem(DR)), [{ id: 'd1', name: '셔플', steps: 'b' }]);
    eq(JSON.parse(here.getItem(PG)), [{ id: 'p1', name: '블루스 연습', text: '| F7 |' }]);
  });
  test('가져오기: 연습 기록은 바퀴 수 큰 쪽, 익숙해요는 어느 쪽이든 켜져 있으면', () => {
    const here = mem({ [PROG]: JSON.stringify({ a: { cycles: 5, done: false }, b: { cycles: 1, done: true } }) });
    BKX.merge(here, { [PROG]: JSON.stringify({ a: { cycles: 3, done: true }, b: { cycles: 4, done: false }, c: { cycles: 2, done: false }, bad: 7 }) });
    eq(JSON.parse(here.getItem(PROG)), { a: { cycles: 5, done: true }, b: { cycles: 4, done: true }, c: { cycles: 2, done: false } });
  });
}

console.log('반주 소리 (audio.js)');
test('소리 함수가 부르는 Backing 메서드가 다 있다 (목표음 소리 _target이 빠졌던 일 다시 없게)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'audio.js'), 'utf8');
  require(require('path').join(__dirname, '..', 'js', 'audio.js'));
  const P = globalThis.TT.audio.Backing.prototype;
  const called = [...new Set([...src.matchAll(/this\.(_?[a-zA-Z]\w*)\(/g)].map((m) => m[1]))];
  const missing = called.filter((m) => typeof P[m] !== 'function');
  eq(missing, [], '없는 메서드');
  ok(['preview', 'previewSeq', 'chord', 'bass', 'bassPluck', 'guide', 'click', '_target', '_voice'].every((m) => typeof P[m] === 'function'));
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
