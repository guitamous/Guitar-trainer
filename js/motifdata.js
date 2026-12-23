/* 동기 굴리기 표: tools/motif-learn.py가 실제 재즈 솔로(Weimar Jazz Database · ODbL, 전문가 아이디어 표시)에서 뽑는다 (손으로 고치지 않음).
 * imm · far = 아이디어가 바로 앞 · 더 앞(번호로 적힌 것)의 아이디어를 받는 몫 · chain = 바로 앞을 잇따라 받는 줄 길이 · T = 첫 음 옮김 칸(Tsize 반음) 몫 ·
 * ops = 변주 갈래 몫 (rhythm 리듬 그대로 · contour 윤곽 그대로 · head 앞만 · bend 조금 휜 같은 모양 · transpose 그대로 옮기기 · fit 같은 도수 · repeat 그대로) · seg = 솔로 여덟 토막마다 받는 몫 ·
 * pos = 문장을 여는 아이디어 · 문장 안에서 시작하는 아이디어가 바로 앞을 받는 몫 (imm의 몇 배) · glue = 바로 앞의 변주 가운데 쉬지 않고 붙여 말한 몫 · farBack = 더 앞을 받을 때 몇 박 앞인가 (가운데).
 * 12-23 밤: '~' 표시는 '더 앞을 받음'이 아니라 '앞에 바로 붙음'이었다 — far 0.144 → 번호 참조만 (motif-learn.py 머리글) */
(function (root) {
  root.TT = root.TT || {};
  root.TT.motifData = {"group":"swingcool","ideas":3199,"imm":0.185,"far":0.018,"chain":[[1,0.651],[2,0.222],[3,0.085],[4,0.041]],"T":{"imm":[[0,0.277],[1,0.275],[2,0.148],[3,0.169],[4,0.132]],"far":[[0,0.126],[1,0.186],[2,0.142],[3,0.215],[4,0.332]]},"Tsize":[[0,0],[1,2],[3,4],[5,7],[8,12]],"ops":{"imm":[["rhythm",0.358],["contour",0.221],["head",0.142],["bend",0.129],["transpose",0.068],["fit",0.047],["repeat",0.034]],"far":[["rhythm",0.387],["contour",0.373],["head",0.12],["bend",0.04],["transpose",0.027],["fit",0.053],["repeat",0.0]]},"seg":[0.21,0.179,0.201,0.182,0.241,0.176,0.212,0.227],"pos":[0.755,1.574],"glue":0.219,"farBack":112};
})(typeof window !== 'undefined' ? window : globalThis);
