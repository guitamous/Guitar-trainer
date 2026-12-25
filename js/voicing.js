/*
 * voicing.js — 컴핑 · 코드 보이싱 (12-13, docs/comping.md). 화면 없음.
 *  사용자: "지판에서 점을 찍어서 만드는게 맞아. 코드 종류마다 보다는 메이져7코드가 기준이라면 그 기준에서 샾 플렛 이렇게쓸거야 단 이거는 절대 너무 이상하다 하는건 제외하기를 또 넣을꺼야"
 *          · "보이스리딩 잘 해주면 너무좋지 진짜 점점 살아나는 어플이 되는거지"
 *  - 보이싱 하나(틀) = 줄마다 코드의 몇 도: { id, name, notes: [[줄, 도수], …] }. C maj7을 기준으로 지판에 찍어 만든다.
 *    도수 '1' · '3' · '5' · '7'은 코드의 그 역할 음(근음 · 3도 · 5도 · 7도)으로 옮겨 간다: maj7 → 7이면 7도가 ♭7, m7이면 3도 · 7도가 ♭, m7♭5면 5도까지 ♭, 6 코드면 7도 자리가 6 …
 *    (그래서 maj7 하나로 모든 코드 종류가 저절로 생긴다). 텐션('9' · '13' · '♭9' …)은 근음에서 정한 거리 그대로.
 *  - 놓기: 그 틀을 이 코드에 놓을 수 있는 자리들 (다섯 프렛 칸 안에 다 들어가는 것만: 손이 안 닿는 것은 시스템이 뺀다)
 *  - 보이스 리딩: 곡의 코드마다 틀 × 자리 가운데, 앞 코드에서 가장 덜 움직이는 길을 곡 전체로 고른다 (가까이(손 박스) · 탑노트)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const mod = (n, m) => ((n % m) + m) % m;
  const FB = () => TT.fretboard;
  const OPEN = () => [0, 64, 59, 55, 50, 45, 40]; // 줄 번호 → 개방현 음높이 (1번줄 E4 … 6번줄 E2)
  const MAXF = () => (FB() ? FB().MAX_FRET : 15);
  const SPAN = 4; // 한 손에 잡는 칸: 가장 낮은 프렛 ~ 가장 높은 프렛이 네 칸 안 (다섯 프렛)

  // C maj7 기준으로 찍은 음 → 도수. 코드톤은 역할 이름, 그 밖은 근음에서의 거리 (텐션)
  const REF_DEG = { 0: '1', 4: '3', 7: '5', 11: '7', 2: '9', 5: '11', 9: '13', 1: '♭9', 3: '♯9', 6: '♯11', 8: '♭13', 10: '♭7' };
  const TENSION = { '9': 2, '11': 5, '13': 9, '♭9': 1, '♯9': 3, '♯11': 6, '♭13': 8, '♭7': 10, 'M3': 4, 'P5': 7, 'M7': 11, 'm3': 3, '6th': 9 }; // M3 · P5 · M7 · m3 · 6th: 코드 종류마다 고친 모양에서 그 코드의 역할 음이 아닌 음 (마이너 코드 위의 장3도 같은)
  const SHOW = { 'M3': '3', 'P5': '5', 'M7': '7', 'm3': '♭3', '6th': '6' };
  const ROLE = { '1': 'root', '3': 'third', '5': 'fifth', '7': 'seventh' };
  const degOfRef = (pc) => REF_DEG[mod(pc, 12)];

  // 이 코드에서 그 도수의 음이름(0 ~ 11). 코드에 그 역할 음이 없으면(3화음의 7도 · 7alt의 5도): 7도 → 근음 (근음을 겹친다), 5도 → 완전 5도
  // 텐션 도수 → 도수표의 열 (9 · 11 · 13). 코드(도수표에서 만든 것)가 그 열을 ♭ · ♯로 골랐으면 그쪽으로 (alt)
  const COL = { '9': '9', '♭9': '9', '♯9': '9', '11': '11', '♯11': '11', '13': '13', '♭13': '13' };
  const altOf = (deg, chord) => (chord && chord.alt && COL[deg] && chord.alt[COL[deg]]) || deg;
  function pcFor(deg, chord) {
    const r = chord.rootPc;
    if (ROLE[deg]) {
      const t = chord.tones.find((x) => x.role === ROLE[deg]);
      if (t) return t.pc;
      return deg === '5' ? mod(r + 7, 12) : r;
    }
    const d = altOf(deg, chord);
    return TENSION[d] != null ? mod(r + TENSION[d], 12) : null;
  }
  // 지판에 적을 글: 이 코드에서 실제로 몇 도인지 (♭3 · ♭7 · 6 · 4 …)
  const NAME_BY_SEMIS = ['1', '♭9', '9', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7'];
  function labelFor(deg, chord) {
    const pc = pcFor(deg, chord);
    if (pc == null) return '';
    const s = mod(pc - chord.rootPc, 12);
    if (!ROLE[deg]) { const d = altOf(deg, chord); return SHOW[d] || d; } // 텐션은 그 이름 그대로 (도수표에서 ♭ · ♯로 고른 열이면 그것)
    if (deg === '3') return s === 5 ? '4' : s === 2 ? '2' : NAME_BY_SEMIS[s];
    if (deg === '7') return s === 9 ? (chord.quality === 'dim7' ? '°7' : '6') : s === 0 ? '1' : NAME_BY_SEMIS[s];
    return NAME_BY_SEMIS[s];
  }

  /* 틀을 이 코드에 놓을 수 있는 자리들 → [{ w(칸의 첫 프렛), cells: [{ string, fret, deg, label, midi }], lo, hi, top(가장 높은 음), bottom }]
   *  칸 [w, w+4] 안에서 줄마다 그 음이 나는 프렛 (칸이 다섯 프렛이라 줄마다 하나뿐). 다 들어가는 칸만. 같은 자리가 여러 칸에서 나오면 하나로 */
  // 이 코드 종류에서 쓸 줄마다의 도수: 사용자가 그 종류만 고쳐 둔 모양(byQ)이 있으면 그것 (12-13, 사용자: "반프렛만 내려가야하는경우가있고 아예 다른줄 프렛으로 바꿔야하는경우들이 있어 손가락 모양때문에")
  const notesFor = (tpl, chord) => (tpl && tpl.byQ && chord && tpl.byQ[chord.quality]) || (tpl && tpl.notes);
  /* 음마다 자리 (매핑, 12-13, 사용자: "맨처음에는 C 자리만 보여서, 1도 고르기 부터 시작하는거야 그다음에 3도 3b도 고르기 각각 자리마다 일일히 눌러주는방식으로 매핑할래 5도고르기 그다음에 7도고르기"):
   *  보이싱 = { map: { '1': [줄, 프렛], '3': …, '♭3': …, '5' · '♭5' · '♯5', '7' · '♭7' · '6', 텐션 '9' · '♭9' · '♯9' · '11' · '♯11' · '13' · '♭13' } } (C 기준 자리).
   *  코드를 고르면 그 코드의 3도 · 5도 · 7도(와 도수표의 텐션)에 맞는 음의 자리를 모아 한 모양으로, 근음이 바뀌면 모양째 옮긴다.
   *  안 찍은 음(♭5를 안 찍었는데 m7♭5)은 같은 무리의 찍은 음(5)에서 같은 줄로 반음씩 옮긴 자리 (사용자: "반프렛만 내려가야하는경우") */
  const MAP_STEPS = [['1', ['1']], ['3', ['3', '♭3', '4']], ['5', ['5', '♭5', '♯5']], ['7', ['7', '♭7', '6']], ['9', ['9', '♭9', '♯9']], ['11', ['11', '♯11']], ['13', ['13', '♭13']]];
  const MAP_KEYS = [].concat(...MAP_STEPS.map((x) => x[1]));
  const KEY_SEMIS = { '1': 0, '3': 4, '♭3': 3, '4': 5, '5': 7, '♭5': 6, '♯5': 8, '7': 11, '♭7': 10, '6': 9, '9': 2, '♭9': 1, '♯9': 3, '11': 5, '♯11': 6, '13': 9, '♭13': 8 };
  const stepOf = (k) => (MAP_STEPS.find((x) => x[1].includes(k)) || [k, [k]]);
  // 이 코드에 쓸 음들: 근음 · 3도 무리(sus4면 11 · sus2면 9) · 5도 무리 · 7도 무리(6 · °7은 6) · 도수표에서 고른 텐션
  function keysFor(chord) {
    const ks = ['1'];
    const t = (role) => { const x = chord.tones.find((y) => y.role === role); return x ? mod(x.pc - chord.rootPc, 12) : null; };
    const th = t('third'); const fi = t('fifth'); const se = t('seventh');
    if (th != null) ks.push({ 4: '3', 3: '♭3', 5: '4', 2: '9' }[th]); // sus4는 3도 줄의 4 (12-13, 사용자: "3도위에 4있어야하는거아닌가? sus4용")
    if (fi != null) ks.push({ 7: '5', 6: '♭5', 8: '♯5' }[fi]);
    if (se != null) ks.push({ 11: '7', 10: '♭7', 9: '6' }[se]);
    if (chord.alt) Object.values(chord.alt).forEach((lab) => ks.push(lab));
    return ks.filter(Boolean);
  }
  // 그 음의 C 기준 자리: 찍은 것, 없으면 같은 무리의 찍은 음에서 같은 줄로 반음 차이만큼 (자동이면 auto)
  const SAME = { '4': '11', '11': '4', '6': '13', '13': '6', '♭5': '♯11', '♯11': '♭5', '♯5': '♭13', '♭13': '♯5' }; // 같은 음 (6 = 13 · ♭5 = ♯11 · ♯5 = ♭13): 한쪽만 찍었으면 그 자리
  function mapCell(map, k) {
    if (map[k]) return { string: map[k][0], fret: map[k][1], auto: false };
    if (SAME[k] && map[SAME[k]]) return { string: map[SAME[k]][0], fret: map[SAME[k]][1], auto: false };
    const sib = stepOf(k)[1].find((x) => map[x]);
    if (!sib) return null;
    const f = map[sib][1] + (KEY_SEMIS[k] - KEY_SEMIS[sib]);
    return f >= 0 && f <= MAXF() ? { string: map[sib][0], fret: f, auto: true } : null;
  }
  // 이 코드에 쓸 C 기준 자리들 (안 쓰는 줄 빼고) → [{ key, string, fret, auto }] 또는 null (두 음 아래 · 한 줄에 두 음)
  function baseCells(tpl, chord) {
    const skip = new Set(tpl.skip || []); // 안 쓰는 줄 (12-13, 사용자: "여기는 사실 5도음을 안쓸거거든? … 5도음 안씀을 누르고싶어 / 파워코드 찍는다면 1도 5도음외에는 나머지 안씀")
    const keys = keysFor(chord).filter((k) => !skip.has(stepOf(k)[0]));
    const base = keys.map((k) => { const c = mapCell(tpl.map, k); return c ? Object.assign({ key: k }, c) : null; }).filter(Boolean);
    if (base.length < 2) return null;
    if (new Set(base.map((c) => c.string)).size < base.length) return null; // 한 줄에 두 음이 되면 못 잡는 모양
    return base;
  }
  // C 기준 자리들을 이 코드의 근음만큼 모양째 옮긴 자리들
  /* 손가락 수 (12-13, 사용자: "Dm7에서 6번줄 D음부터 4번줄 3번줄 3도음 7도음 나오고 2번줄 11도음 1번줄 9도음 나오는데 이러면 근음을 못쳐 … 텐션 두개 들어가는모습이라면 웬만해서는 1도음을 포기하는 쪽을 봐야겠어 바레로 해결하지 못하는 부분에서는..!"):
   *  가장 낮은 프렛의 음들은 검지 하나로 바레, 나머지는 음마다 손가락 하나 (개방현은 0). 넷이 넘으면 못 잡는다 */
  const fingers = (cells) => {
    const fr = cells.map((c) => c.fret).filter((f) => f > 0);
    if (!fr.length) return 0;
    const lo = Math.min(...fr);
    return 1 + fr.filter((f) => f > lo).length;
  };
  function shapeAt(base, chord, extra = {}, fit = false) {
    const open = OPEN();
    const out = [];
    const d0 = mod(chord.rootPc, 12);
    [d0, d0 - 12, d0 + 12].forEach((d) => {
      let cells = base.map((c) => ({ string: c.string, fret: c.fret + d, deg: c.key, label: c.key, auto: c.auto, ten: !!c.ten, midi: open[c.string] + c.fret + d }));
      if (!cells.every((c) => c.fret >= 0 && c.fret <= MAXF())) return;
      let noRoot = false;
      if (fit && fingers(cells) > 4) { // 텐션을 넣어 손가락이 모자라면 근음을 뺀다 (바레로도 안 될 때). 그래도 모자라면 못 잡는 모양
        const rest = cells.filter((c) => c.label !== '1');
        if (rest.length === cells.length || rest.length < 3 || fingers(rest) > 4) return;
        cells = rest;
        noRoot = true;
      }
      const fr = cells.map((c) => c.fret).filter((f) => f > 0);
      const lo = fr.length ? Math.min(...fr) : 0;
      const hi = fr.length ? Math.max(...fr) : 0;
      const ms = cells.map((c) => c.midi);
      out.push(Object.assign({ w: lo, cells, lo, hi, top: Math.max(...ms), bottom: Math.min(...ms) }, extra, noRoot ? { noRoot: true } : {}));
    });
    return out;
  }
  function placementsMap(tpl, chord) {
    const base = baseCells(tpl, chord);
    return base ? shapeAt(base, chord) : [];
  }
  /* 텐션 알아서 (12-13, 사용자: "컴핑에서 텐션 알아서 쓰기 on off 하는건 어때" → "얘도 칸을 정해서 간단 복잡으로 가야할까 그러면...? 단계정해서 off부터.."):
   *  코드 종류마다 어울리는 텐션 (M7 · 6: 9 · 13 / 7: 9 · 13, 다음 코드가 마이너면 ♭9 · ♭13 / m7 · m6: 9 · 11 / m7♭5: 11 · ♭13 / °7 · dim: 없음) + 악보에 적힌 텐션(C9 · G13).
   *  사용자가 그 텐션 자리를 찍어 두었고 그 줄을 안 쓰는 줄로 두지 않았을 때만. 넣는 법: 그 텐션의 줄이 비어 있으면(쉘 보이싱의 5도 ✕ 줄 같은) 더하고,
   *  아니면 바꿔 끼운다 (9 · ♭9는 근음 자리, 11 · 13 · ♭13은 5도 자리. 그 줄의 음이 그것일 때만) */
  const TEN_OK = { maj7: ['9', '13'], 6: ['9', '13'], maj: ['9', '13'], 7: ['9', '13'], '7sus4': ['9', '13'], m7: ['9', '11'], m6: ['9', '11'], mMaj7: ['9', '11'], m: ['9', '11'], m7b5: ['11', '♭13'], '7b5': ['9'], '7#5': ['9'], aug: ['9'] };
  const REPL = { '9': ['1'], '♭9': ['1'], '♯9': ['1'], '11': ['5', '♭5', '♯5'], '♯11': ['5'], '13': ['5', '♭5', '♯5'], '♭13': ['5', '♭5', '♯5'] };
  function writtenTensions(chord) { // 악보에 적힌 텐션 (C9 → 9 · G7(♭9,13) → ♭9 13). 7 · 6 같은 코드 이름의 숫자는 빼고
    const sym = String((chord && chord.symbol) || '').replace(/^[A-G][♯♭#b]?/, '');
    const out = [];
    (sym.match(/(♭|♯|b|#)?(9|11|13)/g) || []).forEach((x) => out.push(x.replace('b', '♭').replace('#', '♯')));
    return out;
  }
  // 많이(4)에서 더 쓰는 색 (12-13, 사용자: "마지막단계 수준에서는 이텐션 저텐션 막 생쇼해놓으면 어때? … 최대한 이것저것 지저분해도 많이잡게끔")
  const CLASH = [['9', '♭9'], ['9', '♯9'], ['13', '♭13']]; // 같이 쌓지 않는 것 (반음 부딪힘)
  /* 얼터드 계획 (12-13, 사용자: "자동텐션 그저 on off 로 해서 잼파트너랑 타협봐서 쓰고싶다 하면 쓰고 말고 … 잼 파트너가 치는 라인은 지맘대로라서 얼터드를 넣고싶다 하는데 텐션을 쳐줘야만 하는거 아니야?"):
   *  키 안의 텐션(9 · 11 · 13)은 잼 파트너 스케일에 원래 있어 컴핑이 넣어도 안 부딪힌다. 부딪히는 건 얼터드뿐이라, 메이저 쪽으로 풀리는 V7(근음이 4도 위로)마다
   *  바퀴마다 '얼터드로 갈까'를 반쯤 정해(잼 파트너의 생각) 둘이 같이 본다. 마이너로 풀리는 V7의 ♭9 · ♭13은 키에 있는 음이라 계획 없이도 둘 다 쓴다.
   *  → [i] = null 또는 ['♭9'] · ['♭9', '♭13'] · ['♯9'] · ['♯9', '♭13'] */
  const ALT_SETS = [['♭9'], ['♭9', '♭13'], ['♯9'], ['♯9', '♭13']];
  function colorPlan(chords, cycle = 0, seed = 0) {
    return chords.map((ch, i) => {
      const nx = chords[(i + 1) % chords.length];
      if (!ch || !nx || ch.quality !== '7' || mod(nx.rootPc - ch.rootPc, 12) !== 5) return null;
      const nt = nx.tones.find((x) => x.role === 'third');
      if (nt && mod(nt.pc - nx.rootPc, 12) === 3) return null; // 마이너로 풀리면 키 안의 ♭9 · ♭13 (계획 없이)
      let h = (seed * 31 + cycle * 977 + i * 131 + ch.rootPc * 7) | 0; // 같은 바퀴 · 같은 칸이면 같은 답 (컴핑 · 잼 파트너 · 지판이 따로 물어도)
      h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
      const r = (h >>> 0) / 4294967296;
      return r < 0.5 ? ALT_SETS[Math.floor(r * 8) % ALT_SETS.length] : null;
    });
  }
  function tensionsFor(chord, next) { // 키 안의 텐션 (잼 파트너와 안 부딪히는 것)
    const q = chord.quality;
    let ts = (TEN_OK[q] || []).slice();
    const nt = next && next.tones.find((x) => x.role === 'third');
    const toMinor = nt && mod(nt.pc - next.rootPc, 12) === 3;
    if ((q === '7' || q === '7sus4') && toMinor && mod(next.rootPc - chord.rootPc, 12) === 5) ts = ['♭9', '♭13']; // 마이너로 풀리는 V7: 그 키의 음
    return ts;
  }
  // 텐션 하나를 모양에 넣기: 그 텐션의 줄이 비어 있으면 더하고, 아니면 바꿔 끼운다 (못 넣으면 null)
  function putTension(cells, tpl, t) {
    if (new Set(tpl.skip || []).has(stepOf(t)[0])) return null;
    const c = tpl.map[t] ? { string: tpl.map[t][0], fret: tpl.map[t][1] } : SAME[t] && tpl.map[SAME[t]] ? { string: tpl.map[SAME[t]][0], fret: tpl.map[SAME[t]][1] } : null;
    if (!c) return null; // 찍어 둔 텐션만
    const on = cells.find((b) => b.string === c.string);
    const cell = { key: t, string: c.string, fret: c.fret, auto: false, ten: true };
    if (!on) return cells.concat([cell]); // 빈 줄에 더하기
    if (!on.ten && (REPL[t] || []).includes(on.key)) return cells.map((b) => (b === on ? cell : b)); // 바꿔 끼우기 (이미 넣은 텐션은 안 바꾼다)
    return null;
  }
  // ts 가운데 하나씩 (pile이면 둘 · 셋씩 쌓은 것까지: 많이)
  function tensionShapes(tpl, chord, ts, pile = false) {
    const base = baseCells(tpl, chord);
    if (!base) return [];
    const out = [];
    const seen = new Set();
    const walk = (cells, used, from) => {
      for (let i = from; i < ts.length; i++) {
        if (used.some((x) => CLASH.some(([a, b]) => (x === a && ts[i] === b) || (x === b && ts[i] === a)))) continue; // 9와 ♭9처럼 반음으로 부딪히는 건 같이 안 쌓는다
        const next = putTension(cells, tpl, ts[i]);
        if (!next) continue;
        const u = used.concat(ts[i]);
        const key = next.map((c) => `${c.string}:${c.fret}`).sort().join(' ');
        if (!seen.has(key)) { seen.add(key); out.push(...shapeAt(next, chord, { ten: u.join(','), tenN: u.length }, true)); } // 손가락이 모자라면 근음을 뺀다
        if (pile && u.length < 2) walk(next, u, i + 1); // 둘까지만 쌓는다
      }
    };
    walk(base, [], 0);
    return out;
  }
  /* 자리바꿈 (12-13, 사용자: "6도에서 1도음이 있다고 쳐? 그러면 다음꺼인 3도음을 찾는거야 / 3도음이 있는줄에선 5도음을 찾고 / 5도음이 있는줄에서는 7도음을 찾고 / 이런식으로 하면 뒤집히긴 하는데 이거 쉘보이싱도 뒤집히나"):
   *  CM7 모양(1 · 3 · 5 · 7 가운데 안 쓰는 줄은 빼고)에서 줄마다 그 음을 같은 줄의 바로 위 다음 도수로 (쓰는 도수끼리 돌림: 쉘 1 3 7이면 1 → 3 → 7 → 1).
   *  지판 끝을 넘으면 한 옥타브 아래. 바뀐 모양은 기본 네 음(1 · 3 · 5 · 7)만 찍힌 새 매핑 (♭3 · ♭7 같은 건 같은 줄 반음 옆 자리로 저절로, 텐션은 다시 찍기).
   *  손가락이 넷 넘게 필요하거나 다섯 프렛 넘게 벌어지면 null */
  function invertMap(map, skip = [], dir = 1) { // dir 1: 위로 다음 도수 · −1: 아래로 앞 도수
    const cyc = ['1', '3', '5', '7'].filter((k) => !skip.includes(k) && map[k]);
    if (cyc.length < 2) return null;
    const open = OPEN();
    const out = {};
    for (const k of cyc) {
      const [s, f] = map[k];
      const nk = cyc[(cyc.indexOf(k) + dir + cyc.length) % cyc.length];
      const pc = KEY_SEMIS[nk];
      let nf = null;
      for (let x = f + dir; Math.abs(x - f) <= 12; x += dir) if (mod(open[s] + x, 12) === pc) { nf = x; break; }
      if (nf == null) return null;
      if (nf > MAXF()) nf -= 12;
      if (nf < 0) return null;
      out[nk] = [s, nf];
    }
    const cells = Object.values(out).map(([s, f]) => ({ string: s, fret: f }));
    const fr = cells.map((c) => c.fret).filter((f) => f > 0);
    if (fr.length && Math.max(...fr) - Math.min(...fr) > SPAN) return null;
    if (fingers(cells) > 4) return null;
    // 텐션도 따라온다 (12-13, 사용자: "자리바꿈 좋은데 텐션이 어디 자리로 들어갈지 모르겠다"): 원래 찍은 줄 그대로, 그 줄에서 새 모양에 가장 가까운 같은 음 자리 (네 프렛 넘게 멀면 뺌)
    const mid = fr.length ? fr.reduce((a2, b2) => a2 + b2, 0) / fr.length : 0;
    Object.keys(map).filter((k) => ['9', '11', '13'].includes(stepOf(k)[0])).forEach((t) => {
      const sStr = map[t][0];
      const pc = KEY_SEMIS[t];
      let best = null;
      for (let x = 0; x <= MAXF(); x++) if (mod(open[sStr] + x, 12) === pc && (best == null || Math.abs(x - mid) < Math.abs(best - mid))) best = x;
      if (best != null && Math.abs(best - mid) <= 4) out[t] = [sStr, best];
    });
    return out;
  }
  // 매핑 보이싱의 이름: CM7 모양의 줄 · 도수 + 찍은 음 수
  function mapName(map, skip = []) {
    const core = ['1', '3', '5', '7'].filter((k) => map[k] && !skip.includes(stepOf(k)[0])).map((k) => [map[k][0], k]).sort((a, b) => b[0] - a[0]);
    const n = Object.keys(map).length;
    return `${core.map((x) => x[0]).join('')}줄 · ${core.map((x) => x[1]).join(' ')} (음 ${n}개 매핑${skip.length ? ` · ${skip.join(' · ')}도 안 씀` : ''})`;
  }
  function placements(tpl, chord) {
    if (tpl && tpl.map && chord) return placementsMap(tpl, chord);
    const notes = notesFor(tpl, chord);
    if (!notes || !notes.length || !chord) return [];
    tpl = { notes };
    const open = OPEN();
    const out = [];
    const seen = new Set();
    for (let w = 0; w + SPAN <= MAXF() + SPAN; w++) {
      const cells = [];
      let ok = true;
      for (const [s, deg] of tpl.notes) {
        const pc = pcFor(deg, chord);
        if (pc == null) { ok = false; break; }
        let f = null;
        for (let x = w; x <= w + SPAN && x <= MAXF(); x++) if (mod(open[s] + x, 12) === pc) { f = x; break; }
        if (f == null) { ok = false; break; }
        cells.push({ string: s, fret: f, deg, label: labelFor(deg, chord), midi: open[s] + f });
      }
      if (!ok) continue;
      const key = cells.map((c) => `${c.string}:${c.fret}`).join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      const fr = cells.map((c) => c.fret).filter((f) => f > 0);
      const lo = fr.length ? Math.min(...fr) : 0;
      const hi = fr.length ? Math.max(...fr) : 0;
      if (hi - lo > SPAN) continue;
      const ms = cells.map((c) => c.midi);
      out.push({ w, cells, lo, hi, top: Math.max(...ms), bottom: Math.min(...ms) });
    }
    return out;
  }

  // 틀의 이름 (지판에 찍은 줄 · 도수로): '4321 · 5 1 3 7' (줄은 높은 번호부터 = 낮은 음부터)
  function autoName(notes, opts = null) {
    const ns = notes.slice().sort((a, b) => b[0] - a[0]);
    const alt = opts && opts.length ? ` (${opts.map(([s, d]) => `${s}번줄 ${d}`).join(' · ')}로도)` : ''; // 같은 줄 텐션 선택지
    return `${ns.map((n) => n[0]).join('')}줄 · ${ns.map((n) => n[1]).join(' ')}${alt}`;
  }
  /* 지판에 찍은 자리들(C maj7 기준) → 틀의 notes. 줄마다 하나 (같은 줄에 둘 넘게면 처음 것: 나머지 텐션은 optsFromCells)
   *  같은 줄의 텐션 선택지 (12-13, 사용자: "텐션은 같은줄 쳐도 되게끔 … 예를들면 2번줄에서 11#이랑 13이랑 같이나와가지고" → 1번 "같은 줄에 하나 더 찍히게"):
   *  한 줄에 텐션을 여럿 찍으면 처음 것이 그 줄의 음, 나머지는 바꿔 칠 수 있는 선택지 (opts). 보이스 리딩 · 반주는 그 가운데 하나만 쓴다 */
  const isTension = (d) => !!d && !ROLE[d];
  function notesFromCells(cells) {
    const open = OPEN();
    const by = new Map();
    cells.forEach((c) => { const d = degOfRef(open[c.string] + c.fret); if (d && !by.has(c.string)) by.set(c.string, d); });
    return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([s, d]) => [s, d]);
  }
  function optsFromCells(cells) {
    const open = OPEN();
    const seen = new Set();
    const out = [];
    cells.forEach((c) => { const d = degOfRef(open[c.string] + c.fret); if (!d) return; if (!seen.has(c.string)) { seen.add(c.string); return; } if (isTension(d)) out.push([c.string, d]); });
    return out;
  }
  // 틀 + 선택지 → 바꿔 칠 수 있는 모양들 (줄마다 원래 음 또는 그 줄의 선택지 하나씩: 모든 조합)
  function variants(tpl, chord) {
    const base = notesFor(tpl, chord) || [];
    const opts = (tpl && tpl.opts) || [];
    let list = [base];
    const byStr = new Map();
    opts.forEach(([s, d]) => { if (base.some((n) => n[0] === s)) { if (!byStr.has(s)) byStr.set(s, []); byStr.get(s).push(d); } });
    byStr.forEach((ds, s) => { const next = []; list.forEach((ns) => { next.push(ns); ds.forEach((d) => next.push(ns.map((n) => (n[0] === s ? [s, d] : n)))); }); list = next; });
    return list;
  }

  /* 이 코드 위에서 찍은 자리 → 줄마다 도수 (그 종류만 고칠 때). 코드의 역할 음이면 '1 · 3 · 5 · 7', 아니면 근음에서의 거리 이름 */
  const OTHER = { 1: '♭9', 2: '9', 3: 'm3', 4: 'M3', 5: '11', 6: '♯11', 7: 'P5', 8: '♭13', 9: '6th', 10: '♭7', 11: 'M7' };
  function notesFromCellsFor(cells, chord) {
    const open = OPEN();
    const by = new Map();
    cells.forEach((c) => {
      const pc = mod(open[c.string] + c.fret, 12);
      const t = chord.tones.find((x) => x.pc === pc);
      const role = t ? { root: '1', third: '3', fifth: '5', seventh: '7' }[t.role] : null;
      const s = mod(pc - chord.rootPc, 12);
      const d = role || (s === 0 ? '1' : OTHER[s] === '9' || OTHER[s] === '11' || OTHER[s] === '13' ? OTHER[s] : OTHER[s]);
      if (d) by.set(c.string, d);
    });
    return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([s, d]) => [s, d]);
  }
  // 이 틀이 이 코드 종류에서 쓸 수 있나: 사용자가 제외하지 않았고, 놓을 자리가 있다
  const usable = (tpl, chord, off) => !(off && off[tpl.id] && off[tpl.id][chord.quality]) && placements(tpl, chord).length > 0;

  /* 보이스 리딩: chords [코드 …](칸 차례) → [{ tpl, cand } | null]
   *  mode 'near' 가까이: 음마다 앞 보이싱의 가장 가까운 음까지 움직인 거리의 합 (+ 손이 옮겨 간 칸 조금)
   *       'top' 탑노트: 가장 높은 음이 한 줄로 (그 움직임을 무겁게) + 가까이
   *  center: 첫 코드를 잡을 자리(프렛). 곡 전체를 한 번에 고른다 (앞에서 싸 보여도 뒤에서 크게 뛰면 다른 길로) */
  // 느낌 (12-13 다음날, 사용자: "간간히 쉘보이싱 느낌 풀코드느낌 이런 여러가지 느낌을 원할때가 있잖아"): 쉘 · 풀코드(드롭2 · 드롭3) · 3화음
  const FEEL_OF = { shell: 'shell', drop2: 'full', drop3: 'full', triad: 'triad' };
  // 원형이 바뀌는 값: 느낌이 바뀌면 크게 (코드마다 소리 두께가 들쭉날쭉하지 않게 한 느낌을 오래), 드롭2 ↔ 드롭3은 조금
  const kindMove = (a, b) => (a.tpl && b.tpl && a.tpl.kind && b.tpl.kind && a.tpl.kind !== b.tpl.kind ? (FEEL_OF[a.tpl.kind] !== FEEL_OF[b.tpl.kind] ? 5 : 1) : 0);
  function moveCost(a, b, mode, dir = -1) { // dir: 탑노트 라인이 가는 쪽 (−1 내려가기 · 1 올라가기)
    const am = a.cand.cells.map((c) => c.midi);
    const bm = b.cand.cells.map((c) => c.midi);
    const near = bm.reduce((s, m) => s + Math.min(...am.map((x) => Math.abs(x - m))), 0) + am.reduce((s, m) => s + Math.min(...bm.map((x) => Math.abs(x - m))), 0) * 0.5;
    const hand = Math.abs(a.cand.w - b.cand.w) * 0.4;
    if (mode === 'top') { // 탑노트 라인: 맨 위 음은 반음 · 온음으로 내려가거나 붙잡고(가이드톤 라인의 클리셰), 손은 덜 움직이게 (탑노트를 지키려고 펄쩍 뛰지 않게)
      const d = b.cand.top - a.cand.top;
      const ad = Math.abs(d);
      const tm = d === 0 ? 0.7 : Math.sign(d) === Math.sign(dir) && ad <= 2 ? 0 : ad <= 2 ? 0.9 : ad <= 4 ? 4.5 : 4.5 + (ad - 4) * 2.5; // 가는 쪽으로 반음 · 온음이 가장 싸다 (바퀴마다 방향: 12-13, 사용자 "누군가 상행하고있으면 나도 상행 한바퀴 돌아도 계속 상행")
      const handMove = Math.abs((a.cand.lo + a.cand.hi) / 2 - (b.cand.lo + b.cand.hi) / 2);
      return tm * 2 + handMove * 1.2 + near * 0.15 + kindMove(a, b);
    }
    return near + hand + kindMove(a, b); // 원형 종류가 바뀌면 비싸게: 손 모양 · 소리 두께가 덜 튄다
  }
  /* 탑노트 라인에서 맨 위 음 (12-13, 사용자: "탑노트의 클리셰라고해야하나? 진행들을 가져와서 그렇게 수행해줘... 단 근데 음을 맞추기위해 모든걸 희생하지말고
   *  그 코드톤 손모양 움직임이 같은탑노트음 내려고 펄쩍 뛰지 않게 했으면 좋겠어 최대한 또 위치도 오밀조밀하면서 탑노트 지키는 그런 라인...!!"):
   *  3 · 7도(가이드톤)나 텐션이 위에 오면 싸게, 근음은 비싸게. 맨 위 음이 C4 ~ C5 밖이면 조금씩 비싸게 (내려가기만 하다 바닥에 닿지 않게) */
  const topNode = (o) => {
    const cs = o.cand.cells;
    const t = cs.reduce((x, y) => (x.midi > y.midi ? x : y));
    const lab = String(t.label || t.key || t.deg || '');
    const deg = lab.replace(/[♭♯]/g, '');
    const w = ['3', '7', '6'].includes(deg) ? -1.2 : ['9', '11', '13'].includes(deg) ? -0.6 : deg === '1' ? 1 : deg === '4' ? -0.6 : 0.3;
    return w + (t.midi < 60 ? (60 - t.midi) * 0.4 : t.midi > 72 ? (t.midi - 72) * 0.4 : 0); // C4 ~ C5 (12-13 다음날: E4 ~ E5였더니 1 ~ 4번줄로만 쏠렸다. 실제 컴핑은 가운데 줄이 많다)
  };
  /* 낮은 음역 간격 (12-14, 사용자: "보통 6 + 5 번줄 조합을 잘 안잡지않나???" → "그래 좋아"): 편곡의 '낮은 음역 간격 제한' 표.
   *  이웃한 두 음의 간격마다, 아래 음이 이보다 낮으면 탁하다: 반음 E3 · 온음 E♭3 · 단3도 C3 · 장3도 · 4도 · 트라이톤 B♭2 · 5도 D2.
   *  줄 조합을 막지 않고 그런 모양을 비싸게: 낮은 자리의 6 · 5번줄 쉘(G7 3 2 3의 G2 · B2)은 거의 안 나오고, 5번줄 쉘 x 3 2 4(C3 · E3)는 그대로.
   *  (처음엔 'E3 밑에서 4도보다 좁으면'으로 했다가 흔한 5번줄 쉘까지 걸려서 표로 바꿈) */
  const LIL = { 1: 52, 2: 51, 3: 48, 4: 46, 5: 46, 6: 46, 7: 38 };
  const lowMud = (cells) => {
    const ms = cells.map((c) => c.midi).sort((x, y) => x - y);
    let t = 0;
    for (let i = 1; i < ms.length; i++) { const lo = ms[i - 1]; const lim = LIL[ms[i] - lo]; if (lim && lo < lim) t += 1.5 + (lim - lo) * 0.6; }
    return t;
  };
  const nodeCost = (o, center) => lowMud(o.cand.cells) + o.cand.cells.filter((c) => c.fret === 0).length * 1.5 + Math.abs(o.cand.w - center) * 0.12 + (o.cand.cells.length < 3 ? 3 : 0); // 두 음뿐인 모양(3화음 코드 위의 쉘)은 덜
  // 뺀 모양의 열쇠 = 손 모양 그대로: 잡는 줄들과 줄마다 프렛 차이 (연주 중에 [이 모양 빼기], 12-13).
  // 사용자: "정확히 같은모양일때는 어째든 잡거나 어째든 못잡는거야 … 같이빠지고 같이사는건 딱 같은줄에 같은모양 자리이동만 하는경우지"
  // → 같은 줄 · 같은 모양을 자리만 옮긴 것은 같이 빠지고, 줄이나 모양이 하나라도 다르면 산다 (개방현은 'o', 옮기면 다른 모양)
  const banKey = (cand) => {
    const cells = (cand && cand.cells) || [];
    const fr = cells.filter((c) => c.fret > 0).map((c) => c.fret);
    const lo = fr.length ? Math.min(...fr) : 0;
    return 'shape:' + cells.slice().sort((a, b) => b.string - a.string).map((c) => `${c.string}${c.fret > 0 ? '@' + (c.fret - lo) : 'o'}`).join(' ');
  };
  /* 손 박스 (12-13, 사용자: "잼 파트너에서 박스시스템 그중에서 4프렛 시스템을 가져오면 될것같아 박스 드래그해서 이 위치에서 가까이 잡고싶은거 잡고
   *  음이 좀 들쭉날쭉하더라도 손은 최대한안움직이는거야 좌우로 1프렛 마진 있는거 동일하고"): lo ~ lo+3 네 프렛, 좌우 한 프렛(lo-1 · lo+4)까지 잡아도 됨.
   *  박스 밖 음은 프렛마다 크게 비싸게 (박스 안에 모양이 없는 코드만 가장 가까운 밖 모양으로), 옆 한 프렛 음은 조금 비싸게. 개방현은 1프렛 박스일 때만 옆 한 프렛 */
  const boxCost = (cells, lo) => cells.reduce((t, c) => {
    const f = c.fret;
    const out = f < lo - 1 ? lo - 1 - f : f > lo + 4 ? f - lo - 4 : 0;
    return t + out * 30 + (!out && (f < lo || f > lo + 3) ? 2 : 0);
  }, 0);
  const spanOk = (cells) => { const fr = cells.filter((c) => c.fret > 0).map((c) => c.fret); return !fr.length || Math.max(...fr) - Math.min(...fr) <= SPAN; }; // 사용자: "5개 프렛을 넘어가는 모양이 있으면 자동으로 제외해줘 6개프렛부터는 절대절대 못쳐"
  function lead(chords, tpls, { mode = 'near', off = null, center = 5, prev = null, tension = false, plan = null, ban = null, box = null, jitter = null, keep = 40, dir = -1, avoid = null, startTop = null, anchor = null, triad7 = false, agree = null } = {}) { // agree: 칸마다 잼 파트너와 약속한 텐션 (12-21, 적힌 텐션처럼 자동 텐션을 꺼도 넣는다) // triad7: 3화음 원형을 7도 코드에도 (느낌 '3화음') // anchor: 시작한 손 자리(프렛 가운데). 박스는 아니지만 거기서 멀어질수록 조금씩 비싸게 // startTop: 앞 바퀴 없이 시작할 때 맨 위 음을 이 둘레에서 (시작마다 다른 출발점) // avoid: 앞 바퀴의 길 (같은 칸에서 맨 위 음이 같으면 조금 비싸게: 바퀴마다 다른 라인) // jitter: 바퀴마다 다른 작은 흔들림의 씨앗 (비슷하게 좋은 길 가운데 바퀴마다 다른 쪽) · keep: 칸마다 남길 후보 수 // tension: 자동 텐션 켜기 (이유가 있을 때만: 라인이 매끄러워지는 자리 · plan의 얼터드) · plan: colorPlan // box: 손 박스의 검지 프렛 (가까이에서, 없으면 center 둘레) // tension: 0 끔(적힌 것만) · 1 가끔 · 2 자주 · 3 늘 · 4 많이 (12-13, 사용자: "끔이랑 적힌것만이랑은 같은거지 … auto 텐션이 끔인거지")
    if (!chords.length || !tpls || !tpls.length) return chords.map(() => null);
    const opts = chords.map((ch, ci) => {
      if (!ch) return [];
      const o = [];
      const nx = chords[(ci + 1) % chords.length];
      const written = writtenTensions(ch).concat((agree && agree[ci]) || []); // 악보에 적힌 텐션은 끔에서도 · 잼 파트너와 약속한 텐션도 (12-21)
      const alt = tension && plan && plan[ci] ? plan[ci] : null; // 이번 바퀴에 얼터드로 가기로 한 V7
      const auto = !tension ? [] : alt || tensionsFor(ch, nx); // 얼터드 칸에서는 9 · 13 대신 그 얼터드만 (잼 파트너와 부딪히지 않게)
      tpls.forEach((tpl) => {
        if (off && off[tpl.id] && off[tpl.id][ch.quality]) return;
        if (tpl.kind === 'triad' && !triad7 && keysFor(ch).some((k) => ['7', '♭7', '6'].includes(k))) return; // 3화음 원형은 7도 · 6도가 없는 코드에만 (7도 코드에서 7도를 빼면 다른 코드가 된다)
        if (tpl.map) {
          const ts = [...new Set(written.concat(auto))];
          const ten = ts.length ? tensionShapes(tpl, ch, ts, !!tension) : [];
          const plain = placements(tpl, ch);
          // 적힌 텐션이 있으면 넣은 것만 (넣을 수 있으면) · 얼터드 칸도 넣은 것 먼저 (못 넣으면 텐션 없이: 3 · 7만이면 안 부딪힌다)
          const must = written.length ? written : alt || [];
          const usePlain = !(ten.length && must.length && ten.some((x) => must.some((t) => x.ten.split(',').includes(t))));
          if (usePlain) plain.forEach((cand) => o.push({ tpl, cand }));
          ten.forEach((cand) => o.push({ tpl, cand }));
          return;
        } variants(tpl, ch).forEach((notes) => placements({ notes }, ch).forEach((cand) => o.push({ tpl, cand }))); }); // 같은 줄 텐션 선택지마다 따로 (그 가운데 덜 움직이는 것)
      return o.filter((x) => spanOk(x.cand.cells) && !(ban && ban.size && ban.has(banKey(x.cand)))); // 여섯 프렛 넘게 벌어진 모양 · 연주 중에 뺀 모양은 안 쓴다
    });
    // 칸마다 값(node)을 먼저 매기고 싼 것 keep개만 남긴다 (후보가 칸마다 100개 넘어 곡 전체 계산이 느렸다: 32칸 200ms → 바퀴마다 다시 계산하려고)
    const noise = (i, o) => { // 바퀴(jitter)·칸·모양마다 0 ~ 1, 같은 씨앗이면 같은 값
      let h = (jitter * 7919 + i * 104729) | 0;
      const k = banKey(o.cand) + (o.cand.ten || '');
      for (let x = 0; x < k.length; x++) h = Math.imul(h ^ k.charCodeAt(x), 16777619);
      h ^= h >>> 13; h = Math.imul(h, 2246822519); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
    opts.forEach((list, i) => {
      list.forEach((o) => {
        let node = nodeCost(o, center) + (o.cand.ten && tension && !(plan && plan[i]) ? 0.6 * (o.cand.tenN || 1) : 0); // 자동 텐션은 텐션마다 조금 비싸게: 라인(탑노트 · 가까이)이 그 텐션으로 매끄러워질 때만 고른다 (이유 없이 안 넣는다)
        // 칸마다: 개방현 · 손 자리에서 먼 것은 조금 비싸게 (재즈 컴핑은 개방현을 잘 안 쓴다. 지판 끝에 붙으면 보기도 어렵다)
        if (mode === 'top') node += topNode(o);
        if (box != null) node += boxCost(o.cand.cells, box) - Math.abs(o.cand.w - center) * 0.12; // 박스면 손 자리는 박스가 정한다 (center 둘레 값은 뺌)
        if (jitter != null) node += noise(i, o) * 1.2; // 바퀴마다 다른 선택 (라인 값보다 작게: 매끄러움은 지킨다)
        if (avoid && avoid[i] && avoid[i].cand.top === o.cand.top) node += 2.5;
        if (anchor != null) node += Math.max(0, Math.abs((o.cand.lo + o.cand.hi) / 2 - anchor) - 1.5) * 0.9; // 시작한 자리에서 한두 프렛 넘게 멀어지면 프렛마다 조금씩 (12-13, 사용자: "박스만큼의 규칙은아닌데 시작한 위치에서 최대한 덜 돌아다니면서 리딩했으면좋겠어") // 앞 바퀴와 같은 맨 위 음이면 조금 비싸게
        o.node = node;
      });
      if (list.length > keep) { list.sort((a, b) => a.node - b.node); list.length = keep; }
    });
    // 동적 계획: best[i][j] = i번째 코드를 j번째 후보로 칠 때까지의 가장 싼 값
    const best = [];
    const from = [];
    let lastI = -1;
    for (let i = 0; i < chords.length; i++) {
      best[i] = opts[i].map(() => Infinity);
      from[i] = opts[i].map(() => -1);
      if (!opts[i].length) continue;
      const pi = lastI;
      opts[i].forEach((o, j) => {
        const node = o.node;
        const start = (box != null || prev || startTop != null ? 0 : Math.abs(o.cand.w - center) * 0.5) + node + (prev ? moveCost(prev, o, mode, dir) : 0) + (!prev && startTop != null ? Math.abs(o.cand.top - startTop) * 0.8 : 0); // 앞 바퀴에서 이어 가면 그 모양에서 (손 자리 기준은 안 씀)
        if (pi < 0) { best[i][j] = start; return; }
        opts[pi].forEach((p, k) => {
          if (best[pi][k] === Infinity) return;
          const c = best[pi][k] + moveCost(p, o, mode, dir) + node;
          if (c < best[i][j]) { best[i][j] = c; from[i][j] = k; }
        });
      });
      lastI = i;
    }
    const res = chords.map(() => null);
    if (lastI < 0) return res;
    let j = best[lastI].reduce((b, v, x) => (v < best[lastI][b] ? x : b), 0);
    for (let i = lastI; i >= 0 && j >= 0; ) {
      res[i] = opts[i][j];
      const k = from[i][j];
      // 앞의 후보 없는 코드는 건너뛰어 그 앞 코드로
      let pi = i - 1;
      while (pi >= 0 && !opts[pi].length) pi--;
      i = pi;
      j = k;
    }
    return res;
  }

  /* 자리바꿈: 같은 줄들에서 코드톤 도수를 한 칸씩 위로 (1 → 3 → 5 → 7 → 1). 드롭2 · 드롭3 · 셸은 이렇게 돌리면 다음 자리바꿈 (텐션은 그대로).
   *  보이스 리딩은 자리바꿈이 있어야 가까이 이어진다 (한 가지뿐이면 다음 코드에서 크게 뛴다) */
  const NEXT_DEG = { '1': '3', '3': '5', '5': '7', '7': '1' };
  const rotate = (notes) => notes.map(([s, d]) => [s, NEXT_DEG[d] || d]);
  /* 도수표 (12-13, 사용자: "1 3 5 7 9 11 13 행 하나 더 만들어서 … 위에 + 아래 - 또는 # b 을 표기하고 … 코드조합이 아예 안되는건 버려, 어보이드도 표기해줘 … 그다음에 이게 무슨 코드인지 표기해주는애"):
   *  열마다 ♭(b) · ♮(n) · ♯(s) 가운데 하나 또는 안 씀(null). 1은 늘 ♮. 열마다 고를 수 있는 것: 3 ♭♮ · 5 ♭♮♯ · 7 ♭♮ · 9 ♭♮♯ · 11 ♮♯ · 13 ♭♮
   *  3을 안 쓰고 11♮이면 sus4 · 9♮이면 sus2, 7을 안 쓰고 13♮이면 6 (♭3 · ♭5와 같이면 °7) */
  const GRID = [['1', ['n']], ['3', ['b', 'n', 's']], ['5', ['b', 'n', 's']], ['7', ['b', 'n']], ['9', ['b', 'n', 's']], ['11', ['n', 's']], ['13', ['b', 'n']]];
  const GSEMIS = { '1': { n: 0 }, '3': { b: 3, n: 4, s: 5 }, '5': { b: 6, n: 7, s: 8 }, '7': { b: 10, n: 11 }, '9': { b: 1, n: 2, s: 3 }, '11': { n: 5, s: 6 }, '13': { b: 8, n: 9 } };
  const ACC = { b: '♭', n: '', s: '♯' };
  const QUALS = { '4|7|11': ['maj7', 'M7'], '4|7|10': ['7', '7'], '3|7|10': ['m7', 'm7'], '3|6|10': ['m7b5', 'm7♭5'], '3|6|9': ['dim7', '°7'], '3|7|11': ['mMaj7', 'mM7'], '4|6|10': ['7b5', '7♭5'], '4|8|10': ['7#5', '7♯5'], '4|8|11': ['maj7#5', 'M7♯5'], '4|7|9': ['6', '6'], '3|7|9': ['m6', 'm6'], '4|7|-': ['maj', ''], '3|7|-': ['m', 'm'], '3|6|-': ['dim', 'dim'], '4|8|-': ['aug', 'aug'], '5|7|-': ['sus4', 'sus4'], '5|7|10': ['7sus4', '7sus4'], '2|7|-': ['sus2', 'sus2'] };
  // 도수표 → 코드 { rootPc 0(C), quality, tones(역할), alt(9 · 11 · 13 열의 ♭ · ♯), tensions, name, degs(고른 도수 글) }
  function gridChord(g) {
    const sem = (c) => (g[c] ? GSEMIS[c][g[c]] : null);
    const used = new Set();
    let third = sem('3');
    if (third == null && g['11'] === 'n') { third = 5; used.add('11'); } else if (third == null && g['9'] === 'n') { third = 2; used.add('9'); }
    const fifth = sem('5');
    let seventh = sem('7');
    if (seventh == null && g['13'] === 'n') { seventh = 9; used.add('13'); }
    const tones = [{ role: 'root', pc: 0 }];
    if (third != null) tones.push({ role: 'third', pc: third });
    if (fifth != null) tones.push({ role: 'fifth', pc: fifth });
    if (seventh != null) tones.push({ role: 'seventh', pc: seventh });
    const key = `${third == null ? '-' : third}|${fifth == null ? '-' : fifth}|${seventh == null ? '-' : seventh}`;
    const q = QUALS[key];
    const alt = {};
    const tensions = [];
    ['9', '11', '13'].forEach((c) => { if (g[c] && !used.has(c)) { const lab = ACC[g[c]] + c; alt[c] = lab; tensions.push(lab); } });
    const degs = GRID.filter(([c]) => g[c] || c === '1').map(([c]) => (c === '1' ? '1' : ACC[g[c]] + c)); // 근음은 늘 (도수표에서 아직 안 골랐어도)
    const disp = q ? q[1] : `(${degs.slice(1).join(' ')})`;
    return { rootPc: 0, quality: q ? q[0] : `g:${key}`, tones, alt, tensions, symbol: `C${disp}${q && tensions.length ? `(${tensions.join(',')})` : ''}`, degs };
  }
  /* 도수표의 칸들: 고를 수 있나(다른 고른 음과 같은 음이면 막음: ♭3 = ♯9 · ♭5 = ♯11 · ♯5 = ♭13 …) · 어보이드인가 */
  function gridCells(g) {
    const pcOf = (c, v) => GSEMIS[c][v];
    const taken = new Map();
    GRID.forEach(([c]) => { const v = g[c]; if (v) taken.set(pcOf(c, v), c); });
    const has = (c, v) => g[c] === v;
    const maj3 = has('3', 'n');
    const min3 = has('3', 'b');
    const dom = maj3 && has('7', 'b');
    const avoidOf = (c, v) => (c === '11' && v === 'n' && maj3) // 장3도 위의 11
      || (c === '9' && v === 'b' && !dom) // 도미넌트가 아닌 코드의 ♭9
      || (c === '9' && v === 's' && !dom) // ♯9는 도미넌트에서만
      || (c === '13' && v === 'b' && !dom && !min3) // 메이저 코드의 ♭13
      || (c === '13' && v === 'n' && min3 && has('5', 'b')); // m7♭5의 13
    return GRID.map(([c, vs]) => ({ col: c, cells: ['s', 'n', 'b'].map((v) => {
      if (!vs.includes(v)) return { v, exists: false };
      const pc = pcOf(c, v);
      const on = g[c] === v;
      const clash = !on && taken.has(pc) && taken.get(pc) !== c;
      return { v, exists: true, on, ok: !clash, avoid: avoidOf(c, v), label: c === '1' ? '1' : c === '3' && v === 's' ? '4' : `${c}${ACC[v]}` };
    }) }));
  }
  const GRID_CM7 = () => ({ '1': 'n', '3': 'n', '5': 'n', '7': 'n', '9': null, '11': null, '13': null });
  // 아무것도 안 고른 도수표 (12-13, 사용자: "1357이 다 선택되어있는것도 아니야 1도라인에서 선택 시작하고, 그다음 3도라인 선택하고 이런식이야 한개의 도수만 선택하기!")
  const GRID_EMPTY = () => ({ '1': null, '3': null, '5': null, '7': null, '9': null, '11': null, '13': null });
  // 도수표 칸 → 매핑의 음 이름
  const gridKey = (col, v) => (col === '1' ? '1' : col === '3' && v === 's' ? '4' : `${ACC[v]}${col}`); // 3도 줄의 ♯ 칸은 4 (sus4)
  /* 기본 원형 (12-13, 사용자: "모양 싹 지우고 너한테 맡겨볼래" · "3도화음따로 7도화음 따로 만들지... 그런거 생각해서 원형 만들어줘"):
   *  바레 코드처럼 같은 음을 두 번 잡지 않는다 (컴핑은 한 음씩: 바레의 겹친 1 · 5는 빼면 드롭3 · 드롭2가 된다). 원형마다 기본 네(셋) 음을 찍고,
   *  ♭ · ♯은 같은 줄 반음 옆, 텐션은 대중적인 자리로 저절로 (fillMap): 네 음 모양은 바꿔 끼우기(9 · ♭9 · ♯9 → 근음 줄 · 11 · ♯11 · 13 · ♭13 → 5도 줄),
   *  쉘(세 음)은 베이스 위 빈 줄에 더하기 (모양 가운데에 가장 가까운 자리 · 다섯 프렛 안). 3화음은 텐션 없이.
   *  그리고 자리바꿈(invertMap)으로 돌려 같은 규칙으로 다시 채운다 */
  const ARCH = [
    { kind: 'shell', label: '쉘', core: { '1': [6, 8], '7': [4, 9], '3': [3, 9] }, skip: ['5'] },
    { kind: 'shell', label: '쉘', core: { '1': [6, 8], '3': [5, 7], '7': [4, 9] }, skip: ['5'] },
    { kind: 'shell', label: '쉘', core: { '1': [5, 3], '3': [4, 2], '7': [3, 4] }, skip: ['5'] },
    { kind: 'shell', label: '쉘', core: { '1': [5, 3], '7': [3, 4], '3': [2, 5] }, skip: ['5'] },
    { kind: 'drop2', label: '드롭2', core: { '1': [5, 3], '5': [4, 5], '7': [3, 4], '3': [2, 5] }, skip: [] },
    { kind: 'drop2', label: '드롭2', core: { '5': [4, 5], '1': [3, 5], '3': [2, 5], '7': [1, 7] }, skip: [] },
    { kind: 'drop3', label: '드롭3', core: { '1': [6, 8], '7': [4, 9], '3': [3, 9], '5': [2, 8] }, skip: [] },
    { kind: 'drop3', label: '드롭3', core: { '1': [5, 3], '7': [3, 4], '3': [2, 5], '5': [1, 3] }, skip: [] },
    { kind: 'triad', label: '3화음', core: { '1': [3, 5], '3': [2, 5], '5': [1, 3] }, skip: ['7'] },
    { kind: 'triad', label: '3화음', core: { '1': [4, 10], '3': [3, 9], '5': [2, 8] }, skip: ['7'] },
  ];
  const TEN_KEYS = ['9', '♭9', '♯9', '11', '♯11', '13', '♭13'];
  function fillMap(core, kind) {
    const m = {};
    const put = (k, s, f) => { if (f >= 0 && f <= 24) m[k] = [s, f]; }; // 높은 자리 원형도 텐션은 다 (놓을 때 근음만큼 옮겨 지판 안으로)
    Object.keys(core).forEach((k) => { m[k] = core[k].slice(); });
    const side = { '3': [['♭3', -1], ['4', 1]], '5': [['♭5', -1], ['♯5', 1]], '7': [['♭7', -1], ['6', -2]] }; // 같은 줄 반음 옆 (6은 7 줄에서 두 반음 아래: C6 드롭2 x3525x)
    Object.keys(side).forEach((k) => { if (core[k]) side[k].forEach(([v, d]) => put(v, core[k][0], core[k][1] + d)); });
    if (kind === 'triad') return m;
    if (core['5']) { // 네 음: 바꿔 끼우기
      const [s1, f1] = core['1'];
      const [s5, f5] = core['5'];
      [['9', 2], ['♭9', 1], ['♯9', 3]].forEach(([k, d]) => put(k, s1, f1 + d));
      [['13', 2], ['♭13', 1], ['11', -2], ['♯11', -1]].forEach(([k, d]) => put(k, s5, f5 + d));
      return m;
    }
    // 쉘: 베이스 위 빈 줄에 더하기
    const used = Object.values(core).map((x) => x[0]);
    const bass = Math.max(...used);
    const top = Math.min(...used);
    const fr = Object.values(core).map((x) => x[1]);
    const mid = fr.reduce((a, b) => a + b, 0) / fr.length;
    const open = OPEN();
    TEN_KEYS.forEach((k) => {
      let best = null;
      for (let s = 1; s < bass; s++) {
        if (used.includes(s)) continue;
        for (let f = 1; f <= MAXF(); f++) {
          if (mod(open[s] + f, 12) !== KEY_SEMIS[k]) continue;
          const all = fr.concat(f);
          if (Math.max(...all) - Math.min(...all) > SPAN) continue;
          const d = Math.abs(f - mid) + (s > top ? 1.5 : 0) + s * 0.01; // 가까운 자리 · 모양 사이 줄(안쪽)은 조금 덜 · 같으면 높은 줄
          if (!best || d < best.d) best = { s, f, d };
        }
      }
      if (best) put(k, best.s, best.f);
      else if (k.endsWith('9')) put(k, core['1'][0], core['1'][1] + KEY_SEMIS[k]); // 더할 줄이 없으면 9 · ♭9 · ♯9는 근음 자리에 바꿔 끼우기
    });
    return m;
  }
  const coreOf = (map, skip) => { const c = {}; ['1', '3', '5', '7'].forEach((k) => { if (map[k] && !skip.includes(k)) c[k] = map[k]; }); return c; };
  function presets() {
    const out = [];
    const seen = new Set();
    ARCH.forEach((a, ai) => {
      const add = (core0, n) => {
        // 옥타브 맞추기: 개방현이 끼면 한 옥타브 위로, 1프렛 넘게 남으면 아래로 (놓을 때 근음만큼 옮기니 모양만 같으면 같은 원형)
        let core = core0;
        const shift = (d) => { const c = {}; Object.keys(core).forEach((k) => { c[k] = [core[k][0], core[k][1] + d]; }); core = c; };
        const lo = () => Math.min(...Object.values(core).map((x) => x[1]));
        if (lo() < 1) shift(12);
        while (lo() - 12 >= 1) shift(-12);
        const sig = JSON.stringify(Object.keys(core).sort().map((k) => [k, core[k]]));
        if (seen.has(sig)) return;
        seen.add(sig);
        const map = fillMap(core, a.kind);
        out.push({ id: `p${ai}${n}`, name: `${a.label} · ${mapName(core, a.skip)}`.replace(/ \(음 \d+개 매핑(?: · ([^)]*))?\)/, (x, sk) => (sk ? ` (${sk})` : '')), map, skip: a.skip.slice(), kind: a.kind, family: n ? `p${ai}0` : undefined, preset: true });
      };
      add(a.core, 0);
      let n = 0;
      [1, -1].forEach((dir) => {
        let m = a.core;
        for (let i = 0; i < 3; i++) {
          m = invertMap(m, a.skip, dir);
          if (!m) break;
          m = coreOf(m, a.skip);
          const fr = Object.values(m).map((x) => x[1]).filter((f) => f > 0);
          if (Math.max(...fr) - Math.min(...fr) > 3) continue; // 돌린 모양은 네 프렛 안만 (12-14, 사용자: "원형 28개는 맞는건데 돌리기가 문제인것같은데?": 다섯 프렛에 걸친 자리바꿈 넷 — 쉘 돌림 둘 · 드롭2 5432 '3 7 1 5' · 드롭3 5321 '5 3 7 1' — 은 이론으론 맞아도 손이 너무 벌어진다). 다음 자리바꿈은 계속 본다
          add(m, ++n);
        }
      });
    });
    return out;
  }

  /* 컴핑 파트너 (12-24, docs/comping.md '컴핑 파트너' · '손잡이'). 사다리 대신 손잡이 (사용자: "자동 / 바레코드 or 쉘폼 / 오픈코드는 on off" · "베이스를 칠것인가 탑노트를 고려할것인가 이걸 따로 on off로 둬야할것같은데?"
   *    · "핸들이 어마어마하게 많아지고있어 ㅋㅋ / 일단 시작해보자"):
   *  partner(chords, { shape, open, bass, bassLine, top, bassPlayer, … }) → 칸마다 { cand: { cells, lo, hi, top, bass, fam, form, … }, base }
   *  - shape 'auto' | 'barre' | 'shell': 바레(6번줄 근음 E폼 · 5번줄 근음 A폼, 3화음이면 7도 자리가 근음) · 쉘(7도 코드 1 7 3 · 1 3 7, 3화음은 1 3 5). 자동은 둘을 섞어 손이 덜 움직이는 쪽 (7도 코드는 쉘 · 3화음은 바레가 조금 싸다).
   *  - open: 오픈 코드 사전(OPEN_DICT)에 있는 코드는 오픈을 먼저 (없는 코드는 고른 모양으로).
   *  - bass (맨 아래 음을 책임지나, 사용자: "근음을 짚느냐가 맞아"): 켜면 근음이 맨 아래 · 악보에 C/E로 적혀 있으면 그 음. 끄면 근음을 뺀 윗폼.
   *  - bassLine (사용자: "팝에서는 주로 3도베이스로 인버전해서 많이 치잖아 베이스도 그렇게 간단말이야"): 3화음에서 3도 · 5도를 아래에 깐 모양도 후보로 — 베이스가 반음 · 온음으로 이어질 때만 고른다 (C → G/B → Am).
   *  - top (탑 라인, 사용자: "탑라인은 키는것부터가 자동화를 위한거니까"): 손 자리(base)는 그대로 두고 맨 위 음이 이어지게 — 쉘은 윗줄에 한 음(코드톤 · 키 안의 텐션 · 적힌 텐션), 바레는 위쪽 줄을 덜 치는 것으로.
   *    근음과 얹는 음을 둘 다 못 잡을 때 (사용자: "베이스주자 켜져 있을때는 폼이 윗폼으로 바뀌고 / 베이스주자 꺼져 있을때는 근음을 더 치는쪽으로 바뀌고 (되는대로만 텐션)"): bassPlayer면 근음을 뺀 것도 후보.
   *  손 자리(base)는 top과 상관없이 같다 (먼저 고르고 그 위에서 맨 위 음만 고른다). 잡을 수 있는 것만: 손가락 넷 · 프렛 네 칸 */
  const PT_SHELL7 = [[6, [[6, '1'], [4, '7'], [3, '3']]], [5, [[5, '1'], [4, '3'], [3, '7']]]];
  const PT_SHELL3 = [[6, [[6, '1'], [3, '3'], [2, '5']]], [5, [[5, '1'], [4, '3'], [3, '5']]]];
  const PT_BARRE = [[6, [[6, '1'], [5, '5'], [4, '7'], [3, '3'], [2, '5'], [1, '1']]], [5, [[5, '1'], [4, '5'], [3, '7'], [2, '3'], [1, '5']]]];
  // 바레로 못 잡는 7도 코드(m7♭5 · dim7 · 6 — 손가락 다섯이 드는 것)의 네 음 폼 (12-25, 사용자: "아하 하프디미니시는 쉘로쳐서 1~5가없었구나" → "넣어보자"): Bm7♭5 7x776x · Dm7♭5 x5656x. 5도가 들어 있어 쉘보다 차다
  const PT_BARRE4 = [[6, [[6, '1'], [4, '7'], [3, '3'], [2, '5']]], [5, [[5, '1'], [4, '5'], [3, '7'], [2, '3']]]];
  const PT_INV3 = { '3': [[6, [[6, '3'], [4, '1'], [3, '5'], [2, '1']]], [5, [[5, '3'], [4, '5'], [3, '1'], [2, '3']]]], '5': [[6, [[6, '5'], [5, '1'], [4, '5'], [3, '7'], [2, '3']]], [5, [[5, '5'], [4, '1'], [3, '3'], [2, '5']]]] }; // 3화음: 3도 · 5도가 아래
  const PT_INV7 = { '3': [[5, [[5, '3'], [4, '7'], [3, '1'], [2, '5']]]], '5': [[6, [[6, '5'], [5, '1'], [4, '5'], [3, '7'], [2, '3']]]], '7': [[6, [[6, '7'], [4, '5'], [3, '1'], [2, '3']]]] }; // 7도 코드: 적힌 슬래시 코드에만
  /* 작게 (12-24 밤, 사용자: "1,2,3번줄끼리 쳐도 소리가 좋고" · "후보 2도 그냥 만들어버리면 될듯..?"): 위쪽 줄의 작은 폼 — 3화음은 붙은 세 줄(3 2 1 · 4 3 2)의 세 자리바꿈,
   *  7도 코드는 드롭2 네 줄(4 3 2 1 · 5 4 3 2)의 네 자리바꿈. 근음을 책임지지 않는다 (베이스 손잡이는 안 먹는다). 자리바꿈은 손이 덜 움직이는 쪽으로, [탑 라인]을 켜면 맨 위 음이 걸음으로 이어지는 쪽으로 고른다 */
  const smallSet = (strs, rows) => rows.map((degs, k) => [strs[0] * 10 + k, strs.map((st, i) => [st, degs[i]])]);
  const PT_SMALL3 = [[3, 2, 1], [4, 3, 2]].flatMap((st) => smallSet(st, [['1', '3', '5'], ['3', '5', '1'], ['5', '1', '3']]));
  const PT_SMALL7 = [[4, 3, 2, 1], [5, 4, 3, 2]].flatMap((st) => smallSet(st, [['1', '5', '7', '3'], ['3', '7', '1', '5'], ['5', '1', '3', '7'], ['7', '3', '5', '1']]));
  // 오픈 코드: '근음|종류|베이스(슬래시일 때)' → 6번줄부터 프렛 (x = 안 침)
  const OPEN_DICT = { '0|maj|': 'x32010', '0|7|': 'x32310', '0|maj7|': 'x32000', '9|maj|': 'x02220', '9|m|': 'x02210', '9|7|': 'x02020', '9|m7|': 'x02010', '9|maj7|': 'x02120',
    '7|maj|': '320003', '7|7|': '320001', '7|maj7|': '320002', '4|maj|': '022100', '4|m|': '022000', '4|7|': '020100', '4|m7|': '022030', '4|maj7|': '021100',
    '2|maj|': 'xx0232', '2|m|': 'xx0231', '2|7|': 'xx0212', '2|m7|': 'xx0211', '2|maj7|': 'xx0222', '5|maj7|': 'xx3210', '11|7|': 'x21202',
    '7|maj|11': 'x20003', '0|maj|4': '032010', '2|maj|6': '2x0232', '0|maj|7': '332010', '9|m|7': '3x2210' };
  const KEY_PCS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const slashPc = (chord) => { const b = chord && chord.bass; if (!b || !b.letter) return null; const pc = mod(LETTER_PC[String(b.letter).toUpperCase()] + (b.acc || 0), 12); return pc === mod(chord.rootPc, 12) ? null : pc; };
  const ptShape = (fam, form, cells, more) => {
    if (cells.length < 2 || !spanOk(cells) || fingers(cells) > 4) return null;
    const fr = cells.map((c) => c.fret).filter((f) => f > 0), ms = cells.map((c) => c.midi), lo = fr.length ? Math.min(...fr) : 0, hi = fr.length ? Math.max(...fr) : 0;
    if (fr.length && hi - lo > 3) return null;
    return Object.assign({ fam, form, cells, lo, hi, w: lo, mid: fam === 'open' ? 1.5 : (lo + hi) / 2, top: Math.max(...ms), bass: Math.min(...ms) }, more || {});
  };
  function ptCands(chord, o) {
    const open = OPEN(), seven = chord.tones.length >= 4, sp = slashPc(chord), out = [], seen = new Set();
    const push = (c) => { if (!c) return; if (c.fam !== 'open' && c.cells.some((x) => x.fret === 0)) return; const k = c.cells.map((x) => x.string + ':' + x.fret).sort().join(' '); if (seen.has(k)) return; seen.add(k); out.push(c); };
    const cell = (c) => ({ string: c.string, fret: c.fret, deg: c.deg, label: c.label, midi: c.midi });
    const place = (fam, list, more) => list.forEach(([form, notes]) => placements({ notes }, chord).forEach((p) => push(ptShape(fam, form, p.cells.map(cell), more))));
    const dict = (key) => { // 오픈 코드
      const fs = OPEN_DICT[key]; if (!fs) return;
      const cells = []; fs.split('').forEach((ch, i) => { if (ch === 'x') return; const st = 6 - i, f = Number(ch), midi = open[st] + f, s2 = mod(midi - chord.rootPc, 12); cells.push({ string: st, fret: f, deg: NAME_BY_SEMIS[s2], label: NAME_BY_SEMIS[s2], midi }); });
      push(ptShape('open', 0, cells));
    };
    const roots = () => { // 근음이 맨 아래인 모양들
      if (o.open) dict(mod(chord.rootPc, 12) + '|' + chord.quality + '|');
      const n0 = out.length;
      if (o.shape !== 'barre') place('shell', seven ? PT_SHELL7 : PT_SHELL3);
      if (o.shape !== 'shell') { const n1 = out.length; place('barre', PT_BARRE); if (out.length === n1 && seven) place('barre', PT_BARRE4); }
      if (out.length === n0) { place('shell', seven ? PT_SHELL7 : PT_SHELL3); place('barre', PT_BARRE); } // 고른 모양으로 못 잡는 코드 (m7♭5의 바레 …): 다른 모양으로라도
    };
    if (o.shape === 'small') { place('small', seven ? PT_SMALL7 : PT_SMALL3); if (out.length) return out; } // 작게: 못 잡는 코드만 아래 모양으로
    if (!o.bass) { // 윗폼: 근음을 뺀 것 (바레는 위 네 줄)
      roots();
      const base = out.splice(0, out.length); seen.clear();
      base.forEach((c) => { const low = c.cells.reduce((x, y) => (x.midi < y.midi ? x : y)); let cells = c.cells.filter((x) => x !== low); if (c.fam === 'barre') cells = cells.filter((x) => x.string <= 4); push(ptShape(c.fam, c.form, cells, { upper: true })); });
      if (!out.length) base.forEach((c) => push(c));
      return out;
    }
    if (sp != null) { // 악보에 적힌 베이스 (G/B)
      if (o.open) dict(mod(chord.rootPc, 12) + '|' + chord.quality + '|' + sp);
      const t = chord.tones.find((x) => x.pc === sp), k = t && { third: '3', fifth: '5', seventh: '7' }[t.role];
      if (k) place('inv', ((seven ? PT_INV7 : PT_INV3)[k]) || [], { inv: k, written: true });
      if (out.length) return out;
    }
    roots();
    if (o.bassLine && !seven && sp == null) ['3', '5'].forEach((k) => place('inv', PT_INV3[k], { inv: k }));
    return out;
  }
  const ptNoise = (seed, i, k) => { let h = (Math.imul((seed | 0) + 31, 7919) ^ Math.imul(i + 1, 104729)) | 0; for (let x = 0; x < k.length; x++) h = Math.imul(h ^ k.charCodeAt(x), 16777619); h ^= h >>> 13; h = Math.imul(h, 2246822519); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const ptDp = (opts, move, first) => { // 동적 계획: 칸마다 후보 하나씩, 값이 가장 싼 길
    const n = opts.length, best = [], from = []; let last = -1;
    for (let i = 0; i < n; i++) {
      best[i] = opts[i].map(() => Infinity); from[i] = opts[i].map(() => -1);
      if (!opts[i].length) continue;
      opts[i].forEach((c, j) => {
        if (last < 0) { best[i][j] = c.node + first(c); return; }
        opts[last].forEach((p, k) => { const v = best[last][k] + move(p, c) + c.node; if (v < best[i][j]) { best[i][j] = v; from[i][j] = k; } });
      });
      last = i;
    }
    const pick = opts.map(() => null);
    if (last >= 0) { let j = best[last].reduce((b2, v, x) => (v < best[last][b2] ? x : b2), 0); for (let i = last; i >= 0 && j >= 0; ) { pick[i] = opts[i][j]; const k = from[i][j]; let pi = i - 1; while (pi >= 0 && !opts[pi].length) pi--; i = pi; j = k; } }
    return pick;
  };
  // 쉘 위에 얹을 한 음의 후보 (바로 윗줄 · 손 안): 코드톤(쉘에 없는 5도 먼저) · 적힌 텐션(가장 먼저) · 키 안의 텐션
  /* altOn (12-25 낮, docs/pan.md '4. 컴핑과 판'): 판이 이 칸을 얼터드로 열었다 — 솔로가 ♭9 · ♯9 · ♭5 · ♭13을 치는 칸. 맨 위에 5도를 얹지 않고(솔로의 ♭13 · ♭5와 반음으로 부딪히는 건 텐션이 아니라 5도였다: 재 봄),
   *  [자동 텐션]을 켰으면 ♭9 · ♯9 · ♭13을 코드톤보다 먼저 얹는다 (판이 정한 색을 컴핑도 같이) */
  function topAdds(cells, chord, next, key, tension, altOn = false) {
    const open = OPEN(), st = Math.min(...cells.map((c) => c.string)) - 1;
    if (st < 1) return [];
    const fr = cells.map((c) => c.fret).filter((f) => f > 0), lo = fr.length ? Math.min(...fr) : 0, hi = fr.length ? Math.max(...fr) : 0;
    const have = new Set(cells.map((c) => mod(c.midi, 12))), topShell = Math.max(...cells.map((c) => c.midi));
    const written = writtenTensions(chord), auto = altOn ? ['♭9', '♯9', '♭13'] : tensionsFor(chord, next);
    const dom = chord.tones.some((t) => mod(t.pc - chord.rootPc, 12) === 4) && chord.tones.some((t) => mod(t.pc - chord.rootPc, 12) === 10);
    const inKey = (pc) => !key || dom || (KEY_PCS[key.mode === 'minor' ? 'minor' : 'major'] || KEY_PCS.major).includes(mod(pc - key.pc, 12));
    const triad = chord.tones.length < 4, out = [];
    for (let f = Math.max(1, hi - 3); f <= Math.min(MAXF(), (fr.length ? lo : 1) + 3); f++) {
      if (fr.length && Math.max(hi, f) - Math.min(lo, f) > 3) continue;
      const midi = open[st] + f, pc = mod(midi, 12), s = mod(pc - chord.rootPc, 12);
      if (midi <= topShell) continue;
      const tone = chord.tones.find((t) => t.pc === pc);
      let label = null, node = 0, ten = false;
      const w = written.find((t) => TENSION[t] === s), a = auto.find((t) => TENSION[t] === s);
      if (tone && altOn && s === 7 && !have.has(pc)) continue;
      if (tone) { label = NAME_BY_SEMIS[s] === '6' && chord.quality === 'dim7' ? '°7' : NAME_BY_SEMIS[s]; node = !have.has(pc) ? (s !== 7 ? -0.8 : triad ? -0.3 : 0.5) : tone.role === 'root' ? 1.7 : 1.3; } // ♭5 · ♯5는 그 코드의 색이라 싸게 · 겹치는 음은 비싸게
      else if (w) { label = w; node = -1.5; ten = true; }
      else if (tension && a && (altOn || inKey(pc))) { label = a; node = altOn ? -0.3 : triad ? 2 : TOP_LINE.ten; ten = true; } // [자동 텐션]을 켰을 때만 · 코드톤보다 조금 비싸게: 코드톤으로는 줄이 끊기는 자리에서만 // 3화음 곡은 5도가 손에 안 닿을 때만 텐션 (F가 F6로 바뀌면 곡의 색이 달라진다)
      else continue;
      const c = { string: st, fret: f, deg: label, label, midi, ten, top: true };
      if (fingers(cells.concat([c])) > 4) continue;
      out.push({ cell: c, node: node + 0.15 * (fr.length ? Math.max(hi, f) - Math.min(lo, f) : 0) });
    }
    return out;
  }
  /* 전형적인 탑 라인 (임시, 12-25 — 수 · 목 공부에서 실제 컴핑의 숫자로 대체. 사용자: "그러면 오늘은 전형적인 라인정도만 생성해놓고 / 수목 공부때 대체하자"):
   *  교본식 버릇 셋 — ① 공통음은 붙잡는다 (머무는 값 0) ② 움직일 때는 내려가는 걸음이 먼저 (가이드톤 줄: 7도 → 다음 코드의 3도) ③ 구간이 새로 시작하면 다시 위에서 (위로 뛰는 값 0).
   *  ten = 자동 텐션이 코드톤보다 비싼 만큼 (사용자: "막 너무 라인을 위한텐션말고 라인과 진행이 어우러지면 그때 텐션 섞어서") */
  const TOP_LINE = { stay: 0, down: 0.1, up: 0.45, leap: 1.5, far: 0.8, ten: 0.6 };
  function partner(chords, { tension = false, phrase = null, shape = 'auto', open = false, bass = true, bassLine = false, top = false, bassPlayer = false, box = null, center = 5, jitter = null, prev = null, prevTop = null, avoid = null, keys = null, alt = null } = {}) { // alt: 칸마다 판이 얼터드로 열었나 (topAdds)
    const n = chords.length, auto = shape !== 'barre' && shape !== 'shell' && shape !== 'small';
    const tmove = (a, b) => { const up = b.top - a.top, d = Math.abs(up); if (phrase && b.i != null && phrase[b.i] && up > 0) return 0; return d === 0 ? TOP_LINE.stay : d <= 2 ? (up < 0 ? TOP_LINE.down : TOP_LINE.up) : d <= 4 ? TOP_LINE.leap : TOP_LINE.leap + (d - 4) * TOP_LINE.far; }; // 맨 위 음 (TOP_LINE)
    const o = { shape: auto ? 'auto' : shape, open, bass, bassLine: bass && bassLine };
    // ① 손 자리: 모양 갈래 · 근음 줄 · 프렛
    const opts = chords.map((ch, i) => {
      if (!ch) return [];
      const seven = ch.tones.length >= 4;
      return ptCands(ch, o).map((c) => {
        let node = c.fam === 'open' ? -2.5 : c.fam === 'inv' ? (c.written ? 0 : c.inv === '3' ? 0.8 : 1.2) : auto ? (c.fam === (seven ? 'shell' : 'barre') ? 0 : 0.5) : 0;
        if (c.fam !== 'open') node += (box != null ? boxCost(c.cells, box) : 0.15 * Math.abs(c.mid - center)) + (c.hi > 12 ? (c.hi - 12) * 0.5 : 0);
        if (jitter != null) node += ptNoise(jitter, i, c.fam + c.form + ':' + c.lo) * 0.4;
        return Object.assign({}, c, { node, i });
      });
    });
    const move = (a, b) => {
      let v = 0.6 * Math.abs(a.mid - b.mid) + (auto && a.fam !== b.fam && a.fam !== 'open' && b.fam !== 'open' && a.fam !== 'inv' && b.fam !== 'inv' ? 0.4 : 0);
      if (top && a.fam === 'small' && b.fam === 'small') v += tmove(a, b); // 작게: 자리바꿈을 맨 위 음의 줄이 고른다
      if (o.bassLine) { const d = Math.abs(a.bass - b.bass); if (d >= 1 && d <= 2) v -= 1.2; } // 베이스가 걸음으로 이어지면 싸게
      return v;
    };
    let base = ptDp(opts, move, (c) => (prev ? move(prev, c) : 0));
    for (let guard = 0; o.bassLine && guard < n; guard++) { // 고른 자리바꿈(적힌 것 말고)은 이웃 베이스와 걸음으로 이어질 때만: 손이 가깝다는 까닭만으로 3도 · 5도를 깔지 않는다
      const step = (a, b) => !!a && !!b && Math.abs(a.bass - b.bass) >= 1 && Math.abs(a.bass - b.bass) <= 2;
      const bad = base.findIndex((c, i) => c && c.fam === 'inv' && !c.written && !step(i > 0 ? base[i - 1] : prev, c) && !step(c, base[i + 1]));
      if (bad < 0) break;
      opts[bad] = opts[bad].filter((c) => c.fam !== 'inv' || c.written);
      base = ptDp(opts, move, (c) => (prev ? move(prev, c) : 0));
    }
    if (!top) return base.map((c) => (c ? { cand: c, base: c } : null));
    // ② 맨 위 음: 손 자리는 그대로
    const tops = base.map((c, i) => {
      if (!c) return [];
      const ch = chords[i], nx = chords[(i + 1) % n], key = keys && keys[i], list = [];
      const withAdd = (cells, extra, more, skip) => topAdds(cells, ch, nx, key, tension, !!(alt && alt[i])).forEach((t) => { if (skip && skip(t)) return; const all = cells.concat([t.cell]), s2 = ptShape(c.fam, c.form, all); if (s2) list.push(Object.assign({}, c, s2, { node: t.node + extra, topAdd: t.cell.label }, t.cell.ten ? { ten: t.cell.label, tenN: 1 } : {}, more || {})); });
      if (c.fam === 'small') list.push(Object.assign({}, c, { node: 0 })); // 작게는 손 자리를 고를 때 이미 맨 위 음을 봤다
      else if (c.fam === 'shell') {
        withAdd(c.cells, 0);
        list.push(Object.assign({}, c, { node: 1 })); // 안 얹는 것도 후보: 겹치는 음(근음 · 3 · 7도를 한 번 더)을 얹느니 그대로
        if (bassPlayer && !c.upper) { const had = new Set(list.map((v) => v.topAdd)), low = c.cells.reduce((x, y) => (x.midi < y.midi ? x : y)); withAdd(c.cells.filter((x) => x !== low), 0.7, { noRoot: true }, (t) => !t.cell.ten || had.has(t.cell.label)); } // 베이스 주자가 있으면 근음을 뺀 것도 (손이 모자란 텐션까지)
      } else if (c.fam === 'barre') {
        [0, 1, 2].forEach((k) => { const cells = c.cells.filter((x) => x.string > k); const s2 = cells.length >= 3 && cells.length < c.cells.length + (k ? 0 : 1) ? ptShape(c.fam, c.form, cells) : null; if (s2 && (k === 0 || s2.top < c.top || cells.length < c.cells.length)) list.push(Object.assign({}, c, s2, { node: 0.15 * k })); });
      }
      if (!list.length) list.push(Object.assign({}, c, { node: 0 }));
      list.forEach((v) => { v.node += (jitter != null ? ptNoise(jitter + 7, i, 't' + v.top) * 0.5 : 0) + (avoid && avoid[i] === v.top ? 0.6 : 0); });
      return list;
    });
    const fin = ptDp(tops, tmove, (c) => (prevTop != null ? tmove({ top: prevTop }, c) : 0));
    return base.map((c, i) => (c ? { cand: fin[i] || c, base: c } : null));
  }

  TT.voicing = { partner, OPEN_DICT, lowMud, FEEL_OF, colorPlan, presets, fillMap, ARCH, boxCost, spanOk, banKey, invertMap, fingers, tensionShapes, tensionsFor, writtenTensions, MAP_STEPS, MAP_KEYS, KEY_SEMIS, keysFor, mapCell, mapName, optsFromCells, variants, isTension, GRID, gridChord, gridCells, GRID_CM7, GRID_EMPTY, gridKey, notesFor, notesFromCellsFor, rotate, SPAN, REF_DEG, TENSION, degOfRef, pcFor, labelFor, placements, autoName, notesFromCells, usable, lead, moveCost };
})(typeof window !== 'undefined' ? window : globalThis);
