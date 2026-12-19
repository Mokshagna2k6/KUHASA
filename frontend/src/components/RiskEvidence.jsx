import React from "react";
import { formatMinsToClock } from "../utils/format.js";

function bandDescription(band) {
  if (band === "FRESH") return "Recent";
  if (band === "AGING") return "Aging";
  if (band === "STALE") return "Stale";
  return "Expired / Missing";
}

function bandWidthPct(age) {
  if (age == null) return 100;
  return Math.min(100, Math.max(8, Math.round((age / 60) * 100)));
}

function bandColor(band) {
  if (band === "FRESH") return "bg-[#26765A]";
  if (band === "AGING") return "bg-[#D59A35]";
  if (band === "STALE") return "bg-[#C65D3A]";
  return "bg-[#B84038]";
}

export function RiskEvidence({ journey, evaluation }) {
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const d1 = journey?.leg1_delay_mean ?? 0;

  return (
    <section className="rail-section p-5 sm:p-7">
      <div className="mb-6 border-b border-[#E7E3DA] pb-4">
        <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
          01 / WHAT CHANGES YOUR CONNECTION
        </div>
        <h2 className="font-display text-lg font-semibold text-[#17382D]">
          What could make me miss the connection?
        </h2>
        <p className="mt-1 text-sm text-[#59665F]">
          Three things shape your transfer time at{" "}
          {journey?.transfer_name || "Kanpur Central"}.
        </p>
      </div>

      {/* Three Evidence Elements */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="border-l-2 border-[#C65D3A] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">1. Incoming train delay</div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">+{d1} min</div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            Reported arrival delay for {journey?.leg1_train} relative to its scheduled{" "}
            <span className="mono">{formatMinsToClock(journey?.leg1_arr_min ?? 190)}</span> arrival.
          </p>
        </div>

        <div className="border-l-2 border-[#D59A35] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">2. Age of last location update</div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">
            {dq.leg1_age_mins != null ? `${dq.leg1_age_mins} min` : "Missing"}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            Status:{" "}
            <span className="font-medium text-[#202C39]">{bandDescription(dq.leg1_band)}</span>.
            Updates older than 30 minutes are Stale and widen uncertainty; updates older than 60
            minutes are Expired and block the estimate.
          </p>
        </div>

        <div className="border-l-2 border-[#697581] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">3. Confidence in arrival estimate</div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">
            {risk ? `±${risk.uncertainty_sd_mins} min` : "Blocked"}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            {risk
              ? "Older location updates make the arrival time less certain. KUHASA widens its estimate instead of treating the delay as exact."
              : "Data-quality gate halted probability calculation because critical telemetry is missing or expired."}
          </p>
        </div>
      </div>

      {/* Data-Freshness Visualization */}
      <div className="mt-6 border-t border-[#E7E3DA] pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#17382D]">
            HOW RECENT ARE THE TRAIN UPDATES?
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#697581]">
            <span>Recent ≤15m</span>
            <span>Aging 15–30m</span>
            <span>Stale 30–60m</span>
            <span>Expired &gt;60m</span>
          </div>
        </div>

        <div className="space-y-3">
          {[
            { label: "Leg 1 (Incoming)", age: dq.leg1_age_mins, band: dq.leg1_band },
            { label: "Leg 2 (Onward)", age: dq.leg2_age_mins, band: dq.leg2_band },
          ].map((leg) => (
            <div key={leg.label} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[150px_1fr_130px]">
              <span className="text-xs font-medium text-[#202C39]">{leg.label}</span>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#E7E3DA]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${bandColor(leg.band)}`}
                  style={{ width: `${bandWidthPct(leg.age)}%` }}
                />
              </div>
              <span className="mono text-right text-xs text-[#697581]">
                {leg.age != null ? `${leg.age}m` : "NULL"} ({bandDescription(leg.band)})
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
