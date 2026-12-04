# Workspace contract and agent handoff

English · [简体中文](zh-CN/workspace.md)

## Version 5

The [synthetic fixture](../site/case.json) is a runnable example and the [shared engine](../site/core.mjs) validates it. Fields and IDs use English identifiers regardless of content. Dates are ISO calendar days. A locator can be a URL, page, artifact or approved excerpt.

| Record | Fields and meaning |
| --- | --- |
| Workspace | `schemaVersion: 5`, fixed `mode` (`private` or `synthetic`), `preferences`, `profile`, `evidence[]`, `opportunities[]`, `priorities[]` |
| Preferences | `sourceLanguage` (new-record default), `reportLanguage`, `documentLanguage`, `market` |
| Language codes | `en`, `zh-CN`. Source records also accept `und` for an as-yet unlabelled original |
| Markets | `uk`, `us`, `cn`. The actual advert takes precedence over the market template |
| Profile | `name`, `summary` |
| Evidence | `id`, `title`, `claim`, `source`, `skills[]`, `review`, `language`, `translations`, `trust` |
| Opportunity | `id`, `title`, `organization`, `kind`, `status`, `summary`, `language`, `requirements[]`, `mappings[]`, `research[]`, `materials[]`, `feedback[]`, `decision`, `operations` |
| Requirement | `id`, original `text`, `priority`. Uses the containing JD’s language |
| Mapping | `requirementId`, `kind`, `evidenceIds[]`, `rationale`, `review`, `confirmation`. A verified mapping requires a confirmation record |
| Research | `id`, `area`, `assertion`, `source`, `observedOn`, `confidence`, `language`, `translations` |
| Material | `id`, `kind`, `version`, `createdOn`, `snapshot`. New snapshots freeze output `language`, `market`, `roleLanguage`, original evidence wording and the emitted claims |
| Feedback | `id`, `channel`, `date`, `observation`, optional `nextStep` text |

An evidence translation is keyed by the alternate language and contains `title`, `claim` and `review`. A research translation contains `assertion` and `review`. Original language must be specified before attaching a translation. Review values are `pending` and `verified`. Preserve original content and locators when proposing parallel wording. Editing existing translated wording or changing original text, locator or language resets the affected translation review. Editing a source claim or requirement also reopens the relevant mapping review.

Each requirement is `direct`, `transferable`, `latent`, `gap` or `missing`. Require candidate confirmation for a gap or any verified match. Drafts use verified mappings and verified original evidence. Every linked item must also have verified wording in the selected output language. The review section distinguishes a language blocker from missing evidence or a genuine gap. Localised analysis reports preserve original quotations and use checked alternate findings when available.

### Evidence trust and draft review

`trust` contains `disclosure` (private, application or public), `factVersion`, optional lock date `lockedOn` (null before locking), `quantities[]`, `corrections[]` and `wordings[]`. Each quantity has an `id`, decimal-string `value`, `unit`, `scope`, `source`, `method`, `limits` and approved `wording` containing the value. Verify the count and its unit before using it.

After a lock, clone the saved entry, make the proposed changes, call `addCorrection(before, after, on, reason)` from `site/trust.mjs`, then apply the revision-matched proposal. Keep the submitted `factVersion` equal to the saved value. Factual edits advance the revision, reset evidence, translation and mapping review, and return disclosure to private. A correction stores `version`, `on`, `reason`, `before` and `after`. Verify the saved evidence separately before reapproving language, mapping or disclosure. Wording decisions contain `id`, `version`, `on`, `language`, `text`, `decision` (approved or rejected) and `reason`. Append a new decision rather than changing history. Use the user’s confirmation for widening disclosure or approving wording.

New material claims freeze `evidenceRevision`. The snapshot’s `release` has `audience` (internal, application or public), `useApproved`, and `omissions[]` of `{evidenceId, reason}`. The default is internal and uses verified original or translated wording. A deliberate omission removes the evidence and any requirement that needs it. Select **Review changes and consistency** to inspect additions, removals, changed facts, wording and latest cross-material conflicts.

To audit external draft wording, provide a private JSON proposal with `language`, `audience`, `claims: [{evidenceId, text}]` and `omissions: [{evidenceId, reason}]`. This operation is read-only. The result reports findings and optional version differences; inspect it before using the wording.

```sh
node tools/career.mjs review-material --data "/private/career.json" --opportunity op-thermal --from "/private/proposed-draft.json" --against material-1
node tools/career.mjs review-material --data "/private/career.json" --opportunity op-thermal --material material-2 --against material-1
node tools/career.mjs export-material --data "/private/career.json" --opportunity op-thermal --material material-2 --share
```

`--share` rechecks current evidence and exports a whitelisted view. Without `--share`, Markdown contains internal notes and provenance. Public copies omit candidate, role and employer metadata. Check the literal body before sharing. Existing downloaded files cannot be revoked.

### Opportunity decisions

| Record | Fields and rules |
| --- | --- |
| Workspace `priorities[]` | `id`, `title`, `threshold`, `level` (`must`, `high`, `medium`, `low`). Each opportunity applies these same user-authored thresholds separately |
| Opportunity `decision.hypotheses[]` | `id`, `statement`, `supportIds[]`, `counterIds[]`, `unknowns`, `nextAction`, `confidence` (`unknown`, `low`, `medium`, `high`), `conclusion` (`open`, `supported`, `refuted`), `resolution`, `reviewedOn`. Each research ID can take one position. An open item uses empty resolution and a null date. A reviewed conclusion needs a documented source on its side |
| Opportunity `decision.interviews[]` | `requirementId`, `requirementText`, `situation`, `action`, `result`, `source`, `limits`, `capability`, `evidenceId`. One interview per requirement. Save incomplete answers with null evidence ID. A completed, current interview can stage new private pending evidence with `stageInterviewEvidence(workspace, opportunity, interview, { id, title, claim, language })` |
| Opportunity `decision.fit[]` | `priorityId`, `outcome` (`unknown`, `meets`, `fails`), `researchIds[]`, `rationale`, `tradeOff`, `nextAction`, `reviewedOn`. Fixed outcomes need a documented source, check date and rationale. An unknown has a null date |

Only link research within the current opportunity. Editing the premise, threshold, source choice or original linked note reopens affected decisions. A newly staged evidence item cannot be verified or enter a verified mapping in the same save. Update the evidence and mapping through the existing review workflow. To read the internal Markdown report without changing the file, use `node tools/career.mjs inspect-opportunity --data "/private/career.json" --opportunity op-thermal`.

### Opportunity operations

| `operations` record | Fields and rules |
| --- | --- |
| `history[]` | `id`, `on`, `kind`, `status`, `source`, `note`. Append chronological, dated changes using `recordTransition`. The last event matches the current state. Keep the same opportunity ID on conversion |
| `actions[]` | `id`, `title`, `status` (`open`, `done`), `priority` (`high`, `normal`, `low`), `dueOn`, `scheduledOn`, `startTime` (local `HH:MM`), `minutes`. Blank dates or start are unknown. Duration uses `null` for unknown. Enter all three time-block fields to check overlaps |
| `contacts[]` | `id`, `on`, `alias`, `role`, `purpose`, `resolved`, `question`, `source`, optional `followupId` (same opportunity, or empty), `consent`, `consentSource`. Referee consent is `unknown`, `requested`, `granted` or `declined`. Grant or refusal requires a source. Use a consistent alias because the latest dated entry controls consent for that alias |
| `protocols[]` | One rule per material `kind`. Set `format` (`text`, `markdown`), `maxWords`, `maxChars`, `needsReferee`, `instructions`, `source`. Limits use `null` for unknown. The check applies to the saved application version of that kind |
| `assets[]` | `id`, `channel`, `title`, private `locator`, `materialId`. Link a saved version from the same opportunity. Public CV, LinkedIn and GitHub entries require public-audience versions. Evidence IDs are read from the linked snapshot |
| `retrospectives[]` | `id`, `on`, nullable `activeMinutes`, `reworkMinutes`, `reviewedFields`, `repeatedFields`, `openQuestions`, `materialIds[]`, optional `feedbackId` (empty or same opportunity), `observation` and `nextChange`. Zero means observed zero. Evidence reuse counts distinct evidence IDs across the selected versions. Current audit findings are computed when displayed |

`plan --data PATH` lists private open actions and overlaps. `check-protocol --data PATH --opportunity ID --material ID` reports the configured checks without exporting the body. `export-material --share` uses the opportunity format after the current evidence audit and blocks output if an encoded limit or referee check fails. Word/character counting and the manual checks are documented in the [Phase 3 design](research/phase-3.md).

### Reading old workspaces

The app reads v1–v4 JSON without rewriting on load. V1 originals need a language label. V1 and v2 evidence receives private disclosure, revision 1, no lock and empty histories. V3 retains its trust records. V4 retains its decision records and priorities. V1–v4 start with empty operations. A successful save writes v5. Historical draft snapshots remain unchanged and downloadable as internal copies. Use the current v5 workspace for proposals. Save a private pre-save backup if you need to reopen the file in the prior app.

## Agent handoff

1. Read the current revision and the authorized file. Keep evidence IDs stable. Ask for the output language and hiring context if the request and preferences leave them open.
2. Make a separate proposal outside the product repository. Quote the original and propose target wording separately. Mark translations pending until the user checks scope, personal contribution and any numbers against the source.
3. Validate the proposal and show the differences. Apply the authorized proposal with the expected revision. If another writer wins, reload and reconcile.
4. Generate material via the Materials view or `createMaterial(workspace, opportunity, kind, id, date, { language, market })`. Append returned versions and use `renderMaterial` to export. Use `renderReport` for an analysis Markdown file.

```sh
node tools/career.mjs revision --data "/private/career.json"
node tools/career.mjs validate --data "/private/proposal.json"
node tools/career.mjs apply --data "/private/career.json" --from "/private/proposal.json" --expect <revision>
```

A successful save writes a temporary file in the same directory, then atomically replaces the workspace. If a crashed writer leaves a lock, verify all writers are stopped before removing the lock and retrying. Standard Windows terminals support this path. A managed sandbox may deny loopback or file replacement, so keep an inspectable proposal and use the authorized local workspace. The file size limit is 4 MB.

## Privacy

Keep workspace files, proposals and draft exports outside the public repository. Use an unsynced directory when local-only storage is required. Files are plaintext and the trust model is a single-user machine. The product uses no remote fonts, third-party scripts, analytics, model calls or collection endpoint. Cloud-backed agents can process content exposed to them according to the provider settings.
