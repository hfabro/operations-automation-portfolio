// Independently authored static decision directory. Linked workflows retain their individual provenance.
const groups=[
  {
    "title": "Report an observation",
    "intent": "Start with what was observed. A destination owns its own request and evidence.",
    "links": [
      {
        "title": "Report a facility leak",
        "sub": "Condition observation · independent guide",
        "href": "../facility-leaks/"
      },
      {
        "title": "Service issue",
        "sub": "Routing and required evidence · independent guide",
        "href": "../service-intake/"
      }
    ]
  },
  {
    "title": "Execute or review owned work",
    "intent": "Choose the activity or review queue appropriate to the current task.",
    "links": [
      {
        "title": "Open leak reports",
        "sub": "Assign, respond and verify · independent guide",
        "href": "../facility-leaks/#admin"
      },
      {
        "title": "Ladder inspection",
        "sub": "Inspection and disposition · independent guide",
        "href": "../ladder-inspection/"
      },
      {
        "title": "Supply replenishment",
        "sub": "Request and confirmed transfer · independent guide",
        "href": "../digital-kanban/"
      },
      {
        "title": "Toolbox talks",
        "sub": "Bilingual reading and participation · independent guide",
        "href": "../toolbox-talks/"
      },
      {
        "title": "EHS compliance control",
        "sub": "Requirements and evidence · independent guide",
        "href": "../ehs-control/"
      },
      {
        "title": "Facilities calendar",
        "sub": "Illustrative planned obligations",
        "href": "#facilities-calendar"
      }
    ]
  },
  {
    "title": "Inspect decision evidence",
    "intent": "Review each source on its own terms; this directory does not consolidate records.",
    "links": [
      {
        "title": "Toolbox talks admin",
        "sub": "Completion snapshot · independent guide",
        "href": "../toolbox-talks/#admin"
      },
      {
        "title": "Compliance management",
        "sub": "Dated management snapshot · independent guide",
        "href": "../ehs-control/#report"
      },
      {
        "title": "Electrical usage",
        "sub": "Coincident demand, coverage and modeled decisions · independent guide",
        "href": "../electrical-analytics/"
      },
      {
        "title": "Forklift fleet & battery",
        "sub": "Evidence holds, bounded charging and pilot guardrails · independent guide",
        "href": "../forklift-fleet/"
      }
    ]
  }
];
const planned=[
  {
    "date": "2027-02-03",
    "label": "Review incoming media inspection schedule",
    "role": "Receiving lead"
  },
  {
    "date": "2027-02-09",
    "label": "Review qualification fixture reference",
    "role": "Quality lead"
  },
  {
    "date": "2027-02-16",
    "label": "Review receiving door condition",
    "role": "Facilities coordinator"
  },
  {
    "date": "2027-02-23",
    "label": "Review filter-kit staging availability",
    "role": "Materials coordinator"
  }
];
function esc(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch])}

function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}

function renderPlantHub(){
 return '<div class="ops-toolbar"><div><strong>Operational decision directory</strong><small>Independent teaching directory · not a shared plant system</small></div><a href="../plant-operations-hub/">← Plant hub</a></div><section class="ops-band"><h2>Choose the next operating decision.</h2><p>Observe, take responsibility, record evidence, and review the outcome. The linked examples have separate fictional records and do not share a live plant or journal.</p><p>Elija una tarea: reportar, ejecutar o revisar evidencia.</p></section><div class="ops-pad">'+groups.map((group,i)=>'<section aria-labelledby="directory-stage-'+(i+1)+'" class="ops-section-title"><h2 id="directory-stage-'+(i+1)+'">'+esc(group.title)+'</h2><p>'+esc(group.intent)+'</p><div class="ops-cards">'+group.links.map(link=>'<a class="portal-link" href="'+esc(link.href)+'"><strong>'+esc(link.title)+'</strong><small>'+esc(link.sub)+' →</small></a>').join("")+'</div></section>').join("")+'<details id="facilities-calendar" class="ops-card ops-section-title" open><summary>Facilities calendar</summary><div><h3>Illustrative planned obligations · February 2027</h3><p>These dates are hypothetical planning inputs, not actual completed work, regulatory obligations, or an employer schedule.</p><div class="ops-cards">'+planned.map(entry=>'<article class="ops-card"><p><time datetime="'+entry.date+'">'+entry.date+'</time></p><h4>'+esc(entry.label)+'</h4><p>Accountable role: '+esc(entry.role)+'</p><p>Planned · execution evidence not recorded</p></article>').join("")+'</div></div></details><section class="ops-card ops-section-title" aria-labelledby="directory-boundary"><h2 id="directory-boundary">Source and responsibility</h2><p>The directory is a new navigation design. Existing workflow examples retain their own disclosed provenance; no independence review of those applications is implied by this directory. The calendar is an independent fictional receiving and qualification annex example, not a mapped Aster facility.</p><p>Opening a link does not create a request, assign an owner, or record completion.</p></section></div>';
}
freeze(groups);freeze(planned);
export {groups,planned,renderPlantHub};
