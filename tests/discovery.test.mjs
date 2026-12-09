import assert from "node:assert/strict";
import { test } from "node:test";
import { mappingRows } from "../site/core.mjs";
import { discoveryCase } from "../site/discovery-case.mjs";
import { applicationDisposition, compareScenario, projectInvestment, projectScenario, reviewDiscoveryCase, reviewRoles } from "../site/discovery.mjs";

const selected = data => data.workspace.evidence.map(item => item.id);
const strats = rows => rows.find(row => row.role.id === "ci-strats");

test("C1 shared evidence surfaces roles outside the discipline search without removing entry barriers", () => {
  const data = discoveryCase("en");
  const rows = reviewRoles(data, selected(data), data.field);
  assert.deepEqual(rows.filter(row => row.foundByDegree).map(row => row.role.id), ["ci-thermal"]);
  assert.equal(rows.filter(row => row.foundByCapability).length, 4);
  assert.equal(strats(rows).foundByDegree, false);
  assert.equal(strats(rows).foundByCapability, true);
  assert.deepEqual(strats(rows).supported.map(row => row.kind), ["transferable", "transferable"]);
  assert.equal(strats(rows).role.gate.state, "unmet");
  assert.equal(applicationDisposition(strats(rows)), "hold");
});

test("C2 capability discovery respects selection and pending links never count as confirmed support", () => {
  const data = discoveryCase("en");
  assert.equal(reviewRoles(data, [], data.field).filter(row => row.foundByCapability).length, 0);
  const [industrial, finance, software] = reviewRoles(data, ["ci-ev-communication"], data.field);
  assert.equal(industrial.foundByCapability, true);
  assert.equal(finance.foundByCapability, false);
  assert.equal(software.foundByCapability, false);
  assert.equal(software.rows[1].kind, "latent");
  assert.equal(software.rows[1].eligible, false);
  data.workspace.evidence.find(item => item.id === "ci-ev-automation").review = "pending";
  assert.equal(strats(reviewRoles(data, ["ci-ev-automation"], data.field)).foundByCapability, false);
});

test("C3 bilingual cases share JD and evidence IDs, decisions and source locators", () => {
  const en = discoveryCase("en");
  const zh = discoveryCase("zh-CN");
  const outcomes = data => reviewRoles(data, selected(data), data.field).map(({ role, op, rows }) => [
    role.id, role.gate.state, role.channel.referral, op.kind, role.details.map(detail => [detail.id, detail.original]),
    rows.map(row => [row.requirement.id, row.kind, row.state, row.linked.map(item => item.id)]),
  ]);
  assert.deepEqual(outcomes(en), outcomes(zh));
  assert.notEqual(en.workspace.opportunities[1].title, zh.workspace.opportunities[1].title);
  assert.equal(zh.roles[1].details[0].original, en.workspace.opportunities[1].requirements[0].text);
  assert.match(zh.roles[1].details[0].source, /CI-JD-STRATS · §1$/);
  assert.equal(mappingRows(zh.workspace, zh.workspace.opportunities[1])[2].kind, "gap");
});

test("C4 scenario math preserves unknown pay and deductions and applies learning cost once", () => {
  const values = { base: 50000, bonus: 5000, living: 25000, training: 1000, deductions: null, hours: 40 };
  assert.deepEqual(projectScenario(values, 3), { gross: 165000, afterCosts: 89000, afterDeductions: null, hours: 40 });
  assert.equal(projectScenario({ ...values, bonus: 0, deductions: 10000 }, 3).afterDeductions, 44000);
  assert.deepEqual(projectScenario({ ...values, bonus: null }, 3), { gross: null, afterCosts: null, afterDeductions: null, hours: 40 });
  assert.equal(projectScenario({ ...values, living: -1 }, 1).afterCosts, null);
  assert.throws(() => projectScenario(values, 0), /horizon/);
});

test("C5 scenario comparison follows the chosen dimension and leaves mobility qualitative", () => {
  const a = { afterCosts: 10000, hours: 40 };
  const b = { afterCosts: 12000, hours: 50 };
  assert.deepEqual(compareScenario(a, b, "money"), { outcome: "right", difference: 2000 });
  assert.deepEqual(compareScenario(a, b, "time"), { outcome: "left", difference: 10 });
  assert.deepEqual(compareScenario(a, b, "mobility"), { outcome: "qualitative" });
  assert.deepEqual(compareScenario(a, { ...b, hours: null }, "time"), { outcome: "unknown" });
  assert.deepEqual(compareScenario(a, a, "money"), { outcome: "tied" });
});

test("C6 a potential investment affects three testing requirements without rewriting evidence or gates", () => {
  const data = discoveryCase("en");
  const retained = structuredClone(data);
  const rows = reviewRoles(data, selected(data), data.field);
  const before = projectInvestment(rows, false);
  const after = projectInvestment(rows, true);
  assert.equal(after.flatMap(row => row.affected).length, 3);
  assert.equal(strats(before).affected[0].state, "missing");
  assert.equal(strats(after).affected[0].state, "assess");
  assert.equal(strats(after).gate, "unmet");
  assert.equal(applicationDisposition(strats(rows)), "hold");
  assert.equal(strats(rows).rows.find(row => row.kind === "gap").eligible, false);
  assert.deepEqual(data, retained);
});

test("C7 the public replay rejects workspaces with private records or nonsynthetic market entries", () => {
  const privateData = discoveryCase("en");
  privateData.workspace.mode = "private";
  assert.throws(() => reviewDiscoveryCase(privateData), /synthetic data/);
  const operational = discoveryCase("en");
  operational.workspace.opportunities[0].operations.actions.push({ id: "synthetic-action", title: "Fictional follow-up",
    status: "open", priority: "normal", dueOn: "", scheduledOn: "", startTime: "", minutes: null });
  assert.throws(() => reviewDiscoveryCase(operational), /clean synthetic opportunity/);
  const market = discoveryCase("en");
  market.roles[0].scenario.sourceType = "benchmark";
  assert.throws(() => reviewDiscoveryCase(market), /expected one of scenario/);
});
