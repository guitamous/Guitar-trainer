// Groove MIDI Dataset → 드럼(js/drums.js)이 쓰는 박자감 표: 실제 드러머가 악기마다 · 마디 안 자리마다 박보다 얼마나 앞 · 뒤에서 치고, 얼마나 세게 치는지
//  - 드러머 10명이 메트로놈에 맞춰 전자 드럼(Roland TD-11)으로 친 연주. 그루브(beat)만 세고 필인(fill)은 뺀다. 4/4만
//  - 스타일 묶음: swing(재즈 중 스윙으로 친 것) · shuffle(셔플) · rock(록 · 팝) · funk · bossa(브라질 계열 라틴)
//  - 자리: 마디 안 16칸 (박 × 16분 칸). 스윙은 칸 2가 그 연주의 스윙 8분 자리 (연주마다 잰 스윙 비율), 칸 1 · 3은 그 사이
//  - 칸마다 [음 수, 박보다 늦은 ms 평균, 그 퍼짐(ms), 세기 평균(0~1), 세기 퍼짐]. 45ms 넘게 벗어난 음(꾸밈 · 플램)은 평균에서 뺀다
//  - ms는 그 묶음의 모든 음 평균을 0으로 맞춘 값: 드러머들은 메트로놈보다 다 같이 8ms쯤 앞에서 쳤는데, 앱의 베이스 · 컴핑은 박 위에 있으니
//    악기끼리 · 자리끼리의 차이만 남긴다 (박을 지키는 하이햇 · 라이드가 대략 0)
//  - 스윙 묶음은 칸 0 · 1 · 2만 (칸 3은 다음 박을 일찍 친 음이 섞여서 뺀다). 평균이 25ms 넘게 벗어난 칸도 섞인 것으로 보고 뺀다
//  - 스윙 비율이 빠르기에 따라 어떻게 달라지는지도 적어 둔다 (앱은 아직 안 쓴다: 사용자가 정할 것)
// 사용: node tools/gmd-drums.js <groove 폴더> [js/drumfeel.js]
//  - groove 폴더: https://storage.googleapis.com/magentadata/datasets/groove/groove-v1.0.0-midionly.zip 을 푼 것 (info.csv가 있는 폴더). CC BY 4.0, 저장소에는 넣지 않는다
//  - 둘째 인자를 주면 앱이 읽는 데이터 파일(TT.drumFeel)을 쓴다. 연주를 옮겨 적지 않고 자리마다 센 평균만 넣는다
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = process.argv[2];
const OUT = process.argv[3] || null;
if (!ROOT) { console.error('사용: node tools/gmd-drums.js <groove 폴더> [js/drumfeel.js]'); process.exit(1); }

// MIDI 읽기 (형식 0 · 1, 음 켜짐 · 첫 템포만)
function readMidi(buf) {
  let p = 0;
  const u32 = () => { const v = buf.readUInt32BE(p); p += 4; return v; };
  const u16 = () => { const v = buf.readUInt16BE(p); p += 2; return v; };
  if (buf.toString('latin1', 0, 4) !== 'MThd') throw new Error('MIDI가 아님');
  p = 4;
  const hl = u32();
  u16();
  const ntr = u16();
  const div = u16();
  p = 8 + hl;
  const notes = [];
  let tempo = null;
  for (let t = 0; t < ntr; t++) {
    if (buf.toString('latin1', p, p + 4) !== 'MTrk') break;
    p += 4;
    const len = u32();
    const end = p + len;
    let tick = 0;
    let rs = 0;
    const vlq = () => { let v = 0; let b; do { b = buf[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
    while (p < end) {
      tick += vlq();
      let st = buf[p];
      if (st === 0xff) { p++; const ty = buf[p++]; const l = vlq(); if (ty === 0x51 && tempo == null) tempo = (buf[p] << 16) | (buf[p + 1] << 8) | buf[p + 2]; p += l; continue; }
      if (st === 0xf0 || st === 0xf7) { p++; const l = vlq(); p += l; continue; }
      if (st & 0x80) { rs = st; p++; } else st = rs;
      const hi = st & 0xf0;
      const d1 = buf[p++];
      const d2 = hi === 0xc0 || hi === 0xd0 ? 0 : buf[p++];
      if (hi === 0x90 && d2 > 0) notes.push({ tick, pitch: d1, vel: d2 });
    }
    p = end;
  }
  return { div, tempo, notes };
}

// Roland TD-11 음 → 앱 악기 (Groove MIDI Dataset 문서의 표)
const INST = { 36: 'kick', 38: 'snare', 40: 'snare', 37: 'rim', 42: 'hat', 22: 'hat', 46: 'open', 26: 'open', 44: 'pedal', 49: 'crash', 55: 'crash', 57: 'crash', 52: 'crash', 51: 'ride', 59: 'ride', 53: 'bell', 48: 'tomHi', 50: 'tomHi', 45: 'tomHi', 47: 'tomHi', 43: 'tomLo', 58: 'tomLo' };
const frac = (x) => ((x % 1) + 1) % 1;
const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };

const info = fs.readFileSync(path.join(ROOT, 'info.csv'), 'utf8').trim().split('\n').slice(1).map((l) => { const c = l.split(','); return { drummer: c[0], style: c[3], bpm: +c[4], type: c[5], ts: c[6], file: c[7], dur: +c[9] }; });

// 스윙으로 쳤나: 라이드 · 하이햇(페달 빼고)의 엇박이 셋잇단 쪽(0.58 ~ 0.76)에 몰리고, 반 박(0.5) · 16분(0.25)은 드물면
function swingOfNotes(notes, div) {
  let a = 0; let b = 0; let c = 0;
  const offs = [];
  for (const n of notes) {
    const i = INST[n.pitch];
    if (i !== 'ride' && i !== 'hat') continue;
    const f = frac(n.tick / div);
    if (f >= 0.2 && f <= 0.3) a++;
    else if (f >= 0.44 && f <= 0.56) b++;
    else if (f >= 0.58 && f <= 0.76) c++;
    if (f >= 0.55 && f <= 0.8) offs.push(f);
  }
  return { swing: c >= 20 && c > 2 * b && c > 2 * a, s: median(offs) };
}

function familyOf(x, swing) {
  const st = x.style;
  if (swing) {
    if (/shuffle/.test(st)) return 'shuffle';
    if (/^jazz/.test(st)) return 'swing';
    return null;
  }
  if (/^funk/.test(st) && !/shuffle/.test(st)) return 'funk';
  if (/^(rock|pop)/.test(st) && !/shuffle/.test(st)) return 'rock';
  if (/^latin\/(brazilian|samba|bossa)/.test(st)) return 'bossa';
  return null;
}

const FAM = {};
const swingAt = []; // [bpm, s] 스윙 연주마다
for (const x of info) {
  if (x.type !== 'beat' || x.ts !== '4-4') continue;
  const m = readMidi(fs.readFileSync(path.join(ROOT, x.file)));
  const bpm = 60e6 / m.tempo;
  const sw = swingOfNotes(m.notes, m.div);
  const fam = familyOf(x, sw.swing);
  if (!fam) continue;
  if (sw.swing && sw.s) swingAt.push([Math.round(bpm), +sw.s.toFixed(3), fam]);
  const F = FAM[fam] || (FAM[fam] = { files: 0, sec: 0, bpm: [], drummers: new Set(), cells: {} });
  F.files++;
  F.sec += x.dur;
  F.bpm.push(bpm);
  F.drummers.add(x.drummer);
  const spb = 60000 / bpm; // 한 박 ms
  const s = sw.swing ? sw.s : 0.5;
  const grid = sw.swing ? [0, s / 2, s, s + (1 - s) / 2, 1] : [0, 0.25, 0.5, 0.75, 1];
  for (const n of m.notes) {
    const inst = INST[n.pitch];
    if (!inst) continue;
    const b = n.tick / m.div;
    const beat = Math.floor(b);
    const f = b - beat;
    let k = 0;
    for (let j = 1; j < grid.length; j++) if (Math.abs(f - grid[j]) < Math.abs(f - grid[k])) k = j;
    const dev = (f - grid[k]) * spb;
    const bb = k === 4 ? beat + 1 : beat;
    const sub = k === 4 ? 0 : k;
    const pos = (((bb % 4) + 4) % 4) * 4 + sub;
    const C = F.cells[inst] || (F.cells[inst] = Array.from({ length: 16 }, () => ({ devs: [], vels: [], out: 0 })));
    if (Math.abs(dev) > 45) { C[pos].out++; continue; }
    C[pos].devs.push(dev);
    C[pos].vels.push(n.vel / 127);
  }
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const styles = {};
const report = [];
for (const [fam, F] of Object.entries(FAM)) {
  const inst = {};
  const mv = {};
  const swingFam = fam === 'swing' || fam === 'shuffle';
  const allDevs = [].concat(...Object.values(F.cells).map((C) => [].concat(...C.map((c) => c.devs))));
  const zero = mean(allDevs); // 묶음 전체가 메트로놈보다 앞 · 뒤인 만큼 (뺀다)
  for (const [k, C] of Object.entries(F.cells)) {
    const all = [].concat(...C.map((c) => c.vels));
    if (all.length < 60) continue;
    mv[k] = r2(mean(all));
    inst[k] = C.map((c, i) => {
      if (c.devs.length < 20 || (swingFam && i % 4 === 3)) return null;
      const ms = mean(c.devs) - zero;
      if (Math.abs(ms) > 25) return null; // 다른 자리의 음이 섞인 칸 (예: 다음 박을 일찍 밟은 페달이 16분 넷째 칸에)
      return [c.devs.length, r1(ms), r1(sd(c.devs)), r2(mean(c.vels)), r2(sd(c.vels))];
    });
  }
  const bpms = F.bpm.slice().sort((a, b) => a - b);
  styles[fam] = { files: F.files, minutes: Math.round(F.sec / 60), drummers: F.drummers.size, bpm: [Math.round(bpms[0]), Math.round(bpms[bpms.length - 1])], zero: r1(zero), mv, inst };
  report.push(`${fam}: 연주 ${F.files}개 · ${Math.round(F.sec / 60)}분 · 드러머 ${F.drummers.size}명 · ${Math.round(bpms[0])} ~ ${Math.round(bpms[bpms.length - 1])} BPM · 다 같이 ${r1(zero)}ms (뺌)`);
  for (const [k, cells] of Object.entries(inst)) {
    const show = cells.map((c, i) => (c ? `${i}:${c[1] > 0 ? '+' : ''}${c[1]}±${c[2]}ms v${c[3]}` : null)).filter(Boolean);
    report.push(`  ${k.padEnd(6)} (세기 평균 ${mv[k]}) ${show.join('  ')}`);
  }
}
// 스윙 비율과 빠르기: 직선 맞추기 (s = a + b·bpm)
const sw = swingAt.filter((x) => x[2] === 'swing');
let fit = null;
if (sw.length >= 4) {
  const mx = mean(sw.map((x) => x[0]));
  const my = mean(sw.map((x) => x[1]));
  const bb = sw.reduce((t, x) => t + (x[0] - mx) * (x[1] - my), 0) / sw.reduce((t, x) => t + (x[0] - mx) ** 2, 0);
  fit = { a: +(my - bb * mx).toFixed(4), b: +bb.toFixed(6), n: sw.length };
}
report.push(`스윙 비율 (라이드 · 하이햇 엇박 자리의 가운데 값, 연주마다): ${swingAt.map((x) => `${x[0]}BPM ${x[1]}${x[2] === 'shuffle' ? '(셔플)' : ''}`).join(', ')}`);
if (fit) report.push(`  스윙만 직선: s ≈ ${fit.a} + ${fit.b}·BPM (연주 ${fit.n}개) → 100BPM ${(fit.a + fit.b * 100).toFixed(3)} · 200BPM ${(fit.a + fit.b * 200).toFixed(3)} · 280BPM ${(fit.a + fit.b * 280).toFixed(3)}`);
console.log(report.join('\n'));

if (OUT) {
  const data = { swingByTempo: fit, styles };
  const head = `/*
 * drumfeel.js — 드럼의 박자감: 실제 드러머 연주에서 센 숫자 (tools/gmd-drums.js가 만든다. 손으로 고치지 않는다)
 *  자료: Groove MIDI Dataset (Gillick, Roberts, Engel, Eck, Bamman 2019, "Learning to Groove with Inverse Sequence Transformations", ICML), Google Magenta. CC BY 4.0
 *  - styles[묶음].inst[악기]: 마디 안 16칸(박 × 16분 칸, 스윙은 칸 2 = 스윙 8분)마다 [음 수, 박보다 늦은 ms 평균(−면 앞), 퍼짐 ms, 세기 평균 0~1, 세기 퍼짐] (음이 스물 아래면 null)
 *    ms는 묶음의 모든 음 평균을 0으로 맞춘 값 (zero: 뺀 만큼. 드러머들은 메트로놈보다 다 같이 조금 앞에서 쳤다)
 *  - styles[묶음].mv[악기]: 그 악기의 세기 평균 (칸의 세기를 견줄 바탕)
 *  - swingByTempo: 스윙 연주의 스윙 비율 ≈ a + b·BPM (앱은 아직 안 쓴다)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  TT.drumFeel = `;
  fs.writeFileSync(OUT, head + JSON.stringify(data) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
  console.log(`→ ${OUT} (${fs.statSync(OUT).size} 바이트)`);
}
