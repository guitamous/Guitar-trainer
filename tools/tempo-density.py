"""빠르기와 빽빽함 (12-24, docs/guide.md '느린 곡은 실제의 절반만 친다'): 실제 연주자는 느린 곡에서 얼마나 잘게 치나.
  python3 -I tools/tempo-density.py
- 솔로의 평균 빠르기 묶음마다: 마디당 음 (가운데값 · 사분위) · 음이 놓인 자리 (정박 · 8분 뒷박 · 16분 e · a · 셋잇단 · 그 밖).
- 잼 파트너 쪽 같은 잣대 + 느린 곡을 두 배 빠르기로 짓고 접어 보기: node tools/doubletime-gen.js
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/phrase-plan.py의 로더). 원래 음은 저장소에 안 남기고 숫자만.
"""
import os, sys, statistics as st, importlib.util
spec = importlib.util.spec_from_file_location('pp', os.path.join('tools', 'phrase-plan.py')); pp = importlib.util.module_from_spec(spec); spec.loader.exec_module(pp)
solos = pp.ml.load(pp.DB)
bands = [(0, 75), (75, 95), (95, 115), (115, 150), (150, 200)]
for lo, hi in bands:
    S = [so for so in solos.values() if so['tempo'] and lo <= so['tempo'] < hi and so['notes']]
    if not S: continue
    npb = []; pos = {'정박': 0, '8분 뒷박': 0, '16분 e · a': 0, '셋잇단': 0, '그 밖': 0}; tot = 0; swing = 0
    for so in S:
        bars = {}
        for n in so['notes']:
            bars[n['bar']] = bars.get(n['bar'], 0) + 1
            f = n['pos'] % 1.0; tot += 1
            if f < 0.04 or f > 0.96: pos['정박'] += 1
            elif abs(f - 0.5) < 0.04: pos['8분 뒷박'] += 1
            elif abs(f - 0.25) < 0.04 or abs(f - 0.75) < 0.04: pos['16분 e · a'] += 1
            elif abs(f - 1/3) < 0.04 or abs(f - 2/3) < 0.04: pos['셋잇단'] += 1
            else: pos['그 밖'] += 1
        span = max(bars) - min(bars) + 1
        npb.append(sum(bars.values()) / span)
    print('♩%d ~ %d: 솔로 %d · 마디당 음 가운데 %.1f (사분위 %.1f ~ %.1f) · 음의 자리 %s' % (lo, hi, len(S), st.median(npb), sorted(npb)[len(npb)//4], sorted(npb)[(3*len(npb))//4], ' · '.join('%s %.0f%%' % (k, 100 * v / tot) for k, v in pos.items())))
