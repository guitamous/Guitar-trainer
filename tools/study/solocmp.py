"""실제 솔로 22곡 ↔ 잼 파트너: python3 -I tools/study/solocmp.py "<MIDI 폴더>" (같은 폴더의 jamout.json = jamdump.js 결과) — 공부 차수, docs/study.md"""
import sys,os,json,collections,statistics as st; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from roles import roles; from chords import infer, Q; from solometrics import metrics
D=sys.argv[1]
SOLOS=[('accentuate_the_positive_mw.mid','Solo / Trumpet'),('all_of_you_mw.mid','Solo / Alto sax'),('all_the_things_you_are_mw.mid','Solo / Jazz guitar'),('bemsha_swing_mw.mid','Solo / Jazz guitar'),
 ('blue_room_mw.mid','Solo / Clarinet'),('blues_jc3.mid','Solo Piano'),('cest_magnifique_mw.mid','Solo / Clarinet'),('deep_purple_lg.mid','Guitar Solo'),('embraceable_you_dwb.mid','Solo Gtr'),
 ('fat_bluz_adj.mid','Solo Tenor Sax'),('how_high_the_moon_mw.mid','Solo / Trumpet'),('ill_be_around_mw.mid','Solo / Acoustic piano'),('im_confessin_jh.mid','Soloist'),
 ('indian_summer_mw.mid','1st Solo / Jazz guitar'),('kansas_city_mw.mid','Solo / Tenor Sax'),('lady_is_a_tramp_mw.mid','Solo / Trumpet'),('new_york_new_york_mw.mid','Solo / Jazz guitar'),
 ('song_of_the_volga_boatmen_mo2.mid','Bari / Solo'),('the_song_is_you_mw.mid','Solo / Alto sax'),('tea_for_two_ok.mid','SOLO KEYBOARD'),('tank_canny.mid','AltoSax-Solo'),('home_at_last_bg-sr.mid','solo guit')]
real={}
for f,name in SOLOS:
    r=roles(os.path.join(D,f)); N=r['m']['notes']; BAR=r['BAR']; div=r['div']; nb=max(x['t'] for x in N)//BAR+1
    trk=[i for i in r['all'] if i['name'].strip()==name.strip()]
    if not trk: print('없음',f,name); continue
    solo=max(trk,key=lambda i:i['n'])
    skip={solo['k']}|({r['melody']['k']} if r['melody'] else set())|{s['k'] for s in r['solo']}
    bg=[x for x in N if x['ch']!=9 and (x['tr'],x['ch']) not in skip]
    bass=r['bass']['notes'] if r['bass'] else []
    ch=infer(bg,bass,BAR,div,nb)
    def chord_at(t,ch=ch):
        i=int(t/2)
        if 0<=i<len(ch) and ch[i]: return (ch[i][0],Q[ch[i][1]])
        return None
    changes=[i*2 for i in range(1,len(ch)) if ch[i] and ch[i-1] and ch[i]!=ch[i-1]]
    ns=sorted([dict(t=x['t']/div,d=x['dur']/div,p=x['p']) for x in solo['notes']],key=lambda x:x['t'])
    # 겹치는 음(화음) 정리: 같은 자리면 가장 높은 음
    uniq={}
    for x in ns: uniq[round(x['t'],3)]=max(uniq.get(round(x['t'],3),x),x,key=lambda y:y['p'])
    ns=sorted(uniq.values(),key=lambda x:x['t'])
    ph=[[ns[0]]]
    for a,b in zip(ns,ns[1:]):
        if b['t']-(a['t']+a['d'])>=1.0 or b['t']-a['t']>=2: ph.append([b])
        else: ph[-1].append(b)
    # 솔로 구간에서만 바뀜을 센다
    s0,s1=ns[0]['t'],ns[-1]['t']
    real[f]=metrics(ph,chord_at,[c for c in changes if s0<=c<=s1])
# jam
J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'jamout.json') if len(sys.argv)<3 else sys.argv[2]))
jam={}
by=collections.defaultdict(list); meta={}
for o in J:
    if 'notes' in o: by[o['song']].append([dict(t=x['t'],d=x['d'],p=x['p'],r=x['ch']['r'],iv=x['ch']['iv']) for x in o['notes']])
    else: meta.setdefault(o['song'],o)
for s,phs in by.items():
    m=meta[s]; W=m['W']; chart=m['chart']
    def chord_at(t,chart=chart,W=W):
        c=chart[int(t)%W]; return (c['r'],tuple(c['iv']))
    changes=[k*W+c for k in range(0,m['total']//W+1) for c in m['changes'] if k*W+c>0]
    jam[s]=metrics(phs,chord_at,changes)
keys=list(next(iter(real.values())).keys())
med=lambda d,k: round(st.median([v[k] for v in d.values() if v[k] is not None]),1)
q=lambda d,k:(round(sorted(v[k] for v in d.values() if v[k] is not None)[len(d)//4],1),round(sorted(v[k] for v in d.values() if v[k] is not None)[3*len(d)//4],1))
print(f"{'잣대':42} {'실제 솔로 가운데 (사분위)':26} {'잼 파트너 가운데 (곡별 범위)':26}")
for k in keys:
    jv=[v[k] for v in jam.values() if v[k] is not None]
    print(f"{k:42} {med(real,k):6} {str(q(real,k)):18}  {med(jam,k):6} ({min(jv)}~{max(jv)})")
print('실제 곡',len(real),' 잼 곡',list(jam))
