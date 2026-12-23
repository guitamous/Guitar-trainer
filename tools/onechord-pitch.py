"""한 코드 구간의 음 공부 (12-24): 실제 재즈 솔로에서 한 코드가 길게(8마디 이상) 이어질 때 연주자가 어떤 음을 치는지 센다 — 잼 파트너가 한 코드 곡(원코드 잼)에서 무엇을 할지 정하는 데 쓸 숫자.
  python3 -I tools/onechord-pitch.py        # 숫자만 찍는다 (곡 · 연주자 이름은 화면에, 솔로의 음은 어디에도 안 남긴다)
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/motif-learn.py load · chord_of) + beats 표의 형식 구간(form) · 코러스 번호(chorus_id). DB는 읽기 전용으로 연다.
- 찍는 것: 1 표본 · 2 재료 (코드톤 · 스케일 음 · 바깥, 근음에서 본 반음, 펜타) · 3 구간 안 자리 (끝으로 가면 무엇이 느나, 다음 코드 근음에서 본 반음) ·
  4 바깥으로 나갔다 들어오기 (스케일 밖 음이 잇따르는 토막) · 5 숨은 턴어라운드 (형식 끝에서 같은 코드가 이어지는 자리)
- 잣대 (엔진 쪽 · 다른 도구와 맞추려고 고정):
  · 한 코드 구간 = 같은 코드(chord_of가 주는 근음 · 코드톤 묶음이 같음)가 8마디(32박) 이상 이어지는 가장 긴 토막. 코드 글이 빈 박은 앞 코드가 이어지는 것. 중간 = 4 ~ 7마디.
    움직이는 화성(견줄 기준) = 2마디(8박) 안에 바뀌는 토막. 솔로의 첫 · 끝 코드 토막은 진짜 길이를 몰라 중간 · 움직이는 묶음에서 뺀다 (8마디 이상이면 한 코드 구간에는 넣는다).
    마디 = 4박으로 센다 (Togo는 3/4, Nature Boy는 1/4로 적혀 있어 박 수 ÷ 4. Nature Boy는 마디 틀이 없어 4 · 8마디 단위 자리 · 형식 끝에서 빼고, Togo의 4 · 8마디 단위는 제 마디(3박)로 센다).
  · 스케일 (근음에서 반음): 마이너 7 (0 3 7 10) 도리안 · 도미넌트 (0 4 7 10) 믹솔리디안 · 메이저 (0 4 7 11 · 0 4 7 9 · 3화음) 아이오니안.
    sus (0 5 7 10)는 스케일을 정해 두지 않은 갈래라 믹솔리디안으로 세어 따로 적는다 (♭3 · 3이 둘 다 나오는지는 반음 표에서 볼 것). 그 밖 (m6 · mM7 · m7♭5 · 디미니시 · 오그먼트)은 한 코드 구간이 하나뿐이라 뺀다.
  · 음의 갈래: 코드톤 · 스케일 음(코드톤 아닌 스케일 음) · 바깥(스케일 밖). 박 위 = 박 안 자리(pos의 소수부)가 12분의 1박 안, 나머지는 박 사이.
  · 펜타: 마이너는 근음 마이너 펜타 (0 3 5 7 10), 도미넌트 · 메이저는 근음 메이저 펜타 (0 2 4 7 9).
  · 바깥 토막 = 스케일 밖 음이 셋 이상 잇따름. 엄격 = 사이에 다른 음 없음 · 봐준 것 = 토막 전체에 스케일 음 하나까지 (왼쪽부터, 겹치지 않게).
    쉼은 안 본다 (잇따른 음이면 사이가 비어도 한 토막 — 그런 토막이 얼마나 되는지는 따로 찍는다). 움직이는 화성에서는 음마다 제 코드의 스케일로 보고, 토막이 코드를 넘어가도 한 토막.
  · V7 암시 음 = 다음 코드 근음에서 11 (이끎음) · 5 (V7의 7도) · 8 · 10 · 3 (V7의 ♭9 · ♯9 · ♭13).
    이 다섯 음은 지금 코드나 다음 코드의 스케일과 많이 겹친다 (다음 코드가 마이너면 10 · 3 · 5는 그 코드의 ♭7 · ♭3 · 4도). 그래서 바깥 음을 셋으로 나눠 같이 적는다:
    당김 (다음 코드의 스케일 안 = 다음 코드를 당겨 친 것으로 읽힘) · V7만 (암시 음인데 지금 · 다음 스케일 어디에도 없음) · 그 밖 (어느 쪽도 아님).
  · 형식 끝 = 바로 다음 박에서 코러스 번호가 바뀌는 마디 (솔로 첫 코러스 앞의 못갖춘마디는 안 봄) · 구간 경계 = 코러스 안에서 form 글(A1 · B1 …)이 새로 적힌 마디 앞.
- 알아 둘 것:
  · '토막을 통째로 반음 옮기면 스케일 안에 드는가'는 엄격한 토막에서는 늘 100%다 — 7음 온음계의 바깥 다섯 음은 모두 양옆 반음이 스케일 음이라서 (바깥 다섯 음 = 반음 옆 조의 펜타).
    그래서 봐준 토막(스케일 음이 하나 낀 것)의 숫자와, 바로 앞 · 뒤의 같은 길이 말을 그대로 옮긴 것인지(음정 차례가 정확히 같음)를 같이 찍는다.
  · 한 코드 구간의 표본은 몇 솔로에 몰려 있다 (마이너는 John Coltrane이 음의 절반 넘게). 음을 다 모은 몫 옆에 솔로마다 같은 무게로 본 가운데값 · 같은 연주자 안에서 견준 것을 같이 찍는다.
  · 한 코드 구간은 거의 포스트밥 · 퓨전 솔로다. 움직이는 화성은 모든 솔로 것과 포스트밥 · 퓨전만 것을 같이 찍는다 (갈래가 다른 것을 한 코드라서 다른 것으로 읽지 않게).
  · 반음 표의 '솔로마다 가운데값'은 음 100개 넘는 솔로에서 반음마다 따로 낸 가운데값이다 (합이 100이 안 된다).
  · 90% 구간 = 솔로를 통째로 다시 뽑아(같은 수만큼, 되풀이 허락, 1000번 · 씨앗 고정) 같은 숫자를 다시 낸 것의 5 ~ 95% 자리. 음이 솔로마다 뭉쳐 있어서 음 수로 어림한 것보다 넓다.
    솔로가 다섯 못 되는 칸은 구간을 안 낸다 (-).
  · 표 안의 △ = 음 300개 아래 · ※ = 음 100개 아래 (믿기 어려움). 토막 수에는 △ = 100개 아래 · ※ = 30개 아래.
"""
import sys, os, sqlite3, collections, statistics as st, importlib.util, io, bisect, math, random, unicodedata
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')  # 다른 도구가 이 파일을 읽어 써도 stdout을 두 번 감싸지 않게
else: sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ml', os.path.join(HERE, 'motif-learn.py')); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
DB = os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db')  # 저장소 뿌리에서 돌리면 다른 도구와 같은 길
if not os.path.exists(DB): DB = os.path.join(os.path.dirname(HERE), DB)

ONE, MID, MOV = 32, 16, 8  # 박: 한 코드 구간은 32박(8마디)부터 · 중간은 16박(4마디)부터 · 움직이는 화성은 8박(2마디)까지
VAMP = 64  # 마디: 이보다 긴 한 코드 구간 = 곡 전체(나 거의 전체)가 한 코드인 꼴 (onechord-motif.py와 같게)
SEED, BOOT = 20261224, 1000  # 솔로를 다시 뽑는 씨앗 · 횟수 (돌릴 때마다 같은 숫자)
FAM = {(0, 3, 7, 10): 'm', (0, 4, 7, 10): 'D', (0, 4, 7, 11): 'M', (0, 4, 7, 9): 'M', (0, 4, 7): 'M', (0, 5, 7, 10): 'sus'}
FAM_KO = {'m': '마이너 7', 'D': '도미넌트', 'M': '메이저', 'sus': 'sus', 'x': '그 밖', 'all': '마이너 · 도미넌트 · 메이저 모두'}
SCALE = {'m': {0, 2, 3, 5, 7, 9, 10}, 'D': {0, 2, 4, 5, 7, 9, 10}, 'M': {0, 2, 4, 5, 7, 9, 11}, 'sus': {0, 2, 4, 5, 7, 9, 10}}
PENTA = {'m': {0, 3, 5, 7, 10}, 'D': {0, 2, 4, 7, 9}, 'M': {0, 2, 4, 7, 9}}
# 다음 코드가 '그 밖' 갈래일 때만 쓴다 (바깥 음이 다음 코드를 당겨 친 것인지 볼 때): m6 도리안 · mM7 멜로딕 마이너 · m7♭5 로크리안 · 디미니시 온음-반음 · 오그먼트 온음
OTHER_SCALE = {(0, 3, 7, 9): {0, 2, 3, 5, 7, 9, 10}, (0, 3, 7, 11): {0, 2, 3, 5, 7, 9, 11}, (0, 3, 6, 10): {0, 1, 3, 5, 6, 8, 10}, (0, 3, 6, 9): {0, 2, 3, 5, 6, 8, 9, 11}, (0, 4, 8, 10): {0, 2, 4, 6, 8, 10}}
HINT = (11, 5, 8, 10, 3)
DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7']
F3 = ('m', 'D', 'M')
STYLE_KO = {'SWING': '스윙', 'COOL': '쿨', 'BEBOP': '비밥', 'HARDBOP': '하드밥', 'POSTBOP': '포스트밥', 'FUSION': '퓨전', 'TRADITIONAL': '트래디셔널'}
STEP_KO = {0: '같은 근음', 1: '반음 위', 2: '온음 위', 3: '단3도 위', 4: '장3도 위', 5: '4도 위', 6: '증4도', 7: '5도 위', 8: '장3도 아래', 9: '단3도 아래', 10: '온음 아래', 11: '반음 아래'}
CTS = ('ct', 'sc', 'out')


# ---------- 찍는 도우미 ----------
def wid(s):
    return sum(2 if unicodedata.east_asian_width(ch) in 'WF' else 1 for ch in s)


def lj(s, w):
    s = str(s); return s + ' ' * max(0, w - wid(s))


def rj(s, w):
    s = str(s); return ' ' * max(0, w - wid(s)) + s


def pc(a, b, w=5):
    return rj(f'{100 * a / b:.1f}' if b else '-', w)


def mark(n, lo=100, hi=300):
    return '※' if n < lo else '△' if n < hi else ''


def tri(C):
    """갈래 셈 → (음 수, [코드톤 · 스케일 · 바깥 %])"""
    n = C['ct'] + C['sc'] + C['out']
    return n, [100 * C[k] / n if n else float('nan') for k in CTS]


def tri_s(C, w=7):
    n, v = tri(C)
    return ''.join(rj(f'{x:.1f}' if n else '-', w) for x in v)


def med(xs):
    xs = list(xs); return st.median(xs) if xs else float('nan')


def quart(xs, p):
    xs = sorted(xs); return xs[int(p * (len(xs) - 1))] if xs else float('nan')


def boot(units):
    """솔로를 다시 뽑은 90% 구간 (솔로 다섯 못 되면 안 냄). units = 솔로마다 (분자, 분모) → 100 × 분자 ÷ 분모의 구간 · (분자1, 분모1, 분자2, 분모2)면 둘의 차이의 구간"""
    if len(units) < 5: return None
    rnd = random.Random(SEED); vals = []
    for _ in range(BOOT):
        t = [sum(col) for col in zip(*rnd.choices(units, k=len(units)))]
        if t[1] and (len(t) == 2 or t[3]):
            vals.append(100 * t[0] / t[1] - (100 * t[2] / t[3] if len(t) == 4 else 0))
    vals.sort()
    return (vals[int(0.05 * (len(vals) - 1))], vals[int(0.95 * (len(vals) - 1))]) if vals else None


def ci(units, sign=False):
    r = boot(units)
    return '-' if r is None else (f'{r[0]:+.1f} ~ {r[1]:+.1f}' if sign else f'{r[0]:.1f} ~ {r[1]:.1f}')


def scale_of(key):
    f = FAM.get(key[1])
    return SCALE[f] if f else OTHER_SCALE.get(key[1], set(key[1]))


# ---------- 솔로 하나를 토막으로 ----------
def prep(mid, so, forms):
    """박마다 코드 → 코드가 같은 토막(run) → 음마다 갈래. 음은 숫자를 세는 데만 쓰고 어디에도 안 남긴다."""
    bt = so['beats']
    ats = [a for a, _, _ in bt]; chor = [x for _, _, x in bt]; bar = [a // 4 for a in ats]
    keys = []; cur = None
    for at, ch, cho in bt:
        if ch:
            co = ml.chord_of(ch); cur = (co[0], tuple(co[1])) if co else None
        keys.append(cur)
    runs = []; runof = []
    for i, k in enumerate(keys):
        if not runs or k != runs[-1]['key']:
            runs.append({'key': k, 'i0': i, 'i1': i, 'txt': collections.Counter(), 'notes': [], 'mid': mid})
        r = runs[-1]; r['i1'] = i + 1
        if bt[i][1] and k is not None:
            r['txt'][bt[i][1]] += 1
        runof.append(len(runs) - 1)
    for x, r in enumerate(runs):
        r['L'] = r['i1'] - r['i0']
        r['fam'] = FAM.get(r['key'][1], 'x') if r['key'] else None
        r['prev'] = runs[x - 1]['key'] if x else None
        r['next'] = runs[x + 1]['key'] if x + 1 < len(runs) else None
        edge = x == 0 or x == len(runs) - 1
        r['grp'] = None if r['key'] is None else 'one' if r['L'] >= ONE else 'edge' if edge else 'mid' if r['L'] >= MID else 'mov' if r['L'] <= MOV else 'btw'
    # 코러스 첫 마디에서 센 마디 번호 (형식 기준 4 · 8마디 단위). 첫 코러스 앞의 못갖춘마디는 음수.
    anchor = next((i for i, x in enumerate(chor) if x >= 1), 0)
    cb = []
    for i in range(len(ats)):
        if i and chor[i] != chor[i - 1] and chor[i] >= 1:
            anchor = i
        cb.append(bar[i] - bar[anchor])
    for r in runs:
        r['whole'] = r['grp'] == 'one' and r['L'] > VAMP * 4  # 곡 전체(나 거의 전체)가 이 코드
    per = collections.Counter(bar); inner = [per[b] for b in sorted(per)[1:-1]] or [4]
    notes = []
    for n in so['notes']:
        j = max(0, bisect.bisect_right(ats, n['at'] + 1e-6) - 1)  # 로더와 같은 법: 그 음이 울리기 시작한 박
        k = keys[j]; r = runs[runof[j]]
        fr = n['pos'] - math.floor(n['pos'])
        nt = {'p': n['p'], 'row': j, 'cpos': j + min(0.999, max(0.0, n['at'] - ats[j])), 'on': fr <= 1 / 12 + 1e-6, 'run': runof[j], 'dur': n['d'] / (n['bd'] or 0.5), 'rel': None, 'cls': None}
        if k:
            nt['rel'] = (n['p'] - k[0]) % 12
            if r['fam'] in SCALE:
                nt['cls'] = 'ct' if nt['rel'] in k[1] else 'sc' if nt['rel'] in SCALE[r['fam']] else 'out'
        notes.append(nt); r['notes'].append(nt)
    return {'mid': mid, 'ats': ats, 'chor': chor, 'form': forms, 'bar': bar, 'keys': keys, 'runs': runs, 'runof': runof, 'cb': cb, 'perbar': st.median(inner), 'grid': st.median(inner) >= 3, 'notes': notes, 'cpos': [n['cpos'] for n in notes]}


# ---------- 바깥 토막 ----------
def eps_strict(seq):
    """스케일 밖 음이 셋 이상 잇따르는 토막 → (첫 음 번호, 끝 음 번호, 바깥 음 수)"""
    res = []; g = []
    for i, n in enumerate(seq):
        if n['cls'] == 'out':
            g.append(i)
        else:
            if len(g) >= 3: res.append((g[0], g[-1], len(g)))
            g = []
    if len(g) >= 3: res.append((g[0], g[-1], len(g)))
    return res


def eps_lenient(seq):
    """봐준 것: 토막 전체에 스케일 음 하나까지. 왼쪽부터 욕심껏, 겹치지 않게."""
    outs = [i for i, n in enumerate(seq) if n['cls'] == 'out']
    res = []; k = 0
    while k < len(outs):
        j = k; forg = 0
        while j + 1 < len(outs):
            d = outs[j + 1] - outs[j]
            if d == 1: j += 1
            elif d == 2 and not forg: forg = 1; j += 1
            else: break
        if j - k + 1 >= 3:
            res.append((outs[k], outs[j], j - k + 1)); k = j + 1
        else:
            k += 1
    return res


def eps_pergap(seq):
    """(참고) 틈마다 스케일 음 하나까지 — 반음계로 오르내리는 줄까지 잡힌다"""
    outs = [i for i, n in enumerate(seq) if n['cls'] == 'out']
    res = []; g = []
    for i in outs:
        if g and i - g[-1] <= 2:
            g.append(i)
        else:
            if len(g) >= 3: res.append((g[0], g[-1], len(g)))
            g = [i]
    if len(g) >= 3: res.append((g[0], g[-1], len(g)))
    return res


def seqs(S, grp, fams, sel=None):
    """잇따른 음 줄: 한 코드 · 중간은 구간마다, 움직이는 화성은 움직이는 토막이 이어지는 동안 (코드가 바뀌어도 한 줄)"""
    for mid, s in S.items():
        if sel and not sel(mid): continue
        cur = []
        for r in s['runs']:
            ok = r['grp'] == grp and r['fam'] in fams
            if grp == 'mov':
                if ok: cur.extend(r['notes'])
                else:
                    if cur: yield s, cur
                    cur = []
            elif ok:
                yield s, r['notes']
        if cur: yield s, cur


def find_eps(S, grp, fams, finder, sel=None):
    """토막마다 잰 것 + 바탕 (그 묶음의 박 · 음 · 스케일 안 음 가운데 코드톤 · 박 위 음)"""
    E = []; base = collections.Counter(); who = collections.Counter()
    for mid, s in S.items():
        if sel and not sel(mid): continue
        for r in s['runs']:
            if r['grp'] == grp and r['fam'] in fams:
                base['beats'] += r['L']; base[('beats', r['fam'])] += r['L']; who[mid] += r['L']
    base['solos'] = len(who); base['who'] = who  # 솔로마다 박 수 (다시 뽑기용)
    for s, seq in seqs(S, grp, fams, sel):
        base['n'] += len(seq)
        for n in seq:
            base[('n', s['runs'][n['run']]['fam'])] += 1
            base['on'] += n['on']
            if n['cls'] != 'out':
                base['in'] += 1; base['in_ct'] += n['cls'] == 'ct'
        for a, b, k in finder(seq):
            span = seq[a:b + 1]
            sc = [SCALE[s['runs'][n['run']]['fam']] for n in span]
            last = span[-1]; nxt = seq[b + 1] if b + 1 < len(seq) else None
            end = min(last['cpos'] + last['dur'], nxt['cpos']) if nxt else last['cpos'] + last['dur']
            r0 = s['runs'][span[0]['run']]
            e = {'mid': s['mid'], 'fam': r0['fam'], 'k': k, 'beats': end - span[0]['cpos'],
                 'up': all((n['rel'] + 1) % 12 in x for n, x in zip(span, sc)), 'dn': all((n['rel'] - 1) % 12 in x for n, x in zip(span, sc)),
                 'sil': max((y['cpos'] - (x['cpos'] + x['dur']) for x, y in zip(span, span[1:])), default=0),
                 'pcs': len(set(n['rel'] for n in span if n['cls'] == 'out')), 'steps': [abs(y['p'] - x['p']) for x, y in zip(span, span[1:])],
                 'rels': [n['rel'] for n in span if n['cls'] == 'out'],
                 'sbar': s['bar'][span[0]['row']] - s['bar'][r0['i0']], 'fbar': s['cb'][span[0]['row']], 'grid': s['grid'],
                 'ret': {'ct': nxt['cls'] == 'ct', 'on': nxt['on'], 'step': abs(nxt['p'] - last['p'])} if nxt else None}
            # 바로 앞 · 뒤의 같은 길이 말을 그대로 옮긴 것인가 (음정 차례가 정확히 같음): 반음 옮김 / 아무 폭
            m = len(span); e['plane1'] = e['planeN'] = False
            for other in (seq[a - m:a] if a - m >= 0 else None, seq[b + 1:b + 1 + m] if b + 1 + m <= len(seq) else None):
                if other:
                    d = set(x['p'] - y['p'] for x, y in zip(span, other))
                    if len(d) == 1 and 0 not in d:
                        e['planeN'] = True
                        if abs(next(iter(d))) == 1: e['plane1'] = True
            E.append(e)
    return E, base


def main():
    solos = ml.load(DB)
    c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
    info = {m: {'perf': p, 'title': t, 'inst': i, 'style': s, 'tempo': tp} for m, p, t, i, s, tp in c.execute('select melid, performer, title, instrument, style, avgtempo from solo_info')}
    forms = collections.defaultdict(list)
    for mid, bar, beat, f in c.execute('select melid, bar, beat, form from beats order by melid, onset'):  # 로더와 같은 차례
        forms[mid].append((bar * 4 + (beat - 1), f or ''))
    S = {}
    for mid, so in solos.items():
        F = forms[mid]
        assert len(F) == len(so['beats']) and all(a[0] == b[0] for a, b in zip(F, so['beats'])), mid
        S[mid] = prep(mid, so, [f for _, f in F])
    name = lambda m: f"{info[m]['title']} — {info[m]['perf']}"
    pf = lambda m: info[m]['style'] in ('POSTBOP', 'FUSION')

    print(f"한 코드 구간의 음 — Weimar Jazz Database 4/4 솔로 {len(S)}개 (프리 재즈 뺌) · 음 {sum(len(s['notes']) for s in S.values())}개")
    print('잣대: 한 코드 = 같은 코드 8마디 이상 · 중간 = 4 ~ 7마디 · 움직이는 화성 = 2마디 이하 · 마디 = 4박 · 박 위 = 박 안 자리가 1/12박 안')
    print('      스케일 = 마이너 7 도리안 · 도미넌트 믹솔리디안 · 메이저 아이오니안 (sus는 믹솔리디안으로 세어 따로) · 몫은 모두 % · △ = 음 300개 아래 · ※ = 100개 아래')

    # ================= 1. 표본 =================
    print('\n■ 1. 표본')
    tab = collections.defaultdict(lambda: [set(), 0, 0, 0])
    for mid, s in S.items():
        for r in s['runs']:
            for key in ((r['grp'] or 'nc', r['fam']), (r['grp'] or 'nc', 'all')):
                e = tab[key]; e[0].add(mid); e[1] += 1; e[2] += r['L']; e[3] += len(r['notes'])
    print(lj('  갈래', 12) + ''.join(' | ' + lj(h, 31) for h in ('한 코드 (8마디 이상)', '중간 (4 ~ 7마디)', '움직이는 화성 (2마디 이하)')))
    print(lj('', 12) + (' | ' + rj('솔로', 5) + rj('구간', 7) + rj('마디', 10) + rj('음', 9)) * 3)
    for f in ('m', 'D', 'M', 'sus', 'x', 'all'):
        row = lj('  ' + (FAM_KO[f] if f != 'all' else '모두'), 12)
        for g in ('one', 'mid', 'mov'):
            e = tab[(g, f)]
            row += ' | ' + rj(len(e[0]), 5) + rj(e[1], 7) + rj(f'{e[2] / 4:.1f}', 10) + rj(e[3], 9)
        print(row)
    b, ed, nc = tab[('btw', 'all')], tab[('edge', 'all')], tab[('nc', None)]
    print(f"  어느 묶음에도 안 넣은 것: 2마디 넘고 4마디 못 되는 토막 {b[1]}개 (음 {b[3]}) · 솔로의 첫 · 끝 토막(8마디 못 됨) {ed[1]}개 (음 {ed[3]}) · 코드 없는 박의 음 {nc[3]}")
    xs = [(name(m), r['L'] / 4, '+'.join(r['txt'])) for m, s in S.items() for r in s['runs'] if r['grp'] == 'one' and r['fam'] == 'x']
    print('  그 밖 갈래의 한 코드 구간: ' + ' · '.join(f'{t} {t3} {b_:.0f}마디' for t, b_, t3 in xs) + ' → 뺌')
    Ls = [r['L'] / 4 for s in S.values() for r in s['runs'] if r['grp'] == 'one' and r['fam'] in SCALE]
    print(f"  한 코드 구간 {len(Ls)}개 (그 밖 갈래 빼고)의 길이: 8마디 {sum(1 for x in Ls if x < 9)} · 9 ~ 15마디 {sum(1 for x in Ls if 9 <= x < 16)} · 16 ~ 23마디 {sum(1 for x in Ls if 16 <= x < 24)} · 24 ~ {VAMP}마디 {sum(1 for x in Ls if 24 <= x <= VAMP)} · {VAMP}마디 넘게 {sum(1 for x in Ls if x > VAMP)} (곡 전체나 거의 전체가 한 코드)")

    cells = collections.defaultdict(collections.Counter)  # (묶음, 갈래, 솔로) → 셈
    for mid, s in S.items():
        for r in s['runs']:
            if r['grp'] in ('one', 'mid', 'mov') and r['fam'] in SCALE:
                for g in (r['grp'],) + ((('onew' if r['whole'] else 'ones'),) if r['grp'] == 'one' else ()):
                    C = cells[(g, r['fam'], mid)]
                    for n in r['notes']:
                        o = 'on' if n['on'] else 'off'
                        C[n['cls']] += 1; C[(n['cls'], o)] += 1; C[('rel', n['rel'])] += 1; C[('rel', n['rel'], o)] += 1
                        if n['rel'] in PENTA.get(r['fam'], ()): C['pent'] += 1
                        if n['rel'] in PENTA['m']: C['pentm'] += 1
    rows = []
    for mid, s in S.items():
        for f in SCALE:
            rs = [r for r in s['runs'] if r['grp'] == 'one' and r['fam'] == f]
            if rs:
                txt = collections.Counter()
                for r in rs: txt.update(r['txt'])
                rows.append((max(r['L'] for r in rs) / 4, f, mid, len(rs), sum(r['L'] for r in rs) / 4, ' '.join(t for t, _ in txt.most_common()), sum(len(eps_strict(r['notes'])) for r in rs)))
    print('\n  한 코드 구간이 있는 솔로 (가장 긴 구간부터 · 솔로와 갈래마다 한 줄)')
    print('  ' + rj('가장 긴', 8) + ' ' + lj('갈래', 9) + lj('곡 — 연주자 (악기 · 갈래 ♩빠르기)', 70) + lj('코드', 10) + rj('구간', 5) + rj('마디 합', 9) + rj('음', 6) + ' | ' + rj('코드톤', 6) + rj('스케일', 7) + rj('바깥', 6) + ' | ' + rj('펜타', 5) + ' | 바깥 토막(엄격)')
    for longest, f, mid, k, bars, txt, ne in sorted(rows, key=lambda r: (-r[0], -r[4])):
        C = cells[('one', f, mid)]; n, v = tri(C); i = info[mid]
        who = f"{name(mid)} ({i['inst']} · {STYLE_KO.get(i['style'], i['style'])} ♩{i['tempo']:.0f})"
        print('  ' + rj(f'{longest:.1f}', 8) + ' ' + lj(FAM_KO[f], 9) + lj(who, 70) + lj(txt, 10) + rj(k, 5) + rj(f'{bars:.1f}', 9) + rj(n, 6) + ' | ' + rj(f'{v[0]:.1f}', 6) + rj(f'{v[1]:.1f}', 7) + rj(f'{v[2]:.1f}', 6) + ' | '
              + (pc(C['pent'], n) if f in PENTA else rj('-', 5)) + ' | ' + rj(ne, 3) + (f' ({100 * ne / bars:.1f}/100마디)' if ne else ''))
    for f in SCALE:
        by = collections.Counter()
        for (g, ff, m), C in cells.items():
            if g == 'one' and ff == f: by[info[m]['perf']] += tri(C)[0]
        tot = sum(by.values())
        print(f"  {FAM_KO[f]} 한 코드 구간의 음은 누구 것인가: " + ' · '.join(f'{p} {100 * v / tot:.0f}%' for p, v in by.most_common(4)) + (f' · 나머지 {len(by) - 4}명 {100 * sum(v for _, v in by.most_common()[4:]) / tot:.0f}%' if len(by) > 4 else ''))

    odd = [m for m, s in S.items() if s['perbar'] != 4 and any(r['grp'] == 'one' for r in s['runs'])]
    reg = collections.Counter()
    for (g, f, m), C in cells.items():
        if g == 'one' and f == 'm' and m not in odd: reg.update({k: C[k] for k in CTS})
    Er, br = find_eps(S, 'one', ('m',), eps_strict, lambda m: m not in odd)
    print('  마디 틀이 4/4가 아닌 솔로 (솔로 정보는 4/4): ' + ' · '.join(f"{name(m)} (한 마디 {S[m]['perbar']:.0f}박으로 적힘)" for m in odd) + ' — 음 재료를 세는 도구라 넣었다 (onechord-motif.py는 뺀다).')
    print(f"    이 {len(odd)}개를 빼면 마이너 7 한 코드: 음 {tri(reg)[0]} · 코드톤 스케일 바깥" + tri_s(reg) + f" · 엄격한 바깥 토막 {len(Er)}개 = 100마디마다 {100 * len(Er) / (br['beats'] / 4):.1f}")

    # ================= 2. 재료 =================
    print('\n■ 2. 재료 — 코드톤 · 스케일 음 · 바깥 (한 코드 ↔ 중간 ↔ 움직이는 화성)')

    def pool(grp, fam, sel=None):
        out = collections.Counter(); ms = []
        for (g, f, m), C in cells.items():
            if g == grp and f == fam and (sel is None or sel(m)):
                out.update(C); ms.append(m)
        return out, ms

    def by_solo(grp, fam, sel=None, minn=30):
        return [tri(C)[1] for (g, f, m), C in cells.items() if g == grp and f == fam and (sel is None or sel(m)) and tri(C)[0] >= minn]

    GROUPS = (('한 코드', 'one', None), (f'  {VAMP}마디 넘는 구간 (곡 전체)', 'onew', None), (f'  {VAMP}마디까지 (곡 안의 긴 구간)', 'ones', None), ('중간', 'mid', None), ('움직이는 (모든 솔로)', 'mov', None), ('움직이는 (포스트밥 · 퓨전만)', 'mov', pf))
    h3 = rj('코드톤', 7) + rj('스케일', 7) + rj('바깥', 7)
    for f in ('m', 'D', 'M', 'sus'):
        print(f"\n  [{FAM_KO[f]}] 스케일 = 근음에서 " + ' '.join(str(x) for x in sorted(SCALE[f])) + (' (믹솔리디안으로 셈 — 스케일을 따로 정해 두지 않은 갈래)' if f == 'sus' else ''))
        print('  ' + lj('', 42) + ' | ' + lj('전체', 21) + ' | ' + lj('박 위 (괄호 = 박 위 음의 몫)', 28) + ' | ' + lj('박 사이', 21) + ' | ' + rj('', 5) + ' | ' + lj('전체 바깥의', 13) + ' | 솔로마다 같은 무게로 (음 30개 넘는 솔로)')
        print('  ' + lj('', 30) + rj('솔로', 5) + rj('음', 7) + ' | ' + h3 + ' | ' + rj('', 7) + h3 + ' | ' + h3 + ' | ' + rj('펜타', 5) + ' | ' + lj('90% 구간', 13) + ' | 가운데값:' + h3 + '   바깥이 가장 작은 ~ 큰 솔로')
        for label, grp, sel in GROUPS:
            C, ms = pool(grp, f, sel); n, v = tri(C)
            if not n: continue
            on = collections.Counter({k: C[(k, 'on')] for k in CTS}); off = collections.Counter({k: C[(k, 'off')] for k in CTS})
            bs = by_solo(grp, f, sel)
            sm = (rj('', 9) + ''.join(rj(f'{med(r[k] for r in bs):.1f}', 7) for k in range(3)) + f"   {min(r[2] for r in bs):.1f} ~ {max(r[2] for r in bs):.1f} (솔로 {len(bs)})") if bs else '-'
            units = [(Cm['out'], tri(Cm)[0]) for (g, ff, m), Cm in cells.items() if g == grp and ff == f and (sel is None or sel(m))]
            print('  ' + lj(label + mark(n), 30) + rj(len(ms), 5) + rj(n, 7) + ' | ' + tri_s(C) + ' | ' + rj(f'({100 * tri(on)[0] / n:.1f})', 7) + tri_s(on) + ' | ' + tri_s(off) + ' | ' + (pc(C['pent'], n) if f in PENTA else rj('-', 5)) + ' | ' + lj(ci(units), 13) + ' | ' + sm)
        if f == 'D':
            print('    (참고) 도미넌트에서 근음 마이너 펜타 (1 ♭3 4 5 ♭7) 안에 드는 몫: ' + ' · '.join(f"{label.strip()} {100 * pool(grp, f, sel)[0]['pentm'] / tri(pool(grp, f, sel)[0])[0]:.1f}" for label, grp, sel in GROUPS))
        print('    ' + lj('근음에서 본 반음 (* = 바깥)', 30) + ''.join(rj(DEG[r] + ('' if r in SCALE[f] else '*'), 6) for r in range(12)))
        for label, grp, sel, split in (('한 코드', 'one', None, True), ('중간', 'mid', None, False), ('움직이는 (모든 솔로)', 'mov', None, True), ('움직이는 (포스트밥 · 퓨전만)', 'mov', pf, False)):
            C, ms = pool(grp, f, sel); n = tri(C)[0]
            if not n: continue
            print('    ' + lj(label, 30) + ''.join(pc(C[('rel', r)], n, 6) for r in range(12)))
            if grp == 'one':  # 다 모은 몫은 음이 많은 솔로를 따라간다 — 솔로마다 같은 무게로도
                per = [[100 * Cm[('rel', r)] / tri(Cm)[0] for r in range(12)] for (g, ff, m), Cm in cells.items() if g == 'one' and ff == f and tri(Cm)[0] >= 100]
                if len(per) >= 3:
                    print('    ' + lj(f'    솔로마다 가운데값 ({len(per)}개)', 30) + ''.join(rj(f'{med(x[r] for x in per):.1f}', 6) for r in range(12)))
            if split and f in ('m', 'D'):
                for o, ko in (('on', '박 위'), ('off', '박 사이')):
                    t = sum(C[('rel', r, o)] for r in range(12))
                    print('    ' + lj('    ' + ko, 30) + ''.join(pc(C[('rel', r, o)], t, 6) for r in range(12)))

    print('\n  박 위 코드톤 몫 − 박 사이 코드톤 몫 (솔로마다, %p · 박 위 · 박 사이 음이 30개씩 넘는 솔로)')
    for f in F3:
        parts = []
        for label, grp in (('한 코드', 'one'), ('움직이는', 'mov')):
            d = []
            for (g, ff, m), C in cells.items():
                if g == grp and ff == f:
                    a = sum(C[(k, 'on')] for k in CTS); b_ = sum(C[(k, 'off')] for k in CTS)
                    if a >= 30 and b_ >= 30: d.append(100 * C[('ct', 'on')] / a - 100 * C[('ct', 'off')] / b_)
            parts.append(f"{label} 가운데값 {med(d):+.1f} (솔로 {len(d)}개 가운데 {sum(1 for x in d if x > 0)}개가 +)" if d else f'{label} -')
        print(f"    {lj(FAM_KO[f], 9)} " + ' · '.join(parts))

    print('\n  같은 연주자 안에서 견주기 (그 연주자의 모든 솔로 · 양쪽 다 음 100개 넘는 연주자): 한 코드 ↔ 움직이는 화성')
    perf = collections.defaultdict(collections.Counter)
    for (g, f, m), C in cells.items():
        if g in ('one', 'mov'):
            for k in CTS: perf[(f, info[m]['perf'], g)][k] += C[k]
    for f in F3:
        rs = [(p, C, perf[(f, p, 'mov')]) for (ff, p, g), C in list(perf.items()) if ff == f and g == 'one' and tri(C)[0] >= 100 and tri(perf[(f, p, 'mov')])[0] >= 100]
        if not rs: continue
        print('    ' + lj(f'[{FAM_KO[f]}]', 24) + lj('한 코드:', 9) + rj('음', 6) + h3 + ' | ' + lj('움직이는:', 9) + rj('음', 6) + h3 + ' | 바깥 차이 (%p)')
        d = []
        for p, A, B in sorted(rs, key=lambda r: -tri(r[1])[0]):
            (na, va), (nb, vb) = tri(A), tri(B); d.append(va[2] - vb[2])
            print('      ' + lj(p, 22) + rj('', 9) + rj(na, 6) + tri_s(A) + ' | ' + rj('', 9) + rj(nb, 6) + tri_s(B) + ' | ' + rj(f'{va[2] - vb[2]:+.1f}', 7))
        print(f"      → 연주자 {len(d)}명 가운데 {sum(1 for x in d if x > 0)}명이 한 코드에서 바깥이 더 많음 · 차이 가운데값 {med(d):+.1f}%p")

    A = collections.defaultdict(collections.Counter)
    for mid, s in S.items():
        for r in s['runs']:
            if r['grp'] == 'one' and r['fam'] == 'D':
                k = 'alt' if any(ch.isdigit() and ch != '7' for t in r['txt'] for ch in t.split('/')[0][1:]) or any('alt' in t for t in r['txt']) else 'plain'
                A[k]['runs'] += 1
                for n in r['notes']:
                    A[k][n['cls']] += 1; A[k][('rel', n['rel'])] += 1
    print('\n  도미넌트 한 코드 구간을 코드 글로 나누면 (♭9 · ♯9가 글에 적힌 구간에서는 그 음도 바깥으로 세어진다)')
    for k, ko in (('plain', '그냥 7'), ('alt', '텐션이 적힌 것 (F7♯9 · C7♭9)')):
        n = tri(A[k])[0]
        print('    ' + lj(ko, 30) + f"구간 {A[k]['runs']:3d} · 음 {n:5d} | 코드톤 스케일 바깥" + tri_s(A[k]) + ' | ' + ' · '.join(f"{DEG[r]} {100 * A[k][('rel', r)] / n:.1f}" for r in (1, 3, 6, 8, 11)))

    B = collections.defaultdict(collections.Counter)
    for mid, s in S.items():
        for r in s['runs']:
            if r['grp'] == 'mov' and r['fam'] in F3:
                for n in r['notes']:
                    B[(r['fam'], 'last' if r['i1'] - n['cpos'] <= 0.5 + 1e-6 else 'rest')][n['cls']] += 1
    print('\n  (참고) 움직이는 화성의 바깥 몫에는 다음 코드를 당겨 친 음이 섞여 있다 — 바깥 몫: 코드가 바뀌기 반 박 안 ↔ 그 앞')
    print('    ' + ' · '.join(f"{FAM_KO[f]} {tri(B[(f, 'last')])[1][2]:.1f} ↔ {tri(B[(f, 'rest')])[1][2]:.1f} (반 박 안의 음 {tri(B[(f, 'last')])[0]}개)" for f in F3))

    # ================= 3. 구간 안 자리 =================
    print('\n■ 3. 한 코드 구간 안 자리 (뒤에 다른 코드가 오는 구간만 · 첫 2마디는 앞에도 다른 코드가 있던 구간만 · 가운데 = 첫 2마디와 끝 4마디를 뺀 곳)')
    BK = (('first2', '첫 2마디'), ('mid', '가운데'), ('end43', '끝에서 4 ~ 3번째 마디'), ('end2', '끝 2마디'), ('end1', '끝 1마디'), ('end2b', '끝 2박'))
    pos = collections.defaultdict(collections.Counter); used = collections.Counter(); psolo = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    nrel = collections.defaultdict(collections.Counter); mtitles = collections.defaultdict(set)
    for mid, s in S.items():
        for r in s['runs']:
            if r['grp'] != 'one' or r['fam'] not in SCALE: continue
            f = r['fam']; hp = r['prev'] is not None; hn = r['next'] is not None
            used[(f, 'all')] += 1; used[(f, 'next')] += hn; used[(f, 'both')] += hn and hp
            if hn:
                nroot = r['next'][0]; nsc = scale_of(r['next'])
                motion = (f, (nroot - r['key'][0]) % 12, FAM.get(r['next'][1], 'x'))
                used[motion] += 1; mtitles[motion].add(info[mid]['title'])
            for n in r['notes']:
                o = n['cpos'] - r['i0']; e = r['L'] - o
                bs = []
                if hp and hn and o < 8: bs.append('first2')
                if hn:
                    if e <= 2: bs.append('end2b')
                    if e <= 4: bs.append('end1')
                    if e <= 8: bs.append('end2')
                    elif e <= 16: bs.append('end43')
                    elif o >= 8: bs.append('mid')
                if not hn:  # 뒤에 다른 코드가 없다 = 솔로가 이 코드에서 끝난다
                    pos[(f, 'x_' + ('end2' if e <= 8 else 'end43' if e <= 16 else 'mid'))][n['cls']] += 1
                    if e <= 4: pos[(f, 'x_end1')][n['cls']] += 1
                for b_ in bs:
                    pos[(f, b_)][n['cls']] += 1; psolo[(f, b_)][mid][n['cls']] += 1
                    if b_ != 'first2':
                        rn = (n['p'] - nroot) % 12
                        for key in ((f, b_), motion + (b_,)):
                            C = nrel[key]; C['n'] += 1; C[rn] += 1; C[n['cls']] += 1
                            if n['cls'] == 'out':
                                C['o_next' if rn in nsc else 'o_v7' if rn in HINT else 'o_none'] += 1
    for f in ('m', 'D', 'M', 'sus'):
        print(f"\n  [{FAM_KO[f]}] 한 코드 구간 {used[(f, 'all')]}개 가운데 뒤에 다른 코드가 오는 것 {used[(f, 'next')]}개 (앞뒤 다 있는 것 {used[(f, 'both')]}개)")
        print('    ' + lj('자리', 26) + rj('음', 6) + ' | ' + h3 + ' | 솔로마다 같은 무게로 (그 자리에 음 20개 넘는 솔로) 가운데값:' + h3)
        for b_, ko in BK:
            C = pos[(f, b_)]; n, v = tri(C)
            if not n: continue
            bs = [tri(x)[1] for x in psolo[(f, b_)].values() if tri(x)[0] >= 20]
            print('    ' + lj(ko + mark(n), 26) + rj(n, 6) + ' | ' + tri_s(C) + ' | ' + (rj(f'(솔로 {len(bs)})', 62) + ''.join(rj(f'{med(r[k] for r in bs):.1f}', 7) for k in range(3)) if bs else rj('-', 62)))
        d = []; units = []
        for m in S:
            a, z = psolo[(f, 'mid')].get(m), psolo[(f, 'end2')].get(m)
            if a and z and tri(a)[0] >= 20 and tri(z)[0] >= 20: d.append(tri(z)[1][2] - tri(a)[1][2])
            if a or z: units.append(((z or {}).get('out', 0), tri(z)[0] if z else 0, (a or {}).get('out', 0), tri(a)[0] if a else 0))
        if d:
            print(f"    같은 솔로 안에서 가운데 ↔ 끝 2마디의 바깥 몫 (양쪽 다 음 20개 넘는 솔로): 솔로 {len(d)}개 가운데 {sum(1 for x in d if x > 0)}개가 끝에서 더 많음 · 차이 가운데값 {med(d):+.1f}%p"
                  f" · 다 모은 차이 {tri(pos[(f, 'end2')])[1][2] - tri(pos[(f, 'mid')])[1][2]:+.1f}%p의 90% 구간 {ci(units, True)}")
        if used[(f, 'all')] > used[(f, 'next')] and tri(pos[(f, 'x_end2')])[0] >= 50:
            print(f"    (참고) 뒤에 다른 코드가 없는 구간 {used[(f, 'all')] - used[(f, 'next')]}개 (솔로가 그 코드에서 끝남)의 바깥 몫: " + ' · '.join(f"{ko} {tri(pos[(f, 'x_' + b_)])[1][2]:.1f} (음 {tri(pos[(f, 'x_' + b_)])[0]})" for b_, ko in BK[1:5] if tri(pos[(f, 'x_' + b_)])[0]))

    print('\n  다음 코드 근음을 기준으로 본 반음 (뒤에 다른 코드가 오는 구간) — V7 암시 음 = 11 이끎음 · 5 V7의 7도 · 8 ♭9 · 10 ♯9 · 3 ♭13')
    print('  바깥 음을 셋으로 (전체 음에서 몫): 당김 = 다음 코드의 스케일 안 · V7만 = 암시 음인데 지금 · 다음 스케일 어디에도 없음 · 그 밖 = 어느 쪽도 아님')
    head = lj('자리', 26) + rj('음', 6) + ' |' + ''.join(rj(str(r), 5) for r in range(12)) + ' |' + ''.join(rj(x, 6) for x in ('11', '5', '8', '10', '3', '합')) + ' |' + rj('바깥', 6) + ' =' + rj('당김', 6) + rj('V7만', 6) + rj('그 밖', 6)

    def nrel_rows(key):
        print('    ' + head)
        for b_, ko in BK[1:]:
            C = nrel[key + (b_,)]; n = C['n']
            if n < 20: continue
            print('    ' + lj(ko + mark(n), 26) + rj(n, 6) + ' |' + ''.join(pc(C[r], n) for r in range(12)) + ' |' + ''.join(pc(C[h], n, 6) for h in HINT) + pc(sum(C[h] for h in HINT), n, 6) + ' |' + pc(C['out'], n, 6) + '  ' + pc(C['o_next'], n, 6) + pc(C['o_v7'], n, 6) + pc(C['o_none'], n, 6))

    for f in ('m', 'D', 'sus'):
        print(f"\n  [{FAM_KO[f]}] 모든 다음 코드를 합친 것 — 다음 코드로 가는 걸음이 섞여 있어 자리끼리 견주기 어렵다 (가운데는 긴 구간의 몫이 크다). 걸음마다는 아래")
        nrel_rows((f,))
    motions = sorted((k for k in used if len(k) == 3 and k[0] in SCALE and nrel[k + ('end2',)]['n'] >= 80), key=lambda k: -nrel[k + ('end2',)]['n'])
    for k in motions:
        note = ''
        if k[1] == 5: note = ' — 4도 위로 갈 때 암시 음 11 · 5 · 8 · 10 · 3 = 지금 코드의 3 · ♭7 · ♭9 · ♯9 · ♭13'
        if k[0] == 'm' and k[2] == 'm' and k[1] in (1, 11): note = ' — 지금 스케일 밖의 다섯 음이 모두 다음 코드의 스케일 안이라 바깥은 다 당김으로 세어진다'
        print(f"\n  [{FAM_KO[k[0]]} → {STEP_KO[k[1]]}의 {FAM_KO[k[2]]}] 구간 {used[k]}개 · " + ', '.join(sorted(mtitles[k])) + note)
        nrel_rows(k)

    # ================= 4. 바깥 토막 =================
    print('\n■ 4. 바깥으로 나갔다 들어오기 — 스케일 밖 음이 셋 이상 잇따르는 토막 (엄격 = 사이에 다른 음 없음 · 봐준 것 = 토막 전체에 스케일 음 하나까지)')
    one_perf = set(info[m]['perf'] for (g, f, m) in cells if g == 'one' and f in F3)
    SETS = (('한 코드 (마이너 · 도미넌트 · 메이저)', 'one', F3, None), ('  마이너 7', 'one', ('m',), None), ('  도미넌트', 'one', ('D',), None), ('  메이저', 'one', ('M',), None), ('  sus (믹솔리디안으로)', 'one', ('sus',), None),
            ('중간 (4 ~ 7마디)', 'mid', F3, None), ('움직이는 화성 (모든 솔로)', 'mov', F3, None), ('  포스트밥 · 퓨전만', 'mov', F3, pf), ('  한 코드 구간이 있는 연주자들만', 'mov', F3, lambda m: info[m]['perf'] in one_perf), ('  스윙 · 쿨 · 비밥 · 하드밥 · 트래디셔널만', 'mov', F3, lambda m: not pf(m)))
    print('  ' + lj('', 44) + rj('솔로', 5) + rj('마디', 8) + rj('음', 8) + ' | ' + lj('엄격:', 8) + rj('토막', 6) + rj('100마디마다', 12) + lj('  (90% 구간)', 16) + rj('음 1000개마다', 14) + ' | ' + lj('봐준 것:', 8) + rj('토막', 6) + rj('100마디마다', 12) + rj('음 1000개마다', 14))
    keep = {}
    for label, grp, fams, sel in SETS:
        E, base = find_eps(S, grp, fams, eps_strict, sel); E2, _ = find_eps(S, grp, fams, eps_lenient, sel)
        keep[label] = (E, E2, base)
        bars = base['beats'] / 4; nn = base['n']
        cnt = collections.Counter(e['mid'] for e in E)
        units = [(cnt[m], beats / 4) for m, beats in base['who'].items()]
        print('  ' + lj(label, 44) + rj(base['solos'], 5) + rj(f'{bars:.0f}', 8) + rj(nn, 8) + ' | ' + rj('', 8) + rj(len(E), 6) + rj(f'{100 * len(E) / bars:.1f}', 12) + lj('  (' + ci(units) + ')', 16) + rj(f'{1000 * len(E) / nn:.1f}', 14) + ' | ' + rj('', 8) + rj(len(E2), 6) + rj(f'{100 * len(E2) / bars:.1f}', 12) + rj(f'{1000 * len(E2) / nn:.1f}', 14))
    E, E2, base = keep['움직이는 화성 (모든 솔로)']
    print('    움직이는 화성 (모든 솔로)을 토막 첫 음의 코드 갈래로 나누면 (엄격 · 100마디마다 / 음 1000개마다): ' + ' · '.join(f"{FAM_KO[f]} {100 * sum(1 for e in E if e['fam'] == f) / (base[('beats', f)] / 4):.1f} / {1000 * sum(1 for e in E if e['fam'] == f) / base[('n', f)]:.1f}" for f in F3))
    Eg = sum(len(eps_pergap(q)) for s, q in seqs(S, 'one', F3)); Egm = sum(len(eps_pergap(q)) for s, q in seqs(S, 'mov', F3))
    print(f"    (참고) '틈마다 스케일 음 하나까지'로 더 봐주면 한 코드 {Eg}개 · 움직이는 {Egm}개 — 반음계로 오르내리는 줄까지 잡혀서 위 표에는 안 씀")
    E, E2, base = keep['한 코드 (마이너 · 도미넌트 · 메이저)']
    by = collections.Counter(e['mid'] for e in E)
    rates = []
    for mid, s in S.items():
        for f in F3:
            rs = [r for r in s['runs'] if r['grp'] == 'one' and r['fam'] == f]
            if rs: rates.append(100 * sum(len(eps_strict(r['notes'])) for r in rs) / (sum(r['L'] for r in rs) / 4))
    print(f"    한 코드 엄격 토막 {len(E)}개는 누구 것인가: " + ' · '.join(f"{name(m)} {k}" for m, k in by.most_common(5)) + f" · 나머지 {len(by) - 5}개 솔로 {sum(k for _, k in by.most_common()[5:])}")
    print(f"    솔로 · 갈래마다 100마디마다 엄격 토막: 가운데값 {med(rates):.1f} · 사분위 {quart(rates, .25):.1f} ~ {quart(rates, .75):.1f} · 가장 많은 것 {max(rates):.1f} · 하나도 없는 것 {sum(1 for x in rates if x == 0)}/{len(rates)}")

    pe = collections.defaultdict(lambda: [0, 0, 0, 0])
    for mid, s in S.items():
        for r in s['runs']:
            if r['grp'] == 'one' and r['fam'] in F3:
                pe[info[mid]['perf']][0] += len(eps_strict(r['notes'])); pe[info[mid]['perf']][1] += len(r['notes'])
    for s, q in seqs(S, 'mov', F3):
        pe[info[s['mid']]['perf']][2] += len(eps_strict(q)); pe[info[s['mid']]['perf']][3] += len(q)
    rs = sorted(((p, v) for p, v in pe.items() if v[1] >= 100 and v[3] >= 300), key=lambda x: -x[1][1])
    print('    같은 연주자 안에서 (엄격 · 음 1000개마다 · 한 코드 음 100개 · 움직이는 음 300개 넘는 연주자): 한 코드 ↔ 움직이는 화성 (괄호 = 한 코드 음 수)')
    for i in range(0, len(rs), 5):
        print('      ' + ' · '.join(f"{p} {1000 * v[0] / v[1]:.1f} ↔ {1000 * v[2] / v[3]:.1f} ({v[1]})" for p, v in rs[i:i + 5]))
    more = lambda v: v[0] / v[1] > v[2] / v[3]
    big = [v for p, v in rs if v[1] >= 500]; small = [v for p, v in rs if v[1] < 500]
    print(f"      → {len(rs)}명 가운데 {sum(1 for p, v in rs if more(v))}명이 한 코드에서 더 잦음 (한 코드 음이 500개 넘는 {len(big)}명 가운데 {sum(1 for v in big if more(v))}명 · 500개 아래 {len(small)}명 가운데 {sum(1 for v in small if more(v))}명 — 그 {len(small)}명 가운데 한 코드 토막이 0인 연주자 {sum(1 for v in small if v[0] == 0)}명)")

    def detail(label, E, base):
        n = len(E)
        if not n:
            print(f'    {label}: 토막 없음'); return
        R = [e['ret'] for e in E if e['ret']]
        steps = collections.Counter('same' if x == 0 else 'semi' if x == 1 else 'penta' if x <= 3 else 'leap' for e in E for x in e['steps']); ts = sum(steps.values()) or 1
        kinds = [100 * sum(1 for e in E if (e['pcs'] == k if k < 4 else e['pcs'] >= 4)) / n for k in (1, 2, 3, 4)]
        bt = [e['beats'] for e in E]
        print(f"    {label} ({n}개{mark(n, 30, 100)})")
        print(f"      길이: 바깥 음 수 가운데값 {med(e['k'] for e in E):.0f} (3개 {100 * sum(e['k'] == 3 for e in E) / n:.0f}% · 4개 {100 * sum(e['k'] == 4 for e in E) / n:.0f}% · 5개 넘게 {100 * sum(e['k'] >= 5 for e in E) / n:.0f}%) · 박으로 가운데값 {med(bt):.2f} (사분위 {quart(bt, .25):.2f} ~ {quart(bt, .75):.2f})"
              f" · 토막 안에 2박 넘는 쉼이 낀 것 {100 * sum(e['sil'] > 2 for e in E) / n:.1f}%")
        print(f"      통째로 반음 옮기면 스케일 안: 올려서 {100 * sum(e['up'] for e in E) / n:.1f}% · 내려서 {100 * sum(e['dn'] for e in E) / n:.1f}% · 어느 쪽이든 {100 * sum(e['up'] or e['dn'] for e in E) / n:.1f}%"
              f" · 바로 앞이나 뒤의 같은 길이 말을 그대로 옮긴 것: 반음 {100 * sum(e['plane1'] for e in E) / n:.1f}% · 아무 폭 {100 * sum(e['planeN'] for e in E) / n:.1f}%")
        print(f"      토막 안: 서로 다른 바깥 음이 1 · 2 · 3 · 4가지 넘게 = {' · '.join(f'{x:.0f}%' for x in kinds)} · 걸음: 같은 음 {100 * steps['same'] / ts:.0f}% · 반음 {100 * steps['semi'] / ts:.0f}% · 2 ~ 3반음 {100 * steps['penta'] / ts:.0f}% · 4반음 넘게 {100 * steps['leap'] / ts:.0f}%")
        if R:
            print(f"      토막 뒤 첫 음 ({len(R)}개): 코드톤 {100 * sum(r['ct'] for r in R) / len(R):.1f}% (바탕: 그 묶음의 스케일 안 음 가운데 코드톤 {100 * base['in_ct'] / base['in']:.1f}%) · 박 위 {100 * sum(r['on'] for r in R) / len(R):.1f}% (바탕: 모든 음 가운데 박 위 {100 * base['on'] / base['n']:.1f}%)"
                  f" · 마지막 바깥 음에서 반음 걸음 {100 * sum(r['step'] == 1 for r in R) / len(R):.1f}% · 온음 안 {100 * sum(r['step'] <= 2 for r in R) / len(R):.1f}%")

    print()
    for label in ('한 코드 (마이너 · 도미넌트 · 메이저)', '움직이는 화성 (모든 솔로)'):
        E, E2, base = keep[label]
        detail(label + ' · 엄격', E, base); detail(label + ' · 봐준 것', E2, base)
    for f in ('m', 'D'):
        E, E2, base = keep['  ' + FAM_KO[f]]
        inside = collections.Counter(r for e in E for r in e['rels'])
        allout = collections.Counter()
        for (g, ff, m), C in cells.items():
            if g == 'one' and ff == f:
                for r in range(12):
                    if r not in SCALE[f]: allout[r] += C[('rel', r)]
        lone = allout - inside
        outs = [r for r in range(12) if r not in SCALE[f]]
        print(f"    {FAM_KO[f]} 한 코드: 엄격 토막 안의 바깥 음 {sum(inside.values())}개 (바깥 음의 {100 * sum(inside.values()) / max(1, sum(allout.values())):.0f}%) = " + ' · '.join(f"{DEG[r]} {100 * inside[r] / max(1, sum(inside.values())):.0f}%" for r in outs)
              + ' ↔ 토막 밖에 흩어진 바깥 음 = ' + ' · '.join(f"{DEG[r]} {100 * lone[r] / max(1, sum(lone.values())):.0f}%" for r in outs))

    print('\n  4마디 · 8마디 단위 안 자리 (마디 틀이 없는 Nature Boy는 뺌) — 자리마다 바깥 음 몫, 그리고 엄격 토막이 시작한 자리의 몫 ↔ 모든 음의 몫')

    def posrow(label, grp, fams, anchor, only=None, E=None, cut=False):
        Bc = collections.Counter()
        for s, q in seqs(S, grp, fams):
            if not s['grid'] or (only and not only(s, q)): continue
            for n in q:
                r = s['runs'][n['run']]
                if cut and r['next'] is not None and r['i1'] - n['cpos'] <= 8: continue
                v = (s['bar'][n['row']] - s['bar'][r['i0']]) if anchor == 's' else s['cb'][n['row']]
                for u in (4, 8):
                    Bc[(u, v % u, 'n')] += 1; Bc[(u, v % u, 'out')] += n['cls'] == 'out'
        print('    ' + lj(label, 56) + ''.join(' | ' + ' '.join(pc(Bc[(u, v, 'out')], Bc[(u, v, 'n')], 4) for v in range(u)) for u in (4, 8)) + f"   (음 {sum(Bc[(4, v, 'n')] for v in range(4))})")
        if E is not None:
            G = [e for e in E if e['grid']]; key = 'sbar' if anchor == 's' else 'fbar'
            for u in (4, 8):
                tn = sum(Bc[(u, v, 'n')] for v in range(u))
                print('    ' + lj(f'    토막이 시작한 자리 ({len(G)}개) ↔ 모든 음 · {u}마디 단위', 56) + ' | ' + ' '.join(pc(sum(1 for e in G if e[key] % u == v), len(G), 4) for v in range(u)) + '  ↔  ' + ' '.join(pc(Bc[(u, v, 'n')], tn, 4) for v in range(u)))

    print('    ' + lj('자리마다 바깥 음 몫', 56) + ' | ' + lj('4마디 단위 1 ~ 4째', 19) + ' | 8마디 단위 1 ~ 8째 마디')
    E, E2, base = keep['한 코드 (마이너 · 도미넌트 · 메이저)']
    posrow('한 코드 · 구간 첫 마디에서 셈', 'one', F3, 's', E=E)
    posrow('한 코드 · 형식(코러스 첫 마디)에서 셈', 'one', F3, 'f', E=E)
    posrow('  코드가 바뀌기 앞 2마디를 뺀 것 · 형식에서 셈', 'one', F3, 'f', cut=True)
    whole = lambda s, q: bool(q) and s['runs'][q[0]['run']]['whole']
    top4 = []; wn = []
    for s, q in seqs(S, 'one', SCALE):
        if s['grid'] and whole(s, q):
            Bc = collections.Counter()
            for n in q:
                Bc[(s['cb'][n['row']] % 4, 'n')] += 1; Bc[(s['cb'][n['row']] % 4, 'out')] += n['cls'] == 'out'
            v = [Bc[(k, 'out')] / max(1, Bc[(k, 'n')]) for k in range(4)]
            top4.append(v.index(max(v))); wn.append(info[s['mid']]['title'])
    posrow(f'  {VAMP}마디 넘는 구간만 ({len(wn)}개 · sus도) · 형식에서 셈', 'one', tuple(SCALE), 'f', only=whole)
    print(f"      그 {len(wn)}개 ({', '.join(wn)}) 가운데 바깥 몫이 가장 큰 마디: 1째 {top4.count(0)}개 · 2째 {top4.count(1)}개 · 3째 {top4.count(2)}개 · 4째 {top4.count(3)}개 솔로 — 4마디 단위는 솔로의 첫 코러스 첫 마디부터 센 것 (진짜 악절과 맞는지는 모름)")
    posrow('중간 (4 ~ 7마디) · 형식에서 셈', 'mid', F3, 'f')
    posrow('움직이는 화성 · 형식에서 셈', 'mov', F3, 'f', E=keep['움직이는 화성 (모든 솔로)'][0])

    # ================= 5. 숨은 턴어라운드 =================
    print('\n■ 5. 숨은 턴어라운드 — 같은 코드가 2마디 이상 이어진 자리의 끝 마디 (모든 솔로 · 마이너 · 도미넌트 · 메이저 코드 · 4/4 온마디 둘)')
    print('  자리의 갈래: 형식 끝 = 바로 다음 박에서 코러스가 바뀜 · 구간 경계 = 코러스 안에서 형식 구간(A · B) 이름이 바뀜 · 그 밖 = 나머지. 이어짐 = 다음 마디 첫 코드가 같은 코드 · 바뀜 = 다른 코드')
    print('  암시 음 · V7만 · 당김은 다음 마디 첫 코드의 근음 기준 (3과 같은 뜻). 이어짐에서는 다음 코드 = 지금 코드라 당김이 없다')
    acc = collections.defaultdict(collections.Counter); tunes = collections.Counter(); skipped = collections.Counter()  # (자리 갈래, 이어짐, 코드 갈래, 솔로) → 셈
    for mid, s in S.items():
        if not s['grid']: continue
        ats, bar, keys, chor, form = s['ats'], s['bar'], s['keys'], s['chor'], s['form']
        for b_ in range(8, len(ats)):
            if bar[b_] == bar[b_ - 1] or ats[b_] % 4: continue  # 마디 첫 박만
            K = keys[b_ - 1]
            if K is None or keys[b_] is None or chor[b_ - 8] < 1 or any(keys[i] != K for i in range(b_ - 8, b_)): continue
            if not (bar[b_ - 4] == bar[b_ - 1] and bar[b_ - 8] == bar[b_ - 5] == bar[b_ - 1] - 1): continue  # 온마디 둘
            kind = 'chorus' if chor[b_] != chor[b_ - 1] else 'section' if form[b_] else 'other'
            f = FAM.get(K[1], 'x')
            if f not in F3:
                skipped[kind] += 1; continue
            nk = keys[b_]; nsc = scale_of(nk)
            C = acc[(kind, nk == K, f, mid)]; C['places'] += 1
            if kind == 'chorus': tunes[info[mid]['title']] += 1
            for win, lo in (('bar', b_ - 4), ('2b', b_ - 2)):
                for n in s['notes'][bisect.bisect_left(s['cpos'], lo - 1e-9):bisect.bisect_left(s['cpos'], b_ - 1e-9)]:
                    rn = (n['p'] - nk[0]) % 12; out = n['cls'] == 'out'
                    C[(win, 'n')] += 1; C[(win, 'out')] += out; C[(win, 'hint')] += rn in HINT; C[(win, 'v7')] += out and rn in HINT and rn not in nsc; C[(win, 'next')] += out and rn in nsc
                    for h in HINT: C[(win, h)] += rn == h

    def agg(kind, cont, fam, mids=None):
        out = collections.Counter(); who = set()
        for (k, c_, f, m), C in acc.items():
            if k == kind and (cont == 'any' or c_ == cont) and (fam == 'all' or f == fam) and (mids is None or m in mids):
                out.update(C); who.add(m)
        return out, who

    print(f"  형식 끝 자리가 있는 곡 {len(tunes)}곡: " + ' · '.join(f'{t} {k}' for t, k in tunes.most_common(10)) + f' · 나머지 {len(tunes) - 10}곡 {sum(k for _, k in tunes.most_common()[10:])}' + f" (그 밖 갈래 코드라 뺀 자리: 형식 끝 {skipped['chorus']} · 구간 경계 {skipped['section']} · 그 밖 {skipped['other']})")
    KINDS = (('chorus', '형식 끝'), ('section', '구간 경계'), ('other', '그 밖의 자리'))
    head5 = lj('', 30) + rj('자리', 6) + rj('솔로', 5) + ' | ' + lj('끝 1마디:', 10) + rj('음', 6) + rj('바깥', 7) + rj('암시 합', 8) + '  (' + ' '.join(rj(str(h), 4) for h in HINT) + ')' + rj('V7만', 7) + rj('당김', 7) + ' | ' + lj('끝 2박:', 8) + rj('음', 6) + rj('바깥', 7) + rj('암시 합', 8) + rj('V7만', 7) + rj('당김', 7)

    def row5(label, C, who):
        if not C['places']: return
        n = C[('bar', 'n')]; n2 = C[('2b', 'n')]
        print('  ' + lj(label + mark(n), 30) + rj(C['places'], 6) + rj(len(who), 5) + ' | ' + rj('', 10) + rj(n, 6) + pc(C[('bar', 'out')], n, 7) + pc(C[('bar', 'hint')], n, 8) + '  (' + ' '.join(pc(C[('bar', h)], n, 4) for h in HINT) + ')' + pc(C[('bar', 'v7')], n, 7) + pc(C[('bar', 'next')], n, 7)
              + ' | ' + rj('', 8) + rj(n2, 6) + pc(C[('2b', 'out')], n2, 7) + pc(C[('2b', 'hint')], n2, 8) + pc(C[('2b', 'v7')], n2, 7) + pc(C[('2b', 'next')], n2, 7))

    for f in ('all',) + F3:
        print(f"\n  [{FAM_KO[f]}]")
        print('  ' + head5)
        for kind, ko in KINDS:
            for c_, cko in ((('any', ''),) if f == 'all' else ()) + ((True, ' · 이어짐'), (False, ' · 바뀜')):
                row5(('  ' if c_ != 'any' and f == 'all' else '') + ko + cko, *agg(kind, c_, f))
    print('\n  형식 끝 ↔ 같은 솔로들의 그 밖의 자리 (형식 끝 자리가 있는 솔로만 모아서 · 끝 1마디)')
    print('  ' + lj('', 30) + ' | ' + lj('형식 끝:', 9) + rj('솔로', 5) + rj('음', 6) + rj('바깥', 7) + rj('암시 합', 8) + rj('V7만', 7) + ' | ' + lj('그 밖의 자리:', 13) + rj('음', 7) + rj('바깥', 7) + rj('암시 합', 8) + rj('V7만', 7) + ' | 차이 (형식 끝 − 그 밖)의 90% 구간: 바깥 · V7만')
    for f in ('all',) + F3:
        for c_, cko in ((True, '이어짐'), (False, '바뀜')):
            A_, who = agg('chorus', c_, f); B_, _ = agg('other', c_, f, who)
            n, n2 = A_[('bar', 'n')], B_[('bar', 'n')]
            if not n: continue
            per = collections.defaultdict(lambda: [0, 0, 0, 0, 0, 0])  # 솔로마다: 형식 끝 (바깥 · V7만 · 음) · 그 밖의 자리 (바깥 · V7만 · 음)
            for (k, cc, ff, m), Q in acc.items():
                if cc == c_ and (f == 'all' or ff == f) and m in who and k in ('chorus', 'other'):
                    o = 0 if k == 'chorus' else 3
                    per[m][o] += Q[('bar', 'out')]; per[m][o + 1] += Q[('bar', 'v7')]; per[m][o + 2] += Q[('bar', 'n')]
            print('  ' + lj((FAM_KO[f] if f != 'all' else '모두') + ' · ' + cko + mark(n), 30) + ' | ' + rj('', 9) + rj(len(who), 5) + rj(n, 6) + pc(A_[('bar', 'out')], n, 7) + pc(A_[('bar', 'hint')], n, 8) + pc(A_[('bar', 'v7')], n, 7)
                  + ' | ' + rj('', 13) + rj(n2, 7) + pc(B_[('bar', 'out')], n2, 7) + pc(B_[('bar', 'hint')], n2, 8) + pc(B_[('bar', 'v7')], n2, 7)
                  + ' | ' + ci([(v[0], v[2], v[3], v[5]) for v in per.values()], True) + ' · ' + ci([(v[1], v[2], v[4], v[5]) for v in per.values()], True))
    print('\n  솔로 하나하나 안에서 (끝 1마디 · 형식 끝과 그 밖의 자리에 음이 15개씩 넘는 솔로): 형식 끝 − 그 밖의 자리')
    for f in F3:
        for c_, cko in ((True, '이어짐'), (False, '바뀜')):
            d = []; dv = []
            for (k, cc, ff, m), Q in acc.items():
                O = acc.get(('other', c_, f, m))
                if k == 'chorus' and cc == c_ and ff == f and O and Q[('bar', 'n')] >= 15 and O[('bar', 'n')] >= 15:
                    d.append(100 * Q[('bar', 'out')] / Q[('bar', 'n')] - 100 * O[('bar', 'out')] / O[('bar', 'n')]); dv.append(100 * Q[('bar', 'v7')] / Q[('bar', 'n')] - 100 * O[('bar', 'v7')] / O[('bar', 'n')])
            print(f"    {lj(FAM_KO[f] + ' · ' + cko, 20)} " + (f"솔로 {len(d):2d}개: 바깥 몫 차이 가운데값 {med(d):+.1f}%p ({sum(1 for x in d if x > 0)}개가 형식 끝에서 더 많음) · V7만 차이 가운데값 {med(dv):+.1f}%p ({sum(1 for x in dv if x > 0)}개가 +)" if d else '견줄 솔로 없음'))


if __name__ == '__main__':
    main()
