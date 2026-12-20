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
  // 12-17 밤: 담겨 있던 열여섯 가지를 코드째 지웠다 (사용자: "휴지통에 있는것도 싹 삭제해"). 지우기 전 모습은 git 커밋 8fb55e1 · a071c5d · 0bc6332
  const LIST = Object.freeze([
    {
      id: 'score-wheel', name: '악보 위 마우스 휠로 코드 칸 옮기기', where: '악보(진행 줄) 위에서 마우스 휠',
      what: '휠을 아래로 굴리면 다음 코드 칸, 위로 굴리면 앞 칸으로 (, . 키와 같다). 치는 중이면 그 칸으로 건너뛴다',
      code: 'app.js onScoreWheel (inTrash(\'score-wheel\')이면 아무것도 안 하고 페이지가 그대로 굴러간다)', since: '2026-12-19',
      why: '사용자: "휠로 코드진행 왔다갔다하는기능 없애야겠다 자꾸 휠해야할때 마디가 진행되네" (페이지를 굴리려다 칸이 넘어감)',
    },
    {
      id: 'guide-ten', name: '잼 파트너 [텐션] 따로 켜기', where: '지판 아래 잼 파트너 줄, [사이 음] 옆',
      what: '빌려 온 연주자가 박 위에 텐션(9 · 11 · 13)을 친 자리에 같은 갈래의 텐션을 내 코드로. 휴지통에 있는 동안은 [사이 음]이 이 층도 같이 켠다',
      code: 'app.js tenInPass · syncGuide · guidePlan (ten:), guide.js 텐션 층', since: '2026-12-20',
      why: '사용자: "사이음과 텐션은 합치는게 낫나 아닌게낫나?" → 사이 음 · 텐션 · 펜타는 같은 계열(키 안의 색) → "사이음이 일단 직관적이니까 좋다. 합쳐주고"',
    },
  ]);
  const byId = (id) => LIST.find((x) => x.id === id) || null;
  TT.trash = { LIST, byId };
})(typeof window !== 'undefined' ? window : globalThis);
