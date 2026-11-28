// Replays lexer.fence.json against a host's fence-flavour lexer.
// Usage: node --experimental-strip-types run-fence.mjs <path/to/lexer.ts> [exportName=splitA2UIMarkdown]
// Segments are normalised: kind|type -> kind; source|markdown|text -> text; closed kept for a2ui.
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { pathToFileURL } from "node:url";
const [modPath, name = "splitA2UIMarkdown"] = process.argv.slice(2);
const m = await import(pathToFileURL(path.resolve(modPath)).href);
const split = m[name];
const fx = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "lexer.fence.json"), "utf8"));
const norm = (s) => {
  const kind = s.kind ?? s.type;
  const text = s.source ?? s.markdown ?? s.text;
  return kind === "a2ui" ? { kind, text, closed: s.closed } : { kind, text };
};
let pass = 0, fail = 0;
for (const c of fx.cases) {
  try {
    const text = typeof c.text === "string" ? c.text : c.text.wrap[0] + c.text.repeat.repeat(c.text.count) + c.text.wrap[1];
    const got = split(text).map(norm);
    if (c.expect) assert.deepEqual(got, c.expect);
    if (c.expectKinds) assert.deepEqual(got.map((s) => s.kind), c.expectKinds);
    pass++;
  } catch (e) { fail++; console.log(`FAIL lexer/${c.id} [${c.group}]: ${e.message.split("\n")[0]}`); }
}
console.log(`${path.basename(modPath)}: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
