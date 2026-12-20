import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import cases from "../examples/requests.json" with { type: "json" };

const calls = [
  { id: 1, method: "initialize", params: {
    protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "first-run", version: "1" },
  } },
  { method: "notifications/initialized" },
  { id: 2, method: "tools/list" },
  ...Object.entries(cases).map(([name, args], i) => ({
    id: i + 3, method: "tools/call", params: { name, arguments: args },
  })),
];
const child = spawnSync(process.execPath, [fileURLToPath(new URL("../src/server.mjs", import.meta.url))], {
  encoding: "utf8", timeout: 10000, env: {},
  input: calls.map(call => JSON.stringify({ jsonrpc: "2.0", ...call })).join("\n") + "\n",
});
assert.equal(child.status, 0);
assert.equal(child.stderr, "");
const replies = child.stdout.trim().split("\n").map(line => JSON.parse(line));
assert.deepEqual(replies.map(r => r.id), [1, 2, 3, 4]);
assert.deepEqual(replies[1].result.tools.map(t => t.name), Object.keys(cases));
console.log("softagenda MCP   /   local demonstration\n");
for (const [i, name] of Object.keys(cases).entries()) {
  const result = replies[i + 2].result;
  assert.equal(result.structuredContent.safety_flag, false);
  assert(!("open_url" in result.structuredContent));
  console.log(name + "\n" + result.content[0].text);
  for (const [field, items] of Object.entries(result.structuredContent)) {
    if (Array.isArray(items)) console.log("  " + field.replaceAll("_", " ").replace(" i ", " I ").replace(" id ", " I’d ") + "  ·  " + items.join(" "));
  }
  if (i + 1 < Object.keys(cases).length) console.log();
}
