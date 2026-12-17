import React from "react";
import { Activity, Bot, Clock } from "lucide-react";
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
      {/* A. 3-Second Hero Verdict Card */}
      <JourneyHeroCard journey={journey} evaluation={ev} />

      {/* B. Cedar Policy Security Strip (with Naive AI Strikethrough) */}
      <CedarGuardPanel journey={journey} evaluation={ev} />

      {/* C. Bedrock Nova Lite Explainer + Grounded Timetable Fallback */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="glass-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                <Bot className="h-4 w-4 text-sky-400" />
                Bedrock Nova Lite Explainer
              </span>
              <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                EXPLAINS ONLY • NEVER DECIDES
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-100">{ev.explanation}</p>
          </div>
          <div className="mt-3 font-mono text-[11px] text-slate-500">
            Uncertainty SD (Δσ): {risk ? `${risk.uncertainty_sd_mins}m` : "—"} • Model:{" "}
            {ev.model_version || "mvp-2"}
          </div>
        </section>

        <FallbackCard journey={journey} evaluation={ev} snsLog={snsLog} />
      </div>

      {/* D. Visual Telemetry: Transfer Timeline & Miss-Tail Bell Curve */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="glass-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              Transfer Window &amp; P90 Uncertainty
            </span>
          </div>
          <TransferTimeline journey={journey} risk={risk} />
        </section>

        <section className="glass-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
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
