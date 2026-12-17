/* 새 잼 파트너 1판 '코드톤 친구' (12-17, docs/lines.md · 레시피 책 docs/lines-book-v0.md 5장의 1 ~ 3단계).
 * 사용자 (12-17): "그래서 사실 시작으로는 잼 파트너가 진짜 코드톤만 잘치는 친구여도 괜찮아" · "처음에 낱말들이 적고, 특히 뼈대가 되는 낱말만 하더라도 근본부터 잡고가자"
 * 지금 엔진(jam.js) 옆에 따로 둔다: 주문서 [엔진: 지금 | 코드톤 친구]. 앱이 부르는 꼴(notesAt · ahead · prepare · rewind · replace · log · phrase)은 jam.js와 같다.
 *  ① 숨 뼈대: 말 길이 · 쉼을 초로 (빠르기 띠마다 실제 연주자 가운데값, js/frienddata.js) · 문단(말 3개쯤) 끝에 긴 숨(쉼의 2.5배) · 4마디 묶음 4째 마디는 쉬어 못갖춘으로 · 짧은 말은 무리 짓고 받는 말(앞 말의 리듬 · 모양을 옮겨)
 *  ② 리듬 사슬: 다음 박 무늬 = P(무늬 | 빠르기 띠, 앞 박 묶음), 말 첫 박 · 끝 박은 따로 (실제에서 센 표)
 *  ③ 코드톤 착지: 박 머리는 코드 종류마다 코드톤 확률(장 .68 · 단 .53 · 도미넌트 .52 · 반감 .48 · sus .38 · dim .35), 박 사이는 앞 낱말 표로 S 스케일 걸음 · C 반음 · A 코드톤 건너뛰기 · H 머묾,
 *     방향은 지금 높이로 (낮으면 위로 .75 ~ 높으면 .25), 말 끝은 1 · 5도로 맺거나 박 뒤 끝 음이면 다음 박 코드톤으로 당겨 앉아 끈다.
 *  텐션 · 레시피(착지 사이 길) · 새 낱말은 아직 안 넣는다 (다음 단계, 들어 보고). */
(function (root) {
  const TT = (root.TT = root.TT || {});
  const TPB = 12;
  const BAR = TPB * 4;
  const LO = 50;
  const HI = 79;
  const mod = (a, n) => ((a % n) + n) % n;
  const BANDS = [[90, 'slow'], [130, 'medium'], [170, 'medium-up'], [230, 'fast'], [1e9, 'up']];
  const bandOf = (bpm) => BANDS.find(([lim]) => bpm < lim)[1];
  // 박 머리 코드톤 확률 (레시피 책 A2)
  const P_CT = { maj: 0.68, min: 0.53, dom: 0.52, hdim: 0.48, sus: 0.38, dim: 0.35, aug: 0.5 };
  // 착지 도수 무게 (근음에서 반음, 레시피 책 C2: 착지의 도수)
  const LAND_W = { dom: { 0: 29, 7: 25, 10: 23, 4: 22 }, min: { 3: 28, 0: 27, 7: 27, 10: 16, 9: 14, 11: 10 }, maj: { 7: 26, 4: 23, 0: 22, 9: 14, 11: 14 } };
  const END_W = { 0: 35, 7: 27, 3: 12, 4: 12, 10: 11, 11: 8, 9: 6 }; // 말 끝 음 (1 · 5도 먼저)
  // 박 사이 낱말: 앞 낱말 → 다음 (레시피 책 A3, 박 뒤 음)
  const NEXT = { C: { S: 0.62, C: 0.12, A: 0.09, H: 0.05 }, S: { S: 0.49, C: 0.23, A: 0.11, H: 0.04 }, A: { S: 0.31, A: 0.29, C: 0.15, H: 0.04 },
    L: { S: 0.37, A: 0.25, C: 0.16, H: 0.06 }, H: { H: 0.33, S: 0.28, A: 0.15, C: 0.1 }, T: { S: 0.4, A: 0.3, C: 0.15, H: 0.05 } };
  const UP = { vlow: 0.75, low: 0.6, mid: 0.48, high: 0.35, vhigh: 0.25 }; // 위로 갈 확률 (지금 높이, 레시피 책 A4)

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

  function create(opts) {
    const { at, bpm, cycle } = opts;
    const D = TT.friendData;
    const TH = TT.theory;
    const JAM = TT.jam;
    const rng = rngOf(opts.seed != null ? opts.seed : (Math.random() * 1e9) | 0);
    const st = { free: (opts.from || 0) * TPB, queue: [], log: [], id: 0, last: null, center: 62, para: 0, paraTarget: 8, prevShortS: false, prevLenB: 0, prevPhrase: null, hand: null, longNext: false };
    // 3단계 (텐션 양념, 레시피 책 C1): 도미넌트는 어디로 가느냐로 색을 정한다 — 코드 한 번마다 같은 색 (난수 대신 코드가 시작한 박으로 정해 되감아도 같다)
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
          if (nf === 'min' || nf === 'hdim') col = h < 0.35 ? 'minorDom9' : 'minorDom';
          else if (nf === 'maj') col = h < 0.45 ? 'alt' : null;
          else if (nf === 'dom') col = h < 0.35 ? 'alt' : null;
        }
      }
      if (colorCache.size > 512) colorCache.clear();
      colorCache.set(beat, col);
      return col;
    }
    const chordAt = (beat) => { const x = at(beat); const col = colorAt(beat); return col ? Object.assign({}, x, { color: col }) : x; };
    const inScale = (c, m) => { if (c.color) return SETS[c.color].has(mod(m - c.chord.rootPc, 12)); const t = TH.toneOf(c.chord, mod(m, 12), c.key); return !!t && t.kind !== 'out'; }; // 색을 정한 도미넌트는 그 색의 음계로
    const isCT = (c, m) => { const s = mod(m - c.chord.rootPc, 12); if (c.chord.tones.some((t) => t.pc === mod(m, 12))) return true; const f = famOf(c.chord); return (f === 'maj' && (s === 9 || s === 11)) || (c.chord.quality === 'm' && s === 10); }; // 재는 자와 같게: 장 계열은 6 · 7도, 단3화음은 b7도 코드톤
    const zone = (m) => { const d = m - st.center; return d < -8 ? 'vlow' : d < -3 ? 'low' : d <= 3 ? 'mid' : d <= 8 ? 'high' : 'vhigh'; };
    const clampM = (m) => { while (m < LO) m += 12; while (m > HI) m -= 12; return m; };
    function upProb(m, idx, bias, frac) {
      if (idx === 1) return 0.68; // 말의 둘째 음은 위로 (레시피 책 A5)
      const arc = frac == null ? 0 : frac < 0.3 ? 0.1 : frac > 0.65 ? -0.12 : 0;
      return Math.max(0.1, Math.min(0.9, UP[zone(m)] + (bias || 0) + arc));
    }
    function landing(c, prev, dirUp, end, near) {
      const fam = famOf(c.chord);
      const W = end ? END_W : (LAND_W[fam] || null);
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
    // 2판: 길(낱말 차례)을 실제 음으로. 끝 낱말은 착지 (L- = 위에서 · L+ = 아래에서 가장 가까운 코드톤, L0 = 같은 음)
    function nearestCT(c, prev, up) {
      for (let s = 1; s <= 7; s++) { const m = prev + (up ? s : -s); if (m >= LO && m <= HI && isCT(c, m)) return m; }
      return null;
    }
    const LAND_DIST = (d) => (d <= 2 ? 0.42 : d <= 4 ? 0.38 : d <= 7 ? 0.14 : 0.06); // 착지로 들어가는 걸음: 한 칸 · 3도가 대부분, 크게 뛰어 앉기는 가끔 (실제 접근: 걸음 29 · 코드톤 건너 26 · 뜀 6%)
    function landCT(c, prev, up) {
      const cand = [];
      for (let s = 1; s <= 9; s++) { const m = prev + (up ? s : -s); if (m >= LO && m <= HI && isCT(c, m)) cand.push([m, LAND_DIST(s)]); }
      return cand.length ? pickL(rng, cand) : null;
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
        else if (typ === 'T') m = skipTo(c, prev, up, false, true);
        else if (typ === 'O') { for (let s = 3; s <= 6 && m == null; s++) { const x = prev + (up ? s : -s); if (x >= LO && x <= HI && !inScale(c, x)) m = x; } }
        else if (typ === 'H') m = prev;
        if (m == null) return null;
        out.push(m);
        prev = m;
      }
      return out;
    }
    // 사이 음이 많은 긴 길: 계획한 높이 쪽으로 스케일 걸음(가끔 반음 · 코드톤 건너뛰기)으로 가다 가장 가까운 코드톤에 앉는다
    function longFill(p0, a, b, ctx, cb, goal) {
      const out = [];
      let prev = p0;
      for (let i = a + 1; i < b; i++) {
        const c = ctx[i].c;
        const up = Math.abs(goal - prev) <= 1 ? rng() < 0.5 : goal > prev;
        const onb = ctx[i].on;
        const k = pickW(rng, onb ? { S: 0.7, C: 0.3 } : { S: 0.65, C: 0.2, A: 0.15 });
        let m = k === 'S' ? stepTo(c, prev, up, false, onb) : k === 'C' ? (prev + (up ? 1 : -1)) : skipTo(c, prev, up, true);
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
    // 리듬: 시작 틱부터 nBeats박의 음 자리 (틱) — 리듬 사슬 표
    function rhythm(startTick, nBeats, band) {
      const R = D.rhythm[band];
      const b0 = Math.floor(startTick / TPB);
      const ticks = [];
      let prevG = null;
      for (let k = 0; k < nBeats; k++) {
        const beat = b0 + k;
        let cell;
        if (k === 0) cell = pickL(rng, D.first[band]);
        else if (k === nBeats - 1) cell = pickL(rng, D.last[band]);
        else cell = pickL(rng, (R[prevG] && R[prevG].length ? R[prevG] : R.E));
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
      // ① 쉼 (초): 보통 쉼 · 문단 끝이면 긴 숨 · 긴 말 뒤 1.2배 · 0.3초 안에는 안 들어간다
      let rest = Math.max(0.35, Math.min(4, lognorm(rng, (br.ogap_med || br.gap_med + 0.3) * 0.95, 0.32)));
      if (st.longNext) rest *= 2.3; // 문단 끝: 긴 숨 (보통 쉼의 2.5배쯤)
      if (st.prevLenB >= 12) rest *= 1.15;
      const first = st.log.length === 0;
      let startTick = first ? st.free : Math.round(st.free + (rest / spb) * TPB);
      // 4마디 묶음의 4째 마디 앞쪽에 걸리면 가끔 그 마디 3박까지 쉬고 못갖춘으로 (1박 반 넘게 밀지는 않는다)
      const bar = Math.floor(startTick / BAR);
      if (!first && mod(bar, 4) === 3 && mod(startTick, BAR) >= TPB / 2 && mod(startTick, BAR) < 2 * TPB && rng() < 0.3) startTick = bar * BAR + 2 * TPB;
      // ② 말 길이 (초): 짧은 말은 무리 짓고, 문단 끝 말은 조금 길게
      const paraLast = st.para + 1 >= st.paraTarget;
      let lenS = Math.max(0.6, Math.min(8, lognorm(rng, br.len_med, 0.5)));
      if (st.prevShortS && rng() < 0.45) lenS = 0.6 + rng() * 1.4;
      if (paraLast) lenS *= 1.1;
      const nBeats = Math.max(1, Math.round((lenS * 1.15) / spb)); // 끝 박이 한 음이라 말이 조금 짧아지는 만큼
      // 받는 말: 앞 말이 짧았으면 29%는 앞 말의 리듬 · 모양을 옮겨 친다
      const answer = !!st.prevPhrase && rng() < (st.prevShortS ? 0.29 : 0.11); // 앞 말 받기: 짧은 말 뒤 29% · 그 밖 11% (실제 말 시작의 19%가 앞 말을 받는다)
      let ticks;
      if (answer) {
        const P = st.prevPhrase;
        const t0 = P.ticks[0];
        const off = mod(t0, TPB);
        const sb = Math.ceil((startTick - off) / TPB) * TPB + off;
        ticks = P.ticks.map((t) => t - t0 + sb);
      } else {
        ticks = rhythm(startTick, nBeats, band);
      }
      if (!ticks.length) ticks = [Math.ceil(startTick / TPB) * TPB];
      // ③ 음 높이 (2판, 12-17): 착지(가는 곳)를 먼저 정하고, 착지 사이는 실제 연주자들이 쓰는 길로 채운다
      //  사용자 (1판을 듣고): "그냥 중구난방인것같은데?" · "뭔말을 하고싶은거야? 같은 느낌이었어" → 한 음씩 앞으로만 고르던 것을 목적지가 있는 줄로
      const afterLong = st.longNext;
      if (afterLong) st.center = Math.min(66, st.center + 2); // 긴 숨 뒤 새 문단은 조금 높게 연다
      const n = ticks.length;
      let endShort = false;
      const ctx = ticks.map((tick) => { const beat = Math.floor(tick / TPB); return { beat, on: mod(tick, TPB) === 0, c: chordAt(beat) }; });
      const pitches = new Array(n).fill(null);
      const words = new Array(n).fill(null);
      const shift = answer ? (rng() < 0.5 ? 1 : -1) * (2 + Math.floor(rng() * 2)) : 0;
      if (answer) { // 받는 말: 앞 말의 모양을 2 ~ 3반음 옮겨 (박 머리는 그 코드의 코드톤으로 다시 앉힌다)
        const P0 = st.prevPhrase;
        pitches[0] = landing(ctx[0].c, clampM(P0.first + shift), shift > 0, false, true);
        words[0] = 'L';
        for (let i = 1; i < n; i++) {
          const iv = P0.ivs[i - 1] != null ? P0.ivs[i - 1] : 0;
          let m = clampM(pitches[i - 1] + iv);
          if (ctx[i].on && !isCT(ctx[i].c, m)) m = landing(ctx[i].c, m, iv >= 0, i === n - 1);
          pitches[i] = m;
          words[i] = 'R';
        }
      } else {
        // 착지 자리: 박 머리 음 가운데 코드 종류마다의 확률로 · 말 끝 음은 늘 착지 (박 뒤 끝 음은 다음 박 코드로 당겨 앉기)
        const land = [];
        for (let i = 1; i < n; i++) {
          if (i === n - 1) { land.push(i); continue; }
          if (ctx[i].on && rng() < (P_CT[famOf(ctx[i].c.chord)] || 0.5) * 0.78) land.push(i); // 리듬 표가 실제보다 박 머리 음이 많아서(40 ↔ 31%) 그만큼 덜 (재 보면 박 머리 착지가 실제 몫에 가깝게)
        }
        // 사이 음이 12개를 넘을 때만 가운데쯤 박 머리 하나를 착지로 (실제도 착지 없이 7음 넘게 달리는 긴 줄이 10%쯤: 느린 곡 30% · 빠른 곡 5%)
        for (let guard = 0; guard < 8; guard++) {
          let a0 = 0;
          let added = false;
          for (let j = 0; j < land.length; j++) {
            const b0 = land[j];
            if (b0 - a0 - 1 > 12) {
              const mid = (a0 + b0) / 2;
              let pick = -1;
              for (let i = a0 + 1; i < b0; i++) if (ctx[i].on && (pick < 0 || Math.abs(i - mid) < Math.abs(pick - mid))) pick = i;
              if (pick > 0) { land.splice(j, 0, pick); added = true; break; }
            }
            a0 = b0;
          }
          if (!added) break;
        }
        // 말의 높이 계획: 첫 음 → 앞 1/5에서 2반음 위 → 끝에서 3반음 아래 (실제: 꼭대기는 앞 1/5, 끝은 가운데보다 1.8반음 아래)
        const startH = st.last != null ? st.last : st.center;
        pitches[0] = landing(ctx[0].c, startH, rng() < 0.55, false, true);
        words[0] = 'L';
        const H0 = pitches[0] + (H0bias(pitches[0]));
        const lower = paraLast ? 2 : 0; // 문단 끝 말은 더 내려앉는다
        const goalAt = (f) => (f < 0.2 ? H0 + 10 * f : H0 + 2 - ((5 + lower) * (f - 0.2)) / 0.8);
        let a = 0;
        let prevSeg = null;
        endShort = false;
        for (const b of land) {
          const k = b - a - 1;
          const lastPath = b === n - 1;
          const push = lastPath && !ctx[b].on && rng() < 0.35; // 박 뒤 끝 음: 35%는 다음 박 코드톤으로 당겨 앉아 끈다 (실제 박 뒤 마지막 음의 35%)
          if (lastPath && !ctx[b].on && !push) endShort = true;
          const cb = push ? chordAt(ctx[b].beat + 1) : ctx[b].c;
          const chg = cb.chord.symbol !== ctx[a].c.chord.symbol ? 1 : 0;
          const goal = goalAt(b / Math.max(1, n - 1));
          let path = null;
          let toks = null;
          if (k >= 2 && k <= 3 && prevSeg && prevSeg.k === k && rng() < 0.22) { // 시퀀스: 앞 조각의 모양을 한 칸 · 3도 아래(2/3) 또는 위로 (실제 1000음에 23번, 내림 2/3)
            const down = rng() < 0.67;
            const sh = (down ? -1 : 1) * (rng() < 0.6 ? 2 : 3);
            const cand = prevSeg.pitches.map((p) => clampM(p + sh));
            const e = cand[cand.length - 1];
            const okSeq = isCT(cb, e) && Math.abs(cand[0] - pitches[a]) <= 4;
            if (okSeq) { path = cand; toks = cand.map((x, j) => (j === cand.length - 1 ? 'L' : 'Q')); }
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
          for (let j = 0; j < path.length; j++) { pitches[a + 1 + j] = path[j]; words[a + 1 + j] = toks[j][0]; }
          prevSeg = { k, toks, pitches: path.slice() };
          a = b;
        }
      }
      const shortEnd = endShort;
      const notes = ticks.map((tick, i) => {
        const c = ctx[i].c;
        const m = clampM(pitches[i]);
        const tk = TH.toneOf(c.chord, mod(m, 12), c.key);
        return { tick, midi: m, w: words[i] || 'S', ch: c.chord, chord: c.chord.symbol, key: c.key, kind: tk ? tk.kind : 'out', strong: ctx[i].on && words[i] === 'L', on: ctx[i].on };
      });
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
      st.log.push({ snap, id, level, rhythmName: '코드톤 친구', mode: answer ? 'answer' : 'friend', gap: first ? null : (firstN.tick - snap.free) / TPB, bar: Math.floor(firstN.tick / BAR),
        notes, hand: firstN.hand || null, words: notes.map((x) => x.w), echo: answer ? { k: notes.length, shift } : null, rules: [], pickups: [] });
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
    const ahead = (beat, beats = 2) => st.queue.filter((x) => x.tick >= beat * TPB && x.tick < (beat + beats) * TPB).map((x) => ({ tick: x.tick, midi: x.midi, unit: x.unit }));
    function prepare(untilBeat, budgetMs = 6) {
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
      const k = st.log.findIndex((p) => p.notes[0].tick >= fromTick);
      if (k < 0) return 0;
      const drop = st.log.slice(k);
      const ids = new Set(drop.map((p) => p.id));
      st.queue = st.queue.filter((x) => !ids.has(x.pid));
      const s = drop[0].snap;
      Object.assign(st, { free: s.free, last: s.last, center: s.center, para: s.para, paraTarget: s.paraTarget, prevShortS: s.prevShortS, prevLenB: s.prevLenB, prevPhrase: s.prevPhrase, hand: s.hand, longNext: s.longNext });
      rng.set(s.seed);
      st.log.length = k;
      return drop.length;
    }
    return { notesAt, ahead, prepare, rewind, replace: () => 0, get until() { return st.free / TPB; }, get log() { return st.log; }, phrase: (id) => st.log.find((p) => p.id === id) || null, get checks() { return { rechecks: 0, relevels: 0 }; } };
  }
  TT.friend = { create, famOf, bandOf };
})(typeof window !== 'undefined' ? window : globalThis);
