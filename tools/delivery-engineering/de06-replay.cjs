'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),{classify}=require('./impact-routing.cjs');
const root=process.argv[2],out=process.argv[3],git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',maxBuffer:16*1024*1024});
const cases=[
 {pr:111,base:'62d2106c09e659c19fe16cc83d7dade89ad96b52',head:'8ef228f5bfd99f047edddb8d6fb2c9ac7ec55935',count:7},
 {pr:112,base:'8ef228f5bfd99f047edddb8d6fb2c9ac7ec55935',head:'0142a09421d64b80cde349078f8946c846e0a644',count:7},
 {pr:113,base:'0142a09421d64b80cde349078f8946c846e0a644',head:'1b66281b7760702d504e19bb0ed142906dfaa336',count:5}
,
{"pr":95,"base":"e09095b19ccc19a86925ae96a3d87a40f2423c85","head":"e34709ec62f93949f8ade348f6c23210cd2334c5","count":9,"expected":"broad"},
{"pr":104,"base":"69b8a3d91b2cbf42d1f8aaeaa98f5aa7811bcef5","head":"b8a7038983954822e7388751fec340a1144bae59","count":136,"expected":"broad"},
{"pr":108,"base":"3be6a3b93347ed4d5d3f228eeb7460f1e64a9d67","head":"1c24e47c5abb48557788ea6451f467790439300e","count":15,"expected":"broad"},
{"pr":110,"base":"091f88a94b12cc3e88344c84dc727f84c546dfce","head":"62d2106c09e659c19fe16cc83d7dade89ad96b52","count":8,"expected":"bounded"}
];
const results=cases.map(c=>{assert.equal(git('rev-parse',c.head+'^1').trim(),c.base);const lines=git('diff','--name-status','--no-renames',c.base,c.head).trim().split('\n');assert.equal(lines.length,c.count);const files=lines.map(l=>{const [s,filename]=l.split('\t');assert.ok(['A','M','D'].includes(s));return {filename,status:{A:'added',M:'modified',D:'removed'}[s]};});const r=classify(files);assert.equal(r.requiredStandardResults,12);assert.equal(r.maySkipReleaseGate,false);if(c.expected==='bounded'){assert.ok(r.classes.includes('spatial'));assert.ok(r.earlyDiagnosticOrder.length<11);}else{assert.equal(r.earlyDiagnosticOrder.length,11);}return {...c,result:r};});
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({passed:true,results,limitations:['Historical replay, not a measured timing improvement','Path rules do not establish dependency completeness or release-test exclusion']},null,2)+'\n');console.log('PASS exact historical first-parent diffs for seven releases; all retain complete mandatory release suite');
