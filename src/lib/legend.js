// Plain-English legend for the verdict and confidence the app sets in
// assessAnalysis(). It describes the existing rules only; it doesn't change
// them. A unit test checks that every verdict and confidence level the code
// can produce has an entry here, so the two can't drift apart.

import { VERDICT } from "./analysis.js";

export const VERDICT_LEGEND = [
  { verdict: VERDICT.success, meaning: "A dated, scoped, campaign-level outcome (sales figure, effectiveness award or measured result) shows a positive business effect, and the cultural rating isn't Negative." },
  { verdict: VERDICT.mixed, meaning: "There is a campaign-level outcome, but the signals disagree: positive commercially with a Negative cultural rating, negative commercially with a Strong cultural rating, or a Mixed commercial rating." },
  { verdict: VERDICT.failure, meaning: "A campaign-level outcome shows a negative business effect, and the cultural impact wasn't Strong enough to offset it." },
  { verdict: VERDICT.cultural, meaning: "No campaign-level business outcome in the sources, but a Strong cultural impact that at least two non-brand-owned sites support." },
  { verdict: VERDICT.someCultural, meaning: "As above, with a Moderate rather than Strong cultural impact." },
  { verdict: VERDICT.insufficient, meaning: "No campaign-level business outcome, and fewer than two non-brand-owned sites (or a cultural rating below Moderate), so neither effect can be judged." },
];

export const CONFIDENCE_LEGEND = [
  { level: "High", meaning: "A campaign-level outcome backed by two or more non-brand-owned sites, at least one of them trade or business press, and at least three distinct non-brand-owned sites overall." },
  { level: "Medium", meaning: "A campaign-level outcome that is uncorroborated (one site), backed only by blogs, aggregators or Wikipedia, or covered by only one or two non-brand sites; or no outcome but three or more non-brand-owned sites." },
  { level: "Low", meaning: "Everything else, including results where every source is brand-owned." },
];

export const LEGEND_NOTES = [
  "Both are set by the app's fixed rules from the answer's structured fields and the search's own source list. The model is never asked for a verdict or a confidence level.",
  "Confidence doesn't depend on how many sources the search returned, only on how many distinct sites are not brand-owned and on whether there is campaign-level commercial evidence.",
  "\"Non-brand-owned sites\" currently counts any source that isn't the brand's own, including coverage of the brand in general, not only of this campaign.",
];
