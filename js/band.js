/*
 * band.js — 반주 밴드: 베이스 라인을 칸마다 그때그때 만든다 (규칙 + 확률, 바퀴마다 다르게)
 *  - 1단계 워킹(4분음표)·투필(2분음표), 6단계 스타일별 베이스(발라드·보사·8비트·16비트 펑크·셔플 부기),
 *    4단계 프레이즈 필(필인 마디 끝에서 다음 근음으로 올라가기), 5단계 목표음 반응(베이스 쪽). docs/band.md 6
 *  - 칸 하나는 bassLine()으로 만든다 (walkLine은 워킹·투필 몸통)
 *  - 칸의 첫 박은 근음(C/E처럼 적었으면 그 베이스음). 마지막 박은 다음 칸 첫 음으로 가는 접근음
 *    (반음 아래 35 · 반음 위 25 · 스케일 한 음 25 · 다음 근음의 5도 15, 처음 값). 가운데는 코드톤·스케일 음으로 잇는다
 *  - 1·3박(칸 안 0·2박)은 코드톤이거나 그 자리 스케일의 음. 스케일 밖 음은 2·4박에만
 *    칸의 마지막 접근음이 마디의 1·3박에 떨어질 때도(마디 첫 박에서 시작하는 3박 칸) 스케일·코드톤 접근음만 (at = 칸이 시작하는 마디 안 박)
 *  - 음역 E1~D3 (MIDI 28~50). 이웃한 두 음은 한 옥타브를 넘지 않는다. 같은 음을 연달아 치지 않는다
 *  - 화면도 소리도 없다. 난수는 받아서 쓴다 (실제 연주는 Math.random, 테스트는 고정 난수)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const LN = () => TT.lines;
  const mod = (n, m) => ((n % m) + m) % m;

  const LO = 28; // E1
  const HI = 50; // D3
  const CENTER = 38;
  const APPROACH = [['below', 35], ['above', 25], ['scale', 25], ['fifth', 15]]; // 처음 값

  const pick = (rng, list) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  function weighted(rng, items) { // items: [[값, 무게]]
    const total = items.reduce((n, x) => n + x[1], 0);
    let r = rng() * total;
    for (const x of items) { if ((r -= x[1]) < 0) return x[0]; }
    return items[items.length - 1][0];
  }
  const inRange = (m) => m >= LO && m <= HI;
  // pc의 음 가운데 near에 가장 가까운 것 (음역 안). 같으면 가운데 쪽
  function nearest(pc, near) {
    let best = null;
    for (let m = LO; m <= HI; m++) {
      if (mod(m, 12) !== pc) continue;
      if (best == null || Math.abs(m - near) < Math.abs(best - near) || (Math.abs(m - near) === Math.abs(best - near) && Math.abs(m - CENTER) < Math.abs(best - CENTER))) best = m;
    }
    return best;
  }
  const bassPc = (chord) => (chord.bass ? TH().pcOf(chord.bass) : chord.rootPc);
  const chordPcs = (chord) => new Set(chord.tones.map((t) => t.pc));
  // 그 자리에서 쓸 수 있는 음인지: 코드톤 또는 스케일 음 (어보이드도 스케일 음이다. 스케일 밖만 아니면)
  const inScale = (chord, key, m) => { const t = LN().toneOf(chord, mod(m, 12), key); return !!t && t.kind !== 'out'; };

  /* 칸 하나의 베이스 라인
   *  chord, beats(1~4), next(다음 칸 코드, 모르면 null), key(그 자리의 키), mode 'walk' | 'two', prev(앞 칸의 마지막 음, 처음이면 null), rng,
   *  at(이 칸이 시작하는 마디 안 박 0~3. 접근음이 마디의 1·3박에 오는지 본다)
   *  돌려주는 것 { notes: [{ beat, dur(박), midi, vel(0~1) }], last } */
  function walkLine({ chord, beats = 4, next = null, key, mode = 'walk', prev = null, rng = Math.random, avoid = null, nextAvoid = null, move = 0.5, at = 0, study = null, same = false }) {
    const k = key || { pc: chord.rootPc, mode: 'major' };
    let first = firstNote(bassPc(chord), prev, avoid, mode === 'walk' ? WALK.pull : 0);
    // 9차 (워킹 베이스 공부): 같은 코드가 이어지는 마디의 1박을 가끔 3도로 (실제 스윙 115곡: 근음 62% · 3도 13%, 앱은 근음 78% · 3도 5%)
    if (study && study.cont && same && mode === 'walk' && rng() < study.cont.third) {
      const t3 = chord.tones.find((t) => t.role === 'third');
      const m3 = t3 ? nearestIn(t3.pc, prev == null ? first : prev, LO, HI, avoid) : null;
      if (m3 != null && m3 !== prev) first = m3;
    }
    const notes = [];
    const push = (beat, midi, dur, vel) => notes.push({ beat, dur, midi, vel });
    if (mode === 'two') { // 투필: 2분음표. 3박은 5도(또는 다음 근음 쪽 스케일 음)
      push(0, first, Math.min(2, beats) * 0.94, 0.95);
      if (beats >= 4) push(2, middleTo(chord, k, first, next ? planNext(next, first, nextAvoid) : null, rng, true), 2 * 0.94, 0.85);
      return { notes, last: notes[notes.length - 1].midi };
    }
    push(0, first, 0.9, 0.85);
    if (beats === 1) return { notes, last: first };
    // 워킹 (12-10 다시 씀): 근음에서 다음 칸 첫 음까지를 한 줄로 잇는다. 길을 못 찾으면(음역 끝 등, 거의 없다) 아래의 예전 방식으로
    const line = next ? walkPlan({ chord, key: k, first, beats, next, nextAvoid, rng, move, at, dir: prev == null ? 0 : Math.sign(first - prev), S: study }) : null;
    if (line) {
      line.forEach((m, i) => push(i + 1, m, 0.9, i % 2 === 0 ? 0.95 : 0.85));
      return { notes, last: notes[notes.length - 1].midi };
    }
    const target = next ? planNext(next, first, nextAvoid) : null;
    // 마지막 박(접근음)이 마디의 1·3박이면(3박 칸이 마디 첫 박에서, 2박 칸이 둘째 박에서 시작할 때) 센 박: 스케일·코드톤 접근음만
    const strong = strongBeat(at, beats);
    if (beats === 2) {
      push(1, target != null ? approach(chord, k, first, target, rng, move, strong) : fifthOf(chord, first), 0.9, 0.95);
      return { notes, last: notes[1].midi };
    }
    const z = target != null ? approach(chord, k, null, target, rng, move, strong) : fifthOf(chord, first);
    if (beats === 3) {
      const c = strongNear(chord, k, z, first, rng);
      push(1, c, 0.9, 0.95);
      push(2, approachFix(chord, k, c, z, target, rng, move, strong), 0.9, 0.85);
      return { notes, last: notes[2].midi };
    }
    // 4박: 1 근음 · 2 이음 · 3 코드톤(접근음 가까이) · 4 접근음
    const c = strongNear(chord, k, z, first, rng);
    const b = passing(chord, k, first, c, rng);
    const d = approachFix(chord, k, c, z, target, rng, move, strong);
    push(1, b, 0.9, 0.95);
    push(2, c, 0.9, 0.85);
    push(3, d, 0.9, 0.95);
    return { notes, last: d };
  }
  /* 워킹 한 칸의 나머지 박 (2026-12-10 다시 씀): 근음에서 다음 칸 첫 음까지를 '한 줄'로 잇는다.
   *  예전에는 4박(접근음)을 먼저 뽑고 3박 · 2박을 그 둘레에서 따로 골라서, 방향 없이 근음 둘레를 맴돌거나 크게 뛰었다
   *  (사용자: "기본 블루스 12에 들어가는 베이스는 준수했어. 재즈가 들어가면 아주 바보야").
   *  이제 박마다의 후보(코드톤 · 스케일 음 · 반음 경과음)에서 가장 자연스러운 길을 고른다:
   *   - 걸음: 반음 · 온음이 제일 싸고, 3도는 조금, 4 · 5도와 옥타브는 코드톤으로 갈 때만 쓸 만하게. 같은 음은 안 친다
   *   - 방향: 가던 쪽으로 이어 가는 쪽이 싸다 (크게 뛴 다음에는 돌아오는 쪽)
   *   - 센 박(마디의 1 · 3박)은 코드톤이 먼저이고 스케일 밖 음은 안 온다. 스케일 밖 음은 약한 박에서, 한 칸으로 들어가 가던 쪽으로 반음 풀릴 때만
   *   - 마지막 박은 다음 칸 첫 음으로 들어가는 접근음: 반음 아래 · 반음 위 · 다음 근음의 5도 · 온음 위 · (드물게) 온음 아래.
   *     실제 베이스(Weimar Jazz Database의 스윙 솔로 335개, 박마다 적힌 베이스 음)가 새 근음으로 들어간 걸음:
   *     5도에서 27% · 반음 아래 26% · 반음 위 26% · 온음 위 15% · 온음 아래 5% (이 다섯 가운데)
   *   - 음역: 너무 낮은 데(G1 아래)는 드물게, 가운데(F2 둘레)로 끌린다 (실제 베이스의 가운데 음이 F#2, 열에 아홉이 B1~C#3)
   *  칸마다 성격을 조금씩 달리한다 (바퀴마다 다른 줄이 나오게): 가고 싶은 방향 · 건너뛰는 기운(코드톤으로 3도 · 5도) · 반음 기운.
   *  난수는 그 성격과, 후보마다 조금씩 흔드는 데 쓴다 (같은 난수면 같은 줄). 길이 없으면 null */
  const WALK = { // 값들 (귀로 맞춘 것이 아니라, 지은 줄의 접근음 갈래 · 걸음 · 음역이 실제 베이스와 비슷해지도록 맞춘 처음 값)
    center: 41, jitter: 0.6,           // 음역의 가운데 · 후보마다 흔드는 폭
    rootCenter: 38, pull: 0.5,         // 근음이 끌리는 자리(줄의 가운데보다 낮게: 근음은 줄의 바닥 쪽이다) · 그 세기
    below: 0.15, above: 0.05, fifth: -0.08, wAbove: 0.45, wBelow: 0.8, // 접근음: 반음 아래 · 반음 위 · 다음 근음의 5도 · 온음 위 · 온음 아래
    strongScale: 0.25,                 // 센 박에 코드톤 아닌 스케일 음
    turn: 0.12, wish: 0.12,            // 방향을 바꾸는 값 · 이 칸이 가고 싶은 쪽과 반대로 가는 값 (클수록 한 방향으로 길게 간다)
    semi: 0.12, whole: 0.3, third: 0.35, thirdArp: 0.4, leap: 0.8, leapArp: 0.6, oct: 1.2, // 걸음: 반음 · 온음(×건너뛰는 기운) · 3도 · 4~5도 · 옥타브 (코드톤으로 갈 때)
  };
  function walkPlan({ chord, key, first, beats, next, nextAvoid, rng, move, at, dir, S = null }) {
    const pcs = chordPcs(chord);
    const lo = Math.max(LO, first - 12);
    const hi = Math.min(HI, first + 12);
    const kindOf = (m) => (pcs.has(mod(m, 12)) ? 'ct' : inScale(chord, key, m) ? 'sc' : 'ch');
    const wish = rng() < 0.5 ? 1 : -1; // 이 칸이 가고 싶은 방향
    const arp = rng();                  // 건너뛰는 기운: 클수록 코드톤으로 3도 · 5도를 건너뛴다 (아르페지오), 작으면 한 칸씩 걷는다
    const chrom = rng() * (0.5 + move); // 반음 기운: 클수록 반음 경과음을 쓴다
    const W = S && S.walk ? Object.assign({}, WALK, S.walk) : WALK; // 9차: 공부한 값으로 덮어 쓴다 (연주자 모드)
    // 9차: 6도 ~ 7도(8 ~ 11반음) · 옥타브를 코드톤으로 뛰는 값 (실제 스윙 115곡: 8반음 넘게 7% · 옥타브 2%, 앱은 0)
    const big = (s, ct) => (S && S.big != null && ct && s >= 8 && s <= 11 ? S.big : null);
    const stepCost = (s, ct) => big(s, ct) ?? (s === 1 ? W.semi : s === 2 ? W.whole * arp : s <= 4 ? (ct ? W.third - W.thirdArp * arp : 0.6) : s === 5 || s === 7 ? (ct ? W.leap - W.leapArp * arp : 1.35) : s === 12 ? (ct ? W.oct : 2) : s === 6 ? 1.2 : ct ? 1.4 : 2.4);
    const P = S && S.place ? S.place : null; // 9차: 음역을 실제만큼 넓게 (실제 5 ~ 95%: G#1 ~ D3, 앱은 B1 ~ A#2)
    const place = P ? (m) => (m < P.lo ? 0.8 : m < P.lo + 2 ? 0.3 : m > P.hi ? 0.4 : 0) + P.w * Math.abs(m - WALK.center)
      : (m) => (m < 31 ? 0.8 : m < 33 ? 0.3 : m > 48 ? 0.4 : 0) + 0.025 * Math.abs(m - WALK.center);
    const fifthPc = (() => { const t = chord.tones.find((x) => x.role === 'fifth'); return t ? t.pc : null; })();
    const thirdPc = (() => { const t = chord.tones.find((x) => x.role === 'third'); return t ? t.pc : null; })();
    const seventhPc = (() => { const t = chord.tones.find((x) => x.role === 'seventh' || x.role === 'sixth'); return t ? t.pc : null; })();
    let layer = [{ m: first, dir, leap: false, ch: false, c: 0, back: null, rep: false }];
    for (let j = 1; j < beats; j++) {
      const strong = mod(at + j, 2) === 0; // 마디의 1 · 3박
      const last = j === beats - 1;
      const nx = new Map();
      for (let m = lo; m <= hi; m++) {
        const kind = kindOf(m);
        if (kind === 'ch' && strong) continue;
        let node = (strong ? (kind === 'ct' ? 0 : W.strongScale) : kind === 'ct' ? 0.1 : kind === 'sc' ? 0.05 : last ? 0.05 : 0.55 - 0.5 * chrom) + place(m) + WALK.jitter * rng();
        // 9차: 한 코드 마디의 3박은 5도 쪽 (실제 5도 32% · 7도 6%, 앱은 5도 5% · 7도 34%)
        if (S && S.b3 && mod(at + j, 4) === 2) { const pc = mod(m, 12); if (pc === fifthPc) node += S.b3.fifth; else if (pc === seventhPc) node += S.b3.seventh; else if (S.b3.third && pc === thirdPc) node += S.b3.third; }
        let T = null;
        if (last) { // 접근음: 다음 칸이 실제로 고를 첫 음(T)으로
          T = nextFirst(next, m, nextAvoid, W.pull);
          const d = T - m;
          if (d === 1) node += W.below;       // 반음 아래에서
          else if (d === -1) node += W.above; // 반음 위에서
          else if (mod(m - T, 12) === 7 && Math.abs(d) <= 7) node += W.fifth; // 다음 근음의 5도에서
          else if (d === -2) node += W.wAbove; // 온음 위에서
          else if (d === 2) node += W.wBelow;  // 온음 아래에서
          else if (S && S.apprMore && kind !== 'ch' && (Math.abs(d) === 3 || Math.abs(d) === 4)) node += S.apprMore.third; // 9차: 3도 떨어진 코드톤 · 음계 음에서 (실제 '그 밖' 13%)
          else if (S && S.apprMore && d === 0) node += S.apprMore.same; // 9차: 다음 음을 미리 (실제 4%)
          else continue;
          if (kind === 'ch' && Math.abs(d) !== 1) continue; // 스케일 밖 접근음은 반음으로만
          node += place(T) * 0.5;
        }
        for (const p of layer) {
          const d = m - p.m;
          const s = Math.abs(d);
          // 9차: 같은 음 되풀이는 약한 박(마디의 2 · 4박)으로만, 두 번 잇따라 되풀이하지 않는다 (실제 8%: 1 → 2박 · 3 → 4박이 대부분, 앱은 늘 0)
          if (s === 0 && !(S && S.repeat != null && !strong && !p.rep)) continue;
          if (s > 12) continue;
          if (kind === 'ch' && s > 2) continue; // 스케일 밖 음으로는 한 칸으로 들어간다
          if (s === 0) { // 9차: 같은 음 되풀이 (가던 방향은 그대로 이어 간다)
            const c0 = p.c + node + S.repeat;
            const id0 = m * 3 + (p.dir || 0) + 1;
            const o0 = nx.get(id0);
            if (!o0 || c0 < o0.c) nx.set(id0, { m, dir: p.dir, leap: false, ch: false, c: c0, back: p, rep: true });
            continue;
          }
          const sd = Math.sign(d);
          if (p.ch && (s !== 1 || sd !== p.dir)) continue; // 스케일 밖 경과음은 가던 쪽으로 반음 풀린다 (레–레#–미). 되돌아가거나 온음으로 가지 않는다
          let c = p.c + node + stepCost(s, kind === 'ct');
          if (p.dir && sd !== p.dir) c += p.leap ? -0.2 : W.turn; else if (p.leap) c += 0.4;
          if (!last && sd !== wish) c += W.wish;
          if (p.back && p.back.m === m) c += 0.6; // 두 음을 왔다 갔다 하지 않는다
          if (last && Math.abs(T - m) <= 2 && s <= 2 && Math.sign(T - m) !== sd) c += 0.15; // 접근음에서 꺾이기보다 이어 들어가는 쪽
          const id = m * 3 + sd + 1;
          const o = nx.get(id);
          if (!o || c < o.c) nx.set(id, { m, dir: sd, leap: s >= 5, ch: kind === 'ch', c, back: p, rep: false });
        }
      }
      if (!nx.size) return null;
      layer = [...nx.values()];
    }
    let best = layer[0];
    layer.forEach((p) => { if (p.c < best.c) best = p; });
    const out = [];
    for (let p = best; p.back; p = p.back) out.unshift(p.m);
    return out;
  }
  // 다음 칸을 모를 때(곡 끝) 마지막 박: 5도 (없으면 3도)
  function fifthOf(ch, near) {
    const f = ch.tones.find((t) => t.role === 'fifth') || ch.tones.find((t) => t.role === 'third');
    return nearest(f.pc, near + 5);
  }
  // 칸의 마지막 박이 마디의 1·3박(센 박)인가: at = 칸이 시작하는 마디 안 박(0~3)
  const strongBeat = (at, beats) => mod(at + beats - 1, 2) === 0;
  // 접근음: 다음 첫 음(target)으로 반음 아래·반음 위·스케일 한 음·5도. avoid와 같으면 다른 것으로
  //  strong: 센 박에 오는 접근음은 코드톤이나 그 자리 스케일 음만 (반음 접근이 스케일 밖이면 쓰지 않는다. 9의 규칙: 1·3박은 코드톤이나 스케일 음)
  function approach(chord, key, avoid, target, rng, move = 0.5, strong = false) {
    const fits = (m) => !strong || inScale(chord, key, m) || chordPcs(chord).has(mod(m, 12));
    const reach = (m) => m != null && inRange(m) && m !== avoid && m !== target && (avoid == null || Math.abs(m - avoid) <= 12); // avoid = 바로 앞 음: 한 옥타브 넘게 뛰지 않게 (11-28 밤 더함)
    const opts = APPROACH.map(([kind, w]) => [cand(kind), kind === 'below' || kind === 'above' ? w * (0.6 + 0.8 * move) : w])
      .filter(([m]) => reach(m) && fits(m));
    if (opts.length) return weighted(rng, opts);
    if (strong) { // 스케일 한 음 · 5도가 다 막혔으면 target 가까이의 스케일·코드톤 (2~3반음까지)
      const s = [target - 2, target + 2, target - 1, target + 1, target - 3, target + 3].find((m) => reach(m) && fits(m));
      if (s != null) return s;
    }
    return target + (target - 1 >= LO ? -1 : 1);
    function cand(kind) {
      if (kind === 'below') return target - 1;
      if (kind === 'above') return target + 1;
      if (kind === 'scale') { // 다음 코드 쪽에서 본 스케일 한 음 (위·아래 가운데 스케일에 있는 것, 온음 먼저)
        const c = [target - 2, target + 2, target - 1, target + 1].filter((m) => inRange(m) && inScale(chord, key, m));
        return c.length ? c[0] : null;
      }
      const up = target + 7, down = target - 5; // 다음 근음의 5도
      return inRange(down) ? down : inRange(up) ? up : null;
    }
  }
  // 앞 음(c)과 같아졌으면 접근음을 다시 고른다
  function approachFix(chord, key, c, z, target, rng, move = 0.5, strong = false) {
    if (z !== c) return z;
    if (target == null) return c + (inRange(c + 2) ? 2 : -2);
    return approach(chord, key, c, target, rng, move, strong);
  }
  // 3박(센 박): 코드톤. 접근음 z 가까이(2~5반음), 첫 음과 다르게. 한 옥타브 안
  function strongNear(chord, key, z, first, rng) {
    const pcs = chordPcs(chord);
    const c = [];
    for (let m = LO; m <= HI; m++) {
      if (!pcs.has(mod(m, 12)) || m === z || m === first) continue;
      const dz = Math.abs(m - z);
      if (dz > 5 || Math.abs(m - first) > 12) continue;
      c.push([m, dz >= 2 && dz <= 4 ? 3 : dz === 1 ? 1 : 2]);
    }
    if (c.length) return weighted(rng, c);
    return middleTo(chord, key, first, z, rng, false);
  }
  // 투필의 3박이나 갈 데가 없을 때: 5도 또는 3도 (to 쪽에 가까운 것)
  function middleTo(chord, key, first, to, rng, two) {
    const f = chord.tones.find((t) => t.role === 'fifth') || chord.tones.find((t) => t.role === 'third');
    const near = to == null ? first + 7 : Math.round((first + to) / 2);
    let m = nearest(f.pc, near);
    if (m === first || Math.abs(m - first) > 12 || (to != null && m === to)) m = nearest(chord.tones.find((t) => t.role === 'third').pc, near); // 다음 칸 첫 음과 같으면(Cmaj7 | G7의 G) 3도로
    if (two && to != null && rng() < 0.5) { // 다음 근음 쪽 스케일 한 음 (3박이라 스케일 안 음만)
      const s = [to - 2, to + 2].find((x) => inRange(x) && x !== first && Math.abs(x - first) <= 12 && inScale(chord, key, x) && chordPcs(chord).has(mod(x, 12)));
      if (s != null) m = s;
    }
    return m;
  }
  // 2박(약한 박): 첫 음 a와 3박 c를 잇는다. 사이의 스케일 음·반음(경과음) 먼저, 아니면 이웃 코드톤
  function passing(chord, key, a, c, rng) {
    const lo = Math.min(a, c), hi = Math.max(a, c);
    const opts = [];
    for (let m = Math.max(LO, lo - 3); m <= Math.min(HI, hi + 3); m++) {
      if (m === a || m === c || Math.abs(m - a) > 12 || Math.abs(m - c) > 12) continue;
      const between = m > lo && m < hi;
      const ok = inScale(chord, key, m);
      if (!between && !ok) continue;
      if (!ok && Math.abs(m - c) > 2) continue; // 스케일 밖 경과음은 3박 음으로 반음·온음 안에서 풀린다 (11-28 밤 더함)
      opts.push([m, between ? (ok ? 4 : 2) : 1]);
    }
    return opts.length ? weighted(rng, opts) : a + (inRange(a + 2) ? 2 : -2);
  }

  // ---------- 6단계 스타일별 베이스 · 4단계 프레이즈 필 · 5단계 목표음 반응 (2026-11-28 밤) ----------
  const N = (beat, midi, dur, vel) => ({ beat, dur, midi, vel });
  const roleOf = (chord, role) => chord.tones.find((t) => t.role === role) || null;
  const semi = (chord, role) => { const t = roleOf(chord, role); return t ? mod(t.pc - chord.rootPc, 12) : null; }; // 근음에서 위로 반음 수
  // pc의 음 가운데 [lo, hi] 안에서 near에 가장 가까운 것. avoid는 빼고, near에서 한 옥타브 넘게 떨어진 것도 뺀다. 없으면 null
  function nearestIn(pc, near, lo, hi, avoid) {
    let best = null;
    for (let m = Math.max(LO, lo); m <= Math.min(HI, hi); m++) {
      if (mod(m, 12) !== pc || m === avoid || Math.abs(m - near) > 12) continue;
      if (best == null || Math.abs(m - near) < Math.abs(best - near) || (Math.abs(m - near) === Math.abs(best - near) && Math.abs(m - CENTER) < Math.abs(best - CENTER))) best = m;
    }
    return best;
  }
  // 근음 고르기: near에 가장 가까운 것. avoid(목표음 음높이)가 있으면 다른 옥타브로 (한 옥타브 넘게 뛰어야 하면 그냥 가장 가까운 것)
  function nearestAvoid(pc, near, avoid) {
    if (avoid == null) return nearest(pc, near);
    const m = nearestIn(pc, near, LO, HI, avoid);
    return m == null ? nearest(pc, near) : m;
  }
  // 칸 첫 음(근음) 고르기: 앞 음이 근음의 반음·온음 이웃이면(접근음) 그 근음으로 풀린다(목표음과 같아도: 1박 근음이 먼저).
  //  아니면 앞 음에 가장 가까운 근음인데 목표음과 같은 음높이는 피한다
  //  pull(워킹만, 12-10): 가장 가까운 근음을 고르되 음역의 가운데 쪽으로 조금 끌린다. 5도 접근(솔 → 도)이 늘 4도 위로만 풀리면
  //  근음이 음역 꼭대기에 몰려서 마디 안이 내려가기만 한다: 위쪽이 높으면 5도 아래의 근음으로 내려간다
  function firstNote(pc, prev, avoid, pull = 0) {
    if (prev != null) for (const d of [1, -1, 2, -2]) if (inRange(prev + d) && mod(prev + d, 12) === pc) return prev + d;
    if (pull && prev != null) {
      let best = null;
      let bc = Infinity;
      for (let m = LO; m <= HI; m++) {
        if (mod(m, 12) !== pc || m === avoid || m === prev || Math.abs(m - prev) > 12) continue;
        const c = Math.abs(m - prev) + pull * Math.abs(m - WALK.rootCenter);
        if (c < bc) { bc = c; best = m; }
      }
      if (best != null) return best;
    }
    return nearestAvoid(pc, prev == null ? CENTER : prev, avoid);
  }
  // 다음 칸이 실제로 고를 첫 음 (앞 음 = 이 칸 마지막 음)
  const nextFirst = (next, prev, nextAvoid, pull = 0) => firstNote(bassPc(next), prev, nextAvoid, pull);
  // 다음 칸 첫 음을 어디로 할지 정하기 (from = 이 칸에서 기준이 되는 음). 다음 칸 목표음은 피할 수 있으면 피한다
  const planNext = (next, from, nextAvoid) => nearestAvoid(bassPc(next), from, nextAvoid);
  // 5도(없으면 3도): 첫 음 위(+7 근처)·아래(−5 근처) 가운데 음역 안이고 가운데에 가까운 쪽
  function fifthNear(chord, first) {
    const f = roleOf(chord, 'fifth') || roleOf(chord, 'third');
    const ok = (m) => m != null && m !== first && Math.abs(m - first) <= 12;
    const up = nearest(f.pc, first + 7), down = nearest(f.pc, first - 5);
    if (ok(up) && ok(down)) return Math.abs(up - CENTER) <= Math.abs(down - CENTER) ? up : down;
    return ok(up) ? up : ok(down) ? down : first;
  }
  // m 바로 아래·위의 스케일 음 (1~3반음, 가까운 쪽 먼저)
  function scaleBelow(chord, key, m) { for (const d of [1, 2, 3]) if (inScale(chord, key, m - d)) return m - d; return m - 2; }
  function scaleAbove(chord, key, m) { for (const d of [1, 2, 3]) if (inScale(chord, key, m + d)) return m + d; return m + 2; }

  // 발라드: 2분음표 (1박 근음 · 3박 5도나 3도). 가끔 3박 코드톤 + 4박 접근음
  function lineBallad(c) {
    const { chord, beats, key, first, target, rng, move, at } = c;
    if (beats <= 2) return [N(0, first, beats * 0.95, 0.8)];
    if (beats === 3) return [N(0, first, 2 * 0.95, 0.8), N(2, approach(chord, key, first, target, rng, move, strongBeat(at, beats)), 0.95, 0.7)];
    if (target !== first && rng() < 0.2 + 0.4 * move) {
      const z = approach(chord, key, first, target, rng, move);
      const m = strongNear(chord, key, z, first, rng);
      return [N(0, first, 2 * 0.95, 0.8), N(2, m, 0.95, 0.7), N(3, approachFix(chord, key, m, z, target, rng, move), 0.95, 0.72)];
    }
    const BR = c.study && c.study.ballad && c.study.ballad.b3root; // 20차: 실제 발라드는 한 코드 마디의 3박이 근음 39% (앱 5%): 근음을 되풀이하거나 옥타브로
    if (BR && rng() < BR) { const o2 = rng() < 0.35 ? [first + 12, first - 12].find((x) => inRange(x)) : null; return [N(0, first, 2 * 0.95, 0.8), N(2, o2 != null ? o2 : first, 2 * 0.95, 0.7)]; }
    return [N(0, first, 2 * 0.95, 0.8), N(2, middleTo(chord, key, first, target, rng, true), 2 * 0.95, 0.7)];
  }
  /* 근음만 (12-14 밤, 장면 '근음만 찍는 스윙' 등. 사용자: "스윙인데 근음만 찍을래"): 박마다 근음, 3박에 가끔 옥타브,
   *  마지막 박은 가끔(30%) 다음 근음으로 반음 접근. 칸이 두 박 아래면 근음 하나 */
  function lineRoot(c) {
    const { chord, key, beats, first, target, rng, move, at } = c;
    if (beats < 2) return [N(0, first, beats * 0.95, 0.9)];
    const notes = [];
    for (let b = 0; b < beats; b++) {
      let m = first;
      if (b === 2 && rng() < 0.3) { const o = first + 12 <= HI ? first + 12 : first - 12; if (inRange(o)) m = o; }
      notes.push(N(b, m, 0.9, b === 0 ? 0.95 : 0.84));
    }
    if (target != null && target !== first && rng() < 0.3 + 0.2 * move) notes[notes.length - 1].midi = approach(chord, key, notes[notes.length - 2].midi, target, rng, move, strongBeat(at, beats));
    return notes;
  }
  // 보사노바: 근음–5도. 1박(점4분) 근음 · 2박 뒷박 5도 · 3박(점4분) 5도 · 4박 뒷박 근음 (다음 근음이 다르면 가끔 접근음)
  function lineBossa(c) {
    const { chord, beats, key, first, target, rng, move } = c;
    if (beats === 1) return [N(0, first, 0.9, 0.9)];
    const f = fifthNear(chord, first);
    const pickup = (from) => {
      if (target === first || rng() >= 0.2 + 0.4 * move) return null;
      const z = approach(chord, key, from, target, rng, move);
      return Math.abs(z - from) <= 12 ? z : null;
    };
    if (beats === 2) { const z = pickup(first); return [N(0, first, 1.5 * 0.92, 0.9), N(1.5, z != null ? z : f, 0.5 * 0.85, 0.72)]; }
    // 12차 (보사 공부, 연주자 모드): 2&에 근음도 (실제 보사 MIDI 11곡: 2& 5도 48% · 근음 29%, 앱 5도 92%) · 4박을 4분으로도 (실제 4박 11% · 4& 15%, 앱 4&만)
    const BS = c.study && c.study.bossa ? c.study.bossa : null;
    const two = BS && rng() < BS.root2and ? first : f;
    const on4 = !!BS && beats === 4 && (c.prevB4 != null && rng() < BS.keep ? c.prevB4 : rng() < BS.beat4); // 앞 마디의 모양을 대개 이어 간다 (실제 앞 마디와 같은 리듬 64%)
    const out = [N(0, first, 1.5 * 0.92, 0.9), N(1.5, two, 0.5 * 0.85, 0.72), N(2, f, (beats === 3 || on4 ? 1 : 1.5) * 0.92, 0.82)];
    if (beats === 4) { const z = pickup(f); out.push(on4 ? N(3, z != null && rng() < 0.3 ? z : f, 0.92, 0.76) : N(3.5, z != null ? z : first, 0.5 * 0.85, 0.72)); }
    return out;
  }
  // 8비트: 8분 근음으로 달린다. 다음 근음이 다르면 마지막 8분이 연결음(가끔 둘), 가끔 3박 뒷박이 옥타브·5도
  function lineRock8(c) {
    const { chord, beats, key, first, target, rng, move } = c;
    const n = Math.round(beats * 2);
    const out = [];
    for (let i = 0; i < n; i++) out.push(N(i / 2, first, 0.5 * 0.85, i === 0 ? 0.92 : i % 2 ? 0.66 : 0.82));
    if (beats === 4 && rng() < 0.1 + 0.3 * move) { const pop = first + 12 <= HI && rng() < 0.5 ? first + 12 : fifthNear(chord, first); if (pop !== c.avoid) out[5].midi = pop; }
    if (target !== first && n >= 2 && rng() < 0.5 + 0.5 * move) {
      const z = approach(chord, key, null, target, rng, move);
      if (Math.abs(z - (n >= 2 ? out[n - 2].midi : first)) <= 12) {
        out[n - 1].midi = z;
        if (n >= 4 && rng() < 0.4 * move) { // 연결음 둘: 그 앞에 스케일 한 음 (다음 근음에서 먼 쪽)
          const y = target > z ? scaleBelow(chord, key, z) : scaleAbove(chord, key, z);
          if (inRange(y) && y !== target && Math.abs(y - out[n - 3].midi) <= 12) out[n - 2].midi = y;
        }
      }
    } else if (target === first && n >= 2 && rng() < 0.25 * move) out[n - 1].midi = fifthNear(chord, first);
    return out;
  }
  // 16비트 펑크: 박마다 16분 리듬 칸을 고른다 (x 침 · g 유령음 · . 쉼). 첫 박 첫 16분은 늘 근음
  const FUNK_ONE = [['x...', 20], ['x..x', 24], ['x.x.', 14], ['x.g.', 12], ['xx..', 10], ['x..g', 20]];
  const FUNK_ANY = [['....', 14], ['x...', 14], ['..x.', 18], ['...x', 14], ['x..x', 12], ['.x.x', 6], ['..xx', 8], ['g.x.', 8], ['x.g.', 6]];
  function lineFunk16(c) {
    const { chord, beats, first, target, rng, move } = c;
    const hits = [];
    for (let b = 0; b < beats; b++) {
      const cells = b === 0 ? FUNK_ONE : FUNK_ANY.map(([x, w]) => [x, x === '....' ? w * (1.5 - move) : w * (0.5 + move)]);
      const cell = weighted(rng, cells);
      for (let sub = 0; sub < 4; sub++) if (cell[sub] !== '.') hits.push({ pos: b + sub / 4, ghost: cell[sub] === 'g' });
    }
    // 너무 바쁘지 않게: 4박에 9번까지. 넘으면 뒤에서부터 유령음, 그다음 박 머리가 아닌 음을 뺀다
    const cap = Math.round(beats * 2.25);
    while (hits.length > cap) {
      let i = -1;
      for (let j = hits.length - 1; j > 0 && i < 0; j--) if (hits[j].ghost) i = j;
      for (let j = hits.length - 1; j > 0 && i < 0; j--) if (hits[j].pos % 1 !== 0) i = j;
      hits.splice(i < 0 ? hits.length - 1 : i, 1);
    }
    // 음: 근음·옥타브·♭7(없으면 5도)·5도. 옥타브가 음역 위로 나가면 아래쪽으로 (모두 첫 음에서 한 옥타브 안)
    const up = first + 12 <= HI;
    const fifthTone = roleOf(chord, 'fifth') || roleOf(chord, 'third');
    const fifth = nearest(fifthTone.pc, up ? first + 7 : first - 5);
    const sev = semi(chord, 'seventh') === 10 ? nearest(roleOf(chord, 'seventh').pc, up ? first + 10 : first - 2) : fifth;
    const pal = [[first, 45], [up ? first + 12 : first - 12, 20], [sev, 15], [fifth, 15]].filter(([m], i) => inRange(m) && Math.abs(m - first) <= 12 && (i === 0 || m !== c.avoid));
    let prevM = first;
    const out = hits.map((h, i) => {
      const m = i === 0 ? first : h.ghost ? prevM : weighted(rng, pal.filter(([x]) => Math.abs(x - prevM) <= 12));
      prevM = m;
      return { beat: h.pos, midi: m, ghost: h.ghost && i > 0 };
    });
    const last = out[out.length - 1];
    if (target !== first && out.length > 1 && !last.ghost && last.beat >= beats - 0.5 && rng() < 0.3 + 0.6 * move) {
      const z = target + (rng() < 0.6 ? -1 : 1);
      if (inRange(z) && Math.abs(z - out[out.length - 2].midi) <= 12) last.midi = z;
    }
    return out.map((q, i) => {
      const gap = (i + 1 < out.length ? out[i + 1].beat : beats) - q.beat;
      return N(q.beat, q.midi, q.ghost ? Math.min(0.1, gap * 0.8) : Math.min(i === 0 ? 0.75 : 0.5, gap * 0.8), q.ghost ? 0.3 : i === 0 ? 0.95 : q.beat % 1 === 0 ? 0.85 : 0.75);
    });
  }
  // 셔플 부기: 스윙 8분을 두 번씩. 오름 1·3·5·6(마이너 1·♭3·5·♭7), 같은 코드가 이어지면 다음 마디는 내림(한 옥타브 위 근음부터)
  const BOOGIE = { dom: { up: [0, 4, 7, 9], down: [0, -2, -3, -5] }, min: { up: [0, 3, 7, 10], down: [0, -2, -5, -9] } };
  // 부기를 칠 수 있는 코드: 메이저 3도 + (♭7·6·없음) = 'dom', 마이너 3도 + (♭7·없음) = 'min'. 5도는 완전5도
  function boogieKind(chord) {
    const t3 = semi(chord, 'third'), t5 = semi(chord, 'fifth'), t7 = semi(chord, 'seventh');
    if (t5 != null && t5 !== 7) return null;
    if (t3 === 4 && (t7 == null || t7 === 10 || t7 === 9)) return 'dom';
    if (t3 === 3 && (t7 == null || t7 === 10)) return 'min';
    return null;
  }
  function lineBoogie(c, shape) {
    const { beats, first, target, rng, move, swing } = c;
    const out = [];
    shape.forEach((iv, b) => {
      if (b >= beats) return;
      out.push(N(b, first + iv, swing * 0.9, b === 0 ? 0.9 : 0.8), N(b + swing, first + iv, (1 - swing) * 0.85, 0.6));
    });
    if (target !== first && rng() < 0.3 + 0.4 * move) { // 마지막 8분: 다음 근음으로 반음 접근
      const z = target + (rng() < 0.6 ? -1 : 1);
      if (inRange(z) && Math.abs(z - out[out.length - 2].midi) <= 12) out[out.length - 1].midi = z;
    }
    return out;
  }

  // 4단계 프레이즈 필: 칸 끝 자리들을 다음 칸 첫 음으로 아래에서 올라가는 경과음으로. 마지막 음은 반음 아래나 스케일 한 음 아래
  function fillSpots(style, beats, swing) {
    if (style === 'funk16') return [beats - 0.75, beats - 0.5, beats - 0.25];
    if (style === 'bossa') return beats >= 2 ? [beats - 1, beats - 0.5] : [];
    if (style === 'shuffle') return beats >= 2 ? [beats - 1, beats - 1 + swing] : [];
    if (style === 'rock8') return beats >= 3 ? [beats - 2, beats - 1.5, beats - 1, beats - 0.5] : beats === 2 ? [1, 1.5] : [0.5];
    return beats >= 3 ? [beats - 2, beats - 1] : beats === 2 ? [1] : []; // 워킹·투필·발라드: 4분
  }
  // 런 길이·옥타브·마지막 음(반음 아래 / 스케일 한 음 아래)을 같이 고른다: 긴 런, 다음 칸 목표음이 아닌 착지, 앞 음에서 가까운 출발 순.
  //  런에 이 칸 목표음 음높이는 넣지 않고, 다음 칸이 실제로 그 근음에서 시작하는지도 본다. 돌려주는 것 { notes, from(런 시작 박, 못 하면 null) }
  function fillTail(notes, c, style, next, nextAvoid) {
    const { chord, beats, key, rng, swing } = c;
    const spots = fillSpots(style, beats, swing);
    if (!spots.length || spots[0] <= 0) return { notes, from: null };
    const prefHalf = style === 'funk16' || rng() < 0.6;
    let best = null;
    for (let k = spots.length; k >= 1; k--) {
      const sp = spots.slice(spots.length - k);
      const keep = notes.filter((q) => q.beat < sp[0] - 1e-6);
      if (!keep.length) continue;
      const before = keep[keep.length - 1].midi;
      const T0 = planNext(next, before, nextAvoid);
      [T0, T0 + 12, T0 - 12].forEach((T) => {
        if (T < LO || T > HI) return;
        (style === 'funk16' ? [true] : [prefHalf, !prefHalf]).forEach((half) => {
          const run = [half ? T - 1 : scaleBelow(chord, key, T)];
          while (run.length < k) run.unshift(style === 'funk16' ? run[0] - 1 : scaleBelow(chord, key, run[0]));
          if (run[0] < LO || run[0] === before || run.some((m) => m === c.avoid) || Math.abs(run[0] - before) > 12 || nextFirst(next, run[k - 1], nextAvoid) !== T) return; // 앞 음과 같은 음으로 시작하지 않는다
          const cost = Math.abs(run[0] - before) + (T === nextAvoid ? 100 : 0) + (spots.length - k) * 30 + (half === prefHalf ? 0 : 3);
          if (!best || cost < best.cost) best = { run, sp, keep, cost };
        });
      });
    }
    if (!best) return { notes, from: null };
    const { run, sp, keep } = best;
    const n = sp.length;
    const out = keep.map((q) => Object.assign({}, q, { dur: Math.min(q.dur, (sp[0] - q.beat) * 0.92) }));
    // 런 바로 앞 음이 스케일 밖 경과음이었는데(바꾼 음으로 풀리던 것) 런 첫 음으로 반음·온음 안에서 안 풀리면 가까운 코드톤으로
    if (out.length >= 2) {
      const q = out[out.length - 1];
      const t = LN().toneOf(chord, mod(q.midi, 12), key);
      if ((!t || t.kind === 'out') && Math.abs(run[0] - q.midi) > 2) {
        const pa = out[out.length - 2].midi;
        const m = [...chordPcs(chord)].map((pc) => nearest(pc, q.midi)).filter((x) => x !== c.avoid && x !== pa && x !== run[0] && Math.abs(x - pa) <= 12 && Math.abs(x - run[0]) <= 12) // 앞뒤 음과 같은 음은 안 된다
          .sort((x, y) => Math.abs(x - q.midi) - Math.abs(y - q.midi))[0];
        if (m != null) q.midi = m;
      }
    }
    run.forEach((m, i) => {
      const end = i + 1 < n ? sp[i + 1] : beats;
      out.push(N(sp[i], m, (end - sp[i]) * 0.85, 0.75 + (0.2 * (i + 1)) / n));
    });
    // 워킹: 가끔 마지막 4분을 반음 8분 둘로 (스윙 8분, 위로 이어지게)
    if (style === 'walk' && rng() < 0.4) {
      const a = out[out.length - 1];
      const below = n >= 2 ? run[n - 2] : null;
      const pre = out.length >= 2 ? out[out.length - 2].midi : null;
      if ((below == null || a.midi - 1 > below) && a.midi - 1 >= LO && a.midi - 1 !== c.avoid && (pre == null || (a.midi - 1 !== pre && Math.abs(a.midi - 1 - pre) <= 12))) {
        const at = a.beat;
        out.splice(out.length - 1, 1, N(at, a.midi - 1, swing * 0.9, 0.78), N(at + swing, a.midi, (1 - swing) * 0.85, 0.95));
      }
    }
    return { notes: out, from: sp[0] };
  }

  // 5단계 목표음 반응 (베이스 쪽): 첫 음 뒤의 음이 목표음과 같은 음높이면 옥타브나 이웃 음으로. 다음 칸에 목표음이 있으면 마지막 음을 짧게
  function reactAvoid(notes, c, avoid, next, nextAvoid) {
    if (avoid != null) {
      for (let i = 1; i < notes.length; i++) {
        const q = notes[i];
        if (q.midi !== avoid) continue;
        const a = notes[i - 1].midi, b = i + 1 < notes.length ? notes[i + 1].midi : null;
        const ta = LN().toneOf(c.chord, mod(a, 12), c.key);
        const aOut = !ta || ta.kind === 'out'; // 앞 음이 이 음으로 풀리던 스케일 밖 음이면 바꾼 음도 그 반음·온음 안에
        const fits = (m) => inRange(m) && m !== avoid && Math.abs(m - a) <= (aOut ? 2 : 12) && (b == null || Math.abs(m - b) <= 12);
        const near = [1, -1, 2, -2].map((d) => q.midi + d).filter((m) => chordPcs(c.chord).has(mod(m, 12)) || inScale(c.chord, c.key, m));
        let cands;
        if (i === notes.length - 1 && next && q.beat >= c.beats - 1) { // 마지막 음(접근음 자리): 다음 칸이 실제로 고를 첫 음의 이웃
          cands = [];
          const T0 = planNext(next, a, nextAvoid);
          [T0, T0 + 12, T0 - 12].forEach((T) => {
            if (inRange(T) && T !== nextAvoid) [T - 1, T + 1, T - 2, T + 2].forEach((m) => { if (inRange(m) && nextFirst(next, m, nextAvoid) === T) cands.push(m); });
          });
        } else cands = [];
        cands = cands.concat(mod(q.midi, 12) === bassPc(c.chord) ? [q.midi + 12, q.midi - 12].concat(near) // 근음 페달은 옥타브 먼저
          : near.concat([q.midi + 12, q.midi - 12])); // 나머지는 이웃 코드톤·스케일 음 먼저
        const m = cands.find(fits);
        if (m != null) q.midi = m;
      }
    }
  }
  // 다음 칸에 목표음이 있으면 이 칸 마지막 음(앞당겨 치는 음)을 짧게 끊는다
  function reactShort(notes, c, nextTarget) {
    if (nextTarget == null || notes.length < 2) return;
    const q = notes[notes.length - 1];
    if (q.beat >= c.beats - 1) q.dur = Math.min(q.dur, 0.5, (c.beats - q.beat) * 0.6);
  }
  // 이음매: 마지막 음이 스케일 밖인데 다음 칸이 실제로 고를 첫 음으로 반음·온음(또는 5도)으로 안 풀리면 고친다
  //  (다음 칸 목표음을 피하느라 다음 첫 음의 옥타브가 바뀌는 드문 경우)
  function seam(notes, c, next, avoid, nextAvoid) {
    if (notes.length < 2) return;
    const q = notes[notes.length - 1];
    const t = LN().toneOf(c.chord, mod(q.midi, 12), c.key);
    const nf = nextFirst(next, q.midi, nextAvoid);
    if ((t && t.kind !== 'out') || Math.abs(nf - q.midi) <= 2 || mod(q.midi - nf, 12) === 7) return;
    const a = notes[notes.length - 2].midi;
    const ok = (m) => inRange(m) && m !== avoid && Math.abs(m - a) <= 12;
    const m = [nf - 1, nf + 1, nf - 2, nf + 2].find((x) => ok(x) && nextFirst(next, x, nextAvoid) === nf);
    if (m != null) q.midi = m;
    else { const alt = [a, notes[0].midi].find(ok); if (alt != null) q.midi = alt; } // 없으면 앞 음이나 첫 음을 한 번 더
  }
  // 음이 겹치지 않고 칸 안에서 끝나게
  function tidy(notes, beats) {
    notes.sort((x, y) => x.beat - y.beat);
    notes.forEach((q, i) => {
      const end = i + 1 < notes.length ? notes[i + 1].beat - 0.02 : beats;
      q.dur = Math.max(0.05, Math.min(q.dur, end - q.beat));
    });
    return notes;
  }

  /* 칸 하나의 베이스 (스타일별)
   *  o = { style, chord, beats, next, key, prev(앞 칸 마지막 음), state(앞 칸이 남긴 것), rng, swing(0.5 곧게), fill, target, nextTarget, move }
   *  style: 'walk' 'two' 'ballad' 'bossa' 'rock8' 'funk16' 'shuffle' ('simple'은 app.js가 지금처럼 친다)
   *  next가 null이면 곡 끝('한 번'): 근음 하나를 칸 끝까지. fill: 필인 마디를 끝내는 칸이면 true (4단계)
   *  target / nextTarget: 이 칸 / 다음 칸 목표음의 MIDI (작곡에서 반응을 켰을 때만, 아니면 null). move: 움직임 0~1 (처음 값 0.5)
   *  돌려주는 것 { notes: [{ beat(칸 안 박, 스윙 반영), dur(박), midi, vel }], last, state } */
  function bassLine(o) {
    const { style = 'walk', chord, beats = 4, next = null, key, prev = null, state = null, rng = Math.random, swing = 0.5, fill = false, target = null, nextTarget = null, move = 0.5, at = 0, study = null } = o; // study: 9차 워킹 베이스 규칙 (연주자 모드, js/study.js rules.bass). 연주자 모드와 study.js는 12-17 밤에 지워서 지금은 넘기는 곳이 없다 (늘 null = 예전 그대로)
    const k = key || { pc: chord.rootPc, mode: 'major' };
    const avoid = target != null && inRange(target) ? target : null;
    const nextAvoid = nextTarget != null && inRange(nextTarget) ? nextTarget : null;
    const bp = bassPc(chord);
    const near = prev == null ? CENTER : prev;
    const st = { boogie: null, rootPc: bp, sym: chord.symbol };
    const same = !!(state && state.sym === chord.symbol); // 앞 칸과 같은 코드가 이어진다
    const first = firstNote(bp, prev, avoid);
    if (next == null) return { notes: [N(0, first, beats, 0.9)], last: first, state: st };
    const c = { chord, beats, key: k, first, target: planNext(next, first, nextAvoid), rng, move, swing, avoid, at, study, prevB4: state && state.b4 != null ? state.b4 : null };
    const walk = (mode, S = study) => walkLine({ chord, beats, next, key: k, mode, prev, rng, avoid, nextAvoid, move, at, study: S, same }).notes;
    let notes = null;
    let used = style;
    if (style === 'two') { notes = walk(fill ? 'walk' : 'two'); if (fill) used = 'walk'; }
    else if (style === 'ballad') { // 11차 (발라드 공부, 연주자 모드): 세질수록 4분 워킹으로 (실제 발라드 MIDI 43곡: 4박 워킹 마디 39% · 2분 34%, 앱은 늘 2분)
      const BW = study && study.ballad ? study.ballad : null;
      if (BW && beats === 4 && rng() < lerpT(BW.walkP, o.energy || 0)) { notes = walk('walk', BW.walkS ? Object.assign({}, study, BW.walkS, { walk: Object.assign({}, study.walk, BW.walkS.walk || {}) }) : study); used = 'walk'; } else notes = lineBallad(c); // 20차: 발라드 워킹은 4 · 5도로 뛰기 · 같은 음 되풀이가 더 잦다 (BW.walkS)
    }
    else if (style === 'bossa') { notes = lineBossa(c); st.b4 = notes.some((n) => n.beat === 3); } // 12차: 4박을 4분으로 친 마디인지 (다음 마디가 대개 잇는다)
    else if (style === 'root') notes = lineRoot(c);
    else if (style === 'rock8') notes = lineRock8(c);
    else if (style === 'funk16') notes = lineFunk16(c);
    else if (style === 'shuffle') {
      const kind = bp === chord.rootPc ? boogieKind(chord) : null;
      const keep = !!(state && state.boogie && state.free && state.rootPc === bp); // 앞 칸이 같은 근음 부기였고 접근음 없이 끝났다
      if (kind && beats === 4 && rng() < (keep ? 0.92 : 0.7)) {
        const want = keep && state.boogie === 'up' ? 'down' : 'up';
        const other = want === 'up' ? 'down' : 'up';
        const span = (d) => [LO - Math.min(...BOOGIE[kind][d]), HI - Math.max(...BOOGIE[kind][d])];
        // 그 방향의 음이 다 코드톤이나 그 자리 스케일 음이어야 한다 (VI7처럼 ♭13 자리면 6도가 밖이라 부기를 안 한다)
        const fits = (m, d) => m >= span(d)[0] && m <= span(d)[1] && BOOGIE[kind][d].every((iv) => chordPcs(chord).has(mod(m + iv, 12)) || inScale(chord, k, m + iv));
        let f = null, dir = null;
        // 같은 코드가 이어지면 앞 칸이 접근음을 치지 않았으니 옥타브를 골라 오름·내림을 번갈아
        if (keep) { f = nearestIn(bp, near, span(want)[0], span(want)[1], avoid); dir = want; if (f != null && !fits(f, want)) f = null; }
        // 코드가 바뀌었으면 앞 칸 접근음이 노린 근음 그대로, 음역에 맞는 방향으로
        if (f == null) { f = first; dir = fits(first, want) ? want : fits(first, other) ? other : null; }
        if (dir) {
          notes = lineBoogie(Object.assign({}, c, { first: f, target: planNext(next, f, nextAvoid) }), BOOGIE[kind][dir]);
          st.boogie = dir;
          st.patternLast = f + BOOGIE[kind][dir][3];
        }
      }
      if (!notes) { notes = walk('walk'); used = 'walk'; } // 블루스 워킹
    } else notes = walk('walk');
    reactAvoid(notes, c, avoid, next, nextAvoid); // 목표음 음높이 피하기 먼저, 그다음 필(필은 목표음 음높이를 넣지 않는다)
    let fillFrom = null;
    if (fill) ({ notes, from: fillFrom } = fillTail(notes, c, used, next, nextAvoid));
    seam(notes, c, next, avoid, nextAvoid);
    reactShort(notes, c, nextTarget);
    tidy(notes, beats);
    // 다음 칸이 옥타브를 마음대로 골라도 되는지: 부기 무늬 그대로 끝났다(접근음·필 없음)
    st.free = !!st.boogie && !fill && notes[notes.length - 1].midi === st.patternLast;
    delete st.patternLast;
    return { notes, last: notes[notes.length - 1].midi, state: st, fillFrom, style: used }; // style: 실제로 친 모양 (발라드가 워킹으로 쳤으면 'walk': 데드 노트 · 8분 스킵이 그 모양으로)
  }

  /* 어떤 스타일로 칠지. style = 설정 'simple' | 'auto'(드럼 패턴 따라). 드럼 소리를 꺼도 패턴을 따른다
   *  내 패턴·편집한 패턴은 스윙 느낌이면 워킹, 아니면 8비트 */
  const STYLE_OF = { swing: 'walk', hat24: 'walk', two: 'two', shuffle: 'shuffle', ballad: 'ballad', bossa: 'bossa', rock8: 'rock8', funk16: 'funk16' };
  const STYLE_NAMES = { root: '근음만', simple: '단순 (1·5도)', walk: '워킹', two: '투필 (2분음표)', shuffle: '셔플 (부기·블루스 워킹)', ballad: '발라드 (2분음표)', bossa: '보사 (근음–5도)', rock8: '8비트 (8분 근음)', funk16: '펑크 (16분)' };
  function bassMode(style, drumPattern, feel) {
    if (style !== 'auto') return 'simple';
    if (STYLE_OF[drumPattern]) return STYLE_OF[drumPattern];
    return feel === 'swing' ? 'walk' : 'rock8';
  }

  /* 데드 노트 (12-14, 퀄리티 올리기): 워킹 · 투필에서 가끔 박 끝 셋잇단 자리에 짧고 약한 음(손가락으로 죽인 소리)을 끼워 다음 음으로 굴러 들어간다.
   *  앞 음을 그만큼 짧게 하고, 끼우는 음은 다음 음과 같은 높이(실제 베이시스트의 '레이크'). 에너지가 높을수록 잦다. 칸의 마지막 음 뒤에는 안 넣는다 */
  /* 9차 (워킹 베이스 공부): 8분 스킵 — 박 음 뒤 셋잇단 셋째 자리(스윙 엇박)에 보통 세기로 한 음 더 (실제 스윙 MIDI 93곡: 마디당 0.95개 가운데값,
   *  빠를수록 적다 ♩110 1.19 · 150 0.98 · 190 0.63 · 그 위 0.18. 같은 음 24% · 옥타브 아래 21% · 다음 음으로 이끄는 음 나머지, 1 · 4박 뒤가 가장 많다).
   *  예전 데드 노트(작게 · 다음 음과 같은 음)는 그대로 두고, 스킵을 넣은 자리에는 데드 노트를 안 넣는다 */
  const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return T[i - 1][1] + ((T[i][1] - T[i - 1][1]) * (x - T[i - 1][0])) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; };
  function skipNote(q, nx, rng, K) {
    const down = q.midi - 12 >= LO; // 옥타브 아래가 음역 밖이면 그 몫은 이끄는 음으로
    const r = rng() * (K.same + (down || nx ? K.octDown : 0) + (nx ? K.lead : 0));
    if (r < K.same) return q.midi;
    if (r < K.same + K.octDown && down) return q.midi - 12;
    if (!nx) return q.midi;
    const z = nx.midi; // 다음 음으로 이끄는 음: 반음 · 온음 옆, 다음 음의 옥타브, 다음 음의 5도 (실제: 반음 8% · 온음 6% · 옥타브 7% · 그 밖 32%)
    const c = [[z - 1, 3], [z + 1, 3], [z - 2, 2], [z + 2, 2], [z - 12, 2], [z + 12, 1], [z - 7, 2], [z + 5, 2]].filter(([m]) => m >= LO && m <= HI && m !== q.midi);
    if (!c.length) return q.midi;
    let r2 = rng() * c.reduce((a, x) => a + x[1], 0);
    for (const [m, w] of c) { r2 -= w; if (r2 < 0) return m; }
    return c[c.length - 1][0];
  }
  function ghosts(notes, style, rng = Math.random, energy = 0, o = null) { // o = { study 9차 규칙, bpm, at 칸이 시작하는 마디 안 박 }
    if (style !== 'walk' && style !== 'two') return notes;
    const BG = o && o.ballad && o.study && o.study.ballad && o.study.ballad.antic ? o.study.ballad.antic : null; // 20차: 발라드 (실제: 박 사이 음의 98%가 보통 세기 · 다음 박 음을 미리 치는 것 32%)
    const p = BG ? BG.p + BG.pE * Math.max(0, energy) : 0.06 + 0.1 * Math.max(0, energy);
    const SK = o && o.study && o.study.skips && style === 'walk' ? o.study.skips : null;
    const sp = SK ? lerpT(SK.rate, o.bpm || 140) * (0.6 + 0.2 * (1 + Math.max(-1, Math.min(1, energy)))) : 0; // 잔잔하면 0.6배 · 꼭대기면 그대로
    const out = [];
    notes.forEach((q, i) => {
      out.push(q);
      const nx = notes[i + 1];
      if (SK && q.dur >= 0.7 && (!nx || nx.beat - q.beat >= 0.99)) { // 박 음 뒤 (다음 음이 한 박 뒤거나 칸의 끝)
        const k = Math.floor(((((o.at || 0) + q.beat) % 4) + 4) % 4); // 마디 안 몇째 박 뒤
        if (rng() < sp * SK.at[k]) { // 박마다 몫 (1 · 4박 뒤가 많다): 마디당 평균 sp개
          const at = q.beat + 2 / 3;
          q.dur = Math.min(q.dur, 0.6);
          out.push({ beat: at, dur: 0.28, midi: skipNote(q, nx, rng, SK.kinds), vel: (q.vel || 0.9) * 0.82, skip: true });
          return;
        }
      }
      if (!nx || nx.beat - q.beat < 0.99 || rng() >= p) return;
      const at = nx.beat - 1 / 3;
      if (at <= q.beat + 0.3) return;
      q.dur = Math.min(q.dur, at - q.beat - 0.02);
      out.push(BG ? { beat: at, dur: 0.28, midi: nx.midi, vel: (q.vel || 0.9) * BG.vel, skip: true } : { beat: at, dur: 0.2, midi: nx.midi, vel: Math.min(0.42, (q.vel || 0.9) * 0.42), ghost: true });
    });
    return out;
  }

  TT.band = { LO, HI, STYLE_NAMES, WALK, walkLine, walkPlan, bassLine, bassMode, fillSpots, pick, ghosts };
})(typeof window !== 'undefined' ? window : globalThis);
