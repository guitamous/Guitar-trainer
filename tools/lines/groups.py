"""솔로 묶음 (12-17 저녁, docs/lines.md '묶음'): 코드톤 몫으로 코드에 달라붙는(inside) · 가운데(middle) · 안 달라붙는(outside) 연주를 나눈다.
사용자 (12-17): "코드톤을 비율로 해서 재료마다? 조합마다? 얼마나쓰는지 해서 코드랑 달라붙는연주와 안달라붙는 연주를 나눌까? / 일단은 달라붙는 연주로 기초를 잡아야 맞는지 틀린지 좀 들을것같기도?"
- 솔로마다(재료마다) 코드톤 몫 = 코드톤 음 / 코드가 있는 음 (재는 자 tone_class). 말투는 연주자 · 솔로에 붙어 있어서 조각(조합)마다 고르지 않는다.
- free 시대는 뺀다 · 음 100개 넘는 솔로만 · inside = 위 3분의 1 · outside = 아래 3분의 1 · all = 나누지 않음 (free만 뺀 예전 그대로)
"""
import sqlite3

GROUPS = ('inside', 'middle', 'outside', 'all')


def ct_shares(db):
    c = db if hasattr(db, 'execute') else sqlite3.connect('file:' + db + '?mode=ro', uri=True)
    ok = {s for s, era in c.execute('select solo_id, era from solos') if era != 'free'}
    acc = {}
    for sid, ct, n in c.execute("select solo_id, sum(tone_class = 'CT'), count(tone_class) from notes group by solo_id"):
        if sid in ok and n and n >= 100:
            acc[sid] = ct / n
    return acc


def solos_of(db, group='all'):
    """묶음의 솔로 번호 모음 (all이면 None = 거르지 않음)과 경계 (아래 · 위 3분의 1 코드톤 몫)"""
    if group == 'all':
        return None, None
    sh = ct_shares(db)
    xs = sorted(sh.values())
    lo, hi = xs[len(xs) // 3], xs[2 * len(xs) // 3]
    if group == 'inside':
        return {s for s, v in sh.items() if v >= hi}, (lo, hi)
    if group == 'outside':
        return {s for s, v in sh.items() if v <= lo}, (lo, hi)
    return {s for s, v in sh.items() if lo < v < hi}, (lo, hi)
