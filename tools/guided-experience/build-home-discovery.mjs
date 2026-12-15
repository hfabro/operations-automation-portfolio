// Home-only projection. The native enterprise and BI manifests own destination identity.
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {catalog} from '../aster-enterprise/catalog.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
function project(catalog,bi,home){
 const routes=new Map(catalog.routes.map(x=>[x.url,x.family]));
 const families=new Map(catalog.families.map(x=>[x.id,x.name]));
 const entries=new Map();
 const human=s=>s.replace(/\.html$/,'').split(/[-_]+/).filter(Boolean).map(w=>/^(bi|cmms|erp|qr|ehs|p2p)$/.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1)).join(' ');
 const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
 const routeOf=url=>url.split(/[?#]/)[0];
 const titleOf=url=>{const route=routeOf(url);const tail=route.replace(/\/$/,'').split('/').pop();return human(tail||'Home');};
 const add=(url,label,detail,source,keywords='')=>{
  if(typeof url!=='string'||!url||url==='404.html'||url.startsWith('#'))return;
  if(!/^[a-z0-9][a-z0-9./_-]*(?:\?[a-zA-Z0-9_=&.%-]+)?(?:#[a-zA-Z0-9_.:-]+)?$/.test(url)||url.split(/[?#]/)[0].split('/').includes('..'))throw Error('unsafe discovery route '+url);
  const route=routeOf(url);
  if(!routes.has(route))throw Error('unadmitted route '+url);
  label=clean(label);detail=clean(detail);keywords=clean(keywords);
  if(!label)throw Error('empty label '+url);
  if(entries.has(url)){
   const e=entries.get(url);e.keywords=clean([e.keywords,label,detail,keywords].join(' '));return;
  }
  entries.set(url,{url,label,detail,source,keywords:clean([titleOf(url),families.get(routes.get(route))??'',keywords].join(' '))});
 };
 // The only two career shortcuts are already explicit links on the homepage.
 for(const [url,label,detail] of [['resume/','Professional résumé','Career history and qualifications'],['about/#credentials','Education and credentials','Degrees and professional credentials']]){
  if(!home.includes('href="'+url+'"'))throw Error('career link missing '+url);
  add(url,label,detail,'homepage');
 }
 for(const x of catalog.roles)add(x.url,x.task,x.name,'enterprise roles');
 add(catalog.executive.url,catalog.executive.label,'Executive decisions and supporting evidence','enterprise executive');
 for(const x of catalog.sites)add(x.link.url,x.link.label,x.role+' · '+x.name,'enterprise sites',x.task);
 for(const x of [catalog.hallService,catalog.hallLadder,catalog.hallStock,catalog.industrialStudy])add(x.url,x.label,'Native fictional experience','enterprise scenarios');
 for(const x of [catalog.workflow.start,catalog.workflow.review,catalog.workflow.methods,...catalog.workflow.steps])add(x.url,x.label,'Connected business workflow','enterprise workflow',x.text);
 for(const p of bi.pages){const url=p.output==='index.html'?'business-intelligence/':'business-intelligence/'+p.output;add(url,p.label,p.title,'BI manifest');}
 for(const x of catalog.routes){if(!x.url||x.url==='404.html')continue;const kind=x.url.startsWith('demos/')?'Independent demo':x.url.startsWith('work/')?'Project or native workspace':x.url.startsWith('enterprise/')?'Enterprise evidence':x.url.startsWith('business-intelligence/')?'Business intelligence':'Portfolio';add(x.url,titleOf(x.url),kind+' · '+(families.get(x.family)??human(x.family)),'enterprise routes');}
 return [...entries.values()];
}
function render(entries){
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const items=entries.map(e=>'        <li data-discovery-item data-search="'+escape(e.keywords)+'"><a href="'+escape(e.url)+'"><strong>'+escape(e.label)+'</strong><span>'+escape(e.detail)+'</span></a></li>').join('\n');
 return '    <!-- BEGIN generated homepage discovery -->\n    <dialog id="portfolio-discovery" class="portfolio-discovery" aria-labelledby="discovery-title">\n      <div class="discovery-header"><div><p class="showcase-label">Portfolio directory</p><h2 id="discovery-title">Find an experience</h2></div><button type="button" class="discovery-close" data-discovery-close aria-label="Close experience finder">Close</button></div>\n      <p id="discovery-help">Search career evidence, working examples and technical methods. Open the original destination directly.</p>\n      <div class="discovery-search"><label for="discovery-query">Search experiences</label><div><input id="discovery-query" type="search" maxlength="100" autocomplete="off" spellcheck="false" placeholder="e.g. maintenance, workplace, credentials" aria-describedby="discovery-help"><button type="button" data-discovery-clear>Clear</button></div></div>\n      <p class="discovery-status" role="status" aria-live="polite" data-discovery-status>'+entries.length+' destinations</p>\n      <p hidden data-discovery-empty>No matching experiences. Try fewer words, another term, or clear the search.</p>\n      <ul class="discovery-results" aria-label="Experience destinations">\n'+items+'\n      </ul>\n    </dialog>\n    <!-- END generated homepage discovery -->';
}
export {project,render};
export function build({check=false}={}){
 const homePath=resolve(root,'index.html'),home=readFileSync(homePath,'utf8');
 const bi=JSON.parse(readFileSync(resolve(root,'tools/bi-public-manifest.json'),'utf8'));
 const published=JSON.parse(readFileSync(resolve(root,'enterprise/catalog-v1.json'),'utf8'));
 assert.deepEqual(published,JSON.parse(JSON.stringify(catalog)),'enterprise projection must be current');
 const entries=project(catalog,bi,home.replace(/    <!-- BEGIN generated homepage discovery -->[\s\S]*?    <!-- END generated homepage discovery -->/g,''));
 for(const e of entries){const u=new URL(e.url,'https://portfolio.invalid/');let target=resolve(root,'.'+u.pathname);assert.ok(target.startsWith(root)&&existsSync(target),e.url);if(statSync(target).isDirectory())target=resolve(target,'index.html');const text=readFileSync(target,'utf8');if(u.hash){const id=decodeURIComponent(u.hash.slice(1));assert.ok(text.includes('id="'+id+'"')||text.includes("id='"+id+"'"),'missing fragment '+e.url);}}
 const pattern=/    <!-- BEGIN generated homepage discovery -->[\s\S]*?    <!-- END generated homepage discovery -->/g;
 assert.equal((home.match(pattern)||[]).length,1,'one generated block required');
 const next=home.replace(pattern,()=>render(entries));
 if(check)assert.equal(next,home,'discovery projection stale: run node tools/guided-experience/build-home-discovery.mjs');else if(next!==home)writeFileSync(homePath,next);
 console.log('Home discovery '+(check?'verified':'generated')+': '+entries.length+' admitted destinations');return entries;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))build({check:process.argv.includes('--check')});
