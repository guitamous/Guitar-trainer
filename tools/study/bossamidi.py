"""보사 베이스 공부 (12차, docs/study.md): 8분 칸마다 베이스가 치는 몫 · 그 칸의 도수(근음 · 5도 · 그 밖) · 마디당 음 — 실제(bassmidi.py real bossa) ↔ 앱(bassdump.js STYLE=bossa)
  python -I -X utf8 tools/study/bossamidi.py <곡들.json> [<앱.json> …]
"""
import sys, json, collections, statistics as st
NAMES = ['1', '1&', '2', '2&', '3', '3&', '4', '4&']

def measure(path):
    songs = json.load(open(path, encoding='utf-8'))
    pos = collections.Counter(); deg = collections.defaultdict(collections.Counter); per = []; pairs = []
    for s in songs:
        H = [tuple(h) if h else None for h in s['halves']]
        nb = len(H) // 2
        bars = collections.defaultdict(list)
        for b, p, v, d in s['ev']:
            k = round(b * 2) / 2  # 8분 칸 (스트레이트)
            if abs(b - k) > 0.1: continue
            bars[int(k // 4)].append((k % 4, p))
        played = [bar for bar in range(nb) if bars.get(bar)]
        if len(played) < 16: continue
        per.append(st.mean(len(bars[bar]) for bar in played))
        sig = []
        for bar in played:
            ss = tuple(sorted(set(int(x * 2) for x, _ in bars[bar])))
            sig.append(ss)
            for x, p in bars[bar]:
                i = int(x * 2)
                pos[i] += 1
                ch = H[bar * 2 + (1 if x >= 2 else 0)]
                if ch:
                    d = (p - ch[0]) % 12
                    deg[i]['R' if d == 0 else '5' if d == 7 else '3' if d in (3, 4) else '그 밖'] += 1
        same = sum(1 for i in range(1, len(sig)) if sig[i] == sig[i - 1]) / max(1, len(sig) - 1)
        pairs.append(same)
    tot = sum(pos.values()) or 1
    print(f'\n[{path.split("/")[-1].split(chr(92))[-1]}] 곡 {len(per)} · 마디당 음 가운데 {st.median(per):.2f} · 앞 마디와 같은 리듬 {100 * st.median(pairs):.0f}%')
    print('  8분 칸마다 몫: ' + ' · '.join(f'{NAMES[i]} {100 * pos[i] / tot:.0f}%' for i in range(8)))
    for i in range(8):
        n = sum(deg[i].values())
        if n >= 20: print(f'   {NAMES[i]} ({n}): ' + ' · '.join(f'{k} {100 * v / n:.0f}%' for k, v in deg[i].most_common()))

if __name__ == '__main__':
    for f in sys.argv[1:]: measure(f)
