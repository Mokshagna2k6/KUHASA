import React from "react";
import { ArrowRight, Clock3, TrainFront } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";
import { translate } from "../utils/i18n.js";
import { trainName } from "../utils/trainNames.js";

function numOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function clockOrDash(value) {
  const n = numOrNull(value);
  return n === null ? "—" : formatMinsToClock(n);
}

function bandForAge(age) {
  if (age == null || age < 0) return "MISSING";
  if (age <= 15) return "FRESH";
  if (age <= 30) return "AGING";
  if (age <= 60) return "STALE";
  return "EXPIRED";
}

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

function UpdateAge({ age, band, lang }) {
  const ageNum = numOrNull(age);
  const resolvedBand = band || bandForAge(ageNum);
  const color =
    resolvedBand === "FRESH"
      ? "text-[#8BD5B4]"
      : resolvedBand === "AGING"
      ? "text-[#F0C674]"
      : resolvedBand === "STALE"
      ? "text-[#F1B98F]"
      : "text-[#F3A39B]";
  return (
    <div
      className={`mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.08em] ${color}`}
    >
      <Clock3 className="h-3 w-3" aria-hidden="true" />
      {ageNum == null
        ? translate(lang, "board.updatedUnavailable")
        : translate(lang, "board.updated", {
            age: Number.isInteger(ageNum) ? ageNum : Number(ageNum.toFixed(1)),
          })}
      {ageNum != null && (
        <span className="rounded-sm border border-white/25 px-1 py-px text-[9px] font-bold">
          {resolvedBand}
        </span>
      )}
    </div>
  );
}

export function RailwayRoute({ journey, evaluation, lang = "en" }) {
  const t = (key, vars) => translate(lang, key, vars);
  const schedArr = numOrNull(journey.leg1_arr_min);
  const schedDep = numOrNull(journey.leg2_dep_min);
  const originDep = numOrNull(journey.leg1_dep_min);
  const d1 = numOrNull(journey.leg1_delay_mean) ?? 0;
  const d2 = numOrNull(journey.leg2_delay_mean) ?? 0;
  const canEstimate = evaluation?.status !== "UNCERTAIN" && evaluation?.data_quality?.usable !== false;
  const estArr = !canEstimate || schedArr == null ? null : schedArr + d1;
  const estDep = !canEstimate || schedDep == null ? null : schedDep + d2;
  const baseBuf = numOrNull(journey.min_transfer_mins);
  const extraBuf = numOrNull(journey.passenger_buffer_mins) ?? 0;
  const totalBuf = baseBuf == null ? null : baseBuf + extraBuf;
  const dq = evaluation?.data_quality || {};
  const age1 = numOrNull(dq.leg1_age_mins ?? journey.leg1_age_mins);
  const age2 = numOrNull(dq.leg2_age_mins ?? journey.leg2_age_mins);
  const band1 = dq.leg1_band || bandForAge(age1);
  const band2 = dq.leg2_band || bandForAge(age2);

  const timeline = [
    {
      label: t("board.schedArr"),
      value: clockOrDash(schedArr),
      sub: null,
    },
    {
      label: t("board.estArr"),
      value: clockOrDash(estArr),
      sub: !canEstimate ? t("board.estimateUnavailable") : d1 > 0 ? t("board.late", { mins: d1 }) : t("board.onSchedule"),
      highlight: canEstimate && d1 > 0,
    },
    {
      label: t("board.reqTransfer"),
      value:
        totalBuf == null ? "—" : t("board.reqTransferValue", { mins: totalBuf }),
      sub: extraBuf > 0 ? t("board.extraTime", { mins: extraBuf }) : null,
    },
    {
      label: t("board.estDep"),
      value: clockOrDash(estDep),
      sub:
        !canEstimate || schedDep == null
          ? null
          : `${clockOrDash(schedDep)}${d2 > 0 ? ` · ${t("board.late", { mins: d2 })}` : ""}`,
      highlight: canEstimate && d2 > 0,
    },
  ];

  return (
    <section
      id="journey-hero"
      className="railway-board relative overflow-hidden rounded-2xl bg-[#17382D] p-5 text-[#FFFDF8] shadow-[0_22px_60px_rgba(23,56,45,0.15)] sm:p-7 lg:p-8"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/[0.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-14 h-52 w-52 rounded-full border border-white/[0.06]" />

      <div className="relative flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-4">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#E9A16E]">
            <TrainFront className="h-4 w-4" />
            JOURNEY BOARD <span className="text-white/40">/</span> WINTER SERVICE
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#FFFDF8] sm:text-3xl">
            {journey.origin_name || "Varanasi"}
            <ArrowRight className="mx-2.5 inline h-5 w-5 text-[#E2764C] sm:mx-3.5 sm:h-6 sm:w-6" />
            {journey.destination_name || "New Delhi"}
          </h1>
          <p className="mt-1.5 text-sm text-[#C8D6CC]">
            Change at {journey.transfer_name || "Kanpur Central"}{" "}
            <span className="font-mono text-[#F1B98F]">({journey.transfer_station || "CNB"})</span>
          </p>
          <p className="mt-1.5 font-mono text-[10px] tracking-wide text-[#AFC2B5]">
            DEMONSTRATION DATA · TRAIN STATUS IS NOT LIVE
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-white/15 bg-[#1F4438] px-3 py-2 font-mono text-[11px] text-[#E8E5D9]">
          <Clock3 className="h-3.5 w-3.5 text-[#E9A16E]" />
          CONNECTION BUFFER{" "}
          <span className="font-semibold text-white">
            {totalBuf == null ? "—" : `${totalBuf} MIN`}
          </span>
        </div>
      </div>

      {/* Compact transfer timeline: scheduled arrival, estimated arrival, required change time, departure */}
      <div className="relative mt-4">
        <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.18em] text-[#E9A16E]">
          {t("board.timeline")}
        </div>
        <ol className="grid grid-cols-2 gap-2 xl:grid-cols-4">
          {timeline.map((item) => (
            <li
              key={item.label}
              className="rounded-lg border border-white/15 bg-[#1F4438] px-3 py-2.5"
            >
              <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#C8D6CC]">
                {item.label}
              </div>
              <div className="mono mt-1 text-lg font-semibold tracking-tight text-[#FFFDF8]">
                {item.value}
              </div>
              {item.sub && (
                <div
                  className={`mono mt-0.5 text-[10px] ${
                    item.highlight ? "text-[#F1B98F]" : "text-[#AFC2B5]"
                  }`}
                >
                  {item.sub}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="relative mt-5 hidden xl:block">
        <RailLine />
        <div className="grid grid-cols-3 gap-5">
          <div className="-mt-1">
            <div className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#E9A16E]">ORIGIN</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight">{journey.origin_station || "BSB"}</span>
              <span className="text-sm text-[#D4DFD6]">{journey.origin_name || "Varanasi Jn"}</span>
            </div>
            <div className="mt-3 border-l-2 border-[#E2764C] pl-3">
              <div className="text-sm font-medium text-white">{trainName(journey.leg1_train, lang)}</div>
              <div className="mono mt-1 text-xs text-[#C8D6CC]">
                {originDep != null && (
                  <>
                    DEP {clockOrDash(originDep)} <span className="mx-1 text-white/35">·</span>{" "}
                  </>
                )}
                ARR {clockOrDash(schedArr)}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#F1B98F]">{canEstimate ? `+${d1} MIN INCOMING DELAY` : t("board.estimateUnavailable")}</div>
              <UpdateAge age={age1} band={band1} lang={lang} />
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
                <span>Arrives {clockOrDash(estArr)}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C65D3A]" />
                <span>Departs {clockOrDash(estDep)}</span>
              </div>
              <div className="mono mt-1.5 text-[11px] text-[#64736B]">
                {totalBuf == null ? "Change time unavailable" : `At least ${totalBuf} min to change`}
              </div>
            </div>
          </div>

          <div className="-mt-1 text-right">
            <div className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#C8D6CC]">DESTINATION</div>
            <div className="mt-1 flex items-baseline justify-end gap-2">
              <span className="text-sm text-[#D4DFD6]">{journey.destination_name || "New Delhi"}</span>
              <span className="font-mono text-2xl font-semibold tracking-tight">{journey.destination_station || "NDLS"}</span>
            </div>
            <div className="mt-3 border-r-2 border-white/50 pr-3">
              <div className="text-sm font-medium text-white">{trainName(journey.leg2_train, lang)}</div>
              <div className="mono mt-1 text-xs text-[#C8D6CC]">
                DEP {clockOrDash(schedDep)} <span className="mx-1 text-white/35">·</span>{" "}
                {!canEstimate ? t("board.estimateUnavailable") : d2 > 0 ? `+${d2} MIN DELAY` : "ON TIME"}
              </div>
              <div className="flex justify-end">
                <UpdateAge age={age2} band={band2} lang={lang} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mt-5 space-y-3 border-l-2 border-dashed border-[#91AA9B]/60 pl-5 xl:hidden">
        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#E2764C] bg-[#17382D]" />
          <div className="font-mono text-[10px] tracking-[0.16em] text-[#E9A16E]">ORIGIN · {journey.origin_station || "BSB"}</div>
          <div className="mt-1 text-sm font-semibold">{journey.origin_name || "Varanasi Jn"}</div>
          <div className="mt-1 text-xs text-[#C8D6CC]">{trainName(journey.leg1_train, lang)}</div>
          <div className="mono mt-1 text-[11px] text-[#F1B98F]">
            {originDep != null ? `Dep ${clockOrDash(originDep)} · ` : ""}{canEstimate ? `+${d1} min delay` : t("board.estimateUnavailable")}
          </div>
          <UpdateAge age={age1} band={band1} lang={lang} />
        </div>
        <div className="relative rounded-lg bg-[#F3EBDD] p-3.5 text-[#17382D]">
          <span className="absolute -left-[29px] top-4 h-4 w-4 rounded-full border-[3px] border-[#E2764C] bg-[#F3EBDD]" />
          <div className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#9C4E36]">CHANGE TRAINS · {journey.transfer_station || "CNB"}</div>
          <div className="mt-1 font-semibold">{journey.transfer_name || "Kanpur Central"}</div>
          <div className="mono mt-2 text-xs">Arr {clockOrDash(estArr)} <ArrowRight className="mx-1 inline h-3 w-3" /> Dep {clockOrDash(estDep)}</div>
          <div className="mono mt-1 text-[11px] text-[#64736B]">
            {totalBuf == null ? "Change time unavailable" : `At least ${totalBuf} min to change`}
          </div>
        </div>
        <div className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#F3EBDD] bg-[#17382D]" />
          <div className="font-mono text-[10px] tracking-[0.16em] text-[#C8D6CC]">DESTINATION · {journey.destination_station || "NDLS"}</div>
          <div className="mt-1 text-sm font-semibold">{journey.destination_name || "New Delhi"}</div>
          <div className="mt-1 text-xs text-[#C8D6CC]">{trainName(journey.leg2_train, lang)}</div>
          <div className="mono mt-1 text-[11px] text-[#C8D6CC]">
            Dep {clockOrDash(schedDep)} · {!canEstimate ? t("board.estimateUnavailable") : d2 > 0 ? `+${d2} min delay` : "On time"}
          </div>
          <UpdateAge age={age2} band={band2} lang={lang} />
        </div>
      </div>

      <div className="relative mt-5 border-t border-white/15 pt-3.5">
        <p className="text-[11px] leading-relaxed text-[#C8D6CC]">{t("board.ageNote")}</p>
        <div className="mono mt-2 flex flex-wrap items-center gap-2 text-[10px] tracking-[0.12em] text-[#C8D6CC]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#E2764C]" /> TWO TRAINS{" "}
          <ArrowRight className="h-3 w-3" /> ONE CONNECTION <ArrowRight className="h-3 w-3" /> ONE JOURNEY
        </div>
      </div>
    </section>
  );
}
