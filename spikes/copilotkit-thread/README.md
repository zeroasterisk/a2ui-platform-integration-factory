# 5c.3: `conformance/thread/` vs CopilotKit Stack A

Throwaway local run. Nothing was pushed to CopilotKit and nobody there was contacted.

- Renderer: `@copilotkit/a2ui-renderer` 1.90.2 from npm (= CopilotKit `c17ce2d49`, ships `web_core` 0.15.0). Express compiled client-side with `@a2ui/agent` 0.2.1 `ExpressParser`, with no `RendererState`.
- Harness: `thread.mjs` (run from the 5c.2 scratch install: `npm i @copilotkit/a2ui-renderer@1.90.2 @a2ui/agent@0.2.1 react@19 react-dom@19 jsdom`, then `node thread.mjs`). It uses jsdom + React 19 `act` and the real `A2UIProvider` actions (`processMessages`, `getSurface`, `clearSurfaces`).
- Mapping, chosen to favour CopilotKit: **one `A2UIProvider` per thread**. In the product, `ReactSurfaceHost` (`react-core/src/v2/a2ui/A2UIMessageRenderer.tsx`) mounts one provider *per activity message*, so a later message can't reach an earlier message's surface at all. The adapter adds only what the store API needs: a divergence check that calls `clearSurfaces()` and replays, and `result` = compile ok and no new provider error.
- Capabilities: none. Ownership (3 cases) is skipped; Stack A has no author on a surface.

## Result: 6/10 + 3 skips

| Case | Result | Why |
|---|---|---|
| no-surface-gets-own-id, update-unknown-surface-rejected, off-catalog-update-keeps-earlier, recreate-rejected-keeps-first | ✅ | `web_core` rejects these itself ("Surface not found", "already exists"; Express refuses `Iframe`). The earlier surface stays. |
| sync-idempotent-then-rebuild-on-edit, rebuild-on-delete | ✅ (adapter) | Only because the adapter rebuilds. Stack A keeps no block history: its own path is `replaySnapshotOperations`, which turns a repeated create into updates *per activity snapshot*. Mutant (adapter's `clearSurfaces()` removed) → 2 more fail (`edited` never shows; the deleted block's update stays). |
| update-supersedes-earlier | ❌ | No supersede concept: the first block still claims `triage` live after the second updated it. In the product the two cards are separate providers, so it's worse: the update fails as "Surface not found". |
| lock-survives-replay, one-send-per-surface-before-lock, failed-send-marks-failed | ❌ ×3 | No per-surface send state. A held send plus 2 more clicks sent **3** actions (fixture wants 1). The product guards with an `agent_busy` drop while the agent runs (`react-core/src/v2/generative-ui/use-generative-ui-root.ts:244-252`), not a lock that survives a replay. A failed send has no state to retry from. |

## What this means for the alignment

- Cross-message `update=true` (the wire NEEDS_ALAN #2 ask 3 is about) only works on Stack A when a host shares one provider per thread. CopilotKit's own showcase gets it by recompiling server-side (`transport.py` keeps `created`/`components_by_surface` per run).
- The action lock and supersede are host-store features in t3code/Buzz. They'd be new for CopilotKit, so they belong in the "shared conformance data" ask, not in a renderer bump.
