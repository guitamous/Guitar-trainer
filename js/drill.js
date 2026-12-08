/*
 * drill.js — 연습 (2026-12-07 저녁, docs/drills.md): 코드 진행 위의 하농
 *  사용자: "솔로를 제작하려고 하면 음악적이지 않을 수밖에 없으니까 … 연습하는 거나 만들어야 했던 거였어" · "코드진행에 따른 하농제작기"
 *  - 앱은 솔로를 만들지 않는다. 솔로의 양분이 될 연습만: 규칙 하나를 진행 전체에 똑같이 적용한 연습 줄
 *  - 코드가 바뀌는 첫 박엔 착지 음(규칙: 이어서 · 코드톤 · 근음 · 3도 · 7도 · 3·7도), 그 사이는 패턴(걷기 · N음 묶음)으로 흐른다.
 *    착지 음은 '패턴이 그대로 가면 칠 음'에서 가장 가까운 것 (앱이 마음대로 고르지 않는다). 코드가 바뀌면 묶음은 착지 음에서 새로
 *  - 규칙 { mat 재료, rh 박자, sq 묶음(1 걷기 · 2~8: 도레미 · 레미파 · 미파솔 …), land 착지, reg 음역(home 제자리 · arch 올라갔다 내려오기),
 *          appr 들어가기(none · below 반음 아래에서 · encl 감싸기), hold 착지 음 길이(0 박자대로 · 4 4분 · 8 2분), dir 처음 방향 }
 *  - 박스(12-08, 기본): 4프렛 박스 안에서만. 꼭대기 · 바닥에서만 방향이 바뀐다. 바퀴를 넘어서도 이어 가서 몇 바퀴(cycles)에 한 줄 (buildBox)
 *  - 올라갔다 내려오기: 한 바퀴의 앞 절반은 위로, 뒤 절반은 아래로 (박스 가운데 둘레에서). 한 바퀴가 이음매 없이 다시 돌게 처음 음을 맞춰 본다
 *  - 단계(STAGES): 앱이 미리 골라 둔 규칙. 1단계 '가이드톤 2음 · 제자리'(사용자가 정한 것)부터 한 번에 축 하나씩
 *  - 곡과는 칸 목록으로만: [{ chord, key, start(곡 처음부터 16분), len(16분) }]. 화면 · 소리 없음 (app.js)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;
  const snap3 = (x) => Math.round(x * 3) / 3; // 셋잇단 자리: 16분 칸의 3분의 1 단위 (licks.js와 같다)
  const LO = 40; // 6번줄 개방 E2
  const HI = 79; // 1번줄 15프렛 G5
  const HOME = 60; // 시작 자리를 안 골랐을 때 가운데 (C4)

  // ---------- 축 ----------
  const AXES = Object.freeze({
    mat: ['guide', 'chord', 'tens', 'scale', 'pent'],
    rh: ['h2', 'q4', 'e8', 't8', 's16'],
    sq: [1, 2, 3, 4, 5, 6, 7, 8],
    land: ['any', 'chord', 'root', '3', '7', 'guide'],
    reg: ['box', 'arch'],
    appr: ['none', 'below', 'encl'],
    hold: [0, 4, 8],
    dir: [1, -1],
  });
  const UNIT = { h2: 8, q4: 4, e8: 2, t8: 4 / 3, s16: 1 }; // 음 하나 길이 (16분)
  const DEFAULT = Object.freeze({ mat: 'scale', rh: 'e8', sq: 1, land: 'chord', reg: 'box', appr: 'none', hold: 0, dir: 1 });
  const NAMES = {
    mat: { guide: '가이드톤(3·7도)', chord: '코드톤', tens: '코드톤+텐션', scale: '스케일', pent: '펜타토닉' },
    rh: { h2: '2분', q4: '4분', e8: '8분', t8: '셋잇단', s16: '16분' },
    sq: { 1: '걷기', 2: '2음 묶음', 3: '3음 묶음', 4: '4음 묶음', 5: '5음 묶음', 6: '6음 묶음', 7: '7음 묶음', 8: '8음 묶음' },
    land: { any: '이어서', chord: '코드톤', root: '근음', 3: '3도', 7: '7도', guide: '3·7도' },
    reg: { box: '박스 안', arch: '올라갔다 내려오기' },
    appr: { none: '그냥', below: '반음 아래에서', encl: '감싸기' },
    hold: { 0: '박자대로', 4: '4분', 8: '2분' },
    dir: { 1: '위로 먼저', '-1': '아래로 먼저' },
  };
  const AXIS_NAMES = { mat: '재료', rh: '박자', sq: '모양', land: '착지', reg: '음역', appr: '들어가기', hold: '착지 음 길이', dir: '처음 방향' };
  const DESC = {
    mat: { guide: '코드마다 3도와 7도만', chord: '코드톤(1·3·5·7)만', tens: '코드톤에 어울리는 텐션(9·11·13)까지', scale: '그 코드의 스케일 (Dm7은 도리안, G7은 믹솔리디안처럼 코드마다)', pent: '그 코드의 펜타토닉 (메이저 코드는 메이저 펜타, 마이너 코드는 마이너 펜타)' },
    rh: '음 하나 길이',
    sq: '걷기는 한 칸씩. N음 묶음은 도레미 · 레미파 · 미파솔처럼 N음을 묶어 한 칸씩 옮겨요',
    land: { any: '재료 음 그대로 이어서 (코드가 바뀌면 가던 쪽의 가장 가까운 재료 음)', chord: '코드가 바뀌는 첫 박엔 코드톤', root: '첫 박엔 근음', 3: '첫 박엔 3도 (sus는 4도)', 7: '첫 박엔 7도 (6코드는 6도, 3화음은 3도)', guide: '첫 박엔 3도나 7도 가운데 가까운 쪽' },
    reg: { box: '4프렛 박스 안에서만. 박스 꼭대기에 닿으면 내려오고 바닥에 닿으면 올라가요 (코드가 바뀌어도 방향은 그대로)', arch: '박스를 벗어나 한 바퀴의 앞 절반은 올라가고, 뒤 절반은 내려와요 (지판을 넓게. 처음 방향이 아래면 거꾸로)' },
    appr: { none: '착지 앞 음은 패턴대로 (멀면 한 칸 옆으로)', below: '착지 앞 음은 반음 아래', encl: '착지 앞 두 음: 스케일 한 칸 위 → 반음 아래 → 착지' },
    hold: { 0: '착지 음도 다른 음과 같은 길이', 4: '착지 음을 4분음표로 길게 잡고 나머지를 달려요', 8: '착지 음을 2분음표로 길게 잡고 나머지를 달려요' },
    dir: { 1: '처음엔 위로 (박스 바닥 쪽에서 시작)', '-1': '처음엔 아래로 (박스 꼭대기 쪽에서 시작)' },
  };
  const regName = (r) => (r.reg === 'arch' && r.dir < 0 ? '내려갔다 올라오기' : NAMES.reg[r.reg]);
  const okVal = (k, v) => AXES[k].find((x) => String(x) === String(k === 'reg' && v === 'home' ? 'box' : v)); // 예전 '제자리'는 박스로 (12-08)
  function cleanRule(x) {
    const o = {};
    Object.keys(DEFAULT).forEach((k) => { const v = x ? okVal(k, x[k]) : undefined; o[k] = v === undefined ? DEFAULT[k] : v; });
    return o;
  }
  const sameRule = (a, b) => Object.keys(DEFAULT).every((k) => String(a[k]) === String(b[k]));
  function describe(r) {
    const p = [NAMES.mat[r.mat], NAMES.rh[r.rh]];
    if (r.sq > 1) p.push(NAMES.sq[r.sq]);
    p.push(r.land === 'any' ? '이어서' : `${NAMES.land[r.land]} 착지`);
    if (r.hold) p.push(`착지 음 ${NAMES.hold[r.hold]}`);
    if (r.appr !== 'none') p.push(NAMES.appr[r.appr]);
    p.push(regName(r));
    return p.join(' · ');
  }

  // ---------- 단계 ----------
  //  한 번에 축 하나씩. bpm: [처음, 목표] (템포 사다리). goal: 할 것, ear: 들을 것
  const PARTS = Object.freeze([
    { n: 1, name: '코드톤 찾기', desc: '느리게, 박스 안에서. 코드마다 어느 음이 코드톤인지 손과 귀에 붙여요.' },
    { n: 2, name: '스케일로 잇기', desc: '8분음표로 흐르다가 코드가 바뀌는 첫 박에 맞춰 내려요.' },
    { n: 3, name: '묶음 (하농)', desc: '도레미 · 레미파처럼 묶어서 옮겨 가요. 코드가 바뀌면 착지 음에서 묶음을 새로 시작해요.' },
    { n: 4, name: '넓게', desc: '박스를 벗어나 한 바퀴에 지판을 올라갔다 내려와요.' },
    { n: 5, name: '들어가기', desc: '착지 음 앞을 길게 · 반음 · 감싸기로. 비밥 말투의 바탕이에요.' },
  ]);
  const st = (id, part, name, rule, bpm, goal, ear) => Object.freeze({ id, part, name, rule: Object.freeze(cleanRule(Object.assign({}, DEFAULT, rule))), bpm, goal, ear });
  const STAGES = Object.freeze([
    st('gt2', 1, '가이드톤 2음', { mat: 'guide', rh: 'h2', land: 'any' }, [60, 100],
      '코드마다 3도와 7도 두 음만 2분음표로, 박스 안을 오르내려요. 코드가 바뀔 때 같은 음이 있으면 그대로, 없으면 가던 쪽으로 가장 가까운 음.',
      '앞 코드의 3도가 다음 코드의 7도로 그대로 남는 자리를 들어요. 그게 진행의 뼈대예요.'),
    st('ct4', 1, '코드톤 4분', { mat: 'chord', rh: 'q4', land: 'any' }, [60, 120],
      '코드톤(1·3·5·7)만 4분음표로 한 방향으로 밟다가 박스 끝에 닿으면 돌아와요. 코드가 바뀌면 가던 쪽의 가장 가까운 코드톤으로.',
      '코드가 바뀌는 첫 박에서 소리가 새 코드로 바뀌는 순간을 들어요.'),
    st('ct4-3', 1, '코드톤 4분 · 3도 착지', { mat: 'chord', rh: 'q4', land: '3' }, [60, 120],
      '코드마다 첫 박은 3도. 나머지 박은 코드톤으로 이어요.',
      '3도가 메이저 · 마이너를 정해요. 첫 박마다 코드 색이 바뀌는 걸 들어요.'),
    st('ct4-7', 1, '코드톤 4분 · 7도 착지', { mat: 'chord', rh: 'q4', land: '7' }, [60, 120],
      '코드마다 첫 박은 7도 (6코드는 6도, 3화음은 3도). 나머지 박은 코드톤으로.',
      '7도는 다음 코드로 끌려가는 음이에요. 다음 코드에서 반음 아래로 풀리는 자리를 찾아요.'),
    st('ct8', 2, '코드톤 8분', { mat: 'chord', rh: 'e8', land: 'any' }, [60, 110],
      '코드톤을 8분음표로. 4분보다 두 배 넓게 지판을 써요.',
      '아르페지오가 코드마다 끊기지 않고 한 줄로 이어지게.'),
    st('sc8', 2, '스케일 8분 · 코드톤 착지', { mat: 'scale', rh: 'e8', land: 'chord' }, [60, 120],
      '그 코드의 스케일로 한 칸씩 걷다가, 코드가 바뀌는 첫 박엔 코드톤에 내려요.',
      '첫 박이 코드톤이면 스케일만 걸어도 코드가 들려요.'),
    st('sc8-3', 2, '스케일 8분 · 3도 착지', { mat: 'scale', rh: 'e8', land: '3' }, [60, 120],
      '스케일로 걷다가 코드마다 첫 박은 3도. 3도 앞 음은 한 칸이나 반음으로 들어가요.',
      '빠르게 흘러도 첫 박의 3도가 코드를 말해 줘요.'),
    st('sc8-7', 2, '스케일 8분 · 7도 착지', { mat: 'scale', rh: 'e8', land: '7' }, [60, 120],
      '스케일로 걷다가 코드마다 첫 박은 7도.',
      '7도에 내리면 소리가 다음으로 가고 싶어져요. 3도 착지와 비교해 들어요.'),
    st('pt8-3', 2, '펜타토닉 8분 · 3도 착지', { mat: 'pent', rh: 'e8', land: '3' }, [60, 120],
      '펜타토닉 길로 가다가 첫 박엔 3도. 3도가 펜타토닉 밖이면 반음으로 들어가요 (물결 밑줄).',
      '익숙한 펜타 손 모양이 코드를 따라가기 시작하는 걸 들어요.'),
    st('g2', 3, '2음 묶음 (도레 · 레미)', { mat: 'scale', rh: 'e8', sq: 2, land: 'chord' }, [60, 110],
      '두 음씩 묶어 한 칸씩 옮겨요: 도레 · 레미 · 미파. 코드가 바뀌면 코드톤에서 묶음을 새로.',
      '묶음 머리(도 · 레 · 미)가 한 칸씩 오르는 큰 줄을 들어요.'),
    st('g3', 3, '3음 묶음 셋잇단 (도레미 · 레미파)', { mat: 'scale', rh: 't8', sq: 3, land: 'chord' }, [50, 100],
      '셋잇단 한 박에 묶음 하나: 도레미 · 레미파 · 미파솔.',
      '박마다 묶음이 하나씩 떨어져서 박이 또렷하게 들려요.'),
    st('g4', 3, '4음 묶음 8분', { mat: 'scale', rh: 'e8', sq: 4, land: 'chord' }, [60, 110],
      '네 음씩 묶어 옮겨요: 도레미파 · 레미파솔. 8분음표라 두 박에 묶음 하나.',
      '묶음 머리가 1박 · 3박에 오는 걸 느껴요.'),
    st('ctg3', 3, '코드톤 3음 묶음 셋잇단 (1·3·5 · 3·5·7)', { mat: 'chord', rh: 't8', sq: 3, land: 'any' }, [50, 100],
      '코드톤을 세 개씩 묶어 옮겨요: 1·3·5 · 3·5·7 · 5·7·1.',
      '3화음이 코드 안에서 줄줄이 쌓이는 소리.'),
    st('g4-16', 3, '4음 묶음 16분 · 3도 착지', { mat: 'scale', rh: 's16', sq: 4, land: '3' }, [50, 90],
      '16분음표 한 박에 묶음 하나. 코드마다 첫 박은 3도에서 묶음을 시작해요.',
      '빨라져도 박 머리가 3도 · 묶음 머리에 딱 맞게.'),
    st('arch8', 4, '스케일 8분 · 올라갔다 내려오기', { mat: 'scale', rh: 'e8', land: 'chord', reg: 'arch' }, [60, 120],
      '한 바퀴의 앞 절반은 올라가고 뒤 절반은 내려와요. 손이 지판을 따라 옮겨 가요.',
      '높이가 달라져도 첫 박의 코드톤은 그대로 들려요.'),
    st('arch-ct3', 4, '코드톤 셋잇단 · 올라갔다 내려오기', { mat: 'chord', rh: 't8', land: 'any', reg: 'arch' }, [50, 100],
      '코드톤을 셋잇단으로 지판 위까지 올라갔다 내려와요.',
      '높은 자리에서도 코드톤 자리를 바로 찾는지.'),
    st('arch16', 4, '4음 묶음 16분 · 올라갔다 내려오기', { mat: 'scale', rh: 's16', sq: 4, land: '3', reg: 'arch' }, [50, 90],
      '4음 묶음을 16분으로 지판 위아래로. 첫 박은 3도.',
      '빠른 묶음이 자리를 옮겨도 고르게.'),
    st('hold3', 5, '3도 길게 + 8분', { mat: 'scale', rh: 'e8', land: '3', hold: 4 }, [60, 120],
      '코드마다 3도를 4분음표로 길게 잡고, 나머지를 8분으로 달려 다음 3도에 내려요.',
      '길게 잡은 3도가 귀에 박혀요. 달리는 음은 다음 3도를 향해 가요.'),
    st('below3', 5, '반음 아래에서 3도로', { mat: 'scale', rh: 'e8', land: '3', appr: 'below' }, [60, 120],
      '3도 바로 앞 음은 늘 반음 아래 음이에요.',
      '반음 아래에서 3도로 올라가는 끌림을 들어요.'),
    st('encl3', 5, '감싸기로 3도', { mat: 'scale', rh: 'e8', land: '3', appr: 'encl' }, [60, 120],
      '3도 앞 두 음: 스케일 한 칸 위 → 반음 아래 → 3도.',
      '위아래로 감싸고 들어가는 비밥 말투예요.'),
    st('encl16', 5, '감싸기 16분 · 3·7도', { mat: 'scale', rh: 's16', land: 'guide', appr: 'encl' }, [50, 90],
      '16분으로 흐르다가 3도나 7도(가까운 쪽)를 감싸고 들어가요.',
      '빨라도 감싸기 세 음이 한 덩어리로 들리게.'),
  ]);
  const stageById = (id) => STAGES.find((s) => s.id === id) || null;
  // 내가 짠 연습(이 곡 연습)의 템포 사다리 처음 [처음, 목표]: 박자로 (빠른 박자일수록 낮게)
  const TEMPO = Object.freeze({ h2: [60, 120], q4: [60, 120], e8: [60, 120], t8: [50, 100], s16: [50, 90] });
  const tempoOf = (r) => (TEMPO[r && r.rh] || TEMPO.e8).slice();

  // ---------- 칸 준비: 재료 음 ----------
  const semisOf = (chord) => chord.tones.map((t) => mod(t.pc - chord.rootPc, 12));
  // 그 코드의 펜타토닉: 장 1 2 3 5 6 · 단 1 ♭3 4 5 ♭7 · sus 1 2 4 5 ♭7 · dim7은 코드톤 넷. 스케일(키를 따라 굽은)에 없는 음은 옆 후보로
  function pentOf(chord, scalePcs) {
    const r = chord.rootPc;
    const has = semisOf(chord);
    const ok = (x) => has.includes(x) || scalePcs.includes(mod(r + x, 12));
    const fifth = [7, 6, 8].find((x) => has.includes(x)) ?? 7;
    let want;
    if (has.includes(4)) want = [0, [2, 3, 1], 4, fifth, [9, 10]];
    else if (has.includes(3) && has.includes(6) && has.includes(9)) want = [0, 3, 6, 9];
    else if (has.includes(3)) want = [0, 3, [5], fifth, [10, 9, 11]];
    else want = [0, [2], 5, fifth, [10, 9]];
    const out = [];
    want.forEach((w) => { const x = (Array.isArray(w) ? w : [w]).find(ok); if (x != null && !out.includes(mod(r + x, 12))) out.push(mod(r + x, 12)); });
    return out.sort((a, b) => a - b);
  }
  // 3도(sus는 4도 · 2도) · 7도(6코드는 6도, 없으면 3도)
  function degPcs(chord) {
    const pcOf = (labels) => { const t = chord.tones.find((x) => labels.includes(x.label)); return t ? t.pc : null; };
    let third = pcOf(['3', 'b3']);
    if (third == null) third = pcOf(['4', '2']);
    if (third == null) third = chord.rootPc;
    const sev = pcOf(['7', 'b7', 'bb7', '6']);
    return { third, seventh: sev == null ? third : sev, hasSeventh: sev != null };
  }
  function prep(s) {
    const kind = [];
    for (let pc = 0; pc < 12; pc++) kind.push(TH().toneOf(s.chord, pc, s.key).kind);
    const chordPcs = [...new Set(s.chord.tones.map((t) => t.pc))].sort((a, b) => a - b);
    const scalePcs = [];
    for (let pc = 0; pc < 12; pc++) if (kind[pc] !== 'out') scalePcs.push(pc);
    const dg = degPcs(s.chord);
    const guidePcs = [...new Set([dg.third, dg.hasSeventh ? dg.seventh : s.chord.rootPc])].sort((a, b) => a - b); // 3화음은 3도 · 근음
    const tensPcs = [...new Set(chordPcs.concat(scalePcs.filter((pc) => kind[pc] === 'tension')))].sort((a, b) => a - b);
    return Object.assign({}, s, { kind, chordPcs, scalePcs, guidePcs, tensPcs, pentPcs: pentOf(s.chord, scalePcs), third: dg.third, seventh: dg.seventh });
  }
  const matOf = (c, mat) => ({ guide: c.guidePcs, chord: c.chordPcs, tens: c.tensPcs, scale: c.scalePcs, pent: c.pentPcs }[mat]);
  const landOf = (c, land, mat) => (land === 'any' ? matOf(c, mat) : land === 'chord' ? c.chordPcs : land === 'root' ? [c.chord.rootPc]
    : land === '3' ? [c.third] : land === '7' ? [c.seventh] : [...new Set([c.third, c.seventh])]);
  // p에서 dir 쪽으로 가장 가까운, pcs에 든 음
  function stepBy(p, dir, pcs) {
    for (let d = 1; d <= 12; d++) { const q = p + dir * d; if (pcs.includes(mod(q, 12))) return q; }
    return null;
  }
  function walkN(p, dir, n, pcs) { let q = p; for (let i = 0; i < n; i++) q = stepBy(q, dir, pcs); return q; }

  // 칸 안 음 자리 [{ t, len, tri? }]: 착지 음(첫 박, hold면 길게) + 박자대로. 셋잇단은 박 머리부터 (길게 잡은 뒤에도)
  function timesOf(seg, r) {
    const u = UNIT[r.rh];
    const tri = r.rh === 't8';
    const end = seg.start + seg.len;
    let h = r.hold > u ? r.hold : u;
    if (tri && h !== u) h = Math.ceil(h / 4) * 4;
    if (h >= seg.len) return [{ t: seg.start, len: seg.len }];
    const out = [];
    let t = seg.start;
    let k = 0;
    if (h !== u) { out.push({ t, len: h }); t += h; }
    while (end - t > 1e-6) {
      const len = Math.min(u, snap3(end - t));
      out.push(tri && len === u ? { t, len, tri: { s: 4, k: k % 3 } } : { t, len });
      k++;
      t = snap3(t + u);
    }
    return out;
  }

  // ---------- 연습 줄 ----------
  /* build(칸 목록, 규칙, { home: 시작 자리 음 }) → { notes: [{ bar, at, len, midi, i, seg, land, ap?, x?, tri? }], segs: [{ land, landPc }], total, rule, home, win }
   *  land: 칸 첫 음(착지) · ap: 착지로 들어가려고 고친 음(감싸기 · 반음 아래 · 한 칸 옆) · x: 그 칸 재료 밖 음 */
  function build(slots, rule0, opts0 = {}) {
    const r = cleanRule(rule0);
    if (!slots || !slots.length) return { notes: [], segs: [], total: 0, rule: r, home: HOME, win: null, cycles: 1 };
    if (r.reg === 'box') return buildBox(slots, r, opts0);
    const G = boxGeom(opts0.box, opts0.key || slots[0].key);
    const opts = Object.assign({}, opts0, opts0.home == null ? { home: Math.max(LO + 15, Math.min(HI - 17, Math.round((G.lo + G.hi) / 2))) } : {}); // 박스 가운데 둘레 (올라갔다 내려오기가 지판 끝을 넘지 않게)
    const segs = slots.map(prep);
    const total = segs.reduce((a, s) => Math.max(a, s.start + s.len), 0);
    segs.forEach((s) => { s.times = timesOf(s, r); s.M = matOf(s, r.mat); s.Lp = landOf(s, r.land, r.mat); });
    const picked = opts.home != null && Number.isFinite(Number(opts.home));
    const home = Math.max(LO + 6, Math.min(HI - 6, Math.round(picked ? Number(opts.home) : HOME)));
    const sparse = r.mat === 'chord' || r.mat === 'tens' || r.mat === 'guide'; // 한 칸이 3도쯤 (코드톤): 제자리도 조금 넓게
    const wr = sparse ? 11 : 9;
    const win = r.reg === 'arch' ? { lo: Math.max(LO + 2, home - 15), hi: Math.min(HI - 2, home + 15) } : { lo: Math.max(LO, home - wr), hi: Math.min(HI, home + wr) };
    const half = total / 2;
    const slowOf = (s) => r.reg === 'home' && s.times.length <= 2;
    // 착지 음 후보(pcs) 가운데 ref에 가장 가까운 것. 느린 연습은 같은 음도 좋고(같으면 가운데 쪽), 흐르는 연습은 되풀이 · 거꾸로를 조금 피한다
    function landNear(pcs, ref, q, d, slow) {
      let best = null;
      let bc = Infinity;
      for (let x = Math.max(LO, win.lo - 2); x <= Math.min(HI, win.hi + 2); x++) {
        if (!pcs.includes(mod(x, 12))) continue;
        let c = Math.abs(x - ref);
        if (slow || q == null) c += Math.abs(x - home) * 0.01 + Math.max(0, Math.abs(x - home) - 6) * 0.15 + (Math.sign(x - ref) === d ? 0 : 0.001); // 가운데에서 멀어지면 조금씩 당긴다
        else { if (x === q) c += 0.6; if (Math.sign(x - q) !== d) c += 0.3; }
        if (c < bc - 1e-9) { bc = c; best = x; }
      }
      return best;
    }
    // 패턴 한 걸음. s: { q 지금 음, d 방향, head 묶음 머리, j 묶음 안 자리, turn 방금 돌았다 }
    function step(s, M) {
      const k = r.sq;
      if (k === 1) {
        let nx = stepBy(s.q, s.d, M);
        if ((s.d > 0 && nx > win.hi) || (s.d < 0 && nx < win.lo)) { s.d = -s.d; nx = stepBy(s.q, s.d, M); }
        s.q = nx;
        return nx;
      }
      s.j += 1;
      if (s.j >= k) { // 새 묶음: 머리가 한 칸 (돌았으면 마지막 음에서 한 칸)
        s.j = 0;
        let h = s.turn ? stepBy(s.q, s.d, M) : stepBy(s.head, s.d, M);
        s.turn = false;
        const end = walkN(h, s.d, k - 1, M);
        if ((s.d > 0 && end > win.hi) || (s.d < 0 && end < win.lo)) { s.d = -s.d; h = stepBy(s.q, s.d, M); }
        s.head = h;
        s.q = h;
        return h;
      }
      let nx = stepBy(s.q, s.d, M);
      if (nx < LO || nx > HI) { s.d = -s.d; nx = stepBy(s.q, s.d, M); } // 지판 끝: 묶음 안에서도 돌아온다
      s.q = nx;
      return nx;
    }
    // 느린 연습(코드마다 음 둘 이하): 다음 재료 음 가운데 가운데(home) 쪽
    function stepSlow(s, M) {
      const up = stepBy(s.q, 1, M);
      const dn = stepBy(s.q, -1, M);
      const du = Math.abs(up - home);
      const dd = Math.abs(dn - home);
      const nx = du < dd ? up : dd < du ? dn : s.d > 0 ? up : dn;
      s.d = nx > s.q ? 1 : -1;
      s.q = nx;
      return nx;
    }
    /* 칸 끝(착지 앞) 짜기: 착지 후보(cands) 가운데 하나를 고르고, 그리로 계단처럼 들어가게 칸 끝 음 몇 개(K ≤ 4)를 다시 짠다.
     *  들어가기 규칙(반음 아래 · 감싸기)은 끝에 붙는 고정 음. 패턴 음을 덜 바꾸고(바꾼 음마다 값), 덜 뛰고, 같은 음을 되풀이하지 않는 쪽.
     *  묶음(N음)은 묶음 머리로 돌아가는 뜀(N−1칸까지)을 패턴으로 본다. 고른 착지 음을 돌려준다 */
    function planEnd(notes, c, cands, P, dPat) {
      const n = notes.length;
      const M = c.M;
      const isM = (m) => M.includes(mod(m, 12));
      const between = (p, q) => { let k = 0; const dd = Math.sign(q - p); for (let m = p + dd; m !== q; m += dd) if (isM(m)) k++; return k; };
      const move = (p, q) => { // 칸 안 한 걸음 값
        if (p === q) return 3;
        const d = Math.abs(q - p);
        const bw = between(p, q);
        if (isM(q) && bw === 0) return isM(p) ? 0 : d <= 2 ? 0.2 : 1;
        if (d === 1) return 1.5; // 반음 (재료 밖): 꼭 필요할 때만 (돌아 들어가기보다 비싸게)
        if (isM(q) && bw === 1 && d <= 5) return 1;
        return 2 + 0.3 * d;
      };
      const intoX = (p, x) => { // 착지로 들어가는 걸음 값 (착지 음은 재료 밖일 수 있다)
        if (p === x) return r.sq === 2 ? 0.2 : 3; // 2음 묶음은 묶음 끝 음이 다음 묶음 머리 (도레 · 레미)
        const d = Math.abs(x - p);
        const bw = between(p, x);
        if (bw === 0) return d <= (sparse ? 5 : 4) ? 0 : 0.6;
        if (r.sq > 1 && bw <= r.sq - 2) return 0.2;
        if (bw === 1 && d <= 5) return 1;
        return 2 + 0.3 * d;
      };
      const turn = (a, b) => (a && b && a !== b ? 0.25 : 0);
      // a(고정)에서 K음 지나 b로: 가장 값싼 길 (음 후보는 재료 음 + b 반음 옆)
      const tail = (a, aDir, b, K, fin, x) => {
        if (K === 0) return { c: fin(a, aDir), path: [] };
        const pool = [];
        for (let m = Math.max(LO, Math.min(a, b) - 5); m <= Math.min(HI, Math.max(a, b) + 5); m++) if (isM(m) || Math.abs(m - b) === 1) pool.push(m);
        const early = (m) => (m === x ? 1.2 : 0); // 착지 음을 미리 치지 않게
        let layer = pool.map((m) => ({ m, dir: Math.sign(m - a), c: move(a, m) + turn(aDir, Math.sign(m - a)) + early(m), back: null }));
        for (let i = 1; i < K; i++) {
          const nx = new Map();
          layer.forEach((s0) => pool.forEach((m) => {
            const dir = Math.sign(m - s0.m);
            const cc = s0.c + move(s0.m, m) + turn(s0.dir, dir) + early(m);
            const key = m * 3 + dir + 1;
            const o = nx.get(key);
            if (!o || cc < o.c) nx.set(key, { m, dir, c: cc, back: s0 });
          }));
          layer = [...nx.values()];
        }
        let best = null;
        layer.forEach((s0) => { const cc = s0.c + fin(s0.m, s0.dir); if (!best || cc < best.c) best = { c: cc, s: s0 }; });
        const path = [];
        for (let s0 = best.s; s0; s0 = s0.back) path.unshift(s0.m);
        return { c: best.c, path };
      };
      const room = n - 1; // 착지 음(칸 첫 음)은 그대로
      const lastNow = notes[n - 1].midi;
      let best = null;
      cands.forEach((x) => {
        const up0 = stepBy(x, 1, c.scalePcs);
        const up = up0 <= HI ? up0 : x + 1 <= HI ? x + 1 : null; // 지판 끝(1번줄 15프렛)을 넘지 않게
        const dn = x - 1 >= LO ? x - 1 : null; // 6번줄 개방현 아래는 없다
        let suf = room < 1 || dn == null ? [] : r.appr === 'encl' ? (up != null ? [up, dn] : [dn]) : r.appr === 'below' ? [dn] : [];
        if (suf.length > room) suf = suf.slice(suf.length - room);
        const s = suf.length;
        const b = s ? suf[0] : x;
        const fin = s ? (p, pd) => move(p, b) + turn(pd, Math.sign(b - p)) : (p, pd) => intoX(p, x) + turn(pd, Math.sign(x - p));
        const base = 0.3 * Math.abs(x - P) + (Math.sign(x - lastNow) === dPat ? 0 : r.reg === 'arch' ? 0.8 : 0.15); // 올라갔다 내려오기는 가는 쪽을 더 지킨다
        for (let K = 0; K <= Math.min(4, room - s); K++) {
          const iA = n - s - K - 1;
          const a = notes[iA].midi;
          const aDir = iA > 0 ? Math.sign(a - notes[iA - 1].midi) : 0;
          const t = tail(a, aDir, b, K, fin, x);
          let changed = 0;
          t.path.forEach((m, j) => { if (m !== notes[iA + 1 + j].midi) changed++; });
          const cost = t.c + 0.45 * changed + base;
          if (!best || cost < best.cost - 1e-9) best = { cost, x, iA, path: t.path, suf };
        }
      });
      best.path.forEach((m, j) => { const nt = notes[best.iA + 1 + j]; if (nt.midi !== m) { nt.midi = m; nt.ap = true; } });
      best.suf.forEach((m, j) => { const nt = notes[n - best.suf.length + j]; nt.midi = m; nt.ap = true; });
      return best.x;
    }
    // 착지 후보: 패턴이 갈 음(P) 둘레의 착지 음, 가까운 것부터 넷
    function candsNear(pcs, P) {
      const out = [];
      for (let x = Math.max(LO, win.lo - 2); x <= Math.min(HI, win.hi + 2); x++) if (pcs.includes(mod(x, 12)) && Math.abs(x - P) <= 9) out.push(x);
      if (!out.length) { const x = landNear(pcs, P, null, 1, true); if (x != null) out.push(x); }
      return out.sort((a, b) => Math.abs(a - P) - Math.abs(b - P)).slice(0, 4);
    }
    // 한 바퀴: start(첫 칸 착지)에서. 마지막 칸 다음 착지(이음매)는 wrap으로 돌려준다 (마지막 칸 끝은 고치지 않는다)
    function pass(start) {
      const s = { q: start, d: r.dir, head: start, j: 0, turn: false };
      let flipped = r.reg !== 'arch';
      const out = [];
      for (let i = 0; i < segs.length; i++) {
        const c = segs[i];
        const slow = slowOf(c);
        const notes = [];
        c.times.forEach((tm, j) => {
          if (!flipped && tm.t >= half - 1e-6) { flipped = true; if (s.d === r.dir) { s.d = -r.dir; s.turn = true; s.j = r.sq - 1; } } // 절반: 돌아온다
          const m = j === 0 ? s.q : slow ? stepSlow(s, c.M) : step(s, c.M);
          notes.push(Object.assign({ t: tm.t, len: tm.len, midi: m, seg: i, land: j === 0 }, tm.tri ? { tri: tm.tri } : {}));
        });
        out.push(notes);
        const last = i + 1 >= segs.length;
        const ns = segs[last ? 0 : i + 1];
        if (!flipped && !last && ns.start >= half - 1e-6) { flipped = true; if (s.d === r.dir) s.d = -r.dir; }
        let L;
        let P = s.q;
        if (slowOf(ns) || slow) L = landNear(ns.Lp, s.q, s.q, s.d, true);
        else {
          const sim = Object.assign({}, s);
          P = step(sim, ns.M); // 패턴이 그대로 가면 칠 음 (다음 코드 재료로)
          s.d = sim.d;
          L = candsNear(ns.Lp, P)[0];
        }
        if (last) return { segs: out, wrap: L, P, d: s.d };
        if (!slow) {
          let cs = candsNear(ns.Lp, P);
          if (r.reg === 'arch') { const q = notes[notes.length - 1].midi; const keep = cs.filter((x) => (x - q) * s.d >= 0 && Math.abs(x - P) <= 6); if (keep.length) cs = keep; } // 올라갔다 내려오기: 가는 쪽의 가까운 착지가 있으면 그것만
          L = planEnd(notes, c, cs, P, s.d);
        }
        const prevM = notes[notes.length - 1].midi;
        if (r.sq === 1 && !slow && r.reg !== 'arch' && L !== prevM) s.d = Math.sign(L - prevM); // 걷기: 들어온 쪽으로 이어 간다 (묶음 · 올라갔다 내려오기는 가던 방향 그대로)
        Object.assign(s, { q: L, head: L, j: 0, turn: false });
        if (r.sq > 1) { const e = walkN(L, s.d, r.sq - 1, ns.M); if ((s.d > 0 && e > win.hi) || (s.d < 0 && e < win.lo)) s.d = -s.d; } // 첫 묶음도 자리 안에
      }
      return null;
    }
    // 첫 음: 첫 칸 착지 음 가운데 시작 자리(올라갔다 내려오기는 아래쪽)에서 가까운 것. 한 바퀴 끝의 착지가 첫 음과 같아지게 몇 번 맞춰 본다
    let start = landNear(segs[0].Lp, r.reg === 'arch' ? (r.dir > 0 ? win.lo + 3 : win.hi - 3) : picked ? home : home - r.dir * 3, null, r.dir, true);
    let best = null;
    const tried = new Set();
    if (r.reg === 'arch') { // 올라갔다 내려오기: 처음 음은 아래쪽(내려갔다 올라오기는 위쪽) 1옥타브 안에서, 한 바퀴 끝이 가장 가깝게 돌아오는 것
      const edge = r.dir > 0 ? win.lo : win.hi;
      for (let x = Math.min(edge, edge + r.dir * 12); x <= Math.max(edge, edge + r.dir * 12); x++) {
        if (!segs[0].Lp.includes(mod(x, 12))) continue;
        const p = pass(x);
        const score = Math.abs(p.wrap - x) + Math.abs(x - edge) * 0.05;
        if (!best || score < best.score) best = { p, start: x, score };
      }
    }
    // 제자리: 시작 자리 둘레(±7)의 첫 칸 착지 음마다 한 바퀴 돌려 보고, 이음매가 매끄럽고 시작 자리에서 멀지 않은 것 (+ 끝이 가리키는 음에서 몇 번 더)
    const tryStart = (x) => {
      if (tried.has(x)) return null;
      tried.add(x);
      const p = pass(x);
      const score = Math.abs(p.wrap - x) + Math.max(0, Math.abs(x - home) - 5) * 0.3 + Math.abs(x - home) * 0.01;
      if (!best || score < best.score) best = { p, start: x, score };
      return p;
    };
    if (r.reg !== 'arch') {
      tryStart(start);
      const near = [];
      for (let x = home - 7; x <= home + 7; x++) if (x >= LO && x <= HI && segs[0].Lp.includes(mod(x, 12))) near.push(x);
      near.sort((x, y) => Math.abs(x - home) - Math.abs(y - home)).slice(0, 5).forEach(tryStart); // 가까운 다섯 (긴 곡도 빠르게)
      for (let it = 0; it < 4 && best.p.wrap !== best.start && Math.abs(best.p.wrap - home) <= 9; it++) if (!tryStart(best.p.wrap)) break;
    }
    const lines = best.p.segs;
    const lastSeg = segs[segs.length - 1];
    if (!slowOf(lastSeg)) planEnd(lines[lines.length - 1], lastSeg, [best.start], best.p.P, best.p.d); // 이음매: 마지막 칸 끝 → 첫 음
    const notes = [];
    lines.forEach((ns, si) => ns.forEach((n) => {
      const o = { bar: Math.floor(n.t / 16), at: snap3(n.t - Math.floor(n.t / 16) * 16), len: n.len, midi: n.midi, seg: si, land: n.land };
      if (n.tri) o.tri = n.tri;
      if (n.ap) o.ap = true;
      if (!n.land && !segs[si].M.includes(mod(n.midi, 12))) o.x = true;
      o.i = notes.length;
      notes.push(o);
    }));
    place(notes, null, G.fret);
    return { notes, segs: lines.map((ns) => ({ land: ns[0].midi, landPc: mod(ns[0].midi, 12) })), total, rule: r, home, win, cycles: 1, box: { set: G.set, fret: G.fret, auto: G.auto, strings: G.strings, lo: G.lo, hi: G.hi } };
  }

  // ---------- 지판 자리: 손이 한 자리(포지션)에 머물다가 음이 멀어지면 천천히 옮겨 간다 ----------
  //  from: 고른 시작 자리 { string, fret } (없으면 첫 음을 hand0(박스 검지) · 5프렛 둘레에서)
  function place(notes, from = null, hand0 = null) {
    const FB = TT.fretboard;
    if (!FB || !notes.length) return notes;
    let prev = from && FB.midiAt(from.string, from.fret) === notes[0].midi ? from : null;
    let hand = from ? from.fret : null;
    if (hand == null) {
      const h0 = hand0 == null ? 5 : hand0 + 1;
      const c = FB.placesOf(notes[0].midi).filter((p) => p.fret <= 15).sort((a, b) => Math.abs(a.fret - h0) - Math.abs(b.fret - h0));
      hand = c.length ? c[0].fret : 5;
    }
    notes.forEach((n) => {
      let best = null;
      let bc = Infinity;
      FB.placesOf(n.midi).forEach((p) => {
        if (p.fret > 15) return;
        const away = Math.abs(p.fret - hand);
        let c = Math.max(0, away - 2) * 1.2 + away * 0.15;
        if (prev) c += 0.35 * Math.abs(p.string - prev.string) + 0.1 * Math.abs(p.fret - prev.fret);
        if (p.fret === 0) c += 0.4;
        if (c < bc) { bc = c; best = p; }
      });
      if (best) { n.place = { string: best.string, fret: best.fret }; prev = n.place; hand = hand * 0.75 + best.fret * 0.25; }
    });
    return notes;
  }

  // ---------- 박스 (12-08, 사용자: "이 박스 안에 가둬 두고 이 박스 안에서 오르내려야 할 것 같아. 범위를 최대한 가두는 거야") ----------
  //  박스 = 4프렛(검지 f ~ 새끼 f+3) × 고른 줄. 양옆 1프렛(f−1 · f+4)이 옆 칸.
  //  - 연습 줄(재료 음)은 박스 안(초록)만 밟는다
  //  - 반음(재료 밖 음)은 박스 안 빈칸 → 박스 안에 없는 음이면 옆 칸 → 박스 범위(가장 낮은 음 ~ 가장 높은 음) 밖으로 나가는 옆 칸은 '회색':
  //    쓸 수는 있지만 웬만하면 안 쓴다 (값을 크게. 반음 아래에서 들어가기처럼 규칙이 그 음을 꼭 원할 때만)
  //  - 방향은 박스 꼭대기 · 바닥에서만 바뀐다. 코드가 바뀌면 가던 쪽으로 가장 가까운 착지 음 (가던 쪽에 없으면 거기서 돈다)
  //  - 바퀴를 넘어서도 끊지 않고 이어 간다: 같은 줄이 다시 나올 때까지 몇 바퀴(cycles)를 한 줄로
  //  기본 자리: C 아이오니안(사용자 그림)이면 검지 2프렛, 다른 키는 같은 모양을 옮긴다 (마이너 키는 나란한 메이저로)
  const BOX_SET_ORDER = Object.freeze(['all', '654', '543', '432', '321']);
  const BOX_SETS = Object.freeze({ all: [6, 5, 4, 3, 2, 1], 654: [6, 5, 4], 543: [5, 4, 3], 432: [4, 3, 2], 321: [3, 2, 1] });
  const BOX_SET_NAMES = Object.freeze({ all: '6줄 전체', 654: '6·5·4번줄', 543: '5·4·3번줄', 432: '4·3·2번줄', 321: '3·2·1번줄' });
  const boxAutoFret = (key) => { const pc = key && key.mode === 'minor' ? mod(key.pc + 3, 12) : mod(key ? key.pc : 0, 12); return ((2 + pc) % 12) || 12; };
  function cleanBox(x) {
    const o = x && typeof x === 'object' ? x : {};
    return { set: BOX_SET_ORDER.includes(String(o.set)) ? String(o.set) : 'all', fret: Number.isInteger(o.fret) && o.fret >= 1 && o.fret <= 12 ? o.fret : null };
  }
  /* 박스 모양: { set, fret(검지), auto, strings, main: Map(음 → 자리), side: Map(음 → [자리 + grey]), lo, hi, kind(음) }
   *  kind: 'in' 박스 안 · 'side' 옆 칸(박스 범위 안) · 'grey' 옆 칸(범위 밖) · null 박스로 칠 수 없음 */
  function boxGeom(box0, key) {
    const FB = TT.fretboard;
    const box = cleanBox(box0);
    const f = box.fret || boxAutoFret(key);
    const strings = BOX_SETS[box.set];
    const main = new Map();
    strings.forEach((s) => { for (let fr = f; fr <= f + 3; fr++) main.set(FB.midiAt(s, fr), { string: s, fret: fr }); });
    const ms = [...main.keys()].sort((a, b) => a - b);
    const lo = ms[0];
    const hi = ms[ms.length - 1];
    const side = new Map();
    strings.forEach((s) => [f + 4, f - 1].forEach((fr) => { // 같은 음이 옆 칸 두 곳이면 새끼 쪽(f+4)을 먼저 (사용자 그림: 4번줄 6프렛 G#은 연한 칸, 3번줄 1프렛 G#은 회색)
      if (fr < 0 || fr > FB.MAX_FRET) return;
      const m = FB.midiAt(s, fr);
      if (main.has(m)) return;
      if (!side.has(m)) side.set(m, []);
      side.get(m).push({ string: s, fret: fr, grey: m < lo || m > hi });
    }));
    const kind = (m) => (main.has(m) ? 'in' : side.has(m) ? (side.get(m)[0].grey ? 'grey' : 'side') : null);
    return { set: box.set, fret: f, auto: !box.fret, strings, main, side, lo, hi, kind };
  }
  // 박스 자리 놓기: 박스 안이면 그 칸, 아니면 옆 칸 (회색은 마지막, 같은 음 두 곳이면 새끼 쪽)
  function placeBox(notes, G) {
    notes.forEach((n) => {
      const c = G.main.get(n.midi) || (G.side.get(n.midi) || []).slice().sort((a, b) => (a.grey - b.grey))[0];
      if (c) { n.place = { string: c.string, fret: c.fret }; if (!G.main.has(n.midi)) n[c.grey ? 'grey' : 'side'] = true; }
    });
    const rest = notes.filter((n) => !n.place);
    if (rest.length) place(rest, null, G.fret); // 박스로 칠 수 없는 음 (없어야 한다): 박스 둘레에
    return notes;
  }

  function buildBox(slots, r, opts) {
    const G = boxGeom(opts.box, opts.key || (slots[0] && slots[0].key));
    const segs = slots.map(prep);
    const total = segs.reduce((a, s) => Math.max(a, s.start + s.len), 0);
    const mains = [...G.main.keys()].sort((a, b) => a - b);
    const sides = [...G.side.keys()].sort((a, b) => a - b);
    /* 음이름(pcs)의 박스 음들: 박스 안 + 박스 범위 안의 옆 칸(줄 사이에 빠진 음: 5·4번줄 사이 D#처럼 4프렛 안에는 없는 음).
     *  옆 칸을 빼면 F7의 E♭ · C 스케일의 F4처럼 줄 사이 음이 빠져서 한 옥타브를 뛰게 된다. 하나도 없으면 회색까지 */
    const inBox = (pcs) => {
      let a = mains.concat(sides.filter((m) => G.kind(m) === 'side')).filter((m) => pcs.includes(mod(m, 12))).sort((x, y) => x - y);
      if (!a.length) a = sides.filter((m) => pcs.includes(mod(m, 12)));
      return a;
    };
    const sparse = r.mat === 'chord' || r.mat === 'tens' || r.mat === 'guide';
    const k = r.sq;
    segs.forEach((s) => {
      s.times = timesOf(s, r);
      s.M = matOf(s, r.mat);
      s.Mp = inBox(s.M);
      if (!s.Mp.length) s.Mp = inBox(s.chordPcs);
      s.MpSet = new Set(s.Mp);
      s.Lq = inBox(landOf(s, r.land, r.mat));
      if (!s.Lq.length) s.Lq = s.Mp;
      s.Sp = inBox(s.scalePcs); // 감싸기의 윗음 (스케일 한 칸 위)
      s.slow = s.times.length <= 2;
    });
    const nextIn = (arr, p, d) => {
      if (d > 0) { for (let i = 0; i < arr.length; i++) if (arr[i] > p) return arr[i]; } else { for (let i = arr.length - 1; i >= 0; i--) if (arr[i] < p) return arr[i]; }
      return null;
    };
    const walkIn = (arr, p, d, n) => { let q = p; for (let i = 0; i < n && q != null; i++) q = nextIn(arr, q, d); return q; };
    // 한 걸음 (s: { q 지금 음, d 방향, head 묶음 머리, j 묶음 안 자리, turn 방금 돌았다 }). 박스 끝에 닿으면 돌아온다
    function walk(s, arr) {
      let nx = nextIn(arr, s.q, s.d);
      if (nx == null) { s.d = -s.d; nx = nextIn(arr, s.q, s.d); }
      if (nx == null) nx = s.q;
      s.q = nx;
      return nx;
    }
    function step(s, arr) {
      if (k === 1) return walk(s, arr);
      s.j += 1;
      if (s.j >= k) { // 새 묶음: 머리가 한 칸 (돌았으면 마지막 음에서 한 칸). 묶음이 박스를 넘으면 돌아서
        s.j = 0;
        let h = nextIn(arr, s.turn ? s.q : s.head, s.d);
        s.turn = false;
        if (h == null || walkIn(arr, h, s.d, k - 1) == null) { s.d = -s.d; h = nextIn(arr, s.q, s.d); }
        if (h == null) h = s.q;
        s.head = h;
        s.q = h;
        return h;
      }
      let nx = nextIn(arr, s.q, s.d);
      if (nx == null) { s.d = -s.d; s.turn = true; nx = nextIn(arr, s.q, s.d); }
      if (nx == null) nx = s.q;
      s.q = nx;
      return nx;
    }
    const FAR = 7; // 가던 쪽 착지 음이 이보다 멀면(8반음 넘게) 반대쪽 가까운 음으로 돈다
    const nearest = (cands, ref) => cands.reduce((b, x) => (b == null || Math.abs(x - ref) < Math.abs(b - ref) ? x : b), null);
    /* 다음 칸 착지: 가던 쪽으로 가장 가까운 착지 음. 가던 쪽 박스 안에 없으면 거기서 돌아 반대쪽 가장 가까운 것.
     *  흐르는 연습은 '패턴이 그대로 가면 칠 음'(P)부터 (같은 음 되풀이는 피한다, 2음 묶음은 도레 · 레미라 괜찮다),
     *  느린 연습(칸에 음 둘 이하)은 지금 음에서. 느린 연습은 코드가 바뀔 때 같은 음(공통음)이 착지 음이면 그대로 */
    function nextLanding(s, c, ns) {
      const q = s.q;
      if (c.slow) {
        if (c.times.length >= 2 && ns.chord.symbol !== c.chord.symbol && ns.Lq.includes(q)) return { L: q, d: s.d };
        let d = s.d;
        let L = nearest(ns.Lq.filter((x) => (x - q) * d > 0), q);
        const back = nearest(ns.Lq.filter((x) => (x - q) * d < 0), q);
        if (L == null || (Math.abs(L - q) > FAR && back != null && Math.abs(back - q) <= FAR)) { if (back != null) { L = back; d = -d; } }
        return { L: L == null ? q : L, d };
      }
      const sim = Object.assign({}, s);
      const P = (ns.slow ? walk : step)(sim, ns.Mp);
      let d = sim.d;
      // 가던 쪽(P부터)에 없으면 돈다: 돌 때는 지금 음도 착지 후보 (그 음에서 돈다. 같은 음 되풀이는 칸 끝 짜기가 반음 · 옆 음으로 고친다)
      const ok = (x) => !(x === q && k !== 2);
      let L = nearest(ns.Lq.filter((x) => (x - P) * d >= 0 && ok(x)), P);
      const L2 = nearest(ns.Lq.filter((x) => (x - P) * d < 0), P);
      if (L2 != null && (L == null || (Math.abs(L - P) > FAR && Math.abs(L2 - P) <= FAR))) { L = L2; d = -d; } // 가던 쪽 착지 음이 너무 멀면(8반음 넘게) 돈다
      if (L == null) { L = nearest(ns.Lq, P); if (L != null && (L - P) * d < 0) d = -d; }
      if (L == null) L = P;
      return { L, d };
    }
    const KIND_COST = { in: 0, side: 0.3, grey: 2.5 };
    /* 칸 끝(착지 앞) 짜기: 착지 x로 계단처럼 들어가게 칸 끝 음 몇 개(≤ 4)를 다시 짠다 (planEnd와 같은 값 매기기, 박스 안 음만).
     *  걷기는 가던 쪽을 지킨다(도는 값을 크게): 방향은 박스 끝에서만 바뀌게. 들어가기 규칙(반음 아래 · 감싸기)은 끝에 붙는 고정 음 */
    function planTail(notes, c, x, d) {
      const n = notes.length;
      const room = n - 1;
      if (room < 1) return;
      const isM = (m) => c.MpSet.has(m);
      const playable = (m) => G.kind(m) != null;
      const between = (p, q) => { let cnt = 0; const dd = Math.sign(q - p); for (let m = p + dd; m !== q; m += dd) if (isM(m)) cnt++; return cnt; };
      const move = (p, q) => {
        if (p === q) return 6; // 같은 음 되풀이는 연습 줄에서 거의 안 쓴다
        const dist = Math.abs(q - p);
        const bw = between(p, q);
        const kc = KIND_COST[G.kind(q)] || 0;
        if (isM(q) && bw === 0) return (isM(p) ? 0 : dist <= 2 ? 0.2 : 1) + kc;
        if (dist === 1) return 1.5 + kc;
        if (isM(q) && bw === 1 && dist <= 5) return 1 + kc;
        return 2 + 0.3 * dist + Math.max(0, dist - 5) * 0.8 + kc; // 큰 뜀은 더 비싸게: 한 번에 뛰기보다 3도로 몇 번 건너뛴다
      };
      const intoX = (p) => {
        if (p === x) return k === 2 ? 0.2 : 6; // 착지 음을 앞 음에서 미리 치지 않게 (박스에 그 음이 하나뿐이면 옆에서 들어가게)
        const dist = Math.abs(x - p);
        const bw = between(p, x);
        if (bw === 0) return dist <= (sparse ? 5 : 4) ? 0 : 0.6;
        if (k > 1 && bw <= k - 2) return 0.2;
        if (bw === 1 && dist <= 5) return 1;
        return 2 + 0.3 * dist + Math.max(0, dist - 5) * 0.8;
      };
      const TURN = k === 1 ? 1.2 : 0.25; // 걷기는 가던 쪽 그대로 (묶음은 머리로 돌아가는 게 패턴이라 싸게)
      const AGAINST = k === 1 ? 0.8 : 0;
      const turn = (a, b) => (a && b && a !== b ? TURN : 0) + (b && b === -d ? AGAINST : 0);
      let suf = [];
      if (r.appr === 'below' && playable(x - 1)) suf = [x - 1];
      else if (r.appr === 'encl') {
        let up = nextIn(c.Sp, x, 1);
        if (up == null || up - x > 2 || !playable(up)) up = playable(x + 1) ? x + 1 : null;
        suf = up != null && playable(x - 1) ? [up, x - 1] : playable(x - 1) ? [x - 1] : [];
      }
      if (suf.length > room) suf = suf.slice(suf.length - room);
      const sN = suf.length;
      const b = sN ? suf[0] : x;
      const fin = sN ? (p, pd) => move(p, b) + turn(pd, Math.sign(b - p)) : (p, pd) => intoX(p) + turn(pd, Math.sign(x - p));
      const early = (m) => (m === x ? 1.2 : 0);
      const tail = (a, aDir, K) => {
        if (K === 0) return { c: fin(a, aDir), path: [] };
        const pool = [];
        for (let m = Math.min(a, b) - 5; m <= Math.max(a, b) + 5; m++) if (playable(m) && (isM(m) || Math.abs(m - b) === 1)) pool.push(m);
        let layer = pool.map((m) => ({ m, dir: Math.sign(m - a), c: move(a, m) + turn(aDir, Math.sign(m - a)) + early(m), back: null }));
        for (let i = 1; i < K; i++) {
          const nx = new Map();
          layer.forEach((s0) => pool.forEach((m) => {
            const dir = Math.sign(m - s0.m);
            const cc = s0.c + move(s0.m, m) + turn(s0.dir, dir) + early(m);
            const key = m * 3 + dir + 1;
            const o = nx.get(key);
            if (!o || cc < o.c) nx.set(key, { m, dir, c: cc, back: s0 });
          }));
          layer = [...nx.values()];
        }
        let best = null;
        layer.forEach((s0) => { const cc = s0.c + fin(s0.m, s0.dir); if (!best || cc < best.c) best = { c: cc, s: s0 }; });
        const path = [];
        for (let s0 = best.s; s0; s0 = s0.back) path.unshift(s0.m);
        return { c: best.c, path };
      };
      let best = null;
      for (let K = 0; K <= Math.min(6, room - sN); K++) {
        const iA = n - sN - K - 1;
        const a = notes[iA].midi;
        const aDir = iA > 0 ? Math.sign(a - notes[iA - 1].midi) : 0;
        const t = tail(a, aDir, K);
        let changed = 0;
        t.path.forEach((m, j) => { if (m !== notes[iA + 1 + j].midi) changed++; });
        const cost = t.c + 0.45 * changed;
        if (!best || cost < best.cost - 1e-9) best = { cost, iA, path: t.path };
      }
      best.path.forEach((m, j) => { const nt = notes[best.iA + 1 + j]; if (nt.midi !== m) { nt.midi = m; nt.ap = true; } });
      suf.forEach((m, j) => { const nt = notes[n - sN + j]; nt.midi = m; nt.ap = true; });
    }
    // 한 바퀴: 첫 칸 착지 L0 · 방향 d0에서. 마지막 칸 끝은 다음 바퀴 첫 착지로 들어간다 → next: 다음 바퀴의 { L, d }
    function runCycle(L0, d0) {
      const s = { q: L0, d: d0, head: L0, j: 0, turn: false };
      if (k > 1 && !segs[0].slow && walkIn(segs[0].Mp, L0, s.d, k - 1) == null) s.d = -s.d; // 첫 묶음도 박스 안에
      const lines = [];
      for (let i = 0; i < segs.length; i++) {
        const c = segs[i];
        const notes = [];
        c.times.forEach((tm, j) => {
          const m = j === 0 ? s.q : c.slow ? walk(s, c.Mp) : step(s, c.Mp);
          notes.push(Object.assign({ t: tm.t, len: tm.len, midi: m, seg: i, land: j === 0 }, tm.tri ? { tri: tm.tri } : {}));
        });
        const ns = segs[(i + 1) % segs.length];
        const nl = nextLanding(s, c, ns);
        if (!c.slow || !(nl.L === s.q && notes.length >= 2 && notes[notes.length - 1].midi === nl.L)) planTail(notes, c, nl.L, nl.d); // 느린 칸의 공통음(그대로 남는 음)은 고치지 않는다
        lines.push(notes);
        Object.assign(s, { q: nl.L, head: nl.L, j: 0, turn: false, d: nl.d });
        if (k > 1 && !ns.slow && walkIn(ns.Mp, nl.L, s.d, k - 1) == null) s.d = -s.d;
      }
      return { lines, next: { L: s.q, d: s.d } };
    }
    /* 바퀴 잇기: 바퀴 처음의 { 착지, 방향 }이 다시 나오면 거기서 한 줄이 끝난다 (그 바퀴 수 = cycles).
     *  첫 칸 착지 음 × 두 방향에서 다 돌려 보고 가장 짧게 도는 줄. 처음은 '처음 방향' 쪽 박스 끝에 가까운 데서 */
    const memo = new Map();
    const run = (st) => { const key = `${st.L}:${st.d}`; if (!memo.has(key)) memo.set(key, runCycle(st.L, st.d)); return memo.get(key); };
    const keyOf = (st) => `${st.L}:${st.d}`;
    const orbits = [];
    const seen = new Set();
    segs[0].Lq.forEach((x) => [r.dir, -r.dir].forEach((d0) => {
      const idx = new Map();
      const seq = [];
      let st = { L: x, d: d0 };
      while (!idx.has(keyOf(st)) && seq.length < 40) { idx.set(keyOf(st), seq.length); seq.push(st); st = run(st).next; }
      if (!idx.has(keyOf(st))) return;
      const orb = seq.slice(idx.get(keyOf(st)));
      const sig = orb.map(keyOf).sort().join(',');
      if (seen.has(sig)) return;
      seen.add(sig);
      orbits.push(orb);
    }));
    const startScore = (st) => (st.d === r.dir ? 0 : 1000) + (r.dir > 0 ? st.L : -st.L);
    const bestStart = (orb) => orb.reduce((b, st, i) => (b < 0 || startScore(st) < startScore(orb[b]) ? i : b), -1);
    orbits.sort((a, b) => a.length - b.length || startScore(a[bestStart(a)]) - startScore(b[bestStart(b)]));
    const barsPer = Math.max(1, Math.round(total / 16));
    let orbit = orbits[0] || null;
    let forced = false;
    if (!orbit || orbit.length * barsPer > 96) { // 한 줄이 너무 길면(96마디 넘게) 한 바퀴로 끊는다: 마지막 칸 끝을 첫 착지로
      const L0 = segs[0].Lq.reduce((b, x) => (b == null || startScore({ L: x, d: r.dir }) < startScore({ L: b, d: r.dir }) ? x : b), null);
      orbit = [{ L: L0, d: r.dir }];
      forced = true;
    } else orbit = orbit.slice(bestStart(orbit)).concat(orbit.slice(0, bestStart(orbit)));
    const notes = [];
    orbit.forEach((st, cy) => {
      let lines = run(st).lines;
      if (forced) {
        lines = lines.map((ns) => ns.map((x) => Object.assign({}, x)));
        const last = lines[lines.length - 1];
        if (!segs[segs.length - 1].slow) planTail(last, segs[segs.length - 1], st.L, Math.sign(st.L - last[last.length - 1].midi) || st.d);
      }
      lines.forEach((ns, si) => ns.forEach((x) => {
        const bar = Math.floor(x.t / 16);
        const o = { bar, at: snap3(x.t - bar * 16), len: x.len, midi: x.midi, seg: si, land: x.land, cyc: cy };
        if (x.tri) o.tri = x.tri;
        if (x.ap) o.ap = true;
        if (!x.land && !segs[si].M.includes(mod(x.midi, 12))) o.x = true;
        o.i = notes.length;
        notes.push(o);
      }));
    });
    placeBox(notes, G);
    return { notes, total, rule: r, cycles: orbit.length, forced, box: { set: G.set, fret: G.fret, auto: G.auto, strings: G.strings, lo: G.lo, hi: G.hi }, win: { lo: G.lo, hi: G.hi } };
  }

  TT.drill = { LO, HI, HOME, AXES, UNIT, DEFAULT, NAMES, AXIS_NAMES, DESC, PARTS, STAGES, stageById, tempoOf, BOX_SET_ORDER, BOX_SETS, BOX_SET_NAMES, boxAutoFret, cleanBox, boxGeom, cleanRule, sameRule, describe, regName, build, place, prep, matOf, landOf, stepBy, snap3, timesOf };
})(typeof window !== 'undefined' ? window : globalThis);
