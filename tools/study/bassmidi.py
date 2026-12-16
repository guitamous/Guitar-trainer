"""워킹 베이스 공부 (9차 = 스윙 마스터 ④, docs/study.md): 밴드 편곡 MIDI의 베이스 트랙 ↔ 앱 베이스(js/band.js)를 같은 자로 잰다.
  python -I -X utf8 tools/study/bassmidi.py real "<MIDI 폴더>" <catalog.json> <장르> <곡들.json>   # 실제: 곡마다 숫자 + 반 마디 코드열(앱으로 다시 치게)
  node tools/study/bassdump.js <곡들.json> <앱.json>                                            # 같은 코드열 위에서 앱 베이스
  python -I -X utf8 tools/study/bassmidi.py app <앱.json>                                         # 같은 숫자를 앱에서
- 코드는 베이스를 빼고 컴핑 · 화음 악기로만 읽는다 (베이스로 읽으면 '1박이 근음'을 재는 데 순환이 생긴다). 근음이 둘로 갈리는 반 마디(C6 = Am7 …)는 뺀다.
- 곡의 음은 옮기지 않는다 (곡들.json에는 반 마디 코드 이름과 빠르기만, 저장소에 안 올림: 임시 폴더).
"""
import sys, os, json, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roles import roles

Q = {'maj7': (0, 4, 7, 11), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'm7b5': (0, 3, 6, 10), 'dim7': (0, 3, 6, 9), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), 'mM7': (0, 3, 7, 11), '7sus': (0, 5, 7, 10)}
SCALE = {'maj7': (0, 2, 4, 5, 7, 9, 11), '6': (0, 2, 4, 5, 7, 9, 11), '7': (0, 2, 4, 5, 7, 9, 10), '7sus': (0, 2, 4, 5, 7, 9, 10), 'm7': (0, 2, 3, 5, 7, 9, 10), 'm6': (0, 2, 3, 5, 7, 9, 10),
         'mM7': (0, 2, 3, 5, 7, 9, 11), 'm7b5': (0, 1, 3, 5, 6, 8, 10), 'dim7': (0, 2, 3, 5, 6, 8, 9, 11)}

def infer2(bg, BAR, div, nb):
    """반 마디마다 (근음, 갈래) — 베이스 없이. 다른 근음의 둘째 후보와 점수 차가 작으면 None (C6 = Am7처럼 갈리는 곳)"""
    step = BAR // 2
    out = []
    for i in range(nb * 2):
        lo = i * step; hi = lo + step
        w = collections.Counter()
        for x in bg:
            a = max(lo, x['t']); b = min(hi, x['t'] + x['dur'])
            if b > a: w[x['p'] % 12] += (b - a) / step
        tot = sum(w.values())
        if tot < 0.6: out.append(None); continue
        cand = []
        for r in range(12):
            for q, iv in Q.items():
                s = sum(w[(r + k) % 12] for k in iv) / tot - 0.6 * sum(v for pc, v in w.items() if (pc - r) % 12 not in iv and (pc - r) % 12 not in (2, 9, 5)) / tot
                if q in ('6', 'm6', 'mM7', '7sus', 'dim7'): s -= 0.05
                cand.append((s, r, q))
        cand.sort(reverse=True)
        best = cand[0]
        other = next((c for c in cand if c[1] != best[1]), None)
        out.append((best[1], best[2]) if other is None or best[0] - other[0] >= 0.08 else None)
    return out

def real(folder, catalog, genre, save):
    cat = json.load(open(catalog, encoding='utf-8'))
    songs = []
    for e in cat:
        if e.get('style') != genre or not (e.get('drums') and e.get('bass') and e.get('comp')): continue
        try: r = roles(os.path.join(folder, e['f']))
        except Exception: continue
        m = r['m']; div = r['div']; BAR = r['BAR']
        if any((n, d) != (4, 4) for _, n, d in m['ts']) or not r['bass']: continue
        bass = r['bass']['notes']
        skip = {id(r['bass'])} | ({id(r['melody'])} if r['melody'] else set()) | {id(s) for s in r['solo']}
        bg = [x for i in r['all'] if id(i) not in skip and i['mean'] >= 45 for x in i['notes']]
        nb = int(max(x['t'] + x['dur'] for x in bass) // BAR) + 1
        halves = infer2(bg, BAR, div, nb)
        tol = div * 0.18
        ev = []  # (박, 음, 세기, 길이(박))
        for x in bass:
            b = x['t'] / div
            ev.append((round(b) if abs(x['t'] - round(b) * div) <= tol else round(b * 6) / 6, x['p'], x['v'], x['dur'] / div))
        bpm = m['tempos'][0][1] if m['tempos'] else 120
        songs.append(dict(name=e['f'], bpm=round(bpm), halves=[list(h) if h else None for h in halves], ev=ev))
    json.dump(songs, open(save, 'w', encoding='utf-8'))
    print('곡', len(songs), '→', save)
    return songs

def measure(songs, label):
    C = collections.Counter
    b1 = {'change': C(), 'same': C()}; b3one = C(); b3two = C(); appr = C(); steps = C(); dirs = C(); mono = C(); kinds = C()
    rng_ = []; skip = C(); skipAt = C(); skipRel = C(); ghost = 0; walkBars = 0; twoBars = 0; otherBars = 0; legato = []; rep = 0; nstep = 0
    perSong = []
    def deg(p, ch):
        r, q = ch; d = (p - r) % 12; iv = Q[q]
        if d == 0: return 'R'
        if d in (3, 4) and d in iv: return '3'
        if d in (6, 7, 8) and d in iv: return '5'
        if d in iv: return '7'
        return 'scale' if d in SCALE[q] else 'chrom'
    for s in songs:
        H = [tuple(h) if h else None for h in s['halves']]
        beats = collections.defaultdict(list); offs = collections.defaultdict(list)
        vels = [v for _, _, v, _ in s['ev']]
        vmed = st.median(vels) if vels else 100
        for b, p, v, d in s['ev']:
            if float(b).is_integer(): beats[int(b)].append((p, v, d))
            else: offs[int(b // 4)].append((b, p, v, d))
        nb = len(H) // 2
        sw = 0
        prevBeat = None
        for bar in range(nb):
            on = [beats.get(bar * 4 + k) for k in range(4)]
            if all(on):
                kind = 'walk'
            elif on[0] and on[2] and not on[1] and not on[3]:
                kind = 'two'
            else:
                kind = 'other'
            kinds[kind] += 1
            if kind != 'walk': prevBeat = None; continue
            walkBars += 1; sw += 1
            ps = [min(x, key=lambda y: -y[1])[0] for x in on]  # 한 박에 둘이면 센 것
            for x in on: legato.append(min(1.5, max(y[2] for y in x)))
            rng_.extend(ps)
            c1 = H[bar * 2]; c2 = H[bar * 2 + 1]; c0 = H[bar * 2 - 1] if bar else None
            if c1:
                ch = 'change' if (c0 and c0[0] != c1[0]) else 'same' if c0 and c0 == c1 else None
                if ch: b1[ch][deg(ps[0], c1)] += 1
                if ch == 'change' and prevBeat is not None and (ps[0] - c1[0]) % 12 == 0:
                    a = (prevBeat - c1[0]) % 12
                    appr[{7: '5도에서', 11: '반음 아래', 1: '반음 위', 2: '온음 위', 10: '온음 아래', 5: '4도에서', 0: '같은 음'}.get(a, '그 밖')] += 1
            if c1 and c2 and c1 == c2: b3one[deg(ps[2], c1)] += 1
            if c1 and c2 and c1[0] != c2[0]:
                b3two[deg(ps[2], c2)] += 1
                if (ps[2] - c2[0]) % 12 == 0:
                    a = (ps[1] - c2[0]) % 12
                    appr[{7: '5도에서', 11: '반음 아래', 1: '반음 위', 2: '온음 위', 10: '온음 아래', 5: '4도에서', 0: '같은 음'}.get(a, '그 밖')] += 1
            seq = ([prevBeat] if prevBeat is not None else []) + ps
            ds = [seq[i + 1] - seq[i] for i in range(len(seq) - 1)]
            for d in ds:
                nstep += 1
                a = abs(d)
                if a == 0: rep += 1
                steps[a if a <= 7 else ('옥타브' if a == 12 else '8+')] += 1
            nz = [d for d in ds if d]
            for i in range(len(nz) - 1): dirs['바꿈' if (nz[i] > 0) != (nz[i + 1] > 0) else '그대로'] += 1
            if c1 and c2 and c1 == c2:
                inner = [ps[i + 1] - ps[i] for i in range(3)]
                mono['한쪽' if all(d > 0 for d in inner) or all(d < 0 for d in inner) else '섞임'] += 1
            for (b, p, v, d) in offs.get(bar, []):
                skip['박 사이 음'] += 1
                frac = round(b - bar * 4, 2)
                k = int(frac); f = round(frac - k, 2)
                skipAt[f'{k + 1}박 {"뒤 셋잇단" if abs(f - 0.67) < 0.1 else "엇박" if abs(f - 0.5) < 0.1 else "셋잇단 둘째" if abs(f - 0.33) < 0.1 else f}'] += 1
                nx = beats.get(int(b // 1) + 1)
                if nx:
                    dd = nx[0][0] - p
                    skipRel['다음 음과 같음' if dd == 0 else '반음' if abs(dd) == 1 else '온음' if abs(dd) == 2 else '그 밖'] += 1
                if v < 0.6 * vmed: ghost += 1
            prevBeat = ps[3]
        perSong.append(sw)
    pc = lambda c, k: f"{100 * c[k] / max(1, sum(c.values())):.0f}"
    print(f'\n[{label}] 곡 {len(songs)} · 마디 {sum(kinds.values())} · 4박 워킹 {walkBars} ({100 * walkBars / max(1, sum(kinds.values())):.0f}%) · 투필 {kinds["two"]} ({100 * kinds["two"] / max(1, sum(kinds.values())):.0f}%)')
    for ch in ('change', 'same'):
        print(f'  1박 ({"코드가 바뀜" if ch == "change" else "같은 코드 이어짐"}, {sum(b1[ch].values())}): ' + ' · '.join(f'{k} {pc(b1[ch], k)}%' for k in ('R', '3', '5', '7', 'scale', 'chrom')))
    print(f'  3박 (한 마디 한 코드, {sum(b3one.values())}): ' + ' · '.join(f'{k} {pc(b3one, k)}%' for k in ('R', '3', '5', '7', 'scale', 'chrom')))
    print(f'  3박 (3박에 코드가 바뀜, {sum(b3two.values())}): ' + ' · '.join(f'{k} {pc(b3two, k)}%' for k in ('R', '3', '5', '7', 'scale', 'chrom')))
    print(f'  새 근음으로 들어가는 걸음 ({sum(appr.values())}): ' + ' · '.join(f'{k} {pc(appr, k)}%' for k in ('5도에서', '반음 아래', '반음 위', '온음 위', '온음 아래', '4도에서', '같은 음', '그 밖')))
    print(f'  이웃 박 걸음 ({sum(steps.values())}): ' + ' · '.join(f'{k} {pc(steps, k)}%' for k in (0, 1, 2, 3, 4, 5, 6, 7, '옥타브', '8+')))
    print(f'  방향 바꿈 {pc(dirs, "바꿈")}% · 한 코드 마디 안 세 걸음이 한쪽 {pc(mono, "한쪽")}% · 같은 음 되풀이 {100 * rep / max(1, nstep):.0f}%')
    if rng_:
        q = st.quantiles(rng_, n=20)
        print(f'  음역 5% {q[0]:.0f} · 가운데 {st.median(rng_):.0f} · 95% {q[-1]:.0f} (MIDI 번호, 40 = E2, 28 = E1)  · 음 길이 가운데 {st.median(legato):.2f}박')
    print(f'  박 사이 음: 워킹 100마디에 {100 * skip["박 사이 음"] / max(1, walkBars):.1f}개 (작게 친 것 {100 * ghost / max(1, skip["박 사이 음"]):.0f}%) · 자리 ' + ' · '.join(f'{k} {v}' for k, v in skipAt.most_common(5)) + ' · 다음 박 음과 ' + ' · '.join(f'{k} {pc(skipRel, k)}%' for k in ('다음 음과 같음', '반음', '온음', '그 밖')))
    return dict(b1=b1, b3one=b3one, appr=appr, steps=steps)

if __name__ == '__main__':
    if sys.argv[1] == 'real':
        songs = real(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
        measure(songs, '실제 ' + sys.argv[4])
    elif sys.argv[1] == 'app':
        for f in sys.argv[2:]: measure(json.load(open(f, encoding='utf-8')), '앱 ' + os.path.basename(f))
