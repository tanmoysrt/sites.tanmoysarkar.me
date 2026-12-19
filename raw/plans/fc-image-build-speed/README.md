# Diagram source

The page source is `page.mdx` in this folder. Build it from the repository root with `dotkit artifact build raw/plans/fc-image-build-speed/page.mdx -o plans/fc-image-build-speed/index.html --crumb "sites.tanmoysarkar.me=/" --crumb "Plans=/plans/"`.

The PNG diagrams come from these scripts, made with the box kit of the dot `diagram` skill (roughjs).

Build: set the import path in each script to your copy of `diagram/scripts/boxes.mjs`, then run `node before.mjs`, `node after.mjs` and `node sched.mjs`. Keep the PNG files next to `page.mdx`. The build puts them into the page.
