import YAML from '/home/node/agent/projects/a2ui-pif/factory/spikes/zod4-rn/node_modules/yaml/dist/index.js';
import {readFileSync, writeFileSync} from 'fs';
const all = YAML.parse(readFileSync('/home/node/agent/projects/a2ui-pif/a2ui/conformance/agent/express/compiler.yaml','utf8'));
const R='/home/node/agent/projects/a2ui-pif/a2ui/conformance/'; const basic = all.filter(c => c.action==='compile' && c.args?.format==='express' && !c.expect_error).map(c=>({...c, cat: typeof c.args.catalog==='string' ? JSON.parse(readFileSync(R+c.args.catalog,'utf8')) : c.args.catalog}));
writeFileSync('cases.json', JSON.stringify(basic.map(c=>({name:c.name,input:c.input,cat:c.cat}))));
console.log('total', all.length, 'basic-catalog ok cases', basic.length, [...new Set(all.map(c=>c.args?.catalog).filter(x=>typeof x==='string'))].slice(0,6));
