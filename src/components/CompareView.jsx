import { Dimension, STAMP } from "./Report.jsx";

// Two saved analyses side by side. Built only from what was saved in this
// browser: no fetch, no daily-cap use.
//
// The model's own words (cultural and commercial ratings and notes) are shown
// exactly as saved, through the same <Dimension> the report uses. Everything
// the app works out (verdict, confidence, evidence strength, source mix, the
// "what changed" line) sits in separate boxes labelled as the app's own.

function formatDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function Pair({ a, b, render }) {
  return (
    <div className="cmp-pair">
      <div className="cmp-cell">
        <span className="cmp-side">A</span>
        {render(a)}
      </div>
      <div className="cmp-cell">
        <span className="cmp-side">B</span>
        {render(b)}
      </div>
    </div>
  );
}

function Head({ side, s }) {
  return (
    <div className="cmp-head">
      <div className="cmp-side">Analysis {side}</div>
      <div className="cmp-title">{s.campaign.name}</div>
      <div className="cmp-sub">
        {s.campaign.brand} &middot; {s.campaign.year}
      </div>
      <div className="cmp-date">
        Saved {formatDate(s.savedAt)} &middot; {s.model || "model unknown"} &middot; prompt {s.promptVersion || "before versioning"}
      </div>
    </div>
  );
}

function SourceMix({ mix }) {
  return (
    <>
      <div className="mix-bar" role="img" aria-label={mix.parts.map((p) => `${p.count} ${p.label}`).join(", ")}>
        {mix.parts.map((p) => (
          <span key={p.type} className={"mix-seg is-" + p.type} style={{ flexGrow: p.count }} />
        ))}
        {mix.untagged > 0 && <span className="mix-seg" style={{ flexGrow: mix.untagged }} />}
      </div>
      <ul className="mix-list">
        {mix.parts.map((p) => (
          <li key={p.type}>
            <span className={"mix-dot is-" + p.type} />
            {p.count} {p.label}
          </li>
        ))}
        {mix.untagged > 0 && <li>{mix.untagged} untagged</li>}
      </ul>
      <div className="cmp-small">
        {mix.total} source{mix.total === 1 ? "" : "s"} in all
      </div>
    </>
  );
}

export default function CompareView({ c, onOpen, onBack }) {
  const { a, b } = c;
  return (
    <>
      <div className="example-banner">
        <strong>Comparison of two saved analyses</strong>
        Built from this browser&rsquo;s saved analyses: no new search was run and no quota was used. Each side reflects its
        sources as they were when it was saved.
      </div>

      <div className="exhibit">
        <div className="exhibit-label">Comparison</div>
        <h3 className="exhibit-title">Side by side</h3>

        <div className="cmp-heads">
          <Head side="A" s={a} />
          <Head side="B" s={b} />
        </div>

        <div className="app-callout" role="note">
          <span className="app-note-label">App note &middot; what changed, worked out by the app from the two saved analyses</span>
          {c.summary}
        </div>
        {c.promptVersionDiffers && (
          <p className="cite-note">The two were generated with different prompt versions, so the model was asked slightly different questions.</p>
        )}

        <div className="app-assessment">
          <span className="app-note-label">App assessment &middot; set by the evidence rules, not by the model</span>
          <h4 className="cmp-h">Verdict</h4>
          <Pair
            a={a}
            b={b}
            render={(s) => (
              <>
                <div className={"stamp small cmp-stamp " + (STAMP[s.verdict] || "")}>{s.verdict}</div>
                <p className="cmp-small">{s.verdictReason}</p>
              </>
            )}
          />
          <h4 className="cmp-h">Confidence</h4>
          <Pair
            a={a}
            b={b}
            render={(s) => (
              <>
                <div className="confidence-line">
                  <strong>{s.confidence}</strong>
                </div>
                <p className="cmp-small">{s.confidenceReason}</p>
              </>
            )}
          />
          <h4 className="cmp-h">Commercial evidence strength</h4>
          <Pair
            a={a}
            b={b}
            render={(s) => (
              <>
                <div className="cmp-strong">{s.evidence.label}</div>
                <div className="cmp-small">
                  {s.evidence.outcomes} campaign-level outcome{s.evidence.outcomes === 1 ? "" : "s"} &middot;{" "}
                  {s.evidence.nonBrandSites} non-brand-owned site{s.evidence.nonBrandSites === 1 ? "" : "s"}
                </div>
              </>
            )}
          />
          <h4 className="cmp-h">Source mix</h4>
          <Pair a={a} b={b} render={(s) => <SourceMix mix={s.mix} />} />
        </div>

        <h4 className="cmp-h">Cultural vs commercial rating (the analysis, as saved)</h4>
        <p className="cite-note">The model&rsquo;s own ratings and words, shown unchanged.</p>
        <Pair
          a={a}
          b={b}
          render={(s) => (
            <>
              <Dimension label="Cultural impact" d={s.cultural} />
              {s.commercialNote && (
                <div className="app-callout" role="note">
                  <span className="app-note-label">App note &middot; not part of the model&rsquo;s answer</span>
                  {s.commercialNote}
                </div>
              )}
              <Dimension label="Commercial effect" d={s.commercial} />
            </>
          )}
        />
      </div>

      <div className="cmp-actions">
        <button className="refile-btn" onClick={() => onOpen(a.id)}>
          Open analysis A
        </button>
        <button className="refile-btn" onClick={() => onOpen(b.id)}>
          Open analysis B
        </button>
      </div>
      <button className="refile-btn" style={{ marginTop: 10 }} onClick={onBack}>
        Back to the Form
      </button>
    </>
  );
}

