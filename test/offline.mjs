// Loaded only in subprocess tests. Disallow external clients and networking APIs.
import { registerHooks } from "node:module";

const allowed = new Set(["node:events", "node:process", "./tools.mjs", "../package.json",
  "../examples/requests.json", new URL("../src/server.mjs", import.meta.url).href]);
function deny() { throw new Error("Unexpected external access in the demo"); }
registerHooks({
  resolve(specifier, context, next) {
    if (!allowed.has(specifier)) deny();
    return next(specifier, context);
  },
});
globalThis.fetch = deny;
globalThis.WebSocket = deny;
globalThis.EventSource = deny;
