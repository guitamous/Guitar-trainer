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
      rules[key] = isObj(v) && isObj(rules[key]) ? Object.assign({}, rules[key], v) : v;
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
