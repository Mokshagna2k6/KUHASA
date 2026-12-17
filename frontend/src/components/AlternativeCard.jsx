import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function AlternativeCard({ journey, evaluation }) {
  const [expanded, setExpanded] = useState(false);
  const status = evaluation?.status || "UNCERTAIN";
  const fallback = evaluation?.fallback;
  const totalBuf = (journey?.min_transfer_mins ?? 12) + (journey?.passenger_buffer_mins || 0);

  return (
    <section className="editorial-card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7E3DA] pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#202C39]">
            Alternative journey
          </h2>
          <p className="mt-0.5 text-sm text-[#697581]">
            Next viable onward option from {journey?.transfer_name || "Kanpur Central"}
          </p>
        </div>

        <span className="mono rounded border border-[#E7E3DA] bg-[#F6F4EF] px-2.5 py-1 text-[11px] text-[#697581]">
          Seeded demonstration timetable
        </span>
      </div>

      {status === "ALERT" && fallback ? (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-semibold text-[#202C39]">
                {fallback.label}
              </div>
              <div className="mono mt-1 text-xs text-[#697581]">
                Departs {journey?.transfer_name || "Kanpur Central"} (
                {journey?.transfer_station || "CNB"}) at{" "}
                <span className="font-medium text-[#202C39]">
                  {formatMinsToClock(fallback.dep_min)}
                </span>{" "}
                → {journey?.destination_name || "New Delhi"} ({journey?.destination_station || "NDLS"})
              </div>
            </div>

            <button
              onClick={() => setExpanded(!expanded)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#202C39] bg-white px-4 py-2 text-xs font-medium text-[#202C39] transition-colors hover:bg-[#F6F4EF]"
            >
              <span>{expanded ? "Hide details" : "View alternative journey"}</span>
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>

          {expanded && (
            <div className="editorial-inset mt-4 grid grid-cols-1 gap-4 p-4 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[#697581]">Mode &amp; Platform</div>
                <div className="mono mt-1 font-medium text-[#202C39]">
                  {fallback.mode.toUpperCase()} • Confirm platform at CNB
                </div>
              </div>
              <div>
                <div className="text-[#697581]">P90 Feasibility Gate</div>
                <div className="mono mt-1 font-medium text-[#202C39]">
                  Clears ≥ {formatMinsToClock(fallback.required_earliest_dep_min)} (incl.{" "}
                  {totalBuf}m buffer)
                </div>
              </div>
              <div>
                <div className="text-[#697581]">Verification Status</div>
                <div className="mt-1 font-medium text-[#202C39]">
                  Seeded fixture only (no live seat availability)
                </div>
              </div>
            </div>
          )}
        </div>
      ) : status === "ALERT" ? (
        <p className="mt-5 text-sm text-[#B84038]">
          No seeded alternative departs after your 90th-percentile arrival estimate. Please consult
          station staff at {journey?.transfer_name || "Kanpur Central"}.
        </p>
      ) : status === "UNCERTAIN" ? (
        <p className="mt-5 text-sm text-[#697581]">
          Alternative routing is withheld until fresh telemetry is available or verified with
          station staff.
        </p>
      ) : (
        <p className="mt-5 text-sm text-[#26765A]">
          Your booked onward service ({journey?.leg2_train}) remains viable. No alternative
          required.
        </p>
      )}
    </section>
  );
}
