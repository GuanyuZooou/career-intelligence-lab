# Workflow cases and measurement protocol

English · [简体中文](../zh-CN/application-workflow-cases.md)

This protocol is for prospective runs. The founder field study is one person over time. Historical effort, ages, frequencies and outcomes that were not recorded remain **unknown**. Keep actual observations in the private workspace or a private study log. Publish only synthetic fixtures and consented aggregates. Automated checks validate rules and provide no evidence of time savings or hiring outcomes.

## Metric definitions

| Metric | Unit and denominator | How to capture and interpret |
| --- | --- | --- |
| Repeated correction rate | Corrected field events that repeated a previously supplied correction for the same evidence ID and field, divided by reviewed correction field events in the observed window | Label whether a proposed edit contradicted the recorded value. Count rejected attempted edits in a private session log if observed. Legitimate source updates are distinct. An incomplete log is unknown, never an assumed zero |
| Evidence reuse rate | Distinct evidence IDs used in two or more assessed material versions or channels, divided by distinct evidence IDs used across the same cohort | Declare the comparison cohort and whether versions or channels are counted. Duplicate links inside one document count once. Reuse alone says nothing about relevance |
| Material consistency | Auditable evidence assertions with approved wording, current facts and appropriate disclosure, divided by audited assertions | De-duplicate by material ID and evidence ID. Report unknown imports outside the structured proposal format separately. Compare like-language variants and review numeric scope manually |
| Verified requirement coverage | Verified requirements with verified linked evidence divided by recorded requirements | Report essential criteria separately using the same rule. Distinguish translation/disclosure eligibility for an output from employer requirement coverage. No requirements means unknown |
| Application preparation time | Active minutes spent per completed application preparation session | Start when reviewing the JD. Stop when the user marks the draft ready. Record pauses and missing intervals separately. Compare similar applications only |
| Unresolved decision questions | Count of explicit questions still open at a decision point, with unknown count when no register exists | Capture at role review or retrospective, with question type and reason pending. A lower count can also reflect weaker documentation |
| Regression detection rate | Known planted regressions detected divided by the number of planted detectable regressions | Use a labelled synthetic checklist for omissions, stale evidence, altered scope and disclosure. Also record false positives on deliberate edits and unaltered drafts. Report syntax and language limits |

## Acceptance cases

| Case | Phase | Evaluation |
| --- | --- | --- |
| O1 Early lead becomes advertised and then closed | 3 | Keep one ID and dated provenance across transitions |
| O2 Adviser interpretation and employer source disagree | 2 | Preserve contradictory evidence, uncertainty and next verification without promoting hypothesis. Exercised by [decision tests](../../tests/decisions.test.mjs) |
| O3 Interview reveals a capability | 2 | Ask contextual questions, link an example, keep it pending until the user verifies. Exercised by [decision tests](../../tests/decisions.test.mjs) |
| O4 Employer specifies a statement limit and referee protocol | 3 | Apply the opportunity override only to the relevant material and count words/characters deterministically |
| O5 Referral conversation leaves an open question and no consent | 3 | Show follow-up and consent status in private records |
| O6 Role meets skills but conflicts with candidate constraint | 2 | Represent priorities, hard constraints, trade-offs and unknowns without a hiring score. Exercised by [decision tests](../../tests/decisions.test.mjs) |
| O7 Public and tailored assets reuse one fact | 3 | Keep the canonical ID, channel disclosure and version differences inspectable |
| O8 Two applications conflict on time | 3 | Expose conflict, deadlines and preparation costs for the user's decision |
| O9 Retrospective omits historical time or review effort | 3 | Mark unknown and preserve the denominator and recorded decisions |

The [Phase 3 operations cases](../../tests/operations.test.mjs) exercise O1, O4, O5 and O7–O9. Reuse is computed over explicitly selected versions and requires at least two. The retrospective displays the current audit for those versions, which can change after a correction or disclosure decision. It keeps recorded measurements separate from derived counts. Browser scenarios use the [Phase 3 walkthrough](../research/phase-3.md).
