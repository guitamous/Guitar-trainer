"""공부의 뼈대 ② 프로필 · 조합 (12-16 밤, docs/study.md '공부의 뼈대'): 실제 솔로를 잣대로 재서 '무엇의 조합인가'로 쪼갠다.
  python3 -I tools/study/profiles.py <wjazzd.db>   → js/profiles.js (손으로 고치지 않음) + 효과 표
- 솔로마다 잣대 한 벌 (axes.py) → 잣대마다 값 = 바탕 + 시대 효과(스윙 시대) + 빠르기 효과(느림 · 빠름) + 느낌 효과(라틴) 를 맞춘다 (솔로마다 한 표, 음 수로 무게).
  묶음마다 따로 평균을 내면 스윙 시대 느린 곡(8개) · 라틴(23개)처럼 적은 묶음이 흔들려서, 효과를 다른 묶음과 함께 배워 빌려 쓴다 (사용자: "서로서로 잘게 쪼개서 뭐의 조합으로").
- 맥락마다 목표 = 바탕 + 효과들 (앱의 맥락: 느낌 swing · latin × 시대 swing · bebop × 빠르기 slow < 90 · mid · fast > 170)
"""
import sys, os, json, math, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from axes import AXES, KEYS, weimar, measure

APP_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FACTORS = ['era_swing', 'slow', 'fast', 'latin']
NAMES = {'era_swing': '스윙 시대', 'slow': '느림 (90 아래)', 'fast': '빠름 (170 넘게)', 'latin': '라틴 느낌'}
band = lambda b: 'slow' if b < 90 else 'mid' if b <= 170 else 'fast'

def design(s):
    b = band(s['bpm'])
    return [1.0, 1.0 if s['era'] == 'swing' else 0.0, 1.0 if b == 'slow' else 0.0, 1.0 if b == 'fast' else 0.0, 1.0 if s['feel'] == 'latin' else 0.0]

def solve(A, y):
    n = len(A)
    M = [row[:] + [y[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        if abs(M[p][c]) < 1e-12: return None
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for k in range(c, n + 1): M[r][k] -= f * M[c][k]
    return [M[i][n] / M[i][i] for i in range(n)]

def fit(rows, key, ridge=0.5):
    """가중 최소제곱 (작은 릿지: 적은 묶음의 효과가 튀지 않게)"""
    X = []; Y = []; Wt = []
    for s, m in rows:
        v = m.get(key)
        if v is None: continue
        X.append(design(s)); Y.append(v); Wt.append(math.sqrt(len(s['notes'])))
    k = len(FACTORS) + 1
    A = [[0.0] * k for _ in range(k)]; b = [0.0] * k
    for x, y, w in zip(X, Y, Wt):
        for i in range(k):
            b[i] += w * x[i] * y
            for j in range(k): A[i][j] += w * x[i] * x[j]
    tot = sum(Wt) or 1
    for i in range(1, k): A[i][i] += ridge * tot / 100
    beta = solve(A, b)
    return beta, len(Y)

def main():
    dbp = sys.argv[1]
    W = weimar(dbp)
    rows = [(s, m) for s, m in ((s, measure(s)) for s in W) if m]
    print(f'솔로 {len(rows)}개를 잣대 {len(KEYS)}개로')
    model = {}
    for key, name, grp in AXES:
        beta, n = fit(rows, key)
        if beta: model[key] = beta
    # 효과 표 (사람이 읽게): 바탕(비밥 이후 · 보통 빠르기 · 스윙 느낌)과 효과
    print('\n잣대'.ljust(22) + '바탕'.rjust(8) + ''.join(NAMES[f][:7].rjust(10) for f in FACTORS))
    for key, name, grp in AXES:
        b = model.get(key)
        if not b: continue
        print(f'{name[:18]:20}{b[0]:8.1f}' + ''.join(f'{b[i + 1]:+10.1f}' for i in range(len(FACTORS))))
    # 맥락마다 목표
    ctx = {}
    for feel in ('swing', 'latin'):
        for era in ('swing', 'bebop'):
            for bd in ('slow', 'mid', 'fast'):
                x = [1.0, 1.0 if era == 'swing' else 0.0, 1.0 if bd == 'slow' else 0.0, 1.0 if bd == 'fast' else 0.0, 1.0 if feel == 'latin' else 0.0]
                ctx[f'{feel}|{era}|{bd}'] = {k: round(sum(a * c for a, c in zip(x, model[k])), 2) for k in model}
    cells = collections.Counter(f"{s['feel']}|{s['era']}|{band(s['bpm'])}" for s, m in rows)
    data = {'axes': [{'key': k, 'name': n, 'group': g} for k, n, g in AXES], 'factors': [{'key': f, 'name': NAMES[f]} for f in FACTORS],
            'model': {k: [round(v, 3) for v in b] for k, b in model.items()}, 'targets': ctx, 'cells': dict(cells), 'source': 'Weimar Jazz Database (ODbL 1.0): 4/4 솔로의 잣대 값만'}
    out = os.path.join(APP_DIR, 'js', 'profiles.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('/* 공부의 뼈대 ② 프로필 (12-16 밤, docs/study.md): 실제 솔로를 잣대로 재서 바탕 + 효과(스윙 시대 · 느림 · 빠름 · 라틴)로 쪼갠 것과 맥락마다 목표.\n'
                ' * tools/study/profiles.py가 만든다. 손으로 고치지 않는다. 잣대는 tools/study/axes.py */\n'
                '(function (root) { (root.TT = root.TT || {}).profiles = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n')
    print('\n→ js/profiles.js · 맥락', len(ctx), '· 묶음마다 솔로', dict(cells))

if __name__ == '__main__':
    main()
