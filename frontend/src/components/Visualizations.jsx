import React from "react";
import { formatMinsToClock } from "../utils/format.js";

/**
 * Visualizes Leg 1 Arrival (+ uncertainty to P90), Transfer Buffer, and Leg 2 Departure
 * on a shared horizontal minute axis.
 */
export function TransferTimeline({ journey, risk }) {
  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const d1 = journey.leg1_delay_mean ?? 0;
  const d2 = journey.leg2_delay_mean ?? 0;
  const buf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins ?? 0);

  const estArr = schedArr + d1;
  const p90Arr = risk ? schedArr + risk.p90_leg1_delay_mins : estArr + 12;
  const estDep = schedDep + d2;
  const walkEnd = estArr + buf;

  const minAxis = Math.min(schedArr - 10, estArr - 10);
  const maxAxis = Math.max(estDep + 20, p90Arr + buf + 10, schedDep + 20);
  const span = Math.max(maxAxis - minAxis, 30);
  const pct = (val) => Math.max(2, Math.min(98, ((val - minAxis) / span) * 100));

  const arrPct = pct(estArr);
  const p90Pct = pct(p90Arr);
  const depPct = pct(estDep);
  const walkPct = pct(walkEnd);

  const overlap = walkEnd > estDep;

  return (
    <div className="timeline-card">
      <div className="timeline-header">
        <span>Transfer Window Timeline ({journey.transfer_station || "CNB"})</span>
        <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
          Est. Arrival {formatMinsToClock(estArr)} • Buffer {buf}m • Onward Dep{" "}
          {formatMinsToClock(estDep)}
        </span>
      </div>

      <div className="timeline-track">
        {/* Scheduled Leg 1 marker */}
        <div className="tl-marker tl-sched" style={{ left: `${pct(schedArr)}%` }}>
          <span className="tl-tag">Sched Arr {formatMinsToClock(schedArr)}</span>
        </div>

        {/* P90 uncertainty band */}
        <div
          className="tl-band"
          style={{
            left: `${arrPct}%`,
            width: `${Math.max(2, p90Pct - arrPct)}%`,
          }}
          title={`P90 Leg 1 Arrival: ${formatMinsToClock(p90Arr)}`}
        />

        {/* Transfer walk buffer */}
        <div
          className={`tl-walk ${overlap ? "tl-walk-danger" : ""}`}
          style={{
            left: `${arrPct}%`,
            width: `${Math.max(2, walkPct - arrPct)}%`,
          }}
        />

        {/* Est Leg 1 Arrival */}
        <div className="tl-dot tl-leg1" style={{ left: `${arrPct}%` }}>
          <span className="tl-tag-bottom">Est Arr {formatMinsToClock(estArr)}</span>
        </div>

        {/* Est Leg 2 Departure */}
        <div className="tl-dot tl-leg2" style={{ left: `${depPct}%` }}>
          <span className="tl-tag-bottom">Dep {formatMinsToClock(estDep)}</span>
        </div>
      </div>

      <div className="timeline-legend">
        <span>
          <i className="leg-swatch sw-leg1" /> Est. Leg 1 Arrival
        </span>
        <span>
          <i className="leg-swatch sw-band" /> P90 Fog Uncertainty Tail
        </span>
        <span>
          <i className="leg-swatch sw-walk" /> {buf}m Transfer Walk
        </span>
        <span>
          <i className="leg-swatch sw-leg2" /> Est. Leg 2 Departure
        </span>
      </div>
    </div>
  );
}

/**
 * SVG Bell Curve of Net Delay (D1 - D2) vs Usable Slack.
 * Shaded area to the right of Usable Slack = P(miss).
 */
export function RiskDistributionCurve({ risk, status }) {
  if (!risk) {
    return (
      <div className="curve-empty">
        Distribution suppressed by data-quality gate (missing or &gt;60m expired telemetry).
      </div>
    );
  }

  const mu = risk.expected_delay_difference_mins;
  const sd = Math.max(risk.uncertainty_sd_mins, 1);
  const slack = risk.slack_mins;

  const xMin = Math.min(mu - 3.2 * sd, slack - 15);
  const xMax = Math.max(mu + 3.2 * sd, slack + 15);
  const w = 440;
  const h = 150;
  const padX = 24;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;

  const toX = (x) => padX + ((x - xMin) / (xMax - xMin)) * plotW;
  const pdf = (x) => Math.exp(-0.5 * ((x - mu) / sd) ** 2);

  const steps = 80;
  const pts = [];
  const missPts = [];
  for (let i = 0; i <= steps; i++) {
    const xVal = xMin + (i / steps) * (xMax - xMin);
    const px = toX(xVal);
    const py = padY + plotH - pdf(xVal) * (plotH - 12);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    if (xVal >= slack) {
      missPts.push([px, py]);
    }
  }

  const slackX = toX(slack);
  const slackY = padY + plotH - pdf(slack) * (plotH - 12);
  const baseY = padY + plotH;

  let missPath = "";
  if (missPts.length > 0) {
    const first = missPts[0];
    missPath =
      `M ${slackX.toFixed(1)},${baseY} L ${slackX.toFixed(1)},${slackY.toFixed(1)} ` +
      missPts.map(([px, py]) => `L ${px.toFixed(1)},${py.toFixed(1)}`).join(" ") +
      ` L ${missPts[missPts.length - 1][0].toFixed(1)},${baseY} Z`;
  }

  const tailColor =
    status === "ALERT"
      ? "rgba(239, 68, 68, 0.38)"
      : status === "WATCH"
      ? "rgba(245, 158, 11, 0.35)"
      : "rgba(16, 185, 129, 0.32)";

  const strokeColor =
    status === "ALERT" ? "#ef4444" : status === "WATCH" ? "#f59e0b" : "#10b981";

  return (
    <div className="curve-wrap">
      <svg viewBox={`0 0 ${w} ${h}`} className="curve-svg" role="img" aria-label="Miss risk distribution">
        <line x1={padX} y1={baseY} x2={w - padX} y2={baseY} stroke="#2b3b4e" strokeWidth="1" />
        {missPath && <path d={missPath} fill={tailColor} />}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          points={pts.join(" ")}
        />
        <line
          x1={slackX}
          y1={padY}
          x2={slackX}
          y2={baseY}
          stroke="#f8fafc"
          strokeDasharray="4 3"
          strokeWidth="1.5"
        />
        <text x={slackX} y={padY - 4} fill="#f8fafc" fontSize="10" textAnchor="middle" className="mono">
          Usable Slack ({slack}m)
        </text>
        <text x={toX(mu)} y={baseY + 13} fill="#94a3b8" fontSize="10" textAnchor="middle" className="mono">
          Δμ = {mu}m (Δσ = {sd}m)
        </text>
      </svg>
    </div>
  );
}
