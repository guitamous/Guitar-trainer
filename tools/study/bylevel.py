"""잼 파트너 JSON을 리듬 칸별로: 걸음 · 뜀 · 끝 음으로 뜀 (python3 -I tools/study/bylevel.py a.json) — 공부 3차, docs/study.md"""
import json,collections,statistics as st,sys
J=json.load(open(sys.argv[1])); by=collections.defaultdict(list)
for o in J: by[o['level']].append(o)
names=['2분','4분','8분','셋잇단','16분']
row=[]
for L in sorted(k for k in by if k is not None):
    os_=by[L]; iv=[];el=0;eu=0
    for o in os_:
        ns=o['notes']; iv+=[abs(b['p']-a['p']) for a,b in zip(ns,ns[1:])]
        if len(ns)>=2: d=ns[-1]['p']-ns[-2]['p']; el+=abs(d)>=5; eu+=d>=5
    n=len(os_)
    row.append(f"{names[L]} 걸음{100*sum(1 for x in iv if 1<=x<=2)/max(1,len(iv)):.0f} 뜀{100*sum(1 for x in iv if x>=5)/max(1,len(iv)):.0f} 끝뜀{100*el/n:.0f}/{100*eu/n:.0f}")
print(' | '.join(row))
