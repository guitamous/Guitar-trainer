"""빠르기와 빽빽함 (12-24, docs/guide.md '느린 곡은 실제의 절반만 친다'): 실제 연주자는 느린 곡에서 얼마나 잘게 치나.
  python3 -I tools/tempo-density.py
- 솔로의 평균 빠르기 묶음마다: 마디당 음 (가운데값 · 사분위) · 음이 놓인 자리 (정박 · 8분 뒷박 · 16분 e · a · 셋잇단 · 그 밖).
- 이어서 8분 느낌(마디에 3 ~ 8음)과 더블타임(9음 넘게)을 어떻게 오가나: 마디 몫 · 솔로마다 몫 · 더블타임이 이어지는 길이 · 솔로를 여덟 토막으로 나눈 흐름.
- 잼 파트너 쪽 같은 잣대 + 느린 곡을 두 배 빠르기로 짓고 접어 보기: node tools/doubletime-gen.js
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/phrase-plan.py의 로더). 원래 음은 저장소에 안 남기고 숫자만.
"""
import os, sys, statistics as st, importlib.util, collections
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

print()
print('8분 느낌 ↔ 더블타임')
def med(xs): return st.median(xs) if xs else float('nan')
for lo, hi in [(0, 75), (75, 95), (95, 115), (115, 150), (150, 200)]:
    S = [so for so in solos.values() if so['tempo'] and lo <= so['tempo'] < hi and so['notes']]
    hist = collections.Counter(); runs = []; trans = collections.Counter(); bars_all = 0; ac_num = 0; ac_n = 0; pos8 = [[0, 0] for _ in range(8)]; per = []
    for so in S:
        cnt = collections.Counter(n['bar'] for n in so['notes'])
        b0, b1 = min(cnt), max(cnt)
        seq = [cnt.get(b, 0) for b in range(b0, b1 + 1)]
        bars_all += len(seq)
        for x in seq: hist[min(20, x)] += 1
        # 빽빽함의 갈래: 쉼(0 ~ 2) · 8분 느낌(3 ~ 8) · 더블타임(9 넘게)
        lab = ['r' if x <= 2 else 'e' if x <= 8 else 'd' for x in seq]
        per.append(sum(1 for x in lab if x == 'd') / len(lab))
        i = 0
        while i < len(lab):
            j = i
            while j + 1 < len(lab) and lab[j + 1] == lab[i]: j += 1
            if lab[i] == 'd': runs.append(j - i + 1)
            i = j + 1
        for a, b in zip(lab, lab[1:]): trans[a + b] += 1
        m = sum(seq) / len(seq)
        for a, b in zip(seq, seq[1:]): ac_num += (a - m) * (b - m); ac_n += 1
        # 솔로를 여덟 토막으로: 더블타임 마디 몫
        for k, x in enumerate(lab):
            t = min(7, int(8 * k / len(lab))); pos8[t][1] += 1; pos8[t][0] += 1 if x == 'd' else 0
    tot = sum(hist.values())
    share = lambda f: 100 * sum(v for k, v in hist.items() if f(k)) / tot
    dd = trans['dd'] / max(1, trans['dd'] + trans['de'] + trans['dr']); ee = trans['ee'] / max(1, trans['ee'] + trans['ed'] + trans['er'])
    print('♩%d ~ %d (솔로 %d · 마디 %d): 마디의 음 수 — 쉼(0 ~ 2음) %.0f%% · 8분 느낌(3 ~ 8음) %.0f%% · 더블타임(9음 넘게) %.0f%% (그 가운데 13음 넘게 %.0f%%)' % (lo, hi, len(S), bars_all, share(lambda k: k <= 2), share(lambda k: 3 <= k <= 8), share(lambda k: k >= 9), share(lambda k: k >= 13)))
    print('    솔로마다 더블타임 마디 몫: 가운데 %.0f%% (사분위 %.0f ~ %.0f%%) · 더블타임이 이어지는 길이: 가운데 %s마디 · 1마디 %.0f%% · 2 ~ 3마디 %.0f%% · 4마디 넘게 %.0f%% · 더블타임 다음 마디도 더블타임 %.0f%% · 8분 느낌 다음 마디도 8분 느낌 %.0f%%' % (100 * med(per), 100 * sorted(per)[len(per)//4], 100 * sorted(per)[(3*len(per))//4], med(runs), 100 * sum(1 for r in runs if r == 1) / max(1, len(runs)), 100 * sum(1 for r in runs if 2 <= r <= 3) / max(1, len(runs)), 100 * sum(1 for r in runs if r >= 4) / max(1, len(runs)), 100 * dd, 100 * ee))
    print('    솔로를 여덟 토막으로 나눈 더블타임 마디 몫: ' + ' · '.join('%.0f%%' % (100 * a / max(1, b)) for a, b in pos8))
