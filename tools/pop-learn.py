"""팝 문장 책 (12-20, 잼 파트너): 팝 · 락 · 블루스 기타 솔로(MusicXML)에서 솔로 줄을 뽑고, 반주 파트로 박마다 코드를 짐작해
재즈 책(js/ctdata.js, tools/ct-learn.py)과 같은 꼴로 js/popdata.js에 쓴다 (손으로 고치지 않는다).
  python3 -I tools/pop-learn.py ["00 INPUT/261220 XML"]
사용자 (12-20): "얘는 정돈이 좀 안되어 보이는데 교보재가 없어서 그런가?" → 펜타토닉 곡 추천 → MusicXML 열 곡 → "해보자!"
- 솔로 줄: 곡마다 SOLO 표의 파트. 같은 때 여러 음(겹음 · 밴딩 표기)이면 맨 윗음, 붙임줄은 한 음으로. 쉼이 한 박 넘으면 문장이 끊긴다.
- 코드: 코드 이름이 없어서 반 마디마다 베이스의 가장 낮은 음(근음 후보)과 반주 파트(리드 · 노래 · 드럼 말고)의 음을 길이로 세어
  3화음(M · m) · 7도 화음(d · M7 · m7)에 맞춰 보고 가장 맞는 것. 두 반 마디가 같으면 한 마디 한 코드.
- 키: 곡 전체 음(반주)의 크룸한슬 맞추기.
- 솔로가 있는 마디만 책에 (솔로 줄이 쉬는 마디는 0).
"""
import sys, os, re, json, collections
import xml.etree.ElementTree as ET

SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join('00 INPUT', '261220 XML')
OUT = os.path.join('js', 'popdata.js')
TPB = 12
B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+_'
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# 곡마다 솔로가 든 파트 (이름 · 같은 이름이면 ' #2'), 느낌
SOLO = {
    'B.B. King - The Thrill Is Gone': (['Guitar 1'], 'swing'),
    'Dire Straits - Sultans of Swing': (['Guitar 1'], 'straight'),
    'Eric Clapton - Wonderful Tonight': (['Guitar 1'], 'straight'),
    "Guns N' Roses - Knockin' on Heaven's Door": (['Guitar 1'], 'straight'),
    'Led Zeppelin - Stairway to Heaven': (['Guitar 2', 'Guitar 1'], 'straight'),
    'Pink Floyd - Comfortably Numb': (['Guitar 1', 'Guitar 2'], 'straight'),
    'Pink Floyd - Wish You Were Here': (['Guitar 1'], 'straight'),
    'Santana - Europa': (['Electric Guitar'], 'straight'),
    'Sean Mann - Slow Dancing in a Burning Room (John Mayer Cover)': (['Guitar 1'], 'straight'),
    'Stevie Ray Vaughan and Double Trouble - Lenny': (['Guitar'], 'straight'),
}
SKIP = re.compile(r'Drum|Percussion|Vocal|Mallet', re.I)


def read(path):
    root = ET.parse(path).getroot()
    names = {p.get('id'): (p.findtext('part-name') or '').strip() for p in root.iter('score-part')}
    tempo = None
    for s in root.iter('sound'):
        if s.get('tempo'):
            tempo = float(s.get('tempo')); break
    out = {}
    for part in root.iter('part'):
        nm0 = names[part.get('id')]; nm = nm0; k = 2
        while nm in out:
            nm = nm0 + ' #' + str(k); k += 1
        div = 1; notes = []; meter = []; beats = 4
        for mi, m in enumerate(part.findall('measure')):
            d = m.find('attributes/divisions')
            if d is not None: div = int(d.text)
            t = m.find('attributes/time')
            if t is not None:
                try: beats = int(t.findtext('beats')) * 4 / int(t.findtext('beat-type'))
                except (TypeError, ValueError): pass
            meter.append(beats)
            cur = 0; last_on = 0
            for el in m:
                if el.tag == 'note':
                    if el.find('grace') is not None: continue
                    du = int(el.findtext('duration') or 0)
                    chord = el.find('chord') is not None
                    on = last_on if chord else cur
                    if not chord: last_on = cur; cur += du
                    p = el.find('pitch')
                    if p is None or el.find('rest') is not None: continue
                    midi = 12 * (int(p.findtext('octave')) + 1) + STEP[p.findtext('step')] + int(round(float(p.findtext('alter') or 0)))
                    ties = [x.get('type') for x in el.findall('tie')]
                    notes.append({'m': mi, 'on': on / div, 'du': du / div, 'p': midi, 'tstop': 'stop' in ties})
                elif el.tag == 'backup': cur -= int(el.findtext('duration'))
                elif el.tag == 'forward': cur += int(el.findtext('duration'))
        out[nm] = (notes, meter)
    return out, tempo


def lead_line(parts, names):
    """솔로 줄: 파트들의 음을 모아 같은 때는 맨 윗음, 붙임줄은 이어서, 겹치면 앞 음을 다음 음 앞에서 끊는다"""
    ev = []
    for nm in names:
        if nm not in parts: continue
        ns, meter = parts[nm]
        start = [0]
        for b in meter: start.append(start[-1] + b)
        for n in ns:
            ev.append((start[n['m']] + n['on'], n['du'], n['p'], n['tstop']))
    ev.sort(key=lambda x: (x[0], -x[2]))
    line = []
    for t, du, p, tstop in ev:
        if line and abs(line[-1][0] - t) < 1e-6:
            continue  # 같은 때: 맨 윗음만 (먼저 온 게 가장 높다)
        if tstop and line and line[-1][2] == p and abs(line[-1][0] + line[-1][1] - t) < 1e-3:
            line[-1][1] += du; continue  # 붙임줄
        if line and line[-1][0] + line[-1][1] > t: line[-1][1] = t - line[-1][0]
        line.append([t, du, p])
    return line


TEMPL = {  # 갈래 → 근음에서 반음 (코드톤), 잼 파트너 famOf와 같은 글자
    'M': [0, 4, 7], 'm': [0, 3, 7], 'd': [0, 4, 7, 10], 'M7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
}
FAM = {'M': 'M', 'm': 'm', 'd': 'd', 'M7': 'M', 'm7': 'm'}


def guess(hist, bass):
    """반 마디의 음 길이 표 · 베이스 가장 낮은 음 pc → (근음, 이름) · 근거가 없으면 None"""
    tot = sum(hist.values())
    if tot <= 0: return None
    best = None
    for r in range(12):
        for nm, iv in TEMPL.items():
            inn = sum(hist.get((r + x) % 12, 0) for x in iv) / tot
            out = 1 - inn
            sc = inn - 0.6 * out + (0.35 if bass == r else 0) - (0.06 if len(iv) == 4 else 0)
            if len(iv) == 4:  # 7도 음이 진짜 있어야 7도 화음
                if hist.get((r + iv[3]) % 12, 0) / tot < 0.08: continue
            if not best or sc > best[0]: best = (sc, r, nm)
    return best[1:] if best and best[0] > 0.25 else None


KS_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
KS_MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]


def key_of(hist):
    tot = sum(hist.values()) or 1
    v = [hist.get(i, 0) / tot for i in range(12)]
    def corr(a, b):
        ma, mb = sum(a) / 12, sum(b) / 12
        num = sum((x - ma) * (y - mb) for x, y in zip(a, b))
        den = (sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b)) ** 0.5
        return num / den if den else 0
    best = None
    for k in range(12):
        for mode, prof in (('major', KS_MAJ), ('minor', KS_MIN)):
            c = corr(v, prof[-k:] + prof[:-k])
            if not best or c > best[0]: best = (c, k, mode)
    return best[1], best[2]


def func(rel, fam, mode):  # tools/ct-learn.py와 같게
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
    solos = []; report = []
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.musicxml'): continue
        title = f.replace(' (songparts.com).musicxml', '').replace('.musicxml', '')
        if title not in SOLO: continue
        lead_names, feel = SOLO[title]
        parts, tempo = read(os.path.join(SRC, f))
        meter = max((p[1] for p in parts.values()), key=len)
        start = [0]
        for b in meter: start.append(start[-1] + b)
        nbar = len(meter)
        # 반 마디마다 음 길이 표 (반주) · 베이스
        half = [collections.Counter() for _ in range(nbar * 2)]
        bass = [None] * (nbar * 2)
        allh = collections.Counter()
        for nm, (ns, mt) in parts.items():
            if SKIP.search(nm) or nm in lead_names: continue
            isb = 'Bass' in nm
            for n in ns:
                if n['m'] >= nbar or mt[n['m']] != 4: continue
                for h in (0, 1):
                    lo, hi = h * 2, h * 2 + 2
                    ov = min(hi, n['on'] + n['du']) - max(lo, n['on'])
                    if ov <= 0: continue
                    k = n['m'] * 2 + h
                    half[k][n['p'] % 12] += ov * (2.0 if isb else 1.0)
                    allh[n['p'] % 12] += ov
                    if isb and (bass[k] is None or n['p'] < bass[k][1] or (n['p'] == bass[k][1])):
                        if bass[k] is None or n['p'] <= bass[k][1]: bass[k] = (n['p'] % 12, n['p'])
        K = key_of(allh)
        chords = [guess(half[k], bass[k][0] if bass[k] else None) for k in range(nbar * 2)]
        for k in range(1, len(chords)):  # 근거 없는 반 마디는 앞 코드로
            if chords[k] is None: chords[k] = chords[k - 1]
        line = lead_line(parts, lead_names)
        bars = collections.defaultdict(list)
        prev = None; prev_end = None
        for t, du, p in line:
            m = next((i for i in range(nbar) if start[i] <= t < start[i + 1]), None)
            if m is None or meter[m] != 4: prev = None; continue
            pos = t - start[m]
            tick = min(4 * TPB - 1, int(round(pos * TPB)))
            ch = chords[m * 2 + (1 if pos >= 2 else 0)]
            nch = chords[m * 2 + 1] if pos < 2 else (chords[m * 2 + 2] if m * 2 + 2 < len(chords) else None)
            d = max(1, min(63, int(round(du * TPB))))
            code = 8
            if ch:
                iv = [(ch[0] + x) % 12 for x in TEMPL[ch[1]]]
                if p % 12 in iv: code = iv.index(p % 12)
                elif nch and nch != ch and (pos % 2) >= 1.5 and p % 12 in [(nch[0] + x) % 12 for x in TEMPL[nch[1]]]:
                    code = 4 + [(nch[0] + x) % 12 for x in TEMPL[nch[1]]].index(p % 12)
                else: code = 8 + (p - ch[0]) % 12
            gap = t - prev_end if prev_end is not None else 9
            ivl = 0 if prev is None or gap > 1.0 else max(-24, min(24, p - prev))
            prev = p; prev_end = t + du
            bars[m].append((tick, d, code, ivl))
        fn = lambda ch: func((ch[0] - K[0]) % 12, FAM[ch[1]], K[1])
        rec = []
        used = 0
        for m in range(nbar):
            c0, c1 = chords[m * 2], chords[m * 2 + 1]
            if m not in bars or not c0 or meter[m] != 4:
                rec.append(0); continue
            shape = ['0%s0%s' % (FAM[c0[1]], fn(c0))]
            last = c0
            if c1 and c1 != c0:
                shape.append('2%s%s%s' % (FAM[c1[1]], B64[(c1[0] - c0[0]) % 12], fn(c1))); last = c1
            nxt = chords[m * 2 + 2] if m * 2 + 2 < len(chords) else None
            nx = '>%s%s%s' % (FAM[nxt[1]], B64[(nxt[0] - last[0]) % 12], fn(nxt)) if nxt else ''
            ns = ''.join(B64[a] + B64[b] + B64[c] + B64[d + 24] for (a, b, c, d) in bars[m])
            rec.append('|'.join(shape) + nx + ' ' + ns); used += 1
        bpm = round(tempo or 100)
        solos.append({'p': title.split(' - ')[0], 't': title.split(' - ', 1)[-1], 'bpm': bpm, 'k': feel, 'st': 'R', 'key': K, 'b': rec})
        NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
        cn = lambda ch: (NAMES[ch[0]] + {'M': '', 'm': 'm', 'd': '7', 'M7': 'maj7', 'm7': 'm7'}[ch[1]]) if ch else '-'
        prog = []
        for m in range(nbar):
            if m in bars:
                a, b2 = chords[m * 2], chords[m * 2 + 1]
                prog.append(cn(a) if a == b2 else cn(a) + ' ' + cn(b2))
        notes_n = sum(len(v) for v in bars.values())
        ctn = sum(1 for v in bars.values() for x in v if x[2] < 8)
        report.append('%s · 키 %s %s · 빠르기 %d · 솔로 마디 %d · 음 %d (코드톤 %d%%)\n    %s' % (title, NAMES[K[0]], K[1], bpm, used, notes_n, round(100 * ctn / max(1, notes_n)), ' | '.join(prog[:24])))
    data = {'source': 'MusicXML 솔로 (00 INPUT/261220 XML)', 'tpb': TPB, 'solos': solos}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    head = '/* popdata.js — 잼 파트너의 팝 문장 책 (tools/pop-learn.py가 만든다. 손으로 고치지 않는다)\n *  꼴은 js/ctdata.js와 같다 (st R = 팝 · 락 · 블루스, key = [으뜸음 pc, 조])\n */\n'
    with open(OUT, 'w') as fo:
        fo.write(head + '(function (root) {\n  const TT = (root.TT = root.TT || {});\n  TT.popData = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n')
    print('\n'.join(report))
    print('->', OUT, os.path.getsize(OUT), 'bytes')


main()
