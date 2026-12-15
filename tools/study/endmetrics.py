"""말 끝 잣대 (실제 솔로 ↔ 잼 파트너): 끝 음 도수 · 길이 · 박 자리 · 들어오는 걸음 · 끝의 방향 · 말 길이 · 끝 뒤 쉼"""
import collections, statistics as st
def role(p,r,iv):
    s=(p-r)%12; iv=set(iv)
    if s==0: return 'R'
    if s in (3,4) and s in iv: return '3'
    if s in (6,7,8) and s in iv: return '5'
    if s in (9,10,11) and s in iv: return '7'
    if s in (2,5,9): return 'T'      # 9 · 11 · 13
    return 'X'                        # 그 밖 (얼터드 · 반음 · 부딪힘)
def ends(phrases, chord_at):
    """phrases: 시간 차례의 [[{t,d,p}]] (한 곡 · 한 테이크 안). chord_at(t)->(r,iv)|None"""
    M=collections.Counter(); L=collections.defaultdict(list)
    for k,ph in enumerate(phrases):
        if len(ph)<2: continue
        z=ph[-1]; c=chord_at(z['t']+0.01)
        if not c: continue
        M['n']+=1
        M['deg_'+role(z['p'],*c)]+=1
        L['dur'].append(z['d'])
        f=z['t']%1
        pos='박' if (f<0.15 or f>0.9) else '엇박' if 0.45<=f<=0.8 else '사이'
        M['pos_'+pos]+=1
        if pos=='박': M['beat_'+str(int(round(z['t']))%4+1)]+=1
        d=z['p']-ph[-2]['p']
        M['last_'+('같은음' if d==0 else '걸음↓' if -2<=d<0 else '걸음↑' if 0<d<=2 else '3도↓' if -4<=d<0 else '3도↑' if 0<d<=4 else '뜀↓' if d<0 else '뜀↑')]+=1
        if len(ph)>=3:
            d1=ph[-2]['p']-ph[-3]['p']; M['c3_'+('내려옴' if d<0 and d1<=0 else '올라감' if d>0 and d1>=0 else '꺾임')]+=1
        L['beats'].append(z['t']+z['d']-ph[0]['t']); L['notes'].append(len(ph))
        if k+1<len(phrases): L['rest'].append(phrases[k+1][0]['t']-(z['t']+z['d']))
        stable=role(z['p'],*c) in ('R','3','5')
        M['stable']+=stable
        # '하다 만' 끝: 안정음이 아니고 · 짧고(반 박 넘지 않음) · 박 위가 아님
        if not stable and z['d']<=0.55 and pos!='박': M['open']+=1
        if z['d']<=0.55 and pos!='박': M['short_off']+=1
    R={}
    n=M['n'] or 1
    for k in ('R','3','5','7','T','X'): R['끝 음 '+k+' %']=round(100*M['deg_'+k]/n,1)
    R['끝 음이 근음·3·5도 %']=round(100*M['stable']/n,1)
    R['끝 음 길이(박) 가운데']=round(st.median(L['dur']),2) if L['dur'] else None
    R['끝 음이 반 박 이하 %']=round(100*sum(1 for x in L['dur'] if x<=0.55)/len(L['dur']),1) if L['dur'] else None
    R['끝 음이 1박 넘게 %']=round(100*sum(1 for x in L['dur'] if x>=1)/len(L['dur']),1) if L['dur'] else None
    for k in ('박','엇박','사이'): R['끝 자리 '+k+' %']=round(100*M['pos_'+k]/n,1)
    for k in ('걸음↓','걸음↑','같은음','3도↓','3도↑','뜀↓','뜀↑'): R['끝으로 '+k+' %']=round(100*M['last_'+k]/n,1)
    c3=sum(M[x] for x in M if x.startswith('c3_')) or 1
    for k in ('내려옴','올라감','꺾임'): R['끝 세 음 '+k+' %']=round(100*M['c3_'+k]/c3,1)
    R['짧은 엇박 끝 %']=round(100*M['short_off']/n,1)
    R['하다 만 끝(안정음 아님 · 짧음 · 박 아님) %']=round(100*M['open']/n,1)
    R['말 길이(박) 가운데']=round(st.median(L['beats']),1) if L['beats'] else None
    R['말 음 수 가운데']=st.median(L['notes']) if L['notes'] else None
    R['끝 뒤 쉼(박) 가운데']=round(st.median(L['rest']),2) if L['rest'] else None
    R['말 수']=M['n']
    return R
