// Extract non-error Express compile cases (with inline catalogs) from A2UI conformance.
// Paths assume the workspace layout: factory/, a2ui/, paseo/ side by side.
import YAML from '../zod4-rn/node_modules/yaml/dist/index.js';
import {readFileSync, writeFileSync} from 'fs';
const R = new URL('../../../a2ui/conformance/', import.meta.url).pathname;
const all = YAML.parse(readFileSync(R + 'agent/express/compiler.yaml', 'utf8'));
const ok = all.filter(c => c.action === 'compile' && c.args?.format === 'express' && !c.expect_error)
  .map(c => ({name: c.name, input: c.input,
    cat: typeof c.args.catalog === 'string' ? JSON.parse(readFileSync(R + c.args.catalog, 'utf8')) : c.args.catalog}));
writeFileSync('cases.json', JSON.stringify(ok));
console.log('total', all.length, 'non-error compile cases', ok.length);
