'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const resume=read('resume/index.html'),enterprise=read('enterprise/index.html');
test('approved professional source and complete read-only projection',()=>{
 const source=fs.readFileSync(path.join(root,'resume/david-h-fabro-resume.pdf'));
 assert.equal(hash(source),'c478358f914b53292a240a3a2438173380872d328ec55c64de923d0a4a995acc');
 const article=resume.match(/<article id="resume-content"[^>]*>([\s\S]*?)<\/article>/);assert.ok(article);
 const content=article[1].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 assert.equal(hash(content),'89568aeef8f5e0821dd075f329c588648637ca51474017c394e06433903b41b1');
 assert.match(resume,/<meta name="robots" content="noindex">/);
 assert.match(resume,/script-src 'none'; connect-src 'none'/);
 assert.ok(resume.includes("The portfolio's demonstration figures are fictional, not employer results."));
});
test('standalone visitor surfaces offer no file transfer',()=>{
 for(const s of [resume,enterprise]){
  assert.doesNotMatch(s,/<a\b[^>]*\bdownload(?:\s|=|>)/i);
  assert.doesNotMatch(s,/<input\b[^>]*type=["']file["']/i);
 }
 assert.doesNotMatch(resume,/<a\b[^>]*href=["'][^"']+\.pdf(?:[?#][^"']*)?["']/i);
 assert.doesNotMatch(enterprise,/<a\b[^>]*href=["']catalog-v1\.json["']/i);
 assert.match(enterprise,/Inspect source records and methods/);
});
test('enterprise canonical generated projection remains exact',()=>{
 execFileSync(process.execPath,['tools/aster-enterprise/build.mjs','--check'],{cwd:root,stdio:'pipe'});
});
test('new direction supersedes search and visitor persistent file exchange',()=>{
 const doc=read('tools/guided-experience/CONNECTED-FACTORY-DEMO-ONLY.md');
 assert.ok(doc.includes('No visitor file picker'));
 assert.ok(doc.includes('No visitor operational or preference persistence'));
 assert.ok(read('AGENTS.md').includes('CONNECTED-FACTORY-DEMO-ONLY.md'));
 assert.doesNotMatch(read('index.html'),/data-discovery-open|portfolio-discovery|home-discovery\.js/);
});
