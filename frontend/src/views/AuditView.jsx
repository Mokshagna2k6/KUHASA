import React from "react";
import { Bell, FileCode2, ShieldCheck } from "lucide-react";
import { formatEpochTime } from "../utils/format.js";

const CEDAR_RULES = [
  { id: "negative-expected-slack", expr: "context.expected_slack_mins < 0" },
  { id: "high-miss-probability", expr: "context.risk_percentage >= 45" },
  {
    id: "stale-data-moderate-risk",
    expr: "context.max_leg_stale_mins > 30 && context.risk_percentage > 40",
  },
];

export function AuditView({ data, policy }) {
  const ev = data?.evaluation || {};
  const risk = ev.risk;
  const dq = ev.data_quality || {};
  const cedar = ev.cedar;
  const alerts = data?.alerts || [];
  const snsLog = data?.sns_log || [];

  const ctxPreview = risk
    ? {
        expected_slack_mins: Math.floor(risk.expected_slack_mins),
        risk_percentage: Math.ceil(risk.risk_percentage),
        max_leg_stale_mins: Math.ceil(dq.max_leg_stale_mins ?? 0),
      }
    : null;

  return (
    <div className="view-stack">
      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <ShieldCheck size={13} /> Live Cedar Context &amp; Rule Evaluation
            </div>
            <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {cedar ? (cedar.allowed ? "Decision.Allow" : "Decision.Deny") : "DATA GATE"}
            </span>
          </div>

          {ctxPreview ? (
            <div className="ctx-grid">
              <div className="metric-box">
                <div className="metric-k">floor(expected_slack)</div>
                <div className="metric-v">{ctxPreview.expected_slack_mins}</div>
              </div>
              <div className="metric-box">
                <div className="metric-k">ceil(risk_percentage)</div>
                <div className="metric-v">{ctxPreview.risk_percentage}</div>
              </div>
              <div className="metric-box">
                <div className="metric-k">ceil(max_leg_stale)</div>
                <div className="metric-v">{ctxPreview.max_leg_stale_mins}</div>
              </div>
            </div>
          ) : (
            <div className="cedar-row" style={{ marginBottom: 12 }}>
              Bypassed by data-quality gate: {(dq.reasons || []).join(", ")}
            </div>
          )}

          <div className="rule-list" style={{ marginTop: 12 }}>
            {CEDAR_RULES.map((r) => {
              const fired = cedar?.reasons?.includes(r.id);
              return (
                <div key={r.id} className={`rule-item ${fired ? "fired" : ""}`}>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {r.id}
                  </span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {fired ? "FORBID FIRED" : "clear"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-label">
              <FileCode2 size={13} /> backend/policies.cedar
            </div>
          </div>
          <pre className="code-block">{policy?.cedar_source || "Loading policies.cedar..."}</pre>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-label">
            <Bell size={13} /> Transition-Only ALERT# History &amp; Conditional SNS Dedupe
          </div>
          <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {alerts.length} recorded transitions • {snsLog.length} SNS dispatches
          </span>
        </div>

        {alerts.length === 0 ? (
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            No status transitions recorded yet for this journey.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Miss Risk</th>
                  <th>Cedar Reasons</th>
                  <th>SNS Dispatched</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a, idx) => (
                  <tr key={a.SK || idx}>
                    <td className="mono">{formatEpochTime(a.evaluated_at)}</td>
                    <td>
                      <span className={`status-pill pill-${a.status}`}>{a.status}</span>
                    </td>
                    <td className="mono">
                      {a.risk ? `${a.risk.risk_percentage}%` : "N/A (Data Gate)"}
                    </td>
                    <td className="mono" style={{ fontSize: 11 }}>
                      {a.cedar?.reasons?.length
                        ? a.cedar.reasons.join(", ")
                        : a.data_quality?.reasons?.join(", ") || "—"}
                    </td>
                    <td className="mono">
                      {a.sns_dispatched ? "SENT (new transition)" : "SKIPPED (deduped)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
