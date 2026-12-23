/*
 * forms.js — 손 자리: 6줄 폼 · 5줄 폼 (지판에 보일 손 자리 · 컴핑 손 박스). 화면 · 소리 없음
 *  12-17 밤: 잼 파트너(jam.js)를 지우면서 손 자리 계산만 옮겨 왔다 (사용자: "이 어플은 리얼북에 지판달린정도로만 두자")
 *  네 프렛 박스는 앱이 프렛으로 바로 센다 (app.js holdMidi · holdInside). 예전 잼 파트너가 쓰던 boxOf · BOX_MODES · 폼의 조각(units)은 부르는 곳이 없어 12-24에 지움
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const mod = (n, m) => ((n % m) + m) % m;
  /* 1번 폼 통짜 (12-12 밤, 사용자가 박스로 쳐 본 뒤: "쳐보니까 어쩌면 대각선이 더 나을것같은데" → "1번폼이 딱 규칙이 그거야 도레 / 미파솔 / 라시 이렇게 3개의 줄로 해서
   *  같은규칙으로 이어붙힌거야 / 5번줄에서 시작하면 1번줄로 끝나고 / 6번줄에서 시작하면 2번줄로 끝나고 / 근데 그 위아래에 잘린 모양을 조금 더 가져가겠다 이거지").
   *  12-17 밤에 지운 모양 상자(js/shapes.js) 1번을 여섯 줄 통짜로. shape '1-1' 6번줄에서 시작 · '1-2' 5번줄에서 시작. 2번 폼은 보류.
   *  메인 키(마이너 키면 나란한 메이저: A 마이너 = C 메이저 폼)의 도레를 시작 줄에, 미파솔을 다음 줄에, 라시를 그다음 줄에(같은 줄에 다음 옥타브의 도레가 붙는다) …
   *  그래서 줄마다 [라 시 도 레] · [미 파 솔]이 번갈아 온다 (시작 줄 아래 줄에는 아래 옥타브의 미파솔).
   *  키 밖의 음은 늘 ♭으로 본다 (사용자: "6b 음을 선택할떄 6b으로 봐서 라b 라 시 이렇게 조합할건지 5#으로 봐서 미파솔 솔#으로 조합할건지. 음 무조건 라b으로 가야겠다
   *  일단 고정해놓고 불편을 겪어봐야겠어"): 레♭ · 시♭ · 라♭은 라시도레 줄에, 미♭ · 솔♭은 미파솔 줄에, 그 음 바로 아래 칸.
   *  그러면 낮은 라♭부터 높은 솔까지 반음 하나 안 비고, 같은 음높이가 두 자리에 안 온다 (음이 정해지면 자리가 하나로 정해진다).
   *  자리는 키를 따라 저절로 (끌지 않는다): 15프렛 안에 더 많이 들어가는 옥타브로, 넘치는 칸은 잘린다 (cut).
   *  → { mode, core(폼의 키 음), wide(+ ♭ 음), min, max, mid, cells(음높이 → 자리), near(줄 → 폼의 가운데 프렛), rows(그릴 테두리), cut, shape, lo, hi, T(시작 줄의 도) } */
  const FORM_GROUPS = [{ nat: [-3, -1, 0, 2], flat: [-4, -2, 1] }, { nat: [4, 5, 7], flat: [3, 6] }]; // 라시도레 줄 · 미파솔 줄 (도에서 반음)
  const FORMS = new Map();
  function formOf(h, key) {
    const FB = TT.fretboard;
    const shape = h.shape === '1-2' ? '1-2' : '1-1';
    const K = mod((key && key.pc) || 0, 12) + (key && key.mode === 'minor' ? 3 : 0); // 마이너 키면 나란한 메이저의 도
    const id = `${shape}|${mod(K, 12)}|${h.mode}`;
    if (FORMS.has(id)) return FORMS.get(id);
    const s0 = shape === '1-1' ? 6 : 5;
    const build = (T) => { // T: 시작 줄의 도 (음높이)
      const cells = [];
      for (let s = 1; s <= 6; s++) {
        const g = s0 - s; // 시작 줄에서 몇 줄 위 (아래 줄이면 −1)
        const G = FORM_GROUPS[mod(g, 2)];
        const base = T + 12 * Math.floor(g / 2);
        const put = (o, nat) => { const m = base + o; const f = m - FB.midiAt(s, 0); cells.push({ string: s, fret: f, midi: m, nat }); };
        G.nat.forEach((o) => put(o, true));
        G.flat.forEach((o) => put(o, false));
      }
      return cells;
    };
    const on = (c) => c.fret >= 0 && c.fret <= FB.MAX_FRET;
    const r = mod(K - FB.midiAt(s0, 0), 12);
    const tries = [r, r + 12].map((f) => ({ T: FB.midiAt(s0, 0) + f, cells: build(FB.midiAt(s0, 0) + f) }));
    const pick = tries.reduce((a, b) => (b.cells.filter(on).length > a.cells.filter(on).length ? b : a));
    const all = pick.cells;
    const T = pick.T; // 시작 줄의 도
    const cells = all.filter(on);
    const nat = cells.filter((c) => c.nat);
    const core = new Set(nat.map((c) => c.midi));
    const wide = new Set(cells.map((c) => c.midi));
    const map = new Map(cells.map((c) => [c.midi, { string: c.string, fret: c.fret }]));
    const rows = [];
    const nearF = {};
    for (let s = 1; s <= 6; s++) {
      const fr = nat.filter((c) => c.string === s).map((c) => c.fret);
      if (!fr.length) continue;
      rows.push({ string: s, lo: Math.min(...fr), hi: Math.max(...fr) });
      nearF[s] = fr.reduce((a, b) => a + b, 0) / fr.length;
    }
    const near = (s) => (nearF[s] != null ? nearF[s] : Object.values(nearF).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(nearF).length));
    /* 음역(꽉): 폼이 지판 끝에 걸려 잘리면 가운데에 빠진 음이 생긴다 (E 메이저 1-1: 6 · 5번줄의 낮은 칸이 0프렛 밑이라 G♯2 · C♯3이 없다).
     * 키 음이 빠진 데서 끊어, 폼의 음이 가장 많이 이어진 덩이만 음역으로 (키 밖의 음만 빠진 데는 이어 본다: C 메이저 1-2의 A♭2처럼) */
    const scale = new Set([0, 2, 4, 5, 7, 9, 11].map((x) => mod(K + x, 12)));
    let run = null;
    let cur = null;
    for (let m = Math.min(...wide); m <= Math.max(...wide) + 1; m++) {
      if (wide.has(m)) { if (!cur) cur = { lo: m, hi: m, n: 0 }; cur.hi = m; cur.n++; continue; }
      if (cur && (scale.has(mod(m, 12)) || m > Math.max(...wide))) { if (!run || cur.n > run.n) run = cur; cur = null; }
    }
    const w = [...wide].filter((m) => m >= run.lo && m <= run.hi);
    const up4 = nat.filter((c) => c.string <= 4).map((c) => c.midi); // 가운데: 위쪽 네 줄 (박스와 같은 생각: 실제 솔로처럼 위쪽 줄에 앉게)
    const mid = Math.round(((up4.length ? Math.max(Math.min(...up4), Math.min(...w)) : Math.min(...w)) + Math.max(...[...core].filter((m) => m <= Math.max(...w)))) / 2);
    const frets = cells.map((c) => c.fret);
    const f = { mode: h.mode, shape, core, wide, min: Math.min(...w), max: Math.max(...w), mid, cells: map, near, rows, cut: cells.length < all.length, lo: Math.max(1, Math.min(...frets)), hi: Math.max(...frets), T };
    FORMS.set(id, f);
    return f;
  }
  TT.forms = { formOf };
})(typeof window !== 'undefined' ? window : globalThis);
