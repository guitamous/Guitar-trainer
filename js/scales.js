/*
 * scales.js — 코드마다 스케일 고르기 (12-17 밤, 화면 없이 돈다. 화면은 app.js의 cmScale… · 지판)
 *  사용자: "코드 2개를 정하면 도수의 길에서 열리는게 있고 닫히는게 있어 / 닫히는건 진짜 못치는 길이고 … D아이오니안은 못칠꺼아니야"
 *          "따로 고르는게 맞는것같고" (코드마다) · "'코드마다 스케일 고르기'를 만들자는거잖아? + 타겟음 정하기..."
 *  - 스케일은 코드의 근음에서 센다. 열림 = 코드톤(완전5도는 빼도 됨)이 다 스케일 안. 닫힘 = 코드와 부딪힘
 *  - tonesFor: theory.keyChordScale과 같은 꼴의 음 목록 (pc · semis · label · spell · name · degree · kind · role · guide)
 *    kind: 코드톤 chord · 그 밖 tension · 코드톤 반음 위(도미넌트는 11만) scale(어보이드)
 *  - 크로매틱은 뺐다 (12-17 밤, 사용자: "크로메틱은 의미없는데 없애버려")
 *  - 12-17 밤 먼저 만든 '도수의 길'(출발음 → 도착음 사이를 다 찍어 줌)은 쳐 보고 접었다
 *    (사용자: "진짜 무식하게 따라가고 땡이었어" · "생각을 해야지 기타를 칠수밖에 없다는걸 알았어"). 스케일 목록 · 뼈대 표는 여기로
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;

  const BASE = [0, 2, 4, 5, 7, 9, 11];
  const parseDeg = (deg) => {
    const m = /^(𝄫|♭|♯|)([1-7])$/.exec(deg);
    if (!m) throw new Error('도수 글: ' + deg);
    return { acc: { '𝄫': -2, '♭': -1, '♯': 1, '': 0 }[m[1]], num: Number(m[2]) };
  };
  function semisOf(deg) { const d = parseDeg(deg); return mod(BASE[d.num - 1] + d.acc, 12); }

  // color: 그 스케일을 고르면 반주 화음에 얹을 특징 텐션 (12-17 밤, 사용자: "5에서 프리지안 도미넌트를 고를 수 있게돼있던데 그러면 코드도 텐션을 넣어주는건 어때?").
  //  그 코드에서 텐션(코드톤 · 어보이드가 아닌 음)일 때만 얹는다
  const SCALES = Object.freeze([
    { id: 'ionian', name: '이오니안', degs: ['1', '2', '3', '4', '5', '6', '7'], color: ['9', '13'] },
    { id: 'dorian', name: '도리안', degs: ['1', '2', '♭3', '4', '5', '6', '♭7'], color: ['9', '13'] },
    { id: 'phrygian', name: '프리지안', degs: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'], color: ['♭9', '11'] },
    { id: 'lydian', name: '리디안', degs: ['1', '2', '3', '♯4', '5', '6', '7'], color: ['9', '♯11'] },
    { id: 'mixolydian', name: '믹솔리디안', degs: ['1', '2', '3', '4', '5', '6', '♭7'], color: ['9', '13'] },
    { id: 'aeolian', name: '에올리안', degs: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], color: ['9', '♭13'] },
    { id: 'locrian', name: '로크리안', degs: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'], color: ['11', '♭13'] },
    { id: 'harm-minor', name: '하모닉 마이너', degs: ['1', '2', '♭3', '4', '5', '♭6', '7'], color: ['9', '♭13'] },
    { id: 'phryg-dom', name: '프리지안 도미넌트', degs: ['1', '♭2', '3', '4', '5', '♭6', '♭7'], color: ['♭9', '♭13'] },
    { id: 'mel-minor', name: '멜로딕 마이너', degs: ['1', '2', '♭3', '4', '5', '6', '7'], color: ['9', '13'] },
    { id: 'lyd-dom', name: '리디안 도미넌트', degs: ['1', '2', '3', '♯4', '5', '6', '♭7'], color: ['9', '♯11'] },
    { id: 'altered', name: '얼터드', degs: ['1', '♭2', '♯2', '3', '♭5', '♯5', '♭7'], color: ['♯9', '♭13'] },
    { id: 'locrian-n2', name: '로크리안♮2', degs: ['1', '2', '♭3', '4', '♭5', '♭6', '♭7'], color: ['9', '11'] },
    { id: 'dim-hw', name: '디미니시 반-온', degs: ['1', '♭2', '♯2', '3', '♯4', '5', '6', '♭7'], color: ['♭9', '13'] },
    { id: 'dim-wh', name: '디미니시 온-반', degs: ['1', '2', '♭3', '4', '♭5', '♯5', '6', '7'], color: ['9', '11'] },
    { id: 'whole', name: '홀톤', degs: ['1', '2', '3', '♯4', '♯5', '♭7'], color: ['9', '♯11'] },
    { id: 'blues', name: '블루스', degs: ['1', '♭3', '4', '♭5', '5', '♭7'], color: ['♯9', '11'] },
    { id: 'maj-penta', name: '메이저 펜타', degs: ['1', '2', '3', '5', '6'], color: ['9', '13'] },
    { id: 'min-penta', name: '마이너 펜타', degs: ['1', '♭3', '4', '5', '♭7'], color: ['11'] },
    { id: 'bebop-dom', name: '비밥 도미넌트', degs: ['1', '2', '3', '4', '5', '6', '♭7', '7'], color: ['9', '13'] },
    { id: 'bebop-maj', name: '비밥 메이저', degs: ['1', '2', '3', '4', '5', '♯5', '6', '7'], color: ['9', '13'] },
  ]);
  const byId = (id) => SCALES.find((s) => s.id === id) || null;
  const semisSet = (sc) => new Set(sc.degs.map(semisOf));

  /* 맞나: 'open' 열림 · 'loose' 칠 수는 있지만 권하지 않음 (흐리게) · 'closed' 닫힘 (코드와 부딪힘)
   *  열림 = 코드톤이 다 있고(도미넌트는 완전5도가 없어도: 얼터드 · 홀톤) 코드와 부딪히는 음이 없다:
   *   마이너 3도 코드에 장3도 · 도미넌트가 아닌 장3도 코드에 ♭3 · ♭7 코드(도미넌트 말고)에 장7 · 장7 코드에 ♭7 · ♭5 코드에 완전5도
   *  흐림 = 블루스 · 마이너 펜타를 도미넌트 위에 (사용자: "블루스를 치든 추천하진않지만 길은 보여주고") */
  function fit(chord, id) {
    const sc = byId(id);
    if (!sc || !chord) return 'closed';
    const have = semisSet(sc);
    const tones = new Set(chord.tones.map((t) => mod(t.semis, 12)));
    const dom = /^7/.test(chord.quality);
    const allIn = [...tones].every((x) => have.has(x) || (dom && x === 7));
    const clash = (tones.has(3) && !tones.has(4) && have.has(4)) || (tones.has(4) && !dom && have.has(3))
      || (tones.has(10) && !dom && have.has(11)) || (tones.has(11) && have.has(10))
      || (tones.has(6) && !tones.has(7) && !dom && have.has(7)); // ♭5 코드(m7♭5 · dim)에 완전5도
    if (allIn && !clash) return 'open';
    if (dom && (id === 'blues' || id === 'min-penta')) return 'loose';
    return 'closed';
  }
  const opens = (chord, id) => fit(chord, id) !== 'closed';
  // 스케일 음 → 코드 기준 이름 (코드톤은 코드의 이름, 그 밖은 2 · 4 · 6을 9 · 11 · 13으로)
  const TENSION = { 1: '1', 2: '9', 3: '3', 4: '11', 5: '5', 6: '13', 7: '7' };
  function tonesFor(chord, id) {
    const sc = byId(id);
    if (!sc || !chord) return null;
    const ct = new Map(chord.tones.map((t) => [mod(t.semis, 12), t]));
    const dominant = /^7/.test(chord.quality);
    const sus = /sus/.test(chord.quality);
    const out = [];
    sc.degs.forEach((deg) => {
      const semis = semisOf(deg);
      const c = ct.get(semis);
      if (c) { out.push(Object.assign({}, c, { kind: 'chord', semis })); return; }
      const d = parseDeg(deg);
      let label = (d.acc > 0 ? '#' : d.acc < 0 ? 'b'.repeat(-d.acc) : '') + TENSION[d.num];
      if (dominant && semis === 3) label = '#9'; // 도미넌트 위의 단3도는 ♯9 (블루스)
      if (dominant && semis === 8) label = 'b13'; // 도미넌트 위의 ♯5는 ♭13 (얼터드 · 홀톤: 코드 글 G7(♭13)과 같게)
      const spell = TH().spellInterval(chord.root, d.num, semis);
      const avoid = sus ? semis === 4 : dominant ? semis === 5 : chord.tones.some((t) => mod(semis - t.semis, 12) === 1);
      out.push({ pc: mod(chord.rootPc + semis, 12), semis, label, spell, name: TH().spellText(spell), degree: TH().pretty(label), kind: avoid ? 'scale' : 'tension', guide: false });
    });
    return out.sort((a, b) => a.semis - b.semis);
  }
  // 반주에 얹을 텐션: color 가운데 그 코드에서 텐션인 것 ('♭9' 식)
  function colorTensions(chord, id) {
    const sc = byId(id);
    const tones = sc && sc.color ? tonesFor(chord, id) : null;
    if (!tones) return [];
    return sc.color.filter((c) => tones.some((t) => t.degree === c && t.kind === 'tension'));
  }
  // 타겟 도수 이름 맞추기 (♭3 · b3 · 3 → 같은 꼴로)
  const normDeg = (d) => String(d == null ? '' : d).replace(/b/g, '♭').replace(/#/g, '♯');

  TT.scales = { SCALES, byId, semisOf, fit, opens, tonesFor, colorTensions, normDeg };
})(typeof window !== 'undefined' ? window : globalThis);
