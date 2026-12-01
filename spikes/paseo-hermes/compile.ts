import { compileDirectoryPlugin } from "/home/node/agent/projects/a2ui-pif/paseo/packages/server/src/server/plugins/compiler-build.ts";
import { writeFileSync } from "node:fs";
const r = await compileDirectoryPlugin(process.argv[2], "0.99.0");
writeFileSync("out-client.js", r.clientBundle!);
console.log("client bytes", r.clientBundle!.length);
