/* Original fictional visual states; no operational model, storage or external requests. */
(()=>{'use strict';
 const section=document.querySelector('#component-explorer');if(!section)return;
 const find=s=>section.querySelector(s),mode=find('#component-motion'),views=find('.component-views'),figure=find('#component-motion-view'),controls=find('#component-motion-controls'),subject=find('#component-motion-subject'),range=find('#component-motion-position'),output=find('#component-motion-output'),status=find('#component-motion-status'),title=find('#component-motion-title'),prev=find('#component-motion-prev'),next=find('#component-motion-next'),retry=find('#component-motion-retry');
 if([mode,views,figure,controls,subject,range,output,status,title,prev,next,retry].some(x=>!x))return;
 let shown=null,desired=0,epoch=0;const frames=new Map();
 const name=i=>i===0?'Assembled view':i===8?'Separated view':'Intermediate visual state '+(i+1);
 function sync(i){range.value=String(i);range.setAttribute('aria-valuetext','View '+(i+1)+' of 9, '+name(i));output.textContent=(i+1)+' of 9';prev.disabled=i===0;next.disabled=i===8}
 function load(i){
  if(!frames.has(i)){
   const img=new Image(900,470);img.src='assets/showcase/component-motion/motion-'+String(i).padStart(2,'0')+'.webp';
   frames.set(i,img.decode().then(()=>img).catch(e=>{frames.delete(i);throw e}));
  }
  return frames.get(i);
 }
 async function select(i){
  if(!mode.checked||!Number.isInteger(i)||i<0||i>8)return;
  const ticket=++epoch;desired=i;sync(i);retry.hidden=true;status.textContent='Loading view '+(i+1)+'…';
  try{
   const img=await load(i);
   if(ticket!==epoch||!mode.checked)return;
   img.alt='Original conceptual filtration assembly: '+name(i);
   subject.replaceChildren(img);shown=i;title.textContent=name(i);
   status.textContent='View '+(i+1)+' of 9 is displayed.';
  }catch{
   if(ticket!==epoch||!mode.checked)return;
   if(shown!==null){desired=shown;sync(shown)}
   status.textContent=shown===null?'That view could not load. Retry or select another view.':'That view could not load. The last displayed view is retained; select another view or retry.';
   retry.dataset.failed=String(i);retry.hidden=false;
  }
 }
 views.addEventListener('change',e=>{
  if(e.target.name!=='component-view')return;
  if(mode.checked){controls.hidden=false;select(shown===null?(e.target===mode?desired:0):shown)}
  else{epoch++;controls.hidden=true;retry.hidden=true}
 });
 range.addEventListener('input',()=>select(Number(range.value)));
 prev.addEventListener('click',()=>select(Math.max(0,desired-1)));next.addEventListener('click',()=>select(Math.min(8,desired+1)));
 retry.addEventListener('click',()=>select(Number(retry.dataset.failed)));
 figure.hidden=false;mode.disabled=false;mode.hidden=false;find('label[for=component-motion]').hidden=false;views.dataset.motionReady='true';sync(0);
 if(mode.checked){controls.hidden=false;select(0)}
})();
