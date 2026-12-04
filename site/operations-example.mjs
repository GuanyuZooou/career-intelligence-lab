import { translate } from "./locale.mjs";
import { recordTransition } from "./operations.mjs";

// Fictional records for the public preview and the temporary local walkthrough.
export const exampleTimeline = [
  { id: "demo-stage-1", on: "2026-09-03", kind: "lead", status: "discovered", source: "Project funding bulletin", note: "The funded project signals a possible need." },
  { id: "demo-stage-2", on: "2026-09-08", kind: "advertised", status: "researching", source: "Employer job advert", note: "The employer publishes the role and person specification." },
  { id: "demo-stage-3", on: "2026-09-10", kind: "advertised", status: "preparing", source: "Candidate planning note", note: "The candidate sets aside time to prepare evidence-led drafts." },
];

export const exampleActions = [
  { id: "demo-action-1", title: "Review the supporting statement", status: "open", priority: "high", dueOn: "2026-09-18", scheduledOn: "2026-09-16", startTime: "14:00", minutes: 60 },
  { id: "demo-action-2", title: "Prepare questions for the research lead", status: "open", priority: "normal", dueOn: "2026-09-19", scheduledOn: "2026-09-16", startTime: "14:30", minutes: 45 },
];

export const exampleProtocol = { kind: "statement", format: "text", maxWords: 250, maxChars: 1500, needsReferee: true,
  instructions: "Address the essential criteria in the portal’s plain-text field.", source: "Fictional employer application instructions" };

export function seedOperationsExample(data, language) {
  const t = message => translate(language, message);
  const [role, lead] = data.opportunities;
  for (const event of exampleTimeline) recordTransition(role, { ...event, source: t(event.source), note: t(event.note) });
  [role, lead].forEach((op, index) => {
    const action = exampleActions[index];
    op.operations.actions.push({ ...action, title: t(action.title) });
  });
  role.operations.protocols.push({ ...exampleProtocol, instructions: t(exampleProtocol.instructions), source: t(exampleProtocol.source) });
  return data;
}
