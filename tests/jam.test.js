/* jam.js 단위 테스트 — node tests/jam.test.js (잼 파트너: 곡의 진행 위에서 혼자 솔로를 지어 들려주는 머신. docs/jam.md)
 * 12-10 오후부터: 말투(비밥 · 노래하듯 · 블루지) · 블루노트 · 주법 · 머릿속 글도 따진다. 말투의 숫자는 처음 값이라 여기서는 "곡에 따라 기운다 · 말투마다 다르다 · 규칙을 지킨다"까지만 본다
 * 소리는 못 듣는다. 지은 줄을 숫자로 따진다: 숨 · 센 자리의 코드톤 · 걸음 · 리듬이 한 가지로 굳지 않는지 · 음역 · 세기 · 타이밍 · 빠르기에 맞는 쪼개기.
 * 리듬은 실제 재즈 솔로에서 센 표(js/jamdata.js)에서 오고, 걸음 · 모양 · 빠르기별 쪼개기 · 변주의 비율은 그 솔로들의 숫자(jamData.ref)와 견줘 맞췄다.
 * 여기서 지키는 것은 "엉망이 아니다 · 맞춰 둔 숫자에서 멀어지지 않았다"까지다. 좋은지는 사용자가 들어 보고 정한다.
 * 시간은 틱으로 센다: 한 박 12틱 (8분 6 · 셋잇단 4 · 16분 3), 한 마디 48틱 */
'use strict';
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'licks', 'jamdata', 'jam'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { presets: PR, Song, jam: JAM, jamData: JD } = globalThis.TT;
const TPB = JAM.TPB;
const BAR = JAM.BAR;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); if (A !== B) throw new Error(`${msg ? msg + ': ' : ''}${A} ≠ ${B}`); }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const mod = (n, m) => ((n % m) + m) % m;
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const pct = (a, b) => (100 * a) / b;
// 고정 난수 (같은 씨앗이면 같은 줄)
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 진행 글 → 박마다 { chord, key, start, beatInBar } (앱의 시간표와 같은 모양)
function chartOf(text, key, semis = 0) {
  const song = Song.fromProgression({ text, key });
  if (semis) song.transpose(semis);
  const n = song.barSlots(song.barsTotal - 1)[1] + 1;
  const beats = [];
  for (let i = 0; i < n; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) beats.push({ chord: v.chord, key: v.key, start: b === 0, beatInBar: beats.length % 4 }); }
  return beats;
}
const KC = { pc: 0, mode: 'major' };
const P = (id) => [PR.byId(id).text, PR.byId(id).key];
const SONGS = [
  ['ii–V–I', '| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC, 140],
  ['블루스', ...P('blues-bird'), 120],
  ['AABA', ...P('aaba-standard'), 160],
  ['마이너 16', ...P('minor-16'), 100],
  ['리듬 체인지', ...P('rhythm-changes'), 200],
  // 예전 '연습 테스트 곡 (경우 모음 28마디)': 12-11에 진행 목록에서 지웠다. 여러 경우(반 마디 · 한 박 코드, 세컨더리, 릴레이티드 ii–V, 빌려 온 코드, 마이너 ii–V, 대리, 3화음, 경과 디미니시, ♭9 · sus4, E♭ 전조)가 모여 있어 글을 여기 남긴다
  ['테스트 곡', '| Dm7 | G7 | Cmaj7 | Cmaj7 | Cmaj7 A7 | Dm7 G7 | Gm7 C7 | Fmaj7 | Fm7 Bb7 | Cmaj7 | Bm7b5 E7 | Am7 | Em7 A7 Dm7 G7 | Dm7 G7 Db7 | Cmaj7 | Cmaj7 | C | Am | F | G | Cmaj7 C#dim7 | Dm7 D#dim7 | Em7 A7b9 | Dm7 G7sus4 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 | Dm7 G7 |', KC, 120],
  ['한 코드', '| Cmaj7 |', KC, 90],
  ['두 마디', '| Am7 | D7 |', { pc: 7, mode: 'major' }, 70],
  ['세 마디', '| C | F | G |', KC, 110],
  ['다섯 마디', '| Dm7 | G7 | Cmaj7 | A7 | Dm7 G7 |', KC, 130],
];
const SWING = 0.64;
// 한 곡을 seeds번(씨앗마다 처음부터) 돌려 지은 말(log)과 낸 음(played)을 모은다. opts.bpm으로 빠르기를 바꿀 수 있다
const cache = new Map();
function run(sg, seeds = 12, opts = {}) {
  const key = sg[0] + seeds + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const [, text, k] = sg;
  const bpm = opts.bpm || sg[3];
  const chart = chartOf(text, k);
  const W = chart.length;
  const out = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: opts.from || 0, bpm: () => bpm, rng: rngOf(seed * 7919), styles: !!opts.styles, cycle: W });
    const total = Math.max(W * 4, 96);
    const played = [];
    for (let b = opts.from || 0; b < total; b++) ses.notesAt(b, { swing: opts.swing == null ? SWING : opts.swing }).forEach((x) => played.push(Object.assign({ b }, x)));
    out.push({ total, played, log: ses.log.filter((p) => p.notes[0].tick < total * TPB), chart, W, bpm });
  }
  cache.set(key, out);
  return out;
}
const all = () => [].concat(...SONGS.map((sg) => run(sg)));
const phrases = () => [].concat(...all().map((x) => x.log));

console.log('잼 파트너 (jam.js)');

test('리듬 표(jamdata.js): 실제 솔로에서 센 마디 리듬 · 출처 표시 · 여덟 칸 · 이어짐은 표 안의 모양끼리 · 음 길이 표', () => {
  ok(/Weimar Jazz Database/.test(JD.source) && /ODbL/.test(JD.source), '출처');
  const d = JD.swing;
  ok(d.solos > 300 && d.phrases > 8000, `솔로 ${d.solos} · 프레이즈 ${d.phrases}`);
  ['first', 'mid', 'last', 'single'].forEach((r) => {
    const ks = Object.keys(d[r]);
    ok(ks.length >= 30, `${r} ${ks.length}가지`);
    ks.forEach((m) => { ok(/^[x.]{8}$/.test(m), `${r} ${m}`); ok(d[r][m] >= 4, `${r} ${m}: ${d[r][m]}번`); });
  });
  ['first', 'last', 'single'].forEach((r) => Object.keys(d[r]).forEach((m) => ok(m.includes('x'), `${r}에 빈 마디`)));
  // 실제 프레이즈의 생김새: 첫 마디는 뒤쪽 절반에서 시작하는 것이 더 많고(당겨 들어가기), 끝 마디는 첫 박 언저리에서 끝나는 것이 많다
  const sum = (o, f) => Object.entries(o).reduce((a, [m, n]) => a + (f(m) ? n : 0), 0);
  ok(sum(d.first, (m) => m.indexOf('x') >= 4) > sum(d.first, (m) => m.indexOf('x') < 4), '첫 마디는 당겨 시작하는 쪽이 많다');
  ok(sum(d.last, (m) => m.lastIndexOf('x') <= 3) > sum(d.last, (m) => m.lastIndexOf('x') > 3), '끝 마디는 앞쪽에서 끝나는 쪽이 많다');
  Object.entries(d.next).forEach(([prev, o]) => {
    ok(prev in d.first || prev in d.mid, `next의 앞 모양 ${prev}`);
    Object.entries(o).forEach(([r, t]) => { ok(r === 'mid' || r === 'last', r); Object.keys(t).forEach((m) => ok(m in d[r], `next ${prev} → ${r} ${m}`)); });
  });
  for (let g = 2; g <= 8; g++) { ok(Array.isArray(d.hold[g]) && d.hold[g].length === g, `hold[${g}]`); ok(d.hold[g].reduce((a, b) => a + b, 0) > 50, `hold[${g}] 횟수`); }
  eq(d.final.length, 16);
  ok(d.final[0] > d.final[1] && d.final[1] > d.final[2], '끝 음은 짧은 것이 제일 많다');
});

test('견줄 숫자(jamData.ref): 빠르기마다의 쪼개기 · 생각 단위(종류 · 변주)가 들어 있고, 머신의 빠르기 곡선이 거기서 왔다', () => {
  const S = JD.ref.subdiv;
  ['<80', '80-100', '100-120', '120-140', '140-170', '170-210', '210+'].forEach((k) => ok(S[k] && S[k].solos >= 10 && near(S[k].eighth + S[k].triplet + S[k].tripletPart + S[k].sixteenth + S[k].finer, 100, 0.6), `subdiv ${k}`));
  ok(S['80-100'].phraseFast > S['120-140'].phraseFast && S['120-140'].phraseFast > S['170-210'].phraseFast && S['210+'].phraseFast < 3, '느릴수록 16분으로 달리는 프레이즈가 많다');
  ok(S['210+'].eighth > 80 && S['80-100'].eighth < 40, '빠를수록 8분 위주');
  // fastRate: 그 숫자를 이은 곡선 (♩150 넘으면 0)
  ok(near(JAM.fastRate(90), S['80-100'].phraseFast / 100, 0.02) && near(JAM.fastRate(110), S['100-120'].phraseFast / 100, 0.02) && near(JAM.fastRate(130), S['120-140'].phraseFast / 100, 0.02), `fastRate ${JAM.fastRate(90)} ${JAM.fastRate(110)} ${JAM.fastRate(130)}`);
  eq([JAM.fastRate(151), JAM.fastRate(300)], [0, 0]);
  ok(JAM.ornRate(100).six > JAM.ornRate(160).six && JAM.ornRate(180).six === 0 && JAM.ornRate(100).trip > JAM.ornRate(200).trip && JAM.ornRate(200).trip > 0, '꾸밈은 느릴수록 많고, 16분 꾸밈은 ♩170까지');
  const I = JD.ref.ideas;
  ok(I.n > 10000 && I.kinds.lick > 45 && I.kinds.line > 25 && near(I.kinds.melody, 6.6, 1) && near(I.kinds.rhythm, 3, 1), JSON.stringify(I.kinds));
  ok(near(I.varied, 23.5, 1) && I.variedPrev > 75 && near(I.variation.sameRhythm, 52, 4) && near(I.variation.sameContour, 59, 4), `변주 ${I.varied}% · 바로 앞 ${I.variedPrev}%`);
  ok(JD.ref.sixteenthShapes['1234'] > 30 && JD.ref.tripletRun['1'] > 85, '16분 박은 넷이 제일 많고, 셋잇단은 대개 한 박');
});

test('숨과 말의 길이는 실제 솔로의 분포에서: 숨의 칸(1박 아래 · 1~2 · 2~4 · 4~8 · 8박 넘게) · 말이 걸치는 마디 수(여섯 마디까지) · 손잡이 gap을 올리면 숨이 길어진다', () => {
  const r = rngOf(5);
  const n = 20000;
  const c = { '<1': 0, '1-2': 0, '2-4': 0, '4-8': 0, '8+': 0 };
  for (let i = 0; i < n; i++) {
    const [lo, hi] = JAM.breath(r);
    ok(lo >= 6 && hi > lo && lo % 6 === 0 && hi % 6 === 0, `숨 ${lo}~${hi}틱`);
    c[lo < TPB ? '<1' : lo < 2 * TPB ? '1-2' : lo < 4 * TPB ? '2-4' : lo < 8 * TPB ? '4-8' : '8+']++;
  }
  Object.keys(c).forEach((k) => ok(near(pct(c[k], n), JD.ref.gapBeats[k], 1.5), `숨 ${k}박: ${pct(c[k], n).toFixed(1)}% · 실제 ${JD.ref.gapBeats[k]}%`));
  const t = JD.swing.touched.slice(0, 6);
  const sum = t.reduce((a, b) => a + b, 0);
  const bars = Array(6).fill(0);
  for (let i = 0; i < n; i++) { const b = JAM.barsOf(r); ok(b >= 1 && b <= 6, `마디 수 ${b}`); bars[b - 1]++; }
  bars.forEach((x, i) => ok(near(pct(x, n), pct(t[i], sum), 1.5), `${i + 1}마디에 걸친 말 ${pct(x, n).toFixed(1)}% · 실제 ${pct(t[i], sum).toFixed(1)}%`));
  ok(t[1] > t[0] && t[1] > t[2], '두 마디에 걸친 말이 제일 많다');
  const avg = () => { const q = rngOf(9); let s = 0; for (let i = 0; i < 4000; i++) { const z = JAM.breath(q); s += z[0] + z[1]; } return s / 8000; };
  const base = avg();
  JAM.KNOB.gap = 2;
  let long;
  try { long = avg(); } finally { JAM.KNOB.gap = 1; }
  ok(near(long / base, 2, 0.15), `gap 2배: 숨 ${(base / TPB).toFixed(2)}박 → ${(long / TPB).toFixed(2)}박`);
});

test('같은 씨앗이면 같은 줄 · 다른 씨앗이면 다른 줄', () => {
  cache.clear();
  const a = run(SONGS[1], 2);
  cache.clear();
  const b = run(SONGS[1], 2);
  eq(a[0].played, b[0].played);
  ok(JSON.stringify(a[0].played) !== JSON.stringify(a[1].played), '씨앗이 달라도 같은 줄');
});

test('곡마다: 음역 G3~G5 · 한 번에 한 음(겹치지 않음) · 세기는 좁게(0.6~0.97) · 길이는 0보다 길게 · 틱은 8분 · 셋잇단 · 16분 자리', () => {
  SONGS.forEach((sg) => run(sg).forEach(({ played, log }) => {
    ok(played.length > 10, `${sg[0]}: 음이 너무 적다 ${played.length}`);
    played.forEach((x) => {
      ok(x.midi >= JAM.LO && x.midi <= JAM.HI, `${sg[0]}: 음역 밖 ${x.midi}`);
      ok(x.vel >= 0.6 && x.vel <= 0.97, `${sg[0]}: 세기 ${x.vel}`);
      ok(x.beat >= 0 && x.beat < 1, `${sg[0]}: 박 안 자리 ${x.beat}`);
      ok(x.dur >= 0.1 && x.dur <= 9, `${sg[0]}: 길이 ${x.dur}`);
    });
    const N = [].concat(...log.map((p) => p.notes));
    N.forEach((x, i) => {
      ok(Number.isInteger(x.tick) && Number.isInteger(x.len) && x.len >= 1 && [0, 3, 4, 6, 8, 9].includes(mod(x.tick, TPB)), `${sg[0]}: 틱 ${x.tick}+${x.len}`);
      if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, `${sg[0]}: 음이 겹친다 ${N[i - 1].tick}+${N[i - 1].len} → ${x.tick}`);
    });
  }));
});

test('혼자 쭉 친다: 숨은 반 박부터, 분포는 실제 솔로의 숨 그대로 · 받는 말과 리프는 숨을 따로 안 쉰다(한 마디 안에 들어온다) · 소리 나는 시간 50~78% · 음이 있는 마디 85%↑ · 말은 여섯 마디까지 · 첫 말은 한 마디 안에 시작', () => {
  const bins = { '<1': 0, '1-2': 0, '2-4': 0, '4-8': 0, '8+': 0 };
  let gapN = 0;
  SONGS.forEach((sg) => {
    let ticks = 0; let sound = 0; let bars = 0; const on = new Set();
    run(sg).forEach(({ total, log }, si) => {
      bars += total / 4; ticks += total * TPB;
      ok(log[0].gap === null && log[0].notes[0].tick < BAR, `${sg[0]}: 첫 말이 ${log[0].notes[0].tick}틱에 시작`);
      log.forEach((p, i) => {
        const N = p.notes;
        eq(p.bar, Math.floor(N[0].tick / BAR), '말의 첫 마디');
        ok(p.bars >= 1 && p.bars <= 6, `${sg[0]}: 걸친 마디 ${p.bars}`);
        N.forEach((x) => { if (x.tick >= total * TPB) return; sound += Math.min(x.len, total * TPB - x.tick); on.add(si * 1e6 + Math.floor(x.tick / BAR)); });
        if (!i) return;
        const z = log[i - 1].notes[log[i - 1].notes.length - 1];
        eq(p.gap, N[0].tick - (z.tick + z.len), '숨');
        ok(p.gap >= 6 && p.gap <= 15 * TPB, `${sg[0]} ${p.bar + 1}마디: 숨 ${p.gap}틱`);
        if (p.motif || p.mode === 'riff') ok(p.gap < 6 + BAR / p.div, `${sg[0]} ${p.bar + 1}마디: 받는 말 · 리프의 숨 ${p.gap}틱`);
        const g = p.gap / TPB;
        bins[g < 1 ? '<1' : g < 2 ? '1-2' : g < 4 ? '2-4' : g < 8 ? '4-8' : '8+']++; gapN++;
      });
    });
    ok(sound / ticks >= 0.5 && sound / ticks <= 0.78, `${sg[0]}: 소리 나는 시간 ${pct(sound, ticks).toFixed(1)}%`);
    ok(on.size / bars >= 0.85, `${sg[0]}: 음이 있는 마디 ${pct(on.size, bars).toFixed(1)}%`);
  });
  Object.keys(bins).forEach((k) => ok(near(pct(bins[k], gapN), JD.ref.gapBeats[k], 5), `숨 ${k}박: 머신 ${pct(bins[k], gapN).toFixed(1)}% · 실제 ${JD.ref.gapBeats[k]}%`));
});

test('곡이 되풀이돼도 앞 바퀴와 상관없이 계속 새로 짓는다: 네 마디 진행을 스무 바퀴 돌려도 바퀴마다 다른 줄 · 빈 바퀴는 없다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  [4242, 77, 31337].forEach((seed) => {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => 140, rng: rngOf(seed) });
    const cyc = Array.from({ length: 20 }, () => []);
    for (let b = 0; b < W * 20; b++) ses.notesAt(b, { swing: SWING }).forEach((x) => cyc[Math.floor(b / W)].push(`${b % W}:${x.beat.toFixed(2)}:${x.midi}`));
    ok(cyc.every((a) => a.length >= 3), `빈 바퀴: ${cyc.map((a) => a.length)}`);
    eq(new Set(cyc.map((a) => a.join(' '))).size, 20, '바퀴마다 다른 줄');
  });
});

test('리듬: 마디마다 표에 있는 모양 · 한 가지로 굳지 않는다 · 앞 말을 받는 말은 가끔(5~35%) · 세 번 연달아는 없음 · 당겨 시작하는 말이 절반쯤', () => {
  const d = JD.swing;
  SONGS.forEach((sg) => {
    let n = 0; let motif = 0; const sig = new Set();
    run(sg).forEach(({ log }) => {
      let runLen = 0;
      log.forEach((p) => {
        n++;
        sig.add(p.masks.join('|') + p.div);
        if (p.motif) { motif++; runLen++; } else runLen = 0;
        ok(runLen <= 2, `${sg[0]}: 받는 말 ${runLen}번 연달아`);
        p.masks.forEach((m, j) => { const r = p.mode === 'riff' ? 'mid' : p.masks.length === 1 ? 'single' : j === 0 ? 'first' : j === p.masks.length - 1 ? 'last' : 'mid'; ok(m in d[r], `${sg[0]}: ${r} 자리에 ${m}`); });
        ok(p.notes.length >= 1 && p.notes.length <= 64, `${sg[0]}: 말의 음 수 ${p.notes.length}`);
        p.seq.forEach((j) => eq(p.masks[j], p.masks[j - 1], `${sg[0]}: 앞 마디를 받는 마디의 리듬`));
      });
    });
    ok(sig.size / n >= 0.5, `${sg[0]}: 리듬 가짓수 ${sig.size}/${n}`);
    ok(motif / n >= 0.05 && motif / n <= 0.35, `${sg[0]}: 받는 말 ${pct(motif, n).toFixed(1)}%`);
  });
  const L = phrases();
  const pick = L.filter((p) => p.pickup).length / L.length;
  ok(pick >= 0.3 && pick <= 0.7, `당겨 시작 ${(100 * pick).toFixed(1)}%`);
});

test('음: 센 자리는 코드톤이거나 9도 · 13도(코드톤 75%↑. 3화음 곡은 코드톤이 셋뿐이라 조금 낮다) · 스케일 밖 음은 약한 자리에만, 다음 음으로 반음 풀림 · 말의 처음과 끝은 스케일 밖 음이 아님', () => {
  SONGS.forEach((sg) => {
    let strong = 0; let ct = 0; let out = 0; let n = 0;
    run(sg).forEach(({ log }) => log.forEach((p) => {
      const N = p.notes;
      ok(['chord', 'tension'].includes(N[0].kind), `${sg[0]} ${p.bar + 1}마디: 첫 음 ${N[0].midi}(${N[0].kind})`);
      ok(['chord', 'tension'].includes(N[N.length - 1].kind), `${sg[0]} ${p.bar + 1}마디: 끝 음 ${N[N.length - 1].midi}(${N[N.length - 1].kind})`);
      N.forEach((x, i) => {
        n++;
        if (x.strong) { strong++; if (x.kind === 'chord') ct++; else ok(x.kind === 'tension', `${sg[0]}: 센 자리에 ${x.kind}`); }
        if (x.kind === 'out') { out++; ok(!x.strong && N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `${sg[0]} ${p.bar + 1}마디: 스케일 밖 음 ${x.midi}이 안 풀린다`); }
      });
    }));
    ok(ct / strong >= 0.75, `${sg[0]}: 센 자리 코드톤 ${pct(ct, strong).toFixed(1)}%`);
    ok(out / n <= 0.18, `${sg[0]}: 스케일 밖 음 ${pct(out, n).toFixed(1)}%`);
  });
});

test('당겨 들어가 끄는 음(박의 뒤쪽 절반에서 시작해 다음 박 너머로 끄는 음)은, 거기서 코드가 바뀌면 다음 코드의 음', () => {
  let seen = 0;
  SONGS.slice(0, 6).forEach((sg) => run(sg).forEach(({ log, chart, W }) => log.forEach((p) => p.notes.forEach((x) => {
    const beat = Math.floor(x.tick / TPB);
    const here = chart[mod(beat, W)];
    const next = chart[mod(beat + 1, W)];
    if (mod(x.tick, TPB) < 6 || !next.start || next.chord.symbol === here.chord.symbol) return;
    if (x.tick + x.len >= (beat + 1) * TPB + 3) { seen++; eq(x.chord, next.chord.symbol, `${sg[0]} ${p.bar + 1}마디`); }
  }))));
  ok(seen > 30, `당겨 들어가 끄는 음이 거의 없다 ${seen}`);
});

test('실제 솔로와 견주기(맞춰 둔 숫자): 걸음 분포 · 뛴 다음 돌아오기 · 내려가는 말 · 가장 높은 음이 앞쪽 · 끝 음 길이 · 음 수에 맞는 음역 폭', () => {
  const R = JD.ref;
  const iv = Array(14).fill(0); let n = 0; let rev = 0; let same = 0; let down = 0; let up = 0; const peak = [0, 0, 0]; let fin1 = 0; let phr = 0; const amb = {};
  phrases().forEach((p) => {
    const pit = p.notes.map((x) => x.midi);
    phr++;
    if (p.notes[p.notes.length - 1].len * p.div <= 6) fin1++;
    if (pit[pit.length - 1] < pit[0]) down++; else if (pit[pit.length - 1] > pit[0]) up++;
    if (pit.length >= 3) peak[Math.min(2, Math.floor((pit.indexOf(Math.max(...pit)) / pit.length) * 3))]++;
    const b = pit.length <= 3 ? '2-3' : pit.length <= 5 ? '4-5' : pit.length <= 8 ? '6-8' : pit.length <= 12 ? '9-12' : pit.length <= 20 ? '13-20' : '21+';
    if (pit.length >= 2 && p.mode !== 'riff') (amb[b] = amb[b] || []).push(Math.max(...pit) - Math.min(...pit));
    for (let i = 1; i < pit.length; i++) {
      const d = pit[i] - pit[i - 1];
      ok(Math.abs(d) <= 12, `뜀 ${d}`);
      iv[Math.min(13, Math.abs(d))]++; n++;
      if (i >= 2) { const e = pit[i - 1] - pit[i - 2]; if (Math.abs(e) >= 5 && d) { if (Math.sign(d) !== Math.sign(e)) rev++; else same++; } }
    }
  });
  const g = (a) => [a[0], a[1], a[2], a[3] + a[4], a[5] + a[6] + a[7], a.slice(8).reduce((x, y) => x + y, 0)];
  const mine = g(iv.map((x) => (100 * x) / n));
  const real = g(R.interval);
  ['같은 음', '반음', '온음', '3도', '4~5도', '6도 넘게'].forEach((name, i) => // 12-10 밤부터 일부러 실제에서 벗어난다 (사용자: 가이드톤 위주 · 아르페지오 많이): 반음 · 온음은 실제보다 적고 3도는 많다. 같은 음 · 4~5도 · 6도 넘게만 실제 둘레에 둔다
    ok(i === 1 ? mine[i] > 10 && mine[i] < real[i] + 5 : i === 2 ? mine[i] > 15 && mine[i] < real[i] + 5 : i === 3 ? mine[i] > real[i] - 5 && mine[i] < 50 : near(mine[i], real[i], i === 5 ? 2.5 : 5), `${name}: 머신 ${mine[i].toFixed(1)}% · 실제 ${real[i].toFixed(1)}%`));
  ok(near(pct(rev, rev + same), R.leapReverse, 12), `뛴 다음 돌아옴 ${pct(rev, rev + same).toFixed(1)}% · 실제 ${R.leapReverse}%`);
  ok(near(pct(down, phr), R.contour.down, 10) && down > up, `내려가는 말 ${pct(down, phr).toFixed(1)}% · 실제 ${R.contour.down}%`);
  const pk = peak.map((x) => pct(x, peak.reduce((a, b) => a + b, 0)));
  ok(pk[0] > pk[1] && pk[0] > pk[2] && near(pk[0], R.peak[0], 12), `가장 높은 음이 앞 3분의 1에 ${pk[0].toFixed(1)}% · 실제 ${R.peak[0]}%`);
  // 끝 음 길이는 실제(8분 하나가 59%)를 일부러 안 따른다: 사용자가 듣고 "너무 뚝뚝 끊기는 부분이 좀 많아" (12-10 밤). KNOB.ring만큼 울리게 둔다. 반음 걸음도 가이드톤(KNOB.guide) 때문에 실제보다 조금 적다
  ok(pct(fin1, phr) <= 25, `끝 음이 8분 하나 ${pct(fin1, phr).toFixed(1)}%`);
  Object.keys(amb).forEach((k) => { const a = amb[k].sort((x, y) => x - y); if (a.length < 80) return; const med = a[Math.floor(a.length / 2)]; ok(near(med, R.ambitusByCount[k][1], 2), `${k}음짜리 말의 음역 폭 가운데 값 ${med} · 실제 ${R.ambitusByCount[k][1]}`); });
});

test('빠르기에 맞춘다: 느린 곡일수록 16분으로 달리는 말이 많고(실제 비율 × KNOB.double) ♩150 넘으면 없다 · 16분 꾸밈은 ♩170까지 · 셋잇단은 어느 빠르기에나 조금', () => {
  const sg = SONGS[1];
  const stat = (bpm) => {
    let n = 0; let fast = 0; let notes = 0; let six = 0; let trip = 0;
    run(sg, 40, { bpm }).forEach(({ log }) => log.forEach((p) => {
      n++; if (p.div === 2) fast++;
      if (p.div === 1) p.notes.forEach((x) => { notes++; const k = mod(x.tick, TPB); if (k === 3 || k === 9) six++; if (k === 4 || k === 8) trip++; });
    }));
    return { fast: fast / n, six: six / notes, trip: trip / notes };
  };
  const a = stat(90); const b = stat(130); const c = stat(160); const e = stat(220);
  const normal = 1 - JAM.KNOB.riff - JAM.KNOB.melody; // 리프 · 노래하는 말은 16분으로 달리지 않는다
  ok(near(a.fast, JAM.KNOB.double * JAM.fastRate(90) * normal, 0.07), `♩90에서 16분으로 달리는 말 ${(100 * a.fast).toFixed(1)}%`);
  ok(near(b.fast, JAM.KNOB.double * JAM.fastRate(130) * normal, 0.06) && b.fast < a.fast, `♩130 ${(100 * b.fast).toFixed(1)}%`);
  eq([c.fast, e.fast], [0, 0], '♩150 넘으면 16분으로 달리지 않는다');
  ok(a.six > b.six && b.six > c.six && c.six > 0 && e.six === 0, `16분 자리의 음: ♩90 ${(100 * a.six).toFixed(1)}% · ♩130 ${(100 * b.six).toFixed(1)}% · ♩160 ${(100 * c.six).toFixed(1)}% · ♩220 ${(100 * e.six).toFixed(1)}%`);
  ok(a.trip > 0.005 && e.trip > 0.003 && a.trip < 0.12, `셋잇단 자리의 음: ♩90 ${(100 * a.trip).toFixed(1)}% · ♩220 ${(100 * e.trip).toFixed(1)}%`);
  // 16분으로 달리는 말: 음은 다 16분 자리(3틱마다), 한두 마디 안에서 끝난다
  run(sg, 40, { bpm: 90 }).forEach(({ log }) => log.filter((p) => p.div === 2).forEach((p) => {
    p.notes.forEach((x) => ok(mod(x.tick, 3) === 0 && x.straight, `16분으로 달리는 말의 자리 ${x.tick}`));
    ok(p.bars <= 4 && p.masks.length <= 6, `16분으로 달리는 말이 ${p.bars}마디에 걸친다`); // 반 마디 여섯 개까지: 마디 가운데에서 시작하면 네 마디에 걸친다
  }));
});

test('말의 갈래: 리듬 리프(같은 리듬을 음 두셋으로 되풀이, 코드가 바뀌면 가까운 코드톤으로) · 노래하는 말(성기게) · 비율은 손잡이대로', () => {
  const L = phrases();
  const riff = L.filter((p) => p.mode === 'riff');
  const mel = L.filter((p) => p.mode === 'melody');
  const norm = L.filter((p) => p.mode === 'normal' && p.div === 1);
  ok(near(riff.length / L.length, JAM.KNOB.riff, 0.025) && riff.length >= 10, `리프 ${pct(riff.length, L.length).toFixed(1)}%`);
  ok(near(mel.length / L.length, JAM.KNOB.melody, 0.03), `노래하는 말 ${pct(mel.length, L.length).toFixed(1)}%`);
  riff.forEach((p) => {
    ok(p.masks.length >= 2 && p.masks.length <= 3 && p.masks.every((m) => m === p.masks[0]) && !p.pickup, `리프의 리듬 ${p.masks}`);
    const bars = new Map();
    p.notes.forEach((x) => { const b = Math.floor(x.tick / BAR); if (!bars.has(b)) bars.set(b, []); bars.get(b).push(x); ok(x.kind === 'chord', `리프의 음은 코드톤 (${x.kind})`); });
    const first = [...bars.values()][0].map((x) => mod(x.tick, BAR)).join();
    bars.forEach((ns) => {
      eq(ns.map((x) => mod(x.tick, BAR)).join(), first, '리프의 마디마다 같은 자리');
      // 한 코드 위에서는 음 셋까지 (마디 안에서 코드가 바뀌면 그 음들이 새 코드의 가까운 코드톤으로 옮겨 간다)
      const by = new Map();
      ns.forEach((x) => { if (!by.has(x.chord)) by.set(x.chord, new Set()); by.get(x.chord).add(x.midi); });
      by.forEach((s, c) => ok(s.size <= 3, `리프: ${c} 위에서 서로 다른 음 ${s.size}`));
    });
    const pit = p.notes.map((x) => x.midi);
    ok(Math.max(...pit) - Math.min(...pit) <= 12, `리프의 음역 폭 ${Math.max(...pit) - Math.min(...pit)}`);
  });
  const dens = (list) => list.reduce((a, p) => a + p.notes.length, 0) / list.reduce((a, p) => a + p.masks.length, 0);
  ok(dens(mel) < dens(norm) - 0.5, `노래하는 말은 성기다: 마디마다 ${dens(mel).toFixed(2)} · 보통 말 ${dens(norm).toFixed(2)}`);
});

test('받아 답하는 말: 앞 말의 리듬을 통째로 받고 음의 오르내림도 닮는다 (받지 않은 말보다) · 받는 말의 절반쯤은 음의 자리가 앞 말과 똑같다 (실제 변주만큼)', () => {
  let agree = 0; let pairs = 0; let agree0 = 0; let pairs0 = 0; let exact = 0; let wholes = 0; let motifs = 0;
  all().forEach(({ log }) => log.forEach((p, i) => {
    const q = log[i - 1];
    if (!q || q.mode === 'riff' || p.mode === 'riff') return;
    // 같은 자리(dt)의 음끼리 오르내림이 같은지
    const A = new Map(q.notes.map((x) => [x.dt, x.midi]));
    const common = p.notes.filter((x) => A.has(x.dt));
    let a = 0; let n = 0;
    for (let k = 1; k < common.length; k++) { const d1 = common[k].midi - common[k - 1].midi; const d0 = A.get(common[k].dt) - A.get(common[k - 1].dt); if (!d1 && !d0) continue; n++; if (Math.sign(d1) === Math.sign(d0)) a++; }
    if (p.motif) motifs++;
    if (p.whole) {
      wholes++;
      eq(p.masks, q.masks, '답하는 말의 리듬');
      eq(p.div, q.div);
      agree += a; pairs += n;
      if (p.notes.length === q.notes.length && p.notes.every((x, k) => x.dt === q.notes[k].dt)) exact++;
    } else if (!p.motif && p.div === q.div) { agree0 += a; pairs0 += n; }
  }));
  ok(wholes >= 60, `답하는 말 ${wholes}개`);
  ok(agree / pairs >= 0.62 && agree / pairs > agree0 / pairs0 + 0.1, `오르내림이 같은 비율: 답하는 말 ${pct(agree, pairs).toFixed(1)}% · 다른 말 ${pct(agree0, pairs0).toFixed(1)}% (실제 변주: ${JD.ref.ideas.variation.sameContour}%)`);
  ok(near(pct(exact, motifs), JD.ref.ideas.variation.sameRhythm, 15), `받는 말 가운데 음의 자리까지 똑같은 것 ${pct(exact, motifs).toFixed(1)}% (실제 변주에서 리듬이 똑같은 것: ${JD.ref.ideas.variation.sameRhythm}%)`);
});

test('치는 중에 켜기(바퀴 중간에서 시작): 지나간 박의 음은 안 낸다 · 켠 자리에서 한 마디 안에 첫 음이 나온다', () => {
  const sg = SONGS[1];
  [0, 1, 2, 3, 4, 5, 6, 7, 13, 28, 30].forEach((from) => {
    run(sg, 8, { from }).forEach(({ played, log }) => {
      ok(played.length > 5 && played.every((x) => x.b >= from), `${from}박에서 시작`);
      ok(log[0].notes.every((x) => x.tick >= from * TPB), `${from}박에서 시작: 지나간 자리의 음`);
      ok(log[0].notes[0].tick < from * TPB + BAR, `${from}박에서 시작: 첫 음이 ${log[0].notes[0].tick - from * TPB}틱 뒤`);
    });
  });
});

test('타이밍: 스윙 8분은 박 머리를 살짝 늦게(빠를수록 덜) · 엇박은 드럼의 엇박보다 조금 앞 · 꾸민 박과 16분으로 달리는 말은 고르게 · 스윙이 없으면 틱 자리 그대로', () => {
  ok(near(JAM.layBackOf(120), JAM.KNOB.layBack * 0.098, 1e-9) && near(JAM.layBackOf(300), JAM.KNOB.layBack * 0.04, 1e-9), '느린 곡 · 빠른 곡');
  ok(JAM.layBackOf(180) > JAM.layBackOf(230) && JAM.layBackOf(230) > JAM.layBackOf(280), '빠를수록 덜 늦게');
  ok(near(JD.ref.timing['120-160'].on, 0.098, 0.005) && near(JD.ref.timing['200-260'].on, 0.061, 0.005) && JD.ref.timing['120-160'].off < 0.62, JSON.stringify(JD.ref.timing));
  const sg = SONGS[1];
  // 낸 음(played)과 지은 음(log)은 같은 차례다
  const check = (opts, expect) => run(sg, 4, opts).forEach(({ played, log, bpm }) => {
    const N = [].concat(...log.map((p) => p.notes)).filter((n) => n.tick < played[played.length - 1].b * TPB);
    ok(N.length > 20, '견줄 음');
    N.forEach((n, i) => { const x = played[i]; ok(x && x.midi === n.midi, '낸 음과 지은 음의 차례'); const want = Math.floor(n.tick / TPB) - x.b + expect(n, bpm); ok(near(x.beat, want, 1e-9), `자리 ${x.beat} · 바란 값 ${want} (틱 ${mod(n.tick, TPB)}, straight ${n.straight})`); });
  });
  const off = 0.5 + 0.14 * 0.65;
  check({}, (n, bpm) => { const k = mod(n.tick, TPB); const lay = JAM.layBackOf(bpm); return n.straight ? k / TPB + lay * 0.5 : k === 0 ? lay : k === 6 ? off : k / TPB; });
  check({ swing: 0.5 }, (n) => mod(n.tick, TPB) / TPB);
  check({ swing: 0.57 }, (n, bpm) => { const k = mod(n.tick, TPB); const lay = JAM.layBackOf(bpm) * 0.5; return n.straight ? k / TPB + lay * 0.5 : k === 0 ? lay : k === 6 ? 0.5 + 0.07 * 0.65 : k / TPB; });
});

test('세기: 끝 음은 여리게 · 높은 음일수록 세게 (차이는 작게)', () => {
  let lastSum = 0; let restSum = 0; let nL = 0; let nR = 0; let hi = 0; let lo = 0; let nP = 0;
  phrases().forEach((p) => {
    const N = p.notes;
    if (N.length < 4) return;
    lastSum += N[N.length - 1].vel; nL++;
    N.slice(0, -1).forEach((x) => { restSum += x.vel; nR++; });
    const body = N.slice(1, -1);
    const top = body.reduce((a, x) => (x.midi > a.midi ? x : a), body[0]);
    const bot = body.reduce((a, x) => (x.midi < a.midi ? x : a), body[0]);
    if (top.midi - bot.midi >= 5) { hi += top.vel; lo += bot.vel; nP++; }
  });
  ok(lastSum / nL < restSum / nR - 0.05, `끝 음 ${(lastSum / nL).toFixed(3)} · 나머지 ${(restSum / nR).toFixed(3)}`);
  ok(hi / nP > lo / nP + 0.05 && hi / nP < lo / nP + 0.3, `높은 음 ${(hi / nP).toFixed(3)} · 낮은 음 ${(lo / nP).toFixed(3)}`);
});

test('끄는 음이 새 코드와 부딪히면 코드가 바뀌는 자리에서 끊는다 (파를 끄는데 Cmaj7이 오면) · 새 코드의 코드톤 · 텐션이면 그대로', () => {
  const chart = chartOf('| Dm7 | Cmaj7 |', KC);
  const at = (b) => chart[mod(b, chart.length)];
  const N = JAM.trim([{ tick: 0, len: 84, midi: 65 }, { tick: 96, len: 84, midi: 64 }, { tick: 24, len: 54, midi: 69 }], at);
  eq(N.map((x) => x.len), [48, 84, 54], '파(Cmaj7의 어보이드)는 끊기고 · 미(Dm7의 9도 → Cmaj7의 3도)와 라(Cmaj7의 13도)는 그대로');
});

test('앱의 모든 곡(프리셋) × 다른 키 · 빠르기 · 시작 자리 · 스윙: 오류 없이 · 음이 겹치지 않고 · 스케일 밖 음은 풀리고 · 센 자리는 코드톤이나 텐션', () => {
  const R = rngOf(99);
  let runs = 0;
  PR.LIST.forEach((p) => {
    for (let v = 0; v < 3; v++) {
      const chart = chartOf(p.text, p.key, v ? 1 + Math.floor(R() * 11) : 0);
      const W = chart.length;
      const from = v === 2 ? Math.floor(R() * W) : 0;
      const bpm = 50 + Math.floor(R() * 260);
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], from, bpm: () => bpm, rng: rngOf(runs * 131 + 7) });
      const swing = [0.5, 0.57, 0.64, 0.67, 0.75][Math.floor(R() * 5)];
      let end = -1;
      for (let b = from; b < from + Math.max(W * 2, 96); b++) ses.notesAt(b, { swing }).forEach((x) => {
        ok(x.midi >= JAM.LO && x.midi <= JAM.HI && x.beat >= 0 && x.beat < 1 && x.dur > 0 && x.vel >= 0.6 && x.vel <= 0.97, `${p.id}: ${JSON.stringify(x)}`);
        ok(b + x.beat >= end - 0.03, `${p.id} (♩${bpm}, 스윙 ${swing}): 소리가 겹친다 ${b + x.beat} < ${end}`);
        end = b + x.beat + x.dur;
      });
      const N = [].concat(...ses.log.map((ph) => ph.notes));
      N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, `${p.id} (${from}박에서 시작): 음이 겹친다`); });
      ses.log.forEach((ph) => ph.notes.forEach((x, i) => {
        if (x.kind === 'out') ok(!x.strong && ph.notes[i + 1] && Math.abs(ph.notes[i + 1].midi - x.midi) === 1, `${p.id}: 스케일 밖 음이 안 풀린다`);
        if (x.strong) ok(x.kind === 'chord' || x.kind === 'tension', `${p.id}: 센 자리에 ${x.kind} (${x.chord})`);
      }));
      runs++;
    }
  });
  ok(runs >= 100, `돌린 횟수 ${runs}`); // 12-11: 곡 고르기의 진행을 58 → 38개로 줄였다
});

// ---------- 말투 · 블루노트 · 주법 · 머릿속 글 (12-10 오후) ----------
const STY = [
  ['ii–V–I (스윙)', '| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC, 140, 0.64],
  ['기본 블루스 (스윙)', '| C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | G7 |', KC, 120, 0.64],
  ['보사노바 (스트레이트)', '| Cmaj7 | Cmaj7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', KC, 130, 0.5],
];
const styleRuns = (sg, seeds = 24) => run(sg, seeds, { styles: true, swing: sg[4] });
const allStyled = () => [].concat(...STY.map((sg) => [].concat(...styleRuns(sg).map((x) => x.log))));

test('말투를 끄면(기본): 말투 · 블루노트 · 주법이 없다', () => {
  phrases().forEach((p) => {
    ok(p.style === null && !p.turn && !p.why, `말투 ${p.style}`);
    p.notes.forEach((x) => ok(!x.blue && x.dyad == null && !x.bend && !x.slide && !x.legato, '주법이 붙었다'));
  });
});

test('말투: 곡을 보고 기울어 뽑는다 (재즈 코드 → 비밥 · 블루스 진행 → 블루지 · 스트레이트 → 노래하듯) · 세 말투가 다 나온다 · 바뀌는 것은 다시 생각한 말(turn)에서만 · 한 말투가 여러 마디 간다', () => {
  const share = STY.map((sg) => {
    const c = { bebop: 0, melody: 0, blues: 0 };
    const runs = [];
    styleRuns(sg).forEach(({ log }) => {
      let len = 0;
      log.forEach((p, i) => {
        ok(['bebop', 'melody', 'blues'].includes(p.style), `말투 ${p.style}`);
        c[p.style] += p.bars;
        if (i && p.style !== log[i - 1].style) { ok(p.turn, `${sg[0]}: 다시 생각하지 않은 말에서 말투가 바뀌었다`); runs.push(len); len = 0; }
        if (p.turn) ok(typeof p.why === 'string' && p.why.length > 1, '까닭'); else ok(p.why === null, '다시 생각하지 않은 말에 까닭');
        len += p.bars;
      });
    });
    const tot = c.bebop + c.melody + c.blues;
    Object.keys(c).forEach((k) => ok(c[k] / tot >= 0.05, `${sg[0]}: ${k} ${pct(c[k], tot).toFixed(1)}%`));
    runs.sort((a, b) => a - b);
    ok(runs[Math.floor(runs.length / 2)] >= 6, `${sg[0]}: 한 말투가 이어진 마디 가운데 값 ${runs[Math.floor(runs.length / 2)]}`);
    return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v / tot]));
  });
  ok(share[0].bebop > share[0].melody && share[0].bebop > share[0].blues, `ii–V–I: ${JSON.stringify(share[0])}`);
  ok(share[1].blues > share[1].bebop && share[1].blues > share[1].melody, `기본 블루스: ${JSON.stringify(share[1])}`);
  ok(share[2].melody > share[2].bebop && share[2].melody > share[2].blues, `보사노바: ${JSON.stringify(share[2])}`);
  ok(share[1].blues > share[0].blues + 0.2 && share[2].melody > share[0].melody + 0.2, '곡에 따라 기운다');
});

test('말투마다 다르게 친다: 노래하듯은 성기고 반음이 적다 · 비밥은 빽빽하고 16분으로 더 달린다 · 블루지는 리프 · 블루노트 · 벤딩', () => {
  const S = {};
  allStyled().forEach((p) => {
    const a = (S[p.style] = S[p.style] || { phr: 0, notes: 0, bars: 0, out: 0, fast: 0, riff: 0, blue: 0, bend: 0 });
    a.phr++; a.notes += p.notes.length; a.bars += p.bars; a.out += p.notes.filter((x) => x.kind === 'out' && !x.blue).length;
    if (p.div === 2) a.fast++; if (p.mode === 'riff') a.riff++;
    a.blue += p.notes.filter((x) => x.blue).length; a.bend += p.notes.filter((x) => x.bend).length;
  });
  const d = (s) => S[s].notes / S[s].bars;
  const out = (s) => S[s].out / S[s].notes;
  ok(d('melody') < d('bebop') - 0.8, `마디마다 음: 노래하듯 ${d('melody').toFixed(2)} · 비밥 ${d('bebop').toFixed(2)}`);
  ok(out('bebop') > out('melody') + 0.005, `스케일 밖 반음: 비밥 ${pct(out('bebop'), 1).toFixed(1)}% · 노래하듯 ${pct(out('melody'), 1).toFixed(1)}%`);
  ok(S.bebop.fast / S.bebop.phr > S.melody.fast / S.melody.phr + 0.05, '16분으로 달리는 말');
  ok(S.blues.riff / S.blues.phr > 0.12 && S.blues.riff / S.blues.phr > 3 * (S.bebop.riff / S.bebop.phr), `리프: 블루지 ${pct(S.blues.riff, S.blues.phr).toFixed(1)}%`);
  ok(S.blues.blue / S.blues.notes > 0.01 && S.bebop.blue === 0 && S.melody.blue === 0, `블루노트: 블루지 ${pct(S.blues.blue, S.blues.notes).toFixed(1)}%`);
  ok(S.blues.bend / S.blues.notes > 0.01 && S.bebop.bend === 0, `벤딩: 블루지 ${pct(S.blues.bend, S.blues.notes).toFixed(1)}%`);
});

test('블루노트: 약한 자리에만 · 말의 처음과 끝은 아님 · 다음 음으로 반음 풀린다 (♭3 → 3, ♭5 → 4 · 5) · 스케일 밖 음은 다 풀린다', () => {
  let n = 0;
  allStyled().forEach((p) => p.notes.forEach((x, i) => {
    const y = p.notes[i + 1];
    if (x.kind === 'out') ok(!x.strong && y && Math.abs(y.midi - x.midi) === 1, `스케일 밖 음 ${x.midi}${x.blue ? ' (블루)' : ''}이 안 풀린다`);
    if (!x.blue) return;
    n++;
    ok(!x.strong && i > 0 && y, '블루노트의 자리');
    ok(Math.abs(y.midi - x.midi) === 1, '반음으로 풀린다');
    const r = mod(y.midi - y.ch.rootPc, 12);
    if (x.blue === '♭3') ok(r === 4 && y.midi === x.midi + 1, `♭3 다음은 3도 (${r})`); else ok(x.blue === '♭5' && (r === 5 || r === 7), `♭5 다음은 4 · 5도 (${r})`);
  }));
  ok(n > 50, `블루노트 ${n}개`);
});

test('주법: 드물게 · 겹음은 3도 · 6도 아래의 코드톤 · 텐션 · 벤딩은 점8분 넘는 음(3도는 반음, 그 밖은 온음 아래에서) · 슬라이드는 8분 넘는 음 · 해머링 · 풀링은 붙은 한 칸 걸음 · 16분 말은 해머링 · 풀링만', () => {
  const C = {};
  allStyled().forEach((p) => {
    const c = (C[p.style] = C[p.style] || { notes: 0, art: 0, dyad: 0, bend: 0, slide: 0, legato: 0 });
    p.notes.forEach((x, i) => {
      c.notes++;
      const q = p.notes[i - 1];
      const k = [x.dyad != null, !!x.bend, !!x.slide, !!x.legato].filter(Boolean).length;
      ok(k <= 1, '음 하나에 주법 둘');
      if (k) c.art++;
      if (x.dyad != null) { c.dyad++; ok([3, 4, 8, 9].includes(x.midi - x.dyad) && x.dyad >= 50 && x.strong && x.len >= TPB + 3, `겹음 ${x.midi}/${x.dyad}`); ok(['chord', 'tension'].includes(globalThis.TT.theory.toneOf(x.ch, x.dyad, x.key).kind), '겹음은 코드톤 · 텐션'); }
      if (x.bend) { c.bend++; ok(x.len >= 9 && (x.bend === -2 || (x.bend === -1 && mod(x.midi - x.ch.rootPc, 12) === 4)), `벤딩 ${x.bend} (${x.len}틱)`); }
      if (x.slide) { c.slide++; ok(x.len >= 6 && [-2, -1, 2].includes(x.slide), `슬라이드 ${x.slide}`); }
      if (x.legato) { c.legato++; ok(q && q.tick + q.len >= x.tick && Math.abs(x.midi - q.midi) >= 1 && Math.abs(x.midi - q.midi) <= 2 && x.len <= 6 && x.legato === (x.midi > q.midi ? 'hammer' : 'pull'), '해머링 · 풀링'); }
      if (p.div === 2) ok(x.dyad == null && !x.bend && !x.slide, '16분 말에 겹음 · 벤딩 · 슬라이드');
    });
  });
  Object.entries(C).forEach(([s, c]) => ok(c.art / c.notes < 0.12, `${s}: 주법이 붙은 음 ${pct(c.art, c.notes).toFixed(1)}%`));
  ok(C.melody.dyad > 0 && C.melody.slide > 0 && C.blues.bend > 0 && C.bebop.legato > 0, JSON.stringify(C));
});

test('머릿속 글(describe): 말투 · 까닭(다시 생각한 말에만) · 갈래 · 처음과 끝 음의 코드 · 도수 · 주법이 머신이 정한 것과 맞는다', () => {
  const TH = globalThis.TT.theory;
  let n = 0;
  allStyled().slice(0, 400).forEach((p) => {
    const d = JAM.describe(p);
    ok(d && Array.isArray(d.parts) && d.parts.length >= 2, '글');
    eq(d.style, JAM.STYLES[p.style].name, '말투 이름');
    ok(p.turn ? d.why === p.why : d.why === null, '까닭');
    const text = d.parts.join(' · ');
    const N = p.notes;
    const deg = (x) => { const t = TH.toneOf(x.ch, mod(x.midi, 12), x.key); return `${x.chord}의 ${t.label === 'R' ? '근음' : t.degree + '도'}(${t.name})`; };
    ok(text.includes(deg(N[0]) + '에서'), `처음 음: ${deg(N[0])} / ${text}`);
    if (N.length > 1) ok(text.includes(deg(N[N.length - 1])), `끝 음: ${deg(N[N.length - 1])} / ${text}`);
    if (p.mode === 'riff') ok(/리프/.test(text), '리프'); else if (p.whole) ok(/앞 말을 받아 답함/.test(text), '답하는 말');
    if (N.some((x) => x.bend)) ok(/벤딩 \d/.test(text), '벤딩');
    if (N.some((x) => x.blue)) ok(/블루노트/.test(text), '블루노트');
    if (p.div === 2) ok(/16분으로 달림/.test(text), '16분');
    n++;
  });
  ok(n >= 300, `본 말 ${n}개`);
  const off = JAM.describe(phrases()[0]);
  ok(off.style === null && off.why === null && off.parts.length >= 2, '말투를 끄면 말투 없이');
  eq(JAM.describe(null), null);
});

test('notesAt: 말의 첫 음에 phrase(id) · span이 붙고 phrase(id)로 그 말을 찾는다 · 주법 꼬리표가 소리 쪽으로 넘어간다', () => {
  const sg = STY[1];
  const chart = chartOf(sg[1], sg[2]);
  const W = chart.length;
  const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => 120, rng: rngOf(77), styles: true, cycle: W });
  const played = [];
  for (let b = 0; b < W * 6; b++) ses.notesAt(b, { swing: 0.64 }).forEach((x) => played.push(x));
  const heads = played.filter((x) => x.phrase);
  const sounded = ses.log.filter((p) => p.notes[0].tick < W * 6 * TPB);
  eq(heads.length, sounded.length, '말의 첫 음 수');
  heads.forEach((x) => { const p = ses.phrase(x.phrase); ok(p && p.notes[0].midi === x.midi, 'phrase(id)'); const z = p.notes[p.notes.length - 1]; ok(near(x.span, (z.tick + z.len - p.notes[0].tick) / TPB, 1e-9), 'span'); });
  const N = [].concat(...sounded.map((p) => p.notes)).filter((x) => x.tick < W * 6 * TPB);
  eq(played.length, N.length, '낸 음 수');
  N.forEach((x, i) => { const q = played[i]; ok(q.midi === x.midi && q.dyad === x.dyad && q.bend === x.bend && q.slide === x.slide && q.legato === x.legato, '주법 꼬리표'); });
  ok(played.some((q) => q.bend || q.slide || q.dyad != null || q.legato), '주법이 한 번은 나온다');
});

test('말투를 켜고 앱의 모든 곡(프리셋) × 다른 키 · 빠르기 · 스윙: 오류 없이 · 음이 겹치지 않고 · 스케일 밖 음은 풀리고 · 센 자리는 코드톤이나 텐션 · 음역 안', () => {
  const R = rngOf(4242);
  let runs = 0;
  PR.LIST.forEach((p) => {
    for (let v = 0; v < 2; v++) {
      const chart = chartOf(p.text, p.key, v ? 1 + Math.floor(R() * 11) : 0);
      const W = chart.length;
      const bpm = 50 + Math.floor(R() * 260);
      const swing = [0.5, 0.57, 0.64, 0.67][Math.floor(R() * 4)];
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => bpm, rng: rngOf(runs * 977 + 3), styles: true, cycle: W });
      let end = -1;
      for (let b = 0; b < Math.max(W * 2, 96); b++) ses.notesAt(b, { swing }).forEach((x) => {
        ok(x.midi >= JAM.LO && x.midi <= JAM.HI && x.dur > 0 && (x.dyad == null || (x.dyad < x.midi && x.dyad >= 50)), `${p.id}: ${JSON.stringify(x)}`);
        ok(b + x.beat >= end - 0.03, `${p.id} (♩${bpm}): 소리가 겹친다`);
        end = b + x.beat + x.dur;
      });
      ses.log.forEach((ph) => ph.notes.forEach((x, i) => {
        if (x.kind === 'out') ok(!x.strong && ph.notes[i + 1] && Math.abs(ph.notes[i + 1].midi - x.midi) === 1, `${p.id}: 스케일 밖 음이 안 풀린다`);
        if (x.strong) ok(x.kind === 'chord' || x.kind === 'tension', `${p.id}: 센 자리에 ${x.kind}`);
      }));
      runs++;
    }
  });
  ok(runs >= 70, `돌린 횟수 ${runs}`);
});

test('손 자리: 말마다 네 프렛 자리 하나 · 음은 그 자리 안 (한 프렛 벌리기 · 낮은 자리의 개방현. 자리 안에 칠 곳이 없는 음만 손을 뻗어 밖에서, 1% 아래) · 줄 · 프렛이 음과 맞다 · 해머링/풀링은 대개 같은 줄 · 벤딩은 대개 1~3번줄 · 자리는 가끔 조금씩 옮기고 · 높은 말일수록 위쪽', () => {
  const FB = globalThis.TT.fretboard;
  let phr = 0; let moved = 0; let far = 0; let leg = 0; let legSame = 0; let bend = 0; let bendHi = 0; let notes = 0; let outside = 0;
  const pairs = [];
  const check1 = (log, styled) => log.forEach((p, k) => {
    phr++;
    const h = p.hand;
    ok(h && h.lo >= 1 && h.lo <= 11 && h.hi === h.lo + 3 && h.s0 >= 1 && h.s1 <= 6 && h.s0 <= h.s1, `손 자리 ${JSON.stringify(h)}`);
    if (k) { eq(h.move, h.lo - log[k - 1].hand.lo, '옮긴 거리'); if (h.move) { moved++; if (Math.abs(h.move) > 7) far++; } }
    pairs.push([p.notes.reduce((a, x) => a + x.midi, 0) / p.notes.length, h.lo]);
    p.notes.forEach((x, i) => {
      const f = x.place.fret;
      ok(FB.midiAt(x.place.string, f) === x.midi, `줄 · 프렛이 음과 다르다 ${x.midi} ${JSON.stringify(x.place)}`);
      const inside = (g) => (g >= h.lo - 1 && g <= h.hi + 1) || (g === 0 && h.lo <= 4);
      notes++;
      if (!inside(f)) { outside++; ok(!FB.placesOf(x.midi).some((pl) => inside(pl.fret)), `자리 안에 칠 곳이 있는데 밖에서 친다 ${x.midi} ${f} (${h.lo}~${h.hi})`); }
      ok(x.place.string >= h.s0 && x.place.string <= h.s1, '줄 범위');
      const q = p.notes[i - 1];
      if (styled && x.legato && q) { leg++; if (q.place.string === x.place.string) legSame++; }
      if (styled && x.bend) { bend++; if (x.place.string <= 3 && f >= 4) bendHi++; }
    });
  });
  STY.forEach((sg) => styleRuns(sg).forEach(({ log }) => check1(log, true)));
  phrases().slice(0, 500).forEach(() => {}); // 말투를 끈 줄에도 손 자리가 붙는다
  SONGS.slice(0, 3).forEach((sg) => run(sg).forEach(({ log }) => check1(log, false)));
  ok(outside / notes < 0.01, `자리 밖에서 친 음 ${pct(outside, notes).toFixed(2)}%`);
  ok(moved / phr > 0.15 && moved / phr < 0.6, `자리를 옮긴 말 ${pct(moved, phr).toFixed(1)}%`);
  ok(far / phr < 0.002, `7프렛 넘게 옮긴 말 ${far} / ${phr}`);
  ok(legSame / leg >= 0.85, `해머링 · 풀링이 같은 줄 ${legSame}/${leg}`);
  ok(bendHi / bend >= 0.7, `벤딩이 1~3번줄 4프렛 넘게 ${bendHi}/${bend}`);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const mx = mean(pairs.map((p) => p[0]));
  const my = mean(pairs.map((p) => p[1]));
  const r = pairs.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / Math.sqrt(pairs.reduce((s, [x]) => s + (x - mx) ** 2, 0) * pairs.reduce((s, [, y]) => s + (y - my) ** 2, 0));
  ok(r > 0.5, `말의 평균 음높이와 자리의 상관 ${r.toFixed(2)}`);
});

test('손 자리가 소리 쪽 · 머릿속 글로 간다: 음마다 place, 말의 첫 음에 hand · 글에 "N~M프렛 자리 (K프렛 올라감/내려감)"', () => {
  const sg = STY[1];
  const chart = chartOf(sg[1], sg[2]);
  const W = chart.length;
  const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => 120, rng: rngOf(99), styles: true, cycle: W });
  const played = [];
  for (let b = 0; b < W * 4; b++) ses.notesAt(b, { swing: 0.64 }).forEach((x) => played.push(x));
  const N = [].concat(...ses.log.map((p) => p.notes)).filter((x) => x.tick < W * 4 * TPB);
  N.forEach((x, i) => eq(played[i].place, x.place, '음마다 줄 · 프렛'));
  played.filter((q) => q.phrase).forEach((q) => eq(q.hand, ses.phrase(q.phrase).hand, '말의 첫 음에 손 자리'));
  let movedSeen = false;
  ses.log.forEach((p) => {
    const text = JAM.describe(p).parts.join(' · ');
    ok(text.includes(`${p.hand.lo}~${p.hand.hi}프렛 자리`), text);
    if (p.hand.move) { movedSeen = true; ok(text.includes(`(${Math.abs(p.hand.move)}프렛 ${p.hand.move > 0 ? '올라감' : '내려감'})`), text); }
  });
  ok(movedSeen, '자리를 옮긴 말이 없다');
});

test('울림과 가이드톤 (12-10 밤, 사용자가 듣고): 말 안에서 쉼 앞에 끊기는 음은 10% 아래 · 끝 음은 대개 점4분 넘게 · 센 자리의 3 · 7도 60%↑ · 코드가 바뀐 첫 음의 3 · 7도 70%↑ · 손잡이를 0으로 두면 예전만큼', () => {
  const sg = SONGS[0];
  const chart = chartOf(sg[1], sg[2]);
  const W = chart.length;
  const measure = () => {
    let inner = 0; let cut = 0; let ph = 0; let long = 0; let st = 0; let gt = 0; let chg = 0; let chgG = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 140, rng: rngOf(seed * 7919), cycle: W });
      for (let b = 0; b < 128; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => {
        if (p.mode === 'riff') return;
        const N = p.notes;
        ph++; if (N[N.length - 1].len * p.div >= 18) long++;
        N.forEach((x, i) => {
          const r = (x.ch.tones.find((t) => t.pc === mod(x.midi, 12)) || {}).role;
          const g = r === 'third' || r === 'seventh';
          if (x.strong) { st++; if (g) gt++; }
          if (i > 0 && x.chord !== N[i - 1].chord) { chg++; if (g) chgG++; }
          if (i < N.length - 1) { inner++; if (N[i + 1].tick > x.tick + x.len) cut++; }
        });
      });
    }
    return { cut: cut / inner, long: long / ph, gt: gt / st, chg: chgG / chg };
  };
  const now = measure();
  ok(now.cut < 0.1, `말 안에서 끊긴 음 ${pct(now.cut, 1).toFixed(1)}%`);
  ok(now.long > 0.6, `끝 음이 점4분 넘게 ${pct(now.long, 1).toFixed(1)}%`);
  ok(now.gt > 0.6, `센 자리의 3 · 7도 ${pct(now.gt, 1).toFixed(1)}%`);
  ok(now.chg > 0.7, `코드가 바뀐 첫 음의 3 · 7도 ${pct(now.chg, 1).toFixed(1)}%`);
  const keep = { ring: JAM.KNOB.ring, guide: JAM.KNOB.guide };
  JAM.KNOB.ring = 0; JAM.KNOB.guide = 0;
  let old;
  try { old = measure(); } finally { Object.assign(JAM.KNOB, keep); }
  ok(old.cut > now.cut + 0.05 && old.long < 0.4, `ring 0: 끊긴 음 ${pct(old.cut, 1).toFixed(1)}% · 긴 끝 음 ${pct(old.long, 1).toFixed(1)}%`);
  ok(old.gt < now.gt - 0.12, `guide 0: 센 자리의 3 · 7도 ${pct(old.gt, 1).toFixed(1)}%`);
});

test('아르페지오로 치는 말 (12-10 밤, 사용자: "코드톤 응용 아르페지오도 많이 넣어줘!"): 비율은 손잡이 arp 둘레 · 그 말은 음의 90%↑가 코드톤(나머지는 텐션 · 센 음 앞의 반음 접근) · 걸음의 절반 넘게 3도~5도 · 글에 "아르페지오"', () => {
  let phr = 0; let arp = 0; let n = 0; let ct = 0; let iv = 0; let skip = 0; let n0 = 0; let ct0 = 0;
  all().forEach(({ log }) => log.forEach((p) => {
    if (p.mode === 'riff') return;
    phr++;
    const has = JAM.describe(p).parts.includes('아르페지오');
    eq(has, !!p.arp, '글');
    if (!p.arp) { p.notes.forEach((x) => { n0++; if (x.kind === 'chord') ct0++; }); return; }
    arp++;
    p.notes.forEach((x, i) => {
      n++; if (x.kind === 'chord') ct++;
      if (i) { iv++; const d = Math.abs(x.midi - p.notes[i - 1].midi); if (d >= 3 && d <= 7) skip++; }
    });
  }));
  ok(near(arp / phr, JAM.KNOB.arp, 0.2) && arp / phr > 0.2, `아르페지오 말 ${pct(arp, phr).toFixed(1)}%`);
  ok(ct / n > 0.9 && ct / n > ct0 / n0 + 0.1, `코드톤: 아르페지오 말 ${pct(ct, n).toFixed(1)}% · 다른 말 ${pct(ct0, n0).toFixed(1)}%`);
  ok(skip / iv > 0.5, `3도~5도 걸음 ${pct(skip, iv).toFixed(1)}%`);
});

test('테마 (12-10 밤, 사용자: "메인 멜로디 … 테마와 가깝게 치기와 멀게 치기를 섞어서"): 테마가 없으면 예전 그대로 · 있으면 가깝게 · 따라가기 · 멀게가 다 나온다 · 가깝게는 테마의 자리 · 음 그대로 · 따라가기는 멀게보다 테마에 훨씬 가깝다 · 글에 적힌다', () => {
  const sg = ['테마 곡', '| Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |', KC, 120];
  const chart = chartOf(sg[1], sg[2]);
  const W = chart.length;
  // 시험 멜로디 (지은 것): [틱, 길이, 음]
  const T = [[0, 18, 64], [18, 6, 62], [24, 12, 60], [36, 12, 59], [48, 36, 57], [90, 6, 59], [96, 12, 60], [108, 12, 57], [120, 36, 65], [156, 12, 64], [168, 12, 62], [180, 12, 60], [192, 24, 59], [216, 24, 67], [240, 24, 65], [264, 24, 64], [288, 48, 60]].map(([tick, len, midi]) => ({ tick, len, midi }));
  const C = W * TPB;
  const theme = (a, b) => { const out = []; for (let c = Math.floor(a / C); c <= Math.floor(b / C); c++) T.forEach((x) => { const t = c * C + x.tick; if (t >= a && t < b) out.push({ tick: t, len: x.len, midi: x.midi }); }); return out; };
  const play = (seed, th) => { const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 120, rng: rngOf(seed * 7919), cycle: W, theme: th }); for (let b = 0; b < W * 6; b++) ses.notesAt(b, { swing: SWING }); return ses.log; };
  const plain = play(3, null);
  ok(plain.every((p) => p.theme === null), '테마가 없으면 theme은 null');
  eq(plain.map((p) => p.notes.map((x) => x.midi)), play(3, null).map((p) => p.notes.map((x) => x.midi)), '같은 씨앗이면 같은 줄');
  const N = { near: 0, mid: 0, far: 0 };
  const dist = { mid: [0, 0], far: [0, 0] };
  for (let seed = 1; seed <= 16; seed++) play(seed, theme).forEach((p) => {
    N[p.theme]++;
    const text = JAM.describe(p).parts.join(' · ');
    if (p.theme === 'near') ok(text.includes('테마 그대로'), text); else if (p.theme === 'mid') ok(text.includes('테마를 따라'), text);
    const th = theme(p.notes[0].tick - BAR, p.notes[p.notes.length - 1].tick + BAR);
    p.notes.forEach((x, i) => {
      ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역');
      if (i) ok(x.tick >= p.notes[i - 1].tick + p.notes[i - 1].len, '겹치지 않는다');
      const t = th.find((y) => x.tick >= y.tick && x.tick < y.tick + y.len);
      if (p.theme === 'near') ok(t && t.tick === x.tick && t.len === x.len && mod(t.midi - x.midi, 12) === 0, `가깝게: ${x.tick}틱의 ${x.midi}`);
      else if (t) { dist[p.theme][0] += Math.abs(x.midi - t.midi); dist[p.theme][1]++; }
    });
  });
  const tot = N.near + N.mid + N.far;
  ok(N.near / tot > 0.2 && N.mid / tot > 0.15 && N.far / tot > 0.15, `비율 ${JSON.stringify(N)}`);
  const dm = dist.mid[0] / dist.mid[1];
  const df = dist.far[0] / dist.far[1];
  ok(dm < 2 && df > dm + 2, `테마 음과의 거리(반음): 따라가기 ${dm.toFixed(2)} · 멀게 ${df.toFixed(2)}`);
});

test('첫 바퀴는 테마 (12-15 밤, 사용자: "쳣바퀴에 쳐주는게 좋은것같고" · "파트너가 테마를 조금씩 참고하는 솔로"): head까지는 테마만 그대로 · 테마가 쉬면 같이 쉬고 · 마지막 마디의 못갖춘마디는 안 친다 · 그 뒤는 솔로 · 스탠더드 비율이면 테마 인용이 적다', () => {
  const chart = chartOf('| Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  const C = W * TPB;
  // 시험 멜로디 (지은 것): 1~2마디 · 3~4마디 사이에 쉼 · 7마디의 긴 음에서 쉼 없이(반 박) 8마디 3박의 못갖춘마디로 이어진다 (Misty처럼: 한 프레이즈로 딸려 와도 머리에서는 뺀다)
  const T = [[0, 18, 64], [18, 6, 62], [24, 12, 60], [36, 12, 59], [48, 36, 57], [144, 12, 65], [156, 12, 64], [168, 12, 62], [180, 12, 60], [192, 48, 59], [288, 66, 60], [360, 6, 62], [366, 6, 64], [372, 12, 65]].map(([tick, len, midi]) => ({ tick, len, midi }));
  const theme = (a, b) => { const out = []; for (let c = Math.floor(a / C); c <= Math.floor(b / C); c++) T.forEach((x) => { const t = c * C + x.tick; if (t >= a && t < b) out.push({ tick: t, len: x.len, midi: x.midi }); }); return out; };
  const want = T.filter((x) => x.tick < C - BAR); // 머리에서 칠 음 (8마디의 못갖춘마디는 빼고)
  const N = { near: 0, mid: 0, far: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 120, rng: rngOf(seed * 104729), cycle: W, theme, head: C, styles: true, dials: () => ({ themeMix: { near: 0.1, mid: 0.2 } }) });
    for (let b = 0; b < W * 5; b++) ses.notesAt(b, { swing: SWING });
    const L = ses.log;
    ok(L.filter((p) => p.notes[0].tick < C - BAR).every((p) => p.head && p.mode === 'theme'), `씨앗 ${seed}: 첫 바퀴에 솔로 말이 끼었다`);
    const got = L.filter((p) => p.head).flatMap((p) => p.notes);
    eq(got.map((x) => [x.tick, x.len]), want.map((x) => [x.tick, x.len]), `씨앗 ${seed}: 테마의 자리 · 길이 그대로`);
    ok(got.every((x, i) => mod(x.midi - want[i].midi, 12) === 0), `씨앗 ${seed}: 테마의 음 그대로 (옥타브만)`);
    ok(L.filter((p) => p.head).every((p) => JAM.describe(p).parts.join(' ').includes('첫 바퀴')), '머릿속 글: 첫 바퀴는 테마');
    const after = L.filter((p) => p.notes[0].tick >= C);
    ok(after.length >= 6 && after.every((p) => !p.head), `씨앗 ${seed}: 둘째 바퀴부터 솔로 ${after.length}말`);
    after.forEach((p) => { N[p.theme || 'far']++; });
  }
  const tot = N.near + N.mid + N.far;
  ok(N.near / tot < 0.2 && N.mid / tot < 0.35 && N.far / tot > 0.55, `솔로의 테마 인용 (스탠더드 비율 0.1 · 0.2): ${JSON.stringify(N)}`);
});

test('손 자리는 보이기만 (12-16 밤, 주문서: "6번줄 모드 이런것들은 단지 라인이 나온걸 지판에서 정갈하게 보여주기위한 수단일뿐이고 라인선택에는 영향을 끼치지 않았으면"): view를 주면 음 · 자리(틱)는 그대로이고 지판 자리만 그 폼 쪽으로', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const run = (view, seed) => {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 132, rng: rngOf(seed), cycle: W, styles: true, home: () => KC, dials: () => ({ noTech: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true }, view }) });
    const out = [];
    for (let b = 0; b < W * 3; b++) ses.notesAt(b, { swing: SWING }).forEach((x) => out.push(x));
    return out;
  };
  run(null, 1); // 데우기 (엔진의 첫 세션은 같은 설정도 조금 다르게 나올 때가 있다)
  for (const view of [{ mode: 'loose', shape: '1-1', lo: 5 }, { mode: 'loose', shape: '1-2', lo: 5 }, { mode: 'tight', shape: 'box', lo: 7 }]) {
    let moved = 0; let near = 0; let n = 0;
    for (let seed = 2; seed <= 4; seed++) {
      const a = run(null, seed * 131);
      const b = run(view, seed * 131);
      eq(b.map((x) => [x.tick, x.midi]), a.map((x) => [x.tick, x.midi]), `${view.shape} 씨앗 ${seed}: 음이 그대로`);
      a.forEach((x, i) => { const y = b[i]; n++; if (x.place.string !== y.place.string || x.place.fret !== y.place.fret) moved++; if (y.place.fret >= view.lo - 1 && y.place.fret <= view.lo + 4) near++; });
    }
    ok(moved > n * 0.2, `${view.shape}: 자리가 바뀐 음 ${moved} / ${n}`);
  }
});

test('자리만 다시 짚기 (12-16 밤, 사용자: "손자리 6줄폼에서 5줄폼으로 서로 실시간에서 바뀌면 모양상의 제한이 안되는거 같아"): 치는 중에 손 자리를 바꾸고 replace하면 미리 지은 음은 그대로 · 앞으로 지을 줄도 그대로 · 아직 안 친 음의 자리만 새 폼 쪽으로', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const V6 = { mode: 'loose', shape: '1-1', lo: 3 };
  const V5 = { mode: 'loose', shape: '1-2', lo: 8 };
  const run = (swap, seed) => {
    let view = V6;
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 132, rng: rngOf(seed), cycle: W, styles: true, home: () => KC, dials: () => ({ noTech: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true }, view }) });
    const out = [];
    for (let b = 0; b < W; b++) ses.notesAt(b, { swing: SWING }).forEach((x) => out.push(x));
    ses.prepare(W * 2, 1e9); // 다음 바퀴까지 미리 지어 둔 채로
    const before = ses.log.flatMap((p) => p.notes).filter((x) => x.tick >= W * 12).map((x) => Object.assign({}, x.place));
    let n = 0;
    if (swap) { view = V5; n = ses.replace(W * 12); }
    const after = ses.log.flatMap((p) => p.notes).filter((x) => x.tick >= W * 12);
    for (let b = W; b < W * 3; b++) ses.notesAt(b, { swing: SWING }).forEach((x) => out.push(x));
    return { out, before, after, n };
  };
  run(false, 1); // 데우기
  for (let seed = 2; seed <= 4; seed++) {
    const a = run(false, seed * 977);
    const b = run(true, seed * 977);
    eq(b.out.map((x) => [x.tick, x.midi]), a.out.map((x) => [x.tick, x.midi]), `씨앗 ${seed}: 음 · 앞으로 지을 줄 그대로`);
    ok(b.n > 0, `씨앗 ${seed}: 다시 짚은 말 ${b.n}`);
    const F5 = JAM.formOf(V5, KC); // 5줄 폼의 칸: 음마다 그 폼에서 짚는 자리
    const inF5 = (midi, pl) => { const c = F5.cells.get(midi); return !!c && !!pl && c.string === pl.string && c.fret === pl.fret; };
    const n5before = b.before.filter((pl, i) => inF5(b.after[i].midi, pl)).length;
    const n5after = b.after.filter((x) => inF5(x.midi, x.place)).length;
    ok(n5after > n5before && n5after >= b.after.filter((x) => F5.cells.has(x.midi)).length * 0.9, `씨앗 ${seed}: 5줄 폼 칸 자리 ${n5before} → ${n5after} / ${b.after.length} (폼에서 나는 음 ${b.after.filter((x) => F5.cells.has(x.midi)).length})`);
  }
});

test('게이지 (12-10 밤, 사용자: "멜로디 간단 ↔ 복잡, 가이드톤에 아주 달라붙음 ↔ 우주까지 감 (그래도 텐션 해소는 해야 돼)" · "100% 게이지 나눠먹기"): 가운데면 게이지가 없을 때와 똑같다 · 복잡이 간단보다 음이 훨씬 많다 · 우주는 텐션 · 스케일 밖이 늘어도 다 반음으로 풀린다 · 붙음은 3 · 7도가 더 많다 · 말투 비율대로 뽑는다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  const play = (d, seeds = 10) => {
    const o = { n: 0, bars: 0, out: 0, ten: 0, st: 0, gt: 0, sty: { bebop: 0, melody: 0, blues: 0 }, sig: [] };
    for (let seed = 1; seed <= seeds; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: d ? () => d : null });
      for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
      o.bars += W * 2;
      ses.log.forEach((p) => {
        o.sty[p.style] += p.bars;
        p.notes.forEach((x, i) => {
          o.n++; o.sig.push(x.tick * 100 + x.midi);
          ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역');
          if (x.kind === 'tension') o.ten++;
          if (x.kind === 'out') { o.out++; ok(!x.strong && p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi}이 안 풀린다`); }
          if (x.strong) { o.st++; const r = (x.ch.tones.find((t) => t.pc === mod(x.midi, 12)) || {}).role; if (r === 'third' || r === 'seventh') o.gt++; }
        });
      });
    }
    return o;
  };
  const none = play(null);
  eq(play({ dense: 0.5, out: 0.5, mix: null }).sig, none.sig, '가운데면 똑같다');
  const lo = play({ dense: 0, out: 0.5 });
  const hi = play({ dense: 1, out: 0.5 });
  ok(hi.n / hi.bars > 1.6 * (lo.n / lo.bars), `마디마다 음: 간단 ${(lo.n / lo.bars).toFixed(1)} · 복잡 ${(hi.n / hi.bars).toFixed(1)}`);
  const stick = play({ dense: 0.5, out: 0 });
  const space = play({ dense: 0.5, out: 1 });
  ok(stick.gt / stick.st > none.gt / none.st + 0.03 && stick.out / stick.n < none.out / none.n, `붙음: 센 자리 3 · 7도 ${pct(stick.gt, stick.st).toFixed(0)}% (가운데 ${pct(none.gt, none.st).toFixed(0)}%)`);
  ok((space.out + space.ten) / space.n > 0.4 && space.gt / space.st < 0.3, `우주: 텐션 + 스케일 밖 ${pct(space.out + space.ten, space.n).toFixed(0)}% · 센 자리 3 · 7도 ${pct(space.gt, space.st).toFixed(0)}%`);
  const m = play({ mix: { bebop: 0, melody: 1, blues: 0 } }).sty;
  ok(m.bebop === 0 && m.blues === 0 && m.melody > 0, '말투 비율 0 / 100 / 0');
  const h = play({ mix: { bebop: 1, melody: 0, blues: 1 } }, 20).sty;
  ok(h.melody === 0 && near(h.bebop / (h.bebop + h.blues), 0.5, 0.2), `말투 비율 50 / 0 / 50: 비밥 ${pct(h.bebop, h.bebop + h.blues).toFixed(0)}%`);
});

test('습관: 스케일 시퀀스 (12-10 밤, 사용자: "스케일 기준 3연음 도레미 레미파 미파솔로 올라가기"): 사이 음을 3음 묶음의 시퀀스로 채우고 다음 센 음에 한 칸 걸음으로 닿는다 · 스케일 밖 음이 없다 · 게이지 0이면 없고 올리면 는다 · 글에 적힌다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const ch = chart[8].chord; // Cmaj7
  const K8 = chart[8].key;
  const steps = (S, T, k) => { const a = JAM.seqFill(S, T, k, ch, K8, 3, rngOf(1)); return a ? [S].concat(a, [T]) : null; };
  const line = steps(60, 67, 5);
  ok(line && line.slice(1, -1).every((m) => [0, 2, 4, 5, 7, 9, 11].includes(mod(m, 12))), 'C 메이저 스케일 음만');
  ok(Math.abs(line[line.length - 1] - line[line.length - 2]) <= 2, `끝 음에 한 칸으로 닿는다: ${line.join(' ')}`);
  // 묶음: 끝에서 세 음씩 보면 한 칸씩 오르는 세 음이고, 묶음마다 한 칸 위에서 시작한다 (… 레미파 · 미파솔 → 솔이 아니라 T는 새 묶음의 첫 음)
  const w = line.slice(1, -1);
  const g2 = w.slice(-3); const g1 = w.slice(-5, -3);
  ok(g2[0] < g2[1] && g2[1] < g2[2] && g2[1] - g2[0] <= 2 && g2[2] - g2[1] <= 2, `마지막 묶음 ${g2.join(' ')}`);
  ok(g1[g1.length - 1] > g2[0], `앞 묶음의 끝(${g1[g1.length - 1]})에서 내려와 다음 묶음(${g2[0]})을 시작한다`);
  ok(steps(67, 60, 6).slice(1, -1).some((m, i, a) => i && m > a[i - 1]), '내려가는 시퀀스도 묶음마다 되돌아 올라온다');
  eq(JAM.seqFill(60, 61, 4, ch, K8, 3, rngOf(1)), null, '끝 음이 스케일 음이 아니면 안 한다');
  const W = chart.length;
  const count = (q) => { let hit = 0; let n = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ seq: q }) });
      for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => { n++; const has = JAM.describe(p).parts.includes('스케일 시퀀스 (3음 묶음)'); eq(has, p.habit === 'scale3', '글'); if (p.habit) hit++;
        p.notes.forEach((x, i) => { if (x.kind === 'out') ok(p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1, '스케일 밖 음은 풀린다'); }); });
    }
    return hit / n; };
  eq(count(0), 0, '0이면 없다');
  ok(count(1) > count(0.4) && count(0.4) > 0.05, `올리면 는다: ${pct(count(0.4), 1).toFixed(0)}% → ${pct(count(1), 1).toFixed(0)}%`);
});

test('습관 박물관 (12-10 밤, 사용자: "그냥 톡 누르면 어떤 느낌인지 알려 주는"): 습관마다 예시 음이 나온다 · 스케일 3음 묶음은 도레미 · 레미파 · 미파솔 · 파 · 3도 두 음씩은 도미 · 레파 · 미솔 · 꺼 둔 시퀀스 습관은 안 뽑힌다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | C7 |', KC);
  const C = chart[8];
  eq(JAM.demo('scale3', C.chord, C.key), [60, 62, 64, 62, 64, 65, 64, 65, 67, 65]);
  eq(JAM.demo('third2', C.chord, C.key).slice(0, 6), [60, 64, 62, 65, 64, 67]);
  [chart[0], chart[4], C, chart[12]].forEach((c) => JAM.MUSEUM.filter((h) => !h.sent && !h.rule).forEach((h) => { // 문장 틀은 sentenceDemo로 (20차 테스트) · 플레이 규칙은 ruleDemo로 (21차 테스트)
    const d = JAM.demo(h.id, c.chord, c.key);
    ok(d.length >= (h.sec || h.ctx ? 2 : 5) && d.every((m) => Number.isInteger(m) && m >= 48 && m <= 90), `${c.chord.symbol} ${h.id}: ${d.join(' ')}`);
  }));
  eq(JAM.MUSEUM.filter((h) => h.seq && !h.family).map((h) => h.id).sort(), JAM.HABITS.filter((h) => !h.auto).map((h) => h.id).sort(), '손으로 넣은 시퀀스 습관은 다 박물관에');
  const fam = JAM.MUSEUM.find((h) => h.family);
  eq(fam.family, JAM.HABITS.filter((h) => h.auto).map((h) => h.id), '경우의 수로 만든 것(4차)은 한 줄로');
  // 5차: 오르내리기 (묶음마다 방향을 바꾼다)
  eq(JAM.demo('zig3rd3', C.chord, C.key).slice(0, 9), [60, 64, 67, 69, 65, 62, 64, 67, 71], '도미솔 · 라파레 · 미솔시');
  eq(JAM.demo('zig3rd2', C.chord, C.key).slice(0, 8), [60, 64, 65, 62, 64, 67, 69, 65], '도미 · 파레 · 미솔 · 라파');
  eq([60].concat(JAM.seqFill(60, 67, 7, C.chord, C.key, JAM.HABITS.find((h) => h.id === 'zig3rd2'), rngOf(1)), [67]), [60, 64, 65, 62, 64, 67, 69, 65, 67], '자리를 채울 때도 같은 무늬로 끝 음에 닿는다');
  const W = chart.length;
  const used = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 120, rng: rngOf(seed * 7919), cycle: W, dials: () => ({ seq: 1, habitsOff: ['scale3', 'scale4', 'scale5', 'scale6'] }) });
    for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
    ses.log.forEach((p) => { if (p.habit) used.add(p.habit); });
  }
  ok(used.size > 0 && [...used].every((id) => !id.startsWith('scale')), `꺼 둔 것은 안 나온다: ${[...used].join(' ')}`);
  // 습관의 모양(offs)대로: 1-2-3-5 패턴은 도레미솔 · 레미파라, 위에서 내려오는 3도는 미도 · 파레
  eq(JAM.demo('dig1235', C.chord, C.key).slice(0, 8), [60, 62, 64, 67, 62, 64, 65, 69]);
  eq(JAM.demo('third2d', C.chord, C.key).slice(0, 4), [64, 60, 65, 62]);
  ok(JAM.HABITS.every((h) => Array.isArray(h.offs) && h.offs.length === h.g && (h.offs.length >= 2 || h.id === "run_scale") && new Set(JAM.HABITS.map((x) => x.id)).size === JAM.HABITS.length), '습관마다 모양이 있고 이름표가 겹치지 않는다');
});

test('타겟음과 습관으로 꾸리기 (12-10 밤, 사용자: "게이지 싹 다 휴지통에 … 타겟음과 습관으로 … 이웃음 돌기로 도배된 솔로를 들어 보고 싶은 거야"): 켜 둔 습관 하나로 말의 대부분을 친다 · 그냥 잇기만 켜면 시퀀스가 없다 · 센 자리는 정한 타겟음으로 · 꺼 둔 곁들임(반음 접근 · 블루노트)은 안 나온다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const W = chart.length;
  const play = (d) => { const o = { ph: 0, hab: {}, n: 0, out: 0, blue: 0, st: 0, role: {} };
    for (let seed = 1; seed <= 12; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 100, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => d });
      for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => { o.ph++; const h = p.habit || (p.arp ? 'arp' : 'free'); o.hab[h] = (o.hab[h] || 0) + 1;
        p.notes.forEach((x, i) => { o.n++; ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); if (x.blue) o.blue++;
          if (x.kind === 'out') { o.out++; ok(p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1, '스케일 밖 음은 풀린다'); }
          if (x.strong) { o.st++; const r = (x.ch.tones.find((t) => t.pc === mod(x.midi, 12)) || {}).role || 'x'; o.role[r] = (o.role[r] || 0) + 1; } }); });
    }
    return o; };
  const one = play({ habits: ['neigh3'], targets: ['3', '7'] });
  ok(one.hab.neigh3 / one.ph > 0.6 && Object.keys(one.hab).every((h) => h === 'neigh3' || h === 'free'), `이웃음 돌기만: ${JSON.stringify(one.hab)}`);
  eq(one.out + one.blue, 0, '반음 접근 · 블루노트를 꺼 두면 스케일 밖 음 · 블루노트가 없다');
  ok(((one.role.third || 0) + (one.role.seventh || 0)) / one.st > 0.8, `타겟 3 · 7: ${JSON.stringify(one.role)}`);
  const free = play({ habits: ['free', 'appr', 'encl'], targets: ['R', '5'] });
  eq(Object.keys(free.hab), ['free'], '그냥 잇기만 켜면 시퀀스 · 아르페지오 말이 없다');
  ok(free.out > 0, '반음 접근을 켜면 스케일 밖 반음이 나온다');
  ok(((free.role.root || 0) + (free.role.fifth || 0)) / free.st > 0.75, `타겟 근음 · 5도: ${JSON.stringify(free.role)}`);
  const all = play({ habits: JAM.MUSEUM.filter((h) => !h.rule).map((h) => h.id), targets: ['3', '7'] });
  ok(Object.keys(all.hab).length >= 8, `다 켜면 여러 습관이 섞인다: ${Object.keys(all.hab).length}가지`);
});

test('4차 습관 (12-10 밤, 사용자: "이런 패턴화 습관 경우의 수 싹 찾고"): 틀로 적을 수 있는 모양을 다 만든다 · 모양이 겹치지 않는다 · 묶음은 5도 안 · 같은 음을 연달아 치지 않는다 · 처음에는 꺼 둔 습관(auto) · 이름은 계이름 · 하나만 켜도 그 모양으로 친다', () => {
  const auto = JAM.HABITS.filter((h) => h.auto);
  ok(auto.length >= 70, `${auto.length}개`);
  eq(new Set(JAM.HABITS.map((h) => h.offs.join(',') + (h.zig ? 'z' : ''))).size, JAM.HABITS.length, '모양이 겹치지 않는다');
  auto.forEach((h) => {
    ok(Math.min(...h.offs) === 0 && Math.max(...h.offs) <= 4 && h.offs.every((o, i) => !i || o !== h.offs[i - 1]), `${h.id}: ${h.offs.join(' ')}`);
    ok(/^[도레미파솔라시′]+ · [도레미파솔라시′]+$/.test(h.name) && h.since.startsWith('4차'), `${h.id}: ${h.name}`);
  });
  eq(JAM.HABITS.find((h) => h.id === 'p021').name, '도미레 · 레파미');
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const C = chart[8];
  eq(JAM.demo('p021', C.chord, C.key).slice(0, 6), [60, 64, 62, 62, 65, 64]);
  const W = chart.length;
  const used = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 110, rng: rngOf(seed * 7919), cycle: W, dials: () => ({ habits: ['p021'], targets: ['3', '7'] }) });
    for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
    ses.log.forEach((p) => p.habits.forEach((id) => used.add(id)));
  }
  eq([...used], ['p021']);
});

test('패턴 밀고 가기 (12-10 밤, 사용자: "반주 어느 정도 무시하고 완전 다르지만 않으면 그 패턴을 반복 … 진행보다 패턴감 리듬감이 더 우선" → 12-12 밤: "뻔뻔하게 말고 패턴이 반복되더라도 코드에 맞게 반복되는게 훨씬 듣기가 좋다"): 머신이 가끔 한다 · 마디마다 리듬이 똑같다 · 음은 코드에 맞게 옮긴다 (근음에서 같은 칸) · 스케일 밖 음이 없다 · 끝은 다음 마디 첫 박의 타겟음 · 글에 적힌다 · 손잡이를 끄면 예전의 뻔뻔한 방식', () => {
  const TH = globalThis.TT.theory;
  const kindOf = (ch, key, m) => { const t = TH.toneOf(ch, mod(m, 12), key); return t ? t.kind : 'out'; };
  const kOf = (x) => { const R = x.midi - mod(x.midi - x.ch.rootPc, 12); let k = 0; for (let m = R + 1; m <= x.midi; m++) if (kindOf(x.ch, x.key, m) !== 'out') k++; return k; }; // 근음에서 스케일로 몇 칸
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | Cmaj7 |', KC) /* 키 안의 코드만 (12-11부터 키 밖의 코드가 있으면 밀고 가지 않는다) */;
  const W = chart.length;
  const run1 = () => { const o = { ph: 0, pu: 0, same: 0, cmp: 0, deg: 0, degN: 0, head: 0, headN: 0, rests: 0, restN: 0, kept: 0, hows: new Set() };
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ habits: JAM.MUSEUM.filter((h) => !h.family && !h.rule && !h.id.startsWith('pk_')).map((h) => h.id), targets: ['3', '7'] }) });
      for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p, pi, L) => {
        o.ph++;
        if (pi && L[pi - 1].mode === 'push') { o.restN++; if (p.gap >= 2 * TPB) o.rests++; } // 밀고 간 말 뒤에는 두 박 넘게 쉰다
        if (p.mode !== 'push') return;
        o.pu++;
        o.hows.add(p.push);
        ok(JAM.describe(p).parts.some((t) => t.startsWith('패턴 밀고 가기')), '글');
        const N = p.notes;
        const land = N[N.length - 1];
        const body = N.slice(0, -1);
        const b0 = Math.floor(body[0].tick / BAR);
        const bars = []; body.forEach((x) => { const j = Math.floor(x.tick / BAR) - b0; (bars[j] = bars[j] || []).push(x); });
        ok(bars.length >= 2, '두 마디 넘게');
        bars.forEach((B, j) => { eq(B.map((x) => mod(x.tick, BAR)), bars[0].map((x) => mod(x.tick, BAR)), `${j + 1}째 마디의 리듬`); });
        eq([mod(land.tick, BAR), Math.floor(land.tick / BAR) - b0], [0, bars.length], '다음 마디 첫 박에 내려앉는다');
        const r = (land.ch.tones.find((t) => t.pc === mod(land.midi, 12)) || {}).role;
        ok(land.kind === 'chord' && !!r && land.len >= 2 * TPB, `끝은 코드톤으로 길게 점을 찍는다 (텐션 아님): ${land.midi} ${land.kind} ${land.len}틱`);
        if (r === 'third' || r === 'seventh') o.kept++;
        N.forEach((x, i) => { ok(x.kind !== 'out' || (N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1), `스케일 밖 음 ${x.midi}`); ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); });
        bars.slice(1).forEach((B) => B.forEach((x, i) => { o.cmp++; if (x.midi === bars[0][i].midi) o.same++; o.degN++; if (kOf(x) === kOf(bars[0][i])) o.deg++; }));
        bars.slice(1).forEach((B) => { if (bars[0][0].kind === 'chord') { o.headN++; if (B[0].kind === 'chord') o.head++; } });
      });
    }
    return o; };
  const a = run1();
  ok(near(a.pu / a.ph, 0.25, 0.15), `밀고 가는 말 ${pct(a.pu, a.ph).toFixed(0)}%`);
  eq([...a.hows], ['fit'], '코드에 맞게 옮긴다');
  ok(a.deg / a.degN > 0.9, `되풀이 마디의 음이 첫 마디와 근음에서 같은 칸 ${pct(a.deg, a.degN).toFixed(0)}%`);
  ok(a.head / a.headN > 0.9, `첫 마디의 첫 음이 코드톤이면 되풀이 마디의 첫 음도 그 코드의 코드톤 ${pct(a.head, a.headN).toFixed(0)}%`);
  ok(a.same / a.cmp < 0.6, `음까지 그대로인 것은 줄었다 ${pct(a.same, a.cmp).toFixed(0)}%`);
  eq(a.rests, a.restN, '밀고 간 말 뒤의 숨');
  ok(a.kept / a.pu > 0.7, `내려앉는 음이 타겟(3 · 7도) ${pct(a.kept, a.pu).toFixed(0)}%`);
  // 손잡이를 끄면 예전의 뻔뻔한 방식 ('그대로'는 첫 마디와 같은 음, 스케일 밖 음만 고친다)
  const keep = JAM.KNOB.pushFit;
  let b;
  try { JAM.KNOB.pushFit = 0; b = run1(); } finally { JAM.KNOB.pushFit = keep; }
  ok(b.hows.has('same') && !b.hows.has('fit'), `끄면 예전 방식: ${[...b.hows].join(' ')}`);
});

test('끝맺음 (12-10 밤, 사용자: "해결 시퀀스를 좀 만들어 놔도 좋겠네 … 개똥 같은 연주 해 놓고 해결만 잘하면 그게 재즈지"): 끝 음 앞의 음들이 공식대로 · 끝 음은 그대로 코드톤 · 스케일 밖 음은 반음으로 풀린다 · 켜 둔 것만 쓴다 · 글에 적힌다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const C = chart[8];
  const E = (id) => JAM.ENDINGS.find((h) => h.id === id);
  eq(JAM.endingPath(E('end_dn'), 72, C.chord, C.key), [77, 76, 74], '파미레 → 도');
  eq(JAM.endingPath(E('end_up'), 72, C.chord, C.key), [67, 69, 71], '솔라시 → 도');
  eq(JAM.endingPath(E('end_encl'), 72, C.chord, C.key), [74, 71], '레 · 시 → 도');
  eq(JAM.endingPath(E('end_chrom'), 64, C.chord, C.key), [62, 63], '레 · 레♯ → 미');
  eq(JAM.endingPath(E('end_arp'), 60, C.chord, C.key), [67, 64], '솔 · 미 → 도');
  const W = chart.length;
  let ph = 0; let en = 0; const used = new Set();
  for (let seed = 1; seed <= 16; seed++) {
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ habits: ['free', 'arp', 'scale3', 'third2', 'end_dn', 'end_encl', 'end_chrom'], targets: ['3', '7'] }) });
    for (let b = 0; b < W * 8; b++) ses.notesAt(b, { swing: SWING });
    ses.log.forEach((p) => {
      ph++;
      const N = p.notes;
      N.forEach((x, i) => { if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi}이 안 풀린다`); if (x.strong) ok(['chord', 'tension'].includes(x.kind), '센 자리'); });
      if (!p.ending) return;
      en++; used.add(p.ending);
      const h = E(p.ending);
      ok(JAM.describe(p).parts.includes(h.name), '글');
      const last = N[N.length - 1];
      ok(last.kind === 'chord' || last.kind === 'tension', '끝 음');
      const path = JAM.endingPath(h, last.midi, last.ch, last.key);
      const tail = N.slice(-1 - path.length, -1).map((x) => x.midi);
      ok(path.length >= 2 && JSON.stringify(path.slice(-2)) === JSON.stringify(tail.slice(-2)), `${p.ending}: 끝 음 앞 ${tail.join(' ')} · 공식 ${path.join(' ')}`);
    });
  }
  ok(en / ph > 0.12, `끝맺음이 든 말 ${pct(en, ph).toFixed(0)}%`);
  ok([...used].every((id) => ['end_dn', 'end_encl', 'end_chrom'].includes(id)) && used.size >= 2, `켜 둔 것만: ${[...used].join(' ')}`);
});

test('코드 셀 (12-10 밤, 사용자: "코드 4개가 연달아 나오는데 보통 이때는 확~~ 우다다다 조져 주는 … 얘는 거기에서 연주를 아끼는 편" · "습관의 꼬리표가 아닐까"): 코드가 두 박 안에 바뀌는 자리에서 코드마다 셀을 8분음표로 · 다음 코드 첫 박에 코드톤으로 점 · 그 마디들의 음이 다른 마디보다 많다 · 긴 코드만 있는 곡에서는 안 나온다 · 꼬리표와 글', () => {
  const chart = chartOf('| Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |', KC);
  const W = chart.length;
  eq(JAM.cellNotes(JAM.CELLS.find((h) => h.id === 'cell1235'), chart[24].chord, chart[24].key, 64), [64, 65, 67, 71], 'C 키의 Em7에서 1-2-3-5 = 미 파 솔 시 (키의 스케일을 따른다)');
  eq(JAM.cellNotes(JAM.CELLS.find((h) => h.id === 'cell8753'), chart[30].chord, chart[30].key, 67), [67, 65, 62, 59], 'G7의 8-7-5-3 = 솔 파 레 시');
  ok(JAM.MUSEUM.filter((h) => h.cell).every((h) => h.where === '코드가 두 박 안에 바뀔 때'), '꼬리표');
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (ch, habits) => { const w = ch.length; const cnt = Array(w / 4).fill(0); let cells = 0; let cyc = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 130, rng: rngOf(seed * 7919), styles: true, cycle: w, dials: () => ({ habits, targets: ['3', '7'] }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 });
      cyc += 6;
      ses.log.forEach((p) => {
        p.notes.forEach((x, i) => { cnt[mod(Math.floor(x.tick / BAR), w / 4)]++; if (i) ok(x.tick >= p.notes[i - 1].tick + p.notes[i - 1].len, '겹치지 않는다'); ok(x.kind !== 'out' || (p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1), '스케일 밖'); });
        if (p.mode !== 'cell') return;
        cells++;
        const N = p.notes; const land = N[N.length - 1];
        ok(JAM.describe(p).parts.some((t) => t.includes('코드 셀') && t.includes('코드가 두 박 안에 바뀔 때')), '글');
        ok(mod(land.tick, TPB) === 0 && land.len >= 2 * TPB && land.kind === 'chord', `끝은 코드톤으로 길게: ${land.midi} ${land.len}`);
        N.slice(0, -1).forEach((x) => { eq(x.len, 6, '8분음표'); ok(ch[mod(Math.floor(x.tick / TPB), w)].chord.symbol === x.chord, '그 박의 코드'); });
      });
    }
    return { per: cnt.map((c) => c / cyc), cells }; };
  const on = play(chart, ALL);
  ok(on.cells > 20, `코드 셀로 달린 말 ${on.cells}개`);
  ok((on.per[6] + on.per[7]) / 2 > 1.2 * ((on.per[2] + on.per[3] + on.per[4]) / 3), `7 · 8마디의 음 ${on.per[6].toFixed(1)} · ${on.per[7].toFixed(1)} (3~5마디 ${on.per.slice(2, 5).map((x) => x.toFixed(1)).join(' · ')})`);
  eq(play(chart, ALL.filter((id) => !id.startsWith('cell'))).cells, 0, '코드 셀을 다 꺼 두면 안 나온다');
  eq(play(chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC), ALL).cells, 0, '한 마디씩 가는 코드뿐이면 안 나온다');
});

test('8차 반음 길 · 꼬리표 (12-10 밤): 코드톤마다 반음 아래에서 · 감싸기 · 반음계로 밀기가 공식대로 · 스케일 밖 음은 다 반음으로 풀린다 · 반음 접근을 꺼 두면 안 나온다 · 한 코드가 길게 가면 밀고 가기가 는다 · 한 바퀴의 마지막 두 마디에서는 끝맺음이 더 잦다', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC);
  const C = chart[8];
  const H = (id) => JAM.CHROMS.find((h) => h.id === id);
  eq(H('chr_appr').fill(60, 72, 5, C.chord, C.key), [63, 64, 66, 67, 71], '도 → 레♯미 · 파♯솔 · 시 → 도');
  eq(H('chr_run').fill(60, 64, 3, C.chord, C.key), [61, 62, 63], '도 → 도♯ 레 레♯ → 미');
  eq(H('chr_run').fill(60, 72, 6, C.chord, C.key), null, '반음계는 다섯 음까지');
  eq(H('chr_encl').fill(60, 67, 5, C.chord, C.key), [65, 63, 64, 69, 66], '도 → 파 레♯ 미 · 라 파♯ → 솔');
  const W = chart.length;
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (ch, habits) => { const w = ch.length; const o = { ph: 0, chr: 0, push: 0, endLast: [0, 0], endRest: [0, 0] };
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, dials: () => ({ habits, targets: ['3', '7'] }) });
      for (let b = 0; b < w * 8; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => { o.ph++; if (p.mode === 'push') o.push++; if (p.habits.some((id) => id.startsWith('chr_'))) o.chr++;
        const N = p.notes;
        N.forEach((x, i) => { if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi}이 안 풀린다 (${p.habits.join(',')})`); if (x.strong) ok(['chord', 'tension'].includes(x.kind), '센 자리'); });
        if (p.mode === 'normal') { const last = mod(N[N.length - 1].tick, w * TPB) >= (w - 8) * TPB; const k = last ? o.endLast : o.endRest; k[1]++; if (p.ending) k[0]++; } });
    }
    return o; };
  const a = play(chart, ALL);
  ok(a.chr / a.ph > 0.03, `반음 길이 든 말 ${pct(a.chr, a.ph).toFixed(0)}% (20차부터 문장 틀의 구실 자리에서만)`);
  eq(play(chart, ALL.filter((id) => id !== 'appr')).chr, 0, '반음 접근을 꺼 두면 반음 길도 안 쓴다');
  ok(a.endLast[0] / a.endLast[1] > a.endRest[0] / a.endRest[1] + 0.05, `끝맺음: 마지막 두 마디 ${pct(a.endLast[0], a.endLast[1]).toFixed(0)}% · 다른 자리 ${pct(a.endRest[0], a.endRest[1]).toFixed(0)}%`);
  const long = play(chartOf('| Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7 | G7 |', KC), ALL);
  ok(long.push / long.ph > a.push / a.ph + 0.05, `밀고 가기: 긴 코드 ${pct(long.push, long.ph).toFixed(0)}% · 한 마디씩 ${pct(a.push, a.ph).toFixed(0)}%`);
});

test('9차 곡의 마무리 (12-10 밤, 사용자: "곡의 맨 마지막에 쓰면 좋은 습관들도 여러 개 만들어 볼까?"): 곡의 마지막 코드가 토닉이면 그 첫 박에 키의 1도음으로 앉아 길게 끌고 바퀴 끝까지 쉰다 · 그 앞은 공식대로 8분음표 · V로 끝나는 곡 · [끝은 1도음]을 끈 때 · 마무리를 다 꺼 둔 때는 안 한다', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (text, d) => { const ch = chartOf(text, KC); const w = ch.length; const o = { cyc: 0, fin: 0, ids: new Set() };
    for (let seed = 1; seed <= 12; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, dials: () => d });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: SWING });
      o.cyc += 6;
      ses.log.forEach((p, pi, L) => {
        const N = p.notes;
        N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi} (${p.mode})`); });
        if (p.mode !== 'final') return;
        o.fin++; o.ids.add(p.fin);
        const z = N[N.length - 1];
        const beat = z.tick / TPB;
        ok(mod(z.midi, 12) === 0 && z.chord === 'Cmaj7' && Number.isInteger(beat), `1도음(도)으로 마지막 코드의 박 머리에: ${z.midi} ${z.chord}`);
        ok(ch[mod(beat, w)].chord.symbol === 'Cmaj7' && ch[mod(beat - 1, w)].chord.symbol !== 'Cmaj7', '토닉 코드가 시작하는 박');
        ok(z.len >= 3 * TPB, `길게 끈다: ${z.len}틱`);
        N.slice(0, -1).forEach((x) => eq(x.len, 6, '치고 들어가는 음은 8분음표'));
        ok(JAM.describe(p).parts.some((t) => t.startsWith('마무리') && t.endsWith('곡의 끝')), '글');
        if (L[pi + 1]) ok(Math.floor(L[pi + 1].notes[0].tick / (w * TPB)) > Math.floor(z.tick / (w * TPB)) || L[pi + 1].notes[0].tick >= Math.ceil((z.tick + 1) / (w * TPB)) * w * TPB - BAR, '다음 말은 바퀴가 끝날 즈음부터');
      });
    }
    return o; };
  const song = '| Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7 |';
  const on = play(song, { habits: ALL, targets: ['3', '7'], endTonic: true });
  ok(on.fin / on.cyc > 0.2 && on.fin / on.cyc < 0.6 && on.ids.size >= 4, `여덟 마디 곡: 바퀴마다 끝내지는 않는다 (${pct(on.fin, on.cyc).toFixed(0)}%) · ${[...on.ids].join(' ')}`);
  // 끝낼지는 확률로 (사용자: "믹솔리디안 록으로 돌려 보면 진짜 마디마다 정직하게 끝내 줘서 ㅋㅋ"): 네 마디 곡은 여덟 마디 안에 또 끝내지 않고, 긴 곡은 거의 바퀴마다
  { const ch = chartOf('| C | Bb | F | C |', KC); const w = ch.length; let fin = 0; let cyc = 0; let min = 999;
    for (let seed = 1; seed <= 12; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, dials: () => ({ habits: ALL, targets: ['3', '7'], endTonic: true }) });
      for (let b = 0; b < w * 24; b++) ses.notesAt(b, { swing: 0.5 });
      cyc += 24; let last = null;
      ses.log.forEach((p) => { if (!p.fin) return; fin++; const t = p.notes[p.notes.length - 1].tick / BAR; if (last != null) min = Math.min(min, t - last); last = t; });
    }
    ok(fin / cyc > 0.1 && fin / cyc < 0.4 && min >= 8, `네 마디 곡: 바퀴의 ${pct(fin, cyc).toFixed(0)}%에서 끝냄 · 끝과 끝 사이 가장 짧게 ${min}마디`); }
  eq(play(song, { habits: ALL, targets: ['3', '7'], endTonic: false }).fin, 0, '[끝은 1도음]을 끄면 안 한다');
  eq(play(song, { habits: ALL.filter((id) => !id.startsWith('fin_')), targets: ['3', '7'], endTonic: true }).fin, 0, '마무리를 다 꺼 두면 안 한다');
  eq(play('| Cmaj7 | Am7 | Dm7 | G7 |', { habits: ALL, targets: ['3', '7'], endTonic: true }).fin, 0, 'V로 끝나는 곡에서는 안 한다');
  ok(JAM.MUSEUM.filter((h) => h.fin).length === JAM.FINALS.length && JAM.MUSEUM.filter((h) => h.fin).every((h) => h.where.includes('마지막 코드가 토닉')), '박물관 · 꼬리표');
});

test('10차 세컨더리 도미넌트 II7 (12-11 아침, 사용자: "3도음 쳐서 세컨더리 티 내는 경우가 있고 그대로 겹치는 메이저 음 쳐서 부드럽게 넘기는 경우가 있는데"): II7의 끝에 맞춰 치고 다음 코드 첫 박에 내린다 · 티 내기는 3도(키 밖의 음)를 짚고 넘기기는 키 안의 음만 · 켠 갈래만 · II7이 없는 곡에서는 안 나온다', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (text, habits) => { const ch = chartOf(text, KC); const w = ch.length; const o = { n: 0, show: 0, pass: 0 };
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 130, rng: rngOf(seed * 7919), styles: true, cycle: w, dials: () => ({ habits, targets: ['3', '7'], endTonic: true }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((p) => {
        const N = p.notes;
        N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi} (${p.mode})`); });
        if (p.mode !== 'secdom') return;
        o.n++;
        const H = JAM.SECDOMS.find((h) => h.id === p.sec);
        o[H.kind]++;
        const body = N.slice(0, -1); const land = N[N.length - 1];
        ok(body.every((x) => x.chord === 'D7') && land.chord !== 'D7' && mod(land.tick, TPB) === 0, `D7 안에서 치고 다음 코드 첫 박에: ${N.map((x) => x.chord).join(' ')}`);
        eq(body[body.length - 1].tick + body[body.length - 1].len, land.tick, 'D7의 끝에 딱 맞춰');
        const fs = body.some((x) => mod(x.midi, 12) === 6);
        if (H.kind === 'show') ok(fs, '티 내기: 파♯을 짚는다'); else ok(!fs && body.every((x) => [0, 2, 4, 5, 7, 9, 11].includes(mod(x.midi, 12))), `넘기기: 키 안의 음만 (${body.map((x) => x.midi).join(' ')})`);
        ok(JAM.describe(p).parts.includes(H.name), '글');
      });
    }
    return o; };
  const song = '| Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Cmaj7 | Cmaj7 |';
  const a = play(song, ALL);
  ok(a.n > 15 && a.show > 3 && a.pass > 3, `II7 습관 ${a.n}번 (티 내기 ${a.show} · 넘기기 ${a.pass})`);
  const onlyPass = play(song, ALL.filter((id) => !id.startsWith('sd2_show')));
  ok(onlyPass.pass > 5 && onlyPass.show === 0, '넘기기만 켜면 넘기기만');
  eq(play('| Dm7 | G7 | Cmaj7 | Cmaj7 |', ALL).n, 0, 'II7이 없는 곡에서는 안 나온다');
  eq(JAM.demoChords('sd2_show_hold', KC), ['D7', 'G7'], '박물관: C 키에서는 D7 → G7을 깔고 들려준다');
  ok(JAM.MUSEUM.filter((h) => h.sec && h.deg === 2).length === 7 && JAM.MUSEUM.filter((h) => h.sec && h.deg === 2).every((h) => h.where.startsWith('II7')), '박물관 · 꼬리표');
});

test('11~14차 세컨더리 도미넌트 VI7 · III7 · I7 · VII7 (12-11 아침, 사용자: "한 차수씩 … 세컨더리 먼저 14차수까지"): 차수마다 그 코드에서만 나온다 · 티 내기는 키 밖의 음을 짚고 넘기기는 키 안의 음만 · 다음 코드 첫 박에 코드에 맞는 음으로 내린다 · 박물관은 그 키의 세컨더리 → 풀리는 코드를 깐다', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const KEYS = [0, 2, 4, 5, 7, 9, 11];
  const cases = [[9, 'sd6', '| Cmaj7 | A7 | Dm7 | G7 |', 'A7', ['A7', 'Dm7']], [4, 'sd3', '| Cmaj7 | E7 | Am7 | G7 |', 'E7', ['E7', 'Am7']], [0, 'sd1', '| Cmaj7 | C7 | Fmaj7 | G7 |', 'C7', ['C7', 'Fmaj7']], [11, 'sd7', '| Cmaj7 | B7 | Em7 | G7 |', 'B7', ['B7', 'Em7']]];
  cases.forEach(([deg, pre, text, sym, chords]) => {
    const ch = chartOf(text, KC); const w = ch.length; let n = 0; let show = 0; let pass2 = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KC, dials: () => ({ habits: ALL, targets: ['3', '7'] }) });
      for (let b = 0; b < w * 10; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((p) => {
        const N = p.notes;
        N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `${sym}: 스케일 밖 음 ${x.midi} (${p.mode} ${p.sec || ''})`); });
        if (p.mode !== 'secdom') return;
        n++;
        ok(p.sec.startsWith(pre), `${sym}에서는 ${pre}만: ${p.sec}`);
        const H = JAM.SECDOMS.find((h) => h.id === p.sec);
        const body = N.slice(0, -1); const land = N[N.length - 1];
        ok(body.every((x) => x.chord === sym) && land.chord === chords[1] && ['chord', 'tension'].includes(land.kind), `${p.sec}: ${N.map((x) => x.chord).join(' ')} · 내린 음 ${land.kind}`);
        const outKey = body.some((x) => !KEYS.includes(mod(x.midi, 12)));
        if (H.kind === 'show') { show++; ok(outKey, `${p.sec} 티 내기: 키 밖의 음을 짚는다`); } else { pass2++; ok(!outKey, `${p.sec} 넘기기: 키 안의 음만 (${body.map((x) => x.midi).join(' ')})`); }
      });
    }
    ok(n > 8 && show > 1 && pass2 > 1, `${sym}: ${n}번 (티 내기 ${show} · 넘기기 ${pass2})`);
    eq(JAM.demoChords(`${pre}_show_hold`, KC), chords, `${sym} 박물관의 코드`);
  });
  JAM.SECDOMS.forEach((h) => { const d = JAM.demo(h.id, chartOf('| C |', KC)[0].chord, KC); ok(d.length === h.notes.length + 1 && d.every((m) => m >= 48 && m <= 88), `${h.id} 예시 ${d.join(' ')}`); });
  eq([...new Set(JAM.SECDOMS.map((h) => h.since.split(' ')[0]))], ['10차', '11차', '12차', '13차', '14차']);
});

test('밀고 가기는 평이한 자리에서만 (12-11 아침, 사용자: "논다이아토닉이 왔다갔다할 때는 안 쓰고 평이한 코드가 있을 때 메인 반복하는 뻔뻔함"): 키 밖의 음이 든 코드 위로는 밀고 가지 않는다 · 키 안의 코드만 있는 곡에서는 그대로 한다', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const KEYS = [0, 2, 4, 5, 7, 9, 11];
  const play = (text) => { const ch = chartOf(text, KC); const w = ch.length; let ph = 0; let pu = 0; let over = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KC, dials: () => ({ habits: ALL, targets: ['3', '7'] }) });
      for (let b = 0; b < w * 8; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((p) => { ph++; if (p.mode !== 'push') return; pu++; if (p.notes.some((x) => !x.ch.tones.every((t) => KEYS.includes(mod(t.pc, 12))))) over++; });
    }
    return { rate: pu / ph, over }; };
  const sec = play('| Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | C7 | Fmaj7 | G7 |');
  eq(sec.over, 0, '키 밖의 코드 위로 밀고 간 말');
  ok(sec.rate < 0.05, `세컨더리가 오가는 곡: 밀고 가는 말 ${pct(sec.rate, 1).toFixed(0)}%`);
  ok(play('| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |').rate > 0.15, '키 안의 코드만 있는 곡에서는 그대로');
});

test('릴레이티드 투 꼬리표 (12-11 아침, 사용자: "릴레이트 투 있냐 없냐 보는 꼬리표가 필요할 거 같아 · 보사노바풍에서 7, 8마디에서 또 얼타는 것 같아"): 앞 코드가 5도 위의 마이너7이면 있음 · 둘 다 두 박 안이면 세컨더리 습관이 비키고 코드 셀이 달린다 · 한 마디씩이면 세컨더리 습관이 치고 글에 "릴레이티드 투 있음"', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (text) => { const ch = chartOf(text, KC); const w = ch.length; const o = { sec: 0, rel: 0, cell: 0, per: Array(w / 4).fill(0), cyc: 0, relText: 0 };
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 130, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KC, dials: () => ({ habits: ALL, targets: ['3', '7'], endTonic: true }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 });
      o.cyc += 6;
      ses.log.forEach((p) => { p.notes.forEach((x) => { o.per[mod(Math.floor(x.tick / BAR), w / 4)]++; }); if (p.mode === 'cell') o.cell++; if (p.mode !== 'secdom') return; o.sec++; if (p.rel) { o.rel++; if (JAM.describe(p).parts.some((t) => t.endsWith('릴레이티드 투 있음'))) o.relText++; } });
    }
    return o; };
  const bossa = play('| Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |');
  const short = bossa.per.map((c) => c / bossa.cyc);
  ok(bossa.cell > 30 && short[6] > 5 && short[7] > 5.5, `두 박씩 가는 Em7 A7 Dm7 G7: 코드 셀 ${bossa.cell}번 · 7 · 8마디의 음 ${short[6].toFixed(1)} · ${short[7].toFixed(1)}`);
  const long = play('| Cmaj7 | Em7 | A7 | Dm7 | G7 | Cmaj7 |');
  ok(long.sec > 8 && long.rel === long.sec && long.relText === long.rel, `한 마디씩 Em7 | A7: 세컨더리 습관 ${long.sec}번, 다 릴레이티드 투 있음 (${long.rel})`);
  const none = play('| Cmaj7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 |');
  ok(none.sec > 8 && none.rel === 0, `Cmaj7 | A7: 릴레이티드 투 없음 (${none.rel} / ${none.sec})`);
});

test('15 · 16 · 17차 (12-11 아침, 사용자: "차수 반복하면서 다 하면 되는 거 아닌가?!"): 라인 클리셰는 움직이는 음을 따라가고 · 빌려 온 코드는 키 밖의 음을 짚거나(티 내기) 키 안의 코드톤만(넘기기) · 릴레이티드 투는 투의 끝에서 도미넌트 한 마디를 채워 푼다 · 그 자리가 없는 곡에서는 안 나온다 · 박물관의 코드와 길이', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const play = (text, key = KC) => { const ch = chartOf(text, key); const w = ch.length; const out = [];
    for (let seed = 1; seed <= 14; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => key, dials: () => ({ habits: ALL, targets: ['3', '7'], endTonic: true }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((p) => { const N = p.notes;
        N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi} (${p.ctx || p.mode})`); ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); });
        if (p.ctx) { ok(JAM.describe(p).parts.some((t) => t.startsWith('라인 클리셰') || t.startsWith('빌려 온 코드') || t.startsWith('투 파이브') || t.startsWith('키의 펜타')), '글'); if (p.mode !== 'keylick') out.push(p); } }); // 18차 키의 펜타 릭은 따로 따진다
    }
    return out; };
  // 15차: Cm · CmMaj7 · Cm7 · Cm6 → 도 · 시 · 시♭ · 라
  const cm = { pc: 0, mode: 'minor' };
  const cl = play('| Cm | CmMaj7 | Cm7 | Cm6 | Dm7b5 | G7 | Cm | G7 |', cm);
  ok(cl.length > 20 && new Set(cl.map((p) => p.ctx)).size === 3, `라인 클리셰 ${cl.length}번`);
  const LINE = { Cm: 0, CmMaj7: 11, Cm7: 10, Cm6: 9 };
  cl.forEach((p) => { const seen = {}; p.notes.forEach((x) => { if (x.chord in LINE && mod(x.midi, 12) === LINE[x.chord]) seen[x.chord] = 1; }); const chords = [...new Set(p.notes.map((x) => x.chord).filter((c) => c in LINE))]; ok(chords.length >= 3 && chords.every((c) => seen[c]), `${p.ctx}: 코드마다 움직이는 음을 짚는다 (${chords.join(' ')})`); });
  const maj = play('| C | Caug | C6 | C7 | Fmaj7 | Fm6 | C | G7 |').filter((p) => p.mode === 'cliche');
  ok(maj.length > 15 && maj.some((p) => p.notes.some((x) => x.chord === 'Caug' && mod(x.midi, 12) === 8)), `메이저 클리셰 ${maj.length}번 (솔 → 솔♯ → 라 → 시♭)`);
  // 16차: Fm · B♭7 · A♭maj7 (C 키)
  const KEYS = [0, 2, 4, 5, 7, 9, 11];
  const bw = play('| Cmaj7 | Fm | Cmaj7 | Bb7 | Cmaj7 | Abmaj7 | G7 | Cmaj7 |').filter((p) => p.mode === 'borrow');
  ok(bw.length > 30, `빌려 온 코드 ${bw.length}번`);
  bw.forEach((p) => { const H = JAM.BORROWS.find((h) => h.id === p.ctx); const body = p.notes.slice(0, -1); const land = p.notes[p.notes.length - 1];
    ok(body.every((x) => ['Fm', 'B♭7', 'A♭maj7'].includes(x.chord) && x.kind === 'chord') && mod(land.tick, TPB) === 0 && ['chord', 'tension'].includes(land.kind), `${p.ctx}: ${p.notes.map((x) => x.chord + ':' + x.midi).join(' ')}`);
    const outKey = body.some((x) => !KEYS.includes(mod(x.midi, 12)));
    if (H.kind === 'show') { ok(outKey, '티 내기: 키 밖의 음'); if (p.ctx === 'bw_show_hold') ok(Math.abs(land.midi - body[body.length - 1].midi) <= 2, '가까이 풀린다'); } else ok(!outKey, `넘기기: 키 안의 음만 (${body.map((x) => x.midi).join(' ')})`); });
  // 17차: Em7 | A7 → Dm7
  const r2 = play('| Cmaj7 | Em7 | A7 | Dm7 | G7 | Cmaj7 |').filter((p) => p.mode === 'rel2');
  ok(r2.length > 15 && new Set(r2.map((p) => p.ctx)).size === 3, `릴레이티드 투 ${r2.length}번`);
  r2.forEach((p) => { const H = JAM.REL2S.find((h) => h.id === p.ctx); const N = p.notes;
    eq(N.slice(0, -1).map((x) => x.chord), H.notes.map((x) => (x[0] ? 'A7' : 'Em7')), '투의 음은 Em7에, 도미넌트의 음은 A7에');
    const v = N.filter((x) => x.chord === 'A7'); eq(v.reduce((a, x) => a + x.len, 0), BAR, 'A7 한 마디를 채운다');
    ok(mod(v[0].midi, 12) === 1 && N[N.length - 1].chord === 'Dm7', 'A7은 3도(도♯)에서 시작하고 Dm7에 내린다'); });
  eq(play('| Dm7 | G7 | Cmaj7 | Am7 |').length, 0, '그런 자리가 없는 곡에서는 안 나온다');
  // 박물관
  JAM.MUSEUM.filter((h) => h.ctx && h.ctx !== 'keylick').forEach((h) => { const pads = JAM.demoPads(h.id, KC); const lens = JAM.demoLens(h.id); const d = JAM.demo(h.id, chartOf('| C |', KC)[0].chord, KC);
    ok(pads && pads.length >= 2 && lens && lens.length === d.length - 1 && pads.every(([nm, at]) => typeof nm === 'string' && at >= 0 && at < d.length), `${h.id}: 코드 ${pads && pads.map((x) => x[0]).join(' ')} · 음 ${d.length}`); });
  eq(JAM.demoPads('r2_arp', KC).map((x) => x[0]), ['Em7', 'A7', 'Dm7']);
  eq(JAM.demoPads('bw_show_hold', KC).map((x) => x[0]), ['Fm', 'C']);
});

test('18차 키의 펜타 릭 (12-12, 사용자가 채보 악보의 캡처를 주며: "나도 재료를 가져오는 걸 원한 거야"): 키의 도수로 적은 릭이 메이저 키 · 키 안의 코드만 이어지는 자리에서 나온다 · 음은 키의 메이저 펜타(와 4도) · 주법은 그 음에 묶인 것만 소리로 넘어간다 · 박물관은 캡처와 같은 진행(A 키: DM7 · C♯m7 · Bm7 · F♯m7)', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const KA = { pc: 9, mode: 'major' };
  const play = (text, key) => { const ch = chartOf(text, key); const w = ch.length; const out = []; let arts = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => ch[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => key, dials: () => ({ habits: ALL, targets: ['3', '7'], noTech: true }) });
      const got = [];
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 }).forEach((x) => got.push(x));
      arts += got.filter((x) => x.slide || x.bend).length;
      ses.log.forEach((p) => { const N = p.notes; N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); }); if (p.mode === 'keylick') out.push(p); });
    }
    return { out, arts }; };
  const a = play('| Dmaj7 | C#m7 | Bm7 | F#m7 | Dmaj7 | C#m7 | Bm7 | E7 |', KA);
  ok(a.out.length > 20 && new Set(a.out.map((p) => p.ctx)).size === 5, `키의 펜타 릭 ${a.out.length}번 · ${new Set(a.out.map((p) => p.ctx)).size}가지`);
  a.out.forEach((p) => { const H = JAM.KEYLICKS.find((h) => h.id === p.ctx);
    const want = H.notes.filter((x) => x[0] != null).map((x) => mod(x[0], 12));
    eq(p.notes.map((x) => mod(x.midi - 9, 12)), want.slice(want.length - p.notes.length), `${p.ctx}: 키의 도수 그대로 (음역에 안 들어가면 앞의 음을 덜어 낸다)`);
    ok(p.notes.length >= Math.min(4, want.length), '끝 음 앞에 셋은 남긴다');
    ok(p.notes.every((x) => [0, 2, 4, 5, 7, 9, 3].includes(mod(x.midi - 9, 12))), '키의 메이저 펜타 · 4도 · ♭3');
    ok(JAM.describe(p).parts.includes(H.name), '글'); });
  ok(a.arts > 5, `묶인 주법(슬라이드 · 벤딩)이 소리 쪽으로 넘어간다: ${a.arts}`);
  eq(play('| Cmaj7 | A7 | Dm7 | G7 |', KC).out.length, 0, '키 밖의 코드가 오가는 곡에서는 안 나온다');
  eq(play('| Am7 | Dm7 | E7 | Am7 |', { pc: 9, mode: 'minor' }).out.length, 0, '마이너 키에서는 안 나온다');
  eq(JAM.demoPads('kp_end', KA).map((x) => x[0]), ['Bm7', 'F#m7'], '박물관: A 키에서 Bm7 → F♯m7');
  eq(JAM.demoPads('kp_top_hold', KA).map((x) => x[0]), ['Dmaj7', 'C#m7'], 'DM7 → C♯m7');
  JAM.KEYLICKS.forEach((h) => { const d = JAM.demo(h.id, chartOf('| A |', KA)[0].chord, KA); const lens = JAM.demoLens(h.id); const pads = JAM.demoPads(h.id, KA);
    ok(d.length === h.notes.filter((x) => x[0] != null).length && lens.length === d.length - 1 && pads.every((x) => x[1] >= 0 && x[1] < d.length), `${h.id}: 음 ${d.length} · 길이 ${lens.length}`); });
});

test('19차 캡처(E7 릭)에서 없던 습관 (12-12, 사용자가 정한 받는 방식: 분석 → 대조 → 없는 것만): 페달 톤 둘이 캡처의 모양 그대로 · 곧게 달리기 · 잼 파트너가 하나만 켜면 그 습관으로 · 스케일 밖 음은 반음으로 풀린다', () => {
  const E = chartOf('| E7 | E7 |', { pc: 4, mode: 'major' })[0];
  const P = (id) => JAM.PEDALS.find((h) => h.id === id);
  eq(P('pd_scale').fill(71, 68, 4, E.chord, E.key), [71, 66, 69, 66], '캡처: 시 파♯ 라 파♯ → 솔♯');
  eq(P('pd_chrom').fill(76, 73, 5, E.chord, E.key), [73, 76, 73, 75, 74], '캡처: 도♯ 미 도♯ 레♯ 레 → 도♯');
  eq(P('pd_scale').fill(71, 68, 3, E.chord, E.key), null, '네 음보다 짧은 자리에는 안 한다');
  const run = JAM.HABITS.find((h) => h.id === 'run_scale');
  ok(run && run.g === 1 && run.since.startsWith('19차'), '곧게 달리기');
  const f = JAM.seqFill(59, 66, 4, E.chord, E.key, run, rngOf(1));
  ok(f && f.every((m, i) => !i || (f[i] - f[i - 1] > 0 && f[i] - f[i - 1] <= 2)), `한 칸씩 곧게: ${f}`);
  const chart = chartOf('| E7 | A7 | E7 | B7 | A7 | E7 |', { pc: 4, mode: 'major' });
  const w = chart.length;
  ['pd_scale', 'pd_chrom', 'run_scale'].forEach((id) => {
    let hit = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), cycle: w, home: () => ({ pc: 4, mode: 'major' }), dials: () => ({ habits: [id], targets: ['3', '7'] }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: 0.5 });
      ses.log.forEach((p) => { if (p.habits.includes(id)) hit++; p.notes.forEach((x, i) => { if (x.kind === 'out') ok(p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1, `${id}: 스케일 밖 음 ${x.midi}`); }); });
    }
    ok(hit > 10, `${id}만 켜면 그 습관으로: ${hit}번`);
  });
  ok(JAM.MUSEUM.filter((h) => h.since.startsWith('19차')).length === 3, '박물관 19차 셋');
});

test('20차 문장 틀 (12-12, 사용자: "지금 습관들이 단어잖아 … 습관 + 습관 조합을 잘 짜는 방법을 설계해 놓을 수는 없을까?"): 단어에 구실 · 말이 틀의 차례대로 단어를 쓴다 · 맺음 틀은 맺음 단어로 끝난다 · 고조 → 맺음은 가장 높은 음이 가운데 · 길게 끌기 · 틀을 다 꺼 두면 예전처럼 · 박물관에서 틀을 들려준다', () => {
  eq(JAM.rolesOf('pd_scale'), ['hold']); eq(JAM.rolesOf('end_dn'), ['close']); eq(JAM.rolesOf('scale3'), ['rise']); eq(JAM.rolesOf('encl'), []);
  ok(JAM.SENTENCES.length >= 5 && JAM.SENTENCES.every((h) => h.roles.every((r) => r in JAM.ROLE_NAMES)), '틀 다섯 넘게');
  const plan = JAM.planPts(['rise', 'close'], rngOf(1));
  ok(plan.pts[1][1] > plan.pts[0][1] && plan.pts[2][1] < plan.pts[1][1] && plan.roleAt(0.2) === 'rise' && plan.roleAt(0.95) === 'close', '고조에서 올라가고 맺음에서 내려온다');
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const chart = chartOf('| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |', KC);
  const w = chart.length;
  const play = (habits) => { const o = { ph: 0, sent: 0, order: 0, closeN: 0, closeEnd: 0, rc: 0, peak: 0, hold: 0, holdLen: 0 };
    for (let seed = 1; seed <= 14; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KC, dials: () => ({ habits, targets: ['3', '7'], noTech: true }) });
      for (let b = 0; b < w * 6; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => {
        o.ph++;
        const N = p.notes;
        N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음 ${x.midi} (${p.sent || p.mode})`); ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); if (x.strong) ok(['chord', 'tension'].includes(x.kind), '센 자리'); });
        if (!p.sent) return;
        o.sent++;
        const T = JAM.SENTENCES.find((h) => h.id === p.sent);
        const idx = p.words.map((x) => T.roles.indexOf(x.role));
        ok(idx.every((v, i) => v >= 0 && (!i || v >= idx[i - 1])), `${p.sent}: 단어의 구실이 틀의 차례대로 (${p.words.map((x) => x.role).join(' ')})`);
        p.words.forEach((x) => ok(x.id === 'free' || JAM.rolesOf(x.id).includes(x.role), `${x.id}는 ${x.role}의 단어`));
        if (T.roles[T.roles.length - 1] === 'close' && p.words.length >= 2) { o.closeN++; if (p.words[p.words.length - 1].role === 'close') o.closeEnd++; }
        if (T.id === 'sn_rise_close' && N.length >= 6) { o.rc++; const pk = N.reduce((bI, x, i) => (x.midi > N[bI].midi ? i : bI), 0); if (pk > 0 && pk < N.length - 1) o.peak++; }
        if (p.words.some((x) => x.id === 'hold_long')) { o.hold++; if (N.some((x) => x.len >= TPB)) o.holdLen++; } // 코드가 바뀌어 부딪히면 그 자리에서 끊어서 (trim) 한 박 넘게까지만 본다
        ok(JAM.describe(p).parts.includes(T.name), '글에 틀 이름');
      });
    }
    return o; };
  const a = play(ALL);
  ok(a.sent / a.ph > 0.3, `문장으로 지은 말 ${pct(a.sent, a.ph).toFixed(0)}%`);
  ok(a.closeEnd / a.closeN > 0.8, `맺음 틀이 맺음 단어로 끝남 ${pct(a.closeEnd, a.closeN).toFixed(0)}%`);
  ok(a.peak / a.rc > 0.7, `고조 → 맺음: 가장 높은 음이 가운데 ${pct(a.peak, a.rc).toFixed(0)}%`);
  ok(a.hold > 5 && a.holdLen === a.hold, `길게 끌기가 든 말 ${a.hold} (다 한 박 넘게 끄는 음이 있다: ${a.holdLen})`);
  eq(play(ALL.filter((id) => !id.startsWith('sn_'))).sent, 0, '틀을 다 꺼 두면 문장으로 짓지 않는다 (예전처럼)');
  const d = JAM.sentenceDemo('sn_rise_close', chart[0].chord, KC, ALL);
  ok(d && d.ms.length >= 5 && d.lens.length === d.ms.length - 1 && d.words.length >= 2, '박물관: 틀로 지은 말 하나');
  ok(JAM.MUSEUM.filter((h) => h.sent).length === JAM.SENTENCES.length && JAM.MUSEUM.find((h) => h.id === 'pd_scale').roleText === '유지', '박물관: 틀 · 단어의 구실');
});

test('되풀이 줄이기 (12-12, 사용자: "로우레벨의 단어들은 반복할 수 있는데 상위레벨의 합쳐진 문장은 반복이 안되게끔 … 반복이 되어도 일정 텀을 두고"): 같은 통째 릭 · 자리 습관과 같은 문장 틀은 열여섯 마디 안에 덜 되풀이한다 (끄면 예전만큼) · 단어는 그대로 되풀이해도 된다', () => {
  const ALL = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id); // 습관 그 자체를 본다: 플레이 규칙(21차)은 빼고
  const KA = { pc: 9, mode: 'major' };
  const chart = chartOf('| Dmaj7 | C#m7 | Bm7 | F#m7 |', KA);
  const w = chart.length;
  const measure = () => { let uN = 0; let uRep = 0; let tN = 0; let tRep = 0; let words = 0; let wordRep = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KA, dials: () => ({ habits: ALL, targets: ['3', '7'], noTech: true }) });
      for (let b = 0; b < 256; b++) ses.notesAt(b, { swing: SWING });
      const L = ses.log;
      let lastSent = null;
      L.forEach((p, i) => {
        const t = p.notes[0].tick / BAR;
        const u = p.ctx || p.sec || p.cell || p.fin;
        if (u) { uN++; if (L.slice(0, i).some((q) => (q.ctx || q.sec || q.cell || q.fin) === u && t - q.notes[0].tick / BAR < 16)) uRep++; }
        if (p.sent) { tN++; if (p.sent === lastSent) tRep++; lastSent = p.sent; p.words.forEach((x) => { if (x.id !== 'free') { words++; if (L.slice(Math.max(0, i - 3), i).some((q) => q.words.some((y) => y.id === x.id))) wordRep++; } }); }
      });
    }
    return { u: uRep / uN, t: tRep / tN, word: wordRep / words }; };
  const keep = JAM.KNOB.repeatBars;
  let off;
  try { JAM.KNOB.repeatBars = 0; off = measure(); } finally { JAM.KNOB.repeatBars = keep; }
  const on = measure();
  ok(on.u < off.u * 0.6, `같은 릭 · 자리 습관이 16마디 안에 또: 끔 ${pct(off.u, 1).toFixed(0)}% → 켬 ${pct(on.u, 1).toFixed(0)}%`);
  ok(on.t < off.t * 0.7, `같은 문장 틀이 바로 다음에 또: 끔 ${pct(off.t, 1).toFixed(0)}% → 켬 ${pct(on.t, 1).toFixed(0)}%`);
  ok(on.word >= off.word * 0.5, `단어는 막지 않는다 (가까운 세 말 안에서 같은 단어: 끔 ${pct(off.word, 1).toFixed(1)}% · 켬 ${pct(on.word, 1).toFixed(1)}%. 단어가 많아서 원래 드물다)`);
});

test('21차 플레이 규칙 (12-12, 사용자: "비슷비슷한거 양산해놓는것보다는 … 실시간(?) 플레이규칙을 다양하게해서 똑같은거도 다양하게 치면" · "타겟음 박는거는 지키는게 맞지?"): 규칙을 켜면 말의 40%↑에 얹힌다 · 규칙마다 다 나온다 · 얹혀도 음이 겹치지 않고 스케일 밖 음은 풀리고 센 자리는 코드톤 · 텐션 · 다 끄면 없다 · 박물관에서 같은 말을 그대로 · 규칙대로 들려준다', () => {
  ok(JAM.RULES.length === 11 && JAM.RULES.every((h) => h.fam in JAM.RULE_FAMS && h.since.startsWith('21차')), '규칙 열하나 · 갈래');
  ok(JAM.MUSEUM.filter((h) => h.rule).length === JAM.RULES.length, '박물관의 [규칙] 탭');
  const ALLR = JAM.MUSEUM.filter((h) => !h.family).map((h) => h.id); // 규칙까지 다 켠 것
  const songs = [['C 키 8마디', '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |', KC], ['마이너 16', ...P('minor-16')], ['보사노바풍', ...P('bossa')], ['테스트 곡', SONGS[5][1], KC]];
  const play = (habits) => { const o = { ph: 0, ruled: 0, per: {}, fin: 0, finRuled: 0, desc: 0 };
    songs.forEach(([, text, k]) => { const chart = chartOf(text, k); const w = chart.length;
      for (let seed = 1; seed <= 8; seed++) {
        const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => k, dials: () => ({ habits, targets: ['3', '7'], noTech: true, endTonic: true }) });
        for (let b = 0; b < Math.max(w * 4, 128); b++) ses.notesAt(b, { swing: SWING });
        let end = -1;
        ses.log.forEach((p) => {
          o.ph++;
          const N = p.notes;
          ok(N[0].tick >= end, `말끼리 겹치지 않는다 (${p.rules.map((x) => x.id)})`);
          end = N[N.length - 1].tick + N[N.length - 1].len;
          N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '말 안에서 겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, `스케일 밖 음은 풀린다 (${p.rules.map((r) => r.id)})`); if (x.strong) ok(['chord', 'tension'].includes(x.kind), `센 자리 (${p.rules.map((r) => r.id)})`); ok(x.midi >= JAM.LO && x.midi <= JAM.HI, '음역'); });
          if (p.fin || p.theme === 'near') { o.fin++; if (p.rules.length) o.finRuled++; }
          if (!p.rules.length) return;
          o.ruled++;
          p.rules.forEach((x) => { o.per[x.id] = (o.per[x.id] || 0) + 1; });
          if (JAM.describe(p).parts.some((t) => t.startsWith('규칙: '))) o.desc++;
        });
      }
    });
    return o; };
  const on = play(ALLR);
  ok(on.ruled / on.ph > 0.4, `규칙이 얹힌 말 ${pct(on.ruled, on.ph).toFixed(0)}%`);
  JAM.RULES.forEach((h) => ok(on.per[h.id] > 0, `${h.id}가 나온다: ${JSON.stringify(on.per)}`));
  eq(on.desc, on.ruled, '머릿속 글에 "규칙: …"');
  eq(on.finRuled, 0, '곡의 마무리 · 테마 그대로에는 안 얹는다');
  eq(play(ALLR.filter((id) => !id.startsWith('rl_'))).ruled, 0, '규칙을 다 꺼 두면 없다');
  // 박물관: ii–V–I에서 같은 씨앗으로 그대로 · 규칙대로
  [{ pc: 0, mode: 'major' }, { pc: 9, mode: 'minor' }].forEach((k) => JAM.RULES.forEach((h) => {
    const d = JAM.ruleDemo(h.id, k, ALLR.filter((id) => !id.startsWith('rl_')));
    ok(d && d.a.length >= 8 && d.b.length >= 3 && d.chords.length === 4 && d.say, `${k.mode} ${h.id}: 들려줄 말`);
    if (h.id === 'rl_early' || h.id === 'rl_late') {
      const dd = h.id === 'rl_early' ? -1 : 1; // 8분음표 단위
      ok(d.a.length === d.b.length && d.a.every((x, i) => d.b[i].midi === x.midi && d.b[i].t === x.t + dd), `${h.id}: 음은 그대로, 반 박 ${dd < 0 ? '당겨서' : '밀어서'}`);
    }
    if (h.id === 'rl_reg' && d.say !== '넓게 오르내리기' && d.a.length === d.b.length && d.a.every((x, i) => d.b[i].t === x.t)) { const dd = d.a.map((x, i) => d.b[i].midi - x.midi); if (dd.every((v) => v === dd[0]) && dd[0]) ok(Math.abs(dd[0]) === 12, '통째 릭(음이 다 똑같이 옮겨진 것)은 옥타브째'); }
  }));
  // 규칙마다의 모양: 같은 씨앗 · 규칙 난수로 규칙 없이 · 규칙으로 지어 견준다 (ii–V–I 네 마디)
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 | Em7 | A7 | Dm7 | G7 |', KC);
  const w = chart.length;
  const words = ALLR.filter((id) => !id.startsWith('rl_') && !id.startsWith('pk_') && !JAM.KEYLICKS.some((x) => x.id === id)); // 키의 펜타 릭 · 마디 앞 꾸밈(22차)은 빼고 (지어서 치는 말에 규칙만 얹힌 것을 보려고)
  const both = (id, seed, targets = ['3', '7']) => [false, true].map((onR) => { const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), rrng: rngOf(seed * 31), cycle: w, home: () => KC, dials: () => ({ habits: onR ? words.concat([id]) : words, targets, noTech: true, ruleForce: onR ? id : null }) }); for (let b = 0; b < 64; b++) ses.notesAt(b, { swing: SWING }); return ses.log; });
  const ruled = (id, f, targets) => { let n = 0; for (let seed = 1; seed <= 24; seed++) { const [A, B] = both(id, seed, targets); B.forEach((p, i) => { const r = p.rules.find((x) => x.id === id); if (r) { n++; f(p, r, A[i]); } }); } return n; };
  // 앉는 음 바꾸기: 3도만 · 7도만이면 센 자리가 거의 그 도수, 다른 타겟음 쪽이면 그 도수들. 켜 둔 타겟음 밖으로는 안 간다
  const deg = (x) => (x.ch.tones.find((t) => t.pc === mod(x.midi, 12)) || {}).role;
  let aimN = 0; let aimOk = 0; const vs = new Set();
  ruled('rl_aim', (p, r) => { vs.add(r.v); if (r.v === 'far') return; p.notes.filter((x) => x.strong).forEach((x) => { aimN++; if ({ 3: ['third'], 7: ['seventh'], x: ['root', 'fifth'] }[r.v].includes(deg(x))) aimOk++; }); }, ['R', '3', '5', '7']);
  ok(['3', '7', 'x', 'far'].every((v) => vs.has(v)), `앉는 음의 갈래: ${[...vs].join(' ')}`);
  ok(aimOk / aimN > 0.75, `고른 쪽에 앉는다 ${pct(aimOk, aimN).toFixed(0)}%`);
  // 두 코드에 한 번 앉기: 코드가 바뀐 첫 음 가운데 센 자리가 아닌 것이 있다 · 도미넌트 → 4도 위로 풀리는 자리는 늘 센 자리
  let skipN = 0; let resN = 0;
  ruled('rl_skip', (p) => { p.notes.forEach((x, i) => { if (!i || x.chord === p.notes[i - 1].chord) return; const a = p.notes[i - 1].ch; const res = ['7', '7sus4', '7b5', '7#5', '7alt'].includes(a.quality) && mod(x.ch.rootPc - a.rootPc, 12) === 5; if (res) { resN++; ok(x.strong, '해결하는 자리는 앉는다'); } else if (!x.strong) skipN++; }); });
  ok(skipN > 0 && resN > 0, `건너뛴 자리 ${skipN} · 해결하는 자리 ${resN}`);
  // 셋잇단 · 촘촘히 · 쉬기 · 성기게 · 조각
  ok(ruled('rl_trip', (p) => ok(p.notes.some((x) => [4, 8].includes(mod(x.tick, TPB))), '셋잇단 자리')) > 0, '셋잇단');
  ok(ruled('rl_burst', (p) => { let run = 0; let best = 0; p.notes.forEach((x, i) => { run = i && x.tick - p.notes[i - 1].tick === 3 ? run + 1 : 0; best = Math.max(best, run); }); ok(best >= 3, '16분 넷이 이어진다'); }) > 0, '촘촘히');
  ok(ruled('rl_breath', (p) => ok(p.notes.some((x, i) => i && x.tick - (p.notes[i - 1].tick + p.notes[i - 1].len) >= TPB), '말 가운데 한 박 넘게 쉰다')) > 0, '쉬기');
  ok(ruled('rl_sparse', (p, r, a) => { if (a && a.notes.length > p.notes.length) ok(p.notes.filter((x) => mod(x.tick, TPB)).length <= a.notes.filter((x) => mod(x.tick, TPB)).length, '박 머리가 아닌 음이 준다'); }) > 0, '성기게');
  ok(ruled('rl_frag', (p) => { const ioi = p.notes.slice(1).map((x, i) => x.tick - p.notes[i].tick); const k = ioi.indexOf(Math.max(...ioi.slice(0, 6))); ok(k >= 1 && JSON.stringify(ioi.slice(0, k)) === JSON.stringify(ioi.slice(k + 1, 2 * k + 1)), `조각의 리듬이 되풀이된다 ${ioi.join(',')}`); }) > 0, '조각');
  // 거꾸로: 같은 리듬에서 오르내림이 뒤집힌다 (규칙 없는 말과 음높이의 상관이 음수 쪽)
  let cs = 0; let cn = 0;
  ruled('rl_flip', (p, r, a) => { if (!a || a.notes.length !== p.notes.length || a.notes.length < 6) return; const X = a.notes.map((x) => x.midi); const Y = p.notes.map((x) => x.midi); const mx = X.reduce((s, v) => s + v, 0) / X.length; const my = Y.reduce((s, v) => s + v, 0) / Y.length; const c = X.reduce((s, v, i) => s + (v - mx) * (Y[i] - my), 0) / Math.sqrt(X.reduce((s, v) => s + (v - mx) ** 2, 0) * Y.reduce((s, v) => s + (v - my) ** 2, 0) || 1); cs += c; cn++; });
  ok(cn >= 5 && cs / cn < 0, `거꾸로: 오르내림의 상관 ${(cs / cn).toFixed(2)} (${cn}말)`);
});

test('손 자리 고정 (12-12, 사용자: "파트너의 손자리 … 고정할수가 있으려나?" · 다섯 단계 → 1 · 2번을 합쳐 넷 · "4개프렛 박스형"): 꽉은 모든 음이 박스(네 프렛 + 좌우 한 프렛) 안이고 타겟은 네 프렛 안 · 느슨은 타겟만 네 프렛 안이고 꼭대기에서 밖으로 뻗는다 · 기준은 박스 쪽으로 끌린다 · 자유는 예전과 똑같다', () => {
  const FB = globalThis.TT.fretboard;
  const ALLR = JAM.MUSEUM.filter((h) => !h.family).map((h) => h.id); // 규칙까지 다 켜고
  // 박스: 네 프렛에도 열두 음이 다 있고, 좌우 한 프렛까지면 반음 하나 안 비고 이어진다 (네 프렛만이면 줄 사이마다 비어서 1 · 2번을 합쳤다)
  [1, 5, 9, 12].forEach((lo) => {
    const b = JAM.boxOf({ lo, mode: 'tight' });
    eq(new Set([...b.core].map((m) => mod(m, 12))).size, 12, `${lo}프렛: 네 프렛에 열두 음`);
    for (let m = b.min; m <= b.max; m++) ok(b.wide.has(m), `${lo}프렛: 좌우 한 프렛까지면 ${m}도 있다`);
    ok(b.mid >= b.min + 6 && b.mid <= b.max - 6, `${lo}프렛: 가운데는 박스 안 (위쪽 네 줄 쪽)`);
  });
  const b5 = JAM.boxOf({ lo: 5, mode: 'tight' });
  ok([49, 54, 59, 68].every((m) => !b5.core.has(m) && b5.wide.has(m)), '5~8프렛만이면 C♯3 · F♯3 · B3 · G♯4가 빈다 → 벌리면 채워진다');
  const songs = [['C 키 8마디', '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |', KC], ['마이너 16', ...P('minor-16')], ['블루스', ...P('blues-bird')], ['테스트 곡', SONGS[5][1], KC]];
  const play = (hand, seeds = 5) => { const out = [];
    songs.forEach(([, text, k]) => { const chart = chartOf(text, k); const w = chart.length;
      for (let seed = 1; seed <= seeds; seed++) {
        const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => k, dials: () => ({ habits: ALLR, targets: ['3', '7'], noTech: true, endTonic: true, hand }) });
        for (let b = 0; b < 160; b++) ses.notesAt(b, { swing: SWING });
        ses.log.forEach((p) => out.push(p));
      } });
    return out; };
  const check = (L) => { let end = -1; L.forEach((p) => { const N = p.notes; N.forEach((x, i) => { if (i) ok(x.tick >= N[i - 1].tick + N[i - 1].len, '겹치지 않는다'); if (x.kind === 'out') ok(N[i + 1] && Math.abs(N[i + 1].midi - x.midi) === 1, '스케일 밖 음은 풀린다'); }); if (N[0].tick >= end) end = N[N.length - 1].tick + N[N.length - 1].len; }); };
  [1, 5, 12].forEach((lo) => {
    const box = JAM.boxOf({ lo, mode: 'tight' });
    const T = play({ mode: 'tight', lo });
    check(T);
    T.forEach((p) => {
      eq(p.hand.lo, lo, `꽉 ${lo}: 손 자리는 박스`);
      p.notes.forEach((x) => {
        ok(box.wide.has(x.midi), `꽉 ${lo}: ${x.midi}는 박스 안 (${p.mode})`);
        ok(x.place.fret === 0 ? lo === 1 : x.place.fret >= lo - 1 && x.place.fret <= lo + 4, `꽉 ${lo}: 줄 · 프렛도 박스 안 (${x.place.string}줄 ${x.place.fret}프렛)`);
        ok(FB.midiAt(x.place.string, x.place.fret) === x.midi, '줄 · 프렛이 음과 맞다');
        if (x.strong) ok(box.core.has(x.midi), `꽉 ${lo}: 타겟은 네 프렛 안`);
      });
    });
  });
  // 느슨: 타겟은 네 프렛 안, 말의 꼭대기에서 박스 밖으로 뻗기도 한다 (5프렛 자리)
  const L = play({ mode: 'loose', lo: 5 });
  check(L);
  let n = 0; let outN = 0;
  L.forEach((p) => { eq(p.hand.lo, 5, '느슨: 손 자리는 박스'); p.notes.forEach((x) => { n++; if (!b5.wide.has(x.midi)) outN++; if (x.strong) ok(b5.core.has(x.midi), '느슨: 타겟은 네 프렛 안'); }); });
  ok(outN / n > 0.03 && outN / n < 0.25, `느슨: 박스 밖으로 뻗는 음 ${pct(outN, n).toFixed(1)}%`);
  // 기준: 자유보다 박스 가운데에 가깝고, 손 자리도 박스 둘레
  const near = (Q, box) => Q.reduce((a, p) => a + Math.abs(p.notes.reduce((s, x) => s + x.midi, 0) / p.notes.length - box.mid), 0) / Q.length;
  const b1 = JAM.boxOf({ lo: 1, mode: 'guide' });
  const G = play({ mode: 'guide', lo: 1 });
  const F = play(null);
  check(G);
  ok(near(G, b1) < near(F, b1) - 1, `기준: 말 높이가 박스 가운데에 가깝다 (${near(G, b1).toFixed(1)} · 자유 ${near(F, b1).toFixed(1)})`);
  ok(G.filter((p) => Math.abs(p.hand.lo - 1) <= 3).length / G.length > 0.7, '기준: 손 자리가 대개 박스 둘레');
  // 자유: hand가 없거나 'free'면 예전과 똑같은 줄
  const sig = (Q) => JSON.stringify(Q.map((p) => p.notes.map((x) => [x.tick, x.midi])));
  eq(sig(play({ mode: 'free', lo: 5 }, 2)), sig(play(null, 2)), '자유는 예전 그대로');
});

test('1번 폼 통짜 (12-12 밤, 사용자: "도레 / 미파솔 / 라시 이렇게 3개의 줄로 해서 같은규칙으로 이어붙힌거야 / 5번줄에서 시작하면 1번줄로 끝나고 6번줄에서 시작하면 2번줄로 끝나고 / 그 위아래에 잘린 모양을 조금 더" · "음 무조건 라b으로"): 폼 칸이 말한 그대로 · 키 밖의 음은 ♭으로 그 음 바로 아래 칸 · 음마다 한 자리 · 마이너 키는 나란한 메이저 폼 · 꽉이면 폼에서만 · 느슨이면 타겟만 폼에서', () => {
  const FB = globalThis.TT.fretboard;
  const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const C = { pc: 0, mode: 'major' };
  const rowsOf = (f, nat) => { const o = {}; f.cells.forEach((c, m) => { if (f.core.has(m) === nat) (o[c.string] = o[c.string] || []).push(`${NM[mod(m, 12)]}${c.fret}`); }); Object.keys(o).forEach((s) => o[s].sort((a, b) => parseInt(a.replace(/\D+/, ''), 10) - parseInt(b.replace(/\D+/, ''), 10))); return o; };
  const f11 = JAM.formOf({ mode: 'tight', shape: '1-1' }, C);
  eq(rowsOf(f11, true), { 1: ['E12', 'F13', 'G15'], 2: ['A10', 'B12', 'C13', 'D15'], 3: ['E9', 'F10', 'G12'], 4: ['A7', 'B9', 'C10', 'D12'], 5: ['E7', 'F8', 'G10'], 6: ['A5', 'B7', 'C8', 'D10'] }, '1-1 (C): 6번줄 라시도레 · 5번줄 미파솔 … 1번줄 미파솔');
  const f12 = JAM.formOf({ mode: 'tight', shape: '1-2' }, C);
  eq(rowsOf(f12, true), { 1: ['A5', 'B7', 'C8', 'D10'], 2: ['E5', 'F6', 'G8'], 3: ['A2', 'B4', 'C5', 'D7'], 4: ['E2', 'F3', 'G5'], 5: ['A0', 'B2', 'C3', 'D5'], 6: ['E0', 'F1', 'G3'] }, '1-2 (C): 5번줄 라시도레에서 · 6번줄은 아래 옥타브의 미파솔');
  const fl = rowsOf(f11, false);
  ok(fl[6].includes('Ab4') && fl[6].includes('Bb6') && fl[6].includes('Db9') && fl[5].includes('Eb6') && fl[5].includes('Gb9'), `키 밖의 음은 ♭으로 그 음 바로 아래 칸 (라♭ = 라 아래): ${JSON.stringify(fl)}`);
  [f11, f12].forEach((f) => {
    const places = new Set([...f.cells.values()].map((c) => `${c.string}:${c.fret}`));
    eq(places.size, f.cells.size, '음마다 한 자리, 자리마다 한 음');
    f.cells.forEach((c, m) => eq(FB.midiAt(c.string, c.fret), m, '칸의 음높이'));
    for (let m = f.min; m <= f.max; m++) ok(f.wide.has(m) || ![0, 2, 4, 5, 7, 9, 11].includes(mod(m, 12)), `음역 안의 키 음은 다 폼에 (${m})`);
  });
  eq(JAM.formOf({ mode: 'tight', shape: '1-1' }, { pc: 9, mode: 'minor' }).rows, f11.rows, 'A 마이너는 C 메이저 폼');
  // 조각 (12-12 밤, 사용자: "대략적인 손위치를 그 도~시로 약하게 조각내서 표시해줄래?"): 한 옥타브 = 도레 · 미파솔 · 라시 세 줄
  eq(f11.units.map((x) => [x.u, x.rows.map((r) => `${r.string}:${r.lo}-${r.hi}`).join(' ')]), [[-1, '6:5-7'], [0, '6:8-10 5:7-10 4:7-9'], [1, '4:10-12 3:9-12 2:10-12'], [2, '2:13-15 1:12-15']], '1-1 (C)의 조각: 아래 도막 · 도~시 둘 · 위 도막');
  ok(JAM.formOf({ mode: 'tight', shape: '1-1' }, { pc: 4, mode: 'major' }).cut, 'E 메이저 1-1은 지판 끝에 걸려 잘린 모양');
  // 칠 때: 꽉이면 모든 음이 폼(♭ 포함)에서 · 그 칸에서 · 타겟은 폼의 키 음 / 느슨이면 타겟만
  const ALLR = JAM.MUSEUM.filter((h) => !h.family).map((h) => h.id);
  const songs = [['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |', C], [...P('minor-16')], ['| Emaj7 | C#m7 | F#m7 | B7 |', { pc: 4, mode: 'major' }], [...P('blues-bird')]];
  let unitN = 0;
  let unitShare = 0;
  ['tight', 'loose'].forEach((mode) => ['1-1', '1-2'].forEach((shape) => songs.forEach(([text, k]) => {
    const f = JAM.formOf({ mode, shape }, k);
    const chart = chartOf(text, k);
    const w = chart.length;
    for (let seed = 1; seed <= 3; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 120, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => k, dials: () => ({ habits: ALLR, targets: ['3', '7'], noTech: true, endTonic: true, hand: { mode, shape } }) });
      for (let b = 0; b < 128; b++) ses.notesAt(b, { swing: SWING });
      ses.log.forEach((p) => { ok(f.units.some((x) => x.u === p.hand.unit), `${shape}: 말마다 친 조각이 있다 (${p.hand.unit})`); unitN++; unitShare += p.notes.filter((x) => Math.floor((x.midi - f.T) / 12) === p.hand.unit).length / p.notes.length; });
      ses.log.forEach((p) => p.notes.forEach((x, i) => {
        if (mode === 'tight') ok(f.wide.has(x.midi), `꽉 ${shape}: ${x.midi}는 폼에 (${p.mode})`);
        const c = f.cells.get(x.midi);
        if (c) ok(c.string === x.place.string && c.fret === x.place.fret, `${shape}: 폼에 있는 음은 그 칸에서`);
        if (x.strong) ok(f.core.has(x.midi), `${mode} ${shape}: 타겟은 폼의 키 음`);
        if (x.kind === 'out') ok(p.notes[i + 1] && Math.abs(p.notes[i + 1].midi - x.midi) === 1, '스케일 밖 음은 풀린다');
      }));
    }
  })));
  ok(unitShare / unitN > 0.65, `조각이 말을 담는다: 말의 음 가운데 그 조각 안 ${pct(unitShare, unitN).toFixed(0)}%`);
  // 음마다의 조각 (12-12 밤, 사용자: "훼이크가 있어 나온곳과 실제 치는곳이 다른게 있어" · "손이 가있을 위치를 미리 좀 예견해줄수 있나"):
  // 음을 따라가되 지나가는 음 한두 개로 깜빡이지 않게 · ahead()로 앞으로 칠 음과 그 조각을 꺼내지 않고 본다 · 조각이 바뀌는 음은 한 박 넘게 앞서 보인다
  {
    const chart = chartOf('| Cmaj7 | Am7 | Dm7 | G7 | Em7 | Am7 | Dm7 | G7 |', C);
    const w = chart.length;
    const mk = () => JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(4242), styles: true, cycle: w, home: () => C, dials: () => ({ habits: ALLR, targets: ['3', '7'], noTech: true, endTonic: true, hand: { mode: 'tight', shape: '1-1' } }) });
    const a = mk();
    const b = mk();
    const known = new Map();
    const outA = [];
    const outB = [];
    for (let beat = 0; beat < 128; beat++) {
      a.notesAt(beat, { swing: SWING }).forEach((x) => outA.push([beat, x.midi, x.unit]));
      a.ahead(beat + 1, 3).forEach((x) => { if (!known.has(x.tick)) known.set(x.tick, beat); });
      b.notesAt(beat, { swing: SWING }).forEach((x) => outB.push([beat, x.midi, x.unit]));
    }
    eq(outA, outB, 'ahead()는 보기만 한다 (부른 쪽과 안 부른 쪽의 연주가 같다)');
    ok(outA.every((x) => x[2] != null), '음마다 조각이 붙어 나온다');
    let n = 0; let same = 0; let ch = 0; let early = 0;
    const tally = (ses, kn) => ses.log.forEach((p) => p.notes.forEach((x, i) => {
      n++;
      if (Math.floor((x.midi - f11.T) / 12) === x.unit) same++;
      if (i && x.unit !== p.notes[i - 1].unit) { ch++; const kb = kn.get(x.tick); if (kb != null && kb <= Math.floor(x.tick / TPB) - 1) early++; ok(p.notes.slice(i, i + 3).length < 3 || p.notes.slice(i, i + 3).every((y) => y.unit === x.unit), '조각이 바뀌면 세 음 넘게 그 조각'); }
    }));
    tally(a, known);
    [77, 1001].forEach((sd) => { // 씨앗 하나로는 흔들려서 셋을 합쳐 본다
      const ses = JAM.create({ at: (bb) => chart[mod(bb, w)], bpm: () => 110, rng: rngOf(sd), styles: true, cycle: w, home: () => C, dials: () => ({ habits: ALLR, targets: ['3', '7'], noTech: true, endTonic: true, hand: { mode: 'tight', shape: '1-1' } }) });
      const kn = new Map();
      for (let beat = 0; beat < 128; beat++) { ses.notesAt(beat, { swing: SWING }); ses.ahead(beat + 1, 3).forEach((x) => { if (!kn.has(x.tick)) kn.set(x.tick, beat); }); }
      tally(ses, kn);
    });
    ok(same / n > 0.8, `치는 음이 그 조각 안 ${pct(same, n).toFixed(0)}%`);
    ok(ch > 0 && early / ch > 0.9, `조각이 바뀌는 음이 한 박 넘게 앞서 보인다 ${early}/${ch}`);
  }
});

test('22차 마디 앞 꾸밈 (12-12 밤, 사용자: "마디 시작에서 보통 타겟음으로 갈때 정직하게 딱 타겟음부터 시작하지않고 꾸며가지고 마디 전부터 몇개의 음표 빠르게 들어가"): 유형 여섯 · 마디 첫 박의 타겟 앞 한 박이 16분 · 셋잇단으로 · 타겟은 그대로 · 하나만 켜면 그 모양만 · 다 끄면 없다 · 글과 박물관', () => {
  ok(JAM.PICKUPS.length === 6 && JAM.PICKUPS.every((h) => h.since.startsWith('22차') && h.at.every((o) => o < 0 && o >= -12)), '꾸밈 여섯 · 마디 앞 한 박 안');
  ok(JAM.MUSEUM.filter((h) => h.ctx === 'pickup').length === 6, '박물관 22차');
  const KCx = { pc: 0, mode: 'major' };
  eq(JAM.demo('pk_up', chartOf('| C |', KCx)[0].chord, KCx), [71, 67, 69, 71, 72], '박물관: G7 위 셋째 박에 시, 마지막 박에 솔 라 시 → C의 도 (앞 음은 하나만: 사용자 "의도한거보다는 긴것같은데")');
  eq(JAM.demoPads('pk_up', KCx).map((x) => x[0]), ['G7', 'Cmaj7']);
  eq(JAM.demoLens('pk_turn').map((x) => +x.toFixed(2)), [2, 0.67, 0.67, 0.67], '셋잇단 돌기: 마지막 박을 셋잇단으로');
  const ALLx = JAM.MUSEUM.filter((h) => !h.family && !h.rule).map((h) => h.id);
  const chart = chartOf('| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', KCx);
  const w = chart.length;
  const play = (habits) => { const L = []; for (let seed = 1; seed <= 10; seed++) { const ses = JAM.create({ at: (b) => chart[mod(b, w)], bpm: () => 110, rng: rngOf(seed * 7919), styles: true, cycle: w, home: () => KCx, dials: () => ({ habits, targets: ['3', '7'], noTech: true }) }); for (let b = 0; b < 128; b++) ses.notesAt(b, { swing: SWING }); ses.log.forEach((p) => L.push(p)); } return L; };
  const all = play(ALLx);
  const used = new Set([].concat(...all.map((p) => p.pickups)));
  ok(used.size >= 5, `여러 꾸밈이 나온다: ${[...used].join(' ')}`);
  ok(all.filter((p) => p.pickups.length).every((p) => JAM.describe(p).parts.some((t) => t.startsWith('마디 앞 꾸밈: '))), '글에 "마디 앞 꾸밈: …"');
  // 하나만 켜면 그 모양만: 반음으로 밀고 오기 = 마디 첫 박의 타겟 T 앞에 T−3 · T−2 · T−1을 16분으로 (스케일 밖 음도 다 반음으로 풀린다)
  const only = play(ALLx.filter((id) => !id.startsWith('pk_')).concat(['pk_chrom']));
  let n = 0; let shaped = 0;
  only.forEach((p) => {
    p.pickups.forEach((id) => eq(id, 'pk_chrom'));
    n += p.pickups.length;
    p.notes.forEach((x, i) => { if (i >= 3 && x.strong && mod(x.tick, BAR) === 0) { const q = p.notes.slice(i - 3, i); if (q.every((y, k) => y.tick === x.tick - 9 + 3 * k && y.midi === x.midi - 3 + k && y.straight)) shaped++; } });
  });
  ok(n > 0 && shaped >= n, `반음으로 밀고 오기 ${n}번이 다 그 모양 (${shaped})`);
  eq(play(ALLx.filter((id) => !id.startsWith('pk_'))).filter((p) => p.pickups.length).length, 0, '다 끄면 없다');
});

console.log('');

// ---------- 기록 모드 (12-12 밤): 파트너가 친 음 → 곡의 멜로디 ----------
test('기록: 파트너가 친 음(틱)을 곡의 멜로디 글로 옮긴다 (읽히고 · 음 대부분이 남고 · 자리를 짝지어)', () => {
  const LK = globalThis.TT.licks;
  ['ii–V–I', '테스트 곡', '리듬 체인지'].forEach((nm) => {
    const sg = SONGS.find((x) => x[0] === nm);
    const chart = chartOf(sg[1], sg[2]);
    const W = chart.length;
    const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => sg[3], rng: rngOf(9), cycle: W });
    const got = [];
    const beats = W * 2;
    for (let b = 0; b < beats; b++) ses.notesAt(b, { swing: SWING }).forEach((q) => got.push({ tick: q.tick, len: q.len, midi: q.midi, place: q.place || null }));
    ok(got.length > 20 && got.every((q) => Number.isInteger(q.tick)), `${nm}: 틱이 온다`);
    const bars = beats / 4;
    const t = LK.tuneOfTicks(got, bars);
    ok(t.bars.length === bars, `${nm}: 마디 수`);
    const r = LK.parseNotes(t.bars.join(' | '));
    ok(!r.errors.length, `${nm}: 읽힘 ${JSON.stringify(r.errors.slice(0, 2))}`);
    const ticks = new Set(got.map((q) => q.tick));
    ok(r.notes.length >= ticks.size * 0.85, `${nm}: 음 ${r.notes.length} / ${ticks.size}`);
    t.places.forEach((row, b) => ok(row.length === r.notes.filter((n) => n.bar === b).length, `${nm}: ${b + 1}마디 자리 수`));
  });
});

test('컴핑과 같은 악보: 컴핑이 G7에 ♭9를 붙이면(tail · compTen) 잼 파트너도 그 칸에서 9 대신 ♭9 (12-13)', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const mk = (sym, ten) => { const c = TH.parseChord(sym); return ten ? Object.assign({}, c, { tail: `${c.tail || ''}(${ten})`, compTen: ten }) : c; };
  const count = (ten) => {
    const seq = [mk('Dm7'), mk('G7', ten), mk('Cmaj7'), mk('Cmaj7')];
    const chart = [];
    seq.forEach((c) => { for (let i = 0; i < 4; i++) chart.push({ chord: c, key, start: i === 0, beatInBar: i }); });
    let flat = 0; let nat = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const ses = JAM.create({ at: (b) => chart[((b % 16) + 16) % 16], from: 0, bpm: () => 140, rng: rngOf(seed * 31), cycle: 16 });
      for (let b = 0; b < 64; b++) ses.notesAt(b, {}).forEach((x) => { const bb = Math.floor(x.tick / TPB) % 16; if (bb >= 4 && bb < 8) { if (x.midi % 12 === 8) flat++; if (x.midi % 12 === 9) nat++; } });
    }
    return { flat, nat };
  };
  const a = count(null);
  const b = count('b9');
  ok(a.nat > a.flat, `텐션 없으면 9가 많다 (♭9 ${a.flat} · 9 ${a.nat})`);
  ok(b.flat > b.nat, `컴핑이 ♭9면 ♭9가 많다 (♭9 ${b.flat} · 9 ${b.nat})`);
});

test('자동 타겟음: 그 칸의 코드에 autoTgt(3 · 7 + 컴핑의 텐션)가 붙어 오면 센 자리에 그 텐션도 앉는다 (12-13)', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const count = (auto) => {
    const c = TH.parseChord('Cmaj7');
    const C = Object.assign({}, c, { tail: 'maj7(9)', compTen: '9' }, auto ? { autoTgt: ['3', '7', '9'] } : {});
    const chart = [];
    [TH.parseChord('Dm7'), TH.parseChord('G7'), C, C].forEach((x) => { for (let i = 0; i < 4; i++) chart.push({ chord: x, key, start: i === 0, beatInBar: i }); });
    let d = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const ses = JAM.create({ at: (b) => chart[((b % 16) + 16) % 16], from: 0, bpm: () => 120, rng: rngOf(seed * 17), cycle: 16, dials: () => ({ targets: ['3', '7'] }) });
      for (let b = 0; b < 64; b++) ses.notesAt(b, {});
      ses.log.forEach((p) => p.notes.forEach((x) => { if (Math.floor(x.tick / TPB) % 16 >= 8 && x.strong && x.midi % 12 === 2) d++; }));
    }
    return d;
  };
  const a = count(false);
  const b = count(true);
  ok(b > a * 2, `자동이면 Cmaj7(9) 칸의 센 9가 늘어난다 (${a} → ${b})`);
});

test('간단 ↔ 복잡 = 마디마다 최대 음 수 (cap 2 · 4 · 8): 어느 마디도 넘지 않는다 · 말이 이어져도 (12-14)', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const chart = [];
  'Dm7 G7 Cmaj7 A7'.split(' ').map(TH.parseChord).forEach((c) => { for (let i = 0; i < 4; i++) chart.push({ chord: c, key, start: i === 0, beatInBar: i }); });
  [[0, 2], [0.25, 4], [0.5, 8]].forEach(([v, cap]) => {
    for (let seed = 1; seed <= 6; seed++) {
      const ses = JAM.create({ at: (b) => chart[((b % 16) + 16) % 16], from: 0, bpm: () => 140, rng: rngOf(seed * 101 + cap), cycle: 16, dials: () => ({ dense: v, cap, targets: ['3', '7'] }) });
      const per = new Map();
      for (let b = 0; b < 64; b++) ses.notesAt(b, {}); 
      ses.log.forEach((p) => p.notes.forEach((x) => { const bar = Math.floor(x.tick / BAR); per.set(bar, (per.get(bar) || 0) + 1); }));
      per.forEach((n, bar) => ok(n <= cap, `cap ${cap}: ${bar}마디 ${n}음`));
    }
  });
});

test('리듬 칸 (levels): 말마다 리듬 하나를 칸의 확률로 · 왼쪽 끝은 2분 위주 · 오른쪽 끝은 16분 위주 · 세 칸 넘게 안 뜀 · 그 리듬보다 짧은 사이 없음 (12-14)', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const chart = [];
  'Dm7 G7 Cmaj7 A7'.split(' ').map(TH.parseChord).forEach((c) => { for (let i = 0; i < 4; i++) chart.push({ chord: c, key, start: i === 0, beatInBar: i }); });
  [[0, 0], [4, 4]].forEach(([pos, want]) => {
    const cnt = [0, 0, 0, 0, 0];
    for (let seed = 1; seed <= 8; seed++) {
      const ses = JAM.create({ at: (b) => chart[((b % 16) + 16) % 16], from: 0, bpm: () => 140, rng: rngOf(seed * 37 + pos), cycle: 16, dials: () => ({ levels: { pos }, targets: ['3', '7'] }) });
      for (let b = 0; b < 96; b++) ses.notesAt(b, {});
      let prev = null;
      ses.log.forEach((p) => {
        if (p.level == null) return;
        cnt[p.level]++;
        if (prev != null) ok(Math.abs(p.level - prev) <= 2, `세 칸 넘게 뜀 (${prev} → ${p.level})`);
        prev = p.level;
        const g = Math.floor(BAR / [2, 4, 8, 12, 16][p.level]);
        p.notes.forEach((x, i) => { if (i) ok(x.tick - p.notes[i - 1].tick >= g, `리듬 ${p.level}보다 짧은 사이`); });
      });
    }
    const sum = cnt.reduce((a, b) => a + b, 0);
    ok(cnt[want] / sum > 0.5, `칸 ${pos}: 리듬 ${want}이 절반 넘게 (${cnt.join(' · ')})`);
  });
  const a = JAM.autoLevelPos(0); const b = JAM.autoLevelPos(8); const c = JAM.autoLevelPos(15);
  ok(a < 1 && b > 3 && c < 1.5, `자동: 16마디에 잔잔 → 고조 → 잔잔 (${a} · ${b} · ${c})`);
});

test('밴드와 같이 (12-15): 스톱 타임이면 브레이크(스톱 마디를 잘게 채우고 밴드가 돌아오는 1박에 코드톤으로 착지) · 장면이 바뀌는 1박에 말을 시작 · 장면 기울기로 리듬 칸이 기운다', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const chords = 'Dm7 G7 Cmaj7 A7'.split(' ').map(TH.parseChord);
  const chartOf = (flags) => (b) => { const bar = Math.floor(b / 4); const c = chords[bar % 4]; return Object.assign({ chord: c, key, start: b % 4 === 0, beatInBar: b % 4 }, flags(bar, b)); };
  // 스톱: 6 · 7마디 (밴드가 8마디 1박에 돌아온다)
  let broke = 0; let landed = 0; let dense = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const ses = JAM.create({ at: chartOf((bar) => ({ stop: bar === 6 || bar === 7 })), from: 0, bpm: () => 140, rng: rngOf(seed * 13), cycle: 1000, dials: () => ({ levels: { pos: 2 }, targets: ['3', '7'] }) });
    for (let b = 0; b < 48; b++) ses.notesAt(b, {});
    const inStop = ses.log.flatMap((p) => p.notes).filter((x) => x.tick >= 6 * BAR + 6 && x.tick < 8 * BAR);
    if (inStop.length >= 8) broke++;
    const ph = ses.log.find((p) => p.notes.some((x) => x.tick >= 6 * BAR && x.tick < 8 * BAR));
    if (ph && ph.level >= 3) dense++;
    if (ses.log.some((p) => p.notes.some((x) => x.tick === 8 * BAR && x.strong && ['chord', 'tension'].includes(x.kind)))) landed++;
  }
  ok(broke >= 9, `브레이크로 스톱 마디를 채운다 ${broke}/12`);
  ok(dense >= 9, `브레이크는 잘게 (셋잇단 · 16분) ${dense}/12`);
  ok(landed >= 9, `밴드가 돌아오는 1박에 착지 ${landed}/12`);
  // 장면이 바뀌는 1박 (8 · 16 · 24마디): 그 자리에서 시작하는 말이 없을 때보다 많다
  const starts = (withLand) => { let n = 0; for (let seed = 1; seed <= 16; seed++) { const ses = JAM.create({ at: chartOf((bar, b) => ({ land: withLand && bar % 8 === 0 && bar > 0 && b % 4 === 0 })), from: 0, bpm: () => 140, rng: rngOf(seed * 31), cycle: 1000, dials: () => ({ levels: { pos: 1.5 }, targets: ['3', '7'] }) }); for (let b = 0; b < 112; b++) ses.notesAt(b, {}); n += ses.log.filter((p) => p.notes[0].tick % (8 * BAR) === 0 && p.notes[0].tick > 0).length; } return n; };
  const a = starts(false); const b2 = starts(true);
  ok(b2 > a + 5, `장면이 바뀌는 1박에서 시작하는 말 ${a} → ${b2}`);
  // 기울기
  const avgL = (shift) => { let s2 = 0; let n = 0; for (let seed = 1; seed <= 10; seed++) { const ses = JAM.create({ at: chartOf(() => ({ shift })), from: 0, bpm: () => 140, rng: rngOf(seed * 7), cycle: 1000, dials: () => ({ levels: { pos: 2 }, targets: ['3', '7'] }) }); for (let b = 0; b < 64; b++) ses.notesAt(b, {}); ses.log.forEach((p) => { if (p.level != null) { s2 += p.level; n++; } }); } return s2 / n; };
  ok(avgL(1.5) > avgL(-1.5) + 0.8, `기울기 +1.5 → ${avgL(1.5).toFixed(2)} · −1.5 → ${avgL(-1.5).toFixed(2)}`);
});

test('미리 짓기 · 되감기 (12-15, 연주자 모드): prepare가 정한 박까지 지어 두고 notesAt은 꺼내기만 · rewind는 그 뒤 말을 버리고 그 자리부터 이어 짓는다 · 음역 올림(lift)이면 높게', () => {
  const TH = globalThis.TT.theory;
  const key = { pc: 0, mode: 'major' };
  const chords = 'Dm7 G7 Cmaj7 A7'.split(' ').map(TH.parseChord);
  const chartOf = (extra = () => ({})) => (b) => { const bar = Math.floor(b / 4); return Object.assign({ chord: chords[bar % 4], key, start: b % 4 === 0, beatInBar: b % 4 }, extra(bar, b)); };
  const dials = () => ({ levels: { pos: 2 }, targets: ['3', '7'] });
  for (let seed = 1; seed <= 6; seed++) {
    const ses = JAM.create({ at: chartOf(), from: 0, bpm: () => 140, rng: rngOf(seed * 101), cycle: 1000, dials });
    const until = ses.prepare(64, 1e9);
    ok(until >= 64 && ses.until === until, `64박까지 지어 둬야: ${until}`);
    const made = ses.log.length;
    ok(made >= 3, '말이 여럿');
    const out = [];
    for (let b = 0; b < 40; b++) out.push(...ses.notesAt(b, {}).map((q) => ({ tick: q.tick, midi: q.midi })));
    ok(ses.log.length === made, `notesAt이 새로 짓지 않는다 (${made} → ${ses.log.length})`);
    const pre = ses.log.flatMap((p) => p.notes).filter((x) => x.tick < 40 * 12).map((x) => ({ tick: x.tick, midi: x.midi }));
    ok(JSON.stringify(out) === JSON.stringify(pre), '꺼낸 음이 지어 둔 음과 같다');
    // 되감기: 44박 뒤에 시작하는 말을 버리고 다시 짓는다
    const keep = ses.log.filter((p) => p.notes[0].tick < 44 * 12).map((p) => p.id);
    const gone = ses.log.filter((p) => p.notes[0].tick >= 44 * 12).map((p) => p.id);
    const n = ses.rewind(44 * 12);
    ok(n === gone.length && n > 0, `버린 말 ${n} (${gone.length})`);
    ok(ses.log.map((p) => p.id).join() === keep.join(), '앞 말은 그대로');
    const lastKept = ses.log[ses.log.length - 1];
    const endKept = Math.max(...lastKept.notes.map((x) => x.tick + x.len));
    ses.prepare(80, 1e9);
    const after = ses.log.filter((p) => !keep.includes(p.id));
    ok(after.length > 0 && after.every((p) => !gone.includes(p.id)), '새로 지은 말');
    ok(after[0].notes[0].tick >= endKept, '새 말은 남긴 말 뒤에서 시작');
    const q2 = [];
    for (let b = 40; b < 80; b++) q2.push(...ses.notesAt(b, {}));
    ok(q2.length > 0 && q2.every((q, i) => i === 0 || q.tick >= q2[i - 1].tick), '되감은 뒤에도 차례대로 나온다');
  }
  // 음역 올림: lift +4면 평균이 lift −3보다 높다
  const avgMidi = (lift) => { let s2 = 0; let n2 = 0; for (let seed = 1; seed <= 8; seed++) { const ses = JAM.create({ at: chartOf(() => ({ lift })), from: 0, bpm: () => 140, rng: rngOf(seed * 17), cycle: 1000, dials }); ses.prepare(96, 1e9); ses.log.forEach((p) => p.notes.forEach((x) => { s2 += x.midi; n2++; })); } return s2 / n2; };
  const hi = avgMidi(4); const lo = avgMidi(-3);
  ok(hi > lo + 2, `음역 올림 +4 → ${hi.toFixed(1)} · −3 → ${lo.toFixed(1)}`);
});

test('리듬 줄거리를 따르기 (12-15 저녁, 연주자): 판을 통째로 지어도 잔잔에 셋잇단·16분 없음 · 16분은 꼭대기만 · 쌓다가 안 내려감 · 폭에서 한 칸 넘게 안 벗어남 · 16분 칸은 정말 16분으로', () => {
  ['scene', 'arrange'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
  const ARR = globalThis.TT.arrange;
  const TH = globalThis.TT.theory;
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const c = { phr: 0, calmFast: 0, non16: 0, far: 0, up: 0, sag: 0, l4: 0, ran: 0, l3: 0, trip: 0 };
  [['Dm7 G7 Cmaj7 Cmaj7', 140], ['F7 Bb7 F7 F7 Bb7 Bb7 F7 D7 Gm7 C7 F7 C7', 120]].forEach(([text, bpm], si) => {
    const chords = text.split(' ').map(TH.parseChord);
    const C = chords.length;
    const key = { pc: si ? 5 : 0, mode: 'major' };
    for (let seed = 1; seed <= 10; seed++) {
      const rng = rngOf(seed * 19 + si);
      const p1 = ARR.planStory({ start: 0, C, bpm, family: 'jazz', soloOn: true, first: true }, rng);
      const p2 = ARR.planStory({ start: p1.end, C, bpm, family: 'jazz', soloOn: true, prev: p1 }, rng);
      const pbOf = (bar) => { const p = [p1, p2].find((q) => bar >= q.start && bar < q.end); return p ? ARR.barAt(p, bar) : null; };
      const at = (b) => { const bar = Math.floor(b / 4); const pb = pbOf(bar); return { chord: chords[mod(bar, C)], key, start: mod(b, 4) === 0, beatInBar: mod(b, 4), stop: !!(pb && pb.stop), land: mod(b, 4) === 0 && !!(pb && pb.land), lift: pb ? pb.lift : 0, rhythm: pb ? pb.rhythm : null }; };
      const ses = JAM.create({ at, from: 0, bpm: () => bpm, styles: true, cycle: C * 4, rng: rngOf(seed * 7 + si), dials: () => ({ noTech: true, habits, levels: { pos: 2, auto: true }, targets: ['3', '7'] }) });
      ses.prepare(p2.end * 4, 1e9); // 판 둘을 통째로
      const L = ses.log.filter((p) => p.notes.length && p.level != null && p.notes[0].tick < p1.end * BAR);
      L.forEach((p, i) => {
        const pb = pbOf(Math.floor(p.notes[0].tick / BAR));
        if (pb.stop) return;
        const r = pb.rhythm;
        const q = L[i - 1];
        c.phr++;
        if (['calm', 'breath'].includes(pb.role) && p.level >= 3) c.calmFast++;
        if (pb.role !== 'peak' && p.level === 4) c.non16++;
        if (p.level < r.lo - 1 || p.level > r.hi + 1) c.far++;
        if (r.dir === 'up' && q && pbOf(Math.floor(q.notes[0].tick / BAR)).part === pb.part) { c.up++; if (p.level < q.level) c.sag++; }
        if (p.level === 4) { c.l4++; if (p.div === 2) c.ran++; }
        if (p.level === 3) { c.l3++; if (p.notes.some((x) => [4, 8].includes(mod(x.tick, TPB)))) c.trip++; }
      });
    }
  });
  ok(c.phr > 300, `말 ${c.phr}`);
  ok(c.calmFast === 0, `잔잔에 셋잇단·16분 ${c.calmFast}`);
  ok(c.non16 === 0, `꼭대기 밖 16분 ${c.non16}`);
  ok(c.far === 0, `폭에서 한 칸 넘게 벗어난 말 ${c.far}`);
  ok(c.sag <= Math.max(2, c.up * 0.04), `쌓다가 내려간 말 ${c.sag}/${c.up}`);
  ok(c.ran >= c.l4 * 0.8, `16분 칸의 말이 정말 16분으로 달린다 ${c.ran}/${c.l4}`);
  ok(c.trip >= c.l3 * 0.45, `셋잇단 칸의 말에 셋잇단이 든다 ${c.trip}/${c.l3}`);
  // 따르는 법: 판이 정한 칸 · 폭 · 앞 말과 한 칸 · 쌓기는 안 내려감 · 곧 내려가면 위로 안 바꿈
  const r = { R: 2, lo: 1, hi: 3, dir: null, jump: false };
  const seen = new Set();
  for (let s = 1; s <= 200; s++) seen.add(JAM.plannedLevel(r, 2, rngOf(s)));
  ok(seen.has(2) && [...seen].every((x) => x >= 1 && x <= 3), `폭 안에서 ${[...seen]}`);
  ok([...Array(200)].every((_, s) => JAM.plannedLevel(r, 2, rngOf(s + 1), true) <= 2), '곧 내려가면 위로 안 바꿈');
  ok(JAM.plannedLevel({ R: 3, lo: 3, hi: 3, dir: 'up', jump: false }, 1, rngOf(3)) === 2, '앞 말에서 한 칸까지 (판이 앞서 있으면 따라간다)');
  ok(JAM.plannedLevel({ R: 1, lo: 0, hi: 1, dir: null, jump: true }, 3, rngOf(3)) === 1, '정한 경계는 두 칸');
});

console.log(`${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
