// Weimar Jazz Database의 베이스(박마다 적힌 베이스 음) → 워킹 베이스(js/band.js walkPlan)를 맞출 때 견준 숫자를 찍는다
//  박 자리마다의 도수 · 새 근음으로 들어가는 걸음 · 이웃한 두 박의 걸음 · 방향 · 음역 · 한 마디 모양. 파일은 만들지 않는다 (docs/band.md '워킹 다시 쓰기')
// 사용: node tools/wjazzd-bass.js <wjazzd.db> [결과.json]   (node 22.5 이상. 데이터베이스는 저장소에 없다: docs/jazz-stats.md)
//  - 베이스 음은 자동 채보라 거칠다 (근음 둘레 반음 오류 · 같은 음 되풀이가 많다). 큰 경향만 믿는다
'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const mod = (n, m) => ((n % m) + m) % m;
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function parseChord(s) {
  if (!s || s === 'NC') return null;
  const m = /^([A-G])([b#]?)([^/]*)(?:\/([A-G])([b#]?))?/.exec(s);
  if (!m) return null;
  const root = mod(PC[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0), 12);
  const q = m[3];
  let fam = null;
  if (/^m7b5/.test(q)) fam = 'hdim'; else if (/^o/.test(q)) fam = 'dim'; else if (/^sus/.test(q)) fam = 'sus'; else if (/^\+/.test(q) && !/7/.test(q)) fam = 'aug';
  else if (/^-/.test(q)) fam = 'min'; else if (/^j/.test(q) || /^6/.test(q) || q === '' || /^69/.test(q)) fam = 'maj'; else if (/^\+?7|^9|^13|^alt/.test(q)) fam = 'dom';
  const bass = m[4] ? mod(PC[m[4]] + (m[5] === 'b' ? -1 : m[5] === '#' ? 1 : 0), 12) : null;
  return fam ? { root, fam, bass, sym: s } : null;
}
const DEG = ['R', 'b9', '9', 'b3/#9', '3', '11', 'b5/#11', '5', 'b13', '6/13', 'b7', '7'];
const CT = { maj: [0, 4, 7], min: [0, 3, 7], dom: [0, 4, 7, 10], hdim: [0, 3, 6, 10], dim: [0, 3, 6, 9], sus: [0, 5, 7, 10], aug: [0, 4, 8] };
const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 9, 10], dom: [0, 2, 4, 5, 7, 9, 10], hdim: [0, 1, 3, 5, 6, 8, 10], dim: [0, 2, 3, 5, 6, 8, 9, 11], sus: [0, 2, 5, 7, 9, 10], aug: [0, 2, 4, 6, 8, 10] };
const cnt = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const solos = db.prepare("select melid, avgtempo from solo_info where signature = '4/4' and rhythmfeel = 'SWING'").all();
const beatsQ = db.prepare('select bar, beat, chord, bass_pitch, onset from beats where melid = ? order by onset');
const S = { solos: 0, beats: 0, withBass: 0, change: {}, cont1: {}, beat3: {}, weak: {}, weakKind: { ct: 0, scale: 0, chrom: 0 }, into: {}, intoN: 0, iv: {}, ivN: 0, up: 0, down: 0, rep: 0, turn: 0, stepPairs: 0, pitch: [], bar4: {}, bar4N: 0, two: {}, twoN: 0, run: {}, changeFam: {}, leapAfter: {}, pos3Kind: { ct: 0, scale: 0, chrom: 0 }, intoByFrom: {}, bar4dir: {}, sameChordBar1: {} };
solos.forEach((s) => {
  const B = beatsQ.all(s.melid);
  if (!B.length) return;
  let cur = null;
  B.forEach((b) => { if (b.chord) cur = parseChord(b.chord); b.ch = cur; b.start = !!b.chord; b.p = b.bass_pitch && b.bass_pitch > 0 ? b.bass_pitch : null; });
  const has = B.filter((b) => b.p != null).length;
  S.beats += B.length; S.withBass += has;
  if (has < B.length * 0.5) return;
  S.solos++;
  let runDir = 0; let runLen = 0;
  for (let i = 0; i < B.length; i++) {
    const b = B[i];
    if (b.p == null || !b.ch) continue;
    const deg = mod(b.p - b.ch.root, 12);
    S.pitch.push(b.p);
    const whole = (() => { // 이 코드가 이 마디를 통째로 차지하나 (1박에서 시작했거나 이어지고, 마디 안에서 안 바뀐다)
      const bar = B.filter((x) => x.bar === b.bar);
      return bar.length === 4 && bar.every((x, j) => x.beat === j + 1 && x.ch && x.ch.sym === b.ch.sym && (j === 0 || !x.start));
    })();
    if (b.start) { cnt(S.change, DEG[deg]); S.changeFam[b.ch.fam] = S.changeFam[b.ch.fam] || {}; cnt(S.changeFam[b.ch.fam], DEG[deg]); }
    else if (b.beat === 1) cnt(S.cont1, DEG[deg]);
    else if (b.beat === 3 && whole) { cnt(S.beat3, DEG[deg]); S.pos3Kind[CT[b.ch.fam].includes(deg) ? 'ct' : SCALE[b.ch.fam].includes(deg) ? 'scale' : 'chrom']++; }
    else if ((b.beat === 2 || b.beat === 4) && whole) { cnt(S.weak, DEG[deg]); S.weakKind[CT[b.ch.fam].includes(deg) ? 'ct' : SCALE[b.ch.fam].includes(deg) ? 'scale' : 'chrom']++; }
    const pv = B[i - 1];
    if (pv && pv.p != null) {
      const d = b.p - pv.p;
      cnt(S.iv, Math.min(13, Math.abs(d))); S.ivN++;
      if (d > 0) S.up++; else if (d < 0) S.down++; else S.rep++;
      if (b.start && pv.ch && pv.ch.sym !== b.ch.sym && deg === 0) { // 새 코드의 근음으로 들어가는 걸음
        cnt(S.into, d === 0 ? '같은 음' : d === 1 ? '반음 아래에서' : d === -1 ? '반음 위에서' : d === 2 ? '온음 아래에서' : d === -2 ? '온음 위에서' : d === 5 || d === -7 ? '5도에서(4도 위 · 5도 아래로)' : d === 7 || d === -5 ? '4도에서(5도 위 · 4도 아래로)' : Math.abs(d) <= 4 ? '3도' : '그 밖');
        S.intoN++;
      }
      const dir = Math.sign(d);
      if (dir) { if (dir === runDir) runLen++; else { if (runLen) cnt(S.run, Math.min(runLen, 8)); runDir = dir; runLen = 1; } }
      const pp = B[i - 2];
      if (pp && pp.p != null && d && pv.p - pp.p) { S.stepPairs++; if (Math.sign(d) !== Math.sign(pv.p - pp.p)) S.turn++; }
    }
    // 한 마디 모양: 코드가 한 마디를 통째로, 다음 마디에서 코드가 바뀜 → 네 박의 도수 + 다음 근음까지의 걸음
    if (b.beat === 1 && whole) {
      const bar = [B[i], B[i + 1], B[i + 2], B[i + 3]]; const nx = B[i + 4];
      if (bar.every((x) => x && x.p != null) && nx && nx.p != null && nx.ch) {
        const degs = bar.map((x) => DEG[mod(x.p - b.ch.root, 12)]);
        if (nx.ch.sym !== b.ch.sym && nx.start) {
          cnt(S.bar4, degs.join(' ')); S.bar4N++;
          const ds = [bar[1].p - bar[0].p, bar[2].p - bar[1].p, bar[3].p - bar[2].p, nx.p - bar[3].p].map(Math.sign);
          cnt(S.bar4dir, ds.map((x) => (x > 0 ? '↑' : x < 0 ? '↓' : '=')).join(''));
        } else if (nx.ch.sym === b.ch.sym) cnt(S.sameChordBar1, DEG[mod(nx.p - b.ch.root, 12)]);
      }
    }
    // 두 박 코드: 두 박의 도수
    if (b.start && B[i + 1] && !B[i + 1].start && B[i + 1].p != null && B[i + 2] && B[i + 2].start && B[i + 2].ch && B[i + 2].ch.sym !== b.ch.sym) { cnt(S.two, `${DEG[deg]} ${DEG[mod(B[i + 1].p - b.ch.root, 12)]}`); S.twoN++; }
  }
});
const pc = (o, n = 12) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${(100 * v / t).toFixed(1)}%`).join(' · '); };
const sorted = S.pitch.sort((a, b) => a - b); const q = (p) => sorted[Math.floor(sorted.length * p)];
console.log(`스윙 4/4 솔로 ${solos.length} 가운데 베이스가 절반 넘게 적힌 것 ${S.solos} · 박 ${S.beats} 가운데 베이스 음 ${S.withBass} (${(100 * S.withBass / S.beats).toFixed(0)}%)`);
console.log('코드가 바뀌는 박의 음:', pc(S.change, 8));
Object.entries(S.changeFam).forEach(([f, o]) => console.log(`   ${f}:`, pc(o, 6)));
console.log('같은 코드가 이어지는 마디의 1박:', pc(S.cont1, 8));
console.log('   (코드가 한 마디를 채운 다음, 같은 코드가 이어질 때 다음 마디 1박):', pc(S.sameChordBar1, 6));
console.log('한 마디 코드의 3박:', pc(S.beat3, 8), `| 코드톤 ${(100 * S.pos3Kind.ct / (S.pos3Kind.ct + S.pos3Kind.scale + S.pos3Kind.chrom)).toFixed(0)}% · 스케일 ${(100 * S.pos3Kind.scale / (S.pos3Kind.ct + S.pos3Kind.scale + S.pos3Kind.chrom)).toFixed(0)}% · 반음 ${(100 * S.pos3Kind.chrom / (S.pos3Kind.ct + S.pos3Kind.scale + S.pos3Kind.chrom)).toFixed(0)}%`);
const wk = S.weakKind.ct + S.weakKind.scale + S.weakKind.chrom;
console.log('한 마디 코드의 2 · 4박:', pc(S.weak, 10), `| 코드톤 ${(100 * S.weakKind.ct / wk).toFixed(0)}% · 스케일 ${(100 * S.weakKind.scale / wk).toFixed(0)}% · 반음 ${(100 * S.weakKind.chrom / wk).toFixed(0)}%`);
console.log('새 코드의 근음으로 들어가는 걸음:', pc(S.into, 10), `(${S.intoN}번)`);
console.log('이웃한 두 박의 걸음(반음 0~12,13+):', Array.from({ length: 14 }, (_, i) => (100 * (S.iv[i] || 0) / S.ivN).toFixed(1)).join(' '));
console.log(`올라감 ${(100 * S.up / S.ivN).toFixed(1)}% · 내려감 ${(100 * S.down / S.ivN).toFixed(1)}% · 같은 음 ${(100 * S.rep / S.ivN).toFixed(1)}% · 방향을 바꾸는 걸음 ${(100 * S.turn / S.stepPairs).toFixed(1)}%`);
console.log('한 방향으로 이어지는 걸음 수:', pc(S.run, 8));
console.log(`음역: 5% ${q(0.05)} · 25% ${q(0.25)} · 가운데 ${q(0.5)} · 75% ${q(0.75)} · 95% ${q(0.95)}`);
console.log(`한 마디 모양 (${S.bar4N}마디) 위 24:`, pc(S.bar4, 24));
console.log('한 마디 방향 (2박 · 3박 · 4박 · 다음 1박으로의 걸음):', pc(S.bar4dir, 12));
console.log(`두 박 코드 (${S.twoN}번):`, pc(S.two, 12));
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify({ change: S.change, into: S.into, iv: S.iv, ivN: S.ivN, weakKind: S.weakKind, beat3: S.beat3, bar4dir: S.bar4dir, two: S.two }));
