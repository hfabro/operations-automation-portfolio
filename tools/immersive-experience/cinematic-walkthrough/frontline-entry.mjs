import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../../../assets/route-editorial.css',import.meta.url));
const version=createHash('sha256').update(css.toString('utf8').replace(/\r\n/g,'\n')).digest('hex').slice(0,16);
const entries={
 'ladder-inspection':['Verify the asset identity, record inspection observations and route exceptions for independent review.','demo','Try the inspection'],
 'digital-kanban':['Match the stock card, request supplies, confirm a transfer and keep outstanding quantities visible.','kanban-console','Try replenishment'],
 'toolbox-talks':['Lead a bilingual crew briefing, check individual understanding and reconcile completion evidence.','briefing','Start the briefing'],
 'ehs-control':['Record evidence for a scheduled control, resolve exceptions and obtain independent review.','system','Try the control workflow'],
 'electrical-analytics':['Inspect the coverage and reliability of fictional energy records before comparing costs and opportunities.','system','Explore electrical analytics'],
 'forklift-fleet':['Review fictional fleet readiness, charging comparisons and the evidence required for a management decision.','system','Explore fleet analytics'],
 'service-intake':['Confirm an observation, route it to the responsible role and record a traceable request.','system','Start the service report'],
 'plant-operations-hub':['Choose a workflow by the decision you need to make. Each example has its own records and evidence.','system','Explore decision directory']
};
export function frontlineEntry(html,slug){
 const entry=entries[slug];if(!entry&&!['cmms-lifecycle','compliance-workflow'].includes(slug))return html;
 const link='<link rel="stylesheet" href="../../assets/route-editorial.css?v='+version+'">';
 if(!html.includes('route-editorial.css')) html=html.replace('</head>',link+'\n</head>');
 html=html.replace('class="demo-workspace-page"','class="demo-workspace-page frontline-demo"');
 if(!entry)return html;
 const [lead,id,action]=entry;
 const re=/<section class="ops-intro">([\s\S]*?)<p>([\s\S]*?)<\/p><p class="ops-caption">([\s\S]*?)<\/p>(?:<a class="demo-jump-link"[^>]*>[\s\S]*?<\/a>)?(<details class="ops-disclosure">[\s\S]*?<\/details>)(<div class="demo-support">[\s\S]*?<\/div>)<\/section>/;
 const m=html.match(re);if(!m)throw Error('frontline introduction structure changed: '+slug);
 const scope=m[4].replace(/<summary>Independent example scope and privacy<\/summary>/,'<summary>Scope &amp; privacy</summary>').replace('</details>','<p>'+m[3]+'</p></details>');
 const support=m[5].replace('<summary>How to try this demo</summary>','<summary>How to try this demo</summary>').replace('</summary>','</summary><p>'+m[2]+'</p>');
 const contextArt={
 'ehs-control':['../../demos/compliance-workflow/art/assurance-bench.webp','1000','667','Representative evidence review workspace'],
 'service-intake':['../../demos/facility-leaks/art/facilities-desk-phone.webp','720','432','Representative service coordination workplace'],
 'plant-operations-hub':['../../walkthrough/art/office.webp','1672','941','Representative manufacturing management workplace']
 }[slug];
 const visual=contextArt?'<figure class="frontline-context"><img src="'+contextArt[0]+'" width="'+contextArt[1]+'" height="'+contextArt[2]+'" alt="'+contextArt[3]+'" decoding="async" loading="lazy"><figcaption>'+contextArt[3]+'</figcaption></figure>':'';
 const entryHtml='<section class="ops-intro"><div class="frontline-story">'+m[1]+'<p>'+lead+'</p><p class="ops-caption">'+(slug==='plant-operations-hub'?'Independent read-only directory · No shared plant data or production connections.':['electrical-analytics','forklift-fleet'].includes(slug)?'Read-only fictional analysis · No production connections.':'Real-world workflow · Fictional session · No production connections.')+'</p></div><div class="frontline-entry"><a class="frontline-launch" href="#'+id+'">'+action+'</a>'+visual+'<div class="frontline-help">'+scope+support+'</div></div></section>';
 return html.replace(re,()=>entryHtml);
}
