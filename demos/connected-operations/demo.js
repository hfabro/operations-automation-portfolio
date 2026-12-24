(function () {
  "use strict";
  var source = window.CONNECTED_OPERATIONS_DATA;
  if (!source) return;

  var rules = window.CONNECTED_OPERATIONS_RULES;
  if (!rules) return;

  var state = { assetId: source.assets[0].id, scenarioId: source.scenarios[0].id };
  var assetSelect = document.querySelector("[data-asset]");
  var canvas = document.querySelector("[data-output-chart]");
  var context = canvas.getContext("2d");
  var resizeFrame = null;
  var currentReview = null, pendingReview = null, recordedReview = null;
  var reviewPanel = document.querySelector("[data-co-context]").closest(".co-review");
  var reviewDialog = document.querySelector("[data-co-dialog]"), previewButton = document.querySelector("[data-co-preview]");

  function escapeHtml(value) { return String(value).replace(/[&<>\"]/g, function (character) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character]; }); }
  function asset() { return source.assets.find(function (item) { return item.id === state.assetId; }) || source.assets[0]; }
  function scenario() { return source.scenarios.find(function (item) { return item.id === state.scenarioId; }) || source.scenarios[0]; }
  function oee(item) { return item.availability * item.performance * item.quality / 10000; }
  function rateFor(assetItem, percent) { return Math.round(assetItem.targetRate * percent / 100); }
  function signalFor(assetItem, rawValue) { if (!Number.isFinite(rawValue)) return "—"; var value = rawValue * assetItem.signalScale; return (assetItem.signalScale < 1 ? value.toFixed(1) : Math.round(value)) + " " + assetItem.signalUnit; }
  function ruleExpression(assetItem, item) {
    if (item.ruleType === "signal") return assetItem.signalLabel.toLowerCase() + " > " + assetItem.signalThreshold + " " + assetItem.signalUnit + " for 3 intervals";
    if (item.ruleType === "microstops") return "microstops ≥ 3 within 4 hours";
    return "starved minutes > 30 per shift";
  }
  function stateLabel(value) { return { run: "Run", idle: "Idle / starved", stop: "Stop / fault", planned: "Planned" }[value] || value; }

  function setupControls() {
    assetSelect.innerHTML = source.assets.map(function (item) { return '<option value="' + item.id + '">' + escapeHtml(item.label) + "</option>"; }).join("");
    document.querySelector("[data-scenarios]").innerHTML = source.scenarios.map(function (item) { return '<button type="button" data-scenario="' + item.id + '" aria-pressed="' + String(item.id === state.scenarioId) + '"><strong>' + escapeHtml(item.label) + '</strong><small>' + oee(item).toFixed(1) + '% assumed OEE</small></button>'; }).join("");
    assetSelect.addEventListener("change", function () { state.assetId = assetSelect.value; render(); });
    document.querySelectorAll("[data-scenario]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.scenarioId = button.getAttribute("data-scenario");
        document.querySelectorAll("[data-scenario]").forEach(function (candidate) { candidate.setAttribute("aria-pressed", String(candidate === button)); });
        render();
      });
    });
  }

  function renderKpis(item) {
    document.querySelector("[data-kpi-availability]").textContent = item.availability.toFixed(1) + "%";
    document.querySelector("[data-kpi-performance]").textContent = item.performance.toFixed(1) + "%";
    document.querySelector("[data-kpi-quality]").textContent = item.quality.toFixed(1) + "%";
    document.querySelector("[data-kpi-oee]").textContent = oee(item).toFixed(1) + "%";
  }

  function renderTimeline(item) {
    document.querySelector("[data-timeline]").innerHTML = item.states.map(function (machineState, index) {
      var label = source.intervals[index] + ": " + stateLabel(machineState);
      return '<span class="state-' + machineState + '" title="' + label + '"><i>' + source.intervals[index] + "</i><b>" + stateLabel(machineState) + "</b></span>";
    }).join("");
  }

  function drawChart(assetItem, item) {
    var rect = canvas.getBoundingClientRect();
    var ratio = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    var width = rect.width;
    var height = rect.height;
    var margin = { top: 25, right: 18, bottom: 46, left: 52 };
    var plotWidth = width - margin.left - margin.right;
    var plotHeight = height - margin.top - margin.bottom;
    var step = plotWidth / item.rates.length;
    var stateColors = {};
    ["run", "planned", "idle", "stop"].forEach(function (machineState) {
      var swatch = document.querySelector(".legend ." + machineState);
      if (swatch) stateColors[machineState] = window.getComputedStyle(swatch).backgroundColor;
    });
    context.clearRect(0, 0, width, height);
    context.font = "11px system-ui, sans-serif";
    context.textAlign = "right";
    context.textBaseline = "middle";
    for (var grid = 0; grid <= 4; grid++) {
      var y = margin.top + (plotHeight / 4) * grid;
      var value = assetItem.targetRate - (assetItem.targetRate / 4) * grid;
      context.strokeStyle = "#d9e0dc"; context.lineWidth = 1; context.beginPath(); context.moveTo(margin.left, y); context.lineTo(width - margin.right, y); context.stroke();
      context.fillStyle = "#66736d"; context.fillText(Math.round(value), margin.left - 8, y);
    }
    context.setLineDash([6, 5]); context.strokeStyle = "#d75e38"; context.lineWidth = 1.5; context.beginPath(); context.moveTo(margin.left, margin.top); context.lineTo(width - margin.right, margin.top); context.stroke(); context.setLineDash([]);
    item.rates.forEach(function (percent, index) {
      var actual = rateFor(assetItem, percent);
      var barHeight = Math.min(plotHeight, (actual / assetItem.targetRate) * plotHeight);
      var machineState = item.states[index];
      context.fillStyle = stateColors[machineState] || "#68736f";
      context.fillRect(margin.left + index * step + 3, margin.top + plotHeight - barHeight, Math.max(4, step - 6), barHeight);
      if (index % 2 === 0) { context.fillStyle = "#66736d"; context.textAlign = "center"; context.textBaseline = "top"; context.fillText(source.intervals[index], margin.left + index * step + step / 2, height - margin.bottom + 12); }
    });
  }

  function renderTable(assetItem, item) {
    document.querySelector("[data-table-caption]").textContent = assetItem.label + " · " + item.label + " modeled intervals";
    document.querySelector("[data-table-body]").innerHTML = source.intervals.map(function (time, index) {
      var operationalContext = item.states[index] === "run" ? assetItem.product : item.states[index] === "planned" ? "Planned startup" : item.label;
      return "<tr><td>" + time + "</td><td>" + stateLabel(item.states[index]) + "</td><td>" + rateFor(assetItem, item.rates[index]) + " " + assetItem.rateUnit + "</td><td>" + signalFor(assetItem, Array.isArray(item.signals) ? item.signals[index] : null) + "</td><td>" + escapeHtml(operationalContext) + "</td></tr>";
    }).join("");
  }

  function renderDecision(assetItem, item) {
    document.querySelector("[data-condition-banner]").className = "condition-banner condition-" + item.id;
    document.querySelector("[data-condition-code]").textContent = item.code;
    document.querySelector("[data-condition-title]").textContent = item.title;
    document.querySelector("[data-condition-text]").textContent = item.text;
    document.querySelector("[data-rule-expression]").textContent = ruleExpression(assetItem, item);
    var evaluation = rules.evaluate(assetItem, item, source.intervals.length);
    document.querySelector("[data-rule-status]").textContent = evaluation.status;
    document.querySelector("[data-rule-note]").textContent = evaluation.note;
    document.querySelector("[data-decision-question]").textContent = item.question;
    document.querySelector("[data-decision-context]").textContent = item.decision;
    document.querySelector("[data-production-title]").textContent = assetItem.label + " · " + item.label;
    document.querySelector("[data-chart-description]").textContent = assetItem.label + " modeled output for the " + item.label.toLowerCase() + " scenario. The dashed line represents the synthetic target rate; bar color represents the contextualized machine state.";
    canvas.setAttribute("aria-label", document.querySelector("[data-chart-description]").textContent);
    return evaluation;
  }

  // Read-only projection of the existing loss assumptions and native rule result.
  function reviewSnapshot(assetItem,item,evaluation) {
    var dominant = item.losses.reduce(function (best,loss) { return !best || loss.minutes > best.minutes ? loss : best; }, null);
    var detail = assetItem.label + " · " + item.label + " | " + (dominant ? dominant.name + ", " + dominant.minutes + " modeled min" : "No loss evidence") + " | " + evaluation.status + " | " + item.decision;
    return Object.freeze({ signature: JSON.stringify([assetItem,source.intervals,item.id,item.availability,item.performance,item.quality,item.rates,item.states,item.signals,item.losses,item.events,evaluation.status,evaluation.note,item.decision]), asset:assetItem.label, scenario:item.label, loss:dominant ? dominant.name : "No loss evidence", minutes:dominant ? dominant.minutes : null, rule:evaluation.status, focus:item.decision, detail:detail });
  }

  function renderReview(assetItem,item,evaluation) {
    currentReview=reviewSnapshot(assetItem,item,evaluation);
    reviewPanel.hidden=false;
    reviewPanel.dataset.rule=evaluation.status==="Review triggered"?"review":evaluation.status==="Insufficient data"?"unavailable":"monitor";
    document.querySelector("[data-co-context]").textContent=currentReview.asset+" · "+currentReview.scenario;
    document.querySelector("[data-co-loss]").textContent=currentReview.loss;
    document.querySelector("[data-co-loss-minutes]").textContent=currentReview.minutes===null?"Not available":currentReview.minutes+" modeled minutes";
    document.querySelector("[data-co-rule]").textContent=currentReview.rule;
    document.querySelector("[data-co-next]").textContent=currentReview.focus;
    previewButton.disabled=currentReview.rule==="Insufficient data"||currentReview.minutes===null;
    var status=document.querySelector("[data-co-record-status]"),detail=document.querySelector("[data-co-record-detail]");
    status.textContent=!recordedReview?"No review note recorded.":recordedReview.signature===currentReview.signature?"Review note recorded for this selection.":"Selection or evidence changed. Prior note retained.";
    detail.hidden=!recordedReview;
    detail.textContent=recordedReview?recordedReview.detail:"";
    previewButton.textContent=recordedReview?"Review / replace note":"Review note";
  }

  function dismissReview() {
    pendingReview=null;reviewDialog.close();render();(previewButton.disabled?document.querySelector("#co-review-title"):previewButton).focus();
  }
  previewButton.addEventListener("click",function(){
    if(previewButton.disabled||!currentReview||reviewDialog.open)return;
    pendingReview=currentReview;
    document.querySelector("[data-co-preview-copy]").textContent=pendingReview.detail;
    document.querySelector("[data-co-preview-replacement]").textContent=recordedReview?"Confirmation replaces the one temporary note. Cancel preserves the prior note.":"Nothing is recorded until confirmed.";
    document.querySelector("[data-co-preview-message]").textContent="";
    reviewDialog.showModal();document.querySelector("[data-co-cancel]").focus();
  });
  document.querySelector("[data-co-cancel]").addEventListener("click",dismissReview);
  reviewDialog.addEventListener("cancel",function(e){e.preventDefault();dismissReview()});
  document.querySelector("[data-co-confirm]").addEventListener("click",function(){
    var fresh=reviewSnapshot(asset(),scenario(),rules.evaluate(asset(),scenario(),source.intervals.length));
    if(!pendingReview||pendingReview.signature!==fresh.signature||fresh.rule==="Insufficient data"||fresh.minutes===null){
      document.querySelector("[data-co-preview-message]").textContent="Evidence changed. Cancel and review the current selection.";return;
    }
    recordedReview=pendingReview;dismissReview();
  });
  reviewPanel.querySelectorAll("[data-co-inspect]").forEach(function(button){
    button.addEventListener("click",function(){var h=document.querySelector(button.dataset.coInspect==="loss"?"#loss-title":"#event-title");h.focus({preventScroll:true});h.scrollIntoView({block:"start",behavior:"auto"})});
  });

  function renderPareto(item) {
    var max = Math.max.apply(null, item.losses.map(function (loss) { return loss.minutes; }));
    var total = item.losses.reduce(function (sum, loss) { return sum + loss.minutes; }, 0);
    document.querySelector("[data-loss-summary]").textContent = total + " modeled loss minutes classified by controlled reason.";
    document.querySelector("[data-pareto]").innerHTML = item.losses.map(function (loss, index) {
      var width = Math.round(loss.minutes / max * 100);
      return '<div class="pareto-row"><span><b>0' + (index + 1) + "</b>" + escapeHtml(loss.name) + '</span><div><i style="width:' + width + '%"></i></div><strong>' + loss.minutes + " min</strong></div>";
    }).join("");
  }

  function renderEvents(item) {
    document.querySelector("[data-event-count]").textContent = item.events.length + " modeled events";
    document.querySelector("[data-events]").innerHTML = item.events.map(function (event) { return '<li><time>' + event.time + '</time><div><span>' + escapeHtml(event.type) + '</span><p>' + escapeHtml(event.text) + "</p></div></li>"; }).join("");
  }

  function renderArchitecture() {
    document.querySelector("[data-architecture-flow]").innerHTML = source.architecture.map(function (node, index) {
      return '<div class="architecture-node"><span>0' + (index + 1) + '</span><strong>' + escapeHtml(node.name) + '</strong><small>' + escapeHtml(node.detail) + "</small></div>" + (index < source.architecture.length - 1 ? '<b class="architecture-arrow" aria-hidden="true">→</b>' : "");
    }).join("");
  }

  function render() {
    var assetItem = asset();
    var scenarioItem = scenario();
    renderKpis(scenarioItem);
    renderTimeline(scenarioItem);
    var evaluation=renderDecision(assetItem, scenarioItem);
    renderReview(assetItem, scenarioItem, evaluation);
    renderPareto(scenarioItem);
    renderEvents(scenarioItem);
    renderTable(assetItem, scenarioItem);
    drawChart(assetItem, scenarioItem);
  }

  setupControls();
  renderArchitecture();
  render();
  window.addEventListener("resize", function () { if (resizeFrame) window.cancelAnimationFrame(resizeFrame); resizeFrame = window.requestAnimationFrame(render); });
})();
