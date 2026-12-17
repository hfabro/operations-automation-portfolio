'use strict';
const {validate}=require('./input.cjs');
function event(input,maxSteps=20000){
 const {H,power,jobs,stop}=validate(input);
 if(!Number.isSafeInteger(maxSteps)||maxSteps<1||maxSteps>200000)throw new RangeError("event budget");
 let t=0,idx=0,head=0,active=null,wip=0,busy=0,idle=0,down=0,energy=0,service=0,steps=0;
 const q=[],completed=[];
 while(t<H){
  if(++steps>maxSteps)throw new RangeError("event budget exhausted");
  while(idx<jobs.length&&jobs[idx].at===t){const j=jobs[idx++];q.push({...j,left:j.service});service+=j.service}
  const stopped=!!stop&&t>=stop.start&&t<stop.end;
  if(!stopped&&!active&&head<q.length)active=q[head++];
  let next=H;
  if(idx<jobs.length)next=Math.min(next,jobs[idx].at);
  if(stop){if(stop.start>t)next=Math.min(next,stop.start);if(stop.end>t)next=Math.min(next,stop.end)}
  if(active&&!stopped)next=Math.min(next,t+active.left);
  const dt=next-t;if(dt<=0)throw new Error("nonpositive interval");
  wip+=(q.length-head+(active?1:0))*dt;
  if(stopped){down+=dt;energy+=power.down*dt}
  else if(active){busy+=dt;energy+=power.busy*dt;active.left-=dt;if(active.left===0){completed.push({id:active.id,at:next});active=null}}
  else{idle+=dt;energy+=power.idle*dt}
  t=next;
 }
 return {horizon:H,admitted:idx,excluded:jobs.length-idx,completed,unfinished:q.length-head+(active?1:0),remainingService:q.slice(head).reduce((n,j)=>n+j.left,0)+(active?active.left:0),admittedService:service,wipSeconds:wip,busySeconds:busy,idleSeconds:idle,downSeconds:down,energyWattSeconds:energy};
}
module.exports={event};
