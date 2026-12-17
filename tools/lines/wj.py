"""레시피 공부의 바탕 (docs/lines.md, 12-17): Weimar Jazz Database를 솔로 하나씩 읽어 음 · 박 · 코드 · 구간을 한데 묶는다.

- 코드 표기 (Weimar): 근음 + 종류('' 장 · '-' 단 · 'o' 디미니시 · '+' 오그먼티드 · 'sus' · 'm7b5' 반감) + 7 · j7 · 6 + 텐션(9 · 11 · 13, 변화표는 숫자 뒤: '79b' = 7 ♭9, '7911#' = 7 9 ♯11) + '/베이스'.
- 박 표(beats)의 코드는 바뀌는 박에만 적혀 있다 → 앞 코드를 이어 받는다. 'NC'는 코드 없음.
- 음(melody)의 박 안 자리: division = 그 박을 몇 칸으로 나눴나, tatum = 몇째 칸(1부터) → 박 안 자리 = (tatum - 1) / division.
- 구간(sections)의 start · end는 그 솔로의 음 차례(0부터, eventid 차례).
곡의 음은 저장소에 옮기지 않는다: 이 모듈은 읽기만 하고, 만든 표는 00 STUDY/(git에 안 올림)에.
"""
import re, sqlite3, bisect

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
DB_DEFAULT = '00 INPUT/261215 weimar jazz database/wjazzd.db'


def pc_of(name):
    """'Bb' → 10, 'F#' → 6"""
    p = PC[name[0]]
    for a in name[1:]:
        p += -1 if a == 'b' else 1 if a == '#' else 0
    return p % 12


def parse_chord(sym):
    """Weimar 코드 글 → dict (못 읽으면 None, 'NC'면 {'nc': True})
    qual: maj · min · dom · hdim · dim · aug · sus  /  sev: '7' 장7 · 'b7' 단7 · '6' · 'bb7' · None
    tones: 코드톤(근음에서 반음, 적힌 텐션은 빼고) · ext: 적힌 텐션 {9: 'b'|''|'#', 11: …, 13: …} · bass: 베이스 음이름의 pc(없으면 None)"""
    if not sym:
        return None
    s = sym.strip()
    if s == 'NC':
        return {'nc': True, 'raw': s}
    m = re.match(r'^([A-G][b#]?)(.*?)(?:/([A-G][b#]?))?$', s)
    if not m:
        return None
    root = pc_of(m.group(1))
    t = m.group(2)
    bass = pc_of(m.group(3)) if m.group(3) else None
    qual = 'maj'
    if t.startswith('m7b5'):
        qual, t = 'hdim', t[4:]
        sev = 'b7'
    else:
        sev = None
        if t.startswith('sus'):
            qual, t = 'sus', t[3:]
        elif t.startswith('-'):
            qual, t = 'min', t[1:]
        elif t.startswith('o'):
            qual, t = 'dim', t[1:]
        elif t.startswith('+'):
            qual, t = 'aug', t[1:]
        if t.startswith('j7'):
            sev, t = '7', t[2:]
        elif t.startswith('7'):
            sev, t = ('bb7' if qual == 'dim' else 'b7'), t[1:]
        elif t.startswith('6'):
            sev, t = '6', t[1:]
        elif t.startswith('alt'):
            sev = 'b7'
    ext = {}
    alt = 'alt' in t
    t = t.replace('alt', '')
    for num, acc in re.findall(r'(13|11|9)([b#]?)', t):
        ext[int(num)] = acc
    if alt:
        ext = {9: 'b', 11: '#', 13: 'b'}
        ext['alt'] = True
    # 7도가 없는 장 · 단 3화음에 9 · 11 · 13이 붙으면 (예: '-69'는 6에 9) 그대로 둔다
    if qual == 'maj' and sev == 'b7':
        qual = 'dom'
    if qual == 'sus' and sev is None and ext:
        sev = 'b7'
    third = {'maj': 4, 'dom': 4, 'aug': 4, 'min': 3, 'hdim': 3, 'dim': 3, 'sus': 5}[qual]
    fifth = {'hdim': 6, 'dim': 6, 'aug': 8}.get(qual, 7)
    tones = [0, third, fifth]
    if sev == '7':
        tones.append(11)
    elif sev == 'b7':
        tones.append(10)
    elif sev == 'bb7':
        tones.append(9)
    elif sev == '6':
        tones.append(9)
    if qual == 'dim' and sev is None:
        pass
    return {'nc': False, 'raw': s, 'root': root, 'qual': qual, 'sev': sev, 'ext': ext, 'bass': bass, 'tones': sorted(set(tones)),
            'third': third, 'fifth': fifth}


# 코드 종류마다 '음계 안' (코드 스케일: 코드톤 + 텐션 + 경과음). 적힌 텐션이 있으면 그 음으로 바꾼다
BASE_SCALE = {
    ('maj', '7'): {0, 2, 4, 5, 7, 9, 11}, ('maj', '6'): {0, 2, 4, 5, 7, 9, 11}, ('maj', None): {0, 2, 4, 5, 7, 9, 11},
    ('dom', 'b7'): {0, 2, 4, 5, 7, 9, 10},
    ('min', 'b7'): {0, 2, 3, 5, 7, 9, 10}, ('min', '6'): {0, 2, 3, 5, 7, 9, 11}, ('min', '7'): {0, 2, 3, 5, 7, 9, 11}, ('min', None): {0, 2, 3, 5, 7, 9, 10},
    ('hdim', 'b7'): {0, 1, 3, 5, 6, 8, 10},
    ('dim', 'bb7'): {0, 2, 3, 5, 6, 8, 9, 11}, ('dim', None): {0, 2, 3, 5, 6, 8, 9, 11},
    ('aug', 'b7'): {0, 2, 4, 6, 8, 10}, ('aug', None): {0, 2, 4, 6, 8, 10}, ('aug', '7'): {0, 2, 4, 6, 8, 9, 11},
    ('sus', 'b7'): {0, 2, 4, 5, 7, 9, 10}, ('sus', None): {0, 2, 5, 7, 9, 10},
}
EXT_SEMI = {9: {'b': 1, '': 2, '#': 3}, 11: {'': 5, '#': 6}, 13: {'b': 8, '': 9}}


def chord_scale(c):
    """코드 하나의 음계 (pc 상대 집합). 적힌 텐션은 같은 번호의 음을 바꾼다 (7♭9이면 9 대신 ♭9)"""
    sc = set(BASE_SCALE.get((c['qual'], c['sev']), BASE_SCALE.get((c['qual'], None), {0, 2, 4, 5, 7, 9, 10})))
    for num, acc in c['ext'].items():
        if num == 'alt':
            continue
        if acc not in EXT_SEMI.get(num, {}):
            continue
        for a2, semi in EXT_SEMI[num].items():
            sc.discard(semi)
        sc.add(EXT_SEMI[num][acc])
    if c['ext'].get('alt'):
        sc = {0, 1, 3, 4, 6, 8, 10}
    sc |= set(c['tones'])
    return sc


# 코드에서 음의 이름 (근음에서 반음 → 도수). 종류에 따라 같은 반음도 이름이 다르다 (단 3 = ♭3 · 도미넌트 3반음 = ♯9)
def degree_name(c, semi):
    q = c['qual']
    semi %= 12
    if semi == 0:
        return '1'
    if semi == 1:
        return 'b9'
    if semi == 2:
        return '9'
    if semi == 3:
        return 'b3' if q in ('min', 'hdim', 'dim') else '#9'
    if semi == 4:
        return '3' if q in ('maj', 'dom', 'aug') else ('b11' if q in ('min', 'hdim', 'dim') else '3')
    if semi == 5:
        return '11'
    if semi == 6:
        return 'b5' if q in ('hdim', 'dim') else '#11'
    if semi == 7:
        return '5'
    if semi == 8:
        return '#5' if q == 'aug' else 'b13'
    if semi == 9:
        return 'bb7' if (q == 'dim' and c['sev'] == 'bb7') else ('6' if c['sev'] == '6' else '13')
    if semi == 10:
        return 'b7'
    return '7'


def note_kind(c, semi):
    """'ct' 코드톤 · 'ten' 음계 안 텐션/경과음 · 'out' 음계 밖"""
    semi %= 12
    if semi in c['tones']:
        return 'ct'
    if semi in chord_scale(c):
        return 'ten'
    return 'out'


def parse_key(k):
    """'Bb-maj' → (10, 'maj') · 'C-min' → (0, 'min') · 'D-dor' → (2, 'dor') · '' → None"""
    if not k:
        return None
    m = re.match(r'^([A-G][b#]?)-(\w+)$', k.strip())
    if not m:
        return None
    return pc_of(m.group(1)), m.group(2)


ROMAN = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII']


def roman(c, key):
    """코드의 근음이 키에서 몇 도인가 + 종류 (대문자 = 장 · 도미넌트, 소문자 = 단 · 반감 · 디미니시). 키 없으면 None"""
    if not key or c is None or c.get('nc'):
        return None
    deg = (c['root'] - key[0]) % 12
    r = ROMAN[deg]
    q = c['qual']
    if q in ('min', 'hdim', 'dim'):
        r = r.lower()
    suf = {'dom': '7', 'hdim': 'ø', 'dim': 'o', 'aug': '+', 'sus': 'sus', 'min': ('7' if c['sev'] == 'b7' else '6' if c['sev'] == '6' else 'mΔ' if c['sev'] == '7' else ''), 'maj': ('Δ' if c['sev'] == '7' else '6' if c['sev'] == '6' else '')}[q]
    return r + suf


def open_db(path=DB_DEFAULT):
    return sqlite3.connect('file:' + path + '?mode=ro', uri=True)


def load_solo(db, melid):
    """솔로 하나: meta · notes(음마다 dict) · beats(박마다, 코드를 이어 받은 것) · sections(종류마다 [(start, end, value)])"""
    meta = db.execute('select s.melid, s.performer, s.title, s.instrument, s.style, s.avgtempo, s.tempoclass, s.rhythmfeel, s.key, s.signature, s.chorus_count, s.compid, '
                      'c.template, c.tonalitytype, c.genre, c.form, t.recordingdate, t.lineup from solo_info s left join composition_info c on c.compid = s.compid '
                      'left join track_info t on t.trackid = s.trackid where s.melid = ?', (melid,)).fetchone()
    keys = ['melid', 'performer', 'title', 'instrument', 'style', 'avgtempo', 'tempoclass', 'rhythmfeel', 'key', 'signature', 'chorus_count', 'compid',
            'template', 'tonalitytype', 'genre', 'form', 'recordingdate', 'lineup']
    meta = dict(zip(keys, meta))
    meta['keyp'] = parse_key(meta['key'])
    beats = []
    cur = None
    cur_raw = ''
    form = ''
    for bid, on, bar, beat, sig, chord, fm, bass, chorus in db.execute('select beatid, onset, bar, beat, signature, chord, form, bass_pitch, chorus_id from beats where melid = ? order by onset', (melid,)):
        changed = bool(chord and chord.strip())
        if changed:
            cur_raw = chord.strip()
            cur = parse_chord(cur_raw)
        if fm and fm.strip():
            form = fm.strip()
        beats.append({'i': len(beats), 'onset': on, 'bar': bar, 'beat': beat, 'sig': sig, 'chord': cur, 'chord_raw': cur_raw, 'chord_changed': changed,
                      'form': form, 'form_start': bool(fm and fm.strip()), 'bass': bass, 'chorus': chorus})
    # 코드 덩어리: 같은 코드가 이어지는 박들 (코드가 적힌 박에서 새 덩어리)
    blk = -1
    for b in beats:
        if b['chord_changed'] or blk < 0:
            blk += 1
        b['cblock'] = blk
    nblk = blk + 1
    starts = {}
    lens = [0] * max(1, nblk)
    for b in beats:
        starts.setdefault(b['cblock'], b['i'])
        lens[b['cblock']] += 1
    for b in beats:
        b['cb_start'] = starts[b['cblock']]
        b['cb_len'] = lens[b['cblock']]
        b['beats_in_chord'] = b['i'] - starts[b['cblock']]
        b['beats_to_change'] = starts[b['cblock']] + lens[b['cblock']] - b['i']
    for b in beats:
        nb = b['cblock'] + 1
        b['next_chord'] = beats[starts[nb]]['chord'] if nb in starts else None
        pb = b['cblock'] - 1
        b['prev_chord'] = beats[starts[pb]]['chord'] if pb in starts else None
    rows = db.execute('select eventid, onset, pitch, duration, period, division, bar, beat, tatum, subtatum, num, denom, beatdur, tatumprops, loud_max, loud_med, loud_sd, loud_relpos, '
                      'f0_mod, f0_range, f0_med_dev from melody where melid = ? order by eventid', (melid,)).fetchall()
    nk = ['eventid', 'onset', 'pitch', 'duration', 'period', 'division', 'bar', 'beat', 'tatum', 'subtatum', 'num', 'denom', 'beatdur', 'tatumprops', 'loud_max', 'loud_med', 'loud_sd', 'loud_relpos',
          'f0_mod', 'f0_range', 'f0_med_dev']
    notes = [dict(zip(nk, r)) for r in rows]
    bon = [b['onset'] for b in beats]
    bkey = {(b['bar'], b['beat']): b['i'] for b in beats}
    for i, n in enumerate(notes):
        n['idx'] = i
        n['p'] = int(round(n['pitch']))
        bi = bkey.get((n['bar'], n['beat']))
        if bi is None:  # 박 표에 없는 자리면 시간으로
            bi = max(0, bisect.bisect_right(bon, n['onset'] + 1e-3) - 1)
        n['bi'] = bi
        div = n['division'] or 1
        n['pos_in_beat'] = ((n['tatum'] or 1) - 1) / div  # 박 안 자리 0 ~ 1 (악보상)
        n['t'] = bi + n['pos_in_beat']  # 솔로 처음부터의 박 (악보상 자리)
        bd = n['beatdur'] or (beats[bi + 1]['onset'] - beats[bi]['onset'] if bi + 1 < len(beats) else 0.5)
        n['dur_beats'] = n['duration'] / bd if bd else None
    sections = {}
    for typ, s, e, v in db.execute('select type, start, end, value from sections where melid = ? order by start', (melid,)):
        sections.setdefault(typ, []).append((s, e, v))
    return {'meta': meta, 'beats': beats, 'notes': notes, 'sections': sections}


def solo_ids(db, where="1=1"):
    return [r[0] for r in db.execute(f'select melid from solo_info where {where} order by melid')]
