import test from "node:test";
import assert from "node:assert/strict";
import cases from "../examples/requests.json" with { type: "json" };
import { tools, callExample, validShape } from "../src/tools.mjs";

const prep = "create_therapy_prep";
const portal = "create_portal_update";
const sections = {
  [prep]: ["what_happened", "topics", "discussion_points", "remember"],
  [portal]: ["what_happened", "what_i_noticed", "what_i_want_you_to_know", "what_id_like_to_discuss"],
};

test("exactly two tools with closed schemas and fictional examples", () => {
  assert.deepEqual(tools.map(t => t.name), [prep, portal]);
  for (const t of tools) {
    assert(t.description.includes(cases[t.name].notes));
    assert.equal(t.annotations.openWorldHint, false);
    assert.equal(t.inputSchema.additionalProperties, false);
    assert.equal(t.outputSchema.additionalProperties, false);
    assert.deepEqual(t.outputSchema.required, [...sections[t.name], "safety_flag"]);
  }
});

for (const [name, input] of Object.entries(cases)) {
  test(name + " returns a fixed, labeled example without a handoff", () => {
    const reply = callExample(name, input);
    const output = reply.structuredContent;
    assert.deepEqual(reply, callExample(name, { notes: input.notes }));
    assert.deepEqual(JSON.parse(reply.content[1].text), output);
    assert.deepEqual(Object.keys(output), [...sections[name], "safety_flag"]);
    assert.equal(output.safety_flag, false);
    assert.match(reply.content[0].text, /Fictional example.*No safety assessment/);
    if (name === portal) assert.match(reply.content[0].text, /^Portal messages may not be read right away/);
    for (const k of sections[name]) {
      assert(output[k].length && output[k].length <= 12);
      assert(output[k].every(x => x.length > 0 && x.length <= 200));
    }
    assert.doesNotMatch(JSON.stringify(reply), /https?:|open_url/);
    output.what_happened[0] = "changed";
    assert.notDeepEqual(callExample(name, input).structuredContent, output);
  });
  test(name + " rejects other notes, extra metadata and cross-tool requests", () => {
    for (const change of [
      { notes: "FICTION_999" }, { notes: input.notes + " " }, { source: "FICTION_999" },
      { period: { label: "FICTION_999" } }, { period: { to: "2010-01-01" } },
      { extra: true }, { period: { extra: true } }, cases[name === prep ? portal : prep],
    ]) {
      const result = callExample(name, { ...input, ...change });
      assert.equal(result.isError, true);
      assert.equal(result.structuredContent, undefined);
      assert.doesNotMatch(JSON.stringify(result), /FICTION_999/);
    }
  });
}

test("shared limits and strict calendar date validation precede fixture matching", () => {
  const args = { notes: "x".repeat(60000), source: "y".repeat(120),
    period: { label: "z".repeat(60), from: "2024-02-29", to: "2024-02-29" } };
  assert(validShape(args));
  assert(callExample(prep, args).isError);
  for (const change of [
    { notes: " " }, { notes: 1 }, { notes: args.notes + "x" }, { source: args.source + "x" },
    { period: { label: "x".repeat(61) } }, { period: { from: "2025-02-29" } },
    { period: { from: "2025-08-10", to: "2025-08-09" } }, { period: { to: "tomorrow" } },
    { period: null }, { period: [] }, { source: 1 }, { notes: null },
  ]) assert.equal(validShape({ ...args, ...change }), false);
  for (const value of [null, undefined, [], "", {}, { other: "x" }]) assert(!validShape(value));
});

test("client schemas offer only the selected tool's fictional values", () => {
  for (const tool of tools) {
    const sample = cases[tool.name];
    const fields = tool.inputSchema.properties;
    assert.deepEqual(fields.notes.enum, [sample.notes]);
    assert.deepEqual(fields.source.enum, [sample.source]);
    assert.equal(fields.period.additionalProperties, false);
    assert.deepEqual(Object.keys(fields.period.properties).sort(), Object.keys(sample.period).sort());
    for (const [key, value] of Object.entries(sample.period)) {
      assert.deepEqual(fields.period.properties[key].enum, [value]);
    }
  }
});
