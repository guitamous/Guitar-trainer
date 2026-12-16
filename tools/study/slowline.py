"""느린 곡의 줄 (12-16 밤, 27차 설계용): 실제 느린 솔로(Weimar, 90 BPM 아래 · 스윙 느낌)와 앱이 지은 연주를 같은 자로.
  python3 -I tools/study/slowline.py [앱 JSON …]     앱 JSON = perfdump.js의 OUT (예: BPM=66 SEEDS=4 VOICE=swing OUT=… node tools/study/perfdump.js)
- 박마다 음 수 (말 안의 박: 0 · 1 · … · 8 넘게): 실제는 한 박에 5 ~ 8음 넣는 박이 많다 (6연음 · 32분 · 5 · 7음 묶음)
- 빠른 다발 (한 박 4음 넘게가 이어진 박): 길이 · 말 하나에 몇 번 · 말의 어디서 (머리 · 가운데 · 끝)
- 빠른 박(5음 넘게) 안의 걸음 · 방향 · 한 박에서 오간 폭
"""
import sys, os, json, collections, statistics as st
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from axes import weimar, app

DB = os.path.join(os.path.dirname(os.path.dirname(HERE)), '00 INPUT', '261215 weimar jazz database', 'wjazzd.db')

def beat_stats(solos):
    D = collections.Counter(); bursts = []; per_ph = []; pos = collections.Counter()
    I = collections.Counter(); span = []; tot = 0
    for s in solos:
        N = s['notes']
        for ph in s['phrases']:
            ns = [N[i] for i in ph]
            if len(ns) < 2: continue
            byb = collections.defaultdict(list)
            for x in ns: byb[int(x['t'] // 1)].append(x)
            b0 = int(ns[0]['t'] // 1); b1 = int(ns[-1]['t'] // 1)
            seq = [len(byb.get(b, [])) for b in range(b0, b1 + 1)]
            for c in seq: D[min(c, 8)] += 1
            run = 0; nb = 0; L = len(seq)
            for i, c in enumerate(seq + [0]):
                if c >= 4: run += 1
                else:
                    if run: bursts.append(run); nb += 1; pos['머리' if i - run == 0 else '끝' if i == L else '가운데'] += 1
                    run = 0
            per_ph.append(nb)
            for xs in byb.values():
                if len(xs) < 5: continue
                ps = [x['p'] for x in xs]
                for a, c in zip(ps, ps[1:]): I[min(abs(c - a), 8)] += 1; tot += 1
                span.append(max(ps) - min(ps))
    n = sum(D.values()) or 1
    return {
        '박': n,
        '박마다 음 수 %': {k: round(100 * D[k] / n, 1) for k in sorted(D)},
        '빠른 다발 길이(박) %': {k: round(100 * v / len(bursts), 1) for k, v in sorted(collections.Counter(min(b, 6) for b in bursts).items())} if bursts else {},
        '말 하나의 다발': round(st.mean(per_ph), 2) if per_ph else 0,
        '다발이 시작하는 곳 %': {k: round(100 * v / sum(pos.values()), 1) for k, v in pos.items()} if pos else {},
        '빠른 박 안 걸음(반음) %': {k: round(100 * v / tot, 1) for k, v in sorted(I.items())} if tot else {},
        '빠른 박 안 폭(반음) 가운데': st.median(span) if span else None,
    }

def main():
    W = weimar(DB)
    slow = [s for s in W if s['bpm'] < 90 and s['feel'] == 'swing']
    for era, name in (('bebop', '비밥 이후'), ('swing', '스윙 시대')):
        S = [s for s in slow if s['era'] == era]
        print(f'실제 {name} (솔로 {len(S)})', json.dumps(beat_stats(S), ensure_ascii=False))
    for f in sys.argv[1:]:
        A = app(f)
        print(f'앱 {os.path.basename(f)} (곡 · 씨앗 {len(A)})', json.dumps(beat_stats(A), ensure_ascii=False))

if __name__ == '__main__':
    main()
