import { languages, markets, sourceLanguages, translate } from "./locale.mjs";
import { emptyDecision, prepareDecisions, renderDecisionSections, validateDecision, validateInterviewStaging, validatePriorities } from "./decisions.mjs";
import { checkProtocol, currentProtocol, emptyOperations, hasOperations, preserveHistory, renderOperationsSummary,
  validateOperations } from "./operations.mjs";
import { assert, choice, date, equalJSON, id, items, record, string } from "./validation.mjs";
import { approvedAlternative, auditMaterial, defaultRelease, emptyTrust, evidenceFacts, mayDisclose, prepareEvidence,
  validateRelease, validateTrust, wordingDecision } from "./trust.mjs";

export const matchLabels = {
  direct: "Direct Match",
  transferable: "Transferable Match",
  latent: "Latent Match",
  gap: "Genuine Gap",
  missing: "Evidence Missing",
};
export const statuses = {
  discovered: "Discovered", researching: "Researching", preparing: "Preparing",
  applied: "Applied", interview: "Interview", offer: "Offer", closed: "Closed",
};
export const materialKinds = {
  cv: "CV bullets", statement: "Supporting statement",
  portfolio: "Portfolio outline", interview: "Interview prep",
};
export const researchAreas = {
  role: "Role", organization: "Organization", team: "Team", funding: "Funding",
  business: "Business model", needs: "Potential needs",
};
export const feedbackChannels = {
  adviser: "Career adviser", industry: "Industry conversation", interview: "Interview", outcome: "Application outcome",
};

export const defaultPreferences = {
  sourceLanguage: "en", reportLanguage: "en", documentLanguage: "en", market: "uk",
};

export function emptyWorkspace(mode = "private") {
  return { schemaVersion: 5, mode, preferences: { ...defaultPreferences },
    profile: { name: "", summary: "" }, evidence: [], opportunities: [], priorities: [] };
}

export function newOpportunity(id, fields) {
  return {
    id, language: "en", ...fields, requirements: [], mappings: [], research: [], materials: [], feedback: [], decision: emptyDecision(),
    operations: emptyOperations(),
  };
}

export function validateWorkspace(data, { proposal = false } = {}) {
  if (data?.schemaVersion === 1) return validateWorkspace(upgradeWorkspace(data), { proposal });
  if (data?.schemaVersion === 2) {
    record(data, ["schemaVersion", "mode", "preferences", "profile", "evidence", "opportunities"], "workspace");
    const upgraded = structuredClone(data);
    upgraded.schemaVersion = 3;
    assert(Array.isArray(upgraded.evidence), "evidence", "expected an array");
    for (const item of upgraded.evidence) {
      record(item, ["id", "title", "claim", "source", "skills", "review", "language", "translations"], "evidence");
      item.trust = emptyTrust();
    }
    return validateWorkspace(upgraded, { proposal });
  }
  if (data?.schemaVersion === 3) {
    record(data, ["schemaVersion", "mode", "preferences", "profile", "evidence", "opportunities"], "workspace");
    const upgraded = structuredClone(data);
    upgraded.schemaVersion = 4;
    upgraded.priorities = [];
    assert(Array.isArray(upgraded.opportunities), "opportunities", "expected an array");
    for (const op of upgraded.opportunities) {
      assert(op && !Object.hasOwn(op, "decision"), "opportunities", "expected version 3 opportunity");
      op.decision = emptyDecision();
    }
    return validateWorkspace(upgraded, { proposal });
  }
  if (data?.schemaVersion === 4) {
    const upgraded = structuredClone(data);
    upgraded.schemaVersion = 5;
    assert(Array.isArray(upgraded.opportunities), "opportunities", "expected an array");
    for (const op of upgraded.opportunities) {
      assert(op && !Object.hasOwn(op, "operations"), "opportunities", "expected version 4 opportunity");
      op.operations = emptyOperations();
    }
    return validateWorkspace(upgraded, { proposal });
  }
  record(data, ["schemaVersion", "mode", "preferences", "profile", "evidence", "opportunities", "priorities"], "workspace");
  assert(data.schemaVersion === 5, "schemaVersion", "unsupported version");
  choice(data.mode, ["private", "synthetic"], "mode");
  record(data.preferences, Object.keys(defaultPreferences), "preferences");
  choice(data.preferences.sourceLanguage, Object.keys(sourceLanguages), "preferences.sourceLanguage");
  choice(data.preferences.reportLanguage, Object.keys(languages), "preferences.reportLanguage");
  choice(data.preferences.documentLanguage, Object.keys(languages), "preferences.documentLanguage");
  choice(data.preferences.market, Object.keys(markets), "preferences.market");
  record(data.profile, ["name", "summary"], "profile");
  string(data.profile.name, "profile.name", false, 160);
  string(data.profile.summary, "profile.summary", false);
  items(data.evidence, "id", "evidence", (value, ctx) => {
    record(value, ["id", "title", "claim", "source", "skills", "review", "language", "translations", "trust"], ctx);
    id(value.id, ctx);
    string(value.title, ctx + ".title", true, 240);
    string(value.claim, ctx + ".claim");
    string(value.source, ctx + ".source");
    assert(Array.isArray(value.skills), ctx, "skills must be an array");
    value.skills.forEach(skill => string(skill, ctx + ".skills", true, 120));
    choice(value.review, ["pending", "verified"], ctx);
    choice(value.language, Object.keys(sourceLanguages), ctx + ".language");
    validateTranslations(value, ["title", "claim"], ctx);
    validateTrust(value.trust, ctx + ".trust");
    const lastCorrection = value.trust.corrections.at(-1);
    if (lastCorrection) assert(equalJSON(lastCorrection.after, evidenceFacts(value)), ctx, "current facts must match the last correction");
  });
  const evidence = new Map(data.evidence.map(item => [item.id, item]));
  validatePriorities(data.priorities, "priorities");
  items(data.opportunities, "id", "opportunities", (op, ctx) => {
    validateOpportunity(op, evidence, ctx);
    validateDecision(op, data.priorities, evidence, ctx + ".decision", proposal);
    validateOperations(op, Object.keys(statuses), Object.keys(materialKinds), ctx + ".operations");
  });
  return data;
}

function upgradeWorkspace(data) {
  record(data, ["schemaVersion", "mode", "profile", "evidence", "opportunities"], "workspace");
  const upgraded = structuredClone(data);
  const language = "und";
  upgraded.schemaVersion = 2;
  upgraded.preferences = { ...defaultPreferences, sourceLanguage: language };
  for (const entry of upgraded.evidence) Object.assign(entry, { language, translations: {} });
  for (const op of upgraded.opportunities) {
    op.language = language;
    for (const note of op.research) Object.assign(note, { language, translations: {} });
  }
  return upgraded;
}

function validateTranslations(entry, textFields, ctx) {
  const { translations } = entry;
  const path = ctx + ".translations";
  assert(translations && typeof translations === "object" && !Array.isArray(translations), path, "expected an object");
  assert(entry.language !== "und" || !Object.keys(translations).length, path, "label the source language before adding a translation");
  for (const [language, translation] of Object.entries(translations)) {
    choice(language, Object.keys(languages), path);
    assert(entry.language !== language, path, "translation language must differ from the source");
    record(translation, [...textFields, "review"], path);
    for (const field of textFields) string(translation[field], path + "." + field);
    choice(translation.review, ["pending", "verified"], path);
  }
}

function validateOpportunity(op, evidence, ctx) {
  record(op, ["id", "title", "organization", "kind", "status", "summary", "requirements",
    "mappings", "research", "materials", "feedback", "language", "decision", "operations"], ctx);
  id(op.id, ctx);
  string(op.title, ctx + ".title", true, 240);
  string(op.organization, ctx + ".organization", true, 240);
  string(op.summary, ctx + ".summary", false);
  choice(op.kind, ["advertised", "lead"], ctx);
  choice(op.status, Object.keys(statuses), ctx);
  choice(op.language, Object.keys(sourceLanguages), ctx + ".language");
  items(op.requirements, "id", ctx + ".requirements", (req, path) => {
    record(req, ["id", "text", "priority"], path);
    id(req.id, path);
    string(req.text, path + ".text");
    choice(req.priority, ["essential", "desirable", "unspecified"], path);
  });
  const requirementIds = new Set(op.requirements.map(req => req.id));
  items(op.mappings, "requirementId", ctx + ".mappings", (mapping, path) => {
    validateMapping(mapping, requirementIds, evidence, path);
  });
  items(op.research, "id", ctx + ".research", (entry, path) => {
    record(entry, ["id", "area", "assertion", "source", "observedOn", "confidence", "language", "translations"], path);
    id(entry.id, path);
    choice(entry.area, Object.keys(researchAreas), path);
    choice(entry.confidence, ["documented", "hypothesis", "unknown"], path);
    string(entry.assertion, path + ".assertion");
    string(entry.source, path + ".source", entry.confidence !== "unknown");
    date(entry.observedOn, path + ".observedOn");
    choice(entry.language, Object.keys(sourceLanguages), path + ".language");
    validateTranslations(entry, ["assertion"], path);
  });
  items(op.feedback, "id", ctx + ".feedback", (entry, path) => {
    record(entry, ["id", "channel", "date", "observation", "nextStep"], path);
    id(entry.id, path);
    date(entry.date, path);
    choice(entry.channel, Object.keys(feedbackChannels), path);
    string(entry.observation, path + ".observation");
    string(entry.nextStep, path + ".nextStep", false);
  });
  const versions = new Map();
  items(op.materials, "id", ctx + ".materials", (entry, path) => {
    validateMaterial(entry, path);
    const next = (versions.get(entry.kind) ?? 0) + 1;
    assert(entry.version === next, path, `expected version ${next} for ${entry.kind}`);
    versions.set(entry.kind, next);
  });
}

function validateMapping(mapping, requirementIds, evidence, ctx) {
  record(mapping, ["requirementId", "kind", "evidenceIds", "rationale", "review", "confirmation"], ctx);
  assert(requirementIds.has(mapping.requirementId), ctx, "unknown requirement");
  choice(mapping.kind, Object.keys(matchLabels), ctx);
  choice(mapping.review, ["pending", "verified"], ctx);
  string(mapping.rationale, ctx + ".rationale");
  string(mapping.confirmation, ctx + ".confirmation", mapping.review === "verified");
  assert(Array.isArray(mapping.evidenceIds), ctx, "evidenceIds must be an array");
  const linked = ["direct", "transferable", "latent"].includes(mapping.kind);
  assert(linked === (mapping.evidenceIds.length > 0), ctx, linked ? "link at least one evidence item" : "clear all evidence links");
  assert(new Set(mapping.evidenceIds).size === mapping.evidenceIds.length, ctx, "duplicate evidence reference");
  mapping.evidenceIds.forEach(value => assert(evidence.has(value), ctx, `unknown evidence ${value}`));
  if (mapping.kind === "gap") assert(mapping.review === "verified", ctx, "a genuine gap requires user confirmation");
  if (mapping.kind === "missing") assert(mapping.review === "pending", ctx, "evidence missing cannot be verified");
}

function validateMaterial(entry, ctx) {
  record(entry, ["id", "kind", "version", "createdOn", "snapshot"], ctx);
  id(entry.id, ctx);
  choice(entry.kind, Object.keys(materialKinds), ctx);
  assert(Number.isInteger(entry.version) && entry.version > 0, ctx, "invalid version");
  date(entry.createdOn, ctx);
  const localized = Object.hasOwn(entry.snapshot ?? {}, "language");
  const released = Object.hasOwn(entry.snapshot ?? {}, "release");
  const base = ["mode", "candidate", "role", "organization", "claims", "reviewItems"];
  const fields = localized ? [...base, "language", "market", "roleLanguage"] : base;
  record(entry.snapshot, released ? [...fields, "release"] : fields, ctx);
  if (released) {
    assert(localized, ctx, "release metadata requires a document language");
    validateRelease(entry.snapshot.release, ctx + ".release");
  }
  const { mode, candidate, role, organization, claims, reviewItems } = entry.snapshot;
  if (localized) {
    choice(entry.snapshot.language, Object.keys(languages), ctx + ".language");
    choice(entry.snapshot.market, Object.keys(markets), ctx + ".market");
    choice(entry.snapshot.roleLanguage, Object.keys(sourceLanguages), ctx + ".roleLanguage");
  }
  choice(mode, ["private", "synthetic"], ctx);
  string(candidate, ctx + ".candidate", false, 160);
  string(role, ctx + ".role", true, 240);
  string(organization, ctx + ".organization", true, 240);
  assert(Array.isArray(claims) && claims.length > 0 && Array.isArray(reviewItems), ctx, "invalid snapshot lists");
  const claimKeys = new Set();
  const evidenceVariants = new Map();
  for (const claim of claims) {
    const baseClaim = ["requirementId", "requirement", "kind", "evidenceId", "title", "text", "source"];
    const claimFields = localized ? [...baseClaim, "sourceLanguage", "sourceText"] : baseClaim;
    record(claim, released ? [...claimFields, "evidenceRevision"] : claimFields, ctx);
    choice(claim.kind, ["direct", "transferable", "latent"], ctx);
    id(claim.requirementId, ctx);
    id(claim.evidenceId, ctx);
    const key = `${claim.requirementId}/${claim.evidenceId}`;
    assert(!claimKeys.has(key), ctx, "duplicate claim reference");
    claimKeys.add(key);
    for (const field of ["requirement", "title", "text", "source"]) string(claim[field], ctx + "." + field);
    if (localized) {
      choice(claim.sourceLanguage, Object.keys(languages), ctx + ".sourceLanguage");
      string(claim.sourceText, ctx + ".sourceText");
    }
    if (released) {
      assert(Number.isSafeInteger(claim.evidenceRevision) && claim.evidenceRevision > 0, ctx, "invalid evidence revision");
      const version = [claim.title, claim.text, claim.source, claim.sourceLanguage, claim.sourceText, claim.evidenceRevision];
      const previous = evidenceVariants.get(claim.evidenceId);
      assert(!previous || equalJSON(previous, version), ctx, "one material must use one evidence version per ID");
      evidenceVariants.set(claim.evidenceId, version);
    }
  }
  items(reviewItems, "requirementId", ctx + ".reviewItems", (item, path) => {
    record(item, ["requirementId", "requirement", "state"], path);
    id(item.requirementId, path);
    string(item.requirement, path + ".requirement");
    const states = localized ? ["pending", "gap", "missing", "translation"] : ["pending", "gap", "missing"];
    choice(item.state, released ? [...states, "disclosure", "omitted", "wording"] : states, path);
  });
}

export function mappingRows(workspace, opportunity) {
  const mappings = new Map(opportunity.mappings.map(mapping => [mapping.requirementId, mapping]));
  const evidence = new Map(workspace.evidence.map(item => [item.id, item]));
  return opportunity.requirements.map(requirement => {
    const mapping = mappings.get(requirement.id);
    const linked = (mapping?.evidenceIds ?? []).map(key => evidence.get(key));
    const kind = mapping?.kind ?? "missing";
    const eligible = linked.length > 0 && mapping.review === "verified" && linked.every(item => item?.review === "verified");
    const state = eligible ? "covered" : linked.length > 0 ? "pending" : kind;
    return { requirement, mapping, kind, linked, eligible, state };
  });
}

export function coverage(rows) {
  const counts = { covered: 0, pending: 0, gap: 0, missing: 0, total: rows.length };
  for (const row of rows) counts[row.state]++;
  return counts;
}

function evidenceWording(item, language, useApproved) {
  if (item.language === "und") return undefined;
  const initial = item.language === language ? item : item.translations[language];
  const alternative = useApproved ? approvedAlternative(item, language) : undefined;
  if (alternative) return { title: initial?.review === "verified" ? initial.title : item.title, claim: alternative };
  return initial?.review === "verified" ? initial : undefined;
}

export function materialRows(workspace, opportunity, language, release = defaultRelease) {
  const omitted = new Set(release.omissions.map(entry => entry.evidenceId));
  return mappingRows(workspace, opportunity).map(row => {
    if (!row.eligible) return row;
    if (row.linked.some(item => !mayDisclose(item, release.audience))) return { ...row, state: "disclosure", eligible: false };
    if (row.linked.some(item => omitted.has(item.id))) return { ...row, state: "omitted", eligible: false };
    const wording = row.linked.map(item => evidenceWording(item, language, release.useApproved));
    if (!wording.every(Boolean)) return { ...row, state: "translation", eligible: false };
    if (row.linked.some((item, index) => wordingDecision(item, language, wording[index].claim)?.decision === "rejected")) {
      return { ...row, state: "wording", eligible: false };
    }
    return { ...row, wording };
  });
}

export function createMaterial(workspace, opportunity, kind, materialId, createdOn, {
  language = workspace.preferences.documentLanguage, market = workspace.preferences.market,
  audience = defaultRelease.audience, omissions = [], useApproved = false,
} = {}) {
  choice(language, Object.keys(languages), "materials.language");
  choice(market, Object.keys(markets), "materials.market");
  const release = structuredClone({ audience, omissions, useApproved });
  validateRelease(release, "materials.release");
  const relevant = new Set([...opportunity.mappings.flatMap(mapping => mapping.evidenceIds),
    ...opportunity.materials.flatMap(material => material.snapshot.claims.map(claim => claim.evidenceId))]);
  for (const omission of omissions) assert(relevant.has(omission.evidenceId), "materials", "an omission must name evidence linked to this opportunity");
  const rows = materialRows(workspace, opportunity, language, release);
  const claims = rows.filter(row => row.eligible).flatMap(row => row.linked.map((item, index) => ({
    requirementId: row.requirement.id, requirement: row.requirement.text, kind: row.kind,
    evidenceId: item.id, title: row.wording[index].title, text: row.wording[index].claim, source: item.source,
    sourceLanguage: item.language, sourceText: item.claim, evidenceRevision: item.trust.factVersion,
  })));
  assert(claims.length > 0, "materials", "verify at least one mapping and its linked evidence in the document language first");
  const material = {
    id: materialId, kind, createdOn, version: opportunity.materials.filter(item => item.kind === kind).length + 1,
    snapshot: {
      mode: workspace.mode, candidate: workspace.profile.name, role: opportunity.title, organization: opportunity.organization,
      language, market, roleLanguage: opportunity.language, release,
      claims, reviewItems: rows.filter(row => !row.eligible).map(row => ({
        requirementId: row.requirement.id, requirement: row.requirement.text, state: row.state,
      })),
    },
  };
  validateMaterial(material, "materials");
  return material;
}

export function renderMaterial(material) {
  if (material.snapshot.language) return renderLocalizedMaterial(material);
  const { mode, candidate, role, organization, claims, reviewItems } = material.snapshot;
  const withCandidate = candidate ? ` for ${candidate}` : "";
  const lines = [`# ${materialKinds[material.kind]}${withCandidate}`, "", `${role} · ${organization}`, "",
    mode === "synthetic" ? "Synthetic example · Review draft" : "Review draft", ""];
  if (material.kind === "cv") {
    const unique = new Map(claims.map(claim => [claim.evidenceId, claim]));
    for (const claim of unique.values()) lines.push(`- ${claim.text} [${claim.evidenceId}]`);
  } else {
    for (const claim of claims) {
      if (material.kind === "statement") lines.push(`## ${claim.requirement}`, "", `${claim.text} [${claim.evidenceId}]`, "");
      if (material.kind === "portfolio") lines.push(`## ${claim.title}`, "", claim.text, "", `Related requirement: ${claim.requirement}`, `Evidence: [${claim.evidenceId}]`, "");
      if (material.kind === "interview") lines.push(`## Discuss: ${claim.requirement}`, "", `Example: ${claim.text} [${claim.evidenceId}]`, "Prepare to explain your personal contribution, results and limits.", "");
    }
  }
  lines.push("", "## Evidence ledger", "");
  for (const claim of claims) {
    lines.push(`- ${claim.requirementId} / ${claim.evidenceId} · ${matchLabels[claim.kind]} · ${claim.source}`);
  }
  appendReview(lines, reviewItems, message => message);
  return lines.join("\n") + "\n";
}

export function renderShareableMaterial(workspace, material) {
  const submission = materialSubmission(workspace, material);
  assert(!submission.check || submission.check.ready, "materials", "resolve application protocol checks before sharing");
  return submission.text;
}

export function materialSubmission(workspace, material) {
  const { release, claims, language, market, role, organization, candidate, mode } = material.snapshot;
  assert(release && release.audience !== "internal", "materials", "create an application or public draft before sharing");
  assert(auditMaterial(workspace, material).length === 0, "materials", "resolve the current evidence audit before sharing");
  const t = message => translate(language, message);
  const owners = workspace.opportunities.filter(op => op.materials.some(version => version.id === material.id && equalJSON(version, material)));
  assert(owners.length < 2, "materials", "the saved material belongs to more than one opportunity");
  const [op] = owners;
  assert(release.audience !== "application" || op || !workspace.opportunities.some(other =>
    other.operations.protocols.some(rule => rule.kind === material.kind)),
  "materials", "save the application draft before checking its opportunity rules");
  const rule = currentProtocol(op, material);
  const plain = rule?.format === "text";
  const format = (level, value) => plain ? value : `${"#".repeat(level)} ${value}`;
  const literal = value => {
    const line = value.replace(/[\r\n\t]+/g, " ");
    return plain ? line : line.replace(/[\\`*_[\]<>!&|#~]/g, char => "\\" + char);
  };
  const heading = materialTitle(material.kind, market, language);
  const lines = [format(1, heading), ""];
  if (mode === "synthetic") lines.push(t("Synthetic example · Review draft"), "");
  if (release.audience === "application") {
    if (candidate) lines.push(literal(candidate), "");
    lines.push(literal(role) + " · " + literal(organization), "");
  }
  const display = material.kind === "cv" || release.audience === "public"
    ? [...new Map(claims.map(claim => [claim.evidenceId, claim])).values()] : claims;
  const marketHeading = marketHeadings[market][material.kind];
  if (marketHeading) lines.push(format(2, t(marketHeading)), "");
  for (const claim of display) {
    if (material.kind !== "cv" && release.audience === "application") lines.push(format(3, t("Verified experience")), "");
    lines.push(`- ${literal(claim.text)}`);
  }
  const text = lines.join("\n") + "\n";
  return { text, format: plain ? "text" : "markdown", check: rule && checkProtocol(op, rule, text, language) };
}

const marketHeadings = {
  uk: { cv: "Relevant experience", statement: "Person specification and evidence" },
  us: { cv: "Selected accomplishments", statement: "Contribution to the role" },
  cn: { cv: "Selected project experience and outcomes", statement: "Role fit and project contributions" },
};

export function materialTitle(kind, market, language) {
  const terms = market === "us" ? { cv: "Résumé bullets", statement: "Cover letter outline" } :
    market === "cn" ? { statement: "Application statement" } : {};
  return translate(language, terms[kind] ?? materialKinds[kind]);
}

function renderLocalizedMaterial(material) {
  const { language, market, roleLanguage, mode, candidate, role, organization, claims, reviewItems } = material.snapshot;
  const t = (message, values) => translate(language, message, values);
  const heading = materialTitle(material.kind, market, language);
  const lines = [`# ${candidate ? t("{title} for {candidate}", { title: heading, candidate }) : heading}`, "",
    `${role} · ${organization}`, "", t(mode === "synthetic" ? "Synthetic example · Review draft" : "Review draft"), ""];
  const marketHeading = marketHeadings[market][material.kind];
  if (marketHeading) lines.push(`## ${t(marketHeading)}`, "");
  if (material.kind === "cv") {
    for (const claim of new Map(claims.map(claim => [claim.evidenceId, claim])).values()) {
      if (market === "cn") lines.push(`### ${claim.title}`);
      lines.push(`- ${claim.text} [${claim.evidenceId}]`);
    }
  } else {
    for (const claim of claims) {
      const requirement = roleLanguage === language ? claim.requirement : `${t("Requirement")} ${claim.requirementId}`;
      const title = material.kind === "statement" && market === "uk" ? requirement : claim.title;
      lines.push(`### ${title}`, "", `${claim.text} [${claim.evidenceId}]`);
      if (material.kind === "portfolio") lines.push(t("Related requirement: {requirement}", { requirement }));
      if (material.kind === "interview") lines.push(t("Prepare to explain your personal contribution, results and limits."));
      lines.push("");
    }
  }
  lines.push("", `## ${t("Evidence ledger")}`, "");
  for (const claim of claims) {
    lines.push(`- ${claim.requirementId} / ${claim.evidenceId} · ${t(matchLabels[claim.kind])} · ${claim.source}`);
    if (roleLanguage !== language) lines.push(`  - ${t("Original requirement")}: ${claim.requirement}`);
    if (claim.sourceLanguage !== language) lines.push(`  - ${t("Original evidence")}: ${claim.sourceText}`);
  }
  appendReview(lines, reviewItems, t);
  return lines.join("\n") + "\n";
}

function appendReview(lines, items, t) {
  if (!items.length) return;
  lines.push("", `## ${t("Internal review · coverage gaps")}`, "");
  const labels = { pending: "Needs review", gap: matchLabels.gap, missing: matchLabels.missing,
    translation: "Verified wording needed in the document language", disclosure: "Evidence withheld for this audience",
    omitted: "Evidence intentionally omitted", wording: "Rejected wording needs replacement" };
  for (const item of items) lines.push(`- ${t(labels[item.state])} · ${item.requirement}`);
}

export function renderReport(workspace, opportunity, language = workspace.preferences.reportLanguage) {
  choice(language, Object.keys(languages), "report.language");
  const t = (message, values) => translate(language, message, values);
  const rows = mappingRows(workspace, opportunity);
  const counts = coverage(rows);
  const lines = [`# ${t("Opportunity analysis")}`, "", `${opportunity.title} · ${opportunity.organization}`,
    t(opportunity.kind === "advertised" ? "Advertised role" : "Inferred lead, vacancy unconfirmed"), "",
    t("{covered} of {total} requirements backed by verified evidence", counts), "",
    `## ${t("Research findings")}`, ""];
  if (!opportunity.research.length) lines.push(t("No research notes yet."));
  for (const note of opportunity.research) {
    const verified = note.translations[language]?.review === "verified";
    const wording = note.language === language ? note.assertion : verified ? note.translations[language].assertion : undefined;
    lines.push(`- **${t(researchAreas[note.area])} · ${t(researchConfidence[note.confidence])}** · ${note.observedOn}`);
    if (wording) lines.push(`  - ${wording}`);
    if (note.language !== language) lines.push(`  - ${t("Original finding")}: ${note.assertion}`);
    if (note.source) lines.push(`  - ${t("Source")}: ${note.source}`);
  }
  const reviewLabels = { covered: "Verified for drafts", pending: "Pending review", gap: "Gap confirmed by candidate", missing: "Evidence needed" };
  lines.push("", `## ${t("JD–Evidence Mapping")}`, "");
  for (const row of rows) {
    lines.push(`- ${row.requirement.id} · ${t(matchLabels[row.kind])} · ${t(reviewLabels[row.state])}`,
      `  - ${t(opportunity.language === language ? "Requirement" : "Original requirement")}: ${row.requirement.text}`);
    if (row.linked.length) lines.push(`  - ${t("Evidence IDs")}: ${row.linked.map(item => item.id).join(", ")}`);
    if (row.mapping) lines.push(`  - ${t("Recorded mapping rationale")}: ${row.mapping.rationale}`);
  }
  lines.push(...renderDecisionSections(workspace, opportunity, language));
  lines.push(...renderOperationsSummary(opportunity, language));
  return lines.join("\n") + "\n";
}

export const researchConfidence = { documented: "Documented", hypothesis: "Hypothesis", unknown: "Unknown" };

export function prepareUpdate(current, next) {
  current = validateWorkspace(current);
  const hasDecisions = current.priorities.length || current.opportunities.some(op =>
    Object.values(op.decision).some(entries => entries.length));
  assert(!hasDecisions || [4, 5].includes(next?.schemaVersion), "workspace", "read the current workspace before updating decision records");
  assert(!current.opportunities.some(hasOperations) || next?.schemaVersion === 5,
    "workspace", "read the current version 5 workspace before updating operational records");
  next = validateWorkspace(next, { proposal: true });
  assert(current.mode === next.mode, "workspace", "workspace mode is fixed");
  const previousEvidence = new Map(current.evidence.map(item => [item.id, item]));
  const retained = new Set(next.evidence.map(item => item.id));
  for (const item of current.evidence) {
    assert(retained.has(item.id) || (!item.trust.lockedOn && !item.trust.wordings.length), item.id,
      "evidence with a lock or wording history must be kept");
  }
  const previous = new Map(current.opportunities.map(item => [item.id, item]));
  const projected = structuredClone(next);
  validateInterviewStaging(projected, current);
  const revisedEvidence = new Set();
  for (const item of projected.evidence) {
    if (prepareEvidence(previousEvidence.get(item.id), item)) {
      revisedEvidence.add(item.id);
      item.review = "pending";
      for (const translation of Object.values(item.translations)) translation.review = "pending";
    } else resetTranslationReview(item, previousEvidence.get(item.id), ["title", "claim", "source", "language"], ["title", "claim"]);
  }
  for (const op of projected.opportunities) {
    const before = previous.get(op.id);
    preserveHistory(op, before);
    prepareDecisions(projected, op, current, before);
    const previousResearch = new Map((before?.research ?? []).map(item => [item.id, item]));
    for (const note of op.research) {
      resetTranslationReview(note, previousResearch.get(note.id), ["assertion", "source", "language"], ["assertion"]);
    }
    const previousRequirements = new Map((before?.requirements ?? []).map(item => [item.id, item]));
    for (const mapping of op.mappings) {
      const requirement = op.requirements.find(item => item.id === mapping.requirementId);
      const oldRequirement = previousRequirements.get(requirement.id);
      const changedRequirement = oldRequirement && oldRequirement.text !== requirement.text;
      if (changedRequirement && mapping.kind === "gap") {
        mapping.kind = "missing";
        mapping.rationale = "Requirement changed. Reassess the previously confirmed gap.";
      }
      if (changedRequirement || mapping.evidenceIds.some(item => revisedEvidence.has(item))) {
        mapping.review = "pending";
        mapping.confirmation = "";
      }
    }
    const saved = before?.materials ?? [];
    assert(op.materials.length >= saved.length, op.id, "saved material versions are immutable");
    for (const [index, item] of saved.entries()) {
      assert(equalJSON(item, op.materials[index]), op.id, "saved material versions are immutable");
    }
    const additions = op.materials.splice(saved.length);
    for (const item of additions) {
      const expected = createMaterial(projected, op, item.kind, item.id, item.createdOn, {
        language: item.snapshot.language, market: item.snapshot.market, ...item.snapshot.release,
      });
      assert(equalJSON(item, expected), op.id, "new material must match the current verified evidence");
      op.materials.push(expected);
    }
    previous.delete(op.id);
  }
  assert([...previous.values()].every(item => !item.materials.length && !hasOperations(item)), "workspace",
    "opportunities with saved material versions or operational records must be kept; use Closed status");
  return validateWorkspace(projected);
}

function resetTranslationReview(entry, previous, sourceFields, translationFields) {
  if (!previous) return;
  for (const [language, translation] of Object.entries(entry.translations)) {
    const before = previous.translations[language];
    if (sourceFields.some(field => entry[field] !== previous[field]) ||
        (before && translationFields.some(field => before[field] !== translation[field]))) {
      translation.review = "pending";
    }
  }
}
