/*
 * engine.js — 목표음 선택 엔진
 *  후보: 포지션(프렛 범위) 안에서 지금 코드의 코드톤이 나오는 모든 자리
 *  고르는 방식은 두 가지
 *  [무작위] 1) 규칙: 같은 음은 maxRepeat번까지만 연속 / 같은 코드가 이어지면 다른 음
 *           2) 점수: 역할 보너스 − 음 거리 − 손 이동 − 음역 이탈 − 지난 반복 때와 같은 음
 *           3) 선택: 점수를 확률로 바꿔 뽑는다(소프트맥스). 다양성 = 온도
 *  [규칙]   쓸 음(가이드톤·모든 코드톤·근음·3도·7도) × 움직임(상행·하행·왕복·가까운 음)
 *           고른 경우들을 정한 바퀴 수마다 차례로 돌린다. 난수를 쓰지 않아서 설정이 같으면 줄도 같다
 *  [코치]   뼈대는 규칙 방식(가이드톤 · 가까운 음), 단계는 마디 번호로 정한다 (단계와 재료는 coach.js)
 *  [멜로디] 탐구에서 만든 멜로디(코드마다 음 하나)를 그대로 목표음으로. 높이만 앞 목표음에 가깝게 고른다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  const DEFAULTS = Object.freeze({
    mode: 'random',         // 'random' = 점수를 확률로 바꿔 뽑기, 'rule' = 정한 규칙대로
    guideWeight: 2.0,       // 가이드톤(3도·7도) 보너스
    rootWeight: 0.4,        // 근음 보너스
    fifthWeight: 0,         // 5도 보너스
    closeWeight: 1.0,       // 가까운 음 선호 (음 거리 비용 배수)
    temperature: 0.9,       // 다양성. 낮으면 1등만, 높으면 골고루
    maxRepeat: 2,           // 같은 음이 연속으로 나올 수 있는 최대 횟수 (2 = 공통음 한 번 유지)
    maxLeap: 7,             // 한 번에 최대 도약(반음, 기본 완전5도). 0 = 제한 없음. 이 안에 다른 음이 없으면 멀리 뛰지 않고 같은 음을 한 번 더
                            // (무작위·가까운 음·코치에 쓴다. 상행·하행·왕복은 범위 끝에서 뛰는 게 규칙이라 안 쓴다)
    loopRepeatPenalty: 0.8, // 지난 반복의 같은 코드 자리와 같은 음이면 감점
    moveWeight: 0.35,       // 앞 목표음에서 3프렛 넘게 움직이면 1프렛당 감점
    rangeWeight: 0.1,       // 포지션 음역 중심에서 장6도(9반음) 넘게 벗어나면 반음당 감점
    startPull: 0.08,        // 첫 목표음: 음역 중심에서 반음당 감점
    openPenalty: 0.4,       // 전체 지판에서 개방현 감점 (0~3프렛 범위를 직접 고르면 감점 없음)
    ruleTones: Object.freeze(['guide', 'all']), // 규칙 방식: 쓸 음 (RULE_TONES의 id)
    ruleMotions: Object.freeze(['up', 'down']), // 규칙 방식: 움직임 (RULE_MOTIONS의 id)
    ruleLoops: 2,           // 규칙 방식: 경우 하나를 몇 바퀴씩 이어 갈지
    coachStage: 'all',      // 코치 방식: 'all' = 단계를 차례로, 단계 id = 그 단계만 (coach.js의 STAGES)
    coachBars: 4,           // 코치 방식: 단계 하나를 몇 마디씩
  });

  /* 규칙 방식의 쓸 음. noun은 설명 문장에 들어가는 이름.
   * sus의 4도와 6화음의 6도는 각각 3도·7도 자리로 친다 (theory.js의 역할 그대로) */
  const RULE_TONES = Object.freeze([
    { id: 'guide', name: '가이드톤', noun: '가이드톤', test: (t) => t.guide },
    { id: 'all', name: '모든 코드톤', noun: '코드톤', test: () => true },
    { id: 'root', name: '근음', noun: '근음', test: (t) => t.role === 'root' },
    { id: 'third', name: '3도', noun: '3도', test: (t) => t.role === 'third' },
    { id: 'seventh', name: '7도', noun: '7도', test: (t) => t.role === 'seventh' },
  ]);
  const RULE_MOTIONS = Object.freeze([
    { id: 'up', name: '상행' },        // 앞 음보다 높은 음 중 가장 낮은 음. 위가 없으면 맨 아래로
    { id: 'down', name: '하행' },      // 앞 음보다 낮은 음 중 가장 높은 음. 아래가 없으면 맨 위로
    { id: 'updown', name: '왕복' },    // 올라가다 위가 없으면 내려가고, 아래가 없으면 다시 올라간다
    { id: 'near', name: '가까운 음' }, // 가장 가까운 음 (공통음 포함)
  ]);

  // 고른 쓸 음 × 움직임 → 경우 목록. 쓸 음이 바깥, 움직임이 안쪽 순서 (가이드톤 상행 → 가이드톤 하행 → …)
  function ruleCases(params) {
    const p = Object.assign({}, DEFAULTS, params);
    const pick = (list, ids, fallback) => {
      const got = list.filter((x) => Array.isArray(ids) && ids.includes(x.id));
      return got.length ? got : list.filter((x) => fallback.includes(x.id));
    };
    const tones = pick(RULE_TONES, p.ruleTones, DEFAULTS.ruleTones);
    const motions = pick(RULE_MOTIONS, p.ruleMotions, DEFAULTS.ruleMotions);
    const out = [];
    tones.forEach((t) => motions.forEach((m) => {
      out.push({ id: `${t.id}-${m.id}`, tones: t, motion: m, label: `${t.name} · ${m.name}` });
    }));
    return out;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 음 거리 비용: 반음이 가장 싸고, 같은 음 유지(공통음)·온음이 그다음, 단3도부터는 반음마다 커진다
  function intervalCost(d) {
    if (d === 0) return 0.6;
    if (d === 1) return 0.3;
    if (d === 2) return 0.7;
    return 1.2 + 0.5 * (d - 3);
  }

  function roleBonus(role, p) {
    if (role === 'third' || role === 'seventh') return p.guideWeight;
    if (role === 'root') return p.rootWeight;
    return p.fifthWeight;
  }

  // 손 이동 비용: 앞 목표음 프렛(hand)에서 3프렛 넘게 움직이면 크게, 그 안에서는 조금. 전체 지판의 개방현도 조금
  function moveCost(c, hand, position, p) {
    const handMove = Math.abs(c.fret - hand);
    return p.moveWeight * Math.max(0, handMove - 3) + 0.05 * handMove
      + (position.type === 'all' && c.fret === 0 ? p.openPenalty : 0);
  }

  const sameHarmony = (a, b) => a.rootPc === b.rootPc && a.quality === b.quality;
  // 도약 한도 안인지 (maxLeap 0 = 제한 없음)
  const withinLeap = (d, p) => !(p.maxLeap > 0) || Math.abs(d) <= p.maxLeap;

  // 마지막 목표음이 몇 번 연속인지
  function runLength(steps) {
    if (!steps.length) return 0;
    const m = steps[steps.length - 1].target.midi;
    let r = 0;
    for (let i = steps.length - 1; i >= 0 && steps[i].target.midi === m; i--) r++;
    return r;
  }

  // 앞 목표음에서 어떻게 움직였는지 (short = 표용 짧은 말)
  function motionText(fromMidi, toMidi, short) {
    if (fromMidi == null) return short ? '시작' : '첫 목표음';
    const d = toMidi - fromMidi;
    const a = Math.abs(d);
    if (a === 0) return short ? '공통음' : '같은 음 유지 (공통음)';
    const dir = short ? (d > 0 ? '↑' : '↓') : d > 0 ? ' 위로' : ' 아래로';
    const size = a === 1 ? '반음' : a === 2 ? '온음' : a === 12 ? '옥타브' : `${a}반음`;
    return size + dir;
  }

  function decorate(c) {
    return Object.assign({}, c, {
      name: TT.fretboard.noteName(c.midi, c.tone.spell),
      place: TT.fretboard.placeLabel(c.string, c.fret),
    });
  }

  // 받침이 있으면 a, 없으면 b를 붙인다 (가이드톤이 / 3도가)
  function josa(word, a, b) {
    const code = word.charCodeAt(word.length - 1) - 0xac00;
    return word + (code >= 0 && code <= 11171 && code % 28 ? a : b);
  }

  // target에 가장 가까운 후보. 거리가 같으면 범위 가운데(center) 쪽, 그래도 같으면 낮은 음
  function nearestTo(list, target, center) {
    let best = null;
    for (const c of list) {
      if (!best) { best = c; continue; }
      const d = Math.abs(c.midi - target) - Math.abs(best.midi - target);
      const e = Math.abs(c.midi - center) - Math.abs(best.midi - center);
      if (d < 0 || (d === 0 && (e < 0 || (e === 0 && c.midi < best.midi)))) best = c;
    }
    return best;
  }

  /* 규칙대로 하나 고르기. options = 쓸 음의 음높이들 (오름차순, 음높이마다 자리 하나)
   * 돌려주는 것: pick, dir(+1 올라가는 중 / −1 내려가는 중), tie(가까운 음에서 거리가 같은 후보가 있었는지),
   * event: start 첫 음 / step 규칙대로 / wrap 범위 끝이라 반대쪽 끝으로 / turn 범위 끝이라 방향 바꿈 /
   *        hold 같은 음 유지 / stuck 다른 후보가 없음 */
  function chooseByRule(motion, options, { prevMidi, prevDir, center, blocked }) {
    const lo = options[0];
    const hi = options[options.length - 1];
    if (prevMidi == null) {
      if (motion === 'down') return { pick: hi, dir: -1, event: 'start' };
      if (motion === 'near') return { pick: nearestTo(options, center, center), dir: 0, event: 'start' };
      return { pick: lo, dir: 1, event: 'start' };
    }
    const above = options.find((c) => c.midi > prevMidi); // 위로 가장 가까운 음
    let below = null;                                     // 아래로 가장 가까운 음
    for (const c of options) if (c.midi < prevMidi) below = c;
    // 상행·하행: 범위 끝이면 반대쪽 끝으로. 그 끝이 앞 음이면 후보가 앞 음 하나뿐인 것
    const wrapTo = (end, dir) => ({ pick: end, dir, event: end.midi === prevMidi ? 'stuck' : 'wrap' });
    if (motion === 'up') return above ? { pick: above, dir: 1, event: 'step' } : wrapTo(lo, 1);
    if (motion === 'down') return below ? { pick: below, dir: -1, event: 'step' } : wrapTo(hi, -1);
    if (motion === 'updown') {
      let dir = prevDir < 0 ? -1 : 1;
      let event = 'step';
      if (dir > 0 && !above) { dir = -1; event = 'turn'; } else if (dir < 0 && !below) { dir = 1; event = 'turn'; }
      const pick = dir > 0 ? above : below;
      return pick ? { pick, dir, event } : { pick: lo, dir, event: 'stuck' };
    }
    // 가까운 음: 앞 음을 다시 칠 수 없으면(같은 코드가 이어짐·같은 음 연속 제한) 앞 음은 뺀다
    const pool = blocked && options.length > 1 ? options.filter((c) => c.midi !== prevMidi) : options;
    const pick = nearestTo(pool, prevMidi, center);
    const dist = Math.abs(pick.midi - prevMidi);
    const tie = pool.some((c) => c !== pick && Math.abs(c.midi - prevMidi) === dist);
    const dir = Math.sign(pick.midi - prevMidi) || prevDir || 0;
    return { pick, dir, event: pick.midi === prevMidi ? 'hold' : 'step', tie };
  }

  // 규칙 방식에서 이 음을 고른 이유 (화면용 한 줄)
  function ruleReason(rule, r, { prevName, fallback, blockedWhy }) {
    const noun = fallback === 'guide' ? '가이드톤' : fallback === 'all' || fallback === 'near' ? '코드톤' : rule.tones.noun;
    const m = rule.motion.id;
    if (r.event === 'start') {
      if (m === 'down') return `범위 안 ${noun} 중 가장 높은 음에서 시작`;
      if (m === 'near') return `범위 가운데에 가장 가까운 ${noun}에서 시작`;
      return `범위 안 ${noun} 중 가장 낮은 음에서 시작`;
    }
    const higher = `${prevName}보다 높은 ${noun} 중 가장 낮은 음`;
    const lower = `${prevName}보다 낮은 ${noun} 중 가장 높은 음`;
    const none = (side) => `${prevName}보다 ${side} ${josa(noun, '이', '가')} 범위에 없어서`;
    if (r.event === 'wrap') return r.dir > 0 ? `${none('높은')} 맨 아래 음으로` : `${none('낮은')} 맨 위 음으로`;
    if (r.event === 'turn') return r.dir < 0 ? `${none('높은')} 내려가기 시작: ${lower}` : `${none('낮은')} 올라가기 시작: ${higher}`;
    if (r.event === 'stuck') return `범위 안에 다른 ${josa(noun, '이', '가')} 없어서 같은 음`;
    if (m === 'up') return higher;
    if (m === 'down') return lower;
    if (m === 'updown') return r.dir > 0 ? `올라가는 중: ${higher}` : `내려가는 중: ${lower}`;
    let s = `${prevName}에서 가장 가까운 ${noun}`;
    if (r.event === 'hold') s += ', 같은 음 유지';
    if (blockedWhy) s += `, ${blockedWhy}`;
    if (r.tie) s += ', 거리가 같아서 범위 가운데 쪽';
    return s;
  }

  class TargetEngine {
    // melody: 멜로디 방식에서 코드(slot)마다 칠 음 [{ pc }] — 길이가 slots와 같을 때만 쓴다
    constructor({ slots, position, moveMode = 'fixed', params = {}, seed = 1, key = null, melody = null }) {
      if (!slots || !slots.length) throw new Error('진행이 비어 있어요');
      this.slots = slots;
      this.melody = Array.isArray(melody) && melody.length === slots.length && melody.every((m) => m && Number.isInteger(m.pc)) ? melody : null;
      this.key = key; // 진행의 키 { pc, mode } — 키 기준 코드 스케일(코치 재료·스케일 보기)에 쓴다
      this.barCount = slots.reduce((m, s) => Math.max(m, (s.bar || 0) + 1), 1); // 한 바퀴의 마디 수
      this.basePosition = position;
      this.moveMode = position.type === 'all' ? 'fixed' : moveMode;
      this.setParams(params, 0);
      this.reroll(0, seed);
      this.loopPositions = [position];
    }

    // keep번째 이후 목표음을 버리고 새 난수로 다시 뽑게 한다
    reroll(keep, seed) {
      this.seed = seed >>> 0;
      this.rng = mulberry32(this.seed);
      this.truncate(keep);
    }
    setParams(params, keep) {
      this.params = Object.assign({}, DEFAULTS, params);
      this.cases = ruleCases(this.params);
      this.truncate(keep);
    }
    truncate(keep) {
      if (!this.steps) this.steps = [];
      keep = Math.max(0, Math.floor(keep));
      if (keep < this.steps.length) this.steps.length = keep;
      if (this.loopPositions) {
        const loopsKept = Math.ceil(keep / this.slots.length);
        this.loopPositions.length = Math.max(1, Math.min(this.loopPositions.length, loopsKept));
      }
    }

    positionFor(loop) {
      while (this.loopPositions.length <= loop) {
        const prev = this.loopPositions[this.loopPositions.length - 1];
        const start = TT.positions.nextStart(prev.start, this.moveMode, this.rng);
        this.loopPositions.push(start === prev.start ? prev : TT.positions.windowAt(start, prev.strings));
      }
      return this.loopPositions[loop];
    }

    // 규칙 방식: loop번째 바퀴에 쓸 경우
    ruleFor(loop) {
      const per = Math.max(1, Math.floor(this.params.ruleLoops) || 1);
      const n = this.cases.length;
      const i = Math.floor(loop / per) % n;
      return Object.assign({}, this.cases[i], {
        caseIndex: i, caseCount: n, loopInCase: loop % per, loopsPerCase: per,
        next: n > 1 ? this.cases[(i + 1) % n].label : null,
      });
    }

    // 코치 방식: 이 코드가 놓인 마디의 단계, 뼈대 규칙은 모든 단계가 같다
    coachRuleFor(loop, slot) {
      const globalBar = loop * this.barCount + (slot.bar || 0);
      const st = TT.coach.stageAt(globalBar, this.params);
      const tones = RULE_TONES.find((t) => t.id === TT.coach.SKELETON.tones);
      const motion = RULE_MOTIONS.find((m) => m.id === TT.coach.SKELETON.motion);
      return { id: `coach-${st.stage.id}`, tones, motion, label: `${tones.name} · ${motion.name}`, coach: Object.assign({ globalBar }, st) };
    }

    // k번째 코드(반복을 이어서 센 번호)의 목표음
    get(k) {
      while (this.steps.length <= k) this.steps.push(this._next());
      return this.steps[k];
    }

    _next() {
      const p = this.params;
      const k = this.steps.length;
      const n = this.slots.length;
      const loop = Math.floor(k / n);
      const index = k % n;
      const slot = this.slots[index];
      const position = this.positionFor(loop);
      const prev = k > 0 ? this.steps[k - 1] : null;
      const prevMidi = prev ? prev.target.midi : null;

      // 1) 후보: 범위 안의 코드톤 자리. 좁은 범위(줄 한두 개)에 코드톤이 하나도 없으면
      //    같은 줄 범위의 전체 지판, 그래도 없으면 모든 줄에서 찾는다 (outside: 범위 밖 자리)
      const toneByPc = new Map(slot.chord.tones.map((t) => [t.pc, t]));
      const toCands = (cells) => cells
        .filter((c) => toneByPc.has(c.midi % 12))
        .map((c) => ({ string: c.string, fret: c.fret, midi: c.midi, tone: toneByPc.get(c.midi % 12) }));
      let all = toCands(position.cells);
      const outside = !all.length;
      if (outside) { // 범위에서 프렛 거리가 가장 가까운 자리들 중에서 고른다
        let far = toCands(TT.positions.fullNeck(position.strings).cells);
        if (!far.length) far = toCands(TT.positions.fullNeck().cells);
        all = TT.positions.nearestOutside(position, far);
      }

      // 2) 규칙
      if (p.mode === 'melody' && this.melody) return this._byMelody({ k, loop, index, slot, position, prev, prevMidi });
      const sameChord = !!prev && sameHarmony(prev.chord, slot.chord);
      const run = runLength(this.steps);
      if (p.mode === 'rule' || p.mode === 'coach') return this._byRule({ k, loop, index, slot, position, prev, prevMidi, all, sameChord, run, outside });
      const notStay = (c) => !(sameChord && c.midi === prevMidi);
      const notOverRepeat = (c) => !(prev && c.midi === prevMidi && run >= p.maxRepeat);
      const near = (c) => !prev || withinLeap(c.midi - prevMidi, p);
      // 가까움이 먼저: 도약 한도 안에 다른 음이 없으면 같은 음을 한 번 더 치고, 한도 안에 아무 음도 없을 때만 멀리
      let pool = all.filter((c) => near(c) && notStay(c) && notOverRepeat(c));
      let relaxed = null;
      if (!pool.length) { pool = all.filter((c) => near(c) && notOverRepeat(c)); relaxed = 'stay'; }
      if (!pool.length) { pool = all.filter(near); relaxed = 'repeat'; }
      if (!pool.length) { pool = all.filter((c) => notStay(c) && notOverRepeat(c)); relaxed = 'far'; }
      if (!pool.length) { pool = all; relaxed = 'repeat'; }

      // 3) 점수
      const lastLoop = k >= n ? this.steps[k - n] : null;
      const hand = prev ? prev.target.fret : position.centerFret;
      const scored = pool.map((c) => {
        const parts = {
          role: roleBonus(c.tone.role, p),
          interval: prev
            ? -p.closeWeight * intervalCost(Math.abs(c.midi - prevMidi))
            : -p.startPull * Math.abs(c.midi - position.centerMidi),
          move: -moveCost(c, hand, position, p),
          range: -p.rangeWeight * Math.max(0, Math.abs(c.midi - position.centerMidi) - 9),
          variety: lastLoop && lastLoop.target.midi === c.midi ? -p.loopRepeatPenalty : 0,
        };
        const score = parts.role + parts.interval + parts.move + parts.range + parts.variety;
        return Object.assign({}, c, { parts, score });
      });

      // 4) 확률로 뽑기: 음높이를 뽑고, 그 음높이가 나오는 자리 중 점수가 가장 좋은 곳으로
      //    (같은 음높이를 먼 자리에서 치게 되는 일을 막는다. 4프렛 범위에선 음높이당 자리가 하나)
      const bestByMidi = new Map();
      scored.forEach((s) => {
        const b = bestByMidi.get(s.midi);
        if (!b || s.score > b.score) bestByMidi.set(s.midi, s);
      });
      const options = Array.from(bestByMidi.values());
      const T = Math.max(0.05, p.temperature);
      const best = Math.max(...options.map((s) => s.score));
      let sum = 0;
      options.forEach((s) => { s.weight = Math.exp((s.score - best) / T); sum += s.weight; });
      options.forEach((s) => { s.prob = s.weight / sum; });
      let r = this.rng() * sum;
      let pick = options[options.length - 1];
      for (const s of options) { r -= s.weight; if (r <= 0) { pick = s; break; } }

      return {
        k, loop, index, slot, position, prevMidi, relaxed: outside ? 'outside' : relaxed,
        chord: slot.chord,
        target: decorate(pick),
        candidates: all.map(decorate),
        ranked: options.slice().sort((a, b) => b.prob - a.prob).map(decorate),
      };
    }

    // 규칙 방식: 쓸 음으로 후보를 좁히고, 움직임 규칙으로 하나를 고른다 (난수 없음)
    _byRule({ k, loop, index, slot, position, prev, prevMidi, all, sameChord, run, outside }) {
      const p = this.params;
      const rule = p.mode === 'coach' ? this.coachRuleFor(loop, slot) : this.ruleFor(loop);

      // 쓸 음. 이 코드에 그 도수가 없으면(3화음의 7도) 가이드톤, 그것도 없으면 모든 코드톤으로 넓힌다
      let fallback = null;
      let pool = all.filter((c) => rule.tones.test(c.tone));
      if (!pool.length) { pool = all.filter((c) => c.tone.guide); fallback = 'guide'; }
      if (!pool.length) { pool = all; fallback = 'all'; }

      // 같은 음높이가 여러 자리면(전체 지판) 손이 덜 움직이는 자리
      const hand = prev ? prev.target.fret : position.centerFret;
      const placesOnce = (list) => {
        const best = new Map();
        list.forEach((c) => {
          const cost = moveCost(c, hand, position, p);
          const b = best.get(c.midi);
          if (!b || cost < b.cost) best.set(c.midi, { c, cost });
        });
        return Array.from(best.values(), (x) => x.c).sort((a, b) => a.midi - b.midi);
      };
      const options = placesOnce(pool);

      // 앞 음을 다시 칠 수 있는지 (가까운 음에서만 걸린다. 상행·하행·왕복은 늘 다른 음으로 간다)
      const blocked = !!prev && (sameChord || run >= p.maxRepeat);
      let prevDir = 0;
      if (prev) {
        prevDir = prev.rule ? prev.rule.dir
          : Math.sign(prev.target.midi - (prev.prevMidi == null ? prev.target.midi : prev.prevMidi));
      }
      const r = chooseByRule(rule.motion.id, options, { prevMidi, prevDir, center: position.centerMidi, blocked });
      let blockedWhy = rule.motion.id === 'near' && blocked && options.length > 1 && options.some((c) => c.midi === prevMidi)
        ? (sameChord ? '같은 코드가 이어져서 앞 음은 빼고' : `같은 음이 ${run}번 이어져서 앞 음은 빼고`)
        : '';
      // 가까운 음(코치 뼈대도)은 가까움이 먼저. 고른 음이 도약 한도 밖이면
      //  1) 앞 음을 다시 칠 수 있으면 같은 음을 한 번 더
      //  2) 가이드톤 라인이면 한도 안의 다른 코드톤으로 (빈 음높이가 많은 범위에서 가이드톤이 모두 멀 때)
      // 근음·3도·7도만 쓰는 규칙은 그 도수를 찾는 게 목적이라 한도를 쓰지 않는다
      let capped = null;
      const capRule = rule.tones.id === 'guide' || rule.tones.id === 'all';
      if (rule.motion.id === 'near' && capRule && prev && !withinLeap(r.pick.midi - prevMidi, p)) {
        const hold = options.find((c) => c.midi === prevMidi);
        let close = rule.tones.id === 'guide' ? placesOnce(all).filter((c) => withinLeap(c.midi - prevMidi, p)) : [];
        if (blocked && close.some((c) => c.midi !== prevMidi)) close = close.filter((c) => c.midi !== prevMidi);
        if (hold) {
          Object.assign(r, { pick: hold, event: 'hold', dir: prevDir, tie: false });
          capped = 'hold';
          blockedWhy = `다른 음은 ${p.maxLeap}반음 넘게 떨어져 있어서 멀리 뛰지 않고`;
        } else if (close.length) {
          const pick = nearestTo(close, prevMidi, position.centerMidi);
          Object.assign(r, { pick, event: 'step', dir: Math.sign(pick.midi - prevMidi) || prevDir, tie: false });
          capped = 'tone';
          fallback = 'near';
          blockedWhy = `가이드톤은 모두 ${p.maxLeap}반음 넘게 떨어져 있어서`;
        }
      }
      const relaxed = outside ? 'outside' : capped ? 'near' : blocked && r.pick.midi === prevMidi ? 'repeat' : null;
      const notes = [];
      if (outside) notes.push(`범위 안에 ${slot.chord.symbol}의 코드톤이 없어서 범위 밖에서 골랐어요.`);
      if (fallback === 'guide' || fallback === 'all') {
        notes.push(`${slot.chord.symbol}에는 ${josa(rule.tones.noun, '이', '가')} 없어서 ${fallback === 'guide' ? '가이드톤' : '모든 코드톤'}에서 골랐어요.`);
      }
      if (capped === 'hold') notes.push(`도약 한도(${p.maxLeap}반음) 안에 다른 음이 없어서, 멀리 뛰는 대신 같은 음을 한 번 더 쳐요.`);
      else if (capped === 'tone') notes.push(`도약 한도(${p.maxLeap}반음) 때문에 이번만 가이드톤 대신 가까운 코드톤(${r.pick.tone.degree})에 착지해요.`);
      else if (relaxed === 'repeat') notes.push('범위 안에 다른 후보가 없어서 같은 음을 한 번 더 쳐요.');

      return {
        k, loop, index, slot, position, prevMidi, relaxed,
        chord: slot.chord,
        target: decorate(r.pick),
        candidates: all.map(decorate),
        ranked: options.map(decorate), // 음높이 오름차순
        coach: rule.coach || null,
        rule: Object.assign(rule, {
          dir: r.dir, event: r.event, fallback, notes,
          reason: ruleReason(rule, r, { prevName: prev ? prev.target.name : '', fallback, blockedWhy }),
        }),
      };
    }

    /* 멜로디 방식: 음은 정해져 있고 높이(옥타브)와 자리만 고른다 (난수 없음)
     *  - 높이: positions.nearestPitch — 앞 목표음에 가장 가까운 높이(첫 음은 범위 가운데). 탐구 창과 같은 규칙이라 들은 대로 연습한다
     *    범위 양옆 1프렛(손가락 벌리기)도 쓴다. 4프렛 범위의 빈 음높이 때문에 옥타브를 건너뛰지 않게
     *  - 자리: 그 높이가 나오는 자리 중 범위 안, 손이 덜 움직이는 곳
     *  - 범위 근처에 그 음이 없으면(좁은 줄 범위) 같은 줄 범위의 전체 지판, 그래도 없으면 모든 줄에서 */
    _byMelody({ k, loop, index, slot, position, prev, prevMidi }) {
      const p = this.params;
      const pc = TT.theory.mod(this.melody[index].pc, 12);
      const tone = TT.theory.toneOf(slot.chord, pc, this.key);
      const np = TT.positions.nearestPitch(position, pc, prev ? prevMidi : position.centerMidi);
      const hand = prev ? prev.target.fret : position.centerFret;
      const placeCost = (c) => moveCost(c, hand, position, p) + (c.stretch ? 5 : 0) + (np.outside ? Math.abs(c.fret - position.centerFret) : 0);
      const best = new Map(); // 음높이마다 가장 좋은 자리 (고른 이유 표)
      np.all.forEach((c) => {
        const cost = placeCost(c);
        const b = best.get(c.midi);
        if (!b || cost < b.cost) best.set(c.midi, { c, cost });
      });
      const options = Array.from(best.values(), (x) => ({ string: x.c.string, fret: x.c.fret, midi: x.c.midi, tone, stretch: x.c.stretch }))
        .sort((a, b) => a.midi - b.midi);
      const pick = options.find((o) => o.midi === np.midi);
      const notes = [];
      if (np.outside) notes.push(`범위 안에 ${tone.name} 자리가 없어서 범위 밖에서 가장 가까운 자리를 보여 줘요.`);
      else if (pick.stretch) notes.push('범위 안에는 이 높이가 없어서 범위 밖 1프렛(손가락 벌리기) 자리예요. 옥타브를 건너뛰지 않으려고요.');
      if (tone.kind === 'out') notes.push(`이 음(${tone.name})은 ${slot.chord.symbol}의 키 기준 스케일 밖의 음(${tone.degree})이에요.`);
      return {
        k, loop, index, slot, position, prevMidi, relaxed: np.outside ? 'outside' : pick.stretch ? 'stretch' : null,
        chord: slot.chord,
        target: decorate(pick),
        candidates: [],
        ranked: options.map(decorate),
        melody: { tone, outside: np.outside, stretch: !np.outside && pick.stretch, notes },
      };
    }
  }

  TT.engine = { DEFAULTS, RULE_TONES, RULE_MOTIONS, TargetEngine, ruleCases, intervalCost, motionText, mulberry32 };
})(typeof window !== 'undefined' ? window : globalThis);
