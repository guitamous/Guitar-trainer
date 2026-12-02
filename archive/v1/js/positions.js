/*
 * positions.js — 포지션 모듈
 *  - 포지션 = 프렛 범위 × 줄 범위. 스케일 음으로 거르지 않는다.
 *  - 프렛: 4프렛 범위(한 손가락 한 프렛) 또는 전체 지판
 *    4프렛 범위 안에서는 같은 음높이가 한 자리에만 나온다 (인접한 줄 간격이 4~5반음이라서)
 *  - 줄: 1~6번줄 중 일부만 (예: 1~2번줄만 쓰면 지판을 가로로 훑는 연습)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const FB = () => TT.fretboard;

  const WINDOW_SIZE = 4;
  const MAX_START = 12; // 12~15프렛까지
  const ALL_STRINGS = Object.freeze([1, 6]);

  // 줄 범위 다듬기: [위 줄, 아래 줄] (1 = 가장 가는 줄). 거꾸로 들어오면 바로잡는다
  function normStrings(strings) {
    const a = Math.max(1, Math.min(6, Math.floor(strings && strings[0]) || 1));
    const b = Math.max(1, Math.min(6, Math.floor(strings && strings[1]) || 6));
    return a <= b ? [a, b] : [b, a];
  }
  const allStrings = (s) => s[0] === 1 && s[1] === 6;
  const stringsLabel = (s) => (s[0] === s[1] ? `${s[0]}번줄만` : `${s[0]}~${s[1]}번줄`);

  function make(type, start, end, label, strings) {
    const s = normStrings(strings);
    const cells = [];
    FB().STRINGS.forEach((str) => {
      if (str < s[0] || str > s[1]) return;
      for (let f = start; f <= end; f++) cells.push({ string: str, fret: f, midi: FB().midiAt(str, f) });
    });
    const midis = cells.map((c) => c.midi);
    return {
      type, start, end, strings: s, cells,
      label: allStrings(s) ? label : `${label}, ${stringsLabel(s)}`,
      centerMidi: (Math.min(...midis) + Math.max(...midis)) / 2,
      centerFret: (start + end) / 2,
    };
  }

  function windowAt(start, strings = ALL_STRINGS) {
    const s = Math.max(0, Math.min(MAX_START, Math.floor(start)));
    const e = s + WINDOW_SIZE - 1;
    return make('window', s, e, s === 0 ? '0~3프렛 (개방현 포함)' : `${s}~${e}프렛`, strings);
  }
  const fullNeck = (strings = ALL_STRINGS) => make('all', 0, FB().MAX_FRET, '전체 지판', strings);
  const fromSetting = (value, strings = ALL_STRINGS) => (value === 'all' ? fullNeck(strings) : windowAt(parseInt(value, 10) || 0, strings));
  const contains = (pos, string, fret) => fret >= pos.start && fret <= pos.end
    && string >= pos.strings[0] && string <= pos.strings[1];

  /* pc 음을 칠 수 있는 자리 (멜로디 방식·탐구처럼 음이 정해진 경우)
   *  범위 안 + 4프렛 범위면 양옆 1프렛(손가락 벌리기, stretch). 4프렛 범위에는 빈 음높이가 있어서(5~8프렛의 B3)
   *  그 음 때문에 옥타브를 건너뛰지 않게 한다. 그래도 없으면 같은 줄 범위의 전체 지판, 그다음 모든 줄 (outside) */
  function pitchPlaces(pos, pc) {
    const has = (c) => c.midi % 12 === pc;
    const cells = pos.cells.filter(has).map((c) => Object.assign({ stretch: false }, c));
    if (pos.type === 'window') {
      for (let s = pos.strings[0]; s <= pos.strings[1]; s++) {
        [pos.start - 1, pos.end + 1].forEach((f) => {
          if (f < 0 || f > FB().MAX_FRET) return;
          const midi = FB().midiAt(s, f);
          if (midi % 12 === pc) cells.push({ string: s, fret: f, midi, stretch: true });
        });
      }
    }
    if (cells.length) return { cells, outside: false };
    let far = fullNeck(pos.strings).cells.filter(has);
    if (!far.length) far = fullNeck().cells.filter(has);
    return { cells: nearestOutside(pos, far).map((c) => Object.assign({ stretch: false }, c)), outside: true };
  }
  // 범위 밖 자리 가운데 범위에서 프렛 거리가 가장 가까운 것들만 (좁은 줄 범위에 코드톤·멜로디 음이 없을 때 '가장 가까운 자리')
  function nearestOutside(pos, cells) {
    if (!cells.length || pos.type !== 'window') return cells;
    const dist = (c) => Math.max(0, pos.start - c.fret, c.fret - pos.end);
    const d = Math.min(...cells.map(dist));
    return cells.filter((c) => dist(c) === d);
  }
  // pc 음 가운데 ref에 가장 가까운 음높이. 같으면 범위 가운데 쪽, 그래도 같으면 낮은 음 (엔진 nearestTo와 같은 규칙)
  // cells: 그 음높이가 나오는 자리들
  function nearestPitch(pos, pc, ref) {
    const { cells, outside } = pitchPlaces(pos, TT.theory.mod(pc, 12));
    const center = pos.centerMidi;
    let best = null;
    cells.forEach((c) => {
      if (best == null) { best = c.midi; return; }
      const d = Math.abs(c.midi - ref) - Math.abs(best - ref);
      const e = Math.abs(c.midi - center) - Math.abs(best - center);
      if (d < 0 || (d === 0 && (e < 0 || (e === 0 && c.midi < best)))) best = c.midi;
    });
    return { midi: best, outside, cells: cells.filter((c) => c.midi === best), all: cells };
  }

  // 반복(루프)마다 다음 포지션 시작 프렛
  function nextStart(prevStart, mode, rng) {
    if (mode === 'up') {
      const s = prevStart + 2;
      return s > MAX_START ? s - MAX_START : s;
    }
    if (mode === 'random') {
      let s;
      do { s = Math.floor(rng() * (MAX_START + 1)); } while (s === prevStart);
      return s;
    }
    return prevStart;
  }

  TT.positions = { WINDOW_SIZE, MAX_START, ALL_STRINGS, normStrings, windowAt, fullNeck, fromSetting, contains, nextStart, pitchPlaces, nearestPitch, nearestOutside };
})(typeof window !== 'undefined' ? window : globalThis);
