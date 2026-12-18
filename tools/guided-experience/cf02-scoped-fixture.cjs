'use strict';
// Isolated E3 negative-path transport. This module is served only by the Playwright
// interception after real canonical entry checks; no production test API or storage shim.
const factoryBootstrapPath=require('../factory-bootstrap-path.cjs');
const assert=require('node:assert/strict');
async function mountScopedFixture(page,base,url,kind,key,{raw:initial=null,denyRead=false}={}){
 assert.ok(['ladder','stock','hall'].includes(kind));
 assert.equal(new URL(url).origin,new URL(base).origin);
 const script=base+factoryBootstrapPath;
 const module=`
 const root=document.getElementById('main'),markup=root.innerHTML;
 const key=${JSON.stringify(key)},kind=${JSON.stringify(kind)};
 let raw=JSON.parse(${JSON.stringify(JSON.stringify(initial))}),fail=false,readDenied=${JSON.stringify(denyRead)},writeDenied='',removeDenied='',controller;
 const scope=k=>{if(k!==key)throw Error('Fixture source outside scope');};
 const storage=Object.freeze({getItem(k){scope(k);if(readDenied)throw Error('storage access denied');return raw;},setItem(k,value){scope(k);if(fail||writeDenied)throw Error(writeDenied||'Simulated failed write.');raw=value;},removeItem(k){scope(k);if(fail||removeDenied)throw Error(removeDenied||'Simulated failed write.');raw=null;}});
 let mount,options;
 if(kind==='ladder'){
  ({mountLadder:mount}=await import('../enterprise/ladder/ladder-controller.js'));options={storage};
 }else{
  const view=(await import('./factory-views/executive.js')).default;
  for(const ref of view.scripts){const element=document.createElement('script');element.src=new URL('../'+ref,import.meta.url).href;element.async=false;await new Promise((yes,no)=>{element.onload=yes;element.onerror=no;document.head.append(element);});}
  if(kind==='stock'){({mountStock:mount}=await import('../enterprise/replenishment/stock-controller.js'));options={storage,policy:globalThis.AsterStockPolicy,purchasing:globalThis.Journey,reporting:globalThis.BusinessReport};}
  else {({mountHall:mount}=await import('../business-intelligence/aster-hall-controller.js?v=83943d4e6ce4e049'));options={storage,service:globalThis.AsterHallService};}
 }
 function remount(){controller?.dispose();root.innerHTML=markup;controller=mount(root,options);}
 remount();
 window.__cf02ScopedFixture=Object.freeze({read:()=>raw,replace(value){raw=value;remount();},remount,failWrite(value){fail=value;},changeRaw(value){raw=value;},denyWrite(message){writeDenied=message;},denyRemove(message){removeDenied=message;}});
 `;
 let served=0;
 await page.route(script,route=>{
  if(route.request().frame().url()!==url)return route.abort();
  served++;return route.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:module});
 });
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02ScopedFixture);
 assert.equal(served,1);
}
module.exports={mountScopedFixture};
