"""솔로 묶음 (12-17 저녁, docs/lines.md '묶음'): 코드톤 몫으로 코드에 달라붙는(inside) · 가운데(middle) · 안 달라붙는(outside) 연주를 나눈다.
사용자 (12-17): "코드톤을 비율로 해서 재료마다? 조합마다? 얼마나쓰는지 해서 코드랑 달라붙는연주와 안달라붙는 연주를 나눌까? / 일단은 달라붙는 연주로 기초를 잡아야 맞는지 틀린지 좀 들을것같기도?"
- 솔로마다(재료마다) 코드톤 몫 = 코드톤 음 / 코드가 있는 음 (재는 자 tone_class). 말투는 연주자 · 솔로에 붙어 있어서 조각(조합)마다 고르지 않는다.
- free 시대는 뺀다 · 음 100개 넘는 솔로만 · inside = 위 3분의 1 · outside = 아래 3분의 1 · all = 나누지 않음 (free만 뺀 예전 그대로)
- 갈래 묶음 (12-17 밤): swingcool = 스윙 · 쿨 (120솔로 · 23명), bebopfam = 비밥 · 하드밥 · 포스트밥 · 퓨전 (299솔로, Weimar의 66%).
  사용자: "이제보니까 비밥이 소스가 많은게 문제다. 일단 우리는 비밥을 배제하고 짜야할것같아 / 너무나대" · "스윙에서의 반음 정도는 경과음으로 얼렁얼렁 지나가잖아 근데 비밥은 엄청난 노트로 우주를 열심히 왔다갔다하는것같애 … 진짜 뼈대부터 잘 잡아보자"
  (비밥 갈래는 박마다 1.46 ~ 1.97음 · 16분 박 25 ~ 52% ↔ 스윙 · 쿨 1.28 ~ 1.29음 · 14 ~ 21%)
"""
import sqlite3

GROUPS = ('swingcool', 'bebopfam', 'inside', 'middle', 'outside', 'all')
STYLES = {'swingcool': ('SWING', 'COOL'), 'bebopfam': ('BEBOP', 'HARDBOP', 'POSTBOP', 'FUSION')}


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
    if group in STYLES:
        c = db if hasattr(db, 'execute') else sqlite3.connect('file:' + db + '?mode=ro', uri=True)
        return {s for s, style, era in c.execute('select solo_id, style, era from solos') if style in STYLES[group] and era != 'free'}, None
    sh = ct_shares(db)
    xs = sorted(sh.values())
    lo, hi = xs[len(xs) // 3], xs[2 * len(xs) // 3]
    if group == 'inside':
        return {s for s, v in sh.items() if v >= hi}, (lo, hi)
    if group == 'outside':
        return {s for s, v in sh.items() if v <= lo}, (lo, hi)
    return {s for s, v in sh.items() if lo < v < hi}, (lo, hi)
