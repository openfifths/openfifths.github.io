// Notes are recordings of real instruments, brought to exact pitch and looped. The microphone is never opened.
const Sound=(()=>{
  const root=document.currentScript.src.replace(/js\/sound\.js.*$/,''),bank={},loads={},bufs=new Map();
  let ctx,out,vol=.8,turn=0,last=null;
  const TONE=[1,.35,.18,.06],waves=new WeakMap(); // the plain tone, also the fallback if recordings fail to load
  function wave(c){let w=waves.get(c);if(!w){const re=new Float32Array(TONE.length+1),im=new Float32Array(TONE.length+1);TONE.forEach((v,i)=>im[i+1]=v);waves.set(c,w=c.createPeriodicWave(re,im))}return w}
  // the recordings are about 2 MB in all, so each instrument loads only on the pages that use it
  function load(inst){return loads[inst]??=new Promise(done=>{const s=document.createElement('script');s.src=root+'samples/'+inst+'.js';s.onload=()=>done(!!bank[inst]);s.onerror=()=>done(false);document.head.append(s)})}
  function buffer(x){if(!bufs.has(x)){const b=atob(x.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);bufs.set(x,new OfflineAudioContext(1,1,44100).decodeAudioData(u.buffer).then(v=>x.buf=v))}return bufs.get(x)}
  // nearest recording, on the asked string when there is one
  function find(inst,f,str){const m=69+12*Math.log2(f/440),l=bank[inst]||[],on=str===undefined?l:l.filter(x=>x.s===str);let b=null;for(const x of on)if(!b||Math.abs(x.m-m)<Math.abs(b.m-m)-.01)b=x;return b}
  async function prepare(inst,f,str){if(!inst||!await load(inst))return null;const x=find(inst,f,str);if(!x)return null;try{await buffer(x);return x}catch(e){return null}}
  function warm(inst){load(inst).then(async ok=>{if(ok)for(const x of bank[inst])try{await buffer(x)}catch(e){}})}
  // one sounding note. x is a prepared recording, or null for the plain tone
  function voice(c,dest,f,x,{gain=.8,at=c.currentTime,len=0}={}){
    const g=c.createGain();let n,set;
    if(x){n=c.createBufferSource();n.buffer=x.buf;n.loop=true;n.loopStart=x.a;n.loopEnd=x.a+x.l;const base=440*Math.pow(2,(x.m-69)/12);set=(v,t)=>t?n.playbackRate.setTargetAtTime(v/base,t,.012):n.playbackRate.value=v/base;gain*=Math.min(1.15,Math.pow(500/f,.22))}
    else{n=c.createOscillator();n.setPeriodicWave(wave(c));set=(v,t)=>t?n.frequency.setTargetAtTime(v,t,.012):n.frequency.value=v;gain*=.4}
    set(f);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+(x?.006:.05));n.connect(g).connect(dest);n.start(at);
    if(len){g.gain.setValueAtTime(gain,at+len);g.gain.setTargetAtTime(0,at+len,.07);n.stop(at+len+.5)}
    return{x,freq:v=>set(v,c.currentTime),stop(slow=.05){const t=c.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,slow);n.stop(t+slow*8)}};
  }
  function ready(){
    if(!ctx){
      ctx=new(window.AudioContext||window.webkitAudioContext)();out=ctx.createGain();out.gain.value=vol;
      const k=ctx.createDynamicsCompressor();k.threshold.value=-8;out.connect(k).connect(ctx.destination);
      // the recordings are very dry; a little room around them
      const n=Math.floor(ctx.sampleRate*.9),ir=ctx.createBuffer(2,n,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){lp+=.35*(Math.random()*2-1-lp);d[i]=lp*Math.exp(-6*i/n)*(i<n*.012?0:1)}}
      const r=ctx.createConvolver(),w=ctx.createGain();r.buffer=ir;w.gain.value=.22;out.connect(r).connect(w).connect(k);
    }
    if(ctx.state!=='running')ctx.resume();return ctx;
  }
  return{
    voice,prepare,find,bank,warm,add(inst,l){bank[inst]=l},get ctx(){return ctx},
    // one short note; a new one cuts off the last
    async play(f,{inst,str}={},len=1.7){const c=ready(),me=++turn,x=await prepare(inst,f,str);if(me!==turn)return;last?.stop();last=voice(c,out,f,x,{len})},
    // a note that lasts until stop(); freq() glides, or moves to a better recording when the note changes
    hold(f,{inst,str,gain=.8}={}){
      const c=ready();let v=null,want=f,off=false,job=0;
      const go=async()=>{const me=++job,x=await prepare(inst,want,str);if(off||me!==job)return;if(v&&v.x===x)return v.freq(want);v?.stop(.06);v=voice(c,out,want,x,{gain})};
      go();return{freq(n){want=n;go()},stop(){off=true;v?.stop()},get x(){return v?.x}};
    },
    volume(n){vol=n;if(out)out.gain.setTargetAtTime(n,ctx.currentTime,.02)},
    hush(){turn++;last?.stop();last=null}
  };
})();
