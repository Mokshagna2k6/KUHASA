import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  HelpCircle,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Train,
} from "lucide-react";

const FIXTURE_META = [
  { key: "safe", label: "SAFE", sub: "D1=10m, D2=0m, fresh" },
  { key: "watch", label: "WATCH", sub: "D1=30m, D2=0m, ~40.1%" },
  { key: "high_risk", label: "HIGH_RISK", sub: "D1=32m, D2=0m, >=45%" },
  { key: "patchy", label: "PATCHY", sub: "D1=30m, Age1=45m" },
  { key: "missed", label: "MISSED", sub: "D1=50m, negative slack" },
  { key: "onward_delay", label: "ONWARD_DELAY", sub: "D1=30m, D2=25m -> ~1%" },
  { key: "uncertain", label: "UNCERTAIN", sub: "Age1=75m (>60m expired)" },
];

const CEDAR_RULES = [
  { id: "negative-expected-slack", expr: "expected_slack_mins < 0" },
  { id: "high-miss-probability", expr: "risk_percentage >= 45" },
  { id: "stale-data-moderate-risk", expr: "max_leg_stale_mins > 30 && risk_percentage > 40" },
];

function formatMinsToClock(mins) {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function StatusIcon({ status, size = 24 }) {
  if (status === "SAFE") return <CheckCircle2 size={size} />;
  if (status === "WATCH") return <AlertTriangle size={size} />;
  if (status === "ALERT") return <ShieldAlert size={size} />;
  return <HelpCircle size={size} />;
}

export default function App() {
  const [data, setData] = useState(null);
  const [activeFixture, setActiveFixture] = useState("safe");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [sim, setSim] = useState({
    d1: 10,
    d2: 0,
    age1: 2,
    age2: 2,
    passenger_buffer_mins: 0,
  });

  async function loadJourney() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/journey/demo-1");
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const json = await res.json();
      setData(json);
      syncSimFromJourney(json.journey, json.evaluation);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function syncSimFromJourney(journey, evaluation) {
    if (!journey) return;
    const dq = evaluation?.data_quality;
    setSim({
      d1: journey.leg1_delay_mean ?? 0,
      d2: journey.leg2_delay_mean ?? 0,
      age1: dq?.leg1_age_mins ?? 2,
      age2: dq?.leg2_age_mins ?? 2,
      passenger_buffer_mins: journey.passenger_buffer_mins ?? 0,
    });
  }

  useEffect(() => {
    loadJourney();
  }, []);

  async function handleFixture(key) {
    setBusy(true);
    setActiveFixture(key);
    setError(null);
    try {
      const res = await fetch(`/api/journey/demo-1/fixture/${key}`, { method: "POST" });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const json = await res.json();
      setData(json);
      syncSimFromJourney(json.journey, json.evaluation);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulate() {
    setBusy(true);
    setActiveFixture("custom");
    setError(null);
    try {
      const res = await fetch("/api/journey/demo-1/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sim),
      });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setBusy(true);
    setActiveFixture("safe");
    setError(null);
    try {
      const res = await fetch("/api/journey/demo-1/reset", { method: "POST" });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const json = await res.json();
      setData(json);
      syncSimFromJourney(json.journey, json.evaluation);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="shell">
        <div className="card">Loading KUHASA Fog Shield telemetry…</div>
      </div>
    );
  }

  const journey = data?.journey || {};
  const ev = data?.evaluation || {};
  const risk = ev.risk;
  const dq = ev.data_quality || {};
  const cedar = ev.cedar;
  const fallback = ev.fallback;
  const alerts = data?.alerts || [];
  const snsLog = data?.sns_log || [];
  const status = ev.status || "UNCERTAIN";

  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const estArr = schedArr + (journey.leg1_delay_mean ?? 0);
  const estDep = schedDep + (journey.leg2_delay_mean ?? 0);

  return (
    <div className="shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Train size={20} />
          </div>
          <div>
            <div className="brand-title">
              KUHASA <span className="pill">FOG SHIELD v2</span>
            </div>
            <div className="brand-sub">
              Connection-Risk Intelligence • North Indian Winter Fog Corridor
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="pill pill-sim">
            <Radio size={12} /> Simulated Telemetry &amp; Timetable
          </span>
          <span className="pill mono">CNB Transfer • 03:10 → 03:55</span>
        </div>
      </header>

      {error && (
        <div className="verdict-banner ALERT" style={{ marginBottom: 16 }}>
          <strong>Backend connection error:</strong> {error}. Make sure the Python API is running on
          port 8000.
        </div>
      )}

      <div className="main-grid">
        {/* Left Column: Passenger Decision View */}
        <div className="stack">
          {/* Primary Decision Card */}
          <section className="card">
            <div className="corridor-strip">
              <div className="corridor-route">
                <span className="station-code">BSB</span>
                <span>Varanasi</span>
                <ArrowRight size={15} color="#64748b" />
                <span className="station-code">CNB</span>
                <span>Kanpur Central</span>
                <ArrowRight size={15} color="#64748b" />
                <span className="station-code">NDLS</span>
                <span>New Delhi</span>
              </div>
              <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Gap 45m • Buffer {journey.min_transfer_mins + (journey.passenger_buffer_mins || 0)}m
              </span>
            </div>

            <div className={`verdict-banner ${status}`}>
              <div className="verdict-top">
                <div className="verdict-status">
                  <StatusIcon status={status} size={28} />
                  <span>{status}</span>
                </div>
                <div className="verdict-risk">
                  <div className="verdict-risk-num">
                    {risk ? `${risk.risk_percentage.toFixed(1)}%` : "N/A"}
                  </div>
                  <div className="verdict-risk-sub">Miss Probability</div>
                </div>
              </div>
              <div className="advisory-text">{ev.explanation}</div>
            </div>

            <div className="metrics-row">
              <div className="metric-box">
                <div className="metric-k">Usable Slack</div>
                <div className="metric-v">{risk ? `${risk.slack_mins}m` : "—"}</div>
              </div>
              <div className="metric-box">
                <div className="metric-k">Expected Slack</div>
                <div
                  className="metric-v"
                  style={{
                    color:
                      risk && risk.expected_slack_mins < 0 ? "var(--alert)" : "var(--text)",
                  }}
                >
                  {risk ? `${risk.expected_slack_mins}m` : "—"}
                </div>
              </div>
              <div className="metric-box">
                <div className="metric-k">Combined SD (Δσ)</div>
                <div className="metric-v">{risk ? `${risk.uncertainty_sd_mins}m` : "—"}</div>
              </div>
              <div className="metric-box">
                <div className="metric-k">P90 Leg 1 Arrival</div>
                <div className="metric-v">
                  {risk ? formatMinsToClock(schedArr + risk.p90_leg1_delay_mins) : "—"}
                </div>
              </div>
            </div>

            {status === "ALERT" && (
              <div className="fallback-card">
                <div className="fallback-title">
                  <ShieldAlert size={14} /> Verified Simulated Fallback (90th-Percentile Safe)
                </div>
                {fallback ? (
                  <>
                    <div className="fallback-main">{fallback.label}</div>
                    <div className="fallback-meta">
                      Mode: {fallback.mode.toUpperCase()} • Earliest safe dep:{" "}
                      {formatMinsToClock(fallback.required_earliest_dep_min)} (P90 arrival +{" "}
                      {journey.min_transfer_mins + (journey.passenger_buffer_mins || 0)}m buffer)
                    </div>
                  </>
                ) : (
                  <div className="fallback-main">
                    No eligible seeded fallback service after P90 arrival. Confirm with CNB station
                    staff.
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Two-Leg Telemetry & Freshness */}
          <section className="card">
            <div className="card-header">
              <div className="card-label">
                <Clock size={13} /> Two-Leg Delay &amp; Freshness Telemetry
              </div>
              <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                max_leg_stale_mins: {dq.max_leg_stale_mins ?? "—"}m
              </span>
            </div>

            <div className="legs-grid">
              <div className="leg-box">
                <div className="leg-head">
                  <span className="leg-name">Leg 1: Incoming to CNB</span>
                  <span className={`band-badge band-${dq.leg1_band || "MISSING"}`}>
                    {dq.leg1_band || "MISSING"}
                  </span>
                </div>
                <div className="leg-train">
                  {journey.leg1_train} • Sched {formatMinsToClock(schedArr)} → Est{" "}
                  <span className="mono">{formatMinsToClock(estArr)}</span>
                </div>
                <div className="leg-stats">
                  <div>
                    <div className="leg-stat-k">Delay (D1)</div>
                    <div className="leg-stat-v">+{journey.leg1_delay_mean ?? 0}m</div>
                  </div>
                  <div>
                    <div className="leg-stat-k">Age</div>
                    <div className="leg-stat-v">
                      {dq.leg1_age_mins !== null && dq.leg1_age_mins !== undefined
                        ? `${dq.leg1_age_mins}m`
                        : "NULL"}
                    </div>
                  </div>
                  <div>
                    <div className="leg-stat-k">σ1</div>
                    <div className="leg-stat-v">{risk ? `${risk.sigma1_mins}m` : "—"}</div>
                  </div>
                </div>
              </div>

              <div className="leg-box">
                <div className="leg-head">
                  <span className="leg-name">Leg 2: Onward to NDLS</span>
                  <span className={`band-badge band-${dq.leg2_band || "MISSING"}`}>
                    {dq.leg2_band || "MISSING"}
                  </span>
                </div>
                <div className="leg-train">
                  {journey.leg2_train} • Sched {formatMinsToClock(schedDep)} → Est{" "}
                  <span className="mono">{formatMinsToClock(estDep)}</span>
                </div>
                <div className="leg-stats">
                  <div>
                    <div className="leg-stat-k">Delay (D2)</div>
                    <div className="leg-stat-v">+{journey.leg2_delay_mean ?? 0}m</div>
                  </div>
                  <div>
                    <div className="leg-stat-k">Age</div>
                    <div className="leg-stat-v">
                      {dq.leg2_age_mins !== null && dq.leg2_age_mins !== undefined
                        ? `${dq.leg2_age_mins}m`
                        : "NULL"}
                    </div>
                  </div>
                  <div>
                    <div className="leg-stat-k">σ2</div>
                    <div className="leg-stat-v">{risk ? `${risk.sigma2_mins}m` : "—"}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Deterministic Cedar Policy Gate */}
          <section className="card">
            <div className="card-header">
              <div className="card-label">
                <ShieldCheck size={13} /> Cedar Deterministic Safety Gate (cedarpy)
              </div>
              <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                {cedar ? `Decision: ${cedar.allowed ? "PERMIT" : "DENY"}` : "BYPASSED (DATA GATE)"}
              </span>
            </div>

            {!dq.usable ? (
              <div className="cedar-row">
                <span style={{ fontSize: 13 }}>
                  Data-quality gate blocked evaluation before Cedar:{" "}
                  <span className="mono">{(dq.reasons || []).join(", ")}</span>
                </span>
              </div>
            ) : (
              <div className="rule-list">
                {CEDAR_RULES.map((r) => {
                  const fired = cedar?.reasons?.includes(r.id);
                  return (
                    <div key={r.id} className={`rule-item ${fired ? "fired" : ""}`}>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {r.id}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {r.expr} • {fired ? "FORBID FIRED" : "ok"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Demo Fixtures, Custom Simulator & Transition History */}
        <div className="stack">
          <section className="card">
            <div className="card-header">
              <div className="card-label">
                <Sliders size={13} /> Blueprint Demo Fixtures (7)
              </div>
              <button className="btn" style={{ flex: "0 0 auto", padding: "5px 9px" }} onClick={handleReset} disabled={busy}>
                <RotateCcw size={12} /> Reset
              </button>
            </div>

            <div className="fixture-grid">
              {FIXTURE_META.map((f) => (
                <button
                  key={f.key}
                  className={`fixture-btn ${activeFixture === f.key ? "active" : ""}`}
                  onClick={() => handleFixture(f.key)}
                  disabled={busy}
                >
                  <div className="fixture-btn-title">{f.label}</div>
                  <div className="fixture-btn-sub">{f.sub}</div>
                </button>
              ))}
            </div>

            <div className="slider-group">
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
                  <span>Extra Passenger Buffer</span>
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
                <button className="btn btn-primary" onClick={handleSimulate} disabled={busy}>
                  Run Custom Simulation
                </button>
              </div>
            </div>
          </section>

          {/* Transition-Only Alert History & SNS Dedupe */}
          <section className="card">
            <div className="card-header">
              <div className="card-label">
                <Bell size={13} /> Transition-Only History &amp; SNS Dedupe
              </div>
              <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                {alerts.length} transitions • {snsLog.length} SNS
              </span>
            </div>

            {alerts.length === 0 ? (
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                No status transitions recorded yet.
              </div>
            ) : (
              <div className="history-list">
                {alerts.map((a, idx) => (
                  <div key={a.SK || idx} className="history-item">
                    <div>
                      <span className={`status-dot dot-${a.status}`} />
                      <strong className="mono">{a.status}</strong>{" "}
                      <span className="mono" style={{ color: "var(--text-muted)", fontSize: 11 }}>
                        {a.risk ? `(${a.risk.risk_percentage}%)` : "(data gate)"}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {a.sns_dispatched ? "SNS SENT" : "no-sns"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Required Honesty Footer */}
      <footer className="honesty-footer">
        <strong>Model &amp; Data Honesty Notes:</strong> (1) All timetables, delays, and fallback
        options are simulated fixtures; no live IRCTC, NTES, or IMD feed is used and no seat
        availability is implied. (2) Thresholds and SD values (base_sd = 8.0m, +0.25m/min age) are
        demo assumptions, not calibrated railway standards. (3) Fog typically affects both trains
        simultaneously, so delays may be positively correlated—shrinking Var(D1 − D2) and pushing
        probabilities further from 50% in either direction. (4) Amazon Bedrock Nova Lite writes
        explanations only and cannot alter risk, Cedar policy outcomes, or fallbacks.
      </footer>
    </div>
  );
}
