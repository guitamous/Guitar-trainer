"""레시피 공부: 편곡 MIDI의 솔로 트랙을 Weimar와 같은 한 꼴(canon)로 (docs/lines.md · 기타 쪽 확인용).
  build.py --midi "<MIDI 폴더>" --catalog <catalog.json> --run midi --out "00 STUDY/midi.db"
- catalog.json = tools/midi-study.py catalog가 만든 곡 목록 (솔로 트랙 이름 · 빠르기 · 장르 · 편곡자). 4/4 · 음 60개 넘는 솔로 트랙만.
- 편곡 MIDI 솔로는 편곡자가 쓴 솔로라 실제 즉흥과 다르다: 레시피의 근거(Weimar)가 아니라 '기타에서도 그런가'를 보는 곁 자료. 연주자 = 편곡자(파일 이름 끝)로 센다.
- 코드는 반주(솔로 · 멜로디 · 드럼 빼고)와 베이스로 반 마디마다 짐작 (tools/study/chords.py infer). 겹친 음(더블 스톱 · 화음)은 가장 높은 음으로.
- 말 = 소리 쉼 단위 (전문가 프레이즈가 없다). 키는 모른다 (키 지표는 비어 있다).
"""
import os, sys, json, math, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'study'))
import canon
from appload import app_chord, min_div

QMAP = {'maj7': 'maj7', '7': '7', 'm7': 'm7', 'm7b5': 'm7b5', 'dim7': 'dim7', '6': '6', 'm6': 'm6', 'mM7': 'mMaj7', '7sus': '7sus4'}
FEEL = {'swing': 'SWING', 'ballad': 'BALLAD', 'bossa': 'LATIN', 'fast swing': 'SWING'}
INSTF = {'guitar': 'g', 'brass': 'tp', 'reed': 'as', 'piano': 'p', 'organ': 'p', 'chrom': 'vib'}


def snap(pos):
    """사람이 안 친 MIDI라 대개 칸에 맞다. 1/24 칸에 가장 가까운 자리로"""
    return round(pos * 24) / 24


def load(folder, catalog, run_id='midi', min_notes=60):
    from roles import roles
    from chords import infer, Q
    cat = json.load(open(catalog, encoding='utf-8'))
    solos = []
    for s in cat:
        if not s.get('solo') or (s.get('ts') or '4/4') != '4/4':
            continue
        try:
            r = roles(os.path.join(folder, s['f']))
        except Exception:
            continue
        N, BAR, div = r['m']['notes'], r['BAR'], r['div']
        if not N:
            continue
        nbar = max(x['t'] for x in N) // BAR + 1
        bpm = s.get('bpm') or 120
        spb = 60.0 / bpm
        for name in s['solo']:
            trk = [i for i in r['all'] if i['name'].strip() == name.strip()]
            if not trk:
                continue
            solo = max(trk, key=lambda i: i['n'])
            if solo['n'] < min_notes:
                continue
            skip = {solo['k']} | ({r['melody']['k']} if r['melody'] else set()) | {x['k'] for x in r['solo']}
            bg = [x for x in N if x['ch'] != 9 and (x['tr'], x['ch']) not in skip]
            bass = r['bass']['notes'] if r['bass'] else []
            ch = infer(bg, bass, BAR, div, nbar)
            nb = nbar * 4
            beats = []
            prev = None
            for b in range(nb):
                h = ch[b // 2] if b // 2 < len(ch) else None
                if h:
                    root, qn = h[0], h[1]
                    c = app_chord({'quality': QMAP.get(qn, qn), 'tones': list(Q.get(qn, (0, 4, 7))), 'root': root, 'sym': f'{root}:{qn}'})
                    raw = f'{root}:{qn}'
                else:
                    c, raw = {'nc': True, 'raw': 'NC'}, 'NC'
                beats.append({'i': b, 'onset': b * spb, 'bar': b // 4 + 1, 'beat': b % 4 + 1, 'sig': '4/4', 'chord': c, 'chord_raw': raw, 'chord_changed': raw != prev,
                              'form': '', 'form_start': False, 'bass': None, 'chorus': 1})
                prev = raw
            spans = canon.build_spans(beats)
            groups = collections.defaultdict(list)
            for x in solo['notes']:
                groups[x['t']].append(x)
            poly = sum(1 for v in groups.values() if len(v) >= 2) / max(1, len(groups))
            mel = sorted((max(v, key=lambda y: y['p']) for v in groups.values()), key=lambda x: x['t'])
            ts = [snap(x['t'] / div) for x in mel]
            byb = collections.defaultdict(list)
            for t in ts:
                bi = int(math.floor(t + 1e-6))
                byb[bi].append(t - bi)
            divs = {bi: min_div(v) for bi, v in byb.items()}
            notes = []
            for j, (x, t) in enumerate(zip(mel, ts)):
                bi = int(math.floor(t + 1e-6))
                if bi >= nb:
                    break
                pos = t - bi
                d = divs[bi]
                nxt = ts[j + 1] if j + 1 < len(ts) else None
                dur_b = min(x['dur'] / div, nxt - t) if nxt is not None else x['dur'] / div
                notes.append({'idx': len(notes), 'eventid': None, 'onset': t * spb, 'pitch': float(x['p']), 'p': int(x['p']), 'duration': max(1e-3, dur_b * spb), 'period': 4,
                              'division': d, 'tatum': int(round(pos * d)) + 1, 'bar': bi // 4 + 1, 'beat': bi % 4 + 1, 'beatdur': spb, 'bi': bi,
                              'loud_med': None, 'loud_max': None, 'f0_mod': None, 'f0_range': None})
            if len(notes) < min_notes:
                continue
            canon.felt_positions(notes)
            for n in notes:
                n['t'] = n['bi'] + n['pos_felt']
                n['span_id'] = beats[n['bi']]['span_id']
                n['beatdur_s'] = spb
                n['dur_beats'] = n['duration'] / spb
            asegs = canon.make_asegs(notes, lambda n: n['beatdur_s'])
            for aid, (a, e) in enumerate(asegs):
                for j in range(a, e + 1):
                    notes[j]['aseg_id'] = aid
                    notes[j]['phrase_id'] = aid
                    notes[j]['idea_id'] = None
            meta = {'melid': None, 'performer': 'midi:' + (s.get('arr') or '?'), 'title': s['f'] + ' / ' + name, 'instrument': INSTF.get(solo['fam'], solo['fam']), 'style': None,
                    'avgtempo': bpm, 'tempoclass': None, 'rhythmfeel': FEEL.get(s.get('style'), 'SWING'), 'key': None, 'signature': '4/4', 'chorus_count': 1, 'compid': s['f'],
                    'template': '', 'tonalitytype': 'FUNCTIONAL', 'genre': 'MIDI', 'form': '', 'recordingdate': None, 'lineup': None, 'keyp': None, 'poly': poly}
            solos.append({'src': 'midi', 'run_id': run_id, 'melid': None, 'song': s['f'], 'seed': name, 'meta': meta, 'bpm': bpm, 'band5': canon.band5(bpm), 'band3': canon.band3(bpm),
                          'key': None, 'key_raw': None, 'beats': beats, 'spans': spans, 'notes': notes, 'phrases': list(asegs), 'ideas': [], 'asegs': asegs, 'chorus_count': 1})
    return solos
