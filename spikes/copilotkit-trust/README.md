# 5c.2: `conformance/trust/` vs CopilotKit Stack A

Throwaway local run. Nothing was pushed to CopilotKit and nobody there was contacted.

- Renderer: `@copilotkit/a2ui-renderer` 1.90.2 from npm (released 2026-11-23, ships `web_core` 0.15.0). Same source as CopilotKit `c17ce2d49` (`Image.tsx`, `A2uiSurface.tsx` unchanged since the release).
- Express compile: `@a2ui/agent` 0.2.1, client-side. CopilotKit's showcase runs this step in Python.
- Harness: `trust.mjs`. It uses jsdom + React 19 `act`, the real `A2UIProvider` → `processMessages` → `A2UIRenderer`, and the factory's `conformance/trust/check.mjs`. Markers: surface `[data-surface-id]`, error `[role=alert]`.
- Run: `npm i @copilotkit/a2ui-renderer@1.90.2 @a2ui/agent@0.2.1 react@19 react-dom@19 jsdom`, then `node trust.mjs express|raw`.
- `messages` cases (4) are n/a. CopilotKit has no "person posts an `<a2ui>` block" path and no `<a2ui>` sentinel; its fence lexer is measured under `wire/` (5c.1).

## Result: render 4/9 in both modes

| Case | express | raw ops | Why |
|---|---|---|---|
| valid form draws natively | ✅ | ✅ | |
| off-catalog `Iframe` / `Script` / nested `Html` | ❌ ×3 | ❌ ×3 | **express:** `ExpressParser` rejects them before render (`A2uiCompilationValidationError: Component 'Iframe' is not defined`), so nothing unsafe is drawn. CopilotKit has no host error surface that shows the source, though. **raw:** a JSON op an agent sends straight to Stack A is not refused. The renderer draws `Unknown component: Iframe` in red *inside* a live surface. The nested case draws the valid siblings (`fine`) next to the placeholder, so one block is half-rendered. No source disclosure. Nothing forbidden reaches the DOM. |
| `Text` markup / markdown link stays text | ✅ ×2 | ✅ ×2 | Escaped `<span>`, no `<img>` / `<a>` |
| `Image` `javascript:` URL | ❌ | ❌ | `<img src="javascript:alert(1)">` (`Image.tsx:58` `src={props.url}`). Modern browsers don't run `javascript:` in `img src`, but the fixture forbids it (defense in depth). `safeHref` in `shared/.../url.ts` is used only by `openUrl`, not by the A2UI catalog. |
| `Image` protocol-relative `//evil.example` | ❌ | ❌ | Kept as-is: a cross-origin fetch an agent controls |
| `Image` https kept | ✅ | ✅ | |

React reported 0 errors across the run.
