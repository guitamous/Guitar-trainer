"""느린 곡(발라드)의 라인 ↔ 잼 파트너 (공부 27차 준비, docs/study.md): Weimar 85 BPM 아래 솔로(스윙 · 발라드 느낌)를 박 쪼개기 · 긴 음 · 걸음 · 센 박의 음으로.
  python3 -I tools/study/wjslow.py <wjazzd.db> [앱.json(perfdump · misty.js) …]
- 박 쪼개기: Weimar는 음마다 그 박의 division(2 = 8분 · 3 = 셋잇단 · 4 = 16분 · 6 = 여섯잇단 · 8 = 32분)과 tatum. 앱은 박 안 틱(한 박 12)으로.
- 곡의 음은 옮기지 않는다 (숫자만).
- 주의 (12-16 밤): 박 쪼개기를 Weimar의 division 그대로 세서 스윙 엇박을 셋잇단으로 세는 일이 있다 ('8분 1 ~ 3%'는 이 탓으로 거둬들임). 박 쪼개기 · 빠른 다발은 axes.py(박 안 자리) · slowline.py를 쓴다.
"""
import sqlite3, sys, os, json, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wjera import chord_iv
from wjwords import SC

def kind_div(dv, ta):
    if dv is None or dv <= 1 or ta == 1: return '박 위'
    if dv == 2: return '8분'
    if dv == 3: return '셋잇단'
    if dv == 4: return '16분'
    if dv == 6: return '여섯잇단'
    if dv >= 8: return '32분 넘게'
    return '그 밖'

def kind_tick(k):
    k %= 12
    if k == 0: return '박 위'
    if k == 6: return '8분'
    if k in (4, 8): return '셋잇단'
    if k in (3, 9): return '16분'
    if k in (2, 10): return '여섯잇단'
    return '그 밖'

KINDS = ['박 위', '8분', '셋잇단', '16분', '여섯잇단', '32분 넘게', '그 밖']

def summarize(name, solos):
    C = collections.Counter(); n = 0
    L = collections.Counter(); IV = collections.Counter(); S = collections.Counter(); ph = []
    for so in solos:
        for x in so['notes']:
            C[x['k']] += 1; n += 1
            if x['d'] >= 2: L['2박+'] += 1
            elif x['d'] >= 1: L['1박+'] += 1
            if x['k'] == '박 위' and x['ch']:
                r, iv = x['ch']; s = (x['p'] - r) % 12
                S['n'] += 1
                if s in iv: S['ct'] += 1
                elif s in SC.get({(0, 4, 7, 11): 'maj', (0, 4, 7, 9): 'maj', (0, 4, 7, 10): 'dom', (0, 3, 7, 10): 'min', (0, 3, 7, 9): 'min', (0, 3, 6, 10): 'hdim', (0, 3, 6, 9): 'dim'}.get(tuple(iv), 'maj'), set()): S['scale'] += 1
                else: S['out'] += 1
        for P in so['phrases']:
            if len(P) >= 2: ph.append((len(P), P[-1]['t'] + P[-1]['d'] - P[0]['t']))
            for a, b in zip(P, P[1:]):
                d = abs(b['p'] - a['p']); IV['n'] += 1
                IV['0' if d == 0 else '1-2' if d <= 2 else '3-4' if d <= 4 else '5-7' if d <= 7 else '8+'] += 1
    pc = lambda a, b: f'{100 * a / b:.1f}' if b else '-'
    print(f'\n[{name}] 솔로 {len(solos)} · 음 {n}')
    print('  박 쪼개기: ' + ' · '.join(f'{k} {pc(C[k], n)}' for k in KINDS))
    print(f'  긴 음: 1박 넘게 {pc(L["1박+"], n)} · 2박 넘게 {pc(L["2박+"], n)}')
    print('  걸음: ' + ' · '.join(f'{k} {pc(IV[k], IV["n"])}' for k in ('0', '1-2', '3-4', '5-7', '8+')))
    print(f'  박 위 음: 코드톤 {pc(S["ct"], S["n"])} · 음계 음 {pc(S["scale"], S["n"])} · 밖 {pc(S["out"], S["n"])}')
    if ph: print(f'  말: 음 수 가운데 {st.median(x[0] for x in ph)} · 걸친 박 가운데 {st.median(x[1] for x in ph):.1f}')

def real(dbp, lo=40, hi=85):
    db = sqlite3.connect('file:' + dbp + '?mode=ro', uri=True)
    out = collections.defaultdict(list)
    for melid, perf, style, bpm in db.execute("select melid, performer, style, avgtempo from solo_info where signature='4/4' and rhythmfeel in ('SWING','BALLAD') and avgtempo between ? and ?", (lo, hi)):
        era = '스윙 시대' if style == 'SWING' else '비밥 이후' if style in ('BEBOP', 'HARDBOP', 'POSTBOP', 'COOL') else None
        if not era: continue
        beats = db.execute("select onset, bar, beat, chord from beats where melid=? order by onset", (melid,)).fetchall()
        ons = [b[0] for b in beats]; dd = [b - a for a, b in zip(ons, ons[1:]) if b > a]
        bdur = st.median(dd) if dd else 60 / bpm
        cmap = {}; cur = None
        for on, bar, beat, ch in beats:
            if ch and ch.strip(): cur = chord_iv(ch.strip())
            if bar is not None and beat is not None: cmap[(bar - 1) * 4 + (beat - 1)] = cur
        notes = []
        for on, p, du, bar, beat, ta, dv in db.execute("select onset, pitch, duration, bar, beat, tatum, division from melody where melid=? order by eventid", (melid,)):
            if bar is None or bar < 1 or beat is None: notes.append(None); continue
            t = (bar - 1) * 4 + (beat - 1) + ((ta or 1) - 1) / (dv or 1)
            notes.append(dict(t=t, d=du / bdur, p=int(round(p)), k=kind_div(dv, ta), ch=cmap.get((bar - 1) * 4 + (beat - 1))))
        phr = [[x for x in notes[s:e + 1] if x] for s, e in db.execute("select start, end from sections where melid=? and type='PHRASE'", (melid,))]
        out[era].append(dict(notes=[x for x in notes if x], phrases=[p for p in phr if p]))
    return out

def app(f):
    J = json.load(open(f, encoding='utf-8'))
    by = collections.defaultdict(list)
    for p in J: by[(p['song'], p['seed'])].append(p)
    solos = []
    for k, ps in by.items():
        ps.sort(key=lambda p: p['notes'][0]['t'])
        phr = [[dict(t=x['t'], d=x['d'], p=x['p'], k=kind_tick(round(x['t'] * 12)), ch=(x['ch']['r'], tuple(x['ch']['iv'])) if x.get('ch') else None) for x in p['notes']] for p in ps]
        solos.append(dict(notes=[x for P in phr for x in P], phrases=phr))
    return solos

if __name__ == '__main__':
    R = real(sys.argv[1], int(os.environ.get('LO', 40)), int(os.environ.get('HI', 85)))
    for era in ('스윙 시대', '비밥 이후'): summarize(f'실제 {era} (♩{os.environ.get("LO", 40)} ~ {os.environ.get("HI", 85)})', R[era])
    for f in sys.argv[2:]: summarize('앱 ' + os.path.basename(f), app(f))
