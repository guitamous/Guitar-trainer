"""레시피 공부 (docs/lines.md): 솔로 하나를 한 꼴(canonical)로 — 박 · 코드 덩어리(span) · 음 · 말(프레이즈) · 소리 쉼 단위(aseg) · 문단.
Weimar와 앱(perfdump JSON)이 같은 꼴로 들어와야 같은 지표로 견줄 수 있다. 지표 함수(ind.py)는 이 꼴만 본다.

약속 (설계 data_semantics에서 확인한 것):
- 음의 코드 = 그 음의 (bar, beat) 박 줄의 코드(이어 받기). CHORD 구간은 안 쓴다 (일찍 친 음 2.3%가 앞 코드를 받는다).
- span = (근음, 종류)가 같은 박들의 덩어리. NC는 따로 한 덩어리, 첫 코드 앞은 'none'.
- 느낀 자리(pos_felt): 3:3인데 그 박에 2째 칸이 없으면 0.5 (스윙 8분), 6:5인데 2 · 3째 칸이 없으면 0.5. 나머지는 (tatum - 1) / division.
- t = 박 번호(bi) + 느낀 자리.
- 말(native phrase) = Weimar PHRASE (모든 음을 빈틈없이 덮는다) · 앱은 로그의 말 하나.
- 코드톤(CT): 장 계열(6 · maj7 · 7 없음)은 {1,3,5,6,7}, 단3화음은 {1,b3,5,b7}, -6은 {1,b3,5,6}, -j7은 {1,b3,5,7}, 나머지는 적힌 대로. 음계(SC) = wj.chord_scale ∪ CT.
"""
import statistics as st
import wj

BAND5 = [(90, 'slow'), (130, 'medium'), (170, 'medium-up'), (230, 'fast'), (1e9, 'up')]
BAND_GAP = {'slow': 0.88, 'medium': 0.75, 'medium-up': 0.73, 'fast': 0.63, 'up': 0.55}  # 솔로 첫 쉼들의 기준 (빠르기 띠마다 실제 가운데)


def band5(bpm):
    if bpm is None:
        return None
    for lim, name in BAND5:
        if bpm < lim:
            return name


def band3(bpm):
    if bpm is None:
        return None
    return 'slow' if bpm < 90 else 'mid' if bpm < 170 else 'fast'  # 반열린 구간 [90,170) (검수: band5와 같은 경계)


def ct_set(c):
    """코드톤 (근음에서 반음). 약속대로 장 계열 · 단3화음을 넓힌다"""
    if c is None or c.get('nc'):
        return set()
    q, sev = c['qual'], c['sev']
    if q == 'maj' and sev in ('6', '7', None):
        return {0, 4, 7, 9, 11}
    if q == 'min' and sev is None:
        return {0, 3, 7, 10}
    return set(c['tones'])


# 2판 (검수): 코드 종류마다 표 하나에서 CT · T(자연 텐션) · AV(지나가는 음계 음)를 정하고, 음계(SC) = CT ∪ T ∪ AV ∪ 적힌 텐션.
# 도미넌트의 b9 #9 #11 b13(ALT)은 적혀 있지 않으면 음계 밖 (뼈대에서 C · O로). 장의 #11 · 단의 b13도 이제 음계 안 (T · AV).
TENSION = {'maj': ({2, 6}, {5}), 'dom': ({2, 9}, {5}), 'min': ({2, 5, 9}, {8}), 'hdim': ({2, 5, 8}, {1}), 'dim': ({2, 5, 8, 11}, set()),
           'sus': ({2, 9, 4}, {3}), 'aug': ({2, 6}, set())}


def sc_set(c):
    if c is None or c.get('nc'):
        return set()
    t, av = TENSION.get(c['qual'], (set(), set()))
    sc = ct_set(c) | t | av
    for num, acc in c['ext'].items():
        if num == 'alt':
            continue
        semi = wj.EXT_SEMI.get(num, {}).get(acc)
        if semi is not None:
            sc.add(semi)
    if c['ext'].get('alt'):
        sc |= {1, 3, 6, 8}
    return sc


def dom_like(c, next_c=None):
    """도미넌트처럼 구는 코드: dom · b7이 붙은 aug · (다음 근음이 4도 위면) b7이 붙은 sus"""
    if c is None or c.get('nc'):
        return False
    if c['qual'] == 'dom':
        return True
    if c['qual'] == 'aug' and c['sev'] == 'b7':
        return True
    if c['qual'] == 'sus' and c['sev'] == 'b7' and next_c is not None and not next_c.get('nc') and (next_c['root'] - c['root']) % 12 == 5:
        return True
    return False


def family(c):
    if c is None:
        return 'none'
    if c.get('nc'):
        return 'NC'
    return c['qual']


def build_spans(beats):
    """박 목록에 span_id를 달고 span 목록을 돌려준다"""
    spans = []
    for b in beats:
        c = b['chord']
        key = ('none',) if c is None else ('NC',) if c.get('nc') else (c['root'], c['qual'])
        if not spans or spans[-1]['key'] != key:
            spans.append({'id': len(spans), 'key': key, 'start_bi': b['i'], 'end_bi': b['i'] + 1, 'chord': c, 'chord_raw': b.get('chord_raw', '')})
        else:
            spans[-1]['end_bi'] = b['i'] + 1
        b['span_id'] = spans[-1]['id']
    for k, s in enumerate(spans):
        s['len'] = s['end_bi'] - s['start_bi']
        s['truncated'] = k == len(spans) - 1
        s['prev'] = spans[k - 1] if k > 0 else None
        s['next'] = spans[k + 1] if k + 1 < len(spans) else None
        s['family'] = family(s['chord'])
    return spans


def felt_positions(notes):
    """음마다 pos_nom · pos_felt (같은 박 안의 칸 모양으로 스윙 8분을 0.5로)"""
    by = {}
    for n in notes:
        by.setdefault(n['bi'], []).append(n)
    for bi, ns in by.items():
        tats = {x['tatum'] for x in ns}
        for x in ns:
            d = x['division'] or 1
            tt = x['tatum'] or 1
            nom = (tt - 1) / d
            f = nom
            if d == 3 and tt == 3 and 2 not in tats:
                f = 0.5
            elif d == 6 and tt == 5 and 2 not in tats and 3 not in tats:
                f = 0.5
            x['pos_nom'] = nom
            x['pos_felt'] = f
            x['beat_tats'] = tats
    return by


def make_asegs(notes, beatdur_of):
    """소리 쉼으로 자른 말: 다음 음 시작 - (이 음 시작 + 울린 길이) ≥ max(0.5박, 0.3초)이면 끊는다"""
    segs = []
    a = 0
    for i in range(len(notes) - 1):
        n, m = notes[i], notes[i + 1]
        sil = m['onset'] - (n['onset'] + n['duration'])
        if sil >= max(0.5 * beatdur_of(n), 0.3):
            segs.append((a, i))
            a = i + 1
    if notes:
        segs.append((a, len(notes) - 1))
    return segs


def canon_weimar(db, melid):
    S = wj.load_solo(db, melid)
    beats, notes, meta = S['beats'], S['notes'], S['meta']
    spans = build_spans(beats)
    felt_positions(notes)
    for n in notes:
        n['t'] = n['bi'] + n['pos_felt']
        n['span_id'] = beats[n['bi']]['span_id']
        bd = n['beatdur'] or 0.5
        n['beatdur_s'] = bd
        n['dur_beats'] = n['duration'] / bd if bd else None
    # 말 · 생각 단위 번호
    phrases = [(s, e) for s, e, v in S['sections'].get('PHRASE', [])]
    for k, (s, e) in enumerate(phrases):
        for i in range(s, e + 1):
            notes[i]['phrase_id'] = k
    for n in notes:
        n.setdefault('phrase_id', None)
    ideas = [(s, e, v) for s, e, v in S['sections'].get('IDEA', [])]
    for k, (s, e, v) in enumerate(ideas):
        for i in range(s, e + 1):
            if 0 <= i < len(notes):
                notes[i]['idea_id'] = k
    for n in notes:
        n.setdefault('idea_id', None)
    asegs = make_asegs(notes, lambda n: n['beatdur_s'])
    for k, (s, e) in enumerate(asegs):
        for i in range(s, e + 1):
            notes[i]['aseg_id'] = k
    bpm = meta['avgtempo']
    key = meta['keyp']
    mode = None
    if key:
        mode = 'major' if key[1] in ('maj', 'mix', 'blues') else 'minor' if key[1] in ('min', 'dor') else None
    solo = {
        'src': 'weimar', 'run_id': 'weimar', 'melid': melid, 'meta': meta, 'bpm': bpm, 'band5': band5(bpm), 'band3': band3(bpm),
        'key': (key[0], mode) if key and mode else None, 'key_raw': meta['key'],
        'beats': beats, 'spans': spans, 'notes': notes, 'phrases': phrases, 'ideas': ideas, 'asegs': asegs,
        'chorus_count': meta['chorus_count'],
    }
    return solo


def gap_s_between(notes, a_end, b_start):
    """앞 말의 소리 끝 → 다음 말 첫 음 (초, 음수면 0)"""
    end = max(n['onset'] + n['duration'] for n in notes[a_end[0]:a_end[1] + 1])
    return max(0.0, notes[b_start]['onset'] - end)


def median(xs, default=None):
    xs = [x for x in xs if x is not None]
    return st.median(xs) if xs else default
