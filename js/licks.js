/*
 * licks.js — 라인(클리셰) 맛보기: 진행 위에 박자까지 적어 둔 멜로디 라인. 금색 점을 보며 많이 쳐서 귀와 손에 익히는 재료
 *  - 라인 = 내장 진행(presets.js) + 음 목록 [{ bar, at(마디 안 16분 칸 0~15), len(16분 칸 수), midi }]
 *    음높이만 적고 자리(줄·프렛)는 적지 않는다. 지판이 그 음높이의 자리를 다 보여 주고, 모양 상자를 켜면 상자 안으로 좁힌다 (docs/melody.md)
 *  - 글로 적는다: 마디는 '|', 음은 '이름옥타브:길이' (C4 = 가온 도, 길이 = 16분 칸 수: 2 = 8분, 4 = 4분, 8 = 2분, 16 = 온음),
 *    쉼표 'r:길이', '~이름옥타브:길이'는 바로 앞 음을 이어서 끈다(붙임줄: 다음 코드를 엇박에서 미리 치고 넘어갈 때)
 *  - 목록 차례: 레벨 → 레벨 안 진행 차례(presets의 LEVEL_LIST) → 진행 안 라인 차례 (index())
 *  - 옮기기: 곡이 라인의 진행을 몇 반음 옮긴 것인지(진행 모양으로 센다) → 가까운 쪽으로, 지판(E2~G5) 밖으로 나가면 옥타브째
 *  - 라인은 특정 곡의 솔로를 베끼지 않은, 교재에 흔한 모양으로 직접 만들었다 (가이드톤 잇기, 반음 어프로치, 감싸기, 비밥 경과음 …)
 *  - 내 라인: 사용자가 지판을 눌러 적은 라인 (이 브라우저에 저장). 내장 라인과 같은 모양이고 진행 글·키를 같이 들고 있다
 *  - 화면·소리 없음. 그리기와 소리는 app.js
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const PR = () => TT.presets;
  const LN = () => TT.lines;
  const TH = () => TT.theory;
  const mod = (n, m) => ((n % m) + m) % m;
  const LO = 40; // 6번줄 개방 E2
  const HI = 79; // 1번줄 15프렛 G5

  // ---------- 음이름 ----------
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  // 'C4' → 60, 'Bb3' → 58, 'C#5' → 73, 'Cb5' → 71 (글자의 옥타브: Cb5는 C5에서 반음 아래)
  function midiOfName(s) {
    const m = /^([A-G])(#|b|♯|♭)?(-?\d)$/.exec(s);
    if (!m) return null;
    const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
    return (Number(m[3]) + 1) * 12 + LETTER[m[1]] + acc;
  }
  const nameOf = (midi) => NAMES[mod(midi, 12)] + (Math.floor(midi / 12) - 1); // 60 → 'C4' (검은 건반은 ♭ 이름)
  // 글 속 음을 모두 d반음 옮긴다 (쉼표·길이·붙임줄은 그대로)
  const shiftText = (text, d) => text.replace(/(^|[\s|~])([A-G](?:#|b|♯|♭)?-?\d)(?=:)/g, (m0, pre, nm) => pre + nameOf(midiOfName(nm) + d));
  // 같은 말을 여러 키로: cell(글)을 shifts(반음)만큼 옮겨 차례로 잇는다. 옮길 때마다 첫 음이 [lo, lo+11] 안에 오도록 옥타브를 고른다
  function seq(cell, shifts, lo) {
    const first = midiOfName(/[A-G](?:#|b)?-?\d/.exec(cell)[0]);
    return shifts.map((s) => shiftText(cell, s + 12 * Math.ceil((lo - (first + s)) / 12))).join(' | ');
  }

  /* 라인. prog = 내장 진행 id. bpm은 처음 템포(쳐 보며 올린다), drum은 어울리는 드럼 패턴
   * focus: 들어 볼 소리 (같은 진행을 쳐도 귀가 어디에 붙을지), coach: 해 볼 것 (차례대로) */
  const IIVI_CELL = 'D5:2 C5:2 A4:2 F4:2 G4:2 B4:2 D5:2 F5:2 | E5:4 D5:2 B4:2 C5:8'; // ii–V(2박씩)–I 두 마디 말 (C)
  const DORIAN_CELL = 'r:4 A4:2 B4:2 C5:2 D5:2 E5:2 C5:2 | D5:8 r:8 | r:4 F5:2 E5:2 D5:2 C5:2 A4:2 B4:2 | A4:8 r:8'; // Dm7 부르고 답하기 4마디
  const LIST = [
    // ========== 레벨 1 ==========
    // ---------- C7 한 코드 ----------
    {
      id: 'dom-blue', prog: 'dom-vamp', name: '블루노트에서 3도로 (E♭ → E)', bpm: 100, drum: 'swing',
      notes: 'C4:2 E4:2 G4:2 Bb4:2 A4:2 G4:2 Eb4:2 E4:2 | G4:4 Bb4:2 G4:2 E4:2 D4:2 C4:4',
      focus: 'E♭(블루노트)에서 E(3도)로 반음 올라가는 소리. 블루스·펑크 기타의 기본 색이에요.',
      coach: [
        'E♭ → E를 해머링이나 슬라이드로 이어 봐요.',
        'G♭ → G(♭5 → 5)로도 같은 걸 해 봐요.',
        '2마디의 마지막 C를 B♭(♭7)으로 바꿔 끝내 봐요.',
      ],
    },
    {
      id: 'dom-bebop', prog: 'dom-vamp', name: '반음 경과음으로 박마다 코드톤', bpm: 100, drum: 'swing',
      notes: 'C5:2 B4:2 Bb4:2 A4:2 G4:2 F4:2 E4:2 D4:2 | C4:2 E4:2 G4:2 Bb4:2 A4:2 F#4:2 G4:4',
      focus: 'C에서 B를 지나 B♭으로: 반음 경과음 하나 덕분에 박마다 코드톤(C B♭ G E)이 떨어져요 (비밥 도미넌트 스케일).',
      coach: [
        '박 위의 음(C B♭ G E)만 조금 세게 쳐요.',
        'B를 빼고 쳐 보면 박이 밀리는 게 들려요.',
        '2마디 끝 F♯ → G처럼, 다른 음에도 반음 아래에서 들어가 봐요.',
      ],
    },
    // ---------- Dm7 | G7 ----------
    {
      id: 'iiv-guide', prog: 'ii-v-vamp', name: 'ii의 7도 C가 V의 3도 B로', bpm: 100, drum: 'swing',
      notes: 'F4:2 A4:2 C5:2 E5:2 D5:4 C5:4 | B4:4 D5:2 B4:2 G4:4 F4:4',
      focus: 'Dm7 마디 끝 C(♭7)가 반음 내려 G7의 B(3도)로 들어가요. ii–V에서 가장 많이 듣게 될 반음이에요. 마지막 F(G7의 ♭7)는 다시 Dm7로 돌아가면 ♭3이 돼요.',
      coach: [
        'C를 조금 길게 누르다가 B로 내려가는 순간을 들어요.',
        '1마디를 D–E–F–G… 스케일로 올라가도 끝이 C면 똑같이 이어져요.',
        'F(Dm7의 ♭3) → F(G7의 ♭7)처럼 움직이지 않는 음으로도 이어 봐요.',
      ],
    },
    {
      id: 'iiv-1235', prog: 'ii-v-vamp', name: '1·2·3·5로 올라갔다 내려오기', bpm: 100, drum: 'swing',
      notes: 'D4:2 E4:2 F4:2 A4:2 C5:2 A4:2 F4:2 A4:2 | G4:2 A4:2 B4:2 D5:2 F5:2 D5:2 B4:2 G4:2',
      focus: '근음부터 1·2·3·5도로 올라가 7도(C, F)에서 돌아 내려와요. Dm7과 G7이 같은 모양인데 3도만 단3도(F)와 장3도(B)로 달라요.',
      coach: [
        '박마다 한 음씩(D F C F | G B F B) 천천히 먼저 짚어요.',
        '모양을 거꾸로(5·3·2·1) 내려와 봐요.',
        '마디 끝 음을 다음 첫 음의 반음 옆 음으로 바꿔 봐요 (Dm7 끝 A → A♭, G7 끝 G → C♯).',
      ],
    },
    // ========== 레벨 2 ==========
    {
      id: 'p1645-pick', prog: 'pop-1645', name: '4박 뒷박 한 음으로 다음 코드에 잇기', bpm: 92, drum: 'rock8',
      notes: 'E4:4 G4:4 C5:6 B4:2 | C5:4 A4:4 E4:6 G4:2 | A4:4 C5:4 F5:6 E5:2 | D5:4 B4:4 G4:4 D4:4',
      focus: '마디마다 1·3·5도로 움직이다가 마지막 8분음표 하나(B, G, E)가 다음 코드의 첫 음으로 반음·온음 이어 줘요. 3화음만 있는 진행에서도 선이 끊기지 않아요.',
      coach: [
        '4박 뒷박 음은 가볍게, 다음 마디 첫 음은 또렷하게.',
        '마지막 마디(G)도 D 대신 B(3도)로 시작해 봐요.',
        '2마디 끝 G를 G♯으로 바꿔 A에 반음으로 닿아 봐요. 키 밖 음인데 바로 풀려요.',
      ],
    },
    {
      id: 'p1564-sync', prog: 'pop-1564', name: '같은 엇박 리듬으로 노래하기', bpm: 92, drum: 'rock8',
      notes: 'E5:2 D5:4 C5:4 D5:2 E5:4 | D5:2 B4:4 G4:4 A4:2 B4:4 | C5:2 A4:4 E4:4 G4:2 A4:4 | A4:2 C5:4 F5:4 E5:2 D5:4',
      focus: '짧게–길게–길게–짧게–길게, 같은 엇박 리듬을 네 마디 내내 되풀이해요. 음은 코드 안에서만 움직이는데 리듬 덕분에 노래처럼 들려요.',
      coach: [
        '리듬만 먼저: 한 음(E)으로 리듬을 쳐 봐요.',
        '마디마다 첫 음을 다른 코드톤으로 바꿔 봐요 (C의 G, G의 B, Am의 E, F의 C).',
        '리듬을 그대로 두고 음 순서를 거꾸로 해 봐요.',
      ],
    },
    {
      id: 'p6415-321', prog: 'pop-6415', name: '3–2–1로 내려와 5도 길게 (같은 모양)', bpm: 88, drum: 'rock8',
      notes: 'C5:4 B4:2 A4:2 E5:8 | A4:4 G4:2 F4:2 C5:8 | E5:4 D5:2 C5:2 G4:8 | B4:4 A4:2 G4:2 D5:8',
      focus: '마디마다 3도에서 시작해 2·1도로 내려온 다음 5도를 길게 끌어요. 네 코드에 같은 모양을 옮겨 써요. 3화음 진행에서 3도를 타겟으로 삼는 가장 쉬운 방법이에요.',
      coach: [
        '마디 첫 음(C A E B, 모두 3도)을 박에 딱 맞춰요.',
        '길게 끄는 5도 대신 근음이나 3도로 끝내 봐요.',
        '모양을 거꾸로(1–2–3으로 올라가고 5도) 해 봐요.',
      ],
    },
    {
      id: 'canon-step', prog: 'pop-canon', name: '한 음씩 내려가는 선 + 8분 두 개', bpm: 84, drum: 'rock8',
      notes: 'E5:4 D5:2 C5:2 D5:4 C5:2 B4:2 | C5:4 B4:2 A4:2 B4:4 A4:2 G4:2 | A4:4 G4:2 F4:2 G4:4 F4:2 E4:2 | A4:4 B4:2 C5:2 B4:4 C5:2 D5:2',
      focus: '코드가 2박마다 바뀌고 베이스가 한 음씩 내려가요. 멜로디도 코드마다 첫 음(E D C B A G A B)이 한 음씩 내려가고, 사이를 8분음표 두 개로 이어요.',
      coach: [
        '코드마다 첫 음만 4분음표로 먼저 쳐 봐요 (E D C B A G A B).',
        '같은 모양을 3도 위에서 시작해 봐요 (G F E D C B C D). 두 줄을 겹치면 화음이 돼요.',
        '8분 두 개 대신 첫 음을 2박 내내 길게: 베이스와 같이 내려가는 게 들려요.',
      ],
    },
    {
      id: 'mixo-d', prog: 'rock-mixo', name: '♭VII 코드의 3도 D 찾기', bpm: 96, drum: 'rock8',
      notes: 'G4:2 A4:2 C5:4 D5:2 C5:2 E5:4 | D5:6 C5:2 Bb4:4 F4:4 | A4:6 G4:2 F4:4 C5:4 | E5:4 D5:2 C5:2 G4:8',
      focus: 'C 키에 B♭ 코드가 끼면 D(B♭의 3도)가 새 타겟이에요. D–C–B♭으로 내려오면 록에서 흔한 믹솔리디안 소리가 나요.',
      coach: [
        'B♭ 마디 첫 음 D를 길게, 조금 세게.',
        'D 대신 F(B♭의 5도)에서 시작해 봐요. 같은 F가 다음 마디에서는 근음이 돼요.',
        '1마디 끝 E 앞에 E♭을 짧게 붙여 미끄러져 들어가 봐요 (블루지하게).',
      ],
    },
    // ========== 레벨 3 ==========
    // ---------- ii–V–I (C) ----------
    {
      id: 'iiVI-guide', prog: 'ii-v-i', name: '가이드톤만 (온음표)', bpm: 90, drum: 'swing',
      notes: 'F4:16 | F4:16 | E4:16 | E4:8 r:8',
      focus: 'F는 그대로인데 Dm7에서는 3도, G7에서는 7도로 들려요. 그 F가 반음 내려 Cmaj7의 E(3도)에서 풀리는 소리.',
      coach: [
        '라인 소리를 켜고 같이 쳐요. 음이 바뀔 때보다 코드가 바뀌는 순간에 귀를 둬요.',
        '같은 리듬으로 다른 줄도: C(Dm7의 7도) → B(G7의 3도) → B(Cmaj7의 7도).',
        '두 줄을 반 마디씩 섞어 봐요 (F·C → F·B → E·B).',
      ],
    },
    {
      id: 'iiVI-arp', prog: 'ii-v-i', name: '아르페지오로 올라가 반음 내려 착지', bpm: 90, drum: 'swing',
      notes: 'D4:2 F4:2 A4:2 C5:2 E5:2 D5:2 C5:4 | B4:2 G4:2 D4:2 F4:2 A4:2 G4:2 F4:4 | E4:4 G4:2 B4:2 D5:4 B4:4 | C5:8 r:8',
      focus: '마디 끝 음이 반음 아래로 떨어지며 다음 코드의 3도에 닿아요: Dm7의 C → G7의 B, G7의 F → Cmaj7의 E.',
      coach: [
        '마디 끝 음(C, F)을 조금 길게 누르고, 다음 마디 첫 음으로 반음 미끄러지는 느낌을 들어요.',
        '1마디를 아래로(C A F D …) 바꿔도 끝 음만 C면 똑같이 이어져요.',
        '마지막 마디의 C 대신 E·G·B 가운데 하나로 끝내 봐요.',
      ],
    },
    {
      id: 'iiVI-chrom', prog: 'ii-v-i', name: '반음 아래에서 들어가기', bpm: 90, drum: 'swing',
      notes: 'D5:2 C5:2 A4:2 F4:2 E4:2 F4:2 A4:2 A#4:2 | B4:4 G4:2 F4:2 D4:2 B3:2 D4:2 D#4:2 | E4:8 G4:4 B4:4 | A4:4 G4:4 r:8',
      focus: '목표음 바로 아래 반음(A♯, D♯)에서 미끄러져 들어가요. 키 밖 음인데도 바로 풀려서 어색하지 않아요.',
      coach: [
        '반음 아래 음은 약하게, 목표음은 박에 맞춰 또렷하게.',
        '반음 아래 대신 반음 위에서 들어가 봐요 (C → B, F → E).',
        '다른 목표음(G7의 F, Cmaj7의 B)도 반음 아래에서 들어가 봐요.',
      ],
    },
    {
      id: 'iiVI-enclose', prog: 'ii-v-i', name: '위아래로 감싸기', bpm: 90, drum: 'swing',
      notes: 'F4:2 A4:2 C5:2 E5:2 D5:4 C5:2 A#4:2 | B4:2 D5:2 F5:2 D5:2 B4:2 G4:2 F4:2 D#4:2 | E4:4 G4:2 B4:2 D5:4 C5:4 | B4:4 G4:4 r:8',
      focus: '목표음을 위 음과 아래 반음으로 감싼 다음 착지해요: C–A♯–B, F–D♯–E. 비밥에서 가장 흔한 착지예요.',
      coach: [
        '감싸는 두 음은 가볍게, 착지 음은 박에 딱 맞춰요.',
        '감싸는 순서를 바꿔 봐요 (A♯–C–B).',
        'Cmaj7의 다른 음(G·B)도 감싸서 들어가 봐요.',
      ],
    },
    {
      id: 'iiVI-bebop', prog: 'ii-v-i', name: '비밥 경과음으로 내려오기', bpm: 90, drum: 'swing',
      notes: 'r:2 D4:2 F4:2 A4:2 C5:2 E5:2 D5:2 C5:2 | B4:2 A4:2 G4:2 F#4:2 F4:2 E4:2 D4:2 F4:2 | E4:4 G4:4 B4:4 A4:4 | G4:8 r:8',
      focus: 'G7 마디에서 G–F♯–F로 반음 하나를 끼우면 박마다 코드톤(B·G·F·D)이 떨어져요. 비밥 스케일의 소리예요.',
      coach: [
        'G7 마디만 떼어 여러 번 쳐요. 박 위의 음(B G F D)을 조금 세게.',
        'F♯을 빼고 쳐 보면 박이 어긋나는 게 들려요.',
        '1마디를 쉼표 없이 1박부터 시작해 봐요.',
      ],
    },
    {
      id: 'short-up', prog: 'ii-v-i-short', name: 'G7을 7도까지 올라가 반음 내려 착지', bpm: 96, drum: 'swing',
      notes: IIVI_CELL,
      focus: '2박짜리 ii–V에서 Dm7은 내려오고 G7은 올라가요. 꼭대기 F(G7의 ♭7)가 반음 내려 Cmaj7의 E(3도)에 닿아요.',
      coach: [
        'G7 2박만 떼어 G–B–D–F를 손에 익혀요.',
        'Dm7 2박을 올라가는 아르페지오(D F A C)로 바꾸고, G7은 B부터 시작해 봐요 (C → B 반음).',
        '마지막 마디를 E에서 길게 끌고 끝내 봐요.',
      ],
    },
    // ========== 레벨 4 ==========
    // ---------- I–vi–ii–V (C) ----------
    {
      id: 'turn-guide', prog: 'i-vi-ii-v', name: 'B–C–C–B 한 음 근처에서', bpm: 100, drum: 'swing',
      notes: 'B4:16 | C5:16 | C5:16 | B4:16',
      focus: '거의 움직이지 않는데 코드가 바뀔 때마다 역할이 바뀌어요: 7 → ♭3 → ♭7 → 3.',
      coach: [
        '같은 음이 다르게 들리는 순간을 찾아요 (특히 Am7의 C와 Dm7의 C).',
        '아래 줄도: E → G → F → F (Cmaj7 3 · Am7 ♭7 · Dm7 ♭3 · G7 ♭7).',
        '두 줄을 반 마디씩 바꿔 가며 쳐요.',
      ],
    },
    {
      id: 'turn-arp', prog: 'i-vi-ii-v', name: '코드마다 아르페지오, 끝 음은 반음으로', bpm: 100, drum: 'swing',
      notes: 'E4:2 G4:2 B4:2 D5:2 C5:2 A4:2 G4:2 B4:2 | C5:4 A4:2 E4:2 G4:2 A4:2 C5:2 E5:2 | F5:2 D5:2 A4:2 F4:2 E4:2 F4:2 A4:2 C5:2 | B4:4 G4:2 F4:2 D4:2 B3:2 D4:2 F4:2',
      focus: '마디 끝 음이 반음으로 다음 코드의 3도에 닿아요: B → C, E → F, C → B, 그리고 F → 처음 마디의 E.',
      coach: [
        '네 마디를 이어서 돌려요. 마지막 F가 처음 E로 풀리는 게 들리면 성공.',
        '마디마다 첫 음(E C F B)만 남기고 나머지를 쉬어 봐요.',
        '아르페지오 방향을 마디마다 바꿔 봐요. 끝 음만 반음으로 맞춰요.',
      ],
    },
    {
      id: 'turn-sync', prog: 'i-vi-ii-v', name: '엇박에서 미리 들어가기', bpm: 100, drum: 'swing',
      notes: 'r:4 G4:2 E4:2 r:2 G4:2 A4:2 C5:2 | ~C5:4 A4:2 G4:2 r:2 A4:2 G4:2 F4:2 | ~F4:4 A4:2 C5:2 r:2 D5:2 C5:2 B4:2 | ~B4:4 G4:2 F4:2 r:2 D4:2 F4:2 E4:2',
      focus: '다음 코드의 음을 4박 뒷박(&)에 미리 치고 끌고 들어가요 (C → Am7, F → Dm7, B → G7). 코드보다 멜로디가 먼저 바뀌는 소리.',
      coach: [
        '드럼의 2·4박을 들으면서, 엇박 음을 끊지 말고 다음 마디까지 끌어요.',
        '같은 라인을 미리 들어가지 않고 1박에 맞춰 쳐 보고, 둘을 비교해요.',
        '앞 라인(코드마다 아르페지오)도 끝 음을 엇박에서 미리 들어가 봐요.',
      ],
    },
    {
      id: 'p4536-ant', prog: 'pop-4536', name: '3도로 들어가고 다음 코드는 엇박에서 미리', bpm: 88, drum: 'rock8',
      notes: 'A4:4 C5:4 E5:4 D5:2 C5:2 | B4:4 D5:4 F5:6 E5:2 | ~E5:4 D5:4 B4:4 G4:4 | A4:4 C5:4 E5:4 B4:4',
      focus: 'F·G 마디는 3도(A, B)로 시작해 7도까지 올라가요. G7 마디 마지막 8분음표 E가 Em7을 반 박 먼저 데려와요(붙임줄). 팝 발라드에서 흔한 IV–V–iii–vi의 맛.',
      coach: [
        '붙임줄 E(2마디 끝 → 3마디)를 끊지 말고 끌어요.',
        'E를 미리 치지 않고 3마디 1박에 쳐 보고 둘을 비교해요.',
        '마디마다 첫 음을 7도로 바꿔 봐요 (F의 E, G7의 F, Em7의 D, Am7의 G).',
      ],
    },
    {
      id: 'cyc4-chain', prog: 'diatonic-up4', name: '8분음표로 가이드톤 사슬 (E A A G G F F)', bpm: 84, drum: 'swing',
      notes: 'E4:2 G4:2 B4:2 D5:2 C5:2 B4:2 G4:2 B4:2 | A4:2 F4:2 E4:2 C4:2 E4:2 F4:2 G4:2 G#4:2 | A4:2 F4:2 D4:2 B3:2 D4:2 E4:2 F4:2 A4:2 | '
        + 'G4:2 B4:2 D5:2 E5:2 D5:2 C5:2 B4:2 A4:2 | G4:2 E4:2 C4:2 A3:2 B3:2 C4:2 E4:2 G4:2 | F4:2 A4:2 C5:2 E5:2 D5:2 C5:2 A4:2 G4:2 | F4:2 D4:2 B3:2 G3:2 A3:2 B3:2 D4:2 F4:2',
      focus: '마디 첫 음만 이으면 E · A · A · G · G · F · F: 3도와 7도가 번갈아 가며 한 음씩 내려가요. 사이는 8분음표로 채우고, 마디 끝 음이 다음 첫 음에 반음·온음으로 닿아요.',
      coach: [
        '마디 첫 음만 2분음표로 이어 쳐 봐요 (E A A G G F F → 다시 E).',
        '같은 음이 두 마디 이어질 때(A A, G G, F F) 3도 ↔ 7도로 역할이 바뀌는 걸 들어요.',
        '8분음표 길을 마디마다 반대 방향으로 바꿔 봐요. 첫 음과 마지막 음만 지키면 돼요.',
      ],
    },
    // ========== 레벨 5 ==========
    // ---------- ii–V–i (C 마이너) ----------
    {
      id: 'minor-guide', prog: 'ii-v-i-minor', name: 'C–B–B♭ 반음씩 내려가기', bpm: 90, drum: 'swing',
      notes: 'C5:16 | B4:16 | Bb4:16 | Bb4:8 r:8',
      focus: 'C → B → B♭이 반음씩 내려가요. 마이너 ii–V–i에서 가장 잘 들리는 선이에요 (B가 키 밖 음이라 G7에서 긴장이 생겨요).',
      coach: [
        'B에서 긴장이, B♭에서 풀림이 들리면 돼요.',
        '아래 줄도: F → F → E♭ (Dm7♭5 ♭3 · G7 ♭7 · Cm7 ♭3).',
        'Cm7 마디에서 B♭ 대신 E♭이나 G로 끝내 봐요.',
      ],
    },
    {
      id: 'minor-b9', prog: 'ii-v-i-minor', name: 'G7♭9 디미니시 모양', bpm: 90, drum: 'swing',
      notes: 'F4:2 Ab4:2 C5:2 Eb5:2 D5:2 C5:2 Ab4:2 C5:2 | B4:2 Ab4:2 F4:2 D4:2 B3:2 D4:2 F4:2 Ab4:2 | G4:4 Eb4:2 G4:2 Bb4:2 D5:2 C5:4 | Bb4:4 G4:4 r:8',
      focus: 'G7 위에서 B–A♭–F–D(디미니시 7화음 모양)를 내려갔다 올라와요. 끝의 A♭(♭9)이 반음 내려 Cm7의 G에서 풀려요.',
      coach: [
        'G7 마디만 떼어 디미니시 모양을 손에 익혀요 (같은 간격이 되풀이돼요).',
        '같은 모양을 3도 위나 아래에서 시작해도 같은 네 음이에요.',
        '끝 음을 A♭ 대신 B(이끎음)로 바꿔 C로 올라가 풀어 봐요.',
      ],
    },
    {
      id: 'minor-harm', prog: 'ii-v-i-minor', name: '하모닉 마이너로 내려오기', bpm: 90, drum: 'swing',
      notes: 'F4:4 Ab4:2 C5:2 D5:2 F5:2 Eb5:4 | D5:2 C5:2 B4:2 Ab4:2 G4:2 F4:2 Eb4:2 D4:2 | Eb4:4 G4:2 Bb4:2 D5:8 | C5:8 r:8',
      focus: 'G7 마디에서 C 하모닉 마이너를 내려와요. B(이끎음)와 A♭(♭9) 사이 한 칸 반(증2도)이 마이너의 색이에요.',
      coach: [
        'B–A♭ 사이 간격을 귀로 찾아요. 메이저 스케일에는 없는 간격이에요.',
        '같은 음들을 올라가며 쳐 봐요 (D E♭ F G A♭ B C D).',
        'Cm7 마디를 E♭ 대신 G에서 시작해 봐요.',
      ],
    },
    {
      id: 'bossam-long', prog: 'bossa-minor', name: '보사노바: 길게 끄는 3도·7도, 이끎음 G♯', bpm: 110, drum: 'bossa',
      notes: 'C5:6 B4:2 A4:4 E4:4 | G4:8 r:4 A4:2 C5:2 | F5:6 E5:2 D5:4 A4:4 | C5:8 r:4 B4:2 D5:2 | D5:6 C5:2 B4:4 F4:4 | G#4:6 A4:2 B4:4 D5:4 | C5:8 B4:4 A4:4 | A4:4 D5:4 G#4:4 B4:4',
      focus: '긴 음은 거의 다 3도·7도예요 (C · G · F · C · D · G♯ · C). E7에서만 G♯(이끎음)이 나와 Am7의 A·C로 풀려요.',
      coach: [
        '긴 음을 끝까지 누르고, 쉼표에서는 확실히 쉬어요. 보사노바는 숨 쉬는 자리가 중요해요.',
        'E7 마디의 G♯을 G로 바꿔 쳐 보면 왜 G♯이어야 하는지 들려요.',
        '2·4마디 쉼표 자리에 짧은 대답(두세 음)을 넣어 봐요.',
      ],
    },
    // ========== 레벨 6 ==========
    // ---------- F 블루스 ----------
    {
      id: 'blues-guide', prog: 'blues-basic', name: 'A–A♭ 반음 왔다 갔다', bpm: 80, drum: 'shuffle',
      notes: 'A4:16 | Ab4:16 | A4:16 | A4:16 | Ab4:16 | Ab4:16 | A4:16 | A4:16 | Bb4:16 | Ab4:16 | A4:16 | Bb4:16',
      focus: 'F7의 3도 A와 B♭7의 7도 A♭은 반음 차이예요. 코드가 바뀔 때마다 한 음만 반음 움직이는 소리.',
      coach: [
        '손가락 하나로 A ↔ A♭만 오가도 블루스가 돼요.',
        '다른 줄도 반음이에요: E♭(F7의 7도) ↔ D(B♭7의 3도).',
        '두 줄을 같이, 두 음씩(A·E♭ → A♭·D) 쳐 봐요.',
      ],
    },
    {
      id: 'blues-riff', prog: 'blues-basic', name: '리프로 부르고 답하기', bpm: 80, drum: 'shuffle',
      notes: 'r:2 F4:2 Ab4:2 A4:2 C5:4 A4:4 | Ab4:4 F4:2 D4:2 F4:4 r:4 | r:2 F4:2 Ab4:2 A4:2 C5:4 Eb5:4 | C5:2 A4:2 F4:4 r:8 | '
        + 'r:2 F4:2 Ab4:2 Bb4:2 D5:4 Bb4:4 | Ab4:4 F4:2 D4:2 F4:2 Db4:2 D4:4 | r:2 F4:2 Ab4:2 A4:2 C5:4 A4:4 | C5:2 A4:2 F4:2 Eb4:2 D4:4 r:4 | '
        + 'r:2 E4:2 G4:2 Bb4:2 C5:4 Bb4:4 | Ab4:4 F4:2 D4:2 F4:4 r:4 | r:2 F4:2 Ab4:2 A4:2 C5:2 A4:2 F4:4 | E4:4 G4:4 Bb4:4 r:4',
      focus: '1·3·7·11마디가 같은 말(F–A♭–A–C)로 부르고, 사이 마디가 답해요. A♭ → A(블루노트 → 3도)로 미끄러지는 게 블루스의 목소리예요.',
      coach: [
        '부르는 마디(1마디)만 먼저 익혀요.',
        '답하는 마디(2·4마디)를 자기 말로 바꿔 봐요.',
        'B♭7 마디(2·5·6·10)에서는 A가 아니라 A♭이 맞는 걸 귀로 확인해요.',
      ],
    },
    // ---------- 2박씩 ----------
    {
      id: 'fast-guide', prog: 'turn-vi7', name: 'I–VI7–ii–V: B–C♯–C–B', bpm: 90, drum: 'swing',
      notes: 'B4:8 C#5:8 | C5:8 B4:8',
      focus: 'B → C♯ → C → B: 2박마다 반음씩 오르내려요. A7의 C♯이 키 밖 음이라 거기서 색이 확 바뀌어요.',
      coach: [
        'C♯이 나오는 순간(1마디 3박)에 귀를 둬요.',
        '아래 줄도: E → G → F → F (Cmaj7 3 · A7 ♭7 · Dm7 ♭3 · G7 ♭7).',
        '두 줄을 2박씩 번갈아 쳐 봐요.',
      ],
    },
    {
      id: 'fast-8th', prog: 'turn-vi7', name: 'I–VI7–ii–V: 8분음표로 반음씩 잇기', bpm: 80, drum: 'swing',
      notes: 'E4:2 G4:2 B4:2 D5:2 C#5:2 A4:2 G4:2 E4:2 | F4:2 A4:2 D5:2 C5:2 B4:2 G4:2 F4:2 D#4:2',
      focus: '2박마다 코드가 바뀌어도 끝 음은 늘 반음으로 다음 코드에 닿아요: D → C♯, E → F, C → B, D♯ → 처음의 E.',
      coach: [
        '처음엔 템포를 70까지 내려서 쳐요.',
        '코드마다 첫 음(E C♯ F B)만 치고 나머지는 쉬어 봐요.',
        '올라가는 아르페지오를 내려가는 것으로 바꾸고, 끝 음만 반음으로 맞춰요.',
      ],
    },
    {
      id: 'fast-iii', prog: 'iii-vi-ii-v-i', name: 'iii–VI7–ii–V–I: D–C♯–C–B 반음 사슬', bpm: 90, drum: 'swing',
      notes: 'D5:8 C#5:8 | C5:8 B4:8 | B4:16 | C5:8 r:8',
      focus: 'D → C♯ → C → B: 2박마다 반음씩 내려가는 선 하나가 코드 다섯 개를 다 꿰어요 (♭7 → 3 → ♭7 → 3 → 7).',
      coach: [
        '반음씩 내려가는 선만 귀로 따라가요.',
        '다른 줄도: G → G → F → F → E (Em7 ♭3 · A7 ♭7 · Dm7 ♭3 · G7 ♭7 · Cmaj7 3).',
        '두 줄을 2박씩 번갈아 섞어 봐요.',
      ],
    },
    {
      id: 'bossa-fsharp', prog: 'bossa', name: '보사노바: D7의 F♯ → Dm7의 F', bpm: 110, drum: 'bossa',
      notes: 'E5:6 D5:2 B4:8 | G4:4 A4:4 B4:4 A4:2 G4:2 | F#4:6 G4:2 A4:4 C5:4 | B4:8 A4:4 F#4:4 | F4:6 G4:2 A4:4 C5:4 | B4:8 A4:4 F4:4 | G4:4 B4:4 C#5:4 E5:4 | F5:4 D5:4 B4:4 D5:4',
      focus: '3·4마디 D7은 키 밖 코드라 3도 F♯이 새 색이에요. 그 F♯이 반음 내려 5마디 Dm7의 F(♭3)가 돼요. 근음은 같은 D인데 3도만 반음 바뀌는 소리.',
      coach: [
        'D7 마디의 F♯과 Dm7 마디의 F를 길게 끌며 반음 차이를 들어요.',
        '1·2마디는 E와 B(3도·7도)만으로 리듬을 만들어 봐요.',
        '7·8마디(2박씩)는 코드마다 3도만 이어 봐요: G → C♯ → F → B.',
      ],
    },
    {
      id: 'ballad-3rds', prog: 'ballad', name: '2박마다 3도 (키 밖 3도 G♯ · F♯ · C♯)', bpm: 66, drum: 'ballad',
      notes: 'G4:4 B4:4 E5:6 D5:2 | D5:4 B4:4 G#4:4 B4:4 | C5:4 A4:4 F#4:4 A4:4 | F4:4 A4:4 B4:4 D5:4 | G4:4 B4:4 C#5:4 E5:4 | F5:4 D5:4 B4:4 G4:4 | E4:4 G4:4 C#5:4 E5:4 | F5:4 D5:4 B4:4 F4:4',
      focus: '코드마다 첫 음이 3도예요(1마디만 5도에서 시작해 3도로). 키 밖 도미넌트(E7 · D7 · A7)의 3도 G♯ · F♯ · C♯이 들릴 때마다 색이 바뀌어요.',
      coach: [
        '코드마다 첫 음만 2분음표로 이어 쳐 봐요.',
        '키 밖 3도(G♯ F♯ C♯)를 조금 길게, 조금 세게.',
        '코드마다 두 번째 음을 다음 3도의 반음 위나 아래 음으로 바꿔 미끄러져 들어가 봐요.',
      ],
    },
    {
      id: 'dim-chrom', prog: 'turn-dim', name: '경과 디미니시: 반음씩 올라가는 선', bpm: 100, drum: 'swing',
      notes: 'E4:4 C5:4 E4:4 Bb4:4 | F4:4 C5:4 F#4:4 C5:4 | G4:4 D5:4 G4:4 C#5:4 | F4:4 C5:4 F4:4 B4:4',
      focus: '코드마다 첫 음이 E → E → F → F♯ → G로 반음씩 올라가요(베이스처럼). 디미니시 코드(C♯dim7 · D♯dim7)는 다음 코드로 반음 올라가는 다리예요.',
      coach: [
        '코드마다 첫 음만 이어 쳐 봐요 (E E F F♯ G G F F).',
        '두 번째 음(C B♭ C C D C♯ C B)만 이어 쳐 봐요. 이것도 거의 반음씩 움직여요.',
        '두 음을 같이(두 줄 동시) 쳐 봐요. 가이드톤 컴핑이 돼요.',
      ],
    },
    {
      id: 'jblues-walk', prog: 'jazz-blues', name: '4분음표로 걷기 (마디 끝에서 반음 잇기)', bpm: 110, drum: 'swing',
      notes: 'A4:4 G4:4 F4:4 Eb4:4 | D4:4 F4:4 Bb4:4 Ab4:4 | A4:4 C5:4 Eb5:4 D5:4 | Eb5:4 Bb4:4 A4:4 Eb5:4 | D5:4 Bb4:4 Ab4:4 G4:4 | Ab4:4 F4:4 D4:4 B3:4 | '
        + 'C4:4 F4:4 A4:4 G4:4 | F#4:4 A4:4 C5:4 Eb5:4 | D5:4 Bb4:4 G4:4 F4:4 | E4:4 G4:4 Bb4:4 Db5:4 | C5:4 A4:4 F#4:4 A4:4 | Bb4:4 F4:4 E4:4 G4:4',
      focus: '4분음표만으로 재즈 블루스 12마디를 걸어요. 코드가 바뀔 때마다 앞 음이 다음 코드의 3도·7도로 반음 움직여요 (E♭ → D, A♭ → A, D → E♭ …).',
      coach: [
        '코드가 바뀌는 첫 음만 따로 이어 쳐 봐요. 대부분 3도예요.',
        '4분음표 두 개를 8분음표 네 개로 쪼개 봐요 (사이에 경과음).',
        '8마디 D7의 E♭(♭9)을 E로 바꿔 쳐 보고 차이를 들어요.',
      ],
    },
    {
      id: 'mblues-call', prog: 'blues-minor', name: '마이너 블루스: 부르고 답하기 · A♭7 → G7', bpm: 100, drum: 'swing',
      notes: 'r:2 G4:2 Bb4:2 C5:2 Eb5:4 C5:4 | Bb4:4 G4:2 F4:2 G4:8 | r:2 G4:2 Bb4:2 C5:2 Eb5:4 F5:4 | F5:2 Eb5:2 C5:2 Bb4:2 C5:8 | '
        + 'r:2 F4:2 Ab4:2 C5:2 Eb5:4 C5:4 | Ab4:4 F4:2 Eb4:2 F4:8 | r:2 G4:2 Bb4:2 C5:2 Eb5:4 C5:4 | Bb4:4 G4:2 F4:2 G4:4 Ab4:4 | '
        + 'C5:4 Ab4:2 Gb4:2 Eb4:4 C4:4 | B3:4 D4:2 F4:2 Ab4:4 G4:4 | Eb4:4 G4:2 Bb4:2 C5:8 | F5:4 D5:2 B4:2 Ab4:4 G4:4',
      focus: '1·3·7마디가 같은 말(G–B♭–C–E♭)로 부르고(5마디는 같은 모양을 Fm7에 맞춰서) 다음 마디가 답해요. 9·10마디에서는 A♭7의 C가 G7의 B로 반음 내려가요. 마이너 블루스의 핵심 움직임이에요.',
      coach: [
        '부르는 말(1마디)만 먼저 손에 익히고, 5마디에서 Fm7로 옮겨 쳐 봐요.',
        '답하는 마디(2·4·6·8)를 자기 말로 바꿔 봐요.',
        'G7 마디의 A♭(♭9)을 A로 바꿔 보고, 어느 쪽이 더 마이너답게 들리는지 비교해요.',
      ],
    },
    // ========== 레벨 7 ==========
    {
      id: 'dorian-side', prog: 'dorian-vamp', name: '도리안: 6도 B가 든 말, 반음 위로 옮기기', bpm: 100, drum: 'swing',
      notes: [DORIAN_CELL, DORIAN_CELL, shiftText(DORIAN_CELL, 1), DORIAN_CELL].join(' | '),
      focus: 'Dm7 위에서 B(6도)가 든 말로 부르고 답해요. B가 도리안의 색이에요. 9마디에 코드가 반음 위(E♭m7)로 가면 같은 말을 그대로 반음 위로 옮겨요.',
      coach: [
        '부르는 말(1·2마디)과 답하는 말(3·4마디)을 따로 익혀요.',
        'B를 B♭으로 바꿔 쳐 보면 도리안과 에올리안의 차이가 들려요.',
        '9~12마디를 옮기지 않고 그대로 쳐 보면 얼마나 어긋나는지 들려요. 그다음 다시 반음 위로.',
      ],
    },
    {
      id: 'whole-cell', prog: 'ii-v-whole-down', name: '같은 말을 온음씩 내려 옮기기', bpm: 90, drum: 'swing',
      notes: seq(IIVI_CELL, [0, -2, -4, -6, -8, -10], 62),
      focus: 'C → B♭ → A♭ → G♭ → E → D, 키가 온음씩 내려가요. ii–V–I 두 마디 말(V의 7도 → I의 3도 반음 착지)을 손 모양 그대로 옮겨요.',
      coach: [
        '한 키씩 끊어서 먼저 쳐 보고, 그다음 이어서 쳐요.',
        '키가 바뀌는 순간(I의 마지막 음 → 다음 ii의 첫 음) 손이 갈 자리를 미리 눈으로 찾아 둬요.',
        '말의 끝 음을 바꿔 다음 키 첫 음에 반음으로 닿게 해 봐요.',
      ],
    },
    {
      id: 'keys12-cell', prog: 'ii-v-12keys', name: 'ii–V–I 두 마디 말을 12키로', bpm: 90, drum: 'swing',
      notes: seq(IIVI_CELL, [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7], 62),
      focus: '같은 두 마디 말(ii 내려오기 → V 7도까지 올라가기 → I의 3도 착지)을 12키로 옮겨 가요. 손 모양은 같고 자리만 옮겨 가는 연습이에요.',
      coach: [
        '처음 두 키(C, F)만 몇 바퀴 돌려요. 템포는 70쯤으로.',
        '키가 바뀔 때마다 V7의 7도 → I의 3도 반음(F → E, B♭ → A …)만 소리 내어 짚어요.',
        '익숙해지면 템포를 올리기 전에 다른 옥타브(옥타브 ▼▲)에서 같은 말을 쳐 봐요.',
      ],
    },
    {
      id: 'domcyc-37', prog: 'dom-cycle', name: '3도 → 7도, 반음 내려 다음 3도', bpm: 96, drum: 'swing',
      notes: 'G#4:4 E4:4 D4:8 | C#4:4 E4:4 G4:8 | F#4:4 D4:4 C4:8 | B3:4 D4:4 F4:8 | E4:4 C4:4 Bb3:8 | A3:4 C4:4 Eb4:8 | '
        + 'D5:4 Bb4:4 Ab4:8 | G4:4 Bb4:4 Db5:8 | C5:4 Ab4:4 Gb4:8 | F4:4 Ab4:4 Cb5:8 | A#4:4 F#4:4 E4:8 | D#4:4 F#4:4 A4:8',
      focus: '도미넌트가 4도씩 옮겨 가면 7도가 반음 내려 다음 코드의 3도가 돼요 (D → C♯, G → F♯ …). 열두 코드 내내 같은 일이 되풀이돼서 열두 키의 3도·7도 자리를 한 바퀴에 다 돌아요.',
      coach: [
        '3도와 7도만 2분음표로 이어 쳐 봐요: 3도 → 7도 → (반음 아래) 3도 …',
        '7마디에서 음역 때문에 한 옥타브 위로 올라가요. 옮기지 않고 아래로 계속 내려가 봐도 좋아요.',
        '3도 다음 음(근음·5도)을 9도로 바꿔 봐요.',
      ],
    },
    // ========== 레벨 8 ==========
    {
      id: 'subv-line', prog: 'ii-subv-i', name: 'D♭7로 반음씩 내려 풀기', bpm: 90, drum: 'swing',
      notes: 'F4:2 A4:2 C5:2 E5:2 D5:4 C5:4 | Cb5:2 Ab4:2 F4:2 Db4:2 Eb4:2 F4:2 Ab4:2 F4:2 | E4:4 G4:2 B4:2 D5:4 B4:4 | C5:8 r:8',
      focus: 'D♭7의 7도 C♭(=B)과 3도 F는 G7의 3도·7도와 같은 음이에요. 그래서 B → B, F → E로 똑같이 풀리고, 근음만 반음(D♭ → C) 내려가요.',
      coach: [
        '베이스가 D♭ → C로 반음 내려가는 걸 같이 들어요.',
        'D♭7 마디의 E♭·A♭이 G7과 다른 색이에요 (G7로 치면 ♭9·♭13처럼 들려요).',
        'D♭7 마디를 아르페지오 아래로(A♭ F D♭) 바꿔 봐요.',
      ],
    },
    {
      id: 'subturn-top', prog: 'turn-subv', name: '대리 턴어라운드: 꼭대기 음이 반음씩', bpm: 100, drum: 'swing',
      notes: 'E4:2 G4:2 B4:2 D5:2 Db5:2 Bb4:2 G4:2 Eb4:2 | F4:2 A4:2 C5:2 E5:2 Eb5:2 Cb5:2 Ab4:2 F4:2',
      focus: '코드마다 올라갔다 내려오는데, 꼭대기가 D → D♭, E → E♭으로 반음씩 내려가요. 마지막 F(D♭7의 3도)가 처음 E로 반음 내려가며 다시 돌아요.',
      coach: [
        '코드가 바뀌는 두 음(D → D♭, E → E♭)만 먼저 짚어요.',
        'E♭7 · D♭7 2박을 내려오는 대신 올라가 봐요 (E♭ G B♭ D♭).',
        '대리 코드 대신 원래 코드(A7 · G7)라고 생각하고 같은 음을 쳐 보면 ♭9 · ♭13 같은 색으로 들려요.',
      ],
    },
    {
      id: 'backdoor-ab', prog: 'backdoor', name: '백도어: A♭이 G로 풀리기', bpm: 90, drum: 'swing',
      notes: 'C5:4 Ab4:2 F4:2 Eb5:4 C5:4 | D5:4 Bb4:2 F4:2 Ab4:8 | G4:4 B4:2 D5:2 E5:4 D5:4 | B4:4 G4:4 C5:8',
      focus: 'B♭7의 7도 A♭이 반음 내려 Cmaj7의 G로 풀려요. 보통의 G7 → C(F → E, B → C)와 다른, 뒷문으로 부드럽게 들어오는 해결이에요.',
      coach: [
        'A♭을 길게 끌다가 G로 내려가는 순간을 들어요.',
        'Fm7 마디의 A♭(♭3)도 같은 음이에요. Fm7–B♭7 내내 A♭을 들고 있어 봐요.',
        '같은 자리에 G7이 있다고 생각하고 B → C로 쳐 보고 둘을 비교해요.',
      ],
    },
    {
      id: 'minturn-dark', prog: 'minor-turn', name: '마이너 턴어라운드: A♭7의 G♭, G7의 A♭', bpm: 100, drum: 'swing',
      notes: 'Eb4:2 G4:2 Bb4:2 D5:2 C5:2 Ab4:2 Gb4:2 Eb4:2 | F4:2 Ab4:2 C5:2 Eb5:2 D5:2 B4:2 Ab4:2 F4:2',
      focus: 'A♭7에서는 G♭(♭7), G7에서는 A♭(♭9): 키 밖 음이 하나씩 끼어 어두운 색을 내요. 마지막 F가 처음 E♭으로 내려가며 다시 돌아요.',
      coach: [
        '코드마다 첫 음(E♭ C F D)만 이어 쳐 봐요.',
        'A♭7 2박을 C–E♭–G♭–A♭으로 올라가 봐요.',
        'G7 2박의 A♭을 A로 바꿔 보면 밝아져요. 마이너에서는 A♭이 어울려요.',
      ],
    },
    {
      id: 'cliche-maj', prog: 'cliche-major', name: '라인 클리셰: 가운데 음만 반음씩', bpm: 90, drum: 'swing',
      notes: 'E4:4 G4:4 C5:4 G4:4 | E4:4 G#4:4 C5:4 G#4:4 | E4:4 A4:4 C5:4 A4:4 | E4:4 Bb4:4 C5:4 Bb4:4 | F4:4 A4:4 C5:4 A4:4 | F4:4 Ab4:4 C5:4 Ab4:4 | E4:4 G4:4 C5:4 G4:4 | D4:4 F4:4 B4:4 F4:4',
      focus: 'C 코드가 그대로인데 한 음만 G → G♯ → A → B♭으로 반음씩 올라가요. 5마디부터는 A → A♭ → G로 내려와요. 이 한 줄이 코드 이름을 바꿔요 (Caug · C6 · C7 · Fm6).',
      coach: [
        '움직이는 음(2·4박)만 이어 쳐 봐요: G G♯ A B♭ A A♭ G F.',
        '1·3박의 E와 C를 같이 치고 움직이는 음만 바꿔 봐요 (두 줄 동시).',
        '움직이는 음을 1박에 두고 나머지를 바꿔 리듬을 만들어 봐요.',
      ],
    },
    {
      id: 'cliche-min', prog: 'cliche-minor', name: '마이너 라인 클리셰: C → B → B♭ → A', bpm: 90, drum: 'swing',
      notes: 'Eb4:4 G4:4 C5:4 G4:4 | Eb4:4 G4:4 B4:4 G4:4 | Eb4:4 G4:4 Bb4:4 G4:4 | Eb4:4 G4:4 A4:4 G4:4 | F4:4 Ab4:4 C5:4 Ab4:4 | F4:4 Ab4:4 B4:4 D5:4 | Eb4:4 G4:4 C5:8 | B3:4 D4:4 F4:4 D4:4',
      focus: 'Cm 코드가 그대로인데 한 음만 C → B → B♭ → A로 반음씩 내려가요. 그 한 음이 코드 이름을 바꿔요 (Cm · CmMaj7 · Cm7 · Cm6).',
      coach: [
        '3박의 움직이는 음만 이어 쳐 봐요: C B B♭ A.',
        '1박의 E♭과 3박의 움직이는 음을 같이(두 줄) 쳐 봐요.',
        '5~8마디에서도 한 음만 움직이는 선을 찾아봐요: A♭(Dm7♭5) → A♭(G7) → G(Cm).',
      ],
    },
  ];

  // ---------- 글 읽기 ----------
  function parseNotes(text) {
    const raw = String(text).split('|').map((b) => b.trim());
    while (raw.length && !raw[0]) raw.shift();
    while (raw.length && !raw[raw.length - 1]) raw.pop();
    const notes = [];
    const errors = [];
    raw.forEach((bar, bi) => {
      let pos = 0;
      bar.split(/\s+/).filter(Boolean).forEach((tok) => {
        const m = /^(~?)([^:]+):(\d+)$/.exec(tok);
        if (!m) { errors.push(`${bi + 1}마디 '${tok}'`); return; }
        const len = Number(m[3]);
        if (m[2] === 'r') { pos += len; return; }
        const midi = midiOfName(m[2]);
        if (midi == null || !len) { errors.push(`${bi + 1}마디 '${tok}'`); return; }
        if (m[1]) { // 붙임줄: 바로 앞 음이 같은 음높이이고 여기까지 이어져 있어야
          const last = notes[notes.length - 1];
          if (!last || last.midi !== midi || last.bar * 16 + last.at + last.len !== bi * 16 + pos) errors.push(`${bi + 1}마디 '${tok}': 이어 끌 앞 음이 없어요`);
          else last.len += len;
        } else {
          notes.push({ bar: bi, at: pos, len, midi });
        }
        pos += len;
      });
      if (pos !== 16) errors.push(`${bi + 1}마디: 16분 칸이 ${pos}개 (16이어야 해요)`);
    });
    return { notes, bars: raw.length, errors };
  }
  // 음 목록 ↔ 차례 [{ midi(쉼표는 null), len }] (내 라인 적기: 끝에 하나씩 붙이고 뺀다)
  function eventsOf(notes) {
    const ev = [];
    let pos = 0;
    notes.forEach((n) => {
      const a = n.bar * 16 + n.at;
      if (a > pos) ev.push({ midi: null, len: a - pos });
      ev.push({ midi: n.midi, len: n.len });
      pos = a + n.len;
    });
    return ev;
  }
  // 차례 → 글 (마디를 넘는 음은 붙임줄로 나누고, 남는 칸은 쉼표로 채운다. bars마디를 넘는 건 버린다)
  function textOf(events, bars) {
    const out = Array.from({ length: bars }, () => []);
    const end = bars * 16;
    let pos = 0;
    events.forEach((e) => {
      let left = e.len;
      let first = true;
      while (left > 0 && pos < end) {
        const len = Math.min(left, 16 - (pos % 16));
        out[Math.floor(pos / 16)].push(e.midi == null ? `r:${len}` : `${first ? '' : '~'}${nameOf(e.midi)}:${len}`);
        pos += len;
        left -= len;
        first = false;
      }
    });
    while (pos < end) { const len = 16 - (pos % 16); out[Math.floor(pos / 16)].push(`r:${len}`); pos += len; }
    return out.map((b) => b.join(' ')).join(' | ');
  }

  // ---------- 라인 준비 ----------
  // 진행 글·키·음 글 → 진행 모양·마디 수·음 목록 (내장 라인·내 라인 같이)
  function prepare(x) {
    const slots = TH().parseProgression(x.text).slots;
    const r = parseNotes(x.notes);
    return Object.freeze(Object.assign({}, x, {
      shape: LN().chordShape(slots), bars: r.bars, progBars: slots.length ? slots[slots.length - 1].bar + 1 : 0,
      notes: r.notes.map((n, i) => Object.freeze(Object.assign({ i }, n))), errors: r.errors,
    }));
  }
  let ready = null;
  function all() { // 내장 라인 (처음 쓸 때 한 번)
    if (ready) return ready;
    ready = LIST.map((x) => {
      const p = PR().byId(x.prog);
      const level = PR().levelOf(p);
      const info = PR().levelInfo(level);
      return prepare(Object.assign({}, x, {
        prog: p.id, progName: p.name, level, levelName: info ? info.name : '',
        key: { pc: p.key.pc, mode: p.key.mode }, text: PR().textIn(p, p.key.pc),
      }));
    });
    return ready;
  }
  const inProg = (prog) => all().filter((x) => x.prog === prog);
  // 목록: [{ level, name, progs: [{ prog, name, lines }] }] — 레벨 차례, 레벨 안에서는 진행 차례 (라인이 있는 것만)
  function index() {
    const out = [];
    PR().LEVEL_LIST.forEach(([n, ids]) => {
      const progs = ids.map((id) => ({ prog: id, name: PR().byId(id).name, lines: inProg(id) })).filter((g) => g.lines.length);
      if (progs.length) out.push({ level: n, name: (PR().levelInfo(n) || {}).name || '', progs });
    });
    return out;
  }

  /* 곡이 이 라인의 진행인가: 진행 모양(근음·코드 종류·박)이 같은 것을 몇 반음 옮긴 것인지 (아니면 null).
   * 옮긴 만큼 라인을 가까운 쪽으로 옮긴다(−5~+6). 지판 밖으로 나가는 음이 생기면 옥타브째 옮긴다 */
  // 진행 모양 비교: 근음 간격 · 코드 종류 · 박이 같으면 몇 반음 옮긴 것인지 (아니면 null).
  // 으뜸 화음 계열(maj7 · 6 · 6/9 · maj9)은 같은 것으로 본다 (리듬 체인지의 B♭6 = 라인의 Cmaj7)
  const QFAM = { 6: 'maj7' };
  const fam = (q) => QFAM[q] || q;
  function shapeShift(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return null;
    const s = mod(b[0][0] - a[0][0], 12);
    return a.every((x, i) => mod(b[i][0] - x[0], 12) === s && fam(b[i][1]) === fam(x[1]) && b[i][2] === x[2]) ? s : null;
  }
  /* 곡 안에서 이 라인의 진행이 나오는 자리 (마디 처음에서 시작해 마디 끝에서 끝나는 것만)
   * slots: 곡 칸 [{ chord, beats, bar }] → [{ bar(시작 마디), bars, slot(시작 칸), semis }] */
  function findIn(lick, slots) {
    const out = [];
    const L = lick.shape.length;
    if (!L) return out;
    for (let j = 0; j + L <= slots.length; j++) {
      if (j > 0 && slots[j - 1].bar === slots[j].bar) continue;
      if (j + L < slots.length && slots[j + L].bar === slots[j + L - 1].bar) continue;
      const win = slots.slice(j, j + L);
      if (win[L - 1].bar - win[0].bar + 1 !== lick.progBars) continue;
      const semis = shapeShift(lick.shape, LN().chordShape(win));
      if (semis != null) out.push({ bar: win[0].bar, bars: lick.progBars, slot: j, semis });
    }
    return out;
  }
  function fit(lick, slots) {
    const semis = shapeShift(lick.shape, LN().chordShape(slots));
    if (semis == null) return null;
    if (!lick.notes.length) return { semis, shift: 0, notes: [] };
    const ms = lick.notes.map((n) => n.midi);
    const lo = Math.min(...ms);
    const hi = Math.max(...ms);
    let d = mod(semis, 12);
    if (d > 6) d -= 12;
    const ok = [d, d - 12, d + 12].filter((x) => lo + x >= LO && hi + x <= HI)
      .sort((a, b) => Math.abs(a) - Math.abs(b) || a - b); // 덜 옮기는 쪽, 같으면 아래로
    const shift = ok.length ? ok[0] : d;
    return { semis, shift, notes: lick.notes.map((n) => Object.assign({}, n, { midi: n.midi + shift })) };
  }

  // ---------- 박자 ----------
  // 박 안 16분 위치(0~3) → 박 안 시각(박 단위). 스윙이면 8분 뒷박(2)을 swing만큼 늦추고, 16분(1·3)은 그 사이 가운데
  const subTime = (sub, swing = 0.5) => (sub === 0 ? 0 : sub === 2 ? swing : sub === 1 ? swing / 2 : (1 + swing) / 2);
  // 마디 처음부터 16분 위치 p(넘어가도 된다) → 마디 처음부터 박 단위 시각
  const beatTime = (p, swing = 0.5) => { const b = Math.floor(p / 4); return b + subTime(p - b * 4, swing); };
  // 곡 처음부터 센 16분 위치에서 울리고 있는 음의 번호 (쉼표면 -1)
  function noteAt(notes, t16) {
    for (let i = notes.length - 1; i >= 0; i--) {
      const s = notes[i].bar * 16 + notes[i].at;
      if (s <= t16) return t16 < s + notes[i].len ? i : -1;
    }
    return -1;
  }

  // ---------- 쳐 본 바퀴 수 · 익숙해요 (이 브라우저에) ----------
  const STORE = 'chordtone-target/licks/v1';
  const progress = {
    _read() {
      try { const o = JSON.parse(root.localStorage.getItem(STORE) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
    },
    _write(o) { try { root.localStorage.setItem(STORE, JSON.stringify(o)); return true; } catch (e) { return false; } },
    get(id) {
      const x = this._read()[id];
      return { cycles: x && Number.isInteger(x.cycles) && x.cycles > 0 ? x.cycles : 0, done: !!(x && x.done) };
    },
    addCycle(id) { const o = this._read(); const x = this.get(id); o[id] = { cycles: x.cycles + 1, done: x.done }; this._write(o); return x.cycles + 1; },
    setDone(id, on) { const o = this._read(); const x = this.get(id); o[id] = { cycles: x.cycles, done: !!on }; this._write(o); },
    forget(id) { const o = this._read(); delete o[id]; this._write(o); },
    clear() { this._write({}); },
  };

  // ---------- 내 라인 (이 브라우저에) ----------
  //  [{ id: 'mine:…', name, memo, text(진행 글), key: { pc, mode }, notes(음 글), bpm, drum(드럼 패턴 id 또는 null), made }]
  const MINE = 'chordtone-target/licks/mine/v1';
  const okKey = (k) => !!k && Number.isInteger(k.pc) && k.pc >= 0 && k.pc < 12 && (k.mode === 'major' || k.mode === 'minor');
  const okRaw = (x) => !!x && typeof x === 'object' && typeof x.id === 'string' && x.id.startsWith('mine:') && typeof x.name === 'string'
    && typeof x.text === 'string' && okKey(x.key) && typeof x.notes === 'string';
  let mineCache = { raw: null, list: [] };
  const mine = {
    _raw() {
      try { const a = JSON.parse(root.localStorage.getItem(MINE) || '[]'); return Array.isArray(a) ? a.filter(okRaw) : []; } catch (e) { return []; }
    },
    _put(a) { try { root.localStorage.setItem(MINE, JSON.stringify(a)); return true; } catch (e) { return false; } },
    // 읽을 수 있는 것만 (진행이 읽히고, 음 글에 틀린 데가 없고, 마디 수가 진행과 같은 것)
    list() {
      let raw = null;
      try { raw = root.localStorage.getItem(MINE); } catch (e) { raw = null; }
      if (raw === mineCache.raw) return mineCache.list;
      const list = this._raw().map((x) => {
        try {
          return prepare({
            id: x.id, mine: true, name: x.name || '내 라인', memo: typeof x.memo === 'string' ? x.memo : '', text: x.text, key: { pc: x.key.pc, mode: x.key.mode },
            bpm: Number.isFinite(x.bpm) ? Math.max(40, Math.min(240, Math.round(x.bpm))) : 90, drum: typeof x.drum === 'string' ? x.drum : null,
            made: Number(x.made) || 0, progName: '내 라인', level: 0, levelName: '', notesText: x.notes,
            notes: x.notes,
          });
        } catch (e) { return null; }
      }).filter((l) => l && !l.errors.length && l.progBars > 0 && l.bars === l.progBars);
      mineCache = { raw, list };
      return list;
    },
    get(id) { return this.list().find((x) => x.id === id) || null; },
    // 새로 넣거나(id 없이) 고친다. 돌려주는 값: id (저장 못 하면 null)
    save(x) {
      const r = parseNotes(x.notes);
      const slots = TH().parseProgression(x.text).slots;
      if (r.errors.length || !slots.length || r.bars !== slots[slots.length - 1].bar + 1 || !okKey(x.key)) return null;
      const a = this._raw();
      const id = x.id && a.some((y) => y.id === x.id) ? x.id : `mine:${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
      const item = {
        id, name: String(x.name || '').trim().slice(0, 60) || '내 라인', memo: String(x.memo || '').slice(0, 400), text: x.text,
        key: { pc: x.key.pc, mode: x.key.mode }, notes: x.notes, bpm: Number.isFinite(x.bpm) ? Math.round(x.bpm) : 90,
        drum: typeof x.drum === 'string' ? x.drum : null, made: Date.now(),
      };
      const i = a.findIndex((y) => y.id === id);
      if (i >= 0) a[i] = item; else a.push(item);
      return this._put(a) ? id : null;
    },
    remove(id) { const a = this._raw(); const b = a.filter((y) => y.id !== id); if (b.length === a.length) return false; progress.forget(id); return this._put(b); },
  };
  const get = (id) => all().find((x) => x.id === id) || (typeof id === 'string' && id.startsWith('mine:') ? mine.get(id) : null);

  TT.licks = {
    LO, HI, all, get, inProg, index, parseNotes, midiOfName, nameOf, shiftText, seq, eventsOf, textOf, fit, shapeShift, findIn, subTime, beatTime, noteAt,
    progress, mine, STORE, MINE,
  };
})(typeof window !== 'undefined' ? window : globalThis);
