import { coverage, mappingRows, matchLabels, statuses, validateWorkspace } from "./core.mjs";
import { localizeSyntheticCase } from "./case-localization.mjs";
import { language, t } from "./i18n.mjs";
import { checkProtocol, planActions } from "./operations.mjs";
import { exampleActions, exampleProtocol, exampleTimeline } from "./operations-example.mjs";

const repoLinks = document.querySelectorAll("[data-repo-link]");
fetch(new URL("repository.json", import.meta.url)).then(response => {
  if (!response.ok) throw new Error("Repository not configured");
  return response.json();
}).then(({ repo }) => {
  if (/^[A-Za-z\d-]+\/[\w.-]+$/.test(repo ?? "")) {
    const setLinks = () => {
      for (const link of repoLinks) {
        const path = language === "zh-CN" ? link.dataset.repoPathZh ?? link.dataset.repoPath : link.dataset.repoPath;
        link.href = `https://github.com/${repo}${path ?? ""}`;
      }
    };
    setLinks();
    document.addEventListener("career-language-change", setLinks);
    if (document.querySelector("#published-source")) {
      document.querySelector("#published-source").hidden = false;
      document.querySelector("#local-source").hidden = true;
    }
  }
}).catch(() => {});

const roleSelect = document.querySelector("#role-select");
if (roleSelect) setupDemo();
const scene = document.querySelector("#preview-scene");
if (scene) setupOperationsPreview(scene);

function setupOperationsPreview(panel) {
  const buttons = [...document.querySelectorAll("[data-scene]")];
  let active = "signal";
  let rescheduled = false;
  let consent = false;
  const tag = (label, tone = "neutral") => element("span", { className: `tag ${tone}` }, label);
  const formatDate = value => new Intl.DateTimeFormat(language, { month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${value}T00:00:00Z`));
  const headline = key => element("h3", {}, t(key));
  function signal() {
    return [headline("One opportunity, from lead to preparation."), element("ol", { className: "preview-timeline" }, ...exampleTimeline.map(event =>
      element("li", {}, element("time", { dateTime: event.on }, formatDate(event.on)),
        element("div", {}, element("strong", {}, t(event.kind === "lead" ? "Inferred lead" : statuses[event.status])),
          element("span", {}, t(event.source))), tag(t(event.kind === "lead" ? "Potential opening" : "Advertised role"), event.kind === "lead" ? "latent" : "direct"))))];
  }
  function plan() {
    const roles = ["Thermal modelling role", "Research data role"];
    const opportunities = exampleActions.map((action, index) => ({ title: roles[index], operations: { actions: [
      { ...action, startTime: rescheduled && index === 1 ? "15:15" : action.startTime },
    ] } }));
    const rows = planActions(opportunities);
    const overlap = rows.some(row => row.conflicts.length);
    return [headline("Spot a scheduling conflict."), element("div", { className: "preview-action-list" }, ...rows.map(({ action, op }) =>
      element("div", {}, element("span", { className: "preview-time" }, action.startTime),
        element("div", {}, element("strong", {}, t(action.title)), element("small", {}, t(op.title))),
        element("span", { className: "muted preview-duration" }, t("{count} min", { count: action.minutes }))))),
    element("div", { className: "preview-outcome" }, tag(t(overlap ? "Time overlap" : "No time overlap"), overlap ? "gap" : "direct"),
      toggle(rescheduled ? "Restore sample schedule" : "Move the second action", () => { rescheduled = !rescheduled; }))];
  }
  function submit() {
    const text = t("I validated a Python thermal model against independent measurements and documented the assumptions in a reproducible notebook.");
    const op = { operations: { contacts: consent ? [{ on: "2026-09-11", role: "referee", alias: "Sample referee", consent: "granted" }] : [] } };
    const report = checkProtocol(op, exampleProtocol, text, language);
    return [headline("Check the employer’s submission rules."),
      element("blockquote", { className: "preview-draft" }, text),
      element("p", { className: "preview-count" }, t("{words} / {maxWords} words · {characters} / {maxChars} characters", { ...exampleProtocol, ...report })),
      element("div", { className: "preview-outcome" }, tag(t(consent ? "Referee consent recorded" : "Referee consent pending"), consent ? "direct" : "latent"),
        toggle(consent ? "Reset sample consent" : "Record sample consent", () => { consent = !consent; }))];
  }
  function toggle(label, change) {
    const button = element("button", { type: "button", className: "text-button preview-toggle" }, t(label));
    button.addEventListener("click", () => { change(); render(); panel.querySelector(".preview-toggle")?.focus(); });
    return button;
  }
  function render() {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.scene === active));
    panel.replaceChildren(...({ signal, plan, submit }[active])());
  }
  for (const button of buttons) button.addEventListener("click", () => { active = button.dataset.scene; render(); });
  document.querySelector("#try-operations").addEventListener("click", event => {
    event.preventDefault();
    if (location.hash !== "#workspace-preview") history.pushState(history.state, "", "#workspace-preview");
    panel.closest("section").scrollIntoView();
    buttons.find(button => button.dataset.scene === active)?.focus({ preventScroll: true });
  });
  document.addEventListener("career-language-change", render);
  render();
}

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
    const error = () => { detail.textContent = t("This example didn’t load. Reload the page to try again."); };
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
