/* 진행 메이커: 버튼 한 번에 진행 · 키 · 빠르기 · 드럼을 돌려 곡을 하나 만들어 준다 (docs/roadmap.md §11)
 * 사용자 (12-12): "곡도 key도 리듬도 선택하기 귀찮다 … 습관으로 문장만들듯 코드진행 메이커는 최소 진행들의 모음을 잘 조합해서 곡을 만들어주는거지"
 *   "복잡성 0이면 1,4,5? … 토닉 서브도미넌트 도미넌트 이거중에 하나만 선택하고 단계마다 쭉 하면 마지막 단계에서는 별의별 코드에 장난을 다 쳐놓는거지"
 * 짓는 차례:
 *   1) 뼈대: 마디마다 기능(T 토닉 · S 서브도미넌트 · D 도미넌트) 하나. 4마디 틀(PHRASES)을 이어 8 · 16마디.
 *   2) 0단계: T = I, S = IV, D = V (마이너는 i · iv · V) 3화음.
 *   3) 단계를 올릴 때마다 앞 단계 위에 장난을 하나씩 더 얹는다 (1 키 안 4화음 · ii–V, 2 세컨더리, 3 대리 · 빌린 코드, 4 장난 가득).
 * 코드는 C 메이저 / A 마이너에서 짓고 (r: 으뜸음에서 반음, q: 코드 종류) 마지막에 고른 키로 옮긴다.
 * 화면 없음. 앱은 make()가 준 글(text) · 키 · 그루브로 곡을 연다. */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;

  const LEVELS = Object.freeze([
    { id: 0, name: '뼈대', hint: 'I · IV · V 3화음만 (마이너는 i · iv · V)' },
    { id: 1, name: '키 안', hint: '+ 키 안의 4화음 · ii–V · vi · iii' },
    { id: 2, name: '세컨더리', hint: '+ 세컨더리 도미넌트와 그 앞의 ii' },
    { id: 3, name: '대리', hint: '+ 트라이톤 대리 · 빌린 코드 (iv · ♭VII7 · ♭VI) · 가끔 모달 인터체인지가 뼈대인 4마디 (♭VI ♭VII I · 도리안 IV …)' },
    { id: 4, name: '장난', hint: '+ 모달 뼈대 더 자주 · 도미넌트 사슬 · 대리 ii–V · 경과 °7 · alt · 태드 대머런 턴어라운드' },
  ]);

  // 4마디 틀: 마디마다 기능. first: 곡 첫 틀로 쓸 수 있다 (T로 시작) · last: 곡 끝 틀 (끝에서 T로 돌아온다)
  const PHRASES = [
    { f: 'TTSD', first: 1 }, { f: 'TSTD', first: 1 }, { f: 'TSDT', first: 1, last: 1 }, { f: 'TTDD', first: 1 },
    { f: 'TSSD', first: 1 }, { f: 'TDTD', first: 1 }, { f: 'TTST', first: 1, last: 1 },
    { f: 'SSTT', mid: 1 }, { f: 'STSD', mid: 1 }, { f: 'SDTT', last: 1 }, { f: 'SSDT', last: 1 }, { f: 'TSDD', mid: 1 },
  ];

  // C 메이저 / A 마이너 이름 (옮기기 전). 옮길 때 키에 맞는 이름으로 다시 적힌다
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SUFFIX = { maj: '', m: 'm', dim: 'dim', maj7: 'maj7', m7: 'm7', '7': '7', m7b5: 'm7b5', dim7: 'dim7', '6': '6', m6: 'm6', '7alt': '7alt' };
  const DOMS = new Set(['7', '7alt']);

  // 키 안 코드 (r: 으뜸음에서 반음): 메이저 · 마이너 (마이너의 V는 화성 단음계라 V7)
  const DIA = {
    major: { 0: 'maj7', 2: 'm7', 4: 'm7', 5: 'maj7', 7: '7', 9: 'm7', 11: 'm7b5' },
    minor: { 0: 'm7', 2: 'm7b5', 3: 'maj7', 5: 'm7', 7: '7', 8: 'maj7', 10: '7' },
  };
  const TRIAD = { maj7: 'maj', '7': 'maj', m7: 'm', m7b5: 'dim', m6: 'm', '6': 'maj' };

  const pick = (rng, a) => a[Math.floor(rng() * a.length) % a.length];
  const ch = (r, q, b = 4) => ({ r: mod(r, 12), q, b });

  // ---------- 1) 뼈대 ----------
  function skeleton(rng, bars) {
    const n = Math.max(1, Math.round(bars / 4));
    const out = [];
    let prev = null;
    for (let i = 0; i < n; i++) {
      const first = i === 0;
      const last = i === n - 1 && n > 1;
      let pool = PHRASES.filter((p) => (first ? p.first : last ? p.last : p.first || p.mid));
      if (n === 1) pool = PHRASES.filter((p) => p.first && p.last);
      pool = pool.filter((p) => p !== prev || pool.length === 1); // 같은 틀을 연달아 쓰지 않는다
      prev = pick(rng, pool);
      out.push(...prev.f.split(''));
    }
    return out;
  }

  // ---------- 2) 0단계: 기능 → I · IV · V 3화음 ----------
  function realize(fns, mode) {
    const minor = mode === 'minor';
    const R = { T: 0, S: 5, D: 7 };
    return fns.map((f) => {
      const r = R[f];
      const q = minor ? (f === 'D' ? 'maj' : 'm') : 'maj';
      return [Object.assign(ch(r, q), { fn: f })];
    });
  }

  // 마디 bi의 칸 j 다음 코드 (끝이면 첫 마디로: 곡은 돌아간다)
  function nextOf(bars, bi, j) {
    if (j + 1 < bars[bi].length) return bars[bi][j + 1];
    return bars[(bi + 1) % bars.length][0];
  }
  const split = (c, a, bq) => [Object.assign({}, c, { b: 2 }), Object.assign({}, a, { b: 2, fn: a.fn || c.fn })];
  const resolvesTo = (c, t) => mod(c.r - 7, 12) === t.r; // c가 t의 5도 위 (V → I)
  // 앞 마디 끝 코드가 이 마디 첫 코드로 풀리는 도미넌트인가 (그러면 이 마디를 통째로 바꾸지 않는다: V/x가 홀로 남는다)
  const fed = (bars, bi) => {
    const p = bars[mod(bi - 1, bars.length)];
    const c = p[p.length - 1];
    const t = bars[bi][0];
    return DOMS.has(c.q) && (resolvesTo(c, t) || mod(c.r - t.r, 12) === 1);
  };

  // ---------- 3) 단계마다 얹는 장난 ----------
  // 1단계: 4화음 · 같은 기능 안에서 바꿔 치기 (T: I · vi · iii, S: IV · ii) · D 마디 앞을 ii–V로 · 끝 마디 턴어라운드
  function level1(bars, mode, rng) {
    const minor = mode === 'minor';
    const dia = DIA[mode];
    const n = bars.length;
    bars.forEach((bar, bi) => {
      const c = bar[0];
      const edge = bi === 0 || bi === n - 1;
      if (c.fn === 'T' && !edge && rng() < 0.35) c.r = minor ? pick(rng, [3, 8]) : rng() < 0.7 ? 9 : 4;
      else if (c.fn === 'S' && rng() < 0.5) c.r = 2;
      c.q = minor && c.r === 0 ? pick(rng, ['m7', 'm6']) : dia[c.r];
    });
    bars.forEach((bar, bi) => {
      const c = bar[0];
      const prev = bars[bi - 1];
      // D 마디 앞이 T면 D 마디를 ii–V로 나눈다 (S가 없어도 ii가 나온다)
      if (c.fn === 'D' && bar.length === 1 && prev && prev[0].fn === 'T' && rng() < 0.45) {
        bars[bi] = split(ch(2, dia[2]), c);
      }
    });
    // 끝 마디가 T면 반은 턴어라운드 (I → V7 또는 ii–V로 첫 마디에 돌아간다)
    const last = bars[n - 1];
    if (last.length === 1 && last[0].fn === 'T' && rng() < 0.6) {
      bars[n - 1] = rng() < 0.5 ? split(last[0], ch(7, '7')) : [ch(2, dia[2], 2), ch(7, '7', 2)];
      bars[n - 1].forEach((x) => { x.fn = x.fn || (x.r === 7 ? 'D' : 'S'); });
    }
  }

  // 2단계: 세컨더리 도미넌트 (가는 코드의 5도 위 7) · 때로 그 앞에 ii (ii–V/x) · I–VI7–ii–V
  function level2(bars, mode, rng, amt = 0.5) {
    const n = bars.length;
    // 끝에서부터 거꾸로: 앞 마디를 바꾸면 그 마디의 첫 코드가 다음 차례의 목표가 되어 V/x가 홀로 남지 않는다
    for (let bi = n - 1; bi >= 1; bi--) {
      const t = bars[bi][0];
      if (t.r === 0 || DOMS.has(t.q) || t.q === 'dim7' || t.q === 'm7b5') continue; // 으뜸 화음 앞은 원래 V가 있다
      const p = bars[bi - 1];
      const pl = p[p.length - 1];
      if (p.length !== 1 || (DOMS.has(pl.q) && resolvesTo(pl, t))) continue; // 이미 그 코드의 V
      if (rng() > amt) continue;
      const v = Object.assign(ch(t.r + 7, '7'), { fn: 'X', sec: 1 });
      const ii = Object.assign(ch(t.r + 2, t.q === 'maj7' || t.q === 'maj' ? 'm7' : 'm7b5'), { fn: 'X', sec: 1 });
      const keepFirst = bi - 1 === 0; // 곡의 첫 마디는 으뜸 화음으로 시작한다
      const same = p[0].r === t.r || p[0].fn === t.fn; // 앞 마디가 그 코드와 같은 기능이면 마디째 바꿔도 뼈대가 안 흔들린다
      if (keepFirst || rng() < 0.6) bars[bi - 1] = split(p[0], v); // 앞 마디의 뒤 반을 V/x로
      else if (same || rng() < 0.5) bars[bi - 1] = split(ii, v); // 마디째 ii–V/x
      else bars[bi - 1] = [Object.assign({}, v, { b: 4 })]; // 마디째 V/x
    }
    // I – vi – ii – V의 vi는 VI7로
    for (let bi = 0; bi < n; bi++) {
      bars[bi].forEach((c, j) => {
        const nx = nextOf(bars, bi, j);
        if (mode === 'major' && c.r === 9 && c.q === 'm7' && nx.r === 2 && rng() < 0.6) { c.q = '7'; c.sec = 1; }
      });
    }
  }

  // 3단계: 트라이톤 대리 (반음 아래로 풀리는 ♭II7) · 빌린 코드 (IV → iv, ♭VII7 → I 뒷문, 마이너의 ♭VI · ♭II)
  function level3(bars, mode, rng) {
    const n = bars.length;
    for (let bi = 0; bi < n; bi++) {
      bars[bi].forEach((c, j) => {
        const nx = nextOf(bars, bi, j);
        if (!c.lock && c.q === '7' && resolvesTo(c, nx) && rng() < 0.4) { c.r = mod(c.r + 6, 12); c.sub = 1; }
      });
    }
    if (mode === 'major') {
      for (let bi = 0; bi < n; bi++) {
        const bar = bars[bi];
        const nx = bars[(bi + 1) % n][0];
        if (bar.length === 1 && bar[0].r === 5 && nx.r === 0 && rng() < 0.6) {
          bars[bi] = rng() < 0.5 ? split(bar[0], Object.assign(ch(5, 'm6'), { bor: 1 })) : split(bar[0], Object.assign(ch(10, '7'), { bor: 1 }));
        } else if (bar.length === 1 && bar[0].fn === 'S' && nx.r === 0 && !fed(bars, bi) && rng() < 0.25) {
          bars[bi] = [Object.assign(ch(10, '7'), { fn: 'S', bor: 1 })];
        }
      }
    } else {
      for (let bi = 0; bi < n; bi++) {
        const bar = bars[bi];
        const nx = bars[(bi + 1) % n][0];
        if (bar.length === 1 && bar[0].fn === 'S' && nx.fn === 'D' && !fed(bars, bi) && rng() < 0.4) bar[0] = Object.assign(ch(rng() < 0.5 ? 8 : 1, 'maj7'), { fn: 'S', bor: 1 });
      }
    }
  }

  // 4단계: 장난 가득
  function level4(bars, mode, rng) {
    const n = bars.length;
    // ① 도미넌트 사슬: 5도 아래로 이어지는 m7 → 7 (iii–vi–ii–V가 III7–VI7–II7–V7로)
    for (let bi = 0; bi < n; bi++) {
      bars[bi].forEach((c, j) => {
        const nx = nextOf(bars, bi, j);
        if (!c.lock && c.q === 'm7' && resolvesTo(c, nx) && (DOMS.has(nx.q) || nx.q === 'm7') && rng() < 0.5) { c.q = '7'; c.chain = 1; }
      });
    }
    // ② 경과 °7: I 다음에 ii가 오면 I 마디 뒤 반을 ♯I°7
    for (let bi = 0; bi < n; bi++) {
      const bar = bars[bi];
      const nx = bars[(bi + 1) % n][0];
      if (bar.length === 1 && !bar[0].lock && bar[0].r === 0 && nx.r === 2 && rng() < 0.6) bars[bi] = split(bar[0], Object.assign(ch(1, 'dim7'), { pass: 1 }));
    }
    // ③ 대리 ii–V: 다음 마디가 m7이면 T 마디를 그 코드의 반음 위 7(대리 V)과 그 ii로 (Dm7 앞의 B♭m7 E♭7: 반음 위에서 미끄러져 들어온다)
    for (let bi = 0; bi < n - 1; bi++) {
      const bar = bars[bi];
      const nx = bars[bi + 1][0];
      if (bar.length === 1 && !bar[0].lock && bar[0].fn === 'T' && bi > 0 && !fed(bars, bi) && nx.q === 'm7' && rng() < 0.3) {
        bars[bi] = [Object.assign(ch(nx.r + 8, 'm7', 2), { slip: 1 }), Object.assign(ch(nx.r + 1, '7', 2), { slip: 1 })];
      }
    }
    // ④ alt: 으뜸 화음으로 가는 V7의 반은 7alt
    for (let bi = 0; bi < n; bi++) {
      bars[bi].forEach((c, j) => {
        const nx = nextOf(bars, bi, j);
        if (!c.lock && !c.bor && c.q === '7' && nx.r === 0 && rng() < 0.5) c.q = '7alt'; // 빌린 ♭VII7(뒷문)은 그대로
      });
    }
  }

  // 4단계 끝 두 마디: 가끔 태드 대머런 턴어라운드 (I ♭III7 | ♭VI7 ♭II7 → I). 세컨더리보다 먼저 깔고 잠가서 다른 장난이 덮지 않게
  function tadd(bars) {
    const n = bars.length;
    const L = (r, q) => Object.assign(ch(r, q, 2), { tadd: 1, lock: 1, fn: 'X' });
    bars[n - 2] = [Object.assign(L(0, 'maj7'), { fn: 'T' }), L(3, '7')];
    bars[n - 1] = [L(8, '7'), L(1, '7')];
  }

  // 3단계부터: 모달 인터체인지가 뼈대인 4마디 (사용자, 12-12: "특정단계부터는 모달인터체인지가 뼈대인 진행이 나올수도있는거야 완전 진짜 재밌게")
  //  [r, q] 마디마다 하나. 모두 으뜸 화음으로 시작한다. tag: 어디서 빌렸나 (머릿속 이름)
  const MODAL = {
    major: [
      { tag: '에올리안 맺음', b: [[0, 'maj7'], [8, 'maj7'], [10, '7'], [0, 'maj7']] }, // I ♭VI ♭VII I
      { tag: '믹솔리디안', b: [[0, 'maj7'], [10, 'maj7'], [5, 'maj7'], [0, 'maj7']] }, // I ♭VII IV I
      { tag: '마이너 iv', b: [[0, 'maj7'], [3, 'maj7'], [5, 'maj7'], [5, 'm6']] }, // I ♭III IV iv
      { tag: '뒷문', b: [[0, 'maj7'], [5, 'm7'], [10, '7'], [0, 'maj7']] }, // I iv ♭VII7 I
      { tag: '마이너 ii–V', b: [[0, 'maj7'], [0, 'maj7'], [2, 'm7b5'], [7, '7']] }, // I I iiø V7 (이어서 I)
      { tag: '프리지안 ♭II', b: [[0, 'maj7'], [8, 'maj7'], [1, 'maj7'], [0, 'maj7']] }, // I ♭VI ♭II I
      { tag: '믹솔리디안 v', b: [[0, 'maj7'], [7, 'm7'], [5, 'maj7'], [0, 'maj7']] }, // I v IV I
    ],
    minor: [
      { tag: '도리안 IV', b: [[0, 'm7'], [5, '7'], [0, 'm7'], [5, '7']] }, // i IV7 i IV7
      { tag: '프리지안 ♭II', b: [[0, 'm7'], [1, 'maj7'], [0, 'm7'], [1, 'maj7']] }, // i ♭II i ♭II
      { tag: '에올리안', b: [[0, 'm7'], [8, 'maj7'], [10, '7'], [0, 'm7']] }, // i ♭VI ♭VII i
      { tag: '자연 단음계 v', b: [[0, 'm7'], [5, 'm7'], [7, 'm7'], [0, 'm7']] }, // i iv v i
      { tag: '피카르디', b: [[0, 'm7'], [5, 'm7'], [7, '7'], [0, 'maj7']] }, // i iv V7 I (끝만 밝게)
    ],
  };
  // 곡 몇에 하나(chance)는 4마디 틀 한두 개를 모달 뼈대로 갈아 끼운다 (3단계 열에 넷 · 4단계 열에 일곱쯤). 끝 틀은 으뜸으로 돌아오는 것만
  function modal(bars, mode, rng, chance) {
    const n = bars.length;
    const tags = [];
    if (rng() > chance) return tags;
    const starts = [];
    for (let s0 = 0; s0 + 4 <= n; s0 += 4) starts.push(s0);
    const one = pick(rng, starts);
    for (const s0 of starts) {
      if (s0 !== one && rng() > 0.3) continue;
      const last = s0 + 4 === n;
      const pool = MODAL[mode].filter((m) => !last || m.b[3][0] === 0 || m.b[3][1] === '7');
      const m = pick(rng, pool);
      m.b.forEach(([r, q], i) => { bars[s0 + i] = [Object.assign(ch(r, q), { fn: i === 0 ? 'T' : 'M', bor: r !== 0 && !DIA[mode][r] ? 1 : r !== 0 && DIA[mode][r] !== q ? 1 : 0, modal: 1 })]; });
      tags.push(m.tag);
    }
    return tags;
  }

  // 3화음으로 (0단계) · 4화음으로 (1단계부터)
  function finishQualities(bars, level) {
    if (level > 0) return;
    bars.forEach((bar) => bar.forEach((c) => { c.q = TRIAD[c.q] || c.q; }));
  }

  // 코드 하나 → 글 (C 메이저 / A 마이너 이름)
  const symOf = (c, mode) => NAMES[mod((mode === 'minor' ? 9 : 0) + c.r, 12)] + SUFFIX[c.q];
  function textOf(bars, mode) {
    return '| ' + bars.map((bar) => bar.map((c) => symOf(c, mode)).join(' ')).join(' | ') + ' |';
  }

  // ---------- 키 · 빠르기 · 드럼 ----------
  // 키는 열두 키 다 (사용자, 12-12: "키는 올랜덤으로 골라도 돼")
  const ALL_KEYS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const DRUMS = [
    ['rock8', 'ballad', 'shuffle', 'bossa'], // 0단계: 3화음이라 팝 · 록 느낌
    ['swing', 'bossa', 'two', 'ballad', 'rock8'],
    ['swing', 'bossa', 'two', 'ballad'],
    ['swing', 'bossa', 'two'],
    ['swing', 'bossa', 'two'],
  ];

  /* 진행 하나를 돌린다
   *  level 0~4 · bars 8 | 16 (null이면 고른다) · mode 'major' | 'minor' (null이면 고른다: 마이너는 넷에 하나)
   *  → { text, key: { pc, mode }, bpm, drumPattern, level, bars, name, fns } */
  function make({ level = 1, bars = null, mode = null, rng = Math.random, keyPc = null } = {}) {
    level = Math.max(0, Math.min(4, Math.round(level)));
    const nBars = bars === 8 || bars === 16 ? bars : rng() < 0.5 ? 8 : 16;
    const md = mode === 'major' || mode === 'minor' ? mode : rng() < 0.25 ? 'minor' : 'major';
    const fns = skeleton(rng, nBars);
    const B = realize(fns, md);
    if (level >= 1) level1(B, md, rng);
    else finishQualities(B, level);
    const modals = level >= 3 ? modal(B, md, rng, level >= 4 ? 0.7 : 0.4) : [];
    if (level >= 4 && md === 'major' && nBars >= 8 && rng() < 0.35) tadd(B);
    if (level >= 2) level2(B, md, rng);
    if (level >= 3) level3(B, md, rng);
    if (level >= 4) level4(B, md, rng);
    const src = textOf(B, md);
    const pc = keyPc != null ? mod(keyPc, 12) : pick(rng, ALL_KEYS);
    const key = { pc, mode: md };
    const from = { pc: md === 'minor' ? 9 : 0, mode: md };
    const text = TH().transposeText(src, from, key) || src;
    const drumPattern = pick(rng, DRUMS[level]);
    const lo = drumPattern === 'ballad' ? 64 : drumPattern === 'bossa' ? 110 : 84;
    const hi = drumPattern === 'ballad' ? 84 : drumPattern === 'bossa' ? 140 : 140;
    const bpm = Math.round(lo + rng() * (hi - lo));
    const name = `${LEVELS[level].name} ${TH().keyName(key)} ${nBars}마디`;
    return { text, key, bpm, drumPattern, level, bars: nBars, name, fns: fns.join(''), src, raw: B, modals };
  }

  TT.progmaker = { LEVELS, PHRASES, make, textOf, skeleton };
})(typeof window !== 'undefined' ? window : globalThis);
