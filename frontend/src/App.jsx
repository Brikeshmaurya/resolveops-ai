import { useEffect, useState } from "react";
import Login, { authHeader } from "./Login.jsx";

const SERVICES = [
  { id: "order-service", name: "Order service", icon: "🛒", text: "Takes orders and calls payment" },
  { id: "payment-service", name: "Payment service", icon: "💳", text: "Processes every payment" },
];

const STEPS = [
  ["🔍", "Detect", "A monitor sends test requests and opens an incident."],
  ["🧠", "Investigate", "The agent reads logs and health through MCP tools."],
  ["📚", "Match a runbook", "RAG search finds the closest known fix."],
  ["✅", "Approve and verify", "You decide, the fix runs, test orders confirm it."],
];

const HISTORY_LIMIT = 4;

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("theme") || "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  async function load() {
    try {
      const res = await fetch("/api/incidents");
      if (!res.ok) throw new Error();
      setIncidents(await res.json());
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  async function act(label, url, method = "POST") {
    setBusy(label);
    setMessage("");
    try {
      const res = await fetch(url, { method, headers: authHeader() });
      const text = await res.text();
      const body = parse(text);
      if (!res.ok) {
        setMessage(`${label} failed: ${body?.detail || body?.error || res.status}`);
      } else {
        setMessage(body && typeof body === "object" ? `${label} done` : text);
      }
    } catch {
      setMessage(`${label} failed: service not reachable`);
    }
    setBusy("");
    load();
  }

  const active = incidents.filter((i) => i.status !== "RESOLVED").reverse();
  const resolved = incidents.filter((i) => i.status === "RESOLVED").reverse();
  const escalated = active.filter((i) => i.status === "ESCALATED").length;

  const events = incidents
    .flatMap((i) => [
      { at: i.openedAt, text: `${i.id} opened on ${i.service}`, kind: "bad" },
      i.resolvedAt && { at: i.resolvedAt, text: `${i.id} resolved`, kind: "good" },
    ])
    .filter(Boolean)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 6);

  const mood = !online ? "unknown" : active.length ? "bad" : "good";
  const headline = !online
    ? "Incident service is offline"
    : active.length
      ? "Something needs your attention"
      : "All systems are running";

  function card(i) {
    const d = parse(i.diagnosis);
    return (
      <article key={i.id} className={`incident ${i.status}`}>
        <div className="between">
          <strong>
            {i.id}
            <span className="muted service-name">{i.service}</span>
          </strong>
          <span className={`badge ${i.status}`}>{i.status.toLowerCase()}</span>
        </div>

        <p className="muted small incident-meta">
          {i.severity.toLowerCase()} severity · Opened {new Date(i.openedAt).toLocaleString()}
        </p>

        {d && (
          <div className="diagnosis">
            <div className="diagnosis-section">
              <h4>Root cause</h4>
              <p>{d.root_cause}</p>
            </div>
            <div className="diagnosis-section">
              <h4>Evidence</h4>
              <p className="muted">{[d.evidence].flat().map(String).join("; ")}</p>
            </div>
            <div className="diagnosis-footer">
              <p>
                Fix: <b>{i.suggestedFix === "reset_fault" ? "Reset the fault" : "Escalate to engineer"}</b>
              </p>
              <p>
                Risk: <b>{String(d.risk)}</b>
              </p>
            </div>
          </div>
        )}

        {i.status === "OPEN" && i.suggestedFix && (
          <div className="buttons">
            <button className="btn ok" disabled={!!busy}
              onClick={() => act("Approve", `/api/incidents/${i.id}/approve`)}>
              ✓ Approve fix
            </button>
            <button className="btn plain" disabled={!!busy}
              onClick={() => act("Reject", `/api/incidents/${i.id}/reject`)}>
              Reject
            </button>
          </div>
        )}
      </article>
    );
  }

  return (
    <>
      <nav>
        <a className="brand" href="#top">
          <span className="brand-icon">R</span>
          ResolveOps AI
        </a>
        <div className="links">
          <a href="#incidents">Incidents</a>
          <a href="#how">How it works</a>
          <span className={`pill nav-status ${mood}`}>
            <i />
            {online ? "Live monitoring" : "Disconnected"}
          </span>
          <Login />
          <button className="toggle" role="switch" aria-checked={theme === "dark"}
            aria-label="Toggle dark mode"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <span>{theme === "dark" ? "🌙" : "☀️"}</span>
          </button>

        </div>
      </nav>

      <main id="top">
        <header className="hero">
          <span className="eyebrow">INTELLIGENT INCIDENT MANAGEMENT</span>
          <h1>{headline}</h1>
          <p>Your AI on-call engineer finds the root cause and fixes it only after you approve.</p>
        </header>

        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Service health</h2>
              <p>Monitor the health of your microservices.</p>
            </div>
            <span className="live-label"><i />Real-time status</span>
          </div>
          <div className="services">
            {SERVICES.map((s) => {
              const state = !online ? "unknown" : active.some((i) => i.service === s.id) ? "bad" : "good";
              return (
                <div key={s.id} className={`panel service ${state}`}>
                  <span className="icon">{s.icon}</span>
                  <div className="service-info">
                    <h3>{s.name}</h3>
                    <p className="muted">{s.text}</p>
                  </div>
                  <span className="state">
                    <i />
                    {state === "good" ? "Healthy" : state === "bad" ? "Failing" : "Unknown"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel playground">
          <div className="section-heading">
            <div>
              <span className="eyebrow">INTERACTIVE DEMO</span>
              <h2>Try it yourself</h2>
              <p>Simulate a service failure and watch the AI investigate the incident.</p>
            </div>
            <span className="playground-icon">⚡</span>
          </div>
          <div className="buttons">
            <button className="btn danger" disabled={!!busy}
              onClick={() => act("Break payment", "/api/faults/DOWN")}>
              <span>✕</span> Break payment
            </button>
            <button className="btn warn" disabled={!!busy}
              onClick={() => act("Slow payment", "/api/faults/SLOW")}>
              <span>◷</span> Slow payment
            </button>
            <button className="btn plain" disabled={!!busy}
              onClick={() => act("Reset", "/api/faults", "DELETE")}>
              ↻ Reset
            </button>
            <button className="btn primary" disabled={!!busy || !active.length}
              onClick={() => act("Investigation", "/api/agent/investigate")}>
              ✨ Investigate with AI
            </button>
          </div>
          <p className="note" aria-live="polite">{busy ? `${busy} in progress...` : message}</p>
        </section>

        <section className="stats">
          <div className="panel stat-card">
            <span className="stat-icon red">!</span>
            <b>{active.length}</b>
            <span>Active incidents</span>
          </div>
          <div className="panel stat-card">
            <span className="stat-icon amber">↗</span>
            <b>{escalated}</b>
            <span>Escalated incidents</span>
          </div>
          <div className="panel stat-card">
            <span className="stat-icon green">✓</span>
            <b>{resolved.length}</b>
            <span>Resolved incidents</span>
          </div>
        </section>

        <div className="columns" id="incidents">
          <section className="incident-section">
            <div className="section-heading">
              <div>
                <h2>Incidents</h2>
                <p>Review and manage detected incidents.</p>
              </div>
              <span className="count-label">{active.length} active</span>
            </div>

            {active.length === 0 && (
              <div className="panel empty">
                <span>🎉</span>
                <h3>All clear!</h3>
                <p>No active incidents. Your services are running.</p>
              </div>
            )}

            {active.map(card)}

            {resolved.length > 0 && (
              <details>
                <summary>
                  Recent past incidents ({Math.min(resolved.length, HISTORY_LIMIT)} of {resolved.length})
                </summary>
                {resolved.slice(0, HISTORY_LIMIT).map(card)}
              </details>
            )}
          </section>

          <aside className="activity-section">
            <div className="section-heading">
              <div>
                <h2>Activity</h2>
                <p>Recent system events.</p>
              </div>
            </div>
            <div className="panel activity-panel">
              {events.length === 0 && (
                <p className="muted empty-activity">Nothing yet. Events will appear here.</p>
              )}
              {events.map((e) => (
                <div key={e.text} className={`event ${e.kind}`}>
                  <div>{e.text}</div>
                  <p className="muted">{new Date(e.at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <section id="how">
          <div className="section-heading workflow-heading">
            <div>
              <span className="eyebrow">AUTOMATED WORKFLOW</span>
              <h2>How it works</h2>
              <p>From detecting failures to verifying the fix.</p>
            </div>
          </div>
          <div className="steps">
            {STEPS.map(([icon, title, text], index) => (
              <div className="panel step-card" key={title}>
                <div className="step-top">
                  <span className="step-number">0{index + 1}</span>
                  <span className="icon">{icon}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <div>
          <strong className="footer-brand">ResolveOps AI</strong>
          <p>A student project on reliable microservices.</p>
        </div>
        <div>
          <strong>Built with</strong>
          <p>Spring Boot · PostgreSQL · Python · FastAPI · MCP · Groq · React</p>
        </div>
        <div>
          <strong>Source code</strong>
          <p>
            <a href="https://github.com/Brikeshmaurya/resolveops-ai" target="_blank" rel="noreferrer">
              View GitHub repository ↗
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}