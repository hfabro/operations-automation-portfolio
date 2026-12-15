'use strict';
const assert=require('node:assert/strict');
const GROUPS=Object.freeze(['shell','enterprise','bi']);
function verify(engine,needs){
  assert.ok(['firefox','webkit'].includes(engine),'unsupported engine');
  assert.ok(needs&&typeof needs==='object'&&!Array.isArray(needs),'invalid needs');
  const ids=GROUPS.map(g=>engine+'_'+g).sort();
  assert.deepEqual(Object.keys(needs).sort(),ids,'unexpected/missing dependency');
  for(const id of ids){assert.equal(needs[id]?.result,'success',id+' must succeed');}
  return ids;
}
module.exports={verify};
if(require.main===module){const ids=verify(process.env.COMPATIBILITY_ENGINE,JSON.parse(process.env.NEEDS_JSON));console.log('PASS '+ids.join(', '));}
