/*
 * explore.js — 탐구 모드: 멜로디로 코드 고르기 (반 작곡)
 *  가이드톤 연습이 기본이고, 여기는 연구실이다.
 *  마디마다 멜로디 음 두 개: 1박 = 앞 마디에서 넘어온 음(첫 마디는 시작 음), 3박 = 이 코드에서 끝낸 음
 *  1) 지금 코드에서 끝낼 음을 고른다 (키 기준 스케일 음: 1도·5도·텐션도)
 *  2) 그 음을 다음 코드의 1·3·5·7도나 텐션(9·11·13) 중 무엇으로 들을지 고르면 코드가 정해진다
 *     → 같은 음이 새 코드에서 다른 색으로 들린다. 반복하면 멜로디가 이끄는 진행이 나온다
 *  3) 지난 마디를 누르면 멜로디는 그대로 두고 코드만 바꿔 본다 (고쳐 쓰기)
 *  4) 들어 보고, 저장하거나 연습으로 보낸다. 마디마다 1박 음은 멜로디 방식의 목표음이 된다
 *  모델(ExploreChain)은 화면 없이 돌고, 창은 #exploreDlg가 있을 때만 붙는다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;
  const FB = () => TT.fretboard;
  const GUITAR = [40, 79]; // 6번줄 개방 E2 ~ 1번줄 15프렛 G5

  // pc 음 가운데 ref에 가장 가까운 음높이. [lo, hi] 안에서 먼저 찾고, 없으면 기타 음역에서
  function nearestMidi(pc, ref, lo = GUITAR[0], hi = GUITAR[1]) {
    const pick = (a, b) => {
      let best = null;
      for (let m = a; m <= b; m++) {
        if (TH().mod(m, 12) !== pc) continue;
        if (best == null || Math.abs(m - ref) < Math.abs(best - ref) || (Math.abs(m - ref) === Math.abs(best - ref) && m < best)) best = m;
      }
      return best;
    };
    const inRange = pick(Math.max(lo, GUITAR[0]), Math.min(hi, GUITAR[1]));
    return inRange != null ? inRange : pick(GUITAR[0], GUITAR[1]);
  }

  // 스케일 음(또는 toneOf 결과) t를 멜로디 음 하나로: degree는 그 코드에서의 자리 (화면 표기)
  const noteFrom = (t, midi) => ({ pc: t.pc, midi, label: t.label, degree: t.degree, name: t.name, spell: t.spell, kind: t.kind, guide: !!t.guide });

  // ---------- 모델 ----------
  class ExploreChain {
    // key: { pc, mode }, start: 시작 코드, startPc: 시작 음(없으면 근음)
    // position: 연습 범위 — 음 높이를 연습(멜로디 방식)과 같은 규칙으로 고른다 (positions.nearestPitch)
    // position이 없으면 range: [lo, hi] 음역에서 가장 가까운 높이. ref: 첫 음 근처 (없으면 범위 가운데)
    constructor({ key, start, position = null, range = GUITAR, ref = null, startPc = null }) {
      this.key = key;
      this.position = position;
      this.range = range;
      this.ref = ref != null ? ref : position ? position.centerMidi : 64;
      this.steps = [{ chord: start, pivot: null, landing: null }];
      this.setStart(startPc == null ? start.rootPc : startPc);
    }
    // pc 음의 높이: ref에 가장 가까운 높이. 연습 범위가 있으면 엔진과 같은 규칙이라 탐구에서 들은 멜로디를 그대로 연습한다
    heightOf(pc, ref) {
      return this.position ? TT.positions.nearestPitch(this.position, pc, ref).midi : nearestMidi(TH().mod(pc, 12), ref, this.range[0], this.range[1]);
    }
    /* 멜로디가 있는 진행(코드 하나가 한 마디)을 다시 사슬로: 마디마다 1박 음 = 멜로디, 3박 음 = 다음 마디의 1박 음
     * chords: 마디마다 코드, notes: 마디마다 음 { letter, acc }. 탐구에서 보낸 진행을 다시 열어 고칠 때 */
    static fromMelody({ key, chords, notes, position = null, range, ref = null }) {
      if (!chords.length || chords.length !== notes.length) return null;
      const ch = new ExploreChain({ key, start: chords[0], position, range, ref });
      const pcOf = (n) => TH().pcOf(n);
      let prevMidi = ch.ref;
      ch.steps = chords.map((chord, i) => {
        const midi = i === 0 ? ch.heightOf(pcOf(notes[0]), ch.ref) : prevMidi;
        const pivot = noteFrom(TH().toneOf(chord, pcOf(notes[i]), key), midi);
        let landing = null;
        if (i < chords.length - 1) {
          prevMidi = ch.heightOf(pcOf(notes[i + 1]), midi);
          landing = noteFrom(TH().toneOf(chord, pcOf(notes[i + 1]), key), prevMidi);
        }
        return { chord, pivot, landing };
      });
      return ch;
    }
    // 되돌리기용: 지금 사슬을 통째로 저장·복원 (코드 바꾸기·시작 음 바꾸기도 되돌릴 수 있게)
    snapshot() { return this.steps.map((x) => ({ chord: x.chord, pivot: x.pivot && Object.assign({}, x.pivot), landing: x.landing && Object.assign({}, x.landing) })); }
    restore(snap) { this.steps = snap.map((x) => ({ chord: x.chord, pivot: x.pivot && Object.assign({}, x.pivot), landing: x.landing && Object.assign({}, x.landing) })); }
    get current() { return this.steps[this.steps.length - 1]; }
    get last() { return this.steps.length - 1; }
    scaleOf(step) { return TH().keyChordScale(step.chord, this.key); }
    // i번째 마디 코드의 키 기준 스케일 음 (가이드톤이 아닌 음 = explore: 탐구 대상)
    noteOptions(i = this.last) {
      return this.scaleOf(this.steps[i]).tones.map((t) => Object.assign({}, t, { explore: !t.guide }));
    }
    landingOptions() { return this.noteOptions(this.last); }
    // 첫 마디에서 처음 칠 음. 높이는 연습 범위 가운데에 가깝게
    setStart(pc) {
      const t = this.noteOptions(0).find((x) => x.pc === TH().mod(pc, 12));
      if (!t) return null;
      this.steps[0].pivot = noteFrom(t, this.heightOf(t.pc, this.ref));
      this.reflow();
      return this.steps[0].pivot;
    }
    // 첫 마디 1박 음부터 높이를 다시 잡는다: 끝낸 음은 그 마디 1박 음에 가깝게, 다음 마디 1박 음 = 끝낸 음
    reflow() {
      this.steps.forEach((s, i) => {
        if (i > 0 && this.steps[i - 1].landing) s.pivot = Object.assign({}, s.pivot, { midi: this.steps[i - 1].landing.midi });
        if (s.landing) s.landing = Object.assign({}, s.landing, { midi: this.heightOf(s.landing.pc, s.pivot.midi) });
      });
    }
    // 지금(마지막) 마디에서 끝낼 음: 넘어온 음에 가장 가까운 높이로 (멀리 뛰지 않게)
    land(pc) {
      const t = this.landingOptions().find((x) => x.pc === TH().mod(pc, 12));
      if (!t) return null;
      const cur = this.current;
      const ref = cur.pivot ? cur.pivot.midi : this.ref;
      cur.landing = noteFrom(t, this.heightOf(t.pc, ref));
      return cur.landing;
    }
    // 코드 후보 (theory.chordsWithTone: 줄마다 1·3·5·7·9·11·13)
    //  i가 없으면 이어 쓰기: 지금 마디에서 끝낸 음을 다음 코드의 무엇으로
    //  i가 있으면 고쳐 쓰기: i번째 마디의 넘어온 음(첫 마디는 시작 음)을 다른 코드의 무엇으로
    candidates(i) {
      if (i == null) {
        const cur = this.current;
        return cur.landing ? TH().chordsWithTone(cur.landing.pc, this.key, cur.chord) : [];
      }
      const s = this.steps[i];
      return s && s.pivot ? TH().chordsWithTone(s.pivot.pc, this.key, i > 0 ? this.steps[i - 1].chord : null) : [];
    }
    // 후보 대신 코드만 받으면 그 음이 코드에서 무엇인지 계산해서 후보 모양으로
    _cand(c, pc) {
      if (c && c.chord) return c;
      const t = TH().toneOf(c, pc, this.key);
      return { chord: c, label: t.label, degree: t.degree, noteName: t.name, noteSpell: t.spell, tension: t.kind !== 'chord' };
    }
    // 넘어온 음: 높이는 그대로, 이름과 자리는 새 코드 기준 (G♯ → A♭, 5 → ♭3)
    _pivot(note, cand) {
      const ct = cand.chord.tones.find((t) => t.pc === note.pc);
      return {
        pc: note.pc, midi: note.midi, label: cand.label, degree: cand.degree, name: cand.noteName, spell: cand.noteSpell,
        kind: cand.tension ? 'tension' : 'chord', guide: !!(ct && ct.guide),
      };
    }
    // 다음 마디로: 끝낸 음이 그대로 넘어가 새 코드의 cand.degree가 된다
    next(cand) {
      const land = this.current.landing;
      if (!land || !cand) return false;
      const c = this._cand(cand, land.pc);
      this.steps.push({ chord: c.chord, pivot: this._pivot(land, c), landing: null });
      return true;
    }
    // i번째 마디 코드 바꾸기. 멜로디(넘어온 음·끝낸 음)는 그대로, 끝낸 음이 새 코드에서 무엇인지 다시 적는다
    replace(i, cand) {
      const s = this.steps[i];
      if (!s || !s.pivot || !cand) return false;
      const c = this._cand(cand, s.pivot.pc);
      if (!c.chord.tones || (c.noteSpell && TH().pcOf(c.noteSpell) !== s.pivot.pc)) return false; // 다른 음의 후보
      s.chord = c.chord;
      s.pivot = this._pivot(s.pivot, c);
      if (s.landing) s.landing = noteFrom(TH().toneOf(s.chord, s.landing.pc, this.key), s.landing.midi);
      return true;
    }
    // i번째 마디까지만 남기고 거기서 다시 쓴다 (그 마디의 끝낸 음도 지운다)
    cutAfter(i) {
      if (!(i >= 0 && i < this.steps.length)) return false;
      this.steps.length = i + 1;
      this.steps[i].landing = null;
      return true;
    }
    // 한 단계 되돌리기: 끝낸 음부터 지우고, 없으면 마지막 코드를
    undo() {
      const cur = this.current;
      if (cur.landing) { cur.landing = null; return true; }
      if (this.steps.length > 1) { this.steps.pop(); return true; }
      return false;
    }
    // 진행 글 (코드 하나가 한 마디. 텐션은 적은 그대로: Fmaj7(9))
    toText() { return '| ' + this.steps.map((s) => s.chord.ascii).join(' | ') + ' |'; }
    // 마디마다 1박에 칠 음(넘어온 음, 첫 마디는 시작 음) — 멜로디 방식의 목표음
    targets() { return this.steps.map((s) => TH().spellText(s.pivot.spell, false)); }
    // 멜로디: 마디마다 [1박 음, 3박 음]
    melody() {
      return this.steps.map((s) => ({ chord: s.chord, pivot: s.pivot, landing: s.landing }));
    }
  }

  TT.ExploreChain = ExploreChain;
  TT.explore = { nearestMidi };

  // ---------- 창 ----------
  if (typeof document === 'undefined') return;
  const dlg = document.getElementById('exploreDlg');
  if (!dlg) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const keyLabel = (key) => TH().spellText(TH().keyTonic(key.pc, key.mode)) + (key.mode === 'minor' ? ' 마이너' : ' 메이저');
  function chordMarkup(ch) {
    const r = ch.root;
    const acc = r.acc ? `<span class="acc">${r.acc > 0 ? '♯' : '♭'}</span>` : '';
    const q = ch.suffix ? `<span class="q">${TH().pretty(ch.suffix)}</span>` : '';
    return `<span class="cs"><span class="l">${r.letter}</span>${acc}${q}</span>`;
  }
  const noteText = (n) => FB().noteName(n.midi, n.spell);
  const CATS = ['diatonic', 'secondary', 'borrowed', 'subV', 'other'];

  let chain = null;
  let position = null;
  let opts = {};
  let board = null;
  let fallbackBacking = null;
  let player = null; // { backing, timer, kind: 'all' | 'preview' }
  let playToken = 0; // 반주 장치를 켜는 사이에 다른 소리를 눌렀으면 앞의 것은 치지 않는다
  let sel = null;    // 고쳐 쓰는 마디 (null = 마지막 마디에서 이어 쓰기)
  let startIdx = 0;  // 시작 코드 칸에서 고른 번호
  let dirty = false; // 저장하거나 연습으로 보내지 않은 변경이 있는지
  let history = [];  // 되돌리기: 바꾸기 전 사슬 (끝낼 음·다음 코드·코드 바꾸기·시작 음·다시 쓰기 모두)
  let loadedNote = ''; // 연습 중인 멜로디 진행을 불러왔으면 알림
  const shown = new Set(CATS); // 후보에 보여 줄 분류

  $('exKey').innerHTML = ['major', 'minor'].map((mode) => `<optgroup label="${mode === 'major' ? '메이저' : '마이너'}">`
    + Array.from({ length: 12 }, (_, pc) => `<option value="${pc}:${mode}">${TH().spellText(TH().keyTonic(pc, mode))}${mode === 'minor' ? ' 마이너' : ''}</option>`).join('')
    + '</optgroup>').join('');

  // 키의 1~7도 4화음 (시작 코드 고르기)
  function diatonicChords(key) {
    return TH().keyScale(key).map((sp) => TH().makeChord(sp, TH().diatonicQuality(TH().pcOf(sp), key)));
  }
  function fillStart(key, selected) {
    const list = diatonicChords(key);
    $('exStart').innerHTML = list.map((c, i) => `<option value="${i}">${esc(c.symbol)} (${esc(TH().romanOf(c, key))})</option>`).join('');
    $('exStart').value = String(selected || 0);
    return list;
  }
  // 첫 마디 코드가 키의 4화음이면 그 칸을, 아니면(고쳐 쓰기·불러오기) '바꾼 코드' 칸을 보여 준다. 고르면 그 코드로 새로 시작
  function syncStart() {
    const first = chain.steps[0].chord;
    const list = diatonicChords(chain.key);
    const i = list.findIndex((c) => c.symbol === first.symbol);
    const extra = $('exStart').querySelector('option[value="x"]');
    if (i >= 0) {
      if (extra) extra.remove();
      $('exStart').value = String(i);
      startIdx = i;
      return;
    }
    const label = `${first.symbol} (바꾼 코드)`;
    if (extra) extra.textContent = label;
    else $('exStart').insertAdjacentHTML('afterbegin', `<option value="x" disabled>${esc(label)}</option>`);
    $('exStart').value = 'x';
  }
  function reset(key, startIndex) {
    startIdx = startIndex || 0;
    const list = fillStart(key, startIdx);
    chain = new TT.ExploreChain({ key, start: list[startIdx], position });
    sel = null;
    dirty = false;
    history = [];
    loadedNote = '';
    $('exKey').value = `${key.pc}:${key.mode}`;
    stopPlay();
    render();
  }

  // 지판에서 칠 자리: 연습 범위 안을 먼저, 없으면 범위에서 가장 가까운 자리
  function placeOf(midi, nearFret) {
    const cells = TT.positions.pitchPlaces(position, TH().mod(midi, 12)).cells.filter((c) => c.midi === midi);
    const hand = nearFret == null ? position.centerFret : nearFret;
    const cost = (c) => (c.stretch ? 5 : 0) + Math.abs(c.fret - hand) * 0.1;
    if (cells.length) return cells.slice().sort((a, b) => cost(a) - cost(b))[0];
    const mid = position.centerFret; // 연습 범위 근처에 그 높이가 없으면(드묾) 아무 줄에서나 가까운 자리
    return FB().placesOf(midi).slice().sort((a, b) => Math.abs(a.fret - mid) - Math.abs(b.fret - mid))[0] || null;
  }
  const asTarget = (note, nearFret) => {
    const pl = placeOf(note.midi, nearFret);
    return pl ? { string: pl.string, fret: pl.fret, midi: note.midi, tone: { name: note.name, degree: note.degree, guide: note.guide } } : null;
  };

  // ---------- 그리기 ----------
  function toneButtons(list, onPc, act) {
    return list.map((t) => {
      const on = onPc === t.pc;
      const cls = t.kind === 'chord' ? (t.guide ? 'guide' : 'chord') : t.kind === 'tension' ? 'tension' : 'avoid';
      const tag = t.guide ? '가이드톤' : t.kind === 'scale' ? '어보이드' : t.kind === 'tension' ? '텐션' : '코드톤';
      return `<button type="button" class="ed-key ex-tone ${cls}${on ? ' is-on' : ''}" data-act="${act}" data-pc="${t.pc}" aria-pressed="${on}">`
        + `<b>${esc(t.degree)}</b><span>${esc(t.name)}</span><i>${tag}</i></button>`;
    }).join('');
  }
  function startBlock(step) {
    return `<h3 class="ex-h" id="exStartTitle">시작 음 <span class="ex-sub">${chordMarkup(step.chord)} 위에서 처음 칠 음 · 기본은 근음, 안 바꿔도 돼요</span></h3>`
      + `<div class="ed-keys ex-lands" id="exStartNotes" role="group" aria-labelledby="exStartTitle">${toneButtons(chain.noteOptions(0), step.pivot && step.pivot.pc, 'start')}</div>`;
  }
  function chip(c, now) {
    const on = !!now && c.chord.symbol === now.symbol;
    const why = [`${c.noteName} = ${c.chord.symbol}의 ${c.degree}`, c.categoryName, c.relation ? c.roman : '',
      c.common ? `앞 코드와 공통음 ${c.common}개` : '', c.fifthDown ? '근음이 5도 아래로' : '', c.same ? '앞 코드와 같은 코드 (한 마디 더)' : '']
      .filter(Boolean).join(' · ');
    return `<button type="button" class="ex-chip cat-${c.category}${on ? ' is-on' : ''}" data-act="pick" data-i="${c.i}" aria-pressed="${on}" title="${esc(why)}">`
      + `<span class="ex-chip-chord">${chordMarkup(c.chord)}</span>`
      + `<span class="ex-chip-meta"><b${c.guide ? ' class="g" title="이 코드의 가이드톤"' : ''}>${esc(c.degree)}</b> · ${esc(c.relation || c.roman)}`
      + `${c.fifthDown ? ' <i class="ex-tag">5↓</i>' : ''}${c.same ? ' <i class="ex-tag same">같은 코드</i>' : ''}</span></button>`;
  }
  // 이 음을 무엇으로 들을까: 줄 = 1·3·5·7·9·11·13, 칸 = 코드 (분류 색). now = 지금 고른 코드(고쳐 쓰기)
  function rolesBlock(title, sub, cands, now) {
    const legend = '<span class="ex-cat-label">보일 분류</span>' + CATS.map((id) => `<button type="button" class="ex-cat cat-${id}" data-cat="${id}" aria-pressed="${shown.has(id)}" title="눌러서 숨기기·보이기">${esc(TH().CATEGORY[id].short)}</button>`).join('');
    const rows = TH().TONE_ROWS.map((r) => {
      const items = cands.map((c, i) => Object.assign({ i }, c)).filter((c) => c.row === r.id && shown.has(c.category));
      return `<div class="ex-row${r.tension ? ' is-tension' : ''}"><span class="ex-row-h">${esc(r.name)}</span>`
        + `<div class="ex-chips">${items.map((c) => chip(c, now)).join('') || '<span class="ex-none">고른 분류에는 없어요</span>'}</div></div>`;
    }).join('');
    return `<h3 class="ex-h">${title}${sub ? ` <span class="ex-sub">${sub}</span>` : ''}</h3>`
      + `<div class="ex-legend" role="group" aria-label="보여 줄 코드 분류">${legend}<span class="ex-legend-note"><i class="ex-tag">5↓</i> 근음이 5도 아래로</span></div>`
      + `<div class="ex-roles" id="exCands">${rows}</div>`;
  }
  // 칩 표: 하나만 Tab 정지점(고른 칩, 없으면 첫 칩), ← → 칩 사이, ↑ ↓ 줄 사이
  function rovingChips() {
    const chips = [...$('exPanel').querySelectorAll('.ex-chip')];
    if (!chips.length) return;
    const home = chips.find((c) => c.classList.contains('is-on')) || chips[0];
    chips.forEach((c) => { c.tabIndex = c === home ? 0 : -1; });
  }
  $('exPanel').addEventListener('keydown', (e) => {
    const chip = e.target.closest && e.target.closest('.ex-chip');
    if (!chip || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    const chips = [...$('exPanel').querySelectorAll('.ex-chip')];
    const rows = [...$('exPanel').querySelectorAll('.ex-row')].map((r) => [...r.querySelectorAll('.ex-chip')]).filter((r) => r.length);
    const ri = rows.findIndex((r) => r.includes(chip));
    const ci = rows[ri].indexOf(chip);
    let to = null;
    if (e.key === 'ArrowRight') to = chips[chips.indexOf(chip) + 1];
    else if (e.key === 'ArrowLeft') to = chips[chips.indexOf(chip) - 1];
    else if (e.key === 'ArrowDown' && rows[ri + 1]) to = rows[ri + 1][Math.min(ci, rows[ri + 1].length - 1)];
    else if (e.key === 'ArrowUp' && rows[ri - 1]) to = rows[ri - 1][Math.min(ci, rows[ri - 1].length - 1)];
    else if (e.key === 'Home') to = chips[0];
    else if (e.key === 'End') to = chips[chips.length - 1];
    e.preventDefault();
    if (!to) return;
    chips.forEach((c) => { c.tabIndex = c === to ? 0 : -1; });
    to.focus();
  });
  // 스케일 이름과 키에서 바꾼 음. 빌려온 코드면 빌려 온 키(같은 으뜸음 반대 조) 기준으로
  const scaleText = (scale) => {
    const ch = scale.changes && scale.changes.length ? scale.changes.map((c) => `${c.from}→${c.to}`).join(', ') : '';
    const from = scale.borrowed ? keyLabel({ pc: chain.key.pc, mode: chain.key.mode === 'minor' ? 'major' : 'minor' }) : keyLabel(chain.key);
    const note = scale.borrowed ? ` (${from}에서 빌려옴${ch ? `: ${ch}` : ''})` : ch ? ` (${from}에서 ${ch})` : scale.far ? ' (키에서 먼 코드: 코드 종류의 스케일)' : '';
    return `${scale.rootName} ${scale.name}${note}`;
  };
  const KIND_NOTE = { out: ' · 이 코드의 스케일 밖이에요', scale: ' · 어보이드 (지나가는 음)' };

  // 다시 그리면(innerHTML) 누른 단추가 사라져 키보드 초점이 날아간다: 같은 단추를 찾아 초점을 돌려준다
  function focusKey(el) {
    if (!el || !dlg.contains(el) || el.tagName !== 'BUTTON') return null;
    if (el.classList.contains('ex-card')) return { sel: `#exChain .ex-card[data-i="${el.dataset.i}"]` };
    if (el.dataset.cat) return { sel: `#exPanel [data-cat="${el.dataset.cat}"]` };
    if (el.dataset.act === 'start' || el.dataset.act === 'land') return { sel: `#exPanel [data-act="${el.dataset.act}"][data-pc="${el.dataset.pc}"]` };
    if (el.dataset.act === 'pick' && sel != null) return { sel: `#exPanel [data-act="pick"][data-i="${el.dataset.i}"]` }; // 고쳐 쓰기: 같은 칸에 남아 다른 코드와 비교
    if (el.closest('#exPanel')) return { sel: null }; // 고른 코드·되돌아가기 등: 새 칸의 첫 단추로
    return null;
  }
  function restoreFocus(key) {
    if (!key) return;
    const el = (key.sel && dlg.querySelector(key.sel)) || $('exPanel').querySelector('button');
    if (el) el.focus({ preventScroll: true });
  }

  function render() {
    const focus = focusKey(document.activeElement);
    const steps = chain.melody();
    const last = chain.last;
    if (sel != null && sel > last) sel = null;
    const at = sel == null ? last : sel;
    const cur = chain.steps[at];

    // 사슬: 마디 카드(누르면 고쳐 쓰기)와 멜로디 음
    $('exChain').innerHTML = steps.map((s, i) => {
      const p = s.pivot;
      const pivot = p ? `<span class="ex-pivot" title="${i ? '앞 마디에서 넘어온 음' : '시작 음'}"><span aria-hidden="true">${i ? '▶' : '●'}</span><span class="sr-only">${i ? '넘어온 음' : '시작 음'}</span> ${esc(p.name)} <b>${esc(p.degree)}</b></span>` : '';
      const land = s.landing
        ? `<span class="ex-land${s.landing.kind === 'out' ? ' is-out' : ''}" title="이 코드에서 끝낸 음"><span aria-hidden="true">■</span><span class="sr-only">끝낸 음</span> ${esc(s.landing.name)} <b>${esc(s.landing.degree)}</b></span>`
        : (i === last ? '<span class="ex-land ex-wait">끝낼 음 고르기</span>' : '');
      const cls = `ex-card${i === last ? ' is-now' : ''}${sel === i ? ' is-sel' : ''}`;
      return `${i ? '<span class="ex-arrow" aria-hidden="true">→</span>' : ''}`
        + `<button type="button" class="${cls}" data-i="${i}" aria-pressed="${sel === i}" title="${sel === i ? '다시 누르면 이어 쓰기로' : '눌러서 이 마디 코드 바꾸기'}">`
        + `<span class="ex-chord"><span class="ex-bar">${i + 1}</span>${chordMarkup(s.chord)}<span class="ex-roman">${esc(TH().romanOf(s.chord, chain.key))}</span></span>${pivot}${land}</button>`;
    }).join('');
    const card = $('exChain').querySelector(`.ex-card[data-i="${at}"]`);
    if (sel == null) $('exChain').scrollLeft = $('exChain').scrollWidth;
    else if (card) $('exChain').scrollLeft = Math.max(0, card.offsetLeft - $('exChain').clientWidth / 2 + card.offsetWidth / 2);

    // 고르는 칸
    const scale = chain.scaleOf(cur);
    let html = '';
    if (sel != null) {
      html += '<div class="ex-edit-head">'
        + `<h3 class="ex-h">${at + 1}마디 코드 바꾸기 <span class="ex-sub">멜로디는 그대로 두고 코드만</span></h3>`
        + '<button type="button" class="btn small" data-act="back">이어 쓰기로 돌아가기</button>'
        + (at < last ? `<button type="button" class="btn small" data-act="cut">${at + 1}마디에서 다시 쓰기</button>` : '')
        + '</div>';
      if (at === 0) html += startBlock(cur);
      html += rolesBlock(`${esc(noteText(cur.pivot))}을(를) 무엇으로 들을까요?`,
        `지금: ${chordMarkup(cur.chord)}의 ${esc(cur.pivot.degree)} · ${esc(scaleText(scale))}`, chain.candidates(at), cur.chord);
      if (cur.landing) {
        html += `<p class="ex-landnote">이 마디에서 끝낸 음 <b>${esc(cur.landing.name)}</b> = ${esc(cur.chord.symbol)}의 ${esc(cur.landing.degree)}${KIND_NOTE[cur.landing.kind] || ''}</p>`;
      }
    } else {
      if (chain.steps.length === 1) html += startBlock(cur);
      html += `<h3 class="ex-h" id="exLandTitle">① ${chordMarkup(cur.chord)} 위에서 끝낼 음 <span class="ex-scale">${esc(scaleText(scale))}</span></h3>`
        + `<div class="ed-keys ex-lands" id="exLand" role="group" aria-labelledby="exLandTitle">${toneButtons(chain.landingOptions(), cur.landing && cur.landing.pc, 'land')}</div>`;
      html += cur.landing
        ? rolesBlock(`② ${esc(noteText(cur.landing))}을(를) 다음 코드의 무엇으로 들을까요?`, '', chain.candidates(), null)
        : '<p class="hint ex-hint">① 에서 끝낼 음을 고르면, 그 음을 다음 코드의 1·3·5·7도나 텐션(9·11·13)으로 쓰는 코드가 나와요. 지난 마디를 누르면 멜로디는 그대로 두고 코드만 바꿔 볼 수 있어요.</p>';
    }
    $('exPanel').innerHTML = html;
    rovingChips();

    // 지판: 이 마디 코드의 스케일(범위 안), 넘어온 음(고리), 끝낸 음(진주)
    const pivotT = cur.pivot ? asTarget(cur.pivot) : null;
    const landT = cur.landing ? asTarget(cur.landing, pivotT ? pivotT.fret : null) : null;
    const target = pivotT || landT;
    const materials = TT.coach.markCells(position.cells, scale, TT.coach.WANT.scale, (c) => target && c.string === target.string && c.fret === target.fret);
    board.render({ position, target, preview: landT && pivotT ? landT : null, materials, labelMode: 'degree',
      stepKey: `${at}:${chain.steps.length}:${cur.chord.symbol}:${cur.landing ? cur.landing.pc : '-'}` });
    centerBoard(target);

    $('exSummary').textContent = `${loadedNote}${chain.steps.length}마디 · ${keyLabel(chain.key)} · 멜로디 ${chain.targets().map((n) => TH().spellText(TH().readNote(n))).join('–')}`;
    $('exUndo').disabled = !history.length;
    dlg.classList.toggle('has-chain', chain.steps.length > 1);
    syncStart();
    $('exUse').disabled = chain.steps.length < 2;
    $('exSave').disabled = chain.steps.length < 2;
    restoreFocus(focus);
    keepFocus();
  }

  // 좁은 화면에서는 지판이 가로로 스크롤되니 연습 범위(전체 지판이면 멜로디 음)가 보이게
  function centerBoard(target) {
    const box = $('exBoard').parentElement;
    if (box.scrollWidth <= box.clientWidth + 2) return;
    const fr = board.focusFraction(position, target);
    if (fr != null) box.scrollLeft = Math.max(0, fr * box.scrollWidth - box.clientWidth / 2);
  }

  // ---------- 소리 ----------
  // i0마디 b0박 ~ i1마디 b1박(0·2·4)을 친다. 코드·베이스(1·3박)에 멜로디: 1박 넘어온 음, 3박 끝낸 음(없으면 넘어온 음을 길게)
  function stopPlay() {
    playToken++;
    if (!player) return;
    clearTimeout(player.timer);
    player.backing.stop(player.bus);
    player = null;
    $('exPlay').textContent = '들어 보기';
  }
  async function playSpan(i0, b0, i1, b1, kind = 'preview') {
    stopPlay();
    const token = playToken;
    const AU = TT.audio;
    const backing = (opts.getBacking && opts.getBacking()) || fallbackBacking || (fallbackBacking = new AU.Backing());
    let bus;
    try { bus = await backing.start(); } catch (e) { $('exSummary').textContent = e.message; return; }
    if (token !== playToken) { backing.stop(bus); return; } // 기다리는 사이에 다른 소리를 눌렀다
    backing.setVolume(opts.volume != null ? opts.volume : 0.8);
    const spb = 60 / (opts.bpm || 80);
    const t0 = backing.now + 0.12;
    let t = t0;
    for (let i = i0; i <= i1; i++) {
      const s = chain.steps[i];
      const from = i === i0 ? b0 : 0;
      const to = i === i1 ? b1 : 4;
      if (to <= from) continue;
      const bar0 = t - from * spb; // 이 마디 1박 시각
      backing.chord(t, (to - from) * spb, AU.padVoicing(s.chord));
      const bn = AU.bassNotes(s.chord);
      for (let h = from; h < to; h += 2) {
        const th = bar0 + h * spb;
        backing.bass(th, 2 * spb, h === 0 ? bn.root : bn.fifth);
        if (h === 0 && s.pivot) backing.guide(th, (s.landing || to <= 2 ? 2 : to) * spb, s.pivot.midi);
        if (h === 2 && (s.landing || from === 2) && (s.landing || s.pivot)) backing.guide(th, 2 * spb, (s.landing || s.pivot).midi);
      }
      t = bar0 + to * spb;
    }
    player = { backing, bus, kind, timer: setTimeout(stopPlay, (t - t0 + 0.5) * 1000) };
    if (kind === 'all') $('exPlay').textContent = '멈추기';
  }
  // 고를 때 들려주기 (끄면 조용히)
  function audition(what, i) {
    if (!$('exAudition').checked) return;
    const last = chain.last;
    if (what === 'start') playSpan(0, 0, 0, 2);
    else if (what === 'land') playSpan(i, 0, i, 4);                  // 이 마디: 넘어온 음 → 끝낸 음
    else if (what === 'next') playSpan(i - 1, 2, i, 2);              // 앞 마디 끝낸 음 → 같은 음, 새 코드
    else if (what === 'replace') playSpan(Math.max(0, i - 1), i > 0 ? 2 : 0, Math.min(last, i + 1), i < last ? 2 : 4);
  }

  // ---------- 입력 ----------
  $('exPanel').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (!b.dataset.cat && b.dataset.act !== 'back') dirty = true;
    if (b.dataset.cat) { // 분류 보이기·숨기기 (하나는 남긴다)
      const id = b.dataset.cat;
      if (shown.has(id) && shown.size > 1) shown.delete(id); else shown.add(id);
      render();
      return;
    }
    const act = b.dataset.act;
    const before = chain.snapshot();
    const keep = (changed) => { if (changed) { history.push(before); if (history.length > 200) history.shift(); } return changed; };
    if (act === 'start') {
      if (keep(chain.setStart(Number(b.dataset.pc)))) { render(); audition('start'); }
    } else if (act === 'land') {
      if (keep(chain.land(Number(b.dataset.pc)))) { render(); audition('land', chain.last); }
    } else if (act === 'pick') {
      const i = Number(b.dataset.i);
      if (sel == null) {
        const c = chain.candidates()[i];
        if (c && keep(chain.next(c))) { render(); audition('next', chain.last); }
      } else {
        const at = sel;
        const c = chain.candidates(at)[i];
        if (c && keep(chain.replace(at, c))) { render(); audition('replace', at); }
      }
    } else if (act === 'back') {
      sel = null;
      render();
    } else if (act === 'cut') {
      const n = chain.last - sel;
      if (!window.confirm(`${sel + 1}마디 뒤의 ${n}마디와 이 마디에서 끝낸 음을 지우고 여기서 다시 쓸까요?`)) return;
      keep(chain.cutAfter(sel));
      sel = null;
      render();
    }
  });
  $('exChain').addEventListener('click', (e) => {
    const b = e.target.closest('.ex-card');
    if (!b) return;
    const i = Number(b.dataset.i);
    sel = sel === i ? null : i;
    render();
    const body = dlg.querySelector('.ed-body');
    const top = $('exPanel').getBoundingClientRect().top - body.getBoundingClientRect().top;
    if (top > body.clientHeight * 0.6) body.scrollTop += top - 8;
  });
  $('exUndo').addEventListener('click', () => {
    if (!history.length) return;
    chain.restore(history.pop());
    dirty = true;
    render();
  });
  $('exPlay').addEventListener('click', () => {
    if (player && player.kind === 'all') stopPlay();
    else playSpan(0, 0, chain.last, 4, 'all');
  });
  const confirmReset = () => chain.steps.length < 2 || window.confirm('지금까지 이은 마디를 모두 지우고 처음부터 다시 할까요?');
  // 처음부터: 시작 코드 칸에서 지금 고른 코드로 새로 (같은 코드를 다시 고르면 칸이 안 바뀌어서 따로 단추)
  $('exRestart').addEventListener('click', () => {
    if (!confirmReset()) return;
    const v = $('exStart').value;
    if (v !== 'x') { reset(chain.key, Math.max(0, Number(v) || 0)); return; }
    const first = chain.steps[0].chord; // 첫 마디를 다른 코드로 바꿨거나 불러온 진행이면 그 코드부터
    reset(chain.key, startIdx);
    chain = new TT.ExploreChain({ key: chain.key, start: first, position });
    render();
  });
  $('exKey').addEventListener('change', () => {
    if (!confirmReset()) { $('exKey').value = `${chain.key.pc}:${chain.key.mode}`; return; }
    const [pc, mode] = $('exKey').value.split(':');
    reset({ pc: Number(pc), mode }, 0);
  });
  $('exStart').addEventListener('change', () => {
    const want = Number($('exStart').value);
    if (!confirmReset()) { syncStart(); return; }
    reset(chain.key, want);
  });
  $('exSave').addEventListener('click', () => {
    const names = new Set(TT.progLibrary.list().map((x) => x.name));
    let suggest = '탐구한 진행';
    for (let n = 2; names.has(suggest); n++) suggest = `탐구한 진행 ${n}`;
    const name = window.prompt('내 진행에 저장할 이름 (멜로디도 함께 저장해요)', suggest);
    if (!name || !name.trim()) return;
    if (names.has(name.trim()) && !window.confirm(`‘${name.trim()}’이(가) 이미 있어요. 덮어쓸까요?`)) return;
    const r = TT.progLibrary.save({ name: name.trim(), text: chain.toText(), key: chain.key, melody: chain.targets() });
    if (r) dirty = false;
    $('exSummary').textContent = r ? `‘${name.trim()}’을(를) 내 진행에 저장했어요.` : '저장하지 못했어요.';
  });
  $('exUse').addEventListener('click', () => {
    const cb = opts.onUse;
    const result = {
      name: '탐구한 진행', text: chain.toText(), key: Object.assign({}, chain.key),
      melody: chain.targets(), useMelody: $('exWithMelody').checked,
    };
    close();
    if (cb) cb(result);
  });
  // 닫기: 소리를 멈추고 onClose. 브라우저가 스스로 닫아도(close 이벤트) 같은 정리를 한다
  // (안 그러면 남은 '들어 보기' 타이머가 나중에 연습 반주를 끊는다)
  let closedByUs = false;
  function close() {
    if (!dlg.open) return;
    stopPlay();
    closedByUs = true;
    dlg.close();
    if (opts.onClose) opts.onClose();
  }
  dlg.addEventListener('close', () => {
    if (closedByUs) { closedByUs = false; return; }
    stopPlay();
    if (opts.onClose) opts.onClose();
  });
  // ×·Esc: 이은 사슬(2마디 이상)을 저장하지 않았으면 물어본다
  function requestClose() {
    if (dirty && chain.steps.length > 1 && !window.confirm('이은 진행을 저장하지 않고 닫을까요? (내 진행에 저장하면 나중에 다시 불러올 수 있어요)')) return;
    close();
  }
  $('exClose').addEventListener('click', requestClose);
  // Esc: 창 안 어디에 초점이 있든(초점 단추가 꺼지면서 body로 빠져도) 문서 단계에서 먼저 받는다.
  // 크롬은 cancel을 두 번째부터 막지 못하게 해서, cancel로만 받으면 '계속 쓰기'을 골라도 닫혀 버린다
  document.addEventListener('keydown', (e) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    requestClose();
  }, true);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });
  // 초점 단추가 꺼지거나(되돌리기 끝 등) 다시 그려져 사라지면 초점이 창 밖으로 빠진다: 창 안의 단추로 돌려 키보드가 계속 먹게
  // (그냥 다른 칸으로 옮겨 가는 중이면 건드리지 않는다: 마지막으로 초점이 있던 곳이 아직 살아 있으면 그대로)
  let lastFocused = null;
  dlg.addEventListener('focusin', (e) => { lastFocused = e.target; });
  function keepFocus() {
    if (!dlg.open) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && dlg.contains(ae) && !ae.disabled) return;
    if (lastFocused && lastFocused.isConnected && !lastFocused.disabled && dlg.contains(lastFocused) && ae === document.body) return;
    const to = $('exPanel').querySelector('button:not(:disabled)') || dlg;
    if (to) to.focus({ preventScroll: true });
  }

  // 열기: key 진행의 키, position 연습 범위(멜로디 높이·지판), bpm·volume 들어 보기, onUse 이 진행으로 연습
  function open(o) {
    opts = o || {};
    position = opts.position || TT.positions.windowAt(5);
    if (!board) board = new TT.Fretboard($('exBoard'));
    reset(opts.key || { pc: 0, mode: 'major' }, 0);
    const pr = opts.prog;
    if (pr && pr.melody) {
      const r = TH().parseProgression(pr.text);
      const notes = pr.melody.map((n) => TH().readNote(n));
      const oneEach = !r.errors.length && r.slots.length === r.barCount && notes.every(Boolean);
      const again = oneEach && TT.ExploreChain.fromMelody({ key: pr.key, chords: r.slots.map((x) => x.chord), notes, position });
      if (again) {
        chain = again;
        loadedNote = '연습 중인 멜로디 진행을 불러왔어요 (새로 하려면 [처음부터]) · ';
        render();
      }
    }
    dlg.showModal();
    centerBoard(null); // 창이 보인 뒤에야 크기를 잴 수 있다
  }
  TT.Explore = { open, get isOpen() { return dlg.open; } };
})(typeof window !== 'undefined' ? window : globalThis);
