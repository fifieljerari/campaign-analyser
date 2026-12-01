// Compare two saved analyses side by side. Pure code: no network, no model.
//
// Two kinds of content are kept apart, as everywhere in this app:
//   - the model's own words (cultural and commercial ratings and their notes)
//     are passed through exactly as saved, never edited or rephrased;
//   - everything the app works out (verdict, confidence, evidence strength,
//     source mix, the "what changed" line) is computed here from the saved
//     assessment and sources, and shown in separate, labelled elements.

import { CONFIDENCE, SOURCE_TYPES, SOURCE_TYPE_LABEL } from "./analysis.js";
import { canReopen } from "./savedAnalyses.js";

// Strongest first. Used only to say which side is stronger, never to score.
export const EVIDENCE_LEVELS = [
  { key: "pressCorroborated", label: "Corroborated, including trade or business press" },
  { key: "corroborated", label: "Corroborated, but no trade or business press" },
  { key: "uncorroborated", label: "Uncorroborated (one site, or not linked to a source)" },
  { key: "brandOnly", label: "The brand's own claim only" },
  { key: "none", label: "No campaign-level outcome in the sources" },
];

// How strong the commercial evidence is, from the app's saved assessment.
export function evidenceStrength(assessment) {
  const ce = (assessment && assessment.commercialEvidence) || {};
  let key;
  if (!ce.present) key = "none";
  else if (ce.brandOnly) key = "brandOnly";
  else if (ce.corroborated && ce.pressBacked) key = "pressCorroborated";
  else if (ce.corroborated) key = "corroborated";
  else key = "uncorroborated";
  const rank = EVIDENCE_LEVELS.findIndex((l) => l.key === key);
  return {
    key,
    rank,
    label: EVIDENCE_LEVELS[rank].label,
    outcomes: ce.present ? ce.count || 0 : 0,
    nonBrandSites: (assessment && assessment.nonBrandSites) || 0,
  };
}

// Count of sources by the app's source-type tag.
export function sourceMix(sources) {
  const list = Array.isArray(sources) ? sources : [];
  const counts = Object.fromEntries(SOURCE_TYPES.map((t) => [t, 0]));
  let untagged = 0;
  for (const s of list) {
    if (s && counts[s.type] !== undefined) counts[s.type] += 1;
    else untagged += 1;
  }
  return {
    total: list.length,
    counts,
    untagged,
    parts: SOURCE_TYPES.filter((t) => counts[t] > 0).map((t) => ({ type: t, label: SOURCE_TYPE_LABEL[t], count: counts[t] })),
  };
}

export function shortName(entry) {
  const m = entry?.result?.matchedCampaign;
  return m ? `${m.brand} ${m.year}` : entry?.inputs?.brand || "?";
}

// Everything the comparison shows for one saved analysis.
export function snapshot(entry) {
  const r = entry.result;
  const a = r.assessment;
  return {
    id: entry.id,
    savedAt: entry.savedAt,
    model: entry.model || null,
    promptVersion: entry.promptVersion || null,
    campaign: r.matchedCampaign,
    shortName: shortName(entry),
    // App-made
    verdict: a.verdict,
    verdictReason: a.verdictReason,
    confidence: a.confidence,
    confidenceReason: a.confidenceReason,
    commercialNote: a.commercialNote || null,
    evidence: evidenceStrength(a),
    mix: sourceMix(r.sources),
    // The model's own words, as saved (same objects, not copies)
    cultural: r.verdict.cultural,
    commercial: r.verdict.commercial,
  };
}

function evidencePhrase(e) {
  if (e.key === "none") return "no campaign-level outcome";
  const n = `${e.outcomes} campaign-level outcome${e.outcomes === 1 ? "" : "s"}`;
  if (e.key === "pressCorroborated") return `${n}, corroborated including trade press`;
  if (e.key === "corroborated") return `${n}, corroborated but without trade press`;
  if (e.key === "brandOnly") return `${n}, backed only by the brand's own sites`;
  return `${n}, uncorroborated`;
}

// Returns null if either entry can't be reopened (damaged or edited storage).
export function compareAnalyses(entryA, entryB) {
  if (!canReopen(entryA) || !canReopen(entryB)) return null;
  const A = snapshot(entryA);
  const B = snapshot(entryB);
  // Plain "A" and "B" when both sides would get the same short name.
  if (A.shortName === B.shortName) {
    A.shortName = "A";
    B.shortName = "B";
  }
  const c = {
    a: A,
    b: B,
    verdictChanged: A.verdict !== B.verdict,
    confidenceChanged: A.confidence !== B.confidence,
    // positive = B is more confident than A
    confidenceStep: CONFIDENCE.indexOf(A.confidence) - CONFIDENCE.indexOf(B.confidence),
    culturalChanged: A.cultural.rating !== B.cultural.rating,
    commercialChanged: A.commercial.rating !== B.commercial.rating,
    // positive = B has stronger commercial evidence than A
    evidenceStep: A.evidence.rank - B.evidence.rank,
    nonBrandGap: B.evidence.nonBrandSites - A.evidence.nonBrandSites,
    promptVersionDiffers: A.promptVersion !== B.promptVersion,
  };
  c.summary = summarise(c);
  return c;
}

// The one-line "what changed", built only from the app's own fields. Model
// ratings are quoted as single words, never paraphrased.
export function summarise(c) {
  const { a: A, b: B } = c;
  const parts = [];

  if (!c.verdictChanged && !c.confidenceChanged) {
    parts.push(`Same verdict (“${A.verdict}”) and the same ${A.confidence.toLowerCase()} confidence for both.`);
  } else {
    parts.push(`${A.shortName}: “${A.verdict}”, ${A.confidence.toLowerCase()} confidence; ${B.shortName}: “${B.verdict}”, ${B.confidence.toLowerCase()} confidence.`);
  }

  if (c.evidenceStep !== 0) {
    parts.push(`The main difference is commercial evidence: ${A.shortName} has ${evidencePhrase(A.evidence)}; ${B.shortName} has ${evidencePhrase(B.evidence)}.`);
  } else if (c.culturalChanged || c.commercialChanged) {
    const bits = [];
    if (c.culturalChanged) bits.push(`cultural ${A.cultural.rating} vs ${B.cultural.rating}`);
    if (c.commercialChanged) bits.push(`commercial ${A.commercial.rating} vs ${B.commercial.rating}`);
    parts.push(`Commercial evidence is the same kind (${A.evidence.label.toLowerCase()}); the model's ratings differ (${bits.join("; ")}).`);
  } else if (c.verdictChanged || c.confidenceChanged) {
    parts.push(`Commercial evidence and the model's ratings are the same kind, so the difference comes from how many non-brand-owned sites cover each.`);
  }

  parts.push(`Non-brand-owned sites: ${A.evidence.nonBrandSites} vs ${B.evidence.nonBrandSites}.`);
  return parts.join(" ");
}

// Picker defaults: the two newest, with the older one as A.
export function defaultPair(entries) {
  if (!Array.isArray(entries) || entries.length < 2) return null;
  return { a: entries[1].id, b: entries[0].id };
}
