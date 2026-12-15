"""스탠더드의 테마(멜로디)를 MIDI에서 뽑아 이 컴퓨터에만 두는 파일로 (12-15 밤, docs/study.md '테마')

  python3 -I tools/study/themes.py            → data/private/themes.js (저장소에 안 올림: .gitignore)
  python3 -I tools/study/themes.py --show     → 마디마다 뽑은 음을 보여 주기만

  - 멜로디에는 저작권이 있어요. 그래서 뽑은 음은 저장소 · 공유 링크 · data/songs.js에 들어가지 않고 이 파일에만 있어요.
    파일이 없는 컴퓨터(회사 · 폰)에서는 테마 없이 예전처럼 쳐요.
  - 곡마다: 어느 MIDI의 어느 트랙인지 · 차트 1마디가 MIDI의 몇 마디인지 · 차트 키로 몇 반음 옮기는지 (차트는 js/presets.js의 스탠더드).
    자리 · 조옮김은 베이스 근음이 차트와 맞는 것으로 찾았어요 (docs/study.md).
  - 틱은 잼 파트너와 같이 한 박 12틱. 스윙 곡은 3연음 뒤 8분(2/3박)을 8분 엇박(1/2박)으로 (스윙은 잼 파트너가 친다). 3연음이 셋 다 있는 박은 3연음 그대로.
  - 차트 1마디 앞 두 박 안의 음(못갖춘마디)은 곡 끝에 붙여요: 다음 바퀴로 들어가는 음이라서.
"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from roles import roles

SRC = os.path.join(APP, '00 INPUT', '261215 jazz midi')
OUT = os.path.join(APP, 'data', 'private', 'themes.js')
TPB = 12
BAR = 48
# 곡마다: midi · track(트랙 이름) · bar(차트 1마디 = MIDI 몇 마디, 1부터) · shift(차트 키로 반음) · bars(차트 마디 수) · grid(swing · straight · triplet)
#  voice: 한 자리에 음이 여럿이면 low(옥타브로 겹친 트랙의 아래 음) · top(위 음, 기본) · lo: 이보다 낮은 음은 반주로 보고 뺀다
#  cut: 뺄 마디(차트 마디, 1부터): 멜로디가 아니라 편곡의 꾸밈인 곳 (Fly Me 32마디의 색소폰 런 · Ipanema 40마디의 다음 코러스 당김)
SONGS = {
    'fly-me': dict(midi='fly_me_to_the_moon-Frank-Sinatra-kar_mm.mid', track='Soprano Sax', bar=7, shift=-3, bars=32, grid='swing', cut=[32]),
    'all-the-things': dict(midi='all_the_things_you_are_mw.mid', track='Melody / rhodes piano', bar=3, shift=0, bars=36, grid='swing'),
    'misty': dict(midi='misty_dc.mid', track='PIANO MELODY', bar=5, shift=0, bars=32, grid='triplet', voice='low'),
    'ipanema': dict(midi='the_girl_from_ipanema-getz-gilberto1964_dc.mid', track='MELODY', bar=6, shift=0, bars=40, grid='straight', cut=[40]),
}
# 테마를 못 뽑은 곡 (12-15 밤): Autumn Leaves(두 MIDI 다 피아노 즉흥 · 멜로디 트랙 없음) · Blue Bossa(피아노 한 트랙에 멜로디와 코드가 섞여 뒤 8마디를 못 가름) ·
#  Take the A Train(오스카 피터슨 피아노 연주뿐). 멜로디 트랙이 따로 있는 MIDI(가라오케 · 리드시트)를 구해 오면 넣는다

def snap(beat_pos, grid, trip_beats):
    """박 단위 자리 → 틱 (격자에 맞춰)"""
    b = int(beat_pos // 1)
    f = beat_pos - b
    if grid == 'straight':
        cand = [0, 3, 6, 9, 12]
    elif grid == 'triplet' or b in trip_beats:
        cand = [0, 3, 4, 6, 8, 9, 12]
    else:  # swing: 2/3박은 8분 엇박으로
        cand = [0, 3, 6, 9, 12]
        if 0.58 <= f <= 0.8:
            return b * TPB + 6
    k = min(cand, key=lambda c: abs(f * TPB - c))
    return b * TPB + k

def extract(cfg):
    r = roles(os.path.join(SRC, cfg['midi']))
    MB = r['BAR']
    tr = next(t for t in r['all'] if t['name'] == cfg['track'])
    lo = cfg.get('lo', 0)
    ns = [x for x in tr['notes'] if x['p'] >= lo]
    a0 = (cfg['bar'] - 1) * MB
    N = cfg['bars']
    beats = lambda t: (t - a0) / (MB / 4)
    # 한 자리(같은 시작)에 음이 여럿이면 하나만
    by = {}
    for x in ns:
        by.setdefault(x['t'], []).append(x)
    pick = []
    for t, xs in sorted(by.items()):
        x = min(xs, key=lambda y: y['p']) if cfg.get('voice') == 'low' else max(xs, key=lambda y: y['p'])
        pick.append(x)
    # 차트 안(못갖춘마디 두 박 포함)만
    pick = [x for x in pick if -2.05 <= beats(x['t']) < N * 4 - 0.1]
    # 3연음 박: 그 박 안에 1/3 · 2/3 자리 음이 둘 다 있으면
    trip = set()
    for x in pick:
        p = beats(x['t'])
        b = int(p // 1)
        f = p - b
        if 0.25 < f < 0.42 and any(0.58 < beats(y['t']) - b < 0.75 for y in pick):
            trip.add(b)
    out = []
    for x in pick:
        p = beats(x['t'])
        t0 = snap(p, cfg['grid'], trip)
        t1 = snap(p + x['dur'] / (MB / 4), cfg['grid'], trip)
        midi = x['p'] + cfg['shift']
        out.append([t0, max(2, t1 - t0), midi])
    out.sort()
    # 겹치거나 같은 자리: 앞 음을 다음 음 앞에서 끊는다
    clean = []
    for n in out:
        if clean and clean[-1][0] == n[0]:
            continue
        if clean and clean[-1][0] + clean[-1][1] > n[0]:
            clean[-1][1] = n[0] - clean[-1][0]
        clean.append(n)
    END = N * BAR
    res = []
    for t, l, m in clean:
        if t < 0:  # 못갖춘마디 → 곡 끝으로 (다음 바퀴로 들어가는 음)
            t += END
        l = min(l, END - t)
        if l >= 2 and (t // BAR) + 1 not in cfg.get('cut', []):
            res.append([t, l, m])
    res.sort()
    return res

NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
def show(id, notes, bars):
    print(f'== {id} · 음 {len(notes)} · {min(n[2] for n in notes)}~{max(n[2] for n in notes)}')
    for b in range(bars):
        ns = [n for n in notes if b * BAR <= n[0] < (b + 1) * BAR]
        print(f'  {b + 1:2} ' + ' '.join(f"{NM[m % 12]}{m // 12 - 1}@{(t - b * BAR) / TPB:g}/{l / TPB:g}" for t, l, m in ns))

def main():
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    res = {}
    for id, cfg in SONGS.items():
        if only and id not in only:
            continue
        if not os.path.exists(os.path.join(SRC, cfg['midi'])):
            print('없음:', cfg['midi'])
            continue
        notes = extract(cfg)
        res[id] = dict(bars=cfg['bars'], src=cfg['midi'], notes=notes)
        if '--show' in sys.argv:
            show(id, notes, cfg['bars'])
    if '--show' in sys.argv:
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    body = json.dumps(res, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w') as f:
        f.write('/* 스탠더드의 테마(멜로디): 이 컴퓨터에만 (저작권이 있는 멜로디라 저장소에 안 올려요: .gitignore).\n'
                ' * tools/study/themes.py가 00 INPUT의 MIDI에서 뽑아 만들어요. 손으로 고치지 않아요.\n'
                ' * 곡 id → { bars, src, notes: [[틱(한 박 12, 차트 1마디 첫 박이 0), 길이, MIDI 음 (차트의 키)]] } */\n'
                '(function (root) { (root.TT = root.TT || {}).themes = ' + body + '; })(typeof window !== \'undefined\' ? window : globalThis);\n')
    print('→', os.path.relpath(OUT, APP), ', '.join(f"{k} {len(v['notes'])}음" for k, v in res.items()))

if __name__ == '__main__':
    main()
