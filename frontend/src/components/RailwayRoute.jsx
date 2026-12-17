import React from "react";
import { ArrowRight, Clock3, TrainFront } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

function RailLine() {
  return (
    <svg viewBox="0 0 800 64" className="h-12 w-full overflow-visible" aria-hidden="true">
      <g stroke="#9EB6A8" strokeWidth="2" opacity=".72">
        {Array.from({ length: 27 }, (_, i) => {
          const x = 26 + i * 28.8;
          return <line key={i} x1={x} y1="20" x2={x} y2="44" />;
        })}
      </g>
      <line x1="26" y1="27" x2="774" y2="27" stroke="#E2764C" strokeWidth="3" />
      <line x1="26" y1="37" x2="774" y2="37" stroke="#E2764C" strokeWidth="3" />
      <circle cx="26" cy="32" r="8" fill="#F3EBDD" stroke="#E2764C" strokeWidth="3" />
      <circle cx="400" cy="32" r="12" fill="#E2764C" stroke="#F3EBDD" strokeWidth="4" />
      <circle cx="774" cy="32" r="8" fill="#17382D" stroke="#F3EBDD" strokeWidth="3" />
    </svg>
  );
}

export function RailwayRoute({ journey, evaluation }) {
  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const originDep = journey.leg1_dep_min ?? 1350;
  const d1 = journey.leg1_delay_mean ?? 0;
  const d2 = journey.leg2_delay_mean ?? 0;
  const estArr = schedArr + d1;
  const estDep = schedDep + d2;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);
  const dq = evaluation?.data_quality || {};

  return (
    <section id="journey-hero" className="railway-board relative overflow-hidden rounded-2xl bg-[#17382D] p-5 text-[#FFFDF8] shadow-[0_22px_60px_rgba(23,56,45,0.15)] sm:p-8 lg:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/[0.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-14 h-52 w-52 rounded-full border border-white/[0.06]" />

      <div className="relative flex flex-wrap items-start justify-between gap-5 border-b border-white/15 pb-6">
        <div>
          <div className="mb-3 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#E9A16E]">
            <TrainFront className="h-4 w-4" />
            JOURNEY BOARD <span className="text-white/40">/</span> WINTER SERVICE
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#FFFDF8] sm:text-4xl">
            {journey.origin_name || "Varanasi"}
            <ArrowRight className="mx-3 inline h-6 w-6 text-[#E2764C] sm:mx-4 sm:h-7 sm:w-7" />
            {journey.destination_name || "New Delhi"}
          </h1>
          <p className="mt-2 text-sm text-[#C8D6CC]">
            Change at {journey.transfer_name || "Kanpur Central"} <span className="font-mono text-[#F1B98F]">({journey.transfer_station || "CNB"})</span>
          </p>
          <p className="mt-2 font-mono text-[10px] tracking-wide text-[#AFC2B5]">
            DEMONSTRATION DATA · TRAIN STATUS IS NOT LIVE
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.06] px-3 py-2 font-mono text-[11px] text-[#E8E5D9]">
          <Clock3 className="h-3.5 w-3.5 text-[#E9A16E]" />
          CONNECTION BUFFER <span className="font-semibold text-white">{totalBuf} MIN</span>
        </div>
      </div>

      <div className="relative mt-7 hidden md:block">
        <RailLine />
        <div className="grid grid-cols-3 gap-6">
          <div className="-mt-1">
            <div className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#E9A16E]">ORIGIN</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight">{journey.origin_station || "BSB"}</span>
              <span className="text-sm text-[#D4DFD6]">{journey.origin_name || "Varanasi Jn"}</span>
            </div>
            <div className="mt-3 border-l-2 border-[#E2764C] pl-3">
              <div className="text-sm font-medium text-white">{journey.leg1_train}</div>
              <div className="mono mt-1 text-xs text-[#C8D6CC]">DEP {formatMinsToClock(originDep)} <span className="mx-1 text-white/35">·</span> ARR {formatMinsToClock(schedArr)}</div>
              <div className="mt-1.5 font-mono text-[11px] text-[#F1B98F]">+{d1} MIN INCOMING DELAY</div>
            </div>
          </div>

          <div className="-mt-1 px-2 text-center">
            <div className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#F1B98F]">CHANGE TRAINS</div>
            <div className="mt-1 flex items-baseline justify-center gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight">{journey.transfer_station || "CNB"}</span>
              <span className="text-sm text-[#FFFDF8]">{journey.transfer_name || "Kanpur Central"}</span>
            </div>
            <div className="mt-3 rounded-lg border border-[#E9A16E]/35 bg-[#F3EBDD] px-4 py-3 text-left text-[#17382D]">
              <div className="font-mono text-[10px] font-bold tracking-[0.15em] text-[#9C4E36]">TRANSFER WINDOW</div>
              <div className="mono mt-1.5 flex items-center justify-between text-xs">
                <span>Arrives {formatMinsToClock(estArr)}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C65D3A]" />
                <span>Departs {formatMinsToClock(estDep)}</span>
              </div>
              <div className="mono mt-1.5 text-[11px] text-[#64736B]">At least {totalBuf} min to change</div>
            </div>
          </div>

          <div className="-mt-1 text-right">
            <div className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#C8D6CC]">DESTINATION</div>
            <div className="mt-1 flex items-baseline justify-end gap-2">
              <span className="text-sm text-[#D4DFD6]">{journey.destination_name || "New Delhi"}</span>
              <span className="font-mono text-2xl font-semibold tracking-tight">{journey.destination_station || "NDLS"}</span>
            </div>
            <div className="mt-3 border-r-2 border-white/50 pr-3">
              <div className="text-sm font-medium text-white">{journey.leg2_train}</div>
              <div className="mono mt-1 text-xs text-[#C8D6CC]">DEP {formatMinsToClock(schedDep)} <span className="mx-1 text-white/35">·</span> {d2 > 0 ? `+${d2} MIN DELAY` : "ON TIME"}</div>
              <div className="mt-1.5 font-mono text-[11px] text-[#C8D6CC]">UPDATE {dq.leg2_age_mins != null ? `${dq.leg2_age_mins} MIN AGO` : "UNAVAILABLE"}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mt-7 space-y-4 border-l-2 border-dashed border-[#91AA9B]/60 pl-5 md:hidden">
        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#E2764C] bg-[#17382D]" />
          <div className="font-mono text-[10px] tracking-[0.16em] text-[#E9A16E]">ORIGIN · {journey.origin_station || "BSB"}</div>
          <div className="mt-1 text-sm font-semibold">{journey.origin_name || "Varanasi Jn"}</div>
          <div className="mt-1 text-xs text-[#C8D6CC]">{journey.leg1_train}</div>
          <div className="mono mt-1 text-[11px] text-[#F1B98F]">Dep {formatMinsToClock(originDep)} · +{d1} min delay</div>
        </div>
        <div className="relative rounded-lg bg-[#F3EBDD] p-3.5 text-[#17382D]">
          <span className="absolute -left-[29px] top-4 h-4 w-4 rounded-full border-[3px] border-[#E2764C] bg-[#F3EBDD]" />
          <div className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#9C4E36]">CHANGE TRAINS · {journey.transfer_station || "CNB"}</div>
          <div className="mt-1 font-semibold">{journey.transfer_name || "Kanpur Central"}</div>
          <div className="mono mt-2 text-xs">Arr {formatMinsToClock(estArr)} <ArrowRight className="mx-1 inline h-3 w-3" /> Dep {formatMinsToClock(estDep)}</div>
          <div className="mono mt-1 text-[11px] text-[#64736B]">At least {totalBuf} min to change</div>
        </div>
        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#F3EBDD] bg-[#17382D]" />
          <div className="font-mono text-[10px] tracking-[0.16em] text-[#C8D6CC]">DESTINATION · {journey.destination_station || "NDLS"}</div>
          <div className="mt-1 text-sm font-semibold">{journey.destination_name || "New Delhi"}</div>
          <div className="mt-1 text-xs text-[#C8D6CC]">{journey.leg2_train}</div>
          <div className="mono mt-1 text-[11px] text-[#C8D6CC]">Dep {formatMinsToClock(schedDep)} · {d2 > 0 ? `+${d2} min delay` : "On time"}</div>
        </div>
      </div>

      <div className="relative mt-6 flex items-center gap-2 border-t border-white/15 pt-4 font-mono text-[10px] tracking-[0.12em] text-[#C8D6CC]">
        <span className="inline-block h-2 w-2 rounded-full bg-[#E2764C]" /> TWO TRAINS <ArrowRight className="h-3 w-3" /> ONE CONNECTION <ArrowRight className="h-3 w-3" /> ONE JOURNEY
      </div>
    </section>
  );
}
