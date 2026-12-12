# Needs Alan

1. **Targets discussion (not urgent).** We need to agree on the backlog fit criteria and the candidate list (README §4). We also need a decision on Vercel json-render and Thesys OpenUI: track them or leave them out. The cron should not promote any backlog target without your go-ahead.

2. **Upstream A2UI fix for zod 4 (blocks Paseo).** `web_core` reference-map/ref-fields/generic-binder read `_def.typeName`, so zod 4 hosts fail `parseResponse` (44/80 vs 76/80; 5 processor errors). Proof: `spikes/zod4-rn/README.md`. Proposed fix: open an issue + PR on a2ui-project/a2ui with 3 remaining asks (original ask 3, `surface("<id>", update=true)` in `EXPRESS_RULES`, landed upstream in `#4692` / `@a2ui/agent` 0.4.0):
   - (a) switch `web_core` to `import ... from 'zod/v3'` (works on zod 3.25 and 4; restores 76/80 with 0 errors; related: #3812/#3825);
   - (b) add a lit-free `catalogs/basic/v1` APIs subpath (the barrel still re-exports the Lit `markdown` directive; `#4502` isolated Lit from `@a2ui/react`, not `catalogs/basic/v1`);
   - (c) add a browser/RN-safe `@a2ui/agent` entry such as `@a2ui/agent/client` without `fs` (`.` still reaches `FileSystemCatalogProvider` and `skill/`, which Paseo's plugin compiler hard-rejects; with that patched, Paseo's `hermesc` compiles cleanly, `spikes/paseo-hermes/`).
   **Re-checked 2026-12-12 on the new npm release `@a2ui/agent` 0.4.0 / `web_core` 0.18.0 (`main` `fa271470`): these 3 asks remain open.** OK to file? Until then Paseo stays blocked on the renderer/catalog.

3. **CopilotKit alignment contact (Phase 5c gate).** Draft: `docs/plans/copilotkit-alignment.md` §5, with 4 asks: Express in a package (today it's examples only, compiled by Python), the `web_core` 0.16 bump, shared conformance data, and co-signing the #2 upstream asks. Do you want to raise this with CopilotKit, change the asks, or park 5c? The cron won't contact them.
