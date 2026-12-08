// Original bilingual awareness lessons. No real workers, actual certification, or equipment authorization.
export const revision="learning-assurance-r1";
export const period="2027-04";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const q=(id,en,es,enChoices,esChoices,correct)=>({id,text:{en,es},choices:{en:enChoices,es:esChoices},correct});
export const topics=freeze([
 {id:"LA-FX-01",title:{en:"Clear handoff of a fictional observation",es:"Comunicación clara de una observación ficticia"},reading:{
 en:"A good handoff distinguishes what was observed from what is assumed. Identify the fictional reference and describe the observation without inventing a cause. Name the role responsible for reviewing it. An acknowledgment means the message was received, not that the issue was resolved. Keep unresolved items visible until the responsible role supplies evidence of closure. This is an awareness example, not an instruction to operate equipment.",
 es:"Una buena comunicación distingue lo observado de lo supuesto. Identifique la referencia ficticia y describa la observación sin inventar una causa. Indique el rol responsable de revisarla. Un acuse de recibo significa que se recibió el mensaje, no que se resolvió el problema. Mantenga visibles los asuntos pendientes hasta que el rol responsable aporte evidencia de cierre. Este ejemplo es de concientización, no una instrucción para operar equipos."},questions:[
 q("H1","Which detail belongs in an observation?","¿Qué detalle corresponde a una observación?",["A guessed cause","A fictional reference and observed fact","An invented approval"],["Una causa supuesta","Una referencia ficticia y un hecho observado","Una aprobación inventada"],1),
 q("H2","What does acknowledgment establish?","¿Qué establece un acuse de recibo?",["Receipt of the message","Verified closure","Equipment authorization"],["Recepción del mensaje","Cierre verificado","Autorización de equipos"],0),
 q("H3","Who should review the observation?","¿Quién debe revisar la observación?",["Any anonymous visitor","Nobody","The designated responsible role"],["Cualquier visitante anónimo","Nadie","El rol responsable designado"],2),
 q("H4","When is an unresolved item removed from follow-up?","¿Cuándo se retira un asunto pendiente del seguimiento?",["After a reminder","After evidence of closure","When a report is opened"],["Después de un recordatorio","Después de obtener evidencia de cierre","Al abrir un informe"],1),
 q("H5","What is this lesson?","¿Qué es esta lección?",["An awareness example","Equipment authorization","A workplace certification"],["Un ejemplo de concientización","Una autorización de equipos","Una certificación laboral"],0)]},
 {id:"LA-FX-02",title:{en:"Reading evidence in a fictional report",es:"Lectura de evidencia en un informe ficticio"},reading:{
 en:"A report is a snapshot of records at a stated revision. Check its period, scope and denominator before comparing results. An empty score is not a zero score; it indicates that no scored record is present. Acknowledgment, completion and demonstrated competence are different claims. A refresh can update a report from confirmed records, but cannot create a missing record. This example does not establish actual training or competence.",
 es:"Un informe es una instantánea de registros en una revisión indicada. Compruebe el período, el alcance y el denominador antes de comparar resultados. Una puntuación vacía no equivale a cero; indica que no existe un registro evaluado. El acuse de recibo, la finalización y la competencia demostrada son afirmaciones distintas. Una actualización puede incorporar registros confirmados, pero no puede crear un registro faltante. Este ejemplo no acredita capacitación ni competencia reales."},questions:[
 q("R1","What identifies a report snapshot?","¿Qué identifica una instantánea de un informe?",["A decorative color","An anonymous name","A stated revision"],["Un color decorativo","Un nombre anónimo","Una revisión indicada"],2),
 q("R2","What should be checked before comparing results?","¿Qué debe comprobarse antes de comparar resultados?",["Period, scope and denominator","Font size only","Nothing"],["Período, alcance y denominador","Solo el tamaño de letra","Nada"],0),
 q("R3","What does an empty score mean?","¿Qué significa una puntuación vacía?",["A score of zero","No scored record","Verified competence"],["Una puntuación de cero","No hay un registro evaluado","Competencia verificada"],1),
 q("R4","What can refreshing a report do?","¿Qué puede hacer una actualización de un informe?",["Create missing evidence","Certify a worker","Include confirmed records"],["Crear evidencia faltante","Certificar a un trabajador","Incorporar registros confirmados"],2),
 q("R5","Does completion alone demonstrate competence?","¿La finalización por sí sola demuestra competencia?",["No, they are different claims","Yes, always","Only if the report is green"],["No, son afirmaciones distintas","Sí, siempre","Solo si el informe es verde"],0)]}
]);
export const cohorts=freeze([{id:"handoff",label:"Handoff practice"},{id:"records",label:"Evidence practice"}]);
export const seats=freeze([{id:"LA-SEAT-A",cohort:"handoff",visitor:true},{id:"LA-SEAT-B",cohort:"handoff"},{id:"LA-SEAT-C",cohort:"handoff"},{id:"LA-SEAT-D",cohort:"records"},{id:"LA-SEAT-E",cohort:"records"}]);
const topicFor=id=>topics.find(t=>t.id===id),validLanguage=l=>l==="en"||l==="es";
export function score(id,answers){const t=topicFor(id);if(!t||!Array.isArray(answers)||answers.length!==t.questions.length||t.questions.some((q,i)=>!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.choices.en.length))return null;return t.questions.reduce((sum,q,i)=>sum+(answers[i]===q.correct?20:0),0)}
const reject=code=>freeze({ok:false,code});
const seed=(topic,seat,version=0)=>{
 const done=["LA-SEAT-B","LA-SEAT-C","LA-SEAT-D"].includes(seat.id),language=seat.id==="LA-SEAT-D"?"es":"en";
 const answers=done?topic.questions.map((q,i)=>seat.id==="LA-SEAT-C"&&i===0?(q.correct+1)%q.choices.en.length:q.correct):null;
 return {topicId:topic.id,seatId:seat.id,cohort:seat.cohort,version,complete:done,language:done?language:null,score:done?score(topic.id,answers):null,answers,acknowledged:done,attempts:done?1:0};
};
export const recordFor=(s,id)=>s.records.find(r=>r.topicId===id&&r.seatId==="LA-SEAT-A")||null;
export function metrics(snapshot,id,cohort="all"){
 if(!topicFor(id)||!(cohort==="all"||cohorts.some(c=>c.id===cohort)))return null;
 const rows=snapshot.rows.filter(r=>r.topicId===id&&(cohort==="all"||r.cohort===cohort)),done=rows.filter(r=>r.complete),scored=done.filter(r=>r.score!==null);
 const groups=cohorts.filter(c=>cohort==="all"||c.id===cohort).map(c=>rows.filter(r=>r.cohort===c.id)).filter(x=>x.length);
 return freeze({rows,total:rows.length,completed:done.length,remaining:rows.length-done.length,startedCohorts:groups.filter(g=>g.some(r=>r.complete)).length,completedCohorts:groups.filter(g=>g.every(r=>r.complete)).length,average:scored.length?scored.reduce((sum,r)=>sum+r.score,0)/scored.length:null,completionRate:rows.length?done.length/rows.length*100:null});
}
const project=(records,sourceRevision)=>freeze({period,sourceRevision,rows:[...records]});
export function createSession(){const records=topics.flatMap(t=>seats.map(s=>seed(t,s)));return freeze({revision,version:0,records,opened:{},pending:null,report:project(records,0)})}
export function openMaterial(s,id,language){const r=recordFor(s,id);if(!r||!validLanguage(language))return reject("invalid-reading");if(s.pending||r.complete)return reject("locked");return freeze({ok:true,session:{...s,opened:{...s.opened,[id]:{...s.opened[id],[language]:true}}}})}
export function prepare(s,{id,language,answers,acknowledged}={}){
 if(s.pending)return reject("confirmation-pending");const r=recordFor(s,id);if(!r)return reject("unknown-topic");
 if(r.complete)return reject("locked");if(!validLanguage(language)||s.opened[id]?.[language]!==true)return reject("reading-required");
 const result=score(id,answers);if(result===null)return reject("five-answers-required");if(acknowledged!==true)return reject("acknowledgment-required");
 const pending=freeze({revision,action:"complete",id,version:r.version,language,answers:[...answers],acknowledged:true,score:result});
 return freeze({ok:true,preview:pending,session:{...s,pending}});
}
export function prepareRestart(s,id){if(s.pending)return reject("confirmation-pending");const r=recordFor(s,id);if(!r)return reject("unknown-topic");const pending=freeze({revision,action:"restart",id,version:r.version});return freeze({ok:true,preview:pending,session:{...s,pending}})}
export function cancel(s){return freeze({...s,pending:null})}
export function confirm(s,token){
 if(!s.pending||token!==s.pending)return reject("invalid-preview");const r=recordFor(s,token.id);if(!r||r.version!==token.version)return reject("stale-preview");
 let updated,opened=s.opened;
 if(token.action==="restart"){updated=seed(topicFor(token.id),seats[0],r.version+1);opened={...opened};delete opened[token.id]}
 else if(token.action==="complete"){
  const result=score(token.id,token.answers);if(r.complete||s.opened[token.id]?.[token.language]!==true||token.acknowledged!==true||result===null||result!==token.score)return reject("invalid-evidence");
  updated={...r,version:r.version+1,complete:true,language:token.language,answers:[...token.answers],acknowledged:true,score:result,attempts:r.attempts+1};
 }else return reject("invalid-preview");
 return freeze({ok:true,session:{...s,version:s.version+1,opened,pending:null,records:s.records.map(x=>x===r?updated:x)}});
}
export function refresh(s){return s.pending?s:freeze({...s,report:project(s.records,s.version)})}
