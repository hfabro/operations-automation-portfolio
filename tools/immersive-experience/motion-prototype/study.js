'use strict';
const root=document.documentElement, img=document.querySelector('#assembly'), range=document.querySelector('#position'), status=document.querySelector('#status'), label=document.querySelector('#state-title'), index=document.querySelector('#stage-index'), output=document.querySelector('#position-output'), previous=document.querySelector('#previous'), next=document.querySelector('#next'), theme=document.querySelector('#theme');
let shown=0,desired=0,request=0;
const frames=new Map();
const title=i=>i===0?'Assembled view':i===8?'Separated view':'Intermediate visual state '+(i+1);
const path=i=>'frames/motion-'+String(i).padStart(2,'0')+'.webp';
function updateControls(i){range.value=String(i);range.setAttribute('aria-valuetext','View '+(i+1)+' of 9, '+title(i));output.textContent=(i+1)+' of 9';previous.disabled=i===0;next.disabled=i===8}
function load(i){
 if(!frames.has(i)){
  const candidate=new Image();candidate.src=path(i);
  const promise=candidate.decode().then(()=>candidate.src).catch(e=>{frames.delete(i);throw e});
  frames.set(i,promise);
 }
 return frames.get(i);
}
async function select(i){
 if(!Number.isInteger(i)||i<0||i>8)return;
 const ticket=++request;desired=i;updateControls(i);
 status.textContent='Loading view '+(i+1)+'…';
 try{
  const source=await load(i);
  if(ticket!==request)return;
  img.classList.remove('reveal');img.src=source;
  img.alt='Original conceptual filtration assembly: '+title(i);
  shown=i;label.textContent=title(i);index.textContent='VIEW '+String(i+1).padStart(2,'0')+' / 09';
  void img.offsetWidth;img.classList.add('reveal');
  status.textContent='View '+(i+1)+' of 9 is displayed.';
 }catch{
  if(ticket!==request)return;
  desired=shown;updateControls(shown);status.textContent='That view could not load. The last displayed view is retained; try again.';
 }
}
range.addEventListener('input',()=>select(Number(range.value)));
previous.addEventListener('click',()=>select(Math.max(0,desired-1)));
next.addEventListener('click',()=>select(Math.min(8,desired+1)));
theme.addEventListener('click',()=>{const dark=root.dataset.theme!=='dark';root.dataset.theme=dark?'dark':'light';theme.textContent=dark?'Light appearance':'Dark appearance'});
document.querySelector('#controls').hidden=false;theme.hidden=false;updateControls(0);
