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
  function planCycle(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, ct = false, feel = 'swing' } = {}) {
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
    if (ct) chordToneLines(out, { bars, rhythms, rng, st, END, tieSlots, pairRep, prevMidi, feel, starts, chordAtAbs: (abs) => chordAt(Math.min(bars.length - 1, Math.floor(abs / 8)), (abs % 8) / 2), cutAtChanges });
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

  /* 코드톤 2판 (12-19, 사용자: "사이음 보다 코드톤을 강화하자는건데 일단 / 코드톤만 쳐서도 음악이되잖아 코드톤아르페지오나 리듬이나?" · "고!")
   *  달라붙는 음을 많이: 코드톤(R · 3 · 5 · 7, 6 코드는 6, sus4는 4)만으로 음악이 되게.
   *  - 리듬: 마디마다 뼈대 리듬을 다 품고 1 ~ 3음 더한 실제 솔로 리듬(한 마디 4 ~ 6음, jamdata swing)을 골라 늘어난 칸을 채운다. 숨 마디(뼈대가 빈 마디)는 그대로 비운다.
   *    앞당긴 음을 이어 끄는 칸 · 꾸밈 칸에는 안 넣는다. 다섯에 넷쯤의 마디에
   *  - 음: 그 칸 코드의 코드톤만. 앞 음에서 7반음 안 (3 · 4반음 = 아르페지오가 가장 쉽고, 같은 음 되풀이 · 6 · 7반음은 덜),
   *    네 마디 곡선(올라갔다 내려오기 · 내려갔다 올라오기 · 오르기 · 내리기) 쪽으로 당기고, 다음 고정 음(가이드톤 · 꾸밈 첫 음)에 가깝게 내려앉는다
   *  - 되풀이: 뼈대가 두 마디 앞 리듬을 되풀이하면 촘촘한 리듬과 도수 자리(1 · 3 · 5 · 7)도 되풀이해 본다 (Dm7 F A C A → G7 B D F D)
   *  뼈대 · 꾸밈을 다 지은 뒤에 빈 칸에만 넣어서, 켜고 꺼도 뼈대 · 꾸밈은 그대로 */
  const xs = (r) => [...r].filter((c) => c === 'x').length;
  let DENSE = null;
  function denseTables() {
    if (DENSE) return DENSE;
    const d = TT.jamData && TT.jamData.swing;
    const take = (t) => Object.entries(t || {}).filter(([r]) => xs(r) >= 4 && xs(r) <= 6);
    DENSE = d ? { first: take(d.first), mid: take(d.mid), last: take(d.last) } : { first: [], mid: [], last: [] };
    return DENSE;
  }
  const CT_LO = LO - 2, CT_HI = HI + 3;
  const STEP_COST = [1.2, 0.7, 0.35, 0, 0, 0.3, 0.9, 1.2]; // 앞 음에서 몇 반음: 3 · 4반음(아르페지오)이 가장 쉽다
  const CURVES = [['arch', 4], ['valley', 2.5], ['rise', 2], ['fall', 1.5]];
  const curveAt = (shape, x) => (shape === 'arch' ? 1 - 2 * Math.abs(2 * x - 1) : shape === 'valley' ? 2 * Math.abs(2 * x - 1) - 1 : shape === 'rise' ? 2 * x - 1 : 1 - 2 * x);
  const roleOf = (chord, m) => chord.tones.findIndex((t) => t.pc === mod(m, 12));
  function chordToneLines(out, X) {
    const { bars, rhythms, rng, st, END, tieSlots, pairRep, prevMidi, feel, chordAtAbs, cutAtChanges, starts } = X;
    const T = denseTables();
    const all = [];
    out.forEach((ns, b) => ns.forEach((q) => all.push(Object.assign(q, { abs: b * 8 + q.at * 2 }))));
    const taken = new Set(all.map((q) => q.abs));
    // 1) 리듬
    const hist = st.ctHist || [null, null]; // 앞 바퀴 끝 두 마디의 { r, d, roles }
    const lay = bars.map(() => null);
    const free = [];
    bars.forEach((bar, b) => {
      const R = rhythms[b];
      if (!xs(R)) return; // 숨 마디는 그대로
      const prevH = b >= 2 ? (lay[b - 2] && { r: rhythms[b - 2], d: lay[b - 2].d }) : hist[b];
      let D = null, rep = null;
      if (prevH && prevH.r === R && prevH.d && rng() < (pairRep[Math.floor(b / 2)] === 'exact' ? 0.9 : 0.5)) { D = prevH.d; rep = b >= 2 ? b - 2 : 'hist'; } // 되풀이 (도수 자리는 음을 고를 때 두 마디 앞에서 실제로 고른 것을 본다)
      else if (rng() < 0.8) {
        const tab = b % 2 === 0 ? T.first.concat(T.mid) : T.mid.concat(T.last);
        const sup = tab.filter(([d]) => onsets(R).every((i) => d[i] === 'x') && xs(d) > xs(R));
        const more = sup.filter(([d]) => xs(d) >= xs(R) + 2);
        const pool = more.length ? more : sup;
        if (pool.length) D = pickW(pool, rng);
      }
      if (!D) return;
      lay[b] = { d: D, rep, histRoles: rep === 'hist' ? hist[b].roles : null, got: {} };
      onsets(D).forEach((i) => { const abs = b * 8 + i; if (!taken.has(abs) && !tieSlots.has(abs)) free.push({ abs, b, i }); });
    });
    if (!free.length) { st.ctHist = [lay[bars.length - 2] ? Object.assign({ r: rhythms[bars.length - 2] }, lay[bars.length - 2]) : null, lay[bars.length - 1] ? Object.assign({ r: rhythms[bars.length - 1] }, lay[bars.length - 1]) : null]; return; }
    // 2) 네 마디 곡선: 묶음마다 모양 하나, 가운데 = 그 묶음 가이드톤의 평균 높이
    const groups = [];
    for (let g = 0; g * 4 < bars.length; g++) {
      const gs = all.filter((q) => !q.orn && q.abs >= g * 32 && q.abs < (g + 1) * 32);
      const c0 = gs.length ? gs.reduce((a, q) => a + q.midi, 0) / gs.length : groups.length ? groups[groups.length - 1].c0 : 64;
      groups.push({ shape: pickW(CURVES, rng), c0, len: Math.min(32, END - g * 32) });
    }
    const target = (abs) => { const g = groups[Math.floor(abs / 32)]; return g.c0 + 5 * curveAt(g.shape, (abs - Math.floor(abs / 32) * 32) / g.len); };
    // 3) 음: 고정 음(가이드톤 · 꾸밈) 사이의 빈 칸 묶음마다 줄을 짓는다
    const fixed = all.slice().sort((a, b) => a.abs - b.abs);
    const segs = [];
    free.sort((a, b) => a.abs - b.abs).forEach((f) => {
      const P = fixed.filter((q) => q.abs < f.abs).pop() || null;
      const last = segs[segs.length - 1];
      if (last && last.P === P) last.slots.push(f); else segs.push({ P, slots: [f] });
    });
    const add = [];
    segs.forEach((sg) => {
      const N = fixed.find((q) => q.abs > sg.slots[sg.slots.length - 1].abs) || null;
      const from = sg.P ? sg.P.midi : prevMidi;
      const goal = N ? N.midi : (sg.P ? sg.P.midi : null); // 바퀴 끝 줄은 마지막 가이드톤 둘레로 (다음 바퀴 첫 가이드톤이 그 둘레에서 나온다)
      let beam = [{ seq: [], last: from, prev2: sg.P ? (fixed.filter((q) => q.abs < sg.P.abs).pop() || {}).midi : null, dir: 0, score: 0 }];
      sg.slots.forEach((sl) => {
        const ch = chordAtAbs(sl.abs);
        const pcs = ch.tones.map((t) => t.pc);
        const L = lay[sl.b];
        const src = !L || L.rep == null ? null : L.rep === 'hist' ? L.histRoles : lay[L.rep] && lay[L.rep].got;
        const want = src && src[sl.i] != null ? src[sl.i] : null;
        const tg = target(sl.abs);
        const next = [];
        beam.forEach((bm) => {
          for (let m = CT_LO; m <= CT_HI; m++) {
            if (!pcs.includes(mod(m, 12))) continue;
            let sc = bm.score + Math.abs(m - tg) * 0.12 + rng() * 0.25; // 곡선 쪽으로 · 조금씩 흔들어 바퀴마다 다르게
            let dir = bm.dir;
            if (bm.last != null) {
              const d = m - bm.last, ad = Math.abs(d);
              if (ad > 7) continue;
              sc += STEP_COST[ad];
              const s2 = Math.sign(d);
              if (s2 && dir && s2 !== dir) sc += 0.7; // 꺾임은 덜 (한 방향으로 가는 아르페지오가 더 잘 들린다)
              if (s2) dir = s2;
            }
            if (bm.prev2 != null && m === bm.prev2) sc += 0.6; // 앞앞 음으로 되돌아오기(B G B)는 덜 (12-19: 가이드톤 둘레를 오가기만 했다)
            if (want != null && roleOf(ch, m) === want) sc -= 0.9; // 되풀이: 같은 도수 자리
            next.push({ seq: bm.seq.concat([m]), last: m, prev2: bm.last, dir, score: sc });
          }
        });
        next.sort((a, b) => a.score - b.score);
        beam = next.slice(0, 48);
      });
      if (!beam.length) return;
      beam.forEach((bm) => {
        if (goal == null) return;
        const ad = Math.abs(goal - bm.last);
        bm.score += N ? (ad === 0 ? 0.9 : ad <= 2 ? 0 : ad <= 4 ? 0.25 : ad <= 7 ? 1.4 : 9) : (ad <= 4 ? 0 : ad <= 7 ? 0.6 : 2);
      });
      beam.sort((a, b) => a.score - b.score);
      const top = beam.slice(0, 5);
      const pick = pickW(top.map((bm) => [bm, Math.exp(top[0].score - bm.score)]), rng);
      pick.seq.forEach((m, k) => {
        const sl = sg.slots[k];
        const ch = chordAtAbs(sl.abs);
        if (lay[sl.b]) lay[sl.b].got[sl.i] = roleOf(ch, m);
        const t = ch.tones.find((x) => x.pc === mod(m, 12));
        add.push({ abs: sl.abs, b: sl.b, midi: m, degree: t ? t.degree : '', ct: true });
      });
    });
    // 4) 길이: 다음 음까지 (스윙은 실제로 끈 칸 수 표에서, 스트레이트는 한 박까지 길게) · 다음 코드와 부딪히면 바뀌는 자리에서 놓기 · 모든 음은 다음 음 앞에서 놓는다
    const every = all.concat(add).sort((a, b) => a.abs - b.abs);
    every.forEach((q, j) => {
      const nx = every[j + 1];
      const gap = nx ? nx.abs - q.abs : Math.max(1, END - q.abs);
      if (q.ct) {
        let held = feel === 'straight' ? Math.min(gap, 2) : holdOf(gap, rng);
        const own = starts.filter((x) => x.abs <= q.abs).pop();
        held = cutAtChanges(q.abs, held, q.midi, own ? own.abs : 0);
        q.dur = Math.max(1, held) / 2;
      } else if (nx) q.dur = Math.min(q.dur, gap / 2);
    });
    add.forEach((a) => out[a.b].push({ at: (a.abs % 8) / 2, dur: a.dur, midi: a.midi, degree: a.degree, ct: true }));
    out.forEach((notes) => { notes.sort((a, b) => a.at - b.at); notes.forEach((q) => { delete q.abs; }); });
    // 다음 바퀴 첫머리의 되풀이에 쓸 것: 마지막 두 마디의 리듬 · 실제로 고른 도수 자리
    const keep = (b) => (lay[b] ? { r: rhythms[b], d: lay[b].d, roles: lay[b].got } : null);
    st.ctHist = [bars.length >= 2 ? keep(bars.length - 2) : null, keep(bars.length - 1)];
  }

  TT.guide = { LO, HI, sparse, planCycle, candidates };
})(typeof window !== 'undefined' ? window : globalThis);
