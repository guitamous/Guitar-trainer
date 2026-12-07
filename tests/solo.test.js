/* solo.js 단위 테스트 — node tests/solo.test.js (core.test.js와 따로) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'licks', 'draft', 'song', 'solo'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { theory: TH, lines: LN, solo: SO, presets: PR, licks: LK, fretboard: FB } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const mod = (n, m) => ((n % m) + m) % m;

// 진행 글 + 칸마다 목표음(midi 또는 null) → solo.js 칸 목록
function slotsOf(text, key, targets, picks = []) {
  const ps = TH.parseProgression(text).slots;
  const keys = LN.localKeys(ps.map((s) => s.chord), key);
  let st = 0;
  return ps.map((s, i) => { const o = { chord: s.chord, key: keys[i], start: st, len: s.beats * 4, target: targets[i] == null ? null : targets[i], pick: picks[i] || null }; st += o.len; return o; });
}
const C = { pc: 0, mode: 'major' };
const IIVI = '| Dm7 | G7 | Cmaj7 | Cmaj7 |';
const ALL = [];
SO.PREPS.forEach((p) => SO.APPROACHES.forEach((a) => SO.RHYTHMS.forEach((r) => [0, 1].forEach((x) => ALL.push({ p: p.id, a: a.id, r: r.id, x })))));

console.log('솔로 만들기 (solo.js)');
test('잇기 나누기: 목표음 칸에서 다음 목표음 칸까지, 마지막은 곡 끝을 넘어 처음 목표음까지 · 목표음이 하나면 한 바퀴', () => {
  const g = SO.gapsOf(slotsOf(IIVI, C, [65, 71, 64, null]));
  eq(g.map((x) => [x.i, x.j, x.start, x.span, x.a, x.b, x.wrap]), [[0, 1, 0, 16, 65, 71, false], [1, 2, 16, 16, 71, 64, false], [2, 0, 32, 32, 64, 65, true]]);
  const one = SO.gapsOf(slotsOf(IIVI, C, [null, 71, null, null]));
  eq(one.map((x) => [x.i, x.j, x.span, x.wrap]), [[1, 1, 64, true]]);
  eq(SO.gapsOf(slotsOf(IIVI, C, [null, null, null, null])), []);
});
test('리듬 틀: 합이 잇기 길이 · 앞당겨 도착은 마지막 8분 · 안 되는 길이는 null', () => {
  [4, 8, 12, 16, 24, 32].forEach((S) => SO.RHYTHMS.forEach((r) => [0, 1].forEach((x) => {
    const f = SO.frame(r.id, S, false, 0, x);
    if (!f) return;
    eq(SO.snap3(f.a + f.items.reduce((s, it) => s + it.len, 0)), S, `${r.id} S${S} x${x}`); // 셋잇단은 3분의 1 칸 (소수)
    if (x) ok(f.items[f.items.length - 1].antic && f.items[f.items.length - 1].len === 2, `${r.id} 앞당김`);
  })));
  eq([SO.frame('q4', 4, false, 0, 0), SO.frame('d8', 12, false, 0, 0), SO.frame('s16', 16, false, 0, 1)], [null, null, null]);
  const h = SO.frame('e8', 16, true, 2, 1);
  eq([h.a, h.items.map((i) => i.len), !!h.items[2].antic], [10, [2, 2, 2], true], '길게 끌기: 착지 음 둘 + 앞당김');
});
test('모든 조합 × ii–V–I 세 잇기: 첫 음 = A, 길이 합 = 잇기, 지판 안, 착지 규칙, 센 박에 스케일 밖 음 없음, 같은 음 되풀이 없음', () => {
  const slots = SO.prepSlots(slotsOf(IIVI, C, [65, 71, 64, null]));
  const gaps = SO.gapsOf(slots);
  let n = 0;
  gaps.forEach((g) => {
    const ctx = SO.ctxFor(slots, 64, g.start);
    ALL.forEach((c) => SO.variants(g, ctx, c).forEach((o) => {
      n++;
      const ev = o.events;
      eq(ev[0].midi, g.a, 'A로 시작');
      eq(SO.snap3(ev.reduce((s, e) => s + e.len, 0)), g.span, '길이');
      const notes = ev.filter((e) => e.midi != null && !e.antic).map((e) => e.midi);
      ok(notes.every((m) => m >= SO.LO && m <= SO.HI), '지판 안');
      for (let i = 1; i < notes.length; i++) ok(notes[i] !== notes[i - 1] && Math.abs(notes[i] - notes[i - 1]) <= 9, `뛰기 ${notes}`);
      const last = notes[notes.length - 1];
      if (notes.length > 1) ok(c.a === 'direct' ? Math.abs(g.b - last) <= 7 : Math.abs(g.b - last) <= 2, `착지 ${c.a} ${last}→${g.b}`);
      if (c.a === 'below' && notes.length > 1) eq(last, g.b - 1);
      if (c.a === 'above' && notes.length > 1) eq(last, g.b + 1);
      if (c.x) { const z = ev[ev.length - 1]; ok(z.antic && z.midi === g.b && z.len === 2, '앞당겨 도착은 B'); }
      let t = 0;
      ev.forEach((e) => {
        if (e.midi != null) { const cx = ctx(t); if (cx.rel % 8 === 0) ok(cx.kind[mod(e.midi, 12)] !== 'out', `센 박 ${e.midi} @${t}`); }
        t += e.len;
      });
    }));
  });
  ok(n > 300, `모양 수 ${n}`);
});
test('같은 것을 고르면 같은 음 · 다른 모양(v)은 덜 뛰는 차례 · 안 맞는 조합은 가까운 맞는 조합으로', () => {
  const slots = SO.prepSlots(slotsOf(IIVI, C, [65, 71, 64, null]));
  const g = SO.gapsOf(slots)[0];
  const ctx = SO.ctxFor(slots, 64, g.start);
  const a = SO.resolve(g, ctx, { p: 'scale', a: 'below', r: 'e8', x: 0, v: 0 });
  const b = SO.resolve(g, ctx, { p: 'scale', a: 'below', r: 'e8', x: 0, v: 0 });
  eq(a.option.events, b.option.events);
  eq([a.exact, a.option.events.slice(-1)[0].midi], [true, 70], '반음 아래(B♭)에서 B로');
  const list = SO.variants(g, ctx, { p: 'scale', a: 'below', r: 'e8', x: 0 });
  for (let i = 1; i < list.length; i++) ok(list[i].score >= list[i - 1].score, '점수 차례');
  eq(SO.resolve(g, ctx, { p: 'scale', a: 'below', r: 'e8', x: 0, v: list.length + 1 }).combo.v, 1, 'v는 돌아간다');
  const short = SO.gapsOf(SO.prepSlots(slotsOf('| Dm7 G7 | Cmaj7 |', C, [65, 71, 64])))[0]; // 2박
  const sctx = SO.ctxFor(SO.prepSlots(slotsOf('| Dm7 G7 | Cmaj7 |', C, [65, 71, 64])), 32, 0);
  eq(SO.variants(short, sctx, { p: 'arp', a: 'enclose', r: 'q4', x: 0 }), [], '2박에 4분음표 감싸기는 자리가 없다');
  const r = SO.resolve(short, sctx, { p: 'arp', a: 'enclose', r: 'q4', x: 0, v: 0 });
  ok(r && !r.exact && r.combo.p === 'arp' && r.combo.a === 'enclose', `가까운 조합 ${JSON.stringify(r && r.combo)}`);
});
test('곡 전체: 고르지 않은 잇기는 A를 B까지 · 음 길이 합 = 곡 · 목표음 자리에는 목표음 · 앞당겨 도착은 다음 A와 붙임줄', () => {
  const plain = SO.build(slotsOf(IIVI, C, [65, 71, 64, null]));
  eq(plain.notes.map((n) => [n.bar, n.at, n.len, n.midi]), [[0, 0, 16, 65], [1, 0, 16, 71], [2, 0, 32, 64]]);
  const picks = [{ p: 'scale', a: 'below', r: 'e8', x: 1, v: 0 }, { p: 'arp', a: 'step', r: 'h8', x: 0, v: 0 }, { p: 'hold', a: 'enclose', r: 'e8', x: 0, v: 0 }];
  const s = SO.build(slotsOf(IIVI, C, [65, 71, 64, null], picks));
  eq(s.notes.reduce((a, n) => a + n.len, 0), 64, '길이 합');
  const at = (bar) => s.notes.find((n) => n.bar * 16 + n.at <= bar * 16 && n.bar * 16 + n.at + n.len > bar * 16);
  eq([at(0).midi, at(1).midi, at(2).midi], [65, 71, 64], '목표음 자리');
  const ant = s.notes.find((n) => n.bar === 0 && n.at === 14 && n.midi === 71);
  ok(ant && ant.at === 14 && ant.len >= 2 + 8, `앞당겨 도착: 1마디 끝에서 B를 미리 치고 2마디로 이어 끈다 ${JSON.stringify(ant)}`);
  ok(!s.notes.some((n) => n.bar === 1 && n.at === 0), '2마디 첫 박에는 새로 치지 않는다 (붙임줄)');
  for (let i = 1; i < s.notes.length; i++) ok(s.notes[i].bar * 16 + s.notes[i].at >= s.notes[i - 1].bar * 16 + s.notes[i - 1].at + s.notes[i - 1].len, '겹치지 않는다');
  // 내 라인 글로 바꿔도 읽힌다
  const text = LK.textOf(LK.eventsOf(s.notes), 4);
  const r = LK.parseNotes(text);
  eq([r.errors, r.bars, r.notes.length], [[], 4, s.notes.length]);
});
test('곡 끝을 넘는 잇기: 처음 목표음 앞 마디는 마지막 잇기의 뒷부분 · 걸치는 음은 둘로', () => {
  const s = SO.build(slotsOf(IIVI, C, [null, 71, 64, null], [null, null, { p: 'hold', a: 'step', r: 'e8', x: 0, v: 0 }]));
  // 마지막 목표음(E4, 3마디)부터 다음 바퀴 2마디(B4)까지: E4를 끌다가 B4 옆에서 착지 → 곡 처음(1마디)에는 E4가 이어지고 끝에 착지 음
  eq(s.notes[0].bar, 0);
  eq(s.notes[0].midi, 64, '곡 처음은 E4가 이어진 것');
  ok(s.notes.some((n) => n.bar === 0 && n.at === 14), '1마디 끝 착지 음');
  eq(s.notes.reduce((a, n) => a + n.len, 0), 64);
});
test('채우기 도우미 없이도: 칩마다 맞는가(feasible) · 섞어서는 맞는 조합만', () => {
  const slots = SO.prepSlots(slotsOf(IIVI, C, [65, 71, 64, null]));
  const g = SO.gapsOf(slots)[0];
  const ctx = SO.ctxFor(slots, 64, g.start);
  const f = SO.feasible(g, ctx, { p: 'arp', a: 'step', r: 'e8', x: 0 });
  ok(f.p.hold && f.p.arp && f.a.step && f.r.e8, JSON.stringify(f));
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 30; i++) { const pk = SO.randomPick(g, ctx, rng); ok(pk && SO.variants(g, ctx, pk).length > 0, '섞어서'); }
  eq(SO.describe({ p: 'arp', a: 'below', r: 'e8', x: 1 }, { dir: 1, turn: 3, side: -1 }), '코드톤 훑기(위로 갔다 돌아와) → 반음 아래 · 8분음표 · 앞당겨 도착');
});
test('내장 진행 57개 × 목표음(코드마다 3도) × 모든 조합: 잇기마다 맞는 조합이 있고 모양은 규칙대로', () => {
  let gaps = 0;
  PR.LIST.forEach((p) => {
    let prev = 64;
    const ps = TH.parseProgression(PR.textIn(p, p.key.pc)).slots;
    const targets = ps.map((s) => {
      const third = s.chord.tones.find((t) => t.label === '3' || t.label === 'b3') || s.chord.tones[0];
      let m = prev - 6;
      while (mod(m, 12) !== third.pc) m++;
      while (m < 52) m += 12;
      while (m > 72) m -= 12;
      prev = m;
      return m;
    });
    const slots = SO.prepSlots(slotsOf(PR.textIn(p, p.key.pc), p.key, targets));
    const total = slots.reduce((s, x) => s + x.len, 0);
    SO.gapsOf(slots).forEach((g) => {
      gaps++;
      const ctx = SO.ctxFor(slots, total, g.start);
      const any = ALL.some((c) => SO.variants(g, ctx, c).length > 0);
      ok(any, `${p.id} 잇기 ${g.i}`);
    });
  });
  ok(gaps > 500, `잇기 ${gaps}`);
});
test('곡 저장: 칸에 고른 잇기(o)가 같이 저장되고 다시 읽힌다 · 되돌리기 · 마디 복사에 따라간다 · 이상한 값은 버린다', () => {
  const song = globalThis.TT.Song.fromProgression({ text: IIVI, key: C, name: 't' });
  ok(song.setTarget(0, { string: 1, fret: 1 }) && song.setTarget(1, { string: 1, fret: 7 }), '목표음');
  ok(song.setSolo(0, { p: 'scale', a: 'below', r: 'e8', x: 1, v: 2 }), 'setSolo');
  eq(song.toJSON().bars[0][0].o, { p: 'scale', a: 'below', r: 'e8', x: 1, v: 2 });
  const back = globalThis.TT.Song.fromJSON(song.toJSON());
  eq(back.soloOf(0), { p: 'scale', a: 'below', r: 'e8', x: 1, v: 2 });
  ok(song.undo(), 'undo');
  eq(song.soloOf(0), null, '되돌리면 비워진다');
  ok(song.redo(), 'redo');
  song.copyBars(0, 0);
  song.pasteInsert(4);
  eq(song.soloOf(4), { p: 'scale', a: 'below', r: 'e8', x: 1, v: 2 }, '복사한 마디에 같이');
  const bad = song.toJSON();
  bad.bars[0][0].o = { p: 'zzz', a: 'below', r: 'e8' };
  eq(globalThis.TT.Song.fromJSON(bad).soloOf(0), null, '모르는 값은 버린다');
  ok(song.clearSolos() && song.soloOf(0) === null && song.soloOf(4) === null, '모두 비우기');
});

test('곡 고치기에도 잇기가 따라간다: 글로 바꾸기(칸 차례) · 근음 바꾸기 · 칸 코드 바꾸기 · 박 나누기(늘어난 칸은 비움) · 키 옮기기', () => {
  const Song = globalThis.TT.Song;
  const pick = { p: 'arp', a: 'step', r: 'q4', x: 0, v: 1 };
  const song = Song.fromProgression({ text: IIVI, key: C, name: 't' });
  ok(song.setSolo(1, pick), 'setSolo');
  ok(song.setText('| Dm9 | G13 | Cmaj7 | Cmaj7 |').ok, '글');
  eq(song.soloOf(1), pick, '글로 바꿔도 칸 차례대로');
  song.selectIndex(1);
  song.setRoot({ letter: 'D', acc: -1 });
  eq(song.soloOf(1), pick, '근음을 바꿔도');
  song.setSlotChord(1, TH.parseChord('Db7'));
  eq(song.soloOf(1), pick, '칸 코드를 바꿔도');
  song.selectIndex(1);
  ok(song.setPattern([2, 2]), '박 나누기');
  eq([song.soloOf(1), song.soloOf(2)], [pick, null], '늘어난 칸은 비어 있다');
  ok(song.transpose(5), '조옮김');
  eq(song.soloOf(1), pick, '키를 옮겨도 그대로 (잇는 방법은 음이름이 아니라 말)');
});
test('여러 칸 한 번에: setSolos · setTargets는 되돌리기 한 번 · 같은 값이면 0', () => {
  const Song = globalThis.TT.Song;
  const song = Song.fromProgression({ text: IIVI, key: C, name: 't' });
  const n = song.setTargets([{ i: 0, place: { string: 2, fret: 1 } }, { i: 1, place: { string: 2, fret: 0 } }, { i: 2, place: { string: 3, fret: 4 } }, { i: 9, place: { string: 1, fret: 1 } }]);
  eq(n, 3, '없는 칸은 빼고 3칸');
  eq(song.filled, 3);
  ok(song.undo() && song.filled === 0, '되돌리기 한 번에 다');
  ok(song.redo() && song.filled === 3, '다시');
  const p = { p: 'scale', a: 'below', r: 'e8', x: 0, v: 0 };
  eq(song.setSolos([{ i: 0, pick: p }, { i: 1, pick: p }, { i: 2, pick: { p: 'nope' } }]), 2, '모르는 값은 빼고');
  eq(song.soloCount, 2);
  eq(song.setSolos([{ i: 0, pick: p }]), 0, '같은 값이면 바뀐 것 없음');
  ok(song.undo() && song.soloCount === 0, '되돌리기 한 번에');
  eq(song.setSolo(0, null), false, '없는 걸 비우면 false');
});
test('곡 JSON: 잇기가 없으면 o 키가 없다 (예전 곡 · 내 곡과 같은 모양)', () => {
  const song = globalThis.TT.Song.fromProgression({ text: IIVI, key: C, name: 't' });
  ok(song.toJSON().bars.flat().every((x) => !('o' in x)), 'o 없음');
});
test('곡 전체 솔로를 내 라인 글로: 마디 수 그대로 · 다시 읽으면 같은 음', () => {
  const picks = [{ p: 'arp', a: 'step', r: 'e8', x: 0, v: 0 }, { p: 'scale', a: 'enclose', r: 'h8', x: 1, v: 0 }, { p: 'cell', a: 'below', r: 's16', x: 0, v: 0 }, { p: 'turn', a: 'chrom', r: 'e8', x: 0, v: 0 }];
  const b = SO.build(slotsOf(IIVI, C, [65, 71, 71, 72], picks));
  const text = LK.textOf(LK.eventsOf(b.notes), 4);
  const r = LK.parseNotes(text);
  eq(r.errors, []);
  eq(r.bars, 4);
  eq(r.notes.map((x) => [x.bar, x.at, x.len, x.midi]), b.notes.map((x) => [x.bar, x.at, x.len, x.midi]), '같은 음 · 같은 자리');
});

// ---------- 늘린 어휘 (12-03 저녁): 쉬었다 들어가기 · 펜타토닉 · 비밥 경과음 · 3·5·7·9 · 앞 잇기 따라 · 엇박 4분 ----------
const pcsName = (pcs) => pcs.map((p) => ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][p]).join(' ');
test('펜타토닉 · 비밥 · 블루스 음: 코드마다 (펜타 · 비밥은 키를 따라 굽은 스케일 안에서)', () => {
  const sl = SO.prepSlots(slotsOf('| Dm7 | G7 | Cmaj7 | Bm7b5 | E7 | G7sus4 | Bdim7 |', C, [null, null, null, null, null, null, null]));
  eq(sl.map((x) => pcsName(x.pentPcs)), ['C D F G A', 'D E G A B', 'C D E G A', 'D E F A B', 'D E F Ab B', 'C D F G A', 'D F Ab B'], '펜타: 단 1·♭3·4·5·♭7 · 장 1·2·3·5·6 · m7♭5 1·♭3·4·♭5·♭7 · E7(♭9 ♭13 스케일)은 1·♭9·3·5·♭7 · sus 1·2·4·5·♭7 · dim7 코드톤');
  const added = sl.map((x) => pcsName(x.bebopPcs.filter((p) => !x.scalePcs.includes(p))));
  eq(added, ['F#', 'F#', 'Ab', 'F#', 'Eb', '', 'F#'], '비밥 경과음: 마이너 3 · 도미넌트 7 · 메이저 ♯5 · m7♭5 · dim 5 · sus는 없음');
  const bl = SO.prepSlots(slotsOf('| Dm7 | C7 | Cmaj7 | C6 |', C, [null, null, null, null]));
  eq(bl.map((x) => pcsName(x.bluesPcs)), ['C D F G Ab A', 'C Eb F F# G Bb', 'C D Eb E G A', 'C D Eb E G A'], '블루스 음계: 마이너 · 도미넌트 1·♭3·4·♭5·5·♭7 · 메이저 1·2·♭3·3·5·6');
});
test('쉬었다 들어가기: A는 8분음표, 그다음 쉼표, 착지 음만 (바로면 A 다음은 쉼표뿐)', () => {
  const slots = SO.prepSlots(slotsOf(IIVI, C, [65, 71, 64, null]));
  const g = SO.gapsOf(slots)[0];
  const ctx = SO.ctxFor(slots, 64, g.start);
  const o = SO.variants(g, ctx, { p: 'rest', a: 'below', r: 'e8', x: 0 })[0];
  eq(o.events.map((e) => [e.midi, e.len]), [[65, 2], [null, 12], [70, 2]]);
  const d = SO.variants(g, ctx, { p: 'rest', a: 'direct', r: 'e8', x: 0 })[0];
  eq(d.events.map((e) => [e.midi, e.len]), [[65, 2], [null, 14]]);
  eq(SO.describe({ p: 'rest', a: 'below', r: 'e8', x: 0 }, o), '쉬었다 들어가기 → 반음 아래 · 8분음표');
});
test('엇박 4분: A 8분 · 엇박마다 4분 · 마지막 8분 (앞당겨 도착 됨) · 4로 안 나뉘면 안 됨', () => {
  eq(SO.frame('sy', 16, false, 0, 0).items.map((i) => i.len), [4, 4, 4, 2]);
  eq(SO.frame('sy', 16, false, 0, 0).a, 2);
  ok(SO.frame('sy', 16, false, 0, 1).items[3].antic, '앞당김');
  eq([SO.frame('sy', 4, false, 0, 0), SO.frame('sy', 10, false, 0, 0)], [null, null]);
});
test('3·5·7·9: Dm7의 F에서 위로 F A C E · G7의 B에서 아래로 9 · 7 · 5 · 3 / 1·2·3·5: A가 근음이면 A를 1로 치고 2부터', () => {
  const slots = SO.prepSlots(slotsOf(IIVI, C, [65, 71, 64, null]));
  const gs = SO.gapsOf(slots);
  const ctx0 = SO.ctxFor(slots, 64, gs[0].start);
  const up = SO.variants(gs[0], ctx0, { p: 'up39', a: 'step', r: 'e8', x: 0 }).find((o) => o.dir === 1);
  eq(up.events.slice(0, 4).map((e) => e.midi), [65, 69, 72, 76], 'F A C E');
  const ctx1 = SO.ctxFor(slots, 64, gs[1].start);
  const dn = SO.variants(gs[1], ctx1, { p: 'up39', a: 'step', r: 'e8', x: 0 }).find((o) => o.dir === -1);
  eq(dn.events.slice(1, 5).map((e) => e.midi % 12), [9, 5, 2, 11], 'A F D B');
  const sl2 = SO.prepSlots(slotsOf('| C | F |', C, [60, 65]));
  const g2 = SO.gapsOf(sl2)[0];
  const cu = SO.variants(g2, SO.ctxFor(sl2, 32, 0), { p: 'cell', a: 'step', r: 'e8', x: 0 }).find((o) => o.dir === 1);
  eq(cu.events.slice(0, 4).map((e) => e.midi), [60, 62, 64, 67], 'C(A) D E G');
});
test('앞 잇기 따라: 앞 잇기 예비 동작의 걸음을 이 목표음에서 스케일 칸 수로 · 첫 잇기는 안 되고 까닭을 · 대체는 길게 끌기가 아니라 스케일로', () => {
  const T = [65, 71, 64, 69];
  const text = '| Dm7 | G7 | Cmaj7 | Fmaj7 |';
  const first = { p: 'cell', a: 'below', r: 'e8', x: 0, v: 0 };
  const echo = { p: 'echo', a: 'below', r: 'e8', x: 0, v: 0 };
  const b = SO.build(slotsOf(text, C, T, [first, echo, echo, echo]));
  const steps = (g) => { const pv = g.res.option; const pn = [g.a].concat(pv.prep); return pn.slice(1, 4).map((q, i) => SO.scaleSteps(pn[i], q, g.ctx(pv.prepT[i]).scalePcs)); };
  ok(b.gaps[1].res.exact && b.gaps[1].res.option.how === 'dia', '둘째 잇기는 앞 잇기 따라(스케일 따라)');
  eq(steps(b.gaps[1]), steps(b.gaps[0]), '처음 세 걸음이 같은 스케일 칸 수');
  eq(steps(b.gaps[2]), steps(b.gaps[0]), '셋째도 (따라 한 것을 또 따라)');
  eq(SO.describe(b.gaps[1].res.combo, b.gaps[1].res.option), '앞 잇기 따라(스케일 따라) → 반음 아래 · 8분음표');
  eq(SO.echoWhy(b.gaps[0]), '첫 잇기에는 따라 할 앞 잇기가 없어요');
  eq(SO.echoWhy(b.gaps[1]), null);
  const b2 = SO.build(slotsOf(text, C, T, [echo, echo, null, echo]));
  ok(!b2.gaps[0].res.exact && b2.gaps[0].res.combo.p === 'scale', '첫 잇기의 앞 잇기 따라는 스케일로 (가까운 조합)');
  eq(SO.echoWhy(b2.gaps[3]), '앞 잇기를 먼저 골라요');
  const b3 = SO.build(slotsOf(text, C, T, [{ p: 'hold', a: 'step', r: 'e8', x: 0, v: 0 }, echo, null, null]));
  eq(SO.echoWhy(b3.gaps[1]), '앞 잇기에 따라 할 예비 동작이 없어요 (길게 끌기 · 쉬었다 들어가기)');
});
test('앞 잇기 따라 × 내장 진행 모두: 모양은 규칙대로 (첫 음 A · 길이 · 지판 · 뛰기 · 센 박)', () => {
  let n = 0;
  let all = 0;
  PR.LIST.forEach((p) => {
    let prev = 64;
    const text = PR.textIn(p, p.key.pc);
    const ps = TH.parseProgression(text).slots;
    const targets = ps.map((x) => {
      const third = x.chord.tones.find((t) => t.label === '3' || t.label === 'b3') || x.chord.tones[0];
      let m = prev - 6;
      while (mod(m, 12) !== third.pc) m++;
      while (m < 52) m += 12;
      while (m > 72) m -= 12;
      prev = m;
      return m;
    });
    const picks = targets.map((_, i) => (i === 0 ? { p: 'scale', a: 'step', r: 'e8', x: 0, v: 0 } : { p: 'echo', a: 'step', r: 'e8', x: 0, v: 0 }));
    const b = SO.build(slotsOf(text, p.key, targets, picks));
    b.gaps.forEach((g) => {
      all++;
      ok(g.res, `${p.id} 잇기 ${g.i}: 고른 것이 있어야`);
      const ev = g.res.option.events;
      eq(ev[0].midi, g.a, `${p.id} A`);
      eq(SO.snap3(ev.reduce((s2, e) => s2 + e.len, 0)), g.span, `${p.id} 길이`);
      const notes = ev.filter((e) => e.midi != null && !e.antic).map((e) => e.midi);
      ok(notes.every((m) => m >= SO.LO && m <= SO.HI), `${p.id} 지판`);
      for (let i = 1; i < notes.length; i++) ok(notes[i] !== notes[i - 1] && Math.abs(notes[i] - notes[i - 1]) <= 9, `${p.id} 뛰기 ${notes}`);
      let t = 0;
      ev.forEach((e) => { if (e.midi != null && !e.antic) { const c = g.ctx(t); if (c.rel % 8 === 0) ok(c.kind[mod(e.midi, 12)] !== 'out', `${p.id} 센 박`); } t += e.len; });
      if (g.res.exact && g.res.combo.p === 'echo') n++;
    });
  });
  ok(n > all * 0.5, `앞 잇기 따라가 그대로 된 잇기 ${n}/${all}`);
  console.log(`      (앞 잇기 따라 그대로 ${n}/${all})`);
});

// ---------- 리뷰에서 고친 것 (12-03 저녁) ----------
test('스케일 밖 목표음(A)에서도 잇기가 만들어진다: G7의 ♭9 · ♯9 · ♯11 · ♭13, Cmaj7의 ♯11', () => {
  [[65, 68, 64], [65, 70, 64], [65, 73, 64], [65, 63, 64], [65, 71, 66]].forEach((T) => {
    const b = SO.build(slotsOf(IIVI, C, T.concat([null]), [null, { p: 'scale', a: 'step', r: 'e8', x: 0, v: 0 }, { p: 'arp', a: 'below', r: 'e8', x: 0, v: 0 }]));
    const outA = b.gaps.filter((g) => g.ctx(0).kind[mod(g.a, 12)] === 'out');
    ok(outA.length === 1, '스케일 밖 A 하나 ' + T);
    const g = outA[0];
    ok(g.res && g.res.exact, `고른 그대로 ${T}`);
    const n = ALL.filter((c) => SO.variants(g, g.ctx, c).length).length;
    ok(n > ALL.length / 3, `맞는 조합 ${n}/${ALL.length}`);
  });
});
test('센 박을 지나 울리는 음도 스케일 밖이면 안 된다 · 길게 끌기 + 4분음표 + 앞당겨 도착은 없다', () => {
  eq([SO.frame('q4', 16, true, 2, 1), SO.frame('q4', 16, true, 1, 1)], [null, null]);
  ok(SO.frame('e8', 16, true, 2, 1) && SO.frame('s16', 16, true, 2, 1), '8분 · 16분은 된다');
  let n = 0;
  PR.LIST.slice(0, 30).forEach((p) => {
    const text = PR.textIn(p, p.key.pc);
    const ps = TH.parseProgression(text).slots;
    let prev = 64;
    const T = ps.map((x) => { const t = x.chord.tones.find((y) => y.label === '3' || y.label === 'b3') || x.chord.tones[0]; let m = prev - 6; while (mod(m, 12) !== t.pc) m++; prev = m; return m; });
    const slots = SO.prepSlots(slotsOf(text, p.key, T));
    const total = slots.reduce((a, x) => a + x.len, 0);
    SO.gapsOf(slots).forEach((g) => {
      const ctx = SO.ctxFor(slots, total, g.start);
      ALL.filter((c) => c.r === 'd8' || c.r === 'q4' || c.r === 'h8' || c.p === 'hold').forEach((c) => SO.variants(g, ctx, c).forEach((o) => {
        let t = 0;
        o.events.forEach((e, ei) => {
          if (ei > 0 && e.midi != null && !e.antic) for (let u = t; u < t + e.len; u++) { const cu = ctx(u); if (cu.rel % 8 === 0) { n++; ok(cu.kind[mod(e.midi, 12)] !== 'out', `${p.id} ${c.p}/${c.a}/${c.r}/${c.x} 음 ${e.midi} @${u}`); } }
          t += e.len;
        });
      }));
    });
  });
  ok(n > 1000, '센 박 검사 ' + n);
});
test('긴 잇기(32마디 곡에 목표음 둘): 칩 검사 · 가까운 조합 찾기가 빠르고, 예비 동작 대부분이 된다', () => {
  const p = PR.byId('rhythm-changes');
  const text = PR.textIn(p, 10);
  const ps = TH.parseProgression(text).slots;
  const T = ps.map((x, i) => (i === 0 ? 62 : i === 1 ? 64 : null));
  const b = SO.build(slotsOf(text, { pc: 10, mode: 'major' }, T));
  const g = b.gaps[1];
  ok(g.span > 400, '잇기 길이 ' + g.span);
  const t0 = Date.now();
  const fz = SO.feasible(g, g.ctx, { p: 'scale', a: 'step', r: 'e8', x: 0 });
  const r = SO.resolve(g, g.ctx, { p: 'arp', a: 'enclose', r: 'q4', x: 0, v: 0 });
  const ms = Date.now() - t0;
  ok(ms < 400, `${ms}ms`);
  ok(r && SO.snap3(r.option.events.reduce((a, e) => a + e.len, 0)) === g.span, '길이');
  const okP = Object.keys(fz.p).filter((k) => fz.p[k]);
  ok(['hold', 'rest', 'arp', 'scale', 'pent', 'bebop'].every((k) => okP.includes(k)), '되는 예비 동작 ' + okP);
});
test('1·2·3·5 · 3·5·7·9는 그 코드가 울리는 동안만 모양: 한 잇기에 코드가 바뀌어도 스케일 밖 음이 없다', () => {
  const text = '| Dm7 G7 | Cmaj7 A7 | Dm7 G7 | Cmaj7 |';
  const ps = TH.parseProgression(text).slots;
  const T = ps.map((x, i) => (i % 2 === 0 ? [65, null, 64, null, 65, null, 64][i] : null));
  const slots = SO.prepSlots(slotsOf(text, C, T));
  const total = slots.reduce((a, x) => a + x.len, 0);
  let n = 0;
  SO.gapsOf(slots).forEach((g) => {
    const ctx = SO.ctxFor(slots, total, g.start);
    ['cell', 'up39'].forEach((pid) => ['e8', 'q4'].forEach((r) => SO.variants(g, ctx, { p: pid, a: 'step', r, x: 0 }).forEach((o) => {
      n++;
      let t = 0;
      o.events.forEach((e, ei) => { if (ei > 0 && e.midi != null && ei <= o.prep.length) ok(ctx(t).kind[mod(e.midi, 12)] !== 'out', `${pid} ${e.midi}@${t}`); t += e.len; });
    })));
  });
  ok(n > 0, '모양 ' + n);
});
test('되돌리기에 지판 기준 자리(anchor)도: 도우미가 되돌린 목표음 자리에서 이어 가지 않는다', () => {
  const song = globalThis.TT.Song.fromProgression({ text: IIVI, key: C, name: 't' });
  const a0 = JSON.stringify(song.anchor);
  song.setTargets([{ i: 0, place: { string: 1, fret: 10 } }, { i: 1, place: { string: 1, fret: 12 } }]);
  ok(JSON.stringify(song.anchor) !== a0, '찍으면 바뀜');
  song.undo();
  eq(JSON.stringify(song.anchor), a0, '되돌리면 처음 자리');
  song.redo();
  eq(song.anchor, { string: 1, fret: 12 }, '다시 실행하면 찍은 자리');
});

test('목표음을 지우면 거기서 시작하는 잇기도 지워진다 (새로 찍은 목표음에 옛 잇기가 살아나지 않게) · 되돌리면 둘 다 · 목표음 없는 칸의 잇기는 읽지 않는다', () => {
  const song = globalThis.TT.Song.fromProgression({ text: IIVI, key: C, name: 't' });
  song.setTargets([{ i: 0, place: { string: 1, fret: 1 } }, { i: 1, place: { string: 1, fret: 7 } }, { i: 2, place: { string: 1, fret: 0 } }]);
  song.setSolos([{ i: 0, pick: { p: 'arp', a: 'step', r: 'e8', x: false, v: 0 } }, { i: 1, pick: { p: 'scale', a: 'below', r: 'q4', x: false, v: 0 } }]);
  eq(song.soloCount, 2, '잇기 둘');
  ok(song.clearTarget(1), '목표음 하나 지움');
  eq(song.soloOf(1), null, '거기서 시작하던 잇기도');
  ok(song.soloOf(0), '앞 잇기는 그대로 (B가 뒤로 늘어날 뿐)');
  song.undo();
  eq(song.soloOf(1) && song.soloOf(1).p, 'scale', '되돌리면 잇기도');
  ok(song.clearAll(), '모두 지움');
  eq(song.soloCount, 0, '모두 지우면 잇기도 0');
  song.setTargets([{ i: 1, place: { string: 1, fret: 7 } }]);
  eq(song.soloOf(1), null, '새로 찍어도 옛 잇기는 안 살아남');
  song.undo(); song.undo();
  eq(song.soloCount, 2, '되돌리면 다시 둘');
  const d = song.toJSON();
  d.bars[3][0].o = { p: 'arp', a: 'step', r: 'e8', x: false, v: 0 }; // 목표음 없는 칸에 잇기 (옛 데이터 · 손으로 고친 곡)
  const back = globalThis.TT.Song.fromJSON(d);
  eq(back.soloOf(3), null, '목표음 없는 칸의 잇기는 버림');
  eq(back.soloCount, 2, '나머지 잇기는 그대로');
});

test('스케일 밖 음은 걸음으로 풀린다 (다음 음 2반음 안 · 감싸기 · 블루스 ♭3 → 근음 쪽) — 모든 조합 × ii–V–I · 블루스 · 마이너 ii–V', () => {
  let n = 0;
  let outs = 0;
  [[IIVI, C, [65, 71, 64, null]], ['| C7 | F7 | C7 | G7 |', C, [64, 69, 70, 71]], ['| Dm7b5 | G7b9 | Cm7 | Cm7 |', { pc: 0, mode: 'minor' }, [65, 65, 63, null]]].forEach(([text, key, T]) => {
    const slots = SO.prepSlots(slotsOf(text, key, T));
    const total = slots.reduce((s, x) => s + x.len, 0);
    SO.gapsOf(slots).forEach((g) => {
      const ctx = SO.ctxFor(slots, total, g.start);
      ALL.forEach((c) => SO.variants(g, ctx, c).forEach((o) => {
        n++;
        const ns = [];
        let t = 0;
        o.events.forEach((e) => { if (e.midi != null && !e.antic) ns.push({ m: e.midi, t }); t += e.len; });
        ns.push({ m: g.b, t: g.span });
        for (let i = 1; i < ns.length - 1; i++) {
          const cx = ctx(ns[i].t);
          const pc = mod(ns[i].m, 12);
          if (cx.kind[pc] !== 'out') continue;
          outs++;
          const d1 = Math.abs(ns[i + 1].m - ns[i].m);
          const d2 = ns[i + 2] ? Math.abs(ns[i + 2].m - ns[i].m) : 99;
          const blue = c.p === 'blues' && mod(pc - cx.chord.rootPc, 12) === 3 && ns[i + 1].m < ns[i].m;
          ok(d1 <= 2 || d2 <= 1 || blue, `${text} ${c.p}/${c.a}/${c.r}: ${ns.map((x) => x.m).join(' ')} (${i}번째 음)`);
        }
      }));
    });
  });
  ok(n > 1000 && outs > 100, `모양 ${n} · 스케일 밖 음 ${outs}`);
});

test('섞기: 이 잇기만 (지금 조합과 다르게) · 빈 잇기만 (고른 것은 그대로, 뒤 잇기의 앞 잇기 따라가 고른 것을 본다)', () => {
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const mine = { p: 'scale', a: 'step', r: 'e8', x: 0, v: 0 };
  const T = [65, 71, 64, 64];
  for (let k = 0; k < 30; k++) {
    const one = SO.shuffle(slotsOf(IIVI, C, T, [null, mine, null, null]), rng, (g) => g.i === 1);
    eq(one.length, 1, '하나만');
    eq(one[0].i, 1, '그 잇기');
    ok(one[0].pick && !(one[0].pick.p === 'scale' && one[0].pick.a === 'step' && one[0].pick.r === 'e8' && !one[0].pick.x), `지금 것과 다르게 ${JSON.stringify(one[0].pick)}`);
  }
  const rest = SO.shuffle(slotsOf(IIVI, C, T, [mine, null, mine, null]), rng, (g) => !g.pick);
  eq(rest.map((x) => x.i), [1, 3], '빈 잇기만');
  const echo = SO.shuffle(slotsOf(IIVI, C, T, [mine, { p: 'echo', a: 'step', r: 'e8', x: 0, v: 0 }, null, null]), rng, (g) => !g.pick);
  eq(echo.map((x) => x.i), [2, 3], '앞 잇기 따라도 고른 것');
});

test('길게 끌기 · 쉬었다 들어가기 + 바로: A → B도 7반음 안 · 같은 음이 아님 (앞당겨 도착도)', () => {
  const far = SO.prepSlots(slotsOf(IIVI, C, [77, 59, null, null]));
  const gf = SO.gapsOf(far)[0];
  const cf = SO.ctxFor(far, 64, gf.start);
  ['hold', 'rest'].forEach((p) => [0, 1].forEach((x) => SO.RHYTHMS.forEach((r) => eq(SO.variants(gf, cf, { p, a: 'direct', r: r.id, x }).length, 0, `${p} 바로 ${r.id} x${x}: 18반음`))));
  const same = SO.prepSlots(slotsOf(IIVI, C, [65, 65, null, null]));
  const gs = SO.gapsOf(same)[0];
  const cs = SO.ctxFor(same, 64, gs.start);
  ['hold', 'rest'].forEach((p) => [0, 1].forEach((x) => eq(SO.variants(gs, cs, { p, a: 'direct', r: 'e8', x }).length, 0, `${p} 바로 x${x}: 같은 음`)));
  const near = SO.prepSlots(slotsOf(IIVI, C, [65, 71, null, null]));
  const gn = SO.gapsOf(near)[0];
  ok(SO.variants(gn, SO.ctxFor(near, 64, gn.start), { p: 'hold', a: 'direct', r: 'e8', x: 0 }).length > 0, '6반음이면 된다');
});
test('섞기는 짧은 잇기(1박)에서도 맞는 조합이 있으면 꼭 고른다 · 가까운 조합 찾기는 앞당김을 끄고 리듬부터 (착지는 그대로)', () => {
  const ps = TH.parseProgression('| Dm7 G7 C6 F | Em7 A7 Dm7 G7 |').slots;
  ok(ps.length === 8 && ps[0].beats === 1, '한 박 칸');
  const slots = slotsOf('| Dm7 G7 C6 F | Em7 A7 Dm7 G7 |', C, [65, 64, 64, 65, 64, 64, 65, 65]);
  let seed = 3;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let k = 0; k < 60; k++) SO.shuffle(slots, rng).forEach((x) => ok(x.pick, `잇기 ${x.i}: 비었다`));
  // 감싸기 + 엇박 4분 + 앞당김 → 2박 잇기에서는 앞당김을 끄고 리듬만 바꾼다
  const s2 = SO.prepSlots(slotsOf('| Dm7 G7 | Cmaj7 | Cmaj7 |', C, [65, 71, 64, null]));
  const g2 = SO.gapsOf(s2)[0];
  const r2 = SO.resolve(g2, SO.ctxFor(s2, 48, g2.start), { p: 'scale', a: 'enclose', r: 'sy', x: 1, v: 0 });
  ok(r2 && !r2.exact && r2.combo.a === 'enclose' && r2.combo.p === 'scale', JSON.stringify(r2 && r2.combo));
});

// ---------- 솔로 전체: 큰 틀 (12-04) ----------
const letters = (L, B) => SO.formOf(L, B).map((s) => `${s.letter}${s.a + 1}-${s.b + 1}`).join(' ');
test('형식: 길이 · 진행 한 바퀴에 따라 덩어리 (4마디 진행 ×1 · ×2 · ×4 · ×8, 12마디 블루스, 32마디 곡)', () => {
  eq(letters(4, 4), 'A1-4');
  eq(letters(8, 4), 'A1-4 A′5-8');
  eq(letters(16, 4), 'A1-8 A′9-16');
  eq(letters(32, 4), 'A1-8 A′9-16 B17-24 A″25-32');
  eq(letters(12, 12), 'A1-4 A′5-8 B9-12', '블루스: 말하기 · 되풀이 · 대답');
  eq(letters(24, 12), 'A1-12 A′13-24', '블루스 두 바퀴: 바퀴마다 덩어리');
  eq(letters(32, 32), 'A1-8 A′9-16 B17-24 A″25-32', 'AABA');
  eq(letters(10, 10), 'A1-10');
  eq(letters(24, 6), 'A1-6 A′7-12 B13-18 A″19-24', '6마디 진행: 바퀴마다');
  eq(SO.phrasesOf(16, 4, 2).map((p) => `${p.letter}${p.k + 1}:${p.role}`).join(' '), 'A1:q A2:a A3:q A4:end A′1:q A′2:a A′3:q A′4:end');
  eq(SO.phrasesOf(6, 6, 4).map((p) => `${p.a}-${p.b}`).join(' '), '0-3 4-5', '덩어리 끝 프레이즈는 짧을 수 있다');
});
test('계획 정리: 모르는 값은 기본으로 · 잠금 · 프레이즈마다 바꾼 것만', () => {
  const p = SO.cleanPlan({ base: 4, degree: 'x', phrase: 3, density: 'high', flavor: 'blues', seed: 7, locks: [2, 2, 'a', -1, 0], over: { 2: { shape: 'down', bad: 1 }, x: { shape: 'up' }, 4: { copy: 1, fresh: 1 }, 6: {} } });
  eq([p.base, p.degree, p.phrase, p.density, p.flavor, p.seed], [4, 'g', 2, 'high', 'blues', 7]);
  eq(p.locks, [0, 2]);
  eq(p.over, { 2: { shape: 'down' }, 4: { copy: 1, fresh: 1 } });
  eq(SO.cleanPlan(null), null);
});
test('프레이즈 설정: 질문 위로 · 대답 아래로 · 마무리 오르내림, B는 대비(색 · 밀도 · 방향), A″ 가운데는 촘촘, A′는 끝만 빼고 A를 따라, 마지막은 길게 착지', () => {
  const plan = SO.cleanPlan({ base: 4, phrase: 2, density: 'mid', flavor: 'melodic', seed: 1 });
  const phs = SO.phrasesOf(32, 4, 2);
  const st = phs.map((ph) => SO.phraseSet(plan, phs, ph));
  eq(st.slice(0, 4).map((x) => x.shape), ['up', 'down', 'up', 'arch']);
  eq(st.slice(0, 4).map((x) => x.end), ['go', 'breath', 'go', 'breath'], '보통: 질문은 대답으로 이어 가고 대답 · 마무리에서 숨');
  eq(st.slice(4, 8).map((x) => x.copy), [0, 1, 2, -1], 'A′는 끝만 빼고 A를');
  eq([st[8].flavor, st[8].density, st[8].shape], ['bebop', 'high', 'down'], 'B: 대비');
  eq(st.slice(12, 16).map((x) => [x.copy, x.density].join('/')), ['0/mid', '-1/high', '-1/high', '-1/mid'], 'A″: 처음 말이 돌아오고 가운데는 촘촘');
  eq(st[15].end, 'long', '솔로 마지막은 길게 착지');
  const own = SO.cleanPlan(Object.assign({}, plan, { over: { 8: { shape: 'wave' }, 10: { fresh: 1 }, 12: { copy: 1 } } }));
  const st2 = phs.map((ph) => SO.phraseSet(own, phs, ph));
  eq([st2[4].shape, st2[5].copy, st2[6].copy], ['wave', -1, 5], '직접 바꾼 것 · [다시](fresh)는 따라 하지 않고, [앞 프레이즈 따라]는 바로 앞을');
});
test('솔로 전체 짜기: 모든 잇기에 맞는 조합 · A′는 A를 되풀이 · 끝은 길게 끌기 · 같은 씨앗이면 같은 솔로 · 잠근 프레이즈는 그대로 · 한 프레이즈만', () => {
  const prog = '| Dm7 | G7 | Cmaj7 | Cmaj7 |'.repeat(4).replace(/\|\|/g, '|');
  const T = [65, 71, 64, 71, 65, 71, 64, 71, 65, 71, 64, 71, 65, 71, 64, 71];
  const plan = SO.cleanPlan({ base: 4, phrase: 2, density: 'mid', flavor: 'bebop', seed: 11 });
  let seed = 11;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const slots = slotsOf(prog, C, T);
  const out = SO.compose(slots, plan, rng);
  eq(out.length, 16, '잇기 16개');
  ok(out.every((x) => x.pick), '모두 골라짐');
  const key = (p) => [p.p, p.a, p.r, p.x, p.v].join('/');
  eq(out.slice(8, 14).map((x) => key(x.pick)), out.slice(0, 6).map((x) => key(x.pick)), 'A′ = A (끝 프레이즈만 빼고)');
  eq(out[15].pick.p, 'hold', '마지막 잇기: 길게 끌기');
  const b = SO.build(slotsOf(prog, C, T, out.map((x) => x.pick)));
  ok(b.gaps.every((g) => g.res && g.res.exact), '모두 고른 그대로 (가까운 조합 아님)');
  seed = 11;
  eq(SO.compose(slots, plan, rng).map((x) => key(x.pick)), out.map((x) => key(x.pick)), '같은 씨앗 → 같은 솔로');
  // 잠금 · 한 프레이즈만
  const picks = out.map((x) => x.pick);
  const locked = SO.cleanPlan(Object.assign({}, plan, { locks: [0, 4] }));
  seed = 99;
  const re = SO.compose(slotsOf(prog, C, T, picks), locked, rng);
  ok(!re.some((x) => [0, 1, 4, 5].includes(x.i)), '잠근 프레이즈(1–2 · 5–6마디)의 잇기는 새로 고르지 않는다');
  const one = SO.compose(slotsOf(prog, C, T, picks), plan, rng, (ph) => ph.idx === 2);
  eq(one.map((x) => x.i), [4, 5], '한 프레이즈만');
});
test('솔로 전체 × 내장 진행 모두 × 설정: 짜인 잇기는 모두 규칙대로 (A로 시작 · 길이 · 지판 · 뛰기 · 센 박) · 고른 그대로', () => {
  let n = 0;
  let seed = 5;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  PR.LIST.forEach((p, pi) => {
    let prev = 64;
    const text = PR.textIn(p, p.key.pc);
    const ps = TH.parseProgression(text).slots;
    const targets = ps.map((x) => {
      const t0 = x.chord.tones.find((t) => ['3', 'b3', '4'].includes(t.label)) || x.chord.tones[0];
      let m = prev - 6;
      while (mod(m, 12) !== t0.pc) m++;
      while (m < 52) m += 12;
      while (m > 74) m -= 12;
      prev = m;
      return m;
    });
    const L = Math.round(ps.reduce((s, x) => s + x.beats, 0) / 4);
    const plan = SO.cleanPlan({ base: L, phrase: [1, 2, 4][pi % 3], density: ['low', 'mid', 'high'][pi % 3], flavor: ['melodic', 'bebop', 'blues', 'mix'][pi % 4], seed: 3 });
    const out = SO.compose(slotsOf(text, p.key, targets), plan, rng);
    const b = SO.build(slotsOf(text, p.key, targets, out.reduce((a, x) => { a[x.i] = x.pick; return a; }, [])));
    b.gaps.forEach((g) => {
      n++;
      ok(g.res && g.res.exact, `${p.id} 잇기 ${g.i}: 고른 그대로`);
      const ev = g.res.option.events;
      eq(ev[0].midi, g.a, `${p.id} A`);
      eq(SO.snap3(ev.reduce((s, e) => s + e.len, 0)), g.span, `${p.id} 길이`);
      const notes = ev.filter((e) => e.midi != null && !e.antic).map((e) => e.midi);
      ok(notes.every((m) => m >= SO.LO && m <= SO.HI), `${p.id} 지판`);
      for (let i = 1; i < notes.length; i++) ok(notes[i] !== notes[i - 1] && Math.abs(notes[i] - notes[i - 1]) <= 9, `${p.id} 뛰기`);
    });
  });
  ok(n > 300, `잇기 ${n}개`);
});
test('곡: 솔로 전체를 한 번에 (길이 늘리기 · 앱이 찍은 목표음 · 계획) → 되돌리기 한 번 · JSON 왕복 · 앱이 찍은 것만 지우기', () => {
  const song = globalThis.TT.Song.fromProgression({ text: IIVI, key: C, name: 't' });
  song.setTargets([{ i: 0, place: { string: 1, fret: 1 } }]); // 내가 찍은 것
  const undo0 = song.undoStack.length;
  const ok1 = song.batch(() => {
    song.repeatTo(8);
    song.setTargets([{ i: 4, place: { string: 1, fret: 1 } }, { i: 5, place: { string: 1, fret: 7 } }], { auto: true });
    song.soloPlan = SO.cleanPlan({ base: 4, phrase: 2, seed: 3 });
  });
  ok(ok1, '바뀜');
  eq([song.barsTotal, song.filled, song.undoStack.length - undo0], [8, 3, 1], '8마디 · 목표음 3개(내 첫 목표음은 5마디로 되풀이되고, 같은 자리를 도우미가 찍으면 앱이 찍은 것으로) · 되돌리기 한 번');
  const j = song.toJSON();
  eq([j.bars.flat().filter((x) => x.ta).length, j.plan.base], [2, 4], 'JSON에 앱이 찍은 표시 · 계획');
  const back = globalThis.TT.Song.fromJSON(j);
  eq([back.soloPlan.base, back.toJSON().bars.flat().filter((x) => x.ta).length], [4, 2], '읽어도 그대로');
  eq(song.clearAutoTargets((bar) => bar === 5), 1, '앱이 찍은 것 중 지키는 마디(6마디)는 빼고');
  eq([song.filled, song.view(0).target != null], [2, true], '내가 찍은 것은 그대로');
  song.undo();
  song.undo();
  eq([song.barsTotal, song.filled, song.soloPlan], [4, 1, null], '되돌리기 두 번: 처음으로');
  ok(!song.batch(() => {}), '아무것도 안 바뀌면 false · 되돌리기도 안 쌓인다');
  song.setTarget(0, { string: 1, fret: 3 });
  eq(song.toJSON().bars.flat()[0].ta, undefined, '지판에서 찍으면 내 것');
});

// ---------- 12-04 오후: 음역 · 되풀이 목표음 · 리뷰 고친 것 ----------
test('음역 흐름: 점점 올라가기는 70%쯤 가장 높고(+9) 끝은 낮아진다 · 제자리 · 8마디보다 짧으면 0 · 계획에 register · home', () => {
  const plan = SO.cleanPlan({ base: 4, phrase: 2, register: 'arc' });
  eq([plan.register, plan.home], ['arc', null], '기본값');
  eq(SO.cleanPlan({ register: 'x', home: 200 }).register, 'arc');
  eq(SO.cleanPlan({ home: 60 }).home, 60);
  const phs = SO.phrasesOf(32, 4, 2);
  const r = SO.registerRise(plan, phs, 32);
  const top = Math.max(...r);
  eq(top, 9, '가장 높은 곳');
  const at = r.indexOf(top);
  ok(at >= 9 && at <= 12, `70%쯤: ${at}`);
  ok(r[0] <= 1 && r[r.length - 1] <= 4 && r[r.length - 1] < top, `처음 · 끝: ${r.join(',')}`);
  for (let k = 1; k <= at; k++) ok(r[k] >= r[k - 1], '오르는 동안은 내려가지 않는다');
  ok(SO.registerRise(SO.cleanPlan({ register: 'flat' }), phs, 32).every((x) => x === 0), '제자리');
  ok(SO.registerRise(plan, SO.phrasesOf(4, 4, 2), 4).every((x) => x === 0), '4마디');
});
test('목표음 높이: 겨냥이 없으면 가장 가까운 것(같으면 아래) · 겨냥이 있으면 그쪽으로 · 7반음 넘게는 잘 안 뛴다', () => {
  eq(SO.targetMidi([11, 5], 60), 59, 'C4에서 G7 가이드톤: B3');
  eq(SO.targetMidi([0], 60), 60, '같은 음');
  eq(SO.targetMidi([6], 60), 54, '트라이톤은 아래로');
  eq(SO.targetMidi([11, 5], 60, 66), 65, '위를 겨냥하면 F4');
  eq(SO.targetMidi([4], 65, 75), 64, '11반음 위(E5)보다 1반음 아래(E4): 크게 뛰지 않게');
  ok(SO.targetMidi([0], 40, 30) >= SO.LO && SO.targetMidi([7], 79, 99) <= SO.HI, '지판 안');
});
test('겨냥: 프레이즈 모양(위로는 오르고 아래로는 내린다) · 되풀이 프레이즈의 같은 자리(twin)', () => {
  const plan = SO.cleanPlan({ base: 4, phrase: 2, register: 'flat' });
  const phs = SO.phrasesOf(16, 4, 2);
  const aim = SO.aimOf(plan, phs, 16);
  ok(aim.at(16) > aim.at(0), '질문(위로) 1–2마디: 둘째 마디가 더 높게');
  ok(aim.at(48) < aim.at(32), '대답(아래로) 3–4마디: 둘째 마디가 더 낮게');
  eq([aim.twin(0), aim.twin(8 * 16), aim.twin(9 * 16 + 4), aim.twin(14 * 16)], [null, 0, 16 + 4, null], 'A′(9–14마디)는 A의 같은 자리 · A′ 끝 프레이즈는 새로');
});
const IIVI16 = '| Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7 |';
const GT16 = [62, 59, 60, 59, 62, 59, 60, 59, 62, 59, 60, 59, 62, 59, 60, 59];
test('세부: 프레이즈 밀도를 바꾸면 끝도 그 밀도대로 · 되풀이 프레이즈의 끝만 바꾸면 되풀이는 두고 마지막 잇기만', () => {
  const plan = SO.cleanPlan({ base: 4, phrase: 2, density: 'mid', over: { 0: { density: 'low' }, 2: { density: 'high' } } });
  const phs = SO.phrasesOf(16, 4, 2);
  eq([SO.phraseSet(plan, phs, phs[0]).end, SO.phraseSet(plan, phs, phs[1]).end], ['breath', 'go'], '여유 질문은 숨 · 촘촘 대답은 이어 감');
  const base = SO.cleanPlan({ base: 4, phrase: 2, density: 'mid', flavor: 'bebop' });
  let x = 7;
  const rng = () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
  const first = SO.compose(slotsOf(IIVI16, C, GT16), base, rng);
  const picks = first.reduce((a, y) => { a[y.i] = y.pick; return a; }, []);
  const plan2 = SO.cleanPlan(Object.assign({}, base, { over: { 8: { end: 'long' } } }));
  const st = SO.phraseSet(plan2, phs, phs[4]);
  eq([st.copy, st.ownEnd, st.end], [0, true, 'long'], 'A′1은 여전히 A1을 따라 하고 끝만 길게');
  const redo = SO.compose(slotsOf(IIVI16, C, GT16, picks), plan2, () => 0.3, (p) => p.idx === 4);
  const by = redo.reduce((a, y) => { a[y.i] = y.pick; return a; }, {});
  eq([by[8].p, by[8].r], [picks[0].p, picks[0].r], '첫 잇기는 A1 그대로');
  eq(by[9].p, 'hold', '마지막 잇기는 길게 착지');
});
test('곡: 계획의 마디 번호가 마디를 따라간다 (지우기 · 끼우기 · 덮어쓰기 · 글로 고치기) · 새 곡 · 진행 불러오기는 계획 없이', () => {
  const Song = globalThis.TT.Song;
  const song = Song.fromProgression({ text: IIVI16, key: C, name: 't' });
  song.soloPlan = SO.cleanPlan({ base: 4, phrase: 2, locks: [4, 8], over: { 8: { shape: 'down' }, 2: { flavor: 'blues' } } });
  ok(!song.syncPlan(), '안 바뀌면 그대로');
  song.deleteBars(0, 3);
  ok(song.syncPlan(), '마디를 지우면 옮긴다');
  eq([song.soloPlan.locks, Object.keys(song.soloPlan.over)], [[0, 4], ['4']], '4마디씩 앞으로 · 지운 마디의 것은 버린다');
  song.copyBars(0, 1);
  song.pasteInsert(0);
  song.syncPlan();
  eq(song.soloPlan.locks, [2, 6], '앞에 2마디 끼우면 뒤로');
  song.pasteOver(2);
  song.syncPlan();
  eq(song.soloPlan.locks, [6], '덮어쓴 마디의 잠금은 버린다');
  song.undo();
  eq(song.soloPlan.locks, [2, 6], '되돌리기는 그때 계획으로');
  ok(!song.syncPlan(), '되돌린 다음 마디와 짝이 맞다');
  const r = song.setText(song.toText().replace('Dm7', 'Dm9'));
  ok(r.ok && !r.same, '글을 바꿈');
  eq(song.soloPlan.locks, [2, 6], '글로 고치기는 칸 자리대로');
  const back = Song.fromJSON(song.toJSON());
  ok(!back.syncPlan() && JSON.stringify(back.soloPlan) === JSON.stringify(song.soloPlan), '읽은 곡도 계획과 마디가 짝');
  song.loadProgression({ text: IIVI, key: C, name: 'u' });
  eq(song.soloPlan, null, '진행 불러오기 = 새 곡');
  song.soloPlan = SO.cleanPlan({ base: 4 });
  song.reset('');
  eq(song.soloPlan, null, '새 빈 곡');
  song.undo();
  ok(song.soloPlan && song.soloPlan.base === 4, '되돌리면 앞 곡 계획');
});

// ---------- 12-04 저녁: 셋잇단 · 클리셰를 솔로 틀 안에 ----------
test('셋잇단 글: 3(음 음 음):4 · 쉼표 · 4분 셋잇단 · 옮기기 · 차례 ↔ 글 왕복 · 박자(스윙 안 함)', () => {
  const r = LK.parseNotes('C4:2 D4:2 3(E4 F4 G4):4 A4:8 | 3(C5 r B4):8 3(A4 G4 F4):4 E4:4');
  eq(r.errors, []);
  eq(r.notes.length, 12);
  eq(r.notes.filter((n) => n.tri).map((n) => [n.bar, Math.round(n.at * 3), n.tri.k]), [[0, 12, 0], [0, 16, 1], [0, 20, 2], [1, 0, 0], [1, 16, 2], [1, 24, 0], [1, 28, 1], [1, 32, 2]], '자리(3분의 1 칸) · 무리 안 차례');
  const ev = LK.eventsOf(r.notes);
  eq(ev.filter((e) => e.tri).map((e) => [e.len, e.tri.map((m) => (m == null ? 'r' : LK.nameOf(m))).join(' ')]), [[4, 'E4 F4 G4'], [8, 'C5 r B4'], [4, 'A4 G4 F4']], '무리 · 빈 자리는 쉼표');
  eq(LK.textOf(ev, 2), 'C4:2 D4:2 3(E4 F4 G4):4 A4:8 | 3(C5 r B4):8 3(A4 G4 F4):4 E4:4', '글로 왕복');
  eq(LK.shiftText('3(C4 D4 E4):4 F4:12', 2), '3(D4 E4 Gb4):4 G4:12', '괄호 안도 옮긴다');
  ok(LK.parseNotes('3(C4 D4):4 C4:12').errors.length && LK.parseNotes('3(C4 D4 E4):3 C4:13').errors.length, '셋이 아니거나 길이가 2 · 4 · 8이 아니면 잘못');
  eq([4 / 3, 8 / 3, 16 / 3].map((p) => Math.round(LK.beatTime(p, 0.66) * 1000)), [333, 667, 1333], '셋잇단은 박을 고르게 (스윙으로 늦추지 않는다)');
  eq(Math.round(LK.beatTime(2, 0.66) * 100), 66, '8분 뒷박은 스윙대로');
});
test('셋잇단 리듬: 셋잇단 8분 · 8분+끝 셋잇단 · 4분 셋잇단 틀 · 앞당김 · 길게 끌기와는 안 섞는다 · 모양 음에 표시', () => {
  const t8 = SO.frame('t8', 8, false, 0, 0);
  eq([Math.round(t8.a * 3), t8.items.length, t8.items.map((it) => it.tri.k).join('')], [4, 5, '12012'], '셋잇단 8분 두 박: 첫 음(A) 3분의 4칸 + 다섯');
  const e8t = SO.frame('e8t', 16, false, 0, 0);
  eq([e8t.a, e8t.items.filter((it) => !it.tri).length, e8t.items.filter((it) => it.tri).length], [2, 5, 3], '8분 + 끝 박 셋잇단');
  eq(SO.frame('q3', 12, false, 0, 0), null, '4분 셋잇단은 두 박 단위');
  ok(!SO.frame('t8', 8, false, 0, 1) && !SO.frame('t8', 8, true, 1, 0), '앞당겨 도착 · 길게 끌기와 섞지 않는다');
  const g = SO.gapsOf(SO.prepSlots(slotsOf(IIVI, C, [62, 59, 60, 59])))[0];
  g.ctx = SO.ctxFor(SO.prepSlots(slotsOf(IIVI, C, [62, 59, 60, 59])), 64, 0);
  const v = SO.variants(g, g.ctx, { p: 'scale', a: 'enclose', r: 'e8t', x: 0 });
  ok(v.length, '맞는 모양이 있다');
  const ev = v[0].events;
  eq(ev.slice(-3).map((e) => e.tri && e.tri.k), [0, 1, 2], '끝 박 셋 음에 셋잇단 표시');
  eq(SO.snap3(ev.reduce((s2, e) => s2 + e.len, 0)), 16, '길이 합');
});
test('고정 잇기(클리셰): A에서 거리로 적고 첫 음은 A · 잇기보다 짧으면 B까지 쉼표 · 길면 자름 · 조합 대신 그대로', () => {
  ok(!SO.cleanPick({ f: [[2, 4]] }), '첫 음이 A가 아니면 안 된다');
  const p = SO.cleanPick({ f: [[0, 2], [2, 2], [null, 4], [3, 4 / 3, 4, 0], [5, 4 / 3, 4, 1], [7, 4 / 3, 4, 2]], id: 'iiVI-guide' });
  ok(p && p.f.length === 6 && p.id === 'iiVI-guide', '깨끗하게');
  const r = SO.resolve({ a: 62, span: 16, b: 59 }, null, p);
  eq(r.option.events.map((e) => [e.midi, Math.round(e.len * 3)]), [[62, 6], [64, 6], [null, 12], [65, 4], [67, 4], [69, 4], [null, 12]], '라인 뒤는 B까지 쉼표');
  eq(SO.resolve({ a: 62, span: 4, b: 59 }, null, p).option.events.map((e) => e.midi), [62, 64], '잇기가 짧으면 자른다');
  ok(/클리셰/.test(SO.describe(p)), '글');
});
test('라인 놓기(lickLayout): 칸 첫 박에 시작하는 라인 음이 목표음 · 거기서 다음 목표음까지 고정 잇기 · 첫 박에서 시작 안 하면 null · compose는 고정 잇기를 그대로', () => {
  const slots = slotsOf(IIVI, C, [null, null, null, null]);
  const lick = LK.get('iiVI-arp');
  const notes = lick.notes.map((n) => ({ t: n.bar * 16 + n.at, len: n.len, midi: n.midi, tri: n.tri || null }));
  const lay = SO.lickLayout(slots, notes, 0, 64, lick.id);
  ok(lay && lay.targets[0].i === 0 && lay.targets.every((x) => notes.some((n) => n.t === slots[x.i].start && n.midi === x.midi)), '목표음 = 칸 첫 박의 라인 음');
  lay.picks.forEach((x, k) => {
    const end = k + 1 < lay.picks.length ? slots[lay.picks[k + 1].i].start : 64;
    eq(SO.snap3(x.pick.f.reduce((s2, e) => s2 + e[1], 0)), end - slots[x.i].start, `잇기 ${k} 길이`);
    eq(x.pick.f[0][0], 0, '첫 음 A');
  });
  eq(SO.lickLayout(slots, notes.map((n) => Object.assign({}, n, { t: n.t + 2 })), 0, 64), null, '첫 박에서 시작하지 않으면 null');
  const tg = [null, null, null, null];
  lay.targets.forEach((x) => { tg[x.i] = x.midi; });
  const picks = [];
  lay.picks.forEach((x) => { picks[x.i] = x.pick; });
  const out = SO.compose(slotsOf(IIVI, C, tg, picks), SO.cleanPlan({ base: 4, phrase: 2, seed: 3 }), () => 0.4);
  ok(out.every((x) => !lay.picks.some((y) => y.i === x.i)), 'compose는 고정 잇기를 새로 짜지 않는다');
  const b = SO.build(slotsOf(IIVI, C, tg, picks));
  eq(b.notes.map((n) => n.midi), lick.notes.map((n) => n.midi), '곡에서 울리는 음 = 라인 음');
});

test('재즈 4음(바이마르 DB): A의 도수로 시작하는 많은 모양 차례 · 세 걸음 그대로 · 코드 종류 · 통계가 없으면 모양 없음', () => {
  { const ps0 = SO.prepSlots(slotsOf(IIVI, C, [65, 59, 64, 59])); const g0 = SO.gapsOf(ps0)[1]; g0.ctx = SO.ctxFor(ps0, 64, g0.start); eq(SO.variants(g0, g0.ctx, { p: 'jazz4', a: 'step', r: 'e8', x: 0 }).length, 0, '통계를 안 읽었으면 모양 없음'); }
  require(path.join(__dirname, '..', 'js', 'jazzstats.js'));
  const ps = SO.prepSlots(slotsOf(IIVI, C, [65, 59, 64, 59]));
  const g = SO.gapsOf(ps)[1]; // G7: B(3도) → C(maj7의 7은 B: 다음 칸)
  g.ctx = SO.ctxFor(ps, 64, g.start);
  const cs = SO.cellsOf(g.ctx(0).chord, mod(g.a - 7, 12));
  eq(cs.fam, 'dom');
  ok(cs.list.length >= 2 && cs.list[0][1] >= cs.list[1][1], '많은 것부터');
  const v = SO.variants(g, g.ctx, { p: 'jazz4', a: 'step', r: 'e8', x: 0 });
  ok(v.length, '모양이 있다');
  v.forEach((o) => { const ds = cs.list[o.how][0]; eq([o.seq[0] - g.a, o.seq[1] - o.seq[0], o.seq[2] - o.seq[1]], ds, `모양 ${o.how} 세 걸음`); });
  eq(SO.cellLabel('dom', 4, [-2, -2, -2]), '3 ↓9 ↓R ↓♭7');
  eq([SO.cellFam(TH.parseChord('G7')), SO.cellFam(TH.parseChord('Cmaj7')), SO.cellFam(TH.parseChord('C6')), SO.cellFam(TH.parseChord('Dm7')), SO.cellFam(TH.parseChord('Bm7b5'))], ['dom', 'maj', 'maj', 'min7', null]);
});

test('리뷰(rv17) 고친 것: 앞당긴 B → 셋잇단 A는 다시 친다(저장 글이 깨지지 않게) · 4분 셋잇단은 1·3박에서만 · 셋잇단 뒤 붙임줄 · 16분 셋잇단 없음 · 클리셰 따라 하기 · 지판 밖은 옥타브째', () => {
  const sl = slotsOf(IIVI, C, [62, 59, 60, 59], [{ p: 'scale', a: 'step', r: 'e8', x: 1 }, { p: 'scale', a: 'step', r: 't8', x: 0 }]);
  const b = SO.build(sl);
  ok(b.gaps[0].res.option.antic && b.gaps[1].res.combo.r === 't8', '앞당김 + 셋잇단');
  const text = LK.textOf(LK.eventsOf(b.notes), 4);
  const back = LK.parseNotes(text);
  eq([back.errors, back.notes.length], [[], b.notes.length], `저장 글이 다시 읽힌다: ${text.slice(0, 60)}`);
  const odd = slotsOf('| C / / G7 | C / / G7 | C | C |', C, [60, 59, 60, 59, 60, 60]);
  const ps = SO.prepSlots(odd);
  const g = SO.gapsOf(ps)[1];
  g.ctx = SO.ctxFor(ps, 64, g.start);
  eq([g.start % 8, SO.variants(g, g.ctx, { p: 'scale', a: 'step', r: 'q3', x: 0 }).length], [4, 0], '4박에서 시작하는 잇기에는 4분 셋잇단이 없다');
  ok(LK.parseNotes('3(C4 D4 E4):8 ~E4:8').errors.length && LK.parseNotes('C4:2 3(D4 E4 F4):2 G4:12').errors.length && LK.parseNotes('C4:2 3(D4 E4 F4):4 G4:10').errors.length, '셋잇단 뒤 붙임줄 · 16분 셋잇단 · 박 머리가 아닌 셋잇단은 잘못');
  const r = SO.resolve({ a: 77, span: 8, b: 76 }, null, { f: [[0, 2], [5, 2], [-2, 4]] });
  eq(r.option.events.map((e) => e.midi), [77, 70, 75], '지판 밖(82)은 옥타브 아래로 (한 음 끌기가 되지 않게)');
  // 되풀이 프레이즈는 클리셰(고정) 잇기를 따라 하지 않는다
  const t8 = [62, 67, 64, 64, 62, 67, 64, 64];
  const picks = [{ f: [[0, 4], [2, 4], [3, 4], [5, 4]], id: 'x' }, { f: [[0, 8], [-2, 8]], id: 'x' }];
  const out = SO.compose(slotsOf(IIVI + IIVI.slice(1), C, t8, picks), SO.cleanPlan({ base: 4, phrase: 2, seed: 5 }), () => 0.3);
  ok(out.every((x) => !(x.pick && x.pick.f)), '따라 하는 쪽에 고정 잇기를 옮겨 붙이지 않는다');
  // 목표음을 다른 음높이로 바꾸면 고정 잇기는 뺀다 (같은 음 다른 자리면 그대로)
  const Song = globalThis.TT.Song;
  const song = Song.fromProgression({ text: IIVI, key: C, name: 't' });
  song.setTargets([{ i: 0, place: { string: 2, fret: 3 } }], { auto: true }); // D4
  song.setSolos([{ i: 0, pick: { f: [[0, 8], [2, 8]], id: 'x' } }]);
  song.setTarget(0, { string: 3, fret: 7 }); // D4 다른 자리
  ok(song.soloOf(0) && song.soloOf(0).f, '같은 음 다른 자리: 그대로');
  song.setTarget(0, { string: 2, fret: 5 }); // E4
  eq(song.soloOf(0), null, '다른 음높이: 뺀다');
});

test('12-07 달리기 잇기: 첫 음 A(목표음 길이) · 길이 합 · 마지막 음은 B 바로 옆(반음 · 한 칸 · 재료 이웃) · 같은 음 되풀이 없음 · 셋잇단은 박 머리부터', () => {
  let n = 0;
  for (const prog of [IIVI, '| Cmaj7 A7 | Dm7 G7 |', '| C7 | F7 | C7 | G7 |']) {
    for (const tl of SO.RUN_TL) for (const mat of SO.RUN_MAT) for (const rh of Object.keys(SO.RUN_RH)) for (const sq of SO.RUN_SQ) for (const dir of [1, -1]) {
      const b = SO.build(slotsOf(prog, C, [65, 59, 64, 59], [0, 1, 2, 3].map(() => ({ k: 'run', tl, mat, rh, sq, dir }))));
      b.gaps.forEach((g) => {
        const ev = g.res.option.events;
        eq(ev[0].midi, g.a, 'A');
        eq(SO.snap3(ev.reduce((s2, e) => s2 + e.len, 0)), g.span, '길이');
        if (ev.length < 2) return;
        n++;
        const ms = ev.map((e) => e.midi);
        ok(Math.abs(ms[ms.length - 1] - g.b) <= 4 && ms[ms.length - 1] !== g.b, `착지 ${ms[ms.length - 1]} → ${g.b}`);
        for (let i = 1; i < ms.length; i++) ok(ms[i] !== ms[i - 1], '같은 음 되풀이');
        if (rh === 't8') ok(ev[0].len % 4 === 0 && ev.slice(1).every((e) => e.tri), '셋잇단');
      });
    }
  }
  ok(n > 1000, `달린 잇기 ${n}개`);
  eq(SO.cleanPick({ k: 'run', tl: 3, mat: 'x', rh: 'q', sq: 9, dir: 5 }), SO.RUN_DEFAULT && { k: 'run', tl: 4, mat: 'pent', rh: 'e8', sq: 0, dir: 1 }, '모르는 값은 기본');
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
