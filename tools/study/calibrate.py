"""공부의 뼈대 ③ 번역기 (12-16 밤, docs/study.md '공부의 뼈대'): 맥락의 목표 프로필(js/profiles.js)에 맞게 잼 파트너의 손잡이를 저절로 맞춘다.
  python3 -I tools/study/calibrate.py <맥락 …>     예) swing|bebop|mid swing|swing|slow   (없으면 스윙 느낌 여섯 맥락)
  → js/knobsets.js (맥락마다 바뀐 손잡이만. 손으로 고치지 않음)
  python3 -I tools/study/calibrate.py check [맥락 …]   맞출 때 안 쓴 씨앗(101 ~ 104)으로 쌓인 규칙만 ↔ 손잡이를 덮은 것의 거리 (씨앗에만 맞춘 게 아닌지)
- 손잡이를 하나씩 조금 올려 보고 내려 보며 (perfdump.js로 짓고 axes.py로 재서) 목표와의 거리가 줄면 옮긴다 (좌표 내리기). 씨앗을 고정해 같은 손잡이면 같은 결과.
- 씨앗 우연에 맞추지 않게 (12-16 밤, 처음 돌린 것은 씨앗 셋에 맞춰 안 쓴 씨앗에서 효과가 1/3 ~ 1/4로 줄었다): 씨앗 여덟(넷으로 나눠 동시에) · 거리가 우연보다 크게 줄 때만 옮김 (NOISE)
  · 다 맞추면 안 쓴 씨앗 여덟(101 ~ 108)으로 쌓인 규칙만 ↔ 덮은 것을 다시 재서 적는다 (hold0 → hold). 안 쓴 씨앗에서 안 나아지면 그 맥락은 비운다.
- 시작은 지금 쌓인 공부 규칙 (study.js all(말투)). 엔진이 못 내는 잣대(32분 쪽)는 거리에서 뺀다.
- 25차 때 손으로 일곱 번 돌린 일을 도구가 한다 (사용자: "그래서 어떻게 써야하는가")
"""
import sys, os, json, subprocess, tempfile, copy, math, re
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from axes import app as load_app, mean_axes

BPM = {'slow': 66, 'mid': 140, 'fast': 210}
# 잣대마다 눈금(이만큼 틀리면 1)과 무게. 엔진이 못 내는 것은 0
SCALE = {'r_on': 4, 'r_8': 4, 'r_3': 3, 'r_16': 4, 'r_6': 3, 'r_x': 3, 'dens': 0.25, 'ph_n': 2.5, 'ph_b': 1.2, 'rest': 0.4, 'ph_on': 6, 'long': 2,
         'iv0': 1.5, 'iv12': 3, 'iv34': 3, 'iv57': 2, 'iv8': 1, 'run': 0.15, 'arp': 2, 'rep3': 2, 'b_ct': 4, 'b_sc': 4, 'b_out': 4, 'ap_up': 2, 'ap_dn': 2,
         'blue3': 1.2, 'blue5': 1.2, 'six': 2, 'maj7': 2, 'alt': 4, 'land37': 4, 'land_step': 5}
WEIGHT = dict((k, 1.0) for k in SCALE)
WEIGHT.update(r_x=0.0, r_6=0.5, alt=0.5, b_out=0.5, long=0.0) # long: 긴 음은 기타의 울림 (12-10 사용자가 정함: 관악기 자료의 끊어 치기를 따르지 않는다)
# 손잡이: (자리, 모양 mul(곱하기) · add(더하기), 아래, 위, 처음 걸음, 없을 때 처음 값)
KNOBS = [
    ('knobMul.orn', 'mul', 0.3, 4.0, 0.35, 1.0), ('l2.orn', 'mul', 0.5, 6.0, 0.35, 2.5), ('l3.trip', 'mul', 0.2, 3.0, 0.35, 0.6), ('l3.six', 'mul', 0.3, 5.0, 0.35, 2.0), ('knobMul.double', 'mul', 0.2, 3.0, 0.35, 1.0),
    ('cost.step', 'mul', 0.15, 1.2, 0.25, 0.3), ('cost.third', 'mul', 0.2, 1.0, 0.25, 0.48), ('cost.leap', 'mul', 0.4, 1.6, 0.25, 0.85), ('cost.wide', 'mul', 0.4, 2.5, 0.25, 1.1), ('cost.rep', 'mul', 0.15, 1.0, 0.25, 0.5),
    ('smooth.third', 'mul', 0.1, 1.0, 0.3, 0.35), ('smooth.leap', 'mul', 0.3, 2.0, 0.3, 1.1), ('smooth.rep', 'mul', 0.3, 1.5, 0.3, 0.9),
    ('arpMul', 'mul', 0.5, 2.0, 0.2, 1.3), ('knobMul.arp', 'mul', 0.2, 2.0, 0.3, 1.0), ('knobMul.seq', 'mul', 0.05, 1.5, 0.4, 1.0), ('knobMul.cellRun', 'mul', 0.05, 1.0, 0.4, 0.4),
    ('knobMul.guide', 'mul', 0.2, 1.5, 0.3, 1.0), ('enter', 'add', 0.0, 6.0, 1.0, 4.0), ('leadStrong', 'add', 0.0, 4.0, 0.8, 3.0),
    ('vocab.preT', 'add', 0.0, 1.4, 0.2, 0.6), ('blue.rate', 'add', 0.0, 1.0, 0.2, 0.0), ('six', 'add', 0.0, 1.0, 0.2, 0.0),
    ('spanUp', 'add', 0.0, 1.0, 0.2, 0.45), ('knobMul.gap', 'mul', 0.4, 2.5, 0.25, 1.0),
    ('slots.pickup', 'add', 0.0, 0.95, 0.15, 0.31), # 말을 앞 마디 끝에서 당겨 시작하는 몫 (말이 박 머리에서 시작하는 몫)
    ('cost.onBeat', 'mul', 0.05, 1.5, 0.35, 0.3), ('cost.outOnBeat', 'mul', 0.05, 1.5, 0.35, 0.3), ('cost.avoid', 'mul', 0.05, 1.0, 0.35, 0.2), # 박 위의 코드톤 아닌 음 · 밖 음 · 어보이드
    ('wide.tension', 'add', 0.0, 4.0, 0.6, 1.0), ('wide.role', 'add', 0.0, 3.0, 0.5, 1.1), # 센 자리에 3 · 7도 말고 텐션 · 다른 코드톤
    # 27차: 느린 곡 두 배 느낌 (셋째 · 넷째 칸의 마디 리듬 빽빽함 thin: 낮을수록 음 많은 마디 · 6연음 꾸밈 몫 trip) · 자리 단위 (마디)
    ('slowDT.thin4', 'add', -2.0, 1.0, 0.4, -0.3, {'slow'}), ('slowDT.thin3', 'add', -2.0, 1.0, 0.4, 0.2, {'slow'}),
    ('slowDT.trip4', 'add', 0.0, 0.95, 0.15, 0.3, {'slow'}), ('slowDT.trip3', 'add', 0.0, 0.95, 0.15, 0.15, {'slow'}),
    ('slotUnit.slow', 'add', 0.25, 1.0, 0.25, 0.5, {'slow'}), ('slotUnit.fast', 'add', 1.0, 2.5, 0.25, 1.5, {'fast'}),
]
# 기타라서 반만 따르는 잣대 (12-16 밤 27차, CLAUDE.md '공부는 실제처럼': 기타로 칠 수 없거나 엔진이 못 하는 것만 까닭을 적고 반쯤): 빠른 곡의 16분 = ♩210에서 1초에 14음, 실제 14 ~ 16%는 관악기 · 잘게 적은 표시 탓도
GUITAR = {'fast': {'r_16': 0.5}}

def target(prof, ctx):
    tg = dict(prof['targets'][ctx]); band = ctx.split('|')[2]
    for k, f in GUITAR.get(band, {}).items():
        if tg.get(k) is not None: tg[k] = tg[k] * f
    return tg
BLUE0 = {'rate': 0.0, 'b3': 1, 'b5': 0.35, 'b7': 0.7, 'max': 3, 'gap': 3}

def getp(d, path, dflt):
    cur = d
    for k in path.split('.'):
        if not isinstance(cur, dict) or k not in cur: return dflt
        cur = cur[k]
    return cur if isinstance(cur, (int, float)) else dflt

def setp(d, path, v):
    ks = path.split('.'); cur = d
    for k in ks[:-1]:
        if not isinstance(cur.get(k), dict): cur[k] = copy.deepcopy(BLUE0) if k == 'blue' else {}
        cur = cur[k]
    cur[ks[-1]] = round(v, 4)

def base_rules(era):
    js = "const p=require('path');['theory','fretboard','presets','lines','draft','song','licks','jamdata','jam','scene','comp','arrange','study'].forEach(f=>require(p.join(process.argv[1],'js',f+'.js')));console.log(JSON.stringify(globalThis.TT.study.all(process.argv[2]==='swing'?'swing':null).rules.jam))"
    return json.loads(subprocess.check_output(['node', '-e', js, APP, era]).decode())

SEEDS, CHUNK = 8, 2   # 씨앗 여덟을 둘씩 네 갈래로 동시에
NOISE = (1.0, 0.012)  # 거리가 1.0과 지금 거리의 1.2% 가운데 큰 것보다 더 줄어야 옮긴다 (씨앗 여덟에서 잰 흔들림)
POOL = ThreadPoolExecutor(max_workers=8)

def dump(rules, era, band, seeds, seed0):
    with tempfile.TemporaryDirectory() as td:
        op = os.path.join(td, 'o.json')
        env = dict(os.environ, STUDYJSON=json.dumps(rules), BPM=str(BPM[band]), SEEDS=str(seeds), SEED0=str(seed0), OUT=op, VOICE='swing' if era == 'swing' else '')
        subprocess.run(['node', os.path.join(HERE, 'perfdump.js')], env=env, cwd=APP, stdout=subprocess.DEVNULL, check=True)
        return json.load(open(op, encoding='utf-8'))

def run_many(rule_list, era, band, seeds=SEEDS, seed0=0):
    """규칙 여럿을 같은 씨앗으로 → 규칙마다 잣대 평균. 씨앗은 CHUNK씩 갈라 동시에"""
    jobs = [(i, seed0 + k) for i in range(len(rule_list)) for k in range(0, seeds, CHUNK)]
    outs = list(POOL.map(lambda j: (j[0], dump(rule_list[j[0]], era, band, min(CHUNK, seed0 + seeds - j[1]), j[1])), jobs))
    res = []
    for i in range(len(rule_list)):
        J = [p for k, ps in outs if k == i for p in ps]
        with tempfile.TemporaryDirectory() as td:
            op = os.path.join(td, 'all.json'); json.dump(J, open(op, 'w', encoding='utf-8'))
            res.append(mean_axes(load_app(op, era=era)))
    return res

def run(rules, era, band, seeds=SEEDS, seed0=0):
    return run_many([rules], era, band, seeds, seed0)[0]

def loss(m, tg):
    s = 0.0
    for k, sc in SCALE.items():
        w = WEIGHT.get(k, 1.0)
        if not w or m.get(k) is None or tg.get(k) is None: continue
        s += w * ((m[k] - tg[k]) / sc) ** 2
    return s

def calibrate(ctx, rounds=2):
    feel, era, band = ctx.split('|')
    prof = json.loads(re.search(r'profiles = (\{.*\});', open(os.path.join(APP, 'js', 'profiles.js'), encoding='utf-8').read()).group(1))
    tg = target(prof, ctx)
    R = base_rules(era); R0 = copy.deepcopy(R)
    m0 = run(R, era, band); L0 = loss(m0, tg); L = L0; cur_m = m0
    print(f'== {ctx} (♩{BPM[band]}) 처음 거리 {L0:.1f}', flush=True)
    steps = {k[0]: k[4] for k in KNOBS}
    changed = {}
    for rd in range(rounds):
        for path, kind, lo, hi, st0, dflt, *only in KNOBS:
            if only and band not in only[0]: continue # 그 빠르기에서만 듣는 손잡이
            v = getp(R, path, dflt); s = steps[path]
            cands = [v * (1 - s), v * (1 + s)] if kind == 'mul' and v > 0 else [v - s, v + s]
            cands = [min(hi, max(lo, c)) for c in cands if abs(min(hi, max(lo, c)) - v) > 1e-6]
            if not cands: continue
            trials = []
            for c in cands:
                r2 = copy.deepcopy(R); setp(r2, path, c); trials.append((c, r2))
            ms = run_many([t[1] for t in trials], era, band)
            res = [(t[0], t[1], m) for t, m in zip(trials, ms)]
            best = min(res, key=lambda x: loss(x[2], tg))
            lb = loss(best[2], tg)
            if lb < L - max(NOISE[0], NOISE[1] * L):
                R = best[1]; L = lb; cur_m = best[2]; changed[path] = round(best[0], 4)
                print(f'  {rd + 1}바퀴 {path}: {v:.3g} → {best[0]:.3g} · 거리 {L:.1f}', flush=True)
            else:
                steps[path] = s * 0.5
    worst = sorted(((abs(cur_m[k] - tg[k]) / SCALE[k], k) for k in SCALE if WEIGHT.get(k) and cur_m.get(k) is not None and tg.get(k) is not None), reverse=True)[:6]
    print(f'  → 거리 {L0:.1f} → {L:.1f} · 아직 먼 잣대: ' + ', '.join(f'{k} {cur_m[k]:.1f}↔{tg[k]:.1f}' for _, k in worst), flush=True)
    jam = {}
    for path in changed: setp(jam, path, getp(R, path, 0))
    if 'blue' in jam and isinstance(R.get('blue'), dict): jam['blue'] = copy.deepcopy(R['blue']) # 블루 노트는 묶음째 (rate만 두면 b3 · b5 · max …가 빠진다)
    h0, h1 = run_many([R0, merged(R0, jam)], era, band, seed0=100) # 안 쓴 씨앗으로 다시
    H0, H1 = loss(h0, tg), loss(h1, tg)
    print(f'  → 안 쓴 씨앗(101 ~ 108): {H0:.1f} → {H1:.1f}' + ('' if H1 < H0 else ' · 안 나아져서 비움'), flush=True)
    if H1 >= H0: jam = {}; H1 = H0; cur_m = h0
    return {'jam': jam, 'loss0': round(L0, 2), 'loss': round(L, 2), 'hold0': round(H0, 2), 'hold': round(H1, 2), 'app0': h0, 'app': h1 if jam else h0, 'target': tg}

def merged(R, jam):
    r = copy.deepcopy(R)
    for k, v in jam.items():
        r[k] = dict(r[k], **v) if isinstance(v, dict) and isinstance(r.get(k), dict) else copy.deepcopy(v) # study.js withCtx와 같게 (두 겹)
    return r

def check(ctxs):
    prof = json.loads(re.search(r'profiles = (\{.*\});', open(os.path.join(APP, 'js', 'profiles.js'), encoding='utf-8').read()).group(1))
    ks = json.loads(re.search(r'knobsets = (\{.*\});', open(os.path.join(APP, 'js', 'knobsets.js'), encoding='utf-8').read()).group(1))
    for c in ctxs:
        if c not in ks: print(f'{c}: 손잡이 없음'); continue
        feel, era, band = c.split('|'); tg = target(prof, c); R = base_rules(era)
        a, b = run_many([R, merged(R, ks[c]['jam'])], era, band, seed0=100)
        print(f'{c} (♩{BPM[band]}): 맞출 때 {ks[c]["loss0"]} → {ks[c]["loss"]} · 안 쓴 씨앗 {loss(a, tg):.1f} → {loss(b, tg):.1f}', flush=True)

def main():
    ctxs = [a for a in sys.argv[1:] if '|' in a] or [f'swing|{e}|{b}' for e in ('bebop', 'swing') for b in ('mid', 'slow', 'fast')]
    if 'check' in sys.argv[1:]: return check(ctxs)
    out = os.path.join(APP, 'js', 'knobsets.js')
    data = {}
    if os.path.exists(out):
        m = re.search(r'knobsets = (\{.*\});', open(out, encoding='utf-8').read())
        if m: data = json.loads(m.group(1))
    for c in ctxs:
        data[c] = calibrate(c)
        with open(out, 'w', encoding='utf-8') as f:
            f.write('/* 공부의 뼈대 ③ 손잡이 (12-16 밤, docs/study.md): 맥락(느낌|시대|빠르기)마다 목표 프로필(js/profiles.js)에 맞춰 tools/study/calibrate.py가 맞춘 잼 파트너의 손잡이.\n'
                    ' * study.js all(말투, 맥락)이 쌓인 공부 규칙 위에 덮는다 (바뀐 것만). 손으로 고치지 않는다 */\n'
                    '(function (root) { (root.TT = root.TT || {}).knobsets = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n')

if __name__ == '__main__':
    main()
