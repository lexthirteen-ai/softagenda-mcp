import examples from "../examples/requests.json" with { type: "json" };

export const instructions =
  "Fictional examples only. Use the exact sample in each tool description. " +
  "Never request personal notes. This beta does not assess safety, diagnose, offer treatment or send messages.";
const portalNotice =
  "Portal messages may not be read right away. If you need immediate help or are concerned about your safety, use a real-time support option instead.";

const answers = {
  create_therapy_prep: {
    what_happened: ["I joined a garden club and felt nervous introducing myself."],
    topics: ["Meeting new people"],
    discussion_points: ["I want to talk about meeting new people."],
    remember: ["Bring seeds next week."],
    safety_flag: false,
  },
  create_portal_update: {
    what_happened: ["My work schedule changed."],
    what_i_noticed: ["It overlaps my Tuesday appointment."],
    what_i_want_you_to_know: ["I need to reschedule."],
    what_id_like_to_discuss: ["Could we move it to Thursday afternoon?"],
    safety_flag: false,
  },
};

const text = (maxLength) => ({ type: "string", maxLength });
const date = { type: "string", format: "date" };
const object = (properties, required = []) => ({
  type: "object", properties, required, additionalProperties: false,
});
const sharedShape = object({
  notes: { ...text(60_000), minLength: 1 },
  source: text(120),
  period: object({ from: date, to: date, label: text(60) }),
}, ["notes"]);
// A host may build a form from this schema before the runtime sees a request.
// Do not advertise arbitrary text or dates. Omit absent fixture fields entirely.
function exampleSchema(sample) {
  const fields = sharedShape.properties;
  const fixed = (schema, value) => ({ ...schema, enum: [value] });
  return object({
    notes: fixed(fields.notes, sample.notes),
    source: fixed(fields.source, sample.source),
    period: object(Object.fromEntries(Object.entries(sample.period).map(([key, value]) =>
      [key, fixed(fields.period.properties[key], value)]
    ))),
  }, ["notes"]);
}

const section = { type: "array", items: text(200), maxItems: 12 };

export const tools = Object.entries(examples).map(([name, sample]) => {
  const keys = Object.keys(answers[name]);
  return {
    name,
    title: name === "create_therapy_prep" ? "Fictional session prep" : "Fictional portal update",
    description: "Fictional example. No safety assessment. Use only the listed example. " +
      "Never submit personal data. Sample follows.\n" + sample.notes,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: exampleSchema(sample),
    outputSchema: object(Object.fromEntries(keys.map(key => [
      key, key === "safety_flag" ? { type: "boolean" } : section,
    ])), keys),
  };
});

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const bounded = (s, max) => typeof s === "string" && s.length <= max;
function calendarDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Check the shared input shape separately from the stricter beta allowlist.
export function validShape(args) {
  if (!record(args) || Object.keys(args).some(k => !Object.hasOwn(sharedShape.properties, k))) return false;
  if (!bounded(args.notes, 60_000) || !args.notes.trim()) return false;
  if ("source" in args && !bounded(args.source, 120)) return false;
  if (!("period" in args)) return true;
  const p = args.period;
  if (!record(p) || Object.keys(p).some(k => !Object.hasOwn(sharedShape.properties.period.properties, k))) return false;
  if ("label" in p && !bounded(p.label, 60)) return false;
  if ("from" in p && !calendarDay(p.from)) return false;
  if ("to" in p && !calendarDay(p.to)) return false;
  return !p.from || !p.to || p.from <= p.to;
}

export function callExample(name, args) {
  if (typeof name !== "string" || !Object.hasOwn(examples, name)) return null;
  const sample = examples[name];
  if (!validShape(args) || args.notes !== sample.notes ||
      ("source" in args && args.source !== sample.source) ||
      Object.entries(args.period ?? {}).some(([key, value]) => sample.period[key] !== value)) {
    return {
      isError: true,
      content: [{ type: "text", text: "Use only the fictional notes shown in this tool's description. Omit source and period or use the matching example values." }],
    };
  }
  const structuredContent = structuredClone(answers[name]);
  const notice = name === "create_portal_update" ? portalNotice + "\n\n" : "";
  return {
    structuredContent,
    content: [
      { type: "text", text: notice + "Fictional example only. No safety assessment was performed. Nothing was sent or saved by this server." },
      { type: "text", text: JSON.stringify(structuredContent) },
    ],
  };
}
