"""솔로 잣대: 음(코드톤 · 텐션 · 부딪힘) · 흐름(걸음 · 코드가 바뀔 때 들어가는 법) · 말 모양 — 공부 차수, docs/study.md"""
import sys,os,json,collections,statistics as st; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
def fam(iv):
    iv=set(iv)
    if 4 in iv and 10 in iv: return 'dom'
    if 4 in iv: return 'maj'
    if 3 in iv and 6 in iv and 9 in iv and 10 not in iv: return 'dim'
    if 3 in iv and 6 in iv: return 'hdim'
    if 3 in iv: return 'min'
    if 5 in iv and 10 in iv: return 'dom'
    return 'maj'
TEN={'maj':{2,9,6},'dom':{2,9},'min':{2,5,9},'hdim':{2,5,8},'dim':{2,5,8,11}}
ALT={'dom':{1,3,6,8}}
def cls(p,r,iv):
    s=(p-r)%12; f=fam(iv)
    if s in iv: return 'CT'
    if s in TEN[f]: return 'T'
    if s in ALT.get(f,()): return 'ALT'
    return 'AV'
def role(p,r,iv):
    s=(p-r)%12
    if s==0: return 'R'
    if s in (3,4): return '3'
    if s in (10,11) or (s==9 and fam(iv)=='dim'): return '7'
    if s in (6,7,8) and s in iv: return '5'
    return cls(p,r,iv)
def metrics(phrases, chord_at, changes):
    """phrases: [[{t,d,p}]] (박 단위). chord_at(t) -> (root, iv) 또는 None. changes: 코드가 바뀌는 박들"""
    M=collections.Counter(); n=0
    allnotes=[x for ph in phrases for x in ph]
    for ph in phrases:
        for i,x in enumerate(ph):
            c=chord_at(x['t'])
            if not c: continue
            k=cls(x['p'],*c); n+=1; M['all_'+k]+=1
            strong=((x['t']%1)<0.15 and int(x['t'])%2==0) or x['d']>=0.9
            if strong: M['strong_n']+=1; M['strong_'+k]+=1
            if k=='AV':
                M['av_n']+=1
                if i+1<len(ph):
                    y=ph[i+1]; cy=chord_at(y['t'])
                    if cy and abs(y['p']-x['p'])<=2 and cls(y['p'],*cy)=='CT': M['av_res']+=1
        for a,b in zip(ph,ph[1:]):
            ca=chord_at(a['t']); cb=chord_at(b['t'])
            if ca and cb and ca!=cb:
                M['ip_n']+=1; M['ip_step']+=abs(b['p']-a['p'])<=2
                M['ip_37']+= cls(b['p'],*cb)=='CT' and ((b['p']-cb[0])%12 in (3,4,10,11))
            d=b['p']-a['p']; M['iv_n']+=1
            ad=abs(d); M['iv_'+('0' if ad==0 else 'step' if ad<=2 else '3rd' if ad<=4 else 'leap' if ad<=7 else 'big')]+=1
        for a,b,c in zip(ph,ph[1:],ph[2:]):
            d1=b['p']-a['p']; d2=c['p']-b['p']
            if abs(d1)>=5: M['leap_n']+=1; M['leap_rec']+= (d1*d2<0 and abs(d2)<=4)
        # direction runs
        dirs=[ (b['p']>a['p'])-(b['p']<a['p']) for a,b in zip(ph,ph[1:]) if b['p']!=a['p']]
        if dirs:
            runs=1; cur=1; rl=[]
            for u,v in zip(dirs,dirs[1:]):
                if u==v: cur+=1
                else: rl.append(cur); cur=1
            rl.append(cur); M['run_sum']+=sum(rl); M['run_n']+=len(rl)
        if len(ph)>=6:
            hi=max(range(len(ph)),key=lambda i:ph[i]['p']); M['hipos_sum']+=hi/(len(ph)-1); M['hipos_n']+=1
            M['range_sum']+=max(x['p'] for x in ph)-min(x['p'] for x in ph); M['range_n']+=1
    # landings at chord changes
    ons=sorted(allnotes,key=lambda x:x['t'])
    import bisect
    ts=[x['t'] for x in ons]
    for c in changes:
        i=bisect.bisect_left(ts,c-0.26)
        if i>=len(ons) or ons[i]['t']>=c+1: continue
        x=ons[i]; ch=chord_at(c+0.01)
        if not ch: continue
        M['land_n']+=1; M['land_'+role(x['p'],*ch)]+=1
        if i>0 and x['t']-ts[i-1]<=1.5:
            M['land_prev']+=1; M['land_step']+= abs(x['p']-ons[i-1]['p'])<=2
    R={}
    pct=lambda a,b: round(100*M[a]/M[b],1) if M[b] else None
    R['음: 코드톤 %']=pct('all_CT','__n'.replace('__n','all_n')) if False else round(100*M['all_CT']/n,1) if n else None
    R['음: 텐션 %']=round(100*M['all_T']/n,1) if n else None
    R['음: 얼터드 %']=round(100*M['all_ALT']/n,1) if n else None
    R['음: 부딪힘 %']=round(100*M['all_AV']/n,1) if n else None
    R['센 자리 코드톤 %']=pct('strong_CT','strong_n'); R['센 자리 부딪힘 %']=pct('strong_AV','strong_n')
    R['부딪힌 음이 반음·온음으로 코드톤에 풀림 %']=pct('av_res','av_n')
    R['간격 같은음 %']=pct('iv_0','iv_n'); R['간격 걸음(1~2) %']=pct('iv_step','iv_n'); R['간격 3도 %']=pct('iv_3rd','iv_n'); R['간격 뜀(5~7) %']=pct('iv_leap','iv_n'); R['간격 큰뜀(8+) %']=pct('iv_big','iv_n')
    R['뜀 뒤 반대로 돌아옴 %']=pct('leap_rec','leap_n')
    R['같은 방향 평균 길이']=round(M['run_sum']/M['run_n'],2) if M['run_n'] else None
    R['프레이즈 꼭대기 자리(0앞~1끝)']=round(M['hipos_sum']/M['hipos_n'],2) if M['hipos_n'] else None
    R['프레이즈 음폭(반음)']=round(M['range_sum']/M['range_n'],1) if M['range_n'] else None
    R['코드 바뀔 때 3·7도에 앉음 %']=round(100*(M['land_3']+M['land_7'])/M['land_n'],1) if M['land_n'] else None
    R['코드 바뀔 때 근음·5도 %']=round(100*(M['land_R']+M['land_5'])/M['land_n'],1) if M['land_n'] else None
    R['코드 바뀔 때 텐션·밖 %']=round(100*(M['land_T']+M['land_ALT']+M['land_AV'])/M['land_n'],1) if M['land_n'] else None
    R['코드 바뀔 때 앞 음에서 걸음으로 들어감 %']=pct('land_step','land_prev')
    R['말 안에서 코드 바뀔 때 걸음 %']=pct('ip_step','ip_n'); R['말 안에서 코드 바뀔 때 3·7도 %']=pct('ip_37','ip_n')
    R['음 수']=n; R['바뀜 수']=M['land_n']
    return R
