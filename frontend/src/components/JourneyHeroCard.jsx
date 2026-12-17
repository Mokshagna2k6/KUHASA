import React from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Clock, HelpCircle, ShieldAlert } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

const STATUS_META = {
  SAFE: {
    pill: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    label: "SAFE — CONNECTION VIABLE",
    dot: "bg-emerald-400",
    icon: CheckCircle2,
  },
  WATCH: {
    pill: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    label: "WATCH — MONITOR CLOSELY",
    dot: "bg-amber-400",
    icon: AlertTriangle,
  },
  ALERT: {
    pill: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    label: "ALERT — CONNECTION AT RISK",
    dot: "bg-rose-400",
    icon: ShieldAlert,
  },
  UNCERTAIN: {
    pill: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    label: "UNCERTAIN — VERIFY AT STATION",
    dot: "bg-slate-400",
    icon: HelpCircle,
  },
};

function freshnessBadge(band, age) {
  const ageStr = age != null ? `${age}m ago` : "NULL";
  if (band === "FRESH") {
    return {
      text: `${ageStr} — FRESH`,
      cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    };
  }
  if (band === "AGING") {
    return {
      text: `${ageStr} — AGING`,
      cls: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    };
  }
  if (band === "STALE") {
    return {
      text: `${ageStr} — STALE DATA`,
      cls: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    };
  }
  return {
    text: `${ageStr} — EXPIRED`,
    cls: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  };
}

export function JourneyHeroCard({ journey, evaluation }) {
  const status = evaluation?.status || "UNCERTAIN";
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const meta = STATUS_META[status] || STATUS_META.UNCERTAIN;
  const Icon = meta.icon;

  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const d1 = journey.leg1_delay_mean ?? 0;
  const d2 = journey.leg2_delay_mean ?? 0;
  const estArr = schedArr + d1;
  const estDep = schedDep + d2;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);

  const leg1Fresh = freshnessBadge(dq.leg1_band || "MISSING", dq.leg1_age_mins);
  const leg2Fresh = freshnessBadge(dq.leg2_band || "MISSING", dq.leg2_age_mins);

  const delayPct = Math.min(100, Math.max(12, Math.round((d1 / 60) * 100)));

  return (
    <motion.section
      key={status + String(risk?.risk_percentage) + String(dq?.max_leg_stale_mins)}
      initial={{ opacity: 0.9, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-xl border border-slate-800/60 bg-[#11131C] p-5 sm:p-6"
    >
      {/* Header Verdict Strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/60 pb-4">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-bold tracking-tight ${meta.pill}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${meta.dot} ${
                status === "ALERT" ? "animate-ping" : ""
              }`}
            />
            <Icon className="h-4 w-4" />
            {meta.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-xs sm:text-sm">
          <div>
            <span className="text-slate-500">SLACK: </span>
            <span
              className={`font-bold ${
                risk && risk.expected_slack_mins < 0 ? "text-rose-400" : "text-slate-100"
              }`}
            >
              {risk ? `${risk.expected_slack_mins} MIN` : "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">MISS RISK: </span>
            <span className="font-bold text-slate-100">
              {risk ? `${risk.risk_percentage.toFixed(1)}%` : "N/A"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">UNCERTAINTY: </span>
            <span className="font-bold text-slate-300">
              {risk ? `±${risk.uncertainty_sd_mins}m` : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal Node-and-Connector Route Graphic */}
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1.1fr_1fr_1.1fr_0.9fr_1.1fr]">
        {/* Node 1: Origin */}
        <div className="rounded-lg border border-slate-800/60 bg-[#090A0F] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-200">
              ({journey.origin_station || "BSB"}) {journey.origin_name || "Varanasi"}
            </span>
            <span className="font-mono text-[11px] text-slate-400">Dep 22:30</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-400">{journey.leg1_train}</div>
        </div>

        {/* Connector 1: Delay Progress + Leg 1 Staleness */}
        <div className="flex flex-col gap-1.5 px-1">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className={d1 >= 30 ? "font-bold text-amber-400" : "text-slate-300"}>
              +{d1}m Late
            </span>
            <span className="text-slate-500">σ1 = {risk ? `${risk.sigma1_mins}m` : "—"}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                d1 >= 40 ? "bg-rose-500" : d1 >= 25 ? "bg-amber-500" : "bg-emerald-500"
              }`}
              style={{ width: `${delayPct}%` }}
            />
          </div>
          <span
            className={`inline-flex w-fit items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${leg1Fresh.cls}`}
          >
            <Clock className="h-2.5 w-2.5" />
            {leg1Fresh.text}
          </span>
        </div>

        {/* Transfer Node: Kanpur Central (CNB) */}
        <div className="rounded-lg border border-slate-700/70 bg-[#090A0F] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-100">
              ({journey.transfer_station || "CNB"}) {journey.transfer_name || "Kanpur"}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              Buffer {totalBuf}m
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
            <span>Sched {formatMinsToClock(schedArr)}</span>
            <span className="font-semibold text-slate-200">Est {formatMinsToClock(estArr)}</span>
          </div>
        </div>

        {/* Connector 2: Transfer Gap */}
        <div className="flex flex-col items-center justify-center gap-1 px-1 text-center">
          <span className="font-mono text-[11px] font-bold text-slate-300">
            {risk ? `${risk.expected_slack_mins}m` : "—"} Usable Window
          </span>
          <div className="h-px w-full border-t border-dashed border-slate-700" />
          <span className="font-mono text-[10px] text-slate-500">
            Platform Transfer ({totalBuf}m)
          </span>
        </div>

        {/* Node 3: Destination */}
        <div className="rounded-lg border border-slate-800/60 bg-[#090A0F] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-200">
              ({journey.destination_station || "NDLS"}) {journey.destination_name || "New Delhi"}
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              Dep {formatMinsToClock(estDep)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="truncate text-xs text-slate-400">{journey.leg2_train}</span>
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${leg2Fresh.cls}`}
            >
              {leg2Fresh.text}
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
