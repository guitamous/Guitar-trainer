/*
 * audio.js — 반주
 *  - Web Audio로 코드(패드), 베이스(1·3박), 메트로놈, 목표음 소리를 낸다
 *  - 언제 칠지는 app.js의 스케줄러가 정하고, 여기서는 정해진 시각에 소리만 예약한다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  class Backing {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.bus = null; // 재생 한 번마다 새로 만드는 출력. 정지하면 이것만 끊는다
      this.volume = 0.8;
    }

    async start() {
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) throw new Error('이 브라우저에서는 반주를 재생할 수 없어요. (Web Audio 미지원)');
        this.ctx = new AC({ latencyHint: 'interactive' });
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 3;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running') await this.ctx.resume();
      this.bus = this.ctx.createGain();
      this.bus.connect(this.master);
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
    }

    get now() { return this.ctx ? this.ctx.currentTime : 0; }
    get latency() { return this.ctx ? this.ctx.outputLatency || this.ctx.baseLatency || 0 : 0; }

    setVolume(v) {
      this.volume = v;
      if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    }

    _voice(type, midi, t, dur, env) {
      if (!this.bus) return;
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
      g.connect(this.bus);
      osc.start(t);
      osc.stop(end + 0.3);
    }

    click(t, accent) {
      this._voice('sine', accent ? 96 : 89, t, 0.04, { peak: accent ? 0.3 : 0.17, attack: 0.001, sustain: 0.001, decay: 0.012, release: 0.02 });
    }
    chord(t, dur, midis) {
      const peak = 0.15 / Math.sqrt(midis.length);
      midis.forEach((m) => {
        this._voice('triangle', m, t, dur, { peak, attack: 0.012, sustain: 0.35, decay: 0.35, release: 0.12, cutoff: 2200 });
        this._voice('sine', m, t, dur, { peak: peak * 0.5, attack: 0.02, sustain: 0.5, decay: 0.6, release: 0.12, detune: 6 });
      });
    }
    bass(t, dur, midi) {
      this._voice('triangle', midi, t, dur, { peak: 0.42, attack: 0.006, sustain: 0.35, decay: 0.18, release: 0.06, cutoff: 900 });
    }
    guide(t, dur, midi) {
      this._voice('sine', midi, t, dur, { peak: 0.14, attack: 0.015, sustain: 0.6, decay: 0.3, release: 0.08 });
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

  TT.audio = { Backing, padVoicing, bassNotes, mtof };
})(typeof window !== 'undefined' ? window : globalThis);
