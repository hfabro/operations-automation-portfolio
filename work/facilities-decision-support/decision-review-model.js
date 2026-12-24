/* Independent fictional evidence classification. No workplace or financial result. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.FINANCIAL_REVIEW_MODEL=model;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const items=Object.freeze([
  Object.freeze({id:'repair',label:'Completed repair',kind:'calculated'}),
  Object.freeze({id:'schedule-a',label:'Schedule option A',kind:'modeled',group:'runtime'}),
  Object.freeze({id:'schedule-b',label:'Schedule option B',kind:'modeled',group:'runtime'}),
  Object.freeze({id:'service',label:'Higher-cost service proposal',kind:'service'})
 ]);
 function project(ids){
  if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!items.some(x=>x.id===id)))throw RangeError('Unsupported evidence selection.');
  const selected=items.filter(x=>ids.includes(x.id)),count=selected.length,counts={calculated:selected.filter(x=>x.kind==='calculated').length,modeled:selected.filter(x=>x.kind==='modeled').length,service:selected.filter(x=>x.kind==='service').length};
  const overlap=selected.filter(x=>x.group==='runtime').length>1;
  return Object.freeze({ids:Object.freeze(selected.map(x=>x.id)),labels:Object.freeze(selected.map(x=>x.label)),count,counts:Object.freeze(counts),overlap,eligible:count>0&&!overlap,realizedValue:null,approval:false});
 }
 function preview(ids){const p=project(ids);return p.eligible?Object.freeze({...p,signature:p.ids.join('|')}):null}
 function confirm(proposed,ids){const current=preview(ids);return proposed&&current&&proposed.signature===current.signature&&JSON.stringify(proposed)===JSON.stringify(current)?current:null}
 return Object.freeze({items,project,preview,confirm});
});
