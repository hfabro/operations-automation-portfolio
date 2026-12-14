const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer }=require('node:http');
const { spawn }=require('node:child_process');
const { randomInt }=require('node:crypto');
const { gzipSync }=require('node:zlib');
const { join }=require('node:path');
const { once }=require('node:events');

const mount='/operations-automation-portfolio';
const workplace=process.argv.includes('--workplace');
const auto=process.argv.includes('--default');
const originPort=randomInt(5910,6290);
const proxyPort=randomInt(6300,6500);
const origin='http://127.0.0.1:'+originPort;
const target='http://127.0.0.1:'+proxyPort+mount+
  (workplace?'/work/workplace-planning/studio.html':'/work/industrial-facility/')+(auto?'':'?view=plan');
const encodedFiles=new Map();

(async()=>{
  const backend=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(originPort),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  const proxy=createServer(async(req,res)=>{
    try {
      let value=encodedFiles.get(req.url);
      if (!value) {
        const response=await fetch(origin+req.url);
        const type=response.headers.get('content-type');
        const body=gzipSync(Buffer.from(await response.arrayBuffer()));
        value={ status:response.status,type,body };
        encodedFiles.set(req.url,value);
      }
      res.writeHead(value.status,{'Content-Type':value.type,'Content-Encoding':'gzip',
        'Content-Length':value.body.length,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
      res.end(value.body);
    } catch {res.writeHead(502);res.end();}
  });
  let browser;
  try {
    await once(backend.stdout,'data');
    proxy.listen(proxyPort,'127.0.0.1');
    await once(proxy,'listening');
    browser=await chromium.launch(process.platform==='win32'?{channel:'msedge'}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const results=[];
    for (let run=0;run<3;run++) {
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
      const page=await context.newPage();
      const session=await context.newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.setCacheDisabled',{cacheDisabled:true});
      await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
      await session.send('Emulation.setCPUThrottlingRate',{rate:4});
      await page.addInitScript(()=>{
        window.labData={lcp:null,cls:0,shifts:[]};
        new PerformanceObserver(obs=>{
          for(const entry of obs.getEntries()) window.labData.lcp=entry.startTime;
        }).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(obs=>{
          for(const entry of obs.getEntries()) if(!entry.hadRecentInput) {
            window.labData.shifts.push([entry.startTime,entry.value]);
            let max=0,total=0,start=0,last=-Infinity;
            for(const [time,value] of window.labData.shifts){if(time-last>1000||time-start>5000){start=time;total=0}total+=value;last=time;max=Math.max(max,total)}
            window.labData.cls=max;
          }
        }).observe({type:'layout-shift',buffered:true});
      });
      const response=await page.goto(target,{waitUntil:'load'});
      if(response.status()!==200) throw Error('Profile navigation HTTP '+response.status()+' '+target);
      await page.locator(workplace?'#studio-results':'#plant-app:not([inert])').waitFor();
      // LCP is a browser observation, not an application readiness signal. Keep missing samples explicit.
      try { await page.waitForFunction(()=>window.labData.lcp!==null,{},{timeout:5000}); }
      catch (error) { if(error.name!=='TimeoutError') throw error; }
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const initial=await page.evaluate(()=>{
        const entries=performance.getEntriesByType('resource');
        entries.push(performance.getEntriesByType('navigation')[0]);
        return {...window.labData,visibility:document.visibilityState,paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),viewport:[innerWidth,innerHeight],requests:entries.length,encoded:entries.reduce((sum,item)=>sum+item.encodedBodySize,0),
          transfer:entries.reduce((sum,item)=>sum+item.transferSize,0),sceneRequests:entries.filter(item=>item.name.includes('scene.bundle.js')).length};
      });
      const activation=await page.evaluate(async ({workplace,auto})=>{
        const trigger=document.querySelector(workplace?'#view-3d':'[data-mode="scene"]');
        const start=performance.now();
        if(auto) document.querySelector(workplace?'#spatial-stage':'#plant-viewport').scrollIntoView({block:'center'});
        else {
          trigger.scrollIntoView({block:'center'});
          await new Promise(resolve=>requestAnimationFrame(resolve));
          trigger.click();
        }
        return new Promise((resolve,reject)=>{
          const check=()=>{
            const canvas=document.querySelector('canvas[data-frames]');
            if(canvas && Number(canvas.dataset.frames)>0) requestAnimationFrame(()=>resolve(performance.now()-start));
            else if(performance.now()-start>12000) reject(Error('Scene did not render'));
            else {
              if (workplace) document.querySelector('#spatial-canvas canvas')?.scrollIntoView({block:'center'});
              requestAnimationFrame(check);
            }
          };
          requestAnimationFrame(check);
        });
      },{workplace,auto});
      const frame=await page.evaluate(async()=>{
        const result=[];
        const canvas=document.querySelector('canvas');
        for(let i=0;i<5;i++) {
          const previous=canvas.dataset.frames;
          const start=performance.now();
          document.querySelector('[data-camera="right"]').click();
          await new Promise((resolve,reject)=>{
            const check=()=>{
              if (canvas.dataset.frames!==previous) requestAnimationFrame(resolve);
              else if (performance.now()-start>5000) reject(Error('Orbit did not render'));
              else requestAnimationFrame(check);
            };
            requestAnimationFrame(check);
          });
          result.push(performance.now()-start);
        }
        const resources=performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.endsWith('/scene.bundle.js'));
        const gl=canvas.getContext('webgl2');
        const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
        return {samples:result,stats:{...canvas.dataset},gpu,requests:resources.length,encoded:resources[0].encodedBodySize,transfer:resources[0].transferSize};
      });
      const after=await page.evaluate(()=>({lcp:window.labData.lcp,cls:window.labData.cls,visibility:document.visibilityState}));
      results.push({initial,activation,frame,after});
      await context.close();
    }
    console.log(JSON.stringify({browser:browser.version(),presentation:auto?'automatic 3D':'explicit Plan, manual activation',results},null,2));
  } finally {
    await browser?.close();
    proxy.close();
    backend.kill();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
