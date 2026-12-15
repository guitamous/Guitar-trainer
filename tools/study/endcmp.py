"""말 끝 견주기: 실제 솔로 22곡 ↔ 잼 파트너 JSON들 (perfdump.js): python3 -I tools/study/endcmp.py "<MIDI 폴더>" a.json b.json — 공부 3차, docs/study.md"""
import sys,os,json,collections,statistics as st; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from roles import roles; from chords import infer, Q; from endmetrics import ends
D=sys.argv[1]; JAMF=sys.argv[2:]
SOLOS=[('accentuate_the_positive_mw.mid','Solo / Trumpet'),('all_of_you_mw.mid','Solo / Alto sax'),('all_the_things_you_are_mw.mid','Solo / Jazz guitar'),('bemsha_swing_mw.mid','Solo / Jazz guitar'),
 ('blue_room_mw.mid','Solo / Clarinet'),('blues_jc3.mid','Solo Piano'),('cest_magnifique_mw.mid','Solo / Clarinet'),('deep_purple_lg.mid','Guitar Solo'),('embraceable_you_dwb.mid','Solo Gtr'),
 ('fat_bluz_adj.mid','Solo Tenor Sax'),('how_high_the_moon_mw.mid','Solo / Trumpet'),('ill_be_around_mw.mid','Solo / Acoustic piano'),('im_confessin_jh.mid','Soloist'),
 ('indian_summer_mw.mid','1st Solo / Jazz guitar'),('kansas_city_mw.mid','Solo / Tenor Sax'),('lady_is_a_tramp_mw.mid','Solo / Trumpet'),('new_york_new_york_mw.mid','Solo / Jazz guitar'),
 ('song_of_the_volga_boatmen_mo2.mid','Bari / Solo'),('the_song_is_you_mw.mid','Solo / Alto sax'),('tea_for_two_ok.mid','SOLO KEYBOARD'),('tank_canny.mid','AltoSax-Solo'),('home_at_last_bg-sr.mid','solo guit')]
real={}
for f,name in SOLOS:
    r=roles(os.path.join(D,f)); N=r['m']['notes']; BAR=r['BAR']; div=r['div']; nb=max(x['t'] for x in N)//BAR+1
    trk=[i for i in r['all'] if i['name'].strip()==name.strip()]
    solo=max(trk,key=lambda i:i['n'])
    skip={solo['k']}|({r['melody']['k']} if r['melody'] else set())|{s['k'] for s in r['solo']}
    bg=[x for x in N if x['ch']!=9 and (x['tr'],x['ch']) not in skip]
    ch=infer(bg,r['bass']['notes'] if r['bass'] else [],BAR,div,nb)
    ca=lambda t,ch=ch:(ch[int(t/2)][0],Q[ch[int(t/2)][1]]) if 0<=int(t/2)<len(ch) and ch[int(t/2)] else None
    ns=sorted([dict(t=x['t']/div,d=x['dur']/div,p=x['p']) for x in solo['notes']],key=lambda x:x['t'])
    u={}
    for x in ns: u[round(x['t'],3)]=max(u.get(round(x['t'],3),x),x,key=lambda y:y['p'])
    ns=sorted(u.values(),key=lambda x:x['t'])
    ph=[[ns[0]]]
    for a,b in zip(ns,ns[1:]):
        if b['t']-(a['t']+a['d'])>=1.0 or b['t']-a['t']>=2: ph.append([b])
        else: ph[-1].append(b)
    real[f]=ends(ph,ca)
def jam(fn):
    J=json.load(open(fn)); by=collections.defaultdict(list)
    for o in J: by[(o['song'],o['seed'])].append(o)
    res={}
    for (s,seed),os_ in by.items():
        os_.sort(key=lambda o:o['notes'][0]['t'])
        phs=[[dict(t=x['t'],d=x['d'],p=x['p']) for x in o['notes']] for o in os_]
        cmap={}
        for o in os_:
            for x in o['notes']: cmap[int(x['t'])]=(x['ch']['r'],tuple(x['ch']['iv']))
        ca=lambda t,cmap=cmap:cmap.get(int(t))
        res[f'{s}/{seed}']=ends(phs,ca)
    return res
jams=[(fn,jam(fn)) for fn in JAMF]
keys=list(next(iter(real.values())).keys())
med=lambda d,k: round(st.median([v[k] for v in d.values() if v[k] is not None]),1)
print(f"{'잣대':40} {'실제 22곡':>10}"+''.join(f" {os.path.basename(fn)[:14]:>15}" for fn,_ in jams))
for k in keys: print(f"{k:40} {med(real,k):>10}"+''.join(f" {med(j,k):>15}" for _,j in jams))
