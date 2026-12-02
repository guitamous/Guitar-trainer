/*
 * board.js — 지판 그림 (SVG)
 *  - 1번줄이 위(TAB 악보와 같은 방향). 포지션 밖은 어둡게 눌러서 연습 범위만 밝게 보인다
 *  - 지금 목표음 = 황동색 점, 다음 목표음 = 점선 고리
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const FB = TT.fretboard;

  const W = 1040, LEFT = 46, OPEN = 40, RIGHT = 18, TOP = 30, GAP = 31, BOTTOM = 40;
  const NUT = LEFT + OPEN;
  const CELL = (W - NUT - RIGHT) / FB.MAX_FRET;
  const END = NUT + CELL * FB.MAX_FRET;
  const H = TOP + GAP * 5 + BOTTOM;
  const yOf = (string) => TOP + (string - 1) * GAP;
  const BOARD_TOP = TOP - 15;
  const BOARD_BOTTOM = yOf(6) + 15;
  const xWire = (i) => NUT + i * CELL;
  const xOf = (fret) => (fret === 0 ? LEFT + OPEN / 2 : xWire(fret - 1) + CELL / 2);
  const r1 = (n) => Math.round(n * 10) / 10;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function staticMarkup() {
    const p = [];
    p.push(`<defs>
      <linearGradient id="tt-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4d2e22"/><stop offset=".5" stop-color="#40261c"/><stop offset="1" stop-color="#331e16"/>
      </linearGradient>
      <linearGradient id="tt-fret" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#7f888e"/><stop offset=".5" stop-color="#e4e9ec"/><stop offset="1" stop-color="#7f888e"/>
      </linearGradient>
      <radialGradient id="tt-inlay" cx=".38" cy=".34" r=".72">
        <stop offset="0" stop-color="#f7f2e8"/><stop offset=".6" stop-color="#d8d0c0"/><stop offset="1" stop-color="#b3a995"/>
      </radialGradient>
      <radialGradient id="tt-brass" cx=".36" cy=".3" r=".78">
        <stop offset="0" stop-color="#ffe3a6"/><stop offset=".45" stop-color="#f1b545"/><stop offset="1" stop-color="#bd821c"/>
      </radialGradient>
      <radialGradient id="tt-halo">
        <stop offset="0" stop-color="#f1b545" stop-opacity=".6"/><stop offset="1" stop-color="#f1b545" stop-opacity="0"/>
      </radialGradient>
    </defs>`);
    // 지판 나무와 결
    p.push(`<rect x="${NUT}" y="${BOARD_TOP}" width="${r1(END - NUT + 8)}" height="${BOARD_BOTTOM - BOARD_TOP}" rx="3" fill="url(#tt-wood)"/>`);
    for (let i = 0; i < 9; i++) {
      const y = r1(BOARD_TOP + 9 + i * ((BOARD_BOTTOM - BOARD_TOP - 18) / 8) + ((i * 37) % 7) - 3);
      p.push(`<path d="M${NUT} ${y} C ${NUT + 280} ${y - 3}, ${NUT + 620} ${y + 4}, ${r1(END + 8)} ${y - 1}" stroke="#24140e" stroke-opacity=".32" stroke-width="${0.6 + (i % 3) * 0.4}" fill="none"/>`);
    }
    // 자개 인레이
    const mid = (yOf(3) + yOf(4)) / 2;
    [3, 5, 7, 9, 15].forEach((f) => p.push(`<circle cx="${r1(xOf(f))}" cy="${mid}" r="5" fill="url(#tt-inlay)" opacity=".75"/>`));
    [(yOf(2) + yOf(3)) / 2, (yOf(4) + yOf(5)) / 2].forEach((y) => p.push(`<circle cx="${r1(xOf(12))}" cy="${y}" r="5" fill="url(#tt-inlay)" opacity=".75"/>`));
    // 프렛과 너트
    for (let i = 1; i <= FB.MAX_FRET; i++) p.push(`<rect x="${r1(xWire(i) - 1.6)}" y="${BOARD_TOP}" width="3.2" height="${BOARD_BOTTOM - BOARD_TOP}" fill="url(#tt-fret)"/>`);
    p.push(`<rect x="${NUT - 6}" y="${BOARD_TOP - 2}" width="7" height="${BOARD_BOTTOM - BOARD_TOP + 4}" rx="1.5" fill="#e8e0cb"/>`);
    // 줄: 4~6번은 감은 줄이라 살짝 금빛
    FB.STRINGS.forEach((s) => {
      const w = [1.1, 1.35, 1.7, 2.1, 2.5, 2.9][s - 1];
      p.push(`<line x1="${LEFT + 6}" y1="${yOf(s)}" x2="${r1(END + 8)}" y2="${yOf(s)}" stroke="${s >= 4 ? '#cfc09e' : '#d9dfe3'}" stroke-width="${w}" stroke-linecap="round" opacity=".92"/>`);
      p.push(`<text class="str-num" x="10" y="${yOf(s) + 4.5}">${s}</text><text class="str-name" x="25" y="${yOf(s) + 4.5}">${FB.OPEN_NAMES[s - 1]}</text>`);
    });
    // 프렛 번호
    for (let f = 1; f <= FB.MAX_FRET; f++) p.push(`<text class="fret-num" data-fret="${f}" x="${r1(xOf(f))}" y="${BOARD_BOTTOM + 23}">${f}</text>`);
    p.push('<g class="dyn"></g>');
    return p.join('');
  }

  class Fretboard {
    constructor(svg) {
      this.svg = svg;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = staticMarkup();
      this.dyn = svg.querySelector('.dyn');
      this.nums = Array.from(svg.querySelectorAll('.fret-num'));
      this.lastKey = null;
    }

    /* 그리는 순서: 범위 밖 어둡게 → 범위 밖 가이드(흐린 점, 같은 음 다른 자리 고리) → 범위 안 코드톤 → 재료 → 목표음 → 다음 목표음
     *  outside: 범위 밖에 흐리게 찍을 음 [{ string, fret, kind, guide }]
     *  echoes:  지금 목표음과 같은 음의 다른 자리 / nextEchoes: 다음 목표음과 같은 음의 다른 자리 */
    render({ position, target, preview, candidates = [], materials = [], outside = [], echoes = [], nextEchoes = [], labelMode = 'degree', stepKey = null }) {
      const out = [];
      const label = (c) => esc(labelMode === 'note' ? c.tone.name : c.tone.degree);

      // 범위 밖은 어둡게: 프렛 범위 양옆, 줄 범위 위아래
      if (position) {
        const s = position.strings || [1, 6];
        const fullFrets = position.type === 'all';
        const x1 = fullFrets || position.start === 0 ? LEFT : xWire(position.start - 1);
        const x2 = fullFrets ? END + 10 : xWire(position.end);
        const yA = BOARD_TOP - 7, yB = BOARD_BOTTOM + 7;
        const y1 = s[0] === 1 ? yA : (yOf(s[0] - 1) + yOf(s[0])) / 2;
        const y2 = s[1] === 6 ? yB : (yOf(s[1]) + yOf(s[1] + 1)) / 2;
        const shade = (x, y, w, h) => { if (w > 0 && h > 0) out.push(`<rect class="shade" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"/>`); };
        if (!fullFrets || s[0] !== 1 || s[1] !== 6) {
          shade(LEFT, yA, x1 - LEFT, yB - yA);
          shade(x2, yA, END + 10 - x2, yB - yA);
          shade(x1, yA, x2 - x1, y1 - yA);
          shade(x1, y2, x2 - x1, yB - y2);
          out.push(`<rect class="window" x="${r1(x1)}" y="${r1(y1)}" width="${r1(x2 - x1)}" height="${r1(y2 - y1)}" rx="7"/>`);
        }
      }
      this.nums.forEach((n) => {
        const f = Number(n.dataset.fret);
        n.classList.toggle('in', !position || position.type === 'all' || (f >= position.start && f <= position.end));
      });

      // 범위 밖 가이드: 흐린 점(글자 없이)과 같은 음 다른 자리
      outside.forEach((m) => {
        out.push(`<circle class="out ${m.kind}${m.guide ? ' guide' : ''}" cx="${r1(xOf(m.fret))}" cy="${yOf(m.string)}" r="${m.kind === 'scale' ? 4.5 : 6}"/>`);
      });
      echoes.forEach((e) => out.push(`<circle class="echo" cx="${r1(xOf(e.fret))}" cy="${yOf(e.string)}" r="12"/>`));
      nextEchoes.forEach((e) => out.push(`<circle class="echo next" cx="${r1(xOf(e.fret))}" cy="${yOf(e.string)}" r="10"/>`));

      // 포지션 안 코드톤 전부 (설정에서 켰을 때)
      candidates.forEach((c) => {
        if (target && c.string === target.string && c.fret === target.fret) return;
        const x = r1(xOf(c.fret)), y = yOf(c.string);
        out.push(`<g class="tone${c.tone.guide ? ' guide' : ''}"><circle cx="${x}" cy="${y}" r="10.5"/><text x="${x}" y="${y + 3.8}">${label(c)}</text></g>`);
      });

      // 코치 재료: 코드톤·텐션·스케일 음, 다음 목표음의 어프로치(↑↓)·감싸기(1 2).
      // 지금 목표음 자리와 겹치는 표시는 목표음 옆 배지로 (예: 지금 음이 곧 반음 위 어프로치일 때)
      const badges = [];
      materials.forEach((m) => {
        if (target && m.string === target.string && m.fret === target.fret) { if (m.mark) badges.push(m); return; }
        const x = r1(xOf(m.fret)), y = yOf(m.string);
        const r = m.kind === 'scale' ? 8.5 : m.mark ? 11 : 10.5;
        const text = m.mark || (labelMode === 'note' ? m.note : m.label);
        out.push(`<g class="mat ${m.kind}${m.guide ? ' guide' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 3.6}">${esc(text)}</text></g>`);
      });

      // 지금 목표음
      if (target) {
        const x = r1(xOf(target.fret)), y = yOf(target.string);
        const land = stepKey !== this.lastKey;
        this.lastKey = stepKey;
        out.push(`<g class="pearl${land ? ' land' : ''}"><circle class="halo" cx="${x}" cy="${y}" r="34"/><circle class="body" cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y + 4.6}">${label(target)}</text></g>`);
      }

      // 다음 목표음 (같은 자리면 바깥 고리로)
      if (preview) {
        const same = target && preview.string === target.string && preview.fret === target.fret;
        const x = r1(xOf(preview.fret)), y = yOf(preview.string);
        out.push(same
          ? `<g class="preview same"><circle class="ring" cx="${x}" cy="${y}" r="24"/></g>`
          : `<g class="preview"><circle class="ring" cx="${x}" cy="${y}" r="14.5"/><text x="${x}" y="${y + 4}">${label(preview)}</text></g>`);
      }

      badges.forEach((m) => {
        const x = r1(xOf(target.fret) + 16), y = yOf(target.string) - 14;
        out.push(`<g class="mat badge ${m.kind}"><circle cx="${x}" cy="${y}" r="8.5"/><text x="${x}" y="${y + 3.6}">${esc(m.mark)}</text></g>`);
      });

      this.dyn.innerHTML = out.join('');
    }

    // 좁은 화면에서 가로 스크롤을 맞출 위치 (지판 왼쪽 끝 0 ~ 오른쪽 끝 1)
    focusFraction(position, target) {
      let x = null;
      if (position && position.type === 'window') {
        x = ((position.start === 0 ? LEFT : xWire(position.start - 1)) + xWire(position.end)) / 2;
      } else if (target) {
        x = xOf(target.fret);
      }
      return x == null ? null : x / W;
    }
  }

  TT.Fretboard = Fretboard;
})(typeof window !== 'undefined' ? window : globalThis);
