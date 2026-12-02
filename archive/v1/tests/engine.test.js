/* 엔진 테스트 — 실행: node tests/engine.test.js */
'use strict';
const path = require('path');
for (const f of ['theory', 'fretboard', 'positions', 'coach', 'engine', 'draft', 'explore']) require(path.join(__dirname, '..', 'js', f + '.js'));
const { theory: TH, fretboard: FB, positions: POS, engine: EN, coach: CO, Draft, ExploreChain } = globalThis.TT;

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
const run = (slots, position, opts = {}, count = 400) => {
  const eng = new EN.TargetEngine(Object.assign({ slots, position, seed: 12345 }, opts));
  return Array.from({ length: count }, (_, k) => eng.get(k));
};

console.log('지판');
test('F음 위치: 1-1, 2-6, 3-10은 F4, 4-3은 F3', () => {
  eq([FB.midiAt(1, 1), FB.midiAt(2, 6), FB.midiAt(3, 10), FB.midiAt(4, 3)], [65, 65, 65, 53]);
  eq(FB.placesOf(65).map((p) => `${p.string}-${p.fret}`), ['1-1', '2-6', '3-10', '4-15']);
});
test('4프렛 범위(0~12 시작) 안에서는 같은 음높이가 한 자리뿐', () => {
  for (let s = 0; s <= POS.MAX_START; s++) {
    const midis = POS.windowAt(s).cells.map((c) => c.midi);
    eq(new Set(midis).size, midis.length, `${s}프렛 시작`);
  }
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

console.log('목표음 엔진');
const iiVI = TH.buildPreset('ii-v-i', 0).slots;
const win58 = POS.windowAt(5);
test('목표음은 항상 코드톤이고 포지션 안에 있음', () => {
  const steps = run(iiVI, win58);
  steps.forEach((s) => {
    ok(s.chord.tones.some((t) => t.pc === s.target.midi % 12), `${s.k} 코드톤 아님`);
    ok(s.target.fret >= 5 && s.target.fret <= 8, `${s.k} 포지션 밖 ${s.target.fret}`);
  });
});
test('같은 음 연속은 2번까지 (기본값)', () => {
  const steps = run(iiVI, win58, {}, 2000);
  let r = 1;
  for (let i = 1; i < steps.length; i++) {
    r = steps[i].target.midi === steps[i - 1].target.midi ? r + 1 : 1;
    ok(r <= 2, `${i}번째에서 ${r}번 연속`);
  }
});
test('maxRepeat=1이면 같은 음 연속 없음', () => {
  const steps = run(iiVI, win58, { params: { maxRepeat: 1 } }, 2000);
  for (let i = 1; i < steps.length; i++) ok(steps[i].target.midi !== steps[i - 1].target.midi, `${i}번째 연속`);
});
test('같은 코드가 이어지면(Cmaj7→Cmaj7) 다른 음', () => {
  const steps = run(iiVI, win58, {}, 2000);
  steps.forEach((s, i) => { if (s.index === 3) ok(s.target.midi !== steps[i - 1].target.midi, `${i}`); });
});
test('같은 시드면 같은 결과, 다른 시드면 다른 결과', () => {
  const a = run(iiVI, win58, { seed: 7 }, 60).map((s) => s.target.midi);
  const b = run(iiVI, win58, { seed: 7 }, 60).map((s) => s.target.midi);
  const c = run(iiVI, win58, { seed: 8 }, 60).map((s) => s.target.midi);
  eq(a, b);
  ok(JSON.stringify(a) !== JSON.stringify(c), '시드가 달라도 같음');
});
test('기본값: 가이드톤 비율 60% 이상, 평균 음 거리 4반음 미만', () => {
  const steps = run(iiVI, win58, {}, 4000);
  const guide = steps.filter((s) => s.target.tone.guide).length / steps.length;
  let dist = 0;
  for (let i = 1; i < steps.length; i++) dist += Math.abs(steps[i].target.midi - steps[i - 1].target.midi);
  dist /= steps.length - 1;
  console.log(`      가이드톤 ${(guide * 100).toFixed(1)}%, 평균 음 거리 ${dist.toFixed(2)}반음`);
  ok(guide >= 0.6, `가이드톤 ${guide}`);
  ok(dist < 4, `평균 거리 ${dist}`);
});
test('같은 II–V–I라도 반복마다 목표음 조합이 달라짐', () => {
  const steps = run(iiVI, win58, {}, 400);
  const combos = new Set();
  for (let i = 0; i + 4 <= steps.length; i += 4) combos.add(steps.slice(i, i + 4).map((s) => s.target.name).join(' '));
  console.log(`      100번 반복 중 서로 다른 조합 ${combos.size}개`);
  ok(combos.size >= 20, `조합 ${combos.size}개`);
});
test('스케일 밖 코드톤도 후보 (F 블루스 D7의 F♯)', () => {
  const blues = TH.buildPreset('jazz-blues', 5).slots;
  const steps = run(blues, win58, {}, 15 * 40);
  const d7 = steps.filter((s) => s.chord.symbol === 'D7');
  ok(d7[0].candidates.some((c) => c.midi % 12 === 6), 'F♯ 후보 없음');
  ok(d7.some((s) => s.target.midi % 12 === 6), 'F♯이 한 번도 안 뽑힘');
});
test('전체 지판: 손 이동 4프렛 이하가 대부분', () => {
  const steps = run(iiVI, POS.fullNeck(), {}, 2000);
  let near = 0;
  for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i].target.fret - steps[i - 1].target.fret) <= 4) near++;
  const ratio = near / (steps.length - 1);
  console.log(`      4프렛 이하 이동 ${(ratio * 100).toFixed(1)}%`);
  ok(ratio > 0.8, `비율 ${ratio}`);
  steps.forEach((s) => ok(s.target.fret >= 0 && s.target.fret <= FB.MAX_FRET));
});
test('반복마다 2프렛씩 위로 이동', () => {
  const eng = new EN.TargetEngine({ slots: iiVI, position: win58, moveMode: 'up', seed: 1 });
  eq([0, 1, 2, 3, 4, 5].map((loop) => eng.get(loop * 4).position.start), [5, 7, 9, 11, 1, 3]);
});
test('다시 뽑기: 남긴 앞부분은 그대로, 뒤는 새로', () => {
  const eng = new EN.TargetEngine({ slots: iiVI, position: win58, seed: 3 });
  const before = Array.from({ length: 12 }, (_, k) => eng.get(k).target.midi);
  eng.reroll(6, 999);
  const after = Array.from({ length: 12 }, (_, k) => eng.get(k).target.midi);
  eq(after.slice(0, 6), before.slice(0, 6));
});

console.log('규칙 방식');
const rule = (tones, motions, extra = {}) => ({ params: Object.assign({ mode: 'rule', ruleTones: tones, ruleMotions: motions }, extra) });
const noteNames = (steps) => steps.map((s) => s.target.name);
const byBar = (steps, n) => {
  const out = [];
  for (let i = 0; i < steps.length; i += n) out.push(noteNames(steps.slice(i, i + n)).join(' '));
  return out;
};
test('C ii–V–I 5~8프렛 가이드톤 상행: 손으로 센 줄 (4바퀴마다 처음으로)', () => {
  const steps = run(iiVI, win58, rule(['guide'], ['up']), 20);
  eq(byBar(steps, 4), ['C3 F3 E4 B4', 'C5 B2 E3 E4', 'F4 B4 B2 E3', 'F3 F4 B4 B2', 'C3 F3 E4 B4']);
});
test('가이드톤 가까운 음: 공통음을 한 번 유지하는 가이드톤 라인', () => {
  const steps = run(iiVI, win58, rule(['guide'], ['near']), 16);
  eq(byBar(steps, 4), ['C4 F4 E4 B4', 'C5 B4 B4 E4', 'F4 F4 E4 B4', 'C5 B4 B4 E4']);
});
test('모든 코드톤 왕복: 맨 아래에서 맨 위까지 갔다가 돌아옴', () => {
  const steps = run(iiVI, win58, rule(['all'], ['updown']), 24);
  eq(byBar(steps, 4), ['A2 B2 C3 E3', 'F3 G3 C4 E4', 'F4 G4 B4 C5', 'A4 G4 E4 C4', 'A3 G3 E3 C3', 'A2 B2 C3 E3']);
});

// 여러 진행·키·범위에서 규칙을 그대로 지키는지 (키 1 = D♭: 근음이 범위에 한 번만 나오는 경우가 생긴다)
const setups = [];
for (const p of TH.PRESETS) {
  for (const key of [0, 1, 6, 10]) {
    for (const pos of [POS.windowAt(0), POS.windowAt(5), POS.windowAt(12), POS.fullNeck()]) {
      setups.push({ slots: TH.buildPreset(p.id, key).slots, pos, name: `${p.id} 키${key} ${pos.label}` });
    }
  }
}
function eachRuleStep(tones, motion, fn) {
  setups.forEach(({ slots, pos, name }) => {
    const steps = run(slots, pos, rule([tones], [motion]), slots.length * 6);
    steps.forEach((s, i) => fn(s, i ? steps[i - 1] : null, `${name} ${tones}·${motion} ${i}번째`, steps, i));
  });
}
const optMidis = (s) => s.ranked.map((c) => c.midi);
test('상행: 앞 음보다 높은 음 중 가장 낮은 음, 위가 없으면 맨 아래', () => {
  for (const t of EN.RULE_TONES) {
    eachRuleStep(t.id, 'up', (s, prev, at) => {
      const opts = optMidis(s);
      if (!prev) { eq([s.target.midi, s.rule.event], [Math.min(...opts), 'start'], at); return; }
      const above = opts.filter((m) => m > prev.target.midi);
      eq(s.target.midi, above.length ? Math.min(...above) : Math.min(...opts), at);
      eq(s.rule.event, above.length ? 'step' : Math.min(...opts) === prev.target.midi ? 'stuck' : 'wrap', at);
    });
  }
});
test('하행: 앞 음보다 낮은 음 중 가장 높은 음, 아래가 없으면 맨 위', () => {
  for (const t of EN.RULE_TONES) {
    eachRuleStep(t.id, 'down', (s, prev, at) => {
      const opts = optMidis(s);
      if (!prev) { eq([s.target.midi, s.rule.event], [Math.max(...opts), 'start'], at); return; }
      const below = opts.filter((m) => m < prev.target.midi);
      eq(s.target.midi, below.length ? Math.max(...below) : Math.max(...opts), at);
      eq(s.rule.event, below.length ? 'step' : Math.max(...opts) === prev.target.midi ? 'stuck' : 'wrap', at);
    });
  }
});
test('왕복: 지금 방향으로 가장 가까운 음, 그 방향이 막히면 돌아섬', () => {
  for (const t of EN.RULE_TONES) {
    eachRuleStep(t.id, 'updown', (s, prev, at) => {
      const opts = optMidis(s);
      if (!prev) { eq(s.target.midi, Math.min(...opts), at); return; }
      const p = prev.target.midi;
      const above = opts.filter((m) => m > p);
      const below = opts.filter((m) => m < p);
      if (!above.length && !below.length) { eq([s.target.midi, s.rule.event], [p, 'stuck'], at); return; }
      let dir = prev.rule.dir < 0 ? -1 : 1;
      if (dir > 0 && !above.length) dir = -1; else if (dir < 0 && !below.length) dir = 1;
      eq([s.target.midi, s.rule.dir], [dir > 0 ? Math.min(...above) : Math.max(...below), dir], at);
    });
  }
});
test('가까운 음: 가장 가까운 음, 같은 코드·같은 음 연속이면 앞 음을 빼되 도약 한도를 넘으면 같은 음 유지 (근음·3도·7도만은 한도 없음)', () => {
  for (const t of EN.RULE_TONES) {
    eachRuleStep(t.id, 'near', (s, prev, at, steps, i) => {
      if (!prev) return;
      const opts = optMidis(s);
      const p = prev.target.midi;
      let runLen = 0;
      for (let j = i - 1; j >= 0 && steps[j].target.midi === p; j--) runLen++;
      const sameChord = prev.chord.rootPc === s.chord.rootPc && prev.chord.quality === s.chord.quality;
      const blocked = sameChord || runLen >= EN.DEFAULTS.maxRepeat;
      const pool = blocked && opts.length > 1 ? opts.filter((m) => m !== p) : opts;
      const nearest = Math.min(...pool.map((m) => Math.abs(m - p)));
      const cap = EN.DEFAULTS.maxLeap;
      if (nearest > cap && (t.id === 'guide' || t.id === 'all')) { // 한도 밖: 같은 음 유지, 가이드톤 라인이면 가까운 코드톤, 둘 다 안 되면 어쩔 수 없이 멀리
        if (opts.includes(p)) eq([s.target.midi, s.relaxed], [p, 'near'], at + ' (한도 넘으면 같은 음)');
        else if (t.id === 'guide' && s.candidates.some((c) => Math.abs(c.midi - p) <= cap)) {
          eq(s.rule.fallback, 'near', at);
          ok(Math.abs(s.target.midi - p) <= cap, `${at}: 가까운 코드톤이어야 함`);
        } else eq(Math.abs(s.target.midi - p), nearest, at);
        return;
      }
      eq(Math.abs(s.target.midi - p), nearest, at);
      if (blocked && s.target.midi === p) eq(s.relaxed, 'repeat', at);
    });
  }
});
test('도약 한도: 무작위·가까운 음·코치는 한도 안에서 (다른 후보가 아예 없을 때만 예외)', () => {
  for (const mode of [{}, { temperature: 2 }, { mode: 'rule', ruleTones: ['guide'], ruleMotions: ['near'] }, { mode: 'coach' }]) {
    for (const cap of [3, 5, 7]) {
      setups.forEach(({ slots, pos, name }) => {
        const steps = run(slots, pos, { params: Object.assign({ maxLeap: cap }, mode) }, slots.length * 6);
        steps.forEach((s, i) => {
          if (!i) return;
          const p = steps[i - 1].target.midi;
          const d = Math.abs(s.target.midi - p);
          // 한도를 넘었으면 한도 안에 칠 수 있는 코드톤이 하나도 없었어야 한다
          if (d > cap) ok(!s.candidates.some((c) => Math.abs(c.midi - p) <= cap), `${name} ${JSON.stringify(mode)} 한도 ${cap}: ${d}반음`);
        });
      });
    }
  }
});
test('쓸 음·범위: 20가지 규칙 모두 목표음이 고른 도수이고 범위 안', () => {
  for (const t of EN.RULE_TONES) {
    for (const m of EN.RULE_MOTIONS) {
      eachRuleStep(t.id, m.id, (s, prev, at) => {
        // 'near' = 가이드톤 라인에서 가이드톤이 모두 도약 한도 밖이라 가까운 코드톤으로 간 경우
        ok(!s.rule.fallback || (s.rule.fallback === 'near' && t.id === 'guide' && m.id === 'near'), at + ': 다른 도수로 대체됨');
        ok(t.test(s.target.tone) || s.rule.fallback === 'near', `${at}: ${s.target.tone.degree}`);
        ok(s.target.fret >= s.position.start && s.target.fret <= s.position.end, at + ': 범위 밖');
        ok(s.chord.tones.some((x) => x.pc === s.target.midi % 12), at + ': 코드톤 아님');
      });
    }
  }
});
test('상행·하행·왕복은 같은 음을 다시 치지 않음 (후보가 그 음 하나뿐일 때만)', () => {
  for (const t of EN.RULE_TONES) {
    for (const m of ['up', 'down', 'updown']) {
      eachRuleStep(t.id, m, (s, prev, at) => {
        if (prev && s.target.midi === prev.target.midi) eq(s.ranked.length, 1, at);
      });
    }
  }
});
test('3화음에 7도만 고르면 가이드톤(3도)으로 대신하고 알려 줌', () => {
  const tri = TH.parseProgression('| C | Am | Dm | G7 |').slots;
  run(tri, win58, rule(['seventh'], ['near']), 8).forEach((s) => {
    if (s.chord.quality === '7') { ok(!s.rule.fallback, '대체 안 해야 함'); eq(s.target.tone.role, 'seventh'); return; }
    eq([s.rule.fallback, s.target.tone.role], ['guide', 'third'], s.chord.symbol);
    ok(s.rule.notes[0].includes('7도가 없어서'), s.rule.notes[0]);
  });
});
test('규칙 방식은 시드가 달라도 같은 줄', () => {
  const opts = rule(['guide', 'all'], ['up', 'near']);
  eq(noteNames(run(iiVI, win58, Object.assign({ seed: 1 }, opts), 80)),
    noteNames(run(iiVI, win58, Object.assign({ seed: 999 }, opts), 80)));
});
test('경우의 수: 쓸 음 5 × 움직임 4 = 20가지, 쓸 음이 바깥·움직임이 안쪽 순서', () => {
  eq(EN.ruleCases({ ruleTones: EN.RULE_TONES.map((t) => t.id), ruleMotions: EN.RULE_MOTIONS.map((m) => m.id) }).length, 20);
  eq(EN.ruleCases({ ruleTones: ['all', 'guide'], ruleMotions: ['down', 'up'] }).map((c) => c.label),
    ['가이드톤 · 상행', '가이드톤 · 하행', '모든 코드톤 · 상행', '모든 코드톤 · 하행']);
  eq(EN.ruleCases({ ruleTones: [], ruleMotions: ['없는 값'] }).length, 4, '비면 기본값');
});
test('경우 차례: 4가지를 2바퀴씩 돌고 처음으로, 경우가 바뀌어도 줄은 이어짐', () => {
  const steps = run(iiVI, win58, rule(['guide', 'all'], ['up', 'down'], { ruleLoops: 2 }), 4 * 9);
  eq([0, 1, 2, 3, 4, 5, 6, 7, 8].map((L) => steps[L * 4].rule.caseIndex), [0, 0, 1, 1, 2, 2, 3, 3, 0]);
  ok(steps.every((s) => s.rule.caseIndex === steps[s.loop * 4].rule.caseIndex), '바퀴 중간에 경우가 바뀜');
  ok(steps[8].rule.event !== 'start', '경우가 바뀔 때 줄이 끊김');
  eq(steps[8].rule.label, '가이드톤 · 하행');
  ok(steps[8].target.midi < steps[7].target.midi || steps[8].rule.event === 'wrap', '하행이 아님');
});
test('무작위 → 규칙으로 바꾸면 남긴 앞부분에서 이어서 규칙대로', () => {
  const eng = new EN.TargetEngine({ slots: iiVI, position: win58, seed: 5 });
  const before = Array.from({ length: 8 }, (_, k) => eng.get(k).target.midi);
  eng.setParams({ mode: 'rule', ruleTones: ['guide'], ruleMotions: ['up'] }, 6);
  eq([0, 1, 2, 3, 4, 5].map((k) => eng.get(k).target.midi), before.slice(0, 6));
  const s = eng.get(6);
  ok(s.rule && s.rule.event !== 'start', '규칙으로 안 바뀜');
  ok(s.target.midi > before[5] || s.rule.event === 'wrap', '상행이 아님');
});
test('규칙 방식 + 2프렛씩 위로 이동: 바퀴마다 바뀐 범위 안에서', () => {
  const eng = new EN.TargetEngine(Object.assign({ slots: iiVI, position: win58, moveMode: 'up', seed: 1 }, rule(['all'], ['updown'])));
  for (let k = 0; k < 40; k++) {
    const s = eng.get(k);
    ok(s.target.fret >= s.position.start && s.target.fret <= s.position.end, `${k}번째 범위 밖`);
  }
});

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

console.log('플레잉 코치');
const coachRun = (slots, position, params = {}, count = 48) => {
  const eng = new EN.TargetEngine({ slots, position, seed: 1, params: Object.assign({ mode: 'coach' }, params) });
  return { eng, steps: Array.from({ length: count }, (_, k) => eng.get(k)) };
};
test('단계: 4마디씩 6단계 = 24마디마다 처음으로 (ii–V–I은 한 바퀴가 한 단계)', () => {
  const { steps } = coachRun(iiVI, win58, {}, 4 * 13);
  eq([0, 1, 2, 3, 4, 5, 6, 7, 12].map((L) => steps[L * 4].coach.index), [0, 1, 2, 3, 4, 5, 0, 1, 0]);
});
test('단계는 마디 번호로 정함: 재즈 블루스 12마디는 한 바퀴에 3단계', () => {
  const blues = TH.buildPreset('jazz-blues', 5).slots;
  for (const bars of CO.BAR_CHOICES) {
    const { steps } = coachRun(blues, win58, { coachBars: bars }, blues.length * 4);
    steps.forEach((s) => {
      const globalBar = s.loop * 12 + s.slot.bar;
      eq(s.coach.index, Math.floor(globalBar / bars) % 6, `${bars}마디씩 ${s.k}번째`);
      eq(s.coach.barInStage, globalBar % bars, `${bars}마디씩 ${s.k}번째`);
    });
  }
});
test('한 단계만 고르면 그 단계만 계속', () => {
  const { steps } = coachRun(iiVI, win58, { coachStage: 'approach' });
  ok(steps.every((s) => s.coach.index === 4 && s.coach.fixed), '단계가 바뀜');
});
test('뼈대는 모든 단계에서 가이드톤 라인 (규칙 방식 가이드톤 · 가까운 음과 같은 줄)', () => {
  for (const p of TH.PRESETS) {
    const slots = TH.buildPreset(p.id, 3).slots;
    const coach = coachRun(slots, win58, {}, slots.length * 6).steps.map((s) => s.target.midi);
    const rule = run(slots, win58, { params: { mode: 'rule', ruleTones: ['guide'], ruleMotions: ['near'] } }, slots.length * 6).map((s) => s.target.midi);
    eq(coach, rule, p.id);
  }
});

// 여러 진행·범위에서 코치 재료를 모아 검사
function eachCoachView(fn) {
  for (const p of TH.PRESETS) {
    for (const pos of [POS.windowAt(0), POS.windowAt(5), POS.windowAt(12), POS.fullNeck()]) {
      const slots = TH.buildPreset(p.id, 10).slots;
      const { eng } = coachRun(slots, pos, { coachBars: 2 }, 0);
      for (let k = 0; k < 12 * 6; k++) fn(CO.view(eng, k), eng.get(k), eng.get(k + 1), eng, k, `${p.id} ${pos.label} ${k}번째`);
    }
  }
}
test('재료는 모두 그 자리의 음이 맞고, 범위 안이거나 범위 밖 1프렛(손가락 벌리기)까지', () => {
  eachCoachView((v, step, next, eng, k, at) => {
    v.materials.forEach((m) => {
      eq(FB.midiAt(m.string, m.fret), m.midi, at);
      const pos = v.stage.material === 'approach' || v.stage.material === 'enclosure' ? next.position : step.position;
      if (pos.type === 'window') ok(m.fret >= pos.start - 1 && m.fret <= pos.end + 1, `${at}: ${m.fret}프렛`);
    });
  });
});
test('코드톤·텐션·스케일 단계: 지금 코드의 그 재료만, 범위의 그 음을 빠짐없이', () => {
  const want = { chord: ['chord'], tension: ['chord', 'tension'], scale: ['chord', 'tension', 'scale'] };
  let seen = 0;
  eachCoachView((v, step, next, eng, k, at) => {
    const kinds = want[v.stage.material];
    if (!kinds || step.position.type !== 'window') return;
    seen++;
    const allowed = new Set(v.scale.tones.filter((t) => kinds.includes(t.kind)).map((t) => t.pc));
    const shown = new Set(v.materials.map((m) => m.midi));
    v.materials.forEach((m) => ok(allowed.has(m.midi % 12), `${at}: ${m.name} 재료 아님`));
    step.position.cells.forEach((c) => {
      const isTarget = c.string === step.target.string && c.fret === step.target.fret;
      if (allowed.has(c.midi % 12) && !isTarget) ok(shown.has(c.midi), `${at}: ${c.string}-${c.fret} 빠짐`);
    });
    if (v.stage.material === 'tension') ok(v.materials.every((m) => m.kind !== 'scale'), at + ': 어보이드 노트가 텐션 단계에 나옴');
  });
  ok(seen > 100, `검사한 수 ${seen}`);
});
test('반음 어프로치: 다음 목표음의 반음 아래(↑)·위(↓)', () => {
  let seen = 0;
  eachCoachView((v, step, next, eng, k, at) => {
    if (v.stage.material !== 'approach') return;
    seen++;
    const byMark = Object.fromEntries(v.materials.map((m) => [m.mark, m.midi]));
    if (next.target.midi > 40) eq(byMark['↑'], next.target.midi - 1, at);
    eq(byMark['↓'], next.target.midi + 1, at);
  });
  ok(seen > 50, `검사한 수 ${seen}`);
});
test('감싸기: 위 스케일 음(1) → 아래 반음(2) → 목표음', () => {
  let seen = 0;
  eachCoachView((v, step, next, eng, k, at) => {
    if (v.stage.material !== 'enclosure') return;
    seen++;
    const nScale = TH.chordScale(next.chord, eng.slots[(k + 2) % eng.slots.length].chord);
    const above = Math.min(...nScale.tones.map((t) => next.target.midi + (TH.mod(t.pc - next.target.midi, 12) || 12)));
    const byMark = Object.fromEntries(v.materials.map((m) => [m.mark, m.midi]));
    eq([byMark['1'], byMark['2']], [above, next.target.midi - 1], at);
  });
  ok(seen > 50, `검사한 수 ${seen}`);
});
test('C ii–V–I 5~8프렛: G7 → Cmaj7 감싸기는 F4(1) → D♯4(2) → E4', () => {
  const { eng } = coachRun(iiVI, win58, { coachStage: 'enclosure' }, 0);
  const k = [0, 1, 2, 3, 4, 5, 6, 7].find((i) => eng.get(i).chord.symbol === 'G7' && eng.get(i + 1).target.name === 'E4');
  ok(k != null, 'G7 → E4 자리를 못 찾음');
  eq(CO.view(eng, k).materials.map((m) => `${m.mark}:${m.name}@${m.string}-${m.fret}`), ['1:F4@2-6', '2:D♯4@3-8']);
});
test('반음 이웃 이름: 아래는 올림(D♯→E), 위는 내림(E♭→D), E♯·C♭ 같은 이름은 피함', () => {
  const nb = (letter, acc, dir) => TH.spellText(CO.neighborSpell({ letter, acc }, dir));
  eq([nb('E', 0, -1), nb('E', 0, 1), nb('D', 0, 1), nb('F', 1, -1), nb('F', 1, 1)], ['D♯', 'F', 'E♭', 'F', 'G']);
  eq([nb('B', -1, -1), nb('B', -1, 1), nb('C', 0, -1), nb('D', -1, 1), nb('G', 1, -1)], ['A', 'B', 'B', 'D', 'G']);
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
  eq(kscale('Bb7', { pc: 5, mode: 'major' }).name, '리디안 도미넌트', 'F 블루스 IV7');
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

console.log('탐구: 이 음을 가이드톤으로 쓰는 코드');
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

console.log('탐구: 이 음을 다음 코드의 무엇으로 (1·3·5·7도·텐션)');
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

test('탐구 사슬: 시작 음 C → 끝낸 음 G → G를 Em7의 ♭3으로 → Fmaj7(9)로 바꿔도 멜로디는 그대로', () => {
  const midis = win58.cells.map((c) => c.midi);
  const ch = new ExploreChain({ key: KC, start: TH.parseChord('Cmaj7'), range: [Math.min(...midis), Math.max(...midis)], ref: win58.centerMidi });
  eq([ch.steps[0].pivot.name, ch.steps[0].pivot.degree, ch.steps[0].pivot.midi], ['C', 'R', 60], '시작 음은 근음, 범위 가운데에 가까운 C4');
  eq(ch.landingOptions().map((t) => `${t.degree}${t.explore ? '*' : ''}`), ['R*', '9*', '3', '11*', '5*', '13*', '7'], '가이드톤 말고는 탐구 대상(*)');
  ok(ch.setStart(4) && ch.steps[0].pivot.degree === '3', '시작 음 바꾸기 (E = 3)');
  ok(!ch.setStart(1), '스케일 밖 음은 시작 음이 될 수 없음');
  ch.setStart(0);
  eq(ch.land(7).midi, 55, 'C4에서 가장 가까운 G는 G3 (5반음 아래)');
  const em = ch.candidates().find((c) => c.chord.symbol === 'Em7');
  ok(ch.next(em), '다음으로');
  eq([ch.current.pivot.midi, ch.current.pivot.degree, ch.current.pivot.guide], [55, '♭3', true], '같은 G가 Em7의 ♭3으로 넘어감');
  ok(ch.land(11), 'Em7에서 B(5)로 끝냄');
  const c9 = ch.candidates().find((c) => c.chord.symbol === 'Cmaj7');
  ok(ch.next(c9) && ch.current.pivot.degree === '7', 'B를 Cmaj7의 7로');
  eq(ch.toText(), '| Cmaj7 | Em7 | Cmaj7 |');
  eq(ch.targets(), ['C', 'G', 'B'], '마디마다 1박 음');
  // 2마디(Em7)를 Fmaj7(9)로: G는 9, 끝낸 B는 Fmaj7에서 ♯11 (키 기준 스케일은 리디안)
  const f9 = ch.candidates(1).find((c) => c.chord.symbol === 'Fmaj7(9)');
  ok(ch.replace(1, f9), '코드 바꾸기');
  eq([ch.steps[1].pivot.degree, ch.steps[1].pivot.midi, ch.steps[1].landing.name, ch.steps[1].landing.degree, ch.steps[1].landing.kind], ['9', 55, 'B', '♯11', 'tension']);
  eq([ch.toText(), ch.targets().join(' ')], ['| Cmaj7 | Fmaj7(9) | Cmaj7 |', 'C G B'], '멜로디는 그대로');
  ok(!ch.replace(1, ch.candidates(2)[0]), '다른 음의 후보로는 바꾸지 않음');
  ok(ch.replace(0, TH.parseChord('Am7')) && ch.steps[0].pivot.degree === '♭3', '첫 마디도 코드만 바꿀 수 있음 (C = Am7의 ♭3)');
  ok(ch.cutAfter(1) && ch.steps.length === 2 && !ch.current.landing, '2마디에서 다시 쓰기');
  ok(ch.undo() && ch.steps.length === 1 && ch.current.landing, '되돌리기: 마지막 코드');
  ok(ch.undo() && !ch.current.landing && !ch.undo(), '되돌리기: 끝낸 음, 더는 없음');
  eq(TH.parseProgression('| Cmaj7 | Fmaj7(9) | D7(b9) | Db7(#11) | Bb7(13) |').errors, [], '텐션을 적은 사슬 글도 진행으로 읽힘');
});

console.log('멜로디 방식 (탐구에서 만든 멜로디를 목표음으로)');
test('코드마다 정한 음을 목표음으로, 높이는 앞 목표음에 가깝게 (도약 한도와 상관없음)', () => {
  const slots = TH.parseProgression('| Em7 | Dm7(11) | Cmaj7 |').slots;
  const melody = ['G', 'G', 'E'].map((n) => ({ pc: TH.pcOf(TH.readNote(n)) }));
  const eng = new EN.TargetEngine({ slots, position: win58, key: KC, melody, params: { mode: 'melody', maxLeap: 3 } });
  const got = [0, 1, 2, 3, 4, 5].map((k) => eng.get(k));
  eq(got.map((s) => `${s.target.name} ${s.target.tone.degree}`), ['G3 ♭3', 'G3 11', 'E3 3', 'G3 ♭3', 'G3 11', 'E3 3']);
  ok(got.every((s) => POS.contains(s.position, s.target.string, s.target.fret) && s.melody && !s.melody.outside), '범위 안');
  eq(got[1].melody.tone.kind, 'tension', 'Dm7(11)의 G는 텐션');
  const again = new EN.TargetEngine({ slots, position: win58, key: KC, melody, params: { mode: 'melody' }, seed: 99 });
  eq([0, 1, 2].map((k) => again.get(k).target.midi), got.slice(0, 3).map((s) => s.target.midi), '난수와 상관없이 같음');
});
test('범위에 그 음이 없으면(1~2번줄 5~8프렛의 D) 범위 밖 가장 가까운 자리, 멜로디가 안 맞으면 무작위 방식으로', () => {
  const slots = TH.parseProgression('| Dm7 | G7 |').slots;
  const pos = POS.windowAt(5, [1, 2]);
  const eng = new EN.TargetEngine({ slots, position: pos, key: KC, melody: [{ pc: 2 }, { pc: 7 }], params: { mode: 'melody' } });
  const a = eng.get(0);
  eq([a.target.name, a.target.string, a.target.fret, a.melody.outside, a.relaxed], ['D4', 2, 3, true, 'outside'], 'D는 같은 줄 범위(1~2번줄)에서 범위에 가장 가까운 자리');
  ok(!eng.get(1).melody.outside, 'G는 범위 안');
  const bad = new EN.TargetEngine({ slots, position: win58, key: KC, melody: [{ pc: 2 }], params: { mode: 'melody' } });
  ok(!bad.get(0).melody && bad.get(0).ranked[0].prob != null, '코드 수와 다르면 멜로디를 쓰지 않음');
});

console.log('줄 제한');
test('포지션 = 프렛 범위 × 줄 범위 (거꾸로 넣어도 바로잡음)', () => {
  eq(POS.windowAt(5, [1, 2]).cells.map((c) => `${c.string}-${c.fret}`).join(' '), '1-5 1-6 1-7 1-8 2-5 2-6 2-7 2-8');
  eq([POS.fullNeck([3, 3]).cells.length, POS.fullNeck([3, 3]).label], [16, '전체 지판, 3번줄만']);
  eq(POS.windowAt(5, [4, 2]).strings, [2, 4]);
  eq(POS.windowAt(5).label, '5~8프렛', '줄 전체면 이름 그대로');
});
test('모든 방식에서 목표음이 줄 범위 안 (2프렛씩 이동해도 줄 범위는 그대로)', () => {
  for (const params of [{}, { mode: 'rule', ruleTones: ['all'], ruleMotions: ['updown'] }, { mode: 'coach' }]) {
    for (const strings of [[1, 2], [2, 4], [5, 6], [3, 3]]) {
      const pos = POS.windowAt(3, strings);
      const eng = new EN.TargetEngine({ slots: TH.buildPreset('jazz-blues', 5).slots, position: pos, moveMode: 'up', seed: 2, params });
      for (let k = 0; k < 60; k++) {
        const s = eng.get(k);
        ok(POS.contains(s.position, s.target.string, s.target.fret), `${JSON.stringify(params)} ${strings} ${k}`);
        eq(s.position.strings, strings);
      }
    }
  }
});
test('코치는 진행의 키를 알면 키 기준 스케일로 (I–vi–ii–V의 Am7은 F♯ 대신 F)', () => {
  const slots = TH.buildPreset('i-vi-ii-v', 0).slots;
  const eng = new EN.TargetEngine({ slots, position: win58, seed: 1, key: KC, params: { mode: 'coach', coachStage: 'scale' } });
  const v = CO.view(eng, 1); // Am7
  eq([v.scale.name, v.materials.some((m) => m.midi % 12 === 5), v.materials.some((m) => m.midi % 12 === 6)], ['에올리안', true, false]);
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
test('범위(줄 하나·두 개)에 코드톤이 하나도 없어도 멈추지 않고 범위 밖 가장 가까운 자리 (무작위·규칙·코치)', () => {
  const cases = [['| C | F | G | C |', POS.windowAt(1, [3, 3])], ['| C |', POS.windowAt(4, [1, 1])], ['| Csus4 |', POS.windowAt(9, [1, 2])]];
  for (const [text, pos] of cases) {
    for (const params of [{}, { mode: 'rule', ruleTones: ['all'], ruleMotions: ['up', 'near'] }, { mode: 'coach' }]) {
      const eng = new EN.TargetEngine({ slots: TH.parseProgression(text).slots, position: pos, moveMode: 'up', seed: 3, params });
      for (let k = 0; k < 40; k++) {
        const s = eng.get(k);
        ok(s.target && s.chord.tones.some((t) => t.pc === s.target.midi % 12), `${text} ${JSON.stringify(params)} ${k}`);
        if (!s.position.cells.some((c) => s.chord.tones.some((t) => t.pc === c.midi % 12))) eq(s.relaxed, 'outside', `${text} ${k} 범위 밖 표시`);
      }
    }
  }
});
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
test('어프로치·감싸기 재료도 고른 줄 범위 안에 (1~2번줄이면 3번줄로 넘어가지 않음)', () => {
  eq(CO.placeNear(63, { string: 2, fret: 5 }, POS.windowAt(5, [1, 2])), { string: 2, fret: 4 });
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
test('근음·3도·7도만 쓰는 가까운 음 규칙은 도약 한도를 쓰지 않음 (가이드톤·모든 코드톤은 씀)', () => {
  const slots = TH.parseProgression('| Cmaj7 | Cmaj7 |').slots;
  const third = new EN.TargetEngine({ slots, position: win58, params: { mode: 'rule', ruleTones: ['third'], ruleMotions: ['near'], maxLeap: 3 } });
  eq([third.get(0).target.name, third.get(1).target.name, third.get(1).relaxed], ['E4', 'E3', null], '같은 코드라 다른 3도로');
  const guide = new EN.TargetEngine({ slots, position: win58, params: { mode: 'rule', ruleTones: ['guide'], ruleMotions: ['near'], maxLeap: 3 } });
  ok(Math.abs(guide.get(1).target.midi - guide.get(0).target.midi) <= 3, '가이드톤 라인은 한도 안');
});


console.log('1차 보완 (탐구·멜로디 방식 점검)');
test('탐구에서 들은 멜로디 높이 = 멜로디 방식으로 연습하는 높이 (무작위 사슬 300개, 4프렛·전체 지판·줄 범위)', () => {
  const rng = EN.mulberry32(7);
  const positions = [win58, POS.windowAt(0), POS.windowAt(9), POS.fullNeck(), POS.windowAt(5, [1, 3]), POS.windowAt(3, [3, 3])];
  for (let n = 0; n < 300; n++) {
    const pos = positions[n % positions.length];
    const key = { pc: Math.floor(rng() * 12), mode: rng() < 0.5 ? 'major' : 'minor' };
    const start = TH.makeChord(TH.keyScale(key)[0], TH.diatonicQuality(key.pc, key));
    const ch = new ExploreChain({ key, start, position: pos });
    for (let b = 0; b < 6; b++) {
      const lands = ch.landingOptions();
      ch.land(lands[Math.floor(rng() * lands.length)].pc);
      const cands = ch.candidates();
      ch.next(cands[Math.floor(rng() * cands.length)]);
    }
    const eng = new EN.TargetEngine({ slots: TH.parseProgression(ch.toText()).slots, position: pos, key, params: { mode: 'melody' },
      melody: ch.targets().map((x) => ({ pc: TH.pcOf(TH.readNote(x)) })) });
    eq(ch.steps.map((_, k) => eng.get(k).target.midi), ch.steps.map((s) => s.pivot.midi), `사슬 ${n}`);
  }
});
test('빈 음높이는 1프렛 벌려서 (5~8프렛: G3 다음 B는 B2·B4가 아니라 B3), 엔진과 탐구가 같게', () => {
  eq(POS.nearestPitch(win58, 11, 55).midi, 59);
  ok(POS.nearestPitch(win58, 11, 55).cells.every((c) => c.stretch), '범위 밖 1프렛 자리');
  const slots = TH.parseProgression('| Cmaj7 | Em7 | Cmaj7 |').slots;
  const eng = new EN.TargetEngine({ slots, position: win58, key: KC, params: { mode: 'melody' }, melody: [{ pc: 0 }, { pc: 7 }, { pc: 11 }] });
  const t = [0, 1, 2].map((k) => eng.get(k));
  eq(t.map((s) => s.target.midi), [60, 55, 59]);
  eq([t[2].relaxed, t[2].melody.stretch, t[2].target.fret === 4 || t[2].target.fret === 9], ['stretch', true, true]);
  eq(new ExploreChain({ key: KC, start: TH.parseChord('Cmaj7'), position: win58 }).heightOf(11, 55), 59);
});
test('탐구 사슬 되돌리기(통째로)·다시 열기: 코드 바꾸기도 되돌리고, 연습 진행에서 같은 사슬이 다시 나온다', () => {
  const ch = new ExploreChain({ key: KC, start: TH.parseChord('Cmaj7'), position: win58 });
  ch.land(7);
  ch.next(ch.candidates().find((c) => c.chord.symbol === 'Fmaj7(9)'));
  ch.land(9);
  ch.next(ch.candidates().find((c) => c.chord.symbol === 'D7'));
  const snap = ch.snapshot();
  ch.replace(1, ch.candidates(1).find((c) => c.chord.symbol === 'Em7'));
  eq(ch.toText(), '| Cmaj7 | Em7 | D7 |');
  ch.restore(snap);
  eq([ch.toText(), ch.steps[1].pivot.degree], ['| Cmaj7 | Fmaj7(9) | D7 |', '9'], '되돌리면 Fmaj7(9)');
  const again = ExploreChain.fromMelody({ key: KC, chords: TH.parseProgression(ch.toText()).slots.map((x) => x.chord), notes: ch.targets().map(TH.readNote), position: win58 });
  eq([again.toText(), again.targets(), again.steps.map((s) => s.pivot.midi), again.steps.map((s) => s.pivot.degree)],
    [ch.toText(), ch.targets(), ch.steps.map((s) => s.pivot.midi), ch.steps.map((s) => s.pivot.degree)], '다시 연 사슬');
  eq([again.steps[0].landing.name, again.steps[1].landing.name, again.current.landing], ['G', 'A', null], '끝낸 음 = 다음 마디 1박 음');
});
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
test('범위에 코드톤이 없을 때 고르는 자리는 범위에서 프렛 거리가 가장 가까운 곳 (9~12프렛 1번줄의 F → 8프렛 C5·13프렛 F5 쪽)', () => {
  const pos = POS.fromSetting('9', [1, 1]);
  const coach = new EN.TargetEngine({ slots: TH.parseProgression('| C | F | G | C |').slots, position: pos, params: { mode: 'coach' } });
  const f = coach.get(1);
  ok([8, 13].includes(f.target.fret) && f.relaxed === 'outside', `F의 자리 ${f.target.fret}프렛`);
  const pos2 = POS.windowAt(5, [1, 1]);
  const down = new EN.TargetEngine({ slots: TH.parseProgression('| C#m |').slots, position: pos2, params: { mode: 'rule', ruleTones: ['all'], ruleMotions: ['down'] } });
  eq(down.get(0).target.fret, 9, 'C♯m은 범위 바로 옆 9프렛 C♯5');
  for (let seed = 1; seed <= 40; seed++) {
    const rnd = new EN.TargetEngine({ slots: TH.parseProgression('| C#m |').slots, position: pos2, seed });
    ok([4, 9].includes(rnd.get(0).target.fret), `무작위 seed ${seed}: ${rnd.get(0).target.fret}프렛 (범위 바로 옆 4·9프렛만)`);
  }
});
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
test('탐구: 긴 사슬에서 시작 음을 바꾸면 뒤 높이도 다시 (연습과 같은 높이)', () => {
  const ch = new ExploreChain({ key: KC, start: TH.parseChord('Cmaj7'), position: win58 });
  ch.land(7);
  ch.next(ch.candidates().find((c) => c.chord.symbol === 'Em7'));
  ch.land(11);
  ch.next(ch.candidates().find((c) => c.chord.symbol === 'G7'));
  ch.setStart(4);
  const eng = new EN.TargetEngine({ slots: TH.parseProgression(ch.toText()).slots, position: win58, key: KC, params: { mode: 'melody' },
    melody: ch.targets().map((n) => ({ pc: TH.pcOf(TH.readNote(n)) })) });
  eq(ch.steps.map((s) => s.pivot.midi), [0, 1, 2].map((k) => eng.get(k).target.midi));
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

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
