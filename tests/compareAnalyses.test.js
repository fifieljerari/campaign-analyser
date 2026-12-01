import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLES } from "../src/data/examples.js";
import { OUTCOME, assessAnalysis } from "../src/lib/analysis.js";
import { makeEntry } from "../src/lib/savedResults.js";
import { compareAnalyses, defaultPair, evidenceStrength, sourceMix, EVIDENCE_LEVELS } from "../src/lib/compareAnalyses.js";

// A saved entry in the live response shape, built from a hand-written example
// (the same way tests/savedAnalyses.test.js does). No API call.
function savedFrom(ex, now, id) {
  const a = structuredClone(ex.analysis); // tests below edit entries; keep EXAMPLES untouched
  const { sources, ...assessment } = assessAnalysis(a, a.sources, a.citations);
  const result = { ...a, outcome: OUTCOME.analysis, isBeauty: true, campaignFound: true, message: "", sources, assessment };
  return makeEntry({ app: "campaign-analyser", model: "gemini-2.5-flash", promptVersion: "2026-11-12", inputs: {}, result, now, id });
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const dove = () => savedFrom(EXAMPLES[0], 1, "dove");
const aesop = () => savedFrom(EXAMPLES[1], 2, "aesop");

test("Dove vs Aesop: verdict, confidence, evidence and source mix side by side", () => {
  const c = compareAnalyses(dove(), aesop());
  assert.equal(c.a.verdict, "Success");
  assert.equal(c.b.verdict, "Some cultural impact, commercial effect unproven");
  assert.equal(c.a.confidence, "Medium");
  assert.equal(c.b.confidence, "Medium");
  assert.equal(c.a.evidence.key, "uncorroborated");
  assert.equal(c.b.evidence.key, "none");
  assert.equal(c.evidenceStep, -2); // B is weaker
  assert.deepEqual(c.a.mix.counts, { brand_owned: 0, trade_press: 0, news: 0, academic: 1, blog_aggregator: 4 });
  assert.deepEqual(c.b.mix.counts, { brand_owned: 0, trade_press: 0, news: 3, academic: 0, blog_aggregator: 1 });
});

test("the what-changed line is computed from the app's fields", () => {
  const c = compareAnalyses(dove(), aesop());
  assert.equal(
    c.summary,
    "Dove 2004: “Success”, medium confidence; Aesop 2023: “Some cultural impact, commercial effect unproven”, medium confidence. The main difference is commercial evidence: Dove 2004 has 1 campaign-level outcome, uncorroborated; Aesop 2023 has no campaign-level outcome. Non-brand-owned sites: 4 vs 4."
  );
  assert.equal(c.summary.includes("\n"), false);
});

test("the model's own text is passed through exactly as saved", () => {
  const a = dove();
  const b = aesop();
  const before = clone([a, b]);
  const c = compareAnalyses(a, b);
  assert.deepEqual(c.a.cultural, before[0].result.verdict.cultural);
  assert.deepEqual(c.a.commercial, before[0].result.verdict.commercial);
  assert.deepEqual(c.b.cultural, before[1].result.verdict.cultural);
  assert.deepEqual(c.b.commercial, before[1].result.verdict.commercial);
  // Comparing doesn't change the saved entries either.
  assert.deepEqual([a, b], before);
});

test("the same campaign twice is labelled A and B, and says nothing changed", () => {
  const c = compareAnalyses(dove(), savedFrom(EXAMPLES[0], 3, "dove2"));
  assert.equal(c.a.shortName, "A");
  assert.equal(c.summary, "Same verdict (“Success”) and the same medium confidence for both. Non-brand-owned sites: 4 vs 4.");
});

test("same evidence, different model ratings: says the ratings differ", () => {
  const b = aesop();
  b.result.verdict.cultural = { ...b.result.verdict.cultural, rating: "Strong" };
  b.result.assessment.verdict = "Strong cultural impact, commercial effect unproven";
  const a = aesop();
  a.id = "a2";
  a.result.matchedCampaign = { ...a.result.matchedCampaign, year: 2022 };
  const c = compareAnalyses(a, b);
  assert.match(c.summary, /Commercial evidence is the same kind \(no campaign-level outcome in the sources\); the model's ratings differ \(cultural Moderate vs Strong\)\./);
});

test("same evidence and ratings, different confidence: points to site coverage", () => {
  const a = aesop();
  const b = aesop();
  b.id = "b2";
  b.result.matchedCampaign = { ...b.result.matchedCampaign, year: 2022 };
  b.result.assessment.confidence = "Low";
  b.result.assessment.nonBrandSites = 1;
  const c = compareAnalyses(a, b);
  assert.equal(c.confidenceStep, -1);
  assert.match(c.summary, /difference comes from how many non-brand-owned sites cover each\. Non-brand-owned sites: 4 vs 1\.$/);
});

test("evidence strength covers every case, strongest first", () => {
  const e = (ce) => evidenceStrength({ commercialEvidence: ce, nonBrandSites: 3 }).key;
  assert.equal(e({ present: true, count: 2, corroborated: true, pressBacked: true }), "pressCorroborated");
  assert.equal(e({ present: true, count: 1, corroborated: true, pressBacked: false }), "corroborated");
  assert.equal(e({ present: true, count: 1, corroborated: false }), "uncorroborated");
  assert.equal(e({ present: true, count: 1, brandOnly: true }), "brandOnly");
  assert.equal(e({ present: false }), "none");
  assert.equal(e(undefined), "none");
  assert.deepEqual(EVIDENCE_LEVELS.map((l) => l.key), ["pressCorroborated", "corroborated", "uncorroborated", "brandOnly", "none"]);
});

test("source mix counts each tag and untagged sources", () => {
  const m = sourceMix([{ type: "brand_owned" }, { type: "trade_press" }, { type: "trade_press" }, {}, null]);
  assert.equal(m.total, 5);
  assert.equal(m.counts.trade_press, 2);
  assert.equal(m.untagged, 2);
  assert.deepEqual(m.parts.map((p) => p.type), ["brand_owned", "trade_press"]);
});

test("a damaged saved entry is not compared", () => {
  const bad = dove();
  delete bad.result.assessment;
  assert.equal(compareAnalyses(bad, aesop()), null);
});

test("defaultPair picks the two newest, older one as A; null below two", () => {
  assert.equal(defaultPair([{ id: "x" }]), null);
  assert.deepEqual(defaultPair([{ id: "new" }, { id: "old" }]), { a: "old", b: "new" });
});
