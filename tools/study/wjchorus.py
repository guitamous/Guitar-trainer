"""스윙 마스터 ③ 코러스에 걸친 이야기 (12-15 밤, docs/study.md): Weimar 스윙 솔로에서 코러스(바퀴)마다 빽빽함 · 음 높이 · 세기 · 쉼을 재고,
솔로 하나가 바퀴를 거치며 어떤 모양으로 가는지 (쌓아 올리기 · 산 · 처음부터 뜨겁게 · 내려오기 · 파도 · 그대로) 센다.
  python3 -I tools/study/wjchorus.py <wjazzd.db>
"""
import sqlite3, sys, collections, statistics as st
db = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
sol = db.execute("select melid, avgtempo from solo_info where rhythmfeel='SWING' and signature='4/4'").fetchall()
shapes = collections.Counter(); byN = collections.defaultdict(list); peaks = collections.Counter(); deltas = collections.defaultdict(list)
for melid, bpm in sol:
    ch = db.execute("select start,end,value from sections where melid=? and type='CHORUS' order by start", (melid,)).fetchall()
    ch = [(s, e, v) for s, e, v in ch if v and v.lstrip('-').isdigit() and int(v) >= 1]
    if len(ch) < 3: continue
    notes = db.execute("select onset,pitch,duration,loud_med from melody where melid=? order by eventid", (melid,)).fetchall()
    rows = []
    for s, e, v in ch:
        if e >= len(notes) or e - s < 8: continue
        seg = notes[s:e + 1]
        dur = seg[-1][0] + seg[-1][2] - seg[0][0]
        if dur <= 0: continue
        dens = len(seg) / dur
        pitch = st.mean(x[1] for x in seg)
        loud = st.mean(x[3] for x in seg if x[3] is not None) if any(x[3] is not None for x in seg) else None
        rows.append((dens, pitch, loud))
    if len(rows) < 3 or any(r[2] is None for r in rows): continue
    # 세기 하나로: 빽빽함 · 높이 · 세기를 솔로 안에서 표준화해 더한다
    def z(vals):
        m = st.mean(vals); sd = st.pstdev(vals) or 1
        return [(v - m) / sd for v in vals]
    zd, zp, zl = z([r[0] for r in rows]), z([r[1] for r in rows]), z([r[2] for r in rows])
    E = [(a + b + c) / 3 for a, b, c in zip(zd, zp, zl)]
    n = len(E)
    byN[min(n, 6)].append(E)
    pk = max(range(n), key=lambda i: E[i])
    peaks['처음' if pk == 0 else '끝' if pk == n - 1 else '가운데'] += 1
    first, last, mid = E[0], E[-1], max(E[1:-1])
    turns = sum(1 for i in range(1, n - 1) if (E[i] - E[i - 1]) * (E[i + 1] - E[i]) < 0)
    if last - first > 0.8 and pk >= n - 2: shape = '쌓아 올리기 (끝이 꼭대기)'
    elif first - last > 0.8 and pk <= 1: shape = '처음부터 뜨겁게 → 내려오기'
    elif mid > max(first, last) + 0.4: shape = '산 (가운데가 꼭대기)'
    elif turns >= 2: shape = '파도'
    else: shape = '거의 그대로'
    shapes[shape] += 1
    for i in range(1, n): deltas[i].append(E[i] - E[0])
tot = sum(shapes.values())
print('코러스 셋 넘게 친 솔로', tot)
print('모양:', ', '.join(f'{k} {100 * v / tot:.0f}%' for k, v in shapes.most_common()))
tp = sum(peaks.values()); print('가장 뜨거운 바퀴:', ', '.join(f'{k} {100 * v / tp:.0f}%' for k, v in peaks.most_common()))
for n in sorted(byN):
    L = byN[n]
    if len(L) < 8: continue
    m = [st.mean(e[i] for e in L if i < len(e)) for i in range(n)]
    print(f'  {n}바퀴짜리 {len(L)}개: 바퀴마다 평균 세기', ' → '.join(f'{x:+.2f}' for x in m))
