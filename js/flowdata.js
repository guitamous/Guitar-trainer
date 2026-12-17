/* 리듬 흐름 · 말 사이 자리 옮김 표: tools/lines/flow.py js가 실제 연주(Weimar, 00 STUDY/lines.db)와 편곡 MIDI 드럼에서 뽑는다 (손으로 고치지 않음).
 * phase8 = 8마디 안 마디마다 빽빽함 (솔로 평균 = 1) · phase8Rest = 숨 박 몫 · blues12 = 블루스 12마디 · opening = 솔로 첫 1 ~ 2 · 3 ~ 4마디 · fill = 드럼 필인 마디 · crashAfterFill = 필인 뒤 크래시 마디 ·
 * jump = 새 말 첫 음이 앞 말 끝 음에서 옮겨 가는 반음 [아래, 위, 몫] · jumpUp = 위로 옮기는 몫 · group = 흐름을 뽑은 묶음 (12-17 밤부터 스윙 · 쿨) */
(function (root) {
  root.TT = root.TT || {};
  root.TT.flowData = {"phase8":[0.92,1.08,1.05,1.0,1.02,1.14,1.05,0.88],"phase8Rest":[0.16,0.12,0.12,0.16,0.19,0.12,0.12,0.25],"blues12":[0.85,1.02,0.95,1.03,1.04,1.05,1.06,1.08,1.11,1.21,1.01,0.82],"opening":[0.76,0.93],"jump":[[0,0,0.116],[1,2,0.217],[3,4,0.186],[5,7,0.221],[8,12,0.188],[13,16,0.071]],"jumpUp":0.562,"group":"swingcool","solos":120,"fill":0.86,"crashAfterFill":0.91};
})(typeof window !== 'undefined' ? window : globalThis);
