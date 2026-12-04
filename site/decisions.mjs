import { languages, translate } from "./locale.mjs";
import { emptyTrust } from "./trust.mjs";
import { assert, choice, date, equalJSON, id, items, record, string } from "./validation.mjs";

export const hypothesisConclusions = { open: "Open hypothesis", supported: "Supported interpretation", refuted: "Refuted interpretation" };
export const hypothesisConfidence = { unknown: "Unknown", low: "Low", medium: "Medium", high: "High" };
export const priorityLevels = { must: "Hard constraint", high: "High preference", medium: "Medium preference", low: "Low preference" };
export const fitOutcomes = { unknown: "Unknown", meets: "Meets priority", fails: "Does not meet priority" };

export const interviewQuestions = {
  situation: "What was the situation and what did it require?",
  action: "What did you personally do?",
  result: "What changed, and how do you know?",
  source: "What source could verify this example?",
  limits: "Where does the example stop supporting the requirement?",
  capability: "What possible capability does this illustrate?",
};
export const interviewOpeners = {
  latent: "What action in the example would show the proposed capability?",
  gap: "Does a different setting provide evidence relevant to this gap?",
  transferable: "What did you do that could transfer to this setting?",
  direct: "What detail would let someone verify this example?",
  missing: "Can you recall a specific example from work, research, volunteering or study?",
};

export function emptyDecision() {
  return { hypotheses: [], interviews: [], fit: [] };
}

export function validatePriorities(priorities, ctx) {
  items(priorities, "id", ctx, (entry, path) => {
    record(entry, ["id", "title", "threshold", "level"], path);
    id(entry.id, path);
    string(entry.title, path + ".title", true, 240);
    string(entry.threshold, path + ".threshold");
    choice(entry.level, Object.keys(priorityLevels), path + ".level");
  });
}

function sourceLinks(ids, sourceIds, ctx) {
  assert(Array.isArray(ids) && ids.every(key => sourceIds.has(key)), ctx, "link only research notes for this opportunity");
  assert(new Set(ids).size === ids.length, ctx, "duplicate research note");
}

export function validateDecision(opportunity, priorities, evidence, ctx, proposal) {
  const decision = opportunity.decision;
  const sourceIds = new Set(opportunity.research.map(note => note.id));
  const requirements = new Set(opportunity.requirements.map(item => item.id));
  const priorityIds = new Set(priorities.map(item => item.id));
  const staged = new Set();
  record(decision, ["hypotheses", "interviews", "fit"], ctx);
  items(decision.hypotheses, "id", ctx + ".hypotheses", (entry, path) => {
    record(entry, ["id", "statement", "supportIds", "counterIds", "unknowns", "nextAction",
      "confidence", "conclusion", "resolution", "reviewedOn"], path);
    id(entry.id, path);
    string(entry.statement, path + ".statement");
    sourceLinks(entry.supportIds, sourceIds, path + ".supportIds");
    sourceLinks(entry.counterIds, sourceIds, path + ".counterIds");
    assert(!entry.supportIds.some(key => entry.counterIds.includes(key)), path, "choose one position per source");
    string(entry.unknowns, path + ".unknowns", false);
    string(entry.nextAction, path + ".nextAction", false);
    choice(entry.confidence, Object.keys(hypothesisConfidence), path);
    choice(entry.conclusion, Object.keys(hypothesisConclusions), path);
    reviewFields(entry.conclusion === "open", entry.resolution, entry.reviewedOn, path);
    assert(entry.confidence !== "high" || entry.conclusion !== "open", path, "high confidence requires a reviewed interpretation");
    if (!proposal && entry.conclusion !== "open") {
      const ids = entry.conclusion === "supported" ? entry.supportIds : entry.counterIds;
      assert(documented(opportunity.research, ids), path, "a reviewed interpretation needs a documented source on that side");
    }
  });
  items(decision.interviews, "requirementId", ctx + ".interviews", (entry, path) => {
    record(entry, ["requirementId", "requirementText", ...Object.keys(interviewQuestions), "evidenceId"], path);
    assert(requirements.has(entry.requirementId), path, "unknown requirement");
    string(entry.requirementText, path + ".requirementText");
    for (const key of Object.keys(interviewQuestions)) string(entry[key], path + "." + key, false, key === "capability" ? 120 : 16000);
    assert(entry.evidenceId === null || evidence.has(entry.evidenceId), path, "unknown staged evidence");
    if (entry.evidenceId !== null) {
      assert(!staged.has(entry.evidenceId), path, "interviews must have separate staged evidence");
      staged.add(entry.evidenceId);
    }
  });
  items(decision.fit, "priorityId", ctx + ".fit", (entry, path) => {
    record(entry, ["priorityId", "outcome", "researchIds", "rationale", "tradeOff", "nextAction", "reviewedOn"], path);
    assert(priorityIds.has(entry.priorityId), path, "unknown career priority");
    choice(entry.outcome, Object.keys(fitOutcomes), path);
    sourceLinks(entry.researchIds, sourceIds, path + ".researchIds");
    reviewFields(entry.outcome === "unknown", entry.rationale, entry.reviewedOn, path, { keepRationale: true });
    if (!proposal && entry.outcome !== "unknown") {
      assert(documented(opportunity.research, entry.researchIds), path, "an assessed priority needs a documented source");
    }
    string(entry.tradeOff, path + ".tradeOff", false);
    string(entry.nextAction, path + ".nextAction", false);
  });
}

function reviewFields(open, rationale, reviewedOn, ctx, { keepRationale = false } = {}) {
  string(rationale, ctx, !open);
  if (open) {
    assert(reviewedOn === null && (keepRationale || !rationale), ctx, "open decisions cannot have a review date or conclusion");
  } else date(reviewedOn, ctx + ".reviewedOn");
}

function documented(research, ids) {
  return research.some(note => note.confidence === "documented" && ids.includes(note.id));
}

export function hypothesisState(opportunity, entry) {
  if (entry.conclusion === "supported" && documented(opportunity.research, entry.supportIds)) return "supported";
  if (entry.conclusion === "refuted" && documented(opportunity.research, entry.counterIds)) return "refuted";
  return entry.supportIds.length && entry.counterIds.length ? "conflict" : "open";
}

export function nextInterviewQuestion(interview) {
  const key = Object.keys(interviewQuestions).find(field => !interview?.[field]?.trim());
  return key ? interviewQuestions[key] : undefined;
}

export function stageInterviewEvidence(workspace, opportunity, interview, fields) {
  assert(interview.requirementText === opportunity.requirements.find(item => item.id === interview.requirementId)?.text,
    "interview", "revisit the interview after the requirement changes");
  assert(interview.evidenceId === null && !nextInterviewQuestion(interview), "interview", "complete the interview before staging evidence");
  const { id, title, claim, language } = fields;
  workspace.evidence.push({
    id, title, claim, language, source: interview.source, skills: [interview.capability],
    review: "pending", translations: {}, trust: emptyTrust(),
  });
  interview.evidenceId = id;
}

export function candidateFitRows(workspace, opportunity) {
  const assessments = new Map(opportunity.decision.fit.map(entry => [entry.priorityId, entry]));
  const ranking = Object.keys(priorityLevels);
  return [...workspace.priorities].sort((a, b) => ranking.indexOf(a.level) - ranking.indexOf(b.level)).map(priority => {
    const assessment = assessments.get(priority.id);
    const outcome = assessment && documented(opportunity.research, assessment.researchIds)
      ? assessment.outcome : "unknown";
    return { priority, assessment, outcome };
  });
}

export function candidateFitSummary(rows) {
  const hard = rows.filter(row => row.priority.level === "must");
  return {
    blocker: hard.filter(row => row.outcome === "fails").length,
    unresolved: hard.filter(row => row.outcome === "unknown").length,
    evaluated: rows.filter(row => row.outcome !== "unknown").length,
    total: rows.length,
  };
}

function sourceChanged(previous, next, ids) {
  const fields = ["assertion", "source", "observedOn", "confidence", "language"];
  return ids.some(key => {
    const a = previous.get(key);
    const b = next.get(key);
    return !a || !b || fields.some(field => a[field] !== b[field]);
  });
}

function sameLinks(left, right) {
  return left.length === right.length && left.every(key => right.includes(key));
}

export function prepareDecisions(workspace, opportunity, beforeWorkspace, before) {
  const oldSources = new Map((before?.research ?? []).map(note => [note.id, note]));
  const newSources = new Map(opportunity.research.map(note => [note.id, note]));
  const oldHypotheses = new Map((before?.decision.hypotheses ?? []).map(item => [item.id, item]));
  for (const entry of opportunity.decision.hypotheses) {
    const old = oldHypotheses.get(entry.id);
    if (old?.reviewedOn && (old.statement !== entry.statement || !sameLinks(old.supportIds, entry.supportIds) ||
      !sameLinks(old.counterIds, entry.counterIds) || sourceChanged(oldSources, newSources, [...old.supportIds, ...old.counterIds]))) {
      Object.assign(entry, { conclusion: "open", confidence: "unknown", resolution: "", reviewedOn: null });
    }
  }
  const oldFit = new Map((before?.decision.fit ?? []).map(item => [item.priorityId, item]));
  const oldPriorities = new Map(beforeWorkspace.priorities.map(item => [item.id, item]));
  const priorities = new Map(workspace.priorities.map(item => [item.id, item]));
  for (const entry of opportunity.decision.fit) {
    const old = oldFit.get(entry.priorityId);
    const priority = priorities.get(entry.priorityId);
    if (old?.reviewedOn && (!equalJSON(oldPriorities.get(entry.priorityId), priority) ||
      !sameLinks(old.researchIds, entry.researchIds) || sourceChanged(oldSources, newSources, old.researchIds))) {
      Object.assign(entry, { outcome: "unknown", reviewedOn: null });
    }
  }
}

export function validateInterviewStaging(workspace, before) {
  const oldEvidence = new Set(before.evidence.map(item => item.id));
  const evidence = new Map(workspace.evidence.map(item => [item.id, item]));
  const previous = new Map(before.opportunities.map(op => [op.id, op]));
  const claimed = new Set();
  for (const op of workspace.opportunities) {
    const oldInterviews = new Map((previous.get(op.id)?.decision.interviews ?? []).map(item => [item.requirementId, item]));
    for (const interview of op.decision.interviews) {
      const old = oldInterviews.get(interview.requirementId);
      if (old?.evidenceId) {
        assert(interview.evidenceId === old.evidenceId, op.id, "keep the staged evidence link");
      } else if (interview.evidenceId !== null) {
        const item = evidence.get(interview.evidenceId);
        const requirement = op.requirements.find(row => row.id === interview.requirementId);
        assert(!oldEvidence.has(item.id) && !claimed.has(item.id) && item.review === "pending" &&
          item.trust.disclosure === "private" && !Object.keys(item.translations).length && item.source === interview.source &&
          !nextInterviewQuestion(interview) && interview.requirementText === requirement.text &&
          item.skills.includes(interview.capability), op.id, "stage a new private pending item from the current interview");
        claimed.add(item.id);
      }
    }
  }
  for (const op of workspace.opportunities) {
    assert(op.mappings.every(row => row.review !== "verified" || row.evidenceIds.every(key => !claimed.has(key))),
      op.id, "review staged evidence and its mapping after saving it");
  }
}

export function renderDecisionSections(workspace, opportunity, language) {
  choice(language, Object.keys(languages), "report.language");
  const t = (message, values) => translate(language, message, values);
  const lines = [];
  const fit = candidateFitRows(workspace, opportunity);
  if (opportunity.decision.hypotheses.length) {
    lines.push("", `## ${t("Opportunity hypotheses")}`, "");
    for (const entry of opportunity.decision.hypotheses) {
      const state = hypothesisState(opportunity, entry);
      lines.push(`- ${entry.id} · ${entry.statement} · ${t(hypothesisConclusions[state] ?? "Sources disagree")}`,
        `  - ${t("Confidence estimate")}: ${t(hypothesisConfidence[entry.confidence])}`);
      for (const [label, ids] of [["Supporting notes", entry.supportIds], ["Contradictory notes", entry.counterIds]]) {
        if (ids.length) lines.push(`  - ${t(label)}: ${ids.join(", ")}`);
      }
      if (entry.unknowns) lines.push(`  - ${t("Unknown information")}: ${entry.unknowns}`);
      if (entry.nextAction) lines.push(`  - ${t("Next verification action")}: ${entry.nextAction}`);
      if (entry.reviewedOn) lines.push(`  - ${t("Source review rationale")} · ${entry.reviewedOn}: ${entry.resolution}`);
    }
  }
  if (fit.length) {
    lines.push("", `## ${t("Candidate fit")}`, "",
      fit.some(row => row.priority.level === "must")
        ? t("Hard constraints · {blocker} unmet · {unresolved} unresolved", candidateFitSummary(fit))
        : t("No hard constraints recorded."), "");
    for (const { priority, outcome, assessment } of fit) {
      lines.push(`- ${priority.title} · ${t(priorityLevels[priority.level])} · ${t(fitOutcomes[outcome])}`,
        `  - ${t("What would satisfy it?")}: ${priority.threshold}`);
      if (assessment?.researchIds.length) lines.push(`  - ${t("Sources")}: ${assessment.researchIds.join(", ")}`);
      if (assessment?.rationale) lines.push(`  - ${t(outcome === "unknown" ? "Notes to verify" : "Fit rationale")}: ${assessment.rationale}`);
      if (assessment?.tradeOff) lines.push(`  - ${t("Trade-off")}: ${assessment.tradeOff}`);
      if (assessment?.nextAction) lines.push(`  - ${t("Next verification action")}: ${assessment.nextAction}`);
    }
  }
  return lines;
}
