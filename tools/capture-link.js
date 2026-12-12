#!/usr/bin/env node
/*
 * capture-link.js — 캡처(채보 악보) 받기: Claude가 TAB에서 읽은 줄 · 프렛을 멜로디로 담은 곡의 공유 링크 (2026-12-12)
 *  사용자가 정한 캡처 받는 법(docs/capture.md)의 '② 줄 읽기 확인'에 쓴다. Claude는 TAB의 숫자는 잘 읽어도 몇 번줄인지를 자주 틀려서
 *  (12-12, E7 릭에서 두 군데. 사용자: "아직 타브악보를 분석하기에는 어렵네!!!!"), 표로 따지지 않고 링크를 준다.
 *  사용자가 열어서 지판의 점 · 띠 · 소리로 악보와 견주고, 틀린 음은 [음 수정]으로 고친다.
 *
 *  사용: node tools/capture-link.js 읽은것.json
 *   → 확인 표(마디마다 음마다 줄 · 프렛 · 음이름 · 키에서의 도수 · 그 코드에서의 도수)와 링크를 찍는다. 틀린 데가 있으면 링크 없이 까닭만
 *
 *  읽은 것 (JSON):
 *   { "name": "캡처 E7 릭 (Claude가 읽은 것)", "key": "E", "mode": "major", "bpm": 80,
 *     "chords": ["E7", "E7"],                  ← 마디마다 코드. 한 마디에 둘 넘게면 띄어서 "Dm7 G7" (마디를 똑같이 나눈다)
 *     "bars": [                                 ← 마디마다 음들 (4/4: 길이를 합치면 16)
 *       [["r", 1], [4, 8, 1], [4, 9, 1], …],   ← [줄, 프렛, 길이] (줄 1 = 높은 E · 6 = 낮은 E, 길이 = 16분 칸: 1 = 16분 · 2 = 8분 · 4 = 4분 · 8 = 2분)
 *       [["3", [[3, 9], null, [2, 7]], 4], …]  ← 셋잇단: ["3", [자리 | null(쉼) ×3], 4(8분 셋잇단) 또는 8(4분 셋잇단)], 박 머리에서만
 *     ] }
 *   붙임줄 · 주법(슬라이드 · 해머링 · 벤딩)은 적지 않는다 (주법은 크게 안 본다. 사용자: "결국 어떤음이 나오게 될지를 봐봐"). 앱 지판은 15프렛까지
 *
 *  읽은 것과 링크는 저장소에 올리지 않는다 (출판된 채보의 음을 통째로 옮기지 않는다): Claude의 임시 폴더에 두고 링크만 사용자에게
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
['theory', 'fretboard', 'presets', 'lines', 'licks', 'draft', 'song', 'share'].forEach((f) => require(path.join(ROOT, 'js', f + '.js')));
const { theory: TH, fretboard: FB, licks: LK, Song, share: SH } = globalThis.TT;

const BASE = 'https://guitamous.github.io/Guitar-trainer/';
const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
const mod = (n, m) => ((n % m) + m) % m;

// 읽은 것 → { song, rows(확인 표의 줄들), errors }
function build(read) {
  const errors = [];
  const keyCh = TH.parseChord(String(read.key || 'C'));
  if (!keyCh) errors.push(`키를 못 읽었어요: ${read.key}`);
  const key = { pc: keyCh ? keyCh.rootPc : 0, mode: read.mode === 'minor' ? 'minor' : 'major' };
  const chords = Array.isArray(read.chords) ? read.chords.map(String) : [];
  const bars = Array.isArray(read.bars) ? read.bars : [];
  if (!chords.length || chords.length !== bars.length) errors.push(`코드(${chords.length}마디)와 음(${bars.length}마디)의 마디 수가 달라요`);
  const rows = [];
  const tuneBars = [];
  const tunePlaces = [];
  const place = (p, where) => {
    if (!Array.isArray(p) || p.length < 2) { errors.push(`${where}: 자리는 [줄, 프렛]`); return null; }
    const [s, f] = p.map(Number);
    if (!(s >= 1 && s <= 6) || !(f >= 0 && f <= FB.MAX_FRET) || !Number.isInteger(s) || !Number.isInteger(f)) { errors.push(`${where}: ${s}번줄 ${f}프렛은 앱 지판(1~6번줄, 0~${FB.MAX_FRET}프렛)에 없어요`); return null; }
    return [s, f];
  };
  bars.forEach((bar, b) => {
    const names = String(chords[b] || '').trim().split(/\s+/).filter(Boolean);
    const chs = names.map((n) => TH.parseChord(n));
    if (!names.length || chs.some((c) => !c)) errors.push(`${b + 1}마디: 코드를 못 읽었어요 (${chords[b]})`);
    const chordAt = (cell) => { const i = Math.min(chs.length - 1, Math.floor((cell * chs.length) / 16)); return { name: names[i], ch: chs[i] }; };
    const toks = [];
    const places = [];
    const said = [];
    let cell = 0;
    const say = (s, f, at) => { const m = FB.midiAt(s, f); const c = chordAt(at); return `${s}번줄 ${f}프렛 ${LK.nameOf(m)} (키 ${DEG[mod(m - key.pc, 12)]} · ${c.name || '?'}의 ${c.ch ? DEG[mod(m - c.ch.rootPc, 12)] : '?'})`; };
    (Array.isArray(bar) ? bar : []).forEach((x, i) => {
      const where = `${b + 1}마디 ${i + 1}번째`;
      if (!Array.isArray(x)) { errors.push(`${where}: 음은 [줄, 프렛, 길이] · ['r', 길이] · ['3', [자리 ×3], 길이]`); return; }
      if (x[0] === 'r') { const len = Number(x[1]); if (!(len > 0)) errors.push(`${where}: 쉼표 길이`); toks.push(`r:${len}`); said.push(`쉼 ${len}`); cell += len; return; }
      if (x[0] === '3') {
        const len = Number(x[2]);
        if (![4, 8].includes(len) || cell % 4) errors.push(`${where}: 셋잇단은 박 머리에서 길이 4 · 8로`);
        const ps = Array.isArray(x[1]) && x[1].length === 3 ? x[1] : null;
        if (!ps) { errors.push(`${where}: 셋잇단은 자리 셋`); return; }
        const inner = ps.map((p, k) => { if (p == null) return 'r'; const q = place(p, `${where} 셋잇단 ${k + 1}`); if (!q) return 'r'; places.push(q); return LK.nameOf(FB.midiAt(q[0], q[1])); });
        toks.push(`3(${inner.join(' ')}):${len}`);
        said.push(`셋잇단[${ps.map((p) => (p == null ? '쉼' : Array.isArray(p) ? say(Number(p[0]), Number(p[1]), cell) : '?')).join(', ')}]`);
        cell += len;
        return;
      }
      const q = place(x, where);
      const len = Number(x[2]);
      if (!(len > 0)) errors.push(`${where}: 길이(16분 칸 수)가 없어요`);
      if (!q) return;
      places.push(q);
      toks.push(`${LK.nameOf(FB.midiAt(q[0], q[1]))}:${len}`);
      said.push(say(q[0], q[1], cell));
      cell += len;
    });
    if (cell !== 16) errors.push(`${b + 1}마디: 길이를 합치면 ${cell} (16이어야 4/4 한 마디)`);
    tuneBars.push(toks.join(' '));
    tunePlaces.push(places);
    rows.push(`${b + 1}마디 (${chords[b]}): ${said.join(' · ')}`);
  });
  if (errors.length) return { song: null, rows, errors };
  const song = Song.fromProgression({ text: `| ${chords.join(' | ')} |`, key, name: String(read.name || '캡처 (Claude가 읽은 것)') });
  if (!song) return { song: null, rows, errors: ['진행을 못 만들었어요'] };
  song.groove = { bpm: Math.max(40, Math.min(240, Number(read.bpm) || 80)), drums: false, click: true, drumSwing: 50 };
  song.setTune({ bars: tuneBars, places: tunePlaces });
  if (!song.tune) return { song: null, rows, errors: ['멜로디를 못 담았어요 (음 글을 못 읽음)'] };
  return { song, rows, errors };
}

// 곡 → 공유 링크 (앱의 [링크 복사]와 같은 모양: #song=z…)
const link = (song) => SH.songLink(song.toJSON(), BASE);

if (require.main === module) {
  (async () => {
    const file = process.argv[2];
    if (!file) { console.error('사용: node tools/capture-link.js 읽은것.json'); process.exit(2); }
    const r = build(JSON.parse(fs.readFileSync(file, 'utf8')));
    r.rows.forEach((x) => console.log(x));
    if (r.errors.length) { console.error('\n고칠 것:\n' + r.errors.map((x) => '- ' + x).join('\n')); process.exit(1); }
    console.log('\n' + (await link(r.song)));
  })();
}

module.exports = { build, link };
