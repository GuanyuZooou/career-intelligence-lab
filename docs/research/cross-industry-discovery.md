# Cross-industry discovery design and implementation

English · [简体中文](../zh-CN/cross-industry-discovery.md)

## Baseline and gaps

The audit used the Phase 3 production merge `c36ce9d`. It reviewed both READMEs, the product and field-study documents, the v5 contract, the four skills, the public entry points, the local workbench and CLI, the existing tests and the Pages workflow. The workbench uses a private file and revision-matched writes. The static build is allowlisted and carries only synthetic demonstrations. Neither boundary requires a migration for this release.

| Area | Existing or overlapping | Delivered and remaining |
| --- | --- | --- |
| A · Capability discovery | Leads, dated sources and role research exist. Search terms and advert retrieval are agent-led | Delivered a paired search replay with selected evidence and one fixed corpus. The four roles have dated source locators. Prospective query runs and tracking previously unknown roles use the research protocol. Automated retrieval remains open |
| B · Cross-industry mapping | The Evidence Ledger is already shared across opportunities. Mapping distinguishers, human review and translations already exist | Reused canonical IDs and requirement rows across four sectors. Added a display-only employer gate and requirement limits, source and next action for the case. Private eligibility data can begin in Research without a new schema |
| C · Labour market valuation | Candidate fit can record a compensation threshold and sources. Numeric path comparison is new | Delivered a GBP scenario with base, bonus, living costs, learning cost, deductions, hours and a 1–5 year horizon. Actual pay source collection and normalization remain a private pilot |
| D · Skill investment | Missing evidence, genuine gaps and verification interviews exist | Demonstrated one test project against multiple requirements. Its output is a proposed artifact for review. A general investment inventory and habit tracker remain out of scope |
| E · Mobility and decisions | Candidate Fit already keeps user priorities and constraints separate from employer requirements | Delivered comparison by financial headroom, hours or qualitative mobility. The demo uses no weighted composite or hiring probability. More extensive path transitions and individual priorities belong in the private pilot |
| F · Positioning | Materials already supports immutable versions, evidence selection, audience disclosure, and CV/portfolio channels | Delivered role-specific positioning prompts, a stable cross-industry LinkedIn angle and portfolio evidence IDs. The local Materials flow owns draft generation and review. No additional CV format or claim store was needed |
| G · Channels | Research, Plan and Materials already cover provenance, communications, actions and instructions | Delivered a synthetic channel example with provenance and confirmed or unresolved referral information. Private agent guidance reuses Research, Plan and Materials. A typed private channel lifecycle is deferred until repeated demand is observed |

## Architecture decisions

- The featured cross-industry case on the homepage compares both searches on the same fictional vacancies using the explorer’s own matching logic. It links directly to the evidence behind the finance example. The homepage leads with the broader career support product. The six-step guide and research journal cross-link at the search method, evidence and limitations. The job-matching and workspace previews remain available. The journal credits the creator’s research and product decisions and documents the use of Codex during development.
- The case compiles a synthetic v5 workspace and a small case-specific overlay. The workspace contains original requirement and evidence IDs, mapping rationale and review status. The overlay contains advert excerpts and locators, example employer gates, role-specific context, assumptions and channel notes. `mappingRows` remains authoritative for which evidence is eligible. Both locales share IDs and match types. The Chinese view can expose the English source requirement. Neither the public code nor the build reads the private workspace.
- For the replay, discipline search matches a curated field tag. Capability search surfaces a role if at least one reviewed requirement has a verified link to selected evidence. Three illustrative roles may appear only in the capability results. This is a demonstration of the mechanism on a designed corpus. A live experiment must apply explicit search queries and do independent suitability and eligibility review. Only call a candidate eligible when the actual requirement and candidate evidence support that conclusion.
- Scenario amounts are nominal, GBP and constant per year. Gross is years × (base + bonus). Before-tax headroom subtracts recurring living cost and one-off learning cost. After-deductions balance uses only deductions supplied by the visitor. A missing value propagates to each dependent result. Rates, equity, promotion, discounting and take-home pay calculations are outside the slice. A narrower priority focuses the comparison and keeps hypothetical mobility qualitative.
- Use job tasks, methods and outcomes as query bridges. Public taxonomies can suggest alternatives. O*NET exposes task, software and transferable-skill descriptions and ESCO provides a multilingual occupation/skill vocabulary. Neither establishes a candidate’s experience or suitability for a specific advert. [O*NET search](https://www.onetonline.org/skills/soft/) · [ESCO](https://esco.ec.europa.eu/en/about-esco/what-esco)
- Record each real pay component with source type, URL or locator, observation date, currency, geography, grade, working hours and sample scope. Store employer listings, third-party or official benchmarks and user scenarios as distinct observations. Compare on the stated definition of annual or hourly pay. Official earnings aggregates describe a measured group, so use a comparable filter and retain the reference period and eligibility. The demo ships no benchmark values. [ONS ASHE](https://www.ons.gov.uk/surveys/informationforbusinesses/businesssurveys/annualsurveyofhoursandearningsashe)

## Implementation and acceptance

| Trace | Product path | Check |
| --- | --- | --- |
| A → C1/C2 | Choose evidence and compare two searches | Remove an evidence item, replay and explain which role changes. Unreviewed links cannot introduce a verified capability |
| B/G → C1/C3 | Inspect a role and select an action | Check an original requirement, stable ID and scope. The finance example is discoverable and has an unmet gate. Use an actual source for a channel assumption |
| C/E → C4/C5 | Edit assumptions and focus a priority | Test unknown, observed zero, a one-off cost, two horizons and a qualitative mobility view |
| D/F → C6 | Preview a skill artifact and different positioning | Show three roles with work to review. Keep the hard gate and domain gap, and reuse evidence IDs in the plan |
| Privacy → C7 | Build allowlisted assets and open the public case | Reject private-mode input, workspace operation records and nonsynthetic market inputs to the bundled case |

The acceptance rules are in [automated discovery tests](../../tests/discovery.test.mjs). See the [reproducible protocol](../evaluation/cross-industry-protocol.md) for prospective measures and [the public research article](../../site/journal.html) for the visitor-facing version.

All 43 automated tests passed, including the existing v1–v5 workbench, material and publication checks. Chromium exercised every case step, changing the capability set, source quote and gate in both locales, numeric and unknown scenarios, skill investment and channel plans. The Pages build ran on its simulated repository subpath with both languages at 320px. The existing evidence demo, operations preview and a synthetic local workspace also loaded successfully. The four skill definitions passed validation.

## Priority after review

1. P1 · Run the paired search on a private, dated advertised corpus. Capture which new roles were relevant, eligible, uncertain or false matches. Use actual advert and market sources to test whether structured records are worth storing in v5’s successor.
2. P1 · Carry the first reviewed findings through Research, JD Mapping, Candidate Fit, Plan, and channel-specific Materials. Check an offer or benchmark using like-for-like location and level and explicit working hours where available.
3. P2 · Validate more skill investments and mobility scenarios. Test first-time visitor comprehension with opt-in synthetic tasks. Publish only reviewed aggregate or synthetic findings. The research hypothesis remains untested in the field.
