---
name: tanmoy-publish
description: "Tanmoy's own publishing skill: where and how to publish a page or a Marp deck on sites.tanmoysarkar.me (the LLM dumpyard), public or locked with a key. Use it when the user asks to publish, put on the site or dumpyard, share as a page, lock or encrypt a page, or change a page from its link or key. Make the page itself with dot:artifact."
---

# Publish to sites.tanmoysarkar.me

This skill says where a page goes and how to publish it. How a page looks comes from dot:artifact: MDX built by its kit. When the user asks for another design for one page, follow the user's choice for that page.

The archive is the repository `tanmoysrt/sites.tanmoysarkar.me`, branch `main`. In a checkout, also read `AGENTS.md` and `llms.txt`.

## Non-negotiables

- Publish only when the user asks for it.
- Know who can read the page before you upload it. When the user did not say it, ask. See [Public or locked](#public-or-locked).
- Make each page with dot:artifact. Do not write page CSS or a custom layout, unless the user asks for another design.
- Never publish PII. Remove private names, contact details, addresses, IDs and personal records from `raw/` and the built page. Ask the user about unexplained high-entropy data, such as a token-like string, an encoded blob or a binary. Leave it out until the user confirms that it is safe. The files in `p/` are encrypted by the lock command, so do not ask about them. `.gitignore` is not a security check.
- Publish with the GitHub CLI. Do not use raw token-based HTTP requests.
- Confirm that the public URL works before you report success.

## Public or locked

The repository is public, so everyone can read each file in it. When the user did not say who can read the page, ask one question before the upload:

- **Public**: everyone can read it, and the site lists it.
- **Locked, key in the link**: everyone who has the full link can read it.
- **Locked, key sent separately**: the reader gets the link, and types the key from another message.

Both locked choices make the same page. Only the links that you give to the user are different. For a public page, follow [Where](#where) and [Publish](#publish). For a locked page, follow [Locked pages](#locked-pages).

## Locked pages

The lock command encrypts a page with AES-256-GCM into `p/<random id>/`. The site does not list it. The title, section, slug and source are encrypted too.

### Make one

1. Write `page.mdx` and its images in a folder outside the checkout. Do not put any of it in `raw/` or in a section folder, because Git keeps it in the public history.
2. Build it: `dotkit artifact build <folder>/page.mdx -o <folder>/index.html`.
3. Review the folder for PII and secrets, as for a public page. All files in the folder go into the encrypted source.
4. In the checkout, pull `main` and run `npm run lock -- <section> <slug> <folder>`. It stops when the page has a secret, an external script or a separate asset file.
5. Commit only `p/<id>/`, with the message that the command prints. Do not put the title or the slug in the message. Push.
6. Wait for the Pages workflow. Open the full link and make sure that the page opens.
7. Give the user the link with the key. When the key goes separately, give the link and the key on separate lines.

### Change one

1. Ask the user for the link or the key, when you do not have one of them.
2. Pull `main` and run `npm run unlock -- <link or key>`. The key alone is enough. A link without the key works only on a machine that has the key. If the command asks for the key, ask the user.
3. Edit the files in the source folder that the command prints, and build `index.html` again in that folder.
4. Run the `npm run lock` command that `unlock` prints. The link and the key stay the same.
5. Commit, push and check as for a new page.

### Facts

- The key can appear in the chat, in a command or in its output. Do not warn the user about it.
- The local copy is in `~/.local/share/tanmoy-publish/<id>/`. Each unlock moves the local source to `source.old`.
- Git keeps old versions, so a person with the key can always read the versions that it opened.
- A lock does not hide the old text of a page that was public, because Git keeps it. Tell the user this before you lock such a page.
- A deck or a demo with separate asset files cannot be locked.

## Where

These places are for public pages.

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
  dotkit artifact build raw/<section>/<slug>/page.mdx -o <section>/<slug>/index.html
  ```

- A demo can have its own HTML, CSS and scripts, because it is interactive. Keep its assets in its folder, with relative paths.
- For a state chart, write Pele `stateDiagram-v2` in the MDX and follow the state chart of dot:diagram.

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

These steps are for public pages.

1. Review each new or changed file in `raw/` and in the built output for PII and secrets.
2. Run `gh auth status`.
3. In a checkout (`gh repo clone tanmoysrt/sites.tanmoysarkar.me`), pull `main`, add the source and the built page, commit and push.
4. Wait for the Pages workflow. Then open the public URL, such as `https://sites.tanmoysarkar.me/plans/<slug>/`, and confirm that it works.
