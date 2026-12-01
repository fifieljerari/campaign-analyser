import { test } from "node:test";
import assert from "node:assert/strict";
import { VERDICT, CONFIDENCE } from "../src/lib/analysis.js";
import { VERDICT_LEGEND, CONFIDENCE_LEGEND } from "../src/lib/legend.js";

test("legend explains every verdict the code can produce, and nothing else", () => {
  assert.deepEqual(VERDICT_LEGEND.map((v) => v.verdict).sort(), Object.values(VERDICT).sort());
  for (const v of VERDICT_LEGEND) assert.ok(v.meaning.length > 20, v.verdict);
});

test("legend explains every confidence level, in High/Medium/Low order", () => {
  assert.deepEqual(CONFIDENCE_LEGEND.map((c) => c.level), CONFIDENCE);
  for (const c of CONFIDENCE_LEGEND) assert.ok(c.meaning.length > 20, c.level);
});
