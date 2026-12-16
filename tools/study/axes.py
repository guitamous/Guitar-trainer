"""공부의 뼈대 ① 잣대 (12-16 밤, docs/study.md '공부의 뼈대'): 어떤 솔로든 같은 잣대 한 벌로 잰다 (실제 Weimar · 앱이 지은 연주 둘 다).
사용자 (12-16 밤): "라인을 좀 공부하면 다른애들의 뼈대가 될까? … 서로 교류없이 그냥 공부한것만 늘어나는거야? … 교집합을 찾아서 … 잘게 쪼개서 뭐의 조합으로 이렇게 이루어졌나 그래서 어떻게 써야하는가" → "크게 휘청여도 괜찮으니까 시작해보자"
  - 솔로 = { notes: [{ t 박, d 박, p MIDI, ch: (근음, 코드톤 반음들) | None }], phrases: [[음 번호 …]], bpm }
  - 박 쪼개기는 박 안 자리(f = 0 ~ 1)로 가른다: 실제는 Weimar의 tatum/division, 앱은 틱 (같은 잣대: 16분 격자 위의 8분 엇박도 8분)
  - 곡의 음은 옮기지 않는다 (숫자만)
"""
import sys, os, json, sqlite3, collections, statistics as st, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wjwords import parse, SC

# 잣대: (열쇠, 이름, 묶음). 값은 다 백분율이거나 수 (아래 measure)
AXES = [
    ('r_on', '박 위', '리듬'), ('r_8', '8분 엇박', '리듬'), ('r_3', '셋잇단 자리', '리듬'), ('r_16', '16분 자리', '리듬'), ('r_6', '여섯잇단 자리', '리듬'), ('r_x', '더 잘게 · 그 밖', '리듬'),
    ('dens', '박마다 음', '흐름'), ('ph_n', '말 하나의 음 수', '흐름'), ('ph_b', '말 하나의 박', '흐름'), ('rest', '말 사이 쉼(박)', '흐름'), ('ph_on', '말이 박 머리에서 %', '흐름'), ('long', '1박 넘는 음 %', '흐름'),
    ('iv0', '같은 음', '걸음'), ('iv12', '반음 · 온음', '걸음'), ('iv34', '3도', '걸음'), ('iv57', '4 · 5도', '걸음'), ('iv8', '6도 넘게', '걸음'), ('run', '같은 방향 길이', '걸음'), ('arp', '아르페지오 줄 %', '걸음'), ('rep3', '3음 무늬 되풀이 %', '걸음'),
    ('b_ct', '박 위 코드톤', '화성'), ('b_sc', '박 위 음계 음', '화성'), ('b_out', '박 위 밖 음', '화성'), ('ap_up', '박 위 코드톤에 위 반음', '화성'), ('ap_dn', '아래 반음', '화성'),
    ('blue3', '블루 3', '화성'), ('blue5', '블루 5', '화성'), ('six', '장코드 위 6도', '화성'), ('maj7', '장코드 위 장7도', '화성'), ('alt', '도미넌트 위 얼터드', '화성'),
    ('land37', '코드 바뀔 때 3 · 7도', '화성'), ('land_step', '코드 바뀔 때 걸어 들어감', '화성'),
]
KEYS = [a[0] for a in AXES]
FAM_IV = {(0, 4, 7, 11): 'maj', (0, 4, 7, 9): 'maj', (0, 4, 7, 10): 'dom', (0, 3, 7, 10): 'min', (0, 3, 7, 9): 'min', (0, 3, 6, 10): 'hdim', (0, 3, 6, 9): 'dim', (0, 5, 7, 10): 'sus', (0, 4, 8, 10): 'aug'}

def subdiv(f):
    """박 안 자리 → 칸 (넉넉히 0.04)"""
    f = f % 1.0
    for v, k in ((0.0, 'r_on'), (1.0, 'r_on'), (0.5, 'r_8'), (1 / 3, 'r_3'), (2 / 3, 'r_3'), (0.25, 'r_16'), (0.75, 'r_16'), (1 / 6, 'r_6'), (5 / 6, 'r_6')):
        if abs(f - v) < 0.04: return k
    return 'r_x'

def measure(solo):
    N = solo['notes']; P = solo['phrases']
    C = collections.Counter(); out = {}
    n = len(N)
    if n < 20 or not P: return None
    # 스윙 8분: Weimar는 스윙 엇박의 뒤 음을 셋잇단 셋째 자리(2/3)에 적기도 한다. 그 박에 1/3 자리 음이 없으면 2/3 자리는 8분 엇박으로 (셋잇단 모양일 때만 셋잇단: themes.py와 같은 규칙)
    beats = collections.defaultdict(list)
    for x in N: beats[int(x['t'] // 1)].append(x['t'] % 1.0)
    trip = {b for b, fs in beats.items() if any(abs(f - 1 / 3) < 0.04 for f in fs)}
    for x in N:
        k = subdiv(x['t'])
        if k == 'r_3' and abs(x['t'] % 1.0 - 2 / 3) < 0.04 and int(x['t'] // 1) not in trip: k = 'r_8'
        C[k] += 1
    for k in ('r_on', 'r_8', 'r_3', 'r_16', 'r_6', 'r_x'): out[k] = 100 * C[k] / n
    span = max(1.0, max(x['t'] + x['d'] for x in N) - min(x['t'] for x in N))
    out['dens'] = n / span
    phs = [[N[i] for i in ph] for ph in P if len(ph) >= 2]
    if not phs: return None
    out['ph_n'] = st.median(len(ph) for ph in phs)
    out['ph_b'] = st.median(ph[-1]['t'] + ph[-1]['d'] - ph[0]['t'] for ph in phs)
    rests = [b[0]['t'] - (a[-1]['t'] + a[-1]['d']) for a, b in zip(phs, phs[1:]) if b[0]['t'] > a[-1]['t']]
    out['rest'] = st.median(rests) if rests else 0
    out['ph_on'] = 100 * sum(1 for ph in phs if subdiv(ph[0]['t']) == 'r_on') / len(phs)
    out['long'] = 100 * sum(1 for x in N if x['d'] >= 1) / n
    I = collections.Counter(); runs = []; arp = 0; ivn = 0; rep = 0; cells = 0
    S = collections.Counter()
    for ph in phs:
        for a, b in zip(ph, ph[1:]):
            d = abs(b['p'] - a['p']); ivn += 1
            I['iv0' if d == 0 else 'iv12' if d <= 2 else 'iv34' if d <= 4 else 'iv57' if d <= 7 else 'iv8'] += 1
        dirs = [(b['p'] > a['p']) - (b['p'] < a['p']) for a, b in zip(ph, ph[1:]) if b['p'] != a['p']]
        if dirs:
            cur = 1
            for u, v in zip(dirs, dirs[1:]):
                if u == v: cur += 1
                else: runs.append(cur); cur = 1
            runs.append(cur)
        r = 0
        for a, b in zip(ph, ph[1:]):
            c = b['ch']; d = b['p'] - a['p']
            ok = c is not None and abs(d) in (3, 4, 5) and (b['p'] - c[0]) % 12 in c[1]
            r = r + 1 if ok else 0
            if r >= 2: arp += 1
        cl = [(b['p'] - a['p'], c['p'] - b['p'], round((b['t'] - a['t']) * 4), round((c['t'] - b['t']) * 4)) for a, b, c in zip(ph, ph[1:], ph[2:])]
        seen = {}
        for i, k in enumerate(cl):
            cells += 1
            if k in seen and i - seen[k] >= 3: rep += 1
            seen.setdefault(k, i)
        for i, x in enumerate(ph):
            c = x['ch']
            if not c: continue
            r0, iv = c; s = (x['p'] - r0) % 12; fam = FAM_IV.get(tuple(iv), 'maj')
            S['n'] += 1
            if fam in ('maj', 'dom'):
                S['md'] += 1; S['blue3'] += s == 3; S['blue5'] += s == 6
            if fam == 'maj': S['maj'] += 1; S['six'] += s == 9; S['maj7'] += s == 11
            if fam == 'dom': S['dom'] += 1; S['alt'] += s in (1, 3, 6, 8)
            if subdiv(x['t']) == 'r_on':
                S['bn'] += 1
                if s in iv: S['bct'] += 1
                elif s in SC.get(fam, set()): S['bsc'] += 1
                else: S['bout'] += 1
                if s in iv and i > 0:
                    S['apn'] += 1
                    y = ph[i - 1]; dd = y['p'] - x['p']
                    if abs(dd) == 1 and (y['p'] - r0) % 12 not in SC.get(fam, set()): S['up' if dd > 0 else 'dn'] += 1
    for k in ('iv0', 'iv12', 'iv34', 'iv57', 'iv8'): out[k] = 100 * I[k] / max(1, ivn)
    out['run'] = sum(runs) / len(runs) if runs else 0
    out['arp'] = 100 * arp / max(1, ivn)
    out['rep3'] = 100 * rep / max(1, cells)
    pc = lambda a, b: 100 * S[a] / S[b] if S[b] else None
    out.update(b_ct=pc('bct', 'bn'), b_sc=pc('bsc', 'bn'), b_out=pc('bout', 'bn'), ap_up=pc('up', 'apn'), ap_dn=pc('dn', 'apn'),
               blue3=pc('blue3', 'md'), blue5=pc('blue5', 'md'), six=pc('six', 'maj'), maj7=pc('maj7', 'maj'), alt=pc('alt', 'dom'))
    # 코드가 바뀌는 자리: 바뀐 박에서 처음 나는 음 (반 박 안)
    chg = solo.get('changes') or []
    ons = sorted(range(n), key=lambda i: N[i]['t'])
    ts = [N[i]['t'] for i in ons]
    import bisect
    L = collections.Counter()
    for c in chg:
        j = bisect.bisect_left(ts, c - 0.1)
        if j >= n or ts[j] >= c + 0.6: continue
        x = N[ons[j]]
        if not x['ch']: continue
        s = (x['p'] - x['ch'][0]) % 12
        L['n'] += 1; L['37'] += s in (3, 4, 10, 11)
        if j > 0 and ts[j] - ts[j - 1] <= 1.5: L['pv'] += 1; L['st'] += abs(x['p'] - N[ons[j - 1]]['p']) <= 2
    out['land37'] = 100 * L['37'] / L['n'] if L['n'] else None
    out['land_step'] = 100 * L['st'] / L['pv'] if L['pv'] else None
    return out

# ---------- 불러오기 ----------
IVQ = {'maj': (0, 4, 7, 11), 'dom': (0, 4, 7, 10), 'min': (0, 3, 7, 10), 'hdim': (0, 3, 6, 10), 'dim': (0, 3, 6, 9), 'sus': (0, 5, 7, 10), 'aug': (0, 4, 8, 10)}
def chord_iv(s):
    c = parse(s)
    if not c: return None
    r, f = c; iv = IVQ[f]
    q = re.sub(r'^[A-G][b#]?', '', s or '')
    if f in ('maj', 'min') and (q.startswith('6') or q.startswith('-6')): iv = (0, 4, 7, 9) if f == 'maj' else (0, 3, 7, 9)
    return (r, iv)

ERA = {'SWING': 'swing', 'BEBOP': 'bebop', 'HARDBOP': 'bebop', 'POSTBOP': 'bebop', 'COOL': 'bebop'}
FEEL = {'SWING': 'swing', 'BALLAD': 'swing', 'LATIN': 'latin', 'TWOBEAT': 'swing'}
def weimar(dbp):
    """Weimar 4/4 솔로 → [솔로] (feel · era · bpm · perf)"""
    db = sqlite3.connect('file:' + dbp + '?mode=ro', uri=True)
    out = []
    for melid, perf, style, bpm, feel in db.execute("select melid, performer, style, avgtempo, rhythmfeel from solo_info where signature='4/4'"):
        era = ERA.get(style); fe = FEEL.get(feel)
        if not era or not fe or not bpm: continue
        beats = db.execute("select onset, bar, beat, chord from beats where melid=? order by onset", (melid,)).fetchall()
        ons = [b[0] for b in beats]; dd = [b - a for a, b in zip(ons, ons[1:]) if b > a]
        bdur = st.median(dd) if dd else 60 / bpm
        cmap = {}; cur = None
        for on, bar, beat, ch in beats:
            if ch and ch.strip(): cur = chord_iv(ch.strip())
            if bar is not None and beat is not None: cmap[(bar - 1) * 4 + (beat - 1)] = cur
        idx = {}; notes = []
        for k, (on, p, du, bar, beat, ta, dv) in enumerate(db.execute("select onset, pitch, duration, bar, beat, tatum, division from melody where melid=? order by eventid", (melid,))):
            if bar is None or bar < 1 or beat is None: continue
            b = (bar - 1) * 4 + (beat - 1)
            idx[k] = len(notes)
            notes.append(dict(t=b + ((ta or 1) - 1) / (dv or 1), d=du / bdur, p=int(round(p)), ch=cmap.get(b)))
        phr = []
        for s, e in db.execute("select start, end from sections where melid=? and type='PHRASE' order by start", (melid,)):
            ph = [idx[k] for k in range(s, e + 1) if k in idx]
            if len(ph) >= 2: phr.append(ph)
        ks = sorted(cmap)
        changes = [k for k in ks if k - 1 in cmap and cmap[k] and cmap[k - 1] and cmap[k] != cmap[k - 1]]
        out.append(dict(src='weimar', perf=perf, era=era, feel=fe if not (fe == 'swing' and bpm < 90 and feel == 'BALLAD') else 'swing', ballad=feel == 'BALLAD', bpm=bpm, notes=notes, phrases=phr, changes=changes))
    return out

def app(path, era=None, feel='swing'):
    """앱이 지은 연주 (perfdump · misty.js의 JSON) → [솔로] (곡 · 씨앗마다)"""
    J = json.load(open(path, encoding='utf-8'))
    by = collections.defaultdict(list)
    for p in J: by[(p['song'], p['seed'])].append(p)
    out = []
    for k, ps in by.items():
        ps.sort(key=lambda p: p['notes'][0]['t'])
        notes = []; phr = []
        for p in ps:
            ids = []
            for x in p['notes']:
                ids.append(len(notes)); notes.append(dict(t=x['t'], d=x['d'], p=x['p'], ch=(x['ch']['r'], tuple(x['ch']['iv'])) if x.get('ch') else None))
            phr.append(ids)
        cm = {}
        for x in notes:
            if x['ch']: cm[int(x['t'])] = x['ch']
        ks = sorted(cm)
        out.append(dict(src='app', era=era, feel=feel, bpm=ps[0]['bpm'], notes=notes, phrases=phr, changes=[i for i in ks if i - 1 in cm and cm[i] != cm[i - 1]]))
    return out

def mean_axes(solos):
    """솔로들의 잣대 평균 (솔로마다 한 표)"""
    rows = [m for m in (measure(s) for s in solos) if m]
    res = {}
    for k in KEYS:
        v = [r[k] for r in rows if r.get(k) is not None]
        res[k] = round(st.mean(v), 2) if v else None
    res['_n'] = len(rows)
    return res

if __name__ == '__main__':
    dbp = sys.argv[1]
    W = weimar(dbp)
    band = lambda b: 'slow' if b < 90 else 'mid' if b <= 170 else 'fast'
    groups = collections.defaultdict(list)
    for s in W: groups[(s['feel'], s['era'], band(s['bpm']))].append(s)
    print('묶음 (느낌 · 시대 · 빠르기): 솔로 수')
    for k in sorted(groups): print(' ', k, len(groups[k]))
    for f in sys.argv[2:]:
        print(f, json.dumps(mean_axes(app(f)), ensure_ascii=False))
