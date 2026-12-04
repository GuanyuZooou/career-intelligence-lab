import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { coverage, createMaterial, mappingRows, prepareUpdate, renderReport, renderShareableMaterial, validateWorkspace } from "../site/core.mjs";
import { candidateFitRows, candidateFitSummary, emptyDecision, hypothesisState,
  nextInterviewQuestion, stageInterviewEvidence } from "../site/decisions.mjs";
import { commitWorkspace, readWorkspace } from "../tools/workspace-file.mjs";

const day = "2026-09-10";
const sample = () => validateWorkspace(JSON.parse(readFileSync(new URL("../site/case.json", import.meta.url))));
const role = data => data.opportunities[0];
const update = (current, edit) => {
  const next = structuredClone(current);
  edit(next);
  return prepareUpdate(current, next);
};
const source = {
  id: "src-counter", area: "role", assertion: "The synthetic rota specifies full on-site coverage.",
  source: "Synthetic rota, table B", observedOn: day, confidence: "documented", language: "en", translations: {},
};
const hypothesis = {
  id: "hyp-flex", statement: "The fictional role may allow hybrid work.", supportIds: ["src-01"], counterIds: ["src-counter"],
  unknowns: "Which teams use the rota?", nextAction: "Ask for the applicable attendance policy.", confidence: "medium",
  conclusion: "open", resolution: "", reviewedOn: null,
};
const hardPriority = { id: "priority-flex", title: "Hybrid work", threshold: "At least two remote days weekly.", level: "must" };
const priorityResult = {
  priorityId: hardPriority.id, outcome: "fails", researchIds: ["src-counter"],
  rationale: "The synthetic rota requires attendance on every working day.", tradeOff: "More lab access, less flexibility.",
  nextAction: "Check for exceptions.", reviewedOn: day,
};

function createInterview(data) {
  const { id, text } = role(data).requirements.find(row => row.id === "req-05");
  return {
    requirementId: id, requirementText: text, situation: "A fictional design review needed a methods handoff.",
    action: "Wrote a decision note using a synthetic example.",
    result: "A mock reviewer reproduced the reasoning.", source: "Synthetic review note, section C",
    limits: "Internal peer review only.", capability: "Technical communication", evidenceId: null,
  };
}

const evidenceFields = {
  id: "ev-interview", title: "Synthetic technical handoff", claim: "Prepared a synthetic decision note for internal peer review.",
  language: "en",
};

test("O2 a hypothesis retains both interpretations, unknowns and actions without contributing to coverage", () => {
  const baseline = sample();
  const data = update(baseline, draft => {
    role(draft).research.push(source);
    role(draft).decision.hypotheses.push(hypothesis);
  });
  assert.equal(hypothesisState(role(data), hypothesis), "conflict");
  assert.deepEqual(coverage(mappingRows(data, role(data))), coverage(mappingRows(baseline, role(baseline))));
  const report = renderReport(data, role(data), "en");
  assert.match(report, /Supporting notes: src-01/);
  assert.match(report, /Contradictory notes: src-counter/);
  assert.match(report, /Next verification action: Ask for/);
  assert.match(renderReport(data, role(data), "zh-CN"), /来源存在分歧/);
  const reviewed = update(data, draft => {
    Object.assign(role(draft).decision.hypotheses[0], {
      conclusion: "refuted", confidence: "high", resolution: "The documented rota governs this specific fictional role.", reviewedOn: day,
    });
  });
  assert.equal(hypothesisState(role(reviewed), role(reviewed).decision.hypotheses[0]), "refuted");
  assert.ok(!role(reviewed).research.some(entry => entry.assertion === hypothesis.statement));
  const invalidated = update(reviewed, draft => {
    role(draft).research.find(note => note.id === "src-counter").source = "Synthetic rota, corrected edition";
  });
  assert.deepEqual(role(invalidated).decision.hypotheses[0], { ...hypothesis, confidence: "unknown" });
  assert.equal(hypothesisState(role(invalidated), role(invalidated).decision.hypotheses[0]), "conflict");
  const share = update(reviewed, draft => { draft.evidence[0].trust.disclosure = "public"; });
  const material = createMaterial(share, role(share), "cv", "m-share", day, { audience: "public" });
  assert.ok(!renderShareableMaterial(share, material).includes(hypothesis.statement));
});

test("O2 a reviewed hypothesis cannot use speculation or a missing counter-source as supporting proof", () => {
  const data = sample();
  const proposal = structuredClone(data);
  role(proposal).decision.hypotheses.push({ ...hypothesis,
    supportIds: ["src-02"], counterIds: [], conclusion: "supported", resolution: "Synthetic guess.", reviewedOn: day });
  assert.throws(() => validateWorkspace(proposal), /documented source/);
  assert.throws(() => prepareUpdate(data, proposal), /documented source/);
  role(proposal).decision.hypotheses[0].counterIds = ["src-02"];
  assert.throws(() => prepareUpdate(data, proposal), /one position per source/);
  role(proposal).decision.hypotheses[0].counterIds = ["other-op-source"];
  assert.throws(() => prepareUpdate(data, proposal), /current opportunity|this opportunity/);
});

test("O3 a capability interview resumes the next question and stages a separate private pending item", () => {
  const original = sample();
  const partial = { ...createInterview(original), result: "", source: "" };
  const data = update(original, draft => role(draft).decision.interviews.push(partial));
  assert.match(nextInterviewQuestion(role(data).decision.interviews[0]), /What changed/);
  const draft = structuredClone(data);
  assert.throws(() => stageInterviewEvidence(draft, role(draft), role(draft).decision.interviews[0], evidenceFields), /complete the interview/);
  const ready = update(data, next => { role(next).decision.interviews[0] = createInterview(next); });
  const proposed = structuredClone(ready);
  stageInterviewEvidence(proposed, role(proposed), role(proposed).decision.interviews[0], evidenceFields);
  const saved = prepareUpdate(ready, proposed);
  const staged = saved.evidence.find(item => item.id === evidenceFields.id);
  assert.equal(staged.review, "pending");
  assert.equal(staged.trust.disclosure, "private");
  assert.equal(staged.source, createInterview(data).source);
  assert.deepEqual(coverage(mappingRows(saved, role(saved))), coverage(mappingRows(data, role(data))));
  assert.ok(!renderReport(saved, role(saved)).includes(partial.situation));
  assert.throws(() => update(saved, next => {
    role(next).decision.interviews[0].evidenceId = "ev-02";
  }), /keep the staged evidence link/);
  proposed.evidence.at(-1).review = "verified";
  assert.throws(() => prepareUpdate(ready, proposed), /new private pending/);
});

test("O3 later verification is needed for drafting, and a changed requirement blocks staging until revisited", () => {
  const actual = sample();
  let data = update(actual, draft => role(draft).decision.interviews.push(createInterview(draft)));
  const stale = update(data, draft => { role(draft).requirements.at(-1).text += " with clients"; });
  assert.throws(() => stageInterviewEvidence(stale, role(stale), role(stale).decision.interviews[0], evidenceFields),
    /revisit the interview/);
  const link = {
    requirementId: "req-05", kind: "latent", evidenceIds: [evidenceFields.id],
    rationale: "Example recovered through a synthetic interview.", review: "verified", confirmation: "Synthetic case checked.",
  };
  const proposed = structuredClone(data);
  stageInterviewEvidence(proposed, role(proposed), role(proposed).decision.interviews[0], evidenceFields);
  role(proposed).mappings.push(link);
  assert.throws(() => prepareUpdate(data, proposed), /after saving it/);
  role(proposed).mappings.pop();
  data = prepareUpdate(data, proposed);
  data = update(data, next => role(next).mappings.push({ ...link, review: "pending", confirmation: "" }));
  const material = workspace => createMaterial(workspace, role(workspace), "cv", "m-new", day);
  assert.ok(!material(data).snapshot.claims.some(claim => claim.evidenceId === evidenceFields.id));
  const verified = update(data, draft => {
    draft.evidence.at(-1).review = "verified";
    Object.assign(role(draft).mappings.at(-1), { review: "verified", confirmation: link.confirmation });
  });
  assert.ok(material(verified).snapshot.claims.some(claim => claim.evidenceId === evidenceFields.id));
});

test("O6 hard constraints, unresolved criteria, employer coverage and trade-offs remain separate", () => {
  const baseline = sample();
  const data = update(baseline, draft => {
    role(draft).research.push(source);
    draft.priorities.push({ id: "pref-learn", title: "Learning", threshold: "A mentor.", level: "high" });
    draft.priorities.push(hardPriority, { id: "priority-travel", title: "Travel", threshold: "Under 45 minutes.", level: "must" });
    role(draft).decision.fit.push(priorityResult);
  });
  const rows = candidateFitRows(data, role(data));
  assert.deepEqual(rows.map(row => row.outcome), ["fails", "unknown", "unknown"]);
  assert.deepEqual(candidateFitSummary(rows), { blocker: 1, unresolved: 1, evaluated: 1, total: 3 });
  assert.deepEqual(candidateFitSummary(candidateFitRows(data, data.opportunities[1])), { blocker: 0, unresolved: 2, evaluated: 0, total: 3 });
  assert.deepEqual(coverage(mappingRows(baseline, role(baseline))), coverage(mappingRows(data, role(data))));
  assert.match(renderReport(data, role(data)), /More lab access, less flexibility/);
  assert.match(renderReport(data, role(data), "zh-CN"), /1 项硬性约束不满足 · 1 项硬性约束待核实/);
  const revised = update(data, next => { next.priorities.find(item => item.id === hardPriority.id).threshold = "One remote day is sufficient."; });
  assert.equal(candidateFitRows(revised, role(revised))[0].outcome, "unknown");
  assert.equal(role(revised).decision.fit[0].reviewedOn, null);
  assert.equal(role(revised).decision.fit[0].nextAction, priorityResult.nextAction);
  const newSource = update(data, next => { role(next).research.at(-1).confidence = "unknown"; });
  assert.equal(candidateFitRows(newSource, role(newSource))[0].outcome, "unknown");
});

test("O6 a fixed assessment needs a check date, rationale and documented source", () => {
  const baseline = sample();
  assert.throws(() => update(baseline, draft => {
    draft.priorities.push(hardPriority);
    role(draft).decision.fit.push({ ...priorityResult, researchIds: ["src-02"] });
  }), /documented source/);
  assert.throws(() => update(baseline, draft => {
    draft.priorities.push(hardPriority);
    role(draft).research.push(source);
    role(draft).decision.fit.push({ ...priorityResult, rationale: "" });
  }), /non-empty/);
});

test("v3 upgrades in memory and the internal CLI report reads v5 without editing the file", t => {
  const data = sample();
  role(data).materials.push(createMaterial(data, role(data), "cv", "m-legacy", day));
  data.schemaVersion = 3;
  delete data.priorities;
  for (const op of data.opportunities) {
    delete op.decision;
    delete op.operations;
  }
  const parent = realpathSync(tmpdir());
  const dir = mkdtempSync(join(parent, "career-decision-test-"));
  t.after(() => {
    const resolved = realpathSync(dir);
    assert.equal(dirname(resolved), parent);
    rmSync(resolved, { recursive: true });
  });
  const path = join(dir, "workspace.json");
  writeFileSync(path, JSON.stringify(data));
  const { data: migrated, revision } = readWorkspace(path);
  assert.equal(migrated.schemaVersion, 5);
  assert.deepEqual(role(migrated).decision, emptyDecision());
  assert.equal(JSON.parse(readFileSync(path)).schemaVersion, 3);
  const next = structuredClone(migrated);
  role(next).research.push(source);
  role(next).decision.hypotheses.push(hypothesis);
  const saved = commitWorkspace(path, next, revision);
  assert.deepEqual(role(saved.data).materials, role(data).materials);
  assert.equal(JSON.parse(readFileSync(path)).schemaVersion, 5);
  assert.throws(() => prepareUpdate(saved.data, data), /read the current workspace/);
  const entry = fileURLToPath(new URL("../tools/career.mjs", import.meta.url));
  const report = execFileSync(process.execPath, [entry, "inspect-opportunity", "--data", path,
    "--opportunity", role(data).id], { encoding: "utf8" });
  assert.match(report, /Sources disagree/);
  const oldProposal = join(dir, "old-proposal.json");
  writeFileSync(oldProposal, JSON.stringify(data));
  assert.throws(() => execFileSync(process.execPath, [entry, "apply", "--data", path,
    "--from", oldProposal, "--expect", saved.revision], { encoding: "utf8", stdio: "pipe" }), /read the current workspace/);
  assert.equal(readWorkspace(path).revision, saved.revision);
});
