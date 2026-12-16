/*
 * arrange.js — 연주자 모드의 편곡표 '판' (12-15 회사, docs/band.md '15')
 *  사용자: "지금 구성을 허겁지겁 만드는게 문제인것같아 / 연주 생성이 몇마디 전이나 거의 바로바로 생성되잖아? 그게아니라 최소 곡 전체 단위로 어떻게 칠지 봐야하고
 *          4마디 밖에 없어서 계속 반복되는 루프라면 자기맘대로 8마디든 16마디 32마디 계획을해서 구성을 잡는게 좋을것같아"
 *        · "1사이클로 빌드업하면 괜찮은가? 2사이클까지 돌아야지 빌드업이 된다, 더 많은 여러사이클이 필요하다 하면 여러사이클이 필요한거야
 *           (꼭 잔잔하게 시작했다가 고조되고 내려오는게 아니라, 시작부터 고조된 연주를 시작하고 다음사이클에서는 잔잔하게 내려올수도있고 … 큰단위에 좀 다양성을 줘보자고)"
 *  - 판 = 줄거리 하나(쌓아 올리기 · 산 · 처음부터 뜨겁게 · 파도 …)를 바퀴 몇 개에 걸쳐 친다. 줄거리는 구간(잔잔 · 쌓기 · 꼭대기 …)을 잇고,
 *    구간마다 드는 시간(초)을 빠르기로 마디로 바꿔 더한 것이 판의 길이다 → 바퀴 수 (짧은 루프는 여러 바퀴, 긴 곡은 한 바퀴에 다 들어가기도)
 *  - 판의 끝은 다음 판의 첫머리를 미리 안다 (짤 때 다음 줄거리를 같이 고른다): 다음 판이 확 내려가거나 뛰어오르면 끝 마디에 필인으로 신호
 *  - 마디마다: I 밴드 세기 · G 기타 세기(쌓을 때는 기타가 한 마디 앞) · kind 기타의 뜻(나서기 · 숨 고르기) · 장면 · 스톱 · 필인 · 크래시 · 같이 들어가는 1박 · 음역 올림
 *  - 화면도 소리도 없다. 앱(app.js)이 판을 미리 짜 두고 드럼 · 베이스 · 컴핑 · 잼 파트너가 같이 읽는다 (예전의 지휘 conductStep · 장면 고르기를 대신)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r2 = (x) => Math.round(x * 100) / 100;
  const weighted = (rng, pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = rng() * t; for (const p of pairs) { r -= p[1]; if (r < 0) return p[0]; } return pairs[pairs.length - 1][0]; };
  const between = (rng, [a, b]) => a + (b - a) * rng();

  /* 구간: lv 세기(−1 ~ 1, 밴드) · sec 드는 시간(초, 이 범위에서 고른다) · ramp 앞 구간의 세기에서 끝 세기로 이어 가는 구간 */
  const ROLES = Object.freeze({
    calm: { name: '잔잔', lv: -0.55, sec: [14, 30] },
    mid: { name: '조금', lv: 0.02, sec: [14, 30] },
    build: { name: '쌓기', lv: 0.72, sec: [16, 40], ramp: 'up', from: -0.35 },
    peak: { name: '꼭대기', lv: 0.82, sec: [12, 28] },
    down: { name: '내려놓기', lv: -0.45, sec: [8, 20], ramp: 'down' },
    breath: { name: '숨 고르기', lv: -0.85, sec: [5, 10] },
  });
  /* 줄거리: parts 구간 차례 · w 무게 · scale 시간 배율 · steps 계단(구간마다 한 번에 오른다: 경계에 필인 · 크래시) · opt 판이 짧으면 뺄 수 있는 구간 번호
   *  short: 테이크 칸에 쓰는 짧은 이름 (12-15: 칸 하나 = 판 하나, 폰에서 칸이 좁다) */
  const STORIES = Object.freeze([
    { id: 'arch', name: '산', short: '산', w: 1.3, parts: ['calm', 'build', 'peak', 'down'], opt: [3] },
    { id: 'build', name: '쌓아 올리기', short: '올리기', w: 1, parts: ['calm', 'build', 'peak'], opt: [] },
    { id: 'hot', name: '처음부터 뜨겁게', short: '뜨겁게', w: 0.9, parts: ['peak', 'mid', 'down', 'calm'], opt: [1, 3] },
    { id: 'waves', name: '파도', short: '파도', w: 0.8, scale: 0.7, parts: ['mid', 'peak', 'calm', 'build', 'peak', 'down'], opt: [5, 2, 3] },
    { id: 'rebuild', name: '숨 고르고 다시', short: '다시', w: 0.8, parts: ['mid', 'breath', 'build', 'peak'], opt: [0] },
    { id: 'calm', name: '잔잔하게', short: '잔잔', w: 0.55, scale: 0.85, parts: ['calm', 'mid', 'calm'], opt: [2] },
    { id: 'terrace', name: '계단', short: '계단', w: 0.7, steps: true, parts: ['calm', 'mid', 'peak'], opt: [] },
    { id: 'plateau', name: '꼭대기에서 버티기', short: '버티기', w: 0.6, parts: ['build', 'peak', 'peak', 'down'], opt: [3, 2] },
  ]);
  const storyOf = (id) => STORIES.find((s) => s.id === id) || null;
  // 줄거리 첫 구간의 세기 (다음 판의 첫머리: 이번 판의 끝이 미리 안다)
  const entryOf = (st) => { const r = ROLES[st.parts[0]]; return r.ramp === 'up' ? r.from : r.lv; };

  /* 다음 줄거리 (큰 단위의 다양성): 높게 끝났으면 대개 다 같이 내려놓고 새로(잔잔 · 조금으로 시작), 가끔 뜨거운 채로 이어 간다.
   *  낮게 끝났으면 쌓아 가는 줄거리, 가끔 확 뛰어올라 뜨겁게 시작(끝 마디 필인 → 첫 박 크래시). 같은 줄거리는 연달아 덜 */
  // mul: 공부 8차 (스윙 마스터 ③ 코러스에 걸친 이야기, study.js): 줄거리마다 무게에 곱하기 (실제 솔로의 이야기 모양 비율로)
  function chooseNext(prevId, lastI, rng, first = false, mul = null) {
    const hi = lastI >= 0.4;
    const lo = lastI <= -0.3;
    const W = {
      arch: hi ? 1.2 : 1, build: hi ? 0.8 : 1, hot: hi ? 0.55 : lo ? 0.95 : 0.7, waves: 0.75, rebuild: hi ? 0.5 : 0.75,
      calm: first ? 0.25 : hi ? 0.9 : lo ? 0.25 : 0.5, terrace: 0.75, plateau: hi ? 0.35 : 0.7,
    };
    return weighted(rng, STORIES.map((s) => [s.id, (W[s.id] != null ? W[s.id] : s.w) * s.w * (s.id === prevId ? 0.3 : 1) * (mul && mul[s.id] != null ? mul[s.id] : 1)]));
  }

  /* 판 하나 짜기.
   *  o = { start 판이 시작하는 마디(재생 창의 처음부터 센 절대 마디), C 한 바퀴 마디 수, bpm, family 장면 묶음, soloOn 잼 파트너가 치나,
   *        prev 앞 판({ story, next, lastI, lastG, lastScene }) · first 재생의 첫 판, story 줄거리를 정해 두기(주문서 · 테스트) }
   *  → { story, start, end, len, C, cycles, parts: [{ role, name, a, b }](판 안 마디), bars: [마디마다], next: 다음 줄거리 id, lastI, lastG } */
  function planStory(o = {}, rng = Math.random) {
    const C = Math.max(1, Math.round(o.C || 8));
    const bpm = clamp(o.bpm || 120, 30, 400);
    const start = Math.max(0, Math.floor(o.start || 0));
    const prev = o.prev || null;
    const soloOn = o.soloOn !== false;
    const first = !!o.first || !prev;
    const story = storyOf(o.story) || storyOf(prev && prev.next) || storyOf(chooseNext(prev && prev.story, prev ? prev.lastI : -0.5, rng, first, o.storyMul));
    const P = C >= 4 ? 4 : C; // 프레이즈 칸 (구간 경계는 바퀴 안에서 이 칸마다)
    const MIN = P * Math.ceil(4 / P); // 구간은 적어도 네 마디 (프레이즈 칸의 배수: 세 마디 바퀴면 여섯 마디)
    const barSec = 240 / bpm;
    // 1) 구간마다 드는 시간 → 마디 (빠를수록 마디가 많이 든다)
    const wantAll = story.parts.map((r) => (between(rng, ROLES[r].sec) * (story.scale || 1)) / barSec);
    // 2) 판의 끝: 바퀴 경계. 줄거리에 드는 마디를 바퀴로 반올림 (확률로: 2.4바퀴면 40%는 3바퀴)
    const T = wantAll.reduce((a, b) => a + b, 0);
    const c0 = Math.ceil(start / C) * C; // 다음 바퀴 머리 (판이 바퀴 중간에서 시작했으면 그 바퀴의 나머지도 판에 든다)
    const head = c0 - start;
    const x = Math.max(0, (T - head) / C);
    let k = Math.floor(x) + (rng() < x - Math.floor(x) ? 1 : 0);
    // 너무 줄이거나(¾ 아래: 쌓기가 네 마디로 몰리면 갑자기 오른다) 너무 늘리지(1.5배 넘게) 않게 바퀴 수를 고친다
    const ratio = (kk) => (head + kk * C) / Math.max(1, T);
    if (ratio(k) < 0.75 && ratio(k + 1) <= 2.2) k++;
    else if (k > 0 && ratio(k) > 1.5 && ratio(k - 1) >= 0.75 && head + (k - 1) * C >= MIN) k--;
    if (head + k * C < MIN) k = Math.max(k, Math.ceil((MIN - head) / C));
    if (o.once) k = head > 0 ? 0 : 1; // '한 번' 치고 멈출 때: 판은 그 한 번 안에 (남은 구간이 짧으면 구간을 덜어 낸다)
    const len = head + k * C;
    const end = start + len;
    // 3) 판이 짧아 구간이 다 안 들어가면(구간마다 적어도 네 마디) 뺄 수 있는 구간부터 뺀다
    const keep = story.parts.map((r, j) => j);
    const opt = (story.opt || []).slice();
    while (keep.length > 1 && keep.length * MIN > len && opt.length) { const at = keep.indexOf(opt.shift()); if (at >= 0) keep.splice(at, 1); }
    while (keep.length > 1 && keep.length * MIN > len) keep.pop();
    const roles = keep.map((j) => story.parts[j]);
    const want = keep.map((j) => wantAll[j]);
    // 4) 구간 경계: 바라는 길이의 비율대로 자르고, 바퀴 안의 프레이즈 칸에 맞춘다 (큰 경계는 바퀴 머리가 가까우면 그리로)
    const grid = [];
    for (let b = start; b <= end; b++) { const m = ((b % C) + C) % C; if (m % P === 0 || b === start || b === end) grid.push(b); }
    const W = want.reduce((a, b) => a + b, 0);
    // 구간마다 가장 짧게: 쌓기는 여덟 마디 (네 마디에 몰아 쌓으면 갑자기 오른다), 나머지는 네 마디. 판이 모자라면 다 네 마디
    let mins = roles.map((r) => (r === 'build' ? Math.max(8, MIN) : MIN));
    if (mins.reduce((a, b) => a + b, 0) > len) mins = roles.map(() => MIN);
    const restMin = (i) => mins.slice(i).reduce((a, b) => a + b, 0);
    const bounds = [start];
    let acc = 0;
    for (let i = 0; i < roles.length - 1; i++) {
      acc += want[i];
      const ideal = start + (len * acc) / W;
      const lo = bounds[bounds.length - 1] + mins[i];
      const hi = end - restMin(i + 1);
      const cands = grid.filter((g) => g >= lo && g <= hi);
      if (!cands.length) { bounds.push(Math.min(hi, Math.max(lo, Math.round(ideal)))); continue; }
      const big = Math.abs(lvOf(roles[i + 1]) - lvOf(roles[i])) >= 0.5 || story.steps;
      const cost = (g) => Math.abs(g - ideal) - (big && g % C === 0 ? Math.max(1.5, 0.3 * (want[i] + want[i + 1]) / 2) : 0);
      bounds.push(cands.reduce((best, g) => (cost(g) < cost(best) ? g : best), cands[0]));
    }
    bounds.push(end);
    const parts = roles.map((r, i) => ({ role: r, name: ROLES[r].name, a: bounds[i] - start, b: bounds[i + 1] - start }));
    // 5) 세기 I (밴드): 구간마다. 계단 · 처음부터 뜨겁게처럼 한 번에 바뀌는 경계는 앞 마디 필인 · 첫 박 크래시
    const bars = Array.from({ length: len }, () => ({ I: 0, G: 0, kind: null, part: 0, role: '', jump: false }));
    let prevEnd = prev ? prev.lastI : null;
    const jitter = () => (rng() - 0.5) * 0.16;
    const phOff = new Map(); // 프레이즈마다 조금씩 다르게 (±0.04)
    const offOf = (k2) => { if (!phOff.has(k2)) phOff.set(k2, (rng() - 0.5) * 0.08); return phOff.get(k2); };
    parts.forEach((pt, pi) => {
      const R = ROLES[pt.role];
      const n = pt.b - pt.a;
      const nextPart = parts[pi + 1];
      let s;
      let e;
      if (R.ramp === 'up') {
        s = prevEnd != null ? Math.min(prevEnd, 0.2) : R.from + jitter();
        const nxR = nextPart ? ROLES[nextPart.role] : null;
        e = (nxR && nxR.lv > 0.5 ? nxR.lv - 0.1 : R.lv) + jitter() * 0.5;
      } else if (R.ramp === 'down') {
        s = prevEnd != null ? prevEnd : 0.4;
        const nxR = nextPart ? ROLES[nextPart.role] : null;
        e = (nxR && !nxR.ramp ? nxR.lv + 0.05 : R.lv) + jitter() * 0.5;
      } else { s = R.lv + jitter(); e = s; }
      const jumpIn = prevEnd != null && !R.ramp && Math.abs(s - prevEnd) >= 0.3; // 한 번에 바뀌는 경계
      const soft = prevEnd != null && !R.ramp && !jumpIn ? prevEnd : null; // 조금 다르면 첫 두 마디에 걸쳐 잇는다
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? (i + 1) / n : 1;
        let v;
        if (R.ramp === 'up') v = s + (e - s) * Math.pow(t, 1.5);
        else if (R.ramp === 'down') v = s + (e - s) * (1 - Math.pow(1 - t, 1.5));
        else {
          const ph = Math.floor(i / P);
          const inPh = i % P;
          v = s + 0.05 * (P > 1 ? inPh / (P - 1) : 0) + offOf(`${pi}:${ph}`); // 프레이즈마다 조금씩 다르고, 프레이즈 끝으로 조금 밀어 준다
          if (pt.role === 'peak' && i >= n - P) v += 0.06; // 꼭대기의 마지막 프레이즈는 한 번 더
          if (soft != null && i < 2) v = soft + (v - soft) * ((i + 1) / 3);
        }
        const B = bars[pt.a + i];
        B.I = clamp(v, -1, 1);
        B.part = pi;
        B.role = pt.role;
      }
      if (jumpIn) bars[pt.a].jump = true;
      prevEnd = bars[pt.b - 1].I;
    });
    // 6) 기타 G: 대개 밴드와 같고, 쌓거나 내려놓는 동안은 기타가 한 마디 앞선다 (기타가 먼저 가고 밴드가 듣고 따라온다).
    //    한 번에 오르는 경계 앞 마디는 기타가 반쯤 먼저 올라 있다. 판 처음(첫 판이 아니면)도 앞 판의 기타에서 이어진다
    for (let i = 0; i < len; i++) {
      const B = bars[i];
      const R = ROLES[B.role];
      if (R.ramp) B.G = bars[Math.min(len - 1, i + 1)].I;
      else B.G = B.I + (B.role === 'peak' ? 0.08 : 0);
      if (i + 1 < len && bars[i + 1].jump && bars[i + 1].I > B.I) B.G = (B.I + bars[i + 1].I) / 2;
      B.G = clamp(B.G, -1, 1);
    }
    // 7) 기타의 뜻 (짧은 호흡): 평평한 구간 안에 한 번쯤. 조금 = 나서기(기타 +0.55, 밴드는 한 마디 늦게 +0.3까지 따라옴),
    //    잔잔 = 숨 고르기(기타만 −0.45) 아니면 작게 나서기. 구간의 첫 프레이즈 · 마지막 프레이즈는 비운다 (구간이 자리 잡고, 다음 구간으로 넘어갈 자리)
    if (soloOn) parts.forEach((pt) => {
      const n = pt.b - pt.a;
      if (n < 3 * MIN || !['mid', 'calm'].includes(pt.role)) return;
      let kind = null;
      const u = rng();
      if (pt.role === 'mid') kind = u < 0.55 ? 'show' : null;
      else kind = u < 0.3 ? 'lay' : u < 0.5 ? 'show' : null;
      if (!kind) return;
      const slots = [];
      for (let a = pt.a + MIN; a + MIN <= pt.b - MIN; a += P) slots.push(a);
      if (!slots.length) return;
      const a = slots[Math.floor(rng() * slots.length)];
      const L = kind === 'lay' ? MIN : Math.min(pt.b - MIN - a, MIN * (rng() < 0.5 ? 1 : 2));
      const gUp = kind === 'show' ? (pt.role === 'mid' ? 0.55 : 0.38) : -0.45;
      const bUp = kind === 'show' ? (pt.role === 'mid' ? 0.3 : 0.15) : 0;
      for (let i = a; i < a + L + 2 && i < pt.b; i++) {
        const into = i - a;
        const out = i - (a + L); // 끝난 뒤 두 마디에 걸쳐 돌아온다
        const fG = out >= 0 ? Math.max(0, 1 - (out + 1) / 3) : Math.min(1, (into + 1) / 2);
        const fB = out >= 0 ? Math.max(0, 1 - (out + 1) / 3) : Math.min(1, into / 2); // 밴드는 한 마디 늦게
        const B = bars[i];
        B.G = clamp(B.G + gUp * fG, -1, 1);
        B.I = clamp(B.I + bUp * fB, -1, 1);
        if (out < 0) B.kind = kind;
      }
    });
    // 8) 다음 판: 줄거리를 지금 고른다 (이 판의 끝이 다음 판의 첫머리를 알게)
    const nextId = chooseNext(story.id, bars[len - 1].I, rng, false, o.storyMul);
    const nextEntry = entryOf(storyOf(nextId));
    const exitJump = Math.abs(nextEntry - bars[len - 1].I) >= 0.3;
    if (exitJump && nextEntry > bars[len - 1].I) bars[len - 1].G = (bars[len - 1].I + nextEntry) / 2; // 뛰어오를 판이면 기타가 반쯤 먼저
    // 9) 장면 · 스톱 · 필인 · 크래시 · 같이 들어가는 1박 · 음역
    const plan = { story: { id: story.id, name: story.name, short: story.short || story.name }, start, end, len, C, P, MIN, cycles: len / C, parts, bars, next: nextId, nextEntry, exitJump, family: null, first, sceneFill: o.sceneFill || null };
    assignScenes(plan, o.family || 'jazz', 0, rng, prev && prev.lastScene ? prev.lastScene : null);
    marks(plan, rng, prev);
    rhythmPath(plan, { bpm, prev, rhyShift: o.rhyShift || null, roleBands: o.slowBands ? Object.assign({}, o.roleBands || {}, { slow: o.slowBands }) : o.roleBands || null, heat: o.heat || 0 }, rng); // heat: 주문서의 세기 (12-16 밤) // 10) 리듬 줄거리 (12-15 저녁): 기타가 칸마다 칠 리듬
    if (o.rhyNames) plan.rhyNames = o.rhyNames; // 공부 21차: 칸 이름 (넷째 칸 '8 · 16분 섞기')
    plan.lastI = bars[len - 1].I;
    plan.lastG = bars[len - 1].G;
    // 앞 판의 끝 마디: 이 판의 첫 마디에서 장면이 바뀌거나 한 번에 바뀌면 그 마디가 필인 (앞 판은 이 판보다 먼저 짜여서 몰랐다. 앱은 판이 시작될 때 다음 판을 짜 두니 울리기 전에 고쳐진다)
    if (prev && prev.bars && prev.bars.length && (bars[0].change || bars[0].jump)) { const z = prev.bars[prev.bars.length - 1]; z.fillNext = true; if (!z.stop) z.fill = true; }
    return plan;
  }
  // 마디마다 정해진 0 ~ 1 (주사위 없이 다시 세도 같은 답: links가 쓴다)
  const hashBar = (bar) => { let x = Math.imul((bar | 0) + 0x5bd1, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const lvOf = (role) => { const R = ROLES[role]; return R.ramp === 'up' ? R.lv : R.lv; };

  /* 리듬 줄거리 (12-15 저녁, 사용자: "1판 다 짜놓고 검증도 해봐 갑자기 잼 파트너가 급발진하는지 빌드업해서 빠른연주 느린연주 설정이 자연스러운지"
   *  · "배경음악은 자리를 잡고있는것같은데 아직 잼 파트너는 갈피를 못잡고있어"): 판을 짤 때 기타의 리듬(0 2분 · 1 4분 · 2 8분 · 3 셋잇단 · 4 16분)도 칸(프레이즈)마다 정해 둔다.
   *  예전엔 잼 파트너가 말마다 확률로 뽑아서, 판 150개를 지어 세어 보니 잔잔한데 셋잇단 · 16분이 말 100개에 5~9개 · 내려놓는데 16분이 19~34개 · 쌓다가 내려가기도 했다.
   *  - 구간마다 쓸 수 있는 폭: 숨 고르기 2분 · 잔잔 2분~4분 · 조금 4분~8분 · 꼭대기 8분~가장 잘게 (마지막 칸이 가장 잘게). 16분은 꼭대기에서만
   *    쌓기는 오르기만(4분 → 8분 → 셋잇단), 내려놓기는 내리기만. 나서기는 한 칸 위 · 숨 고르기(기타만)는 한 칸 아래
   *  - 이웃 칸끼리 한 칸까지 (한 번에 바뀌는 경계 · 판 경계에서 크게 바뀌면 두 칸). 다음 판의 첫 구간도 미리 알고 끝 칸을 맞춘다
   *  - 빠르기: 느린 곡(92 이하)은 다 한 칸 위 (느린 곡의 실제 솔로는 16분이 많다: jam.js LEVEL_MID), 빠른 곡은 가장 잘게가 셋잇단(166~215) · 8분(216~)
   *  - 장면의 기울기(투필 −0.8 · 탐 +1.3 …)는 폭 안에서만 고른다 (예전엔 칠 때 더해서 게이지와 들리는 것이 달랐다)
   *  - 평평한 구간은 칸마다 조금씩 다르게: 넷에 하나쯤 폭 안의 이웃 칸 */
  const RHY_TOP = (bpm) => (bpm <= 165 ? 4 : bpm <= 215 ? 3 : 2);
  const RHY_SHIFT = (bpm) => (bpm <= 92 ? 1 : 0);
  // 공부 11차 (발라드 솔로): 느린 곡을 몇 칸 올릴지 표 [[이 빠르기까지, 칸] …] (연주자 모드에서 study.js rules.arrange.rhyShift로 온다. 없으면 RHY_SHIFT)
  const shiftOf = (bpm, tab, role = null) => { if (!tab) return RHY_SHIFT(bpm); const e = tab.find(([b]) => bpm <= b); if (!e) return 0; const v = e[1]; return v && typeof v === 'object' ? (role && v[role] != null ? v[role] : v.all || 0) : v; }; // 칸 수 또는 구간마다 { breath, calm, mid, peak } (12-16 밤: 느린 곡을 구간마다 다르게)
  const RHY_ROLE = { breath: [0, 0, 0], calm: [0, 1, 1], mid: [1, 2, 2], peak: [2, 4, 4] }; // [폭 아래, 위, 바라는 칸] (4는 빠르기의 가장 잘게로 줄인다)
  /* heat: 주문서의 세기 (12-16 밤, 사용자: "Misty 이거 62bpm으로 잼파트너가 광란의 연주를 하고있어 … 심지어 잔잔하게 + 스윙인데...!"): −1 잔잔하게면 바라는 칸 · 위 끝을 한 칸 내리고, +1 뜨겁게면 바라는 칸 · 아래 끝을 한 칸 올린다 */
  function rhythmBand(role, bpm = 120, shTab = null, bands = null, heat = 0) {
    const top = RHY_TOP(bpm);
    const slow = bands && bands.slow && bpm <= bands.slow.bpm && bands.slow[role] ? bands.slow[role] : null; // 공부 26차: 느린 곡의 구간마다 폭 (그 빠르기에서는 칸 올리기 대신)
    const sh = slow ? 0 : shiftOf(bpm, shTab, role);
    const r = slow || (bands && bands[role]) || RHY_ROLE[role]; // 공부 15차: 구간마다 폭을 바꿀 수 있다 (연주자 모드에서 study.js rules.arrange.roleBands)
    if (!r) return { lo: 0, hi: top, R: null, top }; // 쌓기 · 내려놓기: 앞뒤 구간을 잇는 길 (rhythmPath가 정한다)
    let hi = Math.min(top, r[1] + sh);
    let lo = Math.min(hi, r[0] + sh);
    let R = Math.min(hi, r[2] + sh);
    if (heat < 0) { R = Math.max(Math.min(R, 2), R - 1); hi = Math.max(R, hi - 1); lo = Math.min(lo, R); } // 잔잔하게도 8분 아래로는 내리지 않는다 (공부 15차: 실제 솔로는 잔잔할 때도 8분으로 말한다)
    else if (heat > 0) { R = Math.min(top, R + 1); lo = Math.min(R, lo + 1); hi = Math.max(hi, R); }
    return { lo, hi, R, top };
  }
  function rhythmPath(plan, { bpm = 120, prev = null, rhyShift = null, roleBands = null, heat = 0 } = {}, rng = Math.random) {
    const band = (role) => rhythmBand(role, bpm, rhyShift, roleBands, heat);
    const { bars, parts, P } = plan;
    const MIN = plan.MIN || 4;
    const top = RHY_TOP(bpm);
    const SL = P >= 3 ? P : MIN; // 칸: 프레이즈 칸 (바퀴가 한두 마디면 네 마디)
    // 1) 칸 나누기: 구간마다 처음부터 SL마디씩 (짧은 꼬리는 앞 칸에 붙인다)
    const slots = [];
    parts.forEach((pt, pi) => {
      for (let a = pt.a; a < pt.b; a += SL) {
        const b = Math.min(pt.b, a + SL);
        const last = slots[slots.length - 1];
        if (b - a < Math.min(2, SL) && last && last.part === pi) { last.b = b; continue; }
        const kinds = {};
        for (let i = a; i < b; i++) if (bars[i].kind) kinds[bars[i].kind] = (kinds[bars[i].kind] || 0) + 1;
        const kind = Object.keys(kinds).find((k) => kinds[k] * 2 >= b - a) || null; // 칸의 절반 넘게가 나서기 · 숨 고르기면
        slots.push({ a, b, part: pi, role: pt.role, kind, lean: bars[a].scene ? bars[a].scene.jam || 0 : 0, jump: !!bars[a].jump });
      }
    });
    // 2) 칸마다 폭 · 바라는 칸 (구간 차례로: 쌓기 · 내려놓기는 앞 구간 끝에서 다음 구간으로 잇는 길)
    const nextStory = storyOf(plan.next);
    const after = (pi) => (parts[pi + 1] && !ROLES[parts[pi + 1].role].ramp && parts[pi + 1].role !== 'peak' ? parts[pi + 1].role : 'calm'); // 내려놓기가 닿을 곳: 판 안의 다음 구간 (판 끝이면 잔잔: 다음 판이 뜨겁게 시작해도 한 번 내려놓고 다시 뛰어오른다)
    let cur = prev && prev.lastR != null ? prev.lastR : null;
    for (let k = 0; k < slots.length;) {
      const pi = slots[k].part;
      const run = [];
      while (k < slots.length && slots[k].part === pi) run.push(slots[k++]);
      const role = run[0].role;
      const ramp = ROLES[role].ramp;
      if (ramp) {
        const up = ramp === 'up';
        const nb = band(after(pi));
        const s = up ? Math.min(cur != null ? cur : band('calm').R, band('mid').R) : cur != null ? cur : top - 1; // 쌓기는 높아야 8분에서 시작한다 (꼭대기로 끝난 판 다음에 쌓기로 시작하는 판: 밴드도 내려왔다가 쌓는다)
        const e = up ? Math.max(s, top - 1) : Math.min(s, nb.R != null ? nb.R : band('calm').R);
        run.forEach((sl, j) => {
          const f = (j + 1) / run.length;
          const g = up ? Math.pow(f, 1.5) : 1 - Math.pow(1 - f, 1.5); // 쌓기는 뒤로 갈수록 가파르게 (세기 I와 같은 곡선)
          Object.assign(sl, { lo: 0, hi: top, R: Math.round(s + (e - s) * g), dir: up ? 'up' : 'down' });
        });
      } else {
        const bd = band(role);
        // 꼭대기: 한 칸 아래에서 들어가 가장 잘게로 한 번 오르고, 오르면 그대로 (꼭대기 안에서 셋잇단 ↔ 16분을 오가지 않게). 앞 구간도 꼭대기면(버티기) 처음부터 가장 잘게
        const n = run.length;
        const k0 = role !== 'peak' ? 0 : pi > 0 && parts[pi - 1].role === 'peak' ? 0 : n === 1 ? 0 : rng() < 0.5 ? n - 1 : 1 + Math.floor(rng() * (n - 1));
        run.forEach((sl, j) => {
          let lo = bd.lo;
          let hi = bd.hi;
          let want = role === 'peak' ? (j >= k0 ? hi : hi - 1) : bd.R;
          const lean = role === 'peak' ? 0 : sl.lean <= -0.75 ? -1 : sl.lean >= 0.75 ? 1 : 0; // 꼭대기는 제 모양: 꼭대기 장면은 다 + 쪽이라 더하면 내내 16분
          if (lean && rng() < 0.65) want += lean; // 장면의 기울기: 폭 안에서만, 셋에 둘쯤 (투필이 길게 깔려도 잔잔이 내내 2분이 되지 않게)
          else if (role !== 'breath' && role !== 'peak' && rng() < 0.25) want += rng() < 0.5 ? -1 : 1; // 칸마다 조금씩 (꼭대기는 빼고)
          if (sl.kind === 'show') { hi = Math.min(role === 'peak' ? top : top - 1, hi + 1); want = Math.max(want, bd.R) + 1; } // 나서기 (가장 잘게는 꼭대기에서만)
          if (sl.kind === 'lay') { lo = Math.max(0, lo - 1); want = Math.min(want, bd.R) - 1; } // 숨 고르기 (기타만)
          Object.assign(sl, { lo, hi, R: clamp(want, lo, hi), dir: null });
        });
      }
      cur = run[run.length - 1].R;
    }
    if (plan.first && slots.length && !slots[0].dir) slots[0].R = Math.min(slots[0].R, Math.max(slots[0].lo, top - 1)); // 재생 첫 칸은 가장 잘게로 시작하지 않는다
    // 3) 잇기: 이웃 칸끼리 한 칸까지(한 번에 바뀌는 경계는 두 칸) · 쌓기는 내려가지 않고 내려놓기는 오르지 않게. 앞에서 뒤로, 뒤에서 앞으로 몇 번
    //    끝에는 다음 판의 첫 구간을 가짜 칸으로 붙여, 이 판의 끝 칸이 다음 판으로 무리 없이 넘어가게 한다 (다음 판은 이 판의 끝 칸에서 잇는다)
    const firstRoles = nextStory ? [nextStory.parts[0]].concat((nextStory.opt || []).includes(0) && nextStory.parts[1] ? [nextStory.parts[1]] : []) : []; // 다음 판이 짧으면 첫 구간을 뺄 수 있다: 둘째 구간도 본다
    const vb = firstRoles.map((r) => band(r)).filter((b) => b.R != null);
    const all = vb.length ? slots.concat([{ lo: Math.min(...vb.map((b) => b.lo)), hi: Math.min(...vb.map((b) => b.hi)), R: Math.min(...vb.map((b) => b.R)), jump: !!plan.exitJump, dir: null, virtual: true }]) : slots;
    const prevR = prev && prev.lastR != null ? prev.lastR : null;
    const dOf = (i) => (all[i].jump ? 2 : 1);
    for (let it = 0; it < 8; it++) {
      let moved = false;
      for (let i = 0; i < all.length; i++) {
        const pv = i ? all[i - 1].R : prevR;
        if (pv == null) continue;
        const sl = all[i];
        let lo = Math.max(sl.lo, pv - dOf(i));
        let hi = Math.min(sl.hi, pv + dOf(i));
        const same = i > 0 && !sl.virtual && all[i - 1].part === sl.part; // 오르기만 · 내리기만은 그 구간 안에서 (구간에 들어설 때는 이웃 칸 규칙만)
        if (same && sl.dir === 'up') lo = Math.max(lo, Math.min(pv, sl.hi));
        if (same && sl.dir === 'down') hi = Math.min(hi, Math.max(pv, sl.lo));
        if (lo > hi) { const v = pv > sl.hi ? sl.hi : sl.lo; if (v !== sl.R) { sl.R = v; moved = true; } continue; } // 폭과 앞 칸이 안 맞는다: 폭 안에서 앞 칸 쪽 끝으로 (나머지는 뒤에서 앞으로 고칠 때 앞 칸이 맞춘다)
        const v = clamp(sl.R, lo, hi);
        if (v !== sl.R) { sl.R = v; moved = true; }
      }
      for (let i = all.length - 1; i >= 1; i--) {
        const nx = all[i];
        const sl = all[i - 1];
        let lo = Math.max(sl.lo, nx.R - dOf(i));
        let hi = Math.min(sl.hi, nx.R + dOf(i));
        const same = !nx.virtual && nx.part === sl.part;
        if (same && nx.dir === 'up') hi = Math.min(hi, Math.max(nx.R, sl.lo));
        if (same && nx.dir === 'down') lo = Math.max(lo, Math.min(nx.R, sl.hi));
        if (lo > hi) { const v = nx.R > sl.hi ? sl.hi : sl.lo; if (v !== sl.R) { sl.R = v; moved = true; } continue; }
        const v = clamp(sl.R, lo, hi);
        if (v !== sl.R) { sl.R = v; moved = true; }
      }
      if (!moved) break;
    }
    // 꼭대기는 꼭 한 번은 가장 잘게: 끝 칸이 다음 구간으로 떨어지느라 내려와 한 칸도 없으면 그 앞 칸을 올린다 (오르고 → 떨어지기 앞에서 한 칸 숨)
    parts.forEach((pt, pi) => {
      if (pt.role !== 'peak') return;
      const idx = slots.map((sl, i) => (sl.part === pi ? i : -1)).filter((i) => i >= 0);
      if (idx.length < 2 || idx.some((i) => slots[i].R >= slots[i].hi)) return;
      for (let k = idx.length - 2; k >= 0; k--) {
        const i = idx[k];
        const sl = slots[i];
        const pv = i ? slots[i - 1].R : prevR;
        const nx = slots[i + 1];
        if ((pv == null || Math.abs(sl.hi - pv) <= (sl.jump ? 2 : 1)) && (!nx || Math.abs(nx.R - sl.hi) <= (nx.jump ? 2 : 1))) { sl.R = sl.hi; break; }
      }
    });
    // 안전망: 그래도 이웃 칸이 멀면(앞 판은 이미 울리고 있어 못 고친다) 이 칸의 폭을 넓혀 한 칸(정한 경계는 두 칸)으로 잇는다
    for (let i = 0; i < slots.length; i++) {
      const pv = i ? slots[i - 1].R : prevR;
      const sl = slots[i];
      const d = sl.jump ? 2 : 1;
      if (pv == null || Math.abs(sl.R - pv) <= d) continue;
      sl.R = sl.R > pv ? pv + d : pv - d;
      sl.lo = Math.min(sl.lo, sl.R);
      sl.hi = Math.max(sl.hi, sl.R);
    }
    // 4) 마디마다 적는다 (쌓기 · 내려놓기 칸은 그 칸 하나로 못박는다: 빌드업은 정한 길 그대로)
    slots.forEach((sl) => {
      if (sl.dir) { sl.lo = sl.R; sl.hi = sl.R; }
      for (let i = sl.a; i < sl.b; i++) Object.assign(bars[i], { R: sl.R, Rlo: sl.lo, Rhi: sl.hi, Rdir: sl.dir, Rjump: sl.jump, Rslot: sl.a });
    });
    plan.lastR = slots.length ? slots[slots.length - 1].R : null;
    plan.rhythm = slots.map((sl) => ({ a: sl.a, b: sl.b, R: sl.R, lo: sl.lo, hi: sl.hi, dir: sl.dir, jump: sl.jump, role: sl.role, kind: sl.kind, part: sl.part }));
    return plan;
  }
  const RHY_NAMES = ['2분', '4분', '8분', '셋잇단', '16분'];
  // 리듬 줄거리 한 줄 (어색 표시 · 디버그): '4분 4분 · 4분 8분 셋잇단 · 16분'처럼 칸마다, 구간 사이는 점
  const rhythmLine = (plan) => (plan && plan.rhythm ? plan.rhythm.map((s, i) => `${i && s.role !== plan.rhythm[i - 1].role ? '· ' : ''}${(plan.rhyNames || RHY_NAMES)[s.R]}`).join(' ') : ''); // rhyNames: 공부 21차 (연주자 모드의 넷째 칸 이름)

  /* 장면 (scene.js의 목록): 구간 경계마다 다시 고르고(세기가 많이 바뀌면 꼭 바꾸고), 긴 구간은 8마디(쌓기 · 내려놓기)나 8 · 16마디(평평한 구간)마다.
   *  장면의 세기 = 그 동안의 평균 I. fromRel부터 다시 고른다 (재생 중에 드럼 패턴을 바꿔 묶음이 바뀌었을 때) */
  function assignScenes(plan, family, fromRel = 0, rng = Math.random, lastScene = null) {
    const SCN = TT.scene;
    plan.family = family;
    if (!SCN) return plan;
    const { bars, parts, len, C, start } = plan;
    const P = plan.P;
    const MIN = plan.MIN || 4;
    // 장면 칸: 구간마다 하나가 바탕. 긴 구간만 나눈다 (쌓기 · 내려놓기는 열두 마디쯤마다 · 평평한 구간은 스무 마디쯤마다: 일이 너무 자주 일어나지 않게, 12-15)
    const spans = [];
    parts.forEach((pt) => {
      const n = pt.b - pt.a;
      const ramp = !!ROLES[pt.role].ramp;
      const k = Math.max(1, Math.round(n / (ramp ? 12 : 20)));
      let a = pt.a;
      for (let j = 0; j < k; j++) {
        let b = j === k - 1 ? pt.b : Math.round(pt.a + (n * (j + 1)) / k);
        while (b < pt.b && (((start + b) % C) + C) % C % P !== 0) b++; // 바퀴 안의 칸 경계에 맞춘다
        if (pt.b - b < MIN) b = pt.b;
        if (b - a < MIN && j < k - 1) continue;
        spans.push({ a, b, big: a === pt.a, ramp });
        a = b;
        if (a >= pt.b) break;
      }
    });
    let prevScene = fromRel > 0 && bars[fromRel - 1] && bars[fromRel - 1].scene ? bars[fromRel - 1].scene : lastScene && lastScene.family === family ? lastScene.scene : null;
    let firstSpan = plan.first && fromRel === 0;
    spans.forEach((sp) => {
      if (sp.b <= fromRel) return;
      const a = Math.max(sp.a, fromRel);
      let e = 0;
      for (let i = a; i < sp.b; i++) e += bars[i].I;
      e /= sp.b - a;
      const prevE = a > 0 ? bars[a - 1].I : prevScene ? e : e;
      const sc = pickScene({ family, energy: e, prev: prevScene, first: firstSpan && e < -0.2, big: sp.big && Math.abs(e - prevE) >= 0.25, keepOk: !sp.big || Math.abs(e - prevE) < 0.15 }, rng);
      firstSpan = false;
      for (let i = a; i < sp.b; i++) { bars[i].scene = sc; bars[i].span = a; bars[i].spanEnd = sp.b; }
      prevScene = sc;
    });
    plan.lastScene = { family, scene: bars[len - 1].scene || null };
    return plan;
  }
  /* 장면 하나 고르기 (연주자 모드): scene.js의 목록 · 맞음(fit)을 쓰되, 세기가 장면 범위의 가운데에 가까울수록 더 (꼭대기면 라이드 벨 · 탐 같은 뚜렷한 장면이 잘 나오게).
   *  big: 세기가 크게 바뀐 경계 — 앞 장면은 거의 안 나온다. keepOk: 세기가 그대로면 앞 장면이 맞을 때 반쯤은 이어 간다 */
  function pickScene({ family = 'jazz', energy = 0, prev = null, first = false, big = false, keepOk = true } = {}, rng = Math.random) {
    const SCN = TT.scene;
    const list = SCN.SCENES[family] || SCN.SCENES.jazz;
    if (prev && keepOk && !big && SCN.fit(prev, energy) > 0.8 && rng() < 0.5) return list.find((s) => s.id === prev.id) || prev;
    const cands = first ? list.filter((s) => s.first) : list;
    const ws = cands.map((s) => {
      const mid = (s.e[0] + s.e[1]) / 2;
      const half = (s.e[1] - s.e[0]) / 2;
      const near = Math.max(0, 1 - Math.abs(energy - mid) / (half + 0.35));
      return s.w * SCN.fit(s, energy) * (1 + 0.9 * near) * (prev && s.id === prev.id ? (big ? 0.12 : 0.7) : 1) + 1e-4;
    });
    return cands[weighted(rng, cands.map((s, i) => [i, ws[i]]))];
  }

  /* 판의 사건 (주사위로 한 번): 한 번에 바뀌는 경계 · 스톱 타임 · 크래시. 그다음 links가 필인 · 같이 들어가는 1박 · 음역을 셈한다 */
  function marks(plan, rng = Math.random, prev = null) {
    const { bars, parts, len } = plan;
    const MIN = plan.MIN || 4;
    bars.forEach((B) => { B.stop = false; B.crash = false; B.afterStop = false; });
    // 판 첫 마디: 앞 판에서 크게 바뀌었으면 그 경계도 한 번에
    if (prev && Math.abs(bars[0].I - prev.lastI) >= 0.3) bars[0].jump = true;
    links(plan, prev, 0); // 장면이 바뀌는 자리(change)를 먼저 안다
    /* 스톱 타임 (밴드가 1박에 '빵' 치고 쉬고, 기타는 솔로 브레이크): 쌓기 다음 꼭대기의 첫 두 마디(40%) · 긴 꼭대기의 마지막 프레이즈 첫 두 마디(20%).
     *  판마다 하나 (판이 48마디 넘으면 열여섯 마디 넘게 떨어져서 둘까지). 재생 첫 네 마디는 아니게 */
    const maxStops = len >= 48 ? 2 : 1;
    let stops = 0;
    let lastStop = -99;
    parts.forEach((pt, pi) => {
      if (pt.role !== 'peak') return;
      const from = pi > 0 ? parts[pi - 1].role : null;
      const tryAt = (a, p) => {
        if (stops >= maxStops || a - lastStop < 16 || a + 2 >= pt.b || (plan.first && a < 4)) return;
        const sc = bars[a].scene;
        if (!sc || !(sc.stops > 0) || rng() >= p) return;
        bars[a].stop = true; bars[a + 1].stop = true; bars[a + 2].crash = true; bars[a + 2].afterStop = true;
        stops++;
        lastStop = a;
      };
      if (from === 'build') tryAt(pt.a, 0.4);
      if (pt.b - pt.a >= 3 * MIN) tryAt(pt.b - MIN, 0.2);
    });
    // 크래시: 꼭대기 첫 마디(밑에서 올라왔으면) · 한 번에 뛰어오른 첫 마디 · 처음부터 뜨겁게 시작한 판의 첫 마디
    parts.forEach((pt, pi) => {
      const B = bars[pt.a];
      if (B.stop) return;
      const below = pt.a > 0 ? bars[pt.a - 1].I : prev ? prev.lastI : -1;
      if (pt.role === 'peak' && below < 0.55) B.crash = true;
      if (B.jump && B.I > below && B.I >= 0.35) B.crash = true;
      if (pi === 0 && pt.role === 'peak' && (!prev || prev.lastI < 0.55)) B.crash = true;
    });
    links(plan, prev, 0);
    return plan;
  }
  /* 판의 이음 (주사위 없이 다시 셀 수 있다): 장면이 바뀌는 자리 · 블록 안 자리 · 필인 · 같이 들어가는 1박 · 음역. from 판 안 마디부터 */
  function links(plan, prev = null, from = 0) {
    const { bars, len } = plan;
    const MIN = plan.MIN || 4;
    const prevScene = prev && prev.lastScene && prev.lastScene.family === plan.family ? prev.lastScene.scene : null;
    for (let i = from; i < len; i++) {
      const B = bars[i];
      const pvScene = i > 0 ? bars[i - 1].scene : prevScene;
      B.change = !!B.scene && (!pvScene || pvScene.id !== B.scene.id) && (i > 0 || !!prev);
      B.inBlock = B.span != null ? i - B.span : 0;
      B.blockLen = B.spanEnd != null ? B.spanEnd - B.span : MIN;
    }
    // 공부 13차 (발라드 · 보사 드럼): 장면만 바뀌는 자리의 필인을 남길 몫 (plan.sceneFill[장면 묶음], 연주자 모드에서 study.js rules.arrange.sceneFill로. 없으면 늘)
    const keepScene = plan.sceneFill && plan.sceneFill[plan.family] != null ? plan.sceneFill[plan.family] : 1;
    // 필인 (눈맞춤): 장면이 바뀌기 앞 마디 · 세기가 한 번에 바뀌는 경계 앞 마디 · 꼭대기로 들어가기 앞 마디 · 스톱 앞 마디.
    //  판 끝 마디는 다음 판이 크게 다르거나(exitJump) 다음 판 첫 마디에서 장면이 바뀌면(fillNext: 다음 판이 짜일 때 붙인다)
    for (let i = Math.max(0, from - 1); i < len; i++) {
      const B = bars[i];
      const nx = bars[i + 1];
      const sceneOk = !!nx && nx.change && (keepScene >= 1 || hashBar(plan.start + i) < keepScene); // 13차: 장면만 바뀌는 자리의 필인은 장면 묶음마다 몫만 (발라드 · 보사는 0)
      B.fill = !B.stop && (nx ? !!(sceneOk || nx.jump || nx.stop || (nx.crash && nx.role === 'peak')) : !!plan.exitJump || !!B.fillNext);
    }
    // 같이 들어가는 1박 (잼 파트너가 다음 말을 그 박에서 시작): 장면이 바뀌는 마디 · 한 번에 바뀌는 경계 · 꼭대기 첫 마디 · 스톱이 끝나 밴드가 돌아오는 마디
    for (let i = from; i < len; i++) {
      const B = bars[i];
      B.land = !B.stop && !!(B.change || B.jump || (B.crash && i > 0) || B.afterStop);
    }
    // 음역: 기타 세기를 따라 가운데를 올리고 내린다 (꼭대기로 갈수록 높게: 솔로가 올라가며 터진다), 반음 −3 ~ +4
    for (let i = from; i < len; i++) bars[i].lift = clamp(Math.round(bars[i].G * 4), -3, 4);
    return plan;
  }
  /* 재생 중에 드럼 패턴을 바꿔 장면 묶음이 바뀌었을 때: fromRel부터 장면만 새 묶음으로 다시 고르고 이음을 다시 센다 (줄거리 · 세기 · 스톱 · 크래시는 그대로) */
  function rescene(plan, family, fromRel = 0, rng = Math.random, prev = null) {
    assignScenes(plan, family, fromRel, rng, prev && prev.lastScene ? prev.lastScene : null);
    links(plan, prev, fromRel);
    return plan;
  }

  // 판의 마디 하나 → 앱이 읽는 모양 (장면은 scene.js와 같은 꼴: scene · stop · change · inBlock · len · last · nextChange, 지휘는 I · G · kind · peak)
  function barAt(plan, absBar) {
    const i = absBar - plan.start;
    const B = plan.bars[i];
    if (!B) return null;
    const nx = plan.bars[i + 1];
    const pt = plan.parts[B.part];
    return {
      I: B.I, G: B.G, kind: B.kind, peak: B.crash, role: B.role, roleName: ROLES[B.role].name, part: pt, story: plan.story,
      scene: B.scene || null, stop: B.stop, change: B.change, inBlock: B.inBlock, len: B.blockLen, last: B.spanEnd != null && i === B.spanEnd - 1,
      nextChange: nx ? nx.change : false, fill: B.fill, landing: i > 0 ? plan.bars[i - 1].fill && !B.stop : false, land: B.land, lift: B.lift,
      rhythm: B.R != null ? { R: B.R, lo: B.Rlo, hi: B.Rhi, dir: B.Rdir, jump: !!B.Rjump, slot: B.Rslot } : null, // 리듬 줄거리 (12-15 저녁): 잼 파트너가 이 마디에서 시작하는 말의 리듬
      cycle: Math.floor(i / plan.C), cycles: plan.cycles, i, planLen: plan.len,
    };
  }

  /* 판을 마디 d만큼 옮긴 것 (12-15: 기록한 판을 다시 칠 때 — 재생 창의 처음이 달라도 같은 판). 마디 · 구간 · 장면은 판 안 자리라 그대로 함께 쓴다
   *  (재생 중에 고친 장면 · 이음도 기록한 판에 남는다). d는 바퀴의 배수로 (프레이즈 칸이 바퀴 안 자리로 맞춰져 있다) */
  function shift(plan, d) { return plan && d ? Object.assign({}, plan, { start: plan.start + d, end: plan.end + d }) : plan; }
  // 판이 걸친 바퀴 [c0, c1) · 바퀴 수 (바퀴 중간에서 시작했으면 그 바퀴도 센다) · 마디 absBar가 판의 몇째 바퀴인지 (1부터)
  function cyclesOf(plan, absBar = null) {
    const c0 = Math.floor(plan.start / plan.C);
    const c1 = Math.max(c0 + 1, Math.ceil(plan.end / plan.C));
    return { c0, c1, n: c1 - c0, at: absBar == null ? null : Math.max(1, Math.min(c1 - c0, Math.floor(absBar / plan.C) - c0 + 1)) };
  }

  // 사람이 읽는 판 한 줄 (어색 표시 · 디버그): '산 (2바퀴): 잔잔 8 · 쌓기 16 · 꼭대기 8 · 내려놓기 8 → 다음: 계단'
  function describe(plan) {
    if (!plan) return '';
    const cyc = Math.round(plan.cycles * 10) / 10;
    return `${plan.story.name} (${cyc}바퀴): ${plan.parts.map((p) => `${p.name} ${p.b - p.a}`).join(' · ')} → 다음: ${(storyOf(plan.next) || {}).name || ''}`;
  }
  // 세기 줄 (테스트 · 디버그): 마디마다 I를 −1 ~ 1 → 0 ~ 8 글자로
  const curve = (plan) => plan.bars.map((B) => ' ▁▂▃▄▅▆▇█'[clamp(Math.round((B.I + 1) * 4), 0, 8)]).join('');

  TT.arrange = { ROLES, STORIES, storyOf, entryOf, chooseNext, planStory, assignScenes, pickScene, marks, links, rescene, barAt, shift, cyclesOf, describe, curve, r2, rhythmBand, rhythmPath, rhythmLine, RHY_NAMES, RHY_TOP };
})(typeof window !== 'undefined' ? window : globalThis);
