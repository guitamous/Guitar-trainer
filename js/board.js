/*
 * board.js — 지판 그림 (SVG). 늘 전체 지판(개방현 ~ 15프렛)
 *  - 1번줄이 위(TAB 악보와 같은 방향)
 *  - 점(dots): 지금 코드의 스케일. kind = target(지금 타겟) / chord(코드톤) / tension / scale(지나가는 음) / out(스케일 밖)
 *  - 고리(rings): 다음 코드의 타겟 (점선). 지금 타겟과 같은 음(공통음)이면 점 둘레에 겹쳐 보인다
 *  - 모양 상자(boxes): 손 자리 폼의 테두리. 줄마다 [lo, hi] 프렛 띠를 이어 붙인 계단 모양
 *  - 보이싱(voice): 컴핑의 지금 코드 · 다음 코드 쉐입 (네모)
 *  - 잼 파트너(jam): 머신이 지금 치는 음의 자리에 연보라 고리 (따로 둔 겹. 설정에서 켰을 때만)
 *  - 잼 파트너의 손 자리(hand): 머신의 손이 대강 어디쯤 있는지 네 프렛 너비의 흐린 띠 (점들 밑. 자리를 옮기면 미끄러져 간다)
 *  - 누르기: cellAt(clientX, clientY) → { string, fret } (보이싱 탭의 지판) · fretAt 손 자리 띠 끌기
 *  진주(고른 목표음) · 잇는 화살표 · 멜로디 찍기(릭) · 폼 조각 · 누르기 전 미리 보기 · 상자의 1도 칸 · 텐션 선택지 네모는 앱이 부르지 않아 12-24에 코드째 지움 (지우기 전 모습은 git 기록에)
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
  const DOT_R = { target: 12, chord: 10, tension: 8.5, scale: 6.5, out: 8 };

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
    </defs>`);
    p.push(`<rect x="${NUT}" y="${BOARD_TOP}" width="${r1(END - NUT + 8)}" height="${BOARD_BOTTOM - BOARD_TOP}" rx="3" fill="url(#tt-wood)"/>`);
    for (let i = 0; i < 9; i++) {
      const y = r1(BOARD_TOP + 9 + i * ((BOARD_BOTTOM - BOARD_TOP - 18) / 8) + ((i * 37) % 7) - 3);
      p.push(`<path d="M${NUT} ${y} C ${NUT + 280} ${y - 3}, ${NUT + 620} ${y + 4}, ${r1(END + 8)} ${y - 1}" stroke="#24140e" stroke-opacity=".32" stroke-width="${0.6 + (i % 3) * 0.4}" fill="none"/>`);
    }
    // 자개 인레이: 지판 전체에 음 점이 깔리니 음 점(지나가는 음)과 헷갈리지 않게 흐리게
    const mid = (yOf(3) + yOf(4)) / 2;
    [3, 5, 7, 9, 15].forEach((f) => p.push(`<circle cx="${r1(xOf(f))}" cy="${mid}" r="4.5" fill="url(#tt-inlay)" opacity=".3"/>`));
    [(yOf(2) + yOf(3)) / 2, (yOf(4) + yOf(5)) / 2].forEach((y) => p.push(`<circle cx="${r1(xOf(12))}" cy="${y}" r="4.5" fill="url(#tt-inlay)" opacity=".3"/>`));
    for (let i = 1; i <= FB.MAX_FRET; i++) p.push(`<rect x="${r1(xWire(i) - 1.6)}" y="${BOARD_TOP}" width="3.2" height="${BOARD_BOTTOM - BOARD_TOP}" fill="url(#tt-fret)"/>`);
    p.push(`<rect x="${NUT - 6}" y="${BOARD_TOP - 2}" width="7" height="${BOARD_BOTTOM - BOARD_TOP + 4}" rx="1.5" fill="#e8e0cb"/>`);
    FB.STRINGS.forEach((s) => {
      const w = [1.1, 1.35, 1.7, 2.1, 2.5, 2.9][s - 1];
      p.push(`<line x1="${LEFT + 6}" y1="${yOf(s)}" x2="${r1(END + 8)}" y2="${yOf(s)}" stroke="${s >= 4 ? '#cfc09e' : '#d9dfe3'}" stroke-width="${w}" stroke-linecap="round" opacity=".92"/>`);
      p.push(`<text class="str-num" x="10" y="${yOf(s) + 4.5}">${s}</text><text class="str-name" x="25" y="${yOf(s) + 4.5}">${FB.OPEN_NAMES[s - 1]}</text>`);
    });
    for (let f = 1; f <= FB.MAX_FRET; f++) p.push(`<text class="fret-num" x="${r1(xOf(f))}" y="${BOARD_BOTTOM + 23}">${f}</text>`);
    p.push(`<g class="handz" aria-hidden="true"><rect x="-6" y="${BOARD_TOP - 7}" width="${r1(CELL * 4 + 12)}" height="${BOARD_BOTTOM - BOARD_TOP + 14}" rx="12"/></g>`); // 손 자리 띠 (점들 밑)
    p.push(`<g class="compz" aria-hidden="true"><rect x="-4" y="${BOARD_TOP - 5}" width="${r1(CELL * 4 + 8)}" height="${BOARD_BOTTOM - BOARD_TOP + 10}" rx="10"/></g>`); // 컴핑 손 박스 (12-13: 끌어 옮김, 점들 밑)
    p.push('<g class="dyn"></g><g class="jam" aria-hidden="true"></g>');
    return p.join('');
  }

  // 모양 상자: 줄마다 프렛 띠(lo~hi)를 위아래로 이어 붙인 계단 모양. 줄이 끊기면 따로 그린다
  // 띠는 프렛 선에서 조금(PAD) 바깥으로: 테두리가 프렛 선에 묻히지 않고, 위아래 줄 띠가 프렛 선 하나에서 만나도(2번 모양 2·1번줄) 이어 보이게
  const PAD = 4;
  const edgeL = (f) => (f === 0 ? LEFT + 4 : xWire(f - 1)) - PAD;
  const edgeR = (f) => (f === 0 ? NUT - 8 : xWire(f)) + PAD;
  function boxMarkup(box) {
    const rows = box.rows.slice().sort((a, b) => a.string - b.string); // 위(1번줄)부터
    const runs = [];
    rows.forEach((r) => {
      const run = runs[runs.length - 1];
      if (run && run[run.length - 1].string === r.string - 1) run.push(r); else runs.push([r]);
    });
    const d = runs.map((run) => {
      const top = (i) => (i === 0 ? yOf(run[0].string) - 14 : (yOf(run[i - 1].string) + yOf(run[i].string)) / 2);
      const bot = (i) => (i === run.length - 1 ? yOf(run[i].string) + 14 : (yOf(run[i].string) + yOf(run[i + 1].string)) / 2);
      const pts = [];
      run.forEach((r, i) => pts.push([edgeR(r.hi), top(i)], [edgeR(r.hi), bot(i)]));
      for (let i = run.length - 1; i >= 0; i--) pts.push([edgeL(run[i].lo), bot(i)], [edgeL(run[i].lo), top(i)]);
      return 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L') + ' Z';
    }).join(' ');
    return `<g class="box b${box.n || 0}${box.cut ? ' cut' : ''}${box.cls ? ' ' + box.cls : ''}"><path d="${d}"/></g>`; // cls: 'hold' 손 자리 폼 (12-12 밤)
  }

  class Fretboard {
    constructor(svg) {
      this.svg = svg;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = staticMarkup();
      this.dyn = svg.querySelector('.dyn');
      this.jamLayer = svg.querySelector('.jam');
      this.handLayer = svg.querySelector('.handz');
      this.compLayer = svg.querySelector('.compz');
    }

    /* 그리는 순서: 모양 상자 → 점(스케일) → 다음 코드 타겟 고리 → 보이싱
     *  dots:  [{ string, fret, kind, label, guide }]
     *  rings: [{ string, fret, label }]  (다음 코드 타겟)
     *  boxes: [{ rows: [{ string, lo, hi }], cut, cls }]  모양 상자 (점보다 먼저, 맨 밑에)
     *  voice: 보이싱 (컴핑, 12-13) { now: [{ string, fret, label }], next: [자리], edit } 지금 코드의 쉐입은 진한 네모 + 잇는 선, 다음 코드는 점선 네모. edit면 만드는 중(금색) */
    render({ dots = [], rings = [], boxes = [], voice = null }) {
      const out = [];
      boxes.forEach((b, i) => out.push(boxMarkup(Object.assign({ n: i % 2 }, b)))); // 이웃한 상자는 색을 번갈아 (1번+2번이면 1번 상아색 · 2번 분홍)
      dots.forEach((d) => {
        const x = r1(xOf(d.fret)), y = yOf(d.string);
        const r = DOT_R[d.kind] || 8;
        const text = d.label != null && d.kind !== 'scale' ? `<text x="${x}" y="${r1(y + (d.kind === 'target' ? 3.9 : 3.5))}">${esc(d.label)}</text>` : '';
        const small = d.kind === 'scale' && d.label != null ? `<text class="sm" x="${x}" y="${r1(y + 2.8)}">${esc(d.label)}</text>` : '';
        out.push(`<g class="dot ${d.kind}${d.guide ? ' g' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/>${text}${small}</g>`);
      });
      // 다음 코드 타겟 고리. 아래에 점이 없는 자리(지금 스케일 밖)는 고리 안에 그 음의 도수를 적는다
      rings.forEach((g) => {
        const x = r1(xOf(g.fret)), y = yOf(g.string);
        out.push(`<circle class="ring" cx="${x}" cy="${y}" r="15.5"/>`
          + (g.label ? `<text class="ring-label" x="${x}" y="${r1(y + 3.6)}">${esc(g.label)}</text>` : ''));
      });
      if (voice) {
        const sq = (q, r) => { const x = r1(xOf(q.fret)), y = yOf(q.string); return { x, y, rect: `<rect x="${r1(x - r)}" y="${r1(y - r)}" width="${2 * r}" height="${2 * r}" rx="5"/>` }; };
        (voice.next || []).forEach((q) => { const p = sq(q, 12); out.push(`<g class="voice-next${q.top ? ' voice-top' : ''}${q.dim ? ' voice-dim' : ''}">${p.rect}<text x="${p.x}" y="${r1(p.y + 3.8)}">${esc(q.label || '')}</text></g>`); });
        const now = (voice.now || []).slice().sort((a, b) => a.string - b.string);
        if (now.length > 1) out.push(`<polyline class="voice-line" points="${now.map((q) => `${r1(xOf(q.fret))},${yOf(q.string)}`).join(' ')}"/>`);
        now.forEach((q) => { const p = sq(q, 13); out.push(`<g class="voice-now${q.top ? ' voice-top' : ''}${q.dim ? ' voice-dim' : ''}">${p.rect}<text x="${p.x}" y="${r1(p.y + 4.2)}">${esc(q.label || '')}</text></g>`); });
      }
      this.dyn.innerHTML = out.join('');
    }

    // 다음 코드가 곧 온다(코드의 마지막 박): 다음 타겟 고리를 밝게
    setSoon(on) { this.svg.classList.toggle('soon', !!on); }

    /* 잼 파트너가 지금 치는 음 (12-10, 설정에서 켰을 때만): 그 자리에 연보라 고리가 떴다가 음이 울리는 동안(dur초) 사라진다.
     * 지판 전체를 다시 그리지 않고 이 겹만 바꾼다. null이면 지운다 */
    jam(cell, dur = 0.4) {
      if (!cell) { this.jamLayer.innerHTML = ''; return; }
      const x = r1(xOf(cell.fret)), y = yOf(cell.string);
      this.jamLayer.innerHTML = `<g class="jam-note" style="--dur:${Math.max(0.15, dur).toFixed(2)}s"><circle class="halo" cx="${x}" cy="${y}" r="25"/><circle class="ring" cx="${x}" cy="${y}" r="15.5"/></g>`;
    }

    /* 잼 파트너의 손 자리 (12-10 오후, 사용자: "손이 거기 있으니까 대강 보는 거였지"): zone { lo 검지 프렛 · hi } 네 프렛을 띠로.
     *  state 'on' 말을 치는 중 · 'rest' 숨 쉬는 중(흐리게). 자리를 옮기면 그쪽으로 미끄러져 간다. null이면 숨긴다 */
    hand(zone, state = 'on') {
      const g = this.handLayer;
      if (!zone) { g.classList.remove('on', 'rest'); return; }
      const t = `translate(${r1(xWire(Math.max(1, zone.lo) - 1))}px, 0px)`;
      if (!g.classList.contains('on') && !g.classList.contains('rest')) { // 숨어 있다가 나타날 때는 미끄러지지 않고 그 자리에서
        g.style.transition = 'none';
        g.style.transform = t;
        void g.getBoundingClientRect();
        g.style.transition = '';
      } else g.style.transform = t;
      g.classList.toggle('on', state === 'on');
      g.classList.toggle('rest', state === 'rest');
    }

    /* 컴핑 손 박스 (12-13, 사용자: "박스 드래그해서 이 위치에서 가까이 잡고싶은거 잡고 … 손은 최대한안움직이는거야"): lo 검지 프렛부터 네 프렛. null이면 숨긴다 */
    compHand(lo) {
      const g = this.compLayer;
      if (lo == null) { g.classList.remove('on'); return; }
      const t = `translate(${r1(xWire(Math.max(1, lo) - 1))}px, 0px)`;
      if (!g.classList.contains('on')) { g.style.transition = 'none'; g.style.transform = t; void g.getBoundingClientRect(); g.style.transition = ''; } else g.style.transform = t;
      g.classList.add('on');
    }

    // 화면 좌표 → 지판 자리. 줄 사이 한가운데보다 멀거나 지판 밖이면 null
    cellAt(clientX, clientY) {
      const ctm = this.svg.getScreenCTM && this.svg.getScreenCTM();
      if (!ctm) return null;
      const pt = this.svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const p = pt.matrixTransform(ctm.inverse());
      const string = Math.round((p.y - TOP) / GAP) + 1;
      if (string < 1 || string > 6 || Math.abs(p.y - yOf(string)) > GAP * 0.62) return null;
      if (p.x < LEFT + 2 || p.x > END + 10) return null;
      const fret = p.x < NUT - 2 ? 0 : Math.min(FB.MAX_FRET, Math.floor((p.x - NUT) / CELL) + 1);
      return { string, fret };
    }

    /* 화면 좌표 → 프렛 (줄과 상관없이: 손 자리 띠를 끌 때. 12-12). 지판 띠 높이 안이면 1~15 (줄받침 왼쪽이면 0), 밖이면 null.
     * clamp면 지판 밖으로 끌고 나가도 가장 가까운 프렛으로 */
    fretAt(clientX, clientY, clamp = false) {
      const ctm = this.svg.getScreenCTM && this.svg.getScreenCTM();
      if (!ctm) return null;
      const pt = this.svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const p = pt.matrixTransform(ctm.inverse());
      if (!clamp && (p.y < BOARD_TOP - 10 || p.y > BOARD_BOTTOM + 10 || p.x < LEFT || p.x > END + 10)) return null;
      return p.x < NUT ? 0 : Math.max(1, Math.min(FB.MAX_FRET, Math.floor((p.x - NUT) / CELL) + 1));
    }
  }

  TT.Fretboard = Fretboard;
})(typeof window !== 'undefined' ? window : globalThis);
