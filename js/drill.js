/*
 * drill.js — 연습 (2026-12-07 저녁, docs/drills.md): 코드 진행 위의 하농
 *  사용자: "솔로를 제작하려고 하면 음악적이지 않을 수밖에 없으니까 … 연습하는 거나 만들어야 했던 거였어" · "코드진행에 따른 하농제작기"
 *  - 앱은 솔로를 만들지 않는다. 솔로의 양분이 될 연습만: 규칙 하나를 진행 전체에 똑같이 적용한 연습 줄
 *  - 코드가 바뀌는 첫 박엔 착지 음(규칙: 이어서 · 코드톤 · 근음 · 3도 · 5도 · 7도 · 9도 · 3·7도), 그 사이는 패턴(걷기 · N음 묶음)으로 흐른다.
 *    착지 음은 '패턴이 그대로 가면 칠 음'에서 가장 가까운 것 (앱이 마음대로 고르지 않는다). 코드가 바뀌면 묶음은 착지 음에서 새로
 *  - 규칙 { mat 재료, rh 박자, sq 묶음(1 걷기 · 2~4), land 착지, appr 꾸밈(none · above 윗음에서 · below 반음 아래에서 · over 넘었다 돌아오기 · encl 감싸기),
 *          at 꾸밈 자리(land 착지에만 · all 음마다), hold 착지 음 길이(0 박자대로 · 4 4분 · 8 2분), dir 처음 방향 }
 *  - 뼈대는 늘 아르페지오 (12-08 밤, 사용자: 스케일 · 텐션을 걸으면 "모드 스케일 치는 느낌"). 재료는 3도쯤씩 뛰는 것만:
 *    가이드톤 · 코드톤 · 3·5·7·9 (펜타토닉도 12-08 밤에 뺌). 스케일 음 · 반음은 재료가 아니라 꾸밈(다음 음으로 들어가는 음)으로만 쓴다
 *  - 맞춤(12-08 밤, fit): 박자를 앱이 코드마다 맞춘다 — 그 코드 동안 박스 안 재료 음을 한 번쯤 훑는 빠르기 (좁은 박스의 가이드톤은 2분, 넓은 박스는 고른 박자까지).
 *    사용자: "전체를 똑같은 거로 적용하기보다 알맞게 잘 적용하기가 맞는 것 같은데" · 좁은 박스에서 가이드톤 16분은 "개그하자는 거야". 직접(fit 0)이 예전 하농 방식
 *  - 박스(12-08): 4프렛 박스 안에서만. 꼭대기 · 바닥에서만 방향이 바뀐다. 바퀴를 넘어서도 이어 가서 몇 바퀴(cycles)에 한 줄 (buildBox)
 *  - 단계(STAGES): 앱이 미리 골라 둔 규칙. 1단계 '가이드톤 2음'(사용자가 정한 것)부터 한 번에 축 하나씩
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

  // ---------- 축 ----------
  const AXES = Object.freeze({
    mat: ['guide', 'chord', 'up'],
    rh: ['h2', 'q4', 'e8', 't8', 's16'],
    sq: [1, 2, 3, 4],
    land: ['any', 'chord', 'root', '3', '5', '7', '9', 'guide'],
    appr: ['none', 'above', 'below', 'over', 'encl'],
    at: ['land', 'all'],
    hold: [0, 4, 8],
    dir: [1, -1],
    fit: [1, 0],
  });
  const UNIT = { h2: 8, q4: 4, e8: 2, t8: 4 / 3, s16: 1 }; // 음 하나 길이 (16분)
  const DEFAULT = Object.freeze({ mat: 'chord', rh: 'e8', sq: 1, land: 'chord', appr: 'none', at: 'land', hold: 0, dir: 1, fit: 0 }); // fit을 안 적은 예전 연습은 직접(하농). 새 연습은 화면에서 맞춤으로 만든다
  const NAMES = {
    mat: { guide: '가이드톤(3·7도)', chord: '코드톤', up: '3·5·7·9' },
    rh: { h2: '2분', q4: '4분', e8: '8분', t8: '셋잇단', s16: '16분' },
    sq: { 1: '걷기', 2: '2음 묶음', 3: '3음 묶음', 4: '4음 묶음' },
    land: { any: '이어서', chord: '코드톤', root: '근음', 3: '3도', 5: '5도', 7: '7도', 9: '9도', guide: '3·7도' },
    appr: { none: '없음', above: '윗음에서', below: '반음 아래에서', over: '넘었다 돌아오기', encl: '감싸기' },
    at: { land: '착지에만', all: '음마다' },
    hold: { 0: '박자대로', 4: '4분', 8: '2분' },
    dir: { 1: '위로', '-1': '아래로' },
    fit: { 1: '앱이 맞춤', 0: '직접' },
  };
  const AXIS_NAMES = { mat: '재료', rh: '박자', sq: '모양', land: '착지', appr: '꾸밈', at: '꾸밈 자리', hold: '착지 음 길이', dir: '방향', fit: '박자 정하기' };
  const DESC = {
    mat: { guide: '코드마다 3도와 7도만', chord: '코드톤(1·3·5·7)만', up: '3도에서 쌓은 아르페지오: 3·5·7·9도 (Cmaj7이면 미 솔 시 레). 근음 대신 9도가 들어가요' },
    rh: '음 하나 길이',
    sq: '걷기는 한 칸씩. N음 묶음은 1·3·5 · 3·5·7처럼 N음을 묶어 한 칸씩 옮겨요',
    land: { any: '흘러가듯 이어서: 가던 쪽으로 계속 가고, 코드가 바뀌면 가던 쪽의 가장 가까운 재료 음 (방향은 안 골라요)', chord: '코드가 바뀌는 첫 박엔 코드톤', root: '첫 박엔 근음', 3: '첫 박엔 3도 (sus는 4도)', 5: '첫 박엔 5도', 7: '첫 박엔 7도 (6코드는 6도, 3화음은 3도)', 9: '첫 박엔 9도 (그 코드의 스케일에서)', guide: '첫 박엔 3도나 7도 가운데 가까운 쪽' },
    appr: { none: '꾸밈음 없이 재료 음만', above: '스케일 한 칸 위에서 내려 들어가요 (레→도 · 파→미)', below: '반음 아래에서 올라 들어가요 (시→도 · 레#→미)', over: '가던 쪽으로 넘었다가 돌아와요: 올라갈 땐 윗음에서, 내려갈 땐 반음 아래에서', encl: '위아래로 감싸요: 스케일 한 칸 위 → 반음 아래 → 그 음' },
    at: { land: '코드가 바뀌는 첫 박(착지 음) 앞에만 꾸밈음', all: '재료 음마다 앞에 꾸밈음. 재료 음이 박 머리에 오고 꾸밈음이 그 사이를 채워요 (셋잇단은 꾸밈음 둘, 2분은 착지에만)' },
    hold: { 0: '착지 음도 다른 음과 같은 길이', 4: '착지 음을 4분음표로 길게 잡고 나머지를 달려요', 8: '착지 음을 2분음표로 길게 잡고 나머지를 달려요' },
    dir: { 1: '코드마다 착지 음에서 위로. 박스 끝(벽)에 닿을 때만 내려와요', '-1': '코드마다 착지 음에서 아래로. 박스 끝(벽)에 닿을 때만 올라와요' },
    fit: { 1: '코드마다 박스 안 재료 음을 한 번쯤 훑는 박자로 앱이 맞춰요. 좁은 박스에서 두 음을 떨지 않아요 (아래 박자는 가장 빠를 때)', 0: '고른 박자 · 모양 · 착지 음 길이를 진행 전체에 똑같이 (하농처럼)' },
  };
  const okVal = (k, v) => AXES[k].find((x) => String(x) === String(v));
  /* 규칙 고르기. 예전 값(12-08 밤에 뺀 것)은 가까운 새 규칙으로:
   *  코드톤+텐션 → 3·5·7·9 · 펜타토닉 → 코드톤 · 스케일 → 코드톤 + 음마다 윗음 꾸밈(들어가기를 골라 뒀으면 그건 그대로 착지에만) · 5~8음 묶음 → 4음 · 음역(올라갔다 내려오기)은 없어져 박스 안 */
  function cleanRule(x) {
    const src = Object.assign({}, x || {});
    if (src.mat === 'tens') src.mat = 'up';
    if (src.mat === 'pent') src.mat = 'chord';
    if (src.mat === 'scale') {
      src.mat = 'chord';
      if (!src.appr || src.appr === 'none') { src.appr = 'above'; src.at = 'all'; }
    }
    if (Number(src.sq) > 4) src.sq = 4;
    const o = {};
    Object.keys(DEFAULT).forEach((k) => { const v = okVal(k, src[k]); o[k] = v === undefined ? DEFAULT[k] : v; });
    return o;
  }
  const sameRule = (a, b) => Object.keys(DEFAULT).every((k) => String(a[k]) === String(b[k]));
  // 꾸밈을 음마다 붙이는 규칙인지 (2분음표는 붙일 틈이 없어 착지에만)
  const ornAll = (r) => r.appr !== 'none' && r.at === 'all' && r.rh !== 'h2';
  function describe(r) {
    const p = [NAMES.mat[r.mat], r.fit ? '맞춤 박자' : NAMES.rh[r.rh]];
    if (r.sq > 1 && !r.fit) p.push(NAMES.sq[r.sq]);
    p.push(r.land === 'any' ? '이어서' : `${NAMES.land[r.land]} 착지 · ${NAMES.dir[r.dir]}`);
    if (r.hold && !r.fit) p.push(`착지 음 ${NAMES.hold[r.hold]}`);
    if (r.appr !== 'none') p.push(`${NAMES.appr[r.appr]} ${ornAll(r) ? '(음마다)' : '(착지에)'}`);
    return p.join(' · ');
  }

  // ---------- 단계 ----------
  //  한 번에 축 하나씩. bpm: [처음, 목표] (템포 사다리). goal: 할 것, ear: 들을 것
  const PARTS = Object.freeze([
    { n: 1, name: '코드톤 찾기', desc: '느리게, 박스 안에서. 코드마다 어느 음이 코드톤인지 손과 귀에 붙여요.' },
    { n: 2, name: '코드톤 잇기', desc: '8분 · 셋잇단으로 아르페지오를 끊기지 않게 이어요.' },
    { n: 3, name: '3·5·7·9', desc: '3도에서 쌓은 아르페지오. 근음을 빼고 9도를 넣으면 같은 코드가 넓게 들려요.' },
    { n: 4, name: '꾸밈', desc: '코드톤 앞에 스케일 윗음 · 반음 아랫음을 붙여요. 아르페지오 모양은 그대로. 비밥 말투의 바탕이에요.' },
  ]);
  const st = (id, part, name, rule, bpm, goal, ear) => Object.freeze({ id, part, name, rule: Object.freeze(cleanRule(Object.assign({}, DEFAULT, rule, { fit: 0 }))), bpm, goal, ear }); // 단계는 박자까지 정해 둔 규칙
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
      '코드톤을 8분음표로. 4분보다 두 배 넓게 박스를 써요.',
      '아르페지오가 코드마다 끊기지 않고 한 줄로 이어지게.'),
    st('ctg3', 2, '코드톤 3음 묶음 셋잇단 (1·3·5 · 3·5·7)', { mat: 'chord', rh: 't8', sq: 3, land: 'any' }, [50, 100],
      '코드톤을 세 개씩 묶어 옮겨요: 1·3·5 · 3·5·7 · 5·7·1.',
      '3화음이 코드 안에서 줄줄이 쌓이는 소리.'),
    st('ct8-h3', 2, '3도 길게 + 코드톤 8분', { mat: 'chord', rh: 'e8', land: '3', hold: 4 }, [60, 120],
      '코드마다 3도를 4분음표로 길게 잡고, 나머지를 코드톤 8분으로 달려 다음 3도에 내려요.',
      '길게 잡은 3도가 귀에 박혀요. 달리는 음은 다음 3도를 향해 가요.'),
    st('up4', 3, '3·5·7·9 4분', { mat: 'up', rh: 'q4', land: 'any' }, [60, 120],
      '근음을 빼고 3 · 5 · 7 · 9도만 4분음표로. Dm7이면 파 라 도 미, G7이면 시 레 파 라.',
      '근음이 없어도 코드가 들려요. 9도가 얹히면서 소리가 넓어지는 걸 들어요.'),
    st('up8', 3, '3·5·7·9 8분', { mat: 'up', rh: 'e8', land: 'any' }, [60, 110],
      '3·5·7·9를 8분음표로 이어요.',
      '코드마다 다른 4음 코드가 하나씩 얹혀 들려요 (Cmaj7 위의 Em7처럼).'),
    st('up8-9', 3, '3·5·7·9 8분 · 9도 착지', { mat: 'up', rh: 'e8', land: '9' }, [60, 110],
      '코드마다 첫 박은 9도. 나머지는 3·5·7·9로 이어요.',
      '첫 박의 9도는 붕 뜬 소리예요. 3도 착지와 비교해 들어요.'),
    st('ap-b3', 4, '반음 아래에서 3도로', { mat: 'chord', rh: 'e8', land: '3', appr: 'below' }, [60, 120],
      '코드톤 8분으로 가다가, 3도 바로 앞 음은 늘 반음 아래 음이에요.',
      '반음 아래에서 3도로 올라가는 끌림을 들어요.'),
    st('ap-e3', 4, '감싸기로 3도', { mat: 'chord', rh: 'e8', land: '3', appr: 'encl' }, [60, 120],
      '3도 앞 두 음: 스케일 한 칸 위 → 반음 아래 → 3도.',
      '위아래로 감싸고 들어가는 비밥 말투예요.'),
    st('or-a8', 4, '음마다 윗음에서', { mat: 'chord', rh: 'e8', land: 'chord', appr: 'above', at: 'all' }, [60, 110],
      '정박은 코드톤, 엇박은 다음 코드톤의 스케일 윗음: 도 (파)미 (라)솔 (도)시.',
      '엇박의 윗음이 정박의 코드톤으로 내려앉는 걸 들어요. 내려갈 때는 스케일처럼 이어져요.'),
    st('or-b8', 4, '음마다 반음 아래에서', { mat: 'chord', rh: 'e8', land: 'chord', appr: 'below', at: 'all' }, [60, 110],
      '정박은 코드톤, 엇박은 다음 코드톤의 반음 아래: 도 (레#)미 (파#)솔 (라#)시.',
      '반음이 코드톤으로 끌려 올라가요. 스케일 밖 음이 지나가도 코드는 또렷해요.'),
    st('or-o8', 4, '음마다 넘었다 돌아오기', { mat: 'chord', rh: 'e8', land: 'chord', appr: 'over', at: 'all' }, [60, 110],
      '올라갈 땐 윗음에서, 내려갈 땐 반음 아래에서. 늘 다음 코드톤을 넘었다가 돌아와요.',
      '뛰었다가 한 칸 돌아오는 모양이라 스케일처럼 들리지 않아요.'),
    st('or-e3', 4, '음마다 감싸기 셋잇단', { mat: 'chord', rh: 't8', land: 'chord', appr: 'encl', at: 'all' }, [50, 90],
      '셋잇단 한 박마다: 코드톤 → 다음 코드톤의 윗음 → 반음 아래.',
      '박 머리마다 코드톤이 떨어져요. 감싸는 두 음은 한 덩어리로.'),
  ]);
  const stageById = (id) => STAGES.find((s) => s.id === id) || null;
  // 내가 짠 연습(이 곡 연습)의 템포 사다리 처음 [처음, 목표]: 박자로 (빠른 박자일수록 낮게)
  const TEMPO = Object.freeze({ h2: [60, 120], q4: [60, 120], e8: [60, 120], t8: [50, 100], s16: [50, 90] });
  const tempoOf = (r) => (TEMPO[r && r.rh] || TEMPO.e8).slice();

  // ---------- 칸 준비: 재료 음 ----------
  const semisOf = (chord) => chord.tones.map((t) => mod(t.pc - chord.rootPc, 12));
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
    // 5도 · 7도 · 9도: 코드에 있으면 그 음, 없으면 그 코드의 스케일에서 (3화음의 7도, Em7(C키)의 ♭9처럼)
    const rp = s.chord.rootPc;
    const has = semisOf(s.chord);
    const pick = (cands, dflt) => { const x = cands.find((c) => has.includes(c)) ?? cands.find((c) => scalePcs.includes(mod(rp + c, 12))) ?? dflt; return mod(rp + x, 12); };
    const fifth = pick([7, 6, 8], 7);
    const seventh = dg.hasSeventh ? dg.seventh : pick(has.includes(4) ? [11, 10] : [10, 11], 10);
    const ninth = pick([2, 1], 2);
    const upPcs = [...new Set([dg.third, fifth, seventh, ninth])].sort((a, b) => a - b);
    return Object.assign({}, s, { kind, chordPcs, scalePcs, guidePcs, upPcs, third: dg.third, fifth, seventh: dg.seventh, ninth });
  }
  const matOf = (c, mat) => ({ guide: c.guidePcs, chord: c.chordPcs, up: c.upPcs }[mat]);
  const landOf = (c, land, mat) => (land === 'any' ? matOf(c, mat) : land === 'chord' ? c.chordPcs : land === 'root' ? [c.chord.rootPc]
    : land === '3' ? [c.third] : land === '5' ? [c.fifth] : land === '7' ? [c.seventh] : land === '9' ? [c.ninth] : [...new Set([c.third, c.seventh])]);
  // p에서 dir 쪽으로 가장 가까운, pcs에 든 음
  function stepBy(p, dir, pcs) {
    for (let d = 1; d <= 12; d++) { const q = p + dir * d; if (pcs.includes(mod(q, 12))) return q; }
    return null;
  }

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

  /* 음마다 꾸밈: 칸을 덩이로 나눈다 [{ t, len, parts: [재료 음 자리, 꾸밈음 자리 …] }]. 덩이 = 재료 음 하나 + 그 뒤(다음 재료 음 앞)의 꾸밈음.
   *  꾸밈음 하나면 두 음에 한 덩이(8분이면 정박마다 재료 음), 감싸기는 네 음 길이(재료 음을 두 배로 길게 + 꾸밈음 둘),
   *  셋잇단은 한 박에 한 덩이(재료 음 + 꾸밈음 둘). 길게 잡은 착지 음은 혼자 한 덩이 (다음 음은 꾸밈 없이) */
  function groupsOf(seg, r) {
    const ts = timesOf(seg, r);
    const want = r.appr === 'encl' || r.rh === 't8' ? 2 : 1;
    const per = r.rh === 't8' ? 3 : want === 2 ? 4 : 2;
    const out = [];
    let i = 0;
    if (ts.length > 1 && ts[0].len !== UNIT[r.rh]) { out.push({ t: ts[0].t, len: ts[0].len, parts: [ts[0]] }); i = 1; }
    for (; i < ts.length; i += per) {
      const ch = ts.slice(i, i + per);
      const nO = Math.min(want, ch.length - 1);
      const head = ch.slice(0, ch.length - nO);
      const first = head.length === 1 ? head[0] : { t: head[0].t, len: snap3(head.reduce((a, x) => a + x.len, 0)) };
      out.push({ t: first.t, len: snap3(ch.reduce((a, x) => a + x.len, 0)), parts: [first].concat(ch.slice(ch.length - nO)) });
    }
    return out;
  }

  // ---------- 연습 줄 ----------
  /* build(칸 목록, 규칙, { box, key }) → { notes: [{ bar, at, len, midi, i, seg, land, cyc, ap?, orn?, x?, tri?, place }], total, rule, cycles, box, win }
   *  land: 칸 첫 음(착지) · ap: 착지로 들어가려고 고친 음 · orn: 꾸밈음(다음 음으로 들어가는 음) · x: 그 칸 재료 밖 음 */
  function build(slots, rule0, opts = {}) {
    const r = cleanRule(rule0);
    if (!slots || !slots.length) return { notes: [], total: 0, rule: r, win: null, cycles: 1 };
    return buildBox(slots, r, opts);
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
  /* 고정 박스 'fix5' (12-09 회사, 사용자: "처음 박스는 기타 세상은 5개의 프렛밖에 없다로 고정해야겠어. 어차피 12음은 다 들어갈 텐데 거기서부터 해 볼래 …
   *  그냥 4검지 시작, 프렛 제한 무조건 5프렛 내에서로 해야겠다. 4 5 6 7 8프렛 쓰고 1 2 3번줄 외에는 절대 안 쓰는 거야"):
   *  3·2·1번줄 4~8프렛(5프렛), 옆 칸 없음. 키가 바뀌어도 자리는 그대로 (12키를 이 자리에서). 12음이 다 들어오고 D#4만 두 자리(3번줄 8 · 2번줄 4) */
  /* 12음 고정 자리 여섯 (12-09 회사, 사용자: "12음을 2줄에서만 챙긴다면? … 특히 1,2번줄에서 연습하면 옥타브 주법으로 연주할 때 엄청 좋아 … 4줄은 몇 프렛? 4개? 5줄은 3개?
   *  6줄은 모양 조금 이상하게 2프렛 고정(?) … 이건 범위를 제한해서 지판 외우기, 다양성 느껴 보기인 것 같다"): 줄 수마다 12음이 다 들어오는 제일 좁은 자리 (4프렛 근처).
   *  2줄 · 6줄은 엇갈려서 12음이 딱 한 번씩 (칸 12개). rows: 줄 → [첫 프렛, 끝 프렛] */
  const BOX_SET_ORDER = Object.freeze(['fix21', 'fix32', 'fix5', 'fix4', 'fix3', 'fix6', 'all', '654', '543', '432', '321']);
  const BOX_SETS = Object.freeze({ fix21: [2, 1], fix32: [3, 2], fix5: [3, 2, 1], fix4: [4, 3, 2, 1], fix3: [5, 4, 3, 2, 1], fix6: [6, 5, 4, 3, 2, 1], all: [6, 5, 4, 3, 2, 1], 654: [6, 5, 4], 543: [5, 4, 3], 432: [4, 3, 2], 321: [3, 2, 1] });
  const BOX_SET_NAMES = Object.freeze({ fix21: '2줄 (2·1번줄)', fix32: '2줄 (3·2번줄)', fix5: '3·2·1번줄 4~8프렛', fix4: '4줄 4~7프렛', fix3: '5줄 4~6프렛', fix6: '6줄 2프렛씩', all: '6줄 전체', 654: '6·5·4번줄', 543: '5·4·3번줄', 432: '4·3·2번줄', 321: '3·2·1번줄', free: '내 박스' });
  const BOX_FIXED = Object.freeze({ // 자리가 정해진 박스 (옆 칸 없음, 키가 바뀌어도 그 자리)
    fix21: { rows: { 2: [4, 9], 1: [5, 10] } },
    fix32: { rows: { 3: [4, 9], 2: [6, 11] } },
    fix5: { rows: { 3: [4, 8], 2: [4, 8], 1: [4, 8] } },
    fix4: { rows: { 4: [4, 7], 3: [4, 7], 2: [4, 7], 1: [4, 7] } },
    fix3: { rows: { 5: [4, 6], 4: [4, 6], 3: [4, 6], 2: [4, 6], 1: [4, 6] } },
    fix6: { rows: { 6: [4, 5], 5: [5, 6], 4: [4, 5], 3: [5, 6], 2: [5, 6], 1: [6, 7] } },
  });
  const fixedLo = (set) => Math.min(...Object.values(BOX_FIXED[set].rows).map((x) => x[0]));
  /* 내 박스 (12-09 밤, 사용자: "박스는 새로운 박스인데 몇 개의 프렛, 몇 개의 줄, (박스가) 몇 번째 프렛에서 시작, (박스가) 몇 번줄에서 시작 이걸 정해서 …
   *  그 4개 음으로만 부족하게 코드 진행을 연습하는 거야" → "박스 제한하는 기능부터 만들어 줘"): 크기와 자리를 내가 정하는 박스. set 'free' + free { s, n, f, w }
   *  - s: 첫 줄 (굵은 쪽, 1~6) · n: 줄 수 (s번줄부터 가는 쪽으로 n줄: s, s−1, …) · f: 첫 프렛 (0 = 개방현) · w: 프렛 수
   *  - 고정 자리처럼 옆 칸이 없고 키가 바뀌어도 그 자리. 12음이 다 안 들어와도 된다 (부족한 채로 치는 게 연습) */
  const FREE_MAX_W = 8;
  const FREE_DEFAULT = Object.freeze({ s: 3, n: 3, f: 4, w: 5 }); // 처음은 고정 3줄 자리와 같다 (3·2·1번줄 4~8프렛)
  function cleanFree(x) {
    const o = x && typeof x === 'object' ? x : {};
    const MAXF = TT.fretboard.MAX_FRET;
    const int = (v, lo, hi, d) => (Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d);
    const s = int(o.s, 1, 6, FREE_DEFAULT.s);
    const n = int(o.n, 1, s, Math.min(s, FREE_DEFAULT.n));
    const w = int(o.w, 1, FREE_MAX_W, FREE_DEFAULT.w);
    const f = int(o.f, 0, MAXF - w + 1, Math.min(MAXF - w + 1, FREE_DEFAULT.f));
    return { s, n, f, w };
  }
  const freeRows = (fr) => { const rows = {}; for (let k = 0; k < fr.n; k++) rows[fr.s - k] = [fr.f, fr.f + fr.w - 1]; return rows; };
  const freeStrings = (fr) => Array.from({ length: fr.n }, (_, k) => fr.s - k);
  const freeName = (fr) => `${freeStrings(fr).join('·')}번줄 ${fr.w === 1 ? `${fr.f}프렛` : `${fr.f}~${fr.f + fr.w - 1}프렛`}`;
  /* 자동 자리 = '이 키의 자리' (12-08 밤, 사용자: 박스는 코드가 아니라 곡의 키에 붙는다. 3·2·1번줄 검지 5프렛이 "딱 C 키 자리").
   *  줄 묶음마다 C 키의 검지 프렛을 정해 두고 다른 키는 같은 모양을 옮긴다 (마이너 키는 나란한 메이저로).
   *  - 5·4·3번줄 2 (사용자 그림: 시 · 도~도) · 6·5·4번줄 7 (같은 모양을 한 줄 아래에서) · 3·2·1번줄 5 (도~도, 근음이 검지)
   *  - 4·3·2번줄 9 (시~시: 2번줄이 반음 낮게 조율돼 도~도와 7음 전부를 같이 담을 수 없다. 7음이 4프렛 안에 다 들어오는 쪽)
   *  - 6줄 전체 2 (5·4·3번줄 모양이 가운데 오는 자리) */
  const BOX_HOME = Object.freeze({ all: 2, 654: 7, 543: 2, 432: 9, 321: 5 });
  const boxAutoFret = (key, set) => {
    if (BOX_FIXED[set]) return fixedLo(set);
    const pc = key && key.mode === 'minor' ? mod(key.pc + 3, 12) : mod(key ? key.pc : 0, 12);
    return mod((BOX_HOME[set] || BOX_HOME.all) + pc - 1, 12) + 1; // 1~12프렛
  };
  function cleanBox(x) {
    const o = x && typeof x === 'object' ? x : {};
    if (String(o.set) === 'free') return { set: 'free', fret: null, free: cleanFree(o.free) }; // 내 박스
    const out = { set: BOX_SET_ORDER.includes(String(o.set)) ? String(o.set) : 'all', fret: Number.isInteger(o.fret) && o.fret >= 1 && o.fret <= 12 ? o.fret : null };
    if (BOX_FIXED[out.set] && Number.isInteger(o.shift) && o.shift && boxSlideFits(out.set, o.shift)) out.shift = o.shift; // 박스 밀기: 고정 자리를 통째로 옮긴 프렛 수 (0이면 적지 않는다)
    return out;
  }
  /* 박스 밀기 (12-09 밤, 사용자: "반복할 때마다 키가 바뀌는 게 아니라 박스가 밀려나는 거야 … 박스가 한 프렛씩 이동 …
   *  3개 프렛의 음은 동일하니까 익숙한 건 익숙하고, 버려진 프렛과 새로운 프렛에 적응하면서 한 칸씩 올라가면 12키 훈련과 비슷한 느낌").
   *  고정 자리를 통째로 shift프렛 옮긴다. 박스를 한 프렛 올리는 것은 박스를 두고 키를 반음 내리는 것과 손 모양이 같아서, 12번 밀면 12키의 모양을 다 지난다.
   *  걸음 o(0~11: 처음 자리에서 몇 프렛 위인가)마다 지판(0~MAX_FRET) 안에 들어오는 쪽(o 또는 한 옥타브 아래 o−12)을 쓴다. 어느 쪽도 안 들어오면 그 걸음은 건너뛴다 */
  function boxSlideFits(set, shift) {
    const rows = Object.values(BOX_FIXED[set].rows);
    return rows.every((x) => x[0] + shift >= 0 && x[1] + shift <= TT.fretboard.MAX_FRET);
  }
  const boxSlideShift = (set, o) => (!BOX_FIXED[set] ? null : boxSlideFits(set, mod(o, 12)) ? mod(o, 12) : boxSlideFits(set, mod(o, 12) - 12) ? mod(o, 12) - 12 : null);
  // 다음 걸음 (한 프렛 위. 지판을 넘으면 한 옥타브 아래로 내려와 이어 간다)
  function boxSlideNext(set, o) {
    for (let k = 1; k <= 12; k++) if (boxSlideShift(set, o + k) != null) return mod(o + k, 12);
    return mod(o, 12);
  }
  /* 박스 모양: { set, fret(검지), auto, strings, main: Map(음 → 자리), side: Map(음 → [자리 + grey]), lo, hi, kind(음) }
   *  kind: 'in' 박스 안 · 'side' 옆 칸(박스 범위 안) · 'grey' 옆 칸(범위 밖) · null 박스로 칠 수 없음 */
  function boxGeom(box0, key) {
    const FB = TT.fretboard;
    const box = cleanBox(box0);
    const fixed = box.set === 'free' ? { rows: freeRows(box.free) } : BOX_FIXED[box.set] || null; // 내 박스도 고정 자리처럼 (옆 칸 없음)
    const sh = fixed ? box.shift || 0 : 0; // 박스 밀기
    const f = box.set === 'free' ? box.free.f : fixed ? fixedLo(box.set) + sh : box.fret || boxAutoFret(key, box.set);
    const strings = box.set === 'free' ? freeStrings(box.free) : BOX_SETS[box.set];
    const rows = strings.map((s) => (fixed ? { string: s, lo: fixed.rows[s][0] + sh, hi: fixed.rows[s][1] + sh } : { string: s, lo: f, hi: f + 3 })); // 줄마다 프렛 띠
    const width = Math.max(...rows.map((x) => x.hi)) - f + 1;
    const main = new Map(); // 음 → 자리 (같은 음이 두 자리면 낮은 프렛 쪽)
    const mainAll = new Map(); // 음 → 자리들
    rows.forEach(({ string: s, lo: r0, hi: r1 }) => { for (let fr = r0; fr <= r1; fr++) {
      const m = FB.midiAt(s, fr);
      const c = { string: s, fret: fr };
      if (!main.has(m) || fr < main.get(m).fret) main.set(m, c);
      if (!mainAll.has(m)) mainAll.set(m, []);
      mainAll.get(m).push(c);
    } });
    const ms = [...main.keys()].sort((a, b) => a - b);
    const lo = ms[0];
    const hi = ms[ms.length - 1];
    const side = new Map();
    if (!fixed) strings.forEach((s) => [f + 4, f - 1].forEach((fr) => { // 같은 음이 옆 칸 두 곳이면 새끼 쪽(f+4)을 먼저 (사용자 그림: 4번줄 6프렛 G#은 연한 칸, 3번줄 1프렛 G#은 회색)
      if (fr < 0 || fr > FB.MAX_FRET) return;
      const m = FB.midiAt(s, fr);
      if (main.has(m)) return;
      if (!side.has(m)) side.set(m, []);
      side.get(m).push({ string: s, fret: fr, grey: m < lo || m > hi });
    }));
    const kind = (m) => (main.has(m) ? 'in' : side.has(m) ? (side.get(m)[0].grey ? 'grey' : 'side') : null);
    return { set: box.set, fret: f, width, rows, fixed: !!fixed, shift: sh, auto: !fixed && !box.fret, strings, main, mainAll, side, lo, hi, kind };
  }
  // 박스 자리 놓기: 박스 안이면 그 칸, 아니면 옆 칸 (회색은 마지막, 같은 음 두 곳이면 새끼 쪽)
  function placeBox(notes, G) {
    let prev = null;
    notes.forEach((n) => {
      const two = G.mainAll && G.mainAll.get(n.midi);
      const c = (two && two.length > 1 && prev && two.find((x) => x.string === prev.string)) // 같은 음이 박스에 두 자리면 앞 음의 줄에서
        || G.main.get(n.midi) || (G.side.get(n.midi) || []).slice().sort((a, b) => (a.grey - b.grey))[0];
      if (c) prev = c;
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
    const k = r.fit ? 1 : r.sq; // 맞춤은 걷기만 (묶음은 하농 모양)
    const all = ornAll(r); // 꾸밈을 음마다: 뼈대(재료 음)를 덩이마다 하나씩 짠 뒤 꾸밈음을 끼운다
    const playable = (m) => G.kind(m) != null;
    /* 줄 사이가 빈 고정 자리 (4줄 · 5줄 · 6줄, 12-09 회사): 박스의 음이 반음씩 이어지지 않아 재료 음끼리 멀다. 그 뜀이 이 자리의 성격이라
     *  칸 끝을 다듬을 때 뜀을 '박스 칸 수'로 세고(반음 수가 아니라), 뜀을 피하려고 재료 밖 음(착지 옆 반음)을 끼우거나 같은 음을 되풀이하지 않는다.
     *  고치기 전에는 12키 × 이어서 줄 넷에 하나꼴로 코드톤이 아닌 음이 끼었고, 6줄 자리는 가이드톤 둘 가운데 하나만 두 번 치기도 했다.
     *  음이 반음씩 다 이어지는 박스(예전 박스 · 2줄 · 3줄 고정 자리)는 칸 수 = 반음 수라 그대로다 */
    const sparse = !!G.fixed && mains.some((m, i) => i > 0 && m - mains[i - 1] > 1);
    const rankOf = new Map(mains.map((m, i) => [m, i]));
    const gap = (p, q) => (sparse && rankOf.has(p) && rankOf.has(q) ? Math.abs(rankOf.get(p) - rankOf.get(q)) : Math.abs(p - q));
    const sufN = all || r.appr === 'none' ? 0 : r.appr === 'encl' ? 2 : 1; // 착지 앞에 붙는 꾸밈음 수
    /* 방향 (12-08 밤, 사용자: "상행, 하행 정해서 벽에 부딪히기 전까진 상행 하행 안 바꾸기 … 박스로 가둔 게 그 벽에 부딪히면 어떻게 빠져나오지? 하는 개념이었어").
     *  착지를 정했으면(이어서가 아니면) 코드마다 착지 음에서 고른 방향으로 다시 시작하고, 박스 끝(벽)에 닿을 때만 돈다. 칸 끝을 다음 착지에 맞춰 고치지 않는다 (모양 그대로).
     *  이어서는 흘러가듯: 가던 쪽으로 이어 가고 칸 끝을 다음 음에 맞춰 다듬는다 (방향은 맨 처음만) */
    const restart = r.land !== 'any';
    /* 맞춤: 이 칸의 박자 { rh, hold }. 고른 박자(가장 빠를 때)부터 느린 쪽으로 보면서, 칸에 들어가는 재료 음 수가 박스 안 재료 음 수(n)를 넘지 않는 가장 빠른 것.
     *  하나 남으면(n + 1) 착지 음을 두 배로 길게: 3음이면 2분 · 4분 · 4분. 착지 앞 꾸밈음(sufN)은 재료 음 자리를 따로 차지한다.
     *  셋잇단은 직접 골랐을 때만. 맞는 게 없으면(재료 음이 하나) 가장 느린 박자 */
    const fitOf = (s) => {
      const cap = UNIT[r.rh];
      const cands = AXES.rh.filter((x) => UNIT[x] >= cap && (x !== 't8' || r.rh === 't8')).sort((a, b) => UNIT[a] - UNIT[b]);
      // 가이드톤은 음 이름으로 센다 (12-08 밤): 옥타브만 다른 같은 음은 하나. 어느 박스에서든 한 코드에 3도 · 7도 한 번씩 (넓은 박스에서 옥타브를 뛰어다니지 않게)
      const n = (r.mat === 'guide' ? new Set(s.Mp.map((m) => mod(m, 12))).size : s.Mp.length) + sufN;
      for (const rh of cands) {
        const rr = Object.assign({}, r, { rh, hold: 0 });
        const c = (all ? groupsOf(s, rr) : timesOf(s, rr)).length;
        if (c <= n) return { rh, hold: 0 };
        if (!all && rh !== 't8' && c === n + 1 && c >= 3) return { rh, hold: UNIT[rh] * 2 };
      }
      return { rh: cands[cands.length - 1], hold: 0 };
    };
    segs.forEach((s) => {
      s.M = matOf(s, r.mat);
      s.Mp = inBox(s.M);
      if (!s.Mp.length) s.Mp = inBox(s.chordPcs);
      if (!s.Mp.length) s.Mp = mains.slice(); // 내 박스가 작아서 이 코드의 음이 하나도 없다: 박스에 있는 음으로 친다 (사용자: "부족하게 코드 진행을 연습")
      s.MpSet = new Set(s.Mp);
      s.fit = r.fit ? fitOf(s) : null;
      const rs = s.fit ? Object.assign({}, r, s.fit) : r;
      s.groups = all ? groupsOf(s, rs) : null;
      s.times = all ? s.groups.map((g) => ({ t: g.t, len: g.len })) : timesOf(s, rs);
      s.Lq = inBox(landOf(s, r.land, r.mat));
      if (!s.Lq.length) s.Lq = s.Mp;
      s.Sp = inBox(s.scalePcs); // 감싸기의 윗음 (스케일 한 칸 위)
      s.slow = s.times.length - sufN <= 2; // 느린 칸: 재료 음이 둘 이하 (착지 앞 꾸밈음은 빼고 센다)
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
      if (restart) { // 착지를 정했다: 지금 음에서 가장 가까운 착지 음으로 (같은 거리면 가는 쪽), 거기서 다시 고른 방향으로
        const L = ns.Lq.reduce((b, x) => (b == null || Math.abs(x - q) < Math.abs(b - q) || (Math.abs(x - q) === Math.abs(b - q) && (x - q) * r.dir > 0) ? x : b), null);
        return { L: L == null ? q : L, d: r.dir };
      }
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
    // 스케일 한 칸 위 (박스에 없거나 온음보다 멀면 반음 위)
    const upOf = (c, y) => { const u = nextIn(c.Sp, y, 1); return u != null && u - y <= 2 && playable(u) ? u : playable(y + 1) ? y + 1 : playable(y + 2) ? y + 2 : null; }; // 줄 사이가 빈 고정 자리(4줄 · 5줄)에서는 반음 위가 없을 수 있다: 온음 위
    /* 꾸밈음 n개: cur(지금 재료 음) 다음, y(다음 재료 음) 앞. 규칙대로 못 놓으면(박스 밖) 다음 후보로.
     *  하나: 윗음에서 [위] · 반음 아래에서 [아래] · 감싸기가 한 자리뿐이면 [아래]
     *  둘:   감싸기 [위, 아래] · 윗음에서 [두 칸 위, 위] · 반음 아래에서 [온음 아래, 반음 아래] (셋잇단) */
    function ornsFor(c, cur, y, n) {
      if (n <= 0) return [];
      const sc = (m) => { const u = m == null ? null : nextIn(c.Sp, m, 1); return u != null && u - m <= 2 ? u : null; }; // 윗음은 박스 안 스케일 음만 (박스 꼭대기에서는 아래에서 들어간다)
      const up = sc(y);
      const up2 = sc(up);
      const dn = playable(y - 1) ? y - 1 : null;
      const dn2 = dn != null && playable(y - 2) ? y - 2 : null;
      const how = r.appr === 'over' ? (y < cur ? 'below' : 'above') : r.appr;
      const A = n === 1 ? [up] : [up2, up];
      const B = n === 1 ? [dn] : [dn2, dn];
      const E = n === 1 ? [dn] : [up, dn];
      const hi1 = playable(y + 1) ? y + 1 : null; // 반음 위 (박스 꼭대기에서는 회색 칸): 다른 길이 다 같은 음 되풀이일 때만
      const C = n === 1 ? [hi1] : [hi1, dn];
      const order = (how === 'encl' ? [E, B, A] : how === 'below' ? [B, E, A] : [A, E, B]).concat([C]);
      let best = null;
      order.forEach((seq, i) => {
        if (seq.some((m) => m == null)) return;
        const cost = i + (seq[0] === cur ? 2.5 : 0); // 같은 음 되풀이는 피한다
        if (!best || cost < best.cost) best = { cost, seq };
      });
      if (best) return best.seq.slice(-n);
      const near = [y + 1, y - 1, y + 2, y - 2].find(playable);
      return Array.from({ length: n }, () => (near == null ? cur : near));
    }
    // 뼈대(덩이마다 재료 음 하나) → 재료 음 + 꾸밈음. next: 이 칸 다음의 착지 음
    function expand(sk, c, next) {
      const out = [];
      sk.forEach((x, j) => {
        const g = c.groups[j];
        const y = j + 1 < sk.length ? sk[j + 1].midi : next;
        const os = ornsFor(c, x.midi, y, g.parts.length - 1);
        g.parts.forEach((pt, q) => {
          const o = { t: pt.t, len: pt.len, midi: q === 0 ? x.midi : os[q - 1], seg: x.seg, land: q === 0 && x.land };
          if (pt.tri) o.tri = pt.tri;
          if (q > 0) { o.ap = true; o.orn = true; } else if (x.ap) o.ap = true;
          out.push(o);
        });
      });
      return out;
    }
    const KIND_COST = { in: 0, side: 0.3, grey: 2.5 };
    /* 칸 끝(착지 앞) 짜기: 착지 x로 계단처럼 들어가게 칸 끝 음 몇 개(≤ 4)를 다시 짠다 (planEnd와 같은 값 매기기, 박스 안 음만).
     *  걷기는 가던 쪽을 지킨다(도는 값을 크게): 방향은 박스 끝에서만 바뀌게. 들어가기 규칙(반음 아래 · 감싸기)은 끝에 붙는 고정 음 */
    function planTail(notes, c, x, d) {
      const n = notes.length;
      const room = n - 1;
      if (room < 1) return;
      const isM = (m) => c.MpSet.has(m);
      const between = (p, q) => { let cnt = 0; const dd = Math.sign(q - p); for (let m = p + dd; m !== q; m += dd) if (isM(m)) cnt++; return cnt; };
      const move = (p, q) => {
        if (p === q) return sparse ? 40 : 6; // 같은 음 되풀이는 연습 줄에서 거의 안 쓴다 (줄 사이가 빈 자리에서는 뜀을 피하는 길로도 안 쓴다)
        const dist = gap(p, q);
        const bw = between(p, q);
        const kc = KIND_COST[G.kind(q)] || 0;
        if (isM(q) && bw === 0) return (isM(p) ? 0 : dist <= 2 ? 0.2 : 1) + kc;
        if (dist === 1) return 1.5 + kc;
        if (isM(q) && bw === 1 && dist <= 5) return 1 + kc;
        return 2 + 0.3 * dist + Math.max(0, dist - 5) * 0.8 + kc; // 큰 뜀은 더 비싸게: 한 번에 뛰기보다 3도로 몇 번 건너뛴다
      };
      const intoX = (p) => {
        if (p === x) return k === 2 ? 0.2 : 6; // 착지 음을 앞 음에서 미리 치지 않게 (박스에 그 음이 하나뿐이면 옆에서 들어가게)
        const dist = gap(x, p);
        const bw = between(p, x);
        if (bw === 0) return dist <= 5 ? 0 : 0.6;
        if (k > 1 && bw <= k - 2) return 0.2;
        if (bw === 1 && dist <= 5) return 1;
        return 2 + 0.3 * dist + Math.max(0, dist - 5) * 0.8;
      };
      const TURN = k === 1 ? 1.2 : 0.25; // 걷기는 가던 쪽 그대로 (묶음은 머리로 돌아가는 게 패턴이라 싸게)
      const AGAINST = k === 1 ? 0.8 : 0;
      const turn = (a, b) => (a && b && a !== b ? TURN : 0) + (b && b === -d ? AGAINST : 0);
      let suf = [];
      if (!all && r.appr !== 'none') { // 착지에만 꾸밈: 칸 끝에 붙는 고정 음 (음마다 꾸밈은 뼈대를 짠 뒤에 끼운다)
        const up = upOf(c, x);
        const dn = playable(x - 1) ? x - 1 : null;
        const from = notes[n - 1].midi;
        const how = r.appr === 'over' ? ((from === x ? d : Math.sign(x - from)) > 0 ? 'above' : 'below') : r.appr;
        if (how === 'encl') suf = up != null && dn != null ? [up, dn] : dn != null ? [dn] : [];
        else if (how === 'below') suf = dn != null ? [dn] : [];
        else suf = up != null ? [up] : [];
        // 착지 음 바로 뒤가 꾸밈음인데(칸에 음이 두셋뿐) 그 음이 착지 음과 같으면 되풀이가 된다: 반대쪽에서 들어간다
        if (suf.length > room) suf = suf.slice(suf.length - room);
        if (suf.length && suf.length === room && suf[0] === notes[0].midi) {
          const dn2 = dn != null && playable(x - 2) ? x - 2 : null;
          const alt = suf.length === 2 ? (dn2 != null ? [dn2, dn] : null) : suf[0] === dn ? (up != null ? [up] : null) : dn != null ? [dn] : null;
          if (alt && alt[0] !== notes[0].midi) suf = alt;
        }
      }
      const sN = suf.length;
      const b = sN ? suf[0] : x;
      const fin = sN ? (p, pd) => move(p, b) + turn(pd, Math.sign(b - p)) : (p, pd) => intoX(p) + turn(pd, Math.sign(x - p));
      const early = (m) => (m === x ? 1.2 : 0);
      const tail = (a, aDir, K) => {
        if (K === 0) return { c: fin(a, aDir), path: [] };
        const pool = [];
        if (sparse) c.Mp.forEach((m) => pool.push(m)); // 줄 사이가 빈 자리: 박스 안 재료 음 전부 (재료 밖 음은 안 끼운다)
        else for (let m = Math.min(a, b) - 5; m <= Math.max(a, b) + 5; m++) if (playable(m) && (isM(m) || Math.abs(m - b) === 1)) pool.push(m);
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
      for (let K = 0; K <= ((c.slow && sN) || restart ? 0 : Math.min(6, room - sN)); K++) { // 느린 칸은 꾸밈음만 붙이고 재료 음은 안 고친다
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
      const nexts = [];
      for (let i = 0; i < segs.length; i++) {
        const c = segs[i];
        const notes = [];
        // 착지에 꾸밈(칸 끝 한두 음이 꾸밈음으로 바뀐다): 다음 착지는 꾸밈음 앞 음에서 이어 간 자리로 (끝까지 간 자리에서 고르면 꾸밈음 앞에서 크게 뛴다)
        const cutAt = Math.max(0, c.times.length - 1 - sufN);
        let from = null;
        c.times.forEach((tm, j) => {
          const m = j === 0 ? s.q : c.slow ? walk(s, c.Mp) : step(s, c.Mp);
          notes.push(Object.assign({ t: tm.t, len: tm.len, midi: m, seg: i, land: j === 0 }, tm.tri ? { tri: tm.tri } : {}));
          if (j === cutAt && sufN) from = Object.assign({}, s);
        });
        const ns = segs[(i + 1) % segs.length];
        const nl = nextLanding(from || s, c, ns);
        if (restart ? sufN : (sufN || !c.slow || !(nl.L === s.q && notes.length >= 2 && notes[notes.length - 1].midi === nl.L))) planTail(notes, c, nl.L, nl.d); // 느린 칸의 공통음(그대로 남는 음)은 고치지 않는다
        lines.push(notes);
        nexts.push(nl.L);
        Object.assign(s, { q: nl.L, head: nl.L, j: 0, turn: false, d: nl.d });
        if (k > 1 && !ns.slow && walkIn(ns.Mp, nl.L, s.d, k - 1) == null) s.d = -s.d;
      }
      return { lines, nexts, next: { L: s.q, d: s.d } };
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
      const res = run(st);
      let lines = res.lines;
      const nexts = res.nexts.slice();
      if (forced) {
        nexts[nexts.length - 1] = st.L;
        lines = lines.map((ns) => ns.map((x) => Object.assign({}, x)));
        const last = lines[lines.length - 1];
        if (!segs[segs.length - 1].slow && !restart) planTail(last, segs[segs.length - 1], st.L, Math.sign(st.L - last[last.length - 1].midi) || st.d);
      }
      lines.forEach((sk, si) => (all ? expand(sk, segs[si], nexts[si]) : sk).forEach((x) => {
        const bar = Math.floor(x.t / 16);
        const o = { bar, at: snap3(x.t - bar * 16), len: x.len, midi: x.midi, seg: si, land: x.land, cyc: cy };
        if (x.tri) o.tri = x.tri;
        if (x.ap) o.ap = true;
        if (x.orn) o.orn = true;
        if (!x.land && !segs[si].M.includes(mod(x.midi, 12))) o.x = true;
        o.i = notes.length;
        notes.push(o);
      }));
    });
    placeBox(notes, G);
    return { notes, total, rule: r, cycles: orbit.length, forced, fit: r.fit ? segs.map((x) => x.fit) : null, box: { set: G.set, fret: G.fret, width: G.width, fixed: G.fixed, auto: G.auto, strings: G.strings, lo: G.lo, hi: G.hi }, win: { lo: G.lo, hi: G.hi } };
  }

  TT.drill = { LO, HI, AXES, UNIT, DEFAULT, NAMES, AXIS_NAMES, DESC, PARTS, STAGES, stageById, tempoOf, BOX_SET_ORDER, BOX_SETS, BOX_SET_NAMES, BOX_FIXED, boxAutoFret, FREE_DEFAULT, FREE_MAX_W, cleanFree, freeName, boxSlideShift, boxSlideNext, cleanBox, boxGeom, cleanRule, sameRule, describe, ornAll, build, place, prep, matOf, landOf, stepBy, snap3, timesOf, groupsOf };
})(typeof window !== 'undefined' ? window : globalThis);
