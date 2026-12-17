"""새 잼 파트너 '코드톤 친구'(js/friend.js)가 읽는 표를 실제 연주(00 STUDY/lines.db)에서 뽑는다 → js/frienddata.js (손으로 고치지 않음).
  python -I -X utf8 tools/lines/friend_tables.py [--db "00 STUDY/lines.db"]
- 리듬 사슬: 빠르기 띠(band5)마다 P(박 무늬 | 앞 박 묶음), 말 첫 박 · 끝 박 무늬. 박 무늬 = 한 박 안 음 자리(12칸: 1=0 · e=3 · t2=4 · &=6 · t3=8 · a=9), '-' = 말 안 빈 박.
  칸 밖 자리('*') · 늦은 8분 짝(LB)이 든 박은 뺀다. 연주자마다 무게를 고르게 (한 연주자의 몫이 너무 크지 않게).
- 숨: 빠르기 띠마다 말 길이 · 쉼(초)의 연주자 가운데값 · 10 · 90%.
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', default='00 STUDY/lines.db')
    a = ap.parse_args()
    db = sqlite3.connect('file:' + a.db + '?mode=ro', uri=True)
    band = {}; perf = {}
    for sid, b, p, era in db.execute('select solo_id, tempo_band5, performer, era from solos'):
        if era != 'free' and b:
            band[sid], perf[sid] = b, p
    cells = {}
    for sid, bi, cell in db.execute("select solo_id, bi, beat_cell from beats"):
        cells[(sid, bi)] = cell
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
        seq = []
        ok = True
        for bi in range(b0, b1 + 1):
            c = cells.get((sid, bi))
            if c is None:
                seq.append('-'); continue
            if '*' in c:
                ok = False; break
            seq.append((3, 9) if c == 'LB' else tuple(POS[x] for x in c.split()))  # LB = 늦은 8분 짝 (4:{2,4})
        if not ok or not seq or seq[0] == '-':
            continue
        first[B][P][seq[0]] += 1
        last[B][P][seq[-1]] += 1
        prev = '<'
        for c in seq[1:]:
            trans[B][prev][P][c] += 1
            prev = group(c)
        # prev of second beat is group of first
    # 고쳐: 첫 박 다음 전이도 세기 (위 루프는 seq[1:]만 앞 묶음 '<'로 시작) → 다시 센다
    trans = {b: collections.defaultdict(lambda: collections.defaultdict(collections.Counter)) for b in BANDS}
    for sid, b0, b1 in db.execute(q):
        if sid not in band:
            continue
        B = band[sid]; P = perf[sid]
        seq = []
        ok = True
        for bi in range(b0, b1 + 1):
            c = cells.get((sid, bi))
            if c is None:
                seq.append('-'); continue
            if '*' in c:
                ok = False; break
            seq.append((3, 9) if c == 'LB' else tuple(POS[x] for x in c.split()))
        if not ok or len(seq) < 2 or seq[0] == '-':
            continue
        for x, y in zip(seq, seq[1:]):
            trans[B][group(x)][P][y] += 1

    def balanced(byperf, top=14, min_n=3):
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
    js = ('/* 새 잼 파트너 \'코드톤 친구\'의 표: tools/lines/friend_tables.py가 실제 연주(Weimar, 00 STUDY/lines.db)에서 뽑는다 (손으로 고치지 않음).\n'
          ' * rhythm[띠][앞 박 묶음] = [[박 안 음 자리(12칸), 몫] …] · first · last = 말 첫 박 · 끝 박 무늬 · breath[띠] = 말 길이 · 쉼(초). 연주자마다 고르게 센 값 */\n'
          '(function (root) {\n  root.TT = root.TT || {};\n  root.TT.friendData = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
    open('js/frienddata.js', 'w', encoding='utf-8', newline='\r\n').write(js)
    print('js/frienddata.js', len(js), 'bytes')
    for B in BANDS:
        print(B, out['breath'][B], 'first', out['first'][B][:3], 'E→', out['rhythm'][B].get('E', [])[:4])


if __name__ == '__main__':
    main()
