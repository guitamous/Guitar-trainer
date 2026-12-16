/* 앱 컴핑을 실제 곡과 같은 코드열 위에서 (10차 = 스윙 마스터 ④ 컴핑, docs/study.md)
 *  node tools/study/compdump.js <곡들.json> <앱.json> [씨 수]   → python -I -X utf8 tools/study/compmidi.py measure <앱.json>
 *  곡들.json = bassmidi.py real이 만든 것 (반 마디마다 [근음, 갈래] · 빠르기). 에너지 · 장면 · 필인은 연주자 모드처럼 판(arrange)에서.
 *  STUDY=none(배운 것 끔) · JS=js 폴더 */
'use strict';
const path = require('path');
const JS = process.env.JS || path.join(__dirname, '..', '..', 'js');
['scene', 'arrange', 'comp', 'study'].forEach((f) => require(path.join(JS, f + '.js')));
const { comp: COMP, arrange: ARR, study: ST } = globalThis.TT;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const songs = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const seeds = +(process.argv[4] || 1);
const study = process.env.STUDY === 'none' ? null : (ST.all().rules.comp || null);
const FEEL = process.env.FEEL || 'swing'; // 느낌 (ballad · bossa …)
const FAM = { swing: 'jazz', ballad: 'ballad', bossa: 'bossa', two: 'jazz' }[FEEL] || 'jazz';
const out = [];
for (const s of songs) {
  const H = s.halves.slice();
  const first = H.find(Boolean);
  if (!first) continue;
  for (let i = 0; i < H.length; i++) H[i] = H[i] || (i ? H[i - 1] : first);
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  const nb = Math.floor(H.length / 2);
  for (let seed = 1; seed <= seeds; seed++) {
    const rng = rngOf(seed * 733 + s.name.length);
    const C = Math.max(4, Math.min(32, nb));
    const plans = []; let prev = null; let st = 0;
    while (st < nb + 8) { const p = ARR.planStory({ start: st, C, bpm: s.bpm, family: FAM, soloOn: true, prev, first: !prev }, rng); plans.push(p); prev = p; st = p.end; }
    const pbar = (bar) => { for (const p of plans) if (bar >= p.start && bar < p.end) return ARR.barAt(p, bar); return null; };
    const hits = [];
    let pa = false; let pe = false; let last = null;
    for (let bar = 0; bar < nb; bar++) {
      const a = H[bar * 2]; const b = H[bar * 2 + 1]; const pv = bar ? H[bar * 2 - 1] : null; const nx = H[bar * 2 + 2];
      const segs = same(a, b) ? [{ at: 0, beats: 4, starts: !same(a, pv) }] : [{ at: 0, beats: 2, starts: !same(a, pv) }, { at: 2, beats: 2, starts: true }];
      const pb = pbar(bar);
      const energy = pb ? pb.I : 0;
      const dens = COMP.densityOf({ feel: FEEL, bpm: s.bpm, energy }) + (pb && pb.scene && pb.scene.comp && pb.scene.comp.dens ? pb.scene.comp.dens : 0);
      const plan = COMP.planBar({ feel: FEEL, density: Math.max(0.02, Math.min(0.98, dens)), segs, nextChange: !!nx && !same(nx, b), prevAnticipated: pa, prevEmpty: pe,
        fillBar: !!(pb && pb.fill), landing: !!(pb && pb.landing), bassOn: true, last, bar, study, bpm: s.bpm, energy }, rng);
      plan.hits.forEach((h) => hits.push([+(bar * 4 + h.at).toFixed(3), +h.len.toFixed(3), null, null, null]));
      pa = plan.anticipated; pe = plan.empty; last = plan.name;
    }
    out.push({ name: s.name + (seeds > 1 ? '#' + seed : ''), bpm: s.bpm, halves: s.halves, hits, mel: null, bassBars: null });
  }
}
require('fs').writeFileSync(process.argv[3], JSON.stringify(out));
console.log('곡', out.length, '→', process.argv[3]);
