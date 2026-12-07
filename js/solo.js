/*
 * solo.js — 솔로 만들기 (작곡의 [솔로 만들기] 탭, docs/solo-maker.md): 목표음과 다음 목표음 사이를 '어떻게' 갈지 경우의 수를 만든다
 *  - 목표음은 사용자가 작곡에서 찍은 것이다 (앱이 고르지 않는다). 여기서는 그 사이를 잇는 방법을 말 세 줄로 나눠 만든다
 *      예비 동작: 길게 끌기 · 쉬었다 들어가기 · 코드톤 훑기 · 스케일로 · 펜타토닉 · 블루스 음계 · 비밥 경과음 · 이웃음 돌기 · 1·2·3·5 · 3·5·7·9 · 앞 잇기 따라
 *      착지: 한 걸음 · 반음 아래 · 반음 위 · 감싸기 · 반음 계단 · 바로
 *      리듬: 8분 · 4분 · 길게+8분 · 점4분+8분 · 숨 쉬고 8분 · 엇박 4분 · 16분 몰아서 · 셋잇단 8분 · 8분+끝 셋잇단 · 4분 셋잇단 (+ 앞당겨 도착)
 *      셋잇단(12-04): 음 길이가 16분 칸의 3분의 1 단위(소수). 모양의 음마다 tri: { s(무리 길이 16분), k(0~2) } 표시 (licks.js 글 형식 '3(음 음 음):길이'와 같은 뜻)
 *  - 잇기 = 목표음 A(그 칸 첫 박)부터 다음 목표음 B 직전까지 [{ midi(쉼표 null), len(16분) }]. A가 첫 음, B는 다음 잇기의 첫 음
 *  - 같은 조합에서도 방향 · 꺾는 자리 · 착지 쪽에 따라 모양이 여럿이다 (덜 뛰고 센 박에 코드톤이 오는 것부터)
 *  - 검사: 지판(E2~G5) 안 · 한 번에 9반음 넘게 뛰지 않음 · 착지는 B로 2반음 안(바로는 7반음 안) · 센 박(칸 안 1·3박)에 스케일 밖 음 없음
 *  - 곡과는 칸 목록으로만 이야기한다: [{ chord, key, start(곡 처음부터 16분), len(16분), target(midi | null), pick({ p, a, r, x, v } | null) }]
 *  - 화면 · 소리 없음 (app.js)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;
  const LO = 40; // 6번줄 개방 E2
  const HI = 79; // 1번줄 15프렛 G5

  // ---------- 어휘 (화면에 이 차례로) ----------
  const PREPS = Object.freeze([
    { id: 'hold', name: '길게 끌기', desc: 'A를 끌다가 착지만 해요' },
    { id: 'rest', name: '쉬었다 들어가기', desc: 'A를 8분음표로 짧게 치고 쉬다가 착지만 해요 (숨 쉬는 자리)' },
    { id: 'arp', name: '코드톤 훑기', desc: '그 순간 코드의 코드톤을 한 칸씩 지나가요' },
    { id: 'scale', name: '스케일로', desc: '코드 스케일을 한 칸씩 지나가요' },
    { id: 'pent', name: '펜타토닉', desc: '그 순간 코드의 펜타토닉을 한 칸씩 지나가요 (장 1·2·3·5·6 · 단 1·♭3·4·5·♭7 · sus 1·2·4·5·♭7)' },
    { id: 'blues', name: '블루스 음계', desc: '그 순간 코드의 블루스 음계를 한 칸씩 지나가요 (마이너 · 도미넌트 1·♭3·4·♭5·5·♭7 · 메이저 1·2·♭3·3·5·6). 1 · 3박에는 스케일 밖 음이 안 와요' },
    { id: 'bebop', name: '비밥 경과음', desc: '스케일에 반음 경과음 하나를 더해 지나가요 (도미넌트 7 · 메이저 ♯5 · 마이너 3): 박마다 코드톤이 오게' },
    { id: 'turn', name: '이웃음 돌기', desc: 'A의 윗음 · A · 반음 아랫음을 돌아요' },
    { id: 'cell', name: '1·2·3·5', desc: '그 코드 근음에서 1 · 9 · 3 · 5 모양 (내려가면 5 · 3 · 9 · 1)' },
    { id: 'up39', name: '3·5·7·9', desc: '그 코드 3도에서 9도까지 아르페지오 (내려가면 9 · 7 · 5 · 3)' },
    { id: 'echo', name: '앞 잇기 따라', desc: '앞 잇기의 예비 동작 모양을 이 목표음에서 다시 해요 (같은 말을 옮기기: 스케일 따라 · 반음 그대로)' },
    { id: 'jazz4', name: '재즈 4음', desc: '실제 재즈 솔로(바이마르 DB)에서 이 코드 종류(도미넌트 7 · 메이저 7 · 마이너 7) 위에 박 머리부터 자주 나온 4음 모양을, A의 도수로 시작하는 것 가운데 많은 것부터 A에서 해요' },
  ]);
  // 안 맞을 때 예비 동작을 바꿔 볼 차례 (움직이는 것부터, 앞 잇기 따라는 빼고)
  const FALLBACK_P = ['scale', 'arp', 'pent', 'bebop', 'turn', 'cell', 'up39', 'blues', 'rest', 'hold'];
  const APPROACHES = Object.freeze([
    { id: 'step', name: '한 걸음', desc: 'B 바로 옆 스케일 음에서 들어가요' },
    { id: 'below', name: '반음 아래', desc: 'B 반음 아래에서 들어가요' },
    { id: 'above', name: '반음 위', desc: 'B 반음 위에서 들어가요' },
    { id: 'enclose', name: '감싸기', desc: 'B 윗음과 반음 아랫음으로 감싸고 들어가요' },
    { id: 'chrom', name: '반음 계단', desc: '반음 2~3개로 미끄러져 들어가요' },
    { id: 'direct', name: '바로', desc: '마지막 음에서 B로 뛰어요 (7반음 안)' },
  ]);
  const RHYTHMS = Object.freeze([
    { id: 'e8', name: '8분음표', unit: 2 },
    { id: 'q4', name: '4분음표', unit: 4 },
    { id: 'h8', name: '길게 + 8분', unit: 2 },
    { id: 'd8', name: '점4분 + 8분', unit: 2 },
    { id: 'br', name: '숨 쉬고 8분', unit: 2 },
    { id: 'sy', name: '엇박 4분', unit: 2 },
    { id: 's16', name: '16분 몰아서', unit: 1 },
    { id: 't8', name: '셋잇단 8분', unit: 4 / 3, tri: 4 },
    { id: 'e8t', name: '8분 + 끝 셋잇단', unit: 2, tri: 4 },
    { id: 'q3', name: '4분 셋잇단', unit: 8 / 3, tri: 8 },
  ]);
  const snap3 = (x) => Math.round(x * 3) / 3; // 셋잇단 자리: 16분 칸의 3분의 1 단위 (정수 자리는 정확히 정수로)
  // 아주 작은 버릇 값 (같은 모양 점수일 때): 실제 솔로에서 새 코드 첫 음으로는 한 걸음이 가장 많았다 (docs/jazz-stats.md)
  const PRIOR_A = { step: 0, below: 0.15, above: 0.25, enclose: 0.4, chrom: 0.6, direct: 0.8 };
  const PRIOR_R = { e8: 0, h8: 0.1, q4: 0.2, d8: 0.25, br: 0.3, sy: 0.3, s16: 0.4, e8t: 0.2, t8: 0.35, q3: 0.35 };
  // 섞기에서 고를 무게 (누를 때만 쓰는 무작위): 비밥 솔로에서 많은 것(8분음표 · 스케일 · 코드톤 · 한 걸음 · 반음 아래 · 감싸기)을 더 자주.
  //  드문 것(16분 몰아서 · 길게 끌기 · 바로)도 나오지만 덜. 앞 잇기 따라는 시퀀스가 되게 꽤 자주
  const W_P = { hold: 0.5, rest: 0.8, arp: 1.3, scale: 1.4, pent: 0.8, blues: 0.6, bebop: 1, turn: 0.8, cell: 0.8, up39: 0.8, echo: 1, jazz4: 0.8 };
  const W_A = { step: 1.4, below: 1.2, above: 1, enclose: 1.2, chrom: 0.8, direct: 0.6 };
  const W_R = { e8: 2, q4: 0.8, h8: 0.8, d8: 0.8, br: 1, sy: 0.6, s16: 0.4, e8t: 0.6, t8: 0.35, q3: 0.3 };
  const weighted = (list, w, rng) => {
    const sum = list.reduce((s, x) => s + w[x.id], 0);
    let r = rng() * sum;
    for (const x of list) { r -= w[x.id]; if (r < 0) return x.id; }
    return list[list.length - 1].id;
  };
  const okPick = (x) => !!x && PREPS.some((p) => p.id === x.p) && APPROACHES.some((a) => a.id === x.a) && RHYTHMS.some((r) => r.id === x.r);
  /* 고정 잇기 (12-04, 클리셰를 솔로 틀 안에): 조합 대신 음을 그대로 { f: [[di|null, len, s?, k?], …], id }
   *  di: A(이 잇기 목표음)에서 반음 거리(쉼표 null) · len: 16분 칸(셋잇단은 3분의 1 칸) · s, k: 셋잇단 무리 길이 · 자리 · id: 내장 라인 id (이름 보이기)
   *  A에서 거리로 적어서 곡을 옮기면(목표음이 옮겨 가면) 같이 옮겨 간다. 첫 음은 A */
  const FIX_MAX = 96;
  function cleanFixed(x) {
    if (!x || !Array.isArray(x.f) || !x.f.length || x.f.length > FIX_MAX) return null;
    const out = [];
    for (const e of x.f) {
      if (!Array.isArray(e) || e.length < 2) return null;
      const di = e[0] == null ? null : Number.isInteger(e[0]) && Math.abs(e[0]) <= 40 ? e[0] : undefined;
      const len = Math.round(Number(e[1]) * 3) / 3;
      if (di === undefined || !(len > 0) || len > 256) return null;
      const one = [di, len];
      if (e.length >= 4 && [4, 8].includes(e[2]) && [0, 1, 2].includes(e[3])) one.push(e[2], e[3]);
      out.push(one);
    }
    if (out[0][0] !== 0) return null;
    const o = { f: out, id: typeof x.id === 'string' && x.id.length <= 60 ? x.id : null };
    if (Number.isInteger(x.n) && x.n >= 0 && x.n < 1000) o.n = x.n; // 라인 안에서 몇 번째 잇기 (0 = 라인 첫 잇기)
    return o;
  }
  /* ---------- 달리기 잇기 (12-07 새 뼈대) ----------
   *  { k: 'run', tl: 목표음 길이(16분: 2 · 4 · 6 · 8), mat: 음 재료(pent · scale · chord · tens), rh: 박자(e8 · t8 · s16), sq: 시퀀스(0 걷기 · 2 · 3 · 4음 묶음), dir: 갔다 오는 쪽(1 위로 먼저 · -1 아래로 먼저) }
   *  목표음 A를 첫 박에 tl만큼 → 남은 시간을 그 박자로 달려 다음 목표음 B 첫 박에 착지. 달리기는 재료 음을 한 칸씩 (시퀀스면 N음 묶음),
   *  B가 재료에 없으면 마지막 음만 반음 · 한 칸으로 들어간다. 음이 남으면 넘어갔다 돌아오고(짝이 안 맞으면 반음 하나), 모자라면 건너뛴다 */
  const RUN_TL = [2, 4, 6, 8];
  const RUN_MAT = ['pent', 'scale', 'chord', 'tens'];
  const RUN_RH = { e8: 2, t8: 4 / 3, s16: 1 };
  const RUN_SQ = [0, 2, 3, 4];
  const RUN_DEFAULT = Object.freeze({ k: 'run', tl: 4, mat: 'pent', rh: 'e8', sq: 0, dir: 1 });
  const RUN_NAMES = {
    tl: { 2: '8분', 4: '4분', 6: '점4분', 8: '2분' },
    mat: { pent: '펜타토닉', scale: '스케일', chord: '코드톤', tens: '코드톤 + 텐션' },
    rh: { e8: '8분', t8: '셋잇단', s16: '16분' },
    sq: { 0: '걷기', 2: '2음 묶음', 3: '3음 묶음', 4: '4음 묶음' },
    dir: { 1: '위로 먼저', '-1': '아래로 먼저' },
  };
  const cleanRun = (x) => ({
    k: 'run', tl: RUN_TL.includes(x.tl) ? x.tl : RUN_DEFAULT.tl, mat: RUN_MAT.includes(x.mat) ? x.mat : RUN_DEFAULT.mat,
    rh: RUN_RH[x.rh] ? x.rh : RUN_DEFAULT.rh, sq: RUN_SQ.includes(x.sq) ? x.sq : 0, dir: x.dir === -1 ? -1 : 1,
  });
  // 재료 음 (그 순간 칸): 텐션은 코드톤 + 스케일 안 텐션(9 · 11 · 13, 어보이드는 빼고)
  const runSet = (c, mat) => (mat === 'pent' ? c.pentPcs : mat === 'scale' ? c.scalePcs : mat === 'chord' ? c.chordPcs
    : [...new Set(c.chordPcs.concat(c.scalePcs.filter((pc) => c.kind[pc] === 'tension')))].sort((p, q) => p - q));
  function resolveRun(g, ctx, p) {
    const S = g.span;
    const u = RUN_RH[p.rh];
    let tl = Math.min(p.tl, S);
    if (p.rh === 't8') tl = Math.ceil(tl / 4) * 4; // 셋잇단은 박 머리에서
    if (tl >= S || S - tl < u * 2) return { option: { events: [{ midi: g.a, len: S }], seq: [], prep: [], prepT: [], score: 0, dir: 0, turn: 0, side: 0, antic: false, how: null, run: true, chrom: [] }, combo: p, count: 1, exact: true };
    const N = Math.round((S - tl) / u);
    const times = Array.from({ length: N }, (_, k) => snap3(tl + k * u));
    const setAt = (t) => runSet(ctx(t), p.mat);
    const A = g.a;
    const B = g.b;
    const tEnd = times[N - 1];
    // 착지 음 Y (달리기의 마지막 음): B가 재료에 있으면 B 옆 재료 음, 없으면 B에서 반음 · 한 칸 안 재료 음, 그것도 없으면 반음 아래
    const lastSet = setAt(tEnd);
    const sideFrom = A <= B ? -1 : 1; // 오는 쪽
    const near = (side) => { for (const d of [1, 2]) { const q = B + side * d; if (lastSet.includes(mod(q, 12))) return q; } return null; };
    let Y = lastSet.includes(mod(B, 12)) ? stepBy(B, sideFrom, lastSet) : near(sideFrom);
    if (Y == null || Math.abs(Y - B) > 4) Y = near(-sideFrom);
    if (Y == null) Y = B - 1;
    // 길: A에서 Y까지 N걸음 (재료 음 한 칸 = 한 걸음). 시퀀스면 묶음 머리(뼈대)를 걷고 묶음 안은 그 쪽으로 한 칸씩
    const k = p.sq || 1;
    const groups = Math.ceil(N / k);
    const dist = (() => { let n = 0; let q = A; const d = Y >= A ? 1 : -1; for (let i = 0; i < 40 && (d > 0 ? q < Y : q > Y); i++) { q = stepBy(q, d, lastSet); n++; } return d * n; })();
    const spineMoves = groups; // 뼈대: A → 묶음 머리들
    const target = dist - (k > 1 ? Math.sign(dist || p.dir) * (k - 1) : 0); // 마지막 묶음이 Y에서 끝나게 뼈대는 그만큼 덜
    const dirs = [];
    const D = Math.abs(target);
    const sd = Math.sign(target) || p.dir;
    if (spineMoves >= D) {
      const extra = spineMoves - D;
      const out = Math.floor(extra / 2);
      const cap = 6;
      const first = p.dir;
      // 넘어갔다 돌아오기 (cap 넘으면 물결): first 쪽으로 먼저
      let left = out;
      const segs = [];
      while (left > 0) { const a2 = Math.min(cap, left); segs.push(a2); left -= a2; }
      if (first === sd || target === 0) {
        for (let i = 0; i < D; i++) dirs.push(sd);
        segs.forEach((a2) => { for (let i = 0; i < a2; i++) dirs.push(first); for (let i = 0; i < a2; i++) dirs.push(-first); });
      } else {
        segs.forEach((a2) => { for (let i = 0; i < a2; i++) dirs.push(first); for (let i = 0; i < a2; i++) dirs.push(-first); });
        for (let i = 0; i < D; i++) dirs.push(sd);
      }
      if (extra % 2 && k === 1) dirs.push(0); // 하나 남음: 반음으로 메운다 (걷기에서만. 묶음이면 마지막 묶음이 맞춘다)
    } else {
      const jump = Math.ceil(D / Math.max(1, spineMoves)); // 모자라면 건너뛰기 (한 번에 여러 칸)
      let left = D;
      for (let i = 0; i < spineMoves; i++) { const m = Math.min(jump, left); dirs.push(sd * m); left -= m; }
    }
    const notes = [];
    const chrom = [];
    let q = A;
    let ti = 0;
    const walk = (from, d, t) => { let x = from; for (let i = 0; i < Math.abs(d); i++) { const nx = stepBy(x, Math.sign(d), setAt(t)); if (nx == null || nx < LO || nx > HI) return null; x = nx; } return x; };
    for (let gI = 0; gI < dirs.length && notes.length < N; gI++) {
      const d = dirs[gI];
      let head;
      if (d === 0) { // 반음 하나: 뼈대를 반음 옮긴다 (다음 걸음에서 스케일로 돌아온다)
        head = q + sd;
        chrom.push(notes.length);
      } else head = walk(q, d, times[Math.min(ti, N - 1)]);
      if (head == null) head = walk(q, -d, times[Math.min(ti, N - 1)]) || q + Math.sign(d || 1);
      q = head;
      const gd = (dirs[gI + 1] != null && dirs[gI + 1] !== 0 ? Math.sign(dirs[gI + 1]) : Math.sign(d) || sd);
      let x = head;
      for (let j = 0; j < k && notes.length < N; j++) {
        if (j > 0) { const nx = walk(x, gd, times[Math.min(ti, N - 1)]); x = nx == null ? x - gd : nx; }
        notes.push(x);
        ti++;
      }
    }
    while (notes.length < N) notes.push(notes.length ? notes[notes.length - 1] : A);
    notes[N - 1] = Y;
    // 마지막 몇 음이 Y에서 멀면 Y 쪽으로 걸어 들어가게 (뛰지 않게)
    for (let i = N - 2; i >= 0 && Math.abs(notes[i] - notes[i + 1]) > 4; i--) {
      const back = stepBy(notes[i + 1], notes[i] > notes[i + 1] ? 1 : -1, setAt(times[i]));
      notes[i] = back == null ? notes[i] : back;
    }
    // 같은 음 되풀이 없게: 뒤에서부터, 겹친 앞 음을 온 쪽으로 한 칸 (착지 음 Y는 그대로). 그래도 겹치면 반음
    for (let pass = 0; pass < 2; pass++) {
      for (let i = N - 2; i >= 0; i--) {
        const before = i ? notes[i - 1] : A;
        if (notes[i] !== notes[i + 1] && notes[i] !== before) continue;
        const nxt = notes[i + 1];
        const away = before >= nxt ? 1 : -1;
        const cands = [stepBy(nxt, away, setAt(times[i])), stepBy(nxt, -away, setAt(times[i])), nxt + away, nxt - away];
        const c = cands.find((m) => m != null && m !== before && m !== nxt && m >= LO && m <= HI);
        if (c != null) notes[i] = c;
      }
    }
    chrom.length = 0;
    notes.forEach((m, i) => { if (i < N - 1 && !setAt(times[i]).includes(mod(m, 12))) chrom.push(i); }); // 재료 밖 음 (짝 맞추는 반음)
    const events = [{ midi: A, len: tl }].concat(notes.map((m, i) => (p.rh === 't8' ? { midi: m, len: u, tri: { s: 4, k: i % 3 } } : { midi: m, len: u })));
    return { option: { events, seq: notes, prep: notes.slice(0, -1), prepT: times.slice(0, -1), score: 0, dir: p.dir, turn: 0, side: 0, antic: false, how: null, run: true, chrom }, combo: p, count: 1, exact: true };
  }
  const cleanPick = (x) => (x && x.k === 'run' ? cleanRun(x) : x && x.f ? cleanFixed(x) : okPick(x) ? { p: x.p, a: x.a, r: x.r, x: x.x ? 1 : 0, v: Number.isInteger(x.v) && x.v >= 0 ? x.v : 0 } : null);

  // ---------- 칸 준비: 코드톤 · 스케일 음 · 펜타토닉 · 비밥 음 · 음마다 종류 (chord · tension · scale · out) ----------
  const semisOf = (chord) => chord.tones.map((t) => mod(t.pc - chord.rootPc, 12));
  // 그 코드의 펜타토닉: 장 1 2 3 5 6 · 단 1 ♭3 4 5 ♭7 · sus 1 2 4 5 ♭7 · dim7은 코드톤 넷. 스케일(키를 따라 굽은)에 없는 음은 옆 후보로
  function pentOf(chord, scalePcs) {
    const r = chord.rootPc;
    const has = semisOf(chord);
    const ok = (x) => has.includes(x) || scalePcs.includes(mod(r + x, 12));
    const fifth = [7, 6, 8].find((x) => has.includes(x)) ?? 7;
    let want;
    if (has.includes(4)) want = [0, [2, 3, 1], 4, fifth, [9, 10]];
    else if (has.includes(3) && has.includes(6) && has.includes(9)) want = [0, 3, 6, 9];
    else if (has.includes(3)) want = [0, 3, [5], fifth, [10, 9, 11]];
    else want = [0, [2], 5, fifth, [10, 9]];
    const out = [];
    want.forEach((w) => { const x = (Array.isArray(w) ? w : [w]).find(ok); if (x != null && !out.includes(mod(r + x, 12))) out.push(mod(r + x, 12)); });
    return out.sort((a, b) => a - b);
  }
  // 비밥 스케일: 스케일 + 반음 경과음 하나 (도미넌트 ♭7–1 사이 7 · 메이저 5–6 사이 ♯5 · m7♭5 · dim ♭5–♭6 사이 5 · 마이너 ♭3–4 사이 3)
  function bebopOf(chord, scalePcs) {
    const has = semisOf(chord);
    const pass = has.includes(4) && has.includes(10) ? 11 : has.includes(4) ? 8 : has.includes(3) && has.includes(6) ? 7 : has.includes(3) ? 4 : null;
    const pcs = scalePcs.slice();
    if (pass != null && !pcs.includes(mod(chord.rootPc + pass, 12))) pcs.push(mod(chord.rootPc + pass, 12));
    return pcs.sort((a, b) => a - b);
  }
  // 재즈 4음 (12-04): 코드 종류 → jazzstats.js의 4음 모양 묶음 (도미넌트 7 · 메이저 7(6) · 마이너 7). 없으면 null
  const cellFam = (chord) => { const h = semisOf(chord); return h.includes(4) && h.includes(10) ? 'dom' : h.includes(4) && (h.includes(11) || h.includes(9)) ? 'maj' : h.includes(3) && h.includes(10) && h.includes(7) ? 'min7' : null; };
  const CELL_DEG = {
    dom: ['R', '♭9', '9', '♯9', '3', '11', '♯11', '5', '♭13', '13', '♭7', '7'],
    maj: ['R', '♭9', '9', '♭3', '3', '11', '♯11', '5', '♭13', '6', '♭7', '7'],
    min7: ['R', '♭9', '9', '♭3', '3', '11', '♭5', '5', '♭13', '13', '♭7', '7'],
  };
  // 4음 모양 글: '3 ↓9 ↓R ↓♭7' (첫 음 도수 + 걸음 방향과 도수)
  function cellLabel(fam, s0, ds) {
    let p = s0;
    const out = [CELL_DEG[fam][p]];
    ds.forEach((d) => { p = mod(p + d, 12); out.push((d > 0 ? '↑' : '↓') + CELL_DEG[fam][p]); });
    return out.join(' ');
  }
  const cellsOf = (chord, s0) => { const fam = cellFam(chord); const c = fam && TT.jazzStats && TT.jazzStats.cells ? TT.jazzStats.cells[fam] : null; return c ? { fam, n: c.n, list: c.byFirst[s0] || [] } : null; };
  // 블루스 음계: 마이너 · 도미넌트 · 그 밖은 근음의 1 ♭3 4 ♭5 5 ♭7 · 메이저(♭7 없는 장3화음)는 1 2 ♭3 3 5 6
  const majorBlues = (chord) => { const has = semisOf(chord); return has.includes(4) && !has.includes(10); };
  function bluesOf(chord) {
    return (majorBlues(chord) ? [0, 2, 3, 4, 7, 9] : [0, 3, 5, 6, 7, 10]).map((x) => mod(chord.rootPc + x, 12)).sort((a, b) => a - b);
  }
  function prepSlots(slots) {
    return slots.map((s) => {
      const kind = [];
      for (let pc = 0; pc < 12; pc++) kind.push(TH().toneOf(s.chord, pc, s.key).kind);
      const chordPcs = s.chord.tones.map((t) => t.pc);
      const scalePcs = [];
      for (let pc = 0; pc < 12; pc++) if (kind[pc] !== 'out') scalePcs.push(pc);
      return Object.assign({}, s, { kind, chordPcs, scalePcs, pentPcs: pentOf(s.chord, scalePcs), bebopPcs: bebopOf(s.chord, scalePcs), bluesPcs: bluesOf(s.chord) });
    });
  }
  // 잇기 안의 시각 t(잇기 처음부터 16분) → 그 순간의 칸 (곡 끝을 넘으면 처음으로). 16분마다 한 번만 만들어 둔다 (고치지 말 것)
  function ctxFor(ps, total, start) {
    const memo = new Array(total);
    return (t) => {
      const abs = mod(start + t, total);
      let o = memo[abs];
      if (!o) {
        let i = ps.length - 1;
        while (i > 0 && ps[i].start > abs) i--;
        o = memo[abs] = Object.assign({ abs, rel: abs - ps[i].start }, ps[i]);
      }
      return o;
    };
  }
  // p에서 dir 쪽으로 가장 가까운, pcs에 든 음
  function stepBy(p, dir, pcs) {
    for (let d = 1; d <= 12; d++) { const q = p + dir * d; if (pcs.includes(mod(q, 12))) return q; }
    return null;
  }
  // p → q가 스케일(pcs)로 몇 칸인가: { s: 칸 수(부호는 방향), c: 남은 반음 } (q가 스케일 밖이면 그 앞 스케일 음까지 칸 수 + 반음)
  function scaleSteps(p, q, pcs) {
    if (q === p) return { s: 0, c: 0 };
    const dir = q > p ? 1 : -1;
    let s = 0;
    let cur = p;
    for (let guard = 0; guard < 24; guard++) {
      const nx = stepBy(cur, dir, pcs);
      if (nx == null || (nx - q) * dir > 0) return { s: s * dir, c: q - cur };
      s++;
      cur = nx;
      if (nx === q) return { s: s * dir, c: 0 };
    }
    return null;
  }
  function applySteps(p, st, pcs) {
    let cur = p;
    for (let i = 0; i < Math.abs(st.s); i++) { cur = stepBy(cur, Math.sign(st.s), pcs); if (cur == null) return null; }
    return cur + st.c;
  }

  // ---------- 리듬 틀: 잇기 길이 S → { a: A 길이, items: [{ len, rest, antic }] } (안 되면 null) ----------
  //  m: 착지 음 수 (길게 끌기는 착지 음만 끝에 놓는다), x: 앞당겨 도착 (마지막 8분이 B, 다음 잇기 A에 붙임줄)
  const rep = (n, len) => Array.from({ length: Math.max(0, n) }, () => ({ len }));
  function frame(rid, S, hold, m, x) {
    const R = RHYTHMS.find((r) => r.id === rid);
    if (!R || !(S >= 4) || S % 2) return null;
    if (R.tri) { // 셋잇단: 무리는 박 머리에서 시작해 박(4분 셋잇단은 두 박) 안에서 끝난다. 길게 끌기 · 쉬었다 들어가기 · 앞당겨 도착과는 섞지 않는다
      if (hold || x) return null;
      const sp = R.tri;
      const part = sp / 3;
      if (rid === 'e8t') { // 8분음표들 + 마지막 박을 셋잇단으로 (셋잇단으로 감싸며 착지)
        if (S < 8 || S % 4) return null;
        const items = rep((S - 6) / 2, 2);
        for (let k = 0; k < 3; k++) items.push({ len: part, tri: { s: sp, k } });
        return { a: 2, items };
      }
      if (S % sp) return null;
      const items = [];
      for (let k = 1; k < (S / sp) * 3; k++) items.push({ len: part, tri: { s: sp, k: k % 3 } });
      return { a: part, aTri: { s: sp, k: 0 }, items };
    }
    let a;
    let items;
    if (hold) {
      if (x && R.unit === 4) return null; // 4분음표 착지에 앞당겨 도착을 붙이면 착지 음이 엇박으로 밀려 센 박을 지나 울린다
      const tail = m * R.unit + (x ? 2 : 0);
      a = S - tail;
      if (a < 2) return null;
      items = rep(m, R.unit);
      if (x) items.push({ len: 2, antic: true });
      return { a, items };
    }
    if (rid === 'e8') { a = 2; items = rep((S - 2) / 2, 2); }
    else if (rid === 'q4') { if (S < 8 || S % 4) return null; a = 4; items = rep((S - 4) / 4, 4); }
    else if (rid === 'h8') { if (S < 8 || S % 4) return null; a = S / 2; items = rep(S / 4, 2); }
    else if (rid === 'd8') { if (S % 8) return null; a = 6; items = [{ len: 2 }]; for (let sum = 8; sum < S; sum += 8) items.push({ len: 6 }, { len: 2 }); }
    else if (rid === 'br') { if (S < 8) return null; a = 4; items = [{ len: 2, rest: true }].concat(rep((S - 6) / 2, 2)); }
    else if (rid === 'sy') { if (S < 8 || S % 4) return null; a = 2; items = rep((S - 4) / 4, 4).concat([{ len: 2 }]); }
    else if (rid === 's16') { if (S < 8) return null; a = S - 4; items = rep(4, 1); }
    else return null;
    if (x) {
      const last = items[items.length - 1];
      if (!last || last.len !== 2 || last.rest) return null;
      last.antic = true;
    }
    return { a, items };
  }
  const approachCount = (aid, n) => (aid === 'direct' ? 0 : aid === 'enclose' ? 2 : aid === 'chrom' ? (n >= 4 ? 3 : 2) : 1);

  // ---------- 착지 음 (B로 들어가는 마지막 음들) ----------
  function approachSeqs(aid, B, times, ctx) {
    const nb = (t, side) => { // B의 위(1) · 아래(-1) 1~2반음 안 스케일 음
      const pcs = ctx(t).scalePcs;
      for (const d of [1, 2]) { const q = B + side * d; if (pcs.includes(mod(q, 12))) return q; }
      return null;
    };
    const out = [];
    if (aid === 'direct') out.push({ seq: [], side: 0 });
    else if (aid === 'step') [1, -1].forEach((side) => { const q = nb(times[0], side); if (q != null) out.push({ seq: [q], side }); });
    else if (aid === 'below') out.push({ seq: [B - 1], side: -1 });
    else if (aid === 'above') out.push({ seq: [B + 1], side: 1 });
    else if (aid === 'enclose') {
      const up = nb(times[0], 1);
      if (up != null) out.push({ seq: [up, B - 1], side: 1 });
      const up2 = nb(times[1], 1);
      if (up2 != null) out.push({ seq: [B - 1, up2], side: -1 });
    } else if (aid === 'chrom') {
      const m = times.length;
      [1, -1].forEach((side) => out.push({ seq: Array.from({ length: m }, (_, i) => B + side * (m - i)), side }));
    }
    return out;
  }

  // ---------- 예비 동작 (A에서 착지 쪽 Y로) ----------
  //  코드톤 · 스케일: dir 쪽으로 out음만큼 나갔다가(예비 동작) 나머지는 Y 쪽으로 한 칸씩 돌아온다. out = k면 끝까지 한 방향
  //  Y 근처(2반음 안)에 너무 일찍 닿으면 남은 음의 절반만큼(5음까지) Y 반대쪽으로 한 번 더 나갔다 온다 (물결: 두 음 왔다 갔다 하지 않게. 긴 잇기는 물결이 여러 번)
  //  win: [낮은 끝, 높은 끝] 두 목표음 둘레. 나가다가 둘레 끝에 닿으면 거기서 돌아선다 (긴 잇기에서도 둘레 안에서 물결)
  function homeward(A, times, setAt, dir, out, Y, startAt = 0, start = A, win = null) {
    const seq = [];
    let p = start;
    let d = dir;
    let exc = out;
    for (let i = startAt; i < times.length; i++) {
      const rem = times.length - i;
      if (exc > 0) exc--;
      else {
        const dist = Y - p;
        if (Math.abs(dist) <= 2 && rem > 2) { d = dist >= 0 ? -1 : 1; exc = Math.min(5, Math.ceil(rem / 2) - 1); }
        else d = dist > 0 ? 1 : dist < 0 ? -1 : -d;
      }
      let q = stepBy(p, d, setAt(times[i]));
      if (q != null && win && (q < win[0] || q > win[1])) { d = -d; exc = 0; q = stepBy(p, d, setAt(times[i])); }
      if (q == null) return null;
      if (rem === 1 && q === Y) { const q2 = stepBy(q, d, setAt(times[i])); if (q2 != null) q = q2; } // 마지막 음이 착지 첫 음과 같으면 한 칸 지나서 (같은 음 되풀이 없게)
      seq.push(q);
      p = q;
    }
    return seq;
  }
  //  펜타토닉 · 블루스 음계 · 비밥 경과음도 같은 방법으로 (지나가는 음 모음만 다르다)
  //  1·2·3·5 · 3·5·7·9: 그 코드에서 모양을 되풀이한다 (A가 모양의 첫 음이면 A를 첫 음으로 치고 그다음부터)
  //  앞 잇기 따라: 앞 잇기 예비 동작의 걸음을 이 A에서 (스케일 따라: 스케일 칸 수 · 반음 그대로: 반음 수). 남는 음은 스케일로 착지 쪽
  function prepSeqs(pid, A, times, ctx, Y, g, win = null) {
    const k = times.length;
    const out = [];
    const scaleAt = (t) => ctx(t).scalePcs;
    // 블루스 음계 · 비밥 경과음: 센 박(칸 안 1·3박)에서는 스케일 밖 음(블루 노트 · 경과음)을 건너뛴다 (경과음은 뒷박에)
    const strongSafe = (f) => (t) => { const c = ctx(t); const pcs = f(c); return c.rel % 8 === 0 ? pcs.filter((pc) => c.kind[pc] !== 'out') : pcs; };
    const SETS = { arp: (t) => ctx(t).chordPcs, scale: scaleAt, pent: (t) => ctx(t).pentPcs, blues: strongSafe((c) => c.bluesPcs), bebop: strongSafe((c) => c.bebopPcs) };
    if (SETS[pid]) {
      const setAt = SETS[pid];
      [1, -1].forEach((dir) => {
        for (let o = Math.min(k, 12); o >= 0; o--) { // 한 방향으로 12음 넘게는 두 목표음 둘레(±9반음)를 벗어난다
          const seq = homeward(A, times, setAt, dir, o, Y, 0, A, win);
          if (seq) out.push({ seq, dir, turn: o < k ? (o === 0 ? -1 : o) : 0 }); // turn: 0 한 방향 · n 꺾음 · -1 곧장 착지 쪽으로
        }
      });
    } else if (pid === 'turn') {
      [1, -1].forEach((first) => { // 윗음부터 · 아랫음부터: A 윗음 · A · A 반음 아래 · A 한 번 돌고, 나머지는 스케일로 착지 쪽
        const fig = (t, ph) => (ph === 1 || ph === 3 ? A : ((ph === 0) === (first === 1) ? stepBy(A, 1, scaleAt(t)) : A - 1));
        const n = Math.min(4, k);
        const head = times.slice(0, n).map((t, i) => fig(t, i));
        if (head.some((q) => q == null)) return;
        const tail = k > n ? homeward(A, times, scaleAt, first, 0, Y, n, head[n - 1], win) : [];
        if (tail) out.push({ seq: head.concat(tail), dir: first, turn: 0 });
      });
    } else if (pid === 'cell' || pid === 'up39') {
      const c = ctx(times[0]);
      const r = c.chord.rootPc;
      const sh = shapeOf(c, pid);
      if (!sh) return out;
      const [a, b2, c3, d4] = sh; // 근음에서 반음 수 (9도는 +12)
      // 위로: 1 · 2 · 3 · 4 · 3 · 2 … / 아래로: 4 · 3 · 2 · 1 · 2 · 3 … (1·2·3·5 아래로는 5 · 3 · 9 · 1, 3·5·7·9 아래로는 9 · 7 · 5 · 3)
      const shapes = [[1, [a, b2, c3, d4, c3, b2]], [-1, [d4, c3, b2, a, b2, c3]]];
      // 모양은 그 코드가 울리는 동안만: 잇기 안에서 코드가 바뀌면 거기서부터는 스케일로 착지 쪽
      const end0 = times[0] - c.rel + c.len;
      const n0 = Math.max(1, times.filter((t) => t < end0).length);
      shapes.forEach(([dir, cyc]) => {
        let base = A - mod(A - (r + cyc[0]), 12); // 모양의 첫 음: A 아래 가장 가까운 (6반음 넘게 멀면 위)
        if (A - base > 6) base += 12;
        const off = base === A ? 1 : 0;
        const r0 = base - cyc[0];
        const head = [];
        for (let i = 0; i < n0; i++) head.push(r0 + cyc[(i + off) % 6]);
        const tail = k > n0 ? homeward(A, times, scaleAt, dir, 0, Y, n0, head[n0 - 1], win) : [];
        if (tail) out.push({ seq: head.concat(tail), dir, turn: 0 });
      });
    } else if (pid === 'jazz4') { // A의 도수로 시작하는 4음 모양(많은 것부터): A 다음 세 음은 모양대로, 남는 음은 스케일로 착지 쪽
      const c0 = ctx(0);
      const cs = k && times.slice(0, Math.min(3, k)).every((t) => ctx(t).start === c0.start) ? cellsOf(c0.chord, mod(A - c0.chord.rootPc, 12)) : null;
      if (cs) cs.list.forEach(([ds], rank) => {
        const head = [];
        let p = A;
        for (let q = 0; q < Math.min(3, k); q++) { p += ds[q]; head.push(p); }
        if (!head.length) return;
        const tail = k > head.length ? homeward(A, times, scaleAt, Math.sign(ds[0]) || 1, 0, Y, head.length, head[head.length - 1], win) : [];
        if (tail) out.push({ seq: head.concat(tail), dir: Math.sign(ds[0]) || 1, turn: 0, how: rank, cost: rank * 0.3 });
      });
    } else if (pid === 'echo') {
      const pg = g && g.prev;
      const pv = pg && pg.res && pg.res.option;
      if (!pv || !pv.prep || !pv.prep.length || !k) return out;
      const n = Math.min(k, pv.prep.length);
      const pn = [pg.a].concat(pv.prep);
      const dia = [];
      let p = A;
      for (let i = 1; i <= n; i++) {
        const st = scaleSteps(pn[i - 1], pn[i], pg.ctx(pv.prepT[i - 1]).scalePcs);
        const q = st && applySteps(p, st, scaleAt(times[i - 1]));
        if (q == null) break;
        dia.push(q);
        p = q;
      }
      const exact = pv.prep.slice(0, n).map((q) => q - pg.a + A);
      // 따라 한 모양이 착지에서 멀어지면 앞부분만 따라 하고(3음까지) 나머지는 스케일로 착지 쪽: 덜 따라 할수록 조금 뒤로
      [{ head: dia, how: 'dia' }, { head: exact, how: 'exact' }].forEach(({ head, how }) => {
        for (let nn = head.length; nn >= 1 && nn >= Math.min(head.length, 3); nn--) {
          const h = head.slice(0, nn);
          const tail = k > nn ? homeward(A, times, scaleAt, 1, 0, Y, nn, h[nn - 1], win) : [];
          if (tail) out.push({ seq: h.concat(tail), dir: Math.sign(h[0] - A) || 1, turn: 0, how, cost: (n - nn) * 0.4 + (how === 'exact' ? 0.8 : 0) }); // 반음 그대로는 스케일 밖 음이 생기기 쉬워 스케일 따라 다음에
        }
      });
    }
    return out;
  }
  // 모양 음: 1·2·3·5 → [1, 9, 3, 5] · 3·5·7·9 → [3, 5, 7, 9(+12)] (근음에서 반음 수). 칸 c(코드 · 스케일)마다. 안 되면 null
  //  3도: sus면 4도 · 5도: ♭5 · ♯5도 · 9도: 스케일에 ♭9가 있으면 ♭9 · 7도: 6화음은 6도, 3화음은 스케일의 7도
  function shapeOf(c, pid) {
    const r = c.chord.rootPc;
    const has = semisOf(c.chord);
    const tone = (list, def) => { const x = list.find((y) => has.includes(y)); return x != null ? x : def; };
    const third = tone([4, 3], 5);
    const fifth = tone([7, 6, 8], 7);
    let nine = 2;
    for (const d of [1, 2]) if (c.scalePcs.includes(mod(r + d, 12))) { nine = d; break; }
    if (pid === 'cell') return [0, nine, third, fifth];
    const seventh = tone([10, 11, 9], [11, 10].find((y) => c.scalePcs.includes(mod(r + y, 12))));
    return seventh == null ? null : [third, fifth, seventh, nine + 12];
  }
  // 재즈 4음이 안 되는 까닭 (화면 안내): null이면 된다
  function jazzWhy(g) {
    const c = g && g.ctx ? g.ctx(0) : null;
    if (!c) return '잇기가 없어요';
    const fam = cellFam(c.chord);
    if (!fam) return '재즈 4음 통계는 도미넌트 7 · 메이저 7 · 마이너 7 위에만 있어요';
    if (!TT.jazzStats || !TT.jazzStats.cells) return '재즈 통계를 읽지 못했어요';
    const s0 = mod(g.a - c.chord.rootPc, 12);
    const cs = cellsOf(c.chord, s0);
    if (!cs || !cs.list.length) return `이 목표음(${CELL_DEG[fam][s0]})으로 시작하는 4음 모양은 통계에 거의 없어요 (15번 넘게 나온 것만 써요)`;
    return null;
  }
  // 앞 잇기 따라가 안 되는 까닭 (화면 안내): null이면 된다
  function echoWhy(g) {
    if (!g || !g.prev) return '첫 잇기에는 따라 할 앞 잇기가 없어요';
    const pv = g.prev.res && g.prev.res.option;
    if (!pv) return '앞 잇기를 먼저 골라요';
    if (!pv.prep || !pv.prep.length) return '앞 잇기에 따라 할 예비 동작이 없어요 (길게 끌기 · 쉬었다 들어가기)';
    return null;
  }

  // ---------- 조합 하나의 모양들: 잇기 g({ span, a, b, wrap }) · 칸 ctx · 조합 { p, a, r, x } ----------
  const jumpCost = (d) => { const x = Math.abs(d); return x <= 2 ? 0 : x <= 4 ? 0.3 : x <= 7 ? 1 : 2; };
  // 같은 잇기 · 같은 조합은 한 번만 만든다 (칩 흐리게 · 가까운 조합 찾기 · 고른 것 치기가 같은 목록을 여러 번 묻는다). 목록은 고치지 말 것
  function variants(g, ctx, combo) {
    const memo = ctx === g.ctx ? (g.memo || (g.memo = new Map())) : null;
    const key = `${combo.p}|${combo.a}|${combo.r}|${combo.x ? 1 : 0}`;
    if (memo && memo.has(key)) return memo.get(key);
    const out = makeVariants(g, ctx, combo);
    if (memo) memo.set(key, out);
    return out;
  }
  function makeVariants(g, ctx, combo) {
    const S = g.span;
    const x = !!combo.x && !g.wrap; // 곡 끝을 넘는 잇기는 앞당겨 도착을 하지 않는다
    if (combo.x && g.wrap) return [];
    if (combo.r === 'q3' && mod(g.start, 8) !== 0) return []; // 4분 셋잇단(두 박 무리)은 1 · 3박에서만: 마디 줄을 넘는 무리는 글로 적을 수 없다
    const hold = combo.p === 'hold' || combo.p === 'rest';
    let fr;
    let m;
    if (hold) {
      m = combo.a === 'chrom' || combo.a === 'enclose' ? 2 : combo.a === 'direct' ? 0 : 1;
      fr = frame(combo.r, S, true, m, x);
      if (fr && combo.p === 'rest') { // A는 8분음표, 나머지는 쉼표
        if (fr.a < 4) fr = null;
        else { fr.items.unshift({ len: fr.a - 2, rest: true }); fr.a = 2; }
      }
    } else {
      fr = frame(combo.r, S, false, 0, x);
      if (fr) {
        const n = fr.items.filter((it) => !it.rest && !it.antic).length;
        m = approachCount(combo.a, n);
        if (n - m < 1) fr = null; // 예비 동작이 들어갈 자리가 없다 (길게 끌기와 같은 것)
      }
    }
    if (!fr) return [];
    let t = fr.a;
    const places = fr.items.map((it) => { const p = { t, len: it.len, rest: !!it.rest, antic: !!it.antic, tri: it.tri || null }; t = snap3(t + it.len); return p; });
    const noteAt = places.filter((p) => !p.rest && !p.antic);
    const k = noteAt.length - m;
    const prepT = noteAt.slice(0, k).map((p) => p.t);
    const appT = noteAt.slice(k).map((p) => p.t);
    const A = g.a;
    const B = g.b;
    const Qs = approachSeqs(combo.a, B, appT, ctx);
    const winLo = Math.max(LO, Math.min(A, B) - 9); // 두 목표음에서 9반음 넘게 멀어지지 않는다
    const winHi = Math.min(HI, Math.max(A, B) + 9);
    const seen = new Set();
    const out = [];
    for (const q of Qs) {
      const Y = q.seq.length ? q.seq[0] : B; // 예비 동작이 돌아올 곳
      const Ps = hold ? [{ seq: [], dir: 0, turn: 0 }] : prepSeqs(combo.p, A, prepT, ctx, Y, g, [winLo, winHi]);
      for (const pp of Ps) {
        const seq = pp.seq.concat(q.seq);
        const key = seq.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        // 검사
        const all = [A].concat(seq);
        if (all.some((p) => p < winLo || p > winHi)) continue;
        let ok = true;
        let score = PRIOR_A[combo.a] + PRIOR_R[combo.r] + (x ? 0.15 : 0) + (pp.cost || 0);
        const span = Math.max(...all, B) - Math.min(...all, B);
        if (span > 12) score += (span - 12) * 0.15; // 넓게 오르내리면 조금 뒤로
        if (combo.p !== 'turn') for (let i = 2; i < all.length; i++) if (all[i] === all[i - 2]) score += 0.5; // 같은 두 음 왔다 갔다
        for (let i = 1; i < all.length; i++) {
          const d = all[i] - all[i - 1];
          if (d === 0 || Math.abs(d) > 9) { ok = false; break; }
          score += jumpCost(d);
        }
        if (!ok) continue;
        { // 마지막 음 → B (길게 끌기 · 쉬었다 들어가기 + 바로는 음이 A뿐: A → B로 본다. 앞당겨 도착한 B도 같은 음높이)
          const last = seq.length ? seq[seq.length - 1] : A;
          const dB = Math.abs(B - last);
          if (combo.a === 'direct' ? dB === 0 || dB > 7 : dB > 2 || dB === 0) continue;
          score += jumpCost(B - last);
        }
        for (let i = 1; i < q.seq.length; i++) if (Math.abs(q.seq[i] - q.seq[i - 1]) > 3) ok = false; // 착지 음끼리는 붙어 있어야
        if (!ok) continue;
        if (pp.seq.length && q.seq.length && Math.abs(q.seq[0] - pp.seq[pp.seq.length - 1]) > 4) score += 1.2; // 예비 동작 끝이 착지에서 멀다
        // 센 박(칸 안 1·3박)에는 스케일 밖 음이 없어야: 그 박에 치는 음도, 그 박을 지나 울리는 음도
        //  A는 사용자가 찍은 음이라 검사하지 않는다 (G7의 ♭9처럼 스케일 밖 목표음에서도 잇기가 만들어지게. B도 검사하지 않는다)
        const times = [0].concat(noteAt.map((p) => p.t));
        const lens = [fr.a].concat(noteAt.map((p) => p.len));
        for (let i = 1; i < all.length && ok; i++) {
          const c = ctx(times[i]);
          const pc = mod(all[i], 12);
          const kd = c.kind[pc];
          if (c.rel % 8 === 0) {
            if (kd === 'out') { ok = false; break; }
            score += kd === 'chord' ? -0.5 : kd === 'scale' ? 0.6 : 0;
          } else if (combo.p === 'bebop' && c.rel % 4 === 0) score += kd === 'chord' ? -0.3 : kd === 'out' ? 0.8 : 0; // 비밥: 박마다 코드톤
          for (let u = Math.floor(times[i]) + 1; u < times[i] + lens[i] - 1e-9; u++) { const cu = ctx(u); if (cu.rel % 8 === 0 && cu.kind[pc] === 'out') { ok = false; break; } }
        }
        if (!ok) continue;
        // 스케일 밖 음(경과음 · 블루 노트 · 반음 이웃)은 걸음으로 풀린다: 다음 음이 2반음 안, 또는 감싸기처럼 그다음 음이 반음 안
        //  (블루스 음계의 ♭3은 근음 쪽으로 뛰어도 된다: 블루 노트. 메이저 블루스의 ♭3은 3으로 가야 해서 빼지 않는다)
        const nx = all.concat([B]);
        for (let i = 1; i < all.length; i++) {
          const c = ctx(times[i]);
          const pc = mod(all[i], 12);
          if (c.kind[pc] !== 'out' || Math.abs(nx[i + 1] - all[i]) <= 2 || Math.abs(nx[i + 2] - all[i]) <= 1) continue;
          if (combo.p === 'blues' && i <= pp.seq.length && mod(pc - c.chord.rootPc, 12) === 3 && nx[i + 1] < all[i] && !majorBlues(c.chord)) continue;
          ok = false;
          break;
        }
        if (!ok) continue;
        // 음 목록: A, 그다음 리듬 틀 차례로 (쉼표는 null, 앞당겨 도착은 B)
        const events = [fr.aTri ? { midi: A, len: fr.a, tri: fr.aTri } : { midi: A, len: fr.a }];
        let si = 0;
        places.forEach((p) => {
          if (p.rest) events.push({ midi: null, len: p.len });
          else if (p.antic) events.push({ midi: B, len: p.len, antic: true });
          else events.push(p.tri ? { midi: seq[si++], len: p.len, tri: p.tri } : { midi: seq[si++], len: p.len });
        });
        out.push({ events, seq, prep: pp.seq, prepT, score: Math.round(score * 100) / 100, dir: pp.dir, turn: pp.turn, side: q.side, antic: x, how: pp.how != null ? pp.how : null });
      }
    }
    out.sort((p, q) => p.score - q.score || p.seq.length - q.seq.length);
    return out;
  }

  // 고른 것 → 모양 (안 맞으면 가까운 맞는 조합: 리듬 → 착지 → 예비 동작 차례로 바꿔 본다). { option, combo, exact } 또는 null
  // 고정 잇기 → 모양 하나 (잇기보다 길면 자르고, 짧으면 B까지 쉼표: 라인이 끝나고 다음 목표음까지)
  function resolveFixed(g, p) {
    const events = [];
    let t = 0;
    const fold = (m) => { let q = m; while (q < LO) q += 12; while (q > HI) q -= 12; return q; }; // 지판 밖이면 그 음만 옥타브째
    for (const [di, len, sp, k] of p.f) {
      if (snap3(t + len) > g.span) break;
      const e = { midi: di == null ? null : fold(g.a + di), len };
      if (sp) e.tri = { s: sp, k };
      events.push(e);
      t = snap3(t + len);
    }
    if (!events.length) return null;
    if (t < g.span) events.push({ midi: null, len: snap3(g.span - t) });
    const seq = events.slice(1).filter((e) => e.midi != null).map((e) => e.midi);
    return { option: { events, seq, prep: [], prepT: [], score: 0, dir: 0, turn: 0, side: 0, antic: false, how: null, fixed: true }, combo: p, count: 1, exact: true };
  }
  function resolve(g, ctx, pick) {
    const p = cleanPick(pick);
    if (!p) return null;
    if (p.f) return resolveFixed(g, p);
    if (p.k === 'run') return resolveRun(g, ctx, p);
    const tryCombo = (c) => { const list = variants(g, ctx, c); return list.length ? { option: list[mod(c.v || 0, list.length)], combo: Object.assign({}, c, { v: mod(c.v || 0, list.length) }), count: list.length } : null; };
    const exact = tryCombo(p);
    if (exact) return Object.assign(exact, { exact: true });
    const tries = [];
    RHYTHMS.forEach((r) => tries.push(Object.assign({}, p, { r: r.id, v: 0 }))); // 리듬 (앞당김 그대로)
    tries.push(Object.assign({}, p, { x: 0, v: 0 })); // 앞당김 끄기
    RHYTHMS.forEach((r) => tries.push(Object.assign({}, p, { r: r.id, x: 0, v: 0 }))); // 앞당김 끄고 리듬 (착지는 그대로)
    APPROACHES.forEach((a) => RHYTHMS.forEach((r) => tries.push(Object.assign({}, p, { a: a.id, r: r.id, x: 0, v: 0 }))));
    FALLBACK_P.forEach((pid) => tries.push({ p: pid, a: p.a, r: p.r, x: 0, v: 0 }));
    FALLBACK_P.forEach((pid) => APPROACHES.forEach((a) => RHYTHMS.forEach((r) => tries.push({ p: pid, a: a.id, r: r.id, x: 0, v: 0 }))));
    for (const c of tries) { const res = tryCombo(c); if (res) return Object.assign(res, { exact: false }); }
    return null;
  }
  // 칩마다 이 잇기에 맞는가 (지금 고른 것에서 그 줄만 바꿔서)
  function feasible(g, ctx, base) {
    const b = Object.assign({ p: 'arp', a: 'step', r: 'e8', x: 0 }, base || {});
    const one = (c) => variants(g, ctx, c).length > 0;
    return {
      p: Object.fromEntries(PREPS.map((x) => [x.id, one(Object.assign({}, b, { p: x.id }))])),
      a: Object.fromEntries(APPROACHES.map((x) => [x.id, one(Object.assign({}, b, { a: x.id }))])),
      r: Object.fromEntries(RHYTHMS.map((x) => [x.id, one(Object.assign({}, b, { r: x.id }))])),
      x: one(Object.assign({}, b, { x: 1 })),
    };
  }
  // 섞어서: 이 잇기에 맞는 조합 하나를 아무렇게나 (rng: 0~1)
  //  avoid: 이 조합(들)과 같은 것(예비 동작 · 착지 · 리듬 · 앞당김)은 고르지 않는다 (다시 섞으면 바뀌게)
  function randomPick(g, ctx, rng, avoid = null) {
    const avoids = (Array.isArray(avoid) ? avoid : [avoid]).filter(Boolean);
    const same = (c) => avoids.some((v) => c.p === v.p && c.a === v.a && c.r === v.r && !!c.x === !!v.x);
    for (let i = 0; i < 80; i++) {
      const c = { p: weighted(PREPS, W_P, rng), a: weighted(APPROACHES, W_A, rng), r: weighted(RHYTHMS, W_R, rng), x: rng() < 0.2 ? 1 : 0 };
      if (same(c)) continue;
      const list = variants(g, ctx, c);
      if (list.length) return Object.assign(c, { v: Math.floor(rng() * Math.min(3, list.length)) });
    }
    // 짧은 잇기(맞는 조합이 적다)에서 80번 안에 못 찾았으면: 맞는 조합을 다 모아 그 안에서 무게대로 (한 마디 넘는 잇기는 오래 걸려서 하지 않는다)
    if (g.span > 16) return null;
    const fit = [];
    PREPS.forEach((p) => APPROACHES.forEach((a) => RHYTHMS.forEach((r) => [0, 1].forEach((x) => {
      const c = { p: p.id, a: a.id, r: r.id, x };
      if (same(c)) return;
      const n = variants(g, ctx, c).length;
      if (n) fit.push({ c, n, w: W_P[p.id] * W_A[a.id] * W_R[r.id] * (x ? 0.25 : 1) });
    }))));
    if (!fit.length) return null;
    let left = rng() * fit.reduce((s, y) => s + y.w, 0);
    const hit = fit.find((y) => (left -= y.w) < 0) || fit[fit.length - 1];
    return Object.assign(hit.c, { v: Math.floor(rng() * Math.min(3, hit.n)) });
  }

  // 곡 전체를 섞어서: 앞 잇기부터 차례로 골라서 바로 쳐 본다 (앞 잇기 따라가 새로 고른 앞 잇기를 보게). [{ i, pick }]
  //  only(g): 이 잇기들만 새로 고른다 (빈 잇기만 · 이 잇기만). 나머지는 지금 고른 그대로 쳐 보고 넘어간다(뒤의 앞 잇기 따라가 보게).
  //  새로 고를 때 지금 고른 조합과는 다르게
  function shuffle(slots, rng, only = null) {
    const ps = prepSlots(slots);
    const total = ps.reduce((s2, x) => s2 + x.len, 0);
    const gaps = gapsOf(ps).map((g) => Object.assign(g, { ctx: ctxFor(ps, total, g.start) }));
    const out = [];
    gaps.forEach((g, gi) => {
      g.prev = gi > 0 ? gaps[gi - 1] : null;
      const shown = g.pick ? resolve(g, g.ctx, g.pick) : null; // 지금 들리는 것 (고른 것이 안 맞으면 가까운 조합)
      if (only && !only(g)) { g.res = shown; return; }
      const pick = randomPick(g, g.ctx, rng, [g.pick, shown && shown.combo]);
      g.res = pick ? resolve(g, g.ctx, pick) : null;
      out.push({ i: g.i, pick });
    });
    return out;
  }

  // ---------- 곡 전체 ----------
  // 잇기들: 목표음이 있는 칸 i에서 다음 목표음 칸 j까지 (마지막 → 처음은 곡 끝을 넘는다. 목표음이 하나면 자기 자신까지 한 바퀴)
  function gapsOf(slots) {
    const total = slots.reduce((s, x) => s + x.len, 0);
    const idx = slots.map((s, i) => (s.target != null ? i : -1)).filter((i) => i >= 0);
    return idx.map((i, n) => {
      const wrap = n + 1 >= idx.length;
      const j = idx[(n + 1) % idx.length];
      const start = slots[i].start;
      const end = wrap ? slots[j].start + total : slots[j].start;
      return { i, j, start, span: end - start, a: slots[i].target, b: slots[j].target, wrap, total, pick: cleanPick(slots[i].pick) };
    });
  }
  /* 곡 전체 솔로: { notes: [{ bar, at, len, midi, i, gap }] (곡 처음부터, 4/4 마디), gaps: [{ …잇기, ctx, res(고른 것의 모양) }], total }
   *  고르지 않은 잇기는 A를 B까지 끈다. 앞당겨 도착은 다음 잇기의 A와 붙인다. 곡 끝을 넘는 음은 둘로 나눈다 */
  function build(slots) {
    const ps = prepSlots(slots);
    const total = ps.reduce((s, x) => s + x.len, 0);
    const gaps = gapsOf(ps).map((g) => Object.assign(g, { ctx: ctxFor(ps, total, g.start) }));
    const abs = [];
    let tieNext = false;
    gaps.forEach((g, gi) => {
      g.prev = gi > 0 ? gaps[gi - 1] : null; // 앞 잇기 따라 (첫 잇기는 없다)
      g.res = g.pick ? resolve(g, g.ctx, g.pick) : null;
      const events = g.res ? g.res.option.events : [{ midi: g.a, len: g.span }];
      let t = g.start;
      events.forEach((e, ei) => {
        if (e.midi != null) {
          if (ei === 0 && tieNext && abs.length && !e.tri) abs[abs.length - 1].len += e.len; // 앞 잇기가 앞당겨 쳐 둔 B에 붙임줄 (A가 셋잇단 첫 음이면 다시 친다)
          else abs.push(e.tri ? { t, len: e.len, midi: e.midi, gap: gi, tri: e.tri } : { t, len: e.len, midi: e.midi, gap: gi });
        }
        t = snap3(t + e.len);
      });
      tieNext = !!(g.res && g.res.option.antic);
    });
    // 곡 끝을 넘는 음: 곡 처음으로 (걸치면 둘로)
    const flat = [];
    abs.forEach((n) => {
      const t0 = mod(n.t, total);
      if (t0 + n.len <= total) flat.push(Object.assign({}, n, { t: t0 }));
      else { flat.push(Object.assign({}, n, { t: t0, len: total - t0 })); flat.push(Object.assign({}, n, { t: 0, len: t0 + n.len - total })); }
    });
    flat.sort((p, q) => p.t - q.t);
    const notes = flat.map((n, i) => Object.assign({ bar: Math.floor(n.t / 16), at: snap3(n.t % 16), len: n.len, midi: n.midi, i, gap: n.gap }, n.tri ? { tri: n.tri } : {}));
    return { notes, gaps, total };
  }
  // ---------- 솔로 전체: 큰 틀 (12-04) ----------
  //  사용자: "한 코드씩 누르기보다 큰 와꾸 먼저 짜 주고 세밀 조절" · "몇 마디에 나오는 라인" · "8 · 16 · 32마디 솔로도, 규칙성을 만들어 두고"
  //  길이(진행 몇 바퀴) → 덩어리(형식 A A′ B A″) → 프레이즈(1 · 2 · 4마디: 질문 · 대답 · 마무리) → 잇기마다 조합
  const PLAN_OPTS = { degree: ['g', '3', '7', 'keep'], phrase: [1, 2, 4], density: ['low', 'mid', 'high'], flavor: ['melodic', 'bebop', 'blues', 'mix'], register: ['arc', 'flat'], cliche: ['off', 'some', 'often'] };
  const PLAN_DEFAULT = Object.freeze({ degree: 'g', phrase: 2, density: 'mid', flavor: 'bebop', register: 'arc', cliche: 'some' });
  const CLICHE_P = { off: 0, some: 0.35, often: 0.7 }; // 클리셰를 놓을 수 있는 프레이즈마다 놓을 확률
  const SHAPES = ['up', 'down', 'arch', 'wave'];
  const ENDS = ['breath', 'long', 'go'];
  const NAMES = {
    degree: { g: '가이드톤', 3: '3도', 7: '7도', keep: '내가 찍은 것만' },
    phrase: { 1: '1마디', 2: '2마디', 4: '4마디' },
    density: { low: '여유', mid: '보통', high: '촘촘' },
    flavor: { melodic: '멜로딕', bebop: '비밥', blues: '블루스', mix: '섞어서' },
    register: { arc: '점점 올라가기', flat: '제자리' },
    cliche: { off: '안 넣음', some: '가끔', often: '자주' },
    shape: { up: '위로', down: '아래로', arch: '올라갔다 내려오기', wave: '물결' },
    end: { breath: '숨 쉬고 이어', long: '길게 착지', go: '쉬지 않고 이어' },
    role: { q: '질문', a: '대답', end: '마무리' },
    letter: { A: '말하기', 'A′': '되풀이 · 끝만 바꿈', B: '대비', 'A″': '돌아와 가장 촘촘하게 · 마무리' },
  };
  // 계획 (곡에 저장): { base(진행 한 바퀴 마디 수), degree, phrase, density, flavor, seed, locks: [프레이즈 첫 마디], over: { 첫 마디: { shape, density, flavor, end, copy, fresh } } }
  function cleanPlan(x) {
    if (!x || typeof x !== 'object') return null;
    const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
    const one = (k) => (PLAN_OPTS[k].includes(x[k]) ? x[k] : PLAN_DEFAULT[k]);
    const over = {};
    if (x.over && typeof x.over === 'object') {
      Object.keys(x.over).forEach((k) => {
        const b = int(Number(k), 0, 999);
        const o = x.over[k];
        if (b == null || !o || typeof o !== 'object') return;
        const c = {};
        if (SHAPES.includes(o.shape)) c.shape = o.shape;
        if (PLAN_OPTS.density.includes(o.density)) c.density = o.density;
        if (PLAN_OPTS.flavor.includes(o.flavor)) c.flavor = o.flavor;
        if (ENDS.includes(o.end)) c.end = o.end;
        if (o.copy) c.copy = 1;
        if (o.fresh) c.fresh = 1; // 덩어리 규칙(A′가 A를 되풀이)을 이 프레이즈에서는 끄고 새로
        if (Object.keys(c).length) over[b] = c;
      });
    }
    const locks = Array.isArray(x.locks) ? [...new Set(x.locks.filter((b) => int(b, 0, 999) != null))].sort((p, q) => p - q) : [];
    // home: 솔로 첫 자리 (목표음 겨냥의 바닥, midi). 처음 만들 때 정하고 다시 만들어도 그대로 (누를 때마다 음역이 올라가지 않게)
    // licks: 놓은 클리셰 [{ a: 첫 마디, id: 내장 라인, pin: 세부에서 직접 고른 것(다시 만들어도 그대로) }]
    const licks = Array.isArray(x.licks) ? x.licks.filter((l) => l && int(l.a, 0, 999) != null && typeof l.id === 'string' && l.id.length <= 60)
      .map((l) => (l.pin ? { a: l.a, id: l.id, pin: 1 } : { a: l.a, id: l.id })).sort((p, q) => p.a - q.a).filter((l, i, arr) => !i || arr[i - 1].a !== l.a) : [];
    return { base: int(x.base, 1, 999), degree: one('degree'), phrase: one('phrase'), density: one('density'), flavor: one('flavor'), register: one('register'), cliche: one('cliche'), home: int(x.home, LO, HI), seed: int(x.seed, 1, 2147483646) || 1, locks, over, licks };
  }
  const RISE_PEAK = 9;
  const RISE_END = 3;
  // 목표음 높이 하나: 도수 음(pcs) 가운데 앞 목표음 pm에서 덜 움직이는 것 (같으면 아래로: 가이드톤은 내려가며 풀린다)
  //  aim(겨냥 높이)이 있으면 움직임(반)과 겨냥에서 먼 정도를 같이 본다: 가이드톤 라인이 한 자리를 맴돌지 않고 프레이즈 모양 · 음역 흐름을 따라간다.
  //  7반음 넘게 뛰는 것은 많이 뒤로 (잇기가 그 사이를 이어야 하니까)
  function targetMidi(pcs, pm, aim = null) {
    const am = aim == null ? null : Math.max(LO + 5, Math.min(HI - 5, aim));
    let best = null;
    let bc = Infinity;
    for (let m = pm - 11; m <= pm + 11; m++) {
      if (m < LO || m > HI || !pcs.includes(mod(m, 12))) continue;
      const move = Math.abs(m - pm);
      const c = (am == null ? move : 0.5 * move + (move > 7 ? (move - 7) * 1.5 : 0) + 0.8 * Math.abs(m - am)) + (m > pm ? 0.01 : 0);
      if (c < bc - 1e-9) { bc = c; best = m; }
    }
    return best;
  }
  // 겨냥 높이: 시각 t(곡 처음부터 16분)의 목표음을 솔로 첫 자리(home)에서 몇 반음 위로 겨냥하나
  //  = 음역 흐름(프레이즈마다, registerRise) + 프레이즈 모양(위로 −2 → +2 · 아래로 그 반대 · 올라갔다 내려오기 · 물결: 프레이즈 4분의 1마다 ±1.3)
  const AIM_SHAPE = 4;
  //  → { at(t): 겨냥 높이(반음), twin(t): 되풀이 프레이즈(A′ · A″ 첫 프레이즈 · 앞 프레이즈 따라)면 따라 하는 프레이즈의 같은 자리 시각, 아니면 null }
  //  되풀이 프레이즈는 목표음도 따라 하는 프레이즈의 것을 그대로 쓴다 (같은 말이 같은 음에서 돌아와야 되풀이로 들린다)
  function aimOf(plan, phs, L) {
    const rise = registerRise(plan, phs, L);
    const sets = phs.map((ph) => phraseSet(plan, phs, ph));
    const phAt = (t) => { const bar = Math.floor(t / 16); return phs.findIndex((p) => bar >= p.a && bar <= p.b); };
    const at = (t) => {
      const k = phAt(t);
      if (k < 0) return 0;
      const ph = phs[k];
      const pos = (t - ph.a * 16) / ((ph.b - ph.a + 1) * 16);
      const A = AIM_SHAPE;
      const sh = sets[k].shape;
      const off = sh === 'up' ? -A / 2 + A * pos : sh === 'down' ? A / 2 - A * pos
        : sh === 'arch' ? (pos < 0.5 ? -A / 2 + 2 * A * pos : A / 2 - 2 * A * (pos - 0.5))
          : (Math.floor(pos * 4) % 2 ? -A / 3 : A / 3);
      return rise[k] + off;
    };
    const twin = (t) => {
      const k = phAt(t);
      if (k < 0 || sets[k].copy < 0) return null;
      return t + (phs[sets[k].copy].a - phs[k].a) * 16;
    };
    return { at, twin };
  }
  // 음역 흐름: 프레이즈마다 목표음 가운데가 솔로 첫 자리에서 몇 반음 위인가 (프레이즈 차례로)
  //  쌓아 올리기: 솔로의 70%쯤(B · A″ 첫머리)에서 가장 높게(+9) 올라갔다가 끝에서 +3으로 내려온다 (8마디보다 짧으면 제자리)
  //  제자리: 모두 0 (겨냥은 그래도 처음 자리 둘레 + 프레이즈 모양이라 한쪽으로 흘러가지 않는다)
  function registerRise(plan, phs, L) {
    return phs.map((ph) => {
      if (!plan || plan.register !== 'arc' || !(L >= 8)) return 0;
      const x = (ph.a + ph.b + 1) / 2 / L;
      return Math.round(x <= 0.7 ? RISE_PEAK * (x / 0.7) : RISE_PEAK - (RISE_PEAK - RISE_END) * ((x - 0.7) / 0.3));
    });
  }
  // 덩어리(형식): 길이 L마디, 진행 한 바퀴 B0마디 → [{ a, b, letter }] (마디 번호, b까지)
  //  진행이 8마디 이상이면 한 바퀴가 한 덩어리, 짧으면 8마디 안쪽으로 진행 몇 바퀴씩. 덩어리가 하나뿐이면 그 안을 나눈다
  //  (32: 8마디씩 A A′ B A″ · 24: A A′ B · 16: 8+8 · 12 블루스: 4+4+4 말하기 · 되풀이 · 대답 · 8: 4+4)
  const LETTERS = ['A', 'A′', 'B', 'A″'];
  function formOf(L, B0) {
    if (!(L > 0)) return [];
    const base = B0 > 0 && L % B0 === 0 ? B0 : L;
    const k = L / base;
    let U = base;
    if (base < 8) for (let m = 1; m <= k; m++) if (k % m === 0 && base * m <= 8) U = base * m;
    const parts = [];
    if (U === L) {
      const split = { 32: [8, 4], 24: [8, 3], 16: [8, 2], 12: [4, 3], 8: [4, 2] }[L];
      if (split) for (let s = 0; s < split[1]; s++) parts.push(split[0]);
      else parts.push(L);
    } else for (let s = 0; s < L / U; s++) parts.push(U);
    let a = 0;
    return parts.map((len, s) => { const sec = { a, b: a + len - 1, letter: parts.length === 1 ? 'A' : LETTERS[s % 4] }; a += len; return sec; });
  }
  // 프레이즈: 덩어리마다 P마디씩 (끝은 짧을 수 있다) → [{ a, b, sec, letter, k, n, role, idx }] (role: 질문 q · 대답 a · 덩어리 끝 마무리 end)
  function phrasesOf(L, B0, P) {
    const out = [];
    formOf(L, B0).forEach((sec, si) => {
      const len = sec.b - sec.a + 1;
      const p = Math.max(1, Math.min(P, len));
      const n = Math.ceil(len / p);
      for (let k = 0; k < n; k++) {
        const a = sec.a + k * p;
        out.push({ a, b: Math.min(sec.b, a + p - 1), sec: si, letter: sec.letter, k, n, role: k === n - 1 ? 'end' : k % 2 === 0 ? 'q' : 'a', idx: out.length });
      }
    });
    return out;
  }
  // 프레이즈마다 쓰는 설정: 덩어리 글자에 따라 (B는 색 · 밀도 대비, A″ 가운데는 가장 촘촘하게) + 사용자가 그 프레이즈에서 바꾼 것
  //  copy: 따라 할 프레이즈 번호 (A′는 끝 프레이즈만 빼고 A를, A″는 첫 프레이즈만 A를: 같은 말이 돌아온다. [앞 프레이즈 따라]는 바로 앞을)
  const CONTRAST = { melodic: 'bebop', bebop: 'melodic', blues: 'bebop', mix: 'mix' };
  const DENS_UP = { low: 'mid', mid: 'high', high: 'high' };
  function phraseSet(plan, phs, ph) {
    const o = (plan.over && plan.over[ph.a]) || {};
    let flavor = plan.flavor;
    let density = plan.density;
    if (ph.letter === 'B') { flavor = CONTRAST[flavor]; density = DENS_UP[density]; }
    if (ph.letter === 'A″' && ph.k > 0 && ph.role !== 'end') density = DENS_UP[density];
    let shape = ph.role === 'q' ? 'up' : ph.role === 'a' ? 'down' : 'arch';
    if (ph.letter === 'B' && shape !== 'arch') shape = shape === 'up' ? 'down' : 'up';
    if (o.flavor) flavor = o.flavor;
    if (o.density) density = o.density;
    if (o.shape) shape = o.shape;
    // 끝: 질문은 대답으로 이어 가고(여유면 숨), 대답 · 마무리에서 숨 (촘촘하면 대답도 이어 감), 솔로 마지막은 길게 착지. 밀도는 이 프레이즈에서 바꾼 것으로
    const last = ph.idx === phs.length - 1;
    let end = last ? 'long' : ph.role === 'end' ? 'breath' : density === 'low' ? 'breath' : ph.role === 'q' || density === 'high' ? 'go' : 'breath';
    if (o.end) end = o.end;
    let copy = -1;
    if ((ph.letter === 'A′' && ph.role !== 'end') || (ph.letter === 'A″' && ph.k === 0)) {
      const src = phs.find((p) => p.sec === 0 && p.k === ph.k);
      if (src && src.idx !== ph.idx && src.b - src.a === ph.b - ph.a) copy = src.idx;
    }
    if (o.shape || o.density || o.flavor || o.fresh) copy = -1; // 직접 바꾸거나 [다시] 누른 프레이즈는 새로 짠다 (끝만 바꾼 것은 되풀이는 두고 끝 잇기만: compose)
    if (o.copy && ph.idx > 0) copy = ph.idx - 1;
    return { flavor, density, shape, end, copy, ownEnd: !!o.end };
  }
  // 조합 무게: 색 → 예비 동작 · 착지, 밀도 → 리듬
  const FLAVOR_P = {
    melodic: { scale: 3, turn: 2, cell: 1.5, arp: 1, pent: 1, up39: 0.6, jazz4: 0.6 },
    bebop: { bebop: 2.5, arp: 2, up39: 1.5, scale: 1.5, turn: 1, cell: 1, jazz4: 1.5 },
    blues: { blues: 3, pent: 2.5, arp: 1, scale: 0.6, turn: 0.6 },
    mix: { scale: 1.5, arp: 1.5, bebop: 1.2, pent: 1, blues: 0.8, turn: 1, cell: 1, up39: 1, jazz4: 1 },
  };
  const FLAVOR_A = {
    melodic: { step: 3, below: 1.5, above: 1, enclose: 0.8, chrom: 0.3, direct: 0.6 },
    bebop: { enclose: 3, below: 2, above: 1.5, chrom: 1.5, step: 1, direct: 0.3 },
    blues: { below: 2.5, step: 1.5, chrom: 1.5, direct: 1, above: 0.8, enclose: 0.5 },
    mix: { step: 1.4, below: 1.2, above: 1, enclose: 1.2, chrom: 0.8, direct: 0.6 },
  };
  const DENSITY_R = {
    low: { q4: 2, d8: 2, h8: 2, br: 1.5, sy: 1, e8: 0.8, q3: 0.6 },
    mid: { e8: 3, br: 1.5, h8: 1, d8: 1, sy: 0.8, q4: 0.5, s16: 0.2, e8t: 0.7, t8: 0.25, q3: 0.3 },
    high: { e8: 3, s16: 1.5, br: 0.4, sy: 0.4, e8t: 1, t8: 0.9 },
  };
  // 색에 따라 셋잇단을 더 (비밥: 끝 셋잇단 감싸기 · 블루스: 셋잇단 느낌)
  const FLAVOR_R = { bebop: { e8t: 1.6, t8: 1.2 }, blues: { t8: 1.6, q3: 1.5, e8t: 1.2 }, melodic: { q3: 1.3 }, mix: {} };
  const rhythmW = (st) => { const w = Object.assign({}, DENSITY_R[st.density]); Object.entries(FLAVOR_R[st.flavor] || {}).forEach(([k, x]) => { if (w[k]) w[k] *= x; }); return w; };
  const pickW = (w, rng) => {
    const ks = Object.keys(w);
    let left = rng() * ks.reduce((s, k) => s + w[k], 0);
    for (const k of ks) { left -= w[k]; if (left < 0) return k; }
    return ks[ks.length - 1];
  };
  // 한 프레이즈의 잇기들에 바라는 조합: 움직이는 잇기(모양대로 방향 · 리듬 말이 이어지게 · 가끔 앞 잇기 따라) + 끝 잇기(숨 · 길게 착지 · 다음 프레이즈로 끌고 들어가기)
  function phraseWants(gs, st, rng) {
    const breath = st.end === 'go' ? null : gs[gs.length - 1];
    const moves = gs.filter((g) => g !== breath);
    const half = Math.ceil(moves.length / 2);
    const RW = rhythmW(st);
    const r0 = pickW(RW, rng);
    const out = moves.map((g, j) => {
      const dir = st.shape === 'up' ? 1 : st.shape === 'down' ? -1 : st.shape === 'wave' ? (j % 2 ? -1 : 1) : j < half ? 1 : -1;
      const r = rng() < 0.6 ? r0 : pickW(RW, rng);
      const p = j > 0 && st.flavor !== 'blues' && rng() < 0.4 ? 'echo' : pickW(FLAVOR_P[st.flavor], rng);
      const a = pickW(FLAVOR_A[st.flavor], rng);
      const x = rng() < (st.flavor === 'bebop' || st.flavor === 'mix' ? 0.15 : 0.08) ? 1 : 0;
      return { g, want: { p, a, r, x, v: 0 }, dir };
    });
    if (breath) { // 숨: 쉬었다 들어가기 · 길게 끌기, 또는 길게 착지했다가 8분으로 다음 프레이즈에 끌고 들어가기(보통 · 촘촘에서 자주)
      const a = st.end === 'long' ? (rng() < 0.5 ? 'step' : 'below') : pickW(FLAVOR_A[st.flavor], rng);
      const x = st.end !== 'long' && rng() < 0.25 ? 1 : 0;
      const soft = st.end === 'long' ? 0 : { low: 0, mid: 0.5, high: 0.7 }[st.density];
      const want = st.end === 'long' ? { p: 'hold', a, r: 'e8', x: 0 }
        : rng() < soft ? { p: pickW(FLAVOR_P[st.flavor], rng), a, r: 'h8', x }
          : { p: rng() < 0.55 ? 'rest' : 'hold', a, r: 'e8', x };
      out.push({ g: breath, want: Object.assign(want, { v: 0 }), dir: 0 });
    }
    return out;
  }
  /* 솔로 전체를 짠다 → 잇기마다 조합 [{ i, pick }] (새로 짠 잇기만)
   *  slots: 칸 목록(목표음 · 지금 고른 것 pick), plan: cleanPlan, rng: 0~1
   *  only(ph): 이 프레이즈만 새로 (없으면 잠근 프레이즈 빼고 모두). 나머지는 지금 고른 그대로 쳐 보고 넘어간다 (뒤에서 따라 하게) */
  function compose(slots, plan, rng, only = null) {
    const ps = prepSlots(slots);
    const total = ps.reduce((s, x) => s + x.len, 0);
    const L = Math.max(1, Math.round(total / 16));
    const gaps = gapsOf(ps).map((g) => Object.assign(g, { ctx: ctxFor(ps, total, g.start) }));
    gaps.forEach((g, gi) => { g.prev = gi > 0 ? gaps[gi - 1] : null; });
    const phs = phrasesOf(L, plan.base || L, plan.phrase);
    const inPh = phs.map(() => []);
    gaps.forEach((g) => { const bar = Math.floor(g.start / 16); const k = phs.findIndex((p) => bar >= p.a && bar <= p.b); if (k >= 0) inPh[k].push(g); });
    const locks = new Set(plan.locks || []);
    const out = [];
    // 따라 하는 조합이 이 잇기에 안 맞으면: 리듬 · 예비 동작(들리는 말)은 두고 착지부터, 그다음 앞당김을 바꿔 본다.
    //  그래도 없으면 리듬만은 두고 예비 동작을 (리듬이 같아야 같은 말로 들린다). 그래도 없으면 보통 차례 (resolve)
    const near = (g, want) => {
      const AS = [want.a].concat(APPROACHES.map((y) => y.id).filter((id) => id !== want.a));
      for (const x of want.x ? [1, 0] : [0]) {
        for (const a of AS) {
          const c = Object.assign({}, want, { a, x, v: a === want.a && x === (want.x ? 1 : 0) ? want.v : 0 });
          if (variants(g, g.ctx, c).length) return c;
        }
      }
      for (const p of FALLBACK_P) {
        if (p === want.p) continue;
        for (const a of AS) { const c = Object.assign({}, want, { p, a, x: 0, v: 0 }); if (variants(g, g.ctx, c).length) return c; }
      }
      return want;
    };
    const put = (g, want, dir, copy = false) => {
      if (want && copy && !want.f) want = near(g, want);
      const res = want ? resolve(g, g.ctx, want) : null;
      let pick = null;
      if (res && res.option.fixed) pick = res.combo;
      else if (res) {
        let v = res.combo.v || 0;
        if (dir) { const k = variants(g, g.ctx, res.combo).findIndex((o) => o.dir === dir); if (k >= 0) v = k; }
        pick = Object.assign({}, res.combo, { v });
      }
      g.pick = pick;
      g.res = pick ? resolve(g, g.ctx, pick) : null;
      out.push({ i: g.i, pick });
    };
    phs.forEach((ph, k) => {
      const all = inPh[k];
      if (!all.length) return;
      if (locks.has(ph.a) || (only && !only(ph))) { all.forEach((g) => { g.res = g.pick ? resolve(g, g.ctx, g.pick) : null; }); return; }
      // 클리셰 라인을 놓은 잇기(고정)는 그대로 두고 나머지만 짠다
      all.filter((g) => g.pick && g.pick.f).forEach((g) => { g.res = resolve(g, g.ctx, g.pick); });
      const gs = all.filter((g) => !(g.pick && g.pick.f));
      if (!gs.length) return;
      const st = phraseSet(plan, phs, ph);
      const wants = phraseWants(gs, st, rng);
      if (st.copy >= 0) { // 같은 자리(프레이즈 처음에서 같은 거리) · 같은 길이 잇기가 고른 것을 그대로 (끝을 따로 고른 프레이즈는 마지막 잇기만 그 끝대로)
        const s0 = phs[st.copy].a * 16;
        const p0 = ph.a * 16;
        wants.forEach((w) => {
          if (st.ownEnd && w.g === gs[gs.length - 1]) return;
          const twin = inPh[st.copy].find((h) => h.start - s0 === w.g.start - p0 && h.span === w.g.span);
          if (twin && twin.pick && !twin.pick.f) { w.want = Object.assign({}, twin.pick); w.dir = 0; w.copy = true; } // 클리셰(고정)는 따라 하지 않는다: 그 자리에 라인을 놓을 때만
        });
      }
      wants.forEach((w) => put(w.g, w.want, w.dir, !!w.copy));
    });
    return out;
  }

  /* 클리셰 라인 놓기 (12-04): 라인의 음(곡 처음부터 16분 자리 t · len · midi · tri)을 창 [t0, t1) 안에서 나눈다
   *  → { targets: [{ i, midi }], picks: [{ i, pick }] } (칸 i: 칸 첫 박에 라인 음이 시작하는 칸이 목표음, 거기서 다음 목표음까지가 고정 잇기)
   *  라인이 창 첫 박에서 시작하지 않으면 null (앞 잇기가 라인 첫 음으로 들어가야 해서). 창 끝을 넘는 음은 자른다 */
  function lickLayout(slots, notes, t0, t1, id = null) {
    const starts = new Map();
    notes.forEach((n) => { if (n.midi != null && n.t >= t0 - 1e-9 && n.t < t1 - 1e-9) starts.set(snap3(n.t), n); });
    const tg = slots.map((x, i) => ({ i, t: x.start })).filter((x) => x.t >= t0 && x.t < t1 && starts.has(x.t));
    if (!tg.length || tg[0].t !== t0) return null;
    const inWin = notes.filter((n) => n.t >= t0 - 1e-9 && n.t < t1 - 1e-9).sort((p, q) => p.t - q.t);
    const picks = tg.map((x, k) => {
      const end = k + 1 < tg.length ? tg[k + 1].t : t1;
      const A = starts.get(x.t).midi;
      const fx = [];
      let t = x.t;
      inWin.filter((n) => n.t >= x.t - 1e-9 && n.t < end - 1e-9).forEach((n) => {
        if (n.t > t + 1e-9) fx.push([null, snap3(n.t - t)]);
        const len = snap3(Math.min(n.len, end - n.t));
        fx.push(n.tri ? [n.midi - A, len, n.tri.s, n.tri.k] : [n.midi - A, len]);
        t = snap3(n.t + len);
      });
      if (t < end - 1e-9) fx.push([null, snap3(end - t)]);
      return { i: x.i, pick: { f: fx, id, n: k } };
    });
    return { targets: tg.map((x) => ({ i: x.i, midi: starts.get(x.t).midi })), picks };
  }

  // 고른 것 글: '코드톤 훑기(위로) → 반음 아래 · 8분음표 · 앞당겨 도착'
  function describe(combo, option) {
    if (combo && combo.k === 'run') return `목표음 ${RUN_NAMES.tl[combo.tl]} → ${RUN_NAMES.mat[combo.mat]} · ${RUN_NAMES.rh[combo.rh]} · ${RUN_NAMES.sq[combo.sq]}`;
    if (combo && combo.f) { const lk = combo.id && TT.licks ? TT.licks.get(combo.id) : null; return `클리셰${lk ? ` ‘${lk.name}’` : ''}의 음 그대로`; }
    const p = PREPS.find((x) => x.id === combo.p);
    const a = APPROACHES.find((x) => x.id === combo.a);
    const r = RHYTHMS.find((x) => x.id === combo.r);
    if (!p || !a || !r) return '';
    const dir = option && combo.p !== 'hold' && combo.p !== 'rest'
      ? (combo.p === 'turn' ? (option.dir === 1 ? '윗음부터' : '아랫음부터')
        : combo.p === 'echo' ? (option.how === 'exact' ? '반음 그대로' : '스케일 따라')
        : combo.p === 'cell' || combo.p === 'up39' || combo.p === 'jazz4' ? (option.dir === 1 ? '위로' : '아래로')
        : option.turn === -1 ? '곧장' : `${option.dir === 1 ? '위로' : '아래로'}${option.turn ? ' 갔다 돌아와' : ''}`)
      : '';
    const side = option && combo.a === 'step' ? (option.side === 1 ? ' (위에서)' : ' (아래에서)') : option && combo.a === 'chrom' ? (option.side === 1 ? ' (위에서)' : ' (아래에서)') : '';
    return `${p.name}${dir ? `(${dir})` : ''} → ${a.name}${side} · ${r.name}${combo.x ? ' · 앞당겨 도착' : ''}`;
  }

  TT.solo = {
    LO, HI, PREPS, APPROACHES, RHYTHMS, FALLBACK_P, snap3, shapeOf, shuffle, frame, variants, resolve, feasible, randomPick, gapsOf, build, describe, cleanPick, prepSlots, ctxFor, echoWhy, pentOf, bebopOf, bluesOf, scaleSteps,
    PLAN_OPTS, PLAN_DEFAULT, SHAPES, ENDS, NAMES, cleanPlan, formOf, phrasesOf, phraseSet, compose, registerRise, targetMidi, aimOf, lickLayout, cleanFixed, CLICHE_P, cellFam, cellLabel, cellsOf, CELL_DEG, jazzWhy,
    RUN_TL, RUN_MAT, RUN_RH, RUN_SQ, RUN_DEFAULT, RUN_NAMES, runSet,
  };
})(typeof window !== 'undefined' ? window : globalThis);
