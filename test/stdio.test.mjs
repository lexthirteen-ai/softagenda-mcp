import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import examples from "../examples/requests.json" with { type: "json" };

const marker = "SYNTHETIC_SHOULD_STAY_PRIVATE_527";
const path = fileURLToPath(new URL("../src/server.mjs", import.meta.url));
const msg = (id, method, params) => JSON.stringify({ jsonrpc: "2.0", id, method, params });
const init = msg(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "example", version: "1" } });

function run(lines) {
  // Limit filesystem access to the demo. No disk writes or child processes.
  const proc = spawnSync(process.execPath, ["--permission", "--allow-fs-read=" + fileURLToPath(new URL("../", import.meta.url)),
    "--import", new URL("./offline.mjs", import.meta.url).href, path], {
    input: lines.join("\r\n"), encoding: "utf8", timeout: 10000,
    env: { OPENAI_API_KEY: marker, ANTHROPIC_API_KEY: marker },
  });
  assert.equal(proc.status, 0, proc.stderr.slice(0, 300));
  assert.equal(proc.stderr, "");
  assert(!proc.stdout.includes(marker));
  return proc.stdout.trimEnd().split("\n").map(s => JSON.parse(s));
}

test("stdio round trip, no notification reply and EOF without newline", () => {
  const result = run([init, msg(undefined, "notifications/initialized"), msg("list", "tools/list"),
    ...Object.entries(examples).map(([name, args], i) => msg(i + 2, "tools/call", { name, arguments: args })),
    msg(4, "ping")]);
  assert.deepEqual(result.map(r => r.id), [1, "list", 2, 3, 4]);
  assert.equal(result[0].result.protocolVersion, "2025-11-25");
  assert.equal(result[1].result.tools.length, 2);
  assert(result[2].result.structuredContent.topics);
  assert(result[3].result.structuredContent.what_i_noticed);
  assert.deepEqual(result[4].result, {});
});

test("no content in errors, no fallback to provider credentials, recovery after oversized input", () => {
  const responses = run([
    msg(0, "tools/list"), init, ready, msg(2, marker), msg(3, "tools/call", { name: marker }),
    msg(4, "tools/call", { name: "constructor" }),
    msg(5, "tools/call", { name: "create_portal_update", arguments: { notes: marker } }),
    "{" + marker, marker.repeat(20000), msg(6, "ping"),
  ]);
  assert.deepEqual(responses.map(r => r.error?.code ?? r.result.isError ?? "ok"),
    [-32600, "ok", -32601, -32602, -32602, true, -32700, -32600, "ok"]);
});

const ready = msg(undefined, "notifications/initialized");
const call = msg("tool", "tools/call", {
  name: "create_therapy_prep", arguments: examples.create_therapy_prep,
});

for (const version of ["2025-06-18", "2025-11-25"]) {
  const params = { ...JSON.parse(init).params, protocolVersion: version };
  const start = msg(1, "initialize", params);

  test(version + " requires valid client details and allows a clean retry", () => {
    const invalid = [
      { protocolVersion: version }, { ...params, capabilities: null },
      { ...params, capabilities: [] }, { ...params, clientInfo: { name: "a" } },
      { ...params, clientInfo: { name: " ", version: "v" } }, { ...params, protocolVersion: "" },
    ];
    const result = run([...invalid.map((p, i) => msg(i, "initialize", p)), ready, call, start, ready, call]);
    for (const r of result.slice(0, invalid.length)) assert.equal(r.error.code, -32602);
    assert.equal(result.at(-3).error.code, -32600);
    assert.equal(result.at(-2).result.protocolVersion, version);
    assert(result.at(-1).result.structuredContent);
  });

  test(version + " blocks tools until a valid initialized notification", () => {
    const result = run([ready, start, msg(11, "tools/list"), call, msg(12, "notifications/initialized"),
      msg(undefined, "notifications/initialized", []), call, msg(13, "ping"), ready, ready,
      msg(14, "tools/list"), start, call]);
    assert.equal(result.length, 9);
    for (const i of [1, 2, 3, 4]) assert(result[i].error);
    assert.deepEqual(result[5].result, {});
    assert.equal(result[6].result.tools.length, 2);
    assert(result[7].error);
    assert(result[8].result.structuredContent);
  });
}
