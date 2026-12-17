import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function AlternativeCard({ journey, evaluation }) {
  const [expanded, setExpanded] = useState(false);
  const status = evaluation?.status || "UNCERTAIN";
  const fallback = evaluation?.fallback;
  const totalBuf = (journey?.min_transfer_mins ?? 12) + (journey?.passenger_buffer_mins || 0);

  return (
    <section className="rail-section p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7E3DA] pb-4">
        <div>
          <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            02 / A BACKUP PLAN
          </div>
          <h2 className="font-display text-lg font-semibold text-[#17382D]">
            Another way onward
          </h2>
          <p className="mt-0.5 text-sm text-[#59665F]">
            A timetable option from {journey?.transfer_name || "Kanpur Central"} if your connection is at risk
          </p>
        </div>

        <span className="mono rounded-sm border border-[#D8D1C4] bg-[#F3EBDD] px-2.5 py-1 text-[10px] font-semibold text-[#79513D]">
          SIMULATED TIMETABLE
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
              className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-[#17382D] bg-white px-4 py-2 text-xs font-semibold text-[#17382D] transition-colors hover:bg-[#F3EBDD]"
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
