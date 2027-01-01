# Repository instructions for agents

When creating or publishing an artifact for this site, read `skills/tanmoy-publish/SKILL.md` and `llms.txt` first. Write each page as `raw/<section>/<slug>/page.mdx` and build it with the dot artifact kit (`dotkit artifact build`). For a state chart, also read `skills/tanmoy-state-chart/SKILL.md`. Keep the root site minimal and light. Use Marp for presentations.

A locked page is encrypted in `p/<id>/`. Never put its source, title or key in another file or in a commit message. Use `npm run lock` and `npm run unlock`, as the skill says.

Before any push or GitHub API upload, review every new or changed source and generated file. Never publish PII, including private names, contact details, addresses, IDs, or personal records; remove it from both `raw/` and the published page. If a file contains unexplained high-entropy data, such as a token-like string, encoded blob, or binary, ask the user what it is before publishing. Leave it out until confirmed safe. The files in `p/` are encrypted by `npm run lock`, so they are expected. Generated assets still need this review. `.gitignore` is not a security check.
