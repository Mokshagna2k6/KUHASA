import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
  Train,
} from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

const STATUS_THEMES = {
  SAFE: {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
    glow: "shadow-[0_0_32px_rgba(16,185,129,0.22)] border-emerald-500/35",
    aura: "from-emerald-500/10 via-transparent to-transparent",
    icon: CheckCircle2,
  },
  WATCH: {
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/40",
    glow: "shadow-[0_0_32px_rgba(245,158,11,0.22)] border-amber-500/35",
    aura: "from-amber-500/10 via-transparent to-transparent",
    icon: AlertTriangle,
  },
  ALERT: {
    badge: "bg-red-500/15 text-red-400 border-red-500/45",
    glow: "shadow-[0_0_36px_rgba(239,68,68,0.28)] border-red-500/40",
    aura: "from-red-500/12 via-transparent to-transparent",
    icon: ShieldAlert,
  },
  UNCERTAIN: {
    badge: "bg-slate-500/20 text-slate-300 border-slate-500/40",
    glow: "shadow-[0_0_28px_rgba(107,114,128,0.2)] border-slate-600/50",
    aura: "from-slate-500/10 via-transparent to-transparent",
    icon: HelpCircle,
  },
};

function staleBadgeStyle(band) {
  if (band === "FRESH") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/35";
  if (band === "AGING") return "bg-amber-500/15 text-amber-300 border-amber-500/35";
  if (band === "STALE") return "bg-orange-500/15 text-orange-300 border-orange-500/40";
  return "bg-red-500/20 text-red-300 border-red-500/45";
}

export function JourneyHeroCard({ journey, evaluation }) {
  const status = evaluation?.status || "UNCERTAIN";
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const theme = STATUS_THEMES[status] || STATUS_THEMES.UNCERTAIN;
  const Icon = theme.icon;

  const schedArr = journey.leg1_arr_min ?? 190;
  const schedDep = journey.leg2_dep_min ?? 235;
  const d1 = journey.leg1_delay_mean ?? 0;
  const d2 = journey.leg2_delay_mean ?? 0;
  const estArr = schedArr + d1;
  const estDep = schedDep + d2;
  const totalBuf = (journey.min_transfer_mins ?? 12) + (journey.passenger_buffer_mins || 0);

  return (
    <motion.section
      key={status + String(risk?.risk_percentage) + String(dq?.max_leg_stale_mins)}
      initial={{ opacity: 0.85, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`glass-card relative overflow-hidden p-5 sm:p-6 transition-all ${theme.glow}`}
    >
      {/* Ambient fog aura */}
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.aura}`} />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top 3-Second Verdict Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-lg font-extrabold tracking-tight ${theme.badge} ${
                status === "ALERT" ? "animate-pulse" : ""
              }`}
            >
              <Icon className="h-5 w-5" />
              {status}
            </span>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs sm:text-sm">
              <div>
                <span className="text-slate-400">P(MISS): </span>
                <span className="font-bold text-slate-100">
                  {risk ? `${risk.risk_percentage.toFixed(1)}%` : "N/A"}
                </span>
              </div>
              <span className="text-slate-700">|</span>
              <div>
                <span className="text-slate-400">EXPECTED SLACK: </span>
                <span
                  className={`font-bold ${
                    risk && risk.expected_slack_mins < 0 ? "text-red-400" : "text-slate-100"
                  }`}
                >
                  {risk ? `${risk.expected_slack_mins} MIN` : "—"}
                </span>
              </div>
              <span className="text-slate-700">|</span>
              <div>
                <span className="text-slate-400">STALE: </span>
                <span className="font-bold text-slate-100">
                  {dq.max_leg_stale_mins != null ? `${dq.max_leg_stale_mins} MIN` : "NULL"}
                </span>
              </div>
            </div>
          </div>

          {/* Staleness Flag */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${staleBadgeStyle(
                dq.leg1_band || "MISSING"
              )}`}
            >
              <Clock className="h-3 w-3" />
              LEG 1: {dq.leg1_band || "MISSING"}{" "}
              {dq.leg1_age_mins != null ? `(${dq.leg1_age_mins}m)` : "(NULL)"}
            </span>
          </div>
        </div>

        {/* Dual-Leg Connection Nodes */}
        <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-800/80 bg-[#070A11]/80 p-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {/* Origin */}
          <div>
            <div className="flex items-center gap-2">
              <span className="station-code">{journey.origin_station || "BSB"}</span>
              <span className="text-sm font-bold text-slate-100">
                {journey.origin_name || "Varanasi"}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-slate-400">
              {journey.leg1_train}
            </div>
          </div>

          {/* Leg 1 Arrow */}
          <div className="flex items-center gap-2 font-mono text-xs text-sky-400">
            <span className="hidden h-px w-8 bg-slate-700 md:inline-block" />
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-semibold">
              +{d1}m delay
            </span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
          </div>

          {/* Transfer Station */}
          <div className="rounded-lg border border-slate-800 bg-[#0E131F] px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="station-code">{journey.transfer_station || "CNB"}</span>
                <span className="text-sm font-bold text-slate-100">
                  {journey.transfer_name || "Kanpur Central"}
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-amber-300">
                {totalBuf}m buffer
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-slate-400">
              <span>
                Arr: {formatMinsToClock(estArr)} (Sched {formatMinsToClock(schedArr)})
              </span>
              <span>Platform 4</span>
            </div>
          </div>

          {/* Leg 2 Arrow */}
          <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
            <span className="hidden h-px w-8 bg-slate-700 md:inline-block" />
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-semibold">
              +{d2}m delay
            </span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
          </div>

          {/* Destination */}
          <div className="md:text-right">
            <div className="flex items-center gap-2 md:justify-end">
              <span className="station-code">{journey.destination_station || "NDLS"}</span>
              <span className="text-sm font-bold text-slate-100">
                {journey.destination_name || "New Delhi"}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-400 md:justify-end">
              <Train className="h-3.5 w-3.5 text-slate-500" />
              <span>
                Dep: {formatMinsToClock(estDep)} (Sched {formatMinsToClock(schedDep)})
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
