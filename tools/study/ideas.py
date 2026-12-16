# 공부 16차 (docs/study.md '16차'): 앞 말 받기 — Weimar 스윙 솔로의 생각(IDEA) 표시 · 프레이즈 ↔ 앱(perfdump.js의 JSON)을 같은 잣대로
#   python -I -X utf8 tools/study/ideas.py "<wjazzd.db>" [앱.json …]
# 잣대: '느슨히 같은 모양' = 오르내림이 같고 음정 차 2반음 안 · 간격 차 1/4박 안 (음 자리는 박자표 위 자리: bar · beat · tatum/division)
import sqlite3, sys, json, random, collections, statistics as stt
def sgn(x): return (x > 0) - (x < 0)
def run(a, i, b, j=0):  # a[i:]와 b[j:]가 처음부터 느슨히 같은 모양으로 몇 음 이어지나
    k = 1
    while i + k < len(a) and j + k < len(b):
        da = a[i + k][1] - a[i + k - 1][1]; db = b[j + k][1] - b[j + k - 1][1]
        if sgn(da) != sgn(db) or abs(da - db) > 2 or abs((a[i + k][0] - a[i + k - 1][0]) - (b[j + k][0] - b[j + k - 1][0])) > 0.26: break
        k += 1
    return k
def head(t): b = int(t // 4); return b + 1 if t - 4 * b >= 2.5 else b
def bucket_tr(d): d = abs(d); return '같은 높이' if d == 0 else '1~2' if d <= 2 else '3~5' if d <= 5 else '6~8' if d <= 8 else '9+'
def bucket_dis(d):
    q = round(((d % 4) + 4) % 4 * 2) / 2 % 4
    return '같은 자리' if q == 0 else '두 박' if q == 2 else '한 박' if q in (1, 3) else '반 박'
def pct(c, n): return ' · '.join(f'{k} {100 * v / n:.0f}%' for k, v in c.most_common())
def yard(L, name):  # 이웃한 말 짝 ↔ 멀리 떨어진 말 짝(우연)
    random.seed(7); C, R = [], []
    for seq in L:
        for i in range(1, len(seq)):
            a, b = seq[i - 1], seq[i]
            if len(a) < 3 or len(b) < 3: continue
            C.append((max(run(a, x, b) for x in range(len(a))), run(a, 0, b)))
            j = random.randrange(len(seq))
            if abs(j - i) > 2 and len(seq[j]) >= 3: R.append((max(run(seq[j], x, b) for x in range(len(seq[j]))), run(seq[j], 0, b)))
    for lab, P in (('이웃 말', C), ('우연', R)):
        n = len(P); f = lambda g: 100 * sum(1 for x in P if g(x)) / n
        print(f'  {name} {lab}: 짝 {n} · 처음끼리 3음 넘게 {f(lambda x: x[1] >= 3):.1f}% · 4음 넘게 {f(lambda x: x[1] >= 4):.1f}% · 앞 말 어디와 4음 넘게 {f(lambda x: x[0] >= 4):.1f}% · 5음 넘게 {f(lambda x: x[0] >= 5):.1f}%')
def echo_report(name, pairs):  # pairs: [(앞 말, 받는 말, 받는 말의 자리, 앞 자리)]
    n = len(pairs)
    if not n: return
    tr = collections.Counter(bucket_tr(b[0][1] - a[0][1]) for a, b, s, sp in pairs)
    dis = collections.Counter(bucket_dis(b[0][0] - a[0][0]) for a, b, s, sp in pairs)
    pf = collections.Counter(min(run(a, 0, b), 6) for a, b, s, sp in pairs)
    same = sum(1 for a, b, s, sp in pairs if s is not None and s == sp) / max(1, sum(1 for a, b, s, sp in pairs if s is not None))
    print(f'  {name}: {n} · 음 수 {stt.median(len(b) for a, b, s, sp in pairs)} · 걸친 박 {stt.median(b[-1][0] - b[0][0] for a, b, s, sp in pairs):.1f} · 앞 말 끝에서 {stt.median(b[0][0] - a[-1][0] for a, b, s, sp in pairs):.1f}박 · 자리가 앞 자리와 같음 {100 * same:.0f}%')
    print(f'     첫 음 높이 차: {pct(tr, n)} / 마디 안 자리: {pct(dis, n)} / 처음부터 같은 모양: ' + ' · '.join(f'{k}{"+" if k == 6 else ""}음 {100 * pf[k] / n:.0f}%' for k in sorted(pf)))
db = sqlite3.connect(sys.argv[1])
info = {m: (t, f) for m, t, f in db.execute('select melid, avgtempo, rhythmfeel from solo_info')}
lab = collections.Counter(); real = {'rep': [], 'none': []}; seqs = {(100, 200): [], (200, 330): []}
for melid, (t, f) in info.items():
    if f != 'SWING' or not t or not (100 <= t < 330): continue
    rows = db.execute('select bar, beat, tatum, division, period, pitch from melody where melid=? order by onset', (melid,)).fetchall()
    pos = [(b * per + (bt - 1) + ((ta - 1) / dv if dv else 0), p) for b, bt, ta, dv, per, p in rows]
    ideas = {s: v for s, e, v in db.execute("select start, end, value from sections where melid=? and type='IDEA'", (melid,))}
    phr = [pos[s:e + 1] for s, e in db.execute("select start, end from sections where melid=? and type='PHRASE' order by start", (melid,)) if e < len(pos)]
    starts = [s for s, e in db.execute("select start, end from sections where melid=? and type='PHRASE' order by start", (melid,)) if e < len(pos)]
    for k, rng_ in enumerate(seqs):
        if rng_[0] <= t < rng_[1]: seqs[rng_].append(phr)
    if t >= 260: continue
    for v in ideas.values(): lab['되풀이 #' if v.startswith('#') else '변형 ~' if v.startswith('~') else '없음'] += 1
    H = [head(p[0][0]) for p in phr]
    for k in range(1, len(phr) - 1):
        v = ideas.get(starts[k], '')
        kind = 'rep' if v.startswith('#') and not v[1:2].isdigit() else 'none' if v[:1] not in '#~' else None
        if kind: real[kind].append((phr[k - 1], phr[k], H[k + 1] - H[k], H[k] - H[k - 1]))
print('[실제 Weimar 스윙 100 ~ 260] 생각 표시', sum(lab.values()), ':', pct(lab, sum(lab.values())))
n0 = len(real['rep']) + len(real['none'])
print(f'  새 말의 첫 생각이 되풀이(#): {100 * len(real["rep"]) / n0:.1f}%')
echo_report('받는 말(#)', real['rep']); echo_report('새 말', real['none'])
for r_, L in seqs.items(): yard(L, f'실제 {r_[0]}~{r_[1]}')
for f in sys.argv[2:]:
    ph = json.load(open(f, encoding='utf-8'))
    by = collections.defaultdict(list)
    for p in ph: by[(p['song'], p['seed'])].append(p)
    L, E, N = [], [], []
    for G in by.values():
        G.sort(key=lambda p: p['notes'][0]['t'])
        S = [[(x['t'], x['p']) for x in p['notes']] for p in G]
        L.append(S); H = [head(s[0][0]) for s in S]
        for k in range(1, len(G) - 1):
            (E if G[k].get('echo') else N).append((S[k - 1], S[k], H[k + 1] - H[k], H[k] - H[k - 1]))
    print(f'[앱 {f.replace(chr(92), "/").split("/")[-1]}] 말 {len(ph)} · 받는 말 {100 * sum(1 for p in ph if p.get("echo")) / len(ph):.1f}%')
    echo_report('받는 말', E); echo_report('나머지', N); yard(L, '앱')
