// One-time, non-production QA: public references only. No plaintext reference captures written.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const out=process.env.REFERENCE_OUTPUT;
const publicKey=fs.readFileSync(path.join(__dirname,'reference-public.pem'),'utf8');
const targets=[['fruup','https://fruup.petergostev.chatgpt.site/'],['ergo','https://www.aboutamazon.com/amazon-ergo']];
const report={scope:'public design reference captures; no authentication, no reference assets admitted to portfolio',revision:process.env.GITHUB_SHA, capturedAt:new Date().toISOString(), settings:{deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce'},browser:null,cases:[]};
function save(name,bytes){
 const key=crypto.randomBytes(32),iv=crypto.randomBytes(12);
 const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
 const ciphertext=Buffer.concat([cipher.update(bytes),cipher.final()]);
 const envelope={version:1,algorithm:'RSA-OAEP-SHA256/AES-256-GCM',key:crypto.publicEncrypt({key:publicKey,oaepHash:'sha256'},key).toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:ciphertext.toString('base64'),sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
 fs.writeFileSync(path.join(out,name+'.enc.json'),JSON.stringify(envelope));
}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({timeout:30000});
 report.browser=browser.version();
 try{
  for(const [name,url] of targets)for(const [width,height] of [[390,844],[1440,900]]){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce',hasTouch:width<500,acceptDownloads:false});
   const page=await context.newPage(),item={name,url,width,height,captures:[]};report.cases.push(item);
   try{
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
    item.status=response?.status()??null;item.finalUrl=page.url();
    await page.waitForLoadState('load',{timeout:15000}).catch(()=>{});
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4000))]));
    await page.evaluate(()=>Promise.race([Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode())),new Promise(r=>setTimeout(r,4000))]));
    await page.waitForTimeout(500);item.title=await page.title();item.documentHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
    const capture=async suffix=>{const file=name+'-'+width+'-'+suffix;save(file,await page.screenshot({animations:'disabled',timeout:10000}));item.captures.push(file+'.enc.json');};
    await capture('opening');
    if(item.status===200&&name==='ergo'&&item.documentHeight>height*1.4){
     await page.evaluate(()=>window.scrollTo(0,Math.min(innerHeight*.85,document.documentElement.scrollHeight-innerHeight)));
     await page.waitForTimeout(500);await capture('next');
    }
   }catch(e){item.error=String(e).slice(0,500)}finally{await context.close()}
  }
 }finally{await browser.close();fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n')}
 console.log(JSON.stringify(report));
}
run().catch(e=>{console.error(String(e));process.exitCode=1});
