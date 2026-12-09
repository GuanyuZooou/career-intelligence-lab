# Product requirements and roadmap

English · [简体中文](zh-CN/product.md)

## Long-term purpose

Career Intelligence Lab supports people through career research and the decisions that follow. Its initial audience includes doctoral researchers moving into industry or applied research, engineers and other candidates who have useful experience but are unsure which roles fit or how to show what they can do.

## Questions the product helps answer

| User need | What the workspace helps them do |
| --- | --- |
| Understand what I can offer | Record what I did, what changed and where to check it |
| Explore opportunities | Find leads and learn what a role, team and employer actually ask for |
| Decide where to invest time | Compare demands, costs, personal priorities and unknowns |
| Get ready to act | Prepare applications, interviews, follow-ups and things to practise |
| Learn from what happens | Capture feedback and change the next decision or draft |

## Featured case and research boundaries

Cross-industry exploration is one way to answer the opportunity question. The public case compares two searches on the same fictional postings and lets people check the supporting evidence and entry requirements. It demonstrates the workflow. The [research protocol](evaluation/cross-industry-protocol.md) defines a future test on real vacancies. The [research journal](../site/journal.html) documents the question, approach, limits and creator contribution.

The public homepage starts with a person making a decision and gives visitors a choice of where to begin. Demos use fictional records. The private workspace, formal classifications, data contract and methods are available for people who need those details.

## Technical acceptance

| Workflow | MVP acceptance |
| --- | --- |
| Opportunity discovery | Distinguish an employer advert from a lead inferred from funding, projects or institutional changes |
| Opportunity intelligence | Record role, team, organisation, funding, business model and possible needs with dates, sources and status |
| Candidate profiling | Give each factual claim a stable ID, personal contribution, locator and review state |
| Evidence mapping | Preserve original requirements and priority. Distinguish direct, transferable and latent matches, verified gaps and missing evidence |
| Latent skill discovery | Require the candidate to confirm the inferred capability and its scope before exporting a claim |
| Application engineering | Generate versioned CV, statement, portfolio and interview drafts with source ledgers |
| Iteration | Record dated feedback and a testable next step. Keep earlier drafts |
| Bilingual release | The same workflow works in English and Simplified Chinese. Independently choose source, report, document and UI language. Keep IDs, counts and review rules the same |
| Local-first boundary | Publish a synthetic-only static demo and keep real records in a separate local file |

Coverage counts reviewed requirements with verified evidence. A separate draft check verifies that eligible evidence also has checked wording in the chosen document language.

## Roadmap

The evidence trust upgrade and its review gates follow the [friction register](research/friction-register.md). Phase 1 establishes evidence trust. Phase 2 extends opportunity interpretation, capability discovery and candidate-side fit. Phase 3 adds signal lifecycle, communications, application rules, assets, planning and retrospectives. Cross-industry discovery extends the same evidence model and compares discovery, entry gates, illustrative scenarios and next actions in the public case. Stage-specific acceptance and research priorities are in the [workflow evaluation protocol](evaluation/application-workflow-cases.md) and [cross-industry design](research/cross-industry-discovery.md).

1. **Runnable baseline.** Bilingual public demos and onboarding, local workbench, four Agent Skills and bidirectional synthetic tests. Provide market templates for UK, US and mainland China. Use user-entered or agent-proposed translations with candidate verification.
2. **Private pilot.** Use a small real opportunity set with explicit data access. Check source accuracy, coverage, false gap decisions, traceability after rewriting and review time. In a separate opt-in study, collect usability feedback on synthetic tasks only.
3. **Reusable release.** Test additional skill hosts and employment contexts. Prioritise source connectors, JSON Resume export or offline model integration only where pilots identify recurring work.

The baseline is single-user and uses on-demand research, not a crawler. It outputs review drafts and has no auto-apply, mail sync, hosted inference, collaborator access, PDF layout or attachment manager.
