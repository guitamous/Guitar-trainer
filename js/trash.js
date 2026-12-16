/*
 * trash.js — 휴지통 (2026-12-08): 지우지는 않고 화면에서만 숨겨 둔 기능 목록. 앱 전체에서 같이 쓴다
 *  사용자: "휴지통 모드를 하나 만들게. 이건 이 앱에서 글로벌한 거야. 그럼 기능을 숨겨 주면 돼 …
 *           그다음에 내가 기능 추가해 보자!! 하면 휴지통 먼저 한번 뒤지고 시작하는 거야"
 *  - 여기 적힌 기능은 코드 · 테스트는 그대로 두고 화면에서만 뺀다. 이미 만들어 둔 것(그 기능을 쓴 연습 등)은 계속 돌아간다
 *  - 설정 창의 '휴지통'에서 기기마다 꺼내 쓸 수 있다 (app.js: inTrash(id) · S.trashOut)
 *  - 새 기능을 만들기 전에 이 목록부터 본다: 비슷한 게 이미 있으면 꺼내서 고친다
 *  - 넣을 때: 아래 LIST에 한 줄 + 화면 쪽에서 inTrash('id')로 가린다. 완전히 지울 때는 code에 적힌 곳을 지우고 이 줄도 뺀다
 *  LIST: [{ id, name, where(화면에서 있던 자리), what(무엇을 하는 기능), code(코드가 있는 곳), since, why(넣은 까닭) }]
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const LIST = Object.freeze([
    // 12-11, 사용자: "일단 11 12 13 1~9 다 지워도 될것같은데 공용부분남기고 잘 걷어내줄래" · "10번 지워버리고" — 꾸밈 · 작곡의 [연습] 탭(직접 고치기 · 규칙 한 줄 · 악보 · 통과 ·
    //  내 라인으로 저장 · 키 돌기 · 박스 밀기) · 학습 모드 · 큰 코드 칸 · 박 점 · 테스트 곡 자동으로 열기를 코드째 지웠다. 지우기 전 모습은 커밋 8ae5973
    Object.freeze({
      id: 'shape-box',
      name: '모양 상자 (상자 끔 · 1번 · 2번 · 1+2 · 2+1)',
      where: '지판 아래 [보기 ▾]의 상자 단추 · 타겟 3·7 / 1·3·5·7 · 1도 줄, 설정 창의 모양 상자, 키보드 B · 3~6',
      what: '타겟(금색)이 지판 전체가 아니라 정한 모양(1번: 3줄 · 2번: 4줄)의 상자 안에만 나오게 해요. 11-28에 만든 것.',
      code: 'js/shapes.js, js/app.js boxNow · setBox · syncBox(BOX_KEYS) · 키보드 B, index.html boxSeg · boxToneSeg · boxStrSeg · boxSet, docs/shape-box.md, tests/core.test.js의 모양 상자',
      since: '2026-12-08',
      why: '사용자: "상자 끔 1번 2번 이거 삭제해야겠다." 그때는 연습 탭의 박스(4프렛 × 줄 묶음)로 자리를 가뒀고, 학습 모드의 라인도 이 코드를 같이 써서 지우지 않고 숨겼어요 (연습 탭 · 학습 모드는 12-11에 지웠어요). 숨겨 둔 동안은 늘 꺼져 있어요.',
    }),
    // 12-10 밤, 사용자: "이거 무슨 게이지 지금 싹 다 휴지통에 집어넣고(?) 타겟음과 습관으로 꾸려 봐도 되겠는데....?!??!" — 만든 날 밤에 넣었다
    Object.freeze({
      id: 'jam-dials',
      name: '잼 파트너 게이지 (가이드톤 ↔ 우주 · 말투 비율 · 시퀀스)', // 간단 ↔ 복잡은 12-13에 꺼냄 (사용자: "잼파트너 복잡 단순 게이지 휴지통에서 살려내자!!"): 잼 줄에 늘
      where: '잼 파트너를 켰을 때 악보 아래 생각 줄 밑의 게이지 줄 ([습관 박물관] 단추는 남아 있어요)',
      what: '잼 파트너가 코드에서 얼마나 멀리, 어느 말투(비밥 · 노래하듯 · 블루지) 비율로, 시퀀스 습관을 얼마나 칠지를 게이지로 정해요. 가운데면 게이지가 없을 때와 똑같이 쳐요.',
      code: 'index.html #jamDials의 게이지들, js/app.js syncDials · jamDials · S.jamDense · jamOut · jamMix · jamSeq, js/jam.js dialled (dense · out · mix · seq), tests/jam.test.js의 게이지',
      since: '2026-12-10',
      why: '습관을 넣고 사용자가 "엄청나게 음악적이게 됐어. 습관이 답이었나 봐"라고 한 뒤, 게이지 대신 타겟음(지판 아래 단추)과 습관(박물관의 [쓰기])으로 꾸려 보기로 했어요. 숨겨 둔 동안 잼 파트너는 켜 둔 습관 가운데 하나로 말마다 치고, 센 자리는 켜 둔 타겟음으로 가요. 꺼내면 게이지 값대로 돌아가요.',
    }),
    // 12-13, 사용자: "지금 이렇게 만들어놓으니까 기록열기가 필요없어진것같기도 한데 어때???? 그냥 줄나오는거 말고 바로 기록열기안에 멜로디 나오게끔 해버릴까??"
    Object.freeze({
      id: 'rec-open',
      name: '기록 열기 · 기록 닫기 (기록을 따로 곡으로 열기)',
      where: '잼 파트너 줄의 [● 기록 중] · 테이크 단추 옆',
      what: '쌓인 기록을 진행을 이어 붙인 새 곡으로 열어 멜로디 찍기로 보여 줘요 (테이크마다 색 · 여러 줄 · [기록 닫기]로 원래 곡). 12-12 밤에 만든 것.',
      code: 'js/app.js recOpen · recClose · recView · recViewing, index.html #jdRecOpen, js/licks.js tuneOfTicks (tests/jam.test.js의 기록)',
      since: '2026-12-13',
      why: '테이크의 멜로디가 원래 곡의 악보에 바로 나오고 ◀ ▶ · , . 로 테이크를 오가게 되어서, 따로 곡을 여는 단계가 필요 없어졌어요. 꺼내면 단추가 돌아와요.',
    }),
    // 12-13, 사용자: "곡선택 모달에서 밑에 편집해서 쓰기 이거 없애버려 작곡모드랑 기능이 겹치잖아"
    Object.freeze({
      id: 'pick-edit',
      name: '편집해서 쓰기… (곡 고르기 창)',
      where: '곡 고르기 창 아래 [이 진행으로 곡 시작] 왼쪽 (그 자리에는 [새 빈 곡])',
      what: '고른 진행을 진행 편집 창에서 고친 다음 곡으로 시작해요.',
      code: 'js/picker.js edit · opts.onEdit, js/app.js openPicker의 onEdit → openEditor, index.html #pkEdit, js/prog-editor.js',
      since: '2026-12-13',
      why: '작곡 모드에서 코드를 붙이고 고치는 일과 겹쳐서요. 진행 편집 창 자체는 다른 데서도 써서 남아 있어요.',
    }),
    // 12-13, 사용자: "전체반복에서 한번으로 가는기능은 절대 안쓴다 없애버리자 / 기본은 무조건 전체반복 / 구간반복은 시프트로 구간 설정하면 무조건 구간반복"
    Object.freeze({
      id: 'repeat-seg',
      name: '재생 방식 단추 (전체 반복 · 구간 반복 · 한 번)',
      where: '위쪽 막대 [잼 파트너] 오른쪽',
      what: '곡 끝에서 처음으로 계속 · 고른 구간만 · 끝까지 한 번 치고 멈추기를 단추로 골라요.',
      code: 'js/app.js renderRepeat · repeatSeg 누르기 · sched.once, index.html #repeatSeg',
      since: '2026-12-13',
      why: '한 번은 안 쓰고, 구간 반복은 Shift로 구간을 고르면 저절로 되게 해서 단추가 필요 없어졌어요. 숨겨 둔 동안은 늘 전체 반복, 구간을 고르면 구간 반복, 처음부터 끝까지를 구간으로 고르면 한 번 치고 멈춰요.',
    }),
    // 12-13, 사용자: "비밥숨 1박 · 새 말 · 6~12프렛 자리 (1프렛 내려감) · 문장: 고조 → 유지 … 이거 설명하는거 일단 없애야겠다 전혀 안읽혀"
    Object.freeze({
      id: 'jam-mind',
      name: '잼 파트너의 생각 줄 (말마다 말투 · 숨 · 자리 · 문장 틀 · 겨냥)',
      where: '악보 아래 한 줄, 설정 창 [잼 파트너]의 "잼 파트너의 생각을 악보 아래에 보이기"',
      what: '잼 파트너가 말을 칠 때마다 어떤 말투 · 숨 · 손 자리 · 문장 틀 · 규칙 · 타겟음으로 치는지 글로 보여 줘요. 12-10 오후에 만든 것.',
      code: 'js/app.js syncMind · showMind · mindRest · mindLine, js/jam.js describe, index.html #jamMindLine · #jamMind',
      since: '2026-12-13',
      why: '글이 길고 빨리 바뀌어서 치면서는 읽히지 않아요. [방금 들은 말 복사](설정)는 그대로 써요.',
    }),
    // 12-13, 사용자: "박스만들기는 휴지통으로 가고"
    Object.freeze({
      id: 'box-lab',
      name: '박스 만들기 (지판 칸을 눌러 박스 · 좌표 복사 · 목록 · 파일로 받기)',
      where: '지판 아래 [박스 만들기] 줄 (프리)',
      what: '지판 칸을 눌러 나만의 박스를 만들고, 그 안에서만 타겟(금색 점 · 다음 코드 고리)이 나오게 해요. 좌표로 복사 · 목록에 넣기 · 파일로 받기. 12-09 밤에 만든 것.',
      code: 'js/app.js labOn · labEdit · renderBoxLab · labBoxes · S.boxLab, index.html #boxLab',
      since: '2026-12-13',
      why: '잼 파트너의 손 자리 고정(1번 폼 · 박스)과 겹쳐서요. 숨겨 둔 동안은 만들어 둔 박스도 안 써요 (지우지는 않아요).',
    }),
    // 12-13, 사용자: "도수칩 가이드톤 빼고는 다 정리해버리자.. 자동 코드톤 가이드톤 이렇게 3개만 있으면 될것같다"
    Object.freeze({
      id: 'target-degrees',
      name: '타겟음 도수마다 켜고 끄기 (근음 · 3 · 5 · 7 · 9 · 11 · 13도)',
      where: '잼 파트너 줄 오른쪽 [타겟음] (지금은 자동 · 코드톤 · 가이드톤 셋)',
      what: '잼 파트너가 센 자리에 앉는 도수 · 지판의 금색 점을 도수마다 켜고 꺼서 조합해요 (예: 3 · 7 · 9). 고르면 타겟음은 그 조합(직접)이 돼요.',
      code: "js/app.js #tgtSeg 처리 · S.targetSet · S.targetMode 'custom', index.html #tgtSeg",
      since: '2026-12-13',
      why: '자동(컴핑과 같은 색) · 코드톤 · 가이드톤 셋이면 된다고 해서요. 코드(S.targetSet · 잼 파트너의 targets)는 그대로예요.',
    }),
    // 12-15 밤, 사용자: "곡을 넣는거에따라서 발전이 잘된다는건 확인했으니 테스트용 차수는 굳이 나누지 않아도 괜찮아 공부끔 1차 2차 다 합쳐서(?) 연주자모드의 양분으로 잘 써줘"
    Object.freeze({
      id: 'study-seg',
      name: '공부 차수 칸 (공부 끔 · 1차 · 2차 …)',
      where: '위쪽 막대 [연주자 | 머신] 오른쪽',
      what: '실제 밴드 편곡 · 솔로에서 배운 것(docs/study.md)을 차수마다 켜고 꺼서 번갈아 들어 봐요. 차수는 쌓여요 (2차 = 1차 + 2차). 12-15 밤에 만든 것.',
      code: 'js/app.js renderStudySeg · studyNow · S.study, index.html #studySeg, js/study.js upTo · all',
      since: '2026-12-15',
      why: '곡을 넣을수록 좋아지는 게 확인돼서, 차수를 나눠 견주지 않고 배운 것을 다 연주자 모드에 쓰기로 했어요. 숨겨 둔 동안 연주자 모드는 배운 것을 늘 다 쓰고, 머신은 예전 그대로(내 설정 그대로)예요. 꺼내면 칸에서 고른 차수가 연주자 · 머신 둘 다에 쓰여요 (예전처럼).',
    }),
    // 12-16, 사용자: "그 기타소리 최근에 넣었잖아? 다 별로고 그냥 원래 사인파였나 그거 합성소리가 제일좋더라고 기타소리 싹 빼자" → 휴지통을 먼저 제안 → "기타소리빼기 좋아"
    Object.freeze({
      id: 'guitar-tones',
      name: '기타 줄 소리 (컴핑 · 잼 파트너)',
      where: '설정 창 → 소리의 [컴핑 소리] · [잼 파트너 소리] 칸',
      what: '컴핑을 튕긴 기타 줄 소리(손가락 아치탑 · 긁기 나일론)로, 잼 파트너를 기타 줄 셋(따뜻하게 · 재즈 아치탑 · 나일론) 가운데 하나로 쳐요. 휴지통에 있는 동안은 둘 다 예전 합성 소리예요.',
      code: 'js/audio.js GTR_TONES · pluckSamples · gtrNote · _jamGtr · _pluck, js/app.js compTone · jamTone (compToneNow · jamToneNow · renderTones), js/comp.js strokeOf · brightOf (오른손), index.html #compTone · #jamTone',
      since: '2026-12-16',
      why: '12-14에 컴핑 · 잼 파트너에 기타 줄 소리를 넣었는데, 사용자가 들어 보고 예전 합성 소리가 제일 좋다고 했어요.',
    }),
    // 12-16 밤, 사용자: "우리 연주자모드에 몰빵한것같아 실시간 생성기능을 없애고 ( 6번줄모드 5번줄모드 등 ) 아예 주문서에서 시작하는거로 하면 어떨까" → 머신은? "그래 휴지통으로 보내"
    Object.freeze({
      id: 'perf-machine',
      name: '머신 모드 ([연주자 | 머신] 칸)',
      where: '위쪽 막대 [연주자 모드] 오른쪽 [연주자 | 머신]',
      what: '머신: 공부한 것을 안 쓰고, 게이지 · 손 자리 · 타겟음 · 박물관 [쓰기]로 잼 파트너가 실시간으로 짓게 해요 (12-15에 연주자와 나눔).',
      code: 'js/app.js perfOn · machineGone · syncPerf · #perfSeg · machineDials, index.html #perfSeg',
      since: '2026-12-16',
      why: '연주자 모드를 주문서에서 시작하는 하나로 모았어요. 숨겨 둔 동안은 늘 연주자예요. 꺼내면 [연주자 | 머신]이 돌아오고 머신은 예전 그대로 쳐요.',
    }),
    // 12-16 밤, 사용자: "간단 복잡 단어 문장 이런것도 없애든지 주문서 안으로 넣을껀 넣고"
    Object.freeze({
      id: 'live-gauges',
      name: '잼 파트너 게이지 (단어 ↔ 문장 · 간단 ↔ 복잡 · 자동)',
      where: '잼 파트너 줄의 [단어 ↔ 문장] · [간단 ↔ 복잡] 게이지와 [자동]',
      what: '잼 파트너가 저장한 문장을 꺼내 칠 몫, 말마다 칠 리듬(2분 ~ 16분)의 확률을 치는 중에 손으로 정해요. 연주자 모드에서는 간단 ↔ 복잡이 판이 정한 자리를 보여 주기만 했어요.',
      code: 'js/app.js syncDials (jdSentW · jdDense · jdDenseAuto) · S.jamSentW · S.jamDense · S.jamDenseAuto · denseAutoShow, index.html #jdSentWrap · #jdDenseWrap · #jdDenseAuto',
      since: '2026-12-16',
      why: '세기는 주문서의 [세기]로 옮겼어요 (판 전체의 기울기). 숨겨 둔 동안 연주자 모드는 문장 꺼내 치기 없이 판이 정한 리듬대로 쳐요. 꺼내면 예전처럼 게이지가 들어가요.',
    }),
    // 12-16 밤, 사용자: "응 박물관이 끄고키는게 큰 의미는 없을것같아 자료가 많아져서 네가 관리해줘야겠어"
    Object.freeze({
      id: 'museum-use',
      name: '박물관의 켜고 끄기 ([쓰기] · 전체 켜기 · 끄기)',
      where: '습관 박물관의 줄마다 [쓰기] 칸, 위의 [전체 켜기] · [전체 끄기]',
      what: '잼 파트너가 어느 단어 · 문장 틀 · 규칙을 쓸지 내가 켜고 꺼요.',
      code: 'js/app.js renderMuseum (can · habitSet · hmAllOn · hmAllOff) · habitOn · S.jamHabitsOff · S.jamHabitsOn · perfDials(MANAGED_HABITS)',
      since: '2026-12-16',
      why: '단어가 많아져서 Claude가 공부 결과로 관리하기로 했어요. 숨겨 둔 동안 박물관은 듣고 구경하는 곳이고, 잼 파트너는 처음부터 켜져 있는 묶음(공부 차수를 잴 때와 같은 것)을 써요. 흐린 줄은 지금 안 쓰는 것이에요.',
    }),
    // 12-16 밤, 사용자: "끝은 1도음도 삭제해야지"
    Object.freeze({
      id: 'end-tonic',
      name: '[끝은 1도음]',
      where: '잼 파트너 줄 타겟음 칸 옆 [끝은 1도음]',
      what: '곡이 토닉으로 끝나면 맨 마지막 코드의 타겟(금색 점)을 키의 1도음 하나로, 잼 파트너도 곡의 끝에서 1도음으로 앉아요.',
      code: 'js/app.js S.endTonic · endTonicOn · #endTonic, js/jam.js FINALS · KN.endTonic',
      since: '2026-12-16',
      why: '라인을 바꾸는 칩이라 뺐어요. 숨겨 둔 동안 내 타겟은 마지막 코드도 다른 코드처럼, 잼 파트너의 마무리는 공부를 잴 때처럼 맡겨요 (켜 둔 채). 꺼내면 예전처럼 칩대로.',
    }),
    // 12-16 밤, 사용자: "타겟음 자동은 없애도 되지 이제 자동이 분리되었으니 ㅋㅋ"
    Object.freeze({
      id: 'target-auto',
      name: '타겟음 [자동]',
      where: '지판 줄 타겟음 [자동 | 코드톤 | 가이드톤]의 [자동]',
      what: '잼 파트너가 3 · 7도에 더해 그 칸에서 컴핑이 누르는 텐션도 짚게 해요 (지판의 금색 점은 3 · 7도 그대로).',
      code: "js/app.js S.targetMode 'auto' · compChordFor의 autoTgt · targetName, index.html #tgtMode [data-tmode=auto]",
      since: '2026-12-16',
      why: '연주자 모드의 잼 파트너가 타겟음 칩을 안 보게 되어서(주문서), 내 진주에는 가이드톤과 같았어요. 숨겨 둔 동안 자동이었으면 가이드톤으로 봐요. 꺼내면 예전처럼.',
    }),
  ]);
  const byId = (id) => LIST.find((x) => x.id === id) || null;
  TT.trash = { LIST, byId };
})(typeof window !== 'undefined' ? window : globalThis);
