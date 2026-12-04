import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createMaterial, materialSubmission, prepareUpdate, renderMaterial, renderReport, renderShareableMaterial, validateWorkspace } from "../site/core.mjs";
import { emptyOperations, planActions, recordTransition, retrospectiveReuse, submissionCounts } from "../site/operations.mjs";
import { initializeWorkspace, readWorkspace } from "../tools/workspace-file.mjs";

const sample = () => validateWorkspace(JSON.parse(readFileSync(new URL("../site/case.json", import.meta.url), "utf8")));
const role = data => data.opportunities[0];
const lead = data => data.opportunities[1];
const date = "2026-09-15";
const transition = { id: "stage-advert", on: date, kind: "advertised", status: "preparing", source: "Synthetic advert", note: "" };
const rule = { kind: "statement", format: "text", maxWords: 1, maxChars: 1000, needsReferee: true,
  instructions: "Use the internal test form", source: "Synthetic recruitment instructions" };
const action = { id: "action-first", title: "Review an application", status: "open", priority: "high", dueOn: date,
  scheduledOn: date, startTime: "23:45", minutes: 45 };
const referee = { id: "contact-01", on: date, alias: "Synthetic referee", role: "referee", purpose: "Ask about a reference",
  resolved: "", question: "Confirm consent", source: "Private test locator", followupId: "", consent: "requested", consentSource: "" };

function update(current, edit) {
  const next = structuredClone(current);
  edit(next);
  return prepareUpdate(current, next);
}

function draft(workspace, id, kind, audience) {
  const op = role(workspace);
  op.materials.push(createMaterial(workspace, op, kind, id, date, { audience }));
}

test("O1 a lead becomes an advertised role and closes under one durable ID and dated sources", () => {
  const base = sample();
  const previousId = lead(base).id;
  assert.throws(() => update(base, data => { lead(data).status = "closed"; }), /dated transition/);
  const advertised = update(base, data => recordTransition(lead(data), transition));
  const closed = update(advertised, data => recordTransition(lead(data), {
    ...transition, id: "stage-closed", on: "2026-09-22", status: "closed", source: "Synthetic outcome notice",
  }));
  assert.equal(lead(closed).id, previousId);
  assert.deepEqual(lead(closed).operations.history.map(({ status, source }) => [status, source]),
    [["preparing", "Synthetic advert"], ["closed", "Synthetic outcome notice"]]);
  assert.deepEqual(lead(closed).mappings, lead(base).mappings);
  assert.throws(() => update(closed, data => { lead(data).operations.history[0].source = "Unsupported"; }), /append-only/);
  assert.throws(() => update(closed, data => { data.opportunities.pop(); }), /must be kept/);
});

test("O4 rules use exact share text, apply only to the targeted kind and preserve already-saved drafts", () => {
  const initial = sample();
  initial.evidence[0].trust.disclosure = "public";
  initial.evidence[1].trust.disclosure = "application";
  draft(initial, "statement-1", "statement", "application");
  draft(initial, "public-1", "statement", "public");
  draft(initial, "cv-1", "cv", "application");
  const [statement, publicVersion, cv] = role(initial).materials;
  const archive = renderMaterial(statement);
  const withRule = update(initial, data => role(data).operations.protocols.push(rule));
  const blocked = materialSubmission(withRule, statement);
  assert.equal(blocked.format, "text");
  assert.equal(blocked.check.wordsExceeded, true);
  assert.equal(blocked.check.refereePending, true);
  assert.deepEqual(submissionCounts(blocked.text, "en"), { words: blocked.check.words, characters: blocked.check.characters });
  assert.equal(submissionCounts("以证据为基础。", "zh-CN").characters, 7);
  assert.throws(() => renderShareableMaterial(withRule, statement), /protocol checks/);
  assert.match(renderShareableMaterial(withRule, cv), /^#/);
  assert.match(renderShareableMaterial(withRule, publicVersion), /^#/);
  assert.equal(renderMaterial(role(withRule).materials[0]), archive);
  const ready = update(withRule, data => {
    const op = role(data);
    op.operations.protocols[0].maxWords = blocked.check.words;
    op.operations.protocols[0].maxChars = blocked.check.characters;
    op.operations.contacts.push({ ...referee, consent: "granted", consentSource: "Private test permission" });
  });
  const shared = renderShareableMaterial(ready, statement);
  assert.equal(shared, blocked.text);
  assert.doesNotMatch(shared, /^#|Synthetic referee|Private test|ev-01|internal test form/m);
  const tightened = update(ready, data => { role(data).operations.protocols[0].maxChars--; });
  assert.equal(materialSubmission(tightened, statement).check.charactersExceeded, true);
  const withdrawn = update(ready, data => role(data).operations.contacts.push({
    ...referee, id: "contact-02", alias: "synthetic REFEREE", on: "2026-09-16", consent: "declined", consentSource: "Test withdrawal",
  }));
  assert.equal(materialSubmission(withdrawn, statement).check.refereePending, true);
});

test("O5 communication links an action without asserting consent or entering a shareable copy", () => {
  const data = update(sample(), data => {
    role(data).operations.actions.push(action);
    role(data).operations.contacts.push({ ...referee, followupId: action.id });
  });
  assert.equal(role(data).operations.contacts[0].consent, "requested");
  assert.throws(() => update(data, next => {
    role(next).operations.contacts[0].consent = "granted";
  }), /record the source/);
  assert.throws(() => update(data, next => { role(next).operations.actions.length = 0; }), /follow-up action/);
  const report = renderReport(data, role(data));
  assert.match(report, /1 open actions/);
  assert.doesNotMatch(report, /Synthetic referee|Private test locator/);
});

test("O7 assets reference immutable versions and public channels require public disclosure", () => {
  const data = sample();
  data.evidence[0].trust.disclosure = "public";
  draft(data, "internal-1", "cv", "internal");
  draft(data, "public-1", "cv", "public");
  const asset = { id: "asset-1", channel: "linkedin", title: "Fictional profile", locator: "Private test location", materialId: "internal-1" };
  assert.throws(() => update(data, next => role(next).operations.assets.push(asset)), /public channels/);
  const saved = update(data, next => role(next).operations.assets.push({ ...asset, materialId: "public-1" }));
  const [internal, publicVersion] = role(saved).materials;
  assert.equal(internal.snapshot.claims[0].evidenceId, publicVersion.snapshot.claims[0].evidenceId);
  assert.doesNotMatch(renderShareableMaterial(saved, publicVersion), /Private test location|Fictional profile/);
});

test("O8 overlaps use timed blocks across roles and midnight, including untimed and finished items safely", () => {
  const data = sample();
  role(data).operations.actions.push(action, { ...action, id: "action-finished", status: "done" });
  lead(data).operations.actions.push({ ...action, id: "action-overlap", dueOn: "", scheduledOn: "2026-09-16", startTime: "00:15" },
    { ...action, id: "action-adjacent", dueOn: "", scheduledOn: "2026-09-16", startTime: "01:00" },
    { ...action, id: "action-unknown", dueOn: "", startTime: "", minutes: null });
  const rows = planActions(validateWorkspace(data).opportunities);
  assert.deepEqual(rows.map(row => row.action.id), ["action-first", "action-unknown", "action-overlap", "action-adjacent"]);
  assert.deepEqual(rows[0].conflicts.map(row => row.action.id), ["action-overlap"]);
  assert.equal(rows[1].conflicts.length, 0);
  assert.equal(rows[3].conflicts.length, 0);
  assert.throws(() => update(data, next => { role(next).operations.actions[0].minutes = null; }), /timed block/);
});

test("O9 retrospective keeps absent measures unknown and computes evidence reuse from an explicit cohort", () => {
  const data = sample();
  draft(data, "draft-1", "cv", "internal");
  draft(data, "draft-2", "statement", "internal");
  const retro = { id: "retro-1", on: date, activeMinutes: null, reworkMinutes: null, reviewedFields: 0, repeatedFields: 0,
    openQuestions: null, materialIds: ["draft-1", "draft-2"], feedbackId: "", observation: "Observed synthetic result", nextChange: "Check sources first" };
  const saved = update(data, next => role(next).operations.retrospectives.push(retro));
  assert.deepEqual(retrospectiveReuse(role(saved), retro), { reused: 2, total: 2 });
  assert.equal(retrospectiveReuse(role(saved), { materialIds: ["draft-1"] }), undefined);
  assert.match(renderReport(saved, role(saved)), /Active minutes: Unknown/);
  assert.throws(() => update(data, next => role(next).operations.retrospectives.push({ ...retro, repeatedFields: 2 })), /cannot exceed/);
});

test("v4 retains legacy content, cannot overwrite v5 operations, and read-only CLI checks do not change the revision", t => {
  const data = sample();
  data.evidence[0].trust.disclosure = "application";
  draft(data, "legacy-v4", "statement", "application");
  const legacy = structuredClone(data);
  legacy.schemaVersion = 4;
  for (const op of legacy.opportunities) delete op.operations;
  const upgraded = validateWorkspace(legacy);
  assert.deepEqual(role(upgraded).operations, emptyOperations());
  assert.deepEqual(role(upgraded).materials, role(legacy).materials);
  const next = update(upgraded, data => {
    role(data).operations.actions.push(action);
    role(data).operations.protocols.push(rule);
  });
  assert.throws(() => prepareUpdate(next, legacy), /current version 5/);
  const parent = realpathSync(tmpdir());
  const dir = mkdtempSync(join(parent, "career-operations-test-"));
  t.after(() => {
    const resolved = realpathSync(dir);
    assert.equal(dirname(resolved), parent);
    rmSync(resolved, { recursive: true });
  });
  const path = join(dir, "workspace.json");
  initializeWorkspace(path, next);
  const revision = readWorkspace(path).revision;
  const cli = (command, ...args) => JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(new URL("../tools/career.mjs", import.meta.url)), command, "--data", path, ...args], { encoding: "utf8" }));
  assert.equal(cli("plan")[0].title, action.title);
  const review = cli("check-protocol", "--opportunity", role(data).id, "--material", "legacy-v4");
  assert.equal(review.format, "text");
  assert.equal(review.check.ready, false);
  assert.equal(readWorkspace(path).revision, revision);
});
