import React from "react";
import { Activity, Clock } from "lucide-react";
import { CedarGuardPanel } from "../components/CedarGuardPanel.jsx";
import { FallbackCard } from "../components/FallbackCard.jsx";
import { JourneyHeroCard } from "../components/JourneyHeroCard.jsx";
import { RiskDistributionCurve, TransferTimeline } from "../components/Visualizations.jsx";

export function MonitorView({ data }) {
  const journey = data?.journey || {};
  const ev = data?.evaluation || {};
  const risk = ev.risk;
  const snsLog = data?.sns_log || [];
  const status = ev.status || "UNCERTAIN";

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Hero Connection Intelligence Card */}
      <JourneyHeroCard journey={journey} evaluation={ev} />

      {/* 2. Safety & Intelligence Split Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CedarGuardPanel journey={journey} evaluation={ev} />
        <FallbackCard journey={journey} evaluation={ev} snsLog={snsLog} />
      </div>

      {/* 3. Precision Telemetry Visualizations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800/60 bg-[#11131C] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              Transfer Window &amp; P90 Uncertainty
            </span>
          </div>
          <TransferTimeline journey={journey} risk={risk} />
        </section>

        <section className="rounded-xl border border-slate-800/60 bg-[#11131C] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              Independent-Normal Miss Tail
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {risk ? `P(miss) = ${risk.risk_percentage}%` : "DATA GATE"}
            </span>
          </div>
          <RiskDistributionCurve risk={risk} status={status} />
        </section>
      </div>
    </div>
  );
}
