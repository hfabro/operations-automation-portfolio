import {mountMethods} from './data-and-methods-controller.js';
mountMethods(document.getElementById('main'),{native:globalThis,read:key=>sessionStorage.getItem(key),entrySearch:location.search});
