"""레시피 공부: 지금 잼 파트너(app.db) ↔ 실제(lines.db)를 같은 지표로 견준다 (docs/lines.md).
  python -I -X utf8 tools/lines/compare.py [--app "00 STUDY/app.db"] [--real "00 STUDY/lines.db"] [--top 30]
- 견줄 실제: 앱 솔로마다 같은 빠르기 띠(band5) · 블루스인가가 같은 · 느낌 SWING · 시대 bebop · mainstream · modern 솔로.
- 실제 분포는 연주자마다 고르게 (그 칸에서 사건이 30개 넘는 연주자의 분포를 평균). 앱은 칸마다 모은 것.
- 갈래 열은 TVD(두 분포의 차이 합의 절반, 0 ~ 1), 숫자 열은 가운데 값 · 10 · 90%.
"""
import sys, os, sqlite3, argparse, collections, statistics as st

CAT = {
    'notes': ['word', 'tok', 'wsub', 'slot', 'slot3', 'beat_pos', 'tone_class', 'chord_rel', 'approach', 'land_rel', 'iv_prev_b', 'reg_zone', 'prev_move', 'move_next', 'len_class',
              'sync', 'rest_after', 'rest_ioi', 'ph_pos', 'btc_b', 'since_b', 'art_class'],
    'phrases': ['start_pos', 'start_slot3', 'pickup', 'start_vs_change', 'start_phase4', 'end_pos', 'end_slot', 'end_rel', 'end_tc', 'end_job', 'end_vs_change', 'end_phase4',
                'arc_drift', 'arc_peak_q', 'zone_start', 'zone_end', 'short', 'long_breath_before', 'long_breath_onset', 'para_role', 'has_intra', 'fret_box0'],
    'beats': ['beat_class', 'beat_cell', 'sub_group', 'change_arrival', 'anticipated_pc', 'land_beat', 'in_breath', 'win_level', 'win_change'],
    'units': ['key'],
    'spans': ['has3', 'has7', 'has37'],
}
NUM = {
    'notes': ['dur_beats', 'ioi_b', 'iv_prev', 'run_len', 'ph_elapsed_b'],
    'phrases': ['n_notes', 'len_s', 'len_b', 'gap_before_s', 'gap_before_b', 'onset_gap_before_b', 'gap_rel', 'onset_gap_s', 'range_st', 'start_jump', 'para_len', 'intra_rests', 'start_run', 'fret_span', 'fret_shifts'],
    'beats': ['dens_w2', 'nps2s', 'bar_range', 'bar2_range', 'win_dens', 'win_pitch_move', 'rest_elapsed_b'],
    'spans': ['span_notes'],
    'units': ['reuse_gap', 'reuse_gap_s', 'recent10'],
}


def strata_app(app):
    out = {}
    for sid, band, ton in app.execute('select solo_id, tempo_band5, tonality_type from solos'):
        out[sid] = (band, ton == 'BLUES')
    return out


def strata_real(real, keep=None):
    """keep: 묶음(groups.py)의 솔로 번호 모음. 묶음으로 견줄 때는 시대를 거르지 않는다 (묶음이 말투를 정한다: 달라붙는 쪽은 스윙 시대 연주자가 많다)"""
    out = {}
    for sid, band, ton, feel, era, perf in real.execute('select solo_id, tempo_band5, tonality_type, feel, era, performer from solos'):
        if feel != 'SWING' or (era not in ('bebop', 'mainstream', 'modern') if keep is None else (era == 'free' or sid not in keep)):
            continue
        out[sid] = ((band, ton == 'BLUES'), perf)
    return out


def rows(db, table, col, where=''):
    extra = ' and seg = \'native\'' if table == 'phrases' else (' and seg = \'path\'' if table == 'units' else '')
    q = f'select solo_id, "{col}" from {table} where "{col}" is not null{extra} {where}'
    try:
        return db.execute(q).fetchall()
    except sqlite3.OperationalError:
        return []


def dist(vals):
    c = collections.Counter(vals)
    n = sum(c.values())
    return {k: v / n for k, v in c.items()} if n else {}


def tvd(p, q):
    ks = set(p) | set(q)
    return 0.5 * sum(abs(p.get(k, 0) - q.get(k, 0)) for k in ks)


def compare_cat(app, real, sa, sr, table, col, min_ev=30):
    A = collections.defaultdict(list)
    for sid, v in rows(app, table, col):
        if sid in sa:
            A[sa[sid]].append(v)
    R = collections.defaultdict(lambda: collections.defaultdict(list))
    for sid, v in rows(real, table, col):
        if sid in sr:
            stv, perf = sr[sid]
            R[stv][perf].append(v)
    tot, acc, gaps = 0, 0.0, collections.Counter()
    pa_all, pr_all = collections.Counter(), collections.Counter()
    for stv, av in A.items():
        perfs = [dist(vs) for p, vs in R.get(stv, {}).items() if len(vs) >= min_ev]
        if len(perfs) < 3 or not av:
            continue
        ref = collections.Counter()
        for d in perfs:
            for k, v in d.items():
                ref[k] += v / len(perfs)
        pa = dist(av)
        w = len(av)
        acc += tvd(pa, ref) * w
        tot += w
        for k in set(pa) | set(ref):
            pa_all[k] += pa.get(k, 0) * w
            pr_all[k] += ref.get(k, 0) * w
    if not tot:
        return None
    diffs = sorted(((pa_all[k] / tot - pr_all[k] / tot, k) for k in set(pa_all) | set(pr_all)), key=lambda x: -abs(x[0]))
    return {'tvd': acc / tot, 'n_app': tot, 'top': [(k, 100 * pa_all[k] / tot, 100 * pr_all[k] / tot) for d, k in diffs[:4]]}


def compare_num(app, real, sa, sr, table, col):
    A = collections.defaultdict(list)
    for sid, v in rows(app, table, col):
        if sid in sa and isinstance(v, (int, float)):
            A[sa[sid]].append(v)
    R = collections.defaultdict(lambda: collections.defaultdict(list))
    for sid, v in rows(real, table, col):
        if sid in sr and isinstance(v, (int, float)):
            stv, perf = sr[sid]
            R[stv][perf].append(v)
    am, rm, w = [], [], []
    for stv, av in A.items():
        perfs = [vs for p, vs in R.get(stv, {}).items() if len(vs) >= 15]
        if len(perfs) < 3 or len(av) < 15:
            continue
        am.append(st.median(av)); rm.append(st.median([st.median(vs) for vs in perfs])); w.append(len(av))
    if not w:
        return None
    a = sum(x * y for x, y in zip(am, w)) / sum(w)
    r = sum(x * y for x, y in zip(rm, w)) / sum(w)
    return {'app_med': a, 'real_med': r, 'ratio': (a / r) if r else None, 'n_app': sum(w)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--app', default='00 STUDY/app.db')
    ap.add_argument('--real', default='00 STUDY/lines.db')
    ap.add_argument('--top', type=int, default=40)
    ap.add_argument('--group', default='all', help='견줄 실제 묶음 (groups.py: inside · middle · outside · all)')
    a = ap.parse_args()
    app = sqlite3.connect('file:' + a.app + '?mode=ro', uri=True)
    real = sqlite3.connect('file:' + a.real + '?mode=ro', uri=True)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from groups import solos_of
    keep, _ = solos_of(real, a.group)
    sa, sr = strata_app(app), strata_real(real, keep)
    print(f'앱 솔로 {len(sa)} · 견준 실제 솔로 {len(sr)} (SWING · {"bebop 이후" if keep is None else "묶음 " + a.group}, 앱 곡과 같은 빠르기 띠 · 블루스 여부)\n')
    res = []
    for t, cols in CAT.items():
        for c in cols:
            r = compare_cat(app, real, sa, sr, t, c)
            if r:
                res.append((r['tvd'], t, c, r))
    res.sort(key=lambda x: -x[0])
    print('## 갈래 지표: 차이 큰 차례 (TVD)\n')
    print('| 지표 | 표 | TVD | 가장 다른 값 (앱 % ↔ 실제 %) |')
    print('|---|---|---|---|')
    for d, t, c, r in res[:a.top]:
        top = ' · '.join(f'{k} {x:.0f} ↔ {y:.0f}' for k, x, y in r['top'])
        print(f'| `{c}` | {t} | {d:.2f} | {top} |')
    # 곡 차이를 덜어 낸 비교: 말의 시작 · 끝이 그 코드의 일(chord_job) 박 100개당 몇 번 (곡마다 코드 비율이 달라서 몫 대신 빈도로)
    print('\n## 코드의 일마다 말 시작 · 끝 빈도 (그 일의 박 100개당, 곡 차이를 덜어 냄)\n')
    print('| 코드의 일 | 앱 시작 | 실제 시작 | 앱 끝 | 실제 끝 |')
    print('|---|---|---|---|---|')

    def per_job(db, keep):
        beats = collections.Counter()
        for sid, job, n in db.execute('select b.solo_id, s.chord_job, count(*) from beats b join spans s on s.solo_id = b.solo_id and s.span_id = b.span_id group by 1, 2'):
            if sid in keep:
                beats[job] += n
        st_, en = collections.Counter(), collections.Counter()
        q = ("select p.solo_id, s1.chord_job, s2.chord_job from phrases p join notes n1 on n1.solo_id = p.solo_id and n1.i = p.start_i "
             "join notes n2 on n2.solo_id = p.solo_id and n2.i = p.end_i join spans s1 on s1.solo_id = p.solo_id and s1.span_id = n1.span_id "
             "join spans s2 on s2.solo_id = p.solo_id and s2.span_id = n2.span_id where p.seg = 'native'")
        for sid, j1, j2 in db.execute(q):
            if sid in keep:
                st_[j1] += 1; en[j2] += 1
        return beats, st_, en
    ab, ast, aen = per_job(app, set(sa))
    rb, rst, ren = per_job(real, set(sr))
    for job in sorted(ab, key=lambda j: -ab[j]):
        if ab[job] < 200 or rb.get(job, 0) < 500:
            continue
        print(f'| {job} | {100 * ast[job] / ab[job]:.1f} | {100 * rst[job] / rb[job]:.1f} | {100 * aen[job] / ab[job]:.1f} | {100 * ren[job] / rb[job]:.1f} |')
    print('\n## 숫자 지표: 가운데 값 (앱 ↔ 실제, 실제는 연주자마다 가운데의 가운데)\n')
    print('| 지표 | 표 | 앱 | 실제 | 앱 / 실제 |')
    print('|---|---|---|---|---|')
    out = []
    for t, cols in NUM.items():
        for c in cols:
            r = compare_num(app, real, sa, sr, t, c)
            if r:
                out.append((abs((r['ratio'] or 1) - 1), t, c, r))
    out.sort(key=lambda x: -x[0])
    for d, t, c, r in out:
        print(f"| `{c}` | {t} | {r['app_med']:.2f} | {r['real_med']:.2f} | {(r['ratio'] or 0):.2f} |")


if __name__ == '__main__':
    main()
