# softagenda MCP · local demo

Try the two softagenda tools with fictional notes. See a garden club conversation become a session agenda, then preview a scheduling request as a portal update. Both responses are fixed examples. This demo never contacts a provider, sends a message or creates an account.

**Use only the examples.** The demo does not assess safety, provide therapy, diagnose, or recommend treatment. A host app may retain your conversation. Never enter personal information.

## First run

Use Node.js 22.18 or newer. From the folder containing this README, run the following command.

```sh
node evals/first-run.mjs
```

This launches a local server, initializes an MCP session, lists both tools and prints both replies. No package installation or credentials are needed. Compare your output with the [expected transcript](docs/first-run.txt).

## Connect a local client

In a client that can launch stdio servers, use the following configuration. Replace the example path with the absolute path to this folder’s `src/server.mjs`. Start the server directly with Node so stdout contains only protocol messages.

```json
{
  "mcpServers": {
    "softagenda-demo": {
      "command": "node",
      "args": ["/absolute/path/to/softagenda-mcp-demo/src/server.mjs"]
    }
  }
}
```

Ask the client to call `create_therapy_prep` with exactly the fictional sample in its tool description. Ask it to do the same for `create_portal_update`. The [example requests](examples/requests.json) contain both complete argument objects. Each tool also accepts its exact `notes` string alone.

| Tool | Example | Reply |
| --- | --- | --- |
| `create_therapy_prep` | Meeting new people at a garden club | Four lists covering events, topics, discussion and reminders |
| `create_portal_update` | Moving a Tuesday appointment | Four lists for a first-person scheduling message, with a separate portal safety notice |

Each successful call includes a fictional-use notice in its text content. If a client shows only the structured fields, keep the warning visible beside them. A successful call includes structured data and a serialized copy. The sample `safety_flag` is always false because the examples are predetermined. It conveys no assessment of risk. There is no `open_url`. Nothing is sent to a therapist or a portal.

## Boundaries

The tool schemas offer only fixed fictional values. If your client presents an empty text box, use the exact fictional example above or cancel. A client can retain input before the server receives it. The server independently rejects anything outside the examples. Optional source and period fields must match the supplied example whenever present. Invalid notes, dates, unexpected arguments and mismatched examples receive a fixed error. JSON-RPC request IDs are returned to the client, so use opaque IDs. Keep all input synthetic.

The server supports stdio only. It handles initialization, ping, tools/list and tools/call using the 2025-11-25 and 2025-06-18 protocol versions. Messages are UTF-8 JSON on individual lines, capped at 384 KiB per line. Complete initialization with client name, version, capabilities and a protocol version, then send the initialized notification before listing or calling tools. No remote listener, database, provider credentials, telemetry or persistent application logs are used.

## Verify

```sh
node --test test/*.test.mjs
```

The subprocess tests restrict file access and guard against network clients. The normal server runs with your user permissions. See [release checks](docs/release.md) for the optional pinned SDK client and source ZIP.

## Troubleshooting

- **Import error** — Check `node --version` and use a current supported release meeting the minimum.
- **Tool unavailable** — Check the absolute path, select stdio and wait for initialization. Run the first session in a terminal to isolate client configuration problems.
- **Unexpected input form or missing warnings** — Cancel and use the terminal example. Never enter personal notes. Clients that show only structured data may hide the fictional-use notice.
- **Example rejected** — Use [the supplied JSON](examples/requests.json) verbatim. Do not substitute dates or mix the samples.

[Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Changes](CHANGELOG.md) · [MIT license](LICENSE)
