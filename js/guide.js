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
 *  - 코드톤 (12-19, 3층. 사용자: "3번은 코드톤이니 쫙 달라붙는음이고 / 오히려 꾸밈버튼이 안달라붙는쪽이네?!" · "만들어봐!"): 달라붙는 음. 꾸밈(안 달라붙는 음)과 따로 켜고 끈다.
 *    가이드톤과 다음 가이드톤 사이 자리가 넉넉하면(앞 가이드톤은 8분 두 칸 이상 남기고) 다음 가이드톤 바로 앞에, 꾸밈이 있으면 꾸밈 바로 앞에 8분 1 ~ 3음.
 *    음은 그 순간 울리는 코드의 코드톤(chord.tones: R · 3 · 5 · 7, 6 코드는 6, sus4는 4)만. 한 번에 1 ~ 5반음, 방향은 한 번까지 꺾이고(가까운 목표면 아치),
 *    마지막 코드톤은 다음 음에서 1 ~ 4반음. 한 마디에 한 번까지, 들어갈 자리의 절반쯤. 뼈대 · 꾸밈을 다 지은 뒤에 끼워서, 켜고 꺼도 뼈대 · 꾸밈은 그대로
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
  function planCycle(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, ct = false, feel = 'swing', bpm = 0, learned = true, pass = false } = {}) {
    if (ct && learned && ctBook().ok) return planLearned(bars, { rng, state, nextFirst, orn, feel, bpm, pass }); // [코드톤] 4판: 실제 연주자의 코드톤을 빌려 친다 · [사이 음]은 그 위에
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
   *  - 원래 꾸밈음이던 자리: [꾸밈]이 꺼져 있으면 가까운 코드톤으로 채우고(리듬은 그 연주자 그대로), 켜져 있으면 다음 음과의 원래 간격(1 ~ 2반음)대로 다시 입힌다 */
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
        const chords = cs.split('|').map((x) => ({ pos: Number(x[0]), fam: x[1], rel: b64(x[2]) }));
        const key = so.k + '|' + chords.map((c) => c.pos).join(',');
        if (!byPos.has(key)) byPos.set(key, []);
        byPos.get(key).push({ s, b });
        return { chords, nx: nx ? { fam: nx[0], rel: b64(nx[1]) } : null, notes: rec.slice(sp + 1) };
      });
    });
    CTB = { ok: true, d, byPos, info };
    return CTB;
  }
  const notesOf = (str) => { const out = []; for (let k = 0; k + 3 < str.length; k += 4) out.push({ tick: b64(str[k]), dur: b64(str[k + 1]), code: Number(str[k + 2]), iv: b64(str[k + 3]) - 24 }); return out; };
  function planLearned(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, feel = 'swing', bpm = 0, pass = false } = {}) {
    const book = ctBook();
    const st = Object.assign({ midi: null, chord: null, phrase: null, tie: false, shift: false, run: 0, src: null }, state || {});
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
      return { pos: cells.map((c) => Math.round(c.start)), chords: cells.map((c) => ({ fam: famOf(c.chord), rel: mod(c.chord.rootPc - f0, 12) })), nx: nx ? { fam: famOf(nx), rel: mod(nx.rootPc - last.rootPc, 12) } : null };
    };
    const score = (inf, so, tg) => {
      let sc = 0;
      inf.chords.forEach((x, i) => { const t = tg.chords[i]; if (!t) return; if (x.fam === t.fam) sc += 2; if (i && x.rel === t.rel) sc += 1; });
      if (inf.nx && tg.nx) { if (inf.nx.fam === tg.nx.fam) sc += 1; if (inf.nx.rel === tg.nx.rel) sc += 1; }
      if (bpm && so.bpm) { const r = so.bpm / bpm; sc += r > 0.8 && r < 1.25 ? 1.5 : r > 0.65 && r < 1.55 ? 0.5 : -4; } // 빠르기가 너무 다르면 거의 안 고른다 (느린 발라드의 빽빽한 16분이 보통 빠르기에서 너무 빨라진다)
      return sc;
    };
    let cur = st.src, prevEmpty = false;
    const pick = bars.map((bar, b) => {
      const tg = shapeOf(b);
      const posKey = tg.pos.join(',');
      const nextOf = (c) => (c && book.info[c.s] && book.info[c.s][c.b + 1] ? { s: c.s, b: c.b + 1 } : null);
      const nc = nextOf(cur);
      const ninf = nc && book.info[nc.s][nc.b];
      if (nc && ninf.chords.map((c) => c.pos).join(',') === posKey && rng() < 0.85 && !(prevEmpty && !ninf.notes)) { cur = nc; prevEmpty = !ninf.notes; return nc; } // 같은 솔로의 다음 마디로 이어서
      let pool = book.byPos.get(kind + '|' + posKey) || [];
      if (pool.length < 20) pool = pool.concat(book.byPos.get((kind === 'swing' ? 'straight' : 'swing') + '|' + posKey) || []);
      if (!pool.length) pool = book.byPos.get(kind + '|0') || book.byPos.get('swing|0') || [];
      const sample = pool.length > 300 ? Array.from({ length: 300 }, () => pool[Math.floor(rng() * pool.length)]) : pool;
      const cands = sample.filter((c) => !(prevEmpty && !book.info[c.s][c.b].notes));
      const use = cands.length ? cands : sample;
      if (!use.length) return null;
      const c = pickW(use.map((x) => [x, Math.exp(score(book.info[x.s][x.b], book.d.solos[x.s], tg))]), rng);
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
    const flat = [];
    const beatGrid = new Map(); // 박(바퀴 안) → 그 박의 칸 [0, 6] · [0, 4, 8] · [0]
    const devs = []; // 꾸밈 줄 { kind: '16' | '3', start, target, n | g }
    let lastSrc = null, devUntil = -1;
    const strong = (n) => (n.code < 8 ? 2 : 1);
    const ENDB = bars.length * 4;
    const pickLen = () => pickW([[4, 3], [5, 3]].concat(T <= 135 ? [[6, 2], [8, 1.5], [9, 1]] : []), rng);
    pick.forEach((c, b) => {
      if (!c) return;
      const joined = !!lastSrc && lastSrc.s === c.s && lastSrc.b === c.b - 1; // 같은 솔로를 이어 가는가 (아니면 첫 음은 앞 음 간격을 안 따른다)
      const src = notesOf(book.info[c.s][c.b].notes);
      const inB = (bt) => src.filter((n) => Math.floor(n.tick / 12) === bt);
      const busy = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.length >= 3 || ib.some((n) => [2, 3, 9, 10].includes(n.tick % 12)); });
      const triB = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.filter((n) => [4, 5, 7, 8].includes(n.tick % 12)).length > ib.filter((n) => [2, 3, 6, 9, 10].includes(n.tick % 12)).length; });
      if ((busy.length || triB.length) && rng() < 0.4) { // 꾸밈 줄 하나 (마디마다 한 번 정한다)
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
        const grid = tri ? [0, 4, 8] : eighthOk ? [0, 6] : [0];
        beatGrid.set(b * 4 + bt, grid);
        inBeat.forEach((n) => {
          const f = n.tick % 12;
          const g = grid.concat([12]).reduce((x, y) => (Math.abs(y - f) < Math.abs(x - f) ? y : x), 0);
          const tick = bt * 12 + g;
          if (tick >= 48) { carry += n.iv; return; } // 마디 끝을 넘으면 뺀다 (높낮이 간격은 다음 음으로)
          const had = slots.get(tick);
          if (had && strong(had) >= strong(n)) { carry += n.iv; return; } // 한 칸에 둘이면 코드톤을 남긴다
          const m = Object.assign({}, n, { tick, iv: n.iv + carry });
          carry = 0;
          if (had) m.iv += had.iv;
          slots.set(tick, m);
        });
      }
      [...slots.values()].sort((x, y) => x.tick - y.tick).forEach((n, k) => flat.push(Object.assign(n, { b, beat: b * 4 + n.tick / 12, fresh: k === 0 && !joined })));
      lastSrc = c;
    });
    // 꾸밈 줄 자리: 목표(다음 박 정박)에 음이 있게 하고, 줄이 차지할 곳은 비운다
    devs.forEach((d) => {
      if (!flat.some((n) => Math.abs(n.beat - d.target) < 1e-9)) { const idx = flat.findIndex((n) => n.beat > d.target); const n = { tick: Math.round((d.target % 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(d.target / 4), beat: d.target, fresh: false, added: true }; if (idx < 0) flat.push(n); else flat.splice(idx, 0, n); }
      for (let i = flat.length - 1; i >= 0; i--) if (flat[i].beat > d.start - 1e-9 && flat[i].beat < d.target - 1e-9) flat.splice(i, 1);
      flat.forEach((n) => { if (Math.abs(n.beat - d.target) < 1e-9) n.devTarget = true; });
    });
    const inDev = (x, y) => devs.some((d) => x < d.target - 1e-9 && y > d.start - 1e-9); // (x, y) 사이에 꾸밈 줄이 끼어 있나
    // 문장 안에서 한두 칸만 빈 곳: 반쯤 메운다 (새 칸은 원래 꾸밈음 자리처럼 코드톤 길로)
    const gridAt = (beat) => beatGrid.get(Math.floor(beat + 1e-9)) || [0, 6];
    const between = (x, y) => { const out2 = []; for (let bt = Math.floor(x + 1e-9); bt <= Math.floor(y - 1e-9); bt++) gridAt(bt).forEach((g) => { const at = bt + g / 12; if (at > x + 1e-9 && at < y - 1e-9) out2.push(at); }); return out2; };
    for (let i = flat.length - 2; i >= 0; i--) {
      const p0 = flat[i], q0 = flat[i + 1];
      if (q0.beat - p0.beat > 1 + 1e-9 || q0.fresh || inDev(p0.beat, q0.beat)) continue;
      const gaps = between(p0.beat, q0.beat);
      if (!gaps.length || gaps.length > 2 || rng() > 0.5) continue;
      flat.splice(i + 1, 0, ...gaps.map((at) => ({ tick: Math.round((at - Math.floor(at / 4) * 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(at / 4), beat: at, fresh: false, added: true })));
    }
    // 음역: 네 마디마다 가운데를 낮게 · 가운데 · 높게 가운데 하나로, 한 칸씩만 옮겨 다닌다 (바퀴를 넘어 이어서)
    const LEVELS = [58, 64, 70]; // B♭3 · E4 · B♭4 둘레
    let lv = st.regLevel == null ? 1 : st.regLevel;
    const centers = [];
    for (let g = 0; g * 4 < bars.length; g++) { const r = rng(); if (r < 0.2 && lv > 0) lv--; else if (r < 0.4 && lv < LEVELS.length - 1) lv++; centers.push(LEVELS[lv]); } // 다섯에 셋은 그대로 (줄이 따라올 틈)
    st.regLevel = lv;
    const centerAt = (beat) => centers[Math.min(centers.length - 1, Math.floor(beat / 16))];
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
    // [꾸밈]: 닻 바로 앞 칸(원래 꾸밈음 · 메운 칸)을 반음 접근으로 (아래 넷에 셋, 위 넷에 하나). 꾸밈 줄의 목표엔 안 붙인다 (줄이 들어가는 길이라)
    if (orn) flat.forEach((n, i) => {
      const q = flat[i + 1];
      if (!q || n.code < 8 || q.code >= 8 || q.fresh || q.midi == null || n.midi == null || q.devTarget || rng() > 0.5) return;
      n.midi = q.midi + (rng() < 0.75 ? -1 : 1); n.orn = true; n.degree = '';
    });
    // 꾸밈 줄 끼우기: 목표에서 거꾸로 (음마다 그 자리 코드의 사다리로)
    const ladder = (chord, m, dir) => { const pcs = chord.tones.map((t) => t.pc); let x = m; for (let k = 0; k < 30; k++) { x += dir; if (pcs.includes(mod(x, 12))) return x; } return m + dir; };
    const fits = (ms) => ms.every((m) => m >= CT_LO && m <= CT_HI);
    devs.forEach((d) => {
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
    played.forEach((n, i) => {
      const nx = played[i + 1];
      let end = n.dev ? n.beat + n.devLen : nx && nx.beat - n.beat <= 1 + 1e-9 ? nx.beat : n.beat + Math.max(0.5, Math.max(1, n.dur) / tpb);
      if (nx) end = Math.min(end, nx.beat);
      end = Math.min(end, bars.length * 4);
      for (const x of starts) { if (x.at <= n.own + 1e-9 || x.at >= end - 1e-9) continue; if (!x.cell.chord.tones.some((t) => t.pc === mod(n.midi, 12)) && !n.orn) { end = x.at; break; } }
      n.len = Math.max(1 / tpb, end - n.beat);
    });
    /* [사이 음] (12-19, 사용자: "사이음은 코드톤에 얹는 느낌으로 가자 그러니까 코드톤이 먼저있고 그 사이를 채운다던지 / (그러니까 사이음을 도중에 끄든 살리든 코드톤 연주는 똑같은거야)"
     *    → "맨끝에 사이음을 얹기만 하는게 아니라 / 코드톤 사이사이마다 들어가달라는거였어")
     *  코드톤 줄은 하나도 안 바꾸고(높이 · 자리 · 다음 바퀴로 넘기는 것), 이웃한 두 코드톤 사이마다 사이 음을 넣는다. 앞 음만 그만큼 짧아진다.
     *  - 자리: 두 음이 8분 사이면 16분 자리(가운데, 빠르기 150 아래만), 4분 넘게 한 박 안이면 8분 뒷박(셋잇단 박이면 셋잇단 자리), 셋잇단 두 칸 사이면 셋잇단 자리.
     *    그래서 코드톤 줄이 8분이면 사이 음을 켰을 때 16분 줄이 된다 (C E G B → C D E F G A B). 스윙에서 16분은 늦춘 8분 뒷박에 맞춰 비례로 (wp). 쉼 · 16분 줄 · 셋잇단 시퀀스 안은 그대로
     *  - 음: 앞 음에서 다음 음 쪽으로 한 걸음 — 3도 ~ 5도 사이는 가운데 스케일 음, 온음 사이는 반음 지나가는 음, 같은 음이면 위 · 아래 이웃음 (반음 사이 · 6도 넘게는 안 넣는다).
     *    스케일은 그 칸에 고른 스케일(앱이 넘김), 없으면 코드 종류의 기본 스케일. 앞뒤 음과 같은 음은 안 쓴다 */
    const passNotes = [];
    const ctLast = played.length ? played[played.length - 1].midi : null; // 다음 바퀴로 넘기는 마지막 음 (사이 음을 켜도 코드톤 줄 그대로)
    if (pass) {
      const FAMSCALE = { M: [0, 2, 4, 5, 7, 9, 11], d: [0, 2, 4, 5, 7, 9, 10], m: [0, 2, 3, 5, 7, 9, 10], h: [0, 1, 3, 5, 6, 8, 10], o: [0, 2, 3, 5, 6, 8, 9, 11], a: [0, 2, 4, 6, 8, 10], s: [0, 2, 4, 5, 7, 9, 10] };
      const scaleAt = (beat) => { const c = chordAtBeat(beat).cell; if (c.scale && c.scale.length >= 5) return c.scale; return (FAMSCALE[famOf(c.chord)] || FAMSCALE.M).map((x) => mod(x + c.chord.rootPc, 12)); };
      const between = (lo, hi, sc) => { const out2 = []; for (let m = lo + 1; m < hi; m++) if (sc.includes(mod(m, 12))) out2.push(m); return out2; };
      const sixOk2 = T <= 150;
      /* 양 (12-19, 사용자: "이런사이규칙으로가니까 또 너무 빽빽한것 같기도 하네"): 사이사이 다 넣으니 8분 줄이 통째로 16분 줄이 됐다.
       *  4분 틈 · 셋잇단 두 칸 틈은 늘 넣고(8분 · 셋잇단보다 빽빽해지지 않는다), 8분 사이의 16분은 가끔 섞는 꾸밈으로:
       *  한 마디에 셋까지, 바로 이어서는 안 넣고, 3 ~ 5도로 움직이는 곳(진짜 지나가는 자리)은 둘에 하나쯤 · 온음 · 같은 음은 다섯에 하나쯤 (빠르기 120에서 마디당 1개 남짓) */
      const sixPerBar = new Map();
      let lastSix = -9;
      played.forEach((p0, i) => {
        const q = played[i + 1];
        if (!q || p0.dev || q.dev || p0.six || p0.tri3) return;
        const gap = q.beat - p0.beat;
        if (gap > 1 + 1e-9) return; // 쉼은 안 채운다
        let at = null, wp = false;
        if (Math.abs(gap - 0.5) < 1e-6) { // 8분 사이 → 16분 자리 (가끔)
          const ad0 = Math.abs(q.midi - p0.midi), bar = Math.floor(p0.beat / 4);
          if (!sixOk2 || (sixPerBar.get(bar) || 0) >= 3 || i - lastSix <= 1 || rng() > (ad0 >= 3 && ad0 <= 5 ? 1 / 2 : 1 / 5)) return;
          at = p0.beat + 0.25; wp = true;
        }
        else if (Math.abs(gap - 2 / 3) < 1e-6) at = p0.beat + 1 / 3; // 셋잇단 두 칸 사이 → 셋잇단 자리
        else if (gap >= 1 - 1e-6) { const cand = [0.5, 1 / 3, 2 / 3].map((f) => Math.floor(p0.beat + 1e-9) + f).filter((t) => t > p0.beat + 1e-6 && t < q.beat - 1e-6); const tri = gridAt(p0.beat).length === 3; at = cand.length ? (tri ? cand.filter((t) => Math.abs((t % 1) - 0.5) > 1e-6).pop() : cand.find((t) => Math.abs((t % 1) - 0.5) < 1e-6)) : null; if (at == null) return; } // 4분 사이 → 8분 뒷박 (셋잇단 박이면 셋잇단 자리)
        else return;
        const d = q.midi - p0.midi, ad = Math.abs(d), sc = scaleAt(at);
        let m = null;
        if (ad === 0) { const up = between(p0.midi, p0.midi + 3, sc)[0], dn = between(p0.midi - 3, p0.midi, sc).pop(); m = rng() < 0.5 ? (up != null ? up : p0.midi + 2) : (dn != null ? dn : p0.midi - 1); } // 이웃음
        else if (ad === 2) m = p0.midi + Math.sign(d); // 반음 지나가는 음
        else if (ad >= 3 && ad <= 7) { const btw = between(Math.min(p0.midi, q.midi), Math.max(p0.midi, q.midi), sc); if (d < 0) btw.reverse(); if (!btw.length) return; m = btw[Math.floor((btw.length - 1) / 2)]; }
        else return;
        if (m === p0.midi || m === q.midi || m < CT_LO - 2 || m > CT_HI + 2) return;
        passNotes.push({ beat: at, b: Math.floor(at / 4), midi: m, end: q.beat, wp });
        if (wp) { const bar = Math.floor(p0.beat / 4); sixPerBar.set(bar, (sixPerBar.get(bar) || 0) + 1); lastSix = i; }
        p0.len = Math.min(p0.len, at - p0.beat); // 앞 코드톤은 사이 음 앞에서 놓는다 (높이 · 자리는 그대로)
      });
    }
    played.forEach((n) => { out[n.b].push(Object.assign({ at: n.beat - n.b * 4, dur: n.len, midi: n.midi, degree: n.degree, ant: n.ant, scale: null, src: pick[n.b] ? pick[n.b].s : null }, n.orn ? { orn: true } : n.code < 8 ? {} : { ct: true }, n.six ? { six: true, sx: true } : {}, n.tri3 ? { seq3: true } : {})); });
    passNotes.forEach((n) => { if (n.b < out.length) out[n.b].push(Object.assign({ at: n.beat - n.b * 4, dur: Math.max(1 / 12, n.end - n.beat), midi: n.midi, degree: '', pass: true }, n.wp ? { wp: true } : {})); });
    out.forEach((ns) => ns.sort((a, b2) => a.at - b2.at));
    if (played.length) { st.midi = ctLast; st.chord = played[played.length - 1].chord; st.tail = bars.length * 4 - played[played.length - 1].beat; }
    else if (st.tail != null) st.tail += bars.length * 4;
    st.tie = false;
    const rhythms = out.map((ns) => Array.from({ length: 8 }, (_, i) => (ns.some((q) => Math.round(q.at * 2) === i) ? 'x' : '.')).join(''));
    return { bars: out, rhythms, state: st, plan: pick, learned: true, centers };
  }

  TT.guide = { LO, HI, sparse, planCycle, candidates, famOf, ctBook };
})(typeof window !== 'undefined' ? window : globalThis);
