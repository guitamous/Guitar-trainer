"""말 자리(머리 → 다음 머리)의 짝 · 흔한 묶음 · 16마디 안 자리 길이 가짓수: 실제(Weimar) ↔ 잼 JSON(perfdump.js): python3 -I tools/study/wjpairs.py <wjazzd.db> a.json … — 공부 4차, docs/study.md
wjazzd.db: https://jazzomat.hfm-weimar.de/download/downloads/wjazzd.db (ODbL 1.0, 저장소에 넣지 않는다)"""
import sqlite3, collections, sys, json
def real(dbp, PICK=2.5):
    db=sqlite3.connect('file:'+dbp+'?mode=ro',uri=True)
    mel=[r[0] for r in db.execute("select melid from solo_info where rhythmfeel='SWING' and signature='4/4'")]
    seqs=[]
    for m in mel:
        notes=db.execute("select bar,beat,tatum,division from melody where melid=? order by eventid",(m,)).fetchall()
        beats=db.execute("select bar,form from beats where melid=? order by onset",(m,)).fetchall()
        ps={}; cs=None
        for bar,form in beats:
            if form and form.strip(): cs=(bar, form.strip())
            if bar not in ps and cs: ps[bar]=cs
        heads=[]; ideas=[]
        for s,e in db.execute("select start,end from sections where melid=? and type='PHRASE' order by start",(m,)):
            if s>=len(notes): continue
            b,bt,ta,dv=notes[s]
            if b is None or b<1 or bt is None: continue
            pos=(bt-1)+((ta or 1)-1)/(dv or 1)
            hb=b+1 if pos>=PICK else b
            if hb in ps and not ps[hb][1].startswith('I'): heads.append((hb, hb-ps[hb][0]))
        seqs.append(heads)
    return seqs
def jam(fn, PICK=2.5):
    J=json.load(open(fn)); by=collections.defaultdict(list)
    for o in J: by[(o['song'],o['seed'])].append(o)
    seqs=[]
    for k,os_ in by.items():
        os_.sort(key=lambda o:o['notes'][0]['t'])
        heads=[]
        for o in os_:
            t=o['notes'][0]['t']; b=int(t//4); pos=t-4*b
            hb=b+1 if pos>=PICK else b
            heads.append((hb, hb))   # 판의 구간 자리 = 곡 처음부터 (바퀴는 4의 배수)
        seqs.append(heads)
    return seqs
def stats(seqs, name):
    off=collections.Counter(); sl=collections.Counter(); big=collections.Counter(); same=0; npair=0; tri=collections.Counter(); al=collections.Counter()
    for h in seqs:
        L=[b-a for (a,_),(b,_) in zip(h,h[1:])]
        for (a,oa),x in zip(h,L): off[oa%4]+=1; sl[x]+=1
        for x,y in zip(L,L[1:]):
            if 1<=x<=8 and 1<=y<=8: big[(x,y)]+=1; npair+=1; same+= x==y
        for x,y,z in zip(L,L[1:],L[2:]):
            if all(1<=v<=8 for v in (x,y,z)): tri[(x,y,z)]+=1
        # 두 말이 합쳐 4마디 묶음 하나를 채우나: 머리가 묶음 첫 마디이고 다음 다음 머리도 묶음 첫 마디
        for (a,oa),(b,ob),(c,oc) in zip(h,h[1:],h[2:]):
            al['두 말이 4마디 묶음 하나를 채움']+= (oa%4==0 and oc%4==0 and c-a in (4,8))
            al['n']+=1
    t=sum(off.values()); ts=sum(sl.values())
    exp_same=sum((sl[k]/ts)**2 for k in range(1,9))
    print(f"== {name}: 말 {t}")
    print('  머리가 4마디 묶음 첫 마디', f"{100*off[0]/t:.0f}%", '· 2마디 묶음 첫 마디', f"{100*(off[0]+off[2])/t:.0f}%")
    print('  자리(머리→다음 머리):', {k:f"{100*v/ts:.0f}%" for k,v in sorted(sl.items()) if 1<=k<=8})
    print('  이어진 두 자리가 같은 길이', f"{100*same/max(1,npair):.0f}%", f"(따로 뽑으면 {100*exp_same:.0f}%)")
    print('  흔한 두 자리:', [(k,f"{100*v/npair:.1f}%") for k,v in big.most_common(6)])
    tt=sum(tri.values()); print('  흔한 세 자리:', [(k,f"{100*v/tt:.1f}%") for k,v in tri.most_common(6)])
    print('  두 말이 4마디 묶음 하나를 채움', f"{100*al['두 말이 4마디 묶음 하나를 채움']/max(1,al['n']):.1f}%")
def variety(seqs, name):
    """16마디 창 안의 자리 길이 가짓수 (머리가 그 창 안에 있는 말들). 적을수록 같은 길이가 되풀이"""
    import statistics as st
    vs=[]; runs=[]
    for h in seqs:
        heads=[a for a,_ in h]
        L=[b-a for a,b in zip(heads,heads[1:])]
        for i in range(len(heads)-1):
            j=i; tot=0; ls=[]
            while j < len(L) and tot + L[j] <= 16: tot+=L[j]; ls.append(L[j]); j+=1
            if tot>=12 and len(ls)>=2: vs.append(len(set(ls)))
        # 같은 길이가 이어지는 묶음 길이
        r=1
        for x,y in zip(L,L[1:]):
            if x==y: r+=1
            else: runs.append(r); r=1
        runs.append(r)
    c=__import__('collections').Counter(vs); t=sum(c.values())
    print(f"  {name}: 16마디 안 자리 길이 가짓수 가운데 {st.median(vs)} · 평균 {sum(vs)/len(vs):.2f} · 한두 가지 {100*(c[1]+c[2])/t:.0f}% · 네 가지 넘게 {100*sum(v for k,v in c.items() if k>=4)/t:.0f}%")

if __name__=='__main__':
    R=real(sys.argv[1]); stats(R,'실제 재즈 솔로 (Weimar 스윙)'); variety(R,'실제 재즈 솔로')
    for fn in sys.argv[2:]: J=jam(fn); stats(J,'잼 파트너 '+fn); variety(J,'잼 파트너 '+fn)
