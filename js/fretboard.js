/*
 * fretboard.js — 지판 모듈
 *  - 기타 표준 튜닝에서 (줄, 프렛) ↔ 음높이(MIDI 번호)
 *  - 1번줄 = 가장 가는 줄(E4), 6번줄 = 가장 굵은 줄(E2). 가온 C = C4 = MIDI 60
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  const TUNING = [64, 59, 55, 50, 45, 40]; // 1번줄 E4, 2번줄 B3, 3번줄 G3, 4번줄 D3, 5번줄 A2, 6번줄 E2
  const OPEN_NAMES = ['E', 'B', 'G', 'D', 'A', 'E'];
  const STRINGS = [1, 2, 3, 4, 5, 6];
  const MAX_FRET = 15;

  const midiAt = (string, fret) => TUNING[string - 1] + fret;

  // 표기된 음이름 기준 옥타브 (B♯3과 C4는 같은 음높이)
  function octaveOf(midi, spell) {
    return Math.round((midi - spell.acc - TT.theory.LETTER_PC[spell.letter]) / 12) - 1;
  }
  const noteName = (midi, spell, fancy = true) => TT.theory.spellText(spell, fancy) + octaveOf(midi, spell);
  const placeLabel = (string, fret) => (fret === 0 ? `${string}번줄 개방현` : `${string}번줄 ${fret}프렛`);

  // 같은 음높이가 나오는 모든 자리
  function placesOf(midi, maxFret = MAX_FRET) {
    const out = [];
    STRINGS.forEach((s) => {
      const f = midi - midiAt(s, 0);
      if (f >= 0 && f <= maxFret) out.push({ string: s, fret: f });
    });
    return out;
  }

  TT.fretboard = { TUNING, OPEN_NAMES, STRINGS, MAX_FRET, midiAt, octaveOf, noteName, placeLabel, placesOf };
})(typeof window !== 'undefined' ? window : globalThis);
