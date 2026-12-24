(function () {
  "use strict";

  var data = window.SMART_FACTORY_DATA;
  var plantSelect = document.querySelector("[data-plant-select]");
  var priorityControls = document.querySelectorAll('input[name="priority"]');
  var state = { plant: data.plants[0], priority: "reliability" };

  data.plants.forEach(function (plant) {
    var option = document.createElement("option");
    option.value = plant.id;
    option.textContent = plant.name;
    plantSelect.appendChild(option);
  });

  function average(values) {
    return values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
  }

  function maturityLabel(score) {
    if (score < 2) return "Ad hoc";
    if (score < 3) return "Repeatable";
    if (score < 4) return "Defined";
    if (score < 4.6) return "Integrated";
    return "Adaptive";
  }

  function svgNode(name, attributes) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.keys(attributes || {}).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    return node;
  }

  function point(index, radius) {
    var angle = (-90 + index * (360 / data.domains.length)) * Math.PI / 180;
    return { x: 210 + Math.cos(angle) * radius, y: 180 + Math.sin(angle) * radius };
  }

  function renderRadar() {
    var grid = document.querySelector("[data-radar-grid]");
    var pointsLayer = document.querySelector("[data-radar-points]");
    var labelsLayer = document.querySelector("[data-radar-labels]");
    grid.replaceChildren(); pointsLayer.replaceChildren(); labelsLayer.replaceChildren();

    [1, 2, 3, 4, 5].forEach(function (level) {
      var polygon = svgNode("polygon", {
        points: data.domains.map(function (_, index) { var p = point(index, level * 26); return p.x + "," + p.y; }).join(" "),
        class: "radar-grid-line"
      });
      grid.appendChild(polygon);
    });

    data.domains.forEach(function (domain, index) {
      var outer = point(index, 130);
      grid.appendChild(svgNode("line", { x1: 210, y1: 180, x2: outer.x, y2: outer.y, class: "radar-axis" }));
      var labelPoint = point(index, 154);
      var text = svgNode("text", { x: labelPoint.x, y: labelPoint.y, class: "radar-label", "text-anchor": labelPoint.x < 190 ? "end" : labelPoint.x > 230 ? "start" : "middle" });
      text.textContent = domain.label;
      labelsLayer.appendChild(text);
    });

    var shapePoints = data.domains.map(function (domain, index) {
      var p = point(index, state.plant.maturity[domain.id] * 26);
      pointsLayer.appendChild(svgNode("circle", { cx: p.x, cy: p.y, r: 4, class: "radar-point" }));
      return p.x + "," + p.y;
    });
    document.querySelector("[data-radar-shape]").setAttribute("points", shapePoints.join(" "));
  }

  function renderAssessment() {
    var scores = data.domains.map(function (domain) { return state.plant.maturity[domain.id]; });
    var mean = average(scores);
    document.querySelector("[data-plant-name]").textContent = state.plant.name;
    document.querySelector("[data-maturity-score]").textContent = mean.toFixed(1) + " / 5 · " + maturityLabel(mean);

    var ranked = data.domains.slice().sort(function (a, b) { return state.plant.maturity[a.id] - state.plant.maturity[b.id]; });
    document.querySelector("[data-gap-count]").textContent = "Top " + Math.min(3, ranked.length);
    var gapList = document.querySelector("[data-gap-list]");
    gapList.replaceChildren();
    ranked.slice(0, 3).forEach(function (domain, index) {
      var item = document.createElement("li");
      item.innerHTML = '<span>0' + (index + 1) + '</span><div><strong>' + domain.label + ' · ' + state.plant.maturity[domain.id].toFixed(1) + '</strong><p>' + domain.question + '</p></div>';
      gapList.appendChild(item);
    });

    var table = document.querySelector("[data-domain-table]");
    table.replaceChildren();
    data.domains.forEach(function (domain) {
      var row = document.createElement("tr");
      row.innerHTML = "<th>" + domain.label + "</th><td>" + state.plant.maturity[domain.id].toFixed(1) + " / 5</td><td>" + domain.question + "</td>";
      table.appendChild(row);
    });
    renderRadar();
  }

  function readiness(useCase) {
    return average(useCase.requires.map(function (domain) { return state.plant.maturity[domain]; }));
  }

  function scoreUseCase(useCase) {
    var ready = readiness(useCase);
    var alignment = useCase.alignment[state.priority];
    var effortScore = 6 - useCase.effort;
    var riskScore = 6 - useCase.risk;
    return Math.round((alignment * .30 + useCase.value * .25 + ready * .25 + effortScore * .10 + riskScore * .10) * 20);
  }

  function phaseFor(useCase, rank) {
    var ready = readiness(useCase);
    if (ready < 2.45 || useCase.risk >= 5) return "Gate / prerequisites";
    if (rank < 2 && ready >= 2.8) return "Pilot candidate";
    if (rank < 5) return "Develop next";
    return "Monitor / sequence later";
  }

  function prioritizedUseCases() {
    return data.useCases.map(function (useCase) {
      return { item: useCase, score: scoreUseCase(useCase), readiness: readiness(useCase) };
    }).sort(function (a, b) { return b.score - a.score; });
  }

  function renderBacklog() {
    var backlog = document.querySelector("[data-backlog]");
    backlog.replaceChildren();
    prioritizedUseCases().forEach(function (entry, index) {
      var useCase = entry.item;
      var article = document.createElement("article");
      article.innerHTML = '<div class="rank"><span>#' + (index + 1) + '</span><strong>' + entry.score + '</strong><small>priority score</small></div><div class="use-case-copy"><div><span>' + phaseFor(useCase, index) + '</span><h3>' + useCase.name + '</h3></div><p>' + useCase.summary + '</p><ul><li>Readiness ' + entry.readiness.toFixed(1) + ' / 5</li><li>Value ' + useCase.value + ' / 5</li><li>Effort ' + useCase.effort + ' / 5</li><li>Risk ' + useCase.risk + ' / 5</li></ul></div>';
      backlog.appendChild(article);
    });
  }

  function renderRoadmap() {
    var ranked = prioritizedUseCases();
    var phases = [
      { number: "01", title: "Foundation", gate: "Readiness gate", items: ["Confirm loss baseline and owner", "Close critical data / security gaps", "Define target architecture and support model"] },
      { number: "02", title: "Validate", gate: "Pilot value gate", items: ranked.slice(0, 2).map(function (entry, index) { return entry.item.name + " — " + phaseFor(entry.item, index) + "; no automatic authorization"; }).concat(["Test adoption, controls, and support response"]) },
      { number: "03", title: "Standardize", gate: "Scale gate", items: ["Document reusable pattern", "Confirm integration and cybersecurity controls", "Validate lifecycle cost and site prerequisites"] },
      { number: "04", title: "Scale & sustain", gate: "Benefits gate", items: ["Deploy by readiness—not calendar pressure", "Track adoption and realized benefit", "Assign operating and technical ownership"] }
    ];
    var roadmap = document.querySelector("[data-roadmap]");
    roadmap.replaceChildren();
    phases.forEach(function (phase) {
      var article = document.createElement("article");
      article.innerHTML = '<span>' + phase.number + '</span><h3>' + phase.title + '</h3><ul>' + phase.items.map(function (item) { return "<li>" + item + "</li>"; }).join("") + '</ul><strong>' + phase.gate + ' →</strong>';
      roadmap.appendChild(article);
    });
  }

  function renderContext() {
    var priority = data.priorities[state.priority];
    document.querySelector("[data-context-title]").textContent = priority.title;
    document.querySelector("[data-context-note]").textContent = state.plant.context + " Priority: " + priority.note;
  }

  // Session-only executive decision desk uses the same native ranking and gate.
  var initiative = document.querySelector('#roadmap-initiative');
  var preview = document.querySelector('[data-decision-preview]');
  var confirmation = document.querySelector('[data-decision-confirmation]');
  var confirm = document.querySelector('[data-decision-confirm]');
  var cancel = document.querySelector('[data-decision-cancel]');
  var reset = document.querySelector('[data-decision-reset]');
  var recommendation = null;
  function put(selector, value) { document.querySelector(selector).textContent = value; }
  function reviewSelection() {
    var ranked = prioritizedUseCases();
    var rank = ranked.findIndex(function (entry) { return entry.item.id === initiative.value; });
    if (rank < 0) rank = 0;
    var entry = ranked[rank], item = entry.item, phase = phaseFor(item, rank);
    var reason, step;
    if (phase === 'Gate / prerequisites') {
      reason = (entry.readiness < 2.45 ? 'Readiness is below 2.45 / 5. ' : '') + (item.risk >= 5 ? 'Risk is 5 / 5. ' : '') + 'The initiative cannot advance past the prerequisites gate.';
      step = 'Close and verify prerequisites; reassess risk, operating ownership and controls before considering a pilot.';
    } else if (phase === 'Pilot candidate') {
      reason = 'The initiative ranks in the first two and meets the 2.8 / 5 readiness threshold. It is eligible for pilot review, not rollout.';
      step = 'Confirm the loss baseline, business owner, controls and pilot evidence before making a funding decision.';
    } else if (phase === 'Develop next') {
      reason = 'The initiative is not gated, but does not meet both conditions for the current pilot-candidate phase.';
      step = 'Define the business case, close remaining evidence gaps and return for sequencing review.';
    } else {
      reason = 'Higher-ranked initiatives take precedence in this strategic context.';
      step = 'Keep the initiative on the backlog and reassess when readiness or the strategic priority changes.';
    }
    return {key: [state.plant.id,state.priority,item.id].join('|'), plant: state.plant.name, priority: data.priorities[state.priority].title, item: item, rank: rank + 1, score: entry.score, readiness: entry.readiness, phase: phase, reason: reason, step: step};
  }
  function showRecord(current) {
    if (!recommendation) {
      put('[data-decision-record-title]', 'No recommendation recorded');
      put('[data-decision-record]', 'Review a use case and record the next step. Change the plant, strategic priority or initiative to compare alternatives.');
      reset.hidden = true;
      return;
    }
    put('[data-decision-record-title]', recommendation.key === current.key ? 'Recommendation recorded / session only' : 'Prior recommendation / context changed');
    put('[data-decision-record]', recommendation.plant + ' • ' + recommendation.priority + ' • ' + recommendation.item.name + ' • Rank ' + recommendation.rank + ', score ' + recommendation.score + '/100, readiness ' + recommendation.readiness.toFixed(2) + '/5. ' + recommendation.phase + '. ' + recommendation.step + (recommendation.key === current.key ? '' : ' Review the current context before recording another recommendation.'));
    reset.hidden = false;
  }
  function closePreview() { confirmation.hidden = true; preview.hidden = false; }
  function renderDecision(rebuild) {
    if (rebuild) {
      initiative.replaceChildren();
      prioritizedUseCases().forEach(function (entry, index) {
        var option = document.createElement('option');
        option.value = entry.item.id;
        option.textContent = '#' + (index + 1) + ' · ' + entry.item.name;
        initiative.appendChild(option);
      });
    }
    closePreview();
    var current = reviewSelection();
    put('[data-decision-rank]', '#' + current.rank);
    put('[data-decision-score]', current.score);
    put('[data-decision-readiness]', current.readiness.toFixed(2));
    put('[data-decision-phase]', current.phase);
    put('[data-decision-reason]', current.reason);
    put('[data-decision-step]', current.step);
    var list = document.querySelector('[data-decision-dependencies]');
    list.replaceChildren();
    current.item.requires.forEach(function (id) {
      var domain = data.domains.find(function (d) { return d.id === id; });
      var li = document.createElement('li'), name = document.createElement('span'), value = document.createElement('strong'), meter = document.createElement('meter');
      name.textContent = domain.label; value.textContent = state.plant.maturity[id].toFixed(1) + ' / 5';
      meter.min = 0; meter.max = 5; meter.value = state.plant.maturity[id]; meter.setAttribute('aria-label', domain.label + ' readiness');
      li.append(name, value, meter); list.appendChild(li);
    });
    showRecord(current);
  }
  initiative.addEventListener('change', function () { renderDecision(false); });
  preview.addEventListener('click', function () { preview.hidden = true; confirmation.hidden = false; confirm.focus(); });
  cancel.addEventListener('click', function () { closePreview(); preview.focus(); });
  confirm.addEventListener('click', function () { recommendation = reviewSelection(); renderDecision(false); preview.focus(); });
  reset.addEventListener('click', function () { recommendation = null; renderDecision(false); preview.focus(); });
  window.addEventListener('pageshow', function (event) { if (event.persisted) { recommendation = null; renderDecision(false); } });

  function render() {
    renderContext(); renderAssessment(); renderBacklog(); renderRoadmap(); renderDecision(true);
  }

  plantSelect.addEventListener("change", function () {
    state.plant = data.plants.find(function (plant) { return plant.id === plantSelect.value; }) || data.plants[0];
    render();
  });
  priorityControls.forEach(function (control) {
    control.addEventListener("change", function () { if (control.checked) { state.priority = control.value; render(); } });
  });
  render();
})();
