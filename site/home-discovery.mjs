import { discoveryCase } from "./discovery-case.mjs";
import { reviewRoles } from "./discovery.mjs";
import { language, t } from "./i18n.mjs";

const results = document.querySelector("#discovery-preview-results");

function cell(row, text, header = false, scope) {
  const element = document.createElement(header ? "th" : "td");
  if (scope) element.scope = scope;
  element.textContent = text;
  row.append(element);
  return element;
}

function render() {
  const data = discoveryCase(language);
  const rows = reviewRoles(data, data.workspace.evidence.map(item => item.id), data.field);
  const table = document.createElement("table");
  table.className = "discovery-preview-table";
  const caption = table.createCaption();
  caption.className = "visually-hidden";
  caption.textContent = t("Discovery results for the synthetic case");
  const head = table.createTHead().insertRow();
  cell(head, t("Opportunity"), true, "col");
  for (const [label, key] of [["Discipline search", "foundByDegree"], ["Capability search", "foundByCapability"]]) {
    const heading = cell(head, t(label), true, "col");
    const count = document.createElement("span");
    count.className = "discovery-count";
    count.textContent = t("{count} of {total} found", { count: rows.filter(row => row[key]).length, total: rows.length });
    heading.append(count);
  }
  const body = table.createTBody();
  for (const { op, foundByDegree, foundByCapability } of rows) {
    const row = body.insertRow();
    cell(row, op.title, true, "row");
    for (const found of [foundByDegree, foundByCapability]) {
      cell(row, t(found ? "Found" : "Not found")).className = found ? "discovery-found" : "muted";
    }
  }
  results.replaceChildren(table);
}

document.addEventListener("career-language-change", render);
render();
