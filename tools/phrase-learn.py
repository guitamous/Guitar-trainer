"""문장 잇기 공부 (12-22 회사): 실제 재즈 솔로에서 한 문장(프레이즈) 뒤에 어떤 문장이 따라붙는지 · 다음 문장을 어느 높이에서 받는지 센다. 잼 파트너(js/guide.js)도 같은 잣대로 잰다.
  python3 -I tools/phrase-learn.py            # 전부: 실제 솔로 (전문가가 끊은 문장) → 자동으로 끊은 실제 솔로 · 잼 파트너 나란히
  python3 -I tools/phrase-learn.py real       # 실제 솔로만 (전문가 문장)
  python3 -I tools/phrase-learn.py gen        # 자동으로 끊은 실제 솔로 ↔ 잼 파트너만 (node로 js/guide.js를 돌린다)
사용자 (12-22): "보통 어떤 문장뒤에는 어떤문장이 따라붙는다. 이런거있잖아 / 만약에 안녕하세요를 말한다면 날씨가 좋지요? 요즘어때요? 뭐 근황을 묻는다던지
    갑자기 안녕하세요? 배가고픕니다 이런식으로는 안가잖아 … 아무튼 그런 문장끼리의 연결성?을 보면 좋을것같아"
  · "아마 예상으로는 저음연주를 하다가 고음으로 가면 고음에서 받고 놀다가 저음으로 내려온다던지 그러니까 손이 가있는곳에서 문장을 이어받을것같다는 생각이 들어"
- 자료: Weimar Jazz Database (ODbL 1.0)의 4/4 솔로 (프리 재즈 뺌, 문장 넷 넘게), 전문가가 끊은 문장 (sections PHRASE) · 아이디어 갈래 (IDEA, motif-learn.py parse_label).
  음 자료는 저장소에 옮기지 않는다 (00 INPUT은 커밋하지 않음). 여기서는 센 수만 찍는다.
- 짝: 같은 솔로에서 잇따르는 두 문장 A → B. 비교 기준(섞기): B 자리에 같은 솔로의 아무 문장 B'(A · B 말고)를 짝마다 K_BASE번 뽑아 같은 것을 잰다.
  배 = 실제 몫 / 섞기 몫. 솔로마다 다른 버릇(음역 · 빠르기 · 빽빽함)은 섞기도 같이 가지므로, 배가 1에서 멀면 '바로 앞 문장 때문에' 생긴 것.
  높이 삼분위 줄(머묾 · 높음 줄 길이 · 들고 나기)은 솔로 안 문장 차례를 섞은 것(스무 번)과 맞댄다.
- 문장의 결: 길이(박: 짧음 <4 · 가운데 4~10 · 긺 10+) · 빽빽함(박당 음: 성김 <1.5 · 보통 · 빽빽 2.5+) · 리듬 칸(8분 · 셋잇단 · 16분 · 4분) ·
  윤곽(아치 · 골짜기 · 오름 · 내림 · 제자리 · 평평: 첫 음 · 가장 높은 · 낮은 · 끝 음으로) · 방향(끝 음 - 첫 음 3반음) · 높이(그 솔로 문장 평균 높이의 삼분위 낮음 · 가운데 · 높음) ·
  시작 박(몇째 박 · 정박/엇박) · 앞 쉼(박) · 아이디어 갈래(문장 음을 가장 많이 덮는 것: lick · line · melody · rhythm …) · 재료(음정 두 걸음 · 리듬 두 걸음 조각) · 건너는 마디 줄 수.
  결마다 정보량(비트: A 결이 B 결을 얼마나 알려 주나, 섞기를 뺀 것)으로 어느 결이 '대화'를 가장 많이 싣는지 줄 세운다.
- 손 자리: A 끝 음 → B 첫 음 음정 · 같은 음으로 받기 · B 음 가운데 A 음역(±2) 안 몫 · 무엇이 B 첫 음을 맞히나(A 끝 음 · A 평균 · 솔로 가운데, 섞어 쓰는 비) ·
  고무줄(A 끝 음이 솔로 가운데에서 멀수록 B가 얼마나 돌아오나) · 톱니(내려간 문장 뒤엔 위에서 다시?) · 높이 삼분위 옮겨 가기 · 높은 데 머무는 문장 수 · 들고 나는 길 · 쉼 길이에 따라
- 잼 파트너: node로 js/guide.js planCycle을 앱처럼(판 · 두 마디 묶음 · 키 · 스윙 · 앞 바퀴 state 이어서) 돌려 곡 셋(Autumn Leaves 32마디 · F 블루스 12마디 · 251 네 마디) × 층 둘
  ([코드톤]+[필인] · 사용자 설정처럼 전부 켬). 층은 거의 음을 더하지 않아 리듬(문장 길이 · 쉼)은 둘이 거의 같고 높이가 다르다.
  문장은 자동으로 끊는다: 쉼(다음 음 시작 - 이 음 끝)이 GAP_SPLIT박 넘게 (전문가 문장과 맞대 보면 이게 가장 잘 맞는다: 정밀 82% · 재현 81%).
  실제 솔로도 같은 잣대로 끊어 나란히 놓는다 (사과는 사과끼리). 잼 파트너의 '솔로' 하나 = 판을 이어 붙인 GEN_SOLO_BARS마디쯤 (실제 솔로 길이 가운데가 64마디).
  잼 파트너 음 길이는 다음 음까지 이어지고(레가토) 실제 연주는 사이의 0.83쯤이라, 쉼으로 끊으면 잼 파트너가 덜 끊긴다 → 시작 사이(IOI) 잣대로도 문장 길이를 찍는다.
"""
import sys, os, json, math, random, subprocess, importlib.util, collections, statistics as st
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')  # 파일로 받아도 글자가 안 깨지게 (-I는 PYTHONIOENCODING을 안 읽는다)

try:
    sys.stdout.reconfigure(errors='replace')
except Exception:
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
_spec = importlib.util.spec_from_file_location('motif_learn', os.path.join(HERE, 'motif-learn.py'))
ML = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ML)
DB = ML.DB if os.path.exists(ML.DB) else os.path.join(ROOT, ML.DB)

K_BASE = 10            # 섞기: 짝마다 같은 솔로에서 뽑는 B'
SEED = 20261222
GAP_SPLIT = 1.0        # 자동으로 끊기: 쉼 (박)
GEN_SOLO_BARS = 64
GEN_BARS = 3840        # 잼 파트너: 곡 · 층마다 지을 마디
GROUPS = [('swingcool', '스윙 · 쿨'), ('bebopfam', '비밥 갈래'), ('all', '전부')]
LEN3 = ['S', 'M', 'L']; DENS3 = ['sparse', 'mid', 'dense']; GRID = ['8', 't', '16', 'q']; CONT = ['arch', 'valley', 'rise', 'fall', 'level', 'flat']
REG3 = ['L', 'M', 'H']; DIR3 = ['up', 'same', 'down']
GAPB = [(0, 0.5, '<0.5'), (0.5, 1, '0.5-1'), (1, 2, '1-2'), (2, 4, '2-4'), (4, 8, '4-8'), (8, 1e9, '8+')]
OFFB = [(-99, -7, '<=-7'), (-7, -3, '-7..-3'), (-3, 3, '-3..3'), (3, 7, '3..7'), (7, 99, '>=7')]


# ---------- 문장 ----------
def grid_of(ns):
    """박마다 음 자리가 몇 칸으로 나뉘나 (1 · 2 · 3 · 4 · 6 · 8) → 음마다 그 박의 칸: q 4분 · 8 · t 셋잇단(6 포함) · 16 (8 포함) · x 그 밖(5 · 7 잇단)"""
    by = collections.defaultdict(list)
    for x in ns:
        b = math.floor(x['at'] + 1e-6)
        by[b].append(x['at'] - b)
    cnt = collections.Counter()
    for fr in by.values():
        d = next((d for d in (1, 2, 3, 4, 6, 8) if all(abs(f * d - round(f * d)) < 0.02 for f in fr)), 0)
        cnt[{1: 'q', 2: '8', 3: 't', 6: 't', 4: '16', 8: '16'}.get(d, 'x')] += len(fr)
    return cnt


def grid_class(cnt):
    tot = sum(cnt.values())
    if tot == cnt['q']:
        return 'q'
    if cnt['t'] / tot >= 0.3:
        return 't'
    if (cnt['16'] + cnt['x']) / tot >= 0.3:
        return '16'
    return '8'


def contour_of(ps):
    """첫 음 F · 끝 음 L · 가장 높은 · 낮은 음: 평평(넓이 2반음 안) · 아치(가운데가 양끝보다 3반음 넘게 위) · 골짜기 · 오름 · 내림(끝이 첫 음보다 3반음 넘게) · 제자리"""
    if len(ps) < 3:
        return 'level' if len(ps) < 2 or abs(ps[-1] - ps[0]) < 3 else ('rise' if ps[-1] > ps[0] else 'fall')
    F, L, hi, lo = ps[0], ps[-1], max(ps), min(ps)
    if hi - lo <= 2:
        return 'flat'
    up, dn = hi - max(F, L), min(F, L) - lo
    if up >= 3 and up >= dn:
        return 'arch'
    if dn >= 3:
        return 'valley'
    if L - F >= 3:
        return 'rise'
    if F - L >= 3:
        return 'fall'
    return 'level'


def len3(span):
    return 'S' if span < 4 else 'M' if span < 10 else 'L'


def dens3(d):
    return 'sparse' if d < 1.5 else 'mid' if d < 2.5 else 'dense'


def gapb(g):
    return next(lab for a, b, lab in GAPB if a <= g < b)


def phrase(ns, kinds=None, refs=None):
    ps = [x['p'] for x in ns]
    ats = [x['at'] for x in ns]
    t0, last = ats[0], ns[-1]
    span = last['at'] - t0 + min(max(last['len'], 0.0), 1.0)
    pos = t0 % 4
    fr = pos - math.floor(pos + 1e-6)
    iv = [b - a for a, b in zip(ps, ps[1:])]
    io = [round((b - a) * 12) for a, b in zip(ats, ats[1:])]
    P = {'ps': ps, 'n': len(ns), 't0': t0, 'end': last['at'] + max(0.0, last['len']), 'span': span, 'ospan': ats[-1] - t0, 'dens': len(ns) / max(1.0, span),
         'first': ps[0], 'last': ps[-1], 'hi': max(ps), 'lo': min(ps), 'mean': sum(ps) / len(ps),
         'grid': grid_class(grid_of(ns)), 'cont': contour_of(ps), 'beat': int(math.floor(pos + 1e-6)) % 4 + 1, 'on': abs(fr) < 1e-3 or abs(fr - 1) < 1e-3,
         'ivc': set(zip(iv, iv[1:])), 'ioc': set(zip(io, io[1:])), 'lastiv': next((d for d in reversed(iv) if d), 0),
         'bars': math.floor(ats[-1] / 4 + 1e-9) - math.floor(t0 / 4 + 1e-9)}  # 건너는 마디 줄 수
    P['dir'] = 'up' if ps[-1] - ps[0] >= 3 else 'down' if ps[0] - ps[-1] >= 3 else 'same'
    P['len3'], P['dens3'] = len3(span), dens3(P['dens'])
    P['start'] = f"{P['beat']}{'' if P['on'] else '&'}"
    if kinds is not None:
        k = collections.Counter(x for x in kinds if x)
        P['type'] = k.most_common(1)[0][0] if k else 'x'
    if refs is not None:
        P['refopen'] = refs[0]  # 문장 첫 아이디어가 바로 앞을 받는 표시('#' 갈래)로 열리나
    return P


def finish_solo(so):
    """솔로 안 잣대: 문장 평균 높이 삼분위 · 솔로 음역(5 ~ 95%) · 가운데 높이 · 쉼 가운데 · 꼭대기 문장"""
    P = so['P']
    order = sorted(range(len(P)), key=lambda i: P[i]['mean'])
    m = len(P)
    for r, i in enumerate(order):
        P[i]['reg3'] = 'L' if r < m / 3 else 'M' if r < 2 * m / 3 else 'H'
    allp = sorted(p for x in P for p in x['ps'])
    so['lo'], so['hi'] = allp[int(0.05 * (len(allp) - 1))], allp[int(0.95 * (len(allp) - 1))]
    so['med'] = allp[len(allp) // 2]
    so['range'] = max(6, so['hi'] - so['lo'])
    gaps = [max(0.0, P[k + 1]['t0'] - P[k]['end']) for k in range(m - 1)]
    so['gapmed'] = st.median(gaps) if gaps else 1.0
    pk = max(range(m), key=lambda i: (P[i]['hi'], -i))
    for i, x in enumerate(P):
        x['peak'] = i == pk
        x['idx'] = i
    return so


# ---------- 실제 솔로 ----------
def load_real():
    solos = ML.load(DB)
    out = []
    for mid, so in solos.items():
        N = so['notes']
        if len(N) < 20 or len(so['phrases']) < 4:
            continue
        ns = [{'at': n['at'], 'p': n['p'], 'len': n['d'] / max(0.05, n['bd'])} for n in N]
        kind, ref = [None] * len(ns), [False] * len(ns)
        for s, e, v in so['ideas']:
            t, h, k, num = ML.parse_label(v)
            for i in range(s, min(e + 1, len(ns))):
                kind[i] = k
            if s < len(ns):
                ref[s] = bool(h) and not t  # 이 아이디어가 바로 앞(또는 번호) 아이디어를 받는다
        P, bounds = [], []
        for s, e, v in so['phrases']:
            idx = list(range(s, min(e + 1, len(ns))))
            if not idx:
                continue
            bounds.append(s)
            P.append(phrase([ns[i] for i in idx], [kind[i] for i in idx], [ref[idx[0]]]))
        out.append(finish_solo({'id': mid, 'perf': so['perf'], 'group': so['group'], 'tempo': so['tempo'], 'ns': ns, 'P': P, 'bounds': bounds}))
    return out


def auto_split(ns, gap=GAP_SPLIT, long=1e9, gap_long=0.5, ioi=None):
    """쉼으로 끊기 → 문장마다 음 번호 목록. 쉼 = 다음 음 시작 - (이 음 시작 + 길이), 겹치면 0. 쉼이 gap박 넘게
    (long박 넘은 문장은 gap_long박 쉼에서도) · ioi를 주면 시작 사이가 ioi박 넘게에서 끊는다 (길이를 안 봄)"""
    out, cur = [], [0]
    for i in range(1, len(ns)):
        a, b = ns[i - 1], ns[i]
        if ioi is not None:
            cut = b['at'] - a['at'] >= ioi - 1e-9
        else:
            rest = max(0.0, b['at'] - a['at'] - max(0.0, a['len']))
            cut = rest >= gap - 1e-9 or (b['at'] - ns[cur[0]]['at'] >= long and rest >= gap_long - 1e-9)
        if cut:
            out.append(cur)
            cur = []
        cur.append(i)
    out.append(cur)
    return out


def auto_solo(so):
    P = [phrase([so['ns'][i] for i in ix]) for ix in auto_split(so['ns'])]
    return finish_solo({'id': so['id'], 'group': so['group'], 'tempo': so.get('tempo'), 'ns': so['ns'], 'P': P})


def calibrate(solos):
    """자동으로 끊기를 전문가가 끊은 문장과 맞대 보기: 경계(새 문장 첫 음) 맞춘 몫 · 찾은 몫"""
    print('\n[자동으로 끊기 ↔ 전문가 문장] 맞춘 몫(정밀) · 찾은 몫(재현) · F1 · 경계 수 (전문가 %d)' % sum(len(so['bounds']) - 1 for so in solos))
    for kw in ({'gap': 1.0}, {'gap': 0.75}, {'gap': 1.5}, {'gap': 1.0, 'long': 8.0, 'gap_long': 0.5}, {'ioi': 2.0}, {'ioi': 2.5}):
        hit = au = an = 0
        for so in solos:
            A = set(so['bounds'][1:])
            B = set(ix[0] for ix in auto_split(so['ns'], **kw)[1:])
            hit += len(A & B); au += len(B); an += len(A)
        p, r = hit / max(1, au), hit / max(1, an)
        lab = (f'시작 사이 {kw["ioi"]}박' if 'ioi' in kw else f'쉼 {kw["gap"]}박') + (f' · {kw["long"]:g}박 넘으면 쉼 {kw["gap_long"]}' if 'long' in kw else '')
        print(f'   {lab:<24} 정밀 {100*p:.0f}% · 재현 {100*r:.0f}% · F1 {200*p*r/max(1e-9, p+r):.0f} · 경계 {au}')


# ---------- 짝 · 섞기 ----------
def pairs_of(solos, rnd, k_base=K_BASE):
    """잇따르는 짝 (A, B, 쉼, 솔로) · 섞기 짝 (A, B', 실제 쉼, 솔로)"""
    obs, base = [], []
    for so in solos:
        P = so['P']
        m = len(P)
        if m < 4:
            continue
        for k in range(m - 1):
            A, B = P[k], P[k + 1]
            gap = max(0.0, B['t0'] - A['end'])
            obs.append((A, B, gap, so))
            cand = [j for j in range(m) if j != k and j != k + 1]
            for _ in range(k_base):
                base.append((A, P[rnd.choice(cand)], gap, so))
    return obs, base


def share(xs, f):
    xs = list(xs)
    return sum(1 for x in xs if f(x)) / max(1, len(xs))


def med(xs):
    xs = list(xs)
    return st.median(xs) if xs else float('nan')


def fmt_lift(o, b):
    return f'{100*o:.0f}% (섞기 {100*b:.0f}%, {o/b:.2f}배)' if b > 0 else f'{100*o:.0f}% (섞기 0%)'


def cond_table(obs, base, fa, fb, avals, bvals, title, min_a=80, show=True):
    """P(B 결 | A 결) · 섞기와의 배. 줄 = A 결, 칸 = B 결: 'B 몫%(배)' """
    res, lines = {}, []
    for a in avals:
        O = [fb(B) for A, B, g, so in obs if fa(A, g) == a]
        Bs = [fb(B) for A, B, g, so in base if fa(A, g) == a]
        if len(O) < min_a:
            continue
        co, cb = collections.Counter(O), collections.Counter(Bs)
        cells = []
        for b in bvals:
            po, pb = co[b] / len(O), cb[b] / max(1, len(Bs))
            z = (po - pb) / math.sqrt(max(1e-9, pb * (1 - pb) / len(O)))
            res[(a, b)] = (po, pb, len(O), z)
            cells.append(f'{b} {100*po:.0f}%({po/pb:.2f})' if pb > 0 else f'{b} {100*po:.0f}%(-)')
        lines.append(f'     A={str(a):<7} n={len(O):<5} ' + ' · '.join(cells))
    if show and lines:
        print(f'   {title}  [B 몫(섞기와의 배)]')
        print('\n'.join(lines))
    return res


def strong(res, min_n=100, min_z=3.0, min_dev=0.2):
    """배가 1에서 min_dev 넘게 · |z| min_z 넘게 · A 수 min_n 넘게인 칸"""
    out = []
    for (a, b), (po, pb, n, z) in res.items():
        if n >= min_n and abs(z) >= min_z and pb > 0 and po > 0 and abs(po / pb - 1) >= min_dev and po * n >= 15:
            out.append((po / pb, a, b, po, pb, n, z))
    return out


def spearman(xs, ys):
    def rk(v):
        o = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]:
                j += 1
            for t in range(i, j + 1):
                r[o[t]] = (i + j) / 2
            i = j + 1
        return r
    if len(xs) < 3:
        return float('nan')
    a, b = rk(xs), rk(ys)
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    num = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    den = math.sqrt(sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b))
    return num / den if den else float('nan')


def overlap(A, B, key):
    """B의 조각 가운데 A에도 있는 몫 (B에 조각이 없으면 None)"""
    return len(B[key] & A[key]) / len(B[key]) if B[key] else None


def mutual_info(pairs, f):
    """A 결과 B 결이 서로 알려 주는 정보량 (비트): 같은 결끼리 (A의 f ↔ B의 f)"""
    c = collections.Counter((f(r[0]), f(r[1])) for r in pairs)
    n = sum(c.values())
    ca, cb = collections.Counter(), collections.Counter()
    for (a, b), v in c.items():
        ca[a] += v
        cb[b] += v
    return sum(v / n * math.log2(v * n / (ca[a] * cb[b])) for (a, b), v in c.items()) if n else 0.0


# ---------- Q1 문장 잇기 ----------
def q1(solos, label, typed=True, brief=False, obs=None, base=None):
    print(f'\n=== {label} · 문장 잇기 (대화): 짝 {len(obs)} · 섞기 {len(base)}')
    ph = [x for so in solos for x in so['P']]
    print(f'   문장 {len(ph)} · 음 수 가운데 {med(x["n"] for x in ph):.0f} · 길이(박) 사분위 {[round(sorted(x["span"] for x in ph)[int(f*(len(ph)-1))], 1) for f in (0.25, 0.5, 0.75, 0.9)]}'
          f' · 박당 음 가운데 {med(x["dens"] for x in ph):.2f} · 쉼(박) 사분위 {[round(sorted(g for A, B, g, so in obs)[int(f*(len(obs)-1))], 2) for f in (0.25, 0.5, 0.75)]}')
    print('   결 몫: 길이', {k: f'{100*share(ph, lambda x: x["len3"] == k):.0f}%' for k in LEN3}, '· 빽빽함', {k: f'{100*share(ph, lambda x: x["dens3"] == k):.0f}%' for k in DENS3},
          '· 리듬 칸', {k: f'{100*share(ph, lambda x: x["grid"] == k):.0f}%' for k in GRID}, '· 윤곽', {k: f'{100*share(ph, lambda x: x["cont"] == k):.0f}%' for k in CONT})
    if typed:
        print('   아이디어 갈래 몫', {k: f'{100*v/len(ph):.0f}%' for k, v in collections.Counter(x['type'] for x in ph).most_common(8)})
    out = {'len3': {k: share(ph, lambda x: x['len3'] == k) for k in LEN3}, 'grid': {k: share(ph, lambda x: x['grid'] == k) for k in GRID},
           'bars1': share(ph, lambda x: x['bars'] >= 1), 'bars3': share(ph, lambda x: x['bars'] >= 3)}
    print(f'   마디 줄을 건너는 문장 {100*out["bars1"]:.0f}% · 마디 줄 셋 넘게 {100*out["bars3"]:.0f}%')
    # 같은 결을 되받나 (메아리)
    same = []
    feats = [('길이', lambda x: x['len3']), ('빽빽함', lambda x: x['dens3']), ('리듬 칸', lambda x: x['grid']), ('윤곽', lambda x: x['cont']), ('방향', lambda x: x['dir']),
             ('시작 박', lambda x: x['start']), ('정박/엇박', lambda x: x['on'])] + ([('아이디어 갈래', lambda x: x['type'])] if typed else [])
    for name, f in feats:
        o, b = share(obs, lambda r: f(r[0]) == f(r[1])), share(base, lambda r: f(r[0]) == f(r[1]))
        same.append(f'{name} {fmt_lift(o, b)}')
        out['same_' + name] = (o, b)
    print('   B가 A와 같은 결: ' + ' · '.join(same))
    feats2 = feats + [('높이', lambda x: x['reg3'])]
    mis = [(name, mutual_info(obs, f), mutual_info(base, f)) for name, f in feats2]
    out['mi'] = {name: (o, b) for name, o, b in mis}
    print('   정보량 (비트, A 결 ↔ B 결 · 섞기 · 바로 앞이라서 더 아는 몫): ' + ' · '.join(f'{name} {o:.3f} ({b:.3f}, +{o-b:.3f})' for name, o, b in sorted(mis, key=lambda x: -(x[1] - x[2]))))
    ro, rb = spearman([math.log(A['span']) for A, B, g, so in obs], [math.log(B['span']) for A, B, g, so in obs]), spearman([math.log(A['span']) for A, B, g, so in base], [math.log(B['span']) for A, B, g, so in base])
    do, db_ = spearman([A['dens'] for A, B, g, so in obs], [B['dens'] for A, B, g, so in obs]), spearman([A['dens'] for A, B, g, so in base], [B['dens'] for A, B, g, so in base])
    print(f'   길이 순위 상관 A↔B {ro:.2f} (섞기 {rb:.2f}) · 빽빽함 상관 {do:.2f} (섞기 {db_:.2f})')
    out['corr_len'] = (ro, rb); out['corr_dens'] = (do, db_)
    # 재료: B의 음정 두 걸음 · 리듬 두 걸음 조각이 A에도 있나
    mat = {}
    for key, name in (('ivc', '음정 조각'), ('ioc', '리듬 조각')):
        vo = [v for v in (overlap(A, B, key) for A, B, g, so in obs) if v is not None]
        vb = [v for v in (overlap(A, B, key) for A, B, g, so in base) if v is not None]
        mat[key] = (st.mean(vo), st.mean(vb))
    print(f'   재료 되쓰기 (B 조각 가운데 A에도 있는 몫 평균): 음정 두 걸음 {100*mat["ivc"][0]:.0f}% (섞기 {100*mat["ivc"][1]:.0f}%, {mat["ivc"][0]/mat["ivc"][1]:.2f}배)'
          f' · 리듬 두 걸음 {100*mat["ioc"][0]:.0f}% (섞기 {100*mat["ioc"][1]:.0f}%, {mat["ioc"][0]/mat["ioc"][1]:.2f}배)')
    out['mat'] = mat
    # 쉼 → B 길이 (긴 숨 뒤에 긴 문장?)
    lg = [r for r in obs if r[2] >= 4]; lgb = [r for r in base if r[2] >= 4]
    sh = [r for r in obs if r[2] < 1]; shb = [r for r in base if r[2] < 1]
    out['gapL'] = (share(lg, lambda r: r[1]['len3'] == 'L'), share(lgb, lambda r: r[1]['len3'] == 'L'))
    out['gapS'] = (share(sh, lambda r: r[1]['len3'] == 'S'), share(shb, lambda r: r[1]['len3'] == 'S'))
    print(f'   쉼 4박 넘게 뒤 B 긺 {fmt_lift(*out["gapL"])} · 쉼 1박 안 뒤 B 짧음 {fmt_lift(*out["gapS"])}')
    if brief:
        return out
    allres = []
    T = [('길이 → 길이', lambda A, g: A['len3'], lambda B: B['len3'], LEN3, LEN3),
         ('빽빽함 → 빽빽함', lambda A, g: A['dens3'], lambda B: B['dens3'], DENS3, DENS3),
         ('리듬 칸 → 리듬 칸', lambda A, g: A['grid'], lambda B: B['grid'], GRID, GRID),
         ('윤곽 → 윤곽', lambda A, g: A['cont'], lambda B: B['cont'], CONT, CONT),
         ('방향 → 방향', lambda A, g: A['dir'], lambda B: B['dir'], DIR3, DIR3),
         ('높이 → 방향', lambda A, g: A['reg3'], lambda B: B['dir'], REG3, DIR3),
         ('길이 → 높이', lambda A, g: A['len3'], lambda B: B['reg3'], LEN3, REG3),
         ('쉼 → 길이', lambda A, g: gapb(g), lambda B: B['len3'], [x[2] for x in GAPB], LEN3),
         ('정박/엇박 → 정박/엇박', lambda A, g: A['on'], lambda B: B['on'], [True, False], [True, False]),
         ('시작 박 → 시작 박', lambda A, g: A['start'], lambda B: B['start'], ['1', '1&', '2', '2&', '3', '3&', '4', '4&'], ['1', '1&', '2', '2&', '3', '3&', '4', '4&'])]
    if typed:
        kinds = [k for k, _ in collections.Counter(x['type'] for x in ph).most_common(7)]
        T.append(('아이디어 갈래 → 갈래', lambda A, g: A['type'], lambda B: B['type'], kinds, kinds))
    for title, fa, fb, av, bv in T:
        res = cond_table(obs, base, fa, fb, av, bv, title)
        allres += [(title,) + x for x in strong(res)]
        out['T_' + title] = res
    # 쉼: A가 길고 빽빽하면 뒤 쉼이 긴가 (솔로 쉼 가운데로 나눈 배)
    print('   A 뒤 쉼 (그 솔로 쉼 가운데의 몇 배, 가운데값):', ' · '.join(f'A {k} {med(g / max(0.25, so["gapmed"]) for A, B, g, so in obs if A["len3"] == k):.2f}' for k in LEN3),
          '|', ' · '.join(f'A {k} {med(g / max(0.25, so["gapmed"]) for A, B, g, so in obs if A["dens3"] == k):.2f}' for k in DENS3))
    print('   B 앞 쉼 (같은 배)               :', ' · '.join(f'B {k} {med(g / max(0.25, so["gapmed"]) for A, B, g, so in obs if B["len3"] == k):.2f}' for k in LEN3))
    # 꼭대기 문장 뒤
    pk = [r for r in obs if r[0]['peak']]
    pkb = [r for r in base if r[0]['peak']]
    if len(pk) >= 30:
        print(f'   솔로 꼭대기 문장(가장 높은 음) 뒤 {len(pk)}: B 높이 높음 {fmt_lift(share(pk, lambda r: r[1]["reg3"] == "H"), share(pkb, lambda r: r[1]["reg3"] == "H"))}'
              f' · 낮음 {fmt_lift(share(pk, lambda r: r[1]["reg3"] == "L"), share(pkb, lambda r: r[1]["reg3"] == "L"))} · B 안에서 내림 {fmt_lift(share(pk, lambda r: r[1]["dir"] == "down"), share(pkb, lambda r: r[1]["dir"] == "down"))}'
              f' · B 짧음 {fmt_lift(share(pk, lambda r: r[1]["len3"] == "S"), share(pkb, lambda r: r[1]["len3"] == "S"))} · 뒤 쉼 배 {med(g / max(0.25, so["gapmed"]) for A, B, g, so in pk):.2f}')
        out['peak'] = {'n': len(pk), 'H': (share(pk, lambda r: r[1]['reg3'] == 'H'), share(pkb, lambda r: r[1]['reg3'] == 'H')), 'down': (share(pk, lambda r: r[1]['dir'] == 'down'), share(pkb, lambda r: r[1]['dir'] == 'down'))}
    if typed:
        # 전문가 표시: B가 바로 앞 아이디어를 받아(#) 여나 — A 결 · 쉼에 따라
        ro_ = [(A, B, g) for A, B, g, so in obs if 'refopen' in B]
        if ro_:
            print('   B 첫 아이디어가 바로 앞을 받는 표시(#)로 열림:', f'전체 {100*share(ro_, lambda r: r[1]["refopen"]):.0f}%', '· A 길이별', ' · '.join(f'{k} {100*share([r for r in ro_ if r[0]["len3"] == k], lambda r: r[1]["refopen"]):.0f}%' for k in LEN3),
                  '· 쉼별', ' · '.join(f'{lab} {100*share([r for r in ro_ if gapb(r[2]) == lab], lambda r: r[1]["refopen"]):.0f}%' for a, b, lab in GAPB))
            out['refopen'] = {k: share([r for r in ro_ if r[0]['len3'] == k], lambda r: r[1]['refopen']) for k in LEN3}
    if allres:
        print('   뚜렷한 것 (배가 1에서 0.2 넘게 · |z| 3 넘게 · A 100 넘게):')
        for title, lift, a, b, po, pb, n, z in sorted(allres, key=lambda x: -abs(math.log(x[1])))[:18]:
            print(f'     {title}: A={a} → B={b} {100*po:.0f}% (섞기 {100*pb:.0f}%) {lift:.2f}배 n={n} z={z:+.1f}')
    out['strong'] = allres
    return out


# ---------- Q2 손 자리 ----------
def runs_of(seq, val):
    out, r = [], 0
    for x in seq:
        if x == val:
            r += 1
        else:
            if r:
                out.append(r)
            r = 0
    if r:
        out.append(r)
    return out


def q2(solos, label, rnd, obs, base, brief=False):
    print(f'\n=== {label} · 손 자리 (다음 문장을 어디서 받나): 짝 {len(obs)}')
    out = {}
    iv = lambda r: r[1]['first'] - r[0]['last']

    def ivstats(X):
        a = [abs(iv(r)) for r in X]
        return {'med': med(a), 'mean': st.mean(a), 'le2': share(a, lambda x: x <= 2), 'le5': share(a, lambda x: x <= 5), 'le7': share(a, lambda x: x <= 7), 'gt12': share(a, lambda x: x > 12),
                'up': share(X, lambda r: iv(r) > 0), 'dn': share(X, lambda r: iv(r) < 0), 'eq': share(X, lambda r: iv(r) == 0),
                'norm': med(abs(iv(r)) / r[3]['range'] for r in X)}
    so_, sb = ivstats(obs), ivstats(base)
    out['iv'] = (so_, sb)
    print(f'   A 끝 음 → B 첫 음 |음정| 가운데 {so_["med"]:.0f} · 평균 {so_["mean"]:.1f} (섞기 {sb["med"]:.0f} · {sb["mean"]:.1f}) · 솔로 음역(5~95%)에 대한 비 {so_["norm"]:.2f} (섞기 {sb["norm"]:.2f})')
    print(f'      같은 음 {fmt_lift(so_["eq"], sb["eq"])} · ±2 안 {fmt_lift(so_["le2"], sb["le2"])} · ±5 안 {fmt_lift(so_["le5"], sb["le5"])} · ±7 안 {fmt_lift(so_["le7"], sb["le7"])} · 옥타브 넘게 {fmt_lift(so_["gt12"], sb["gt12"])}')
    print(f'      위로 {100*so_["up"]:.0f}% · 아래로 {100*so_["dn"]:.0f}% (섞기 {100*sb["up"]:.0f} · {100*sb["dn"]:.0f})')
    inr = lambda r: sum(1 for p in r[1]['ps'] if r[0]['lo'] - 2 <= p <= r[0]['hi'] + 2) / r[1]['n']
    io, ib = st.mean(inr(r) for r in obs), st.mean(inr(r) for r in base)
    fi, fib = share(obs, lambda r: r[0]['lo'] <= r[1]['first'] <= r[0]['hi']), share(base, lambda r: r[0]['lo'] <= r[1]['first'] <= r[0]['hi'])
    out['inr'] = (io, ib); out['firstin'] = (fi, fib)
    print(f'   B 음 가운데 A 음역(±2) 안 몫 평균 {100*io:.0f}% (섞기 {100*ib:.0f}%, {io/ib:.2f}배) · B 첫 음이 A 음역(가장 낮은 ~ 높은) 안 {fmt_lift(fi, fib)}')
    # 무엇이 B 첫 음을 맞히나: a·A 끝 음 + b·A 평균 + (1-a-b)·솔로 가운데
    mae = lambda f, X=obs: st.mean(abs(r[1]['first'] - f(r)) for r in X)
    best = None
    for a10 in range(0, 11):
        for b10 in range(0, 11 - a10):
            a, b = a10 / 10, b10 / 10
            e = mae(lambda r: a * r[0]['last'] + b * r[0]['mean'] + (1 - a - b) * r[3]['med'])
            if best is None or e < best[0]:
                best = (e, a, b)
    pr = {'A 끝 음': mae(lambda r: r[0]['last']), 'A 평균': mae(lambda r: r[0]['mean']), '솔로 가운데': mae(lambda r: r[3]['med'])}
    out['mae'] = pr; out['blend'] = best
    print('   B 첫 음 맞히기 (평균 |차| 반음): ' + ' · '.join(f'{k} {v:.2f}' for k, v in pr.items()) + f' · 섞어 쓰기 가장 좋은 비 A 끝 {best[1]:.1f} + A 평균 {best[2]:.1f} + 솔로 가운데 {1-best[1]-best[2]:.1f} → {best[0]:.2f}')
    # 쉼 길이에 따라: 끌려가는 몫 k (B 첫 음 ≈ A 끝 음 + k·(솔로 가운데 - A 끝 음))
    rows = []
    out['bygap'] = {}
    for a_, b_, lab in GAPB:
        O = [r for r in obs if a_ <= r[2] < b_]
        Bs = [r for r in base if a_ <= r[2] < b_]
        if len(O) < 40:
            continue
        kbest = min((mae(lambda r, k=k / 10: r[0]['last'] + k * (r[3]['med'] - r[0]['last']), O), k / 10) for k in range(11))
        o5, b5 = share(O, lambda r: abs(iv(r)) <= 5), share(Bs, lambda r: abs(iv(r)) <= 5)
        o2, eq = share(O, lambda r: abs(iv(r)) <= 2), share(O, lambda r: iv(r) == 0)
        rows.append(f'{lab:>5}박 n={len(O):<5} |음정| 가운데 {med(abs(iv(r)) for r in O):.0f} (섞기 {med(abs(iv(r)) for r in Bs):.0f}) · 같은 음 {100*eq:.0f}% · ±2 안 {100*o2:.0f}% · ±5 안 {100*o5:.0f}% ({o5/max(1e-9, b5):.2f}배) · 가운데로 끌려가는 몫 k {kbest[1]:.1f}')
        out['bygap'][lab] = (len(O), med(abs(iv(r)) for r in O), med(abs(iv(r)) for r in Bs), o5, b5, kbest[1], eq, o2)
    print('   쉼 길이에 따라:\n     ' + '\n     '.join(rows))
    # 고무줄: A 끝 음이 솔로 가운데에서 멀수록 B 첫 음은 얼마나 돌아오나 (B 첫 음 - A 끝 음, 가운데값)
    rb = []
    out['rubber'] = {}
    for lo_, hi_, lab in OFFB:
        O = [r for r in obs if lo_ <= r[0]['last'] - r[3]['med'] < hi_]
        Bs = [r for r in base if lo_ <= r[0]['last'] - r[3]['med'] < hi_]
        if len(O) < 40:
            continue
        rb.append(f'{lab}: {med(iv(r) for r in O):+.0f} (섞기 {med(iv(r) for r in Bs):+.0f}, n={len(O)})')
        out['rubber'][lab] = (med(iv(r) for r in O), med(iv(r) for r in Bs), len(O))
    print('   고무줄 (A 끝 음 - 솔로 가운데 → B 첫 음 - A 끝 음 가운데값): ' + ' · '.join(rb))
    # 톱니: 내려간 문장 뒤엔 위에서 다시 · 올라간 문장 뒤엔 아래에서 다시? / 끝 걸음과 같은 쪽으로 이어 가나
    sd = (share([r for r in obs if r[0]['dir'] == 'down'], lambda r: iv(r) > 0), share([r for r in base if r[0]['dir'] == 'down'], lambda r: iv(r) > 0))
    su = (share([r for r in obs if r[0]['dir'] == 'up'], lambda r: iv(r) < 0), share([r for r in base if r[0]['dir'] == 'up'], lambda r: iv(r) < 0))
    cont = (share([r for r in obs if r[0]['lastiv'] and iv(r)], lambda r: (iv(r) > 0) == (r[0]['lastiv'] > 0)), share([r for r in base if r[0]['lastiv'] and iv(r)], lambda r: (iv(r) > 0) == (r[0]['lastiv'] > 0)))
    out['saw'] = (sd, su, cont)
    print(f'   톱니: 내려간 A 뒤 B가 위에서 {fmt_lift(*sd)} · 올라간 A 뒤 B가 아래에서 {fmt_lift(*su)} · A 끝 걸음과 같은 쪽으로 이어 감 {fmt_lift(*cont)}')
    # 거리(몇 문장 뒤)에 따라: 끝 음 → 첫 음, 평균 높이 자기 상관
    lag, acs = [], []
    for L in (1, 2, 3, 4, 6, 8):
        d, zz = [], []
        for so in solos:
            P = so['P']
            ms = [x['mean'] for x in P]
            if len(ms) < L + 3:
                continue
            mu, sdv = st.mean(ms), st.pstdev(ms) or 1
            for k in range(len(P) - L):
                d.append(abs(P[k + L]['first'] - P[k]['last']))
                zz.append(((ms[k] - mu) / sdv, (ms[k + L] - mu) / sdv))
        ac = sum(a * b for a, b in zz) / max(1, len(zz))
        lag.append(f'{L}: {med(d):.0f}')
        acs.append(f'{L}: {ac:+.2f}')
        out.setdefault('lag', {})[L] = (med(d), ac)
    print('   몇 문장 뒤의 첫 음 ↔ 끝 음 |음정| 가운데 ' + ' · '.join(lag) + f' (섞기 {sb["med"]:.0f})')
    print('   문장 평균 높이 자기 상관 (솔로 안 z) ' + ' · '.join(acs))
    # 높이 ↔ 빽빽함 · 길이 (솔로 안 순위 상관의 가운데값): 세게 칠 때 높이 가나
    rd = [spearman([x['mean'] for x in so['P']], [x['dens'] for x in so['P']]) for so in solos if len(so['P']) >= 8]
    rl = [spearman([x['mean'] for x in so['P']], [x['span'] for x in so['P']]) for so in solos if len(so['P']) >= 8]
    rd, rl = [x for x in rd if x == x], [x for x in rl if x == x]
    sdm = med(st.pstdev([x['mean'] for x in so['P']]) for so in solos if len(so['P']) >= 8)
    hl = med(st.mean([x['mean'] for x in so['P'] if x['reg3'] == 'H']) - st.mean([x['mean'] for x in so['P'] if x['reg3'] == 'L']) for so in solos if len(so['P']) >= 8)
    out['regcorr'] = (med(rd), med(rl), sdm, hl)
    print(f'   솔로 안 문장 높이 ↔ 빽빽함 순위 상관 가운데 {med(rd):+.2f} · ↔ 길이 {med(rl):+.2f} · 문장 평균 높이 표준편차 가운데 {sdm:.1f}반음 · 높음 - 낮음 삼분위 평균 차 {hl:.1f}반음')
    # 삼분위 옮겨 가기
    trans, transS = collections.Counter(), collections.Counter()
    runsH, runsHS, runsL, runsLS = [], [], [], []
    exitH, exitHS, entH, entHS = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter()
    hbars = []

    def ends(sq, ex, en):
        for i in range(1, len(sq)):
            if sq[i - 1] == 'H' and sq[i] != 'H':
                ex[sq[i]] += 1
            if sq[i] == 'H' and sq[i - 1] != 'H':
                en[sq[i - 1]] += 1
    for so in solos:
        seq = [x['reg3'] for x in so['P']]
        if len(seq) < 6:
            continue
        for a, b in zip(seq, seq[1:]):
            trans[(a, b)] += 1
        runsH += runs_of(seq, 'H'); runsL += runs_of(seq, 'L')
        ends(seq, exitH, entH)
        P = so['P']
        i = 0
        while i < len(P):  # 높은 데 머문 시간 (마디)
            if P[i]['reg3'] == 'H':
                j = i
                while j + 1 < len(P) and P[j + 1]['reg3'] == 'H':
                    j += 1
                hbars.append((P[j]['end'] - P[i]['t0']) / 4)
                i = j + 1
            else:
                i += 1
        for _ in range(20):
            sh = seq[:]
            rnd.shuffle(sh)
            for a, b in zip(sh, sh[1:]):
                transS[(a, b)] += 1
            runsHS += runs_of(sh, 'H'); runsLS += runs_of(sh, 'L')
            ends(sh, exitHS, entHS)

    def rowp(c, a):
        t = sum(c[(a, b)] for b in REG3)
        return {b: c[(a, b)] / max(1, t) for b in REG3}
    print('   높이 삼분위 옮겨 가기 P(B | A) [섞은 차례와의 배]:')
    out['trans'] = {}
    for a in REG3:
        po, ps_ = rowp(trans, a), rowp(transS, a)
        out['trans'][a] = (po, ps_)
        print(f'     A={a}: ' + ' · '.join(f'{b} {100*po[b]:.0f}% ({po[b]/max(1e-9, ps_[b]):.2f})' for b in REG3))
    stay, stayS = sum(trans[(a, a)] for a in REG3) / max(1, sum(trans.values())), sum(transS[(a, a)] for a in REG3) / max(1, sum(transS.values()))
    jump, jumpS = (trans[('L', 'H')] + trans[('H', 'L')]) / max(1, sum(trans.values())), (transS[('L', 'H')] + transS[('H', 'L')]) / max(1, sum(transS.values()))
    print(f'     같은 칸에 머묾 {fmt_lift(stay, stayS)} · 낮음↔높음 한 번에 건너뜀 {fmt_lift(jump, jumpS)}')
    out['stay'] = (stay, stayS); out['jump'] = (jump, jumpS)

    def rl_(rs):
        c = collections.Counter(min(r, 5) for r in rs)
        t = sum(c.values())
        return ' · '.join(f'{k if k < 5 else "5+"}: {100*c[k]/max(1, t):.0f}%' for k in range(1, 6)) + f' (평균 {st.mean(rs) if rs else 0:.2f})'
    print(f'   높음이 잇따르는 문장 수: {rl_(runsH)}\n      섞은 차례            : {rl_(runsHS)}')
    print(f'   낮음이 잇따르는 문장 수: {rl_(runsL)}\n      섞은 차례            : {rl_(runsLS)}')
    if hbars:
        print(f'   높음에 머무는 시간 (마디) 사분위 {[round(sorted(hbars)[int(f*(len(hbars)-1))], 1) for f in (0.25, 0.5, 0.75, 0.9)]}')
    pH = trans[('H', 'H')] / max(1, sum(trans[('H', b)] for b in REG3))
    out['runsH'] = (st.mean(runsH) if runsH else 0, st.mean(runsHS) if runsHS else 0, collections.Counter(min(r, 5) for r in runsH), pH, med(hbars) if hbars else float('nan'))
    eh, ehs, nh, nhs = sum(exitH.values()), sum(exitHS.values()), sum(entH.values()), sum(entHS.values())
    print(f'   높음에서 나올 때: 가운데로 {fmt_lift(exitH["M"]/max(1, eh), exitHS["M"]/max(1, ehs))} · 낮음으로 바로 {fmt_lift(exitH["L"]/max(1, eh), exitHS["L"]/max(1, ehs))}')
    print(f'   높음으로 들어갈 때: 가운데에서 {fmt_lift(entH["M"]/max(1, nh), entHS["M"]/max(1, nhs))} · 낮음에서 바로 {fmt_lift(entH["L"]/max(1, nh), entHS["L"]/max(1, nhs))}')
    out['exitH'] = (exitH['M'] / max(1, eh), exitHS['M'] / max(1, ehs)); out['entH'] = (entH['M'] / max(1, nh), entHS['M'] / max(1, nhs))
    # 오르내림 비대칭: 문장 평균 높이 차
    dm = [r[1]['mean'] - r[0]['mean'] for r in obs]
    upm, dnm = [d for d in dm if d >= 1], [-d for d in dm if d <= -1]
    big_up, big_dn = share(dm, lambda d: d >= 5), share(dm, lambda d: d <= -5)
    print(f'   문장 평균 높이 차 B-A: 오름 {100*len(upm)/len(dm):.0f}% (가운데 {med(upm):.1f}) · 내림 {100*len(dnm)/len(dm):.0f}% (가운데 {med(dnm):.1f}) · 5반음 넘게 오름 {100*big_up:.0f}% · 내림 {100*big_dn:.0f}%'
          f' · |차| 가운데 {med(abs(d) for d in dm):.1f} (섞기 {med(abs(r[1]["mean"] - r[0]["mean"]) for r in base):.1f})')
    out['dm'] = (len(upm) / len(dm), len(dnm) / len(dm), med(upm), med(dnm), big_up, big_dn, med(abs(d) for d in dm), med(abs(r[1]['mean'] - r[0]['mean']) for r in base))
    return out


# ---------- 잼 파트너 ----------
GEN_JS = r"""
const path = require('path');
const ROOT = __ROOT__;
['theory', 'fretboard', 'lines', 'scales', 'jamdata', 'ctdata', 'popdata', 'motifdata', 'phrasedata', 'guide'].forEach((f) => require(path.join(ROOT, 'js', f + '.js')));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (G.setCalm) G.setCalm(false); // 이 도구는 뼈대 전체(닻 · 채운 길 · 꾸밈 줄 · 필인)를 잰다 — 12-23 밤부터 [코드톤]만 켜면 느린 타겟음만 나오므로 (docs/guide.md '단계')
const mod = (n, m) => ((n % m) + m) % m;
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text, key) => { // app.js guideBars처럼: 칸마다 기능(그 자리 키) · 스케일 · 칸 번호
  const bars = text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
  const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key);
  flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(mod(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); c.scale = TH.keyChordScale(c.chord, k).tones.map((t) => t.pc); c.slot = i; });
  return bars;
};
const PROGS = [
  { id: 'autumn', key: { pc: 7, mode: 'minor' }, bpm: 135, text: '| Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 | Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 | Am7b5 | D7 | Gm6 | Gm6 | Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm7 Gb7 | Fm7 E7 | Ebmaj7 | D7 | Gm6 | Gm6 |' },
  { id: 'blues', key: { pc: 5, mode: 'major' }, bpm: 135, text: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |' },
  { id: 'loop251', key: { pc: 0, mode: 'major' }, bpm: 105, text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |' },
];
const CFGS = { ct: { ct: true, fill: true }, all: { ct: true, fill: true, orn: true, pass: true, ten: true, pent: true, blue: true, mi: true, alt: true } };
const panCycles = (n) => (n === 12 ? 2 : n < 16 ? Math.max(1, Math.round(32 / n)) : 1); // app.js panCycles
const out = [];
for (const P of PROGS) for (const [cid, cfg] of Object.entries(CFGS)) {
  const bars = barsOf(P.text, P.key), n = bars.length, pc = panCycles(n);
  const cycles = Math.ceil(__BARS__ / (n * pc)) * pc;
  const notes = [];
  let state = null;
  for (let cc = 0; cc < cycles; cc++) {
    const r = G.planCycle(bars, Object.assign({ rng: rngOf(__SEED__ + cc * 7919 + n), state, nextFirst: bars[0].cells[0].chord, key: P.key, two: true, feel: 'swing', bpm: P.bpm, pan: { bars: pc * n, at: (cc % pc) * n } }, cfg));
    r.bars.forEach((ns, b) => ns.forEach((q) => notes.push([Math.round((cc * n * 4 + b * 4 + q.at) * 1e4) / 1e4, Math.round(q.dur * 1e4) / 1e4, q.midi])));
    state = r.state;
  }
  out.push({ prog: P.id, cfg: cid, bars: n, panBars: pc * n, cycles, notes });
}
process.stdout.write(JSON.stringify(out));
"""


def run_gen(total_bars=GEN_BARS):
    js = GEN_JS.replace('__ROOT__', json.dumps(ROOT)).replace('__BARS__', str(total_bars)).replace('__SEED__', str(SEED % 100000))
    r = subprocess.run(['node', '-'], input=js.encode('utf-8'), capture_output=True, cwd=ROOT)
    if r.returncode:
        raise SystemExit('node 실패: ' + r.stderr.decode('utf-8', 'replace')[:2000])
    return json.loads(r.stdout.decode('utf-8'))


def gen_notes(run):
    return sorted(({'at': at, 'p': int(midi), 'len': dur} for at, dur, midi in run['notes']), key=lambda x: x['at'])


def gen_solos(run):
    """잼 파트너 한 줄을 판 단위로 이어 붙여 GEN_SOLO_BARS마디쯤의 '솔로'로 나눈다 → 자동으로 끊은 문장"""
    per = max(1, round(GEN_SOLO_BARS / run['panBars'])) * run['panBars'] * 4  # 솔로 하나의 박 수
    by = collections.defaultdict(list)
    for x in gen_notes(run):
        by[int(x['at'] // per)].append(x)
    out = []
    for k in sorted(by):
        ns = by[k]
        if len(ns) < 20:
            continue
        P = [phrase([ns[i] for i in ix]) for ix in auto_split(ns)]
        if len(P) < 4:
            continue
        out.append(finish_solo({'id': f"{run['prog']}-{run['cfg']}-{k}", 'group': 'gen', 'ns': ns, 'P': P}))
    return out


def ioi_spans(note_lists, T=2.0):
    """시작 사이가 T박 넘게에서 끊은 문장의 첫 음 ~ 끝 음 박 (음 길이를 안 보는 잣대) 사분위"""
    sp = []
    for ns in note_lists:
        sp += [ns[ix[-1]]['at'] - ns[ix[0]]['at'] for ix in auto_split(ns, ioi=T)]
    sp.sort()
    return [round(sp[int(f * (len(sp) - 1))], 1) for f in (0.25, 0.5, 0.75, 0.9)]


def side_by_side(rows):
    """한눈에: 자동으로 끊은 실제 솔로 묶음 ↔ 잼 파트너 줄"""
    g = lambda d, k, i=0: d[k][i]
    keys = [('짝', lambda o: o['n']),
            ('문장 길이 가운데(박)', lambda o: o['span']), ('짧음(<4박) %', lambda o: 100 * o['q1']['len3']['S']), ('긺(10박+) %', lambda o: 100 * o['q1']['len3']['L']),
            ('IOI2 문장 박 가운데', lambda o: o['ioi'][1]), ('IOI2 문장 박 3사분위', lambda o: o['ioi'][2]),
            ('마디 줄 건넘 %', lambda o: 100 * o['q1']['bars1']), ('마디 줄 3+ 건넘 %', lambda o: 100 * o['q1']['bars3']),
            ('쉼 가운데(박)', lambda o: o['gap']), ('박당 음', lambda o: o['dens']),
            ('16분 칸 문장 %', lambda o: 100 * o['q1']['grid']['16']), ('셋잇단 칸 문장 %', lambda o: 100 * o['q1']['grid']['t']),
            ('|끝→첫| 평균', lambda o: o['q2']['iv'][0]['mean']), ('  섞기', lambda o: o['q2']['iv'][1]['mean']),
            ('같은 음으로 받기 %', lambda o: 100 * o['q2']['iv'][0]['eq']), ('  섞기 %', lambda o: 100 * o['q2']['iv'][1]['eq']),
            ('±2 안 %', lambda o: 100 * o['q2']['iv'][0]['le2']), ('  섞기 %', lambda o: 100 * o['q2']['iv'][1]['le2']),
            ('±5 안 %', lambda o: 100 * o['q2']['iv'][0]['le5']), ('  섞기 %', lambda o: 100 * o['q2']['iv'][1]['le5']),
            ('옥타브 넘게 %', lambda o: 100 * o['q2']['iv'][0]['gt12']), ('음역 비 가운데', lambda o: o['q2']['iv'][0]['norm']),
            ('B가 A 음역 안 %', lambda o: 100 * o['q2']['inr'][0]), ('  섞기 %', lambda o: 100 * o['q2']['inr'][1]),
            ('맞히기 A끝', lambda o: o['q2']['mae']['A 끝 음']), ('맞히기 A평균', lambda o: o['q2']['mae']['A 평균']), ('맞히기 솔로가운데', lambda o: o['q2']['mae']['솔로 가운데']),
            ('섞기 비 A끝', lambda o: o['q2']['blend'][1]), ('섞기 비 A평균', lambda o: o['q2']['blend'][2]),
            ('쉼1-2 같은음 %', lambda o: 100 * o['q2']['bygap']['1-2'][6]), ('쉼1-2 ±5 %', lambda o: 100 * o['q2']['bygap']['1-2'][3]), ('쉼1-2 끌림 k', lambda o: o['q2']['bygap']['1-2'][5]),
            ('쉼2-4 ±5 %', lambda o: 100 * o['q2']['bygap']['2-4'][3]), ('쉼2-4 끌림 k', lambda o: o['q2']['bygap']['2-4'][5]),
            ('쉼4-8 ±5 %', lambda o: 100 * o['q2']['bygap']['4-8'][3]), ('쉼4-8 끌림 k', lambda o: o['q2']['bygap']['4-8'][5]),
            ('고무줄 >=7', lambda o: o['q2']['rubber']['>=7'][0]), ('고무줄 3..7', lambda o: o['q2']['rubber']['3..7'][0]), ('고무줄 -7..-3', lambda o: o['q2']['rubber']['-7..-3'][0]), ('고무줄 <=-7', lambda o: o['q2']['rubber']['<=-7'][0]),
            ('내린 뒤 위에서 %', lambda o: 100 * o['q2']['saw'][0][0]), ('  섞기 %', lambda o: 100 * o['q2']['saw'][0][1]),
            ('높이 자기상관 1', lambda o: o['q2']['lag'][1][1]), ('높이 자기상관 2', lambda o: o['q2']['lag'][2][1]), ('높이 자기상관 4', lambda o: o['q2']['lag'][4][1]), ('높이 자기상관 8', lambda o: o['q2']['lag'][8][1]),
            ('높이↔빽빽함 상관', lambda o: o['q2']['regcorr'][0]), ('높이↔길이 상관', lambda o: o['q2']['regcorr'][1]), ('문장높이 SD', lambda o: o['q2']['regcorr'][2]), ('높-낮 삼분위 차', lambda o: o['q2']['regcorr'][3]),
            ('삼분위 머묾 %', lambda o: 100 * o['q2']['stay'][0]), ('  섞기 %', lambda o: 100 * o['q2']['stay'][1]),
            ('높음 머묾 P(H→H) %', lambda o: 100 * o['q2']['runsH'][3]), ('낮↔높 건너뜀 %', lambda o: 100 * o['q2']['jump'][0]),
            ('높음 줄 평균', lambda o: o['q2']['runsH'][0]), ('  섞기', lambda o: o['q2']['runsH'][1]), ('높음 머문 마디 가운데', lambda o: o['q2']['runsH'][4]),
            ('높음→가운데 %', lambda o: 100 * o['q2']['exitH'][0]), ('가운데→높음 %', lambda o: 100 * o['q2']['entH'][0]),
            ('평균높이 |차|', lambda o: o['q2']['dm'][6]), ('  섞기', lambda o: o['q2']['dm'][7]),
            ('길이 같음 %', lambda o: 100 * o['q1']['same_길이'][0]), ('  섞기 %', lambda o: 100 * o['q1']['same_길이'][1]),
            ('길이 상관', lambda o: o['q1']['corr_len'][0]), ('  섞기', lambda o: o['q1']['corr_len'][1]),
            ('빽빽함 상관', lambda o: o['q1']['corr_dens'][0]), ('  섞기', lambda o: o['q1']['corr_dens'][1]),
            ('긴 쉼 뒤 긴 문장 %', lambda o: 100 * o['q1']['gapL'][0]), ('  섞기 %', lambda o: 100 * o['q1']['gapL'][1]),
            ('리듬 칸 같음 %', lambda o: 100 * o['q1']['same_리듬 칸'][0]), ('  섞기 %', lambda o: 100 * o['q1']['same_리듬 칸'][1]),
            ('시작 박 같음 %', lambda o: 100 * o['q1']['same_시작 박'][0]), ('  섞기 %', lambda o: 100 * o['q1']['same_시작 박'][1]),
            ('윤곽 같음 %', lambda o: 100 * o['q1']['same_윤곽'][0]), ('  섞기 %', lambda o: 100 * o['q1']['same_윤곽'][1]),
            ('정보량 길이 +', lambda o: o['q1']['mi']['길이'][0] - o['q1']['mi']['길이'][1]), ('정보량 빽빽함 +', lambda o: o['q1']['mi']['빽빽함'][0] - o['q1']['mi']['빽빽함'][1]),
            ('정보량 높이 +', lambda o: o['q1']['mi']['높이'][0] - o['q1']['mi']['높이'][1]), ('정보량 리듬 칸 +', lambda o: o['q1']['mi']['리듬 칸'][0] - o['q1']['mi']['리듬 칸'][1]),
            ('음정 조각 되쓰기 %', lambda o: 100 * o['q1']['mat']['ivc'][0]), ('  섞기 %', lambda o: 100 * o['q1']['mat']['ivc'][1]),
            ('리듬 조각 되쓰기 %', lambda o: 100 * o['q1']['mat']['ioc'][0]), ('  섞기 %', lambda o: 100 * o['q1']['mat']['ioc'][1])]
    names = [r[0] for r in rows]
    print('\n=== 나란히 (자동으로 끊은 문장끼리, 쉼 1박) ===')
    print(f'   {"":<22}' + ''.join(f'{n:>12}' for n in names))
    for lab, f in keys:
        vals = []
        for _, o in rows:
            try:
                v = f(o)
                vals.append(f'{v:>12.0f}' if isinstance(v, int) or abs(v) >= 10 else f'{v:>12.2f}')
            except Exception:
                vals.append(f'{"-":>12}')
        print(f'   {lab:<22}' + ''.join(vals))


def summarize(solos, label, rnd, typed, brief, notes=None):
    obs, base = pairs_of(solos, rnd)
    o1 = q1(solos, label, typed=typed, brief=brief, obs=obs, base=base)
    o2 = q2(solos, label, rnd, obs, base, brief=brief)
    ph = [x for so in solos for x in so['P']]
    return {'n': len(obs), 'q1': o1, 'q2': o2, 'span': med(x['span'] for x in ph), 'gap': med(g for A, B, g, so in obs), 'dens': med(x['dens'] for x in ph),
            'ioi': ioi_spans(notes if notes is not None else [so['ns'] for so in solos])}


def main():
    cmd = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.db') else ''
    rnd = random.Random(SEED)
    real = load_real()
    print(f'실제 솔로 {len(real)} (4/4 · 프리 뺌 · 문장 넷 넘게) · 전문가 문장 {sum(len(so["P"]) for so in real)} · 갈래 {dict(collections.Counter(so["group"] for so in real))}')
    if cmd in ('', 'real'):
        for g, name in GROUPS:
            S = [so for so in real if g == 'all' or so['group'] == g]
            summarize(S, f'실제 {name} (전문가 문장)', rnd, typed=True, brief=False)
    if cmd in ('', 'gen'):
        calibrate(real)
        rows = []
        for g, name in GROUPS:
            S = [auto_solo(so) for so in real if g == 'all' or so['group'] == g]
            rows.append((name.replace(' · ', '').replace(' 갈래', ''), summarize(S, f'실제 {name} (자동 끊기)', rnd, typed=False, brief=True)))
        runs = run_gen()
        for cfg in ('ct', 'all'):
            S = [so for run in runs if run['cfg'] == cfg for so in gen_solos(run)]
            rows.append((f'잼 {cfg}', summarize(S, f'잼 파트너 [{cfg}] 곡 셋 (자동 끊기)', rnd, typed=False, brief=(cfg == 'all'), notes=[gen_notes(r) for r in runs if r['cfg'] == cfg])))
            for run in runs:
                if run['cfg'] == cfg:
                    rows.append((f'{run["prog"][:6]}.{cfg}', summarize(gen_solos(run), f'잼 파트너 [{cfg}] {run["prog"]}', rnd, typed=False, brief=True, notes=[gen_notes(run)])))
        side_by_side(rows)


if __name__ == '__main__':
    main()
