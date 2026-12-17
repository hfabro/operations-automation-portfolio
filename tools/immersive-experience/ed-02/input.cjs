'use strict';
function validate(input){
 const integer=(n,min,max,label)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(label);return n};
 if(!input||typeof input!=="object"||!Array.isArray(input.jobs)||!input.power)throw new TypeError("Missing queue inputs");
 const H=integer(input.horizon,1,200000,"horizon"), power={};
 for(const k of ["busy","idle","down"])power[k]=integer(input.power[k],0,1000000,"power."+k);
 if(input.jobs.length>5000)throw new RangeError("job limit");
 const ids=new Set(),jobs=input.jobs.map((j,i)=>{
  if(!j||typeof j.id!=="string"||!j.id.length||j.id.length>80||ids.has(j.id))throw new TypeError("job identity");
  ids.add(j.id);
  return {id:j.id,at:integer(j.at,0,H,"arrival"),service:integer(j.service,1,200000,"service"),i};
 });
 jobs.sort((a,b)=>a.at-b.at||a.i-b.i);
 let stop=null;
 if(input.stop!==null){
  if(!input.stop||typeof input.stop!=="object")throw new TypeError("stop required: null or interval");
  const start=integer(input.stop.start,0,H-1,"stop start"),end=integer(input.stop.end,start+1,H,"stop end");
  stop={start,end};
 }
 return {H,power,jobs,stop};
}
module.exports={validate};
