// Stage only verified original assets in the disposable checkout. Never write public Git.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..');
const artifact=process.argv[2];
assert.ok(artifact,'render artifact path required');
const images=[['component-0.webp','component-assembled.webp','3aca23017c9c631c3bde647810ca4480a67be57f690373e9f7cb87fd489ad0f2'],['component-1.webp','component-exploded.webp','2a9c4046d82a404a3765f9371f2da7882b3f14a66669de270ca29eb8cd4c9739']];
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const [source,dest,expected] of images){
 const bytes=fs.readFileSync(path.join(artifact,source));
 assert.equal(digest(bytes),expected,'render identity mismatch');
 fs.writeFileSync(path.join(root,'assets/showcase',dest),bytes,{flag:'wx'});
}
const file=path.join(root,'index.html'),before=fs.readFileSync(file,'utf8');
const anchor='    <section class="bright-gallery" id="industrial-illustration"';
assert.equal(before.split(anchor).length,2);
const markup=fs.readFileSync(path.join(__dirname,'section.html'),'utf8');
const style=fs.readFileSync(path.join(__dirname,'component.css'),'utf8');
assert.equal(before.split('</head>').length,2);
const after=before.replace(anchor,markup+'\n'+anchor).replace('</head>','  <link rel="stylesheet" href="assets/component-explorer.css">\n</head>');
const attr=(s,k)=>[...s.matchAll(new RegExp('\\b'+k+'="([^"]+)"','g'))].map(x=>x[1]);
for(const k of ['id','href'])for(const x of attr(before,k))assert.ok(attr(after,k).includes(x),'lost original '+k+' '+x);
assert.equal(new Set(attr(after,'id')).size,attr(after,'id').length);
fs.writeFileSync(path.join(root,'assets/component-explorer.css'),style,{flag:'wx'});
fs.writeFileSync(file,after);
console.log(JSON.stringify({sourceHome:digest(before),stagedHome:digest(after),css:digest(style),images:images.map(([source,dest,sha256])=>({source,dest,sha256}))}));
