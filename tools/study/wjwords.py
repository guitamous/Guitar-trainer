"""스윙 마스터 ① 어휘 (12-15 밤, docs/study.md): Weimar 스윙 솔로에서 '박 위의 코드톤(목표음)으로 들어가는 길'을 모은다.
길의 음마다: 목표 코드의 음계 사다리에서 목표음보다 몇 칸 위(u) · 아래(d), 음계 밖 음이면 다음 음의 반음 옆(h±1).
지금 있는 단어(스케일로 걸어오기 · 감싸기 · 반음 접근 · 아르페지오 · 이웃음)로 풀리는 몫(풀림)을 재고, 안 풀리는 길을 여러 연주자가 쓰는 차례로.
  python3 -I tools/study/wjwords.py <wjazzd.db> [최소 연주자 수 8]
wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에 넣지 않는다). 곡의 음은 옮기지 않고 길의 모양과 횟수만.
"""
import sqlite3, collections, re, sys, json, bisect

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def parse(s):
    if not s or s == 'NC': return None
    m = re.match(r'^([A-G])([b#]?)([^/]*)', s)
    if not m: return None
    root = (PC[m.group(1)] + (-1 if m.group(2) == 'b' else 1 if m.group(2) == '#' else 0)) % 12
    q = m.group(3)
    if q.startswith('m7b5'): f = 'hdim'
    elif q.startswith('o'): f = 'dim'
    elif q.startswith('sus'): f = 'sus'
    elif q.startswith('+') and '7' not in q: f = 'aug'
    elif q.startswith('-'): f = 'min'
    elif q.startswith('j') or q.startswith('6') or q == '': f = 'maj'
    elif re.match(r'^\+?7|^9|^13|^alt', q): f = 'dom'
    else: return None
    return root, f
CT = {'maj': {0, 4, 7, 11, 9}, 'dom': {0, 4, 7, 10}, 'min': {0, 3, 7, 10}, 'hdim': {0, 3, 6, 10}, 'dim': {0, 3, 6, 9}, 'sus': {0, 5, 7, 10}, 'aug': {0, 4, 8, 10}}
SC = {'maj': {0, 2, 4, 5, 7, 9, 11}, 'dom': {0, 2, 4, 5, 7, 9, 10}, 'min': {0, 2, 3, 5, 7, 9, 10}, 'hdim': {0, 1, 3, 5, 6, 8, 10}, 'dim': {0, 2, 3, 5, 6, 8, 9, 11}, 'sus': {0, 2, 4, 5, 7, 9, 10}, 'aug': {0, 2, 4, 6, 8, 10}}
ROLE = {0: '1', 3: '3', 4: '3', 6: '5', 7: '5', 8: '5', 9: '6', 10: '7', 11: '7'}

def tokens(path, T, tch):
    """path: 목표음 앞 음들(차례대로) [(높이, 그 음의 코드)], T: 목표음, tch: 목표 코드 (root, fam)"""
    r, f = tch
    lad = [p for p in range(T - 30, T + 31) if (p - r) % 12 in SC[f]]
    ti = lad.index(T)
    out = []
    nxt = [p for p, _ in path[1:]] + [T]
    for (p, ch), q in zip(path, nxt):
        own = (p - ch[0]) % 12 in SC[ch[1]] if ch else True
        if p in lad and own:
            k = lad.index(p) - ti
            out.append(('u%d' % k) if k > 0 else ('d%d' % -k) if k < 0 else 'u0')
        elif abs(p - q) == 1:
            out.append('h%+d' % (p - q))
        else:
            out.append('z%+d' % (p - T))
    return tuple(out)

def covered(tk):
    """지금 있는 단어로 풀리나 (대강): 스케일로 걸어오기 · 감싸기 · 반음 접근 · 아르페지오 · 이웃음"""
    if any(t.startswith('z') for t in tk): return 'z'
    lv = []
    for t in tk:
        if t[0] in 'ud': lv.append(int(t[1:]) * (1 if t[0] == 'u' else -1))
        else: lv.append(None)
    last = tk[-1]
    if all(v is not None for v in lv):
        d = [b - a for a, b in zip(lv, lv[1:])] + [0 - lv[-1]]
        if all(x == -1 for x in d) or all(x == 1 for x in d): return '스케일 걸음'
        if all(x in (-2,) for x in d) or all(x in (2,) for x in d): return '아르페지오'
        if 0 in lv and all(abs(x) == 1 for x in d): return '이웃음'
        return None
    # 반음이 든 길
    if last == 'h-1' and all(v is not None for v in lv[:-1]):
        pre = lv[:-1]
        if not pre: return '반음 접근'
        if pre[-1] == 1: return '감싸기'
        if all(b - a == -1 for a, b in zip(pre, pre[1:])) and pre[-1] in (1, 2): return '감싸기'
        if pre[-1] == -1: return '반음 접근'
        if all(b - a == 1 for a, b in zip(pre, pre[1:])) and pre[-1] < 0: return '반음 접근'
        return None
    if last == 'h+1' and all(v is not None for v in lv[:-1]):
        pre = lv[:-1]
        if not pre: return '반음 위에서'
        if pre[-1] == -1: return '감싸기'
        return None
    return None

def mine(dbp, kmax=4):
    db = sqlite3.connect('file:' + dbp + '?mode=ro', uri=True)
    sol = db.execute("select melid, performer, title from solo_info where rhythmfeel='SWING' and signature='4/4'").fetchall()
    pats = collections.defaultdict(lambda: {'n': 0, 'perf': set(), 'solo': set(), 'role': collections.Counter(), 'fam': collections.Counter(), 'rh': collections.Counter()})
    cover = collections.Counter(); total = 0
    for melid, perf, title in sol:
        notes = [(on, int(round(p)), du, bar, beat, tat, dv) for on, p, du, bar, beat, tat, dv in db.execute("select onset,pitch,duration,bar,beat,tatum,division from melody where melid=? order by eventid", (melid,))]
        beats = db.execute("select onset,chord from beats where melid=? order by onset", (melid,)).fetchall()
        bon = [b[0] for b in beats]; ch = []; cur = None
        for _, c in beats:
            if c and c.strip(): cur = parse(c.strip())
            ch.append(cur)
        dd = sorted(b - a for a, b in zip(bon, bon[1:]) if b > a); bd = dd[len(dd) // 2] if dd else 0.5
        def chord_at(t):
            i = bisect.bisect_right(bon, t + 0.02) - 1
            return ch[i] if 0 <= i < len(ch) else None
        phr = db.execute("select start,end from sections where melid=? and type='PHRASE'", (melid,)).fetchall()
        pid = {}
        for k, (s, e) in enumerate(phr):
            for i in range(s, e + 1): pid[i] = k
        for i, (on, p, du, bar, beat, tat, dv) in enumerate(notes):
            if i < 2 or tat != 1 or pid.get(i) is None: continue
            tch = chord_at(on)
            if not tch or (p - tch[0]) % 12 not in CT[tch[1]]: continue
            k = 0; j = i
            while k < kmax and j - 1 >= 0 and pid.get(j - 1) == pid[i] and (notes[j][0] - notes[j - 1][0]) / bd <= 1.05:
                j -= 1; k += 1
            if k < 2: continue
            total += 1
            path = [(notes[x][1], chord_at(notes[x][0])) for x in range(i - k, i)]
            for L in range(2, k + 1):
                tk = tokens(path[-L:], p, tch)
                if L == min(3, k):  # 풀림은 앞 세 음(없으면 둘)으로 잰다
                    cover[covered(tk) or '새 길'] += 1
                d = pats[tk]
                d['n'] += 1; d['perf'].add(perf); d['solo'].add(melid)
                d['role'][ROLE.get((p - tch[0]) % 12, '?')] += 1; d['fam'][tch[1]] += 1
                rh = tuple(round((notes[x + 1][0] - notes[x][0]) / bd * 6) for x in range(i - L, i))  # 8분 = 3, 셋잇단 = 2, 16분 = 1.5 → 6분의 박
                d['rh'][rh] += 1
    return pats, cover, total, len(sol)

def fam_of(iv):
    s = set(iv)
    if 4 in s and 10 in s: return 'dom'
    if 4 in s and (11 in s or 9 in s or len(s) <= 3): return 'maj'
    if 3 in s and 6 in s and 9 in s and 10 not in s: return 'dim'
    if 3 in s and 6 in s: return 'hdim'
    if 3 in s: return 'min'
    if 5 in s and 10 in s: return 'sus'
    return 'maj'

def mine_jam(fn, kmax=4):
    """perfdump.js JSON: 잼 파트너의 목표음으로 들어가는 길 (실제와 같은 잣대: 박 위의 코드톤 · 앞 음들이 1박 안으로 이어짐 · 한 말 안)"""
    J = json.load(open(fn))
    cnt = collections.Counter(); total = 0; cover = collections.Counter()
    for o in J:
        ns = o['notes']
        for i in range(2, len(ns)):
            x = ns[i]
            if abs(x['t'] - round(x['t'])) > 0.02: continue
            r = x['ch']['r']; f = fam_of(x['ch']['iv'])
            if (x['p'] - r) % 12 not in CT[f]: continue
            k = 0; j = i
            while k < kmax and j - 1 >= 0 and ns[j]['t'] - ns[j - 1]['t'] <= 1.05: j -= 1; k += 1
            if k < 2: continue
            total += 1
            path = [(ns[y]['p'], (ns[y]['ch']['r'], fam_of(ns[y]['ch']['iv']))) for y in range(i - k, i)]
            for L in range(2, k + 1):
                tk = tokens(path[-L:], x['p'], (r, f))
                if L == min(3, k): cover['z' if any(t.startswith('z') for t in tk) else 'ok'] += 1
                cnt[tk] += 1
    return cnt, total, cover

def compare(pats, total, jcnt, jtotal, minP=15, top=40):
    rows = [(tk, d) for tk, d in pats.items() if len(d['perf']) >= minP and not any(t.startswith('z') for t in tk)]
    rows.sort(key=lambda x: -x[1]['n'])
    print(f"{'길 (목표음 앞)':24} {'실제 /1000':>10} {'잼 /1000':>9} {'배':>6}  연주자 · 앉는 음 · 리듬")
    out = []
    for tk, d in rows[:top]:
        a = 1000 * d['n'] / total; b = 1000 * jcnt.get(tk, 0) / max(1, jtotal)
        out.append((tk, a, b))
        print(f"  {' '.join(tk):22} {a:10.1f} {b:9.1f} {('%.1f' % (a / b)) if b else '∞':>6}  {len(d['perf'])}명 · {dict(d['role'].most_common(2))} · {d['rh'].most_common(1)[0][0]}")
    return out

if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[2].endswith('.json'):
    pats, cover, total, nsol = mine(sys.argv[1])
    jc, jt, jcov = mine_jam(sys.argv[2])
    print(f'실제: 솔로 {nsol} · 길 {total} (z 섞임 {100 * cover["z"] / max(1, sum(cover.values())):.0f}%) | 잼: 길 {jt} (z 섞임 {100 * jcov["z"] / max(1, sum(jcov.values())):.0f}%)')
    compare(pats, total, jc, jt)
elif __name__ == '__main__':
    pats, cover, total, nsol = mine(sys.argv[1])
    minP = int(sys.argv[2]) if len(sys.argv) > 2 else 8
    print(f'솔로 {nsol} · 목표음으로 들어가는 길 {total}')
    t = sum(cover.values())
    print('풀림 (앞 세 음):', ', '.join(f'{k} {100 * v / t:.0f}%' for k, v in cover.most_common()))
    rows = [(tk, d) for tk, d in pats.items() if not covered(tk) and len(d['perf']) >= minP]
    rows.sort(key=lambda x: (-len(x[1]['perf']), -x[1]['n']))
    print(f'안 풀리는 길 (연주자 {minP}명 넘게):', len(rows))
    for tk, d in rows[:40]:
        print(f"  {' '.join(tk):22} 연주자 {len(d['perf']):3} · 솔로 {len(d['solo']):3} · {d['n']:4}번 · 앉는 음 {dict(d['role'].most_common(3))} · 코드 {dict(d['fam'].most_common(2))} · 리듬 {d['rh'].most_common(1)[0][0]}")
