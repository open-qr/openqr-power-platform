// Certification-rule lint for the connector files. Run: node lint.mjs
// Rules quoted from learn.microsoft.com/connectors/custom-connectors/certification-submission
// (checked 2026-12-11). Schema validity is a separate step (swagger-cli validate).
import fs from "node:fs";
import path from "node:path";

const dir = path.dirname(new URL(import.meta.url).pathname);
const api = JSON.parse(fs.readFileSync(path.join(dir, "apiDefinition.swagger.json"), "utf8"));
const props = JSON.parse(fs.readFileSync(path.join(dir, "apiProperties.json"), "utf8")).properties;
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

// "Operation and parameter summaries should be phrases of 80 characters or less, and contain only
// alphanumeric characters or parentheses."
const SUMMARY = /^[A-Za-z0-9() ]{1,80}$/;
// "Operation and parameter descriptions should be full, descriptive sentences that end with punctuation."
const SENTENCE = /^[A-Z0-9].*[.!?]$/s;
const PRODUCT_NAMES = /power (apps|automate|bi|pages|platform)|copilot studio|logic apps/i;

const { title, description } = api.info;
if (title.length > 30) fail("info.title", "longer than 30 characters");
if (/\b(api|connector)\b/i.test(title) || PRODUCT_NAMES.test(title)) fail("info.title", "contains a banned word");
if (!/[A-Za-z0-9]$/.test(title)) fail("info.title", "ends in a non-alphanumeric character");
if (!(description.length > 30 && description.length < 500)) fail("info.description", `length ${description.length}, need 31-499`);
if (api.swagger !== "2.0") fail("swagger", "must be 2.0");

const meta = Object.fromEntries((api["x-ms-connector-metadata"] ?? []).map((m) => [m.propertyName, m.propertyValue]));
for (const k of ["Website", "Privacy policy", "Categories"]) if (!meta[k]) fail("x-ms-connector-metadata", `missing ${k}`);

const color = props.iconBrandColor?.toLowerCase();
if (!/^#[0-9a-f]{6}$/.test(color ?? "") || color === "#ffffff" || color === "#007ee5") fail("iconBrandColor", `invalid ${color}`);

function walkSchema(where, schema) {
  if (!schema || schema.$ref) return;
  if (schema["x-ms-summary"] && !SUMMARY.test(schema["x-ms-summary"])) fail(where, `x-ms-summary "${schema["x-ms-summary"]}"`);
  if (schema.description && !SENTENCE.test(schema.description)) fail(where, `description not a sentence: "${schema.description}"`);
  for (const [k, v] of Object.entries(schema.properties ?? {})) walkSchema(`${where}.${k}`, v);
  if (schema.items) walkSchema(`${where}[]`, schema.items);
}

const ids = new Set();
for (const [p, ops] of Object.entries(api.paths)) {
  for (const [method, op] of Object.entries(ops)) {
    const where = `${method.toUpperCase()} ${p}`;
    if (!op.operationId) fail(where, "missing operationId");
    if (ids.has(op.operationId)) fail(where, "duplicate operationId");
    ids.add(op.operationId);
    if (!SUMMARY.test(op.summary ?? "")) fail(where, `summary "${op.summary}"`);
    if (!SENTENCE.test(op.description ?? "")) fail(where, "description not a sentence");
    if (!op["x-ms-visibility"]) fail(where, "missing x-ms-visibility");
    const ok = Object.entries(op.responses ?? {}).filter(([c]) => c.startsWith("2"));
    if (!ok.length || ok.some(([, r]) => !r.schema)) fail(where, "2xx response without a schema");
    if (op.responses?.default) fail(where, "default response");
    for (const prm of op.parameters ?? []) {
      if (prm.in === "body") { walkSchema(`${where} body`, prm.schema); continue; }
      if (!SUMMARY.test(prm["x-ms-summary"] ?? "")) fail(`${where} ${prm.name}`, `x-ms-summary "${prm["x-ms-summary"]}"`);
      if (!SENTENCE.test(prm.description ?? "")) fail(`${where} ${prm.name}`, "description not a sentence");
      if (prm.required && prm["x-ms-visibility"] === "internal" && prm.default === undefined) fail(`${where} ${prm.name}`, "internal+required needs a default");
    }
  }
}
for (const [k, v] of Object.entries(api.definitions)) walkSchema(`definitions.${k}`, v);

for (const f of ["apiDefinition.swagger.json", "apiProperties.json", "README.md"]) {
  if (fs.readFileSync(path.join(dir, f), "utf8").includes("\u2014")) fail(f, "contains an em dash");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`ok: ${ids.size} operations (${[...ids].join(", ")})`);
