import { translate } from "./locale.mjs";
import { assert, choice, date, equalJSON, id, items, record, string } from "./validation.mjs";

export const actionPriorities = { high: "High priority", normal: "Normal priority", low: "Low priority" };
export const actionStates = { open: "Open action", done: "Done" };
export const contactRoles = { adviser: "Career adviser", employer: "Recruitment contact", mentor: "Mentor",
  industry: "Industry contact", referee: "Referee" };
export const consentStates = { unknown: "Unknown", requested: "Requested", granted: "Granted", declined: "Declined" };
export const submissionFormats = { markdown: "Markdown", text: "Plain text" };
export const assetChannels = { master: "Master CV", tailored: "Tailored CV", public: "Public CV", portfolio: "Portfolio",
  linkedin: "LinkedIn", github: "GitHub", statement: "Supporting statement", interview: "Interview prep" };

export function emptyOperations() {
  return { history: [], actions: [], contacts: [], protocols: [], assets: [], retrospectives: [] };
}

function integer(value, ctx, min, max) {
  assert(value === null || (Number.isInteger(value) && value >= min && value <= max), ctx, `expected a whole number from ${min} to ${max}, or unknown`);
}

export function validateOperations(op, stages, kinds, ctx) {
  const plan = op.operations;
  record(plan, Object.keys(emptyOperations()), ctx);
  let last;
  items(plan.history, "id", ctx + ".history", (entry, path) => {
    record(entry, ["id", "on", "kind", "status", "source", "note"], path);
    id(entry.id, path);
    date(entry.on, path);
    choice(entry.kind, ["lead", "advertised"], path);
    choice(entry.status, stages, path);
    string(entry.source, path + ".source", true, 1000);
    string(entry.note, path + ".note", false, 3000);
    assert(!last || (entry.on >= last.on && (entry.kind !== last.kind || entry.status !== last.status)), path,
      "record a chronological change of signal type or stage");
    last = entry;
  });
  assert(!last || (last.kind === op.kind && last.status === op.status), ctx, "latest transition must match the opportunity state");

  items(plan.actions, "id", ctx + ".actions", (entry, path) => {
    record(entry, ["id", "title", "status", "priority", "dueOn", "scheduledOn", "startTime", "minutes"], path);
    id(entry.id, path);
    string(entry.title, path + ".title", true, 240);
    choice(entry.status, Object.keys(actionStates), path);
    choice(entry.priority, Object.keys(actionPriorities), path);
    if (entry.dueOn !== "") date(entry.dueOn, path + ".dueOn");
    if (entry.scheduledOn !== "") date(entry.scheduledOn, path + ".scheduledOn");
    assert(typeof entry.startTime === "string" && (!entry.startTime || /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(entry.startTime)), path, "expected a 24-hour HH:MM start or blank");
    integer(entry.minutes, path + ".minutes", 1, 1440);
    assert(!entry.startTime || (entry.scheduledOn && entry.minutes !== null), path, "a timed block needs a date and effort in minutes");
  });

  items(plan.contacts, "id", ctx + ".contacts", (entry, path) => {
    record(entry, ["id", "on", "alias", "role", "purpose", "resolved", "question", "source", "followupId", "consent", "consentSource"], path);
    id(entry.id, path);
    date(entry.on, path);
    choice(entry.role, Object.keys(contactRoles), path);
    for (const key of ["alias", "purpose", "resolved", "question", "source", "consentSource"]) {
      string(entry[key], path + "." + key, ["alias", "purpose"].includes(key), 3000);
    }
    assert(entry.followupId === "" || plan.actions.some(action => action.id === entry.followupId), path, "choose a follow-up action from this opportunity");
    choice(entry.consent, entry.role === "referee" ? Object.keys(consentStates) : ["unknown"], path);
    assert(!["granted", "declined"].includes(entry.consent) || entry.consentSource.trim(), path, "record the source of referee consent");
  });

  items(plan.protocols, "kind", ctx + ".protocols", (entry, path) => {
    record(entry, ["kind", "format", "maxWords", "maxChars", "needsReferee", "instructions", "source"], path);
    choice(entry.kind, kinds, path);
    choice(entry.format, Object.keys(submissionFormats), path);
    integer(entry.maxWords, path + ".maxWords", 1, 200000);
    integer(entry.maxChars, path + ".maxChars", 1, 200000);
    assert(typeof entry.needsReferee === "boolean", path, "expected referee requirement to be true or false");
    string(entry.instructions, path + ".instructions", false, 6000);
    string(entry.source, path + ".source", true, 1000);
  });

  items(plan.assets, "id", ctx + ".assets", (entry, path) => {
    record(entry, ["id", "channel", "title", "locator", "materialId"], path);
    id(entry.id, path);
    choice(entry.channel, Object.keys(assetChannels), path);
    string(entry.title, path + ".title", true, 240);
    string(entry.locator, path + ".locator", false, 2000);
    const material = op.materials.find(material => material.id === entry.materialId);
    assert(material, path, "link a saved material version from this opportunity");
    assert(!["public", "linkedin", "github"].includes(entry.channel) || material.snapshot.release?.audience === "public", path,
      "public channels need a material version with public disclosure");
  });

  items(plan.retrospectives, "id", ctx + ".retrospectives", (entry, path) => {
    record(entry, ["id", "on", "activeMinutes", "reworkMinutes", "reviewedFields", "repeatedFields", "openQuestions", "materialIds", "feedbackId", "observation", "nextChange"], path);
    id(entry.id, path);
    date(entry.on, path);
    for (const key of ["activeMinutes", "reworkMinutes", "reviewedFields", "repeatedFields", "openQuestions"]) integer(entry[key], path + "." + key, 0, 1000000);
    assert(entry.reworkMinutes === null || entry.activeMinutes === null || entry.reworkMinutes <= entry.activeMinutes, path,
      "rework minutes cannot exceed active minutes");
    assert(entry.repeatedFields === null || (entry.reviewedFields !== null && entry.repeatedFields <= entry.reviewedFields), path,
      "repeated corrections cannot exceed reviewed correction fields");
    assert(Array.isArray(entry.materialIds) && new Set(entry.materialIds).size === entry.materialIds.length &&
      entry.materialIds.every(id => op.materials.some(material => material.id === id)), path, "choose distinct versions from this opportunity");
    assert(entry.feedbackId === "" || op.feedback.some(feedback => feedback.id === entry.feedbackId), path, "choose feedback from this opportunity");
    string(entry.observation, path + ".observation", true, 6000);
    string(entry.nextChange, path + ".nextChange", true, 6000);
  });
}

export function recordTransition(op, { id, on, kind, status, source, note }) {
  op.kind = kind;
  op.status = status;
  op.operations.history.push({ id, on, kind, status, source, note });
}

export function hasOperations(op) {
  return Object.values(op.operations).some(entries => entries.length);
}

export function preserveHistory(op, before) {
  if (!before) return;
  const oldHistory = before.operations.history;
  const history = op.operations.history;
  assert(oldHistory.every((entry, index) => equalJSON(entry, history[index])), op.id, "opportunity history is append-only");
  const changed = before.kind !== op.kind || before.status !== op.status;
  assert(!changed || history.length > oldHistory.length, op.id, "record a dated transition and its source to change the stage");
}

export function planActions(opportunities) {
  const rows = opportunities.flatMap(op => op.operations.actions.filter(action => action.status === "open")
    .map(action => ({ op, action, conflicts: [] })));
  const rank = Object.keys(actionPriorities);
  rows.sort((a, b) => {
    const sortDate = row => [row.action.dueOn, row.action.scheduledOn].filter(Boolean).sort()[0] ?? "9999-99-99";
    return sortDate(a).localeCompare(sortDate(b)) || rank.indexOf(a.action.priority) - rank.indexOf(b.action.priority) ||
      a.action.title.localeCompare(b.action.title);
  });
  const timed = rows.filter(row => row.action.startTime).map(row => {
    const start = Date.parse(`${row.action.scheduledOn}T${row.action.startTime}:00Z`);
    return { row, start, end: start + row.action.minutes * 60000 };
  }).sort((a, b) => a.start - b.start);
  for (const [index, block] of timed.entries()) {
    for (let other = index + 1; other < timed.length && timed[other].start < block.end; other++) {
      const rival = timed[other].row;
      block.row.conflicts.push({ op: rival.op, action: rival.action });
      rival.conflicts.push({ op: block.row.op, action: block.row.action });
    }
  }
  return rows;
}

export function currentProtocol(op, material) {
  return material.snapshot.release?.audience === "application" && op?.operations.protocols.find(rule => rule.kind === material.kind) || undefined;
}

export function submissionCounts(text, language) {
  return {
    words: [...new Intl.Segmenter(language, { granularity: "word" }).segment(text)].filter(part => part.isWordLike).length,
    characters: [...text].length,
  };
}

export function checkProtocol(op, rule, text, language) {
  const { words, characters } = submissionCounts(text, language);
  const wordsExceeded = rule.maxWords !== null && words > rule.maxWords;
  const charactersExceeded = rule.maxChars !== null && characters > rule.maxChars;
  const consents = new Map(op.operations.contacts.filter(contact => contact.role === "referee")
    .sort((a, b) => a.on.localeCompare(b.on)).map(contact => [contact.alias.normalize("NFKC").trim().toLowerCase(), contact.consent]));
  const refereePending = rule.needsReferee && ![...consents.values()].includes("granted");
  return { words, characters, wordsExceeded, charactersExceeded, refereePending, ready: !wordsExceeded && !charactersExceeded && !refereePending };
}

export function retrospectiveReuse(op, entry) {
  if (entry.materialIds.length < 2) return undefined;
  const occurrences = new Map();
  for (const material of op.materials.filter(version => entry.materialIds.includes(version.id))) {
    for (const id of new Set(material.snapshot.claims.map(claim => claim.evidenceId))) {
      occurrences.set(id, (occurrences.get(id) ?? 0) + 1);
    }
  }
  return { reused: [...occurrences.values()].filter(count => count > 1).length, total: occurrences.size };
}

export function renderOperationsSummary(op, language) {
  if (!hasOperations(op)) return [];
  const t = (message, values) => translate(language, message, values);
  const unknown = t("Unknown");
  return ["", `## ${t("Opportunity operations")}`, "",
    t("{actions} open actions · {protocols} application rules · {assets} tracked assets", {
      actions: op.operations.actions.filter(item => item.status === "open").length,
      protocols: op.operations.protocols.length, assets: op.operations.assets.length,
    }),
    ...op.operations.history.map(entry => `- ${entry.on} · ${t(entry.kind === "lead" ? "Inferred lead" : "Advertised role")} · ${entry.source}`),
    ...op.operations.retrospectives.map(entry => `- ${entry.on} · ${t("Active minutes")}: ${entry.activeMinutes ?? unknown} · ${t("Open decision questions")}: ${entry.openQuestions ?? unknown}`), ""];
}
