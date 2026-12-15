"""잼 파트너 JSON의 잣대 한 줄: python3 -I tools/study/jammet.py <json> — 공부 차수, docs/study.md"""
import sys,os,json,collections,statistics as st; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from solometrics import metrics
J=json.load(open(sys.argv[1])); by=collections.defaultdict(list); meta={}
for o in J:
    if 'notes' in o: by[o['song']].append([dict(t=x['t'],d=x['d'],p=x['p']) for x in o['notes']])
    else: meta.setdefault(o['song'],o)
res={}
for s,phs in by.items():
    m=meta[s]; W=m['W']; chart=m['chart']
    ca=lambda t,chart=chart,W=W:(chart[int(t)%W]['r'],tuple(chart[int(t)%W]['iv']))
    ch=[k*W+c for k in range(0,m['total']//W+1) for c in m['changes'] if k*W+c>0]
    res[s]=metrics(phs,ca,ch)
K=['음: 코드톤 %','음: 텐션 %','음: 부딪힘 %','센 자리 코드톤 %','간격 같은음 %','간격 걸음(1~2) %','간격 3도 %','간격 뜀(5~7) %','코드 바뀔 때 3·7도에 앉음 %','코드 바뀔 때 앞 음에서 걸음으로 들어감 %','프레이즈 음폭(반음)','부딪힌 음이 반음·온음으로 코드톤에 풀림 %','말 안에서 코드 바뀔 때 걸음 %','말 안에서 코드 바뀔 때 3·7도 %']
print(' | '.join(f"{k.split(' %')[0][-14:]} {round(st.median([r[k] for r in res.values()]),1)}" for k in K))
