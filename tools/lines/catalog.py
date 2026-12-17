"""레시피 공부: 지표 목록 문서 뽑기 (docs/lines-indicators.md).
  python -I -X utf8 tools/lines/catalog.py [--db "00 STUDY/lines.db"] > docs/lines-indicators.md
지표 정의는 ind.py 함수의 설명글(docstring)이 원본. 이 도구는 그것과 lines.db에서 센 값(채워진 몫 · 가짓수 · 흔한 값)을 한 표로 적는다.
"""
import sys, os, sqlite3, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ind

TBL = {'solo': 'solos', 'span': 'spans', 'beat': 'beats', 'note': 'notes', 'phrase': 'phrases', 'unit': 'units'}
GROUPS = ['화성 흐름', '키 안에서', '곡', '리듬 · 박', '앞뒤 · 호흡', '모양 · 음역', '뼈대', '표현', '메타']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--db', default='00 STUDY/lines.db')
    a = ap.parse_args()
    db = sqlite3.connect('file:' + a.db + '?mode=ro', uri=True)
    cols = {r[0]: (r[1] or '').split(',') for r in db.execute('select id, cols from indicators')}
    tcols = {t: [r[1] for r in db.execute(f'pragma table_info({t})')] for t in TBL.values()}
    total = {t: db.execute(f'select count(*) from {t}').fetchone()[0] for t in TBL.values()}
    print('# 레시피 공부: 지표 목록\n')
    print('`tools/lines/catalog.py`가 `00 STUDY/lines.db`와 `tools/lines/ind.py`에서 뽑아요 (손으로 고치지 않아요). 지표를 더하면 `build.py` → 이 도구를 다시 돌려요. 기획은 [lines.md](lines.md).\n')
    print('- 종류: **상황** = 잼 파트너가 고르기 전에 볼 수 있는 것 · **모양** = 친 것의 생김새 · **메타** = 곡 · 연주자 정보 (얼마나 널리 쓰나를 세는 데).')
    print('- 단계: solo(솔로) · span(코드 덩어리) · beat(박) · note(음) · phrase(말: native 전문가 프레이즈 · aseg 소리 쉼 단위) · unit(조각: path 착지 사이 길 · idea 전문가 생각 단위 · cross 코드 바뀜 건너기).')
    print(f"- 표 크기: 솔로 {total['solos']} · 코드 덩어리 {total['spans']} · 박 {total['beats']} · 음 {total['notes']} · 말 {total['phrases']} (native + aseg) · 조각 {total['units']}.\n")
    by = {}
    for R in ind.REG:
        by.setdefault(R['group'], []).append(R)
    for g in GROUPS + [x for x in by if x not in GROUPS]:
        if g not in by:
            continue
        print(f'## {g}\n')
        print('| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |')
        print('|---|---|---|---|---|')
        for R in by[g]:
            t = TBL[R['level']]
            cs = [c for c in cols.get(R['id'], []) if c and c in tcols[t]]
            info = []
            for c in cs[:3]:
                nn = db.execute(f'select count("{c}") from {t}').fetchone()[0]
                top = db.execute(f'select "{c}", count(*) from {t} where "{c}" is not null group by "{c}" order by 2 desc limit 3').fetchall()
                nd = db.execute(f'select count(distinct "{c}") from {t}').fetchone()[0]
                if nd > 30:
                    v = db.execute(f'select avg("{c}") from {t}').fetchone()[0]
                    tops = f'평균 {v:.2f}' if isinstance(v, float) else f'{nd}가지'
                else:
                    tops = ' · '.join(f'{x} {100 * y / max(1, nn):.0f}%' for x, y in top)
                info.append(f'`{c}` {100 * nn / max(1, total[t]):.0f}% ({tops})')
            if R['level'] == 'unit':
                seg = {'landing_path': 'path', 'idea_unit': 'idea', 'change_crossing': 'cross'}.get(R['id'])
                n = db.execute('select count(*), count(distinct key) from units where seg = ?', (seg,)).fetchone()
                info.append(f'{n[0]}개 · {n[1]}가지')
            desc = R['desc'].replace('|', '/')
            print(f"| **{R['name_ko']}** `{R['id']}` | {R['level']} · {R['kind']} | {', '.join(f'`{c}`' for c in cs) or '-'} | {'<br>'.join(info)} | {desc} |")
        print()


if __name__ == '__main__':
    main()
