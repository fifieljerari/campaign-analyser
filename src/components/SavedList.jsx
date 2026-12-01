import { useState } from "react";
import { MAX_AGE_DAYS, savedLabel } from "../lib/savedAnalyses.js";
import { defaultPair } from "../lib/compareAnalyses.js";

function formatDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// Pick two saved analyses to compare. Uses saved results only.
function ComparePicker({ entries, onCompare }) {
  const initial = defaultPair(entries);
  const [a, setA] = useState(initial?.a || "");
  const [b, setB] = useState(initial?.b || "");
  const [same, setSame] = useState(false);
  const ids = entries.map((e) => e.id);
  // Fall back to the defaults if a picked entry was deleted.
  const pickA = ids.includes(a) ? a : initial?.a;
  const pickB = ids.includes(b) ? b : initial?.b;

  return (
    <div className="compare-picker">
      <h4>Compare two analyses</h4>
      {entries.length < 2 ? (
        <p className="empty-line">
          Compare needs at least two saved analyses. You have {entries.length === 0 ? "none yet" : "one"}. Run{" "}
          {entries.length === 0 ? "two analyses" : "another analysis"} (for example a rival brand&rsquo;s campaign from the same
          year) and each is saved here automatically. Comparing uses only these saved analyses: no new search and no daily
          quota used.
        </p>
      ) : (
        <>
          <p className="examples-sub">Pick any two. Comparing uses only these saved analyses: no new search and no daily quota used.</p>
          <div className="compare-selects">
            {[
              ["A", pickA, setA],
              ["B", pickB, setB],
            ].map(([side, value, set]) => (
              <div key={side}>
                <label htmlFor={"cmp-" + side}>Analysis {side}</label>
                <select id={"cmp-" + side} value={value} onChange={(ev) => set(ev.target.value)}>
                  {entries.map((e) => (
                    <option key={e.id} value={e.id}>
                      {savedLabel(e)} ({formatDate(e.savedAt)})
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                const isSame = pickA === pickB;
                setSame(isSame);
                if (!isSame) onCompare(pickA, pickB);
              }}
            >
              Compare
            </button>
          </div>
          {same && <p className="compare-same">Pick two different analyses.</p>}
        </>
      )}
    </div>
  );
}

// "My saved results": analyses kept in this browser only. Opening one makes
// no API call and doesn't touch the daily cap.
export default function SavedList({ status, entries, onOpen, onExport, onDelete, onCompare }) {
  return (
    <section className="saved-block">
      <div className="examples-label">My saved results</div>
      <p className="examples-sub">
        Every full analysis you run is saved in this browser only (nothing is sent anywhere). Opening one makes no new search
        and doesn&rsquo;t use the daily quota. Saved analyses are deleted automatically after two years ({MAX_AGE_DAYS} days),
        as Google&rsquo;s terms for search-grounded answers require. Clearing your browser data deletes them too.
      </p>
      {status === "unavailable" ? (
        <p className="empty-line">This browser isn&rsquo;t allowing the page to store data (private mode or blocked storage), so analyses can&rsquo;t be saved here.</p>
      ) : (
        <>
          {status === "corrupt" && <p className="empty-line">Some saved data couldn&rsquo;t be read and was skipped.</p>}
          {entries.length === 0 ? (
            <p className="empty-line">No saved analyses yet. Each full analysis you run will appear here.</p>
          ) : (
            <ul className="saved-list">
              {entries.map((e) => (
                <li className="saved-item" key={e.id}>
                  <div>
                    <div className="saved-title">{savedLabel(e)}</div>
                    <div className="saved-meta">
                      {formatDate(e.savedAt)} &middot; {e.result?.assessment?.verdict} &middot; {e.result?.assessment?.confidence} confidence
                    </div>
                  </div>
                  <div className="saved-actions">
                    <button type="button" className="mini-btn" onClick={() => onOpen(e)}>Open</button>
                    <button type="button" className="mini-btn" onClick={() => onExport(e)}>Export</button>
                    <button type="button" className="mini-btn danger" onClick={() => onDelete(e)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ComparePicker entries={entries} onCompare={onCompare} />
        </>
      )}
    </section>
  );
}
