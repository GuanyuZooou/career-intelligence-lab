# Validation and release

English · [简体中文](zh-CN/validation-and-release.md)

```sh
npm test
npm run build
npm start
npm start -- --port 4174 --source-language zh-CN
```

| Acceptance case | Expected |
| --- | --- |
| Discovery and matching | The advertised example covers 2/5 requirements. The inferred funding lead covers 2/3. IDs, classifications and counts match in both languages |
| Verification | Unknown source, malformed dates, orphan IDs and unconfirmed gaps are rejected. A reviewed latent mapping enters a new version while the old version remains intact |
| Bilingual application | Chinese-source evidence yields English claims and English-source evidence yields Chinese claims. Original wording and source IDs remain in the private ledger |
| Language controls | UI setting persists between home and quickstart. Source default, report language, document language and market are independently selectable |
| Translation review | Pending or edited translations do not contribute to the application draft until verified. Source-language output and evidence coverage remain available |
| Market adaptation | UK supporting statements follow criteria, US résumé drafts lead with accomplishments, and mainland China CV drafts give project contributions their own heading |
| Existing files | v1 originals migrate to unspecified language in memory and old materials retain their previous wording |
| Storage | Feedback, stage and version updates survive reload. Revision conflicts and locks reject stale writes |
| Public artifact | A fixed allowlist includes the shared locale modules and synthetic case only. Build rejects unexpected output files or a private sample |

For manual browser verification, switch languages while looking at a requirement and open the quickstart in that language. In each source sandbox, create a draft in the opposite language, preview a report in the independent report language and review the original/translations in the ledger. Change market with language held constant to inspect the different draft structure. Verify keyboard navigation and narrow layouts.

The bilingual release passed 14 automated checks. Chromium also verified public language persistence, narrow layouts, an English report from Chinese-source records, both directions of draft generation, Markdown download, re-review after translation edits and preservation of an earlier version.

## GitHub Pages

1. Put the standalone product in its own GitHub repository. Check the files and commit history contain only product source and synthetic material.
2. Select **Settings → Pages → Build and deployment → GitHub Actions**. The [workflow](../.github/workflows/pages.yml) runs tests and builds the static artifact, then deploys from `main`. It supplies the repository name for source links. Pull requests build and test only.
3. Check the deployed home, quickstart, both interface languages and the absence of the private workspace/API. See [GitHub’s publishing configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

Use `npm run build -- --repo owner/repository` for local staging with GitHub links. The app’s synthetics-only build check complements manual inspection of anything added to the public allowlist.
