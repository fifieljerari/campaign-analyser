import { MAX_AGE_DAYS, savedLabel } from "../lib/savedAnalyses.js";

function formatDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// "My saved results": analyses kept in this browser only. Opening one makes
// no API call and doesn't touch the daily cap.
export default function SavedList({ status, entries, onOpen, onExport, onDelete }) {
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
        </>
      )}
    </section>
  );
}
