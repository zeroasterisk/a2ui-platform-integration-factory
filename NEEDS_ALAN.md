# Needs Alan

1. **Targets discussion (not urgent).** We need to agree on the backlog fit criteria and the candidate list (README §4). We also need a decision on Vercel json-render and Thesys OpenUI: track them or leave them out. The cron should not promote any backlog target without your go-ahead.

2. **Upstream A2UI fix for zod 4 (blocks Paseo).** `web_core` reference-map/ref-fields/generic-binder read `_def.typeName`, so zod 4 hosts fail `parseResponse` (44/80 vs 76/80; 5 processor errors). Proof: `spikes/zod4-rn/README.md`. All 3 remaining asks (ask 3 `update=true` landed in `#4692` / `@a2ui/agent` 0.4.0) already have open upstream PRs on `a2ui-project/a2ui`, none merged yet:
   - **URGENT release warning (2026-12-18):** Release prep PR `#4897` (opened today by `@yjbanov`, 0 human comments) targets `@a2ui/web_core@0.19.0` from `1dec625a0` and **explicitly includes dependabot `#4847`** (`"zod": "^4.6.6"` in 7 TS `package.json`s while `web_core` still reads `_def.typeName` ×4 and monorepo CI masks it via root `resolutions.zod: "^3.25.76"`). Merging/publishing `#4897` without reverting `#4847` or landing `#4884` / `zod/v3` will break downstream npm installs.
   - (a) zod 4 support: open PR `#4884` (zod/v4 internals accepting zod 3 + 4 catalogs, conflicting; maintainer asked for rebase today) or `zod/v3` stopgap (`#4192`, restores 76/80 with 0 errors);
   - (b) lit-free `catalogs/basic/v1` API subpath: open PR `#4239` (MERGEABLE, `REVIEW_REQUIRED`);
   - (c) browser/RN-safe `@a2ui/agent` entry without `fs`/`path`: open PR `#4481` (CONFLICTING, `REVIEW_REQUIRED`; with `fs` isolated, Paseo's `hermesc` compiles cleanly, `spikes/paseo-hermes/`).
   **Re-checked 2026-12-19 on A2UI `main` `1ff5fdafe` / npm `@a2ui/agent` 0.4.0 / `web_core` 0.18.0: all 3 remain open on `main` (`#4897` still open, 0 comments; TS macros also open in `#4541`/`#4542`).** OK to comment on `#4897` immediately (flagging `#4847`), and nudge `#4884`/`#4239`/`#4481`? Until then Paseo stays blocked on the renderer/catalog.

3. **CopilotKit alignment contact (Phase 5c gate).** Draft: `docs/plans/copilotkit-alignment.md` §5, with 4 asks: Express in a package (today it's examples only, compiled by Python), the `web_core` 0.16 bump, shared conformance data, and co-signing the #2 upstream asks. Do you want to raise this with CopilotKit, change the asks, or park 5c? The cron won't contact them.
