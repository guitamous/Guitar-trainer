"""새 잼 파트너 '코드톤 친구'(js/friend.js)가 읽는 표를 실제 연주(00 STUDY/lines.db)에서 뽑는다 → js/frienddata.js (손으로 고치지 않음).
  python -I -X utf8 tools/lines/friend_tables.py [--db "00 STUDY/lines.db"]
- 리듬 사슬: 빠르기 띠(band5)마다 P(박 무늬 | 앞 박 묶음), 말 첫 박 · 끝 박 무늬. 박 무늬 = 한 박 안 음 자리(12칸: 1=0 · e=3 · t2=4 · &=6 · t3=8 · a=9), '-' = 말 안 빈 박.
  칸 밖 자리('*')는 음의 실제 자리를 12칸으로 반올림 · 늦은 8분 짝(LB)은 e · a. 연주자마다 무게를 고르게 (한 연주자의 몫이 너무 크지 않게).
- 숨: 빠르기 띠마다 말 길이 · 쉼(초)의 연주자 가운데값 · 10 · 90%.
- 묶음 (12-17 저녁, groups.py): 기본은 스윙 · 쿨 (12-17 밤, 비밥 갈래를 뺌. 그 전 저녁에는 코드에 달라붙는 연주 inside) · 전체(all)는 groups.all로 같이. 엔진의 숫자(박 머리 코드톤 확률 · 착지 · 끝 음 · 도미넌트 색 · 둘러싸기 · 성긴 말 · 새 말 첫 음)도 묶음에서 (extras).
레시피 책 v0 (docs/lines-book-v0.md) 4-D 리듬 · 4-E 숨.
"""
import sys, os, json, sqlite3, collections, statistics as st, argparse
POS = {'1': 0, 'e': 3, 't2': 4, '&': 6, 't3': 8, 'a': 9}
BANDS = ['slow', 'medium', 'medium-up', 'fast', 'up']


def group(cell):
    if cell == '-':
        return '-'
    ps = set(cell)
    if ps == {0}:
        return 'Q'
    if ps & {4, 8}:
        return 'T'
    if ps & {3, 9}:
        return 'S'
    return 'E'


def tables(db, G):
    """묶음 G(솔로 번호 모음, None이면 free만 뺀 전체)의 표"""
    band = {}; perf = {}
    for sid, b, p, era in db.execute('select solo_id, tempo_band5, performer, era from solos'):
        if era != 'free' and b and (G is None or sid in G):
            band[sid], perf[sid] = b, p
    cells = {}
    for sid, bi, cell in db.execute("select solo_id, bi, beat_cell from beats"):
        cells[(sid, bi)] = cell
    # 칸 밖 자리('*': 6잇단 · 5잇단 같은)가 든 박은 음의 실제 자리를 12칸(박의 1/12)으로 반올림해 그대로 센다 (12-17 밤).
    #  예전에는 그런 박이 하나라도 든 말을 통째로 뺐는데, 빠진 말(실제 말의 38%)이 더 길고 빽빽해서(가운데 18음 ↔ 11음) 친구가 4분음표 · 박 머리를 너무 많이 쳤다.
    #  16분 칸으로 옮겨 보니 16분이 너무 많아져서(16분 창 42 ↔ 23%) 실제 자리 그대로 (느린 곡은 박의 52%가 이런 박, 빠른 곡은 1% 아래)
    snapped = collections.defaultdict(set)
    for sid, bi, pf in db.execute("select n.solo_id, n.bi, n.pos_felt from notes n join beats b on b.solo_id=n.solo_id and b.bi=n.bi where b.beat_cell like '%*%'"):
        if pf is None:
            continue
        snapped[(sid, bi)].add(min(11, max(0, round(pf * 12))))

    def cell_of(sid, bi):
        c = cells.get((sid, bi))
        if c is None:
            return '-'
        if '*' in c:
            s = snapped.get((sid, bi))
            return tuple(sorted(s)) if s else '-'
        return (3, 9) if c == 'LB' else tuple(POS[x] for x in c.split())  # LB = 늦은 8분 짝 (4:{2,4})
    # 말(native)마다 박 범위
    trans = {b: collections.defaultdict(lambda: collections.defaultdict(collections.Counter)) for b in BANDS}
    first = {b: collections.defaultdict(collections.Counter) for b in BANDS}
    last = {b: collections.defaultdict(collections.Counter) for b in BANDS}
    q = ("select p.solo_id, n1.bi, n2.bi from phrases p join notes n1 on n1.solo_id=p.solo_id and n1.i=p.start_i "
         "join notes n2 on n2.solo_id=p.solo_id and n2.i=p.end_i where p.seg='native'")
    for sid, b0, b1 in db.execute(q):
        if sid not in band:
            continue
        B = band[sid]; P = perf[sid]
        seq = [cell_of(sid, bi) for bi in range(b0, b1 + 1)]
        if not seq or seq[0] == '-':
            continue
        first[B][P][seq[0]] += 1
        last[B][P][seq[-1]] += 1
        for x, y in zip(seq, seq[1:]):
            trans[B][group(x)][P][y] += 1

    def balanced(byperf, top=20, min_n=3):
        """연주자마다 고르게: 연주자 분포의 평균 (사건 min_n 넘는 연주자)"""
        acc = collections.Counter(); k = 0
        for p, c in byperf.items():
            n = sum(c.values())
            if n < min_n:
                continue
            k += 1
            for x, v in c.items():
                acc[x] += v / n
        if not k:
            return []
        items = acc.most_common(top)
        tot = sum(v for _, v in items)
        return [[list(x) if x != '-' else [], round(v / tot, 4)] for x, v in items]
    out = {'rhythm': {}, 'first': {}, 'last': {}, 'breath': {}}
    for B in BANDS:
        out['rhythm'][B] = {g: balanced(trans[B][g]) for g in trans[B]}
        out['first'][B] = balanced(first[B])
        out['last'][B] = balanced(last[B])
    # 숨: 말 길이 · 쉼(초), 연주자 가운데값
    for B in BANDS:
        L = collections.defaultdict(list); G = collections.defaultdict(list)
        for sid, ls, gs in db.execute("select solo_id, len_s, gap_before_s from phrases where seg='native'"):
            if band.get(sid) != B:
                continue
            L[perf[sid]].append(ls)
            if gs is not None:
                G[perf[sid]].append(gs)
        lm = [st.median(v) for v in L.values() if len(v) >= 10]
        gm = [st.median(v) for v in G.values() if len(v) >= 10]
        allL = sorted(x for v in L.values() for x in v); allG = sorted(x for v in G.values() for x in v)
        q_ = lambda xs, f: xs[int(f * (len(xs) - 1))]
        # 끝 음 시작 → 다음 말 첫 음 (초): 울림 길이와 상관없이 견줄 수 있는 쉼
        O = collections.defaultdict(list)
        qq = ("select p.solo_id, n1.onset_s, n0.onset_s from phrases p join phrases p0 on p0.solo_id=p.solo_id and p0.seg='native' and p0.phrase_id=p.phrase_id-1 "
              "join notes n1 on n1.solo_id=p.solo_id and n1.i=p.start_i join notes n0 on n0.solo_id=p.solo_id and n0.i=p0.end_i where p.seg='native'")
        for sid, a1, a0 in db.execute(qq):
            if band.get(sid) == B:
                O[perf[sid]].append(a1 - a0)
        om = [st.median(v) for v in O.values() if len(v) >= 10]
        allO = sorted(x for v in O.values() for x in v)
        out['breath'][B] = {'len_med': round(st.median(lm), 2), 'len_q10': round(q_(allL, .1), 2), 'len_q90': round(q_(allL, .9), 2),
                            'gap_med': round(st.median(gm), 2), 'gap_q10': round(q_(allG, .1), 2), 'gap_q90': round(q_(allG, .9), 2),
                            'ogap_med': round(st.median(om), 2), 'ogap_q10': round(q_(allO, .1), 2), 'ogap_q90': round(q_(allO, .9), 2), 'performers': len(lm)}
    # 착지 사이 길 사전 (2판): 사이 음 수 k(0 ~ 6) × 코드가 바뀌나(chg)마다 길(낱말 차례, 끝은 착지) · 연주자마다 고르게. 말 끝 길은 따로 (last)
    P = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    PL = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    for sid, key, nb, chg, last in db.execute("select solo_id, key, n_between, chg, last_in_phrase from units where seg='path' and n_between <= 6"):
        if sid not in band or key.startswith('long') or ' N' in (' ' + key):
            continue
        P[f'{nb}:{chg}'][perf[sid]][key] += 1
        if last:
            PL[str(nb)][perf[sid]][key] += 1
    def bal(byperf, top=40, min_n=5):
        acc = collections.Counter(); k = 0
        for p, c in byperf.items():
            n = sum(c.values())
            if n < min_n:
                continue
            k += 1
            for x, v in c.items():
                acc[x] += v / n
        items = acc.most_common(top)
        tot = sum(v for _, v in items) or 1
        return [[x.split(), round(v / tot, 4)] for x, v in items]
    out['paths'] = {k: bal(v) for k, v in P.items()}
    out['paths_last'] = {k: bal(v, min_n=3) for k, v in PL.items()}
    extras(db, perf, out)
    out['solos'] = len(perf)
    out['performers'] = len(set(perf.values()))
    return out


def pbal(byperf, min_n=20):
    """연주자마다 고르게: {연주자: Counter} → 연주자 분포의 평균 (몫, 합 1)"""
    acc = collections.Counter(); k = 0
    for c in byperf.values():
        n = sum(c.values())
        if n < min_n:
            continue
        k += 1
        for x, v in c.items():
            acc[x] += v / n
    tot = sum(acc.values()) or 1
    return {x: v / tot for x, v in acc.items()}


def extras(db, perf, out):
    """엔진이 쓰던 숫자(레시피 책에서 손으로 옮기던 것)를 묶음에서 뽑는다 (12-17 저녁)
    pct = 박 머리 음이 코드톤일 확률 (코드 종류마다) · landW = 박 머리 착지 도수 · endW = 말 끝 음 도수 · endPara = 문단 끝 말의 끝 음 ·
    color = 도미넌트 색 확률 (얼터드 음 몫에서) · encK = 둘러싸기 배율 · sparse = 성긴 말의 긴 음 당기기 · 텐션 · jump = 새 말 첫 음 옮김"""
    fam, root, job = {}, {}, {}
    for s, sp, f, r, j in db.execute('select solo_id, span_id, sfamily, sroot, chord_job from spans'):
        fam[(s, sp)], root[(s, sp)], job[(s, sp)] = f, r, j
    onct = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    land = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    alt = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    enc = collections.defaultdict(collections.Counter)
    notes = collections.defaultdict(list)
    for sid, i, sp, p, tc, pf, w, ap in db.execute('select solo_id, i, span_id, pitch, tone_class, pos_felt, word, approach from notes'):
        if sid not in perf:
            continue
        P = perf[sid]
        f, r = fam.get((sid, sp)), root.get((sid, sp))
        notes[sid].append((i, p, r, tc, pf))
        if ap is not None:
            enc[P]['enc' if ap == 'enclosure' else 'other'] += 1
        if f in (None, 'NC', 'none') or tc is None:
            continue
        if (pf or 0) < 0.05:
            onct[f][P]['ct' if tc == 'CT' else 'no'] += 1
            if w == 'L' and r is not None:
                land[f][P][(p - r) % 12] += 1
        j = job.get((sid, sp))
        if f == 'dom' and j in ('V→I', 'V→i', 'V→V'):
            alt[j][P]['alt' if tc == 'ALT' else 'no'] += 1
    out['pct'] = {f: round(pbal(v)['ct'], 3) for f, v in onct.items() if f in ('maj', 'min', 'dom', 'hdim', 'dim', 'sus', 'aug') and 'ct' in pbal(v)}  # 자료가 모자란 코드 종류는 비워 둔다 (엔진이 기본값)
    out['landW'] = {f: {str(k): round(100 * x, 1) for k, x in sorted(pbal(v).items(), key=lambda kv: -kv[1]) if x >= 0.03} for f, v in land.items() if f in ('maj', 'min', 'dom', 'hdim', 'dim', 'sus', 'aug') and pbal(v)}
    altp = {j: pbal(v).get('alt', 0) for j, v in alt.items()}
    # 친구에서 잰 비: V→I 얼터드 색 45% → 얼터드 음 21% (0.47배) · V→i 단조 색 늘 → 25% · 사슬 35% → 0.47배
    out['color'] = {'major': round(min(0.9, altp.get('V→I', 0.2) / 0.47), 3), 'chain': round(min(0.9, altp.get('V→V', 0.16) / 0.47), 3),
                    'minor': round(min(1.0, altp.get('V→i', 0.28) / 0.25), 3), 'minor9': 0.35, 'alt': {k: round(v, 3) for k, v in altp.items()}}
    e = pbal(enc)
    out['encK'] = round(1.6 * e.get('enc', 0.097) / 0.082, 3)  # 친구: 1.6배일 때 둘러싸기 8.2%
    out['encRate'] = round(e.get('enc', 0), 3)
    # 말 끝 음 · 문단 끝 말 · 성긴 말 · 새 말 첫 음
    endc = collections.defaultdict(collections.Counter); parac = collections.defaultdict(collections.Counter)
    jumps = collections.defaultdict(collections.Counter); upc = collections.defaultdict(collections.Counter)
    sp_ct = collections.defaultdict(collections.Counter); sp_on = collections.defaultdict(collections.Counter)
    idx = {sid: {n[0]: n for n in ns} for sid, ns in notes.items()}
    edges = [(0, 0), (1, 2), (3, 4), (5, 7), (8, 12), (13, 16)]
    for sid, si, ei, n, lb, role, j in db.execute("select solo_id, start_i, end_i, n_notes, len_b, para_role, start_jump from phrases where seg='native'"):
        if sid not in perf:
            continue
        P = perf[sid]
        z = idx[sid].get(ei)
        if z and z[2] is not None:
            endc[P][(z[1] - z[2]) % 12] += 1
            if role in ('last', 'only'):
                parac[P][(z[1] - z[2]) % 12] += 1
        if j is not None:
            a = abs(j)
            jumps[P][next(k for k, (lo, hi) in enumerate(edges) if a <= hi or k == len(edges) - 1)] += 1
            if j:
                upc[P]['up' if j > 0 else 'down'] += 1
        if n and lb and n >= 2 and n / max(0.5, lb) < 1.0:
            for k in range(si, ei + 1):
                x = idx[sid].get(k)
                if x and x[3] is not None:
                    sp_ct[P]['ct' if x[3] == 'CT' else 'no'] += 1
                    sp_on[P]['on' if (x[4] or 0) < 0.05 else 'off'] += 1
    W = lambda c: {str(k): round(100 * x, 1) for k, x in sorted(pbal(c, 10).items(), key=lambda kv: -kv[1]) if x >= 0.015}
    out['endW'] = W(endc)
    out['endPara'] = W(parac)
    jb = pbal(jumps, 10)
    out['jump'] = [[lo, hi, round(jb.get(k, 0), 3)] for k, (lo, hi) in enumerate(edges)]
    out['jumpUp'] = round(pbal(upc, 10).get('up', 0.5), 3)
    ct_s, on_s = pbal(sp_ct, 5).get('ct', 0.52), pbal(sp_on, 5).get('on', 0.47)
    # 친구에서 잰 비: 텐션 0.6 → 성긴 말 코드톤 65 → 59.5% · 당기기 0.4 → 박 머리 58 → 49%
    out['sparse'] = {'ct': round(ct_s, 3), 'on': round(on_s, 3), 'ten': round(max(0.0, min(0.9, 0.6 * (0.65 - ct_s) / 0.055)), 3), 'push': round(max(0.0, min(0.8, 0.4 * (0.58 - on_s) / 0.09)), 3)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', default='00 STUDY/lines.db')
    ap.add_argument('--groups', default='swingcool,all')
    a = ap.parse_args()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from groups import solos_of
    db = sqlite3.connect('file:' + a.db + '?mode=ro', uri=True)
    names = a.groups.split(',')
    res = {}
    for g in names:
        G, cut = solos_of(db, g)
        res[g] = tables(db, G)
        res[g]['group'] = g
        if cut:
            res[g]['cut'] = [round(cut[0], 3), round(cut[1], 3)]
        print(g, '솔로', res[g]['solos'], '· 연주자', res[g]['performers'], '· pct', res[g]['pct'], '· color', {k: v for k, v in res[g]['color'].items() if k != 'alt'}, '· encK', res[g]['encK'], '· sparse', res[g]['sparse'], '· jump', res[g]['jump'], res[g]['jumpUp'])
        print('   endW', res[g]['endW'])
    out = res[names[0]]
    out['groups'] = {g: res[g] for g in names[1:]}
    js = ('/* 새 잼 파트너 \'코드톤 친구\'의 표: tools/lines/friend_tables.py가 실제 연주(Weimar, 00 STUDY/lines.db)에서 뽑는다 (손으로 고치지 않음).\n'
          ' * 맨 위 = 기본 묶음 (swingcool = 스윙 · 쿨, tools/lines/groups.py) · groups = 다른 묶음 (all = 나누지 않은 전체).\n'
          ' * rhythm[띠][앞 박 묶음] = [[박 안 음 자리(12칸), 몫] …] · first · last = 말 첫 박 · 끝 박 무늬 · breath[띠] = 말 길이 · 쉼(초) · paths = 착지 사이 길 ·\n'
          ' * pct · landW · endW · endPara · color · encK · sparse · jump = 엔진이 쓰는 숫자 (extras). 연주자마다 고르게 센 값 */\n'
          '(function (root) {\n  root.TT = root.TT || {};\n  root.TT.friendData = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
    open('js/frienddata.js', 'w', encoding='utf-8', newline='\r\n').write(js)
    print('js/frienddata.js', len(js), 'bytes')


if __name__ == '__main__':
    main()
