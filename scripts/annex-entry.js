import {mountAnnexGuide} from './annex-guide.mjs?v=20261207.annexr2';
const root=document.querySelector('[data-annex-root]');
if(root)mountAnnexGuide(root,{kind:root.dataset.kind});
