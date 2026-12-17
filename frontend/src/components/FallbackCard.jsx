import React from "react";
import { Bot, Bus, CheckCircle2, Mail, ShieldAlert, Train } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function FallbackCard({ journey, evaluation, snsLog }) {
  const status = evaluation?.status || "UNCERTAIN";
  const fallback = evaluation?.fallback;
  const risk = evaluation?.risk;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);
  const snsSent =
    (status === "ALERT" || status === "UNCERTAIN") &&
    (evaluation?.sns_dispatched || (snsLog && snsLog.length > 0));

  return (
    <section className="flex flex-col justify-between rounded-xl border border-slate-800/60 bg-[#11131C] p-5">
      <div className="flex flex-col gap-4">
        {/* Bedrock Nova Lite Summary */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Bot className="h-4 w-4 text-sky-400" />
              Amazon Bedrock Nova Lite
            </span>
            <span className="rounded border border-slate-800 bg-[#090A0F] px-2 py-0.5 font-mono text-[10px] text-slate-400">
              EXPLAINS ONLY • NEVER DECIDES
            </span>
          </div>
          <p className="rounded-lg border border-slate-800/60 bg-[#090A0F] p-3.5 text-sm leading-relaxed text-slate-200">
            {evaluation?.explanation}
          </p>
        </div>

        {/* Grounded Timetable Fallback + SNS Status */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Grounded Timetable Fallback
            </span>
            {snsSent && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-400">
                <Mail className="h-3 w-3" />
                SNS Email Sent to Asha
              </span>
            )}
          </div>

          {status === "ALERT" && fallback ? (
            <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                  {fallback.mode === "bus" ? (
                    <Bus className="h-3.5 w-3.5" />
                  ) : (
                    <Train className="h-3.5 w-3.5" />
                  )}
                  Verified Seeded Timetable Option
                </span>
                <span className="font-mono text-[11px] text-rose-200">
                  ≥ {formatMinsToClock(fallback.required_earliest_dep_min)}
                </span>
              </div>
              <div className="mt-1 text-sm font-bold text-slate-100">{fallback.label}</div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                Clears P90 arrival + {totalBuf}m buffer at {journey.transfer_station || "CNB"}
              </div>
            </div>
          ) : status === "ALERT" ? (
            <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5" />
              No eligible seeded fallback after P90 arrival. Confirm with{" "}
              {journey.transfer_station || "CNB"} station staff.
            </div>
          ) : status === "UNCERTAIN" ? (
            <div className="rounded-lg border border-slate-700/60 bg-[#090A0F] p-3.5 text-xs text-slate-300">
              Telemetry expired or missing. Confirm onward departure directly with{" "}
              {journey.transfer_station || "CNB"} station staff.
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-300">
              <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
              Primary onward train ({journey.leg2_train}) remains viable. Fallback not required.
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 font-mono text-[11px] text-slate-500">
        {risk ? `Δσ = ${risk.uncertainty_sd_mins}m • ` : ""}Seeded timetable only • No live IRCTC
        seat availability implied
      </div>
    </section>
  );
}
