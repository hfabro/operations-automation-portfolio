/* Direct work route retains its existing browser-session transport. */
import {mountWork} from './work-execution-controller.js';
mountWork(document.getElementById('main'),{native:globalThis,confirmChange:message=>window.confirm(message),storage:{
 getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)
}});
