/* 잼 파트너를 앱과 같은 설정(켜 둔 단어 · 타겟음 자동)으로 지어 JSON으로 (공부 2차, docs/study.md). STUDY='{…}' OUT=파일 node tools/study/jamdump.js */
['theory','fretboard','presets','lines','draft','song','licks','jamdata','jam'].forEach(f=>require(require('path').join(__dirname,'..','..','js',f+'.js')));
const {Song,presets:PR,jam:JAM}=globalThis.TT; const mod=(n,m)=>((n%m)+m)%m;
const rngOf=(seed)=>()=>{seed|=0;seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
const KC={pc:0,mode:'major'}; const P=(id)=>[PR.byId(id).text,PR.byId(id).key];
const SONGS=[['ii-V-I','| Dm7 | G7 | Cmaj7 | Cmaj7 |',KC,140],['blues',...P('blues-bird'),120],['aaba',...P('aaba-standard'),160],['minor16',...P('minor-16'),100],['rhythm',...P('rhythm-changes'),200]];
const out=[];
for(const [name,text,key,bpm] of SONGS){
  const song=Song.fromProgression({text,key}); const n=song.barSlots(song.barsTotal-1)[1]+1; const chart=[];
  for(let i=0;i<n;i++){const v=song.view(i);for(let b=0;b<v.beats;b++)chart.push({chord:v.chord,key:v.key,start:b===0,beatInBar:chart.length%4});}
  for(let seed=1;seed<=6;seed++){
    const habits=[].concat(...JAM.MUSEUM.filter(h=>!h.auto).map(h=>h.family||[h.id]));
    const dials=()=>({noTech:true,endTonic:true,habits,targets:['3','7'],levels:{pos:2,auto:true}});
    const at=b=>{const x=chart[mod(b,chart.length)];return Object.assign({},x,{chord:Object.assign({},x.chord,{autoTgt:['3','7']})});};
    if(process.env.STUDY) JAM.setStudy&&JAM.setStudy(JSON.parse(process.env.STUDY));
    const ses=JAM.create({at,from:0,bpm:()=>bpm,rng:rngOf(seed*7919),styles:true,cycle:chart.length,dials});
    const total=Math.max(chart.length*4,128);
    for(let b=0;b<total;b++) ses.notesAt(b,{swing:0.64});
    const chordAt=(beat)=>{const c=chart[mod(beat,chart.length)].chord; return {r:c.rootPc,iv:c.tones.map(t=>t.semis),sym:c.symbol};};
    ses.log.filter(p=>p.notes[0].tick<total*JAM.TPB).forEach(p=>{
      out.push({song:name,seed,notes:p.notes.map(x=>({t:x.tick/JAM.TPB,d:x.len/JAM.TPB,p:x.midi,ch:chordAt(Math.floor(x.tick/JAM.TPB))})),
        nextCh:null});
    });
    // chord changes list
    out.push({song:name,seed,changes:chart.map((c,i)=>i).filter(i=>i===0||chart[i].chord.symbol!==chart[i-1].chord.symbol),W:chart.length,total,chart:chart.map(c=>({r:c.chord.rootPc,iv:c.chord.tones.map(t=>t.semis)}))});
  }
}
require('fs').writeFileSync(process.env.OUT||'jamout.json',JSON.stringify(out));
console.log('phrases',out.filter(o=>o.notes).length);
