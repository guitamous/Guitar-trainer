"""문장 설계도 3단계 공부 — 빠른 줄 · 동기가 문장의 어디에 오나 (12-23 밤 집, docs/guide.md '문장 설계도 3단계')
  python3 -I tools/phrase-runs.py          # 실제 솔로 ↔ 잼 파트너 나란히
  python3 -I tools/phrase-runs.py real     # 실제 솔로만
  python3 -I tools/phrase-runs.py gen      # 잼 파트너만 (node로 js/guide.js를 앱처럼 돌린다)
  python3 -I tools/phrase-runs.py steps    # 빠른 줄의 걸음 · 들어가기 · 실어 나르기: 실제 ↔ 잼 파트너 뼈대(자리표시) ↔ [연주] (12-23 밤 '빠른 줄을 [사이 음]과 엮기' · '단계')
사용자 (12-23): "문장짜임 이따가 나 쉴때 셀프로 만들어주면 되겠다!" → "그러면 문장짜임 제대로 한번 마무리지어보자 시작!"
- 이 공부 전의 잼 파트너는 빠른 줄(16분 줄 · 셋잇단 시퀀스)을 마디마다 주사위로(흐름의 세기만큼), 동기 변주를 아이디어마다 주사위로 놓았다. 문장(숨에서 숨까지)의 어디인지는 안 봤다.
  이 도구로 세어서 만든 것: 줄을 앞 음 곁에서 출발시켜 실어 나르기 · 문장을 여는 줄 · 닫는 줄 · 잇따르는 줄 · 동기 표 바로잡기 · 문장 안 자리마다 받는 몫 (docs/guide.md).
- 여기서 세는 것 (문장 = 실제는 전문가가 끊은 문장 · 잼 파트너는 설계도의 문장 표시 ps · pe):
  빠른 줄 = 8분보다 빠른 음이 잇따르는 줄 (시작 사이가 0.4박 아래인 걸음이 셋 넘게 잇따름 → 음 넷부터. 가운데 걸음 0.29박 아래면 16분 갈래 · 아니면 셋잇단 갈래).
    문장 가운데 빠른 줄이 든 몫 (문장 길이마다) · 한 문장에 몇 개 · 줄 길이 · 문장 안 자리 (시간으로 0 ~ 1, 같은 문장의 아무 자리에 놓은 것과 견줌) ·
    문장을 여는가 · 닫는가 · 줄 뒤에 무엇이 오나 (긴 음 · 문장 끝) · 줄의 방향 · 문장의 꼭대기와 어느 쪽인가.
  동기 = 전문가 아이디어 표시 가운데 앞을 받는 것 ('#' 갈래 = 바로 앞의 변주 · '#N' = N번째 아이디어를 받음). '~'는 받는 표시가 아니라 앞 아이디어에 바로 붙여 말했다는 표시 (여기서 세어 보고 바로잡음).
    변주가 문장을 여는가 · 문장 안 어디서 시작하나 · 받은 아이디어가 같은 문장 안인가 · 변주가 문장 하나를 통째로 차지하나 · 문장을 여는 아이디어와 문장 안 아이디어 가운데 변주의 몫.
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/motif-learn.py load). 음은 저장소에 안 남기고 센 수만 찍는다.
"""
import sys, os, json, random, subprocess, importlib.util, collections, statistics as st
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8', errors='replace')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_spec = importlib.util.spec_from_file_location('motif_learn', os.path.join(HERE, 'motif-learn.py')); ML = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ML)
DB = ML.DB if os.path.exists(ML.DB) else os.path.join(ROOT, ML.DB)
FAST = 0.4      # 이 박 아래 걸음 = 8분보다 빠름
RUN_MIN = 3     # 빠른 걸음이 이만큼 잇따르면 빠른 줄 (음 넷)
SEED = 20261223


def med(xs): return st.median(xs) if xs else float('nan')
def pc(n, d): return f'{100 * n / d:.0f}%' if d else '–'
def share(xs, f): return pc(sum(1 for x in xs if f(x)), len(xs))
def dist(xs, edges, labels):
    c = [0] * len(labels)
    for x in xs:
        for k in range(len(labels)):
            if edges[k] <= x < edges[k + 1]: c[k] += 1; break
    return ' · '.join(f'{l} {pc(v, len(xs))}' for l, v in zip(labels, c))


def find_runs(ns):
    """ns: 한 문장의 음들 (at 박 · p 높이). → 빠른 줄 [(첫 음 번호, 끝 음 번호(내려앉는 음), 갈래)]"""
    out = []; i = 0; N = len(ns)
    while i < N - 1:
        j = i
        while j < N - 1 and ns[j + 1]['at'] - ns[j]['at'] <= FAST + 1e-9 and ns[j + 1]['at'] - ns[j]['at'] > 1e-9: j += 1
        if j - i >= RUN_MIN:
            iv = [ns[k + 1]['at'] - ns[k]['at'] for k in range(i, j)]
            out.append((i, j, '16' if med(iv) <= 0.29 else '3'))
        i = max(j, i + 1)
    return out


def phrase_stats(P, rnd, label, tempo_of=None):
    """P: 문장 목록 [{ns, tempo}] → 빠른 줄 숫자 (글 줄들)"""
    L = []
    P = [p for p in P if len(p['ns']) >= 2]
    for p in P:
        ns = p['ns']; p['t0'] = ns[0]['at']; p['t1'] = max(ns[-1]['at'] + ns[-1].get('len', 0.5), ns[-1]['at'] + 0.25); p['beats'] = p['t1'] - p['t0']; p['runs'] = find_runs(ns)
    nP = len(P); R = [(p, r) for p in P for r in p['runs']]
    tot_notes = sum(len(p['ns']) for p in P); run_notes = sum(r[1] - r[0] + 1 for _, r in R); tot_beats = sum(p['beats'] for p in P)
    L.append(f'■ {label}: 문장 {nP} · 음 {tot_notes} · 빠른 줄 {len(R)} (16분 갈래 {pc(sum(1 for _, r in R if r[2] == "16"), len(R))}) · 빠른 줄에 든 음 {pc(run_notes, tot_notes)} · 말하는 100박마다 {100 * len(R) / max(1, tot_beats):.1f}개')
    if not R: return L
    cls = lambda b: 0 if b < 4 else 1 if b < 8 else 2 if b < 16 else 3
    names = ['4박 아래', '4 ~ 8박', '8 ~ 16박', '16박 넘게']
    by = collections.defaultdict(list)
    for p in P: by[cls(p['beats'])].append(p)
    L.append('  빠른 줄이 든 문장: ' + ' · '.join(f'{names[k]} {pc(sum(1 for p in by[k] if p["runs"]), len(by[k]))} (문장 {len(by[k])})' for k in range(4)) + f' · 전부 {pc(sum(1 for p in P if p["runs"]), nP)}')
    cnt = collections.Counter(min(3, len(p['runs'])) for p in P if p['beats'] >= 8)
    n8 = sum(cnt.values())
    L.append('  8박 넘는 문장 하나에 빠른 줄: ' + ' · '.join(f'{k}{"+" if k == 3 else ""}개 {pc(cnt[k], n8)}' for k in range(4)))
    ln = [r[1] - r[0] + 1 for _, r in R]; lb = [p['ns'][r[1]]['at'] - p['ns'][r[0]]['at'] for p, r in R]
    L.append(f'  줄 길이: 음 가운데 {med(ln):.0f} (' + dist(ln, [4, 5, 6, 8, 10, 14, 999], ['4', '5', '6 ~ 7', '8 ~ 9', '10 ~ 13', '14+']) + f') · 박 가운데 {med(lb):.2f}')
    # 문장 안 자리 (시간): 줄 첫 음 · 내려앉는 음. 견줄 것 = 같은 문장에서 같은 음 수의 줄을 아무 자리에
    pos0, pos1, rb0, rb1 = [], [], [], []
    for p, r in R:
        ns = p['ns']; D = max(1e-6, ns[-1]['at'] - ns[0]['at'])
        if len(ns) - (r[1] - r[0] + 1) < 2: continue  # 문장이 줄 하나뿐이면 자리를 못 잰다
        pos0.append((ns[r[0]]['at'] - ns[0]['at']) / D); pos1.append((ns[r[1]]['at'] - ns[0]['at']) / D)
        for _ in range(8):
            s = rnd.randrange(0, len(ns) - (r[1] - r[0]))
            rb0.append((ns[s]['at'] - ns[0]['at']) / D); rb1.append((ns[s + r[1] - r[0]]['at'] - ns[0]['at']) / D)
    th = lambda xs: ' · '.join(f'{n} {pc(sum(1 for x in xs if a <= x < b), len(xs))}' for n, a, b in (('앞', -1, 1 / 3), ('가운데', 1 / 3, 2 / 3), ('뒤', 2 / 3, 9)))
    L.append(f'  줄이 시작하는 자리 (문장 시간 0 ~ 1): 가운데값 {med(pos0):.2f} (아무 자리 {med(rb0):.2f}) · {th(pos0)} (아무 자리 {th(rb0)})')
    L.append(f'  줄이 내려앉는 자리: 가운데값 {med(pos1):.2f} (아무 자리 {med(rb1):.2f}) · {th(pos1)} (아무 자리 {th(rb1)})')
    op = sum(1 for p, r in R if r[0] == 0); cl = sum(1 for p, r in R if r[1] >= len(p['ns']) - 1); cl2 = sum(1 for p, r in R if r[1] >= len(p['ns']) - 2)
    whole = sum(1 for p, r in R if r[0] == 0 and r[1] >= len(p['ns']) - 2)
    # 아무 자리라면
    ob = cb = n_b = 0
    for p, r in R:
        ns = p['ns']; m = r[1] - r[0]
        if len(ns) - m < 1: continue
        k = len(ns) - m; n_b += 1; ob += 1 / k; cb += 1 / k
    L.append(f'  줄이 문장 첫 음에서 시작 {pc(op, len(R))} (아무 자리 {pc(ob, n_b)}) · 줄의 내려앉는 음이 문장 끝 음 {pc(cl, len(R))} (아무 자리 {pc(cb, n_b)}) · 끝 음이나 그 앞 음 {pc(cl2, len(R))} · 문장이 통째로 줄 하나 {pc(whole, len(R))}')
    # 줄 앞 · 뒤
    aft, bef, aft_end = [], [], 0
    for p, r in R:
        ns = p['ns']
        if r[1] + 1 < len(ns): aft.append(ns[r[1] + 1]['at'] - ns[r[1]]['at'])
        else: aft_end += 1
        if r[0] > 0: bef.append(ns[r[0]]['at'] - ns[r[0] - 1]['at'])
    L.append(f'  줄 뒤: 내려앉는 음이 문장 끝 {pc(aft_end, len(R))} · 아니면 그 음에서 다음 음까지 가운데 {med(aft):.2f}박 (' + dist(aft, [0, 0.55, 1.05, 2.05, 99], ['8분', '4분까지', '2분까지', '더 길게']) + f') · 줄 앞 음에서 줄 첫 음까지 가운데 {med(bef):.2f}박 (' + dist(bef, [0, 0.55, 1.05, 2.05, 99], ['8분', '4분까지', '2분까지', '더 길게']) + ')')
    # 방향 · 모양
    net = [p['ns'][r[1]]['p'] - p['ns'][r[0]]['p'] for p, r in R]
    def shape(ps):
        d = ps[-1] - ps[0]; hi = max(ps); lo = min(ps); up = hi - max(ps[0], ps[-1]); dn = min(ps[0], ps[-1]) - lo
        if up >= 3 and up >= dn: return '산'
        if dn >= 3: return '골짜기'
        return '오름' if d >= 3 else '내림' if d <= -3 else '제자리'
    shp = collections.Counter(shape([n['p'] for n in p['ns'][r[0]:r[1] + 1]]) for p, r in R)
    L.append('  줄의 모양: ' + ' · '.join(f'{k} {pc(shp[k], len(R))}' for k in ('오름', '내림', '산', '골짜기', '제자리')) + f' · 끝 − 첫 가운데 {med(net):+.0f} · 오르내린 폭 가운데 {med([max(n["p"] for n in p["ns"][r[0]:r[1] + 1]) - min(n["p"] for n in p["ns"][r[0]:r[1] + 1]) for p, r in R]):.0f}반음')
    # 문장 꼭대기와: 줄 안에 문장의 가장 높은 음 · 줄 앞 · 줄 뒤
    rel = collections.Counter(); relb = collections.Counter(); lowin = 0; n_rel = 0; dir_by = collections.defaultdict(list)
    for p, r in R:
        ns = p['ns']; ps = [n['p'] for n in ns]
        if len(ns) - (r[1] - r[0] + 1) < 2 or max(ps) == min(ps): continue
        hi = ps.index(max(ps)); lo = ps.index(min(ps)); n_rel += 1
        k = '줄 안' if r[0] <= hi <= r[1] else '줄 뒤' if hi > r[1] else '줄 앞'
        rel[k] += 1; lowin += r[0] <= lo <= r[1]
        dir_by[k].append(ps[r[1]] - ps[r[0]])
        for _ in range(8):
            s = rnd.randrange(0, len(ns) - (r[1] - r[0])); e = s + r[1] - r[0]
            relb['줄 안' if s <= hi <= e else '줄 뒤' if hi > e else '줄 앞'] += 1
    tb = sum(relb.values())
    L.append('  문장의 가장 높은 음이: ' + ' · '.join(f'{k} {pc(rel[k], n_rel)} (아무 자리 {pc(relb[k], tb)})' for k in ('줄 안', '줄 뒤', '줄 앞')) + f' · 가장 낮은 음이 줄 안 {pc(lowin, n_rel)}')
    L.append('  꼭대기가 어디냐에 따라 줄이 오르는 몫 (끝 > 첫): ' + ' · '.join(f'{k} {share(dir_by[k], lambda x: x > 0)}' for k in ('줄 안', '줄 뒤', '줄 앞')))
    # 한 문장에 둘 넘게: 줄 사이
    gaps = []
    for p in P:
        for a, b in zip(p['runs'], p['runs'][1:]): gaps.append(p['ns'][b[0]]['at'] - p['ns'][a[1]]['at'])
    if gaps: L.append(f'  한 문장 안 줄과 줄 사이 (내려앉은 음 → 다음 줄 첫 음): 가운데 {med(gaps):.1f}박 · ' + dist(gaps, [0, 0.55, 1.05, 2.05, 4.05, 999], ['반 박 안', '1박 안', '2박 안', '4박 안', '더 멀리']))
    # 긴 문장(8박 넘게)에서만: 자리를 시간으로 (견줄 것 = 같은 길이의 줄을 문장 시간 안 아무 데나)
    Lg = [p for p in P if p['beats'] >= 8 and len(p['ns']) >= 6]
    RL = [(p, r) for p in Lg for r in p['runs']]
    if RL:
        s0, s1, b0, b1 = [], [], [], []; opn = cls_ = 0; eo = ec = 0.0
        for p, r in RL:
            ns = p['ns']; D = max(1e-6, ns[-1]['at'] - ns[0]['at']); d = ns[r[1]]['at'] - ns[r[0]]['at']
            s0.append((ns[r[0]]['at'] - ns[0]['at']) / D); s1.append((ns[r[1]]['at'] - ns[0]['at']) / D)
            opn += ns[r[0]]['at'] - ns[0]['at'] <= 0.5 + 1e-9; cls_ += ns[-1]['at'] - ns[r[1]]['at'] <= 0.5 + 1e-9
            room = max(1e-6, D - d); eo += min(1, 0.5 / room); ec += min(1, 0.5 / room)
            for _ in range(8):
                u = rnd.random() * room; b0.append(u / D); b1.append((u + d) / D)
        six = lambda xs: ' '.join(f'{100 * sum(1 for x in xs if k / 6 <= x < (k + 1) / 6 or (k == 5 and x >= 1)) / len(xs):.0f}' for k in range(6))
        L.append(f'  8박 넘는 문장 {len(Lg)}개의 줄 {len(RL)}개 — 시작 자리 여섯 토막(%) {six(s0)} (아무 데나 {six(b0)}) · 내려앉는 자리 {six(s1)} (아무 데나 {six(b1)})')
        L.append(f'      문장 첫 반 박 안에서 시작 {pc(opn, len(RL))} (아무 데나 {pc(eo, len(RL))}) · 문장 끝 반 박 안에 내려앉음 {pc(cls_, len(RL))} (아무 데나 {pc(ec, len(RL))}) · 문장마다: 줄로 여는 문장 {pc(sum(1 for p in Lg if p["runs"] and p["ns"][p["runs"][0][0]]["at"] - p["ns"][0]["at"] <= 0.5 + 1e-9), len(Lg))} · 줄로 닫는 문장 {pc(sum(1 for p in Lg if p["runs"] and p["ns"][-1]["at"] - p["ns"][p["runs"][-1][1]]["at"] <= 0.5 + 1e-9), len(Lg))}')
    # 몰림: 솔로(또는 곡)마다 박당 줄 수가 같다고 치면 줄 없는 긴 문장이 얼마나 나와야 하나
    by_s = collections.defaultdict(list)
    for p in P: by_s[p.get('mid', p.get('song'))].append(p)
    import math
    zero = exp0 = n_l = 0
    for ps in by_s.values():
        tb = sum(p['beats'] for p in ps); rate = sum(len(p['runs']) for p in ps) / max(1e-6, tb)
        for p in ps:
            if p['beats'] >= 8: n_l += 1; zero += not p['runs']; exp0 += math.exp(-rate * p['beats'])
    if n_l: L.append(f'  몰림: 8박 넘는 문장 가운데 줄이 하나도 없는 것 {pc(zero, n_l)} — 솔로 안에서 고르게 흩어졌다면 {pc(exp0, n_l)}')
    return L


def step_lines(P, label, flagsel=None):
    """빠른 줄 안의 걸음(반음) · 줄 앞 음에서 줄 첫 음까지 · 내려앉은 음이 줄 앞 음에서 얼마나 멀어졌나 (한쪽으로 가는 줄)"""
    leap, steps, carry = [], [], []
    for p in P:
        ns = p['ns']
        if len(ns) < 2: continue
        for (i, j, k) in find_runs(ns):
            if flagsel is not None:
                f = 0
                for n in ns[i:j + 1]: f |= n.get('f', 0)
                if not flagsel(f): continue
            ps = [n['p'] for n in ns[i:j + 1]]
            steps += [abs(b - a) for a, b in zip(ps, ps[1:])]
            if i == 0: continue
            leap.append(abs(ps[0] - ns[i - 1]['p']))
            if all(b > a for a, b in zip(ps, ps[1:])) or all(b < a for a, b in zip(ps, ps[1:])): carry.append(abs(ps[-1] - ns[i - 1]['p']))
    if not leap: return [f'■ {label}: 없음']
    return [f'■ {label}: 줄 {len(leap)} · 줄 안 걸음 ' + dist(steps, [0, 3, 5, 99], ['2반음 안', '3 ~ 4', '5 넘게']) + ' · 줄 앞 음 → 첫 음 ' + dist(leap, [0, 3, 5, 8, 99], ['2 안', '3 ~ 4', '5 ~ 7', '8 넘게'])
            + (f' · 한쪽으로 가는 줄이 실어 나른 폭 가운데 {med(carry):.0f}반음' if carry else '')]


# ---------- 실제 ----------
def real_phrases(solos, lo, hi, inst=None, only=None):
    P = []
    for mid, so in solos.items():
        if not (lo <= (so['tempo'] or 0) < hi): continue
        if only and (inst or {}).get(mid) not in only: continue
        for (s, e, v) in so['phrases']:
            if e >= len(so['notes']) or e - s < 1: continue
            ns = [{'at': n['at'], 'p': n['p'], 'len': n['d'] / (n['bd'] or 0.5)} for n in so['notes'][s:e + 1]]
            P.append({'ns': ns, 'tempo': so['tempo'], 'mid': mid, 's': s, 'e': e})
    return P


def real_motifs(solos, lo=0, hi=999, group='swingcool'):
    """아이디어 표시 ↔ 문장. 표시 읽기 (12-23 밤 바로잡음): '~' = 앞 아이디어에 바로 붙음(같은 문장 안에서 이어 말함, 앞을 '받는' 게 아님) ·
    '#' = 바로 앞 아이디어의 변주 ('#+' '#-' 옮긴 것 · '##') · '#N' = N번째 아이디어를 받음 (더 앞). 예전(12-21 motif-learn)은 '~'를 '더 앞을 받음'으로 잘못 읽었다"""
    rows = []
    for mid, so in solos.items():
        if not (lo <= (so['tempo'] or 0) < hi) or (group and so['group'] != group): continue
        ph = [(s, e) for (s, e, v) in so['phrases'] if e < len(so['notes']) and e - s >= 1]
        if not ph: continue
        def ph_of(i):
            for k, (s, e) in enumerate(ph):
                if s <= i <= e: return k
            return None
        units = []
        for s, e, v in so['ideas']:
            if e >= len(so['notes']) or e < s: continue
            t, h, kind, num = ML.parse_label(v)
            units.append({'s': s, 'e': e, 'glue': t, 'h': h, 'num': num, 'kind': kind})
        per = collections.Counter()
        for k, u in enumerate(units):
            a = ph_of(u['s'])
            if a is None: continue
            per[a] += 1
            ps, pe = ph[a]; ns = so['notes']
            D = max(1e-6, ns[pe]['at'] - ns[ps]['at'])
            ref = None; typ = 'new'
            if u['h']:
                if u['num'] is not None and 0 < u['num'] < k: ref = units[u['num'] - 1]; typ = 'far'
                elif k > 0: ref = units[k - 1]; typ = 'imm'
            row = {'typ': typ, 'glue': u['glue'], 'opens': u['s'] == ps, 'closes': u['e'] >= pe, 'pos': (ns[u['s']]['at'] - ns[ps]['at']) / D, 'n': u['e'] - u['s'] + 1, 'pn': pe - ps + 1, 'whole': u['s'] == ps and u['e'] >= pe,
                   'beats': ns[u['e']]['at'] - ns[u['s']]['at'], 'kind': u['kind'], 'pbeats': D, 'k': k, 'mid': mid, 'ph': a}
            if ref is not None:
                b = ph_of(ref['s']); row['same'] = b == a; row['gap_ph'] = None if b is None else a - b
                row['gap_b'] = ns[u['s']]['at'] - ns[ref['e']]['at'] if ref['e'] < len(ns) else None
                row['back_b'] = ns[u['s']]['at'] - ns[ref['s']]['at']; row['back_u'] = k - units.index(ref)
                row['rn'] = ref['e'] - ref['s'] + 1; row['T'] = ns[u['s']]['p'] - ns[ref['s']]['p']
            rows.append(row)
        for r in rows[-len(units):]:
            if r['mid'] == mid: r['per'] = per[r['ph']]
    return rows


def motif_lines(rows, label):
    N = len(rows)
    L = [f'■ {label}: 아이디어 {N} — 새것 {share(rows, lambda r: r["typ"] == "new")} (그 가운데 앞에 바로 붙은 것 {share([r for r in rows if r["typ"] == "new"], lambda r: r["glue"])}) · 바로 앞의 변주 {share(rows, lambda r: r["typ"] == "imm")} (붙은 것 {share([r for r in rows if r["typ"] == "imm"], lambda r: r["glue"])}) · 번호로 더 앞을 받음 {share(rows, lambda r: r["typ"] == "far")}']
    op = [r for r in rows if r['opens']]; inn = [r for r in rows if not r['opens']]
    L.append(f'  문장을 여는 아이디어 {len(op)} 가운데 바로 앞의 변주 {share(op, lambda r: r["typ"] == "imm")} · 더 앞 {share(op, lambda r: r["typ"] == "far")} / 문장 안에서 시작하는 아이디어 {len(inn)} 가운데 바로 앞의 변주 {share(inn, lambda r: r["typ"] == "imm")} · 더 앞 {share(inn, lambda r: r["typ"] == "far")}')
    per = collections.Counter(min(4, r.get('per', 1)) for r in op)
    L.append('  문장 하나에 아이디어: ' + ' · '.join(f'{k}{"+" if k == 4 else ""}개 {pc(per[k], len(op))}' for k in (1, 2, 3, 4)) + ' · 문장 길이마다 가운데 ' + ' · '.join(f'{nm} {med([r.get("per", 1) for r in op if a <= r["pbeats"] < b]):.0f}개' for nm, a, b in (('4박 아래', 0, 4), ('4 ~ 8박', 4, 8), ('8 ~ 16박', 8, 16), ('16박 넘게', 16, 999))))
    for typ, name in (('new', '새 아이디어'), ('imm', '바로 앞의 변주'), ('far', '더 앞을 받는 변주')):
        X = [r for r in rows if r['typ'] == typ]
        if not X: continue
        s = f'  {name} {len(X)}: 문장을 엶 {share(X, lambda r: r["opens"])} · 문장을 닫음 {share(X, lambda r: r["closes"])} · 문장 하나 통째 {share(X, lambda r: r["whole"])} · 문장 안에서 시작하는 것의 자리 가운데 {med([r["pos"] for r in X if not r["opens"]]):.2f} · 음 가운데 {med([r["n"] for r in X]):.0f} · 박 {med([r["beats"] for r in X]):.1f}'
        Y = [r for r in X if 'same' in r]
        if typ == 'imm' and Y:
            s += f'\n      받은 아이디어가 같은 문장 안 {share(Y, lambda r: r["same"])} · 바로 앞 문장 {share(Y, lambda r: r.get("gap_ph") == 1)} · 더 앞 문장 {share(Y, lambda r: (r.get("gap_ph") or 0) >= 2)}'
            s += f' · 같은 문장 안일 때 변주가 문장을 닫음 {share([r for r in Y if r["same"]], lambda r: r["closes"])} · 앞 문장 것을 받을 때 변주가 문장을 엶 {share([r for r in Y if r.get("gap_ph") == 1], lambda r: r["opens"])}'
            g = [r['gap_b'] for r in Y if r.get('gap_b') is not None]
            s += f'\n      받은 아이디어 끝 음 → 변주 첫 음 가운데 {med(g):.1f}박 (' + dist(g, [-99, 0.55, 1.05, 2.05, 4.05, 999], ['8분', '1박 안', '2박 안', '4박 안', '더 멀리']) + f') · 시작에서 시작까지 가운데 {med([r["back_b"] for r in Y]):.1f}박 · 받은 것 음 가운데 {med([r["rn"] for r in Y]):.0f} · 첫 음 옮김 그대로 {share(Y, lambda r: r["T"] == 0)} · 아래로 {share(Y, lambda r: r["T"] < 0)} · 위로 {share(Y, lambda r: r["T"] > 0)}'
        if typ == 'far' and Y:
            s += f'\n      몇 아이디어 앞 가운데 {med([r["back_u"] for r in Y]):.0f} (' + dist([r['back_u'] for r in Y], [0, 3, 5, 9, 17, 999], ['2', '3 ~ 4', '5 ~ 8', '9 ~ 16', '17+']) + f') · 박으로 가운데 {med([r["back_b"] for r in Y]):.0f}박 (' + dist([r['back_b'] for r in Y], [0, 16, 32, 64, 128, 9999], ['4마디 안', '8마디 안', '16마디 안', '32마디 안', '더 멀리']) + ')'
        L.append(s)
    return L


# ---------- 잼 파트너 ----------
GEN_JS = r"""
const path = require('path'); const R = path.join(__ROOT__, 'js') + path.sep;
['theory', 'fretboard', 'lines', 'jamdata', 'guide', 'ctdata', 'popdata', 'motifdata', 'phrasedata'].forEach((f) => require(R + f + '.js'));
const { guide: G, theory: TH, lines: LN } = globalThis.TT;
if (G.setCalm) G.setCalm(false); // 이 도구는 뼈대 전체(닻 · 채운 길 · 꾸밈 줄 · 필인)를 잰다 — 12-23 밤부터 [코드톤]만 켜면 느린 타겟음만 나오므로 (docs/guide.md '단계')
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const barsOf = (text) => text.split('|').map((x) => x.trim()).filter(Boolean).map((bar) => { const cs = bar.split(/\s+/); const beats = 4 / cs.length; return { cells: cs.map((c, i) => ({ chord: TH.parseChord(c), start: i * beats, beats })) }; });
const modN = (n, m) => ((n % m) + m) % m;
const withFn = (bars, key) => { const flat = bars.flatMap((b) => b.cells); const keys = LN.localKeys(flat.map((c) => c.chord), key); flat.forEach((c, i) => { const k = keys[i] || key; c.fn = G.funcOf(modN(c.chord.rootPc - k.pc, 12), G.famOf(c.chord), k.mode); }); return bars; };
const A8 = '| Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 |', B8 = '| Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 |';
const SONGS = [{ id: 'aaba135', text: A8 + A8 + B8 + A8, bpm: 135 }, { id: 'blues135', text: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |', bpm: 135 }, { id: 'loop105', text: '| Dm7 | G7 | Cmaj7 | Cmaj7 |', bpm: 105 }, { id: 'aaba120', text: A8 + A8 + B8 + A8, bpm: 120 }];
__PRE__
const out = [];
for (const S of SONGS) {
  const bars = withFn(barsOf(S.text), { pc: 0, mode: 'major' }), nb = bars.length, panC = Math.max(1, Math.round(32 / nb));
  for (let seed = 1; seed <= __SEEDS__; seed++) {
    let st = null; const notes = [], lv = [], ms = { ideas: 0, open: 0, imm: 0, far: 0, immOpen: 0 };
    const cycles = Math.ceil(__BARS__ / nb);
    for (let cyc = 0; cyc < cycles; cyc++) {
      const r = G.planCycle(bars, Object.assign({ rng: rngOf(seed * 1000 + cyc + __SEED__), state: st, nextFirst: bars[0].cells[0].chord, ct: true, fill: true, bpm: S.bpm, two: true, key: { pc: 0, mode: 'major' }, pan: cyc % panC === 0 ? { bars: panC * nb, at: 0 } : { bars: panC * nb, at: (cyc % panC) * nb } }, __OPTS__));
      st = r.state; if (r.mstat) Object.keys(ms).forEach((k) => { ms[k] += r.mstat[k]; });
      r.bars.forEach((ns, b) => { lv.push(r.flow ? r.flow.lv[b] : 0); ns.forEach((q) => notes.push([(cyc * nb + b) * 4 + q.at, q.dur, q.midi, (q.six ? 1 : 0) | (q.seq3 ? 2 : 0) | (q.fill ? 4 : 0) | (q.pentSeq ? 8 : 0) | (q.motif ? 16 : 0) | (q.ps ? 32 : 0) | (q.pe ? 64 : 0) | (q.motifTyp === 'far' ? 128 : 0), q.motifVar || 0])); });
    }
    out.push({ song: S.id, bpm: S.bpm, seed, nb, notes, lv, ms });
  }
}
process.stdout.write(JSON.stringify(out));
"""


def run_gen(bars=960, seeds=4, opts='{}', pre=''):
    js = GEN_JS.replace('__PRE__', pre).replace('__ROOT__', json.dumps(ROOT)).replace('__BARS__', str(bars)).replace('__SEEDS__', str(seeds)).replace('__SEED__', str(SEED % 1000)).replace('__OPTS__', opts)
    r = subprocess.run(['node', '-'], input=js.encode('utf-8'), capture_output=True, cwd=ROOT)
    if r.returncode: raise SystemExit('node 실패: ' + r.stderr.decode('utf-8', 'replace')[:3000])
    return json.loads(r.stdout.decode('utf-8'))


def gen_phrases(runs):
    """설계도의 문장 표시(ps · pe)로 끊는다. 표시가 없으면(설계도 끔) 쉼 1박"""
    P = []
    for run in runs:
        ns = sorted(({'at': a, 'len': d, 'p': int(m), 'f': f, 'mv': mv} for a, d, m, f, mv in run['notes']), key=lambda x: x['at'])
        cur = None
        for i, n in enumerate(ns):
            pv = ns[i - 1] if i else None
            if cur is None or n['f'] & 32 or (pv and pv['f'] & 64): cur = {'ns': [], 'tempo': run['bpm'], 'song': run['song']}; P.append(cur)
            cur['ns'].append(n)
    return P


def gen_motifs(P):
    rows = []
    for p in P:
        ns = p['ns']
        if len(ns) < 2: continue
        D = max(1e-6, ns[-1]['at'] - ns[0]['at']); i = 0
        while i < len(ns):
            if not ns[i]['f'] & 16: i += 1; continue
            j = i
            while j + 1 < len(ns) and ns[j + 1]['f'] & 16 and ns[j + 1]['mv'] == ns[i]['mv']: j += 1
            rows.append({'typ': 'far' if ns[i]['f'] & 128 else 'imm', 'glue': i > 0 and ns[i]['at'] - ns[i - 1]['at'] <= 1.0 + 1e-9, 'opens': i == 0, 'closes': j >= len(ns) - 1, 'whole': i == 0 and j >= len(ns) - 1, 'pos': (ns[i]['at'] - ns[0]['at']) / D, 'n': j - i + 1, 'pn': len(ns), 'beats': ns[j]['at'] - ns[i]['at'], 'kind': '', 'pbeats': D})
            i = j + 1
    return rows


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
    rnd = random.Random(SEED)
    if mode in ('both', 'real'):
        solos = ML.load(DB)
        import sqlite3
        c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True); inst = {m: i for m, i in c.execute('select melid, instrument from solo_info')}
        print('==== 실제 솔로: 빠른 줄 (전문가 문장) ====')
        for lo, hi in ((60, 110), (110, 150), (150, 190), (190, 999)):
            for l in phrase_stats(real_phrases(solos, lo, hi), rnd, f'♩{lo} ~ {hi if hi < 999 else ""}'): print(l)
        for l in phrase_stats(real_phrases(solos, 90, 160, inst, ('g', 'p', 'vib')), rnd, '♩90 ~ 160 기타 · 피아노 · 비브라폰만'): print(l)
        print('==== 실제 솔로: 동기 ↔ 문장 (전문가 아이디어 · 문장) ====')
        for l in motif_lines(real_motifs(solos), '스윙 · 쿨'): print(l)
        for l in motif_lines(real_motifs(solos, 90, 170), '스윙 · 쿨 ♩90 ~ 170'): print(l)
        for l in motif_lines(real_motifs(solos, group=None), '모든 갈래'): print(l)
        for l in motif_lines([r for r in real_motifs(solos, group=None) if inst.get(r['mid']) in ('g', 'p', 'vib')], '모든 갈래 · 기타 · 피아노 · 비브라폰'): print(l)
    if mode == 'steps':  # 빠른 줄의 걸음: 실제 ↔ [코드톤] ↔ [사이 음]
        solos = ML.load(DB)
        for lo, hi in ((110, 150), (150, 190)):
            for l in step_lines(real_phrases(solos, lo, hi), f'실제 ♩{lo} ~ {hi}'): print(l)
        for name, opts in (('잼 파트너 뼈대 (코드톤 사다리 자리표시 · [연주]를 켜야 들린다)', '{}'), ('잼 파트너 [연주]', '{orn:true,pass:true,ten:true,pent:true}')):
            P = gen_phrases(run_gen(bars=480, seeds=3, opts=opts))
            for l in step_lines(P, name + ' — 빠른 줄 전부'): print(l)
            for l in step_lines(P, name + ' — 16분 줄', lambda f: f & 1 and not f & 4): print(l)
            for l in step_lines(P, name + ' — 셋잇단 시퀀스', lambda f: f & 2 and not f & 5): print(l)
            for l in step_lines(P, name + ' — 빌린 마디의 셋잇단이 이어진 것', lambda f: not f & 15): print(l)
        return
    if mode in ('both', 'gen'):
        runs = run_gen()
        print('==== 잼 파트너 [코드톤] · [필인]: 빠른 줄 (설계도 문장) ====')
        P = gen_phrases(runs)
        for l in phrase_stats(P, rnd, '곡 넷 (♩105 · 120 · 135 · 135)'): print(l)
        for sid in sorted(set(p['song'] for p in P)):
            for l in phrase_stats([p for p in P if p['song'] == sid], rnd, sid)[:3]: print(l)
        print('==== 잼 파트너: 동기 ↔ 문장 ====')
        ms = collections.Counter()
        for run in runs:
            for k, v in (run.get('ms') or {}).items(): ms[k] += v
        if ms['ideas']: print(f"■ 아이디어 {ms['ideas']}: 바로 앞의 변주 {pc(ms['imm'], ms['ideas'])} · 더 앞 {pc(ms['far'], ms['ideas'])} (실제 18.5% · 1.8%) · 문장을 여는 아이디어 {pc(ms['open'], ms['ideas'])} — 그 가운데 변주 {pc(ms['immOpen'], ms['open'])} · 문장 안 아이디어 가운데 변주 {pc(ms['imm'] - ms['immOpen'], ms['ideas'] - ms['open'])} (실제 14% · 29%)")
        for l in motif_lines(gen_motifs(P), '곡 넷')[3:]: print(l)


if __name__ == '__main__':
    main()
