import { once } from "node:events";
import { stdin, stdout } from "node:process";
import { callExample, instructions, tools } from "./tools.mjs";
import pkg from "../package.json" with { type: "json" };

const versions = ["2025-11-25", "2025-06-18"];
let phase = "new";
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonblank = value => typeof value === "string" && value.trim().length > 0;

function validInit(params) {
  return record(params) && nonblank(params.protocolVersion) && record(params.capabilities) &&
    record(params.clientInfo) && nonblank(params.clientInfo.name) && nonblank(params.clientInfo.version);
}
const error = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

function handle(request) {
  if (!request || request.jsonrpc !== "2.0" || typeof request.method !== "string") {
    return error(null, -32600, "Invalid request");
  }
  const { id, method, params } = request;
  if (!Object.hasOwn(request, "id")) {
    if (phase === "negotiated" && method === "notifications/initialized" &&
        (params === undefined || record(params))) {
      phase = "ready";
    }
    return; // Notifications never receive replies.
  }
  if (typeof id !== "string" && !Number.isSafeInteger(id)) return error(null, -32600, "Invalid ID");
  const ok = result => ({ jsonrpc: "2.0", id, result });
  if (method === "ping") return ok({});
  if (method === "initialize") {
    if (phase !== "new" || !validInit(params)) {
      return error(id, -32602, "Invalid initialization");
    }
    phase = "negotiated";
    return ok({
      protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: pkg.name, version: pkg.version },
      instructions,
    });
  }
  if (phase !== "ready") return error(id, -32600, "Initialize the session first");
  if (method === "tools/list") return ok({ tools });
  if (method === "tools/call") {
    const result = callExample(params?.name, params?.arguments);
    return result ? ok(result) : error(id, -32602, "Unknown tool");
  }
  return error(id, -32601, "Unknown method");
}

async function send(response) {
  if (response && !stdout.write(JSON.stringify(response) + "\n")) await once(stdout, "drain");
}

// One bounded byte buffer. Drop the remainder of oversized lines through the next LF.
const line = Buffer.alloc(384 * 1024);
let size = 0;
let overflow = false;
async function flush() {
  let response;
  if (overflow) {
    response = error(null, -32600, "Request too large");
  } else if (size) {
    try {
      response = handle(JSON.parse(line.toString("utf8", 0, size)));
    } catch {
      response = error(null, -32700, "Invalid JSON");
    }
  }
  line.fill(0, 0, size);
  size = 0;
  overflow = false;
  await send(response);
}

for await (const chunk of stdin) {
  let start = 0;
  while (start < chunk.length) {
    const lf = chunk.indexOf(10, start);
    const end = lf < 0 ? chunk.length : lf;
    if (size + end - start > line.length) overflow = true;
    if (!overflow) size += chunk.copy(line, size, start, end);
    if (lf < 0) break;
    await flush();
    start = lf + 1;
  }
}
if (size || overflow) await flush();
