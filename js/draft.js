/*
 * draft.js — 진행 편집 초안 (화면 없이 도는 모델. 편집 창은 이걸 그리기만 한다)
 *  - 마디 = 코드 칸 1~4개, 칸들의 박을 더하면 4박
 *  - 단추 입력 (12-23 밤 다시 정함, 사용자: "기준이 애매해서 자꾸 수정하려는데 새로 생성되고 새로 생성하려는데 수정되고 이런느낌이라서"): 커서 자리가 곧 하는 일.
 *    커서가 코드 칸 위 = 고치기 (근음 · 종류 · ♭♯ 모두 그 칸만, 몇 번을 눌러도 안 넘어간다) · 커서가 끝 자리('＋ 코드 붙이기') = 붙이기 (근음을 누를 때마다 새 마디가 붙고 커서는 계속 끝 자리).
 *    끝 자리에서 종류 · ♭♯ · 박 나누기 · 칸 지우기는 방금 붙인 마지막 칸에 (글 쓸 때 커서 바로 앞 글자처럼: editPos · editSlot).
 *    예전(12-23까지)에는 '방금 근음으로 채운 칸에서 또 누르면 다음 칸으로 넘어가 덮어쓴다'(justFilled)였는데 그 상태가 화면에 안 보였다.
 *    근음만 누르면 키에 맞는 4화음이 먼저 들어가서, C 키 ii–V–I은 끝 자리에서 D·G·C·C 네 번이면 된다
 *  - 글 입력과 오간다 (toText / setText). 되돌리기·다시
 *  - 칸마다 들고 다니던 멜로디(melody) · 프리셋 불러오기(loadPreset)는 12-17 밤에 지웠다 (그 멜로디를 만들던 탐구 · 진행 목록을 지우며)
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
      this.cur = { bar: 0, slot: 0 }; // bar === bars.length 이면 끝의 '새 마디' 자리 (붙이기)
      this.autoQuality = true;      // 근음만 누르면 키에 맞는 종류
      this.lastQuality = 'maj7';    // autoQuality를 끄면 이 종류로
      this.undoStack = [];
      this.redoStack = [];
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
    // 손보는 칸 (종류 · ♭♯ · 박 나누기가 닿는 곳): 코드 칸 위면 그 칸, 끝 자리(붙이기)면 방금 붙인 마지막 칸
    get editPos() { const n = this.bars.length; return this.atEnd && n ? { bar: n - 1, slot: this.bars[n - 1].length - 1 } : this.cur; }
    get editSlot() { const p = this.editPos; return p.bar < this.bars.length ? this.bars[p.bar][p.slot] : null; }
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
    _state() { return clone({ bars: this.bars, cur: this.cur, key: this.key }); }
    _load(st) { this.bars = st.bars; this.cur = st.cur; this.key = st.key; }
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
    }
    move(delta) {
      const pos = this._positions();
      this.cur = Object.assign({}, pos[Math.max(0, Math.min(pos.length - 1, this._index() + delta))]);
    }

    // ---------- 단추 입력 ----------
    _quality(spell) {
      return this.autoQuality ? TH().diatonicQuality(TH().pcOf(spell), this.key) : this.lastQuality;
    }
    // 근음: 코드 칸 위면 그 칸만 바꾼다 (안 넘어간다) · 끝 자리면 새 마디를 붙이고 커서는 계속 끝 자리 (이어서 누르면 계속 붙는다)
    setRoot(spell) {
      this._record();
      const s = { root: { letter: spell.letter, acc: spell.acc || 0 }, quality: this._quality(spell), beats: 4, tail: null, bass: null, autoQ: this.autoQuality };
      if (this.atEnd) {
        this.bars.push([s]);
        this.cur = { bar: this.bars.length, slot: 0 };
      } else {
        s.beats = this.slot.beats;
        this.bars[this.cur.bar][this.cur.slot] = s;
      }
      return true;
    }
    // ♭·♯: 손보는 칸(끝 자리면 방금 붙인 칸) 근음을 반음 내리거나 올린다. 같은 쪽을 한 번 더 누르면 제자리
    alter(dir) {
      const s = this.editSlot;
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
    // 코드 종류: 손보는 칸에 (끝 자리면 방금 붙인 칸). 빈 곡이면 다음에 쓸 종류로만 기억
    setQuality(q) {
      if (!TH().QUALITIES[q]) return false;
      this.lastQuality = q;
      const s = this.editSlot;
      if (!s) return false;
      this._record();
      s.quality = q;
      s.tail = null; // 글로 적었던 꼬리(텐션 등)는 새 종류와 안 맞을 수 있다
      s.autoQ = false;
      return true;
    }

    // ---------- 마디 ----------
    // 박 나누기: 칸이 늘면 마지막 코드를 복사해 채우고 새 칸을 고른다 (끝 자리에서 나누면 마지막 마디를 나누고 새 칸으로 — 그 칸을 고친 뒤 다시 끝 자리로 가서 붙인다)
    setPattern(pattern) {
      const atEnd = this.atEnd, bi = atEnd ? this.bars.length - 1 : this.cur.bar, bar = this.bars[bi];
      if (!bar || pattern.reduce((a, b) => a + b, 0) !== 4) return false;
      this._record();
      const old = bar.length;
      this.bars[bi] = pattern.map((beats, i) => Object.assign(clone(bar[Math.min(i, old - 1)]), { beats }));
      if (pattern.length > old) this.cur = { bar: bi, slot: old };
      else if (!atEnd) this.cur.slot = Math.min(this.cur.slot, pattern.length - 1);
      return true;
    }
    duplicateBar() {
      const bar = this.bars[this.cur.bar];
      if (!bar) return false;
      this._record();
      this.bars.splice(this.cur.bar + 1, 0, clone(bar));
      this.cur = { bar: this.cur.bar + 1, slot: 0 };
      return true;
    }
    deleteBar() {
      if (!this.bars.length) return false;
      const fromEnd = this.atEnd;
      const bi = fromEnd ? this.bars.length - 1 : this.cur.bar;
      this._record();
      this.bars.splice(bi, 1);
      this.cur = fromEnd ? { bar: this.bars.length, slot: 0 } : { bar: Math.min(bi, this.bars.length), slot: 0 };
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
      return true;
    }
    clear() {
      if (!this.bars.length) return false;
      this._record();
      this.bars = [];
      this.cur = { bar: 0, slot: 0 };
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
    load({ text, key, name }) {
      const r = TH().parseProgression(text);
      if (r.errors.length) return { errors: r.errors };
      this._record();
      this.key = normKey(key);
      this.bars = Draft.fromSlots(r.slots, this.key).bars;
      this.name = name || this.name;
      this.select(0, 0);
      return { ok: true };
    }
  }

  TT.Draft = Draft;
  TT.Draft.PATTERNS = PATTERNS;
})(typeof window !== 'undefined' ? window : globalThis);
