# Research and architecture decisions

English · [简体中文](zh-CN/research-and-design.md)

| Existing approach | What we take forward |
| --- | --- |
| [JobOps](https://github.com/DaKheera47/job-ops) | An end-to-end workflow reference for discovery and tracking. Use primary sources for MVP discovery. JobOps includes a Commons Clause and contributes no code to this project |
| [Job Application Tracker](https://github.com/waddington/job-application-tracker) | Use the stage board and portable record pattern. Keep the evidence and review model specific to this product |
| [Reactive Resume](https://github.com/Reactive-Resume/Reactive-Resume) and [OpenResume](https://github.com/xitanggg/open-resume) | Use dedicated layout tools downstream when needed. The MVP focuses on traceable Markdown drafts |
| [JSON Resume](https://jsonresume.org/schema) | A future export format for profile sections. The internal file must preserve source, review, translation and requirement relations |
| [Agent Skills](https://agentskills.io/specification) | Adopt its portable skill folder format. Codex discovers `.agents/skills/`. Claude Code documents `.claude/skills/` |
| [UKRI](https://www.ukri.org/what-we-do/what-we-have-funded/), [CORDIS](https://cordis.europa.eu/projects/en) and [EURAXESS](https://euraxess.ec.europa.eu/jobs/search) | Public research inputs. An award can support a project finding. Vacancy evidence needs a hiring source |

```mermaid
flowchart LR
  Site[Static public site] --> Fixture[Synthetic fixture and language overlay]
  Core[Shared evidence rules] --> Site
  Core --> App[Local browser workbench]
  Locale[Shared locale catalogue] --> Site
  Locale --> App
  Locale --> Core
  App --> CLI[Loopback and CLI]
  Agent[Authorized user agent] --> CLI
  CLI --> File[Private JSON outside repo]
```

1. **Use plain HTML, CSS, ES modules and Node.js.** GitHub Pages can serve the public allowlist at a repository subpath. The private application and its API run on loopback. There are no runtime packages.
2. **Keep one versioned JSON file.** It is inspectable and portable. The CLI and UI share validation, a lock, revision checks and material version protection. Consider SQLite once concurrency or file size warrants it.
3. **Use reviewed stage handoffs.** Research produces source records, mapping proposes claims or questions, user review enables drafting, and feedback updates the next step. An external orchestrator or model is optional.
4. **Keep localisation outside classification.** Interface strings, synthetic wording and market layout are separate from rules, IDs and the persisted record languages. See [the i18n contract](i18n-and-usability.md).

[Codex skill discovery](https://developers.openai.com/codex/skills) is the primary distribution target. The [Claude Code skill format](https://code.claude.com/docs/en/skills) is documented as compatible. A successful format check does not validate how an agent reasons over a real record.
