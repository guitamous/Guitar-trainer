/* share.js 단위 테스트 — node tests/share.test.js (곡 링크: 줄이기 · 되돌리기 · 깨진 링크) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'licks', 'draft', 'song', 'share'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { share: SH, Song, presets: PR } = globalThis.TT;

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
    const rc = Song.fromProgression({ text: PR.textIn(PR.byId('rhythm-changes'), 10), key: { pc: 10, mode: 'major' }, name: 'rc' });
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

  await test('멜로디(12-10 밤, 프리 모드의 [멜로디 찍기])도 링크에 같이 간다: 마디마다 음 글 · 누른 자리 그대로', async () => {
    const g = Song.fromProgression({ text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |', key: C, name: '멜로디 시험' });
    ok(g.setTune({ bars: ['D4:4 F4:4 A4:4 C5:4', 'B4:12 G4:4', 'E4:16'], places: [[[3, 7], [3, 10], [2, 10], [2, 13]], [[2, 12], [2, 8]], [[1, 0]]] }));
    const url = await SH.songLink(g.toJSON(), 'x');
    const back = Song.fromJSON(await SH.songFromHash(url.slice(url.indexOf('#'))));
    eq(back.tune, g.tune);
  });

  await test('캡처 받기 도구(12-12, tools/capture-link.js · docs/capture.md): Claude가 읽은 줄 · 프렛 → 확인 표(키와 코드에서의 도수) · 멜로디를 담은 곡의 링크 → 그대로 읽힌다 · 틀린 것은 링크 없이 까닭만', async () => {
    const CL = require(path.join(__dirname, '..', 'tools', 'capture-link.js'));
    const read = { name: '캡처 시험', key: 'E', mode: 'major', bpm: 80, chords: ['E7', 'A7 E7'], bars: [[['r', 1], [4, 8, 1], [4, 9, 2], [3, 9, 4], ['r', 8]], [['3', [[3, 9], null, [2, 7]], 4], [1, 0, 4], ['r', 8]]] };
    const r = CL.build(read);
    eq(r.errors, []);
    ok(r.rows[0].includes('4번줄 8프렛 Bb3 (키 ♭5 · E7의 ♭5)') && r.rows[0].includes('3번줄 9프렛 E4 (키 1 · E7의 1)'), r.rows[0]);
    ok(r.rows[1].includes('셋잇단') && r.rows[1].includes('2번줄 7프렛 Gb4 (키 2 · A7의 6)'), r.rows[1]);
    const url = await CL.link(r.song);
    ok(url.startsWith('https://guitamous.github.io/Guitar-trainer/#song=z'), url.slice(0, 60));
    const g = Song.fromJSON(await SH.songFromHash(url.slice(url.indexOf('#'))));
    eq(g.tune.bars, ['r:1 Bb3:1 B3:2 E4:4 r:8', '3(E4 r Gb4):4 E4:4 r:8']);
    eq(g.tune.places, [[[4, 8], [4, 9], [3, 9]], [[3, 9], [2, 7], [1, 0]]]);
    eq([g.name, g.groove.bpm, g.key.pc], ['캡처 시험', 80, 4]);
    const bad = CL.build({ key: 'E', chords: ['E7'], bars: [[[7, 3, 4], [1, 20, 4], [2, 3, 4]]] });
    ok(!bad.song && bad.errors.some((x) => x.includes('7번줄')) && bad.errors.some((x) => x.includes('20프렛')) && bad.errors.some((x) => x.includes('합치면')), bad.errors.join(' / '));
  });

  console.log(`\n${pass}개 통과, ${fail}개 실패`);
  process.exit(fail ? 1 : 0);
})();
