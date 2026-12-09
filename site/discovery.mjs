import { mappingRows, validateWorkspace } from "./core.mjs";
import { hasOperations } from "./operations.mjs";
import { assert, choice, date, string } from "./validation.mjs";

export const gateLabels = { met: "Demo gate met", unmet: "Demo gate unmet", unknown: "Demo gate unconfirmed" };
export const valuationSources = { employer: "Employer-published pay", benchmark: "Third-party benchmark", scenario: "Illustrative assumptions" };
export const scenarioFields = { base: "Annual base pay", bonus: "Annual bonus", living: "Annual living costs", training: "One-off learning cost",
  deductions: "Annual taxes and deductions", hours: "Work hours per week" };

export function reviewDiscoveryCase(data) {
  const { workspace, roles } = data;
  assert(workspace.mode === "synthetic", "discovery", "the public case requires synthetic data");
  validateWorkspace(workspace);
  assert(roles.length === workspace.opportunities.length && new Set(roles.map(role => role.id)).size === roles.length,
    "discovery", "each synthetic opportunity needs one role record");
  for (const role of roles) {
    const op = workspace.opportunities.find(op => op.id === role.id);
    assert(op && !hasOperations(op) && !op.feedback.length && !op.materials.length &&
      Object.values(op.decision).every(entries => !entries.length), role.id, "use a clean synthetic opportunity");
    assert(role.details.length === op.requirements.length && new Set(role.details.map(detail => detail.id)).size === role.details.length,
      role.id, "each requirement needs one evidence detail");
    for (const detail of role.details) {
      assert(op.requirements.some(req => req.id === detail.id), role.id, "evidence detail needs a requirement ID");
      for (const key of ["source", "original", "limits", "next"]) string(detail[key], role.id + "." + key);
      const mapping = op.mappings.find(item => item.requirementId === detail.id);
      assert(mapping, role.id, "each synthetic requirement needs a reasoned mapping");
      assert(!detail.investment || mapping.kind === "missing", role.id, "the investment can only address a current evidence gap");
    }
    choice(role.gate.state, Object.keys(gateLabels), role.id);
    for (const key of ["requirement", "source", "basis"]) string(role.gate[key], role.id + ".gate." + key);
    string(role.discoverySource, role.id + ".discoverySource");
    date(role.observedOn, role.id + ".observedOn");
    choice(role.scenario.sourceType, ["scenario"], role.id + ".scenario");
    assert(Object.keys(scenarioFields).every(key => role.scenario[key] === null || known(role.scenario[key])), role.id, "unknown scenario inputs must use null");
    for (const key of ["route", "rule", "source", "next"]) string(role.channel[key], role.id + ".channel." + key);
    choice(role.channel.referral, ["unconfirmed", "available", "unavailable"], role.id + ".channel.referral");
  }
  return data;
}

export function reviewRoles(data, selected, field) {
  const active = new Set(selected);
  const opportunities = new Map(data.workspace.opportunities.map(op => [op.id, op]));
  return data.roles.map(role => {
    const op = opportunities.get(role.id);
    const rows = mappingRows(data.workspace, op);
    const supported = rows.filter(row => row.eligible && row.linked.some(item => active.has(item.id)));
    return { role, op, rows, supported, foundByDegree: role.disciplines.includes(field), foundByCapability: supported.length > 0 };
  });
}

function known(...values) {
  return values.every(value => typeof value === "number" && Number.isFinite(value) && value >= 0);
}

export function projectScenario(values, years) {
  assert(Number.isInteger(years) && years >= 1 && years <= 5, "scenario", "use a one to five year horizon");
  const { base, bonus, living, training, deductions, hours } = values;
  const gross = known(base, bonus) ? (base + bonus) * years : null;
  const afterCosts = gross !== null && known(living, training) ? gross - living * years - training : null;
  const afterDeductions = afterCosts !== null && known(deductions) ? afterCosts - deductions * years : null;
  return { gross, afterCosts, afterDeductions, hours: known(hours) ? hours : null };
}

export function compareScenario(left, right, priority) {
  choice(priority, ["money", "time", "mobility"], "scenario priority");
  if (priority === "mobility") return { outcome: "qualitative" };
  const key = priority === "time" ? "hours" : "afterCosts";
  const [a, b] = [left[key], right[key]];
  if (a === null || b === null) return { outcome: "unknown" };
  if (a === b) return { outcome: "tied" };
  return { outcome: (priority === "time" ? a < b : a > b) ? "left" : "right", difference: Math.abs(a - b) };
}

export function projectInvestment(reviews, complete) {
  return reviews.map(({ role, rows }) => ({ role, gate: role.gate.state, affected: rows.filter(row =>
    role.details.some(detail => detail.id === row.requirement.id && detail.investment)).map(row => ({
    requirement: row.requirement, state: complete ? "assess" : "missing",
  })) }));
}

export function applicationDisposition(review) {
  if (review.role.gate.state === "unmet") return "hold";
  if (review.role.gate.state === "unknown") return "verify";
  return review.rows.some(row => row.requirement.priority === "essential" && !row.eligible) ? "prepare" : "review";
}
