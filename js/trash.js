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
    Object.freeze({
      id: 'orn',
      name: '꾸밈 (윗음에서 · 반음 아래에서 · 넘었다 돌아오기 · 감싸기)',
      where: '작곡 → [연습] 탭의 꾸밈 · 꾸밈 자리 칩, 단계 연습 4부 꾸밈(6단계)',
      what: '재료 음 앞에 스케일 윗음 · 반음 아랫음을 붙여 그 음으로 들어가요. 착지에만 붙이거나 음마다 붙여요.',
      code: 'js/drill.js 규칙의 appr · at 축 (ornsFor · expand · groupsOf · planTail의 suf), js/app.js drillAxesHTML · drillStages, tests/drill.test.js의 꾸밈 검사, docs/drills.md',
      since: '2026-12-08',
      why: '지금은 3줄 박스에서 가이드톤 · 코드톤을 익히는 단계라 꾸밈은 사치예요 (사용자). 스케일 음을 쓰는 길이 이것 하나라 지우지는 않아요.',
    }),
    // 12-08 밤, 사용자: "직접 고치기부터 밑에 있는 거 싹 다 휴지통으로 던져 버려" — 이 곡 연습 화면에서 [직접 고치기]와 그 아래 것들. 따로따로 꺼낼 수 있게 나눠 넣었다
    Object.freeze({
      id: 'drill-manual',
      name: '연습: 직접 고치기 (박자 정하기 · 박자 · 모양 · 착지 음 길이)',
      where: '작곡 → [연습] 탭 → 이 곡 연습의 칩 아래 [직접 고치기 ▾]',
      what: '박자를 앱이 맞추지 않고 내가 정해요 (하농 방식: 박자 · 2~4음 묶음 · 착지 음 길이를 진행 전체에 똑같이). 맞춤일 때는 가장 빠른 박자를 골라요.',
      code: 'js/drill.js 규칙의 fit · rh · sq · hold 축, js/app.js drillAxesHTML의 manual',
      since: '2026-12-08',
      why: '박자는 앱이 맞추는 게 기본이라 평소엔 안 써요. 넓은 박스의 속도 연습 · 묶음이 필요해지면 꺼내요.',
    }),
    Object.freeze({
      id: 'drill-notes',
      name: '연습: 규칙 한 줄 · 이 칸의 음',
      where: '작곡 → [연습] 탭 → 이 곡 연습의 칩 아래 (규칙 한 줄, 음 이름 · 도수 목록, 바퀴 안내)',
      what: '지금 칸에서 칠 음을 음 이름과 도수로 적어 줘요. 착지는 굵게, 꾸밈음은 흐리게.',
      code: 'js/app.js drillNotesBlock · drillNotesHTML · drillNotesNow',
      since: '2026-12-08',
      why: '칠 음은 지판에 보여요. 글로도 보고 싶어지면 꺼내요.',
    }),
    Object.freeze({
      id: 'drill-tab',
      name: '연습: 악보 보기 (TAB)',
      where: '작곡 → [연습] 탭의 [악보 보기] 단추 (이 곡 연습 · 단계 연습)',
      what: '연습 줄 전체를 TAB 악보로 보여 줘요. 인쇄도 돼요.',
      code: 'js/app.js drillTabOpen · 악보 창(soTab…)',
      since: '2026-12-08',
      why: '지금은 지판을 보고 쳐요. 종이로 뽑거나 줄 전체를 한눈에 보고 싶을 때 꺼내요.',
    }),
    Object.freeze({
      id: 'drill-pass',
      name: '연습: 통과 ✓ · 템포(처음 → 목표) · 템포 사다리',
      where: '작곡 → [연습] 탭의 [통과 ✓] 단추, 템포 칸 둘, 템포 사다리 체크 (이 곡 연습 · 단계 연습)',
      what: '지금 템포로 쳤다고 기록하고, 처음 템포에서 목표 템포까지 바퀴마다 조금씩 올려요.',
      code: 'js/app.js drillPass · drillSetBpm · drillLadder · drillLadderCheck, 곡의 drills[].bpm · done, S.drillDone',
      since: '2026-12-08',
      why: '템포는 위쪽 막대에서 바로 바꿔요. 연습을 기록하며 올려 가고 싶어지면 꺼내요. 숨겨 둔 동안에도 템포 사다리를 켜 둔 연습은 그대로 올라가요.',
    }),
    Object.freeze({
      id: 'drill-keep',
      name: '연습: 내 라인으로 저장 · 학습에서 연습 · 연습 소리',
      where: '작곡 → [연습] 탭 맨 아래 [저장 · 다른 곳에서 연습]',
      what: '연습 줄을 내 라인으로 저장해 학습 모드(키 돌기 · 느리게 시작)에서 쳐요. 연습 소리 체크는 연습 줄을 소리로 들려줄지예요.',
      code: 'js/app.js drillKeepHTML · drillSave, S.drillSound',
      since: '2026-12-08',
      why: '학습 모드로 넘기는 길이라 지금 흐름에서는 안 써요. 연습 소리는 숨기기 전 상태 그대로예요.',
    }),
    Object.freeze({
      id: 'drill-rot',
      name: '연습: 키 돌기 (끔 · 1 · 2 · 4바퀴마다)',
      where: '작곡 → [연습] 탭의 키 칩 아래 [키 돌기]',
      what: '치는 동안 정한 바퀴 수마다 곡이 4도 위 키로 저절로 옮겨 가요 (C → F → B♭ …). 되돌리기 한 번이면 돌기 전 곡, 12키를 돌면 곡과 목표음이 제자리예요.',
      code: 'js/app.js drillKeyTurn · drillSetRotate · rotN · drillNextFit(rot), js/song.js rotateKey · rotated, S.drillRotate, tests/core.test.js의 키 돌기, docs/drills.md',
      since: '2026-12-09',
      why: '만든 날 사용자가 쳐 보고 "연습 같지 않아"라고 했어요. 4도씩 뛰면 손 모양이 통째로 바뀌어요. 같은 날 박스 밀기(박스를 한 프렛씩)를 대신 붙였어요. 숨겨 둔 동안은 돌지 않아요.',
    }),
    Object.freeze({
      id: 'drill-slide',
      name: '연습: 박스 밀기 (끔 · 1 · 2 · 4바퀴마다 · 처음 자리로)',
      where: '작곡 → [연습] 탭의 키 칩 아래 [박스 밀기]',
      what: '치는 동안 정한 바퀴 수마다 고정 박스가 한 프렛 위로 가요. 곡 · 키 · 반주는 그대로예요. 지판 끝에 닿으면 아래로 내려와 12걸음에 처음 자리예요.',
      code: 'js/drill.js cleanBox의 shift · boxSlideShift · boxSlideNext, js/app.js drillSlideTurn · drillSetSlide · slideBox · slideN · drillNextFit(slide), S.drillSlide, tests/drill.test.js의 박스 밀기, docs/drills.md',
      since: '2026-12-09',
      why: '만든 날 사용자가 쳐 보고: "박스든 키든 변조를 주는 거 자체가 안 되겠다." 숨겨 둔 동안은 안 밀리고 박스는 처음 자리예요.',
    }),
    // 12-09 밤, 사용자: "싹 다 휴지통 넣은 다음에 하나씩 꺼내 볼래. 일단 학습이라는 탭을 버려 줘" — 앱을 만드는 까닭(퇴근 뒤에 머리 안 쓰고 즐겁게 치기)에 맞는 것만 다시 꺼내 본다
    Object.freeze({
      id: 'learn-mode',
      name: '학습 모드 (라인 코스 · 내 라인 · 키 돌기 · 느리게 시작)',
      where: '위쪽 모드 단추 [프리 · 작곡 · 학습]의 [학습]',
      what: '클리셰 라인을 레벨 차례(코스)로 익혀요. 라인을 지판과 소리로 보여 주고, 키 돌기 · 느리게 시작 · 한 바퀴씩 혼자로 되풀이해요. 내 라인을 적어 둘 수도 있어요.',
      code: 'js/app.js isLearn · setMode · lick… · learn… · course, js/lines.js, index.html의 모드 단추와 라인 패널, tests/core.test.js의 라인',
      since: '2026-12-09',
      why: '사용자: "싹 다 휴지통 넣은 다음에 하나씩 꺼내 볼래." 프리 모드에서 다시 시작해요. 숨겨 둔 동안 학습 곡 · 내 라인 · 연습 기록은 그대로 남아 있어요. 12-10 밤: 이 안의 \'내 라인 적기\'(지판을 눌러 음을 하나씩 붙이기)를 꺼내 프리 모드의 [멜로디 찍기]로 고쳐 썼어요 (곡에 붙는 멜로디. js/app.js tune…). 학습 모드는 그대로 여기 있어요.',
    }),
    Object.freeze({
      id: 'drill-all',
      name: '작곡의 [연습] 탭 전체 (이 곡 연습 · 단계 연습 · 박스 · 내 박스)',
      where: '작곡 패널의 둘째 탭 [연습]',
      what: '곡의 진행 위에서 앱이 연습 줄을 짜 줘요 (박스 안에서 가이드톤 · 코드톤 · 3·5·7·9를 오르내리기). 지판에 칠 음을 미리 보여 주고 소리로도 들려줘요. 연습은 곡에 붙어 저장돼요.',
      code: 'js/drill.js 전체, js/app.js의 drill… 함수들(drillOn이 꺼지면 다 꺼진다) · lickOverlay의 연습 가지, index.html ltTabDrill · ltDrillPane, tests/drill.test.js, docs/drills.md',
      since: '2026-12-09',
      why: '사용자가 다 쳐 보고: "망했어! 연습 같지 않아!", "그냥 프리 모드로만 해야 하는 것 같아." 음을 다 찍어 줘서 따라 누르는 일만 남았어요. 숨겨 둔 동안 곡에 붙은 연습은 그대로 남아 있어요. 이 탭 안의 다른 휴지통 항목(꾸밈 · 직접 고치기 · 키 돌기 · 박스 밀기 등)은 이 탭을 꺼낸 뒤에 따로 꺼내요.',
    }),
    Object.freeze({
      id: 'now-big',
      name: '큰 코드 칸 (지금 코드 · 목표음 · 다음 코드)',
      where: '위쪽 막대와 지판 사이의 큰 글씨 칸, 설정 창 지판 표시의 [큰 코드 칸 보이기]',
      what: '지금 코드를 아주 크게, 그 옆에 목표음(음 이름 · 줄과 프렛)과 다음 코드를 보여 줘요.',
      code: 'index.html section.now, js/app.js renderStep의 chordNow · nowTarget · nowNext · S.showNow, css .now · .stage.no-now',
      since: '2026-12-09',
      why: '사용자: "큰 코드 보기를 휴지통에 보내고 악보를 위로 올려서 한 줄, 4개 마디 보는 걸로." 지금 코드, 지판, 박을 다 볼 수 없어서 악보 한 줄에 모았어요. 카운트인 글은 그대로 나와요.',
    }),
    Object.freeze({
      id: 'beat-dots',
      name: '박 점 ([시작] 옆 동그라미 넷)',
      where: '위쪽 막대의 [시작] 단추 옆',
      what: '지금 몇째 박인지 동그라미 넷으로 보여 줘요. 첫 박이 조금 커요.',
      code: 'index.html #beats, js/app.js setBeat, css .beats',
      since: '2026-12-09',
      why: '사용자: "거기까지 눈이 안 가." 박은 악보에서 지금 마디의 바탕이 차오르는 것으로 봐요.',
    }),
    Object.freeze({
      id: 'test-song-auto',
      name: '테스트 곡 자동으로 열기 (파일로 열 때)',
      where: '새로 고침할 때 (index.html을 파일로 열었을 때만. 사이트에서는 원래 안 해요)',
      what: '새로 고침하면 테스트 곡(drill-test)을 작곡 모드 · 연습 탭으로 바로 열어요. 연습 탭을 시험하던 동안 쓰던 것이에요.',
      code: 'js/app.js TEST_SONG 덩이, js/presets.js의 drill-test, docs/test-song.md',
      since: '2026-12-09',
      why: '사용자: "새로 고침하면 특정 곡 반복해서 나오게 하는 거 아예 휴지통으로." 이제 새로 열면 마지막에 보던 곡이 프리 모드로 열려요. 테스트 곡은 곡 고르기에서 여전히 열 수 있어요.',
    }),
    Object.freeze({
      id: 'shape-box',
      name: '모양 상자 (상자 끔 · 1번 · 2번 · 1+2 · 2+1)',
      where: '지판 아래 [보기 ▾]의 상자 단추 · 타겟 3·7 / 1·3·5·7 · 1도 줄, 설정 창의 모양 상자, 키보드 B · 3~6',
      what: '타겟(금색)이 지판 전체가 아니라 정한 모양(1번: 3줄 · 2번: 4줄)의 상자 안에만 나오게 해요. 11-28에 만든 것.',
      code: 'js/shapes.js, js/app.js boxNow · lickBoxes · setBox · syncBox(BOX_KEYS) · 키보드 B, index.html boxSeg · boxToneSeg · boxStrSeg · boxSet, docs/shape-box.md, tests/core.test.js의 모양 상자',
      since: '2026-12-08',
      why: '사용자: "상자 끔 1번 2번 이거 삭제해야겠다." 지금은 연습 탭의 박스(4프렛 × 줄 묶음)로 자리를 가둬요. 학습 모드의 라인도 이 코드를 같이 써서 지우지 않고 숨겼어요. 숨겨 둔 동안은 늘 꺼져 있어요.',
    }),
    // 12-10 밤, 사용자: "이거 무슨 게이지 지금 싹 다 휴지통에 집어넣고(?) 타겟음과 습관으로 꾸려 봐도 되겠는데....?!??!" — 만든 날 밤에 넣었다
    Object.freeze({
      id: 'jam-dials',
      name: '잼 파트너 게이지 (간단 ↔ 복잡 · 가이드톤 ↔ 우주 · 말투 비율 · 시퀀스)',
      where: '잼 파트너를 켰을 때 악보 아래 생각 줄 밑의 게이지 줄 ([습관 박물관] 단추는 남아 있어요)',
      what: '잼 파트너가 얼마나 빽빽하게, 코드에서 얼마나 멀리, 어느 말투(비밥 · 노래하듯 · 블루지) 비율로, 시퀀스 습관을 얼마나 칠지를 게이지로 정해요. 가운데면 게이지가 없을 때와 똑같이 쳐요.',
      code: 'index.html #jamDials의 게이지들, js/app.js syncDials · jamDials · S.jamDense · jamOut · jamMix · jamSeq, js/jam.js dialled (dense · out · mix · seq), tests/jam.test.js의 게이지',
      since: '2026-12-10',
      why: '습관을 넣고 사용자가 "엄청나게 음악적이게 됐어. 습관이 답이었나 봐"라고 한 뒤, 게이지 대신 타겟음(지판 아래 단추)과 습관(박물관의 [쓰기])으로 꾸려 보기로 했어요. 숨겨 둔 동안 잼 파트너는 켜 둔 습관 가운데 하나로 말마다 치고, 센 자리는 켜 둔 타겟음으로 가요. 꺼내면 게이지 값대로 돌아가요.',
    }),
    Object.freeze({
      id: 'jam-tech',
      name: '잼 파트너의 주법 (해머링 · 풀링 · 슬라이드 · 벤딩 · 겹음)',
      where: '잼 파트너의 소리 (화면에는 생각 줄의 "벤딩 1 · 슬라이드 1" 글자로만 보였어요)',
      what: '말투마다 드물게 음에 주법을 붙여요: 앞 음에 붙은 한 칸 걸음은 해머링 · 풀링, 끄는 음은 아래에서 밀어 올리는 벤딩이나 미끄러져 들어가는 슬라이드, 길게 끄는 센 음에는 3도 · 6도 아래 음을 겹쳐요.',
      code: 'js/jam.js articulate · dyadOf · STYLES의 tech, js/audio.js jam의 art(bend · slide · legato · dyad), tests/jam.test.js의 주법',
      since: '2026-12-10',
      why: '사용자: "해머링 풀링오프 슬라이드 밴딩 이것도 나중에 특정 습관으로 넣고 지금은 싹 뺄까? 아직 얘 쓰는 건 역시 어색해 ㅋㅋ" 나중에 습관 박물관의 습관으로 다시 넣을 자리예요. 숨겨 둔 동안 잼 파트너는 주법 없이 쳐요.',
    }),
  ]);
  const byId = (id) => LIST.find((x) => x.id === id) || null;
  TT.trash = { LIST, byId };
})(typeof window !== 'undefined' ? window : globalThis);
