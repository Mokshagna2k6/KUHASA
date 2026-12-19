import React from "react";
import { motion } from "framer-motion";
import { translate } from "../utils/i18n.js";

/**
 * Normal-density picture of the delay-difference distribution. The shaded
 * tail right of usable transfer slack equals the model's miss probability.
 */
export function RiskDistribution({
  risk,
  status,
  lang = "en",
  defaultOpen = true,
}) {
  if (!risk) {
    return (
      <div className="editorial-inset p-6 text-center text-xs text-[#697581]">
        {translate(lang, "chart.suppressed")}
      </div>
    );
  }

  const mu = risk.expected_delay_difference_mins;
  const sd = Math.max(risk.uncertainty_sd_mins, 1);
  const slack = risk.slack_mins;

  const xMin = Math.min(mu - 3.2 * sd, slack - 15);
  const xMax = Math.max(mu + 3.2 * sd, slack + 15);
  const w = 480;
  const h = 165;
  const padX = 28;
  const padY = 22;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;

  const toX = (x) => padX + ((x - xMin) / (xMax - xMin)) * plotW;
  const pdf = (x) => Math.exp(-0.5 * ((x - mu) / sd) ** 2);

  const steps = 84;
  const pts = [];
  const missPts = [];
  for (let i = 0; i <= steps; i++) {
    const xVal = xMin + (i / steps) * (xMax - xMin);
    const px = toX(xVal);
    const py = padY + plotH - pdf(xVal) * (plotH - 14);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    if (xVal >= slack) {
      missPts.push([px, py]);
    }
  }

  const slackX = toX(slack);
  const slackY = padY + plotH - pdf(slack) * (plotH - 14);
  const baseY = padY + plotH;

  let missPath = "";
  if (missPts.length > 0) {
    missPath =
      `M ${slackX.toFixed(1)},${baseY} L ${slackX.toFixed(1)},${slackY.toFixed(1)} ` +
      missPts.map(([px, py]) => `L ${px.toFixed(1)},${py.toFixed(1)}`).join(" ") +
      ` L ${missPts[missPts.length - 1][0].toFixed(1)},${baseY} Z`;
  }

  const strokeColor =
    status === "ALERT" ? "#B84038" : status === "WATCH" ? "#D59A35" : "#26765A";
  const fillColor =
    status === "ALERT"
      ? "rgba(184, 64, 56, 0.22)"
      : status === "WATCH"
      ? "rgba(213, 154, 53, 0.22)"
      : "rgba(38, 118, 90, 0.18)";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-auto w-full"
      role="img"
      aria-label={translate(lang, "chart.aria")}
    >
      <title>
        {translate(lang, "chart.aria")}: {risk.risk_percentage}%
      </title>
      <line
        x1={padX}
        y1={baseY}
        x2={w - padX}
        y2={baseY}
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.2"
      />
      {defaultOpen && missPath && (
        <motion.path
          key={missPath}
          initial={{ opacity: 0.5 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          d={missPath}
          fill={fillColor}
        />
      )}
      {!defaultOpen && missPath && <path key={missPath} d={missPath} fill={fillColor} />}
      <polyline fill="none" stroke={strokeColor} strokeWidth="2.2" points={pts.join(" ")} />
      <line
        x1={slackX}
        y1={padY}
        x2={slackX}
        y2={baseY}
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeWidth="1.3"
      />
      <text
        x={slackX}
        y={padY - 6}
        fill="currentColor"
        fontSize="10"
        textAnchor="middle"
        className="mono"
      >
        {translate(lang, "chart.usableSlack", { slack })}
      </text>
      <text
        x={toX(mu)}
        y={baseY + 14}
        fill="currentColor"
        fillOpacity="0.7"
        fontSize="10"
        textAnchor="middle"
        className="mono"
      >
        {translate(lang, "chart.netDelay", { mu, sd })}
      </text>
    </svg>
  );
}
