# Mirage - Bare metal simulator

Final product requirements and design, dated 2026-12-20. This is an engineering specification. The simulator is not implemented. Backend mechanisms and verification checks are identified in the page.

Edit `page.mdx`, then run from the archive root:

```sh
dotkit artifact check raw/plans/mirage-design/page.mdx
dotkit artifact build raw/plans/mirage-design/page.mdx -o plans/mirage-design/index.html
cp -R raw/plans/mirage-design/references plans/mirage-design/
```

The dot artifact kit builds one self-contained HTML page. The references folder contains the CLI, JSON, provisioning specifications, and decision file. Copy it with the HTML output. The main page contains the final design. The decision file preserves historical context.
