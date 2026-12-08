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
      id: 'shape-box',
      name: '모양 상자 (상자 끔 · 1번 · 2번 · 1+2 · 2+1)',
      where: '지판 아래 [보기 ▾]의 상자 단추 · 타겟 3·7 / 1·3·5·7 · 1도 줄, 설정 창의 모양 상자, 키보드 B · 3~6',
      what: '타겟(금색)이 지판 전체가 아니라 정한 모양(1번: 3줄 · 2번: 4줄)의 상자 안에만 나오게 해요. 11-28에 만든 것.',
      code: 'js/shapes.js, js/app.js boxNow · lickBoxes · setBox · syncBox(BOX_KEYS) · 키보드 B, index.html boxSeg · boxToneSeg · boxStrSeg · boxSet, docs/shape-box.md, tests/core.test.js의 모양 상자',
      since: '2026-12-08',
      why: '사용자: "상자 끔 1번 2번 이거 삭제해야겠다." 지금은 연습 탭의 박스(4프렛 × 줄 묶음)로 자리를 가둬요. 학습 모드의 라인도 이 코드를 같이 써서 지우지 않고 숨겼어요. 숨겨 둔 동안은 늘 꺼져 있어요.',
    }),
  ]);
  const byId = (id) => LIST.find((x) => x.id === id) || null;
  TT.trash = { LIST, byId };
})(typeof window !== 'undefined' ? window : globalThis);
