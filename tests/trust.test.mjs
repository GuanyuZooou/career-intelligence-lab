import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createMaterial, materialRows, prepareUpdate, renderMaterial, renderShareableMaterial, validateWorkspace } from "../site/core.mjs";
import { addCorrection, auditMaterial, auditProposal, compareMaterials, crossMaterialFindings, emptyTrust } from "../site/trust.mjs";
import { commitWorkspace, initializeWorkspace, readWorkspace } from "../tools/workspace-file.mjs";

const day = "2026-08-12";
const fixture = () => JSON.parse(readFileSync(new URL("../site/case.json", import.meta.url), "utf8"));
const sample = () => validateWorkspace(fixture());
const role = data => data.opportunities[0];
const change = (data, update) => {
  const next = structuredClone(data);
  update(next);
  return prepareUpdate(data, next);
};
const material = (data, id = "m-1", kind = "cv", options = {}) => createMaterial(data, role(data), kind, id, day, options);
const saveDraft = (data, id, kind = "cv", options = {}) => change(data, draft => role(draft).materials.push(material(draft, id, kind, options)));

const quantity = {
  id: "number-1", value: "3", unit: "conditions", scope: "Independent boundary conditions, excluding repeat runs",
  source: "Synthetic bench notebook, table A", method: "Counted unique condition identifiers",
  limits: "Laboratory comparison only", wording: "Compared predictions under 3 independent boundary conditions.",
};

function numericEvidence(data) {
  let result = change(data, next => {
    next.evidence[0].claim = quantity.wording;
    next.evidence[0].trust.quantities.push(quantity);
  });
  result = verify(result);
  return result;
}

function verify(data) {
  return change(data, next => {
    next.evidence[0].review = "verified";
    role(next).mappings[0].review = "verified";
    role(next).mappings[0].confirmation = "Synthetic scope checked against the notebook.";
  });
}

function lock(data) {
  return change(data, next => { next.evidence[0].trust.lockedOn = day; });
}

function decide(data, id, decision, text, language = "en") {
  return change(data, next => {
    const { trust } = next.evidence[0];
    trust.wordings.push({ id, version: trust.factVersion, on: day, language, text, decision, reason: "Synthetic wording review." });
  });
}

function temporary(t) {
  const parent = realpathSync(tmpdir());
  const directory = mkdtempSync(join(parent, "career-trust-test-"));
  t.after(() => {
    const resolved = realpathSync(directory);
    assert.equal(dirname(resolved), parent);
    rmSync(resolved, { recursive: true });
  });
  return directory;
}

test("E1 quantitative evidence requires value, unit, scope, provenance, method, limits and approved wording", () => {
  const valid = numericEvidence(sample());
  assert.deepEqual(valid.evidence[0].trust.quantities, [quantity]);
  for (const key of ["scope", "source", "method", "limits", "unit"]) {
    const broken = structuredClone(valid);
    broken.evidence[0].trust.quantities[0][key] = "";
    assert.throws(() => validateWorkspace(broken), new RegExp(key));
  }
  assert.throws(() => change(valid, next => { next.evidence[0].trust.quantities[0].value = "3–9"; }), /plain decimal/);
  assert.throws(() => change(valid, next => { next.evidence[0].trust.quantities[0].wording = "20 repeat files"; }), /recorded value/);
  assert.deepEqual(auditMaterial(valid, material(valid)), []);
});

test("E2 a locked fact requires a traceable correction and reopens both evidence and mapping review", () => {
  const locked = lock(numericEvidence(sample()));
  const revised = structuredClone(locked);
  revised.evidence[0].trust.quantities[0].scope = "Distinct conditions after checking run identities";
  assert.throws(() => prepareUpdate(locked, revised), /explicit correction/);
  assert.throws(() => change(locked, next => { next.evidence[0].trust.lockedOn = null; }), /cannot be removed/);
  addCorrection(locked.evidence[0], revised.evidence[0], day, "Corrected the synthetic counting boundary.");
  const corrected = prepareUpdate(locked, revised);
  const { trust } = corrected.evidence[0];
  assert.equal(trust.factVersion, locked.evidence[0].trust.factVersion + 1);
  assert.equal(trust.corrections[0].before.quantities[0].scope, quantity.scope);
  assert.notEqual(trust.corrections[0].after.quantities[0].scope, quantity.scope);
  assert.equal(corrected.evidence[0].review, "pending");
  assert.equal(corrected.evidence[0].translations["zh-CN"].review, "pending");
  assert.equal(role(corrected).mappings[0].review, "pending");
  assert.throws(() => change(corrected, next => { next.evidence[0].trust.corrections[0].reason = "Replaced."; }), /append-only/);
  assert.throws(() => change(corrected, next => {
    next.evidence.shift();
    role(next).mappings.shift();
  }), /must be kept/);
});

test("E3 wording decisions survive correction, rejected wording stays blocked, and old approval expires", () => {
  const original = sample();
  const approved = "Compared model predictions against laboratory observations.";
  const rejected = "Led the delivery of the production system.";
  let data = decide(lock(original), "w-1", "approved", approved);
  data = decide(data, "w-2", "rejected", rejected);
  assert.equal(material(data, "m-1", "cv", { useApproved: true }).snapshot.claims[0].text, approved);
  const next = structuredClone(data);
  next.evidence[0].source = "Synthetic corrected locator";
  addCorrection(data.evidence[0], next.evidence[0], day, "Corrected synthetic source location.");
  data = verify(prepareUpdate(data, next));
  const baseline = material(data);
  const report = auditProposal(data, { language: "en", audience: "internal",
    claims: [{ evidenceId: "ev-01", text: approved }], omissions: [] }, baseline);
  assert.ok(report.findings.some(entry => entry.code === "unapproved-wording"));
  const denied = auditProposal(data, { language: "en", audience: "internal",
    claims: [{ evidenceId: "ev-01", text: rejected }], omissions: [] });
  assert.deepEqual(denied.findings.map(item => item.code), ["rejected-wording"]);
  assert.notEqual(material(data, "m-2", "cv", { useApproved: true }).snapshot.claims[0].text, approved);
  assert.throws(() => change(data, next => { next.evidence[0].trust.wordings.pop(); }), /append-only/);
});

test("E4 a structured external proposal flags added numbers, altered scope, unknown IDs and omitted evidence", () => {
  const data = numericEvidence(sample());
  const baseline = material(data);
  const audit = auditProposal(data, { language: "en", audience: "internal", omissions: [],
    claims: [{ evidenceId: "ev-01", text: "Led 12 commercial projects." },
      { evidenceId: "ev-04", text: data.evidence[3].claim }, { evidenceId: "ev-fictional", text: "A synthetic unsupported claim." }] }, baseline);
  assert.deepEqual(audit.findings.map(item => item.code), ["unapproved-wording", "unregistered-number", "unknown-evidence"]);
  assert.deepEqual(audit.changes.map(item => item.code), ["modified", "removed", "added", "added"]);
  assert.equal(auditProposal(data, { language: "en", audience: "internal", omissions: [],
    claims: [{ evidenceId: "ev-01", text: "Delivered 3 independent commercial projects." }] }).findings[0].code, "unapproved-wording");
});

test("E5 deliberate omissions are distinguished, saved snapshots survive corrections, and stale cross-material versions are flagged", () => {
  let data = saveDraft(lock(numericEvidence(sample())), "first");
  const original = renderMaterial(role(data).materials[0]);
  data = saveDraft(data, "omitted", "cv", { omissions: [{ evidenceId: "ev-02", reason: "Keep the synthetic example to one section." }] });
  const [baseline, omitted] = role(data).materials;
  assert.deepEqual(compareMaterials(baseline, omitted).map(item => item.code), ["intentional-omission"]);
  assert.equal(compareMaterials(baseline, omitted)[0].reason, "Keep the synthetic example to one section.");
  const revised = structuredClone(data);
  revised.evidence[0].claim = "Validated predictions against synthetic measurements.";
  addCorrection(data.evidence[0], revised.evidence[0], day, "Removed overbroad wording.");
  data = saveDraft(verify(prepareUpdate(data, revised)), "new-statement", "statement");
  assert.equal(renderMaterial(role(data).materials[0]), original);
  assert.ok(auditMaterial(data, baseline).some(item => item.code === "stale-evidence"));
  assert.ok(crossMaterialFindings(data, role(data).materials.at(-1))
    .some(item => item.evidenceId === "ev-01" && item.materialId === "omitted"));
});

test("E6 audience controls omit private evidence and never export internal source fields; revocation is rechecked", () => {
  let data = numericEvidence(sample());
  assert.throws(() => change(data, next => {
    next.evidence[0].review = "pending";
    next.evidence[0].trust.disclosure = "public";
  }), /before widening disclosure/);
  data = change(data, next => {
    next.evidence[0].trust.disclosure = "public";
    next.evidence[1].trust.disclosure = "application";
  });
  const publicDraft = material(data, "public-version", "portfolio", { audience: "public" });
  const workplace = material(data, "application-version", "cv", { audience: "application" });
  assert.deepEqual(publicDraft.snapshot.claims.map(claim => claim.evidenceId), ["ev-01"]);
  assert.deepEqual(workplace.snapshot.claims.map(claim => claim.evidenceId), ["ev-01", "ev-02"]);
  assert.equal(compareMaterials(workplace, publicDraft)[0].code, "policy-withheld");
  assert.equal(materialRows(data, role(data), "en", publicDraft.snapshot.release)[1].state, "disclosure");
  const publicText = renderShareableMaterial(data, publicDraft);
  for (const privateValue of [data.profile.name, role(data).title, role(data).organization, data.evidence[0].source, quantity.source, "ev-01", "Internal review"]) {
    assert.ok(!publicText.includes(privateValue));
  }
  assert.match(publicText, /3 independent boundary conditions/);
  assert.match(renderShareableMaterial(data, workplace), /Northstar Materials/);
  assert.throws(() => renderShareableMaterial(data, material(data)), /before sharing/);
  const narrowed = change(data, next => { next.evidence[0].trust.disclosure = "application"; });
  assert.throws(() => renderShareableMaterial(narrowed, publicDraft), /resolve the current evidence audit/);
  const revised = verify(change(data, next => { next.evidence[0].claim = "Revised synthetic modelling scope."; }));
  assert.equal(revised.evidence[0].trust.disclosure, "private");
  assert.throws(() => renderShareableMaterial(revised, publicDraft), /resolve the current evidence audit/);
  assert.doesNotThrow(() => renderMaterial(publicDraft));
});

test("E7 prior v2 workspace and material text survive the first revision-matched v5 save", t => {
  const v2 = fixture();
  const legacy = material(sample());
  delete legacy.snapshot.release;
  for (const claim of legacy.snapshot.claims) delete claim.evidenceRevision;
  role(v2).materials.push(legacy);
  const file = join(temporary(t), "legacy.json");
  writeFileSync(file, JSON.stringify(v2));
  const original = readWorkspace(file);
  assert.equal(original.data.schemaVersion, 5);
  assert.deepEqual(original.data.evidence[0].trust, emptyTrust());
  assert.equal(JSON.parse(readFileSync(file)).schemaVersion, 2);
  const saved = commitWorkspace(file, original.data, original.revision);
  assert.equal(JSON.parse(readFileSync(file)).schemaVersion, 5);
  assert.deepEqual(role(saved.data).materials[0], legacy);
  assert.equal(renderMaterial(role(saved.data).materials[0]), renderMaterial(legacy));
  assert.throws(() => renderShareableMaterial(saved.data, legacy), /before sharing/);
});

test("E8 CLI reviews a private proposal without saving it and guards shareable exports", t => {
  const data = saveDraft(change(sample(), next => { next.evidence[0].trust.disclosure = "public"; }),
    "share", "cv", { audience: "public" });
  const dir = temporary(t);
  const target = join(dir, "workspace.json");
  const proposal = join(dir, "proposal.json");
  initializeWorkspace(target, data);
  writeFileSync(proposal, JSON.stringify({ language: "en", audience: "public", omissions: [],
    claims: [{ evidenceId: "ev-01", text: "Delivered 100 industrial applications." }] }));
  const cli = (...args) => execFileSync(process.execPath, [fileURLToPath(new URL("../tools/career.mjs", import.meta.url)),
    ...args, "--data", target, "--opportunity", role(data).id], { encoding: "utf8", stdio: "pipe" });
  const revision = readWorkspace(target).revision;
  assert.match(cli("review-material", "--from", proposal, "--against", "share"), /unregistered-number/);
  assert.match(cli("export-material", "--material", "share", "--share"), /Built a thermal transport model/);
  assert.equal(readWorkspace(target).revision, revision);
});
