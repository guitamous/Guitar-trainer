"""Weimar 솔로의 프레이즈가 형식 구간 안 몇째 마디에서 시작 · 끝나는지 (4마디 묶음 맞춤): python3 -I tools/study/wjphrase.py <wjazzd.db> [당겨 시작 기준 박 2.5] — 공부 4차, docs/study.md
wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에 넣지 않는다)"""
import sqlite3, collections, sys
db=sqlite3.connect('file:'+sys.argv[1]+'?mode=ro',uri=True)
PICK=float(sys.argv[2]) if len(sys.argv)>2 else 2.5  # 이 박(0부터) 넘어서 시작하면 다음 마디의 말 (당겨 시작)
mel=[r[0] for r in db.execute("select melid from solo_info where rhythmfeel='SWING' and signature='4/4'")]
C=collections.Counter(); slots=collections.Counter(); ends=collections.Counter(); spans=collections.Counter(); rawpos=collections.Counter(); pats=collections.Counter(); seq8=collections.Counter()
nph=0
for m in mel:
    notes=db.execute("select bar,beat,tatum,division,num,duration,onset from melody where melid=? order by eventid",(m,)).fetchall()
    beats=db.execute("select bar,beat,form,onset from beats where melid=? order by onset",(m,)).fetchall()
    # 마디 → (구간 시작 마디, 구간 이름)
    partStart={}; cur=None; curStart=None; bars=[]
    for bar,beat,form,on in beats:
        if form and form.strip():
            cur=form.strip(); curStart=bar
        if bar not in partStart and curStart is not None: partStart[bar]=(curStart,cur)
    # 구간 길이
    starts=sorted({v[0] for v in partStart.values()})
    plen={s:(starts[i+1]-s if i+1<len(starts) else None) for i,s in enumerate(starts)}
    phs=db.execute("select start,end from sections where melid=? and type='PHRASE' order by start",(m,)).fetchall()
    heads=[]
    for s,e in phs:
        if s>=len(notes) or e>=len(notes): continue
        b,bt,ta,dv,num,du,on=notes[s]
        if b is None or b<1 or bt is None: continue
        pos=(bt-1)+((ta or 1)-1)/(dv or 1)
        rawpos[round(pos*2)/2]+=1
        hb=b+1 if pos>=PICK else b
        if hb not in partStart: continue
        ps,lab=partStart[hb]
        if lab.startswith('I'): continue
        L=plen.get(ps)
        off=hb-ps
        nph+=1
        C[off%4]+=1
        eb=notes[e][0]
        if eb and eb in partStart:
            ends[(eb-partStart[eb][0])%4]+=1
            spans[eb-hb+1]+=1
        heads.append((hb,ps,L,lab))
    for (h1,ps,L,lab),(h2,_,_,_) in zip(heads,heads[1:]):
        slots[h2-h1]+=1
    # 8마디 구간마다 머리 자리 무늬
    byp=collections.defaultdict(list)
    for hb,ps,L,lab in heads:
        if L==8: byp[ps].append(hb-ps)
    for ps,offs in byp.items(): seq8[tuple(sorted(set(offs)))]+=1
tot=sum(C.values())
print('솔로',len(mel),'프레이즈',nph,'(당겨 시작 기준 박',PICK,')')
print('시작 자리(마디 안 박, 반 박 단위):',sorted(rawpos.items())[:9])
print('머리 마디: 구간 안 4마디 묶음의 몇째 (0=첫 마디):',{k:f"{100*v/tot:.0f}%" for k,v in sorted(C.items())})
te=sum(ends.values()); print('끝 마디: 4마디 묶음의 몇째:',{k:f"{100*v/te:.0f}%" for k,v in sorted(ends.items())})
ts=sum(slots.values()); print('말 머리에서 다음 말 머리까지(마디):',{k:f"{100*v/ts:.0f}%" for k,v in sorted(slots.items()) if 0<=k<=9})
tp=sum(spans.values()); print('말이 걸친 마디 수:',{k:f"{100*v/tp:.0f}%" for k,v in sorted(spans.items()) if 0<k<=8})
print('8마디 구간의 머리 자리 무늬 (가장 흔한 것):',[(k,v) for k,v in seq8.most_common(12)])
