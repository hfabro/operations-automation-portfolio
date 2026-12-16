import {mountManagement} from './management-overview-controller.js';
mountManagement(document.getElementById('main'),{native:globalThis,read:key=>sessionStorage.getItem(key),entrySearch:location.search,observeDirect:true});
