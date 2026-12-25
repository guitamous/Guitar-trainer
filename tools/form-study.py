# -*- coding: utf-8 -*-
"""곡의 형식과 솔로 (12-25 집, docs/pan.md '판이 곡을 읽는 법'): 실제 솔로는 형식의 어디에서 고조되나 · 구간이 바뀌는 자리에서 무슨 일이 있나.
  python3 -I tools/form-study.py           # 1. 어디에서 고조되나 (코러스 · 구간 · 솔로 전체)
  python3 -I tools/form-study.py edge      # 2. 구간이 바뀌는 자리 (숨 · 달려 들어가기 · 새 구간을 여는 법)
  python3 -I tools/form-study.py align     # 3. 세기가 달라지는 자리가 구간의 경계와 맞나
사용자 (12-25): "판이 진행이랑 이런거보고 분위기를 좀 읽을줄 알아? 밴드마스터의 역량이 좀있어?" → "그냥 오늘 시간 많으니까 공부 천천히 해볼까 … 기본적으로 해야하는 부분까지는 하는걸로해서 스탭 밟아보자"
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로. 구간 · 코러스는 자료의 박 표(beats.form · chorus_id) 그대로, 문장은 전문가가 끊은 것 (sections PHRASE).
- 잣대는 솔로 안에서: 마디의 음 수 ÷ 그 솔로의 마디 평균 (빽빽함) · 마디의 평균 음높이 − 솔로 평균 (반음) · 마디의 세기 − 솔로 평균 (dB). 연주자 · 빠르기가 달라도 견줄 수 있게.
- 숫자만 적는다 (곡 이름 · 연주자는 안 적음).
"""
import sys, os, sqlite3, collections, statistics as st, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
DB = os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db')
c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
mean = lambda xs: sum(xs) / len(xs) if xs else float('nan')
pct = lambda a, b: 100 * a / max(1, b)

def load():
    """솔로마다: 마디 표 (구간 글자 · 구간 안 몇째 마디 · 구간 길이 · 코러스) + 음 (마디 · 박 자리 · 시각 · 길이 · 높이 · 세기 · 문장 번호) + 마디 줄의 시각"""
    out = []
    forms = {m: f for m, f in c.execute('select s.melid, ci.form from solo_info s join composition_info ci on ci.compid = s.compid')} if has_comp() else {}
    for melid, sig, tempo, feel, inst in c.execute('select melid, signature, avgtempo, rhythmfeel, instrument from solo_info').fetchall():
        if sig != '4/4': continue
        beats = c.execute('select bar, beat, onset, form, chorus_id from beats where melid=? order by onset', (melid,)).fetchall()
        if not beats: continue
        line, lab, cho = {}, {}, {}
        cur, curc = None, None
        for bar, beat, on, f, ch in beats:
            if beat == 1: line[bar] = on
            if f: cur = f
            if ch is not None: curc = ch
            if beat == 1: lab[bar] = cur; cho[bar] = curc
        bars = sorted(b for b in line if cho.get(b) and cho[b] > 0 and lab.get(b))
        if len(bars) < 8: continue
        # 구간: 글이 바뀌는 마디에서 새 구간 (같은 글이 코러스를 넘어 이어져도 코러스가 바뀌면 새 구간)
        secs, info = [], {}
        for b in bars:
            if not secs or lab[b] != secs[-1]['lab'] or cho[b] != secs[-1]['cho'] or b != secs[-1]['bars'][-1] + 1: secs.append({'lab': lab[b], 'cho': cho[b], 'bars': []})
            secs[-1]['bars'].append(b)
        for si, s in enumerate(secs):
            for k, b in enumerate(s['bars']): info[b] = {'sec': si, 'k': k, 'len': len(s['bars']), 'L': s['lab'][0], 'lab': s['lab'], 'cho': s['cho']}
        notes = c.execute('select eventid, bar, beat, tatum, division, onset, duration, pitch, loud_med, beatdur from melody where melid=? order by eventid', (melid,)).fetchall()
        if not notes: continue
        ph = {}
        e0 = notes[0][0]
        for k, (s0, s1) in enumerate(c.execute("select start, end from sections where melid=? and type='PHRASE' order by start", (melid,))):
            for i in range(s0, s1 + 1): ph[i] = k
        N = [{'i': i, 'bar': n[1], 'pos': (n[2] - 1) + (n[3] - 1) / max(1, n[4]), 'on': n[5], 'dur': n[6], 'p': n[7], 'loud': n[8], 'bd': n[9] or 60.0 / max(40, tempo or 120), 'ph': ph.get(i)} for i, n in enumerate(notes)]
        out.append({'melid': melid, 'bars': bars, 'info': info, 'secs': secs, 'line': line, 'notes': N, 'tempo': tempo, 'feel': feel, 'inst': inst, 'form': forms.get(melid, '')})
    return out

def has_comp():
    try: c.execute('select compid from solo_info limit 1'); c.execute('select form from composition_info limit 1'); return True
    except Exception: return False

def barstats(s):
    """마디마다 빽빽함(÷ 솔로 평균) · 높이(− 솔로 평균) · 세기(− 솔로 평균). 음이 없는 마디는 빽빽함 0 · 높이 · 세기 없음"""
    cnt, pit, lou = collections.Counter(), collections.defaultdict(list), collections.defaultdict(list)
    S = set(s['bars'])
    for n in s['notes']:
        if n['bar'] in S:
            cnt[n['bar']] += 1; pit[n['bar']].append(n['p'])
            if n['loud'] is not None: lou[n['bar']].append(n['loud'])
    mc = mean([cnt[b] for b in s['bars']]) or 1
    allp = [p for b in s['bars'] for p in pit[b]]; mp = mean(allp)
    alll = [x for b in s['bars'] for x in lou[b]]; ml = mean(alll) if alll else None
    return {b: {'d': cnt[b] / mc, 'p': (mean(pit[b]) - mp) if pit[b] else None, 'l': (mean(lou[b]) - ml) if (lou[b] and ml is not None) else None, 'hi': max(pit[b]) if pit[b] else None} for b in s['bars']}

def agg(rows):  # rows: [(d, p, l)] → 글
    d = [r['d'] for r in rows]; p = [r['p'] for r in rows if r['p'] is not None]; l = [r['l'] for r in rows if r['l'] is not None]
    return f"빽빽함 {mean(d):.2f} · 높이 {mean(p):+.1f} · 세기 {mean(l):+.1f}dB (마디 {len(d)})"

solos = load()
mode = sys.argv[1] if len(sys.argv) > 1 else 'where'
print(f'솔로 {len(solos)}개 (4/4 · 형식 표시 있음) · 마디 {sum(len(s["bars"]) for s in solos)}')

if mode == 'where':
    # 가. 솔로 전체의 호: 다섯 토막
    parts = [[] for _ in range(5)]; peakD, peakP = [], []
    for s in solos:
        B = barstats(s); bars = s['bars']; n = len(bars)
        if n < 24: continue
        for k, b in enumerate(bars): parts[min(4, k * 5 // n)].append(B[b])
        win = [sum(B[bars[i + j]]['d'] for j in range(4)) for i in range(n - 3)]; peakD.append((win.index(max(win)) + 2) / n)
        hi = [(B[b]['hi'] or 0) for b in bars]; peakP.append((hi.index(max(hi)) + 0.5) / n)
    print('\n가. 솔로 전체를 다섯 토막으로 (24마디 넘는 솔로)')
    for k, r in enumerate(parts): print(f'  {k * 20:3d} ~ {k * 20 + 20:3d}%: ' + agg(r))
    q = lambda xs, a, b: pct(sum(1 for x in xs if a <= x < b), len(xs))
    print('  가장 빽빽한 네 마디가 있는 자리: ' + ' · '.join(f'{a}~{b}% {q(peakD, a / 100, b / 100 + (0.001 if b == 100 else 0)):.0f}%' for a, b in [(0, 20), (20, 40), (40, 60), (60, 80), (80, 100)]) + ' (고르게면 20씩)')
    print('  가장 높은 음이 있는 자리:        ' + ' · '.join(f'{a}~{b}% {q(peakP, a / 100, b / 100 + (0.001 if b == 100 else 0)):.0f}%' for a, b in [(0, 20), (20, 40), (40, 60), (60, 80), (80, 100)]))
    # 나. 코러스마다 (코러스가 셋 넘는 솔로: 첫 · 가운데 · 마지막)
    grp = collections.defaultdict(list); byn = collections.defaultdict(list)
    for s in solos:
        B = barstats(s); chs = sorted(set(s['info'][b]['cho'] for b in s['bars']))
        full = [ch for ch in chs if sum(1 for b in s['bars'] if s['info'][b]['cho'] == ch) >= 0.9 * max(sum(1 for b in s['bars'] if s['info'][b]['cho'] == x) for x in chs)]
        if len(full) < 2: continue
        for b in s['bars']:
            ch = s['info'][b]['cho']
            if ch not in full: continue
            k = full.index(ch)
            if len(full) >= 3: grp['첫 코러스' if k == 0 else '마지막 코러스' if k == len(full) - 1 else '가운데 코러스'].append(B[b])
            if len(full) == 2: grp['두 코러스 솔로의 ' + ('첫' if k == 0 else '둘째')].append(B[b])
            byn[len(full)].append(1)
    print('\n나. 코러스를 거듭하면')
    for k in ['두 코러스 솔로의 첫', '두 코러스 솔로의 둘째', '첫 코러스', '가운데 코러스', '마지막 코러스']: print(f'  {k}: ' + agg(grp[k]))
    # 다. 형식마다 구간
    def byform(name, test, label):
        rows = collections.defaultdict(list); ns = 0
        for s in solos:
            if not test(s): continue
            ns += 1; B = barstats(s)
            for b in s['bars']:
                k = label(s, b)
                if k is not None: rows[k].append(B[b])
        print(f'\n다. {name} (솔로 {ns}개)')
        for k in sorted(rows): print(f'  {k}: ' + agg(rows[k]))
    aaba = lambda s: [x['lab'] for x in s['secs'][:4]] == ['A1', 'A2', 'B1', 'A3'] and all(len(x['bars']) == 8 for x in s['secs'][:4])
    byform('AABA 32마디: 구간마다', aaba, lambda s, b: s['info'][b]['lab'] if s['info'][b]['len'] == 8 and s['info'][b]['lab'] in ('A1', 'A2', 'B1', 'A3') else None)
    byform('AABA 32마디: 구간 안 두 마디씩', aaba, lambda s, b: (s['info'][b]['lab'] + ' ' + '1-2 3-4 5-6 7-8'.split()[s['info'][b]['k'] // 2]) if s['info'][b]['len'] == 8 and s['info'][b]['lab'] in ('A1', 'A2', 'B1', 'A3') else None)
    blues = lambda s: all(x['lab'] == 'A1' and len(x['bars']) == 12 for x in s['secs'][:2]) and len(s['secs']) >= 2
    byform('12마디 블루스: 네 마디 줄마다', blues, lambda s, b: ['1 ~ 4마디', '5 ~ 8마디', '9 ~ 12마디'][s['info'][b]['k'] // 4] if s['info'][b]['len'] == 12 else None)
    ab = lambda s: [x['lab'] for x in s['secs'][:2]] == ['A1', 'B1'] and all(len(x['bars']) == 16 for x in s['secs'][:2])
    byform('A16 B16: 여덟 마디씩', ab, lambda s, b: s['info'][b]['lab'] + (' 앞 여덟' if s['info'][b]['k'] < 8 else ' 뒤 여덟') if s['info'][b]['len'] == 16 and s['info'][b]['lab'] in ('A1', 'B1') else None)
    # 라. 어느 구간이든: 구간 안 자리 (여덟 마디 구간의 1 ~ 8째 마디) · 코러스 안 자리 (넷으로)
    pos = collections.defaultdict(list); quart = collections.defaultdict(list); peakq = []
    for s in solos:
        B = barstats(s)
        for b in s['bars']:
            if s['info'][b]['len'] == 8: pos[s['info'][b]['k'] + 1].append(B[b])
        for ch in set(s['info'][b]['cho'] for b in s['bars']):
            cb = [b for b in s['bars'] if s['info'][b]['cho'] == ch]
            if len(cb) < 12 or len(cb) % 4: continue
            for k, b in enumerate(cb): quart[min(3, k * 4 // len(cb))].append(B[b])
            win = [sum(B[cb[i + j]]['d'] for j in range(4)) for i in range(0, len(cb) - 3, 4)]; peakq.append(min(3, win.index(max(win)) * 4 * 4 // len(cb)))
    print('\n라. 여덟 마디 구간 안의 자리 (어느 형식이든)')
    for k in range(1, 9): print(f'  {k}째 마디: ' + agg(pos[k]))
    print('\n마. 코러스를 넷으로 나누면 (어느 형식이든)')
    for k in range(4): print(f'  {k + 1}/4: ' + agg(quart[k]))
    cq = collections.Counter(peakq); print('  코러스에서 가장 빽빽한 네 마디 줄이 있는 4분의 몇: ' + ' · '.join(f'{k + 1}/4 {pct(cq[k], len(peakq)):.0f}%' for k in range(4)) + ' (고르게면 25씩)')
    # 바. 구간끼리 얼마나 다른가: 한 코러스 안에서 구간 평균 빽빽함의 가장 높은 것 ÷ 가장 낮은 것 · 이웃한 구간의 차이
    ratio, step = [], []
    for s in solos:
        B = barstats(s); sd = [mean([B[b]['d'] for b in x['bars']]) for x in s['secs'] if len(x['bars']) >= 4]
        for a, b2 in zip(sd, sd[1:]): step.append(b2 - a)
        if len(sd) >= 3: ratio.append(max(sd) - min(sd))
    print('\n바. 구간끼리의 차이 (구간 평균 빽빽함, 솔로 평균 = 1)')
    print(f'  한 솔로 안에서 가장 빽빽한 구간 − 가장 성긴 구간: 가운데값 {st.median(ratio):.2f}')
    ab2 = [abs(x) for x in step]; print(f'  이웃한 구간의 차이: 가운데값 {st.median(ab2):.2f} · 0.25 넘게 달라지는 몫 {pct(sum(1 for x in ab2 if x > 0.25), len(ab2)):.0f}% · 0.5 넘게 {pct(sum(1 for x in ab2 if x > 0.5), len(ab2)):.0f}% · 오르는 쪽 {pct(sum(1 for x in step if x > 0.1), len(step)):.0f}% · 내리는 쪽 {pct(sum(1 for x in step if x < -0.1), len(step)):.0f}%')

if mode == 'edge':
    # 마디 줄 네 갈래: 코러스가 바뀌는 줄 · 코러스 안에서 구간이 바뀌는 줄 · 구간 안 네 마디 줄 · 그 밖의 줄
    G = ['코러스가 바뀌는 줄', '구간이 바뀌는 줄', '구간 안 네 마디 줄', '그 밖의 마디 줄']
    R = {g: collections.defaultdict(list) for g in G}
    for s in solos:
        B = barstats(s); bars = s['bars']; S = set(bars); info = s['info']
        byb = collections.defaultdict(list)
        for n in s['notes']: byb[n['bar']].append(n)
        N = s['notes']
        for b in bars:
            if b - 1 not in S or b not in s['line']: continue
            a, z = info[b - 1], info[b]
            g = G[0] if z['cho'] != a['cho'] else G[1] if z['sec'] != a['sec'] else G[2] if z['k'] % 4 == 0 else G[3]
            T = s['line'][b]
            before = [n for n in N if n['on'] < T - 1e-6]; after = [n for n in N if n['on'] >= T - 1e-6]
            if not before or not after: continue
            lb, fa = before[-1], after[0]; bd = lb['bd']
            gap = (T - (lb['on'] + lb['dur'])) / bd; late = (fa['on'] - T) / bd  # 줄 앞의 빈 박 · 줄 뒤 첫 음까지
            r = R[g]
            r['앞이 한 박 넘게 빔'].append(gap >= 1); r['앞이 두 박 넘게 빔'].append(gap >= 2); r['줄 앞에 틈이 없음 (끝까지 울림)'].append(gap <= 0.05)
            r['줄 위에서 침 (첫 박)'].append(late < 0.3); r['뒤가 두 박 넘게 빔'].append(late >= 2)
            r['줄 앞뒤가 다 빔 (앞 한 박 · 뒤 한 박 넘게)'].append(gap >= 1 and late >= 1)
            same = lb['ph'] is not None and lb['ph'] == fa['ph'] and (fa['on'] - (lb['on'] + lb['dur'])) / bd < 1.5
            r['문장이 줄을 넘어 이어짐'].append(same)
            # 못갖춘마디로 들어가기: 줄 앞 한 박 반 안에서 시작한 문장이 줄을 넘어감
            st0 = [n for n in before if n['ph'] == fa['ph'] and n['ph'] is not None]
            pick = bool(st0) and same and (T - st0[0]['on']) / bd <= 1.5
            r['문장이 줄 바로 앞(한 박 반 안)에서 시작해 넘어감'].append(pick)
            newph = fa['ph'] is not None and fa['ph'] != lb['ph']
            r['줄 뒤 한 박 안에서 새 문장'].append(newph and late < 1)
            r['앞 마디 빽빽함'].append(B[b - 1]['d']); r['뒤 마디 빽빽함'].append(B[b]['d'])
            r['앞 마디가 솔로 평균의 1.5배 넘게 빽빽'].append(B[b - 1]['d'] >= 1.5)
            la = [n for n in byb[b - 1] if n['pos'] >= 2]; r['앞 마디 뒤 두 박의 음 수'].append(len(la))
            r['앞 마디 뒤 두 박에 음 넷 넘게 (달려 들어감)'].append(len(la) >= 4 and gap < 0.5)
            if B[b - 1]['p'] is not None and B[b]['p'] is not None: r['높이가 달라짐 (뒤 − 앞, 반음)'].append(B[b]['p'] - B[b - 1]['p']); r['높이가 넷 넘게 뜀'].append(abs(B[b]['p'] - B[b - 1]['p']) >= 4)
    keys = ['앞이 한 박 넘게 빔', '앞이 두 박 넘게 빔', '줄 앞에 틈이 없음 (끝까지 울림)', '줄 앞뒤가 다 빔 (앞 한 박 · 뒤 한 박 넘게)', '문장이 줄을 넘어 이어짐', '문장이 줄 바로 앞(한 박 반 안)에서 시작해 넘어감', '줄 위에서 침 (첫 박)', '줄 뒤 한 박 안에서 새 문장', '뒤가 두 박 넘게 빔', '앞 마디가 솔로 평균의 1.5배 넘게 빽빽', '앞 마디 뒤 두 박에 음 넷 넘게 (달려 들어감)', '높이가 넷 넘게 뜀']
    nums = ['앞 마디 빽빽함', '뒤 마디 빽빽함', '앞 마디 뒤 두 박의 음 수', '높이가 달라짐 (뒤 − 앞, 반음)']
    print('\n마디 줄의 갈래마다 (줄 수: ' + ' · '.join(f'{g} {len(R[g][keys[0]])}' for g in G) + ')')
    print('  ' + ' ' * 44 + ' | '.join(f'{g[:9]:>9}' for g in G))
    for k in keys: print(f'  {k:<44}' + ' | '.join(f'{pct(sum(R[g][k]), len(R[g][k])):8.0f}%' for g in G))
    for k in nums: print(f'  {k:<44}' + ' | '.join(f'{mean(R[g][k]):9.2f}' for g in G))

if mode == 'align':
    # 3. 세기가 달라지는 자리가 구간의 경계와 맞나: 마디 빽빽함을 여덟(넷) 마디 토막으로 묶었을 때 토막끼리의 차이가 설명하는 몫 — 구간에 맞춘 토막 ↔ 몇 마디 밀어 놓은 토막
    def eta(vals, size, off):
        blocks = [vals[i:i + size] for i in range(off, len(vals) - size + 1, size)]
        flat = [x for b in blocks for x in b]
        if len(blocks) < 3: return None
        m = mean(flat); tot = sum((x - m) ** 2 for x in flat)
        if tot <= 0: return None
        return sum(len(b) * (mean(b) - m) ** 2 for b in blocks) / tot
    for size, offs in [(8, [0, 2, 4, 6]), (4, [0, 1, 2, 3])]:
        acc = collections.defaultdict(list)
        for s in solos:
            if any(len(x['bars']) % size for x in s['secs']) or len(s['bars']) < size * 4: continue
            B = barstats(s); v = [B[b]['d'] for b in s['bars']]
            es = [eta(v, size, o) for o in offs]
            if any(e is None for e in es): continue
            for o, e in zip(offs, es): acc[o].append(e)
        print(f'\n{size}마디 토막이 설명하는 몫 (구간이 다 {size}마디의 배수인 솔로 {len(acc[offs[0]])}개): ' + ' · '.join(f'{"구간에 맞춤" if o == 0 else str(o) + "마디 밀기"} {100 * mean(acc[o]):.1f}%' for o in offs))
    # 마디 줄 앞뒤 네 마디의 빽빽함 차이
    G = ['코러스가 바뀌는 줄', '구간이 바뀌는 줄', '구간 안 네 마디 줄', '그 밖의 마디 줄']; D = {g: [] for g in G}
    for s in solos:
        B = barstats(s); bars = s['bars']; info = s['info']
        for i in range(4, len(bars) - 3):
            b = bars[i]; a, z = info[bars[i - 1]], info[b]
            g = G[0] if z['cho'] != a['cho'] else G[1] if z['sec'] != a['sec'] else G[2] if z['k'] % 4 == 0 else G[3]
            D[g].append(mean([B[bars[i + j]]['d'] for j in range(4)]) - mean([B[bars[i - 1 - j]]['d'] for j in range(4)]))
    print('\n마디 줄 앞 네 마디 ↔ 뒤 네 마디의 빽빽함 차이')
    for g in G: x = D[g]; print(f'  {g}: 크기의 가운데값 {st.median([abs(v) for v in x]):.2f} · 0.4 넘게 달라짐 {pct(sum(1 for v in x if abs(v) > 0.4), len(x)):.0f}% · 오름 {pct(sum(1 for v in x if v > 0.4), len(x)):.0f}% · 내림 {pct(sum(1 for v in x if v < -0.4), len(x)):.0f}% (줄 {len(x)})')

if mode == 'fill':
    # 4. 필인: 세기가 오르는 자리 바로 앞 마디가 빽빽한가 (우리 엔진: 고조되는 경계 앞 한 마디를 열에 여덟 넘게 채움) · 코러스 끝 마디 (턴어라운드 필인 열에 셋)
    K = ['오르는 줄 (뒤 네 마디가 0.4 넘게 빽빽)', '내리는 줄 (0.4 넘게 성김)', '그대로인 줄']; R = {k: collections.defaultdict(list) for k in K}
    cho = collections.defaultdict(list)
    for s in solos:
        B = barstats(s); bars = s['bars']; info = s['info']
        byb = collections.defaultdict(list)
        for n in s['notes']: byb[n['bar']].append(n)
        for i in range(5, len(bars) - 3):
            b = bars[i]; pv = bars[i - 1]
            before = mean([B[bars[i - 2 - j]]['d'] for j in range(4)]); after = mean([B[bars[i + j]]['d'] for j in range(4)])  # 앞 = 바로 앞 마디를 뺀 네 마디 (필인 마디 자체가 섞이지 않게)
            k = K[0] if after - before > 0.4 else K[1] if after - before < -0.4 else K[2]
            la = len([n for n in byb[pv] if n['pos'] >= 2])
            R[k]['앞 마디 빽빽함'].append(B[pv]['d']); R[k]['앞 마디가 1.5배 넘게'].append(B[pv]['d'] >= 1.5); R[k]['앞 마디 뒤 두 박에 음 넷 넘게'].append(la >= 4); R[k]['앞 마디가 앞 네 마디보다 0.5 넘게 빽빽 (튀어나온 한 마디)'].append(B[pv]['d'] - before > 0.5)
            if info[b]['cho'] != info[pv]['cho']:
                cho['앞 마디 빽빽함'].append(B[pv]['d']); cho['앞 마디가 1.5배 넘게'].append(B[pv]['d'] >= 1.5); cho['앞 마디 뒤 두 박에 음 넷 넘게'].append(la >= 4); cho['앞 마디가 앞 네 마디보다 0.5 넘게 빽빽 (튀어나온 한 마디)'].append(B[pv]['d'] - before > 0.5)
    for k in K + ['코러스가 바뀌는 줄']:
        r = cho if k == '코러스가 바뀌는 줄' else R[k]
        print(f'  {k} (줄 {len(r["앞 마디 빽빽함"])}): 앞 마디 빽빽함 {mean(r["앞 마디 빽빽함"]):.2f} · 1.5배 넘게 {pct(sum(r["앞 마디가 1.5배 넘게"]), len(r["앞 마디가 1.5배 넘게"])):.0f}% · 뒤 두 박에 음 넷 넘게 {pct(sum(r["앞 마디 뒤 두 박에 음 넷 넘게"]), len(r["앞 마디 뒤 두 박에 음 넷 넘게"])):.0f}% · 튀어나온 한 마디 {pct(sum(r["앞 마디가 앞 네 마디보다 0.5 넘게 빽빽 (튀어나온 한 마디)"]), len(r["앞 마디 빽빽함"])):.0f}%')
