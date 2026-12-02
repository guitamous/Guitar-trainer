/*
 * coach.js — 플레잉 코치
 *  - 뼈대: 1박에 칠 목표음. 모든 단계가 같은 가이드톤 라인(가이드톤 · 가까운 음)을 쓴다 (엔진의 규칙 방식)
 *  - 살: 나머지 박. 정해진 음을 치라는 게 아니라, 단계마다 쓸 재료를 지판에 보여 주는 가이드
 *  - 단계: 안정 → 불안정 6단계. 단계 하나를 정한 마디 수만큼(기본 4마디 × 6단계 = 24마디), 끝나면 처음으로
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const FB = () => TT.fretboard;

  /* material: 지판에 보여 줄 재료
   *  none 없음 / chord 지금 코드의 코드톤 / tension 코드톤 + 텐션 / scale 코드톤 + 나머지 스케일 음
   *  approach 다음 목표음의 반음 아래·위 / enclosure 다음 목표음의 위 스케일 음(1)·아래 반음(2)
   * level: 불안정한 정도 1~5 */
  const STAGES = Object.freeze([
    { id: 'land', name: '가이드톤 착지', level: 1, material: 'none',
      how: '1박에 목표음(3·7도)으로 착지하고 길게 끌어요. 나머지 박은 쉬어도 돼요.' },
    { id: 'arpeggio', name: '코드톤 아르페지오', level: 2, material: 'chord',
      how: '1박에 착지한 다음, 남은 박을 지금 코드의 코드톤으로 채워요.' },
    { id: 'tension', name: '텐션 더하기', level: 2, material: 'tension',
      how: '코드톤에 텐션을 섞어서 채워요. 텐션은 약박에 두고, 1박은 목표음으로 착지해요.' },
    { id: 'scale', name: '스케일 경과음', level: 3, material: 'scale',
      how: '코드톤 사이를 스케일 음으로 이어서 다음 목표음까지 걸어가요. 강박엔 코드톤, 약박엔 스케일 음.' },
    { id: 'approach', name: '반음 어프로치', level: 4, material: 'approach',
      how: '다음 목표음 바로 앞에서 반음 아래(↑)나 반음 위(↓) 음을 하나 거쳐 착지해요. 비화성음으로 벗어났다 돌아오기 ①' },
    { id: 'enclosure', name: '감싸기', level: 5, material: 'enclosure',
      how: '다음 목표음을 위 스케일 음(1) → 아래 반음(2) → 목표음 순서로 감싸서 착지해요. 비화성음으로 벗어났다 돌아오기 ②' },
  ]);
  const SKELETON = Object.freeze({ tones: 'guide', motion: 'near' }); // 모든 단계 공통 뼈대: 가이드톤 라인
  const BAR_CHOICES = Object.freeze([2, 4, 8]);
  const NEXT_TARGET_MATERIALS = ['approach', 'enclosure']; // 다음 목표음을 향하는 재료

  // 반복을 이어서 센 마디 번호 → 단계. coachStage가 단계 id면 그 단계만 계속
  function stageAt(globalBar, params) {
    const bars = BAR_CHOICES.includes(Number(params.coachBars)) ? Number(params.coachBars) : 4;
    const fixed = STAGES.findIndex((s) => s.id === params.coachStage);
    if (fixed >= 0) return { index: fixed, stage: STAGES[fixed], fixed: true, stageBars: bars, barInStage: globalBar % bars };
    const index = Math.floor(globalBar / bars) % STAGES.length;
    return { index, stage: STAGES[index], fixed: false, stageBars: bars, barInStage: globalBar % bars };
  }

  // midi 음을 칠 자리: 연습 범위 안을 먼저, 없으면 범위 밖 1프렛까지(손가락 벌리기). 고른 줄 범위 밖의 줄은 마지막에.
  // 같은 줄·가까운 프렛일수록 좋게
  function placeNear(midi, anchor, position) {
    let best = null;
    let bestCost = Infinity;
    const [s0, s1] = position.strings || [1, 6];
    FB().placesOf(midi).forEach((pl) => {
      const out = position.type === 'all' ? 0 : Math.max(0, position.start - pl.fret, pl.fret - position.end);
      if (out > 1) return;
      const offString = pl.string < s0 || pl.string > s1 ? 20 : 0;
      const cost = out * 10 + offString + (pl.string === anchor.string ? 0 : 1) + Math.abs(pl.fret - anchor.fret) * 0.3;
      if (cost < bestCost) { best = pl; bestCost = cost; }
    });
    return best;
  }

  // 반음 이웃의 이름: 아래 음은 아래 글자를 올려서(D♯→E), 위 음은 위 글자를 내려서(F→E, E♭→D). E♯·B♯·C♭·F♭은 피한다
  const AWKWARD = { 'E#': 'F', 'B#': 'C', Cb: 'B', Fb: 'E' };
  function neighborSpell(spell, dir) {
    const T = TH();
    const letter = T.LETTERS[(T.LETTERS.indexOf(spell.letter) + (dir < 0 ? 6 : 1)) % 7];
    const pc = T.mod(T.pcOf(spell) + dir, 12);
    const sp = { letter, acc: T.mod(pc - T.LETTER_PC[letter] + 6, 12) - 6 };
    const alt = AWKWARD[T.spellText(sp, false)];
    if (alt) return { letter: alt, acc: 0 };
    return T.simplify(sp);
  }

  // 다음 목표음 위로 가장 가까운 스케일 음 (다음 코드의 스케일)
  function scaleStepAbove(targetMidi, scale) {
    let best = null;
    scale.tones.forEach((tn) => {
      const d = TH().mod(tn.pc - targetMidi, 12);
      if (d && (!best || d < best.d)) best = { d, tone: tn };
    });
    return best;
  }

  // 지판 칸들: 프렛 [lo, hi] × 줄 [위, 아래]
  function neckCells(lo, hi, strings = [1, 6]) {
    const out = [];
    FB().STRINGS.forEach((s) => {
      if (s < strings[0] || s > strings[1]) return;
      for (let f = Math.max(0, lo); f <= Math.min(FB().MAX_FRET, hi); f++) out.push({ string: s, fret: f, midi: FB().midiAt(s, f) });
    });
    return out;
  }
  // 재료를 보여 줄 칸: 4프렛 범위면 그 범위, 전체 지판이면 목표음 둘레 4프렛(검지를 목표음 한 프렛 아래에 둔 손 모양)
  function zoneCells(step) {
    const pos = step.position;
    if (pos.type !== 'all') return pos.cells;
    const lo = Math.max(0, Math.min(FB().MAX_FRET - 3, step.target.fret - 1));
    return neckCells(lo, lo + 3, pos.strings);
  }
  // 칸들 가운데 스케일의 want 종류('chord'·'tension'·'scale') 음이 나오는 칸 표시. skip(칸)이 참이면 뺀다
  function markCells(cells, scale, want, skip) {
    const byPc = new Map(scale.tones.filter((x) => want.includes(x.kind)).map((x) => [x.pc, x]));
    const out = [];
    cells.forEach((c) => {
      if (skip && skip(c)) return;
      const tone = byPc.get(c.midi % 12);
      if (!tone) return;
      out.push({
        string: c.string, fret: c.fret, midi: c.midi, kind: tone.kind, guide: tone.kind === 'chord' && !!tone.guide,
        label: tone.degree, note: tone.name, name: FB().noteName(c.midi, tone.spell),
      });
    });
    return out;
  }
  const WANT = { chord: ['chord'], tension: ['chord', 'tension'], scale: ['chord', 'tension', 'scale'] };
  // 지금 코드에서 보여 줄 재료 (지금 목표음 자리는 빼고). 스케일 단계에서는 텐션도 '스케일 음'으로 묶는다
  function chordMaterials(step, scale, material) {
    const t = step.target;
    return markCells(zoneCells(step), scale, WANT[material], (c) => c.string === t.string && c.fret === t.fret)
      .map((m) => (material === 'scale' && m.kind !== 'chord' ? Object.assign(m, { kind: 'scale' }) : m));
  }

  // 코드 스케일: 키를 알면 키 기준(키 스케일을 코드에 맞게 휜 것), 모르면 코드 종류 기본
  const scaleFor = (chord, nextChord, key) => (key ? TH().keyChordScale(chord, key) : TH().chordScale(chord, nextChord));

  // 다음 목표음을 향하는 재료: 반음 어프로치(아래 ↑·위 ↓) 또는 감싸기(위 스케일 음 1 → 아래 반음 2)
  function nextTargetMaterials(next, afterNextChord, material, key) {
    const nt = next.target;
    const lower = { midi: nt.midi - 1, spell: neighborSpell(nt.tone.spell, -1) };
    let items;
    if (material === 'approach') {
      items = [
        Object.assign(lower, { mark: '↑', label: '반음 아래' }),
        { midi: nt.midi + 1, spell: neighborSpell(nt.tone.spell, 1), mark: '↓', label: '반음 위' },
      ];
    } else {
      const up = scaleStepAbove(nt.midi, scaleFor(next.chord, afterNextChord, key));
      items = [
        { midi: nt.midi + up.d, spell: up.tone.spell, mark: '1', label: `위 스케일 음(${up.tone.degree})` },
        Object.assign(lower, { mark: '2', label: '아래 반음' }),
      ];
    }
    const out = [];
    items.forEach((it) => {
      const pl = placeNear(it.midi, nt, next.position);
      if (!pl) return; // 기타 음역 밖(6번줄 개방현보다 아래 등)
      out.push({
        string: pl.string, fret: pl.fret, midi: it.midi, kind: material, mark: it.mark, label: it.label,
        note: TH().spellText(it.spell), name: FB().noteName(it.midi, it.spell),
      });
    });
    return out;
  }

  // k번째 코드에서 보여 줄 코치 정보. 코치 방식이 아니면 null
  function view(eng, k) {
    const step = eng.get(k);
    if (!step.coach) return null;
    const next = eng.get(k + 1);
    const afterNextChord = eng.slots[(k + 2) % eng.slots.length].chord;
    const c = step.coach;
    const material = c.stage.material;
    const scale = scaleFor(step.chord, next.chord, eng.key);
    let materials = [];
    if (['chord', 'tension', 'scale'].includes(material)) materials = chordMaterials(step, scale, material);
    else if (NEXT_TARGET_MATERIALS.includes(material)) materials = nextTargetMaterials(next, afterNextChord, material, eng.key);
    return {
      index: c.index, stage: c.stage, fixed: c.fixed, stageBars: c.stageBars, barInStage: c.barInStage,
      count: STAGES.length, scale, materials,
      needsNext: NEXT_TARGET_MATERIALS.includes(material),
      nextStage: next.coach && next.coach.index !== c.index ? next.coach.stage : null,
    };
  }

  TT.coach = { STAGES, SKELETON, BAR_CHOICES, WANT, stageAt, view, placeNear, neighborSpell, scaleStepAbove, scaleFor, neckCells, zoneCells, markCells };
})(typeof window !== 'undefined' ? window : globalThis);
