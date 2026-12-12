# Spike 2b: zod 4 + RN-shaped bundle (2026-11-08)

Question (factory.md §29, Argon Phase 2): can a host that resolves `zod` to v4 (Paseo: `^4.4.3`) run `@a2ui/agent@0.1.0` + `@a2ui/web_core@0.15.0` Express parse → `MessageProcessor`, and does an RN-shaped bundle stay free of lit/DOM?

## Results (measured, `bash run.sh && bash variants.sh`)

Conformance: upstream `conformance/agent/express/compiler.yaml` (121 compile cases, A2UI `main` @ 078b3d5), each successful `createSurface` fed into a fresh `MessageProcessor`.

| zod resolved as | compile pass | MessageProcessor (64 cases) | `parseResponse` (72 non-error cases) | RN entry (basic catalog) |
|---|---|---|---|---|
| zod 3.25.76 (declared) | 115/121 | 0 errors, 0 throws | 68/72 | ✅ 1 surface |
| **zod 4.6.7 aliased** (Paseo) | 115/121 (same 6) | 0 errors, 0 throws | **46/72** (22 new "Component X is not reachable from 'root'") | ❌ `A2uiIntegrityError` orphaned `root_children_0` |
| zod 4.6.7 via `zod/v3` compat | 115/121 (same 6) | 0 errors, 0 throws | 68/72 | ✅ 1 surface |

The 4 `parseResponse` failures on zod 3 are data-model-only blocks with no surface (expected without a session).

- **zod 4 breaks the renderer-state topology check**, not compile or processing. `web_core/src/catalog/reference-map.ts` (9 sites) and `resolution/ref-fields.ts` (6 sites) walk `schema._def.typeName` (`'ZodArray'`, `'ZodObject'`, …). zod 4 has no `_def.typeName`, so child-ref discovery finds no children, and every nested component looks orphaned. Any real surface with children fails in `parseResponse`. zod 4 also adds catalog defaults on parse (`Column` → `justify:"start", align:"stretch"`).
- **Upstream fix (principle 2):** make `web_core` import `zod/v3`. Both `zod@3.25.x` and `zod@4.x` export `./v3`, so one change works on either host zod. Variant 3 proves it, with no other change. Related upstream threads (all open): issue #3812 (`error.errors` under zod 4), PR #3825 (`.issues` fix), PR #2753 (zod-agnostic GenericBinder), #2002 (zod as peer dep), #2160 (abstract zod). None of them covers `reference-map`/`ref-fields`.
- **The 6 failing compile cases are harness limits, the same on every zod:** per-case surface catalog targeting (2), check-message presence (1), renderer-only/user-activation function rules (2), and a map-binding rejection (1). They are not zod-related.

RN-shaped bundle (`--platform=neutral`, `react-native,browser` conditions, minified, `fs`/`path` external; `rn-entry.mjs` = parse + process):

| variant | raw | gzip | lit bytes in output | `customElements` / `document.` |
|---|---|---|---|---|
| zod 3 | 636 KB | 172 KB | 0 (57 KB in graph, tree-shaken) | 0 / 0 |
| zod 4 aliased | 1.09 MB | 263 KB | 0 | 0 / 0 |
| zod 4 `/v3` compat | 636 KB | 172 KB | 0 | 0 / 0 |

- Lit is *imported* by `web_core/src/universal/*` (root and `/processing` entries both reach it) but esbuild drops all of it. Metro has weaker tree-shaking, so treat it as a risk: a `sideEffects:false`/RN-safe entry upstream would make this explicit. The only `window` hit is the antlr string "token buffer window".
- Earlier browser spike: 305 KB gzip, unminified. Minified neutral is 172 KB.
- **Not measured: Hermes.** There's no Hermes engine in this sandbox. The 50 ms parse budget (Argon) is still open for Paseo mobile.

## Verdict
Gate met, with a blocking finding. Paseo (zod 4 external) **cannot** use `parseResponse` until upstream `web_core` moves to `zod/v3` (or zod-agnostic introspection). Don't bundle a second zod and don't vendor (recipe §2). t3code: only `apps/server` declares zod (`^4.6.5`). The web app has none, so `@a2ui/*` brings its own zod 3 there and nothing conflicts. Server-side compile in t3code would hit the same zod 4 bug. t3code-first (factory.md §6) is unblocked.

## Argon review (folded)
`docs/reviews/argon-phase2b.md`. Conclusions hold; t3code slice 1 is OK to start. Gaps before Paseo:
1. **esbuild tree-shaking ≠ Metro.** Lit-free output is unproven for RN. Needs a Metro (`expo export`) and Hermes run, plus an upstream lit-free subpath / `sideEffects:false` in `web_core`.
2. `fs`/`path` were externalised. Metro has no Node built-ins, so `@a2ui/agent` `skill.js` and `catalog-providers.js` must not be reachable from the browser entry (upstream).
3. `zod/v3` is the tactical fix. `zod` as a peer dependency (#2002) plus zod-agnostic introspection (#2753/#2160) is the durable one.
4. Fixed in this run: the harness now runs `parseResponse` on every case (row above).

## Re-run on `@a2ui/agent@0.2.1` + `@a2ui/web_core@0.16.1` (2026-11-23)

Both were released 2026-11-23. Same scripts, unchanged, in a scratch install pinned to the new versions. Conformance from A2UI `main` @ `0602f1c5` (135 compile cases, up from 121).

| zod resolved as | compile | MessageProcessor (68 cases) | `parseResponse` (76 non-error cases) | RN entry |
|---|---|---|---|---|
| zod 3.25.76 (declared) | 128/135 | 0 errors | 72/76 | ✅ 1 surface |
| **zod 4.6.7 aliased** | 128/135 | **5 errors** (`VALIDATION_FAILED` on check cases, new) | **41/76** (was 46/72) | ❌ orphaned `root_children_0` |
| zod 4.6.7 via `zod/v3` compat | 128/135 | 0 errors | 72/76 | ✅ 1 surface |

- The zod 4 bug is still there and has widened. `reference-map.js`, `ref-fields.js` and now `generic-binder.js` read `_def.typeName`. web_core still declares `zod ^3.25.76` as a dependency, not a peer. The `zod/v3` fix still restores parity with no other change. NEEDS_ALAN #2 stands.
- `EXPRESS_RULES` still doesn't teach `surface("<id>", update=true)`: the compiler accepts it, and the decompiler writes it, but the prompt never mentions it. Ask 3 stands.
- `catalogs/basic/v1` still re-exports the Lit `markdown` directive. `sideEffects:false` is set. Ask 2 stands.
- RN-shaped bundle grew: zod 3 707 KB raw / 190 KB gzip (was 636 / 172). It still has 0 `customElements` refs.
- No TS macros in `@a2ui/agent` 0.2.1. The CHANGELOG has no macro entry, and `compiler.js` doesn't contain the word.
- Upgrade risk for the forks (all pinned 0.1.0 / 0.15.0): 0.2.0 is breaking for v1.0. It emits `@catalogId`/`@metadata` envelope keys, checks `callRendererFunction` against catalogs, and changes the prompt layout. web_core 0.16.0 makes `TextField.value` required. The fork conformance replays must be re-run on the new versions before any bump.

## Re-run on `@a2ui/agent@0.3.0` + `@a2ui/web_core@0.17.0` (2026-12-02)

Released 2026-12-01. Same scripts, unchanged, scratch install pinned to the new versions. Conformance from A2UI `main` @ `9319cedd` (139 compile cases).

| zod resolved as | compile | MessageProcessor (72 cases) | `parseResponse` (80 non-error cases) | RN entry |
|---|---|---|---|---|
| zod 3.25.76 (declared) | 132/139 | 0 errors | 76/80 | ✅ 1 surface |
| **zod 4.6.7 aliased** | 132/139 | **5 errors** | **44/80** | ❌ orphaned `root_children_0` |
| zod 4.6.7 via `zod/v3` compat | 132/139 | 0 errors | 76/80 | ✅ 1 surface |

- Ask 1 (zod 4) open: `reference-map.js`, `ref-fields.js`, `generic-binder.js` still read `_def.typeName`; no `zod/v3` import; `zod ^3.25.76` still a dependency. The `zod/v3` compat still restores parity.
- Ask 2 (lit-free basic catalog) open: `catalogs/basic/v1/index.js:23` still re-exports `markdown`. RN bundle zod 3: 715 KB raw / 193 KB gz, 34 lit modules in the metafile, 0 `customElements` refs.
- Ask 3 (`update=true` in prompt) open: only `compiler.js`/`decompiler.js` mention it; `EXPRESS_RULES` (`prompt-generator.js`) doesn't.
- Ask 4 (browser/RN-safe agent entry) open: `exports` is still only `.`; `index.js` re-exports `FileSystemCatalogProvider` (`catalog-providers.js` imports `fs`) and `skill/`.
- No TS macros (no `macro` in `agent/src`, none in the CHANGELOG).
- Bump risk for the forks (on 0.2.1/0.16.1): agent 0.3.0 checks nested calls in `callRendererFunction` args under the agent's caller boundary, and rejects inline catalogs with unresolved local `$ref`s. web_core 0.17.0 removes `MAX_FUNC_CALL_DEPTH` and gives `Modal` a native `<dialog>`. Neither fork uses `callRendererFunction` or inline catalogs; replay conformance before any bump.

## Re-run on `@a2ui/agent@0.4.0` + `@a2ui/web_core@0.18.0` (2026-12-12)

Released 2026-12-12 (`#4746`, with `@a2ui/react@0.17.1`). Same scripts, unchanged, scratch install pinned to the new versions. Conformance from A2UI `main` @ `fa271470` (139 compile cases).

| zod resolved as | compile | MessageProcessor (72 cases) | `parseResponse` (80 non-error cases) | RN entry |
|---|---|---|---|---|
| zod 3.25.76 (declared) | 132/139 | 0 errors | 76/80 | ✅ 1 surface |
| **zod 4.6.7 aliased** | 132/139 | **5 errors** | **44/80** | ❌ orphaned `root_children_0` |
| zod 4.6.7 via `zod/v3` compat | 132/139 | 0 errors | 76/80 | ✅ 1 surface |

- Ask 1 (zod 4) open: `reference-map.ts`, `ref-fields.ts`, `generic-binder.ts` still read `_def.typeName` (4 sites); 0 `zod/v3` imports; `zod ^3.25.76` still a dependency. The `zod/v3` compat still restores 76/80 with 0 errors.
- Ask 2 (lit-free basic catalog) open: `catalogs/basic/v1/index.ts:113-117` still re-exports the Lit `markdown` directive (`@a2ui/web_core/universal/host` in `#4502` isolates Lit from `@a2ui/react`, not from `catalogs/basic/v1`). RN bundle zod 3: 721 KB raw / 194 KB gz, 34 lit modules in the metafile (`62,921` B in graph, `0` B in output), 0 `customElements` refs.
- **Ask 3 (`update=true` in prompt) CLOSED upstream** in `#4692` (`27892c46`): `ExpressPromptGenerator.generateBaseRules()` (5,652 B) and `generate()` (20,555 B) now explicitly teach `surface(surfaceId, update=true)` in rule 15. `same-surface.mjs` still passes (`updateComponents` onto the same `SurfaceModel`).
- Ask 4 (browser/RN-safe agent entry) open: `exports` now has `.` and `./experimental`, and `.` (`index.ts`) still re-exports `FileSystemCatalogProvider` (`catalog-providers.ts` imports `fs`) and `skill/` (`skill.ts` imports `fs`).
- No TS macros (0 `macro` matches in `typescript/agents/a2ui_agent/src`).
- Bump risk for the forks (on 0.3.0/0.17.0): `web_core` 0.18.0 adds UAX #31 expression validation (`#4448`), strict boolean `ValidationResult.valid` in `GenericBinder` (`#4395`), and Lit-side `ChoicePicker` width (`#4617`); `@a2ui/react` 0.17.1 isolates Lit from React entry points via `@a2ui/web_core/universal/host` (`#4502`); `@a2ui/agent` 0.4.0 rejects v1.0 `@index` calls outside list templates (`#4358`) and adds `RendererState.commit`, `assumeUnknownSurfaces` (`#4331`), and rule 15 `update=true` (`#4692`). Replay conformance before any bump.

## Files
`harness.mjs` (conformance runner), `rn-entry.mjs` (RN-shaped entry), `run.sh` (zod3/zod4 runs + bundles), `variants.sh` (`zod/v3` compat + `/processing` subpath), `litcheck.mjs` (lit bytes in the output, from the esbuild metafile). `out/` and `shims/` are generated.
