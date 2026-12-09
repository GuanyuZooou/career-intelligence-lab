# Internationalisation and opt-in usability design

English · [简体中文](zh-CN/i18n-and-usability.md)

## One product, four language choices

| Choice | Storage | Effect |
| --- | --- | --- |
| Interface | Browser storage on the current origin. A shared URL can use `?lang=zh-CN` or `?lang=en` | Localises the public site, quickstart, workbench, controls and accessible names. In the public demos, switching preserves the current page, selections and scenario inputs. Public research and documentation links follow the interface language |
| Source | Workspace default and original record tags | Labels new evidence, opportunity JDs and research notes. Existing authored text stays in its recorded language |
| Analysis report | Workspace setting | Localises the Markdown report and analytical labels. Verified alternate findings are used with the original excerpts available for review |
| Application | Workspace default with a per-draft override | Determines claim language and Markdown headings. Each saved version retains its choices and source wording |

The HTML, shared engine and English schema are the same for both locales. Use plain English defaults and add Simplified Chinese wording in [the catalogue](../site/zh-CN.mjs). Static text uses `data-i18n` and accessible names can use `data-i18n-aria`. Dynamic copy uses the same messages. Use whole sentences with named substitutions for numbers and labels. User-authored text always passes through as data. The [canonical synthetic case](../site/case.json) holds records and reviewed alternate wording. Its [Chinese overlay](../site/case-localization.mjs) localises the scenario while preserving the original IDs, classifications and decision rules.

### Hiring-market templates

Market and document language are separate. A UK application can use Chinese review wording, and a mainland China draft can use English. The market affects how reviewed evidence is organised:

- **UK:** Support criterion-led evidence for person specifications where the employer requests a supporting statement. [University of Oxford application guidance](https://www.ox.ac.uk/about/jobs/explore-our-careers/applications-process/how-to-apply)
- **US:** Use résumé terminology, foreground evidenced accomplishments and offer a cover-letter outline organised around contributions. [MIT guidance on résumé accomplishments](https://capd.mit.edu/resources/resumes-writing-about-your-skills/) · [MIT cover-letter guidance](https://capd.mit.edu/channels/cover-letters/)
- **Mainland China:** Give project experience its own headings and include the candidate's contribution and documented results. [China College Students Online résumé guidance](https://dxs.moe.gov.cn/zx/a/jobs_syzd/220314/1749650.shtml)

These are editor defaults. Follow the specific employer's instructions. Do not add a photo, personal attributes, numerical results, qualification equivalents or leadership claims without relevant authorization, instructions and evidence. Agents can propose context-sensitive wording, and people check it against the original. The deterministic exporter never translates freely authored text on its own.

## Future usability pilot

Use a separate, optional study mode limited to synthetic fixtures. Participation should be off by default and unnecessary for any product feature. Explain the study owner, tasks, fields and deletion schedule before asking for consent.

1. Offer equivalent synthetic tasks in both languages. Ask the participant to locate a source, separate a genuine gap from missing evidence, and create a cross-language draft.
2. Record only an explicit completion response, optional coarse time band and optional difficulty rating for the selected synthetic task. Suggested fields are `studyVersion`, `taskId`, `uiLocale`, `completion`, `timeBand` and `difficulty`. A participant can omit optional fields and preview the exact payload.
3. Use a local export first. Offer a separate confirmation before any submission if a study channel is later introduced. The collection side should accept only the approved fields and documented values. Exclude private files, free text, contact details, application outcomes, employer names, IDs that track people, URLs and raw timings. The submission service must avoid retaining request logs that could identify participants.
4. Compare task completion, confusion points and coarse time between locales. Use moderated synthetic sessions for qualitative observations with separate consent. Report only aggregated cohorts large enough to avoid disclosure. Set an explicit retention period, for example 30 days for raw payloads, and a withdrawal window before aggregation.

This release contains the plan and a guide section. It has no study endpoint, telemetry or background event log. Personal interview feedback in the local workbench serves the candidate's own iteration.
