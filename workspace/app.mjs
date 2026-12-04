import {
  coverage, createMaterial, feedbackChannels, mappingRows, matchLabels, materialKinds, materialRows, materialTitle,
  newOpportunity, renderMaterial, renderReport, renderShareableMaterial, researchAreas, researchConfidence, statuses, validateWorkspace,
} from "../core.mjs";
import { language, t } from "../i18n.mjs";
import { languages, markets, sourceLanguages } from "../locale.mjs";
import { addCorrection, auditMaterial, audiences, compareMaterials, crossMaterialFindings, disclosures, emptyTrust, evidenceFacts } from "../trust.mjs";
import { equalJSON } from "../validation.mjs";
import { candidateFitRows, candidateFitSummary, fitOutcomes, hypothesisConfidence, hypothesisConclusions, hypothesisState,
  interviewOpeners, interviewQuestions, nextInterviewQuestion, priorityLevels, stageInterviewEvidence } from "../decisions.mjs";

const byId = id => document.getElementById(id);
const view = byId("view");
const editor = byId("editor");
const editorForm = byId("editor-form");
const preview = byId("preview");
const tabs = { research: "Research", mapping: "JD–Evidence Mapping", fit: "Candidate fit", materials: "Materials", feedback: "Feedback" };
const priorities = { essential: "Essential", desirable: "Desirable", unspecified: "Unspecified" };
const opportunityKinds = { advertised: "Advertised role", lead: "Inferred lead" };
const api = "/api/workspace";
const today = () => new Date().toISOString().slice(0, 10);
const makeId = prefix => `${prefix}-${crypto.randomUUID()}`;
const dateLabel = value => new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" })
  .format(new Date(value + "T00:00:00Z"));
let model;
let revision;
let currentView = "pipeline";
let activeOpportunity;
let activeTab = "research";
let submitEdit;
let downloadUrl;
let saving = false;
let notice;

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.flat().filter(child => child != null));
  return node;
}

function button(label, action, className = "button outline") {
  const node = el("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function tag(label, color = "neutral") {
  return el("span", "tag " + color, label);
}

function message(text, error = false) {
  notice = { text, error };
  const node = byId("activity");
  node.classList.toggle("error", error);
  node.textContent = error ? localError(text) : t(text);
}

function localError(message) {
  const [context, detail] = message.split(" — ");
  if (!detail) return t(message);
  const limit = /^(expected (?:non-empty )?text of at most )([0-9]+)( characters)$/.exec(detail);
  const explanation = limit ? t(limit[1] + "{limit}" + limit[3], { limit: limit[2] }) : t(detail);
  return `${context} — ${explanation}`;
}

async function request(options = {}) {
  const response = await fetch(api, {
    ...options,
    headers: { "X-Career-Workspace": "1", ...options.headers },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

function receive(result) {
  model = validateWorkspace(result.data);
  revision = result.revision;
  refresh();
}

async function load(announce = false) {
  if (saving) return;
  try {
    receive(await request());
    if (announce) message("Reloaded the latest workspace file.");
  } catch (error) {
    message(error.message, true);
  }
}

async function save(mutator) {
  if (saving) return;
  saving = true;
  byId("save-editor").disabled = true;
  byId("close-editor").disabled = true;
  byId("reload").disabled = true;
  try {
    const draft = structuredClone(model);
    mutator(draft);
    validateWorkspace(draft, { proposal: true });
    receive(await request({
      method: "PUT",
      headers: { "Content-Type": "application/json", "If-Match": revision },
      body: JSON.stringify(draft),
    }));
    message("Saved to the workspace file.");
  } finally {
    saving = false;
    byId("save-editor").disabled = false;
    byId("close-editor").disabled = false;
    byId("reload").disabled = false;
  }
}

function upsert(list, entry, key = "id") {
  const index = list.findIndex(item => item[key] === entry[key]);
  if (index === -1) list.push(entry);
  else list[index] = entry;
}

function sectionHeader(title, subtitle, action) {
  return el("div", "view-heading", el("div", "", el("h1", "", title), el("p", "", subtitle)), action);
}

function list(items, fallback) {
  return el("div", "record-list", items.length ? items : el("p", "muted", fallback));
}

function record(title, metadata, action, ...content) {
  return el("article", "record",
    el("header", "record-header", el("div", "", metadata, el("h3", "", title)), action), ...content);
}

function show(viewName, opportunityId, tabName) {
  if (opportunityId) activeOpportunity = opportunityId;
  if (tabName) activeTab = tabName;
  currentView = viewName;
  refresh();
}

function refresh() {
  if (!model) return;
  byId("mode").textContent = t(model.mode === "synthetic" ? "Synthetic sandbox" : "Private workspace");
  for (const item of byId("views").querySelectorAll("button")) {
    item.setAttribute("aria-pressed", String(item.dataset.view === currentView));
  }
  const render = { pipeline: renderPipeline, evidence: renderEvidence, opportunities: renderOpportunities, settings: renderSettings };
  view.replaceChildren(...render[currentView]());
}

function renderPipeline() {
  const columns = Object.entries(statuses).map(([status, label]) => {
    const group = model.opportunities.filter(item => item.status === status);
    const progress = el("progress");
    progress.max = model.opportunities.length || 1;
    progress.value = group.length;
    progress.setAttribute("aria-label", t(group.length === 1 ? "{count} opportunity in {stage}" : "{count} opportunities in {stage}",
      { count: group.length, stage: t(label) }));
    return el("section", "column", el("h3", "", t(label), tag(String(group.length))), progress,
      group.map(op => button(op.title, () => show("opportunities", op.id, "research"), "text-button")));
  });
  return [
    sectionHeader(t("Application pipeline"), t("Track your current stage across advertised roles and inferred leads."),
      button(t("Add opportunity"), () => editOpportunity(), "button primary")),
    el("div", "board", columns),
    el("section", "view-section", el("h2", "", t("Candidate profile")),
      el("div", "record-list", record(model.profile.name || t("Your profile"), null,
        button(t("Edit profile"), editProfile), el("p", "", model.profile.summary || t("Add your focus and career direction."))))),
  ];
}

function renderEvidence() {
  return [
    sectionHeader(t("Evidence library"), t("Store specific claims with the source that grounds each one."),
      button(t("Add evidence"), () => editEvidence(), "button primary")),
    list(model.evidence.map(item => record(item.title,
      el("div", "tag-list", tag(item.id), tag(t(sourceLanguages[item.language])), tag(reviewLabel(item.review), item.review === "verified" ? "direct" : "pending"),
        tag(t(disclosures[item.trust.disclosure])), item.trust.lockedOn ? tag(t("Facts locked")) : null),
      button(t("Edit evidence"), () => editEvidence(item)), el("p", "", item.claim),
      el("p", "", el("strong", "", t("Source") + " · "), item.source),
      Object.entries(item.translations).map(([locale, translation]) => el("div", "source-block",
        el("strong", "", `${languages[locale]} · ${reviewLabel(translation.review)}`),
        el("p", "", translation.title), el("p", "", translation.claim))),
      item.skills.length ? el("p", "metadata", item.skills.join(" · ")) : null, renderEvidenceTrust(item))),
    t("No evidence yet. Start with a project outcome, a work artifact or a verified example.")),
  ];
}

const quantityFields = {
  value: "Value", unit: "Unit", scope: "Counting scope", source: "Number source",
  method: "Verification method", limits: "Limitations", wording: "Approved quantitative wording",
};

function renderEvidenceTrust(item) {
  const { quantities, corrections, wordings, lockedOn, factVersion } = item.trust;
  const numberCards = quantities.map(quantity => record(`${quantity.value} ${quantity.unit}`, null,
    button(t("Edit quantity"), () => editQuantity(item, quantity)),
    el("dl", "audit-facts", Object.entries(quantityFields).slice(2).map(([key, label]) =>
      el("div", "", el("dt", "", t(label)), el("dd", "", quantity[key]))))));
  const correctionCards = [...corrections].reverse().map(entry => record(entry.reason,
    el("span", "metadata", `${dateLabel(entry.on)} · r${entry.version}`), null,
    el("dl", "audit-facts", Object.keys(entry.before).filter(key => !equalJSON(entry.before[key], entry.after[key])).map(key => {
      const labels = { title: "Evidence title", claim: "Candidate claim", source: "Source", language: "Source language",
        skills: "Skills", quantities: "Quantities" };
      const display = value => typeof value === "string" ? value : JSON.stringify(value, null, 2);
      return el("div", "", el("dt", "", t(labels[key])), el("dd", "", el("del", "", display(entry.before[key])),
        el("ins", "", display(entry.after[key]))));
    }))));
  const wordingCards = [...wordings].reverse().map(entry => record(entry.text,
    el("div", "tag-list", tag(languages[entry.language]), tag(t(entry.decision === "approved" ? "Approved" : "Rejected"),
      entry.decision === "approved" ? "direct" : "gap"), tag(`r${entry.version}`)), null,
    el("p", "", entry.reason), el("p", "metadata", dateLabel(entry.on))));
  const details = el("details", "trust-details", el("summary", "", t("Facts, wording and disclosure")),
    el("p", "metadata", `${t("Evidence revision")} r${factVersion}${lockedOn ? " · " + dateLabel(lockedOn) : ""}`),
    el("div", "panel-toolbar",
      !lockedOn && item.review === "verified" ? button(t("Lock verified facts"), () => lockEvidence(item)) : null,
      button(t("Change disclosure"), () => editDisclosure(item)),
      button(t("Record wording decision"), () => editWording(item))),
    el("div", "record-actions", el("strong", "", t("Quantities")), button(t("Add quantity"), () => editQuantity(item))),
    list(numberCards, t("No structured quantities yet.")),
    el("p", "", el("strong", "", t("Correction history"))), list(correctionCards, t("No corrections recorded.")),
    el("p", "", el("strong", "", t("Wording decisions"))), list(wordingCards, t("No wording decisions recorded.")));
  details.dataset.evidence = item.id;
  details.open = view.querySelector(`details[data-evidence="${item.id}"]`)?.open ?? false;
  return details;
}

function lockEvidence(item) {
  openEditor(t("Lock verified facts"), t("Factual changes will require a correction reason. The workspace keeps the earlier and revised values."), [
    check("confirmed", t("Confirm the current evidence facts")),
  ], (draft, values) => {
    if (!values.confirmed) throw new Error(t("Confirm the current evidence facts"));
    draft.evidence.find(entry => entry.id === item.id).trust.lockedOn = today();
  });
}

function editDisclosure(item) {
  openEditor(t("Change disclosure"), t("Only mark wording suitable for its intended audience. Review the shareable copy before sending it."), [
    field("disclosure", t("Evidence disclosure"), item.trust.disclosure, { choices: disclosures }),
  ], (draft, values) => { draft.evidence.find(entry => entry.id === item.id).trust.disclosure = values.disclosure; });
}

function editWording(item) {
  openEditor(t("Record wording decision"), t("Approve only wording you have checked against this evidence revision. Rejected wording remains in the decision history."), [
    field("language", t("Document language"), model.preferences.documentLanguage, { choices: languages }),
    field("text", t("Wording to review"), "", { type: "textarea" }),
    field("decision", t("Wording decision"), "rejected", { choices: { rejected: "Rejected", approved: "Approved" } }),
    field("reason", t("Decision reason"), "", { type: "textarea" }),
  ], (draft, values) => {
    const { trust } = draft.evidence.find(entry => entry.id === item.id);
    trust.wordings.push({ id: makeId("wording"), version: trust.factVersion, on: today(), ...values });
  });
}

function editQuantity(item, quantity) {
  openEditor(t(quantity ? "Edit quantity" : "Add quantity"), t("Record the exact value and what it counts. Include the value in the approved wording."), [
    ...Object.entries(quantityFields).map(([key, label]) => field(key, t(label), quantity?.[key], { required: !quantity })),
    quantity ? check("remove", t("Remove this quantity")) : null,
    item.trust.lockedOn ? field("correctionReason", t("Correction reason"), "", { required: false }) : null,
  ].filter(Boolean), (draft, { correctionReason, remove, ...values }) => {
    const next = draft.evidence.find(entry => entry.id === item.id);
    if (remove) next.trust.quantities = next.trust.quantities.filter(entry => entry.id !== quantity.id);
    else upsert(next.trust.quantities, { id: quantity?.id ?? makeId("number"), ...values });
    recordCorrection(item, next, correctionReason);
  });
}

function recordCorrection(before, after, reason) {
  if (before?.trust.lockedOn && !equalJSON(evidenceFacts(before), evidenceFacts(after))) {
    if (!reason) throw new Error(t("Enter a correction reason for the locked facts."));
    addCorrection(before, after, today(), reason);
  }
}

function renderOpportunities() {
  const heading = sectionHeader(t("Opportunities"), t("Investigate a role, review its evidence and track application materials."),
    button(t("Add opportunity"), () => editOpportunity(), "button primary"));
  if (!model.opportunities.length) return [heading, el("p", "muted", t("Add an advertised role or a public project lead to begin."))];
  const opportunity = model.opportunities.find(item => item.id === activeOpportunity) ?? model.opportunities[0];
  activeOpportunity = opportunity.id;
  const picker = el("select");
  picker.id = "opportunity";
  for (const item of model.opportunities) picker.add(new Option(`${item.title} · ${item.organization}`, item.id));
  picker.value = opportunity.id;
  picker.addEventListener("change", () => show("opportunities", picker.value, "research"));
  const label = el("label", "", t("Select opportunity"));
  label.htmlFor = picker.id;
  const navigation = el("nav", "tabs", Object.entries(tabs).map(([name, text]) => {
    const node = button(t(text), () => show("opportunities", opportunity.id, name), "");
    node.setAttribute("aria-pressed", String(name === activeTab));
    return node;
  }));
  navigation.setAttribute("aria-label", t("Opportunity sections"));
  const panels = { research: renderResearch, mapping: renderMapping, fit: renderFit, materials: renderMaterials, feedback: renderFeedback };
  return [heading, el("div", "op-picker", label, picker), record(opportunity.title,
    el("div", "tag-list", tag(t(statuses[opportunity.status]), "latent"), tag(t(opportunityKinds[opportunity.kind])),
      tag(t(sourceLanguages[opportunity.language]))),
    button(t("Edit opportunity"), () => editOpportunity(opportunity)),
    el("p", "", el("strong", "", opportunity.organization)),
    opportunity.summary ? el("p", "", opportunity.summary) : null), navigation, panels[activeTab](opportunity)];
}

function renderResearch(op) {
  const colors = { documented: "direct", hypothesis: "latent", unknown: "missing" };
  const reportLanguage = model.preferences.reportLanguage;
  return el("section", "view-section",
    el("div", "panel-toolbar", button(t("Add research note"), () => editResearch(op)),
      button(t("Preview analysis report ({language})", { language: languages[reportLanguage] }),
        () => openPreview(t("Opportunity analysis"), renderReport(model, op), `${op.id}-analysis-${reportLanguage}.md`,
          t("Review original source excerpts before sharing this report."))),
      el("span", "muted", t("Use dated sources and mark hypotheses explicitly."))),
    list(op.research.map(entry => record(entry.assertion,
      el("div", "tag-list", tag(t(researchAreas[entry.area])), tag(t(researchConfidence[entry.confidence]), colors[entry.confidence]),
        tag(t(sourceLanguages[entry.language]))),
      button(t("Edit research note"), () => editResearch(op, entry)),
      el("p", "", entry.source ? `${t("Source")} · ${entry.source}` : t("Source still unknown")), el("p", "metadata", dateLabel(entry.observedOn)),
      Object.entries(entry.translations).map(([locale, translation]) => el("div", "source-block",
        el("strong", "", `${languages[locale]} · ${reviewLabel(translation.review)}`), el("p", "", translation.assertion))))),
    t("No research notes yet. Record what you know about the role, team, funding or likely needs.")),
    renderHypotheses(op));
}

function labelled(label, value) {
  return value ? el("p", "", el("strong", "", t(label) + " · "), value) : null;
}

function linkedNotes(op, label, ids) {
  if (!ids.length) return null;
  const notes = op.research.filter(note => ids.includes(note.id));
  return el("details", "trust-details", el("summary", "", `${t(label)} · ${notes.length}`),
    notes.map(note => el("div", "source-block", el("strong", "", `${note.id} · ${t(researchConfidence[note.confidence])}`),
      el("p", "", note.assertion), el("small", "", [note.source, dateLabel(note.observedOn)].filter(Boolean).join(" · ")))));
}

function renderHypotheses(op) {
  return el("section", "decision-section", el("div", "panel-toolbar",
    el("h2", "", t("Opportunity hypotheses")), button(t("Add hypothesis"), () => editHypothesis(op))),
  el("p", "muted section-note", t("Keep interpretations separate from research notes and record what could change your mind.")),
  list(op.decision.hypotheses.map(entry => {
    const state = hypothesisState(op, entry);
    const conflict = entry.supportIds.length > 0 && entry.counterIds.length > 0;
    return record(entry.statement, el("div", "tag-list", tag(t(hypothesisConclusions[state] ?? "Sources disagree"), conflict ? "gap" : "pending"),
      conflict && state !== "conflict" ? tag(t("Sources disagree"), "gap") : null,
      tag(`${t("Confidence estimate")} · ${t(hypothesisConfidence[entry.confidence])}`)),
    button(t("Edit hypothesis"), () => editHypothesis(op, entry)),
    labelled("Unknown information", entry.unknowns), labelled("Next verification action", entry.nextAction),
    !entry.nextAction && !entry.reviewedOn ? el("p", "muted", t("Verification action needed.")) : null,
    entry.reviewedOn ? labelled("Source review rationale", `${entry.resolution} · ${dateLabel(entry.reviewedOn)}`) : null,
    linkedNotes(op, "Supporting notes", entry.supportIds), linkedNotes(op, "Contradictory notes", entry.counterIds));
  }), t("No hypotheses recorded.")));
}

function editHypothesis(op, entry) {
  const sourceFields = el("fieldset", "checklist", el("legend", "", t("Source positions")),
    op.research.length ? op.research.map(note => field("stance-" + note.id, `${note.assertion} · ${note.id}`,
      entry?.supportIds.includes(note.id) ? "support" : entry?.counterIds.includes(note.id) ? "counter" : "none",
      { choices: { none: "Unlinked", support: "Supports hypothesis", counter: "Contradicts hypothesis" } }))
      : el("p", "muted", t("Add dated research notes to link sources.")));
  openEditor(t(entry ? "Edit hypothesis" : "Add hypothesis"),
    t("A reviewed conclusion needs a documented source on its side and a rationale that addresses counterpoints."), [
      field("statement", t("Hypothesis statement"), entry?.statement, { type: "textarea" }),
      sourceFields,
      field("unknowns", t("Unknown information"), entry?.unknowns, { type: "textarea", required: false }),
      field("nextAction", t("Next verification action"), entry?.nextAction, { required: false }),
      field("confidence", t("Confidence estimate"), entry?.confidence ?? "unknown", { choices: hypothesisConfidence }),
      field("conclusion", t("Interpretation status"), entry?.conclusion ?? "open", { choices: hypothesisConclusions }),
      field("resolution", t("Source review rationale"), entry?.resolution, { type: "textarea", required: false }),
      check("reviewed", t("I reviewed the source positions and this conclusion")),
    ], (draft, values) => {
      const { statement, unknowns, nextAction, confidence, conclusion, resolution, reviewed } = values;
      const closed = conclusion !== "open";
      if (closed && !reviewed) throw new Error(t("Confirm your source review before recording a conclusion."));
      upsert(findOpportunity(draft, op.id).decision.hypotheses, {
        id: entry?.id ?? makeId("hypothesis"), statement, unknowns, nextAction, confidence, conclusion,
        resolution: closed ? resolution : "", reviewedOn: closed ? today() : null,
        supportIds: op.research.filter(note => values["stance-" + note.id] === "support").map(note => note.id),
        counterIds: op.research.filter(note => values["stance-" + note.id] === "counter").map(note => note.id),
      });
    });
}

function renderMapping(op) {
  const rows = mappingRows(model, op);
  const counts = coverage(rows);
  return el("section", "view-section", el("div", "panel-toolbar", button(t("Add requirement"), () => editRequirement(op)),
    el("span", "muted", op.kind === "lead" ? t("These are inferred requirements. Confirm them with a current advert.") : t("Preserve the original JD wording."))),
    el("div", "mapping-summary", tag(t("{covered} / {total} verified", counts), "direct"),
      tag(t("{pending} pending", counts), "pending"),
      tag(t(counts.gap === 1 ? "{gap} genuine gap" : "{gap} genuine gaps", counts), "gap"),
      tag(t("{missing} evidence missing", counts), "missing")),
    list(rows.map(row => {
      const { requirement, mapping } = row;
      return record(requirement.text,
        el("div", "tag-list", tag(t(matchLabels[row.kind]), row.kind), tag(t(priorities[requirement.priority])),
          row.state === "pending" ? tag(t("Pending review"), "pending") : null,
          row.state === "covered" ? tag(t("Verified for drafts"), "direct") : null),
        el("div", "record-actions", button(t("Edit requirement"), () => editRequirement(op, requirement), "text-button"),
          button(mapping ? t("Review mapping") : t("Map evidence"), () => editMapping(op, row))),
        mapping ? el("p", "", mapping.rationale) : null,
        mapping?.confirmation ? el("p", "", el("strong", "", t("Candidate confirmation") + " · "), mapping.confirmation) : null,
        row.linked.map(item => el("div", "source-block", el("strong", "", `${item.id} · ${item.title}`),
          el("p", "", item.claim), el("small", "", `${item.source} · ${reviewLabel(item.review)}`))),
        renderInterview(op, row));
    }), t("No requirements captured.")));
}

function interviewFor(op, requirementId) {
  return op.decision.interviews.find(item => item.requirementId === requirementId);
}

function renderInterview(op, row) {
  const interview = interviewFor(op, row.requirement.id);
  if (!interview && row.eligible) return null;
  const next = nextInterviewQuestion(interview);
  const stale = interview && interview.requirementText !== row.requirement.text;
  return el("details", "trust-details", el("summary", "", t("Capability interview")),
    el("p", "muted", t(stale ? "The requirement changed. Revisit the answers before using them." : interviewOpeners[row.kind])),
    interview && !stale && next ? labelled("Next interview question", t(next)) : null,
    interview?.evidenceId ? labelled("Staged evidence", interview.evidenceId) : null,
    el("div", "panel-toolbar",
      button(t(interview ? "Continue interview" : "Start interview"), () => editInterview(op, row, interview)),
      interview && !stale && !next && !interview.evidenceId
        ? button(t("Stage pending evidence"), () => stageInterview(op, row, interview)) : null));
}

function editInterview(op, row, interview) {
  const stale = interview && interview.requirementText !== row.requirement.text;
  openEditor(t("Capability interview"), row.requirement.text + " · " +
    t(stale ? "The requirement changed. Revisit the answers before using them." : interviewOpeners[row.kind]), [
    ...Object.entries(interviewQuestions).map(([key, prompt]) => field(key, t(prompt), interview?.[key],
      { type: key === "source" || key === "capability" ? "text" : "textarea", required: false })),
    stale ? check("revisited", t("I revisited these answers for the revised requirement")) : null,
  ].filter(Boolean), (draft, { revisited, ...answers }) => {
    if (stale && !revisited) throw new Error(t("Confirm the revised requirement before continuing."));
    upsert(findOpportunity(draft, op.id).decision.interviews, {
      requirementId: row.requirement.id, requirementText: row.requirement.text, ...answers, evidenceId: interview?.evidenceId ?? null,
    }, "requirementId");
  });
}

function stageInterview(op, row, interview) {
  openEditor(t("Stage pending evidence"), t("Check the wording against your answers. This creates a private evidence draft for separate verification."), [
    field("title", t("Evidence title"), interview.capability),
    field("claim", t("Candidate claim"), [interview.action, interview.result, interview.limits].join("\n\n"), { type: "textarea" }),
    field("language", t("Source language"), op.language === "zh-CN" ? "zh-CN" : "en", { choices: languages }),
    check("confirmed", t("I want to save this as pending evidence")),
  ], (draft, { confirmed, ...fields }) => {
    if (!confirmed) throw new Error(t("Confirm that you want to stage this evidence."));
    const target = findOpportunity(draft, op.id);
    stageInterviewEvidence(draft, target, interviewFor(target, row.requirement.id), { id: makeId("ev"), ...fields });
  });
}

function renderFit(op) {
  const rows = candidateFitRows(model, op);
  const employer = coverage(mappingRows(model, op));
  const summary = candidateFitSummary(rows);
  const colors = { meets: "direct", fails: "gap", unknown: "pending" };
  return el("section", "view-section",
    el("div", "panel-toolbar", el("h2", "", t("Candidate fit")), button(t("Add career priority"), () => editPriority())),
    el("p", "muted section-note", t("Priorities are shared across opportunities. Assess each role against your own threshold.")),
    el("div", "source-block", labelled("Employer requirements", t("{covered} / {total} verified", employer)),
      rows.length ? labelled("Candidate priorities", t("{evaluated} / {total} assessed", summary)) : null,
      el("p", "", rows.some(row => row.priority.level === "must")
        ? t("Hard constraints · {blocker} unmet · {unresolved} unresolved", summary)
        : t("No hard constraints recorded."))),
    list(rows.map(({ priority, assessment, outcome }) => record(priority.title,
      el("div", "tag-list", tag(t(priorityLevels[priority.level])), tag(t(fitOutcomes[outcome]), colors[outcome])),
      el("div", "record-actions", button(t("Edit priority"), () => editPriority(priority), "text-button"),
        button(t("Assess priority"), () => editFit(op, priority, assessment))),
      labelled("What would satisfy it?", priority.threshold),
      labelled(outcome === "unknown" ? "Notes to verify" : "Fit rationale", assessment?.rationale),
      labelled("Trade-off", assessment?.tradeOff), labelled("Next verification action", assessment?.nextAction),
      outcome === "unknown" && !assessment?.nextAction ? el("p", "muted", t("Verification action needed.")) : null,
      assessment?.reviewedOn ? labelled("Source checked on", dateLabel(assessment.reviewedOn)) : null,
      linkedNotes(op, "Sources", assessment?.researchIds ?? []))), t("No career priorities yet.")));
}

function editPriority(priority) {
  openEditor(t(priority ? "Edit priority" : "Add career priority"),
    t("Describe a condition you can check. Changing a priority reopens its assessments across opportunities."), [
      field("title", t("Career priority"), priority?.title),
      field("threshold", t("What would satisfy it?"), priority?.threshold, { type: "textarea" }),
      field("level", t("Importance"), priority?.level ?? "high", { choices: priorityLevels }),
    ], (draft, fields) => upsert(draft.priorities, { id: priority?.id ?? makeId("priority"), ...fields }));
}

function editFit(op, priority, assessment) {
  const choices = el("fieldset", "checklist", el("legend", "", t("Link research notes")),
    op.research.length ? op.research.map(note => check("fit-source", `${note.assertion} · ${note.id}`,
      assessment?.researchIds.includes(note.id), note.id)) : el("p", "muted", t("Add dated research notes to link sources.")));
  openEditor(t("Assess priority"), priority.title + " · " +
    t("Use Unknown when evidence is missing or conflicting. A fixed decision needs a documented source and your rationale."), [
      field("outcome", t("Candidate fit outcome"), assessment?.outcome ?? "unknown", { choices: fitOutcomes }),
      choices,
      field("rationale", t("Fit rationale"), assessment?.rationale, { type: "textarea", required: false }),
      field("tradeOff", t("Trade-off"), assessment?.tradeOff, { type: "textarea", required: false }),
      field("nextAction", t("Next verification action"), assessment?.nextAction, { required: false }),
      check("reviewed", t("I checked the source against my stated priority")),
    ], (draft, { outcome, rationale, tradeOff, nextAction, reviewed }, formData) => {
      if (outcome !== "unknown" && !reviewed) throw new Error(t("Confirm your source review before recording a conclusion."));
      upsert(findOpportunity(draft, op.id).decision.fit, {
        priorityId: priority.id, outcome, rationale, tradeOff, nextAction,
        researchIds: formData.getAll("fit-source"), reviewedOn: outcome === "unknown" ? null : today(),
      }, "priorityId");
    });
}

function renderMaterials(op) {
  const previous = view.querySelector(".material-toolbar");
  const choices = previous?.dataset.opportunity === op.id ? previous : null;
  const kindSelect = el("select");
  kindSelect.name = "materialKind";
  kindSelect.setAttribute("aria-label", t("Material type"));
  const prev = key => choices?.querySelector(`[name="${key}"]`)?.value;
  const documentField = field("documentLanguage", t("Document language"),
    prev("documentLanguage") ?? model.preferences.documentLanguage, { choices: languages });
  const marketField = field("market", t("Target market"), prev("market") ?? model.preferences.market, { choices: markets });
  const documentSelect = documentField.querySelector("select");
  const marketSelect = marketField.querySelector("select");
  const audienceField = field("audience", t("Draft audience"), prev("audience") ?? "internal", { choices: audiences });
  const audienceSelect = audienceField.querySelector("select");
  const includeAlternatives = check("useApproved", t("Use latest approved alternatives"),
    choices?.querySelector('[name="useApproved"]')?.checked);
  const relevant = new Set([...op.mappings.flatMap(mapping => mapping.evidenceIds),
    ...op.materials.flatMap(material => material.snapshot.claims.map(claim => claim.evidenceId))]);
  const omissionFields = model.evidence.filter(item => relevant.has(item.id)).map(item => ({
    id: item.id, field: field("omit-" + item.id, `${item.title} · ${item.id}`, prev("omit-" + item.id), { required: false }),
  }));
  const selections = el("details", "trust-details draft-selections", el("summary", "", t("Wording and deliberate omissions")),
    includeAlternatives, el("p", "muted", t("Leave the reason blank to keep the evidence. A reason omits the evidence and any requirement that needs it.")),
    omissionFields.map(entry => entry.field));
  selections.open = choices?.querySelector(".draft-selections")?.open ?? false;
  const releaseOptions = () => ({
    audience: audienceSelect.value, useApproved: includeAlternatives.querySelector("input").checked,
    omissions: omissionFields.map(entry => ({ evidenceId: entry.id, reason: entry.field.querySelector("input").value.trim() }))
      .filter(entry => entry.reason),
  });
  const note = el("p", "muted section-note");
  note.setAttribute("role", "status");
  const updateAvailability = () => {
    const kind = kindSelect.value || prev("materialKind") || "cv";
    kindSelect.replaceChildren(...Object.keys(materialKinds).map(key =>
      new Option(materialTitle(key, marketSelect.value, language), key)));
    kindSelect.value = kind;
    const rows = materialRows(model, op, documentSelect.value, releaseOptions());
    const missing = rows.filter(row => row.state === "translation").length;
    generate.disabled = !rows.some(row => row.eligible);
    const missingMessage = missing === 1 ? "{count} requirement needs verified wording in the document language or a source language label."
      : "{count} requirements need verified wording in the document language or a source language label.";
    const withheld = rows.filter(row => ["disclosure", "omitted", "wording"].includes(row.state)).length;
    note.textContent = withheld ? t("{count} requirements withheld by disclosure, selection or wording decisions.", { count: withheld })
      : missing ? t(missingMessage, { count: missing })
      : generate.disabled ? t("Verify at least one mapping and all of its linked evidence before drafting.")
        : t("Each version preserves its evidence and review notes at generation time.");
  };
  const generate = button(t("Create draft version"), async () => {
    if (saving) return;
    const id = makeId("material");
    const kind = kindSelect.value;
    const options = { language: documentSelect.value, market: marketSelect.value, ...releaseOptions() };
    generate.disabled = true;
    try {
      await save(draft => {
        const current = draft.opportunities.find(item => item.id === op.id);
        current.materials.push(createMaterial(draft, current, kind, id, today(), options));
      });
      const newest = model.opportunities.find(item => item.id === op.id).materials.find(item => item.id === id);
      openMaterial(newest);
    } catch (error) {
      message(error.message, true);
      generate.disabled = false;
    }
  }, "button primary");
  documentSelect.addEventListener("change", updateAvailability);
  marketSelect.addEventListener("change", updateAvailability);
  audienceSelect.addEventListener("change", updateAvailability);
  selections.addEventListener("input", updateAvailability);
  updateAvailability();
  const toolbar = el("div", "material-toolbar", el("div", "panel-toolbar draft-options", documentField, marketField, audienceField, kindSelect, generate), selections);
  toolbar.dataset.opportunity = op.id;
  return el("section", "view-section",
    toolbar, note,
    list([...op.materials].reverse().map(item => record(materialVersionTitle(item),
      el("div", "tag-list", tag(dateLabel(item.createdOn)), tag(languages[item.snapshot.language ?? "en"]), tag(t(audiences[item.snapshot.release?.audience ?? "internal"])),
        item.snapshot.market ? tag(t(markets[item.snapshot.market])) : null),
      el("div", "record-actions", button(t("Open version"), () => openMaterial(item)),
        button(t("Review changes and consistency"), () => openMaterialAudit(op, item)),
        item.snapshot.release && item.snapshot.release.audience !== "internal"
          ? button(t("Shareable copy"), () => openShareable(item)) : null),
      el("p", "", t("{claims} evidence links · {review} requirements for internal review", {
        claims: item.snapshot.claims.length, review: item.snapshot.reviewItems.length,
      })))),
    t("No saved material versions.")));
}

function renderFeedback(op) {
  return el("section", "view-section",
    el("div", "panel-toolbar", button(t("Log feedback"), () => editFeedback(op)),
      el("span", "muted", t("Record the observation and a concrete next action."))),
    list([...op.feedback].reverse().map(entry => record(entry.observation,
      el("div", "tag-list", tag(t(feedbackChannels[entry.channel])), tag(dateLabel(entry.date))),
      button(t("Edit feedback"), () => editFeedback(op, entry)),
      entry.nextStep ? el("p", "", el("strong", "", t("Next step") + " · "), entry.nextStep) : null)),
    t("No feedback logged for this opportunity.")));
}

function field(name, caption, value = "", { type = "text", required = true, choices } = {}) {
  let input;
  if (choices) {
    input = el("select");
    for (const [key, label] of Object.entries(choices)) input.add(new Option(t(label), key));
  } else if (type === "textarea") input = el("textarea");
  else {
    input = el("input");
    input.type = type;
  }
  input.name = name;
  if (value !== "") input.value = value;
  input.required = required;
  return el("label", "field", el("span", "", caption), input);
}

function check(name, label, checked = false, value = "yes") {
  const input = el("input");
  Object.assign(input, { type: "checkbox", name, value, checked });
  return el("label", "form-check", input, el("span", "", label));
}

function openEditor(title, hint, fields, update) {
  byId("editor-title").textContent = title;
  byId("editor-hint").textContent = hint;
  byId("editor-error").textContent = "";
  byId("form-fields").replaceChildren(...fields);
  submitEdit = update;
  editor.showModal();
}

function editProfile() {
  openEditor(t("Edit profile"), t("Use only the information you need in the workspace."), [
    field("name", t("Name"), model.profile.name, { required: false }),
    field("summary", t("Career focus"), model.profile.summary, { type: "textarea", required: false }),
  ], (draft, values) => { draft.profile = values; });
}

function reviewLabel(status) {
  return t(status === "verified" ? "Verified" : "Pending review");
}

function renderSettings() {
  const { sourceLanguage, reportLanguage, documentLanguage, market } = model.preferences;
  const labels = { sourceLanguage: "Default source language", reportLanguage: "Analysis report language",
    documentLanguage: "Document language", market: "Target market" };
  return [
    sectionHeader(t("Settings"), t("Choose how to label new sources and format outputs. The header controls the interface."),
      button(t("Edit language and market"), () => openEditor(t("Edit language and market"),
        t("These defaults can be used independently. Previously saved material versions keep their own settings."), [
          field("sourceLanguage", t(labels.sourceLanguage), sourceLanguage, { choices: sourceLanguages }),
          field("reportLanguage", t(labels.reportLanguage), reportLanguage, { choices: languages }),
          field("documentLanguage", t(labels.documentLanguage), documentLanguage, { choices: languages }),
          field("market", t(labels.market), market, { choices: markets }),
        ], (draft, values) => { draft.preferences = values; }), "button primary")),
    el("dl", "record settings-list", Object.entries(model.preferences).map(([key, value]) =>
      el("div", "", el("dt", "", t(labels[key])), el("dd", "", t((key === "market" ? markets : sourceLanguages)[value]))))),
  ];
}

function translationEditor(entry, fields) {
  const [locale, current] = Object.entries(entry?.translations ?? {})[0] ?? ["", {}];
  const languageField = field("translationLanguage", t("Translation language"), locale,
    { choices: { "": "No translation", ...languages }, required: false });
  const translationFields = el("div", "translation-fields", Object.entries(fields).map(([key, label]) =>
    field("translation-" + key, t(label), current[key], { type: key === "title" ? "text" : "textarea", required: false })),
    check("translationVerified", t("I checked the translation against the original"), current.review === "verified"));
  const select = languageField.querySelector("select");
  const sync = () => {
    translationFields.hidden = !select.value;
    for (const input of translationFields.querySelectorAll("input, textarea")) input.disabled = !select.value;
  };
  select.addEventListener("change", () => {
    for (const input of translationFields.querySelectorAll("input, textarea")) {
      if (input.type === "checkbox") input.checked = select.value === locale && current.review === "verified";
      else input.value = select.value === locale ? current[input.name.slice(12)] ?? "" : "";
    }
    sync();
  });
  sync();
  const details = el("details", "translation-editor", el("summary", "", t("Translation for reports or applications")),
    el("p", "muted", t("Review the same contribution, scope and numbers in both languages.")), languageField, translationFields);
  details.open = Boolean(locale);
  return details;
}

function extractTranslation(values) {
  const { translationLanguage, translationVerified, ...rest } = values;
  const translated = {};
  for (const key of Object.keys(rest).filter(key => key.startsWith("translation-"))) {
    translated[key.slice(12)] = rest[key];
    delete rest[key];
  }
  const translations = translationLanguage
    ? { [translationLanguage]: { ...translated, review: translationVerified ? "verified" : "pending" } } : {};
  return { ...rest, translations };
}

function editEvidence(item) {
  openEditor(item ? t("Edit evidence") : t("Add evidence"),
    t("Write a factual statement about your own contribution. Editing its claim, title or source resets it and the related mappings to pending review."), [
      field("title", t("Evidence title"), item?.title),
      field("claim", t("Candidate claim"), item?.claim, { type: "textarea" }),
      field("source", t("Source locator or excerpt"), item?.source),
      field("language", t("Source language"), item?.language ?? model.preferences.sourceLanguage, { choices: sourceLanguages }),
      field("skills", t("Skills, separated by commas"), item?.skills.join(", "), { required: false }),
      check("verified", t("I verified the claim against its source"), item?.review === "verified"),
      translationEditor(item, { title: "Translated evidence title", claim: "Translated claim" }),
      item?.trust.lockedOn ? field("correctionReason", t("Correction reason"), "", { required: false }) : null,
    ].filter(Boolean), (draft, values) => {
      const { skills, verified, correctionReason, ...evidence } = extractTranslation(values);
      const next = {
        id: item?.id ?? makeId("ev"), ...evidence,
        skills: skills.split(/[,，]/).map(skill => skill.trim()).filter(Boolean), review: verified ? "verified" : "pending",
        trust: item ? structuredClone(item.trust) : emptyTrust(),
      };
      recordCorrection(item, next, correctionReason);
      upsert(draft.evidence, next);
    });
}

function editOpportunity(op) {
  const id = op?.id ?? makeId("op");
  openEditor(op ? t("Edit opportunity") : t("Add opportunity"),
    t("An inferred lead records a possible need and keeps vacancy status unconfirmed."), [
      field("title", t("Role or opportunity"), op?.title), field("organization", "Organization", op?.organization),
      field("kind", t("Signal type"), op?.kind, { choices: opportunityKinds }),
      field("status", t("Application stage"), op?.status, { choices: statuses }),
      field("language", t("JD or lead language"), op?.language ?? model.preferences.sourceLanguage, { choices: sourceLanguages }),
      field("summary", t("JD excerpt or context"), op?.summary, { type: "textarea", required: false }),
    ], (draft, values) => {
      upsert(draft.opportunities, op ? { ...findOpportunity(draft, id), ...values } : newOpportunity(id, values));
      currentView = "opportunities";
      activeOpportunity = id;
      if (!op) activeTab = "research";
    });
}

function findOpportunity(draft, id) {
  return draft.opportunities.find(item => item.id === id);
}

function editResearch(op, entry) {
  openEditor(entry ? t("Edit research note") : t("Add research note"), t("Use a dated URL or a stable locator for documented facts and hypotheses."), [
    field("area", t("Research area"), entry?.area, { choices: researchAreas }),
    field("assertion", t("Finding or open question"), entry?.assertion, { type: "textarea" }),
    field("source", t("Source"), entry?.source, { required: false }),
    field("observedOn", t("Date checked"), entry?.observedOn ?? today(), { type: "date" }),
    field("confidence", t("Status of finding"), entry?.confidence, { choices: researchConfidence }),
    field("language", t("Source language"), entry?.language ?? op.language, { choices: sourceLanguages }),
    translationEditor(entry, { assertion: "Translated finding" }),
  ], (draft, values) => upsert(findOpportunity(draft, op.id).research,
    { id: entry?.id ?? makeId("src"), ...extractTranslation(values) }));
}

function editRequirement(op, requirement) {
  openEditor(requirement ? t("Edit requirement") : t("Add requirement"),
    t("A change to the requirement wording reopens its mapping for review."), [
      field("text", t("Requirement text"), requirement?.text, { type: "textarea" }),
      field("priority", t("Priority"), requirement?.priority ?? "unspecified", { choices: priorities }),
    ], (draft, values) => upsert(findOpportunity(draft, op.id).requirements, { id: requirement?.id ?? makeId("req"), ...values }));
}

function editMapping(op, row) {
  const existing = row.mapping;
  const staged = interviewFor(op, row.requirement.id)?.evidenceId;
  const suggest = Boolean(staged && (!existing || existing.kind === "missing"));
  const checklist = el("fieldset", "checklist", el("legend", "", t("Linked evidence")),
    model.evidence.length ? model.evidence.map(item => check("evidenceIds", `${item.title} · ${reviewLabel(item.review)}`,
      existing?.evidenceIds.includes(item.id) || (suggest && staged === item.id), item.id)) : el("p", "", t("Add items in the evidence library first.")));
  openEditor(t("Review mapping"), row.requirement.text + " · " + t("Confirm again when saving a verified mapping."), [
    field("kind", t("Match type"), suggest ? "latent" : row.kind, { choices: matchLabels }),
    checklist,
    field("rationale", t("Why it matches, or what remains unknown"), existing?.rationale, { type: "textarea" }),
    field("confirmation", t("Candidate confirmation and limits"), existing?.confirmation, { type: "textarea", required: false }),
    check("verified", t("I reviewed the evidence and confirm this mapping or genuine gap")),
  ], (draft, { kind, rationale, confirmation, verified }, formData) => {
    upsert(findOpportunity(draft, op.id).mappings, {
      requirementId: row.requirement.id, kind, rationale, confirmation: verified ? confirmation : "",
      evidenceIds: formData.getAll("evidenceIds"), review: verified ? "verified" : "pending",
    }, "requirementId");
  });
}

function editFeedback(op, entry) {
  openEditor(entry ? t("Edit feedback") : t("Log feedback"), t("Capture what was said or observed and the next action you want to test."), [
    field("channel", t("Source of feedback"), entry?.channel, { choices: feedbackChannels }),
    field("date", t("Date"), entry?.date ?? today(), { type: "date" }),
    field("observation", t("Observation"), entry?.observation, { type: "textarea" }),
    field("nextStep", t("Next step"), entry?.nextStep, { type: "textarea", required: false }),
  ], (draft, values) => upsert(findOpportunity(draft, op.id).feedback, { id: entry?.id ?? makeId("fb"), ...values }));
}

function openMaterial(material) {
  openPreview(materialVersionTitle(material), renderMaterial(material),
    `${material.kind}-v${material.version}-${material.snapshot.language ?? "en"}.md`,
    t("Internal copy. Includes original sources and review notes."));
}

const auditLabels = {
  added: "Added evidence", removed: "Unexpected omission", modified: "Changed claim", "language-variant": "Different document language",
  "intentional-omission": "Intentional omission", "policy-withheld": "Withheld by a review rule", "unknown-evidence": "Unknown evidence",
  "unverified-evidence": "Evidence needs verification", "disclosure-block": "Evidence withheld for this audience",
  "rejected-wording": "Rejected wording", "unapproved-wording": "Unapproved wording. Check scope and contribution.",
  "stale-evidence": "Evidence revision has changed", "unregistered-number": "Number needs a structured source",
  "cross-material-review": "Check conflicting versions or quantities across materials",
};

function openMaterialAudit(op, material) {
  const picker = byId("compare-baseline");
  const alternatives = op.materials.filter(item => item.id !== material.id).reverse();
  picker.replaceChildren(new Option(t("No baseline"), ""), ...alternatives.map(item => new Option(materialVersionTitle(item), item.id)));
  picker.value = alternatives.find(item => item.kind === material.kind && item.version < material.version)?.id ?? "";
  const format = findings => findings.length ? findings.flatMap(entry => [
    `- ${t(auditLabels[entry.code])} · ${entry.evidenceId}${entry.opportunityId ? ` · ${entry.opportunityId} / ${entry.materialId}` : ""}`,
    ...(entry.before ? [`  - ${t("Before")}: ${entry.before}`] : []), ...(entry.after ? [`  - ${t("After")}: ${entry.after}`] : []),
    ...(entry.reason ? [`  - ${t("Decision reason")}: ${entry.reason}`] : []),
  ]) : [t("No findings.")];
  const report = () => {
    const baseline = alternatives.find(item => item.id === picker.value);
    return [`# ${t("Review changes and consistency")}`, "", `## ${t("Current evidence audit")}`, "",
      ...format(auditMaterial(model, material)), "", `## ${t("Version comparison")}`, "",
      ...(baseline ? format(compareMaterials(baseline, material)) : [t("Choose a baseline to compare revisions.")]), "",
      `## ${t("Cross-material checks")}`, "", ...format(crossMaterialFindings(model, material)), ""].join("\n");
  };
  const filename = `${material.id}-audit.md`;
  openPreview(t("Review changes and consistency"), report(), filename, t("Internal copy. Includes original sources and review notes."));
  byId("preview-comparison").hidden = false;
  picker.onchange = () => updatePreviewText(report(), filename);
}

async function openShareable(material) {
  try {
    const latest = validateWorkspace((await request()).data);
    openPreview(t("Shareable copy"), renderShareableMaterial(latest, material), `${material.kind}-v${material.version}-share.md`,
      t("Read this copy before sharing. It contains the selected claim wording."));
  } catch (error) {
    message(error.message, true);
  }
}

function materialVersionTitle(material) {
  return `${materialTitle(material.kind, material.snapshot.market ?? "uk", language)} · v${material.version}`;
}

function openPreview(title, text, filename, hint) {
  byId("preview-title").textContent = title;
  byId("preview-hint").textContent = hint;
  byId("preview-comparison").hidden = true;
  updatePreviewText(text, filename);
  preview.showModal();
}

function updatePreviewText(text, filename) {
  byId("material-text").textContent = text;
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  byId("download-material").href = downloadUrl;
  byId("download-material").download = filename;
}

byId("views").addEventListener("click", event => {
  const item = event.target.closest("button");
  if (item?.dataset.view) show(item.dataset.view);
});
byId("reload").addEventListener("click", () => load(true));
byId("close-editor").addEventListener("click", () => editor.close());
byId("close-preview").addEventListener("click", () => preview.close());
editor.addEventListener("cancel", event => { if (saving) event.preventDefault(); });
preview.addEventListener("close", () => URL.revokeObjectURL(downloadUrl));
document.addEventListener("career-language-change", () => {
  refresh();
  if (notice) message(notice.text, notice.error);
});
editorForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (saving) return;
  byId("editor-error").textContent = "";
  const formData = new FormData(editorForm);
  const values = Object.fromEntries([...formData].map(([key, value]) => [key, value.trim()]));
  try {
    await save(draft => submitEdit(draft, values, formData));
    editor.close();
    view.querySelector(".view-heading .button")?.focus({ preventScroll: true });
  } catch (error) {
    byId("editor-error").textContent = localError(error.message);
  }
});
load();
