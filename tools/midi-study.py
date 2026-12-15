#!/usr/bin/env python3
"""midi-study.py — 공부 차수 (12-15 밤, docs/study.md · js/study.js)

실제 밴드 편곡 MIDI 묶음(저장소에 안 올림: '00 INPUT/')에서 드럼 · 베이스 · 컴핑이 무엇을 언제 치는지 센다.
곡의 음은 옮기지 않고, 센 숫자를 보고 사람이(Claude가) js/study.js의 차수에 규칙으로 적는다.

  python3 -I tools/midi-study.py catalog "<MIDI 폴더>" [목록.json]     # 곡마다 장르 짐작 · 빠르기 · 악기 · 솔로 트랙 → 장르별 수
  python3 -I tools/midi-study.py batch "<MIDI 폴더>" 곡1.mid 곡2.mid …  # 차수 하나: 100마디마다 필인 · 크래시, 베이스 투필, 컴핑, 구간 자리

- 장르는 드럼의 8분 뒷박 자리(스윙 비율) · 빠르기 · 파일 이름(보사 곡 이름)으로 짐작한다. 틀릴 수 있어 batch 전에 곡을 고를 때 눈으로 본다.
- 형식 길이(코러스)는 베이스 첫 음의 되풀이로, 구간 첫 마디는 드럼이 아닌 악기가 들어오고 나가는 자리로 짐작한다
  (드럼으로 잡으면 필인 자리를 재는 데 순환이 생긴다). 첫 마디가 분명한 곡만 '구간 자리'에 합친다.
- 크래시를 라이드처럼 계속 치는 곡은 크래시 수에서 뺀다.
"""
import sys, os, struct, collections, json, re, statistics as st

def vlq(b,i):
    v=0
    while True:
        c=b[i]; i+=1; v=(v<<7)|(c&0x7f)
        if c<0x80: return v,i
def load(path):
    b=open(path,'rb').read()
    fmt,ntr,div=struct.unpack('>HHH',b[8:14]); i=14
    notes=[]; tempos=[]; ts=[]; names={}; progs={}; texts=[]
    for tr in range(ntr):
        ln=struct.unpack('>I',b[i+4:i+8])[0]; j=i+8; end=j+ln; i=end; rs=0; t=0; on={}
        while j<end:
            dt,j=vlq(b,j); t+=dt; s=b[j]
            if s==0xFF:
                ty=b[j+1]; l,k=vlq(b,j+2); d=b[k:k+l]; j=k+l
                if ty==0x51: tempos.append((t,60e6/int.from_bytes(d,'big')))
                elif ty==0x58: ts.append((t,d[0],2**d[1]))
                elif ty==3: names[tr]=d.decode('latin1').strip()
                elif ty in (1,5,6): texts.append((t,d.decode('latin1').strip()))
                continue
            if s in (0xF0,0xF7):
                l,k=vlq(b,j+1); j=k+l; continue
            if s&0x80: rs=s; j+=1
            hi=rs&0xF0; ch=rs&0x0F; n=1 if hi in (0xC0,0xD0) else 2
            d=b[j:j+n]; j+=n
            if hi==0xC0: progs[(tr,ch)]=d[0]
            elif hi==0x90 and d[1]>0: on[(ch,d[0])]=(t,d[1])
            elif hi==0x80 or (hi==0x90 and d[1]==0):
                st=on.pop((ch,d[0]),None)
                if st: notes.append(dict(tr=tr,ch=ch,p=d[0],t=st[0],dur=t-st[0],v=st[1],prog=progs.get((tr,ch),0)))
    return dict(div=div,notes=notes,tempos=tempos,ts=ts,names=names,progs=progs,texts=texts)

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

def chorus_len(bass,BAR,nb):
    seq=[None]*nb
    for x in bass:
        b=x['t']//BAR
        if b<nb and seq[b] is None and x['t']%BAR<BAR//8: seq[b]=x['p']%12
    best=None
    for L in (12,16,24,32,34,35,36,40,48,64):
        pairs=[(seq[i],seq[i+L]) for i in range(nb-L) if seq[i] is not None and seq[i+L] is not None]
        if len(pairs)<L: continue
        sc=sum(a==b for a,b in pairs)/len(pairs)
        if best is None or sc>best[1]+0.02: best=(L,sc)
    return best
if __name__=="__main__":
  pass

def catalog(D, save=None):
    out=[]
    def fam(p):
        return ['piano','chrom','organ','guitar','bass','strings','ensemble','brass','reed','pipe','synlead','synpad','synfx','ethnic','perc','sfx'][p//8]
    for f in sorted(os.listdir(D)):
        if not f.endswith('.mid'): continue
        try: m=load(os.path.join(D,f))
        except Exception as e: out.append(dict(f=f,err=str(e)[:40])); continue
        div=m['div']; N=m['notes']
        if not N: out.append(dict(f=f,err='no notes')); continue
        bpm=round(m['tempos'][0][1]) if m['tempos'] else 120
        ts=f"{m['ts'][0][1]}/{m['ts'][0][2]}" if m['ts'] else '4/4'
        bpb=m['ts'][0][1]*4/m['ts'][0][2] if m['ts'] else 4
        BAR=int(div*bpb); bars=max(x['t'] for x in N)//BAR+1
        dr=[x for x in N if x['ch']==9]
        parts=collections.Counter()
        tracks={}
        for x in N:
            if x['ch']==9: continue
            tracks.setdefault((x['tr'],x['ch']),[]).append(x)
        tinfo=[]
        for k,ns in tracks.items():
            nm=m['names'].get(k[0],'')
            tinfo.append(dict(name=nm[:30],prog=ns[0]['prog'],fam=fam(ns[0]['prog']),n=len(ns),lo=min(x['p'] for x in ns),hi=max(x['p'] for x in ns),
                              poly=round(len(ns)/max(1,len({x['t'] for x in ns})),2)))
        # swing measure on drums (and all if no drums)
        src=dr if len(dr)>100 else N
        sw=st=tr=0; human=0
        for x in src:
            r=(x['t']%div)/div
            if 0.6<=r<=0.78: sw+=1
            elif 0.45<=r<0.55: st+=1
            elif 0.3<=r<0.37: tr+=1
            if 0.03<r<0.2 or 0.8<r<0.97: human+=1
        swing = sw/(sw+st) if sw+st>20 else None
        # drum traits
        def cnt(pitches,pos):
            return sum(1 for x in dr if x['p'] in pitches and round(((x['t']%div)/div)*4)/4==pos[1] and ((x['t']%BAR)//div)==pos[0])
        side=sum(1 for x in dr if x['p']==37); ride=sum(1 for x in dr if x['p'] in (51,59,53)); hh=sum(1 for x in dr if x['p'] in (42,44,46))
        snare24=sum(1 for x in dr if x['p'] in (38,40) and (x['t']%BAR)//div in (1,3) and (x['t']%div)<div*0.1 and x['v']>=80)
        shaker=sum(1 for x in dr if x['p'] in (69,70,82,54))
        conga=sum(1 for x in dr if x['p'] in (60,61,62,63,64,65,66,75,76,77))
        low=f.lower()
        style=None
        kw={'bossa':['bossa','ipanema','jobim','insensitive','corcovado','wave','desafinado','one_note_samba','meditation','dindi','samba','girl_from','quiet_nights','triste','agua','so_danco','chega','manha'],
            'latin':['mambo','cha_cha','salsa','tango','rumba','latin','bolero','cuban']}
        if ts.startswith('3/'): style='waltz'
        elif any(k in low for k in kw['bossa']): style='bossa'
        elif any(k in low for k in kw['latin']): style='latin'
        if style is None:
            if swing is not None and swing>0.6: style='swing'
            elif swing is not None and swing<0.4:
                style='straight'
            else: style='mixed'
        if style=='swing':
            style='ballad' if bpm<=90 else 'swing-fast' if bpm>=200 else 'swing'
        if style=='straight':
            style='straight-ballad' if bpm<=90 else 'bossa/latin?' if (conga+shaker+side)>len(dr)*0.15 else 'straight'
        solo=[t['name'] for t in tinfo if re.search(r'solo|impro|ad.?lib',t['name'],re.I)]
        arr=re.sub(r'\.mid$','',f).split('_')[-1].split('-')[-1]
        out.append(dict(f=f,bpm=bpm,ts=ts,bars=bars,style=style,swing=round(swing,2) if swing is not None else None,
                        drums=len(dr),bass=sum(t['n'] for t in tinfo if t['fam']=='bass'),
                        comp=sum(t['n'] for t in tinfo if t['fam'] in('piano','guitar','organ','chrom') and t['poly']>=1.8),
                        human=round(human/len(src),2),solo=solo,arr=arr,kar='kar' in low,tracks=tinfo))

    if save: json.dump(out,open(save,'w'),ensure_ascii=False,indent=0)
    ok=[o for o in out if 'err' not in o]
    print('파일',len(out),'읽음',len(ok))
    full=[o for o in ok if o['drums']>200 and o['bass']>100 and o['comp']>100]
    print('밴드 다 있음(드럼·베이스·컴핑)',len(full))
    c=collections.Counter(o['style'] for o in full); print('장르(밴드 다 있음):',c.most_common())
    c2=collections.Counter(o['style'] for o in ok); print('장르(전체):',c2.most_common())
    print('솔로 트랙 있음:',sum(1 for o in full if o['solo']), collections.Counter(o['style'] for o in full if o['solo']).most_common())
    print('사람이 친 박자(human>0.25):',sum(1 for o in full if o['human']>0.25))
    print('편곡자 top:',collections.Counter(o['arr'] for o in full).most_common(12))


def batch(D, files):
    CRASH={49,57,52,55}; TOMS={41,43,45,47,48,50}; SN={38,40}; KICK={35,36}; RIDE={51,59,53}; HH={42,44,46}
    OUT={}
    for f in files:
        r=roles(os.path.join(D,f)); div=r['div']; BAR=r['BAR']; dr=r['drums']; N=r['m']['notes']
        nb=max(x['t'] for x in N)//BAR+1
        bass=r['bass']['notes'] if r['bass'] else []
        band0=min(x['t'] for x in bass)//BAR if bass else 0
        # non-drum activity vector per bar per track
        trk=sorted({(x['tr'],x['ch']) for x in N if x['ch']!=9})
        vec={b:collections.Counter() for b in range(nb)}
        for x in N:
            if x['ch']!=9: vec[x['t']//BAR][(x['tr'],x['ch'])]+=1
        def change(b):
            a=vec.get(b-1,{}); c=vec.get(b,{})
            s=0
            for k in trk:
                x,y=a.get(k,0),c.get(k,0)
                if (x==0)!=(y==0): s+=1          # track enters/leaves
            return s
        L=chorus_len(bass,BAR,nb); SEC=12 if L and L[0] in (12,24,48) else 8
        sc=[sum(change(b) for b in range(band0+o,nb,SEC)) / max(1,len(range(band0+o,nb,SEC))) for o in range(SEC)]
        o=max(range(SEC),key=lambda i:sc[i]); ph=(band0+o)%SEC
        srt=sorted(sc,reverse=True); clear=srt[0]>=1.4*srt[1]
        pos=lambda b:(b-ph)%SEC
        per=collections.defaultdict(collections.Counter)
        for x in dr:
            b=x['t']//BAR; p=x['p']
            g='crash' if p in CRASH else 'tom' if p in TOMS else 'sn' if p in SN else 'kick' if p in KICK else 'ride' if p in RIDE else 'hh' if p in HH else 'other'
            per[b][g]+=1
            if g=='crash' and x['t']%BAR<div*0.2: per[b]['crash1']+=1
        bars=[b for b in range(band0,nb) if per[b]]
        crashride = sum(1 for b in bars if per[b]['crash']>=3) > len(bars)*0.2
        act=[per[b]['sn']+per[b]['tom']+per[b]['kick'] for b in bars]
        med=st.median(act) if act else 0
        fills=[b for b in bars if act[bars.index(b)]>=med+4 or per[b]['tom']>=2]
        # crash accents: crash on beat 1 and previous bar had no crash on beat 1; skip crash-ride songs
        crashes=[] if crashride else [b for b in bars if per[b]['crash1'] and not per[b-1]['crash1']]
        # bass feel
        bfeel={}
        for b in range(band0,nb):
            beats={(x['t']%BAR)//div for x in bass if x['t']//BAR==b and x['t']%div<div*0.15}
            bfeel[b]='walk' if len(beats)>=4 else 'two' if beats and beats<={0,2} else 'other'
        sw=[]; prev=None
        for b in range(band0,nb):
            fb=bfeel[b]
            if fb in('walk','two'):
                if prev and fb!=prev: sw.append((prev+'>'+fb,pos(b)))
                prev=fb
        comp=r['comp']['notes'] if r['comp'] else []
        hits=collections.defaultdict(set)
        for x in comp: hits[x['t']//BAR].add(x['t'])
        cpb=[len(hits[b]) for b in range(band0,nb)]
        slots=collections.Counter()
        for b in range(band0,nb):
            for t in hits[b]:
                q=(t%div)/div; bt=(t%BAR)//div+1
                slots[f'{bt}' if q<0.15 else f'{bt}+' if 0.55<=q<=0.8 else 'x']+=1
        tot=sum(slots.values()) or 1
        OUT[f]=dict(SEC=SEC,clear=clear,L=L[0] if L else None,nb=nb-band0,phase_score=[round(s,2) for s in sc],o=o,crashride=crashride,
            fills=len(fills),fillpos=dict(collections.Counter(pos(b) for b in fills)),
            crash=len(crashes),crashpos=dict(collections.Counter(pos(b) for b in crashes)),
            two=sum(v=='two' for v in bfeel.values()),walk=sum(v=='walk' for v in bfeel.values()),
            swpos=dict(collections.Counter(p for _,p in sw)),nsw=len(sw),
            cpb=round(sum(cpb)/len(cpb),2),cempty=round(cpb.count(0)/len(cpb),2),
            cdur=round(st.median([x['dur']/div for x in comp]),2) if comp else None,
            slot={k:round(v/tot,2) for k,v in slots.most_common()},comp_prog=r['comp']['prog'] if r['comp'] else None)

    med=lambda xs: round(st.median(xs),1)
    for f,v in OUT.items():
        v['fill100']=round(100*v['fills']/v['nb'],1); v['crash100']=round(100*v['crash']/v['nb'],1)
        v['twoShare']=round(v['two']/max(1,v['two']+v['walk']),2)
    P=lambda key:sum((collections.Counter(v[key]) for v in OUT.values()),collections.Counter())
    print('\n== 자리가 분명한 곡만 합침')
    for SEC in (8,12):
        vs=[v for v in OUT.values() if v['SEC']==SEC and v['clear']]
        print(' 구간',SEC,'마디 곡',len(vs))
        for key in ('fillpos','crashpos','swpos'):
            c=sum((collections.Counter({int(k):n for k,n in v[key].items()}) for v in vs),collections.Counter()); t=sum(c.values()) or 1
            print('  ',key,t,{k:round(c[k]/t,2) for k in range(SEC)})
    print('\n== 100마디당')
    for f,v in OUT.items(): print(f'  {f[:30]:30} L{v["L"]} 분명{v["clear"]}  필인 {100*v["fills"]/v["nb"]:5.1f}  크래시 {100*v["crash"]/v["nb"]:5.1f}  {"(크래시를 라이드로)" if v["crashride"] else ""}  베이스 투필 {v["two"]/(v["two"]+v["walk"]):.0%}  컴핑 {v["cpb"]}/마디 빈마디 {v["cempty"]:.0%}')

    vs=list(OUT.values())
    print('\n== 가운데값 (곡',len(vs),')')
    print('  필인/100마디',med([v['fill100'] for v in vs]),' 크래시/100마디',med([v['crash100'] for v in vs if not v['crashride']]),
          ' 투필',med([v['twoShare'] for v in vs]),' 컴핑/마디',med([v['cpb'] for v in vs]),' 컴핑 빈 마디',med([v['cempty'] for v in vs]))
    return OUT

if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in ('catalog','batch'):
        print(__doc__); sys.exit(1)
    if sys.argv[1]=='catalog': catalog(sys.argv[2], sys.argv[3] if len(sys.argv)>3 else None)
    else: batch(sys.argv[2], sys.argv[3:])
