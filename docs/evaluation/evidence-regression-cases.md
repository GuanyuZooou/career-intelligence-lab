# Evidence and material acceptance cases

English · [简体中文](../zh-CN/evidence-regression-cases.md)

The test data are synthetic. These cases are functional checks, not user outcomes. See [the automated cases](../../tests/trust.test.mjs).

| Case | Friction | Input and expected result | Metric link |
| --- | --- | --- | --- |
| E1 | F04 | A count of three independent conditions plus counting scope, locator, verification method, limits and approved text. Reject empty sources, malformed values and wording with the wrong value | Consistency |
| E2 | F03 | Lock verified evidence. Reject silent fact edits, lock removal, deletion and history rewriting. Accept a reasoned correction with exact before/after data. Reopen evidence, translation and mapping review | Repeated corrections; coverage |
| E3 | F03/F06 | Approve a scoped alternative and reject an overstated variant. Modify canonical facts. The old approval expires and the rejection remains visible and actionable | Repeated corrections; regression detection |
| E4 | F04/F06 | Submit a structured agent proposal with an unregistered number, changed ownership/scope, a missing claim and a new unsupported ID. Flag all applicable categories; deliberately omitted IDs need a reason | Regression detection |
| E5 | F06/F10 | Compare saved revisions. Reasoned omissions are visible and separated from unexplained removals. Find stale shared evidence in a different material while preserving exact historical text | Regression detection; consistency |
| E6 | F10 | Generate internal, application and public versions with different permissions. Shareable export excludes internal source fields. Narrow permission and recheck the prior public export | Consistency; disclosure |
| E7 | F03/F06 | Read legacy files without rewriting on load, then perform a revision-checked save to the current schema. Legacy snapshots and historical rendering survive. Older permission is private | Compatibility |
| E8 | F06/F10 | CLI reviews a proposal from an outside-repository file and prints a structured result. The workspace revision stays the same. Shareable CLI export reuses the same guard | Regression detection; disclosure |

Browser walkthrough: open a synthetic workspace, add a quantity and review the evidence, lock it, then correct a counting boundary with a recorded reason. Verify it again, re-review the mapping, generate two versions and compare. Test public permission and its revocation, inspect the Markdown and switch the workspace to Simplified Chinese.

At the Phase 1 review, 22 automated tests passed, including E1–E8 and the existing bilingual, storage and build checks. Chromium exercised the lock and correction flow, recorded wording, deliberate omission, version comparison, external Markdown download, permission revocation, Chinese mobile layout and keyboard focus. The same synthetic case was used for every browser check.
