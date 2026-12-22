"""코드톤 마디 책 (12-19, 잼 파트너 [코드톤] 4판): 실제 재즈 솔로에서 음마다 그 순간의 반주 코드를 붙여 코드톤(1 · 3 · 5 · 7)인지 가리고,
마디마다 '어느 박에 어떤 코드톤을 쳤나 · 쉼 · 높낮이'를 담아 js/ctdata.js로 쓴다 (손으로 고치지 않는다).
  python3 -I tools/ct-learn.py ["00 INPUT/261215 weimar jazz database/wjazzd.db"]
사용자 (12-19): "그 재량을 뭐 미디연주에서 코드톤만 뽑아내서 배운다던지 좀 꾸미는소리들을 싹 벗겨내고 배워볼수는 없으려나"
  · "그냥 해봐봐 반주코드 분석해서 어디에 어떤코드톤 올라가는지 잘 보고" · "알아서 잘 배워서 코드톤 연주마스터만 되어보자"
- 자료: Weimar Jazz Database (Jazzomat Research Project, HfM Franz Liszt Weimar, ODbL 1.0). 4/4 솔로만, 프리 재즈는 뺀다.
- 코드: beats 표의 코드를 박마다 앞으로 채운다. 음의 코드 = 그 음이 난 박의 코드.
- 코드톤: 그 코드의 R · 3(sus는 4) · 5 · 7(6 코드는 6). 코드가 바뀌기 반 박 안쪽에서 난 음이 지금 코드엔 없고 다음 코드의 코드톤이면 앞당김(다음 코드의 도수)으로 친다.
- 마디 한 칸 = [박 안 자리(12분의 1박), 길이(12분의 1박), 도수(0 R · 1 3 · 2 5 · 3 7, 앞당김은 +4, 코드톤이 아니면 8 + 근음에서 반음), 앞 음에서 반음(−24 ~ 24)].
  12-19 텐션: 코드톤 밖 음은 근음에서 몇 반음인지(9 ~ 19 = ♭9 · 9 · ♯9 · … , 코드를 모르면 8)까지 적어서, 잼 파트너 [텐션]이 그 연주자가 박 위에 친 텐션을 내 코드로 돌려놓는다.
  12-19 밤 기능 · 정석 (사용자: "토닉 서브도미넌트 도미넌트 챙겼을까?" · "아직도 우리는 정석연주에도 한참모자라거든"): 코드마다 솔로의 키에서 본 기능(T · S · D · d 2차 도미넌트 · x 모름)을
  코드 모양 글자 뒤에 한 글자 더, 솔로마다 스타일(st: P 포스트밥 · F 퓨전 · H 하드밥 · S 스윙 · B 비밥 · C 쿨 · T 트래디셔널)을 적는다 (잼 파트너가 기능이 맞는 마디 · 정석 쪽 연주자를 더 고른다).
"""
import sys, os, sqlite3, collections, json, re

DB = sys.argv[1] if len(sys.argv) > 1 else os.path.join('00 INPUT', '261215 weimar jazz database', 'wjazzd.db')
OUT = os.path.join('js', 'ctdata.js')
TPB = 12  # 박 하나를 12칸으로 (8분 · 셋잇단 · 16분이 다 칸에 맞는다)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+_'


def parse_chord(s):
    """Weimar 코드 글 → (근음 pc, 갈래, 코드톤 반음들) · 못 읽으면 None"""
    if not s or s.upper().startswith('NC'):
        return None
    s = s.split('/')[0]
    m = re.match(r'^([A-G])([#b]?)(.*)$', s)
    if not m:
        return None
    root = (PC[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)) % 12
    q = m.group(3)
    if q.startswith('m7b5'):
        return root, 'h', [0, 3, 6, 10]
    if q.startswith('o7'):
        return root, 'o', [0, 3, 6, 9]
    if q.startswith('o'):
        return root, 'o', [0, 3, 6]
    if q.startswith('-j7'):
        return root, 'm', [0, 3, 7, 11]
    if q.startswith('-6'):
        return root, 'm', [0, 3, 7, 9]
    if q.startswith('-7') or q.startswith('-9') or q.startswith('-11'):
        return root, 'm', [0, 3, 7, 10]
    if q.startswith('-'):
        return root, 'm', [0, 3, 7]
    if q.startswith('j7') or q.startswith('j'):
        return root, 'M', [0, 4, 7, 11]
    if q.startswith('6'):
        return root, 'M', [0, 4, 7, 9]
    if q.startswith('+7'):
        return root, 'a', [0, 4, 8, 10]
    if q.startswith('+'):
        return root, 'a', [0, 4, 8]
    if q.startswith('sus7') or q.startswith('sus9') or q.startswith('7sus'):
        return root, 's', [0, 5, 7, 10]
    if q.startswith('sus'):
        return root, 's', [0, 5, 7]
    if q.startswith('7alt'):
        return root, 'd', [0, 4, 10]
    if q.startswith('7') or q.startswith('9') or q.startswith('13'):
        return root, 'd', [0, 4, 7, 10]
    if q == '':
        return root, 'M', [0, 4, 7]
    return None


MODE = {'maj': 'major', 'mix': 'major', 'blues': 'major', 'min': 'minor', 'dor': 'minor'}
# 아이디어 갈래 (12-22, docs/guide.md '문장 잇기 · 손 자리 연구' ④): 전문가 중간 분석(MLA) 아이디어의 몸 갈래 → 한 글자. 마디마다 그 마디 음을 가장 많이 덮는 갈래
KIND = {'lick': 'l', 'line': 'n', 'melody': 'm', 'expressive': 'e', 'rhythm': 'r', 'fragment': 'f', 'theme': 't', 'oscillation': 'o', 'quote': 'q', 'void': 'v'}
def kind_of(v):
    x = (v or '').lstrip('~')
    m = re.match(r'^(##|#)(\d+)?([+-])?(.*)$', x)
    body = m.group(4) if m else x
    if '->' in body:
        body = body.split('->')[-1]
    k = re.split(r'[_:]', body)[0].lstrip('#=*-+~0123456789')
    return KIND.get(k, '.')
STYLE = {'POSTBOP': 'P', 'FUSION': 'F', 'HARDBOP': 'H', 'SWING': 'S', 'BEBOP': 'B', 'COOL': 'C', 'TRADITIONAL': 'T'}


def key_of(k):
    """'Bb-maj' → (10, 'major') · 모드를 모르면(chrom · 빈칸) None"""
    if not k or '-' not in k:
        return None
    r, m = k.split('-', 1)
    if r[0] not in PC or m not in MODE:
        return None
    return (PC[r[0]] + (1 if r[1:] == '#' else -1 if r[1:] == 'b' else 0)) % 12, MODE[m]


def func(rel, fam, mode):
    """기능: T 토닉 · S 서브도미넌트 · D 도미넌트 · d 2차 도미넌트(도미넌트 · 디미니시가 다른 자리에) · x 모름 (js/guide.js funcOf와 같게)"""
    k = '%d%s' % (rel % 12, fam)
    if mode == 'minor':
        if k in ('0m', '3M'): return 'T'
        if k in ('5m', '2h', '8M', '5d', '10d'): return 'S'
        if k in ('7d', '7s', '7M', '11o', '11h', '1d'): return 'D'
    else:
        if k in ('0M', '9m', '4m', '0d'): return 'T'
        if k in ('5M', '2m', '5m', '2h', '8M', '10d', '5d'): return 'S'
        if k in ('7d', '7s', '7M', '11h', '11o', '1d'): return 'D'
    return 'd' if fam in ('d', 'o') else 'x'


def main():
    if not os.path.exists(DB):
        sys.exit('자료가 없어요: ' + DB)
    c = sqlite3.connect('file:' + DB + '?mode=ro', uri=True)
    solos = []
    stat = collections.Counter()
    # 코드톤 걸음 (12-19 공부): 한 코드 안에서 코드톤 사다리를 몇 칸 밟나(−3 ~ 3) · 앞 걸음 → 다음 걸음 · 코드가 바뀔 때 앞 코드톤 → 다음 코드톤 반음
    step_uni = collections.Counter(); step_bi = collections.defaultdict(collections.Counter); chg_iv = collections.Counter()
    role_at = collections.defaultdict(collections.Counter)  # (갈래, 자리) → 도수 횟수
    for melid, perf, title, bpm, feel, sig, style, skey in c.execute('select melid, performer, title, avgtempo, rhythmfeel, signature, style, key from solo_info'):
        if sig not in ('4/4', '') or (style or '').upper() == 'FREE':  # 프리 재즈는 코드가 느슨하게 적혀 있어 뺀다
            continue
        feel = (feel or '').upper()
        kind = 'swing' if feel in ('SWING', 'TWOBEAT', 'BALLAD') else 'straight' if feel in ('LATIN', 'FUNK', 'LATIN/FUNK') else None
        if not kind:
            continue
        K = key_of(skey)
        fn = (lambda ch: func((ch[0] - K[0]) % 12, ch[1], K[1])) if K else (lambda ch: 'x')
        # 박마다 코드 (앞으로 채우기)
        chords = {}
        cur = None
        for bar, beat, ch in c.execute('select bar, beat, chord from beats where melid=? order by onset', (melid,)):
            if ch:
                cur = parse_chord(ch)
            chords[(bar, beat)] = cur
        notes = list(c.execute('select pitch, bar, beat, tatum, division, duration, beatdur from melody where melid=? order by onset', (melid,)))
        if not notes:
            continue
        nkind = ['.'] * len(notes)  # 음마다 아이디어 갈래 (sections의 start · end = 음 번호)
        for s0, e0, v in c.execute("select start, end, value from sections where melid=? and type='IDEA'", (melid,)):
            for k2 in range(max(0, s0), min(len(notes) - 1, e0) + 1):
                nkind[k2] = kind_of(v)
        bar_kind = collections.defaultdict(collections.Counter)
        bars = collections.defaultdict(list)
        prev_pitch = None
        if kind == 'swing':  # 걸음 공부는 스윙 솔로에서 (원래 줄에서 코드톤만 남긴 차례)
            seqc = []
            for pitch, bar, beat, tatum, div, dur, bdur in notes:
                if bar is None or bar < 1 or not beat or beat > 4: continue
                ch = chords.get((bar, beat))
                if not ch: continue
                p = int(round(pitch))
                if (p - ch[0]) % 12 in ch[2]: seqc.append(((bar - 1) * 4 + (beat - 1) + ((tatum or 1) - 1) / (div or 1), p, ch))
            pst = None
            for i in range(1, len(seqc)):
                (b0, p0, c0), (b1, p1, c1) = seqc[i - 1], seqc[i]
                if b1 - b0 > 1.0001: pst = None; continue
                if c0 == c1:
                    lo, hi = min(p0, p1), max(p0, p1)
                    n = sum(1 for m in range(lo + 1, hi + 1) if (m - c0[0]) % 12 in c0[2])
                    st_ = max(-3, min(3, n if p1 > p0 else -n)) if p1 != p0 else 0
                    step_uni[st_] += 1
                    if pst is not None: step_bi[pst][st_] += 1
                    pst = st_
                else:
                    chg_iv[max(-7, min(7, p1 - p0))] += 1; pst = None
        for k, (pitch, bar, beat, tatum, div, dur, bdur) in enumerate(notes):
            pitch = int(round(pitch))
            if bar is None or bar < 1 or beat is None or beat < 1 or beat > 4:
                prev_pitch = pitch
                continue
            div = div or 1
            tick = (beat - 1) * TPB + int(round((max(1, tatum or 1) - 1) / div * TPB))
            if tick >= 4 * TPB:
                tick = 4 * TPB - 1
            ch = chords.get((bar, beat))
            # 다음 박의 코드 (반 박 안쪽 앞당김을 보려고)
            nb, nbt = (bar, beat + 1) if beat < 4 else (bar + 1, 1)
            nch = chords.get((nb, nbt))
            dticks = max(1, min(63, int(round((dur or 0.1) / (bdur or 0.5) * TPB)))) if bdur else 6
            pc = pitch % 12
            code = 8  # 코드를 모르는 코드톤 밖 음
            if ch and (pc - ch[0]) % 12 in ch[2]:
                code = ch[2].index((pc - ch[0]) % 12)
            elif nch and nch != ch and (tick % TPB) >= TPB // 2 and (pc - nch[0]) % 12 in nch[2]:
                code = 4 + nch[2].index((pc - nch[0]) % 12)  # 앞당김
            elif ch:
                code = 8 + (pc - ch[0]) % 12  # 코드톤 밖: 8 + 근음에서 반음 (근음은 늘 코드톤이라 8은 '코드를 모름'만)
            iv = 0 if prev_pitch is None else max(-24, min(24, pitch - prev_pitch))
            prev_pitch = pitch
            bars[bar].append((tick, dticks, code, iv))
            bar_kind[bar][nkind[k]] += 1
            stat['notes'] += 1
            stat['ct' if code < 8 else 'nct'] += 1
            if 4 <= code < 8:
                stat['ant'] += 1
            if ch and code < 4:
                role_at[(ch[1], 'on' if tick % TPB == 0 else 'off')][code] += 1
        # 마디 기록: 코드 모양(박 · 갈래 · 첫 코드 근음에서 반음) + 다음 마디 첫 코드 + 음
        maxbar = max(bars) if bars else 0
        rec = []
        for bar in range(1, maxbar + 1):
            first = chords.get((bar, 1))
            if not first:
                rec.append(0)
                continue
            shape = []
            last = None
            for beat in range(1, 5):
                ch = chords.get((bar, beat))
                if ch and ch != last:
                    shape.append('%d%s%s%s' % (beat - 1, ch[1], B64[(ch[0] - first[0]) % 12], fn(ch)))
                    last = ch
            nxt = chords.get((bar + 1, 1))
            nx = '>%s%s%s' % (nxt[1], B64[(nxt[0] - last[0]) % 12], fn(nxt)) if nxt else ''
            ns = ''.join(B64[t] + B64[d] + B64[cd] + B64[iv + 24] for (t, d, cd, iv) in bars.get(bar, []))
            rec.append('|'.join(shape) + nx + ' ' + ns)
        g = ''.join(max((x for x in bar_kind[bar].items() if x[0] != '.'), key=lambda x: x[1], default=('.', 0))[0] for bar in range(1, maxbar + 1))
        solos.append({'p': perf, 't': title, 'bpm': round(bpm or 0), 'k': kind, 'st': STYLE.get((style or '').upper(), '?'), 'b': rec, 'g': g})
        stat['fn_' + ('key' if K else 'nokey')] += 1
        stat['solos_' + kind] += 1
    # 표: 갈래마다 박 위 · 박 사이의 도수 몫 (보고용)
    rep = {}
    for (fam, pos), cnt in sorted(role_at.items()):
        tot = sum(cnt.values())
        rep['%s %s' % (fam, pos)] = {['R', '3', '5', '7'][r]: round(100 * n / tot) for r, n in sorted(cnt.items())}
    steps = {'uni': {str(k): v for k, v in sorted(step_uni.items())}, 'bi': {str(a): {str(k): v for k, v in sorted(b.items())} for a, b in sorted(step_bi.items())}, 'chg': {str(k): v for k, v in sorted(chg_iv.items())}}
    data = {'source': 'Weimar Jazz Database (Jazzomat Research Project, HfM Franz Liszt Weimar), ODbL 1.0', 'tpb': TPB, 'steps': steps, 'solos': solos}
    head = ('/*\n * ctdata.js — 잼 파트너의 코드톤 마디 책 (tools/ct-learn.py가 만든다. 손으로 고치지 않는다)\n'
            ' *  자료: Weimar Jazz Database (WJazzD), Jazzomat Research Project, HfM Franz Liszt Weimar. ODbL 1.0\n'
            ' *  Contains information from the Weimar Jazz Database, which is made available under the Open Database License (ODbL).\n'
            ' *  솔로마다 마디 기록 = "코드 모양>다음 마디 첫 코드 음들" (0은 코드가 없는 마디).\n'
            ' *  코드 모양: 박(0 ~ 3) · 갈래(M 메이저 · m 마이너 · d 도미넌트 · h 하프디미 · o 디미니시 · a 오그 · s 서스) · 그 마디 첫 코드 근음에서 반음(B64 한 글자) · 기능(T S D d x, 솔로의 키로).\n'
            ' *  솔로의 st: 스타일(P 포스트밥 · F 퓨전 · H 하드밥 · S 스윙 · B 비밥 · C 쿨 · T 트래디셔널 · ? 모름).\n'
            ' *  솔로의 g: 마디마다 아이디어 갈래 한 글자 (l 릭 · n 라인 · m 멜로디 · e 표현 · r 리듬 · f 조각 · t 테마 · o 떨기 · q 인용 · v 빔 · . 모름 — 전문가 중간 분석, 12-22).\n'
            ' *  음 한 개 = 네 글자(B64): 박 안 자리(12분의 1박, 0 ~ 47) · 길이 · 도수(0 R 1 3 2 5 3 7, 앞당김 +4, 코드톤이 아니면 8 + 근음에서 반음 · 코드를 모르면 8) · 앞 음에서 반음 + 24\n'
            ' *  steps: 스윙 솔로에서 코드톤만 남긴 줄의 걸음 — uni · bi = 한 코드 안 코드톤 사다리 칸(−3 ~ 3) · 앞 걸음 → 다음 걸음, chg = 코드가 바뀔 때 앞 코드톤 → 다음 코드톤 반음(−7 ~ 7)\n */\n')
    js = head + '(function (root) {\n  const TT = (root.TT = root.TT || {});\n  TT.ctData = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(js)
    print('키를 아는 솔로', stat['fn_key'], '· 모름', stat['fn_nokey'])
    print('솔로', stat['solos_swing'], '(스윙) ·', stat['solos_straight'], '(스트레이트) · 음', stat['notes'],
          '· 코드톤 %d%%' % round(100 * stat['ct'] / max(1, stat['notes'])), '(앞당김 %d)' % stat['ant'], '·', OUT, '%d KB' % (len(js.encode('utf-8')) // 1024))
    for k in ['M on', 'M off', 'm on', 'm off', 'd on', 'd off', 'h on', 'h off']:
        if k in rep:
            print('  %-6s' % k, rep[k])


if __name__ == '__main__':
    main()
