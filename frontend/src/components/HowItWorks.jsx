import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";

function ProbabilityDistributionChart({ risk, status }) {
  if (!risk) {
    return (
      <div className="editorial-inset p-6 text-center text-xs text-[#697581]">
        Probability distribution is suppressed when data quality fails (&gt;60 min stale or
        missing telemetry).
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
      aria-label="Missed connection probability distribution"
    >
      <line x1={padX} y1={baseY} x2={w - padX} y2={baseY} stroke="#E7E3DA" strokeWidth="1.2" />
      {missPath && (
        <motion.path
          key={missPath}
          initial={{ opacity: 0.5 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          d={missPath}
          fill={fillColor}
        />
      )}
      <polyline fill="none" stroke={strokeColor} strokeWidth="2.2" points={pts.join(" ")} />
      <line
        x1={slackX}
        y1={padY}
        x2={slackX}
        y2={baseY}
        stroke="#202C39"
        strokeDasharray="4 3"
        strokeWidth="1.3"
      />
      <text
        x={slackX}
        y={padY - 6}
        fill="#202C39"
        fontSize="10"
        textAnchor="middle"
        className="mono"
      >
        Usable slack ({slack}m)
      </text>
      <text
        x={toX(mu)}
        y={baseY + 14}
        fill="#697581"
        fontSize="10"
        textAnchor="middle"
        className="mono"
      >
        Net delay Δμ = {mu}m • Δσ = {sd}m
      </text>
    </svg>
  );
}

const CEDAR_CONDITIONS = {
  "negative-expected-slack": "context.expected_slack_mins < 0",
  "high-miss-probability": "context.risk_percentage >= 45",
  "stale-data-moderate-risk":
    "context.max_leg_stale_mins > 30 && context.risk_percentage > 40",
};

export function HowItWorks({ evaluation, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const cedar = evaluation?.cedar;
  const status = evaluation?.status || "UNCERTAIN";
  const usedBedrock = evaluation?.explanation_source === "bedrock";

  return (
    <section id="how-it-works" className="rail-section overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F6F4EF]/60 sm:px-8"
        aria-expanded={open}
      >
        <div>
          <div className="mb-1 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            TECHNICAL NOTES
          </div>
          <h2 className="font-display text-lg font-semibold text-[#17382D]">
            How KUHASA checks a connection
          </h2>
          <p className="mt-0.5 text-xs text-[#59665F]">
            How delay, update age, safety rules, and AWS services fit together.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#697581]">
          {open ? "Collapse" : "Expand"}
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#E7E3DA]"
          >
            <div className="space-y-8 p-6 sm:p-8">
              {/* 1. Risk Intelligence */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#202C39]">
                    1. Statistical risk intelligence
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#697581]">
                    KUHASA models incoming and onward delays as independent normal distributions
                    whose standard deviations widen linearly with update age (
                    <span className="mono text-[#202C39]">σ = 8.0 + 0.25 × age</span>). The shaded
                    tail to the right of usable transfer slack represents the probability of missing
                    the connection.
                  </p>
                  {risk && (
                    <div className="mono mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div className="editorial-inset p-3">
                        <div className="text-[#697581]">Usable slack</div>
                        <div className="mt-0.5 font-medium text-[#202C39]">
                          {risk.slack_mins} min
                        </div>
                      </div>
                      <div className="editorial-inset p-3">
                        <div className="text-[#697581]">Miss probability</div>
                        <div className="mt-0.5 font-medium text-[#202C39]">
                          {risk.risk_percentage}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="editorial-inset p-4">
                  <ProbabilityDistributionChart risk={risk} status={status} />
                </div>
              </div>

              {/* 2. Cedar Policy & Bedrock Split */}
              <div className="grid grid-cols-1 gap-6 border-t border-[#E7E3DA] pt-6 lg:grid-cols-2">
                {/* Cedar Policy Inspection */}
                <div className="editorial-inset p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#202C39]">
                      2. Cedar deterministic policy gate
                    </h3>
                    <span
                      className={`mono rounded px-2 py-0.5 text-xs font-medium ${
                        !dq.usable
                          ? "bg-[#697581]/15 text-[#202C39]"
                          : cedar?.allowed
                          ? "bg-[#26765A]/15 text-[#26765A]"
                          : "bg-[#B84038]/15 text-[#B84038]"
                      }`}
                    >
                      {!dq.usable ? "DATA GATE" : cedar?.allowed ? "ALLOWED" : "DENIED"}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#697581]">
                    Policy decisions are strictly deterministic and enforced by Cedar before any
                    natural-language summary is shown.
                  </p>

                  <div className="mt-4 space-y-2">
                    {!dq.usable ? (
                      <div className="rounded border border-[#E7E3DA] bg-white p-3 text-xs text-[#202C39]">
                        <span className="mono font-medium">Data-quality gate:</span>{" "}
                        {(dq.reasons || []).join(", ")}
                      </div>
                    ) : cedar?.reasons?.length ? (
                      cedar.reasons.map((r) => (
                        <div
                          key={r}
                          className="rounded border border-[#B84038]/25 bg-white p-3 text-xs"
                        >
                          <div className="mono font-medium text-[#B84038]">{r}</div>
                          <div className="mono mt-1 text-[11px] text-[#697581]">
                            {CEDAR_CONDITIONS[r] || "Deterministic forbid rule triggered"}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded border border-[#26765A]/25 bg-white p-3 text-xs text-[#26765A]">
                        All three Cedar forbid rules cleared. Connection recommendation permitted.
                      </div>
                    )}
                  </div>
                </div>

                {/* Bedrock Explanation */}
                <div className="editorial-inset p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#202C39]">
                      3. Natural-language explanation
                    </h3>
                    <span
                      className={`mono rounded border px-2 py-0.5 text-[11px] ${
                        usedBedrock
                          ? "border-[#C65D3A]/35 bg-[#C65D3A]/10 text-[#9C4E36]"
                          : "border-[#E7E3DA] bg-white text-[#697581]"
                      }`}
                    >
                      {usedBedrock ? "Bedrock Nova Lite" : "Template fallback"}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#697581]">
                    When Amazon Bedrock Nova Lite is reachable it summarizes only the verified JSON
                    output from the risk engine and Cedar gate; otherwise KUHASA uses a
                    deterministic template. The explanation can never alter risk, policy outcomes,
                    or fallbacks. The badge shows which source produced this exact text.
                  </p>

                  <blockquote className="mt-4 rounded border border-[#E7E3DA] bg-white p-4 text-sm leading-relaxed text-[#202C39]">
                    {evaluation?.explanation}
                  </blockquote>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
