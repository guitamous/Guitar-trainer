"""리듬 흐름 공부 (12-17 밤, docs/lines.md '흐름'): 솔로가 언제 빽빽해지고 성겨지나 — 곡의 자리 · 바퀴 · 솔로 안 자리 · 드럼(편곡 MIDI).
  python -I -X utf8 tools/lines/flow.py weimar [--db "00 STUDY/lines.db"]
  python -I -X utf8 tools/lines/flow.py drums "<MIDI 폴더>" <catalog.json>
  python -I -X utf8 tools/lines/flow.py js ["<MIDI 폴더>" <catalog.json>]   # 친구 엔진이 읽는 흐름 표 → js/flowdata.js (손으로 고치지 않음, MIDI가 없으면 드럼 칸 없이)
사용자 (12-17): "제일 공부해야할 부분은 가이드톤 단일만 치더라도 리듬이 드럼이나 전체적인 흐름에 맞게 언제빨라지고 느려지고 그런게 분석되어야 하는데"
- 빽빽함 = 박마다 음 수를 그 솔로의 평균으로 나눈 값 (빠르기 · 연주자 차이를 덜어 냄). 쉼 = 말 밖(숨) 박의 몫. 연주자마다 고르게 (솔로마다 낸 값의 가운데).
- 드럼: 편곡 MIDI(사람이 친 · 스윙 · 드럼 있는 곡)의 솔로 트랙에서 마디마다 솔로 음 수(곡 평균으로 나눔)를 드럼 필인 마디(탐 둘 넘게 · 스네어 여섯 넘게) · 크래시 마디 앞뒤로 센다.
"""
import sys, os, json, sqlite3, collections, statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))


def weimar_rows(db, keep=None):
    c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
    solos = {s: {'band': b, 'cc': cc, 'form': form, 'bars': fb} for s, b, cc, feel, era, form, fb in
             c.execute('select solo_id, tempo_band5, chorus_count, feel, era, form_type, form_bars from solos') if feel == 'SWING' and era != 'free' and (keep is None or s in keep)}
    by = collections.defaultdict(list)
    for r in c.execute('select solo_id, bi, bar, beat, beat_onsets, in_breath, chorus_id, bar_in_chorus, phase4, phase8 from beats where bar >= 0'):
        if r[0] in solos:
            by[r[0]].append({'bi': r[1], 'bar': r[2], 'beat': r[3], 'n': r[4] or 0, 'rest': r[5] or 0, 'chorus': r[6], 'bic': r[7], 'p4': r[8], 'p8': r[9]})
    return solos, by


def rel_table(solos, by, key, what='n'):
    """솔로마다 key별 평균(빽빽함은 솔로 평균으로 나눔) → 솔로들의 가운데"""
    acc = collections.defaultdict(list)
    for sid, R in by.items():
        m = st.mean(x['n'] for x in R) or 1
        g = collections.defaultdict(list)
        for x in R:
            k = key(x, R, solos[sid])
            if k is None:
                continue
            g[k].append(x['n'] / m if what == 'n' else x['rest'])
        for k, v in g.items():
            if len(v) >= 4:
                acc[k].append(st.mean(v))
    return {k: (round(st.median(v), 2), len(v)) for k, v in sorted(acc.items(), key=lambda kv: (str(type(kv[0])), kv[0]))}


def weimar(db, keep=None):
    solos, by = weimar_rows(db, keep)
    out = {}
    print(f'솔로 {len(by)}')
    out['phase8_dens'] = rel_table(solos, by, lambda x, R, s: x['p8'])
    out['phase8_rest'] = rel_table(solos, by, lambda x, R, s: x['p8'], 'rest')
    out['phase4_dens'] = rel_table(solos, by, lambda x, R, s: x['p4'])

    def chorus_pos(x, R, s):
        cs = sorted({y['chorus'] for y in R if y['chorus'] is not None and y['chorus'] >= 1})
        if len(cs) < 2 or x['chorus'] is None or x['chorus'] < 1:
            return None
        k = cs.index(x['chorus'])
        return 'first' if k == 0 else 'last' if k == len(cs) - 1 else 'middle'
    out['chorus_dens'] = rel_table(solos, by, chorus_pos)
    out['chorus_rest'] = rel_table(solos, by, chorus_pos, 'rest')

    def solo_q(x, R, s):
        b0, b1 = R[0]['bar'], R[-1]['bar']
        return min(4, int(5 * (x['bar'] - b0) / max(1, b1 - b0 + 1)))
    out['solo_quint_dens'] = rel_table(solos, by, solo_q)

    def bar_of_chorus(x, R, s):
        if x['bic'] is None or s['bars'] not in (12, 32):
            return None
        return f"{s['bars']}:{x['bic']:02d}"
    out['bar_of_chorus_dens'] = rel_table(solos, by, bar_of_chorus)

    def opening(x, R, s):
        b0 = R[0]['bar']
        d = x['bar'] - b0
        return 'bar1-2' if d < 2 else 'bar3-4' if d < 4 else None
    out['opening_dens'] = rel_table(solos, by, opening)
    for k, v in out.items():
        print(f'\n## {k}')
        print('  ' + ' · '.join(f'{kk}: {vv[0]}' for kk, vv in v.items()))
    return out


KIND = {38: 'snare', 40: 'snare', 37: 'snare', 41: 'tom', 43: 'tom', 45: 'tom', 47: 'tom', 48: 'tom', 50: 'tom', 49: 'crash', 57: 'crash', 52: 'crash', 55: 'crash'}


def drums(folder, catalog):
    sys.path.insert(0, os.path.join(HERE, '..', 'study'))
    from roles import roles
    cat = json.load(open(catalog, encoding='utf-8'))
    rel = collections.defaultdict(list)
    corr = []
    songs = 0
    for s in cat:
        if not s.get('solo') or not s.get('drums') or (s.get('ts') or '4/4') != '4/4' or s.get('style') not in ('swing', 'swing-fast', 'ballad'):
            continue
        try:
            r = roles(os.path.join(folder, s['f']))
        except Exception:
            continue
        BAR = r['BAR']
        names = set(x.strip() for x in s['solo'])
        trk = [i for i in r['all'] if i['name'].strip() in names]
        if not trk:
            continue
        solo = max(trk, key=lambda i: i['n'])
        if solo['n'] < 60:
            continue
        sbar = collections.Counter(x['t'] // BAR for x in solo['notes'])
        if not sbar:
            continue
        b0, b1 = min(sbar), max(sbar)
        dk = collections.defaultdict(collections.Counter)
        dn = collections.Counter()
        for x in r['drums']:
            b = x['t'] // BAR
            dn[b] += 1
            k = KIND.get(x['p'])
            if k == 'crash' and x['t'] % BAR < BAR // 16:
                dk[b]['crash1'] += 1
            elif k:
                dk[b][k] += 1
        fill = {b for b in range(b0, b1 + 1) if dk[b]['tom'] >= 2 or dk[b]['snare'] >= 6}
        crash = {b for b in range(b0, b1 + 1) if dk[b]['crash1']}
        if not fill and not crash:
            continue
        songs += 1
        m = st.mean(sbar[b] for b in range(b0, b1 + 1)) or 1
        for b in range(b0 + 1, b1):
            v = sbar[b] / m
            tag = 'fill' if b in fill else 'before fill' if b + 1 in fill else 'crash (after fill)' if b in crash and b - 1 in fill else 'crash' if b in crash else 'after crash' if b - 1 in crash else 'other'
            rel[tag].append(v)
        xs = [dn[b] for b in range(b0, b1 + 1)]
        ys = [sbar[b] for b in range(b0, b1 + 1)]
        if len(xs) > 8 and st.pstdev(xs) > 0 and st.pstdev(ys) > 0:
            mx, my = st.mean(xs), st.mean(ys)
            corr.append(sum((a - mx) * (b - my) for a, b in zip(xs, ys)) / (len(xs) * st.pstdev(xs) * st.pstdev(ys)))
    print(f'곡 {songs}')
    out = {k: (round(st.mean(v), 2), len(v)) for k, v in sorted(rel.items())}
    for k, v in out.items():
        print(f'  {k}: {v[0]} (마디 {v[1]})')
    if corr:
        print(f'  드럼 타수 ↔ 솔로 음 수 (곡 안 마디끼리) 상관 가운데 {st.median(corr):.2f} · 곡 {len(corr)}')
    return out


def jump_table(db):
    """새 말 첫 음 ← 앞 말 끝 음 (반음, 크기 칸마다 몫 · 위로 몫), 연주자마다 고르게"""
    c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
    ok = {s: p for s, p, feel, era in c.execute('select solo_id, performer, feel, era from solos') if feel == 'SWING' and era != 'free'}
    by = collections.defaultdict(collections.Counter)
    up = collections.defaultdict(lambda: [0, 0])
    edges = [(0, 0), (1, 2), (3, 4), (5, 7), (8, 12), (13, 16)]
    for sid, j in c.execute("select solo_id, start_jump from phrases where seg='native' and start_jump is not null"):
        if sid not in ok:
            continue
        a = abs(j)
        k = next(i for i, (lo, hi) in enumerate(edges) if a <= hi or i == len(edges) - 1)
        by[ok[sid]][k] += 1
        if j:
            up[ok[sid]][0] += j > 0; up[ok[sid]][1] += 1
    acc = collections.Counter(); n = 0
    for p, cn in by.items():
        t = sum(cn.values())
        if t < 10:
            continue
        n += 1
        for k, v in cn.items():
            acc[k] += v / t
    tot = sum(acc.values())
    ups = [v[0] / v[1] for v in up.values() if v[1] >= 10]
    return [[lo, hi, round(acc[i] / tot, 3)] for i, (lo, hi) in enumerate(edges)], round(st.median(ups), 3)


def make_js(db, folder=None, catalog=None, group='swingcool'):
    sys.path.insert(0, HERE)
    from groups import solos_of
    keep, _ = solos_of(db, group)
    W = weimar(db, keep)
    Wall = weimar(db) if keep is not None else W
    seq = lambda tab, n: [tab[k][0] if k in tab else 1.0 for k in range(n)]
    b12 = {int(k.split(':')[1]): v for k, v in W['bar_of_chorus_dens'].items() if k.startswith('12:') and int(k.split(':')[1]) < 12 and v[1] >= 15}
    if len(b12) < 12:  # 묶음에 블루스 솔로가 모자라면 블루스 12마디만 전체에서
        b12 = {int(k.split(':')[1]): v for k, v in Wall['bar_of_chorus_dens'].items() if k.startswith('12:') and int(k.split(':')[1]) < 12}
    jt, upj = jump_table(db)
    out = {'phase8': seq(W['phase8_dens'], 8), 'phase8Rest': seq(W['phase8_rest'], 8), 'blues12': seq(b12, 12),
           'opening': [W['opening_dens']['bar1-2'][0], W['opening_dens']['bar3-4'][0]], 'jump': jt, 'jumpUp': upj, 'group': group, 'solos': len(keep) if keep is not None else None}
    if folder and catalog:
        D = drums(folder, catalog)
        out['fill'] = D['fill'][0]
        out['crashAfterFill'] = D['crash (after fill)'][0]
    js = ('/* 리듬 흐름 · 말 사이 자리 옮김 표: tools/lines/flow.py js가 실제 연주(Weimar, 00 STUDY/lines.db)와 편곡 MIDI 드럼에서 뽑는다 (손으로 고치지 않음).\n'
          ' * phase8 = 8마디 안 마디마다 빽빽함 (솔로 평균 = 1) · phase8Rest = 숨 박 몫 · blues12 = 블루스 12마디 · opening = 솔로 첫 1 ~ 2 · 3 ~ 4마디 · fill = 드럼 필인 마디 · crashAfterFill = 필인 뒤 크래시 마디 ·\n'
          ' * jump = 새 말 첫 음이 앞 말 끝 음에서 옮겨 가는 반음 [아래, 위, 몫] · jumpUp = 위로 옮기는 몫 · group = 흐름을 뽑은 묶음 (12-17 밤부터 스윙 · 쿨) */\n'
          '(function (root) {\n  root.TT = root.TT || {};\n  root.TT.flowData = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
    open(os.path.join(HERE, '..', '..', 'js', 'flowdata.js'), 'w', encoding='utf-8', newline='\r\n').write(js)
    print('js/flowdata.js', out)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'weimar'
    if cmd == 'weimar':
        weimar(sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == '--db' else '00 STUDY/lines.db')
    elif cmd == 'drums':
        drums(sys.argv[2], sys.argv[3])
    elif cmd == 'js':
        make_js('00 STUDY/lines.db', *(sys.argv[2:4] if len(sys.argv) >= 4 else (None, None)))
