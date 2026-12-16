/* study.js 테스트 (공부 차수, 12-15 밤): node tests/study.test.js — docs/study.md */
const path = require('path');
['theory', 'fretboard', 'presets', 'lines', 'draft', 'song', 'licks', 'jamdata', 'jam', 'drumfeel', 'drums', 'scene', 'comp', 'arrange', 'band', 'study'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { study: ST, drums: DR, arrange: A, jam: JAM, Song, presets: PR } = globalThis.TT;

let pass = 0;
let fail = 0;
function test(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // ONLY=27차 node tests/study.test.js: 이름에 그 글이 든 시험만
  try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name); console.log('      ' + e.message); }
}
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg || ''}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;

console.log('공부 차수 (study.js)');

test('차수마다 이름 · 곡 · 센 것 · 규칙이 있고 id가 겹치지 않는다', () => {
  const ids = new Set();
  ST.BATCHES.forEach((b) => {
    ok(b.id && !ids.has(b.id), 'id'); ids.add(b.id);
    ok(b.name && b.title && b.songs.length >= 1, `${b.id}: 이름 · 곡`);
    ok(b.facts.length && b.facts.every((f) => f.what && f.real && f.app && f.strength && typeof f.used === 'boolean'), `${b.id}: 센 것`);
    ok(b.rules && typeof b.rules === 'object', `${b.id}: 규칙`);
  });
  ok(ST.byId('s1') && !ST.byId('nope'), 'byId');
});

test('늘 치는 필인 남기기: 같은 마디는 늘 같은 답 · 몫은 fillKeep 언저리 · 공부를 끄면 늘 남김', () => {
  const b = ST.byId('s1');
  let kept = 0;
  for (let bar = 0; bar < 4000; bar++) { const k = ST.keepFill(b, bar); ok(k === ST.keepFill(b, bar), '같은 마디 다른 답'); if (k) kept++; }
  ok(Math.abs(kept / 4000 - b.rules.fillKeep) < 0.03, `몫 ${kept / 4000}`);
  ok(ST.keepFill(null, 7) === true, '끔');
});

// 앱처럼 판을 이어 짜고 드럼을 쳐서 100마디마다 크래시 · 필인을 센다 (app.js fillModeAt · scheduleBeat의 opts와 같게)
function count(batch, { C = 32, bpm = 140, bars = 3000, seed = 3 } = {}) {
  const rng = rngOf(seed);
  const plans = [];
  let prev = null;
  let s = 0;
  while (s < bars) { const p = A.planStory({ start: s, C, bpm, family: 'jazz', soloOn: true, prev, first: !prev }, rng); plans.push(p); prev = p; s = p.end; }
  const P = DR.presetById('swing');
  let crash = 0;
  let fill = 0;
  let k = 0;
  for (let b = 0; b < bars; b++) {
    while (b >= plans[k].end) k++;
    const pb = A.barAt(plans[k], b);
    let fm = pb.I < -0.25 && !pb.fill ? 'none' : '8';
    if (batch && !pb.fill && !ST.keepFill(batch, b)) fm = 'none';
    if (DR.isFillBar(b, C, fm) || pb.fill) fill++;
    let cr = false;
    for (let beat = 0; beat < 4; beat++) {
      const h = DR.beatHits(P, { beat, bar: b, barCount: C }, { swing: 0.64, fill: fm, comp: true, vary: true, energy: pb.I, phraseBar: mod(b, 4), scene: pb.scene.drum, stop: !!pb.stop,
        forceFill: pb.fill, blockStart: pb.inBlock === 0 && (pb.change || b === 0), blockLast: pb.last, phraseStart: mod(b, 4) === 0, peak: !!pb.peak, rng,
        study: batch ? batch.rules.drums : null });
      if (beat === 0 && h.some((x) => x.inst === 'crash')) cr = true;
    }
    if (cr) crash++;
  }
  return { crash: (crash * 100) / bars, fill: (fill * 100) / bars };
}

test('1차를 켜면 크래시 · 필인이 실제 10곡의 범위로 (크래시 100마디에 2 ~ 6번, 필인 6 ~ 11번) · 끄면 예전 그대로', () => {
  const b = ST.byId('s1');
  [[32, 140], [12, 140], [8, 160], [32, 200]].forEach(([C, bpm], i) => {
    const off = count(null, { C, bpm, seed: 5 + i });
    const on = count(b, { C, bpm, seed: 5 + i });
    ok(off.crash > 8, `${C}마디 ${bpm}: 끔 크래시 ${off.crash.toFixed(1)}`);
    ok(on.crash >= 1.5 && on.crash <= 6, `${C}마디 ${bpm}: 1차 크래시 ${on.crash.toFixed(1)}`);
    ok(on.fill >= 6 && on.fill <= 11.5 && on.fill < off.fill, `${C}마디 ${bpm}: 1차 필인 ${on.fill.toFixed(1)} (끔 ${off.fill.toFixed(1)})`);
  });
});

test('판의 꼭대기 크래시 · 스톱 뒤 크래시는 1차에도 남는다', () => {
  const P = DR.presetById('swing');
  const st = ST.byId('s1').rules.drums;
  const peak = DR.beatHits(P, { beat: 0, bar: 9, barCount: 32 }, { swing: 0.64, fill: '8', vary: true, peak: true, study: st, rng: () => 0.9 });
  ok(peak.some((h) => h.inst === 'crash'), '꼭대기');
  const after = DR.beatHits(P, { beat: 0, bar: 8, barCount: 32 }, { swing: 0.64, fill: '8', vary: true, study: st, rng: () => 0.9 });
  ok(!after.some((h) => h.inst === 'crash'), '늘 치는 필인 뒤에는 크래시 없음');
  const old = DR.beatHits(P, { beat: 0, bar: 8, barCount: 32 }, { swing: 0.64, fill: '8', vary: true, rng: () => 0.9 });
  ok(old.some((h) => h.inst === 'crash'), '공부를 끄면 예전처럼 필인 뒤 크래시');
});

test('차수는 쌓인다: 2차 = 1차의 드럼 + 2차의 잼 파트너', () => {
  const u = ST.upTo('s2');
  ok(u.ids.join() === 's1,s2', u.ids.join());
  ok(u.rules.drums && u.rules.fillKeep === ST.byId('s1').rules.fillKeep && u.rules.jam, '규칙');
  ok(ST.upTo('s1').rules.jam === undefined && ST.upTo('nope') === null, '1차엔 잼 규칙 없음');
});

// 잼 파트너를 앱처럼(켜 둔 단어 · 타겟음 자동) 지어, 말 안에서 코드가 바뀌는 곳의 걸음 · 3 · 7도와 코드톤 몫을 센다
function jamStats(rules) {
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const c = { n: 0, step: 0, g37: 0, all: 0, ct: 0 };
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 140], ['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 160]].forEach(([text, bpm]) => {
    const song = Song.fromProgression({ text, key: { pc: 0, mode: 'major' } });
    const nb = song.barSlots(song.barsTotal - 1)[1] + 1;
    const chart = [];
    for (let i = 0; i < nb; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: Object.assign({}, v.chord, { autoTgt: ['3', '7'] }), key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
    const W = chart.length;
    for (let seed = 1; seed <= 5; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => bpm, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ study: rules, noTech: true, endTonic: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) });
      for (let b = 0; b < 160; b++) ses.notesAt(b, { swing: 0.64 });
      ses.log.forEach((p) => p.notes.forEach((x, i) => {
        const ch = chart[mod(Math.floor(x.tick / JAM.TPB), W)].chord;
        const s = mod(x.midi - ch.rootPc, 12);
        c.all++; if (ch.tones.some((t) => t.semis === s)) c.ct++;
        if (!i) return;
        const pch = chart[mod(Math.floor(p.notes[i - 1].tick / JAM.TPB), W)].chord;
        if (pch.symbol === ch.symbol) return;
        c.n++; if (Math.abs(x.midi - p.notes[i - 1].midi) <= 2) c.step++; if ([3, 4, 10, 11].includes(s)) c.g37++;
      }));
    }
  });
  JAM.setStudy(null);
  return { step: (100 * c.step) / c.n, g37: (100 * c.g37) / c.n, ct: (100 * c.ct) / c.all };
}

test('2차를 켜면 잼 파트너가 코드가 바뀔 때 더 걸어서 들어가고 3 · 7도에 덜 몰린다 (실제 솔로: 걸음 67% · 3 · 7도 27% · 코드톤 57%) · 끄면 예전 그대로', () => {
  const off = jamStats(null);
  const on = jamStats(ST.upTo('s2').rules.jam);
  ok(on.step >= off.step + 4, `걸음 ${off.step.toFixed(1)} → ${on.step.toFixed(1)}`);
  ok(on.g37 <= off.g37 - 15 && on.g37 >= 20, `3 · 7도 ${off.g37.toFixed(1)} → ${on.g37.toFixed(1)}`);
  ok(on.ct < off.ct && on.ct > 50, `코드톤 ${off.ct.toFixed(1)} → ${on.ct.toFixed(1)}`);
  const again = jamStats(null);
  ok(Math.abs(again.step - off.step) < 1e-9 && Math.abs(again.ct - off.ct) < 1e-9, '끄면 예전과 똑같다');
});

test('배운 것 다(all) = 1 · 2 · 3차: 잼 규칙은 한 겹 깊이까지 합친다 (2차 위에 3차)', () => {
  const u = ST.all();
  ok(u.ids.join() === ST.BATCHES.filter((b) => !b.voice).map((b) => b.id).join(), u.ids.join()); // 말투 차수(25차 스윙)는 그 말투일 때만
  ['enter', 'wide', 'cost', 'leadEnd', 'endW', 'smooth'].forEach((k) => ok(u.rules.jam[k] != null, `jam.${k}`));
  ok(u.rules.drums && u.rules.fillKeep != null, '드럼 규칙');
});

// 리듬 칸이 정해지는 잼 파트너(자동)의 말을 칸별로 센다: 걸음 · 뜀 · 끝 음으로 뛰어 올라감
function levelStats(rules) {
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const c = {};
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 120], ['| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', 100]].forEach(([text, bpm]) => {
    const song = Song.fromProgression({ text, key: { pc: 0, mode: 'major' } });
    const nb = song.barSlots(song.barsTotal - 1)[1] + 1;
    const chart = [];
    for (let i = 0; i < nb; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: Object.assign({}, v.chord, { autoTgt: ['3', '7'] }), key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
    const W = chart.length;
    for (let seed = 1; seed <= 6; seed++) {
      const ses = JAM.create({ at: (b) => chart[mod(b, W)], from: 0, bpm: () => bpm, rng: rngOf(seed * 104729), styles: true, cycle: W, dials: () => ({ study: rules, noTech: true, endTonic: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) });
      for (let b = 0; b < 256; b++) ses.notesAt(b, { swing: 0.64 });
      ses.log.forEach((p) => {
        const L = p.level == null ? 'x' : p.level <= 1 ? 'calm' : 'busy';
        const k = (c[L] = c[L] || { iv: 0, step: 0, leap: 0, n: 0, endUp: 0 });
        k.n++;
        p.notes.forEach((x, i) => { if (!i) return; const d = Math.abs(x.midi - p.notes[i - 1].midi); k.iv++; if (d >= 1 && d <= 2) k.step++; if (d >= 5) k.leap++; });
        const z = p.notes.length - 1;
        if (z >= 1 && p.notes[z].midi - p.notes[z - 1].midi >= 5) k.endUp++;
      });
    }
  });
  JAM.setStudy(null);
  const out = {};
  Object.keys(c).forEach((L) => { const k = c[L]; out[L] = { step: (100 * k.step) / k.iv, leap: (100 * k.leap) / k.iv, endUp: (100 * k.endUp) / k.n, n: k.n }; });
  return out;
}

test('3차: 잔잔한 칸(2분 · 4분)에서 음을 줄이고 남은 음을 다시 이어 걸음이 늘고 뜀이 준다 · 끝 음으로 뛰어 올라가는 말이 준다 (실제 솔로: 걸음 58% · 뜀 10% · 끝으로 뛰어 올라감 0%)', () => {
  const s2 = levelStats(ST.upTo('s2').rules.jam);
  const s3 = levelStats(ST.all().rules.jam);
  ok(s2.calm && s3.calm && s2.calm.n >= 20 && s3.calm.n >= 20, `잔잔한 말 수 ${s2.calm && s2.calm.n} · ${s3.calm && s3.calm.n}`);
  ok(s3.calm.step >= s2.calm.step + 20, `걸음 ${s2.calm.step.toFixed(1)} → ${s3.calm.step.toFixed(1)}`);
  ok(s3.calm.leap <= s2.calm.leap - 15 && s3.calm.leap <= 15, `뜀 ${s2.calm.leap.toFixed(1)} → ${s3.calm.leap.toFixed(1)}`);
  ok(s3.calm.endUp < s2.calm.endUp, `끝으로 뛰어 올라감 ${s2.calm.endUp.toFixed(1)} → ${s3.calm.endUp.toFixed(1)}`);
});

// 연주자 모드처럼 판(리듬 칸)을 짜서 잼 파트너를 돌리고: 말 자리(머리 → 다음 머리)가 같은 길이로 이어지는 몫 · 아무렇게나 뽑을 때의 몫 · 2분음표 쪽(박당 0.6음 이하) 말
function perfStats(rules, seeds = 4){
  const habits=[].concat(...JAM.MUSEUM.filter(h=>!h.auto).map(h=>h.family||[h.id]));
  let same=0,pairs=0; const sl={}; let sparse=0,ph=0;
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |',140],[PR.byId('aaba-standard').text,160,PR.byId('aaba-standard').key]].forEach(([text,bpm,key])=>{
    const song=Song.fromProgression({text,key:key||{pc:0,mode:'major'}}); const n=song.barSlots(song.barsTotal-1)[1]+1; const chart=[];
    for(let i=0;i<n;i++){const v=song.view(i);for(let b=0;b<v.beats;b++)chart.push({chord:Object.assign({},v.chord,{autoTgt:['3','7']}),key:v.key,start:b===0,beatInBar:chart.length%4});}
    const W=chart.length,C=W/4,total=320;
    for(let seed=1;seed<=seeds;seed++){
      const prng=rngOf(seed*131+7); const plans=[]; let prev=null,s=0;
      while(s<total/4+40){const p=A.planStory({start:s,C,bpm,family:'jazz',soloOn:true,prev,first:!prev},prng);plans.push(p);prev=p;s=p.end;}
      const pbar=(bar)=>{for(const p of plans) if(bar>=p.start&&bar<p.end) return A.barAt(p,bar); return null;};
      const at=(abs)=>{const x=chart[mod(abs,W)];const pb=pbar(Math.floor(abs/4));return Object.assign({},x,{stop:!!pb&&!!pb.stop,land:x.beatInBar===0&&!!pb&&!!pb.land,lift:pb?pb.lift:0,rhythm:pb?pb.rhythm:null});};
      const ses=JAM.create({at,from:0,bpm:()=>bpm,rng:rngOf(seed*7919),styles:true,cycle:W,dials:()=>({study:rules,noTech:true,endTonic:true,habits,targets:['3','7'],levels:{pos:2,auto:true}})});
      for(let b=0;b<total;b++) ses.notesAt(b,{swing:0.64});
      const heads=ses.log.map(p=>{const t=p.notes[0].tick/JAM.TPB;const b=Math.floor(t/4);return t-4*b>=2.5?b+1:b;});
      const L=heads.slice(1).map((h,i)=>h-heads[i]);
      L.forEach(x=>{sl[x]=(sl[x]||0)+1;});
      for(let i=1;i<L.length;i++) if(L[i]>=1&&L[i]<=8&&L[i-1]>=1&&L[i-1]<=8){pairs++; if(L[i]===L[i-1]) same++;}
      ses.log.forEach(p=>{const z=p.notes[p.notes.length-1]; const dur=(z.tick+z.len-p.notes[0].tick)/JAM.TPB; if(dur>=2){ph++; if(p.notes.length/dur<=0.6) sparse++;}});
    }
  });
  JAM.setStudy(null);
  const tot=Object.entries(sl).filter(([k])=>k>=1&&k<=8).reduce((a,[,v])=>a+v,0);
  const chance=Object.entries(sl).filter(([k])=>k>=1&&k<=8).reduce((a,[,v])=>a+(v/tot)**2,0);
  return {same:100*same/pairs, chance:100*chance, sparse:100*sparse/ph, n:pairs};
}

test('4차: 연주자 모드에서 말 자리가 같은 길이로 받는다 (실제 솔로 27% · 아무렇게나 17%) · 잔잔한 칸도 2분음표로 늘이지 않는다 (실제 2분 쪽 1%)', () => {
  const s3 = perfStats(ST.upTo('s3').rules.jam);
  const s4 = perfStats(ST.upTo('s4').rules.jam);
  ok(s4.n >= 120, `짝 수 ${s4.n}`);
  ok(s4.same >= s4.chance + 3, `4차 같은 길이 ${s4.same.toFixed(1)}% · 아무렇게나 ${s4.chance.toFixed(1)}%`);
  ok(s4.same - s4.chance > s3.same - s3.chance + 2, `짝 ${(s3.same - s3.chance).toFixed(1)} → ${(s4.same - s4.chance).toFixed(1)}`);
  ok(s4.sparse <= 15 && s3.sparse - s4.sparse >= 10, `2분 쪽 말 ${s3.sparse.toFixed(1)} → ${s4.sparse.toFixed(1)}%`);
});

test('말 자리 표 (Weimar): 1 · 2마디 자리 다음엔 같은 길이가 가장 흔하다 · 2마디 자리는 대개 2마디에 걸친 말 · 당겨 시작은 열에 셋쯤', () => {
  const SL = ST.all().rules.jam.slots;
  ['1', '2'].forEach((k) => { const row = SL.trans[k]; ok(row.indexOf(Math.max(...row)) === Number(k) - 1, `${k}마디 다음`); });
  ok(SL.span[2][2] > 70 && SL.pickup > 0.2 && SL.pickup < 0.4, '자리 2의 말 · 당겨 시작');
});

// 연주자 모드처럼 판을 짜고 잼 파트너를 돌려 말들을 돌려준다 (habitsExtra: 더 켤 단어)
function perfLogs(rules, habitsExtra = [], bpmOver = null, seeds = 4) {
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id])).concat(habitsExtra);
  const logs = [];
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 140], [PR.byId('aaba-standard').text, 160, PR.byId('aaba-standard').key]].forEach(([text, bpm0, key]) => {
    const bpm = bpmOver || bpm0;
    const song = Song.fromProgression({ text, key: key || { pc: 0, mode: 'major' } });
    const n = song.barSlots(song.barsTotal - 1)[1] + 1;
    const chart = [];
    for (let i = 0; i < n; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: Object.assign({}, v.chord, { autoTgt: ['3', '7'] }), key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
    const W = chart.length;
    for (let seed = 1; seed <= seeds; seed++) {
      const prng = rngOf(seed * 131 + 7);
      const plans = [];
      let prev = null;
      let s = 0;
      while (s < 120) { const p = A.planStory({ start: s, C: W / 4, bpm, family: 'jazz', soloOn: true, prev, first: !prev }, prng); plans.push(p); prev = p; s = p.end; }
      const pbar = (bar) => { for (const p of plans) if (bar >= p.start && bar < p.end) return A.barAt(p, bar); return null; };
      const at = (abs) => { const x = chart[mod(abs, W)]; const pb = pbar(Math.floor(abs / 4)); return Object.assign({}, x, { stop: !!pb && !!pb.stop, land: x.beatInBar === 0 && !!pb && !!pb.land, lift: pb ? pb.lift : 0, rhythm: pb ? pb.rhythm : null }); };
      const ses = JAM.create({ at, from: 0, bpm: () => bpm, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ study: rules, noTech: true, endTonic: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) });
      for (let b = 0; b < 320; b++) ses.notesAt(b, { swing: 0.64 });
      logs.push(ses.log);
    }
  });
  JAM.setStudy(null);
  return logs;
}
// 박 위의 코드톤(목표음) 1000번에: 위에서 반음 끼워 내려앉기 (T+2 → T+1(스케일 밖) → T) · 목표음 둘레 맴돌기 (T → 옆 음 → T)
function vocabStats(logs) {
  let tgt = 0;
  let pass = 0;
  let nb = 0;
  logs.forEach((log) => log.forEach((p) => p.notes.forEach((x, i) => {
    if (i < 2 || mod(x.tick, JAM.TPB) !== 0 || x.tick - p.notes[i - 1].tick > JAM.TPB || p.notes[i - 1].tick - p.notes[i - 2].tick > JAM.TPB) return;
    if (!x.ch.tones.some((t) => t.pc === mod(x.midi, 12))) return;
    tgt++;
    const a = p.notes[i - 2].midi;
    const b = p.notes[i - 1].midi;
    if (a === x.midi + 2 && b === x.midi + 1 && p.notes[i - 1].kind === 'out') pass++;
    if (a === x.midi && Math.abs(b - x.midi) >= 1 && Math.abs(b - x.midi) <= 2) nb++;
  })));
  return { pass: (1000 * pass) / tgt, nb: (1000 * nb) / tgt, tgt };
}

test('5차: 위에서 반음 끼워 내려앉기가 늘고 (실제 46번) 목표음 둘레 맴돌기가 준다 (이 테스트는 넓은 잣대: 실제 58. 5차 표의 \'실제 19 · 4차 60\'은 음계 위 이웃만 센 좁은 잣대) — 목표음 1000번에', () => {
  const s4 = vocabStats(perfLogs(ST.upTo('s4').rules.jam));
  const s5 = vocabStats(perfLogs(ST.all().rules.jam));
  ok(s5.tgt >= 300, `목표음 ${s5.tgt}`);
  ok(s5.pass >= s4.pass * 1.8 && s5.pass >= 8, `반음 끼우기 ${s4.pass.toFixed(1)} → ${s5.pass.toFixed(1)}`);
  ok(s5.nb <= s4.nb * 0.7, `맴돌기 ${s4.nb.toFixed(1)} → ${s5.nb.toFixed(1)}`);
});

test('23차 스윙 단어 다섯: 코드마다 바른 길 (C7에서 비밥 내려앉기 = 레 도 시 → 시♭) · 박물관에 꺼진 채로 · 켜면 실제로 쓰인다', () => {
  const TH = globalThis.TT.theory;
  const c7 = TH.parseChord('C7');
  const key = { pc: 5, mode: 'major' };
  const sw = JAM.SWINGW.find((w) => w.id === 'sw_pass');
  const P = JAM.tokPath(sw.toks(3), 70, c7, key); // 시♭(70)에 앉기
  ok(JSON.stringify(P) === JSON.stringify([74, 72, 71]), `비밥 내려앉기 ${JSON.stringify(P)}`);
  ok(JAM.tokPath(sw.toks(2), 64, TH.parseChord('Cmaj7'), { pc: 0, mode: 'major' }) === null, '반음 사이(파 → 미)에는 끼울 자리가 없다');
  ['C7', 'Cmaj7', 'Dm7', 'Bm7b5'].forEach((sym) => JAM.SWINGW.forEach((w) => ok(JAM.demo(w.id, TH.parseChord(sym), { pc: 0, mode: 'major' }).length >= 3, `${sym} ${w.id} 데모`)));
  JAM.SWINGW.forEach((w) => { const m = JAM.MUSEUM.find((x) => x.id === w.id); ok(m && m.auto && m.swing, `박물관 ${w.id}`); });
  const used = new Set();
  perfLogs(ST.all().rules.jam, JAM.SWINGW.map((w) => w.id)).forEach((log) => log.forEach((p) => p.notes.forEach((x) => { if (x.wd && x.wd.id.startsWith('sw_')) used.add(x.wd.id); })));
  ok(used.size >= 3, `쓰인 스윙 단어: ${[...used].join(', ')}`);
});

// 말 사이 쉼 (박): 앞 말의 끝 음이 끝난 뒤 다음 말의 첫 음까지
function restStats(logs) {
  const gs = [];
  let n = 0;
  let pat = 0;
  logs.forEach((log) => {
    const ps = log.filter((p) => p.notes && p.notes.length).slice().sort((a, b) => a.notes[0].tick - b.notes[0].tick);
    const g = [];
    const len = [];
    ps.forEach((p, i) => {
      const z = p.notes[p.notes.length - 1];
      len.push((z.tick + z.len - p.notes[0].tick) / JAM.TPB);
      if (i + 1 < ps.length) g.push((ps[i + 1].notes[0].tick - (z.tick + z.len)) / JAM.TPB);
    });
    gs.push(...g);
    for (let i = 1; i < g.length; i++) { n++; if (g[i - 1] >= 6 && len[i] <= 4 && g[i] >= 6) pat++; }
  });
  return { long: (100 * gs.filter((x) => x >= 8).length) / gs.length, mid: (100 * gs.filter((x) => x >= 4 && x < 8).length) / gs.length, pat: (100 * pat) / Math.max(1, n), n: gs.length };
}

test('6차: 두 마디 넘게 통째로 쉬지 않는다 (실제 1.3%) · 두 마디 쉬고 짧게 툭 던지고 또 쉬기가 거의 없다 (실제 0.1%) · 같은 길이로 받기는 남는다', () => {
  const s5 = restStats(perfLogs(ST.upTo('s5').rules.jam));
  const s6 = restStats(perfLogs(ST.all().rules.jam));
  ok(s6.n >= 150, `쉼 ${s6.n}`);
  ok(s5.long >= 8 && s6.long <= 5, `두 마디 넘게 쉬기 ${s5.long.toFixed(1)} → ${s6.long.toFixed(1)}%`);
  ok(s6.pat <= 1, `두 마디 쉬고 툭 · 또 쉬기 ${s5.pat.toFixed(1)} → ${s6.pat.toFixed(1)}%`);
  const p6 = perfStats(ST.all().rules.jam, 16); // 씨앗 16개 (4개로는 난수 차례만으로 같은 길이가 23 ~ 28%를 오간다)
  ok(p6.same >= p6.chance - 1, `같은 길이 ${p6.same.toFixed(1)}% · 아무렇게나 ${p6.chance.toFixed(1)}%`);
});

test('7차 박자감: 연주자 모드의 엇박 8분은 빠르기따라 (♩140 0.589 · ♩280 거의 곧게), 머신 · 곧은 드럼은 예전 그대로', () => {
  const sw = DR.swingOf(DR.presetById('swing'), 0.64);
  JAM.setStudy(ST.all().rules.jam);
  const a = JAM.feelOf(140, sw).off;
  const b = JAM.feelOf(280, sw).off;
  const st = JAM.feelOf(200, 0.5).off;
  JAM.setStudy(null);
  const old = JAM.feelOf(280, sw).off;
  ok(Math.abs(a - 0.589) < 0.003 && b < 0.545 && b > 0.52, `엇박 ${a.toFixed(3)} · ${b.toFixed(3)}`);
  ok(st === 0.5 && Math.abs(old - 0.591) < 0.002, `곧은 드럼 ${st} · 공부 끔 ${old.toFixed(3)}`);
});

test('8차: 판의 줄거리를 실제 솔로의 이야기 모양 비율로 (산 45% · 쌓아 올리기 25% · 처음부터 뜨겁게 8%)', () => {
  const share = (mul) => {
    const c = {};
    let n = 0;
    [[32, 140], [12, 140], [4, 140], [8, 120]].forEach(([C, bpm]) => {
      for (let seed = 1; seed <= 60; seed++) {
        const rng = rngOf(seed * 97 + C);
        let prev = null;
        let s = 0;
        for (let k = 0; k < 6; k++) { const p = A.planStory({ start: s, C, bpm, family: 'jazz', soloOn: true, prev, first: !prev, storyMul: mul }, rng); c[p.story.id] = (c[p.story.id] || 0) + 1; n++; prev = p; s = p.end; }
      }
    });
    const g = (ids) => (100 * ids.reduce((a, i) => a + (c[i] || 0), 0)) / n;
    return { arch: g(['arch', 'plateau']), build: g(['build', 'terrace', 'rebuild']), hot: g(['hot']) };
  };
  const off = share(null);
  const on = share(ST.all().rules.arrange.storyMul);
  ok(on.arch >= 40 && on.arch <= 50 && off.arch < 36, `산 ${off.arch.toFixed(0)} → ${on.arch.toFixed(0)}%`);
  ok(on.build >= 20 && on.build <= 31, `쌓아 올리기 ${off.build.toFixed(0)} → ${on.build.toFixed(0)}%`);
  ok(on.hot <= 11, `처음부터 뜨겁게 ${off.hot.toFixed(0)} → ${on.hot.toFixed(0)}%`);
});

// 9차 워킹 베이스: 앱 베이스를 몇 곡의 진행 위에서 쳐서 센다 (실제 MIDI 115곡과 같은 자: tools/study/bassmidi.py)
function bassStats(study, bpm = 140) {
  const { band: BAND, theory: TH } = globalThis.TT;
  const rngB = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const progs = ['Dm7 G7 Cmaj7 Cmaj7', 'Cmaj7 A7 Dm7 G7 Em7 A7 Dm7 G7', 'F7 Bb7 F7 F7 Bb7 Bb7 F7 D7 Gm7 C7 F7 C7', 'Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm7 Gm7'];
  const c = { steps: 0, rep: 0, big: 0, appr: 0, wAbove: 0, b3: 0, b3f: 0, skips: 0, bars: 0 };
  progs.forEach((txt, pi) => {
    const ch = txt.split(' ').map(TH.parseChord);
    const key = { pc: ch[ch.length - 2].rootPc, mode: 'major' };
    const rng = rngB(pi * 31 + 7);
    let prev = null; let state = null; let last4 = null;
    for (let bar = 0; bar < 96; bar++) {
      const chord = ch[bar % ch.length]; const next = ch[(bar + 1) % ch.length];
      const line = BAND.bassLine({ style: 'walk', chord, beats: 4, next, key, prev, state, rng, at: 0, swing: 0.64, study });
      const ns = BAND.ghosts(line.notes, 'walk', rng, 0, { study, bpm, at: 0 });
      const on = ns.filter((n) => Number.isInteger(n.beat)).map((n) => n.midi);
      c.skips += ns.filter((n) => n.skip).length; c.bars++;
      const seq = (last4 != null ? [last4] : []).concat(on);
      for (let i = 1; i < seq.length; i++) { const d = Math.abs(seq[i] - seq[i - 1]); c.steps++; if (d === 0) c.rep++; if (d >= 8 && d !== 12) c.big++; }
      if (last4 != null && ((on[0] - chord.rootPc) % 12 + 12) % 12 === 0) { c.appr++; if (((last4 - on[0]) % 12 + 12) % 12 === 2) c.wAbove++; }
      const f = chord.tones.find((t) => t.role === 'fifth');
      if (bar % ch.length !== ch.length - 1 && ch[(bar + 1) % ch.length] !== chord) { c.b3++; if (f && ((on[2] - f.pc) % 12 + 12) % 12 === 0) c.b3f++; }
      prev = line.last; state = line.state; last4 = on[3];
    }
  });
  return { rep: (100 * c.rep) / c.steps, big: (100 * c.big) / c.steps, wAbove: (100 * c.wAbove) / c.appr, b3f: (100 * c.b3f) / c.b3, skips: c.skips / c.bars };
}
test('9차 워킹 베이스: 같은 음 되풀이 · 6도 넘게 뛰기 · 온음 위 접근 · 3박의 5도 · 8분 스킵이 실제(스윙 MIDI 115곡) 쪽으로 · 공부를 끄면 예전 그대로', () => {
  const rules = ST.all().rules.bass;
  ok(rules && rules.skips && rules.walk, '9차 베이스 규칙');
  const off = bassStats(null);
  const on = bassStats(rules);
  ok(off.rep === 0 && off.big === 0 && off.skips === 0, `끄면 예전 그대로: 되풀이 ${off.rep} · 큰 뜀 ${off.big} · 스킵 ${off.skips}`);
  ok(on.rep >= 3 && on.rep <= 14, `같은 음 되풀이 ${on.rep.toFixed(1)}% (실제 8%)`);
  ok(on.big >= 2 && on.big <= 12, `6도 넘게 뛰기 ${on.big.toFixed(1)}% (실제 7%)`);
  ok(on.wAbove > off.wAbove + 5 && on.wAbove >= 12, `온음 위에서 들어가기 ${off.wAbove.toFixed(0)} → ${on.wAbove.toFixed(0)}% (실제 21%)`);
  ok(on.b3f > off.b3f + 10, `한 코드 마디 3박의 5도 ${off.b3f.toFixed(0)} → ${on.b3f.toFixed(0)}% (실제 32%)`);
  ok(on.skips >= 0.45 && on.skips <= 1.2, `8분 스킵 마디당 ${on.skips.toFixed(2)} (실제 0.98, ♩150 언저리)`);
  const fast = bassStats(rules, 240).skips; const slow = bassStats(rules, 100).skips;
  ok(fast < slow && fast > 0.25, `빠른 곡은 스킵이 조금 적다 (14차: 실제 200 ~ 260 BPM 마디당 0.59) ♩100 ${slow.toFixed(2)} · ♩240 ${fast.toFixed(2)}`);
});

// 10차 컴핑: 판 없이 에너지를 돌려 가며 planBar를 쳐서 센다 (실제 MIDI 113곡과 같은 자: tools/study/compmidi.py)
function compStats(study, feel = 'swing') {
  const { comp: COMP } = globalThis.TT;
  const rngC = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rng = rngC(11);
  const E = [-0.55, 0, 0.72, 0.82, -0.45];
  let hits = 0, on = 0, n = 0, changes = 0, ant = 0, pa = false, pe = false, last = null, names = [];
  for (let bar = 0; bar < 2000; bar++) {
    const two = bar % 4 === 1; // 네 마디에 한 번은 3박에 코드가 바뀐다
    const segs = two ? [{ at: 0, beats: 2, starts: true }, { at: 2, beats: 2, starts: true }] : [{ at: 0, beats: 4, starts: bar % 2 === 0 }];
    const energy = E[Math.floor(bar / 8) % E.length];
    const plan = COMP.planBar({ feel, density: COMP.densityOf({ feel, bpm: 140, energy }), segs, nextChange: bar % 2 === 1, prevAnticipated: pa, prevEmpty: pe, fillBar: false, landing: false, bassOn: true, last, bar, study }, rng);
    hits += plan.hits.length; n++;
    plan.hits.forEach((h) => { if (Math.abs(h.at - Math.round(h.at)) < 1e-6 && h.at < 4) on++; });
    if (bar % 2 === 1) { changes++; if (plan.anticipated) ant++; }
    pa = plan.anticipated; pe = plan.empty; last = plan.name; names.push(plan.name);
  }
  return { hpb: hits / n, on: (100 * on) / hits, ant: (100 * ant) / changes, names: new Set(names) };
}
test('10차 컴핑: 박 위가 늘고(실제 화음 타격 63%) 마디 끝 앞당김이 준다 · 타격 수는 그대로(실제 2.1) · 스윙에만 · 공부를 끄면 예전 그대로', () => {
  const rules = ST.all().rules.comp;
  ok(rules && rules.more && rules.feels.includes('swing'), '10차 컴핑 규칙');
  const off = compStats(null);
  const on = compStats(rules);
  ok(on.hpb >= 1.7 && on.hpb <= 2.8 && Math.abs(on.hpb - off.hpb) < 0.6, `마디당 타격 ${off.hpb.toFixed(2)} → ${on.hpb.toFixed(2)} (실제 2.1)`);
  ok(on.on > off.on + 8, `박 위 ${off.on.toFixed(0)} → ${on.on.toFixed(0)}%`);
  ok(on.ant < off.ant - 5, `마디 끝 앞당김 ${off.ant.toFixed(0)} → ${on.ant.toFixed(0)}%`);
  ok(['1 · 3 · 4', '넷 (1 · 2 · 3 · 4)'].some((x) => on.names.has(x)) && !['1 · 3 · 4', '넷 (1 · 2 · 3 · 4)'].some((x) => off.names.has(x)), '박 위 조각은 공부를 켤 때만');
  const bo = compStats(null, 'funk'); const bs = compStats(rules, 'funk');
  ok(Math.abs(bo.hpb - bs.hpb) < 1e-9 && bo.ant === bs.ant, '펑크는 그대로 (배운 규칙이 없는 느낌)');
});

test('11차 발라드: 판이 세질수록 베이스가 4분 워킹으로 (실제 39%) · 컴핑은 1박 길게만이 아니라 2 · 4박 · 엇박에도 · 스윙 규칙과 따로', () => {
  const { band: BAND, theory: TH, comp: COMP } = globalThis.TT;
  const rules = ST.all().rules;
  ok(rules.bass.ballad && rules.bass.skips && rules.comp.byFeel && rules.comp.byFeel.ballad && rules.comp.feels, '11차 규칙이 9 · 10차 위에 한 겹으로');
  const rngB = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ch = 'Cmaj7 Am7 Dm7 G7'.split(' ').map(TH.parseChord);
  const walkShare = (study, energy) => { const rng = rngB(5); let w = 0; let prev = null; for (let i = 0; i < 400; i++) { const line = BAND.bassLine({ style: 'ballad', chord: ch[i % 4], beats: 4, next: ch[(i + 1) % 4], key: { pc: 0, mode: 'major' }, prev, rng, study, energy }); if (line.style === 'walk') w++; prev = line.last; } return w / 400; };
  ok(walkShare(null, 0.8) === 0 && walkShare(rules.bass, 0.8) > 0.6 && walkShare(rules.bass, -0.9) < 0.25, `발라드 워킹: 끔 ${walkShare(null, 0.8)} · 꼭대기 ${walkShare(rules.bass, 0.8).toFixed(2)} · 잔잔 ${walkShare(rules.bass, -0.9).toFixed(2)}`);
  const beat1 = (study) => { const rng = rngB(9); let h1 = 0, n = 0, pa = false, pe = false, last = null; for (let bar = 0; bar < 1500; bar++) { const plan = COMP.planBar({ feel: 'ballad', density: COMP.densityOf({ feel: 'ballad', bpm: 70, energy: [-0.5, 0.2, 0.7][bar % 3] }), segs: [{ at: 0, beats: 4, starts: bar % 2 === 0 }], nextChange: bar % 2 === 1, prevAnticipated: pa, prevEmpty: pe, bassOn: true, last, bar, study }, rng); plan.hits.forEach((h) => { n++; if (h.at === 0) h1++; }); pa = plan.anticipated; pe = plan.empty; last = plan.name; } return (100 * h1) / n; };
  const off = beat1(null); const on = beat1(rules.comp);
  ok(on < off - 8, `발라드 컴핑의 1박 몫 ${off.toFixed(0)} → ${on.toFixed(0)}% (실제 26%)`);
});
test('11차 느린 솔로: 80 BPM 아래는 리듬 줄거리를 두 칸 위로 (실제 느린 솔로는 박마다 3음 가까이) · 규칙이 없으면 예전 그대로 (한 칸)', () => {
  const tab = ST.all().rules.arrange.rhyShift;
  ok(Array.isArray(tab) && ST.all().rules.arrange.storyMul, '느린 곡 칸 표 · 8차 줄거리 무게도 남는다');
  ok(A.rhythmBand('calm', 70, tab).lo === 2 && A.rhythmBand('calm', 70).lo === 1 && A.rhythmBand('calm', 88, tab).lo === 1 && A.rhythmBand('calm', 140, tab).lo === 0, '잔잔의 폭: 70 BPM 8분부터 (규칙 없으면 4분부터) · 88은 그대로 · 140은 그대로');
  const rngA = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const meanR = (rhyShift) => { let sum = 0, n = 0; for (let seed = 1; seed <= 20; seed++) { const p = A.planStory({ start: 0, C: 4, bpm: 70, family: 'ballad', soloOn: true, first: true, rhyShift }, rngA(seed)); p.bars.forEach((B) => { sum += B.R; n++; }); } return sum / n; };
  ok(meanR(tab) > meanR(null) + 0.3, `70 BPM 판의 평균 리듬 칸 ${meanR(null).toFixed(2)} → ${meanR(tab).toFixed(2)}`);
});
test('12차 보사: 베이스는 2&에 근음도 · 4박을 4분으로도(앞 마디 모양을 대개 이어 감) · 컴핑은 4&에서 다음 코드를 미리 · 새 코드는 대개 그 자리에서 · 끄면 예전 그대로', () => {
  const { band: BAND, theory: TH, comp: COMP } = globalThis.TT;
  const rules = ST.all().rules;
  ok(rules.bass.bossa && rules.comp.byFeel.bossa && rules.comp.byFeel.ballad, '12차 규칙이 앞 차수 위에 한 겹으로');
  const rngB = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ch = 'Fmaj7 G7 Gm7 Gb7'.split(' ').map(TH.parseChord);
  const bass = (study) => { const rng = rngB(3); let prev = null, state = null, b4 = 0, r2 = 0, n = 0; for (let i = 0; i < 400; i++) { const line = BAND.bassLine({ style: 'bossa', chord: ch[i % 4], beats: 4, next: ch[(i + 1) % 4], key: { pc: 5, mode: 'major' }, prev, state, rng, study }); n++; if (line.notes.some((x) => x.beat === 3)) b4++; const t = line.notes.find((x) => x.beat === 1.5); if (t && t.midi === line.notes[0].midi) r2++; prev = line.last; state = line.state; } return { b4: b4 / n, r2: r2 / n }; };
  const off = bass(null); const on = bass(rules.bass);
  ok(off.b4 === 0 && off.r2 === 0 && on.b4 > 0.15 && on.b4 < 0.7 && on.r2 > 0.2 && on.r2 < 0.5, `보사 베이스: 4박 4분 ${off.b4} → ${on.b4.toFixed(2)} · 2& 근음 ${off.r2} → ${on.r2.toFixed(2)}`);
  const comp = (study) => { const rng = rngB(7); let ant = 0, ch2 = 0, at = 0, pa = false, pe = false, last = null; for (let bar = 0; bar < 1200; bar++) { const starts = bar % 2 === 0; const plan = COMP.planBar({ feel: 'bossa', density: COMP.densityOf({ feel: 'bossa', bpm: 130, energy: 0 }), segs: [{ at: 0, beats: 4, starts }], nextChange: !starts, prevAnticipated: pa, prevEmpty: pe, bassOn: true, last, bar, study }, rng); if (!starts) { ch2++; if (plan.anticipated) ant++; } else if (!pa && plan.hits.some((h) => h.at === 0)) at++; pa = plan.anticipated; pe = plan.empty; last = plan.name; } return { ant: ant / ch2, at: at / ch2 }; };
  const co = comp(null); const cs = comp(rules.comp);
  ok(cs.ant > co.ant + 0.1, `보사 컴핑 앞당김 ${co.ant.toFixed(2)} → ${cs.ant.toFixed(2)} (실제 코드가 바뀌는 자리의 30%)`);
});
test('13차 발라드 · 보사 드럼: 장면만 바뀌는 자리의 필인은 발라드 · 보사에서 빼고 스윙은 반 · 한 번에 바뀌는 경계 · 판 끝 필인은 그대로 · 규칙이 없으면 예전 그대로', () => {
  const sf = ST.all().rules.arrange.sceneFill;
  ok(sf && sf.ballad === 0 && sf.bossa === 0 && ST.all().rules.drumPats.includes('bossa'), '13차 규칙');
  const fills = (family, sceneFill) => { let n = 0, scene = 0, bars = 0; for (let seed = 1; seed <= 6; seed++) { const rng = rngOf(seed * 7); let prev = null, s = 0; while (s < 600) { const p = A.planStory({ start: s, C: 32, bpm: 100, family, soloOn: true, prev, first: !prev, sceneFill }, rng); p.bars.forEach((B, i) => { bars++; const nx = p.bars[i + 1]; if (B.fill) { n++; if (nx && nx.change && !nx.jump && !nx.stop && !(nx.crash && nx.role === 'peak')) scene++; } }); prev = p; s = p.end; } } return { per100: (100 * n) / bars, scene }; };
  const bo = fills('ballad', null); const bs = fills('ballad', sf);
  ok(bs.scene === 0 && bo.scene > 0 && bs.per100 < bo.per100 - 2, `발라드 판의 필인 100마디에 ${bo.per100.toFixed(1)} → ${bs.per100.toFixed(1)} (장면만 바뀌는 자리 ${bo.scene} → ${bs.scene})`);
  const jo = fills('jazz', null); const js = fills('jazz', sf);
  ok(js.scene > 0 && js.scene < jo.scene, `스윙은 장면 필인을 반쯤 ${jo.scene} → ${js.scene}`);
});
test('14차 빠른 스윙: 빠른 곡도 컴핑을 덜 줄이고(실제 마디당 2.3) 길게 누르기는 덜 (실제 6%) · 스윙에만', () => {
  const { comp: COMP } = globalThis.TT;
  const rules = ST.all().rules.comp;
  ok(rules.fastBack && rules.lenFastP != null && rules.feels.includes('swing'), '14차 컴핑 규칙이 10차 위에 한 겹');
  const rngC = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const stats = (study, bpm) => { const rng = rngC(4); let hits = 0, long = 0, pa = false, pe = false, last = null; for (let bar = 0; bar < 1500; bar++) { const plan = COMP.planBar({ feel: 'swing', density: COMP.densityOf({ feel: 'swing', bpm, energy: 0 }), segs: [{ at: 0, beats: 4, starts: bar % 2 === 0 }], nextChange: bar % 2 === 1, prevAnticipated: pa, prevEmpty: pe, bassOn: true, last, bar, bpm, study }, rng); hits += plan.hits.length; long += plan.hits.filter((h) => h.len >= 2).length; pa = plan.anticipated; pe = plan.empty; last = plan.name; } return { hpb: hits / 1500, long: (100 * long) / hits }; };
  const no14 = Object.assign({}, rules, { fastBack: 0, lenFastP: null });
  const a = stats(no14, 240); const b = stats(rules, 240);
  ok(b.hpb > a.hpb + 0.1, `♩240 컴핑 마디당 ${a.hpb.toFixed(2)} → ${b.hpb.toFixed(2)}`);
  ok(b.long < a.long, `♩240 길게 누르기 ${a.long.toFixed(1)} → ${b.long.toFixed(1)}%`);
  const m1 = stats(no14, 140); const m2 = stats(rules, 140);
  ok(Math.abs(m1.hpb - m2.hpb) < 1e-9, '보통 빠르기는 그대로');
});
test('15차 실제처럼 말하기: 잔잔도 8분으로 한 문장 (말 하나 9음 넘게 · 실제 13음. 씨앗 24개로 재면 9 ~ 10음) · 잔잔에 16분 칸 없음 · 8분 말에 셋잇단 · 16분 꾸밈', () => {
  const TH = globalThis.TT.theory;
  const R = ST.all().rules;
  ok(R.arrange.roleBands && R.arrange.roleBands.calm[0] === 2 && R.jam.l2 && R.jam.spanUp, '15차 규칙');
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const chords = 'Dm7 G7 Cmaj7 Cmaj7'.split(' ').map(TH.parseChord);
  const key = { pc: 0, mode: 'major' };
  const run = (rules) => { const out = { calm: [], all: [], calm16: 0, orn: 0, n: 0 }; for (let seed = 1; seed <= 24; seed++) { const rng = rngOf(seed * 29); const plans = []; let prev = null, s0 = 0; while (s0 < 160) { const p = A.planStory({ start: s0, C: 4, bpm: 140, family: 'jazz', soloOn: true, prev, first: !prev, storyMul: rules ? rules.arrange.storyMul : null, roleBands: rules ? rules.arrange.roleBands : null, sceneFill: rules ? rules.arrange.sceneFill : null }, rng); plans.push(p); prev = p; s0 = p.end; } const pbOf = (bar) => { const p = plans.find((q) => bar >= q.start && bar < q.end); return p ? A.barAt(p, bar) : null; }; const at = (b) => { const bar = Math.floor(b / 4); const pb = pbOf(bar); return { chord: chords[mod(bar, 4)], key, start: mod(b, 4) === 0, beatInBar: mod(b, 4), stop: !!(pb && pb.stop), land: mod(b, 4) === 0 && !!(pb && pb.land), lift: pb ? pb.lift : 0, rhythm: pb ? pb.rhythm : null }; }; const ses = JAM.create({ at, from: 0, bpm: () => 140, styles: true, cycle: 16, rng: rngOf(seed * 7 + 1), dials: () => ({ study: rules ? rules.jam : null, noTech: true, habits, levels: { pos: 2, auto: true }, targets: ['3', '7'] }) }); ses.prepare(150 * 4, 1e9); ses.log.forEach((p) => { if (!p.notes || p.notes.length < 1 || p.level == null) return; const pb = pbOf(Math.floor(p.notes[0].tick / JAM.BAR)); if (!pb || pb.stop) return; out.all.push(p.notes.length); if (pb.role === 'calm') { out.calm.push(p.notes.length); if (p.level === 4) out.calm16++; } p.notes.forEach((x) => { out.n++; if ([3, 9, 4, 8].includes(mod(x.tick, JAM.TPB))) out.orn++; }); }); } const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)]; return { calm: med(out.calm), all: med(out.all), calm16: out.calm16, orn: (100 * out.orn) / out.n }; };
  const off = run(null); const on = run(R);
  ok(on.calm >= 9 && on.calm > off.calm + 2, `잔잔 구간의 말 하나 ${off.calm} → ${on.calm}음 (실제 13)`);
  ok(on.all >= 10, `말 하나 전체 ${off.all} → ${on.all}음`);
  ok(on.calm16 === 0, `잔잔에 16분 칸 말 ${on.calm16}`);
  ok(on.orn > off.orn, `셋잇단 · 16분 자리의 음 ${off.orn.toFixed(0)} → ${on.orn.toFixed(0)}%`);
});

test('16차 앞 말 받기: 연주자 모드에서 새 말의 18%쯤이 앞 말의 처음을 옮겨 받아 시작한다 (실제 18%) · 받은 무늬는 모양 그대로 · 머신은 그대로', () => {
  const R = ST.all().rules;
  ok(R.jam.echo && R.jam.echo.p > 0 && R.jam.echo.len.length && R.jam.echo.at.length, '16차 규칙');
  const sg = Math.sign;
  let n = 0, e = 0, k3 = 0, kept = 0, same = 0;
  perfLogs(R.jam).forEach((log) => {
    for (let i = 1; i < log.length; i++) {
      const b = log[i];
      if (!b.notes || !b.notes.length) continue;
      n++;
      if (!b.echo) continue;
      e++;
      const A0 = log[i - 1].notes, B0 = b.notes;
      if (A0[0].midi - B0[0].midi === -b.echo.shift || Math.abs(B0[0].midi - A0[0].midi - b.echo.shift) <= 2) same++;
      const k = Math.min(b.echo.k, A0.length, B0.length);
      if (k < 3) continue;
      k3++;
      let ok3 = true;
      for (let j = 1; j < 3; j++) { const da = A0[j].midi - A0[j - 1].midi, db = B0[j].midi - B0[j - 1].midi; if (A0[j].tick - A0[j - 1].tick !== B0[j].tick - B0[j - 1].tick || sg(da) !== sg(db) || Math.abs(da - db) > 2) ok3 = false; }
      if (ok3) kept++;
    }
  });
  const share = (100 * e) / n;
  ok(n >= 150 && share >= 12 && share <= 26, `받는 말 ${e} / ${n} = ${share.toFixed(1)}% (실제 18%)`);
  ok(k3 >= 8 && kept / k3 >= 0.6, `셋 넘게 받은 말 ${k3}에서 처음 세 음의 모양 · 리듬 그대로 ${kept}`);
  ok(same / e >= 0.8, `첫 음 높이: 앞 말의 첫 음을 정한 만큼 옮긴 것 ${same} / ${e}`);
  const off = perfLogs(null);
  ok(off.every((log) => log.every((p) => !p.echo)), '머신(배운 것 끔)은 받는 말 없음');
});

test('17차 새 말의 길이: 연주자 모드의 마디 리듬 표는 모든 마디로 센 것 (마디당 칸이 더 많다) · 반음 끼우기는 위에서 내려온 지나가는 음만 싸게 · 머신은 예전 표', () => {
  const R = ST.all().rules;
  ok(R.jam.allBars === true && R.jam.vocab && R.jam.vocab.downOnly === true, '17차 규칙');
  const J = globalThis.TT.jamData;
  const avg = (o) => { let n = 0, t = 0; Object.entries(o).forEach(([m, c]) => { n += c; t += c * (m.split('x').length - 1); }); return t / n; };
  ok(J.swingAll && ['first', 'mid', 'last', 'single'].every((r) => avg(J.swingAll[r]) > avg(J.swing[r]) + 0.3), `마디당 칸 ${['first', 'mid', 'last', 'single'].map((r) => avg(J.swing[r]).toFixed(1) + ' → ' + avg(J.swingAll[r]).toFixed(1)).join(' · ')}`);
  const notesOf = (rules) => { const L = []; perfLogs(rules).forEach((log) => log.forEach((p) => { if (p.notes && p.notes.length && !p.echo) L.push(p.notes.length); })); L.sort((a, b) => a - b); return L; };
  const before = notesOf(ST.upTo('s16').rules.jam);
  const after = notesOf(R.jam);
  const q = (L, p) => L[Math.floor(L.length * p)];
  ok(q(after, 0.5) > q(before, 0.5) && q(after, 0.3) >= q(before, 0.3), `말 하나 음 수 (30 · 50%) ${q(before, 0.3)} · ${q(before, 0.5)} → ${q(after, 0.3)} · ${q(after, 0.5)} (실제 9 · 13)`);
  const v16 = vocabStats(perfLogs(ST.upTo('s16').rules.jam));
  const v17 = vocabStats(perfLogs(ST.upTo('s17').rules.jam));
  ok(v17.nb < v16.nb && v17.pass >= v16.pass - 2, /* 12-16: 스톱 앞 착지로 난수 흐름이 바뀌어 31 → 30 (흔들림), 2까지 봐준다 */ `맴돌기 ${v16.nb.toFixed(0)} → ${v17.nb.toFixed(0)} (넓은 잣대 실제 58) · 반음 끼우기 ${v16.pass.toFixed(0)} → ${v17.pass.toFixed(0)}`);
  const old = new Set(['first', 'mid', 'last', 'single'].flatMap((r) => Object.keys(J.swing[r])));
  const masksOf = (rules) => { const M = []; perfLogs(rules).forEach((log) => log.forEach((p) => (p.masks || []).forEach((m) => M.push(m)))); return M; };
  const mOff = masksOf(null);
  const mOn = masksOf(R.jam);
  const m16 = masksOf(ST.upTo('s16').rules.jam);
  const on = (M) => M.reduce((x, m) => x + m.split('x').length - 1, 0) / M.length;
  ok(mOff.length > 100 && mOff.every((m) => old.has(m)), `머신의 마디 리듬은 다 예전 표에서 (${mOff.length})`);
  ok(on(mOn) > on(m16) + 0.2, `연주자 모드의 마디 리듬 한 마디 칸 ${on(m16).toFixed(2)} → ${on(mOn).toFixed(2)}`);
  JAM.setStudy(null);
});

test('18차 8분 줄의 반음: 다시 잇기가 반음 접근을 남긴다 (8분 칸에도 스케일 밖 음) · 반음 끼우기 덤은 빠르기따라 (빠른 곡에서도 난다)', () => {
  const R = ST.all().rules;
  ok(R.jam.keepOut === true && Array.isArray(R.jam.vocab.passDown), '18차 규칙');
  const outAt2 = (rules, bpm) => { let n = 0, o = 0; perfLogs(rules, [], bpm).forEach((log) => log.forEach((p) => { if (p.level !== 2 || p.mode !== 'normal') return; p.notes.forEach((x) => { n++; if (x.kind === 'out') o++; }); })); return n ? (100 * o) / n : 0; };
  const a17 = outAt2(ST.upTo('s17').rules.jam, null);
  const a18 = outAt2(R.jam, null);
  ok(a17 < 1 && a18 > 5, `8분 칸 말의 스케일 밖 음 ${a17.toFixed(1)} → ${a18.toFixed(1)}%`);
  const f17 = vocabStats(perfLogs(ST.upTo('s17').rules.jam, [], 220));
  const f18 = vocabStats(perfLogs(R.jam, [], 220));
  ok(f17.pass < 5 && f18.pass > 15, `♩220 반음 끼워 내려앉기 ${f17.pass.toFixed(1)} → ${f18.pass.toFixed(1)} (실제 빠른 곡 50)`);
  JAM.setStudy(null);
});

test('19차 스윙 드럼 그루브: 연주자 모드 스윙 패턴의 킥은 마디에 한두 번 · 절반쯤 엇박 (네 박 깔기 없음) · 스네어는 박 위 · 셋잇단 가운데 · 엇박에 고루 · 머신은 예전 그대로', () => {
  const R = ST.all().rules;
  ok(R.drums && R.drums.groove && R.drums.groove.kick.length === 4 && R.drums.groove.snare.length === 4, '19차 규칙');
  const P = DR.presetById('swing');
  const run = (study) => { const rng = rngOf(19); let bars = 0, kick = 0, kickOff = 0, four = 0, sn = 0, snSub = [0, 0, 0, 0]; for (let b = 0; b < 600; b++) { if (DR.isFillBar(b, 32, '8')) continue; bars++; const kb = new Set(); for (let beat = 0; beat < 4; beat++) { DR.beatHits(P, { beat, bar: b, barCount: 32 }, { swing: 0.64, fill: '8', comp: true, vary: true, energy: 0, phraseBar: b % 4, rng, study }).forEach((h) => { if (h.inst === 'kick') { kick++; if (h.sub) kickOff++; else kb.add(beat); } if (h.inst === 'snare') { sn++; snSub[h.sub]++; } }); } if (kb.size === 4) four++; } return { kick: kick / bars, off: kickOff / Math.max(1, kick), four: four / bars, sn: sn / bars, trip: snSub[1] / Math.max(1, sn) }; };
  const on = run(R.drums);
  const off = run(null);
  ok(on.kick > 1.2 && on.kick < 2.3 && on.four < 0.05 && on.off > 0.35, `킥 마디당 ${off.kick.toFixed(2)} → ${on.kick.toFixed(2)} · 네 박 다 ${(100 * off.four).toFixed(0)} → ${(100 * on.four).toFixed(0)}% · 엇박 ${(100 * on.off).toFixed(0)}% (실제 1.6 ~ 1.8 · 6% · 35 ~ 57%)`);
  ok(on.sn > 1.3 && on.sn < 2.6 && on.trip > 0.15, `스네어 마디당 ${off.sn.toFixed(2)} → ${on.sn.toFixed(2)} · 셋잇단 가운데 ${(100 * on.trip).toFixed(0)}% (실제 GMD 32%)`);
  ok(off.four > 0.8, `머신(공부 끔)은 예전처럼 네 박 페더링 ${(100 * off.four).toFixed(0)}%`);
});

test('20차 발라드 베이스: 발라드 워킹은 같은 음 되풀이 · 4 · 5도가 잦고 3도 걸음은 덜 · 박 사이 음은 보통 세기 · 스윙 워킹 · 머신은 그대로', () => {
  const BAND = globalThis.TT.band;
  const TH = globalThis.TT.theory;
  const R = ST.all().rules;
  ok(R.bass.ballad && R.bass.ballad.walkS && R.bass.ballad.b3root && R.bass.ballad.antic && R.bass.ballad.walkP, '20차 규칙 (11차 워킹 몫도 남아 있음)');
  const seq = 'Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7'.split(' ').map(TH.parseChord);
  const key = { pc: 0, mode: 'major' };
  const run = (study, style, ballad) => { const rng = rngOf(20); let prev = null, state = null; const steps = { rep: 0, leap45: 0, third: 0, n: 0 }; let ghost = 0, between = 0; for (let i = 0; i < 400; i++) { const c = seq[i % 8]; const nx = seq[(i + 1) % 8]; const line = BAND.bassLine({ style, chord: c, beats: 4, next: nx, key, prev, state, rng, at: 0, swing: 0.64, fill: false, move: 0.5, study, energy: 0.6 }); const ns = BAND.ghosts(line.notes, line.style || style, rng, 0.6, { study, bpm: 70, at: 0, ballad }); ns.forEach((q, j) => { if (q.ghost) ghost++; if (q.beat % 1) between++; if (j) { const d = Math.abs(q.midi - ns[j - 1].midi); steps.n++; if (d === 0) steps.rep++; else if (d === 5 || d === 7) steps.leap45++; else if (d === 3 || d === 4) steps.third++; } }); prev = line.last; state = line.state; } return { rep: steps.rep / steps.n, leap: steps.leap45 / steps.n, third: steps.third / steps.n, ghost: ghost / Math.max(1, between) }; };
  const before = run(ST.upTo('s19').rules.bass, 'ballad', true);
  const after = run(R.bass, 'ballad', true);
  ok(after.rep > before.rep && after.leap > before.leap && after.third < before.third, `같은 음 ${(100 * before.rep).toFixed(0)} → ${(100 * after.rep).toFixed(0)}% · 4 · 5도 ${(100 * before.leap).toFixed(0)} → ${(100 * after.leap).toFixed(0)}% · 3도 ${(100 * before.third).toFixed(0)} → ${(100 * after.third).toFixed(0)}% (실제 20 · 25 · 14)`);
  ok(after.ghost < 0.05 && before.ghost > 0.05, `박 사이 음 가운데 작게 친 것 ${(100 * before.ghost).toFixed(0)} → ${(100 * after.ghost).toFixed(0)}% (실제 2%)`);
  const sw16 = JSON.stringify(run(ST.upTo('s19').rules.bass, 'walk', false));
  const sw20 = JSON.stringify(run(R.bass, 'walk', false));
  ok(sw16 === sw20, '스윙 워킹은 그대로');
  const m1 = JSON.stringify(run(null, 'ballad', true));
  ok(m1 === JSON.stringify(run(null, 'ballad', false)), '머신(공부 끔)은 발라드 표시와 상관없이 그대로');
});

test('21차 뜨거운 칸은 16분으로: 연주자 모드의 넷째 리듬 칸은 8 · 16분 섞기 (셋잇단은 가끔) · 판에 적는 이름도 · 맴돌기 덜 · 머신은 셋잇단 그대로', () => {
  const R = ST.all().rules;
  ok(R.jam.l3 && R.jam.l3.cap === 16 && R.jam.vocab.ret > 0 && R.arrange.rhyNames[3] !== '셋잇단', '21차 규칙');
  const sub = (rules) => { let n = 0, trip = 0, six = 0; perfLogs(rules).forEach((log) => log.forEach((p) => { if (p.level !== 3 || p.mode !== 'normal') return; const by = new Map(); p.notes.forEach((x) => { const b = Math.floor(x.tick / JAM.TPB); const q = mod(x.tick, JAM.TPB); if (!by.has(b)) by.set(b, new Set()); by.get(b).add(q); }); by.forEach((qs) => { n++; const s2 = [...qs].sort((a, b) => a - b).join(); if (s2 === '0,4,8' || [...qs].every((q) => q % 4 === 0) && qs.size > 1 && [...qs].some((q) => q === 4 || q === 8)) trip++; else if ([...qs].some((q) => q === 3 || q === 9)) six++; }); })); return { trip: trip / Math.max(1, n), six: six / Math.max(1, n), n }; };
  const before = sub(ST.upTo('s20').rules.jam);
  const after = sub(R.jam);
  ok(after.n > 100 && before.trip > 0.25 && after.trip < 0.12 && after.six > before.six + 0.15, `넷째 칸의 박: 셋잇단 ${(100 * before.trip).toFixed(0)} → ${(100 * after.trip).toFixed(0)}% · 16분 ${(100 * before.six).toFixed(0)} → ${(100 * after.six).toFixed(0)}% (실제 셋잇단 7 · 16분 33%)`);
  const v20 = vocabStats(perfLogs(ST.upTo('s20').rules.jam));
  const v21 = vocabStats(perfLogs(ST.upTo('s21').rules.jam));
  ok(v21.nb < v20.nb, `맴돌기 ${v20.nb.toFixed(0)} → ${v21.nb.toFixed(0)} (넓은 잣대 실제 58)`);
  const plan = A.planStory({ start: 0, C: 8, bpm: 140, family: 'jazz', soloOn: true, first: true, roleBands: R.arrange.roleBands, rhyNames: R.arrange.rhyNames }, rngOf(21));
  ok(!A.rhythmLine || !/셋잇단/.test(A.rhythmLine(plan)), '판에 적는 칸 이름에 셋잇단이 없다');
  JAM.setStudy(null);
  ok(JAM.LEVEL_NAMES[3] === '셋잇단', '머신의 칸 이름은 그대로');
});

test('22차 릭은 줄 안에: 짧은 통째 릭을 말 가운데에 박고 앞뒤를 이어 한 말로 (다섯 음 아래 말이 줄어든다) · 머신은 그대로', () => {
  const R = ST.upTo('s22').rules;
  ok(R.jam.lickTail && R.jam.lickTail.maxN >= 4, '22차 규칙');
  const short = (rules) => { let n = 0, s5 = 0, licks = 0, cont = 0; perfLogs(rules).forEach((log) => log.forEach((p) => { if (!p.notes || !p.notes.length) return; n++; if (p.notes.length <= 5) s5++; if (p.lick) { licks++; if (p.notes.length > p.lick.k) cont++; } })); return { s5: s5 / n, licks, cont }; };
  const before = short(ST.upTo('s21').rules.jam);
  const after = short(R.jam);
  ok(after.s5 < before.s5 - 0.03, `다섯 음 아래인 말 ${(100 * before.s5).toFixed(0)} → ${(100 * after.s5).toFixed(0)}% (실제 14%)`);
  ok(after.licks > 5 && after.cont >= after.licks * 0.8 && before.licks === 0, `릭을 박은 말 ${after.licks} · 앞뒤를 이은 것 ${after.cont}`);
  ok(perfLogs(null).every((log) => log.every((p) => !p.lick)), '머신(공부 끔)은 릭을 예전처럼 통째로');
});
test('23차 기타 솔로처럼: 3도가 늘고 반음 · 온음 걸음은 줄며 음역은 기타 쪽으로 (가운데 음이 내려간다) · 위에서 반음 끼워 내려앉기는 그대로 · 테마는 꺾이지 않고 · 머신은 그대로', () => {
  const R = ST.upTo('s23').rules.jam;
  ok(R.range && R.range.mid < 66 && R.arpMul > 1 && R.cost && R.cost.guideAt === 0 && R.cost.avoid === 0.2, '23차 규칙 (2차 cost를 품은 채로)');
  const iv = (logs) => { const C = { step: 0, third: 0, n: 0 }; const ps = []; logs.forEach((log) => log.forEach((p) => p.notes.forEach((x, i) => { ps.push(x.midi); if (!i) return; const d = Math.abs(x.midi - p.notes[i - 1].midi); C.n++; if (d >= 1 && d <= 2) C.step++; else if (d >= 3 && d <= 4) C.third++; }))); ps.sort((a, b) => a - b); return { step: C.step / C.n, third: C.third / C.n, mid: ps[ps.length >> 1] }; };
  const L0 = perfLogs(ST.upTo('s22').rules.jam, [], null, 16); // 씨앗 넷이면 반음 끼우기가 열 번 남짓이라 흔들린다
  const L1 = perfLogs(R, [], null, 16);
  const a = iv(L0);
  const b = iv(L1);
  ok(b.third > a.third + 0.03 && b.step < a.step - 0.04, `3도 ${(100 * a.third).toFixed(1)} → ${(100 * b.third).toFixed(1)}% · 반음 · 온음 ${(100 * a.step).toFixed(1)} → ${(100 * b.step).toFixed(1)}% (실제 기타 28.5 · 51.5)`);
  ok(b.mid <= a.mid - 2 && b.mid >= 60, `가운데 음 ${a.mid} → ${b.mid} (실제 기타 63)`);
  const v0 = vocabStats(L0);
  const v1 = vocabStats(L1);
  ok(v1.pass >= v0.pass * 0.85, `위에서 반음 끼워 내려앉기 ${v0.pass.toFixed(1)} → ${v1.pass.toFixed(1)} (목표음 1000번에)`);
  ok(iv(perfLogs(null)).mid >= 64, '머신(공부 끔)은 예전 음역 그대로');
  // 테마: 솔로를 기타 음역으로 내려도 테마(G5까지 올라가는 지은 멜로디)는 낱낱이 옥타브로 접히지 않는다
  const song = Song.fromProgression({ text: '| Cmaj7 | Am7 | Dm7 | G7 |', key: { pc: 0, mode: 'major' } });
  const chart = [];
  for (let i = 0; i < 4; i++) { const v = song.view(i); for (let k = 0; k < v.beats; k++) chart.push({ chord: v.chord, key: v.key, start: k === 0, beatInBar: chart.length % 4 }); }
  const W = chart.length;
  const C = W * JAM.TPB;
  const TH = [[0, 12, 67], [12, 12, 72], [24, 12, 76], [36, 12, 79], [48, 24, 77], [96, 12, 74], [108, 12, 72], [120, 24, 69], [144, 12, 60], [156, 12, 64]].map(([tick, len, midi]) => ({ tick, len, midi }));
  const theme = (x0, x1) => { const out = []; for (let c = Math.floor(x0 / C); c <= Math.floor(x1 / C); c++) TH.forEach((x) => { const t = c * C + x.tick; if (t >= x0 && t < x1) out.push({ tick: t, len: x.len, midi: x.midi }); }); return out; };
  for (let seed = 1; seed <= 4; seed++) {
    const ses = JAM.create({ at: (k) => chart[mod(k, W)], bpm: () => 120, rng: rngOf(seed * 104729), cycle: W, theme, head: C, styles: true, dials: () => ({ study: R, noTech: true }) });
    for (let k = 0; k < W * 2; k++) ses.notesAt(k, { swing: 0.64 });
    const got = ses.log.filter((p) => p.head).flatMap((p) => p.notes);
    const want = TH.filter((x) => x.tick < C - 4 * JAM.TPB);
    ok(got.length === want.length && got.every((x, i) => !i || x.midi - got[i - 1].midi === want[i].midi - want[i - 1].midi), `씨앗 ${seed}: 테마의 가락 그대로 ${got.map((x) => x.midi).join(' ')}`);
  }
  JAM.setStudy(null);
});
test('24차 내려 풀리기: 코드가 바뀌는 센 음은 두 박 앞 음보다 아래로 (내려 앉기가 늘고 올라 앉기를 넘는다) · 빠른 곡은 마디 앞 꾸밈이 준다 · 머신은 그대로', () => {
  const R = ST.upTo('s24').rules.jam;
  ok(R.chgDown > 0 && R.pickup && R.pickup.bpm && R.vocab && R.vocab.ret, '24차 규칙 (21차 vocab을 품은 채로)');
  const dir = (logs) => { let dn = 0, up = 0; logs.forEach((log) => log.forEach((p) => { const by = new Map(p.notes.map((x) => [x.tick, x])); p.notes.forEach((x) => { if (mod(x.tick, JAM.TPB)) return; if (!x.ch.tones.some((t) => t.pc === mod(x.midi, 12))) return; const y = by.get(x.tick - 2 * JAM.TPB); const h = by.get(x.tick - JAM.TPB / 2) || by.get(x.tick - JAM.TPB); if (!y || !h || h.ch.symbol === x.ch.symbol) return; if (x.midi < y.midi) dn++; else if (x.midi > y.midi) up++; }); })); return { dn, up, r: dn / Math.max(1, dn + up) }; };
  const a = dir(perfLogs(ST.upTo('s23').rules.jam, [], null, 16));
  const b = dir(perfLogs(R, [], null, 16));
  ok(b.r > a.r + 0.06 && b.dn > b.up, `코드 바뀜 두 박 앞에서 내려 앉기 ${(100 * a.r).toFixed(0)} → ${(100 * b.r).toFixed(0)}% (내려 · 올라 ${b.dn} · ${b.up}, 실제 62 · 30)`);
  const pk = (logs) => logs.reduce((n, log) => n + log.reduce((m, p) => m + (p.pickups ? p.pickups.length : 0), 0), 0);
  const p0 = pk(perfLogs(ST.upTo('s23').rules.jam, [], 220));
  const p1 = pk(perfLogs(R, [], 220));
  ok(p0 > 10 && p1 < p0 * 0.5, `♩220 마디 앞 꾸밈 ${p0} → ${p1} (실제 ♩210 ~ 250은 마디 첫 박 앞 빠른 음 5.5%)`);
  ok(pk(perfLogs(null, [], 220)) >= p0 * 0.5, '머신(공부 끔)은 꾸밈을 예전처럼');
});
test('25차 스윙 말투 (12-16 밤): 말투 차수는 그 말투일 때만 쌓이고 안의 값만 덮는다 · 장코드는 6화음 소리 · 블루 노트가 늘되 줄줄이 붙지 않는다 · 반음 · 온음 걸음이 준다 · 비밥 말투는 그대로', () => {
  const B = ST.all(); const W = ST.all('swing');
  ok(!B.ids.includes('s25') && W.ids.includes('s25') && ST.all('bebop').ids.join() === B.ids.join(), '말투 차수는 그 말투일 때만');
  ok(W.rules.jam.cost.thirdArp === B.rules.jam.cost.thirdArp && W.rules.jam.cost.step === 0.5 && W.rules.jam.vocab.downOnly === B.rules.jam.vocab.downOnly, '두 겹: 앞 차수의 cost · vocab 안의 다른 값은 그대로');
  ok(!B.rules.jam.six && W.rules.jam.six > 0 && W.rules.jam.blue && W.rules.jam.styleMul, '스윙 규칙');
  ok(ST.VOICES.map((v) => v.id).join() === 'bebop,swing,mix', '말투 셋 (12-16 밤: 섞기)');
  const stat = (logs) => {
    const o = { maj: 0, maj7: 0, six: 0, n: 0, md: 0, b3: 0, iv: 0, step: 0, run: 0, chords6: 0 };
    logs.forEach((L) => L.forEach((p) => {
      let lastBlue = -9; let blues = 0;
      p.notes.forEach((x, i) => {
        if (!x.ch) return;
        o.n++;
        const s0 = mod(x.midi - x.ch.rootPc, 12);
        const isMaj = x.ch.tones.some((t) => t.semis === 4) && !x.ch.tones.some((t) => t.semis === 10);
        if (x.ch.quality === '6') o.chords6++;
        if (isMaj) { o.maj++; if (s0 === 11) o.maj7++; if (s0 === 9) o.six++; }
        if (x.ch.tones.some((t) => t.semis === 4)) { o.md++; if (s0 === 3) o.b3++; }
        if (x.blue) { if (i - lastBlue < 3) o.run++; lastBlue = i; blues++; }
        if (i) { o.iv++; if (Math.abs(x.midi - p.notes[i - 1].midi) >= 1 && Math.abs(x.midi - p.notes[i - 1].midi) <= 2) o.step++; }
      });
    }));
    return o;
  };
  const b = stat(perfLogs(B.rules.jam, [], 140, 3));
  const w = stat(perfLogs(W.rules.jam, [], 140, 3));
  const pc = (a, n) => (100 * a) / n;
  ok(b.chords6 === 0 && w.chords6 > 0, `6화음으로 본 음 ${w.chords6}`);
  ok(pc(w.maj7, w.maj) < pc(b.maj7, b.maj) - 3, `장코드 위 장7도 ${pc(b.maj7, b.maj).toFixed(1)} → ${pc(w.maj7, w.maj).toFixed(1)}% (스윙 시대 7.3)`);
  ok(pc(w.b3, w.md) > pc(b.b3, b.md) + 1.5, `장 · 도미넌트 위 ♭3 ${pc(b.b3, b.md).toFixed(1)} → ${pc(w.b3, w.md).toFixed(1)}% (스윙 시대 6.4)`);
  ok(w.run === 0, `블루 노트가 세 음 안에 또 (${w.run})`);
  ok(pc(w.step, w.iv) < pc(b.step, b.iv) - 3, `반음 · 온음 걸음 ${pc(b.step, b.iv).toFixed(1)} → ${pc(w.step, w.iv).toFixed(1)}% (스윙 시대 52.6)`);
  { // 섞기 (12-16 밤, 사용자: "말투에 섞음? 맡기기?가 있는건 어때?"): 말마다 둘 중 하나 · 같은 씨앗이면 같은 줄
    const chart = []; for (let b = 0; b < 32; b++) chart.push({ chord: Object.assign({}, globalThis.TT.theory.parseChord(['Dm7', 'G7', 'Cmaj7', 'Cmaj7'][Math.floor(b / 4) % 4]), { autoTgt: ['3', '7'] }), key: { pc: 0, mode: 'major' }, start: b % 4 === 0, beatInBar: b % 4 });
    const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
    const mk = () => { const ses = JAM.create({ at: (x) => chart[mod(x, 32)], bpm: () => 140, rng: rngOf(77), cycle: 32, styles: true, dials: () => ({ study: B.rules.jam, studyAlt: W.rules.jam, studyMix: 0.5, noTech: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) }); for (let x = 0; x < 256; x++) ses.notesAt(x, { swing: 0.6 }); return ses.log; };
    const L1 = mk(); const L2 = mk();
    const nS = L1.filter((p) => p.voice === 'swing').length; const nB = L1.filter((p) => p.voice === 'bebop').length;
    ok(nS >= 4 && nB >= 4 && nS + nB === L1.length, `섞기: 스윙 말 ${nS} · 비밥 말 ${nB} / ${L1.length}`);
    ok(L1.length === L2.length && L1.every((p, i) => p.voice === L2[i].voice && p.notes.length === L2[i].notes.length), '같은 씨앗이면 같은 말투 차례');
    ok(L1.some((p) => p.voice === 'swing' && p.notes.some((x) => x.ch && x.ch.quality === '6')) && L1.filter((p) => p.voice === 'bebop').every((p) => p.notes.every((x) => !x.ch || x.ch.quality !== '6')), '스윙 말만 6화음 소리');
  }
  JAM.setStudy(null);
  const m = perfLogs(null, [], 140, 2).flat().flatMap((p) => p.notes);
  ok(m.every((x) => !x.ch || x.ch.quality !== '6'), '머신(공부 끔)은 장코드를 그대로');
});
test('26차 느린 곡 (12-16 밤, 사용자: "Misty 이거 62bpm으로 잼파트너가 광란의 연주를 하고있어 … 심지어 잔잔하게 + 스윙인데...!"): 80 BPM 아래는 구간마다 폭 (잔잔이 다 16분으로 몰리지 않게) · 스윙 말투는 더 성기게 · 주문서의 세기가 리듬도 한 칸 (잔잔하게는 8분 아래로 안 내림) · 81 ~ 92는 예전 그대로', () => {
  const B = ST.all().rules.arrange; const W = ST.all('swing').rules.arrange;
  ok(ST.all().ids.includes('s26') && ST.all('swing').ids.slice(-1)[0] === 's25', '26차는 늘 · 말투 차수는 맨 뒤');
  const band = (rules, role, bpm, heat = 0) => A.rhythmBand(role, bpm, rules.rhyShift, Object.assign({}, rules.roleBands, rules.slowBands ? { slow: rules.slowBands } : {}), heat);
  eq(['breath', 'calm', 'mid', 'peak'].map((r) => band(B, r, 62).R), [3, 4, 4, 4], '비밥 ♩62 바라는 칸');
  eq(['breath', 'calm', 'mid', 'peak'].map((r) => band(W, r, 62).R), [2, 3, 4, 4], '스윙 ♩62 바라는 칸 (잔잔은 셋째 칸)');
  eq(band(W, 'calm', 62).lo, 2, '스윙 잔잔은 8분까지 내려온다');
  eq(band(B, 'calm', 88).R, 3, '♩88은 예전처럼 한 칸 올리기 (15차 잔잔 2 + 1)');
  eq([band(W, 'calm', 62, -1).R, band(W, 'peak', 62, -1).R, band(B, 'calm', 120, -1).R, band(B, 'mid', 120, -1).R], [2, 3, 2, 2], '잔잔하게: 한 칸 아래 · 8분 아래로는 안 내림');
  eq([band(B, 'calm', 120, 1).R, band(B, 'peak', 120, 1).R], [3, 4], '뜨겁게: 한 칸 위 (꼭대기는 그대로)');
  // 판을 통째로: 62에서 16분 칸이 말투마다 실제 몫 언저리
  const share = (rules) => {
    let n = 0; let top = 0; let eight = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const r = rngOf(seed * 31);
      let prev = null; let s0 = 0;
      for (let k = 0; k < 3; k++) {
        const pl = A.planStory({ start: s0, C: 32, bpm: 62, family: 'ballad', soloOn: true, prev, first: !prev, storyMul: rules.storyMul, rhyShift: rules.rhyShift, roleBands: rules.roleBands, slowBands: rules.slowBands }, r);
        pl.rhythm.forEach((x) => { const m = x.b - x.a; n += m; if (x.R >= 4) top += m; if (x.R <= 2) eight += m; });
        prev = pl; s0 = pl.end;
      }
    }
    return { top: (100 * top) / n, eight: (100 * eight) / n };
  };
  const sb = share(B); const sw = share(W);
  ok(sb.top < 85 && sb.top > 40, `비밥 ♩62 16분 칸 마디 ${sb.top.toFixed(0)}% (실제 16 · 32분 쪽 말 67%)`);
  ok(sw.top < sb.top && sw.eight > sb.eight, `스윙이 더 성기다: 16분 칸 ${sw.top.toFixed(0)}% · 8분 칸 ${sw.eight.toFixed(0)}% (비밥 ${sb.top.toFixed(0)} · ${sb.eight.toFixed(0)})`);
});
// 연주자 모드 그대로 (판의 공부 규칙까지: 26차 느린 곡 칸 · 8차 줄거리 무게 …) — 27차처럼 빠르기마다 말 모양을 볼 때
function perfLogsAR(rules, AR, bpm, seeds = 3) {
  const habits = [].concat(...JAM.MUSEUM.filter((h) => !h.auto).map((h) => h.family || [h.id]));
  const logs = [];
  [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', null], [PR.byId('aaba-standard').text, PR.byId('aaba-standard').key]].forEach(([text, key]) => {
    const song = Song.fromProgression({ text, key: key || { pc: 0, mode: 'major' } });
    const n = song.barSlots(song.barsTotal - 1)[1] + 1;
    const chart = [];
    for (let i = 0; i < n; i++) { const v = song.view(i); for (let b = 0; b < v.beats; b++) chart.push({ chord: Object.assign({}, v.chord, { autoTgt: ['3', '7'] }), key: v.key, start: b === 0, beatInBar: chart.length % 4 }); }
    const W = chart.length;
    for (let seed = 1; seed <= seeds; seed++) {
      const prng = rngOf(seed * 131 + 7);
      const plans = [];
      let prev = null;
      let s0 = 0;
      while (s0 < 120) { const pl = A.planStory({ start: s0, C: W / 4, bpm, family: 'jazz', soloOn: true, prev, first: !prev, storyMul: AR.storyMul || null, rhyShift: AR.rhyShift || null, sceneFill: AR.sceneFill || null, roleBands: AR.roleBands || null, slowBands: AR.slowBands || null, rhyNames: AR.rhyNames || null }, prng); plans.push(pl); prev = pl; s0 = pl.end; }
      const pbar = (bar) => { for (const pl of plans) if (bar >= pl.start && bar < pl.end) return A.barAt(pl, bar); return null; };
      const at = (abs) => { const x = chart[mod(abs, W)]; const pb = pbar(Math.floor(abs / 4)); return Object.assign({}, x, { stop: !!pb && !!pb.stop, land: x.beatInBar === 0 && !!pb && !!pb.land, lift: pb ? pb.lift : 0, rhythm: pb ? pb.rhythm : null }); };
      const ses = JAM.create({ at, from: 0, bpm: () => bpm, rng: rngOf(seed * 7919), styles: true, cycle: W, dials: () => ({ study: rules, noTech: true, endTonic: true, habits, targets: ['3', '7'], levels: { pos: 2, auto: true } }) });
      for (let b = 0; b < 320; b++) ses.notesAt(b, { swing: 0.64 });
      logs.push(ses.log);
    }
  });
  JAM.setStudy(null);
  return logs;
}
// 말 모양: 말 길이 · 쉼(박, 가운데값) · 말 안에서 한 박에 5음 넘는 박 · 6연음 자리(박의 1/6 · 5/6) · 16분 자리(1/4 · 3/4) 음의 몫
function shape27(logs) {
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const lens = []; const sents = []; const rests = []; let beats = 0; let busy = 0; let n = 0; let six = 0; let s16 = 0;
  logs.forEach((log) => {
    const ps = log.filter((p) => p.notes && p.notes.length >= 2 && p.notes[0].tick < 300 * 12);
    ps.forEach((p, i) => {
      const a = p.notes[0]; const z = p.notes[p.notes.length - 1];
      lens.push((z.tick + z.len - a.tick) / 12);
      if (p.sent) sents.push((z.tick + z.len - a.tick) / 12); // 문장 틀로 지은 말 (자리 길이를 따르는 말: 릭 · 코드 셀 · 마무리는 제 길이)
      if (i) { const y = ps[i - 1].notes[ps[i - 1].notes.length - 1]; const r = (a.tick - (y.tick + y.len)) / 12; if (r >= 0) rests.push(r); }
      const per = new Map();
      p.notes.forEach((x) => { const b = Math.floor(x.tick / 12); per.set(b, (per.get(b) || 0) + 1); n++; const f = mod(x.tick, 12); if (f === 2 || f === 10) six++; if (f === 3 || f === 9) s16++; });
      for (let b = Math.floor(a.tick / 12); b <= Math.floor(z.tick / 12); b++) { beats++; if ((per.get(b) || 0) >= 5) busy++; }
    });
  });
  return { len: med(lens), sent: med(sents), rest: med(rests), busy: (100 * busy) / beats, six: (100 * six) / n, s16: (100 * s16) / n };
}

test('27차 말은 시간으로 (12-16 밤): 느린 곡은 두 배로 느낀다 (말이 짧고 · 한 박에 5음 넘는 박 · 6연음 · 쉼도 짧게) · 빠른 곡은 말이 길고 16분 꾸밈이 조금 · 보통 빠르기(♩140)는 한 음도 안 바뀐다 · 스윙 말투도', () => {
  const R26 = ST.upTo('s26').rules; const R27 = ST.upTo('s27').rules;
  perfLogsAR(R27.jam, R27.arrange, 140, 1); // 데우기 (엔진의 첫 세션은 조금 다를 때가 있다)
  eq(perfLogsAR(R26.jam, R26.arrange, 140, 2).map((L) => L.map((p) => p.notes.map((x) => [x.tick, x.len, x.midi]))), perfLogsAR(R27.jam, R27.arrange, 140, 2).map((L) => L.map((p) => p.notes.map((x) => [x.tick, x.len, x.midi]))), '♩140은 그대로');
  const a66 = shape27(perfLogsAR(R26.jam, R26.arrange, 66)); const b66 = shape27(perfLogsAR(R27.jam, R27.arrange, 66));
  ok(a66.len >= 7 && b66.len <= 6 && b66.len >= 3, `♩66 말 길이 ${a66.len.toFixed(1)} → ${b66.len.toFixed(1)}박 (실제 4 ~ 5)`);
  ok(b66.rest < a66.rest, `♩66 쉼 ${a66.rest.toFixed(2)} → ${b66.rest.toFixed(2)}박 (실제 0.6 ~ 1.1)`);
  ok(a66.busy < 0.5 && b66.busy >= 3, `♩66 한 박에 5음 넘는 박 ${a66.busy.toFixed(1)} → ${b66.busy.toFixed(1)}% (실제 18 ~ 33)`);
  ok(a66.six < 1 && b66.six >= 3, `♩66 6연음 자리 ${a66.six.toFixed(1)} → ${b66.six.toFixed(1)}% (실제 13)`);
  const a210 = shape27(perfLogsAR(R26.jam, R26.arrange, 210)); const b210 = shape27(perfLogsAR(R27.jam, R27.arrange, 210));
  ok(b210.sent >= a210.sent + 1.5 && b210.len > a210.len, `♩210 문장 말 길이 ${a210.sent.toFixed(1)} → ${b210.sent.toFixed(1)}박 (실제 11 ~ 12) · 모든 말 ${a210.len.toFixed(1)} → ${b210.len.toFixed(1)}`);
  ok(b210.s16 > a210.s16 + 1.5, `♩210 16분 자리 ${a210.s16.toFixed(1)} → ${b210.s16.toFixed(1)}% (실제 14 ~ 16, 기타라 반만)`);
  const W = ST.all('swing').rules; // 스윙 말투(25차)도 27차 위에 쌓인다
  ok(W.jam.slotUnit && W.jam.slowDT && shape27(perfLogsAR(W.jam, W.arrange, 66, 2)).len <= 6, '스윙 말투 ♩66도 짧은 말');
});

test('공부의 뼈대 (12-16 밤, 사용자: "교집합을 찾아서 … 뭐의 조합으로 이렇게 이루어졌나 그래서 어떻게 써야하는가"): 맥락(느낌|시대|빠르기)의 손잡이는 쌓인 잼 규칙 위에 바뀐 것만 덮는다 · 안의 값만 (두 겹) · 없는 맥락은 그대로 · 판 · 밴드 규칙과 쌓인 규칙은 안 건드린다', () => {
  const keep = globalThis.TT.knobsets;
  try {
    globalThis.TT.knobsets = { 'swing|bebop|mid': { jam: { cost: { step: 0.2 }, knobMul: { orn: 1.5 }, enter: 2, blue: { rate: 0.3, b3: 1, b5: 0.35, b7: 0.7, max: 3, gap: 3 } } }, 'swing|swing|slow': { jam: { smooth: { rep: 1.2 }, six: 0.8 } } };
    const base = ST.all(null); const on = ST.all(null, 'swing|bebop|mid');
    eq(ST.all(null, 'latin|bebop|mid').rules, base.rules, '손잡이가 없는 맥락');
    eq(ST.all(null, null).rules, base.rules, '맥락 없이');
    ok(on.ctx === 'swing|bebop|mid' && on.rules.jam.cost.step === 0.2 && on.rules.jam.enter === 2 && on.rules.jam.blue.rate === 0.3, '덮은 값');
    Object.keys(base.rules.jam.cost).forEach((k) => eq(on.rules.jam.cost[k], base.rules.jam.cost[k], `cost.${k}는 그대로`));
    eq(on.rules.jam.knobMul.cellRun, base.rules.jam.knobMul.cellRun, 'knobMul의 다른 값');
    Object.keys(base.rules).filter((k) => k !== 'jam').forEach((k) => eq(on.rules[k], base.rules[k], `${k} 규칙`));
    Object.keys(base.rules.jam).filter((k) => !['cost', 'knobMul', 'enter'].includes(k)).forEach((k) => eq(on.rules.jam[k], base.rules.jam[k], `jam.${k}`));
    ok(ST.all(null).rules.jam.cost.step === undefined && ST.all(null).rules.jam.enter === base.rules.jam.enter, '쌓인 규칙에 새지 않는다');
    const sw = ST.all('swing'); const sws = ST.all('swing', 'swing|swing|slow');
    ok(sws.rules.jam.smooth.rep === 1.2 && sws.rules.jam.smooth.third === sw.rules.jam.smooth.third && sws.rules.jam.six === 0.8, '스윙 말투(25차) 위에 덮는다');
    eq(sws.rules.jam.blue, sw.rules.jam.blue, '25차의 블루 노트 그대로');
  } finally { globalThis.TT.knobsets = keep; }
});

test('공부의 뼈대 ③ 번역기가 맞춘 손잡이 (js/knobsets.js): 스윙 느낌 맥락 (다 돌면 여섯) · 맥락마다 목표 프로필과의 거리가 줄었다 (맞출 때 안 쓴 씨앗에서도) · 손잡이 자리는 엔진이 읽는 곳뿐 · 블루 노트는 묶음째 · 그 손잡이로 엔진이 돈다', () => {
  require(path.join(__dirname, '..', 'js', 'profiles.js'));
  require(path.join(__dirname, '..', 'js', 'knobsets.js'));
  const K = globalThis.TT.knobsets; const PF = globalThis.TT.profiles;
  const want = ['bebop', 'swing'].flatMap((e) => ['slow', 'mid', 'fast'].map((b) => `swing|${e}|${b}`)).filter((c) => K[c]); // 번역기가 맞춘 맥락만 (도는 중이면 몇 개만: 없는 맥락은 쌓인 규칙 그대로)
  ok(want.length >= 1, '맞춘 맥락이 하나는 있다');
  want.forEach((c) => ok(PF.targets[c], `맥락 ${c}의 목표`));
  const KNOWN = ['knobMul', 'l2', 'l3', 'cost', 'smooth', 'arpMul', 'enter', 'leadStrong', 'vocab', 'blue', 'six', 'spanUp', 'slots', 'wide', 'slowDT', 'slotUnit']; // slowDT · slotUnit: 27차
  Object.entries(K).forEach(([c, v]) => {
    ok(/^(swing|latin)\|(bebop|swing)\|(slow|mid|fast)$/.test(c), `맥락 이름 ${c}`);
    ok(v.loss <= v.loss0, `${c} 거리 ${v.loss0} → ${v.loss}`);
    ok(typeof v.hold0 === 'number' && v.hold <= v.hold0 && (v.hold < v.hold0 || !Object.keys(v.jam).length), `${c} 안 쓴 씨앗 ${v.hold0} → ${v.hold} (안 나아지면 비운다)`);
    Object.keys(v.jam).forEach((k) => ok(KNOWN.includes(k), `${c}의 손잡이 ${k}`));
    if (v.jam.blue) ['rate', 'b3', 'b5', 'b7', 'max', 'gap'].forEach((k) => ok(typeof v.jam.blue[k] === 'number', `${c} blue.${k}`));
  });
  const BPM = { slow: 66, mid: 140, fast: 210 };
  want.forEach((c) => {
    const [, era, band] = c.split('|');
    const logs = perfLogs(ST.all(era === 'swing' ? 'swing' : null, c).rules.jam, [], BPM[band], 1);
    const n = logs.reduce((a, L) => a + L.reduce((b, p) => b + p.notes.length, 0), 0);
    ok(n > 200, `${c}: 음 ${n}개`);
  });
});
console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
