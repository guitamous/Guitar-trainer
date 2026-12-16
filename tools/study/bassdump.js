/* 앱 베이스를 실제 곡과 같은 코드열 위에서 (9차 = 스윙 마스터 ④ 워킹 베이스, docs/study.md)
 *  node tools/study/bassdump.js <곡들.json> <앱.json> [씨 수]   → python -I -X utf8 tools/study/bassmidi.py app <앱.json>
 *  곡들.json = bassmidi.py real이 만든 것 (반 마디마다 [근음, 갈래] · 빠르기). 반 마디 = 2박, 같은 코드가 이어지면 한 칸.
 *  STYLE=walk(기본) · STUDY=none(배운 것 끔) · JS=js 폴더 */
'use strict';
const path = require('path');
const JS = process.env.JS || path.join(__dirname, '..', '..', 'js');
['theory', 'fretboard', 'presets', 'lines', 'band', 'study'].forEach((f) => require(path.join(JS, f + '.js')));
const { theory: TH, band: BAND, study: ST } = globalThis.TT;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SUF = { maj7: 'maj7', '7': '7', m7: 'm7', m7b5: 'm7b5', dim7: 'dim7', '6': '6', m6: 'm6', mM7: 'mMaj7', '7sus': '7sus4' };
const songs = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const seeds = +(process.argv[4] || 1);
const study = process.env.STUDY === 'none' ? null : (ST.all().rules.bass || null);
// 세기: 연주자 모드의 판처럼 잔잔 → 쌓기 → 꼭대기 → 내려놓기를 32마디에 걸쳐 (발라드 워킹 몫 · 스킵이 세기를 본다)
const ENERGY = (beat) => [-0.55, -0.1, 0.5, 0.8, -0.3][Math.floor(beat / 4 / 8) % 5];
const out = [];
for (const s of songs) {
  // 빈 반 마디는 앞 코드 (처음이면 다음 코드)
  const H = s.halves.slice();
  let first = H.find(Boolean);
  if (!first) continue;
  for (let i = 0; i < H.length; i++) H[i] = H[i] || (i ? H[i - 1] : first);
  const chords = H.map(([r, q]) => TH.parseChord(NAMES[r] + SUF[q]));
  // 키: 메이저 7 · 6 코드의 근음 가운데 가장 많은 것 (없으면 첫 코드)
  const cnt = {};
  H.forEach(([r, q]) => { if (q === 'maj7' || q === '6') cnt[r] = (cnt[r] || 0) + 1; });
  const kpc = Object.keys(cnt).length ? +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0] : H[0][0];
  const key = { pc: kpc, mode: 'major' };
  const slots = [];
  H.forEach((h, i) => { const L = slots[slots.length - 1]; if (L && L.h[0] === h[0] && L.h[1] === h[1] && (i % 2 === 1 || L.beats < 4)) L.beats += 2; else slots.push({ h, chord: chords[i], beat: i * 2, beats: 2 }); });
  for (let seed = 1; seed <= seeds; seed++) {
    const rng = rngOf(seed * 977 + s.name.length);
    let prev = null; let state = null;
    const ev = [];
    slots.forEach((sl, k) => {
      const nx = slots[k + 1];
      const line = BAND.bassLine({ style: process.env.STYLE || 'walk', chord: sl.chord, beats: sl.beats, next: nx ? nx.chord : null, key, prev, state, rng, at: sl.beat % 4, swing: 0.64, fill: false, move: 0.5, study, energy: ENERGY(sl.beat) });
      const notes = BAND.ghosts ? BAND.ghosts(line.notes, line.style || process.env.STYLE || 'walk', rng, ENERGY(sl.beat), { study, bpm: s.bpm, at: sl.beat % 4, ballad: process.env.STYLE === 'ballad' }) : line.notes;
      notes.forEach((n) => ev.push([sl.beat + n.beat, n.midi, Math.round(100 * (n.vel || 0.9)), n.dur]));
      prev = line.last; state = line.state;
    });
    // 박 머리에 가까운 음은 박으로 (실제 쪽과 같은 자)
    out.push({ name: s.name + (seeds > 1 ? '#' + seed : ''), bpm: s.bpm, halves: s.halves, ev: ev.map(([b, p, v, d]) => [Math.abs(b - Math.round(b)) <= 0.18 ? Math.round(b) : Math.round(b * 6) / 6, p, v, d]) });
  }
}
require('fs').writeFileSync(process.argv[3], JSON.stringify(out));
console.log('곡', out.length, '→', process.argv[3]);
