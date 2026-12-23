/* fingering.js 단위 테스트 — node tests/fingering.test.js (손 자리: 우리 박스 점수제 · 클래식 운지 법칙, 12-23) */
'use strict';
const path = require('path');
['theory', 'fretboard', 'lines', 'jamdata', 'ctdata', 'motifdata', 'phrasedata', 'guide', 'fingering'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const { fingering: F, guide: G, theory: TH } = globalThis.TT;

let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } }
function ok(c, msg) { if (!c) throw new Error(msg || '조건 불만족'); }
const notesOf = (ms, dt = 0.5) => ms.map((m, i) => ({ q: { i }, midi: m, t: i * dt }));
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
// 잼 파트너 줄 (책으로 빌려 치기 · 층 다 켬) 몇 바퀴
function jamLine(text, bpm, cycles = 4) {
  const bars = barsOf(text);
  let st = null;
  const ns = [];
  for (let c = 0; c < cycles; c++) {
    const r = G.planCycle(bars, { rng: rngOf(c * 31 + bpm), state: st, nextFirst: bars[0].cells[0].chord, ct: true, pass: true, orn: true, ten: true, fill: true, bpm, key: { pc: 0, mode: 'major' }, two: true });
    st = r.state;
    r.bars.forEach((qs, b) => qs.forEach((q) => ns.push({ q, midi: q.midi, t: c * bars.length * 4 + b * 4 + q.at })));
  }
  return ns.sort((a, b) => a.t - b.t);
}

console.log('손 자리 (fingering.js)');

test('우리 박스 점수제 (app.js에서 옮김): 사용자가 든 한 칸 뻗기 네 경우 — 박스 5 ~ 8', () => {
  const at = (ms) => { const ns = notesOf(ms); const o = F.boxPath(ns, 5, 5, 0.5); return ns.map((n) => { const p = o.get(n.q); return `${p.string}-${p.fret}`; }); };
  ok(at([60, 68, 62])[1] === '2-9', '① 검지가 3번줄 5프렛 C → G#은 2번줄 9프렛 (새끼로 뻗기) ' + at([60, 68, 62]));
  ok(at([69, 68, 62])[1] === '1-4', '② 검지가 1번줄 5프렛 A → A♭은 반음 미끄러져 1번줄 4프렛 ' + at([69, 68, 62]));
  ok(at([61, 68, 62])[1] === '1-4', '③ 중지가 3번줄 6프렛 C# (검지는 놂) → A♭은 1번줄 4프렛 (검지로 뻗기) ' + at([61, 68, 62]));
  ok(at([67, 68, 62])[1] === '2-9', '④ 새끼가 2번줄 8프렛 G → G#은 반음 미끄러져 2번줄 9프렛 ' + at([67, 68, 62]));
});

test('판마다 박스 (app.js에서 옮김): 다 담기는 자리 가운데 7프렛 둘레 · 높은 음이 있으면 올라감', () => {
  ok(F.recommendBox([60, 62, 64, 65, 67], 5) === 7, 'C4 ~ G4 → 7 ~ 10프렛');
  const hi = F.recommendBox([52, 60, 64, 72, 77], 5);
  ok(hi >= 10, 'E3 ~ F5 → 위로 (F5를 담으려고) ' + hi);
});

test('클래식 엄격: 1포지션 C 메이저 (교본 운지 — C는 5번줄 3프렛 약지, 개방현 D · G · B · E)', () => {
  const ns = notesOf([48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67]);
  const o = F.classicPath(ns, 'strict', 0.6);
  const got = ns.map((n) => { const p = o.get(n.q); return `${p.string}-${p.fret}(${p.finger})`; }).join(' ');
  ok(got === '5-3(3) 4-0(0) 4-2(2) 4-3(3) 3-0(0) 3-2(2) 2-0(0) 2-1(1) 2-3(3) 1-0(0) 1-1(1) 1-3(3)', got);
});

test('클래식 엄격: 잼 파트너 줄에서 한 손가락 한 프렛 (뻗기 없음) · 같은 손가락 점프 없음 · 쉬지 않고 옮길 땐 대개 안내 손가락이나 개방현', () => {
  let shifts = 0, good = 0, n = 0;
  for (const [text, bpm] of [['| Dm7 | G7 | Cmaj7 | Cmaj7 |', 120], ['| Cmaj7 | Am7 | Dm7 | G7 |', 160], ['| C | G | Am | F |', 100]]) {
    const ns = jamLine(text, bpm, 8), spb = 60 / bpm;
    const o = F.classicPath(ns, 'strict', spb);
    let pv = null, pvT = 0;
    ns.forEach((nn) => {
      const p = o.get(nn.q);
      if (!p) return;
      n++;
      if (p.fret > 0) ok(!p.ext && p.fret === p.pos + p.finger - 1, `포지션 밖 ${p.string}-${p.fret} 손가락 ${p.finger} 포지션 ${p.pos}`);
      const gap = pv ? (nn.t - pvT) * spb : 9;
      if (pv && gap < 0.75 && p.fret > 0 && pv.fret > 0 && p.finger === pv.finger && p.string !== pv.string) ok(p.fret === pv.fret, `같은 손가락 점프 ${pv.string}-${pv.fret} → ${p.string}-${p.fret}`);
      if (pv && gap < 0.75 && p.fret > 0 && pv.pos != null && p.pos !== pv.pos) { shifts++; if ((pv.fret > 0 && pv.finger === p.finger && pv.string === p.string) || pv.fret === 0) good++; }
      pv = p; pvT = nn.t;
    });
  }
  ok(n > 300, '음 ' + n);
  ok(shifts < n * 0.04, `쉬지 않고 손 옮김이 드묾 ${shifts}/${n}`);
  ok(good >= shifts * 0.5, `옮김의 절반 넘게 안내 손가락 · 개방현 ${good}/${shifts}`);
});

test('클래식 단계: 개방현 없이는 개방현 0 · 한 칸 뻗기를 풀면 손 옮김이 줄거나 같음', () => {
  const ns = jamLine('| Dm7 | G7 | Cmaj7 | A7 |', 140), spb = 60 / 140;
  const count = (lv) => { const o = F.classicPath(ns, lv, spb); const places = ns.map((n) => o.get(n.q) || null); const { path, cost } = F.fingers(places, ns, spb); return F.measure(path, ns, spb, cost); };
  const st = count('strict'), cl = count('closed'), ex = count('stretch');
  ok(cl.open === 0, '개방현 없이 ' + cl.open);
  ok(ex.shifts <= st.shifts, `뻗기를 풀면 ${st.shifts} → ${ex.shifts}`);
  ok(st.open > 0, '엄격은 낮은 자리에서 개방현을 씀 ' + st.open);
});

test('잣대 (fingers · measure): 정해진 자리에 손가락을 붙이고 손 옮김 · 뻗기 · 줄 건너뛰기를 센다', () => {
  const ns = notesOf([60, 62, 64, 65, 67, 69], 0.5); // 빠르기 ♩120 (음 사이 0.25초)
  const places = [{ string: 3, fret: 5 }, { string: 3, fret: 7 }, { string: 3, fret: 9 }, { string: 3, fret: 10 }, { string: 1, fret: 3 }, { string: 1, fret: 5 }];
  const { path, cost } = F.fingers(places, ns, 0.5);
  ok(path.every((x, i) => x.string === places[i].string && x.fret === places[i].fret), '자리는 그대로');
  const m = F.measure(path, ns, 0.5, cost);
  ok(m.n === 6 && m.shifts >= 2, '3번줄을 9프렛까지 올라갔다 1번줄 3프렛으로 — 손 옮김 둘 넘게 ' + m.shifts);
  ok(m.skips === 1, '3번줄 → 1번줄 건너뛰기 하나 ' + m.skips);
  const box = F.measure(F.fingers([{ string: 3, fret: 5 }, { string: 3, fret: 7 }, { string: 2, fret: 5 }, { string: 2, fret: 6 }, { string: 2, fret: 8 }, { string: 1, fret: 5 }], ns, 0.5).path, ns, 0.5);
  ok(box.shifts === 0 && box.ext === 0, '한 박스 안이면 손 옮김 · 뻗기 0');
});

test('자유: 앞 고리에서 가장 가까운 자리', () => {
  const ns = notesOf([64, 65, 67]);
  const o = F.freePath(ns, { string: 1, fret: 0 });
  ok(ns.map((n) => `${o.get(n.q).string}-${o.get(n.q).fret}`).join(' ') === '1-0 1-1 1-3', '1번줄 0 → 1 → 3');
});

console.log(`\n${pass}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
