// 5c.3 throwaway: conformance/thread/ against CopilotKit Stack A (@copilotkit/a2ui-renderer 1.90.2, npm).
// Most favourable mapping: ONE A2UIProvider per thread (CopilotKit itself mounts one provider per
// activity message, ReactSurfaceHost in react-core A2UIMessageRenderer.tsx). Each block is compiled
// client-side with @a2ui/agent 0.2.1 ExpressParser (no RendererState: CopilotKit has no client compile)
// and fed through the provider's real processMessages. The adapter adds only what the store API needs:
// divergence -> clearSurfaces() + replay; result = compile ok && provider error unchanged.
// Stack A has no per-surface send state and no supersede, so `sent` is always undefined and
// `live(key)` is the block's own surfaces (what its activity card would render).
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
for (const k of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'customElements', 'CSSStyleSheet', 'DocumentFragment', 'ShadowRoot', 'Event', 'CustomEvent', 'Document', 'HTMLDivElement', 'Text', 'Comment', 'NodeFilter', 'DOMParser']) {
  try { if (!(k in globalThis) || k === 'window' || k === 'document' || k === 'navigator') Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true }); } catch {}
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = (await import('react')).default;
const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { A2UIProvider, useA2UIActions, useA2UIError } = await import('@copilotkit/a2ui-renderer');
const { ExpressParser, InMemoryCatalogProvider } = await import('@a2ui/agent');
const { replayThread } = await import('/home/node/agent/projects/a2ui-pif/factory/conformance/thread/replay.mjs');
const fx = JSON.parse(readFileSync('/home/node/agent/projects/a2ui-pif/factory/conformance/thread/thread.json', 'utf8'));
const catJson = JSON.parse(readFileSync('./node_modules/@a2ui/web_core/src/v1_0/schemas/catalogs/basic/catalog.json', 'utf8'));
const cat = new InMemoryCatalogProvider(catJson).load();

const warns = [];
console.warn = (...x) => { warns.push(String(x[1] ?? x[0]).slice(0, 140)); };

function createStore() {
  const ref = { actions: null, error: null };
  let sendMessage;
  let applied = [];
  const results = new Map();
  const surfacesByKey = new Map();
  let version = 0;
  function Capture() {
    ref.actions = useA2UIActions();
    ref.error = useA2UIError();
    return null;
  }
  const el = document.createElement('div'); document.body.appendChild(el);
  const root = createRoot(el);
  const onAction = (msg) => sendMessage?.(JSON.stringify(msg), undefined);
  act(() => { root.render(React.createElement(A2UIProvider, { onAction }, React.createElement(Capture))); });
  const apply = (b) => {
    let ops;
    try { ops = new ExpressParser(cat, `a2ui-${b.key}`).compile(b.source, true); }
    catch (e) { results.set(b.key, { ok: false, error: e.message }); return; }
    const before = ref.error;
    const ids = [...new Set(ops.map((m) => Object.entries(m).find(([k]) => k !== 'version')?.[1]?.surfaceId).filter(Boolean))];
    act(() => { ref.actions.processMessages(ops); });
    if (ref.error && ref.error !== before) results.set(b.key, { ok: false, error: ref.error });
    else { results.set(b.key, { ok: true, surfaceIds: ids }); surfacesByKey.set(b.key, ids); }
  };
  return {
    sync(blocks) {
      const diverged = blocks.length < applied.length || applied.some((b, i) => b.key !== blocks[i].key || b.source !== blocks[i].source);
      if (!diverged && blocks.length === applied.length) return;
      if (diverged) { act(() => { ref.actions.clearSurfaces(); }); results.clear(); surfacesByKey.clear(); }
      for (const b of blocks.slice(diverged ? 0 : applied.length)) apply(b);
      applied = [...blocks]; version += 1;
    },
    result: (k) => results.get(k),
    view: (k) => ({ live: surfacesByKey.get(k) ?? [] }),
    getVersion: () => version,
    surface: (id) => ref.actions.getSurface(id),
    sent: () => undefined,
    setSendMessage(fn) { sendMessage = fn; },
  };
}

const r = await replayThread(fx, { createStore, capabilities: [] });
console.log(JSON.stringify({ pass: r.pass.length, of: fx.cases.length - r.skip.length, skip: r.skip, passIds: r.pass, fail: r.fail, warns: [...new Set(warns)].slice(0, 6) }, null, 1));
process.exit(0);
