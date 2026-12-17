'use strict';
// D30 source-derived reflow hypotheses, isolated by group and measured before admission.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(process.argv[2]),mode=process.argv[3];
const base='67bc2f42b4b6b3fd165ea08433821b821a89142e',tree='fc188cf6f0a0ff978ec068134b93f543e44bb362';
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
const groups={
 index:{file:'assets/home.css',reason:'At 720, Methods link right=727.25 Chromium/WebKit; 749.83 Firefox. Nonwrapping flex row exceeds container.',css:'.home-page .home-index > div{flex-wrap:wrap}'},
 component:{file:'assets/component-explorer.css',reason:'At 320, component-heading scrollWidth 293/307 on a 248px content box; controls also exceed grid track.',css:'.home-page .component-heading > *{min-width:0;overflow-wrap:anywhere}\n.home-page .component-views > label{min-width:0;overflow-wrap:anywhere;text-align:center}'},
 evidence:{file:'assets/home.css',reason:'At 320, evidence grid scrollWidth 303/313 and background 289/303 on 248px box, consistent with intrinsic auto min tracks and unbroken text.',css:'@media(max-width:820px){.home-page :is(.home-evidence-grid,.home-background-grid){grid-template-columns:minmax(0,1fr)}.home-page :is(.home-evidence-grid,.home-background-grid)>*{min-width:0;overflow-wrap:anywhere}.home-page .home-invoice{padding-inline:min(1.1rem,3vw)}}\n.home-page .home-invoice-total data{min-width:0;max-width:100%;overflow-wrap:anywhere}'},
 machine:{file:'assets/home.css',reason:'At 320, machine times 228 on 142px; readout 258 on 178px; feature top 247 on 178px. Flex wrapping absent.',css:'.home-page .home-machine-proof :is(.home-feature-top,.machine-readout,.machine-times,.machine-control){flex-wrap:wrap}\n.home-page .home-machine-proof :is(.machine-times,.machine-readout,.home-feature-top,.machine-control)>*{min-width:0;overflow-wrap:anywhere}'},
 methods:{file:'assets/home.css',reason:'At 320/720 Requirement, Execution and Decision exceed fixed tracks.',css:'.home-page .home-method-path li{min-width:0;overflow-wrap:anywhere}'},
 entry:{file:'assets/bright-home.css',reason:'At 720 View résumé has 72px scroll width in 46px track; illustration caption exceeds panel.',css:'.home-page .home-canvas.home-entry .home-decision-actions a{min-width:0;overflow-wrap:anywhere}\n.home-page .home-canvas .bright-product figcaption{min-width:0;overflow-wrap:anywhere}'},
 review:{file:'assets/showcase.css',reason:'320px forced sans-serif Chromium and monospace Firefox both protrude at h2#review-title in a column flex row, ending x=320.53125/325.5 on a 248px container. Natural wrapping within available width.',css:'@media(max-width:620px){.home-page .home-review .showcase-heading-row > h2{max-width:100%;min-width:0;overflow-wrap:anywhere}}'}
};
assert.equal(git('rev-parse','HEAD'),base);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain'),'');
assert.ok(mode==='all'||Object.hasOwn(groups,mode));
for(const [name,g] of Object.entries(groups)){if(mode!=='all'&&mode!==name)continue;fs.appendFileSync(path.join(root,g.file),'\n/* D30 reflow '+name+' — candidate; '+g.reason+' */\n'+g.css+'\n');}
const changed=git('diff','--name-only').split('\n');assert.ok(changed.every(f=>Object.values(groups).some(g=>g.file===f)));git('diff','--check');console.log('D30 CSS hypothesis '+mode+': '+changed.join(', '));
