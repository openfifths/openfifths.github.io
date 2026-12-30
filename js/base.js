const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const Store={
  get(k,d){try{const v=localStorage.getItem('openfifths.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem('openfifths.'+k,JSON.stringify(v))}catch(e){}}
};
// A4 is shared by every page, so a teacher's 442 only has to be set once
const A4={v:Math.min(466,Math.max(392,+Store.get('a4',440)||440)),fns:[],set(v){v=Math.min(466,Math.max(392,Math.round(v)||440));this.v=v;Store.set('a4',v);this.draw();this.fns.forEach(f=>f())},
  draw(){$$('.a4 output').forEach(o=>o.textContent=this.v+' Hz');$$('.a4 [data-a]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===this.v))}};
$$('.a4').forEach(b=>b.addEventListener('click',e=>{const t=e.target.closest('button');if(t)A4.set(t.dataset.a?+t.dataset.a:A4.v+ +t.dataset.step)}));A4.draw();
const pretty=f=>f.toFixed(f<100?2:1)+' Hz';
