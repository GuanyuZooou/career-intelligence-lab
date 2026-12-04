# Phase 3 operations and acceptance

English · [简体中文](../zh-CN/phase-3.md)

Phase 3 starts from the reviewed Phase 2 commit `e583aa8`. The public homepage now shows a hands-on synthetic workflow above the evidence-matching demo. Visitors can inspect an opening’s source history, move a conflicting work block and check a sample application’s length and consent. The private workspace remains available through the local runner. The Pages deployment workflow is tied to the repository’s `main` branch.

| Friction | Implemented workbench behavior | Acceptance |
| --- | --- | --- |
| F01 · Early signals | Preserve one opportunity ID through sourced, dated transitions. Show an append-only history in Plan | O1. Convert a lead, keep its JD mappings, and reject silent stage edits or history rewrites |
| F07 · Employer protocols | Add a material-specific rule with source, Markdown or plain text, optional limits, a referee check and instructions for human review. Checks use the saved application copy | O4. Block an over-limit or unresolved share and open a `.txt` copy when checks pass |
| F08 · Communication | Log aliases, purpose, questions, source and linked follow-up. A referee grant or refusal needs a source | O5. Requested consent stays pending; a later refusal supersedes a dated grant for the same alias |
| F10 · Channel assets | Link saved material versions with their canonical evidence IDs. Surface a newer version and reuse the evidence audit. Public channels require the public audience | O7. Review a private and a public version pointing to the same verified fact |
| F11 · Parallel work | See deadline, priority, estimated effort and overlapping timed blocks across opportunities in Pipeline | O8. Move a conflicting block, distinguish adjacent blocks and account for midnight |
| F12 · Retrospectives | Capture observation, next change, optional feedback, measured effort and correction counts, unresolved questions and an explicit version cohort | O9. Unknown observations remain `null`; evidence reuse uses the chosen cohort |

The workspace still uses one UTF-8 JSON file. The v5 migration adds empty operations to existing opportunities and retains their cohort-independent evidence, mappings and material snapshots. The same validators protect the local UI and revision-matched agent updates. [Data contract](../workspace.md)

## Trade-offs and review boundaries

- Timed blocks share one user-entered local calendar. Deadlines and untimed estimates appear in the agenda. Overlaps require a date, start time and duration. External calendars and time zone conversion are outside this release.
- Opportunity-specific rules are recorded from the employer’s instructions for a single material type. Word counts use `Intl.Segmenter` for the document language. Character counts are Unicode code points including spaces and line breaks, based on the exact generated body. An employer portal may count differently. Requirements such as STAR structure, employment history and multiple referees remain manual instruction checks. Referee identity, consent provenance and private notes stay out of application copies.
- An asset entry is a pointer to one saved workspace version. It records the private location and intended channel without reading external files or accounts. Sharing still requires the existing current evidence audit. Review snapshots stay intact if a rule, source or channel later changes.
- The strategy skill uses the read-only `plan` and `inspect-opportunity` commands for preparation. Agent writes follow the existing review and revision contract. A retrospective records prospective observations. Current audits may change after a correction. The longitudinal single-user self-study has no measured improvement baseline.
- The public build serves named project assets and dedicated synthetic preview records. Bundled `case.json` cannot contain workspace operations. The app does not send messages, sync calendars or collect telemetry.

## Verification in the review branch

- All 36 automated tests passed, including [operations cases](../../tests/operations.test.mjs) and v1–v4 compatibility checks. The GitHub Pages artifact built successfully and passed a Chromium walkthrough served from the repository subpath, including the repository link and quickstart.
- Chromium verified both interface languages, narrow layouts, keyboard focus for the preview, an actual lead conversion and reschedule, requested and confirmed consent, a blocked share followed by a `.txt` download, asset linking and persistence of a retrospective with unknown and observed zero values. The test used a Chinese-source synthetic workspace and generated an English application draft.
- For a walkthrough, run `npm start -- --source-language zh-CN`. On the public page, try the three preview steps. On the workspace page, move the second scheduled action, inspect the first role’s Plan and review the seeded rule in Materials. CLI examples and metrics are in the [workspace contract](../workspace.md) and [evaluation protocol](../evaluation/application-workflow-cases.md).

## Next milestone

Review the public artifact and run a prospective private pilot across two opportunities. Measure only logged preparation time, repeated corrections, evidence reuse and unresolved decision questions. Use observed friction to prioritise employer rule reuse, standalone asset inventory or calendar integration.
