"""스윙 드럼 그루브 (공부 19차, docs/study.md): 밴드 편곡 MIDI의 드럼 ↔ 앱 드럼(js/drums.js beatHits)을 같은 자로 잰다.
  python -I -X utf8 tools/study/drummidi.py real "<MIDI 폴더>" <catalog.json> <실제.json>   # 실제: 스윙 · 사람이 친(human) · 드럼 있는 곡의 마디마다 악기 · 박 안 자리
  node tools/study/drumdump.js <앱.json>                                                    # 앱 (연주자 모드의 판 그대로)
  python -I -X utf8 tools/study/drummidi.py measure <실제.json> [<앱.json> …]                 # 같은 숫자
- 악기: 라이드(51 · 59 · 53 벨) · 닫힌 하이햇(42) · 페달 하이햇(44) · 열린 하이햇(46) · 스네어(38 · 40 · 37 사이드 스틱) · 킥(35 · 36) · 탐 · 크래시.
  곡에 라이드가 없으면 닫힌 하이햇을 박 지키는 심벌로 본다.
- 박 안 자리: 박 위(0) · 셋잇단 가운데(0.33) · 스윙 엇박(0.67 언저리) · 곧은 엇박(0.5) · 그 밖. 박 안 시각을 12칸으로 반올림.
- 필인 마디(탐 둘 넘게 · 스네어 여섯 넘게)는 그루브 숫자에서 빼고 따로 센다. 곡의 음은 옮기지 않는다 (실제.json에는 마디마다 악기 · 자리 · 세기만, 임시 폴더).
"""
import sys, os, json, collections, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
KIND = {51: 'ride', 59: 'ride', 53: 'bell', 42: 'hat', 44: 'pedal', 46: 'open', 38: 'snare', 40: 'snare', 37: 'rim', 35: 'kick', 36: 'kick',
        41: 'tom', 43: 'tom', 45: 'tom', 47: 'tom', 48: 'tom', 50: 'tom', 49: 'crash', 57: 'crash', 52: 'crash', 55: 'crash'}
def real(folder, catalog, save):
    from roles import roles
    cat = json.load(open(catalog, encoding='utf-8'))
    out = []
    for s in cat:
        if s.get('style') not in ('swing', 'swing-fast') or not s.get('human') or not s.get('drums') or s.get('ts') != '4/4': continue
        try: r = roles(os.path.join(folder, s['f']))
        except Exception: continue
        div = r['div']; BAR = div * 4
        bars = collections.defaultdict(list)
        has_ride = any(KIND.get(x['p']) in ('ride', 'bell') for x in r['drums'])
        for x in r['drums']:
            k = KIND.get(x['p'])
            if not k: continue
            if k == 'hat' and not has_ride: k = 'ride'
            b = x['t'] // BAR; pos = (x['t'] % BAR) / div
            bars[b].append([k, round(pos, 3), x.get('v', 64)])
        if len(bars) < 16: continue
        out.append({'name': s['f'], 'bpm': s.get('bpm'), 'bars': [bars[b] for b in sorted(bars)]})
    json.dump(out, open(save, 'w', encoding='utf-8'))
    print('곡', len(out), '· 마디', sum(len(x['bars']) for x in out))
def sub(pos):
    f = pos % 1; q = round(f * 12) % 12
    return 'on' if q in (0, 11, 1) else 'trip' if q in (3, 4, 5) else 'sw' if q in (7, 8, 9) else 'st' if q == 6 else 'x'
def measure(files):
    for f in files:
        data = json.load(open(f, encoding='utf-8'))
        C = collections.Counter(); n = 0; fills = 0; per = collections.defaultdict(list); snpos = collections.Counter(); kpos = collections.Counter()
        for song in data:
            for hits in song['bars']:
                if not hits: continue
                ks = collections.Counter(h[0] for h in hits)
                if ks['tom'] >= 2 or ks['snare'] + ks['rim'] >= 6: fills += 1; continue
                n += 1
                ride = sorted(set(round(h[1] * 12) / 12 for h in hits if h[0] in ('ride', 'bell')))
                beats = {b for b in range(4) if any(abs(x - b) < 0.09 for x in ride)}
                skips = {b for b in range(4) if any(0.55 < x - b < 0.8 for x in ride)}
                per['ride'].append(len(ride))
                if ride: C['ride bar'] += 1
                if beats == {0, 1, 2, 3}: C['ride 4'] += 1
                if beats == {0, 1, 2, 3} and {1, 3} <= skips: C['spang'] += 1  # 2 · 4박 뒤 스윙 엇박 (딩 딩다 딩 딩다)
                if beats == {0, 1, 2, 3} and skips - {1, 3}: C['ride more'] += 1
                ped = sorted(set(int(round(h[1])) % 4 for h in hits if h[0] == 'pedal' and sub(h[1]) == 'on'))
                if ped == [1, 3]: C['pedal 24'] += 1
                elif ped == [0, 1, 2, 3]: C['pedal 4'] += 1
                elif not ped: C['pedal none'] += 1
                kk = [h for h in hits if h[0] == 'kick']; per['kick'].append(len(kk))
                if sorted(set(int(round(h[1])) % 4 for h in kk if sub(h[1]) == 'on')) == [0, 1, 2, 3]: C['kick 4'] += 1
                for h in kk: kpos[sub(h[1])] += 1
                sn = [h for h in hits if h[0] in ('snare', 'rim')]; per['snare'].append(len(sn))
                if not sn: C['snare none'] += 1
                for h in sn: snpos[sub(h[1])] += 1
                if any(h[0] == 'crash' for h in hits): C['crash'] += 1
        tot = sum(snpos.values()) or 1; kt = sum(kpos.values()) or 1
        pc = lambda k: 100 * C[k] / n
        print(f'[{f.replace(chr(92), "/").split("/")[-1]}] 곡 {len(data)} · 그루브 마디 {n} · 필인 마디 {100 * fills / (n + fills):.1f}%')
        print(f'  라이드: 치는 마디 {pc("ride bar"):.0f}% · 마디당 {st.mean(per["ride"]):.1f} · 네 박 다 {pc("ride 4"):.0f}% · 스팽어랭(네 박 + 2 · 4박 뒤 스윙 엇박) {pc("spang"):.0f}% · 엇박이 더 있음 {pc("ride more"):.0f}%')
        print(f'  하이햇 페달: 2 · 4박만 {pc("pedal 24"):.0f}% · 네 박 {pc("pedal 4"):.0f}% · 없음 {pc("pedal none"):.0f}%')
        print(f'  킥: 마디당 {st.mean(per["kick"]):.2f} · 네 박 다(페더링) {pc("kick 4"):.0f}% · 자리 ' + ' · '.join(f'{k} {100 * v / kt:.0f}%' for k, v in kpos.most_common()))
        print(f'  스네어: 마디당 {st.mean(per["snare"]):.2f} · 없는 마디 {pc("snare none"):.0f}% · 자리 ' + ' · '.join(f'{k} {100 * v / tot:.0f}%' for k, v in snpos.most_common()))
        print(f'  크래시가 든 마디 {pc("crash"):.1f}%')
if __name__ == '__main__':
    if sys.argv[1] == 'real': real(sys.argv[2], sys.argv[3], sys.argv[4])
    else: measure(sys.argv[2:])
