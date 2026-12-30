import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildCopiedBrief,
  mapDraftToBrief,
  updateChecklistItem,
} from "./textUtils.js";
import "./App.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";
const SAMPLE_REQUEST =
  "Build a modern website for our restaurant. Customers should be able to view the menu and contact us. We need it quickly. We will provide the menu text and images. Please launch by 30 March 2027.";

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return Promise.reject(new Error("Clipboard access is unavailable."));
}

function AutoSizeTextarea({ value, onChange, ...props }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      {...props}
      ref={textareaRef}
      value={value}
      onChange={onChange}
    />
  );
}

function StatusBadge({ status }) {
  const labels = {
    checking: "Checking backend",
    connected: "Backend connected",
    unavailable: "Backend unavailable",
  };
  return (
    <span className={`status status--${status}`} role="status">
      <span className="status__dot" aria-hidden="true" />
      {labels[status]}
    </span>
  );
}

function Finding({ item, tone }) {
  return (
    <article className={`finding finding--${tone}`}>
      <div>
        <h3>{item.text}</h3>
        {item.reason && <p className="finding__reason">{item.reason}</p>}
        {item.suggestion && (
          <p className="finding__suggestion">{item.suggestion}</p>
        )}
      </div>
      {item.evidence && (
        <blockquote>
          <span>Evidence</span>
          “{item.evidence}”
        </blockquote>
      )}
    </article>
  );
}

function HighlightedRequest({ request, vagueTerms }) {
  const parts = useMemo(() => {
    if (!vagueTerms.length) return [request];
    const terms = vagueTerms.map((item) => item.phrase);
    const expression = new RegExp(
      `(${terms
        .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|")})`,
      "gi",
    );
    return request.split(expression);
  }, [request, vagueTerms]);

  return (
    <div className="request-preview">
      {parts.map((part, index) =>
        vagueTerms.some(
          (item) => item.phrase.toLowerCase() === part.toLowerCase(),
        ) ? (
          <mark key={`${part}-${index}`}>{part}</mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </div>
  );
}

export default function App() {
  const [request, setRequest] = useState("");
  const [backendStatus, setBackendStatus] = useState("checking");
  const [analysis, setAnalysis] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const analysisIdRef = useRef(0);

  useEffect(() => {
    let ignore = false;
    fetch(`${API_BASE_URL}/api/health`)
      .then((response) => {
        if (!response.ok) throw new Error("Health check failed");
        return response.json();
      })
      .then((data) => {
        if (!ignore && data.status === "ok") setBackendStatus("connected");
      })
      .catch(() => {
        if (!ignore) setBackendStatus("unavailable");
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function analyze() {
    const analysisId = ++analysisIdRef.current;
    setLoading(true);
    setError("");
    setAnalysis(null);
    setChecklist([]);
    setBrief(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText: request }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Analysis failed.");
      if (analysisId !== analysisIdRef.current) return;
      setAnalysis(data);
      setChecklist(data.deliverablesChecklist);
      setBrief(mapDraftToBrief(data.draftBrief));
    } catch (requestError) {
      if (analysisId === analysisIdRef.current) setError(requestError.message);
    } finally {
      if (analysisId === analysisIdRef.current) setLoading(false);
    }
  }

  function updateChecklist(id, checked) {
    setChecklist((items) =>
      updateChecklistItem(items, id, { confirmed: checked }),
    );
  }

  function updateChecklistText(id, text) {
    setChecklist((items) => updateChecklistItem(items, id, { text }));
  }

  function updateBrief(field, value) {
    setBrief((current) => ({ ...current, [field]: value }));
  }

  function updateBriefSection(section, index, value) {
    setBrief((current) => ({
      ...current,
      [section]: current[section].map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));
  }

  async function copy(value, label) {
    try {
      await copyText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access is unavailable.");
    }
  }

  const completeBrief = brief ? buildCopiedBrief(brief, checklist) : "";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="BriefReady home">
          <span className="brand__mark">B</span>
          <span>BriefReady</span>
        </a>
        <StatusBadge status={backendStatus} />
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">Move 2 · Rules-based analysis</p>
          <h1>Turn a messy request into a clear brief.</h1>
          <p className="hero__copy">
            Paste a client request to trace explicit requirements, identify
            unclear wording, and prepare a transparent project brief.
          </p>
        </section>

        <section className="workspace" aria-labelledby="request-heading">
          <div className="workspace__heading">
            <div>
              <p className="step-label">Step 1</p>
              <h2 id="request-heading">Paste the client request</h2>
            </div>
            <span className="character-count">{request.length} / 20,000</span>
          </div>
          <label className="sr-only" htmlFor="client-request">
            Client project request
          </label>
          <textarea
            id="client-request"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder="Paste the client’s project request here..."
          />
          <div className="workspace__footer">
            <p>
              Deterministic rules only. No external model or API is used.
            </p>
            <div className="button-row">
              <button
                className="button-secondary"
                type="button"
                onClick={() => setRequest(SAMPLE_REQUEST)}
              >
                Fill sample request
              </button>
              <button
                type="button"
                disabled={!request.trim() || loading}
                onClick={analyze}
              >
                {loading ? "Analyzing..." : "Analyze request"}
              </button>
            </div>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
        </section>

        {analysis && (
          <section className="results" aria-live="polite">
            <div className="section-heading">
              <p className="step-label">Analysis complete</p>
              <h2>{analysis.summary}</h2>
            </div>

            <div className="analysis-grid">
              <article className="panel">
                <h2>Original request</h2>
                <HighlightedRequest
                  request={analysis.originalRequest}
                  vagueTerms={analysis.vagueTerms}
                />
              </article>
              <article className="panel">
                <h2>Confirmed requirements</h2>
                {analysis.confirmedRequirements.map((item) => (
                  <Finding key={item.id} item={item} tone="confirmed" />
                ))}
              </article>
              <article className="panel">
                <h2>Unclear requirements</h2>
                {analysis.unclearRequirements.map((item) => (
                  <Finding key={item.id} item={item} tone="unclear" />
                ))}
                {!analysis.unclearRequirements.length && (
                  <p className="empty-state">No vague terms detected.</p>
                )}
              </article>
              <article className="panel">
                <h2>Missing details</h2>
                {analysis.missingDetails.map((item) => (
                  <div className="missing-item" key={item.id}>
                    <strong>{item.area}</strong>
                    <span>{item.status}</span>
                    <p>{item.description}</p>
                  </div>
                ))}
              </article>
            </div>

            <div className="content-grid">
              <article className="panel">
                <div className="panel-heading">
                  <h2>Editable deliverables</h2>
                  <span>Confirmed items only</span>
                </div>
                {checklist.map((item) => (
                  <div className="check-row" key={item.id}>
                    <input
                      type="checkbox"
                      checked={item.confirmed}
                      onChange={(event) =>
                        updateChecklist(item.id, event.target.checked)
                      }
                    />
                    <div>
                      <AutoSizeTextarea
                        className="check-row__title"
                        aria-label="Checklist item title"
                        value={item.text}
                        onChange={(event) =>
                          updateChecklistText(item.id, event.target.value)
                        }
                      />
                      <small>{item.source}</small>
                    </div>
                  </div>
                ))}
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <h2>Prioritized client questions</h2>
                  <span>{analysis.clientQuestions.length} questions</span>
                </div>
                {analysis.clientQuestions.map((item) => (
                  <div className="question" key={item.id}>
                    <div>
                      <span className={`priority priority--${item.priority}`}>
                        {item.priority}
                      </span>
                      <p>{item.question}</p>
                      <small>{item.reason}</small>
                    </div>
                    <button
                      className="copy-button"
                      type="button"
                      onClick={() => copy(item.question, item.id)}
                    >
                      {copied === item.id ? "Copied" : "Copy"}
                    </button>
                  </div>
                ))}
              </article>
            </div>

            {brief && (
              <article className="panel brief-panel">
                <div className="panel-heading">
                  <h2>Editable draft brief</h2>
                  <button
                    type="button"
                    onClick={() => copy(completeBrief, "brief")}
                  >
                    {copied === "brief" ? "Copied complete brief" : "Copy complete brief"}
                  </button>
                </div>
                <label>
                  Project overview
                  <AutoSizeTextarea
                    value={brief.projectOverview}
                    onChange={(event) =>
                      updateBrief("projectOverview", event.target.value)
                    }
                  />
                </label>
                {[
                  ["features", "Features"],
                  ["pages", "Pages / sections"],
                  ["roles", "User roles"],
                  ["design", "Design"],
                  ["constraints", "Constraints"],
                  ["responsibilities", "Responsibilities"],
                  ["deadlines", "Deadlines"],
                ].map(([section, title]) => (
                  <div className="brief-section" key={section}>
                    <h3>{title}</h3>
                    {brief[section].length
                      ? brief[section].map((value, index) => (
                          <AutoSizeTextarea
                            key={`${section}-${index}`}
                            value={value}
                            onChange={(event) =>
                              updateBriefSection(
                                section,
                                index,
                                event.target.value,
                              )
                            }
                          />
                        ))
                      : <p className="empty-section">No {title.toLowerCase()} identified.</p>}
                  </div>
                ))}
                <div className="brief-section">
                  <h3>Unresolved fields</h3>
                  {brief.unresolvedFields.length
                    ? brief.unresolvedFields.map((item, index) => (
                        <p key={`${item.field}-${index}`}>
                          <span>
                            <strong>Field:</strong> {item.field}
                          </span>
                          <small>
                            <strong>Status:</strong> {item.status}
                          </small>
                        </p>
                      ))
                    : <p className="empty-section">No unresolved fields.</p>}
                </div>
              </article>
            )}
          </section>
        )}
      </main>

      <footer>
        <span>BriefReady · HackTheFuture Round 2</span>
        <span>Move 2 · Deterministic analysis</span>
      </footer>
    </div>
  );
}
