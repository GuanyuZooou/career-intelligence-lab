import { matchLabels } from "./core.mjs";
import { discoveryCase } from "./discovery-case.mjs";
import { applicationDisposition, compareScenario, gateLabels, projectInvestment, projectScenario, reviewRoles,
  scenarioFields, valuationSources } from "./discovery.mjs";
import { language, t } from "./i18n.mjs";

const steps = [
  ["Your work", "Start with work you can show", "Pick the pieces of Lin’s work you want to search with. Changing your choices changes which roles you find."],
  ["Find roles", "Which roles turn up?", "Both searches use the same four fictional vacancies. One looks at the named discipline. The other looks at requirements that Lin’s work can support."],
  ["Check fit", "What could Lin show this employer?", "Open a requirement to see the original wording, what Lin’s work supports and what still needs checking. The employer’s entry requirements are shown separately."],
  ["Compare", "Compare what matters to you", "Change the example pay, costs or hours to see what matters for your decision. Amounts are fictional and in pounds. Leave a value blank if you don’t know it."],
  ["What to learn", "What’s worth learning next?", "Try one small project and see which roles it could help with. Check what you would still need to learn or show."],
  ["Your plan", "Choose what to do next", "Decide whether to do more research, build a work sample or get ready to apply. See which examples are worth leading with."],
];
const stepIds = ["capabilities", "discover", "evidence", "compare", "invest", "act"];
const byId = id => document.getElementById(id);
const view = byId("case-view");
const title = byId("case-title");
const heading = byId("case-intro");
let data = discoveryCase(language);
const selected = new Set(data.workspace.evidence.map(item => item.id));
const inputs = new Map(data.roles.map(role => [role.id, Object.fromEntries(Object.keys(scenarioFields).map(key => [key, role.scenario[key]]))]));
const params = new URLSearchParams(location.search);
let step = Math.max(0, stepIds.indexOf(params.get("step")));
const linkedRole = params.get("role");
let focusedRole = data.roles.some(role => role.id === linkedRole) ? linkedRole : "ci-strats";
let compared = ["ci-strats", "ci-thermal"];
let years = 3;
let priority = "money";
let projectReady = false;
const opened = new Map();

function node(tag, className, ...children) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  result.append(...children.filter(child => child != null));
  return result;
}

function button(text, action, className = "button outline") {
  const result = node("button", className, text);
  result.type = "button";
  result.addEventListener("click", action);
  return result;
}

function tag(text, tone = "neutral") { return node("span", "tag " + tone, text); }
const gateTag = gate => tag(t(gateLabels[gate]), { met: "direct", unmet: "gap", unknown: "latent" }[gate]);
const reviews = () => reviewRoles(data, selected, data.field);
const money = value => value === null ? t("Unknown") :
  new Intl.NumberFormat(language, { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
const localizedDate = iso => new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

function labelled(text, control) { return node("label", "case-field", node("span", "", text), control); }

function select(options, current, change) {
  const control = node("select");
  control.append(...options.map(([id, text]) => new Option(text, id)));
  control.value = current;
  control.addEventListener("change", () => change(control.value));
  return control;
}

function facts(entries) {
  return node("dl", "case-facts", ...entries.map(([label, content]) =>
    node("div", "", node("dt", "", label), node("dd", "", content))));
}

function go(index) {
  step = index;
  render();
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: "start" });
}

function render() {
  const [, titleKey, prompt] = steps[step];
  title.textContent = t(titleKey);
  heading.textContent = t(prompt);
  byId("case-steps").replaceChildren(...steps.map(([label], index) => {
    const control = button(t(label), () => go(index), "case-step");
    if (index === step) control.setAttribute("aria-current", "step");
    return node("li", "", control);
  }));
  view.replaceChildren([showCapabilities, showDiscovery, showEvidence, showComparison, showInvestment, showOutputs][step]());
  byId("case-controls").replaceChildren(...[
    step > 0 ? button(t("Previous step"), () => go(step - 1)) : null,
    step < steps.length - 1 ? button(t(steps[step + 1][1]), () => go(step + 1), "button primary") :
      node("a", "button outline", t("Open the local quickstart")),
  ].filter(Boolean));
  const guide = byId("case-controls").querySelector("a");
  if (guide) guide.href = "guide.html#quickstart";
}

function showCapabilities() {
  const counter = node("p", "case-note");
  counter.setAttribute("role", "status");
  const update = () => { counter.textContent = t("{count} documented capabilities selected", { count: selected.size }); };
  update();
  return node("div", "case-stack",
    node("div", "candidate-line", node("strong", "", data.workspace.profile.name), node("span", "muted", data.workspace.profile.summary)),
    node("fieldset", "capability-list", node("legend", "visually-hidden", t("Capabilities")), ...data.workspace.evidence.map(item => {
      const check = node("input");
      Object.assign(check, { type: "checkbox", checked: selected.has(item.id) });
      check.setAttribute("aria-label", item.title);
      check.addEventListener("change", () => { if (check.checked) selected.add(item.id); else selected.delete(item.id); update(); });
      return node("label", "capability-option", check, node("div", "", node("span", "capability-label",
        node("strong", "", item.title), node("small", "case-id", item.id)), node("span", "muted", item.claim)));
    })), counter);
}

function table(headers, rows) {
  const head = node("thead", "", node("tr", "", ...headers.map(text => {
    const th = node("th", "", text); th.scope = "col"; return th;
  })));
  return node("table", "case-table", head, node("tbody", "", ...rows.map(([first, ...rest]) => {
    const th = node("th", "", first); th.scope = "row";
    return node("tr", "", th, ...rest.map(value => node("td", "", value)));
  })));
}

function showDiscovery() {
  const records = reviews();
  const counts = {
    degree: records.filter(record => record.foundByDegree).length,
    capability: records.filter(record => record.foundByCapability).length,
  };
  const method = node("a", "", t("How we plan to test this"));
  method.href = "journal.html#method";
  return node("div", "case-stack",
    node("p", "case-note", t("{degree} by discipline · {capability} by selected capabilities", counts)),
    table([t("Opportunity"), t("Search by subject"), t("Search by skills"), t("Entry requirement")],
      records.map(({ role, op, supported, foundByDegree, foundByCapability }) => [
        node("div", "", button(op.title, () => { focusedRole = role.id; go(2); }, "text-button role-link"), node("small", "muted", role.sector)),
        t(foundByDegree ? "Found" : "Outside this search"),
        foundByCapability ? t("{count} requirements supported", { count: supported.length }) : t("No selected evidence"),
        gateTag(role.gate.state),
      ])),
    node("p", "muted", t("Finding a role gives you a reason to look closer. You still need to check the entry requirements and missing evidence.")), method);
}

function rolePicker() {
  return labelled(t("Opportunity"), select(data.workspace.opportunities.map(op => [op.id, op.title]), focusedRole, id => {
    focusedRole = id;
    const next = step === 2 ? showEvidence() : showOutputs();
    view.replaceChildren(next);
    next.querySelector("select").focus({ preventScroll: true });
  }));
}

function showEvidence() {
  const { role, op, rows } = reviews().find(record => record.role.id === focusedRole);
  const gate = role.gate;
  const roleOpen = opened.get(role.id) ?? new Set([rows[0].requirement.id]);
  opened.set(role.id, roleOpen);
  return node("div", "case-stack", rolePicker(),
    node("p", "case-note", [role.discoverySource, localizedDate(role.observedOn)].join(" · ")),
    node("p", "muted", op.summary),
    node("div", "gate-note", gateTag(gate.state), node("strong", "", gate.requirement),
      node("p", "muted", gate.basis), node("small", "muted", gate.source)),
    ...rows.map(({ requirement, mapping, kind, linked, eligible }) => {
      const detail = role.details.find(item => item.id === requirement.id);
      const evidence = linked.length ? node("ul", "evidence-links", ...linked.map(item => node("li", "",
        node("strong", "", `${item.id} · ${item.title}`), node("p", "", item.claim), node("small", "muted", item.source)))) :
        t("No evidence linked");
      const original = node("span", "", detail.original);
      original.lang = "en";
      const chain = node("details", "evidence-chain", node("summary", "", node("span", "", requirement.text), tag(t(matchLabels[kind]), kind)),
        facts([[t("Original requirement"), original],
          [t("Source"), detail.source], [t("Evidence ID and supporting work"), evidence],
          [t("Why it might count"), mapping.rationale], [t("Where this evidence stops"), detail.limits], [t("Next action"), detail.next]]),
        node("p", "muted chain-status", t(eligible ? "Verified for drafts" : kind === "gap" ? "Gap confirmed by candidate" : kind === "latent" ? "Candidate review pending" : "Evidence needed")));
      chain.open = roleOpen.has(requirement.id);
      chain.addEventListener("toggle", () => { if (chain.open) roleOpen.add(requirement.id); else roleOpen.delete(requirement.id); });
      return chain;
    }));
}

function showComparison() {
  const outcome = node("div", "case-results");
  outcome.setAttribute("aria-live", "polite");
  const refresh = () => paintComparison(outcome);
  const yearOptions = [1, 2, 3, 4, 5].map(value => [value, t("{count} years", { count: value })]);
  const preferences = [["money", t("Financial headroom")], ["time", t("Shorter working week")], ["mobility", t("Future mobility")]];
  const paths = compared.map((id, index) => {
    const role = data.roles.find(item => item.id === id);
    const name = index === 0 ? t("Path A") : t("Path B");
    const options = data.workspace.opportunities.filter(op => !compared.includes(op.id) || op.id === id).map(op => [op.id, op.title]);
    const picker = select(options, id, value => {
      compared[index] = value;
      view.replaceChildren(showComparison());
      view.querySelectorAll(".case-path select")[index].focus({ preventScroll: true });
    });
    const fields = Object.entries(scenarioFields).map(([field, label]) => {
      const input = node("input");
      const current = inputs.get(id)[field];
      Object.assign(input, { type: "number", min: "0", max: field === "hours" ? "168" : "10000000", step: "1",
        value: current ?? "", placeholder: t("Unknown") });
      input.addEventListener("input", () => {
        inputs.get(id)[field] = input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
        refresh();
      });
      return labelled(t(label), input);
    });
    return node("fieldset", "case-path", node("legend", "", name), labelled(t("Opportunity"), picker),
      node("p", "muted", `${role.scenario.market} · ${role.scenario.level}`), gateTag(role.gate.state),
      node("div", "scenario-fields", ...fields));
  });
  refresh();
  return node("div", "case-stack",
    node("div", "comparison-controls",
      labelled(t("Time horizon"), select(yearOptions, years, value => { years = Number(value); refresh(); })),
      labelled(t("Priority to inspect"), select(preferences, priority, value => { priority = value; refresh(); }))),
    node("div", "case-paths", ...paths), outcome,
    node("details", "evidence-chain", node("summary", "", t("What these figures represent")),
      node("p", "muted", t("These are illustrative assumptions. Employer pay, third-party benchmarks and user scenarios are separate sources. This demo uses no live market pay.")),
      node("p", "muted", t("Gross pay is annual base plus bonus over the selected years. Subtract recurring living costs and the one-off learning cost to get the pre-tax balance. A balance after deductions appears only when you enter them. Figures assume constant annual values."))));
}

function paintComparison(outcome) {
  const [left, right] = compared.map(id => projectScenario(inputs.get(id), years));
  const verdict = compareScenario(left, right, priority);
  const roles = compared.map(id => data.roles.find(role => role.id === id));
  const sources = roles.map(role => Object.keys(scenarioFields).some(key => inputs.get(role.id)[key] !== role.scenario[key]) ?
    t("Your demo assumptions") : t(valuationSources[role.scenario.sourceType]));
  const names = compared.map(id => data.workspace.opportunities.find(op => op.id === id).title);
  const leader = names[verdict.outcome === "left" ? 0 : 1];
  const insight = verdict.outcome === "qualitative" ? t("Compare the potential next moves below. They are hypotheses to verify.") :
    verdict.outcome === "unknown" ? t("This priority needs more inputs before it can be compared.") :
    verdict.outcome === "tied" ? t("The paths are tied on this assumption.") :
    priority === "time" ? t("{role} uses {difference} fewer hours per week in this scenario.", { role: leader, difference: verdict.difference }) :
      t("{role} has {amount} more before-tax balance in this scenario.", { role: leader, amount: money(verdict.difference) });
  outcome.replaceChildren(
    table([t("Illustrative outcome"), t("Path A"), t("Path B")], [
      [t("Scenario source"), ...sources],
      [t("Gross income over the horizon"), money(left.gross), money(right.gross)],
      [t("Balance before tax"), money(left.afterCosts), money(right.afterCosts)],
      [t("Balance after entered deductions"), money(left.afterDeductions), money(right.afterDeductions)],
    ]),
    node("p", "case-note", insight),
    facts(roles.map((role, index) => [names[index], node("div", "", node("p", "", role.trajectory),
      node("p", "muted", role.gate.requirement))])),
  );
}

function showInvestment() {
  const impact = node("div", "case-stack investment-impact");
  impact.setAttribute("aria-live", "polite");
  const check = node("input");
  Object.assign(check, { type: "checkbox", checked: projectReady });
  const refresh = () => {
    const affected = projectInvestment(reviews(), projectReady).filter(item => item.affected.length);
    impact.replaceChildren(
      table([t("Opportunity"), t("Testing requirement"), t("Employer gate")], affected.map(({ role, gate, affected }) => [
        data.workspace.opportunities.find(op => op.id === role.id).title,
        t(affected[0].state === "assess" ? "New artifact to review" : "Evidence needed"), gateTag(gate),
      ])),
      node("p", "muted", t("A testing artifact still needs review. It cannot fill a derivatives knowledge gap or meet a prior-experience requirement.")),
    );
  };
  check.addEventListener("change", () => { projectReady = check.checked; refresh(); });
  refresh();
  return node("div", "case-stack",
    node("div", "gate-note", node("strong", "", t("Build a reviewable Python regression suite")),
      node("p", "muted", t("Plan a small project with a failing example, a CI run and documented tolerances. Example estimate: 12 hours with existing tools."))),
    node("label", "investment-toggle", check, node("span", "", t("Simulate having a reviewable artifact"))), impact);
}

const dispositions = {
  hold: "Pause this application and verify other entry routes.",
  verify: "Clarify the employer gate before investing in a full application.",
  prepare: "Gather evidence for the remaining essential requirements.",
  review: "Review the evidence with the employer’s instructions before drafting.",
};
const referrals = { unconfirmed: "Referral route unconfirmed", available: "Referral route listed", unavailable: "Referral route unavailable" };

function showOutputs() {
  const review = reviews().find(record => record.role.id === focusedRole);
  const { role, rows } = review;
  const supported = [...new Set(rows.filter(row => row.eligible).flatMap(row => row.linked.map(item => item.id)))];
  const next = rows.find(row => row.requirement.priority === "essential" && !row.eligible);
  const nextDetail = next && role.details.find(item => item.id === next.requirement.id);
  const investment = role.details.some(detail => detail.investment);
  const channel = role.channel;
  return node("div", "case-stack", rolePicker(), node("p", "case-note", t(dispositions[applicationDisposition(review)])),
    facts([
      [t("CV positioning"), role.positioning],
      [t("LinkedIn positioning"), t("Computational researcher working across modelling, reproducible Python and evidence-led testing.")],
      [t("Portfolio evidence"), supported.join(" · ") || t("No verified evidence linked")],
      [t("Learning plan"), nextDetail?.next ?? t(investment ? "Build and review a regression suite for the existing Python workflow." : "Check which work sample the employer wants to see.")],
      [t("Application channel and referral"), node("div", "", node("p", "", channel.route), node("p", "muted", t(referrals[channel.referral])),
        node("p", "", channel.rule), node("p", "", channel.next), node("small", "muted", channel.source))],
    ]));
}

document.addEventListener("career-language-change", () => {
  data = discoveryCase(language);
  render();
});
render();
