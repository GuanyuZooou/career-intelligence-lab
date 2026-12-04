# Phase 2 review and design

English · [简体中文](../zh-CN/phase-2.md)

Phase 2 extends the evidence trust baseline at `0a67749`. It uses the same local workspace, bilingual UI, evidence IDs and review rules. The private Research, JD mapping and Candidate fit views carry the new decisions. The publicly buildable site still uses synthetic fixtures.

| Friction | Implemented workflow | Verification |
| --- | --- | --- |
| F02 · Uncertain interpretation | Record a separate hypothesis with dated supporting and opposing research IDs, uncertainty, confidence and next verification. The UI retains the two sides of a dispute. A reviewed interpretation needs a documented note on its side, a review date and a rationale. Editing its statement, source positions or linked original notes reopens it | O2 in [automated cases](../../tests/decisions.test.mjs) |
| F05 · Hidden capabilities | Start a capability interview from an unresolved JD requirement. Resume at its first unanswered question. Capture situation, personal action, result, source, limits and a possible capability. With explicit confirmation, stage a single private pending record in the existing evidence library. A subsequent mapping may use it after independent review | O3 in [automated cases](../../tests/decisions.test.mjs) |
| F09 · Bidirectional fit | Define workspace-wide thresholds and importance. For each role, record source-based fit, trade-offs and verification actions. Show employer coverage alongside the candidate's known failures and unresolved hard constraints. Editing a priority or its supporting facts reopens the decision | O6 in [automated cases](../../tests/decisions.test.mjs) |

## Review boundaries

- A dated documented note is a recorded source, and its applicability and reliability require user judgment. Confidence is categorical and user-assigned. A research claim, hypothesis or fit assessment cannot create candidate evidence. Users record why a source prevails over counterpoints when they resolve a dispute.
- The interview uses prompts and saved answers. It never infers personal ownership or fabricates results. One interview is attached to each requirement. An interview may yield one separately editable evidence item. When the requirement changes, review the answers before using them. Updating the answers does not rewrite that item.
- Candidate fit and employer coverage answer separate questions. A threshold may be a non-negotiable requirement or a ranked preference. A hard constraint can be unmet or unresolved, both of which should be visible. The workbook leaves trade-offs to the user.
- Opportunity reports are internal and can contain private priorities, decisions and source excerpts. The report leaves interview answers in the workspace. The shareable material path inherits Phase 1's evidence and audience checks.

## Browser and agent handoff

From the review branch, `npm start -- --source-language zh-CN` opens a synthetic example. Add two contradictory documented notes under **Research**, then link them in one hypothesis. In **JD–Evidence Mapping**, enter a partial interview, resume it, and stage a private item. In **Candidate fit**, define two hard constraints and assess just one from a documented source. The resulting analysis report can be previewed in Research. Its language follows Settings.

An agent may propose records using the existing revision-matched `apply` process or run `inspect-opportunity --data ... --opportunity ...` to read the internal report. The user explicitly reviews substantive conclusions and verifies evidence before applying. The three existing skills handle the Phase 2 tasks. Reassess the need for a strategy skill once the retrospective and planning contracts exist.

The v4 schema adds empty decision fields during prior-file migration. First successful save writes v4. Keep a private pre-save copy to run an older app version. Source locators and dates remain part of the existing research records, avoiding duplicated evidence stores. [Workspace contract](../workspace.md)

Review-branch verification passed 29 automated checks. Chromium exercised a Chinese-source conflict and source correction, resumable interview and pending-draft exclusion, a role with one unmet and one unresolved hard constraint, English language switching, the internal report boundary and narrow layout. The build and browser checks used synthetic data.

## Next milestone

Review this vertical slice in a private case, especially source conflict and one true hard constraint. Record unanswered decision questions at an explicit decision point using the [evaluation protocol](../evaluation/application-workflow-cases.md). The founder study remains a longitudinal single-user self-study. No time-saving or effectiveness estimates have been collected. Communications, referee consent, employer rules, signal lifecycle, asset tracking, parallel scheduling and retrospective collection remain Phase 3 work.
