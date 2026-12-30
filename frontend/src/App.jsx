import { useEffect, useState } from "react";

const SERVICES = ["order-service", "payment-service"];

function parse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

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
      const res = await fetch(url, { method });
      const text = await res.text();
      const body = parse(text);
      if (!res.ok) setMessage(`${label} failed: ${body?.detail || body?.error || res.status}`);
      else setMessage(typeof body === "object" && body ? `${label} done` : text);
    } catch {
      setMessage(`${label} failed: service not reachable`);
    }
    setBusy("");
    load();
  }

  const active = incidents.filter((i) => i.status !== "RESOLVED");
  const resolved = incidents.filter((i) => i.status === "RESOLVED").reverse();
  const escalated = active.filter((i) => i.status === "ESCALATED").length;
  const step = !active.length ? 0 : active.some((i) => i.suggestedFix) ? 3 : busy === "Investigation" ? 2 : 1;

  function card(i) {
    const d = parse(i.diagnosis);
    return (
      <article key={i.id} className={`card incident ${i.status}`}>
        <header>
          <div>
            <strong>{i.id}</strong> <span className="muted">{i.service}</span>
          </div>
          <span className={`badge ${i.status}`}>{i.status}</span>
        </header>
        <p className="muted">{i.severity} severity · opened {new Date(i.openedAt).toLocaleTimeString()}</p>
        {d && (
          <div className="diagnosis">
            <h4>Root cause</h4>
            <p>{d.root_cause}</p>
            <h4>Evidence</h4>
            <p className="evidence">{[d.evidence].flat().map(String).join("; ")}</p>
            <p>Fix: <code>{i.suggestedFix}</code> · Risk: <code>{String(d.risk)}</code></p>
          </div>
        )}
        {i.status === "OPEN" && i.suggestedFix && (
          <div className="row">
            <button className="ok" disabled={!!busy} onClick={() => act("Approve", `/api/incidents/${i.id}/approve`)}>Approve fix</button>
            <button className="ghost" disabled={!!busy} onClick={() => act("Reject", `/api/incidents/${i.id}/reject`)}>Reject</button>
          </div>
        )}
      </article>
    );
  }

  return (
    <main>
      <header className="top">
        <div>
          <h1>Resolve<span>Ops</span> AI</h1>
          <p className="muted">AI on-call engineer for microservices</p>
        </div>
        <span className={`badge ${online ? "RESOLVED" : "OPEN"}`}>{online ? "● Live" : "● Offline"}</span>
      </header>

      <section className="grid three">
        <div className="card stat"><b>{active.length}</b><span className="muted">Active</span></div>
        <div className="card stat"><b>{escalated}</b><span className="muted">Escalated</span></div>
        <div className="card stat"><b>{resolved.length}</b><span className="muted">Resolved</span></div>
      </section>

      <ol className="pipeline">
        {["Detect", "Investigate", "Approve"].map((name, n) => (
          <li key={name} className={step > n ? "on" : ""}>{n + 1}. {name}</li>
        ))}
      </ol>

      <section className="grid two">
        {SERVICES.map((name) => {
          const bad = active.some((i) => i.service === name);
          const state = !online ? "UNKNOWN" : bad ? "INCIDENT" : "HEALTHY";
          return (
            <div key={name} className={`card service ${state}`}>
              <i />
              <div>
                <strong>{name}</strong>
                <div className="muted">{state}</div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="card">
        <h3>Chaos controls</h3>
        <div className="row">
          <button className="danger" disabled={!!busy} onClick={() => act("Break payment", "/api/faults/DOWN")}>Break Payment</button>
          <button className="warn" disabled={!!busy} onClick={() => act("Slow payment", "/api/faults/SLOW")}>Slow Payment</button>
          <button className="ghost" disabled={!!busy} onClick={() => act("Reset", "/api/faults", "DELETE")}>Reset</button>
          <button className="primary" disabled={!!busy || !active.length} onClick={() => act("Investigation", "/api/agent/investigate")}>Investigate with AI</button>
        </div>
        {busy && <p className="note">⏳ {busy} Running...</p>}
        {!busy && message && <p className="note">{message}</p>}
      </section>

      <h2>Active incidents</h2>
      {active.length === 0 && <div className="card muted">Everything is Ok. No any active incident.</div>}
      {[...active].reverse().map(card)}

      {resolved.length > 0 && (
        <details>
          <summary>History ({resolved.length})</summary>
          {resolved.map(card)}
        </details>
      )}
    </main>
  );
}
