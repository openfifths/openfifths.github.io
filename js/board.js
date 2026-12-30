(function(){
const T=Theory,root=$('#chart'),inst=root.dataset.inst,I=T.INST[inst],mini=root.dataset.mini!==undefined;
let st=Object.assign({pos:1,key:'D'},mini?{}:Store.get(inst,{}));
if(st.pos!=='all'&&!I.positions.includes(st.pos))st.pos=1;
if(st.key!=='*'&&!T.KEYS.some(k=>k[0]===st.key))st.key='D';
let rows,sel=null,timers=[],yOf;
const PIC=document.currentScript.src.replace(/js\/board\.js.*$/,'img/');
const key=()=>st.key==='*'?null:T.KEYS.find(k=>k[0]===st.key)[1];
const posName=p=>p==='half'?'Half position':p==='all'?'Whole fingerboard':['','1st','2nd','3rd','4th','5th','6th','7th'][p]+' position';
const keyName=()=>st.key==='*'?'All notes':T.KEYS.find(k=>k[0]===st.key)[2];
const at=s=>1-Math.pow(2,-s/12); // true distance from the nut, as a share of the string
const sName=i=>T.letter(I.strings[i]);

function drawBoard(){
  const IMG=PIC,W=336,TOP=64,H=mini?450:700,X=i=>60+i*72,all=rows.flat().map(p=>p.s);
  const lo=Math.max(0,Math.min(...all)-1),low=st.pos===1||st.pos==='half'||st.pos==='all'?0:lo,hi=Math.max(...all)+.55;
  const Y=s=>TOP+(at(s)-at(low))/(at(hi)-at(low))*(H-TOP-26),r=mini?20:Math.min(21,(Y(hi-.55)-Y(hi-1.55))*.46);
  const w=y=>40+(y-TOP)*.012; // the board gets a little wider toward the bridge
  yOf=s=>s?Y(s):TOP-10;
  let s=`<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${I.name} fingerboard, ${posName(st.pos)}, ${keyName()}"><defs><linearGradient id="wire"><stop offset="0" stop-color="#8d95a8"/><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#6d7488"/></linearGradient><linearGradient id="bone" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#cfc6ae"/></linearGradient><radialGradient id="pearl" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#ece8dc"/><stop offset="1" stop-color="#cbc5b3"/></radialGradient><clipPath id="neckclip"><path d="M${60-w(TOP)} ${TOP-8}H${276+w(TOP)}L${276+w(H)} ${H}H${60-w(H)}Z"/></clipPath></defs><path class="ebony" d="M${60-w(TOP)} ${TOP-8}H${276+w(TOP)}L${276+w(H)} ${H}H${60-w(H)}Z"/><image class="wood" href="${IMG}board.webp" x="${60-w(H)}" y="${TOP-10}" width="${216+2*w(H)}" height="${H-TOP+20}" preserveAspectRatio="none" clip-path="url(#neckclip)"/>`;
  s+=low===0?`<rect class="nut" x="${60-w(TOP)-2}" y="${TOP-14}" width="${216+2*w(TOP)+4}" height="9" rx="3"/>`:`<path class="cut" d="M${60-w(TOP)} ${TOP-8}${"l18.5 -9 18.5 9".repeat(8)}"/>`;
  I.strings.forEach((o,i)=>{const q=[4.4,3.4,2.6,1.9][i];s+=`<rect class="shade" x="${X(i)+3}" y="${TOP-8}" width="${q}" height="${H-TOP+8}" stroke="none"/><rect class="strg" fill="url(#wire)" x="${X(i)-q/2}" y="${TOP-12}" width="${q}" height="${H-TOP+12}"/><path class="buzz" data-b="${i}"/>`});
  I.strings.forEach((o,i)=>{const on=T.openIn(o,key());s+=`<g class="dot open${on?'':' off'}" data-i="${i}" data-s="0" role="button" tabindex="0" aria-label="Open ${T.letter(o)} string, ${T.full(o)}" transform="translate(${X(i)} 26)"><circle class="hit" r="30"/><circle r="19"/><text y="7">${T.letter(o)}</text></g>`});
  rows.forEach((row,i)=>row.forEach((p,j)=>{
    const c=p.move?'move':p.x?'reach':'',f=p.f?`, finger ${p.f}`:'';
    s+=`<g class="dot ${c}" data-i="${i}" data-j="${j}" data-s="${p.s}" role="button" tabindex="0" aria-label="${T.full(p.n)} on the ${sName(i)} string${f}" transform="translate(${X(i)} ${Y(p.s)})"><rect class="hit" x="-36" y="${-r-1}" width="72" height="${2*r+2}"/><circle r="${r}"/><text y="${r*.33}" style="font-size:${r*.98}px">${T.name(p.n)}</text>${p.f?`<text class="fg" x="${r+10}" y="6">${p.f}</text>`:''}</g>`}));
  $('#board').innerHTML=s+'</svg>';
}
// ---- staff ----
const CLEF={treble:{g:'\u{1D11E}',mid:34,y:30},alto:{g:'\u{1D121}',mid:28,y:20},bass:{g:'\u{1D122}',mid:22,y:10}}; // mid = diatonic number of the middle line
function staff(list,w,{sel=-1,label=''}={}){
  const c=CLEF[I.clef],y=n=>40-(n.d-c.mid)*5,ys=list.map(p=>y(p.n)),top=Math.min(-4,...ys.map(v=>v-26)),bot=Math.max(66,...ys.map(v=>v+16)),gap=list.length?Math.min(58,(w-66)/list.length):0;
  let s=`<svg class="staff" viewBox="0 ${top} ${w} ${bot-top}" style="aspect-ratio:${w}/${bot-top}" role="${list.length>1?'group':'img'}" aria-label="${label}">`;
  for(let i=0;i<5;i++)s+=`<line class="ln" x1="2" x2="${w-2}" y1="${20+i*10}" y2="${20+i*10}"/>`;
  s+=`<text class="clef" x="4" y="${{treble:50,alto:60,bass:60}[I.clef]}" style="font-size:40px">${c.g}</text>`;
  list.forEach((p,k)=>{
    const x=66+gap*(k+.35),v=ys[k];let l='';
    for(let q=10;q>=v-1;q-=10)l+=`<line class="ln" x1="${x-11}" x2="${x+11}" y1="${q}" y2="${q}"/>`;
    for(let q=70;q<=v+1;q+=10)l+=`<line class="ln" x1="${x-11}" x2="${x+11}" y1="${q}" y2="${q}"/>`;
    const fy=Math.min(8,v-12);
    s+=`<g class="nt${k===sel?' on':''}${p.move?' move':''}"${p.ref?` data-i="${p.ref[0]}" data-s="${p.s}" role="button" tabindex="0" aria-label="${T.full(p.n)}${p.f!==undefined?', finger '+p.f:''}"`:''}><rect class="hit" x="${x-gap/2}" y="${top}" width="${gap}" height="${bot-top}"/>${l}<ellipse cx="${x}" cy="${v}" rx="6.6" ry="4.6" transform="rotate(-18 ${x} ${v})"/>${p.n.a?`<text class="acc" x="${x-20}" y="${v+(p.n.a>0?5:6)}">${p.n.a>0?'♯':'♭'}</text>`:''}${p.f!==undefined?`<text class="fn" x="${x}" y="${fy}">${p.f}</text>`:''}</g>`});
  return s+'</svg>';
}
function drawStaves(){
  const wide=74+58*Math.max(5,...rows.map(l=>l.length+(low1()?1:0)));$('#staves').style.setProperty('--w',Math.min(100,wide/5.6)+'%');
  $('#staves').innerHTML=I.strings.map((o,i)=>{
    const l=rows[i].map(p=>({...p,ref:[i]}));if(low1())l.unshift({n:o,s:0,f:st.pos==='all'?undefined:0,ref:[i]});
    const show=l.filter(p=>p.s||T.openIn(o,key()));
    return `<figure><figcaption>${sName(i)} string</figcaption>${staff(show,wide,{label:sName(i)+' string notes'})}</figure>`}).reverse().join('');
}
const low1=()=>st.pos===1||st.pos==='half'||st.pos==='all';
// ---- choosing a note ----
function pick(i,s,sound=true){
  const o=I.strings[i],p=s===0?{n:o,s:0,f:0}:rows[i].find(x=>x.s===s);if(!p)return;sel={i,s};
  const f=T.hz(T.midi(p.n),A4.v),tw=p.s?T.twin(p.n):null;
  $$('#chart .on').forEach(e=>{e.classList.remove('on')});$$(`#chart [data-i="${i}"][data-s="${s}"]`).forEach(e=>e.classList.add('on'));
  if(!mini){
    const how=s===0?'Open string, no finger':st.pos==='all'?'':p.move?`Finger ${p.f}, after you change the hand shape`:p.x==='back'&&p.f===1?'Finger 1, stretched back':p.x==='forward'&&p.f>1?`Finger ${p.f}, with the hand stretched forward`:`Finger ${p.f}`;
    $('#card').innerHTML=`<div class="who"><b>${T.name(p.n)}</b><span>${T.full(p.n)}${tw?`, same sound as ${T.name(tw)}`:''}</span></div><div class="how"><p><strong>${sName(i)} string</strong>${how?`<br>${how}`:''}<br>${pretty(f)}</p></div>${staff([{n:p.n,s}],130,{label:T.full(p.n)+' on the staff'})}`;
  }else $('#card').textContent=`${T.name(p.n)}, ${s===0?`open ${sName(i)} string`:`finger ${p.f} on the ${sName(i)} string`}`;
  if(sound){Sound.play(f,{inst,str:i});const b=$(`#board .buzz[data-b="${i}"]`),y0=yOf(s),x=60+i*72,h=9-i;if(b){b.setAttribute('d',`M${x} ${y0}Q${x-h*2} ${(y0+780)/2} ${x} 780Q${x+h*2} ${(y0+780)/2} ${x} ${y0}Z`);b.classList.remove('go');void b.getBoundingClientRect();b.classList.add('go')}}
}
function draw(){
  stopScale();rows=T.places(inst,st.pos,key());drawBoard();
  if(!mini){
    drawStaves();Store.set(inst,st);
    $$('#pos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===String(st.pos)));$('#key').value=st.key;
    $('#what').textContent=`${I.name}, ${posName(st.pos)}, ${keyName()}`;
    const mv=rows.flat().some(p=>p.move),re=rows.flat().some(p=>p.x&&!p.move);
    $('#legend').innerHTML=(st.pos!=='all'?'<li><i class="k"></i>Finger number is beside each note</li>':'')+(re?'<li><i class="k reach"></i>The hand is stretched on this string</li>':'')+(mv?'<li><i class="k move"></i>In the key, but needs a different hand shape or a shift</li>':'')+(I.strings.some(o=>!T.openIn(o,key()))?'<li><i class="k off"></i>Open string that is not in this key</li>':'');
  }
  const keep=sel&&(sel.s===0||rows[sel.i].some(p=>p.s===sel.s))?sel:{i:1,s:low1()?0:rows[1][0].s};pick(keep.i,keep.s,false);
}
// ---- play every note from low to high ----
function stopScale(){timers.forEach(clearTimeout);timers=[];const b=$('#run');if(b)b.textContent='Play these notes'}
function run(){
  if(timers.length){stopScale();Sound.hush();return}
  const seq=[],seen=new Set();
  I.strings.forEach((o,i)=>{if(low1()&&T.openIn(o,key()))seq.push([i,0,T.midi(o)]);rows[i].forEach(p=>{if(!p.move)seq.push([i,p.s,T.midi(p.n)])})});
  seq.sort((a,b)=>a[2]-b[2]||b[0]-a[0]);const l=seq.filter(x=>!seen.has(x[2])&&seen.add(x[2]));
  $('#run').textContent='Stop';l.forEach((x,k)=>timers.push(setTimeout(()=>{pick(x[0],x[1]);if(k===l.length-1)timers.push(setTimeout(stopScale,900))},k*520)));
}
root.addEventListener('click',e=>{const g=e.target.closest('[data-i][data-s]');if(g){stopScale();pick(+g.dataset.i,+g.dataset.s)}});
root.addEventListener('keydown',e=>{const g=e.target.closest('[data-i][data-s]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();stopScale();pick(+g.dataset.i,+g.dataset.s)}});
if(!mini){
  $('#pos').innerHTML=[...I.positions,'all'].map(p=>`<button data-p="${p}">${p==='half'?'Half':p==='all'?'Whole':['','1st','2nd','3rd','4th','5th','6th','7th'][p]}</button>`).join('');
  $('#key').innerHTML=T.KEYS.map(k=>`<option value="${k[0]}">${k[2]}</option>`).join('')+'<option value="*">All notes</option>';
  $('#pos').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.p;st.pos=/^\d$/.test(v)?+v:v;draw()};
  $('#key').onchange=e=>{st.key=e.target.value;draw()};
  $('#run').onclick=run;$('#print').onclick=()=>print();
  A4.fns.push(()=>sel&&pick(sel.i,sel.s,false));
}
draw();Sound.warm(inst);
// Room for a microphone feature: feed it a frequency and the matching places light up.
// Theory.nearest(inst, hz, A4.v) gives the note, how many cents off it is, and where it sits on each string.
window.Board={mark(hz){const n=T.nearest(inst,hz,A4.v);$$('#chart .heard').forEach(e=>e.classList.remove('heard'));n.spots.forEach(p=>$$(`#board [data-i="${p.string}"][data-s="${p.s}"]`).forEach(e=>e.classList.add('heard')));return n}};
})();
