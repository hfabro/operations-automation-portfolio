'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),h=read('work/workplace-planning/studio.html'),studio=read('work/workplace-planning/studio.js'),ren=read('work/workplace-planning/renovation-ui.js');
test('visitor studio no longer exposes file exchange or clipboard controls',()=>{
 assert.doesNotMatch(h,/<input\b[^>]*type=["']file["']|<a\b[^>]*\bdownload(?:\s|=|>)|id="(?:import-dialog|import-layout|export-layout|copy-assistant-instructions|download-brief|renovation-download)"/i);
 for(const code of [studio,ren])assert.doesNotMatch(code,/createObjectURL|\.download\s*=|connectExchange\(|navigator\.clipboard|showOpenFilePicker|showSaveFilePicker/);
 assert.doesNotMatch(studio,/from ['"]\.\/exchange-ui\.js/);
});
test('built-in decisions and on-screen evidence remain accessible',()=>{
 for(const id of ['layout-exchange','example-layout','architecture-dialog','renovation-review','renovation-open-layout','brief-preview','export-heading'])assert.ok(h.includes('id="'+id+'"'),id);
 assert.match(studio,/connectArchitecture\(/);assert.match(studio,/connectRenovation\(/);assert.match(studio,/put\('brief-preview', text\)/);assert.match(ren,/module\.evaluateRenovation/);
 assert.match(read('work/workplace-planning/index.html'),/studio\.html#layout-exchange/);
});
test('no new persistence in changed planning runtime',()=>{
 for(const code of [studio,ren,read('work/workplace-planning/editor.js')])assert.doesNotMatch(code,/\b(?:localStorage|sessionStorage|indexedDB)\b/);
});
