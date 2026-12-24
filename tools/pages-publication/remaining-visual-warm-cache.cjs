// Private local cache rehearsal with synthetic visitor records; CAND and REC are exact manifest paths.
const assert=require('node:assert/strict'),{createServer}=require('node:http'),{readFileSync,writeFileSync}=require('node:fs'),{readFile}=require('node:fs/promises'),{resolve,dirname,extname}=require('node:path'),{once}=require('node:events');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const packages=[process.env.REC,process.env.CAND].map(p=>({root:resolve(dirname(p),'site'),files:new Set(JSON.parse(readFileSync(p,'utf8')).files.map(f=>f.path))}));
let current=0;const prefix='/operations-automation-portfolio/';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.mp4':'video/mp4','.txt':'text/plain'};
const server=createServer(async(req,res)=>{const u=new URL(req.url,'http://127.0.0.1');let p=decodeURIComponent(u.pathname.slice(prefix.length));if(p.endsWith('/')||!p)p+='index.html';const pkg=packages[current];try{if(!u.pathname.startsWith(prefix)||!pkg.files.has(p))throw Error('absent');const b=await readFile(resolve(pkg.root,p));const versioned=u.searchParams.has('v')||p.startsWith('enterprise/living-plant/assets/');res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream','Cache-Control':versioned?'public,max-age=600':'no-cache','X-Content-Type-Options':'nosniff'});res.end(b)}catch{res.writeHead(404,{'Cache-Control':'no-store'});res.end('Not found')}});
(async()=>{server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+prefix,browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true});try{const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));let results=[];for(current of [0,1,0]){
 await page.goto(base+'business-intelligence/',{waitUntil:'domcontentloaded'});await page.waitForSelector('h1');
 const bs=await page.locator('script[src*="factory-bootstrap.js"]').getAttribute('src');
 const shell=await page.locator('link[href*="bi-shell.css"]').getAttribute('href');
 assert.equal(bs.includes('beb242794b5d1ca5'),current===1);
 assert.equal(shell.includes('20261224.visual1'),current===1);
 await page.getByText('Start the machine-to-business workflow',{exact:true}).first().waitFor({state:'visible'});
 await page.goto(base+'enterprise/living-plant/?start=guided',{waitUntil:'domcontentloaded'});
 const script=await page.locator('script[type="module"][src*="assets/index-"]').getAttribute('src');assert.equal(script.includes('index-IgaDiQRa.js'),current===1);
 await page.locator('h1').waitFor({state:'visible'});results.push({current,bootstrap:bs,shell,nativeScript:script,heading:await page.locator('h1').innerText()});
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'pass',results,errors},null,2));
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
