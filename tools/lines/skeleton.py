"""뼈대 공부 (12-17 밤, docs/lines.md '뼈대'): 실제 솔로에서 꾸밈을 걷어 낸 뼈대 음 줄을 뽑고, 그 줄이 어떻게 움직이는지 센다.
  python -I -X utf8 tools/lines/skeleton.py [--db "00 STUDY/lines.db"] [--app "00 STUDY/friend.db"] [--rules ABC] [--js]
사용자 (12-17): "뼈대조차도 학습을 했으면 좋겠어 / 우리가 엔진1에서는 가이드톤 고려하고 타겟음이 막 코드톤인 경우도 있고 이렇게 저렇게 고려해봤는데 / 결국은 또 중구난방이됐어"
- 단위 = 말 안의 반 마디 (1 · 2박 / 3 · 4박). 반 마디마다 음 하나를 뼈대로 고른다. 엔진 1처럼 '3 · 7도로 가라'를 정해 두지 않고, 뽑힌 줄이 실제로 어떻게 움직이는지를 센다.
- 뽑는 법 셋 (정답을 미리 두지 않고 견준다: 뽑는 법을 바꿔도 같은 줄기가 나오면 그 줄기는 진짜다)
  A '박 위 코드톤': 반 마디에서 박 위 코드톤 첫 음 (없으면 첫 음)
  B '긴 음': 다음 음까지 가장 오래 버틴 음
  C '버팀 점수': 박 자리 + 버틴 길이 + 코드톤 + 말 끝
- 셀 것: 뼈대 음끼리 걸음 · 방향이 이어지나 · 코드가 바뀔 때 도수 → 도수 · 말의 뼈대 모양 · 말과 말 사이 · 되풀이(동기) · 연주자마다 한결같은가
--js: 친구 엔진이 읽는 뼈대 표를 js/skeldata.js로 (손으로 고치지 않음)
"""
import sys, os, json, sqlite3, collections, statistics as st, argparse, random

BANDS = ['slow', 'medium', 'medium-up', 'fast', 'up']
FAM = {'maj': 'maj', 'min': 'min', 'dom': 'dom', 'hdim': 'hdim', 'dim': 'dim', 'sus': 'dom', 'aug': 'maj', 'alt': 'dom'}


def load(db, real):
    c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
    solos = {}
    for sid, perf, band, feel, era in c.execute('select solo_id, performer, tempo_band5, feel, era from solos'):
        if real and (era == 'free' or feel != 'SWING'):
            continue
        solos[sid] = {'perf': perf, 'band': band}
    spans = {}
    for sid, spid, root, fam in c.execute('select solo_id, span_id, sroot, sfamily from spans'):
        spans[(sid, spid)] = (root, fam)
    notes = collections.defaultdict(list)
    q = 'select solo_id, i, t, bar, beat, pos_felt, ioi_b, pitch, phrase_id, span_id, tone_class from notes order by solo_id, i'
    for sid, i, t, bar, beat, pf, ioi, p, ph, spid, tc in c.execute(q):
        if sid not in solos or ph is None or bar is None or beat is None:
            continue
        r, fam = spans.get((sid, spid), (None, None))
        notes[(sid, ph)].append({'i': i, 't': t, 'bar': bar, 'beat': beat, 'pf': pf or 0.0, 'ioi': min(2.0, ioi) if ioi is not None else 2.0, 'p': p, 'span': spid, 'root': r, 'fam': fam, 'ct': tc == 'CT'})
    return solos, notes


def metric(n):
    if n['pf'] < 0.05:
        return {1: 3.0, 3: 2.5}.get(n['beat'], 2.0)
    return 1.0 if 0.45 <= n['pf'] <= 0.72 else 0.5


def pick(unit, rule, is_last):
    if rule == 'A':
        for n in unit:
            if n['pf'] < 0.05 and n['ct']:
                return n
        return unit[0]
    if rule == 'B':
        return max(unit, key=lambda n: (n['ioi'], -n['t']))
    return max(unit, key=lambda n: (metric(n) + 1.5 * n['ioi'] + (1.5 if n['ct'] else 0) + (1.0 if n is is_last else 0), -n['t']))


def skeleton(notes, rule):
    """말마다 뼈대 음 줄 [(음, 코드 근음, 종류, 코드 덩어리, 마디, 반, 박 자리)]"""
    out = {}
    for key, ns in notes.items():
        units = collections.OrderedDict()
        for n in ns:
            units.setdefault((n['bar'], 0 if n['beat'] <= 2 else 1), []).append(n)
        last = ns[-1]
        out[key] = [dict(pick(u, rule, last), unit=k) for k, u in units.items()]
    return out


def bucket(d):
    a = abs(d)
    return '0' if a == 0 else '1' if a == 1 else '2' if a == 2 else '3-4' if a <= 4 else '5-7' if a <= 7 else '8+'


def pct(cnt, keys=None):
    tot = sum(cnt.values()) or 1
    keys = keys or [k for k, _ in cnt.most_common()]
    return {k: round(100 * cnt[k] / tot, 1) for k in keys}


DEG = {0: '1', 1: 'b9', 2: '9', 3: 'b3', 4: '3', 5: '11', 6: '#11', 7: '5', 8: 'b13', 9: '13', 10: 'b7', 11: '7'}


def stats(solos, sk):
    S = {}
    iv = collections.Counter(); signed = []
    same = [0, 0]
    chg = collections.Counter(); chg_iv = collections.Counter(); chg_new = collections.Counter(); chg5_pairs = collections.Counter()
    drift = collections.Counter(); peakq = collections.Counter(); rng_ = []
    p2p = collections.Counter(); p2p_signed = []
    motif = [0, 0]; motif_x = [0, 0]
    byperf = collections.defaultdict(lambda: {'step': [0, 0], 'same': [0, 0]})
    keys = sorted(sk)
    prev_key = None
    for key in keys:
        line = sk[key]
        sid = key[0]
        perf = solos[sid]['perf']
        ps = [n['p'] for n in line]
        for a, b in zip(line, line[1:]):
            d = b['p'] - a['p']
            iv[bucket(d)] += 1; signed.append(d)
            byperf[perf]['step'][0] += abs(d) <= 2; byperf[perf]['step'][1] += 1
            if a['span'] != b['span'] and a['root'] is not None and b['root'] is not None:
                mot = (b['root'] - a['root']) % 12
                chg_iv[bucket(d)] += 1
                deg_new = DEG[(b['p'] - b['root']) % 12]
                chg_new[deg_new] += 1
                if mot == 5:
                    chg5_pairs[DEG[(a['p'] - a['root']) % 12] + '→' + deg_new] += 1
                chg[mot] += 1
        for a, b, c in zip(line, line[1:], line[2:]):
            d1, d2 = b['p'] - a['p'], c['p'] - b['p']
            if d1 and d2:
                same[0] += (d1 > 0) == (d2 > 0); same[1] += 1
                byperf[perf]['same'][0] += (d1 > 0) == (d2 > 0); byperf[perf]['same'][1] += 1
        if len(ps) >= 4:
            dd = ps[-1] - ps[0]
            drift['lower' if dd < -2 else 'higher' if dd > 2 else 'same'] += 1
            peakq[min(4, int(5 * ps.index(max(ps)) / (len(ps) - 1)))] += 1
            rng_.append(max(ps) - min(ps))
        if prev_key and prev_key[0] == sid and sk[prev_key]:
            pl = sk[prev_key]
            d = line[0]['p'] - pl[-1]['p']
            p2p[bucket(d)] += 1; p2p_signed.append(d)
            if len(pl) >= 4 and len(line) >= 4:
                s1 = [(pl[j + 1]['p'] > pl[j]['p']) - (pl[j + 1]['p'] < pl[j]['p']) for j in range(3)]
                s2 = [(line[j + 1]['p'] > line[j]['p']) - (line[j + 1]['p'] < line[j]['p']) for j in range(3)]
                motif[0] += s1 == s2; motif[1] += 1
                e1 = [pl[j + 1]['p'] - pl[j]['p'] for j in range(3)]
                e2 = [line[j + 1]['p'] - line[j]['p'] for j in range(3)]
                motif_x[0] += e1 == e2; motif_x[1] += 1
        prev_key = key
    S['skeleton_notes'] = sum(len(v) for v in sk.values())
    S['iv'] = pct(iv, ['0', '1', '2', '3-4', '5-7', '8+'])
    S['iv_median'] = st.median(signed) if signed else None
    S['same_dir'] = round(100 * same[0] / max(1, same[1]), 1)
    S['change_iv'] = pct(chg_iv, ['0', '1', '2', '3-4', '5-7', '8+'])
    S['change_new_degree'] = pct(chg_new, ['1', '3', 'b3', '5', 'b7', '7', '9', '13', '11', 'b9', 'b13', '#11'])
    S['change5_top'] = [(k, round(100 * v / max(1, sum(chg5_pairs.values())), 1)) for k, v in chg5_pairs.most_common(10)]
    S['drift'] = pct(drift, ['lower', 'same', 'higher'])
    S['peak_q'] = pct(peakq, [0, 1, 2, 3, 4])
    S['range_med'] = st.median(rng_) if rng_ else None
    S['p2p'] = pct(p2p, ['0', '1', '2', '3-4', '5-7', '8+'])
    S['p2p_median'] = st.median(p2p_signed) if p2p_signed else None
    S['motif_sign'] = round(100 * motif[0] / max(1, motif[1]), 1)
    S['motif_exact'] = round(100 * motif_x[0] / max(1, motif_x[1]), 1)
    # 연주자마다: 걸음(≤2반음) 몫 · 같은 방향 몫의 가운데 · 사분위 (한결같은가)
    stp = [v['step'][0] / v['step'][1] for v in byperf.values() if v['step'][1] >= 40]
    sme = [v['same'][0] / v['same'][1] for v in byperf.values() if v['same'][1] >= 40]
    q = lambda xs: [round(100 * x, 1) for x in (sorted(xs)[len(xs) // 4], st.median(xs), sorted(xs)[3 * len(xs) // 4])] if xs else None
    S['perf_step_q'] = q(stp); S['perf_same_q'] = q(sme); S['performers'] = len(stp)
    return S


def motif_chance(sk, solos, seed=1):
    """되풀이가 우연보다 많은가: 같은 솔로 안 말을 섞어 짝지은 것과 견준다"""
    rnd = random.Random(seed)
    by = collections.defaultdict(list)
    for k in sorted(sk):
        if len(sk[k]) >= 4:
            by[k[0]].append(sk[k])
    hit = tot = 0
    for lines in by.values():
        if len(lines) < 3:
            continue
        sh = lines[:]
        rnd.shuffle(sh)
        for a, b in zip(sh, sh[1:]):
            s1 = [(a[j + 1]['p'] > a[j]['p']) - (a[j + 1]['p'] < a[j]['p']) for j in range(3)]
            s2 = [(b[j + 1]['p'] > b[j]['p']) - (b[j + 1]['p'] < b[j]['p']) for j in range(3)]
            hit += s1 == s2; tot += 1
    return round(100 * hit / max(1, tot), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', default='00 STUDY/lines.db')
    ap.add_argument('--app', default=None)
    ap.add_argument('--rules', default='ABC')
    a = ap.parse_args()
    solos, notes = load(a.db, True)
    print(f'실제: 솔로 {len(solos)} · 말 {len(notes)}')
    res = {}
    for r in a.rules:
        sk = skeleton(notes, r)
        res['real ' + r] = stats(solos, sk)
        res['real ' + r]['motif_chance'] = motif_chance(sk, solos)
    if a.app:
        s2, n2 = load(a.app, False)
        print(f'앱: 솔로 {len(s2)} · 말 {len(n2)}')
        for r in a.rules:
            sk = skeleton(n2, r)
            res['app ' + r] = stats(s2, sk)
            res['app ' + r]['motif_chance'] = motif_chance(sk, s2)
    keys = list(next(iter(res.values())).keys())
    for k in keys:
        print(f'\n## {k}')
        for name, S in res.items():
            print(f'  {name:8s} {S[k]}')


if __name__ == '__main__':
    main()
