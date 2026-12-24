// Presentation-only mission; the native inventory journal is the authority.
import {mountStockroom} from "./kanban-stockroom.mjs?v=20261224.stockroom-art2-stable";
import {mountDeviceShell} from "./device-shell.mjs?v=20261209.d3";
import {mountOutcome} from "./mission-outcome.mjs?v=20261209.vr2";
import * as model from "./kanban-assurance.mjs?v=20261208.kb1";
export const missionCase=Object.freeze({point:"KB-FX-43",slot:"KB-S43A",item:"KB-M03",tag:"TAG-KB-43",requested:5,transfer:3,remaining:2});
export function missionProgress(s){
 const c=missionCase,r=s.session.requests.find(x=>x.slotId===c.slot&&x.quantity===c.requested);
 const request=!!r,identified=request||(s.point.id===c.point&&s.resolved);
 const transfers=r?s.session.events.filter(e=>e.kind==="refill"&&e.requestId===r.id):[];
 const transferred=transfers.reduce((sum,e)=>sum+e.quantity,0);
 const partial=request&&transferred===c.transfer&&r.fulfilled===c.transfer&&model.outstanding(r)===c.remaining&&s.session.central[c.item]===0;
 const reconciled=s.projection.rows.every(x=>x.reconciled);
 return Object.freeze({identified,request,partial,complete:partial&&reconciled,requestId:r?.id||null,transferred,remaining:r?model.outstanding(r):null});
}
export function missionOutcome(s){
 const p=missionProgress(s);if(!p.complete||s.pending)return null;
 const r=s.session.requests.find(x=>x.id===p.requestId);
 return {consequence:"The available stock was delivered and the remaining shortage stays open. The inventory record reconciles; the team can see what is still needed instead of assuming the request is finished.",metrics:[["Requested",r.quantity],["Delivered",p.transferred],["Still needed",p.remaining]],capability:"Inventory accuracy, demand visibility and accountable stock transfers."};
}
export function mountMission(root){
 const doc=root.ownerDocument,host=root.parentElement,nav=root.querySelector("[data-kb-nav]"),stage=root.querySelector("[data-kb-stage]");
 const bar=doc.createElement("div");bar.className="kb-mode-bar";bar.innerHTML='<div><strong>Operate the app</strong><small>Scroll inside the device. Change views without losing your session.</small></div><div class="kb-modes" role="group" aria-label="Application presentation"><button type="button" data-kb-mode="phone" aria-pressed="true">Phone</button><button type="button" data-kb-mode="tablet" aria-pressed="false">Tablet</button><button type="button" data-kb-mode="workspace" aria-pressed="false">Workspace</button></div>';
 const chrome=doc.createElement("div");chrome.className="kb-app-chrome";chrome.innerHTML='<span class="kb-app-mark" aria-hidden="true">KB</span><div><strong>Supply replenishment</strong><small>Requester / Restocker · Fictional session</small></div>';
 const panel=doc.createElement("section");panel.className="kb-mission";panel.setAttribute("aria-label","Fictional replenishment mission");panel.innerHTML='<p class="kb-kicker">Mission 02 · Specimen shipping</p><h2>Can you keep supplies available?</h2><p>A team needs five bundles, but only three are available. Make sure the shortage is not lost.</p><details class="kb-brief"><summary>Open stock-point briefing</summary><div class="kb-brief-body"><svg viewBox="0 0 230 100" role="img" aria-label="Illustrative local bin with one bundle, central shelf with three bundles"><rect x="3" y="3" width="224" height="94" rx="8" fill="#e1edf4" stroke="#a4b9cb"/><g fill="#fff" stroke="#365a73" stroke-width="2"><rect x="16" y="20" width="86" height="54" rx="4"/><rect x="128" y="20" width="86" height="54" rx="4"/></g><g fill="#397b80"><rect x="43" y="39" width="32" height="24" rx="3"/><rect x="139" y="39" width="18" height="24" rx="2"/><rect x="162" y="39" width="18" height="24" rx="2"/><rect x="185" y="39" width="18" height="24" rx="2"/></g><g fill="#20385c" font-size="10" text-anchor="middle"><text x="59" y="15">LOCAL</text><text x="171" y="15">CENTRAL</text><text x="59" y="89">1 bundle</text><text x="171" y="89">3 bundles</text></g></svg><p>Specimen shipping station · TAG-KB-43. Separator pads: opening local stock 1 bundle, minimum 1, standard refill 5. Central opening stock 3. These are fictional opening conditions, not live stock readings.</p></div></details><ol class="kb-milestones" aria-label="Mission milestones"><li data-kb-milestone="identified">Identify · Open</li><li data-kb-milestone="request">Request · Open</li><li data-kb-milestone="partial">Transfer · Open</li></ol><button type="button" data-kb-mission-launch class="annex-primary">Locate stock point</button><p data-kb-mission-feedback role="status" aria-live="polite" aria-atomic="true"></p>';
 host.classList.add("kb-device-host");host.insertBefore(bar,root);root.insertBefore(chrome,nav);root.insertBefore(panel,stage);root.classList.add("kb-framed-app");const device=mountDeviceShell(root,{label:"Supply replenishment application"}),buttons=[...bar.querySelectorAll("[data-kb-mode]")],launch=panel.querySelector("[data-kb-mission-launch]"),feedback=panel.querySelector("[data-kb-mission-feedback]");
 const outcome=mountOutcome(panel,root,device);
 const stockroom=mountStockroom(root,host,missionCase,model);
 let snapshot=null;
 function mode(next){if(!["phone","tablet","workspace"].includes(next))return;root.dataset.kbDevice=next;device.setMode(next);for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.kbMode===next))}
 function click(e){const b=e.target.closest("[data-kb-mode]");if(b&&bar.contains(b))mode(b.dataset.kbMode)}
 function targetFor(s,p){if(s.pending)return null;if(p.complete)return s.view==="register"?null:nav.querySelector("#inventory");if(p.request){return s.view==="restocker"?(s.request?.id===p.requestId?stage.querySelector("[data-kb-prepare=refill]"):stage.querySelector('[data-kb-request="'+p.requestId+'"]')):nav.querySelector("#restocker")}
  if(s.view!=="requester")return nav.querySelector('[data-kb-view="requester"]');
  if(s.point.id!==missionCase.point)return stage.querySelector("#kb-point");
  return stage.querySelector(s.resolved?"[data-kb-prepare=request]":"[data-kb-scan]");
 }
 function launchAction(){if(!snapshot)return;const target=targetFor(snapshot,missionProgress(snapshot));if(target&&!target.disabled){if(!device.focusWithin(target,"center")){target.focus({preventScroll:true});target.scrollIntoView({block:"center",behavior:"instant"})}}}
 function update(s){snapshot=s;stockroom.update(s);const p=missionProgress(s);panel.hidden=s.view==="register"||!!s.pending;outcome.update(panel.hidden?null:missionOutcome(s));for(const el of panel.querySelectorAll("[data-kb-milestone]")){const key=el.dataset.kbMilestone,done=p[key];el.dataset.done=String(done);el.textContent=({identified:"Identify",request:"Request",partial:"Transfer"})[key]+" · "+(done?"Done":"Open")}
  const target=targetFor(s,p);launch.hidden=!target||target.disabled;launch.textContent=p.complete?"Find inventory evidence":p.request?(s.view==="restocker"?"Find transfer control":"Find restocker view"):s.view!=="requester"?"Find requester view":s.point.id!==missionCase.point?"Locate stock point":s.resolved?"Find request control":"Find QR scan";
  const msg=p.complete?"Mission complete: the delivery and remaining shortage are recorded. See the business outcome below.":p.request?"Confirmed request: "+p.requestId+". "+p.transferred+" of "+missionCase.requested+" bundles transferred; "+p.remaining+" still needed. A request is not a delivery.":p.identified?"Expected stock point matched. Confirm the standard refill to make the demand visible to the restocker.":"Match the specimen shipping tag to send demand to the right stock point. Other points remain available for free exploration.";
  if(feedback.textContent!==msg)feedback.textContent=msg;
 }
 bar.addEventListener("click",click);launch.addEventListener("click",launchAction);mode("phone");
 return {update,presentOutcome:outcome.present,focusWithin:device.focusWithin,ensureVisible:device.ensureVisible,dispose(){stockroom.dispose();outcome.dispose();device.dispose();bar.removeEventListener("click",click);launch.removeEventListener("click",launchAction);bar.remove();chrome.remove();panel.remove();root.classList.remove("kb-framed-app");root.removeAttribute("data-kb-device");host.classList.remove("kb-device-host")}};
}
