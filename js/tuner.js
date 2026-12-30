(function(){
// strings listed low to high as steps from the A string
const S=[{n:'C',f5:-3,m:36},{n:'G',f5:-2,m:43},{n:'D',f5:-1,m:50},{n:'A',f5:0,m:57}];
let on=new Set(),live={},up=false,pure=Store.get('pure',false),beat=null;
const base=i=>pure?A4.v/2*Math.pow(1.5,S[i].f5):Theory.hz(S[i].m,A4.v),freq=i=>base(i)*(up?2:1);
function sync(){
  for(const i in live)if(!on.has(+i)){live[i].stop();delete live[i]}
  for(const i of on)if(live[i])live[i].freq(freq(i));else live[i]=Sound.hold(freq(i),{inst:'cello',str:up?undefined:+i,gain:on.size>1?.6:.85});
  $$('#strings button').forEach((b,i)=>{b.setAttribute('aria-pressed',on.has(i));$$('#strings .ln2')[i].classList.toggle('go',on.has(i));$('output',b).textContent=pretty(base(i))});
  $('#now').textContent=on.size?`Playing ${[...on].sort().map(i=>S[i].n).join(' and ')}${up?', one octave higher than the string':''}. Tap again to stop.`:'Tap a string to hear it. It keeps playing until you tap it again.';
  $('#stop').disabled=!on.size;
  if(beat)beat[1].freq(A4.v/2*Math.pow(2,+$('#off').value/1200)),beat[0].freq(A4.v/2);
}
$('#strings').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;endBeat();if($('#two').checked){on.has(i)?on.delete(i):on.add(i);if(on.size>2)on.delete([...on][0])}else on=on.has(i)?new Set():new Set([i]);sync()};
$('#two').onchange=()=>{if(!$('#two').checked&&on.size>1)on=new Set([[...on].pop()]);sync()};
$('#up').onchange=e=>{up=e.target.checked;for(const i in live){live[i].stop();delete live[i]}sync()};
$('#pure').checked=pure;$('#pure').onchange=e=>{pure=e.target.checked;Store.set('pure',pure);sync()};
$('#stop').onclick=()=>{on.clear();sync()};
A4.fns.push(sync);
// a second A that can be pushed out of tune, so a beginner knows what to listen for
const off=$('#off');
function text(){const c=+off.value;$('#offout').textContent=c===0?'Matched. The two notes sound like one.':`${Math.abs(c)} cents too ${c<0?'low':'high'}. The sound pulses about ${(Math.abs(A4.v/2*(Math.pow(2,c/1200)-1))).toFixed(1)} times a second.`}
function endBeat(){if(beat){beat.forEach(v=>v.stop());beat=null;$('#beat').textContent='Play two A strings'}}
$('#beat').onclick=()=>{if(beat)return endBeat();on.clear();const f=A4.v/2;beat=[f,f*Math.pow(2,+off.value/1200)].map(v=>Sound.hold(v,{inst:'cello',str:3,gain:.55}));$('#beat').textContent='Stop';sync()};
off.oninput=()=>{text();sync()};A4.fns.push(text);
text();sync();Sound.warm('cello');
window.TunerTest={freq,base};
})();
