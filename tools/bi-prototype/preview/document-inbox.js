import {mountInbox} from './document-inbox-controller.js';
mountInbox(document.getElementById('main'),{native:globalThis,storage:{getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value)},isStorageEvent:(event,key)=>event.storageArea===sessionStorage&&(event.key===key||event.key===null)});
