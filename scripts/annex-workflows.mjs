// Independently authored, route-local teaching model. No real person, plant, or production connection.
const revision="annex-workflows-r1";
const locations=[
  {
    "id": "receiving",
    "name": "Receiving staging",
    "x": 0,
    "y": 0,
    "width": 4,
    "height": 4
  },
  {
    "id": "inspection",
    "name": "Inspection bench",
    "x": 4,
    "y": 0,
    "width": 4,
    "height": 4
  },
  {
    "id": "kit-prep",
    "name": "Kit preparation",
    "x": 8,
    "y": 0,
    "width": 4,
    "height": 4
  },
  {
    "id": "test-bench",
    "name": "Qualification bench",
    "x": 0,
    "y": 4,
    "width": 4,
    "height": 4
  },
  {
    "id": "utility",
    "name": "Utilities boundary",
    "x": 4,
    "y": 4,
    "width": 4,
    "height": 4
  },
  {
    "id": "outbound",
    "name": "Outbound staging",
    "x": 8,
    "y": 4,
    "width": 4,
    "height": 4
  }
];
const scenarios={
  "intake": [
    {
      "id": "SR-FX-01",
      "location": "receiving",
      "category": "Material handling observation",
      "observation": "A returnable separator has a visibly damaged corner.",
      "route": "receiving-lead",
      "owner": "Receiving lead",
      "reference": "Illustrative condition card SR-FX-01"
    },
    {
      "id": "SR-FX-02",
      "location": "test-bench",
      "category": "Identification observation",
      "observation": "A reference label on the qualification fixture is unreadable.",
      "route": "quality-lead",
      "owner": "Quality lead",
      "reference": "Illustrative condition card SR-FX-02"
    }
  ],
  "condition": [
    {
      "id": "CR-FX-01",
      "location": "test-bench",
      "observation": "A wet patch is visible near the qualification bench; source unknown.",
      "urgency": "Review before further fictional use",
      "initial": "open",
      "reference": "Illustrative observation CR-FX-01"
    },
    {
      "id": "CR-FX-02",
      "location": "receiving",
      "observation": "Water is visible near the receiving boundary following hypothetical rain; source unknown.",
      "urgency": "Review and record the observed extent",
      "initial": "owned",
      "reference": "Illustrative observation CR-FX-02"
    }
  ]
};
const choices={
  "assign": {
    "role": "coordinator",
    "evidence": [
      "accept-review"
    ],
    "next": "owned"
  },
  "record-response": {
    "role": "responder",
    "evidence": [
      "temporary-response-recorded",
      "follow-up-response-recorded"
    ],
    "next": "response-recorded"
  },
  "verify": {
    "role": "reviewer",
    "evidence": [
      "independent-check-clear",
      "independent-check-not-clear"
    ]
  },
  "submit": {
    "role": "reporter"
  }
};
function deepFreeze(value){if(value&&typeof value==="object"&&!Object.isFrozen(value)){for(const item of Object.values(value))deepFreeze(item);Object.freeze(value)}return value}

function getCase(kind,id){return Object.hasOwn(scenarios,kind)?scenarios[kind].find(c=>c.id===id)||null:null}

function seed(kind,fixture,version=0){const state=kind==="intake"?"draft":fixture.initial;const history=state==="owned"?[{sequence:1,actor:"coordinator",action:"assign",evidence:"accept-review",state:"owned"}]:[];return {id:fixture.id,version,state,history,receipt:null,owner:state==="owned"?"Facilities coordinator":null}}

function createSession(kind){if(!Object.hasOwn(scenarios,kind))throw RangeError("Unknown workflow.");return deepFreeze({revision,kind,cases:scenarios[kind].map(c=>seed(kind,c))})}

function findRecord(session,id){if(!session||session.revision!==revision||!Object.hasOwn(scenarios,session.kind)||!Array.isArray(session.cases))throw RangeError("Unknown session.");return session.cases.find(c=>c.id===id)||null}

function reject(code){return deepFreeze({ok:false,code})}

function nextAction(session,id){const record=findRecord(session,id);if(!record)return null;return ({draft:"submit",open:"assign",owned:"record-response","response-recorded":"verify","needs-follow-up":"record-response"})[record.state]||null}

// One stage-specific evidence authority for both the native model and its interface.
function evidenceOptions(session,id){
 const record=findRecord(session,id),action=nextAction(session,id);
 if(action==="record-response")return Object.freeze([record.state==="needs-follow-up"?"follow-up-response-recorded":"temporary-response-recorded"]);
 return choices[action]?.evidence||Object.freeze([]);
}

function commandFor(session,input){if(!input||typeof input!=="object")return reject("invalid-command");const fixture=getCase(session.kind,input.id),record=findRecord(session,input.id);if(!fixture||!record)return reject("unknown-case");const eligible=nextAction(session,input.id);if(!eligible||eligible!==input.action)return reject("invalid-transition");if(input.actor!==choices[eligible].role)return reject("wrong-role");if(eligible==="submit"){if(input.route!==fixture.route)return reject("wrong-route");if(input.observation!==fixture.observation)return reject("missing-or-invalid-observation");if(input.reference!==null&&input.reference!==fixture.reference)return reject("invalid-reference");return deepFreeze({ok:true,preview:{revision,kind:session.kind,id:fixture.id,version:record.version,action:eligible,actor:input.actor,route:fixture.route,observation:fixture.observation,reference:input.reference}})}
if(!evidenceOptions(session,input.id).includes(input.evidence))return reject("missing-or-invalid-evidence");
return deepFreeze({ok:true,preview:{revision,kind:session.kind,id:fixture.id,version:record.version,action:eligible,actor:input.actor,evidence:input.evidence}})}

function confirm(session,preview){if(!preview||typeof preview!=="object"||preview.revision!==revision||preview.kind!==session.kind)return reject("invalid-preview");const old=findRecord(session,preview.id);if(!old)return reject("unknown-case");if(old.version!==preview.version)return reject("stale-preview");const expected=commandFor(session,preview);if(!expected.ok)return expected;const keys=Object.keys(expected.preview);if(Object.keys(preview).length!==keys.length||keys.some(k=>!Object.hasOwn(preview,k)||preview[k]!==expected.preview[k]))return reject("invalid-preview");const fixture=getCase(session.kind,old.id);const next=preview.action==="submit"?"submitted":preview.action==="verify"?(preview.evidence==="independent-check-clear"?"verified-closed":"needs-follow-up"):choices[preview.action].next;const entry={sequence:old.history.length+1,actor:preview.actor,action:preview.action,evidence:preview.action==="submit"?preview.observation:preview.evidence,state:next};const receipt=preview.action==="submit"?{id:"REQ-"+fixture.id,caseId:fixture.id,location:fixture.location,category:fixture.category,observed:fixture.observation,reference:preview.reference,owner:fixture.owner,route:fixture.route}:null;const updated={...old,version:old.version+1,state:next,history:[...old.history,entry],receipt:receipt||old.receipt,owner:session.kind==="intake"?fixture.owner:next==="verified-closed"?"Independent reviewer":"Facilities coordinator"};return deepFreeze({ok:true,session:{...session,cases:session.cases.map(c=>c.id===old.id?updated:c)}})}

function prepareRestart(session,id){const record=findRecord(session,id);return record?deepFreeze({ok:true,preview:{revision,kind:session.kind,id,version:record.version,action:"restart"}}):reject("unknown-case")}

function restart(session,preview,confirmed){if(confirmed!==true)return reject("cancelled");if(!preview||typeof preview!=="object"||preview.action!=="restart"||preview.revision!==revision||preview.kind!==session.kind)return reject("invalid-preview");const record=findRecord(session,preview.id);if(!record)return reject("unknown-case");if(record.version!==preview.version)return reject("stale-preview");const expected=prepareRestart(session,preview.id).preview;if(Object.keys(preview).length!==Object.keys(expected).length||Object.keys(expected).some(k=>!Object.hasOwn(preview,k)||preview[k]!==expected[k]))return reject("invalid-preview");const fixture=getCase(session.kind,preview.id);return deepFreeze({ok:true,session:{...session,cases:session.cases.map(c=>c.id===record.id?seed(session.kind,fixture,record.version+1):c)}})}

deepFreeze(locations);deepFreeze(scenarios);deepFreeze(choices);
export {revision,locations,scenarios,getCase,createSession,findRecord,nextAction,evidenceOptions,commandFor,confirm,prepareRestart,restart};
