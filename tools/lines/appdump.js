/* 레시피 공부 (docs/lines.md): 지금 잼 파트너(연주자 모드)가 친 것을 곡의 코드표와 함께 JSON으로 → appload.py가 Weimar와 같은 꼴로 바꿔 같은 지표로 잰다.
 *   node tools/lines/appdump.js  (환경: SEEDS=씨앗 수(기본 8) · BPM=모든 곡 빠르기 · STUDY=none(배운 것 끔) · ENGINE=friend(새 엔진 '코드톤 친구') · ENGINE=skel(그 뼈대만) · OUT=파일(기본 00 STUDY/app.json))
 * 곡 · 판 짜기는 tools/study/perfdump.js와 같다 (같은 SONGS · 같은 at()). 음 길이 d는 울림까지 든 길이 (울리기 전 길이는 엔진이 남기지 않는다: 쉼은 시작 간격으로 견준다). */
const path = require('path');
const JS = process.env.JS || path.join(__dirname, '..', '..', 'js');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'licks', 'jamdata', 'jam', 'scene', 'comp', 'arrange', 'study', 'frienddata', 'flowdata', 'friend'].forEach((f) => require(path.join(JS, f + '.js')));
const { Song, presets: PR, jam: JAM, arrange: A, study: ST } = globalThis.TT;
const mod = (n, m) => ((n % m) + m) % m;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const KC = { pc: 0, mode: 'major' };
const P = (id) => [PR.byId(id).text, PR.byId(id).key];
const SONGS = [['ii-V-I', '| Dm7 | G7 | Cmaj7 | Cmaj7 |', KC, 140, 'FUNCTIONAL'], ['blues', ...P('blues-bird'), 120, 'BLUES'], ['aaba', ...P('aaba-standard'), 160, 'FUNCTIONAL'], ['minor16', ...P('minor-16'), 100, 'FUNCTIONAL'], ['rhythm', ...P('rhythm-changes'), 200, 'FUNCTIONAL']];
const rules = process.env.STUDY === 'none' ? null : ST.all().rules.jam;
const seeds = +(process.env.SEEDS || 8);
const out = { meta: { study: process.env.STUDY !== 'none', seeds, bpm: process.env.BPM || null, swing: 0.64 }, songs: [], takes: [] };
for (const [name, text, key, bpm0, ton] of SONGS) {
  const bpm = +process.env.BPM || bpm0;
  const song = Song.fromProgression({ text, key });
  const n = song.barSlots(song.barsTotal - 1)[1] + 1;
  const chart = [];
  for (let i = 0; i < n; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: v.chord, key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
  const W = chart.length;
  const total = Math.max(W * 4, 256);
  out.songs.push({ name, bpm, key, tonality: ton, W, chart: chart.map((x) => ({ sym: x.chord.symbol, root: x.chord.rootPc, quality: x.chord.quality, tones: x.chord.tones.map((t) => t.semis), start: x.start, key: x.key ? { pc: x.key.pc, mode: x.key.mode } : null })) });
  for (let seed = 1; seed <= seeds; seed++) {
    const prng = rngOf(seed * 131 + 7);
    const plans = [];
    let prev = null;
    let s = 0;
    const AR = process.env.STUDY === 'none' ? {} : (ST.all().rules.arrange || {});
    while (s < total / 4 + 40) { const p = A.planStory({ start: s, C: W / 4, bpm, family: 'jazz', soloOn: true, prev, first: !prev, storyMul: AR.storyMul || null, rhyShift: AR.rhyShift || null, sceneFill: AR.sceneFill || null, roleBands: AR.roleBands || null }, prng); plans.push(p); prev = p; s = p.end; }
    const pbar = (bar) => { for (const p of plans) if (bar >= p.start && bar < p.end) return A.barAt(p, bar); return null; };
    const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
    const at = (abs) => { const x = chart[mod(abs, W)]; const bar = Math.floor(abs / 4); const pb = pbar(bar); return { chord: Object.assign({}, x.chord, { autoTgt: ['3', '7'] }), key: x.key, start: x.start, beatInBar: x.beatInBar, stop: !!pb && !!pb.stop, land: x.beatInBar === 0 && !!pb && !!pb.land, shift: 0, compShift: 0, lift: pb ? pb.lift : 0, fill: !!pb && !!pb.fill, rhythm: pb ? pb.rhythm : null, autoPos: null }; };
    const ses = process.env.ENGINE === 'friend' || process.env.ENGINE === 'skel' ? globalThis.TT.friend.create({ at, from: 0, bpm: () => bpm, cycle: W, seed: seed * 7919, skel: process.env.ENGINE === 'skel' }) : JAM.create({ at, from: 0, bpm: () => bpm, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ study: rules, noTech: true, endTonic: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) });
    for (let b = 0; b < total; b++) ses.notesAt(b, { swing: 0.64 });
    const phrases = ses.log.filter((p) => p.notes.length && p.notes[0].tick < total * JAM.TPB).map((p) => ({
      role: (pbar(Math.floor(p.notes[0].tick / JAM.TPB / 4)) || {}).role || null, mode: p.mode || null, echo: p.echo ? p.echo.k : 0, motif: !!p.motif, whole: !!p.whole, level: p.level, why: p.why || null, fin: !!p.fin,
      notes: p.notes.filter((x) => x.tick < total * JAM.TPB).map((x) => ({ t: x.tick / JAM.TPB, d: x.len / JAM.TPB, p: x.midi, strong: !!x.strong, kind: x.kind || null, wd: x.wd ? x.wd.id : null })),
    }));
    out.takes.push({ song: name, seed, beats: total, phrases });
  }
}
const file = process.env.OUT || path.join('00 STUDY', 'app.json');
require('fs').mkdirSync(path.dirname(file), { recursive: true });
require('fs').writeFileSync(file, JSON.stringify(out));
console.log('곡', out.songs.length, '· 연주', out.takes.length, '· 말', out.takes.reduce((a, t) => a + t.phrases.length, 0), '→', file);
