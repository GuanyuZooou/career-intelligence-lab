import { languages, sourceLanguages } from "./locale.mjs";
import { assert, choice, date, equalJSON, id, items, record, string } from "./validation.mjs";

export const disclosures = { private: "Private evidence", application: "Application use", public: "Public use" };
export const audiences = { internal: "Internal review", application: "Application", public: "Public" };
export const defaultRelease = { audience: "internal", omissions: [], useApproved: false };
const disclosureRank = { private: 0, application: 1, public: 2 };

export function emptyTrust() {
  return { disclosure: "private", factVersion: 1, lockedOn: null, quantities: [], corrections: [], wordings: [] };
}

const factFields = ["title", "claim", "source", "language", "skills", "quantities"];
export function evidenceFacts(item) {
  return structuredClone({
    title: item.title, claim: item.claim, source: item.source, language: item.language, skills: item.skills,
    quantities: item.trust.quantities,
  });
}

const decimal = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
function normalDecimal(value) {
  const [integer, fraction] = value.split(".");
  const trimmed = (fraction ?? "").replace(/0+$/, "");
  const sign = integer.startsWith("-") ? "-" : "";
  const whole = integer.replace(/^-?0+(?=\d)/, "").replace(/^-/, "");
  return (whole === "0" && !trimmed ? "" : sign) + whole + (trimmed ? "." + trimmed : "");
}

function numberTokens(text) {
  const matches = text.normalize("NFKC").match(/-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g) ?? [];
  return [...new Set(matches.map(value => normalDecimal(value.replaceAll(",", ""))))].sort();
}

function validateQuantities(quantities, ctx) {
  items(quantities, "id", ctx, (quantity, path) => {
    record(quantity, ["id", "value", "unit", "scope", "source", "method", "limits", "wording"], path);
    id(quantity.id, path);
    for (const key of ["value", "unit", "scope", "source", "method", "limits", "wording"]) string(quantity[key], path + "." + key);
    assert(quantity.value.length <= 80 && decimal.test(quantity.value), path + ".value", "use a plain decimal value");
    assert(numberTokens(quantity.wording).includes(normalDecimal(quantity.value)), path + ".wording",
      "approved quantitative wording must contain the recorded value");
  });
}

function validateFacts(facts, ctx) {
  record(facts, factFields, ctx);
  string(facts.title, ctx + ".title", true, 240);
  string(facts.claim, ctx + ".claim");
  string(facts.source, ctx + ".source");
  choice(facts.language, Object.keys(sourceLanguages), ctx + ".language");
  assert(Array.isArray(facts.skills), ctx + ".skills", "skills must be an array");
  facts.skills.forEach(skill => string(skill, ctx + ".skills", true, 120));
  validateQuantities(facts.quantities, ctx + ".quantities");
}

export function validateTrust(trust, ctx) {
  record(trust, ["disclosure", "factVersion", "lockedOn", "quantities", "corrections", "wordings"], ctx);
  choice(trust.disclosure, Object.keys(disclosures), ctx + ".disclosure");
  assert(Number.isSafeInteger(trust.factVersion) && trust.factVersion > 0, ctx, "invalid evidence revision");
  if (trust.lockedOn !== null) date(trust.lockedOn, ctx + ".lockedOn");
  validateQuantities(trust.quantities, ctx + ".quantities");
  assert(Array.isArray(trust.corrections), ctx, "expected a correction history");
  assert(trust.lockedOn || !trust.corrections.length, ctx, "corrections require a fact lock");
  let previous;
  for (const entry of trust.corrections) {
    record(entry, ["version", "on", "reason", "before", "after"], ctx);
    date(entry.on, ctx + ".correction.on");
    string(entry.reason, ctx + ".correction.reason");
    assert(Number.isSafeInteger(entry.version) && entry.version > 1, ctx, "invalid correction revision");
    validateFacts(entry.before, ctx + ".before");
    validateFacts(entry.after, ctx + ".after");
    assert(entry.on >= trust.lockedOn && !equalJSON(entry.before, entry.after), ctx, "invalid correction history");
    if (previous) assert(entry.version === previous.version + 1 && entry.on >= previous.on &&
      equalJSON(entry.before, previous.after), ctx, "invalid correction history");
    previous = entry;
  }
  // A proposal can carry one next correction before the server assigns its revision.
  if (previous) assert(previous.version === trust.factVersion || previous.version === trust.factVersion + 1,
    ctx, "invalid correction revision");
  items(trust.wordings, "id", ctx + ".wordings", (entry, path) => {
    record(entry, ["id", "version", "on", "language", "text", "decision", "reason"], path);
    id(entry.id, path);
    date(entry.on, path + ".on");
    choice(entry.language, Object.keys(languages), path + ".language");
    choice(entry.decision, ["approved", "rejected"], path + ".decision");
    string(entry.text, path + ".text");
    string(entry.reason, path + ".reason");
    assert(Number.isSafeInteger(entry.version) && entry.version > 0 && entry.version <= trust.factVersion,
      path, "invalid wording revision");
  });
}

function immutablePrefix(previous, next, ctx) {
  assert(next.length >= previous.length && previous.every((entry, index) => equalJSON(entry, next[index])),
    ctx, "evidence history is append-only");
}

export function addCorrection(before, after, on, reason) {
  after.trust.corrections.push({
    version: before.trust.factVersion + 1, on, reason, before: evidenceFacts(before), after: evidenceFacts(after),
  });
}

export function prepareEvidence(previous, proposed) {
  const next = proposed.trust;
  const ctx = proposed.id;
  if (!previous) {
    assert(next.factVersion === 1 && !next.lockedOn && !next.corrections.length && !next.wordings.length,
      ctx, "save new evidence before locking or recording wording decisions");
    assert(next.disclosure === "private", ctx, "verify the saved evidence before widening disclosure");
    return false;
  }
  const saved = previous.trust;
  const baseline = evidenceFacts(previous);
  const revised = evidenceFacts(proposed);
  const changed = !equalJSON(baseline, revised);
  assert(next.factVersion === saved.factVersion, ctx, "the workspace assigns evidence revisions");
  immutablePrefix(saved.corrections, next.corrections, ctx);
  immutablePrefix(saved.wordings, next.wordings, ctx);
  if (saved.lockedOn) {
    assert(next.lockedOn === saved.lockedOn, ctx, "a fact lock cannot be removed");
  } else if (next.lockedOn) {
    assert(!changed && previous.review === "verified" && proposed.review === "verified", ctx,
      "verify the saved evidence before locking it");
  }
  if (disclosureRank[next.disclosure] > disclosureRank[saved.disclosure]) {
    assert(!changed && previous.review === "verified" && proposed.review === "verified", ctx,
      "verify the saved evidence before widening disclosure");
  }
  const corrections = next.corrections.slice(saved.corrections.length);
  if (changed && saved.lockedOn) {
    const entry = corrections[0];
    assert(corrections.length === 1 && entry.version === saved.factVersion + 1 &&
      equalJSON(entry.before, baseline) && equalJSON(entry.after, revised), ctx,
      "locked facts require an explicit correction with matching before and after values");
  } else assert(!corrections.length, ctx, "a correction requires a change to locked facts");
  const decisions = next.wordings.slice(saved.wordings.length);
  assert(decisions.every(entry => !changed && entry.version === saved.factVersion && entry.on >= (saved.wordings.at(-1)?.on ?? "")),
    ctx, "record wording decisions against the saved evidence revision");
  assert(decisions.every(entry => entry.decision !== "approved" || (previous.review === "verified" && proposed.review === "verified")),
    ctx, "verify the saved evidence before approving wording");
  if (changed) {
    next.factVersion++;
    next.disclosure = "private";
  }
  return changed;
}

export function mayDisclose(item, audience) {
  return audience === "internal" || item.trust.disclosure === "public" ||
    (audience === "application" && item.trust.disclosure === "application");
}

function normalWording(text) {
  return text.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function wordingDecision(item, language, text) {
  const wording = normalWording(text);
  return item.trust.wordings.findLast(entry => entry.language === language && normalWording(entry.text) === wording);
}

export function approvedAlternative(item, language) {
  return item.trust.wordings.findLast(entry => entry.language === language && entry.decision === "approved" &&
    entry.version === item.trust.factVersion && wordingDecision(item, language, entry.text) === entry)?.text;
}

export function validateOmissions(omissions, ctx) {
  items(omissions, "evidenceId", ctx, (entry, path) => {
    record(entry, ["evidenceId", "reason"], path);
    id(entry.evidenceId, path);
    string(entry.reason, path + ".reason");
  });
}

export function validateRelease(release, ctx) {
  record(release, ["audience", "omissions", "useApproved"], ctx);
  choice(release.audience, Object.keys(audiences), ctx + ".audience");
  validateOmissions(release.omissions, ctx + ".omissions");
  assert(typeof release.useApproved === "boolean", ctx, "expected a wording preference");
}

function uniqueClaims(claims) {
  return new Map(claims.map(claim => [claim.evidenceId, claim]));
}

export function compareMaterials(baseline, candidate) {
  const before = uniqueClaims(baseline.snapshot.claims);
  const after = uniqueClaims(candidate.snapshot.claims);
  const omitted = new Map((candidate.snapshot.release?.omissions ?? []).map(entry => [entry.evidenceId, entry.reason]));
  const blocked = new Set((candidate.snapshot.reviewItems ?? []).filter(entry =>
    ["disclosure", "translation", "wording"].includes(entry.state)).map(entry => entry.requirementId));
  const changes = [];
  const sameLanguage = (baseline.snapshot.language ?? "en") === (candidate.snapshot.language ?? "en");
  for (const [evidenceId, a] of before) {
    const b = after.get(evidenceId);
    if (!b) {
      const intentional = omitted.has(evidenceId);
      const withheld = baseline.snapshot.claims.filter(claim => claim.evidenceId === evidenceId)
        .every(claim => blocked.has(claim.requirementId));
      changes.push({ code: intentional ? "intentional-omission" : withheld ? "policy-withheld" : "removed",
        evidenceId, before: a.text, ...(intentional ? { reason: omitted.get(evidenceId) } : {}) });
    } else if (a.text !== b.text || (a.evidenceRevision !== undefined && b.evidenceRevision !== undefined &&
      a.evidenceRevision !== b.evidenceRevision) || ((a.sourceText ?? a.text) !== (b.sourceText ?? b.text) && sameLanguage)) {
      changes.push({ code: sameLanguage ? "modified" : "language-variant", evidenceId, before: a.text, after: b.text });
    }
  }
  for (const [evidenceId, b] of after) {
    if (!before.has(evidenceId)) changes.push({ code: "added", evidenceId, after: b.text });
  }
  return changes;
}

export function auditClaim(item, language, audience, claim, baselineNumbers = true) {
  if (!item) return ["unknown-evidence"];
  const codes = [];
  if (item.review !== "verified") codes.push("unverified-evidence");
  if (!mayDisclose(item, audience)) codes.push("disclosure-block");
  const decision = wordingDecision(item, language, claim.text);
  const translation = item.translations[language];
  const original = item.language === language ? item.claim : translation?.review === "verified" ? translation.claim : undefined;
  const currentApproval = decision?.decision === "approved" && decision.version === item.trust.factVersion;
  if (decision?.decision === "rejected") codes.push("rejected-wording");
  else if (!currentApproval && (original === undefined || normalWording(original) !== normalWording(claim.text))) {
    codes.push("unapproved-wording");
  }
  if (claim.evidenceRevision !== undefined && claim.evidenceRevision !== item.trust.factVersion) codes.push("stale-evidence");
  const authorisedNumbers = new Set(item.trust.quantities.map(quantity => normalDecimal(quantity.value)));
  if (baselineNumbers && numberTokens(claim.text).some(value => !authorisedNumbers.has(value))) codes.push("unregistered-number");
  return codes;
}

export function auditMaterial(workspace, material) {
  const { claims, release, language = "en" } = material.snapshot;
  const evidence = new Map(workspace.evidence.map(item => [item.id, item]));
  const findings = new Map();
  for (const claim of claims) {
    for (const code of auditClaim(evidence.get(claim.evidenceId), language, release?.audience ?? "internal", claim)) {
      findings.set(claim.evidenceId + "/" + code, { code, evidenceId: claim.evidenceId });
    }
  }
  return [...findings.values()];
}

export function auditProposal(workspace, proposal, baseline) {
  record(proposal, ["language", "audience", "claims", "omissions"], "proposal");
  choice(proposal.language, Object.keys(languages), "proposal.language");
  choice(proposal.audience, Object.keys(audiences), "proposal.audience");
  validateOmissions(proposal.omissions, "proposal.omissions");
  items(proposal.claims, "evidenceId", "proposal.claims", (claim, ctx) => {
    record(claim, ["evidenceId", "text"], ctx);
    id(claim.evidenceId, ctx);
    string(claim.text, ctx + ".text");
  });
  assert(proposal.claims.length, "proposal", "provide at least one draft claim");
  const included = uniqueClaims(proposal.claims);
  for (const omission of proposal.omissions) {
    assert(!included.has(omission.evidenceId) && (!baseline || baseline.snapshot.claims.some(claim => claim.evidenceId === omission.evidenceId)),
      "proposal.omissions", "an omission must name excluded evidence from the baseline");
  }
  const candidate = { snapshot: { claims: proposal.claims, language: proposal.language, release: { audience: proposal.audience, omissions: proposal.omissions } } };
  return { findings: auditMaterial(workspace, candidate), changes: baseline ? compareMaterials(baseline, candidate) : [] };
}

export function crossMaterialFindings(workspace, reference) {
  const findings = [];
  const baseline = uniqueClaims(reference.snapshot.claims);
  const language = reference.snapshot.language ?? "en";
  const referenceIssues = new Set(auditMaterial(workspace, reference).map(entry => entry.evidenceId));
  for (const opportunity of workspace.opportunities) {
    const latest = new Map();
    for (const material of opportunity.materials.filter(item => (item.snapshot.language ?? "en") === language)) {
      latest.set(`${material.kind}/${material.snapshot.market ?? "uk"}/${material.snapshot.release?.audience ?? "internal"}`, material);
    }
    for (const material of latest.values()) {
      if (material.id === reference.id) continue;
      const otherIssues = new Set(auditMaterial(workspace, material).map(entry => entry.evidenceId));
      for (const [evidenceId, claim] of uniqueClaims(material.snapshot.claims)) {
        const prior = baseline.get(evidenceId);
        if (!prior) continue;
        const versionConflict = prior.evidenceRevision !== undefined && claim.evidenceRevision !== undefined &&
          prior.evidenceRevision !== claim.evidenceRevision;
        const wordingConflict = normalWording(prior.text) !== normalWording(claim.text) &&
          (referenceIssues.has(evidenceId) || otherIssues.has(evidenceId) ||
            !equalJSON(numberTokens(prior.text), numberTokens(claim.text)));
        if (versionConflict || wordingConflict) {
          findings.push({ code: "cross-material-review", evidenceId, opportunityId: opportunity.id, materialId: material.id,
            before: prior.text, after: claim.text });
        }
      }
    }
  }
  return findings;
}
