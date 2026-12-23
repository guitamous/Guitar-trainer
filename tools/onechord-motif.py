"""한 코드 구간 공부 (12-23 밤 ~ 12-24): 실제 재즈 솔로에서 한 코드가 길게 이어지는 구간에서 연주자가 아이디어를 얼마나 되풀이 · 변주하고, 리듬 · 숨 · 음역을 어떻게 쓰는지 센다.
  python3 -I tools/onechord-motif.py          # 전부: 1 표본 · 2 아이디어 표시 · 3 리듬 꼴 · 4 빽빽함 · 숨 · 5 음역 · 6 긴 음 · 쉼 · 7 빠르기 묶음 · 8 믿을 만한가 · 9 잼 파트너 쪽과 같은 잣대
  python3 -I tools/onechord-motif.py gen      # 9만 (node tools/onechord-gen.js가 찍는 줄과 같은 차례 · 같은 정의로 실제 쪽 숫자)
잼 파트너(js/guide.js)가 한 코드 곡(원코드 잼)에서 무엇을 해야 할지 정하는 데 쓰는 숫자. 견줄 기준은 같은 자료의 '움직이는 화성'. 잼 파트너 쪽 같은 잣대는 node tools/onechord-gen.js.
숫자만 찍는다 — 음은 화면에도 파일에도 안 남기고 (곡 이름 · 연주자 이름만 표본을 보이려고 화면에), 파일은 아무것도 안 쓴다.
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/motif-learn.py load, 프리 재즈 뺌) · 전문가 아이디어 표시 (sections IDEA) · 전문가 문장 (sections PHRASE). DB는 읽기 전용으로 연다.
  박 줄이 4/4가 아닌 솔로는 뺀다 (솔로 정보는 4/4인데 박 줄이 3/4 · 1/4 · 섞인 것: 가운데 마디 가운데 넷 박이 아닌 마디가 ODD_MAX개 넘는 솔로).
- 갈래 (박 줄 beats에서. 코드 글이 빈 박은 앞 코드가 이어지는 것으로):
    한 코드   같은 코드 — motif-learn.py chord_of가 주는 (근음, 코드톤 묶음)이 같은 것 — 가 8마디(32박) 이상 이어지는 가장 긴 구간 (C7 → C9 → C7alt는 같은 코드 · 슬래시 베이스는 안 봄)
    중간      같은 코드가 4 ~ 7마디 (16 ~ 31박)
    움직임    한 코드가 2마디(8박) 이하로 바뀌는 구간 — 잇닿은 것끼리 한 덩어리.
              가 = 모든 솔로 · 나 = 한 코드 구간이 있는 바로 그 솔로들 · 다 = 포스트밥 · 퓨전 솔로 (한 코드 마디의 97%가 이 갈래 솔로라서 더한 기준) ·
              라 = 한 코드 구간을 친 연주자들의 솔로, 다른 곡까지 (나가 솔로 17개 · 아이디어 191개뿐이라 연주자 차이를 덜 다른 길로 더한 기준)
    2마디 넘고 4마디 못 되는 구간 · 코드 없음(NC)은 어느 쪽에도 안 넣는다.
  무엇이든 '시작한 자리'로 가른다: 아이디어 · 문장은 첫 음, 숨 · 쉼은 쉬기 시작한 때, 마디는 네 박이 다 한 구간(덩어리) 안일 때만 (온 마디).
- 아이디어 표시 (읽는 법은 motif-learn.py 머리글 · parse_label): '#' 갈래 = 바로 앞 아이디어의 변주 ('#' · '##' 거의 그대로 · '#+' '#-' 위 · 아래로 옮긴 변주) · '#N' = N번째 아이디어를 받음 (더 앞) ·
  '~' = 받는 표시가 아니라 앞에 쉬지 않고 붙여 말했다는 표시 · 'void->' = 쉼을 두고 연 아이디어. 변주의 연쇄 = 같은 구간 안에서 바로 앞의 변주가 잇따르는 수 (한 아이디어를 몇 번 굴리나).
- 리듬 꼴 (표시 없이 직접): 마디를 8분 칸 8개 (음이 시작하는 반 박) · 12분의 1박 칸 48개 (가장 가까운 칸 — onechord-gen.js와 같게)로 나눠 음이 시작하는 칸의 묶음.
  두 마디의 자카드(겹치는 칸 ÷ 둘 중 하나라도 찬 칸)가 0.75를 넘으면 '닮음' (onechord-gen.js와 같게 '> 0.75'. 0.75를 넣은 '≥ 0.75'도 한 줄 찍는다 — 8칸에서는 6/8 · 3/4이 흔해서 꽤 다르다).
  음이 둘 이하인 마디는 뺀다. 같은 구간 안에서 바로 앞 마디 · 두 마디 앞 · 네 마디 앞과 견준다.
  우연 = 같은 솔로 · 같은 갈래 안 아무 두 마디 (솔로마다 다 세어, 그 솔로의 견준 짝 수만큼 무게) — 솔로의 리듬 버릇(8분 줄만 치는 솔로는 아무 마디나 닮는다)을 뺀다.
  48칸은 실제 자료에서 낮게 나오는 잣대다: 자료가 스윙 8분 둘을 박마다 (0, 6칸)으로도 (0, 8) · (3, 9) · (0, 9)로도 적어서 같은 리듬이 다른 꼴이 된다 — 8칸이 든든한 쪽.
  그 차이를 보려고 닮음 몫만 두 가지 더 찍는다: 16분 칸 16개 · 스윙 8분을 반 박으로 접은 48칸 (한 박에 첫 칸과 셋잇단 셋째 칸만 있으면 그 음을 반 박 자리로).
  리듬이 닮은 짝의 음높이: (ㄱ) 마디의 모든 음으로 — 음 수가 같고 음정 차례가 같으면 그대로 / 통째로 옮김, 오르내림의 방향 차례만 같으면 윤곽만, 아니면 다름 (onechord-gen.js의 '오르내림까지 같음' = 앞의 셋) ·
  (ㄴ) 두 마디에 다 찬 칸의 (그 칸 첫) 음으로 같은 갈래 (음 하나가 더 붙거나 빠져도 견줌 · 다 찬 칸이 셋 못 되면 뺌) · 방향이 맞는 걸음 몫.
- 빽빽함 · 숨: 빈 마디 = 그 마디에서 시작하는 음이 없는 마디 · 음 길이는 다음 음 시작에서 자름 · 문장 길이 = 첫 음 ~ 끝 음이 끝날 때 (음 둘부터인 문장) · 숨 = 문장 끝 ~ 다음 문장 첫 음 (16박 넘는 것은 뺌).
  4마디 묶음 = 구간의 첫 온 마디부터 네 마디씩 (다 찬 묶음만). 높이 = 그 솔로 음높이 가운데값에서 반음 (묶음의 평균 높이는 음 넷부터 — onechord-gen.js와 같게).
- 믿을 만한가: 한 코드 구간이 있는 솔로가 서른둘이고 한 솔로(콜트레인 Impressions)가 마디의 4분의 1을 넘어, 솔로를 다시 뽑은 90% 구간 · 같은 솔로 안 견줌 · 큰 솔로 둘을 뺀 것 · 연주자마다 견줌을 같이 찍는다.
- 센 것 (12-24 · 솔로 435 · 한 코드 구간이 있는 솔로 32 · 구간 190 · 3507마디 · 그 안에서 시작한 아이디어 1482) — 숫자는 돌려서 본다, 여기는 줄거리만:
  · 바로 앞의 변주 몫: 모아 세면 한 코드 36% ↔ 움직임 20 ~ 22%. 그런데 콜트레인 Impressions 두 솔로(한 코드 마디의 40%)를 빼면 29%, 긴 구간(64마디 이상 · 솔로 8)은 36%, 그 밖의 짧은 구간은 22%.
    솔로마다 가운데값은 27 ↔ 17%, 연주자 안 차이(열 명)는 여섯이 크고 넷이 작고 가운데 +8%p, 같은 솔로 안(솔로 17 · 표본 작음)은 25 ↔ 35%로 거꾸로 — '한 코드라서'보다 '누가 · 어느 곡'이 크다.
  · 마디 리듬 꼴의 되풀이는 한 코드라고 늘지 않는다: 앞 마디와 닮음 8칸 17 ↔ 20% (우연의 1.33 ↔ 1.22배). 앞 마디 · 2마디 앞 · 4마디 앞이 거의 같다 (17 · 18 · 17%).
    칸을 잘게 나눌수록 실제 자료의 닮음은 떨어진다 (8칸 17% · 16칸 6.0% · 스윙을 접은 48칸 3.7% · 48칸 2.7%) — 칸이 딱 맞는 잼 파트너와 견줄 땐 8칸으로.
  · 한 코드 구간은 조금 성기고 (빠르기를 맞추면 마디당 음 −0.4 ~ −1.0) 빈 마디가 많고 (7 ↔ 4%) 숨이 조금 길고 (빠르기 묶음마다 +0.1초쯤 — Impressions 둘은 거꾸로 짧다) 4마디 묶음 사이에 음역을 더 옮긴다 (3.4 ↔ 2.7반음).
    긴 구간 여덟 가운데 여섯은 뒤 절반이 더 높다 (가운데 +1.9반음).
"""
import sys, os, re, random, bisect, sqlite3, unicodedata, importlib.util, collections, statistics as st
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # motif-learn.py는 stdout을 안 감싼다 (감싸는 도구를 같이 읽을 땐 두 번 감싸지 않게)
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_spec = importlib.util.spec_from_file_location('motif_learn', os.path.join(HERE, 'motif-learn.py')); ML = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ML)
DB = ML.DB if os.path.exists(ML.DB) else os.path.join(ROOT, ML.DB)

ONE_MIN = 32      # 박: 같은 코드가 이만큼(8마디)부터 한 코드 구간
MID_MIN = 16      # 박: 4 ~ 7마디 = 중간
MOV_MAX = 8       # 박: 2마디 이하 = 움직이는 화성
ODD_MAX = 2       # 가운데 마디 가운데 넷 박이 아닌 마디가 이보다 많으면 그 솔로는 뺌
SIM_N, SIM_D = 3, 4  # 리듬 꼴 자카드 0.75 (정수로 견줌: 4 × 겹침 > 3 × 합침)
MIN_NOTES = 3     # 음이 둘 이하인 마디는 리듬 견주기에서 뺌
LAGS = (1, 2, 4)  # 바로 앞 마디 · 두 마디 앞 · 네 마디 앞
LONG = 1.0        # 박: 이보다 길게 끄는 음 = 긴 음
REST = 2.0        # 박: 이보다 길게 쉬는 자리
BREATH_MAX = 16   # 박: 이보다 긴 문장 사이는 숨으로 안 셈 (phrase-shape.py와 같게)
GRP_MIN = 4       # 4마디 묶음의 평균 높이는 음이 이만큼부터 (onechord-gen.js와 같게)
VAMP = 64         # 마디: 이만큼부터인 한 코드 구간 = 긴 구간 (곡 하나가 통째로 한 코드인 꼴)
BANDS = (('♩160 아래', 0, 160), ('♩160 ~ 220', 160, 220), ('♩220 위', 220, 9999))
MODERN = ('POSTBOP', 'FUSION')
KINDS = ('lick', 'line', 'melody', 'rhythm', 'expressive', 'fragment', 'theme', 'quote', 'oscillation')
OPS = ('repeat', 'transpose', 'fit', 'bend', 'head', 'rhythm', 'contour', 'other')
CATS = ('same', 'shift', 'contour', 'diff')
FCATS = tuple('f_' + k for k in CATS)
CLS3 = ('one', 'mid', 'mov')
XGRIDS = (16, 'f48')  # 견줄 칸 둘 더 (닮음 몫만): 16분 칸 16개 · 스윙 8분을 반 박으로 접은 48칸 — 칸을 잘게 나눌수록 실제 자료의 닮음이 얼마나 떨어지는지 보려고
SEED = 20261223
BOOT = 1000       # 솔로를 다시 뽑는 횟수
NEED = {'ideas': 8, 'pl1': 8, 'pl4': 8, 'bars': 8, 'notes': 40}  # 솔로 하나의 몫을 낼 때 분모가 이만큼은 있어야
PERF_MIN = 20     # 연주자마다 견줄 때 두 쪽 다 아이디어가 이만큼은 있어야


def med(xs):
    xs = list(xs)
    return st.median(xs) if xs else float('nan')


def qt(xs, p):
    xs = sorted(xs)
    return xs[int(p * (len(xs) - 1))] if xs else float('nan')


def pc(a, b, d=0):
    return f'{100 * a / b:.{d}f}%' if b else '–'


def pn(a, b):
    """% 글자 없는 몫 (여러 값을 / 로 잇는 칸에)"""
    return f'{100 * a / b:.0f}' if b else '–'


def fx(x, d=1):
    return '–' if x is None or x != x else f'{x:.{d}f}'


def sg(x, d=2):
    return '–' if x is None or x != x else f'{x:+.{d}f}'


def wid(s):
    return sum(2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1 for ch in s)


def pad(s, w):
    return s + ' ' * max(1, w - wid(s))


def pop(x):
    return bin(x).count('1')


def sgn(x):
    return (x > 0) - (x < 0)


def label(v):
    """아이디어 글 → (앞에 붙음 '~', '#' 갈래, 몸 갈래, 번호 N, 쉼을 두고 엶).
    'void->#lick'은 '->' 뒤를 읽는다 (motif-learn.py parse_label은 글 맨 앞에서만 '#'을 찾아서 이런 것 열여덟 개를 새 아이디어로 센다 — 여기서는 변주로)"""
    void = False
    if '->' in v:
        head, v = v.split('->', 1)
        void = 'void' in head
        if head.startswith('~') and not v.startswith('~'):
            v = '~' + v
    t, h, kind, num = ML.parse_label(v)
    kind = re.sub(r'^[^a-z]+', '', kind.strip().lower()) or 'x'
    return t, h, kind, num, void


def relate(a, b):
    """두 음높이 줄 (길이가 같음) 사이: same 그대로 · shift 통째로 옮김 (같은 음정 차례) · contour 윤곽만 (오르내림의 방향 차례만 같음) · diff 다름 → (갈래, 방향이 맞는 걸음 수, 걸음 수)"""
    steps = len(a) - 1
    agree = sum(1 for i in range(steps) if sgn(a[i + 1] - a[i]) == sgn(b[i + 1] - b[i]))
    if all(x - y == a[0] - b[0] for x, y in zip(a, b)):
        return ('same' if a[0] == b[0] else 'shift'), agree, steps
    return ('contour' if agree == steps else 'diff'), agree, steps


def pitch_pair(x, y, g):
    """리듬이 닮은 두 마디의 음높이 → (ㄱ) 모든 음으로 본 갈래 (음 수가 다르면 diff) · (ㄴ) 둘 다 찬 칸의 음으로 본 (갈래, 맞는 걸음, 걸음) — 다 찬 칸이 셋 못 되면 short"""
    full = relate(x['ps'], y['ps'])[0] if len(x['ps']) == len(y['ps']) else 'diff'
    pa, pb = x['p%d' % g], y['p%d' % g]
    common = sorted(set(pa) & set(pb))
    if len(common) < 3:
        return full, ('short', 0, 0)
    return full, relate([pa[c] for c in common], [pb[c] for c in common])


def prepare(mid, so, title):
    """솔로 하나 → 구간 · 마디 · 아이디어 · 문장 · 갈래마다 센 수. 못 쓰는 솔로면 까닭 글"""
    N, B = so['notes'], so['beats']
    if len(N) < 2 or not B:
        return 'empty'
    per = collections.Counter(at // 4 for at, ch, cho in B)
    bs = sorted(per)
    if sum(1 for b in bs[1:-1] if per[b] != 4) > ODD_MAX:
        return 'meter'
    # ----- 박마다 코드 → 같은 코드가 이어지는 줄 → 갈래 구간
    seq = {}
    for at, ch, cho in B:
        if ch or at not in seq:
            seq[at] = ch
    runs = []; cur = None; txt = ''
    for at in range(min(seq), max(seq) + 1):
        ch = seq.get(at)
        if ch:
            k = ML.chord_of(ch)
            cur = (k[0], tuple(k[1])) if k else None
            txt = ch if k else ''
        if runs and runs[-1][2] == cur:
            runs[-1][1] = at + 1
        else:
            runs.append([at, at + 1, cur, txt])
    R = []
    for a, b, k, tx in runs:
        L = b - a
        cls = 'nc' if k is None else 'one' if L >= ONE_MIN else 'mid' if L >= MID_MIN else 'mov' if L <= MOV_MAX else 'btw'
        if cls == 'mov' and R and R[-1]['cls'] == 'mov' and R[-1]['b'] == a:
            R[-1]['b'] = b; R[-1]['nch'] += 1
        else:
            R.append({'cls': cls, 'a': a, 'b': b, 'txt': tx, 'nch': 1, 'snd': 0.0, 'phr': 0.0})
    starts = [r['a'] for r in R]

    def reg(t):
        i = bisect.bisect_right(starts, t) - 1
        return i if i >= 0 and t < R[i]['b'] else None

    def cls_of(i):
        return R[i]['cls'] if i is not None else None

    def spread(key, t0, t1):
        i = max(0, bisect.bisect_right(starts, t0) - 1)
        while i < len(R) and R[i]['a'] < t1:
            x = min(t1, R[i]['b']) - max(t0, R[i]['a'])
            if x > 0:
                R[i][key] += x
            i += 1

    # ----- 음: 길이는 다음 음 시작에서 자름
    M = len(N)
    end = [0.0] * M
    for i, n in enumerate(N):
        e = n['at'] + n['d'] / n['bd']
        if i + 1 < M and N[i + 1]['at'] < e:
            e = max(n['at'], N[i + 1]['at'])
        end[i] = e
    s0, s1 = N[0]['at'], max(end)
    medp = st.median(n['p'] for n in N)
    A = collections.defaultdict(collections.Counter)
    for r in R:
        r['dur'] = max(0.0, min(r['b'], s1) - max(r['a'], s0))  # 첫 음 ~ 끝 음이 끝날 때 사이에 든 박
        if r['dur'] > 0:
            A[r['cls']]['beats'] += r['dur']; A[r['cls']]['regs'] += 1
    for i, n in enumerate(N):
        c = cls_of(reg(n['at']))
        d = end[i] - n['at']
        spread('snd', n['at'], end[i])
        if c:
            A[c]['notes'] += 1; A[c]['long1'] += d > LONG; A[c]['long2'] += d > 2 * LONG
            A[c]['ioi1'] += i + 1 < M and N[i + 1]['at'] - n['at'] > LONG  # 다음 음 시작까지 한 박 넘게 (쉼까지 쳐서) — 음 길이를 다음 음까지 잇는 잼 파트너 쪽과 견줄 때
        if i + 1 < M:
            gap = N[i + 1]['at'] - end[i]
            c2 = cls_of(reg(end[i]))
            if c2 and gap > REST:
                A[c2]['rest2'] += 1; A[c2]['rest4'] += gap > 2 * REST
    # ----- 마디: 리듬 꼴 (8분 칸 = 음이 시작하는 반 박 · 12분의 1박 칸 = 가장 가까운 칸) · 칸마다 첫 음 · 모든 음
    byb = collections.defaultdict(list)
    for n in N:
        byb[int(n['at'] // 4)].append(n)
    BB = {}
    for b in range(int(s0 // 4), int(N[-1]['at'] // 4) + 1):
        r = reg(4 * b)
        full = r is not None and 4 * b + 4 <= R[r]['b']
        m8 = m16 = m48 = 0; p8 = {}; p48 = {}
        for n in byb.get(b, ()):
            pos = n['at'] - 4 * b
            c8, c48 = int(pos * 2 + 1e-9), int(pos * 12 + 0.5 + 1e-9) % 48
            m8 |= 1 << c8; m48 |= 1 << c48; m16 |= 1 << int(pos * 4 + 1e-9)
            p8.setdefault(c8, n['p']); p48.setdefault(c48, n['p'])
        mf = m48
        for bt in range(4):  # 스윙 8분을 반 박으로 접기: 한 박에 첫 칸 · 셋잇단 셋째 칸(8)만 있으면 그 8을 반 박(6)으로
            cells = (m48 >> (12 * bt)) & 0xFFF
            if cells & (1 << 8) and not cells & ~((1 << 0) | (1 << 8)):
                mf = (mf & ~(1 << (12 * bt + 8))) | (1 << (12 * bt + 6))
        ps = [n['p'] for n in byb.get(b, ())]
        x = {'b': b, 'r': r if full else None, 'cls': R[r]['cls'] if full else None, 'n': len(ps), 8: m8, 16: m16, 48: m48, 'f48': mf, 'p8': p8, 'p48': p48, 'ps': ps, 'psum': sum(ps) - medp * len(ps)}
        BB[b] = x
        if x['cls']:
            c = A[x['cls']]
            c['bars'] += 1; c['barnotes'] += x['n']; c['empty'] += x['n'] == 0; c['elig'] += x['n'] >= MIN_NOTES

    PC = collections.Counter()  # (갈래, 몇 마디 앞, 칸 수, 무엇) → 리듬이 닮은 짝에서 센 것: 음높이 갈래 (ㄴ) same … short · (ㄱ) f_same … · agree · steps
    for b, x in BB.items():
        if not x['cls'] or x['n'] < MIN_NOTES:
            continue
        for lag in LAGS:
            y = BB.get(b - lag)
            if not y or y['r'] != x['r'] or y['n'] < MIN_NOTES:
                continue
            c = A[x['cls']]
            c['pl%d' % lag] += 1
            for g in (8, 48):
                i_, u_ = pop(x[g] & y[g]), pop(x[g] | y[g])
                c[f'j{g}_{lag}'] += i_ / u_
                c[f'e{g}_{lag}'] += SIM_D * i_ >= SIM_N * u_
                if SIM_D * i_ > SIM_N * u_:
                    c[f's{g}_{lag}'] += 1
                    fcat, (cat, ag, stp) = pitch_pair(y, x, g)
                    k = (x['cls'], lag, g)
                    PC[k + ('f_' + fcat,)] += 1; PC[k + (cat,)] += 1; PC[k + ('agree',)] += ag; PC[k + ('steps',)] += stp
            for g in XGRIDS:
                c[f's{g}_{lag}'] += SIM_D * pop(x[g] & y[g]) > SIM_N * pop(x[g] | y[g])
    # 우연: 같은 솔로 안 아무 두 마디 (같은 갈래끼리 · 갈래 안 가리고 'any')
    C = collections.defaultdict(collections.Counter)
    el = [x for x in BB.values() if x['n'] >= MIN_NOTES]
    for i, x in enumerate(el):
        for j in range(i + 1, len(el)):
            y = el[j]
            keys = ('any', x['cls']) if x['cls'] == y['cls'] and x['cls'] in CLS3 else ('any',)
            for g in (8, 48):
                i_, u_ = pop(x[g] & y[g]), pop(x[g] | y[g])
                sim = SIM_D * i_ > SIM_N * u_
                if sim:
                    fcat, (cat, ag, stp) = pitch_pair(x, y, g)
                for k in keys:
                    c = C[(k, g)]
                    c['pairs'] += 1; c['sumJ'] += i_ / u_; c['simge'] += SIM_D * i_ >= SIM_N * u_
                    if sim:
                        c['sim'] += 1; c['f_' + fcat] += 1; c[cat] += 1; c['agree'] += ag; c['steps'] += stp
            for g in XGRIDS:
                sim = SIM_D * pop(x[g] & y[g]) > SIM_N * pop(x[g] | y[g])
                for k in keys:
                    C[(k, g)]['pairs'] += 1; C[(k, g)]['sim'] += sim
    # ----- 4마디 묶음 (구간의 첫 온 마디부터, 다 찬 묶음만): (음 수, 평균 높이 또는 None)
    fb = collections.defaultdict(list)
    for b in sorted(BB):
        if BB[b]['r'] is not None:
            fb[BB[b]['r']].append(BB[b])
    for i, r in enumerate(R):
        r['grp'] = []
        bars = fb.get(i, [])
        for k in range(len(bars) // 4):
            four = bars[4 * k:4 * k + 4]
            n = sum(x['n'] for x in four)
            r['grp'].append((n, sum(x['psum'] for x in four) / n if n >= GRP_MIN else None))
    # ----- 아이디어
    units = []
    for a_, e_, v in so['ideas']:
        ns = N[a_:e_ + 1]
        if ns:
            glue, h, kind, num, void = label(v)
            units.append({'ns': ns, 'glue': glue, 'h': h, 'kind': kind, 'num': num, 'void': void, 'e': min(e_, M - 1)})
    ideas, chains = [], []
    run, run_r, prev = 0, None, None
    for k, u in enumerate(units):
        far = bool(u['h']) and u['num'] is not None and 0 < u['num'] < k  # 번호 참조 (1부터): 더 앞의 아이디어 (motif-learn.py와 같게)
        typ = 'far' if far else 'imm' if u['h'] else 'new'
        ref = units[u['num'] - 1] if far else units[k - 1] if (u['h'] and k > 0) else None
        a0 = u['ns'][0]['at']; r = reg(a0); c = cls_of(r)
        rec = {'cls': c, 'r': r, 'typ': typ, 'nn': len(u['ns']), 'len': end[u['e']] - a0,
               'pos': (a0 - R[r]['a']) / 4 if r is not None else None, 'rlen': (R[r]['b'] - R[r]['a']) / 4 if r is not None else None}
        if ref is not None:
            x = ML.compare(ref['ns'], u['ns'])
            rec['op'] = ML.classify(x); rec['dt'] = x['dt']; rec['T'] = abs(x['T']); rec['refin'] = reg(ref['ns'][0]['at']) == r
        if typ == 'imm' and run and r == run_r:
            run += 1
        else:
            if run:
                chains.append((cls_of(run_r), run))
            run, run_r = (1 if typ == 'imm' else 0), r
        if c:
            ac = A[c]
            ac['ideas'] += 1; ac[typ] += 1; ac['glue'] += u['glue']; ac['void'] += u['void']; ac['k_' + u['kind']] += 1
            ac[typ + '_glue'] += u['glue']
            if typ == 'imm':
                ac['h' + (u['h'][:2] if u['h'].startswith('##') else u['h'])] += 1
                ac['ki_' + u['kind']] += 1
                ac['refin'] += bool(rec.get('refin'))
            if prev is not None and prev['r'] == r:
                was = 'imm' if prev['typ'] == 'imm' else 'not'
                ac['after_' + was] += 1; ac['imm_after_' + was] += typ == 'imm'
            # 잣대 맞춤: 이 아이디어가 시작한 마디 ↔ 견줄 아이디어(변주면 받은 것 · 새것이면 바로 앞 것)가 시작한 마디의 리듬 꼴
            other = ref if typ == 'imm' else units[k - 1] if (typ == 'new' and k > 0) else None
            if other is not None:
                x, y = BB.get(int(a0 // 4)), BB.get(int(other['ns'][0]['at'] // 4))
                if x and y and x is not y and x['r'] == y['r'] == r and x['n'] >= MIN_NOTES and y['n'] >= MIN_NOTES:
                    ac['cal_' + typ] += 1
                    for g in (8, 48):
                        ac[f'cal{g}_{typ}'] += SIM_D * pop(x[g] & y[g]) > SIM_N * pop(x[g] | y[g])
        prev = rec
        ideas.append(rec)
    if run:
        chains.append((cls_of(run_r), run))
    # ----- 문장 · 숨
    P = []
    for a_, e_, v in so['phrases']:
        ns = N[a_:e_ + 1]
        if not ns:
            continue
        t0, t1 = ns[0]['at'], max(end[a_:e_ + 1])
        ps = [n['p'] for n in ns]
        P.append({'t0': t0, 't1': t1, 'bd': st.median(n['bd'] for n in ns) or 0.5, 'nn': len(ns), 'rng': max(ps) - min(ps), 'cls': cls_of(reg(t0)), 'breath': None, 'bcls': None})
        spread('phr', t0, t1)
    for i, p in enumerate(P[:-1]):
        g = P[i + 1]['t0'] - p['t1']
        if 0 <= g <= BREATH_MAX:
            p['breath'] = g; p['bcls'] = cls_of(reg(p['t1']))
    for r in R:
        if r['dur'] > 0:
            A[r['cls']]['snd'] += r['snd']; A[r['cls']]['phr'] += r['phr']
    tempo = so['tempo'] or 0
    return {'mid': mid, 'perf': so['perf'], 'title': title, 'style': so['style'], 'tempo': tempo, 'band': next(i for i, (nm, lo, hi) in enumerate(BANDS) if lo <= tempo < hi),
            'R': R, 'A': A, 'C': C, 'PC': PC, 'ideas': ideas, 'chains': chains, 'P': P,
            'vamp': max([(r['b'] - r['a']) / 4 for r in R if r['cls'] == 'one' and r['dur'] > 0] or [0])}


def label_only(so):
    """박 줄이 4/4가 아니라 뺀 솔로를 아이디어 표시로만: (가장 긴 같은 코드 줄이 박의 몇 할인가, 아이디어 수, 바로 앞의 변주 수) — 마디를 안 쓰는 셈"""
    cur = None; runs = []
    for at, ch, cho in so['beats']:
        if ch:
            k = ML.chord_of(ch)
            cur = (k[0], tuple(k[1])) if k else None
        if runs and runs[-1][0] == cur:
            runs[-1][1] += 1
        else:
            runs.append([cur, 1])
    units = [label(v) for a, e, v in so['ideas'] if so['notes'][a:e + 1]]
    imm = sum(1 for k, (t, h, kind, num, void) in enumerate(units) if h and not (num is not None and 0 < num < k))
    return max([n for k, n in runs if k is not None] or [0]) / max(1, sum(n for k, n in runs)), len(units), imm


def exc(grid, lag=1):
    """그 솔로에서 앞 마디(lag마디 앞)와 리듬이 닮은 짝 수 − 우연이면 닮았을 짝 수 → 다시 뽑기에 넣는 분자"""
    def f(s, cls):
        c = s['C'].get((cls, grid)); a = s['A'][cls]
        return a[f's{grid}_{lag}'] - a[f'pl{lag}'] * (c['sim'] / c['pairs'] if c and c['pairs'] else 0.0)
    return f


class Grp:
    """갈래 하나 × 솔로 묶음 — 센 수를 모은 것"""
    def __init__(self, name, cls, solos):
        self.name, self.cls = name, cls
        self.S = [s for s in solos if s['A'][cls]['beats'] > 0]
        self.A = collections.Counter(); self.PC = collections.Counter()
        for s in self.S:
            self.A.update(s['A'][cls])
            for k, v in s['PC'].items():
                if k[0] == cls:
                    self.PC[k[1:]] += v
        self.ideas = [u for s in self.S for u in s['ideas'] if u['cls'] == cls]
        self.var = [u for u in self.ideas if u['typ'] == 'imm' and 'op' in u]
        self.phr = [p for s in self.S for p in s['P'] if p['cls'] == cls]
        self.phl = [p for p in self.phr if p['nn'] >= 2]  # 길이를 재는 문장: 음 둘부터 (onechord-gen.js와 같게)
        self.br = [p for s in self.S for p in s['P'] if p['bcls'] == cls]
        self.reg = [r for s in self.S for r in s['R'] if r['cls'] == cls and r['dur'] > 0]
        self.chains = [n for s in self.S for c, n in s['chains'] if c == cls]

    def per(self, num, den):
        """솔로마다 (분자, 분모) — 다시 뽑기에 쓴다. num은 센 것의 이름이거나 (솔로, 갈래) → 값 함수"""
        return {s['mid']: ((num(s, self.cls) if callable(num) else s['A'][self.cls][num]), s['A'][self.cls][den]) for s in self.S}

    def sim(self, grid, lag, key='s'):
        return self.A[f'{key}{grid}_{lag}'] / self.A['pl%d' % lag] if self.A['pl%d' % lag] else float('nan')

    def chance(self, grid, lag, what='sim', bucket=None):
        """우연: 솔로마다 (같은 갈래 안 아무 두 마디의 몫)을 그 솔로의 견준 짝 수로 무게 줘 평균. bucket='any'면 갈래를 안 가린 아무 두 마디"""
        num = den = 0.0
        for s in self.S:
            c = s['C'].get((bucket or self.cls, grid)); w = s['A'][self.cls]['pl%d' % lag]
            if c and c['pairs'] and w:
                num += w * c[what] / c['pairs']; den += w
        return num / den if den else float('nan')

    def chance_cat(self, grid, lag, cats):
        """우연히 리듬이 닮은 짝의 음높이 갈래 몫 (솔로마다 내어, 그 솔로의 닮은 짝 수로 무게). cats = CATS (ㄴ, 방향이 맞는 걸음 몫 'agree'도) 또는 FCATS (ㄱ)"""
        acc = collections.Counter(); den = 0.0
        for s in self.S:
            c = s['C'].get((self.cls, grid))
            if not c:
                continue
            m = sum(c[k] for k in cats)
            w = sum(s['PC'][(self.cls, lag, grid, k)] for k in cats)
            if m and w:
                for k in cats:
                    acc[k] += w * c[k] / m
                if cats is CATS and c['steps']:
                    acc['agree'] += w * c['agree'] / c['steps']
                den += w
        return {k: acc[k] / den for k in tuple(cats) + ('agree',)} if den else None


class Table:
    def __init__(self, cols, lw=46, cw=19):
        self.cols, self.lw, self.cw = cols, lw, cw

    def head(self):
        print((pad('', self.lw) + ''.join(pad(g.name, self.cw) for g in self.cols)).rstrip())

    def row(self, text, fn):
        print((pad('  ' + text, self.lw) + ''.join(pad(fn(g), self.cw) for g in self.cols)).rstrip())


def ratio(d, w=None):
    num = den = 0.0
    for m, (a, b) in d.items():
        k = 1 if w is None else w.get(m, 0)
        num += k * a; den += k * b
    return num / den if den else None


def boot(mids, specs):
    """솔로를 다시 뽑아 (같은 수만큼, 되풀이 뽑기) 몫의 90% 구간. specs = [(솔로 → (분자, 분모), 뺄 쪽 또는 None)]"""
    rng = random.Random(SEED)
    out = [[] for _ in specs]
    for _ in range(BOOT):
        w = collections.Counter(rng.choices(mids, k=len(mids)))
        for i, (a, b) in enumerate(specs):
            x = ratio(a, w); y = ratio(b, w) if b is not None else 0.0
            if x is not None and y is not None:
                out[i].append(x - y)
    return [(qt(o, .05), qt(o, .95)) if o else (float('nan'), float('nan')) for o in out]


def chain_cell(g):
    return '/'.join(pn(sum(1 for n in g.chains if lo <= n <= hi), len(g.chains)) for lo, hi in ((1, 1), (2, 2), (3, 999))) + f' ({len(g.chains)})'


def trans(g, idx, rel=False):
    """잇닿은 4마디 묶음 사이의 변화: idx 0 = 마디당 음 (rel이면 구간 평균으로 나눔) · 1 = 평균 높이 (둘 다 음이 GRP_MIN부터일 때)"""
    out = []
    for r in g.reg:
        G = r['grp']
        if len(G) < 2:
            continue
        m = sum(x[0] for x in G) / (4 * len(G))
        for a, b in zip(G, G[1:]):
            if idx == 0:
                if not rel:
                    out.append((b[0] - a[0]) / 4)
                elif m > 0:
                    out.append((b[0] - a[0]) / 4 / m)
            elif a[1] is not None and b[1] is not None:
                out.append(b[1] - a[1])
    return out


def halves(r):
    """구간의 앞 절반 · 뒤 절반 묶음: (마디당 음 앞, 뒤, 평균 높이 앞, 뒤) — 높이는 음이 넉넉한 묶음만"""
    G = r['grp']; h = len(G) // 2
    a, b = G[:h], G[-h:]
    hm = lambda xs: st.mean([x[1] for x in xs if x[1] is not None]) if any(x[1] is not None for x in xs) else None
    return sum(x[0] for x in a) / (4 * h), sum(x[0] for x in b) / (4 * h), hm(a), hm(b)


def sec1(T, SOLOS, dropped, one, movA):
    print(f'\n■ 1. 표본 — 솔로 {len(SOLOS)}개 (4/4 · 프리 재즈 뺌)')
    print('  박 줄이 4/4가 아니라 뺀 솔로: ' + (' · '.join(f'{p} — {t}' for m, p, t, why in dropped if why == 'meter') or '없음')
          + (f" · 음이나 박 줄이 없어 뺀 솔로 {sum(1 for d in dropped if d[3] != 'meter')}개" if any(d[3] != 'meter' for d in dropped) else ''))
    T.head()
    T.row('솔로', lambda g: str(len(g.S)))
    T.row('구간 (움직임은 잇닿은 덩어리)', lambda g: str(len(g.reg)))
    T.row('마디 (첫 음 ~ 끝 음 사이 박 ÷ 4)', lambda g: f"{g.A['beats'] / 4:.0f}")
    T.row('온 마디 (마디 단위로 세는 데 쓴 것)', lambda g: str(g.A['bars']))
    T.row('음', lambda g: str(g.A['notes']))
    T.row('그 안에서 시작한 아이디어', lambda g: str(g.A['ideas']))
    T.row('그 안에서 시작한 문장', lambda g: str(len(g.phr)))
    T.row('빠르기: 솔로 가운데 (사분위)', lambda g: f"♩{med(s['tempo'] for s in g.S):.0f} ({qt([s['tempo'] for s in g.S], .25):.0f} ~ {qt([s['tempo'] for s in g.S], .75):.0f})")
    oth = collections.Counter()
    for s in SOLOS:
        for c in ('btw', 'nc'):
            oth[c] += s['A'][c]['beats'] / 4
    print(f"  어느 쪽에도 안 넣은 것: 2마디 넘고 4마디 못 되는 구간 {oth['btw']:.0f}마디 · 코드 없음 {oth['nc']:.0f}마디")
    for nm, g in (('한 코드', one), ('움직임 가', movA)):
        print(f'  빠르기 묶음마다 {nm} (솔로 · 마디 · 아이디어): ' + ' ‖ '.join(
            f"{BANDS[k][0]} {sum(1 for s in g.S if s['band'] == k)} · {sum(s['A'][g.cls]['beats'] for s in g.S if s['band'] == k) / 4:.0f} · {sum(s['A'][g.cls]['ideas'] for s in g.S if s['band'] == k)}" for k in range(len(BANDS))))
    sty = collections.Counter()
    for s in one.S:
        sty[s['style']] += s['A']['one']['beats'] / 4
    print('  한 코드 마디의 갈래: ' + ' · '.join(f'{k} {v:.0f} ({pc(v, sum(sty.values()))})' for k, v in sty.most_common()))
    L = [(r['b'] - r['a']) / 4 for r in one.reg]
    edges = ((8, 12), (12, 16), (16, 24), (24, 32), (32, VAMP), (VAMP, 9999))
    print('  한 코드 구간 길이: ' + ' · '.join((f'{lo} ~ {hi - 1}마디' if hi < 9999 else f'{lo}마디 이상') + f' {sum(lo <= x < hi for x in L)}개' for lo, hi in edges) + f' · 가운데 {med(L):.0f}마디')
    print('  한 코드 구간이 있는 솔로 (마디 많은 차례) — 구간 수 [코드 마디×몇 번] · 마디 (한 코드 마디 가운데 몫) · 아이디어 · 바로 앞의 변주 · 앞 마디와 리듬 닮음 8칸 (짝) · 마디당 음:')
    tot = one.A['beats']
    for s in sorted(one.S, key=lambda s: -s['A']['one']['beats']):
        a = s['A']['one']
        segs = collections.Counter((r['txt'], round((r['b'] - r['a']) / 4)) for r in s['R'] if r['cls'] == 'one' and r['dur'] > 0)
        seg = ' · '.join(f'{t} {n}×{k}' for (t, n), k in segs.most_common(3)) + (' …' if len(segs) > 3 else '')
        print(f"     {s['perf']} — {s['title']} ({s['style']} ♩{s['tempo']:.0f}): {a['regs']} [{seg}] · {a['beats'] / 4:.0f} ({pc(a['beats'], tot)}) · {a['ideas']} · {pc(a['imm'], a['ideas'])} · {pc(a['s8_1'], a['pl1'])} ({a['pl1']}) · {fx(a['barnotes'] / a['bars'] if a['bars'] else None)}")


def sec2(T, one, mid_, extra):
    print('\n■ 2. 아이디어 표시로 본 되풀이 — 그 갈래 안에서 시작한 아이디어 가운데')
    T.head()
    T.row('아이디어 수', lambda g: str(g.A['ideas']))
    T.row('바로 앞의 변주 (# · ## · #+ · #−)', lambda g: pc(g.A['imm'], g.A['ideas'], 1))
    T.row('  그 가운데 # / ## / #+ / #− (%)', lambda g: '/'.join(pn(g.A['h' + h], g.A['imm']) for h in ('#', '##', '#+', '#-')))
    T.row('더 앞 (#N)', lambda g: f"{pc(g.A['far'], g.A['ideas'], 1)} ({g.A['far']})")
    T.row('새 아이디어 (# 없음)', lambda g: pc(g.A['new'], g.A['ideas'], 1))
    T.row('앞에 바로 붙음 (~) — 모든 아이디어 가운데', lambda g: pc(g.A['glue'], g.A['ideas'], 1))
    T.row('  변주 가운데 붙은 것 / 새것 가운데', lambda g: f"{pc(g.A['imm_glue'], g.A['imm'])} / {pc(g.A['new_glue'], g.A['new'])}")
    T.row('쉼을 두고 엶 (void->)', lambda g: f"{pc(g.A['void'], g.A['ideas'], 1)} ({g.A['void']})")
    for k in KINDS:
        T.row(f'몸 갈래 {k}', lambda g: f"{pc(g.A['k_' + k], g.A['ideas'], 1)} ({g.A['k_' + k]})")
    for k in ('lick', 'line', 'melody', 'rhythm', 'expressive'):
        T.row(f'{k} 가운데 바로 앞의 변주', lambda g: f"{pc(g.A['ki_' + k], g.A['k_' + k])} ({g.A['k_' + k]})")
    T.row('아이디어 길이: 음 수 · 박 (가운데)', lambda g: f"{fx(med(u['nn'] for u in g.ideas), 0)}음 · {fx(med(u['len'] for u in g.ideas))}박")
    T.row('변주의 연쇄: 1번/2번/3번부터 % (수)', chain_cell)
    T.row('  평균 길이 · 가장 긴 것', lambda g: f"{fx(st.mean(g.chains) if g.chains else None, 2)} · {max(g.chains) if g.chains else '–'}")
    T.row('변주 바로 뒤가 또 변주 (새것 뒤가 변주)', lambda g: f"{pc(g.A['imm_after_imm'], g.A['after_imm'])} ({pc(g.A['imm_after_not'], g.A['after_not'])})")
    T.row('변주가 받은 아이디어도 같은 구간 안', lambda g: pc(g.A['refin'], g.A['imm']))
    T.row('변주 짝 수 (받은 것 ↔ 변주)', lambda g: str(len(g.var)))
    T.row('  그대로/옮김/같은 도수/휜 꼴 (%)', lambda g: '/'.join(pn(sum(u['op'] == o for u in g.var), len(g.var)) for o in OPS[:4]))
    T.row('  앞만/리듬만/윤곽만/그 밖 (%)', lambda g: '/'.join(pn(sum(u['op'] == o for u in g.var), len(g.var)) for o in OPS[4:]))
    T.row('  받은 것과 시작 사이 (박 가운데)', lambda g: fx(med(u['dt'] for u in g.var)))
    T.row('  첫 음 옮김 0/±1-2/±3-4/±5-7/8+ (%)', lambda g: '/'.join(pn(sum(lo <= u['T'] <= hi for u in g.var), len(g.var)) for lo, hi in ((0, 0), (1, 2), (3, 4), (5, 7), (8, 99))))

    def by_pos(us, edges):
        return ' · '.join(f"{nm} {pc(sum(u['typ'] == 'imm' for u in X), len(X))} ({len(X)})" for nm, X in ((nm, [u for u in us if lo <= u['pos'] < hi]) for nm, lo, hi in edges))
    E4 = (('1 ~ 4마디', 0, 4), ('5 ~ 8', 4, 8), ('9 ~ 16', 8, 16), ('17 ~', 16, 9999))
    print('  한 코드 구간 안 자리마다 바로 앞의 변주 몫 (아이디어 수):')
    print('     전부: ' + by_pos(one.ideas, (('1 ~ 4마디', 0, 4), ('그 뒤', 4, 9999))) + '  ‖  ' + by_pos(one.ideas, E4))
    for nm, lo, hi in (('8 ~ 11마디 구간', 8, 12), ('12 ~ 23마디 구간', 12, 24), ('24 ~ 31마디 구간', 24, 32), (f'{VAMP}마디 이상인 구간', VAMP, 9999)):
        us = [u for u in one.ideas if lo <= u['rlen'] < hi]
        print(f'     {nm}: ' + by_pos(us, E4 if lo >= 12 else E4[:2]))
    print('     중간 (4 ~ 7마디): ' + by_pos(mid_.ideas, (('1 ~ 2마디', 0, 2), ('3 ~ 4', 2, 4), ('그 뒤', 4, 9999))))
    whole = [(p, t, n, i) for p, t, (share, n, i) in extra if share >= 0.9 and n]
    if whole:
        n2, i2 = one.A['ideas'] + sum(x[2] for x in whole), one.A['imm'] + sum(x[3] for x in whole)
        print('  박 줄이 4/4가 아니라 뺀 솔로 가운데 통째로 한 코드인 것 (마디를 안 쓰는 이 셈만): ' + ' · '.join(f'{p} — {t} 아이디어 {n} · 바로 앞의 변주 {pc(i, n)}' for p, t, n, i in whole)
              + f' → 넣으면 한 코드 {pc(i2, n2, 1)} ({n2})')


def sec3(T):
    print('\n■ 3. 표시 없이 직접 잰 되풀이 — 마디의 리듬 꼴이 같은 구간 안 앞 마디와 닮은 몫 (음 셋부터인 마디끼리 · 값 셋은 바로 앞 마디/2마디 앞/4마디 앞)')
    T.head()
    T.row('음 셋부터인 마디 몫 (수)', lambda g: f"{pc(g.A['elig'], g.A['bars'])} ({g.A['elig']})")
    T.row('견준 짝 수', lambda g: '/'.join(str(g.A['pl%d' % l]) for l in LAGS))
    for grid, nm in ((8, '8분 칸 8개'), (48, '12분의 1박 칸 48개')):
        T.row(f'{nm}: 닮음 자카드 > 0.75 (%)', lambda g: '/'.join(fx(100 * g.sim(grid, l), 0 if grid == 8 else 1) for l in LAGS))
        T.row('  우연: 같은 솔로 · 갈래 아무 두 마디 (%)', lambda g: '/'.join(fx(100 * g.chance(grid, l), 0 if grid == 8 else 1) for l in LAGS))
        T.row('  배 (닮음 ÷ 우연)', lambda g: '/'.join(fx(g.sim(grid, l) / g.chance(grid, l) if g.chance(grid, l) > 0 else None, 2) for l in LAGS))
        T.row('  우연: 갈래를 안 가린 아무 두 마디', lambda g: fx(100 * g.chance(grid, 1, 'sim', 'any'), 0 if grid == 8 else 1) + '%')
        T.row('  0.75도 넣으면 (≥ 0.75) (%) (우연)', lambda g: '/'.join(fx(100 * g.sim(grid, l, 'e'), 0) for l in LAGS) + f" ({fx(100 * g.chance(grid, 1, 'simge'), 0)})")
        T.row('  자카드 평균: 바로 앞 마디 (우연)', lambda g: fx(g.sim(grid, 1, 'j'), 2) + f" ({fx(g.chance(grid, 1, 'sumJ'), 2)})")
        T.row('  잣대 맞춤: 변주 ↔ 받은 것의 시작 마디', lambda g: f"{pc(g.A[f'cal{grid}_imm'], g.A['cal_imm'])} ({g.A['cal_imm']})")
        T.row('            새 아이디어 ↔ 바로 앞 것', lambda g: f"{pc(g.A[f'cal{grid}_new'], g.A['cal_new'])} ({g.A['cal_new']})")
    for grid, nm in ((16, '칸을 달리하면 — 16분 칸 16개: 닮음 (%)'), ('f48', '스윙 8분을 반 박으로 접은 48칸: 닮음 (%)')):
        T.row(nm, lambda g: '/'.join(fx(100 * g.sim(grid, l), 1) for l in LAGS))
        T.row('  우연 (%) · 배 (바로 앞 마디)', lambda g: f"{fx(100 * g.chance(grid, 1), 1)} · {fx(g.sim(grid, 1) / g.chance(grid, 1) if g.chance(grid, 1) > 0 else None, 2)}")
    print('  리듬이 닮은 짝(> 0.75) 가운데 음높이 — 그대로/통째로 옮김/윤곽만 같음/다름 % (짝 수) · 괄호만 있는 줄은 우연히 리듬이 닮은 짝에서:')
    print('    (ㄱ) 마디의 모든 음으로 (음 수가 다르면 다름 — onechord-gen.js의 "오르내림까지 같음" = 앞의 셋을 더한 것) · (ㄴ) 두 마디에 다 찬 칸의 음으로 (다 찬 칸 셋부터)')
    T.head()
    for grid in (8, 48):
        for lag in LAGS:
            def cell(cats):
                def f(g):
                    n = sum(g.PC[(lag, grid, k)] for k in cats)
                    return '/'.join(pn(g.PC[(lag, grid, k)], n) for k in cats) + f' ({n})'
                return f

            def cell0(cats):
                def f(g):
                    d = g.chance_cat(grid, lag, cats)
                    return '(' + '/'.join(fx(100 * d[k], 0) for k in cats) + ')' if d else '–'
                return f

            def same(g):
                n = sum(g.PC[(lag, grid, k)] for k in FCATS); d = g.chance_cat(grid, lag, FCATS)
                return f"{pc(n - g.PC[(lag, grid, 'f_diff')], n)} ({fx(100 * (1 - d['f_diff']), 0) if d else '–'}%)"

            def step(g):
                d = g.chance_cat(grid, lag, CATS)
                return f"{pc(g.PC[(lag, grid, 'agree')], g.PC[(lag, grid, 'steps')])} ({fx(100 * d['agree'], 0) if d else '–'}%)"
            where = '바로 앞 마디' if lag == 1 else f'{lag}마디 앞'
            T.row(f'{grid}칸 · {where} (ㄱ) 모든 음', cell(FCATS))
            if lag == 1:
                T.row('    우연히 닮은 짝', cell0(FCATS))
            T.row('    오르내림까지 같음 (우연)', same)
            T.row(f'{grid}칸 · {where} (ㄴ) 다 찬 칸', cell(CATS))
            if lag == 1:
                T.row('    우연히 닮은 짝', cell0(CATS))
            T.row('    방향이 맞는 걸음 몫 (우연)', step)


GCL = (('묶음 둘 (온 마디 8 ~ 11)', 2, 2), ('묶음 셋 (12 ~ 15)', 3, 3), ('묶음 넷 (16 ~ 19)', 4, 4), ('묶음 다섯 ~ 일곱 (20 ~ 31)', 5, 7), (f'긴 구간 ({VAMP}마디 이상)의 첫 여섯 묶음', VAMP // 4, 9999))


def sec4(T, one, mid_):
    print('\n■ 4. 빽빽함 · 숨')
    T.head()
    T.row('마디당 음 수 (평균)', lambda g: fx(g.A['barnotes'] / g.A['bars'] if g.A['bars'] else None, 2))
    T.row('빈 마디 몫 (시작하는 음이 없는 마디)', lambda g: f"{pc(g.A['empty'], g.A['bars'], 1)} ({g.A['empty']})")
    T.row('음이 울리는 몫 (시간)', lambda g: pc(g.A['snd'], g.A['beats']))
    T.row('문장 안인 몫 (시간 · 숨이 아닌 때)', lambda g: pc(g.A['phr'], g.A['beats']))
    T.row('문장 수 (그 안에서 시작 · 음 둘부터)', lambda g: str(len(g.phl)))
    T.row('문장 길이 박: 가운데 (사분위)', lambda g: f"{fx(med(p['t1'] - p['t0'] for p in g.phl))} ({fx(qt([p['t1'] - p['t0'] for p in g.phl], .25))} ~ {fx(qt([p['t1'] - p['t0'] for p in g.phl], .75))})")
    T.row('문장 길이 초: 가운데 (사분위)', lambda g: f"{fx(med((p['t1'] - p['t0']) * p['bd'] for p in g.phl), 2)} ({fx(qt([(p['t1'] - p['t0']) * p['bd'] for p in g.phl], .25), 2)} ~ {fx(qt([(p['t1'] - p['t0']) * p['bd'] for p in g.phl], .75), 2)})")
    T.row('문장의 음 수 가운데', lambda g: fx(med(p['nn'] for p in g.phl), 0))
    T.row('숨 수 (그 안에서 쉬기 시작)', lambda g: str(len(g.br)))
    T.row('숨 박: 가운데 (사분위)', lambda g: f"{fx(med(p['breath'] for p in g.br), 2)} ({fx(qt([p['breath'] for p in g.br], .25), 2)} ~ {fx(qt([p['breath'] for p in g.br], .75), 2)})")
    T.row('숨 초: 가운데 (사분위)', lambda g: f"{fx(med(p['breath'] * p['bd'] for p in g.br), 2)} ({fx(qt([p['breath'] * p['bd'] for p in g.br], .25), 2)} ~ {fx(qt([p['breath'] * p['bd'] for p in g.br], .75), 2)})")
    T.row('4마디 묶음 → 다음 묶음, 수', lambda g: str(len(trans(g, 0))))
    T.row('  마디당 음 변화 |Δ| 가운데 (÷ 구간 평균)', lambda g: f"{fx(med(abs(x) for x in trans(g, 0)), 2)} ({fx(med(abs(x) for x in trans(g, 0, True)), 2)})")
    T.row('  더 빽빽해진 몫 · Δ 가운데', lambda g: f"{pc(sum(x > 0 for x in trans(g, 0)), len(trans(g, 0)))} · {sg(med(trans(g, 0)))}")
    print('  한 코드 구간을 4마디 묶음으로 따라가며 — 마디당 음 수 (다 찬 묶음 수마다 따로):')
    for nm, lo, hi in GCL:
        regs = [r for r in one.reg if lo <= len(r['grp']) <= hi]
        if regs:
            K = min(6, max(len(r['grp']) for r in regs))
            print(f'     {nm} · 구간 {len(regs)}: ' + ' → '.join(fx(st.mean([r['grp'][k][0] / 4 for r in regs if len(r['grp']) > k]), 1) for k in range(K)))
    regs = [r for r in mid_.reg if r['grp']]
    print(f"     중간 (4 ~ 7마디) · 구간 {len(regs)}: {fx(st.mean([r['grp'][0][0] / 4 for r in regs]) if regs else None, 1)} (첫 묶음뿐)")
    for nm, lo, hi in (('묶음 둘 ~ 일곱인 구간', 2, 7), ('긴 구간', VAMP // 4, 9999)):
        hv = [halves(r) for r in one.reg if lo <= len(r['grp']) <= hi]
        rt = [b / a for a, b, x, y in hv if a > 0]
        print(f'     뒤 절반 ÷ 앞 절반, {nm} {len(rt)}: 가운데 {fx(med(rt), 2)} · 뒤가 더 빽빽한 구간 {pc(sum(x > 1 for x in rt), len(rt))}')
    # 긴 구간을 여덟 토막으로
    regs = [r for r in one.reg if len(r['grp']) >= VAMP // 4]
    if regs:
        dens = [[] for _ in range(8)]; hi_ = [[] for _ in range(8)]
        for r in regs:
            G = r['grp']; n = len(G)
            m = sum(x[0] for x in G) / n
            hs = [x[1] for x in G if x[1] is not None]
            mh = st.mean(hs) if hs else 0
            for k in range(8):
                part = [G[i] for i in range(n) if min(7, int(8 * i / n)) == k]
                if part and m > 0:
                    dens[k].append(sum(x[0] for x in part) / len(part) / m)
                ph = [x[1] for x in part if x[1] is not None]
                if ph:
                    hi_[k].append(st.mean(ph) - mh)
        us = [u for u in one.ideas if u['rlen'] >= VAMP]
        parts = [[u for u in us if min(7, int(8 * u['pos'] / u['rlen'])) == k] for k in range(8)]
        hv = [halves(r) for r in regs]
        print(f'  긴 한 코드 구간 ({VAMP}마디 이상 · 구간 {len(regs)})을 여덟 토막으로 (구간마다 같은 무게):')
        print('     마디당 음 (그 구간 평균의 배): ' + ' · '.join(fx(st.mean(d), 2) if d else '–' for d in dens) + f' — 뒤 절반이 더 빽빽한 구간 {sum(b > a for a, b, x, y in hv)} / {len(hv)}')
        ups = [y - x for a, b, x, y in hv if x is not None and y is not None]
        print('     높이 (그 구간 평균에서 반음): ' + ' · '.join(sg(st.mean(h), 1) if h else '–' for h in hi_) + f' — 뒤 절반이 더 높은 구간 {sum(u > 0 for u in ups)} / {len(ups)} · 뒤 − 앞 가운데 {sg(med(ups), 1)}반음')
        print('     바로 앞의 변주 몫 (아이디어 모아서): ' + ' · '.join(pc(sum(u['typ'] == 'imm' for u in X), len(X)) for X in parts) + f' (토막마다 아이디어 {min(len(X) for X in parts)} ~ {max(len(X) for X in parts)})')


def sec5(T, one):
    print('\n■ 5. 음역 — 4마디 묶음의 평균 높이 (그 솔로 가운데값에서 반음 · 음 넷부터인 묶음) · 문장 음폭')
    T.head()
    T.row('묶음 → 다음 묶음 (둘 다 음 넷부터), 수', lambda g: str(len(trans(g, 1))))
    T.row('  옮기는 폭 |Δ| 반음: 가운데 (사분위)', lambda g: f"{fx(med(abs(x) for x in trans(g, 1)), 2)} ({fx(qt([abs(x) for x in trans(g, 1)], .25))} ~ {fx(qt([abs(x) for x in trans(g, 1)], .75))})")
    T.row('  3반음 넘게 옮긴 몫', lambda g: pc(sum(abs(x) > 3 for x in trans(g, 1)), len(trans(g, 1))))
    T.row('  오른 몫 · Δ 가운데', lambda g: f"{pc(sum(x > 0 for x in trans(g, 1)), len(trans(g, 1)))} · {sg(med(trans(g, 1)))}")
    T.row('문장 음폭 반음: 가운데 (사분위)', lambda g: f"{fx(med(p['rng'] for p in g.phl), 0)} ({fx(qt([p['rng'] for p in g.phl], .25), 0)} ~ {fx(qt([p['rng'] for p in g.phl], .75), 0)})")
    T.row('  음 6 ~ 12개 문장만 (수)', lambda g: f"{fx(med(p['rng'] for p in g.phl if 6 <= p['nn'] <= 12), 0)} ({sum(1 for p in g.phl if 6 <= p['nn'] <= 12)})")
    T.row('  음 13 ~ 30개 문장만 (수)', lambda g: f"{fx(med(p['rng'] for p in g.phl if 13 <= p['nn'] <= 30), 0)} ({sum(1 for p in g.phl if 13 <= p['nn'] <= 30)})")
    print('  한 코드 구간을 4마디 묶음으로 따라가며 — 평균 높이 (다 찬 묶음 수마다 따로):')
    for nm, lo, hi in GCL:
        regs = [r for r in one.reg if lo <= len(r['grp']) <= hi]
        if regs:
            K = min(6, max(len(r['grp']) for r in regs))
            cells = []
            for k in range(K):
                hs = [r['grp'][k][1] for r in regs if len(r['grp']) > k and r['grp'][k][1] is not None]
                cells.append(sg(st.mean(hs), 1) if hs else '–')
            print(f'     {nm} · 구간 {len(regs)}: ' + ' → '.join(cells))
    for nm, lo, hi in (('묶음 둘 ~ 일곱인 구간', 2, 7), ('긴 구간', VAMP // 4, 9999)):
        ends = []
        for r in one.reg:
            hs = [x[1] for x in r['grp']]
            if lo <= len(hs) <= hi and hs[0] is not None and hs[-1] is not None:
                ends.append(hs[-1] - hs[0])
        print(f'     끝 묶음 − 첫 묶음, {nm} {len(ends)}: 가운데 {sg(med(ends))}반음 · 오른 구간 {pc(sum(x > 0 for x in ends), len(ends))} · 3반음 넘게 오름 {pc(sum(x > 3 for x in ends), len(ends))} / 내림 {pc(sum(x < -3 for x in ends), len(ends))}')


def sec6(T):
    print('\n■ 6. 긴 음 · 쉼')
    T.head()
    T.row('음 수', lambda g: str(g.A['notes']))
    T.row('한 박 넘게 끄는 음 몫', lambda g: f"{pc(g.A['long1'], g.A['notes'], 1)} ({g.A['long1']})")
    T.row('두 박 넘게 끄는 음 몫', lambda g: f"{pc(g.A['long2'], g.A['notes'], 1)} ({g.A['long2']})")
    T.row('다음 음 시작까지 한 박 넘는 음 몫', lambda g: f"{pc(g.A['ioi1'], g.A['notes'], 1)} ({g.A['ioi1']})")
    T.row('두 박 넘게 쉬는 자리 (100마디마다)', lambda g: f"{fx(400 * g.A['rest2'] / g.A['beats'] if g.A['beats'] else None)} ({g.A['rest2']})")
    T.row('네 박 넘게 쉬는 자리 (100마디마다)', lambda g: f"{fx(400 * g.A['rest4'] / g.A['beats'] if g.A['beats'] else None)} ({g.A['rest4']})")


def keyrows(T):
    T.head()
    T.row('솔로 · 마디 · 아이디어', lambda g: f"{len(g.S)} · {g.A['beats'] / 4:.0f} · {g.A['ideas']}")
    T.row('바로 앞의 변주 · 더 앞', lambda g: f"{pc(g.A['imm'], g.A['ideas'], 1)} · {pc(g.A['far'], g.A['ideas'], 1)}")
    T.row('앞에 바로 붙음 (~)', lambda g: pc(g.A['glue'], g.A['ideas'], 1))
    T.row('변주의 연쇄 1번/2번/3번부터 % (수)', chain_cell)
    T.row('변주 바로 뒤가 또 변주 (새것 뒤가 변주)', lambda g: f"{pc(g.A['imm_after_imm'], g.A['after_imm'])} ({pc(g.A['imm_after_not'], g.A['after_not'])})")
    T.row('앞 마디와 리듬 닮음 8칸 (우연 · 짝)', lambda g: f"{fx(100 * g.sim(8, 1), 0)}% ({fx(100 * g.chance(8, 1), 0)}% · {g.A['pl1']})")
    T.row('2마디 앞 / 4마디 앞과 닮음 8칸', lambda g: f"{fx(100 * g.sim(8, 2), 0)}% / {fx(100 * g.sim(8, 4), 0)}%")
    T.row('앞 마디와 리듬 닮음 48칸 (우연)', lambda g: f"{fx(100 * g.sim(48, 1))}% ({fx(100 * g.chance(48, 1))}%)")
    T.row('마디당 음 · 빈 마디', lambda g: f"{fx(g.A['barnotes'] / g.A['bars'] if g.A['bars'] else None, 2)} · {pc(g.A['empty'], g.A['bars'], 1)}")
    T.row('문장 길이 박 · 초 (가운데 · 수)', lambda g: f"{fx(med(p['t1'] - p['t0'] for p in g.phl))} · {fx(med((p['t1'] - p['t0']) * p['bd'] for p in g.phl), 2)} ({len(g.phl)})")
    T.row('숨 박 · 초 (가운데)', lambda g: f"{fx(med(p['breath'] for p in g.br), 2)} · {fx(med(p['breath'] * p['bd'] for p in g.br), 2)}")
    T.row('문장 안인 몫 · 음이 울리는 몫', lambda g: f"{pc(g.A['phr'], g.A['beats'])} · {pc(g.A['snd'], g.A['beats'])}")
    T.row('묶음 → 묶음 높이 |Δ| 가운데 (수)', lambda g: f"{fx(med(abs(x) for x in trans(g, 1)), 2)} ({len(trans(g, 1))})")
    T.row('문장 음폭 가운데', lambda g: fx(med(p['rng'] for p in g.phl), 0))
    T.row('한 박 넘게 끄는 음 · 두 박 넘는 쉼/100마디', lambda g: f"{pc(g.A['long1'], g.A['notes'], 1)} · {fx(400 * g.A['rest2'] / g.A['beats'] if g.A['beats'] else None)}")


METRICS = (('바로 앞의 변주 몫', 'imm', 'ideas', 100), ('더 앞 (#N) 몫', 'far', 'ideas', 100), ('앞에 바로 붙음 (~) 몫', 'glue', 'ideas', 100),
           ('앞 마디와 리듬 닮음 8칸', 's8_1', 'pl1', 100), ('  닮음 − 우연 (8칸)', exc(8), 'pl1', 100), ('4마디 앞과 리듬 닮음 8칸', 's8_4', 'pl4', 100), ('  닮음 − 우연 (4마디 앞)', exc(8, 4), 'pl4', 100),
           ('앞 마디와 리듬 닮음 48칸', 's48_1', 'pl1', 100), ('  닮음 − 우연 (48칸)', exc(48), 'pl1', 100), ('마디당 음 수', 'barnotes', 'bars', 1), ('빈 마디 몫', 'empty', 'bars', 100),
           ('한 박 넘게 끄는 음 몫', 'long1', 'notes', 100), ('두 박 넘는 쉼 (100마디마다)', 'rest2', 'beats', 400), ('문장 안인 몫', 'phr', 'beats', 100), ('음이 울리는 몫', 'snd', 'beats', 100))


def sec8(SOLOS, one, movA, movB, movC, movD, big):
    print('\n■ 8. 믿을 만한가')
    mids = [s['mid'] for s in SOLOS]
    movs = (movA, movB, movC, movD)
    specs = []
    for nm, num, den, k in METRICS:
        o = one.per(num, den)
        specs += [(o, g.per(num, den)) for g in movs] + [(o, None)]
    ci = boot(mids, specs)
    W = len(movs) + 1
    print(f'  (가) 솔로를 다시 뽑은 90% 구간 ({BOOT}번 · 솔로 {len(mids)}개에서 같은 수만큼 되풀이 뽑기) — 한 코드 값 [구간] · 한 코드 − 움직임 [구간] (구간이 0을 안 걸치면 *)')
    for i, (nm, num, den, k) in enumerate(METRICS):
        o = one.per(num, den)
        cells = []
        for j, g in enumerate(movs):
            lo, hi = ci[W * i + j]
            x = (ratio(o) or 0) - (ratio(g.per(num, den)) or 0)
            cells.append(f"{g.name[-1]} {k * x:+.1f} [{k * lo:+.1f} ~ {k * hi:+.1f}]{'*' if lo > 0 or hi < 0 else ''}")
        lo, hi = ci[W * i + W - 1]
        print(pad(f'     {nm}', 33) + pad(f'{fx(k * (ratio(o) or 0))} [{k * lo:.1f} ~ {k * hi:.1f}]', 22) + '차이 ' + ' · '.join(cells))
    # 같은 솔로 안
    both = [s for s in one.S if s['A']['mov']['beats'] > 0]
    a, b = collections.Counter(), collections.Counter()
    for s in both:
        a.update(s['A']['one']); b.update(s['A']['mov'])
    print(f"  (나) 같은 솔로 안에서 견줌 — 한 코드 구간과 움직이는 화성이 둘 다 있는 솔로 {len(both)}개 (움직임 쪽이 {b['beats'] / 4:.0f}마디 · 아이디어 {b['ideas']}개뿐이라 믿기 어려움):")
    print(f"     모아서: 바로 앞의 변주 한 코드 {pc(a['imm'], a['ideas'], 1)} ({a['ideas']}) ↔ 움직임 {pc(b['imm'], b['ideas'], 1)} ({b['ideas']}) · 앞 마디와 리듬 닮음 8칸 {pc(a['s8_1'], a['pl1'])} ({a['pl1']}) ↔ {pc(b['s8_1'], b['pl1'])} ({b['pl1']})"
          f" · 마디당 음 {fx(a['barnotes'] / a['bars'], 2)} ↔ {fx(b['barnotes'] / b['bars'], 2)} · 빈 마디 {pc(a['empty'], a['bars'], 1)} ↔ {pc(b['empty'], b['bars'], 1)}")
    print('     솔로마다 (둘 다 넉넉한 솔로만 · 솔로마다 한 코드 − 움직임):')
    for nm, num, den, k in METRICS:
        if callable(num) or den == 'beats':
            continue
        rows = [(k * s['A']['one'][num] / s['A']['one'][den], k * s['A']['mov'][num] / s['A']['mov'][den]) for s in both if s['A']['one'][den] >= NEED[den] and s['A']['mov'][den] >= NEED[den]]
        df = [x - y for x, y in rows]
        print(pad(f'       {nm}', 33) + (f'솔로 {len(rows)}: 한 코드가 더 큰 솔로 {sum(d > 0 for d in df)} · 작은 솔로 {sum(d < 0 for d in df)} · 차이 가운데 {sg(med(df), 1)} · 한 코드 가운데 {fx(med(x for x, y in rows))} ↔ 움직임 {fx(med(y for x, y in rows))}' if rows else '둘 다 넉넉한 솔로 없음'))
    # 한 코드를 쪼개 보면
    print(f"  (다) 한 코드를 쪼개 보면 — 큰 둘 뺌 = 마디가 가장 많은 두 솔로({' · '.join(s['perf'] + ' — ' + s['title'] + ' ♩' + format(s['tempo'], '.0f') for s in SOLOS if s['mid'] in big)})를 뺀 것 ·")
    print(f'       긴 구간 = 가장 긴 한 코드 구간이 {VAMP}마디 이상인 솔로 (곡이 통째로 한 코드인 꼴) · 짧은 구간 = 나머지 (8 ~ 31마디 구간: 모드 곡 · 블루스 첫머리 따위, 큰 둘도 여기):')
    vamp = Grp('긴 구간', 'one', [s for s in SOLOS if s['vamp'] >= VAMP])
    short2 = Grp('짧은 구간, 큰 둘 뺌', 'one', [s for s in SOLOS if s['vamp'] < VAMP and s['mid'] not in big])
    keyrows(Table([one, Grp('큰 둘 뺌', 'one', [s for s in SOLOS if s['mid'] not in big]), vamp, Grp('짧은 구간', 'one', [s for s in SOLOS if s['vamp'] < VAMP]), short2, movA], lw=46, cw=22))
    print('     솔로마다 같은 무게 — 솔로마다 몫을 내고 그 가운데값 (사분위 · 넉넉한 솔로 수):')
    T = Table([one, vamp, short2, movA, movC, movD], lw=33, cw=26)
    T.head()
    for nm, num, den, k in METRICS:
        if callable(num) or den == 'beats':
            continue

        def cell(g):
            xs = [k * s['A'][g.cls][num] / s['A'][g.cls][den] for s in g.S if s['A'][g.cls][den] >= NEED[den]]
            return f'{fx(med(xs))} ({fx(qt(xs, .25))} ~ {fx(qt(xs, .75))} · {len(xs)})'
        T.row('     ' + nm.strip(), cell)
    # 연주자마다
    P = collections.defaultdict(lambda: {'one': collections.Counter(), 'mov': collections.Counter(), 'n1': 0, 'n2': 0})
    names = set(s['perf'] for s in one.S)
    for s in SOLOS:
        if s['perf'] in names:
            p = P[s['perf']]
            p['one'].update(s['A']['one']); p['mov'].update(s['A']['mov'])
            p['n1'] += s['A']['one']['beats'] > 0; p['n2'] += s['A']['mov']['beats'] > 0
    rows = sorted((p for p in P.items() if p[1]['one']['ideas'] >= PERF_MIN and p[1]['mov']['ideas'] >= PERF_MIN), key=lambda p: -p[1]['one']['ideas'])
    print(f'  (라) 연주자마다 — 한 코드 구간 ↔ 그 연주자의 움직이는 화성 (다른 곡까지 · 두 쪽 다 아이디어 {PERF_MIN}개부터인 연주자 {len(rows)}명 / 한 코드 구간을 친 연주자 {len(names)}명):')
    print('       ' + pad('', 22) + pad('한 코드: 솔로 · 아이디어 · 변주 · 리듬 닮음 8칸 (짝) · 마디당 음', 60) + '움직임: 솔로 · 아이디어 · 변주 · 리듬 닮음 8칸 (짝) · 마디당 음')
    cell = lambda a, n: f"{n} · {a['ideas']} · {pc(a['imm'], a['ideas'])} · {pc(a['s8_1'], a['pl1'])} ({a['pl1']}) · {fx(a['barnotes'] / a['bars'] if a['bars'] else None)}"
    for nm, p in rows:
        print('       ' + pad(nm, 22) + pad(cell(p['one'], p['n1']), 60) + cell(p['mov'], p['n2']))
    print('       연주자 안에서 한 코드 − 움직임 (큰 연주자 수 · 작은 연주자 수 · 차이 가운데):')
    for nm, num, den, k in METRICS:
        if callable(num):
            continue
        df = [k * p['one'][num] / p['one'][den] - k * p['mov'][num] / p['mov'][den] for _, p in rows if p['one'][den] and p['mov'][den]]
        print(pad(f'         {nm.strip()}', 38) + f'{sum(d > 0 for d in df)}명 크고 {sum(d < 0 for d in df)}명 작음 · 차이 가운데 {sg(med(df), 1)}')


def sec9(groups):
    print('\n■ 9. 잼 파트너 쪽과 같은 잣대로 (node tools/onechord-gen.js가 찍는 줄과 같은 차례 · 같은 정의: 48칸 · 자카드 > 0.75 · 음 셋부터인 마디 · 문장은 음 둘부터 · 묶음 높이는 음 넷부터)')
    print('     실제 쪽 문장 · 아이디어는 전문가가 끊은 것. 48칸 닮음은 실제 자료가 낮게 나오는 잣대 (머리글) — 8칸 값을 같이 적는다.')
    for g in groups:
        A = g.A
        nF = sum(g.PC[(1, 48, k)] for k in FCATS)
        regs8 = [r for r in g.reg if len(r['grp']) >= 8]  # 묶음마다 같은 구간들로 (짧은 구간이 빠지며 생기는 착시를 막으려고)
        blocks = [st.mean([r['grp'][k][0] / 4 for r in regs8]) for k in range(8)] if regs8 else []
        print(f"  == {g.name} (솔로 {len(g.S)} · 마디 {A['beats'] / 4:.0f} · 음 {A['notes']})")
        print(f"     아이디어 {A['ideas']}: 바로 앞의 변주 {pc(A['imm'], A['ideas'], 1)} · 더 앞 {pc(A['far'], A['ideas'], 1)}")
        print(f"     마디 리듬 꼴이 닮음: 앞 마디 {fx(100 * g.sim(48, 1))}% · 두 마디 앞 {fx(100 * g.sim(48, 2))}% · 네 마디 앞 {fx(100 * g.sim(48, 4))}% ↔ 우연 {fx(100 * g.chance(48, 1))}% · 닮은 앞 마디와 오르내림까지 같음 {pc(nF - g.PC[(1, 48, 'f_diff')], nF, 1)} (닮은 짝 {nF})"
              f" ‖ 16칸으로는 {fx(100 * g.sim(16, 1))}% · {fx(100 * g.sim(16, 2))}% · {fx(100 * g.sim(16, 4))}% ↔ 우연 {fx(100 * g.chance(16, 1))}%"
              f" ‖ 8칸으로는 {fx(100 * g.sim(8, 1))}% · {fx(100 * g.sim(8, 2))}% · {fx(100 * g.sim(8, 4))}% ↔ 우연 {fx(100 * g.chance(8, 1))}%")
        print(f"     빽빽함: 마디당 {fx(A['barnotes'] / A['bars'] if A['bars'] else None, 2)}음 · 빈 마디 {pc(A['empty'], A['bars'], 1)} · 네 마디 묶음마다 (32마디 이상인 구간 {len(regs8)}개의 첫 여덟 묶음) {' '.join(fx(x) for x in blocks) or '–'}")
        print(f"     문장 길이 가운데 {fx(med(p['t1'] - p['t0'] for p in g.phl))}박 ({fx(med((p['t1'] - p['t0']) * p['bd'] for p in g.phl))}초) · 숨 {fx(med(p['breath'] for p in g.br), 2)}박 ({fx(med(p['breath'] * p['bd'] for p in g.br), 2)}초)"
              f" · 소리 나는 몫 {pc(A['phr'], A['beats'], 1)} · 한 박 넘게 끄는 음 {pc(A['long1'], A['notes'], 1)} (다음 음 시작까지 한 박 넘는 음 {pc(A['ioi1'], A['notes'], 1)}) · 두 박 넘는 쉼 100마디마다 {fx(400 * A['rest2'] / A['beats'] if A['beats'] else None)}")
        print(f"     음역: 네 마디 묶음의 평균 높이가 옮기는 폭 가운데 {fx(med(abs(x) for x in trans(g, 1)))}반음")


def main():
    raw = ML.load(DB)
    con = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
    title = dict(con.execute('select melid, title from solo_info'))
    con.close()
    SOLOS, dropped = [], []
    for mid, so in raw.items():
        s = prepare(mid, so, title.get(mid) or '')
        if isinstance(s, dict):
            SOLOS.append(s)
        else:
            dropped.append((mid, so['perf'], title.get(mid) or '', s))
    has_one = set(s['mid'] for s in SOLOS if s['A']['one']['beats'] > 0)
    players = set(s['perf'] for s in SOLOS if s['mid'] in has_one)
    one = Grp('한 코드', 'one', SOLOS)
    mid_ = Grp('중간', 'mid', SOLOS)
    movA = Grp('움직임 가', 'mov', SOLOS)
    movB = Grp('움직임 나', 'mov', [s for s in SOLOS if s['mid'] in has_one])
    movC = Grp('움직임 다', 'mov', [s for s in SOLOS if s['style'] in MODERN])
    movD = Grp('움직임 라', 'mov', [s for s in SOLOS if s['perf'] in players])
    big = set(s['mid'] for s in sorted(one.S, key=lambda s: -s['A']['one']['beats'])[:2])
    print('한 코드 구간 공부 — Weimar Jazz Database 4/4 솔로 (tools/onechord-motif.py)')
    print('갈래: 한 코드 = 같은 코드가 8마디 이상 · 중간 = 4 ~ 7마디 · 움직임 = 한 코드가 2마디 이하')
    print('      움직임 가 = 모든 솔로 · 나 = 한 코드 구간이 있는 바로 그 솔로들 (표본이 작다) · 다 = 포스트밥 · 퓨전 솔로 · 라 = 한 코드 구간을 친 연주자들의 솔로 (다른 곡까지)')
    print('무엇이든 시작한 자리로 가른다. 괄호 안 숫자는 따로 적지 않으면 센 수.')
    slow = [s for s in SOLOS if s['band'] == 0]
    nine = [one, Grp('한 코드, 큰 둘 뺌', 'one', [s for s in SOLOS if s['mid'] not in big]), Grp(f'한 코드, 긴 구간 ({VAMP}마디 이상)', 'one', [s for s in SOLOS if s['vamp'] >= VAMP]),
            Grp('한 코드, ♩160 아래', 'one', slow), Grp('한 코드, ♩160부터 · 큰 둘 뺌', 'one', [s for s in SOLOS if s['band'] > 0 and s['mid'] not in big]),
            movA, Grp('움직임 가, ♩160 아래', 'mov', slow), movC, movD]
    if 'gen' in sys.argv[1:]:
        sec9(nine)
        return
    T = Table([one, mid_, movA, movB, movC, movD])
    sec1(T, SOLOS, dropped, one, movA)
    sec2(T, one, mid_, [(p, t, label_only(raw[m])) for m, p, t, why in dropped if why == 'meter'])
    sec3(T)
    sec4(T, one, mid_)
    sec5(T, one)
    sec6(T)
    print('\n■ 7. 빠르기 묶음마다 (솔로의 평균 빠르기로 나눔) — 큰 둘 뺌 = 한 코드 마디가 가장 많은 두 솔로를 뺀 것')
    for k, (nm, lo, hi) in enumerate(BANDS):
        sub = [s for s in SOLOS if s['band'] == k]
        print(f'  {nm}')
        keyrows(Table([Grp('한 코드', 'one', sub), Grp('한 코드, 큰 둘 뺌', 'one', [s for s in sub if s['mid'] not in big]), Grp('움직임 가', 'mov', sub),
                       Grp('움직임 다', 'mov', [s for s in sub if s['style'] in MODERN]), Grp('움직임 라', 'mov', [s for s in sub if s['perf'] in players])], lw=46, cw=22))
    sec8(SOLOS, one, movA, movB, movC, movD, big)
    sec9(nine)


if __name__ == '__main__':
    main()
