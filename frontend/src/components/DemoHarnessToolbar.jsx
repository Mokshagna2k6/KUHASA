import React from "react";
import { Zap } from "lucide-react";

const DECK_FIXTURES = [
  { key: "safe", label: "SAFE", dot: "bg-emerald-400", hint: "2.8%" },
  { key: "watch", label: "WATCH", dot: "bg-amber-400", hint: "40.1%" },
  { key: "high_risk", label: "HIGH_RISK", dot: "bg-orange-400", hint: "46.7%" },
  { key: "patchy", label: "PATCHY", dot: "bg-yellow-400", hint: "45m" },
  { key: "missed", label: "MISSED", dot: "bg-rose-500", hint: "89.6%" },
  { key: "onward_delay", label: "ONWARD", dot: "bg-sky-400", hint: "1.0%" },
  { key: "uncertain", label: "UNCERTAIN", dot: "bg-slate-400", hint: "75m" },
];

export function DemoHarnessToolbar({ activeFixture, onFixture, onSweep, busy }) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/60 bg-[#090A0F]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span>Scenario Deck</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DECK_FIXTURES.map((f) => {
            const active = activeFixture === f.key;
            return (
              <button
                key={f.key}
                onClick={() => onFixture(f.key)}
                disabled={busy}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  active
                    ? "border-sky-500/50 bg-sky-500/10 text-sky-300"
                    : "border-slate-800/80 bg-[#11131C] text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${f.dot}`} />
                <span>{f.label}</span>
                <span className="hidden text-[10px] font-normal text-slate-500 sm:inline">
                  {f.hint}
                </span>
              </button>
            );
          })}

          <button
            onClick={onSweep}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/25"
          >
            <Zap className="h-3.5 w-3.5 text-amber-300" />
            <span>RUN SWEEP</span>
          </button>
        </div>
      </div>
    </div>
  );
}
