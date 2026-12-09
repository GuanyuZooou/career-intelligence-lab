import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  coverage, createMaterial, emptyWorkspace, mappingRows, materialKinds, materialRows, prepareUpdate, renderMaterial, renderReport,
  validateWorkspace,
} from "../site/core.mjs";
import { commitWorkspace, initializeWorkspace, readWorkspace, WorkspaceConflict } from "../tools/workspace-file.mjs";
import { localizeSyntheticCase } from "../site/case-localization.mjs";
import { translate } from "../site/locale.mjs";
import { recordTransition } from "../site/operations.mjs";

const sample = () => validateWorkspace(JSON.parse(readFileSync(new URL("../site/case.json", import.meta.url), "utf8")));
const role = data => data.opportunities[0];
const latent = data => role(data).mappings.find(item => item.kind === "latent");
const material = (data, kind = "cv", id = "material-1") =>
  createMaterial(data, role(data), kind, id, "2026-09-10");

function testDirectory(t, label) {
  const parent = realpathSync(tmpdir());
  const directory = mkdtempSync(join(parent, `career-lab-${label}-`));
  t.after(() => {
    const resolved = realpathSync(directory);
    assert.equal(dirname(resolved), parent);
    rmSync(resolved, { recursive: true });
  });
  return directory;
}

test("synthetic discovery and mapping preserve source, inference and missing-evidence boundaries", () => {
  const data = sample();
  const [advert, lead] = data.opportunities;
  assert.equal(advert.kind, "advertised");
  assert.equal(lead.kind, "lead");
  assert.equal(lead.research.find(note => note.area === "funding").confidence, "documented");
  assert.equal(lead.research.find(note => note.area === "needs").confidence, "hypothesis");
  const rows = mappingRows(data, advert);
  assert.deepEqual(rows.map(row => row.kind), ["direct", "transferable", "latent", "gap", "missing"]);
  assert.deepEqual(coverage(rows), { covered: 2, pending: 1, gap: 1, missing: 1, total: 5 });
  assert.deepEqual(coverage(mappingRows(data, lead)), { covered: 2, pending: 0, gap: 0, missing: 1, total: 3 });
  assert.equal(rows[2].linked[0].id, "ev-03");
  assert.equal(rows[2].eligible, false);
  assert.equal(rows[3].mapping.review, "verified");
  assert.equal(rows[4].mapping, undefined);
});

test("both synthetic locales preserve stable sources, requirements and mapping outcomes", () => {
  const english = sample();
  const chinese = localizeSyntheticCase(english, "zh-CN");
  const outcomes = data => data.opportunities.map(op => ({
    id: op.id,
    rows: mappingRows(data, op).map(row => [row.requirement.id, row.kind, row.state, row.linked.map(item => item.id)]),
  }));
  assert.deepEqual(outcomes(english), outcomes(chinese));
  assert.notEqual(chinese.opportunities[0].title, english.opportunities[0].title);
  assert.notEqual(chinese.evidence[0].source, english.evidence[0].source);
  assert.equal(chinese.evidence[0].translations.en.claim, english.evidence[0].claim);
  assert.equal(translate("zh-CN", "{covered} / {total} verified", { covered: 2, total: 5 }), "2 / 5 项已核实");
  assert.equal(translate("en", "{covered} / {total} verified", { covered: 2, total: 5 }), "2 / 5 verified");
});

test("bidirectional drafts preserve original claims and use document language independently of market", () => {
  const english = sample();
  const chinese = localizeSyntheticCase(english, "zh-CN");
  const make = (data, kind, language, market) =>
    createMaterial(data, role(data), kind, "bilingual-draft", "2026-09-10", { language, market });
  for (const kind of Object.keys(materialKinds)) {
    const toEnglish = make(chinese, kind, "en", "uk");
    assert.equal(toEnglish.snapshot.claims[0].text, english.evidence[0].claim);
    assert.equal(toEnglish.snapshot.claims[0].sourceText, chinese.evidence[0].claim);
    assert.equal(toEnglish.snapshot.claims[0].sourceLanguage, "zh-CN");
    assert.ok(renderMaterial(toEnglish).includes("Original evidence: " + chinese.evidence[0].claim));
    const toChinese = make(english, kind, "zh-CN", "cn");
    assert.equal(toChinese.snapshot.claims[0].text, chinese.evidence[0].claim);
    assert.equal(toChinese.snapshot.claims[0].sourceText, english.evidence[0].claim);
    assert.ok(renderMaterial(toChinese).includes("证据原文: " + english.evidence[0].claim));
  }
  const cv = make(chinese, "cv", "en", "cn");
  const resume = make(chinese, "cv", "en", "us");
  assert.match(renderMaterial(cv), /Selected project experience and outcomes\n\n### Thermal model validation/);
  assert.match(renderMaterial(resume), /Résumé bullets[\s\S]+Selected accomplishments/);
  assert.deepEqual(cv.snapshot.claims, resume.snapshot.claims);
  assert.match(renderMaterial(make(english, "statement", "en", "uk")), /### Build and validate thermal models in Python/);
  assert.match(renderMaterial(make(english, "statement", "en", "us")), /Cover letter outline[\s\S]+### Thermal model validation/);
});

test("pending and edited translations block target wording without lowering original coverage", () => {
  const data = sample();
  const pending = structuredClone(data);
  pending.evidence[0].translations["zh-CN"].claim += " 待复核。";
  const updated = prepareUpdate(data, pending);
  assert.equal(updated.evidence[0].translations["zh-CN"].review, "pending");
  assert.equal(coverage(mappingRows(updated, role(updated))).covered, 2);
  assert.equal(materialRows(updated, role(updated), "zh-CN")[0].state, "translation");
  assert.equal(materialRows(updated, role(updated), "en")[0].state, "covered");
  updated.preferences.documentLanguage = "zh-CN";
  const drafted = material(updated);
  assert.equal(drafted.snapshot.language, "zh-CN");
  assert.deepEqual(drafted.snapshot.claims.map(claim => claim.evidenceId), ["ev-02"]);
  assert.equal(drafted.snapshot.reviewItems[0].state, "translation");

  const editedSource = structuredClone(data);
  editedSource.evidence[0].source = "Changed original locator.";
  assert.equal(prepareUpdate(data, editedSource).evidence[0].translations["zh-CN"].review, "pending");

  const noTranslations = structuredClone(data);
  for (const item of noTranslations.evidence) item.translations = {};
  noTranslations.preferences.documentLanguage = "zh-CN";
  assert.throws(() => material(noTranslations), /in the document language/);
});

test("report language is independent and includes reviewed findings alongside labelled originals", () => {
  const data = sample();
  data.preferences.reportLanguage = "zh-CN";
  const report = renderReport(data, role(data));
  assert.match(report, /# 职业机会分析[\s\S]+5 项要求中有 2 项具备已核实证据/);
  assert.ok(report.includes(role(data).research[0].translations["zh-CN"].assertion));
  assert.ok(report.includes("调查发现原文: " + role(data).research[0].assertion));
  assert.match(report, /待核实假设/);
  assert.equal(material(data).snapshot.language, "en");
  role(data).research[0].translations["zh-CN"].review = "pending";
  assert.ok(!renderReport(data, role(data)).includes(role(data).research[0].translations["zh-CN"].assertion));
});

test("v1 workspaces load and retain their legacy draft text across a v5 save", t => {
  const data = sample();
  const oldMaterial = material(data);
  for (const key of ["language", "market", "roleLanguage"]) delete oldMaterial.snapshot[key];
  delete oldMaterial.snapshot.release;
  for (const claim of oldMaterial.snapshot.claims) {
    delete claim.sourceLanguage;
    delete claim.sourceText;
    delete claim.evidenceRevision;
  }
  const previous = renderMaterial(oldMaterial);
  role(data).materials.push(oldMaterial);
  data.schemaVersion = 1;
  delete data.preferences;
  delete data.priorities;
  for (const item of data.evidence) {
    delete item.language;
    delete item.translations;
    delete item.trust;
  }
  for (const op of data.opportunities) {
    delete op.decision;
    delete op.operations;
    delete op.language;
    for (const note of op.research) {
      delete note.language;
      delete note.translations;
    }
  }
  const path = join(testDirectory(t, "migration"), "career.json");
  writeFileSync(path, JSON.stringify(data));
  const { data: migrated, revision } = readWorkspace(path);
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(JSON.parse(readFileSync(path)).schemaVersion, 1);
  assert.equal(migrated.evidence[0].language, "und");
  assert.throws(() => material(migrated), /in the document language/);
  const saved = commitWorkspace(path, migrated, revision).data;
  assert.equal(JSON.parse(readFileSync(path)).schemaVersion, 5);
  assert.equal(renderMaterial(role(saved).materials[0]), previous);
});

test("validated inputs reject missing sources, invalid dates, orphan IDs and unsupported gap claims", () => {
  const data = sample();
  data.evidence[0].source = " ";
  assert.throws(() => validateWorkspace(data), /evidence\[0\].source/);
  const invalidDate = sample();
  role(invalidDate).research[0].observedOn = "2026-02-30";
  assert.throws(() => validateWorkspace(invalidDate), /invalid calendar date/);
  const orphan = sample();
  role(orphan).mappings[0].evidenceIds = ["nonexistent"];
  assert.throws(() => validateWorkspace(orphan), /unknown evidence/);
  const newGap = sample();
  role(newGap).mappings[3].review = "pending";
  assert.throws(() => validateWorkspace(newGap), /genuine gap requires user confirmation/);
  const unsupported = sample();
  latent(unsupported).review = "verified";
  assert.throws(() => validateWorkspace(unsupported), /confirmation/);
});

test("all material types include exact claims, provenance and separate review items", () => {
  const data = sample();
  for (const kind of Object.keys(materialKinds)) {
    const draft = material(data, kind);
    assert.deepEqual(draft.snapshot.claims.map(entry => entry.evidenceId), ["ev-01", "ev-02"]);
    assert.deepEqual(draft.snapshot.reviewItems.map(item => item.state), ["pending", "gap", "missing"]);
    const rendered = renderMaterial(draft);
    for (const evidence of data.evidence.slice(0, 2)) {
      assert.match(rendered, new RegExp(evidence.id));
      assert.ok(rendered.includes(evidence.source));
      assert.ok(rendered.includes(evidence.claim));
    }
    assert.ok(!rendered.includes(data.evidence[2].claim));
    assert.ok(!rendered.includes(role(data).research[1].assertion));
    assert.ok(rendered.includes("Synthetic example"));
  }
});

test("candidate review enables latent evidence in a new version while v1 is preserved", () => {
  const data = sample();
  role(data).materials.push(material(data));
  const before = renderMaterial(role(data).materials[0]);
  const reviewed = structuredClone(data);
  Object.assign(latent(reviewed), { review: "verified", confirmation: "Maya designed and tested the diagnostic branches." });
  const stored = prepareUpdate(data, reviewed);
  const v2 = material(stored, "cv", "material-2");
  const proposed = structuredClone(stored);
  role(proposed).materials.push(v2);
  const result = prepareUpdate(stored, proposed);
  assert.equal(role(result).materials[1].version, 2);
  assert.ok(renderMaterial(role(result).materials[1]).includes(data.evidence[2].claim));
  assert.equal(renderMaterial(role(result).materials[0]), before);

  data.evidence[2].review = "pending";
  Object.assign(latent(data), { review: "verified", confirmation: "Maya confirmed the mapping." });
  assert.equal(mappingRows(data, role(data))[2].state, "pending");
  assert.ok(!renderMaterial(material(data)).includes(data.evidence[2].claim));
});

test("editing evidence or JD wording reopens affected reviews", () => {
  const current = sample();
  const next = structuredClone(current);
  next.evidence[0].source = "Updated evidence locator";
  role(next).requirements[3].text = "Operate industrial vacuum furnaces independently";
  const result = prepareUpdate(current, next);
  assert.equal(result.evidence[0].review, "pending");
  assert.equal(role(result).mappings[0].review, "pending");
  assert.equal(role(result).mappings[3].kind, "missing");
  assert.equal(role(result).mappings[3].confirmation, "");
  assert.equal(coverage(mappingRows(result, role(result))).covered, 1);
});

test("material generation rejects empty coverage, invented claims and history rewrites", () => {
  const noCoverage = sample();
  noCoverage.evidence.forEach(item => { item.review = "pending"; });
  assert.throws(() => material(noCoverage), /verify at least one mapping/);

  const current = sample();
  const forged = structuredClone(current);
  const newMaterial = material(forged);
  newMaterial.snapshot.claims[0].text = "Operated industrial vacuum furnaces.";
  role(forged).materials.push(newMaterial);
  assert.throws(() => prepareUpdate(current, forged), /must match the current verified evidence/);

  role(current).materials.push(material(current));
  const rewrite = structuredClone(current);
  role(rewrite).materials[0].snapshot.claims[0].text = "Another claim.";
  assert.throws(() => prepareUpdate(current, rewrite), /immutable/);
  rewrite.opportunities.shift();
  assert.throws(() => prepareUpdate(current, rewrite), /must be kept/);
});

test("file workflow persists verified drafts, feedback and stage changes, and rejects stale writers", t => {
  const directory = testDirectory(t, "file");
  const path = join(directory, "career.json");
  initializeWorkspace(path, sample());
  const first = readWorkspace(path);
  const next = structuredClone(first.data);
  role(next).materials.push(material(next));
  recordTransition(role(next), { id: "stage-interview", on: "2026-09-10", kind: "advertised", status: "interview",
    source: "Synthetic interview invitation", note: "" });
  role(next).feedback.push({
    id: "fb-interview", channel: "interview", date: "2026-09-10",
    observation: "Asked about measurement uncertainty.", nextStep: "Review the assumptions in the validation notebook.",
  });
  const saved = commitWorkspace(path, next, first.revision);
  assert.deepEqual(readWorkspace(path), saved);
  assert.notEqual(saved.revision, first.revision);
  assert.throws(() => commitWorkspace(path, first.data, first.revision), WorkspaceConflict);
  assert.throws(() => initializeWorkspace(path, emptyWorkspace()), { code: "EEXIST" });
  writeFileSync(path + ".lock-workspace", "");
  assert.throws(() => commitWorkspace(path, next, saved.revision), WorkspaceConflict);
  unlinkSync(path + ".lock-workspace");
  assert.deepEqual(readdirSync(directory), ["career.json"]);
});

test("CLI validates new private file and applies an authorized revision-matched proposal", t => {
  const directory = testDirectory(t, "cli");
  const target = join(directory, "career.json");
  const proposed = join(directory, "proposal.json");
  const entry = fileURLToPath(new URL("../tools/career.mjs", import.meta.url));
  const cli = (...args) => execFileSync(process.execPath, [entry, ...args], { encoding: "utf8" });
  cli("init", "--data", target);
  const revision = cli("revision", "--data", target).trim();
  const next = readWorkspace(target).data;
  next.profile.name = "Fictional Candidate";
  initializeWorkspace(proposed, next);
  assert.equal(JSON.parse(cli("validate", "--data", proposed)).mode, "private");
  const updated = cli("apply", "--data", target, "--from", proposed, "--expect", revision).trim();
  assert.equal(readWorkspace(target).revision, updated);
  assert.equal(readWorkspace(target).data.profile.name, "Fictional Candidate");
});

test("public build stages only named synthetic assets and rejects unexpected output", t => {
  const directory = testDirectory(t, "build");
  cpSync(new URL("../tools/", import.meta.url), join(directory, "tools"), { recursive: true });
  cpSync(new URL("../site/", import.meta.url), join(directory, "site"), { recursive: true });
  const cli = (...args) => execFileSync(process.execPath, [join(directory, "tools/build.mjs"), ...args], {
    encoding: "utf8", stdio: "pipe",
  });
  cli("--repo", "example/career-lab");
  const dist = join(directory, "dist");
  const files = [".nojekyll", "case-localization.mjs", "case.json", "core.mjs", "decisions.mjs", "demo.mjs", "discovery-case.mjs", "discovery.mjs",
    "explore.css", "explore.html", "explore.mjs", "favicon.png", "guide.html", "home-discovery.mjs", "i18n.mjs", "index.html", "journal.html", "locale.mjs",
    "operations-example.mjs", "operations.mjs", "repository.json", "styles.css", "trust.mjs", "validation.mjs", "zh-CN.mjs"];
  assert.deepEqual(readdirSync(dist).sort(), files);
  assert.equal(JSON.parse(readFileSync(join(dist, "repository.json"))).repo, "example/career-lab");
  assert.equal(JSON.parse(readFileSync(join(dist, "case.json"))).mode, "synthetic");
  writeFileSync(join(dist, "unexpected.json"), "{}");
  assert.throws(() => cli(), /Unexpected item in dist/);
  unlinkSync(join(dist, "unexpected.json"));
  const privateSample = sample();
  privateSample.mode = "private";
  writeFileSync(join(directory, "site", "case.json"), JSON.stringify(privateSample));
  assert.throws(() => cli(), /requires a synthetic case/);
  privateSample.mode = "synthetic";
  recordTransition(role(privateSample), { id: "test-event", on: "2026-09-10", kind: "advertised", status: "preparing",
    source: "Deliberate non-public test operational record", note: "" });
  writeFileSync(join(directory, "site", "case.json"), JSON.stringify(privateSample));
  assert.throws(() => cli(), /must omit workspace operations/);
});
