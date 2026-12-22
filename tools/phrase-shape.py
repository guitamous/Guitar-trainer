"""문장 짜임 공부 (12-22 회사, docs/guide.md '문장 짜임 공부'): 실제 솔로의 문장은 어디서 시작하고 · 어디서 · 어떻게 끝나고 · 얼마나 긴가. 잼 파트너의 문장을 우리 것으로 짓기 위한 기초.
  python -I tools/phrase-shape.py          # 멀리서 (아무 음과 견준 배 · 빠르기를 맞춘 악기 비교)
  python -I tools/phrase-shape.py show     # 가까이서: 문장 셋을 음마다 (마디 · 박 · 음 · 길이 · 코드 · 도수) — 화면에만, 저장소엔 안 남긴다
  python -I tools/phrase-shape.py more     # 2판 (12-22 점심): 쉼 · 문장 안 높낮이 · 짧은 말과 긴 말 (같은 솔로 안 기준) — 잼 파트너 쪽은 node tools/phrase-gen.js
사용자 (12-22): "2번은 연주자가 왜 이런연주를 했을까?를 같이 분석해서 연주자 의지하지 않고 우리 생성 알고리즘을 만들어나가면 안돼??? 그러면 연주자가 달라지는건 상관없잖아"
  → "우리 알고리즘으로 설계할때는, 멀리서도 보고, 하나하나씩도 뜯어봐...! 느려도 다 이해하면서 천천히가자 우리는 기초부터 탄탄하게 잡아야해"
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/motif-learn.py load), 전문가가 끊은 문장 (sections PHRASE). 박 자리는 자료의 박 · 타툼 그대로 (다시 맞추지 않는다: 12-20에 문장 하나를 손으로 읽다 셋잇단을 잘못 본 일이 있어서).
- 비교 기준: '아무 음' (같은 솔로들의 모든 음). 문장 첫 음 · 끝 음이 아무 음과 다르면 그게 문장이라서 생긴 것.
"""
import sys, os, sqlite3, collections, statistics as st, importlib.util, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
spec = importlib.util.spec_from_file_location('ml', os.path.join('tools', 'motif-learn.py')); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
DB = os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db')
solos = ml.load(DB)
c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
inst = {m: i for m, i in c.execute('select melid, instrument from solo_info')}
pct = lambda a, b: 100 * a / max(1, b)

if len(sys.argv) > 1 and sys.argv[1] == 'more':  # 2판: 쉼 · 문장 안 높낮이 · 짧은 말과 긴 말
    import random, math
    med = lambda xs: st.median(xs) if xs else float('nan')
    form = collections.defaultdict(dict)  # melid → bar → form 글 (A1 · B …) 바뀌는 마디
    for m, bar, beat, f in c.execute("select melid, bar, beat, form from beats where form is not null and form != ''"):
        form[m].setdefault(bar, f)
    random.seed(3)
    med = lambda xs: st.median(xs) if xs else float('nan')
    def q(xs, p): xs = sorted(xs); return xs[int(p * (len(xs) - 1))] if xs else float('nan')
    def spearman(a, b):
        ra = {v: i for i, v in enumerate(sorted(range(len(a)), key=lambda i: a[i]))}; rb = {v: i for i, v in enumerate(sorted(range(len(b)), key=lambda i: b[i]))}
        n = len(a); mx = (n - 1) / 2
        num = sum((ra[i] - mx) * (rb[i] - mx) for i in range(n)); den = sum((ra[i] - mx) ** 2 for i in range(n))
        return num / den if den else 0
    P = []  # 문장들
    for mid, so in solos.items():
        notes = so['notes']; wind = inst.get(mid) not in ('g', 'p', 'vib')
        fbars = set(form[mid].keys())
        ph = []
        for (s, e, v) in so['phrases']:
            if e >= len(notes) or e - s < 1: continue
            ns = notes[s:e + 1]; bd = st.median([n['bd'] for n in ns]) or 0.5
            a, z = ns[0], ns[-1]
            end = z['at'] + z['d'] / bd
            ph.append({'mid': mid, 'ns': ns, 'start': a['at'], 'end': end, 'len': end - a['at'], 'bd': bd, 'wind': wind, 'tempo': so['tempo'], 'bar0': a['bar'], 'bar1': z['bar']})
        for i, p in enumerate(ph):
            p['i'] = i; p['n'] = len(ph)
            nx = ph[i + 1] if i + 1 < len(ph) else None
            p['rest'] = (nx['start'] - p['end']) if nx else None
            p['formcross'] = bool(nx) and any(p['bar1'] < b <= nx['bar0'] for b in fbars)  # 쉼 사이에 형식 구간(A · B)이 바뀌나
        P.extend(ph)
    print(f"문장 {len(P)}")
    # (가) 쉼
    R = [p for p in P if p['rest'] is not None and 0 <= p['rest'] <= 16]
    print('\n■ 쉼 (문장 끝 → 다음 문장 첫 음, 16박 넘는 것은 뺌):', len(R))
    print(f"  박: 가운데 {med([p['rest'] for p in R]):.2f} (사분위 {q([p['rest'] for p in R], .25):.2f} ~ {q([p['rest'] for p in R], .75):.2f}) · 초: 가운데 {med([p['rest'] * p['bd'] for p in R]):.2f} (사분위 {q([p['rest'] * p['bd'] for p in R], .25):.2f} ~ {q([p['rest'] * p['bd'] for p in R], .75):.2f})")
    for tb, lo, hi in (('<120', 0, 120), ('120-180', 120, 180), ('180-240', 180, 240), ('240+', 240, 999)):
        xs = [p for p in R if lo <= p['tempo'] < hi]
        print(f"  ♩{tb:<8} 박 {med([p['rest'] for p in xs]):4.2f} · 초 {med([p['rest'] * p['bd'] for p in xs]):4.2f} (n={len(xs)})")
    w = [p for p in R if p['wind']]; nw = [p for p in R if not p['wind']]
    print(f"  관악기 초 {med([p['rest'] * p['bd'] for p in w]):.2f} · 기타 · 피아노 · 비브라폰 초 {med([p['rest'] * p['bd'] for p in nw]):.2f}")
    # 앞 문장 길이(초)와 쉼(초)
    a = [p['len'] * p['bd'] for p in R]; b = [p['rest'] * p['bd'] for p in R]
    print(f"  앞 문장 길이(초) ↔ 쉼(초) 순위 상관 {spearman(a, b):+.2f}")
    bins = [(0, 1.5), (1.5, 3), (3, 5), (5, 99)]
    print('  앞 문장 길이(초)마다 쉼 가운데(초): ' + ' · '.join(f"{lo}~{hi if hi < 99 else ''}초 {med([p['rest'] * p['bd'] for p in R if lo <= p['len'] * p['bd'] < hi]):.2f}" for lo, hi in bins))
    # 쉼 ↔ 다음 문장 길이
    nxt = []
    for p in R:
        pass
    idx = {(p['mid'], p['i']): p for p in P}
    pairs = [(p, idx.get((p['mid'], p['i'] + 1))) for p in R]
    pairs = [(p, n) for p, n in pairs if n]
    print(f"  쉼(초) ↔ 다음 문장 길이(초) 순위 상관 {spearman([p['rest'] * p['bd'] for p, n in pairs], [n['len'] * n['bd'] for p, n in pairs]):+.2f}")
    print('  쉼(초)마다 다음 문장 길이 가운데(초): ' + ' · '.join(f"{lo}~{hi if hi < 99 else ''}초 {med([n['len'] * n['bd'] for p, n in pairs if lo <= p['rest'] * p['bd'] < hi]):.2f}" for lo, hi in ((0, .5), (.5, 1), (1, 2), (2, 4), (4, 99))))
    fc = [p for p in R if p['formcross']]; nf = [p for p in R if not p['formcross']]
    print(f"  형식 구간(A · B)이 바뀌는 쉼 {len(fc)}개: 쉼 가운데 {med([p['rest'] for p in fc]):.2f}박 · 안 바뀌는 쉼 {med([p['rest'] for p in nf]):.2f}박")
    # 솔로 안 자리마다 쉼 · 문장 길이
    dec = collections.defaultdict(list); decL = collections.defaultdict(list)
    for p in P:
        k = min(9, int(10 * p['i'] / max(1, p['n'])))
        decL[k].append(p['len'] * p['bd'])
        if p['rest'] is not None and 0 <= p['rest'] <= 16: dec[k].append(p['rest'] * p['bd'])
    print('  솔로 안 자리(열 토막)마다 문장 길이 / 쉼 가운데(초): ' + ' · '.join(f"{k + 1}:{med(decL[k]):.1f}/{med(dec[k]):.1f}" for k in range(10)))
    # 소리 나는 몫
    cov = []
    for mid in set(p['mid'] for p in P):
        ps = [p for p in P if p['mid'] == mid]
        if len(ps) < 4: continue
        tot = ps[-1]['end'] - ps[0]['start']; snd = sum(p['len'] for p in ps)
        if tot > 0: cov.append(snd / tot)
    print(f"  솔로에서 문장이 차지하는 몫 (쉼 빼고) 가운데 {100 * med(cov):.0f}%")
    # (나) 문장 안 높낮이
    print('\n■ 문장 안 높낮이 (음 넷 넘는 문장) — 괄호는 같은 문장의 음 차례를 섞은 것')
    S = [p for p in P if len(p['ns']) >= 4]
    def shape(ps):
        hi = [p['ns'].index(max(p['ns'], key=lambda n: n['p'])) / (len(p['ns']) - 1) for p in ps]
        lo = [p['ns'].index(min(p['ns'], key=lambda n: n['p'])) / (len(p['ns']) - 1) for p in ps]
        first = []; last = []; slope = []
        for p in ps:
            xs = [n['p'] for n in p['ns']]; mn, mx = min(xs), max(xs)
            if mx == mn: continue
            first.append((xs[0] - mn) / (mx - mn)); last.append((xs[-1] - mn) / (mx - mn)); slope.append(xs[-1] - xs[0])
        return hi, lo, first, last, slope
    def shuf(ps):
        out = []
        for p in ps:
            ns = p['ns'][:]; random.shuffle(ns); out.append(dict(p, ns=ns))
        return out
    for name, ps in (('전부', S), ('짧음 <2초', [p for p in S if p['len'] * p['bd'] < 2]), ('가운데 2~4초', [p for p in S if 2 <= p['len'] * p['bd'] < 4]), ('긺 4초+', [p for p in S if p['len'] * p['bd'] >= 4])):
        hi, lo, first, last, slope = shape(ps); hi2, lo2, first2, last2, slope2 = shape(shuf(ps))
        top = lambda xs: 100 * sum(x >= 2 / 3 for x in xs) / len(xs); bot = lambda xs: 100 * sum(x <= 1 / 3 for x in xs) / len(xs)
        print(f"  {name:<11} n={len(ps):<5} 가장 높은 음 자리 가운데 {med(hi):.2f} ({med(hi2):.2f}) · 가장 낮은 음 {med(lo):.2f} ({med(lo2):.2f}) · 첫 음이 위 3분의 1 {top(first):.0f}% ({top(first2):.0f}) · 끝 음이 아래 3분의 1 {bot(last):.0f}% ({bot(last2):.0f}) · 내려감(끝 < 첫) {100 * sum(x < 0 for x in slope) / len(slope):.0f}% ({100 * sum(x < 0 for x in slope2) / len(slope2):.0f}) · 끝−첫 가운데 {med(slope):+.0f}반음")
    # 높게 시작해 내려오기 (첫 음 위 3분의 1 · 끝 음 아래 3분의 1)
    hi, lo, first, last, slope = shape(S); _, _, f2, l2, _ = shape(shuf(S))
    hd = 100 * sum(1 for x, y in zip(first, last) if x >= 2 / 3 and y <= 1 / 3) / len(first); hd2 = 100 * sum(1 for x, y in zip(f2, l2) if x >= 2 / 3 and y <= 1 / 3) / len(f2)
    lu = 100 * sum(1 for x, y in zip(first, last) if x <= 1 / 3 and y >= 2 / 3) / len(first); lu2 = 100 * sum(1 for x, y in zip(f2, l2) if x <= 1 / 3 and y >= 2 / 3) / len(f2)
    print(f"  높게 시작해 낮게 끝남 {hd:.0f}% ({hd2:.0f}) · 낮게 시작해 높게 끝남 {lu:.0f}% ({lu2:.0f})")
    # (다) 짧은 말과 긴 말
    print('\n■ 짧은 말과 긴 말')
    L = [p['len'] * p['bd'] for p in P]
    edges = [0, 1, 2, 3, 5, 8, 999]
    print('  문장 길이(초) 나눔: ' + ' · '.join(f"{edges[k]}~{edges[k + 1] if edges[k + 1] < 999 else ''}초 {100 * sum(edges[k] <= x < edges[k + 1] for x in L) / len(L):.0f}%" for k in range(len(edges) - 1)))
    cls = lambda x: 'S' if x < 2 else 'L' if x >= 4 else 'M'
    tr = collections.Counter(); base = collections.Counter()
    for p in P:
        n = idx.get((p['mid'], p['i'] + 1))
        if not n: continue
        tr[(cls(p['len'] * p['bd']), cls(n['len'] * n['bd']))] += 1; base[cls(n['len'] * n['bd'])] += 1
    tb = sum(base.values())
    for a1 in 'SML':
        row = {b1: tr[(a1, b1)] for b1 in 'SML'}; t = sum(row.values())
        print(f"  앞 {a1} → 다음 " + ' · '.join(f"{b1} {100 * row[b1] / t:.0f}% ({100 * base[b1] / tb:.0f})" for b1 in 'SML'))
    # 짧은 말이 잇따르는 수
    runs = collections.Counter()
    for mid in set(p['mid'] for p in P):
        seq = [cls(p['len'] * p['bd']) for p in P if p['mid'] == mid]; r = 0
        for x in seq + ['L']:
            if x == 'S': r += 1
            elif r: runs[r] += 1; r = 0
    tr_ = sum(runs.values())
    print('  짧은 말(2초 아래)이 잇따르는 수: ' + ' · '.join(f"{k}개 {100 * runs[k] / tr_:.0f}%" for k in (1, 2, 3, 4)) + f" · 5개 넘게 {100 * sum(v for k, v in runs.items() if k >= 5) / tr_:.0f}%")
    # ----- 같은 솔로 안에서 섞은 것을 기준으로 (솔로마다 다른 버릇을 뺀다)
    print('\n■ 같은 솔로 안 기준 (괄호 = 같은 솔로의 아무 문장을 붙였을 때)')
    bysolo = collections.defaultdict(list)
    for p in P: bysolo[p['mid']].append(p)
    tr2 = collections.Counter(); bs2 = collections.Counter()
    rest_by = collections.defaultdict(list); rest_bs = collections.defaultdict(list)
    for mid, ps in bysolo.items():
        if len(ps) < 6: continue
        for i, p in enumerate(ps[:-1]):
            n = ps[i + 1]; c0 = cls(p['len'] * p['bd'])
            tr2[(c0, cls(n['len'] * n['bd']))] += 1
            for _ in range(5):
                r = random.choice(ps)
                if r is p or r is n: continue
                bs2[(c0, cls(r['len'] * r['bd']))] += 1
            if p['rest'] is not None and 0 <= p['rest'] <= 16:
                rest_by[c0].append(p['rest'] * p['bd'])
                o = random.choice([x for x in ps if x['rest'] is not None and 0 <= x['rest'] <= 16])
                rest_bs[c0].append(o['rest'] * o['bd'])
    for a1 in 'SML':
        t1 = sum(tr2[(a1, b1)] for b1 in 'SML'); t2 = sum(bs2[(a1, b1)] for b1 in 'SML')
        print(f"  앞 {a1} → 다음 " + ' · '.join(f"{b1} {100 * tr2[(a1, b1)] / t1:.0f}% ({100 * bs2[(a1, b1)] / t2:.0f}, {tr2[(a1, b1)] / t1 / (bs2[(a1, b1)] / t2):.2f}배)" for b1 in 'SML'))
    print('  앞 문장 길이 따라 쉼 가운데(초): ' + ' · '.join(f"{a1} {med(rest_by[a1]):.2f} ({med(rest_bs[a1]):.2f})" for a1 in 'SML'))
    fcp = collections.defaultdict(list)
    for mid, ps in bysolo.items():
        rs = [p for p in ps if p['rest'] is not None and 0 <= p['rest'] <= 16]
        if len(rs) < 6: continue
        m0 = med([p['rest'] for p in rs])
        for p in rs: fcp[p['formcross']].append(p['rest'] / m0 if m0 else 1)
    print(f"  형식 구간이 바뀌는 쉼은 그 솔로 쉼 가운데의 {med(fcp[True]):.2f}배 · 안 바뀌면 {med(fcp[False]):.2f}배 (n={len(fcp[True])})")
    # ----- 잼 파트너와 같은 잣대 (12-22 오후): 전문가 문장 대신 쉼 1박에서 끊는다 (node tools/phrase-gen.js가 잼 파트너를 이렇게 끊는다)
    print('\n■ 같은 잣대 — 쉼 1박에서 끊기 (잼 파트너 쪽 tools/phrase-gen.js와 견주는 숫자)')
    for name, lo, hi in (('♩<120', 0, 120), ('♩120-180', 120, 180), ('♩180-240', 180, 240), ('♩240+', 240, 999), ('전부', 0, 999)):
        rb, rsec, fcr, nfr, cov, lens, lensb, nn = [], [], [], [], [], [], [], []
        for mid, so in solos.items():
            if not (lo <= so['tempo'] < hi): continue
            notes = sorted(so['notes'], key=lambda n: n['at'])
            if len(notes) < 20: continue
            fbars = set(form[mid].keys()); A = []; cur = None
            for i, n in enumerate(notes):
                pv = notes[i - 1] if i else None
                if not pv or n['at'] - (pv['at'] + pv['d'] / pv['bd']) >= 1 - 1e-6: cur = []; A.append(cur)
                cur.append(n)
            Q = []
            for ns in A:
                bd = st.median([x['bd'] for x in ns]) or 0.5; end = ns[-1]['at'] + ns[-1]['d'] / bd
                Q.append({'start': ns[0]['at'], 'end': end, 'len': end - ns[0]['at'], 'bd': bd, 'n': len(ns), 'bar0': ns[0]['bar'], 'bar1': ns[-1]['bar']})
            rs = []
            for i, p in enumerate(Q[:-1]):
                nx = Q[i + 1]; r = nx['start'] - p['end']
                if r <= 16: rs.append((r, r * p['bd'], any(p['bar1'] < b <= nx['bar0'] for b in fbars)))
            rb += [x[0] for x in rs]; rsec += [x[1] for x in rs]
            if len(rs) >= 6:
                m0 = med([x[0] for x in rs]); fcr += [x[0] / m0 for x in rs if x[2]]; nfr += [x[0] / m0 for x in rs if not x[2]]
            tot = Q[-1]['end'] - Q[0]['start']
            if tot > 0: cov.append(sum(p['len'] for p in Q) / tot)
            lens += [p['len'] * p['bd'] for p in Q]; lensb += [p['len'] for p in Q]; nn += [p['n'] for p in Q]
        if not nn: continue
        E = [0, 1, 2, 3, 5, 8, 999]; N = len(nn)
        print(f"  {name}: 솔로 {len(cov)} · 쉼 가운데 {med(rb):.2f}박 = {med(rsec):.2f}초 · 소리 나는 몫 {100 * med(cov):.0f}% · 형식 구간 쉼 {med(fcr):.2f}배 · 문장 가운데 {med(lens):.2f}초 = {med(lensb):.1f}박")
        print('     문장 길이(초): ' + ' · '.join(f"{E[k]}~{E[k + 1] if E[k + 1] < 999 else ''}초 {100 * sum(E[k] <= x < E[k + 1] for x in lens) / len(lens):.0f}%" for k in range(6)) + ' · 음 수: ' + ' · '.join(f"{k}음 {100 * sum(x == k for x in nn) / N:.0f}%" for k in (1, 2, 3)) + f" · 6+음 {100 * sum(x >= 6 for x in nn) / N:.0f}%")

    sys.exit(0)

if len(sys.argv) > 1 and sys.argv[1] == 'show':  # 가까이서: 6 ~ 9박 · 마디 줄을 넘는 · 엇박에서 시작하는 문장 가운데 셋
    import random
    title = {m: (p, t) for m, p, t in c.execute('select melid, performer, title from solo_info')}
    NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']; DEGN = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7']
    ex = []
    for mid, so in solos.items():
        for (s, e, v) in so['phrases']:
            if e >= len(so['notes']) or e - s < 6 or e - s > 13: continue
            ph = so['notes'][s:e + 1]; a, z = ph[0], ph[-1]; bd = st.median([n['bd'] for n in ph]) or 0.5
            L = z['at'] + z['d'] / bd - a['at']
            if 6 <= L <= 9 and a['bar'] != z['bar'] and 140 <= so['tempo'] <= 200 and abs((a['pos'] % 1) - 0.5) < 0.07: ex.append((mid, s, e))
    random.seed(int(sys.argv[2]) if len(sys.argv) > 2 else 7)
    for mid, s, e in random.sample(ex, 3):
        so = solos[mid]; p, t = title[mid]; print(f"\n▶ {p} — {t} ({inst[mid]}, ♩{so['tempo']:.0f}, {so['style']})")
        chords = sorted((at, ch) for at, ch, cho in so['beats'] if ch)
        for n in so['notes'][s:e + 1]:
            ch = max((x for x in chords if x[0] <= n['at'] + 0.05), default=(None, None))[1]
            dg = DEGN[(n['p'] - n['ch'][0]) % 12] if n['ch'] else '?'
            mark = ' ← 코드 바뀜' if any(abs(x[0] - n['at']) < 0.1 for x in chords) else ''
            print(f"  {n['bar']:>3}마디 {n['pos'] + 1:5.2f}박  {NAMES[n['p'] % 12]}{n['p'] // 12 - 1:<2}  길이 {n['d'] / n['bd']:4.2f}박  {str(ch):<7} {dg:>3}{mark}")
    sys.exit(0)
def rel(n, chg):
    nx = next((x for x in chg if x > n['at'] + 0.1), None); pv = max((x for x in chg if x <= n['at'] + 0.1), default=None)
    if pv is not None and n['at'] - pv < 0.15: return 'on'
    if nx is not None and nx - n['at'] <= 1.01: return 'pick1'
    if nx is not None and nx - n['at'] <= 2.01: return 'pick2'
    return 'mid'
def land(n, chg):
    pz = max((x for x in chg if x <= n['at'] + 0.05), default=None)
    return pz is not None and n['at'] - pz < 0.55
deg = lambda n: {0: 'R', 1: '3', 2: '5', 3: '7'}.get(n['role'], 'out') if n['role'] is not None else None
A = collections.Counter(); B = collections.Counter(); Sx = collections.Counter(); Ex = collections.Counter(); Ld = [0, 0, 0, 0]; Dg = collections.Counter(); Da = collections.Counter()
on1 = [0, 0]; on1all = [0, 0]; LT = collections.defaultdict(list)
for mid, so in solos.items():
    notes = so['notes']; chg = [at for at, ch, cho in so['beats'] if ch]
    starts = set(); ends = set()
    for (s, e, v) in so['phrases']:
        if e >= len(notes) or e - s < 1: continue
        starts.add(s); ends.add(e)
        a, z = notes[s], notes[e]
        Sx[rel(a, chg)] += 1; Ex['land' if land(z, chg) else 'no'] += 1
        d = deg(z)
        if d: Dg[d] += 1
        ph = notes[s:e + 1]; bd = st.median([n['bd'] for n in ph]) or 0.5
        L = z['at'] + z['d'] / bd - a['at']
        tb = '<120' if so['tempo'] < 120 else '120-180' if so['tempo'] < 180 else '180-240' if so['tempo'] < 240 else '240+'
        LT[(tb, 'wind' if inst[mid] not in ('g', 'p', 'vib') else 'nonwind')].append((L, L * bd))
    for i, n in enumerate(notes):
        A[rel(n, chg)] += 1; B['land' if land(n, chg) else 'no'] += 1
        d = deg(n)
        if d: Da[d] += 1
        f = n['pos'] - int(n['pos'])
        if int(n['pos']) == 0 and f < 0.07:
            on1all[0] += 1; on1all[1] += n['role'] in (0, 1, 2, 3)
tS, tA = sum(Sx.values()), sum(A.values())
print('■ 문장 첫 음 자리 (아무 음과 견줘, 배)')
for k, nm in (('on', '코드가 바뀌는 그 박'), ('pick1', '바뀌기 1박 안 앞'), ('pick2', '바뀌기 1 ~ 2박 앞'), ('mid', '코드 한가운데')):
    print(f"  {nm:<16} 첫 음 {pct(Sx[k], tS):4.0f}% · 아무 음 {pct(A[k], tA):4.0f}% · {pct(Sx[k], tS) / max(1e-9, pct(A[k], tA)):.2f}배")
tE, tB = sum(Ex.values()), sum(B.values())
print('■ 문장 끝 음이 새 코드 첫머리(반 박 안)에: 끝 음 %.0f%% · 아무 음 %.0f%% · %.2f배' % (pct(Ex['land'], tE), pct(B['land'], tB), pct(Ex['land'], tE) / pct(B['land'], tB)))
tg, ta = sum(Dg.values()), sum(Da.values())
print('■ 끝 음 도수 (아무 음과 견줘): ' + ' · '.join(f"{k} {pct(Dg[k], tg):.0f}% ({pct(Da[k], ta):.0f}%, {pct(Dg[k], tg) / pct(Da[k], ta):.2f}배)" for k in ('R', '3', '5', '7', 'out')))
print('■ 마디 첫 박 음이 코드톤: 아무 마디 첫 박 %.0f%%' % pct(on1all[1], on1all[0]))
print('■ 길이: 빠르기를 맞춰 관악기 ↔ 기타 · 피아노 · 비브라폰 (박 가운데 / 초 가운데)')
for tb in ('<120', '120-180', '180-240', '240+'):
    w, n = LT[(tb, 'wind')], LT[(tb, 'nonwind')]
    f = lambda xs: f"n={len(xs):<4} {st.median([x[0] for x in xs]):5.1f}박 {st.median([x[1] for x in xs]):4.1f}초" if xs else '없음'
    print(f"  {tb:<8} 관악기 {f(w)}  ·  기타 · 피아노 · 비브라폰 {f(n)}")
