/* 스윙 드럼 그루브 (공부 19차, docs/study.md): 연주자 모드의 판 그대로 앱 드럼(drums.js beatHits)의 마디마다 악기 · 박 안 자리 → JSON (drummidi.py measure가 실제와 같은 자로 잰다)
 *   node tools/study/drumdump.js <앱.json>   (BPM=빠르기 · SEEDS=판 씨앗 수 · STUDY=none 배운 것 끔 · PAT=드럼 패턴 id) */
const path = require('path'); const JS = process.env.JS || path.join(__dirname, '..', '..', 'js');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'licks', 'jamdata', 'jam', 'drumfeel', 'drums', 'scene', 'comp', 'arrange', 'band', 'study'].forEach((f) => require(path.join(JS, f + '.js')));
const { study: ST, drums: DR, arrange: A } = globalThis.TT;
const mod = (n, m) => ((n % m) + m) % m;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = process.env.STUDY === 'none' ? null : ST.all().rules;
const bpm = +(process.env.BPM || 140); const seeds = +(process.env.SEEDS || 8); const C = 32; const BARS = 320;
const P = DR.presetById(process.env.PAT || 'swing');
const KIND = { ride: 'ride', bell: 'bell', hat: 'hat', pedal: 'pedal', open: 'open', snare: 'snare', rim: 'rim', kick: 'kick', crash: 'crash' };
const VEL = [0, 50, 90, 120];
const out = [];
for (let seed = 1; seed <= seeds; seed++) {
  const rng = rngOf(seed * 101 + 7); const plans = []; let prev = null; let s = 0;
  while (s < BARS + C) { const p = A.planStory({ start: s, C, bpm, family: 'jazz', soloOn: true, prev, first: !prev, storyMul: R && R.arrange ? R.arrange.storyMul : null, rhyShift: R && R.arrange ? R.arrange.rhyShift : null, sceneFill: R && R.arrange ? R.arrange.sceneFill : null, roleBands: R && R.arrange ? R.arrange.roleBands : null }, rng); plans.push(p); prev = p; s = p.end; }
  const on = !!R && (!R.drumPats || R.drumPats.includes(P.id));
  const bars = []; let k = 0;
  for (let b = 0; b < BARS; b++) {
    while (b >= plans[k].end) k++;
    const pb = A.barAt(plans[k], b);
    let fm = pb.I < -0.25 && !pb.fill ? 'none' : '8';
    if (on && !pb.fill && !ST.keepFill({ rules: R }, b)) fm = 'none';
    const hits = [];
    for (let beat = 0; beat < 4; beat++) {
      const h = DR.beatHits(P, { beat, bar: b, barCount: C }, { swing: P.swing || 0.64, fill: fm, comp: true, vary: true, energy: pb.I, phraseBar: mod(b, 4), scene: pb.scene ? pb.scene.drum : null, stop: !!pb.stop,
        forceFill: pb.fill, blockStart: pb.inBlock === 0 && (pb.change || b === 0), blockLast: pb.last, phraseStart: mod(b, 4) === 0, peak: !!pb.peak, rng, study: on ? R.drums : null });
      h.forEach((x) => { const kd = KIND[x.inst] || (/^tom/.test(x.inst) ? 'tom' : null); if (kd) hits.push([kd, +(beat + (x.offset || 0)).toFixed(3), VEL[x.lvl] || 90]); });
    }
    bars.push(hits);
  }
  out.push({ name: `앱 판 ${seed}`, bpm, bars });
}
require('fs').writeFileSync(process.argv[2] || 'drums-app.json', JSON.stringify(out));
console.log('판', out.length, '· 마디', out.length * BARS);
