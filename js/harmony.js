/*
 * harmony.js — 코드 점수: 목표음을 먼저 찍고 코드를 고를 때, 후보마다 '이 자리에서 얼마나 흔한 선택인가'
 *  - 어휘(단계 0~3): I·IV·V / 키 안 4화음 / 세컨더리 도미넌트 + 그 앞의 키 밖 ii / 트라이톤 대리
 *  - 자리의 세기: 곡 첫 마디부터 4마디 프레이즈. 첫 마디 3 · 셋째 마디 2 · 둘째·넷째 마디 1 · 마디 중간 0
 *  - 점수 = 기본점 + 흐름(앞 코드 → 이 코드) + 자리 + 목표음 역할 + 진행 전체(반복·프레이즈 흐름). 뒤 코드를 알면(기존 칸) 뒤 칸 점수와 평균
 *    키 안 코드끼리의 흐름은 DIA 표, 세컨더리·대리·키 밖 ii는 규칙(해결·이어지는 도미넌트·ii–V·풀리지 않음)
 *  - 세트: 음 여러 개를 한 마디씩 붙일 때 그 음들을 차례로 담는 코드 줄을 점수순으로 (progressions)
 *  - 진짜 확률이 아니다. 재즈 기능화성의 경향에 매긴 처음 값이고, 들어 보며 W·DIA를 고친다
 *    (고칠 때 지킬 것: docs/harmony-score.md 11, tests/core.test.js '코드 점수'·'코드 점수 다듬기'.
 *     연두만 따라가도 C G C G처럼 맴돌지 않는지는 11의 15)
 *  - 화면 없음, 난수 없음. 화면은 점수를 숫자로 보이지 않고 칩 색 3단계로 (연두 흔함 · 무색 · 보라 희귀)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const LN = () => TT.lines;
  const FB = () => TT.fretboard;
  const mod = (n, m) => ((n % m) + m) % m;

  // ---------- 가중치 (처음 값. 들어 보고 고친다) ----------
  const W = {
    base: { skeleton: 70, diatonic: 62, secondary: 50, rel2: 46, subV: 40, other: 40 },
    // 키 안 코드의 기본점은 도수마다 (곡에 나오는 정도). 메이저 I·ii·iii·IV·V·vi·viiø, 마이너 i·iiø·♭III·iv·V·♭VI·♭VII
    //  (2026-12-01) I·IV·V만 8점 높으면 연두만 따라갈 때 I·IV·V를 맴돌았다: ii·vi는 IV·V와 거의 같게, iii은 조금, viiø는 더 낮게
    degBase: { major: [72, 68, 62, 70, 70, 68, 56], minor: [72, 64, 66, 70, 70, 68, 66] },
    // 흐름: 앞 코드 → 이 코드 (위에서부터 처음 맞는 것 하나). 키 안 코드끼리는 아래 DIA 표
    resolve: 25, chain: 20, twoFive: 20, unresolved: -25,
    fifthDown: 6, thirdDown: 4, common: 2, commonMax: 6,
    // 자리 (I은 프레이즈 첫 마디 +12, 셋째 마디 +4: 셋째 마디가 높으면 I–x–I–x를 맴돈다)
    domWeak: 10, domStrong: -10, secAtPhraseStart: -10, tonicStrong: 4, tonicStrongest: 8, iiStrong: 8, iiWeak: -8, halfCadence: 6,
    // 목표음의 역할
    guide: 6, rootFifth: 2, tension: -2, alteredDom: -2, alteredOther: -6, chordToneStrong: 3,
    // 진행 전체: 같은 두 코드 왕복(A–B–A–B), 최근 네 칸에 자주 나온 코드(두 번째부터 한 번마다), 프레이즈에 아직 서브도미넌트가 없을 때 둘째·셋째 마디의 ii·IV,
    //  앞 프레이즈를 처음부터 똑같이 되풀이 (둘째 칸부터), 이 프레이즈에 이미 나온 코드 (바로 앞 칸과 같은 코드를 이어 가는 건 빼고)
    pingPong: -12, returnBack: -4, recentRepeat: -6, phraseS: 6, phraseCopy: -8, phraseUsed: -2,
  };
  /* 키 안 코드끼리의 흐름 (2026-12-01): DIA[mode][앞 도수][이 도수] = [값, 이유 종류]. 같은 도수는 null(같은 코드를 이어 감)
   *  메이저 I ii iii IV V vi viiø, 마이너 i iiø ♭III iv V ♭VI ♭VII. 0이면 흐름 점수 없음
   *  예전에는 기능(T·S·D) 묶음으로만 봐서 iii → vi(5도 아래)가 iii → V보다 낮고, ii → I이 변격 마침으로 읽혔다
   *  재즈·팝에서 흔한 움직임: V → I, ii → V, IV → V, 5도 아래(iii → vi, vi → ii), vi → IV, I → vi·IV, 거짓마침 V → vi, 변격 IV → I,
   *  마이너의 ♭VI → V · ♭VII → i · iv → ♭VII. V → IV·ii(역행)는 재즈 문법으로 감점 */
  const DIA = {
    major: [
      /* I    */ [null, [8, 'ts'], [4, 'drift'], [8, 'ts'], [6, 'ts'], [8, 'drift'], [0]],
      /* ii   */ [[0], null, [2, 'stepUp'], [2, 'move'], [20, 'twoFive'], [0], [0]],
      /* iii  */ [[0], [2, 'stepDown'], null, [6, 'ts'], [0], [10, 'fifth'], [0]],
      /* IV   */ [[7, 'plagal'], [6, 'subExt'], [2, 'stepDown'], null, [12, 'sd'], [2, 'move'], [2, 'fifth']],
      /* V    */ [[25, 'resolve'], [-12, 'retro'], [0], [-12, 'retro'], null, [10, 'deceptive'], [0]],
      /* vi   */ [[4, 'drift'], [10, 'fifth'], [4, 'move'], [10, 'ts'], [6, 'ts'], null, [0]],
      /* viiø */ [[10, 'lead'], [0], [8, 'fifth'], [0], [0], [0], null],
    ],
    minor: [
      /* i    */ [null, [6, 'ts'], [6, 'drift'], [8, 'ts'], [6, 'ts'], [8, 'ts'], [6, 'ts']],
      /* iiø  */ [[0], null, [0], [2, 'move'], [20, 'twoFive'], [0], [0]],
      /* ♭III */ [[4, 'drift'], [4, 'stepDown'], null, [6, 'ts'], [0], [10, 'fifth'], [6, 'move']],
      /* iv   */ [[7, 'plagal'], [6, 'subExt'], [0], null, [12, 'sd'], [2, 'move'], [10, 'fifth']],
      /* V    */ [[25, 'resolve'], [-12, 'retro'], [0], [-12, 'retro'], null, [10, 'deceptive'], [0]],
      /* ♭VI  */ [[4, 'move'], [10, 'fifth'], [6, 'move'], [6, 'subExt'], [10, 'sd'], null, [8, 'stepUp']],
      /* ♭VII */ [[8, 'aeolian'], [0], [10, 'fifth'], [2, 'move'], [0], [6, 'stepDown'], null],
    ],
  };
  const TIER = { common: 80, rare: 55 }; // 점수 80 이상 흔함(연두), 55 아래 희귀(보라), 그 사이 보통(무색)
  const LEVELS = Object.freeze([
    { id: 0, name: 'I·IV·V', hint: '뼈대만 (I·IV·V)' },
    { id: 1, name: '키 안', hint: '키 안의 4화음 7개' },
    { id: 2, name: '세컨더리', hint: '+ 세컨더리 도미넌트와 그 앞의 키 밖 ii' },
    { id: 3, name: '대리', hint: '+ 트라이톤 대리' },
  ]);
  const DOM_Q = new Set(['7', '7b5', '7#5', '7alt', '7sus4']);
  // 코드 종류의 갈래: M 메이저류 · D 도미넌트류 · m 마이너류 · h 반감 · o 디미니시 7
  const FAMILY = {
    // sus4 3화음은 같은 근음 코드로 풀리는 걸림음이라 메이저류(Csus4 → C는 같은 코드를 이어 감). 같은 근음에 메이저 코드가 없으면 아래 classify가 도미넌트로 읽는다(Gsus4 = V)
    maj7: 'M', maj: 'M', '6': 'M', 'maj7#5': 'M', aug: 'M', sus2: 'M', sus4: 'M',
    '7': 'D', '7b5': 'D', '7#5': 'D', '7alt': 'D', '7sus4': 'D',
    m7: 'm', m: 'm', m6: 'm', mMaj7: 'm',
    m7b5: 'h', dim: 'h', dim7: 'o', // 디미니시 7은 경과 코드라 어휘(m7♭5)로 읽지 않는다
  };
  // ii로 볼 수 있는 코드: m7·m7♭5와 같은 자리의 3화음(Dm, B°)도 (3화음도 같은 자리의 4화음으로 본다)
  const isM7 = (c) => ['m7', 'm7b5', 'm', 'dim'].includes(c.quality);
  const normKey = (key) => ({ pc: mod(key.pc, 12), mode: key.mode === 'minor' ? 'minor' : 'major' });

  // ---------- 어휘 ----------
  /* 키의 어휘: [{ chord, kind: 'diatonic'|'secondary'|'rel2'|'subV', level, label, fn: 'T'|'S'|'D'|'X',
   *   deg(키 안 도수 0~6, 아니면 -1), dom(도미넌트류), keyV(키의 V7), tonic(I), sub(트라이톤 대리), to(향하는 코드의 근음) }]
   *  같은 코드가 둘로 읽히면 먼저 나온 것(키 안 → 세컨더리 → 키 밖 ii → 대리) */
  const vocabCache = new Map();
  function vocab(key) {
    const k = normKey(key);
    const ck = `${k.pc}:${k.mode}`;
    if (vocabCache.has(ck)) return vocabCache.get(ck);
    const minor = k.mode === 'minor';
    const dia = TH().keyScale(k).map((sp) => TH().makeChord(sp, TH().diatonicQuality(TH().pcOf(sp), k)));
    const roman = (c) => TH().romanOf(c, k).replace(/maj7|m7|7|ø7/, '');
    const FN = minor ? ['T', 'S', 'T', 'S', 'D', 'S', 'S'] : ['T', 'S', 'T', 'S', 'D', 'T', 'X'];
    const out = [];
    const seen = new Set();
    const add = (chord, o) => {
      if (seen.has(chord.ascii)) return null;
      seen.add(chord.ascii);
      const it = Object.assign({ chord, deg: -1, dom: false, keyV: false, tonic: false, sub: false, to: null, fn: 'X' }, o);
      out.push(it);
      return it;
    };
    dia.forEach((c, i) => add(c, {
      kind: 'diatonic', level: [0, 3, 4].includes(i) ? 0 : 1, label: TH().romanOf(c, k), fn: FN[i], deg: i,
      dom: i === 4, keyV: i === 4, tonic: i === 0, to: i === 4 ? k.pc : null,
    }));
    const secs = [];
    dia.forEach((c, i) => {
      if (i === 0 || c.quality === 'm7b5' || c.quality === 'dim7') return; // I·반감7로는 세컨더리 없음
      const v = TH().makeChord(TH().rootSpellFor(mod(c.rootPc + 7, 12), '7', k), '7');
      const it = add(v, { kind: 'secondary', level: 2, label: `V7/${roman(c)}`, dom: true, to: c.rootPc });
      if (it) secs.push({ it, target: c, i });
    });
    // 키 밖 ii: 세컨더리 도미넌트의 5도 위. 풀릴 코드가 마이너류면 m7♭5, 메이저류면 m7 (키 안 코드와 같으면 이미 있다)
    secs.forEach(({ it, target }) => {
      const q = FAMILY[target.quality] === 'm' || FAMILY[target.quality] === 'h' ? 'm7b5' : 'm7';
      const ii = TH().makeChord(TH().rootSpellFor(mod(it.chord.rootPc + 7, 12), q, k), q);
      add(ii, { kind: 'rel2', level: 2, label: `${q === 'm7b5' ? 'iiø' : 'ii'}/${roman(target)}`, to: it.chord.rootPc });
    });
    dia.forEach((c, i) => {
      if (c.quality === 'm7b5' || c.quality === 'dim7') return;
      const sub = TH().flatIfSubV(TH().makeChord(TH().rootSpellFor(mod(c.rootPc + 1, 12), '7', k), '7'), k);
      add(sub, { kind: 'subV', level: 3, label: `SubV/${i === 0 ? (minor ? 'i' : 'I') : roman(c)}`, dom: true, sub: true, to: c.rootPc });
    });
    out.forEach((it) => { it.base = it.kind === 'diatonic' ? W.degBase[k.mode][it.deg] : W.base[it.kind]; });
    vocabCache.set(ck, out);
    return out;
  }

  /* 곡에 있는 코드를 어휘로 읽기 (근음 + 갈래). 3화음·6화음도 같은 자리의 4화음으로 본다
   *  (C 키의 G = V7, D = V7/V, Am = vi). 어휘에 없으면 'other': 도미넌트류면 5도 아래·반음 아래로 풀린다고만 본다 */
  function classify(chord, key) {
    if (!chord) return null;
    const fam = FAMILY[chord.quality] || 'M';
    const same = vocab(key).filter((v) => v.chord.rootPc === chord.rootPc);
    const pick = same.find((v) => FAMILY[v.chord.quality] === fam)
      // 메이저 3화음·sus4만 같은 근음의 도미넌트로 읽는다 (C 키의 G = V7, D = V7/V). maj7·6·sus2는 도미넌트가 아니다(E♭maj7 ≠ SubV/ii)
      || (chord.quality === 'maj' || chord.quality === 'sus4' ? same.find((v) => FAMILY[v.chord.quality] === 'D') : null);
    if (pick) return Object.assign({}, pick, { chord });
    const dom = DOM_Q.has(chord.quality);
    return { chord, kind: 'other', level: 3, label: '', base: W.base.other, fn: 'X', deg: -1, dom, keyV: false, tonic: false, sub: false, loose: true, to: dom ? mod(chord.rootPc - 7, 12) : null };
  }

  // 목표음(음높이 0~11)이 코드톤이거나 쓸 수 있는 텐션인 후보. 순서: 코드톤 R·3·5·7 → 텐션, 같은 도수 안에서는 단계 차례
  function candidates(pc, key) {
    const k = normKey(key);
    const ROLE = { root: 0, third: 1, fifth: 2, seventh: 3 };
    const KIND = { diatonic: 0, secondary: 1, rel2: 2, subV: 3 };
    const out = [];
    vocab(k).forEach((v) => {
      const tone = LN().toneOf(v.chord, pc, k);
      if (!tone || (tone.kind !== 'chord' && tone.kind !== 'tension')) return; // 지나가는 음(어보이드)·스케일 밖은 뺀다
      out.push(Object.assign({}, v, { tone, role: tone.kind }));
    });
    const rank = (x) => (x.role === 'chord' ? ROLE[x.tone.role] : 4 + (x.tone.semis || 0) / 100);
    return out.sort((a, b) => rank(a) - rank(b) || a.level - b.level || KIND[a.kind] - KIND[b.kind]);
  }

  // ---------- 자리 ----------
  function strength(bar, beat = 0, phrase = 4) {
    if (beat) return 0;
    const b = mod(bar, phrase);
    if (b === 0) return 3;
    return b % 2 === 0 ? 2 : 1;
  }

  /* 곡의 칸 i(끝 자리면 i = 칸 수)에서 점수를 매길 상황.
   *  앞 칸·뒤 칸은 곡 안에서만 본다 (끝 자리의 뒤는 모른다. 반복 재생이어도 처음으로 돌아가는 건 보지 않는다) */
  function context(song, i, { phrase = 4 } = {}) {
    const f = song._flat();
    const n = f.length;
    const key = normKey(song.key);
    const startBeat = (j) => { let b = 0; for (let q = 0; q < f[j].slot; q++) b += song.bars[f[j].bar][q].beats; return b; };
    const pos = (j) => (j < n ? { bar: f[j].bar, beat: startBeat(j) } : { bar: song.bars.length + (j - n), beat: 0 });
    const st = (j) => { const p = pos(j); return strength(p.bar, p.beat, phrase); };
    const chordAt = (j) => (j >= 0 && j < n ? song.chord(f[j].s) : null);
    const item = (j) => classify(chordAt(j), key);
    const toneAt = (j) => {
      const t = j >= 0 && j < n ? f[j].s.target : null;
      return t ? LN().toneOf(chordAt(j), mod(FB().midiAt(t.string, t.fret), 12), key) : null;
    };
    const last = (j) => mod(pos(j).bar, phrase) === phrase - 1;
    const hist = []; // 앞 칸들 (가까운 16칸): 반복·프레이즈 흐름을 본다
    for (let j = Math.max(0, Math.min(i, n) - 16); j < Math.min(i, n); j++) hist.push({ it: item(j), bar: pos(j).bar });
    return {
      key, phrase, bar: pos(i).bar, hist,
      prev: item(i - 1), next: i + 1 < n ? item(i + 1) : null, next2: i + 2 < n ? item(i + 2) : null,
      s: st(i), sNext: st(i + 1), sNext2: st(i + 2),
      lastBar: last(i), nextLastBar: last(i + 1), nextTone: i + 1 < n ? toneAt(i + 1) : null,
    };
  }

  // ---------- 점수 ----------
  const sym = (it) => it.chord.symbol;
  const sameChord = (a, b) => !!a && !!b && a.chord.rootPc === b.chord.rootPc && FAMILY[a.chord.quality] === FAMILY[b.chord.quality];
  const domName = (it) => (it.keyV ? 'V' : it.kind === 'secondary' ? '세컨더리 도미넌트' : it.sub ? '대리 도미넌트' : '도미넌트');
  /* 흐름 a → b. dir 'in'이면 b의 점수(이유는 a 기준 말로), 'out'이면 a의 점수에 보탤 뒤쪽 흐름(이유는 b 기준 말로)
   *  돌려주는 것 [[값, 이유]] */
  function flow(a, b, key, dir = 'in') {
    if (!a || !b) return [];
    const minor = key.mode === 'minor';
    const d = mod(b.chord.rootPc - a.chord.rootPc, 12); // 근음이 올라간 반음 수 (5 = 5도 아래, 11 = 반음 아래)
    const down5 = d === 5;
    const downHalf = d === 11;
    const A = sym(a);
    const B = sym(b);
    const T = dir === 'in'
      ? { resolve: `${A}의 해결`, backdoor: `${A}에서 백도어로 I`, chain: `${A}에 이어지는 도미넌트`, twoFive: `${A} 다음의 V (ii–V)`,
        deceptive: `${A} 다음의 거짓마침`, sd: '서브도미넌트 다음의 도미넌트', ts: '토닉에서 나가는 코드', retro: `${A} 다음에 거꾸로 (V → 서브도미넌트)`, unresolved: `${A} 뒤에 풀리지 않음`,
        drift: `${A}에서 3도 옆 토닉으로`, subExt: `${A}에서 3도 아래 서브도미넌트로`, plagal: `${A} 다음의 I (변격 마침)`, fifth: `${A}에서 근음 5도 아래로`,
        lead: `${A}에서 I로 (이끎음이 풀림)`, aeolian: `${A}에서 i로 (♭VII → i)`, stepUp: `${A}에서 한 음 위로`, stepDown: `${A}에서 한 음 아래로`, move: `${A} 다음에 흔한 코드` }
      : { resolve: `다음 ${B}에서 풀림`, backdoor: `다음 ${B}로 백도어`, chain: `다음 ${B}에 이어짐`, twoFive: `다음 ${B}의 ii (ii–V)`,
        deceptive: `다음 ${B}에서 거짓마침`, sd: '다음 코드로 무난히 이어짐', ts: '다음 코드로 무난히 이어짐', retro: `다음 ${B}에서 거꾸로 감`, unresolved: `다음 ${B}에서 풀리지 않음`,
        drift: '다음 코드로 무난히 이어짐', subExt: '다음 코드로 무난히 이어짐', plagal: `다음 ${B}로 변격 마침`, fifth: `다음 ${B}로 근음 5도 아래`,
        lead: `다음 ${B}로 이끎음이 풀림`, aeolian: `다음 ${B}로 (♭VII → i)`, stepUp: '다음 코드로 무난히 이어짐', stepDown: '다음 코드로 무난히 이어짐', move: '다음 코드로 무난히 이어짐' };
    const resolves = a.dom && (a.loose ? down5 || downHalf : a.sub ? downHalf : down5);
    const backdoor = a.dom && b.tonic && d === 2; // ♭VII7(3화음 B♭도) → I
    const same = sameChord(a, b); // 같은 코드를 이어 감: 흐름 점수 없음 (풀리지 않음도 아니다)
    let main = null;
    if (same) main = null;
    else if (resolves && !b.dom) main = [W.resolve, T.resolve];
    else if (backdoor) main = [W.resolve, T.backdoor];
    else if (a.dom && (down5 || downHalf) && b.dom) main = [W.chain, T.chain];
    else if (isM7(a.chord) && b.dom && (b.sub ? downHalf : down5)) main = [W.twoFive, T.twoFive];
    else if (a.kind === 'diatonic' && b.kind === 'diatonic' && a.deg >= 0 && b.deg >= 0) {
      const cell = DIA[minor ? 'minor' : 'major'][a.deg][b.deg]; // 키 안 코드끼리는 표로 (거짓마침·역행·IV → V·5도 아래 …)
      if (cell && cell[0]) main = [cell[0], T[cell[1]]];
      else main = [0, '']; // 표에 0: 흐름 점수 없음 (아래 5도·3도 덤도 주지 않는다)
    } else if (a.dom && !a.keyV && !a.loose) main = [W.unresolved, T.unresolved];
    const parts = main && main[0] ? [main] : [];
    if (!main && down5) parts.push([W.fifthDown, '근음 5도 아래로']);
    if (!main && !a.dom && (d === 8 || d === 9)) parts.push([W.thirdDown, '근음 3도 아래로']);
    const pcs = new Set(a.chord.tones.map((t) => t.pc));
    const common = b.chord.tones.filter((t) => pcs.has(t.pc)).length;
    if (common) parts.push([Math.min(W.commonMax, common * W.common), `공통음 ${common}개`]);
    return parts;
  }
  // 자리: cur가 세기 s인 칸에, 다음 칸이 세기 sNext (next를 알면 ii인지도 본다)
  function place(cur, ctx) {
    const parts = [];
    const { s, sNext } = ctx;
    // 앞 칸과 같은 코드를 이어 가면(V를 두 마디) 도미넌트 자리·반마침은 그 코드가 시작한 칸에서 이미 매겼다
    const held = sameChord(ctx.prev, cur);
    if (cur.dom && !held) {
      parts.push(sNext > s ? [W.domWeak, `약한 자리의 ${domName(cur)}`] : [W.domStrong, `강한 자리의 ${domName(cur)}`]);
      if (!cur.keyV && s === 3) parts.push([W.secAtPhraseStart, '프레이즈 첫 마디의 세컨더리·대리']);
    }
    if (cur.tonic && s >= 2) parts.push([W.tonicStrong + (s === 3 ? W.tonicStrongest : 0), `강한 자리의 ${ctx.key.mode === 'minor' ? 'i' : 'I'}`]);
    const nx = ctx.next;
    const asII = cur.kind === 'rel2' || (nx && isM7(cur.chord) && nx.dom && mod(nx.chord.rootPc - cur.chord.rootPc, 12) === (nx.sub ? 11 : 5));
    if (asII) parts.push(s > sNext ? [W.iiStrong, 'V보다 강한 자리의 ii'] : [W.iiWeak, 'V보다 약한 자리의 ii']);
    if (cur.keyV && ctx.lastBar && !held) parts.push([W.halfCadence, '프레이즈 끝의 V (반마침)']);
    return parts;
  }
  // 목표음의 역할 (tone = 그 코드에서 목표음이 무엇인지, theory.toneOf)
  function toneRole(cur, tone, s) {
    if (!tone) return [];
    if (tone.kind === 'chord') {
      const parts = [tone.guide ? [W.guide, `목표음이 ${tone.degree} (가이드톤)`] : [W.rootFifth, `목표음이 ${tone.degree}`]];
      if (s >= 2) parts.push([W.chordToneStrong, '강한 자리의 코드톤']);
      return parts;
    }
    const altered = /[b#]/.test(tone.label);
    if (!altered) return [[W.tension, `목표음이 텐션 ${tone.degree}`]];
    return [[cur.dom ? W.alteredDom : W.alteredOther, `목표음이 바뀐 텐션 ${tone.degree}`]];
  }
  /* 진행 전체: h = 앞 칸들 [{ it, bar }] 가운데 end개 앞까지, bar = 이 칸의 마디
   *  - 같은 두 코드 왕복을 또 하면 (A–B–A 다음의 B) 감점. 실제 곡은 C G C G 다음엔 다른 데로 가는 게 흔하다
   *  - 최근 네 칸에 같은 코드가 두 번 넘게 나오면 한 번마다 감점 (반복이 틀린 건 아니다. 덜 흔할 뿐)
   *  - 프레이즈(4마디) 둘째·셋째 마디에서 아직 서브도미넌트가 없으면 ii·IV 가산 (토닉 → 서브도미넌트 → 도미넌트 → 토닉) */
  function history(cur, h, end, bar, phrase) {
    if (!h || !end) return [];
    const parts = [];
    const x1 = h[end - 1].it;
    const x2 = end >= 2 ? h[end - 2].it : null;
    const x3 = end >= 3 ? h[end - 3].it : null;
    if (x3 && sameChord(cur, x2) && sameChord(x1, x3) && !sameChord(cur, x1)) parts.push([W.pingPong, `같은 왕복을 또 (${sym(x1)} ↔ ${sym(cur)})`]);
    // 두 칸 앞 코드로 바로 돌아감 (A–B–A): 도미넌트에서 토닉으로 풀리는 것(G7 → C)은 빼고. 왕복이 시작되는 자리라 작게
    else if (x2 && sameChord(cur, x2) && !sameChord(cur, x1) && !(cur.tonic && x1.dom)) {
      // 방금 풀린 도미넌트로 다시 (G7 C G7): 다음에 또 풀리면 G7 C G7 C 왕복이 된다
      const reV = cur.dom && x1.tonic;
      parts.push([reV ? W.returnBack * 2 : W.returnBack, reV ? '방금 풀린 도미넌트로 다시' : '두 칸 앞 코드로 바로 돌아감']);
    }
    let n = 0;
    for (let q = Math.max(0, end - 4); q < end; q++) if (sameChord(h[q].it, cur)) n++;
    if (n >= 2) parts.push([W.recentRepeat * (n - 1), `최근 네 칸에 이미 ${n}번 나온 코드`]);
    const pb = mod(bar, phrase);
    const p0 = bar - pb;
    // 토닉에서 서브도미넌트로 나갈 때만 (Bø → Dm7처럼 앞 코드와 상관없이 붙으면 어색한 움직임이 연두가 됐다)
    if (cur.fn === 'S' && (pb === 1 || pb === 2) && x1.fn === 'T') {
      let has = false;
      for (let q = end - 1; q >= 0 && h[q].bar >= p0; q--) if (h[q].it.fn === 'S') { has = true; break; }
      if (!has) parts.push([W.phraseS, '프레이즈에 아직 서브도미넌트가 없음']);
    }
    // 이 프레이즈에 이미 나온 코드: 바로 앞 칸과 같은 코드를 이어 가는 것, 최근 네 칸 감점이 이미 붙은 것은 빼고
    //  (C G C 다음의 C처럼 한 프레이즈 안을 같은 코드들로 맴돌지 않게. 틀린 건 아니다)
    if (n < 2 && !sameChord(cur, x1)) {
      for (let q = end - 2; q >= 0 && h[q].bar >= p0; q--) {
        if (sameChord(h[q].it, cur)) { parts.push([W.phraseUsed, '이 프레이즈에 이미 나온 코드']); break; }
      }
    }
    // 앞 프레이즈(셋 앞까지)를 처음부터 똑같이 되풀이: 이 칸까지 둘째 칸 이상 같으면 (C F C G | C F … 의 F)
    //  하나 앞만 보면 8마디 주기(C G C F | C Dm G C | C G …)로 돈다
    let s0 = end;
    while (s0 > 0 && h[s0 - 1].bar >= p0) s0--;
    const now = h.slice(s0, end).map((x) => x.it).concat([cur]);
    if (now.length >= 2) {
      let hi = s0;
      for (let k = 1; k <= 3 && hi > 0; k++) {
        const start = p0 - k * phrase;
        let lo = hi;
        while (lo > 0 && h[lo - 1].bar >= start) lo--;
        const before = h.slice(lo, hi).map((x) => x.it);
        if (lo < hi && h[lo].bar === start && before.length >= now.length && now.every((x, i) => sameChord(x, before[i]))) {
          parts.push([W.phraseCopy, k === 1 ? '앞 프레이즈를 그대로 되풀이' : `${k}프레이즈 앞을 그대로 되풀이`]);
          break;
        }
        hi = lo;
      }
    }
    return parts;
  }
  const sum = (parts) => parts.reduce((n, p) => n + p[0], 0);
  function slotParts(cur, ctx, tone) {
    return [[cur.base, '기본']].concat(flow(ctx.prev, cur, ctx.key, 'in'), place(cur, ctx), toneRole(cur, tone, ctx.s),
      history(cur, ctx.hist, ctx.hist ? ctx.hist.length : 0, ctx.bar || 0, ctx.phrase || 4));
  }

  /* 후보 하나의 점수. cand = 어휘 항목(candidates·classify), 목표음은 cand.tone (없으면 역할 점수 없이)
   *  ctx = context()와 같은 모양: { key, prev, next, next2, s, sNext, sNext2, lastBar, nextLastBar, nextTone }
   *  뒤 칸을 알면 이 칸 점수와 '이 코드를 앞으로 둔 뒤 칸 점수'의 평균 (순서는 흐름 값을 더한 것과 같고, 눈금은 한 칸 점수와 같다)
   *  돌려주는 것 { total, shown(0~100), tier: 'common'|'plain'|'rare', parts, reasons(큰 것 둘) } */
  function rate(cand, ctx, { blend = true } = {}) {
    const key = normKey(ctx.key);
    const c = Object.assign({}, ctx, { key });
    const mine = slotParts(cand, c, cand.tone || null);
    let total = sum(mine);
    let why = mine.slice(1);
    if (blend && c.next) {
      const out = flow(cand, c.next, key, 'out');
      const nctx = { key, prev: cand, next: c.next2 || null, s: c.sNext, sNext: c.sNext2 == null ? 0 : c.sNext2, lastBar: !!c.nextLastBar };
      const theirs = slotParts(c.next, nctx, c.nextTone || null);
      total = (total + sum(theirs)) / 2;
      why = why.concat(out);
    }
    // 이유: 큰 가감 둘. 공통음·작은 값은 뺀다. 키 밖 코드는 기본점 차이도 이유로 (세컨더리·대리는 그 자체로 덜 흔하다)
    if (cand.kind !== 'diatonic' && cand.kind !== 'other') why = why.concat([[cand.base - W.base.diatonic, '키 밖 코드']]);
    const seen = new Set();
    const top = why.map((p, i) => ({ v: p[0], t: p[1], i }))
      .filter((x) => Math.abs(x.v) >= 4 && !/^공통음/.test(x.t) && !seen.has(x.t) && seen.add(x.t))
      .sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || a.i - b.i)
      .slice(0, 2);
    // signed: 화면용 { v(가감, 0이면 기호 없음), t }. 가점과 감점이 섞여 있어서 '+ G7의 해결 · − 같은 왕복을 또'처럼 기호를 붙인다
    let signed = top.map((x) => ({ v: x.v, t: x.t }));
    if (!signed.length) {
      const p = c.prev;
      const t = p && sameChord(p, cand) ? '같은 코드를 이어 감'
        : p && c.next ? '앞뒤와 무난하게 이어짐'
          : p ? '앞 코드에서 무난하게 이어짐'
            : c.next ? '뒤 코드로 무난하게 이어짐'
              : '곡의 첫 코드 (앞 코드가 없어 자리만 봐요)';
      signed = [{ v: 0, t }];
    }
    return {
      total, shown: Math.max(0, Math.min(100, Math.round(total))),
      tier: total >= TIER.common ? 'common' : total < TIER.rare ? 'rare' : 'plain',
      parts: mine, reasons: signed.map((x) => x.t), signed,
    };
  }

  /* 세트: 끝 자리에 음 여러 개(pcs, 0~11)를 한 마디씩 붙일 때, 그 음들을 차례로 담는 코드 줄
   *  조합을 전부 매긴다 (음 넷이어도 몇만 개). 칸 점수는 앞뒤 코드·자리·목표음·진행 전체를 다 보고, 줄 점수는 칸 점수 평균.
   *  위에서 rows줄: 이미 올린 줄과 절반 이상 칸이 다른 줄만 (모자라면 느슨하게). 단계가 1 이상이면 지금 단계 코드가 든 줄을 3줄까지 보장.
   *  돌려주는 것 { rows: [{ chords, rates, score }], total(조합 수), empty(후보가 없는 음의 번호, 없으면 -1) } */
  function progressions(pcs, song, { level = 2, rows = 8, phrase = 4, beats = null, keepAll = false } = {}) {
    const key = normKey(song.key);
    const k = pcs.length;
    const at = context(song, song.length, { phrase });
    const bar0 = song.bars.length;
    // 칸마다 박 수 (4 = 한 마디, 2 = 한 마디에 두 음). 칸이 시작하는 마디·박으로 자리의 세기를 본다
    const bt = pcs.map((x, j) => (beats && beats[j] === 2 ? 2 : 4));
    const off = [];
    bt.reduce((o, b, j) => { off[j] = o; return o + b; }, 0);
    off[k] = off[k - 1] + bt[k - 1];
    const barOf = (j) => bar0 + Math.floor(off[j] / 4);
    const stAt = (j) => strength(barOf(j), off[j] % 4, phrase);
    const lists = pcs.map((pc) => candidates(pc, key).filter((x) => x.level <= level));
    const empty = lists.findIndex((l) => !l.length);
    if (!k || empty >= 0) return { rows: [], total: 0, empty };
    const ctxOf = (j, prev, next) => ({
      key, phrase, prev, next, s: stAt(j), sNext: stAt(j + 1), lastBar: mod(barOf(j), phrase) === phrase - 1, bar: barOf(j),
    });
    // 칸 점수 가운데 역사(반복·프레이즈)를 뺀 몫은 (칸, 앞, 이 코드, 뒤)만으로 정해져서 한 번만 센다
    const memo = new Map();
    const fixed = (j, prev, cur, next) => {
      const mk = `${j}|${prev ? prev.chord.ascii : '-'}|${cur.chord.ascii}|${next ? next.chord.ascii : '-'}`;
      let v = memo.get(mk);
      if (v === undefined) {
        const c = ctxOf(j, prev, next);
        v = cur.base + sum(flow(prev, cur, key, 'in')) + sum(place(cur, c)) + sum(toneRole(cur, cur.tone, c.s));
        memo.set(mk, v);
      }
      return v;
    };
    const hist = at.hist.slice();
    const h0 = hist.length;
    const chosen = new Array(k);
    const all = [];
    const walk = (j) => {
      if (j === k) {
        let total = 0;
        for (let q = 0; q < k; q++) {
          total += fixed(q, q ? chosen[q - 1] : at.prev, chosen[q], q + 1 < k ? chosen[q + 1] : null)
            + sum(history(chosen[q], hist, h0 + q, barOf(q), phrase));
        }
        all.push({ chords: chosen.slice(), score: total / k, lv: chosen.reduce((n, c) => n + c.level, 0) });
        return;
      }
      for (const c of lists[j]) { chosen[j] = c; hist[h0 + j] = { it: c, bar: barOf(j) }; walk(j + 1); }
    };
    walk(0);
    all.sort((a, b) => b.score - a.score || a.lv - b.lv);
    const diff = (a, b) => a.chords.reduce((n, c, i) => n + (c.chord.ascii !== b.chords[i].chord.ascii ? 1 : 0), 0);
    const need = Math.ceil(k / 2);
    const pick = [];
    for (const r of all) { if (pick.length >= rows) break; if (pick.every((p) => diff(p, r) >= need)) pick.push(r); }
    for (const r of all) { if (pick.length >= rows) break; if (!pick.includes(r)) pick.push(r); }
    if (level >= 1) { // 단계를 올렸는데 뼈대 진행만 뜨지 않게
      const has = (r) => r.chords.some((c) => c.level === level);
      const want = Math.min(3, rows);
      let have = pick.filter(has).length;
      for (const strict of [true, false]) { // 먼저 남은 줄 모두와 절반 이상 다른 줄, 모자라면 지금 단계 줄끼리만 다르면
        for (const r of all) {
          if (have >= want) break;
          if (!has(r) || pick.includes(r)) continue;
          let j = pick.length - 1; // 지금 단계 코드가 없는 가장 아래 줄을 뺀다
          while (j >= 0 && has(pick[j])) j--;
          if (j < 0) break;
          const against = strict ? pick.filter((p, i) => i !== j) : pick.filter(has);
          if (!against.every((p) => diff(p, r) >= need)) continue;
          pick.splice(j, 1);
          pick.push(r);
          have++;
        }
      }
      pick.sort((a, b) => b.score - a.score || a.lv - b.lv);
    }
    // 화면용: 칸마다 점수·색·이유
    const out = pick.map((r) => ({
      chords: r.chords, score: r.score,
      rates: r.chords.map((c, q) => rate(c, Object.assign(ctxOf(q, q ? r.chords[q - 1] : at.prev, q + 1 < k ? r.chords[q + 1] : null), {
        hist: at.hist.concat(r.chords.slice(0, q).map((x, i) => ({ it: x, bar: barOf(i) }))),
      }), { blend: false })),
    }));
    return { rows: out, total: all.length, empty: -1, beats: bt, all: keepAll ? all : undefined };
  }

  /* 곡 안의 풀리지 않은 세컨더리 도미넌트·대리: 다음 칸이 그 해결도, 이어지는 도미넌트도 아닌 곳
   *  (틀렸다는 뜻이 아니라 '안 풀렸다'는 정보. 마지막 칸은 뒤를 모르니 보지 않는다)
   *  돌려주는 것 [{ i, text }] */
  function unresolved(song) {
    const key = normKey(song.key);
    const f = song._flat();
    const out = [];
    for (let i = 0; i + 1 < f.length; i++) {
      const a = classify(song.chord(f[i].s), key);
      if (!a.dom || a.keyV || a.loose) continue;
      const b = classify(song.chord(f[i + 1].s), key);
      if (flow(a, b, key, 'in').some((p) => p[0] === W.unresolved)) out.push({ i, text: `${sym(a)} 다음이 ${sym(b)}: 풀리지 않았어요 (틀린 건 아니에요)` });
    }
    return out;
  }

  TT.harmony = { W, TIER, LEVELS, vocab, classify, candidates, strength, context, flow, history, rate, progressions, unresolved };
})(typeof window !== 'undefined' ? window : globalThis);
