/* 동기 굴리기 표: tools/motif-learn.py가 실제 재즈 솔로(Weimar Jazz Database · ODbL, 전문가 아이디어 표시)에서 뽑는다 (손으로 고치지 않음).
 * imm · far = 아이디어가 바로 앞 · 더 앞(4마디 넘게)의 아이디어를 받는 몫 · chain = 바로 앞을 잇따라 받는 줄 길이 · T = 첫 음 옮김 칸(Tsize 반음) 몫 ·
 * ops = 변주 갈래 몫 (rhythm 리듬 그대로 · contour 윤곽 그대로 · head 앞만 · bend 조금 휜 같은 모양 · transpose 그대로 옮기기 · fit 같은 도수 · repeat 그대로) · seg = 솔로 여덟 토막마다 받는 몫 */
(function (root) {
  root.TT = root.TT || {};
  root.TT.motifData = {"group":"swingcool","ideas":3199,"imm":0.16,"far":0.144,"chain":[[1,0.693],[2,0.198],[3,0.075],[4,0.034]],"T":{"imm":[[0,0.283],[1,0.25],[2,0.146],[3,0.158],[4,0.162]],"far":[[0,0.065],[1,0.204],[2,0.172],[3,0.257],[4,0.302]]},"Tsize":[[0,0],[1,2],[3,4],[5,7],[8,12]],"ops":{"imm":[["rhythm",0.356],["contour",0.239],["head",0.163],["bend",0.114],["transpose",0.056],["fit",0.039],["repeat",0.033]],"far":[["rhythm",0.414],["contour",0.426],["head",0.048],["bend",0.06],["transpose",0.027],["fit",0.024],["repeat",0.003]]},"seg":[0.255,0.281,0.316,0.308,0.333,0.291,0.334,0.318]};
})(typeof window !== 'undefined' ? window : globalThis);
