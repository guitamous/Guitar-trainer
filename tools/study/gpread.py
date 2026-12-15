"""기타프로(gp3 · gp4 · gp5) 솔로 읽기 — 공부 차수, docs/study.md '3차'
줄 · 프렛 · 길이 · 주법(벤딩 · 비브라토 · 해머 · 슬라이드)을 음 목록으로 바꾸고 말(프레이즈)의 끝을 센다.
pyguitarpro가 필요하다 (저장소 밖 임시 venv에): python3 -m venv <폴더> && <폴더>/bin/pip install pyguitarpro
  <폴더>/bin/python -I tools/study/gpread.py "<파일.gp3>" [트랙 번호(1부터)] [끄는 음으로도 나눌 박 (예: 1.5)]
"""
import sys, collections, statistics as st
import guitarpro

def notes_of(song, ti=0):
    t = song.tracks[ti]
    tuning = {s.number: s.value for s in t.strings}
    out = []; pos = 0.0  # 박 (4분음표 = 1)
    for m in t.measures:
        start = pos
        v = m.voices[0]
        for b in v.beats:
            d = 4.0 / b.duration.value
            if b.duration.isDotted: d *= 1.5
            if b.duration.tuplet and b.duration.tuplet.enters: d *= b.duration.tuplet.times / b.duration.tuplet.enters
            real = [n for n in b.notes if n.type.name != 'rest']
            if real:
                n = max(real, key=lambda n: tuning[n.string] + n.value)  # 겹음이면 위 음
                e = n.effect
                tie = n.type.name == 'tie'
                out.append(dict(t=pos, d=d, p=tuning[n.string] + n.value, s=n.string, f=n.value, tie=tie,
                                bend=bool(e.bend), vib=bool(e.vibrato) or bool(b.effect and getattr(b.effect, 'vibrato', False)), hammer=bool(e.hammer), slide=bool(e.slides)))
            pos += d
        pos = max(pos, start + 4.0 * m.header.timeSignature.numerator / m.header.timeSignature.denominator.value)
    # 붙임줄은 앞 음에 이어 붙인다
    merged = []
    for x in out:
        if x['tie'] and merged and merged[-1]['p'] == x['p']:
            merged[-1]['d'] = x['t'] + x['d'] - merged[-1]['t']; merged[-1]['vib'] |= x['vib']
        else: merged.append(x)
    return merged

def phrases(ns, rest=1.0, hold=None):
    """말 나누기: 1박 넘게 쉬면 (hold를 주면 그 박 넘게 끄는 음 뒤에서도: 발라드는 쉬지 않고 길게 끌어 말을 맺는다)"""
    ph = [[ns[0]]]
    for a, b in zip(ns, ns[1:]):
        if b['t'] - (a['t'] + a['d']) >= rest - 1e-6 or (hold and a['d'] >= hold): ph.append([b])
        else: ph[-1].append(b)
    return ph

def key_of(ns):
    w = collections.Counter()
    for x in ns: w[x['p'] % 12] += x['d']
    maj = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]  # Krumhansl
    mi = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
    best = None
    for r in range(12):
        for name, prof in (('major', maj), ('minor', mi)):
            sc = sum(w[(r + k) % 12] * prof[k] for k in range(12))
            if best is None or sc > best[0]: best = (sc, r, name)
    return best[1], best[2]

if __name__ == '__main__':
    song = guitarpro.parse(sys.argv[1]); ti = int(sys.argv[2]) - 1 if len(sys.argv) > 2 else 0
    ns = notes_of(song, ti); ph = phrases(ns, hold=float(sys.argv[3]) if len(sys.argv) > 3 else None)
    r, mode = key_of(ns); NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
    DEG = {0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4', 6: 'b5', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'}
    print(f"{song.title} · 템포 {song.tempo} · 음 {len(ns)} · 말 {len(ph)} · 키 짐작 {NM[r]} {mode}")
    ends = [p[-1] for p in ph if len(p) >= 2]
    print(' 말 음 수 가운데', st.median(len(p) for p in ph), '· 말 길이(박) 가운데', round(st.median(p[-1]['t'] + p[-1]['d'] - p[0]['t'] for p in ph), 1))
    print(' 끝 음 길이(박) 가운데', round(st.median(x['d'] for x in ends), 2), '· 1박 넘게', f"{100 * sum(x['d'] >= 1 for x in ends) / len(ends):.0f}%",
          '· 비브라토', f"{100 * sum(x['vib'] for x in ends) / len(ends):.0f}%", '· 벤딩', f"{100 * sum(x['bend'] for x in ends) / len(ends):.0f}%",
          '(말 가운데 음: 비브라토', f"{100 * sum(x['vib'] for p in ph for x in p[:-1]) / max(1, sum(len(p) - 1 for p in ph)):.0f}%)")
    print(' 끝 음 도수(키):', collections.Counter(DEG[(x['p'] - r) % 12] for x in ends).most_common(8))
    print(' 끝 음 자리:', collections.Counter('박' if x['t'] % 1 < 0.1 or x['t'] % 1 > 0.9 else '엇박' if 0.4 <= x['t'] % 1 <= 0.8 else '사이' for x in ends).most_common(),
          '· 1 · 3박', f"{100 * sum(1 for x in ends if (x['t'] % 1 < 0.1) and int(round(x['t'])) % 2 == 0) / len(ends):.0f}%")
    lst = collections.Counter()
    for p in ph:
        if len(p) >= 2:
            d = p[-1]['p'] - p[-2]['p']
            lst['같은음' if d == 0 else '걸음↓' if -2 <= d < 0 else '걸음↑' if 0 < d <= 2 else '3도↓' if -4 <= d < 0 else '3도↑' if 0 < d <= 4 else '뜀↓' if d < 0 else '뜀↑'] += 1
    print(' 끝으로 들어가는 걸음:', lst.most_common())
    iv = [abs(b['p'] - a['p']) for p in ph for a, b in zip(p, p[1:])]
    print(' 음 사이: 걸음', f"{100 * sum(1 <= x <= 2 for x in iv) / len(iv):.0f}%", '· 3도', f"{100 * sum(3 <= x <= 4 for x in iv) / len(iv):.0f}%", '· 뜀(5+)', f"{100 * sum(x >= 5 for x in iv) / len(iv):.0f}%", '· 같은 음', f"{100 * sum(x == 0 for x in iv) / len(iv):.0f}%")
    rests = [b[0]['t'] - (a[-1]['t'] + a[-1]['d']) for a, b in zip(ph, ph[1:])]
    print(' 끝 뒤 쉼(박) 가운데', round(st.median(rests), 2))
    for p in ph[:10]: print('  말:', ' '.join(f"{NM[x['p'] % 12]}{x['p'] // 12 - 1}({x['d']:g}{'~' if x['vib'] else ''}{'b' if x['bend'] else ''})" for x in p))
