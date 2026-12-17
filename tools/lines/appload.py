"""레시피 공부: 앱 연주(appdump.js의 JSON)를 Weimar와 같은 한 꼴(canon)로 — 같은 지표 함수(ind.py)로 잰다.
곡 하나 · 씨앗 하나 = 솔로 하나. 박은 코드표를 바퀴로 되풀이 (bar = 박//4 + 1). 박 칸 나누기는 그 박의 음 자리가 다 들어가는 가장 작은 칸(1 · 2 · 3 · 4 · 6 · 8 · 12 · 24).
앱에 없는 것(세기 · 음 꺾기 · 전문가 생각 단위 · 베이스 음)은 비워 둔다. 앱의 말 = 로그의 말 하나.
"""
import json, math
import canon

DIVS = [1, 2, 3, 4, 6, 8, 12, 24]


def app_chord(c):
    """앱 코드(theory.js) → wj.parse_chord와 같은 꼴"""
    q = c.get('quality') or ''
    tones = sorted(set(int(x) % 12 for x in c.get('tones') or []))
    ext = {}
    if q in ('maj7', 'maj9', 'maj13'):
        qual, sev = 'maj', '7'
    elif q in ('6', '69'):
        qual, sev = 'maj', '6'
    elif q in ('maj', ''):
        qual, sev = 'maj', None
    elif q in ('7', '9', '13', '7b9', '7#9', '7b13', '7#11', '7b5'):
        qual, sev = 'dom', 'b7'
        if q == '7b9':
            ext[9] = 'b'
        elif q == '7#9':
            ext[9] = '#'
    elif q == '7alt':
        qual, sev, ext = 'dom', 'b7', {9: 'b', 11: '#', 13: 'b', 'alt': True}
    elif q in ('7#5', 'aug7'):
        qual, sev = 'aug', 'b7'
    elif q in ('m7', 'm9', 'm11'):
        qual, sev = 'min', 'b7'
    elif q in ('m6', 'm69'):
        qual, sev = 'min', '6'
    elif q in ('mMaj7',):
        qual, sev = 'min', '7'
    elif q == 'm':
        qual, sev = 'min', None
    elif q == 'm7b5':
        qual, sev = 'hdim', 'b7'
    elif q == 'dim7':
        qual, sev = 'dim', 'bb7'
    elif q == 'dim':
        qual, sev = 'dim', None
    elif q in ('aug', 'maj7#5'):
        qual, sev = 'aug', ('7' if q == 'maj7#5' else None)
    elif q in ('7sus4', '9sus4', 'sus4', 'sus2', 'sus'):
        qual, sev = 'sus', ('b7' if q.startswith('7') or q.startswith('9') else None)
    else:  # 모르는 이름은 음으로
        has = set(tones)
        if 4 in has and 10 in has:
            qual, sev = 'dom', 'b7'
        elif 4 in has:
            qual, sev = 'maj', ('7' if 11 in has else '6' if 9 in has else None)
        elif 3 in has and 6 in has:
            qual, sev = ('dim', 'bb7') if 9 in has else ('hdim', 'b7')
        elif 3 in has:
            qual, sev = 'min', ('b7' if 10 in has else None)
        else:
            qual, sev = 'sus', ('b7' if 10 in has else None)
    third = {'maj': 4, 'dom': 4, 'aug': 4, 'min': 3, 'hdim': 3, 'dim': 3, 'sus': 5}[qual]
    fifth = {'hdim': 6, 'dim': 6, 'aug': 8}.get(qual, 7)
    t = [0, third, fifth] + ([{'7': 11, 'b7': 10, 'bb7': 9, '6': 9}[sev]] if sev else [])
    return {'nc': False, 'raw': c.get('sym'), 'root': int(c['root']) % 12, 'qual': qual, 'sev': sev, 'ext': ext, 'bass': None, 'tones': sorted(set(t)), 'third': third, 'fifth': fifth}


def min_div(poss):
    for d in DIVS:
        if all(abs(p * d - round(p * d)) < 1e-3 for p in poss):
            return d
    return 24


def load(path, run_id='app'):
    J = json.load(open(path, encoding='utf8'))
    songs = {s['name']: s for s in J['songs']}
    solos = []
    for k, tk in enumerate(J['takes']):
        S = songs[tk['song']]
        bpm = S['bpm']
        spb = 60.0 / bpm
        W = S['W']
        nb = tk['beats']
        beats = []
        prev_sym = None
        for b in range(nb):
            ch = S['chart'][b % W]
            c = app_chord(ch)
            changed = ch['sym'] != prev_sym or b % W == 0
            prev_sym = ch['sym']
            beats.append({'i': b, 'onset': b * spb, 'bar': b // 4 + 1, 'beat': b % 4 + 1, 'sig': '4/4', 'chord': c, 'chord_raw': ch['sym'], 'chord_changed': changed,
                          'form': '', 'form_start': False, 'bass': None, 'chorus': b // W + 1})
        spans = canon.build_spans(beats)
        raw = []
        for pi, ph in enumerate(sorted(tk['phrases'], key=lambda p: p['notes'][0]['t'] if p['notes'] else 1e9)):
            for x in ph['notes']:
                if x['t'] < nb:
                    raw.append((x['t'], pi, x, ph))
        raw.sort(key=lambda r: (r[0], r[1]))
        # 같은 자리 두 음(겹침)은 앞 것만
        dedup = []
        for r in raw:
            if dedup and abs(dedup[-1][0] - r[0]) < 1e-6:
                continue
            dedup.append(r)
        byb = {}
        for t, pi, x, ph in dedup:
            bi = int(math.floor(t + 1e-6))
            byb.setdefault(bi, []).append(t - bi)
        divs = {bi: min_div(v) for bi, v in byb.items()}
        notes = []
        for j, (t, pi, x, ph) in enumerate(dedup):
            bi = int(math.floor(t + 1e-6))
            pos = t - bi
            d = divs[bi]
            nxt = dedup[j + 1][0] if j + 1 < len(dedup) else None
            dur_b = min(x['d'], (nxt - t)) if nxt is not None else x['d']
            notes.append({'idx': j, 'eventid': None, 'onset': t * spb, 'pitch': float(x['p']), 'p': int(x['p']), 'duration': max(1e-3, dur_b * spb), 'period': 4, 'division': d,
                          'tatum': int(round(pos * d)) + 1, 'bar': bi // 4 + 1, 'beat': bi % 4 + 1, 'beatdur': spb, 'bi': bi, 'loud_med': None, 'loud_max': None, 'f0_mod': None, 'f0_range': None,
                          'app_phrase': pi, 'app_kind': x.get('kind'), 'app_wd': x.get('wd'), 'app_strong': int(bool(x.get('strong'))), 'app_mode': ph.get('mode'), 'app_role': ph.get('role')})
        canon.felt_positions(notes)
        for n in notes:
            n['t'] = n['bi'] + n['pos_felt']
            n['span_id'] = beats[n['bi']]['span_id']
            n['beatdur_s'] = spb
            n['dur_beats'] = n['duration'] / spb
        # 말 = 로그의 말 (차례대로 늘어놓았을 때 이어진 덩어리)
        phrases = []
        for j, n in enumerate(notes):
            if j == 0 or n['app_phrase'] != notes[j - 1]['app_phrase']:
                phrases.append([j, j])
            else:
                phrases[-1][1] = j
        phrases = [tuple(p) for p in phrases]
        for pid, (a, e) in enumerate(phrases):
            for j in range(a, e + 1):
                notes[j]['phrase_id'] = pid
                notes[j]['idea_id'] = None
        asegs = canon.make_asegs(notes, lambda n: n['beatdur_s'])
        for aid, (a, e) in enumerate(asegs):
            for j in range(a, e + 1):
                notes[j]['aseg_id'] = aid
        key = S['key']
        mode = 'major' if key.get('mode') in ('major', 'maj', 'ionian', 'mixolydian') else 'minor'
        meta = {'melid': None, 'performer': 'app', 'title': tk['song'], 'instrument': 'g', 'style': 'POSTBOP', 'avgtempo': bpm, 'tempoclass': None, 'rhythmfeel': 'SWING',
                'key': None, 'signature': '4/4', 'chorus_count': int(math.ceil(nb / W)), 'compid': tk['song'], 'template': 'Blues' if S.get('tonality') == 'BLUES' else '',
                'tonalitytype': S.get('tonality') or 'FUNCTIONAL', 'genre': 'APP', 'form': '', 'recordingdate': None, 'lineup': None, 'keyp': None}
        solos.append({'src': 'app', 'run_id': run_id, 'melid': None, 'song': tk['song'], 'seed': tk['seed'], 'meta': meta, 'bpm': bpm, 'band5': canon.band5(bpm), 'band3': canon.band3(bpm),
                      'key': (key['pc'], mode), 'key_raw': None, 'beats': beats, 'spans': spans, 'notes': notes, 'phrases': phrases, 'ideas': [], 'asegs': asegs,
                      'chorus_count': meta['chorus_count']})
    return solos
