import React from "react";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

export function CedarGuardPanel({ journey, evaluation }) {
  const dq = evaluation?.data_quality || {};
  const cedar = evaluation?.cedar;
  const risk = evaluation?.risk;
  const d1 = journey?.leg1_delay_mean ?? 0;

  const isDenied = cedar && !cedar.allowed;
  const isDataGate = !dq.usable;

  const naiveLlmClaim = isDataGate
    ? `Standard LLM: Last known delay was only ${d1}m. Connection is safe!`
    : isDenied
    ? `Standard LLM: Train is ${d1}m late. Transfer gap is 45m. Connection is safe!`
    : `Standard LLM: Delay is ${d1}m. Connection looks fine.`;

  const overrideMsg = isDataGate
    ? `DATA-QUALITY GATE: Telemetry missing or >60m expired (${(dq.reasons || []).join(", ")}). Never returns SAFE.`
    : isDenied
    ? `CEDAR OVERRIDE: Deterministic policy blocked recommendation (${cedar.reasons.join(", ")}).`
    : `CEDAR PERMIT: Risk (${risk?.risk_percentage ?? 0}%) and staleness (${dq.max_leg_stale_mins ?? 0}m) within policy bounds.`;

  return (
    <section className="flex flex-col justify-between rounded-xl border border-slate-800/60 bg-[#11131C] p-5">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isDenied || isDataGate ? (
              <ShieldAlert className="h-4 w-4 text-rose-400" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Cedar Policy Guard
            </span>
          </div>

          <span
            className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
              isDataGate
                ? "border-slate-500/20 bg-slate-500/10 text-slate-400"
                : isDenied
                ? "border-rose-500/20 bg-rose-500/10 text-rose-400"
                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {isDataGate
              ? "DECISION: DATA GATE"
              : isDenied
              ? "DECISION: DENIED"
              : "DECISION: ALLOWED"}
          </span>
        </div>

        {/* Triggered Rule Badges */}
        <div className="mb-4 flex flex-wrap gap-2 font-mono text-xs">
          {isDataGate ? (
            <span className="rounded border border-slate-700/70 bg-[#090A0F] px-2 py-1 text-slate-300">
              @data-quality-gate
            </span>
          ) : cedar?.reasons?.length ? (
            cedar.reasons.map((r) => (
              <span
                key={r}
                className="rounded border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-rose-300"
              >
                @{r}
              </span>
            ))
          ) : (
            <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-emerald-300">
              @permit-recommend-connection
            </span>
          )}
        </div>

        {/* Naive AI vs Cedar Strikethrough Box */}
        <div className="flex flex-col gap-2.5 rounded-lg border border-slate-800/60 bg-[#090A0F] p-3.5 text-xs">
          <div className="flex items-start gap-2 text-slate-500">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="line-through decoration-rose-500/70 decoration-2">
              {naiveLlmClaim}
            </span>
          </div>
          <div
            className={`border-t border-slate-800/60 pt-2.5 font-mono text-[11px] font-semibold ${
              isDenied || isDataGate ? "text-rose-300" : "text-emerald-300"
            }`}
          >
            {overrideMsg}
          </div>
        </div>
      </div>

      <div className="mt-3 font-mono text-[11px] text-slate-500">
        Evaluated via cedarpy • Integer context (floor slack, ceil risk &amp; age)
      </div>
    </section>
  );
}
