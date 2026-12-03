const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'msedge'});const base='https://hfabro.github.io/operations-automation-portfolio/';
for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:844},hasTouch:width===390});
 const visited=[];
 for(const [text,path] of [['Work','work/'],['Demos','demos/'],['Smart Factory','smart-factory/'],['Business Intelligence','business-intelligence/'],['About','about/'],['Resume','resume/'],['Contact','#contact']]){
  await p.goto(base);
  if(width===390){const menu=p.locator('[data-nav-toggle]');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');}
  await p.locator('.primary-nav').getByRole('link',{name:text,exact:true}).click();
  await p.waitForURL(base+path);visited.push(text);
 }
 console.log(width,visited.join(', '));await p.close();
}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
