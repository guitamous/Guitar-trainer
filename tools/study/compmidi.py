"""컴핑 공부 (10차 = 스윙 마스터 ④ 컴핑, docs/study.md): 밴드 편곡 MIDI의 컴핑 트랙(피아노 · 기타) ↔ 앱 컴핑(js/comp.js planBar)을 같은 자로 잰다.
  python -I -X utf8 tools/study/compmidi.py real "<MIDI 폴더>" <곡들.json(bassmidi.py real)> <컴핑.json>   # 실제: 곡마다 타격 목록 (반 마디 코드열은 곡들.json에서)
  node tools/study/compdump.js <곡들.json> <앱.json>                                                     # 같은 코드열 위에서 앱 컴핑
  python -I -X utf8 tools/study/compmidi.py measure <컴핑.json> [<앱.json> …]                            # 같은 숫자
- 타격 = 0.12박 안에 함께 시작한 음 묶음. 자리는 박 안에서 0 · 엇박(스트레이트 0.5 · 스윙 0.67) · 그 밖.
- 곡의 음은 옮기지 않는다 (컴핑.json에는 타격의 자리 · 길이 · 음 수 · 맨 아래 음 · 근음이 들었나만, 임시 폴더).
"""
import sys, os, json, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roles import roles

def real(folder, songsjson, save):
    songs = json.load(open(songsjson, encoding='utf-8'))
    out = []
    for s in songs:
        try: r = roles(os.path.join(folder, s['name']))
        except Exception: continue
        if not r['comp']: continue
        div = r['div']
        ns = sorted(r['comp']['notes'], key=lambda x: x['t'])
        hits = []
        for x in ns:
            if hits and x['t'] - hits[-1]['t0'] <= div * 0.12:
                hits[-1]['ns'].append(x)
            else:
                hits.append({'t0': x['t'], 'ns': [x]})
        H = [tuple(h) if h else None for h in s['halves']]
        hh = []
        for h in hits:
            b = h['t0'] / div
            ps = sorted(set(x['p'] for x in h['ns']))
            half = int(b // 2)
            ch = H[half] if half < len(H) else None
            hh.append([round(b, 3), round(st.median(x['dur'] for x in h['ns']) / div, 3), len(ps), ps[0], (ch[0] in {p % 12 for p in ps}) if ch else None])
        mel = r['solo'][0] if r['solo'] else r['melody']
        mb = collections.Counter(int(x['t'] // (div * 4)) for x in mel['notes']) if mel else {}
        bb = sorted(set(int(x['t'] // (div * 4)) for x in r['bass']['notes'])) if r['bass'] else []
        out.append(dict(name=s['name'], bpm=s['bpm'], halves=s['halves'], hits=hh, mel={str(k): v for k, v in mb.items()}, bassBars=bb))
    json.dump(out, open(save, 'w', encoding='utf-8'))
    print('곡', len(out), '→', save)

def pos(b):
    f = b - int(b)
    if f < 0.09 or f > 0.91: return 'on'
    if abs(f - 0.5) < 0.09 or abs(f - 0.667) < 0.09: return 'and'
    return 'other'

def measure(path, label):
    songs = json.load(open(path, encoding='utf-8'))
    per = collections.defaultdict(list)
    P8 = collections.Counter(); L = collections.Counter(); sizes = []; lows = []; rootIn = collections.Counter()
    ant = collections.Counter(); busyQuiet = {'busy': [], 'rest': []}
    for s in songs:
        MIN = int(os.environ.get('MINSIZE', '1'))  # 2면 화음 타격만 (한 음 타격 = 펼친 화음 · 채우는 음은 뺀다. 앱 컴핑은 늘 화음)
        hits = [h for h in s['hits'] if h[2] is None or h[2] >= MIN]
        if not hits: continue
        H = [tuple(h) if h else None for h in s['halves']]
        nb = len(H) // 2
        bassBars = set(s.get('bassBars') or range(nb))
        byBar = collections.defaultdict(list)
        for h in hits:
            bar = int((h[0] + 0.09) // 4)  # 마디 끝 앞당김(4박 엇박 뒤)은 그 마디로 센다
            if bar < nb: byBar[bar].append(h)
        played = [b for b in range(nb) if b in bassBars]
        if len(played) < 16: continue
        hpb = [len(byBar.get(b, [])) for b in played]
        per['마디당 타격'].append(st.mean(hpb))
        per['쉬는 마디 %'].append(100 * sum(1 for x in hpb if x == 0) / len(hpb))
        ons = [h for b in played for h in byBar.get(b, [])]
        if not ons: continue
        n = len(ons)
        per['박 위 %'].append(100 * sum(1 for h in ons if pos(h[0]) == 'on') / n)
        per['1박 %'].append(100 * sum(1 for h in ons if pos(h[0]) == 'on' and int(round(h[0])) % 4 == 0) / n)
        per['길게 (2박 넘게) %'].append(100 * sum(1 for h in ons if h[1] >= 2) / n)
        per['짧게 (반 박 아래) %'].append(100 * sum(1 for h in ons if h[1] < 0.5) / n)
        for h in ons:
            b = h[0] % 4
            k = int(b) * 2 + (1 if pos(h[0]) == 'and' else 0) if pos(h[0]) != 'other' else None
            if pos(h[0]) == 'on' and b > 3.9: k = 0
            if k is not None: P8[k] += 1
            L['~0.5' if h[1] < 0.5 else '~1' if h[1] < 1 else '~2' if h[1] < 2 else '2+'] += 1
            if len(h) > 2 and h[2] is not None: sizes.append(h[2]); lows.append(h[3])
            if len(h) > 4 and h[4] is not None: rootIn['근음 있음' if h[4] else '근음 없음'] += 1
        # 앞당김: 근음이 바뀌는 반 마디 경계에서, 경계 0.6박 앞 ~ 0.05박 앞에 타격이 있고 경계에는 없음
        ts = sorted(h[0] for h in hits)
        import bisect
        for i in range(1, len(H)):
            if not (H[i] and H[i - 1] and H[i][0] != H[i - 1][0]): continue
            if (i // 2) not in bassBars: continue
            T = i * 2
            j = bisect.bisect_left(ts, T - 0.6)
            near = [t for t in ts[j:j + 6] if T - 0.6 <= t <= T + 0.12]
            at = any(abs(t - T) <= 0.1 for t in near)
            pre = any(T - 0.6 <= t <= T - 0.05 for t in near)
            ant['앞당김' if pre and not at else '제자리' if at else '안 침'] += 1
        # 멜로디가 바쁜 마디 · 쉬는 마디의 컴핑 타격
        mel = s.get('mel')
        if mel:
            for b in played:
                m = mel.get(str(b), 0)
                if m >= 6: busyQuiet['busy'].append(len(byBar.get(b, [])))
                elif m == 0: busyQuiet['rest'].append(len(byBar.get(b, [])))
    med = lambda k: f"{st.median(per[k]):.1f} (사분위 {', '.join(f'{v:.1f}' for v in st.quantiles(per[k], n=4))})" if len(per[k]) >= 4 else '-'
    print(f'\n[{label}] 곡 {len(per["마디당 타격"])}')
    for k in ('마디당 타격', '쉬는 마디 %', '박 위 %', '1박 %', '길게 (2박 넘게) %', '짧게 (반 박 아래) %'): print(f'  {k}: {med(k)}')
    tot = sum(P8.values()) or 1
    names = ['1', '1&', '2', '2&', '3', '3&', '4', '4&']
    print('  자리 (8분 칸): ' + ' · '.join(f'{names[k]} {100 * P8[k] / tot:.0f}%' for k in range(8)))
    tl = sum(L.values()) or 1
    print('  길이: ' + ' · '.join(f'{k} {100 * v / tl:.0f}%' for k, v in sorted(L.items())))
    ta = sum(ant.values()) or 1
    print(f'  코드가 바뀌는 자리 {ta}: ' + ' · '.join(f'{k} {100 * v / ta:.0f}%' for k, v in ant.most_common()))
    if sizes: print(f'  한 타격의 음 수 가운데 {st.median(sizes)} · 맨 아래 음 가운데 {st.median(lows)} (60 = C4) · ' + ' · '.join(f'{k} {100 * v / max(1, sum(rootIn.values())):.0f}%' for k, v in rootIn.items()))
    if busyQuiet['busy'] and busyQuiet['rest']: print(f"  멜로디가 바쁜 마디(6음 넘게) 컴핑 타격 {st.mean(busyQuiet['busy']):.2f} ({len(busyQuiet['busy'])}) · 멜로디가 쉬는 마디 {st.mean(busyQuiet['rest']):.2f} ({len(busyQuiet['rest'])})")

if __name__ == '__main__':
    if sys.argv[1] == 'real': real(sys.argv[2], sys.argv[3], sys.argv[4])
    elif sys.argv[1] == 'measure':
        for f in sys.argv[2:]: measure(f, os.path.basename(f))
