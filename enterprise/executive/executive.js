import {mountExecutive} from './executive-controller.js';
const roleURL=new URL(location.href);
mountExecutive(document.getElementById('main'),{native:globalThis,read:key=>sessionStorage.getItem(key),reportBase:document.querySelector('link[rel=canonical]').href,entrySearch:roleURL.search,updateRole(role){roleURL.searchParams.set('role',role);history.replaceState(history.state,'',roleURL);}});
