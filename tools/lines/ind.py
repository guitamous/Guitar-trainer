"""레시피 공부의 지표 (docs/lines.md · 카탈로그는 docs/lines-indicators.md): 지표 하나 = 함수 하나.

- @indicator(id, 이름, 갈래, 단계, 종류)로 등록한다. 단계: solo · span · beat · note · phrase(native와 aseg 둘 다) · unit.
- 함수는 (solo, cx)를 받아 {열 이름: 값 목록}을 돌려준다 (목록은 그 단계의 줄 차례와 같다. solo는 값 하나씩). unit은 줄(dict) 목록.
- 등록 차례 = 계산 차례. 뒤 지표가 앞 지표의 결과를 cx에서 꺼내 쓴다 (예: 뼈대 낱말 → 착지 길).
- 지표를 더하려면: 함수를 쓰고 등록 → python -I -X utf8 tools/lines/build.py (표를 다시 짓는다).
종류: '상황' = 잼 파트너가 고르기 전에 볼 수 있는 것 · '모양' = 친 것의 생김새 · '메타' = 곡 · 연주자 정보 (얼마나 널리 쓰나를 세는 데).
"""
import bisect, collections, re, statistics as st
import wj
from canon import ct_set, sc_set, dom_like, family, BAND_GAP, median, TENSION

REG = []


def indicator(id, name_ko, group, level, kind, tier=1):
    def deco(fn):
        REG.append({'id': id, 'name_ko': name_ko, 'group': group, 'level': level, 'kind': kind, 'tier': tier, 'fn': fn, 'desc': ' '.join((fn.__doc__ or '').split())})
        return fn
    return deco


def bucket(x, edges, labels):
    if x is None:
        return None
    for e, l in zip(edges, labels):
        if x <= e:
            return l
    return labels[-1]


# ---------- 준비: 솔로 하나의 공용 자료 ----------
def prep(solo):
    N = solo['notes']
    B = solo['beats']
    cx = {'N': N, 'B': B}
    bon = [b['onset'] for b in B]
    bdur = [(bon[k + 1] - bon[k]) if k + 1 < len(B) else ((bon[k] - bon[k - 1]) if k else 0.5) for k in range(len(B))]
    cx['bon'], cx['bdur'] = bon, bdur
    ph = solo['phrases']
    pidx = [None] * len(N)
    for k, (a, e) in enumerate(ph):
        for i in range(a, e + 1):
            pidx[i] = (k, i - a, e - i, e - a + 1)
    cx['pidx'] = pidx
    same = lambda i, j: N[i]['phrase_id'] == N[j]['phrase_id'] and N[i].get('aseg_id') == N[j].get('aseg_id')  # 2판 (검수): 말 안의 소리 쉼(≥ max(0.5박, 0.3초)) 뒤 음은 새로 시작하는 음
    cx['prev'] = [i - 1 if i > 0 and same(i - 1, i) else None for i in range(len(N))]
    cx['next'] = [i + 1 if i + 1 < len(N) and same(i + 1, i) else None for i in range(len(N))]
    byb = collections.defaultdict(list)
    for n in N:
        byb[n['bi']].append(n)
    cx['byb'] = byb
    spans = solo['spans']
    cx['ct'] = {s['id']: ct_set(s['chord']) for s in spans}
    cx['sc'] = {s['id']: sc_set(s['chord']) for s in spans}
    ps = sorted(n['p'] for n in N)
    q = lambda f: ps[min(len(ps) - 1, int(f * len(ps)))] if ps else None
    cx['pq'] = (q(0.1), q(0.3), q(0.5), q(0.7), q(0.9))
    # 말마다 소리 끝 (초)
    cx['ph_end_s'] = [max(N[i]['onset'] + N[i]['duration'] for i in range(a, e + 1)) for a, e in ph]
    return cx


def span_of(solo, n):
    return solo['spans'][n['span_id']]


# ================= solo =================
@indicator('tempo_band', '빠르기 띠', '곡', 'solo', '상황')
def tempo_band(solo, cx):
    """band5: slow <90 · medium 90-130 · medium-up 130-170 · fast 170-230 · up ≥230 (bpm = solo_info.avgtempo, 앱은 곡의 bpm). band3: slow <90 · mid 90-170 · fast >170."""
    return {'bpm': solo['bpm'], 'tempo_band5': solo['band5'], 'tempo_band3': solo['band3']}


@indicator('feel', '리듬 느낌', '곡', 'solo', '상황')
def feel(solo, cx):
    """solo_info.rhythmfeel → SWING · TWOBEAT · BALLAD · LATIN · FUNK, 섞인 값은 MIXED (앱: 곡의 느낌)."""
    f = (solo['meta'].get('rhythmfeel') or '').strip()
    return {'feel': f if f in ('SWING', 'TWOBEAT', 'BALLAD', 'LATIN', 'FUNK') else ('MIXED' if f else None)}


@indicator('tonality_type', '조성 갈래', '곡', 'solo', '상황')
def tonality_type(solo, cx):
    """composition_info.tonalitytype: FUNCTIONAL · BLUES · MODAL · COLOR · FREE."""
    return {'tonality_type': solo['meta'].get('tonalitytype') or None}


@indicator('form_type', '곡 틀', '곡', 'solo', '상황')
def form_type(solo, cx):
    """blues12 (template Blues 또는 BLUES) · rhythm (template에 Rhythm) · modal/open (form open 또는 MODAL · FREE) · AABA32 (A8A8B8A8) · ABAC32 (A8B8A8C8 · A16B16) · other. 바퀴 길이(마디)는 바퀴마다 마디 수의 가장 흔한 값."""
    m = solo['meta']
    tpl, ton, form = (m.get('template') or ''), (m.get('tonalitytype') or ''), (m.get('form') or '')
    if tpl == 'Blues' or ton == 'BLUES':
        ft = 'blues12'
    elif 'Rhythm' in tpl:
        ft = 'rhythm'
    elif form == 'open' or ton in ('MODAL', 'FREE'):
        ft = 'modal/open'
    elif form == 'A8A8B8A8':
        ft = 'AABA32'
    elif form in ('A8B8A8C8', 'A16B16'):
        ft = 'ABAC32'
    else:
        ft = 'other'
    bars = collections.defaultdict(set)
    for b in solo['beats']:
        if b['chorus'] and b['chorus'] >= 1:
            bars[b['chorus']].add(b['bar'])
    lens = [len(v) for c, v in bars.items() if c <= (solo['chorus_count'] or 99)]
    cl = collections.Counter(lens).most_common(1)[0][0] if lens else None
    return {'form_type': ft, 'form_raw': form or None, 'chorus_len_bars': cl}


@indicator('key_mode', '곡 키 · 장단', '곡', 'solo', '상황')
def key_mode(solo, cx):
    """wj.parse_key(solo_info.key): maj · mix · blues → major, min · dor → minor, chrom → chrom, '' → none."""
    k = wj.parse_key(solo['key_raw']) if solo.get('key_raw') else None
    if solo.get('key'):
        return {'key_pc': solo['key'][0], 'key_mode': solo['key'][1]}
    return {'key_pc': k[0] if k else None, 'key_mode': ('chrom' if k and k[1] == 'chrom' else 'none')}


ERA = {'TRADITIONAL': 'early', 'SWING': 'early', 'BEBOP': 'bebop', 'HARDBOP': 'mainstream', 'COOL': 'mainstream', 'POSTBOP': 'modern', 'FUSION': 'modern', 'FREE': 'free'}
INST = {'ts': 'sax', 'as': 'sax', 'ss': 'sax', 'bs': 'sax', 'ts-c': 'sax', 'tp': 'brass', 'cor': 'brass', 'tb': 'brass', 'cl': 'clarinet', 'bcl': 'clarinet', 'g': 'guitar', 'p': 'keys', 'vib': 'keys'}


@indicator('performer_tune', '연주자 · 곡 · 솔로', '메타', 'solo', '메타')
def performer_tune(solo, cx):
    """연주자 · 곡(compid) · 제목 · 악기 · 시대(style → early · bebop · mainstream · modern · free) · 악기 갈래 · 녹음 10년 · 곡 출처(ORIGINAL · 스탠더드). 연주자는 '몇 명이 쓰나'를 세는 데만."""
    m = solo['meta']
    yr = None
    mm = re.findall(r'(19\d\d|20\d\d)', m.get('recordingdate') or '')
    if mm:
        yr = int(mm[0])
    return {'performer': m.get('performer'), 'compid': m.get('compid'), 'title': m.get('title'), 'instrument': m.get('instrument'),
            'era': ERA.get(m.get('style')), 'inst_family': INST.get(m.get('instrument')), 'rec_decade': (yr // 10 * 10) if yr else None,
            'tune_source': m.get('genre') or None}


# ================= span (코드 덩어리) =================
def _job(s):
    c = s['chord']
    nx = s['next']
    nc = nx['chord'] if nx else None
    if c is None:
        return 'none'
    if c.get('nc'):
        return 'NC'
    if dom_like(c, nc):
        if nc is None or nc.get('nc'):
            return 'dom static'
        d = (nc['root'] - c['root']) % 12
        if d == 5:
            if nc['qual'] == 'maj':
                return 'V→I'
            if nc['qual'] in ('min', 'hdim'):
                return 'V→i'
            if dom_like(nc, nx['next']['chord'] if nx['next'] else None) or nc['qual'] == 'sus':
                return 'V→V'
            return 'V→x'
        if d == 11:
            return 'subV→x'
        if d == 7:
            return 'dom up5'
        return 'dom static'
    if c['qual'] in ('min', 'hdim') and nc is not None and not nc.get('nc') and dom_like(nc, nx['next']['chord'] if nx['next'] else None):
        d = (nc['root'] - c['root']) % 12
        if d == 5:
            return 'ii→V' if c['qual'] == 'min' else 'iiø→V'
        if d == 11:
            return 'ii→subV'
    return None  # (f) 도착 · (g) 그 밖은 다음 단계에서


@indicator('chord_job', '코드의 일 (기능 · 해결)', '화성 흐름', 'span', '상황')
def chord_job(solo, cx):
    """앞뒤 코드로 정한다. 도미넌트(dom · b7 aug · 4도 위로 가는 b7 sus)가 4도 위로: 다음이 장 → V→I · 단 · 반감 → V→i · 도미넌트 → V→V · 그 밖 V→x. 반음 아래로 → subV→x · 5도 위로 → dom up5 · 그 밖 dom static. 단 · 반감이 4도 위 도미넌트로 → ii→V · iiø→V, 반음 아래 도미넌트로 → ii→subV. V→ · subV→에서 온 장 · 단 → I arrival · i arrival. 나머지 '<종류> other', NC, none."""
    sp = solo['spans']
    jobs = [_job(s) for s in sp]
    for k, s in enumerate(sp):
        if jobs[k] is None:
            c = s['chord']
            pj = jobs[k - 1] if k > 0 else None
            if c['qual'] in ('maj', 'min') and pj in ('V→I', 'V→i', 'V→V', 'V→x', 'subV→x') and k > 0:
                prevc = sp[k - 1]['chord']
                d = (c['root'] - prevc['root']) % 12
                if d in (5, 11):
                    jobs[k] = 'I arrival' if c['qual'] == 'maj' else 'i arrival'
            if jobs[k] is None:
                jobs[k] = c['qual'] + ' other'
    cx['job'] = jobs
    role = []
    for j in jobs:
        if j in ('V→I', 'V→i', 'V→V', 'V→x', 'subV→x'):
            role.append('V>')
        elif j in ('dom up5', 'dom static'):
            role.append('V~')
        elif j in ('ii→V', 'iiø→V', 'ii→subV'):
            role.append('ii>')
        elif j == 'I arrival':
            role.append('I<maj')
        elif j == 'i arrival':
            role.append('I<min')
        elif j in ('NC', 'none'):
            role.append(j)
        else:
            role.append(j.split()[0] + '~')
    cx['cad'] = role
    return {'chord_job': jobs, 'cad_role': role}


@indicator('chord_dur', '지금 코드 길이 (화성 리듬)', '화성 흐름', 'span', '상황')
def chord_dur(solo, cx):
    """span(근음 · 종류가 같은 박들)의 박 수. 칸: 1 · 2 · 3 · 4 · 5-7 · 8 · 9-15 · 16+. 솔로의 마지막 span은 잘린 것(truncated)."""
    L = [s['len'] for s in solo['spans']]
    return {'chord_dur': L, 'chord_dur_b': [bucket(x, [1, 2, 3, 4, 7, 8, 15], ['1', '2', '3', '4', '5-7', '8', '9-15', '16+']) for x in L],
            'span_truncated': [int(s['truncated']) for s in solo['spans']]}


MOTION = {0: 'same', 1: 'up½', 2: 'up2', 3: 'upm3', 4: 'upM3', 5: 'down5', 6: 'tritone', 7: 'up5', 8: 'downM3', 9: 'downm3', 10: 'down2', 11: 'down½'}


@indicator('next_motion', '다음 코드로 근음 움직임', '화성 흐름', 'span', '상황')
def next_motion(solo, cx):
    """(다음 span 근음 - 지금 근음) mod 12 → same · up½ · up2 · upm3 · upM3 · down5 · tritone · up5 · downM3 · downm3 · down2 · down½. NC · none · 솔로 끝은 none."""
    out = []
    for s in solo['spans']:
        c, nx = s['chord'], s['next']
        if c is None or c.get('nc') or nx is None or nx['chord'] is None or nx['chord'].get('nc'):
            out.append('none')
        else:
            out.append(MOTION[(nx['chord']['root'] - c['root']) % 12])
    return {'next_motion': out}


@indicator('dom_target', '도미넌트가 가는 곳', '화성 흐름', 'span', '상황')
def dom_target(solo, cx):
    """도미넌트처럼 구는 span만: 4도 위 · 반음 아래로 가는 코드의 갈래 maj · min(반감 포함) · dom(이어지는 도미넌트) · none(머묾 · 그 밖)."""
    out = []
    for s in solo['spans']:
        c, nx = s['chord'], s['next']
        nc = nx['chord'] if nx else None
        if not dom_like(c, nc):
            out.append(None)
            continue
        if nc is None or nc.get('nc') or (nc['root'] - c['root']) % 12 not in (5, 11):
            out.append('none')
        elif nc['qual'] == 'maj':
            out.append('maj')
        elif nc['qual'] in ('min', 'hdim'):
            out.append('min')
        elif nc['qual'] in ('dom', 'sus', 'aug'):
            out.append('dom')
        else:
            out.append('none')
    return {'dom_target': out}


@indicator('cadence_unit', '투파이브 · 턴어라운드 안 자리', '화성 흐름', 'span', '상황')
def cadence_unit(solo, cx):
    """잇단 span을 묶는다: ii→V · iiø→V 다음이 V→I면 'ii-V-I', V→i면 'ii-V-i', V→V면 'ii-V→dom', 그 밖 'ii-V unresolved'. ii 없는 V→I · V→i는 'V-I'. unit_pos = ii · V · I. 턴어라운드(장조, 곡 키 기준): I 또는 iii → VI(m · 7) → II(m · 7) → V(7 · sus) = 1 · 2 · 3 · 4."""
    sp, jobs = solo['spans'], cx['job']
    n = len(sp)
    utype, upos, uid = [None] * n, [None] * n, [None] * n
    k, u = 0, 0
    while k < n:
        j = jobs[k]
        if j in ('ii→V', 'iiø→V') and k + 1 < n:
            nj = jobs[k + 1]
            if nj == 'V→I' or nj == 'V→i':
                t = 'ii-V-I' if nj == 'V→I' else 'ii-V-i'
                for m, pos in ((k, 'ii'), (k + 1, 'V')):
                    utype[m], upos[m], uid[m] = t, pos, u
                if k + 2 < n:
                    utype[k + 2], upos[k + 2], uid[k + 2] = t, 'I', u
                u += 1
                k += 2
                continue
            t = 'ii-V→dom' if nj == 'V→V' else 'ii-V unresolved'
            for m, pos in ((k, 'ii'), (k + 1, 'V')):
                utype[m], upos[m], uid[m] = t, pos, u
            u += 1
            k += 2
            continue
        if j in ('V→I', 'V→i') and utype[k] is None:
            utype[k], upos[k], uid[k] = 'V-I', 'V', u
            if k + 1 < n:
                utype[k + 1], upos[k + 1], uid[k + 1] = 'V-I', 'I', u
            u += 1
            k += 1
            continue
        k += 1
    turn = [None] * n
    key = solo.get('key')
    if key and key[1] == 'major':
        rel = lambda s: None if (s['chord'] is None or s['chord'].get('nc')) else ((s['chord']['root'] - key[0]) % 12, s['chord']['qual'])
        for k in range(n - 3):
            r = [rel(sp[k + m]) for m in range(4)]
            if None in r:
                continue
            if r[0][0] in (0, 4) and r[1][0] == 9 and r[1][1] in ('min', 'dom') and r[2][0] == 2 and r[2][1] in ('min', 'dom') and r[3][0] == 7 and r[3][1] in ('dom', 'sus'):
                for m in range(4):
                    turn[k + m] = m + 1
    cx['unit'] = (utype, upos, uid)
    return {'unit_type': utype, 'unit_pos': upos, 'unit_id': uid, 'turnaround_pos': turn}


DIA_MAJ = {(0, 'maj'), (2, 'min'), (4, 'min'), (5, 'maj'), (7, 'dom'), (7, 'maj'), (7, 'sus'), (9, 'min'), (11, 'hdim')}
DIA_MIN = {(0, 'min'), (2, 'hdim'), (3, 'maj'), (5, 'min'), (5, 'dom'), (7, 'min'), (7, 'dom'), (8, 'maj'), (10, 'dom'), (10, 'maj'), (11, 'dim')}


def diatonic_to(c, tonic, mode):
    if c is None or c.get('nc') or tonic is None:
        return None
    r = ((c['root'] - tonic) % 12, c['qual'])
    return r in (DIA_MAJ if mode == 'major' else DIA_MIN)


def roman_rel(c, tonic, mode):
    if c is None or c.get('nc') or tonic is None:
        return None
    return wj.roman(c, (tonic, 'maj' if mode == 'major' else 'min'))


@indicator('rn_key', '키 대비 몇 도 화음 (곡 키)', '키 안에서', 'span', '상황')
def rn_key(solo, cx):
    """wj.roman(코드, 곡 키): 근음이 곡 으뜸음에서 몇 도 + 종류 표시. 키가 없거나 chrom이면 NULL. diatonic = 그 조의 다이아토닉 코드인가 (장조: I ii iii IV V vi viiø, 단조: i iiø bIII iv IV v V bVI bVII viio)."""
    key = solo.get('key')
    rk, dia = [], []
    for s in solo['spans']:
        rk.append(roman_rel(s['chord'], key[0], key[1]) if key else None)
        d = diatonic_to(s['chord'], key[0], key[1]) if key else None
        dia.append(None if d is None else int(d))
    return {'rn_key': rk, 'diatonic': dia}


@indicator('rn_local', '지역 키 대비 몇 도 (토니시제이션)', '키 안에서', 'span', '상황')
def rn_local(solo, cx):
    """span마다 지역 으뜸음: 뒤에서부터 — I · i arrival은 자기 근음 · 장단, V→ · subV→ span과 그 ii는 풀려 가는 코드의 지역 으뜸음 (V→V 사슬은 첫 장 · 단 도착까지). 앞에서부터 — 정해지지 않은 span은 앞 지역 키에 다이아토닉이면 이어 받고, 아니면 곡 키. local_tonic_rel = 곡 으뜸음에서 몇 반음 · local_src = cadence · carry · tune."""
    sp, jobs = solo['spans'], cx['job']
    n = len(sp)
    lt = [None] * n
    for k in range(n - 1, -1, -1):
        j = jobs[k]
        c = sp[k]['chord']
        if j in ('I arrival', 'i arrival'):
            lt[k] = (c['root'], 'major' if c['qual'] == 'maj' else 'minor')
        elif j in ('V→I', 'V→i') and k + 1 < n:
            nc = sp[k + 1]['chord']
            lt[k] = (nc['root'], 'major' if nc['qual'] == 'maj' else 'minor')
        elif j in ('V→V', 'subV→x') and k + 1 < n:
            nc = sp[k + 1]['chord']
            if j == 'subV→x' and nc is not None and not nc.get('nc') and nc['qual'] in ('maj', 'min'):
                lt[k] = (nc['root'], 'major' if nc['qual'] == 'maj' else 'minor')
            else:
                lt[k] = lt[k + 1]
        elif j in ('ii→V', 'iiø→V', 'ii→subV') and k + 1 < n:
            lt[k] = lt[k + 1]
    key = solo.get('key')
    src = ['cadence' if x else None for x in lt]
    cur = None
    for k in range(n):
        if lt[k] is not None:
            cur = lt[k]
            continue
        c = sp[k]['chord']
        if cur is not None and diatonic_to(c, cur[0], cur[1]):
            lt[k], src[k] = cur, 'carry'
        elif key:
            lt[k], src[k] = key, 'tune'
            cur = key
    cx['local'] = lt
    rel = [((x[0] - key[0]) % 12) if (x and key) else None for x in lt]
    return {'local_tonic_rel': rel, 'local_mode': [x[1] if x else None for x in lt], 'local_src': src,
            'rn_local': [roman_rel(sp[k]['chord'], lt[k][0], lt[k][1]) if lt[k] else None for k in range(n)]}


# ================= beat =================
@indicator('chord_family', '지금 코드 종류 (단일 코드)', '화성 흐름', 'beat', '상황')
def chord_family(solo, cx):
    """박 줄의 코드(이어 받기)를 wj.parse_chord로: 근음 pc · 종류 maj · dom · min · hdim · dim · aug · sus · 7도(sev) · 적힌 텐션(ext) · 베이스. NC · none(첫 코드 앞)."""
    B = solo['beats']
    out = {k: [] for k in ('chord_raw', 'root', 'qual', 'sev', 'family', 'ext', 'bass', 'span_id')}
    for b in B:
        c = b['chord']
        out['chord_raw'].append(b.get('chord_raw') or None)
        out['root'].append(c['root'] if c and not c.get('nc') else None)
        out['qual'].append(c['qual'] if c and not c.get('nc') else None)
        out['sev'].append(c['sev'] if c and not c.get('nc') else None)
        out['family'].append(family(c))
        out['ext'].append(','.join(f'{k}{v}' for k, v in sorted((c or {}).get('ext', {}).items(), key=lambda x: str(x[0]))) if c and not c.get('nc') and c['ext'] else None)
        out['bass'].append(c['bass'] if c and not c.get('nc') else None)
        out['span_id'].append(b['span_id'])
    return out


def form_grid(solo, cx):
    """2판 (검수): 바퀴 · 형식 칸. 'I' 표시가 바퀴 1 넘어 나오면 형식 끝 (솔로 뒤 꼬리) · chorus_count를 넘는 바퀴도 꼬리.
    바퀴 길이 L: 바퀴 첫 마디가 둘 넘으면 그 차이의 가장 흔한 값 → 아니면 바퀴 1의 마디 수(곡 형식 숫자 합과 맞으면 그것) → 아니면 곡 형식 숫자 합."""
    if 'fgrid' in cx:
        return cx['fgrid']
    B = solo['beats']
    cc = solo['chorus_count'] or 0
    tail = [False] * len(B)
    t = False
    for b in B:
        c = b['chorus'] or 0
        if b['form_start'] and b['form'].lstrip('*').startswith('I') and c >= 1:
            t = True
        if cc and c > cc:
            t = True
        tail[b['i']] = t
    first = {}
    for b in B:
        if b['chorus'] and b['chorus'] >= 1 and not tail[b['i']]:
            first[b['chorus']] = min(first.get(b['chorus'], b['bar']), b['bar'])
    cs = sorted(first)
    diffs = [first[cs[k + 1]] - first[cs[k]] for k in range(len(cs) - 1)]
    fsum = sum(int(x) for x in re.findall(r'(\d+)', solo['meta'].get('form') or '')) or None
    if diffs:
        L, src = collections.Counter(diffs).most_common(1)[0][0], 'choruses'
    else:
        bars1 = len({b['bar'] for b in B if b['chorus'] == 1 and not tail[b['i']]})
        if fsum and bars1 and bars1 % fsum == 0:
            L, src = fsum, 'form'
        elif bars1:
            L, src = bars1, 'bars'
        else:
            L, src = fsum, 'form'
    cx['fgrid'] = {'tail': tail, 'first': first, 'L': L, 'src': src}
    return cx['fgrid']


@indicator('form_pos', '형식 안 자리 (구간 · 마디)', '곡', 'beat', '상황')
def form_pos(solo, cx):
    """구간 = beats.form 이어 받기 ('*' 떼고, 'I…'는 뺀다: 바퀴 0이면 인트로, 바퀴 1 넘어서면 솔로 뒤 꼬리). section_bars = 다음 표시까지 마디 수 · bar_in_section(0부터) · section_last_bar · chorus_first_bar · chorus_last_bar (꼬리 빼고 그 바퀴의 마지막 마디). 꼬리는 NULL."""
    B = solo['beats']
    G = form_grid(solo, cx)
    tail = G['tail']
    n = len(B)
    lab, sstart = [None] * n, [None] * n
    cur, cs = None, None
    for b in B:
        if b['form_start']:
            raw = b['form'].lstrip('*')
            cur = None if raw.startswith('I') else raw
            cs = b['i']
        if tail[b['i']]:
            continue
        lab[b['i']] = cur
        sstart[b['i']] = cs if cur else None
    secbars = collections.defaultdict(set)
    for b in B:
        if sstart[b['i']] is not None:
            secbars[sstart[b['i']]].add(b['bar'])
    chbars = collections.defaultdict(set)
    for b in B:
        if not tail[b['i']]:
            chbars[b['chorus']].add(b['bar'])
    out = {'section': lab, 'section_bars': [], 'bar_in_section': [], 'section_last_bar': [], 'chorus_first_bar': [], 'chorus_last_bar': [], 'form_tail': [int(x) for x in tail]}
    for b in B:
        s = sstart[b['i']]
        if s is None:
            out['section_bars'].append(None); out['bar_in_section'].append(None); out['section_last_bar'].append(None)
        else:
            bars = secbars[s]
            out['section_bars'].append(len(bars))
            out['bar_in_section'].append(b['bar'] - B[s]['bar'])
            out['section_last_bar'].append(int(b['bar'] == max(bars)))
        if tail[b['i']]:
            out['chorus_first_bar'].append(None); out['chorus_last_bar'].append(None)
        else:
            cb = chbars[b['chorus']]
            out['chorus_first_bar'].append(int(b['bar'] == min(cb)))
            out['chorus_last_bar'].append(int(b['bar'] == max(cb)))
    return out


@indicator('chorus_index', '몇째 바퀴', '곡', 'beat', '상황')
def chorus_index(solo, cx):
    """beats.chorus_id (0 = 첫 바퀴 앞). rel_chorus: 꼬리 → tail · 0 → intro · 바퀴 셋 넘는 솔로에서 first · middle · last (last = chorus_count), 그 밖은 번호."""
    cc = solo['chorus_count'] or 0
    tail = form_grid(solo, cx)['tail']
    rel = []
    for b in solo['beats']:
        c = b['chorus']
        if tail[b['i']]:
            rel.append('tail')
        elif c is None or c == 0:
            rel.append('intro')
        elif cc >= 3:
            rel.append('first' if c == 1 else 'last' if c == cc else 'middle')
        else:
            rel.append(str(c))
    return {'chorus_id': [b['chorus'] for b in solo['beats']], 'rel_chorus': rel}


@indicator('hyper_phase', '4 · 8마디 묶음 안 자리', '리듬 · 박', 'beat', '상황')
def hyper_phase(solo, cx):
    """바퀴 첫 마디부터 센 마디(bar_in_chorus). phase4 = mod 4 · phase8 = mod 8 (바퀴 길이 L이 8의 배수) · phase12 = 12마디 바퀴의 마디 번호. L은 form_grid (바퀴가 하나여도 바퀴 1의 마디 수 · 곡 형식으로). 첫 바퀴 앞은 (bar-1) mod 4, 꼬리는 NULL. chorus_len_src = L을 어디서 얻었나."""
    B = solo['beats']
    G = form_grid(solo, cx)
    first, L, tail = G['first'], G['L'], G['tail']
    out = {'bar_in_chorus': [], 'phase4': [], 'phase8': [], 'phase12': []}
    for b in B:
        c = b['chorus']
        if tail[b['i']]:
            for k in out:
                out[k].append(None)
        elif c and c >= 1 and c in first:
            bic = b['bar'] - first[c]
            out['bar_in_chorus'].append(bic)
            out['phase4'].append(bic % 4)
            out['phase8'].append(bic % 8 if L and L % 8 == 0 else None)
            out['phase12'].append(bic % 12 if L == 12 else None)
        else:
            out['bar_in_chorus'].append(None)
            out['phase4'].append((b['bar'] - 1) % 4)
            out['phase8'].append(None)
            out['phase12'].append(None)
    cx['chorus_L'] = (L, G['src'])
    return out


def beat_class_of(d, T):
    T = set(T)
    if T == {1}:
        return 'Q'
    if (d, T) in ((2, {1, 2}), (3, {1, 3}), (4, {1, 3}), (6, {1, 5})):
        return 'E2'
    if (d, T) in ((2, {2}), (3, {3}), (4, {3}), (6, {5})):
        return 'Eoff'
    if d == 4 and T == {2, 4}:
        return 'LB'
    if (d == 3 and T == {1, 2, 3}) or (d == 6 and T == {1, 3, 5}):
        return 'T'
    if d == 3 and T == {2, 3}:
        return 'T23'
    if d == 3:
        return 't'
    if d == 6 and T <= {1, 3, 5}:
        return 't'
    if d == 4 and T == {1, 4}:
        return 'D'
    if d == 4 and T == {4}:
        return 'S1'
    if d == 4 or (d == 8 and all(x % 2 == 1 for x in T)):
        return 'S'
    if d == 2:
        return 'E2'
    return 'X'


SUB_GROUP = {'E2': 'E', 'Eoff': 'E', 'LB': 'E', 'Q': 'Q', 'T': 'T', 't': 'T', 'T23': 'T', 'S': 'S', 'D': 'S', 'S1': 'S', 'X': 'X'}


def slot_label(f, d, tt):
    if tt == 1:
        return '1'
    if abs(f - 0.5) < 1e-6:
        return '&'
    if abs(f - 1 / 3) < 1e-6:
        return 't2'
    if abs(f - 2 / 3) < 1e-6:
        return 't3'
    if abs(f - 0.25) < 1e-6:
        return 'e'
    if abs(f - 0.75) < 1e-6:
        return 'a'
    return '*'


@indicator('beat_class', '박 쪼개기 갈래', '리듬 · 박', 'beat', '모양')
def beat_class(solo, cx):
    """음이 있는 박마다 (division, 칸 집합): Q 1:{1} · E2 8분 둘 · Eoff 엇박 8분 하나 · LB 4:{2,4}(늦은 8분 짝) · T 셋잇단 셋 · t · T23 셋잇단 조각 · D 4:{1,4} · S1 4:{4} · S 그 밖 16분 · X 5 · 7 · 9연음 등. 음이 없는 박은 '-'. beat_cell = 박 안 음 자리 차례 ('1 &' · '1 t2 t3' · '1 e & a' …, 칸 밖은 '*', LB 박은 'LB')."""
    out = {'beat_class': [], 'beat_cell': [], 'beat_onsets': []}
    for b in solo['beats']:
        ns = cx['byb'].get(b['i'], [])
        if not ns:
            out['beat_class'].append('-'); out['beat_cell'].append(None); out['beat_onsets'].append(0)
            continue
        d = ns[0]['division'] or 1
        T = {x['tatum'] for x in ns}
        bc = beat_class_of(d, T)
        out['beat_class'].append(bc)
        if bc == 'LB':
            out['beat_cell'].append('LB')
        else:
            labs = []
            for x in ns:
                l = slot_label(x['pos_felt'], d, x['tatum'])
                if l == '*' and labs and labs[-1] == '*':
                    continue
                labs.append(l)
            out['beat_cell'].append(' '.join(labs))
        out['beat_onsets'].append(len(ns))
    cx['bclass'] = out['beat_class']
    return out


def phrase_beat_map(solo, cx):
    """박마다 어느 말 안에 있나 (첫 음의 박 ~ 마지막 음의 박)"""
    if 'pbeat' in cx:
        return cx['pbeat']
    n = len(solo['beats'])
    pb = [None] * n
    for k, (a, e) in enumerate(solo['phrases']):
        for bi in range(solo['notes'][a]['bi'], solo['notes'][e]['bi'] + 1):
            pb[bi] = k
    cx['pbeat'] = pb
    return pb


@indicator('subdiv_run', '앞 박 쪼개기 · 이어진 길이', '리듬 · 박', 'beat', '상황')
def subdiv_run(solo, cx):
    """박 쪼개기를 E(8분 · LB) · Q · T(셋잇단) · S(16분) · X · '-'(음 없음)로 묶고, 말 안에서 앞 박의 묶음(prev_group)과 지금 묶음이 몇 박째 이어지나(run_len)."""
    pb = phrase_beat_map(solo, cx)
    grp = ['-' if c == '-' else SUB_GROUP.get(c, 'X') for c in cx['bclass']]
    prevg, run = [], []
    for k, g in enumerate(grp):
        if pb[k] is None:
            prevg.append(None); run.append(None)
            continue
        if k > 0 and pb[k - 1] == pb[k]:
            prevg.append(grp[k - 1])
            run.append(run[-1] + 1 if grp[k - 1] == g and run[-1] is not None else 1)
        else:
            prevg.append('<'); run.append(1)
    return {'sub_group': grp, 'prev_group': prevg, 'run_len': run}


@indicator('local_density', '최근 음 빽빽함', '리듬 · 박', 'beat', '상황')
def local_density(solo, cx):
    """말 안 박에서: 앞 두 박의 같은 말 음 수(w) · 지난 2초의 초당 음 수."""
    pb = phrase_beat_map(solo, cx)
    N, bon = solo['notes'], cx['bon']
    ons = [n['onset'] for n in N]
    w, nps = [], []
    for k, b in enumerate(solo['beats']):
        if pb[k] is None:
            w.append(None); nps.append(None)
            continue
        c = 0
        for kk in (k - 2, k - 1):
            if kk >= 0:
                c += sum(1 for x in cx['byb'].get(kk, []) if x['phrase_id'] == pb[k])
        w.append(c)
        a = bisect.bisect_left(ons, b['onset'] - 2.0)
        z = bisect.bisect_left(ons, b['onset'])
        nps.append((z - a) / 2.0)
    return {'dens_w2': w, 'nps2s': nps}


@indicator('change_arrival', '코드 바뀔 때 들어가는 법', '리듬 · 박', 'beat', '모양')
def change_arrival(solo, cx):
    """말 안에서 코드가 바뀌는 박 k마다: attacked (k-0.03초 ~ k+0.25박에 음이 시작) · anticipated (k 앞 반 박 안에 시작한 음이 k를 0.1박 넘게 울림) · delayed (새 코드의 첫 음이 첫 박 안 늦게) · held earlier · silent. 당겨 친 음은 새 코드만의 코드톤 · 둘 다 · 옛 코드만 · 둘 다 아님."""
    B, N, bon, bdur = solo['beats'], solo['notes'], cx['bon'], cx['bdur']
    ons = [n['onset'] for n in N]
    arr, ant = [], []
    ends = cx['ph_end_s']
    ph = solo['phrases']
    pstart = [N[a]['onset'] for a, e in ph]
    for k, b in enumerate(B):
        sp = solo['spans'][b['span_id']]
        if sp['start_bi'] != k or sp['prev'] is None:
            arr.append(None); ant.append(None)
            continue
        on, bd = bon[k], bdur[k]
        j = bisect.bisect_right(pstart, on) - 1
        if j < 0 or ends[j] <= on:
            arr.append(None); ant.append(None)
            continue
        z = bisect.bisect_left(ons, on - 0.03)
        if z < len(N) and N[z]['onset'] < on + 0.25 * bd:
            arr.append('attacked'); ant.append(None)
            continue
        q = z - 1
        if q >= 0 and N[q]['onset'] >= on - 0.5 * bd and N[q]['onset'] + N[q]['duration'] >= on + 0.1 * bd:
            arr.append('anticipated')
            new, old = cx['ct'][sp['id']], cx['ct'][sp['prev']['id']]
            pc_new = (N[q]['p'] - sp['chord']['root']) % 12 if sp['chord'] and not sp['chord'].get('nc') else None
            oc = sp['prev']['chord']
            pc_old = (N[q]['p'] - oc['root']) % 12 if oc and not oc.get('nc') else None
            inn = pc_new is not None and pc_new in new
            ino = pc_old is not None and pc_old in old
            ant.append('both' if inn and ino else 'new' if inn else 'old' if ino else 'neither')
            continue
        if z < len(N) and N[z]['onset'] < on + bd and N[z]['span_id'] == sp['id']:
            arr.append('delayed'); ant.append(None)
            continue
        if q >= 0 and N[q]['onset'] + N[q]['duration'] > on:
            arr.append('held earlier'); ant.append(None)
            continue
        arr.append('silent'); ant.append(None)
    return {'change_arrival': arr, 'anticipated_pc': ant}


@indicator('in_breath', '박이 숨 안인가 · 쉰 시간', '앞뒤 · 호흡', 'beat', '상황')
def in_breath(solo, cx):
    """in_breath = 박의 가운데가 말과 말 사이 쉼 안에 있나. rest_elapsed = 쉼 안의 박에서 앞 말 소리가 끝난 뒤 지난 시간(박 · 초)과 앞 말 길이 칸(<4 · 4-12 · ≥12박)."""
    B, N, bon, bdur = solo['beats'], solo['notes'], cx['bon'], cx['bdur']
    ph = solo['phrases']
    ends = cx['ph_end_s']
    starts = [N[a]['onset'] for a, e in ph]
    lens_b = [(N[e]['t'] + (N[e]['dur_beats'] or 0)) - N[a]['t'] for a, e in ph]
    ib, rb, rs, pl = [], [], [], []
    for k, b in enumerate(B):
        mid = bon[k] + bdur[k] / 2
        j = bisect.bisect_right(starts, mid) - 1
        inside = j >= 0 and j + 1 < len(ph) and ends[j] <= mid < starts[j + 1]
        ib.append(int(inside))
        if inside:
            r = max(0.0, bon[k] - ends[j])
            rs.append(r); rb.append(r / bdur[k] if bdur[k] else None)
            pl.append(bucket(lens_b[j], [4, 12], ['<4', '4-12', '>=12']))
        else:
            rs.append(None); rb.append(None); pl.append(None)
    return {'in_breath': ib, 'rest_elapsed_b': rb, 'rest_elapsed_s': rs, 'rest_prev_len': pl}


# ================= note =================
@indicator('slot_in_beat', '박 안 자리', '리듬 · 박', 'note', '모양')
def slot_in_beat(solo, cx):
    """느낀 자리 f로: on(첫 칸) · & (0.5, 3:3 · 6:5 스윙 표기 포함) · T2 (1/3) · T3 (2/3) · e (1/4) · a (3/4) · x6 (1/6 · 5/6) · x. LB 박(4:{2,4})의 음은 'LB'. slot3 = on · & · other."""
    out, o3 = [], []
    for n in solo['notes']:
        f, tt, d = n['pos_felt'], n['tatum'], n['division'] or 1
        if d == 4 and n['beat_tats'] == {2, 4}:
            s = 'LB'
        elif tt == 1:
            s = 'on'
        elif abs(f - 0.5) < 1e-6:
            s = '&'
        elif abs(f - 1 / 3) < 1e-6:
            s = 'T2'
        elif abs(f - 2 / 3) < 1e-6:
            s = 'T3'
        elif abs(f - 0.25) < 1e-6:
            s = 'e'
        elif abs(f - 0.75) < 1e-6:
            s = 'a'
        elif abs(f - 1 / 6) < 1e-6 or abs(f - 5 / 6) < 1e-6:
            s = 'x6'
        else:
            s = 'x'
        out.append(s)
        o3.append('on' if s == 'on' else '&' if s == '&' else 'other')
    cx['slot'] = out
    return {'slot': out, 'slot3': o3}


@indicator('beat_pos', '마디 안 박 자리 (박 세기)', '리듬 · 박', 'note', '상황')
def beat_pos(solo, cx):
    """period가 4인 음만: 반 박 번호 '1' '1&' … '4&', 세기 3(1박) · 2(3박) · 1(2 · 4박) · 0(엇박). period 3은 1박만 셈. 그 밖 period는 NULL."""
    lab, w = [], []
    for n in solo['notes']:
        per = n['period']
        half = n['pos_felt'] >= 0.5
        if per == 4:
            lab.append(f"{n['beat']}{'&' if half else ''}")
            w.append(0 if half else {1: 3, 3: 2}.get(n['beat'], 1))
        elif per == 3:
            lab.append(f"p3:{n['beat']}{'&' if half else ''}")
            w.append(0 if half else (3 if n['beat'] == 1 else 1))
        else:
            lab.append(None); w.append(None)
    return {'beat_pos': lab, 'beat_w': w}


@indicator('btc', '다음 코드까지 남은 박', '화성 흐름', 'note', '상황')
def btc(solo, cx):
    """btc = span 끝 박 - t. 칸 ≤0.5 · ≤1 · ≤2 · ≤4 · >4, 솔로의 마지막 span은 'end'. since_change = t - span 첫 박, 칸 0-0.5 · 0.5-1 · 1-2 · 2-3 · 3-4 · 4-8 · 8+."""
    out, ob, sc, sb = [], [], [], []
    for n in solo['notes']:
        s = span_of(solo, n)
        v = s['end_bi'] - n['t']
        out.append(v)
        ob.append('end' if s['truncated'] else bucket(v, [0.5, 1, 2, 4], ['<=0.5', '<=1', '<=2', '<=4', '>4']))
        u = n['t'] - s['start_bi']
        sc.append(u)
        sb.append(bucket(u, [0.5, 1, 2, 3, 4, 8], ['0-0.5', '0.5-1', '1-2', '2-3', '3-4', '4-8', '8+']))
    return {'btc': out, 'btc_b': ob, 'since_change': sc, 'since_b': sb}


SNAP = [1 / 8, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 1.5, 2]


@indicator('ioi', '음 사이 시간 (ms · 박)', '리듬 · 박', 'note', '모양')
def ioi(solo, cx):
    """같은 말 안 다음 음까지: ms(시작 차이) · 박(t 차이) · 표준 값(1/8 · 1/6 · 1/5 · 1/4 · 1/3 · 1/2 · 2/3 · 3/4 · 1 · 1.5 · 2에서 ±0.03 안이면 그 값) · 12분의 1박 단위(24에서 자름)."""
    N = solo['notes']
    ms, b, snap, i12 = [], [], [], []
    for i, n in enumerate(N):
        j = cx['next'][i]
        if j is None:
            ms.append(None); b.append(None); snap.append(None); i12.append(None)
            continue
        m = N[j]
        ms.append(1000 * (m['onset'] - n['onset']))
        v = m['t'] - n['t']
        b.append(v)
        sv = None
        for x in SNAP:
            if abs(v - x) <= 0.03:
                sv = round(x, 3)
                break
        snap.append(sv)
        i12.append(min(24, max(0, round(v * 12))))
    cx['ioi12'] = i12
    return {'ioi_ms': ms, 'ioi_b': b, 'ioi_snap': snap, 'ioi12': i12}


@indicator('note_len', '음 길이 (박) · 머묾 표시', '리듬 · 박', 'note', '모양')
def note_len(solo, cx):
    """dur_beats = duration / beatdur. hold = 1박 넘게(뼈대의 '~'). 칸 <0.25 · 0.25-0.5 · 0.5-1 · 1-2 · 2+."""
    d = [n['dur_beats'] for n in solo['notes']]
    return {'dur_beats': d, 'hold': [int(x is not None and x >= 1) for x in d],
            'len_class': [bucket(x, [0.25, 0.5, 1, 2], ['<0.25', '0.25-0.5', '0.5-1', '1-2', '2+']) if x is not None else None for x in d]}


def tied_over(cx, N, i, nb):
    """음 i가 박 nb의 머리를 0.1박 넘게 울리고, 그 둘레(-0.03초 ~ +0.25박)에 다른 음이 없나"""
    if nb >= len(cx['bon']):
        return False
    n = N[i]
    on, bd = cx['bon'][nb], cx['bdur'][nb]
    if n['onset'] + n['duration'] < on + 0.1 * bd:
        return False
    if i + 1 < len(N) and on - 0.03 <= N[i + 1]['onset'] < on + 0.25 * bd:
        return False
    return True


@indicator('syncopation', '당김음 (박 넘어 끌기)', '리듬 · 박', 'note', '모양')
def syncopation(solo, cx):
    """박 뒤쪽 자리(&, T3, a)의 음 (period 4, 말 안, LB 박 아님): tied (다음 박 머리를 0.1박 넘게 울리고 그 둘레에 음이 없음) · next attacked · rest. 넘는 박: 1 · 3 · 2/4."""
    N = solo['notes']
    out, cr = [], []
    for i, n in enumerate(N):
        s = cx['slot'][i]
        if n['period'] != 4 or s not in ('&', 'T3', 'a'):
            out.append(None); cr.append(None)
            continue
        nb = n['bi'] + 1
        if tied_over(cx, N, i, nb):
            out.append('tied')
        elif nb < len(cx['bon']) and i + 1 < len(N) and cx['bon'][nb] - 0.03 <= N[i + 1]['onset'] < cx['bon'][nb] + 0.25 * cx['bdur'][nb]:
            out.append('next attacked')
        else:
            out.append('rest')
        nbeat = solo['beats'][nb]['beat'] if nb < len(solo['beats']) else None
        cr.append('1' if nbeat == 1 else '3' if nbeat == 3 else '2/4' if nbeat in (2, 4) else None)
    return {'sync': out, 'sync_beat': cr}


def tone_class_of(c, semi, next_c=None):
    """2판 (검수): 음계(canon.sc_set)와 같은 표 canon.TENSION에서. CT → ALT(도미넌트의 b9 #9 #11 b13) → T → AV → 적힌 텐션 T → OUT"""
    if c is None or c.get('nc'):
        return None
    semi %= 12
    if semi in ct_set(c):
        return 'CT'
    q = c['qual']
    if (dom_like(c, next_c) or q == 'dom') and semi in (1, 3, 6, 8):
        return 'ALT'
    t, av = TENSION.get(q, (set(), set()))
    if semi in t:
        return 'T'
    if semi in av:
        return 'AV'
    for num, acc in c['ext'].items():
        if num != 'alt' and wj.EXT_SEMI.get(num, {}).get(acc) == semi:
            return 'T'
    return 'OUT'


@indicator('chord_rel', '코드 안 도수 · 코드톤 갈래', '뼈대', 'note', '모양')
def chord_rel(solo, cx):
    """박 줄 코드에서 음의 도수 (1 · b9 · 9 · #9/b3 · 3 · 11 · #11/b5 · 5 · b13/#5 · 13/6 · bb7 · b7 · 7). tone_class: CT 코드톤 · T 자연 텐션 · ALT 도미넌트의 b9 #9 #11 b13 · AV 지나가는 음계 음 · OUT 그 밖."""
    rel, tc = [], []
    for n in solo['notes']:
        s = span_of(solo, n)
        c = s['chord']
        if c is None or c.get('nc'):
            rel.append(None); tc.append(None)
            continue
        semi = n['p'] - c['root']
        rel.append(wj.degree_name(c, semi))
        tc.append(tone_class_of(c, semi, s['next']['chord'] if s['next'] else None))
    cx['rel'], cx['tc'] = rel, tc
    return {'chord_rel': rel, 'tone_class': tc}


def word_of(solo, cx, i):
    """뼈대 낱말 하나 (설계의 규칙, 앞에서 맞는 것 먼저): H 머묾 → N 코드 없음 → L 착지(박 머리 코드톤 · 당겨 앉기) → 한 칸(1 · 2반음)이면 S 스케일 · C 밖 → 건너뛰면 A 코드톤 · C 반음으로 풀리는 밖 음 · S 다음에 한 칸 가는 음계 음 · 나머지 T · O."""
    N = solo['notes']
    n = N[i]
    pv = cx['prev'][i]
    nx = cx['next'][i]
    d = n['p'] - N[pv]['p'] if pv is not None else None
    dn = N[nx]['p'] - n['p'] if nx is not None else None
    s = span_of(solo, n)
    c = s['chord']
    pc = (n['p'] - c['root']) % 12 if c and not c.get('nc') else None
    ct, sc = cx['ct'][s['id']], cx['sc'][s['id']]
    on = n['tatum'] == 1
    dirc = '·' if d is None else '+' if d > 0 else '-' if d < 0 else '0'
    if c is None or c.get('nc'):  # 2판 (검수): N 먼저 (코드 없는 되풀이가 H로 레시피에 들어가던 것)
        return 'N', dirc, None, None
    if pv is not None and d == 0 and not (on and pc in ct):
        return 'H', '0', None, None
    st0 = 'start' if pv is None else None  # 2판 (검수): 말 · 소리 단위 첫 음은 건너뛰기 셈에서 따로
    if on and pc in ct:
        return 'L', dirc, 'on', None
    nb = n['bi'] + 1
    if n['pos_felt'] >= 0.5 and nb < len(solo['beats']) and tied_over(cx, N, i, nb):
        s2 = solo['spans'][solo['beats'][nb]['span_id']]
        c2 = s2['chord']
        if c2 is not None and not c2.get('nc') and ((n['p'] - c2['root']) % 12) in cx['ct'][s2['id']]:
            return 'L', dirc, 'push', wj.degree_name(c2, n['p'] - c2['root'])
    if d is not None and abs(d) in (1, 2):
        return ('S' if pc in sc else 'C'), dirc, None, None
    if pc in ct:
        return 'A', dirc, st0, None
    if pc not in sc and dn is not None and abs(dn) == 1:
        return 'C', dirc, st0, None
    if pc in sc and dn is not None and 1 <= abs(dn) <= 2:
        return 'S', dirc, st0, None
    if pc in sc:
        return 'T', dirc, st0, None
    alt = dom_like(c, s['next']['chord'] if s['next'] else None) and pc in (1, 3, 6, 8)
    return 'O', dirc, ('alt' if alt else st0), None


@indicator('skel_word', '뼈대 낱말 (음마다 하나)', '뼈대', 'note', '모양')
def skel_word(solo, cx):
    """음마다 낱말 하나: L 착지(on 박 머리 · push 당겨 앉기) · S 스케일 걸음 · C 반음 · 밖 걸음 · A 코드톤 건너뛰기 · H 머묾 · 되풀이, 남는 것 T 텐션 건너뛰기 · O 밖 건너뛰기(sub alt), N 코드 없음. 방향 + 위로 · - 아래로 · 0 같은 음 · '·' 말 처음 (L은 + = 아래에서 올라와 앉음). tok = 낱말 + 방향. rest_after: '_' 말 안 0.5박 넘는 쉼 · '|' 말 끝(쉼 칸 short <0.5초 · normal · long 긴 숨)."""
    N = solo['notes']
    W, D, SUB, TOK, PUSHREL, REST = [], [], [], [], [], []
    for i in range(len(N)):
        w, d, sub, prel = word_of(solo, cx, i)
        W.append(w); D.append(d); SUB.append(sub); TOK.append(w + d); PUSHREL.append(prel)
    gaps = cx.get('gap_rel_native')
    RIOI = []
    for i, n in enumerate(N):
        j = i + 1 if i + 1 < len(N) and N[i + 1]['phrase_id'] == n['phrase_id'] else None
        if j is not None:
            sil = N[j]['onset'] - (n['onset'] + n['duration'])  # 2판 (검수): 0.5박만 보면 빠른 곡에서 끊어 불기를 쉼으로 셌다
            REST.append('_' if sil >= max(0.5 * (n['beatdur_s'] or 0.5), 0.3) else '')
            RIOI.append('_' if N[j]['t'] - n['t'] >= 2 else '')
        else:
            REST.append('|'); RIOI.append('|')
    cx['word'], cx['tok'], cx['wsub'], cx['relpush'] = W, TOK, SUB, PUSHREL
    return {'word': W, 'wdir': D, 'wsub': SUB, 'tok': TOK, 'chord_rel_push': PUSHREL, 'rest_after': REST, 'rest_ioi': RIOI}


@indicator('approach_type', '착지로 들어가는 길', '뼈대', 'note', '모양')
def approach_type(solo, cx):
    """착지(L)마다 바로 앞 두 음으로: start (앞 음이 없거나 2박 넘게 앞) > repeat > enclosure (앞 두 음이 목표 위아래로 갈림, 1-2 · 1-3반음) > chrom_above · chrom_below (반음, 목표 코드 음계 밖) > step_above · step_below (≤2) > ct_skip_above · below (3-9반음, 목표 코드의 코드톤) > skip (3-4) > leap (≥5). chg = 앞 음과 코드 덩어리가 다름."""
    N = solo['notes']
    out, chg = [], []
    for i, n in enumerate(N):
        if cx['word'][i] != 'L':
            out.append(None); chg.append(None)
            continue
        push = cx['wsub'][i] == 'push'
        sid = solo['beats'][n['bi'] + 1]['span_id'] if push and n['bi'] + 1 < len(solo['beats']) else n['span_id']
        s = solo['spans'][sid]
        tct, tsc = cx['ct'][sid], cx['sc'][sid]
        root = s['chord']['root']
        p1 = cx['prev'][i]
        if p1 is None or n['t'] - N[p1]['t'] > 2:
            out.append('start'); chg.append(None)
            continue
        p2 = cx['prev'][p1]
        t = n['p']
        a = N[p1]['p'] - t
        chg.append(int(N[p1]['span_id'] != sid))
        if a == 0:
            out.append('repeat')
        elif p2 is not None and (N[p2]['p'] - t) * a < 0 and 1 <= abs(a) <= 2 and 1 <= abs(N[p2]['p'] - t) <= 3:
            out.append('enclosure')
        elif abs(a) == 1 and ((N[p1]['p'] - root) % 12) not in tsc:
            out.append('chrom_above' if a > 0 else 'chrom_below')
        elif abs(a) <= 2:
            out.append('step_above' if a > 0 else 'step_below')
        elif abs(a) <= 9 and ((N[p1]['p'] - root) % 12) in tct:
            out.append('ct_skip_above' if a > 0 else 'ct_skip_below')
        elif abs(a) <= 4:
            out.append('skip')
        else:
            out.append('leap')
    cx['approach'] = out
    return {'approach': out, 'approach_chg': chg}


@indicator('land_degree', '착지 도수 · 바뀐 코드 첫 음', '뼈대', 'note', '모양')
def land_degree(solo, cx):
    """land_rel = 착지의 도수 (당겨 앉기는 다음 박 코드에서). span_first = 새 코드 덩어리의 첫 박 안에 그 덩어리 첫 음으로 나온 음 · left_job = 떠나온 코드의 일."""
    N = solo['notes']
    lr, first, left = [], [], []
    seen = set()
    for i, n in enumerate(N):
        if cx['word'][i] == 'L':
            lr.append(cx['relpush'][i] if cx['wsub'][i] == 'push' else cx['rel'][i])
        else:
            lr.append(None)
        s = span_of(solo, n)
        f = s['id'] not in seen and n['t'] - s['start_bi'] < 1 and s['prev'] is not None
        seen.add(s['id'])
        first.append(int(f))
        left.append(cx['job'][s['prev']['id']] if f else None)
    return {'land_rel': lr, 'span_first': first, 'left_job': left}


IVB = [(0, 'repeat'), (1, 'half'), (2, 'whole'), (4, 'third'), (7, '4th-5th'), (12, '6th-oct'), (999, '>oct')]


def iv_bucket(d):
    if d is None:
        return None
    a = abs(d)
    for e, l in IVB:
        if a <= e:
            return l


@indicator('iv_prev', '앞 · 뒤 음과의 음정', '모양 · 음역', 'note', '모양')
def iv_prev(solo, cx):
    """같은 말 안 앞 음과의 음정(반음, 부호 있음)과 칸 repeat · half · whole · third · 4th-5th · 6th-oct · >oct. iv_next = 다음 음과의 음정."""
    N = solo['notes']
    a = [N[i]['p'] - N[cx['prev'][i]]['p'] if cx['prev'][i] is not None else None for i in range(len(N))]
    b = [N[cx['next'][i]]['p'] - N[i]['p'] if cx['next'][i] is not None else None for i in range(len(N))]
    cx['ivp'], cx['ivn'] = a, b
    return {'iv_prev': a, 'iv_prev_b': [iv_bucket(x) for x in a], 'iv_next': b}


@indicator('dir_run', '같은 방향 길이', '모양 · 음역', 'note', '모양')
def dir_run(solo, cx):
    """말 안에서 같은 방향 걸음이 이어진 길이(같은 음은 건너뜀)와 지금 음이 그 안 몇째인가. step_run = 1 · 2반음 걸음만 · chrom_run = 반음만."""
    N = solo['notes']
    n = len(N)
    rl, rp, srl, crl = [None] * n, [None] * n, [None] * n, [None] * n
    for k, (a, e) in enumerate(solo['phrases']):
        moves = [(i, cx['ivp'][i]) for i in range(a + 1, e + 1)]
        # 방향 사슬 (같은 음 건너뜀)
        runs, cur = [], []
        for i, d in moves:
            if d is None:  # 2판: 말 안 소리 쉼에서 끊긴 자리 (사슬도 끊는다)
                if cur:
                    runs.append(cur); cur = []
                continue
            if d == 0:
                continue
            if cur and (d > 0) != (cur[-1][1] > 0):
                runs.append(cur); cur = []
            cur.append((i, d))
        if cur:
            runs.append(cur)
        for r in runs:
            for pos, (i, d) in enumerate(r):
                rl[i], rp[i] = len(r), pos + 1

        def chain(ok):
            out, cur = [], []
            for i, d in moves:
                if d is None:
                    if cur:
                        out.append(cur)
                    cur = []
                    continue
                if ok(d) and cur and (d > 0) == (cur[-1][1] > 0):
                    cur.append((i, d))
                else:
                    if cur:
                        out.append(cur)
                    cur = [(i, d)] if ok(d) else []
            if cur:
                out.append(cur)
            return out
        for r in chain(lambda d: d != 0 and abs(d) <= 2):
            for i, d in r:
                srl[i] = len(r)
        for r in chain(lambda d: abs(d) == 1):
            for i, d in r:
                crl[i] = len(r)
    return {'run_len': rl, 'run_pos': rp, 'step_run': srl, 'chrom_run': crl}


@indicator('reg_zone', '내 음역 자리', '모양 · 음역', 'note', '상황')
def reg_zone(solo, cx):
    """솔로 자기 음 높이 분포에서: vlow <P10 · low P10-30 · mid P30-70 · high P70-90 · vhigh >P90. reg_rel = 솔로 가운데 음에서 반음."""
    q10, q30, q50, q70, q90 = cx['pq']
    z, rr = [], []
    for n in solo['notes']:
        p = n['p']
        z.append('vlow' if p < q10 else 'low' if p < q30 else 'mid' if p <= q70 else 'high' if p <= q90 else 'vhigh')
        rr.append(p - q50)
    cx['zone'] = z
    return {'reg_zone': z, 'reg_rel': rr}


@indicator('prev_move', '직전 걸음 (뜀 뒤 되돌기)', '모양 · 음역', 'note', '상황')
def prev_move(solo, cx):
    """앞 걸음 갈래(step 1-2 · skip 3-4 · leap 5-7 · big ≥8, up · down) × 지금 음이 솔로 가운데보다 위 · 아래. move_next = 다음 걸음이 reverse · continue · repeat."""
    q50 = cx['pq'][2]
    pm, nxt = [], []
    for i, n in enumerate(solo['notes']):
        d, dn = cx['ivp'][i], cx['ivn'][i]
        if d is None or d == 0:
            pm.append(None if d is None else 'repeat')
        else:
            a = abs(d)
            k = 'step' if a <= 2 else 'skip' if a <= 4 else 'leap' if a <= 7 else 'big'
            pm.append(f"{k}_{'up' if d > 0 else 'down'}|{'above' if n['p'] > q50 else 'below'}")
        if d in (None, 0) or dn is None:
            nxt.append(None)
        else:
            nxt.append('repeat' if dn == 0 else 'continue' if (dn > 0) == (d > 0) else 'reverse')
    return {'prev_move': pm, 'move_next': nxt}


@indicator('note_phrase_pos', '말 안 음 자리', '앞뒤 · 호흡', 'note', '상황')
def note_phrase_pos(solo, cx):
    """idx = 말 첫 음에서 몇째 · ridx = 끝에서. 4음 넘는 말: first · second · mid · penult · last, 8음 넘는 말: 10분위, head(앞 2) · body · tail(끝 2)."""
    idx, ridx, cl, dec, hbt = [], [], [], [], []
    for i, n in enumerate(solo['notes']):
        k, a, r, L = cx['pidx'][i]
        idx.append(a); ridx.append(r)
        if L < 4:
            cl.append('short')
        else:
            cl.append('first' if a == 0 else 'second' if a == 1 else 'last' if r == 0 else 'penult' if r == 1 else 'mid')
        dec.append(int(10 * a / L) if L >= 8 else None)
        hbt.append('head' if a < 2 else 'tail' if r < 2 else 'body')
    return {'ph_idx': idx, 'ph_ridx': ridx, 'ph_pos': cl, 'ph_decile': dec, 'ph_hbt': hbt}


@indicator('phrase_elapsed', '말 시작 뒤 박 · 초', '앞뒤 · 호흡', 'note', '상황')
def phrase_elapsed(solo, cx):
    """말 첫 음에서 지난 박(t 차이) · 초 · 6음 넘는 말에서 음 차례의 5분위."""
    N = solo['notes']
    b, s, q = [], [], []
    for i, n in enumerate(N):
        k, a, r, L = cx['pidx'][i]
        f = N[i - a]
        b.append(n['t'] - f['t']); s.append(n['onset'] - f['onset'])
        q.append(int(5 * a / L) if L >= 6 else None)
    return {'ph_elapsed_b': b, 'ph_elapsed_s': s, 'ph_quint': q}


@indicator('prev_words', '앞 낱말 두 개 (앞에서 한 말)', '앞뒤 · 호흡', 'note', '상황')
def prev_words(solo, cx):
    """같은 말 안 앞 두 음의 뼈대 낱말(낱말 + 방향, 없으면 '<') · 앞 착지의 도수 · 앞 음 뒤의 쉼 표시."""
    N = solo['notes']
    t1, t2, pl = [], [], []
    last_land = {}
    for i, n in enumerate(N):
        p1 = cx['prev'][i]
        p2 = cx['prev'][p1] if p1 is not None else None
        t1.append(cx['tok'][p1] if p1 is not None else '<')
        t2.append(cx['tok'][p2] if p2 is not None else '<')
        pid = n['phrase_id']
        pl.append(last_land.get(pid))
        if cx['word'][i] == 'L':
            last_land[pid] = cx['relpush'][i] if cx['wsub'][i] == 'push' else cx['rel'][i]
    return {'prev_tok1': t1, 'prev_tok2': t2, 'prev_land_rel': pl}


@indicator('deg_key', '키 안 음 도수', '키 안에서', 'note', '모양')
def deg_key(solo, cx):
    """deg_key = (음 - 곡 으뜸음) mod 12 · deg_local = 지역 으뜸음(rn_local)에서. 키 없으면 NULL."""
    key = solo.get('key')
    loc = cx['local']
    dk, dl = [], []
    for n in solo['notes']:
        dk.append((n['p'] - key[0]) % 12 if key else None)
        lt = loc[n['span_id']]
        dl.append((n['p'] - lt[0]) % 12 if lt else None)
    return {'deg_key': dk, 'deg_local': dl}


@indicator('loud_rel_phrase', '말 안 세기 (dB)', '표현', 'note', '모양')
def loud_rel_phrase(solo, cx):
    """lp = loud_med - 같은 말의 가운데 (쓸 만한 값: NULL 아님 · 0 넘음 · 솔로 가운데에서 30 dB 안, 말에 셋 넘게). 칸 accent ≥+3 · normal · soft -3 ~ -6 · ghost ≤-6."""
    N = solo['notes']
    vals = [n['loud_med'] for n in N if n['loud_med'] is not None and n['loud_med'] > 0]
    if not vals:
        return {'lp': [None] * len(N), 'lp_class': [None] * len(N)}
    sm = st.median(vals)
    ok = lambda v: v is not None and v > 0 and abs(v - sm) <= 30
    lp, cl = [None] * len(N), [None] * len(N)
    for a, e in solo['phrases']:
        vs = [N[i]['loud_med'] for i in range(a, e + 1) if ok(N[i]['loud_med'])]
        if len(vs) < 3:
            continue
        m = st.median(vs)
        for i in range(a, e + 1):
            v = N[i]['loud_med']
            if ok(v):
                x = v - m
                lp[i] = x
                cl[i] = 'accent' if x >= 3 else 'normal' if x > -3 else 'soft' if x > -6 else 'ghost'
    return {'lp': lp, 'lp_class': cl}


@indicator('artic_ratio', '끊음 비율 (길이 / 간격)', '표현', 'note', '모양')
def artic_ratio(solo, cx):
    """art = 길이 / 다음 음까지 간격 (같은 말 안). legato ≥0.85 · detached 0.5-0.85 · staccato <0.5."""
    N = solo['notes']
    a, c = [], []
    for i, n in enumerate(N):
        j = cx['next'][i]
        if j is None or N[j]['onset'] <= n['onset']:
            a.append(None); c.append(None)
            continue
        v = n['duration'] / (N[j]['onset'] - n['onset'])
        a.append(v)
        c.append('legato' if v >= 0.85 else 'detached' if v >= 0.5 else 'staccato')
    return {'art': a, 'art_class': c}


# ================= phrase (native · aseg 둘 다) =================
def phrase_rows(solo, cx, segs):
    """말 하나마다 기본 값 (지표 함수들이 같이 쓴다)"""
    N = solo['notes']
    rows = []
    for k, (a, e) in enumerate(segs):
        end_s = max(N[i]['onset'] + N[i]['duration'] for i in range(a, e + 1))
        rows.append({'a': a, 'e': e, 'n': e - a + 1, 'len_s': end_s - N[a]['onset'], 'len_b': (N[e]['t'] + (N[e]['dur_beats'] or 0)) - N[a]['t'], 'end_s': end_s})
    return rows


@indicator('phrase_len', '말 길이 (초 · 박 · 음 수)', '앞뒤 · 호흡', 'phrase', '모양')
def phrase_len(solo, cx):
    """음 수 · len_s (첫 음 시작 ~ 마지막 소리 끝) · len_b (박) · len_class = 솔로 안 3분위 S · M · L · short = 2초 아래."""
    R = cx['prow']
    ls = sorted(r['len_s'] for r in R)
    t1 = ls[len(ls) // 3] if ls else 0
    t2 = ls[2 * len(ls) // 3] if ls else 0
    cl = ['S' if r['len_s'] < t1 else 'M' if r['len_s'] < t2 else 'L' for r in R]
    cx['plen_class'] = cl
    return {'start_i': [r['a'] for r in R], 'end_i': [r['e'] for r in R], 'n_notes': [r['n'] for r in R], 'len_s': [r['len_s'] for r in R], 'len_b': [r['len_b'] for r in R],
            'plen_class': cl, 'short': [int(r['len_s'] < 2.0) for r in R]}


@indicator('rest_before', '말 앞 쉼 (숨 길이) · 긴 숨', '앞뒤 · 호흡', 'phrase', '모양')
def rest_before(solo, cx):
    """gap_s = 첫 음 - 앞 말 소리 끝 (음수면 0) · gap_b (박) · onset_gap_b = 첫 t - 앞 말 마지막 음 t (울림과 상관없어 앱과 견줄 때) · gap_rel = gap_s / 앞 쉼 8개까지의 가운데 (첫 쉼은 빠르기 띠의 실제 가운데) · long_breath = gap_rel ≥ 2."""
    N = solo['notes']
    R = cx['prow']
    gs, gb, og, gr, lb = [None], [None], [None], [None], [0]
    hist = []
    for k in range(1, len(R)):
        r, p = R[k], R[k - 1]
        g = max(0.0, N[r['a']]['onset'] - p['end_s'])
        gs.append(g)
        bd = N[r['a']]['beatdur_s'] or 0.5
        gb.append(g / bd)
        og.append(N[r['a']]['t'] - N[p['e']]['t'])
        base = st.median(hist[-8:]) if hist else BAND_GAP.get(solo['band5'], 0.7)
        v = g / base if base > 0 else None
        gr.append(v)
        lb.append(int(v is not None and v >= 2.0))
        hist.append(g)
    cx['gap_s'], cx['long'] = gs, lb
    # 12-17: 끝 음 시작 → 다음 첫 음 (초) 기준의 긴 숨 — 울림(기타 · 앱)이 소리 쉼을 덮어도 같은 자로 (앞 8개 가운데의 2배 넘게)
    BAND_OGAP = {'slow': 1.43, 'medium': 1.14, 'medium-up': 1.07, 'fast': 0.9, 'up': 0.78}
    os_, orl, olb = [None], [None], [0]
    oh = []
    for k in range(1, len(R)):
        v = N[R[k]['a']]['onset'] - N[R[k - 1]['e']]['onset']
        os_.append(v)
        base = st.median(oh[-8:]) if oh else BAND_OGAP.get(solo['band5'], 1.0)
        r = v / base if base > 0 else None
        orl.append(r)
        olb.append(int(r is not None and r >= 2.0))
        oh.append(v)
    return {'gap_before_s': gs, 'gap_before_b': gb, 'onset_gap_before_b': og, 'gap_rel': gr, 'long_breath_before': lb, 'onset_gap_s': os_, 'onset_gap_rel': orl, 'long_breath_onset': olb}


@indicator('paragraph', '문단 (번호 · 길이 · 구실)', '앞뒤 · 호흡', 'phrase', '모양')
def paragraph(solo, cx):
    """문단 = 긴 숨 없이 이어진 말들 (솔로 첫 말이 문단 0을 연다). para_id · para_len(말 수) · para_role only · first · mid · last (뒤를 봐야 아는 결과라 '모양'. 고르기 전에 볼 수 있는 것은 para_pos)."""
    R, N = cx['prow'], solo['notes']
    pid, idx = [], []
    cur = -1
    for k in range(len(R)):
        if k == 0 or cx['long'][k]:
            cur += 1
            c = 0
        pid.append(cur); idx.append(c); c += 1
    plen = collections.Counter(pid)
    role, el = [], []
    first_on = {}
    for k in range(len(R)):
        L = plen[pid[k]]
        role.append('only' if L == 1 else 'first' if idx[k] == 0 else 'last' if idx[k] == L - 1 else 'mid')
        first_on.setdefault(pid[k], N[R[k]['a']]['onset'])
        el.append(N[R[k]['a']]['onset'] - first_on[pid[k]])
    cx['para'] = pid
    cx['para_idx'], cx['para_el'] = idx, el
    return {'para_id': pid, 'para_len': [plen[p] for p in pid], 'para_role': role}


@indicator('para_pos', '문단 안 자리 (지금까지)', '앞뒤 · 호흡', 'phrase', '상황')
def para_pos(solo, cx):
    """고르기 전에 볼 수 있는 것만: idx_in_para (문단에서 몇째 말) · para_elapsed_s (문단 시작부터 이 말 시작까지 초)."""
    return {'idx_in_para': cx['para_idx'], 'para_elapsed_s': cx['para_el']}


@indicator('prev_phrase', '앞 말 (길이) · 짧은 말 무리', '앞뒤 · 호흡', 'phrase', '상황')
def prev_phrase(solo, cx):
    """고르기 전에 볼 수 있는 것: prev_len_b · prev_len_s = 앞 말 길이 · prev_short = 앞 말이 2초 아래 · short_run = 앞까지 이어진 짧은 말 수 (이 말은 빼고)."""
    R = cx['prow']
    pl, ps, psh, sr = [], [], [], []
    run = 0
    for k, r in enumerate(R):
        pl.append(R[k - 1]['len_b'] if k else None)
        ps.append(R[k - 1]['len_s'] if k else None)
        psh.append(int(R[k - 1]['len_s'] < 2.0) if k else None)
        sr.append(run)
        run = run + 1 if r['len_s'] < 2.0 else 0
    return {'prev_len_b': pl, 'prev_len_s': ps, 'prev_short': psh, 'short_run': sr}


@indicator('len_after', '말 뒤 쉼 · 길이 갈래 (결과)', '앞뒤 · 호흡', 'phrase', '모양')
def len_after(solo, cx):
    """뒤를 봐야 아는 것: next_gap_b = 이 말 뒤 쉼(박) · prev_class = 앞 말의 솔로 안 3분위 S · M · L."""
    R = cx['prow']
    N = solo['notes']
    ng, pc = [], []
    for k, r in enumerate(R):
        if k + 1 < len(R):
            g = max(0.0, N[R[k + 1]['a']]['onset'] - r['end_s'])
            ng.append(g / (N[R[k + 1]['a']]['beatdur_s'] or 0.5))
        else:
            ng.append(None)
        pc.append(cx['plen_class'][k - 1] if k else '<')
    return {'next_gap_b': ng, 'prev_class': pc}


def vs_change(t, s, end=False):
    since = t - s['start_bi']
    btc = s['end_bi'] - t
    if since < 0.25:
        return 'on change'
    if end and since < 1:
        return 'within 1 after'
    if not s['truncated'] and btc <= 1:
        return '<=1 before next'
    if not s['truncated'] and btc <= 2 and not end:
        return '1-2 before next'
    return 'mid-chord'


@indicator('phrase_start_slot', '말 시작 자리', '앞뒤 · 호흡', 'phrase', '모양')
def phrase_start_slot(solo, cx):
    """첫 음의 박 자리(beat_pos) · on · & · other · 못갖춘(마디 뒤 절반에서 시작해 다음 마디로 넘어감) · 못갖춘 음 수 · 코드 바뀜과의 사이(on change · ≤1박 앞 · 1-2박 앞 · mid-chord) · 4 · 8마디 묶음 안 마디 · 구간 안 마디 (못갖춘은 들어가는 마디)."""
    R, N, B = cx['prow'], solo['notes'], solo['beats']
    hp = cx['beat_cols']
    out = {k: [] for k in ('start_pos', 'start_slot3', 'pickup', 'pickup_len', 'start_vs_change', 'start_phase4', 'start_phase8', 'start_form_bar')}
    for r in R:
        n = N[r['a']]
        pos = f"{n['beat']}{'&' if n['pos_felt'] >= 0.5 else ''}" if n['period'] == 4 else None
        out['start_pos'].append(pos)
        out['start_slot3'].append(cx['slot3'][r['a']])
        half = (2 * (n['beat'] - 1) + (n['pos_felt'] >= 0.5)) if n['period'] == 4 else None
        later = [i for i in range(r['a'], r['e'] + 1) if N[i]['bar'] != n['bar']]
        pk = int(half is not None and half >= 4 and bool(later))
        out['pickup'].append(pk)
        out['pickup_len'].append((later[0] - r['a']) if pk else 0)
        out['start_vs_change'].append(vs_change(n['t'], span_of(solo, n)))
        bi = N[later[0]]['bi'] if pk else n['bi']
        out['start_phase4'].append(hp['phase4'][bi]); out['start_phase8'].append(hp['phase8'][bi]); out['start_form_bar'].append(hp['bar_in_section'][bi])
    return out


@indicator('phrase_end_slot', '말 끝 자리 · 끝 음', '앞뒤 · 호흡', 'phrase', '모양')
def phrase_end_slot(solo, cx):
    """끝 음의 박 자리 · 박 안 자리 · 길이(박 · 초) · 도수 · 코드톤 갈래 · 그 코드의 일 · 코드 바뀜과의 사이 (on change · ≤1박 앞 · 바뀐 뒤 1박 안 · mid-chord) · 4마디 묶음 안 마디 · 구간 안 마디."""
    R, N = cx['prow'], solo['notes']
    hp = cx['beat_cols']
    out = {k: [] for k in ('end_pos', 'end_slot', 'end_dur_b', 'end_dur_s', 'end_rel', 'end_tc', 'end_job', 'end_vs_change', 'end_phase4', 'end_form_bar')}
    for r in R:
        i = r['e']
        n = N[i]
        out['end_pos'].append(f"{n['beat']}{'&' if n['pos_felt'] >= 0.5 else ''}" if n['period'] == 4 else None)
        out['end_slot'].append(cx['slot'][i])
        out['end_dur_b'].append(n['dur_beats']); out['end_dur_s'].append(n['duration'])
        out['end_rel'].append(cx['rel'][i]); out['end_tc'].append(cx['tc'][i])
        out['end_job'].append(cx['job'][n['span_id']])
        out['end_vs_change'].append(vs_change(n['t'], span_of(solo, n), end=True))
        out['end_phase4'].append(hp['phase4'][n['bi']]); out['end_form_bar'].append(hp['bar_in_section'][n['bi']])
    return out


IDEA_RE = re.compile(r'^(~?)(#*\d*)([*+\-=]?)([a-z_/0-9]+)$')


def parse_idea(v):
    """IDEA 값 → (void, glued, 거리, 꾸밈, 큰 갈래, 전체 갈래)"""
    if v is None:
        return None
    void = v.startswith('void->')
    s = v[6:] if void else v
    s = s.split(':')[0]
    if s.startswith('*'):  # '*theme' 같은 것
        s = s[1:]
    m = IDEA_RE.match(s)
    if not m:
        return (void, False, 0, '', s.split('_')[0], s)
    glued = m.group(1) == '~'
    h = m.group(2)
    dist = 0
    if h:
        num = re.findall(r'\d+', h)
        dist = int(num[0]) if num else h.count('#')
    mod = m.group(3)
    typ = m.group(4)
    if mod and not dist:
        dist = 1
    main = typ.split('_')[0]
    main = re.sub(r'\d+', '', main)
    return (void, glued, dist, mod, main, typ)


@indicator('idea_backref', '앞 말 받기 (전문가 표시)', '앞뒤 · 호흡', 'phrase', '모양')
def idea_backref(solo, cx):
    """말 첫 음에서 시작하는 IDEA 단위로: new · rep# (바로 앞을 되풀이 · 바꿔) · seq+ · seq- (바로 앞을 위 · 아래로 옮김) · back#N (2개 넘게 앞) · glued ('~' = 같은 말로 이어 붙임, 변형 아님) · cont (말 경계가 단위 안) · void->new (일부러 쉰 뒤 새 생각). idea_main = 큰 갈래 (lick · line · melody · rhythm · expressive …)."""
    if cx['seg'] != 'native':
        n = len(cx['prow'])
        return {'idea_class': [None] * n, 'idea_main': [None] * n}
    starts = {s: v for s, e, v in solo['ideas']}
    cl, mn = [], []
    for r in cx['prow']:
        v = starts.get(r['a'])
        if v is None:
            cl.append('cont'); mn.append(None)
            continue
        p = parse_idea(v)
        void, glued, dist, mod, main, typ = p
        mn.append(main)
        if glued:
            cl.append('glued')
        elif dist == 0:
            cl.append('void->new' if void else 'new')
        elif dist == 1 and mod in ('+', '-'):
            cl.append('seq' + mod)
        elif dist == 1:
            cl.append('rep#')
        else:
            cl.append('back#N')
    return {'idea_class': cl, 'idea_main': mn}


def run_same(N, a1, a2, n1, n2):
    """두 말의 첫 음부터 느슨하게 같은 모양이 몇 음 이어지나 (음정 부호 같음 · 차이 ≤2반음 · 간격 차이 ≤0.26박)"""
    k = 0
    while k + 1 < n1 and k + 1 < n2:
        d1 = N[a1 + k + 1]['p'] - N[a1 + k]['p']
        d2 = N[a2 + k + 1]['p'] - N[a2 + k]['p']
        i1 = N[a1 + k + 1]['t'] - N[a1 + k]['t']
        i2 = N[a2 + k + 1]['t'] - N[a2 + k]['t']
        if (d1 > 0) != (d2 > 0) or (d1 == 0) != (d2 == 0) or abs(d1 - d2) > 2 or abs(i1 - i2) > 0.26:
            break
        k += 1
    return k + 1 if k else (1 if n1 and n2 else 0)


@indicator('echo_sim', '앞 말과 닮음 (앱과 같은 잣대)', '앞뒤 · 호흡', 'phrase', '모양')
def echo_sim(solo, cx):
    """앞 말과: start_run = 첫 음부터 느슨하게 같은 모양이 이어진 음 수 · iv5_sim = 처음 5개 음정이 1반음 안으로 같은 몫 · echo_shift = 첫 음 높이 차이."""
    R, N = cx['prow'], solo['notes']
    sr, iv, sh = [None], [None], [None]
    for k in range(1, len(R)):
        a, p = R[k], R[k - 1]
        sr.append(run_same(N, p['a'], a['a'], p['n'], a['n']))
        m = min(5, p['n'] - 1, a['n'] - 1)
        if m >= 1:
            same = sum(1 for j in range(m) if abs((N[p['a'] + j + 1]['p'] - N[p['a'] + j]['p']) - (N[a['a'] + j + 1]['p'] - N[a['a'] + j]['p'])) <= 1)
            iv.append(same / m)
        else:
            iv.append(None)
        sh.append(N[a['a']]['p'] - N[p['a']]['p'])
    return {'start_run': sr, 'iv5_sim': iv, 'echo_shift': sh}


@indicator('phrase_arc', '말의 활 · 폭 · 새 말 첫 음 자리', '모양 · 음역', 'phrase', '모양')
def phrase_arc(solo, cx):
    """5음 넘는 말: drift (끝 - 첫 음: lower < -2 · higher > +2 · same) · 첫 꼭대기 자리 5분위 · 첫 · 꼭대기 · 바닥 · 끝 음의 음역 자리. range_st = 폭(반음). start_jump = 앞 말 끝 음 → 이 말 첫 음 (반음) · prev_end_zone."""
    R, N = cx['prow'], solo['notes']
    z = cx['zone']
    out = {k: [] for k in ('arc_drift', 'arc_peak_q', 'zone_start', 'zone_peak', 'zone_low', 'zone_end', 'range_st', 'start_jump', 'prev_end_zone')}
    for k, r in enumerate(R):
        ps = [N[i]['p'] for i in range(r['a'], r['e'] + 1)]
        out['range_st'].append(max(ps) - min(ps))
        if r['n'] >= 5:
            d = ps[-1] - ps[0]
            out['arc_drift'].append('lower' if d < -2 else 'higher' if d > 2 else 'same')
            pk = ps.index(max(ps))
            lo = ps.index(min(ps))
            out['arc_peak_q'].append(min(4, int(5 * pk / (len(ps) - 1))))
            out['zone_start'].append(z[r['a']]); out['zone_peak'].append(z[r['a'] + pk]); out['zone_low'].append(z[r['a'] + lo]); out['zone_end'].append(z[r['e']])
        else:
            for c in ('arc_drift', 'arc_peak_q', 'zone_start', 'zone_peak', 'zone_low', 'zone_end'):
                out[c].append(None)
        if k:
            out['start_jump'].append(N[r['a']]['p'] - N[R[k - 1]['e']]['p'])
            out['prev_end_zone'].append(z[R[k - 1]['e']])
        else:
            out['start_jump'].append(None); out['prev_end_zone'].append(None)
    return out


# ================= solo (뒤에 계산: 말 · 박 지표가 필요한 것) =================
@indicator('breath_ratio', '숨 비율 · 쉼의 들쭉날쭉', '앞뒤 · 호흡', 'solo', '모양')
def breath_ratio(solo, cx):
    """breath_ratio = 말 사이 쉼의 합 / (마지막 소리 끝 - 첫 음). 말 8개 넘는 솔로: gap_cv (쉼의 변동 계수) · gap_p90_50 · s2s_cv (말 시작 간격의 변동) · s2s_even (잇단 시작 간격이 ±10% 안인 몫). landing_rate = 말 안 박 가운데 박 머리 착지 박의 몫."""
    N = solo['notes']
    gs = [g for g in cx['gap_s_native'] if g is not None]
    tot = (max(n['onset'] + n['duration'] for n in N) - N[0]['onset']) if N else 0
    out = {'breath_ratio': (sum(gs) / tot) if tot else None, 'gap_cv': None, 'gap_p90_50': None, 's2s_cv': None, 's2s_even': None}
    if len(solo['phrases']) >= 8 and gs:
        m = st.mean(gs)
        out['gap_cv'] = (st.pstdev(gs) / m) if m else None
        g2 = sorted(gs)
        p50, p90 = g2[len(g2) // 2], g2[min(len(g2) - 1, int(0.9 * len(g2)))]
        out['gap_p90_50'] = (p90 / p50) if p50 else None
        s2s = [N[solo['phrases'][k + 1][0]]['onset'] - N[solo['phrases'][k][0]]['onset'] for k in range(len(solo['phrases']) - 1)]
        if s2s:
            ms = st.mean(s2s)
            out['s2s_cv'] = (st.pstdev(s2s) / ms) if ms else None
            ev = [1 for x, y in zip(s2s, s2s[1:]) if y and abs(x / y - 1) <= 0.1]
            out['s2s_even'] = len(ev) / max(1, len(s2s) - 1)
    lr = cx['beat_cols'].get('land_beat')
    if lr:
        inside = [v for v in lr if v is not None and v != 'no chord']
        out['landing_rate'] = (sum(1 for v in inside if v == 'landing') / len(inside)) if inside else None
    return out


# 박 단계의 착지 비율 (뼈대 낱말 뒤에 계산)
@indicator('landing_rate', '박마다 착지 · 첫 음 갈래', '뼈대', 'beat', '모양')
def landing_rate(solo, cx):
    """말 안 박마다 첫 음으로: landing (박 머리 착지) · onbeat scale (박 머리 음계 음, 코드톤 아님) · onbeat out · repeat · offbeat first (첫 음이 박 뒤) · no onset · no chord."""
    pb = phrase_beat_map(solo, cx)
    N = solo['notes']
    out = []
    for k, b in enumerate(solo['beats']):
        if pb[k] is None:
            out.append(None)
            continue
        s = solo['spans'][b['span_id']]
        if s['chord'] is None or s['chord'].get('nc'):
            out.append('no chord')
            continue
        ns = cx['byb'].get(k, [])
        if not ns:
            out.append('no onset')
            continue
        f = ns[0]
        i = f['idx']
        if f['tatum'] != 1:
            out.append('offbeat first')
        elif cx['word'][i] == 'L':
            out.append('landing')
        elif cx['word'][i] == 'H':
            out.append('repeat')
        elif ((f['p'] - s['chord']['root']) % 12) in cx['sc'][s['id']]:
            out.append('onbeat scale')
        else:
            out.append('onbeat out')
    return {'land_beat': out}


# ================= unit =================
def rhythm_sig(solo, cx, a, e):
    N = solo['notes']
    st0 = cx['slot3'][a]
    iv = [min(24, max(0, round((N[i + 1]['t'] - N[i]['t']) * 12))) for i in range(a, e)]
    return st0 + '(' + ','.join(map(str, iv)) + ')'


@indicator('landing_path', '착지 사이 길 · 앞뒤 조각', '뼈대', 'unit', '모양')
def landing_path(solo, cx):
    """착지 La 뒤부터 다음 착지 Lb까지(Lb 포함)의 낱말 차례, 같은 말 안 · 사이 음 6개까지 (넘으면 'long:N'). n_between · beats_between · iv_land (La → Lb 반음) · chg (코드 덩어리가 바뀜) · La · Lb 도수 · 리듬 무늬 (시작 자리 + 12분의 1박 간격) · 앞 길 · 다음 길 · 말 안 몇째 · 말의 마지막 길."""
    N = solo['notes']
    rows = []
    for k, (a, e) in enumerate(solo['phrases']):
        lands = [i for i in range(a, e + 1) if cx['word'][i] == 'L']
        prow = []
        for x, y in zip(lands, lands[1:]):
            nb = y - x - 1
            key = ' '.join(cx['tok'][x + 1:y + 1]) if nb <= 6 else f'long:{nb}'
            ra = cx['relpush'][x] if cx['wsub'][x] == 'push' else cx['rel'][x]
            rb = cx['relpush'][y] if cx['wsub'][y] == 'push' else cx['rel'][y]
            sa = solo['beats'][N[x]['bi'] + 1]['span_id'] if cx['wsub'][x] == 'push' and N[x]['bi'] + 1 < len(solo['beats']) else N[x]['span_id']
            sb = solo['beats'][N[y]['bi'] + 1]['span_id'] if cx['wsub'][y] == 'push' and N[y]['bi'] + 1 < len(solo['beats']) else N[y]['span_id']
            prow.append({'seg': 'path', 'start_i': x, 'end_i': y, 'phrase_id': k, 'key': key, 'n_between': nb, 'beats_between': N[y]['t'] - N[x]['t'],
                         'iv_land': N[y]['p'] - N[x]['p'], 'chg': int(sa != sb), 'land_a_rel': ra, 'land_b_rel': rb,
                         'rhythm_sig': rhythm_sig(solo, cx, x, y) if nb <= 6 else None, 'lb_span': sb})
        for j, r in enumerate(prow):
            r['prev_key'] = prow[j - 1]['key'] if j else '<start>'
            r['next_key'] = prow[j + 1]['key'] if j + 1 < len(prow) else '<end>'
            r['idx_in_phrase'] = j
            r['last_in_phrase'] = int(j == len(prow) - 1)
        rows += prow
    # 2판 (검수 self_reuse): 같은 길을 이 솔로에서 마지막으로 쓴 뒤 몇 길 · 몇 초 · 앞 10길 안에 몇 번
    last = {}
    hist = []
    for k, r in enumerate(rows):
        key = r['key']
        if key in last:
            r['reuse_gap'] = k - last[key][0]
            r['reuse_gap_s'] = N[r['start_i']]['onset'] - last[key][1]
        else:
            r['reuse_gap'] = None
            r['reuse_gap_s'] = None
        r['recent10'] = sum(1 for x in hist[-10:] if x == key)
        last[key] = (k, N[r['start_i']]['onset'])
        hist.append(key)
    return rows


@indicator('idea_unit', '전문가 생각 단위 (IDEA)', '앞뒤 · 호흡', 'unit', '모양')
def idea_unit(solo, cx):
    """IDEA 단위마다: 값 그대로(key) · 큰 갈래 · 이어 붙임(~) · 앞 단위 거리 · 꾸밈(* 바꿈 · + 위로 · - 아래로 · = 그대로) · 일부러 쉰 뒤(void)."""
    rows = []
    for s, e, v in solo['ideas']:
        p = parse_idea(v)
        if p is None:
            continue
        void, glued, dist, mod, main, typ = p
        rows.append({'seg': 'idea', 'start_i': s, 'end_i': e, 'phrase_id': solo['notes'][s]['phrase_id'] if s < len(solo['notes']) else None, 'key': v,
                     'idea_type': main, 'idea_sub': typ, 'idea_glue': int(glued), 'idea_backref': dist, 'idea_mod': mod or None, 'idea_void': int(void)})
    return rows


@indicator('change_crossing', '코드 바뀜 건너기 (음정 · 가이드톤)', '뼈대', 'unit', '모양')
def change_crossing(solo, cx):
    """코드 덩어리가 바뀌는 자리마다 같은 말 안에서: 바뀌기 1박 안 앞의 마지막 음 + 바뀐 뒤 1박 안의 첫 음. 음정 갈래(same · step ≤2 · third ≤4 · leap) · 옛 코드 도수 → 새 코드 도수 · 가이드톤 움직임(3 · 7도 → 3 · 7도, 2반음 안)."""
    N = solo['notes']
    rows = []
    for k, (a, e) in enumerate(solo['phrases']):
        for i in range(a, e):
            j = i + 1
            si, sj = N[i]['span_id'], N[j]['span_id']
            if si == sj:
                continue
            s2 = solo['spans'][sj]
            if s2['start_bi'] - N[i]['t'] > 1 or N[j]['t'] - s2['start_bi'] >= 1:
                continue
            d = N[j]['p'] - N[i]['p']
            a1, a2 = cx['rel'][i], cx['rel'][j]
            gt = int(a1 in ('3', 'b3', 'b7', '7') and a2 in ('3', 'b3', 'b7', '7') and abs(d) <= 2)
            cls = 'same' if d == 0 else 'step' if abs(d) <= 2 else 'third' if abs(d) <= 4 else 'leap'
            rows.append({'seg': 'cross', 'start_i': i, 'end_i': j, 'phrase_id': k, 'key': f'{a1}>{a2}({d:+d})', 'iv_land': d, 'cross_class': cls,
                         'land_a_rel': a1, 'land_b_rel': a2, 'gt_move': gt, 'left_job': cx['job'][si], 'lb_span': sj})
    return rows


# ================= 2판 (12-17, 검수가 빠졌다고 한 것) =================
def form_shape(form):
    """곡 형식 글('A8A8B8A8')을 글자 모양 · 마디 합으로"""
    parts = re.findall(r"([A-Za-z])'?(\d+)", form or '')
    if not parts:
        return None, None
    letters = ''.join(p[0].upper() for p in parts)
    return letters, sum(int(p[1]) for p in parts)


@indicator('tune_family', '곡의 화성 틀 (묶음)', '곡', 'solo', '메타')
def tune_family(solo, cx):
    """검수: compid로 세면 블루스 97솔로 · 리듬 체인지 곡들이 다 다른 곡으로 세진다. blues (template Blues · BLUES) · rhythm (template에 Rhythm, 대소문자 무시) · modal (MODAL · FREE · open) · 그 밖은 'tune:compid'. form_shape = 형식 글자 모양(AABA · ABAC · AB · A …) · form_bars = 마디 합."""
    m = solo['meta']
    tpl, ton, form = (m.get('template') or '').lower(), (m.get('tonalitytype') or ''), (m.get('form') or '')
    if tpl == 'blues' or ton == 'BLUES':
        fam = 'blues'
    elif 'rhythm' in tpl:
        fam = 'rhythm'
    elif ton in ('MODAL', 'FREE') or form == 'open':
        fam = 'modal'
    else:
        fam = f"tune:{m.get('compid')}"
    letters, bars = form_shape(form)
    return {'tune_family': fam, 'form_shape': letters, 'form_bars': bars}


@indicator('prev_span', '앞 코드에서 온 길', '화성 흐름', 'span', '상황')
def prev_span(solo, cx):
    """검수: 화성 흐름은 앞뒤로 본다. prev_family = 앞 코드 종류 · prev_job = 앞 코드의 일 · came_by = 앞 근음에서 지금 근음으로 움직임 (down5 = 4도 위로 풀려 옴 · down½ …)."""
    pf, pj, cb = [], [], []
    for s in solo['spans']:
        p = s['prev']
        if p is None:
            pf.append(None); pj.append(None); cb.append(None)
            continue
        pf.append(p['family'])
        pj.append(cx['job'][p['id']])
        c, pc = s['chord'], p['chord']
        if c is None or c.get('nc') or pc is None or pc.get('nc'):
            cb.append('none')
        else:
            cb.append(MOTION[(c['root'] - pc['root']) % 12])
    return {'prev_family': pf, 'prev_job': pj, 'came_by': cb}


@indicator('lookahead', '앞으로 올 코드', '화성 흐름', 'span', '상황')
def lookahead(solo, cx):
    """next_family · next_len (다음 코드 박 수) · next_job · next2_family (그다음 코드)."""
    nf, nl, nj, n2 = [], [], [], []
    for s in solo['spans']:
        x = s['next']
        nf.append(x['family'] if x else None)
        nl.append(x['len'] if x else None)
        nj.append(cx['job'][x['id']] if x else None)
        n2.append(x['next']['family'] if x and x['next'] else None)
    return {'next_family': nf, 'next_len': nl, 'next_job': nj, 'next2_family': n2}


@indicator('span_outline', '코드 하나 안에서 코드음 그리기', '뼈대', 'span', '모양')
def span_outline(solo, cx):
    """검수: 코드 덩어리 안 음들이 그 코드의 근음 · 3도 · 5도 · 7도(6)를 소리 냈나. span_notes = 그 덩어리 안 음 수 · has1 · has3 · has5 · has7 · has37 (3 · 7도 둘 다)."""
    by = collections.defaultdict(set)
    cnt = collections.Counter()
    for n in solo['notes']:
        s = solo['spans'][n['span_id']]
        c = s['chord']
        if c is None or c.get('nc'):
            continue
        by[s['id']].add((n['p'] - c['root']) % 12)
        cnt[s['id']] += 1
    out = {k: [] for k in ('span_notes', 'has1', 'has3', 'has5', 'has7', 'has37')}
    for s in solo['spans']:
        c = s['chord']
        if c is None or c.get('nc') or not cnt[s['id']]:
            for k in out:
                out[k].append(None if k != 'span_notes' else cnt[s['id']])
            continue
        pcs = by[s['id']]
        sev = {'7': 11, 'b7': 10, '6': 9, 'bb7': 9}.get(c['sev'])
        h3 = c['third'] in pcs
        h7 = (sev in pcs) if sev is not None else None
        out['span_notes'].append(cnt[s['id']])
        out['has1'].append(int(0 in pcs)); out['has3'].append(int(h3)); out['has5'].append(int(c['fifth'] in pcs))
        out['has7'].append(None if h7 is None else int(h7)); out['has37'].append(None if h7 is None else int(h3 and h7))
    return out


@indicator('lookahead_beat', '앞 4 · 8박의 코드 바뀜', '화성 흐름', 'beat', '상황')
def lookahead_beat(solo, cx):
    """박마다 앞으로 4박 · 8박 안에 코드가 몇 번 바뀌나 (바뀜 빽빽함)."""
    starts = sorted(s['start_bi'] for s in solo['spans'][1:])
    c4, c8 = [], []
    for b in solo['beats']:
        k = b['i']
        a = bisect.bisect_right(starts, k)
        c4.append(bisect.bisect_right(starts, k + 4) - a)
        c8.append(bisect.bisect_right(starts, k + 8) - a)
    return {'chg_next4': c4, 'chg_next8': c8}


@indicator('inner_line', '같은 코드 안 속음 움직임', '화성 흐름', 'beat', '상황')
def inner_line(solo, cx):
    """검수: 근음 · 종류는 그대로인데 코드 글이 바뀐 박 (7도 · 텐션 · 베이스만 바뀜: 라인 클리셰 · 베이스 내려가기). inner_kind = sev · ext · bass (여럿이면 쉼표)."""
    out, kind = [], []
    prev = None
    for b in solo['beats']:
        c = b['chord']
        sp = solo['spans'][b['span_id']]
        if b['chord_changed'] and sp['start_bi'] != b['i'] and prev is not None and c is not None and not c.get('nc'):
            ks = [k for k in ('sev', 'ext', 'bass') if c.get(k) != prev.get(k)]
            out.append(int(bool(ks))); kind.append(','.join(ks) or None)
        else:
            out.append(0); kind.append(None)
        if c is not None and not c.get('nc'):
            prev = c
    return {'inner_change': out, 'inner_kind': kind}


def window_of(solo, cx, b):
    G = form_grid(solo, cx)
    if G['tail'][b['i']]:
        return None
    c = b['chorus']
    if c and c >= 1 and c in G['first']:
        return (c, (b['bar'] - G['first'][c]) // 4)
    return (0, (b['bar'] - 1) // 4)


LEVEL_NUM = {'Q': 1, 'E': 2, 'T': 3, 'S': 4, 'X': 5}


@indicator('level_window', '4마디 리듬 단계 · 음역 창', '리듬 · 박', 'beat', '모양')
def level_window(solo, cx):
    """검수: 바퀴 첫 마디부터 4마디씩 묶은 창마다: win_dens = 박마다 음 수 · win_level = 음이 있는 박의 쪼개기 묶음 가운데 가장 흔한 것(Q · E · T · S · X) · win_change = 앞 창보다 up · same · down · win_pitch = 창의 가운데 음 · win_pitch_move = 앞 창보다 몇 반음 (앱의 판이 4마디마다 리듬 · 음역을 정하는 것과 견줄 잣대)."""
    B = solo['beats']
    grp = ['-' if c == '-' else SUB_GROUP.get(c, 'X') for c in cx['bclass']]
    wins = collections.OrderedDict()
    wid = []
    for b in B:
        w = window_of(solo, cx, b)
        wid.append(w)
        if w is None:
            continue
        d = wins.setdefault(w, {'beats': 0, 'on': 0, 'g': collections.Counter(), 'p': []})
        d['beats'] += 1
        ns = cx['byb'].get(b['i'], [])
        d['on'] += len(ns)
        if grp[b['i']] != '-':
            d['g'][grp[b['i']]] += 1
        d['p'] += [x['p'] for x in ns]
    info = {}
    prev = None
    for w, d in wins.items():
        lvl = d['g'].most_common(1)[0][0] if d['g'] else None
        pm = st.median(d['p']) if d['p'] else None
        ch = None
        mv = None
        if prev is not None:
            if lvl and prev[0]:
                a, b2 = LEVEL_NUM.get(lvl, 0), LEVEL_NUM.get(prev[0], 0)
                ch = 'up' if a > b2 else 'down' if a < b2 else 'same'
            if pm is not None and prev[1] is not None:
                mv = pm - prev[1]
        info[w] = (d['on'] / d['beats'] if d['beats'] else None, lvl, ch, pm, mv)
        prev = (lvl, pm)
    out = {k: [] for k in ('win_id', 'win_dens', 'win_level', 'win_change', 'win_pitch', 'win_pitch_move')}
    keys = list(wins.keys())
    for w in wid:
        if w is None:
            for k in out:
                out[k].append(None)
            continue
        dd, lvl, ch, pm, mv = info[w]
        out['win_id'].append(keys.index(w)); out['win_dens'].append(dd); out['win_level'].append(lvl); out['win_change'].append(ch)
        out['win_pitch'].append(pm); out['win_pitch_move'].append(mv)
    return out


@indicator('local_span', '한두 마디 안 음 폭 (손 박스)', '모양 · 음역', 'beat', '모양')
def local_span(solo, cx):
    """검수: 엔진은 손 박스(가운데에서 5 · 7반음) 안에 줄을 둔다. bar_range = 그 마디 음들의 폭 · bar2_range = 그 마디와 다음 마디를 합친 폭 (반음, 음이 둘 넘을 때)."""
    bybar = collections.defaultdict(list)
    for n in solo['notes']:
        bybar[n['bar']].append(n['p'])
    r1, r2 = [], []
    for b in solo['beats']:
        a = bybar.get(b['bar'], [])
        c = a + bybar.get(b['bar'] + 1, [])
        r1.append((max(a) - min(a)) if len(a) >= 2 else None)
        r2.append((max(c) - min(c)) if len(c) >= 2 else None)
    return {'bar_range': r1, 'bar2_range': r2}


@indicator('next_words', '뒤에 오는 말 (결과)', '앞뒤 · 호흡', 'note', '모양')
def next_words(solo, cx):
    """검수: '전 후 어떤 노랫말'의 뒤쪽. next_tok1 · next_tok2 = 같은 말 안 뒤 두 음의 뼈대 낱말 ('>' 없음) · next_land_rel = 다음 착지의 도수."""
    N = solo['notes']
    t1, t2, nl = [], [], []
    nxt_land = [None] * len(N)
    last = {}
    for i in range(len(N) - 1, -1, -1):
        pid = N[i]['phrase_id']
        nxt_land[i] = last.get(pid)
        if cx['word'][i] == 'L':
            last[pid] = cx['relpush'][i] if cx['wsub'][i] == 'push' else cx['rel'][i]
    for i in range(len(N)):
        n1 = cx['next'][i]
        n2 = cx['next'][n1] if n1 is not None else None
        t1.append(cx['tok'][n1] if n1 is not None else '>')
        t2.append(cx['tok'][n2] if n2 is not None else '>')
    return {'next_tok1': t1, 'next_tok2': t2, 'next_land_rel': nxt_land}


@indicator('intra_rest', '말 안 작은 숨', '앞뒤 · 호흡', 'phrase', '모양')
def intra_rest(solo, cx):
    """검수: 말 안의 쉼. intra_rests = 소리 쉼 ≥ max(0.5박, 0.3초)인 자리 수 · intra_rest_b1 = 다음 음까지 1박 넘게 빈 자리 수 · has_intra = 하나라도."""
    N = solo['notes']
    a1, a2 = [], []
    for r in cx['prow']:
        c1 = c2 = 0
        for i in range(r['a'], r['e']):
            n, m = N[i], N[i + 1]
            sil = m['onset'] - (n['onset'] + n['duration'])
            if sil >= max(0.5 * (n['beatdur_s'] or 0.5), 0.3):
                c1 += 1
            if (m['t'] - n['t']) - (n['dur_beats'] or 0) >= 1:
                c2 += 1
        a1.append(c1); a2.append(c2)
    return {'intra_rests': a1, 'intra_rest_b1': a2, 'has_intra': [int(x > 0) for x in a1]}


# ================= 기타 손자리 (검수 fret_fit, 12-17) =================
OPEN = [40, 45, 50, 55, 59, 64]  # 표준 조율 6번줄 E2 ~ 1번줄 E4
MAXF = 20


def fret_path(ps):
    """음 높이 목록 → 손 이동이 가장 적은 (줄, 프렛) 길. 4프렛 안(차이 ≤ 3)은 그대로, 넘으면 자리 옮김 1 + 0.1 × 프렛 차이. 개방현은 어디서나 공짜. 줄 건너기 0.05 × 줄 차이."""
    if not ps:
        return []
    cands = [[(s, p - o) for s, o in enumerate(OPEN) if 0 <= p - o <= MAXF] for p in ps]
    if any(not c for c in cands):  # 기타 음역 밖 음이 있으면 이 말은 재지 않는다
        return None
    INF = 1e9
    prev = [(0.0 + 0.01 * f, None) for (s, f) in cands[0]] if cands[0] else []
    back = [prev]
    for k in range(1, len(ps)):
        cur = []
        for (s2, f2) in cands[k]:
            best, arg = INF, None
            for j, (s1, f1) in enumerate(cands[k - 1]):
                c0 = back[-1][j][0]
                if f1 == 0 or f2 == 0:
                    step = 0.0
                elif abs(f2 - f1) <= 3:
                    step = 0.0
                else:
                    step = 1.0 + 0.1 * abs(f2 - f1)
                c = c0 + step + 0.05 * abs(s2 - s1) + 0.01 * f2
                if c < best:
                    best, arg = c, j
            cur.append((best, arg))
        if not cur:  # 기타 음역 밖 음: 길을 끊고 다시
            return None
        back.append(cur)
    j = min(range(len(back[-1])), key=lambda x: back[-1][x][0]) if back[-1] else None
    if j is None:
        return None
    out = []
    for k in range(len(ps) - 1, -1, -1):
        out.append(cands[k][j])
        j = back[k][j][1]
    return out[::-1]


def guitar_octave(ps):
    """기타 음역(E2 ~ C6)으로: 말의 가운데가 기타 가운데(G3 ~ A4) 쪽이 되게 옥타브째 옮긴다 (관악기 · 건반 라인)"""
    if not ps:
        return 0
    m = sorted(ps)[len(ps) // 2]
    sh = 0
    while m + sh > 76:
        sh -= 12
    while m + sh < 52:
        sh += 12
    return sh


@indicator('fret_note', '기타 줄 · 프렛 (손 이동이 가장 적은 길)', '모양 · 음역', 'note', '모양')
def fret_note(solo, cx):
    """말(native)마다 옥타브를 기타 음역으로 맞춘 뒤(g_oct) 표준 조율에서 손 이동이 가장 적은 (줄, 프렛) 길. g_string 0 = 6번줄 … 5 = 1번줄 · g_fret. 기타 음역 밖이 남으면 NULL."""
    N = solo['notes']
    gs, gf, go = [None] * len(N), [None] * len(N), [None] * len(N)
    for a, e in solo['phrases']:
        ps = [N[i]['p'] for i in range(a, e + 1)]
        sh = guitar_octave(ps)
        path = fret_path([p + sh for p in ps])
        if not path:
            continue
        for k, (s, f) in enumerate(path):
            gs[a + k], gf[a + k], go[a + k] = s, f, sh
    cx['gfret'] = gf
    return {'g_string': gs, 'g_fret': gf, 'g_oct': go}


@indicator('fret_fit', '기타 손자리에 드나 (자리 옮김 · 프렛 폭)', '모양 · 음역', 'phrase', '모양')
def fret_fit(solo, cx):
    """말마다 위 길에서: fret_shifts = 자리를 옮긴 수 (4프렛 손 창 밖 음이 나올 때마다, 개방현 빼고) · fret_span = 개방현 뺀 프렛 폭 · fret_box0 = 한 자리(옮김 없이)로 치는 말인가."""
    N = solo['notes']
    gf = cx.get('gfret')
    sh, sp, b0 = [], [], []
    for r in cx['prow']:
        fs = [gf[i] for i in range(r['a'], r['e'] + 1)] if gf else []
        if not fs or any(f is None for f in fs):
            sh.append(None); sp.append(None); b0.append(None)
            continue
        n, lo = 0, None  # 손 창 [lo, lo+3]: 개방현이 아닌 음이 창 밖이면 자리 옮김, 창을 그 음 쪽 끝으로
        for f in fs:
            if not f:
                continue
            if lo is None:
                lo = max(1, f - 1)
            elif f < lo:
                n += 1; lo = f
            elif f > lo + 3:
                n += 1; lo = f - 3
        nz = [f for f in fs if f]
        sh.append(n); sp.append((max(nz) - min(nz)) if nz else 0); b0.append(int(n == 0))
    return {'fret_shifts': sh, 'fret_span': sp, 'fret_box0': b0}


@indicator('idea_note', '음이 든 전문가 생각 단위 (테마 · 인용 · 릭 · 라인 …)', '앞뒤 · 호흡', 'note', '모양')
def idea_note(solo, cx):
    """검수 theme_ref: 음이 든 IDEA 단위의 큰 갈래 idea_main_n (lick · line · melody · rhythm · expressive · fragment · theme · quote · void …) · 줄 모양 idea_sub_n (line_d 내려가는 줄 · line_a 올라가는 줄 · line_w 물결 …) · idea_ref_n = 앞 단위를 받은 것(되풀이 · 옮김)인가 · idea_pos_n = 단위 안 몇째 음. Weimar만 (앱 · MIDI는 비어 있다)."""
    N = solo['notes']
    mm, sb, rf, ps = [None] * len(N), [None] * len(N), [None] * len(N), [None] * len(N)
    for s, e, v in solo['ideas']:
        p = parse_idea(v)
        if p is None:
            continue
        void, glued, dist, mod, main, typ = p
        for k, i in enumerate(range(s, min(e, len(N) - 1) + 1)):
            mm[i], sb[i], rf[i], ps[i] = main, typ, int(dist > 0), k
    return {'idea_main_n': mm, 'idea_sub_n': sb, 'idea_ref_n': rf, 'idea_pos_n': ps}
