// 새 잼 파트너 1판 '코드톤 친구' (js/friend.js, 12-17, docs/lines.md · 레시피 책 5장 1 ~ 3단계)
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'licks', 'jamdata', 'jam', 'frienddata', 'flowdata', 'friend'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { Song, friend: F, presets: PR } = globalThis.TT;
let pass = 0;
let fail = 0;
const test = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'fail'); };
const mod = (a, n) => ((a % n) + n) % n;
function chartOf(text, key) {
  const song = Song.fromProgression({ text, key: key || { pc: 0, mode: 'major' } });
  const n = song.barSlots(song.barsTotal - 1)[1] + 1;
  const chart = [];
  for (let i = 0; i < n; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: v.chord, key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
  return chart;
}
function play(bpm, seed, beats = 256, text = '| Dm7 | G7 | Cmaj7 | Cmaj7 |') {
  const chart = chartOf(text);
  const W = chart.length;
  const ses = F.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => bpm, cycle: W, seed });
  const out = [];
  for (let b = 0; b < beats; b++) ses.notesAt(b, { swing: 0.64 }).forEach((o) => out.push(o));
  return { ses, out, chart };
}
test('앱이 부르는 꼴 (notesAt · ahead · prepare · rewind · replace · log · phrase)', () => {
  const { ses, out } = play(140, 3);
  ok(out.length > 100, `음 ${out.length}`);
  ['notesAt', 'ahead', 'prepare', 'rewind', 'replace'].forEach((k) => ok(typeof ses[k] === 'function', k));
  ok(ses.log.length > 10 && ses.phrase(ses.log[0].id) === ses.log[0], '로그 · phrase(id)');
  ok(out.every((o) => o.midi >= 50 && o.midi <= 79 && o.vel > 0 && o.dur > 0), '음역 50 ~ 79 · 세기 · 길이');
});
test('말 길이 · 쉼은 초로 실제 범위 안 (빠르기 띠마다 실제 연주자 가운데값 ±40%)', () => {
  const D = globalThis.TT.friendData;
  [[100, 'medium'], [140, 'medium-up'], [200, 'fast'], [260, 'up']].forEach(([bpm, band]) => {
    const lens = [];
    const gaps = [];
    for (let seed = 1; seed <= 6; seed++) {
      const { ses } = play(bpm, seed, 400);
      const L = ses.log;
      L.forEach((p, i) => {
        const a = p.notes[0];
        const z = p.notes[p.notes.length - 1];
        lens.push(((z.tick + Math.min(z.len, 6) - a.tick) / 12) * (60 / bpm));
        if (i) { const q = L[i - 1].notes[L[i - 1].notes.length - 1]; gaps.push(((a.tick - q.tick - Math.min(q.len, 10)) / 12) * (60 / bpm)); }
      });
    }
    const med = (xs) => xs.slice().sort((x, y) => x - y)[xs.length >> 1];
    const lm = med(lens);
    const gm = med(gaps);
    ok(lm > D.breath[band].len_med * 0.6 && lm < D.breath[band].len_med * 1.4, `${bpm}: 말 ${lm.toFixed(2)}초 (실제 ${D.breath[band].len_med})`);
    ok(gm > D.breath[band].gap_med * 0.6 && gm < D.breath[band].gap_med * 1.6, `${bpm}: 쉼 ${gm.toFixed(2)}초 (실제 ${D.breath[band].gap_med})`);
  });
});
test('되감기: 다시 지으면 같은 줄 (씨앗 상태를 같이 되돌린다)', () => {
  const { ses } = play(140, 11, 64);
  ses.prepare(160, 100);
  const k = Math.floor(ses.log.length / 2);
  const t = ses.log[k].notes[0].tick;
  const before = ses.log.slice(k).map((p) => p.notes.map((x) => x.midi + '@' + x.tick).join(' ')).join('|');
  ses.rewind(t);
  ses.prepare(160, 100);
  const after = ses.log.slice(k).map((p) => p.notes.map((x) => x.midi + '@' + x.tick).join(' ')).join('|');
  ok(before === after, '같은 줄');
});
test('박 머리 착지는 그 코드의 코드톤 · 말의 끝 음은 코드톤이거나 다음 박으로 당겨 앉음', () => {
  let n = 0;
  let bad = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const { ses, chart } = play(160, seed, 256, PR.byId('aaba-standard').text);
    ses.log.forEach((p) => p.notes.forEach((x) => {
      if (x.w !== 'L' || x.tick % 12) return;
      n++;
      const c = chart[mod(Math.floor(x.tick / 12), chart.length)].chord;
      const s = mod(x.midi - c.rootPc, 12);
      const maj = ['maj7', '6', 'maj', 'maj9', '69', 'maj7#5'].includes(c.quality) || c.quality === '';
      if (!c.tones.some((t) => t.pc === mod(x.midi, 12)) && !(maj && (s === 9 || s === 11)) && !(c.quality === 'm' && s === 10)) bad++; // 재는 자와 같은 코드톤 (장 계열 6 · 7도, 단3화음 b7)
    }));
  }
  ok(n > 200 && bad / n < 0.02, `박 머리 착지 ${n} · 코드톤 아님 ${bad}`);
});
test('첫 바퀴 테마: 머리 마지막 마디 전까지는 테마 그대로 (jam.js), 그 뒤는 친구 · 말 번호 안 겹침 · 되감기', () => {
  const chart = chartOf('| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  const W = chart.length;
  const T = [{ tick: 0, len: 12, midi: 64 }, { tick: 12, len: 12, midi: 65 }, { tick: 24, len: 24, midi: 67 }, { tick: 96, len: 24, midi: 72 }, { tick: 144, len: 12, midi: 71 }];
  const theme = (a, b) => { const C = W * 12; const out = []; for (let c = Math.floor(a / C); c <= Math.floor(b / C); c++) T.forEach((x) => { const t = c * C + x.tick; if (t >= a && t < b) out.push({ tick: t, len: x.len, midi: x.midi }); }); return out; };
  const head = 4 * W * 12; // 4바퀴(16마디)가 머리
  const ses = F.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => 140, cycle: W, seed: 5, theme, head });
  const out = [];
  for (let b = 0; b < 128; b++) ses.notesAt(b, { swing: 0.64 }).forEach((o) => out.push(o));
  const HEAD = head - 48;
  const pre = out.filter((o) => o.tick < HEAD);
  const post = out.filter((o) => o.tick >= HEAD);
  const want = theme(0, HEAD - 48).map((x) => x.midi + '@' + x.tick).join(' ');
  const got = pre.filter((o) => o.tick < HEAD - 48).map((o) => o.midi + '@' + o.tick).join(' ');
  ok(pre.length > 10 && got === want, '머리는 테마 그대로');
  ok(post.length > 50, '머리 뒤는 친구 ' + post.length);
  const ids = ses.log.map((p) => p.id);
  ok(new Set(ids).size === ids.length && ses.log.some((p) => p.id > 100000) && ses.phrase(ses.log[ses.log.length - 1].id), '말 번호 · phrase(id)');
  const before = ses.log.filter((p) => p.id > 100000).map((p) => p.notes.map((x) => x.midi + '@' + x.tick).join(' ')).join('|');
  ses.rewind(0);
  ses.prepare(128, 500);
  const after = ses.log.filter((p) => p.id > 100000 && p.notes[0].tick < 128 * 12).map((p) => p.notes.map((x) => x.midi + '@' + x.tick).join(' ')).join('|');
  ok(after.length && before.startsWith(after.slice(0, 200)), '되감고 다시 지어도 같은 친구 줄');
});
test('뼈대만: 반 마디에 음 하나 · 새 말은 실제만큼 자리를 옮겨 연다 · 첫머리는 성기게', () => {
  const chart = chartOf(PR.byId('aaba-standard').text);
  const W = chart.length;
  const mk = (skel, seed) => { const ses = F.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => 160, cycle: W, seed, skel }); for (let b = 0; b < 384; b++) ses.notesAt(b, { swing: 0.64 }); return ses; };
  const sk = mk(true, 9);
  const halves = new Map();
  sk.log.forEach((p) => p.notes.forEach((x) => { const k = p.id + ':' + Math.floor(x.tick / 24); halves.set(k, (halves.get(k) || 0) + 1); }));
  ok([...halves.values()].every((v) => v === 1) && sk.log[0].rhythmName.includes('뼈대만'), '반 마디에 하나');
  let far = 0;
  let n = 0;
  let open = 0;
  let mid = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const L = mk(false, seed).log;
    L.forEach((p, i) => { if (i && p.mode === 'friend') { n++; if (Math.abs(p.notes[0].midi - L[i - 1].notes[L[i - 1].notes.length - 1].midi) >= 8) far++; } });
    L.forEach((p) => p.notes.forEach((x) => { const bar = Math.floor(x.tick / 48); if (bar < 2) open++; else if (bar >= 8 && bar < 72) mid++; }));
  }
  ok(far / n > 0.15 && far / n < 0.4, '8반음 넘게 옮겨 여는 말 ' + (100 * far / n).toFixed(0) + '% (실제 26)');
  ok(open / 12 < mid / 64, '첫 두 마디가 더 성김 ' + (open / 12).toFixed(1) + ' ↔ ' + (mid / 64).toFixed(1));
});
console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
