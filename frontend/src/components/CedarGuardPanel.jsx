import React from "react";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

const RULE_LABELS = {
  "negative-expected-slack": "@negative-expected-slack (expected_slack_mins < 0)",
  "high-miss-probability": "@high-miss-probability (risk_percentage >= 45%)",
  "stale-data-moderate-risk":
    "@stale-data-moderate-risk (max_leg_stale_mins > 30 && risk_percentage > 40%)",
};

export function CedarGuardPanel({ journey, evaluation }) {
  const dq = evaluation?.data_quality || {};
  const cedar = evaluation?.cedar;
  const risk = evaluation?.risk;
  const d1 = journey?.leg1_delay_mean ?? 0;

  const isDenied = cedar && !cedar.allowed;
  const isDataGate = !dq.usable;

  const naiveLlmClaim = isDataGate
    ? `"Standard LLM: Last known delay was only ${d1}m, connection looks fine."`
    : isDenied
    ? `"Standard LLM: ${d1}m delay is manageable, you can still make the connection."`
    : `"Standard LLM: Connection looks safe based on delay alone."`;

  return (
    <section
      className={`glass-card p-4 sm:p-5 ${
        isDenied || isDataGate
          ? "border-red-500/35 bg-gradient-to-r from-[#170D19]/90 via-[#0E131F]/90 to-[#0E131F]/90"
          : "border-emerald-500/30 bg-gradient-to-r from-[#0B1918]/90 via-[#0E131F]/90 to-[#0E131F]/90"
      }`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {isDenied || isDataGate ? (
              <ShieldAlert className="h-4 w-4 text-red-400" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            )}
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Cedar Policy Security Strip
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                isDataGate
                  ? "border-slate-500/40 bg-slate-500/15 text-slate-300"
                  : isDenied
                  ? "border-red-500/45 bg-red-500/15 text-red-300"
                  : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              {isDataGate
                ? "BLOCKED BY DATA-QUALITY GATE"
                : isDenied
                ? "DENIED BY CEDAR"
                : "ALLOWED BY CEDAR"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {isDataGate ? (
              <span className="rounded border border-slate-700 bg-slate-900/90 px-2 py-0.5 text-slate-300">
                @data-quality-gate ({(dq.reasons || []).join(", ")})
              </span>
            ) : cedar?.reasons?.length ? (
              cedar.reasons.map((r) => (
                <span
                  key={r}
                  className="rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-red-300"
                >
                  {RULE_LABELS[r] || `@${r}`}
                </span>
              ))
            ) : (
              <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                @permit-recommend-connection (P(miss) {risk?.risk_percentage ?? 0}%, stale{" "}
                {dq.max_leg_stale_mins ?? 0}m)
              </span>
            )}
          </div>
        </div>

        {/* Naive AI Strikethrough */}
        <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#070A11]/90 px-3 py-2 text-xs">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <div>
            <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Ungrounded AI Blocked:
            </span>
            <span className="text-slate-500 line-through decoration-red-500/70 decoration-2">
              {naiveLlmClaim}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
