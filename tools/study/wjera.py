"""스윙 시대 ↔ 비밥 이후 ↔ 잼 파트너 (공부 25차, docs/study.md '25차'): Weimar 솔로를 시대(style)로 나눠 같은 잣대로.
  python3 -I tools/study/wjera.py <wjazzd.db> [앱.json(perfdump) …]
- 사용자 (12-16 밤): "이게 비밥노랫말이야? 스윙노랫말이야?" → "재즈마스터하려다가 비밥마스터가 되어버렸네 내가 넣은자료때문에(?)ㅋㅋㅋ 스윙을 줏어와야겠다!!!!"
  → Weimar 4/4 스윙 느낌 솔로 가운데 style이 SWING(1930 ~ 40년대: 레스터 영 · 호킨스 · 굿맨 …)인 것과 BEBOP · HARDBOP · POSTBOP · COOL을 견준다.
- 말: 전문가가 나눈 PHRASE. 코드: beats.chord. 박 자리: bar · beat · tatum / division (4/4). 곡의 음은 옮기지 않는다 (숫자만).
- 잣대: gtrsolo.py(박 쪼개기 · 걸음 · 음역) + solometrics.py(코드톤 · 착지) + 여기서 더: 블루 노트 · 6도 ↔ 장7도 · 음계 밖 음 · 반음 접근 · 아르페지오 줄 ·
  되풀이(같은 무늬를 말 안에서 다시) · 말 길이(박) · 말 사이 쉼 · 말이 박 머리에서 시작 · 엇박 자리(초로 잰 스윙) · 끊어 치기(음 길이 / 다음 음까지) · IDEA 갈래
"""
import sqlite3, sys, os, json, collections, statistics as st, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gtrsolo import rhythm_metrics
from solometrics import metrics
from wjwords import parse, SC

ERA = {'SWING': '스윙 시대', 'BEBOP': '비밥 이후', 'HARDBOP': '비밥 이후', 'POSTBOP': '비밥 이후', 'COOL': '비밥 이후'}
IV = {'maj': (0, 4, 7, 11), 'dom': (0, 4, 7, 10), 'min': (0, 3, 7, 10), 'hdim': (0, 3, 6, 10), 'dim': (0, 3, 6, 9), 'sus': (0, 5, 7, 10), 'aug': (0, 4, 8, 10)}

def chord_iv(s):
    c = parse(s)
    if not c: return None
    r, f = c
    iv = IV[f]
    q = re.sub(r'^[A-G][b#]?', '', s or '')
    if f in ('maj', 'min') and (q.startswith('6') or q.startswith('-6')): iv = (0, 4, 7, 9) if f == 'maj' else (0, 3, 7, 9)
    return (r, iv)

def load(dbp, lo=100, hi=260):
    db = sqlite3.connect('file:' + dbp + '?mode=ro', uri=True)
    out = collections.defaultdict(list)
    for melid, perf, style, bpm in db.execute("select melid, performer, style, avgtempo from solo_info where rhythmfeel='SWING' and signature='4/4'"):
        era = ERA.get(style)
        if not era or not bpm or not (lo <= bpm <= hi): continue
        beats = db.execute("select onset, bar, beat, chord from beats where melid=? order by onset", (melid,)).fetchall()
        ons = [b[0] for b in beats]
        dd = [b - a for a, b in zip(ons, ons[1:]) if b > a]
        bdur = st.median(dd) if dd else 60 / bpm
        cmap = {}; cur = None; bon = {}
        for on, bar, beat, ch in beats:
            if ch and ch.strip(): cur = chord_iv(ch.strip())
            if bar is not None and beat is not None:
                cmap[(bar - 1) * 4 + (beat - 1)] = cur
                bon[(bar - 1) * 4 + (beat - 1)] = on
        notes = []
        for on, p, du, bar, beat, ta, dv in db.execute("select onset, pitch, duration, bar, beat, tatum, division from melody where melid=? order by eventid", (melid,)):
            if bar is None or bar < 1 or beat is None: notes.append(None); continue
            b = (bar - 1) * 4 + (beat - 1)
            t = b + ((ta or 1) - 1) / (dv or 1)
            notes.append(dict(t=t, d=du / bdur, p=int(round(p)), on=on, b=b))
        phr = []
        for s, e in db.execute("select start, end from sections where melid=? and type='PHRASE' order by start", (melid,)):
            ph = [x for x in notes[s:e + 1] if x]
            if len(ph) >= 2: phr.append(ph)
        ideas = collections.Counter()
        for (v,) in db.execute("select value from sections where melid=? and type='IDEA'", (melid,)):
            k = re.sub(r'^[#~*+\-]+', '', v or '').split('_')[0]
            ideas[k] += 1
        if not phr: continue
        chord_at = lambda t, cmap=cmap: cmap.get(int(t))
        ks = sorted(cmap)
        changes = [k for k in ks if k - 1 in cmap and cmap[k] and cmap[k - 1] and cmap[k] != cmap[k - 1]]
        # 엇박 자리 (초로): 두 음이 든 박에서 둘째 음이 박의 몇째 자리에
        offs = []
        by = collections.defaultdict(list)
        for x in notes:
            if x: by[x['b']].append(x)
        for b, L in by.items():
            if len(L) == 2 and b in bon and b + 1 in bon:
                a0, a1 = bon[b], bon[b + 1]
                f0 = (L[0]['on'] - a0) / (a1 - a0); f1 = (L[1]['on'] - a0) / (a1 - a0)
                if -0.12 < f0 < 0.15 and 0.4 < f1 < 0.85: offs.append(f1)
        out[era].append(dict(melid=melid, perf=perf, bpm=bpm, phr=phr, chord_at=chord_at, changes=changes, ideas=ideas, offs=offs))
    return out

def extra(phr, chord_at):
    """시대를 가르는 잣대 (말 안)"""
    C = collections.Counter()
    for ph in phr:
        for i, x in enumerate(ph):
            c = chord_at(x['t'])
            if not c: continue
            r, iv = c; s = (x['p'] - r) % 12
            fam = 'dom' if 4 in iv and 10 in iv else 'maj' if 4 in iv else 'min' if 3 in iv else 'oth'
            C['n'] += 1
            if fam in ('maj', 'dom'):
                C['md'] += 1
                if s == 3: C['blue3'] += 1
                if s == 6: C['blue5'] += 1
            if fam == 'maj':
                C['maj'] += 1
                if s == 9: C['six'] += 1
                if s == 11: C['maj7'] += 1
                if s == 10: C['blue7'] += 1
            f = {(0, 4, 7, 11): 'maj', (0, 4, 7, 9): 'maj', (0, 4, 7, 10): 'dom', (0, 3, 7, 10): 'min', (0, 3, 7, 9): 'min', (0, 3, 6, 10): 'hdim', (0, 3, 6, 9): 'dim', (0, 5, 7, 10): 'sus', (0, 4, 8, 10): 'aug'}.get(tuple(iv), 'maj')
            if s not in SC[f]: C['out'] += 1
            strong = (x['t'] % 1) < 0.15
            if strong and s in iv and i > 0:
                C['sct'] += 1
                y = ph[i - 1]; d = y['p'] - x['p']
                if abs(d) == 1 and (y['p'] - r) % 12 not in SC[f]: C['chrom_up' if d > 0 else 'chrom_dn'] += 1
        # 아르페지오 줄: 3 · 4반음 걸음이 같은 방향으로 둘 넘게 이어지며 다 코드톤
        run = 0
        for a, b in zip(ph, ph[1:]):
            c = chord_at(b['t']); d = b['p'] - a['p']
            ok = c and abs(d) in (3, 4, 5) and (b['p'] - c[0]) % 12 in c[1]
            run = run + 1 if ok else 0
            C['iv'] += 1
            if run >= 2: C['arp'] += 1
        # 되풀이: 3음 무늬(음정 둘 + 간격 둘)가 같은 말 안에서 다시 나오면 (겹치지 않게)
        cells = [(b['p'] - a['p'], c['p'] - b['p'], round((b['t'] - a['t']) * 4), round((c['t'] - b['t']) * 4)) for a, b, c in zip(ph, ph[1:], ph[2:])]
        seen = {}
        for i, k in enumerate(cells):
            C['cells'] += 1
            if k in seen and i - seen[k] >= 3: C['rep'] += 1
            seen.setdefault(k, i)
        # 끊어 치기: 음 길이 / 다음 음까지
        for a, b in zip(ph, ph[1:]):
            g = b['t'] - a['t']
            if 0.2 < g <= 1.2: C['art_n'] += 1; C['art_sum'] += min(1.5, a['d'] / g)
        C['ph'] += 1
        C['ph_beats'] += ph[-1]['t'] + ph[-1]['d'] - ph[0]['t']
        C['ph_on'] += (ph[0]['t'] % 1) < 0.1
        C['ph_n'] += len(ph)
    rests = [b[0]['t'] - (a[-1]['t'] + a[-1]['d']) for a, b in zip(phr, phr[1:]) if b[0]['t'] > a[-1]['t']]
    pc = lambda a, b: round(100 * C[a] / C[b], 1) if C[b] else None
    return {'블루 3 (장 · 도미넌트 위) %': pc('blue3', 'md'), '블루 5 %': pc('blue5', 'md'), '장코드 위 ♭7 %': pc('blue7', 'maj'), '장코드 위 6도 %': pc('six', 'maj'), '장코드 위 장7도 %': pc('maj7', 'maj'),
            '음계 밖 음 %': pc('out', 'n'), '박 위 코드톤에 위 반음으로 %': pc('chrom_up', 'sct'), '아래 반음으로 %': pc('chrom_dn', 'sct'), '아르페지오 줄 %': pc('arp', 'iv'),
            '3음 무늬 되풀이 %': pc('rep', 'cells'), '끊어 치기 (음 길이/간격)': round(C['art_sum'] / C['art_n'], 2) if C['art_n'] else None,
            '말 길이 (박)': round(C['ph_beats'] / C['ph'], 1) if C['ph'] else None, '말 음 수': round(C['ph_n'] / C['ph'], 1) if C['ph'] else None,
            '말이 박 머리에서 %': pc('ph_on', 'ph'), '말 사이 쉼 (박, 가운데)': round(st.median(rests), 2) if rests else None}

def summarize(label, L, ideas=None, offs=None):
    if not L: return {}
    rows = [dict(rh=rhythm_metrics(s['phr']), m=metrics(s['phr'], s['chord_at'], s['changes']), x=extra(s['phr'], s['chord_at'])) for s in L]
    avg = lambda f: round(st.mean([v for v in (f(r) for r in rows) if v is not None]), 1) if any(f(r) is not None for r in rows) else None
    res = {'솔로': len(L), '빠르기 가운데': round(st.median(s['bpm'] for s in L))}
    for k in 'ETtSF': res['박 ' + {'E': '8분', 'T': '셋잇단', 't': '셋잇단 조각', 'S': '16분', 'F': '그 밖'}[k] + ' %'] = avg(lambda r, k=k: r['rh']['sub'][k])
    res['박마다 음'] = avg(lambda r: r['rh']['dens'])
    for k in ('0', '1-2', '3-4', '5,7', '6', '8-11', '12'): res['걸음 ' + k + ' %'] = avg(lambda r, k=k: r['rh']['iv'][k])
    for k in ('음: 코드톤 %', '음: 텐션 %', '음: 얼터드 %', '음: 부딪힘 %', '센 자리 코드톤 %', '코드 바뀔 때 3·7도에 앉음 %', '코드 바뀔 때 근음·5도 %', '코드 바뀔 때 앞 음에서 걸음으로 들어감 %', '같은 방향 평균 길이', '프레이즈 음폭(반음)'):
        res[k] = avg(lambda r, k=k: r['m'].get(k))
    for k in rows[0]['x']: res[k] = avg(lambda r, k=k: r['x'][k])
    if ideas:
        tot = sum(ideas.values())
        res['IDEA'] = ' · '.join(f'{k} {100 * v / tot:.0f}' for k, v in ideas.most_common(8))
    if offs: res['엇박 자리 (박의, 가운데)'] = round(st.median(offs), 3)
    print(f'\n[{label}]')
    for k, v in res.items(): print(f'  {k}: {v}')
    return res

def app(f):
    J = json.load(open(f, encoding='utf-8'))
    by = collections.defaultdict(list)
    for p in J: by[(p['song'], p['seed'])].append(p)
    L = []
    for k, ps in by.items():
        ps.sort(key=lambda p: p['notes'][0]['t'])
        phr = [[dict(t=x['t'], d=x['d'], p=x['p']) for x in p['notes']] for p in ps]
        idx = {}
        for p in ps:
            for x in p['notes']:
                if x.get('ch'): idx[int(x['t'])] = (x['ch']['r'], tuple(x['ch']['iv']))
        ks = sorted(idx)
        L.append(dict(bpm=ps[0]['bpm'], phr=phr, chord_at=lambda t, idx=idx: idx.get(int(t)), changes=[i for i in ks if i - 1 in idx and idx[i] != idx[i - 1]]))
    return L

if __name__ == '__main__':
    lo, hi = int(os.environ.get('LO', 100)), int(os.environ.get('HI', 260))
    R = load(sys.argv[1], lo, hi)
    out = {}
    for era in ('스윙 시대', '비밥 이후'):
        ideas = collections.Counter()
        for s in R[era]: ideas.update(s['ideas'])
        offs = [o for s in R[era] for o in s['offs']]
        out[era] = summarize(f'{era} (♩{lo} ~ {hi})', R[era], ideas, offs)
    for f in sys.argv[2:]: out[os.path.basename(f)] = summarize('앱 ' + os.path.basename(f), app(f))
    if os.environ.get('OUT'): json.dump(out, open(os.environ['OUT'], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
