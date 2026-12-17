'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=process.env.UX_OUTPUT,engine=process.env.BROWSER_ENGINE,pw=require(process.env.PLAYWRIGHT_MODULE),base='http://127.0.0.1:4696/operations-automation-portfolio/',url=base+'business-intelligence/management-overview.html',frag='#management-review-guide',view=base+'scripts/factory-views/management.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const old='id="management-review-guide" tabindex="-1"',replacement='id="management-review-guide"';
fs.mkdirSync(out,{recursive:true});
const record=x=>{console.log('D19_DIFFERENTIAL '+JSON.stringify(x));fs.appendFileSync(path.join(out,'observations.jsonl'),JSON.stringify(x)+'\n');};
const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:'4696',BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let browser;const failures=[];
 try{
  await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('server '+c)));});
  assert.equal(require(process.env.PLAYWRIGHT_MODULE+'/package.json').version,'1.62.1');
  browser=await pw[engine].launch();
  const snap=p=>p.evaluate(()=>{const g=document.querySelector('#management-review-guide'),s=g?.querySelector('summary'),a=document.activeElement;return {tag:a?.tagName,id:a?.id,active:a?.outerHTML.slice(0,210),summary:a===s,metric:a===document.querySelector('[data-measure="ordered"]'),first:a===g?.querySelector('.management-review-stops a'),open:g?.open,tabindex:g?.getAttribute('tabindex'),history:history.state,url:location.href};});
  for(const mode of ['mounted','static'])for(const variant of ['actual','remove-only'])for(const intent of ['closed','guided']){
   const context=await browser.newContext({javaScriptEnabled:mode==='mounted',viewport:{width:768,height:650},acceptDownloads:false}),p=await context.newPage(),row={engine,source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,mode,variant,intent,trace:[],errors:[],transfers:[]};
   p.on('pageerror',e=>row.errors.push(e.message));p.on('download',()=>row.transfers.push('download'));p.on('filechooser',()=>row.transfers.push('filechooser'));
   try{
    if(variant==='remove-only'){
     const target=mode==='mounted'?view:url+(intent==='guided'?'?review=1':'');
     const marker=mode==='mounted'?old.replaceAll('"','\\"'):old,rep=mode==='mounted'?replacement.replaceAll('"','\\"'):replacement;
     await p.route(target,async route=>{const response=await route.fetch({timeout:10000}),body=await response.text(),file=path.join(root,mode==='mounted'?'scripts/factory-views/management.js':'business-intelligence/management-overview.html');assert.equal(body,fs.readFileSync(file,'utf8'));assert.equal(body.split(marker).length,2);const changed=body.replace(marker,rep);row.fixture={target,original:hash(body),modified:hash(changed),onlyRemoved:marker.slice(rep.length)};await route.fulfill({response,body:changed});});
    }
    await p.goto(url+(intent==='guided'?'?review=1':'')+frag,{waitUntil:'load',timeout:15000});
    if(mode==='mounted')await p.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),null,{timeout:15000});
    const step=async key=>{await p.keyboard.press(key);await delay(80);const v=await snap(p);row.trace.push({key,...v});return v;};
    const initial=await snap(p);row.trace.push({key:'initial',...initial});
    assert.equal(initial.tabindex,variant==='actual'?'-1':null);
    if(mode==='mounted'){
     assert.equal(initial.summary,true);assert.equal(initial.open,intent==='guided');
     const f=await step('Tab');assert.equal(intent==='guided'?f.first:f.metric,true);
     const back=await step('Shift+Tab');row.reverseSummary=back.summary;
     if(variant==='remove-only')assert.equal(back.summary,true);
     if(intent==='guided')assert.equal(back.summary,true);
     if(back.summary&&intent==='closed'){assert.equal((await step('Enter')).open,true);assert.equal((await step('Tab')).first,true);}
    }else{
     // Independent static navigation starts at the document fragment, never script-focuses any element.
     for(let i=0;i<24;i++){const f=await step('Tab');if(f.summary){row.reachedSummary=true;break;}}
     if(row.reachedSummary){const f=await step('Enter');row.opened=f.open;const n=await step('Tab');row.firstAfterEnter=n.first;}
     // Native default link traversal differs by browser: collect static trace, assert only exact markup and no errors here.
    }
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.transfers,[]);
   }catch(e){row.failure=String(e);failures.push({mode,variant,intent,error:String(e)});}
   finally{record(row);await context.close();}
  }
  assert.deepEqual(failures,[]);
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
