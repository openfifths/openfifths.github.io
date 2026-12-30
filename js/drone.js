(function(){
const N=['C','C♯ / D♭','D','E♭ / D♯','E','F','F♯ / G♭','G','A♭ / G♯','A','B♭ / A♯','B'],LAB=N;
let st=Object.assign({n:2,o:3,fifth:false,oct:false,tone:'bowed',vol:80},Store.get('drone',{})),live=null;
// cello for the low octaves, violin for the high ones
const inst=()=>st.tone==='soft'?null:st.o<4?'cello':'violin';
const root=()=>Theory.hz(12*(st.o+1)+st.n,A4.v);
// the fifth is the pure 3:2 one, so it does not waver against the drone
const parts=()=>({root:root(),...(st.fifth?{fifth:root()*1.5}:{}),...(st.oct?{oct:root()*2}:{})});
function sync(){
  if(inst())Sound.warm(inst());
  const want=live?parts():{};
  if(live)for(const k in live.v)if(!(k in want)||live.inst!==inst()){live.v[k].stop();delete live.v[k]}
  if(live){live.inst=inst();for(const k in want)live.v[k]?live.v[k].freq(want[k]):live.v[k]=Sound.hold(want[k],{inst:inst(),gain:k==='root'?.8:.42})}
  Store.set('drone',st);
  $$('#notes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===st.n));$$('#octs button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.o===st.o));$$('#tones button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===st.tone));
  $('#go').textContent=live?'Stop':'Start drone';$('#go').classList.toggle('stop',!!live);
  $('#name').innerHTML=`<b>${N[st.n].split(' ')[0]}</b><span>${pretty(root())}${st.fifth?` with ${N[(st.n+7)%12].split(' ')[0]} above`:''}</span>`;
  document.body.classList.toggle('sounding',!!live);
}
$('#notes').innerHTML=LAB.map((t,i)=>`<button data-n="${i}" style="--n:${i}" class="${t.length>1?'blk':''}">${t.includes('/')?t.split(' / ').map(x=>`<span>${x}</span>`).join(''):t}</button>`).join('');
$('#notes').onclick=e=>{const b=e.target.closest('button');if(b){st.n=+b.dataset.n;sync()}};
$('#octs').onclick=e=>{const b=e.target.closest('button');if(b){st.o=+b.dataset.o;sync()}};
$('#tones').onclick=e=>{const b=e.target.closest('button');if(b){st.tone=b.dataset.t;sync()}};
$('#fifth').checked=st.fifth;$('#oct').checked=st.oct;$('#vol').value=st.vol;Sound.volume(st.vol/100);
$('#fifth').onchange=e=>{st.fifth=e.target.checked;sync()};$('#oct').onchange=e=>{st.oct=e.target.checked;sync()};
$('#vol').oninput=e=>{st.vol=+e.target.value;Sound.volume(st.vol/100);Store.set('drone',st)};
function toggle(){if(live){Object.values(live.v).forEach(v=>v.stop());live=null}else live={v:{},inst:inst()};sync()}
$('#go').onclick=toggle;
document.addEventListener('keydown',e=>{if(e.key===' '&&!/INPUT|SELECT|BUTTON|A/.test(e.target.tagName)){e.preventDefault();toggle()}});
A4.fns.push(sync);sync();
// a ring that waves faster for higher notes; each added note draws its own ring
{const cv=$('#wave'),g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let amp=0,last=0,idle=0;
const draw=now=>{requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden)return;amp+=((live?1:0)-amp)*Math.min(1,dt*4);const w=cv.clientWidth;if(!live&&amp<.004){if(idle===w)return;idle=w}else idle=0;
  const q=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*q)){cv.width=cv.height=Math.round(w*q)}g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,w);g.translate(w/2,w/2);
  const p=parts(),ks=Object.keys(p);ks.forEach((k,j)=>{const n=Math.round(5+7*Math.log2(p[k]/60)),R=w*(.315-j*.022);for(let e=0;e<3;e++){g.beginPath();for(let a=0;a<=360;a++){const t=a*Math.PI/180,r=R+amp*w*.013*Math.sin(n*t)*Math.cos((still?0:now*.012)+e*.9+j);g.lineTo(Math.cos(t)*r,Math.sin(t)*r)}g.closePath();g.strokeStyle=j?`rgba(150,185,255,${.18+.4*amp-e*.12})`:`rgba(255,179,71,${.28+.6*amp-e*.2})`;g.lineWidth=e?1.2:2.4;g.stroke()}})};requestAnimationFrame(draw)}
window.DroneTest={parts,get live(){return live}};
})();
