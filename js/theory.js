// Notes, keys and left-hand positions for violin, viola and cello. No DOM, so it can be tested in node.
(function(g){
const L='CDEFGAB',NAT=[0,2,4,5,7,9,11];
// a note is {d: diatonic step counted from C0, a: accidental -1/0/1}
const midi=n=>12*(Math.floor(n.d/7)+1)+NAT[((n.d%7)+7)%7]+n.a;
const letter=n=>L[((n.d%7)+7)%7],oct=n=>Math.floor(n.d/7);
const name=n=>letter(n)+(n.a===1?'♯':n.a===-1?'♭':n.a===2?'𝄪':n.a===-2?'𝄫':'');
const full=n=>name(n)+oct(n);
const note=s=>{const m=s.match(/^([A-G])([#b]?)(-?\d)$/);return{d:L.indexOf(m[1])+7*+m[3],a:m[2]==='#'?1:m[2]==='b'?-1:0}};
const hz=(m,a4=440)=>a4*Math.pow(2,(m-69)/12);
const INST={
  violin:{name:'Violin',strings:['G3','D4','A4','E5'].map(note),clef:'treble',positions:[1,2,3,4,5,6,7]},
  viola:{name:'Viola',strings:['C3','G3','D4','A4'].map(note),clef:'alto',positions:[1,2,3,4,5,6,7]},
  cello:{name:'Cello',strings:['C2','G2','D3','A3'].map(note),clef:'bass',positions:['half',1,2,3,4]}
};
const KEYS=[['C',0,'C major, A minor'],['G',1,'G major, E minor'],['D',2,'D major, B minor'],['A',3,'A major, F♯ minor'],['E',4,'E major, C♯ minor'],['B',5,'B major, G♯ minor'],['F#',6,'F♯ (G♭) major, D♯ (E♭) minor'],['F',-1,'F major, D minor'],['Bb',-2,'B♭ major, G minor'],['Eb',-3,'E♭ major, C minor'],['Ab',-4,'A♭ major, F minor'],['Db',-5,'D♭ major, B♭ minor']];
const SHARPS='FCGDAEB',FLATS='BEADGCF';
// accidental a letter takes in a key with n sharps (negative = flats)
const inKey=(d,n)=>{const l=L[((d%7)+7)%7];return n>0?(SHARPS.slice(0,n).includes(l)?1:0):(FLATS.slice(0,-n).includes(l)?-1:0)};
const spelled=(d,n)=>({d,a:inKey(d,n)});
// usual names for the five black keys when no key is chosen: C# Eb F# G# Bb
function common(m,flat){
  const pc=((m%12)+12)%12,o=Math.floor(m/12)-1,i=NAT.indexOf(pc);
  if(i>=0)return{d:i+7*o,a:0};
  const sharp=NAT.indexOf(pc-1);
  return flat||(flat===undefined&&(pc===3||pc===10))?{d:sharp+1+7*o,a:-1}:{d:sharp+7*o,a:1};
}
// ---- violin and viola: the finger follows the letter. In 1st position the letter after the open string is finger 1 ----
function highStrings(inst,pos,key){
  return INST[inst].strings.map(open=>{
    const o=midi(open),out=[],d0=open.d+pos-1;
    if(key!==null){
      for(let f=1;f<=4;f++){const n=spelled(d0+f,key);out.push({n,s:midi(n)-o,f})}
    }else{
      const nat=[1,2,3,4].map(f=>midi({d:d0+f,a:0})-o);
      const low='CF'.includes(letter({d:d0+1,a:0}))?0:1; // no F♭ or C♭: beginners know them as E and B
      for(let s=Math.max(1,nat[0]-low);s<=nat[3];s++){
        let f=nat.indexOf(s)+1,n;
        if(f)n={d:d0+f,a:0};
        else if(s<nat[0]){f=1;n={d:d0+1,a:-1}}
        else{n=common(o+s);f=n.d-d0}
        out.push({n,s,f});
      }
    }
    return out;
  });
}
// ---- cello: four fingers a half step apart, with a stretch of one more half step back or forward ----
const BASES={half:[1],1:[2],2:[3,4],3:[5,6],4:[7]};
const FRAMES=[{r:'closed',at:[0,1,2,3]},{r:'back',at:[-1,1,2,3]},{r:'forward',at:[0,2,3,4]}];
function celloString(open,pos,key){
  const o=midi(open);
  if(key===null){
    const b=BASES[pos][0],out=[];
    if(b>1)out.push({n:common(o+b-1),s:b-1,f:1,x:'back'});
    for(let i=0;i<4;i++)out.push({n:common(o+b+i),s:b+i,f:i+1});
    out.push({n:common(o+b+4),s:b+4,f:4,x:'forward'});
    return out;
  }
  const scale=[];for(let d=open.d;d<open.d+9;d++){const n=spelled(d,key),s=midi(n)-o;if(s>0)scale.push({n,s})}
  let best=null;
  for(const b of BASES[pos])for(const fr of FRAMES){
    if(b+fr.at[0]<1)continue;
    const hit=scale.filter(k=>fr.at.includes(k.s-b)),score=hit.length*10-(fr.r==='closed'?0:2)-(b===BASES[pos][0]?0:1);
    if(!best||score>best.score)best={b,fr,hit,score};
  }
  const out=best.hit.map(k=>({...k,f:best.fr.at.indexOf(k.s-best.b)+1,...(best.fr.r!=='closed'?{x:best.fr.r}:{})}));
  // notes of the key that need a different hand shape in this position
  for(const k of scale){const i=k.s-best.b;if(i>=-1&&i<=4&&!out.some(p=>p.s===k.s)){const fr=FRAMES.find(r=>r.at.includes(i)&&best.b+r.at[0]>=1);if(fr)out.push({...k,f:fr.at.indexOf(i)+1,x:fr.r,move:true})}}
  return out.sort((a,b)=>a.s-b.s);
}
function places(inst,pos,key){
  const I=INST[inst];
  if(pos==='all')return I.strings.map(open=>{const o=midi(open),out=[];
    if(key===null)for(let s=1;s<=12;s++)out.push({n:common(o+s),s});
    else for(let d=open.d;d<=open.d+8;d++){const n=spelled(d,key),s=midi(n)-o;if(s>0&&s<=12)out.push({n,s})}
    return out});
  return inst==='cello'?I.strings.map(o=>celloString(o,pos,key)):highStrings(inst,pos,key);
}
const openIn=(open,key)=>key===null||inKey(open.d,key)===open.a;
// the other everyday name for the same sound
function twin(n){const m=midi(n);if(n.a===1)return common(m,true);if(n.a===-1)return common(m,false);return null}
// where a sounding pitch sits on the board: used by nothing yet, kept for a later microphone feature
function nearest(inst,f,a4=440){const m=69+12*Math.log2(f/a4),r=Math.round(m);return{midi:r,cents:Math.round((m-r)*100),spots:INST[inst].strings.map((o,i)=>({string:i,s:r-midi(o)})).filter(p=>p.s>=0&&p.s<=19)}}
const api={INST,KEYS,midi,name,full,note,oct,letter,hz,places,openIn,twin,nearest,common,BASES};
if(typeof module!=='undefined')module.exports=api;else g.Theory=api;
})(this);
