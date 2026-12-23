/*
 * fingering.js — 손 자리 계산 (12-23 집, 화면 · 소리 없음): 잼 파트너가 치는 음을 어느 줄 · 어느 프렛 · 어느 손가락으로 짚나.
 *  - boxPath: 우리 박스 점수제 (12-21 회사, 사용자와 같이 정함 · docs/guide.md '손 자리: 박스 안 점수제'). app.js placePath를 그대로 옮겨 왔다.
 *  - recommendBox: 판마다 박스 (app.js panPrepare에서 옮겨 옴).
 *  - classicPath: 클래식 기타 운지 법칙 (12-23 집, 사용자: "막 우리 스케일치는 블럭??이라던지 코드는 꼭 어떤손가락으로 어떻게 잡아야한다던지
 *      이런 법칙을 강요해놓은것들이 있잖아 그것들로 틀을 잡고 우리는 어디까지 풀어줄수있는지 보고싶은것도 있었어 /
 *      우리 프랫박스랑 막 대각선 스케일표나 막 내 기준으로 만든거니까" → "비교해볼래!"). 기획 · 잰 것은 docs/guide.md '클래식 운지 법칙과 견주기'.
 *  - fingers · measure: 어느 방식으로 고른 자리든 같은 잣대로 손가락을 붙이고 잰다 (tools/hand-compare.js · 시험).
 *  notes: [{ q, midi, t }] (t = 박, 시간 차례) · spb = 한 박의 초
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const FB = () => TT.fretboard;

  /* ---------- 우리 박스 점수제 (설명은 app.js guidePlacements 위) ----------
   *  손 4칸 = 검지 · 중지 · 약지 · 새끼. 4칸 안 0 · 굴리기 1 · 대각선 점프 2 · 한 칸 뻗기는 손가락을 따라 1 ~ 4 · 손 옮기기 3 + 옮긴 칸 ·
   *  빠른 음(0.25초 아래) ×1.5 · 0.75초 넘게 쉬면 옮기기 공짜 · 박스(닻)를 떠나 있으면 음마다 칸당 HOME_K · 개방현 1.
   *  돌려주는 것: Map(q → { string, fret }), lastIdx = 끝의 검지 프렛 */
  const HOME_K = 1; // 박스(닻)를 떠나 있는 벌점, 음마다 칸당 (12-21: 0.3이면 손이 한 칸쯤 쉽게 비켜 앉아 '박스 5 ~ 8에서 검지가 5'라는 사용자 규칙이 안 섰다)
  function boxPath(notes, anchor, startIdx, spb) {
    let prev = [{ s: null, f: null, i: startIdx, fi: -1, c: 0, back: -1, hx: 0 }];
    const layers = [];
    const reach = (fg, st, p) => (st.s != null && st.fi === fg ? (p.string === st.s && Math.abs(p.fret - st.f) === 1 ? 1 : 2) : fg === 0 ? 1.5 : 2);
    notes.forEach((nn, k) => {
      const gap = k ? (nn.t - notes[k - 1].t) * spb : 9, fast = gap < 0.25 ? 1.5 : 1, rest = gap >= 0.75;
      const best = new Map();
      FB().placesOf(nn.midi).forEach((p) => {
        prev.forEach((st, pi) => {
          const d = p.fret - st.i, opts = [];
          if (d >= 0 && d <= 3) opts.push([st.i, 0, d, 0]); // 4칸 안: 손가락 = 칸
          else if (d === -1) opts.push([st.i, reach(0, st, p), 0, -1]); // 검지 뒤로 한 칸 (놀면 1.5 · 같은 줄 반음 미끄러짐 1 · 다른 줄을 잡고 있으면 2 + 점프 2)
          else if (d === 4) opts.push([st.i, reach(3, st, p), 3, 1]); // 새끼 앞으로 한 칸 (놀면 2 · 같은 줄 반음 미끄러짐 1 · 다른 줄을 잡고 있으면 2 + 점프 2)
          for (let ni = Math.max(0, p.fret - 3); ni <= p.fret; ni++) if (ni !== st.i) opts.push([ni, rest ? 0 : 3 + Math.abs(ni - st.i), p.fret - ni, 0]); // 손 옮기기
          opts.forEach(([ni, mv, fg, dir]) => {
            let c = st.c + mv * fast + HOME_K * Math.abs(ni - anchor) + (p.fret === 0 ? 1 : 0);
            /* 뻗기는 한쪽으로만 (12-23, 클래식 운지와 견주다 찾음): 쉬지 않고 같은 손 자리에서 검지 뒤 뻗기 ↔ 새끼 앞 뻗기를 오가면 여섯 칸 벌림이라 손 옮기기만큼 (3) */
            const same = ni === st.i && !rest, hx = dir || (same ? st.hx : 0);
            if (dir && same && st.hx === -dir) c += 3 * fast;
            if (st.s != null && fg === st.fi && p.string !== st.s) c += (p.fret === st.f ? 1 : 2) * fast; // 같은 손가락: 굴리기 1 · 대각선 점프 2
            const key = `${p.string}|${p.fret}|${ni}|${hx}`, had = best.get(key);
            if (!had || c < had.c) best.set(key, { s: p.string, f: p.fret, i: ni, fi: fg, c, back: pi, hx });
          });
        });
      });
      const cur = [...best.values()];
      if (!cur.length) cur.push(Object.assign({}, prev[0], { back: 0 })); // 지판에 없는 음 (음역 밖): 자리 없이
      layers.push(cur);
      prev = cur;
    });
    const out = new Map();
    if (layers.length) {
      let k = layers.length - 1, j = layers[k].reduce((bi, x, xi, arr) => (x.c < arr[bi].c ? xi : bi), 0);
      out.lastIdx = layers[k][j].i;
      for (; k >= 0; k--) { const st = layers[k][j]; if (st.s != null) out.set(notes[k].q, { string: st.s, fret: st.f }); j = st.back; }
    }
    return out;
  }
  /* 판마다 박스 (12-21, app.js panPrepare에서 옮겨 옴): 판의 음이 4칸 안에 거의 다(97% 넘게, 한 칸 뻗기는 반만 셈) 드는 자리 가운데
   *  지판 가운데(7프렛 둘레) · 지금 박스(cur)에 가까운 쪽. 높은 음 몇 개 때문에 12프렛에 앉지 않게 */
  function recommendBox(ms, cur = 5) {
    if (!ms.length) return null;
    const sc = [];
    for (let lo = 1; lo <= 12; lo++) { let v = 0; ms.forEach((m) => { const fr = FB().placesOf(m).map((p) => p.fret); v += fr.some((x) => x >= lo && x <= lo + 3) ? 1 : fr.some((x) => x === lo - 1 || x === lo + 4) ? 0.5 : 0; }); sc.push({ lo, v }); }
    const top = Math.max(...sc.map((x) => x.v));
    const best = sc.filter((x) => x.v >= top - 0.03 * ms.length).sort((x, y) => Math.abs(x.lo - 7) + 0.3 * Math.abs(x.lo - cur) - (Math.abs(y.lo - 7) + 0.3 * Math.abs(y.lo - cur)))[0];
    return best ? best.lo : null;
  }

  /* ---------- 클래식 운지 법칙 ----------
   *  ① 한 손가락 한 프렛 (포지션): 검지가 p프렛이면 중지 p+1 · 약지 p+2 · 새끼 p+3. 포지션 밖의 음은 손을 옮긴다 (엄격에선 뻗기 없음)
   *  ② 손 옮기기 = 3 + 옮긴 칸. 안내 손가락(같은 손가락이 같은 줄을 따라 미끄러짐)이면 3이 1.05로 · 칸은 0.7배 · 바로 앞이 개방현이면(울리는 동안 옮김) 3이 0.9로 (칸은 그대로) ·
   *     쉬는 자리(0.75초 넘게)면 칸당 0.4만 (12-23: 공짜로 두니 쉼표마다 지판 끝에서 끝으로 뛰었다) · 빠른 음(0.25초 아래)이면 1.5배
   *  ③ 같은 손가락 연달아: 같은 프렛 옆 줄(굴리기) 1 · 다른 프렛 다른 줄(점프) 6 — 손을 옮기는 것보다 비싸서 사실상 안 쓴다
   *  ④ 개방현을 먼저: 누르는 음에 0.02 (1포지션 C 메이저처럼 개방현으로 나는 음은 개방현). 다만 5포지션부터는 개방현 0.6 — 높은 자리에선 손을 옮길 때(②)만 쓴다
   *  ⑤ 닻(박스)이 없다: 손은 문장을 따라간다
   *  단계 (사용자: "우리는 어디까지 풀어줄수있는지"): strict 엄격 → stretch 한 칸 뻗기(검지 뒤 1.5 · 새끼 앞 2) → jump 점프 2 (= 우리 손가락 점수에서 닻만 뺀 것) */
  const RULES = {
    strict: { name: '클래식 엄격', ext: null, jump: 6, roll: 1, shift: 3, per: 1, guide: 0.35, guidePer: 0.7, restPer: 0.4, viaOpen: 0.3, fretted: 0.02, openHigh: 0.6 },
    stretch: { name: '+ 한 칸 뻗기', ext: [1.5, 2], jump: 6, roll: 1, shift: 3, per: 1, guide: 0.35, guidePer: 0.7, restPer: 0.4, viaOpen: 0.3, fretted: 0.02, openHigh: 0.6 },
    jump: { name: '+ 대각선 점프', ext: [1.5, 2], jump: 2, roll: 1, shift: 3, per: 1, guide: 0.35, guidePer: 0.7, restPer: 0.4, viaOpen: 0.3, fretted: 0.02, openHigh: 0.6 },
    closed: { name: '엄격 · 개방현 없이', ext: null, jump: 6, roll: 1, shift: 3, per: 1, guide: 0.35, guidePer: 0.7, restPer: 0.4, viaOpen: 0.3, fretted: 0, noOpen: true }, // 옮길 수 있는 모양 (어느 키에서나 같은 모양: 우리 폼과 견줄 때)
  };
  // 잣대 (fingers): 어느 방식의 자리에나 같은 값으로 손가락을 붙인다. 뻗기 · 점프는 우리 점수, 안내 손가락 · 개방현 덕은 반만
  const NEUTRAL = { ext: [1.5, 2], jump: 2, roll: 1, shift: 3, per: 1, guide: 0.5, guidePer: 0.85, restPer: 0.4, viaOpen: 0.5, fretted: 0 };

  // 동적 계획법: 음마다 (줄, 프렛, 손가락, 포지션). fixed가 있으면 그 자리에서 손가락 · 포지션만 고른다
  function walk(notes, rules, spb, start = null, fixed = null) {
    const R = typeof rules === 'string' ? RULES[rules] : rules;
    let prev = [{ s: null, f: null, k: null, p: start, c: 0, back: -1, ext: false, hx: 0 }];
    const layers = [];
    notes.forEach((nn, i) => {
      const gap = i ? (nn.t - notes[i - 1].t) * spb : 9, fast = gap < 0.25 ? 1.5 : 1, rest = gap >= 0.75;
      const places = fixed ? (fixed[i] ? [fixed[i]] : []) : FB().placesOf(nn.midi);
      const best = new Map();
      const add = (st, pi, s, f, k, p, extC) => {
        let c = st.c + extC + (f > 0 ? R.fretted : R.openHigh && st.p != null && st.p >= 5 ? R.openHigh : 0);
        /* 뻗기는 한쪽으로만 (12-23): 같은 손 자리에서 쉬지 않고 검지 뒤 뻗기 ↔ 새끼 앞 뻗기를 오가면 손을 여섯 칸 벌리는 셈이라 손 옮기기만큼 (3) */
        const dir = extC > 0 ? (k === 1 ? -1 : 1) : 0, same = st.p != null && p === st.p && !rest;
        const hx = dir || (same ? st.hx : 0);
        if (dir && same && st.hx === -dir && R.oneSide !== false) c += R.shift * fast;
        if (f > 0 && st.p != null && p !== st.p) { // 손 옮기기
          const d = Math.abs(p - st.p);
          let mv;
          if (rest) mv = R.restPer * d; // 쉬는 동안: 서두를 일은 없지만 먼 데로 가는 건 공짜가 아니다 (12-23, 사용자: "클래식으로 보면 박스가 엄청나게 도약을 해대는데 맞는거야?" — 공짜로 두니 쉼표마다 1 ↔ 12프렛을 뛰었다)
          else if (st.f > 0 && st.k === k && st.s === s) mv = (R.shift * R.guide + R.per * R.guidePer * d) * fast; // 안내 손가락: 미끄러지는 만큼은 그대로 (조금 덜)
          else if (st.f === 0) mv = (R.shift * R.viaOpen + R.per * d) * fast; // 개방현이 울리는 동안: 서두를 일은 덜지만 먼 거리는 그대로 (12-23: 개방현 한 번에 다섯 칸 넘게 뛰어 4번줄 15프렛으로 가던 것)
          else mv = (R.shift + R.per * d) * fast;
          c += mv;
        }
        if (f > 0 && st.f > 0 && st.k === k && st.s !== s && !rest) c += (f === st.f ? R.roll : R.jump) * fast; // 같은 손가락 연달아
        const key = `${s}|${f}|${k}|${p}|${hx}`, had = best.get(key);
        if (!had || c < had.c) best.set(key, { s, f, k, p, c, back: pi, ext: extC > 0, hx });
      };
      places.forEach(({ string: s, fret: f }) => prev.forEach((st, pi) => {
        if (f === 0) { if (!R.noOpen) add(st, pi, s, 0, 0, st.p, 0); return; } // 개방현: 손(포지션)은 그대로
        for (let k = 1; k <= 4; k++) { const p = f - k + 1; if (p >= 1) add(st, pi, s, f, k, p, 0); }
        if (R.ext) { add(st, pi, s, f, 1, f + 1, R.ext[0]); if (f - 4 >= 1) add(st, pi, s, f, 4, f - 4, R.ext[1]); } // 검지 뒤 · 새끼 앞 한 칸
      }));
      const cur = [...best.values()];
      if (!cur.length) cur.push(Object.assign({}, prev[0], { back: 0, none: true })); // 지판에 없는 음: 자리 없이
      layers.push(cur);
      prev = cur;
    });
    const path = new Array(notes.length).fill(null);
    let cost = 0;
    if (layers.length) {
      const L = layers[layers.length - 1];
      let j = L.reduce((bi, x, xi) => (x.c < L[bi].c ? xi : bi), 0);
      cost = L[j].c;
      for (let k = layers.length - 1; k >= 0; k--) { const st = layers[k][j]; path[k] = st.none || st.s == null ? null : { string: st.s, fret: st.f, finger: st.k, pos: st.p, ext: st.ext }; j = st.back; }
    }
    return { path, cost };
  }
  // 클래식 법칙으로 자리 고르기: Map(q → { string, fret, finger, pos, ext }), lastPos = 끝의 포지션 (다음 바퀴가 이어받는다)
  function classicPath(notes, level = 'strict', spb = 0.5, start = null) {
    const { path } = walk(notes, level, spb, start);
    const out = new Map();
    let last = start;
    path.forEach((x, i) => { if (x) { out.set(notes[i].q, x); if (x.pos != null) last = x.pos; } });
    out.lastPos = last;
    return out;
  }
  // 자유 (app.js guidePlace의 [자유]와 같은 생각): 앞 고리에서 가장 가까운 자리
  function freePath(notes, start = { string: 3, fret: 5 }) {
    const out = new Map();
    let ref = start;
    notes.forEach((nn) => {
      const ps = FB().placesOf(nn.midi);
      if (!ps.length) return;
      const p = ps.slice().sort((a, b) => Math.abs(a.fret - ref.fret) + Math.abs(a.string - ref.string) - (Math.abs(b.fret - ref.fret) + Math.abs(b.string - ref.string)))[0];
      out.set(nn.q, p);
      ref = p;
    });
    return out;
  }
  // 정해진 자리 차례 places[i]에 손가락 · 포지션 붙이기 (잣대 NEUTRAL): { path, cost }
  const fingers = (places, notes, spb) => walk(notes, NEUTRAL, spb, null, places);
  /* 재기: 쉬지 않고(0.75초 안) 손 옮김 · 옮긴 칸 · 그중 안내 손가락 · 개방현에서 옮김 · 뻗기 · 같은 손가락 점프 · 굴리기 · 줄 건너뛰기(두 줄 넘게) · 개방현 · 누르는 프렛.
   *  per100: 100음마다 */
  function measure(path, notes, spb, cost = null) {
    const m = { n: 0, shifts: 0, shiftFrets: 0, good: 0, ext: 0, jumps: 0, rolls: 0, skips: 0, open: 0, restMoves: 0 };
    const frets = [];
    let pv = null, pvT = 0;
    path.forEach((x, i) => {
      if (!x) return;
      m.n++;
      if (x.fret === 0) m.open++; else frets.push(x.fret);
      if (x.ext) m.ext++;
      if (pv) {
        const gap = (notes[i].t - pvT) * spb;
        const moved = x.fret > 0 && pv.pos != null && x.pos != null && x.pos !== pv.pos;
        if (gap < 0.75) {
          if (moved) { m.shifts++; m.shiftFrets += Math.abs(x.pos - pv.pos); if ((pv.fret > 0 && pv.finger === x.finger && pv.string === x.string) || pv.fret === 0) m.good++; }
          if (x.fret > 0 && pv.fret > 0 && x.finger === pv.finger && x.string !== pv.string) { if (x.fret === pv.fret) m.rolls++; else m.jumps++; }
          if (Math.abs(x.string - pv.string) >= 2) m.skips++;
        } else if (moved) m.restMoves++;
      }
      pv = x;
      pvT = notes[i].t;
    });
    frets.sort((a, b) => a - b);
    const q = (r) => (frets.length ? frets[Math.min(frets.length - 1, Math.floor(r * frets.length))] : null);
    const per = (v) => (m.n ? Math.round((1000 * v) / m.n) / 10 : 0);
    return Object.assign(m, {
      per100: { shifts: per(m.shifts), shiftFrets: per(m.shiftFrets), ext: per(m.ext), jumps: per(m.jumps), rolls: per(m.rolls), skips: per(m.skips), open: per(m.open), cost: cost == null ? null : per(cost) },
      goodShare: m.shifts ? Math.round((100 * m.good) / m.shifts) : null,
      run: Math.round((10 * m.n) / (m.shifts + 1)) / 10, // 손을 옮기기까지 평균 몇 음
      fretMean: frets.length ? Math.round((10 * frets.reduce((a, b) => a + b, 0)) / frets.length) / 10 : null,
      fretP10: q(0.1), fretP90: q(0.9),
    });
  }

  TT.fingering = { HOME_K, boxPath, recommendBox, RULES, NEUTRAL, classicPath, freePath, fingers, measure, walk };
})(typeof window !== 'undefined' ? window : globalThis);
