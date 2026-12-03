# Phase 1 architecture decisions

## Baseline assessment

At baseline `bda2fed`, the public frontend was a static bilingual synthetic demo, and the workspace used a loopback server and an English-keyed JSON schema. The workspace has evidence, opportunity research, mapping, material and feedback views. Both interfaces already use a shared locale and common engine. Existing tests cover match classes, translation and market variants, legacy reads, immutable snapshots, conflict handling and the static allowlist. Skills use a model-agnostic, review-first file handoff. The change retains these entry points and the visual identity.

| Domain | Use the existing surface | Phase 1 boundary |
| --- | --- | --- |
| Opportunity Intelligence | Opportunity research, dated source locators, lead vs advert, explicit hypothesis/unknown states | Future work adds contradictory sources and a trackable hypothesis. A second organisation or opportunity database would duplicate the current model |
| Candidate Intelligence | Evidence library and canonical stable IDs | Trust state, quantities, lock, correction log, wording and disclosure on the evidence record. Interactive interview stays a later extension of the same evidence workflow |
| Application Engineering | Opportunity Materials, immutable snapshots and language/market templates | Audience, intentional omissions, deterministic audit and shareable export. Recruitment tracking and external asset syncing stay in the backlog |
| Career Strategy | Opportunity pipeline and feedback | Define measurement and evaluation now. Add candidate-side fit and retrospective workflows only when their contracts are tested |

## Design choices

1. **One canonical evidence record.** Lock the factual projection (title, claim, source, language, skills and quantities) and keep an explicit append-only before/after correction chain. The save path advances the revision and reopens affected checks. Wording decisions are append-only and belong to a fact revision. A rejection remains binding on the exact wording until an explicit later decision. This avoids a separate correction store and supersedes copy-pasting instructions between agents.
2. **One version stream per material kind.** A new snapshot records actual evidence revisions, audience, deliberate omissions and wording selection. Audit saved versions against current facts. Compare within an opportunity and check the latest variant per kind, market, document language and audience across opportunities. Distinguish deliberately omitted evidence, evidence withheld by a rule and unexplained removals. Wording changes in a linked structured proposal are review signals. Different languages do not count as contradictions.
3. **Two export purposes.** Existing internal Markdown retains source notes. Shareable Markdown is generated with a narrow allowlist of output fields, rechecks the current file, and uses audience-gated evidence. Public copies also omit candidate, opportunity and employer metadata. A human must check the body for information that should not be disclosed. This is an export control within a user-operated file, not a remote access control system.
4. **Keep storage and delivery simple.** Version 1 and 2 files are upgraded in memory, then committed through the existing revision and lock checks. History is not invented for older records. Extra modules contain schema and rules only. The static build lists them to resolve the shared engine and still excludes the private app, workspace files and operational data.
5. **Stage hard-to-validate work.** Neither a model nor a mandatory API is introduced. UI and CLI check structured fields, identifiers, revisions, numbers, selection and permission. Semantic equivalence and evidence authenticity need human review. Exact matching uses whitespace and Unicode normalisation. Numeric checks recognise Arabic decimal notation including common comma grouping; spelled-out values, ranges, units and scope require review. The system cannot recall an exported file.

For review, keep the feature on a development branch. For rollback, keep a v1/v2 backup before first save to v3 and check out the baseline without using it to open the converted file. Enforced transitions rely on writing through the app or CLI. Direct disk edits by the file owner are outside that enforcement boundary.
