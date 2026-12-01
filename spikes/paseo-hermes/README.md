# Spike: A2UI client path through Paseo's real plugin compiler + Hermes (2026-12-01)

This spike closes the Argon phase-2b gaps 1/2/4 and the phase-3 "Metro + Hermes" condition, as far as a Linux sandbox allows.

## Key correction: plugin bundles never go through Metro
`paseo/packages/server/src/server/plugins/compiler-build.ts:346` builds plugin client bundles with esbuild: cjs, es2020, `platform: neutral`, `mainFields: [module, main]`, async lowered, `zod`/`react`/`react-native` external. The app then evaluates them **from source** in Hermes; the code comment says "Plugin client bundles bypass Metro". So "esbuild ≠ Metro" (Argon 2b) is moot for Paseo. The real gate is Paseo's own compiler plus Hermes, and that is what this spike runs.

## Setup
- `@a2ui/agent` 0.2.1, `@a2ui/web_core` 0.16.1, host `zod` 4.6.7.
- `compile.ts` calls Paseo's `compileDirectoryPlugin` on `plug/` (paseo `58d7a90c3`, via paseo's `tsx`).
- `plug/client/probe.ts`: `ExpressFormat.parseResponse` → `MessageProcessor` over the 78 non-error Express compile cases from A2UI conformance (`mkcases.mjs`).
- Hermes: Paseo's shipped `hermes-compiler` 250829098.0.17 `hermesc` (linux64).

## Results
1. **Paseo's compiler rejects `@a2ui/agent` as published (new blocker).** `error: Node module cannot be imported into the plugin client bundle: fs imported by @a2ui/agent/src/processor/catalog-providers.js`. The boundary plugin walks every import statically, without tree-shaking. The package has a single `.` export (the barrel), and the barrel re-exports `FileSystemCatalogProvider` and `skill/` (both import `fs`/`path`). Deep imports are blocked by `exports`. This is unchanged on A2UI `main` `cae6d4ee`.
   - Probe workaround (scratch copy only, `agent-index.patch`): drop the `skill/` re-export and stub `import * as fs` in `catalog-providers.js`. After that, the build succeeds.
   - Proper fix is upstream: a browser-safe entry (`@a2ui/agent/client` or an `exports` `browser`/`react-native` condition) that never reaches `fs`.
2. **Bundle:** 929,488 B raw / 216,260 B gzip. Lit / `customElements` / `window.`: 0. The only `document.` hits are a local variable named `document`. **Argon gap 1 (Lit via Metro) closed** for the real path.
3. **Hermes compile:** Paseo's `hermesc` compiles the bundle to bytecode with exit 0 and 0 errors (3 undeclared-global warnings: `setTimeout`, `clearTimeout`, `performance`, all present in RN). `-O0`: ~0.6 s, 1.32 MB `.hbc`. `-O`: 2.7 s, 1.05 MB (4-core sandbox, so not device numbers).
4. **Behaviour, run under node on the identical bundle with zod 4 as host `require`:** parse 41/78, MessageProcessor 0 errors on what parses. The failures are the known zod-4 orphan bug (`Component 'body' is not reachable from 'root'`), i.e. NEEDS_ALAN #2 ask 1, unchanged.
5. **Not measured: Hermes runtime / 50 ms parse budget (gap 4).** The only Linux Hermes VM available is jsvu Hermes 0.13 (2023), which rejects modern syntax (async, `catch{}`); there's no cmake to build a current one. A source-eval budget needs a device or emulator run. Paseo compiles plugins from source at runtime, so expect parse+compile cost on load. Mitigation stays: lazy-load the renderer, or the `a2ui_compile` server RPC fallback.

## Verdict
The Paseo client path is viable in Hermes syntax-wise and has no DOM deps. It is **blocked by two upstream issues**: zod 4 (`zod/v3`, known), and now `fs` reachable from the only `@a2ui/agent` entry. Runtime timing remains unverified until a device run.
