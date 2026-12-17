'use strict';
const {validate}=require('./input.cjs');
function tick(input,maxSteps=200000){
 const {H,power,jobs,stop}=validate(input);
 if(!Number.isSafeInteger(maxSteps)||maxSteps<1||H>maxSteps)throw new RangeError("tick budget");
 const arrivals=new Map(), waiting=[],completed=[];let active=null,admitted=0,wip=0,busy=0,idle=0,down=0,energy=0,service=0;
 for(const j of jobs)if(j.at<H){if(!arrivals.has(j.at))arrivals.set(j.at,[]);arrivals.get(j.at).push(j)}
 for(let t=0;t<H;t++){
  for(const j of arrivals.get(t)||[]){waiting.push({...j,left:j.service});admitted++;service+=j.service}
  const stopped=!!stop&&t>=stop.start&&t<stop.end;
  if(!stopped&&!active&&waiting.length)active=waiting.shift();
  wip+=waiting.length+(active?1:0);
  if(stopped){down++;energy+=power.down}
  else if(active){busy++;energy+=power.busy;active.left--;if(active.left===0){completed.push({id:active.id,at:t+1});active=null}}
  else{idle++;energy+=power.idle}
 }
 return {horizon:H,admitted,excluded:jobs.length-admitted,completed,unfinished:waiting.length+(active?1:0),remainingService:waiting.reduce((n,j)=>n+j.left,0)+(active?active.left:0),admittedService:service,wipSeconds:wip,busySeconds:busy,idleSeconds:idle,downSeconds:down,energyWattSeconds:energy};
}
module.exports={tick};
