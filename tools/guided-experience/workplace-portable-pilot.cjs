'use strict';
const {execFileSync}=require('node:child_process');const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');const out=process.argv[2];
if(!out)throw Error('Provide a new output directory');
if(fs.existsSync(out))throw Error('Output must not exist');
const route='work/workplace-planning/';
const files=[
 ...fs.readdirSync(path.join(root,route)).filter(n=>/\.(?:html|js|css|json|txt)$/.test(n)).map(n=>route+n),
 'styles.css','assets/hubs.css','assets/favicon.svg','scripts/theme.js','scripts/site-config.js','scripts/app.js','scripts/spatial-default.js',
 'tools/serve.mjs'
];
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest)}
const instructions='Workplace Planning native local review\n\nThis is the actual candidate route and its runtime dependencies, not a second implementation. Node.js is required. In a terminal opened to this extracted folder, run:\n\nnode tools/serve.mjs\n\nOpen http://127.0.0.1:4173/work/workplace-planning/studio.html#workspace in a browser. Use Ctrl+C to stop. The case study is available at http://127.0.0.1:4173/work/workplace-planning/. Other portfolio navigation is deliberately outside this compact route-only package. Do not use file:// because module imports require an HTTP origin. When WebGL is supported, 3D is loaded at the scene; Plan is always available. All data is an original fictional high-level workplace concept; specialist review is required. No corporate login or service is needed. Source and runtime bytes are unchanged in the package. The original native server is loopback only.\n';
fs.writeFileSync(path.join(out,'README-LOCAL.txt'),instructions);
fs.writeFileSync(path.join(out,'launch-workplace.cmd'),'@echo off\r\ncd /d "%~dp0"\r\necho Open http://127.0.0.1:4173/work/workplace-planning/studio.html#workspace\r\nnode tools/serve.mjs\r\n');
const manifest=[...files,'README-LOCAL.txt','launch-workplace.cmd'].sort().map(file=>({file,bytes:fs.statSync(path.join(out,file)).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,file))).digest('hex')}));
fs.writeFileSync(path.join(out,'MANIFEST.json'),JSON.stringify({revision:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),scope:'workplace private candidate; native route only',manifest},null,2)+'\n');
console.log(JSON.stringify({files:manifest.length+1,bytes:manifest.reduce((a,b)=>a+b.bytes,0),out}));