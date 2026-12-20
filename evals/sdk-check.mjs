import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { resolve } from "node:path";

const root = resolve(process.argv[2]);
const samples = JSON.parse(readFileSync(resolve(root, "examples/requests.json"), "utf8"));
const client = new Client({ name: "softagenda-demo-check", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath, args: [resolve(root, "src/server.mjs")], stderr: "pipe",
});
let stderr = "";
transport.stderr.on("data", chunk => { stderr += chunk; });
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name), Object.keys(samples));
  for (const { name } of tools) {
    const reply = await client.callTool({ name, arguments: samples[name] });
    assert.equal(reply.structuredContent.safety_flag, false);
    assert(!("open_url" in reply.structuredContent));
    const marker = "SYNTHETIC_UNLISTED_456";
    const denied = await client.callTool({ name, arguments: { notes: marker } });
    assert.equal(denied.isError, true);
    assert(!JSON.stringify(denied).includes(marker));
    console.log(name, "passed with exact example and rejected alternate input");
  }
  await client.ping();
} finally {
  await client.close();
}
assert.equal(stderr, "");
console.log("SDK discovery, output validation, ping, clean stderr and shutdown passed");
