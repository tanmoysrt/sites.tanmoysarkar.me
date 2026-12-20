# Mirage design artifact

Design snapshot dated 2026-12-20, through decisions D001–D178. This page describes a product contract. It does not document an implemented simulator. One product decision remains open. Backend proof checks remain deferred.

Edit `page.mdx`, then run from the archive root:

```sh
dotkit artifact check raw/plans/mirage-design/page.mdx
dotkit artifact build raw/plans/mirage-design/page.mdx -o plans/mirage-design/index.html
```

The dot artifact kit compiles Markdown, components, and Mermaid diagrams to one self-contained HTML page. No custom page CSS or remote runtime dependency is needed.

Source inputs: the Mirage CLI design, JSON output contract, provisioning design, and the append-only decision log through D178. Full command and output references are embedded in expandable sections of the MDX source.
