'use strict';
// Build one disposable D30 CA-01 presentation comparison from exact PR126.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(process.argv[2]),variant=process.argv[3];
const base='67bc2f42b4b6b3fd165ea08433821b821a89142e',tree='fc188cf6f0a0ff978ec068134b93f543e44bb362';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.ok(['A','B','C'].includes(variant),'Select exactly A, B or C');
assert.equal(git('rev-parse','HEAD'),base);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain'),'','Disposable checkout must be clean');
const dir='tools/bi-prototype/preview/';
const h=dir+'aster-hall-service.html',j=dir+'aster-hall-controller.js',css=dir+'aster-hall-service.css';
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const write=(f,v)=>fs.writeFileSync(path.join(root,f),v);
function once(source,old,next){assert.equal(source.split(old).length,2,'Exact unique anchor: '+old);return source.replace(old,next);}
const designs={
 A:{name:'Read the evidence and choices',open:true,anchor:'      <p id="hall-step-significance" class="hall-significance"></p>',after:true},
 B:{name:'Your role and objective',open:true,anchor:'      <p id="hall-step-copy">Loading the native condition evidence.</p>',after:false},
 C:{name:'Decision coaching (optional)',open:false,anchor:'      <div id="hall-step-actions" class="hall-actions"></div>',after:true}
};
const d=designs[variant];
const detail='      <details class="hall-decision-coach" id="hall-decision-coach" hidden'+(d.open?' open':'')+'>\n        <summary>'+d.name+'</summary>\n        <p id="hall-decision-coach-copy"></p>\n      </details>';
write(h,once(read(h),d.anchor,d.after?d.anchor+'\n'+detail:detail+'\n'+d.anchor));
const stageHints={
 condition:'Inspect both readings and their source conditions. The first lacks declared operating duty; the second is at reference duty.',
 purchase:'Inspect request identity, mapped quantity and approval evidence; distinguish request from commitment.',
 receipt:'Compare accepted quantity with invoiced quantity. Use the case record to inspect the native match reason.',
 settlement:'Inspect posted, unpaid and paid amounts separately. Payment is not evidence that work was verified.',
 work:'Inspect the recorded work version and later comparable readings. Returning work preserves its evidence.',
 outcome:'Open the case record to inspect the disposition, reconciliation and confirmed decisions. Completion is not necessarily resolution.'
};
const roleObjectives={
 condition:'Decide whether to continue monitoring or initiate the reviewed service scope; neither diagnoses the cause.',
 purchase:'Keep the request and purchasing approval separate.',
 receipt:'Reconcile received quantities with the invoice before posting.',
 settlement:'Separate payment authorization from recording settlement.',
 work:'Keep performed work distinct from independent verification.',
 outcome:'Explain what the recorded disposition establishes and what remains open.'
};
const choiceText='Monitor records the decision without initiating purchasing or work. Release opens the reviewed scope for a separate request; it does not approve a purchase or verify a repair.';
const renderCoach=[
 '  function renderDecisionCoach(stage, action, terminal, owner) {',
 '    const panel = get("hall-decision-coach");',
 '    if (!panel) return;',
 '    panel.hidden = false;',
 '    const hints = '+JSON.stringify(stageHints)+';',
 '    const objectives = '+JSON.stringify(roleObjectives)+';',
 '    const conditionChoices = '+JSON.stringify(choiceText)+';',
 '    const mode = '+JSON.stringify(variant)+';',
 '    let copy;',
 '    if (mode === "A") copy = stage === "condition" ? conditionChoices : hints[stage];',
 '    if (mode === "B") copy = owner + " — " + objectives[stage];',
 '    if (mode === "C") copy = hints[stage] + (stage === "condition" ? " " + conditionChoices : "");',
 '    get("hall-decision-coach-copy").textContent = copy || "";',
 '  }',
 ''
].join('\n');
let controller=read(j);
controller=once(controller,'  function render() {',renderCoach+'  function render() {');
controller=once(controller,'    renderEvidence(stepEvidence, evidenceRows(state, action, terminal));','    renderEvidence(stepEvidence, evidenceRows(state, action, terminal));\n    renderDecisionCoach(stage, action, terminal, owner);');
write(j,controller);
write(css,read(css)+'\n/* D30 disposable presentation study; native commands and layout remain authoritative. */\n.hall-decision-coach{margin:.55rem 0;padding:.3rem .65rem;border-inline-start:3px solid var(--brand-accent);background:var(--brand-raised);min-width:0;overflow-wrap:anywhere}\n.hall-decision-coach[hidden]{display:none}\n.hall-decision-coach summary{min-height:44px;display:list-item;align-content:center;font-weight:700;cursor:pointer;color:var(--brand-ink)}\n.hall-decision-coach p{margin:0 0 .5rem;line-height:1.45;color:var(--brand-ink)}\n.hall-decision-coach summary:focus-visible{outline:2px solid var(--brand-accent);outline-offset:2px}\n');
// Canonical generation only. No writes to native engine, storage adapter, or shared route registry.
function run(f,...args){execFileSync(process.execPath,[f,...args],{cwd:root,stdio:'inherit'});}
run('tools/build-bi-pages.mjs');run('tools/guided-experience/cf02-generate-views.mjs');
const paths=git('diff','--name-only').split('\n').filter(Boolean);
const allowed=new Set([h,j,css,'business-intelligence/aster-hall-service.html','business-intelligence/aster-hall-controller.js','business-intelligence/aster-hall-service.css','tools/bi-public-manifest.json','scripts/factory-views/hall.js']);
assert.ok(paths.length>=6&&paths.every(f=>allowed.has(f)),'Unexpected projection: '+paths.join(', '));
const first=git('diff','--binary');run('tools/build-bi-pages.mjs');run('tools/guided-experience/cf02-generate-views.mjs');assert.equal(git('diff','--binary'),first,'Generation must be idempotent');
run('tools/build-bi-pages.mjs','--check');run('tools/guided-experience/cf02-generate-views.mjs','--check');
git('diff','--check');console.log('D30 variant '+variant+' scoped generated paths: '+paths.join(', '));
