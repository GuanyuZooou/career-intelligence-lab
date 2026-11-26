import { coverage, mappingRows, matchLabels, validateWorkspace } from "./core.mjs";
import { localizeSyntheticCase } from "./case-localization.mjs";
import { language, t } from "./i18n.mjs";

const repoLinks = document.querySelectorAll("[data-repo-link]");
fetch(new URL("repository.json", import.meta.url)).then(response => {
  if (!response.ok) throw new Error("Repository not configured");
  return response.json();
}).then(({ repo }) => {
  if (/^[A-Za-z\d-]+\/[\w.-]+$/.test(repo ?? "")) {
    for (const link of repoLinks) link.href = `https://github.com/${repo}${link.dataset.repoPath ?? ""}`;
    if (document.querySelector("#published-source")) {
      document.querySelector("#published-source").hidden = false;
      document.querySelector("#local-source").hidden = true;
    }
  }
}).catch(() => {});

const roleSelect = document.querySelector("#role-select");
if (roleSelect) setupDemo();

async function setupDemo() {
  const list = document.querySelector("#requirement-list");
  const detail = document.querySelector("#evidence-detail");
  const reset = document.querySelector("#reset-demo");
  const context = document.querySelector("#opportunity-context");
  const coverageValue = document.querySelector("#coverage-value");
  let fixture;
  let data;
  let activeRequirement;
  try {
    const response = await fetch(new URL("case.json", import.meta.url));
    if (!response.ok) throw new Error("Unable to load the synthetic case");
    fixture = validateWorkspace(await response.json());
    if (fixture.mode !== "synthetic") throw new Error("Only synthetic cases are available here");
  } catch {
    const error = () => { detail.textContent = t("Unable to load the synthetic case. Reload the page to try again."); };
    error();
    document.addEventListener("career-language-change", error);
    return;
  }
  function localize() {
    const opportunityId = roleSelect.value;
    data = localizeSyntheticCase(fixture, language);
    roleSelect.replaceChildren(...data.opportunities.map(opportunity => new Option(opportunity.title, opportunity.id)));
    if (data.opportunities.some(opportunity => opportunity.id === opportunityId)) roleSelect.value = opportunityId;
    renderOpportunity(activeRequirement);
  }
  roleSelect.disabled = false;
  reset.disabled = false;

  function renderRow(row) {
    activeRequirement = row.requirement.id;
    for (const button of list.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.id === row.requirement.id));
    }
    const state = row.eligible ? "Verified for drafts" :
      row.state === "gap" ? "Gap confirmed by candidate" :
      row.state === "missing" ? "Evidence needed" : "Candidate review pending";
    detail.replaceChildren(
      element("div", { className: "detail-meta" },
        element("span", { className: `tag ${row.kind}` }, t(matchLabels[row.kind])), element("span", {}, t(state))),
      element("h3", {}, row.requirement.text),
      element("p", { className: "muted" }, row.mapping?.rationale ?? t("Ask for a concrete example before deciding whether this capability is a gap.")),
    );
    for (const item of row.linked) {
      detail.append(element("div", { className: "source-block" },
        element("span", { className: "eyebrow" }, `${t("Source")} · ${item.id.toUpperCase()}`),
        element("strong", {}, item.title), element("p", {}, item.claim),
        element("small", {}, item.source)));
    }
  }

  function renderOpportunity(targetRequirement) {
    const opportunity = data.opportunities.find(item => item.id === roleSelect.value);
    const rows = mappingRows(data, opportunity);
    const counts = coverage(rows);
    context.textContent = `${opportunity.organization} · ${t(opportunity.kind === "lead" ? "Inferred lead, vacancy unconfirmed" : "Illustrative job advert")}`;
    coverageValue.textContent = `${counts.covered} / ${counts.total}`;
    list.replaceChildren(...rows.map((row, index) => {
      const button = element("button", { type: "button", className: "req-button" },
        element("span", { className: "lab-index" }, String(index + 1).padStart(2, "0")),
        element("span", { className: "req-copy" }, row.requirement.text,
          element("small", {}, t({ unspecified: "Priority unspecified", essential: "Essential", desirable: "Desirable" }[row.requirement.priority]))),
        element("span", { className: `match-dot ${row.kind}`, title: t(matchLabels[row.kind]) }));
      button.setAttribute("aria-label", `${row.requirement.text} · ${t(matchLabels[row.kind])}`);
      button.dataset.id = row.requirement.id;
      button.addEventListener("click", () => renderRow(row));
      return button;
    }));
    renderRow(rows.find(row => row.requirement.id === targetRequirement) ?? rows[0]);
  }

  roleSelect.addEventListener("change", () => renderOpportunity());
  reset.addEventListener("click", () => { roleSelect.selectedIndex = 0; renderOpportunity(); });
  document.querySelector("#inspect-latent").addEventListener("click", () => {
    roleSelect.value = "op-thermal";
    renderOpportunity("req-03");
    list.querySelector('[data-id="req-03"]').focus({ preventScroll: true });
  });
  document.addEventListener("career-language-change", localize);
  localize();
}

function element(tag, properties, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}
