// Read-only presentation shared by the four existing visitor missions.
// A null outcome hides and clears the panel. Never dispatch workflow actions.
export function mountOutcome(parent){
 const doc=parent.ownerDocument;
 const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const box=make("section",null,"mission-outcome");box.hidden=true;box.setAttribute("aria-label","Business outcome");
 const label=make("p","Challenge finished · Fictional outcome","mission-outcome-label"),heading=make("h3","What your decision achieved"),copy=make("p"),metrics=make("dl",null,"mission-outcome-metrics"),cap=make("p",null,"mission-outcome-capability");
 box.append(label,heading,copy,metrics,cap);parent.append(box);let last=null;
 return {update(outcome){
  box.hidden=!outcome;const next=outcome?JSON.stringify(outcome):null;if(next===last)return;last=next;
  copy.textContent=outcome?.consequence||"";metrics.replaceChildren();cap.replaceChildren();
  if(!outcome)return;
  for(const [name,value] of outcome.metrics){const cell=make("div");cell.append(make("dt",name),make("dd",String(value)));metrics.append(cell)}
  cap.append(make("strong","Capability demonstrated: "),doc.createTextNode(outcome.capability));
 }};
}
