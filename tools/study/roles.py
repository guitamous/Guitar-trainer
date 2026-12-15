"""트랙 구실 짐작: 베이스 · 컴핑 · 멜로디 · 솔로 · 드럼 (공부 차수, docs/study.md)"""
import sys,os,collections,json,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from midi import load
FAM=lambda p:['piano','chrom','organ','guitar','bass','strings','ensemble','brass','reed','pipe','synlead','synpad','synfx','ethnic','perc','sfx'][p//8]
def roles(path):
    m=load(path); div=m['div']; BAR=div*4; N=m['notes']
    tr={}
    for x in N:
        if x['ch']!=9: tr.setdefault((x['tr'],x['ch']),[]).append(x)
    info=[]
    for k,ns in tr.items():
        on=collections.Counter(x['t'] for x in ns)
        info.append(dict(k=k,name=m['names'].get(k[0],''),prog=ns[0]['prog'],fam=FAM(ns[0]['prog']),n=len(ns),
            poly=len(ns)/len(on),mean=sum(x['p'] for x in ns)/len(ns),notes=sorted(ns,key=lambda x:x['t'])))
    bass=max([i for i in info if i['fam']=='bass' or i['mean']<48],key=lambda i:i['n'],default=None)
    comps=[i for i in info if i is not bass and i['fam'] in('piano','guitar','organ','chrom') and i['poly']>=1.8]
    comp=max(comps,key=lambda i:i['n'],default=None)
    leads=[i for i in info if i is not bass and i is not comp and i['poly']<1.25 and i['mean']>=55]
    import re
    solo=[i for i in leads if re.search(r'solo|impro',i['name'],re.I) and not re.search(r'mel',i['name'],re.I)]
    mel=[i for i in leads if re.search(r'mel|lead|vocal|voice|tune',i['name'],re.I)]
    melody=(mel or sorted(leads,key=lambda i:-i['n']))[0] if (mel or leads) else None
    drums=sorted([x for x in N if x['ch']==9],key=lambda x:x['t'])
    return dict(m=m,div=div,BAR=BAR,bass=bass,comp=comp,melody=melody,solo=solo,drums=drums,all=info)
