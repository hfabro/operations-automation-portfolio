// Connected factory canonical route authority. No browser storage or journal state.
const entries=[
 ['overview','enterprise/',{}],
 ['ladder','enterprise/ladder/',{}],
 ['stock','enterprise/replenishment/',{}],
 ['hall','business-intelligence/aster-hall-service.html',{}],
 ['machine','business-intelligence/machine-intelligence.html',{}],
 ['purchasing','business-intelligence/connected-journey.html',{request:'identity',invoice:'identity'}],
 ['report','business-intelligence/business-report.html',{source:['current'],measure:['openCommitment','invoiced','unpaid','paid'],invoice:'identity'}],
 ['work','business-intelligence/work-execution.html',{}],
 ['inbox','business-intelligence/document-inbox.html',{}],
 ['batch','business-intelligence/invoice-batch.html',{}],
 ['executive','enterprise/executive/',{role:['all','finance','reliability','frontline','facilities','manufacturing']}],
 ['management','business-intelligence/management-overview.html',{source:['current'],review:['1']}],
 ['finance','business-intelligence/finance-resolution.html',{source:['current','example'],request:'identity',checkpoint:'digest'}],
 ['methods','business-intelligence/data-and-methods.html',{source:['current']}],
 ['showcase','business-intelligence/',{}]
];
const freezeQueries=queries=>Object.freeze(Object.fromEntries(Object.entries(queries).map(([name,rule])=>[name,Array.isArray(rule)?Object.freeze(rule):rule])));
export const factoryRoutes=Object.freeze(Object.fromEntries(entries.map(([id,path,queries])=>[id,Object.freeze({id,path,file:path.endsWith('/')?path+'index.html':path,queries:freezeQueries(queries)})])));
const paths=new Map(Object.values(factoryRoutes).flatMap(route=>route.path.endsWith('/')?[[route.path,route],[route.file,route]]:[[route.path,route]]));
export const projectBase=new URL('../',import.meta.url).href;
const identity=value=>value.length>0&&value.length<=128&&!/[\x00-\x1f\x7f]/.test(value);
const valid=(rule,value)=>Array.isArray(rule)?rule.includes(value):rule==='identity'?identity(value):rule==='digest'?/^[a-f0-9]{64}$/.test(value):false;
const invalid=(route,reason)=>Object.freeze({kind:'invalid',route:route.id,reason});
export function resolveFactoryTarget(href,from,base=projectBase){
 const root=new URL(base);if(!root.pathname.endsWith('/')||root.search||root.hash)throw Error('Invalid factory project base.');
 let url;try{url=new URL(href,from);}catch{return Object.freeze({kind:'exit'});}
 if(url.origin!==root.origin||url.protocol!==root.protocol||url.username||url.password||!url.pathname.startsWith(root.pathname))return Object.freeze({kind:'exit'});
 const route=paths.get(url.pathname.slice(root.pathname.length));if(!route)return Object.freeze({kind:'exit'});
 // Entry values are temporary mount arguments, never persisted in history or interpolated as markup.
 if(url.search.length>2048)return invalid(route,'Entry selection is too long.');
 const search=new URLSearchParams(),seen=new Set();
 for(const [name,value] of url.searchParams){
  if(seen.has(name)||!Object.hasOwn(route.queries,name)||!valid(route.queries[name],value))return invalid(route,'Unsupported or ambiguous entry selection.');
  seen.add(name);search.set(name,value);
 }
 if(route.id==='finance'&&seen.size&&(!seen.has('source')||!seen.has('request')||!seen.has('checkpoint')))return invalid(route,'Finance entry requires source, request and checkpoint.');
 if(route.id==='purchasing'&&seen.has('request')&&seen.has('invoice'))return invalid(route,'Choose one purchasing record identity.');
 if(route.id==='report'&&seen.has('invoice')&&search.get('source')!=='current')return invalid(route,'Invoice detail requires the current purchasing source.');
 let fragment='';try{fragment=decodeURIComponent(url.hash.slice(1));}catch{return invalid(route,'Invalid section reference.');}
 if(fragment&&!/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/.test(fragment))return invalid(route,'Invalid section reference.');
 const historyURL=new URL(route.path,root);if(fragment)historyURL.hash=fragment;
 return Object.freeze({kind:'route',route:route.id,entrySearch:search.size?'?'+search.toString():'',fragment,historyURL:historyURL.href});
}
export function routeURL(id,base=projectBase){if(!Object.hasOwn(factoryRoutes,id))throw Error('Unregistered factory route.');return new URL(factoryRoutes[id].path,base).href;}
