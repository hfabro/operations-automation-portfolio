/* Direct route retains existing browser-session journals. */
import {mountMachine} from './machine-intelligence-controller.js';
mountMachine(document.getElementById('main'),{native:globalThis,storage:{
 getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)
}});
