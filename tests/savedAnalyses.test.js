import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLES } from "../src/data/examples.js";
import { OUTCOME, assessAnalysis } from "../src/lib/analysis.js";
import { canReopen, entryForAnalysis, SAVED_OPTS, MAX_AGE_DAYS } from "../src/lib/savedAnalyses.js";

// A full analysis in the live response shape, built from a hand-written example.
function liveShaped() {
  const ex = EXAMPLES[0].analysis;
  const { sources, ...assessment } = assessAnalysis(ex, ex.sources, ex.citations);
  return {
    ...ex,
    outcome: OUTCOME.analysis,
    isBeauty: true,
    campaignFound: true,
    message: "",
    sources,
    assessment,
    searchQueries: ["q"],
    searchSuggestionsHtml: "<div>chip</div>",
    meta: { model: "gemini-2.5-flash", promptVersion: "2026-11-12" },
  };
}

test("a full analysis is saved with model and prompt version, without Google's Search Suggestions", () => {
  const e = entryForAnalysis(liveShaped(), { brand: "Dove", campaign: "x", year: 2004 });
  assert.ok(e);
  assert.equal(e.model, "gemini-2.5-flash");
  assert.equal(e.promptVersion, "2026-11-12");
  assert.equal(e.appVersion, "1.1.0");
  assert.equal(e.result.searchSuggestionsHtml, undefined);
  assert.ok(e.sources.length > 0);
  assert.ok(canReopen(e));
});

test("saved text is unchanged from the answer", () => {
  const live = liveShaped();
  const e = entryForAnalysis(live, {});
  assert.deepEqual(e.result.verdict, live.verdict);
  assert.deepEqual(e.result.reception, live.reception);
  assert.equal(e.result.context, live.context);
});

test("non-analysis outcomes are never saved", () => {
  assert.equal(entryForAnalysis({ outcome: OUTCOME.notFound, isBeauty: true, campaignFound: false }, {}), null);
  assert.equal(entryForAnalysis({ outcome: OUTCOME.notBeauty, isBeauty: false }, {}), null);
  assert.equal(entryForAnalysis(null, {}), null);
});

test("a damaged saved entry can't reopen as an analysis", () => {
  const e = entryForAnalysis(liveShaped(), {});
  assert.equal(canReopen({ ...e, result: { ...e.result, sources: [] } }), false);
  assert.equal(canReopen({ ...e, result: { ...e.result, assessment: { ...e.result.assessment, verdict: "Amazing" } } }), false);
  assert.equal(canReopen(null), false);
});

test("saved analyses expire after two years, per Google's chat-history allowance", () => {
  assert.equal(MAX_AGE_DAYS, 730);
  assert.equal(SAVED_OPTS.maxAgeMs, 730 * 24 * 60 * 60 * 1000);
});
