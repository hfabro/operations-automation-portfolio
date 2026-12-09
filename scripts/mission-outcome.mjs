// Read-only presentation shared by the four existing visitor missions.
// A null outcome hides and clears the panel. Never dispatch workflow actions.
export function mountOutcome(parent,root=parent.closest('.sim-device-screen'),device){
 const doc=parent.ownerDocument;
 const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const box=make("section",null,"mission-outcome");box.hidden=true;box.setAttribute("aria-label","Business outcome");
 const label=make("p","Challenge finished · Fictional outcome","mission-outcome-label"),heading=make("h3","What your decision achieved"),copy=make("p"),metrics=make("dl",null,"mission-outcome-metrics"),cap=make("p",null,"mission-outcome-capability");
 heading.tabIndex=-1;
 box.append(label,heading,copy,metrics,cap);parent.append(box);let last=null,confirmation=null;
 // The presentation moves only after a successful final confirmation. A second
 // pointer click at the old confirmation location must not activate a new control.
 function protect(event){if(!confirmation||event.detail===0||doc.defaultView.performance.now()-confirmation.time>=350||Math.hypot(event.clientX-confirmation.x,event.clientY-confirmation.y)>6)return;event.preventDefault();event.stopImmediatePropagation()}
 doc.addEventListener("mousedown",protect,true);doc.addEventListener("click",protect,true);
 return {present(event){
  if(box.hidden||!last||!box.getClientRects().length)return false;
  if(event?.detail>0)confirmation={time:doc.defaultView.performance.now(),x:event.clientX,y:event.clientY};
  device?.ensureVisible();
  if(!device?.focusWithin(heading,"start",box)){heading.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:"instant"})}
  return true;
 },dispose(){doc.removeEventListener("mousedown",protect,true);doc.removeEventListener("click",protect,true)},update(outcome){
  box.hidden=!outcome;if(!outcome)confirmation=null;const next=outcome?JSON.stringify(outcome):null;if(next===last)return;last=next;
  copy.textContent=outcome?.consequence||"";metrics.replaceChildren();cap.replaceChildren();
  if(!outcome)return;
  for(const [name,value] of outcome.metrics){const cell=make("div");cell.append(make("dt",name),make("dd",String(value)));metrics.append(cell)}
  cap.append(make("strong","Capability demonstrated: "),doc.createTextNode(outcome.capability));
 }};
}
