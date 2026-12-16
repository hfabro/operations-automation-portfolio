import {mountShowcase} from './showcase-controller.js';
const controller=mountShowcase(document.getElementById('main'),{native:globalThis,read:key=>sessionStorage.getItem(key)});
window.ShowcaseEvidence=Object.freeze({capture:controller.capture});
