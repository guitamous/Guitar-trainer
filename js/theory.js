/*
 * theory.js — 화성 모듈
 *  - 음이름 표기(도수 규칙), 코드 기호 해석, 코드톤 계산, 진행 프리셋
 *  - "이 코드에서 어떤 음이 목표음 후보가 되는가"까지만 안다. 지판과 점수는 모른다.
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11];

  // 키 이름. 마이너는 관례대로 C♯·F♯·G♯ 마이너를 쓴다 (D♭·G♭·A♭ 마이너는 더블 플랫이 생김)
  const MAJOR_KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MINOR_KEY_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

  const mod = (n, m) => ((n % m) + m) % m;

  function parseName(name) {
    let acc = 0;
    for (const ch of name.slice(1)) acc += ch === '#' ? 1 : ch === 'b' ? -1 : 0;
    return { letter: name[0], acc };
  }
  const pcOf = (sp) => mod(LETTER_PC[sp.letter] + sp.acc, 12);
  function accText(acc, fancy) {
    if (!acc) return '';
    const ch = acc > 0 ? (fancy ? '♯' : '#') : (fancy ? '♭' : 'b');
    return ch.repeat(Math.abs(acc));
  }
  const spellText = (sp, fancy = true) => sp.letter + accText(sp.acc, fancy);
  const letterOfPc = (pc) => LETTERS.find((l) => LETTER_PC[l] === mod(pc, 12));
  // 도수 표기·코드 꼬리용: b → ♭, # → ♯ (음이름 B에는 쓰지 않는다)
  const pretty = (s) => String(s).replace(/b/g, '♭').replace(/#/g, '♯');

  // 더블 샵·더블 플랫은 단순 표기로 바꾼다 (B♭♭ → A, F♯♯ → G, E♯♯ → F♯)
  function simplify(sp) {
    if (Math.abs(sp.acc) < 2) return sp;
    const pc = pcOf(sp);
    const natural = letterOfPc(pc);
    if (natural) return { letter: natural, acc: 0 };
    return sp.acc > 0 ? { letter: letterOfPc(pc - 1), acc: 1 } : { letter: letterOfPc(pc + 1), acc: -1 };
  }
  // 코드 루트는 C♭·F♭·E♯·B♯ 대신 B·E·F·C로 읽는다
  const AWKWARD_ROOTS = { Cb: 'B', Fb: 'E', 'E#': 'F', 'B#': 'C' };
  function simplifyRoot(sp) {
    const s = simplify(sp);
    const alt = AWKWARD_ROOTS[spellText(s, false)];
    return alt ? { letter: alt, acc: 0 } : s;
  }

  // 루트에서 degree(도수 번호)만큼 글자를 세고, semis(반음 수)로 변화표를 정한다
  function spellInterval(rootSp, degree, semis) {
    const letter = LETTERS[(LETTERS.indexOf(rootSp.letter) + degree - 1) % 7];
    const pc = mod(pcOf(rootSp) + semis, 12);
    return simplify({ letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 });
  }

  /* 코드 종류
   * tones: [도수 번호, 루트로부터 반음, 도수 표기, 역할]
   * 역할 third·seventh = 가이드톤. sus의 4도, 6화음의 6도는 각각 3도·7도 자리로 본다.
   * 텐션(9·11·13)은 목표음 후보에 넣지 않는다. 7alt는 5도가 변하므로 R·3·♭7만. */
  const QUALITIES = {
    maj7:    { suffix: 'maj7',  tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 7, '5', 'fifth'], [7, 11, '7', 'seventh']] },
    '7':     { suffix: '7',     tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 7, '5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    m7:      { suffix: 'm7',    tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 7, '5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    m7b5:    { suffix: 'm7b5',  tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 6, 'b5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    dim7:    { suffix: 'dim7',  tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 6, 'b5', 'fifth'], [7, 9, 'bb7', 'seventh']] },
    '6':     { suffix: '6',     tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 7, '5', 'fifth'], [6, 9, '6', 'seventh']] },
    m6:      { suffix: 'm6',    tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 7, '5', 'fifth'], [6, 9, '6', 'seventh']] },
    mMaj7:   { suffix: 'mMaj7', tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 7, '5', 'fifth'], [7, 11, '7', 'seventh']] },
    '7sus4': { suffix: '7sus4', tones: [[1, 0, 'R', 'root'], [4, 5, '4', 'third'], [5, 7, '5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    '7b5':   { suffix: '7b5',   tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 6, 'b5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    '7#5':   { suffix: '7#5',   tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 8, '#5', 'fifth'], [7, 10, 'b7', 'seventh']] },
    '7alt':  { suffix: '7alt',  tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [7, 10, 'b7', 'seventh']] },
    'maj7#5': { suffix: 'maj7#5', tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 8, '#5', 'fifth'], [7, 11, '7', 'seventh']] },
    maj:     { suffix: '',      tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 7, '5', 'fifth']] },
    m:       { suffix: 'm',     tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 7, '5', 'fifth']] },
    dim:     { suffix: 'dim',   tones: [[1, 0, 'R', 'root'], [3, 3, 'b3', 'third'], [5, 6, 'b5', 'fifth']] },
    aug:     { suffix: 'aug',   tones: [[1, 0, 'R', 'root'], [3, 4, '3', 'third'], [5, 8, '#5', 'fifth']] },
    sus4:    { suffix: 'sus4',  tones: [[1, 0, 'R', 'root'], [4, 5, '4', 'third'], [5, 7, '5', 'fifth']] },
    sus2:    { suffix: 'sus2',  tones: [[1, 0, 'R', 'root'], [2, 2, '2', 'third'], [5, 7, '5', 'fifth']] },
  };

  const INTERVAL_NAMES = {
    R: '근음', '2': '장2도', b3: '단3도', '3': '장3도', '4': '완전4도', b5: '감5도', '5': '완전5도',
    '#5': '증5도', '6': '장6도', bb7: '감7도', b7: '단7도', '7': '장7도',
    b9: '단9도', '9': '장9도', '#9': '증9도', '11': '완전11도', '#11': '증11도', b13: '단13도', '13': '장13도',
  };

  /* 코드 만들기. 글로 적은 코드면 적은 꼬리(tail: '7(b9,b13)', '-7', 'Δ')와 베이스음(bass: C/E의 E)을
   * 화면·글에 그대로 남긴다. 목표음 계산은 코드 종류(quality)만 쓴다 */
  function makeChord(rootSp, quality, opts = {}) {
    const q = QUALITIES[quality];
    if (!q) throw new Error('알 수 없는 코드 종류: ' + quality);
    const tail = opts.tail == null ? null : String(opts.tail);
    const suffix = tail == null ? q.suffix : tail;
    const bass = opts.bass ? simplifyRoot(opts.bass) : null;
    const root = simplifyRoot(rootSp);
    const rootPc = pcOf(root);
    const tones = q.tones.map(([degree, semis, label, role]) => {
      const spell = spellInterval(root, degree, semis);
      return {
        pc: mod(rootPc + semis, 12),
        semis, label, role, spell,
        name: spellText(spell),
        degree: pretty(label),
        intervalName: INTERVAL_NAMES[label],
        guide: role === 'third' || role === 'seventh',
      };
    });
    return {
      root, rootPc, quality, suffix, tail, bass,
      symbol: spellText(root) + pretty(suffix) + (bass ? '/' + spellText(bass) : ''),
      ascii: spellText(root, false) + suffix + (bass ? '/' + spellText(bass, false) : ''),
      tones,
    };
  }

  /* 코드 스케일: 코드톤 말고 스케일에 더 있는 음 (플레잉 코치의 텐션·경과음 재료)
   * rest: [도수 번호, 루트로부터 반음, 표기, 텐션인가]. 텐션이 아닌 음(어보이드 노트 등)은 경과음으로만 쓴다
   * 코드 종류마다 가장 흔히 쓰는 스케일 하나. 마이너로 풀리는 도미넌트만 따로 ('7>m') */
  const SCALES = {
    maj7:    { name: '아이오니안', rest: [[2, 2, '9', true], [4, 5, '11', false], [6, 9, '13', true]] },
    '6':     { name: '아이오니안', rest: [[2, 2, '9', true], [4, 5, '11', false], [7, 11, '7', false]] },
    '7':     { name: '믹솔리디안', rest: [[2, 2, '9', true], [4, 5, '11', false], [6, 9, '13', true]] },
    '7>m':   { name: '프리지안 도미넌트', rest: [[2, 1, 'b9', true], [4, 5, '11', false], [6, 8, 'b13', true]] },
    m7:      { name: '도리안', rest: [[2, 2, '9', true], [4, 5, '11', true], [6, 9, '13', true]] },
    m7b5:    { name: '로크리안', rest: [[2, 1, 'b9', false], [4, 5, '11', true], [6, 8, 'b13', true]] },
    dim7:    { name: '디미니시(온음-반음)', rest: [[2, 2, '9', true], [4, 5, '11', true], [6, 8, 'b13', true], [7, 11, '7', true]] },
    m6:      { name: '멜로딕 마이너', rest: [[2, 2, '9', true], [4, 5, '11', true], [7, 11, '7', false]] },
    mMaj7:   { name: '멜로딕 마이너', rest: [[2, 2, '9', true], [4, 5, '11', true], [6, 9, '13', true]] },
    '7sus4': { name: '믹솔리디안(sus)', rest: [[2, 2, '9', true], [6, 9, '13', true]] },
    '7b5':   { name: '홀톤', rest: [[2, 2, '9', true], [6, 8, 'b13', true]] },
    '7#5':   { name: '홀톤', rest: [[2, 2, '9', true], [4, 6, '#11', true]] },
    '7alt':  { name: '얼터드', rest: [[2, 1, 'b9', true], [2, 3, '#9', true], [4, 6, '#11', true], [6, 8, 'b13', true]] },
    'maj7#5': { name: '리디안 오그먼티드', rest: [[2, 2, '9', true], [4, 6, '#11', true], [6, 9, '13', true]] },
    maj:     { name: '아이오니안', rest: [[2, 2, '9', true], [4, 5, '11', false], [6, 9, '13', true], [7, 11, '7', false]] },
    m:       { name: '도리안', rest: [[2, 2, '9', true], [4, 5, '11', true], [6, 9, '13', true], [7, 10, 'b7', false]] },
    dim:     { name: '디미니시(온음-반음)', rest: [[2, 2, '9', true], [4, 5, '11', true], [6, 8, 'b13', true], [7, 9, 'bb7', false], [7, 11, '7', true]] },
    aug:     { name: '홀톤', rest: [[2, 2, '9', true], [4, 6, '#11', true], [7, 10, 'b7', false]] },
    sus4:    { name: '믹솔리디안(sus)', rest: [[2, 2, '9', true], [6, 9, '13', true], [7, 10, 'b7', false]] },
    sus2:    { name: '아이오니안', rest: [[3, 4, '3', false], [4, 5, '11', false], [6, 9, '13', true], [7, 11, '7', false]] },
  };
  const MINORISH = new Set(['m7', 'm7b5', 'm6', 'm', 'mMaj7']);

  // 코드 스케일: 코드톤(kind 'chord') + 텐션('tension') + 경과음으로만 쓰는 음('scale'), 루트부터 반음 순.
  // 다음 코드가 4도 위의 마이너 코드면(V7 → i, VI7 → ii) 도미넌트는 ♭9·♭13 (프리지안 도미넌트)
  function chordScale(chord, nextChord) {
    let id = chord.quality;
    if (id === '7' && nextChord && MINORISH.has(nextChord.quality) && mod(nextChord.rootPc - chord.rootPc, 12) === 5) id = '7>m';
    const def = SCALES[id];
    const rest = def.rest.map(([degree, semis, label, tension]) => {
      const spell = spellInterval(chord.root, degree, semis);
      return {
        pc: mod(chord.rootPc + semis, 12), semis, label, spell,
        name: spellText(spell), degree: pretty(label), kind: tension ? 'tension' : 'scale',
      };
    });
    const tones = chord.tones.map((t) => Object.assign({}, t, { kind: 'chord' })).concat(rest).sort((a, b) => a.semis - b.semis);
    return { id, name: def.name, rootName: spellText(chord.root), tones };
  }

  /* ---------- 코드 기호 읽기 ----------
   * 코드 꼬리(루트 뒤)를 바탕(메이저·마이너·dim·aug) → 확장(6·7·9·11·13) → 변화음·sus·add 순서로 읽는다.
   * ♭9·♯9·♯11·♭13·13 같은 텐션은 코드톤을 바꾸지 않으니 읽고 넘긴다.
   * 5도·3도를 바꾸는데 아직 없는 코드 종류(m7♯5, 7sus2, maj7♭5 등)는 틀리게 읽지 않고 오류로 돌려준다. */
  function normalizeTail(raw) {
    let s = String(raw).replace(/\s/g, '')
      .replace(/♭/g, 'b').replace(/♯/g, '#')
      .replace(/[Δ△^](\d*)/g, (m, d) => 'maj' + (d || '7')) // Δ = maj7, Δ9 = maj9
      .replace(/[øØ]7?/g, 'm7b5')
      .replace(/[°º]/g, 'dim')
      .replace(/[(),]/g, ''); // C7(b9,b13) → C7b9b13
    if (s.startsWith('-')) s = 'm' + s.slice(1);
    // 대문자 M만 메이저 뜻: M7, M9, M → maj / mM7 → mmaj7
    // CMadd9·CM#11도 메이저 (Ma7·Maj7·Mi7은 아래 읽기에서)
    s = s.replace(/^M(?![aA](?:[jJ]|\d|$)|[iI])/, 'maj').replace(/^(m|mi|min)M(?=\d|$)/, '$1maj');
    return s.toLowerCase();
  }

  // 코드 꼬리 → { quality } / 못 읽으면 { error: 'unknown' } / 아직 없는 종류면 { error: 'unsupported', what }
  function readQuality(raw) {
    const s = normalizeTail(raw);
    let i = 0;
    const eat = (re) => {
      const m = re.exec(s.slice(i));
      if (!m) return null;
      i += m[0].length;
      return m[0];
    };
    let family = ''; // '' 메이저·도미넌트 / maj / min / mmaj / dim / aug
    if (eat(/^(minmaj|mimaj|mmaj)/)) family = 'mmaj';
    else if (eat(/^(major|maj|ma(?=\d|$)|j(?=\d))/)) family = 'maj';
    else if (eat(/^(minor|min|mi|m)(?!aj)/)) family = 'min';
    else if (eat(/^(dim|o)/)) family = 'dim';
    else if (eat(/^(aug|\+)/)) family = 'aug';
    let ext = eat(/^(6\/?9|6|7|9|11|13|5|2)/);
    const alts = [];
    while (i < s.length) {
      const t = eat(/^(sus2|sus4|sus|alt|aug|add(2|4|9|11|13)|maj(7|9|11|13)?|[b#+-](5|9|11|13)|\+|7|9|11|13|omit5|no5|omit3|no3)/);
      if (!t) return { error: 'unknown' };
      alts.push(t);
    }
    const has = (re) => alts.some((t) => re.test(t));
    if (!ext && has(/^7$/)) ext = '7'; // sus7
    const seventh = ['7', '9', '11', '13'].includes(ext);
    const sixth = ext === '6' || ext === '69' || ext === '6/9';
    const sharp5 = family === 'aug' || has(/^(#5|\+5|\+|aug)$/);
    const flat5 = has(/^(b5|-5)$/);
    const sus2 = has(/^sus2$/);
    const sus4 = has(/^sus4?$/);
    const majTok = has(/^maj/);
    const ok = (quality) => ({ quality });
    const no = (what) => ({ error: 'unsupported', what });
    if (has(/^(omit3|no3)$/) || ext === '5') return no('3도 없는 코드(파워 코드)');
    if (has(/^alt$/)) return family === '' || family === 'aug' ? ok('7alt') : no('alt');
    const sus = sus2 || sus4;
    const alt5 = sharp5 || flat5; // 5도를 바꾸는 변화음 (6화음·sus에는 아직 없는 종류)
    switch (family) {
      case 'mmaj':
        return alt5 || sus ? no('mMaj7의 변화음·sus') : ok('mMaj7');
      case 'min':
        if (majTok) return ok('mMaj7');
        if (sus) return no('마이너 sus');
        if (sixth) return alt5 ? no('m6의 변화음') : ok('m6');
        if (seventh) return flat5 ? ok('m7b5') : sharp5 ? no('m7♯5') : ok('m7');
        if (ext) return { error: 'unknown' };
        return flat5 ? ok('dim') : sharp5 ? no('m♯5') : ok('m');
      case 'dim':
        if (majTok) return no('dim(maj7)');
        if (sus) return no('dim sus');
        if (!ext) return ok('dim');
        return ext === '7' ? ok('dim7') : { error: 'unknown' };
      case 'aug':
        if (sus) return no('aug sus');
        if (majTok) return ok('maj7#5');
        if (seventh) return ok('7#5');
        return ext ? { error: 'unknown' } : ok('aug');
      case 'maj':
        if (sixth) return alt5 || sus ? no('6화음의 변화음·sus') : ok('6');
        if (seventh) {
          if (sus) return no('maj7sus');
          if (flat5) return no('maj7♭5');
          return ok(sharp5 ? 'maj7#5' : 'maj7');
        }
        if (ext) return { error: 'unknown' };
        if (sus) return no('maj sus');
        return sharp5 ? ok('aug') : flat5 ? no('♭5 3화음') : ok('maj');
      default:
        if (!ext) {
          if (sus) return alt5 ? no('sus의 변화 5도') : ok(sus2 ? 'sus2' : 'sus4');
          if (sharp5) return ok('aug');
          return flat5 ? no('♭5 3화음') : ok('maj');
        }
        if (ext === '2') return alt5 ? no('sus의 변화 5도') : ok('sus2');
        if (sixth) return alt5 || sus ? no('6화음의 변화음·sus') : ok('6');
        if (sus2) return no('7sus2');
        if (sus4 || (ext === '11' && !has(/^#11$/))) return alt5 ? no('7sus4의 변화 5도') : ok('7sus4'); // C11은 보통 sus 소리
        if (sharp5 && flat5) return ok('7alt');
        if (sharp5) return ok('7#5');
        return ok(flat5 ? '7b5' : '7');
    }
  }
  // 예전 이름 그대로: 코드 종류 또는 null
  const parseQuality = (raw) => readQuality(raw).quality || null;

  const accOf = (s) => (/[#♯]/.test(s) ? 1 : /[b♭]/.test(s) ? -1 : 0);
  // 코드 하나 → { chord } 또는 { error: '화면에 보여 줄 말' }
  function readChord(text) {
    const raw = String(text).trim();
    const m = /^([A-Ga-g])([#b♯♭]?)(.*)$/.exec(raw);
    if (!m) return { error: `'${raw}'을(를) 코드로 읽지 못했어요.` };
    let tail = m[3];
    let bass = null;
    // C/E의 /E는 베이스음(목표음 계산에는 안 쓰고 표기만 남긴다). 6/9의 /9는 코드 일부
    const slash = tail.search(/\/(?!9)/);
    if (slash >= 0) {
      const b = /^([A-Ga-g])([#b♯♭]?)$/.exec(tail.slice(slash + 1));
      if (!b) return { error: `'${raw}'의 '/' 뒤를 읽지 못했어요.` };
      bass = { letter: b[1].toUpperCase(), acc: accOf(b[2]) };
      tail = tail.slice(0, slash);
    }
    const q = readQuality(tail);
    if (q.error === 'unsupported') return { error: `'${raw}'은(는) 아직 지원하지 않는 코드예요 (${pretty(q.what)}).` };
    if (q.error) return { error: `'${raw}'을(를) 코드로 읽지 못했어요.` };
    return { chord: makeChord({ letter: m[1].toUpperCase(), acc: accOf(m[2]) }, q.quality, { tail, bass }) };
  }
  const parseChord = (text) => readChord(text).chord || null;

  // 한 마디(4박) 안 코드 개수별 박 배분
  const BEAT_SPLIT = { 1: [4], 2: [2, 2], 3: [2, 1, 1], 4: [1, 1, 1, 1] };

  // 마디 하나를 토막으로: 빈칸과 쉼표로 나누되, 괄호 안 쉼표는 코드의 일부 (C7(b9,b13))
  function splitTokens(text) {
    const out = [];
    let cur = '';
    let depth = 0;
    for (const ch of String(text)) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (depth === 0 && (/\s/.test(ch) || ch === ',')) {
        if (cur) out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  // 한 마디의 토막 → [{ chord, beats }]. '/'는 앞 코드를 한 박 더 (이때는 토막 4개로 4박을 채운다)
  function readBar(tokens, where) {
    const errors = [];
    const items = [];
    const slashes = tokens.filter((t) => t === '/').length;
    if (!tokens.length) errors.push(`${where}: 코드가 없어요.`); // '| , |'처럼 쉼표만 있는 마디
    else if (slashes) {
      if (tokens[0] === '/') errors.push(`${where}: 마디 첫 박에는 코드를 써 주세요.`);
      if (tokens.length !== 4) errors.push(`${where}: '/'를 쓸 때는 코드와 '/'를 합쳐 4개(4박)를 써 주세요.`);
    } else if (tokens.length > 4) {
      errors.push(`${where}: 한 마디에는 코드를 4개까지 넣을 수 있어요.`);
    }
    if (errors.length) return { errors, items };
    tokens.forEach((t, i) => {
      if (t === '/') { if (items.length) items[items.length - 1].beats += 1; return; }
      const r = readChord(t);
      if (r.error) errors.push(`${where}: ${r.error}`);
      else items.push({ chord: r.chord, beats: slashes ? 1 : BEAT_SPLIT[tokens.length][i] });
    });
    return { errors, items };
  }

  /* "| Dm7 G7 | Cmaj7 | % |" → slots
   *  - 마디는 | 로 나눈다 (||, |:, :| 도 마디줄로 본다). 마디줄이 하나도 없으면 코드 하나가 한 마디
   *  - % 는 앞 마디 반복. '/'는 앞 코드를 한 박 더 */
  function parseProgression(text) {
    // 여러 줄로 쓴 진행: 줄 끝 '|' + 줄바꿈 + 줄 처음 '|'는 마디줄 하나, ':| |:'도 하나. 그다음 ||, |:, :|, :||: 모두 마디줄 하나로
    const src = String(text).replace(/\|[ \t]*\r?\n\s*\|/g, '|').replace(/:\|\s*\|:/g, '|').replace(/:?\|+:?/g, '|');
    const hasBars = src.includes('|');
    let bars = hasBars ? src.split('|').map((s) => s.trim()) : splitTokens(src);
    if (hasBars) { // '| Dm7 | G7 |'의 앞뒤 빈 칸은 버리고, 사이의 빈 마디('| Dm7 | | G7 |')는 오류로
      while (bars.length && !bars[0]) bars.shift();
      while (bars.length && !bars[bars.length - 1]) bars.pop();
    }
    const errors = [];
    const slots = [];
    let prev = null; // 앞 마디의 토막. 앞 마디를 못 읽었으면 'bad'
    if (!bars.length) errors.push('코드를 입력해 주세요. 예: | Dm7 | G7 | Cmaj7 | Cmaj7 |');
    bars.forEach((bar, bi) => {
      const where = `${bi + 1}마디`;
      let tokens = hasBars ? splitTokens(bar) : [bar];
      if (tokens.length === 1 && tokens[0] === '%') {
        if (prev === 'bad') return; // 앞 마디 오류를 이미 알렸다
        if (!prev) { errors.push(`${where}: 반복(%)할 앞 마디가 없어요.`); prev = 'bad'; return; }
        tokens = prev;
      }
      const r = readBar(tokens, where);
      if (r.errors.length) { errors.push(...r.errors); prev = 'bad'; return; }
      r.items.forEach((it) => slots.push({ chord: it.chord, beats: it.beats, bar: bi }));
      prev = tokens;
    });
    return { slots, barCount: bars.length, errors };
  }

  /* 진행 프리셋. 마디마다 [도수, 변화(+1=♯/-1=♭), 코드 종류]
   * 마이너 진행의 도수는 같은 으뜸음 메이저 스케일 기준 (C 마이너의 ii = D) */
  const PRESETS = [
    { id: 'ii-v-i', name: 'ii–V–I (메이저)', short: 'ii–V–I', mode: 'major',
      bars: [[[2, 0, 'm7']], [[5, 0, '7']], [[1, 0, 'maj7']], [[1, 0, 'maj7']]] },
    { id: 'ii-v-i-minor', name: 'ii–V–i (마이너)', short: 'ii–V–i', mode: 'minor',
      bars: [[[2, 0, 'm7b5']], [[5, 0, '7']], [[1, 0, 'm7']], [[1, 0, 'm7']]] },
    { id: 'i-vi-ii-v', name: 'I–vi–ii–V', short: 'I–vi–ii–V', mode: 'major',
      bars: [[[1, 0, 'maj7']], [[6, 0, 'm7']], [[2, 0, 'm7']], [[5, 0, '7']]] },
    { id: 'iii-vi-ii-v-i', name: 'iii–VI7–ii–V–I (2박씩)', short: 'iii–VI7–ii–V–I', mode: 'major',
      bars: [[[3, 0, 'm7'], [6, 0, '7']], [[2, 0, 'm7'], [5, 0, '7']], [[1, 0, 'maj7']], [[1, 0, 'maj7']]] },
    { id: 'jazz-blues', name: '재즈 블루스 12마디', short: '재즈 블루스', mode: 'major',
      bars: [
        [[1, 0, '7']], [[4, 0, '7']], [[1, 0, '7']], [[5, 0, 'm7'], [1, 0, '7']],
        [[4, 0, '7']], [[4, 1, 'dim7']], [[1, 0, '7']], [[6, 0, '7']],
        [[2, 0, 'm7']], [[5, 0, '7']], [[1, 0, '7'], [6, 0, '7']], [[2, 0, 'm7'], [5, 0, '7']],
      ] },
  ];

  function keyTonic(pc, mode) {
    return parseName((mode === 'minor' ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES)[mod(pc, 12)]);
  }
  function degreeRoot(tonic, degree, alt) {
    const letter = LETTERS[(LETTERS.indexOf(tonic.letter) + degree - 1) % 7];
    const pc = mod(pcOf(tonic) + MAJOR_OFFSETS[degree - 1] + alt, 12);
    return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 };
  }
  function buildPreset(presetId, keyPc) {
    const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
    const tonic = keyTonic(keyPc, preset.mode);
    const slots = [];
    preset.bars.forEach((bar, bi) => {
      const beats = BEAT_SPLIT[bar.length];
      bar.forEach(([degree, alt, quality], i) => {
        slots.push({ chord: makeChord(degreeRoot(tonic, degree, alt), quality), beats: beats[i], bar: bi });
      });
    });
    const keyName = spellText(tonic) + (preset.mode === 'minor' ? 'm' : '');
    return { slots, barCount: preset.bars.length, errors: [], preset, keyName, label: `${keyName} ${preset.short}` };
  }
  // 한 마디 → 글. 코드 수로 나눈 기본 박(BEAT_SPLIT)과 다르면 '/'로 박을 적는다 (3·1박 → "Dm7 / / G7")
  function barText(items) {
    const def = BEAT_SPLIT[items.length];
    if (def && items.every((it, i) => it.beats === def[i])) return items.map((it) => it.sym).join(' ');
    return items.map((it) => [it.sym].concat(Array(Math.max(0, it.beats - 1)).fill('/')).join(' ')).join(' ');
  }
  // slots → 글 ("| Dm7 G7 | Cmaj7 |")
  function progressionText(slots) {
    const bars = [];
    slots.forEach((s) => { (bars[s.bar] = bars[s.bar] || []).push({ sym: s.chord.ascii, beats: s.beats }); });
    return '| ' + bars.filter(Boolean).map(barText).join(' | ') + ' |';
  }

  /* ---------- 키 기준 도우미: 조옮김, 도수 표기, 키에 맞는 코드 종류 ---------- */
  const keyName = (key) => spellText(keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? 'm' : '');
  // 음이름 sp를 fromKey 으뜸음 → toKey 으뜸음 거리만큼 옮긴다. 글자 수도 같이 옮겨서 B♭ → E♭처럼 맞게 적힌다
  // 키에 맞는 이름을 줄인 것(G♭ 키의 E = F♭)이면 줄이기 전 이름으로 되돌린다. 글자를 잃은 채 옮기면 오갈 때 이름이 바뀐다
  function rawInKey(sp, key) {
    const [deg, alt] = DEGREE_SPELL[mod(pcOf(sp) - key.pc, 12)];
    const raw = degreeRoot(keyTonic(key.pc, key.mode), deg, alt);
    return spellText(simplifyRoot(raw)) === spellText(simplifyRoot(sp)) ? raw : sp;
  }
  function transposeSpell(sp, fromKey, toKey) {
    const a = keyTonic(fromKey.pc, fromKey.mode);
    const b = keyTonic(toKey.pc, toKey.mode);
    const src = rawInKey(sp, fromKey);
    const steps = mod(LETTERS.indexOf(b.letter) - LETTERS.indexOf(a.letter), 7);
    const letter = LETTERS[(LETTERS.indexOf(src.letter) + steps) % 7];
    const pc = mod(pcOf(src) + pcOf(b) - pcOf(a), 12);
    return simplifyRoot({ letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 });
  }
  // 진행 글 전체를 조옮김. 못 읽는 글이면 null
  function transposeText(text, fromKey, toKey) {
    const r = parseProgression(text);
    if (r.errors.length) return null;
    return progressionText(r.slots.map((s) => Object.assign({}, s, { chord: transposeChord(s.chord, fromKey, toKey) })));
  }
  // 코드 하나 조옮김 (적은 꼬리와 베이스음도 함께)
  function transposeChord(chord, fromKey, toKey) {
    const moved = makeChord(transposeRoot(chord.root, chord.quality, fromKey, toKey), chord.quality, { tail: chord.tail });
    const root = flatIfSubV(moved, toKey).root; // 옮긴 키에서 트라이톤 대리면 ♭ 이름 (G♭7이 오가다 F♯7이 되지 않게)
    return makeChord(root, chord.quality, { tail: chord.tail, bass: chord.bass && transposeSpell(chord.bass, fromKey, toKey) });
  }
  /* 근음 조옮김: transposeSpell처럼 글자를 같이 옮기되, 반대쪽 이름의 코드톤이 훨씬 덜 어색하면(겹변화표 등) 그쪽으로.
   * 어색한 이름(E♯·B♯·C♭·F♭)을 줄이면서 잃은 글자 때문에 조옮김을 오갈 때 이름이 망가지지 않게
   * (C 키 C♯°7 → B 키 C°7 → C 키로 돌아오면 D♭°7이 아니라 C♯°7. 적은 G♭7은 오가도 G♭7) */
  // 이 키에서 이 코드의 기본 근음 이름: rootSpellFor + 트라이톤 대리는 ♭ 이름 (탐구·조옮김이 함께 쓰는 규칙)
  function defaultRoot(pc, quality, key) {
    return flatIfSubV(makeChord(rootSpellFor(mod(pc, 12), quality, key), quality), key).root;
  }
  function transposeRoot(sp, quality, fromKey, toKey) {
    // 키의 기본 이름으로 적힌 코드(대부분)는 옮긴 키에서도 그 키의 기본 이름으로 (B♭m7 → G♭ 키 → C 키로 돌아와도 B♭m7, G♯ 마이너의 D♯7)
    if (QUALITIES[quality] && spellText(simplifyRoot(sp)) === spellText(defaultRoot(pcOf(sp), quality, fromKey))) {
      return defaultRoot(pcOf(sp) + toKey.pc - fromKey.pc, quality, toKey);
    }
    // 일부러 다르게 적은 이름(C 키의 F♯maj7 등)은 글자 간격대로
    const a = transposeSpell(sp, fromKey, toKey);
    if (!a.acc || !QUALITIES[quality]) return a;
    const letter = LETTERS[mod(LETTERS.indexOf(a.letter) + (a.acc > 0 ? 1 : -1), 7)];
    const b = { letter, acc: mod(pcOf(a) - LETTER_PC[letter] + 6, 12) - 6 };
    if (Math.abs(b.acc) > 1 || AWKWARD.has(spellText(b, false))) return a;
    return spellingCost(b, quality, true) < spellingCost(a, quality, true) ? b : a;
  }
  // 으뜸음에서 반음 거리 → 도수 (같은 으뜸음 메이저 스케일 기준. 6은 ♯IV)
  const DEGREE_BY_SEMIS = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
  const MINORISH_QUALITIES = new Set(['m', 'm7', 'm6', 'mMaj7', 'm7b5', 'dim', 'dim7']);
  const ROMAN_SUFFIX = {
    maj7: 'maj7', '7': '7', m7: '7', m7b5: 'ø7', dim7: '°7', '6': '6', m6: '6', mMaj7: '(maj7)',
    '7sus4': '7sus4', '7b5': '7♭5', '7#5': '7♯5', '7alt': '7alt', 'maj7#5': 'maj7♯5',
    maj: '', m: '', dim: '°', aug: '+', sus4: 'sus4', sus2: 'sus2',
  };
  // 코드의 도수 표기: 마이너 계열은 소문자 (C 키의 Dm7 → ii7, G7 → V7, Bø7 → viiø7)
  // 키 음 사이(♭II ♭III ♯IV ♭VI ♭VII 자리)의 코드를 키와 다른 이름으로 적었으면 그 글자대로 (C♯m7 → ♯i7, G♭7 → ♭V7)
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  function romanOf(chord, key) {
    const semis = mod(chord.rootPc - key.pc, 12);
    let deg = DEGREE_BY_SEMIS[semis];
    // 키에 맞는 이름이 겹변화표를 줄인 것이면(D♭ 키의 ♭II = E♭♭ → D) 그 이름은 글자를 잃었으니 적힌 글자대로
    const [kd, ka] = DEGREE_SPELL[semis];
    const raw = degreeRoot(keyTonic(key.pc, key.mode), kd, ka);
    if (!MAJOR_OFFSETS.includes(semis) && (Math.abs(raw.acc) >= 2 || spellText(simplifyRoot(raw)) !== spellText(chord.root))) {
      const d = mod(LETTERS.indexOf(chord.root.letter) - LETTERS.indexOf(keyTonic(key.pc, key.mode).letter), 7);
      const acc = mod(semis - MAJOR_OFFSETS[d] + 6, 12) - 6;
      if (acc === 1 || acc === -1) deg = (acc > 0 ? '♯' : '♭') + ROMAN[d];
    }
    const numeral = MINORISH_QUALITIES.has(chord.quality) ? deg.toLowerCase() : deg;
    return numeral + (ROMAN_SUFFIX[chord.quality] || '');
  }
  // 근음만 골랐을 때 먼저 넣을 코드 종류: 키 안의 음이면 그 키의 4화음, 아니면 7 (세컨더리 도미넌트가 가장 흔하다)
  const DIATONIC = {
    major: { 0: 'maj7', 2: 'm7', 4: 'm7', 5: 'maj7', 7: '7', 9: 'm7', 11: 'm7b5' },
    minor: { 0: 'm7', 2: 'm7b5', 3: 'maj7', 5: 'm7', 7: '7', 8: 'maj7', 10: '7', 11: 'dim7' },
  };
  function diatonicQuality(rootPc, key) {
    return DIATONIC[key.mode === 'minor' ? 'minor' : 'major'][mod(rootPc - key.pc, 12)] || '7';
  }
  // 키의 음 7개 (1~7도). 마이너는 자연단음계 (3·6·7도를 내림). raw면 C♭ 같은 이름을 그대로 둔다 (글자가 7개 다 다르게)
  const MINOR_ALT = [0, 0, -1, 0, 0, -1, -1];
  function keyScale(key, raw) {
    const tonic = keyTonic(key.pc, key.mode);
    return [1, 2, 3, 4, 5, 6, 7].map((d) => {
      const sp = degreeRoot(tonic, d, key.mode === 'minor' ? MINOR_ALT[d - 1] : 0);
      return raw ? sp : simplifyRoot(sp);
    });
  }
  // 으뜸음에서 반음 거리 → 키에 맞는 음이름 (♭II ♭III ♯IV ♭VI ♭VII 식으로)
  const DEGREE_SPELL = [[1, 0], [2, -1], [2, 0], [3, -1], [3, 0], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0], [7, -1], [7, 0]];
  function spellInKey(pc, key) {
    const [deg, alt] = DEGREE_SPELL[mod(pc - key.pc, 12)];
    return simplifyRoot(degreeRoot(keyTonic(key.pc, key.mode), deg, alt));
  }
  // 새 코드의 근음 이름: 키 안 음이면 키에 맞는 이름. 키 음 사이면 키에 맞는 이름과 반대쪽 이름(D♭ ↔ C♯) 중
  // 코드톤 이름이 덜 어색한 쪽, 같으면 키에 맞는 이름 (C 키에서 D♭m7은 F♭·C♭이 생겨서 C♯m7, D♭°7은 C♯°7. D♭7·A♭maj7은 그대로)
  const AWKWARD = new Set(['Cb', 'Fb', 'E#', 'B#']);
  // 코드톤 이름의 어색함: 겹변화표 2, (doublesOnly가 아니면) E♯·B♯·C♭·F♭ 1
  function spellingCost(rootSp, quality, doublesOnly) {
    return QUALITIES[quality].tones.reduce((sum, [degree, semis]) => {
      const letter = LETTERS[(LETTERS.indexOf(rootSp.letter) + degree - 1) % 7];
      const acc = mod(pcOf(rootSp) + semis - LETTER_PC[letter] + 6, 12) - 6;
      return sum + (Math.abs(acc) >= 2 ? 2 : !doublesOnly && AWKWARD.has(letter + accText(acc, false)) ? 1 : 0);
    }, 0);
  }
  function rootSpellFor(pc, quality, key) {
    const a = spellInKey(pc, key);
    if (!a.acc || keyScale(key).some((sp) => pcOf(sp) === mod(pc, 12))) return a;
    const letter = LETTERS[mod(LETTERS.indexOf(a.letter) + (a.acc > 0 ? 1 : -1), 7)];
    const b = { letter, acc: mod(pcOf(a) - LETTER_PC[letter] + 6, 12) - 6 };
    if (Math.abs(b.acc) > 1 || AWKWARD.has(spellText(b, false))) return a;
    return spellingCost(b, quality) < spellingCost(a, quality) ? b : a;
  }

  /* ---------- 키 기준 코드 스케일 ----------
   * 키 스케일 하나를 기본으로 두고 코드에 맞게 휜다. 모드를 따로 고를 필요가 없다.
   *  - 코드톤과 글자가 같은 키 음은 코드톤으로 바꾼다. C 키의 A7 → C를 C♯으로 (A 믹솔리디안 ♭6),
   *    IVmaj7은 그대로 리디안, IV7은 리디안 도미넌트, V7 → i(마이너 키)는 하모닉 마이너가 저절로 나온다
   *    다만 블루스(진행에 I7과 IV7이 다 있다. lines.localKeys가 키에 blues를 붙인다)의 IV7은 믹솔리디안: 키의 7도를 반음 내려 휜다
   *    (F 블루스 B♭7에 E가 아니라 E♭. 블루스에서는 I7의 ♭7이 키 음처럼 쓰인다)
   *  - 코드에 적은 텐션(G7(b9)의 ♭9, E9의 9)도 그 글자의 키 음을 바꾼다. 7alt는 얼터드 스케일
   *  - 코드톤이 아닌 음은 텐션 / 어보이드(코드톤 반음 위. 도미넌트는 3도 위 11도만, sus는 3도) */
  const MODE_NAMES = {
    '0,2,4,5,7,9,11': '아이오니안', '0,2,3,5,7,9,10': '도리안', '0,1,3,5,7,8,10': '프리지안', '0,2,4,6,7,9,11': '리디안',
    '0,2,4,5,7,9,10': '믹솔리디안', '0,2,3,5,7,8,10': '에올리안', '0,1,3,5,6,8,10': '로크리안',
    '0,2,4,5,7,8,10': '믹솔리디안 ♭6', '0,1,4,5,7,8,10': '프리지안 도미넌트', '0,2,4,6,7,9,10': '리디안 도미넌트',
    '0,1,3,4,6,8,10': '얼터드', '0,2,3,5,7,9,11': '멜로딕 마이너', '0,2,3,5,7,8,11': '하모닉 마이너',
    '0,2,4,6,8,9,11': '리디안 오그먼티드', '0,1,3,5,6,9,10': '로크리안 ♮6', '0,2,3,5,6,8,10': '로크리안 ♮2',
    '0,1,3,4,6,7,9,10': '디미니시(반음-온음)', '0,2,3,5,6,8,9,11': '디미니시(온음-반음)', '0,2,4,6,8,10': '홀톤',
    '0,1,4,5,7,9,10': '믹솔리디안 ♭9', '0,1,3,4,7,9,10': '믹솔리디안 ♭9 ♯9',
  };
  const DOMINANT_QUALITIES = new Set(['7', '7b5', '7#5', '7sus4', '7alt']);
  // 코드에 적은 텐션: [도수 번호, 루트로부터 반음, 표기]. 'E9'의 9처럼 확장 숫자도 그 텐션으로 본다
  function tensionsOf(tail) {
    if (!tail) return [];
    const s = normalizeTail(tail).replace(/^(aug|\+)/, ''); // 맨 앞 +는 오그먼트 표시 (C+9의 9는 ♯9가 아니다)
    const out = [];
    const re = /([b#+-]?)(13|11|9)/g;
    let m;
    while ((m = re.exec(s))) {
      const acc = m[1] === '#' || m[1] === '+' ? 1 : m[1] === 'b' || m[1] === '-' ? -1 : 0;
      const n = m[2];
      const [deg, base] = n === '9' ? [2, 2] : n === '11' ? [4, 5] : [6, 9];
      out.push([deg, base + acc, (acc > 0 ? '#' : acc < 0 ? 'b' : '') + n]);
    }
    return out;
  }
  // 코드 종류의 기본 스케일에 코드에 적은 텐션을 반영 (F♯7(♭9)이면 9 대신 ♭9). 같은 번호(9·11·13)의 스케일 음을 적은 음으로 바꾼다
  const slotOf = (label) => { const n = Number(String(label).replace(/[^0-9]/g, '')); return n === 9 ? 2 : n === 11 ? 4 : n === 13 ? 6 : n; };
  function withWritten(scale, chord) {
    const written = tensionsOf(chord.tail);
    if (!written.length || chord.quality === '7alt') return scale;
    const chordPcs = chord.tones.map((t) => t.pc);
    const slots = new Set(written.map(([deg]) => deg));
    const tones = scale.tones.filter((t) => t.kind === 'chord' || !slots.has(slotOf(t.label)));
    written.forEach(([deg, semis, label]) => {
      const pc = mod(chord.rootPc + semis, 12);
      if (chordPcs.includes(pc) || tones.some((t) => t.pc === pc)) return;
      const spell = spellInterval(chord.root, deg, semis);
      tones.push({ pc, semis: mod(semis, 12), label, spell, name: spellText(spell), degree: pretty(label), kind: 'tension' });
    });
    tones.sort((a, b) => a.semis - b.semis);
    return Object.assign({}, scale, { tones, name: MODE_NAMES[tones.map((t) => t.semis).join(',')] || scale.name });
  }
  // 키를 코드에 맞게 휘는 단계. 바꾼 키 음 목록(changes)이 짧을수록 키에 가까운 코드
  function keyChordScale(chord, key) {
    if (!key) return Object.assign(withWritten(chordScale(chord), chord), { changes: [], keyName: '' });
    if (chord.quality === '7alt') return Object.assign(chordScale(chord), { id: 'alt', changes: [], keyName: keyName(key) });
    // 멀고 가까움은 코드톤 때문에 바꾼 키 음만 센다 (적은 텐션 B7(♯9)의 ♯9 때문에 먼 코드가 되지 않게)
    const far = (sc) => sc.chordChanges;
    const bluesIV = !!key.blues && key.mode !== 'minor' && DOMINANT_QUALITIES.has(chord.quality) && chord.rootPc === mod(key.pc + 5, 12);
    let best = bendKey(chord, key, bluesIV);
    // 키 음을 2개 넘게 바꿔야 하면 같은 으뜸음의 반대 조에서 빌려 온 코드일 수 있다 (C 키의 Fm7·A♭7 → C 마이너)
    if (far(best) >= 2) {
      const other = bendKey(chord, { pc: key.pc, mode: key.mode === 'minor' ? 'major' : 'minor' });
      if (far(other) < far(best)) best = Object.assign(other, { borrowed: true });
    }
    // 그래도 3개 넘게 바꿔야 하는 먼 코드는 코드 종류의 기본 스케일로
    if (far(best) >= 3) return Object.assign(withWritten(chordScale(chord), chord), { id: 'chord', changes: [], keyName: keyName(key), far: true });
    return best;
  }
  function bendKey(chord, key, flat7 = false) {
    // flat7: 키의 7도를 반음 내린 스케일에서 휜다 (블루스의 IV7 → 믹솔리디안)
    const keyNotes = keyScale(key, true).map((sp, i) => (flat7 && i === 6 ? { letter: sp.letter, acc: sp.acc - 1 } : sp));
    // 코드 루트를 키에 맞는 글자로 (G♭ 키의 IV는 B 대신 C♭) → 코드톤·키 음의 글자가 한 줄로 맞는다
    const i = keyNotes.findIndex((sp) => pcOf(sp) === chord.rootPc);
    const root = i >= 0 ? keyNotes[i] : chord.root;
    const at = (deg, semis) => {
      const letter = LETTERS[(LETTERS.indexOf(root.letter) + deg - 1) % 7];
      return { letter, acc: mod(chord.rootPc + semis - LETTER_PC[letter] + 6, 12) - 6 };
    };
    const slots = new Map(keyNotes.map((sp) => [sp.letter, [{ sp, kind: 'key' }]]));
    const changes = [];
    let chordChanges = 0; // 코드톤 때문에 바꾼 키 음 수 (적은 텐션 때문에 바꾼 건 빼고)
    const put = (sp, entry) => {
      const list = slots.get(sp.letter);
      if (list.some((x) => pcOf(x.sp) === pcOf(sp))) { // 이미 같은 음: 코드톤이면 표시만 바꾼다
        const same = list.find((x) => pcOf(x.sp) === pcOf(sp));
        if (same.kind === 'key') Object.assign(same, entry, { sp: same.sp });
        return;
      }
      if (list.length === 1 && list[0].kind === 'key') {
        changes.push({ from: spellText(simplify(list[0].sp)), to: spellText(simplify(sp)) });
        if (entry.kind === 'chord') chordChanges++;
        slots.set(sp.letter, [Object.assign({ sp }, entry)]);
      } else {
        list.push(Object.assign({ sp }, entry)); // ♭9와 ♯9처럼 한 글자에 둘
      }
    };
    QUALITIES[chord.quality].tones.forEach(([deg, semis, label, role]) => put(at(deg, semis), { kind: 'chord', label, role }));
    tensionsOf(chord.tail).forEach(([deg, semis, label]) => put(at(deg, semis), { kind: 'written', label }));

    const chordPcs = chord.tones.map((t) => t.pc);
    const dominant = DOMINANT_QUALITIES.has(chord.quality);
    const notes = [];
    const entries = [];
    slots.forEach((list) => list.forEach((x) => entries.push(x)));
    entries.filter((x) => x.kind !== 'key').concat(entries.filter((x) => x.kind === 'key')).forEach((x) => {
      const pc = pcOf(x.sp);
      if (notes.some((n) => n.pc === pc)) return;
      const semis = mod(pc - chord.rootPc, 12);
      let kind = x.kind === 'chord' ? 'chord' : 'tension';
      if (x.kind === 'key') {
        const sus = chord.quality === '7sus4' || chord.quality === 'sus4' || chord.quality === 'sus2';
        const avoid = sus ? semis === 4 // sus의 장3도
          : dominant ? semis === 5      // 도미넌트는 3도 반음 위 11도만
            : chordPcs.some((c) => mod(pc - c, 12) === 1); // 그 밖엔 코드톤 반음 위
        if (avoid) kind = 'scale';
      }
      let label = x.label;
      if (!label) { // 루트 기준 도수 이름: 2·4·6도는 9·11·13
        const ld = mod(LETTERS.indexOf(x.sp.letter) - LETTERS.indexOf(root.letter), 7);
        const acc = semis - MAJOR_OFFSETS[ld];
        const num = { 0: '1', 1: '9', 2: '3', 3: '11', 4: '5', 5: '13', 6: '7' }[ld];
        label = (acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc)) + num;
      }
      const spell = simplify(x.sp);
      notes.push({
        pc, semis, label, spell, name: spellText(spell), degree: pretty(label), kind,
        role: x.role, guide: x.role === 'third' || x.role === 'seventh',
      });
    });
    notes.sort((a, b) => a.semis - b.semis);
    const sig = notes.map((n) => n.semis).join(',');
    return { id: 'key', name: MODE_NAMES[sig] || '키에 맞춘 스케일', rootName: spellText(chord.root), keyName: keyName(key), changes, chordChanges, tones: notes };
  }

  /* ---------- 탐구: 멜로디 음 하나를 다음 코드의 무엇으로 들을까 ----------
   * 멜로디 음을 정하면 그 음이 1·3·5·7도나 텐션(9·11·13)이 되는 코드들을 찾는다.
   * 분류: 키 안 → 세컨더리(V7/x·vii°7/x) → 빌려온 코드 → 트라이톤 대리 → 그 밖 */
  const GUIDE_FORMS = [
    ['maj7', '3도', 4], ['maj7', '7도', 11], ['7', '3도', 4], ['7', '♭7도', 10], ['m7', '♭3도', 3], ['m7', '♭7도', 10],
    ['m7b5', '♭3도', 3], ['m7b5', '♭7도', 10], ['dim7', '♭3도', 3], ['dim7', '♭♭7도', 9],
  ];
  // 음 하나가 맡을 수 있는 자리. 줄(row)마다 같은 번호의 변화형을 함께 둔다 (3도 줄에 3·♭3, 9 줄에 9·♭9·♯9)
  const TONE_ROWS = [
    { id: '1', name: '1도', tension: false }, { id: '3', name: '3도', tension: false },
    { id: '5', name: '5도', tension: false }, { id: '7', name: '7도', tension: false },
    { id: '9', name: '9', tension: true }, { id: '11', name: '11', tension: true }, { id: '13', name: '13', tension: true },
  ];
  // [줄, 표기, 도수 번호(글자 세기), 루트에서 반음, 코드 종류, 코드에 적을 꼬리]
  // 텐션은 코드 기호에 적는다(Fmaj7(9)). 그러면 키 기준 스케일도 그 음으로 휘고, 연습 화면에도 그대로 보인다
  const TONE_FORMS = [
    ['1', 'R', 1, 0, 'maj7'], ['1', 'R', 1, 0, 'm7'], ['1', 'R', 1, 0, '7'], ['1', 'R', 1, 0, 'm7b5'], ['1', 'R', 1, 0, 'dim7'],
    ['3', '3', 3, 4, 'maj7'], ['3', '3', 3, 4, '7'], ['3', 'b3', 3, 3, 'm7'], ['3', 'b3', 3, 3, 'm7b5'], ['3', 'b3', 3, 3, 'dim7'],
    ['5', '5', 5, 7, 'maj7'], ['5', '5', 5, 7, 'm7'], ['5', '5', 5, 7, '7'], ['5', 'b5', 5, 6, 'm7b5'], ['5', 'b5', 5, 6, 'dim7'],
    ['7', '7', 7, 11, 'maj7'], ['7', 'b7', 7, 10, '7'], ['7', 'b7', 7, 10, 'm7'], ['7', 'b7', 7, 10, 'm7b5'], ['7', 'bb7', 7, 9, 'dim7'],
    ['9', '9', 2, 2, 'maj7', 'maj7(9)'], ['9', '9', 2, 2, 'm7', 'm7(9)'], ['9', '9', 2, 2, '7', '7(9)'],
    ['9', 'b9', 2, 1, '7', '7(b9)'], ['9', '#9', 2, 3, '7', '7(#9)'],
    ['11', '11', 4, 5, 'm7', 'm7(11)'], ['11', '11', 4, 5, 'm7b5', 'm7b5(11)'], ['11', '4', 4, 5, '7sus4'],
    ['11', '#11', 4, 6, 'maj7', 'maj7(#11)'], ['11', '#11', 4, 6, '7', '7(#11)'],
    ['13', '13', 6, 9, '7', '7(13)'], ['13', '6', 6, 9, '6'], ['13', '6', 6, 9, 'm6'], ['13', 'b13', 6, 8, '7', '7(b13)'],
  ];
  const CATEGORY = {
    diatonic: { order: 0, name: '키 안의 코드', short: '키 안' },
    secondary: { order: 1, name: '세컨더리 (V7/x · vii°7/x)', short: '세컨더리' },
    borrowed: { order: 2, name: '빌려온 코드 (같은 으뜸음 반대 조)', short: '빌려온 코드' },
    subV: { order: 3, name: '트라이톤 대리', short: '트라이톤 대리' },
    other: { order: 4, name: '멀리 간 코드', short: '먼 코드' },
  };
  // 키 안 음: 메이저는 메이저 스케일, 마이너는 자연단음계 + 이끎음(V7·vii°7)
  function keyPcSet(key) {
    const s = new Set(keyScale(key).map(pcOf));
    if (key.mode === 'minor') s.add(mod(key.pc + 11, 12));
    return s;
  }
  // 키 안 3화음의 종류에 맞게 도수 대소문자 (C 키 D → ii, F → IV)
  function degreeLabel(pc, key) {
    const off = mod(pc - key.pc, 12);
    const minorTriads = key.mode === 'minor' ? [0, 2, 5, 7] : [2, 4, 9, 11];
    const deg = DEGREE_BY_SEMIS[off];
    return minorTriads.includes(off) ? deg.toLowerCase() : deg;
  }
  function chordCategory(chord, key) {
    const inKey = keyPcSet(key);
    const pcs = chord.tones.map((t) => t.pc);
    // 마이너 키의 이끎음(A 마이너의 G♯)은 그 음을 이끎음으로 쓰는 코드에서만 키 안:
    // V7·V(5도 위), vii°7·viiø7·vii°(이끎음 위), i(maj7), III+·IIImaj7♯5 (하모닉 마이너). Dm7♭5의 A♭은 같은 소리여도 키 밖
    // (글자로 가리면 이름을 줄인 코드 — G♯ 마이너 D♯7의 F𝄪→G, C♯ 마이너 B♯°7→C°7 — 가 틀린다)
    const lead = key.mode === 'minor' ? mod(key.pc + 11, 12) : null;
    const rel = mod(chord.rootPc - key.pc, 12);
    const leadOk = lead == null || (rel === 7 && ['7', 'maj', '7sus4'].includes(chord.quality))
      || (rel === 11 && ['dim7', 'm7b5', 'dim'].includes(chord.quality))
      || (rel === 0 && chord.quality === 'mMaj7') || (rel === 3 && ['maj7#5', 'aug'].includes(chord.quality));
    const fits = (t) => inKey.has(t.pc) && (t.pc !== lead || leadOk);
    if (chord.tones.every(fits)) return { id: 'diatonic' };
    const roots = keyScale(key).map(pcOf);
    const dimRoot = mod(key.pc + (key.mode === 'minor' ? 2 : 11), 12); // 키 안 3화음이 디미니시인 도수(메이저 vii°, 마이너 ii°)로는 풀지 않는다
    if (chord.quality === '7') {
      const to = roots.find((r) => r !== dimRoot && mod(chord.rootPc - r, 12) === 7);
      if (to != null) return { id: 'secondary', label: `V7/${degreeLabel(to, key)}` };
    }
    if (chord.quality === 'dim7') { // 반음 위 키 코드로 풀리는 이끎음 디미니시 (C♯°7 → Dm7)
      const to = roots.find((r) => r !== dimRoot && mod(r - chord.rootPc, 12) === 1);
      if (to != null) return { id: 'secondary', label: to === key.pc ? 'vii°7' : `vii°7/${degreeLabel(to, key)}` };
    }
    // 빌려온 코드가 트라이톤 대리보다 먼저 (C 키의 B♭7은 subV7/vi보다 ♭VII7 백도어로 읽는다)
    const other = keyPcSet({ pc: key.pc, mode: key.mode === 'minor' ? 'major' : 'minor' });
    if (pcs.every((pc) => other.has(pc))) return { id: 'borrowed' };
    if (chord.quality === '7') {
      const down = roots.find((r) => mod(chord.rootPc - r, 12) === 1);
      if (down != null) return { id: 'subV', label: `subV7/${degreeLabel(down, key)}` };
    }
    return { id: 'other' };
  }
  // 후보 하나: 분류·도수, 지금 코드(from)와의 공통음 수, 근음이 5도 아래로 가는지, from과 같은 코드인지
  function candidate(chord, key, from, extra) {
    const cat = chordCategory(chord, key);
    const fromPcs = from ? from.tones.map((t) => t.pc) : [];
    return Object.assign({
      chord, roman: romanOf(chord, key), category: cat.id, categoryName: CATEGORY[cat.id].name, relation: cat.label || '',
      common: chord.tones.filter((t) => fromPcs.includes(t.pc)).length,
      fifthDown: !!from && mod(from.rootPc - chord.rootPc, 12) === 7,
      same: !!from && from.rootPc === chord.rootPc && from.quality === chord.quality,
    }, extra);
  }
  // 트라이톤 대리는 ♭ 이름으로 (C7의 대리는 F♯7이 아니라 G♭7: 반음 아래 F로 풀린다)
  function flatIfSubV(chord, key) {
    if (chord.root.acc <= 0 || chordCategory(chord, key).id !== 'subV') return chord;
    const letter = LETTERS[mod(LETTERS.indexOf(chord.root.letter) + 1, 7)];
    const root = { letter, acc: mod(chord.rootPc - LETTER_PC[letter] + 6, 12) - 6 };
    return makeChord(root, chord.quality, chord.tail ? { tail: chord.tail } : {});
  }
  // 분류 순서 → 같은 코드는 뒤로 → 근음 5도 아래로 → 공통음 많은 → 키 으뜸음에서 가까운 근음
  const byFit = (key) => (a, b) => CATEGORY[a.category].order - CATEGORY[b.category].order
    || (a.same - b.same) || (b.fifthDown - a.fifthDown) || (b.common - a.common)
    || (mod(a.chord.rootPc - key.pc, 12) - mod(b.chord.rootPc - key.pc, 12));
  // pc를 가이드톤(3도·7도)으로 쓰는 코드들 (from과 같은 코드는 뺀다)
  function chordsWithGuideTone(pc, key, from) {
    const out = GUIDE_FORMS.map(([quality, role, semis]) => candidate(flatIfSubV(makeChord(rootSpellFor(mod(pc - semis, 12), quality, key), quality), key), key, from, { role }))
      .filter((c) => !c.same);
    out.sort(byFit(key));
    return out;
  }
  /* pc를 1·3·5·7도나 텐션으로 쓰는 코드들 (TONE_FORMS 하나에 하나). 줄 순서 → byFit
   * row 줄 id, label 표기(ascii), degree 화면 표기, noteSpell·noteName 그 코드에서 이 음의 이름(G♯ → A♭처럼 바뀔 수 있다),
   * tension 코드톤이 아닌 텐션인지. from과 같은 코드도 남긴다(same: 같은 코드로 한 마디 더) */
  function chordsWithTone(pc, key, from) {
    pc = mod(pc, 12);
    const rowOrder = TONE_ROWS.map((r) => r.id);
    const out = TONE_FORMS.map(([row, label, num, semis, quality, tail]) => {
      const chord = flatIfSubV(makeChord(rootSpellFor(mod(pc - semis, 12), quality, key), quality, tail ? { tail } : {}), key);
      const spell = simplifyRoot(spellInterval(chord.root, num, semis)); // A7의 ♯9 B♯ → C처럼 어색한 이름은 쉬운 이름으로
      return candidate(chord, key, from, {
        row, label, degree: pretty(label), noteSpell: spell, noteName: spellText(spell),
        tension: !chord.tones.some((t) => t.pc === pc),
        guide: chord.tones.some((t) => t.pc === pc && t.guide),
      });
    });
    const fit = byFit(key);
    out.sort((a, b) => rowOrder.indexOf(a.row) - rowOrder.indexOf(b.row) || fit(a, b));
    return out;
  }

  /* 멜로디 음 하나가 이 코드에서 무엇인지 (탐구에서 만든 멜로디를 목표음으로 쓸 때)
   * 코드톤이면 그 코드톤, 아니면 키 기준 스케일의 도수(텐션·어보이드), 스케일에도 없으면 반음 거리로 (kind 'out') */
  const OUT_DEGREE = [[1, 'R'], [2, 'b9'], [2, '9'], [2, '#9'], [3, '3'], [4, '11'], [4, '#11'], [5, '5'], [6, 'b13'], [6, '13'], [7, 'b7'], [7, '7']];
  function toneOf(chord, pc, key) {
    pc = mod(pc, 12);
    const ct = chord.tones.find((t) => t.pc === pc);
    if (ct) return Object.assign({}, ct, { kind: 'chord' });
    const semis = mod(pc - chord.rootPc, 12);
    const sc = keyChordScale(chord, key).tones.find((t) => t.pc === pc);
    let label = OUT_DEGREE[semis][1];
    let spell = spellInterval(chord.root, OUT_DEGREE[semis][0], semis);
    let kind = 'out';
    if (sc) ({ label, spell, kind } = sc);
    return {
      pc, semis, label, spell, name: spellText(spell), degree: pretty(label),
      role: 'tension', guide: false, kind, intervalName: INTERVAL_NAMES[label] || '',
    };
  }
  // 음이름 글('C#', 'Eb', 'F♯') → { letter, acc }. 못 읽으면 null
  function readNote(text) {
    const m = /^([A-Ga-g])([#b♯♭]{0,2})$/.exec(String(text).trim());
    if (!m) return null;
    let acc = 0;
    for (const ch of m[2]) acc += ch === '#' || ch === '♯' ? 1 : -1;
    return { letter: m[1].toUpperCase(), acc };
  }

  TT.theory = {
    LETTERS, LETTER_PC, MAJOR_KEY_NAMES, MINOR_KEY_NAMES, QUALITIES, PRESETS, BEAT_SPLIT, SCALES, DEGREE_BY_SEMIS,
    mod, pcOf, spellText, pretty, simplify, simplifyRoot, makeChord, parseQuality, readQuality, parseChord, readChord,
    splitTokens, parseProgression, buildPreset, progressionText, barText, keyTonic, keyName, degreeRoot, keyScale,
    transposeSpell, transposeRoot, transposeChord, transposeText, romanOf, diatonicQuality, chordScale,
    spellInKey, rootSpellFor, keyChordScale, tensionsOf, chordsWithGuideTone, chordsWithTone, chordCategory, CATEGORY,
    TONE_ROWS, TONE_FORMS, toneOf, readNote, flatIfSubV,
  };
})(typeof window !== 'undefined' ? window : globalThis);
