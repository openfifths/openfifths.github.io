// The violin on the home page. Press a string and it sounds for as long as you hold it; slide to change the note.
(function(){
const T=Theory,box=$('#fiddle'),cv=$('#air'),g=cv.getContext('2d'),bow=$('#bow'),tag=$('#tag'),card=$('#note'),O=T.INST.violin.strings.map(T.midi),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const F1=T.places('violin',1,null),TOP=19; // highest stopped note offered on each string
let D,k=1,ox=0,oy=0,P=[],hot=null,held=null,amp=0,ring=null,phase=.45,dir=1,seen=true,drawn=0,demo=0;
const L=n=>P[held?held.i:n];
function fit(){
  const w=box.clientWidth,h=box.clientHeight,small=w<=820;D=STRINGS[small?'tall':'wide'];const at=small?[.5,.5]:[.5,.62];
  k=Math.max(w/D.w,h/D.h);ox=(w-D.w*k)*at[0];oy=(h-D.h*k)*at[1];if(small){k=w/D.w;ox=0;oy=$('picture img',box).offsetTop}const q=Math.min(2,devicePixelRatio||1);cv.width=w*q;cv.height=h*q;g.setTransform(q,0,0,q,0,0);
  const pt=([x,y])=>[ox+x*D.w*k,oy+y*D.h*k];P=D.strings.map(s=>({nut:pt(s.nut),bridge:pt(s.bridge),bow:pt(s.bow),end:pt(s.end),pts:s.pts.map(pt)}));
  bow.style.width=77*D.cm*k+'px';drawn=0;place();
}
// which string and which half step is under the pointer
function find(x,y,loose){
  let b=null;P.forEach((s,i)=>{const dx=s.bridge[0]-s.nut[0],dy=s.bridge[1]-s.nut[1],l=Math.hypot(dx,dy),t=((x-s.nut[0])*dx+(y-s.nut[1])*dy)/l/l,d=Math.abs((x-s.nut[0])*dy-(y-s.nut[1])*dx)/l;if(t>-.03&&t<1.1&&(!b||d<b.d))b={i,t,d,l}});
  if(!b)return null;const gap=Math.abs((P[3].bow[0]-P[0].bow[0])*(P[0].bridge[1]-P[0].nut[1])-(P[3].bow[1]-P[0].bow[1])*(P[0].bridge[0]-P[0].nut[0]))/b.l/3;
  if(b.d>Math.max(loose?40:14,gap*.9))return null;
  let s=0;const S=P[b.i],on=q=>((q[0]-S.nut[0])*(S.bridge[0]-S.nut[0])+(q[1]-S.nut[1])*(S.bridge[1]-S.nut[1]))/b.l/b.l,ts=S.pts.slice(0,TOP+1).map(on);
  if(b.t<ts[TOP]+.05)s=ts.reduce((m,v,n)=>Math.abs(v-b.t)<Math.abs(ts[m]-b.t)?n:m,0); // measured along the picture, so it holds in perspective
  return{i:b.i,s};
}
const where=h=>h.s?P[h.i].pts[h.s]:P[h.i].nut;
function show(h){
  const m=O[h.i]+h.s,n=h.s?T.common(m):T.INST.violin.strings[h.i],f=F1[h.i].find(p=>p.s===h.s),str=T.letter(T.INST.violin.strings[h.i]);
  card.innerHTML=`<b>${T.name(n)}</b><span>${h.s?`${str} string${f&&f.f?`, finger ${f.f}`:''}`:`Open ${str} string`}<br>${pretty(T.hz(m,A4.v))}</span>`;
}
function hover(h){
  hot=h;box.classList.toggle('near',!!h);if(!h){tag.hidden=true;return}
  const [x,y]=where(h),m=O[h.i]+h.s;tag.hidden=false;tag.textContent=T.name(h.s?T.common(m):T.INST.violin.strings[h.i]);tag.style.transform=`translate(${x}px,${y}px)`;
}
function start(h){const f=T.hz(O[h.i]+h.s,A4.v);demo=0;if(held&&held.i===h.i&&held.s===h.s)return;
  if(held&&held.i===h.i)held.v.freq(f);else{held?.v.stop();h.v=Sound.hold(f,{inst:'violin',str:h.i,gain:.85})}
  held={i:h.i,s:h.s,v:h.v||held.v};ring={i:h.i,s:h.s};show(h);hover(h);box.classList.add('on')}
function stop(){if(!held)return;held.v.stop();held=null;box.classList.remove('on')}
const at=e=>{const r=box.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
box.addEventListener('pointerdown',e=>{if(e.target.closest('a,button')||e.button)return;const h=find(...at(e),true);if(!h)return;e.preventDefault();cv.setPointerCapture?.(e.pointerId);start(h)});
box.addEventListener('pointermove',e=>{const h=find(...at(e),!!held);if(held){if(h)start(h)}else if(e.pointerType==='mouse')hover(e.target.closest('a,button')?null:h)});
for(const n of ['pointerup','pointercancel'])addEventListener(n,stop);box.addEventListener('pointerleave',()=>held||hover(null));addEventListener('blur',stop);
box.addEventListener('contextmenu',e=>held&&e.preventDefault());box.addEventListener('touchstart',e=>{if(e.target===cv&&held)e.preventDefault()},{passive:false});
// the same four strings as buttons, for keyboards and screen readers
$$('#open button').forEach((b,i)=>{b.onclick=()=>{const h={i,s:0};demo=0;show(h);hover(h);ring={i,s:0};amp=Math.max(amp,.9);drawnUntil=performance.now()+1500;Sound.play(T.hz(O[i],A4.v),{inst:'violin',str:i},1.4)}});
let drawnUntil=0;
// ---------- bow ----------
function place(){
  const i=ring?ring.i:1,s=P[i],a=Math.atan2(s.bridge[1]-s.nut[1],s.bridge[0]-s.nut[0])+Math.PI/2+(i-1.5)*.055,w=77*D.cm*k;
  bow.style.transform=`translate(${s.bow[0]}px,${s.bow[1]}px) rotate(${a}rad) translate(${-w*phase}px,${-w*(45/2600)}px)`;
}
// ---------- the string you hear ----------
function lens(a,b,h){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(mx+nx*h*2,my+ny*h*2,...b);g.quadraticCurveTo(mx-nx*h*2,my-ny*h*2,...a);g.closePath()}
let last=0;
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(!seen||document.hidden||!P.length)return;
  const live=held||now<drawnUntil||now<demo;amp+=((live?1:0)-amp)*Math.min(1,dt*(live?14:3.2));if(amp<.01&&drawn)return;drawn=amp<.01;
  g.clearRect(0,0,box.clientWidth,box.clientHeight);
  if(live&&!calm){phase+=dir*dt*.34;if(phase>.8){phase=.8;dir=-1}if(phase<.14){phase=.14;dir=1}}place();
  if(!ring||drawn)return;const a=ring.s?P[ring.i].pts[ring.s]:P[ring.i].nut,b=P[ring.i].bridge,h=amp*D.cm*k*(.20-.022*ring.i)*(calm?.8:.8+.2*Math.sin(now*.045)),dx=b[0]-a[0],dy=b[1]-a[1];
  g.save();g.globalCompositeOperation='lighter';lens(a,b,h);let gr=g.createLinearGradient(...a,...b);gr.addColorStop(0,'rgba(255,190,96,.12)');gr.addColorStop(.5,'rgba(255,214,150,.42)');gr.addColorStop(1,'rgba(255,190,96,.12)');g.fillStyle=gr;g.shadowColor='rgba(255,176,72,.9)';g.shadowBlur=18*amp;g.fill();g.shadowBlur=0;
  for(let n=0;n<4;n++){const p=calm?0:now*(.021+n*.0072)+n*1.7;g.beginPath();for(let q=0;q<=40;q++){const t=q/40,y=(Math.sin(Math.PI*t)*Math.cos(p)+.35*Math.sin(2*Math.PI*t)*Math.cos(p*1.93+n))*h*.98,l=Math.hypot(dx,dy);g.lineTo(a[0]+dx*t-dy/l*y,a[1]+dy*t+dx/l*y)}g.strokeStyle=`rgba(255,238,205,${.5*amp})`;g.lineWidth=1.1;g.stroke()}
  if(ring.s){g.globalCompositeOperation='source-over';g.beginPath();g.arc(...a,D.cm*k*.36,0,7);g.fillStyle='#ffb347';g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
  g.restore();
}
new ResizeObserver(fit).observe(box);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(box);
fit();show({i:2,s:0});ring={i:2,s:0};if(!calm)demo=performance.now()+2600;requestAnimationFrame(frame);Sound.warm('violin');box.classList.add('ready');
window.Fiddle={find,start,stop,get P(){return P},get held(){return held}};
})();
