import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const expected={
  "aster-works.webp": {
    "width": 880,
    "height": 503,
    "bytes": 17816,
    "sha256": "8addcf09d1de0a486ee2f6a3fe68eae986931a9d08ae263f09797641ac7c6cd8",
    "blob": "b559f50eb6fe9b8d10f3eb1310cd92d1762284ce"
  },
  "facilities.webp": {
    "width": 888,
    "height": 444,
    "bytes": 16972,
    "sha256": "b74490f7e9bfb311ea6478a59a5b0aee594dc66bef187caea82fc0d2e598c517",
    "blob": "8773b50b649827dd0a94b17a53e52473b2ceb3a6"
  },
  "energy.webp": {
    "width": 888,
    "height": 444,
    "bytes": 16972,
    "sha256": "b74490f7e9bfb311ea6478a59a5b0aee594dc66bef187caea82fc0d2e598c517",
    "blob": "8773b50b649827dd0a94b17a53e52473b2ceb3a6"
  },
  "ladder.webp": {
    "width": 880,
    "height": 440,
    "bytes": 16984,
    "sha256": "6f3b826f691108a103dfd6cb9c2733f3a0c44acbe5db361bcb3c091da1b46357",
    "blob": "fb1d019626261365b5b0aff44b53c7aac6e5e930"
  },
  "kanban.webp": {
    "width": 880,
    "height": 440,
    "bytes": 16984,
    "sha256": "6f3b826f691108a103dfd6cb9c2733f3a0c44acbe5db361bcb3c091da1b46357",
    "blob": "fb1d019626261365b5b0aff44b53c7aac6e5e930"
  }
};
test('retired preview URLs retain exact neutral WebP bytes and original dimensions',()=>{
 for(const [name,meta] of Object.entries(expected)){
  const bytes=readFileSync(new URL('assets/showcase/'+name,root));
  assert.equal(bytes.length,meta.bytes,name);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',name);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha256,name);
 }
});
test('current discovery documents and their canonical builder exclude retired images',()=>{
 for(const path of ['index.html','work/index.html','demos/index.html','enterprise/index.html','tools/aster-enterprise/build.mjs']){
  const source=readFileSync(new URL(path,root),'utf8');
  for(const name of Object.keys(expected))assert.ok(!source.includes('assets/showcase/'+name),path+' references '+name);
 }
});
