import React, { useState } from "react";
import { CheckCircle2, FlaskConical, Play, RotateCcw, Sliders, WifiOff } from "lucide-react";

const FIXTURE_META = [
  { key: "safe", label: "SAFE", sub: "D1=10m, D2=0m, fresh (~2.8%)" },
  { key: "watch", label: "WATCH", sub: "D1=30m, D2=0m, fresh (~40.1%)" },
  { key: "high_risk", label: "HIGH_RISK", sub: "D1=32m, D2=0m, >=45% (~46.7%)" },
  { key: "patchy", label: "PATCHY", sub: "D1=30m, Age1=45m (~44.3%)" },
  { key: "missed", label: "MISSED", sub: "D1=50m, negative slack (~89.6%)" },
  { key: "onward_delay", label: "ONWARD_DELAY", sub: "D1=30m, D2=25m (~1.0%)" },
  { key: "uncertain", label: "UNCERTAIN", sub: "Age1=75m (>60m expired)" },
];

const DEMO_SCRIPT = [
  { time: "0:00–0:20", step: "Foggy-night title + corridor", note: "Delay alone doesn't answer whether your CNB connection survives." },
  { time: "0:20–0:40", step: "WATCH → ONWARD_DELAY", note: "Risk drops from ~40.1% to ~1.0% when Leg 2 is also delayed—both legs matter." },
  { time: "0:40–1:05", step: "PATCHY (stale data)", note: "Cedar won't trust stale data at moderate risk (~44.3%, age 45 min)." },
  { time: "1:05–1:35", step: "MISSED + fallback + SNS", note: "Negative slack (~89.6%), Cedar denies, P90 fallback chosen, one SNS email sent." },
  { time: "1:35–2:00", step: "UNCERTAIN (data gate)", note: "Missing or >60m stale data never shows SAFE; instructs passenger to verify." },
];

export function ScenarioLabView({
  activeFixture,
  sim,
  setSim,
  onFixture,
  onSimulate,
  onSimulateNull,
  onReset,
  busy,
  onGoMonitor,
}) {
  const [verifyData, setVerifyData] = useState(null);
  const [verifying, setVerifying] = useState(false);

  async function runSelfTest() {
    setVerifying(true);
    try {
      const res = await fetch("/api/verify", { method: "POST" });
      const json = await res.json();
      setVerifyData(json);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="view-stack">
      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <FlaskConical size={13} /> 7 Reproducible Blueprint Fixtures
            </div>
            <button className="btn-sm" onClick={onReset} disabled={busy}>
              <RotateCcw size={12} /> Reset Demo
            </button>
          </div>

          <div className="fixture-grid">
            {FIXTURE_META.map((f) => (
              <button
                key={f.key}
                className={`fixture-btn ${activeFixture === f.key ? "active" : ""}`}
                onClick={() => onFixture(f.key)}
                disabled={busy}
              >
                <div className="fixture-btn-title">{f.label}</div>
                <div className="fixture-btn-sub">{f.sub}</div>
              </button>
            ))}
          </div>

          <div className="btn-row">
            <button className="btn btn-primary" onClick={onGoMonitor}>
              View Active Result in Monitor →
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <Sliders size={13} /> Custom Fog &amp; Staleness Simulator
            </div>
          </div>

          <div className="slider-group" style={{ borderTop: "none", paddingTop: 0 }}>
            <div className="slider-row">
              <div className="slider-label">
                <span>Leg 1 Arrival Delay (D1)</span>
                <span className="mono">{sim.d1} min</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                value={sim.d1}
                onChange={(e) => setSim({ ...sim, d1: Number(e.target.value) })}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Leg 2 Departure Delay (D2)</span>
                <span className="mono">{sim.d2} min</span>
              </div>
              <input
                type="range"
                min="0"
                max="60"
                value={sim.d2}
                onChange={(e) => setSim({ ...sim, d2: Number(e.target.value) })}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Leg 1 Update Age (age1)</span>
                <span className="mono">{sim.age1} min</span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                value={sim.age1}
                onChange={(e) => setSim({ ...sim, age1: Number(e.target.value) })}
              />
            </div>

            <div className="slider-row">
              <div className="slider-label">
                <span>Extra Passenger Walk Buffer</span>
                <span className="mono">{sim.passenger_buffer_mins} min</span>
              </div>
              <input
                type="range"
                min="0"
                max="20"
                value={sim.passenger_buffer_mins}
                onChange={(e) =>
                  setSim({ ...sim, passenger_buffer_mins: Number(e.target.value) })
                }
              />
            </div>

            <div className="btn-row">
              <button className="btn btn-primary" onClick={onSimulate} disabled={busy}>
                <Play size={13} /> Apply Custom Simulation
              </button>
              <button className="btn" onClick={onSimulateNull} disabled={busy}>
                <WifiOff size={13} /> Simulate NULL Feed
              </button>
            </div>
          </div>
        </section>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <CheckCircle2 size={13} /> Live 7-Fixture Engine Self-Test
            </div>
            <button className="btn-sm" onClick={runSelfTest} disabled={verifying}>
              {verifying ? "Running…" : "Run Verification Matrix"}
            </button>
          </div>

          {!verifyData ? (
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Click &ldquo;Run Verification Matrix&rdquo; to execute all 7 blueprint scenarios
              against the live risk engine and Cedar policy gate.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fixture</th>
                    <th>Status</th>
                    <th>Risk %</th>
                    <th>Cedar Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {verifyData.results.map((r) => (
                    <tr key={r.fixture}>
                      <td className="mono">{r.fixture}</td>
                      <td>
                        <span className={`status-pill pill-${r.status}`}>{r.status}</span>
                      </td>
                      <td className="mono">
                        {r.risk_percentage !== null ? `${r.risk_percentage}%` : "N/A"}
                      </td>
                      <td className="mono" style={{ fontSize: 11 }}>
                        {r.cedar_allowed === null
                          ? "DATA GATE"
                          : r.cedar_allowed
                          ? "PERMIT"
                          : `DENY (${r.cedar_reasons.join(", ")})`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-label">2:45 Hackathon Demo Cue Card</div>
          </div>
          <div className="cue-list">
            {DEMO_SCRIPT.map((c) => (
              <div key={c.time} className="cue-item">
                <span className="mono cue-time">{c.time}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{c.step}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.note}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
