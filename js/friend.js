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
    const chordAt = (beat) => at(beat);
    const inScale = (c, m) => { const t = TH.toneOf(c.chord, mod(m, 12), c.key); return !!t && t.kind !== 'out'; };
    const isCT = (c, m) => c.chord.tones.some((t) => t.pc === mod(m, 12));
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
          if (near) w *= Math.exp(-ad / 3) * (ad === 0 ? 0.8 : 1); // 새 말 첫 음: 앞 말 끝 가까이 (실제 가운데 4반음, 같은 음 13%)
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
      const answer = st.prevShortS && st.prevPhrase && rng() < 0.29;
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
      // ③ 음 높이
      const afterLong = st.longNext;
      if (afterLong) st.center = Math.min(66, st.center + 2); // 긴 숨 뒤 새 문단은 조금 높게 연다
      const bias = paraLast ? -0.08 : 0; // 문단 끝 말은 내려앉는 쪽으로
      const notes = [];
      let prevW = null;
      let prev = null;
      let lastDir = 0;
      const shape = answer ? st.prevPhrase.ivs : null;
      const shift = answer ? (rng() < 0.5 ? 1 : -1) * (2 + Math.floor(rng() * 2)) : 0;
      ticks.forEach((tick, i) => {
        const beat = Math.floor(tick / TPB);
        const on = mod(tick, TPB) === 0;
        const c = chordAt(beat);
        const end = i === ticks.length - 1;
        let m;
        let w;
        if (i === 0) {
          const base = answer ? clampM(st.prevPhrase.first + shift) : (st.last != null ? st.last : st.center);
          m = landing(c, base, answer ? shift > 0 : rng() < 0.55, false, !answer); // 새 말 첫 음은 앞 말 끝 가까이, 조금 위로 (실제 +0.8반음)
          w = 'L';
        } else if (answer && shape && i - 1 < shape.length) {
          m = clampM(prev + shape[i - 1]);
          if (on && !isCT(c, m)) m = landing(c, m, shape[i - 1] >= 0, end);
          w = 'R';
        } else {
          // 걸음이 이어지면 내려가던 쪽 .67 · 올라가던 쪽 .58로 잇고, 아니면 지금 높이로 (레시피 책 A4)
          const upDir = lastDir !== 0 && (prevW === 'S' || prevW === 'C') ? (lastDir < 0 ? rng() >= 0.67 : rng() < 0.58) : rng() < upProb(prev, i, bias, i / Math.max(1, ticks.length - 1));
          if (on) {
            const fam = famOf(c.chord);
            let pct = P_CT[fam] || 0.5;
            if (end) pct = Math.min(0.85, pct * 1.24);
            const res = prevW === 'C' && rng() < 0.65; // 반음 뒤 박 머리는 같은 쪽으로 풀어 앉는다 (실제 61 ~ 67%)
            if (res || rng() < pct) {
              m = landing(c, prev, res ? lastDir > 0 : upDir, end);
              w = 'L';
            } else {
              const k = pickW(rng, { S: 0.5, C: 0.3, T: 0.2 }); // 코드톤 아닌 박 머리 (실제: S .40 · C .31 · T · O .24)
              m = k === 'S' ? stepTo(c, prev, upDir, false, true) : k === 'C' ? stepTo(c, prev, upDir, true) : skipTo(c, prev, upDir, false, true);
              if (m == null) m = stepTo(c, prev, !upDir, false, true);
              w = m == null ? 'L' : k;
              if (m == null) m = landing(c, prev, upDir, end);
            }
          } else if (end && rng() < 0.35 && beat + 1 >= 0) {
            const c2 = chordAt(beat + 1); // 박 뒤 끝 음: 다음 박 코드톤으로 당겨 앉아 끈다
            m = landing(c2, prev, upDir, true);
            w = 'L';
          } else {
            const k = pickW(rng, NEXT[prevW] || NEXT.S);
            if (k === 'H') m = prev;
            else if (k === 'S') m = stepTo(c, prev, upDir, false);
            else if (k === 'C') m = stepTo(c, prev, upDir, true);
            else m = skipTo(c, prev, upDir, true);
            w = k;
            if (m == null) { m = stepTo(c, prev, !upDir, false); w = 'S'; }
            if (m == null) { m = prev; w = 'H'; }
          }
        }
        m = clampM(m);
        lastDir = prev == null ? 0 : Math.sign(m - prev) || lastDir;
        prev = m;
        prevW = w;
        const tk = TH.toneOf(c.chord, mod(m, 12), c.key);
        notes.push({ tick, midi: m, w, ch: c.chord, chord: c.chord.symbol, key: c.key, kind: tk ? tk.kind : 'out', strong: on && w === 'L', on });
      });
      // 길이 · 세기
      notes.forEach((x, i) => {
        const nx = notes[i + 1];
        if (nx) x.len = Math.max(2, Math.min(nx.tick - x.tick, 24));
        else x.len = mod(x.tick, TPB) ? TPB + 3 + Math.floor(rng() * 7) : 18 + Math.floor(rng() * 13); // 끝 음: 기타처럼 울려 둔다 (박 뒤면 다음 박을 넘어 당겨 앉아 끈다). 다음 말이 오면 끊긴다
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
