import { CONFIDENCE_LEGEND, LEGEND_NOTES, VERDICT_LEGEND } from "../lib/legend.js";

// App-owned legend under the verdict box. Collapsed by default; never mixed
// into the model's text.
export default function VerdictLegend({ verdict, confidence }) {
  return (
    <details className="verdict-legend">
      <summary>How to read this verdict</summary>
      <span className="app-note-label">App note &middot; how the app&rsquo;s rules work, not part of the model&rsquo;s answer</span>
      <h5>Verdicts</h5>
      <ul>
        {VERDICT_LEGEND.map((v) => (
          <li key={v.verdict} className={v.verdict === verdict ? "is-current" : ""}>
            <strong>{v.verdict}:</strong> {v.meaning}
          </li>
        ))}
      </ul>
      <h5>Confidence</h5>
      <ul>
        {CONFIDENCE_LEGEND.map((c) => (
          <li key={c.level} className={c.level === confidence ? "is-current" : ""}>
            <strong>{c.level}:</strong> {c.meaning}
          </li>
        ))}
      </ul>
      {LEGEND_NOTES.map((n, i) => (
        <p key={i}>{n}</p>
      ))}
    </details>
  );
}
