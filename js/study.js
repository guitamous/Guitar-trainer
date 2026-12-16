/*
 * study.js — 공부 차수 (12-15 밤, docs/study.md)
 *  사용자: "이거로 만약에 공부하고와! 하면 최대한 공부하고 반영해줄수있는거야?" · "너가 갯수 정해가지고 만약에 10개 학습하기로 예를들고,
 *          그다음에 이번차수에 학습한것만 테스트해볼 수 있을까??" → "작업 한번 시작해보자!"
 *  - 차수 = 곡 묶음 하나(장르 하나)에서 센 것. 실제 밴드 편곡 MIDI(저장소에 안 올림: '00 INPUT/')를 tools/midi-study.py로 세어,
 *    여러 곡에서 되풀이된 것만 규칙으로 넣는다. 곡의 음은 담지 않고 센 숫자와 규칙만.
 *  - 위쪽 [공부] 칸: 끔(지금 그대로) · 1차 · … — 고른 차수의 규칙만 밴드가 쓴다 (끔과 번갈아 들어 보기). 어색 표시(M)에 차수도 남는다.
 *  - rules.drums → drums.js beatHits의 opts.study, rules.fillKeep → app.js fillModeAt (늘 치는 필인을 마디마다 정해진 몫만 남김)
 *  화면 · 소리 없음.
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});

  // 4차 · 말 자리 표 (Weimar 스윙 솔로 347개 · 프레이즈 7,955개): 앞 자리(1 ~ 8마디) → 다음 자리 무게 · 자리마다 말이 걸치는 마디 · 당겨 시작하는 몫
  const SLOTS4 = {
    first: [21, 27, 17, 12, 7, 4, 2, 3],
    trans: {
      1: [40.6, 30.6, 14.4, 6.3, 3.9, 2.1, 1.3, 0.8], 2: [22.5, 35.6, 17.9, 10.8, 5.4, 4.0, 2.1, 1.7], 3: [18.6, 28.4, 19.1, 15.5, 9.3, 3.7, 2.6, 2.8], 4: [13.1, 23.3, 20.2, 19.9, 9.6, 6.3, 3.1, 4.5],
      5: [12.7, 21.6, 21.6, 16.7, 11.3, 7.9, 2.6, 5.6], 6: [9.6, 24.3, 11.8, 17.3, 14.7, 10.2, 6.7, 5.4], 7: [12.6, 25.8, 18.2, 15.1, 11.9, 8.8, 5.7, 1.9], 8: [7.7, 18.6, 19.7, 23.5, 13.7, 5.5, 4.4, 7.1],
    },
    // 자리마다 말이 걸치는 마디 (머리 마디부터 끝 음의 마디까지)
    span: { 1: { 1: 78, 2: 21 }, 2: { 1: 13, 2: 80, 3: 7 }, 3: { 2: 30, 3: 64, 4: 5 }, 4: { 3: 32, 4: 62, 5: 4 }, 5: { 4: 33, 5: 59, 6: 4 }, 6: { 5: 43, 6: 49, 7: 4 }, 7: { 6: 41, 7: 49, 8: 3 }, 8: { 6: 7, 7: 47, 8: 43 } },
    pickup: 0.31, // 앞 마디 3박 반부터 당겨 시작하는 말
  };
  const BATCHES = Object.freeze([
    {
      id: 's1',
      name: '1차',
      title: '1차 · 미디엄 스윙 10곡 (12-15 밤)',
      genre: 'swing',
      songs: ['All the Things You Are', 'Deep Purple', 'Speak No Evil', "Barney's Blues", "Now's the Time", 'Shiny Stockings', 'Fly Me to the Moon',
        'Our Love Is Here to Stay', 'This Side Up', 'Tea for Two'],
      // 센 것 (100마디마다, 10곡의 가운데값 · 범위) — 앱(바꾸기 전)과 견준 것. docs/study.md '1차'
      facts: [
        { what: '크래시', real: '2~3번 (0 ~ 13, 10곡 중 8곡이 8번 이하)', app: '11번', strength: '강함', used: true },
        { what: '필인', real: '7번 (0 ~ 30), 구간이 분명한 곡에서는 절반이 구간 마지막 마디', app: '12번', strength: '보통', used: true },
        { what: '베이스 투필 마디', real: '39% (3 ~ 89%)', app: '27%', strength: '범위 안', used: false },
        { what: '컴핑 타격', real: '마디당 2.6번 (1.1 ~ 3.5)', app: '2.2번', strength: '비슷', used: false },
        { what: '컴핑이 쉬는 마디', real: '10% (0 ~ 54%)', app: '거의 0%', strength: '약함', used: false },
      ],
      // 차수는 쌓인다: [2차]를 고르면 1차 + 2차 (1차 = 드럼, 2차 = 잼 파트너). [1차] ↔ [2차]를 번갈아 들으면 2차에서 배운 것만 달라진다
      rules: {
        drums: { crashAfterFill: false, phraseCrash: 0 }, // 늘 치는 필인 뒤 크래시 빼기 · 장면이 프레이즈 첫 박에 치던 크래시 빼기 (판의 꼭대기 · 장면 첫 박 · 스톱 뒤는 그대로)
        fillKeep: 0.35, // 늘 치는 필인(설정의 4 · 8마디마다)은 셋에 하나쯤만 (판이 정한 필인은 그대로)
        drumPats: ['swing', 'two', 'hat24', 'ballad'], // 스윙에서 배운 것이라 재즈 · 발라드 드럼 패턴에만 (퓨전 T-Square 한 곡: 필인 25 · 크래시 7번/100마디로 재즈보다 훨씬 많다)
      },
    },
    {
      id: 's2',
      name: '2차',
      title: '2차 · 솔로 22곡 (12-15 밤): 잼 파트너가 걸어서 이어 가기',
      genre: 'swing solo',
      songs: ['All the Things You Are', 'Deep Purple', 'All of You', 'How High the Moon', 'Indian Summer', 'Kansas City', 'The Lady Is a Tramp', 'The Song Is You', 'Embraceable You',
        "I'm Confessin'", 'Tea for Two', 'Bemsha Swing', 'Blue Room', "C'est Magnifique", 'Accentuate the Positive', 'I\'ll Be Around', 'New York, New York', 'Fat Bluz', 'Blues (jc3)',
        'Song of the Volga Boatmen', 'Tank', 'Home at Last'],
      // 실제 솔로 22곡 (Weimar 솔로 456개의 숫자와도 맞음) ↔ 잼 파트너 (앱과 같은 설정: 켜 둔 단어 · 타겟음 자동). docs/study.md '2차'
      facts: [
        { what: '말 안에서 코드가 바뀔 때 걸어서(반음 · 온음) 들어감', real: '67%', app: '46% → 2차 56%', strength: '강함', used: true },
        { what: '말 안에서 코드가 바뀔 때 3 · 7도에 앉음', real: '27%', app: '65% → 2차 37%', strength: '강함', used: true },
        { what: '모든 음 중 코드톤', real: '57%', app: '73% → 2차 67%', strength: '강함', used: true },
        { what: '음 사이 걸음', real: '58%', app: '51% → 2차 56%', strength: '보통', used: true },
        { what: '셀(통째로 치는 짧은 무늬)이 코드가 바뀔 때 걸어서 들어감', real: '—', app: '34%', strength: '안 고침', used: false },
      ],
      rules: {
        // jam.js setStudy: 코드가 바뀌는 음으로 걸어서 들어가기 · 그렇게 끝나지 않는 단어 덜 · 타겟음 '자동'이면 다른 코드톤 · 텐션에도 앉기 · 사이 음에 음계 음 조금 더
        jam: { enter: 4, wordEnter: 0.05, leadStrong: 3, wide: { role: 1.1, tension: 1 }, cost: { guideAt: 0, avoid: 0.2, thirdArp: 0.3, thirdLastArp: 0.2 } },
      },
    },
    {
      id: 's3',
      name: '3차',
      title: '3차 · 말 끝맺음 (12-15 밤): 잔잔한 칸에서도 이어서 말하고 맺기',
      genre: 'swing solo + Sunset (Gary Moore, gp3)',
      songs: ['2차의 솔로 22곡', 'Sunset (Gary Moore, 기타프로)'],
      // 사용자 (2차를 들어 보고): "말을 끝까지 안하는 느낌이 있어 … 자꾸 말을 하다가 말어 그다음에 다음말 하고". 연주자 모드 그대로(판 · 리듬 칸)의 잼 파트너 ↔ 실제 솔로. docs/study.md '3차'
      facts: [
        { what: '2분 칸: 음 사이 걸음 · 5반음 넘게 뜀 · 끝 음으로 뜀', real: '58% · 10% · 7% (솔로 전체)', app: '17% · 52% · 52% → 3차 62% · 8% · 17%', strength: '강함', used: true },
        { what: '4분 칸: 걸음 · 뜀 · 끝 음으로 뜀', real: '58% · 10% · 7%', app: '32% · 40% · 36% → 3차 67% · 4% · 13%', strength: '강함', used: true },
        { what: '끝 음으로 뛰어 올라감', real: '0%', app: '12% → 3차 5%', strength: '강함', used: true },
        { what: '끝 음이 근음 · 3 · 5도 (7도)', real: '58% (8%)', app: '63% (17%) → 3차 74% (9%)', strength: '보통', used: true },
        { what: '말 하나의 음 수', real: '16개', app: '7개 (잔잔한 칸이 2분 · 4분이라)', strength: '판의 설계 (사용자와 정할 것)', used: false },
        { what: 'Sunset: 끝 음을 길게 끌며 비브라토 35% · 벤딩 23% (말 가운데 음 1%) · 63%가 반 박 일찍 짚음', real: '기타리스트의 맺음', app: '비브라토 · 벤딩 없음', strength: '주법 (참고 목록)', used: false },
      ],
      rules: {
        // jam.js setStudy: 끝 음 무게(근음 · 3 · 5도 쪽, 7도 덜) · 끝 음에도 걸어서 들어가기 · 잔잔한 칸(2분 · 4분 · 8분)에서 줄이고 남은 음을 노래처럼 다시 잇기 (smoothLine)
        jam: { leadEnd: true, endW: { root: 1, third: 0.95, fifth: 1, seventh: 0.45, tension: 0.85 },
          smooth: { maxL: 2, aim: [0.15, 0.15, 0.35], rep: 0.8, third: 0.35, leap: 1.1, wide: 2.2, end7: 0.35, endT: 0.25 } },
      },
    },
    {
      id: 's4',
      name: '4차',
      title: '4차 · 운율 (12-15 밤): 같은 길이로 받기 · 잔잔할 때도 8분으로 짧게 말하고 쉬기',
      genre: 'swing solo (Weimar Jazz Database 스윙 4/4 솔로 347개, 전문가가 나눈 프레이즈 7,955개)',
      songs: ['Weimar Jazz Database (ODbL 1.0, jazzomat.hfm-weimar.de): 센 숫자만'],
      // 사용자: "16마디가있다면 4마디 4마디 4마디 4마디 … 2마디 2마디 4마디 2마디 2마디 4마디 … 이런식으로 뭔가 전체적인 운율 … 이건 1마디 이거는 5마디 … 3마디! 4마디! 2마디! 또 2마디! … 곡 전체적인 운율이 중구난방같은 느낌이야"
      //  · "실제 솔로는 잔잔할 때도 8분음표로 짧게 말하고 오래 쉬어요. 이런거는 네가 공부한 방향에 맞게 내 오류를 수정해주면 좋아". docs/study.md '4차'
      facts: [
        { what: '이어진 두 말 자리가 같은 길이 (1마디 다음 1마디 · 2마디 다음 2마디)', real: '27% (아무렇게나 17%) · 41% · 36%', app: '20% (아무렇게나 22%)', strength: '강함', used: true },
        { what: '말 자리 1 · 2 · 3마디', real: '21 · 27 · 17%', app: '15 · 33 · 25% (3마디짜리 어중간한 자리가 많음)', strength: '강함', used: true },
        { what: '말이 자기 자리를 다 씀 (2마디 자리에서 2마디에 걸친 말)', real: '80%', app: '말 길이와 숨을 따로 뽑음', strength: '강함', used: true },
        { what: '말이 4마디 묶음 첫 마디에서 시작', real: '31% (아무렇게나 25%): 엄격히 맞추지는 않음', app: '28%', strength: '약함', used: false },
        { what: '2분음표 쪽(박당 0.6음 이하) · 4분 이하로 치는 말', real: '1% · 7% (1마디 말도 박당 2음)', app: '잔잔한 칸이 2분 · 4분', strength: '강함', used: true },
      ],
      rules: {
        jam: {
          // 말 자리: 앞 자리 → 다음 자리 무게 (1 ~ 8마디). 대각선이 진하다 (같은 길이로 받기)
          slots: SLOTS4,
          // 잔잔(2분 칸) · 조금(4분 칸): 8분 리듬 표로, 노래하는 말을 조금 섞어 짧게 (자리 안에서 잔잔은 절반, 조금은 한 마디 덜 말하고 쉰다: pickSpan)
          calm: [{ melody: 0.25, riff: 0, double: 0, orn: 0, simple: 0, thin: 0 }, { melody: 0.15, riff: 0.05, double: 0, orn: 0, simple: 0, thin: 0 }],
        },
      },
    },
    {
      id: 's5',
      name: '5차',
      title: '5차 · 스윙 마스터 ① 어휘 (12-15 밤): 비밥처럼 위에서 반음 끼워 내려앉기 · 목표음 둘레 맴돌기 줄이기 · 코드 셀 덜',
      genre: 'swing solo (Weimar 스윙 솔로 347개: 박 위의 코드톤으로 들어가는 길 21,088개)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 길의 모양과 횟수만'],
      // 사용자: "사실 미디를 넣으면서 바란 이유가 그거야 여러 연주 공부하면서(?) 계속 디벨롭하는거" · "한개에서는 마스터마냥 뾰쪽하게 … 스윙이 맞는것 같아" · "시작하자!!!!!"
      //  목표음(박 위의 코드톤) 앞 음들을 '목표 코드의 음계로 몇 칸 위 · 아래 · 반음 옆'으로 적어 실제 ↔ 잼 파트너(연주자 모드)를 1000번 앉을 때 몇 번으로 견줌 (tools/study/wjwords.py). docs/study.md '스윙 마스터 ① 어휘'
      facts: [
        { what: '위에서 반음 끼워 내려앉기 (레 도 시 → 시♭: u1 h+1)', real: '46번 (연주자 63명)', app: '7번 → 5차 19번', strength: '강함', used: true },
        { what: '반음으로 흘러내리기 (도♯ 도 시 → 시♭: h+1 u1 h+1)', real: '12번 (50명)', app: '0.7번 → 5번', strength: '강함', used: true },
        { what: '목표음 둘레 맴돌기 (목표음 → 옆 음 → 목표음)', real: '19번', app: '공부 전 19 · 3차의 다시 잇기 뒤 60 → 21번', strength: '강함 (3차가 만든 것을 고침)', used: true },
        { what: '3도 아르페지오로 들어가기 (d4 d2: 거의 다 코드 셀)', real: '20번', app: '62번 → 27번', strength: '강함', used: true },
        { what: '실제 상위 40개 길과의 평균 차이 (로그)', real: '0', app: '공부 전 0.65 · 4차 0.74 → 5차 0.62', strength: '—', used: true },
        { what: '박물관의 새 단어 다섯 (23차, 꺼 둠: 비밥 내려앉기 · 반음 위에서 시작 · 반음으로 흘러내리기 · 반음 아래서 걸어 오르기 · 같은 음으로 말하기)', real: '여러 연주자의 공용어', app: '사용자가 들어 보고 고름', strength: '고르기', used: false },
      ],
      rules: {
        jam: {
          vocab: { preT: 0.6, passDown: 0.35 }, // 그냥 잇기: 목표음 두 음 앞에서 목표음 치고 돌아오기는 덜 · 스케일 밖 음이 반음 아래로 풀리는 지나가는 음은 싸게
          knobMul: { cellRun: 0.4 }, // 코드 셀(1-3-5-7 무늬)로 달리는 말 덜 (3도 아르페지오로 들어가기가 실제의 3배였다)
          // 3차의 다시 잇기에: 한 음 건너 같은 음으로 돌아오기(ret) · 방향 자꾸 바꾸기(turn)를 비싸게, 같은 음(rep)은 조금 더 비싸게 (맴돌기 60 → 21, 같은 음 5%)
          smooth: { maxL: 2, aim: [0.15, 0.15, 0.35], rep: 0.9, third: 0.35, leap: 1.1, wide: 2.2, end7: 0.35, endT: 0.25, ret: 1.0, turn: 0.3 },
        },
      },
    },
    {
      id: 's6',
      name: '6차',
      title: '6차 · 쉼 (12-15 밤): 두 마디씩 통째로 쉬지 않기',
      genre: 'swing solo (Weimar 스윙 솔로 347개: 전문가가 나눈 프레이즈 사이의 쉼)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 쉼의 길이만'],
      // 사용자: "가끔씩 정말 2개마디 그냥 통째로 쉬고 3번째마디에서나 연주조금 툭 던지고 또 2개마디 쉬고 이런경우가 있는데 보통 한마디만 쉬지 않나? 잘 몰라서 틀린얘기하는걸수도 있어"
      //  → 맞았다. 4차의 '잔잔은 자리의 절반만 말하기'(Claude가 "잔잔할 때 짧게 말하고 오래 쉰다"를 과장한 것)와, 짠 자리보다 짧게 끝나는 말(통째 릭)이 남은 자리를 다 쉬어서. docs/study.md '6차'
      facts: [
        { what: '말 사이 쉼이 두 마디(8박) 넘음', real: '1.3%', app: '공부 전 4% · 4차 뒤 20% → 1.9%', strength: '강함', used: true },
        { what: "'두 마디 쉬고 한 마디 안 짧은 말 툭 · 또 두 마디 쉬기'", real: '0.1%', app: '4.2% → 0%', strength: '강함', used: true },
        { what: '쉼이 한 ~ 두 마디 (4 ~ 8박)', real: '13%', app: '28% → 21%', strength: '보통', used: true },
        { what: '성긴 말(박당 1음 이하) 뒤의 쉼 · 빽빽한 말 뒤의 쉼', real: '2.6박 · 1.7박 (잔잔할 때 조금 더 쉴 뿐)', app: '—', strength: '사실 확인', used: true },
        { what: '같은 길이로 받기 (아무렇게나 대비)', real: '+10%', app: '4차 +5% → +3%', strength: '조금 약해짐', used: false },
      ],
      rules: {
        jam: {
          // 4차의 자리 위에: 잔잔 · 조금은 짧은 자리(3마디까지)를 채워 말하고, 말이 끝난 뒤 다음 말까지의 쉼을 실제 쉼 분포에서 뽑아 짠 자리가 그보다 길면 줄인다 (줄일 때는 앞 말과 같은 자리 길이를 먼저)
          slots: Object.assign({}, SLOTS4, { calmMaxS: 3, calmFill: true, rest: [[0, 1, 15.6], [1, 2, 34.9], [2, 4, 34.9], [4, 8, 13.3], [8, 12, 1.3]] }),
        },
      },
    },
    {
      id: 's7',
      name: '7차',
      title: '7차 · 스윙 마스터 ② 박자감 (12-15 밤): 빠른 곡에서는 8분을 곧게',
      genre: 'swing solo (Weimar 스윙 솔로: 음마다 박 안 자리, jamdata.js ref.timing)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 박 안 자리의 평균만'],
      // 사용자: "다음 할일하고 가보자 너가 하는동안 기타쳐보고있어 재밌어". 박자감은 12-10에 이미 같은 자료로 넣어 둔 것(박 머리 늦게 치기 · 엇박을 드럼보다 덜 · 세기)을 실제 소리로 다시 재 봄. docs/study.md '7차'
      facts: [
        { what: '엇박 8분의 자리 (박의 몇, 곧게 = 0.5)', real: '♩140 0.589 · ♩180 0.602 · ♩230 0.573 · ♩290 0.529', app: '늘 0.591 → 빠르기따라 (같은 값)', strength: '강함', used: true },
        { what: '박 머리를 늦게 치는 만큼', real: '0.098 · 0.092 · 0.061 · 0.041', app: '0.078 · 0.072 · 0.054 · 0.036 (layBack 0.8: 들어 보고 고치는 손잡이라 그대로)', strength: '귀로 정할 것', used: false },
        { what: '세기 (박 위 · 엇박 · 말의 첫 · 끝 · 꼭대기)', real: 'jamdata ref.loud', app: '12-10부터 같은 값 (dynamics)', strength: '이미 맞음', used: false },
      ],
      rules: { jam: { feel: { off: [[105, 0.57], [140, 0.589], [180, 0.602], [230, 0.573], [290, 0.529]] } } },
    },
    {
      id: 's8',
      name: '8차',
      title: '8차 · 스윙 마스터 ③ 코러스에 걸친 이야기 (12-15 밤): 판의 줄거리를 실제 솔로의 모양 비율로',
      genre: 'swing solo (Weimar 스윙 솔로 가운데 세 바퀴 넘게 친 133개: 바퀴마다 빽빽함 · 음 높이 · 세기)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 바퀴마다의 평균만'],
      // 줄거리 여덟(산 · 쌓아 올리기 · 처음부터 뜨겁게 · 파도 · 숨 고르고 다시 · 잔잔하게 · 계단 · 꼭대기에서 버티기)은 그대로 두고 (사용자: "큰단위에 좀 다양성을 줘보자고"), 고르는 무게만. docs/study.md '8차'
      facts: [
        { what: '산 (가운데가 꼭대기: 산 · 꼭대기에서 버티기)', real: '45% (가장 뜨거운 바퀴가 가운데 66%)', app: '31% → 44%', strength: '강함', used: true },
        { what: '쌓아 올리기 (끝이 꼭대기: 쌓아 올리기 · 계단 · 숨 고르고 다시)', real: '25%', app: '40% → 27%', strength: '강함', used: true },
        { what: '처음부터 뜨겁게 → 내려오기', real: '8% (가장 뜨거운 바퀴가 처음 8%)', app: '13% → 8%', strength: '강함', used: true },
        { what: '파도 · 거의 그대로(잔잔하게)', real: '14% · 8%', app: '11% · 5% → 14% · 7%', strength: '보통', used: true },
        { what: '바퀴마다 평균 (여섯 바퀴 솔로)', real: '−0.47 → −0.12 → 0 → +0.18 → +0.17 → +0.11 (첫 바퀴가 가장 잔잔, 3분의 2쯤 꼭대기, 끝에서 살짝 내려옴)', app: '—', strength: '사실', used: false },
      ],
      rules: { arrange: { storyMul: { arch: 1.45, plateau: 1.5, build: 0.66, terrace: 0.66, rebuild: 0.66, hot: 0.57, waves: 1.27, calm: 1.6 } } },
    },
    {
      id: 's9',
      name: '9차',
      title: '9차 · 스윙 마스터 ④ 워킹 베이스 (12-16 회사): 같은 음 · 큰 뜀 · 넓은 음역 · 3박은 5도 · 8분 스킵',
      genre: 'swing (밴드 편곡 MIDI 115곡의 베이스 트랙: 4박 워킹 마디 7,035개)',
      songs: ['미디엄 스윙 밴드 편곡 MIDI 115곡 (00 INPUT/261215 jazz midi, 저장소에 없음): 센 숫자만'],
      // 사용자 (12-16 회사): "오늘 쭉~~~ 공부할만한거 계획세워서 그거 돌려보자" → "응 오래오래 공부해줘 일하면서 간간히 한번씩 볼게". 코드는 베이스를 빼고 컴핑으로 읽었다 (tools/study/bassmidi.py)
      facts: [
        { what: '같은 음 되풀이 (이웃 박)', real: '8% (곡마다 가운데값, 1 → 2박 · 3 → 4박이 대부분)', app: '0% → 7%', strength: '강함', used: true },
        { what: '6도 넘게 뛰기 · 옥타브 뛰기', real: '7% · 2%', app: '0% · 0% → 5% · 1%', strength: '강함', used: true },
        { what: '반음 · 온음 걸음', real: '36%', app: '54% → 43%', strength: '강함', used: true },
        { what: '한 코드 마디의 3박', real: '5도 32% · 3도 21% · 음계 음 20% · 근음 12% · 7도 6%', app: '5도 5% · 7도 34% → 5도 35% · 7도 14% · 음계 음 19%', strength: '강함 (코드를 컴핑으로 읽어 거칠다)', used: true },
        { what: '새 근음으로 들어가는 걸음', real: '5도에서 20% · 반음 아래 20% · 반음 위 13% · 온음 위 21% · 그 밖 27%', app: '33 · 31 · 26 · 7 · 0% → 23 · 23 · 12 · 20 · 19%', strength: '보통', used: true },
        { what: '같은 코드가 이어지는 마디의 1박', real: '근음 62% · 3도 13%', app: '근음 78% · 3도 5% → 70% · 15%', strength: '보통', used: true },
        { what: '8분 스킵 (박 뒤 셋잇단 셋째 자리, 보통 세기)', real: '마디당 0.95개 (♩110 1.19 · 150 0.98 · 190 0.63) · 같은 음 24% · 옥타브 아래 21% · 다음 음으로 이끄는 음 55% · 1 · 4박 뒤가 많다', app: '데드 노트만 0.18개 → 0.83개', strength: '강함', used: true },
        { what: '음역 (5 ~ 95%)', real: 'G#1 ~ D3', app: 'B1 ~ A#2 → A1 ~ C3', strength: '보통', used: true },
        { what: '한 코드 마디 안 세 걸음이 한쪽', real: '45%', app: '58% → 26%', strength: '못 맞춤 (방향을 바꾸는 걸음을 실제 46%에 가깝게 41%로 둔 대신)', used: false },
        { what: '4박 워킹 · 투필 마디', real: '55% · 22%', app: '장면이 정함 (그대로)', strength: '사실', used: false },
      ],
      rules: {
        bass: {
          walk: { below: 0.2, above: 0.3, fifth: 0.24, wAbove: 0.18, wBelow: 0.45, oct: 0.55, semi: 0.2, whole: 0.38, turn: 0.12, wish: 0.11, strongScale: 0.12 }, // 접근음 값(낮을수록 잦다) · 옥타브 코드톤 뛰기 · 반음 · 온음 걸음 덜 · 방향을 더 자주 바꾼다
          apprMore: { third: 0.4, same: 0.5 }, // 3도 떨어진 음 · 다음 음을 미리
          repeat: 0.3, // 같은 음 되풀이 (약한 박으로)
          big: 0.45, // 6도 ~ 7도 코드톤 뛰기
          place: { lo: 29, hi: 51, w: 0.003 }, // 음역 (바닥 · 꼭대기 벌점 자리 · 가운데로 끌림)
          b3: { fifth: -0.08, seventh: 0.12, third: 0.03 }, // 한 코드 마디의 3박: 5도 쪽 · 7도 · 3도 덜
          cont: { third: 0.12 }, // 같은 코드가 이어지는 마디의 1박을 3도로
          skips: { rate: [[110, 1.05], [150, 0.85], [190, 0.5], [210, 0.25], [230, 0.05]], at: [0.31, 0.17, 0.21, 0.31], kinds: { same: 0.22, octDown: 0.28, lead: 0.5 } }, // 8분 스킵 (마디당)
        },
      },
    },
    {
      id: 's10',
      name: '10차',
      title: '10차 · 스윙 마스터 ④ 컴핑 (12-16 회사): 박 위 조각 · 앞당김 덜 · 가끔 길게',
      genre: 'swing (밴드 편곡 MIDI 113곡의 컴핑 트랙: 피아노 · 기타)',
      songs: ['미디엄 스윙 밴드 편곡 MIDI 113곡 (00 INPUT/261215 jazz midi, 저장소에 없음): 센 숫자만'],
      facts: [
        { what: '마디당 컴핑 타격 (화음 타격만: 한 음 타격 = 펼친 화음 · 채우는 음 21%는 뺌)', real: '2.1 (곡마다 가운데값, 사분위 1.7 ~ 3.3)', app: '2.0 → 2.2 (처음엔 한 음 타격까지 세어 실제 2.9로 잘못 보고 더 자주 치게 했다가 되돌림)', strength: '이미 맞음', used: false },
        { what: '박 위 타격 · 8분 칸마다 (화음 타격)', real: '63% · 1박 23 · 1& 7 · 2 13 · 2& 10 · 3 18 · 3& 7 · 4 13 · 4& 8%', app: '44% (2& 24 · 2 5 · 3 9%) → 62% (24 · 7 · 10 · 14 · 17 · 7 · 11 · 9%)', strength: '강함', used: true },
        { what: '코드가 바뀌는 자리 (화음 타격)', real: '제자리 51% · 안 침 31% · 앞당김 18%', app: '36 · 31 · 32% → 54 · 30 · 16%', strength: '강함', used: true },
        { what: '짧게 (반 박 아래) · 2박 넘게 (화음 타격)', real: '35% · 6% (곡마다 0 ~ 21%)', app: '56% · 5% → 36% · 6%', strength: '보통', used: true },
        { what: '쉬는 마디 (화음 타격)', real: '5% (곡마다 1 ~ 19%)', app: '2% → 1%', strength: '약함', used: false },
        { what: '한 타격의 음 수 · 맨 아래 음 · 근음 없는 보이싱', real: '3음 · G3 · 35%', app: '보이싱은 따로 (voicing.js)', strength: '사실', used: false },
        { what: '멜로디가 바쁜 마디 ↔ 쉬는 마디의 컴핑', real: '2.99 ↔ 2.92 타격 (차이 없음: 편곡 MIDI는 멜로디와 따로 친다)', app: '잼 파트너가 빽빽하면 덜 (그대로)', strength: '사실', used: false },
      ],
      rules: {
        comp: {
          feels: ['swing'], // 스윙 컴핑에서 배운 것이라 스윙 느낌에만
          more: true, // 박 위 조각 여섯 더 (comp.js EXTRA)
          patMul: { '2& 길게': 0.7, '찰스턴': 0.85, '2& · 4&': 0.75, '엇박 넷': 0.7, '앞당김만': 0.7 }, // 엇박에 몰린 조각은 덜
          antMul: 0.55, // 앞당김
          densAdd: 0, // 타격 수는 그대로 (화음 타격만 세면 실제도 마디당 2.1: 처음엔 한 음 타격까지 세어 2.9로 잘못 봤다)
          lenMul: 2.2, lenP: 0.3, // 셋에 하나쯤은 길게 누른다 (다음 타격 앞까지만)
        },
      },
    },
    {
      id: 's11',
      name: '11차',
      title: '11차 · 재즈 발라드 ① 반주 (12-16 회사): 세질수록 4분 워킹 · 컴핑은 2 · 4박 · 엇박 · 짧게도',
      genre: 'ballad (밴드 편곡 MIDI 43곡: 60 ~ 90 BPM)',
      songs: ['재즈 발라드 밴드 편곡 MIDI 43곡 (00 INPUT/261215 jazz midi, 저장소에 없음): 센 숫자만'],
      facts: [
        { what: '베이스: 4박 워킹 · 2분(투필) 마디', real: '39% · 34% (나머지는 쉼 · 점음표 · 긴 음)', app: '0% · 85% → 37% · 47% (판이 세질수록 워킹)', strength: '강함', used: true },
        { what: '베이스: 같은 음 되풀이 · 박 사이 음(워킹 마디 100에)', real: '20% · 144개', app: '워킹이 9차 규칙 그대로 (9% · 119개)', strength: '보통', used: false },
        { what: '컴핑 (화음 타격): 마디당 · 박 위 · 1박', real: '2.1 · 75% · 26% (곡마다 18 ~ 46%)', app: '1.9 · 80% · 52% → 2.3 · 70% · 34%', strength: '강함 (1박)', used: true },
        { what: '컴핑: 8분 칸마다 (1 · 1& · 2 · 2& · 3 · 3& · 4 · 4&)', real: '26 · 8 · 12 · 7 · 18 · 11 · 12 · 6%', app: '52 · 0 · 0 · 11 · 20 · 0 · 9 · 9% → 34 · 8 · 7 · 11 · 19 · 9 · 9 · 3%', strength: '강함', used: true },
        { what: '컴핑: 2박 넘게 · 반 박 아래', real: '24% · 23% (곡마다 0 ~ 42% · 0 ~ 73%)', app: '38% · 2% → 14% · 12%', strength: '보통', used: true },
        { what: '컴핑: 코드가 바뀌는 자리 (제자리 · 안 침 · 앞당김)', real: '72 · 23 · 5%', app: '88 · 5 · 7% → 69 · 22 · 9%', strength: '보통', used: true },
        { what: '한 음 타격 (펼친 화음)', real: '25% (40곡 중 8곡은 절반 넘게)', app: '펼쳐 올라가기 조각 하나 (그대로)', strength: '사실', used: false },
        { what: '느린 솔로 (Weimar 47개, 95 BPM 아래 · 색소폰 38개): 박마다 음 · 박 위 음', real: '2.97 (70 아래 3.55 · 70 ~ 82 2.86 · 82 ~ 95 2.39) · 16% (16분보다 잘게 36%: 셋잇단 16분 · 32분)', app: '70 BPM 1.22 · 40% → 66 ~ 76 BPM 1.51 · 38% (80 이하는 리듬 줄거리를 두 칸 위로)', strength: '강함 (방향만 반쯤: 색소폰의 32분 달리기는 기타 말투 · 엔진 밖)', used: true },
      ],
      rules: {
        bass: { ballad: { walkP: [[-1, 0.1], [-0.3, 0.3], [0.3, 0.65], [0.8, 0.85]] } }, // 발라드 베이스가 4분 워킹으로 칠 몫 (판의 세기 −1 ~ 1). 9차 베이스 규칙 위에 한 겹으로 더한다
        arrange: { rhyShift: [[80, 2], [92, 1]] }, // 느린 곡의 리듬 줄거리: 80 이하는 두 칸 위 (92 이하 한 칸은 그대로). 8차 줄거리 무게(storyMul)는 한 겹 합치기로 그대로 남는다
        comp: { byFeel: { ballad: { more: true, patMul: { '길게': 0.4, '2분 둘': 0.6, '3박 + 4박': 0.8 }, antMul: 1, densAdd: 0 } } }, // 발라드 컴핑 (스윙 규칙과 따로)
      },
    },
    {
      id: 's12',
      name: '12차',
      title: '12차 · 보사노바 (12-16 회사): 베이스 2&에 근음 · 4박을 4분으로도 · 컴핑은 4&에서 미리 · 길게도',
      genre: 'bossa (밴드 편곡 MIDI 11곡: 95 ~ 216 BPM)',
      songs: ['보사노바 밴드 편곡 MIDI 11곡 (The Girl from Ipanema 셋 · One Note Samba 둘 · Tristeza · Manhattan …, 00 INPUT/261215 jazz midi, 저장소에 없음): 센 숫자만'],
      facts: [
        { what: '베이스: 8분 칸마다 몫 (1 · 2& · 3 · 4 · 4&)', real: '25 · 21 · 21 · 11 · 15%', app: '27 · 24 · 24 · 0 · 24% → 27 · 24 · 24 · 7 · 18%', strength: '보통', used: true },
        { what: '베이스: 2&의 도수 · 4박의 도수', real: '2& 5도 48 · 근음 29% · 4박 5도 59%', app: '2& 5도 92% → 5도 61 · 근음 34% · 4박 5도 93%', strength: '보통', used: true },
        { what: '베이스: 앞 마디와 같은 리듬', real: '64%', app: '85% → 72%', strength: '보통', used: true },
        { what: '컴핑 (화음 타격): 코드가 바뀌는 자리 (제자리 · 앞당김 · 안 침)', real: '54 · 30 · 16%', app: '48 · 6 · 46% → 51 · 30 · 19%', strength: '강함', used: true },
        { what: '컴핑: 마디당 · 4& · 반 박 아래', real: '2.8 · 11% · 45%', app: '2.4 · 0% · 82% → 2.6 · 13% · 40%', strength: '보통', used: true },
        { what: '컴핑: 2박 넘게', real: '12% (곡마다 4 ~ 29%)', app: '1% → 2%', strength: '약함 (못 맞춤)', used: false },
      ],
      rules: {
        bass: { bossa: { root2and: 0.35, beat4: 0.42, keep: 0.7 } }, // 보사 베이스: 2&에 근음 (5도 대신) · 4박을 4분으로 (4& 대신)
        comp: { byFeel: { bossa: { more: true, headW: 2.5, antMul: 1.15, lenMul: 2.6, lenP: 0.25, densAdd: 0.08, patMul: { '1 · 2& · 4&': 0.7, '1& · 3 · 4&': 0.7, '2 · 3& · 4&': 0.6, '1 · 3 · 4&': 0.7 } } } }, // 보사 컴핑: 4& 조각 · 앞당김 · 길게도
      },
    },
    {
      id: 's13',
      name: '13차',
      title: '13차 · 발라드 · 보사 드럼 (12-16 회사): 장면만 바뀌는 자리의 필인 빼기 · 보사도 늘 치는 필인 줄이기',
      genre: 'ballad · bossa (밴드 편곡 MIDI 45곡 · 11곡의 드럼)',
      songs: ['재즈 발라드 45곡 · 보사노바 11곡 밴드 편곡 MIDI (00 INPUT/261215 jazz midi, 저장소에 없음): 100마디마다 필인 · 크래시만'],
      facts: [
        { what: '발라드 필인 · 크래시 (100마디에)', real: '4.8 · 2.5 (45곡 가운데값)', app: '12 · 0.9 → 6.9 · 0.9', strength: '강함 (필인)', used: true },
        { what: '보사 필인 · 크래시 (100마디에)', real: '6.7 · 3.1 (11곡, 곡마다 0 ~ 62 · 0 ~ 16)', app: '12.6 · 3.3 → 5.8 · 1.7', strength: '보통', used: true },
        { what: '스윙 필인 (1차 뒤)', real: '6.8', app: '8.5 → 7.3', strength: '보통', used: true },
        { what: '판이 정한 필인 가운데 장면만 바뀌는 자리', real: '—', app: '발라드 10.8 가운데 5.7 · 보사 7.7 가운데 4.2 · 스윙 6.6 가운데 3.3 (100마디에)', strength: '까닭', used: true },
      ],
      rules: {
        drumPats: ['swing', 'two', 'hat24', 'ballad', 'bossa'], // 1차 드럼 규칙(늘 치는 필인 셋에 하나 · 필인 뒤 크래시 빼기)을 보사에도
        arrange: { sceneFill: { ballad: 0, bossa: 0, jazz: 0.5 } }, // 장면만 바뀌는 자리의 필인을 남길 몫 (발라드 · 보사는 장면을 필인 없이 바꾼다, 스윙은 반)
      },
    },
    {
      id: 's14',
      name: '14차',
      title: '14차 · 빠른 스윙 (12-16 회사): 빠른 곡도 베이스 8분 스킵 · 컴핑을 덜 줄이고 길게 누르기는 덜',
      genre: 'swing-fast (밴드 편곡 MIDI 15곡: 200 ~ 325 BPM)',
      songs: ['빠른 스윙 밴드 편곡 MIDI 15곡 (00 INPUT/261215 jazz midi, 저장소에 없음): 센 숫자만'],
      facts: [
        { what: '베이스 8분 스킵 (마디당)', real: '0.59 (10곡 가운데값, 곡마다 0 ~ 1.6)', app: '9차 표로 0.05 ~ 0.25 → 0.65', strength: '보통', used: true },
        { what: '컴핑 (화음 타격): 마디당 · 2박 넘게', real: '2.3 · 6%', app: '1.7 · 16% → 2.1 · 5%', strength: '보통', used: true },
        { what: '한 코드 마디 안 세 걸음이 한쪽 (곡마다 가운데값)', real: '40% (17 ~ 83%)', app: '29%', strength: '약함 (모아 세면 86%로 보였는데 곡 몇이 끌어올린 것)', used: false },
        { what: '3박 3도 · 온음 위 접근', real: '54% · 68% (마디 85 · 56개)', app: '25% · 23%', strength: '약함 (적고 코드 읽기가 거칠다)', used: false },
      ],
      rules: {
        bass: { skips: { rate: [[110, 1.05], [150, 0.85], [190, 0.55], [260, 0.55], [330, 0.25]], at: [0.31, 0.17, 0.21, 0.31], kinds: { same: 0.22, octDown: 0.28, lead: 0.5 } } }, // 9차 스킵 표의 빠른 쪽을 고침 (9차는 190 넘는 곡이 셋뿐이라 0.18로 봤다)
        comp: { fastBack: 0.7, lenFastP: 0.1 }, // 빠른 곡: 컴핑 밀도를 덜 줄이고 길게 누르기는 덜 (스윙 규칙에 한 겹)
      },
    },
    {
      id: 's15',
      name: '15차',
      title: '15차 · 실제처럼 말하기 (12-16 회사): 잔잔도 8분으로 한 문장 · 8분 말에도 셋잇단 · 16분 꾸밈',
      genre: 'swing solo (Weimar 스윙 솔로: 전문가가 나눈 프레이즈 · 첫 바퀴 853 · 셋째 바퀴부터 1,603, 100 ~ 200 BPM)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 프레이즈의 음 수 · 걸친 박 · 박마다 음 · 음 자리만'],
      // 사용자 (12-16 회사): 말 하나의 음 수를 묻고 고를 길 셋을 듣고 "길3번이지. 뭐가 됐던 실제처럼가자 실제처럼 하고싶어서 계속 학습하고있는거야" → "시작하자!"
      facts: [
        { what: '말 하나의 음 수 (가운데 · 사분위)', real: '13 · 7 ~ 24 (잔잔한 첫 바퀴 13 · 셋째 바퀴부터 13: 세기와 상관없다)', app: '8 → 13 (잔잔 6 → 12)', strength: '강함', used: true },
        { what: '말이 걸친 박 · 말 안에서 박마다 음', real: '첫 바퀴 6.9 · 2.05 / 셋째부터 5.6 · 2.33', app: '4.0 · 2.00 → 6.5 · 2.12', strength: '강함', used: true },
        { what: '말 사이 쉼', real: '1.9박 (첫 바퀴) · 1.8박', app: '2.0 → 2.0 (그대로 맞음)', strength: '이미 맞음', used: false },
        { what: '잔잔한 구간의 리듬', real: '잔잔해도 8분 줄로 말한다 (음 자리가 첫 바퀴 · 뒤 바퀴 거의 같음)', app: '2분 · 4분 → 8분 89% · 4분 7% · 셋잇단 5%', strength: '강함', used: true },
        { what: '음 자리 (박 위 · 8분 · 셋잇단 · 16분 · 더 잘게)', real: '30 · 21 · 15 · 23 · 11%', app: '44 · 38 · 9 · 8 · 2 → 39 · 30 · 14 · 14 · 2%', strength: '반쯤 (16분 · 더 잘게는 엔진의 8분 격자 리듬 표 탓: 다음에)', used: true },
      ],
      rules: {
        arrange: { roleBands: { breath: [1, 2, 1], calm: [2, 2, 2], mid: [2, 3, 2] } }, // 판의 리듬 줄거리: 잔잔 · 숨 고르기 · 조금도 8분 언저리 (잔잔함은 음역 · 세기 · 쉼으로)
        jam: { l2: { orn: 2.5, cap: 16 }, spanUp: 0.45, landGap: 1 }, // 8분 말: 꾸밈(셋잇단 · 16분)을 켜고 격자를 풀어 둔다 · 말을 한 마디 더 (둘에 하나 가깝게)
      },
    },
    {
      id: 's16',
      name: '16차',
      title: '16차 · 앞 말 받기 (12-16 회사): 새 말의 처음이 앞 말의 처음을 옮겨 받는다',
      genre: 'swing solo (Weimar 스윙 솔로 255곡: 전문가가 단 생각(IDEA) 표시 8,374 · 프레이즈 6,600쌍, 100 ~ 260 BPM)',
      songs: ['Weimar Jazz Database (ODbL 1.0): 생각 표시(되풀이 # · 변형 ~)와 프레이즈 · 음 자리 · 음높이만'],
      // 사용자 (12-16 회사): "회사에서는 네가 긴 호흡으로 그런걸 계속계속 공부해주면 좋겠어 / 집에 돌아오면 짧은 호흡으로 세세하게 다듬고 / 시작하자!" (차수를 고르는 것도 맡김)
      facts: [
        { what: '새 말이 앞 생각을 받아 시작 (되풀이 표시 #가 새 프레이즈의 첫 생각에)', real: '18% (말 하나에 생각은 하나가 69%: 거의 앞 말을 받는 것)', app: '0 → 18% (문장 틀로 짓는 말은 앞 말을 안 넘겨받았다)', strength: '강함', used: true },
        { what: '받는 모양: 처음부터 같은 모양(오르내림 · 음정 차 2반음 · 간격 차 1/4박 안)으로 이어지는 음 수', real: '한 음 49 · 둘 23 · 셋 11 · 넷 다섯 11 · 여섯 넘게 6% (새 생각은 셋 넘게 9%)', app: '받는 음 수를 이 비율로 뽑는다 · 셋 넘게 받은 말의 79%가 모양 그대로 (나머지는 센 음이 새 코드의 코드톤으로)', strength: '강함', used: true },
        { what: '받는 높이 (앞 말의 첫 음에서)', real: '같은 높이 29 · 한두 반음 24 · 3 ~ 5 23 · 6 ~ 8 11 · 9 넘게 13%', app: '29 · 29 · 20 · 12 · 10% (스케일 밖으로 옮겨진 약한 음은 이웃 스케일 음으로)', strength: '강함', used: true },
        { what: '받는 자리 (앞 말의 첫 음 자리에서)', real: '같은 자리 32 · 한 박 28 · 두 박 14 · 반 박 25% (새 생각은 같은 자리 19%)', app: '31 · 27 · 15 · 27% (이 말의 머리 창 안에서만: 4차 같은 길이로 받기를 지킨다)', strength: '강함', used: true },
        { what: '같은 잣대: 이웃한 두 말의 처음이 3음 · 4음 넘게 같은 모양 (우연은 멀리 떨어진 말끼리)', real: '13.4 · 6.6% (우연 10.9 · 3.7) · 빠른 곡 13.6 · 6.5%', app: '7.8 · 2.5% (우연보다 적었다) → 13.6 · 5.9% · 빠른 곡 7.7 · 2.7 → 14.6 · 5.8%', strength: '강함', used: true },
        { what: '말 안의 되풀이 (음 11 ~ 24인 말: 무늬가 한 박 넘게 뒤에 다시)', real: '음 모양만 38% · 리듬만 52% (가장 흔한 간격이 46%)', app: '42% · 68% (68%): 음은 맞고 리듬이 더 고르다. 실제 악보는 스윙 8분을 8분 · 셋잇단 · 16분 자리로 섞어 적어 덜 같아 보이는 탓이 커서 그대로', strength: '반쯤', used: false },
        { what: '변형 표시 (~)', real: '14%, 94%가 한 말 안에서 이어 가는 생각 (앞 생각과 잴 수 있는 닮음은 새 생각과 같다)', app: '문장 틀이 이미 한 말 안에서 이어 간다', strength: '약함', used: false },
      ],
      rules: {
        jam: { echo: { p: 0.28, len: [[1, 49], [2, 23], [3, 11], [4, 6], [5, 5], [6, 3], [8, 3]], at: [[0, 32], [1, 14], [-1, 14], [2, 14], [0.5, 12.5], [-0.5, 12.5]], short: 0.6 } }, // 앞 말 받기: 보통 말(문장)의 몫 · 받는 음 수 · 마디 안 자리(앞 말의 첫 음에서 몇 박) · 길이(지으려던 말의 몫)
      },
    },
  ]);
  const byId = (id) => BATCHES.find((b) => b.id === id) || null;
  /* 고른 차수까지 쌓은 규칙 (앞 차수의 규칙 위에 뒤 차수가 덮어쓴다). 없는 id면 null */
  function upTo(id) {
    const k = BATCHES.findIndex((b) => b.id === id);
    if (k < 0) return null;
    const rules = {};
    const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
    BATCHES.slice(0, k + 1).forEach((b) => Object.keys(b.rules).forEach((key) => { // 한 겹 깊이까지 합친다 (2차 jam 위에 3차 jam을 더한다)
      const v = b.rules[key];
      const merged = isObj(v) && isObj(rules[key]) ? Object.assign({}, rules[key], v) : v;
      if (isObj(v) && isObj(rules[key]) && isObj(v.byFeel) && isObj(rules[key].byFeel)) merged.byFeel = Object.assign({}, rules[key].byFeel, v.byFeel); // 느낌마다 규칙(11차 발라드 · 12차 보사)은 느낌끼리 합친다
      rules[key] = merged;
    }));
    return { id, name: BATCHES[k].name, ids: BATCHES.slice(0, k + 1).map((b) => b.id), rules };
  }
  // 마디마다 정해진 0 ~ 1 (같은 마디는 몇 번 물어도 같은 값: 드럼 · 컴핑 · 베이스가 같은 답을 듣게)
  function barRand(bar, salt = 0) {
    let x = Math.imul((bar | 0) + 0x9e37 + salt * 0x632be5ab, 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  // 늘 치는 필인을 이 마디에서 남길지 (공부를 끄면 늘 남김)
  function keepFill(batch, bar) {
    const k = batch && batch.rules && batch.rules.fillKeep;
    return k == null || barRand(bar, 11) < k;
  }
  const all = () => upTo(BATCHES[BATCHES.length - 1].id); // 배운 것 다 (연주자 모드의 양분, 12-15 밤)
  TT.study = { BATCHES, byId, upTo, all, barRand, keepFill };
})(typeof window !== 'undefined' ? window : globalThis);
