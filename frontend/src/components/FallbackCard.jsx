import React from "react";
import { Bus, CheckCircle2, Mail, ShieldAlert, Train } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function FallbackCard({ journey, evaluation, snsLog }) {
  const status = evaluation?.status || "UNCERTAIN";
  const fallback = evaluation?.fallback;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);
  const snsSent =
    (status === "ALERT" || status === "UNCERTAIN") &&
    (evaluation?.sns_dispatched || (snsLog && snsLog.length > 0));

  return (
    <section className="glass-card flex flex-col justify-between p-5">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
            Grounded Timetable Fallback
          </span>
          {snsSent && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)]">
              <Mail className="h-3 w-3" />
              SNS: Email Sent (Deduplicated)
            </span>
          )}
        </div>

        {status === "ALERT" && fallback ? (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-300">
              {fallback.mode === "bus" ? (
                <Bus className="h-4 w-4" />
              ) : (
                <Train className="h-4 w-4" />
              )}
              <span>P90-Verified Alternative ({fallback.mode.toUpperCase()})</span>
            </div>
            <div className="mt-1.5 text-base font-bold text-slate-100">{fallback.label}</div>
            <div className="mt-1 font-mono text-xs text-slate-300">
              Earliest safe dep: {formatMinsToClock(fallback.required_earliest_dep_min)} (P90
              arrival + {totalBuf}m buffer at {journey.transfer_station || "CNB"})
            </div>
          </div>
        ) : status === "ALERT" ? (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200">
            <ShieldAlert className="mb-1 inline h-4 w-4" /> No eligible seeded fallback service
            after P90 arrival. Confirm with {journey.transfer_station || "CNB"} station staff.
          </div>
        ) : status === "UNCERTAIN" ? (
          <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm text-slate-300">
            Telemetry expired or missing. Do not rely on automated transfer predictions; confirm
            platform status with {journey.transfer_station || "CNB"} station staff.
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-sm text-slate-300">
            <CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-400" />
            Primary onward train ({journey.leg2_train}) remains viable. Fallback standby is not
            required.
          </div>
        )}
      </div>

      <div className="mt-3 font-mono text-[11px] text-slate-500">
        Seeded timetable only • No live IRCTC seat availability implied
      </div>
    </section>
  );
}
