import {mountBatch} from './invoice-batch-controller.js';
mountBatch(document.getElementById('main'),{native:globalThis,storage:{getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value)},confirmChange:message=>window.confirm(message)});
