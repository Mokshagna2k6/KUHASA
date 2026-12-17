import React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { RiskDistributionCurve, TransferTimeline } from "../components/Visualizations.jsx";
import { formatMinsToClock } from "../utils/format.js";

function StatusIcon({ status, size = 26 }) {
  if (status === "SAFE") return <CheckCircle2 size={size} />;
  if (status === "WATCH") return <AlertTriangle size={size} />;
  if (status === "ALERT") return <ShieldAlert size={size} />;
  return <HelpCircle size={size} />;
}

export function MonitorView({ data, onRefresh, busy, onGoLab }) {
  const journey = data?.journey || {};
  const ev = data?.evaluation || {};
  const risk = ev.risk;
  const dq = ev.data_quality || {};
  const cedar = ev.cedar;
  const fallback = ev.fallback;
  const status = ev.status || "UNCERTAIN";

  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const estArr = schedArr + (journey.leg1_delay_mean ?? 0);
  const estDep = schedDep + (journey.leg2_delay_mean ?? 0);
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);

  return (
    <div className="view-stack">
      {/* Primary Passenger Decision Card */}
      <section className="card">
        <div className="corridor-strip">
          <div className="corridor-route">
            <span className="station-code">{journey.origin_station || "BSB"}</span>
            <span>{journey.origin_name || "Varanasi"}</span>
            <ArrowRight size={15} color="#64748b" />
            <span className="station-code">{journey.transfer_station || "CNB"}</span>
            <span>{journey.transfer_name || "Kanpur Central"}</span>
            <ArrowRight size={15} color="#64748b" />
            <span className="station-code">{journey.destination_station || "NDLS"}</span>
            <span>{journey.destination_name || "New Delhi"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Gap {schedDep - schedArr}m • Buffer {totalBuf}m
            </span>
            <button className="btn-sm" onClick={onRefresh} disabled={busy}>
              <RefreshCw size={12} /> Re-evaluate
            </button>
          </div>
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
                color: risk && risk.expected_slack_mins < 0 ? "var(--alert)" : "var(--text)",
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
                  {formatMinsToClock(fallback.required_earliest_dep_min)} (P90 arrival + {totalBuf}m
                  buffer)
                </div>
              </>
            ) : (
              <div className="fallback-main">
                No eligible seeded fallback service after P90 arrival. Confirm with{" "}
                {journey.transfer_station || "CNB"} station staff.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Visual Analytics Row: Timeline + Miss-Probability Bell Curve */}
      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <Clock size={13} /> Transfer Window &amp; P90 Uncertainty
            </div>
          </div>
          <TransferTimeline journey={journey} risk={risk} />
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <Activity size={13} /> Independent-Normal Miss Tail
            </div>
            <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {risk ? `P(miss) = ${risk.risk_percentage}%` : "DATA GATE"}
            </span>
          </div>
          <RiskDistributionCurve risk={risk} status={status} />
        </section>
      </div>

      {/* Two-Leg Telemetry & Cedar Gate Summary */}
      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <Clock size={13} /> Two-Leg Delay &amp; Freshness
            </div>
            <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              max_stale: {dq.max_leg_stale_mins ?? "—"}m
            </span>
          </div>
          <div className="legs-grid">
            <div className="leg-box">
              <div className="leg-head">
                <span className="leg-name">Leg 1 Incoming</span>
                <span className={`band-badge band-${dq.leg1_band || "MISSING"}`}>
                  {dq.leg1_band || "MISSING"}
                </span>
              </div>
              <div className="leg-train">
                {journey.leg1_train} • {formatMinsToClock(schedArr)} →{" "}
                <span className="mono">{formatMinsToClock(estArr)}</span>
              </div>
              <div className="leg-stats">
                <div>
                  <div className="leg-stat-k">D1</div>
                  <div className="leg-stat-v">+{journey.leg1_delay_mean ?? 0}m</div>
                </div>
                <div>
                  <div className="leg-stat-k">Age</div>
                  <div className="leg-stat-v">
                    {dq.leg1_age_mins != null ? `${dq.leg1_age_mins}m` : "NULL"}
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
                <span className="leg-name">Leg 2 Onward</span>
                <span className={`band-badge band-${dq.leg2_band || "MISSING"}`}>
                  {dq.leg2_band || "MISSING"}
                </span>
              </div>
              <div className="leg-train">
                {journey.leg2_train} • {formatMinsToClock(schedDep)} →{" "}
                <span className="mono">{formatMinsToClock(estDep)}</span>
              </div>
              <div className="leg-stats">
                <div>
                  <div className="leg-stat-k">D2</div>
                  <div className="leg-stat-v">+{journey.leg2_delay_mean ?? 0}m</div>
                </div>
                <div>
                  <div className="leg-stat-k">Age</div>
                  <div className="leg-stat-v">
                    {dq.leg2_age_mins != null ? `${dq.leg2_age_mins}m` : "NULL"}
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

        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <ShieldCheck size={13} /> Cedar Safety Gate Verdict
            </div>
            <button className="btn-sm" onClick={onGoLab}>
              Open Scenario Lab →
            </button>
          </div>
          <div className="cedar-summary">
            <div className="cedar-pill-row">
              <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                {cedar
                  ? cedar.allowed
                    ? "PERMIT (RecommendConnection)"
                    : "DENY (Forbid Rule Fired)"
                  : "BYPASSED BY DATA QUALITY GATE"}
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 8 }}>
              {cedar
                ? cedar.allowed
                  ? "All three Cedar forbid rules cleared. Connection may be recommended subject to watch threshold."
                  : `Blocked by: ${cedar.reasons.join(", ")}. Deterministic fallback selected.`
                : `Missing or expired telemetry (${(dq.reasons || []).join(", ")}). Never returns a reassuring SAFE.`}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
