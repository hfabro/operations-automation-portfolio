import {mountAnnexGuide} from './annex-guide.mjs?v=facilities-desk1';
const root=document.querySelector('[data-annex-root]');
if(root)mountAnnexGuide(root,{kind:root.dataset.kind});
