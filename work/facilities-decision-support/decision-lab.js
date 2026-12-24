(function () {
 "use strict";
 const lab=document.querySelector("[data-ledger]"),M=window.FINANCIAL_REVIEW_MODEL;
 if(!lab||!M)return;
 const controls=[...lab.querySelectorAll("[data-ledger-item]")],output=lab.querySelector("[data-ledger-status]"),dialog=lab.querySelector("[data-fr-dialog]"),button=lab.querySelector("[data-fr-preview]");
 let pending=null,recorded=null;
 const ids=()=>controls.filter(x=>x.checked).map(x=>x.dataset.ledgerItem);
 const detail=p=>p.labels.join(" · ")+" | "+p.counts.calculated+" program-calculated, "+p.counts.modeled+" modeled, "+p.counts.service+" service decision | No realized value claimed.";
 function update(){
  const p=M.project(ids()),count=p.count;
  let message=count+(count===1?" example selected. ":" examples selected. ");
  if(p.overlap){message+="Overlap warning: the two modeled schedules are alternatives. Compare them; do not add them together.";lab.dataset.ledgerState="warning"}
  else{message+="No alternative overlap selected. Program calculations and modeled opportunities still need separate labels and validation.";lab.dataset.ledgerState="clear"}
  output.textContent=message;
  for(const k of ["calculated","modeled","service"])lab.querySelector("[data-fr-"+k+"]").textContent=p.counts[k];
  lab.querySelector("[data-fr-gate]").textContent=p.overlap?"Hold: overlapping options":!p.count?"Select evidence":"Eligible for evidence review";
  lab.querySelector("[data-fr-next]").textContent=p.overlap?"Retain only one alternative for the same opportunity.":!p.count?"Choose one or more evidence items.":"Separate assumptions, implementation and actual measured outcomes. No realized financial total is established.";
  button.disabled=!p.eligible;button.textContent=recorded?"Review / replace note":"Review evidence note";
  lab.querySelector("[data-fr-record-status]").textContent=!recorded?"No evidence note recorded.":recorded.signature===p.ids.join("|")?"Evidence note recorded for this selection.":"Selection changed. Prior note retained.";
  const r=lab.querySelector("[data-fr-record-detail]");r.hidden=!recorded;r.textContent=recorded?detail(recorded):"";
 }
 function cancel(){pending=null;dialog.close();update();if(!button.disabled)button.focus();else controls[0].focus()}
 controls.forEach(x=>x.addEventListener("change",update));
 button.addEventListener("click",()=>{pending=M.preview(ids());if(!pending||dialog.open)return;lab.querySelector("[data-fr-preview-detail]").textContent=detail(pending);lab.querySelector("[data-fr-preview-warning]").textContent=recorded?"Confirmation replaces the one temporary note; cancel preserves it.":"No note is recorded until confirmed.";lab.querySelector("[data-fr-preview-message]").textContent="";dialog.showModal();lab.querySelector("[data-fr-cancel]").focus()});
 lab.querySelector("[data-fr-cancel]").addEventListener("click",cancel);dialog.addEventListener("cancel",e=>{e.preventDefault();cancel()});
 lab.querySelector("[data-fr-confirm]").addEventListener("click",()=>{const next=M.confirm(pending,ids());if(!next){lab.querySelector("[data-fr-preview-message]").textContent="Selection changed. Cancel and review the current evidence.";return}recorded=next;cancel()});
 lab.hidden=false;update();
})();
