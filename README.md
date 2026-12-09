# Career Intelligence Lab

English · [简体中文](README.zh-CN.md)

Career Intelligence Lab helps researchers, engineers and other candidates understand what they can offer, find out more about roles and employers, and decide where to spend their time. It is an open-source workspace that runs on your computer in English and Simplified Chinese. Use the same evidence to prepare applications, organise follow-ups and learn from what happens.

## Choose where to start

- **See how evidence helps.** Follow a fictional candidate and check what her work supports for one role. [Try an example](https://guanyuzooou.github.io/career-intelligence-lab/?lang=en#demo)
- **Explore an unfamiliar direction.** The cross-industry case compares two searches and helps you consider entry requirements, costs and skills. [Try the cross-industry case](https://guanyuzooou.github.io/career-intelligence-lab/explore.html?lang=en)
- **Use it for your own search.** Start with a fictional file, then make a separate local file when you are ready. [Getting started](https://guanyuzooou.github.io/career-intelligence-lab/guide.html?lang=en#quickstart)

## Quickstart

Use Node.js 22 or newer. No package installation, model key or account is needed to run the app.

```sh
npm start
```

Open the public demo and local workspace URLs printed in the terminal. A new temporary file holds the synthetic candidate for each run. In the header, choose **English** or **简体中文**. The browser remembers this preference across pages on the same origin.

Try one task in the local example. Check a role’s requirements against the candidate’s work, reschedule an overlapping action in **Pipeline**, or review a draft in **Materials**. To practise with Chinese source records and create an English draft, run the following command and select English in Materials. The default English source example also supports a Chinese draft.

```sh
npm start -- --source-language zh-CN
```

## Private workspace

Create the data file outside the product repository. Use an unsynced folder if you want it to stay on this machine. Substitute an absolute path in an existing directory.

```sh
node tools/career.mjs init --data "/path/to/private/career.json" --source-language en
node tools/career.mjs serve --data "/path/to/private/career.json"
```

Choose default source language, analysis report language, document language and target market in **Settings**. Source records can override the default. Add and check a translation against the original before using it in a cross-language draft. The app stores the original claim, evidence ID and original source alongside its reviewed wording.

In **Evidence library**, open **Facts, wording and disclosure** to record counting scope, lock verified facts, capture corrections and review wording. In **Materials**, choose an audience, record deliberate omissions, then compare versions or inspect a shareable copy. Older workspaces save as version 5. Keep a copy of the old file if you plan to switch back to an older app version.

In **Research**, record hypotheses with supporting and opposing sources. Start a capability interview from an unresolved JD requirement. In **Candidate fit**, define thresholds for the opportunities you are considering and keep unmet hard constraints separate from unknowns.

Use **Plan** for dated stage changes, actions and private communications. **Materials** keeps application rules and each channel’s selected version with the evidence ledger. **Feedback** links a prospective retrospective to its feedback and material versions. Blank historical observations remain unknown.

The app writes one UTF-8 JSON file via a loopback service. Cloud-backed agents may send file content they read to their model provider. The app itself has no model calls, telemetry or background upload.

## Agent Skills

Open this project in Codex or copy the full skill directories under `.agents/skills/` into a private workspace’s own `.agents/skills/`. Give the agent the authorized data path and read access to the product CLI. For Claude Code, the documented location is `.claude/skills/` and invocation uses slash commands. Claude Code runtime testing is pending.

| Skill | Use |
| --- | --- |
| [`$career-research`](.agents/skills/career-research/SKILL.md) | Track public openings, project leads and dated sources |
| [`$career-evidence`](.agents/skills/career-evidence/SKILL.md) | Map each requirement and propose verified wording in either language |
| [`$career-application`](.agents/skills/career-application/SKILL.md) | Prepare drafts for a chosen language and market and record feedback |
| [`$career-strategy`](.agents/skills/career-strategy/SKILL.md) | Compare priorities, plan work across opportunities and record retrospectives |

Example: “Use `$career-evidence` with the authorized synthetic JSON. Review the five Thermal Systems Engineer requirements in English. Quote the original Chinese evidence, preserve evidence IDs and ask any verification questions. Show the proposal before editing the file.”

## Documentation

- [Product requirements and roadmap](docs/product.md)
- [Research and architecture decisions](docs/research-and-design.md)
- [Data contract, migration and agent handoff](docs/workspace.md)
- [Internationalisation and opt-in usability design](docs/i18n-and-usability.md)
- [Validation and GitHub Pages release](docs/validation-and-release.md)
- [Founder study and friction-to-feature map](docs/research/founder-field-study.md)
- [Phase 1 acceptance cases](docs/evaluation/evidence-regression-cases.md) and [workflow measurement protocol](docs/evaluation/application-workflow-cases.md)
- [Phase 2 review and design](docs/research/phase-2.md)
- [Phase 3 workflows and acceptance](docs/research/phase-3.md)
- [Cross-industry discovery audit and design](docs/research/cross-industry-discovery.md) and [prospective evaluation protocol](docs/evaluation/cross-industry-protocol.md)
- [A practical guide to presenting public projects](docs/public-project-presentation.md)

Run `npm test` for the synthetic acceptance cases and `npm run build` for the static Pages artifact. Code and project documentation use the [MIT license](LICENSE).
