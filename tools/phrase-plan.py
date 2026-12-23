"""문장 설계도 표 (12-22 오후, docs/guide.md '문장 설계도'): 잼 파트너가 문장을 한 단위로 짓기 위한 실제 숫자 → js/phrasedata.js (손으로 고치지 않음)
  python -I tools/phrase-plan.py        # 숫자만 보기
  python -I tools/phrase-plan.py js     # js/phrasedata.js 쓰기
사용자 (12-22): "1. 실제대로 / 2. 그대로두기 / 3. 기타쪽을 따라야지"
- 숨 (time): 숨이 필요 없는 악기(기타 · 피아노 · 비브라폰) 전문가 문장마다 (빠르기, 문장 길이 초, 다음 문장까지 숨 초) — 사용자가 '기타쪽'을 고름.
  기타 솔로는 다섯 개뿐(Pat Metheny · Pat Martino)이라 피아노 · 비브라폰과 같이 (♩120 ~ 180에서 기타 4.1초 · 숨 0.42초, 셋 합쳐 4.6초 · 0.43초).
- 억양 (tpl): 모든 솔로(관악기 포함 — 사용자가 '실제대로'를 고를 때 본 섞임) 전문가 문장(음 넷부터)의 높이 곡선: 문장 길이(초) + 시간으로 일곱 자리(0 · 1/6 … 1)에서
  울리는 음의 높이 (첫 음 기준 반음). 엔진이 길이가 비슷한 곡선을 뽑아 쓰면 모양 섞임(산 · 골짜기 · 내림 · 오름 · 평평)이 저절로 실제대로.
  12-23 밤 (문장 설계도 마무리): 줄 끝에 그 문장의 첫 음 높이 (솔로 음 가운데값에서 반음, −15 ~ 15)를 더함 — 실제 문장의 모양은 시작 높이에 달려 있다
  (가운데보다 7반음 넘게 위에서 시작하면 90%가 첫 음보다 낮게 끝나고 가장 높은 음이 첫 음, 7반음 넘게 아래에서 시작하면 89%가 올라간다 · 첫 음 높이 ↔ 끝 − 첫 상관 −0.68).
  엔진이 그 문장이 시작할 높이와 비슷한 데서 시작한 곡선을 뽑는다 (그 전엔 시작 높이와 상관없이 뽑아서, 높은 데서 오르는 곡선 · 낮은 데서 내리는 곡선이 음역에 눌려 납작해졌다).
- 끝 음 (ends · appr, 12-22 밤, 사용자: "좋아 / 사실 그거 흉내내려는 기능이 이전 잼파트너에 있었다가 너무 무식하게 넣어서 잘 못썼어 / 그런거는 잘 넣어줘봐"): 모든 솔로 문장(음 넷부터)의
  끝 음이 코드톤일 때 코드 갈래마다 근음 · 3 · 5 · 7(6) 몫, 끝 음으로 들어오는 걸음(끝 음 − 앞 음, −7 ~ +7 반음) 몫.
- 자료: Weimar Jazz Database (ODbL 1.0) 4/4 솔로 (tools/motif-learn.py load). 원래 음은 저장소에 안 남기고 숫자만.
"""
import sys, os, sqlite3, random, statistics as st, importlib.util, io, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
spec = importlib.util.spec_from_file_location('ml', os.path.join('tools', 'motif-learn.py')); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
DB = os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db')
NONWIND = ('g', 'p', 'vib')
NPT = 7  # 곡선 자리 수
TPL_N = 4000  # 곡선 표 크기 (씨앗 고정으로 뽑음)


def phrases_of(so):
    out = []
    for (s, e, v) in so['phrases']:
        if e >= len(so['notes']) or e - s < 1:
            continue
        ns = so['notes'][s:e + 1]
        bd = st.median([n['bd'] for n in ns]) or 0.5
        t0, t1 = ns[0]['at'], ns[-1]['at'] + ns[-1]['d'] / bd
        out.append({'ns': ns, 't0': t0, 't1': t1, 'bd': bd, 'len': (t1 - t0) * bd})
    return out


def fam(ch):
    '''코드 갈래: M7 · M6 · M · m7 · m6 · m · D7 · h7 · o7 (그 밖 x)'''
    if not ch: return None
    s = set(ch[1])
    if 4 in s and 11 in s: return 'M7'
    if 4 in s and 10 in s: return 'D7'
    if 3 in s and 6 in s and 10 in s: return 'h7'
    if 3 in s and 6 in s and 9 in s: return 'o7'
    if 3 in s and 10 in s: return 'm7'
    if 4 in s and 9 in s: return 'M6'
    if 3 in s and 9 in s: return 'm6'
    if 4 in s: return 'M'
    if 3 in s: return 'm'
    return 'x'


def curve(p):
    """시간으로 일곱 자리에서 울리는 음의 높이 (첫 음 기준)"""
    ns, t0, t1 = p['ns'], p['t0'], p['t1']
    p0 = ns[0]['p']; pts = []
    for k in range(NPT):
        t = t0 + (t1 - t0) * k / (NPT - 1)
        cur = ns[0]
        for n in ns:
            if n['at'] <= t + 1e-6:
                cur = n
            else:
                break
        pts.append(cur['p'] - p0)
    pts[-1] = ns[-1]['p'] - p0
    return pts


def main():
    solos = ml.load(DB)
    c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
    inst = {m: i for m, i in c.execute('select melid, instrument from solo_info')}
    timing, tpl = [], []
    ends = {}; appr = [0] * 15
    for mid, so in solos.items():
        P = phrases_of(so)
        medp = st.median([n['p'] for n in so['notes']]) if so['notes'] else 60
        for i, p in enumerate(P):
            if inst.get(mid) in NONWIND and i + 1 < len(P):
                br = (P[i + 1]['t0'] - p['t1']) * p['bd']
                if 0 <= br <= 8 and p['len'] > 0.2:
                    timing.append([round(so['tempo']), round(p['len'] * 10), round(br * 100)])
            if len(p['ns']) >= 4 and p['len'] > 0.3:
                tpl.append([round(p['len'] * 10)] + curve(p)[1:] + [max(-15, min(15, round(p['ns'][0]['p'] - medp)))])
                z = p['ns'][-1]; f = fam(z['ch'])
                if f and f != 'x' and z['role'] in (0, 1, 2, 3):
                    ends.setdefault(f, [0, 0, 0, 0])[z['role']] += 1; ends.setdefault('all', [0, 0, 0, 0])[z['role']] += 1
                    appr[max(-7, min(7, z['p'] - p['ns'][-2]['p'])) + 7] += 1
    random.seed(22)
    if len(tpl) > TPL_N:
        tpl = random.sample(tpl, TPL_N)
    tpl.sort(key=lambda x: x[0])
    med = lambda xs: st.median(xs) if xs else float('nan')
    for lo, hi in ((0, 120), (120, 180), (180, 240), (240, 999)):
        xs = [t for t in timing if lo <= t[0] < hi]
        if xs:
            print(f"숨 ♩{lo}-{hi if hi < 999 else ''}: 문장 {len(xs)} · 길이 가운데 {med([x[1] for x in xs]) / 10:.2f}초 · 숨 가운데 {med([x[2] for x in xs]) / 100:.2f}초")
    # 곡선 모양 섞임 (확인용: tools/phrase-learn.py contour_of와 같은 갈래를 곡선 일곱 자리로)
    def kind(pts):
        F, L, hi, lo = 0, pts[-1], max([0] + pts), min([0] + pts)
        if hi - lo <= 2: return 'flat'
        up, dn = hi - max(F, L), min(F, L) - lo
        if up >= 3 and up >= dn: return 'arch'
        if dn >= 3: return 'valley'
        if L - F >= 3: return 'rise'
        if F - L >= 3: return 'fall'
        return 'level'
    from collections import Counter
    K = Counter(kind(t[1:NPT]) for t in tpl)
    for f, v in sorted(ends.items()):
        t = sum(v)
        if t >= 50: print(f'끝 음 {f:<4} n={t:<5} ' + ' · '.join(f'{d} {100 * x / t:.0f}%' for d, x in zip(('R', '3', '5', '7'), v)))
    ta = sum(appr); print('끝 음으로 들어오는 걸음: ' + ' · '.join(f'{k - 7:+d} {100 * x / ta:.0f}%' for k, x in enumerate(appr)))
    print(f"곡선 {len(tpl)}개 · 모양 " + ' · '.join(f"{k} {100 * K[k] / len(tpl):.0f}%" for k in ('arch', 'valley', 'fall', 'rise', 'level', 'flat')) + f" · 끝이 첫 음보다 낮음 {100 * sum(t[NPT - 1] < 0 for t in tpl) / len(tpl):.0f}%")
    for lo, hi in ((-99, -6), (-6, -2), (-2, 3), (3, 7), (7, 99)):
        X = [t for t in tpl if lo <= t[NPT] < hi]
        if X: print(f"  시작 높이 {lo} ~ {hi}: 곡선 {len(X)} · 끝이 첫 음보다 낮음 {100 * sum(t[NPT - 1] < 0 for t in X) / len(X):.0f}% · 끝 − 첫 가운데 {med([t[NPT - 1] for t in X]):+.0f}")
    if len(sys.argv) > 1 and sys.argv[1] == 'js':
        ends = {f: v for f, v in ends.items() if sum(v) >= 50}  # 쉰 문장 아래인 갈래(마이너 3화음 …)는 빼고 엔진이 가까운 갈래로 (m → m7)
        out = {'npt': NPT, 'timing': timing, 'tpl': tpl, 'ends': ends, 'appr': appr}
        js = ('/* 문장 설계도 표: tools/phrase-plan.py가 실제 재즈 솔로(Weimar Jazz Database · ODbL, 전문가 문장 표시)에서 뽑는다 (손으로 고치지 않음).\n'
              ' * timing = [빠르기, 문장 길이(0.1초), 다음 문장까지 숨(0.01초)] — 숨이 필요 없는 악기(기타 · 피아노 · 비브라폰) 문장 (사용자: "기타쪽을 따라야지")\n'
              ' * tpl = [문장 길이(0.1초), 곡선 여섯 자리, 시작 높이] — 모든 솔로 문장(음 넷부터)이 시간 1/6 · 2/6 … 끝에서 울린 음의 높이 (첫 음 기준 반음, 사용자: "실제대로") · 그 문장 첫 음이 솔로 가운데에서 몇 반음 위인가 (12-23 밤)\n'
              ' * ends = 코드 갈래마다 코드톤으로 끝난 문장의 끝 음 [근음, 3, 5, 7(6)] 수 · appr = 그 끝 음으로 들어온 걸음(−7 ~ +7 반음) 수 */\n'
              '(function (root) {\n  root.TT = root.TT || {};\n  root.TT.phraseData = ' + json.dumps(out, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
        open(os.path.join('js', 'phrasedata.js'), 'w', encoding='utf-8', newline='\r\n').write(js)
        print('js/phrasedata.js', len(js), '바이트')


if __name__ == '__main__':
    main()
