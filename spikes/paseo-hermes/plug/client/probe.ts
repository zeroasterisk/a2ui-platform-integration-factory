import { ExpressFormat } from "@a2ui/agent";
import { MessageProcessor } from "@a2ui/web_core";
import { Catalog } from "@a2ui/web_core/catalog";
import json from "@a2ui/web_core/src/v1_0/schemas/catalogs/basic/catalog.json";

interface Case { name: string; input: string; cat: unknown }
export async function probe(cases: Case[]) {
  void json;
  const out = { cases: cases.length, parsePass: 0, parseFail: 0, procCases: 0, procErr: 0, surfaces: 0, samples: [] as string[] };
  for (const c of cases) {
    let cat: ReturnType<typeof Catalog.fromJson>;
    try { cat = Catalog.fromJson(c.cat as never); } catch (e) { out.parseFail++; out.samples.push(c.name + " CAT: " + String((e as Error).message).slice(0, 80)); continue; }
    try {
      const r = await new ExpressFormat([cat]).createParser().parseResponse("x\n<a2ui>\n" + c.input + "\n</a2ui>");
      out.parsePass++;
      const msgs = r.flatMap((p: { a2ui?: unknown[] }) => p.a2ui ?? []);
      if (msgs.length) {
        out.procCases++;
        const mp = new MessageProcessor([cat]);
        const errs = mp.processMessagesWithErrors(msgs as never);
        if (errs.length) { out.procErr++; if (out.samples.length < 4) out.samples.push(c.name + " P: " + String(errs[0]).slice(0, 120)); }
        out.surfaces += mp.getSurfaces().size;
      }
    } catch (e) {
      out.parseFail++;
      if (out.samples.length < 4) out.samples.push(c.name + ": " + String((e as Error).message).slice(0, 120));
    }
  }
  return out;
}
