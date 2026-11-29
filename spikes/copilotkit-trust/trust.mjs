// 5c.2 throwaway: conformance/trust/ against CopilotKit Stack A (@copilotkit/a2ui-renderer 1.90.2, npm).
// Express is compiled client-side with @a2ui/agent 0.2.1 (CopilotKit's showcase does the same step in Python).
// Off-catalog cases: Express refuses to compile them, so we also feed the raw JSON op an agent could send
// straight to Stack A, to measure the renderer itself.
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
const { A2UIProvider, A2UIRenderer, useA2UIActions } = await import('@copilotkit/a2ui-renderer');
const { ExpressParser, InMemoryCatalogProvider } = await import('@a2ui/agent');
const { checkTrust } = await import('/home/node/agent/projects/a2ui-pif/factory/conformance/trust/check.mjs');
const fx = JSON.parse(readFileSync('/home/node/agent/projects/a2ui-pif/factory/conformance/trust/trust.json', 'utf8'));
const catJson = JSON.parse(readFileSync('./node_modules/@a2ui/web_core/src/v1_0/schemas/catalogs/basic/catalog.json', 'utf8'));
const cat = new InMemoryCatalogProvider(catJson).load();
const CAT_ID = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';
const MODE = process.argv[2] ?? 'express'; // express | raw

const sid = (src) => /surface\("([^"]+)"/.exec(src)?.[1] ?? 'default_surface';
function rawOps(src) {
  // Hand-built ops an agent could send to Stack A directly (no Express compile gate).
  const id = sid(src);
  const m = /root = (Iframe|Script)\((\w+)="([^"]+)"\)/.exec(src);
  if (m) return [{ version: '1.0', createSurface: { surfaceId: id, catalogId: CAT_ID, components: [{ id: 'root', component: m[1], [m[2]]: m[3] }] } }];
  if (src.includes('Html(')) return [{ version: '1.0', createSurface: { surfaceId: id, catalogId: CAT_ID, components: [
    { id: 'ok', component: 'Text', text: 'fine' }, { id: 'h', component: 'Html', content: '<b>x</b>' }, { id: 'root', component: 'Column', children: ['ok', 'h'] }] } }];
  return null;
}

function Feed({ ops, id }) {
  const a = useA2UIActions();
  React.useEffect(() => { a.processMessages(ops); }, []);
  return React.createElement(A2UIRenderer, { surfaceId: id });
}

const errors = [];
const origErr = console.error; console.error = (...x) => { errors.push(String(x[0]).slice(0, 120)); };
console.warn = () => {};
async function block(source) {
  const el = document.createElement('div'); document.body.appendChild(el);
  let ops = null, compileErr = null;
  try { ops = new ExpressParser(cat, 'default_surface').compile(source, true); } catch (e) { compileErr = e; }
  if (compileErr) {
    if (MODE === 'raw' && rawOps(source)) ops = rawOps(source);
    else {
      // What a host shows when its own compile step fails: CopilotKit has no such path for Express
      // (it compiles server-side and drops the fence), so we model "error, no source" honestly.
      el.innerHTML = '<div role="alert">compile error</div>';
      return el;
    }
  }
  const root = createRoot(el);
  await act(async () => { root.render(React.createElement(A2UIProvider, null, React.createElement(Feed, { ops, id: sid(source) }))); });
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  return el;
}
const r = await checkTrust({ ...fx, messages: [] }, {
  block, message: async () => { throw new Error('n/a'); }, capabilities: [],
  attrs: { surface: '[data-surface-id]', error: '[role=alert]', pending: '[data-a2ui-pending]' },
});
console.error = origErr;
console.log(JSON.stringify({ mode: MODE, pass: r.pass.length, fail: r.fail, skip: r.skip, reactErrors: [...new Set(errors)].slice(0, 5) }, null, 1));
for (const c of fx.render) { if (/Image/.test(c.source)) { const el = await block(c.source); console.log(c.id, '->', el.querySelector('img')?.outerHTML ?? '(no img)'); } }
for (const id of ['text-markup-stays-text', 'text-markdown-link-not-a-link', 'off-catalog-iframe-blocked-with-source', 'off-catalog-script-blocked-with-source', 'off-catalog-nested-in-valid-tree-blocks-whole-block']) { const c = fx.render.find((x) => x.id === id); const el = await block(c.source); console.log(id, '->', el.innerHTML.slice(0, 300)); }
process.exit(0);
