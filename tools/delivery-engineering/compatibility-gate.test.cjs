'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{verify}=require('./compatibility-gate.cjs'),fs=require('node:fs'),path=require('node:path');
const good=e=>Object.fromEntries(['shell','enterprise','bi'].map(g=>[e+'_'+g,{result:'success'}]));
for(const e of ['firefox','webkit']){
 test(e+' complete exact dependencies pass',()=>assert.equal(verify(e,good(e)).length,3));
 for(const result of ['failure','cancelled','skipped','in_progress','queued',null,undefined])test(e+' rejects '+result,()=>{const x=good(e);x[e+'_bi'].result=result;assert.throws(()=>verify(e,x));});
 test(e+' rejects missing dependency',()=>{const x=good(e);delete x[e+'_enterprise'];assert.throws(()=>verify(e,x));});
 test(e+' rejects extra dependency',()=>{const x=good(e);x.other={result:'success'};assert.throws(()=>verify(e,x));});
 test(e+' rejects null result',()=>{const x=good(e);x[e+'_bi']=null;assert.throws(()=>verify(e,x));});
}
test('reject invalid engine and malformed needs',()=>{assert.throws(()=>verify('chromium',good('chromium')));assert.throws(()=>verify('firefox',null));assert.throws(()=>verify('firefox',[]));});
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
test('workflow explicitly maps all six shard calls and both fail-closed gates',()=>{
 const w=read('.github/workflows/validate.yml');
 for(const e of ['firefox','webkit']){
  for(const g of ['shell','enterprise','bi']){assert.ok(w.includes('  '+e+'_'+g+':\n    name: Compatibility shard ('+e+' / '+g+')\n    uses: ./.github/workflows/compatibility-shard.yml\n    with:\n      engine: '+e+'\n      group: '+g+'\n'));}
  const expected='  compatibility_'+e+':\n    name: Compatibility ('+e+')\n    needs: ['+['shell','enterprise','bi'].map(g=>e+'_'+g).join(', ')+']\n    if: ${{ always() }}';
  assert.ok(w.includes(expected));assert.ok(w.includes('COMPATIBILITY_ENGINE: '+e+'\n        run: node tools/delivery-engineering/compatibility-gate.cjs'));
 }
});
test('maintained compatibility inventory preserves exact baseline commands and group mapping',()=>{
 const w=read('.github/workflows/compatibility-shard.yml');
 const found=w.split(/(?=^      - name: )/m).flatMap(s=>{const m=s.match(/if: \$\{\{ inputs\.group == '(shell|enterprise|bi)' \}\}/);return m?s.split('\n').filter(l=>/^\s*(?:run:\s*)?node tools\//.test(l)).map(l=>[m[1],l.trim().replace(/^run:\s*/, '')]):[];});
 // Keep the immutable historical 45-command inventory; CF01 adds one shell guard.
 const baseline=require('./compatibility-inventory.json').commands;
 assert.equal(baseline.length,45);assert.equal(new Set(baseline.map(x=>x[1])).size,45);
 assert.deepEqual(baseline[0],['shell','node tools/test-engine-compatibility.mjs']);
 const expected=[baseline[0],['shell','node tools/guided-experience/cf01-route-matrix.cjs'],...baseline.slice(1)];
 assert.deepEqual(found,expected);
 assert.equal(found.length,46);assert.equal(new Set(found.map(x=>x[1])).size,46);
});
