/*
 * guide.js — 잼 파트너 (12-19, 화면 없이 돈다. 재생은 app.js의 guide…, 기획 docs/guide.md)
 *  가이드톤 친구로 다시 시작해서 하루 만에 이름을 잼 파트너로 되돌렸다 (사용자: "푸시해도 되는데 나는 또 가이드톤 친구를 잼파트너로 다시 이름을 바꾸고 발전시켜나가고싶어 이건 재밌어"). 파일 · 함수 이름(guide)은 그대로.
 *  시작: "가이드톤만 기깔나게 연주해주는애면 도움이 된다 이거야?" · "가이드톤만 잡자로 끝내버리면 되려나 / 사용자가 살을 붙히고?" · "그래 그러면 해보자" · "주고받기는 만들지마봐"
 *  지키는 셋: 뼈대는 늘 가이드톤(3 · 7도, 6 코드는 6도, sus는 4도 · 3화음은 3도 하나) · 더하는 음은 다 다음 가이드톤으로 · 층(코드톤 · 꾸밈)마다 따로 켜고 끄기.
 *  예전 잼 파트너는 겉(릭 · 스타일)부터 지어 "너무 제대로 연주하려고 해서" 무너졌다
 *  - 리듬: 실제 재즈 솔로에서 센 마디 리듬(jamdata.js swing, Weimar Jazz Database · ODbL) 가운데 한 마디에 음이 1 ~ 3개인 것만, 나온 횟수만큼.
 *    두 마디를 한 묶음(프레이즈)으로: 첫 마디는 프레이즈 첫 · 가운데 마디 표, 둘째 마디는 가운데 · 끝 마디 표. 빈 마디(숨)도 실제 횟수만큼 섞인다
 *  - 되풀이와 비틀기: 다음 묶음은 반쯤 앞 묶음의 리듬을 그대로, 그 가운데 셋에 하나는 음 하나를 8분 한 칸 옮겨서
 *  - 앞당기기: 코드가 바뀌기 8분 앞(마디 끝 '4&', 마디 안에서 바뀔 때는 그 앞 &)에 음이 오면 다음 코드의 가이드톤을 반 박 먼저 (바뀌는 자리에 음이 있으면 그건 이어 끄는 것으로 친다).
 *    12-19: 전에는 마디 끝에서만 앞당겨서, 마디 안에서 코드가 바뀌기 8분 앞에 옛 코드 음을 새로 치고 다음 코드 위로 끌고 갔다
 *  - 바뀌는 자리에서 놓기 (12-19): 다음 코드 위로 끌려 들어가는 음은 그 코드의 코드톤일 때만 그대로 (공통음), 아니면 코드가 바뀌는 자리에서 놓는다
 *  - 스트레이트 (12-19, 사용자: "간단 스트레이트에 잘 어울리게 해봐봐 코드가 막 바뀌어"): 곡이 스트레이트면 리듬을 스윙 솔로 표가 아니라 코드 바뀌는 자리에서 짓는다 (straightRhythms).
 *    코드마다 첫 박에 한 음 · 넷에 하나쯤 8분 앞당김 · 네 박 코드는 가끔 3박에 한 번 더 · 다음 음까지 길게 · 네 마디 끝은 가끔 숨
 *  - 음: 코드가 바뀌면 앞 음에서 가장 가까운 가이드톤 (같은 음 → 반음 → 온음, 거리가 같으면 음역 가운데 쪽). 여덟에 하나쯤 다른 쪽 가이드톤으로 옮겨 탄다.
 *    코드가 바뀌어도 같은 음을 붙드는 공통음 줄은 가이드톤 줄의 멋이라 막지 않는다. 같은 코드 안에서는 같은 음이 쌓일수록 다른 쪽으로 (다섯에 하나 → 셋에 하나 → 둘에 하나).
 *    음역 G3 ~ D5 (55 ~ 74), 묶음마다 열에 하나는 코드가 바뀌는 자리에서 같은 음을 옥타브 위 · 아래로
 *  - 길이: 다음 음까지 남은 칸에 따라 실제로 끈 칸 수(jamdata hold)를 뽑는다. 두 박(네 칸)을 넘게 비면 그 사이는 쉼.
 *    앞당긴 음은 다음 마디 첫 박을 지나도록 (셋째 칸까지). 바퀴의 마지막 음은 바퀴 끝에서 놓는다 (다음 바퀴 첫 음과 겹치지 않게)
 *  - 꾸밈 (12-19, 사용자: "가이드톤만 쳐주니까 진짜 재미없긴하다" · "꾸밈까지 해보자" · 켜고 끄기로): 가이드톤 바로 앞 8분 칸에 그리로 들어가는 음을 붙인다.
 *    반음 아래(B♭ → B) · 감싸기(스케일 위 → 반음 아래 → 목표) · 스케일로 내려오기(위위 → 위 → 목표). 자리가 한 칸뿐이면 반음 아래나 위 하나.
 *    가이드톤 다섯에 셋쯤. 앞 음은 꾸밈이 시작하기 전에 끝낸다. 목표(가이드톤)는 늘 그대로라 "왜 이 음?"에 늘 답이 있다 (다음 가이드톤으로 들어가려고)
 *  - 코드톤 (12-19, 3층. 사용자: "3번은 코드톤이니 쫙 달라붙는음이고 / 오히려 꾸밈버튼이 안달라붙는쪽이네?!" · "만들어봐!"): 달라붙는 음. 지금은 4판 = 실제 연주자의 코드톤 빌리기(planLearned),
 *    책(ctdata.js)이 없으면 3판 코드톤 동기(planMotif). 2판은 커밋 28941dc.
 *  - [코드톤] 위의 층 (12-19 밤, planLearned 끝): [텐션](연주자가 박 위에 텐션을 친 자리에) → 양념을 위한 뼈대: [꾸밈](연주자가 접근음을 친 자리를 그 꼴대로) → [사이 음](지나가는 음 · 이웃음을 친 자리를 그 꼴대로).
 *    층마다 따로 켜고 끄고, 닻(연주자가 고른 코드톤) · 리듬 · 다음 바퀴로 넘기는 것은 그대로. 양념을 켜면 연주자의 구멍이 양념으로 (끄면 코드톤으로 메움)
 *  - 흐름 (12-19 밤, extendFlow): [코드톤]은 미리 짠 판(줄거리 · 구간)의 마디마다 세기를 따른다 — 빌릴 마디의 빽빽함 · 구간 끝 쉼 · 꾸밈 줄 · 빈칸 메우기 · 음역. 반주와는 안 엮는다
 *  - 기능 · 정석 (12-19 밤, funcOf): 책 · 곡에 기능(T · S · D · d)을 붙여 기능이 맞는 실제 마디를 빌리고(이어 가기도), 흐름 안에서 토닉은 조금 성기게 · 도미넌트는 조금 빽빽하게, 포스트밥 · 퓨전 마디는 덜
 *  - 싱코페이션 (12-19 밤): 스트레이트 · 150 아래 연주자의 16분 엇박(e · a)을 살리고, 당김 뒤 빈 정박은 안 메우고, 쉰 뒤 문장 첫 음을 가끔 앞 박 & · a로 당긴다
 *  - 기타 필인 (12-19 밤, fill): 판이 고조되는 경계 · 곡 한 바퀴 끝에서 코드톤 사다리 조각 시퀀스로 다음 구간 첫 박에 내려앉는다
 *  - 셈여림 (12-19 밤, addDynamics): 어느 줄이든 음마다 세기(vel, dB) — 실제 솔로의 강약대로, 음은 그대로
 *  - 양념 토큰 (12-19 밤, spend): [꾸밈] · [사이 음]은 흐름의 세기만큼 차오르는 토큰만큼만, 코드톤이 빨라지면 코드톤이 토큰을 먼저 쓰고 훑는 박 · 그다음 박엔 양념 없음
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const LN = () => TT.lines;
  const mod = (n, m) => ((n % m) + m) % m;
  const LO = 55, HI = 74;

  // 한 마디 음이 1 ~ 3개(또는 0개 = 숨)인 리듬 표: { first, mid, last } → [[리듬 글, 횟수]]
  let SPARSE = null;
  function sparse() {
    if (SPARSE) return SPARSE;
    const d = TT.jamData && TT.jamData.swing;
    const take = (t, empty = false) => Object.entries(t || {}).filter(([r]) => { const n = [...r].filter((c) => c === 'x').length; return n <= 3 && (empty || n >= 1); });
    SPARSE = d ? { first: take(d.first), mid: take(d.mid, true), last: take(d.last), hold: d.hold || {} } : { first: [['x.......', 1]], mid: [['x...x...', 1]], last: [['x.......', 1]], hold: {} };
    return SPARSE;
  }
  const pickW = (list, rng) => { const tot = list.reduce((s, x) => s + x[1], 0); let r = rng() * tot; for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[list.length - 1][0]; };
  const onsets = (r) => [...r].map((c, i) => (c === 'x' ? i : -1)).filter((i) => i >= 0);
  // 음 하나를 8분 한 칸 옮긴 리듬 (옮길 데가 없으면 그대로)
  function nudge(r, rng) {
    const on = onsets(r);
    if (!on.length) return r;
    const i = on[Math.floor(rng() * on.length)];
    const to = i + (rng() < 0.5 ? -1 : 1);
    if (to < 0 || to > 7 || r[to] === 'x') return r;
    const a = r.split('');
    a[i] = '.'; a[to] = 'x';
    return a.join('');
  }
  // 끈 칸 수: 다음 음까지 gap칸 남았을 때 (jamdata hold[gap][끈 칸 − 1]), gap이 6을 넘으면 6의 표로
  function holdOf(gap, rng) {
    const h = sparse().hold;
    const row = h[Math.min(6, Math.max(2, gap))];
    if (gap <= 1 || !row) return Math.max(1, Math.min(gap, 4));
    const n = pickW(row.map((c, i) => [i + 1, c]), rng);
    return Math.min(gap, n);
  }
  // 가이드톤 후보 (음역 안 모든 옥타브)
  function candidates(chord) {
    const out = [];
    LN().guideTones(chord).forEach((t, gi) => { for (let m = LO; m <= HI; m++) if (mod(m, 12) === t.pc) out.push({ midi: m, pc: t.pc, gi, degree: t.degree }); });
    return out;
  }
  function chooseTone(chord, st, changed, rng) {
    const cands = candidates(chord);
    if (!cands.length) return null;
    if (st.midi == null) { // 처음: 가운데(E4) 둘레에서
      const mid = cands.filter((c) => Math.abs(c.midi - 64) <= 6);
      const pool = mid.length ? mid : cands;
      return pool[Math.floor(rng() * pool.length)];
    }
    const gis = [...new Set(cands.map((c) => c.gi))];
    let pool = cands;
    if (!changed) { // 같은 코드 안: 대개 같은 음. 같은 음이 쌓일수록 다른 쪽 가이드톤으로 (한 번 친 뒤 다섯에 하나 · 두 번 셋에 하나 · 세 번부터 둘에 하나)
      const same = cands.filter((c) => c.pc === mod(st.midi, 12));
      const other = cands.filter((c) => c.pc !== mod(st.midi, 12));
      const p = [1 / 5, 1 / 5, 1 / 3, 1 / 2][Math.min(3, st.run || 1)];
      pool = other.length && rng() < p ? other : same.length ? same : cands;
    } else if (gis.length > 1 && rng() < 0.12) { // 코드가 바뀔 때 여덟에 하나쯤 다른 쪽 가이드톤으로 옮겨 타기
      const near = cands.slice().sort((a, b) => Math.abs(a.midi - st.midi) - Math.abs(b.midi - st.midi))[0];
      pool = cands.filter((c) => c.gi !== near.gi);
    }
    const C = (LO + HI) / 2; // 거리가 같으면 음역 가운데 쪽 (낮은 쪽만 고르면 줄이 바닥으로 흘러내린다)
    return pool.slice().sort((a, b) => Math.abs(a.midi - st.midi) - Math.abs(b.midi - st.midi) || Math.abs(a.midi - C) - Math.abs(b.midi - C))[0];
  }

  /* 스트레이트 (12-19, 사용자: "간단 스트레이트에 잘 어울리게 해봐봐 코드가 막 바뀌어"): 리듬을 스윙 솔로 표가 아니라 코드 바뀌는 자리에서 짓는다.
   *  코드마다 첫 박에 한 음 (넷에 하나쯤은 8분 앞당겨), 네 박짜리 코드는 셋에 하나쯤 3박에 한 번 더. 음은 다음 음까지 길게.
   *  네 마디 묶음의 끝 마디 마지막 음은 다섯에 둘쯤 다음 음까지의 반만 끌고 쉰다 (숨) */
  function straightRhythms(bars, starts, rng) {
    const r = bars.map(() => Array(8).fill('.'));
    const breaths = new Set();
    bars.forEach((bar, b) => bar.cells.forEach((c) => {
      const i = Math.round(c.start * 2);
      r[b][i] = 'x';
      if (c.beats >= 4 && i + 4 < 8 && rng() < 0.3) r[b][i + 4] = 'x';
    }));
    starts.forEach(({ abs }) => {
      if (abs === 0 || rng() >= 0.25) return;
      const b = Math.floor(abs / 8), pb = Math.floor((abs - 1) / 8);
      if (r[pb][(abs - 1) % 8] === 'x') return;
      r[b][abs % 8] = '.';
      r[pb][(abs - 1) % 8] = 'x';
    });
    for (let b = 3; b < bars.length; b += 4) if (rng() < 0.4) { const i = r[b].slice(0, 7).lastIndexOf('x'); if (i >= 0) breaths.add(b * 8 + i); } // 4&(앞당김)은 다음 코드와 이어지니 그 앞 음에서
    return { rhythms: r.map((x) => x.join('')), breaths };
  }

  /* 한 바퀴의 줄: bars = [{ cells: [{ chord, start(마디 안 박), beats, scale }] }] (곡의 마디 차례), nextFirst = 다음 바퀴 첫 마디의 첫 코드
   *  feel = 'swing'(스윙 솔로 리듬) · 'straight'(코드 바뀌는 자리에서 짓는 리듬)
   *  state(앞 바퀴에서 이어 받음) = { midi, chord, phrase: [리듬, 리듬], tie }. 돌려주는 것 = { bars: [[{ at, dur, midi, degree }]], state } */
  /* 셈여림 (12-19 밤, 사용자: "셈여림부터 좋다 셈여림 하고 푸시하고 끝내줘"): 음마다 세기(vel, dB)를 붙인다 — 음은 하나도 안 바꾸고 사람 손맛만.
   *  실제 솔로(Weimar, 음마다 loud_med를 앞뒤 32음의 가운데 세기와 견줌)에서 잰 것: 둘레 평균보다 1반음 높을 때마다 +0.32dB(가장 큰 요인) ·
   *  문장 꼭대기는 문장 가운데보다 +1.9dB(스윙) · +0.8(스트레이트) · 문장 끝 −0.2 ~ −0.7 · 문장 첫 음 +0.35(스윙) · 반 박 아래 짧은 음 −0.8 · 셋잇단 안쪽 −0.5 ·
   *  정박이 &보다 +0.25 · 스윙은 3박이 가장 세고 2박이 가장 여림 · 당김은 스윙 +0.26 · 스트레이트 −0.4.
   *  그대로 더하면 ±2dB로 은은하고 우리 소리는 세기에 음색이 안 바뀌어서 1.4배 해서 ±4.5dB에서 끊는다. 문장 = 한 박 넘게 쉬면 끊긴 음들 */
  function addDynamics(bars, feel) {
    const f = [];
    bars.forEach((ns, b) => ns.forEach((q) => f.push({ q, s: b * 4 + q.at })));
    f.sort((x, y) => x.s - y.s);
    const sw = feel !== 'straight';
    let a = 0;
    while (a < f.length) {
      let e = a; while (e + 1 < f.length && f[e + 1].s - f[e].s <= 1 + 1e-9) e++;
      let hi = a; for (let i = a; i <= e; i++) if (f[i].q.midi > f[hi].q.midi) hi = i;
      for (let i = a; i <= e; i++) {
        const { q, s: at } = f[i], w = f.slice(Math.max(0, i - 8), i + 9), mean = w.reduce((x, y) => x + y.q.midi, 0) / w.length;
        let db = 0.32 * Math.max(-8, Math.min(8, q.midi - mean)); // 높을수록 세게
        if (e - a >= 2) { if (i === hi) db += sw ? 0.6 : 0.3; if (i === e && i !== hi) db -= 0.4; if (i === a && i !== hi) db += sw ? 0.3 : 0.1; } // 문장 꼭대기 · 끝 · 첫 음
        if (q.dur < 0.45) db -= 0.6; // 짧은 음
        const fr = at - Math.floor(at + 1e-9), bt = Math.floor(at + 1e-9) % 4;
        if (fr < 1e-6) { db += 0.25; if (sw && bt === 2) db += 0.25; if (sw && bt === 1) db -= 0.15; } // 정박 · 스윙 3박은 세게, 2박은 조금 여리게
        else if (Math.abs(fr - 1 / 3) < 1e-6 || Math.abs(fr - 2 / 3) < 1e-6) db -= 0.35; // 셋잇단 안쪽
        else if (Math.abs(fr - 0.75) < 1e-6) db -= 0.3; // 16분 a
        const nx = f[i + 1];
        if (fr > 1e-6 && (!nx || nx.s > Math.floor(at + 1e-9) + 1 + 1e-9) && nx && nx.s - at <= 1 + 1e-9) db += sw ? 0.25 : -0.3; // 당김 (다음 정박을 비우고 넘어감)
        q.vel = Math.round(Math.max(-4.5, Math.min(4.5, db * 1.4)) * 10) / 10;
      }
      a = e + 1;
    }
    return bars;
  }
  function planCycle(bars, opts = {}) {
    const r = planCycle0(bars, opts);
    addDynamics(r.bars, opts.feel || 'swing');
    return r;
  }
  function planCycle0(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, ct = false, feel = 'swing', bpm = 0, learned = true, pass = false, ten = false, fill = false } = {}) {
    if (ct && learned && ctBook().ok) return planLearned(bars, { rng, state, nextFirst, orn, feel, bpm, pass, ten, fill }); // [코드톤] 4판: 실제 연주자의 코드톤을 빌려 친다 · [텐션] · [꾸밈] · [사이 음]은 그 위에 얹는 층
    if (ct) return planMotif(bars, { rng, state, nextFirst, orn, feel }); // 책이 없으면 3판: 코드톤 동기
    const S = sparse();
    const st = Object.assign({ midi: null, chord: null, phrase: null, tie: false, shift: false, run: 0 }, state || {});
    const out = bars.map(() => []);
    const END = bars.length * 8;
    // 코드 칸이 시작하는 자리 (바퀴 안 8분 칸): 앞당기기 · 바뀌는 자리에서 놓기에 쓴다
    const starts = [];
    bars.forEach((bar, b) => bar.cells.forEach((c) => starts.push({ abs: b * 8 + Math.round(c.start * 2), cell: c })));
    const cellAtAbs = (abs) => { let c = starts[0]; starts.forEach((x) => { if (x.abs <= abs) c = x; }); return c; };
    const nextStart = (abs) => starts.find((x) => x.abs > abs) || { abs: END, cell: nextFirst ? { chord: nextFirst } : null };
    let rhythms = [], breaths = new Set();
    const shifts = [], pairRep = [];
    if (feel === 'straight') {
      ({ rhythms, breaths } = straightRhythms(bars, starts, rng));
      for (let b = 0; b < bars.length; b += 2) shifts.push(rng() < 0.1);
    } else {
      for (let b = 0; b < bars.length; b += 2) {
        let pair, rep = null;
        if (st.phrase && rng() < 0.5) { rep = rng() < 1 / 3 ? 'nudge' : 'exact'; pair = rep === 'nudge' ? [nudge(st.phrase[0], rng), nudge(st.phrase[1], rng)] : st.phrase.slice(); }
        else pair = [pickW(S.first.concat(S.mid.filter(([r]) => r.includes('x'))), rng), pickW(S.mid.concat(S.last), rng)];
        pairRep.push(rep);
        st.phrase = pair;
        rhythms.push(pair[0], pair[1]);
        shifts.push(rng() < 0.1); // 이 묶음은 옥타브를 옮겨 볼까 (묶음마다. 12-19: 전에는 마지막 묶음 것 하나만 남아 바퀴에 한 번이었다)
      }
    }
    const chordAt = (b, beat) => { const cells = bars[b].cells; let c = cells[0]; cells.forEach((x) => { if (beat >= x.start - 1e-9) c = x; }); return c.chord; };
    // 다음 코드 위로 끌려 들어가는 음: 그 코드의 코드톤이 아니면 바뀌는 자리에서 놓는다 (12-19: 코드가 자주 바뀌는 곡에서 다섯에 하나가 다음 코드로 끌려 들어가 부딪혔다)
    const cutAtChanges = (abs, held, midi, own) => {
      for (const x of starts) {
        if (x.abs <= own) continue;
        if (x.abs >= abs + held) break;
        if (!x.cell.chord.tones.some((t) => t.pc === mod(midi, 12))) return x.abs - abs;
      }
      return held;
    };
    // 마디마다 음이 시작하는 칸 → 다음 음까지 칸 수를 알려고 한 줄로 펼친다
    const flat = [];
    bars.forEach((bar, b) => onsets(rhythms[b]).forEach((i) => flat.push({ b, i, abs: b * 8 + i })));
    const prevMidi = st.midi; // 앞 바퀴의 마지막 가이드톤 (코드톤 줄이 바퀴 첫머리에서 이어 갈 음)
    const tieSlots = new Set(st.tie ? [0] : []); // 앞당긴 음을 이어 끄는 자리: 코드톤을 새로 치지 않는다
    let tieAt = st.tie ? 0 : -1; // 앞당겨 친 음을 이어 끄는 자리 (앞 바퀴 끝에서 앞당겼으면 이 바퀴 첫 칸)
    st.tie = false;
    let phrase = -1;
    flat.forEach((x, n) => {
      if (Math.floor(x.b / 2) !== phrase) { phrase = Math.floor(x.b / 2); st.shift = shifts[phrase]; }
      const abs = x.abs;
      if (abs === tieAt) return;
      // 앞당기기: 코드가 바뀌기 8분 앞(마디 끝 4&, 마디 안에서 바뀔 때는 그 앞 &)에 음이 오면 다음 코드의 가이드톤을 먼저. 바뀌는 자리의 음은 이어 끄는 것으로 친다
      const ns = nextStart(abs);
      const ant = ns.abs === abs + 1 && !!ns.cell;
      let nx = flat[n + 1];
      if (ant && nx && nx.abs === abs + 1) nx = flat[n + 2];
      const gap = nx ? nx.abs - abs : Math.max(END - abs, ant ? 3 : 1); // 다음 음이 없으면 바퀴 끝까지 (다음 바퀴 첫 음과 겹치지 않게)
      const here = ant ? ns : cellAtAbs(abs);
      const chord = here.cell.chord;
      const changed = !st.chord || st.chord.symbol !== chord.symbol;
      let tone = chooseTone(chord, st, changed, rng);
      if (!tone) return;
      if (st.shift && changed) { // 묶음에 한 번, 같은 음을 옥타브 옆으로
        const alt = [tone.midi - 12, tone.midi + 12].filter((m) => m >= LO && m <= HI);
        if (alt.length) tone = Object.assign({}, tone, { midi: alt[Math.floor(rng() * alt.length)] });
        st.shift = false;
      }
      let held = feel === 'straight' ? Math.min(gap, 8) : holdOf(gap, rng); // 스트레이트는 다음 음까지 길게 (한 마디까지)
      if (ant) held = Math.max(held, Math.min(gap, 3)); // 앞당긴 음은 그 코드의 첫 박을 지나도록 (12-19: 8분 하나로 끊겨 첫 박이 비던 것)
      if (breaths.has(abs) && !ant) held = Math.min(held, Math.max(1, Math.floor(gap / 2))); // 숨: 다음 음까지의 반만
      held = cutAtChanges(abs, held, tone.midi, here.abs);
      out[x.b].push({ at: x.i / 2, dur: held / 2, midi: tone.midi, degree: tone.degree, ant, scale: here.cell.scale || null });
      st.run = tone.midi === st.midi ? st.run + 1 : 1;
      st.midi = tone.midi;
      st.chord = chord;
      if (ant) { if (abs + 1 >= END) st.tie = true; else { tieAt = abs + 1; tieSlots.add(abs + 1); } } // 바퀴 끝에서 앞당기면 다음 바퀴 첫 칸 음과 잇는다
    });
    if (orn) ornament(out, rng);
    return { bars: out, rhythms, state: st };
  }
  // 스케일에서 목표 바로 위 음 (스케일을 모르면 온음 위)
  const above = (m, scale) => { if (!scale || !scale.length) return m + 2; for (let d = 1; d <= 3; d++) if (scale.includes(mod(m + d, 12))) return m + d; return m + 2; };
  function ornament(out, rng) {
    const all = [];
    out.forEach((notes, b) => notes.forEach((q) => all.push(Object.assign(q, { abs: b * 8 + q.at * 2 }))));
    all.sort((a, b) => a.abs - b.abs);
    const add = [];
    all.forEach((q, j) => {
      const prev = all[j - 1];
      const room = prev ? q.abs - prev.abs - 1 : q.abs; // 앞 음이 적어도 8분 하나는 남게
      if (room < 1 || rng() > 0.6) return;
      let line;
      const r = rng();
      if (room >= 2 && r < 0.35) line = [above(q.midi, q.scale), q.midi - 1]; // 감싸기
      else if (room >= 2 && r < 0.6) { const u1 = above(q.midi, q.scale); line = [above(u1, q.scale), u1]; } // 스케일로 내려오기
      else line = [rng() < 0.8 ? q.midi - 1 : q.midi + 1]; // 반음 아래 (가끔 위)
      const start = q.abs - line.length;
      if (prev) prev.dur = Math.min(prev.dur, (start - prev.abs) / 2);
      line.forEach((m, k) => add.push({ abs: start + k, midi: m, orn: true }));
    });
    add.forEach((a) => { const b = Math.floor(a.abs / 8); if (b >= 0 && b < out.length) out[b].push({ at: (a.abs % 8) / 2, dur: 0.5, midi: a.midi, degree: '', orn: true }); });
    out.forEach((notes) => { notes.sort((a, b) => a.at - b.at); notes.forEach((q) => { delete q.abs; }); });
  }

  /* 코드톤 3판 = 코드톤 동기 (12-19, 사용자: "프레이즈가 중요한게 아닌것같아 코드톤만 사용해서 음악만들기로 최대한 뽑아내고 거기서 파생되어야 할것같아" · "맞아 그런방향이야")
   *  [코드톤]을 켜면 성긴 뼈대 대신 코드톤 동기가 줄을 이끈다. 재료는 코드톤(chord.tones: R · 3 · 5 · 7, 6 코드는 6, sus4는 4)뿐.
   *  - 동기 = 실제 솔로의 마디 리듬(음 3 ~ 6개, jamdata swing) + 아르페지오 걸음 모양(코드톤 사다리에서 몇 칸 위 · 아래: 오르기 · 내리기 · 오르고 내리기 · 건너뛰기 …)
   *  - 마디 첫 음 · 코드가 바뀌는 자리(8분 앞당김 포함)는 가이드톤(3 · 7도, 앞 음에서 가까운 쪽)에서 시작: "바뀌는 자리마다 가이드톤" 뼈대 약속은 그대로
   *  - 옮기기: 같은 동기를 다음 마디에서 그 코드의 가이드톤부터 다시 (Dm7 F A C A → G7 B D F D → Cmaj7 E G B G)
   *  - 가지치기: 두 번 말한 뒤엔 뒤집기 · 앞 절반만 · 8분 밀기 가운데 하나, 그다음은 새 동기 (한 동기 2 ~ 4마디). 동기가 끝나면 열에 셋쯤 숨 (마디 첫 가이드톤 하나만 길게)
   *  - [꾸밈]: 바뀌는 자리 가이드톤 바로 앞 8분 음을 반음 접근(아래, 가끔 위)으로 바꾼다 (안 달라붙는 음이 달라붙는 음으로 들어간다)
   *  2판(뼈대 리듬 위에 촘촘한 리듬을 겹쳐 빈칸을 코드톤으로)은 커밋 28941dc */
  const xs = (r) => [...r].filter((c) => c === 'x').length;
  let MOTIF_R = null;
  const motifRhythms = () => { if (MOTIF_R) return MOTIF_R; const d = TT.jamData && TT.jamData.swing; const all = d ? Object.entries(d.mid).concat(Object.entries(d.first)) : [['x.x.x.x.', 1]]; MOTIF_R = all.filter(([r]) => xs(r) >= 3 && xs(r) <= 6 && r[0] === 'x' || (xs(r) >= 3 && xs(r) <= 6 && r.indexOf('x') <= 2)); return MOTIF_R; };
  const SHAPES = [[[1, 1, 1], 4], [[-1, -1, -1], 4], [[1, 1, -1], 3], [[-1, -1, 1], 3], [[2, -1, 2], 2], [[-2, 1, -2], 1.5], [[1, -1, -1], 2], [[0, 1, 0], 1.5]]; // 사다리 걸음
  const CT_LO = LO - 2, CT_HI = HI + 3;
  /* 흐름이 마디 고르기를 얼마나 세게 따르나 (12-19 밤, 재 보고 정함): 세게(8 · 0.3) 따르면 긴 흐름이 실제보다 출렁이고(여덟 마디 평균의 흔들림 0.32, 실제 0.20)
   *  몰아친 뒤 한 마디 내려앉는 숨이 반으로(7%, 실제 14%) — 한 연주자의 말이 이어지는 것까지 세기로 막아서. 4 · 0.6이면 내려앉기 13% · 세기 ↔ 음 수 상관 0.56 · 잔잔 4.0음 대 꼭대기 7.8음 */
  let FLOW_K = 4; // 빌릴 마디를 고를 때 빽빽함의 자리가 세기에서 멀수록 덜
  let STYLE_W = Math.log(0.2); // 포스트밥 · 퓨전 마디를 고르는 무게 (다섯에 하나꼴, 12-19 밤 정석)
  const FN_OFF = { T: -0.1, S: 0, D: 0.06, d: 0.06, x: 0 }; // 기능의 숨: 빽빽함 자리 목표를 토닉은 조금 아래, 도미넌트는 조금 위로 (실제 박당 음 T 1.32 · S 1.5 · D 1.59)
  let TOK_A = 0.3, TOK_B = 0.5; // 양념 토큰이 박마다 차오르는 몫 = TOK_A + TOK_B × 세기 (0.03 ~ 0.6, 재 보고 정함: 빠르기 130에 양념이 마디당 잔잔 0.2 · 조금 · 쌓기 0.7 · 꼭대기 0.8)
  let FLOW_TOL = 0.6; // 같은 솔로의 다음 마디: 빽빽함의 자리가 세기에서 이만큼 안이면 일곱에 여섯 이어 가고, 그보다 어긋나면(잔잔한데 확 몰아치는 마디) 넷에 하나만
  // 코드톤 사다리에서 step칸 위(+) · 아래(−). 음역 밖으로 나가면 반대로
  function ladder(m, step, chord) {
    if (!step) return m;
    const pcs = chord.tones.map((t) => t.pc);
    const go = (dir, n) => { let x = m; while (n > 0 && Math.abs(x - m) < 24) { x += dir; if (pcs.includes(mod(x, 12))) n--; } return x; };
    let x = go(Math.sign(step), Math.abs(step));
    if (x < CT_LO || x > CT_HI) x = go(-Math.sign(step), Math.abs(step));
    return x;
  }
  function planMotif(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, feel = 'swing' } = {}) {
    const st = Object.assign({ midi: null, chord: null, phrase: null, tie: false, shift: false, run: 0, motif: null }, state || {});
    const out = bars.map(() => []);
    const END = bars.length * 8;
    const starts = [];
    bars.forEach((bar, b) => bar.cells.forEach((c) => starts.push({ abs: b * 8 + Math.round(c.start * 2), cell: c })));
    const cellAtAbs = (abs) => { let c = starts[0]; starts.forEach((x) => { if (x.abs <= abs) c = x; }); return c; };
    const nextStart = (abs) => starts.find((x) => x.abs > abs) || { abs: END, cell: nextFirst ? { chord: nextFirst } : null };
    const cutAtChanges = (abs, held, midi, own) => { for (const x of starts) { if (x.abs <= own) continue; if (x.abs >= abs + held) break; if (!x.cell.chord.tones.some((t) => t.pc === mod(midi, 12))) return x.abs - abs; } return held; };
    // 1) 마디마다: 동기의 몇 번째 말인가 · 숨
    const plan = [];
    let m = st.motif;
    for (let b = 0; b < bars.length; b++) {
      if (!m || m.said >= m.len) {
        if (m && rng() < 0.3) { plan.push({ breath: true }); m = null; continue; } // 숨: 가이드톤 하나만 길게
        m = { rhythm: pickW(motifRhythms(), rng), shape: pickW(SHAPES, rng), said: 0, len: 2 + (rng() < 0.5 ? 1 : 0) + (rng() < 0.25 ? 1 : 0) };
      }
      let r = m.rhythm, sh = m.shape;
      if (m.said === 2) { // 가지치기
        const v = rng();
        if (v < 0.4) sh = sh.map((x) => -x); // 뒤집기
        else if (v < 0.7) { const on = onsets(r), keep = on.slice(0, Math.max(2, Math.ceil(on.length / 2))); r = Array.from({ length: 8 }, (_, i) => (keep.includes(i) ? 'x' : '.')).join(''); } // 앞 절반만
        else r = nudge(r, rng); // 8분 밀기
      }
      plan.push({ rhythm: r, shape: sh, said: m.said, base: m.shape });
      m.said++;
    }
    st.motif = m;
    const rhythms = plan.map((p) => (p.breath ? 'x.......' : p.rhythm));
    // 2) 음
    const flat = [];
    bars.forEach((bar, b) => onsets(rhythms[b]).forEach((i) => flat.push({ b, i, abs: b * 8 + i })));
    let tieAt = st.tie ? 0 : -1;
    st.tie = false;
    let prev = st.midi, spanOf = null, step = 0, curBar = -1;
    const notes = [];
    flat.forEach((x, n) => {
      const abs = x.abs;
      if (abs === tieAt) return;
      const ns = nextStart(abs);
      const ant = ns.abs === abs + 1 && !!ns.cell;
      const here = ant ? ns : cellAtAbs(abs);
      const chord = here.cell.chord;
      const p = plan[x.b];
      if (x.b !== curBar) { curBar = x.b; step = 0; }
      const first = here.abs !== spanOf || step === 0; // 마디 첫 음 · 새 코드의 첫 음
      let midi, degree, kind;
      if (first) { // 가이드톤 (앞 음에서 가깝게, 동기가 갈 쪽에 자리가 남게)
        const sh = p.breath ? [0] : p.shape;
        const net = sh.reduce((a, v) => a + v, 0) * 3.5;
        const cands = candidates(chord);
        if (!cands.length) return;
        const C = (LO + HI) / 2;
        const score = (c) => (prev == null ? Math.abs(c.midi - C) : Math.abs(c.midi - prev)) + (c.midi + net > CT_HI || c.midi + net < CT_LO ? 3 : 0);
        const g = cands.slice().sort((a, b) => score(a) - score(b) || Math.abs(a.midi - C) - Math.abs(b.midi - C))[0];
        midi = g.midi; degree = g.degree; kind = 'gt';
      } else {
        midi = ladder(prev, p.shape[(step - 1) % p.shape.length], chord);
        const t = chord.tones.find((y) => y.pc === mod(midi, 12));
        degree = t ? t.degree : ''; kind = 'ct';
      }
      let nx = flat[n + 1];
      if (ant && nx && nx.abs === abs + 1) nx = flat[n + 2];
      const gap = nx ? nx.abs - abs : Math.max(END - abs, ant ? 3 : 1);
      let held = p.breath ? Math.min(gap, 8) : feel === 'straight' ? Math.min(gap, 2) : holdOf(gap, rng);
      if (ant) held = Math.max(held, Math.min(gap, 3));
      held = cutAtChanges(abs, held, midi, here.abs);
      notes.push({ abs, b: x.b, midi, degree, ant, kind, dur: held / 2, scale: here.cell.scale || null });
      prev = midi; spanOf = here.abs; step++;
      st.chord = chord;
      if (ant) { if (abs + 1 >= END) st.tie = true; else tieAt = abs + 1; }
    });
    // 3) [꾸밈]: 바뀌는 자리 가이드톤 바로 앞 8분 음을 반음 접근으로
    if (orn) notes.forEach((q, j) => {
      const pv = notes[j - 1];
      if (q.kind !== 'gt' || !pv || pv.kind === 'gt' || pv.abs !== q.abs - 1 || rng() > 0.6) return;
      pv.midi = rng() < 0.8 ? q.midi - 1 : q.midi + 1; pv.kind = 'orn'; pv.degree = '';
    });
    notes.forEach((q, j) => { const nx = notes[j + 1]; if (nx) q.dur = Math.min(q.dur, (nx.abs - q.abs) / 2); });
    notes.forEach((q) => out[q.b].push(Object.assign({ at: (q.abs % 8) / 2, dur: q.dur, midi: q.midi, degree: q.degree, ant: q.ant, scale: q.scale }, q.kind === 'ct' ? { ct: true } : q.kind === 'orn' ? { orn: true } : {})));
    if (notes.length) { st.midi = notes[notes.length - 1].midi; }
    st.run = 0;
    return { bars: out, rhythms, state: st, plan };
  }

  /* 코드톤 4판 = 실제 연주자의 코드톤 빌리기 (12-19, 사용자: "그 재량을 뭐 미디연주에서 코드톤만 뽑아내서 배운다던지 좀 꾸미는소리들을 싹 벗겨내고 배워볼수는 없으려나"
   *    · "그냥 해봐봐 반주코드 분석해서 어디에 어떤코드톤 올라가는지 잘 보고" · "알아서 잘 배워서 코드톤 연주마스터만 되어보자")
   *  코드톤 마디 책(js/ctdata.js, tools/ct-learn.py가 Weimar 재즈 솔로에서 뽑음): 마디마다 반주 코드 모양 + 음마다 '박 안 자리 · 길이 · 도수(R 3 5 7, 앞당김) · 앞 음에서 반음'.
   *  - 고르기: 내 곡의 마디마다 코드가 바뀌는 자리가 같은 실제 마디 가운데서 (갈래(메이저 · 마이너 · 도미넌트 …) · 근음 움직임 · 다음 마디 첫 코드 · 빠르기가 맞을수록 잘)
   *    같은 솔로의 다음 마디가 맞으면 이어서 (한 연주자의 말투가 이어지게). 곡의 느낌(스윙 · 스트레이트)대로 그 느낌의 솔로에서, 모자라면 다른 쪽에서
   *  - 옮기기: 그 연주자가 고른 도수를 내 코드의 같은 도수로 (없는 도수는 가까운 코드톤으로), 높낮이는 원래 음 사이 반음을 따라 (음역 F3 ~ F5)
   *    앞당김(바뀌기 반 박 안쪽에 다음 코드 음)은 다음 코드의 같은 도수로. 원래 쉰 마디는 쉰다
   *  - 원래 꾸밈음이던 자리: 앞뒤 닻을 잇는 코드톤 길로 채운다 (아래 재구성). [텐션] · [꾸밈] · [사이 음]은 맨 끝에서 그 위에 층으로 얹는다 (12-19 밤) */
  const B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+_';
  const b64 = (c) => B64.indexOf(c);
  const ROLES = ['root', 'third', 'fifth', 'seventh'];
  function famOf(chord) {
    const d = (role) => ((chord.tones.find((t) => t.role === role) || {}).degree || '').replace('♭', 'b').replace('♯', '#');
    const th = d('third'), fi = d('fifth'), se = d('seventh');
    if (th === '4') return 's';
    if (th === 'b3') return fi === 'b5' ? (se === 'b7' ? 'h' : 'o') : 'm';
    if (fi === '#5') return 'a';
    return se === 'b7' ? 'd' : 'M';
  }
  /* 기능 (12-19 밤, 사용자: "토닉 서브도미넌트 도미넌트 챙겼을까?" · "아직도 우리는 정석연주에도 한참모자라거든"): 키의 으뜸음에서 근음까지 반음(rel) · 코드 갈래(famOf) · 조로
   *  T 토닉 · S 서브도미넌트 · D 도미넌트 · d 2차 도미넌트(도미넌트 갈래 · 디미니시가 다른 자리에) · x 모름. tools/ct-learn.py의 func와 같게.
   *  메이저: T = I · vi · iii · I7(블루스) / S = IV · ii · iv · iiø · ♭VI · ♭VII7 · IV7 / D = V7 · V(3화음) · Vsus · viiø · vii° · ♭II7(트라이톤 서브)
   *  마이너: T = i · ♭III / S = iv · iiø · ♭VI · IV7 · ♭VII7 / D = V7 · V · Vsus · vii° · viiø · ♭II7 */
  function funcOf(rel, fam, mode) {
    if (rel == null || !fam) return 'x';
    const k = mod(rel, 12) + fam;
    if (mode === 'minor') {
      if (['0m', '3M'].includes(k)) return 'T';
      if (['5m', '2h', '8M', '5d', '10d'].includes(k)) return 'S';
      if (['7d', '7s', '7M', '11o', '11h', '1d'].includes(k)) return 'D';
    } else {
      if (['0M', '9m', '4m', '0d'].includes(k)) return 'T';
      if (['5M', '2m', '5m', '2h', '8M', '10d', '5d'].includes(k)) return 'S';
      if (['7d', '7s', '7M', '11h', '11o', '1d'].includes(k)) return 'D';
    }
    return fam === 'd' || fam === 'o' ? 'd' : 'x';
  }
  let CTB = null;
  function ctBook() {
    if (CTB) return CTB;
    const d = TT.ctData;
    if (!d || !d.solos || !d.solos.length) return { ok: false };
    const byPos = new Map(), info = [];
    d.solos.forEach((so, s) => {
      info[s] = so.b.map((rec, b) => {
        if (!rec) return null;
        const sp = rec.indexOf(' ');
        const [cs, nx] = rec.slice(0, sp).split('>');
        const chords = cs.split('|').map((x) => ({ pos: Number(x[0]), fam: x[1], rel: b64(x[2]), fn: x[3] || 'x' })); // fn: 그 솔로의 키에서 본 기능 (12-19 밤)
        const key = so.k + '|' + chords.map((c) => c.pos).join(',');
        if (!byPos.has(key)) byPos.set(key, []);
        byPos.get(key).push({ s, b });
        const notes = rec.slice(sp + 1);
        return { chords, nx: nx ? { fam: nx[0], rel: b64(nx[1]), fn: nx[2] || 'x' } : null, notes, n: notes.length / 4, last: notes.length ? b64(notes[notes.length - 4]) : -1 }; // n 원래 음 수 · last 마지막 음 자리(12분의 1박): 흐름이 빽빽함 · 문장 끝 쉼으로 고른다
      });
    });
    CTB = { ok: true, d, byPos, info };
    return CTB;
  }
  const notesOf = (str) => { const out = []; for (let k = 0; k + 3 < str.length; k += 4) out.push({ tick: b64(str[k]), dur: b64(str[k + 1]), code: b64(str[k + 2]), iv: b64(str[k + 3]) - 24 }); return out; }; // code: 0 ~ 3 도수 · 4 ~ 7 앞당김 · 8 + 근음에서 반음 = 코드톤 밖 (8은 코드를 모름)
  /* 코드톤 판 = 흐름 (12-19 밤, 사용자: "다 키면 또 흐름이 흐트러지네 … 호흡조절이 되게 어려운것같긴하다 / 이전 잼 파트너할땐 그래서 미리 전체적인 흐름을 짜두고 재생하는식으로 하긴했는데"
   *    → "반주는 그냥 없는거야 / 우리는 모두 에너지를 코드톤 잘치는 잼 메이트를 위해서 쓰는거야 … 전체적인 그림도 코드톤 근본으로 먼저 만들어야해" · "시작해보자!")
   *  예전 연주자 모드의 판(커밋 0bc6332 js/arrange.js)에서 줄거리 · 구간만 되살려 잼 파트너 안에서 쓴다 (반주와는 안 엮는다).
   *  - 구간: 숨 고르기 · 잔잔 · 조금 · 쌓기 · 꼭대기 · 내려놓기 (세기 −1 ~ 1). 드는 시간은 초로 고르고 빠르기로 마디로 바꿔 네 마디 단위로 (쌓기는 여덟 마디부터)
   *  - 줄거리 여덟: 산 · 쌓아 올리기 · 처음부터 뜨겁게 · 파도 · 숨 고르고 다시 · 잔잔하게 · 계단 · 꼭대기에서 버티기. 끝나면 다음 줄거리 (높게 끝났으면 대개 내려놓고 새로, 낮게 끝났으면 쌓아 가거나 가끔 확 뜨겁게, 같은 줄거리는 연달아 덜)
   *  - 세기 모양: 쌓기는 천천히 시작해 끝에서 가파르게, 내려놓기는 처음에 많이, 평평한 구간은 프레이즈(네 마디)마다 조금씩 다르고 끝으로 조금 밀고, 꼭대기의 마지막 프레이즈는 한 번 더
   *  - 판은 바퀴를 넘어 이어진다 (state.flow, 쓴 마디는 버림). 마디마다 세기를 코드톤 줄이 따른다 (planLearned: 빌릴 마디의 빽빽함 · 구간 끝 쉼 · 꾸밈 줄 · 빈칸 메우기 · 음역) */
  const FLOW_ROLES = { breath: { lv: -0.85, sec: [5, 10] }, calm: { lv: -0.55, sec: [14, 30] }, mid: { lv: 0.02, sec: [14, 30] }, build: { lv: 0.72, sec: [16, 40], ramp: 'up', from: -0.35 }, peak: { lv: 0.82, sec: [12, 28] }, down: { lv: -0.45, sec: [8, 20], ramp: 'down' } };
  const FLOW_STORIES = [
    { id: 'arch', w: 1.3, parts: ['calm', 'build', 'peak', 'down'] }, // 산
    { id: 'build', w: 1, parts: ['calm', 'build', 'peak'] }, // 쌓아 올리기
    { id: 'hot', w: 0.9, parts: ['peak', 'mid', 'down', 'calm'] }, // 처음부터 뜨겁게
    { id: 'waves', w: 0.8, scale: 0.7, parts: ['mid', 'peak', 'calm', 'build', 'peak', 'down'] }, // 파도
    { id: 'rebuild', w: 0.8, parts: ['mid', 'breath', 'build', 'peak'] }, // 숨 고르고 다시
    { id: 'calm', w: 0.55, scale: 0.85, parts: ['calm', 'mid', 'calm'] }, // 잔잔하게
    { id: 'terrace', w: 0.7, steps: true, parts: ['calm', 'mid', 'peak'] }, // 계단 (구간마다 한 번에 오른다)
    { id: 'plateau', w: 0.6, parts: ['build', 'peak', 'peak', 'down'] }, // 꼭대기에서 버티기
  ];
  function nextStory(prevId, lastI, rng, first) {
    const hi = lastI >= 0.4, lo = lastI <= -0.3;
    const W = { arch: hi ? 1.2 : 1, build: hi ? 0.8 : 1, hot: hi ? 0.55 : lo ? 0.95 : 0.7, waves: 0.75, rebuild: hi ? 0.5 : 0.75, calm: first ? 0.25 : hi ? 0.9 : lo ? 0.25 : 0.5, terrace: 0.75, plateau: hi ? 0.35 : 0.7 };
    return pickW(FLOW_STORIES.map((x) => [x, W[x.id] * x.w * (x.id === prevId ? 0.3 : 1)]), rng);
  }
  // 판을 need마디가 될 때까지 줄거리 하나씩 잇는다. fl = { lv: [마디마다 세기], role: [구간], story: [줄거리], last: { id, I } } (앞에서부터 이번 바퀴 첫 마디)
  function extendFlow(fl, need, bpm, rng) {
    const f = fl && fl.lv ? { lv: fl.lv.slice(), role: fl.role.slice(), story: fl.story.slice(), last: fl.last } : { lv: [], role: [], story: [], last: null };
    const barSec = 240 / Math.max(40, Math.min(400, bpm || 140));
    while (f.lv.length < need) {
      const so = nextStory(f.last ? f.last.id : null, f.last ? f.last.I : -0.5, rng, !f.last);
      const lens = so.parts.map((r) => { const R = FLOW_ROLES[r], sec = R.sec[0] + (R.sec[1] - R.sec[0]) * rng(); return Math.max(r === 'build' ? 8 : 4, 4 * Math.round((sec * (so.scale || 1)) / barSec / 4)); });
      let prevEnd = f.last ? f.last.I : null;
      const jit = () => (rng() - 0.5) * 0.16;
      so.parts.forEach((r, pi) => {
        const R = FLOW_ROLES[r], n = lens[pi], nxR = pi + 1 < so.parts.length ? FLOW_ROLES[so.parts[pi + 1]] : null;
        let a, e;
        if (R.ramp === 'up') { a = prevEnd != null ? Math.min(prevEnd, 0.2) : R.from + jit(); e = (nxR && nxR.lv > 0.5 ? nxR.lv - 0.1 : R.lv) + jit() * 0.5; }
        else if (R.ramp === 'down') { a = prevEnd != null ? prevEnd : 0.4; e = (nxR && !nxR.ramp ? nxR.lv + 0.05 : R.lv) + jit() * 0.5; }
        else { a = R.lv + jit(); e = a; }
        const soft = prevEnd != null && !R.ramp && !so.steps && Math.abs(a - prevEnd) < 0.3 ? prevEnd : null; // 조금 다르면 첫 두 마디에 걸쳐 잇는다 (계단 · 크게 바뀌면 한 번에)
        const off = [];
        for (let i = 0; i < n; i++) {
          const t = (i + 1) / n;
          let v;
          if (R.ramp === 'up') v = a + (e - a) * Math.pow(t, 1.5);
          else if (R.ramp === 'down') v = a + (e - a) * (1 - Math.pow(1 - t, 1.5));
          else {
            const ph = Math.floor(i / 4);
            if (off[ph] == null) off[ph] = (rng() - 0.5) * 0.08;
            v = a + 0.05 * ((i % 4) / 3) + off[ph];
            if (r === 'peak' && i >= n - 4) v += 0.06;
            if (soft != null && i < 2) v = soft + (v - soft) * ((i + 1) / 3);
          }
          f.lv.push(Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100); f.role.push(r); f.story.push(so.id);
        }
        prevEnd = f.lv[f.lv.length - 1];
      });
      f.last = { id: so.id, I: prevEnd };
    }
    return f;
  }
  function planLearned(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, feel = 'swing', bpm = 0, pass = false, ten = false, fill = false } = {}) {
    const book = ctBook();
    const st = Object.assign({ midi: null, chord: null, phrase: null, tie: false, shift: false, run: 0, src: null }, state || {});
    delete st.regLevel; // 12-19 밤: 음역은 판의 세기로 (예전 네 마디 무작위 걸음)
    const flow = extendFlow(st.flow, bars.length + 1, bpm || 140, rng); // 흐름: 이번 바퀴 마디마다 세기 (다음 바퀴 첫 마디까지)
    const lvAt = (b) => flow.lv[Math.max(0, Math.min(flow.lv.length - 1, b))], roleAt = (b) => flow.role[Math.max(0, Math.min(flow.role.length - 1, b))];
    const out = bars.map(() => []);
    const END = bars.length * 8;
    const starts = [];
    bars.forEach((bar, b) => bar.cells.forEach((c) => starts.push({ abs: b * 8 + Math.round(c.start * 2), at: b * 4 + c.start, cell: c })));
    const chordAtBeat = (beat) => { let c = starts[0]; starts.forEach((x) => { if (x.at <= beat + 1e-9) c = x; }); return c; };
    const nextAfterBeat = (beat) => starts.find((x) => x.at > beat + 1e-9) || { at: bars.length * 4, cell: nextFirst ? { chord: nextFirst } : null };
    const kind = feel === 'straight' ? 'straight' : 'swing';
    // 1) 마디마다 빌려 올 실제 마디 고르기
    const shapeOf = (b) => {
      const cells = bars[b].cells, f0 = cells[0].chord.rootPc;
      const last = cells[cells.length - 1].chord;
      const nx = b + 1 < bars.length ? bars[b + 1].cells[0].chord : nextFirst;
      const nxFn = b + 1 < bars.length ? bars[b + 1].cells[0].fn : bars[0].cells[0].fn; // 다음 마디 첫 코드의 기능 (바퀴 끝이면 다음 바퀴 첫 마디)
      return { pos: cells.map((c) => Math.round(c.start)), chords: cells.map((c) => ({ fam: famOf(c.chord), rel: mod(c.chord.rootPc - f0, 12), fn: c.fn || 'x' })), nx: nx ? { fam: famOf(nx), rel: mod(nx.rootPc - last.rootPc, 12), fn: nxFn || 'x' } : null };
    };
    /* 기능 · 정석 (12-19 밤): 기능이 맞으면 갈래보다 무겁게(2.5, 도미넌트 ↔ 2차 도미넌트는 1.5), 둘 다 알고 다르면 −1. 다음 마디 첫 코드의 기능은 반만.
     *  포스트밥 · 퓨전 연주자의 마디는 다섯에 하나꼴로 (사용자: "실제 연주자는 내가 얼터드를 챙긴놈들을 많이 넣어놔서그렇지 / 얼터드나 우주는 나중에 가야해":
     *  책에서 가장 많은 포스트밥이 박 위 코드톤 47%로 가장 바깥, 스윙 · 비밥 · 쿨 · 트래디셔널은 54 ~ 59%) */
    const fnScore = (a, b2) => (!a || !b2 || a === 'x' || b2 === 'x' ? 0 : a === b2 ? 2.5 : (a === 'D' && b2 === 'd') || (a === 'd' && b2 === 'D') ? 1.5 : -1);
    const score = (inf, so, tg) => {
      let sc = 0;
      inf.chords.forEach((x, i) => { const t = tg.chords[i]; if (!t) return; if (x.fam === t.fam) sc += 2; if (i && x.rel === t.rel) sc += 1; sc += fnScore(x.fn, t.fn); });
      if (inf.nx && tg.nx) { if (inf.nx.fam === tg.nx.fam) sc += 1; if (inf.nx.rel === tg.nx.rel) sc += 1; sc += 0.5 * fnScore(inf.nx.fn, tg.nx.fn); }
      if (so.st === 'P' || so.st === 'F') sc += STYLE_W;
      if (bpm && so.bpm) { const r = so.bpm / bpm; sc += r > 0.8 && r < 1.25 ? 1.5 : r > 0.65 && r < 1.55 ? 0.5 : -4; } // 빠르기가 너무 다르면 거의 안 고른다 (느린 발라드의 빽빽한 16분이 보통 빠르기에서 너무 빨라진다)
      return sc;
    };
    /* 흐름 (12-19 밤): 마디의 세기 lv를 후보들 안 빽빽함(원래 음 수)의 자리 q = (lv + 1) / 2로 바꿔 그 근처를 고른다 — 잔잔 · 숨 고르기면 그 연주자들이 성기게 친 마디, 꼭대기면 몰아친 마디.
     *  자리는 빠르기가 맞는 후보들 안에서 잰다 (빠르기 · 코드 모양마다 '빽빽함'이 다르니까). 구간이 끝나는 마디(내려놓기 끝 · 숨 고르기 앞)는 뒤쪽이 빈 마디(마지막 음이 2박 반 안)를 조금 더.
     *  같은 솔로의 다음 마디는 빽빽함이 세기에서 크게 어긋나지 않으면(FLOW_TOL) 일곱에 여섯 그대로 이어 간다 (연주자가 몰아친 뒤 내려앉는 숨은 그 사람 것대로) */
    const dens = (c) => book.info[c.s][c.b].n;
    let cur = st.src, prevEmpty = false;
    const pick = bars.map((bar, b) => {
      const tg = shapeOf(b);
      const posKey = tg.pos.join(',');
      const fnOff = bar.cells.reduce((a2, c) => a2 + (FN_OFF[c.fn] || 0) * c.beats, 0) / 4; // 기능의 숨: 토닉은 조금 성기게, 도미넌트는 조금 빽빽하게
      const q = Math.max(0.02, Math.min(0.98, (lvAt(b) + 1) / 2 + fnOff)), endHere = (roleAt(b) === 'down' && roleAt(b + 1) !== 'down') || (roleAt(b + 1) === 'breath' && roleAt(b) !== 'breath');
      let pool = book.byPos.get(kind + '|' + posKey) || [];
      if (pool.length < 20) pool = pool.concat(book.byPos.get((kind === 'swing' ? 'straight' : 'swing') + '|' + posKey) || []);
      if (!pool.length) pool = book.byPos.get(kind + '|0') || book.byPos.get('swing|0') || [];
      const sample = pool.length > 300 ? Array.from({ length: 300 }, () => pool[Math.floor(rng() * pool.length)]) : pool;
      const okT = sample.filter((x) => { const so = book.d.solos[x.s], r = bpm && so.bpm ? so.bpm / bpm : 1; return r > 0.65 && r < 1.55; });
      const ref = (okT.length >= 20 ? okT : sample).map(dens).sort((x, y) => x - y);
      const pct = (n) => { if (!ref.length) return 0.5; let lo = 0, eq = 0; ref.forEach((x) => { if (x < n) lo++; else if (x === n) eq++; }); return (lo + eq / 2) / ref.length; };
      const nextOf = (c) => (c && book.info[c.s] && book.info[c.s][c.b + 1] ? { s: c.s, b: c.b + 1 } : null);
      const nc = nextOf(cur);
      const ninf = nc && book.info[nc.s][nc.b];
      const fnOk = (inf2) => inf2.chords.every((x, i) => { const t = tg.chords[i]; return !t || fnScore(x.fn, t.fn) >= 0; }); // 이어 갈 마디의 기능이 내 마디와 어긋나지 않나 (12-19 밤: 연주자의 I 마디가 내 V7 자리에 오던 것)
      if (nc && ninf.chords.map((c) => c.pos).join(',') === posKey && !(prevEmpty && !ninf.notes) && rng() < (!fnOk(ninf) ? 0.1 : Math.abs(pct(ninf.n) - q) <= FLOW_TOL ? 0.85 : 0.25)) { cur = nc; prevEmpty = !ninf.notes; return nc; } // 같은 솔로의 다음 마디로 이어서
      const cands = sample.filter((c) => !(prevEmpty && !book.info[c.s][c.b].notes));
      const use = cands.length ? cands : sample;
      if (!use.length) return null;
      const c = pickW(use.map((x) => { const inf = book.info[x.s][x.b]; return [x, Math.exp(score(inf, book.d.solos[x.s], tg) - FLOW_K * Math.abs(pct(inf.n) - q) + (endHere && inf.last <= 30 ? 1.5 : 0))]; }), rng);
      cur = c; prevEmpty = !book.info[c.s][c.b].notes;
      return c;
    });
    st.src = cur;
    /* 2) 재구성 (12-19, 사용자: "걷어내기만하지말고 재구성도 좀 해봐 리듬은 그래도 8분음표 셋잇단음 이게 주가 되어야 하겠는데?")
     *  연주자에게서 가져오는 것 = 닻(어느 박에 어떤 코드톤을 짚었나) + 문장 모양(어디서 치고 어디서 쉬나). 리듬은 8분 · 셋잇단 칸에 다시 세운다:
     *  - 박마다 원래 그 박이 셋잇단 쪽(1/3 · 2/3 자리)이면 셋잇단 칸, 아니면 8분 칸 (16분 · 5잇단은 가까운 칸으로). 빠르기 170 넘게는 셋잇단 없이 8분, 260 넘게는 정박만.
     *  - 원래 꾸밈음이던 칸은 비우지 않고 앞뒤 닻을 잇는 코드톤 길로 채운다 (아르페지오, 닻이 가까우면 올라갔다 돌아오는 아치, 같은 음 되풀이 · 되돌아오기는 덜).
     *  - 문장 안(앞뒤 음이 한 박 안)에서 한두 칸만 빈 곳은 반쯤 메워 8분 · 셋잇단 줄이 이어지게. 쉼은 원래 연주자가 쉰 곳에만 (빈 마디 · 한 박 넘는 틈).
     *  - 문장 안의 음은 다음 음까지 이어 끈다 (스타카토는 원래 짧게 끊고 쉰 문장 끝에만)
     *  꾸밈 줄 둘 (마디에 하나까지, 원래 연주자가 빠르게 놀았던 마디의 다섯에 둘쯤): 둘 다 다음 박 정박의 목표(닻)에 내려앉는다
     *  - 16분 줄 (사용자가 가르쳐 줌: "16분음표는 코드톤 상행이든 하행이든 4개를 치는건데 / 3개는 16분음표 마지막껀 뭐 알아서 잘 짜봐봐8분음표든 / 1357~ 3571~ 5713~ 7135~ / 반대로도"
     *    · "아까 4음이 아니라 음 몇개 늘려도 괜찮은데??? 5음 6음 8음 … 박자에 어울리는 조합짤수있는지"): 목표를 다음 박 정박에 두고 거꾸로 맞추면 다 박에 맞는다.
     *    4음 = 'e'에서 16분 셋 · 5음 = 정박에서 한 박 가득 · 6음 = 앞 박 'a'에서 다섯 · 8음 = 'e'에서 일곱 · 9음 = 정박에서 두 박 가득 (6음 넘게는 빠르기 135 아래, 다 150 아래).
     *    5음까지는 한쪽으로 (목표 바로 아래 · 위 코드톤들), 6음부터는 올라갔다 내려와 목표에 (내려갔다 올라오기도): "너무 극단적이지 않게 옥타브도 왔다갔다". 16분은 스윙 없이.
     *  - 셋잇단 시퀀스 (사용자: "코드톤에서 3연음 시퀀스같은것도 다시 넣을까?" · "시퀀스도 좀 넣어보지 뭐"): 한 박에 코드톤 사다리 세 음, 다음 박은 시작을 한 칸 옮겨 같은 모양
     *    (C E G | E G B → G · 내리기 B G E | G E C → E). 두 박(넷에 하나는 세 박), 목표에서 거꾸로 맞춰 닻으로 들어간다. 빠르기 170 아래.
     *  음역 (사용자: "너무 극단적이지 않게 옥타브도 왔다갔다 잘 써야겠어"): 네 마디마다 음역 가운데를 낮게 · 가운데 · 높게(B♭3 · E4 · B♭4 둘레) 가운데 하나로, 한 칸씩만 옮겨 다닌다.
     *    한 박 넘게 쉰 뒤 시작하는 문장은 그 가운데 가까이에서 (문장 안에서는 안 뛴다), 채우는 길도 그쪽으로 조금 */
    const tpb = book.d.tpb || 12;
    const T = bpm || 140;
    const triOk = T <= 170, eighthOk = T <= 260;
    /* 스트레이트 16분 엇박 (12-19 밤, 사용자: "1번에서 거기에 리듬강화로 싱코페이션같은같은걸 더 공부해서 재미를 더해줘도 좋을것같아"):
     *  재구성이 박마다 8분 · 셋잇단 칸으로 반올림하면서("16분음표야 32분음표야?" 뒤) 스트레이트에서도 16분 엇박(e · a)과 4박 a 당김이 지워졌다
     *  (잼 파트너 스트레이트 e · a 6%, 실제 스트레이트 솔로 23%). 스트레이트 · 빠르기 150 아래면 연주자가 e · a에 친 박은 16분 칸(1 e & a)으로 세운다.
     *  한 박을 넷 다 채우지는 않는다 (펑크 연습의 "다 치면 바쁘다, 빼서 엇박을 만든다": 코드톤 밖 e → 코드톤 밖 & → e → & 차례로 하나를 뺀다). 스윙은 그대로 */
    const six16 = feel === 'straight' && T <= 150;
    const flat = [];
    const beatGrid = new Map(); // 박(바퀴 안) → 그 박의 칸 [0, 6] · [0, 4, 8] · [0]
    const devs = []; // 꾸밈 줄 { kind: '16' | '3', start, target, n | g }
    let lastSrc = null, devUntil = -1;
    const strong = (n) => (n.code < 8 ? 2 : 1);
    const ENDB = bars.length * 4;
    const pickLen = () => pickW([[4, 3], [5, 3]].concat(T <= 135 ? [[6, 2], [8, 1.5], [9, 1]] : []), rng);
    const devP = (lv) => (lv <= -0.2 ? 0 : Math.min(0.55, 0.12 + 0.5 * lv)); // 꾸밈 줄 몫: 조금 0.12 · 쌓기 끝 · 꼭대기 0.5 남짓 (12-19 밤 흐름, 그 전엔 늘 0.4)
    /* 기타 필인 (12-19 밤, 사용자: "또 생각나는 부분은 필인이야 이건 프레이즈? 릭 수준이긴 해서 조금 두렵긴한데..... / 스타일 바꿀때라던지 고조시킬때라던지 뭔가 할때 /
     *    한마디? 전체를 통해서 긴 문장을 말하는 경우가 있잖아 / 그냥 드럼 필인 생각해보면 어째든 어디들어가야할지 알거야 / 우린 기타친구니까 다른 반주악기가 필인을 주지 않는다고 가정하면 /
     *    우리끼리라도 챙겨야해 조금 과할수도있고 과한게 나은지 아닌지는 또 알아서 판단해서 만들어줘")
     *  실제 재즈 솔로이스트는 구간 경계에서 드럼 필인처럼 몰아치지 않는다 (형식 구간 끝 마디도 평소처럼 마디당 6.1음, 오히려 빈 마디가 5 → 10%, 다음 구간 첫 박에 내려앉기 50 → 53 ~ 55%).
     *  그래서 데이터가 아니라 신호로: 판(흐름)이 바뀌는 자리에서 다음 구간 첫 박에 내려앉는 긴 문장 (드럼 필인이 다음 구간 첫 박에 끝나듯).
     *  - 고조(판이 꼭대기로 가거나 세기가 0.35 넘게 오르는 경계): 열에 여덟 남짓, 한 마디(빠르기 150 넘으면 두 박), 올라가며
     *  - 턴어라운드(곡 한 바퀴의 끝, 구간은 그대로, 잔잔 아닐 때): 열에 셋, 두 박, 첫 코드 쪽으로 · 내려놓기(0.35 넘게 내려가는 경계): 다섯에 하나, 두 박, 내려오며
     *  - 필인끼리는 네 마디 넘게 떨어뜨린다 (바퀴를 넘어 state.lastFill). 필인 마디엔 16분 줄 · 셋잇단 시퀀스를 안 넣는다 */
    const fills = new Map();
    if (fill) {
      let lastF = st.lastFill == null ? -99 : st.lastFill;
      for (let b = 0; b < bars.length; b++) {
        if (b - lastF < 5) continue;
        const l0 = lvAt(b), l1 = lvAt(b + 1), r0 = roleAt(b), r1 = roleAt(b + 1), bound = r0 !== r1 || flow.story[b] !== flow.story[b + 1];
        let fk = null;
        if (bound && (l1 - l0 >= 0.35 || (r1 === 'peak' && r0 !== 'peak'))) fk = rng() < 0.85 ? 'up' : null;
        else if (bound && l1 - l0 <= -0.35) fk = rng() < 0.2 ? 'down' : null;
        else if (!bound && b === bars.length - 1 && l0 > -0.3) fk = rng() < 0.3 ? 'turn' : null;
        if (!fk) continue;
        const len = fk === 'up' && T <= 150 ? 4 : 2;
        fills.set(b, { kind: 'fill', fk, start: b * 4 + 4 - len, target: b * 4 + 4 });
        lastF = b;
      }
      st.lastFill = lastF - bars.length;
    }
    pick.forEach((c, b) => {
      if (!c) return;
      const joined = !!lastSrc && lastSrc.s === c.s && lastSrc.b === c.b - 1; // 같은 솔로를 이어 가는가 (아니면 첫 음은 앞 음 간격을 안 따른다)
      const src = notesOf(book.info[c.s][c.b].notes);
      const srcChords = book.info[c.s][c.b].chords;
      const famAt = (tick) => { let f = srcChords[0].fam; srcChords.forEach((x) => { if (x.pos * 12 <= tick) f = x.fam; }); return f; }; // 그 연주자 반주의 코드 갈래 (그 음이 난 박)
      const inB = (bt) => src.filter((n) => Math.floor(n.tick / 12) === bt);
      const busy = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.length >= 3 || ib.some((n) => [2, 3, 9, 10].includes(n.tick % 12)); });
      const triB = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.filter((n) => [4, 5, 7, 8].includes(n.tick % 12)).length > ib.filter((n) => [2, 3, 6, 9, 10].includes(n.tick % 12)).length; });
      if (!fills.has(b) && (busy.length || triB.length) && rng() < devP(lvAt(b))) { // 꾸밈 줄 하나 (마디마다 한 번 정한다, 흐름의 세기만큼: 잔잔 · 숨 고르기 · 내려놓기엔 없고 꼭대기에서 둘에 하나쯤)
        const kinds = [];
        if (T <= 150 && busy.length) kinds.push('16');
        if (triOk && triB.length) kinds.push('3');
        if (kinds.length) {
          const kind = kinds[Math.floor(rng() * kinds.length)], from = kind === '16' ? busy : triB, bt = from[Math.floor(rng() * from.length)], k = b * 4 + bt;
          let d = null;
          if (kind === '16') {
            const n = pickLen(), span = (n - 1) / 4, target = k + (n >= 8 ? 2 : 1);
            d = { kind, n, start: target - span, target };
          } else { const g = rng() < 0.25 ? 3 : 2; d = { kind, g, start: k, target: k + g }; }
          if (d.start >= 0 && d.start > devUntil + 1e-9 && d.target < ENDB) { devs.push(d); devUntil = d.target; }
        }
      }
      const slots = new Map();
      let carry = 0;
      for (let bt = 0; bt < 4; bt++) {
        const inBeat = inB(bt);
        const tri = triOk && triB.includes(bt);
        const has16 = six16 && !tri && inBeat.some((n) => [3, 9].includes(n.tick % 12)); // 연주자가 e · a에 친 박 (정확히 16분 자리만: 5 · 6잇단 자리까지 넣으니 a가 실제의 1.5배)
        const grid = tri ? [0, 4, 8] : has16 ? [0, 3, 6, 9] : eighthOk ? [0, 6] : [0];
        beatGrid.set(b * 4 + bt, grid);
        inBeat.forEach((n) => {
          const f = n.tick % 12;
          const g = grid.concat([12]).reduce((x, y) => (Math.abs(y - f) < Math.abs(x - f) ? y : x), 0);
          const tick = bt * 12 + g;
          if (tick >= 48) { carry += n.iv; return; } // 마디 끝을 넘으면 뺀다 (높낮이 간격은 다음 음으로)
          const had = slots.get(tick);
          if (had && strong(had) >= strong(n)) { carry += n.iv; return; } // 한 칸에 둘이면 코드톤을 남긴다
          const m = Object.assign({}, n, { tick, iv: n.iv + carry, srcTick: n.tick, srcFam: famAt(n.tick), srcRel: n.code >= 9 && n.code <= 19 ? n.code - 8 : null });
          carry = 0;
          if (had) m.iv += had.iv;
          slots.set(tick, m);
        });
      }
      for (let bt = 0; bt < 4; bt++) { // 16분 박이 넷 다 차면 하나를 뺀다 (높낮이 간격은 다음 음으로)
        if (beatGrid.get(b * 4 + bt).length !== 4 || ![0, 3, 6, 9].every((g) => slots.has(bt * 12 + g))) continue;
        const drop = [[3, true], [6, true], [3, false], [6, false]].map(([g, nct]) => { const m = slots.get(bt * 12 + g); return !nct || m.code >= 8 ? bt * 12 + g : null; }).find((x) => x != null);
        const m = slots.get(drop), nt = [...slots.keys()].filter((t) => t > drop).sort((x, y) => x - y)[0];
        slots.delete(drop);
        if (nt != null) slots.get(nt).iv += m.iv;
      }
      [...slots.values()].sort((x, y) => x.tick - y.tick).forEach((n, k) => flat.push(Object.assign(n, { b, beat: b * 4 + n.tick / 12, fresh: k === 0 && !joined })));
      lastSrc = c;
    });
    fills.forEach((fd) => { for (let i = devs.length - 1; i >= 0; i--) if (devs[i].start < fd.target - 1e-9 && devs[i].target > fd.start - 1e-9) devs.splice(i, 1); devs.push(fd); }); // 필인이 꾸밈 줄보다 먼저
    devs.sort((x, y) => x.start - y.start);
    // 꾸밈 줄 자리: 목표(다음 박 정박)에 음이 있게 하고, 줄이 차지할 곳은 비운다 (바퀴 끝 필인의 목표는 다음 바퀴 첫 박)
    devs.forEach((d) => {
      if (d.target < ENDB - 1e-9 && !flat.some((n) => Math.abs(n.beat - d.target) < 1e-9)) { const idx = flat.findIndex((n) => n.beat > d.target); const n = { tick: Math.round((d.target % 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(d.target / 4), beat: d.target, fresh: false, added: true }; if (idx < 0) flat.push(n); else flat.splice(idx, 0, n); }
      for (let i = flat.length - 1; i >= 0; i--) if (flat[i].beat > d.start - 1e-9 && flat[i].beat < d.target - 1e-9) flat.splice(i, 1);
      flat.forEach((n) => { if (Math.abs(n.beat - d.target) < 1e-9) n.devTarget = true; });
    });
    const inDev = (x, y) => devs.some((d) => x < d.target - 1e-9 && y > d.start - 1e-9); // (x, y) 사이에 꾸밈 줄이 끼어 있나
    if (st.land) { // 앞 바퀴 끝 필인이 이 바퀴 첫 박에 내려앉는다
      if (!devs.some((d) => d.start < 1e-9 && d.target > 1e-9)) {
        let n0 = flat.find((n) => n.beat < 1e-9);
        if (!n0) { n0 = { tick: 0, dur: 6, code: 0, iv: 0, b: 0, beat: 0, fresh: true, added: true }; flat.unshift(n0); }
        n0.landMidi = st.land.midi; n0.devTarget = true;
      }
      delete st.land;
    }
    // 문장 안에서 한두 칸만 빈 곳: 흐름의 세기만큼 메운다 (잔잔이면 거의 안, 조금이면 넷에 하나, 꼭대기면 반 남짓 · 그 전엔 늘 반. 새 칸은 원래 꾸밈음 자리처럼 코드톤 길로)
    const gapP = (lv) => Math.max(0, Math.min(0.6, 0.25 + 0.4 * lv));
    const gridAt = (beat) => beatGrid.get(Math.floor(beat + 1e-9)) || [0, 6];
    const between = (x, y) => { const out2 = []; for (let bt = Math.floor(x + 1e-9); bt <= Math.floor(y - 1e-9); bt++) gridAt(bt).forEach((g) => { const at = bt + g / 12; if (at > x + 1e-9 && at < y - 1e-9) out2.push(at); }); return out2; };
    for (let i = flat.length - 2; i >= 0; i--) {
      const p0 = flat[i], q0 = flat[i + 1];
      if (q0.beat - p0.beat > 1 + 1e-9 || q0.fresh || inDev(p0.beat, q0.beat)) continue;
      const gaps = between(p0.beat, q0.beat).filter((at) => {
        const fr = at - Math.floor(at + 1e-9);
        if (gridAt(at).length === 4) return false; // 16분 박은 메우지 않는다 (연주자의 엇박 리듬 그대로, 넷 다 차지 않게)
        if (fr < 1e-6 && p0.beat - Math.floor(p0.beat + 1e-9) > 0.4 && at - p0.beat <= 0.5 + 1e-9) return false; // 당김: & · a(셋잇단 셋째)에서 다음 정박 위로 넘어가는 음 뒤의 빈 정박은 그대로 (12-19 밤)
        return true;
      });
      if (!gaps.length || gaps.length > 2 || rng() > gapP(lvAt(Math.floor(p0.beat / 4)))) continue;
      flat.splice(i + 1, 0, ...gaps.map((at) => ({ tick: Math.round((at - Math.floor(at / 4) * 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(at / 4), beat: at, fresh: false, added: true })));
    }
    /* 당겨 들어가기 (12-19 밤 싱코페이션, 사용자: "리듬강화로 싱코페이션같은같은걸 더 공부해서 재미를 더해줘도 좋을것같아"):
     *  실제 솔로는 쉰 뒤 문장을 엇박에서 여는 일이 많은데(스트레이트 62% · 스윙 68%) 잼 파트너는 49% · 43% — 재구성이 a 못갖춘마디를 다음 정박으로 반올림해서.
     *  한 박 반 넘게 쉰 뒤 정박에서 여는 문장의 첫 음(연주자가 고른 코드톤)을 둘에 하나쯤 앞 박의 &(스트레이트는 a도, 실제 당김 & 54 · a 43%)로 당긴다 (셋에 하나로는 49 → 52%, 둘에 하나로 53 · 56%).
     *  그 박이 셋잇단 박이면 셋잇단 셋째로. 코드가 바뀌는 자리를 당기면 다음 코드의 음(앞당김)으로 */
    for (let i = 0; i < flat.length; i++) {
      const n = flat[i], pv = flat[i - 1];
      if (n.code >= 4 || n.added || Math.abs(n.beat - Math.round(n.beat)) > 1e-9 || n.beat < 1 || n.devTarget) continue;
      if (pv && n.beat - pv.beat <= 1.5 + 1e-9) continue; // 쉰 뒤 문장 첫 음만 (당긴 뒤에도 한 박은 쉬게)
      if (rng() > 0.5 || inDev(n.beat - 1, n.beat)) continue;
      const pb = n.beat - 1, g = gridAt(pb), tri = g.length === 3;
      const off = tri ? 1 / 3 : six16 && g.length !== 1 && rng() < 0.43 ? 0.25 : g.length === 1 ? 0 : 0.5;
      if (!off) continue;
      const at = n.beat - off;
      if (off === 0.25 && g.length === 2) beatGrid.set(pb, [0, 3, 6, 9]); // 8분 박에 16분 a가 들어오면 그 박은 16분 칸으로
      const chg = starts.some((x) => Math.abs(x.at - n.beat) < 1e-9 && x.at > 0);
      if (chg) n.code += 4; // 앞당김: 다음 코드의 같은 도수
      n.beat = at; n.b = Math.floor(at / 4); n.tick = Math.round((at - n.b * 4) * 12); n.pushed = true;
    }
    // 음역 (12-19 밤 흐름): 판의 세기를 따라 가운데를 옮긴다 — 숨 고르기 · 잔잔은 낮게(B♭3 둘레), 조금은 가운데(E4), 꼭대기는 높게(B♭4 둘레), 쌓기는 올라가고 내려놓기는 내려온다.
    //  그 전엔 네 마디마다 낮게 · 가운데 · 높게를 무작위로 한 칸씩 걸었다
    const cenOf = (b) => Math.max(58, Math.min(70, 64 + 6.5 * lvAt(b)));
    const centers = [];
    for (let g = 0; g * 4 < bars.length; g++) { let sum = 0, k = 0; for (let b = g * 4; b < Math.min(bars.length, g * 4 + 4); b++) { sum += cenOf(b); k++; } centers.push(Math.round((sum / k) * 10) / 10); }
    const centerAt = (beat) => cenOf(Math.min(bars.length - 1, Math.max(0, Math.floor(beat / 4))));
    // 닻: 그 연주자가 고른 도수를 내 코드로, 높낮이는 원래 간격을 따라 (한 박 넘게 쉰 뒤 시작하는 문장은 그 네 마디 음역 가운데 가까이에서)
    let prev = st.midi, prevBeat = -9;
    const inRange = (pc, near) => { let best = null; for (let m = CT_LO; m <= CT_HI; m++) if (mod(m, 12) === pc && (best == null || Math.abs(m - near) < Math.abs(best - near))) best = m; return best; };
    // 문장 조각(쉼 · 다른 솔로로 갈아타는 이음매 사이)을 한 옥타브 옮겨서 그 네 마디 음역 가운데에 3반음 넘게 가까워지면 조각째 옮긴다 (안의 모양은 그대로, 이음매의 뜀은 한 옥타브 안)
    let seg = [], segPrev = null;
    const closeSeg = () => {
      const an = seg.filter((x) => x.midi != null);
      if (an.length >= 2) {
        const mean = an.reduce((a2, x) => a2 + x.midi, 0) / an.length, cen = centerAt(seg[0].beat);
        const okSh = (sh) => an.every((x) => x.midi + sh >= CT_LO && x.midi + sh <= CT_HI) && (segPrev == null || Math.abs(an[0].midi + sh - segPrev) <= 12);
        const sh = [-12, 12].filter(okSh).sort((x, y) => Math.abs(mean + x - cen) - Math.abs(mean + y - cen))[0];
        if (sh != null && Math.abs(mean + sh - cen) < Math.abs(mean - cen) - 3) { seg.forEach((x) => { if (x.midi != null) x.midi += sh; x.pred += sh; }); prev = an[an.length - 1].midi; } // 옮겨서 3반음 넘게 가까워질 때만
      }
      seg = [];
    };
    flat.forEach((n) => {
      if (n.fresh || prev == null || n.beat - prevBeat > 1 + 1e-9) { closeSeg(); segPrev = prev; }
      seg.push(n);
      const ant = n.code >= 4 && n.code < 8;
      const here = ant ? nextAfterBeat(n.beat) : chordAtBeat(n.beat);
      const chord = (here.cell || chordAtBeat(n.beat).cell).chord;
      const rest = prev == null || n.beat - prevBeat > 1 + 1e-9;
      const pred = rest ? centerAt(n.beat) : n.fresh ? prev : prev + n.iv;
      let midi = null;
      if (n.code < 8) {
        const t = chord.tones.find((x) => x.role === ROLES[n.code % 4]);
        midi = t ? inRange(t.pc, pred) : chord.tones.map((x) => inRange(x.pc, pred)).sort((x, y) => Math.abs(x - pred) - Math.abs(y - pred))[0];
        if (n.fresh && !rest && prev != null && t) { // 다른 솔로로 갈아타는 이음매: 앞 음에서 한 옥타브 안이면 그 네 마디 음역 가운데 쪽으로 (12-19: 줄이 늘 E4 둘레에 머물렀다)
          const cen = centerAt(n.beat), cands = [];
          for (let m = CT_LO; m <= CT_HI; m++) if (mod(m, 12) === t.pc && Math.abs(m - prev) <= 12) cands.push(m);
          if (cands.length) midi = cands.sort((x, y) => Math.abs(x - cen) - Math.abs(y - cen) || Math.abs(x - prev) - Math.abs(y - prev))[0];
        }
      }
      if (n.landMidi != null) midi = chord.tones.map((x) => inRange(x.pc, n.landMidi)).sort((x, y) => Math.abs(x - n.landMidi) - Math.abs(y - n.landMidi))[0]; // 앞 바퀴 끝 필인이 내려앉는 음
      n.midi = midi; n.ant = ant; n.chord = chord; n.own = ant ? here.at : chordAtBeat(n.beat).at; n.pred = pred;
      if (midi != null) { const t = chord.tones.find((x) => x.pc === mod(midi, 12)); n.degree = t ? t.degree : ''; prev = midi; } else prev = pred;
      prevBeat = n.beat;
    });
    closeSeg();
    /* 멜로디답게 (12-19, 사용자: "무식하게(?) 같은음 막 갈기는거라던지 … 이런걸 줄이고 멜로디컬하게 하려면" · "시작!"):
     *  잰 것 (Weimar 스윙 솔로 382개와 같은 잣대): 같은 음 연달음 9% (실제 4%) · A B A 왔다 갔다 18% (12%) · 꺾임 44% (38%) · 1 ~ 2반음 걸음 17% (57%, 대부분 지나가는 음이라 코드톤만으론 22%)
     *  - 닻끼리 같은 음: 원래 연주자가 일부러 되풀이했으면(원래 간격 0) 두 번까지, 옮기다 우연히 겹쳤으면 원래 가던 쪽의 다음 코드톤으로 */
    { let last = null, lastRep = false;
      flat.forEach((n) => {
        if (n.midi == null) { last = null; return; }
        if (last && n.beat - last.beat <= 1 + 1e-9 && n.midi === last.midi && !n.fresh && (n.iv !== 0 || lastRep)) {
          const pcs = n.chord.tones.map((t) => t.pc), dir = Math.sign(n.iv) || (last.midi >= centerAt(n.beat) ? -1 : 1);
          let x = n.midi, moved = null;
          for (let k = 0; k < 12 && moved == null; k++) { x += dir; if (x >= CT_LO && x <= CT_HI && pcs.includes(mod(x, 12))) moved = x; }
          if (moved == null) { x = n.midi; for (let k = 0; k < 12 && moved == null; k++) { x -= dir; if (x >= CT_LO && x <= CT_HI && pcs.includes(mod(x, 12))) moved = x; } }
          if (moved != null) { n.midi = moved; const t = n.chord.tones.find((y) => y.pc === mod(moved, 12)); n.degree = t ? t.degree : ''; lastRep = false; }
          else lastRep = true;
        } else lastRep = !!last && n.midi === last.midi;
        last = n;
      }); }
    // 원래 꾸밈음 칸 · 새로 메운 칸: 앞뒤 닻을 잇는 코드톤 길 (빔 서치)
    //  - 채우는 길: 같은 음(4) · 앞앞 음으로 돌아가기(1.5) · 꺾기(0.9) · 5반음 넘게 뛴 뒤 같은 쪽으로 또(1.2)를 덜, 코드톤끼리 붙은 1 ~ 2반음 걸음(7 ↔ 1 같은)은 거의 그냥
    const STEP = [4, 0.1, 0.05, 0, 0, 0.3, 0.9, 1.3];
    for (let i = 0; i < flat.length; i++) {
      if (flat[i].midi != null) continue;
      let j = i;
      while (j + 1 < flat.length && flat[j + 1].midi == null) j++;
      const run = flat.slice(i, j + 1);
      const A = i > 0 && !run[0].fresh ? flat[i - 1] : null, B = j + 1 < flat.length && !flat[j + 1].fresh ? flat[j + 1] : null;
      const pre = i > 1 && A ? flat[i - 2].midi : null, d0 = A && pre != null ? A.midi - pre : 0;
      let beam = [{ seq: [], last: A ? A.midi : null, before: pre, dir: Math.sign(d0), leap: Math.abs(d0) >= 5 ? Math.sign(d0) : 0, sc: 0 }];
      run.forEach((n) => {
        const pcs = n.chord.tones.map((t) => t.pc), cen = centerAt(n.beat);
        const nxt = [];
        beam.forEach((bm) => {
          for (let m = CT_LO; m <= CT_HI; m++) {
            if (!pcs.includes(mod(m, 12))) continue;
            let sc = bm.sc + Math.abs(m - n.pred) * 0.06 + Math.abs(m - cen) * 0.08 + rng() * 0.15, dir = bm.dir, leap = 0;
            if (bm.last != null) {
              const d = m - bm.last, ad = Math.abs(d);
              if (ad > 7) continue;
              sc += STEP[ad];
              const s2 = Math.sign(d);
              if (s2 && dir && s2 !== dir) sc += 0.9; // 꺾기는 덜 (지그재그)
              if (s2 && bm.leap && s2 === bm.leap) sc += 1.2; // 크게 뛴 뒤엔 되돌아오게
              if (s2) dir = s2;
              if (ad >= 5) leap = s2;
              if (bm.before != null && m === bm.before) sc += 1.5; // 앞앞 음으로 되돌아오기(A B A)는 덜
            }
            nxt.push({ seq: bm.seq.concat([m]), last: m, before: bm.last, dir, leap, sc });
          }
        });
        nxt.sort((x, y) => x.sc - y.sc);
        beam = nxt.slice(0, 32);
      });
      if (B) beam.forEach((bm) => { const ad = Math.abs(B.midi - bm.last), s2 = Math.sign(B.midi - bm.last); bm.sc += (ad === 0 ? 3 : ad <= 2 ? 0 : ad <= 4 ? 0.25 : ad <= 7 ? 1.2 : 5) + (bm.before != null && B.midi === bm.before ? 1.5 : 0) + (s2 && bm.leap && s2 === bm.leap ? 0.8 : 0); });
      beam.sort((x, y) => x.sc - y.sc);
      const best = beam[0];
      run.forEach((n, k) => { n.midi = best ? best.seq[k] : null; if (n.midi != null) { const t = n.chord.tones.find((x) => x.pc === mod(n.midi, 12)); n.degree = t ? t.degree : ''; } });
      i = j;
    }
    // 꾸밈 줄 끼우기: 목표에서 거꾸로 (음마다 그 자리 코드의 사다리로)
    const ladder = (chord, m, dir) => { const pcs = chord.tones.map((t) => t.pc); let x = m; for (let k = 0; k < 30; k++) { x += dir; if (pcs.includes(mod(x, 12))) return x; } return m + dir; };
    const fits = (ms) => ms.every((m) => m >= CT_LO && m <= CT_HI);
    /* 필인 음: 코드톤 사다리 조각(8분 · 16분은 넷, 셋잇단은 셋)을 조각마다 한 칸씩 옮겨 가며 목표(다음 구간 첫 박)에 내려앉는다 — 가르쳐 준 16분 줄 · 셋잇단 시퀀스를 이은 꼴.
     *  고조는 올라가며, 내려놓기는 내려오며, 턴어라운드는 음역 가운데 쪽으로. 리듬은 8분, 스윙은 가끔(150 아래 다섯에 둘) 셋잇단(두 박), 느린 스트레이트(115 아래)는 둘에 하나 마지막 박을 16분으로 */
    const stepFrom = (chord, m, k, dir) => { let x = m; for (let i = 0; i < k; i++) x = ladder(chord, x, dir); return x; };
    const makeFill = (d) => {
      const cross = d.target >= ENDB - 1e-9;
      const tgt = cross ? null : flat.find((n) => Math.abs(n.beat - d.target) < 1e-9 && n.midi != null);
      const before = flat.filter((n) => n.beat < d.start - 1e-9 && n.midi != null).pop();
      const ref = before ? before.midi : centerAt(d.start);
      const dd = d.fk === 'up' ? 1 : d.fk === 'down' ? -1 : ref > centerAt(d.start) + 2 ? -1 : 1;
      let tm = tgt ? tgt.midi : null;
      if (tm == null && cross && nextFirst) { const want = centerAt(d.start) + dd * 4; tm = nextFirst.tones.map((x) => inRange(x.pc, want)).sort((x, y) => Math.abs(x - want) - Math.abs(y - want))[0]; }
      if (tm == null) return;
      const tri = feel !== 'straight' && T <= 150 && rng() < 0.4, last16 = feel === 'straight' && T <= 115 && rng() < 0.5;
      const start = tri ? d.target - 2 : d.start, pos = [];
      for (let bt = start; bt < d.target - 1e-9; bt++) { const subs = tri ? [0, 1 / 3, 2 / 3] : last16 && bt + 1 >= d.target - 1e-9 ? [0, 0.25, 0.5, 0.75] : [0, 0.5]; subs.forEach((f) => pos.push({ beat: bt + f, len: subs[1] })); }
      const cs = tri ? 3 : 4, N = pos.length, ms = new Array(N);
      for (let i = N - 1; i >= 0; i--) { const fromEnd = N - 1 - i, j = Math.floor(fromEnd / cs), k = j + (fromEnd % cs) + 1; ms[i] = stepFrom(chordAtBeat(pos[i].beat).cell.chord, tm, k, -dd); } // 끝에서 j번째 조각의 음 = 목표에서 (j + 조각 안 자리 + 1)칸
      if (ms.some((m) => m < CT_LO - 2 || m > CT_HI + 3) || (before && ms[0] === before.midi && N < 3)) return;
      for (let i = flat.length - 1; i >= 0; i--) if (flat[i].beat > d.start - 1e-9 && flat[i].beat < d.target - 1e-9) flat.splice(i, 1);
      const at0 = flat.findIndex((n) => n.beat > d.start - 1e-9);
      flat.splice(at0 < 0 ? flat.length : at0, 0, ...pos.map((x, i) => { const c2 = chordAtBeat(x.beat); const t = c2.cell.chord.tones.find((y) => y.pc === mod(ms[i], 12)); return { tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x.beat / 4), beat: x.beat, midi: ms[i], degree: t ? t.degree : '', chord: c2.cell.chord, own: c2.at, devLen: x.len, dev: 'fill', fillN: d.fk, sxf: x.len === 0.25 }; }));
      if (cross) st.land = { midi: tm };
    };
    devs.forEach((d) => {
      if (d.kind === 'fill') { makeFill(d); return; }
      const tgt = flat.find((n) => Math.abs(n.beat - d.target) < 1e-9 && n.midi != null);
      if (!tgt) return;
      const before = flat.filter((n) => n.beat < d.start - 1e-9 && n.midi != null).pop();
      const ref = before ? before.midi : tgt.midi;
      let opts = [];
      if (d.kind === '16') {
        const m = d.n - 1, pos = Array.from({ length: m }, (_, i) => d.start + 0.25 * i), chordAt = (i) => chordAtBeat(pos[i]).cell.chord;
        const oneWay = (dir) => { const out2 = []; let x = tgt.midi; for (let i = m - 1; i >= 0; i--) { x = ladder(chordAt(i), x, -dir); out2.unshift(x); } return out2; }; // dir 쪽으로 가서 목표에 (목표 바로 아래 · 위부터 거꾸로)
        const arch = (dir) => { // dir 쪽으로 올라갔다(내려갔다) 돌아와 목표에
          const t = Math.floor(m / 2), tail = [];
          let x = tgt.midi;
          for (let i = m - 1; i >= m - t; i--) { x = ladder(chordAt(i), x, dir); tail.unshift(x); } // 목표의 dir 쪽 이웃부터 거꾸로
          let peak = ladder(chordAt(m - t - 1), tail[0], dir);
          const head = [peak];
          for (let i = m - t - 2; i >= 0; i--) { peak = ladder(chordAt(i), peak, -dir); head.unshift(peak); }
          return head.concat(tail);
        };
        opts = d.n <= 5 ? [oneWay(1), oneWay(-1)] : [arch(1), arch(-1)];
        opts = opts.filter(fits).map((ms) => ms.map((mm, i) => ({ beat: pos[i], midi: mm, len: 0.25, six: true })));
      } else {
        const g = d.g, chordAt = (i) => chordAtBeat(d.start + i + 0.5).cell.chord;
        const seq = (dir) => { const starts2 = new Array(g); let x = tgt.midi; for (let i = g - 1; i >= 0; i--) { x = ladder(chordAt(i), x, -dir); starts2[i] = x; } const out2 = []; starts2.forEach((s0, i) => { let y = s0; out2.push(y); y = ladder(chordAt(i), y, dir); out2.push(y); y = ladder(chordAt(i), y, dir); out2.push(y); }); return out2; };
        opts = [seq(1), seq(-1)].filter(fits).map((ms) => ms.map((mm, i) => ({ beat: d.start + Math.floor(i / 3) + (i % 3) / 3, midi: mm, len: 1 / 3, tri: true })));
      }
      if (!opts.length) return;
      const cen = centerAt(d.start), mean = (o) => o.reduce((a2, x) => a2 + x.midi, 0) / o.length;
      const cost = (o) => Math.abs(o[0].midi - ref) + 0.5 * Math.abs(mean(o) - cen) + (before && o[0].midi === before.midi ? 6 : 0); // 앞 음에서 가깝게(같은 음은 말고), 음역 가운데 쪽으로
      opts.sort((x, y) => cost(x) - cost(y));
      const use = opts.length > 1 && rng() < 0.25 ? opts[1] : opts[0];
      const at0 = flat.findIndex((n) => n.beat > d.start - 1e-9);
      flat.splice(at0 < 0 ? flat.length : at0, 0, ...use.map((x) => { const c2 = chordAtBeat(x.beat); const t = c2.cell.chord.tones.find((y) => y.pc === mod(x.midi, 12)); return { tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x.beat / 4), beat: x.beat, midi: x.midi, degree: t ? t.degree : '', chord: c2.cell.chord, own: c2.at, devLen: x.len, six: !!x.six, tri3: !!x.tri, dev: d.kind }; }));
    });
    // 꾸밈 줄의 목표는 적어도 8분: 바로 뒤 반 박 안의 채운 음(원래 꾸밈음 · 메운 칸)은 비킨다 (닻은 그대로)
    flat.forEach((n, i) => { if (!n.devTarget) return; for (let j = i + 1; j < flat.length && flat[j].beat < n.beat + 0.5 - 1e-9; ) { if (flat[j].code >= 8 && !flat[j].dev) flat.splice(j, 1); else j++; } });
    const played = flat.filter((n) => n.midi != null);
    // 길이: 문장 안(다음 음이 한 박 안)이면 다음 음까지 이어서, 문장 끝이면 원래 길이 (그래도 한 칸은) · 다음 코드와 부딪히면 바뀌는 자리에서
    const cutAt = (n, end) => { for (const x of starts) { if (x.at <= n.own + 1e-9 || x.at >= end - 1e-9) continue; if (!x.cell.chord.tones.some((t) => t.pc === mod(n.midi, 12)) && !n.orn) return x.at; } return end; };
    played.forEach((n, i) => {
      const nx = played[i + 1];
      let end = n.dev ? n.beat + n.devLen : nx && nx.beat - n.beat <= 1 + 1e-9 ? nx.beat : n.beat + Math.max(0.5, Math.max(1, n.dur) / tpb);
      if (nx) end = Math.min(end, nx.beat);
      n.end0 = Math.min(end, bars.length * 4);
      n.len = Math.max(1 / tpb, cutAt(n, n.end0) - n.beat);
    });
    const lastCt = played.length ? played[played.length - 1] : null, ctLast = lastCt ? lastCt.midi : null; // 다음 바퀴로 넘기는 마지막 음 (층을 켜도 코드톤 줄 그대로)
    /* 양념 토큰 (12-19 밤, 사용자: "양념들이 코드톤 자체에서 빨라질때는 안써야해 / 그러니까 양념 토큰이 있다고하면 / 코드톤 16분음표로 훑는거나오면 양념토큰을 코드톤이 소모해서 못쓰는거야 /
     *    토큰개념은 그냥 설명하려고 한거고 네가 좋은기준 만들어서 하면좋을것같아")
     *  - 토큰은 박마다 흐름의 세기만큼 차오른다: 0.3 + 0.5 × lv (잔잔 · 숨 고르기 0.03 = 여덟 마디에 하나 · 조금 0.3 = 마디에 하나 남짓 · 꼭대기 0.6 = 마디에 둘 남짓), 두 개까지 쌓인다
     *  - 코드톤 줄이 훑으면 코드톤이 먼저 쓴다: 16분 줄 박은 둘 · 셋잇단 시퀀스 박은 하나 · 그 밖에도 한 박에 넷이면 하나(다섯이면 둘). 모자라면 빚(넷까지)이 되고 갚을 때까지 양념은 못 나온다
     *    (처음엔 셋잇단 박마다 하나를 썼는데, 양념이 연주자의 구멍으로 가면서(양념을 위한 뼈대) 스윙의 보통 결인 셋잇단까지 막아 양념이 말라서 뺐다)
     *    (두 박짜리 16분 줄 뒤엔 꼭대기에서도 한 마디쯤 쉰다)
     *  - 코드톤이 훑는 박(16분 줄 · 셋잇단 시퀀스 · 한 박에 넷)과 그다음 박에는 토큰과 상관없이 양념을 안 넣는다
     *  - 양념 음 하나 = 토큰 하나. [꾸밈]이 먼저(목표 고르는 차례대로), [사이 음]이 남은 것을. [텐션]은 음을 더하지 않고 연주자 자리의 높이만 바꿔서 안 쓴다
     *  - 다음 바퀴로는 코드톤 줄만으로 센 남은 토큰을 넘긴다 (층을 켜고 꺼도 다음 바퀴가 같게) */
    const NB = bars.length * 4;
    const ctOn = new Array(NB).fill(0), fastB = new Array(NB).fill(false), devB = new Array(NB).fill(0);
    played.forEach((n) => { const t = Math.floor(n.beat + 1e-9); if (t >= 0 && t < NB) { ctOn[t]++; if (n.dev || n.six || n.tri3) { fastB[t] = true; devB[t] = Math.max(devB[t], n.six ? 2 : 1); } } });
    for (let t = 0; t < NB; t++) if (ctOn[t] >= 4) fastB[t] = true; // 16분 빠르기(한 박에 넷)면 막는다
    // 코드톤이 쓰는 토큰: 훑기(16분 줄 박 둘 · 셋잇단 시퀀스 박 하나) · 한 박에 넷부터 (12-19 밤 양념 뼈대: 연주자 결인 셋잇단 박은 공짜)
    const costB = ctOn.map((c, t) => Math.max(devB[t], c - 3, 0)), refB = Array.from({ length: NB }, (_, t) => Math.max(0.03, Math.min(0.6, TOK_A + TOK_B * lvAt(Math.floor(t / 4)))));
    const TOK_CAP = 2, TOK_FLOOR = -4, tok0 = st.tok == null ? TOK_CAP : st.tok;
    const spent = new Map(); // 박 → 쓴 토큰
    const tokSim = (extra) => { let bk = tok0; for (let t = 0; t < NB; t++) { const av = Math.max(TOK_FLOOR, Math.min(TOK_CAP, bk + refB[t] - costB[t])), sp = (spent.get(t) || 0) + (extra.get(t) || 0); if (sp > 0 && sp > av + 1e-9) return false; bk = av - sp; } return true; };
    const spend = (times) => { // 양념 음들(박 자리)이 토큰을 쓸 수 있나 — 되면 쓴다
      const ex = new Map();
      for (const s0 of times) { const t = Math.floor(s0 + 1e-9); if (t < 0 || t >= NB || fastB[t] || (t > 0 && fastB[t - 1])) return false; ex.set(t, (ex.get(t) || 0) + 1); }
      if (!tokSim(ex)) return false;
      ex.forEach((v, t) => spent.set(t, (spent.get(t) || 0) + v));
      return true;
    };
    let tokEnd = tok0; for (let t = 0; t < NB; t++) tokEnd = Math.max(TOK_FLOOR, Math.min(TOK_CAP, tokEnd + refB[t] - costB[t]));
    /* 층 (12-19): [텐션] → [꾸밈] → [사이 음] 차례로 코드톤 줄 위에 얹는다. 코드톤 줄(닻 · 채운 길 · 꾸밈 줄 · 다음 바퀴로 넘기는 것)은 어느 층을 켜고 꺼도 그대로.
     *  층마다 주사위를 따로(자리마다 정해지게) 굴려서, 한 층을 켜고 꺼도 다른 층은 그 층이 차지한 자리 말고는 그대로 */
    const hashRng = (seed) => (k, salt) => { let h = (seed ^ Math.imul(k + 7, 0x9E3779B1) ^ Math.imul(salt + 3, 0x85EBCA77)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const rO = hashRng(Math.floor(rng() * 4294967296)), rP = hashRng(Math.floor(rng() * 4294967296)); // 늘 둘 다 뽑아 둔다
    const keyOf = (beat) => Math.round(beat * 12);
    const onBeat = (x) => Math.abs(x - Math.round(x)) < 1e-9;
    const near1 = (a, b) => b - a <= 1 + 1e-9; // 한 박 안 (문장 안)
    const bump = (map, k) => map.set(k, (map.get(k) || 0) + 1);
    // 스케일: 그 칸의 스케일(앱이 넘김: 고른 스케일, 없으면 키에 맞춘 스케일), 없으면 코드 종류의 기본 스케일
    const FAMSCALE = { M: [0, 2, 4, 5, 7, 9, 11], d: [0, 2, 4, 5, 7, 9, 10], m: [0, 2, 3, 5, 7, 9, 10], h: [0, 1, 3, 5, 6, 8, 10], o: [0, 2, 3, 5, 6, 8, 9, 11], a: [0, 2, 4, 6, 8, 10], s: [0, 2, 4, 5, 7, 9, 10] };
    const scaleAt = (beat) => { const c = chordAtBeat(beat).cell; if (c.scale && c.scale.length >= 5) return c.scale; return (FAMSCALE[famOf(c.chord)] || FAMSCALE.M).map((x) => mod(x + c.chord.rootPc, 12)); };
    /* [텐션] (12-19, 사용자: "텐션을 써보는건 맞는데 그니까 코드톤 뼈대에서 그대로 들어갈 수 있나? … 도미솔이 만약에 들어가야하는자리인데 도레솔이 나온다던지 할 수 있냐는거지 …
     *    텐션이면 의도적으로 강박인데도 코드톤 외의 음을써서 하는거지?" → "그렇게 가보자 둘다 !")
     *  빌려 온 연주자가 박 위에 텐션을 친 자리(코드톤만 켜면 코드톤 길로 채우던 칸)에 같은 갈래의 텐션을 내 코드로 돌려놓는다. 규칙으로 아무 데나 바꾸지 않고 그 연주자가 친 자리에만.
     *  - 실제 솔로의 박 위 음 가운데 텐션은 메이저 23% · 마이너 28% · 도미넌트 37% (1 ~ 4박 고르게). 박 사이의 코드톤 밖 음은 [꾸밈] · [사이 음] 몫
     *  - 갈래: 9(♭9 · 9 · ♯9) · 11(11 · ♯11) · 13(♭13 · 13). 내 코드에서 쓰는 텐션 = 그 칸 스케일의 코드톤 밖 음 가운데 코드 종류마다 쓰는 것
     *    (메이저 9 · ♯11 · 13, 마이너 9 · 11 · 13, 도미넌트 ♭9 · 9 · ♯9 · ♯11 · ♭13 · 13, 하프디미 9 · 11 · ♭13, 서스 9 · 13: 메이저 · 도미넌트의 11처럼 피하는 음은 안 쓴다).
     *    연주자가 친 것과 같은 텐션을 쓸 수 있으면 그대로, 아니면 같은 갈래에서 가까운 것(G7의 ♭9 → C 키의 믹솔리디안이면 9), 같은 갈래가 없으면 쓸 수 있는 다른 텐션(쓸 게 없으면 코드톤 그대로).
     *    그래서 얼터드 같은 바깥 소리는 칸에 그 스케일을 골랐거나 키가 그렇게 휠 때만 (예전 잼 파트너의 '우주 끄기'와 같은 쪽)
     *  - 높이: 그 연주자의 원래 높낮이를 따른 자리에서 가장 가까운 옥타브 (앞뒤 음과 같은 음은 말고) */
    const TENS = { M: [2, 6, 9], m: [2, 5, 9], d: [1, 2, 3, 6, 8, 9], h: [2, 5, 8], s: [2, 9], o: [2, 5, 8], a: [2, 6] };
    const TLAB = { 1: '♭9', 2: '9', 3: '♯9', 5: '11', 6: '♯11', 8: '♭13', 9: '13' };
    const tfam = (r) => (r <= 3 ? 9 : r <= 6 ? 11 : 13);
    if (ten) played.forEach((n, i) => {
      if (n.srcRel == null || n.code < 8 || n.added || n.dev || n.devTarget || !onBeat(n.beat) || n.srcTick % 12 > 2) return; // 박 위(조금 늦게 친 것까지)에서 그 연주자가 코드톤 밖 음을 친 칸
      if (!(TENS[n.srcFam] || []).includes(n.srcRel)) return; // 그 연주자가 친 게 텐션이었나
      const chord = n.chord, root = chord.rootPc, sc = scaleAt(n.beat), ctRel = chord.tones.map((t) => mod(t.pc - root, 12));
      const all = (TENS[famOf(chord)] || []).filter((r) => sc.includes(mod(root + r, 12)) && !ctRel.includes(r)), same = all.filter((r) => tfam(r) === tfam(n.srcRel));
      const can = same.length ? same : all; // 같은 갈래가 없으면(마이너의 11 → 믹솔리디안 도미넌트) 쓸 수 있는 다른 텐션으로: 그 자리에 색을 둔다는 연주자의 선택은 그대로
      if (!can.length) return;
      const rs = can.includes(n.srcRel) ? [n.srcRel] : same.length ? [can.slice().sort((x, y) => Math.abs(x - n.srcRel) - Math.abs(y - n.srcRel) || Number([2, 5, 9].includes(y)) - Number([2, 5, 9].includes(x)))[0]] : can;
      const pv = played[i - 1] && near1(played[i - 1].beat, n.beat) ? played[i - 1] : null, nx = played[i + 1] && near1(n.beat, played[i + 1].beat) ? played[i + 1] : null;
      let best = null;
      for (let m = CT_LO - 2; m <= CT_HI + 2; m++) {
        const r = rs.find((x) => mod(root + x, 12) === mod(m, 12));
        if (r == null || (pv && m === pv.midi) || (nx && m === nx.midi)) continue;
        const c = Math.abs(m - n.pred) + 0.5 * Math.abs(m - n.midi) + (pv && Math.abs(m - pv.midi) > 9 ? 3 : 0) + (nx && Math.abs(m - nx.midi) > 9 ? 3 : 0);
        if (!best || c < best.c) best = { m, c, r };
      }
      if (!best) return;
      n.midi = best.m; n.ten = true; n.degree = TLAB[best.r];
      n.len = Math.max(1 / tpb, cutAt(n, n.end0) - n.beat); // 다음 코드와 부딪히면 바뀌는 자리에서
    });
    /* 양념을 위한 뼈대 (12-19 밤, 사용자: "오히려 양념을 위해서 코드톤 틀을 만드는? / 그러니까 양념을 킬때만 적용되는 법칙으로 / 지금은 코드톤만으로도 되는 연주에다가 양념을 치는건데 /
     *    양념을 친거 기준으로 만들어진 코드톤 뼈대가 있는거야 / 양념을킬때만 적용되고, 양념을 끄면 적용되지 않아서 단독으로 들을 순 없지만 / 뼈대가 양념을 위해서 만들어진 뼈대인거야" → "좋아 가보자!!!!!")
     *  연주자는 사이 음 · 접근음 자리를 비워 두고 코드톤을 놓는다 (실제 솔로에서 코드톤만 남긴 줄은 1 ~ 2반음 걸음이 22%뿐인 구멍 난 뼈대, 원래 줄은 57%).
     *  [코드톤]은 그 구멍(연주자가 코드톤 밖 음을 친 칸)을 코드톤 길로 메워 혼자 서게 하고, 양념 층을 켜면 그 구멍을 연주자가 쓴 꼴대로 양념에게 돌려준다:
     *  - 꼴 (그 연주자의 앞 음 → 이 음 → 다음 음 높낮이로): 지나가는 음(걸어 와서 같은 쪽으로 걸어 나감) · 이웃음(걸어 와서 돌아감) → [사이 음],
     *    기대는 음 · 반음 접근(뛰어 와서 한 걸음으로 다음 음에) → [꾸밈]. 구멍이 두 칸 이어지면 다음 음 앞 두 칸을 한 몸짓으로 (두 걸음 지나가기 → [사이 음], 반음 둘 · 감싸기 → [꾸밈]).
     *    박 위 텐션은 [텐션]이 먼저 가져간다. 쉰 뒤 문장을 연 못갖춘마디(한 걸음으로 첫 음에)는 [꾸밈]. 문장 끝(뒤가 쉼) · 벗어나는 음(걸어 와서 뜀) · 뛰어 와서 뜀은 그대로 코드톤
     *    (실제 솔로의 코드톤 밖 음: 지나가는 음 22 · 이웃음 9 · 박 위 텐션 16 · 기대는 음 8 · 반음 접근 5 · 쉼 곁 · 벗어나는 음 · 그 밖 39%)
     *  - 높이: 다음 음에서 거꾸로 그 연주자의 걸음 그대로 (반음이면 반음, 온음이면 내 스케일의 한 걸음). 지나가는 음은 내 줄이 가는 쪽으로(연주자와 반대로 가면 뒤집어서),
     *    앞뒤 음 사이에 안 들면 그 사이 가운데 스케일 음. [꾸밈]은 다음 음이 코드톤(텐션 아님)일 때만, 연주자가 들어온 쪽에서. 같은 음 잇따름 · 양념으로 들어가는 7반음 넘는 뜀은 안 만든다
     *  - 음을 더하지 않는다: 리듬 · 음 수 · 닻은 연주자 것 그대로. 층을 끄면 그 칸은 지금처럼 코드톤 (양념을 켜면 뼈대가 바뀐다: "단독으로 들을 순 없지만")
     *  - 양념 토큰은 그대로 ([꾸밈]이 먼저): 코드톤이 훑는 박 · 그다음 박, 토큰이 모자라면(잔잔 · 빠른 줄 뒤) 그 칸은 코드톤으로
     *  예전 규칙 양념(꾸밈 2판의 목표 고르기 · 셋잇단 감싸기, 사이 음의 4분 틈 · 16분 끼워 넣기)은 이 작업 바로 전 (docs/guide.md '꾸밈 2판' · '[사이 음]') */
    const isCt = (n) => n.chord.tones.some((t) => t.pc === mod(n.midi, 12));
    const claimable = (n) => n.code >= 8 && !n.added && !n.dev && !n.devTarget && !n.ten; // 연주자가 코드톤 밖 음을 친 칸 (지금은 코드톤 길로 메운 음)
    const srcOk = (n) => !n.added && !n.dev && !n.fresh; // 그 연주자 줄의 높낮이(iv)를 믿을 수 있는 음
    const sgn = Math.sign;
    const groups = [];
    if (orn || pass) {
      for (let i = 0; i < played.length; i++) {
        if (!claimable(played[i])) continue;
        let j = i;
        while (j + 1 < played.length && claimable(played[j + 1]) && near1(played[j].beat, played[j + 1].beat)) j++;
        const A0 = played[i - 1], B = played[j + 1], run = played.slice(i, j + 1);
        i = j;
        if (!B || !near1(run[run.length - 1].beat, B.beat) || !srcOk(B)) continue; // 문장 끝(뒤가 쉼)은 그대로
        const pickup = !A0 || !near1(A0.beat, run[0].beat); // 쉰 뒤 문장을 연 못갖춘마디: 들어가는 몸짓이라 [꾸밈]만
        const ivOut = B.iv; // 그 연주자가 마지막 구멍 음에서 다음 음으로 간 반음
        if (Math.abs(ivOut) < 1 || Math.abs(ivOut) > 2) continue; // 걸어서 다음 음에 들지 않으면(벗어나는 음 · 뛰어 와서 뜀) 코드톤 그대로
        let g = run.slice(-2), kind = null;
        if (g.length === 2) {
          const ivMid = g[1].iv, ivIn = srcOk(g[0]) && !pickup ? g[0].iv : null;
          if (!srcOk(g[1]) || ivMid === 0 || Math.abs(ivMid) > 4) g = g.slice(1);
          else if (Math.abs(ivMid) <= 2 && sgn(ivMid) === sgn(ivOut) && ivIn != null && Math.abs(ivIn) >= 1 && Math.abs(ivIn) <= 2 && sgn(ivIn) === sgn(ivOut)) kind = 'pass2'; // 두 걸음 지나가기
          else kind = 'app2'; // 반음 둘 · 감싸기 · 두 음으로 들어가기
        }
        if (g.length === 1) {
          const ivIn = srcOk(g[0]) && !(pickup && run.length === 1) ? g[0].iv : null, stepIn = ivIn != null && Math.abs(ivIn) >= 1 && Math.abs(ivIn) <= 2;
          kind = stepIn ? (sgn(ivIn) === sgn(ivOut) ? 'pass' : 'nb') : 'app'; // 지나가는 음 · 이웃음 · 기대는 음(반음 접근)
        }
        const Ag = played[played.indexOf(g[0]) - 1], A = Ag && near1(Ag.beat, g[0].beat) ? Ag : null; // 못갖춘마디면 앞 음 없음
        if (!A && kind !== 'app' && kind !== 'app2') continue;
        groups.push({ g, kind, A, B, ivOut, layer: kind === 'app' || kind === 'app2' ? 'orn' : 'pass' });
      }
    }
    const scaleStep = (from, d, sc) => { // from에서 d(±1 · ±2)만큼: 반음이면 반음, 온음이면 그쪽 스케일 한 걸음(1 ~ 2반음)
      if (Math.abs(d) === 1) return from + d;
      const sd = sgn(d);
      for (const k of [2, 1]) if (sc.includes(mod(from + sd * k, 12))) return from + sd * k;
      return from + d;
    };
    const realize = (G0) => { // 양념 높이들 (못 하면 null → 그 칸은 코드톤 그대로)
      const { g, kind, A, B } = G0, sc = scaleAt(g[0].beat);
      let ivOut = G0.ivOut, ivMid = g.length === 2 ? g[1].iv : 0;
      const dirO = A ? sgn(B.midi - A.midi) : 0;
      if ((kind === 'pass' || kind === 'pass2') && dirO && dirO !== sgn(ivOut)) { ivOut = -ivOut; ivMid = -ivMid; } // 지나가는 음은 내 줄이 가는 쪽으로
      let ms = null;
      if (g.length === 1) {
        let m = scaleStep(B.midi, -ivOut, sc);
        if (kind === 'pass' && dirO && !(m > Math.min(A.midi, B.midi) && m < Math.max(A.midi, B.midi))) { // 앞뒤 음 사이에 안 들면 그 사이 가운데 스케일 음
          const btw = [];
          for (let x = Math.min(A.midi, B.midi) + 1; x < Math.max(A.midi, B.midi); x++) if (sc.includes(mod(x, 12))) btw.push(x);
          if (dirO < 0) btw.reverse();
          m = btw.length ? btw[Math.floor((btw.length - 1) / 2)] : Math.abs(B.midi - A.midi) === 2 ? A.midi + dirO : null;
        }
        if (m != null) ms = [m];
      } else {
        const last = scaleStep(B.midi, -ivOut, sc);
        let first = null;
        if (Math.abs(ivMid) <= 2) first = scaleStep(last, -ivMid, sc);
        else { // 감싸기: 그 연주자처럼 목표 건너편, 내 스케일 음으로 (1 ~ 3반음)
          const want = last - ivMid, side = sgn(want - B.midi) || 1;
          for (const k of [Math.abs(want - B.midi), 2, 3, 1]) { const x = B.midi + side * k; if (k >= 1 && k <= 3 && sc.includes(mod(x, 12)) && x !== last) { first = x; break; } }
          if (first == null) return null;
        }
        if (G0.layer === 'orn' && Math.abs(first - B.midi) > 4) return null; // [꾸밈] 두 칸은 목표 둘레에서 (안 되면 마지막 한 칸만)
        ms = [first, last];
      }
      if (!ms) return null;
      const seq = A ? [A.midi, ...ms, B.midi] : [...ms, B.midi];
      for (let k = 1; k < seq.length; k++) if (seq[k] === seq[k - 1]) return null; // 같은 음 잇따름 없이
      if (ms.some((m) => m < CT_LO - 2 || m > CT_HI + 2) || (A && Math.abs(ms[0] - A.midi) > 7)) return null; // 양념으로 들어가는 뜀은 5도까지
      if (G0.layer === 'orn' && (!isCt(B) || B.ten)) return null; // [꾸밈]은 코드톤으로 들어갈 때만
      return ms;
    };
    const cutStrict = (n, end) => { for (const x of starts) { if (x.at <= n.own + 1e-9 || x.at >= end - 1e-9) continue; if (!x.cell.chord.tones.some((t) => t.pc === mod(n.midi, 12))) return x.at; } return end; }; // 양념도 다음 코드와 부딪히면 바뀌는 자리에서 놓는다
    [['orn', orn], ['pass', pass]].forEach(([layer, on]) => {
      if (!on) return;
      groups.filter((G0) => G0.layer === layer).forEach((G0) => {
        let G1 = G0, ms = realize(G0);
        if (!ms && G0.g.length === 2) { G1 = Object.assign({}, G0, { g: G0.g.slice(1), kind: G0.kind === 'app2' ? 'app' : 'pass', A: G0.g[0] }); ms = realize(G1); } // 두 칸이 안 되면 다음 음 바로 앞 한 칸만
        if (!ms || !spend(G1.g.map((n) => n.beat))) return;
        G1.g.forEach((n, k) => { n.midi = ms[k]; n.degree = ''; if (layer === 'orn') { n.orn = true; n.ornKind = G1.kind; } else { n.pass = true; n.passKind = G1.kind; } n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat); });
      });
    });
    played.forEach((n) => { out[n.b].push(Object.assign({ at: n.beat - n.b * 4, dur: n.len, midi: n.midi, degree: n.degree, ant: n.ant, scale: null, src: pick[n.b] ? pick[n.b].s : null }, n.orn ? { orn: true, ornKind: n.ornKind } : n.pass ? { pass: true, passKind: n.passKind } : n.ten ? { ten: true } : n.code < 8 ? {} : { ct: true }, n.six ? { six: true, sx: true } : {}, n.tri3 ? { seq3: true } : {}, n.fillN ? Object.assign({ fill: n.fillN }, n.sxf ? { sx: true } : {}) : {})); });
    out.forEach((ns) => ns.sort((a, b2) => a.at - b2.at));
    if (lastCt) { st.midi = ctLast; st.chord = lastCt.chord; st.tail = bars.length * 4 - lastCt.beat; }
    else if (st.tail != null) st.tail += bars.length * 4;
    st.tie = false;
    st.flow = { lv: flow.lv.slice(bars.length), role: flow.role.slice(bars.length), story: flow.story.slice(bars.length), last: flow.last }; // 판은 다음 바퀴로 이어서
    st.tok = Math.round(tokEnd * 100) / 100; // 양념 토큰도 이어서 (코드톤 줄만으로 센 것)
    const rhythms = out.map((ns) => Array.from({ length: 8 }, (_, i) => (ns.some((q) => Math.round(q.at * 2) === i) ? 'x' : '.')).join(''));
    return { bars: out, rhythms, state: st, plan: pick, learned: true, centers, flow: { lv: flow.lv.slice(0, bars.length), role: flow.role.slice(0, bars.length), story: flow.story.slice(0, bars.length) } };
  }

  TT.guide = { LO, HI, sparse, planCycle, candidates, famOf, funcOf, ctBook, setStyleW: (n) => { STYLE_W = n; }, setFlowK: (n) => { FLOW_K = n; }, setFlowTol: (n) => { FLOW_TOL = n; }, setTok: (a, b) => { TOK_A = a; TOK_B = b; }, extendFlow, FLOW_ROLES, FLOW_STORIES };
})(typeof window !== 'undefined' ? window : globalThis);
