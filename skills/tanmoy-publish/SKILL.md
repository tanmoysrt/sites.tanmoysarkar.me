---
name: tanmoy-publish
description: "Tanmoy's own publishing skill: where and how to publish a page or a Marp deck on sites.tanmoysarkar.me (the LLM dumpyard). Use it when the user asks to publish, put on the site or dumpyard, or share as a page. Make the page itself with dot:artifact."
---

# Publish to sites.tanmoysarkar.me

This skill says where a page goes and how to publish it. How a page looks comes from dot:artifact: MDX built by its kit. When the user asks for another design for one page, follow the user's choice for that page.

The archive is the repository `tanmoysrt/sites.tanmoysarkar.me`, branch `main`. In a checkout, also read `AGENTS.md` and `llms.txt`.

## Non-negotiables

- Publish only when the user asks for it.
- Make each page with dot:artifact. Do not write page CSS or a custom layout, unless the user asks for another design.
- Never publish PII. Remove private names, contact details, addresses, IDs and personal records from `raw/` and the built page. Ask the user about unexplained high-entropy data, such as a token-like string, an encoded blob or a binary. Leave it out until the user confirms that it is safe. `.gitignore` is not a security check.
- Publish with the GitHub CLI. Do not use raw token-based HTTP requests.
- Confirm that the public URL works before you report success.

## Where

| Kind | Section | Use for |
| --- | --- | --- |
| Plan | `plans/<slug>/` | Project plans and designs |
| Guide | `learning/<slug>/` | Guides and explanations |
| Research | `research/<slug>/` | Reports and comparisons with a conclusion |
| Demo | `demos/<slug>/` | Small static sites and interactive examples |

- Use a lowercase kebab-case slug.
- Keep the source in `raw/<section>/<slug>/`: `page.mdx` and its images. Put the built page in `<section>/<slug>/index.html`. Commit both together.
- Build the page from the checkout root:

  ```sh
  dotkit artifact build raw/<section>/<slug>/page.mdx -o <section>/<slug>/index.html \
    --crumb "sites.tanmoysarkar.me=/" --crumb "<Section>=/<section>/"
  ```

- A demo can have its own HTML, CSS and scripts, because it is interactive. Keep its assets in its folder, with relative paths.
- For a state chart, write Pele `stateDiagram-v2` in the MDX and follow dot:state-chart.

## Decks

Prefer a deck for learning material when a long page would make the order hard to follow. Honor an explicit request for a page. When the format is unclear and the choice matters, ask: "Would you like a page or a slideshow?"

- Use Marp. Keep the Markdown at `raw/<section>/<slug>/slides.md` and its assets at `raw/<section>/<slug>/assets/`. Set `marp: true` and a `title` in the frontmatter.
- Check `marp --version`. When Marp CLI is missing, ask the user to install it with `npm install -g @marp-team/marp-cli`.
- Build with `npm run build:deck -- <section> <slug>`. Commit the source and the output together.
- Keep slides calm: a white canvas, dark sans text, thin lines, much empty space and little color. Put one idea on each slide, with short labels.
- Start with the plain case, then add one layer at a time. Highlight each changed value or path. For a flow, use the same diagram on a few slides and change one step at a time.
- Keep each slide title at the same top position. Center a question or section slide.
- Use a Marp transition only when it makes the order clearer. Honor reduced motion.

## Publish

1. Review each new or changed file in `raw/` and in the built output for PII and secrets.
2. Run `gh auth status`.
3. In a checkout (`gh repo clone tanmoysrt/sites.tanmoysarkar.me`), pull `main`, add the source and the built page, commit and push.
4. Wait for the Pages workflow. Then open the public URL, such as `https://sites.tanmoysarkar.me/plans/<slug>/`, and confirm that it works.
