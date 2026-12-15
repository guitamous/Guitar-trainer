"""반주에서 반 마디마다 코드 읽기 (All the Things You Are: 105곳 중 101곳) — 공부 차수, docs/study.md"""
import collections
Q={'maj7':(0,4,7,11),'7':(0,4,7,10),'m7':(0,3,7,10),'m7b5':(0,3,6,10),'dim7':(0,3,6,9),'6':(0,4,7,9),'m6':(0,3,7,9),'mM7':(0,3,7,11),'7sus':(0,5,7,10)}
def infer(notes_bg, bassnotes, BAR, div, nb, half=True):
    """notes_bg: 반주 음(솔로 · 멜로디 · 드럼 뺌). 반 마디마다 (root, quality) 또는 None"""
    step=BAR//2 if half else BAR
    out=[]
    for i in range(nb*(2 if half else 1)):
        lo=i*step; hi=lo+step
        w=collections.Counter()
        for x in notes_bg:
            a=max(lo,x['t']); b=min(hi,x['t']+x['dur'])
            if b>a: w[x['p']%12]+= (b-a)/step
        bs=[x for x in bassnotes if lo<=x['t']<hi]
        bass=min(bs,key=lambda x:x['t'])['p']%12 if bs else None
        if not w and bass is None: out.append(None); continue
        if bass is not None: w[bass]+=0.8
        tot=sum(w.values()) or 1
        best=None
        for r in range(12):
            for q,iv in Q.items():
                s=sum(w[(r+k)%12] for k in iv)/tot - 0.6*sum(v for pc,v in w.items() if (pc-r)%12 not in iv and (pc-r)%12 not in (2,9,5))/tot
                if bass is not None and bass==r: s+=0.25
                if q in('6','m6','mM7','7sus','dim7'): s-=0.05
                if best is None or s>best[0]: best=(s,r,q)
        out.append((best[1],best[2]))
    return out
