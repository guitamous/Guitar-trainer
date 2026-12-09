/*
 * draft.js — 진행 편집 초안 (화면 없이 도는 모델. 편집 창은 이걸 그리기만 한다)
 *  - 마디 = 코드 칸 1~4개, 칸들의 박을 더하면 4박
 *  - 단추 입력: 근음 단추는 고른 칸에 쓴다. 방금 근음으로 채운 칸에서 또 누르면 다음 칸으로(끝이면 새 마디를 붙여서) 넘어가 쓴다.
 *    근음만 누르면 키에 맞는 4화음이 먼저 들어가서, C 키 ii–V–I은 D·G·C·C 네 번이면 된다
 *  - 글 입력과 오간다 (toText / setText). 되돌리기·다시
 *  - melody: 탐구에서 만든 멜로디(코드 칸마다 음이름 하나, 'C#' 식)를 함께 들고 다닌다. 조옮김하면 같이 옮기고,
 *    칸을 지우거나 복제하면 같이 지우고 복제한다. 되돌리기에도 들어간다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;

  // 한 마디 박 나누기 (편집 창 단추 순서)
  const PATTERNS = Object.freeze([[4], [2, 2], [3, 1], [1, 3], [2, 1, 1], [1, 1, 1, 1]]);
  const MAX_UNDO = 200;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const normKey = (k) => ({ pc: TT.theory.mod(Number(k && k.pc) || 0, 12), mode: k && k.mode === 'minor' ? 'minor' : 'major' });

  class Draft {
    constructor({ name = '', key, bars = [] } = {}) {
      this.name = name;
      this.key = normKey(key);
      this.bars = bars;             // [[{ root: {letter, acc}, quality, beats, tail, bass, autoQ }]]
      this.cur = { bar: 0, slot: 0 }; // bar === bars.length 이면 끝의 '새 마디' 자리
      this.justFilled = false;      // 방금 근음으로 채웠으면 다음 근음은 다음 칸에
      this.autoQuality = true;      // 근음만 누르면 키에 맞는 종류
      this.lastQuality = 'maj7';    // autoQuality를 끄면 이 종류로
      this.undoStack = [];
      this.redoStack = [];
      this.melody = null;           // 코드 칸마다 음이름 하나 또는 null
    }

    // ---------- 만들기 ----------
    static fromSlots(slots, key, name = '') {
      const bars = [];
      slots.forEach((s) => {
        (bars[s.bar] = bars[s.bar] || []).push({
          root: { letter: s.chord.root.letter, acc: s.chord.root.acc }, quality: s.chord.quality, beats: s.beats,
          tail: s.chord.tail, bass: s.chord.bass, autoQ: false,
        });
      });
      return new Draft({ name, key, bars: bars.filter(Boolean) });
    }
    static fromText(text, key, name = '') {
      const r = TH().parseProgression(text);
      return r.errors.length ? { errors: r.errors } : { draft: Draft.fromSlots(r.slots, key, name) };
    }

    // ---------- 읽기 ----------
    chord(s) { return TH().makeChord(s.root, s.quality, { tail: s.tail, bass: s.bass }); }
    get atEnd() { return this.cur.bar >= this.bars.length; }
    get slot() { return this.atEnd ? null : this.bars[this.cur.bar][this.cur.slot]; }
    get canUndo() { return this.undoStack.length > 0; }
    get canRedo() { return this.redoStack.length > 0; }
    patternOf(bi) { return this.bars[bi] ? this.bars[bi].map((s) => s.beats) : null; }
    toSlots() {
      const out = [];
      this.bars.forEach((bar, bi) => bar.forEach((s) => out.push({ chord: this.chord(s), beats: s.beats, bar: bi })));
      return out;
    }
    toText() { return this.bars.length ? TH().progressionText(this.toSlots()) : ''; }

    // ---------- 되돌리기 (이름은 빼고 마디·칸·키) ----------
    _state() { return clone({ bars: this.bars, cur: this.cur, key: this.key, melody: this.melody }); }
    _load(st) { this.bars = st.bars; this.cur = st.cur; this.key = st.key; this.melody = st.melody || null; this.justFilled = false; }
    // 멜로디: 칸 번호(앞에서부터 센) 다루기. 멜로디가 칸 수와 안 맞으면 손대지 않는다 (적용할 때 빠진다)
    _slotIndex(bar, slot) { let n = 0; for (let b = 0; b < bar; b++) n += this.bars[b].length; return n + slot; }
    _melodyOk() { return Array.isArray(this.melody) && this.melody.length === this.bars.reduce((n, b) => n + b.length, 0); }
    _record() {
      this.undoStack.push(this._state());
      if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
      this.redoStack = [];
    }
    undo() {
      if (!this.canUndo) return false;
      this.redoStack.push(this._state());
      this._load(this.undoStack.pop());
      return true;
    }
    redo() {
      if (!this.canRedo) return false;
      this.undoStack.push(this._state());
      this._load(this.redoStack.pop());
      return true;
    }

    // ---------- 칸 고르기 ----------
    _positions() {
      const out = [];
      this.bars.forEach((bar, bi) => bar.forEach((s, si) => out.push({ bar: bi, slot: si })));
      out.push({ bar: this.bars.length, slot: 0 });
      return out;
    }
    _index() {
      return Math.max(0, this._positions().findIndex((p) => p.bar === this.cur.bar && p.slot === this.cur.slot));
    }
    select(bar, slot = 0) {
      const b = Math.max(0, Math.min(this.bars.length, Math.floor(bar) || 0));
      const s = b < this.bars.length ? Math.max(0, Math.min(this.bars[b].length - 1, Math.floor(slot) || 0)) : 0;
      this.cur = { bar: b, slot: s };
      this.justFilled = false;
    }
    move(delta) {
      const pos = this._positions();
      this.cur = Object.assign({}, pos[Math.max(0, Math.min(pos.length - 1, this._index() + delta))]);
      this.justFilled = false;
    }

    // ---------- 단추 입력 ----------
    _quality(spell) {
      return this.autoQuality ? TH().diatonicQuality(TH().pcOf(spell), this.key) : this.lastQuality;
    }
    // 근음: 방금 채운 칸이면 다음 칸으로, 끝 자리면 새 마디를 붙여서 쓴다
    setRoot(spell) {
      this._record();
      if (this.justFilled) {
        const pos = this._positions();
        this.cur = Object.assign({}, pos[Math.min(pos.length - 1, this._index() + 1)]);
      }
      const s = { root: { letter: spell.letter, acc: spell.acc || 0 }, quality: this._quality(spell), beats: 4, tail: null, bass: null, autoQ: this.autoQuality };
      if (this.atEnd) {
        const ok = this._melodyOk();
        this.bars.push([s]);
        this.cur = { bar: this.bars.length - 1, slot: 0 };
        if (ok && this.melody.length) this.melody.push(this.melody[this.melody.length - 1]);
      } else {
        s.beats = this.slot.beats;
        this.bars[this.cur.bar][this.cur.slot] = s;
      }
      this.justFilled = true;
      return true;
    }
    // ♭·♯: 고른 칸 근음을 반음 내리거나 올린다. 같은 쪽을 한 번 더 누르면 제자리
    alter(dir) {
      const s = this.slot;
      if (!s) return false;
      this._record();
      const back = s.alt === dir; // 바로 앞에 같은 쪽을 눌렀으면 제자리로
      const acc = back ? s.root.acc - dir : Math.max(-2, Math.min(2, s.root.acc + dir));
      s.alt = back ? 0 : dir;
      // 글자는 그대로 둔다 (B♯을 C로 줄이면 ♯을 한 번 더 눌러도 B로 못 돌아온다). 코드를 만들 때 makeChord가 줄인다
      s.root = { letter: s.root.letter, acc };
      if (s.autoQ && this.autoQuality) s.quality = this._quality(s.root);
      return true;
    }
    // 코드 종류: 고른 칸에. 끝 자리면 다음에 쓸 종류로만 기억
    setQuality(q) {
      if (!TH().QUALITIES[q]) return false;
      this.lastQuality = q;
      const s = this.slot;
      if (!s) return false;
      this._record();
      s.quality = q;
      s.tail = null; // 글로 적었던 꼬리(텐션 등)는 새 종류와 안 맞을 수 있다
      s.autoQ = false;
      return true;
    }

    // ---------- 마디 ----------
    // 박 나누기: 칸이 늘면 마지막 코드를 복사해 채우고 새 칸을 고른다
    setPattern(pattern) {
      const bar = this.bars[this.cur.bar];
      if (!bar || pattern.reduce((a, b) => a + b, 0) !== 4) return false;
      this._record();
      const old = bar.length;
      if (this._melodyOk()) {
        const at = this._slotIndex(this.cur.bar, 0);
        const notes = this.melody.slice(at, at + old);
        this.melody.splice(at, old, ...pattern.map((_, i) => notes[Math.min(i, old - 1)]));
      }
      this.bars[this.cur.bar] = pattern.map((beats, i) => Object.assign(clone(bar[Math.min(i, old - 1)]), { beats }));
      this.cur.slot = pattern.length > old ? old : Math.min(this.cur.slot, pattern.length - 1);
      this.justFilled = false;
      return true;
    }
    duplicateBar() {
      const bar = this.bars[this.cur.bar];
      if (!bar) return false;
      this._record();
      if (this._melodyOk()) {
        const at = this._slotIndex(this.cur.bar, 0);
        this.melody.splice(at + bar.length, 0, ...this.melody.slice(at, at + bar.length));
      }
      this.bars.splice(this.cur.bar + 1, 0, clone(bar));
      this.cur = { bar: this.cur.bar + 1, slot: 0 };
      this.justFilled = false;
      return true;
    }
    deleteBar() {
      if (!this.bars.length) return false;
      const fromEnd = this.atEnd;
      const bi = fromEnd ? this.bars.length - 1 : this.cur.bar;
      this._record();
      if (this._melodyOk()) this.melody.splice(this._slotIndex(bi, 0), this.bars[bi].length);
      this.bars.splice(bi, 1);
      this.cur = fromEnd ? { bar: this.bars.length, slot: 0 } : { bar: Math.min(bi, this.bars.length), slot: 0 };
      this.justFilled = false;
      return true;
    }
    // 칸 지우기: 박은 앞 칸(첫 칸이면 뒤 칸)이 가져간다. 칸이 하나뿐이면 마디째. 끝 자리에서는 바로 앞 칸을 지운다
    deleteSlot() {
      if (!this.bars.length) return false;
      const fromEnd = this.atEnd;
      if (fromEnd) this.cur = { bar: this.bars.length - 1, slot: this.bars[this.bars.length - 1].length - 1 };
      this._record();
      const bi = this.cur.bar;
      const bar = this.bars[bi];
      if (this._melodyOk()) this.melody.splice(this._slotIndex(bi, this.cur.slot), 1);
      if (bar.length === 1) {
        this.bars.splice(bi, 1);
        this.cur = bi > 0 ? { bar: bi - 1, slot: this.bars[bi - 1].length - 1 } : { bar: 0, slot: 0 };
      } else {
        const [gone] = bar.splice(this.cur.slot, 1);
        const into = this.cur.slot > 0 ? this.cur.slot - 1 : 0;
        bar[into].beats += gone.beats;
        this.cur.slot = into;
      }
      if (fromEnd) this.cur = { bar: this.bars.length, slot: 0 };
      this.justFilled = false;
      return true;
    }
    clear() {
      if (!this.bars.length) return false;
      this._record();
      this.bars = [];
      this.melody = null;
      this.cur = { bar: 0, slot: 0 };
      this.justFilled = false;
      return true;
    }

    // ---------- 키 ----------
    // 기준 키만 바꾼다 (코드는 그대로. 근음 단추와 도수 표기가 바뀐다)
    setKey(key) {
      const k = normKey(key);
      if (k.pc === this.key.pc && k.mode === this.key.mode) return false;
      this._record();
      this.key = k;
      return true;
    }
    // 모든 코드를 반음 단위로 옮기고 기준 키도 같이
    transpose(semis) {
      if (!semis) return false;
      this._record();
      this._shiftKey(semis);
      return true;
    }
    // 옮기기만 (되돌리기 기록 없이: 기록은 부르는 쪽이 — transpose · 곡의 키 돌기)
    _shiftKey(semis) {
      const to = { pc: TH().mod(this.key.pc + semis, 12), mode: this.key.mode };
      this.bars.forEach((bar) => bar.forEach((s) => {
        s.root = TH().transposeRoot(s.root, s.quality, this.key, to);
        const ch = TH().flatIfSubV(TH().makeChord(s.root, s.quality), to);
        if (ch.root.letter !== TH().simplifyRoot(s.root).letter) s.root = { letter: ch.root.letter, acc: ch.root.acc };
        if (s.bass) s.bass = TH().transposeSpell(s.bass, this.key, to);
      }));
      if (Array.isArray(this.melody)) {
        this.melody = this.melody.map((n) => { const sp = TH().readNote(n); return sp ? TH().spellText(TH().transposeSpell(sp, this.key, to), false) : n; });
      }
      this.key = to;
    }

    // ---------- 글·불러오기 ----------
    // 글로 바꾸기: 읽으면 { ok }, 못 읽으면 { errors }. 내용이 같으면 되돌리기 기록을 남기지 않는다
    setText(text) {
      const r = TH().parseProgression(text);
      if (r.errors.length) return { errors: r.errors };
      if (TH().progressionText(r.slots) === this.toText()) return { ok: true, same: true };
      this._record();
      this.bars = Draft.fromSlots(r.slots, this.key).bars;
      this.select(this.cur.bar, this.cur.slot);
      return { ok: true };
    }
    // 저장한 진행·편집한 진행 불러오기 (그 키로)
    load({ text, key, name, melody }) {
      const r = TH().parseProgression(text);
      if (r.errors.length) return { errors: r.errors };
      this._record();
      this.key = normKey(key);
      this.bars = Draft.fromSlots(r.slots, this.key).bars;
      this.melody = Array.isArray(melody) && melody.length === r.slots.length ? melody.slice() : null;
      this.name = name || this.name;
      this.select(0, 0);
      return { ok: true };
    }
    // 프리셋 불러오기: 지금 기준 키의 으뜸음으로 (마이너 프리셋이면 마이너 키로)
    loadPreset(id) {
      const b = TH().buildPreset(id, this.key.pc);
      this._record();
      this.melody = null;
      this.key = { pc: this.key.pc, mode: b.preset.mode };
      this.bars = Draft.fromSlots(b.slots, this.key).bars;
      this.name = b.preset.name;
      this.select(0, 0);
      return b.preset;
    }
  }

  TT.Draft = Draft;
  TT.Draft.PATTERNS = PATTERNS;
})(typeof window !== 'undefined' ? window : globalThis);
