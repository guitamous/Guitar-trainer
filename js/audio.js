/*
 * audio.js — 반주
 *  - Web Audio로 코드(패드), 베이스(1·3박), 메트로놈, 목표음 소리를 낸다
 *  - 언제 칠지는 app.js의 스케줄러가 정하고, 여기서는 정해진 시각에 소리만 예약한다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  /* 코드 음의 높이별 세기 (12-13, 사용자: "고음만 너무 두드러진다" → "특정 고음역대부터 소리 줄이는거 더 세게적용되어야겠다"):
   *  G3(55)까지 그대로 · E4(64)까지 반음마다 2.5% · E4 위로는 반음마다 7%씩 세게 (A4면 0.43, C5부터 바닥 0.25) */
  const tiltOf = (m) => (m <= 55 ? 1 : m <= 64 ? 1 - (m - 55) * 0.025 : Math.max(0.25, 0.775 - (m - 64) * 0.07));
  /* 기타 줄 (12-14, 사용자: "검색해서 합성소리 기타사운드와 비슷하게 잡는방법 이런거로 기타소리랑 벨런스도 잡아볼까?"):
   *  확장 카플러스-스트롱(EKS: Jaffe & Smith 1983, JOS ccrma.stanford.edu/~jos/pasp): 잡음 한 줄(피크 세기 로우패스 · 피크 자리 빗살)을 줄 길이만큼 돌리며
   *  두 점 평균(줄이 높은 배음부터 잃는 것) · 올패스(소수 지연으로 음높이 맞추기)를 거쳐 되먹인다.
   *  Web Audio 지연 노드는 되먹임 고리에서 128샘플보다 짧게 못 돌아 높은 음이 안 돼서, 음마다 미리 계산한 버퍼로 친다 (처음 칠 때 한 번).
   *  남는 시간(T60): 낮은 줄 5초쯤 ~ 높은 줄 1.5초. 앞 0.3초의 RMS를 예전 코드 소리(최대 1일 때 0.446)에 맞춰 음량 균형이 그대로다 */
  /* 결 (12-14, 사용자: "소리가 매우 안좋은데....?!?!" → 결을 여럿 만들어 들어 보고 고르기): soft 들뜸을 얼마나 둥글게(0 ~ 0.95) · tri 잡음 대신 이상적인 튕김 모양(삼각형)을 섞는 몫 ·
   *  pos 피크 자리(브리지에서 줄 길이의 몫) · alpha 고리 필터 [α, 1 − 2α, α](클수록 높은 배음이 빨리 죽어 따뜻하다, null이면 두 점 평균) · t60 남는 시간 배율 ·
   *  lp 피킹 세기에 따른 로우패스 [약하게, 세게] Hz · attack 머리를 둥글게(초) · body 'eq' 울림통 이퀄라이저 · 'wood' 나무 몸통(합성 잔향) · trim 크기 맞춤 */
  const GTR_TONES = {
    bright: { name: '밝게 (처음 것)', soft: 0.35, tri: 0, pos: 0.18, alpha: null, t60: 1, lp: [1100, 5900], attack: 0, body: 'eq', trim: 1 },
    warm: { name: '따뜻하게', soft: 0.72, tri: 0.5, pos: 0.2, alpha: 0.2, t60: 1.15, lp: [900, 3600], attack: 0.003, body: 'eq', trim: 1 },
    archtop: { name: '재즈 아치탑', soft: 0.85, tri: 0.6, pos: 0.27, alpha: 0.24, t60: 0.9, lp: [700, 2600], attack: 0.004, body: 'wood', trim: 0.91 }, // trim: K-가중으로 예전 소리와 같은 크기 (12-14)
    nylon: { name: '나일론 (보사)', soft: 0.78, tri: 0.6, pos: 0.16, alpha: 0.16, t60: 1.25, lp: [900, 3800], attack: 0.003, body: 'wood', trim: 1 },
  };
  /* 기타 줄 한 음 (EKS). tone = GTR_TONES의 하나 */
  function pluckSamples(sr, midi, rand = Math.random, tone = GTR_TONES.bright) {
    const T = Object.assign({}, GTR_TONES.bright, tone || {});
    const f0 = mtof(midi);
    const N = sr / f0;
    const k = T.alpha == null ? 0.5 : 1; // 고리 필터가 줄이는 지연: 두 점 평균 0.5 · 세 점 1
    // 고리 지연 = L − k + D(올패스). D를 0.1 ~ 1.1에 두어 올패스가 나이퀴스트 가까이에서 울지 않게
    const L = Math.max(3, Math.floor(N + k - 0.1));
    const D = N + k - L;
    const eta = (1 - D) / (1 + D);
    const t60 = Math.max(1.5, 5.2 - (midi - 40) * 0.085) * T.t60; // E2 5.2초 · C4 3.5초 · E5 2.2초
    const rho = Math.pow(0.001, 1 / (t60 * f0));
    const len = Math.floor(sr * Math.min(2.6, t60 * 0.7)); // 2.6초까지 (음마다 버퍼 하나: 41음 다 써도 20MB 안쪽)
    const P = Math.max(1, Math.round(T.pos * L)); // 피크 자리 (그 자리에 마디가 오는 배음이 빠진다)
    const ex = new Float32Array(L);
    let lp = 0;
    for (let i = 0; i < L; i++) {
      lp = (1 - T.soft) * (rand() * 2 - 1) + T.soft * lp;
      const tri = i < P ? i / P : (L - i) / (L - P); // 피크 자리에서 당겼다 놓은 줄 모양
      ex[i] = (1 - T.tri) * lp * (1 + T.soft * 2) + T.tri * (tri * 2 - 1) * 0.6;
    }
    const ring = new Float32Array(L);
    let mean = 0;
    for (let i = 0; i < L; i++) { ring[i] = ex[i] - (i >= P ? ex[i - P] : 0); mean += ring[i]; }
    mean /= L;
    for (let i = 0; i < L; i++) ring[i] -= mean;
    const out = new Float32Array(len);
    const al = T.alpha == null ? 0 : T.alpha;
    let idx = 0;
    let apx = 0;
    let apy = 0;
    for (let n = 0; n < len; n++) {
      const a = ring[idx];
      const i1 = idx + 1 < L ? idx + 1 : 0;
      const v = T.alpha == null ? rho * 0.5 * (a + ring[i1]) : rho * (al * a + (1 - 2 * al) * ring[i1] + al * ring[i1 + 1 < L ? i1 + 1 : 0]);
      const y = eta * v + apx - eta * apy;
      apx = v;
      apy = y;
      out[n] = a;
      ring[idx] = y;
      idx = i1;
    }
    const fade = Math.min(len, Math.floor(sr * 0.04));
    for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
    const w = Math.min(len, Math.floor(sr * 0.3));
    let s2 = 0;
    for (let i = 0; i < w; i++) s2 += out[i] * out[i];
    const g = 0.446 / Math.max(1e-6, Math.sqrt(s2 / w)); // 앞 0.3초 RMS를 예전 코드 소리(최대 1일 때 0.446)에
    for (let i = 0; i < len; i++) out[i] *= g;
    return out;
  }
  // 나무 몸통의 짧은 잔향(0.12초): 바로 소리 + 낮은 울림(98 · 196 · 280 Hz)부터 높은 울림까지 줄어드는 사인들
  function bodyIR(sr) {
    const n = Math.floor(sr * 0.12);
    const ir = new Float32Array(n);
    ir[0] = 1;
    // 울림 하나의 그 주파수에서의 더함 ≈ a × sr × τ / 2 → a = 몫 × 2 / (sr × τ) (몫 1이면 그 울림이 바로 소리만큼 더해져 +6 dB)
    [[98, 0.9, 0.07], [196, 0.7, 0.05], [280, 0.45, 0.04], [450, 0.3, 0.03], [1050, 0.18, 0.02], [2200, 0.08, 0.01]].forEach(([f, share, tau]) => {
      const a = (share * 2) / (sr * tau);
      for (let i = 1; i < n; i++) { const t = i / sr; ir[i] += a * Math.exp(-t / tau) * Math.sin(2 * Math.PI * f * t); }
    });
    return ir;
  }

  /* 소프트 클리퍼 곡선: 입력을 SAFE_PRE배로 줄여 넣고 곡선에서 되돌린다 → |x| ≤ 0.85는 그대로(1배), 그 위는 tanh로 1에 다가간다.
   * 곡선이 다루는 입력은 ±1/SAFE_PRE(약 ±1.43)까지라 그보다 큰 소리도 1을 넘지 않는다 */
  const SAFE_PRE = 0.7;
  function softClipCurve() {
    const n = 2048;
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = ((i / (n - 1)) * 2 - 1) / SAFE_PRE;
      const a = Math.abs(u);
      c[i] = Math.sign(u) * (a <= 0.85 ? a : 0.85 + 0.15 * Math.tanh((a - 0.85) / 0.15));
    }
    return c;
  }

  class Backing {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.bus = null; // 재생 한 번마다 새로 만드는 출력. 정지하면 이것만 끊는다
      this.volume = 0.8;
      this.live = new Set(); // 열려 있는 재생 출력 (start로 열고 stop으로 닫는다). 하나라도 있으면 소리 장치를 쉬게 하지 않는다
      this.quietAt = 0;      // 미리 듣기 소리가 끝나는 시각 (ctx 시각)
      this.idleTimer = 0;
      this.suspending = null; // 쉬게 하는 중 (suspend의 약속)
    }

    async _ensure() {
      clearTimeout(this.idleTimer);
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) throw new Error('이 브라우저에서는 반주를 재생할 수 없어요. (Web Audio 미지원)');
        this.ctx = new AC({ latencyHint: 'interactive' });
        this.comp = this.ctx.createDynamicsCompressor();
        this.post = this.ctx.createGain(); // 조용히 듣기에서 눌러 준 만큼 다시 올리는 단
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        // 밝게 (12-13, 사용자: "더 커야해 어때? 약간 고음쪽을 올려야하나??"): 앱 소리는 저음 · 둥근 소리가 많아 귀가 크게 듣는 2 ~ 5 kHz가 비어 있었다.
        // 숫자(평균 −11 dBFS · 라우드니스 −8 LUFS 어림)는 이미 시중 음악만큼이라 더 올리면 찌그러지기만 해서, 그 대역을 올려 크게 들리게. 압축 · 리미터 앞이라 전체 크기는 그대로 눌린다
        this.presence = this.ctx.createBiquadFilter();
        this.presence.type = 'peaking';
        this.presence.frequency.value = 3000;
        this.presence.Q.value = 0.8;
        this.presence.gain.value = 5;
        this.air = this.ctx.createBiquadFilter();
        this.air.type = 'highshelf';
        this.air.frequency.value = 7000;
        this.air.gain.value = 3;
        this.master.connect(this.presence);
        this.presence.connect(this.air);
        this.air.connect(this.comp);
        this.comp.connect(this.post);
        // 맨 끝 안전장치: 음량 100%에 필인·크래시·코드가 겹치면 0 dBFS를 조금 넘었다(+1 dB). 0.85까지는 그대로 두고
        // 그 위는 부드럽게 눌러 1을 넘지 않게 한다 (평소 소리에는 손대지 않는다)
        this.limitIn = this.ctx.createGain();
        this.limitIn.gain.value = SAFE_PRE;
        this.limiter = this.ctx.createWaveShaper();
        this.limiter.curve = softClipCurve();
        this.limiter.oversample = '2x';
        // 리미터 (12-13, 사용자: "다른곡을 틀었을때보다 컴퓨터가 같은볼륨일때, 어플 최대크기라도 소리가 매우 작거든??"): 보통 소리를 키우면서(post)
        // 봉우리는 여기서 먼저 눌러 아래 클리퍼가 찌그러뜨리지 않게. 잰 것: 평균 −17 → −11 dBFS 쯤 (시중 음악 −9 ~ −12)
        this.lim = this.ctx.createDynamicsCompressor();
        this.lim.threshold.value = -3;
        this.lim.knee.value = 2;
        this.lim.ratio.value = 20;
        this.lim.attack.value = 0.001;
        this.lim.release.value = 0.08;
        this.post.connect(this.lim);
        this.lim.connect(this.limitIn);
        this.limitIn.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);
        this._applyQuiet();
      }
      if (this.suspending) await this.suspending; // 막 쉬게 하던 참이면 그게 끝난 뒤에 깨운다
      if (this.ctx.state !== 'running') await this.ctx.resume();
    }

    /* 쉬는 동안 소리 장치를 놓아준다 (12-10). 사용자가 맥북에서 앱을 켜 둔 채 덮고 잤더니 아침에 배터리가 다 닳아 있었다 (이 앱 때문인지는 모른다).
     *  예전에는 소리를 한 번 내면 오디오 컨텍스트가 페이지를 닫을 때까지 계속 돌았다 (조용해도 소리 장치를 붙잡고 CPU를 조금씩 쓴다.
     *  브라우저와 OS에 따라 컴퓨터가 저절로 잠들지 못하게 붙잡기도 한다).
     *  이제 재생 · 미리 듣기가 다 끝나고 3초 지나면 쉬게 하고(suspend), 다시 소리를 낼 때(_ensure) 깨운다 */
    _idleSoon(ms = 3000) {
      clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => {
        const ctx = this.ctx;
        if (!ctx || ctx.state !== 'running' || this.live.size) return;
        const left = this.quietAt - ctx.currentTime;
        if (left > 0) { this._idleSoon(left * 1000 + 300); return; } // 미리 듣기가 아직 울린다
        const p = ctx.suspend().catch(() => {}).then(() => { if (this.suspending === p) this.suspending = null; });
        this.suspending = p;
      }, ms);
    }

    async start() {
      await this._ensure();
      this.bus = this.ctx.createGain();
      this.bus.connect(this.master);
      this.live.add(this.bus);
      return this.bus; // 이 재생의 출력. stop(bus)로 이것만 끊을 수 있다
    }

    // bus를 주면 그 재생만 끊는다 (늦게 온 타이머가 그 뒤에 시작한 다른 재생을 끊지 않게). 없으면 지금 재생
    stop(bus = this.bus) {
      if (!bus || !this.ctx) return;
      const t = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 0.05);
      setTimeout(() => bus.disconnect(), 250);
      if (bus === this.bus) this.bus = null;
      this.live.delete(bus);
      this._idleSoon();
    }

    get now() { return this.ctx ? this.ctx.currentTime : 0; }
    get latency() { return this.ctx ? this.ctx.outputLatency || this.ctx.baseLatency || 0 : 0; }

    /* 조용히 듣기: 압축을 세게 걸어 큰 소리는 누르고 작은 소리는 올린다 (작게 틀어도 저음·약한 음이 들리게) */
    setQuiet(on) { this.quiet = !!on; this._applyQuiet(); }
    _applyQuiet() {
      if (!this.comp) return;
      const q = !!this.quiet;
      this.comp.threshold.value = q ? -34 : -22; // 보통: −16 → −22 · 키움 1 → 1.8배 (12-13: 앱이 시중 음악보다 6 ~ 8 dB 작았다)
      this.comp.knee.value = q ? 18 : 24;
      this.comp.ratio.value = q ? 8 : 3;
      this.comp.attack.value = q ? 0.002 : 0.003;
      this.comp.release.value = q ? 0.2 : 0.25;
      this.post.gain.value = q ? 2.2 : 1.8;
    }

    setVolume(v) {
      this.volume = v;
      if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    }

    // 미리 듣기를 끊는다: 재생을 시작하거나 멈출 때 (솔로 만들기의 잇기 듣기는 몇 마디일 수 있어서 곡 위에 겹치거나 멈춘 뒤에 남는다)
    stopPreview() {
      const bus = this.pbus;
      if (!bus || !this.ctx) return;
      this.pbus = null;
      const t = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 0.05);
      setTimeout(() => bus.disconnect(), 250);
      this.quietAt = t + 0.1;
      this._idleSoon();
    }

    // 목표음 고를 때 미리 듣기: 재생 버스와 따로 낸다 (멈춰 있어도 들리고, 새로 고르면 앞 소리는 끊는다)
    //  chord: 코드 보이싱 MIDI 배열(없으면 생략), bass: 베이스 MIDI, target: 목표음 MIDI(없으면 코드만)
    //  chordVol·bassVol·targetVol: 파트 음량 (설정 EQ 탭의 게이지. 0이면 그 파트는 소리 내지 않는다)
    async preview({ chord = null, bass = null, target = null, dur = 1.4, chordVol = 1, bassVol = 1, targetVol = 1 }) {
      return this.previewSeq([{ chord, bass, target, dur, at: 0 }], { chordVol, bassVol, targetVol });
    }
    // 여러 개를 차례로 미리 듣기 (진행 후보 한 줄). items = [{ chord, bass, target, dur, at(처음부터 초) }]. 새로 부르면 앞 소리는 끊는다
    //  lead: 라인 소리 MIDI (솔로 만들기의 잇기 듣기), leadVol: 그 음량
    async previewSeq(items, { chordVol = 1, bassVol = 1, targetVol = 1, leadVol = 1 } = {}) {
      await this._ensure();
      const ctx = this.ctx;
      if (this.pbus) { const old = this.pbus; const t0 = ctx.currentTime; old.gain.setTargetAtTime(0, t0, 0.02); setTimeout(() => old.disconnect(), 200); }
      const bus = (this.pbus = ctx.createGain());
      bus.connect(this.master);
      const t0 = ctx.currentTime + 0.02;
      items.forEach(({ chord = null, bass = null, target = null, lead = null, dur = 1.4, at = 0 }) => {
        const t = t0 + at;
        if (chord && chord.length && chordVol > 0) {
          const peak = 0.13 / Math.sqrt(chord.length) * chordVol;
          chord.forEach((m) => this._voice('triangle', m, t, dur, { peak: peak * tiltOf(m), attack: 0.012, sustain: 0.4, decay: 0.5, release: 0.15, cutoff: Math.min(2200, Math.max(900, mtof(m) * 3)) }, bus)); // 높은 음은 작게 (반주 chord와 같게, 12-13)
        }
        if (bass != null && bassVol > 0) this._voice('triangle', bass, t, dur, { peak: 0.3 * bassVol, attack: 0.006, sustain: 0.4, decay: 0.3, release: 0.1, cutoff: 900 }, bus);
        // 목표음은 코드보다 또렷하게 (어울리는지 귀로 판단하라고)
        if (target != null && targetVol > 0) this._target(target, t, dur, 0.3 * targetVol, bus);
        if (lead != null && leadVol > 0) this._lead(lead, t, dur, leadVol, bus);
      });
      // 다 울리고 나면 소리 장치를 쉬게 한다 (끝 음의 잔향까지 넉넉히)
      this.quietAt = items.reduce((m, x) => Math.max(m, t0 + (x.at || 0) + (x.dur == null ? 1.4 : x.dur) + 0.8), this.quietAt);
      this._idleSoon();
    }

    /* 목표음 소리: 음높이에 따라 고르게 들리게
     *  - 크기: E4 기준으로 옥타브당 4.5dB씩 고음은 줄이고 저음은 키운다 (-6 ~ +8dB). 귀는 고음을 더 크게 듣는다
     *  - 음색: 낮을수록 톱니파 배음을 섞는다. 노트북·휴대폰 스피커는 200Hz 아래를 거의 못 내지만
     *    배음(2·3·4배)이 들리면 귀가 그 음높이로 알아듣는다. 높을수록 고음을 깎아 쨍하지 않게 */
    _target(midi, t, dur, peak, out = this.bus) {
      const db = Math.max(-6, Math.min(8, ((64 - midi) / 12) * 4.5));
      const g = peak * Math.pow(10, db / 20);
      const f = mtof(midi);
      const low = Math.max(0, Math.min(1, (60 - midi) / 18));  // C4 아래로 갈수록 1에 가깝게
      const high = Math.max(0, Math.min(1, (midi - 69) / 12)); // A4 위로 갈수록
      const env = { attack: 0.008, sustain: 0.55, decay: 0.5, release: 0.15 };
      this._voice('triangle', midi, t, dur, Object.assign({}, env, { peak: g * 0.8, cutoff: f * (8 - 5 * high) }), out);
      this._voice('sine', midi, t, dur, Object.assign({}, env, { peak: g * 0.4 * (1 - 0.6 * low), sustain: 0.6, decay: 0.6 }), out);
      if (low > 0) this._voice('sawtooth', midi, t, dur, Object.assign({}, env, { peak: g * 0.5 * low, cutoff: Math.min(2400, f * 6) }), out);
    }

    _voice(type, midi, t, dur, env, out = this.bus) {
      if (!out) return;
      const { peak, attack = 0.01, sustain = 0.4, decay = 0.25, release = 0.08, cutoff = 0, detune = 0 } = env;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = mtof(midi);
      osc.detune.value = detune;
      const g = ctx.createGain();
      const end = t + Math.max(0.05, dur);
      const rel = Math.min(release, (end - t) * 0.4);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.setTargetAtTime(peak * sustain, t + attack, decay);
      g.gain.setTargetAtTime(0, end - rel, rel / 3);
      let node = osc;
      if (cutoff) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = cutoff;
        f.Q.value = 0.4;
        osc.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(end + 0.3);
    }

    // vol: 파트 음량 (설정 EQ 탭의 게이지, 0~1. 1이 예전 크기)
    click(t, accent, vol = 1) {
      this._voice('sine', accent ? 96 : 89, t, 0.04, { peak: (accent ? 0.3 : 0.17) * vol, attack: 0.001, sustain: 0.001, decay: 0.012, release: 0.02 });
    }
    /* 코드 (반주): weights = 음마다 세기 (컴핑 보이싱의 텐션은 조금 작게). 높은 음은 낮춰서 고르게 들리게 (12-13, 사용자: "텐션나오니까 사운드 밸런스 깨졌다 고음만 너무 두드러진다"):
     *  높이별 세기는 tiltOf (E4 위로 세게 줄임), 거친 배음을 거르는 차단도 높은 음일수록 그 음 가까이 */
    chord(t, dur, midis, vol = 1, weights = null) {
      const peak = 0.15 / Math.sqrt(midis.length) * vol;
      midis.forEach((m, i) => {
        const tilt = tiltOf(m);
        const p = peak * tilt * (weights && weights[i] != null ? weights[i] : 1);
        const cutoff = Math.min(2200, Math.max(900, mtof(m) * 3));
        this._voice('triangle', m, t, dur, { peak: p, attack: 0.012, sustain: 0.35, decay: 0.35, release: 0.12, cutoff });
        this._voice('sine', m, t, dur, { peak: p * 0.5, attack: 0.02, sustain: 0.5, decay: 0.6, release: 0.12, detune: 6 });
      });
    }
    /* 컴핑 한 번 (12-14, comp.js): stroke = 줄마다 [{ i(낮은 음부터 번호), dt(초), g(세기 배율) }] — 오른손이 정한다 (comp.js strokeOf: 손가락 넷까지는 한 번에 · 그 넘게나 피크면 긁기).
     *  소리는 this.compTone이 'guitar'면 기타 줄(EKS 버퍼), 아니면 예전 코드 소리(삼각파 + 사인)를 짧게. bright(0 ~ 1)는 피킹 세기 · mute는 아주 짧고 어둡게 */
    compHit(t, dur, midis, vol = 1, weights = null, { stroke = null, strum = 0.01, up = false, mute = false, bright = 0.6, tone = null } = {}) {
      if (!midis || !midis.length) return;
      const ord = midis.map((m, i) => i).sort((a, b) => midis[a] - midis[b]); // 낮은 음부터
      const plan = stroke || (up ? ord.slice().reverse() : ord).map((i, k) => ({ i: ord.indexOf(i), dt: k * strum, g: up ? 0.82 : 1 }));
      const peak = 0.15 / Math.sqrt(midis.length) * vol * (mute ? 0.55 : 1);
      plan.forEach(({ i, dt, g }) => {
        const j = ord[i];
        if (j == null) return;
        const m = midis[j];
        const p = peak * g * tiltOf(m) * (weights && weights[j] != null ? weights[j] : 1);
        const d = Math.max(0.06, dur - dt);
        if (this.chordSound === 'piano') { this._piano(t + dt, t + dt + d, m, p * (mute ? 0.55 : 1.25)); return; } // 피아노로 듣기 (12-20 저녁 · 12-21 밤 코드 따로)
        if (this.compTone === 'guitar') { this.gtrNote(t + dt, d, m, p * 1.2, { bright, mute, tone }); return; } // 1.2배: 한 번 칠 때 예전 소리와 같은 크기 (K-가중으로 잼, 12-14)
        const cutoff = Math.min(mute ? 1200 : 2200, Math.max(900, mtof(m) * (mute ? 2 : 3)));
        this._voice('triangle', m, t + dt, d, { peak: p, attack: 0.006, sustain: mute ? 0.05 : 0.32, decay: mute ? 0.04 : 0.28, release: 0.07, cutoff });
        if (!mute) this._voice('sine', m, t + dt, d, { peak: p * 0.48, attack: 0.012, sustain: 0.45, decay: 0.5, release: 0.09, detune: 6 });
      });
    }
    // 기타 줄 버퍼 (결 · 음마다 하나, 처음 칠 때 만든다: 한 개 1ms 안쪽). 칠 때마다 ±3센트 · 밝기가 달라 같은 소리로 안 들린다
    _pluck(midi, toneId = this.gtrTone || 'warm') {
      if (!this._plucks) this._plucks = new Map();
      const m = Math.round(midi);
      const key = `${toneId}|${m}`;
      let b = this._plucks.get(key);
      if (!b) {
        const d = pluckSamples(this.ctx.sampleRate, m, Math.random, GTR_TONES[toneId] || GTR_TONES.warm);
        b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate);
        if (b.copyToChannel) b.copyToChannel(d, 0); else b.getChannelData(0).set(d);
        this._plucks.set(key, b);
      }
      return b;
    }
    /* 기타 몸통 (출력마다 하나): 110 Hz +3 dB · 220 Hz +2 dB(울림통) · 2.8 kHz −3 dB(피크의 거친 소리) · 6.5 kHz 로우패스(재즈 기타 넥 픽업처럼 둥글게) */
    _gtrBody(out, kind = 'eq') {
      if (!this._bodies) this._bodies = new WeakMap();
      let m = this._bodies.get(out);
      if (!m) { m = {}; this._bodies.set(out, m); }
      if (m[kind]) return m[kind];
      const ctx = this.ctx;
      const mk = (type, f, q, g) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; if (g != null) x.gain.value = g; return x; };
      const chain = [mk('peaking', 110, 1.1, 3), mk('peaking', 220, 1.4, 2), mk('peaking', 2800, 0.7, -3), mk('lowpass', 6500, 0.4)];
      chain.reduce((x, y) => { x.connect(y); return y; }).connect(out);
      if (kind === 'wood') { // 나무 몸통 잔향을 앞에 (바로 소리는 그대로, 울림이 뒤따른다)
        const cv = ctx.createConvolver();
        cv.normalize = false;
        const ir = bodyIR(ctx.sampleRate);
        const b = ctx.createBuffer(1, ir.length, ctx.sampleRate);
        if (b.copyToChannel) b.copyToChannel(ir, 0); else b.getChannelData(0).set(ir);
        cv.buffer = b;
        cv.connect(chain[0]);
        m[kind] = cv;
      } else m[kind] = chain[0];
      return m[kind];
    }
    /* 기타 한 음: 버퍼를 그 시각에 · 피킹 세기만큼 밝게(로우패스) · 줄마다 ±3센트 · 끝은 손가락으로 줄을 누르듯 짧게 줄인다. 뮤트는 아주 짧고 어둡게 */
    gtrNote(t, dur, midi, vol = 1, { bright = 0.6, mute = false, tone = null } = {}, out = this.bus) {
      if (!out || vol <= 0) return;
      const ctx = this.ctx;
      const tid = tone || this.gtrTone || 'warm';
      const T = GTR_TONES[tid] || GTR_TONES.warm;
      vol *= T.trim;
      const src = ctx.createBufferSource();
      src.buffer = this._pluck(midi, tid);
      src.playbackRate.value = Math.pow(2, ((Math.random() - 0.5) * 6) / 1200);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = mute ? 650 : T.lp[0] + Math.max(0, Math.min(1, bright)) * (T.lp[1] - T.lp[0]);
      lpf.Q.value = 0.5;
      const g = ctx.createGain();
      const end = t + Math.max(0.05, mute ? Math.min(dur, 0.09) : dur);
      if (T.attack > 0) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + T.attack); } else g.gain.setValueAtTime(vol, t); // 머리를 조금 둥글게 (손가락 살)
      if (mute) g.gain.setTargetAtTime(vol * 0.15, t + 0.012, 0.02);
      g.gain.setValueAtTime(mute ? vol * 0.15 : vol, end);
      g.gain.setTargetAtTime(0, end, mute ? 0.012 : 0.035);
      src.connect(lpf);
      lpf.connect(g);
      g.connect(this._gtrBody(out, T.body));
      src.start(t);
      src.stop(end + 0.25);
    }
    bass(t, dur, midi, vol = 1) {
      this._voice('triangle', midi, t, dur, { peak: 0.42 * vol, attack: 0.006, sustain: 0.35, decay: 0.18, release: 0.06, cutoff: 900 });
    }
    /* 워킹 베이스 소리 (밴드 1·2단계): 4분음표가 한 음씩 들리게
     *  - 음 머리에 짧은 '툭'(손가락이 줄을 튕기는 소리), 톱니파를 조금 섞고 로우패스가 열렸다 닫힌다
     *  - 낮은 음일수록 크게(E2 기준 옥타브당 3dB, -1 ~ +3dB): 작은 스피커에서도 음높이가 들리게 (목표음 소리와 같은 생각).
     *    오프라인 렌더로 잰 RMS: E2 근처는 단순 베이스와 비슷, E1은 2dB쯤 크게, D3은 2dB쯤 작게
     *  귀로 맞춘 값이 아니라 처음 값이다. 단순 베이스(bass)는 그대로 둔다 */
    bassPluck(t, dur, midi, vol = 1) {
      const out = this.bus;
      if (!out || vol <= 0) return;
      const ctx = this.ctx;
      const f = mtof(midi);
      const db = Math.max(-1, Math.min(3, ((40 - midi) / 12) * 3));
      const peak = 0.29 * vol * Math.pow(10, db / 20);
      const end = t + Math.max(0.06, dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.setTargetAtTime(peak * 0.55, t + 0.004, 0.09);
      g.gain.setTargetAtTime(0, end - 0.03, 0.02);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(Math.min(1600, f * 9), t);
      lp.frequency.setTargetAtTime(Math.max(260, f * 3), t + 0.01, 0.08);
      lp.connect(g);
      g.connect(out);
      [['triangle', 1], ['sawtooth', 0.35]].forEach(([type, lv]) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const og = ctx.createGain();
        og.gain.value = lv;
        o.connect(og);
        og.connect(lp);
        o.start(t);
        o.stop(end + 0.1);
      });
      // 튕기는 소리: 아주 짧은 잡음
      if (!this.noise) {
        const n = Math.floor(ctx.sampleRate * 0.03);
        this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.value = 0.05 * vol;
      src.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      src.start(t);
    }
    guide(t, dur, midi, vol = 1) {
      this._target(midi, t, dur, 0.16 * vol);
    }
    /* 잼 파트너 소리 (12-10, jam.js): 재즈 기타에 가깝게 — 둥글고 어둡게.
     *  삼각파 + 사인(몸통)에 톱니파를 섞어 로우패스로 거른다. 튕길 때만 잠깐 밝았다가(음높이의 7배까지) 닫히고(3배), 줄처럼 천천히 줄어든다.
     *  음높이별 크기는 라인 소리와 같은 생각(낮을수록 조금 크게).
     *  귀로 맞춘 값이 아니라 오프라인 렌더로 잰 처음 값이다 (12-10): 라인 소리(lead)와 A-가중 크기가 G3~G5에서 1dB 안으로 같고(8분음표 길이에서 +0.4dB),
     *  배음은 조금 더 많다 (진폭으로 무게 준 가운데 주파수가 음높이의 1.9배 · 라인 소리는 1.5배). 코드 패드보다 2~5dB 크다. 귀로 맞추기는 사용자가 듣고 나서 */
    /* 주법 (12-10 오후, 잼 파트너의 말투): art = { dyad 겹칠 음(MIDI) · bend · slide 들어오는 반음(−2 ~ +2: 그 높이에서 시작해 제 음으로 간다) · legato 'hammer' · 'pull' }
     *  벤딩은 0.12~0.2초에 걸쳐 밀어 올리고, 슬라이드는 0.04~0.07초에 미끄러진다. 해머링 · 풀링은 튕기지 않고 이어 붙인 소리(덜 밝고 조금 작게).
     *  겹음은 두 음을 같이 (아래 음은 작게, 합쳐서 한 음보다 조금 크게). 귀로 맞춘 값이 아니다 */
    jam(t, dur, midi, vol = 1, art = null) {
      const out = this.bus;
      if (!out || vol <= 0) return;
      if (art && art.dyad != null) {
        this.jam(t, dur, art.dyad, vol * 0.62, art.legato ? { legato: art.legato } : null);
        vol *= 0.85;
      }
      const ctx = this.ctx;
      const f = mtof(midi);
      const from = art ? art.bend || art.slide || 0 : 0;
      const glide = !from ? 0 : art.bend ? Math.min(0.2, Math.max(0.12, dur * 0.35)) : Math.min(0.07, Math.max(0.04, dur * 0.25));
      const soft = !!(art && art.legato);
      const db = Math.max(-5, Math.min(5, ((64 - midi) / 12) * 3.5));
      const peak = 0.2 * vol * Math.pow(10, db / 20) * (soft ? 0.8 : 1);
      const end = t + Math.max(0.08, dur);
      if (this.soloSound === 'piano') { this._piano(t, end, midi, peak * 1.25); return; } // 피아노로 듣기 (12-20 저녁 · 12-21 밤 솔로 따로): 주법은 안 탄다
      if (this.jamTone && GTR_TONES[this.jamTone]) { this._jamGtr(t, end, midi, peak, from, glide, soft); return; } // 기타 줄 (12-14)
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      const atk = soft ? 0.012 : 0.005; // 이어 붙인 음은 조금 천천히 올라온다. 줄어들기는 다 올라온 다음부터 (먼저 시작하면 자동화 차례가 꼬여 줄지 않고 머문다)
      g.gain.linearRampToValueAtTime(peak, t + atk);
      g.gain.setTargetAtTime(peak * 0.5, t + atk, 0.16);
      if (t + 0.3 < end - 0.06) g.gain.setTargetAtTime(peak * 0.22, t + 0.3, 0.9);
      g.gain.setTargetAtTime(0, end - 0.04, 0.05); // 끝은 줄을 놓듯 조금 천천히 (0.025는 뚝 끊겨 들렸다: 사용자 12-10 밤)
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 0.9;
      lp.frequency.setValueAtTime(soft ? Math.min(2400, f * 4) : Math.min(3600, f * 7), t); // 이어 붙인 음은 튕길 때의 밝음을 줄인다
      lp.frequency.setTargetAtTime(Math.max(600, Math.min(2000, f * 3)), t + 0.008, 0.09);
      lp.connect(g);
      g.connect(out);
      [['triangle', 0.55, 0], ['sine', 0.25, 0], ['sawtooth', 0.3, -4]].forEach(([type, lv, detune]) => {
        const o = ctx.createOscillator();
        o.type = type;
        if (from) { o.frequency.setValueAtTime(f * Math.pow(2, from / 12), t); o.frequency.exponentialRampToValueAtTime(f, t + glide); } // 벤딩 · 슬라이드
        else o.frequency.value = f;
        o.detune.value = detune;
        const og = ctx.createGain();
        og.gain.value = lv;
        o.connect(og);
        og.connect(lp);
        o.start(t);
        o.stop(end + 0.3);
      });
    }
    /* 피아노로 듣기 (12-20 저녁, 사용자: "피아노로 듣기모드나 만들자 / 그냥 사운드 선택하는수준 정도로만"; 처음 생각은 12-19 밤 "피아노 사운드모드 하나 깔아서 컴핑이랑 솔로 피아노로 들으면"):
     *  녹음 샘플 없이 음마다 버퍼를 한 번 지어 둔다 (처음 칠 때 몇 ms, 그다음은 재사용). 배음 14개까지, 높은 배음일수록 조금 높게(현의 굳기) · 빨리 줄고,
     *  두 단계로 줄어듦(치자마자 빨리 · 그 뒤 길게), 낮은 배음은 두 줄을 조금 어긋나게(맥놀이), 해머 소리는 아주 짧은 잡음. 첫 0.3초 크기를 맞춰 둔다.
     *  끝은 댐퍼가 내려앉듯 0.07초. 귀로 맞춘 값이 아니다 (사용자가 듣고 나서)
     *  12-20 저녁 2판 (사용자: "피아노가 원래 이렇게 경박한 피아노야? 쫌 부드러운애없어?"): 배음을 줄이고 빨리 닫히게 · 해머 잡음은 거의 없이 · 7ms에 걸쳐 올라옴 · 로우패스 (1.2 ~ 3.2 kHz) */
    _pianoBuf(midi) {
      this._pno = this._pno || new Map();
      if (this._pno.has(midi)) return this._pno.get(midi);
      const ctx = this.ctx, sr = ctx.sampleRate, f = mtof(midi);
      const T = Math.max(1.2, Math.min(4.5, 3.2 - (midi - 60) * 0.06)), len = Math.floor(sr * T);
      const buf = ctx.createBuffer(1, len, sr), x = buf.getChannelData(0);
      const B = 0.00015 * Math.pow(2, (midi - 60) / 24), nP = Math.max(1, Math.min(10, Math.floor((sr * 0.25) / f))); // 부드럽게 (12-20 저녁): 배음 10개 · 4 kHz 위는 안 씀 · 덜 어긋나게
      const tau1 = Math.max(0.5, Math.min(4, 2.4 - (midi - 60) * 0.035)), bright = Math.max(0.3, Math.min(0.62, 0.7 - (midi - 48) * 0.008));
      for (let n = 1; n <= nP; n++) {
        const fn = f * n * Math.sqrt(1 + B * n * n), amp = Math.pow(bright, n - 1) / Math.pow(n, 1.2), tau = tau1 / Math.pow(n, 1.0);
        const strings = n <= 4 ? [[fn, 0.5], [fn * 1.0008, 0.5]] : [[fn, 1]];
        for (const [fr, w] of strings) {
          const dth = (2 * Math.PI * fr) / sr, c = Math.cos(dth), s1 = Math.sin(dth);
          let re = Math.cos(Math.random() * 6.283), im = Math.sin(Math.random() * 6.283);
          const k1 = Math.exp(-1 / (sr * tau * 0.22)), k2 = Math.exp(-1 / (sr * tau));
          let e1 = 0.6 * amp * w, e2 = 0.4 * amp * w;
          for (let i = 0; i < len; i++) { x[i] += im * (e1 + e2); const r2 = re * c - im * s1; im = re * s1 + im * c; re = r2; e1 *= k1; e2 *= k2; }
        }
      }
      let lp = 0;
      for (let i = 0; i < Math.min(len, Math.floor(sr * 0.03)); i++) { const ns = (Math.random() * 2 - 1) * 0.025 * Math.exp(-i / (sr * 0.003)); lp += 0.12 * (ns - lp); x[i] += lp; } // 해머
      const atk = Math.floor(sr * 0.007); for (let i = 0; i < Math.min(len, atk); i++) x[i] *= Math.sin((i / atk) * Math.PI / 2); // 부드럽게 올라옴 (7ms)
      let sum = 0; const nr = Math.min(len, Math.floor(sr * 0.3)); for (let i = 0; i < nr; i++) sum += x[i] * x[i];
      const g = 0.32 / Math.max(1e-6, Math.sqrt(sum / nr));
      for (let i = 0; i < len; i++) x[i] *= g;
      this._pno.set(midi, buf);
      return buf;
    }
    warmPiano() { // 음마다 버퍼를 조금씩 미리 (치는 중에 처음 짓지 않게, 한 번에 8ms까지): 49음에 0.35초쯤
      if (!this.ctx || this._pnoWarm) return;
      this._pnoWarm = true;
      let m = 36;
      const step = () => { const s0 = performance.now(); while (m <= 96 && performance.now() - s0 < 8) this._pianoBuf(m++); if (m <= 96) setTimeout(step, 20); };
      step();
    }
    _piano(t, end, midi, peak) {
      const out = this.bus;
      if (!out || peak <= 0) return;
      const ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain(), lpf = ctx.createBiquadFilter();
      src.buffer = this._pianoBuf(Math.round(midi));
      lpf.type = 'lowpass'; lpf.Q.value = 0.5; lpf.frequency.value = Math.max(1200, Math.min(3200, mtof(midi) * 6)); // 부드럽게: 밝은 끝을 깎는다
      g.gain.setValueAtTime(peak, t);
      g.gain.setTargetAtTime(0, Math.max(t + 0.02, end), 0.07); // 댐퍼
      src.connect(lpf); lpf.connect(g); g.connect(out);
      src.start(t); src.stop(Math.max(t + 0.02, end) + 0.5);
    }
    /* 잼 파트너 기타 줄 (12-14, 사용자: "따듯하게 아치탑 보사 셋다 솔로연주에는 좋은것같아 … 저거 3개는 일단 써보게 해줄래???"):
     *  그 결의 줄 버퍼를 그대로 튕기고, 벤딩 · 슬라이드는 재생 속도를 그 높이에서 제 음으로 미끄러뜨린다.
     *  해머링 · 풀링(soft)은 튕기는 머리를 조금 건너뛰고 둥글게 올라오며 어둡게. 끝은 줄을 놓듯 (예전 잼 소리와 같은 0.05초) */
    _jamGtr(t, end, midi, peak, from, glide, soft) {
      const out = this.bus;
      const ctx = this.ctx;
      const T = GTR_TONES[this.jamTone];
      const src = ctx.createBufferSource();
      src.buffer = this._pluck(midi, this.jamTone);
      const base = Math.pow(2, ((Math.random() - 0.5) * 3) / 1200);
      if (from) { src.playbackRate.setValueAtTime(base * Math.pow(2, from / 12), t); src.playbackRate.exponentialRampToValueAtTime(base, t + glide); }
      else src.playbackRate.value = base;
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.Q.value = 0.5;
      lpf.frequency.value = soft ? T.lp[0] + 0.3 * (T.lp[1] - T.lp[0]) : T.lp[0] + 0.7 * (T.lp[1] - T.lp[0]);
      const g = ctx.createGain();
      const v = peak * (this.jamTrim || 0.88); // 0.88: 8분 줄이 예전 잼 소리와 같은 크기 (K-가중, 결 셋 모두 ±0.3 dB, 12-14). 결의 trim은 컴핑용
      const atk = soft ? 0.012 : Math.max(0.002, T.attack);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + atk);
      g.gain.setValueAtTime(v, Math.max(t + atk, end - 0.04));
      g.gain.setTargetAtTime(0, end - 0.04, 0.05);
      src.connect(lpf);
      lpf.connect(g);
      g.connect(this._gtrBody(out, T.body));
      src.start(t, soft ? 0.015 : 0); // 이어 붙인 음은 튕긴 머리를 건너뛴다
      src.stop(end + 0.3);
    }
    /* 멜로디 소리 (12-17 밤에 지운 [멜로디 찍기]의 소리 · 예전 학습 모드의 라인 소리. 지금 앱은 부르지 않는다): 목표음 소리보다 짧고 또렷하게 — 줄을 튕긴 것처럼 빨리 올라가서 조금 줄어든다.
     * 삼각파 몸통 + 걸러 낸 사각파 조금(소리가 패드에 묻히지 않게), 음높이별 크기는 목표음 소리와 같은 식 */
    lead(t, dur, midi, vol = 1) { this._lead(midi, t, dur, vol, this.bus); }
    _lead(midi, t, dur, vol, out) {
      if (!out) return;
      const db = Math.max(-6, Math.min(6, ((64 - midi) / 12) * 4));
      const g = 0.15 * vol * Math.pow(10, db / 20);
      const f = mtof(midi);
      const env = { attack: 0.006, sustain: 0.45, decay: 0.35, release: 0.06 };
      this._voice('triangle', midi, t, dur, Object.assign({}, env, { peak: g, cutoff: f * 6 }), out);
      this._voice('square', midi, t, dur, Object.assign({}, env, { peak: g * 0.18, sustain: 0.3, decay: 0.2, cutoff: Math.min(4000, f * 3) }), out);
    }
  }

  // 반주 보이싱: 코드톤을 F3~E4(MIDI 53~64) 안에 촘촘히
  const padVoicing = (chord) => chord.tones.map((t) => 53 + TT.theory.mod(t.pc - 53, 12)).sort((a, b) => a - b);

  // 베이스: 근음은 C2~B2, 3박째는 5도 (5도가 없는 코드는 근음). C/E처럼 베이스음을 적었으면 1박은 그 음
  function bassNotes(chord) {
    const rootMidi = 36 + TT.theory.mod(chord.rootPc - 36, 12);
    const fifthTone = chord.tones.find((t) => t.role === 'fifth');
    let fifth = fifthTone ? rootMidi + fifthTone.semis : rootMidi;
    if (fifth > 50) fifth -= 12;
    const first = chord.bass ? 36 + TT.theory.mod(TT.theory.pcOf(chord.bass) - 36, 12) : rootMidi;
    return { root: first, fifth };
  }

  TT.audio = { Backing, padVoicing, bassNotes, mtof, softClipCurve, SAFE_PRE, pluckSamples, tiltOf, GTR_TONES, bodyIR };
})(typeof window !== 'undefined' ? window : globalThis);
