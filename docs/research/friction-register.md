# Friction register and prioritised backlog

Baseline reviewed at `bda2fed`. The UI already supports bilingual evidence, opportunity research, mapping, materials, settings and feedback. The shared engine already validates stable IDs, provenance links, human verification and translations. The loopback workspace and revision-matched JSON handoff share transactional validation. Existing snapshots are append-only and the static build uses an allowlist. Continue using these boundaries.

| Friction | Baseline classification and overlap | Requirement and release order | Implementation or planned case | Evaluation |
| --- | --- | --- | --- | --- |
| F01 Opportunity signals | Partial. Lead/advertised and stage already exist | P3. Preserve one identity through conversion and outcome | Add dated lifecycle transitions with source. O1 | Open decision questions |
| F02 Uncertain interpretation | Extension. Documented, hypothesis and unknown notes already exist | P2. Link support, contradictions, confidence and next verification | Implemented in Research. O2 | Open decision questions |
| F03 Repeated corrections | New persistence. Source edits already trigger review; creating a second fact store would overlap | P1. Lock the canonical evidence record and preserve explicit corrections and approved/rejected wording | Evidence trust state, transactional revisions and reuse through CLI. E2–E3 | Repeated correction rate |
| F04 Quantitative evidence | New. Existing numbers are embedded in claims | P1. Record value, unit, scope, source, method, limitations and authorised wording | Structured quantity ledger. E1, E4 | Material consistency |
| F05 Hidden capabilities | Partial. Latent mapping and user confirmation exist. A separate capability store would overlap | P2. Ask for situational evidence and follow up on gaps | Implemented in JD–Evidence Mapping and the existing evidence library. O3 | Evidence reuse, coverage |
| F06 Material regression | Extension. Saved snapshots are immutable; comparison was missing | P1. Compare selections and wording; flag dropped, stale, rejected, unapproved or suspicious claims | Structured draft audit, version comparison and omission reasons. E3–E5 | Regression detection, consistency |
| F07 Recruitment protocols | Partial. Market templates and JD priorities exist | P3. Typed opportunity override and deterministic format/limit checks | Extend current materials export without another template system. O4 | Preparation time |
| F08 Career communication | New. Feedback notes cover some context | P3. Track purpose, resolved questions, evidence, follow-ups and referee consent | Private records in existing opportunity view. O5 | Open decision questions |
| F09 Bidirectional fit | New. Existing coverage concerns employer requirements | P2. Record candidate priorities, hard constraints, evidence, unknowns and trade-offs | Implemented in Candidate fit using shared priorities and per-role assessments. O6 | Open decision questions |
| F10 Fragmented assets | Extension. Documents already draw from one ledger | P1. Evidence permissions and cross-material checks. P3. Channel-specific selection and asset inventory | Internal/application/public audiences and latest-version consistency audit. E5–E6. Future O7 | Reuse, consistency |
| F11 Parallel opportunities | Partial. Pipeline and multiple opportunities exist | P3. Add dated actions, rough effort and conflicts | Extend pipeline with actionable planning. O8 | Preparation time, open questions |
| F12 Workflow learning | Partial. Feedback exists. Reconstructing missing history would be unnecessary | P1. Define measurement and unknown treatment. P3. Add private prospective retrospective | No retrospective figures manufactured. O9 | All metrics in evaluation protocol |

P1 is the evidence trust baseline, and P2 is on the decisions review branch. P3 order is lifecycle, communication and requirements, then asset/planning/retrospective extensions. A standalone strategy skill becomes useful once planning and retrospective tasks have stable contracts.

[Evidence acceptance cases](../evaluation/evidence-regression-cases.md) · [Workflow cases and metrics](../evaluation/application-workflow-cases.md)
