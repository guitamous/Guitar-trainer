/*
 * four.js — 4음 보기 (12-17 밤, 화면 없이 돈다. 화면은 app.js의 four…)
 *  사용자: "맨처음에 CM7이 악보에 올라가있으면 1357을 어떻게 보여줄지만 생각하면 될것같아 / 지금 있는기능으로는 모든 도미솔시를 보여줘서 지판이 어지럽잖아 /
 *          딱 4개음만 보여주는거야 … Dm7에서 4개음만보여주고 다음 뭐 CM7에서 4개음만 보여준다면 그 둘만 왔다갔다 코드톤 연습을 하는거지 /
 *          여기서 어플의 중요한 역할은 사용자가 일일히 4개음을 선택안하게 코드톤 경우의수를 쉽게 바꿀 수 있게 보여주는거야"
 *  - 모양 = 코드톤을 한 벌(1 · 3 · 5 · 7 한 번씩, 3화음이면 셋)만, 낮은 음부터 차례로 이어서(1 3 5 7 · 3 5 7 1 · 5 7 1 3 · 7 1 3 5) 한 옥타브 안에
 *  - 한 손 자리: 가장 낮은 프렛 ~ 가장 높은 프렛이 SPAN(4) 안 = 5칸까지 (개방현은 0프렛으로 센다). 높은 음일수록 같은 줄이거나 더 가는 줄 (거꾸로 가지 않는다)
 *  - 차례: 지판 왼쪽(낮은 프렛)부터 → 같은 자리면 낮은 음부터
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const FB = () => TT.fretboard;
  const mod = (n, m) => ((n % m) + m) % m;
  const SPAN = 4; // 한 모양이 차지하는 프렛은 5칸까지 = 손 벌림 4 (12-18, 사용자: "4음검수는 5프렛 초과는 모두 쳐내기가 맞아". 그 전엔 벌림 5까지 두었다)
  const LO = 40, HI = 64 + 15; // 6번줄 개방 E2 ~ 1번줄 15프렛

  // 코드 → 모양들 [{ cells: [{ string, fret, midi, pc, tone }], lo, hi, inv }]
  const shapeMemo = new Map(); // 코드마다 한 번만 센다 (돌리기가 여러 번 뽑을 때 느려지지 않게, 12-19)
  function shapesOf(chord) {
    if (!chord || !chord.tones || !chord.tones.length) return [];
    const memoKey = chord.tones.map((t) => t.pc).join(',') + '|' + chord.tones.map((t) => t.semis).join(',') + '|' + SPAN;
    if (shapeMemo.has(memoKey)) return shapeMemo.get(memoKey);
    const result = shapesOfRaw(chord);
    shapeMemo.set(memoKey, result);
    return result;
  }
  function shapesOfRaw(chord) {
    const tones = chord.tones.slice().sort((a, b) => mod(a.semis, 12) - mod(b.semis, 12));
    const n = tones.length;
    const out = [];
    const seen = new Set();
    for (let r = 0; r < n; r++) {
      const order = tones.slice(r).concat(tones.slice(0, r));
      for (let m0 = LO; m0 <= HI; m0++) {
        if (mod(m0, 12) !== order[0].pc) continue;
        const midis = [m0];
        for (let j = 1; j < n; j++) { let m = midis[j - 1] + 1; while (mod(m, 12) !== order[j].pc) m++; midis.push(m); }
        if (midis[n - 1] > HI) continue;
        // 자리 고르기: 음마다 나는 자리, 줄은 같거나 더 가는 쪽으로
        const walk = (j, acc) => {
          if (j === n) {
            const fr = acc.map((c) => c.fret);
            const lo = Math.min(...fr), hi = Math.max(...fr);
            if (hi - lo > SPAN) return;
            const key = acc.map((c) => `${c.string}.${c.fret}`).join('|');
            if (seen.has(key)) return;
            seen.add(key);
            out.push({ cells: acc.slice(), lo, hi, inv: r });
            return;
          }
          FB().placesOf(midis[j]).forEach((p) => {
            if (j > 0 && p.string > acc[j - 1].string) return;
            if (j > 0 && p.string === acc[j - 1].string && p.fret <= acc[j - 1].fret) return;
            const fr = acc.map((c) => c.fret).concat(p.fret);
            if (Math.max(...fr) - Math.min(...fr) > SPAN) return;
            acc.push({ string: p.string, fret: p.fret, midi: midis[j], pc: order[j].pc, tone: order[j] });
            walk(j + 1, acc);
            acc.pop();
          });
        };
        walk(0, []);
      }
    }
    const mid = (s) => (s.lo + s.hi) / 2;
    return out.sort((a, b) => mid(a) - mid(b) || a.cells[0].midi - b.cells[0].midi);
  }
  const centerOf = (cells) => cells.reduce((a, c) => a + c.fret, 0) / cells.length;
  const pitchOf = (cells) => cells.reduce((a, c) => a + c.midi, 0) / cells.length;
  // 앞 모양(또는 프렛 자리)에서 손이 가장 덜 움직이는 모양: 프렛 가운데 차이 + 음높이 차이 조금
  function nearest(shapes, ref) {
    if (!shapes.length) return -1;
    const fc = ref && ref.cells ? centerOf(ref.cells) : (ref && ref.fret != null ? ref.fret : 5);
    const pc = ref && ref.cells ? pitchOf(ref.cells) : null;
    let best = 0, bc = Infinity;
    shapes.forEach((s, i) => { const c = Math.abs(centerOf(s.cells) - fc) + (pc == null ? 0 : Math.abs(pitchOf(s.cells) - pc) / 6); if (c < bc - 1e-9) { bc = c; best = i; } });
    return best;
  }
  /* 그 자리에 남는 음이 가장 많은 모양 (12-19, 사용자: "CM7 에서 C7으로 가는데 7도음 하나바뀌는데 줄도바뀌고 폼도 확 바뀌고 … 오밀조밀이 잘 안되고있는것같아"):
   *  앞 모양과 줄 · 프렛이 똑같은 칸 수가 많은 것 → 같으면 나머지 음이 덜 움직이는 것 (프렛 차 + 줄 차 1.5배) */
  const sharedCells = (a, b) => b.cells.filter((c) => a.cells.some((d) => d.string === c.string && d.fret === c.fret)).length;
  // 새로 짚는 음은 빠진 음(앞 모양에서 자리를 떠난 음)과 견준다: 프렛 차 + 줄 차 1.5배 + 음높이 차 0.5배 (아무 음에나 견주면 B 대신 옥타브 아래 B♭이 '가깝다'로 뽑혔다)
  const sameCell = (c, d) => c.string === d.string && c.fret === d.fret;
  const moveCost = (a, b) => {
    const gone = a.cells.filter((d) => !b.cells.some((c) => sameCell(c, d)));
    const from = gone.length ? gone : a.cells;
    return b.cells.filter((c) => !a.cells.some((d) => sameCell(c, d))).reduce((s, c) => s + Math.min(...from.map((d) => Math.abs(d.fret - c.fret) + 1.5 * Math.abs(d.string - c.string) + 0.5 * Math.abs(d.midi - c.midi))), 0);
  };
  function closest(list, ref, pick = (x) => x) {
    if (!list.length || !ref || !ref.cells) return list.length ? 0 : -1;
    let best = 0, bs = -1, bc = Infinity;
    list.forEach((x, i) => { const sh = pick(x); const s = sharedCells(ref, sh), c = moveCost(ref, sh); if (s > bs || (s === bs && c < bc - 1e-9)) { best = i; bs = s; bc = c; } });
    return best;
  }
  // 저장해 둔 자리 [[줄, 프렛] …]이 이 코드의 모양 가운데 몇 번째인가 (없으면 -1)
  const indexOf = (shapes, saved) => {
    if (!Array.isArray(saved)) return -1;
    const key = saved.map((x) => `${x[0]}.${x[1]}`).join('|');
    return shapes.findIndex((s) => s.cells.map((c) => `${c.string}.${c.fret}`).join('|') === key);
  };
  const toSaved = (shape) => shape.cells.map((c) => [c.string, c.fret]);

  /* 모양 검수 (12-18, 사용자: "랜덤조합을 하나씩 보여주고 사용자는 전수검사하면서 제외제외 시켜나가볼까???" · "시작 줄도 달라야해 … 2번줄때문에 달라지는 모양"):
   *  모양의 이름표 = 코드 종류 · 시작 줄 · 시작 도수 · 줄 옮김(같은 줄 '오' · 다음 줄 '왼' · 두 줄 넘게 '건'). 키와 상관없다 (옮겨도 같은 모양). 상행 · 하행은 같은 자리라 한 번만 본다 */
  const FAMS = Object.freeze([
    { id: 'maj7', name: 'maj7', ref: 'Cmaj7', degs: ['1', '3', '5', '7'] },
    { id: '7', name: '7', ref: 'C7', degs: ['1', '3', '5', '♭7'] },
    { id: 'm7', name: 'm7', ref: 'Cm7', degs: ['1', '♭3', '5', '♭7'] },
    { id: 'm7b5', name: 'm7♭5', ref: 'Cm7b5', degs: ['1', '♭3', '♭5', '♭7'] },
  ]);
  const famOf = (chord) => (chord ? { maj7: 'maj7', 7: '7', m7: 'm7', m7b5: 'm7b5' }[chord.quality] || null : null);
  const keyOf = (shape) => `${shape.cells[0].string}|${shape.inv}|${shape.cells.slice(1).map((c, i) => shape.cells[i].string - c.string).join('')}`;
  const stepName = (d) => (d === 0 ? '오' : d === 1 ? '왼' : '건');
  // 그 코드 종류의 검수 목록: 이름표마다 하나 (지판 어디에 놓였든), 시작 줄 · 상대 프렛
  function reviewList(famId) {
    const fam = FAMS.find((f) => f.id === famId);
    if (!fam) return [];
    const map = new Map();
    shapesOf(TT.theory.parseChord(fam.ref)).forEach((sh) => {
      const key = keyOf(sh);
      if (map.has(key)) return;
      const f0 = sh.cells[0].fret;
      map.set(key, {
        key, fam: fam.id, string: sh.cells[0].string, inv: sh.inv,
        steps: sh.cells.slice(1).map((c, i) => stepName(sh.cells[i].string - c.string)).join(''),
        start: fam.degs[sh.inv], degs: sh.cells.map((c, i) => fam.degs[(sh.inv + i) % sh.cells.length]),
        rel: sh.cells.map((c) => ({ string: c.string, fret: c.fret - f0 })),
        width: sh.hi - sh.lo,
      });
    });
    return [...map.values()];
  }
  // 검수 화면에 놓을 자리: 개방현에 안 걸리고 6프렛 둘레 (키는 그에 따라 정해진다)
  function placeForView(item) {
    const fr = item.rel.map((c) => c.fret);
    const lo = Math.min(...fr), hi = Math.max(...fr);
    let f0 = Math.round(6 - (lo + hi) / 2);
    f0 = Math.max(1 - lo, Math.min(14 - hi, f0));
    return item.rel.map((c, i) => ({ string: c.string, fret: f0 + c.fret, deg: item.degs[i], n: i + 1 }));
  }

  /* 옥타브 잇기 검수 (12-18, 사용자: "모양검수로 옥타브잇기 검수를 만들어줘"): 같은 코드의 두 옥타브 = 모양 둘 (아래 A · 위 B, 시작 도수가 같고 B의 첫 음 = A의 첫 음 + 옥타브).
   *  A · B는 각각 5칸 안(위 SPAN), 둘 사이는 지판 어디로든 (사용자: "한 모양이 5프렛을 넘어가지 말자는거야 그러니까 2개 모양이면 조합으로 모양을 넘어가야지").
   *  상행 · 하행은 같은 자리라 한 번만 */
  const OPEN = [0, 24, 19, 15, 10, 5, 0]; // 줄마다 6번줄 개방 기준 반음 (1번줄 24 … 6번줄 0)
  /* 두 옥타브 전체 폭 (12-18, 사용자: "내가 길게 연결되는 스케일을 배제한것같은데 다시 제한을 없애되 구성되는 코드톤이 좌우해서 모두 8프렛개의 안에 들어가야한다로 갈까?"):
   *  8음이 다 8칸 안 (손 벌림 7). 잠깐 둔 옥타브 규칙(첫 음 → 옥타브 6프렛 안)은 길게 뻗는 잇기를 다 빼서 풀었다 */
  const LINE_SPAN = 7;
  function octaveList(famId) {
    const singles = reviewList(famId);
    const out = [];
    singles.forEach((A) => singles.forEach((B) => {
      if (B.inv !== A.inv) return;
      const off = 12 + OPEN[A.string] - OPEN[B.string]; // B 첫 음의 프렛 (A 첫 음 프렛 = 0 기준)
      const cells = A.rel.map((c, i) => ({ string: c.string, fret: c.fret, deg: A.degs[i], part: 0 }))
        .concat(B.rel.map((c, i) => ({ string: c.string, fret: c.fret + off, deg: B.degs[i], part: 1 })));
      const fr = cells.map((c) => c.fret);
      if (Math.max(...fr) - Math.min(...fr) > LINE_SPAN) return; // 8음이 다 8칸 안
      if (Math.abs(cells[3].string - cells[4].string) > 1) return; // 줄을 건너뛰지 않는다: 아래 모양 끝 음 → 위 모양 첫 음은 같은 줄이나 이웃 줄 (12-18, 사용자: "규칙 또 생겼다. 줄을 건너뛰어야하는건 빼면된다")
      const mid = (p) => { const f = cells.filter((c) => c.part === p).map((c) => c.fret); return (Math.min(...f) + Math.max(...f)) / 2; };
      out.push({ key: `${A.key}>${B.key}`, fam: famId, a: A, b: B, cells, start: A.start, string: A.string, move: Math.round(mid(1) - mid(0)) });
    }));
    return out;
  }
  // 옥타브 잇기를 지판에 놓을 자리: 개방현 없이 1 ~ 15프렛, 가운데 쪽으로
  function placePair(item) {
    const fr = item.cells.map((c) => c.fret);
    const lo = Math.min(...fr), hi = Math.max(...fr);
    let f0 = Math.round(8 - (lo + hi) / 2);
    f0 = Math.max(1 - lo, Math.min(15 - hi, f0));
    return item.cells.map((c, i) => Object.assign({}, c, { fret: c.fret + f0, n: i + 1 }));
  }

  /* 두 코드 잇기 (12-18, 사용자: "이제 코드끼리 이어야하는데 / A코드와 B코드에서 최대와 최대거리는 우리 아까 검수한 옥타브 조합으로만 나오면 될것같은데?"):
   *  A 모양 → B 코드의 모양 가운데 옥타브 잇기 규칙을 지키는 것: B도 5칸 · A와 B 8음이 다 8칸 안 · 잇는 자리에서 줄을 건너뛰지 않음
   *  (B가 A보다 통째로 위면 A 맨 위 음 → B 맨 아래 음, 통째로 아래면 A 맨 아래 음 → B 맨 위 음. 음역이 겹치면 안 따진다). 열림 단계 = A 첫 음에서 가장 가까운 B 코드톤이 0(닫힘), 위로 +1 · 아래로 -1 …
   *  옥타브(±4단계)까지만 (규칙만으로는 한 옥타브 반까지 나와서) */
  const LINK_MAX = 4;
  function connect(a, chordB) {
    if (!a || !a.cells || !chordB || !chordB.tones) return [];
    const pcs = new Set(chordB.tones.map((t) => t.pc));
    const s0 = a.cells[0].midi;
    let near = null;
    for (let d = 0; d <= 6 && near == null; d++) { if (pcs.has(mod(s0 - d, 12))) near = s0 - d; else if (pcs.has(mod(s0 + d, 12))) near = s0 + d; }
    const rung = (m) => { let k = 0; if (m >= near) { for (let p = near; p < m; p++) if (pcs.has(mod(p + 1, 12))) k++; } else { for (let p = near; p > m; p--) if (pcs.has(mod(p - 1, 12))) k--; } return k; };
    const out = [];
    shapesOf(chordB).forEach((b) => {
      const fr = a.cells.concat(b.cells).map((c) => c.fret);
      if (Math.max(...fr) - Math.min(...fr) > LINE_SPAN) return;
      // 줄 건너뛰기는 B가 A보다 통째로 위(또는 아래)에 있어 이어 가는 때만 따진다: 음역이 겹치면(열림 ±1 · ±2쯤) 맨 위 → 맨 아래로 재는 게 맞지 않다
      //  (12-19: 줄 묶음 5 ~ 2 · 4 ~ 1에서 위로 갈 길이 다 막혀 개방현 둘레 세 모양만 오갔다)
      const aTop = a.cells[a.cells.length - 1], aBot = a.cells[0], bTop = b.cells[b.cells.length - 1], bBot = b.cells[0];
      if (bBot.midi > aTop.midi && Math.abs(aTop.string - bBot.string) > 1) return;
      if (bTop.midi < aBot.midi && Math.abs(aBot.string - bTop.string) > 1) return;
      const level = rung(b.cells[0].midi);
      if (Math.abs(level) > LINK_MAX) return;
      out.push({ shape: b, level });
    });
    return out.sort((x, y) => x.level - y.level || centerOf(x.shape.cells) - centerOf(y.shape.cells));
  }

  TT.four = { SPAN, LINE_SPAN, LINK_MAX, connect, sharedCells, moveCost, closest, shapesOf, nearest, indexOf, toSaved, FAMS, famOf, keyOf, reviewList, placeForView, octaveList, placePair };
})(typeof window !== 'undefined' ? window : globalThis);
