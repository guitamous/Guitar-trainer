/* share.js 단위 테스트 — node tests/share.test.js (곡 링크: 줄이기 · 되돌리기 · 깨진 링크) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'lines', 'draft', 'song', 'share'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { share: SH, Song } = globalThis.TT;
// 리듬 체인지 B♭ 32마디 (앱의 내장 진행은 12-17에 뺐다)
const RHYTHM_CHANGES = '| Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Cm7 F7 | Bb6 | D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7 | Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Cm7 F7 | Bb6 |';

let pass = 0;
let fail = 0;
async function test(name, fn) {
  try { await fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }

(async () => {
  console.log('곡 링크 (share.js)');
  const C = { pc: 0, mode: 'major' };
  const song = Song.fromProgression({ text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |', key: C, name: 'ii–V–I 솔로 연습' });
  song.setTargets([{ i: 0, place: { string: 1, fret: 1 } }, { i: 1, place: { string: 1, fret: 7 } }, { i: 2, place: { string: 1, fret: 0 } }]);
  song.groove = { bpm: 132, drums: true, click: false, drumPattern: 'swing', drumSwing: 60 };
  const data = song.toJSON();

  await test('곡 → 링크 → 곡: 코드 · 목표음 · 템포 · 이름이 그대로 (줄여서: z)', async () => {
    const url = await SH.songLink(data, 'https://example.test/app/');
    ok(/^https:\/\/example\.test\/app\/#song=z[A-Za-z0-9_-]+$/.test(url), url.slice(0, 80));
    const back = await SH.songFromHash(url.slice(url.indexOf('#')));
    eq(back, data, '그대로');
    const g = Song.fromJSON(back);
    eq([g.name, g.filled, g.toText()], ['ii–V–I 솔로 연습', 3, song.toText()]);
  });
  await test('긴 곡(리듬 체인지 32마디, 칸마다 목표음)도 링크가 짧다 (3000자 안)', async () => {
    const rc = Song.fromProgression({ text: RHYTHM_CHANGES, key: { pc: 10, mode: 'major' }, name: 'rc' });
    const n = rc.length;
    rc.setTargets(Array.from({ length: n }, (_, i) => ({ i, place: { string: 2, fret: 3 + (i % 5) } })));
    const url = await SH.songLink(rc.toJSON(), 'https://g.test/');
    ok(url.length < 3000, `${url.length}자 (${n}칸)`);
    eq(await SH.songFromHash(url.slice(url.indexOf('#'))), rc.toJSON());
  });
  await test('예전 링크에 든 이 곡 연습(12-11에 연습 탭과 같이 지웠다)은 읽을 때 버린다: 곡은 그대로', async () => {
    const old = Object.assign(JSON.parse(JSON.stringify(data)), { drills: [{ id: 'd1', name: '2~3마디 3도', a: 1, b: 2, rule: { mat: 'scale' }, bpm: [64, 112] }] });
    const url = await SH.songLink(old, 'https://g.test/');
    const g = Song.fromJSON(await SH.songFromHash(url.slice(url.indexOf('#'))));
    eq(g.toJSON(), data);
  });
  await test('그대로(j) 글도 읽는다 (줄이기를 못 하는 브라우저에서 만든 링크)', async () => {
    const raw = Buffer.from(JSON.stringify({ v: 1, song: data })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    eq(await SH.songFromHash('#song=j' + raw), data);
  });
  await test('곡 링크가 아니면 undefined · 깨진 링크(잘림 · 이상한 글 · 다른 판)는 null · 던지지 않는다', async () => {
    eq(await SH.songFromHash(''), undefined);
    eq(await SH.songFromHash('#top'), undefined);
    const url = await SH.songLink(data, 'x');
    const code = url.slice(url.indexOf('#song=') + 6);
    eq(await SH.songFromHash('#song=' + code.slice(0, Math.floor(code.length / 2))), null, '반만');
    eq(await SH.songFromHash('#song=zzz!!'), null, '이상한 글');
    eq(await SH.songFromHash('#song='), null, '빈 글');
    eq(await SH.songFromHash('#song=' + (await SH.pack({ v: 2, song: data }))), null, '다른 판');
    eq(await SH.songFromHash('#song=' + (await SH.pack({ v: 1, song: 'x' }))), null, '곡이 아님');
  });
  await test('Song.fromJSON이 못 읽는 곡(박 합이 4가 아님)은 앱에서 거른다: 링크 글은 읽혀도 곡은 null', async () => {
    const bad = JSON.parse(JSON.stringify(data));
    bad.bars[0][0].b = 3;
    const url = await SH.songLink(bad, 'x');
    const d = await SH.songFromHash(url.slice(url.indexOf('#')));
    ok(d && Song.fromJSON(d) === null);
  });

  await test('예전 링크에 든 멜로디(tune) · 스탠더드(std) · 솔로 계획(plan) · 칸의 솔로 잇기(o) · 자동 목표음 표시(ta)는 12-17 밤에 지운 것: 읽을 때 버리고 곡은 그대로', async () => {
    const old = JSON.parse(JSON.stringify(data));
    old.tune = { bars: ['D4:4 F4:4 A4:4 C5:4', 'B4:12 G4:4', 'E4:16', 'r:16'], places: [[[3, 7], [3, 10], [2, 10], [2, 13]], [[2, 12], [2, 8]], [[1, 0]], []] };
    old.std = 'autumn';
    old.plan = { a: 0, b: 3, style: 'bebop' };
    old.bars.forEach((bar) => bar.forEach((c) => { c.o = 1; c.ta = 1; }));
    const url = await SH.songLink(old, 'https://g.test/');
    const g = Song.fromJSON(await SH.songFromHash(url.slice(url.indexOf('#'))));
    ok(g, '읽힌다');
    eq(g.toJSON(), data);
  });

  console.log(`\n${pass}개 통과, ${fail}개 실패`);
  process.exit(fail ? 1 : 0);
})();
