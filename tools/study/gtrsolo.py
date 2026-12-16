"""기타 솔로 ↔ 관악기 솔로 ↔ 잼 파트너 (공부 23차, docs/study.md): 밴드 편곡 MIDI의 솔로 트랙을 악기 갈래마다 같은 잣대로.
  python -I -X utf8 tools/study/gtrsolo.py "<MIDI 폴더>" <catalog.json> [앱.json(perfdump) …]
- 솔로 트랙: catalog의 solo 이름 (기타 · 관악기(brass · reed) · 건반). 겹친 음(더블 스톱 · 화음)은 몫만 세고 가락은 가장 높은 음으로.
- 말: 한 박 넘게 쉬거나 두 박 넘게 벌어지면 끊는다 (solocmp.py와 같게). 코드는 솔로 · 멜로디 · 베이스를 뺀 악기로 (chords.infer).
- 박 쪼개기: 박 안 자리를 12칸으로. 8분(0 · 6 · 7 · 8 가운데 둘까지) · 셋잇단(0 4 8) · 셋잇단 조각(4가 든 셋잇단 자리) · 16분(3 · 9가 든 것) · 그 밖.
- 곡의 음은 옮기지 않는다 (숫자만).
"""
import sys, os, json, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
GROUP = {'guitar': '기타', 'brass': '관악기', 'reed': '관악기', 'piano': '건반', 'organ': '건반', 'chrom': '건반'}
def subk(qs):
    s = set(qs)
    if s <= {0, 6, 7, 8} and len(s) <= 2: return 'E'
    if s == {0, 4, 8}: return 'T'
    if s <= {0, 4, 8}: return 't'
    if s <= {0, 3, 6, 9}: return 'S'
    return 'F'
def rhythm_metrics(phrases):
    C = collections.Counter(); IV = collections.Counter(); dens = []; plen = []; pitches = []
    for ph in phrases:
        by = collections.defaultdict(list)
        for x in ph:
            b = int(x['t'] + 1e-6); by[b].append(round((x['t'] - b) * 12) % 12); pitches.append(x['p'])
        for qs in by.values(): C[subk(qs)] += 1
        span = max(0.5, ph[-1]['t'] - ph[0]['t']); dens.append(len(ph) / span); plen.append(len(ph))
        for a, b in zip(ph, ph[1:]):
            d = abs(b['p'] - a['p'])
            IV['0' if d == 0 else '1-2' if d <= 2 else '3-4' if d <= 4 else '5,7' if d in (5, 7) else '6' if d == 6 else '8-11' if d <= 11 else '12' if d == 12 else '13+'] += 1
    nb = sum(C.values()) or 1; ni = sum(IV.values()) or 1
    q = sorted(pitches)
    return dict(beats=nb, sub={k: round(100 * C[k] / nb, 1) for k in 'ETtSF'}, iv={k: round(100 * IV[k] / ni, 1) for k in ('0', '1-2', '3-4', '5,7', '6', '8-11', '12', '13+')},
                dens=round(st.median(dens), 2) if dens else None, plen=st.median(plen) if plen else None,
                rng=(q[len(q) // 20], q[len(q) // 2], q[-len(q) // 20 - 1]) if q else None)
def real(folder, catalog):
    from roles import roles; from chords import infer, Q; from solometrics import metrics
    cat = json.load(open(catalog, encoding='utf-8'))
    out = collections.defaultdict(list)
    for s in cat:
        if not s.get('solo'): continue
        try: r = roles(os.path.join(folder, s['f']))
        except Exception: continue
        N = r['m']['notes']; BAR = r['BAR']; div = r['div']; nb = max(x['t'] for x in N) // BAR + 1
        for name in s['solo']:
            trk = [i for i in r['all'] if i['name'].strip() == name.strip()]
            if not trk: continue
            solo = max(trk, key=lambda i: i['n'])
            g = GROUP.get(solo['fam'])
            if not g or solo['n'] < 60: continue
            skip = {solo['k']} | ({r['melody']['k']} if r['melody'] else set()) | {x['k'] for x in r['solo']}
            bg = [x for x in N if x['ch'] != 9 and (x['tr'], x['ch']) not in skip]
            bass = r['bass']['notes'] if r['bass'] else []
            ch = infer(bg, bass, BAR, div, nb)
            def chord_at(t, ch=ch):
                i = int(t / 2)
                return (ch[i][0], Q[ch[i][1]]) if 0 <= i < len(ch) and ch[i] else None
            changes = [i * 2 for i in range(1, len(ch)) if ch[i] and ch[i - 1] and ch[i] != ch[i - 1]]
            ns = sorted([dict(t=x['t'] / div, d=x['dur'] / div, p=x['p']) for x in solo['notes']], key=lambda x: x['t'])
            groups = collections.defaultdict(list)
            for x in ns: groups[round(x['t'] * 48)].append(x)
            poly = sum(1 for v in groups.values() if len(v) >= 2) / max(1, len(groups))
            mel = sorted([max(v, key=lambda y: y['p']) for v in groups.values()], key=lambda x: x['t'])
            ph = [[mel[0]]]
            for a, b in zip(mel, mel[1:]):
                if b['t'] - (a['t'] + a['d']) >= 1.0 or b['t'] - a['t'] >= 2: ph.append([b])
                else: ph[-1].append(b)
            s0, s1 = mel[0]['t'], mel[-1]['t']
            m = metrics(ph, chord_at, [c for c in changes if s0 <= c <= s1])
            out[g].append(dict(name=s['f'], track=name, bpm=s.get('bpm'), style=s.get('style'), poly=round(100 * poly, 1), rh=rhythm_metrics(ph), m=m))
    return out
def app(f):
    from solometrics import metrics
    J = json.load(open(f, encoding='utf-8'))
    by = collections.defaultdict(list)
    for p in J: by[(p['song'], p['seed'])].append(p)
    res = []
    for k, L in by.items():
        L.sort(key=lambda p: p['notes'][0]['t'])
        ph = [[dict(t=x['t'], d=x['d'], p=x['p'], ch=x.get('ch')) for x in p['notes']] for p in L]
        idx = {}
        for P0 in ph:
            for x in P0:
                if x['ch']: idx[int(x['t'] / 2)] = (x['ch']['r'], tuple(x['ch']['iv']))
        chord_at = lambda t: idx.get(int(t / 2))
        ks = sorted(idx); changes = [i * 2 for i in ks if i - 1 in idx and idx[i] != idx[i - 1]]
        res.append(dict(name=str(k), bpm=L[0]['bpm'], poly=0.0, rh=rhythm_metrics(ph), m=metrics(ph, chord_at, changes)))
    return res
def summary(label, L):
    if not L: return
    avg = lambda f: round(st.mean(f(x) for x in L if f(x) is not None), 1)
    sub = {k: avg(lambda x, k=k: x['rh']['sub'][k]) for k in 'ETtSF'}
    iv = {k: avg(lambda x, k=k: x['rh']['iv'][k]) for k in ('0', '1-2', '3-4', '5,7', '6', '8-11', '12', '13+')}
    rng = [round(st.median(x['rh']['rng'][i] for x in L if x['rh']['rng'])) for i in range(3)]
    mk = lambda key: avg(lambda x: x['m'].get(key))
    print(f'[{label}] 솔로 {len(L)} · 빠르기 가운데 {st.median(x["bpm"] or 0 for x in L):.0f} · 겹친 음 {avg(lambda x: x["poly"])}%')
    print(f'  박: 8분 {sub["E"]} · 셋잇단 {sub["T"]} · 셋잇단 조각 {sub["t"]} · 16분 {sub["S"]} · 그 밖 {sub["F"]} | 박마다 음 {avg(lambda x: x["rh"]["dens"])} · 말 하나 음 {avg(lambda x: x["rh"]["plen"])}')
    print(f'  걸음: 같은 음 {iv["0"]} · 1 ~ 2 {iv["1-2"]} · 3도 {iv["3-4"]} · 4 · 5도 {iv["5,7"]} · 트라이톤 {iv["6"]} · 6 ~ 7도 {iv["8-11"]} · 옥타브 {iv["12"]} · 넘게 {iv["13+"]} | 음역 5% · 가운데 · 95% {rng}')
    keys = [k for k in L[0]['m'].keys()][:9]
    print('  ' + ' · '.join(f'{k} {mk(k)}' for k in keys))
if __name__ == '__main__':
    R = real(sys.argv[1], sys.argv[2])
    for g in ('기타', '관악기', '건반'):
        summary('실제 ' + g, R.get(g, []))
    for f in sys.argv[3:]: summary('앱 ' + os.path.basename(f), app(f))
    json.dump({g: [dict(name=x['name'], track=x['track'], bpm=x['bpm'], style=x['style']) for x in L] for g, L in R.items()}, open(os.path.join(os.environ.get('TMPOUT', '.'), 'gtrsolo-list.json'), 'w', encoding='utf-8'), ensure_ascii=False)
