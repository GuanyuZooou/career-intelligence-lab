# Workspace contract and agent handoff

English · [简体中文](zh-CN/workspace.md)

## Version 2

The [synthetic fixture](../site/case.json) is a runnable example and the [shared engine](../site/core.mjs) validates it. Fields and IDs use English identifiers regardless of content. Dates are ISO calendar days. A locator can be a URL, page, artifact or approved excerpt.

| Record | Fields and meaning |
| --- | --- |
| Workspace | `schemaVersion: 2`, fixed `mode` (`private` or `synthetic`), `preferences`, `profile`, `evidence[]`, `opportunities[]` |
| Preferences | `sourceLanguage` (new-record default), `reportLanguage`, `documentLanguage`, `market` |
| Language codes | `en`, `zh-CN`. Source records also accept `und` for an as-yet unlabelled original |
| Markets | `uk`, `us`, `cn`. The actual advert takes precedence over the market template |
| Profile | `name`, `summary` |
| Evidence | `id`, `title`, `claim`, `source`, `skills[]`, `review`, `language`, `translations` |
| Opportunity | `id`, `title`, `organization`, `kind`, `status`, `summary`, `language`, `requirements[]`, `mappings[]`, `research[]`, `materials[]`, `feedback[]` |
| Requirement | `id`, original `text`, `priority`. Uses the containing JD’s language |
| Mapping | `requirementId`, `kind`, `evidenceIds[]`, `rationale`, `review`, `confirmation`. A verified mapping requires a confirmation record |
| Research | `id`, `area`, `assertion`, `source`, `observedOn`, `confidence`, `language`, `translations` |
| Material | `id`, `kind`, `version`, `createdOn`, `snapshot`. New snapshots freeze output `language`, `market`, `roleLanguage`, original evidence wording and the emitted claims |
| Feedback | `id`, `channel`, `date`, `observation`, optional `nextStep` text |

An evidence translation is keyed by the alternate language and contains `title`, `claim` and `review`. A research translation contains `assertion` and `review`. Original language must be specified before attaching a translation. Review values are `pending` and `verified`. Preserve original content and locators when proposing parallel wording. Editing existing translated wording or changing original text, locator or language resets the affected translation review. Editing a source claim or requirement also reopens the relevant mapping review.

Each requirement is `direct`, `transferable`, `latent`, `gap` or `missing`. Require candidate confirmation for a gap or any verified match. Drafts use verified mappings and verified original evidence. Every linked item must also have verified wording in the selected output language. The review section distinguishes a language blocker from missing evidence or a genuine gap. Localised analysis reports preserve original quotations and use checked alternate findings when available.

### Reading old workspaces

The app reads v1 JSON, assigning `und` to original source records until the user labels them. Localised settings are introduced in memory. A normal successful save writes v2. Historical v1 draft snapshots remain unchanged and downloadable. Existing sources may need a language label before contributing to a new version.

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
