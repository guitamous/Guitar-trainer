"""레시피 공부: 지표 표 짓기 (docs/lines.md).
  python -I -X utf8 tools/lines/build.py [--db <wjazzd.db>] [--out "00 STUDY/lines.db"] [--limit N]
  python -I -X utf8 tools/lines/build.py --app "00 STUDY/app.json" --run app --out "00 STUDY/app.db"   (앱 연주: tools/lines/appdump.js가 만든 JSON)
Weimar 솔로마다 canon.py로 한 꼴을 만들고 ind.py에 등록된 지표를 차례로 계산해 SQLite에 쓴다 (00 STUDY/는 git에 안 올림).
표: solos · spans · beats · notes · phrases(seg native · aseg) · paragraphs · units(seg path · idea · cross) · indicators(지표 목록).
지표를 더하면 이 파일을 다시 돌린다 (몇 분). 집 컴퓨터도 git pull 뒤 같은 명령이면 같은 표가 나온다.
"""
import sys, os, sqlite3, time, json, collections, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wj, canon, ind, appload, midiload

LATE_BEAT = {'landing_rate'}   # 뼈대 낱말 뒤에
LATE_SOLO = {'breath_ratio'}   # 말 · 박 지표 뒤에
COLS_OF = {}                   # 지표 id → 만든 열 이름들 (indicators 표에 적는다)

UNIT_COLS = ['seg', 'unit_id', 'start_i', 'end_i', 'phrase_id', 'key', 'n_between', 'beats_between', 'iv_land', 'chg', 'land_a_rel', 'land_b_rel', 'rhythm_sig', 'lb_span',
             'prev_key', 'next_key', 'idx_in_phrase', 'last_in_phrase', 'idea_type', 'idea_sub', 'idea_glue', 'idea_backref', 'idea_mod', 'idea_void', 'cross_class', 'gt_move', 'left_job', 'reuse_gap', 'reuse_gap_s', 'recent10']


def compute(solo):
    """솔로 하나의 모든 지표 → {table: [row dict …]}"""
    cx = ind.prep(solo)
    N, B, SP = solo['notes'], solo['beats'], solo['spans']
    out = {'solo': {}, 'span': [dict() for _ in SP], 'beat': [dict() for _ in B], 'note': [dict() for _ in N], 'phrase': [], 'unit': []}
    cols = {'span': {}, 'beat': {}, 'note': {}}

    def put(level, res):
        for col, vals in res.items():
            cols[level][col] = vals
            rows = out[level]
            for r, v in zip(rows, vals):
                r[col] = v

    def run(R):
        res = R['fn'](solo, cx)
        lvl = R['level']
        if lvl != 'unit':
            COLS_OF.setdefault(R['id'], list(res.keys()))
        if lvl == 'solo':
            out['solo'].update(res)
        elif lvl in ('span', 'beat', 'note'):
            put(lvl, res)
            if lvl == 'beat':
                cx['beat_cols'] = cols['beat']
        elif lvl == 'unit':
            out['unit'] += res
    order = [R for R in ind.REG if R['level'] == 'solo' and R['id'] not in LATE_SOLO]
    order += [R for R in ind.REG if R['level'] == 'span']
    order += [R for R in ind.REG if R['level'] == 'beat' and R['id'] not in LATE_BEAT]
    order += [R for R in ind.REG if R['level'] == 'note']
    order += [R for R in ind.REG if R['level'] == 'beat' and R['id'] in LATE_BEAT]
    cx['beat_cols'] = cols['beat']
    for R in order:
        run(R)
    cx['slot3'] = cols['note']['slot3']
    # 말 단계: native(전문가 프레이즈)와 aseg(소리 쉼) 둘 다
    for seg, segs in (('native', solo['phrases']), ('aseg', solo['asegs'])):
        cx['seg'] = seg
        cx['prow'] = ind.phrase_rows(solo, cx, segs)
        rows = [{'seg': seg, 'phrase_id': k} for k in range(len(segs))]
        for R in ind.REG:
            if R['level'] != 'phrase':
                continue
            res = R['fn'](solo, cx)
            COLS_OF.setdefault(R['id'], list(res.keys()))
            for col, vals in res.items():
                for r, v in zip(rows, vals):
                    r[col] = v
        if seg == 'native':
            cx['gap_s_native'] = cx['gap_s']
            cx['para_native'] = cx['para']
        out['phrase'] += rows
    for R in ind.REG:
        if R['level'] == 'solo' and R['id'] in LATE_SOLO:
            run(R)
    for R in ind.REG:
        if R['level'] == 'unit':
            run(R)
    # 문단 표 (native)
    paras = collections.OrderedDict()
    for r in out['phrase']:
        if r['seg'] != 'native':
            continue
        p = paras.setdefault(r['para_id'], {'first_phrase': r['phrase_id'], 'last_phrase': r['phrase_id'], 'n_phrases': 0})
        p['last_phrase'] = r['phrase_id']
        p['n_phrases'] += 1
    prs = solo['phrases']
    out['para'] = []
    for pid, p in paras.items():
        a = prs[p['first_phrase']][0]
        e = prs[p['last_phrase']][1]
        end_s = max(N[i]['onset'] + N[i]['duration'] for i in range(a, e + 1))
        out['para'].append({'para_id': pid, 'first_phrase': p['first_phrase'], 'last_phrase': p['last_phrase'], 'n_phrases': p['n_phrases'],
                            'dur_s': end_s - N[a]['onset'], 'bars': len({N[i]['bar'] for i in range(a, e + 1)})})
    return out


def base_rows(solo, sid):
    N, B, SP = solo['notes'], solo['beats'], solo['spans']
    m = solo['meta']
    srow = {'solo_id': sid, 'run_id': solo['run_id'], 'src': solo['src'], 'melid': solo.get('melid'), 'song': solo.get('song'), 'seed': solo.get('seed'), 'n_notes': len(N), 'n_beats': len(B), 'n_phrases': len(solo['phrases']),
            'chorus_count': solo['chorus_count'], 'style': m.get('style'), 'avgtempo': m.get('avgtempo'), 'key_raw': solo.get('key_raw'), 'poly': m.get('poly')}
    sp = [{'solo_id': sid, 'span_id': s['id'], 'start_bi': s['start_bi'], 'end_bi': s['end_bi'], 'chord_raw': s['chord_raw'] or None,
           'sroot': (s['chord'] or {}).get('root') if s['chord'] and not s['chord'].get('nc') else None,
           'squal': (s['chord'] or {}).get('qual') if s['chord'] and not s['chord'].get('nc') else None, 'sfamily': s['family']} for s in SP]
    bt = [{'solo_id': sid, 'bi': b['i'], 'onset_s': b['onset'], 'bar': b['bar'], 'beat': b['beat'], 'bass_pitch': b['bass']} for b in B]
    nt = [{**{k: n[k] for k in ('app_kind', 'app_wd', 'app_strong', 'app_mode', 'app_role', 'app_phrase') if k in n}, 'solo_id': sid, 'i': n['idx'], 'eventid': n.get('eventid'), 'onset_s': n['onset'], 'dur_s': n['duration'], 'pitch': n['p'], 'bi': n['bi'], 'bar': n['bar'], 'beat': n['beat'],
           'period': n['period'], 'division': n['division'], 'tatum': n['tatum'], 'pos_nom': n['pos_nom'], 'pos_felt': n['pos_felt'], 't': n['t'], 'beatdur_s': n['beatdur_s'],
           'loud_med': n.get('loud_med'), 'loud_max': n.get('loud_max'), 'f0_mod': n.get('f0_mod'), 'f0_range': n.get('f0_range'),
           'phrase_id': n['phrase_id'], 'idea_id': n['idea_id'], 'aseg_id': n.get('aseg_id'), 'span_id': n['span_id']} for n in N]
    return srow, sp, bt, nt


class Writer:
    def __init__(self, path):
        if os.path.exists(path):
            os.remove(path)
        self.db = sqlite3.connect(path)
        self.cols = {}

    def ensure(self, table, keys, row):
        if table in self.cols:
            new = [k for k in row if k not in self.cols[table]]
            for k in new:
                self.db.execute(f'alter table {table} add column "{k}"')
                self.cols[table].append(k)
            return
        cols = list(row.keys())
        self.db.execute(f'create table {table} (' + ', '.join(f'"{c}"' for c in cols) + ')')
        self.cols[table] = cols

    def insert(self, table, rows, keys=()):
        if not rows:
            return
        allk = {}
        for r in rows:
            for k in r:
                allk[k] = 1
        self.ensure(table, keys, allk)
        cols = self.cols[table]
        q = f'insert into {table} (' + ', '.join(f'"{c}"' for c in cols) + ') values (' + ','.join('?' * len(cols)) + ')'
        self.db.executemany(q, [tuple(conv(r.get(c)) for c in cols) for r in rows])


def conv(v):
    if isinstance(v, bool):
        return int(v)
    if isinstance(v, (set, tuple, list, dict)):
        return json.dumps(v if not isinstance(v, set) else sorted(v), ensure_ascii=False)
    return v


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', default=wj.DB_DEFAULT)
    ap.add_argument('--out', default='00 STUDY/lines.db')
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--app', default=None)
    ap.add_argument('--run', default='app')
    ap.add_argument('--midi', default=None)
    ap.add_argument('--catalog', default=None)
    a = ap.parse_args()
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    W = Writer(a.out)
    if a.midi:  # 편곡 MIDI 솔로 트랙 (기타 쪽 확인용, solo_id = 2000000 + 차례)
        app_solos = midiload.load(a.midi, a.catalog, a.run)
        ids = list(range(len(app_solos)))
        get = lambda k, x: (app_solos[x], 2000000 + x)
    elif a.app:  # 앱 연주: 곡 · 씨앗마다 솔로 하나 (solo_id = 1000000 + 차례)
        app_solos = appload.load(a.app, a.run)
        ids = list(range(len(app_solos)))
        get = lambda k, x: (app_solos[x], 1000000 + x)
    else:
        src = wj.open_db(a.db)
        ids = wj.solo_ids(src)
        get = lambda k, x: (canon.canon_weimar(src, x), x)
    if a.limit:
        ids = ids[:a.limit]
    t0 = time.time()
    nn = 0
    for k, melid in enumerate(ids):
        solo, melid = get(k, melid)
        res = compute(solo)
        srow, sp, bt, nt = base_rows(solo, melid)
        srow.update({c: v for c, v in res['solo'].items()})
        W.insert('solos', [srow])
        W.insert('spans', [dict(b, **r) for b, r in zip(sp, res['span'])])
        W.insert('beats', [dict(b, **r) for b, r in zip(bt, res['beat'])])
        W.insert('notes', [dict(b, **r) for b, r in zip(nt, res['note'])])
        W.insert('phrases', [dict({'solo_id': melid}, **r) for r in res['phrase']])
        W.insert('paragraphs', [dict({'solo_id': melid}, **r) for r in res['para']])
        W.insert('units', [dict({'solo_id': melid, 'unit_id': j}, **{c: r.get(c) for c in UNIT_COLS if c in r}) for j, r in enumerate(res['unit'])])
        nn += len(nt)
        if (k + 1) % 50 == 0:
            print(f'{k + 1}/{len(ids)} 솔로 · 음 {nn} · {time.time() - t0:.0f}초', flush=True)
    db = W.db
    # 지표 목록
    db.execute('create table indicators (id text primary key, name_ko, grp, level, kind, tier, cols, definition, n_nonnull, n_distinct)')
    for R in ind.REG:
        db.execute('insert into indicators values (?,?,?,?,?,?,?,?,?,?)', (R['id'], R['name_ko'], R['group'], R['level'], R['kind'], R['tier'], ','.join(COLS_OF.get(R['id'], [])), R['desc'], None, None))
    db.execute('create index ix_notes on notes(solo_id, i)')
    db.execute('create index ix_notes_tok on notes(tok)')
    db.execute('create index ix_beats on beats(solo_id, bi)')
    db.execute('create index ix_spans on spans(solo_id, span_id)')
    db.execute('create index ix_phr on phrases(solo_id, seg, phrase_id)')
    db.execute('create index ix_units on units(seg, key)')
    # 한 판 보기: 음 + 박 + 코드 덩어리 + 말(native) + 솔로
    nb = [c for c in W.cols['beats'] if c not in ('solo_id', 'bi', 'span_id')]
    ns = [c for c in W.cols['spans'] if c not in ('solo_id', 'span_id')]
    npz = [c for c in W.cols['phrases'] if c not in ('solo_id', 'seg', 'phrase_id')]
    nso = [c for c in W.cols['solos'] if c not in ('solo_id',)]
    sel = ['n.*'] + [f'b."{c}" as "b_{c}"' for c in nb] + [f's."{c}" as "s_{c}"' for c in ns] + [f'p."{c}" as "p_{c}"' for c in npz] + [f'o."{c}" as "o_{c}"' for c in nso]
    db.execute('create view v_notes as select ' + ', '.join(sel) + ' from notes n join beats b on b.solo_id = n.solo_id and b.bi = n.bi '
               'join spans s on s.solo_id = n.solo_id and s.span_id = n.span_id left join phrases p on p.solo_id = n.solo_id and p.seg = \'native\' and p.phrase_id = n.phrase_id '
               'join solos o on o.solo_id = n.solo_id')
    db.commit()
    print(f'끝: 솔로 {len(ids)} · 음 {nn} · {time.time() - t0:.0f}초 → {a.out}')


if __name__ == '__main__':
    main()
