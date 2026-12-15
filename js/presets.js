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
    // 스탠더드 (12-15 밤, 사용자: "야 그러면 내가 어텀리브스라는 노래 추천해줄게 … 뭔노래인지 테마부터 알려주면 더 좋고"):
    //  실제 곡의 코드 진행 (차트만. 멜로디는 저작권이 있어 저장소에 안 넣고 이 컴퓨터의 data/private/themes.js에만, tools/study/themes.py)
    { id: 'standards', tags: '스탠더드 standard 추천 추천곡 테마 리얼북 realbook 곡', cat: 'music', name: '스탠더드', desc: '실제 재즈 스탠더드의 코드 진행이에요. 리얼북 차트를 실제 녹음 MIDI의 베이스 · 멜로디로 맞춰 봤어요. 테마(멜로디)가 이 컴퓨터에 있으면 첫 바퀴는 잼 파트너가 테마를 쳐요.' },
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
    [4, ['i-vi-ii-v', 'pop-4536']],
    [5, ['ii-v-i-minor-a', 'bossa-minor']],
    [6, ['blues-basic', 'turn-vi7', 'iii-vi-ii-v-i', 'bossa', 'secondary', 'ballad', 'turn-dim', 'jazz-blues', 'blues-minor']], // 기본 블루스가 맨 앞 (2026-12-01)
    [7, ['dorian-vamp', 'ii-v-chromatic']],
    [8, ['ii-subv-i', 'turn-subv', 'backdoor', 'minor-turn', 'turn-maj7', 'cliche-major', 'cliche-minor', 'lydian', 'thirds-cycle', 'thirds-ii-v']],
    [9, ['aaba-standard', 'minor-16', 'blues-bird', 'rhythm-changes', 'blue-bossa', 'fly-me', 'autumn-leaves', 'misty', 'a-train', 'ipanema', 'all-the-things']], // 스탠더드는 곡 형식 (12-15 밤)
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
  /* 스탠더드 (group 'standards'): 실제 곡. 연습용 진행과 달리 곡 그대로의 형식 · 키 · 빠르기(bpm)이고, 고르는 창 · 추천 카드에 곡 소개가 붙는다.
   *  talk: 코드 진행 이야기, 도수로만 (사용자: "곡소개에 어째든 코드진행에 관한얘기를 꼭 넣고" → 12-15 밤 "곡 소개 도수버전으로 설명하는걸로만 바꿔주고") · story: 곡의 배경 ("나머지 사사로운 배경지식 … 호감쌓고 하기좋겠다")
   *  차트는 리얼북식으로 적고 00 INPUT의 MIDI(베이스 근음 · 멜로디)로 마디마다 맞춰 봤다 (docs/study.md '스탠더드'). Weimar(전문가가 적은 코드)에 있는 곡은 그것도 */
  const LIST = Object.freeze([
    // ---------- 스탠더드 ----------
    { id: 'autumn-leaves', group: 'standards', name: 'Autumn Leaves', key: K(7, 'minor'), drum: 'swing', bpm: 120, form: 'AABC 32마디',
      text: bars('| Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 |', 'Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 |',
        'Am7b5 | D7 | Gm6 | Gm6 | Cm7 | F7 | Bbmaj7 | Ebmaj7 |', 'Am7b5 | D7 | Gm7 Gb7 | Fm7 E7 | Ebmaj7 | Am7b5 D7 | Gm6 | Gm6 |'),
      desc: '단조 ii–V–i과 장조 ii–V–I이 번갈아 나오는 스윙 스탠더드 (고엽).',
      talk: 'A는 iv7 → ♭VII7 → ♭IIImaj7 → ♭VImaj7 → iiø7 → V7 → i으로 근음이 4도씩 올라가는 한 줄이에요. 앞의 iv7 ♭VII7 ♭IIImaj7은 나란한조(♭III)의 ii–V–I, 뒤의 iiø7 V7 i은 단조의 ii–V–i이라, 한 손 자리에서 장조 ii–V와 단조 ii–V를 번갈아 쳐 볼 수 있어요. 근음이 4도씩 가니까 가이드톤도 규칙대로 이어져요: 한 코드의 3도는 그대로 남아 다음 코드의 7도가 되고, 7도는 한 걸음 내려가 다음 코드의 3도가 돼요. 마지막 8마디의 v7 ♭V7 | iv7 ♭IV7은 반음씩 미끄러져 ♭VImaj7에 내려앉는 대리 코드예요.',
      story: '1945년 프랑스 노래 〈Les feuilles mortes(고엽)〉이에요. 조제프 코스마가 곡을, 시인 자크 프레베르가 가사를 썼고, 1947년 조니 머서가 영어 가사를 붙였어요. 캐넌볼 애덜리가 마일스 데이비스와 함께 낸 〈Somethin’ Else〉(1958)의 연주가 유명하고, 잼 세션에서 가장 먼저 꺼내는 곡 가운데 하나예요.' },
    // 시나트라 · 베이시 판(1964)의 4/4. 사용자가 저장해 둔 16마디 곡은 9마디부터 앞 8마디를 되풀이하고 있었다 (12-15 밤, MIDI 셋으로 맞춤)
    { id: 'fly-me', group: 'standards', name: 'Fly Me to the Moon', key: K(0), drum: 'swing', bpm: 120, form: 'ABAB 32마디',
      text: bars('| Am7 | Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 |', 'Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7 |',
        'Am7 | Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 |', 'Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7 |'),
      desc: '장조의 다이아토닉 코드 일곱 개를 4도씩 한 바퀴 도는 스윙 스탠더드 (시나트라 판).',
      talk: 'vi7에서 시작해 ii7 → V7 → Imaj7 → IVmaj7 → viiø7 → III7 → vi7까지, 키 안 코드 일곱 개를 근음 4도씩 한 바퀴 다 돌아요 (Autumn Leaves와 같은 뼈대예요). 둘째 8마디는 ii7 V7 다음에 iii7 VI7이 붙어 다시 ii7로 돌아가요: VI7은 ii7을 부르는 세컨더리 도미넌트(V7/ii)라 키 밖의 ♯1이 한 번 들려요. 8마디 끝의 VI7, 16마디의 viiø7 III7(단조 ii–V로 vi에)도 다음 코드를 부르는 자리라, 가이드톤이 반음씩 이어지는 게 잘 들려요.',
      story: '1954년 바트 하워드가 〈In Other Words〉라는 제목의 3/4박자 왈츠로 썼어요. 1964년 프랭크 시나트라가 카운트 베이시 악단과 퀸시 존스의 편곡으로 부른 4/4 스윙 판이 지금 우리가 아는 모습이에요. 애니메이션 〈신세기 에반게리온〉의 엔딩 곡으로도 유명해요.' },
    // Weimar(Konitz · Milt Jackson · Zoot Sims 솔로의 코드)에 맞춤: 30마디 D♭m7 한 마디 · 끝 마디 G7 C7 · 21마디 F♯m7
    { id: 'all-the-things', group: 'standards', name: 'All the Things You Are', key: K(8), drum: 'swing', bpm: 132, form: 'AABA 36마디',
      text: bars('| Fm7 | Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | G7 | Cmaj7 | Cmaj7 |', 'Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | D7 | Gmaj7 | Gmaj7 |',
        'Am7 | D7 | Gmaj7 | Gmaj7 | F#m7 | B7 | Emaj7 | C7#5 |', 'Fm7 | Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | Dbm7 | Cm7 | Bdim7 | Bbm7 | Eb7 | Abmaj7 | G7 C7 |'),
      desc: '키가 장3도 · 5도씩 옮겨 다니는 36마디. 비밥 연주자들이 아낀 곡이에요.',
      talk: '곡 안에서 키가 여러 번 바뀌어요: 처음 키 → 장3도 위 → 5도 위(처음 키의 V) → 그 장3도 위 → 다시 장3도 아래 → 처음 키. 그래도 하는 일은 늘 같아요: vi7 → ii7 → V7 → Imaj7 → IVmaj7로 근음이 4도씩 올라가다, V7–I로 장3도 위 새 키에 앉아요. 키가 바뀌는 자리마다 앞 코드의 음 하나가 그대로 남아 새 키의 가이드톤이 되는 게 이 곡의 맛이에요. 브리지는 새 키의 ii–V–I, 그 장3도 아래 키의 ii–V–I이고, 끝에서 그 키 Imaj7의 3도가 V7♯5의 ♯5, 다시 처음 키 vi7의 ♭3으로 이름만 바꿔 이어지는 곳이 유명해요. 마지막 A는 IVmaj7 → iv7(단조에서 빌려 옴) → iii7 → ♭iii°7 → ii7로 근음이 반음씩 내려와 V7 → I에 앉아요.',
      story: '제롬 컨이 곡을, 오스카 해머스타인 2세가 가사를 쓴 1939년 뮤지컬 〈Very Warm for May〉의 노래예요. 뮤지컬은 금방 막을 내렸지만 노래는 살아남아, 찰리 파커 · 디지 길레스피 같은 비밥 연주자들이 아끼는 잼 세션 곡이 됐어요.' },
    { id: 'a-train', group: 'standards', name: 'Take the A Train', key: K(0), drum: 'swing', bpm: 144, form: 'AABA 32마디',
      text: bars('| C6 | C6 | D7b5 | D7b5 | Dm7 | G7 | C6 | Dm7 G7 |', 'C6 | C6 | D7b5 | D7b5 | Dm7 | G7 | C6 | C6 |',
        'Fmaj7 | Fmaj7 | Fmaj7 | Fmaj7 | D7 | D7 | Dm7 | G7 |', 'C6 | C6 | D7b5 | D7b5 | Dm7 | G7 | C6 | Dm7 G7 |'),
      desc: '셋째 마디의 II7♭5(V7의 V7)가 표정인 32마디 스윙. 듀크 엘링턴 악단의 대표곡이에요.',
      talk: '셋째 마디의 II7♭5가 이 곡의 표정이에요: ii7 자리에 3도를 반음 올린 II7(V7의 V7)이라 곡 첫머리부터 밝게 들뜬 소리가 나고, 멜로디가 바로 그 코드의 ♭5(키의 ♯5)를 짚어요. 그다음 ii7 V7 → I6의 ii–V–I로 풀려요. 브리지는 IVmaj7에서 네 마디를 머문 뒤 II7 → ii7 V7로 돌아와요. 코드가 두 마디씩 머무는 곳이 많아 한 코드에서 길게 말해 보기 좋아요.',
      story: '빌리 스트레이혼이 1939년에 썼고, 1941년부터 듀크 엘링턴 악단의 시그니처 곡이 됐어요. A 트레인은 뉴욕 지하철 A선이에요: 엘링턴이 할렘의 자기 집에 오는 길을 “A 트레인을 타라”로 시작해 적어 준 데서 곡이 나왔다고 해요.' },
    { id: 'misty', group: 'standards', name: 'Misty', key: K(3), drum: 'ballad', bpm: 62, form: 'AABA 32마디',
      text: bars('| Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 |', 'Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Eb6 | Eb6 |',
        'Bbm7 | Eb7 | Abmaj7 | Abmaj7 | Am7 | D7 | Gm7 C7 | Fm7 Bb7 |', 'Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Eb6 | Fm7 Bb7 |'),
      desc: '백도어 진행(iv7 ♭VII7 → I)이 따뜻한 발라드. 2박마다 코드가 바뀌어요.',
      talk: '둘째 마디의 v7 I7은 IVmaj7로 가는 ii–V예요. 넷째 마디의 iv7 ♭VII7은 같은 으뜸음의 단조에서 빌려 온 코드라, V7 대신 뒤쪽에서 Imaj7로 돌아오는 ‘백도어’ 길이에요. 5~8마디는 I–vi | ii–V | iii–VI | ii–V를 2박씩 돌며 턴어라운드해요. 브리지는 v7 I7 → IVmaj7에 이어 ♯iv7 VII7(iii로 가는 ii–V)로 반음 위에 들렀다가 iii7 VI7 · ii7 V7로 돌아와요. 느린 곡이라 3연음으로 흐르는 멜로디가 많아요.',
      story: '피아니스트 에롤 가너가 1954년에 만든 곡이에요. 비행기 창밖으로 안개 속 무지개를 보다가 떠올렸다는 이야기가 있고, 가너는 악보를 읽지 못해 귀로만 쳤다고 해요. 조니 버크가 가사를 붙였고 사라 본 · 조니 마티스의 노래로 널리 알려졌어요.' },
    { id: 'blue-bossa', group: 'standards', name: 'Blue Bossa', key: K(0, 'minor'), drum: 'bossa', bpm: 140, form: '16마디',
      text: bars('| Cm7 | Cm7 | Fm7 | Fm7 | Dm7b5 | G7 | Cm7 | Cm7 |', 'Ebm7 | Ab7 | Dbmaj7 | Dbmaj7 | Dm7b5 | G7 | Cm7 | Dm7b5 G7 |'),
      desc: '단조에서 반음 위 장조(♭II)로 잠깐 다녀오는 16마디 보사노바.',
      talk: '처음 8마디는 i7 → iv7, 그다음 iiø7 V7 → i7의 단조 ii–V–i이에요. 9마디에서 ♭iii7 ♭VI7 → ♭IImaj7로 반음 위 장조에 잠깐 옮겨 갔다가(그 키의 ii–V–I), 다시 iiø7 V7로 처음 단조에 돌아와요. 같은 ii–V를 단조 한 번 · 장조 한 번, 키를 바꿔 가며 쳐 볼 수 있어요. 리듬은 스윙이 아니라 고른 8분이에요.',
      story: '트럼펫 연주자 케니 도럼이 만들었고, 1963년 테너 색소폰 연주자 조 헨더슨의 첫 앨범 〈Page One〉에서 처음 녹음됐어요(도럼도 같이 불었어요). 보사노바 리듬에 하드밥 선율을 얹은 곡이라 잼 세션에서 아주 자주 불려요.' },
    { id: 'ipanema', group: 'standards', name: 'The Girl from Ipanema', key: K(5), drum: 'bossa', bpm: 130, form: 'AABA 40마디',
      text: bars('| Fmaj7 | Fmaj7 | G7 | G7 | Gm7 | Gb7 | Fmaj7 | Gb7 |', 'Fmaj7 | Fmaj7 | G7 | G7 | Gm7 | Gb7 | Fmaj7 | Fmaj7 |',
        'Gbmaj7 | Gbmaj7 | B7 | B7 | F#m7 | F#m7 | D7 | D7 |', 'Gm7 | Gm7 | Eb7 | Eb7 | Am7 | D7 | Gm7 | C7 |',
        'Fmaj7 | Fmaj7 | G7 | G7 | Gm7 | Gb7 | Fmaj7 | Gb7 |'),
      desc: '트라이톤 대리(♭II7 → I)와 먼 키로 떠나는 16마디 브리지의 보사노바.',
      talk: 'A는 Imaj7 → II7 → ii7 → ♭II7 → Imaj7이에요. II7은 V7의 V7이라 키 밖의 ♯4 하나로 밝게 들뜨고, ♭II7은 V7 대신 쓰는 트라이톤 대리라 베이스가 2도 → ♭2도 → 1도로 반음씩 미끄러져 내려앉아요. 브리지는 반음 위 ♭IImaj7로 훌쩍 옮겨 간 뒤 ♯IV7 → ♯i7 → VI7 → ii7 → ♭VII7 → iii7 VI7 → ii7 V7로 먼 키들을 두 마디씩 돌아 I로 돌아와요. 브리지에서 길게 끄는 멜로디 음이 대개 그 코드의 3도나 7도라 가이드톤으로 따라가기 좋아요.',
      story: '안토니우 카를루스 조빙이 곡을, 시인 비니시우스 지 모라이스가 포르투갈어 가사를 썼어요(1962). 1964년 스탄 게츠와 주앙 질베르투의 앨범 〈Getz/Gilberto〉에서 아스트루드 질베르투가 영어로 부른 판이 세계적으로 히트했어요. 리우데자네이루 이파네마 해변을 지나다니던 실제 소녀(엘로 피녜이루)에게서 나온 노래예요.' },

    // ---------- ii–V 연습 (C) ----------
    { id: 'ii-v-i', group: 'two-five', name: 'ii–V–I (메이저)', key: K(0),
      text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |',
      desc: '가이드톤 연습의 기본. Dm7의 C(♭7)가 G7의 B(3)로 반음 내려가고, F(♭3)는 G7의 ♭7로 그대로 남아요.' },
    // 12-11 사용자: "얘는 Am7으로 떨어지게끔 키만 바꿔서 저장하자" (예전 C 마이너 판 ii-v-i-minor는 학습 모드와 같이 지웠다)
    { id: 'ii-v-i-minor-a', group: 'two-five', name: 'ii–V–i (마이너)', key: K(9, 'minor'),
      text: '| Bm7b5 | E7 | Am7 | Am7 |',
      desc: 'Bø → E7은 D가 그대로(♭3 → ♭7), A가 G♯로 반음 내려가요. E7 → Am7은 G♯ → G, D → C로 둘 다 내려가요 (메이저 I이었다면 G♯은 그대로 7도).' },
    { id: 'ii-v-i-short', group: 'two-five', name: 'ii–V–I · 두 마디', key: K(0),
      text: '| Dm7 G7 | Cmaj7 |',
      desc: 'ii–V를 한 마디에(2박씩). 짧게 반복해서 연결을 빠르게 몸에 익혀요.' },
    { id: 'ii-v-chromatic', group: 'two-five', name: '반음씩 내려가는 ii–V', key: K(0),
      text: '| Em7 A7 | Ebm7 Ab7 | Dm7 G7 | Cmaj7 |',
      desc: 'ii–V가 반음씩 미끄러져 내려와 I에 닿아요. 가이드톤은 그대로 있거나 반음씩 내려가요.' },
    { id: 'ii-subv-i', group: 'two-five', name: 'ii–♭II7–I (트라이톤 대리)', key: K(0),
      text: '| Dm7 | Db7 | Cmaj7 | Cmaj7 |',
      desc: 'G7 대신 D♭7. 가이드톤(F·C♭)이 G7의 가이드톤(B·F)과 같은 소리라 같은 자리로 착지해요.' },

    // ---------- 도미넌트 이어가기 (C) ----------
    { id: 'secondary', group: 'dominant', name: '세컨더리 도미넌트 이어가기', key: K(0),
      text: '| Cmaj7 | A7 | Dm7 | B7 | Em7 | C7 | Fmaj7 | D7 | G7 | E7 | Am7 | G7 |',
      desc: '키 안 코드 앞마다 그 코드의 V7. V7의 ♭7은 반음·온음 내려 다음 코드의 3도가 되고, V7의 3도는 다음 코드가 maj7이면 그대로 7도, m7·7이면 반음 내려 ♭7이 돼요.' },

    // ---------- 턴어라운드 (C) ----------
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

  /* 12-11, 사용자와 하나씩 보며 연습용 진행 20개를 뺐다 ("웬만한 막 12키 이런거 싹 지워도 될것같아" · "숨기지말고 빼버려" · "온음씩 내려가기 이런거 싹갖다버리자").
   *  학습 모드 라인과 테스트가 쓰던 자료라 잠깐 byId로 남겼다가, 같은 날 학습 모드를 지우면서 자료째 지웠다 (C 마이너 ii–V도. 지우기 전 모습은 커밋 8ae5973) */
  const byId = (id) => LIST.find((p) => p.id === id) || null;
  const groupOf = (p) => GROUPS.find((g) => g.id === p.group);
  const catOf = (p) => groupOf(p).cat;
  const inCat = (cat) => LIST.filter((p) => catOf(p) === cat);

  // ---------- 태그 ----------
  const levelOf = (p) => LEVEL_OF[p.id] || 0;
  const levelInfo = (n) => LEVELS.find((l) => l.n === n) || null;
  function genreOf(p) {
    const g = groupOf(p);
    if (g.cat === 'practice') return 'practice';
    if (g.id === 'latin-ballad' || g.id === 'standards') return p.drum === 'ballad' ? 'ballad' : p.drum === 'bossa' ? 'bossa' : g.id === 'standards' ? 'jazz' : 'bossa'; // 스탠더드는 드럼으로: 스윙 = 재즈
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

  /* 스탠더드 추천 차례 (12-15 밤): 잼 파트너가 이 차례로 한 곡씩 권한다. 사용자가 멜로디를 아는 Fly Me부터 (테마가 맞는지 바로 들어 보게) */
  const RECO = ['fly-me', 'autumn-leaves', 'all-the-things', 'misty', 'ipanema', 'blue-bossa', 'a-train'];
  const isStd = (p) => !!p && p.group === 'standards';
  const standards = () => RECO.map(byId).filter(Boolean);

  TT.presets = {
    CATS, GROUPS, LIST, LEVELS, LEVEL_LIST, GENRES, RHYTHMS, TAG_GROUPS, byId, groupOf, catOf, inCat, keyOf, textIn, barCount, search, respell, edgeBad,
    levelOf, levelInfo, genreOf, tagsOf, matches, byLevel, usedTags, RECO, isStd, standards,
  };
})(typeof window !== 'undefined' ? window : globalThis);
