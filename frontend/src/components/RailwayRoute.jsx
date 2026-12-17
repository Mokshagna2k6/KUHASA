import React from "react";
import { motion } from "framer-motion";
import { formatMinsToClock } from "../utils/format.js";

export function RailwayRoute({ journey, evaluation }) {
  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const d1 = journey.leg1_delay_mean ?? 0;
  const d2 = journey.leg2_delay_mean ?? 0;
  const estArr = schedArr + d1;
  const estDep = schedDep + d2;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);
  const dq = evaluation?.data_quality || {};

  return (
    <section id="journey-hero" className="editorial-card p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E7E3DA] pb-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-[#202C39] sm:text-2xl">
            {journey.origin_name || "Varanasi"} to {journey.destination_name || "New Delhi"}
          </h1>
          <p className="mt-0.5 text-sm text-[#697581]">
            Two-train connection via {journey.transfer_name || "Kanpur Central"} (
            <span className="mono">{journey.transfer_station || "CNB"}</span>)
          </p>
        </div>
        <div className="mono text-xs text-[#697581]">
          Minimum transfer buffer: <span className="font-medium text-[#202C39]">{totalBuf} min</span>
        </div>
      </div>

      {/* Desktop Horizontal Railway Route */}
      <div className="hidden md:block">
        <div className="relative mb-6 px-6 pt-3">
          <svg
            viewBox="0 0 800 32"
            className="h-8 w-full overflow-visible"
            aria-hidden="true"
          >
            <line
              x1="16"
              y1="16"
              x2="784"
              y2="16"
              stroke="#E7E3DA"
              strokeWidth="2.5"
            />
            <motion.line
              x1="16"
              y1="16"
              x2="400"
              y2="16"
              stroke="#202C39"
              strokeWidth="2.5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
            <motion.line
              x1="400"
              y1="16"
              x2="784"
              y2="16"
              stroke="#C65D3A"
              strokeWidth="2.5"
              strokeDasharray="6 5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            />
            {/* Origin Node */}
            <circle cx="16" cy="16" r="6" fill="#FFFFFF" stroke="#202C39" strokeWidth="2.5" />
            {/* Transfer Node (Emphasised) */}
            <circle cx="400" cy="16" r="10" fill="#F6F4EF" stroke="#C65D3A" strokeWidth="2.5" />
            <circle cx="400" cy="16" r="4" fill="#C65D3A" />
            {/* Destination Node */}
            <circle cx="784" cy="16" r="6" fill="#FFFFFF" stroke="#202C39" strokeWidth="2.5" />
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Origin */}
          <div>
            <div className="flex items-center gap-2">
              <span className="mono rounded border border-[#E7E3DA] bg-[#F6F4EF] px-2 py-0.5 text-xs font-medium text-[#202C39]">
                {journey.origin_station || "BSB"}
              </span>
              <span className="font-display text-sm font-semibold text-[#202C39]">
                {journey.origin_name || "Varanasi Jn"}
              </span>
            </div>
            <div className="mt-2 text-xs text-[#697581]">{journey.leg1_train}</div>
            <div className="mono mt-1 text-xs text-[#202C39]">
              Scheduled dep 22:30 •{" "}
              <span className={d1 >= 30 ? "font-medium text-[#B84038]" : "text-[#697581]"}>
                +{d1} min incoming delay
              </span>
            </div>
          </div>

          {/* Transfer Station (Emphasised) */}
          <div className="rounded-lg border border-[#C65D3A]/30 bg-[#F6F4EF]/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="mono rounded bg-[#C65D3A] px-2 py-0.5 text-xs font-medium text-white">
                  {journey.transfer_station || "CNB"}
                </span>
                <span className="font-display text-sm font-semibold text-[#202C39]">
                  {journey.transfer_name || "Kanpur Central"}
                </span>
              </div>
              <span className="mono text-[11px] text-[#697581]">Transfer</span>
            </div>
            <div className="mono mt-2.5 flex items-center justify-between text-xs">
              <span className="text-[#697581]">Sched arr {formatMinsToClock(schedArr)}</span>
              <span className="font-medium text-[#202C39]">Est arr {formatMinsToClock(estArr)}</span>
            </div>
            <div className="mono mt-1 text-[11px] text-[#697581]">
              Minimum transfer duration: {totalBuf} min
            </div>
          </div>

          {/* Destination / Onward */}
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="font-display text-sm font-semibold text-[#202C39]">
                {journey.destination_name || "New Delhi"}
              </span>
              <span className="mono rounded border border-[#E7E3DA] bg-[#F6F4EF] px-2 py-0.5 text-xs font-medium text-[#202C39]">
                {journey.destination_station || "NDLS"}
              </span>
            </div>
            <div className="mt-2 text-xs text-[#697581]">{journey.leg2_train}</div>
            <div className="mono mt-1 text-xs text-[#202C39]">
              Sched dep {formatMinsToClock(schedDep)} • Est {formatMinsToClock(estDep)} (
              {d2 > 0 ? `+${d2}m` : "On time"})
            </div>
            <div className="mono mt-1 text-[11px] text-[#697581]">
              Onward update: {dq.leg2_age_mins != null ? `${dq.leg2_age_mins}m ago` : "Unavailable"}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Vertical Journey Timeline */}
      <div className="flex flex-col gap-5 border-l-2 border-[#E7E3DA] pl-5 md:hidden">
        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#202C39] bg-white" />
          <div className="flex items-center gap-2">
            <span className="mono rounded border border-[#E7E3DA] bg-[#F6F4EF] px-1.5 py-0.5 text-xs font-medium">
              {journey.origin_station || "BSB"}
            </span>
            <span className="font-display text-sm font-semibold">
              {journey.origin_name || "Varanasi Jn"}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#697581]">{journey.leg1_train}</div>
          <div className="mono mt-1 text-xs text-[#202C39]">
            Dep 22:30 • Incoming delay +{d1} min
          </div>
        </div>

        <div className="relative rounded-lg border border-[#C65D3A]/35 bg-[#F6F4EF] p-3.5">
          <span className="absolute -left-[29px] top-4 h-4 w-4 rounded-full border-2 border-[#C65D3A] bg-[#F6F4EF]" />
          <div className="flex items-center gap-2">
            <span className="mono rounded bg-[#C65D3A] px-1.5 py-0.5 text-xs font-medium text-white">
              {journey.transfer_station || "CNB"}
            </span>
            <span className="font-display text-sm font-semibold">
              {journey.transfer_name || "Kanpur Central"} (Transfer)
            </span>
          </div>
          <div className="mono mt-1.5 text-xs text-[#202C39]">
            Sched {formatMinsToClock(schedArr)} → Est {formatMinsToClock(estArr)}
          </div>
          <div className="mono mt-0.5 text-[11px] text-[#697581]">
            Minimum transfer duration: {totalBuf} min
          </div>
        </div>

        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#202C39] bg-white" />
          <div className="flex items-center gap-2">
            <span className="mono rounded border border-[#E7E3DA] bg-[#F6F4EF] px-1.5 py-0.5 text-xs font-medium">
              {journey.destination_station || "NDLS"}
            </span>
            <span className="font-display text-sm font-semibold">
              {journey.destination_name || "New Delhi"}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#697581]">{journey.leg2_train}</div>
          <div className="mono mt-1 text-xs text-[#202C39]">
            Onward dep {formatMinsToClock(estDep)} ({d2 > 0 ? `+${d2}m delay` : "On time"})
          </div>
        </div>
      </div>
    </section>
  );
}
