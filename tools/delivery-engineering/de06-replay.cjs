'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),{classify}=require('./impact-routing.cjs');
const root=process.argv[2],out=process.argv[3],git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',maxBuffer:16*1024*1024});
const cases=[
 {pr:111,base:'62d2106c09e659c19fe16cc83d7dade89ad96b52',head:'8ef228f5bfd99f047edddb8d6fb2c9ac7ec55935',count:7},
 {pr:112,base:'8ef228f5bfd99f047edddb8d6fb2c9ac7ec55935',head:'0142a09421d64b80cde349078f8946c846e0a644',count:7},
 {pr:113,base:'0142a09421d64b80cde349078f8946c846e0a644',head:'1b66281b7760702d504e19bb0ed142906dfaa336',count:5}
];
const results=cases.map(c=>{assert.equal(git('rev-parse',c.head+'^1').trim(),c.base);const lines=git('diff','--name-status','--no-renames',c.base,c.head).trim().split('\n');assert.equal(lines.length,c.count);const files=lines.map(l=>{const [s,filename]=l.split('\t');assert.ok(['A','M','D'].includes(s));return {filename,status:{A:'added',M:'modified',D:'removed'}[s]};});const r=classify(files);assert.equal(r.requiredStandardResults,12);assert.equal(r.maySkipReleaseGate,false);assert.ok(r.classes.includes('release-infrastructure'));return {...c,result:r};});
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({passed:true,results,limitations:['Historical replay, not a measured timing improvement','Path rules do not establish dependency completeness or release-test exclusion']},null,2)+'\n');console.log('PASS exact historical first-parent diffs for PR111/112/113; all retain complete mandatory release suite');
