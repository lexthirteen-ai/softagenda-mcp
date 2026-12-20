import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import Ajv from "ajv/dist/2020.js";
import reference from "./tools.json" with { type: "json" };


const root = resolve(process.argv[2]);
const samples = JSON.parse(readFileSync(resolve(root, "examples/requests.json")));
const client = new Client({ name: "release-check", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath, args: [resolve(root, "src/server.mjs")], stderr: "pipe",
});
let stderr = false;
transport.stderr.on("data", () => { stderr = true; });
const ajv = new Ajv({ strict: true, formats: {
  date: s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s,
}});
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  const contract = list => list.map(({ name, inputSchema, outputSchema }) =>
    ({ name, inputSchema, outputSchema }));
  assert.deepEqual(contract(tools), reference);
  const widened = structuredClone(tools);
  delete widened[0].inputSchema.properties.notes.enum;
  assert.notDeepEqual(contract(widened), reference);

  for (const { name, inputSchema, outputSchema } of tools) {
    const matches = ajv.compile(inputSchema);
    const sample = samples[name];
    assert(matches(sample) && matches({ notes: sample.notes }));
    const reply = await client.callTool({ name, arguments: sample });
    assert(ajv.validate(outputSchema, reply.structuredContent));
    assert(!("open_url" in reply.structuredContent));
    assert.match(reply.content[0].text, /Fictional example.*No safety assessment/);
    const marker = "UNLISTED_EXAMPLE";
    for (const change of [{ notes: marker }, { source: marker }, { period: { label: marker } },
      { period: { from: "2026-01-01" } }, { period: { to: "2026-02-01" } }]) {
      const args = { ...sample, ...change };
      assert(!matches(args));
      const denied = await client.callTool({ name, arguments: args });
      assert(denied.isError && !denied.structuredContent);
      assert(!JSON.stringify(denied).includes(marker));
    }
    console.log(name, "SDK, contract, output and five schema/runtime rejections passed");
  }
  await client.ping();
} finally {
  await client.close();
}
assert(!stderr);
console.log("Exact demo contract checked. Clean shutdown.");
