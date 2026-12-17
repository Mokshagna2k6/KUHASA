import React from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";

const VERDICT_CONFIG = {
  SAFE: {
    border: "border-l-4 border-l-[#26765A]",
    pill: "bg-[#26765A]/10 text-[#26765A] border-[#26765A]/25",
    headline: "Your connection is on track.",
    icon: CheckCircle2,
  },
  WATCH: {
    border: "border-l-4 border-l-[#D59A35]",
    pill: "bg-[#D59A35]/12 text-[#9A6B16] border-[#D59A35]/30",
    headline: "Monitor this transfer closely.",
    icon: AlertCircle,
  },
  ALERT: {
    border: "border-l-4 border-l-[#B84038]",
    pill: "bg-[#B84038]/10 text-[#B84038] border-[#B84038]/25",
    headline: "Consider an alternative train.",
    icon: ShieldAlert,
  },
  UNCERTAIN: {
    border: "border-l-4 border-l-[#697581]",
    pill: "bg-[#697581]/10 text-[#49535E] border-[#697581]/25",
    headline: "Confirm connection status with station staff.",
    icon: HelpCircle,
  },
};

export function VerdictPanel({ evaluation }) {
  const status = evaluation?.status || "UNCERTAIN";
  const risk = evaluation?.risk;
  const cfg = VERDICT_CONFIG[status] || VERDICT_CONFIG.UNCERTAIN;
  const Icon = cfg.icon;

  return (
    <motion.section
      key={status + String(risk?.risk_percentage)}
      initial={{ opacity: 0.85, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`editorial-card p-6 sm:p-8 ${cfg.border}`}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-center">
        {/* Left: Human-readable recommendation */}
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${cfg.pill}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {status}
            </span>
            <span className="text-xs text-[#697581]">Connection Verdict</span>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#202C39] sm:text-[28px]">
            {cfg.headline}
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#202C39]/85">
            {evaluation?.explanation}
          </p>
        </div>

        {/* Right: Key Numerical Metrics */}
        <div className="grid grid-cols-2 gap-4 border-t border-[#E7E3DA] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div>
            <div className="text-xs text-[#697581]">Estimated miss probability</div>
            <div className="mono mt-1 text-2xl font-semibold text-[#202C39] sm:text-3xl">
              {risk ? `${risk.risk_percentage.toFixed(1)}%` : "Unavailable"}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#697581]">Expected usable slack</div>
            <div
              className={`mono mt-1 text-2xl font-semibold sm:text-3xl ${
                risk && risk.expected_slack_mins < 0 ? "text-[#B84038]" : "text-[#202C39]"
              }`}
            >
              {risk ? `${risk.expected_slack_mins} min` : "—"}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
