/* Generate neutral same-path WebP retirement markers in pinned Chromium. */
const {readFileSync,writeFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(__dirname,'../..');
const outputs={
 'aster-works.webp':[880,503],
 'facilities.webp':[888,444],
 'energy.webp':[888,444],
 'ladder.webp':[880,440],
 'kanban.webp':[880,440]
};
const mode=process.argv[2]||'--write';
assert.ok(['--write','--check','--emit'].includes(mode)&&process.argv.length<=3,'Use --write, --check or --emit');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:900,height:520},deviceScaleFactor:1});
  const generated=new Map();
  for(const [name,[width,height]] of Object.entries(outputs)){
   const key=width+'x'+height;
   if(!generated.has(key)){
    const data=await page.evaluate(({width,height})=>{
     const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
     const c=canvas.getContext('2d',{alpha:false});
     const bg='#f1f4f7',ink='#172b45',muted='#42566e',accent='#376b8e';
     c.fillStyle=bg;c.fillRect(0,0,width,height);
     c.strokeStyle='#ccd6e0';c.lineWidth=2;c.strokeRect(18,18,width-36,height-36);
     c.fillStyle=accent;c.fillRect(52,52,8,height-104);
     c.fillStyle=ink;c.font='700 22px Arial, sans-serif';c.fillText('PORTFOLIO  /  ARCHIVE NOTICE',84,91);
     const y=Math.round(height/2);
     c.font='700 50px Arial, sans-serif';c.fillText('Preview retired',84,y-12);
     c.fillStyle=muted;c.font='400 28px Arial, sans-serif';c.fillText('Open the current demonstration',84,y+38);
     c.strokeStyle='#b8c6d5';c.beginPath();c.moveTo(84,height-84);c.lineTo(width-60,height-84);c.stroke();
     c.font='400 20px Arial, sans-serif';c.fillText('Historical link retained · independent example available',84,height-49);
     return canvas.toDataURL('image/webp',0.88);
    },{width,height});
    assert.match(data,/^data:image\/webp;base64,/);
    generated.set(key,Buffer.from(data.split(',')[1],'base64'));
   }
   const bytes=generated.get(key);
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   const path='assets/showcase/'+name;
   if(mode==='--check')assert.deepEqual(readFileSync(resolve(root,path)),bytes,path);
   else if(mode==='--write')writeFileSync(resolve(root,path),bytes);
   else{
    const encoded=bytes.toString('base64');
    console.log('PREVIEW '+name+' '+JSON.stringify({width,height,bytes:bytes.length,encodedLength:encoded.length,sha256:createHash('sha256').update(bytes).digest('hex')}));
    for(let i=0;i<encoded.length;i+=1200)console.log('PREVIEW_CHUNK '+name+' '+String(i/1200).padStart(4,'0')+' '+encoded.slice(i,i+1200));
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
