"""MIDI 읽기 (음 · 빠르기 · 박자 · 트랙 이름) — 공부 차수, docs/study.md"""
import struct, collections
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
