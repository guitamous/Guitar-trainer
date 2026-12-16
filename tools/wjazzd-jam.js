// Weimar Jazz Database → 잼 파트너(js/jam.js)가 쓰는 리듬 통계 + 견줄 숫자
//  - 프레이즈 안 마디 리듬(8분음표 여덟 칸에서 음이 시작하는 자리)을 자리마다(처음 · 가운데 · 끝 · 한 마디짜리) 센다
//  - 한 마디 리듬 다음에 어떤 마디 리듬이 오는지, 음을 얼마나 끄는지, 끝 음의 길이
//  - 견줄 숫자(ref): 이웃한 두 음의 걸음, 코드톤 비율, 프레이즈의 모양 · 음 수 · 걸친 마디 수 · 음역 폭, 박보다 늦게 치는 정도, 세기. 머신이 지은 줄과 견줘 본다 (docs/jam.md)
//  - 4/4 스윙 솔로만 센다. 라틴 · 펑크 솔로(44개)는 8분 칸에 떨어지는 마디가 적어 표가 너무 얇았다
//  - swingAll (공부 17차, 연주자 모드): 위 표는 음이 다 8분 칸에 있는 마디(58%)만 세서 셋잇단 · 16분이 든 빽빽한 마디가 빠졌다.
//    그 마디도 박마다 8분 칸으로 접어서(음이 둘 넘는 박은 두 칸 다 · 하나면 박의 앞 절반이냐 뒤 절반이냐) 센 표. 잘게 치는 것은 앱의 꾸밈(ornament)이 박마다 다시 낸다
// 사용: node tools/wjazzd-jam.js <wjazzd.db> <out.json> [js/jamdata.js]
//  - wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에는 넣지 않는다)
//  - 셋째 인자를 주면 앱이 읽는 데이터 파일(TT.jamData)도 쓴다. 여러 솔로에서 되풀이해 나온 모양의 횟수만 넣는다 (솔로 하나의 줄을 옮겨 적지 않는다)
//  - node 22.5 이상 (node:sqlite). 방법과 한계는 docs/jazz-stats.md '잼 파트너의 리듬'
'use strict';
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const mod = (n, m) => ((n % m) + m) % m;
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const cnt = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

// 코드 글 → { root, fam } (예전 tools/wjazzd-stats.js와 같은 나누기. 그 도구는 12-11에 학습 모드와 같이 지웠다)
function parseChord(s) {
  if (!s || s === 'NC') return null;
  const m = /^([A-G])([b#]?)([^/]*)/.exec(s);
  if (!m) return null;
  const root = mod(PC[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0), 12);
  const q = m[3];
  let fam = null;
  if (/^m7b5/.test(q)) fam = 'hdim';
  else if (/^o/.test(q)) fam = 'dim';
  else if (/^sus/.test(q)) fam = 'sus';
  else if (/^\+/.test(q) && !/7/.test(q)) fam = 'aug';
  else if (/^-/.test(q)) fam = /^-j/.test(q) ? 'minmaj' : /^-6/.test(q) ? 'min6' : /^-7|^-9|^-11/.test(q) ? 'min7' : 'min';
  else if (/^j/.test(q) || /^6/.test(q) || q === '' || /^69/.test(q)) fam = 'maj';
  else if (/^\+?7|^9|^13|^alt/.test(q)) fam = 'dom';
  return fam ? { root, fam } : null;
}
const CT = { maj: [0, 4, 7, 9, 11], min: [0, 3, 7, 10], min7: [0, 3, 7, 10], min6: [0, 3, 7, 9], minmaj: [0, 3, 7, 11], dom: [0, 4, 7, 10], hdim: [0, 3, 6, 10], dim: [0, 3, 6, 9], sus: [0, 5, 7, 10], aug: [0, 4, 8, 10] };
const FAM3 = (f) => (f === 'maj' ? 'maj' : f === 'dom' ? 'dom' : f === 'min7' || f === 'min' || f === 'min6' || f === 'minmaj' ? 'min' : null);
function degree(semis, fam) {
  switch (semis) {
    case 0: return 'R';
    case 1: return 'b9';
    case 2: return '9';
    case 3: return fam === 'dom' || fam === 'maj' ? '#9' : 'b3';
    case 4: return '3';
    case 5: return '11';
    case 6: return '#11';
    case 7: return '5';
    case 8: return 'b13';
    case 9: return fam === 'maj' ? '6' : '13';
    case 10: return 'b7';
    default: return '7';
  }
}

/* 박 하나의 음들 → 8분 칸: 'on'(박 머리) · 'off'(엇박) · 'both' · null(셋잇단 · 16분처럼 8분 칸이 아닌 것)
 *  채보는 박을 2 · 3 · 4 …로 나눠(division) 몇 번째 조각(tatum)인지 적는다. 스윙 엇박은 2:2 · 3:3 · 4:3 · 4:4로 두루 적혀 있다.
 *  스윙에서는 박보다 늦게 친 두 음(4:{2,4} · 3:{2,3})도 8분 둘로 본다 (laid-back) */
function beatKind(bs, swing) {
  const d = bs[0].division;
  const ts = [...new Set(bs.map((x) => x.tatum))].sort((a, b) => a - b);
  if (ts.length !== bs.length || ts.length > 2) return null;
  const fr = ts.map((t) => (t - 1) / d);
  if (ts.length === 1) return fr[0] === 0 ? 'on' : fr[0] >= 0.45 ? 'off' : null;
  if (fr[0] === 0 && fr[1] >= 0.45) return 'both';
  if (swing && ((d === 4 && ts[0] === 2 && ts[1] === 4) || (d === 3 && ts[0] === 2 && ts[1] === 3))) return 'both';
  return null;
}

const GROUPS = { SWING: 'swing' };
const newGroup = () => ({
  solos: 0, phrases: 0, purePhrases: 0, bars: 0, pureBars: 0,
  uni: { first: {}, mid: {}, last: {}, single: {} }, uniSolos: {}, next: {}, nextSolos: {},
  hold: {}, final: {}, touched: {}, densByTempo: {},
});
const G = { swing: newGroup(), swingAll: newGroup() }; // swingAll: 17차 (모든 마디)
const ref = { // 견줄 숫자 (스윙 솔로의 모든 프레이즈)
  phrases: 0, notes: 0, iv: {}, ivN: 0, up: 0, down: 0, leapRev: 0, leapSame: 0,
  pos: { s: {}, w: {}, o: {} }, firstDeg: {}, finalDeg: {}, finalBeats: {}, contour: { up: 0, down: 0, flat: 0 }, peak: [0, 0, 0], ambitus: {}, count: {}, touched: {}, gapBeats: {}, into: {}, intoN: 0,
  ambBy: {}, timing: {}, loud: { on: [0, 0], off: [0, 0], first: [0, 0], last: [0, 0], top: [0, 0] },
};
const add = (a, v) => { a[0] += v; a[1]++; };
const tempoBin2 = (t) => (t < 120 ? '<120' : t < 160 ? '120-160' : t < 200 ? '160-200' : t < 260 ? '200-260' : '260+');
const countBin = (n) => (n <= 3 ? '2-3' : n <= 5 ? '4-5' : n <= 8 ? '6-8' : n <= 12 ? '9-12' : n <= 20 ? '13-20' : '21+');
const tempoBin = (t) => (t < 100 ? '<100' : t < 140 ? '100-140' : t < 180 ? '140-180' : t < 220 ? '180-220' : '220+');

const solos = db.prepare("select melid, avgtempo, rhythmfeel, signature from solo_info where signature = '4/4'").all();
const notesQ = db.prepare('select onset, pitch, duration, bar, beat, tatum, division, beatdur, loud_med from melody where melid = ? order by eventid');
const beatsQ = db.prepare('select bar, beat, chord, onset from beats where melid = ? order by onset');
const phrQ = db.prepare("select start, end from sections where melid = ? and type = 'PHRASE' order by start");

for (const s of solos) {
  const gname = GROUPS[s.rhythmfeel];
  if (!gname) continue;
  const g = G[gname];
  const swing = gname === 'swing';
  const N = notesQ.all(s.melid);
  const P = phrQ.all(s.melid);
  if (!N.length || !P.length) continue;
  g.solos++;
  // 박마다의 코드 (바뀌는 박에만 적혀 있다: 이어서 채운다)
  const chordAt = new Map();
  let cur = null;
  const beatOnset = new Map();
  beatsQ.all(s.melid).forEach((b) => { if (b.chord) cur = parseChord(b.chord); chordAt.set(`${b.bar}:${b.beat}`, cur); beatOnset.set(`${b.bar}:${b.beat}`, b.onset); });
  // 세기는 솔로의 가운데 값에서 몇 dB인지로 (녹음마다 크기가 다르다)
  const lv = N.map((x) => x.loud_med).filter((v) => v != null && Number.isFinite(v)).sort((a, b) => a - b);
  const med = lv.length ? lv[Math.floor(lv.length / 2)] : 0;
  const loudOf = (x) => (x.loud_med != null && Number.isFinite(x.loud_med) ? x.loud_med - med : null);
  // 음마다 8분 칸 (마디 안 0~7, 8분 칸이 아니면 null)
  const byBeat = new Map();
  N.forEach((x, i) => { x.i = i; const k = `${x.bar}:${x.beat}`; if (!byBeat.has(k)) byBeat.set(k, []); byBeat.get(k).push(x); });
  const tb2 = tempoBin2(s.avgtempo);
  ref.timing[tb2] = ref.timing[tb2] || { on: [0, 0], off: [0, 0] };
  byBeat.forEach((bs, key) => {
    const kind = bs[0].beat >= 1 && bs[0].beat <= 4 ? beatKind(bs, swing) : null;
    bs.forEach((x, j) => { x.step = kind == null ? null : (x.beat - 1) * 2 + (kind === 'off' || (kind === 'both' && j === 1) ? 1 : 0); });
    // 타이밍 · 세기: 박을 둘로 나눠 적은 8분(2:{1,2})과 박 머리 음 하나(1:{1})만. 박의 몇 분의 몇에서 시작했나
    const bo = beatOnset.get(key);
    const d = bs[0].division;
    if (bo == null || !((d === 2 && bs.length <= 2) || (d === 1 && bs.length === 1))) return;
    bs.forEach((x) => {
      add(ref.timing[tb2][x.tatum === 1 ? 'on' : 'off'], (x.onset - bo) / x.beatdur);
      const l = loudOf(x);
      if (l != null) add(ref.loud[x.tatum === 1 ? 'on' : 'off'], l);
    });
  });
  const tb = tempoBin(s.avgtempo);
  P.forEach((p, pi) => {
    const ns = N.slice(p.start, p.end + 1);
    if (!ns.length) return;
    g.phrases++;
    const b0 = ns[0].bar;
    const b1 = ns[ns.length - 1].bar;
    const nb = b1 - b0 + 1;
    // 마디마다: 이 프레이즈의 음만으로 가림(x = 음이 시작하는 칸). 8분 칸이 아닌 음이 있으면 그 마디는 뺀다
    const masks = [];
    for (let b = b0; b <= b1; b++) {
      const inBar = ns.filter((x) => x.bar === b);
      g.bars++;
      if (!inBar.every((x) => x.step != null)) { masks.push(null); continue; }
      g.pureBars++;
      const m = Array(8).fill('.');
      inBar.forEach((x) => { m[x.step] = 'x'; });
      masks.push(m.join(''));
    }
    if (masks.every((m) => m != null)) { g.purePhrases++; cnt(g.touched, Math.min(nb, 8)); }
    masks.forEach((m, j) => {
      if (m == null) return;
      const role = nb === 1 ? 'single' : j === 0 ? 'first' : j === nb - 1 ? 'last' : 'mid';
      cnt(g.uni[role], m);
      (g.uniSolos[role + m] = g.uniSolos[role + m] || new Set()).add(s.melid);
      if (role === 'mid') { g.densByTempo[tb] = g.densByTempo[tb] || [0, 0]; g.densByTempo[tb][0] += m.split('x').length - 1; g.densByTempo[tb][1]++; }
      if (j > 0 && masks[j - 1] != null) {
        const key = `${masks[j - 1]}>${role}>${m}`;
        cnt(g.next, key);
        (g.nextSolos[key] = g.nextSolos[key] || new Set()).add(s.melid);
      }
    });
    if (swing) { // 17차: 모든 마디 (8분 칸이 아닌 음이 든 박은 접는다: 음이 둘 넘으면 두 칸 다, 하나면 박의 앞 절반 · 뒤 절반)
      const A = G.swingAll;
      if (pi === 0) A.solos++;
      A.phrases++;
      const mAll = [];
      for (let b = b0; b <= b1; b++) {
        const inBar = ns.filter((x) => x.bar === b && x.beat >= 1 && x.beat <= 4);
        A.bars++;
        const m = Array(8).fill('.');
        const byB = new Map();
        inBar.forEach((x) => { if (!byB.has(x.beat)) byB.set(x.beat, []); byB.get(x.beat).push(x); });
        byB.forEach((bs, beat) => {
          if (bs.every((x) => x.step != null)) { bs.forEach((x) => { m[x.step] = 'x'; }); return; }
          if (bs.length >= 2) { m[(beat - 1) * 2] = 'x'; m[(beat - 1) * 2 + 1] = 'x'; return; }
          m[(beat - 1) * 2 + ((bs[0].tatum - 1) / bs[0].division >= 0.45 ? 1 : 0)] = 'x';
        });
        if (inBar.every((x) => x.step != null)) A.pureBars++;
        mAll.push(m.join(''));
      }
      cnt(A.touched, Math.min(nb, 8));
      mAll.forEach((m, j) => {
        if (!m.includes('x')) return; // 음이 없는 마디 (프레이즈 안에서 한 마디 넘게 쉼)
        const role = nb === 1 ? 'single' : j === 0 ? 'first' : j === nb - 1 ? 'last' : 'mid';
        cnt(A.uni[role], m);
        (A.uniSolos[role + m] = A.uniSolos[role + m] || new Set()).add(s.melid);
        if (role === 'mid') { A.densByTempo[tb] = A.densByTempo[tb] || [0, 0]; A.densByTempo[tb][0] += m.split('x').length - 1; A.densByTempo[tb][1]++; }
        if (j > 0 && mAll[j - 1].includes('x')) {
          const key = `${mAll[j - 1]}>${role}>${m}`;
          cnt(A.next, key);
          (A.nextSolos[key] = A.nextSolos[key] || new Set()).add(s.melid);
        }
      });
    }
    // 음 길이: 다음 음까지 g칸 남았을 때 몇 칸을 끄나 (둘 다 8분 칸에 있는 음일 때). 끝 음은 따로
    ns.forEach((x, j) => {
      if (x.step == null) return;
      const steps = Math.max(1, Math.round((x.duration / x.beatdur) * 2));
      const y = ns[j + 1];
      if (!y) { cnt(g.final, Math.min(16, steps)); return; }
      if (y.step == null) return;
      const gap = (y.bar - x.bar) * 8 + y.step - x.step;
      if (gap < 2) return;
      const k = Math.min(gap, 8);
      g.hold[k] = g.hold[k] || {};
      cnt(g.hold[k], Math.min(k, steps));
    });
    if (!swing) return;
    // ---- 견줄 숫자 ----
    ref.phrases++; ref.notes += ns.length;
    cnt(ref.count, ns.length <= 4 ? '1-4' : ns.length <= 8 ? '5-8' : ns.length <= 16 ? '9-16' : ns.length <= 32 ? '17-32' : '33+');
    cnt(ref.touched, Math.min(nb, 8));
    const pit = ns.map((x) => Math.round(x.pitch));
    const d0 = pit[pit.length - 1] - pit[0];
    ref.contour[d0 > 0 ? 'up' : d0 < 0 ? 'down' : 'flat']++;
    if (ns.length >= 3) ref.peak[Math.min(2, Math.floor((pit.indexOf(Math.max(...pit)) / ns.length) * 3))]++;
    const amb = Math.max(...pit) - Math.min(...pit);
    if (ns.length >= 2) (ref.ambBy[countBin(ns.length)] = ref.ambBy[countBin(ns.length)] || []).push(amb);
    { const f = loudOf(ns[0]); const z = loudOf(ns[ns.length - 1]); const t = loudOf(ns[pit.indexOf(Math.max(...pit))]);
      if (f != null) add(ref.loud.first, f); if (z != null && ns.length >= 2) add(ref.loud.last, z); if (t != null && ns.length >= 4) add(ref.loud.top, t); }
    cnt(ref.ambitus, amb <= 4 ? '0-4' : amb <= 7 ? '5-7' : amb <= 12 ? '8-12' : amb <= 17 ? '13-17' : '18+');
    for (let j = 1; j < pit.length; j++) {
      const d = pit[j] - pit[j - 1];
      cnt(ref.iv, Math.min(13, Math.abs(d))); ref.ivN++;
      if (d > 0) ref.up++; else if (d < 0) ref.down++;
      if (j >= 2) { const e = pit[j - 1] - pit[j - 2]; if (Math.abs(e) >= 5 && d !== 0) { if (Math.sign(d) !== Math.sign(e)) ref.leapRev++; else ref.leapSame++; } }
    }
    ns.forEach((x, j) => {
      const ch = chordAt.get(`${x.bar}:${x.beat}`);
      const fam = ch && FAM3(ch.fam);
      if (!fam) return;
      const semis = mod(Math.round(x.pitch) - ch.root, 12);
      const ct = CT[ch.fam].includes(semis);
      const onBeat = x.tatum === 1;
      const pos = onBeat && (x.beat === 1 || x.beat === 3) ? 's' : onBeat ? 'w' : 'o';
      const o = (ref.pos[pos][fam] = ref.pos[pos][fam] || { ct: 0, all: 0 });
      o.all++; if (ct) o.ct++;
      if (j === 0) { ref.firstDeg[fam] = ref.firstDeg[fam] || {}; cnt(ref.firstDeg[fam], degree(semis, fam)); }
      if (j === ns.length - 1) {
        ref.finalDeg[fam] = ref.finalDeg[fam] || {}; cnt(ref.finalDeg[fam], degree(semis, fam));
        const bt = x.duration / x.beatdur;
        cnt(ref.finalBeats, bt < 0.75 ? '<0.75' : bt < 1.5 ? '0.75-1.5' : bt < 3 ? '1.5-3' : '3+');
      }
      if (pos === 's' && j > 0 && x.onset - ns[j - 1].onset < x.beatdur * 1.1) { // 1 · 3박 음으로 들어가는 걸음
        const d = Math.abs(pit[j] - pit[j - 1]);
        cnt(ref.into, d === 0 ? '0' : d === 1 ? '1' : d === 2 ? '2' : d <= 4 ? '3-4' : '5+'); ref.intoN++;
      }
    });
    const nx = P[pi + 1] && N[P[pi + 1].start];
    const z = ns[ns.length - 1];
    if (nx) { const gap = (nx.onset - (z.onset + z.duration)) / z.beatdur; cnt(ref.gapBeats, gap < 1 ? '<1' : gap < 2 ? '1-2' : gap < 4 ? '2-4' : gap < 8 ? '4-8' : '8+'); }
  });
}

// ---- 빠르기마다 박을 어떻게 쪼개 쓰나 (subdiv) · 생각 단위 (ideas): 스윙 솔로를 한 번 더 돈다 ----
/* 박 하나의 갈래: E 8분 칸 · T 셋잇단(한 박에 셋) · t 셋잇단 조각 · S 16분 · F 더 잘게 (꾸밈음 · 빠른 줄) */
function beatClass(bs) {
  const d = bs[0].division;
  const ts = [...new Set(bs.map((x) => x.tatum))].sort((a, b) => a - b);
  if (ts.length !== bs.length) return 'F';
  if (beatKind(bs, true)) return 'E';
  if (d === 3) return ts.length === 3 ? 'T' : 't';
  if (d === 6 && ts.length <= 3 && ts.every((t) => t % 2 === 1)) return ts.length === 3 ? 'T' : 't';
  if (d === 4) return 'S';
  return 'F';
}
const SUB_BINS = ['<80', '80-100', '100-120', '120-140', '140-170', '170-210', '210+'];
const subBin = (t) => (t < 80 ? '<80' : t < 100 ? '80-100' : t < 120 ? '100-120' : t < 140 ? '120-140' : t < 170 ? '140-170' : t < 210 ? '170-210' : '210+');
const sub = {};
SUB_BINS.forEach((b) => { sub[b] = { solos: 0, beats: 0, c: { E: 0, T: 0, t: 0, S: 0, F: 0 }, phr: 0, fast: 0, mixed: 0, plain: 0 }; });
const sixShape = {}; // 16분 박의 모양 (넷으로 나눈 것: '1234' · '134' …), ♩100~170
const tripRun = {};  // 셋잇단이 몇 박 이어지나
const idea = { n: 0, kinds: {}, varied: 0, variedPrev: 0, glued: 0, size: {}, v: { n: 0, sameLen: 0, eq: 0, contour: 0, exact: 0, rhythmBoth: 0, rhythm: 0, shift: {}, up: 0, down: 0, same: 0, dist: {} } };
const ideaQ = db.prepare("select start, end, value from sections where melid = ? and type = 'IDEA' order by start");
const medOf = (a, p = 0.5) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length * p)] : null; };
for (const s2 of solos) {
  if (s2.rhythmfeel !== 'SWING') continue;
  const N = notesQ.all(s2.melid);
  const P = phrQ.all(s2.melid);
  if (!N.length || !P.length) continue;
  const r = sub[subBin(s2.avgtempo)];
  r.solos++;
  const byBeat = new Map();
  N.forEach((x) => { const k = x.bar * 4 + (x.beat - 1); if (!byBeat.has(k)) byBeat.set(k, []); byBeat.get(k).push(x); });
  const kind = new Map();
  byBeat.forEach((bs, k) => {
    const c = bs[0].beat >= 1 && bs[0].beat <= 4 ? beatClass(bs) : 'F';
    kind.set(k, c); r.beats++; r.c[c]++;
    const e8 = beatKind(bs, true);
    bs.forEach((x, j) => { x.step = e8 == null || bs[0].beat < 1 || bs[0].beat > 4 ? null : x.bar * 8 + (x.beat - 1) * 2 + (e8 === 'off' || (e8 === 'both' && j === 1) ? 1 : 0); });
    if (c === 'S' && s2.avgtempo >= 100 && s2.avgtempo < 170) cnt(sixShape, [...new Set(bs.map((x) => x.tatum))].sort((a, b) => a - b).join(''));
  });
  const keys = [...kind.keys()].sort((a, b) => a - b);
  let run = 0;
  keys.forEach((k, i) => {
    if (kind.get(k) !== 'T') return;
    run = keys[i - 1] === k - 1 && kind.get(k - 1) === 'T' ? run + 1 : 1;
    if (!(keys[i + 1] === k + 1 && kind.get(k + 1) === 'T')) cnt(tripRun, Math.min(run, 3));
  });
  P.forEach((p) => {
    const ns = N.slice(p.start, p.end + 1);
    if (ns.length < 4) return;
    const bk = new Set(ns.map((x) => x.bar * 4 + (x.beat - 1)));
    let fine = 0;
    bk.forEach((k) => { const c = kind.get(k); if (c === 'S' || c === 'F') fine++; });
    r.phr++;
    const f = fine / bk.size;
    if (f >= 0.6) r.fast++; else if (f >= 0.2) r.mixed++; else r.plain++;
  });
  // 생각 단위 (mid-level analysis): 종류 · 변주(#: 앞 생각에서 나온 것. # 개수나 숫자 = 몇 번째 앞, + · − = 올려서 · 내려서) · 이어 붙임(~)
  const I = ideaQ.all(s2.melid);
  I.forEach((it, i) => {
    const ns = N.slice(it.start, it.end + 1);
    if (!ns.length) return;
    idea.n++;
    const m = /^(~?)(#+)?(\d+)?([+\-]?)(.*)$/.exec(it.value.replace(/^void->/, ''));
    const k = (m[5] || '').split(/[_:]/)[0].replace(/^[*=]/, '') || '?';
    cnt(idea.kinds, k);
    if (m[1]) idea.glued++;
    const pit = ns.map((x) => Math.round(x.pitch));
    const z = (idea.size[k] = idea.size[k] || { n: [], beats: [], amb: [], distinct: [] });
    z.n.push(ns.length); z.amb.push(Math.max(...pit) - Math.min(...pit)); z.distinct.push(new Set(pit).size);
    z.beats.push((ns[ns.length - 1].onset + ns[ns.length - 1].duration - ns[0].onset) / ns[0].beatdur);
    if (!m[2]) return;
    idea.varied++;
    const back = m[3] ? Number(m[3]) : m[2].length;
    if (back === 1) idea.variedPrev++;
    const src = I[i - back];
    const as = src ? N.slice(src.start, src.end + 1) : [];
    if (!as.length) return;
    const v = idea.v;
    v.n++;
    const ap = as.map((x) => Math.round(x.pitch));
    if (ns.length === as.length) {
      v.sameLen++; v.eq++;
      const ia = ap.slice(1).map((q, j) => q - ap[j]);
      const ib = pit.slice(1).map((q, j) => q - pit[j]);
      if (ia.every((d, j) => Math.sign(d) === Math.sign(ib[j]))) v.contour++;
      if (ia.every((d, j) => d === ib[j])) v.exact++;
      if (as.every((x) => x.step != null) && ns.every((x) => x.step != null)) { v.rhythmBoth++; if (as.map((x) => x.step - as[0].step).join() === ns.map((x) => x.step - ns[0].step).join()) v.rhythm++; }
    }
    const d = pit[0] - ap[0];
    cnt(v.shift, d === 0 ? '0' : Math.abs(d) <= 2 ? '1-2' : Math.abs(d) <= 4 ? '3-4' : Math.abs(d) <= 7 ? '5-7' : '8+');
    if (d > 0) v.up++; else if (d < 0) v.down++; else v.same++;
    const db2 = (ns[0].onset - as[0].onset) / as[0].beatdur;
    cnt(v.dist, db2 < 3.5 ? '<1마디' : db2 < 4.5 ? '1마디' : db2 < 6.5 ? '1.5마디' : db2 < 8.5 ? '2마디' : '더 멀리');
  });
}
const r1 = (x) => Math.round(x * 10) / 10;
const subOut = Object.fromEntries(SUB_BINS.map((b) => { const r = sub[b]; return [b, { solos: r.solos, eighth: r1((100 * r.c.E) / r.beats), triplet: r1((100 * r.c.T) / r.beats), tripletPart: r1((100 * r.c.t) / r.beats), sixteenth: r1((100 * r.c.S) / r.beats), finer: r1((100 * r.c.F) / r.beats), phraseFast: r1((100 * r.fast) / r.phr), phraseMixed: r1((100 * r.mixed) / r.phr), phrasePlain: r1((100 * r.plain) / r.phr) }]; }));
const ideaOut = {
  n: idea.n, kinds: pctOf2(idea.kinds), varied: r1((100 * idea.varied) / idea.n), variedPrev: r1((100 * idea.variedPrev) / idea.varied), glued: r1((100 * idea.glued) / idea.n),
  // 종류마다: 음 수 · 길이(박) [25%, 가운데, 75%] · 음역 폭 · 서로 다른 음 수 (가운데 값)
  size: Object.fromEntries(['lick', 'line', 'melody', 'rhythm'].map((k) => { const z = idea.size[k]; return [k, { notes: [medOf(z.n, 0.25), medOf(z.n), medOf(z.n, 0.75)], beats: [r1(medOf(z.beats, 0.25)), r1(medOf(z.beats)), r1(medOf(z.beats, 0.75))], ambitus: medOf(z.amb), distinct: medOf(z.distinct) }]; })),
  // 변주가 앞 생각과 같게 둔 것 (%): 음 수 · (음 수가 같을 때) 오르내림 · 걸음까지 · 리듬. shift: 첫 음이 옮겨 간 반음 수. dist: 앞 생각의 처음에서 떨어진 거리
  variation: { n: idea.v.n, sameLength: r1((100 * idea.v.sameLen) / idea.v.n), sameContour: r1((100 * idea.v.contour) / idea.v.eq), exact: r1((100 * idea.v.exact) / idea.v.eq), sameRhythm: r1((100 * idea.v.rhythm) / idea.v.rhythmBoth), shift: pctOf2(idea.v.shift), up: r1((100 * idea.v.up) / idea.v.n), down: r1((100 * idea.v.down) / idea.v.n), same: r1((100 * idea.v.same) / idea.v.n), dist: pctOf2(idea.v.dist) },
};
function pctOf2(o) { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).filter(([, v]) => v / t >= 0.003).map(([k, v]) => [k, r1((100 * v) / t)])); }

// ---- 앱이 읽는 표: 여러 솔로에서 되풀이해 나온 모양만 (횟수 MIN_N 넘게 · 솔로 MIN_SOLOS곳 넘게) ----
const MIN_N = 4;
const MIN_SOLOS = 3;
const sortObj = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
function tableOf(g) {
  const uni = {};
  ['first', 'mid', 'last', 'single'].forEach((r) => {
    uni[r] = sortObj(Object.fromEntries(Object.entries(g.uni[r]).filter(([m, n]) => n >= MIN_N && g.uniSolos[r + m].size >= MIN_SOLOS)));
  });
  // 다음 마디: 앞 마디 모양 → { mid: { 모양: 횟수 }, last: { … } }. 표에 남은 모양끼리만, 3번 넘게(솔로 두 곳 넘게) 나온 것만
  const next = {};
  Object.entries(g.next).forEach(([key, n]) => {
    const [prev, role, m] = key.split('>');
    if (n < 3 || g.nextSolos[key].size < 2 || !(m in uni[role]) || !(prev in uni.first || prev in uni.mid)) return;
    next[prev] = next[prev] || {};
    next[prev][role] = next[prev][role] || {};
    next[prev][role][m] = n;
  });
  Object.values(next).forEach((o) => Object.keys(o).forEach((r) => { o[r] = sortObj(o[r]); }));
  const hold = {};
  Object.keys(g.hold).sort().forEach((k) => { hold[k] = Array.from({ length: Number(k) }, (_, i) => g.hold[k][i + 1] || 0); });
  return {
    solos: g.solos, phrases: g.phrases, bars: g.bars, pureBars: g.pureBars,
    first: uni.first, mid: uni.mid, last: uni.last, single: uni.single, next: sortObj2(next),
    hold, final: Array.from({ length: 16 }, (_, i) => g.final[i + 1] || 0),
    touched: Array.from({ length: 8 }, (_, i) => g.touched[i + 1] || 0),
  };
}
function sortObj2(o) { return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])); }
const pctOf = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round((v / t) * 1000) / 10])); };
const refOut = {
  phrases: ref.phrases, notes: ref.notes,
  interval: Array.from({ length: 14 }, (_, i) => Math.round(((ref.iv[i] || 0) / ref.ivN) * 1000) / 10), // 반음 0~12, 마지막은 13 넘게 (%)
  up: Math.round((ref.up / (ref.up + ref.down)) * 1000) / 10,
  leapReverse: Math.round((ref.leapRev / (ref.leapRev + ref.leapSame)) * 1000) / 10, // 5반음 넘게 뛴 다음 반대쪽으로 간 비율
  chordTone: Object.fromEntries(Object.entries(ref.pos).map(([p, o]) => [p, Object.fromEntries(Object.entries(o).map(([f, x]) => [f, Math.round((x.ct / x.all) * 1000) / 10]))])),
  firstDeg: Object.fromEntries(Object.entries(ref.firstDeg).map(([f, o]) => [f, pctOf(o)])),
  finalDeg: Object.fromEntries(Object.entries(ref.finalDeg).map(([f, o]) => [f, pctOf(o)])),
  finalBeats: pctOf(ref.finalBeats), contour: pctOf(ref.contour), peak: ref.peak.map((x) => Math.round((x / ref.peak.reduce((a, b) => a + b, 0)) * 1000) / 10),
  ambitus: pctOf(ref.ambitus), count: pctOf(ref.count), touched: pctOf(ref.touched), gapBeats: pctOf(ref.gapBeats), into: pctOf(ref.into),
  midDensityByTempo: Object.fromEntries(Object.entries(G.swing.densByTempo).map(([k, v]) => [k, Math.round((v[0] / v[1]) * 100) / 100])),
  // 음 수에 따른 음역 폭(반음): [25%, 가운데, 75%]
  ambitusByCount: Object.fromEntries(['2-3', '4-5', '6-8', '9-12', '13-20', '21+'].map((k) => { const a = (ref.ambBy[k] || []).sort((x, y) => x - y); return [k, [a[Math.floor(a.length * 0.25)], a[Math.floor(a.length * 0.5)], a[Math.floor(a.length * 0.75)]]]; })),
  // 빠르기마다: 박 머리 음 · 엇박 음이 박의 몇 분의 몇에서 시작했나 (평균)
  timing: Object.fromEntries(['<120', '120-160', '160-200', '200-260', '260+'].filter((k) => ref.timing[k]).map((k) => [k, { on: Math.round((ref.timing[k].on[0] / ref.timing[k].on[1]) * 1000) / 1000, off: Math.round((ref.timing[k].off[0] / ref.timing[k].off[1]) * 1000) / 1000, n: ref.timing[k].on[1] + ref.timing[k].off[1] }])),
  // 세기: 솔로의 가운데 값보다 몇 dB (평균). on · off = 박 머리 · 엇박의 8분, first · last · top = 프레이즈의 첫 음 · 끝 음 · 가장 높은 음
  loud: Object.fromEntries(Object.entries(ref.loud).map(([k, v]) => [k, Math.round((v[0] / v[1]) * 100) / 100])),
  // 빠르기마다 박을 쪼개 쓰는 법 (음이 있는 박 가운데 %): 8분 칸 · 셋잇단 · 16분 · 더 잘게. 프레이즈가 16분으로 달리는지(박의 60% 넘게 16분 아래) · 섞였는지 · 8분 위주인지
  subdiv: subOut,
  sixteenthShapes: pctOf2(sixShape), // 16분이 든 박의 모양 (넷으로 나눈 조각 번호), ♩100~170
  tripletRun: pctOf2(tripRun),        // 셋잇단이 이어지는 박 수 (3 = 셋 넘게)
  ideas: ideaOut,
};
const out = { swing: tableOf(G.swing), ref: refOut };
{ const t = tableOf(G.swingAll); out.swingAll = { solos: t.solos, phrases: t.phrases, bars: t.bars, pureBars: t.pureBars, first: t.first, mid: t.mid, last: t.last, single: t.single, next: t.next, touched: t.touched, midDensityByTempo: Object.fromEntries(Object.entries(G.swingAll.densByTempo).map(([k, v]) => [k, Math.round((v[0] / v[1]) * 100) / 100])) }; } // 17차: 길이(hold · final)는 swing 것을 쓴다
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));

if (process.argv[4]) {
  const line = (o) => JSON.stringify(o);
  const group = (t) => `{
   "solos": ${t.solos}, "phrases": ${t.phrases}, "bars": ${t.bars}, "pureBars": ${t.pureBars},
   "first": ${line(t.first)},
   "mid": ${line(t.mid)},
   "last": ${line(t.last)},
   "single": ${line(t.single)},
   "next": {
${Object.entries(t.next).map(([k, v]) => `    ${JSON.stringify(k)}: ${line(v)}`).join(',\n')}
   },
   "hold": ${line(t.hold)},
   "final": ${line(t.final)},
   "touched": ${line(t.touched)}
  }`;
  const groupAll = (t) => `{
   "solos": ${t.solos}, "phrases": ${t.phrases}, "bars": ${t.bars}, "pureBars": ${t.pureBars},
   "first": ${line(t.first)},
   "mid": ${line(t.mid)},
   "last": ${line(t.last)},
   "single": ${line(t.single)},
   "next": {
${Object.entries(t.next).map(([k, v]) => `    ${JSON.stringify(k)}: ${line(v)}`).join(',\n')}
   },
   "touched": ${line(t.touched)}
  }`;
  fs.writeFileSync(process.argv[4], `/*
 * jamdata.js — 잼 파트너의 리듬: 실제 재즈 솔로에서 센 숫자 (tools/wjazzd-jam.js가 만든다. 손으로 고치지 않는다)
 *  자료: Weimar Jazz Database (WJazzD), Jazzomat Research Project, HfM Franz Liszt Weimar. ODbL 1.0
 *  Contains information from the Weimar Jazz Database, which is made available under the Open Database License (ODbL).
 *  - swing: 4/4 스윙 솔로에서 센 것
 *  - first · mid · last · single: 프레이즈의 첫 마디 · 가운데 마디 · 끝 마디 · 한 마디짜리 프레이즈의 리듬 → 나온 횟수.
 *    리듬은 8분음표 여덟 칸(1 & 2 & 3 & 4 &)이고 x가 음이 시작하는 칸. 여러 솔로에서 되풀이해 나온 것만 넣었다
 *  - next: 앞 마디 리듬 → 그다음에 온 마디 리듬(가운데 · 끝)의 횟수
 *  - swingAll (공부 17차, 연주자 모드): 같은 표를 모든 마디로 (셋잇단 · 16분이 든 박은 8분 칸으로 접어서. swing은 8분 칸뿐인 마디 58%만 센 것)
 *  - hold: 다음 음까지 g칸 남았을 때 몇 칸을 끌었나 (hold[g][끈 칸 − 1]) · final: 끝 음을 끈 칸 수(1~16) · touched: 프레이즈가 걸친 마디 수(1~8)
 *  - ref: 견줄 숫자 (스윙 솔로의 모든 프레이즈). 머신이 지은 줄을 이것과 견줘 본다
 *  방법과 한계: docs/jazz-stats.md '잼 파트너의 리듬'
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  TT.jamData = Object.freeze({
  "source": "Weimar Jazz Database (WJazzD) · Jazzomat Research Project, HfM Franz Liszt Weimar · ODbL 1.0",
  "swing": ${group(out.swing)},
  "swingAll": ${groupAll(out.swingAll)},
  "ref": ${JSON.stringify(out.ref, null, 1).split('\n').join('\n  ')}
  });
})(typeof window !== 'undefined' ? window : globalThis);
`);
}
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
['swing', 'swingAll'].forEach((k) => {
  const t = out[k];
  const raw = G[k];
  console.log(`${k}: 솔로 ${t.solos} · 프레이즈 ${t.phrases} · 마디 ${t.bars} 가운데 8분 칸 ${t.pureBars} (${Math.round((t.pureBars / t.bars) * 100)}%)`);
  ['first', 'mid', 'last', 'single'].forEach((r) => console.log(`  ${r}: 표에 ${Object.keys(t[r]).length}가지 (전체 ${Object.keys(raw.uni[r]).length}가지), 덮는 비율 ${Math.round((sum(t[r]) / sum(raw.uni[r])) * 100)}% · 마디 ${sum(raw.uni[r])}`));
  console.log(`  next: 앞 모양 ${Object.keys(t.next).length}가지 · 이어짐 ${Object.values(t.next).reduce((a, o) => a + Object.values(o).reduce((b, x) => b + Object.keys(x).length, 0), 0)}가지`);
});
console.log(JSON.stringify(out.ref, null, 1));
