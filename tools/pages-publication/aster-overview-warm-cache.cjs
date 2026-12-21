// Same-origin warm-cache switch using only the two manifest-filtered local builds.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),{webkit}=require(process.env.PLAYWRIGHT_MODULE);
const root=process.argv[2],mount='/operations-automation-portfolio/';
const sets=Object.fromEntries(['candidate','rollback'].map(k=>[k,new Map(JSON.parse(fs.readFileSync(path.join(root,k,'manifest.json'),'utf8')).files.map(f=>[f.path,f.sha256]))]));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.json':'application/json','.txt':'text/plain'};
let mode='rollback';
const s=createServer((req,res)=>{
 const uri=new URL(req.url,'http://127.0.0.1'), file0=uri.pathname.slice(mount.length);
 if(!uri.pathname.startsWith(mount))return res.writeHead(404).end();
 const file=!file0||file0.endsWith('/')?file0+'index.html':file0;if(!sets[mode].has(file))return res.writeHead(404,{'Cache-Control':'no-store'}).end();
 const b=fs.readFileSync(path.join(root,mode,'site',file)), rg=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/), start=rg?Number(rg[1]):0,end=rg&&rg[2]?Math.min(Number(rg[2]),b.length-1):b.length-1;
 res.writeHead(rg?206:200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':end-start+1,'Cache-Control':file.endsWith('.html')?'public, max-age=2':'public, max-age=600','Accept-Ranges':'bytes',...(rg?{'Content-Range':'bytes '+start+'-'+end+'/'+b.length}:{})});res.end(req.method==='HEAD'?null:b.subarray(start,end+1));
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),hash=buf=>createHash('sha256').update(buf).digest('hex');
s.listen(0,'127.0.0.1',async()=>{let b;try{
 const base='http://127.0.0.1:'+s.address().port+mount;
 b=await webkit.launch();const p=await b.newPage({viewport:{width:390,height:844}}),results=[];
 const ready=()=>p.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation.'));
 const check=async kind=>{
  const loaded=[];const listener=r=>loaded.push(r.url().slice(base.length));p.on('response',listener);
  const html=await p.goto(base+'enterprise/');assert.equal(hash(await html.body()),sets[kind].get('enterprise/index.html'));await ready();
  const v=await p.locator('a.enterprise-play').count();
  if(kind==='candidate'){assert.equal(v,1);await p.waitForFunction(()=>{const e=document.querySelector('aster-gameplay-preview video');return e&&!e.paused&&e.currentTime>.1},{},{timeout:10000});}
  else assert.equal(v,0);
  const css=await p.locator('link[href*="enterprise.css"]').first().getAttribute('href');
  const boot=await p.locator('script[src*="factory-bootstrap.js"]').getAttribute('src');
  const player=await p.locator('script[src*="gameplay-preview.js"]').count()?await p.locator('script[src*="gameplay-preview.js"]').getAttribute('src'):null;
  const ov=loaded.find(x=>x.startsWith('scripts/factory-views/overview.js?v='));
  for(const [ref,type] of [[css,'text/css'],[boot,'text/javascript'],[ov,'text/javascript'],...(player?[[player,'text/javascript']]:[])]){
   assert.ok(ref);const url=new URL(ref,ref===ov?base:base+'enterprise/'),r=await fetch(url);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),type);assert.equal(hash(Buffer.from(await r.arrayBuffer())),sets[kind].get(url.pathname.slice(mount.length)));
  }
  const newModule=await fetch(base+'enterprise/gameplay-preview.js');assert.equal(newModule.status,kind==='candidate'?200:404);
  p.off('response',listener);results.push({kind,css,boot,overview:ov,player,simulatorLink:v,moduleStatus:newModule.status});
 };
 await check('rollback');
 mode='candidate';await sleep(2500);await check('candidate');
 mode='rollback';await sleep(2500);await check('rollback');
 await p.goto(base);assert.equal(await p.getByRole('link',{name:'Play Aster Works Living Plant',exact:true}).count(),1);
 console.log(JSON.stringify({engine:'WebKit',viewport:390,sameBrowserContext:true,cacheCleared:false,results}));
}catch(e){console.error(e);process.exitCode=1}finally{await b?.close();s.close()}});
