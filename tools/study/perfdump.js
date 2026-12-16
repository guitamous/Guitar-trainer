/* 연주자 모드 그대로 (공부 3차, docs/study.md): 판(arrange) → at()에 판 정보(리듬 칸 · 스톱 · 같이 들어가는 1박 · 음역) → 잼 파트너의 말을 JSON으로.
 * SWON=1(스윙 단어 켬) OUT=파일 STUDY=none(배운 것 끔) | STUDYJSON='{…}'(잼 규칙을 직접) | 기본은 배운 것 다 · JS=js 폴더(계수기를 단 사본을 쓸 때) · SEEDS=씨앗 수
 *   VOICE=swing(25차 말투) · CTX='swing|bebop|mid'(공부의 뼈대: 그 맥락의 손잡이 js/knobsets.js를 덮음, 앱의 연주자 모드와 같게)
 *   node tools/study/perfdump.js → python3 -I tools/study/endcmp.py "<MIDI 폴더>" <json>… */
const path=require('path'); const JS=process.env.JS||path.join(__dirname,'..','..','js');
['theory','fretboard','presets','lines','draft','song','licks','jamdata','jam','scene','comp','arrange','study'].forEach(f=>require(path.join(JS,f+'.js')));
if(process.env.CTX) require(path.join(JS,'knobsets.js')); // 맥락을 줄 때만 (번역기가 돌며 이 파일을 고쳐 쓰는 동안 읽지 않게)
const {Song,presets:PR,jam:JAM,arrange:A,study:ST}=globalThis.TT; const mod=(n,m)=>((n%m)+m)%m;
const rngOf=(seed)=>()=>{seed|=0;seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
const KC={pc:0,mode:'major'}; const P=(id)=>[PR.byId(id).text,PR.byId(id).key];
const SONGS=[['ii-V-I','| Dm7 | G7 | Cmaj7 | Cmaj7 |',KC,140],['blues',...P('blues-bird'),120],['aaba',...P('aaba-standard'),160],['minor16',...P('minor-16'),100],['rhythm',...P('rhythm-changes'),200]];
const rules = process.env.STUDY==='none'? null : (process.env.STUDYJSON? JSON.parse(process.env.STUDYJSON) : ST.all(process.env.VOICE||null,process.env.CTX||null).rules.jam);
const out=[]; const seeds=+(process.env.SEEDS||4); const seed0=+(process.env.SEED0||0); // SEED0: 씨앗을 이만큼 밀어서 (번역기 검사: 맞출 때 안 쓴 씨앗)
for(const [name,text,key,bpm0] of SONGS){ const bpm=+process.env.BPM||bpm0; // BPM=빠르기를 모두 이것으로 (11차: 발라드 빠르기)
  const song=Song.fromProgression({text,key}); const n=song.barSlots(song.barsTotal-1)[1]+1; const chart=[];
  for(let i=0;i<n;i++){const v=song.view(i);for(let b=0;b<v.beats;b++)chart.push({chord:v.chord,key:v.key,start:b===0,beatInBar:chart.length%4});}
  const W=chart.length, C=W/4, total=Math.max(W*4,256);
  for(let seed=seed0+1;seed<=seed0+seeds;seed++){
    const prng=rngOf(seed*131+7); const plans=[]; let prev=null,s=0;
    const AR=process.env.STUDY==='none'?{}:(ST.all(process.env.VOICE||null).rules.arrange||{}); // 판의 공부 규칙 (8차 줄거리 무게 · 11차 느린 곡 칸)
    while(s<total/4+40){const p=A.planStory({start:s,C,bpm,family:'jazz',soloOn:true,prev,first:!prev,storyMul:AR.storyMul||null,rhyShift:AR.rhyShift||null,sceneFill:AR.sceneFill||null,roleBands:AR.roleBands||null,slowBands:AR.slowBands||null,rhyNames:AR.rhyNames||null},prng);plans.push(p);prev=p;s=p.end;}
    const pbar=(bar)=>{for(const p of plans) if(bar>=p.start&&bar<p.end) return A.barAt(p,bar); return null;};
    const habits=[].concat(...JAM.MUSEUM.filter(h=>!h.auto || (process.env.SWON && h.swing)).map(h=>h.family||[h.id])); // SWON=1: 23차 스윙 단어도 켠다
    const at=(abs)=>{const x=chart[mod(abs,W)]; const bar=Math.floor(abs/4); const pb=pbar(bar);
      return {chord:Object.assign({},x.chord,{autoTgt:['3','7']}),key:x.key,start:x.start,beatInBar:x.beatInBar,stop:!!pb&&!!pb.stop,land:x.beatInBar===0&&!!pb&&!!pb.land,shift:0,compShift:0,lift:pb?pb.lift:0,rhythm:pb?pb.rhythm:null,autoPos:null};};
    const ses=JAM.create({at,from:0,bpm:()=>bpm,rng:rngOf(seed*7919),styles:true,cycle:W,dials:()=>({study:rules,noTech:true,endTonic:true,habits,targets:['3','7'],levels:{pos:2,auto:true}})});
    for(let b=0;b<total;b++) ses.notesAt(b,{swing:0.64});
    const chordAt=(beat)=>{const c=chart[mod(beat,W)].chord; return {r:c.rootPc,iv:c.tones.map(t=>t.semis)};};
    ses.log.filter(p=>p.notes[0].tick<total*JAM.TPB).forEach(p=>{
      out.push({song:name,seed,bpm,role:(pbar(Math.floor(p.notes[0].tick/JAM.TPB/4))||{}).role||null,mode:p.mode||null,echo:p.echo?p.echo.k:0,motif:!!p.motif,whole:!!p.whole,seq:(p.seq||[]).length,sent:p.sent||null,level:p.level,why:p.why||null,fin:!!p.fin,notes:p.notes.map(x=>({t:x.tick/JAM.TPB,d:x.len/JAM.TPB,p:x.midi,strong:!!x.strong,kind:x.kind,wd:x.wd?x.wd.id:null,ch:chordAt(Math.floor(x.tick/JAM.TPB))}))});
    });
  }
}
require('fs').writeFileSync(process.env.OUT||'perf.json',JSON.stringify(out));
console.log('phrases',out.length,'dbg',JSON.stringify(globalThis.__DBG||{}));
