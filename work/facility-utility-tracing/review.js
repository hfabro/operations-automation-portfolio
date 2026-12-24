"use strict";
const byId = id => document.getElementById(id);
const select = byId("scenario");
const scope = byId("scope");
const rows = byId("records").querySelectorAll("strong");
const feedback = byId("feedback");
const journal = byId("journal");
const theme = byId("theme");
function refresh() {
  const complete = select.value === "updated";
  scope.textContent = complete ? "Reviewed" : "Incomplete";
  rows[1].textContent = complete ? "Confirmed" : "Pending";
  feedback.textContent = "Review the selected packet.";
}
select.addEventListener("change", refresh);
byId("submit").addEventListener("click", () => {
  const action = document.querySelector("input[name=action]:checked").value;
  const complete = select.value === "updated";
  if (action === "record" && !complete) {
    feedback.textContent = "Not recorded: source verification is still pending.";
    return;
  }
  const result = action === "await" ? "Provisional — awaiting verification." : "Reviewed status recorded — evidence complete.";
  feedback.textContent = result;
  journal.textContent = (complete ? "Reviewed report" : "Initial report") + " · Duty manager · " + result;
});
byId("reset").addEventListener("click", () => {
  select.value = "initial";
  document.querySelector("input[value=await]").checked = true;
  refresh();
  feedback.textContent = "No disposition recorded.";
  journal.textContent = "Nothing recorded yet. Select a packet and review a disposition.";
  select.focus();
});
theme.addEventListener("click", () => {
  const night = document.documentElement.dataset.tone !== "night";
  document.documentElement.dataset.tone = night ? "night" : "alloy";
  theme.setAttribute("aria-pressed", String(night));
  theme.textContent = night ? "Alloy theme" : "Night theme";
});
