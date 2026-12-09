# Cross-industry discovery evaluation protocol

English · [简体中文](../zh-CN/cross-industry-protocol.md)

This is a prospective protocol. The project has a synthetic workflow demonstration and no measured real-world effect. Keep actual enquiries, candidate evidence, compensation records and result rows outside the repository. Publish only independently synthetic examples or disclosure-approved aggregates.

## Paired discovery run

1. Before searching, record the candidate’s prior known role families, target geography, seniority and date window, and choose the authorized source list. Lock one small set of reviewed evidence IDs and list the confirmed or unknown hard constraints. Capture original language and source location.
2. Give baseline and capability arms the same sources, time window, review-time cap, and maximum number of results per query. Baseline uses the participant’s usual degree and role labels. The capability arm derives search terms from verified actions, methods, and outcomes, and includes alternative field vocabulary. Record the actual query, timestamp, result rank and arm. Rotate search order on repeated trials where feasible. Use a common frozen advert export to isolate retrieval logic from changing rankings.
3. Save the employer advert locator, date and atomic requirement quotes. Deduplicate by canonical requisition ID, falling back to employer/title/location where needed. Retain labels for baseline-only, capability-only and shared adverts. Use blinded or arm-independent human adjudication where feasible.
4. Judge relevance, mandatory eligibility and evidence quality separately. A relevant role has substantive overlap that the reviewer can explain against verified evidence. A known material blocker, unknown gate or expired listing is logged separately. Flag incorrect claims about domain experience as false positive mappings even if the role is relevant. Candidate confirmation is required for a verified gap or newly asserted personal work.
5. Record active search and review minutes separately, plus interruptions and missing data. Record any role family not on the prior-known list, but only label it new to the candidate after confirmation. Review false positives and missed roles from both arms before revising query templates.

For a private spreadsheet or notes, use one row per unique advert plus one row per mapped requirement where relevant. Minimum advert fields are `trial_id`, `arm`, `query`, `checked_on`, `source_locator`, `requisition_key`, `field_and_level`, `new_to_candidate`, `relevance`, `eligibility`, `next_action`, `review_minutes`. Add `requirement_quote`, `evidence_ids`, `reason`, `limits` and `review_state` for mapping rows. Pay observations add `source_type`, `period`, `level`, `geography`, `scope`, `currency`, `component` and `value` or `unknown`.

## Measures and limits

| Measure | Calculation and observations |
| --- | --- |
| Incremental relevant opportunities | Capability-only relevant unique vacancies and baseline-only relevant unique vacancies. Report eligibility `met/unmet/unknown` counts and newly learned role families separately. Use the fixed search and time budgets when comparing arms |
| Invalid opportunities and mapping false positives | Invalid or irrelevant records / reviewed unique ads per arm. Separately report unsupported positive mappings / reviewed positive mappings. Log false negatives against the frozen corpus when a reference set exists |
| Hard-gate identification | Correct identification and state / adjudicated explicit mandatory gates. Report missed gates and false gatings of preferences. Retain unknown when the authoritative advert or candidate evidence cannot resolve the state |
| Evidence traceability | Positive mappings with original advert locator and quote, valid evidence ID, reason, limits and recorded review / positive mappings audited. Resolve both locators on a fixed audit sample |
| Review effort | Active minutes per arm and per adjudicated advert, plus minutes to complete a comparison. Track incomplete runs separately |
| First-time visitor comprehension | Using the synthetic demo, have participants explain why one role appeared, which item blocks application, what a higher pre-tax balance means and what a simulated artifact changes. Score each against prewritten answers and retain misconceptions. Track task completion without coaching and time spent. Use opt-in collection and no actual candidate data |
| Bilingual equivalence | Compare identical scenario inputs, IDs, branches and outcome classifications in both locales. Review English source quotes and Chinese wording for equivalent claim scope, especially uncertainty and gates |

Record query-window, geography and employer bias, known search engine personalization, role and pay seniority differences, binning choices and reviewer agreement. Missing historical or interval data stays unknown. The founder pilot is a single-person, prospective comparison. It cannot establish general effectiveness or isolate employment outcomes.
