/*
 * presets.js — 내장 코드 진행 라이브러리
 *  - 연습용(같은 움직임을 끝없이 돌리는 진행)과 음악용(곡 형식)으로 나눈다
 *  - 진행마다 기본 키의 글로 적어 두고, 다른 키는 theory.transposeText로 옮긴다 (키의 장·단조는 진행이 정한다)
 *  - 곡을 그대로 옮기지 않고 흔한 형식·움직임을 일반형으로 적었다
 *  - 태그: 레벨(1~9) · 장르 · 리듬. 고르는 창에서 레벨별로 보여 주고 태그로 거른다 (잠그지 않는다)
 *    레벨은 진행마다 정해 둔 값(LEVEL_OF), 장르는 묶음(블루스·재즈·팝…)과 드럼, 리듬은 드럼 패턴에서 온다
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const TH = () => TT.theory;

  const CATS = Object.freeze([
    { id: 'practice', name: '연습용', desc: '같은 움직임을 끝없이 돌려서 타겟을 고르고 잇는 감각을 기르는 진행' },
    { id: 'music', name: '음악용', desc: '블루스·재즈·보사노바·팝처럼 실제 곡에서 쓰는 형식' },
  ]);

  const GROUPS = Object.freeze([
    { id: 'diatonic-major', tags: '다이아토닉 순환 사이클 diatonic cycle', cat: 'practice', name: '다이아토닉 순환 · 메이저', desc: '키 안의 7코드를 같은 간격으로 돌아요. 한 바퀴(7마디)에 키 안 코드를 모두 한 번씩 만나요. 2도 위로 가는 것과 7도 아래로 가는 것은 같은 움직임이라, 여섯 가지 간격이면 모든 경우를 다 돌아요.' },
    { id: 'diatonic-minor', tags: '다이아토닉 순환 사이클 마이너 minor cycle', cat: 'practice', name: '다이아토닉 순환 · 마이너', desc: '마이너 키(자연단음계 + V7)의 7코드를 같은 간격으로 돌아요.' },
    { id: 'two-five', tags: '투파이브 투 파이브 251 2-5-1 2-5 25 ii-v-i iiv', cat: 'practice', name: 'ii–V 연습', desc: 'ii의 7도가 V의 3도로 반음 내려가고, ii의 3도가 V의 7도로 그대로 남는 연결을 여러 키와 모양으로 익혀요.' },
    { id: 'dominant', tags: '도미넌트 세컨더리 사이클 dominant secondary', cat: 'practice', name: '도미넌트 이어가기', desc: '도미넌트 7코드만, 또는 세컨더리 도미넌트를 이어서 3도·♭7도가 반음씩 움직이는 걸 익혀요.' },
    { id: 'turnaround', tags: '턴어라운드 1625 1-6-2-5 3625 turnaround', cat: 'practice', name: '턴어라운드', desc: '곡 끝에서 처음으로 돌아가는 짧은 진행들. 두 마디 안에 코드가 여럿 지나가요.' },
    { id: 'color', tags: '콜트레인 자이언트 장3도 리디안 클리셰 coltrane lydian cliche', cat: 'practice', name: '키 밖으로 · 색깔', desc: '장3도 순환, 리디안, 라인 클리셰처럼 다이아토닉을 벗어나는 연습용 진행.' },
    { id: 'vamp', tags: '뱀프 원코드 모달 vamp modal dorian', cat: 'practice', name: '뱀프 (코드 한두 개)', desc: '코드가 거의 안 바뀌어서 지판 전체에서 3도·7도 자리를 찾는 데 집중해요.' },
    { id: 'blues', tags: '블루스 blues 12마디', cat: 'music', name: '블루스', desc: '12마디 블루스 여러 모양.' },
    { id: 'jazz', tags: '리듬체인지 리듬 체인지 스탠더드 rhythm standard aaba', cat: 'music', name: '재즈 형식', desc: '32마디 AABA, 리듬 체인지, 마이너 형식.' },
    { id: 'latin-ballad', tags: '보사노바 보사 bossa 발라드 ballad', cat: 'music', name: '보사노바 · 발라드', desc: '느리거나 스트레이트한 느낌의 진행.' },
    { id: 'pop', tags: '팝 록 pop rock 4536 1564 6415 1645 캐논 canon', cat: 'music', name: '팝 · 록', desc: '3화음 중심의 팝·록 진행. 3화음은 7도가 없어서 3도가 타겟이에요.' },
  ]);

  /* 레벨: 진행 트랙의 차례. 기준은 코드가 얼마나 자주 바뀌나 · 키 안 코드뿐인가 · 키 밖 코드(세컨더리·대리·빌려 온 코드)가 있나 ·
   * 진행 중에 키가 바뀌나(C 키를 벗어나나) · 곡 형식이 긴가 */
  const LEVELS = Object.freeze([
    { n: 1, name: '코드 한두 개', desc: '코드가 거의 안 바뀌어요. 3·7도 자리를 찾는 데만 집중해요.' },
    { n: 2, name: '3화음 팝', desc: '3화음 4마디(키 안 코드, ♭VII 록). 7도가 없어서 3도가 타겟이에요.' },
    { n: 3, name: 'ii–V–I', desc: '가장 흔한 움직임. ii의 7도가 V의 3도로 반음 내려가요.' },
    { n: 4, name: '다이아토닉', desc: '키 안 4화음 7개를 여러 간격으로 돌아요.' },
    { n: 5, name: '마이너', desc: '마이너 키: iiø–V7–i. V7에서만 7도(이끎음)가 반음 올라가요.' },
    { n: 6, name: '세컨더리', desc: '키 밖 도미넌트가 잠깐 나와요(블루스 포함). 바뀐 음 하나씩을 찾아요.' },
    { n: 7, name: '키 밖으로', desc: '진행 중에 키가 바뀌어요(C 키를 벗어나요). 손 자리가 같이 옮겨 가요.' },
    { n: 8, name: '대리 · 색깔', desc: '트라이톤 대리, 빌려 온 코드, 장3도 순환, 라인 클리셰.' },
    { n: 9, name: '곡 형식', desc: '16~32마디 곡 형식을 처음부터 끝까지.' },
  ]);
  // 레벨마다 진행 (쉬운 것부터 차례대로). 모든 내장 진행이 꼭 한 번씩 있어야 한다 (테스트가 본다)
  const LEVEL_LIST = [
    [1, ['dom-vamp', 'ii-v-vamp']],
    [2, ['pop-1645', 'pop-1564', 'pop-6415', 'pop-canon', 'rock-mixo']], // rock-mixo: 2026-12-01 8 → 2 (3도 타겟이 모두 키 안 음)
    [3, ['ii-v-i', 'ii-v-i-short']],
    [4, ['i-vi-ii-v', 'pop-4536', 'diatonic-up4', 'diatonic-up2', 'diatonic-down2', 'diatonic-up3', 'diatonic-down3', 'diatonic-up5', 'diatonic-up4-fast']],
    [5, ['ii-v-i-minor', 'ii-v-i-minor-a', 'bossa-minor', 'minor-up4', 'minor-up2', 'minor-down2', 'minor-up3', 'minor-down3', 'minor-up5']],
    [6, ['blues-basic', 'turn-vi7', 'iii-vi-ii-v-i', 'bossa', 'secondary', 'ballad', 'turn-dim', 'jazz-blues', 'blues-minor']], // 기본 블루스가 맨 앞 (2026-12-01)
    [7, ['dorian-vamp', 'ii-v-whole-down', 'ii-v-12keys', 'ii-v-chain', 'ii-v-chromatic', 'ii-v-minor-chain', 'dom-cycle', 'dom-chromatic']],
    [8, ['ii-subv-i', 'turn-subv', 'backdoor', 'minor-turn', 'turn-maj7', 'cliche-major', 'cliche-minor', 'lydian', 'thirds-cycle', 'thirds-ii-v']],
    [9, ['aaba-standard', 'minor-16', 'blues-bird', 'rhythm-changes', 'drill-test']],
  ];
  const LEVEL_OF = {};
  const LEVEL_RANK = {};
  LEVEL_LIST.forEach(([n, ids]) => ids.forEach((id, i) => { LEVEL_OF[id] = n; LEVEL_RANK[id] = i; }));
  // 장르·리듬 태그 (이 차례대로 보인다). 리듬은 진행에 어울리는 드럼 패턴이 있을 때만
  const GENRES = Object.freeze([
    { id: 'practice', name: '연습' }, { id: 'pop', name: '팝·록' }, { id: 'blues', name: '블루스' },
    { id: 'jazz', name: '재즈' }, { id: 'bossa', name: '보사노바' }, { id: 'ballad', name: '발라드' },
  ]);
  const RHYTHMS = Object.freeze([
    { id: 'swing', name: '스윙' }, { id: 'shuffle', name: '셔플' }, { id: 'bossa', name: '보사노바' },
    { id: 'ballad', name: '브러시 발라드' }, { id: 'rock8', name: '록 8비트' }, { id: 'funk16', name: '펑크 16비트' },
  ]);

  const K = (pc, mode = 'major') => ({ pc, mode });
  const bars = (...rows) => rows.join(' ');
  // drum: 어울리는 드럼 패턴 id (drums.js)
  const ALL = Object.freeze([
    // ---------- 다이아토닉 순환 · 메이저 (C) ----------
    { id: 'diatonic-up2', group: 'diatonic-major', name: '2도씩 올라가기', key: K(0),
      text: '| Cmaj7 | Dm7 | Em7 | Fmaj7 | G7 | Am7 | Bm7b5 |',
      desc: 'I → ii → iii … 한 칸씩 올라가요. 코드가 바뀌어도 공통음이 거의 없어서 3도·7도가 계속 새 자리로 움직여요.' },
    { id: 'diatonic-down2', group: 'diatonic-major', name: '2도씩 내려가기 (7도 위로)', key: K(0),
      text: '| Cmaj7 | Bm7b5 | Am7 | G7 | Fmaj7 | Em7 | Dm7 |',
      desc: '한 칸씩 내려가요. 가이드톤도 스케일을 따라 한 칸씩 내려가는 라인을 만들기 좋아요.' },
    { id: 'diatonic-up3', group: 'diatonic-major', name: '3도씩 올라가기', key: K(0),
      text: '| Cmaj7 | Em7 | G7 | Bm7b5 | Dm7 | Fmaj7 | Am7 |',
      desc: '3도 위 코드와는 코드톤 3개가 같아요. 앞 코드의 3도·5도·7도가 다음 코드의 1도·3도·5도로 바뀌어 들려요.' },
    { id: 'diatonic-down3', group: 'diatonic-major', name: '3도씩 내려가기 (6도 위로)', key: K(0),
      text: '| Cmaj7 | Am7 | Fmaj7 | Dm7 | Bm7b5 | G7 | Em7 |',
      desc: '공통음이 많아서 같은 음을 그대로 두고 역할만 바꾸는 연습(1도 → 3도 → 5도)이 잘 돼요.' },
    { id: 'diatonic-up4', group: 'diatonic-major', name: '4도씩 올라가기 (5도 아래로)', key: K(0),
      text: '| Cmaj7 | Fmaj7 | Bm7b5 | Em7 | Am7 | Dm7 | G7 |',
      desc: '재즈에서 가장 흔한 움직임. 앞 코드의 7도가 반음·온음 내려가 다음 코드의 3도가 되고, 3도는 그대로 7도가 돼요.' },
    { id: 'diatonic-up4-fast', group: 'diatonic-major', name: '4도씩 올라가기 · 2박씩', key: K(0),
      text: '| Cmaj7 Fmaj7 | Bm7b5 Em7 | Am7 Dm7 | G7 Cmaj7 | Fmaj7 Bm7b5 | Em7 Am7 | Dm7 G7 |',
      desc: '같은 4도 순환을 2박씩. 7마디에 두 바퀴를 돌아서, 같은 코드가 강박과 약박에서 번갈아 나와요.' },
    { id: 'diatonic-up5', group: 'diatonic-major', name: '5도씩 올라가기 (4도 아래로)', key: K(0),
      text: '| Cmaj7 | G7 | Dm7 | Am7 | Em7 | Bm7b5 | Fmaj7 |',
      desc: '4도 순환을 거꾸로. 3도가 반음·온음 올라가 다음 코드의 7도가 되는, 익숙하지 않은 방향의 연결이에요.' },

    // ---------- 다이아토닉 순환 · 마이너 (C 마이너) ----------
    { id: 'minor-up2', group: 'diatonic-minor', name: '2도씩 올라가기', key: K(0, 'minor'),
      text: '| Cm7 | Dm7b5 | Ebmaj7 | Fm7 | G7 | Abmaj7 | Bb7 |',
      desc: 'i → iiø → ♭III … 마이너 키의 코드를 한 칸씩 올라가요. V7에서만 이끎음(B)이 나와요.' },
    { id: 'minor-down2', group: 'diatonic-minor', name: '2도씩 내려가기', key: K(0, 'minor'),
      text: '| Cm7 | Bb7 | Abmaj7 | G7 | Fm7 | Ebmaj7 | Dm7b5 |',
      desc: '한 칸씩 내려가요. ♭VI → V(A♭maj7 → G7)의 반음 하행이 마이너다운 색이에요.' },
    { id: 'minor-up3', group: 'diatonic-minor', name: '3도씩 올라가기', key: K(0, 'minor'),
      text: '| Cm7 | Ebmaj7 | G7 | Bb7 | Dm7b5 | Fm7 | Abmaj7 |',
      desc: '공통음이 많은 3도 위 움직임. Cm7과 E♭maj7은 코드톤 세 개가 같아요.' },
    { id: 'minor-down3', group: 'diatonic-minor', name: '3도씩 내려가기', key: K(0, 'minor'),
      text: '| Cm7 | Abmaj7 | Fm7 | Dm7b5 | Bb7 | G7 | Ebmaj7 |',
      desc: '같은 음을 두고 역할을 바꾸는 연습. A♭maj7의 3도 C가 Cm7의 근음이었던 음이에요.' },
    { id: 'minor-up4', group: 'diatonic-minor', name: '4도씩 올라가기 (5도 아래로)', key: K(0, 'minor'),
      text: '| Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 |',
      desc: '마이너 키의 4도 순환. 상대 장조의 ii–V–I(Fm7 B♭7 E♭maj7)과 마이너 ii–V–i(Dø G7 Cm7)이 한 바퀴에 다 들어 있어요.' },
    { id: 'minor-up5', group: 'diatonic-minor', name: '5도씩 올라가기 (4도 아래로)', key: K(0, 'minor'),
      text: '| Cm7 | G7 | Dm7b5 | Abmaj7 | Ebmaj7 | Bb7 | Fm7 |',
      desc: '4도 순환을 거꾸로 도는 마이너 버전.' },

    // ---------- ii–V 연습 (C) ----------
    { id: 'ii-v-i', group: 'two-five', name: 'ii–V–I (메이저)', key: K(0),
      text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |',
      desc: '가이드톤 연습의 기본. Dm7의 C(♭7)가 G7의 B(3)로 반음 내려가고, F(♭3)는 G7의 ♭7로 그대로 남아요.' },
    { id: 'ii-v-i-minor', group: 'two-five', name: 'ii–V–i (마이너)', key: K(0, 'minor'),
      text: '| Dm7b5 | G7 | Cm7 | Cm7 |',
      desc: 'Dø → G7은 F가 그대로(♭3 → ♭7), C가 B로 반음 내려가요. G7 → Cm7은 B → B♭, F → E♭으로 둘 다 내려가요 (메이저 I이었다면 B는 그대로 7도).' },
    // 12-11 사용자: "얘는 Am7으로 떨어지게끔 키만 바꿔서 저장하자". 위의 C 마이너 판은 휴지통의 학습 모드 라인이 써서 자료로만 남긴다 (REMOVED)
    { id: 'ii-v-i-minor-a', group: 'two-five', name: 'ii–V–i (마이너)', key: K(9, 'minor'),
      text: '| Bm7b5 | E7 | Am7 | Am7 |',
      desc: 'Bø → E7은 D가 그대로(♭3 → ♭7), A가 G♯로 반음 내려가요. E7 → Am7은 G♯ → G, D → C로 둘 다 내려가요 (메이저 I이었다면 G♯은 그대로 7도).' },
    { id: 'ii-v-i-short', group: 'two-five', name: 'ii–V–I · 두 마디', key: K(0),
      text: '| Dm7 G7 | Cmaj7 |',
      desc: 'ii–V를 한 마디에(2박씩). 짧게 반복해서 연결을 빠르게 몸에 익혀요.' },
    { id: 'ii-v-12keys', group: 'two-five', name: 'ii–V–I 12키 (4도씩)', key: K(0),
      text: bars('| Dm7 G7 | Cmaj7 | Gm7 C7 | Fmaj7 | Cm7 F7 | Bbmaj7 | Fm7 Bb7 | Ebmaj7 |',
        'Bbm7 Eb7 | Abmaj7 | Ebm7 Ab7 | Dbmaj7 | Abm7 Db7 | Gbmaj7 | C#m7 F#7 | Bmaj7 |',
        'F#m7 B7 | Emaj7 | Bm7 E7 | Amaj7 | Em7 A7 | Dmaj7 | Am7 D7 | Gmaj7 |'),
      desc: 'ii–V(한 마디) → I(한 마디)를 4도씩 옮겨 12키를 다 돌아요. 24마디.' },
    { id: 'ii-v-whole-down', group: 'two-five', name: 'ii–V–I 온음씩 내려가기', key: K(0),
      text: '| Dm7 G7 | Cmaj7 | Cm7 F7 | Bbmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Gbmaj7 | F#m7 B7 | Emaj7 | Em7 A7 | Dmaj7 |',
      desc: 'I이 다음 키의 ii로 바뀌어요(Cmaj7 → Cm7). 같은 근음에서 3도·7도만 반음 내리는 연결이 핵심이에요.' },
    { id: 'ii-v-chain', group: 'two-five', name: '이어지는 ii–V (온음씩 내려가기)', key: K(0),
      text: '| Em7 A7 | Dm7 G7 | Cm7 F7 | Bbm7 Eb7 | Abm7 Db7 | F#m7 B7 |',
      desc: 'I 없이 ii–V만 이어 가요. V7의 3도가 다음 ii의 7도로 반음 내려가요.' },
    { id: 'ii-v-chromatic', group: 'two-five', name: '반음씩 내려가는 ii–V', key: K(0),
      text: '| Em7 A7 | Ebm7 Ab7 | Dm7 G7 | Cmaj7 |',
      desc: 'ii–V가 반음씩 미끄러져 내려와 I에 닿아요. 가이드톤은 그대로 있거나 반음씩 내려가요.' },
    { id: 'ii-v-minor-chain', group: 'two-five', name: '마이너 ii–V 온음씩 내려가기', key: K(0),
      text: '| Em7b5 A7 | Dm7b5 G7 | Cm7b5 F7 | Bbm7b5 Eb7 | Abm7b5 Db7 | F#m7b5 B7 |',
      desc: 'm7♭5 → 7만 이어 가요. 3·7도가 움직이는 길은 m7 ii–V와 같아요(G → G, D → C♯). 다른 건 m7♭5의 ♭5(B♭)가 다음 V7의 ♭9와 같은 음이라 어두운 색이 이어진다는 것.' },
    { id: 'ii-subv-i', group: 'two-five', name: 'ii–♭II7–I (트라이톤 대리)', key: K(0),
      text: '| Dm7 | Db7 | Cmaj7 | Cmaj7 |',
      desc: 'G7 대신 D♭7. 가이드톤(F·C♭)이 G7의 가이드톤(B·F)과 같은 소리라 같은 자리로 착지해요.' },

    // ---------- 도미넌트 이어가기 (C) ----------
    { id: 'dom-cycle', group: 'dominant', name: '도미넌트 4도 순환 (12개)', key: K(0),
      text: '| E7 | A7 | D7 | G7 | C7 | F7 | Bb7 | Eb7 | Ab7 | Db7 | F#7 | B7 |',
      desc: '도미넌트만 4도씩. 3도가 반음 내려가 다음 코드의 ♭7도가 되고, ♭7도가 반음 내려가 3도가 돼요.' },
    { id: 'dom-chromatic', group: 'dominant', name: '반음씩 내려가는 도미넌트', key: K(0),
      text: '| A7 | Ab7 | G7 | F#7 | F7 | E7 | Eb7 | D7 | Db7 | C7 | B7 | Bb7 |',
      desc: '트라이톤 대리가 이어지는 것과 같은 소리. 3도·♭7도가 둘 다 반음씩 미끄러져요.' },
    { id: 'secondary', group: 'dominant', name: '세컨더리 도미넌트 이어가기', key: K(0),
      text: '| Cmaj7 | A7 | Dm7 | B7 | Em7 | C7 | Fmaj7 | D7 | G7 | E7 | Am7 | G7 |',
      desc: '키 안 코드 앞마다 그 코드의 V7. V7의 ♭7은 반음·온음 내려 다음 코드의 3도가 되고, V7의 3도는 다음 코드가 maj7이면 그대로 7도, m7·7이면 반음 내려 ♭7이 돼요.' },

    // ---------- 턴어라운드 (C) ----------
    // 연습 탭 시험용 (2026-12-08, 사용자: "테스트하기 좋은 곡 하나만 … 음악적이진 않아도 되는데 경우의 수 다양한 거"): docs/test-song.md
    { id: 'drill-test', tags: '테스트 test 시험 경우 모음', group: 'turnaround', name: '연습 테스트 곡 (경우 모음 28마디)', key: K(0),
      text: '| Dm7 | G7 | Cmaj7 | Cmaj7 | Cmaj7 A7 | Dm7 G7 | Gm7 C7 | Fmaj7 | Fm7 Bb7 | Cmaj7 | Bm7b5 E7 | Am7 | Em7 A7 Dm7 G7 | Dm7 G7 Db7 | Cmaj7 | Cmaj7 | C | Am | F | G | Cmaj7 C#dim7 | Dm7 D#dim7 | Em7 A7b9 | Dm7 G7sus4 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 | Dm7 G7 |',
      desc: '음악적이지는 않아요. 연습 탭을 시험하려고 여러 경우를 한 곡에 모았어요: ii–V–I, 반 마디 · 한 박 코드, 한 마디에 코드 셋, 세컨더리 도미넌트, 릴레이티드 ii–V, 빌려 온 코드, 마이너 ii–V, 트라이톤 대리, 3화음, 지나가는 디미니시드, ♭9 · sus4, 그리고 E♭으로 가는 전조.' },
    { id: 'i-vi-ii-v', group: 'turnaround', name: 'I–vi–ii–V', key: K(0),
      text: '| Cmaj7 | Am7 | Dm7 | G7 |',
      desc: '가장 흔한 턴어라운드. I에서 vi로 3도 내려간 다음, vi–ii–V–I은 4도씩(5도 아래로) 이어져요.' },
    { id: 'iii-vi-ii-v-i', group: 'turnaround', name: 'iii–VI7–ii–V–I (2박씩)', key: K(0),
      text: '| Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |',
      desc: '2박마다 바뀌는 4도 순환. 코드가 바뀔 때마다 3도는 다음 코드의 7도로(그대로 또는 반음 아래), 7도는 다음 코드의 3도로(반음·온음 아래) 자리를 바꿔요.' },
    { id: 'turn-vi7', group: 'turnaround', name: 'I–VI7–ii–V (2박씩)', key: K(0),
      text: '| Cmaj7 A7 | Dm7 G7 |',
      desc: '두 마디 턴어라운드. 곡 끝 두 마디에 가장 자주 나와요.' },
    { id: 'turn-subv', group: 'turnaround', name: '트라이톤 대리 턴어라운드', key: K(0),
      text: '| Cmaj7 Eb7 | Dm7 Db7 |',
      desc: 'VI7 대신 ♭III7, V7 대신 ♭II7. E♭부터 베이스가 반음씩 내려가요(E♭ → D → D♭ → C).' },
    { id: 'turn-maj7', group: 'turnaround', name: 'I–♭III–♭VI–♭II (maj7)', key: K(0),
      text: '| Cmaj7 Ebmaj7 | Abmaj7 Dbmaj7 |',
      desc: 'maj7 코드만 이어 키 밖으로 나갔다가 반음 위에서 I로 돌아와요.' },
    { id: 'turn-dim', group: 'turnaround', name: '경과 디미니시', key: K(0),
      text: '| Cmaj7 C#dim7 | Dm7 D#dim7 | Em7 A7 | Dm7 G7 |',
      desc: '키 코드 사이를 디미니시로 반음씩 이어요. C♯°7의 C♯·E가 Dm7의 D·F로 반음 올라가요.' },
    { id: 'backdoor', group: 'turnaround', name: '백도어 (iv–♭VII7–I)', key: K(0),
      text: '| Fm7 | Bb7 | Cmaj7 | Cmaj7 |',
      desc: 'V7 대신 빌려온 ♭VII7(B♭7)로 I에 들어가요. B♭7의 3·7도(D·A♭)가 Cmaj7의 E·B로 올라가며 착지해요 — G7에서 내려오는 길과 반대 방향.' },
    { id: 'minor-turn', group: 'turnaround', name: '마이너 턴어라운드 (i–♭VI7–iiø–V7)', key: K(0, 'minor'),
      text: '| Cm7 Ab7 | Dm7b5 G7 |',
      desc: '마이너 키 두 마디 턴어라운드. A♭7의 G♭(♭7)이 Dø의 F로 반음 내려가요.' },

    // ---------- 키 밖으로 · 색깔 (C) ----------
    { id: 'thirds-cycle', group: 'color', name: '장3도 순환 (I–♭III7–♭VI–VII7–III–V7)', key: K(0),
      text: '| Cmaj7 Eb7 | Abmaj7 B7 | Emaj7 G7 | Cmaj7 |',
      desc: '키가 장3도씩 움직여요(C → A♭ → E). 짧게 지나가는 키마다 가이드톤 자리가 크게 바뀌어요.' },
    { id: 'thirds-ii-v', group: 'color', name: '장3도씩 올라가는 ii–V–I', key: K(0),
      text: '| Dm7 G7 | Cmaj7 | F#m7 B7 | Emaj7 | Bbm7 Eb7 | Abmaj7 |',
      desc: 'ii–V–I을 C → E → A♭으로 옮겨요. 키가 바뀔 때 가까운 타겟을 찾는 연습이에요.' },
    { id: 'lydian', group: 'color', name: '리디안 평행이동', key: K(0),
      text: '| Cmaj7(#11) | % | Bbmaj7(#11) | % | Abmaj7(#11) | % | Bbmaj7(#11) | % |',
      desc: '같은 maj7(♯11) 모양을 온음씩 옮겨요. 코드마다 ♯11이 섞인 스케일이 지판에 보여요.' },
    { id: 'cliche-minor', group: 'color', name: '마이너 라인 클리셰', key: K(0, 'minor'),
      text: '| Cm | CmMaj7 | Cm7 | Cm6 | Dm7b5 | G7 | Cm | G7 |',
      desc: '근음은 그대로, 위 음이 C → B → B♭ → A로 반음씩 내려가요. 그 움직이는 음이 타겟이에요.' },
    { id: 'cliche-major', group: 'color', name: '메이저 라인 클리셰', key: K(0),
      text: '| C | Caug | C6 | C7 | Fmaj7 | Fm6 | C | G7 |',
      desc: '5도가 G → G♯ → A → B♭으로 반음씩 올라가요. Fm6의 A♭은 빌려온 음이에요.' },

    // ---------- 뱀프 ----------
    { id: 'ii-v-vamp', group: 'vamp', name: 'ii–V 뱀프', key: K(0),
      text: '| Dm7 | G7 |',
      desc: '두 코드만 왔다 갔다. 가이드톤 두 쌍(F·C ↔ F·B)의 연결을 지판 곳곳에서 찾아요.' },
    { id: 'dom-vamp', group: 'vamp', name: '도미넌트 원코드', key: K(0),
      text: '| C7 | % |',
      desc: '코드 하나(C7)로 지판 전체의 3도(E)·♭7도(B♭) 자리를 익혀요.' },
    { id: 'dorian-vamp', group: 'vamp', name: '도리안 뱀프 (반음 위로 옮기기)', key: K(0),
      text: '| Dm7 | % | % | % | % | % | % | % | Ebm7 | % | % | % | Dm7 | % | % | % |',
      desc: 'Dm7 여덟 마디 → E♭m7 네 마디 → Dm7 네 마디. 반음 위로 옮겨 갈 때 가이드톤도 함께 반음 올라가요.' },

    // ---------- 블루스 ----------
    { id: 'blues-basic', group: 'blues', name: '기본 블루스 12마디', key: K(5), drum: 'shuffle',
      text: '| F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | F7 | C7 | Bb7 | F7 | C7 |',
      desc: 'I7·IV7·V7 세 코드. F7 → B♭7에서 E♭(♭7)이 D(3)로, A(3)가 A♭(♭7)으로 반음 내려가요.' },
    { id: 'jazz-blues', group: 'blues', name: '재즈 블루스 12마디', key: K(5), drum: 'swing',
      text: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |',
      desc: '블루스에 ii–V와 경과 디미니시, 턴어라운드를 넣은 재즈 블루스.' },
    { id: 'blues-minor', group: 'blues', name: '마이너 블루스', key: K(0, 'minor'), drum: 'swing',
      text: '| Cm7 | Cm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7 |',
      desc: '마이너 i–iv에 ♭VI7 → V7로 돌아오는 블루스.' },
    { id: 'blues-bird', group: 'blues', name: '버드 블루스', key: K(5), drum: 'swing',
      text: '| Fmaj7 | Em7b5 A7 | Dm7 G7 | Cm7 F7 | Bb7 | Bbm7 Eb7 | Am7 D7 | Abm7 Db7 | Gm7 | C7 | Fmaj7 D7 | Gm7 C7 |',
      desc: '이어지는 ii–V로 촘촘하게 바꾼 비밥 블루스. 2박마다 타겟이 바뀌어요.' },

    // ---------- 재즈 형식 ----------
    { id: 'rhythm-changes', group: 'jazz', name: '리듬 체인지 (AABA 32마디)', key: K(10), drum: 'swing',
      text: bars('| Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Bb6 G7 | Cm7 F7 |',
        'Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Cm7 F7 | Bb6 |',
        'D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7 |',
        'Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Ab7 | Cm7 F7 | Bb6 |'),
      desc: 'A는 I–VI–ii–V가 빠르게 돌고, B(브리지)는 도미넌트가 두 마디씩 4도로 이어져요. 6화음은 6도가 7도 자리 타겟이에요.' },
    { id: 'aaba-standard', group: 'jazz', name: '32마디 AABA (I–vi–ii–V 중심)', key: K(0), drum: 'swing',
      text: bars('| Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 A7 | Dm7 G7 |',
        'Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |',
        'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |',
        'Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 |'),
      desc: '스탠더드에서 흔한 형식. 브리지에서 IV로 가는 ii–V(Gm7 C7)와 II7(D7)이 나와요.' },
    { id: 'minor-16', group: 'jazz', name: '마이너 16마디', key: K(9, 'minor'), drum: 'swing',
      text: '| Am7 | Am7 | Dm7 | Dm7 | Bm7b5 | E7 | Am7 | A7 | Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 | E7 |',
      desc: 'i–iv와 마이너 ii–V–i, 가운데에 상대 장조(G7 → Cmaj7)로 다녀오는 형식.' },

    // ---------- 보사노바 · 발라드 ----------
    { id: 'bossa', group: 'latin-ballad', name: '보사노바풍 (I–II7–ii–V)', key: K(0), drum: 'bossa',
      text: '| Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Em7 A7 | Dm7 G7 |',
      desc: 'I에서 II7(D7)로 올라가 F♯이 나오고, ii에서 다시 F로 내려와요. 스트레이트 8분으로.' },
    { id: 'bossa-minor', group: 'latin-ballad', name: '보사노바풍 마이너 (i–iv–iiø–V)', key: K(9, 'minor'), drum: 'bossa',
      text: '| Am7 | Am7 | Dm7 | Dm7 | Bm7b5 | E7 | Am7 | Bm7b5 E7 |',
      desc: '마이너 i–iv와 ii–V. E7의 G♯(3)은 Am7의 G(♭7)로, D(♭7)는 C(♭3)로 내려가요.' },
    { id: 'ballad', group: 'latin-ballad', name: '발라드풍 8마디', key: K(0), drum: 'ballad',
      text: '| Cmaj7 | Bm7b5 E7 | Am7 D7 | Dm7 G7 | Em7 A7 | Dm7 G7 | Cmaj7 A7 | Dm7 G7 |',
      desc: '느린 템포로 2박마다 바뀌는 ii–V를 따라가요. 타겟을 길게 끌어 보세요.' },

    // ---------- 팝 · 록 ----------
    { id: 'pop-1564', group: 'pop', name: 'I–V–vi–IV', key: K(0), drum: 'rock8',
      text: '| C | G | Am | F |', desc: '가장 흔한 팝 진행.' },
    { id: 'pop-6415', group: 'pop', name: 'vi–IV–I–V', key: K(0), drum: 'rock8',
      text: '| Am | F | C | G |', desc: '같은 네 코드를 vi부터. 마이너로 시작해서 다른 느낌이에요.' },
    { id: 'pop-1645', group: 'pop', name: 'I–vi–IV–V (50년대)', key: K(0), drum: 'rock8',
      text: '| C | Am | F | G |', desc: '올드 팝·두왑 진행.' },
    { id: 'pop-canon', group: 'pop', name: '캐논 진행 (2박씩)', key: K(0), drum: 'rock8',
      text: '| C G/B | Am Em/G | F C/E | F G |', desc: '베이스가 C B A G F E로 한 칸씩 내려가는 진행을 2박씩. 자리바꿈(G/B)은 베이스만 다르고 타겟은 같아요.' },
    { id: 'pop-4536', group: 'pop', name: 'IV–V–iii–vi (4536)', key: K(0), drum: 'rock8',
      text: '| Fmaj7 | G7 | Em7 | Am7 |', desc: '케이팝·제이팝에서 자주 쓰는 진행. 4화음으로 적었어요.' },
    { id: 'rock-mixo', group: 'pop', name: 'I–♭VII–IV (믹솔리디안 록)', key: K(0), drum: 'rock8',
      text: '| C | Bb | F | C |', desc: '빌려온 ♭VII(B♭)로 록 느낌. B♭ 코드의 3도 D가 타겟이에요.' },
  ]);

  /* 곡 고르기 · 찾기 · 진행 편집에서 뺀 진행 (12-11, 사용자와 하나씩 보며 정함).
   *  사용자: "웬만한 막 12키 이런거 싹 지워도 될것같아" · "숨기지말고 빼버려" · "온음씩 내려가기 이런거 싹갖다버리자".
   *  휴지통의 학습 모드 라인과 테스트가 이 진행을 써서, 자료는 byId로만 남긴다 (사용자가 학습 모드 삭제를 생각 중: 지우게 되면 여기 것도 같이 지운다) */
  const REMOVED = new Set([
    'diatonic-up2', 'diatonic-down2', 'diatonic-up3', 'diatonic-down3', 'diatonic-up4', 'diatonic-up4-fast', 'diatonic-up5',
    'minor-up2', 'minor-down2', 'minor-up3', 'minor-down3', 'minor-up4', 'minor-up5',
    'dom-cycle', 'dom-chromatic', 'drill-test',
    'ii-v-12keys', 'ii-v-whole-down', 'ii-v-chain', 'ii-v-minor-chain',
    'ii-v-i-minor', // A 마이너 판(ii-v-i-minor-a)으로 바꿨다
  ]);
  const LIST = Object.freeze(ALL.filter((p) => !REMOVED.has(p.id)));
  const byId = (id) => ALL.find((p) => p.id === id) || null;
  const groupOf = (p) => GROUPS.find((g) => g.id === p.group);
  const catOf = (p) => groupOf(p).cat;
  const inCat = (cat) => LIST.filter((p) => catOf(p) === cat);

  // ---------- 태그 ----------
  const levelOf = (p) => LEVEL_OF[p.id] || 0;
  const levelInfo = (n) => LEVELS.find((l) => l.n === n) || null;
  function genreOf(p) {
    const g = groupOf(p);
    if (g.cat === 'practice') return 'practice';
    if (g.id === 'latin-ballad') return p.drum === 'ballad' ? 'ballad' : 'bossa';
    return g.id; // blues · jazz · pop
  }
  // 태그 묶음 차례: 레벨 → 장르 → 리듬. 묶음 안에서는 values 차례
  const TAG_GROUPS = Object.freeze([
    { id: 'level', name: '레벨', values: LEVELS.map((l) => ({ id: String(l.n), name: `${l.n} ${l.name}` })) },
    { id: 'genre', name: '장르', values: GENRES },
    { id: 'rhythm', name: '리듬', values: RHYTHMS },
  ]);
  // 진행의 태그 [{ group, id, name }] (묶음 차례대로)
  function tagsOf(p) {
    const out = [];
    const lv = levelInfo(levelOf(p));
    if (lv) out.push({ group: 'level', id: String(lv.n), name: `레벨 ${lv.n} ${lv.name}` });
    const g = GENRES.find((x) => x.id === genreOf(p));
    if (g) out.push({ group: 'genre', id: g.id, name: g.name });
    const r = RHYTHMS.find((x) => x.id === p.drum);
    if (r) out.push({ group: 'rhythm', id: r.id, name: r.name });
    return out;
  }
  // 거르기: { level: '3', genre: 'jazz', rhythm: null } — 묶음마다 하나, 비어 있으면 거르지 않는다
  const matches = (p, filter = {}) => Object.keys(filter).every((k) => !filter[k] || tagsOf(p).some((t) => t.group === k && t.id === String(filter[k])));
  // 레벨 차례 (레벨 안에서는 LEVEL_LIST에 적은 차례: 쉬운 것부터)
  const rankOf = (p) => (p.id in LEVEL_RANK ? LEVEL_RANK[p.id] : 99);
  const byLevel = () => LIST.slice().sort((a, b) => levelOf(a) - levelOf(b) || rankOf(a) - rankOf(b));
  // 실제로 쓰인 태그만 (빈 태그는 단추를 만들지 않는다)
  const usedTags = (group) => {
    const ids = new Set(LIST.flatMap((p) => tagsOf(p).filter((t) => t.group === group).map((t) => t.id)));
    return TAG_GROUPS.find((g) => g.id === group).values.filter((v) => ids.has(v.id));
  };
  // 진행의 장·단조는 진행이 정한다 (마이너 진행을 메이저 키로 옮기지 않는다)
  const keyOf = (p, pc) => ({ pc: TH().mod(pc == null ? p.key.pc : pc, 12), mode: p.key.mode });

  /* 옮긴 진행의 이름 맞추기: 조옮김은 코드를 하나씩 키 기준으로 이름 짓기 때문에, 키를 여러 번 바꾸는 진행
   * (12키 ii–V–I 등)에서는 C♯m7 G♭7 | Bmaj7 처럼 이웃끼리 글자가 어긋날 수 있다.
   * 풀리는 방향대로 글자 간격을 맞춘다: 5도 아래로 가면 4글자(D♭7 → G♭), 반음 아래로 가면 1글자(D♭7 → C), 반음 위로 가면 6글자(C♯°7 → D).
   * 코드마다 지금 이름과 반대쪽 이름(G♭7 ↔ F♯7) 둘 중에서, 어긋난 이웃이 가장 적고 그다음으로 바꾼 코드가 가장 적은
   * 조합을 고른다 (진행은 끝에서 처음으로 이어지니 고리로 본다). 12 도미넌트 순환처럼 어딘가에서 이름이
   * 한 번 바뀌어야 하는 진행은 어긋남이 줄지 않으니 그대로 둔다. C♭·F♭·E♯·B♯ 근음은 쓰지 않는다 */
  const AWKWARD = new Set(['Cb', 'Fb', 'E#', 'B#']);
  function edgeBad(a, b) {
    const T = TH();
    const d = T.mod(a.rootPc - b.rootPc, 12);
    // 반음 위로 풀리는 건 이끎음 코드(C♯°7 → Dm7)만: 그 근음이 다음 근음의 이끎음이라 한 글자 아래로 적는다.
    // 그 밖의 반음 위 움직임(재즈 블루스 F7 → F♯°7)은 글자를 맞출 까닭이 없다 (맞추면 G♭°7이 됐다)
    const shift = d === 7 ? 4 : d === 1 ? 1 : d === 11 && ['dim7', 'dim', 'm7b5'].includes(a.quality) ? 6 : null;
    if (shift == null) return false;
    // 맞는 글자로 적으면 C♭·F♭·E♯·B♯이나 겹변화표가 되는 곳(G♭ 키의 IV = C♭, E 키 F♯m7 앞의 E♯°7)은 따지지 않는다
    const letter = T.LETTERS[T.mod(T.LETTERS.indexOf(b.root.letter) + shift, 7)];
    const acc = T.mod(a.rootPc - T.LETTER_PC[letter] + 6, 12) - 6;
    if (Math.abs(acc) > 1 || AWKWARD.has(T.spellText({ letter, acc }, false))) return false;
    return a.root.letter !== letter;
  }
  function otherName(chord) {
    const T = TH();
    const r = chord.root;
    if (!r.acc) return null;
    const letter = T.LETTERS[T.mod(T.LETTERS.indexOf(r.letter) + (r.acc > 0 ? 1 : -1), 7)];
    const acc = T.mod(chord.rootPc - T.LETTER_PC[letter] + 6, 12) - 6;
    if (Math.abs(acc) > 1 || AWKWARD.has(T.spellText({ letter, acc }, false))) return null;
    return T.makeChord({ letter, acc }, chord.quality, { tail: chord.tail, bass: chord.bass });
  }
  function respell(text) {
    const r = TH().parseProgression(text);
    if (r.errors.length) return text;
    const s = r.slots;
    const n = s.length;
    if (n < 2) return text;
    const opts = s.map((x) => [x.chord].concat(otherName(x.chord) || []));
    const MISS = 10; // 어긋난 이웃 하나 (바꾼 코드 하나는 1, 어색한 코드톤 이름(F♭·C♭·E♯·B♯) 하나는 2)
    const odd = (ch) => ch.tones.filter((t) => AWKWARD.has(TH().spellText(t.spell, false))).length * 2;
    const edge = (a, b) => (edgeBad(a, b) ? MISS : 0);
    let best = null;
    // 첫 코드의 이름을 정해 두고 앞에서부터 고른다 (마지막 → 첫 코드 이음까지 센다)
    opts[0].forEach((first, f) => {
      let cost = opts[0].map((ch, j) => (j === f ? f + odd(ch) : Infinity)); // 여기까지의 값: 이 코드의 이름마다 (바꾸면 +1)
      let from = opts[0].map(() => []);                           // 그 값을 낸 앞 코드들의 이름
      for (let i = 1; i < n; i++) {
        const nc = [];
        const nf = [];
        opts[i].forEach((ch, j) => {
          let bc = Infinity;
          let bk = 0;
          opts[i - 1].forEach((pv, k) => {
            const c = cost[k] + edge(pv, ch);
            if (c < bc) { bc = c; bk = k; }
          });
          nc.push(bc + j + odd(ch));
          nf.push(from[bk].concat(bk));
        });
        cost = nc;
        from = nf;
      }
      opts[n - 1].forEach((last, j) => {
        const total = cost[j] + edge(last, first);
        if (!best || total < best.total) best = { total, pick: from[j].concat(j) };
      });
    });
    best.pick.forEach((j, i) => { s[i].chord = opts[i][j]; });
    return TH().progressionText(s);
  }

  // pc 키로 옮긴 글 (읽은 그대로의 모양 '| Dm7 | G7 |'). 진행·키마다 한 번만 만든다
  const textCache = new Map();
  function textIn(p, pc) {
    const key = keyOf(p, pc);
    const ck = `${p.id}@${key.pc}`;
    if (!textCache.has(ck)) {
      const base = TH().progressionText(TH().parseProgression(p.text).slots);
      textCache.set(ck, key.pc === p.key.pc ? base : respell(TH().transposeText(base, p.key, key)));
    }
    return textCache.get(ck);
  }
  const barCount = (p) => TH().parseProgression(p.text).barCount;

  // 찾기: 이름·설명·묶음 이름·코드(기본 키 글)·장르·리듬에서. 띄어쓰기·대시·대소문자는 무시
  //  (레벨 이름은 빼고 찾는다: 고르기 창에서 레벨을 뺐다, 2026-12-03)
  const fold = (s) => String(s).toLowerCase().replace(/[\s–—\-·()]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#');
  function search(q) {
    const f = fold(q);
    if (!f) return LIST.slice();
    return LIST.filter((p) => [p.name, p.desc, groupOf(p).name, groupOf(p).tags || '', p.text, tagsOf(p).filter((t) => t.group !== 'level').map((t) => t.name).join(' ')].some((s) => fold(s).includes(f)));
  }

  TT.presets = {
    CATS, GROUPS, LIST, LEVELS, LEVEL_LIST, GENRES, RHYTHMS, TAG_GROUPS, byId, groupOf, catOf, inCat, keyOf, textIn, barCount, search, respell, edgeBad,
    levelOf, levelInfo, genreOf, tagsOf, matches, byLevel, usedTags,
  };
})(typeof window !== 'undefined' ? window : globalThis);
