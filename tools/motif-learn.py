"""동기 굴리기 공부 (12-21 회사, docs/guide.md '다음 방향' · '동기 굴리기'): 실제 재즈 솔로에서 연주자가 앞 아이디어를 어떻게 받아 굴리는지 센다.
  python3 -I tools/motif-learn.py            # 세어 보기 (갈래 묶음마다)
  python3 -I tools/motif-learn.py arc        # 곡 한 바퀴 솔로의 모양 (판 짓기용)
  python3 -I tools/motif-learn.py js         # 잼 파트너가 읽는 표 → js/motifdata.js (스윙 · 쿨)
사용자 (12-21): "원래 연주는 같은 동기를 계속 이용해먹어서 뭔가 정갈함이 있었는데 / 우리는 계속 새로운 말을 하니까 어수선한것같긴 했어"
  · "단순히 공부만 하는게 아니라 우리 버전으로 동기를 굴려야하잖아 / 만약에 동기 굴리는데 우리 시스템적인 재료가 부족하다면 만들어나가야해"
- 자료: Weimar Jazz Database (ODbL 1.0)의 전문가 중간 분석(MLA) 아이디어 칸 (sections IDEA). 앞 아이디어를 받는 표시:
  '#' 바로 앞의 변주 · '#+' '#-' 위 · 아래로 옮긴 변주 · '##' 거의 그대로 · '#N' N번째 아이디어를 받음 (더 앞).
  '~'는 받는 표시가 아니다 — 앞 아이디어에 쉬지 않고 바로 붙여 말했다는 표시 (같은 문장 안에서 이어 말함).
  **12-23 밤 바로잡음**: 12-21에는 '~'를 '더 앞의 아이디어를 다시'로 읽어, 닮은 것을 찾아 '더 앞을 받는 몫 14%'로 셌다. tools/phrase-runs.py로 세어 보니 '~' 아이디어는
  앞 아이디어 끝 음에서 가운데 0.67박 뒤에 시작하고 문장을 여는 일이 3%뿐 (표시 없는 아이디어는 2.5박 뒤 · 83%) — 붙임 표시였다. 진짜 '더 앞'은 번호가 적힌 '#N'뿐 (2%).
  고친 몫 (스윙 · 쿨): 바로 앞의 변주 19% (그 가운데 붙여 말한 것 22%) · 더 앞 2% · 새 아이디어 80%
- 변주를 받은 것과 나란히 놓고: 리듬(박 안 자리 · 첫 음에서 잰 시각) · 음정(첫 음 옮김 · 음정 차례 그대로 / 윤곽만) · 코드톤 역할(그 순간 코드의 R · 3 · 5 · 7 · 그 밖) · 박 자리 · 코드가 바뀌었나
- 4/4 솔로만, 프리 재즈는 뺀다. 갈래 묶음: 스윙 · 쿨 / 비밥 갈래(비밥 · 하드밥 · 포스트밥 · 퓨전) / 트래디셔널
"""
import sys, os, sqlite3, collections, statistics as st, re

DB = next((a for a in sys.argv[1:] if a.endswith('.db')), os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db'))
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
GROUP = {'SWING': 'swingcool', 'COOL': 'swingcool', 'BEBOP': 'bebopfam', 'HARDBOP': 'bebopfam', 'POSTBOP': 'bebopfam', 'FUSION': 'bebopfam', 'TRADITIONAL': 'trad'}


def chord_of(s):
    """코드 글 → (근음 pc, 코드톤 반음들 R 3 5 7) · 못 읽으면 None (ct-learn.py와 같은 뜻으로 줄인 것)"""
    if not s or s.upper().startswith('NC'):
        return None
    s = s.split('/')[0]
    m = re.match(r'^([A-G])([#b]?)(.*)$', s)
    if not m:
        return None
    r = (PC[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)) % 12
    q = m.group(3)
    if q.startswith('m7b5'):
        return r, [0, 3, 6, 10]
    if q.startswith('o'):
        return r, [0, 3, 6, 9]
    if q.startswith('-j7'):
        return r, [0, 3, 7, 11]
    if q.startswith('-6'):
        return r, [0, 3, 7, 9]
    if q.startswith('-'):
        return r, [0, 3, 7, 10]
    if q.startswith('j7') or q.startswith('maj'):
        return r, [0, 4, 7, 11]
    if q.startswith('6'):
        return r, [0, 4, 7, 9]
    if q.startswith('sus') or '7sus' in q:
        return r, [0, 5, 7, 10]
    if q.startswith('+'):
        return r, [0, 4, 8, 10]
    if q.startswith('7') or q.startswith('9') or q.startswith('13') or q.startswith('alt'):
        return r, [0, 4, 7, 10]
    return r, [0, 4, 7]


def parse_label(v):
    """'~#-lick' → (앞에 바로 붙었나 '~', '#' 갈래 ('' · '#' · '##' · '#+' · '#-'), 몸 갈래 lick/line/melody …, 번호 참조 N 또는 None)
    '#16lick'의 16은 그 솔로의 16번째 아이디어를 받는다는 뜻 (바로 앞이 아니다)"""
    t = v.startswith('~')
    x = v[1:] if t else v
    m = re.match(r'^(##|#)(\d+)?([+-])?(.*)$', x)
    if m:
        h = m.group(1) + (m.group(3) or '')
        num = int(m.group(2)) if m.group(2) else None
        body = m.group(4)
    else:
        h, num, body = '', None, x
    if '->' in body:
        body = body.split('->')[-1]
    kind = re.split(r'[_:]', body)[0] or 'x'
    return t, h, kind, num


def load(db):
    c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
    solos = {}
    for mid, perf, style, sig, cc, tempo in c.execute('select melid, performer, style, signature, chorus_count, avgtempo from solo_info'):
        if style == 'FREE' or (sig and sig != '4/4'):
            continue
        solos[mid] = {'perf': perf, 'style': style, 'group': GROUP.get(style, 'other'), 'cc': cc, 'tempo': tempo, 'notes': [], 'beats': [], 'ideas': [], 'phrases': []}
    for mid, on, p, d, bar, beat, tat, div, bd in c.execute('select melid, onset, pitch, duration, bar, beat, tatum, division, beatdur from melody order by melid, eventid'):
        if mid in solos:
            pos = (beat - 1) + ((tat - 1) / div if div else 0)
            solos[mid]['notes'].append({'on': on, 'p': int(p), 'd': d, 'bar': bar, 'pos': pos, 'bd': bd or 0.5, 'at': bar * 4 + pos})
    for mid, on, bar, beat, ch, chorus in c.execute('select melid, onset, bar, beat, chord, chorus_id from beats order by melid, onset'):
        if mid in solos:
            solos[mid]['beats'].append((bar * 4 + (beat - 1), ch, chorus))
    for mid, typ, s, e, v in c.execute("select melid, type, start, end, value from sections where type in ('IDEA', 'PHRASE') order by melid, start"):
        if mid in solos:
            solos[mid]['ideas' if typ == 'IDEA' else 'phrases'].append((s, e, v))
    # 음마다 그 순간 코드 (박의 코드를 앞으로 채워서)
    for so in solos.values():
        cur = None
        bt = []
        for at, ch, chorus in so['beats']:
            if ch:
                cur = chord_of(ch)
            bt.append((at, cur, chorus))
        j = 0
        for n in so['notes']:
            while j + 1 < len(bt) and bt[j + 1][0] <= n['at'] + 1e-6:
                j += 1
            n['ch'] = bt[j][1] if bt else None
            n['chorus'] = bt[j][2] if bt else None
            if n['ch']:
                r, tones = n['ch']
                rel = (n['p'] - r) % 12
                n['role'] = tones.index(rel) if rel in tones else 'x'
            else:
                n['role'] = None
    return solos


def unit_notes(so, s, e):
    return so['notes'][s:e + 1]


def compare(R, V):
    """받은 것 R ↔ 변주 V (음 목록)"""
    out = {}
    out['n_ratio'] = len(V) / max(1, len(R))
    out['dt'] = V[0]['at'] - R[0]['at']
    out['same_pos'] = abs((V[0]['pos'] % 4) - (R[0]['pos'] % 4)) < 1 / 12 + 1e-6
    out['bar_gap'] = V[0]['bar'] - R[0]['bar']
    # 리듬: 가장 잘 겹치게 민 뒤(앞에 음이 붙거나 빠져도), 반 박의 1/4 안이면 같은 자리로 (짧은 음 차이는 연주의 흔들림)
    rr = [(n['at'] - R[0]['at']) * 12 for n in R]
    rv = [(n['at'] - V[0]['at']) * 12 for n in V]
    best, off = 0, 0
    for a in rr[:4]:
        for b in rv[:4]:
            sh = a - b
            hit = sum(1 for y in rv if any(abs(y + sh - x) <= 1.5 for x in rr))
            if hit > best:
                best, off = hit, sh
    out['rhythm'] = best / max(len(rr), len(rv))
    out['off'] = off
    m = min(len(R), len(V))
    out['T'] = V[0]['p'] - R[0]['p']
    ir = [R[k + 1]['p'] - R[k]['p'] for k in range(m - 1)]
    iv = [V[k + 1]['p'] - V[k]['p'] for k in range(m - 1)]
    sg = lambda x: (x > 0) - (x < 0)
    out['exact'] = (sum(1 for a, b in zip(ir, iv) if a == b) / len(ir)) if ir else 1.0
    out['contour'] = (sum(1 for a, b in zip(ir, iv) if sg(a) == sg(b)) / len(ir)) if ir else 1.0
    out['near'] = (sum(1 for a, b in zip(ir, iv) if abs(a - b) <= 1) / len(ir)) if ir else 1.0
    roles = [(a['role'], b['role']) for a, b in zip(R[:m], V[:m]) if a['role'] is not None and b['role'] is not None]
    out['role'] = (sum(1 for a, b in roles if a == b) / len(roles)) if roles else None
    out['chg'] = (R[0]['ch'] or (None,))[0] != (V[0]['ch'] or (None,))[0] or (R[0]['ch'] and V[0]['ch'] and R[0]['ch'][1] != V[0]['ch'][1])
    head = 0
    for a, b in zip(ir, iv):
        if a == b:
            head += 1
        else:
            break
    out['head'] = head
    return out


def classify(x):
    """변주 갈래 (앞에서부터): 그대로 · 옮기기(시퀀스) · 코드에 맞춰 같은 역할 · 리듬만 · 앞만 따오기(끝 바꾸기) · 윤곽만 · 그 밖"""
    if x['rhythm'] >= 0.7 and x['exact'] >= 0.8 and x['T'] == 0:
        return 'repeat'
    if x['rhythm'] >= 0.6 and x['exact'] >= 0.8:
        return 'transpose'
    if x['rhythm'] >= 0.6 and x['role'] is not None and x['role'] >= 0.7:
        return 'fit'
    if x['rhythm'] >= 0.6 and x['near'] >= 0.7:
        return 'bend'
    if x['head'] >= 2 and x['n_ratio'] >= 0.5:
        return 'head'
    if x['rhythm'] >= 0.6:
        return 'rhythm'
    if x['contour'] >= 0.75:
        return 'contour'
    return 'other'


def pct(cnt, keys=None):
    tot = sum(cnt.values()) or 1
    keys = keys or [k for k, _ in cnt.most_common()]
    return {k: round(100 * cnt[k] / tot, 1) for k in keys}


def main():
    solos = load(DB)
    print(f'솔로 {len(solos)}')
    by = collections.defaultdict(lambda: collections.Counter())
    chains = collections.defaultdict(collections.Counter)
    pairs = collections.defaultdict(list)
    kinds_new = collections.defaultdict(collections.Counter)
    for mid, so in solos.items():
        g = so['group']
        units = []
        for s, e, v in so['ideas']:
            ns = unit_notes(so, s, e)
            if not ns:
                continue
            t, h, kind, num = parse_label(v)
            units.append({'ns': ns, 't': t, 'h': h, 'kind': kind, 'v': v, 'num': num})
        run = 0
        for k, u in enumerate(units):
            ref = None
            far = bool(u['h']) and u['num'] is not None and 0 < u['num'] < k  # 번호 참조 (1부터): 바로 앞이 아닌 더 앞의 아이디어
            if far:
                ref = units[u['num'] - 1]
            elif u['h'] and k > 0:
                ref = units[k - 1]
            lab = ('N' if far else '') + (u['h'] or '')  # 'N…' = 더 앞 (번호). '~'(붙임)는 받는 표시가 아니라서 안 센다
            by[g][lab or 'new'] += 1
            by['all'][lab or 'new'] += 1
            if not lab:
                kinds_new[g][u['kind']] += 1
            if u['h'] and not far:
                run += 1
            else:
                if run:
                    chains[g][min(run, 5)] += 1
                run = 0
            if ref:
                x = compare(ref['ns'], u['ns'])
                x['lab'] = lab
                x['cls'] = classify(x)
                x['k_gap'] = None
                pairs[g].append(x)
                pairs['all'].append(x)
        if run:
            chains[g][min(run, 5)] += 1
    for g in ('swingcool', 'bebopfam', 'trad', 'all'):
        cnt = by[g]
        tot = sum(cnt.values())
        back = tot - cnt['new']
        print(f'\n== {g}: 아이디어 {tot} · 앞을 받는 것 {100*back/max(1,tot):.1f}% · 표시 몫', pct(cnt))
        if g in chains:
            print('   바로 앞 변주가 이어지는 줄 길이 (1 ~ 5+):', pct(chains[g], [1, 2, 3, 4, 5]))
        P = pairs[g]
        if not P:
            continue
        P1 = [x for x in P if not x['lab'].startswith('N')]
        P2 = [x for x in P if x['lab'].startswith('N')]
        for name, Q in (('바로 앞 (#)', P1), ('더 앞 (#N)', P2)):
            if not Q:
                continue
            cls = collections.Counter(x['cls'] for x in Q)
            print(f'   {name} {len(Q)}쌍 · 갈래', pct(cls, ['repeat', 'transpose', 'fit', 'bend', 'head', 'rhythm', 'contour', 'other']))
            print(f'      리듬 같음(0.6 넘게) {100*sum(1 for x in Q if x["rhythm"] >= 0.6)/len(Q):.0f}% · 박 자리 같음 {100*sum(1 for x in Q if x["same_pos"])/len(Q):.0f}% · 코드 바뀜 {100*sum(1 for x in Q if x["chg"])/len(Q):.0f}%'
                  f' · 시작 사이 박 가운데 {st.median([x["dt"] for x in Q]):.1f} · 마디 사이 {collections.Counter(min(4, max(0, x["bar_gap"])) for x in Q).most_common(5)}')
            tb = collections.Counter('0' if x['T'] == 0 else '±1-2' if abs(x['T']) <= 2 else '±3-4' if abs(x['T']) <= 4 else '±5-7' if abs(x['T']) <= 7 else '8+' for x in Q)
            print(f'      첫 음 옮김', pct(tb, ['0', '±1-2', '±3-4', '±5-7', '8+']), f'· 음 수 비 가운데 {st.median([x["n_ratio"] for x in Q]):.2f}')
            ch = [x for x in Q if x['chg'] and x['rhythm'] >= 0.6]
            if ch:
                print(f'      코드가 바뀌고 리듬이 같은 {len(ch)}쌍: 음정 그대로 {100*sum(1 for x in ch if x["exact"] >= 0.8)/len(ch):.0f}% · 코드톤 역할 그대로 {100*sum(1 for x in ch if x["role"] is not None and x["role"] >= 0.7)/len(ch):.0f}%'
                      f' · 윤곽만 {100*sum(1 for x in ch if x["contour"] >= 0.75 and x["exact"] < 0.8)/len(ch):.0f}%')
        print('   새 아이디어 갈래', pct(kinds_new[g]) if g in kinds_new else '')





def arc(solos):
    """한 판의 모양 (판 짓기용): 곡 한 바퀴 솔로를 여덟 토막으로 — 빽빽함 · 높이 · 긴 음 · 쉼 · 앞을 받는 아이디어 몫, 꼭대기 자리, 첫머리 · 끝맺음"""
    for G in ('swingcool', 'all'):
        seg = collections.defaultdict(lambda: collections.defaultdict(list))
        peak_at, first_bar, last_len, last_deg, last_pos, end_gap, first_kind = [], [], [], collections.Counter(), collections.Counter(), [], collections.Counter()
        n = 0
        for mid, so in solos.items():
            if G != 'all' and so['group'] != G:
                continue
            if so['cc'] != 1 or len(so['notes']) < 30:
                continue
            N = so['notes']
            b0 = min(x['bar'] for x in N)
            b1 = max(x['bar'] for x in N)
            bars = b1 - b0 + 1
            if bars < 10 or bars > 40:
                continue
            n += 1
            ps = [x['p'] for x in N]
            mean = st.mean(ps)
            refs = set()
            for s, e, v in so['ideas']:
                t, h, kind, num = parse_label(v)
                if (t or h) and s < len(N):
                    refs.update(range(s, min(e + 1, len(N))))
            for i, x in enumerate(N):
                k = min(7, int(8 * (x['bar'] - b0) / bars))
                seg[k]['n'].append(1)
                seg[k]['p'].append(x['p'] - mean)
                seg[k]['long'].append(1 if x['d'] / max(0.05, x['bd']) >= 1.0 else 0)
                seg[k]['ref'].append(1 if i in refs else 0)
            pk = max(range(len(N)), key=lambda i: N[i]['p'])
            peak_at.append((N[pk]['bar'] - b0) / bars)
            first_bar.append(N[0]['bar'] - b0 + N[0]['pos'] / 4)
            z = N[-1]
            last_len.append(z['d'] / max(0.05, z['bd']))
            last_pos[round(z['pos'] * 2) / 2] += 1
            if z['ch']:
                last_deg[{0: '1', 3: 'b3', 4: '3', 7: '5', 9: '6', 10: 'b7', 11: '7', 2: '9', 5: '11'}.get((z['p'] - z['ch'][0]) % 12, 'x')] += 1
            end_gap.append(b1 - z['bar'])
            if so['ideas']:
                first_kind[parse_label(so['ideas'][0][2])[2]] += 1
        if not n:
            continue
        print(f'\n== {G} · 곡 한 바퀴 솔로 {n}개 (10 ~ 40마디)')
        rows = []
        for k in range(8):
            S = seg[k]
            rows.append(f"{k+1}: 음 {sum(S['n'])/max(1,n):.0f} · 높이 {st.mean(S['p']):+.1f} · 긴 음 {100*st.mean(S['long']):.0f}% · 받는 아이디어 {100*st.mean(S['ref']):.0f}%")
        print('   토막 (1 ~ 8):\n     ' + '\n     '.join(rows))
        q = lambda xs: [round(sorted(xs)[int(f * (len(xs) - 1))], 2) for f in (0.25, 0.5, 0.75)]
        print(f'   가장 높은 음 자리 (솔로 안 비율) 사분위 {q(peak_at)} · 첫 음 마디 {q(first_bar)} · 끝 음 길이(박) {q(last_len)}')
        print(f'   끝 음 도수 {pct(last_deg)} · 끝 음 박 안 자리 {pct(last_pos)} · 첫 아이디어 갈래 {pct(first_kind)}')


def make_js(solos, group='swingcool'):
    """엔진이 읽는 표 → js/motifdata.js (손으로 고치지 않음): 받는 몫 (바로 앞 · 더 앞) · 이어 받는 줄 길이 · 첫 음 옮김 · 변주 갈래 · 솔로 안 토막마다 받는 몫 · 문장 안 자리마다 받는 몫
    12-23 밤: '~'는 붙임 표시라 받는 것으로 안 센다 (위 머리글). 더 앞 = 번호 참조('#N')만 — 스윙 · 쿨에 58개뿐이라 그 옮김 · 갈래 몫은 모든 갈래의 번호 참조(247개)에서"""
    import json
    cnt = collections.Counter(); chains = collections.Counter(); T = {'imm': collections.Counter(), 'far': collections.Counter()}; ops = {'imm': collections.Counter(), 'far': collections.Counter()}
    segs = collections.defaultdict(lambda: [0, 0])
    pos = {'open': [0, 0], 'in': [0, 0]}; glue = [0, 0]; back = []
    for mid, so in solos.items():
        units = []
        for s0, e0, v in so['ideas']:
            ns = unit_notes(so, s0, e0)
            if ns:
                t, h, kind, num = parse_label(v)
                units.append({'ns': ns, 'glue': t, 'h': h, 'num': num, 's': s0})
        if not units:
            continue
        ph_start = set(s0 for s0, e0, v in so['phrases'])
        b0 = units[0]['ns'][0]['bar']; b1 = units[-1]['ns'][-1]['bar']
        run = 0
        for k, u in enumerate(units):
            ref, typ = None, None
            if u['h'] and u['num'] is not None and 0 < u['num'] < k:
                ref = units[u['num'] - 1]; typ = 'far'
            elif u['h'] and k:
                ref = units[k - 1]; typ = 'imm'
            if typ == 'far' and ref:  # 더 앞의 옮김 · 갈래는 모든 갈래에서 (스윙 · 쿨만으로는 적다)
                x = compare(ref['ns'], u['ns']); a = abs(x['T'])
                T['far'][0 if a == 0 else 1 if a <= 2 else 2 if a <= 4 else 3 if a <= 7 else 4] += 1
                ops['far'][classify(x)] += 1
                back.append(u['ns'][0]['at'] - ref['ns'][0]['at'])
            if so['group'] != group:
                continue
            cnt[typ or 'new'] += 1
            sg = min(7, int(8 * (u['ns'][0]['bar'] - b0) / max(1, b1 - b0 + 1)))
            segs[sg][0] += 1 if ref else 0; segs[sg][1] += 1
            pk = 'open' if u['s'] in ph_start else 'in'
            pos[pk][1] += 1; pos[pk][0] += typ == 'imm'
            if typ == 'imm':
                glue[1] += 1; glue[0] += bool(u['glue'])
                run += 1
            else:
                if run:
                    chains[min(run, 4)] += 1
                run = 0
            if typ == 'imm' and ref:
                x = compare(ref['ns'], u['ns'])
                a = abs(x['T'])
                T[typ][0 if a == 0 else 1 if a <= 2 else 2 if a <= 4 else 3 if a <= 7 else 4] += 1
                ops[typ][classify(x)] += 1
        if run and so['group'] == group:
            chains[min(run, 4)] += 1
    tot = sum(cnt.values())
    norm = lambda c, keys: [[k, round(c[k] / max(1, sum(c[x] for x in keys)), 3)] for k in keys]
    OPS = ['rhythm', 'contour', 'head', 'bend', 'transpose', 'fit', 'repeat']
    imm = cnt['imm'] / tot
    out = {'group': group, 'ideas': tot, 'imm': round(imm, 3), 'far': round(cnt['far'] / tot, 3),
           'chain': norm(chains, [1, 2, 3, 4]), 'T': {k: norm(T[k], [0, 1, 2, 3, 4]) for k in T}, 'Tsize': [[0, 0], [1, 2], [3, 4], [5, 7], [8, 12]],
           'ops': {k: norm(ops[k], OPS) for k in ops}, 'seg': [round(segs[k][0] / max(1, segs[k][1]), 3) for k in range(8)],
           'pos': [round(pos['open'][0] / max(1, pos['open'][1]) / imm, 3), round(pos['in'][0] / max(1, pos['in'][1]) / imm, 3)],
           'glue': round(glue[0] / max(1, glue[1]), 3), 'farBack': round(st.median(back)) if back else 64}
    js = ('/* 동기 굴리기 표: tools/motif-learn.py가 실제 재즈 솔로(Weimar Jazz Database · ODbL, 전문가 아이디어 표시)에서 뽑는다 (손으로 고치지 않음).\n'
          ' * imm · far = 아이디어가 바로 앞 · 더 앞(번호로 적힌 것)의 아이디어를 받는 몫 · chain = 바로 앞을 잇따라 받는 줄 길이 · T = 첫 음 옮김 칸(Tsize 반음) 몫 ·\n'
          ' * ops = 변주 갈래 몫 (rhythm 리듬 그대로 · contour 윤곽 그대로 · head 앞만 · bend 조금 휜 같은 모양 · transpose 그대로 옮기기 · fit 같은 도수 · repeat 그대로) · seg = 솔로 여덟 토막마다 받는 몫 ·\n'
          ' * pos = 문장을 여는 아이디어 · 문장 안에서 시작하는 아이디어가 바로 앞을 받는 몫 (imm의 몇 배) · glue = 바로 앞의 변주 가운데 쉬지 않고 붙여 말한 몫 · farBack = 더 앞을 받을 때 몇 박 앞인가 (가운데).\n'
          " * 12-23 밤: '~' 표시는 '더 앞을 받음'이 아니라 '앞에 바로 붙음'이었다 — far 0.144 → 번호 참조만 (motif-learn.py 머리글) */\n"
          '(function (root) {\n  root.TT = root.TT || {};\n  root.TT.motifData = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
    open(os.path.join('js', 'motifdata.js'), 'w', encoding='utf-8', newline='\r\n').write(js)
    print('js/motifdata.js', out)


if __name__ == '__main__':
    cmd = sys.argv[-1] if len(sys.argv) > 1 else ''
    if cmd == 'arc':
        arc(load(DB))
    elif cmd == 'js':
        make_js(load(DB))
    else:
        main()
