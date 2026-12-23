"""문장의 시간 곡선을 시작 높이마다 (12-23 밤, docs/guide.md '마디를 고르면서 바로 음까지 짓기'): 실제 문장은 어디서 시작하느냐에 따라 어떻게 흘러가나.
  python3 -I tools/phrase-traj.py
- 전문가 문장(음 넷부터)을 첫 음 높이(그 솔로 음 가운데값에서 반음)로 다섯 묶음: 7반음 넘게 아래 · 3 ~ 7 아래 · 가운데 · 3 ~ 7 위 · 7 넘게 위.
- 묶음마다: 문장을 시간으로 여섯으로 나눈 자리에서 울리는 음의 높이 (첫 음 기준, 평균 · 가운데값) · 첫 음보다 위 · 아래로 간 폭 · 음 수 · 길이 · 음폭 · 첫 음 위로 2 · 5반음 넘게 가는 문장 몫.
- 잼 파트너 쪽 같은 잣대: BINS=1 node tools/phrase-dash.js
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/phrase-plan.py의 로더 · 곡선). 원래 음은 저장소에 안 남기고 숫자만.
"""
import sys, os, statistics as st, importlib.util, io
spec = importlib.util.spec_from_file_location('pp', os.path.join('tools', 'phrase-plan.py')); pp = importlib.util.module_from_spec(spec); spec.loader.exec_module(pp)
solos = pp.ml.load(pp.DB)
BINS = [(-99, -7), (-7, -3), (-3, 3), (3, 7), (7, 99)]
rows = {b: [] for b in BINS}
for mid, so in solos.items():
    if not so['notes']: continue
    med = st.median([n['p'] for n in so['notes']])
    for p in pp.phrases_of(so):
        ns = p['ns']
        if len(ns) < 4: continue
        h = ns[0]['p'] - med
        c = pp.curve(p)
        xs = [n['p'] for n in ns]; mx, mn = max(xs), min(xs)
        for b in BINS:
            if b[0] <= h < b[1]:
                rows[b].append((c, mx - xs[0], xs[0] - mn, len(xs), p['len'], (mx - mn)))
for b in BINS:
    R = rows[b]
    if not R: continue
    mean = [sum(r[0][k] for r in R) / len(R) for k in range(7)]
    medc = [st.median([r[0][k] for r in R]) for k in range(7)]
    print('%s ~ %s  문장 %d · 시간 곡선 평균 %s · 가운데 %s · 첫 음 위로 가운데 %s · 아래로 %s · 음 수 %s · 길이 %.1f초 · 음폭 %s · 첫 음 위로 2반음 넘게 가는 문장 %.0f%% · 5반음 넘게 %.0f%%' % (b[0], b[1], len(R), ' '.join('%+.1f' % x for x in mean), ' '.join('%+d' % x for x in medc), st.median([r[1] for r in R]), st.median([r[2] for r in R]), st.median([r[3] for r in R]), st.median([r[4] for r in R]), st.median([r[5] for r in R]), 100 * sum(1 for r in R if r[1] > 2) / len(R), 100 * sum(1 for r in R if r[1] > 5) / len(R)))
