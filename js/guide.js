/*
 * guide.js — 잼 파트너 (12-19, 화면 없이 돈다. 재생은 app.js의 guide…, 기획 docs/guide.md)
 *  가이드톤 친구로 다시 시작해서 하루 만에 이름을 잼 파트너로 되돌렸다 (사용자: "푸시해도 되는데 나는 또 가이드톤 친구를 잼파트너로 다시 이름을 바꾸고 발전시켜나가고싶어 이건 재밌어"). 파일 · 함수 이름(guide)은 그대로.
 *  시작: "가이드톤만 기깔나게 연주해주는애면 도움이 된다 이거야?" · "가이드톤만 잡자로 끝내버리면 되려나 / 사용자가 살을 붙히고?" · "그래 그러면 해보자" · "주고받기는 만들지마봐"
 *  지키는 셋: 뼈대는 늘 가이드톤(3 · 7도, 6 코드는 6도, sus는 4도 · 3화음은 3도 하나) · 더하는 음은 다 다음 가이드톤으로 · 층(코드톤 · 꾸밈)마다 따로 켜고 끄기 (12-23 밤부터 앱에서는 계단: 맨 아래 '단계').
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
 *  - 문장 설계도 (12-22, 사용자: "1. 실제대로 / 2. 그대로두기 / 3. 기타쪽을 따라야지"): [코드톤] 바퀴를 짓기 전에 '말하기 · 숨'을 기타 쪽 실제 짝으로 먼저 뽑고(brIv),
 *    빌릴 마디를 그 계획과 말하기 토막마다 뽑은 실제 문장 곡선에 맞게 골라(planCost), 숨 자리는 비우고 말할 자리는 이어 친다. 닻은 도수 그대로 옥타브만 곡선 쪽으로 (js/phrasedata.js)
 *  - 양념 토큰 (12-19 밤)은 12-23 밤에 걷어냄 (아래 planLearned '양념 토큰은 걷어냄')
 *  - 단계 (12-23 밤, docs/guide.md '단계: 코드톤 → 접근음 → 연주'. 사용자: "코드톤만으로 끝내주는 연주를 원한게 아니었어" · "코드톤 플러스는 없어도 되겠다" · "단계쪽이 좋다고 동의한다"):
 *    뼈대(빌린 마디 · 닻 · 채운 길 · 꾸밈 줄 · 필인 · 동기 · 다음 바퀴로 넘기는 것)는 단계와 상관없이 똑같이 짓고, 들려주는 것만 계단으로 —
 *    1 [코드톤](ct) = 타겟음만: 박마다 하나쯤의 닻 (느린 뼈대) · 2 [접근음](orn, 전 [꾸밈]) = 타겟음 바로 앞 자리에 접근음 ·
 *    3 [연주](pass, 전 [사이 음] + [필인]) = 타겟음 사이를 다 채운다: 연주자의 꼴대로 지나가는 음 · 이웃음 · 박 위 텐션, 남은 칸은 스케일 걸음(멀면 코드톤 길), 빠른 줄 · 필인은 스케일 꼴로.
 *    타겟음은 세 단계가 같은 자리 · 같은 높이 (단순한 곡에서 [연주]가 닻 일부를 솔라도레 · 1도로 옮기는 12-20의 규칙만 빼고). 판 검수의 다시 짓기도 뼈대만 본다
 *  - 느린 곡 더블타임 (12-24, planCycle의 opts.dt · docs/guide.md '느린 곡은 실제의 절반만 친다 — 더블타임'. 고른 안 "단추로 켜고 끄기"): 곡의 마디 하나를 엔진 마디 둘로 펴서 두 배 빠르기로 짓고
 *    음의 자리 · 길이를 반으로 접어 돌려준다 — 느린 곡에서 [연주]가 16분으로 채워진다 (마디당 5.6 → 9 ~ 11음, 빠르기가 맞는 솔로에서 빌린다). 타겟음은 곡의 박마다 하나 그대로 ([코드톤] · [접근음]은 느리게).
 *    dt가 없으면 전과 한 글자도 다르지 않다 (planCycle 위 주석)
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
  /* 느린 곡 더블타임 (12-24, docs/guide.md '느린 곡은 실제의 절반만 친다 — 더블타임'. 고른 안: "단추로 켜고 끄기" —
   *    "[코드톤] · [접근음]은 지금처럼 박마다 타겟음 하나로 느리게 두고, [연주]를 켰을 때만 마디당 5.6 → 9 ~ 10음. … 끄면 느린 곡도 지금처럼 8분으로 쳐요"):
   *  실제 연주자는 초마다 치는 음 수를 지켜서 느린 곡일수록 한 마디에 많이 친다 (마디당 음: ♩75 아래 13.3 · 75 ~ 95 9.5 · 95 ~ 115 8.6 · 115 ~ 150 6.8).
   *  잼 파트너는 리듬을 8분 · 셋잇단 칸에 세워서 빠르기와 상관없이 5.6음 — ♩100에서 실제의 3분의 2, ♩62에서 절반도 안 되고, 책에 느린 솔로가 적어 빠른 곡의 마디를 빌려다 느리게 쳤다.
   *  opts.dt가 참이면 **입구에서 펴고 접는다**: 곡의 마디 하나를 엔진 마디 둘로 펴서(칸의 박을 두 배, 마디 줄에서 가른다) 두 배 빠르기의 곡으로 평소처럼 짓고(planLearned),
   *  셈여림까지 입힌 뒤 음의 자리 · 길이를 반으로 접어 곡의 마디로 돌려준다. ♩62 곡이면 엔진은 ♩124의 64마디 곡을 짓는다 — 8분 줄이 16분 줄이 된다.
   *  - [코드톤] 4판 길(ct · learned · 책이 있음)에서만. 그 밖(가이드톤만 · 책이 없을 때의 3판)에서는 dt를 무시한다. 어느 빠르기 아래에서 켤지는 앱이 정한다 (엔진은 dt가 오면 그대로 한다)
   *  - 돌려주는 것은 곡의 마디 기준 (앱이 dt를 몰라도 되게): bars(음의 at · dur는 곡의 박, 음마다 dt: 1) · rhythms · plan(마디마다 앞 절반이 빌린 마디) · full · flow · centers.
   *    colors(칸 번호) · mstat · qa · calm은 그대로. 엔진 쪽 그대로인 것은 eng에 { bars 엔진 마디 수, bpm, plan, full, rhythms } (도구 · 시험용)
   *  - state는 엔진 쪽 그대로 (다음 바퀴가 이어받는다, dt: true 표시). dt를 켠 판과 끈 판 사이에서는 state를 안 넘긴다 — 섞여 들어오면 버리고 새로 시작한다
   *  - 스윙은 앱이 엔진 쪽 박에서 입힌다: 음에 dt: 1이 있으면 곡의 자리 x → 엔진 자리 2x에서 지금처럼(sx · wp의 뜻은 엔진 쪽 그대로) → 반으로
   *  - 엔진은 '두 배 빠른 곡'으로서 스스로 맞다 (빠른 줄의 빠르기 한계 · 되살리기 · 빌릴 마디의 빠르기 · 숨 · 동기의 기억은 다 엔진 쪽 박 · 빠르기로 맞는 값).
   *    곡 기준이어야 하는 것만 planLearned 안에서 손본다 (U = 2): 판의 흐름(곡의 마디로 짓고 편다) · 문장 길이 표를 찾는 빠르기 · 타겟음(곡의 박마다 하나) · 접근음 사이 ·
   *    한 코드가 길게 이어지는 마디 수 · 필인 사이 · 코드가 바뀌는 자리(마디 줄에서 갈린 칸의 뒤쪽은 바뀌는 자리가 아니다) · 색의 앞뒤 한 마디 · 색의 빠르기 문턱(190) · 동기 변주가 숨으로 안 들어가게.
   *    그대로 둔 것(엔진의 박 · 마디 · 빠르기): 빠른 줄 · 되살리기 · 필인 길이의 빠르기 문턱 · 길게 이어 가기(RUN_MAX) · 최근에 빌린 마디(USED_N) · 한 솔로의 몫 · 말할 자리의 틈 메우기(BRIDGE_*) ·
   *    끝 음 끌기(END_HOLD · END_LEN) · 동기의 기억(박) · 색 토큰(박마다) · 판 검수의 구멍 · 되풀이 · 셈여림의 박 */
  let DT_PLAN = true, DT_GRID = true, DT_MOTIF = true; // 문장 길이 · 숨 표를 곡의 실제 빠르기로 찾기 (false면 엔진 빠르기) · 타겟음을 곡의 8분 칸에서만 (false면 가장 가까운 닻) · 동기 변주가 계획한 숨으로 안 들어가게 — 아래 planLearned, 시험 · 도구용 setDt
  const doubleBars = (bars) => { // 곡의 마디 하나 → 엔진 마디 둘 (칸의 박 · 자리를 두 배로, 마디 줄에서 가른다. 갈린 칸의 뒤쪽은 dtCont: 같은 칸이 이어지는 것)
    const out = [];
    bars.forEach((bar) => {
      const a = { cells: [] }, b = { cells: [] };
      bar.cells.forEach((c) => {
        const s = c.start * 2, e = s + c.beats * 2;
        if (s < 4 - 1e-9) a.cells.push(Object.assign({}, c, { start: s, beats: Math.min(4, e) - s }));
        if (e > 4 + 1e-9) b.cells.push(Object.assign({}, c, { start: Math.max(4, s) - 4, beats: e - Math.max(4, s) }, s < 4 - 1e-9 ? { dtCont: true } : {}));
      });
      if (!b.cells.length && a.cells.length) b.cells.push(Object.assign({}, a.cells[a.cells.length - 1], { start: 0, beats: 4, dtCont: true })); // 박이 모자란 마디: 마지막 코드를 이어서
      out.push(a, b);
    });
    return out;
  };
  function planDouble(bars, opts) {
    const eb2 = doubleBars(bars), r = planCycle0(eb2, Object.assign({}, opts, { dt: true, bpm: opts.bpm ? opts.bpm * 2 : opts.bpm })); // pan은 곡의 마디 그대로 넘긴다 (흐름은 곡의 마디로 짓는다)
    addDynamics(r.bars, opts.feel || 'swing'); // 셈여림은 엔진 쪽 마디에서 (정박 · 셋잇단 안쪽 · 16분 a가 엔진의 박이다)
    const n = bars.length, out = bars.map(() => []), conts = [];
    eb2.forEach((bar, b) => bar.cells.forEach((c) => conts.push({ at: b * 4 + c.start, cont: !!c.dtCont })));
    r.bars.forEach((ns, eb) => ns.forEach((q) => { // 접기: 엔진 마디 둘 → 곡의 마디 하나, 자리 · 길이는 반 (길이가 마디 줄 · 다음 음을 넘는 규칙은 엔진 그대로: 바퀴 끝에서만 끊는다)
      if (q.ant) { const nx = conts.find((x) => x.at > eb * 4 + q.at + 1e-9); if (nx && nx.cont) q.ant = false; } // 앞당긴 음이 가리킨 '다음 칸'이 같은 칸의 뒤쪽(엔진 마디 줄)이면 곡에서는 앞당김이 아니다 — 그 자리 코드의 음
      q.at = ((eb & 1) * 4 + q.at) / 2; q.dur /= 2; q.dt = 1; out[eb >> 1].push(q);
    }));
    const half = (a) => bars.map((_, k) => a[2 * k]);
    r.state.dt = true;
    r.eng = { bars: 2 * n, bpm: opts.bpm ? opts.bpm * 2 : 0, plan: r.plan, full: r.full, rhythms: r.rhythms };
    r.bars = out;
    r.rhythms = out.map((ns) => Array.from({ length: 8 }, (_, i) => (ns.some((q) => Math.round(q.at * 2) === i) ? 'x' : '.')).join(''));
    r.plan = bars.map((_, k) => r.eng.plan[2 * k] || r.eng.plan[2 * k + 1] || null);
    r.full = bars.map((_, k) => (r.eng.full[2 * k] || 0) + (r.eng.full[2 * k + 1] || 0));
    if (r.flow) r.flow = { lv: half(r.flow.lv), role: half(r.flow.role), story: half(r.flow.story) }; // 흐름은 곡의 마디로 지어 폈으니 짝의 앞쪽이 곧 그 마디
    if (r.centers) r.centers = r.centers.slice(0, Math.ceil(n / 4));
    r.dt = true;
    return r;
  }
  /* 한 바퀴 안에서 몇 마디만 더블타임 (12-25 낮, 사용자: "특정 마디 연주를 솔로로도 더블타임 잠깐 갔다올 수 있는거야?" → "1번 2번 다 만들어보자 / 실제 연주자와 같으면 진행하는거고"):
   *  실제 솔로는 더블타임에 한두 마디씩 들어갔다 나온다 (이어지는 길이의 가운데 2마디 · 넷 넘게 16 ~ 33%). 엔진은 바퀴를 통째로 펴서 짓기 때문에(planDouble) 섞어 짓지 못한다 —
   *  그래서 같은 바퀴를 두 번 짓는다: 평소 줄(N)과 더블타임 줄(D). opts.dtBars(곡의 마디마다 true · false)가 고른 마디는 D에서, 나머지는 N에서 가져와 잇는다.
   *  - 이음매: 줄이 바뀌는 마디 줄을 넘어 울리는 음은 줄 앞에서 끊는다. 고른 토막의 처음 · 끝은 한 마디 안에서 옮겨 본다 — 앞 줄이 성긴 마디(숨) 뒤에서 들어가고, 더블타임 줄이 성긴 마디 뒤에서 나오게
   *    (뼈대 전체의 음 수 full로 본다: 단계와 상관없이 같은 자리에서 잇게).
   *  - state는 둘을 묶어서 넘긴다 { mix, n, d }: 다음 바퀴의 평소 줄은 n에서, 더블타임 줄은 d에서 이어받는다. 이번 바퀴에 안 지은 쪽은 null (새로 시작 — 전부터 더블타임 바퀴와 아닌 바퀴 사이는 그랬다).
   *  - 전부 true면 planDouble 그대로, 전부 false면 평소 그대로 (state만 묶음). dtBars를 안 주면 예전 길 (opts.dt) */
  function planMixed(bars, opts) {
    const can = !!opts.ct && (opts.learned === undefined ? true : !!opts.learned) && ctBook().ok && bars.length > 0, n = bars.length;
    let want = bars.map((_, b) => can && !!opts.dtBars[b]);
    const st0 = opts.state, st = st0 && st0.mix ? st0 : { mix: true, n: st0 && !st0.dt ? st0 : null, d: st0 && st0.dt ? st0 : null };
    const base = Object.assign({}, opts, { dtBars: null });
    if (!want.some(Boolean)) { const r = planCycleOne(bars, Object.assign({}, base, { dt: false, state: st.n })); r.state = { mix: true, n: r.state, d: null }; return r; }
    if (want.every(Boolean)) { const r = planCycleOne(bars, Object.assign({}, base, { dt: true, state: st.d })); r.state = { mix: true, n: null, d: r.state }; return r; }
    const rng0 = opts.rng || Math.random, first = rng0(); let used = false, sd = (Math.floor(first * 4294967296) ^ 0x9E3779B9) | 0; // 더블타임 줄은 제 주사위로 (평소 줄이 주사위를 몇 번 굴렸든 같은 줄) — 씨앗은 첫 주사위를 엿봐서
    const rngN = () => (used ? rng0() : ((used = true), first)); // 평소 줄은 엿본 것부터 그대로 받는다: 토막 밖은 dtBars를 안 준 줄과 같은 줄
    const rngD = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const N = planCycleOne(bars, Object.assign({}, base, { dt: false, state: st.n, rng: rngN })), D = planCycleOne(bars, Object.assign({}, base, { dt: true, state: st.d, rng: rngD }));
    const fN = N.full || N.bars.map((x) => x.length), fD = D.full || D.bars.map((x) => x.length);
    /* 토막의 처음 · 끝을 한 마디 안에서 옮겨 보고, 토막을 한 옥타브 올리거나 내려 본다 — 줄이 바뀌는 자리의 음정(앞 줄의 마지막 타겟음 ↔ 뒤 줄의 첫 타겟음)이 가장 작게.
     *  타겟음(tg)으로만 본다: 단계와 상관없이 같은 자리 · 같은 옥타브에서 잇게. 앞 줄이 숨을 쉰 뒤(앞 마디가 성김)면 뛰어도 된다 (새 문장) */
    const tgs = (X, b) => (b >= 0 && b < n ? X.bars[b].filter((q) => q.tg && q.midi != null) : []);
    const lastT = (X, b) => { for (let k = b; k >= Math.max(0, b - 1); k--) { const t = tgs(X, k); if (t.length) return t[t.length - 1].midi; } return null; };
    const firstT = (X, b) => { for (let k = b; k <= Math.min(n - 1, b + 1); k++) { const t = tgs(X, k); if (t.length) return t[0].midi; } return null; };
    const runs = []; for (let b = 0; b < n; b++) if (want[b] && (b === 0 || !want[b - 1])) { let e = b; while (e < n && want[e]) e++; runs.push([b, e, 0]); }
    want = bars.map(() => false);
    runs.forEach(([a, e], k) => {
      const lo = k ? runs[k - 1][1] + 1 : 0, hi = k + 1 < runs.length ? runs[k + 1][0] - 1 : n;
      let best = null;
      for (const a2 of a > 0 ? [a, a - 1, a + 1] : [a]) for (const e2 of e < n ? [e, e + 1, e - 1] : [e]) {
        if (a2 < lo || e2 > hi || e2 - a2 < 1 || a2 < 0 || e2 > n || (a2 === 0) !== (a === 0) || (e2 === n) !== (e === n)) continue;
        const inT = []; for (let b = a2; b < e2; b++) tgs(D, b).forEach((q) => inT.push(q.midi));
        for (const sh of [0, 12, -12]) {
          if (sh && inT.length && (Math.max(...inT) + sh > HI + 5 || Math.min(...inT) + sh < LO - 5)) continue;
          const p0 = a2 > 0 ? lastT(N, a2 - 1) : null, d0 = firstT(D, a2), d1 = lastT(D, e2 - 1), n1 = e2 < n ? firstT(N, e2) : null;
          const inC = p0 != null && d0 != null ? Math.abs(d0 + sh - p0) * (a2 > 0 && fN[a2 - 1] <= 2 ? 0.4 : 1) : 0, outC = d1 != null && n1 != null ? Math.abs(n1 - d1 - sh) * (fD[e2 - 1] <= 3 ? 0.4 : 1) : 0;
          const cost = inC + outC + 0.6 * (Math.abs(a2 - a) + Math.abs(e2 - e)) + (sh ? 1.5 : 0);
          if (!best || cost < best.cost - 1e-9) best = { a2, e2, sh, cost };
        }
      }
      if (!best) best = { a2: a, e2: e, sh: 0 };
      for (let b = best.a2; b < best.e2; b++) want[b] = true;
      runs[k] = [best.a2, best.e2, best.sh];
    });
    const shOf = bars.map(() => 0); runs.forEach(([a, e, sh]) => { for (let b = a; b < e; b++) shOf[b] = sh; });
    const out = bars.map((_, b) => (want[b] ? D : N).bars[b].map((q) => Object.assign({}, q, want[b] && shOf[b] && q.midi != null ? { midi: q.midi + shOf[b] } : {})));
    for (let b = 0; b + 1 < n; b++) if (want[b] !== want[b + 1]) out[b].forEach((q) => { if (q.at + q.dur > 4 - 1e-9) q.dur = Math.max(0.1, 4 - q.at - (q.at < 3.5 ? 0.08 : 0)); }); // 이음매: 마디 줄을 넘는 음은 줄 앞에서 끊는다
    const r = Object.assign({}, N, { bars: out, state: { mix: true, n: N.state, d: D.state }, mixed: runs, dt: false });
    if (N.colors || D.colors) { const slotBar = new Map(); bars.forEach((B, b) => B.cells.forEach((c) => { if (c.slot != null) slotBar.set(String(c.slot), b); })); r.colors = {}; [[N, false], [D, true]].forEach(([x, isD]) => Object.keys(x.colors || {}).forEach((sl) => { const b = slotBar.get(String(sl)); if (b != null && want[b] === isD) r.colors[sl] = x.colors[sl]; })); }
    r.rhythms = out.map((ns, b) => (want[b] ? D : N).rhythms ? (want[b] ? D : N).rhythms[b] : '');
    r.full = bars.map((_, b) => (want[b] ? fD : fN)[b]);
    r.plan = bars.map((_, b) => ((want[b] ? D : N).plan || [])[b] || null);
    return r;
  }
  function planCycle(bars, opts = {}) { return opts.dtBars ? planMixed(bars, opts) : planCycleOne(bars, opts); }
  function planCycleOne(bars, opts = {}) {
    if (opts.state && opts.state.mix) opts = Object.assign({}, opts, { state: opts.dt ? opts.state.d : opts.state.n }); // 묶은 state가 예전 길로 들어오면 그쪽 것만
    const dt = !!opts.dt && !!opts.ct && (opts.learned === undefined ? true : !!opts.learned) && ctBook().ok && bars.length > 0; // 더블타임은 [코드톤] 4판 길에서만 (위)
    if (opts.dt || (opts.state && opts.state.dt)) { // dt를 켠 판과 끈 판의 state는 서로 안 넘긴다 · 엔진에는 dt를 여기서만 넘긴다
      opts = Object.assign({}, opts, { dt: false });
      if (opts.state && !!opts.state.dt !== dt) opts.state = null;
    }
    if (dt) return planDouble(bars, opts);
    const r = planCycle0(bars, opts);
    addDynamics(r.bars, opts.feel || 'swing');
    return r;
  }
  /* 판 검수 (12-21 밤, 사용자: "판 짜면서 어? 블루노트한테 토큰주니까 연주할게 없다고 버티네? 그러면 토큰 안주는쪽으로~~ ( 이게 2번인가? ㅋㅋ)" → "좋아 시작!"):
   *  한 바퀴를 다 지은 뒤 검사한다 — ① 같은 마디 자리가 앞 바퀴에 이어 또 거의 빔(흐름의 숨 고르기 말고, 앞뒤는 차 있는데) ② 그런 구멍이 여덟 마디에 하나 넘게
   *  ③ 최근에 빌려 쓴 실제 마디를 또 씀(네 마디에 하나 넘게) ④ 7화음 칸의 박 위 코드톤 밖 음이 OUT7_T 넘게 ([텐션] · [얼터드] · 앞당김은 빼고).
   *  12-23 밤부터: ① ~ ③(뼈대만 보는 것)이 걸리면 다른 주사위로 QA_REROLL번까지 다시 짓고 가장 나은 뼈대를 쓴다 — 단계 · 색과 상관없이 같은 뼈대.
   *  ④는 그 뼈대 위에서 범인 층만 찾는다: 닻 사이 스케일 걸음 · [블루노트] · [모달 인터체인지] · [접근음] · [연주]를 하나씩 빼고(같은 주사위) 다시 지어서 나아지면 그 바퀴는 그 층을 쉬게 한다.
   *  판은 재생 전에 미리 짓기 때문에 치는 중에 끊기지 않는다 */
  function judgeCycle(r, bars, st0) {
    const n = bars.length, cnt = r.full || r.bars.map((ns) => ns.length), holes = []; // 구멍은 뼈대 전체의 음 수로 (느린 뼈대 · 단계와 상관없이 같게, 12-23 밤)
    cnt.forEach((c, b) => { if (c <= 1 && b > 0 && b < n - 1 && cnt[b - 1] >= 3 && cnt[b + 1] >= 3 && !(r.flow && r.flow.role && r.flow.role[b] === 'breath')) holes.push(b); });
    const prevH = new Set((st0 && st0.qaHoles) || []), sys = holes.filter((b) => prevH.has(b)).length, many = Math.max(0, holes.length - Math.floor(n / 8));
    const usedPrev = new Set((st0 && st0.used) || []), rep = (r.plan || []).filter((c) => c && usedPrev.has(c.s + ':' + c.b)).length, repBad = Math.max(0, rep - Math.floor(n / 4));
    let on = 0, out = 0;
    r.bars.forEach((ns, b) => ns.forEach((q) => {
      if (q.ant || q.alt || q.altRes || q.ten || q.srun || Math.abs(q.at - Math.round(q.at)) > 1e-6) return; // 빠른 줄 · 필인의 스케일 걸음은 지나가는 음이라 안 센다 (실제 빠른 줄 안의 정박 음은 45%만 코드톤)
      const x = Math.round(q.at); let c = bars[b].cells[0];
      bars[b].cells.forEach((cl) => { if (cl.start <= x + 1e-9) c = cl; });
      if (c.chord.tones.length < 4) return;
      on++; if (!c.chord.tones.some((t) => t.pc === mod(q.midi, 12))) out++;
    }));
    const out7 = on >= 8 ? out / on : 0;
    const skel = 2 * sys + 1.5 * many + repBad; // 뼈대만 본 점수: 다시 지을지는 이것으로
    const score = skel + (out7 > OUT7_T ? 1 + 10 * (out7 - OUT7_T) : 0);
    return { score, skel, holes, sys, many, rep, out7 };
  }
  /* 12-23 밤: 다시 짓기(다른 주사위)는 뼈대만 보고 정한다 — 구멍 · 되풀이는 단계([코드톤] · [접근음] · [연주]) · 색과 상관없이 같으니, 같은 판에서 단계를 바꿔도 같은 뼈대가 나온다.
   *  7화음 칸의 박 위 코드톤 밖 음(④)은 고른 뼈대 위에서 범인 층에 그 바퀴만 쉬게 하는 데만 쓴다 (전에는 그래도 걸리면 다른 주사위로 다시 지어, 층에 따라 뼈대가 달라질 수 있었다) */
  function planChecked(bars, o) {
    const seed0 = Math.floor(o.rng() * 4294967296);
    const mk = (sd) => { let x = sd | 0; return () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const st0 = o.state || null, copy = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)));
    const run = (sd, cut) => { const p = Object.assign({}, o, { rng: mk(sd), state: st0 ? copy(st0) : null }); cut.forEach((k) => { p[k] = false; }); return planLearned(bars, p); };
    let seed = seed0, cut = [], best = run(seed, cut), q = judgeCycle(best, bars, st0), tries = 1;
    for (let k = 1; k <= QA_REROLL && q.skel > 0; k++) { // 구멍 · 되풀이가 걸리면 다른 주사위로 (뼈대만 보고)
      const sd = (seed0 ^ Math.imul(k, 0x9E3779B1)) | 0, r2 = run(sd, cut), q2 = judgeCycle(r2, bars, st0); tries++;
      if (q2.skel < q.skel) { best = r2; q = q2; seed = sd; }
    }
    const has = (L) => (L === 'runSc' || L === 'walk' ? !!o.pass && o[L] !== false : !!o[L]);
    if (q.out7 > OUT7_T) for (const L of ['walk', 'blue', 'mi', 'orn', 'pass']) { // 범인 층: 하나씩 빼 보고 나아지면 그 바퀴는 쉬게 한다. walk = [연주]의 '닻 사이 스케일 걸음'만 (가장 가벼워서 먼저)
      if (!has(L) || q.out7 <= OUT7_T) continue;
      const r2 = run(seed, cut.concat(L)), q2 = judgeCycle(r2, bars, st0); tries++;
      if (q2.out7 < q.out7 - 0.03) { best = r2; q = q2; cut = cut.concat(L); }
    }
    best.state.qaHoles = q.holes;
    best.qa = { score: Math.round(q.score * 100) / 100, cut, tries, holes: q.holes.length, rep: q.rep, out7: Math.round(q.out7 * 100) / 100 };
    return best;
  }
  function planCycle0(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, ct = false, feel = 'swing', bpm = 0, learned = true, pass = false, ten = false, fill = false, two = false, pent = false, key = null, blue = false, mi = false, alt = false, pan = null, style = null, dt = false, flow = null, colorPlan = null } = {}) {
    if (ct && learned && ctBook().ok && (flow || colorPlan)) return planChecked(bars, { rng, state, nextFirst, orn, feel, bpm, pass, ten, fill, two, pent, key, blue, mi, alt, pan, style, dt, flow, colorPlan }); // 판이 짠 흐름을 받아서 (12-25 '판이 늘 있게')
    if (ct && learned && ctBook().ok) return planChecked(bars, dt ? { rng, state, nextFirst, orn, feel, bpm, pass, ten, fill, two, pent, key, blue, mi, alt, pan, style, dt } : { rng, state, nextFirst, orn, feel, bpm, pass, ten, fill, two, pent, key, blue, mi, alt, pan, style }); // [코드톤] 4판: 실제 연주자의 코드톤을 빌려 친다 · [텐션] · [꾸밈] · [사이 음]은 그 위에 얹는 층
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
  const MOTIF_MIN = 3; // 받을 수 있는 앞 아이디어는 음 셋부터 (12-22 문장 짜임 2판: 실제 받아치기는 받은 아이디어 가운데 6음 · 음 셋 아래 6%뿐)
  let MOTIF_K = [1.45, 1.4]; // 12-23 밤 문장 설계도 3단계: 표를 바로잡은 뒤 (전문가 표시 '~'는 '더 앞을 받음'이 아니라 '앞에 바로 붙음' → 더 앞 0.144 → 0.018 · 바로 앞 0.16 → 0.185, tools/motif-learn.py) 아이디어 가운데 바로 앞 19% · 더 앞 2% (실제 18.5 · 1.8) · 그 전 [1.45, 1.15] // 12-22 문장 설계도: 아이디어를 문장 첫 음 · 문장 안 네 박쯤에서 나누며 다시 맞춤 (바로 앞 16.6 · 더 앞 14.2%, 실제 16 · 14.4 · 변주 음 가운데 4) · 그 전 [3.1, 1.55] (문장 짜임 2판) · [2.0, 1.2] (12-22 ④: 앞 말 따라 받기(IMM_F)를 넣으며 다시 맞춤 (바로 앞 16.6 · 더 앞 15%쯤, 짧은 말 뒤 18 · 보통 14 · 길게 이어진 말 뒤 6%) · 그 전 [2.85, 1.35]: 동기 굴리기의 바로 앞 · 더 앞 배율 (12-21: 우리 말 나누기(한 박 넘게 쉼 · 두 마디)로 재서 실제 몫이 되게 — 바로 앞 16% · 더 앞 14% ↔ 실제 16 · 14%. 앞 말이 훑는 줄 · 필인이면 받을 수 없고, 변주는 원래 아이디어 자리 안에서만 쳐서 짧은 자리는 건너뛰니 그만큼 크게)
  /* 흐름이 마디 고르기를 얼마나 세게 따르나 (12-19 밤, 재 보고 정함): 세게(8 · 0.3) 따르면 긴 흐름이 실제보다 출렁이고(여덟 마디 평균의 흔들림 0.32, 실제 0.20)
   *  몰아친 뒤 한 마디 내려앉는 숨이 반으로(7%, 실제 14%) — 한 연주자의 말이 이어지는 것까지 세기로 막아서. 4 · 0.6이면 내려앉기 13% · 세기 ↔ 음 수 상관 0.56 · 잔잔 4.0음 대 꼭대기 7.8음 */
  let FLOW_K = 4; // 빌릴 마디를 고를 때 빽빽함의 자리가 세기에서 멀수록 덜
  let PENT_TRIAD = 0.8, PENT_DEV_X = 1.6, SIMPLE_NONDIA = 0.15, HOME_IN = 0.8, HOME_OUT = 0.3; // HOME_*: 단순한 곡의 문장 끝을 1도로 (코드에 1도가 있을 때 · 없을 때, 12-20) // SIMPLE_NONDIA: 키 밖 코드가 박의 이 몫 아래면 단순한 곡 (닻을 펜타 기둥으로, 12-20) // TRIAD_DEV: [사이 음]을 끈 3화음 마디의 코드톤 사다리 훑기 몫 (12-20, 사용자: "3화음에서는 코드톤 아르페지오 / 코드톤 훑는게 상당히 유치해보인다" → "응 줄이자") // [사이 음] 안의 펜타 (12-20) · PENT_DEV_X: 펜타를 쓰는 3화음 마디에서 꾸밈 줄(이제 펜타 시퀀스)이 앉는 몫을 몇 배로 // [꾸밈] 안의 펜타: 3화음 칸에서 쓸 몫. 4화음(6 · 7 코드) 칸에서는 안 쓴다 (12-20)
  let COL_A = 0.12, COL_B = 0.12, COL_CAP = 1.5; // 색 토큰 (12-21 밤): 박마다 COL_A + COL_B × 세기 (잔잔 0.05 · 조금 0.12 · 꼭대기 0.24), 1.5개까지
  let REP_PEN = 3, USED_N = 64, QA_REROLL = 2, OUT7_T = 0.25, BLUES_MIN = 0.5; // 판 검수 (12-21 밤): 최근에 빌려 쓴 마디는 마디마다 이만큼 덜 고름 · 기억하는 마디 수 · 다시 짜기 횟수 · 7화음 칸 박 위 코드톤 밖 몫의 문턱 · 블루스 결(I · IV · V 도미넌트 7이 박의 이 몫 넘게)
  let WIDE_MIN = 300; // 칸이 많은 마디: 맞는 실제 마디가 이보다 적으면 더 흔한 모양으로 (12-21)
  const REG_CEN = 64; // 음역 가운데 E4 (12-22: 흐름 세기와 뗌, 아래 '음역 가운데')
  let HAND_END = 0.5, HAND_CEN_UP = 0.08, HAND_CEN_DN = 0.3, SAME_P = 0.4; // 손 자리에서 받기 (12-22 ①, 아래): 앞 끝 음 : 앞 문장 평균 · 가운데로 끌리는 몫(앞이 가운데 위 · 아래) · 같은 음으로 받기
  /* 같은 갈래 잇기 (12-22 ④, 사용자: "배고프시죠? 물어보면 식사테마에 관한 말을 한다던지 / 아무튼 그런 문장끼리의 연결성?을 보면 좋을것같아" → "1,4번은 좋아"):
   *  실제 솔로에서 다음 문장이 앞 문장과 같은 아이디어 갈래(릭 · 라인 · 멜로디 · 리듬 · 표현 …)인 몫 53% (우연 44%, 리듬 → 리듬 2.9배 · 멜로디 → 멜로디 1.6배).
   *  책(ct-learn.py)에 마디마다 갈래를 달고, 새 문장을 여는 마디(그 연주자가 쉰 뒤)를 고를 때 앞 문장과 같은 갈래면 IDEA_W만큼 덤.
   *  재 보니 덤 없이도 58% (우연 45%, 1.3배: 한 연주자를 몇 마디씩 이어 쓰니 저절로) — 실제보다 많아서 덤은 0. 덤 1이면 63% · 2면 70% (우연도 같이 올라 배는 그대로).
   *  문장 짜임을 우리 것으로 지으며(공부 중) 한 연주자를 덜 오래 쓰게 되면 그때 다시 잰다 */
  let IDEA_W = 0;
  let IMM_F = [1.5, 0.95, 0.7, 0.63]; // 바로 앞 받기 몫: 앞 말이 짧음 · 보통 · 길게 이어짐 · 4박 넘게 쉰 뒤 (12-22 ④, 실제 29 · 18 · 13 · 12% ÷ 19%)
  let PAN_COL_K = 2, PAN_VAR_P = 0.9, PAN_MI_W = 0.65;
  let FORM_UP = 0.35, FORM_TURN = 0.1, FORM_SNAP = 0.5; // 판이 곡의 형식을 읽을 때 (panForm · 12-25): 고조되는 경계 앞 필인 몫 (형식을 안 받으면 0.85) · 코러스 끝 필인 몫 (0.3) · 줄거리의 경계를 구간 줄로 옮길 몫
  let VAR_P = 0.7, VAR_GAP = 3, ALT_ON = 1, ALT_DENS = 0.4, ALT_P1 = 0.35, ALT_P5 = 0.45, ALT_P5B = 0.15; // [얼터드] 3판 (12-21 밤): 마이너로 풀리는 도미넌트마다 흔들 몫 · 칸 음 가운데 얼터드로 바꿀 만큼까지 · 근음을 ♭9 · ♯9로 · 5도를 ♭13으로 · ♭5로 // [변주] 키 밖 색 (12-20 오후): 자리마다 쓸 몫 · 색 사이 적어도 몇 박
  let CORE_MOVE = 0.5, CAD_STEP = 0.75, CAD_BEAT = 0.6, END_LEN = 2, RUN_HOME = 1.5; // 12-20 오후: 닻을 그 코드의 기둥으로 옮길 몫 · 문장 끝 앞을 스케일로 내려오는 몫 · 엇박 끝음을 정박에 앉히는 몫 · 끝음을 끄는 길이(박) · 토닉 마디에서 쉬는 연주자 덤
  let PLAN_ON = true, PLAN_SIG = 0.2, PLAN_SIL = 1.6, PLAN_BR = 1.2, BRIDGE_MAX = 2, BRIDGE_CALM = 3, END_HOLD = 3, TALK_LATE = 0.5;
  /* 문장 설계도 3단계 — 빠른 줄을 문장 단위로 (12-23 밤, docs/guide.md '문장 설계도 3단계', 사용자: "그러면 문장짜임 제대로 한번 마무리지어보자 시작!"):
   *  DEV_OPEN · DEV_CLOSE = 줄을 놓는 마디에서 문장이 열리면(닫히면) 그 줄을 문장 첫머리(끝)로 옮길 몫 · DEV_CHAIN = 줄 뒤에 바로 한 줄 더 · DEV_DIR = 문장 곡선과 거꾸로 가는 줄의 벌점(반음) · DEV_SCALE = 잇따르는 줄만큼 마디 주사위를 줄여 줄 수는 그대로 */
  let DEV_PH = true, DEV_OPEN = 0.9, DEV_CLOSE = 0.3, DEV_CHAIN = 0.5, DEV_DIR = 4, DEV_SCALE = 0.75;
  let END_ON = true, END_LOW = 2, END_STAY = 0.05; // 문장 끝 음 (12-22 밤, 아래 '문장 끝 음'): 켬 · 문장 음역 아래 3분의 1 위로 올라간 만큼 덜 · 원래 높이에서 멀어진 반음마다 덜
  /* 빠른 줄은 [연주]의 일 (12-23 밤, 아래 '빠른 줄을 스케일 걸음으로'): RUN_SC_P = [연주]를 켰을 때 꾸밈 줄(16분 줄 · 셋잇단 시퀀스) · 필인을 스케일 꼴로 바꿀 몫 · RUN_SKIP = 줄 안에서 코드톤끼리 3도로 건너뛸 때의 벌점 (0: 걸음과 같이 — 줄 안 걸음 76% · 3도 20%, 실제 65 · 25) · RUN_ONBEAT = 정박의 줄 음이 코드톤이 아닐 때의 벌점 */
  let APP_A = 0.65, APP_B = 0.25, APP_MAX = 0.9, APP_GAP = 1.5; // [접근음] 단계에서 타겟음 바로 앞 자리를 접근음으로 쓸 몫 = APP_A + APP_B × 세기 (0.15 ~ APP_MAX) · 접근음끼리 떨어질 박
  let SIX16 = false; // 스트레이트 · 150 아래에서 연주자의 16분 엇박(e · a)을 뼈대의 16분 칸으로 세울지 (12-19 밤 ~ 12-23 밤 켬. 끔: 뼈대는 8분 칸, 16분은 [연주]의 되살리기가 이어진 짝으로만)
  let RES_P = 1, RES_T0 = 138, RES_T1 = 156, RES_MAX = 1.5; // [연주]: 버려졌던 16분 짝을 되살릴 몫 · 이 빠르기 아래는 다 · 이 빠르기에서 0 · 높이 점수의 문턱
  let HOME_SKEL = true, CORE_REP = true; // 단순한 곡: 1도 끝맺음 · 정박에 앉히기를 뼈대에서 · 솔라도레 · 내려오기는 타겟음을 안 건드림 (12-23 밤. false면 12-20대로 — 견주는 시험 · 도구용)
  let FILL_16 = 150; // [연주]의 필인: 이 빠르기 아래면 마지막 두 박을 16분으로 몰아친다
  let WALK_MAX0 = 2, WALK_MAXK = 0.5; // 걸음 점수가 이만큼(첫 칸 + 칸마다)을 넘으면 코드톤 길 그대로 (멀면 아르페지오)
  let WALK_ALL = true, WALK_ONB = 2.5; // [연주]: 닻 사이 채움 음을 스케일 걸음으로 — 모든 코드에서 (12-20엔 3화음 칸만) · 7화음 칸에서 정박에 코드톤 밖 음이 오면 이만큼 덜
  let CALM_ON = true; // [코드톤]은 느린 뼈대 (12-23 밤, 아래 '느린 뼈대'): [연주]가 꺼져 있으면 박마다 타겟음 하나만. 시험 · 도구가 뼈대 전체를 볼 때는 끈다 (setCalm)
  let RUN_TURN = 1, RUN_SEQ = 0.8; // 줄이 꺾일 때마다의 벌점 · 셋잇단 스케일 시퀀스의 덤
  let RUN_SC_P = 1, RUN_SKIP = 0, RUN_ONBEAT = 1, RUN_ENT = 2, RUN_LAD = 0; // RUN_ENT = 줄 앞 음에서 3 ~ 4반음 떨어져 시작할 때의 벌점 · RUN_LAD = 뼈대(코드톤 사다리)도 같은 잣대로 재서 스케일 걸음이 이만큼 넘게 나을 때만 바꾼다 (null이면 안 견주고 늘 바꿈)
  let WALK_UP = 0.4; // 걸어서 내려온다 (12-23 밤, 아래 채우는 길): 채우는 음의 4반음 안 걸음이 위로 갈 때의 벌점 (0.4면 작은 걸음의 53%가 내려간다 — 실제 55%, 전 48%)
  let TPL_H = true, TPL_SIG = 3, TPL_WIN = 150; // 문장 곡선을 시작 높이에 맞게 뽑기 (12-23 밤, 아래 pickTpl): 켬 · 시작 높이가 이 반음쯤 안에서 비슷한 실제 문장 · 길이가 비슷한 곡선을 앞뒤 이만큼
  let CURVE_ON = true, CURVE_W = 0.4, FILL_CV = 0.1, FILL_PRED = 0.06, CONT_K = 0.5; // 문장 설계도 2단계 — 억양 (12-22 오후, 아래 curve): 켬 · 닻의 옥타브를 고를 때 곡선 몫 · 채우는 음이 곡선 쪽으로(반음마다) · 연주자의 걸음 쪽으로(반음마다) · 빌릴 마디의 오르내림이 곡선과 어긋나면 덜 고름(6반음마다). 세게(0.6 · 0.15 · 1)는 앞앞 음으로 되돌아오기가 늘어서 가운데로 // 문장 설계도 2단계 — 억양 (12-22 오후, 아래 curve): 닻의 옥타브를 고를 때 곡선 몫 · 채우는 음이 곡선 쪽으로 끌리는 무게(반음마다) // 문장 설계도 1단계 — 숨 (12-22 오후, 아래 brIv): 켬 · 빠르기 이웃 폭(로그) · 고를 때 말할 자리의 빈 박 · 숨 자리의 음마다 덜 · 말할 자리 틈의 끝(박, 잔잔하면) · 문장 끝 음을 끄는 데까지(박)
  let TPL_LATE = true; // 문장 곡선을 그 문장의 실제 첫 음 높이로 뽑기 (12-23 밤, 아래 lateTpl)
  let STATIC_F = 1.5, STATIC_MIN = 32; // 한 코드 곡에서는 앞 말을 더 받는다 (12-24 원코드 잼, 아래 staticBar): 같은 코드가 STATIC_MIN마디 넘게 이어지는 자리(곡이 통째로 한 코드면 마디 수와 상관없이)에서 바로 앞 아이디어를 받는 몫의 배율 (1.5면 아이디어의 27%쯤 — 실제 통째로 한 코드인 솔로는 다 모아 36%, 솔로마다 가운데 27 ~ 28%, 코드가 움직이는 데는 20%)
  let SRC_PEN = 40, SRC_FREE = 0.3, SRC_BOOK = 4; // 한 솔로에 몰리지 않게 (12-23 밤 원코드 잼, 아래 srcCost): 최근에 빌린 마디 가운데 그 솔로의 몫이 SRC_FREE(책이 작으면 SRC_BOOK ÷ 책의 솔로 수)를 넘으면, 넘은 몫 × SRC_PEN만큼 그 솔로에서 새로 시작하는 줄을 덜 고름 (0.3 = 한 솔로가 셋에 하나를 넘지 않게 — 0.15로 두면 맞는 빠르기의 마디가 적은 곡에서 빠르기가 먼 마디를 더 빌리게 된다)
  let SEAM_K = 1.5, SEAM_TOL = 0.5; // 이음매 쉼 (12-22 문장 짜임 2판, 아래 seamCost)
  let RUN_MAX = 4, RUN_LEN = 2.5, RUN_BREATH = 3, RUN_KEEP = 1, RUN_IN = 3; // 길게 이어 가기 (12-20 아침): 한 연주자 최대 마디 · 마디마다 덤 · 쉬는 자리에서 끊으면 덤 · 앞 연주자를 이어 가면 덤 · 새 연주자가 문장 처음(쉰 뒤)에서 들어오면 덤
  let STYLE_W = Math.log(0.2); // 포스트밥 · 퓨전 마디를 고르는 무게 (다섯에 하나꼴, 12-19 밤 정석)
  const FN_OFF = { T: -0.1, S: 0, D: 0.06, d: 0.06, x: 0 }; // 기능의 숨: 빽빽함 자리 목표를 토닉은 조금 아래, 도미넌트는 조금 위로 (실제 박당 음 T 1.32 · S 1.5 · D 1.59)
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
  let CTB = null, POPB = null;
  /* 팝 문장 책 (12-20, js/popdata.js · tools/pop-learn.py): 꼴은 재즈 책과 같다. 없으면 { ok: false } */
  function popBook() { if (POPB && POPB.d === TT.popData) return POPB; const b = bookFrom(TT.popData); if (b.ok) POPB = b; return b; }
  function ctBook() {
    if (CTB) return CTB;
    const b = bookFrom(TT.ctData);
    if (b.ok) CTB = b; // 책이 아직 안 실렸으면 기억하지 않는다 (나중에 실리면 그때 만든다)
    return b;
  }
  function bookFrom(d) {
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
        return { chords, nx: nx ? { fam: nx[0], rel: b64(nx[1]), fn: nx[2] || 'x' } : null, notes, kind: so.g ? so.g[b] || '.' : '.', n: notes.length / 4, last: notes.length ? b64(notes[notes.length - 4]) : -1 }; // n 원래 음 수 · last 마지막 음 자리(12분의 1박): 흐름이 빽빽함 · 문장 끝 쉼으로 고른다
      });
    });
    return { ok: true, d, byPos, info };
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
    { id: 'hill', w: 0, parts: ['build', 'peak', 'down', 'mid'] }, // 일찍 오르고 풀기 (12-25: 꼭대기가 판의 앞쪽 · 가운데에 오는 줄거리가 모자라서 — 판이 형식을 읽을 때만 고른다, 아래 STORY_REAL)
  ];
  /* 꼭대기 자리를 실제처럼 (12-25, docs/pan.md '판이 곡을 읽는 법' · 사용자: "실제처럼가자"): 실제 솔로에서 가장 빽빽한 네 마디는 솔로의 다섯 토막에 12 · 24 · 23 · 22 · 19%로 퍼져 있다 (처음만 드묾).
   *  우리 줄거리는 끝이 꼭대기인 것(쌓아 올리기 · 숨 고르고 다시 · 계단)이 많아 14 · 14 · 16 · 30 · 26%였다. 줄거리마다 꼭대기 자리를 재서(잼 파트너가 지은 줄의 빽빽함으로) 몫을 다시 맞춘 것이 STORY_REAL —
   *  첫 판에서 이 몫대로 고르고, 앞 판이 높게 · 낮게 끝났을 때의 기울임(nextStory의 W)은 전과 같은 비율로 얹는다. 판이 곡의 형식을 읽어 넘길 때만 (안 넘기면 예전 몫) */
  const STORY_REAL = { arch: 0.09, build: 0.06, hot: 0.14, waves: 0.14, rebuild: 0.05, calm: 0.09, terrace: 0.06, plateau: 0.14, hill: 0.23 };
  function nextStory(prevId, lastI, rng, first, real = false) {
    const hi = lastI >= 0.4, lo = lastI <= -0.3;
    const W = { arch: hi ? 1.2 : 1, build: hi ? 0.8 : 1, hot: hi ? 0.55 : lo ? 0.95 : 0.7, waves: 0.75, rebuild: hi ? 0.5 : 0.75, calm: first ? 0.25 : hi ? 0.9 : lo ? 0.25 : 0.5, terrace: 0.75, plateau: hi ? 0.35 : 0.7, hill: hi ? 0.6 : 1 };
    if (real) { const W0 = { arch: 1, build: 1, hot: 0.95, waves: 0.75, rebuild: 0.75, calm: 0.25, terrace: 0.75, plateau: 0.7, hill: 1 }; return pickW(FLOW_STORIES.map((x) => [x, STORY_REAL[x.id] * (W[x.id] / W0[x.id]) * (x.id === prevId ? 0.3 : 1)]), rng); } // W0 = 첫 판(낮게 시작)의 W — 그때 STORY_REAL 그대로
    return pickW(FLOW_STORIES.map((x) => [x, W[x.id] * x.w * (x.id === prevId ? 0.3 : 1)]), rng);
  }
  // 판을 need마디가 될 때까지 줄거리 하나씩 잇는다. fl = { lv: [마디마다 세기], role: [구간], story: [줄거리], last: { id, I } } (앞에서부터 이번 바퀴 첫 마디)
  function extendFlow(fl, need, bpm, rng) {
    const f = fl && fl.lv ? { lv: fl.lv.slice(), role: fl.role.slice(), story: fl.story.slice(), last: fl.last } : { lv: [], role: [], story: [], last: null };
    const barSec = 240 / Math.max(40, Math.min(400, bpm || 140));
    while (f.lv.length < need) {
      const so = nextStory(f.last ? f.last.id : null, f.last ? f.last.I : -0.5, rng, !f.last);
      const lens = so.parts.map((r) => { const R = FLOW_ROLES[r], sec = R.sec[0] + (R.sec[1] - R.sec[0]) * rng(); return Math.max(r === 'build' ? 8 : 4, 4 * Math.round((sec * (so.scale || 1)) / barSec / 4)); });
      pushStory(f, so, lens, rng);
    }
    return f;
  }
  /* 판에 맞춘 흐름 (12-21 회사, docs/guide.md '판 통째로 짓기'. 사용자: "판을 짤때 동기발전 솔로를 아예 전체적으로 짜보고 어디서 끝나는지 어떻게 진행되는지 … 곡 구성이 괜찮은지 나왔으면좋겠어"):
   *  판(연주자 한 명의 솔로, 곡 한 바퀴쯤) 길이에 줄거리 하나를 꼭 맞게 펼친다. 구간 길이는 줄거리의 초 비율대로 네 마디 단위로 나누고, 판이 짧아 다 못 들어가면 가운데 구간부터 뺀다 (처음 · 끝 구간은 남긴다) */
  /* 판이 색까지 짠다 (12-25, docs/pan.md '3. 솔로와 판' · 사용자: "색은 사실 어쩌면 전형적인 곡 패턴이 확률적으로 나오는거지. 판이짜는거야 … 사실 따라간다는 말도 웃겨 같이 어울리는건 판이 선택해준다고 해야하나?
   *    큰흐름을 판이 짜보고, 거기서 세세하게 어떤 라인이 컴핑이 들어갈지 짜놓으면 베이스라인 탑노트 솔로가 어우러지지" → "판이 색까지 짜기는 바로 시작해줘"):
   *  판을 짤 때 칸마다 어떤 색이 열려 있는지를 먼저 정한다 — 'alt' 얼터드 · 'blue' 블루노트 · 'mi' 모달 인터체인지. 잼 파트너는 열린 칸에서만 그 색을 쓰고(planLearned의 colorPlan), 다른 파트도 같은 것을 읽는다.
   *  어느 칸이 될 수 있는지는 코드와 키만 본다 (전에 잼 파트너가 줄을 지으며 보던 자격 그대로): 블루노트 · 모달 인터체인지 = 3화음 칸이고 앞뒤 한 마디가 다 키 안 (블루스 결이면 I · IV · V 도미넌트 칸도 블루노트),
   *   모달 인터체인지는 메이저 키의 I · IV 메이저 3화음에서만, 얼터드 = 마이너로 풀리는 도미넌트 7.
   *  얼마나 자주: 전처럼 박마다 차오르는 색 토큰 (COL_A + COL_B × 판의 세기, COL_CAP까지) — 고조될수록 색이 는다. 열린 칸에서 줄이 색을 못 쓰는 일도 있어서(맞는 음이 없을 때) 토큰은 PAN_COL_K배로 넉넉히.
   *  bars = 곡 한 바퀴의 마디들 (칸에 slot) · lv = 판 전체의 마디마다 세기 · cycles = 판이 곡을 몇 번 도나 → 바퀴마다 { 칸 번호: 색 } */
  function panColors(bars, { key = null, lv = [], cycles = 1, blue = false, mi = false, alt = false, rng = Math.random, bpm = 0, nextFirst = null } = {}) {
    const out = Array.from({ length: cycles }, () => ({}));
    if (!key || !(blue || mi || alt) || !bars.length) return out;
    const keyMaj = mod(key.pc + (key.mode === 'minor' ? 3 : 0), 12), KEYSC = [0, 2, 4, 5, 7, 9, 11].map((x) => mod(keyMaj + x, 12)), major = key.mode !== 'minor', T = major ? keyMaj : mod(key.pc, 12);
    const cells = []; bars.forEach((bar, b) => bar.cells.forEach((c) => cells.push({ c, b, at: b * 4 + c.start, end: b * 4 + c.start + c.beats })));
    const dia = (c) => c.chord.tones.every((t) => KEYSC.includes(t.pc)), rootDeg = (c) => mod(c.chord.rootPc - T, 12), isMaj = (c) => c.chord.tones.length === 3 && c.chord.tones.some((t) => mod(t.pc - c.chord.rootPc, 12) === 4);
    const beatsOf = (f) => cells.reduce((a, x) => a + (f(x.c) ? x.c.beats : 0), 0) / Math.max(1, bars.length * 4);
    const bluesy = beatsOf((c) => famOf(c.chord) === 'd' && [0, 5, 7].includes(rootDeg(c))) > BLUES_MIN, slow = !(bpm > 190);
    const can = cells.map((x, i) => {
      const c = x.c, nx = i + 1 < cells.length ? cells[i + 1].c.chord : nextFirst || cells[0].c.chord, ks = [];
      const triad = c.chord.tones.length === 3 && cells.every((y) => y.at >= x.end + 4 || y.end <= x.at - 4 || dia(y.c));
      if (alt && famOf(c.chord) === 'd' && nx && mod(nx.rootPc - c.chord.rootPc, 12) === 5 && famOf(nx) === 'm') return ['alt'];
      if (blue && slow && (triad || (bluesy && famOf(c.chord) === 'd' && [0, 5, 7].includes(rootDeg(c))))) ks.push('blue');
      if (mi && slow && triad && major && isMaj(c) && (rootDeg(c) === 5 || rootDeg(c) === 0)) ks.push('mi');
      return ks;
    });
    let bk = COL_CAP, seen = 0; // seen: 여기까지 토큰을 채운 박 (판 처음부터)
    for (let cy = 0; cy < cycles; cy++) cells.forEach((x, i) => {
      const t0 = cy * bars.length * 4 + x.at;
      for (; seen < t0; seen++) bk = Math.min(COL_CAP, bk + PAN_COL_K * Math.max(0.02, COL_A + COL_B * (lv[Math.min(lv.length - 1, Math.floor(seen / 4))] || 0)));
      const ks = can[i]; if (!ks.length) return;
      const u = rng(), v = rng(); // 칸마다 주사위 둘 (열지 · 무엇을)
      if (bk < 1) return;
      if (ks[0] === 'alt') { if (u < ALT_ON) { out[cy][x.c.slot] = 'alt'; bk -= 1; } return; }
      if (u < PAN_VAR_P) { out[cy][x.c.slot] = ks.length > 1 ? (v < PAN_MI_W ? 'mi' : 'blue') : ks[0]; bk -= 1; }
    });
    return out;
  }
  /* 판이 곡을 읽는 법 — 형식 (12-25 집, docs/pan.md '판이 곡을 읽는 법' · 사용자: "판이 진행이랑 이런거보고 분위기를 좀 읽을줄 알아? 밴드마스터의 역량이 좀있어?" → 공부 걸음 1 ~ 4 "전부 실행해도 괜찮을것같아"):
   *  곡의 코드 진행에서 구간을 짐작한다 (우리 곡에는 A · B 표시가 없어서). 여덟 마디씩 끊고 (12마디는 한 구간 = 블루스, 여덟 마디 아래는 통째로 한 구간, 남는 마디는 마지막 구간 — 넷이 안 되면 앞 구간에 붙임),
   *  앞 여섯 마디의 코드(근음 · 갈래 · 자리)가 넷 넘게 같은 구간은 같은 글자 (A · A · B · A — 끝 두 마디의 턴어라운드는 달라도 같은 구간).
   *  → [{ at, len, label }]. 판 전체로는 panForm: 마디마다 구간 안 몇째(sk) · 구간 길이(sl) · 이 마디 뒤가 코러스 줄인가(cho) · 구간이 시작하는 마디(starts).
   *  짧게 도는 곡(여덟 마디 아래)은 판 안에서 여덟 마디가 한 구간이고 코러스 줄은 없다 (네 마디 루프 여덟 번 = 서른두 마디 한 코러스처럼). */
  function formOf(bars) {
    const n = bars.length, sig = bars.map((b) => b.cells.map((c) => c.chord.rootPc + famOf(c.chord) + '@' + c.start).join(' '));
    const cuts = []; // 구간이 시작하는 마디
    if (n <= 8 || n === 12) cuts.push(0);
    else { for (let a = 0; a < n; a += 8) cuts.push(a); if (n - cuts[cuts.length - 1] < 4 && cuts.length > 1) cuts.pop(); }
    const secs = cuts.map((a, i) => ({ at: a, len: (i + 1 < cuts.length ? cuts[i + 1] : n) - a, label: '' }));
    let next = 0;
    secs.forEach((x, i) => {
      for (let j = 0; j < i && !x.label; j++) { const y = secs[j], L = Math.min(6, x.len, y.len); let same = 0; for (let k = 0; k < L; k++) if (sig[x.at + k] === sig[y.at + k]) same++; if (x.len === y.len && L >= 4 && same >= L - 2) x.label = y.label; }
      if (!x.label) x.label = String.fromCharCode(65 + Math.min(25, next++));
    });
    return secs;
  }
  function panForm(bars, cycles = 1) {
    const n = bars.length, total = n * Math.max(1, cycles), sk = [], sl = [], cho = [], lab = [], starts = [];
    if (n >= 12) { const secs = formOf(bars); for (let c = 0; c < cycles; c++) secs.forEach((x) => { starts.push(c * n + x.at); for (let k = 0; k < x.len; k++) { sk.push(k); sl.push(x.len); lab.push(x.label); cho.push(x.at + k === n - 1 && c * n + n < total); } }); }
    else { const L = 8 % n === 0 ? 8 : n; for (let i = 0; i < total; i++) { const a = Math.floor(i / L) * L, len = Math.min(L, total - a); if (i === a) starts.push(a); sk.push(i - a); sl.push(len); lab.push('A'); cho.push(false); } }
    return { sk, sl, cho, lab, starts, chorus: n >= 12 ? n : total };
  }
  /* 판이 더블타임을 고른다 (12-25 낮, 사용자: "더블타임 켜놨다고 100% 들어가는게 아니라 지금 색처럼 켜놓으면 판 짤때 선택해서 사용하는거로 하자"
   *    → "곡 분위기 전환해서 다같이 더블타임을 한 코러스로 갈 수 있고 / 특정 마디 연주를 솔로로도 더블타임 잠깐 갔다올 수 있는거야?" → "1번 2번 다 만들어보자 / 실제 연주자와 같으면 진행하는거고"):
   *  실제 솔로는 늘 잘게 치지 않고 8분 느낌과 더블타임을 오간다 — 더블타임 마디(9음 넘게)의 몫이 ♩75 아래 71% · ♩75 ~ 95 51% · ♩95 ~ 115 42% · ♩115 ~ 150 31%,
   *  이어지는 길이는 가운데 2마디(넷 넘게 16 ~ 33%), 솔로의 처음 · 끝은 덜하고 가운데(고조된 데)에서 가장 많다 (guide.md '느린 곡은 실제의 절반만 친다').
   *  두 가지가 있고, 곡의 느낌이 어느 쪽을 쓸지 가른다 (같은 날 사용자가 듣고: "간단스트레이트가 … 더블타임솔로만 나올때 하는연주랑 섞어서 하면 좀 더 리드미컬해졌어 / 그런데 스윙노래에서는 섞어서 하면
   *    극한의 따단 따단 붙어가는 스윙이 섞여서 난잡하게 됐어 / 근데 다 같이 더블타임으로가면 곡전환의 느낌이 나서 그건 좋고" · "간단스트레이트에서는 또 다같이 더블타임으로가면 노래 두배로 틀은 웃긴노래가 됐어"):
   *   ① 솔로만 잠깐 (bars) — **스트레이트 곡에서만.** 밴드는 그대로, 솔로가 몇 마디 잘게 치다 돌아온다. 마디의 DT_BARS만큼을 토막(길이 DT_LEN)으로, 세기가 높은 마디에 더 자주 (실제 솔로의 몫 · 길이에 맞춘 값).
   *   ② 다 같이 (all) — **스윙 곡에서만.** 밴드 전체가 한 덩어리(적어도 16마디: 곡이 그보다 짧으면 바퀴를 묶어서)를 더블타임으로 — 곡이 바뀐 것 같은 분위기 전환.
   *      드물게 (DT_ALL: 안 나오는 판이 더 많게) · 판에 많아야 한 번 · 판의 첫 덩어리는 늘 평소대로 · 자리는 세기와 상관없이 아무 덩어리 (사용자: "가장 고조된쪽에서보다는 아예 갑자기 튈때가 맞는것같아
   *      고조된거랑 분위기전환이랑은 달라 / 희귀하게 나오는건 좋은것같아 … 확률을 많이 낮춰서 안나올때가 더 많은식으로"). 판이 덩어리 둘이 안 되면 안 나온다.
   *  lv = 판 전체의 마디마다 세기 · feel = 'straight' | 'swing' → { all: 바퀴마다, bars: 판의 마디마다 } */
  const DT_BARS = [[75, 0.88], [95, 0.6], [115, 0.46], [999, 0.26]], DT_LEN = [[1, 0.3], [2, 0.35], [3, 0.12], [4, 0.1], [6, 0.08], [8, 0.05]]; let DT_ALL = 0.3, DT_K = 1;
  function panDouble(lv, { cycles = 1, bars = 0, bpm = 120, rng = Math.random, feel = 'swing', first = true, prevAll = false } = {}) { // first: 재생의 첫 판인가 · prevAll: 앞 판이 다 같이 더블타임으로 끝났나 (덩어리가 하나뿐인 판 — 32마디 곡 한 코러스 — 은 판째로 고른다)
    const nb = bars || Math.max(1, Math.round(lv.length / Math.max(1, cycles))), total = nb * cycles, at = (T) => (T.find((x) => bpm <= x[0]) || T[T.length - 1])[1];
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), L = (b) => lv[Math.min(lv.length - 1, b)] || 0, m0 = mean(lv), all = Array(cycles).fill(false), out = Array(total).fill(false);
    if (feel !== 'straight') { // 스윙: 다 같이 한 덩어리만
      const g = nb >= 12 ? 1 : Math.max(1, Math.ceil(16 / nb)), blocks = Math.floor(cycles / g), u = rng(), v = rng(); // 덩어리: 12마디 넘는 곡은 한 코러스, 짧게 도는 곡은 16마디가 되게 바퀴를 묶어서 · 주사위는 늘 둘 (안 나와도 같은 차례)
      if (blocks < 2) { if (!first && !prevAll && u < DT_ALL) for (let c = 0; c < cycles; c++) { all[c] = true; for (let b = c * nb; b < c * nb + nb; b++) out[b] = true; } return { all, bars: out }; } // 덩어리가 하나뿐인 판: 첫 판이 아니고 앞 판이 평소였으면 판째로
      if (blocks >= 2 && u < DT_ALL) { const k = 1 + Math.min(blocks - 2, Math.floor(v * (blocks - 1))), c0 = k * g, c1 = k === blocks - 1 ? cycles : c0 + g; for (let c = c0; c < c1; c++) { all[c] = true; for (let b = c * nb; b < c * nb + nb; b++) out[b] = true; } }
      return { all, bars: out };
    }
    const free = (b) => b >= 0 && b < total && !out[b], target = Math.round(Math.min(0.95, at(DT_BARS) * DT_K) * total); // 스트레이트: 솔로만 잠깐
    let got = 0;
    for (let tries = 0; tries < 400 && got < target; tries++) {
      let r = rng(), len = 1; for (const [n, p] of DT_LEN) { len = n; r -= p; if (r <= 0) break; }
      len = Math.min(len, target - got);
      const w = []; let sum = 0;
      for (let b = 0; b + len <= total; b++) { let ok = true; for (let k = 0; ok && k < len; k++) ok = free(b + k); /* 토막끼리 붙어도 된다 (붙으면 더 긴 더블타임이 된다: 느린 곡은 넷 넘게 이어지는 것이 셋에 하나) */ const v = ok ? Math.exp(1.6 * (mean(Array.from({ length: len }, (_, k) => L(b + k))) - m0)) : 0; w.push(v); sum += v; }
      const u = rng() * sum; if (!(sum > 0)) continue;
      let acc = 0, pick = -1; for (let b = 0; b < w.length; b++) { acc += w[b]; if (w[b] > 0 && u <= acc) { pick = b; break; } }
      if (pick < 0) continue;
      for (let k = 0; k < len; k++) out[pick + k] = true; got += len;
    }
    return { all, bars: out };
  }
  function panFlow(total, bpm, rng, last, n = 1, form = null) { // n: 줄거리를 몇 개 이어서 (12-22 판 길이 2배 · 4배: 기본 길이마다 하나, 앞 줄거리 끝에서 이어서)
    const f = { lv: [], role: [], story: [], last: last || null };
    const allUnits = Math.max(1, Math.round(total / 4)), K = Math.max(1, Math.min(n | 0 || 1, allUnits));
    for (let si = 0, used = 0; si < K; si++) {
    const units = Math.round(((si + 1) * allUnits) / K) - used; used += units;
    const so0 = nextStory(f.last ? f.last.id : null, f.last ? f.last.I : -0.5, rng, !f.last, !!form);
    const parts = so0.parts.slice();
    while (parts.length > 1 && parts.length > units) parts.splice(Math.floor(parts.length / 2), 1);
    const so = Object.assign({}, so0, { parts });
    const want = parts.map((r) => { const R = FLOW_ROLES[r]; return (R.sec[0] + R.sec[1]) / 2 * (so.scale || 1) * (0.8 + 0.4 * rng()); });
    const sum = want.reduce((a, x) => a + x, 0);
    const lens = want.map((x) => Math.max(1, Math.round((x / sum) * units)));
    let d = units - lens.reduce((a, x) => a + x, 0);
    for (let k = 0; d !== 0 && k < 64; k++) { const i = d > 0 ? lens.indexOf(Math.min(...lens)) : lens.indexOf(Math.max(...lens)); if (d < 0 && lens[i] <= 1) break; lens[i] += d > 0 ? 1 : -1; d += d > 0 ? -1 : 1; }
    const L4 = lens.map((x) => x * 4);
    if (form && form.starts && L4.length > 1) { // 형식을 읽었으면: 줄거리의 구간 경계를 가까운(네 마디 안) 구간 줄로 FORM_SNAP만큼 옮긴다 (실제: 여덟 마디 토막이 빽빽함을 설명하는 몫이 구간에 맞추면 20.8% · 밀면 15 ~ 17%)
      const base = f.lv.length, end = base + L4.reduce((a, x) => a + x, 0); let cuts = []; L4.reduce((a, x) => { cuts.push(a + x); return a + x; }, base); cuts.pop();
      cuts = cuts.map((cu, i) => {
        const u = rng(), v = rng(); if (u >= FORM_SNAP || form.starts.includes(cu)) return cu;
        const near = form.starts.filter((x) => Math.abs(x - cu) <= 4 && x > base && x < end); if (!near.length) return cu;
        const d = Math.min(...near.map((x) => Math.abs(x - cu))), best = near.filter((x) => Math.abs(x - cu) === d);
        return best[Math.min(best.length - 1, Math.floor(v * best.length))];
      });
      const ok = cuts.every((cu, i) => cu - (i ? cuts[i - 1] : base) >= (parts[i] === 'build' && L4[i] >= 8 ? 8 : 4)) && end - cuts[cuts.length - 1] >= 4;
      if (ok) cuts.concat([end]).forEach((cu, i) => { L4[i] = cu - (i ? cuts[i - 1] : base); });
    }
    pushStory(f, so, L4, rng);
    }
    while (f.lv.length > total) { f.lv.pop(); f.role.pop(); f.story.pop(); }
    if (form && form.sk) { f.sk = form.sk.slice(0, total); f.sl = form.sl.slice(0, total); f.cho = form.cho.slice(0, total); f.lab = form.lab ? form.lab.slice(0, total) : null; } // 마디마다 구간 안 자리 — 잼 파트너가 읽는다 (planLearned)
    return f;
  }
  function pushStory(f, so, lens, rng) { // 줄거리 하나를 마디마다 세기로 (extendFlow · panFlow)
    {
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
  }
  function planLearned(bars, { rng = Math.random, state = null, nextFirst = null, orn = false, feel = 'swing', bpm = 0, pass = false, ten = false, fill = false, two = false, pent = false, key = null, blue = false, mi = false, alt = false, pan = null, style = null, runSc = true, walk = true, dt = false, flow: flowIn = null, colorPlan = null } = {}) { // dt: 더블타임 — bars는 이미 두 배로 편 엔진 마디 · bpm은 두 배 (위 planCycle · planDouble이 부른다) // runSc · walk: 시험 · 판 검수가 이 바퀴의 '빠른 줄을 스케일 걸음으로' · '닻 사이 스케일 걸음'만 뺄 때 false (12-23 밤) // pan: 판 { bars 판 길이(마디), at 이 바퀴가 판의 몇째 마디부터 } (12-21)
    /* 단순한 곡은 팝 문장 책에서 (12-20, 사용자: "얘는 정돈이 좀 안되어 보이는데 교보재가 없어서 그런가?" → MusicXML 열 곡 → "해보자!"):
     *  곡의 키 밖 코드가 박의 SIMPLE_NONDIA 아래이고 3화음이 박의 절반 넘으면, 책이 있을 때 재즈 책 대신 팝 책 (팝 · 락 · 블루스 기타 솔로) */
    const keyMaj0 = key ? mod(key.pc + (key.mode === 'minor' ? 3 : 0), 12) : null;
    const KS0 = keyMaj0 == null ? null : [0, 2, 4, 5, 7, 9, 11].map((x) => mod(keyMaj0 + x, 12));
    const beatsOf = (f) => bars.reduce((a2, bar) => a2 + bar.cells.reduce((x, c) => x + (f(c) ? c.beats : 0), 0), 0) / Math.max(1, bars.length * 4);
    const popOk = !!KS0 && beatsOf((c) => !c.chord.tones.every((t) => KS0.includes(t.pc))) < SIMPLE_NONDIA && beatsOf((c) => c.chord.tones.length === 3) > 0.5;
    /* 스타일 (12-23, 사용자: "스타일을 구분지어서 얘로 연주해봤다가 쟤로 연주해봤다가 해야할까" → docs/guide.md '스타일 나누기'): 엔진은 하나, 빌려 오는 재료만 갈아 끼운다.
     *  jazz = 재즈 책 (포스트밥 · 퓨전은 다섯에 하나꼴) · modern = 재즈 책에서 포스트밥 · 퓨전 위주 (나머지가 다섯에 하나꼴) · pop = 팝 책. 안 고르면(null) 곡을 보고: 단순한 곡은 팝, 아니면 재즈 */
    const sty = style === 'jazz' || style === 'modern' || style === 'pop' ? style : popOk ? 'pop' : 'jazz';
    const pb = sty === 'pop' ? popBook() : { ok: false };
    const book = pb.ok ? pb : ctBook();
    const st = Object.assign({ midi: null, chord: null, phrase: null, tie: false, shift: false, run: 0, src: null }, state || {});
    /* 더블타임 (12-24, 위 planCycle): 엔진의 마디 둘 · 박 둘이 곡의 하나 (U = 2). 엔진은 '두 배 빠른 곡'으로서 스스로 맞으니 대부분은 그대로 두고, 곡 기준이어야 하는 것만 U로 본다 —
     *  판의 흐름(NSB 곡의 마디 수 · bpmS 곡의 빠르기로 짓고 엔진 마디로 편다) · 문장 길이 표의 빠르기 · 한 코드가 이어지는 마디 수 · 필인 사이 · 코드가 바뀌는 자리(startsC) · 타겟음 · 접근음 사이 · 색의 앞뒤 한 마디.
     *  dt가 아니면 U = 1이라 아래 식은 전과 한 글자도 다르지 않게 돈다 (주사위 차례까지) */
    const U = dt ? 2 : 1, NSB = bars.length / U, bpmS = (bpm || 140) / U;
    /* 최근에 빌려 쓴 마디 (12-21 밤 판 검수, 사용자: "'간단 스트레이트' 시뮬좀 돌려봐 얼타고있는게 좀 많은가?" → 네 마디 곡에서 같은 솔로의 같은 세 마디(238번 솔로 0 ~ 2마디)를 열 바퀴에 다섯 번 같은 자리에 골랐다):
     *  마지막 USED_N마디 안에 쓴 실제 마디는 고를 때 마디마다 REP_PEN만큼 덜 (길게 이어 가기는 평균 밖에서 빼서 통째로 되풀이하는 묶음은 거의 안 고름) */
    const used = new Set(st.used || []), usedKey = (c) => c.s + ':' + c.b;
    /* 한 솔로에 몰리지 않게 (12-23 밤, 원코드 잼 공부 · tools/onechord-gen.js): 한 코드가 길게 이어지는 곡은 맞는 실제 마디(같은 코드가 이어지던 마디)가 책에 몇 솔로뿐이라
     *  한 솔로를 통째로 베끼다시피 했다 (Dm7 한 코드 ♩160: 빌린 마디의 69%가 한 솔로 — 책의 그 빠르기 '마이너 토닉이 이어지는 마디' 873개 가운데 575개가 그 솔로).
     *  최근에 빌린 마디(앞 바퀴들의 used + 이 바퀴에서 고른 것) 가운데 한 솔로의 몫이 SRC_FREE(셋에 하나)를 넘으면, 넘은 몫 × SRC_PEN만큼 그 솔로에서 '새로 시작하는' 줄을 덜 고른다
     *  (이어 가던 줄은 그대로 — 길게 이어 가기는 건드리지 않는다). 스윙 재즈 곡은 한 솔로의 몫이 5 ~ 7%라 안 걸린다 (같은 주사위로 같은 줄).
     *  몰리는 것은 한 코드 곡만이 아니었다: 7화음 스트레이트 곡도 책의 스트레이트 솔로가 적어 느린 빠르기에서 한 솔로가 32 ~ 47% (♩80 ~ 110) → 26 ~ 31%.
     *  문턱을 0.15로 잡으면 한 솔로의 몫은 20%대까지 내려가지만, 빠르기가 맞는 마디가 적은 곡(스트레이트 ♩80)에서 빠르기가 먼 솔로의 마디를 더 빌린다 (29 → 42%) — 0.3이면 그대로 (31%).
     *  팝 책은 솔로가 열뿐이라 한 솔로의 몫이 원래 크다 (1564 3화음 곡 35%) — 넘어도 되는 몫을 책의 크기에 맞춘다 (SRC_BOOK ÷ 솔로 수 = 40%) */
    /* 한 코드 곡 (12-24 원코드 잼 공부, tools/onechord-motif.py): 같은 코드가 STATIC_MIN마디 넘게 이어지는 마디 (바퀴를 돌아서도 센다 — 한 코드뿐인 곡은 마디 수와 상관없이 전부).
     *  실제 솔로에서 같은 코드가 8마디 넘게 이어지는 구간(32솔로 · 아이디어 1,482개)은 아이디어의 36%가 바로 앞 아이디어의 변주다 (코드가 움직이는 데는 20%).
     *  쪼개 보면 그 차이는 **곡이 통째로 한 코드인 솔로**(64마디 넘는 구간 · 8솔로 · 아이디어 477개: 36%, 솔로마다 16 ~ 56% · 가운데 28%쯤)와 콜트레인의 Impressions 둘(44 · 51%)에서 나오고,
     *  그 밖의 8 ~ 31마디 구간(모드 곡의 구간 · 블루스 첫머리)은 22%로 움직이는 데와 같다. 그래서 통째로 한 코드인 꼴(STATIC_MIN 32마디 넘게)에서만, 솔로마다 고르게 본 쪽(27%쯤)으로 올린다 (아래 동기 굴리기의 STATIC_F).
     *  근거는 세지 않다 — 36%는 연주자 다섯의 여덟 솔로고 크리스 포터 · 밥 버그가 끌어올린 값, 같은 솔로 안에서 견주면 거꾸로 (표본 작음), 같은 연주자의 다른 솔로와 견주면 10명 가운데 6명이 한 코드에서 더 받는다 (차이 가운데 +7.6%p).
     *  구간 안 자리에 따라 달라지지는 않는다 (첫 네 마디 37% · 그 뒤 36%). 마디 리듬이 앞 마디와 닮는 몫은 한 코드라고 늘지 않는다 (우연의 1.2배, 움직이는 데와 같다) — 받는 것은 리듬 꼴이 아니라 아이디어.
     *  변주가 잇따르는 길이(세 번 넘게 29 ↔ 16%)는 안 건드렸다 (받기 시작하는 몫만) */
    const staticBar = bars.map(() => false);
    { const n = bars.length, syms = bars.map((bar) => (bar.cells.every((c) => c.chord.symbol === bar.cells[0].chord.symbol) ? bar.cells[0].chord.symbol : null));
      for (let b = 0; b < n; b++) { if (syms[b] == null) continue; let len = 1; for (let k = 1; k < n && syms[(b + k) % n] === syms[b]; k++) len++; if (len < n) for (let k = 1; k < n && syms[(b - k + n) % n] === syms[b]; k++) len++; if (len >= Math.min(STATIC_MIN * U, n)) staticBar[b] = true; } } // 더블타임: STATIC_MIN은 곡의 마디 수 (엔진 마디로는 두 배)
    const srcN = new Map(); let srcTot = 0;
    (st.used || []).forEach((k) => { const s2 = Number(String(k).slice(0, String(k).indexOf(':'))); srcN.set(s2, (srcN.get(s2) || 0) + 1); srcTot++; });
    const srcFree = Math.max(SRC_FREE, SRC_BOOK / Math.max(1, book.d.solos.length));
    const srcCost = (c) => (SRC_PEN && srcTot >= 16 ? SRC_PEN * Math.max(0, (srcN.get(c.s) || 0) / Math.max(32, srcTot) - srcFree) : 0);
    const srcNote = (c) => { if (!c) return; srcN.set(c.s, (srcN.get(c.s) || 0) + 1); srcTot++; };
    delete st.regLevel; // 12-19 밤: 음역은 판의 세기로 (예전 네 마디 무작위 걸음)
    /* 판이 늘 있게 (12-25, docs/pan.md · 사용자: "우리가 판을짜잖아 그 판이 밴드마스터인거야"): 흐름(줄거리 · 구간 · 마디마다 세기)을 판이 짜서 넘겨주면(flowIn = 이번 바퀴 + 다음 바퀴 첫 마디, 곡의 마디) 그대로 쓴다 —
     *  잼 파트너를 껐다 켜도, 다른 파트가 읽어도 같은 줄거리. 안 넘겨주면 예전대로 여기서 굴린다 (그 길은 주사위 하나 안 바뀐다) */
    const padTo = (a, n) => { const o = a.slice(0, n); while (o.length < n) o.push(o.length ? o[o.length - 1] : 0); return o; };
    const flowS = flowIn && flowIn.lv && flowIn.lv.length ? { lv: padTo(flowIn.lv, NSB + 1), role: padTo(flowIn.role, NSB + 1), story: padTo(flowIn.story, NSB + 1), last: flowIn.last || null, sk: flowIn.sk ? flowIn.sk.slice(0, NSB + 1) : null, sl: flowIn.sl ? flowIn.sl.slice(0, NSB + 1) : null, cho: flowIn.cho ? flowIn.cho.slice(0, NSB + 1) : null }
      : extendFlow(pan && pan.at === 0 ? panFlow(pan.bars, bpmS, rng, st.flow ? st.flow.last : null, pan.n || 1) : st.flow, NSB + 1, bpmS, rng); // 흐름: 이번 바퀴 마디마다 세기 (다음 바퀴 첫 마디까지) · 판 첫 바퀴면 판에 맞춘 줄거리부터 (12-21)
    /* 더블타임: 흐름은 곡의 마디 · 곡의 빠르기로 짓고(pan도 곡의 마디, state.flow도) 마디마다 둘로 편다 — 구간은 곡의 네 마디 단위 그대로고, 같은 주사위면 dt를 켜든 끄든 같은 줄거리다.
     *  엔진 마디로 지으면(두 배 빠른 64마디 곡처럼) 구간이 곡의 두 마디 단위가 되어 곡 형식(네 · 여덟 마디)과 어긋나고, 판 구성표(네 마디마다 구간)가 그 경계를 못 보여 준다 */
    const dbl = (a) => (a ? a.flatMap((x) => [x, x]) : null);
    const flow = dt ? { lv: flowS.lv.flatMap((x) => [x, x]), role: flowS.role.flatMap((x) => [x, x]), story: flowS.story.flatMap((x) => [x, x]), last: flowS.last, sk: dbl(flowS.sk), sl: dbl(flowS.sl), cho: dbl(flowS.cho) } : flowS;
    /* 판이 곡의 형식을 읽어 넘겼으면 (flow.sk · sl · cho, 12-25 '판이 곡을 읽는 법' · tools/form-study.py · 잼 파트너 쪽은 tools/form-gen.js) 필인을 실제 몫으로:
     *  실제 솔로는 세기가 오르는 자리 앞 마디가 평균(1.05, 솔로 평균 = 1) · 코러스 끝 마디는 오히려 성기다 (0.85 · 1.5배 넘게 빽빽한 몫 12% ↔ 그 밖 17 ~ 23%).
     *  전에는 고조되는 경계 앞을 열에 여덟 넘게 · 코러스 끝을 열에 셋 채워서 거꾸로였다 (코러스 끝 마디 1.2 ~ 1.3) → FORM_UP · FORM_TURN (코러스 줄 앞이면 FORM_UP의 절반).
     *  해 보고 뺀 것 (재도 안 달라져서): 여덟 마디 구간 안 자리마다의 곡선(실제: 첫 마디 0.92 · 여섯째 1.14 · 여덟째 0.92)과 코러스 끝 마디를 빌릴 마디의 빽빽함 자리(q)로 옮기기 —
     *   마디 하나의 빽빽함은 q를 잘 안 따른다 (같은 솔로를 몇 마디씩 이어 빌리고, 꾸밈 줄 · 도미넌트 덤이 따로 얹혀서). 코러스 끝 마디는 아직 1.1쯤 — 남은 것.
     *  형식을 안 받으면 (구간 붙잡기 · 도구 · 시험) 예전대로 */
    const formed = !!(flow.sk && flow.sl);
    const lvAt = (b) => flow.lv[Math.max(0, Math.min(flow.lv.length - 1, b))], roleAt = (b) => flow.role[Math.max(0, Math.min(flow.role.length - 1, b))];
    /* 문장 설계도 1단계 — 숨 (12-22 오후, docs/guide.md '문장 설계도', 사용자: "1. 실제대로 / 2. 그대로두기 / 3. 기타쪽을 따라야지"):
     *  바퀴를 짓기 전에 '말하기 · 숨'을 먼저 정한다. 문장 길이 · 숨은 숨이 필요 없는 악기(기타 · 피아노 · 비브라폰)의 실제 짝(js/phrasedata.js timing, tools/phrase-plan.py)에서
     *  이 빠르기 이웃(로그 빠르기 PLAN_SIG)을 뽑아 초 → 박 (♩120 ~ 180이면 가운데 4.6초 · 숨 0.43초. 관악기 2.8초 · 0.75초보다 길게 말하고 짧게 숨). 흐름의 '숨 고르기' 마디에선 말을 반, 숨을 세 배로.
     *  빌릴 마디는 이 계획에 맞게(말할 자리에 비지 않고 숨 자리엔 음이 없게) 더 고르고(planCost), 숨 자리에 남은 음은 덜어 내고 말할 자리의 큰 틈은 박 위 코드톤으로 메운다(아래).
     *  숨을 사이에 둔 음이 문장 끝 · 첫 음 (phEnd · phStart: 손 자리 · 같은 음으로 받기 · 동기 아이디어 · 끝맺음이 이걸 본다). 바퀴를 넘으면 걸친 토막을 이어서 (state.ph), 판 첫 바퀴는 새로 */
    const PD = TT.phraseData, usePlan = PLAN_ON && !!(PD && PD.timing && PD.timing.length), NBT = bars.length * 4;
    const brIv = [], talks = [], phIn = !(pan && pan.at === 0) && st.ph ? st.ph : null; // 숨 구간 [s, e) (박, 이 바퀴 기준) · 앞 바퀴에서 이어 온 토막
    let phCarry = null, phCross = null;
    const pickTplU = (L, h, r) => { // 길이 L초 · 시작 높이 h(가운데에서 반음)에 맞는 실제 문장 곡선 하나 (주사위 r)
      const TB = PD.tpl; if (!TB || !TB.length) return null;
      const want = L * 10; let lo = 0, hi = TB.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (TB[mid][0] < want) lo = mid + 1; else hi = mid; }
      const W = TPL_H && h != null && TB[0].length >= 8 ? TPL_WIN : 100, a2 = Math.max(0, lo - W), z = Math.min(TB.length, lo + W);
      if (W === 100) return TB[a2 + Math.floor(r * (z - a2))].slice(1, 7);
      const w = []; let sum = 0;
      for (let i = a2; i < z; i++) { const d = TB[i][7] - h, x = Math.exp(-(d * d) / (2 * TPL_SIG * TPL_SIG)); w.push(x); sum += x; }
      let x = r * sum; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return TB[a2 + i].slice(1, 7); }
      return TB[z - 1].slice(1, 7);
    };
    /* 곡선을 늦게 뽑기 (12-23 밤, docs/guide.md '마디를 고르면서 바로 음까지 짓기'): 문장 곡선은 그 문장의 시작 높이에 달려 있는데(공부 3: 가운데보다 3 ~ 7반음 위에서 시작한 실제 문장은 72%가 첫 음이 꼭대기),
     *  계획을 세울 때의 시작 높이는 어림이라(앞 곡선대로 갔다 치고) 실제 첫 음과 잘 안 맞았다. 그래서 닻을 지으며 그 문장의 첫 음이 정해지는 때에
     *  같은 주사위(g.u) · 같은 길이(g.L초)로 그 높이에 맞는 곡선을 다시 뽑는다 (계획 때 뽑은 것은 마디를 고를 때의 어림으로만). 높이(반음)마다 한 번만 뽑아 적어 둔다.
     *  잰 것 ([연주], 문장 8,600개): 3 ~ 7반음 위에서 시작한 문장의 첫 음이 꼭대기 51 → 60% (실제 72) · 첫 음보다 낮게 끝남 72 → 75% (78) · 7반음 넘게 위 86 → 90% (90) · 높게→낮게 18.8 → 20.0% (26).
     *  같은 밤에 '고르는 동안 내 줄을 지어 보며 고르기'도 만들어 재 봤는데 (지어 본 닻이 실제와 87% 같은 음) 들리는 모양은 안 바뀌어서 지웠다 — 지우기 전 모습은 git 92f3467 */
    const lateTpl = (g, h) => {
      if (!TPL_LATE || !g || g.u == null || g.L == null || !TPL_H) return g ? g.tpl : null;
      const k = Math.max(-24, Math.min(24, Math.round(h)));
      if (!g.late) g.late = new Map();
      let t = g.late.get(k); if (t === undefined) { t = pickTplU(g.L, k, g.u); g.late.set(k, t); }
      return t;
    };
    if (usePlan) {
      const spb = 60 / (bpm || 140), lt = Math.log(dt && !DT_PLAN ? bpm || 140 : bpmS); // 더블타임: 문장 길이 · 숨(초)은 곡의 실제 빠르기의 것 (DT_PLAN) — 느린 곡의 문장은 초로 재면 느린 곡의 문장이다. 박으로 바꿀 때(spb)는 엔진의 박
      const W = PD.timing.map((x) => Math.exp(-((Math.log(x[0]) - lt) ** 2) / (2 * PLAN_SIG * PLAN_SIG))), sumW = W.reduce((a2, x) => a2 + x, 0);
      const draw = () => { let r = rng() * sumW; for (let i = 0; i < W.length; i++) { r -= W[i]; if (r <= 0) return PD.timing[i]; } return PD.timing[PD.timing.length - 1]; };
      const segs = [];
      let t = 0;
      /* 문장 곡선 뽑기 (2단계 억양) — 길이(초)가 비슷하고, 시작 높이가 비슷한 실제 문장 곡선 하나.
       *  12-23 밤 (문장 설계도 마무리, tools/phrase-plan.py): 실제 문장의 모양은 시작 높이에 달려 있다 — 솔로 가운데보다 7반음 넘게 위에서 시작하면 90%가 첫 음보다 낮게 끝나고(가장 높은 음이 첫 음),
       *  7반음 넘게 아래에서 시작하면 89%가 올라간다 (첫 음 높이 ↔ 끝 − 첫 상관 −0.68, 문장은 어디서 시작하든 가운데 쪽에서 끝난다). 전에는 시작 높이와 상관없이 뽑아서
       *  높은 데서 오르는 곡선 · 낮은 데서 내리는 곡선이 음역에 눌려 납작해졌다. 시작 높이는 여기서 미리 어림한다: 앞 문장의 끝 · 평균(그 곡선대로 갔다 치고)에서 손 자리 받기(handAt과 같은 식) */
      let tplU = null; // 방금 곡선을 뽑은 주사위 (그 말하기 토막에 적어 둔다: 문장의 실제 첫 음 높이로 다시 뽑을 때 같은 주사위로 — 아래 lateTpl)
      const pickTpl = (L, h) => { tplU = null; const TB = PD.tpl; if (!TB || !TB.length) return null; tplU = rng(); return pickTplU(L, h, tplU); };
      let hEnd = st.midi != null ? st.midi : null, hMean = null; // 앞 문장의 끝 · 평균 높이 (어림)
      const startAt = () => { if (hEnd == null) return REG_CEN; const wC = hEnd > REG_CEN ? HAND_CEN_UP : HAND_CEN_DN, m = hMean != null ? hMean : hEnd; return (1 - wC) * (HAND_END * hEnd + (1 - HAND_END) * m) + wC * REG_CEN; };
      const follow = (p0, tpl) => { if (!tpl) return; const up = Math.max(0, ...tpl), dn = Math.min(0, ...tpl), su = up > 0 && p0 + up > CT_HI - 1 ? Math.max(0, CT_HI - 1 - p0) / up : 1, sd = dn < 0 && p0 + dn < CT_LO + 1 ? Math.max(0, p0 - CT_LO - 1) / -dn : 1, v = [0, ...tpl].map((y) => (y > 0 ? y * su : y * sd)); hEnd = p0 + v[v.length - 1]; hMean = p0 + v.reduce((a2, y) => a2 + y, 0) / v.length; }; // 그 곡선대로 갔을 때의 끝 · 평균 (음역에 눌리는 것까지)
      if (phIn) { segs.push({ kind: phIn.kind, s: phIn.s, e: phIn.e, br: phIn.br, tpl: phIn.tpl, u: phIn.u, L: phIn.L }); t = phIn.e; if (phIn.kind === 'talk') { segs.push({ kind: 'breath', s: t, e: t + phIn.br }); t += phIn.br; if (st.curve && st.curve.p0 != null) follow(st.curve.p0, phIn.tpl); } }
      while (t < NBT + 1e-9) {
        const [, l10, b100] = draw(), calm = roleAt(Math.floor(t / 4)) === 'breath';
        const talk = Math.max(1, ((l10 / 10) / spb) * (calm ? 0.5 : 1)), br = Math.max(0.25, ((b100 / 100) / spb) * (calm ? 3 : 1));
        const p0 = startAt(), tp = pickTpl(talk * spb, p0 - REG_CEN); follow(p0, tp);
        segs.push({ kind: 'talk', s: t, e: t + talk, br, tpl: tp, u: tplU, L: talk * spb }); t += talk;
        segs.push({ kind: 'breath', s: t, e: t + br }); t += br;
      }
      segs.forEach((g) => { if (g.kind === 'breath') brIv.push([g.s, g.e]); else talks.push(g); });
      const cross = segs.find((g) => g.s < NBT - 1e-9 && g.e > NBT + 1e-9) || segs.find((g) => g.s >= NBT - 1e-9);
      if (cross) { phCarry = { kind: cross.kind, s: cross.s - NBT, e: cross.e - NBT, br: cross.br, tpl: cross.tpl, u: cross.u, L: cross.L }; phCross = cross; }
    }
    const tplVal = (tpl, x) => { const k = Math.max(0, Math.min(5.999, x * 6)), i = Math.floor(k), f = k - i, pts = [0, ...tpl]; return pts[i] * (1 - f) + pts[i + 1] * f; };
    const talkAt = (x) => talks.find((g) => x >= g.s - 1e-9 && x < g.e - 1e-9) || null;
    const inBreath = (x) => brIv.some(([a2, z]) => x >= a2 - 1e-9 && x < z - 1e-9);
    const brOverlap = (a2, z) => brIv.reduce((acc, [p, q]) => acc + Math.max(0, Math.min(z, q) - Math.max(a2, p)), 0);
    const brFrom = (x) => { let best = Infinity; brIv.forEach(([p]) => { if (p > x + 1e-9 && p < best) best = p; }); return best; };
    const parsed = new Map(), notesAt = (inf) => { if (!inf || !inf.notes) return []; let v = parsed.get(inf); if (!v) { v = notesOf(inf.notes); parsed.set(inf, v); } return v; };
    const planCost = (inf, b) => { // 그 마디가 계획에 얼마나 안 맞나: 말할 자리에서 소리가 안 나는 박 · 숨 자리에 놓인 음
      if (!usePlan) return 0;
      const o = b * 4, ns = notesAt(inf);
      let sil = 0, cov = 0, brN = 0;
      ns.forEach((n, i) => { const a2 = n.tick / 12, nx = ns[i + 1], z = Math.min(4, nx && nx.tick - n.tick <= 12 ? nx.tick / 12 : a2 + Math.max(0.5, n.dur / 12)); if (a2 > cov + 1e-9) sil += (a2 - cov) - brOverlap(o + cov, o + a2); cov = Math.max(cov, z); if (inBreath(o + a2)) brN++; });
      if (cov < 4) sil += (4 - cov) - brOverlap(o + cov, o + 4);
      let cont = 0;
      const g = CURVE_ON && CONT_K && ns.length >= 2 ? talkAt(o + 2) : null;
      if (g && g.tpl) { let r = 0; for (let i = 1; i < ns.length; i++) r += ns[i].iv; const L = Math.max(0.5, g.e - g.s), dT = tplVal(g.tpl, (o + 4 - g.s) / L) - tplVal(g.tpl, (o - g.s) / L); cont = CONT_K * Math.abs(r - dT) / 6; } // 2단계 억양: 실제 마디의 오르내림으로 곡선을 짓는다 (도수 · 걸음은 연주자 그대로)
      return (lvAt(b) < -0.3 ? 0.3 : 1) * (PLAN_SIL * sil + PLAN_BR * brN) + cont; // 잔잔 · 숨 고르기 · 내려놓기 끝에선 성긴 마디를 그대로 (흐름의 대비)
    };
    const markPhrases = (list) => { // 숨을 사이에 둔 음: 앞 음은 문장 끝 · 뒤 음은 문장 첫 음
      list.forEach((n) => { n.phStart = false; n.phEnd = false; });
      if (!usePlan || !list.length) return;
      list[0].phStart = !phIn || phIn.kind === 'breath' || phIn.s >= -1e-6 || brOverlap(-1e9, list[0].beat) > 1e-9;
      for (let i = 1; i < list.length; i++) if (brOverlap(list[i - 1].beat, list[i].beat) > 1e-9) { list[i].phStart = true; list[i - 1].phEnd = true; }
      const z = list[list.length - 1]; if (brFrom(z.beat) <= NBT + 1e-9) z.phEnd = true;
    };
    const out = bars.map(() => []);
    const END = bars.length * 8;
    const starts = [];
    bars.forEach((bar, b) => bar.cells.forEach((c) => starts.push({ abs: b * 8 + Math.round(c.start * 2), at: b * 4 + c.start, cell: c })));
    const startsC = dt ? starts.filter((x) => !x.cell.dtCont) : starts; // 곡의 칸이 시작하는 자리 (더블타임: 엔진 마디 줄에서 갈린 칸의 뒤쪽은 뺀다 — 거기는 코드가 바뀌는 자리가 아니다. 그 자리의 코드를 찾는 일은 starts 그대로)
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
      if (sty === 'modern' ? so.st !== 'P' && so.st !== 'F' && so.st !== 'R' : so.st === 'P' || so.st === 'F') sc += STYLE_W;
      if (bpm && so.bpm) { const r = so.bpm / bpm; sc += r > 0.8 && r < 1.25 ? 1.5 : r > 0.65 && r < 1.55 ? 0.5 : -4; } // 빠르기가 너무 다르면 거의 안 고른다 (느린 발라드의 빽빽한 16분이 보통 빠르기에서 너무 빨라진다)
      return sc;
    };
    /* 흐름 (12-19 밤): 마디의 세기 lv를 후보들 안 빽빽함(원래 음 수)의 자리 q = (lv + 1) / 2로 바꿔 그 근처를 고른다 — 잔잔 · 숨 고르기면 그 연주자들이 성기게 친 마디, 꼭대기면 몰아친 마디.
     *  자리는 빠르기가 맞는 후보들 안에서 잰다 (빠르기 · 코드 모양마다 '빽빽함'이 다르니까). 구간이 끝나는 마디(내려놓기 끝 · 숨 고르기 앞)는 뒤쪽이 빈 마디(마지막 음이 2박 반 안)를 조금 더.
     *  같은 솔로의 다음 마디는 빽빽함이 세기에서 크게 어긋나지 않으면(FLOW_TOL) 일곱에 여섯 그대로 이어 간다 (연주자가 몰아친 뒤 내려앉는 숨은 그 사람 것대로) */
    const dens = (c) => book.info[c.s][c.b].n;
    let cur = st.src, prevEmpty = false, lastKind = st.kind || null; // lastKind: 앞 문장의 아이디어 갈래 (12-22 ④, 아래 '같은 갈래 잇기')
    const kindOf = (c) => (c && book.info[c.s] && book.info[c.s][c.b] ? book.info[c.s][c.b].kind : '.');
    const sameKind = (c) => !!lastKind && lastKind !== '.' && kindOf(c) === lastKind;
    const noteKind = (c) => { const inf = c && book.info[c.s] && book.info[c.s][c.b]; if (inf && inf.notes && inf.kind && inf.kind !== '.') lastKind = inf.kind; };
    // 마디 b를 고를 때 보는 것: 코드 모양 · 흐름의 빽빽함 자리 q · 후보 · 후보 안 빽빽함 자리 pct
    const ctx = (b) => {
      const bar = bars[b];
      let tg = shapeOf(b), posKey = tg.pos.join(',');
      /* 칸이 많은 마디는 맞는 실제 마디가 드물다 (12-21, 사용자: "'간단 스트레이트' 시뮬좀 돌려봐 얼타고있는게 좀 많은가?": 책에 0,2,3 모양은 194마디 · 스트레이트 3마디뿐이라
       *  Am7 Am7 C7 마디가 바퀴마다 같은 빈 마디를 골라 46%가 거의 비었다). 후보가 WIDE_MIN 아래면 같은 코드가 이어지는 칸을 합치고, 그래도 적으면 마지막 박(4박)에서 바뀌는 칸을 빼서
       *  더 흔한 모양으로 고른다. 음은 어차피 그 자리 내 코드로 옮긴다 (빠진 칸 위의 음은 앞 칸 코드의 도수로 골라 그 칸 코드에 맞춘다) */
      const poolOf = (k2) => (book.byPos.get(kind + '|' + k2) || []).length + (book.byPos.get((kind === 'swing' ? 'straight' : 'swing') + '|' + k2) || []).length;
      if (poolOf(posKey) < WIDE_MIN && tg.pos.length > 1) {
        const cells = bar.cells, keepBy = (f) => cells.map((c, i) => i).filter((i) => i === 0 || f(i));
        const narrow = (idx) => ({ pos: idx.map((i) => tg.pos[i]), chords: idx.map((i) => tg.chords[i]), nx: tg.nx });
        let idx = keepBy((i) => cells[i].chord.symbol !== cells[i - 1].chord.symbol);
        if (poolOf(idx.map((i) => tg.pos[i]).join(',')) < WIDE_MIN) idx = idx.filter((i) => i === 0 || tg.pos[i] !== 3);
        if (poolOf(idx.map((i) => tg.pos[i]).join(',')) < WIDE_MIN) idx = [0];
        tg = narrow(idx); posKey = tg.pos.join(',');
      }
      const fnOff = bar.cells.reduce((a2, c) => a2 + (FN_OFF[c.fn] || 0) * c.beats, 0) / 4; // 기능의 숨: 토닉은 조금 성기게, 도미넌트는 조금 빽빽하게
      const q = Math.max(0.02, Math.min(0.98, (lvAt(b) + 1) / 2 + fnOff)), endHere = (roleAt(b) === 'down' && roleAt(b + 1) !== 'down') || (roleAt(b + 1) === 'breath' && roleAt(b) !== 'breath');
      let pool = book.byPos.get(kind + '|' + posKey) || [];
      if (pool.length < 20) pool = pool.concat(book.byPos.get((kind === 'swing' ? 'straight' : 'swing') + '|' + posKey) || []);
      if (!pool.length) pool = book.byPos.get(kind + '|0') || book.byPos.get('swing|0') || [];
      const NS = two ? 600 : 300;
      const sample = pool.length > NS ? Array.from({ length: NS }, () => pool[Math.floor(rng() * pool.length)]) : pool;
      const okT = sample.filter((x) => { const so = book.d.solos[x.s], r = bpm && so.bpm ? so.bpm / bpm : 1; return r > 0.65 && r < 1.55; });
      const ref = (okT.length >= 20 ? okT : sample).map(dens).sort((x, y) => x - y);
      const pct = (n) => { if (!ref.length) return 0.5; let lo = 0, eq = 0; ref.forEach((x) => { if (x < n) lo++; else if (x === n) eq++; }); return (lo + eq / 2) / ref.length; };
      const fnOk = (inf2) => inf2.chords.every((x, i) => { const t = tg.chords[i]; return !t || fnScore(x.fn, t.fn) >= 0; }); // 이어 갈 마디의 기능이 내 마디와 어긋나지 않나 (12-19 밤: 연주자의 I 마디가 내 V7 자리에 오던 것)
      const fits = (inf2) => inf2.chords.map((c) => c.pos).join(',') === posKey;
      return { tg, posKey, q, endHere, sample, pct, fnOk, fits };
    };
    const nextOf = (c) => (c && book.info[c.s] && book.info[c.s][c.b + 1] ? { s: c.s, b: c.b + 1 } : null);
    const one = (b, X) => { // 한 마디 고르기 (예전 그대로)
      const nc = nextOf(cur);
      const ninf = nc && book.info[nc.s][nc.b];
      if (nc && X.fits(ninf) && !(prevEmpty && !ninf.notes) && rng() < (!X.fnOk(ninf) ? 0.1 : Math.abs(X.pct(ninf.n) - X.q) <= FLOW_TOL ? 0.85 : 0.25)) { cur = nc; prevEmpty = !ninf.notes; noteKind(nc); return nc; } // 같은 솔로의 다음 마디로 이어서
      const cands = X.sample.filter((c) => !(prevEmpty && !book.info[c.s][c.b].notes));
      const use = cands.length ? cands : X.sample;
      if (!use.length) return null;
      const c = pickW(use.map((x) => { const inf = book.info[x.s][x.b]; return [x, Math.exp(score(inf, book.d.solos[x.s], X.tg) - FLOW_K * Math.abs(X.pct(inf.n) - X.q) + (X.endHere && inf.last <= 30 ? 1.5 : 0) - (used.has(usedKey(x)) ? REP_PEN : 0) + (prevEmpty && sameKind(x) ? IDEA_W : 0) - seamCost(x) - planCost(inf, b) - srcCost(x))]; }), rng);
      cur = c; prevEmpty = !book.info[c.s][c.b].notes; noteKind(c);
      return c;
    };
    /* 길게 이어 가기 (12-20 아침, 두 마디 묶음 → 사용자: "들어봤어 되게좋아 / 딱 두마디만 하고 끊겨서 아 이래서 3마디가 4마디가 필요하겠구나가 들리기도 했어"):
     *  새 연주자를 고를 때 그 연주자의 다음 마디들이 내 코드 모양에 맞는 동안 최대 RUN_MAX마디까지 한 번에 가져온다.
     *  몇 마디에서 끊을지: 그 연주자가 쉬는 자리(마디 끝에서 다음 마디 첫 음까지 한 박 넘게 비거나 다음 마디가 빈 마디)에서 끊으면 +RUN_BREATH,
     *  문장 한가운데서 끊으면 그만큼 덜. 길게 가면 마디마다 +RUN_LEN. 점수는 마디마다 (기능 · 흐름의 빽빽함 · 구간 끝)의 평균.
     *  앞 연주자를 이어 갈 수 있으면 그 연주자도 후보 (이어 가면 +RUN_KEEP). 맞는 자리가 없으면 한 마디 (예전 그대로) */
    const tickEnd = (inf) => { if (!inf || !inf.notes) return -1; const k = inf.notes.length - 4; return b64(inf.notes[k]) + b64(inf.notes[k + 1]); };
    const tickFirst = (inf) => (inf && inf.notes ? b64(inf.notes[0]) : 99);
    const breathAfter = (c) => { const i1 = book.info[c.s][c.b], n = nextOf(c), i2 = n && book.info[n.s][n.b]; if (!i1 || !i1.notes || !i2 || !i2.notes) return true; return (48 - Math.min(48, tickEnd(i1))) + tickFirst(i2) > 12; };
    /* 이음매 쉼 (12-22 문장 짜임 2판, 사용자: "실제처럼 해줘~~"): 새 연주자로 갈아탈 때 그 사람이 들어오는 자리를 앞 연주자가 실제로 다시 들어왔던 자리 쪽으로.
     *  잼 파트너 쉼의 37%가 이음매인데 앞 연주자의 마디 끝 쉼 + 새 연주자의 마디 첫머리 쉼이 겹쳐 가운데 2.5박 · 평균 3박 (한 연주자 안의 쉼은 1.5 · 1.9박, 실제는 1.6 ~ 2박).
     *  앞 연주자가 쉬고 다시 들어온 데까지(마디 끝 쉼 + 다음 마디 첫 음 자리)와 새 연주자로 생길 쉼의 차이가 SEAM_TOL박 넘으면 박마다 SEAM_K만큼 덜 고른다
     *  (문장 한가운데서 끊으면 새 연주자도 곧바로 이어 치는 쪽: 쉼이 안 생기게) */
    const tailOf = (c) => { const inf = c && book.info[c.s] && book.info[c.s][c.b]; return inf && inf.notes ? Math.max(0, 48 - tickEnd(inf)) / 12 : 4; }; // 마디 끝 쉼 (박)
    const headOf = (c) => { const inf = c && book.info[c.s] && book.info[c.s][c.b]; return inf && inf.notes ? tickFirst(inf) / 12 : 4; }; // 마디 첫 음까지 (박)
    const seamCost = (c0) => { if (!cur || !book.info[cur.s] || !book.info[cur.s][cur.b]) return 0; const n = nextOf(cur), want = tailOf(cur) + (n ? headOf(n) : 1), got = tailOf(cur) + headOf(c0); return SEAM_K * Math.max(0, Math.abs(got - want) - SEAM_TOL); };
    const homeRun = popOk && sty === 'pop', tonicBar = (b) => { const cs = bars[b] && bars[b].cells; return !!cs && cs[cs.length - 1].fn === 'T'; }; // 단순한 곡: 토닉 마디에서 쉬는 끊음을 먼저 (12-20 오후, 문장 끝맺음)
    const runFrom = (b, c0, keep) => { // c0에서 시작해 내 마디 b, b+1 …에 맞는 동안: 끊을 자리마다 점수
      let c = c0, tot = 0, best = null, rep = 0;
      const startIn = c0.b === 0 || !book.info[c0.s][c0.b - 1] || breathAfter({ s: c0.s, b: c0.b - 1 }); // 그 연주자가 쉰 뒤 문장을 여는 마디인가
      const kin = !keep && startIn && sameKind(c0) ? IDEA_W : 0, seam = keep ? 0 : seamCost(c0) + srcCost(c0); // 같은 갈래 잇기 (12-22 ④): 새 문장을 여는 마디가 앞 문장과 같은 아이디어 갈래면 덤
      for (let k = 0; k < RUN_MAX && b + k < bars.length && c; k++) {
        const X = ctxs[b + k], inf = book.info[c.s][c.b];
        if (!inf || !X.fits(inf) || (k === 0 && prevEmpty && !inf.notes)) break;
        if (k > 0 && !X.fnOk(inf) && rng() < 0.9) break; // 기능이 어긋나면 대개 거기서 끊는다
        tot += score(inf, book.d.solos[c.s], X.tg) - FLOW_K * Math.abs(X.pct(inf.n) - X.q) + (X.endHere && inf.last <= 30 ? 1.5 : 0) - planCost(inf, b + k);
        if (used.has(usedKey(c))) rep++;
        const len = k + 1, sc = tot / len - REP_PEN * rep + RUN_LEN * (len - 1) + (breathAfter(c) ? RUN_BREATH + (homeRun && tonicBar(b + k) ? RUN_HOME : 0) : 0) + (keep ? RUN_KEEP : startIn ? RUN_IN : 0) + kin - seam;
        if (!best || sc > best.sc) best = { sc, len };
        c = nextOf(c);
      }
      return best;
    };
    const ctxs = bars.map((bar, b) => ctx(b));
    const pick = [];
    for (let b = 0; b < bars.length; b++) {
      if (!two) { pick.push(one(b, ctxs[b])); srcNote(pick[pick.length - 1]); continue; }
      const cands = [];
      const nc = nextOf(cur);
      if (nc) { const r = runFrom(b, nc, true); if (r) cands.push({ c: nc, r }); }
      ctxs[b].sample.forEach((c) => { const r = runFrom(b, c, false); if (r) cands.push({ c, r }); });
      if (!cands.length) { pick.push(one(b, ctxs[b])); srcNote(pick[pick.length - 1]); continue; }
      const x = pickW(cands.map((y) => [y, Math.exp(y.r.sc)]), rng);
      let c = x.c;
      for (let k = 0; k < x.r.len; k++) { pick.push(c); srcNote(c); cur = c; prevEmpty = !book.info[c.s][c.b].notes; noteKind(c); c = nextOf(c); }
      b += x.r.len - 1;
    }
    st.src = cur;
    st.kind = lastKind;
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
    /* 12-23 밤: 스트레이트의 16분 엇박 칸은 끔 (SIX16). 들어 본 사용자: "1 5 6 4 에서는 딱 그 정신없이 어디서 쪼개야하지가 나온것같아" → "몰아치는건 아주좋은 연주고 / 엇박으로 튄다가 맞는것같아 약간 연주하다가 절은느낌으로 하는게 있거든? 자신없는 그루브".
     *  잰 것: 16분이 낀 박이 재즈 ♩125 스윙 12% (빠른 줄 · 되살린 음 · 필인으로 뭉쳐서) ↔ 1564 ♩110 스트레이트 21% · ♩90 33% (연주자의 e · a가 마디당 0.9 ~ 1.4개 흩어져서 한두 음씩 튄다).
     *  그래서 스트레이트도 스윙처럼 뼈대는 8분 칸에 세운다. 연주자가 잘게 친 자리는 [연주]의 되살리기가 앞뒤가 이어진 16분 짝으로만 돌려놓는다 (아래 '버려졌던 지나가는 음 되살리기'). 세트 · 필인 · 빠른 줄은 그대로.
     *  쉰 뒤 문장 첫 음을 당기는 것도 &로만 (a로 당기면 한 음이 16분 앞에서 혼자 튄다). 8분 싱코페이션(& 당김 · 당김 뒤 빈 정박)은 그대로 */
    const six16 = SIX16 && feel === 'straight' && T <= 150;
    const flat = [];
    const beatGrid = new Map(); // 박(바퀴 안) → 그 박의 칸 [0, 6] · [0, 4, 8] · [0]
    const devs = []; // 꾸밈 줄 { kind: '16' | '3', start, target, n | g }
    const resAt = []; // 리듬을 8분 칸에 다시 세우며 버린 16분 짝의 자리 { beat, ct 버린 음이 코드톤이었나 } — [연주]가 되살린다 (아래 '버려졌던 지나가는 음 되살리기'). 적어만 두고 뼈대는 그대로
    /* 펜타 시퀀스를 위한 뼈대 (12-20, 사용자: "펜타토닉을 위한 코드톤 뼈대 배치도 만들어줘야할것같아 / 펜타토닉은 각종 연음시퀀스를 많이쓰잖아? 연음 시퀀스를 잘 배치할 수 있는 뼈대가 필요한거지"
     *    · 꼴은 셋: "직접 쳐봤는데 그 세가지꼴밖에 안나오는것같은데??ㅋㅋㅋ 밴딩이나 이런건 차치하자 일단 주법들어가면안되니")
     *  [사이 음](펜타)을 켜면 3화음(메이저 · 마이너) 마디에서 꾸밈 줄 자리(연주자가 몰아친 박)를 PENT_DEV_X배 더 잡고, 그 자리의 16분 줄 · 셋잇단 시퀀스를 펜타 사다리로:
     *  넷 묶음(16분: 1-2-3-5 · 2-3-5-6 … 한 칸씩) · 셋 묶음(셋잇단: 1-2-3 · 2-3-5 …) · 돌기(셋잇단: 3-2-1 → 5-3-2, 묶음 안은 내리고 묶음은 오르기, 거꾸로도). 다음 정박의 닻(코드톤)에 내려앉는다.
     *  펜타 = 메이저 3화음은 근음 메이저 펜타, 마이너 3화음은 근음 마이너 펜타 (그 칸에 스케일이 있으면 그 안일 때만). 4화음 · 다른 3화음은 예전 코드톤 사다리 */
    const pentPcsOf = (cell) => {
      const ch = cell.chord;
      if (ch.tones.length !== 3) return null;
      const f = famOf(ch), base = f === 'M' ? [0, 2, 4, 7, 9] : f === 'm' ? [0, 3, 5, 7, 10] : null;
      if (!base) return null;
      const pcs = base.map((r) => mod(ch.rootPc + r, 12));
      if (cell.scale && cell.scale.length >= 5 && !pcs.every((pc) => cell.scale.includes(pc))) return null;
      return pcs;
    };
    const pentBar = (b) => bars[b].cells.every((c) => !!pentPcsOf(c));
    const triadBar = (b) => bars[b].cells.every((c) => c.chord.tones.length === 3);
    let lastSrc = null, devUntil = -1, pendRes = null; // pendRes: 방금 버린 음 — 그 연주자가 거기서 다음 음으로 간 걸음(ivOut)을 다음 음에서 적는다
    const phDev = usePlan && DEV_PH; // 문장 설계도 3단계 (빠른 줄을 문장 단위로)
    const devSeed = pick.reduce((h, p0) => Math.imul(h ^ (p0 ? p0.s * 131 + p0.b : 7), 0x9E3779B1) | 0, 0x51ED270B) >>> 0; // 3단계의 주사위는 고른 마디에서 (rng를 더 굴리면 뒤의 주사위가 밀리고, 층([사이 음]의 세트)에 따라 굴리는 수가 달라진다)
    const devDice = (b, salt) => { let h = (devSeed ^ Math.imul(b * 8 + salt + 13, 0x9E3779B1)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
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
        if (b - lastF < 5 * U) continue; // 더블타임: 필인 사이는 곡의 마디로 (필인은 곡 형식의 일)
        const l0 = lvAt(b), l1 = lvAt(b + 1), r0 = roleAt(b), r1 = roleAt(b + 1), bound = r0 !== r1 || flow.story[b] !== flow.story[b + 1];
        let fk = null;
        if (bound && (l1 - l0 >= 0.35 || (r1 === 'peak' && r0 !== 'peak'))) fk = rng() < (formed ? FORM_UP * (flow.cho && flow.cho[b] ? 0.5 : 1) : 0.85) ? 'up' : null;
        else if (bound && l1 - l0 <= -0.35) fk = rng() < 0.2 ? 'down' : null;
        else if (!bound && b === bars.length - 1 && l0 > -0.3) fk = rng() < (formed ? FORM_TURN : 0.3) ? 'turn' : null;
        if (!fk) continue;
        const len = fk === 'up' && T <= 150 ? 4 : 2;
        fills.set(b, { kind: 'fill', fk, start: b * 4 + 4 - len, target: b * 4 + 4 });
        lastF = b;
      }
      st.lastFill = lastF - bars.length;
    }
    pick.forEach((c, b) => {
      if (!c) { pendRes = null; return; }
      const joined = !!lastSrc && lastSrc.s === c.s && lastSrc.b === c.b - 1; // 같은 솔로를 이어 가는가 (아니면 첫 음은 앞 음 간격을 안 따른다)
      if (!joined) pendRes = null;
      const src = notesOf(book.info[c.s][c.b].notes);
      const srcChords = book.info[c.s][c.b].chords;
      const famAt = (tick) => { let f = srcChords[0].fam; srcChords.forEach((x) => { if (x.pos * 12 <= tick) f = x.fam; }); return f; }; // 그 연주자 반주의 코드 갈래 (그 음이 난 박)
      const inB = (bt) => src.filter((n) => Math.floor(n.tick / 12) === bt);
      const busy = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.length >= 3 || ib.some((n) => [2, 3, 9, 10].includes(n.tick % 12)); });
      const triB = [0, 1, 2, 3].filter((bt) => { const ib = inB(bt); return ib.filter((n) => [4, 5, 7, 8].includes(n.tick % 12)).length > ib.filter((n) => [2, 3, 6, 9, 10].includes(n.tick % 12)).length; });
      if (!fills.has(b) && (busy.length || triB.length) && rng() < devP(lvAt(b)) * (phDev ? DEV_SCALE : 1) * (pentBar(b) ? PENT_DEV_X : 1)) { // 꾸밈 줄 하나 (마디마다 한 번 정한다, 흐름의 세기만큼: 잔잔 · 숨 고르기 · 내려놓기엔 없고 꼭대기에서 둘에 하나쯤)
        const kinds = [];
        if (T <= 150 && busy.length) kinds.push('16');
        if (triOk && triB.length) kinds.push('3');
        if (kinds.length) {
          const kind = kinds[Math.floor(rng() * kinds.length)], from = kind === '16' ? busy : triB, bt = from[Math.floor(rng() * from.length)], k = b * 4 + bt;
          let d = null;
          const setOk = triadBar(b); // 12-23 밤: 뼈대는 단계와 상관없이 같게 — 빠른 줄은 [연주]에서만 들리니 늘 세트로 짓는다 (그 전엔 [사이 음]을 켰을 때만) // 3화음 마디 · [사이 음]: 시퀀스는 세트로 (12-20, 사용자: "연음 시퀀스 있잖아 한개만 똑 쓰는게아니라 도레미 레미파 미파솔 파솔시 막 세트로 나와야해")
          if (setOk && kind === '16') { const g = rng() < 0.5 ? 2 : 3; d = { kind, n: 4 * g + 1, start: k, target: k + g, set: true }; } // 넷 묶음 g번 (한 박에 한 묶음)
          else if (setOk) { const g = rng() < 0.5 ? 3 : 4; d = { kind, g, start: k, target: k + g, set: true }; } // 셋잇단 묶음 g번
          else if (kind === '16') {
            const n = pickLen(), span = (n - 1) / 4, target = k + (n >= 8 ? 2 : 1);
            d = { kind, n, start: target - span, target };
          } else { const g = rng() < 0.25 ? 3 : 2; d = { kind, g, start: k, target: k + g }; }
          if (phDev && !d.set) { // 문장 설계도 3단계: 이 마디에서 문장이 열리면 줄로 열고, 닫히면 줄이 끝 음에 내려앉게 (실제: 줄의 18 ~ 21%가 문장 첫 반 박 안에서 시작 · 13 ~ 18%가 끝 반 박 안에 내려앉음 — 아무 데나 놓으면 5 ~ 7%)
            const r = devDice(b, 1);
            const g0 = talks.find((g) => g.s >= b * 4 - 1e-9 && g.s < b * 4 + 4 - 1e-9 && g.e - g.s >= 4);
            const g1 = talks.find((g) => g.e - 0.5 >= b * 4 + 1 - 1e-9 && g.e - 0.5 < b * 4 + 5 - 1e-9 && g.e - g.s >= 4);
            if (g0 && r < DEV_OPEN) { // 문장 첫 박에서 시작 (16분은 정박에서 여는 길이 5 · 9음)
              const k0 = Math.ceil(g0.s - 1e-9);
              if (kind === '16') { const n = T <= 135 && devDice(b, 2) < 0.3 ? 9 : 5; d = { kind, n, start: k0, target: k0 + (n === 9 ? 2 : 1), open: true }; } else d = { kind, g: d.g, start: k0, target: k0 + d.g, open: true };
            } else if (g1 && devDice(b, 5) < DEV_CLOSE) { // 숨 앞 마지막 정박(끝 음은 반 박 넘게)에 내려앉음
              const kT = Math.floor(g1.e - 0.5 + 1e-9), s0 = kind === '16' ? kT - (d.n - 1) / 4 : kT - d.g;
              if (s0 >= g1.s - 1e-9) d = kind === '16' ? { kind, n: d.n, start: s0, target: kT, close: true } : { kind, g: d.g, start: s0, target: kT, close: true };
            }
          }
          if (d.start >= 0 && d.start > devUntil + 1e-9 && d.target < ENDB && lvAt(Math.floor((d.target - 1e-6) / 4)) > -0.2 && lvAt(Math.floor(d.start / 4)) > -0.2) {
            devs.push(d); devUntil = d.target;
            if (phDev && !d.set && !d.close && devDice(b, 3) < DEV_CHAIN) { // 잇따르는 줄: 내려앉은 음 바로 뒤에 한 줄 더 (실제: 한 문장 안 줄과 줄 사이의 41 ~ 52%가 한 박 안. 길이는 가르쳐 준 5 · 6음 · 셋잇단 두 묶음 그대로)
              const gq = talkAt(d.target);
              let d2;
              if (kind === '16') { const n = T <= 135 && devDice(b, 4) < 0.35 ? 6 : 5, target = d.target + 2; d2 = { kind, n, start: target - (n - 1) / 4, target, chain: true }; } else d2 = { kind, g: 2, start: d.target + 1, target: d.target + 3, chain: true };
              if (gq && d2.target <= gq.e - 0.5 + 1e-9 && d2.target < ENDB && lvAt(Math.floor((d2.target - 1e-6) / 4)) > -0.2) { devs.push(d2); devUntil = d2.target; }
            }
          } // 줄이 걸치는 마디(시작 · 끝)도 잔잔 · 숨 고르기가 아닐 때만 (12-22: 마디 끝 셋잇단 세 묶음이 잔잔한 다음 마디로 넘어가던 것)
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
          if (pendRes) { pendRes.ivOut = n.iv; pendRes.nextAt = b * 4 + n.tick / 12; pendRes = null; }
          const f = n.tick % 12;
          const g = grid.concat([12]).reduce((x, y) => (Math.abs(y - f) < Math.abs(x - f) ? y : x), 0);
          const tick = bt * 12 + g;
          if (tick >= 48) { if (grid.length === 2 && f >= 9) { pendRes = { beat: b * 4 + 3.75, ct: n.code < 8 }; resAt.push(pendRes); } carry += n.iv; return; } // 마디 끝을 넘으면 뺀다 (높낮이 간격은 다음 음으로)
          const had = slots.get(tick);
          if (had && grid.length === 2) { // 8분 칸에 둘이 겹쳤다: 정박 + e · 뒷박 + a · 앞 박의 늦은 a + 정박이면 그 16분 자리를 적어 둔다
            const keepHad = strong(had) >= strong(n), lost = keepHad ? n : had, aH = had.srcTick != null ? had.srcTick : had.tick, lo = Math.min(aH, n.tick), hi = Math.max(aH, n.tick);
            const at = lo === tick && hi === tick + 3 ? tick + 3 : hi === tick && tick - lo >= 1 && tick - lo <= 2 && tick >= 12 && (beatGrid.get(b * 4 + Math.floor(tick / 12) - 1) || []).length === 2 ? tick - 3 : null;
            if (at != null && at < 48) {
              const e = { beat: b * 4 + at / 12, ct: lost.code < 8 };
              resAt.push(e);
              if (keepHad && at === tick + 3) pendRes = e; // 버린 음이 뒤 16분(e · a): 다음 음으로 간 걸음은 다음 음에서
              else if (!keepHad && at === tick - 3) { e.ivOut = n.iv; e.nextAt = b * 4 + tick / 12; } // 버린 음이 앞 박의 늦은 a, 남긴 음이 이 정박: 그 걸음이 곧 이 음의 간격
            }
          }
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
    if (usePlan) { // 문장 설계도: 필인과 겹치는 숨은 지우고 (필인은 다음 구간 첫 박까지 이어 말하는 몸짓), 숨을 넘는 다른 꾸밈 줄은 안 친다
      devs.forEach((d) => { if (d.kind !== 'fill') return; for (let k = brIv.length - 1; k >= 0; k--) if (brIv[k][0] < d.target + 0.5 && brIv[k][1] > d.start - 0.5) brIv.splice(k, 1); });
      for (let i = devs.length - 1; i >= 0; i--) if (brOverlap(devs[i].start, devs[i].target + 0.01) > 1e-9) devs.splice(i, 1);
    }
    // 꾸밈 줄 자리: 목표(다음 박 정박)에 음이 있게 하고, 줄이 차지할 곳은 비운다 (바퀴 끝 필인의 목표는 다음 바퀴 첫 박)
    devs.forEach((d) => {
      if (d.target < ENDB - 1e-9 && !flat.some((n) => Math.abs(n.beat - d.target) < 1e-9)) { const idx = flat.findIndex((n) => n.beat > d.target); const n = { tick: Math.round((d.target % 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(d.target / 4), beat: d.target, fresh: false, added: true }; if (idx < 0) flat.push(n); else flat.splice(idx, 0, n); }
      for (let i = flat.length - 1; i >= 0; i--) if (flat[i].beat > d.start - 1e-9 && flat[i].beat < d.target - 1e-9) flat.splice(i, 1);
      if (d.close) { const bs = brFrom(d.target - 1e-6); for (let i = flat.length - 1; i >= 0; i--) if (flat[i].beat > d.target + 1e-9 && flat[i].beat < bs + 1e-9) flat.splice(i, 1); } // 문장을 닫는 줄: 내려앉은 음이 문장 끝 음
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
    if (usePlan) { // 문장 설계도 1단계: 숨 자리에 남은 음은 덜고, 말할 자리의 큰 틈(BRIDGE_MAX박 넘게, 잔잔하면 BRIDGE_CALM)은 박 위 코드톤으로 메운다 (음은 아래 채우는 길)
      for (let i = flat.length - 1; i >= 0; i--) if (inBreath(flat[i].beat) && flat[i].landMidi == null && !flat[i].devTarget) flat.splice(i, 1);
      const gapMax = (x) => (lvAt(Math.floor(x / 4)) < -0.3 ? BRIDGE_CALM : BRIDGE_MAX);
      const inSpan = (x) => devs.some((d) => x > d.start - 1e-9 && x < d.target - 1e-9);
      const calmAt = (x) => lvAt(Math.floor(x / 4)) < -0.3, adds = [], add = (k) => { if (k < 0 || k >= NBT - 1e-9 || inSpan(k) || inBreath(k) || flat.some((n) => Math.abs(n.beat - k) < 0.08) || adds.some((n) => Math.abs(n.beat - k) < 0.08)) return false; adds.push({ tick: Math.round((k - Math.floor(k / 4) * 4) * 12), dur: 6, code: 8, iv: 0, b: Math.floor(k / 4), beat: k, fresh: false, added: true, bridge: true }); return true; };
      const half = (bpm || 140) <= 260;
      const bridge = (a2, z) => { // 틈이 gapMax를 넘지 않게 (8분 칸, 엇박 먼저: 끄던 음 뒤에 다시 들어가는 자리는 실제처럼 엇박이 많다 · 260 넘게는 정박만)
        let cur = a2;
        while (z - cur > gapMax(cur) + 1e-9) {
          const hi = Math.min(cur + gapMax(cur), z - 0.25), cand = [];
          for (let k = Math.floor(hi * 2 + 1e-9) / 2; k > cur + 0.25 + 1e-9; k -= 0.5) if (half || Math.abs(k - Math.round(k)) < 1e-9) cand.push(k);
          cand.sort((x, y) => Number(Math.abs(x - Math.round(x)) < 1e-9) - Number(Math.abs(y - Math.round(y)) < 1e-9) || y - x);
          const k = cand.find((x) => add(x));
          if (k == null) break;
          cur = k;
        }
      };
      if (flat.length && !inBreath(0) && flat[0].beat > gapMax(0) + 1e-9 && brOverlap(0, flat[0].beat) < 1e-9 && add(0)) bridge(0, flat[0].beat); // 앞 바퀴에서 이어진 말
      for (let i = 0; i + 1 < flat.length; i++) if (brOverlap(flat[i].beat, flat[i + 1].beat) < 1e-9) bridge(flat[i].beat, flat[i + 1].beat);
      if (flat.length && brFrom(flat[flat.length - 1].beat) > NBT + 1e-9) bridge(flat[flat.length - 1].beat, NBT); // 다음 바퀴로 이어지는 말
      for (let i = 0; i < flat.length; i++) { const p = flat[i], q = flat[i + 1], bs = brFrom(p.beat); if ((!q || q.beat > bs) && bs < NBT + 4 && bs - p.beat > gapMax(p.beat) + 0.5 && !calmAt(p.beat)) bridge(p.beat, Math.min(bs, NBT) - 0.25); } // 문장 끝 음이 숨보다 한참 앞이면 숨 앞까지 이어 말한다
      if (adds.length) { flat.push(...adds); flat.sort((x, y) => x.beat - y.beat); adds.length = 0; }
      for (let i = 0; i + 1 < flat.length; i++) { const p = flat[i], q = flat[i + 1]; if (q.beat - p.beat <= 1 + 1e-9 || brOverlap(p.beat, q.beat) > 1e-9) continue; startsC.forEach((x) => { if (x.at >= p.beat + 0.5 - 1e-9 && x.at <= q.beat - 0.5 + 1e-9 && !calmAt(x.at)) add(x.at); }); } // 길게 끄는 사이 코드가 바뀌면 그 자리에서 새 코드톤 (기타는 바뀌는 자리를 친다)
      if (adds.length) { flat.push(...adds); flat.sort((x, y) => x.beat - y.beat); adds.length = 0; }
      markPhrases(flat);
      flat.forEach((q) => { // 숨 뒤 첫 음이 늦으면(TALK_LATE박 넘게) 숨 끝 8분 칸에서 들어간다 (빌려 온 관악기 마디가 늦게 시작해도 숨은 계획대로 짧게)
        if (!q.phStart) return;
        let bEnd = -Infinity; brIv.forEach(([p, z]) => { if (z <= q.beat + 1e-9 && z > bEnd) bEnd = z; });
        if (!(bEnd > -1e8) || q.beat - bEnd <= TALK_LATE + 1e-9 || calmAt(bEnd)) return;
        let k = (bpm || 140) > 260 ? Math.ceil(bEnd - 1e-9) : Math.ceil(bEnd * 2 - 1e-9) / 2; // 260 넘게는 정박만
        if ((bpm || 140) <= 260 && Math.abs(k - Math.round(k)) < 1e-9 && k + 0.5 < q.beat - 0.25 - 1e-9) k += 0.5; // 엇박에서 들어간다 (실제 문장 첫 음의 62 ~ 68%가 엇박)
        if (k < q.beat - 0.25 - 1e-9 && add(k)) { adds[adds.length - 1].pickup = true; bridge(k, q.beat); }
      });
      if (adds.length) { flat.push(...adds); flat.sort((x, y) => x.beat - y.beat); markPhrases(flat); }
    }
    // 문장 안에서 한두 칸만 빈 곳: 흐름의 세기만큼 메운다 (잔잔이면 거의 안, 조금이면 넷에 하나, 꼭대기면 반 남짓 · 그 전엔 늘 반. 새 칸은 원래 꾸밈음 자리처럼 코드톤 길로)
    const gapP = (lv) => Math.max(0, Math.min(0.6, 0.25 + 0.4 * lv));
    const gridAt = (beat) => beatGrid.get(Math.floor(beat + 1e-9)) || [0, 6];
    const between = (x, y) => { const out2 = []; for (let bt = Math.floor(x + 1e-9); bt <= Math.floor(y - 1e-9); bt++) gridAt(bt).forEach((g) => { const at = bt + g / 12; if (at > x + 1e-9 && at < y - 1e-9) out2.push(at); }); return out2; };
    for (let i = flat.length - 2; i >= 0; i--) {
      const p0 = flat[i], q0 = flat[i + 1];
      if (q0.beat - p0.beat > 1 + 1e-9 || q0.fresh || inDev(p0.beat, q0.beat) || (usePlan && brOverlap(p0.beat, q0.beat) > 1e-9)) continue;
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
      if ((usePlan && !n.phStart) || (pv && n.beat - pv.beat <= 1.5 + 1e-9)) continue; // 쉰 뒤 문장 첫 음만 (당긴 뒤에도 한 박은 쉬게)
      if (rng() > 0.5 || inDev(n.beat - 1, n.beat)) continue;
      const pb = n.beat - 1, g = gridAt(pb), tri = g.length === 3;
      const off = tri ? 1 / 3 : six16 && g.length !== 1 && rng() < 0.43 ? 0.25 : g.length === 1 ? 0 : 0.5;
      if (!off) continue;
      const at = n.beat - off;
      if (off === 0.25 && g.length === 2) beatGrid.set(pb, [0, 3, 6, 9]); // 8분 박에 16분 a가 들어오면 그 박은 16분 칸으로
      const chg = startsC.some((x) => Math.abs(x.at - n.beat) < 1e-9 && x.at > 0);
      if (chg) n.code += 4; // 앞당김: 다음 코드의 같은 도수
      n.beat = at; n.b = Math.floor(at / 4); n.tick = Math.round((at - n.b * 4) * 12); n.pushed = true;
    }
    /* 음역 가운데 (12-22, 사용자: "흐름 세기에서 떼자 실제로 가자"): 흐름의 세기와 떼어 늘 같은 가운데(REG_CEN). 높낮이는 빌려 온 연주자의 모양 · 문장 잇기로 생긴다.
     *  왜: 실제 솔로 438개(tools/phrase-learn.py)에서 문장 높이 ↔ 빽빽함 상관 −0.07 (세게 칠 때 일부러 높이 안 간다) · 높이의 기억은 한 문장까지 (1문장 뒤 0.25 · 2문장 뒤 0.04).
     *  흐름을 따르던 때(12-19 밤 ~ 12-22: 잔잔 B♭3 둘레 → 꼭대기 B♭4 둘레, 64 + 6.5 × 세기)는 높이 ↔ 빽빽함 +0.26 · 8문장 뒤 −0.15 (판 따라 출렁임). 그 전엔 네 마디마다 낮게 · 가운데 · 높게를 무작위로 */
    const cenOf = () => REG_CEN;
    const centers = [];
    for (let g = 0; g * 4 < bars.length; g++) { let sum = 0, k = 0; for (let b = g * 4; b < Math.min(bars.length, g * 4 + 4); b++) { sum += cenOf(b); k++; } centers.push(Math.round((sum / k) * 10) / 10); }
    const centerAt = (beat) => cenOf(Math.min(bars.length - 1, Math.max(0, Math.floor(beat / 4))));
    // 닻: 그 연주자가 고른 도수를 내 코드로, 높낮이는 원래 간격을 따라 (한 박 넘게 쉰 뒤 시작하는 문장은 손이 가 있는 곳에서: 아래)
    let prev = st.midi, prevBeat = -9;
    /* 손 자리에서 받기 (12-22 ①, 사용자: "저음연주를 하다가 고음으로 가면 고음에서 받고 놀다가 저음으로 내려온다던지 그러니까 손이 가있는곳에서 문장을 이어받을것같다는 생각이 들어"
     *    → 세어 보니 맞음 → "1,4번은 좋아" → "일단 만들어두면 떙인거 먼저 다 해줘"):
     *  쉰 뒤 문장 첫 음을 음역 가운데에서 다시 잡지 않고, 앞 문장 끝 음 · 앞 문장 평균 쪽에서 가운데로 조금만 (앞이 가운데보다 위면 HAND_CEN_UP · 아래면 HAND_CEN_DN, 높은 데가 더 끈끈하다).
     *  SAME_P만큼은 앞 끝 음과 같은 음으로 받는다 (그 음이 새 코드의 코드톤일 때). 실제 솔로 438개 (tools/phrase-learn.py): 다음 문장 첫 음 ≈ 0.4 × 앞 끝 음 + 0.4 × 앞 평균 + 0.2 × 가운데 ·
     *  같은 음으로 받기 13% (우연 6%) · ±2 안 36% · 옥타브 넘게 8% · 높게 끝나면 거의 그 높이에서 (−2). 전에는 쉴 때마다 가운데로 돌아가 같은 음 5% · 끌리는 몫 0.5 ~ 0.9 */
    let phSum = 0, phN = 0, lastMean = null;
    const sameSeed = pick.reduce((h, p) => Math.imul(h ^ (p ? p.s * 131 + p.b : 7), 0x9E3779B1) | 0, 0x2545F491) >>> 0; // 고른 마디에서 씨앗을 (주사위를 새로 굴리면 뒤의 주사위가 다 밀린다)
    const sameDice = (beat) => { let h = (sameSeed ^ Math.imul(Math.round(beat * 12) + 11, 0x9E3779B1)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const handAt = (beat) => { const cen = centerAt(beat), wC = prev > cen ? HAND_CEN_UP : HAND_CEN_DN, m = lastMean != null ? lastMean : prev; return (1 - wC) * (HAND_END * prev + (1 - HAND_END) * m) + wC * cen; };
    const inRange = (pc, near) => { let best = null; for (let m = CT_LO; m <= CT_HI; m++) if (mod(m, 12) === pc && (best == null || Math.abs(m - near) < Math.abs(best - near))) best = m; return best; };
    // 문장 조각(쉼 · 다른 솔로로 갈아타는 이음매 사이)을 한 옥타브 옮겨서 그 네 마디 음역 가운데에 3반음 넘게 가까워지면 조각째 옮긴다 (안의 모양은 그대로, 이음매의 뜀은 한 옥타브 안)
    let seg = [], segPrev = null;
    const closeSeg = () => {
      const an = seg.filter((x) => x.midi != null);
      if (an.length >= 2) {
        const mean = an.reduce((a2, x) => a2 + x.midi, 0) / an.length, cen = seg[0].pred != null ? seg[0].pred : centerAt(seg[0].beat); // 손이 가 있는 곳 쪽으로 (12-22 ①: 전엔 음역 가운데)
        const okSh = (sh) => an.every((x) => x.midi + sh >= CT_LO && x.midi + sh <= CT_HI) && (segPrev == null || Math.abs(an[0].midi + sh - segPrev) <= 12);
        const sh = [-12, 12].filter(okSh).sort((x, y) => Math.abs(mean + x - cen) - Math.abs(mean + y - cen))[0];
        if (sh != null && Math.abs(mean + sh - cen) < Math.abs(mean - cen) - 3) { seg.forEach((x) => { if (x.midi != null) x.midi += sh; x.pred += sh; }); prev = an[an.length - 1].midi; } // 옮겨서 3반음 넘게 가까워질 때만
      }
      seg = [];
    };
    /* 문장 설계도 2단계 — 억양 (12-22 오후, docs/guide.md '문장 설계도', 사용자: "1. 실제대로 / 2. 그대로두기"):
     *  말하기 토막마다 1단계에서 미리 뽑아 둔 실제 문장의 높이 곡선 (js/phrasedata.js tpl: 길이(초)가 비슷한 모든 솔로 문장 4,000개 가운데 하나 — 뽑아 쓰면 산 · 골짜기 · 내림 · 오름 · 평평이
     *  실제 섞임대로, 끝이 첫 음보다 낮은 것 53%). 빌릴 마디를 고를 때 이미 그 마디의 오르내림이 곡선과 맞는 쪽을 더 골랐고(planCost CONT_K, 도수 · 걸음은 연주자 그대로),
     *  여기서는 시작을 손 자리(handAt) 그대로 두고 곡선을 그 첫 음에서부터 그린다 (음역을 넘는 쪽은 그만큼 눌러서, 모양은 그대로).
     *  닻은 도수 그대로 두고 (사용자: "그대로두기") 옥타브만 '연주자의 걸음 (1 − CURVE_W) + 곡선 CURVE_W'에 가까운 쪽으로, 채우는 음 · 꾸밈 줄 · 동기 변주의 높이도 곡선 쪽으로.
     *  왜 곡선을 세게 못 따르나: 도수가 정해져 있어 옥타브만 고르면 곡선에서 가운데 3반음쯤 떨어진다. 세게 하면(0.6 · 0.15 · 1) 앞앞 음으로 되돌아오기만 늘어서 가운데 세기.
     *  문장이 바퀴를 넘으면 곡선도 이어서 (state.curve) */
    let curve = CURVE_ON && usePlan && PD.tpl && st.curve && phIn && phIn.kind === 'talk' ? Object.assign({}, st.curve) : null; // { s, e (박, 이 바퀴 기준), p0 첫 음, x0 첫 음 자리, tpl, pts }
    const fitCurve = (c) => { const up = Math.max(0, ...c.tpl), dn = Math.min(0, ...c.tpl), su = up > 0 && c.p0 + up > CT_HI - 1 ? Math.max(0, CT_HI - 1 - c.p0) / up : 1, sd = dn < 0 && c.p0 + dn < CT_LO + 1 ? Math.max(0, c.p0 - CT_LO - 1) / -dn : 1; c.pts = [0, ...c.tpl.map((v) => (v > 0 ? v * su : v * sd))]; };
    if (curve) fitCurve(curve);
    const curveAt = (beat) => { if (!curve || curve.p0 == null || !curve.pts) return null; const L = Math.max(0.5, curve.e - curve.s), val = (x) => { const k = Math.max(0, Math.min(5.999, x * 6)), i = Math.floor(k), f = k - i; return curve.pts[i] * (1 - f) + curve.pts[i + 1] * f; }; return curve.p0 + val((beat - curve.s) / L) - val(((curve.x0 != null ? curve.x0 : curve.s) - curve.s) / L); }; // 첫 음 자리에서부터 곡선을 따라
    markPhrases(flat);
    /* 문장 설계도 3단계 — 줄의 방향 (12-23 밤, tools/phrase-runs.py · docs/guide.md '문장 설계도 3단계'): 뼈대의 코드톤 사다리가 문장 곡선이 가는 쪽으로 가게 (아래 꾸밈 줄 끼우기의 DEV_DIR).
     *  같은 밤에 넣었던 '실어 나르기'(한쪽으로 가는 줄의 목표 닻을 사다리에 맞춰 한 옥타브 옮기기 carryOf)는 그 밤에 걷어냈다 — 사용자: "코드톤만으로 끝내주는 연주를 원한게 아니었어".
     *  닻은 앞 음 가까이 그대로 두고, 빠른 줄은 [연주]가 거리에 맞는 꼴로 (아래 '빠른 줄을 스케일 걸음으로'). 뼈대의 사다리는 [연주]에서만, 그것도 사다리가 더 나을 때만(7%쯤) 들린다. 지우기 전 모습은 git (6dafbcd) */
    const devWant = (d) => { const gT = phDev ? talkAt(d.start + 1e-6) || talkAt(d.target - 1e-6) : null; if (!gT || !gT.tpl) return 0; const L = Math.max(0.5, gT.e - gT.s), x0 = (d.start - gT.s) / L, x1 = (d.target - gT.s) / L, pts = [0, ...gT.tpl], px = pts.indexOf(Math.max(...pts)) / 6; const w = tplVal(gT.tpl, x1) - tplVal(gT.tpl, x0); return Math.abs(w) >= 0.75 ? w : x1 <= px + 1e-9 ? 1 : x0 >= px - 1e-9 ? -1 : 0; };
    flat.forEach((n) => {
      const rest = prev == null || (usePlan ? n.phStart : n.beat - prevBeat > 1 + 1e-9); // 쉰 뒤 문장 첫 음 (설계도가 있으면 그 문장 첫 음)
      if (n.fresh || rest) { closeSeg(); segPrev = prev; }
      seg.push(n);
      const ant = n.code >= 4 && n.code < 8 && !starts.some((x) => Math.abs(x.at - n.beat) < 1e-9); // 앞당긴 음이 다시 세우다 코드가 바뀌는 그 자리에 놓이면 그 코드의 음 (12-22: 다음다음 코드를 가리키던 것)
      const here = ant ? nextAfterBeat(n.beat) : chordAtBeat(n.beat);
      const chord = (here.cell || chordAtBeat(n.beat).cell).chord;
      if (rest) { lastMean = phN ? phSum / phN : null; phSum = 0; phN = 0; }
      const pred = rest ? (prev == null ? centerAt(n.beat) : handAt(n.beat)) : n.fresh ? prev : prev + n.iv;
      if (rest && usePlan && PD.tpl && CURVE_ON) { const g = talkAt(n.beat) || talks.find((x) => x.s > n.beat - 1e-9) || null; curve = g && g.tpl ? { s: Math.min(g.s, n.beat), e: g.e, p0: null, x0: n.beat, tpl: g.tpl, g } : null; } // 그 말하기 토막에 미리 뽑아 둔 곡선 (고를 때 쓴 것과 같은 것)
      const cv = rest ? null : curveAt(n.beat), aim0 = cv != null ? (1 - CURVE_W) * pred + CURVE_W * cv : pred; // 연주자의 걸음과 문장 곡선을 섞은 높이
      const aim = aim0;
      let midi = null;
      if (n.code < 8) {
        const t = chord.tones.find((x) => x.role === ROLES[n.code % 4]);
        midi = t ? inRange(t.pc, aim) : chord.tones.map((x) => inRange(x.pc, aim)).sort((x, y) => Math.abs(x - aim) - Math.abs(y - aim))[0];
        if (n.fresh && !rest && prev != null && t) { // 다른 솔로로 갈아타는 이음매: 앞 음에서 한 옥타브 안이면 음역 가운데 쪽으로 (12-19: 줄이 늘 E4 둘레에 머물렀다. 12-22 ①: 손 자리 쪽으로 해 보니 문장 안에서 크게 뛴 뒤 되돌아오기가 68 → 67%로 줄고 문장 사이 높이 잇기는 그대로라 가운데 쪽 그대로)
          const cen = cv != null ? cv : centerAt(n.beat), cands = []; // 곡선이 있으면 곡선 쪽으로
          for (let m = CT_LO; m <= CT_HI; m++) if (mod(m, 12) === t.pc && Math.abs(m - prev) <= 12) cands.push(m);
          if (cands.length) midi = cands.sort((x, y) => Math.abs(x - cen) - Math.abs(y - cen) || Math.abs(x - prev) - Math.abs(y - prev))[0];
        }
      }
      if (n.landMidi != null) midi = chord.tones.map((x) => inRange(x.pc, n.landMidi)).sort((x, y) => Math.abs(x - n.landMidi) - Math.abs(y - n.landMidi))[0]; // 앞 바퀴 끝 필인이 내려앉는 음
      n.midi = midi; n.ant = ant; n.chord = chord; n.own = ant ? here.at : chordAtBeat(n.beat).at; n.pred = pred;
      if (rest && curve && curve.p0 == null) { curve.p0 = midi != null ? midi : pred; if (curve.g) { const t2 = lateTpl(curve.g, curve.p0 - REG_CEN); if (t2) { curve.tpl = t2; curve.g.tpl = t2; } } fitCurve(curve); } // 곡선은 이 첫 음 높이에 맞는 것으로 다시 뽑는다 (위 lateTpl)
      n.cv = curveAt(n.beat); // 채우는 음이 끌릴 곡선 높이
      if (midi != null) { const t = chord.tones.find((x) => x.pc === mod(midi, 12)); n.degree = t ? t.degree : ''; prev = midi; phSum += midi; phN++; } else prev = aim;
      prevBeat = n.beat;
    });
    closeSeg();
    if (usePlan && curve && curve.p0 != null && curve.e > NBT + 1e-9) st.curve = { s: curve.s - NBT, e: curve.e - NBT, p0: curve.p0, x0: curve.x0 - NBT, tpl: curve.tpl }; else delete st.curve; // 바퀴를 넘는 문장은 곡선도 이어서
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
            let sc = bm.sc + Math.abs(m - n.pred) * FILL_PRED + (n.cv != null ? Math.abs(m - n.cv) * FILL_CV : Math.abs(m - cen) * 0.08) + rng() * 0.15, dir = bm.dir, leap = 0; // 문장 설계도: 가운데 대신 문장 곡선 쪽으로
            if (bm.last != null) {
              const d = m - bm.last, ad = Math.abs(d);
              if (ad > 7) continue;
              sc += STEP[ad] + (ad && ad <= 4 && d > 0 ? WALK_UP : 0); // 걸어서 내려온다 (12-23 밤 문장 설계도 마무리: 실제 줄은 4반음 안 걸음의 52 ~ 55%가 내려가고 8반음 넘는 뜀은 51 ~ 54%가 올라간다 — 걸어서 내려오고 뛰어서 올라간다. 우리는 거꾸로 48 · 46%였다)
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
      const Bm = B ? B.midi : null;
      if (B) beam.forEach((bm) => { const ad = Math.abs(Bm - bm.last), s2 = Math.sign(Bm - bm.last); bm.sc += (ad === 0 ? 3 : ad <= 2 ? 0 : ad <= 4 ? 0.25 : ad <= 7 ? 1.2 : 5) + (ad && ad <= 4 && s2 > 0 ? WALK_UP : 0) + (bm.before != null && Bm === bm.before ? 1.5 : 0) + (s2 && bm.leap && s2 === bm.leap ? 0.8 : 0); });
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
      flat.splice(at0 < 0 ? flat.length : at0, 0, ...pos.map((x, i) => { const c2 = chordAtBeat(x.beat); const t = c2.cell.chord.tones.find((y) => y.pc === mod(ms[i], 12)); return { tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x.beat / 4), beat: x.beat, midi: ms[i], degree: t ? t.degree : '', chord: c2.cell.chord, own: c2.at, devLen: x.len, dev: 'fill', fillN: d.fk, sxf: x.len === 0.25, fillId: d.start, devTgt: d.target, fillTm: tm }; }));
      if (cross) st.land = { midi: tm };
    };
    devs.forEach((d, di) => {
      if (d.kind === 'fill') { makeFill(d); return; }
      const tgt = flat.find((n) => Math.abs(n.beat - d.target) < 1e-9 && n.midi != null);
      if (!tgt) return;
      const before = flat.filter((n) => n.beat < d.start - 1e-9 && n.midi != null).pop();
      const ref = before ? before.midi : tgt.midi;
      let opts = [];
      const pc0 = chordAtBeat(d.start), pcsP = pentPcsOf(pc0.cell);
      const sameCell = !!pcsP && chordAtBeat(d.target - 1e-6).cell === pc0.cell;
      let ladPcs = sameCell ? pcsP : null;
      if (d.set) { // 세트: 키 안 스케일 사다리가 기본 (도레미 · 레미파 …), 펜타 사다리는 열에 셋 (한 코드 안일 때)
        const tc = chordAtBeat(d.target).cell, scl = tc.scale && tc.scale.length >= 5 ? tc.scale : (famOf(tc.chord) === 'm' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => mod(x + tc.chord.rootPc, 12));
        ladPcs = sameCell && rng() < 0.3 ? pcsP : scl;
      }
      const Lp = []; if (ladPcs) for (let x = CT_LO - 14; x <= CT_HI + 14; x++) if (ladPcs.includes(mod(x, 12))) Lp.push(x);
      const ti = ladPcs ? Lp.indexOf(tgt.midi) : -1;
      if (ti >= 0) { // 펜타 시퀀스 (사다리 칸 = 목표에서 몇 칸)
        const at = (r) => Lp[ti + r];
        const mk = (rs) => (rs.every((r) => at(r) != null) ? rs.map(at) : null);
        if (d.kind === '16') {
          const m = d.n - 1, pos = Array.from({ length: m }, (_, i) => d.start + 0.25 * i);
          const four = (dir) => mk(Array.from({ length: m }, (_, i) => { const fe = m - 1 - i, j = Math.floor(fe / 4), k = j + (fe % 4) + 1; return -dir * k; }).map((r, i, arr) => r)); // 넷 묶음: 끝에서 j번째 묶음의 음 = 목표에서 (j + 묶음 안 자리 + 1)칸 → 묶음 안은 목표 쪽으로, 묶음은 한 칸씩
          opts = [four(1), four(-1)].filter((ms) => ms && fits(ms)).map((ms) => ms.map((mm, i) => ({ beat: pos[i], midi: mm, len: 0.25, six: true, pseq: true })));
        } else {
          const g = d.g;
          const seq3 = (dir) => { const rs = []; for (let i = 0; i < g; i++) { const s0 = -3 * dir - (g - 1 - i) * dir; rs.push(s0, s0 + dir, s0 + 2 * dir); } return mk(rs); }; // 셋 묶음: 묶음 안도 목표 쪽으로
          const turn = (dir) => { const rs = []; for (let i = 0; i < g; i++) { const s0 = 3 * dir - (g - 1 - i) * dir; rs.push(s0, s0 - dir, s0 - 2 * dir); } return mk(rs); }; // 돌기: 묶음 안은 내리고(오르고) 묶음은 한 칸씩 오르며(내리며), 마지막 음 다음 칸이 목표
          opts = [seq3(1), seq3(-1), turn(1), turn(-1)].filter((ms) => ms && fits(ms)).map((ms) => ms.map((mm, i) => ({ beat: d.start + Math.floor(i / 3) + (i % 3) / 3, midi: mm, len: 1 / 3, tri: true, pseq: true })));
        }
      }
      if (d.set && !opts.length) return; // 세트가 음역에 안 맞으면 그 자리는 없던 걸로 (3화음에서 코드톤 사다리로 돌아가지 않게)
      if (opts.length) { /* 펜타 · 스케일 시퀀스로 정함 */ } else if (d.kind === '16') {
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
        const sq = [seq(1), seq(-1)];
        opts = sq.filter(fits).map((ms) => ms.map((mm, i) => ({ beat: d.start + Math.floor(i / 3) + (i % 3) / 3, midi: mm, len: 1 / 3, tri: true })));
      }
      if (!opts.length) return;
      const cen = tgt.cv != null ? tgt.cv : centerAt(d.start), mean = (o) => o.reduce((a2, x) => a2 + x.midi, 0) / o.length;
      /* 문장 설계도 3단계 — 줄의 방향 (실제: 문장의 가장 높은 음이 줄 뒤에 있으면 줄의 59%가 오르고, 줄 앞에 있으면 27%만 오른다 — 줄은 문장 곡선을 따라간다. 전에는 55 · 44%):
       *  그 문장 곡선이 줄 자리에서 오르면 오르는 줄, 내리면 내리는 줄 (곡선이 거의 평평하면 꼭대기의 어느 쪽인지로). 거꾸로 가는 줄은 DEV_DIR반음만큼 덜 고른다 */
      const want = phDev && DEV_DIR ? devWant(d) : 0;
      const cost = (o) => Math.abs(o[0].midi - ref) + 0.5 * Math.abs(mean(o) - cen) + (before && o[0].midi === before.midi ? 6 : 0) + (want && (tgt.midi - o[0].midi) * want < 0 ? DEV_DIR : 0); // 앞 음에서 가깝게(같은 음은 말고), 음역 가운데 쪽으로, 문장 곡선이 가는 쪽으로
      opts.sort((x, y) => cost(x) - cost(y));
      const use = opts.length > 1 && rng() < 0.25 && (!phDev || cost(opts[1]) - cost(opts[0]) <= 4) ? opts[1] : opts[0]; // 넷에 하나는 둘째 길 (3단계: 훨씬 나쁜 길은 말고)
      const at0 = flat.findIndex((n) => n.beat > d.start - 1e-9);
      flat.splice(at0 < 0 ? flat.length : at0, 0, ...use.map((x) => { const c2 = chordAtBeat(x.beat); const t = c2.cell.chord.tones.find((y) => y.pc === mod(x.midi, 12)); return { tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x.beat / 4), beat: x.beat, midi: x.midi, degree: t ? t.degree : '', chord: c2.cell.chord, own: c2.at, devLen: x.len, six: !!x.six, tri3: !!x.tri, pseq: !!x.pseq, dev: d.kind, devId: di, devTgt: d.target, devPh: d.open ? 'open' : d.close ? 'close' : d.chain ? 'chain' : null }; }));
    });
    // 꾸밈 줄의 목표는 적어도 8분: 바로 뒤 반 박 안의 채운 음(원래 꾸밈음 · 메운 칸)은 비킨다 (닻은 그대로)
    flat.forEach((n, i) => { if (!n.devTarget) return; for (let j = i + 1; j < flat.length && flat[j].beat < n.beat + 0.5 - 1e-9; ) { if (flat[j].code >= 8 && !flat[j].dev) flat.splice(j, 1); else j++; } });
    const played = flat.filter((n) => n.midi != null);
    /* 동기 굴리기 (12-21 회사, docs/guide.md '동기 굴리기'. 사용자: "원래 연주는 같은 동기를 계속 이용해먹어서 뭔가 정갈함이 있었는데 / 우리는 계속 새로운 말을 하니까 어수선한것같긴 했어"
     *    → "실제와 같게해주고, 우리 코드톤만 켰을때, 사이음 켰을때 등등 버튼에 on off 상태에따라서 얼마만큼 쓸지 또 토큰 신경쓰면서 하면좋을꺼같아"):
     *  Weimar 전문가 아이디어 표시(스윙 · 쿨, js/motifdata.js)대로: 아이디어의 16%가 바로 앞(대개 한 번, 가끔 두세 번 잇따라) · 14%가 네 마디 넘게 앞의 아이디어를 받는다.
     *  받을 때 지키는 것은 리듬 · 윤곽 (리듬 그대로 36 · 윤곽 24 · 앞만 16 · 조금 휜 같은 모양 11 · 그대로 옮기기 6 · 같은 도수 4 · 그대로 3%), 첫 음은 그대로 · 조금 · 많이 옮긴다.
     *  우리 판: 한 박 넘게 쉰 자리(두 마디가 넘으면 두 마디)에서 끊은 말을 아이디어로 기억해 두고(바퀴를 넘어), 새 아이디어 자리를 그 몫만큼 앞 아이디어의 변주로 바꾼다.
     *  코드톤 줄에서 바꿔서 음은 늘 그 자리 코드의 코드톤이고, 동기의 양념 자리(연주자가 코드톤 밖을 친 칸)는 그대로 옮겨 가서 [사이 음] · [꾸밈]이 거기에 토큰만큼 양념을 얹는다.
     *  받는 몫 · 갈래는 층과 상관없이 같다 (층을 켜고 꺼도 코드톤 줄 · 다음 바퀴가 같게: 층 따로). [가이드톤]만일 때는 이 길(planLearned)을 안 타서 굴리지 않는다
     *  (사용자: "가이드톤만 켰을때 동기발전이라면 사실 없겠지 리듬이나 좀 다양해지겠지"). 훑는 줄 · 필인 · 시퀀스가 든 말은 건드리지 않는다 */
    const MD = TT.motifData;
    let mstat = null; // 이 바퀴의 아이디어 수 · 변주 수 (도구 · 시험용)
    const ABS0 = st.mabs || 0;
    const mem = (st.motifs || []).filter((m) => m.at > ABS0 - 128); // 서른두 마디 안의 아이디어만 (12-23 밤: 실제 '더 앞' 참조는 가운데 스물여덟 마디 앞 — 그 전엔 열여섯 마디)
    const NBEAT = bars.length * 4;
    if (MD && played.length) {
      const s0 = Math.floor(rng() * 4294967296); // 늘 하나 뽑는다 (층과 상관없이 같은 주사위)
      const hR = (k, salt) => { let h = (s0 ^ Math.imul(k + 11, 0x9E3779B1) ^ Math.imul(salt + 5, 0x85EBCA77)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
      const pickM = (list, r) => { let x = r * list.reduce((a2, it) => a2 + it[1], 0); for (const it of list) { x -= it[1]; if (x <= 0) return it[0]; } return list[list.length - 1][0]; };
      const plainN = (n) => !n.dev && !n.devTarget && !n.fillN && !n.six && !n.tri && !n.tri3 && !n.pseq && n.landMidi == null;
      const ctNear = (chord, x, dir) => { // x 둘레의 코드톤 (dir: 1 위로만 · -1 아래로만 · 0 가장 가까이), 음역 안
        let best = null;
        for (let m = CT_LO; m <= CT_HI; m++) {
          if (!chord.tones.some((t) => t.pc === mod(m, 12))) continue;
          if (dir > 0 && m <= x - 1e-9) continue;
          if (dir < 0 && m >= x + 1e-9) continue;
          if (best == null || Math.abs(m - x) < Math.abs(best - x)) best = m;
        }
        return best != null ? best : dir ? ctNear(chord, x, 0) : x;
      };
      const ideas = [];
      let cur = null;
      played.forEach((n, i) => {
        const pv = played[i - 1];
        if (!cur || (usePlan ? n.phStart || (n.beat - cur.start >= 4 - 1e-9 && n.beat - pv.beat >= 0.5 - 1e-9) : n.beat - pv.beat >= 1 - 1e-9) || n.beat - cur.start >= 8 - 1e-9) { cur = { start: n.beat, idx: [] }; ideas.push(cur); } // 설계도가 있으면 문장 첫 음 · 문장 안은 네 박쯤 지나 반 박 넘는 틈에서
        cur.idx.push(i);
      });
      ideas.forEach((I, k) => { I.opens = !!played[I.idx[0]].phStart; I.end = k + 1 < ideas.length ? ideas[k + 1].start : NBEAT; I.ok = I.idx.length >= 2 && I.idx.every((i) => plainN(played[i])); I.notes = I.idx.map((i) => ({ r: played[i].beat - I.start, p: played[i].midi, code: played[i].code, dur: played[i].dur })); I.at = ABS0 + I.start; });
      const E = MD.chain.reduce((a2, [L, p]) => a2 + L * p, 0) || 1.45;
      const qStart = MOTIF_K[0] * MD.imm / (E * (1 - MD.imm)), fFar = MOTIF_K[1] * MD.far / (1 - MD.imm); // MOTIF_K: 우리 말 나누기 · 받을 수 없는 앞 말(훑는 줄 · 필인)만큼 맞춘 배율 (재서 실제 몫이 되게)
      let chain = 0, busyTo = -9; // busyTo: 앞에서 지은 변주가 끝나는 박 (뒤 변주가 겹치지 않게)
      const jobs = [];
      ideas.forEach((I, k) => {
        const key = Math.round(I.at * 12);
        const prev = k > 0 ? ideas[k - 1] : mem[mem.length - 1];
        if (!I.ok) { chain = 0; return; }
        let ref = null, typ = null;
        const r1 = hR(key, 1);
        /* 앞 문장에 따라 (12-22 ④, 사용자: "보통 어떤 문장뒤에는 어떤문장이 따라붙는다" → "1,4번은 좋아"): 실제 솔로에서 문장 첫머리가 바로 앞 아이디어를 받아치는 몫은
         *  앞 문장이 짧으면(4박 아래) 29% · 보통 18% · 길면(10박 넘게) 13% · 4박 넘게 쉰 뒤 12% (tools/phrase-learn.py, 전문가 '#' 표시). 우리 말은 8박에서 끊으니 '길다' = 8박에서 끊긴 말의 이어짐 */
        const pLen = prev && prev.notes && prev.notes.length ? prev.notes[prev.notes.length - 1].r + Math.max(1, prev.notes[prev.notes.length - 1].dur || 1) / tpb : 0;
        const pCut = !!prev && k > 0 && I.start - prev.start >= 8 - 1e-9 && I.start - (prev.start + prev.notes[prev.notes.length - 1].r) < 1 - 1e-9;
        const gap = prev && prev.at != null ? I.at - (prev.at + pLen) : 0;
        /* 문장 설계도 3단계 — 동기를 문장 단위로 (12-23 밤, tools/phrase-runs.py): 문장을 여는 아이디어가 바로 앞을 받는 몫은 14%, 문장 안에서 시작하는 아이디어는 29% (평균의 0.76배 · 1.57배, motifdata pos).
         *  변주의 절반(47%)은 받은 아이디어와 같은 문장 안 — 한 말을 하고 숨 쉬기 전에 바로 되받는 것. 전에는 자리를 안 봤다 */
        const opens = I.opens;
        const posF = usePlan && MD.pos ? MD.pos[opens ? 0 : 1] : 1;
        const qI = qStart * posF * (gap > 4 ? IMM_F[3] : pCut ? IMM_F[2] : pLen < 4 ? IMM_F[0] : IMM_F[1]) * (staticBar[Math.max(0, Math.min(bars.length - 1, Math.floor(I.start / 4 + 1e-9)))] ? STATIC_F : 1); // 한 코드 곡에서는 앞 말을 더 받는다 (위 staticBar)
        if (chain > 0 && prev && prev.notes && prev.notes.length >= MOTIF_MIN) { ref = prev; typ = 'imm'; chain--; }
        else if (r1 < qI) { if (prev && prev.notes && prev.notes.length >= MOTIF_MIN && prev.ok !== false) { ref = prev; typ = 'imm'; chain = pickM(MD.chain, hR(key, 6)) - 1; } } // 앞 말을 받을 수 없으면 그냥 새 말 (더 앞으로 새지 않게)
        else if (r1 < qI + fFar) { // 네 마디 넘게 앞 (기억 + 이 바퀴 앞쪽): 여덟 마디쯤 앞의 것을 많이
          const pool = mem.concat(ideas.slice(0, k).filter((x) => x.ok)).filter((x) => x.notes && x.notes.length >= MOTIF_MIN && x.at <= I.at - 16 + 1e-9);
          if (pool.length) { const FB = MD.farBack || 34, w = pool.map((x) => [x, Math.exp(-Math.abs(I.at - x.at - FB) / (FB / 2))]); ref = pickM(w, hR(key, 7)); typ = 'far'; } // 실제처럼 멀리 (가운데 farBack박 앞)
          chain = 0;
        } else chain = 0;
        if (ref) jobs.push({ I, ref, typ, key });
      });
      // 변주 짓기: 앞에서부터 짓고 (변주의 변주는 바꾼 음을 받는다), played에 끼우는 것은 뒤에서부터 (번호가 밀리지 않게)
      const lastOf = new Map(); // 아이디어 → 바꾼 뒤 끝 음 (이음매를 바꾼 음과 견준다)
      jobs.forEach((J) => {
        const { I, ref, typ, key } = J;
        const op = pickM(MD.ops[typ], hR(key, 2));
        const Tk = pickM(MD.T[typ], hR(key, 3)), [tlo, thi] = MD.Tsize[Tk];
        let T = tlo + Math.floor(hR(key, 4) * (thi - tlo + 1));
        const R = ref.notes, rMean = R.reduce((a2, x) => a2 + x.p, 0) / R.length, cvs = I.idx.map((i) => played[i].cv).filter((v) => v != null), cvM = cvs.length ? cvs.reduce((a2, v) => a2 + v, 0) / cvs.length : null, cen = cvM != null ? cvM : centerAt(I.start); // 문장 설계도: 그 자리 문장 곡선 쪽으로
        if (T && (rMean + T > cen + 7 || (rMean - T >= cen - 7 && hR(key, 5) < 0.5))) T = -T; // 높으면 아래로, 아니면 반반
        const orig = I.idx.map((i) => played[i]);
        const fr = (x) => x - Math.floor(x + 1e-9);
        const head = op === 'head' ? Math.min(R.length, 2 + (hR(key, 8) < 0.5 ? 0 : 1)) : R.length;
        /* 변주는 받은 아이디어 길이 그대로 (12-22 문장 짜임 2판: 실제 받아치기는 길이 비 1.0 · 음 셋 아래 6%뿐. 전에는 원래 아이디어 자리 안에서 잘라 2 ~ 3음 조각이 되고
         *  뒤에 틈이 생겨 문장이 쪼개졌다 — 잼 파트너 쉼의 45%가 변주 곁, 2음 이하 문장의 절반이 동기에서):
         *  원래 아이디어보다 길면 뒤 쉼으로 들어가고(뒤 아이디어 반 박 앞까지), 짧으면 원래 말의 나머지가 이어진다(아래 keep). 박 안 위상은 받은 아이디어대로 두고 시작은 원래 시작에 가장 가까운 박
         *  (앞 말과의 사이는 원래만큼 두고, 앞 변주와 겹치지 않게). 다 못 들어가면 가장 많이 들어가는 자리에서 4분의 3 넘게 · 음 셋 넘게일 때만. 앞만 받기(두세 음)는 원래 자리 안에서 (뒤는 원래 음) */
        const pvN = I.idx[0] > 0 ? played[I.idx[0] - 1] : null, minS = Math.max(pvN ? pvN.beat + Math.min(1, I.start - pvN.beat) : 0, busyTo + 0.5);
        const endLim0 = op === 'head' ? Math.min(I.end - 0.25, orig[orig.length - 1].beat + 0.5) : Math.min(I.end - 0.5, NBEAT - 0.25);
        /* 더블타임 (DT_MOTIF): 변주가 그 아이디어 뒤의 계획한 숨으로 들어가지 않게 — 문장 길이 · 숨을 곡의 빠르기로 찾으면(DT_PLAN) 숨이 엔진의 박으로는 길어져서(♩100 곡: 0.58초 = 엔진 1.9박, 엔진 빠르기의 표로는 1.5박)
         *  '원래 아이디어보다 길면 뒤 쉼으로' 들어간 변주 음이 숨을 메웠다: 들리는 문장(0.3초 넘게 쉬면 끊어) ♩100에서 5.3초 · 1분에 숨 8.5번 ↔ dt를 끈 같은 곡 3.9초 · 9.8번. 막으면 3.9초 · 9.5번 (♩62 · 80도 끈 것과 같다) */
        const endLim = dt && DT_MOTIF && usePlan ? Math.min(endLim0, brFrom(orig[orig.length - 1].beat)) : endLim0;
        const sBase = Math.floor(I.start + 1e-9) + fr(ref.at); // 박 안 위상은 받은 아이디어 그대로 (8분 · 셋잇단 칸이 안 어긋나게), 시작은 박 단위로만 옮긴다
        let S = null, use = null;
        [sBase - 1, sBase, sBase + 1].filter((s1) => s1 >= minS - 1e-9 && s1 >= -1e-9 && (op !== 'head' || s1 >= I.start - 1e-9))
          .map((s1) => ({ s1, u: R.slice(0, head).filter((x) => s1 + x.r < endLim - 1e-9) }))
          .sort((x, y) => Number(y.u.length === head) - Number(x.u.length === head) || y.u.length - x.u.length || Math.abs(x.s1 - I.start) - Math.abs(y.s1 - I.start))
          .slice(0, 1).forEach((c) => { if (c.u.length === head || (op !== 'head' && c.u.length >= Math.max(MOTIF_MIN, Math.ceil(0.75 * head)))) { S = c.s1; use = c.u; } });
        if (S == null || use.length < 2) return;
        const vEnd = S + use[use.length - 1].r;
        let keep = I.idx.filter((i) => played[i].beat >= (op === 'head' ? Math.floor(vEnd + 1e-9) + 1 : vEnd + 0.5) - 1e-9); // 원래 말의 나머지: 앞만 받기는 받은 앞머리가 끝나는 박 다음부터 (같은 박에 겹치지 않게) · 그 밖은 변주 끝 음 반 박 뒤부터 (실제: 변주 뒤 같은 문장이 이어짐 32%)
        if (keep.length === I.idx.length) return; // 원래 말 앞 쉼에만 들어가는 변주는 안 친다 (바꾸는 자리에서만)
        const pits = [];
        use.forEach((x, j) => {
          const beat = S + x.r, chord = chordAtBeat(beat).cell.chord;
          let m;
          if (op === 'repeat') m = ctNear(chord, x.p, 0);
          else if (op === 'transpose') m = ctNear(chord, x.p + T, 0);
          else if (op === 'fit' && x.code < 8) { const t = chord.tones.find((y) => y.role === ROLES[x.code % 4]); m = t ? ctNear({ tones: [t] }, x.p + T, 0) : ctNear(chord, x.p + T, 0); }
          else if (op === 'rhythm') { const o = orig[Math.min(orig.length - 1, Math.floor((j * orig.length) / use.length))]; m = ctNear(chord, o.midi, 0); }
          else if (j === 0) m = ctNear(chord, x.p + T, 0); // 윤곽 · 휜 모양 · 앞만: 첫 음을 옮기고
          else { // 앞 음에서 원래 간격만큼, 같은 쪽의 코드톤으로 (윤곽은 크기를 조금 흔든다)
            const d = x.p - use[j - 1].p, jit = op === 'contour' ? Math.round((hR(key, 20 + j) - 0.5) * 4) : 0;
            m = d === 0 ? (chord.tones.some((t) => t.pc === mod(pits[j - 1], 12)) ? pits[j - 1] : ctNear(chord, pits[j - 1], 0)) : ctNear(chord, pits[j - 1] + d + (Math.sign(d + jit) === Math.sign(d) ? jit : 0), Math.sign(d));
          }
          if (j && m === pits[j - 1]) { // 받은 아이디어에 없던 같은 음 겹침은 푼다 (앞 음에서 원래 가던 쪽의 다음 코드톤으로)
            const d0 = op === 'rhythm' ? orig[Math.min(orig.length - 1, Math.floor((j * orig.length) / use.length))].midi - orig[Math.min(orig.length - 1, Math.floor(((j - 1) * orig.length) / use.length))].midi : x.p - use[j - 1].p;
            if (d0 !== 0 || op === 'rhythm') m = ctNear(chord, m + (d0 >= 0 ? 1 : -1), d0 >= 0 ? 1 : -1); // 한 칸 비켜서 찾는다 (같은 음은 후보에서 빼고)
          }
          pits.push(m);
        });
        // 이음매: 변주 첫 음이 앞 말 끝 음과 · 끝 음이 뒤 말 첫 음과 같으면 한 칸 옮긴다
        const pvI = ideas[ideas.indexOf(I) - 1], before = pvI && lastOf.has(pvI) ? { midi: lastOf.get(pvI) } : I.idx[0] > 0 ? played[I.idx[0] - 1] : null, after = keep.length ? played[keep[0]] : played[I.idx[I.idx.length - 1] + 1];
        if (before && pits[0] === before.midi) { const dd = pits.length > 1 && pits[1] < pits[0] ? 1 : -1; pits[0] = ctNear(chordAtBeat(S + use[0].r).cell.chord, pits[0] + dd, dd); }
        if ((op !== 'head' || keep.length) && after && pits[pits.length - 1] === after.midi) { const j = pits.length - 1, dd = j && pits[j - 1] > pits[j] ? -1 : 1; pits[j] = ctNear(chordAtBeat(S + use[j].r).cell.chord, pits[j] + dd, dd); }
        const lo = Math.min(...pits), hi = Math.max(...pits); // 음역 · 앞뒤 음에서 한 옥타브 넘게 뛰지 않게: 통째로 한 옥타브 옮겨 가장 나은 쪽
        const costSh = (sh) => (cvM != null ? Math.abs((lo + hi) / 2 + sh - cvM) / 6 : 0) + (lo + sh < CT_LO || hi + sh > CT_HI ? 99 : 0) + (before && Math.abs(pits[0] + sh - before.midi) > 12 ? 5 : 0) + ((op !== 'head' || keep.length) && after && Math.abs(pits[pits.length - 1] + sh - after.midi) > 12 ? 5 : 0) + (sh ? 0.5 : 0);
        const sh = [0, -12, 12].sort((x, y) => costSh(x) - costSh(y))[0];
        if (sh && costSh(sh) < 99) for (let j = 0; j < pits.length; j++) pits[j] += sh;
        for (let j = 1; j < pits.length; j++) { const d = pits[j] - pits[j - 1]; if (Math.abs(d) > 12) { const x = pits[j] - 12 * Math.sign(d); if (x >= CT_LO && x <= CT_HI) pits[j] = x; } } // 안에서도 한 옥타브 넘게는 안 뛴다
        if (keep.length) { // 이어지는 나머지: 첫 음이 변주 끝 음에서 9반음 넘게 뛰면 나머지를 한 옥타브 옮겨 보고, 그래도 멀면 버린다 (그 자리는 쉼). 나머지 첫 음의 원래 간격은 버린 음에서 온 것이라 이음매로
          const ks = keep.map((i) => played[i]), d = ks[0].midi - pits[pits.length - 1], s2 = -12 * Math.sign(d);
          if (Math.abs(d) > 9) { if (Math.abs(d + s2) <= 9 && ks.every((x) => x.midi + s2 >= CT_LO && x.midi + s2 <= CT_HI)) ks.forEach((x) => { x.midi += s2; }); else keep = []; }
          if (keep.length) played[keep[0]].fresh = true;
        }
        const tmpl = orig[0];
        J.fresh = use.map((x, j) => {
          const beat = S + x.r, c = chordAtBeat(beat), chord = c.cell.chord, t = chord.tones.find((y) => y.pc === mod(pits[j], 12)), b = Math.floor(beat / 4 + 1e-9);
          return Object.assign({}, tmpl, { beat, b, tick: Math.round((beat - b * 4) * 12), midi: pits[j], code: x.code >= 4 && x.code < 8 ? x.code % 4 : x.code, dur: x.dur, chord, own: c.at, ant: false, fresh: false, added: false,
            srcTick: Math.round((beat - b * 4) * 12), srcFam: null, srcRel: null, degree: t ? t.degree : '', iv: j ? pits[j] - pits[j - 1] : 0, pred: pits[j], motif: op, motifTyp: typ, mvar: key });
        });
        J.drop = I.idx.filter((i) => !keep.includes(i));
        I.notes = J.fresh.map((n) => ({ r: n.beat - S, p: n.midi, code: n.code, dur: n.dur }));
        if (op !== 'head') lastOf.set(I, keep.length ? played[keep[keep.length - 1]].midi : pits[pits.length - 1]);
        I.at = ABS0 + S;
        busyTo = Math.max(busyTo, vEnd);
      });
      jobs.filter((J) => J.fresh).sort((x, y) => y.drop[0] - x.drop[0]).forEach((J) => {
        const at0 = J.drop[0];
        for (let q = J.drop.length - 1; q >= 0; q--) played.splice(J.drop[q], 1);
        played.splice(at0, 0, ...J.fresh);
      });
      played.sort((a2, b2) => a2.beat - b2.beat);
      mstat = { ideas: ideas.length, open: ideas.filter((I) => I.opens).length, imm: 0, far: 0, immOpen: 0 };
      jobs.forEach((J) => { if (!J.fresh) return; mstat[J.typ]++; if (J.typ === 'imm' && J.I.opens) mstat.immOpen++; });
      // 기억: 이 바퀴의 아이디어들 (바꾼 것은 바꾼 음으로)
      ideas.forEach((I) => { if (I.ok && I.notes && I.notes.length >= 2) mem.push({ at: I.at, notes: I.notes, ok: true }); });
    }
    st.motifs = mem.slice(-32);
    st.mabs = ABS0 + NBEAT;
    markPhrases(played); // 동기 변주로 바뀐 음들에 문장 끝 · 첫 음 표시를 다시
    /* 문장 끝 음 (12-22 밤, 사용자: "좋아 / 사실 그거 흉내내려는 기능이 이전 잼파트너에 있었다가 너무 무식하게 넣어서 잘 못썼어 / 그런거는 잘 넣어줘봐"):
     *  예전 잼 파트너(0bc6332 jam.js ENDINGS)는 끝맺음 공식 여섯(파미레 → 도 · 감싸고 앉기 …)을 문장의 65%에 끝 두세 음째 덮어씌워 뻔했다.
     *  이번엔 끝 음 하나만, 필요한 만큼만: 실제 문장의 끝 음(코드톤일 때)은 코드 갈래마다 근음 · 5도 쪽이다 (도미넌트 7 근음 40 · 3 16 · 5 27 · 7 17%,
     *  m7♭5는 3도 40%, maj7은 5도 35% — js/phrasedata.js ends). 우리 끝 음은 도수가 고르게(25%씩) 흩어져 있어서, 이미 많은 도수로 끝난 문장은 그대로 두고
     *  넘치는 만큼만 모자란 도수로 옮긴다 (남길 몫 = 실제 몫 ÷ 고른 몫, 옮길 도수는 모자란 만큼). 앞 음 · 리듬 · 앞의 음들은 안 건드린다.
     *  높이: 실제처럼 들어오기 (끝 음 − 앞 음: 내려와 앉음 53 · 올라가 앉음 38%, 1 ~ 3반음이 많음, appr) · 문장 아래쪽 (실제 끝 음의 50%가 문장 음역 아래 3분의 1, END_LOW) ·
     *  원래 높이 가까이 (END_STAY). 앞 음과 같은 음 · 7반음 넘는 뜀이 되면 안 바꾼다. 주사위는 그 자리 해시 (층과 상관없이 같은 줄) */
    if (usePlan && END_ON && PD.ends && PD.appr) {
      const famK = (ch) => { const r = ch.rootPc, q = new Set(ch.tones.map((t) => mod(t.pc - r, 12))); return q.has(4) && q.has(11) ? 'M7' : q.has(4) && q.has(10) ? 'D7' : q.has(3) && q.has(6) && q.has(10) ? 'h7' : q.has(3) && q.has(6) && q.has(9) ? 'o7' : q.has(3) && q.has(10) ? 'm7' : q.has(4) && q.has(9) ? 'M6' : q.has(3) && q.has(9) ? 'm6' : q.has(4) ? 'M' : q.has(3) ? 'm' : 'all'; };
      const apT = PD.appr.reduce((a2, x) => a2 + x, 0), apP = (k) => Math.max(1e-3, (PD.appr[Math.max(-7, Math.min(7, k)) + 7] || 0) / apT);
      const endDice = (beat, salt) => { let h = (sameSeed ^ Math.imul(Math.round(beat * 12) + 101 + salt * 7, 0x9E3779B1)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
      const RL = ['root', 'third', 'fifth', 'seventh'];
      let lo = Infinity, hi = -Infinity;
      played.forEach((z, i) => {
        if (z.phStart) { lo = Infinity; hi = -Infinity; }
        if (!z.phEnd) { if (z.midi != null) { lo = Math.min(lo, z.midi); hi = Math.max(hi, z.midi); } return; }
        const pv = played[i - 1];
        if (z.phStart || !pv || z.midi == null || z.dev || z.devTarget || z.fillN || z.six || z.tri3 || z.pseq || z.landMidi != null || !z.chord) return;
        const tones = RL.map((r) => z.chord.tones.find((t) => t.role === r)).filter(Boolean), cur = tones.find((t) => t.pc === mod(z.midi, 12));
        if (!cur || tones.length < 3) return;
        const fk = famK(z.chord), w = PD.ends[fk] || (fk === 'm' ? PD.ends.m7 : null) || PD.ends.all, tot = tones.reduce((a2, t) => a2 + (w[RL.indexOf(t.role)] || 0), 0);
        if (!tot) return;
        const want = (t) => (w[RL.indexOf(t.role)] || 0) / tot, even = 1 / tones.length; // 실제 몫 · 지금 몫 (고르게)
        let to = cur; // 이미 많은 도수는 그대로 (높이만 아래 · 들어오기로), 넘치는 도수만 모자란 도수로
        if (endDice(z.beat, 1) >= Math.min(1, want(cur) / even)) {
          const need = tones.map((t) => [t, Math.max(0, want(t) - even)]).filter(([t, x]) => x > 0 && t !== cur), sumN = need.reduce((a2, [, x]) => a2 + x, 0);
          if (sumN) { let r = endDice(z.beat, 2) * sumN; to = need[need.length - 1][0]; for (const [t, x] of need) { r -= x; if (r <= 0) { to = t; break; } } }
        }
        const L = Math.min(lo, pv.midi), H = Math.max(hi, pv.midi), cands = [];
        for (let m = CT_LO; m <= CT_HI; m++) {
          if (mod(m, 12) !== to.pc || Math.abs(m - pv.midi) > 7) continue; // 앞 음과 같은 음도 실제 몫만큼 (들어오는 걸음 0 = 10%)
          const hgt = H > L ? (m - L) / (H - L) : 0.5;
          cands.push([m, Math.exp(Math.log(apP(m - pv.midi)) - END_LOW * Math.max(0, hgt - 1 / 3) - END_STAY * Math.abs(m - z.midi))]);
        }
        if (!cands.length) return;
        let r2 = endDice(z.beat, 3) * cands.reduce((a2, [, x]) => a2 + x, 0), m2 = cands[cands.length - 1][0];
        for (const [m, x] of cands) { r2 -= x; if (r2 <= 0) { m2 = m; break; } }
        if (m2 !== z.midi) { z.midi = m2; z.degree = to.degree; z.endTo = true; }
      });
    }
    /* 단순한 곡의 문장 끝은 1도로 — 뼈대에서 (12-23 밤. 12-20에 [사이 음]을 켰을 때만 돌게 만든 것: "1도음으로 자주 돌아와서 마무리 하거든? / 뚝뚝 끊기는 문장을 마무리하는게 좀 있어야겠다").
     *  단계를 만든 뒤 사용자와 다시 정함 — 단순한 곡에서 [연주]가 타겟음을 옮기던 것(15%쯤)을 없앤다: ① 그 코드에 키의 1도가 있으면(코드톤이니 [코드톤]에서도 된다) 문장 끝 음을 1도로 — 뼈대에서, HOME_IN만큼
     *  ② 엇박 끝음을 바로 뒤 정박에 앉히기도 뼈대에서 (자리만 옮기는 것). 사용자: "아 좋아 1번 2번 찬성". 코드에 1도가 없는 자리 · 앞 한두 음을 2-1 · 3-2-1로 내려오기는 [연주]에서, 타겟음이 아닌 음에만 (아래).
     *  주사위는 고른 마디에서 (rng를 더 굴리지 않는다). 끄는 길이 · 뒤 쉼은 아래 길이 뒤에 */
    const keyOf = (beat) => Math.round(beat * 12);
    const onBeat = (x) => Math.abs(x - Math.round(x)) < 1e-9;
    const near1 = (a, b) => b - a <= 1 + 1e-9; // 한 박 안 (문장 안)
    const pickDice = (k, salt) => { let h = (sameSeed ^ Math.imul(k + 11, 0x9E3779B1) ^ Math.imul(salt + 5, 0x85EBCA77)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const tonicPc = key ? (key.mode === 'minor' ? mod(key.pc, 12) : keyMaj0) : null;
    const simple0 = !!KS0 && beatsOf((c) => !c.chord.tones.every((t) => KS0.includes(t.pc))) < SIMPLE_NONDIA; // 단순한 곡 (키 밖 코드가 박의 SIMPLE_NONDIA 아래) — 단계와 상관없이
    if (simple0 && usePlan && HOME_SKEL) played.forEach((n, i) => {
      const nx = played[i + 1], pv = played[i - 1];
      if (!n.phEnd || n.dev || n.devTarget || n.fillN || n.landMidi != null || n.chord.tones.length !== 3) return;
      const tT = n.chord.tones.find((t) => t.pc === tonicPc);
      if (!tT || pickDice(keyOf(n.beat), 91) >= HOME_IN) return; // 그 코드에 1도가 있을 때만 (코드톤)
      let best = null;
      for (let x = n.midi - 7; x <= n.midi + 7; x++) { if (mod(x, 12) !== tonicPc || (pv && pv.midi === x) || x < CT_LO || x > CT_HI) continue; const c = Math.abs(x - (pv ? pv.midi : n.midi)); if (!best || c < best.c) best = { x, c }; }
      if (!best || (pv && near1(pv.beat, n.beat) && Math.abs(best.x - pv.midi) > 7)) return;
      n.midi = best.x; n.degree = tT.degree;
      if (nx && nx.beat - n.beat < 1 - 1e-9) { n.homeP = true; return; } // 숨이 짧은 문장 끝: 음만 1도로
      n.home = true;
      const end = nx ? nx.beat : bars.length * 4 + 1, up = Math.ceil(n.beat - 1e-9);
      if (!onBeat(n.beat) && !n.ant && up - n.beat <= 0.5 + 1e-9 && end - up >= 2 && up < bars.length * 4 && chordAtBeat(up) === chordAtBeat(n.beat) && pickDice(keyOf(n.beat), 95) < CAD_BEAT) { n.beat = up; n.b = Math.floor(up / 4); n.sat = true; } // 엇박 끝음은 정박에
    });
    /* 같은 음으로 받기 (12-22 ①, 위 '손 자리에서 받기'): 쉰 뒤 문장 첫 음(코드톤)을 SAME_P만큼 앞 문장 끝 음과 같은 음으로 — 그 음이 새 코드의 코드톤이고 5반음 안일 때 (다음 음까지 7반음 넘게 뛰게 되면 그만).
     *  코드톤 줄이 다 정해진 뒤에 본다 (닻을 고를 때는 앞 문장 끝의 채울 음이 아직 안 정해져서 같은 음이 거의 안 생겼다). 층을 얹기 전이라 층을 켜고 꺼도 그대로 */
    for (let i = 1; i < played.length; i++) {
      const n = played[i], p = played[i - 1];
      if ((usePlan ? !n.phStart : n.beat - p.beat <= 1 + 1e-9) || (n.code >= 8 && !n.pickup) || n.dev || n.fillN || n.six || n.tri3 || n.pseq || n.landMidi != null || n.midi === p.midi) continue;
      if (Math.abs(n.midi - p.midi) > 5 || !n.chord.tones.some((t) => t.pc === mod(p.midi, 12)) || sameDice(n.beat) >= SAME_P) continue;
      const nx = played[i + 1];
      if (nx && nx.beat - n.beat <= 1 + 1e-9 && Math.abs(nx.midi - p.midi) > 7) continue;
      n.midi = p.midi; const t = n.chord.tones.find((x) => x.pc === mod(p.midi, 12)); if (t) n.degree = t.degree;
    }
    // 길이: 문장 안(다음 음이 한 박 안)이면 다음 음까지 이어서, 문장 끝이면 원래 길이 (그래도 한 칸은) · 다음 코드와 부딪히면 바뀌는 자리에서
    const cutAt = (n, end) => { for (const x of starts) { if (x.at <= n.own + 1e-9 || x.at >= end - 1e-9) continue; if (!x.cell.chord.tones.some((t) => t.pc === mod(n.midi, 12)) && !n.orn) return x.at; } return end; };
    played.forEach((n, i) => {
      const nx = played[i + 1];
      let end = n.dev ? n.beat + n.devLen : nx && nx.beat - n.beat <= 1 + 1e-9 ? nx.beat : n.beat + Math.max(0.5, Math.max(1, n.dur) / tpb);
      if (usePlan && !n.dev) { if (n.phEnd) end = Math.min(nx ? nx.beat - 0.125 : Infinity, Math.max(n.beat + 0.5, Math.min(brFrom(n.beat), n.beat + END_HOLD))); else end = nx ? nx.beat : bars.length * 4; } // 문장 설계도: 문장 안은 다음 음까지 · 문장 끝 음은 숨 앞까지 (END_HOLD박까지)
      if (nx) end = Math.min(end, nx.beat);
      n.end0 = Math.min(end, bars.length * 4);
      n.len = Math.max(1 / tpb, cutAt(n, n.end0) - n.beat);
    });
    played.forEach((n, i) => { // 뼈대에서 1도로 맺은 끝음: END_LEN박까지 끌되 뒤에 한 박은 쉰다 (좁으면 반 박 쉬고 한 박 반)
      if (!n.home) return;
      const nx = played[i + 1], end = nx ? nx.beat : bars.length * 4 + 1, room = end - n.beat, want = Math.min(END_LEN, Math.max(room - 1, Math.min(room - 0.5, 1.5)));
      if (n.len > room - 0.5) n.len = Math.max(1 / tpb, room - 0.5);
      if (want > n.len) n.len = Math.max(n.len, cutAt(n, n.beat + want) - n.beat);
      n.end0 = Math.max(n.end0 || 0, n.beat + n.len);
    });
    const lastCt = played.length ? played[played.length - 1] : null, ctLast = lastCt ? lastCt.midi : null, ctChord = lastCt ? lastCt.chord : null, ctTail = lastCt ? bars.length * 4 - lastCt.beat : null; // 다음 바퀴로 넘기는 마지막 음 · 그 코드 · 바퀴 끝까지 남은 박 (단계 · 층과 상관없이 뼈대의 것: 12-23 밤, 전에는 단순한 곡의 끝맺음이 끝 음을 정박에 앉히면 남은 박이 달라졌다)
    /* 양념 토큰은 걷어냄 (12-23 밤). 12-19 밤에 사용자: "양념들이 코드톤 자체에서 빨라질때는 안써야해 / … 코드톤 16분음표로 훑는거나오면 양념토큰을 코드톤이 소모해서 못쓰는거야"로 넣었던 것 —
     *  박마다 차오르는 토큰만큼만 [꾸밈] · [사이 음]을 얹고, 코드톤이 훑으면 코드톤이 먼저 쓰고, 훑는 박 · 그다음 박엔 양념 없음.
     *  12-23 밤에 그림이 바뀌었다: [코드톤]은 느린 타겟음만, 그 사이를 채우는 건 전부 [연주]의 일 (아래 '느린 뼈대'). 채움을 아낄 까닭이 없어졌고, 재 보니 토큰을 다 풀어도
     *  채움 음은 거의 안 늘었다 (코드톤 밖 음 18 → 19% — 막고 있던 건 토큰이 아니라 '연주자의 꼴' 조건이었다). 지우기 전 모습은 git (6dafbcd).
     *  남긴 것: 훑는 박(달리는 음 · 한 박에 넷) 표 — 색 층([블루노트] · [모달 인터체인지] · [얼터드])이 그 박과 그다음 박을 비킨다 */
    const NB = bars.length * 4;
    let fastB;
    const countBeats = () => { // 훑는 박: 달리는 음이 있거나 한 박에 넷 (느린 뼈대에서는 남는 음만 센다)
      const ctOn = new Array(NB).fill(0); fastB = new Array(NB).fill(false);
      played.forEach((n) => { if (n.calmDrop) return; const t = Math.floor(n.beat + 1e-9); if (t >= 0 && t < NB) { ctOn[t]++; if (n.dev || n.six || n.tri3) fastB[t] = true; } });
      for (let t = 0; t < NB; t++) if (ctOn[t] >= 4) fastB[t] = true;
    };
    countBeats();
    /* 색 토큰 (12-21 밤, 판 검수): [블루노트] · [모달 인터체인지] · [얼터드]는 따로 차오르는 토큰을 쓴다 (박마다 COL_A + COL_B × 세기, COL_CAP까지).
     *  [사이 음] · [꾸밈]과 한 통을 쓰면 3화음 곡에서 펜타 시퀀스가 먼저 다 써서 색이 거의 안 나왔다 (마디당 0.02). 훑는 박 · 그다음 박엔 색도 없다 ([얼터드]는 훑는 줄까지 통째로 흔드는 구간이라 본다) */
    const refC = Array.from({ length: NB }, (_, t) => Math.max(0.02, COL_A + COL_B * lvAt(Math.floor(t / 4)))), spentC = new Map();
    const colSim = (extra) => { let bk = st.ctok == null ? COL_CAP : st.ctok; for (let t = 0; t < NB; t++) { const av = Math.min(COL_CAP, bk + refC[t]), sp = (spentC.get(t) || 0) + (extra.get(t) || 0); if (sp > 0 && sp > av + 1e-9) return false; bk = av - sp; } return true; };
    const spendC = (times, fast = false) => {
      const ex = new Map();
      for (const s0 of times) { const t = Math.floor(s0 + 1e-9); if (t < 0 || t >= NB || (!fast && (fastB[t] || (t > 0 && fastB[t - 1])))) return false; ex.set(t, (ex.get(t) || 0) + 1); }
      if (!colSim(ex)) return false;
      ex.forEach((v, t) => spentC.set(t, (spentC.get(t) || 0) + v));
      return true;
    };
    /* 느린 뼈대 — [코드톤]은 타겟음만, 그 사이는 [연주]의 일 (12-23 밤, docs/guide.md '단계: 코드톤 → 접근음 → 연주').
     *  사용자 (그대로): "코드톤만으로 끝내주는 연주를 원한게 아니었어 / 그러면 사실 실제 연주에서는 사이음을 끄면 별로 도약하지 않는 느린 코드톤 연주인거야 / 그게 음악적일필요까지는 없어 /
     *    그니까 사실 막 주루륵 코드톤 사다리 타는것도 나는 사이음의 역할로 타겟음에 도달했으면 좋겠다는 느낌었고 / (코드톤 아르페지오를 많이 사용하잖아) / 코드톤만 키더라도 화려한 연주가 나올필요는 애초에 없긴했었어"
     *    → "코드톤이 심심해야 뼈대가 되고, 처음만난 노래에서 코드톤만 켰는데 신명나는 연주가 되면 당황스럽긴 하겠다"
     *  뼈대는 여기까지 단계와 상관없이 똑같이 짓는다 (빌린 마디 · 닻 · 채운 길 · 꾸밈 줄 · 필인 · 동기 · 다음 바퀴로 넘기는 것 · 검수가 보는 마디마다 음 수 fullCnt).
     *  [연주](pass)가 꺼져 있으면 그 가운데 타겟음만 남긴다 — 박마다 하나: 그 박 정박의 닻, 없으면 앞 반 박에서 당겨 친 닻(그 박을 대신한다), 그것도 없으면 뒤 반 박 안의 첫 닻.
     *  닻 = 그 연주자가 코드톤을 친 자리 (+ 말을 잇는 메움 음 · 줄이 내려앉는 음 · 앞 바퀴 필인이 내려앉는 음). 달리는 음(16분 줄 · 셋잇단 시퀀스 · 세트 · 필인) · 연주자가 코드톤 밖 음을 친 칸 · 박 사이의 닻은 뺀다.
     *  뺀 자리는 앞 타겟음을 끈다 (다음 코드와 부딪히면 바뀌는 자리까지). [접근음](orn)은 남는 타겟음 앞에만 붙는다 (아래 층). 음 높이는 뼈대 그대로라 [연주]를 켜면 같은 타겟음 사이가 채워진다 */
    const fullCnt = bars.map(() => 0); played.forEach((n) => { fullCnt[Math.max(0, Math.min(bars.length - 1, Math.floor(n.beat / 4 + 1e-9)))]++; });
    const calm = CALM_ON && !pass;
    const tenL = ten && !calm, pentL = pent && !calm; // [텐션] · 펜타는 [연주]의 것
    { // 타겟음(rep): 어느 단계에서든 같은 음 — [연주]는 이 음들을 안 바꾸고 그 사이만 채운다
      const cand = played.filter((n) => !n.dev && (n.code < 8 || n.bridge || n.devTarget || n.landMidi != null || n.home || n.homeP)), keep = new Set();
      const got = new Array(NB + 1).fill(false);
      /* 더블타임 (12-24): 타겟음은 **곡의 박마다 하나** — 엔진의 박 둘이 곡의 한 박이니 박 단위를 U(2)로 센다. 곡의 정박(짝수 엔진 박)의 닻 → 없으면 그 앞 곡의 반 박(엔진 한 박) 안에서 당겨 친 닻 →
       *  그것도 없으면 뒤 곡의 반 박 안의 첫 닻 (다른 타겟음에 곡의 8분보다 가까이 붙으면 말고). 그래서 [코드톤] · [접근음]은 느린 곡에서 dt를 끈 것과 같은 빽빽함이고, [연주]를 켜면 그 사이가 16분으로 채워진다.
       *  재 보고 한 걸음 더 (DT_GRID, 기본): 위대로 '가장 가까운 닻'을 고르면 타겟음의 39%가 곡의 16분 자리에 선다 (엔진에게는 8분 뒷박이지만 곡에서는 16분 엇박) — 정박 43 · 8분 뒷박 14 · 16분 39%.
       *  "지금처럼"이 아니고, 느린 줄에서 16분 자리에 혼자 선 음은 절어 들린다 (12-23 밤 사용자: "엇박으로 튄다 … 절은느낌 … 자신없는 그루브"). 그래서 타겟음은 **곡의 8분 칸에서만** 고른다:
       *  곡의 정박 → 그 앞 8분(엔진의 앞 박)에서 당겨 친 닻 → 뒤 8분의 닻. 16분 · 셋잇단 자리의 닻은 타겟음이 아니고 그 박은 앞 타겟음을 끈다 → 정박 61 · 8분 뒷박 38 · 16분 1% · 마디당 2.2음
       *  (dt를 끈 같은 곡 57 · 38 · 0% · 2.4음). setDt(true, false)면 위의 '가장 가까운 닻' */
      if (dt && DT_GRID) { // 더블타임: 곡의 8분 칸에서만 — 정박 → 앞 8분(당겨 친 닻) → 뒤 8분. 16분 · 셋잇단 자리의 닻은 타겟음이 아니다 (그 박은 앞 타겟음을 끈다)
        const free = (x) => cand.find((n) => Math.abs(n.beat - x) < 1e-9 && !keep.has(n)), take = (k, r) => { keep.add(r); got[k] = true; };
        for (let k = 0; k <= NB; k += U) { const r = free(k); if (r) take(k, r); }
        for (let k = 0; k <= NB; k += U) { if (got[k]) continue; const r = free(k - 1); if (r) take(k, r); }
        for (let k = 0; k < NB; k += U) { if (got[k]) continue; const r = free(k + 1); if (r) take(k, r); }
      } else {
        for (let k = 0; k <= NB; k += U) { // 정박의 닻, 없으면 앞 반 박에서 당겨 친 닻
          let r = cand.find((n) => Math.abs(n.beat - k) < 1e-9);
          if (!r) { const pre = cand.filter((n) => n.beat >= k - 0.5 * U - 1e-9 && n.beat < k - 1e-9 && !keep.has(n)); r = pre[pre.length - 1]; }
          if (r) { keep.add(r); got[k] = true; }
        }
        for (let k = 0; k < NB; k += U) { // 그래도 빈 박: 뒤 반 박 안의 첫 닻 (다른 타겟음에 8분보다 가까이 붙으면 말고 — 느린 줄에 셋잇단 · 16분 짝이 생기지 않게)
          if (got[k]) continue;
          const r = cand.find((n) => n.beat > k + 1e-9 && n.beat <= k + 0.5 * U + 1e-9 && !keep.has(n));
          if (r && ![...keep].some((x) => Math.abs(x.beat - r.beat) < 0.45 * U)) keep.add(r);
        }
      }
      if (dt) played.forEach((h) => { if (h.home || h.homeP) keep.forEach((x) => { if (x !== h && !x.home && !x.homeP && Math.abs(x.beat - h.beat) < 0.45 * U) keep.delete(x); }); }); // 1도로 맺은 끝 음(늘 타겟음)에 곡의 8분보다 가까이 붙은 타겟음은 뺀다 (끝 음이 16분 자리에 있을 때)
      played.forEach((n) => { if (keep.has(n) || n.home || n.homeP) n.rep = true; }); // 1도로 맺은 문장 끝 음(단순한 곡)은 늘 타겟음
    }
    if (calm) { played.forEach((n) => { if (!n.rep) n.calmDrop = true; }); countBeats(); } // 훑는 박은 남는 음으로
    const dropCalm = () => { // 표시한 음을 빼고, 같은 문장의 앞 음을 그만큼 끈다 · 문장 첫 음 · 끝 음 표시를 남는 음으로 옮긴다
      for (let i = 0; i < played.length; i++) {
        if (!played[i].calmDrop) continue;
        let j = i; while (j + 1 < played.length && played[j + 1].calmDrop) j++;
        const P = played[i - 1] || null, Q = played[j + 1] || null;
        let open = !!P && !played[i].phStart && !P.phEnd, endAt = null, started = false;
        for (let q = i; q <= j; q++) { const n = played[q]; if (n.phStart) started = true; if (n.phEnd) { if (open) { endAt = n.beat + n.len; open = false; } started = false; } }
        if (P && (open || endAt != null)) {
          const to = endAt != null ? endAt : Q ? Q.beat : played[j].beat + played[j].len;
          if (endAt != null) P.phEnd = true;
          P.end0 = Math.max(P.end0 || 0, Math.min(to, Q ? Q.beat : Infinity));
          P.len = Math.max(P.len, cutStrict(P, P.end0) - P.beat);
        }
        if (started && Q) Q.phStart = true;
        played.splice(i, j - i + 1); i--;
      }
    };
    /* 층 (12-19): [텐션] → [꾸밈] → [사이 음] 차례로 코드톤 줄 위에 얹는다 (12-23 밤부터 단추는 계단: [접근음] = 꾸밈 · [연주] = 텐션 + 사이 음 + 달리는 음, 위 '느린 뼈대'). 코드톤 줄(닻 · 채운 길 · 꾸밈 줄 · 다음 바퀴로 넘기는 것)은 어느 층을 켜고 꺼도 그대로.
     *  층마다 주사위를 따로(자리마다 정해지게) 굴려서, 한 층을 켜고 꺼도 다른 층은 그 층이 차지한 자리 말고는 그대로 */
    const hashRng = (seed) => (k, salt) => { let h = (seed ^ Math.imul(k + 7, 0x9E3779B1) ^ Math.imul(salt + 3, 0x85EBCA77)) | 0; h = Math.imul(h ^ (h >>> 16), 0x7FEB352D); h = Math.imul(h ^ (h >>> 15), 0x846CA68B); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const rO = hashRng(Math.floor(rng() * 4294967296)), rP = hashRng(Math.floor(rng() * 4294967296)); // 늘 둘 다 뽑아 둔다
    played.forEach((n) => { n.skm = n.midi; }); // 뼈대의 높이 (층이 바꾸기 전 — 단계와 상관없이 같은 판단을 할 때 본다)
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
    if (tenL) played.forEach((n, i) => {
      if (n.srcRel == null || n.code < 8 || n.rep || n.added || n.dev || n.devTarget || !onBeat(n.beat) || n.srcTick % 12 > 2) return; // 박 위(조금 늦게 친 것까지)에서 그 연주자가 코드톤 밖 음을 친 칸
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
    /* [펜타] (12-20, 사용자: "다음단계는 어쩌면 펜타토닉 또는 마이너메이져스케일 차용해서 가져오는게 맞나" → 양념 층 "가보자!" →
     *    첫판(연주자가 펜타 조각을 친 자리를 통째로 내 코드의 펜타로)을 들어 보고: "코드톤을 대체해서 펜타가 나오는거야? 구성음이 비슷해서 티가 안나네 / 경과음같은거로,양념쪼긍로 써야할것같은데")
     *  그래서 경과음으로: 연주자가 지나가는 음 · 이웃음을 친 자리([사이 음] 자리)를 [펜타]가 먼저 가져가 앞뒤 음 사이를 펜타 음으로 잇는다.
     *  펜타 = 내 코드 근음에서 쌓은 펜타 가운데 그 칸 스케일에 맞는 첫 것 (메이저 · 도미넌트: 근음 메이저 → …, 마이너: 근음 마이너 → …).
     *  코드톤이 아닌 펜타 음(2 · 6도, 마이너면 4도)을 먼저. 펜타로 못 잇는 자리는 [사이 음]이 (켜 있으면). 접근음(반음 · 감싸기)은 그대로 [꾸밈]. 음을 더하지 않고 토큰도 같다 */
    const cutStrict = (n, end) => { for (const x of starts) { if (x.at <= n.own + 1e-9 || x.at >= end - 1e-9) continue; if (!x.cell.chord.tones.some((t) => t.pc === mod(n.midi, 12))) return x.at; } return end; }; // 양념도 다음 코드와 부딪히면 바뀌는 자리에서 놓는다
    const PMAJ = (x) => [0, 2, 4, 7, 9].map((k) => mod(x + k, 12));
    const PENT = {
      M: [['rM', PMAJ(0)], ['5M', PMAJ(7)], ['2M', PMAJ(2)]],
      d: [['rM', PMAJ(0)], ['rm', PMAJ(3)], ['4M', PMAJ(5)]],
      m: [['rm', PMAJ(3)], ['5m', PMAJ(10)], ['4M', PMAJ(5)]],
      h: [['3m', PMAJ(6)]],
      s: [['rm', PMAJ(3)], ['7M', PMAJ(10)]],
    };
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
     *  - 양념 토큰은 12-23 밤에 걷어냄: 꼴이 맞는 칸은 다 채운다 (꼴이 안 맞아 남은 칸은 아래 '닻 사이는 스케일 걸음'이)
     *  예전 규칙 양념(꾸밈 2판의 목표 고르기 · 셋잇단 감싸기, 사이 음의 4분 틈 · 16분 끼워 넣기)은 이 작업 바로 전 (docs/guide.md '꾸밈 2판' · '[사이 음]') */
    const isCt = (n) => n.chord.tones.some((t) => t.pc === mod(n.midi, 12));
    const claimable = (n) => n.code >= 8 && !n.rep && !n.added && !n.dev && !n.devTarget && !n.ten && !n.pent; // 연주자가 코드톤 밖 음을 친 칸 (지금은 코드톤 길로 메운 음)
    const srcOk = (n) => !n.added && !n.dev && !n.fresh; // 그 연주자 줄의 높낮이(iv)를 믿을 수 있는 음
    const sgn = Math.sign;
    const groups = [];
    if (orn || pass || pentL) {
      for (let i = 0; i < played.length; i++) {
        if (!claimable(played[i])) continue;
        let j = i;
        while (j + 1 < played.length && claimable(played[j + 1]) && near1(played[j].beat, played[j + 1].beat) && !played[j + 1].phStart) j++; // 문장(설계도)을 넘지 않게
        const A0 = played[i - 1], B = played[j + 1], run = played.slice(i, j + 1);
        i = j;
        if (!B || !near1(run[run.length - 1].beat, B.beat) || !srcOk(B) || B.phStart) continue; // 문장 끝(뒤가 쉼)은 그대로
        if (calm && B.calmDrop) continue; // 느린 뼈대: 남는 타겟음 앞에만 붙는다
        const pickup = !A0 || !near1(A0.beat, run[0].beat) || !!run[0].phStart; // 쉰 뒤 문장을 연 못갖춘마디: 들어가는 몸짓이라 [꾸밈]만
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
        let Ag = played[played.indexOf(g[0]) - 1];
        if (calm) { let q = played.indexOf(g[0]) - 1, cross = !!g[0].phStart; while (q >= 0 && played[q].calmDrop) { if (played[q].phStart) cross = true; q--; } Ag = q >= 0 && !cross ? played[q] : null; } // 느린 뼈대: 앞 음은 남는 음 가운데서 (뜀 · 같은 음 막기)
        const A = Ag && near1(Ag.beat, g[0].beat) && !g[0].phStart ? Ag : null; // 못갖춘마디면 앞 음 없음
        if (!A && kind !== 'app' && kind !== 'app2') continue;
        if (calm && g.some((n) => onBeat(n.beat))) continue; // 느린 뼈대의 접근음은 박 사이에서만 (정박에 놓이면 기대는 음처럼 세게 들린다)
        groups.push({ g, kind, A, B, ivOut, layer: kind === 'app' || kind === 'app2' ? 'orn' : 'pass', pv: Ag && near1(Ag.beat, g[0].beat) ? Ag : null }); // pv: 바로 앞 음 (숨 건너도, 뜀 · 같은 음 막기)
      }
    }
    const ladOf = (beat) => { const sc = scaleAt(beat), L = []; for (let x = CT_LO - 16; x <= CT_HI + 16; x++) if (sc.includes(mod(x, 12))) L.push(x); return L; }; // 그 자리 스케일의 사다리
    const offS = (L, m, r) => { // m에서 그 스케일로 r칸 (r > 0 위 · r < 0 아래 · 0이면 m 자리)
      if (!r) return m;
      let k = -1;
      if (r > 0) { k = L.findIndex((x) => x > m); if (k < 0) return null; k += r - 1; } else { for (let i = L.length - 1; i >= 0; i--) if (L[i] < m) { k = i; break; } if (k < 0) return null; k += r + 1; }
      return k >= 0 && k < L.length ? L[k] : null;
    };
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
      if (ms.some((m) => m < CT_LO - 2 || m > CT_HI + 2) || (A && Math.abs(ms[0] - A.midi) > 7) || (G0.pv && (Math.abs(ms[0] - G0.pv.midi) > 7 || ms[0] === G0.pv.midi))) return null; // 양념으로 들어가는 뜀은 5도까지 (숨 앞 음에서도)
      if (G0.layer === 'orn' && (!isCt(B) || B.ten)) return null; // [꾸밈]은 코드톤으로 들어갈 때만
      return ms;
    };
    /* 닻은 코드마다 그 코드의 기둥으로 (12-20 오후, 사용자: "닻이 꼭 G A C D 이 음에 집중되어있다보니까 연주가 한정되어버리네 / 비율을 줄여야할까 아니면 닻을 좀 움직이게 해야할까 / 이게 토닉의 닻인것 같기도하고"):
     *  팝 책의 박 위 음은 그 코드 근음 기준 5 · 6 · 1 · 2에 66 ~ 75% (IV 위에서 키의 솔라도레는 31%). 메이저 3화음은 근음의 솔라도레, 마이너 3화음은 나란한 메이저의 것 (Am → G A C D, Dm → C D F G), 키 스케일 안 음만 */
    const chordCore = (chord) => { if (!key) return null; const r = chord.rootPc + (chord.tones.some((t) => mod(t.pc - chord.rootPc, 12) === 3) ? 3 : 0); return [7, 9, 0, 2].map((x) => mod(r + x, 12)).filter((pc) => !KS0 || KS0.includes(pc)); };
    const pentAt = (n) => { // 그 칸의 펜타 음들 (스케일에 맞는 첫 펜타), 없으면 null
      const chord = n.chord, root = chord.rootPc, sc = scaleAt(n.beat);
      const t = (PENT[famOf(chord)] || []).map(([, x]) => x.map((r) => mod(root + r, 12))).find((x) => x.every((pc) => sc.includes(pc)));
      return t || null;
    };
    const realizePent = (G0) => { // 지나가는 음 · 이웃음 자리를 펜타 음으로 (못 하면 null)
      const { g, kind, A, B } = G0, P = pentAt(g[0]);
      if (!P || !A) return null;
      const inP = (m) => P.includes(mod(m, 12)), nonCt = (m) => !g[0].chord.tones.some((t) => t.pc === mod(m, 12));
      const lo = Math.min(A.midi, B.midi), hi = Math.max(A.midi, B.midi), dir = Math.sign(B.midi - A.midi);
      let ms = null;
      if (kind === 'pass' || kind === 'pass2') { // 앞뒤 음 사이의 펜타 음 (코드톤 아닌 것 먼저), 가는 쪽 차례로
        const btw = [];
        for (let x = lo + 1; x < hi; x++) if (inP(x)) btw.push(x);
        if (dir < 0) btw.reverse();
        if (btw.length < g.length) return null;
        if (g.length === 1) { const nc = btw.filter(nonCt), u0 = nc.length ? nc : btw, CC = chordCore(g[0].chord), cr = CC ? u0.filter((m) => CC.includes(mod(m, 12))) : [], u = cr.length ? cr : u0; ms = [u[Math.floor((u.length - 1) / 2)]]; } // 기둥(솔라도레)을 먼저
        else { let best = null; for (let x = 0; x < btw.length; x++) for (let y = x + 1; y < btw.length; y++) { const sc2 = Number(nonCt(btw[x])) + Number(nonCt(btw[y])); if (!best || sc2 > best.sc2) best = { sc2, ms: [btw[x], btw[y]] }; } ms = best.ms; }
      } else if (kind === 'nb') { // 이웃음: 목표 B 옆 펜타 음 (그 연주자가 들어온 쪽), 코드톤 아닌 것 먼저
        const side = Math.sign(-G0.ivOut) || 1, cands = [];
        for (let k = 1; k <= 4; k++) { const x = B.midi + side * k; if (inP(x)) cands.push(x); }
        if (!cands.length) return null;
        const nc = cands.filter(nonCt); ms = [(nc.length ? nc : cands)[0]];
      } else return null;
      const seq = [A.midi, ...ms, B.midi];
      for (let k = 1; k < seq.length; k++) if (seq[k] === seq[k - 1]) return null;
      if (ms.some((m) => m < CT_LO - 2 || m > CT_HI + 2) || Math.abs(ms[0] - A.midi) > 7) return null;
      if (!ms.some(nonCt)) return null; // 다 코드톤이면 양념이 아니다 (그대로 [사이 음] 몫)
      return ms;
    };
    if (pentL) { // 지나가는 음 · 이웃음 꼴이 아닌 연주자의 코드톤 밖 칸(뛰어 들어오거나 뛰어 나가는 음)도, 문장 안에서 앞뒤 음 사이에 펜타 음이 있으면 [펜타]가 잇는다
      const inG = new Set(groups.flatMap((G0) => G0.g));
      played.forEach((n, i) => {
        if (!claimable(n) || inG.has(n)) return;
        const A = played[i - 1], B = played[i + 1];
        if (!A || !B || !near1(A.beat, n.beat) || !near1(n.beat, B.beat) || claimable(B) || claimable(A) || n.phStart || B.phStart) return;
        groups.push({ g: [n], kind: 'pass', A, B, ivOut: B.iv, layer: 'pentOnly' });
      });
    }
    /* [사이 음] 안의 펜타 (12-20, 처음엔 [꾸밈] 안에 넣었다가 사용자: "잠깐 펜타를 잘못집어넣은것같아 / 사이음, 텐션, 펜타가 서로 같은계열이고 / 꾸밈은 논다이아토닉쓰는 꾸밈단계있잖아 반음어프로치 이런계열이야" → [사이 음] 안으로. 그 전 사용자: "펜타버튼 따로 두지않고 꾸밈안에 집어놓고 7도화음이 있을땐 거의 꺼내쓰지 않는건 어때 / 그다음에 3도화음 이나 3도화음위주의 곡이나 등등 그때 좀 적극적으로 쓰는거지"
     *    · 그 전: "실제 연주에서 펜타로 퉁치면 이코드나 저코드나 했을때 약간 뭉갤수있어서 좀 효율이 있는데 / 여기서는 계산이 후딱후딱 되니까 펜타를 진짜 락이나 블루스 의도해서 내는거 아니면 약간 애매하다 / 뭉갠느낌이야")
     *  → "4화음에서는 안쓴다고보자 / 3화음 위주의 곡이라도 굳이 7도음을 강조했으면 펜타로 뭉개지말고 일단 달라붙게 치는게 맞는것같아"
     *  자리마다 주사위: 3화음 칸만 PENT_TRIAD. 4화음(6 · 7 코드) 칸은 곡이 어떻든 안 쓴다 (7도를 적었으면 달라붙게) */
    const pentP = (n) => (n.chord.tones.length === 3 ? PENT_TRIAD : 0);
    if (pentL) groups.filter((G0) => G0.layer === 'pass' || G0.layer === 'pentOnly').forEach((G0) => { // 펜타가 [사이 음] 자리를 먼저
      if (rP(keyOf(G0.g[0].beat), 77) >= pentP(G0.g[0])) return; // [사이 음]의 주사위에서 따로 (다른 층의 주사위는 그대로)
      const ms = realizePent(G0);
      if (!ms) return;
      G0.g.forEach((n, k) => { n.midi = ms[k]; n.degree = ''; n.pent = true; n.pentKind = G0.kind; n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat); });
      G0.done = true;
    });
    [['orn', orn], ['pass', pass]].forEach(([layer, on]) => {
      if (!on) return;
      groups.filter((G0) => G0.layer === layer && !G0.done).forEach((G0) => {
        let G1 = G0, ms = realize(G0);
        if (!ms && G0.g.length === 2) { G1 = Object.assign({}, G0, { g: G0.g.slice(1), kind: G0.kind === 'app2' ? 'app' : 'pass', A: G0.g[0], pv: G0.g[0] }); ms = realize(G1); } // 두 칸이 안 되면 다음 음 바로 앞 한 칸만
        if (!ms) return;
        G1.g.forEach((n, k) => { n.midi = ms[k]; n.degree = ''; if (layer === 'orn') { n.orn = true; n.ornKind = G1.kind; } else { n.pass = true; n.passKind = G1.kind; } n.calmDrop = false; n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat); });
      });
    });
    /* 연주자가 타겟음 바로 앞 16분 자리에 친 음을 접근음으로 되살린다 ([접근음] · [연주], 12-23 밤. 아래 '버려졌던 지나가는 음 되살리기'와 한 쌍):
     *  리듬을 8분 칸에 다시 세울 때 버린 16분 짝 가운데, 버린 음이 타겟음 바로 앞(16분)에 있었고 그 연주자가 거기서 걸어서(1 ~ 2반음) 타겟음에 든 자리.
     *  [접근음] 단계에서 연주자의 꼴로 읽히는 접근음이 넷 마디에 하나쯤뿐인 까닭이 이 버려진 음들이었다 (걸음 정보가 합쳐지며 뭉개진다). 그 자리에 그 연주자의 걸음 그대로(반음이면 반음 · 온음이면 스케일 한 걸음) 접근음을 놓는다.
     *  자리를 고르는 조건은 뼈대만 본다 (단계와 상관없이 같은 자리 — [접근음]에서 붙은 자리는 [연주]에도 그대로). 느린 뼈대에서는 접근음끼리 APP_GAP박 넘게. 몫 · 빠르기는 되살리기와 같은 주사위 */
    if (orn && RES_P > 0 && T < RES_T1) {
      const tf = T <= RES_T0 ? 1 : (RES_T1 - T) / (RES_T1 - RES_T0), E = [];
      resAt.forEach((ra) => { // 자리 고르기: 뼈대만 본다 (단계와 상관없이 같은 목록 — 그래야 [접근음]에서 붙은 자리가 [연주]에도 있다)
        if (ra.used || ra.ivOut == null || Math.abs(ra.ivOut) < 1 || Math.abs(ra.ivOut) > 2 || Math.abs(ra.nextAt - (ra.beat + 0.25)) > 0.17) return;
        const x = ra.beat, kx = keyOf(x), bt = Math.floor(x + 1e-9);
        if (x < 0 || x >= NB || rP(kx, 171) >= RES_P * tf || gridAt(bt).length !== 2) return;
        const qi = played.findIndex((n) => n.beat > x - 0.2);
        if (qi <= 0) return;
        const B = played[qi], P = played[qi - 1];
        if (Math.abs(B.beat - x - 0.25) > 0.02 || !B.rep || B.phStart || B.dev || B.ten || B.midi == null || !isCt(B)) return; // 바로 뒤 16분 자리가 타겟음(코드톤)
        if (x - P.beat < 0.24 || P.dev || played.filter((n) => Math.floor(n.beat + 1e-9) === bt).length + E.filter((e) => Math.floor(e.x + 1e-9) === bt).length >= 3) return; // 자리가 비어 있고 · 달리는 음 곁이 아니고 · 한 박에 셋까지
        if (P.code >= 8 && !P.rep && !P.added && !P.dev && !P.devTarget) return; // 앞 음이 연주자의 사이 칸이면 말고 (그 칸이 지나가는 음 · 접근음 · 텐션이 되면 타겟음으로 풀리는 길을 끊는다 — 층이 그 칸을 어떻게 채웠는지가 아니라 칸의 갈래로 본다: 단계와 상관없이 같은 판단)
        if (E.some((e) => Math.abs(e.x - x) < 0.3)) return;
        const sc = scaleAt(x);
        let m = scaleStep(B.midi, -ra.ivOut, sc);
        if (m === B.midi || m === P.skm) m = scaleStep(B.midi, ra.ivOut, sc); // 앞 음과 같은 음이면 타겟음 건너편에서
        if (m === B.midi || m === P.skm || Math.abs(m - P.skm) > 7) return; // 접근음으로 들어가는 뜀은 5도까지 (뼈대의 높이로 본다)
        E.push({ ra, x, m });
      });
      E.forEach(({ ra, x, m }) => {
        if (calm && played.some((n) => n.orn && !n.calmDrop && Math.abs(n.beat - x) < APP_GAP * U - 1e-9)) return; // 느린 뼈대에서는 접근음끼리 떨어뜨린다 ([연주]에는 그 자리도 있다) · 더블타임: 곡의 박으로 (타겟음이 곡의 박마다 하나니까)
        const qi = played.findIndex((n) => n.beat > x - 0.2), B = played[qi], P = played[qi - 1];
        const ch = chordAtBeat(x), t = ch.cell.chord.tones.find((y) => y.pc === mod(m, 12));
        P.len = Math.min(P.len, x - P.beat);
        played.splice(qi, 0, Object.assign({ tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x / 4), beat: x, midi: m, degree: t ? t.degree : '', chord: ch.cell.chord, own: ch.at, len: B.beat - x, end0: B.beat, pred: m, added: true, res: true, orn: true, ornKind: 'res' }, feel !== 'straight' ? { wp: true } : {}));
        ra.used = true;
      });
    }
    /* [접근음] 단계 (12-23 밤, 사용자: "딱 완전 코드톤에 꾸밈만 붙혀서 초보적인 연주에 알맞은것같기도 하고" · 단추 이름 [꾸밈] → [접근음]):
     *  느린 뼈대에서 [접근음]을 켜면 타겟음 바로 앞(반 박 안)에 연주자가 음을 친 자리를 접근음으로 쓴다. 위에서 연주자가 접근음 꼴(기대는 음 · 반음 접근 · 감싸기)로 친 자리는 그 꼴대로 붙었고(넷 마디에 하나쯤뿐),
     *  여기서는 나머지 자리를 APP_P(흐름의 세기만큼)로: 그 연주자가 걸어서 타겟음에 들었으면 그 걸음대로(반음이면 반음 · 온음이면 스케일 한 걸음),
     *  아니면 교본의 접근음 — 반음 아래(가장 흔함) · 스케일 위 음 · 스케일 아래 음 · 반음 위, 앞 타겟음이 있는 쪽에서 들어오는 것을 두 배로. 앞 타겟음과 같은 음 · 5도 넘는 뜀은 안 만든다.
     *  자리는 [연주]를 켰을 때 음이 있는 자리 그대로 (단계를 올려도 리듬이 쌓인다) */
    if (calm && orn) {
      const lvB = (x) => lvAt(Math.floor(x / 4));
      for (let i = 1; i < played.length; i++) {
        const B = played[i], X = played[i - 1];
        if (!B.rep || B.calmDrop || !X.calmDrop || B.phStart || X.phEnd || B.midi == null || !isCt(B) || onBeat(X.beat)) continue; // 접근음은 박 사이에서 (정박에 놓이면 기대는 음처럼 세게 들린다)
        const gap = B.beat - X.beat;
        if (gap > 0.5 + 1e-9 || gap < 0.24) continue;
        if (played.some((n) => n.orn && !n.calmDrop && Math.abs(n.beat - X.beat) < APP_GAP * U - 1e-9)) continue; // 접근음끼리는 APP_GAP박 넘게 (타겟음마다 붙으면 음계처럼 들린다) · 더블타임: 곡의 박으로
        if (rO(keyOf(X.beat), 41) >= Math.max(0.15, Math.min(APP_MAX, APP_A + APP_B * lvB(B.beat)))) continue;
        let q = i - 2, cross = !!X.phStart; while (q >= 0 && played[q].calmDrop) { if (played[q].phStart) cross = true; q--; }
        const P = q >= 0 && !cross && near1(played[q].beat, X.beat) ? played[q] : null; // 앞 타겟음 (한 박 안 · 같은 문장)
        const sc = scaleAt(X.beat), G0 = groups.find((g) => g.B === B && g.g[g.g.length - 1] === X);
        const up = (() => { for (let k = 1; k <= 3; k++) if (sc.includes(mod(B.midi + k, 12))) return B.midi + k; return B.midi + 2; })(), dn = (() => { for (let k = 1; k <= 3; k++) if (sc.includes(mod(B.midi - k, 12))) return B.midi - k; return B.midi - 2; })();
        const okM = (m) => m >= CT_LO - 2 && m <= CT_HI + 2 && (!P || (m !== P.midi && Math.abs(m - P.midi) <= 7));
        let m = null, kind = 'rule';
        if (G0) { const x = scaleStep(B.midi, -G0.ivOut, sc); if (x !== B.midi && okM(x)) { m = x; kind = 'step'; } } // 그 연주자가 걸어 들어온 쪽 · 걸음
        if (m == null) {
          const side = P ? sgn(P.midi - B.midi) : 0, opts = [[B.midi - 1, 4, -1], [up, 3, 1], [dn, 2, -1], [B.midi + 1, 1, 1]].filter(([x], k, arr) => okM(x) && arr.findIndex((y) => y[0] === x) === k).map(([x, w, sd]) => [x, w * (side && sd === side ? 2 : 1)]);
          if (!opts.length) continue;
          let r = rO(keyOf(X.beat), 43) * opts.reduce((a2, o) => a2 + o[1], 0);
          for (const o of opts) { r -= o[1]; if (r <= 0) { m = o[0]; break; } }
          if (m == null) m = opts[opts.length - 1][0];
        }
        Object.assign(X, { midi: m, degree: '', orn: true, ornKind: kind, calmDrop: false, dev: null, six: false, tri3: false, pseq: false, fillN: null, devPh: null, pass: false, pent: false, ten: false, phStart: !!X.phStart, len: Math.max(1 / tpb, B.beat - X.beat) });
      }
    }
    if (calm) dropCalm(); // 느린 뼈대: [접근음]이 붙고 남은 채움 음 · 달리는 음을 뺀다
    /* 단순한 곡의 3화음 닻은 펜타 기둥으로 (12-20, 사용자: "C키 기준으로 4번줄 G A, 3번줄 C D 이 음이 곡의 중심이 되는 경우가 많아 / 멜로디 구성짤때는 그렇게 하고 펜타토닉 릭으로 연결될때 좀 돌아다니고"
     *    → "음역대가 중요하기보다 어떤 옥타브라도 그 4개 음위주로 구성된다는거지" → "닻은 이런기준이 필요한것같아 / 재즈쪽은 건드리지말고 / 곡에 논다이아토닉 코드가 얼마나되는가?? /
     *    만약에 논다이토닉 코드가 많다면 지금처럼 조금더 코드가 중심인거고 / 만약에 한키에서 끝나는 간단한 진행이라고 하면 닻을 펜타토닉으로 이동해야겠어")
     *  기둥 = 키의 솔 · 라 · 도 · 레 (마이너 키면 나란한 메이저의 솔라도레). 곡의 키 밖 코드(코드톤이 키 스케일 밖)가 박의 SIMPLE_NONDIA 아래면 단순한 곡:
     *  [사이 음]을 켜면 3화음 칸의 닻(코드톤 자리)이 기둥 밖 음이면 가장 가까운 기둥 음으로 (앞뒤 음과 같은 음은 피해서). 닻 사이 스케일 걸음 · 펜타 경과음도 기둥을 먼저. 4화음 칸 · 키 밖 코드가 많은 곡은 그대로 */
    const keyMaj = key ? mod(key.pc + (key.mode === 'minor' ? 3 : 0), 12) : null;
    const KEYSC = keyMaj == null ? null : [0, 2, 4, 5, 7, 9, 11].map((x) => mod(keyMaj + x, 12));
    const CORE = keyMaj == null ? null : [7, 9, 0, 2].map((x) => mod(keyMaj + x, 12));
    const nonDia = KEYSC ? bars.reduce((a2, bar) => a2 + bar.cells.reduce((x, c) => x + (c.chord.tones.every((t) => KEYSC.includes(t.pc)) ? 0 : c.beats), 0), 0) / Math.max(1, bars.length * 4) : 1;
    const simple = pentL && CORE && nonDia < SIMPLE_NONDIA;
    const isCore = (m, ch) => { const c = CORE && chordCore(ch); return !!c && c.includes(mod(m, 12)); };
    const toCore = (n, i) => {
      if (n.dev || n.devTarget || n.ten || n.fillN || n.chord.tones.length !== 3 || isCore(n.midi, n.chord)) return;
      if (n.rep && CORE_REP) return; // 타겟음은 그대로 둔다 (12-23 밤, 사용자: "아하 타겟음은 두고 사잉의 닻만 옮기기 찬성이야 / 잘 몰라서 타겟음을 옮긴거였어") — 박 위의 3도는 남고, 솔라도레는 그 사이에서
      if (n.code < 8 && rP(keyOf(n.beat), 93) >= CORE_MOVE) return; // 닻(코드톤)을 옮길 몫 (12-20엔 타겟음까지 절반 — 3도의 색을 남기려고. 지금은 타겟음이 3도를 지키니 사이의 닻은 CORE_MOVE만큼)
      const pv = played[i - 1], nx = played[i + 1];
      let best = null;
      for (let x = n.midi - 4; x <= n.midi + 4; x++) { if (!isCore(x, n.chord) || (pv && pv.midi === x) || (nx && nx.midi === x)) continue; const c = Math.abs(x - n.midi); if (!best || c < best.c) best = { x, c }; }
      if (!best) return;
      n.midi = best.x; n.core = true; n.degree = ''; n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat);
    };
    if (simple) played.forEach((n, i) => { if (n.code < 8) toCore(n, i); });
    /* 빠른 줄을 스케일 걸음으로 ([연주], 12-23 밤, docs/guide.md '빠른 줄을 [사이 음]과 엮기' · '단계'):
     *  실제 빠른 줄은 걸음의 65%가 2반음 안(스케일 걸음)이고 3 ~ 4반음은 25%인데, 뼈대의 꾸밈 줄(16분 줄 · 셋잇단 시퀀스)은 코드톤 사다리라 65%가 3 ~ 4반음이다 — "십십십십".
     *  사용자 (그대로): "내가 뼈대를 잃지 않고싶은건 너무 근본이 없어질까봐였고 / 사실 만약에 뼈대를 기억하고있다면 / 그 가운데있는 말들이 자연스러운 말로 바뀌어도 괜찮아 / …
     *    십일, 십이, 십삼, 십사, 이거를 말하는데 뒷소리가 잘려서 십십십십십십십 이런식으로만 들릴거야 / 그러면 우리 이렇게 사이음같은거로 대체를 해서 십일이삼사십! 이런식으로 바뀌어도 괜찮은거야 /
     *    그렇지만 내부적으로는 숫자를 1씩올려서 센다라는 기본개념은 뼈대는 갖고있는거지"
     *  뼈대는 그대로: 줄의 자리 · 길이 · 리듬 · 내려앉는 닻 · 줄 앞뒤의 타겟음 · 다음 바퀴로 넘기는 것. [연주]를 켰을 때 달리는 음만 그 칸 스케일의 꼴로 바꾼다 ([연주]를 끄면 달리는 음은 아예 안 들린다: 느린 뼈대).
     *  꼴 · 잣대는 아래 길 찾기에. 줄 자체를 바꾸는 것이라 다른 층의 주사위는 그대로 (자리마다 [연주]의 주사위). 3화음 칸의 세트(이미 스케일 사다리) · 동기 변주에 든 음은 건드리지 않는다.
     *  차례: 닻을 기둥으로 옮긴 다음 (줄 앞 음이 정해진 뒤) · 닻 사이 걸음보다 먼저 (걸음이 줄의 새 첫 음에 걸어 들어오게) */
    if (pass && runSc && RUN_SC_P > 0) {
      const runsOf = new Map();
      played.forEach((n, i) => { if (n.devId == null || n.fillN || n.dev === 'fill' || !(n.six || n.tri3)) return; if (!runsOf.has(n.devId)) runsOf.set(n.devId, []); runsOf.get(n.devId).push(i); });
      runsOf.forEach((idx) => {
        const R = idx.map((i) => played[i]), m = R.length, i0 = idx[0], i1 = idx[m - 1];
        if (m < 3 || i1 - i0 !== m - 1 || R.some((n) => n.pseq || n.alt || n.vari || n.motif)) return; // 이어진 한 줄 · 세트(이미 스케일) 말고
        const B = played[i1 + 1], A0 = played[i0 - 1];
        if (!B || B.midi == null || Math.abs(B.beat - R[0].devTgt) > 1e-6 || !isCt(B)) return; // 내려앉는 닻이 있어야
        if (rP(keyOf(R[0].beat), 131) >= RUN_SC_P) return;
        const A = A0 && near1(A0.beat, R[0].beat) && !R[0].phStart ? A0 : null; // 줄 앞 음 (문장을 여는 줄이면 없음)
        const L = R.map((n) => ladOf(n.beat)), P = R.map((n) => n.midi), tri = !!R[0].tri3;
        /* 꼴은 거리에 맞게 (12-23 밤: 닻을 사다리에 맞춰 옮기지 않으니 목표는 대개 줄 앞 음 가까이 있다). 목표에서 거꾸로 길을 찾는다 —
         *  음마다 그 자리 스케일로 한 칸(걸음)이나 두 칸(3도)씩 움직여, 마지막 음은 목표 바로 옆 칸. 잣대(낮을수록 좋다):
         *   걸음 0 · 3도 RUN_SKIP (코드톤에서 코드톤으로가 아니면 +2.5: A7 위의 F♯ D B처럼 다른 코드로 들린다) · 5반음 넘는 뜀 3부터 · 꺾일 때마다 RUN_TURN ·
         *   정박의 코드톤 밖 음 RUN_ONBEAT · 목표 음을 줄 안에서 미리 치면 1.5 · 줄 앞 음에서 3 ~ 4반음 떨어져 시작하면 RUN_ENT, 멀수록 더 (같은 음 · 7반음 넘게는 버림).
         *  가까운 목표는 넘어갔다 돌아오거나 물러났다가 걸어 들고, 먼 목표는 한쪽으로 달리며 코드톤 3도를 섞는다. 셋잇단은 가르쳐 준 스케일 시퀀스(묶음마다 한 칸씩)를 먼저 치되(RUN_SEQ만큼 덤) 줄 앞 음에서 멀면 같은 길 찾기로.
         *  뼈대(코드톤 사다리)도 같은 잣대로 재서 스케일 쪽이 나을 때만 바꾼다 (RUN_LAD) */
        const RR = 2 * m + 2, W = 2 * RR + 1, INF = 1e9;
        const px = R.map((n, i) => { const row = new Array(W).fill(null); for (let r = -RR; r <= RR; r++) { const x = offS(L[i], B.midi, r); if (x != null && x >= CT_LO - 2 && x <= CT_HI + 2) row[r + RR] = x; } return row; });
        const ctOf = (i, x) => (i >= m ? true : R[i].chord.tones.some((t) => t.pc === mod(x, 12)));
        const moveC = (i, x, y) => { const d = Math.abs(y - x); return !d ? INF : d <= 2 ? 0 : d <= 4 ? RUN_SKIP + (ctOf(i, x) && ctOf(i + 1, y) ? 0 : 2.5) : d === 5 ? 3 : 8; }; // i번째 음 x에서 다음 음 y로
        const nodeC = (i, x) => (onBeat(R[i].beat) && !ctOf(i, x) ? RUN_ONBEAT : 0) + (x === B.midi ? 1.5 : 0);
        const entC = (x) => { if (!A) return 0.15 * Math.abs(x - P[0]); const e = Math.abs(x - A.midi); return !e || e > 7 ? INF : e <= 2 ? 0 : e <= 4 ? RUN_ENT : e === 5 ? RUN_ENT + 1.5 : RUN_ENT + 3; };
        const meanP = P.reduce((a2, x) => a2 + x, 0) / m;
        const costOf = (X, strict) => { // 한 길의 점수 (strict: 목표에 꼭 한 걸음으로)
          const full = X.concat([B.midi]); let c = entC(X[0]), turns = 0;
          for (let i = 0; i < m; i++) {
            const mc = moveC(i, full[i], full[i + 1]);
            if (i === m - 1 && strict && Math.abs(full[m] - full[m - 1]) > 2) return INF;
            c += mc + nodeC(i, X[i]);
            if (i && sgn(full[i + 1] - full[i]) !== sgn(full[i] - full[i - 1])) turns++;
          }
          return c + RUN_TURN * turns + 0.03 * Math.abs(X.reduce((a2, x) => a2 + x, 0) / m - meanP);
        };
        const cands = [];
        { // 길 찾기: f[i][r, 다음 움직임의 방향] = i번째 음이 목표에서 r칸일 때 거기서 목표까지의 가장 싼 값
          const f = R.map(() => new Float64Array(W * 2).fill(INF)), nx = R.map(() => new Int32Array(W * 2).fill(-1));
          for (const r of [1, -1]) { const x = px[m - 1][r + RR]; if (x == null) continue; const dl = Math.abs(B.midi - x); if (dl < 1 || dl > 2) continue; f[m - 1][(r + RR) * 2 + (r < 0 ? 0 : 1)] = nodeC(m - 1, x); }
          for (let i = m - 2; i >= 0; i--) for (let r = -RR; r <= RR; r++) {
            const x = px[i][r + RR]; if (x == null) continue;
            const nc = nodeC(i, x);
            for (const sd of [1, -1]) for (const k of [1, 2]) {
              const r2 = r + sd * k; if (r2 < -RR || r2 > RR) continue;
              const y = px[i + 1][r2 + RR]; if (y == null || sgn(y - x) !== sd) continue;
              const mc = moveC(i, x, y); if (mc >= INF) continue;
              const d = sd > 0 ? 0 : 1, key = (r + RR) * 2 + d;
              for (const d2 of [0, 1]) { const g = f[i + 1][(r2 + RR) * 2 + d2]; if (g >= INF) continue; const c = nc + mc + (d2 !== d ? RUN_TURN : 0) + g; if (c < f[i][key]) { f[i][key] = c; nx[i][key] = (r2 + RR) * 2 + d2; } }
            }
          }
          for (let key = 0; key < W * 2; key++) { if (f[0][key] >= INF) continue; const X = []; let k2 = key; for (let i = 0; i < m && k2 >= 0; i++) { X.push(px[i][k2 >> 1]); k2 = nx[i][k2]; } if (X.length === m) cands.push({ X, bonus: 0 }); }
        }
        if (tri && m % 3 === 0) { // 셋잇단 스케일 시퀀스 (위 · 아래, 묶음 안이 목표 쪽이거나 거꾸로 도는 꼴 · 첫 음만 한 칸 더 멀리서)
          const g = m / 3;
          [1, -1].forEach((dir) => {
            const seq = [], turn = [];
            for (let i = 0; i < g; i++) { const a2 = -3 * dir - (g - 1 - i) * dir, b2 = 3 * dir - (g - 1 - i) * dir; seq.push(a2, a2 + dir, a2 + 2 * dir); turn.push(b2, b2 - dir, b2 - 2 * dir); }
            [seq, turn].forEach((rs) => { [rs, (() => { const v = rs.slice(); v[0] -= sgn(v[1] - v[0]); return v; })()].forEach((v) => { const X = v.map((r, i) => (Math.abs(r) <= RR ? px[i][r + RR] : null)); if (!X.some((x) => x == null)) cands.push({ X, bonus: RUN_SEQ, seq: true }); }); });
          });
        }
        let best = null;
        cands.forEach(({ X, bonus, seq }, ci) => {
          let c = costOf(X, true); if (c >= INF) return;
          if (seq) c -= RUN_TURN * (m / 3 - 1) * 2; // 시퀀스는 묶음마다 꺾이는 게 제 꼴
          c += -bonus + 0.4 * rP(keyOf(R[0].beat), 140 + (X[0] - B.midi + 24) * 7 + (X[m - 1] > B.midi ? 1 : 0) + (seq ? 500 + ci : 0)); // 비슷하면 그때그때 다른 길
          if (!best || c < best.c) best = { c, X };
        });
        if (!best) return;
        if (RUN_LAD != null && costOf(P, false) + RUN_LAD + 0.4 * rP(keyOf(R[0].beat), 139) <= best.c) return; // 사다리가 더 나으면 사다리 그대로 (멀면 아르페지오)
        R.forEach((n, i) => {
          const x = best.X[i], t = n.chord.tones.find((y) => y.pc === mod(x, 12));
          n.midi = x; n.degree = t ? t.degree : ''; n.srun = true;
          if (!t) { n.pass = true; n.passKind = 'run'; }
        });
      });
      /* 필인도 [연주]의 일 (12-23 밤, 사용자: "내가말한 필인은 턴어라운드라던지 막 그 때 우다다다다다 하는걸 원하는거긴하거든? / 이게 사이음의 개념으로도 잘 합쳐진다는거지?" → [필인] 단추는 없앰):
       *  뼈대의 필인(코드톤 사다리 조각을 8분으로, 자리 · 길이 · 내려앉는 음은 그대로)을 그 칸 스케일의 시퀀스로 바꾸고 — 넷 묶음(셋잇단은 셋 묶음)을 묶음마다 한 칸씩 옮겨 가며 목표에 한 걸음으로 —
       *  마지막 두 박은 16분으로 몰아친다 (빠르기 150 아래, 16분은 스윙 없이. 셋잇단 필인 · 더 빠른 곡은 뼈대의 리듬 그대로). 방향은 뼈대가 가던 쪽 (턴어라운드는 줄 앞 음에서 가까운 쪽).
       *  음역을 벗어나면 뼈대의 코드톤 필인 그대로. 바퀴 끝 필인이 다음 바퀴 첫 박에 내려앉을 음(state.land)은 뼈대가 정한 그대로 */
      for (let i = 0; i < played.length; i++) {
        if (played[i].dev !== 'fill') continue;
        let j = i; while (j + 1 < played.length && played[j + 1].dev === 'fill' && played[j + 1].fillId === played[i].fillId) j++;
        const i0 = i, R = played.slice(i, j + 1), m = R.length, tgtBeat = R[0].devTgt, tm = R[0].fillTm, fk = R[0].fillN;
        i = j;
        if (m < 3 || tm == null || tgtBeat == null || R.some((n) => n.alt || n.vari) || rP(keyOf(R[0].beat), 151) >= RUN_SC_P) continue;
        const A0 = played[i0 - 1], A = A0 && near1(A0.beat, R[0].beat) && !R[0].phStart ? A0 : null;
        const tri = Math.abs(R[0].devLen - 1 / 3) < 1e-6, pos = [];
        if (!tri && T <= FILL_16) {
          R.forEach((n) => { if (n.beat < tgtBeat - 2 - 1e-9) pos.push({ beat: n.beat, len: n.devLen }); });
          for (let bt = Math.max(Math.round(R[0].beat), tgtBeat - 2); bt < tgtBeat - 1e-9; bt++) [0, 0.25, 0.5, 0.75].forEach((f) => pos.push({ beat: bt + f, len: 0.25 }));
        } else R.forEach((n) => pos.push({ beat: n.beat, len: n.devLen }));
        const N = pos.length, cs = tri ? 3 : 4, Lf = pos.map((x) => ladOf(x.beat)), dd0 = sgn(tm - R[m - 1].midi) || 1;
        let best = null;
        (fk === 'turn' ? [dd0, -dd0] : [dd0]).forEach((dd) => {
          const X = pos.map((_, q) => { const fromEnd = N - 1 - q, g = Math.floor(fromEnd / cs); return offS(Lf[q], tm, -dd * (g + (fromEnd % cs) + 1)); });
          if (X.some((x, q) => x == null || x < CT_LO - 2 || x > CT_HI + 3 || (q && x === X[q - 1]))) return;
          const c = A ? Math.abs(X[0] - A.midi) + (X[0] === A.midi ? 4 : 0) : 0;
          if (!best || c < best.c) best = { c, X };
        });
        if (!best) continue;
        const notes = pos.map((x, q) => { const c2 = chordAtBeat(x.beat), mm = best.X[q], t = c2.cell.chord.tones.find((y) => y.pc === mod(mm, 12)); return Object.assign({ tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x.beat / 4), beat: x.beat, midi: mm, degree: t ? t.degree : '', chord: c2.cell.chord, own: c2.at, devLen: x.len, dev: 'fill', fillN: fk, sxf: x.len === 0.25, fillId: R[0].fillId, devTgt: tgtBeat, fillTm: tm, len: x.len, end0: x.beat + x.len, pred: mm, srun: true, phStart: q === 0 && !!R[0].phStart }, t ? {} : { pass: true, passKind: 'run' }); });
        played.splice(i0, m, ...notes);
        i = i0 + notes.length - 1;
      }
    }
    /* 3화음 칸의 닻 사이는 스케일 걸음 (12-20, 사용자: "1 5 6 4 만들어놓은거로 듣고있거든? / 이런 스트레이트, 3화음에서는 코드톤 아르페지오 / 코드톤 훑는게 상당히 유치해보인다 /
     *    재즈에서는 그래도 세컨더리도미넌트가 색을 다양하게 해줘서 좋은데 / 특히 이렇게 다이아 토닉 내에서 조질때는 / 코드톤은 단순히 라인만들기 길게연주하기 이런수준으로만 만들고 사이음이나 이런거로 채워야지 맞겠어")
     *  [사이 음]을 켜면 3화음 칸에서 닻(코드톤) 사이를 메우던 코드톤 길(연주자가 코드톤 밖 음을 친 칸 · 반쯤 메운 칸)을 키 안 스케일 걸음으로: 앞 닻에서 한 걸음 나가 다음 닻에 한 걸음으로 든다.
     *  걸음은 스케일 한 칸(가끔 두 칸), 같은 음 잇따름 없이, 방향 바꿈 · 뜀이 적은 길. 줄을 바꾸는 거라 토큰은 안 쓴다. 닻 · 리듬은 그대로. 4화음 칸은 그대로 */
    if (pentL) {
      const fillN = (n) => n.code >= 8 && !n.rep && !n.dev && !n.devTarget && !n.ten && !n.orn && !n.pass && !n.pent && !n.fillN && !n.six && !n.tri3 && n.chord.tones.length === 3;
      for (let i = 0; i < played.length; i++) {
        if (!fillN(played[i])) continue;
        let j = i;
        while (j + 1 < played.length && fillN(played[j + 1]) && near1(played[j].beat, played[j + 1].beat) && !played[j + 1].phStart) j++; // 문장(설계도)을 넘지 않게
        const A = played[i - 1], B = played[j + 1], run = played.slice(i, j + 1);
        i = j;
        if (!A || !B || !near1(A.beat, run[0].beat) || !near1(run[run.length - 1].beat, B.beat) || run.length > 7 || run[0].phStart || B.phStart) continue;
        const sc = scaleAt(run[0].beat), S = [];
        for (let x = CT_LO - 5; x <= CT_HI + 5; x++) if (sc.includes(mod(x, 12))) S.push(x);
        const idx = (m) => S.reduce((bi, x, k) => (Math.abs(x - m) < Math.abs(S[bi] - m) ? k : bi), 0);
        const iA = idx(A.midi), iB = idx(B.midi), k = run.length;
        let best = null;
        const dfs = (path, cost) => {
          if (best && cost >= best.cost) return;
          const last = path.length ? path[path.length - 1] : iA;
          if (path.length === k) {
            const toB = Math.abs(iB - last);
            if (toB < 1 || toB > 2 || S[last] === B.midi) return;
            const c = cost + (toB === 2 ? 2 : 0);
            if (!best || c < best.cost) best = { cost: c, path: path.slice() };
            return;
          }
          for (const st of [1, -1, 2, -2]) {
            const nx = last + st;
            if (nx < 0 || nx >= S.length || S[nx] === (path.length ? S[last] : A.midi)) continue;
            const prevSt = path.length ? last - (path.length > 1 ? path[path.length - 2] : iA) : 0;
            const rn = run[path.length], c = (Math.abs(st) === 2 ? 1 : 0) + (prevSt && Math.sign(prevSt) !== Math.sign(st) ? 1 : 0) + (S[nx] < CT_LO - 2 || S[nx] > CT_HI + 2 ? 3 : 0) + (simple && (onBeat(rn.beat) || rn.len >= 0.5) && !isCore(S[nx], rn.chord) ? 1.5 : 0); // 단순한 곡: 박 위 · 긴 음은 기둥(솔라도레) 먼저
            path.push(nx); dfs(path, cost + c); path.pop();
          }
        };
        dfs([], 0);
        if (!best) continue;
        run.forEach((n, q) => { n.midi = S[best.path[q]]; n.walk = true; n.degree = ''; n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat); });
      }
    }
    /* 닻 사이는 스케일 걸음 — 4화음 칸에서도 ([연주], 12-23 밤, 사용자: "굳이 치기 어려운 코드톤사다리를 막 갖다 붙히는것보다는 실제연주처럼 사이음으로 그 사이들을 채우고 코드톤 플러스는 없어도 되겠다"):
     *  [연주]를 켜도 사이 칸의 대부분은 코드톤 길로 남아 있었다 — 연주자가 코드톤 밖 음을 친 칸(마디당 1.6) 가운데 '연주자의 꼴'(걸어서 다음 음에 드는 지나가는 음 · 이웃음 · 접근음)로 채워지는 건 0.35,
     *  박 위 텐션이 0.55, 나머지는 벗어나는 음 · 뛰는 음 · 문장 끝이거나 리듬을 다시 세우며 꼴이 흐려진 칸. 그래서 줄의 82%가 코드톤 · 1 ~ 2반음 걸음 39% (실제 57%).
     *  남은 사이 칸(타겟음 아님 · 텐션 · 접근음 · 사이 음이 안 가져간 칸 · 우리가 메운 칸)이 앞뒤 음 사이에 붙어 있으면 그 칸 스케일의 걸음으로 잇는다: 앞 음에서 한 걸음씩(가끔 3도), 뒤 음에 한 걸음으로 든다.
     *  꺾임 · 3도는 덜, 정박의 코드톤 밖 음은 WALK_ONB만큼 덜 (7도 화음은 박 위에서 달라붙게). 걸어서 못 닿을 만큼 멀면(점수가 WALK_MAX를 넘으면) 코드톤 길 그대로 — 가까우면 스케일, 멀면 아르페지오.
     *  타겟음(rep)은 안 건드린다. 3화음 칸은 위(12-20)에서 */
    if (pass && !calm && walk && WALK_ALL) {
      const fillW = (n) => n.code >= 8 && !n.rep && !n.dev && !n.devTarget && !n.ten && !n.orn && !n.pass && !n.pent && !n.walk && !n.fillN && !n.six && !n.tri3 && !n.vari && !n.alt && n.chord.tones.length >= 4;
      const ctAt = (n, x) => n.chord.tones.some((t) => t.pc === mod(x, 12));
      for (let i = 0; i < played.length; i++) {
        if (!fillW(played[i])) continue;
        let j = i;
        while (j + 1 < played.length && fillW(played[j + 1]) && near1(played[j].beat, played[j + 1].beat) && !played[j + 1].phStart) j++;
        let A = played[i - 1], B = played[j + 1], run = played.slice(i, j + 1);
        i = j;
        if (!A || run[0].phStart || !near1(A.beat, run[0].beat)) { A = run[0]; run = run.slice(1); } // 문장을 여는 칸 · 앞이 빈 칸: 그 첫 음(코드톤)은 그대로 두고 거기서부터 걷는다
        if (run.length && (!B || B.phStart || !near1(run[run.length - 1].beat, B.beat))) { B = run[run.length - 1]; run = run.slice(0, -1); } // 문장을 닫는 칸 · 뒤가 빈 칸: 끝 음(코드톤)은 그대로 두고 거기로 걸어 든다
        const k = run.length;
        if (!k || k > 7 || !A || !B) continue;
        const L = run.map((n) => ladOf(n.beat));
        let best = null;
        const dfs = (path, cost) => {
          if (best && cost >= best.cost) return;
          const cur = path.length ? path[path.length - 1] : A.midi;
          if (path.length === k) {
            const d = Math.abs(B.midi - cur);
            if (d < 1 || d > 4) return;
            const c = cost + (d > 2 ? 2 + (ctAt(run[k - 1], cur) ? 0 : 1) : 0); // 뒤 음에는 한 걸음으로 (3도로 들 땐 코드톤에서)
            if (!best || c < best.cost) best = { cost: c, path: path.slice() };
            return;
          }
          const rn = run[path.length], prev = path.length ? cur - (path.length > 1 ? path[path.length - 2] : A.midi) : 0;
          for (const r of [1, -1, 2, -2]) {
            const x = offS(L[path.length], cur, r);
            if (x == null || x === cur || Math.abs(x - cur) > 4) continue;
            const c = (Math.abs(r) === 2 ? 1 : 0) + (prev && sgn(prev) !== sgn(x - cur) ? 1 : 0) + (x < CT_LO - 2 || x > CT_HI + 2 ? 3 : 0) + (onBeat(rn.beat) && !ctAt(rn, x) ? WALK_ONB : 0);
            path.push(x); dfs(path, cost + c); path.pop();
          }
        };
        dfs([], 0);
        if (!best || best.cost > WALK_MAX0 + WALK_MAXK * (k - 1)) continue; // 멀면 코드톤 길 그대로
        run.forEach((n, q) => { const x = best.path[q], t = n.chord.tones.find((y) => y.pc === mod(x, 12)); if (x !== n.midi) { n.midi = x; n.degree = t ? t.degree : ''; n.len = Math.max(1 / tpb, cutStrict(n, n.end0) - n.beat); } n.walk = true; });
      }
    }
    /* 버려졌던 지나가는 음 되살리기 ([연주], 12-23 밤. 단계를 만든 뒤 사용자와: [연주]의 1 ~ 2반음 걸음 51 ↔ 실제 57%의 까닭은 음 수 — 우리 5.4 ↔ 실제 6.1음/마디.
     *  빌린 마디의 리듬을 8분 칸에 다시 세울 때 한 칸에 겹친 음은 하나만 남긴다 (12-19 "16분음표야 32분음표야?" 뒤). 스윙 ♩130에서 마디당 0.9음이 그렇게 빠지고, 그 가운데 깨끗한 16분 짝
     *  (정박 + e · 뒷박 + a · 앞 박의 늦은 a + 정박)이 0.6음 — 연주자가 걸어가던 칸이 없어져 우리 줄은 그 사이를 3도로 건넌다.
     *  사용자 (그대로): "아마 저번 잼 파트너가 망한(?)이유가 딱 여기갈림길이었던것 같은데 / 지금도 사실 코드톤을 쪼개면(?) 사이를 채워넣으면 연주가 되고 / 그걸 조금 더 잘개 쪼개서 사이를 채워넣을 수 있으면 연주가 되는점에서는 /
     *    애초에 지금 정도로 사이채워넣는것도 잘했는데 더 잘게 쪼개는 도구를 장착한다고 또 망할것같지는 않을것 같기도하고...!" → "그래 일단 찬성하고" → "좋아 제대로 시작!"
     *  [연주]에서만, 그 16분 자리(resAt)에 음 하나를 되돌린다 — 새 자리를 지어내지 않고 연주자가 음을 쳤던 자리에만. "음을 더하지 않는다"(12-19 밤 양념을 위한 뼈대)는 [연주]에 한해 여기서 푼다:
     *  그때는 층을 꺼도 코드톤 줄이 그대로여야 해서 음 수를 묶었지만, 지금은 타겟음만 지키면 되고 그 사이는 전부 [연주]의 일.
     *  - 자리: 그 박이 8분 칸이고 · 달리는 음(꾸밈 줄 · 필인) 곁이 아니고 · 앞뒤 음이 반 박 남짓 안 (뒤 음이 바로 다음 16분 자리가 아니면 끌게 되니 코드톤으로만) · 같은 문장 안 · 한 박에 셋까지 (사용자가 정한 것: 16분 넷은 16분 줄만)
     *  - 높이: 앞뒤 음 사이를 걸음으로 잇는 그 칸 스케일 음 (지나가는 음 · 이웃음). 앞뒤가 온음이면 그 사이 반음, 뒤 음이 코드톤이면 반음 아래 접근도. 3도로 건널 땐 코드톤끼리만. 점수가 RES_MAX를 넘으면 안 넣는다
     *  - 몫: RES_P × 빠르기 (RES_T0 아래는 다, RES_T1에서 0 — 빠른 곡은 덜). 스윙에서는 늦춘 8분 뒷박에 맞춰 비례로 놓는다 (wp: 정박 + e + 뒷박이 셋잇단처럼)
     *  타겟음 · 뼈대의 음은 하나도 안 바뀐다 (앞 음의 길이만 줄어든다). 주사위는 [연주]의 것 (자리마다) */
    if (pass && !calm && RES_P > 0 && T < RES_T1) {
      const tf = T <= RES_T0 ? 1 : (RES_T1 - T) / (RES_T1 - RES_T0), seen = new Set();
      const st2 = (a2, b2, ca, cb) => { const d = Math.abs(b2 - a2); return !d ? 99 : d <= 2 ? 0 : d <= 4 ? (ca && cb ? 0.6 : 2) : 99; };
      resAt.forEach((ra) => {
        const x = ra.beat, kx = keyOf(x), bt = Math.floor(x + 1e-9);
        if (ra.used || seen.has(kx) || x < 0 || x >= NB) return;
        seen.add(kx);
        if (rP(kx, 171) >= RES_P * tf || gridAt(bt).length !== 2) return;
        const qi = played.findIndex((n) => n.beat > x - 0.2);
        if (qi <= 0) return;
        const Q = played[qi], P = played[qi - 1];
        if (Q.beat - x < 0.24 || Q.beat - x > 0.76 || x - P.beat < 0.24 || x - P.beat > 0.76) return; // 앞뒤 음이 반 박 남짓 안
        const far = Q.beat - x > 0.26; // 뒤 음이 바로 다음 16분 자리가 아니면 그 음을 끌게 되니 코드톤으로만
        if (far && feel === 'straight') return; // 스트레이트에서는 바로 이어질 때만 (16분 하나가 혼자 튀면 절어 들린다 — 스윙은 그 자리가 셋잇단처럼 놓여서 괜찮다)
        if (Q.phStart || P.phEnd || P.dev || Q.dev || P.res || P.orn || P.pass || P.pent || Q.orn || Q.midi == null || P.midi == null) return; // 앞 음이 다음 음으로 풀리는 접근음 · 지나가는 음이면 그 사이에 끼우지 않는다 · 접근음 바로 앞에도 (뛰어 와서 붙는 꼴이 흐려진다)
        if (played.filter((n) => Math.floor(n.beat + 1e-9) === bt).length >= 3) return; // 한 박에 셋까지
        const ch = chordAtBeat(x), tones = ch.cell.chord.tones, sc = scaleAt(x), isC = (m) => tones.some((t) => t.pc === mod(m, 12)), cP = isCt(P), cQ = isCt(Q), dPQ = Q.midi - P.midi;
        let best = null;
        for (let m = Math.min(P.midi, Q.midi) - 4; m <= Math.max(P.midi, Q.midi) + 4; m++) {
          if (m < CT_LO - 2 || m > CT_HI + 2 || m === P.midi || m === Q.midi) continue;
          const chrom = !sc.includes(mod(m, 12));
          if (chrom && !(cQ && (Math.abs(dPQ) === 2 ? m === P.midi + sgn(dPQ) : m === Q.midi - 1))) continue; // 스케일 밖 음은 온음 사이의 반음 · 코드톤으로 드는 반음 아래 접근만
          const cm = isC(m);
          if (far && !cm) continue;
          let c = st2(P.midi, m, cP, cm) + st2(m, Q.midi, cm, cQ);
          if (c >= 99) continue;
          c += (sgn(m - P.midi) !== sgn(Q.midi - m) ? 0.6 : 0) + (chrom ? 0.4 : 0) + (ra.ct && !cm ? 0.5 : 0) + 0.3 * rP(kx, 173 + (m - P.midi + 12));
          if (!best || c < best.c) best = { c, m };
        }
        if (!best || best.c > RES_MAX) return;
        const t = tones.find((y) => y.pc === mod(best.m, 12));
        P.len = Math.min(P.len, x - P.beat);
        played.splice(qi, 0, Object.assign({ tick: 0, dur: 3, code: 8, iv: 0, b: Math.floor(x / 4), beat: x, midi: best.m, degree: t ? t.degree : '', chord: ch.cell.chord, own: ch.at, len: Q.beat - x, end0: Q.beat, pred: best.m, added: true, res: true }, feel !== 'straight' ? { wp: true } : {}, t ? {} : { pass: true, passKind: 'res' }));
      });
    }
    if (simple) played.forEach((n, i) => { if (n.code >= 8 && !n.walk && !n.pass && !n.pent && !n.orn && onBeat(n.beat)) toCore(n, i); }); // 걸음이 안 된 박 위 메움 음도 기둥으로
    /* 문장 끝은 1도로 (12-20, 사용자: "또 펜타규칙이나 이런데에서는 1도음으로 자주 돌아와서 마무리 하거든? / 뚝뚝 끊기는 문장을 마무리하는게 좀 있어야겠다"):
     *  단순한 곡 · [사이 음]: 3화음 칸에서 문장 끝음(뒤가 한 박 넘게 빔)을 키의 1도로, 앞 음에서 가까운 옥타브로 (5도 안 · 같은 음 잇따름 없이). 그 코드에 1도가 있으면 HOME_IN, 없으면 HOME_OUT.
     *  끝음은 적어도 한 박 반까지 끈다 (다음 음 · 1도가 없는 다음 코드 앞에서 놓는다) */
    /* 문장 끝맺음 (12-20 오후, 사용자: "한음 오래끌기, 문장 끝맺음짓기 이런걸 좀 더 강화해야겠다" → "2번이 좀 맞는방향같아"):
     *  1도로 끝나는 문장 끝음은 엇박이면 CAD_BEAT로 바로 뒤 정박에 앉히고 (같은 코드 칸 안에서, 뒤에 두 박 넘게 빌 때), 앞 한두 음을 키 스케일로 내려오게 (2-1 · 3-2-1, CAD_STEP),
     *  끝음은 END_LEN박까지 끌되 뒤에 한 박은 쉰다 (자리가 좁으면 반 박 쉬고 한 박 반). 연주자를 고를 때도 토닉 마디(I · vi · iii)에서 쉬는 끊음을 먼저 (RUN_HOME) */
    if (simple) { // [연주]: 뼈대에서 1도로 맺은 문장 끝 앞을 2-1 · 3-2-1로 내려오게 · 뼈대에서 못 맺은 끝(코드에 1도가 없는 자리)은 타겟음이 아닐 때만 1도로 (12-23 밤: 타겟음은 세 단계가 같게)
      const tonic = tonicPc;
      const plain = (x) => x && !(x.rep && CORE_REP) && !x.dev && !x.devTarget && !x.fillN && !x.ten && !x.res && x.chord.tones.length === 3;
      played.forEach((n, i) => {
        const nx = played[i + 1], pv = played[i - 1];
        if (n.dev || n.devTarget || n.fillN || n.res || n.chord.tones.length !== 3) return;
        if (usePlan ? !n.phEnd : nx && nx.beat - (n.beat + n.len) < 1 - 1e-9) return; // 문장 끝만
        const end = nx ? nx.beat : bars.length * 4 + 1; // 바퀴 끝 음은 바퀴 끝까지 끌 수 있게
        const skel = !!n.home; // 뼈대에서 이미 1도로 맺었다 (끄는 길이 · 정박에 앉히기까지)
        if (!skel) {
          if (n.homeP) return;
          const hasT = n.chord.tones.some((t) => t.pc === tonic);
          if (usePlan && HOME_SKEL && (hasT || (n.rep && CORE_REP))) return; // 코드에 1도가 있는 자리는 뼈대가 정했고, 타겟음은 안 옮긴다
          if (rP(keyOf(n.beat), 91) >= (hasT ? HOME_IN : HOME_OUT)) return;
          let best = null;
          for (let x = n.midi - 7; x <= n.midi + 7; x++) { if (mod(x, 12) !== tonic || (pv && pv.midi === x) || x < CT_LO - 2 || x > CT_HI + 2) continue; const c = Math.abs(x - (pv ? pv.midi : n.midi)); if (!best || c < best.c) best = { x, c }; }
          if (!best || (pv && near1(pv.beat, n.beat) && Math.abs(best.x - pv.midi) > 7)) return;
          n.midi = best.x; n.degree = '';
          if (usePlan && nx && nx.beat - n.beat < 1 - 1e-9) { n.homeP = true; return; } // 설계도의 숨이 짧은 문장 끝: 음만 1도로 (끄는 길이 · 뒤 쉼 · 내려오기는 숨이 한 박 넘을 때)
          n.home = true;
          // 엇박 끝음은 정박에
          const up = Math.ceil(n.beat - 1e-9);
          if (!onBeat(n.beat) && !n.ant && up - n.beat <= 0.5 + 1e-9 && end - up >= 2 && up < bars.length * 4 && chordAtBeat(up) === chordAtBeat(n.beat) && rP(keyOf(n.beat), 95) < CAD_BEAT) {
            if (pv && Math.abs(pv.beat + pv.len - n.beat) < 1e-6) pv.len = Math.max(pv.len, cutStrict(pv, up) - pv.beat);
            n.beat = up; n.b = Math.floor(up / 4); n.sat = true;
          }
        }
        // 앞 한두 음을 스케일로 내려오게 (타겟음은 그대로 둔다)
        if (rP(keyOf(n.beat), 97) < CAD_STEP && plain(pv) && n.beat - pv.beat <= 1.5 + 1e-9 && !pv.home) {
          const sc = scaleAt(pv.beat), above = (m) => { for (let x = m + 1; x <= m + 4; x++) if (sc.includes(mod(x, 12)) && KS0.includes(mod(x, 12))) return x; return null; };
          const s1 = above(n.midi), s2 = s1 != null ? above(s1) : null, p2 = played[i - 2];
          const two = s2 != null && plain(p2) && pv.beat - p2.beat <= 1 + 1e-9 && !p2.home && rP(keyOf(pv.beat), 98) < 0.5;
          const seq = two ? [s2, s1] : [s1], ps = two ? [p2, pv] : [pv], before = played[i - 1 - ps.length];
          const okJoin = !before || !near1(before.beat, ps[0].beat) || (Math.abs(before.midi - seq[0]) <= 9 && before.midi !== seq[0]);
          if (s1 != null && seq.every((m) => m <= CT_HI + 2) && okJoin) ps.forEach((p, k) => { p.midi = seq[k]; p.cad = true; p.degree = ''; p.pass = p.orn = p.pent = p.walk = p.core = false; p.len = Math.max(1 / tpb, Math.min(p.len, n.beat - p.beat)); });
        }
        if (skel) return;
        const room = end - n.beat, want = Math.min(END_LEN, Math.max(room - 1, Math.min(room - 0.5, 1.5))); // 뒤에 한 박은 쉰다 (좁으면 반 박까지 줄이고 끝음을 한 박 반)
        if (usePlan && n.len > room - 0.5) n.len = Math.max(1 / tpb, room - 0.5); // 설계도의 숨이 짧아도 끝맺는 1도 뒤엔 반 박은 쉰다
        if (want > n.len) n.len = Math.max(n.len, cutStrict(n, n.beat + want) - n.beat);
      });
    }
    /* [블루노트] · [모달 인터체인지] 키 밖 색 (12-20 오후, 처음엔 [변주] 하나 → 사용자: "모달인터체인지 버튼 얼터드 버튼 따로 만들어서 써보고 반영하든말든 해보자 / 변주는 지금으로써는 블루노트 정도니까 블루노트라고 바꿔줘" → b3 · b5는 [블루노트], b6 · b7은 [모달 인터체인지]; 사용자: "모달인터체인지를 좀 이렇게 생각하고있어 / 오히려 재즈처럼 코드진행이 세컨더리도 많고 왔다갔다하면 코드톤에 붙어 연주해도 다채로운데 /
     *    이런 1564연주같은거 … 키가 하나인걸 오히려 다양하게 하려고 색을 넣는생각인거지" · "블루노트하나는 넣어야하나" → "이건 버튼 하나 새로넣어야할것같아 변주? 우주?" → "키밖색을 설계해서 일단 만들어줘"):
     *  키 밖 코드가 적은 곡(SIMPLE_NONDIA 아래)에서만. 색은 늘 다음 음으로 풀려 들어가는 자리에, 짧게 (스트레이트 16분 · 스윙 셋잇단 8분):
     *   b3 → 3 (메이저 키, 키의 3도가 코드톤일 때 그 앞을 반음 아래에서) · b5 (4 ↔ 5 사이를 지나감, 메이저 · 마이너 키) ·
     *   b6 → 5 (IV에서 I로 넘어갈 때, 마이너 iv의 색) · b7 → 6 (I 위에서 1 → 6이나 7 → 6으로 내려갈 때, 믹솔리디안 색).
     *  자리마다 VAR_P, 색 사이는 VAR_GAP박 넘게 (문장에 하나쯤). 훑는 박 · 필인 · 시퀀스에는 안 넣는다. 재즈 곡은 그대로
     *  12-21 밤 (사용자: "블루노트 끄니까 열심히치네" → "비활성화가 아니라 토큰을 안주면 되는거 아닌가?" → "시작!"): 곡 전체로 켜고 끄지 않고 자리마다 자격을 보고 토큰을 준다.
     *   자격: 3화음 칸이고 앞뒤 한 마디 안의 코드가 다 키 안 (7화음 · 세컨더리가 많은 곡은 저절로 토큰 0) · 블루스 결(I · IV · V 도미넌트 7이 박의 BLUES_MIN 넘게)이면 그 도미넌트 칸에서도 [블루노트].
     *   색 하나 = 색 토큰 하나 (따로 차오르는 통, 아래 spendC). 토큰이 없으면 그 자리는 그냥 지나간다 */
    if ((blue || mi) && key && KEYSC && !(bpmS > 190)) { // 빠르기 문턱은 곡의 빠르기로 (더블타임이면 엔진은 두 배라, 엔진 빠르기로 재면 ♩98 ~ 112 곡에서 두 단추가 조용히 죽었다: 12-24 검토)
      const T = key.mode === 'minor' ? mod(key.pc, 12) : keyMaj, major = key.mode !== 'minor';
      const deg = (m) => mod(m - T, 12), rootDeg = (x) => mod(x.chord.rootPc - T, 12);
      const isMaj = (x) => x.chord.tones.length === 3 && x.chord.tones.some((t) => mod(t.pc - x.chord.rootPc, 12) === 4);
      const diaCell = (c) => c.chord.tones.every((t) => KEYSC.includes(t.pc));
      const regionDia = (beat) => starts.every((x) => x.at >= beat + 4 * U || x.at + x.cell.beats <= beat - 4 * U || diaCell(x.cell)); // 앞뒤 한 마디 안의 코드가 다 키 안 (더블타임: 곡의 한 마디)
      const bluesy = beatsOf((c) => famOf(c.chord) === 'd' && [0, 5, 7].includes(mod(c.chord.rootPc - T, 12))) > BLUES_MIN;
      /* 판이 색을 짰으면(colorPlan) 그 칸에서만 — 자격 · 주사위 · 토큰은 판이 이미 봤다 (panColors). 안 받았으면 예전대로 여기서 본다 */
      const openAt = (x, grp) => { const s2 = chordAtBeat(x.own != null ? x.own : x.beat); return !!(s2 && s2.cell && colorPlan[s2.cell.slot] === grp); }, slotOf = (x) => { const s2 = chordAtBeat(x.own != null ? x.own : x.beat); return s2 && s2.cell ? s2.cell.slot : null; };
      const slotAt = (beat) => { const s2 = chordAtBeat(beat); return s2 && s2.cell ? s2.cell.slot : null; }; // 길게 끈 음의 꼬리에 붙는 색이 다음 칸으로 넘어가면 안 넣는다 (판이 연 칸 안에서만 울리게)
      const okTriad0 = (x) => x.chord.tones.length === 3 && regionDia(x.beat), okBlue0 = (x) => okTriad0(x) || (bluesy && famOf(x.chord) === 'd' && [0, 5, 7].includes(rootDeg(x)));
      const okTriad = (x) => (colorPlan ? openAt(x, 'mi') : okTriad0(x)), okBlue = (x) => (colorPlan ? openAt(x, 'blue') : okBlue0(x));
      const free = (x) => x && !x.dev && !x.devTarget && !x.fillN && !x.six && !x.tri3 && !x.pseq && !x.vari;
      const fastAt = (beat) => { const t = Math.floor(beat + 1e-9); return t >= 0 && t < NB && (fastB[t] || (t > 0 && fastB[t - 1])); };
      const gl = feel === 'swing' ? 1 / 3 : bpm > 190 ? 0.5 : 0.25; // 색 음 하나의 길이. 더블타임으로 엔진이 190을 넘으면 곡의 32분(70ms쯤)이 되니 곡의 16분으로
      const cands = [];
      played.forEach((n, i) => {
        if (!free(n) || fastAt(n.beat)) return;
        const nx0 = played[i + 1], nx = nx0 && !nx0.phStart ? nx0 : null, tight = nx && Math.abs(nx.beat - (n.beat + n.len)) < 0.05 && free(nx); // 색은 문장(설계도) 안에서만 풀림
        if (blue && okBlue(n) && major && deg(n.midi) === 4 && n.chord.tones.some((t) => t.pc === mod(T + 4, 12)) && n.len >= 2 * gl) cands.push({ at: n.beat, kind: 'b3', n, head: true, midi: n.midi - 1 });
        if (blue && okBlue(n) && tight && n.len >= 2 * gl && ((deg(n.midi) === 7 && nx.midi === n.midi - 2) || (deg(n.midi) === 5 && nx.midi === n.midi + 2))) cands.push({ at: n.beat + n.len - gl, kind: 'b5', n, midi: (n.midi + nx.midi) / 2 });
        if (mi && okTriad(n) && major && tight && rootDeg(n) === 5 && isMaj(n) && deg(n.midi) === 9 && nx.midi === n.midi - 2) { // IV 위에서 3도(키의 6) → 5로 내려갈 때 그 3도를 b6으로 (마이너 iv)
          if (n.code >= 8 || !onBeat(n.beat)) cands.push({ at: n.beat, kind: 'b6', n, whole: true, midi: n.midi - 1 });
          else if (n.len >= 2 * gl) cands.push({ at: n.beat + n.len - gl, kind: 'b6', n, midi: n.midi - 1 });
        }
        if (mi && okTriad(n) && major && nx && free(nx) && nx.beat - (n.beat + n.len) < 0.5 && rootDeg(n) === 5 && isMaj(n) && rootDeg(nx) === 0 && isMaj(nx) && deg(nx.midi) === 7 && n.midi !== nx.midi + 1 && Math.abs(n.midi - nx.midi - 1) <= 7) {
          if (n.len <= 0.5 + 1e-9 && (n.code >= 8 || !onBeat(n.beat))) cands.push({ at: n.beat, kind: 'b6', n, whole: true, midi: nx.midi + 1 });
          else if (n.len >= 0.75) cands.push({ at: n.beat + n.len - Math.min(0.5, n.len / 2), kind: 'b6', n, midi: nx.midi + 1, tl: Math.min(0.5, n.len / 2) });
        }
        if (mi && okTriad(n) && major && tight && rootDeg(n) === 0 && isMaj(n) && deg(nx.midi) === 9) {
          if (deg(n.midi) === 11 && nx.midi === n.midi - 2 && (n.code >= 8 || !onBeat(n.beat))) cands.push({ at: n.beat, kind: 'b7', n, whole: true, midi: n.midi - 1 });
          else if (deg(n.midi) === 0 && nx.midi === n.midi - 3 && n.len >= 2 * gl) cands.push({ at: n.beat + n.len - gl, kind: 'b7', n, midi: n.midi - 2 });
        }
      });
      cands.sort((a, b2) => a.at - b2.at);
      const KINDS = ['b3', 'b5', 'b6', 'b7'], used = new Set(), adds = [];
      const ons = new Set(played.map((x) => Math.round(x.beat * 12)));
      const fill4 = (t) => { const b0 = Math.floor(t + 1e-9), k = Math.round((t - b0) * 12); return k % 3 === 0 && [0, 3, 6, 9].every((x) => x === k || ons.has(b0 * 12 + x)); }; // 이 자리에 음이 생기면 그 박이 16분 넷으로 꽉 찬다
      let last = -99;
      cands.forEach((c) => {
        if (used.has(c.n) || c.at - last < VAR_GAP) return;
        if (colorPlan ? fastAt(c.at) || (c.at > c.n.beat + 1e-9 && slotAt(c.at) !== slotOf(c.n)) : rP(keyOf(c.at), 101 + KINDS.indexOf(c.kind)) >= VAR_P) return; // 판이 연 칸이면 주사위 없이 (색 사이 VAR_GAP박은 그대로)
        if (c.midi < CT_LO - 3 || c.midi > CT_HI + 3) return;
        const newOn = c.whole ? null : c.head ? c.n.beat + (c.tl || gl) : c.n.beat + c.n.len - (c.tl || gl);
        if (newOn != null && fill4(newOn)) return; // 쪼개서 한 박에 16분 넷이 되면 안 넣는다 (12-22: 넣으면 뒤의 '16분 넷 안 채움'이 다른 음을 빼서, 색을 켜고 끌 때 치는 자리가 달라졌다)
        if (!colorPlan && !spendC([c.at])) return; // 색 하나 = 색 토큰 하나 (12-21 밤) · 판이 짰으면 판이 이미 셈
        used.add(c.n); last = c.at;
        const base = { vari: true, variKind: c.kind, degree: '', code: 8, cad: false, home: false, orn: false, pass: false, pent: false, walk: false, core: false, ten: false, ant: false };
        if (c.whole) { Object.assign(c.n, base, { midi: c.midi }); return; }
        const L = c.tl || gl;
        if (c.head) { adds.push(Object.assign({}, c.n, base, { beat: c.n.beat, len: L, midi: c.midi, b: Math.floor(c.n.beat / 4 + 1e-9), phEnd: false })); c.n.phStart = false; c.n.beat += L; c.n.len -= L; c.n.b = Math.floor(c.n.beat / 4 + 1e-9); ons.add(Math.round(c.n.beat * 12)); }
        else { const at = c.n.beat + c.n.len - L; adds.push(Object.assign({}, c.n, base, { beat: at, len: L, midi: c.midi, b: Math.floor(at / 4 + 1e-9), phStart: false })); c.n.phEnd = false; c.n.len -= L; ons.add(Math.round(at * 12)); }
      });
      if (adds.length) { played.push(...adds); played.sort((a, b2) => a.beat - b2.beat); }
    }
    /* [얼터드] (12-20 오후, 사용자: "변주에 얼터드 넣어볼까?" → "모달인터체인지 버튼 얼터드 버튼 따로 만들어서 써보고 반영하든말든 해보자")
     *  첫판(연주자가 얼터드를 친 자리만)은 "별로 잘 티가안나는데" → 2판(V7 → I 칸을 통째로 얼터드 스케일로 · ii부터도)은 "무지막지한 얼터드를 집어넣는데" (사용자가 유튜브와 비교해 듣고, 12-21 밤).
     *  3판 (12-21 밤, 사용자: "그럼 마이너 251에서만 얼터드가 안정적이게 나오게끔만 정리해보자"):
     *   잰 것 — 2판은 흔든 마디 안 음의 50%가 얼터드 · ♭9 · ♭5 되풀이 · ♯9 거의 없음(스케일로 다듬다 ♭9가 됨) · 도미넌트의 42%만.
     *   재즈 책의 마이너로 풀리는 도미넌트 655마디: 76%에 얼터드가 있고 그 마디 음의 35%쯤 (♭9 10 · ♯9 8 · ♭13 11 · ♭5 6%), 마디 안에 고르게.
     *  그래서: 마이너로 풀리는 도미넌트 7 칸에서만 (V7 → i, 세컨더리 V7 → ii · iii · vi도). 메이저로 풀리는 도미넌트 · 앞의 ii는 그대로.
     *   칸마다 ALT_ON만큼 (색 토큰 하나, 몫으로 하나도 못 바꾸면 뒤쪽 5도 · 근음 하나는 바꿈: "늘 조금"). 칸 안에서는 3 · ♭7은 그대로, 연주자가 친 얼터드(♭9 · ♯9 · ♭5 · ♭13)는 [텐션]이 스케일로 다듬었어도 되살리고,
     *   9 → ♭9 · ♯9 (다음 음 쪽) · 13 → ♭13은 늘, 5도 → ♭13(ALT_P5) · ♭5(ALT_P5B), 근음 → 다음 음이 위면 ♯9 · 아래면 ♭9 (ALT_P1). 칸 음의 ALT_DENS까지만.
     *   같은 음 잇따름 · 앞 음에서 5도 넘는 뜀은 안 만든다. 돌아오기(i의 첫 음을 반음 · 온음으로 코드톤)는 그대로. 리듬 · 닻 자리는 그대로, 끄면 원래 음 */
    if (alt) {
      const ALAB = { 1: '♭9', 3: '♯9', 6: '♭5', 8: '♭13' }, COLOR = [1, 3, 6, 8];
      const S2 = startsC.filter((x, k) => k === 0 || x.at > startsC[k - 1].at + 1e-9); // 더블타임: 곡의 칸마다 (갈린 칸은 하나로 — 칸 하나 = 색 토큰 하나)
      for (let k = 0; k < S2.length; k++) {
        const c = S2[k].cell, ch = c.chord, nxC = k + 1 < S2.length ? S2[k + 1].cell.chord : nextFirst;
        if (famOf(ch) !== 'd' || !nxC || mod(nxC.rootPc - ch.rootPc, 12) !== 5 || famOf(nxC) !== 'm') continue; // 마이너로 풀리는 도미넌트만
        if (colorPlan) { if (colorPlan[c.slot] !== 'alt') continue; } // 판이 연 칸에서만 (12-25)
        else { if (rP(keyOf(S2[k].at), 113) >= ALT_ON) continue;
        if (!spendC([S2[k].at], true)) continue; } // 칸 하나 = 색 토큰 하나
        const s0 = S2[k].at, e0 = k + 1 < S2.length ? S2[k + 1].at : bars.length * 4;
        const R = ch.rootPc, idx = [];
        played.forEach((n, i) => { if (n.own >= s0 - 1e-9 && n.own < e0 - 1e-9 && !n.ant) idx.push(i); });
        if (!idx.length) continue;
        const cap = Math.max(1, Math.round(ALT_DENS * idx.length));
        let colored = 0;
        const near = (n, pc, pv, nx) => { let best = null; for (let x = n.midi - 6; x <= n.midi + 6; x++) { if (mod(x, 12) !== pc || (pv && pv.midi === x) || (nx && nx.midi === x) || x < CT_LO - 3 || x > CT_HI + 3) continue; if (pv && near1(pv.beat, n.beat) && Math.abs(x - pv.midi) > 7) continue; if (!best || Math.abs(x - n.midi) < Math.abs(best - n.midi)) best = x; } return best; };
        const paint = (n, m) => { Object.assign(n, { midi: m, alt: true, cad: false, home: false, orn: false, pass: false, pent: false, walk: false, core: false, ten: false, vari: false }); n.degree = ALAB[mod(m - R, 12)] || ''; colored++; };
        idx.forEach((i) => { // 먼저: 연주자가 친 얼터드는 되살리고, 이미 얼터드인 음은 그대로 센다
          const n = played[i], rel = mod(n.midi - R, 12), orig = n.code >= 8 ? mod(n.code - 8, 12) : null;
          if (orig != null && COLOR.includes(orig) && rel !== orig) { const m = near(n, mod(R + orig, 12), played[i - 1], played[i + 1]); if (m != null) { paint(n, m); return; } }
          if (COLOR.includes(rel)) paint(n, n.midi);
        });
        idx.forEach((i) => { // 그다음: 9 · 13은 늘, 5도 · 근음은 몫만큼 (칸 음의 ALT_DENS까지)
          const n = played[i];
          if (n.alt || colored >= cap) return;
          const pv = played[i - 1], nx = played[i + 1], rel = mod(n.midi - R, 12), up = nx ? nx.midi > n.midi : false, d = rP(keyOf(n.beat), 115);
          let to = null;
          if (rel === 2) to = up ? 3 : 1;
          else if (rel === 9) to = 8;
          else if (rel === 7) to = d < ALT_P5 ? 8 : d < ALT_P5 + ALT_P5B ? 6 : null;
          else if (rel === 0) to = d < ALT_P1 ? (up ? 3 : 1) : null;
          if (to == null) return;
          const m = near(n, mod(R + to, 12), pv, nx);
          if (m != null) paint(n, m);
        });
        if (!colored) for (let q = idx.length - 1; q >= 0 && !colored; q--) { // 늘 조금: 하나도 못 바꿨으면 뒤쪽부터 5도 → ♭13 · 근음 → ♭9 하나 (실제: 마이너로 풀리는 도미넌트의 76%에 얼터드)
          const i = idx[q], n = played[i], rel = mod(n.midi - R, 12), to = rel === 7 ? 8 : rel === 0 ? 1 : rel === 2 ? 1 : rel === 9 ? 8 : null;
          if (to == null) continue;
          const m = near(n, mod(R + to, 12), played[i - 1], played[i + 1]);
          if (m != null) paint(n, m);
        }
        if (!colored) continue;
        // 돌아오기: i 칸의 첫 음(한 박 안)을 마지막 음에서 반음(없으면 온음) 거리의 코드톤으로
        const li = idx[idx.length - 1], last = played[li], j = li + 1, r = played[j];
        if (r && Math.abs(r.own - e0) < 1e-9 && r.beat < e0 + 1 + 1e-9 && !r.alt) {
          const tones = nxC.tones.map((t) => t.pc), after = played[j + 1];
          let best = null;
          for (const dd of [-1, 1, -2, 2]) { const x = last.midi + dd; if (tones.includes(mod(x, 12)) && (!after || after.midi !== x)) { best = x; break; } }
          if (best != null && best >= CT_LO - 3 && best <= CT_HI + 3) Object.assign(r, { midi: best, altRes: true, degree: '', cad: false, home: false, orn: false, pass: false, pent: false, walk: false, core: false, ten: false, vari: false });
        }
      }
    }
    /* 약속한 텐션 (12-21, 사용자: "모달인터체인지나, 얼터드가 클릭되어있다면, 해당 라인을 구성할때 백킹에서 임시 텐션을 좀 붙혀서 그때만 텐션코드로 쳤으면 좋겠어 / 솔로와, 반주가 서로가 약속하고 쓰는 텐션과 얼터드인거지"):
     *  이 바퀴에 얼터드 · 모달 인터체인지 음을 친 칸을 적어 두면 컴핑이 그 칸만 그 코드로 친다 (app.js compPath · guideAgree). 칸 번호는 bars의 칸에 붙은 slot.
     *  얼터드: 도미넌트 칸에서 친 얼터드 음 가운데 ♭9 · ♯9는 많이 친 쪽, ♭13이 있으면 같이 (둘 다 없으면 ♭9 · ♭13). ii부터 흔든 칸의 ii는 그대로 둔다.
     *  모달 인터체인지: IV에서 ♭6 → iv (마이너 3화음) · I에서 ♭7 → I7 */
    const colors = {};
    played.forEach((n) => {
      const s = chordAtBeat(n.own != null ? n.own : n.beat), cell = s && s.cell;
      if (!cell || cell.slot == null) return;
      if (n.alt && famOf(cell.chord) === 'd') { const c = (colors[cell.slot] = colors[cell.slot] || {}); c.cnt = c.cnt || {}; const r = mod(n.midi - cell.chord.rootPc, 12); c.cnt[r] = (c.cnt[r] || 0) + 1; }
      if (n.vari && n.variKind === 'b6') (colors[cell.slot] = colors[cell.slot] || {}).q = 'm';
      if (n.vari && n.variKind === 'b7') (colors[cell.slot] = colors[cell.slot] || {}).q = '7';
    });
    Object.values(colors).forEach((c) => {
      if (!c.cnt) return;
      const k = c.cnt, ts = [];
      if (k[1] || k[3]) ts.push((k[1] || 0) >= (k[3] || 0) ? '♭9' : '♯9');
      if (k[8]) ts.push('♭13');
      c.ten = ts.length ? ts : ['♭9', '♭13'];
      delete c.cnt;
    });
    played.forEach((n) => { const g = Math.round(n.beat * 12) / 12; if (Math.abs(g - n.beat) < 1e-6) { n.len -= g - n.beat; n.beat = g; } n.b = Math.max(0, Math.min(bars.length - 1, Math.floor(n.beat / 4 + 1e-9))); });
    { // 한 박에 16분 넷을 다 채우지 않는다 (16분 줄 말고, 사용자가 정한 것: 연주자의 16분 엇박은 한 박에 셋까지). 동기 굴리기 · 소수 다듬기 뒤에 넷이 되면 e(두째 16분)를 빼고 앞 음을 그만큼 끈다 (12-21 밤)
      const byB = new Map();
      played.forEach((n, i) => { if (n.six || n.dev || n.fillN) return; const t = Math.floor(n.beat + 1e-9), k = Math.round((n.beat - t) * 12); if (!byB.has(t)) byB.set(t, new Map()); byB.get(t).set(k, i); });
      const drop = new Set();
      byB.forEach((m) => { if (m.has(0) && m.has(3) && m.has(6) && m.has(9)) { const i = m.get(3), p0 = played[m.get(0)]; drop.add(i); p0.len = Math.max(p0.len, played[m.get(6)].beat - p0.beat); } });
      if (drop.size) { const keep = played.filter((n, i) => !drop.has(i)); played.length = 0; played.push(...keep); }
    } // 떠다니는 소수 오차를 다듬는다 (12-21 밤: 동기 굴리기 뒤 -1.8e-14박에 놓인 음이 앞 마디 끝으로 셌다)
    played.forEach((n) => { out[n.b].push(Object.assign({ at: n.beat - n.b * 4, dur: n.len, midi: n.midi, degree: n.degree, ant: n.ant, scale: null, src: pick[n.b] ? pick[n.b].s : null }, n.alt ? { alt: true } : n.altRes ? { altRes: true } : n.vari ? { vari: true, variKind: n.variKind } : n.cad ? { cad: true } : n.orn ? { orn: true, ornKind: n.ornKind } : n.pass ? { pass: true, passKind: n.passKind } : n.pent ? { pent: true, pentKind: n.pentKind } : n.walk ? { walk: true } : n.home ? { home: true } : n.core ? { core: true } : n.ten ? { ten: true } : n.code < 8 ? {} : { ct: true }, n.six ? { six: true, sx: true } : {}, n.tri3 ? { seq3: true } : {}, n.pseq ? { pentSeq: true } : {}, n.fillN ? Object.assign({ fill: n.fillN }, n.sxf ? { sx: true } : {}) : {}, n.motif ? { motif: n.motif, motifTyp: n.motifTyp, motifVar: n.mvar } : {}, n.phStart ? { ps: true } : {}, n.phEnd ? { pe: true } : {}, n.endTo ? { endTo: true } : {}, n.devPh ? { devPh: n.devPh } : {}, n.srun ? { srun: true } : {}, n.res ? { res: true } : {}, n.wp ? { wp: true } : {}, n.rep ? { tg: true } : {})); }); // ps · pe: 문장 설계도의 문장 첫 음 · 끝 음 · motifVar: 같은 변주의 음끼리 같은 값 · endTo: 문장 끝 음 고르기가 바꾼 음
    out.forEach((ns) => ns.sort((a, b2) => a.at - b2.at));
    if (lastCt) { st.midi = ctLast; st.chord = ctChord; st.tail = ctTail; }
    else if (st.tail != null) st.tail += bars.length * 4;
    st.tie = false;
    st.flow = { lv: flowS.lv.slice(NSB), role: flowS.role.slice(NSB), story: flowS.story.slice(NSB), last: flowS.last }; // 판은 다음 바퀴로 이어서 (더블타임: 곡의 마디로 지은 것 그대로)
    delete st.tok; // 양념 토큰은 걷어냄 (12-23 밤)
    { let bk = st.ctok == null ? COL_CAP : st.ctok; for (let t = 0; t < NB; t++) bk = Math.min(COL_CAP, bk + refC[t]) - (spentC.get(t) || 0); st.ctok = Math.round(bk * 100) / 100; } // 색 토큰은 쓴 만큼 줄여서 넘긴다 (색 층만 달라지고 코드톤 줄 · 다른 양념은 그대로)
    if (phCarry && phCross) phCarry.tpl = phCross.tpl; // 늦게 뽑은 곡선이면 그것으로
    if (usePlan) st.ph = phCarry; else delete st.ph; // 문장 설계도: 바퀴 끝에 걸친 토막을 다음 바퀴로
    st.used = (st.used || []).concat(pick.filter(Boolean).map(usedKey)).slice(-USED_N); // 최근에 빌려 쓴 마디 (판 검수)
    const rhythms = out.map((ns) => Array.from({ length: 8 }, (_, i) => (ns.some((q) => Math.round(q.at * 2) === i) ? 'x' : '.')).join(''));
    return { bars: out, rhythms, state: st, plan: pick, learned: true, centers, colors, mstat, full: fullCnt, calm, flow: { lv: flow.lv.slice(0, bars.length), role: flow.role.slice(0, bars.length), story: flow.story.slice(0, bars.length) } };
  }

  // 곡을 보고 짐작한 스타일 (앱의 스타일 칩이 안 골랐을 때 보여 줄 것): 키 밖 코드가 적고 3화음이 절반 넘으면 팝, 아니면 재즈
  function styleGuess(bars, key) {
    if (!key || !popBook().ok) return 'jazz';
    const km = mod(key.pc + (key.mode === 'minor' ? 3 : 0), 12), KS = [0, 2, 4, 5, 7, 9, 11].map((x) => mod(km + x, 12));
    const share = (f) => bars.reduce((a, bar) => a + bar.cells.reduce((x, c) => x + (f(c) ? c.beats : 0), 0), 0) / Math.max(1, bars.length * 4);
    return share((c) => !c.chord.tones.every((t) => KS.includes(t.pc))) < SIMPLE_NONDIA && share((c) => c.chord.tones.length === 3) > 0.5 ? 'pop' : 'jazz';
  }
  TT.guide = { styleGuess, LO, HI, sparse, planCycle, panFlow, panDouble, setDouble: (k, pAll) => { DT_K = k == null ? 1 : k; DT_ALL = pAll == null ? 0.3 : pAll; }, panForm, formOf, setForm: (up, turn, snap) => { FORM_UP = up == null ? 0.35 : up; FORM_TURN = turn == null ? 0.1 : turn; FORM_SNAP = snap == null ? 0.5 : snap; }, panColors, setPanCol: (k, p, w) => { PAN_COL_K = k == null ? 2 : k; PAN_VAR_P = p == null ? 0.9 : p; PAN_MI_W = w == null ? 0.65 : w; }, judgeCycle, setDt: (plan = true, grid = true, motif = true) => { DT_PLAN = plan !== false; DT_GRID = grid !== false; DT_MOTIF = motif !== false; }, setTplLate: (on) => { TPL_LATE = on !== false; }, setStatic: (f, min) => { STATIC_F = f == null ? 1.5 : f; STATIC_MIN = min == null ? 32 : min; }, setSrc: (pen, free) => { SRC_PEN = pen == null ? 40 : pen; SRC_FREE = free == null ? 0.3 : free; }, setQa: (n) => { QA_REROLL = n; }, setCol: (a, b) => { COL_A = a; COL_B = b; }, setMotifK: (a, b) => { MOTIF_K = [a, b]; }, setImmF: (a) => { IMM_F = a; }, setIdeaW: (w) => { IDEA_W = w; }, setSeam: (k, tol) => { SEAM_K = k; SEAM_TOL = tol; }, setEnd: (on, low = END_LOW, stay = END_STAY) => { END_ON = !!on; END_LOW = low; END_STAY = stay; }, setDev: (on, open = DEV_OPEN, close = DEV_CLOSE, chain = DEV_CHAIN, dir = DEV_DIR, scale = DEV_SCALE) => { DEV_PH = !!on; DEV_OPEN = open; DEV_CLOSE = close; DEV_CHAIN = chain; DEV_DIR = dir; DEV_SCALE = scale; }, setCurve: (w, fcv = FILL_CV, fp = FILL_PRED, ck = CONT_K, on = true) => { CURVE_W = w; FILL_CV = fcv; FILL_PRED = fp; CONT_K = ck; CURVE_ON = !!on; }, setTplH: (on, sig = TPL_SIG, win = TPL_WIN) => { TPL_H = !!on; TPL_SIG = sig; TPL_WIN = win; }, setWalk: (up) => { WALK_UP = up; }, setCalm: (on) => { CALM_ON = !!on; }, setSix16: (on) => { SIX16 = !!on; }, setRes: (p, t0 = RES_T0, t1 = RES_T1, mx = RES_MAX) => { RES_P = p; RES_T0 = t0; RES_T1 = t1; RES_MAX = mx; }, setPop: (skel, rep2 = CORE_REP, move = CORE_MOVE) => { HOME_SKEL = !!skel; CORE_REP = !!rep2; CORE_MOVE = move; }, setApp: (a, b = APP_B, mx = APP_MAX, gap = APP_GAP) => { APP_A = a; APP_B = b; APP_MAX = mx; APP_GAP = gap; }, setWalkAll: (on, onb = WALK_ONB) => { WALK_ALL = !!on; WALK_ONB = onb; }, setRunSc: (p, skip = RUN_SKIP, onb = RUN_ONBEAT, ent = RUN_ENT, lad = RUN_LAD, turn = RUN_TURN, seq = RUN_SEQ) => { RUN_SC_P = p; RUN_SKIP = skip; RUN_ONBEAT = onb; RUN_ENT = ent; RUN_LAD = lad; RUN_TURN = turn; RUN_SEQ = seq; }, setPlan: (on, sil = PLAN_SIL, br = PLAN_BR, bmax = BRIDGE_MAX, bcalm = BRIDGE_CALM, late = TALK_LATE) => { PLAN_ON = !!on; PLAN_SIL = sil; PLAN_BR = br; BRIDGE_MAX = bmax; BRIDGE_CALM = bcalm; TALK_LATE = late; }, setHand: (e, up, dn, same) => { HAND_END = e; HAND_CEN_UP = up; HAND_CEN_DN = dn; SAME_P = same; }, candidates, famOf, funcOf, ctBook, popBook, setStyleW: (n) => { STYLE_W = n; }, setFlowK: (n) => { FLOW_K = n; }, setFlowTol: (n) => { FLOW_TOL = n; }, setRun: (m, l, br, kp, ri = RUN_IN) => { RUN_MAX = m; RUN_LEN = l; RUN_BREATH = br; RUN_KEEP = kp; RUN_IN = ri; }, extendFlow, FLOW_ROLES, FLOW_STORIES };
})(typeof window !== 'undefined' ? window : globalThis);
