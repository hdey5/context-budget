import test from "node:test";
import assert from "node:assert/strict";
import { allocate, formatBudget } from "../src/plan.ts";
import { parsePlan } from "../src/parse.ts";

const sample = `
window = 1000
reserve = 100

[system]
weight = 2
min = 100
max = 400

[webhook payload]
weight = 3
min = 50
max = 800
`;

test("parses globals and sections", () => {
  const plan = parsePlan(sample);
  assert.equal(plan.window, 1000);
  assert.equal(plan.reserve, 100);
  assert.equal(plan.sections.length, 2);
  assert.equal(plan.sections[1].name, "webhook payload");
});

test("fills minimums before weights", () => {
  const plan = parsePlan(`
window = 300
[a]
weight = 1
min = 50
max = 200
[b]
weight = 1
min = 50
max = 200
`);
  const budget = allocate(plan);
  assert.equal(budget.allocated, 300);
  assert.deepEqual(budget.sections.map((section) => section.tokens), [150, 150]);
});

test("respects maximums and redistributes", () => {
  const plan = parsePlan(`
window = 1000
[a]
weight = 1
min = 0
max = 10
[b]
weight = 1
min = 0
max = 1000
`);
  const budget = allocate(plan);
  assert.equal(budget.sections[0].tokens, 10);
  assert.equal(budget.sections[1].tokens, 990);
});

test("rejects reserve above window", () => {
  const plan = parsePlan("window = 100\nreserve = 200\n[a]\nmin = 0\n");
  assert.throws(() => allocate(plan), /reserve/);
});

test("formats a budget table", () => {
  const budget = allocate(parsePlan(sample));
  const text = formatBudget(budget);
  assert.match(text, /system/);
  assert.match(text, /reserved/);
  assert.match(text, /window/);
});
