'use strict';
// Reconstruct from exact PR125 in a disposable clean checkout.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),mode=process.argv[3];
const base='eb42608745fb42e80089d4ffb5f35c5cb3ab0b24';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),base);assert.equal(git('rev-parse','HEAD^{tree}'),'6fb8dbf29d4aa736c16a759073ed4ac6f304299e');assert.equal(git('status','--porcelain'),'');
assert.ok(['C2','C3','reflow','C2-reflow','C3-reflow','reflow2','C2-reflow2','G2','G2-context','paired-reflow2'].includes(mode));
const read=(f,sha)=>{const buf=fs.readFileSync(path.join(root,f));assert.equal(createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex'),sha,f);return buf.toString('utf8');};
const write=(f,v)=>fs.writeFileSync(path.join(root,f),v,'utf8');
function once(s,a,z){assert.equal(s.split(a).length,2,'exact anchor '+a.slice(0,80));return s.replace(a,z);}
const inventory=(s,re)=>[...s.matchAll(re)].map(m=>m[1]).sort();
const allowed=[];
if(mode.startsWith('C')){
 const name='index.html',cssName='assets/bright-home.css',before=read(name,'ba566699e56f6e6ab8bc0dc82733404b3a33d05c'),css=read(cssName,'02b763c79ceacf3a2822e669798c73c03dca06e5');
 const challenge='<a class="showcase-link" href="demos/#demo-library">Try a business challenge</a>';
 const performance='<a class="showcase-link" href="business-intelligence/management-overview.html?review=1#management-review-guide">Review business performance</a>';
 const factory='<a class="showcase-link home-factory-entry" href="work/industrial-facility/#workbench">Explore the factory</a>';
 const c3=mode.startsWith('C3');
 let after=once(before,'            '+challenge+'\n            '+performance+'\n','');
 if(c3)after=once(after,'            '+factory+'\n','');
 after=once(after,'        <nav class="home-quick-links" aria-label="Portfolio paths and contact">','        <nav class="d25-other-paths" aria-label="More decisions and evidence">\n            '+(c3?factory+'\n            ':'')+challenge+'\n            '+performance+'\n        </nav>\n        <nav class="home-quick-links" aria-label="Portfolio paths and contact">');
 after=once(after,'<section class="home-intro home-canvas"','<section class="home-intro home-canvas d25-'+(c3?'c3':'c2')+'"');
 for(const re of [/\bhref="([^"]+)"/g,/\bid="([^"]+)"/g,/\bsrc="([^"]+)"/g,/\baria-controls="([^"]+)"/g])assert.deepEqual(inventory(after,re),inventory(before,re),'inventory '+re);
 const p='.home-page .home-canvas.d25-'+(c3?'c3':'c2');
 let extra='\n/* D25 disposable mobile hierarchy study. */\n'+p+' .d25-other-paths{grid-area:other;min-width:0;display:flex;flex-wrap:wrap;gap:0 1rem;border-top:1px solid var(--canvas-border);padding-top:.15rem}\n'+p+' .d25-other-paths a{display:inline-flex;align-items:center;min-height:44px;max-width:100%;overflow-wrap:anywhere;color:var(--canvas-accent);text-underline-offset:.2em}\n'+p+' .d25-other-paths a:focus-visible{outline:3px solid var(--canvas-accent);outline-offset:2px}\n@media(min-width:601px){'+p+' .home-intro-grid{grid-template-areas:"position exhibit" "proof exhibit" "other other" "links links";grid-template-rows:auto auto auto auto}}\n@media(max-width:600px){'+p+' .home-intro-grid{grid-template-areas:"position" "exhibit" "proof" "other" "links";grid-template-columns:minmax(0,1fr)}'+p+' .home-decision-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 .35rem;max-width:none}'+p+' .home-decision-actions a{grid-column:auto;overflow-wrap:anywhere}'+p+' .home-decision-actions .home-decision-entry{grid-column:1/-1}'+p+' .home-decision-actions .home-factory-entry{border:0;border-radius:0;text-decoration:underline}'+p+' .home-decision-actions a[href="resume/"]{grid-column:'+(c3?'1/-1':'auto')+'}}\n';
 if(c3)extra+=p+' .home-decision-actions .home-decision-entry{grid-column:span 8}\n@media(max-width:600px){'+p+' .home-decision-actions .home-decision-entry{grid-column:1/-1}}\n';
 write(name,after);write(cssName,css.trimEnd()+'\n'+extra);allowed.push(name,cssName);
}
if(mode.includes('reflow')&&!mode.endsWith('reflow2')){
 const name='assets/home.css',css=read(name,'1e123a96ae1d337f8facc7710d0f76748a0324dc');
 // Narrow experimental reflow: preserve the intentional horizontal project rail; constrain its own intrinsic size.
 write(name,css.trimEnd()+'\n/* D25 isolated project rail reflow trial. */\n.home-page .home-work #selected-demos,.home-page .home-work .showcase-projects,.home-page .home-work .showcase-filter,.home-page .home-work .showcase-filter > [role="group"]{min-width:0;max-width:100%}\n.home-page .home-work .showcase-filter > [role="group"],.home-page .home-work .gallery-navigation{flex-wrap:wrap}\n.home-page .home-work .home-project .showcase-project-copy{min-width:0;overflow-wrap:anywhere}\n.home-page .home-work .home-project .showcase-preview{max-width:100%;height:auto}\n.home-page .home-work .home-project .project-case{margin-inline-start:0;margin-inline-end:.85rem;max-width:100%}\n');allowed.push(name);
}
if(mode.endsWith('reflow2')){
 const name='assets/home.css',css=read(name,'1e123a96ae1d337f8facc7710d0f76748a0324dc');
 // The intentional project rail is contained. Actual escaping descendants are in the machine evidence panel.
 write(name,css.trimEnd()+'\n/* D25 isolated machine evidence reflow: preserve natural wrapping and target size. */\n.home-page .home-machine-proof{grid-template-columns:minmax(0,1fr) minmax(0,.8fr)}\n.home-page .home-machine-proof > *{min-width:0}\n.home-page .home-machine-proof .home-feature figcaption{flex-wrap:wrap}\n.home-page .home-machine-proof .home-feature figcaption > span{min-width:0;overflow-wrap:anywhere}\n.home-page .home-machine-proof .home-feature figcaption > a{flex:0 1 auto;min-width:0;max-width:100%;overflow-wrap:anywhere}\n@media(max-width:700px){.home-page .home-machine-proof{grid-template-columns:minmax(0,1fr)}}\n');allowed.push(name);
}
if(mode==='G2'||mode==='G2-context'||mode==='paired-reflow2'){
 const name='tools/bi-prototype/preview/aster-hall-service.html',cssName='tools/bi-prototype/preview/aster-hall-service.css',controller='tools/bi-prototype/preview/aster-hall-controller.js';
 const html=read(name,'514a1133e1c033f350c749c4226bea1d0ada5ae8'),css=read(cssName,'ff4944a2fd4d70db42950cf6401e479e65829e5c'),js=read(controller,'806ca51633959339ca5ab808870aa0b06a619f3d');
 write(name,once(html,'<summary>Case sources, completed decisions and full reconciliation</summary>','<summary>Case sources, completed decisions and full reconciliation</summary>\n    <p id="hall-condition-help" class="hall-condition-help" hidden><strong>Choosing a response:</strong> Monitoring keeps watching readings without starting service. Releasing scope begins the governed service review; it does not approve purchasing, payment or completed work.</p>'));
 write(cssName,css.trimEnd()+'\n/* D25 contextual decision explanation uses the existing optional disclosure. */\n.hall-condition-help{margin:.35rem 0 .7rem;max-width:68ch;border-inline-start:3px solid var(--brand-line);padding-inline-start:.65rem}\n.hall-condition-help[hidden]{display:none}\n');
 let changed=once(js,"monitor: 'Review the two readings before choosing a response.',\n      release: 'Review the two readings before choosing a response.',","monitor: 'Watch the readings or start service review.',\n      release: 'Watch the readings or start service review.',");
 changed=once(changed,"const action = choices[0], stage = terminal ? 'outcome' : stageForAction[action] || 'outcome';","const action = choices[0], stage = terminal ? 'outcome' : stageForAction[action] || 'outcome';\n    get('hall-condition-help').hidden = !(choices.includes('monitor') && choices.includes('release'));");
 changed=once(changed,"get('hall-step-heading').textContent = 'Journal recovery required';","get('hall-condition-help').hidden = true;\n    get('hall-step-heading').textContent = 'Journal recovery required';");
 if(mode==='G2-context'||mode==='paired-reflow2')changed=changed.replaceAll('Watch the readings or start service review.','Monitoring watches readings; release starts service review.');
 write(controller,changed);
 for(const cmd of [['tools/build-bi-pages.mjs'],['tools/guided-experience/cf02-generate-views.mjs'],['tools/build-bi-pages.mjs','--check'],['tools/guided-experience/cf02-generate-views.mjs','--check']])execFileSync(process.execPath,cmd,{cwd:root,stdio:'inherit'});
 allowed.push(name,cssName,controller,'business-intelligence/aster-hall-service.html','business-intelligence/aster-hall-service.css','business-intelligence/aster-hall-controller.js','tools/bi-public-manifest.json','scripts/factory-views/hall.js');
}
const delta=git('diff','--name-only').split('\n');assert.ok(delta.every(f=>allowed.includes(f)),JSON.stringify(delta));assert.ok(delta.length>0);git('diff','--check');console.log('D25 '+mode+' exact delta '+JSON.stringify(delta));
