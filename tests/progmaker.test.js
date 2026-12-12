/* progmaker.js 단위 테스트 — node tests/progmaker.test.js (진행 메이커: 복잡성 단계로 진행 · 키 · 빠르기 · 드럼을 돌린다. docs/roadmap.md §11)
 * 듣기 좋은지는 사용자가 정한다. 여기서는 "곡으로 읽힌다 · 단계마다 지킬 것을 지킨다 · 홀로 남는 도미넌트가 없다"까지 본다 */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'progmaker'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { Song, progmaker: PM, theory: TH } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const mod = (n, m) => ((n % m) + m) % m;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const many = (level, k = 200, o = {}) => { const rng = rngOf(level * 1000 + 17); return Array.from({ length: k }, () => PM.make(Object.assign({ level, rng }, o))); };
const flat = (r) => r.raw.flatMap((bar) => bar);

console.log('진행 메이커');

test('어느 단계든 곡으로 읽힌다: 마디 수 · 박 4 · 고른 키', () => {
  for (let lv = 0; lv <= 4; lv++) {
    many(lv, 120).forEach((r) => {
      const song = Song.fromProgression({ text: r.text, key: r.key });
      ok(song, `못 읽음: ${r.text}`);
      ok(song.bars.length === r.bars, `${r.bars}마디가 아님: ${r.text}`);
      ok(r.raw.every((bar) => bar.reduce((n, c) => n + c.b, 0) === 4), `박이 4가 아님: ${r.src}`);
      ok([8, 16].includes(r.bars));
      ok(r.bpm >= 60 && r.bpm <= 140, `빠르기 ${r.bpm}`);
    });
  }
});

test('으뜸 화음으로 시작한다 (첫 마디 첫 코드 = I · i)', () => {
  for (let lv = 0; lv <= 4; lv++) many(lv, 150).forEach((r) => ok(r.raw[0][0].r === 0, `${lv}단계: ${r.src}`));
});

test('0단계는 I · IV · V 3화음만 (마이너는 i · iv · V)', () => {
  many(0, 200).forEach((r) => {
    flat(r).forEach((c) => {
      ok([0, 5, 7].includes(c.r), `${r.src}`);
      ok(['maj', 'm'].includes(c.q), `3화음이 아님: ${r.src}`);
      if (r.key.mode === 'minor') ok(c.q === (c.r === 7 ? 'maj' : 'm'), `마이너 i · iv · V가 아님: ${r.src}`);
    });
    ok(r.raw.every((bar) => bar.length === 1), '0단계는 마디에 코드 하나');
  });
});

test('1단계는 키 안 코드만 (4화음)', () => {
  const DIA = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  many(1, 200).forEach((r) => flat(r).forEach((c) => {
    ok(DIA[r.key.mode].includes(c.r), `키 밖: ${r.src}`);
    ok(!['maj', 'm', 'dim'].includes(c.q), `3화음: ${r.src}`);
  }));
});

test('단계가 오를수록 키 밖 코드가 늘어난다', () => {
  const DIA = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const outRate = (lv) => { let a = 0; let n = 0; many(lv, 200, { mode: 'major' }).forEach((r) => flat(r).forEach((c) => { n++; if (!DIA.major.includes(c.r) || (c.q === '7' && c.r !== 7)) a++; })); return a / n; };
  const rates = [0, 1, 2, 3, 4].map(outRate);
  console.log('      키 밖 비율: ' + rates.map((x) => (100 * x).toFixed(0) + '%').join(' · '));
  ok(rates[0] === 0 && rates[1] === 0, '0 · 1단계는 키 밖이 없다');
  ok(rates[2] > 0.08 && rates[3] > rates[2] && rates[4] > rates[3], '2 → 3 → 4로 늘어난다');
});

test('세컨더리 · 대리 도미넌트는 홀로 남지 않는다 (다음 코드로 5도 아래 · 반음 아래로 풀린다)', () => {
  for (let lv = 2; lv <= 4; lv++) {
    many(lv, 200).forEach((r) => {
      const all = flat(r);
      all.forEach((c, i) => {
        if (!['7', '7alt'].includes(c.q) || c.lock || c.bor) return;
        if (c.r === 7) return; // 키의 V (뼈대의 D)는 다음이 무엇이든
        if (r.key.mode === 'minor' && c.r === 10) return; // 마이너의 ♭VII7 (키 안)
        const nx = all[(i + 1) % all.length];
        const d = mod(c.r - nx.r, 12);
        ok(d === 7 || d === 1, `${lv}단계 홀로 남은 ${TH.pretty(c.q)} (r ${c.r} → ${nx.r}): ${r.src}`);
      });
    });
  }
});

test('모달 인터체인지 뼈대는 3단계부터 (3단계 가끔 · 4단계 더 자주), 키는 열두 키 다', () => {
  const share = (lv) => many(lv, 300).filter((r) => r.modals.length).length / 300;
  const s = [0, 1, 2, 3, 4].map(share);
  console.log('      모달 뼈대가 든 곡: ' + s.map((x) => (100 * x).toFixed(0) + '%').join(' · '));
  ok(s[0] === 0 && s[1] === 0 && s[2] === 0, '2단계까지는 없다');
  ok(s[3] > 0.3 && s[4] > s[3], '3단계 가끔 · 4단계 더 자주');
  const keys = new Set(many(2, 300).map((r) => r.key.pc));
  ok(keys.size === 12, `키 ${keys.size}가지`);
});

test('같은 씨앗이면 같은 진행 · 다른 씨앗이면 대개 다르다', () => {
  const a = PM.make({ level: 3, rng: rngOf(5) });
  const b = PM.make({ level: 3, rng: rngOf(5) });
  ok(a.text === b.text && a.bpm === b.bpm && a.drumPattern === b.drumPattern);
  const set = new Set(many(2, 50).map((r) => r.src));
  ok(set.size > 40, `50번에 ${set.size}가지`);
});

test('마디 수 · 조 · 키를 정해 줄 수 있다', () => {
  const r = PM.make({ level: 2, bars: 8, mode: 'minor', keyPc: 4, rng: rngOf(3) });
  ok(r.bars === 8 && r.key.mode === 'minor' && r.key.pc === 4, JSON.stringify(r.key));
  ok(/^\| Em/.test(r.text), r.text);
});

test('드럼: 0단계는 팝 쪽, 3단계부터는 재즈 쪽 (스윙 · 보사 · 투필)', () => {
  many(0, 100).forEach((r) => ok(['rock8', 'ballad', 'shuffle', 'bossa'].includes(r.drumPattern), r.drumPattern));
  many(4, 100).forEach((r) => ok(['swing', 'bossa', 'two'].includes(r.drumPattern), r.drumPattern));
});

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
