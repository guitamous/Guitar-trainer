"""Weimar: 자리 길이 이어짐 표 · 자리마다 말이 걸치는 마디 · 말 빽빽함(음/박)과 쉼 (study.js 4차 slots의 숫자): python3 -I tools/study/wjslots.py <wjazzd.db> — 공부 4차, docs/study.md
wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에 넣지 않는다)"""
"""Weimar: 자리 길이 이어짐 표 · 자리마다 말이 쓰는 마디 · 말 빽빽함(음/박) 분포와 쉼의 관계"""
import sqlite3, collections, sys, json, statistics as st
db=sqlite3.connect('file:'+sys.argv[1]+'?mode=ro',uri=True); PICK=2.5
mel=[r[0] for r in db.execute("select melid from solo_info where rhythmfeel='SWING' and signature='4/4'")]
trans=collections.defaultdict(collections.Counter); spanBy=collections.defaultdict(collections.Counter); first=collections.Counter()
dens=[]; dens_rest=[]; align=collections.Counter()
for m in mel:
    notes=db.execute("select bar,beat,tatum,division,onset,duration from melody where melid=? order by eventid",(m,)).fetchall()
    beats=db.execute("select bar,form,onset from beats where melid=? order by onset",(m,)).fetchall()
    ps={}; cs=None; bon={}
    for bar,form,on in beats:
        if form and form.strip(): cs=(bar,form.strip())
        if bar not in ps and cs: ps[bar]=cs
        bon.setdefault(bar,[]).append(on)
    ons=sorted(on for _,_,on in beats)
    dd=[b-a for a,b in zip(ons,ons[1:]) if b>a]
    beatdur=st.median(dd) if dd else 0.5
    P=[]
    for s,e in db.execute("select start,end from sections where melid=? and type='PHRASE' order by start",(m,)):
        if s>=len(notes) or e>=len(notes): continue
        b,bt,ta,dv,on,du=notes[s]
        if b is None or b<1 or bt is None: continue
        pos=(bt-1)+((ta or 1)-1)/(dv or 1)
        hb=b+1 if pos>=PICK else b
        if hb not in ps or ps[hb][1].startswith('I'): continue
        eb=notes[e][0]
        n=e-s+1; dur=(notes[e][4]+notes[e][5]-on)/beatdur
        P.append(dict(h=hb,off=(hb-ps[hb][0])%4,span=(eb-hb+1) if eb else None,n=n,dur=dur,t0=on,t1=notes[e][4]+notes[e][5]))
    for i,p in enumerate(P):
        if p['dur']>=2: dens.append(p['n']/p['dur'])
        if i+1<len(P):
            S=P[i+1]['h']-p['h']
            rest=(P[i+1]['t0']-p['t1'])/beatdur
            if p['dur']>=2: dens_rest.append((p['n']/p['dur'],rest,p['span']))
            if 1<=S<=8 and p['span'] is not None: spanBy[S][max(0,min(8,p['span']))]+=1
            align[(p['off'],(p['off']+S)%4==0)]+=1
            if i>0:
                S0=p['h']-P[i-1]['h']
                if 1<=S0<=8 and 1<=S<=8: trans[S0][S]+=1
            elif 1<=S<=8: first[S]+=1
print('이어짐 표 (앞 자리 → 다음 자리, %):')
for a in range(1,9):
    t=sum(trans[a].values()); print(f'  {a}마디 →', ' '.join(f"{b}:{100*trans[a][b]/t:4.1f}" for b in range(1,9)), f'(n={t})')
print('자리마다 말이 걸친 마디 (%):')
for S in range(1,9):
    t=sum(spanBy[S].values()); print(f'  자리 {S}:', ' '.join(f"{k}:{100*v/t:.0f}" for k,v in sorted(spanBy[S].items())), f'(n={t})')
print('다음 머리가 4마디 묶음 첫 마디일 몫 (지금 머리의 묶음 안 자리별):')
for o in range(4):
    y=align[(o,True)]; n=y+align[(o,False)]; print(f'  지금 {o} → {100*y/n:.0f}% (n={n})')
qs=sorted(dens); print('말 빽빽함(음/박) 사분위:', [round(qs[int(len(qs)*q)],2) for q in (0.1,0.25,0.5,0.75,0.9)], ' 1음/박 이하(4분 이하)', f"{100*sum(1 for x in dens if x<=1.0)/len(dens):.0f}%", ' 0.6 이하(2분 쪽)', f"{100*sum(1 for x in dens if x<=0.6)/len(dens):.0f}%")
# 빽빽함 묶음별 쉼 · 걸친 마디
for lo,hi,name in [(0,1.0,'성김(≤1음/박)'),(1.0,1.8,'보통'),(1.8,9,'빽빽(8분 넘게)')]:
    xs=[(r,s) for d,r,s in dens_rest if lo<d<=hi and r>=0]
    if xs: print(f'  {name}: 말 {len(xs)} · 뒤 쉼(박) 가운데 {st.median(r for r,s in xs):.1f} · 걸친 마디 가운데 {st.median(s for r,s in xs if s):.0f}')
# 짧은 말(1~2마디)의 빽빽함과 쉼
for sp in (1,2,3,4):
    xs=[(d,r) for d,r,s in dens_rest if s==sp and r>=0]
    if xs: print(f'  {sp}마디 말: 빽빽함 가운데 {st.median(d for d,r in xs):.2f}음/박 · 뒤 쉼 가운데 {st.median(r for d,r in xs):.1f}박 (n={len(xs)})')
