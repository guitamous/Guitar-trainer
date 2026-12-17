/* 새 잼 파트너 '코드톤 친구' (12-17, docs/lines.md · 레시피 책 docs/lines-book-v0.md 5장).
 * 사용자 (12-17): "그래서 사실 시작으로는 잼 파트너가 진짜 코드톤만 잘치는 친구여도 괜찮아" · "처음에 낱말들이 적고, 특히 뼈대가 되는 낱말만 하더라도 근본부터 잡고가자"
 * 지금 엔진(jam.js) 옆에 따로 둔다: 주문서 [엔진: 지금 | 코드톤 친구]. 앱이 부르는 꼴(notesAt · ahead · prepare · rewind · replace · log · phrase)은 jam.js와 같다.
 *  ① 숨 뼈대: 말 길이 · 쉼을 초로 (빠르기 띠마다 실제 연주자 가운데값, js/frienddata.js) · 문단 끝에 긴 숨 · 4마디 묶음 4째 마디는 쉬어 못갖춘으로 · 짧은 말 뒤에는 받는 말
 *  ② 리듬 사슬: 다음 박 무늬 = P(무늬 | 빠르기 띠, 앞 박 묶음), 말 첫 박 · 끝 박은 따로 (실제에서 센 표)
 *  ③ 착지 먼저 (2판): 박 머리 착지(코드 종류마다 코드톤 확률)를 먼저 정하고, 착지 사이는 실제 연주자들이 쓰는 길(낱말 차례)로 채운다
 *  ④ 3판 (12-17 밤): 판 따르기 (리듬 단계 · 음역 올림 · 밴드가 같이 들어오는 1박 · 스톱 타임 브레이크) · 말 끝맺음 (도착 코드 · 문단 끝은 으뜸음 · 끝 음 텐션) ·
 *     말의 높낮이 모양 (내려오기 · 활 · 올라가기) · 새 낱말 셋 (둘러싸기 착지 · 3-5-7-9 · 1-b7-5) · 첫 바퀴 테마 (jam.js에 맡김) */
(function (root) {
  const TT = (root.TT = root.TT || {});
  const TPB = 12;
  const BAR = TPB * 4;
  const LO = 50;
  const HI = 79;
  const mod = (a, n) => ((a % n) + n) % n;
  const BANDS = [[90, 'slow'], [130, 'medium'], [170, 'medium-up'], [230, 'fast'], [1e9, 'up']];
  const bandOf = (bpm) => BANDS.find(([lim]) => bpm < lim)[1];
  // 아래 손 숫자들은 표(js/frienddata.js의 pct · landW · endW · endPara · color · encK · sparse · jump)가 없을 때만 쓴다 (12-17 저녁부터 묶음마다 도구가 뽑음)
  // 박 머리 코드톤 확률 (레시피 책 A2)
  const P_CT = { maj: 0.68, min: 0.53, dom: 0.52, hdim: 0.48, sus: 0.38, dim: 0.35, aug: 0.5 };
  // 착지 도수 무게 (근음에서 반음, 레시피 책 C2: 착지의 도수)
  const LAND_W = { dom: { 0: 29, 7: 25, 10: 23, 4: 22 }, min: { 3: 28, 0: 27, 7: 27, 10: 16, 9: 14, 11: 10 }, maj: { 7: 26, 4: 23, 0: 22, 9: 14, 11: 14 } };
  // 말 끝 음 (레시피 책 C3: 1도 35 · 5도 27 · 3도 12 · b7 11, 실제 말 끝의 18%는 9 · 11도 같은 텐션) · 문단 끝 말은 으뜸음 쪽으로 (실제 29 ↔ 22%)
  const END_W = { 0: 33, 7: 25, 3: 12, 4: 12, 10: 10, 11: 7, 9: 6, 2: 9, 5: 7, 1: 4, 8: 5, 6: 2 };
  const END_PARA = { 0: 55, 7: 22, 3: 9, 4: 9, 10: 5, 11: 4, 9: 4, 2: 3 };
  // 텐션 (재는 자 tools/lines/canon.py TENSION과 같게, 근음에서 반음): T 낱말 = 코드톤 건너뛰기를 텐션까지 쌓아 올린 것 (레시피 책 4-F R2)
  const TENS = { maj: [2, 6, 5], dom: [2, 9, 5], min: [2, 5, 9], hdim: [2, 5, 8], dim: [2, 5, 8, 11], sus: [2, 9, 4], aug: [2, 6] };
  // 판의 리듬 단계 (at().rhythm.R, arrange.js rhythmPath): 0 2분 · 1 4분 · 2 8분(실제 표 그대로) · 3 8 · 16분 · 4 16분 → 박 무늬 묶음마다 무게
  const LV_W = [{ '-': 3, Q: 2, E: 0.35, T: 0.1, S: 0.1 }, { '-': 1.3, Q: 2.5, E: 0.75, T: 0.2, S: 0.2 }, null, { '-': 0.8, Q: 0.85, E: 1, T: 1.2, S: 1.4 }, { '-': 0.6, Q: 0.7, E: 0.9, T: 1.2, S: 2.2 }];
  // 새 낱말 (레시피 책 4-F): 도미넌트 한 번에 4 ~ 6%쯤 (5장 9단계: 아르페지오 · 1-b7-5 각각 3%쯤이 되게, 걸 수 있는 자리가 도미넌트 일곱 번에 한 번꼴이라 그만큼 자주) · 둘러싸기는 사이 음이 둘 넘는 착지에만 걸 수 있어 그만큼 더 자주
  const P_ARP = 0.25;
  const P_B7 = 0.2;
  const ENC_K = 1.6;
  // 성긴 말의 긴 음 (12-17 저녁): 박 앞으로 당기기 · 텐션에 걸기 (실제 성긴 말의 박 머리 · 코드톤 몫에 맞춤)
  const P_SPARSE_PUSH = 0.4;
  const P_SPARSE_TEN = 0.6;

  function famOf(chord) {
    const q = chord.quality || '';
    if (q === 'm7b5') return 'hdim';
    if (q.startsWith('dim')) return 'dim';
    if (q.includes('sus')) return 'sus';
    if (q.startsWith('m') && !q.startsWith('maj')) return 'min';
    if (q === '7#5' || q === 'aug') return 'aug';
    if (q.startsWith('7') || q === '9' || q === '13') return 'dom';
    return 'maj';
  }
  function rngOf(seed) {
    const r = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.get = () => seed;
    r.set = (s) => { seed = s; };
    return r;
  }
  const pickW = (rng, obj) => { const ks = Object.keys(obj); let tot = 0; ks.forEach((k) => { tot += obj[k]; }); let x = rng() * tot; for (const k of ks) { x -= obj[k]; if (x < 0) return k; } return ks[ks.length - 1]; };
  const pickL = (rng, list) => { let tot = 0; list.forEach((it) => { tot += it[1]; }); let x = rng() * tot; for (const it of list) { x -= it[1]; if (x < 0) return it[0]; } return list[list.length - 1][0]; };
  const lognorm = (rng, med, sigma) => { const u = Math.max(1e-6, rng()); const v = rng(); return med * Math.exp(sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); };
  const groupOf = (cell) => (!cell.length ? '-' : cell.length === 1 && cell[0] === 0 ? 'Q' : cell.some((p) => p === 4 || p === 8) ? 'T' : cell.some((p) => p === 3 || p === 9) ? 'S' : 'E');
  const tilt = (list, L) => { const w = LV_W[L]; return w ? list.map(([cell, p]) => [cell, p * (w[groupOf(cell)] || 1)]) : list; };

  function create(opts) {
    const { at, bpm, cycle } = opts;
    // 묶음 (12-17 저녁, tools/lines/groups.py): 기본은 코드에 달라붙는 연주(inside, 코드톤 몫 위 3분의 1) · opts.group = 'all'이면 나누지 않은 전체
    //  사용자: "일단은 달라붙는 연주로 기초를 잡아야 맞는지 틀린지 좀 들을것같기도?" — 엔진의 숫자도 다 그 묶음에서 (friend_tables.py extras)
    const D0 = TT.friendData;
    const D = (opts.group && D0.groups && D0.groups[opts.group]) || D0;
    const PCT = D.pct || P_CT;
    const LANDW = D.landW || LAND_W;
    const ENDW = D.endW || END_W;
    const ENDP = D.endPara || END_PARA;
    const COLOR = D.color || { major: 0.45, chain: 0.35, minor: 1, minor9: 0.35 };
    const ENCK = D.encK || ENC_K;
    const SP_PUSH = D.sparse ? D.sparse.push : P_SPARSE_PUSH;
    const SP_TEN = D.sparse ? D.sparse.ten : P_SPARSE_TEN;
    const JUMP = D.jump || null;
    const JUMP_UP = D.jumpUp || 0.5;
    /* 우주 끄기 (12-17 밤, 기본 켬 · opts.space = true면 예전처럼): 뼈대부터 잡으려고 멀리 나가는 것을 막는다.
     *  사용자: "스윙에서의 반음 정도는 경과음으로 얼렁얼렁 지나가잖아 근데 비밥은 엄청난 노트로 우주를 열심히 왔다갔다하는것같애 / 꼭 스케일안에 음만 써야한다는건 절대 아닌데 진짜 뼈대부터 잘 잡아보자"
     *  ① 도미넌트 얼터드 색 없음 (믹솔리디안 · 단조로 풀리는 V는 그 단조의 b9 · b13만) ② 바깥으로 뛰는 낱말(O) 없음 ③ 코드톤 밖으로 나가면 늦어도 두 음 안에 코드톤으로 돌아온다.
     *  지나가는 음 · 반음 접근 · 텐션(9 · 11 · 13)은 그대로 (그것까지 없애면 아르페지오 연습곡이 된다) */
    const SPACE = !!opts.space;
    const FL = TT.flowData || null;
    const TH = TT.theory;
    const JAM = TT.jam;
    const rng = rngOf(opts.seed != null ? opts.seed : (Math.random() * 1e9) | 0);
    const st = { free: (opts.from || 0) * TPB, queue: [], log: [], id: 0, last: null, center: 62, para: 0, paraTarget: 8, prevShortS: false, prevLenB: 0, prevPhrase: null, hand: null, longNext: false };
    /* 첫 바퀴 테마 (3판): 스탠더드면 첫 바퀴는 지금 엔진(jam.js)이 곡의 멜로디를 그대로 치고, 첫 바퀴 마지막 마디부터 친구가 이어 받는다
     * (jam.js도 첫 바퀴 마지막 마디는 솔로로 들어가는 자리로 비워 둔다). 친구의 말 번호는 테마 말과 겹치지 않게 100000부터 */
    const HEAD = opts.theme && opts.head != null && JAM && opts.head - BAR > st.free ? opts.head - BAR : null;
    const J = HEAD != null ? JAM.create({ at, from: opts.from || 0, bpm, cycle, theme: opts.theme, head: opts.head, dials: opts.dials || null, home: opts.home || null }) : null;
    if (J) { st.free = HEAD; st.id = 100000; }
    st.start = st.free; // 솔로를 시작한 틱 (흐름: 첫머리는 성기게)
    // 텐션 양념 (레시피 책 C1): 도미넌트는 어디로 가느냐로 색을 정한다 — 코드 한 번마다 같은 색 (난수 대신 코드가 시작한 박으로 정해 되감아도 같다)
    //  단조로 풀림: b9 · b13 (+ 셋에 하나 #9) / 장조로 풀림: 45%는 얼터드(b9 #9 #11 b13) · 나머지 믹솔리디안 / 도미넌트 사슬: 35% 얼터드
    //  실제 음의 몫: V→I 얼터드 20 · 자연 텐션 19% · V→i 얼터드 28 · 자연 11%
    const seed0 = (opts.seed != null ? opts.seed : 1) % 9973;
    const hash = (x) => { const v = Math.sin((x + 1) * 12.9898 + seed0 * 78.233) * 43758.5453; return v - Math.floor(v); };
    const SETS = { alt: new Set([0, 1, 3, 4, 6, 8, 10]), minorDom: new Set([0, 1, 4, 5, 7, 8, 10]), minorDom9: new Set([0, 1, 3, 4, 5, 7, 8, 10]) };
    const colorCache = new Map();
    function colorAt(beat) {
      if (colorCache.has(beat)) return colorCache.get(beat);
      const x = at(beat);
      let col = null;
      if (x && x.chord && famOf(x.chord) === 'dom') {
        const sym = x.chord.symbol;
        let s0 = beat;
        while (s0 > beat - 16 && at(s0 - 1).chord.symbol === sym) s0--;
        let e0 = beat;
        while (e0 < beat + 16 && at(e0 + 1).chord.symbol === sym) e0++;
        const nx = at(e0 + 1).chord;
        const d = mod(nx.rootPc - x.chord.rootPc, 12);
        const nf = famOf(nx);
        const h = hash(s0);
        if (d === 5 || d === 11) {
          if (nf === 'min' || nf === 'hdim') col = hash(s0 + 7777) < COLOR.minor ? (SPACE && h < COLOR.minor9 ? 'minorDom9' : 'minorDom') : null;
          else if (nf === 'maj') col = SPACE && h < COLOR.major ? 'alt' : null;
          else if (nf === 'dom') col = SPACE && h < COLOR.chain ? 'alt' : null;
        }
      }
      if (colorCache.size > 512) colorCache.clear();
      colorCache.set(beat, col);
      return col;
    }
    const chordAt = (beat) => { const x = at(beat); const col = colorAt(beat); return col ? Object.assign({}, x, { color: col }) : x; };
    const inScale = (c, m) => { if (c.color) return SETS[c.color].has(mod(m - c.chord.rootPc, 12)); const t = TH.toneOf(c.chord, mod(m, 12), c.key); return !!t && t.kind !== 'out'; }; // 색을 정한 도미넌트는 그 색의 음계로
    const isCT = (c, m) => { const s = mod(m - c.chord.rootPc, 12); if (c.chord.tones.some((t) => t.pc === mod(m, 12))) return true; const f = famOf(c.chord); return (f === 'maj' && (s === 9 || s === 11)) || (c.chord.quality === 'm' && s === 10); }; // 재는 자와 같게: 장 계열은 6 · 7도, 단3화음은 b7도 코드톤
    const isTen = (c, m) => { if (isCT(c, m)) return false; const s = mod(m - c.chord.rootPc, 12); return c.color ? SETS[c.color].has(s) : (TENS[famOf(c.chord)] || []).includes(s); }; // 색을 정한 도미넌트는 그 색의 음
    // 판 · 밴드 소식 (at()이 실어 온다: 연주자 모드의 판 arrange.js barAt)
    const stopAt = (b) => { const x = at(b); return !!(x && x.stop); };
    const landAt = (b) => { const x = at(b); return !!(x && x.land) && !stopAt(b); };
    const levelAt = (b) => { const x = at(b); return x && x.rhythm && x.rhythm.R != null ? x.rhythm.R : 2; };
    const liftAt = (b) => { const x = at(b); return x && x.lift ? Math.max(-3, Math.min(4, x.lift)) : 0; };
    // 도착 코드: 도미넌트가 5도 아래 · 반음 아래로 풀려 온 장 · 단 코드의 첫 박
    function isArrival(beat) {
      const c = at(beat).chord;
      const p = at(beat - 1).chord;
      if (!c || !p || c.symbol === p.symbol || famOf(p) !== 'dom') return false;
      const d = mod(c.rootPc - p.rootPc, 12);
      const f = famOf(c);
      return (d === 5 || d === 11) && (f === 'maj' || f === 'min');
    }
    // 이 박의 도미넌트가 풀려 가는 코드 (5도 아래 · 반음 아래), 머무는 도미넌트면 null
    function resolvesTo(beat) {
      const x = at(beat).chord;
      let e0 = beat;
      while (e0 < beat + 16 && at(e0 + 1).chord.symbol === x.symbol) e0++;
      const nx = at(e0 + 1).chord;
      const d = mod(nx.rootPc - x.rootPc, 12);
      return d === 5 || d === 11 ? nx : null;
    }
    const clampM = (m) => { while (m < LO) m += 12; while (m > HI) m -= 12; return m; };
    function landing(c, prev, dirUp, end, near) {
      const fam = famOf(c.chord);
      const W = end ? ENDW : (LANDW[fam] || null);
      let best = null;
      let bw = -1;
      for (let m = LO; m <= HI; m++) {
        if (!isCT(c, m)) continue;
        const semis = mod(m - c.chord.rootPc, 12);
        let w = W ? (W[semis] != null ? W[semis] : 4) : 10;
        if (prev != null) {
          const d = m - prev;
          const ad = Math.abs(d);
          if (near) w *= Math.exp(-ad / 4) * (ad === 0 ? 0.4 : 1); // 새 말 첫 음: 앞 말 끝 가까이 (실제 가운데 4반음, 같은 음 13%)
          else w *= ad === 0 ? 0.35 : ad <= 2 ? 0.8 : ad <= 7 ? 1.3 : Math.exp(-(ad - 7) / 3);
          if (d !== 0) w *= (d > 0) === dirUp ? 1.6 : 0.6;
        } else {
          w *= Math.exp(-Math.abs(m - st.center) / 4);
        }
        w *= 0.7 + 0.6 * rng();
        if (w > bw) { bw = w; best = m; }
      }
      return best != null ? best : clampM(prev != null ? prev : st.center);
    }
    function stepTo(c, prev, up, wantOut, noCT) {
      for (const s of [1, 2]) {
        const m = prev + (up ? s : -s);
        if (m < LO || m > HI) continue;
        if (noCT && isCT(c, m)) continue;
        if (wantOut ? !inScale(c, m) : inScale(c, m)) return m;
      }
      return null;
    }
    function skipTo(c, prev, up, ctOnly, noCT) {
      for (let s = 3; s <= 9; s++) {
        const m = prev + (up ? s : -s);
        if (m < LO || m > HI) continue;
        if (noCT && isCT(c, m)) continue;
        if (ctOnly ? isCT(c, m) : inScale(c, m)) return m;
      }
      return null;
    }
    function tenSkip(c, prev, up) { // T: 3반음 넘게 건너 텐션으로
      for (let s = 3; s <= 9; s++) { const m = prev + (up ? s : -s); if (m >= LO && m <= HI && isTen(c, m)) return m; }
      return null;
    }
    // 2판: 길(낱말 차례)을 실제 음으로. 끝 낱말은 착지 (L- = 위에서 · L+ = 아래에서 가장 가까운 코드톤, L0 = 같은 음)
    function nearestCT(c, prev, up) {
      for (let s = 1; s <= 7; s++) { const m = prev + (up ? s : -s); if (m >= LO && m <= HI && isCT(c, m)) return m; }
      return null;
    }
    const snapCT = (c, m, up) => { if (isCT(c, m)) return m; const a = nearestCT(c, m, up); const b = nearestCT(c, m, !up); if (a == null) return b != null ? b : m; if (b == null) return a; return Math.abs(a - m) <= Math.abs(b - m) ? a : b; };
    const LAND_DIST = (d) => (d <= 2 ? 0.42 : d <= 4 ? 0.38 : d <= 7 ? 0.14 : 0.06); // 착지로 들어가는 걸음: 한 칸 · 3도가 대부분, 크게 뛰어 앉기는 가끔 (실제 접근: 걸음 29 · 코드톤 건너 26 · 뜀 6%)
    function landCT(c, prev, up) {
      const cand = [];
      for (let s = 1; s <= 9; s++) { const m = prev + (up ? s : -s); if (m >= LO && m <= HI && isCT(c, m)) cand.push([m, LAND_DIST(s)]); }
      return cand.length ? pickL(rng, cand) : null;
    }
    // 말 끝 음 (3판): 코드톤 + 텐션 가운데 끝 음 표의 무게 × 들어가는 걸음 (가까이 · 가던 쪽으로)
    function landEnd(c, prev, up, W) {
      const fam = famOf(c.chord);
      const cand = [];
      for (let s = -9; s <= 9; s++) {
        const m = prev + s;
        if (m < LO || m > HI || (!isCT(c, m) && !isTen(c, m))) continue;
        const semis = mod(m - c.chord.rootPc, 12);
        let w = W[semis] || 0;
        if (fam === 'maj' && semis === 5) w = 0; // 장 코드의 4도는 피하는 음
        if (fam === 'dom' && semis === 5) w *= 0.4;
        if (!w) continue;
        w *= s === 0 ? 0.25 : LAND_DIST(Math.abs(s));
        if (s !== 0) w *= (s > 0) === up ? 1.3 : 0.8;
        cand.push([m, w]);
      }
      return cand.length ? pickL(rng, cand) : (landCT(c, prev, up) || landCT(c, prev, !up) || prev);
    }
    function realize(toks, p0, a, ctx, cb) {
      const out = [];
      let prev = p0;
      for (let j = 0; j < toks.length; j++) {
        const t = toks[j];
        const typ = t[0];
        const d = t.slice(1);
        const up = d === '+';
        const last = j === toks.length - 1;
        const c = last ? cb : ctx[a + 1 + j].c;
        let m = null;
        const onb = !last && ctx[a + 1 + j].on; // 박 머리에 오는 길 가운데 음은 코드톤이 아니다 (실제 낱말: 박 머리 코드톤 = 착지)
        if (last) m = d === '0' ? (isCT(c, prev) ? prev : null) : landCT(c, prev, up);
        else if (typ === 'S' || typ === 'R') m = stepTo(c, prev, up, false, onb);
        else if (typ === 'C') { const x = prev + (up ? 1 : -1); m = x >= LO && x <= HI && !(onb && isCT(c, x)) ? x : null; }
        else if (typ === 'A') m = onb ? null : skipTo(c, prev, up, true);
        else if (typ === 'T') m = tenSkip(c, prev, up);
        else if (typ === 'O' && !SPACE) return null; // 우주 끄기: 바깥으로 뛰는 길은 안 쓴다
        else if (typ === 'O') { for (let s = 3; s <= 6 && m == null; s++) { const x = prev + (up ? s : -s); if (x >= LO && x <= HI && !inScale(c, x)) m = x; } }
        else if (typ === 'H') m = prev;
        if (m == null) return null;
        out.push(m);
        prev = m;
      }
      return out;
    }
    // 사이 음이 많은 긴 길: 계획한 높이 쪽으로 스케일 걸음(가끔 반음 · 코드톤 · 텐션 건너뛰기)으로 가다 가장 가까운 코드톤에 앉는다
    //  3판: 반음을 줄이고 건너뛰기를 늘림 (실제와 견주니 반음 37 ↔ 28% · 3도 16 ↔ 26%)
    function longFill(p0, a, b, ctx, cb, goal) {
      const out = [];
      let prev = p0;
      for (let i = a + 1; i < b; i++) {
        const c = ctx[i].c;
        const up = Math.abs(goal - prev) <= 1 ? rng() < 0.5 : goal > prev;
        const onb = ctx[i].on;
        const k = pickW(rng, onb ? { S: 0.8, C: 0.2 } : { S: 0.58, C: 0.12, A: 0.22, T: 0.08 });
        let m = k === 'S' ? stepTo(c, prev, up, false, onb) : k === 'C' ? (prev + (up ? 1 : -1)) : k === 'T' ? tenSkip(c, prev, up) : skipTo(c, prev, up, true);
        if (m != null && onb && isCT(c, m)) m = stepTo(c, prev, up, false, true);
        if (m == null || m < LO || m > HI) m = stepTo(c, prev, !up, false, onb);
        if (m == null) m = prev;
        out.push(m);
        prev = m;
      }
      const up = goal >= prev;
      out.push(landCT(cb, prev, up) || landCT(cb, prev, !up) || prev);
      return out;
    }
    const H0bias = (m) => (m > st.center + 6 ? -1 : m < st.center - 6 ? 1 : 0); // 첫 음이 너무 높거나 낮으면 계획을 가운데 쪽으로
    // 리듬: 시작 틱부터 nBeats박의 음 자리 (틱) — 리듬 사슬 표. o.endOn: 끝 박은 박 머리 한 음 (밴드와 같이 앉기) · o.startOn: 첫 박 머리부터 · o.lvl: 리듬 단계를 정해서
    // 흐름 (12-17 밤, tools/lines/flow.py → js/flowdata.js): 솔로 첫머리는 성기게 (첫 1 ~ 2마디 0.69 · 3 ~ 4마디 0.85배) · 8마디(블루스는 12마디) 안 자리마다 빽빽함 (8마디: 첫 마디 0.91 → 여섯째 1.12 → 마지막 0.94) ·
    //  드럼 필인 마디는 비켜 주기 (편곡 MIDI 36곡: 0.86배)
    const barIn = (beat) => Math.floor((cycle ? mod(beat, cycle) : beat) / 4); // 곡(재생 창) 안 몇째 마디
    function flowAt(beat) {
      if (!FL) return 1;
      let f = 1;
      const sb = Math.floor((beat * TPB - st.start) / BAR);
      if (sb >= 0 && sb < 4 && FL.opening) f *= FL.opening[sb < 2 ? 0 : 1];
      const bi = barIn(beat);
      f *= cycle === 48 && FL.blues12 ? FL.blues12[bi % 12] : FL.phase8[bi % 8];
      const x = at(beat);
      if (x && x.fill && FL.fill) f *= FL.fill;
      return f;
    }
    const tiltF = (list, f) => (Math.abs(f - 1) < 0.01 ? list : list.map(([cell, p]) => [cell, p * Math.pow(f, (cell.length - 1.5) * 1.5)])); // 빽빽함 f배: 음이 많은 무늬 쪽으로 (f < 1이면 빈 박 · 4분 쪽으로)
    function rhythm(startTick, nBeats, band, o) {
      o = o || {};
      const R = D.rhythm[band];
      const b0 = Math.floor(startTick / TPB);
      const ticks = [];
      let prevG = null;
      for (let k = 0; k < nBeats; k++) {
        const beat = b0 + k;
        const L = o.lvl != null ? o.lvl : levelAt(beat);
        const fl = o.lvl != null ? 1 : flowAt(beat); // 브레이크는 흐름 대신 한 단 빽빽하게
        let cell;
        if (k === nBeats - 1 && o.endOn) cell = [0];
        else if (k === 0) { const F = o.startOn ? D.first[band].filter(([c]) => c.length && c[0] === 0) : D.first[band]; cell = F.length ? pickL(rng, tiltF(tilt(F, L), fl)) : [0]; }
        else if (k === nBeats - 1) cell = pickL(rng, D.last[band]);
        else cell = pickL(rng, tiltF(tilt(R[prevG] && R[prevG].length ? R[prevG] : R.E, L), fl));
        if (k === nBeats - 1 && !cell.length) cell = [0];
        cell.forEach((p) => { const t = beat * TPB + p; if (t >= startTick) ticks.push(t); });
        prevG = groupOf(cell);
      }
      return ticks;
    }
    function planNext() {
      const snap = { free: st.free, last: st.last, center: st.center, para: st.para, paraTarget: st.paraTarget, prevShortS: st.prevShortS, prevLenB: st.prevLenB, prevPhrase: st.prevPhrase, hand: st.hand, longNext: st.longNext, seed: rng.get() };
      const B = bpm();
      const spb = 60 / B;
      const band = bandOf(B);
      const br = D.breath[band];
      const rules = [];
      const afterLong = st.longNext; // 긴 숨 뒤 새 문단의 첫 말
      const paraLast = st.para + 1 >= st.paraTarget; // 문단 끝 말
      // ① 쉼 (초): 보통 쉼 · 문단 끝이면 긴 숨 · 긴 말 뒤 1.15배 · 0.3초 안에는 안 들어간다
      let rest = Math.max(0.35, Math.min(4, lognorm(rng, (br.ogap_med || br.gap_med + 0.3) * 0.95, 0.32)));
      if (afterLong) rest *= 2.3; // 문단 끝: 긴 숨 (보통 쉼의 2.5배쯤)
      if (st.prevLenB >= 12) rest *= 1.15;
      const first = st.log.length === 0 && !J;
      let startTick = first ? st.free : Math.round(st.free + (rest / spb) * TPB);
      const minTick = first ? st.free : Math.round(st.free + (0.3 / spb) * TPB);
      // 판 · 밴드 (3판): 스톱 타임이면 밴드가 '빵' 친 바로 뒤부터 몰아쳐 밴드가 돌아오는 1박에 앉는다 (jam.js와 같은 뜻, 사용자 12-16: "엥? 브레이크 왜걸어? 하는 느낌으로 아예 몇마디 가만히 있던적있어")
      let brk = null;
      let startOn = false;
      {
        const fb = Math.floor(st.free / TPB);
        const sb = Math.floor(startTick / TPB);
        for (let b = fb; b <= sb + 1; b++) if (stopAt(b)) { let s0 = b; while (s0 > b - 16 && stopAt(s0 - 1)) s0--; let e0 = b; while (e0 < b + 16 && stopAt(e0)) e0++; brk = { s: s0, e: e0 }; break; }
        if (brk) { startTick = Math.max(minTick, brk.s * TPB + 6); rules.push({ id: '스톱 타임 브레이크' }); }
        else {
          // 밴드가 같이 들어오는 1박 (장면 · 구간이 바뀌는 자리)이 한 마디 안쪽에 있으면 거기서 같이 들어간다
          for (let b = sb; b * TPB - startTick <= BAR; b++) if (b * TPB >= startTick && landAt(b)) { if (rng() < 0.75) { startTick = b * TPB; startOn = true; rules.push({ id: '밴드와 같이 들어가기' }); } break; }
          // 숨 자리: 8마디 안 4째 · 8째 마디(블루스는 4 · 8 · 12째) 앞쪽에 걸리면 가끔 그 마디 3박까지 쉬고 못갖춘으로 (1박 반 넘게 밀지는 않는다)
          //  실제 숨 박 몫: 8마디의 8째 24 · 4 · 5째 19 · 2 · 6째 12% (flow.py)
          const bar = Math.floor(startTick / BAR);
          const bi8 = barIn(Math.floor(startTick / TPB));
          const pDelay = cycle === 48 ? ({ 3: 0.2, 7: 0.2, 11: 0.4 })[bi8 % 12] : ({ 3: 0.25, 7: 0.4 })[bi8 % 8];
          if (!startOn && !first && pDelay && mod(startTick, BAR) >= TPB / 2 && mod(startTick, BAR) < 2 * TPB && rng() < pDelay) startTick = bar * BAR + 2 * TPB;
        }
      }
      // ② 말 길이 (초): 짧은 말은 무리 짓고, 문단 끝 말 · 새 문단 첫 말은 조금 길게
      let lenS = Math.max(0.6, Math.min(8, lognorm(rng, br.len_med, 0.5)));
      if (st.prevShortS && rng() < 0.45) lenS = 0.6 + rng() * 1.4;
      if (paraLast) lenS *= 1.1;
      if (afterLong) lenS *= 1.1;
      const b0 = Math.floor(startTick / TPB);
      let nBeats = Math.max(1, Math.round((lenS * 1.15) / spb)); // 끝 박이 한 음이라 말이 조금 짧아지는 만큼
      let endOn = false;
      if (brk) { nBeats = Math.max(1, brk.e - b0 + 1); endOn = true; } // 브레이크는 밴드가 돌아오는 1박까지
      else {
        const e0 = b0 + nBeats - 1;
        let done = false;
        for (let b = b0 + 1; b <= e0 + 2 && !done; b++) {
          if (stopAt(b) && !stopAt(b - 1)) { nBeats = b - b0 + 1; endOn = true; done = true; rules.push({ id: '스톱 1박에 같이 앉기' }); } // 스톱 마디의 1박 (밴드가 '빵')
          else if (landAt(b)) { if (rng() < 0.5) { nBeats = b - b0 + 1; endOn = true; rules.push({ id: '밴드와 같이 앉기' }); } done = true; } // 밴드가 같이 들어오는 1박
        }
        // 말 끝은 도착 코드에: 풀리는 도미넌트에서 끝나려던 말은 30%(문단 끝 말 55%) 도착 코드의 앞 세 박 안까지 끌고 간다
        //  (실제 말 끝: 도착 코드에서 박 100개당 8.7 · 8.3번, 풀리는 V에서는 5.5 · 6.5번 — 2판 친구는 거꾸로 V에서 9.3 · 10.7번)
        if (!done) for (const d of [0, 1, 2, 3]) { if (isArrival(e0 + d)) { if (d && rng() < (paraLast ? 0.55 : 0.3)) { nBeats += d + Number(pickW(rng, { 0: 0.4, 1: 0.35, 2: 0.25 })); rules.push({ id: '도착 코드에서 맺기' }); } break; } }
      }
      const lvl = brk ? Math.max(3, levelAt(b0)) : null; // 브레이크는 한 단 빽빽하게 (8 · 16분)
      // 받는 말: 앞 말이 짧았으면 29%는 앞 말의 리듬 · 모양을 옮겨 친다 (새 문단 첫 말 · 밴드와 맞추는 말은 새로)
      const answer = !brk && !startOn && !endOn && !afterLong && !!st.prevPhrase && rng() < (st.prevShortS ? 0.29 : 0.11); // 실제 말 시작의 19%가 앞 말을 받는다
      let ticks;
      if (answer) {
        const P = st.prevPhrase;
        const t0 = P.ticks[0];
        const off = mod(t0, TPB);
        const sb = Math.ceil((startTick - off) / TPB) * TPB + off;
        ticks = P.ticks.map((t) => t - t0 + sb);
      } else {
        ticks = rhythm(startTick, nBeats, band, { endOn, startOn, lvl });
      }
      if (!ticks.length) ticks = [Math.ceil(startTick / TPB) * TPB];
      // ③ 음 높이 (2판): 착지(가는 곳)를 먼저 정하고, 착지 사이는 실제 연주자들이 쓰는 길로 채운다
      //  사용자 (1판을 듣고): "그냥 중구난방인것같은데?" · "뭔말을 하고싶은거야? 같은 느낌이었어" → 한 음씩 앞으로만 고르던 것을 목적지가 있는 줄로
      if (afterLong) st.center = Math.min(66, st.center + 2); // 긴 숨 뒤 새 문단은 조금 높게 연다
      const cenBase = st.center;
      const lift = liftAt(b0); // 판의 음역 올림 (꼭대기로 갈수록 가운데를 올린다)
      st.center = cenBase + lift;
      const n = ticks.length;
      let endShort = false;
      const ctx = ticks.map((tick) => { const beat = Math.floor(tick / TPB); return { beat, on: mod(tick, TPB) === 0, c: chordAt(beat) }; });
      const pitches = new Array(n).fill(null);
      const words = new Array(n).fill(null);
      const shift = answer ? (rng() < 0.5 ? 1 : -1) * (2 + Math.floor(rng() * 2)) : 0;
      if (answer) { // 받는 말: 앞 말의 모양을 2 ~ 3반음 옮겨 (박 머리는 그 코드의 가장 가까운 코드톤으로 다시 앉힌다)
        const P0 = st.prevPhrase;
        pitches[0] = landing(ctx[0].c, clampM(P0.first + shift), shift > 0, false, true);
        words[0] = 'L';
        for (let i = 1; i < n; i++) {
          const iv = P0.ivs[i - 1] != null ? P0.ivs[i - 1] : 0;
          let m = clampM(pitches[i - 1] + iv);
          if (ctx[i].on && !isCT(ctx[i].c, m)) m = i === n - 1 ? landEnd(ctx[i].c, pitches[i - 1], iv >= 0, ENDW) : snapCT(ctx[i].c, m, iv >= 0);
          pitches[i] = m;
          words[i] = 'R';
        }
      } else {
        // 착지 자리: 박 머리 음 가운데 코드 종류마다의 확률로 · 말 끝 음은 늘 착지 (박 뒤 끝 음은 다음 박 코드로 당겨 앉기)
        const land = [];
        for (let i = 1; i < n; i++) {
          if (i === n - 1) { land.push(i); continue; }
          if (ctx[i].on && rng() < (PCT[famOf(ctx[i].c.chord)] || 0.5) * 0.78) land.push(i); // 말 끝 음이 늘 착지라 그만큼 덜 (재 보면 박 머리 착지가 실제 몫에 가깝게)
        }
        // 사이 음이 12개를 넘을 때만 가운데쯤 박 머리 하나를 착지로 (실제도 착지 없이 7음 넘게 달리는 긴 줄이 10%쯤: 느린 곡 30% · 빠른 곡 5%)
        for (let guard = 0; guard < 8; guard++) {
          let a0 = 0;
          let added = false;
          for (let j = 0; j < land.length; j++) {
            const bj = land[j];
            if (bj - a0 - 1 > 12) {
              const mid = (a0 + bj) / 2;
              let pick = -1;
              for (let i = a0 + 1; i < bj; i++) if (ctx[i].on && (pick < 0 || Math.abs(i - mid) < Math.abs(pick - mid))) pick = i;
              if (pick > 0) { land.splice(j, 0, pick); added = true; break; }
            }
            a0 = bj;
          }
          if (!added) break;
        }
        /* 말의 높낮이 모양 (3판): 실제 5음 넘는 말은 끝이 첫 음보다 낮게 48 · 높게 31 · 비슷 21%, 꼭대기가 맨 앞 1/5에 42%, 폭 가운데 13반음.
         *  2판은 늘 '앞 1/5에서 2반음 위 → 끝에서 5반음 아래' 한 모양이라 폭이 9반음 · 끝이 첫 음과 비슷한 말이 38%였다 →
         *  내려오기 45% (앞이 꼭대기, 끝은 7반음 아래) · 활 30% (앞 1/4에서 3반음 올라 끝은 5반음 아래) · 올라가기 25% (끝이 5반음 위). 문단 끝 말은 더 내려앉는다 */
        const r0 = rng();
        let shape = paraLast ? (r0 < 0.6 ? 'down' : 'arch') : r0 < 0.45 ? 'down' : r0 < 0.75 ? 'arch' : 'up';
        // 새 말의 첫 음 (12-17 밤, 뼈대 공부): 앞 말 끝에서 실제만큼 옮겨 새 자리에서 연다 (flowdata.js jump: 8반음 넘게 26%)
        //  2 · 3판 친구는 앞 말 끝 가까이에서만 열어서(8반음 넘게 4%) 말이 새로 시작하지 않고 한 줄을 끊어 놓은 것처럼 들렸다
        const upP = shape === 'down' ? 0.6 : shape === 'up' ? 0.3 : 0.5;
        const jt = JUMP || (FL && FL.jump);
        if (st.last != null && jt) {
          const [jlo, jhi] = pickL(rng, jt.map(([lo, hi, w]) => [[lo, hi], w]));
          const j = jlo + Math.floor(rng() * (jhi - jlo + 1));
          const upJ = rng() < (st.last > st.center + 6 ? 0.25 : st.last < st.center - 6 ? 0.75 : (upP + (JUMP ? JUMP_UP : (FL && FL.jumpUp) || 0.5)) / 2); // 높으면 아래로 · 낮으면 위로 (판이 음역을 올리면 가운데가 올라 있다)
          let T = st.last + (upJ ? j : -j);
          if (T > HI - 2 || T < LO + 2) T = st.last + (upJ ? -j : j);
          T = Math.max(LO + 2, Math.min(HI - 2, T));
          pitches[0] = j === 0 && isCT(ctx[0].c, st.last) ? st.last : snapCT(ctx[0].c, T, upJ);
        } else {
          pitches[0] = landing(ctx[0].c, st.last != null ? st.last : st.center, rng() < upP, false, true);
        }
        words[0] = 'L';
        if (shape === 'up' && pitches[0] > st.center + 5) shape = 'down';
        else if (shape === 'down' && pitches[0] < st.center - 6) shape = 'up';
        const H0 = pitches[0] + H0bias(pitches[0]);
        const lower = paraLast ? 2 : 0;
        const goalAt = (f) => (shape === 'down' ? (f < 0.12 ? H0 + 8 * f : H0 + 1 - ((8 + lower) * (f - 0.12)) / 0.88)
          : shape === 'up' ? H0 - 1 + 6 * f
            : f < 0.25 ? H0 + 12 * f : H0 + 3 - ((8 + lower) * (f - 0.25)) / 0.75);
        let a = 0;
        let prevSeg = null;
        endShort = false;
        for (const b of land) {
          const k = b - a - 1;
          const lastPath = b === n - 1;
          const push = lastPath && !ctx[b].on && rng() < 0.35; // 박 뒤 끝 음: 35%는 다음 박 코드톤으로 당겨 앉아 끈다 (실제 박 뒤 마지막 음의 35%)
          if (lastPath && !ctx[b].on && !push) endShort = true;
          const cb = push ? chordAt(ctx[b].beat + 1) : ctx[b].c;
          const ca = ctx[a].c;
          const chg = cb.chord.symbol !== ca.chord.symbol ? 1 : 0;
          const goal = goalAt(b / Math.max(1, n - 1));
          let path = null;
          let toks = null;
          // 새 낱말 (레시피 책 4-F): 확장 아르페지오 3-5-b7-9 ↑ (#2, 풀리는 도미넌트 ×1.48 · 단조로 풀리면 b9) · 1-b7-5 ↓ (#3, 머무는 7코드 ×2)
          //  낱말이 놓일 앞 음들만 한 도미넌트 위면 된다 (V로 바뀌는 첫 박부터 바로 시작하는 것이 흔해서 앞 착지는 안 따진다) · 사이가 더 길면 나머지는 이어 채운다
          const cd = k ? ctx[a + 1].c : null;
          const onDom = (w) => { if (!cd || famOf(cd.chord) !== 'dom' || cd.color === 'alt' || k < w) return false; for (let i = a + 2; i <= a + w; i++) if (ctx[i].c.chord.symbol !== cd.chord.symbol) return false; return true; };
          const rest = (fig) => (fig.length < k ? fig.concat(longFill(fig[fig.length - 1], a + fig.length, b, ctx, cb, goal)) : null); // 낱말 뒤 남은 사이 음 + 착지
          if (onDom(2)) {
            const res = resolvesTo(ctx[a + 1].beat);
            const wA = Math.min(4, k);
            if (res && wA >= 3 && onDom(wA) && rng() < P_ARP) {
              const minor = famOf(res) === 'min' || famOf(res) === 'hdim';
              const r3 = mod(cd.chord.rootPc + 4, 12);
              let best = null;
              for (let m = pitches[a] - 7; m <= pitches[a] + 7; m++) if (mod(m, 12) === r3 && m >= LO && m + 10 <= HI && (best == null || Math.abs(m - pitches[a]) < Math.abs(best - pitches[a]))) best = m;
              if (best != null && best <= st.center + 7) { // 높은 음역에서는 줄임
                const arp = [0, 3, 6, minor ? 9 : 10].slice(0, wA).map((x) => best + x);
                const z = arp[arp.length - 1];
                const l2 = wA < k ? null : landCT(cb, z, false) || landCT(cb, z, true);
                const full = wA < k ? rest(arp) : l2 != null ? arp.concat([l2]) : null;
                if (full) { path = full; toks = full.map((x, j) => (j === full.length - 1 ? 'L' : j < wA ? 'A' : 'S')); rules.push({ id: wA === 4 ? '3-5-7-9 아르페지오' : '3-5-7 아르페지오' }); }
              }
            } else if (!res && rng() < P_B7) {
              const wB = Math.min(3, k);
              let top = null;
              for (let m = pitches[a] - 2; m <= pitches[a] + 5 && top == null; m++) if (mod(m - cd.chord.rootPc, 12) === 0 && m <= HI && m - 7 >= LO) top = m;
              if (top != null) {
                const fig = [top, top - 2, top - 5].slice(0, wB);
                const z = fig[fig.length - 1];
                const l2 = wB < k ? null : landCT(cb, z, false) || landCT(cb, z, true);
                const full = !onDom(wB) ? null : wB < k ? rest(fig) : l2 != null ? fig.concat([l2]) : null;
                if (full) { path = full; toks = full.map((x, j) => (j === full.length - 1 ? 'L' : j < wB ? 'A' : 'S')); rules.push({ id: '1-b7-5 내려오기' }); }
              }
            }
          }
          if (!path && k >= 2 && k <= 3 && prevSeg && prevSeg.k === k && rng() < 0.22) { // 시퀀스: 앞 조각의 모양을 한 칸 · 3도 아래(2/3) 또는 위로 (실제 1000음에 23번, 내림 2/3)
            const down = rng() < 0.67;
            const sh = (down ? -1 : 1) * (rng() < 0.6 ? 2 : 3);
            const cand = prevSeg.pitches.map((p) => clampM(p + sh));
            const e = cand[cand.length - 1];
            const okSeq = isCT(cb, e) && Math.abs(cand[0] - pitches[a]) <= 4;
            if (okSeq) { path = cand; toks = cand.map((x, j) => (j === cand.length - 1 ? 'L' : 'Q')); rules.push({ id: '시퀀스' }); }
          }
          if (!path && k <= 6) {
            const table = (lastPath && D.paths_last && D.paths_last[String(k)]) || D.paths[k + ':' + chg] || D.paths[k + ':0'] || [];
            const cands = [];
            table.forEach(([tk, share]) => {
              if (tk.some((t) => t.includes('·') || t[0] === 'N')) return;
              const r = realize(tk, pitches[a], a, ctx, cb);
              if (!r) return;
              const e = r[r.length - 1];
              const same = prevSeg && prevSeg.k === k && prevSeg.toks && prevSeg.toks.join(' ') === tk.join(' ') ? (k === 0 ? 0.35 : k === 1 ? 0.6 : 1) : 1; // 바로 앞과 같은 길은 덜
              cands.push([[r, tk], same * share * Math.exp(-Math.abs(e - goal) / 6) * (e > HI - 2 || e < LO + 2 ? 0.2 : 1)]); // 높이 계획은 살짝만 (세게 묶으면 제자리 길만 뽑힌다)
            });
            if (cands.length) { const got = pickL(rng, cands); path = got[0]; toks = got[1]; }
          }
          if (!path) { // 긴 줄: 높이 계획에서 말 안 높낮이 쪽으로 더 멀리 (스케일로 달려가 앉는다)
            const far = k > 6 ? goal + (goal >= pitches[a] ? 1 : -1) * Math.min(7, Math.round(k * 0.8)) : goal;
            path = longFill(pitches[a], a, b, ctx, cb, Math.max(LO + 3, Math.min(HI - 3, far)));
            toks = path.map((x, j) => (j === path.length - 1 ? 'L' : 'S'));
          }
          // 말 끝 음 (3판): 끝 음 표로 다시 (1 · 5도 먼저, 텐션 9 · 11도도 가끔 · 문단 끝 말은 으뜸음 쪽으로)
          if (lastPath) {
            const pre = path.length >= 2 ? path[path.length - 2] : pitches[a];
            path[path.length - 1] = landEnd(cb, pre, path[path.length - 1] >= pre, paraLast ? ENDP : ENDW);
          }
          // 둘러싸기 착지 (레시피 책 4-F #1): 착지 앞 두 음이 목표를 위 · 아래로 감싼다 — 앞에 두 음이 있는 착지의 10.4%: 1 · 3박 + 코드 바뀜 16% · 1 · 3박 10% · 2 · 4박 8% (느린 곡 0.7배)
          //  모양: 위에서 먼저 62% (음계 한 칸 위 → 반음 아래 = 장 근음의 +2, −1 · 도미넌트 3도의 +1, −1) · 아래에서 먼저 (−1 · −2 → 음계 한 칸 위)
          if (k >= 2 && ctx[b].on && !push) {
            const bb = mod(ctx[b].beat, 4);
            let pe = bb === 0 || bb === 2 ? (chg ? 0.16 : 0.1) : 0.08;
            if (band === 'slow') pe *= 0.7;
            if (rng() < pe * ENCK) {
              const T = path[path.length - 1];
              const c2 = ctx[b - 2].c;
              const c1 = ctx[b - 1].c;
              let p2;
              let p1;
              if (rng() < 0.62) { p2 = stepTo(c2, T, true, false, ctx[b - 2].on) || T + 2; p1 = rng() < 0.6 ? T - 1 : (stepTo(c1, T, false, false, ctx[b - 1].on) || T - 1); }
              else { p2 = rng() < 0.5 ? T - 1 : T - 2; p1 = stepTo(c1, T, true, false, ctx[b - 1].on) || T + 1; }
              const prevP = path.length >= 4 ? path[path.length - 4] : pitches[a];
              const ok = Math.abs(p2 - prevP) <= 5 && p2 >= LO && p2 <= HI && p1 >= LO && p1 <= HI && !(ctx[b - 2].on && isCT(c2, p2)) && !(ctx[b - 1].on && isCT(c1, p1));
              if (ok) { path[path.length - 3] = p2; path[path.length - 2] = p1; toks = toks.slice(); toks[toks.length - 3] = 'E'; toks[toks.length - 2] = 'E'; rules.push({ id: '둘러싸기 착지' }); }
            }
          }
          for (let j = 0; j < path.length; j++) { pitches[a + 1 + j] = path[j]; words[a + 1 + j] = toks[j][0]; }
          if (lastPath && !isCT(cb, path[path.length - 1])) words[b] = 'T'; // 텐션으로 맺은 끝 음은 착지가 아니다
          prevSeg = { k, toks, pitches: path.slice() };
          a = b;
        }
      }
      // 우주 끄기 ③: 코드톤 밖 음이 셋째로 이어지려 하면 그 음을 가장 가까운 코드톤으로 (늦어도 두 음 안에 돌아오기)
      if (!SPACE) {
        let run = 0;
        for (let i = 0; i < n; i++) {
          if (pitches[i] == null) continue;
          if (isCT(ctx[i].c, pitches[i])) { run = 0; continue; }
          run++;
          if (run >= 3) { pitches[i] = snapCT(ctx[i].c, pitches[i], i > 0 && pitches[i] >= pitches[i - 1]); words[i] = ctx[i].on ? 'L' : 'A'; run = 0; }
        }
      }
      st.center = cenBase;
      const shortEnd = endShort;
      let notes = ticks.map((tick, i) => {
        const c = ctx[i].c;
        const m = clampM(pitches[i]);
        const tk = TH.toneOf(c.chord, mod(m, 12), c.key);
        return { tick, midi: m, w: words[i] || 'S', ch: c.chord, chord: c.chord.symbol, key: c.key, kind: tk ? tk.kind : 'out', strong: ctx[i].on && words[i] === 'L', on: ctx[i].on };
      });
      /* 성긴 말 (12-17 저녁): 박마다 1음이 안 되는 말에서는 1박 넘게 버티는 음을 실제처럼 텐션에 걸고 박 앞으로 당겨 놓는다.
       *  실제 성긴 말: 박 머리 47 · 코드톤 52% ↔ 친구 58 · 65% (긴 음이 늘 박 머리 코드톤이라 반듯하게만 들렸다). 끝 음은 그대로 · 첫 음은 당기지 않는다 */
      if (notes.length >= 3 && !answer && notes.length / ((notes[notes.length - 1].tick - notes[0].tick) / TPB + 2) < 1) { // 말 길이는 재는 자처럼 끝 음 울림(2박쯤)까지
        for (let i = 0; i < notes.length - 1; i++) {
          const x = notes[i];
          if (notes[i + 1].tick - x.tick < TPB) continue;
          const c = ctx[i].c;
          if (i && x.on && x.tick - notes[i - 1].tick >= TPB && rng() < SP_PUSH) { x.tick -= 6; x.on = false; x.strong = false; continue; } // 박 앞 8분으로 당겨 (그 박 코드의 음을 미리)
          if (rng() < SP_TEN) {
            const fam = famOf(c.chord);
            const cand = [];
            for (let d = -2; d <= 2; d++) { const m = x.midi + d; if (d && m >= LO && m <= HI && isTen(c, m) && !(fam === 'maj' && mod(m - c.chord.rootPc, 12) === 5) && !(fam === 'dom' && mod(m - c.chord.rootPc, 12) === 5)) cand.push(m); }
            if (cand.length) { x.midi = cand[Math.floor(rng() * cand.length)]; x.w = 'T'; x.strong = false; const tk = TH.toneOf(c.chord, mod(x.midi, 12), c.key); x.kind = tk ? tk.kind : 'out'; }
          }
        }
      }
      // 뼈대만 (12-17 밤, 들어 보기용 · 주문서 [엔진: 뼈대만]): 지은 말에서 반 마디마다 버팀 점수(박 자리 + 버틴 길이 + 코드톤 + 말 끝)가 가장 큰 음 하나만 남긴다
      //  (tools/lines/skeleton.py의 C와 같은 자). 줄기만 들어 보고 '기초 없이 쌓는' 느낌이 뼈대에서 오는지 꾸밈에서 오는지 가른다
      if (opts.skel && notes.length > 1) {
        const groups = new Map();
        notes.forEach((x, i) => {
          const ioi = i + 1 < notes.length ? (notes[i + 1].tick - x.tick) / TPB : 2;
          const k = mod(x.tick, BAR);
          const met = k === 0 ? 3 : k === 2 * TPB ? 2.5 : !mod(k, TPB) ? 2 : mod(k, TPB) === 6 ? 1 : 0.5;
          const sc = met + 1.5 * Math.min(2, ioi) + (isCT(ctx[i].c, x.midi) ? 1.5 : 0) + (i === notes.length - 1 ? 1 : 0);
          const g = Math.floor(x.tick / (2 * TPB));
          if (!groups.has(g) || groups.get(g).sc < sc) groups.set(g, { x, sc });
        });
        notes = [...groups.values()].map((v) => v.x).sort((p, q) => p.tick - q.tick);
      }
      // 길이 · 세기
      notes.forEach((x, i) => {
        const nx = notes[i + 1];
        if (nx) x.len = Math.max(2, Math.min(nx.tick - x.tick, 24));
        else x.len = !mod(x.tick, TPB) ? 18 + Math.floor(rng() * 13) : shortEnd ? Math.max(2, TPB - mod(x.tick, TPB) - 1) : TPB + 3 + Math.floor(rng() * 7); // 끝 음: 박 머리면 기타처럼 울려 두고, 박 뒤면 당겨 앉을 때만 다음 박을 넘어 끈다
        const db = (i === 0 ? 0.7 : 0) + (i === notes.length - 1 ? -1.9 : 0) + (mod(x.tick, TPB) === 6 ? -0.5 : 0);
        x.vel = Math.max(0.6, Math.min(0.95, 0.8 * Math.pow(10, db / 20) + (rng() - 0.5) * 0.04));
        x.art = 0.92;
        x.straight = !(mod(x.tick, TPB) === 0 || mod(x.tick, TPB) === 6);
      });
      const id = ++st.id;
      const firstN = notes[0];
      const lastN = notes[notes.length - 1];
      let hand = null;
      try { hand = JAM.positionOf(notes, st.hand ? st.hand.lo : null, null); notes.forEach((x, i) => { x.place = hand.places[i]; if (hand.units) x.unit = hand.units[i]; }); st.hand = hand; } catch (e) { hand = null; }
      firstN.head = id;
      firstN.span = (lastN.tick + lastN.len - firstN.tick) / TPB;
      if (hand) firstN.hand = { lo: hand.lo, hi: hand.hi, s0: hand.s0, s1: hand.s1, move: hand.move, unit: hand.unit };
      notes.forEach((x) => { x.pid = id; st.queue.push(x); });
      st.queue.sort((a, b) => a.tick - b.tick);
      const lenB = (lastN.tick + lastN.len - firstN.tick) / TPB;
      const groups = new Set(notes.map((x) => mod(x.tick, TPB)));
      const level = [...groups].some((k) => k === 3 || k === 9) ? 4 : [...groups].some((k) => k === 4 || k === 8) ? 3 : notes.length / Math.max(1, lenB) > 1.2 ? 2 : 1;
      st.log.push({ snap, id, level, rhythmName: opts.skel ? '코드톤 친구 · 뼈대만' : '코드톤 친구', mode: answer ? 'answer' : 'friend', gap: first ? null : (firstN.tick - snap.free) / TPB, bar: Math.floor(firstN.tick / BAR),
        notes, hand: firstN.hand || null, words: notes.map((x) => x.w), echo: answer ? { k: notes.length, shift } : null, rules, pickups: [] });
      // 다음 말을 위해
      st.free = lastN.tick; // 쉼은 끝 음 시작에서 센다 (실제 '끝 음 시작 → 다음 말 첫 음' 시간으로)
      st.last = lastN.midi;
      st.prevLenB = lenB;
      st.prevShortS = lenB * spb < 2;
      st.prevPhrase = { ticks: notes.map((x) => x.tick), first: firstN.midi, ivs: notes.slice(1).map((x, i) => x.midi - notes[i].midi) };
      st.center += (62 - st.center) * 0.25 + (lastN.midi - st.center) * 0.1;
      st.para += 1;
      st.longNext = false;
      if (st.para >= st.paraTarget) { st.longNext = true; st.para = 0; st.paraTarget = 2 + Math.floor(-Math.log(Math.max(1e-6, rng())) * 8); } // 문단: 말 10개쯤 (실제 긴 숨은 말 사이의 10%)
    }
    function notesAt(beat, opt) {
      if (J && beat * TPB < HEAD) return J.notesAt(beat, opt).filter((o) => o.tick == null || o.tick < HEAD); // 첫 바퀴 테마
      const swing = (opt && opt.swing) || 0.5;
      let guard = 0;
      while (beat * TPB + BAR >= st.free && guard++ < 16) planNext();
      const out = [];
      while (st.queue.length && st.queue[0].tick < beat * TPB) st.queue.shift();
      const { off, lay } = JAM.feelOf(bpm(), swing);
      const pos = (tick, straight) => { const b = Math.floor(tick / TPB); const k = mod(tick, TPB); return b + (straight ? k / TPB + lay * 0.5 : k === 0 ? lay : k === 6 ? off : k / TPB); };
      while (st.queue.length && st.queue[0].tick < (beat + 1) * TPB) {
        const x = st.queue.shift();
        const nx = st.queue[0];
        const t0 = pos(x.tick, x.straight);
        const t1 = Math.min(pos(x.tick + x.len, x.straight), nx ? pos(nx.tick, nx.straight) : Infinity);
        const o = { beat: t0 - beat, dur: Math.max(0.1, (t1 - t0) * x.art), midi: x.midi, vel: x.vel, tick: x.tick, len: x.len };
        if (x.place) o.place = x.place;
        if (x.unit != null) o.unit = x.unit;
        if (x.straight) o.straight = true;
        if (x.head) { o.phrase = x.head; o.span = x.span; o.hand = x.hand; }
        out.push(o);
      }
      return out;
    }
    const ahead = (beat, beats = 2) => (J && beat * TPB < HEAD ? J.ahead(beat, beats).filter((x) => x.tick < HEAD) : [])
      .concat(st.queue.filter((x) => x.tick >= beat * TPB && x.tick < (beat + beats) * TPB).map((x) => ({ tick: x.tick, midi: x.midi, unit: x.unit })));
    function prepare(untilBeat, budgetMs = 6) {
      if (J && !st.log.length) { // 첫 바퀴 테마는 jam.js가 짓는다
        const u = J.prepare(Math.min(untilBeat, HEAD / TPB), budgetMs);
        if (untilBeat * TPB <= HEAD || u < HEAD / TPB) return Math.min(u, untilBeat);
      }
      const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
      const t0 = now();
      let guard = 0;
      while (st.free < untilBeat * TPB && guard++ < 64) {
        const f0 = st.free;
        planNext();
        if (st.free <= f0 || now() - t0 >= budgetMs) break;
      }
      return st.free / TPB;
    }
    function rewind(fromTick) {
      let n0 = 0;
      if (J && fromTick < HEAD) n0 = J.rewind(fromTick) || 0;
      const k = st.log.findIndex((p) => p.notes[0].tick >= fromTick);
      if (k < 0) return n0;
      const drop = st.log.slice(k);
      const ids = new Set(drop.map((p) => p.id));
      st.queue = st.queue.filter((x) => !ids.has(x.pid));
      const s = drop[0].snap;
      Object.assign(st, { free: s.free, last: s.last, center: s.center, para: s.para, paraTarget: s.paraTarget, prevShortS: s.prevShortS, prevLenB: s.prevLenB, prevPhrase: s.prevPhrase, hand: s.hand, longNext: s.longNext });
      rng.set(s.seed);
      st.log.length = k;
      return n0 + drop.length;
    }
    const themeLog = () => J.log.filter((p) => p.notes && p.notes.length && p.notes[0].tick < HEAD);
    return {
      notesAt, ahead, prepare, rewind,
      replace: (fromTick) => (J && fromTick < HEAD ? J.replace(fromTick) : 0),
      get until() { return J && !st.log.length ? Math.min(J.until, HEAD / TPB) : st.free / TPB; },
      get log() { return J ? themeLog().concat(st.log) : st.log; },
      phrase: (id) => st.log.find((p) => p.id === id) || (J ? J.phrase(id) : null),
      get checks() { return (J && J.checks) || { rechecks: 0, relevels: 0 }; },
    };
  }
  TT.friend = { create, famOf, bandOf };
})(typeof window !== 'undefined' ? window : globalThis);
