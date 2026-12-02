/*
 * shapes.js — 모양 상자: 타겟음이 나오는 자리 (손 모양 1번·2번)
 *  - 상자 하나 = 한 옥타브. 1도가 처음, 7도가 끝 (상자 바로 밑의 7도, 바로 위의 1도는 상자 밖)
 *  - 1번: 3줄, 옥타브가 오른쪽으로 뻗는다. 메이저 1·2 / 3·4·5 / 6·7 (C면 6번줄 8 · 10 / 5번줄 7 · 8 · 10 / 4번줄 7 · 9)
 *    2번: 4줄, 왼쪽 대각으로 올라간다. 메이저 1 / 2·3·4 / 5·6 / 7 (C면 4번줄 10 / 3번줄 7 · 9 · 10 / 2번줄 8 · 10 / 1번줄 7)
 *    마이너(에올리안) 1번: 1·2·♭3 / 4·5·♭6 / ♭7 (A면 6번줄 5 · 7 · 8 / 5번줄 5 · 7 · 8 / 4번줄 5)
 *    마이너 2번: 1 / 2·♭3·4 / 5·♭6·♭7 (A면 4번줄 7 / 3번줄 4 · 5 · 7 / 2번줄 5 · 6 · 8)
 *  - 3번→2번줄(장3도)을 지나면 그 위 음이 한 칸씩 밀린다. 프렛을 음높이로 세니 저절로 맞는다
 *  - 키 밖 음(세컨더리 도미넌트의 C♯ 같은)은 상자 옥타브 안의 그 음높이를 반음 아래 키 음 칸 +1, 반음 위 키 음 칸 −1 두 곳에서
 *    (같은 줄 두 음 사이면 한 곳. 줄을 넘어가는 곳이면 같은 음높이 두 자리를 다 보여 준다: 치면서 멜로디 쓰기 편한 쪽으로)
 *  - 자리: 고른 1도 줄에서 상자가 다 들어가는 가장 낮은 곳 (개방현이 나와도 그대로: F는 6번줄 1프렛, E 마이너는 개방 자리)
 *  - 옥타브: '1' 상자 하나 · '2' 위 옥타브 1도에서 같은 모양 한 상자 더 · 'all' 같은 줄 계열의 상자 전부
 *    (1번은 두 줄씩: 6·4·2번줄 = a형, 5·3·1번줄 = b형 · 2번은 세 줄씩: 6·3, 5·2, 4·1)
 *  - '12' · '21' = 1번과 2번을 번갈아 잇기: 고른 1도 줄의 상자(12는 1번, 21은 2번)에서 위 옥타브 1도마다 다른 모양
 *    옥타브 '2'(또는 '1')면 두 상자(1+2 · 2+1), 'all'이면 줄이 남는 데까지(1+2+1 · 2+1+2), 그 줄의 1도마다
 *    (6번줄 C: 1+2+1은 7~10프렛 자리, 2+1+2는 4~8프렛 자리. 마지막 상자는 줄이 모자라 잘린다)
 *  - 모양 밖 점은 그대로 둔다. 상자는 타겟이 나오는 자리만 정한다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const FB = () => TT.fretboard;
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;

  // 도수 1~7이 1도 줄에서 몇 줄 위(가는 줄 쪽)에 있는지 · 다음 옥타브 1도가 몇 줄 위에 오는지
  const SHAPES = {
    major: {
      1: { name: '메이저 1번', up: [0, 0, 1, 1, 1, 2, 2], octave: 2 },
      2: { name: '메이저 2번', up: [0, 1, 1, 1, 2, 2, 3], octave: 3 },
    },
    minor: {
      1: { name: '마이너 1번', up: [0, 0, 0, 1, 1, 1, 2], octave: 2 },
      2: { name: '마이너 2번', up: [0, 1, 1, 1, 2, 2, 2], octave: 3 },
    },
  };
  const SEMIS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const SHAPE_IDS = ['1', '2', '12', '21'];
  const COMBOS = { 12: ['1', '2'], 21: ['2', '1'] }; // 번갈아 잇기: [처음 모양, 다음 모양]
  const RANGES = ['1', '2', 'all'];

  // 모양 계열: 'auto'면 키 따라 (메이저 키는 메이저 모양, 마이너 키는 마이너 모양)
  const familyOf = (key, family) => (family === 'major' || family === 'minor' ? family : key && key.mode === 'minor' ? 'minor' : 'major');
  // 상자의 키: 모양 계열이 키와 같으면 그 키, 다르면 관계조 (C 메이저에서 마이너 모양 → A 마이너 1도에)
  function anchorKey(key, family) {
    const fam = familyOf(key, family);
    const mode = key.mode === 'minor' ? 'minor' : 'major';
    if (fam === mode) return { pc: mod(key.pc, 12), mode };
    return fam === 'minor' ? { pc: mod(key.pc + 9, 12), mode: 'minor' } : { pc: mod(key.pc + 3, 12), mode: 'major' };
  }
  // 상자가 다 들어가는 1도 줄 (1번은 6~3번줄, 메이저 2번은 6~4번줄, 마이너 2번은 6~3번줄. 번갈아 잇기는 처음 모양 기준)
  function stringsFor(shapeId, family) {
    const fam = family === 'minor' ? 'minor' : 'major';
    const shape = SHAPES[fam][String(shapeId)[0] === '2' ? 2 : 1];
    const need = 1 + Math.max(...shape.up);
    return [6, 5, 4, 3, 2, 1].filter((s) => s >= need);
  }
  const okFret = (f) => f >= 0 && f <= FB().MAX_FRET;

  // 1도 자리(줄, 프렛)에서 상자 하나. 없는 줄과 15프렛 너머 칸은 빼고(잘린 상자), 0프렛 밑이 필요하면 못 쓰는 자리(null)
  function boxAt(fam, shapeId, ak, letters, string, fret) {
    const shape = SHAPES[fam][shapeId];
    const F = FB();
    const rootMidi = F.midiAt(string, fret);
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const s = string - shape.up[d];
      if (s < 1) continue;
      const f = rootMidi + SEMIS[fam][d] - F.midiAt(s, 0);
      if (f < 0) return null;
      if (f > F.MAX_FRET) continue;
      cells.push({ degree: d + 1, pc: mod(ak.pc + SEMIS[fam][d], 12), letter: letters[d], string: s, fret: f });
    }
    if (!cells.length || cells[0].degree !== 1) return null;
    const scale = SEMIS[fam].map((x) => mod(ak.pc + x, 12)); // 키 음 7개 (잘린 상자에도)
    return { shape: String(shapeId), family: fam, name: shape.name, root: { string, fret, midi: rootMidi }, cells, scale, full: cells.length === 7 };
  }
  // 그 줄에서 상자가 다 들어가는 가장 낮은 1도 자리
  function firstBox(fam, shapeId, ak, letters, string) {
    const F = FB();
    for (let f = 0; f <= F.MAX_FRET; f++) {
      if (mod(F.midiAt(string, f), 12) !== ak.pc) continue;
      const b = boxAt(fam, shapeId, ak, letters, string, f);
      if (b && b.full) return b;
    }
    return null;
  }
  // 그 줄의 1도 자리마다 상자 (제한 없음: 잘린 상자도 넣는다)
  function boxesOn(fam, shapeId, ak, letters, string) {
    const F = FB();
    const out = [];
    for (let f = 0; f <= F.MAX_FRET; f++) {
      if (mod(F.midiAt(string, f), 12) !== ak.pc) continue;
      const b = boxAt(fam, shapeId, ak, letters, string, f);
      if (b) out.push(b);
    }
    return out;
  }
  // 이 상자 위 옥타브의 1도(모양마다 정해진 줄)에서 시작하는 다음 상자. shapeId로 모양을 바꿀 수 있다 (1번 → 2번)
  function nextBox(box, shapeId, ak, letters) {
    const s = box.root.string - SHAPES[box.family][box.shape].octave;
    if (s < 1) return null;
    const f = box.root.midi + 12 - FB().midiAt(s, 0);
    if (!okFret(f)) return null;
    return boxAt(box.family, shapeId, ak, letters, s, f);
  }

  /* 설정 → 상자들
   *  opts: { key: { pc, mode }, shape: '1'|'2'|'12'|'21', family: 'auto'|'major'|'minor', string: 6~1, range: '1'|'2'|'all' }
   *  돌려줌: { boxes, family, anchor, string(실제로 쓴 1도 줄), asked(고른 줄), shape, range } · 끔이면 null
   *  range: 한 모양이면 '1'|'2'|'all', 번갈아 잇기면 'pair'(두 상자) | 'chain'(줄이 남는 데까지)
   *  고른 줄에 상자가 다 안 들어가면(메이저 2번 3번줄 같은) 가장 가까운 줄로 */
  function boxesFor(opts) {
    const shapeId = String(opts && opts.shape);
    if (!SHAPE_IDS.includes(shapeId) || !opts.key) return null;
    const fam = familyOf(opts.key, opts.family);
    const ak = anchorKey(opts.key, opts.family);
    const letters = TH().keyScale(ak, true).map((sp) => sp.letter);
    const ok = stringsFor(shapeId, fam);
    const asked = Number(opts.string) || 6;
    const string = ok.includes(asked) ? asked : ok.reduce((a, b) => (Math.abs(b - asked) < Math.abs(a - asked) ? b : a));
    const combo = COMBOS[shapeId];
    const range = combo ? (String(opts.range) === 'all' ? 'chain' : 'pair') : RANGES.includes(String(opts.range)) ? String(opts.range) : '1';
    const boxes = [];
    if (combo) {
      // 위 옥타브 1도마다 모양을 바꿔 가며 잇는다 (pair는 두 상자에서 멈춤)
      const chainFrom = (a) => {
        const out = [a];
        for (let b = a; out.length < 8 && !(range === 'pair' && out.length === 2);) {
          b = nextBox(b, combo[out.length % 2], ak, letters);
          if (!b) break;
          out.push(b);
        }
        return out;
      };
      if (range === 'chain') boxesOn(fam, combo[0], ak, letters, string).forEach((a) => boxes.push(...chainFrom(a)));
      else {
        const a = firstBox(fam, combo[0], ak, letters, string);
        if (a) boxes.push(...chainFrom(a));
      }
    } else if (range === 'all') {
      const step = SHAPES[fam][shapeId].octave;
      for (let s = 6; s >= 1; s--) if (mod(string - s, step) === 0) boxes.push(...boxesOn(fam, shapeId, ak, letters, s));
    } else {
      const a = firstBox(fam, shapeId, ak, letters, string);
      if (a) {
        boxes.push(a);
        if (range === '2') {
          const b = nextBox(a, shapeId, ak, letters);
          if (b) boxes.push(b);
        }
      }
    }
    return { boxes, family: fam, anchor: ak, string, asked, shape: shapeId, range };
  }

  /* 키 밖 음의 후보 자리 (같은 음높이 자리 둘 다): 상자 옥타브 안의 그 음높이 P에 대해
   *  P보다 반음 낮은 키 음 칸 +1(bend +1), 반음 높은 키 음 칸 −1(bend −1).
   *  옥타브 안에 둘 다 없을 때만(위쪽이 16프렛에 걸릴 때) 한 옥타브 아래·위 음높이로 찾는다.
   *  실제로 걸리는 건 마이너 키의 이끎음 하나: 1도 바로 아래 칸(1도 줄 −1). 예) E 마이너 2번 4번줄 14프렛의 D♯은 4번줄 13 */
  function bentCells(box, p) {
    const F = FB();
    const P0 = box.root.midi + mod(p - box.root.midi, 12);
    for (const P of [P0, P0 - 12, P0 + 12]) {
      const out = [];
      box.cells.forEach((c) => {
        const m = F.midiAt(c.string, c.fret);
        if (m === P - 1 && okFret(c.fret + 1)) out.push({ string: c.string, fret: c.fret + 1, degree: c.degree, bend: 1, letter: c.letter });
        if (m === P + 1 && okFret(c.fret - 1)) out.push({ string: c.string, fret: c.fret - 1, degree: c.degree, bend: -1, letter: c.letter });
      });
      if (out.length) return out;
    }
    return [];
  }
  const strip = (c) => ({ string: c.string, fret: c.fret, degree: c.degree, bend: c.bend });
  /* 상자 안에서 음 하나(pc)가 나오는 자리들 [{ string, fret, degree, bend }]
   *  키 음이면 그 칸 하나(bend 0). 키 밖 음은 위의 후보 자리 전부(같은 자리는 하나로): 같은 줄 두 음 사이면 한 곳,
   *  줄을 넘어가는 곳이면 두 곳(C 1번의 D♯은 6번줄 11과 5번줄 6, 같은 D♯3). 잘린 상자에 없으면 []
   *  (키 음은 그 칸에서만: 잘려서 빠진 키 음을 옆 칸에서 빌려 오지 않는다) */
  function cellsOf(box, pc) {
    const p = mod(pc, 12);
    const direct = box.cells.find((c) => c.pc === p);
    if (direct) return [{ string: direct.string, fret: direct.fret, degree: direct.degree, bend: 0 }];
    if (box.scale.includes(p)) return [];
    const out = bentCells(box, p);
    return out.filter((c, i) => out.findIndex((d) => d.string === c.string && d.fret === c.fret) === i).map(strip);
  }
  /* 한 자리만 고를 때 (점검·예전 방식): 표기 글자가 같은 키 음 쪽 (C♯은 C 칸 오른쪽, E♭은 E 칸 왼쪽),
   *  글자가 안 맞으면 ♭은 위 음에서, 나머지는 아래 음에서. 없으면 null */
  function cellOf(box, pc, spell) {
    const p = mod(pc, 12);
    const direct = box.cells.find((c) => c.pc === p);
    if (direct) return { string: direct.string, fret: direct.fret, degree: direct.degree, bend: 0 };
    if (box.scale.includes(p)) return null;
    const cand = bentCells(box, p);
    const up = cand.find((c) => c.bend > 0), down = cand.find((c) => c.bend < 0);
    let pick;
    if (spell && up && up.letter === spell.letter) pick = up;
    else if (spell && down && down.letter === spell.letter) pick = down;
    else if (up && down) pick = spell && spell.acc < 0 ? down : up;
    else pick = up || down;
    return pick ? strip(pick) : null;
  }

  // 그리기용: 줄마다 [가장 낮은 프렛, 가장 높은 프렛] (1번줄부터)
  function rowsOf(box) {
    const m = new Map();
    box.cells.forEach((c) => {
      const r = m.get(c.string) || { string: c.string, lo: c.fret, hi: c.fret };
      r.lo = Math.min(r.lo, c.fret);
      r.hi = Math.max(r.hi, c.fret);
      m.set(c.string, r);
    });
    return [...m.values()].sort((a, b) => a.string - b.string);
  }

  /* 키(상자) 기준 도수 이름 (메이저 스케일과의 반음 차이로 변화표: C 키 F♯ = ♯4, G♭ = ♭5 · A 마이너 C = ♭3, G = ♭7, G♯ = 7)
   *  - 키 안의 음(마이너는 이끎음까지)은 음높이로 센다. 코드톤 이름은 C♭ → B, F𝄪 → G처럼 줄여 적혀 있어서
   *    글자로 세면 G♭ 키의 IV가 ♯3, G♯ 마이너의 이끎음이 ♭1로 나왔다
   *  - 키 밖의 음은 적힌 글자로 센다(코드가 정한 이름: C 키 F♯ = ♯4, G♭ = ♭5). 그래도 겹변화표가 나오면 음높이로 */
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const BY_SEMIS = [[1, 0], [2, -1], [2, 0], [3, -1], [3, 0], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0], [7, -1], [7, 0]];
  const label = (deg, acc) => (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc)) + deg;
  function degreeLabel(pc, spell, key) {
    const T = TH();
    const semis = mod(pc - key.pc, 12);
    const inKey = T.keyScale(key).some((sp) => T.pcOf(sp) === mod(pc, 12)) || (key.mode === 'minor' && semis === 11);
    const bySemis = () => label(...BY_SEMIS[semis]);
    if (inKey || !spell) return bySemis();
    const tonic = T.keyTonic(key.pc, key.mode);
    const ld = mod(T.LETTERS.indexOf(spell.letter) - T.LETTERS.indexOf(tonic.letter), 7);
    const acc = mod(pc - key.pc - MAJOR[ld] + 6, 12) - 6;
    return Math.abs(acc) >= 2 ? bySemis() : label(ld + 1, acc);
  }

  TT.shapes = { SHAPES, SEMIS, SHAPE_IDS, COMBOS, RANGES, familyOf, anchorKey, stringsFor, boxAt, firstBox, nextBox, boxesFor, cellOf, rowsOf, degreeLabel, cellsOf };
})(typeof window !== 'undefined' ? window : globalThis);
