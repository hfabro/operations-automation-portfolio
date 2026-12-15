/* Direct entry preserves the existing browser-session transport. */
import {mountJourney} from './connected-journey-controller.js';
import {mountDocuments} from './connected-documents.js';
import {mountInvoiceTrail} from './invoice-trail.js';
const root=document.getElementById('main'),native=globalThis,confirmChange=message=>window.confirm(message),storage={
 getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)
};
const journey=mountJourney(root,{native,storage,confirmChange,reload:()=>location.reload(),entrySearch:location.search});
window.JourneyUI=journey.ui;
mountDocuments(root,{native,ui:journey.ui,confirmChange});
mountInvoiceTrail(root,{native,ui:journey.ui,storage,entrySearch:location.search});
