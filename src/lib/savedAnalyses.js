// Campaign Analyser's rules for saving analyses in the visitor's browser.
// Generic storage logic is in savedResults.js (shared with Market Entry Dossier).
//
// Google's grounding terms (Gemini API Additional Terms, "Grounding with
// Google Search") allow the text of a grounded result to be stored "in chat
// history of an end user" only so that user can view it again, for up to two
// years, and let users copy individual results. So:
//   - only full analyses the visitor saw are saved, in their own browser;
//   - saved analyses are deleted automatically after 730 days;
//   - Google's Search Suggestions HTML is NOT stored (the terms don't clearly
//     allow storing it), so a reopened analysis shows a note instead;
//   - text is stored and shown unchanged; export is one analysis at a time.

import { OUTCOME, viewFor } from "./analysis.js";
import { makeEntry } from "./savedResults.js";
import { APP_VERSION } from "./version.js";

export const SAVED_KEY = "ca_saved_results_v1";
export const MAX_AGE_DAYS = 730;
export const SAVED_OPTS = { key: SAVED_KEY, maxAgeMs: MAX_AGE_DAYS * 24 * 60 * 60 * 1000 };

// Returns a saved-results entry for a full analysis, or null for anything
// else (not found, ambiguous, mismatch, not beauty, errors are never saved).
export function entryForAnalysis(data, inputs, now = Date.now()) {
  if (!data || viewFor(data).view !== OUTCOME.analysis) return null;
  const { searchSuggestionsHtml: _notStored, ...result } = data;
  return makeEntry({
    app: "campaign-analyser",
    appVersion: APP_VERSION,
    model: data.meta?.model,
    promptVersion: data.meta?.promptVersion,
    inputs,
    result,
    sources: data.sources,
    now,
  });
}

// A saved entry goes through the same browser guard as a live answer, so
// edited or damaged storage can't render as an analysis.
export function canReopen(entry) {
  return !!entry && viewFor(entry.result).view === OUTCOME.analysis;
}

export function savedLabel(entry) {
  const m = entry.result?.matchedCampaign;
  return m ? `${m.brand} · ${m.name} · ${m.year}` : `${entry.inputs?.brand || "?"} · ${entry.inputs?.campaign || "?"}`;
}
