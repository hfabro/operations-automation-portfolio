// Same-origin local cache simulation; never opens GitHub Pages.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const [release, rollback, ...extra] = process.argv.slice(2);
assert.ok(release && rollback && !extra.length,'supply exact release and rollback package directories');
const mount='/operations-automation-portfolio/';
const pilot='enterprise/production-pilot/';
const pagePath=mount+pilot;
const css='pilot.css';
const htmlMaxAge=6;
const sha=b=>createHash('sha256').update(b).digest('hex');
function load(dir){
  const m=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
  const read=path=>{
    const b=readFileSync(join(dir,'site',path));
    assert.equal(sha(b),m.files.find(x=>x.path===path)?.sha256);
    return b;
  };
  const home=read(pilot+'index.html'), style=read(pilot+css);
  const path=home.toString().match(/href="(pilot\.css(?:\?v=[a-f0-9]{16})?)"/)?.[1];
  assert.ok(path,'Pilot must name its stylesheet');
  return {home,style,path};
}
const versions={release:load(release),rollback:load(rollback)};
assert.equal(versions.release.path,'pilot.css?v='+sha(versions.release.style).slice(0,16));
assert.equal(versions.rollback.path,'pilot.css');
assert.notEqual(sha(versions.release.style),sha(versions.rollback.style));
(async()=>{
  let active='rollback', server, browser, originError;
  const wire=[], stages=[];
  try{
    server=createServer((req,res)=>{
      try{
        const url=new URL(req.url,'http://127.0.0.1');
        const path=url.pathname, asset=versions[active];
        let bytes, type, maxAge=0;
        if(path===pagePath) {bytes=asset.home;type='text/html';maxAge=htmlMaxAge;}
        else if(path===pagePath+css){bytes=asset.style;type='text/css';maxAge=600;}
        else {
          const safe=path.startsWith(mount)&&/^[\w.\-/]+$/.test(path)&&!path.includes('..');
          if(safe && path!==mount) {
            const resource=path.slice(mount.length);
            const dir=active==='release'?release:rollback;
            const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
            if(manifest.files.some(x=>x.path===resource)) {
              bytes=readFileSync(join(dir,'site',resource));
              type=({css:'text/css',js:'text/javascript',mjs:'text/javascript',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml'})[resource.split('.').at(-1)]||'application/octet-stream';
            }
          }
          if(!bytes){res.writeHead(404,{'Cache-Control':'no-store'}).end();return;}
        }
        if(path===pagePath||path===pagePath+css)
          wire.push({package:active,path:path+url.search,time:Date.now(),sha256:sha(bytes),contentType:type,maxAge});
        res.writeHead(200,{'Content-Type':type,'Cache-Control':maxAge?'private, max-age='+maxAge:'no-store'}).end(bytes);
      }catch(e){originError=e;res.writeHead(500).end();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const base='http://127.0.0.1:'+server.address().port+pagePath;
    browser=await chromium.launch();
    const ctx=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:true});
    const page=await ctx.newPage();
    async function visit(stage,expected,expectedNetwork){
      const mark=wire.length;
      // Do not reload, intercept requests, or clear the browser HTTP cache.
      await page.goto('about:blank');
      assert.equal((await page.goto(base,{waitUntil:'load'})).status(),200);
      const v=versions[expected];
      const info=await page.evaluate(()=>{
        const nav=document.querySelector('nav[aria-labelledby="production-journey-title"]');
        const sheet=[...document.styleSheets].find(s=>s.href?.includes('pilot.css'));
        const cards=[...nav.querySelectorAll('ol a')];
        return {choices:cards.map(a=>({name:(a.querySelector('strong')||a).textContent.trim(),
          href:a.getAttribute('href')})), startAnywhere:nav.textContent.includes('Start anywhere.'),
          cardGrid:getComputedStyle(nav.querySelector('ol')).display==='grid',
          stylesheet:sheet?.href,rules:sheet?.cssRules.length};
      });
      assert.deepEqual(info.choices,[
        {name:'Plan a shift',href:'#plan-a-shift'},
        {name:'Recover from a disruption',href:'disruption/'},
        {name:'Protect the deadline',href:'delivery-risk/'},
        {name:'Decide what ships',href:'customer-delivery/'},
      ]);
      assert.equal(info.cardGrid,expected==='release');
      if(expected==='release')assert.ok(info.startAnywhere);
      assert.equal(info.stylesheet,base+v.path);
      assert.ok(info.rules>0,'parsed and applied CSS');
      const rows=wire.slice(mark);
      assert.deepEqual(rows.map(x=>x.path),expectedNetwork);
      for(const row of rows){
        assert.equal(row.package,expected);
        if(row.path!==pagePath){assert.equal(row.contentType,'text/css');assert.equal(row.sha256,sha(v.style));}
        else assert.equal(row.sha256,sha(v.home));
      }
      assert.equal(originError,undefined);
      stages.push({stage,expected,...info,originRequests:rows});
      return rows.find(x=>x.path===pagePath)?.time;
    }
    async function expire(time){assert.ok(time);await new Promise(r=>setTimeout(r,Math.max(0,time+(htmlMaxAge+1)*1000-Date.now())));}
    const old=await visit('warm live entry-placement rollback baseline','rollback',[pagePath,pagePath+versions.rollback.path]);
    active='release';
    await visit('old HTML and CSS remain fresh after a package switch','rollback',[]);
    await expire(old);
    const updated=await visit('normal navigation loads the candidate with a new CSS key','release',[pagePath,pagePath+versions.release.path]);
    await visit('candidate CSS stays cached on normal navigation','release',[]);
    active='rollback';
    await visit('candidate HTML remains fresh immediately after rollback','release',[]);
    await expire(updated);
    await visit('normal navigation restores the prior HTML and cached CSS','rollback',[pagePath]);
    const nav=page.getByRole('link',{name:'Plan a shift',exact:true});
    assert.equal(await nav.count(),1);
    await ctx.close();
    console.log(JSON.stringify({browser:browser.version(),htmlMaxAgeSeconds:htmlMaxAge,cssMaxAgeSeconds:600,stages},null,2));
  }finally{
    if(browser)await browser.close();
    if(server)server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
