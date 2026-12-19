import React, { useState } from "react";
import { ChevronDown, ChevronUp, Play } from "lucide-react";

const FIXTURES = [
  {
    key: "safe",
    title: "SAFE",
    summary: "D1 +10m, D2 0m, 2m fresh update",
  },
  {
    key: "watch",
    title: "WATCH",
    summary: "D1 +30m, D2 0m, 2m fresh update",
  },
  {
    key: "high_risk",
    title: "HIGH RISK",
    summary: "D1 +32m, D2 0m, fresh — risk crosses 45%",
  },
  {
    key: "patchy",
    title: "PATCHY",
    summary: "D1 +30m, 45m stale update (stale-data rule)",
  },
  {
    key: "missed",
    title: "MISSED",
    summary: "D1 +50m, severe incoming delay",
  },
  {
    key: "onward_delay",
    title: "ONWARD DELAY",
    summary: "D1 +30m, D2 +25m (restores transfer)",
  },
  {
    key: "uncertain",
    title: "UNCERTAIN",
    summary: "75m expired update (>60m gate)",
  },
];

export function ScenarioStudio({
  data,
  activeFixture,
  onSelectFixture,
  onRunSweep,
  sweepState,
  busy,
  healthMode = "local",
}) {
  const [jsonOpen, setJsonOpen] = useState(false);
  const ev = data?.evaluation || {};
  const dq = ev.data_quality || {};
  const risk = ev.risk;
  const cedar = ev.cedar;

  const trace = [
    {
      step: "1. Train data received",
      detail: `D1 +${data?.journey?.leg1_delay_mean ?? 0}m, D2 +${
        data?.journey?.leg2_delay_mean ?? 0
      }m, max age ${dq.max_leg_stale_mins ?? "—"}m`,
    },
    {
      step: "2. Risk engine executed",
      detail: risk
        ? `Miss risk ${risk.risk_percentage}% • Expected slack ${risk.expected_slack_mins}m • Δσ ${risk.uncertainty_sd_mins}m`
        : `Halted by data-quality gate (${(dq.reasons || []).join(", ")})`,
    },
    {
      step: "3. Cedar policy evaluated",
      detail: cedar
        ? `${cedar.allowed ? "ALLOWED" : "DENIED"} ${
            cedar.reasons?.length ? `(${cedar.reasons.join(", ")})` : ""
          }`
        : "Bypassed (data-quality gate)",
    },
    {
      step: "4. Alternative timetable checked",
      detail: ev.fallback
        ? `Selected: ${ev.fallback.label}`
        : ev.status === "ALERT"
        ? "No eligible fallback after P90 arrival"
        : "Not required for current status",
    },
    {
      step: "5. SNS notification processed",
      detail: ev.sns_dispatched
        ? healthMode === "aws"
          ? "Dispatched to SNS on this status transition"
          : "Recorded in local SNS stub (not delivered; AWS mode publishes to SNS)"
        : "No dispatch (not alert/uncertain or deduplicated)",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header + Run Sweep */}
      <section className="rail-section p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E3DA] pb-5">
          <div>
            <div className="mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">SCENARIO CONTROL · /DEMO</div>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#17382D]">
              Scenario Studio
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#59665F]">
              Change the conditions and watch the route, connection advice, and safety checks update from the backend result.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={onRunSweep}
              disabled={busy || sweepState.status === "loading"}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-[#17382D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#285344] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {sweepState.status === "loading" ? "Running Sweep…" : "Run Sweep"}
            </button>
            {sweepState.message && (
              <span
                className={`mono text-[11px] ${
                  sweepState.status === "error" ? "text-[#B84038]" : "text-[#26765A]"
                }`}
              >
                {sweepState.message}
              </span>
            )}
          </div>
        </div>

        {/* 7 Fixtures Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIXTURES.map((f) => {
            const active = activeFixture === f.key;
            return (
              <button
                key={f.key}
                onClick={() => onSelectFixture(f.key)}
                disabled={busy}
                className={`min-h-[56px] rounded-lg border p-4 text-left transition-colors ${
                  active
                    ? "border-[#17382D] bg-[#17382D] text-white"
                    : "border-[#D8D1C4] bg-[#F8F6F0] hover:border-[#C65D3A]"
                }`}
              >
                <div className={`mono text-xs font-semibold ${active ? "text-[#F1B98F]" : "text-[#17382D]"}`}>{f.title}</div>
                <div className={`mt-1 text-xs ${active ? "text-[#D6E0D8]" : "text-[#697581]"}`}>{f.summary}</div>
              </button>
            );
          })}
        </div>

        {sweepState.results && (
          <div className="mt-6 border-t border-[#E7E3DA] pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
                  ENGINE SELF-CHECK
                </div>
                <div className="text-xs text-[#59665F]">
                  All 7 blueprint fixtures run against the deterministic risk engine and Cedar
                  policy (does not change the current journey).
                </div>
              </div>
              <span
                className={`mono rounded px-2 py-0.5 text-[11px] font-semibold ${
                  sweepState.allPassed
                    ? "bg-[#26765A]/10 text-[#26765A]"
                    : "bg-[#B84038]/10 text-[#B84038]"
                }`}
              >
                {sweepState.message}
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#E7E3DA]">
              <table className="w-full min-w-[620px] border-collapse text-left text-[11px]">
                <thead className="bg-[#F3EBDD] text-[#202C39]">
                  <tr className="mono text-[10px] uppercase tracking-wide">
                    <th className="px-3 py-2">Fixture</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Miss risk</th>
                    <th className="px-3 py-2">Cedar reasons</th>
                    <th className="px-3 py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {sweepState.results.map((r) => (
                    <tr key={r.fixture} className="border-t border-[#E7E3DA] bg-white">
                      <td className="mono px-3 py-2 font-medium text-[#202C39]">{r.fixture}</td>
                      <td className="px-3 py-2 text-[#202C39]">{r.status}</td>
                      <td className="mono px-3 py-2 text-[#202C39]">
                        {r.risk_percentage != null ? `${r.risk_percentage}%` : "—"}
                      </td>
                      <td className="mono px-3 py-2 text-[#59665F]">
                        {r.cedar_reasons?.length ? r.cedar_reasons.join(", ") : "none"}
                      </td>
                      <td
                        className={`mono px-3 py-2 font-semibold ${
                          r.passed ? "text-[#26765A]" : "text-[#B84038]"
                        }`}
                      >
                        {r.passed ? "PASS" : "FAIL"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Decision Trace + Technical JSON Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rail-section p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#202C39]">
            Decision execution trace
          </h2>
          <ol className="mt-4 space-y-3">
            {trace.map((t) => (
              <li key={t.step} className="editorial-inset p-3">
                <div className="text-xs font-semibold text-[#202C39]">{t.step}</div>
                <div className="mono mt-1 text-[11px] text-[#697581]">{t.detail}</div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rail-section p-5 sm:p-6">
          <button
            onClick={() => setJsonOpen(!jsonOpen)}
            className="flex min-h-[48px] w-full items-center justify-between text-left"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[#202C39]">
                Technical JSON inspector
              </h2>
              <p className="text-xs text-[#697581]">
                Raw backend evaluation, Cedar verdict, and SNS payload
              </p>
            </div>
            {jsonOpen ? (
              <ChevronUp className="h-4 w-4 text-[#697581]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#697581]" />
            )}
          </button>

          {jsonOpen && (
            <pre className="mono mt-4 max-h-[380px] overflow-auto rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] p-4 text-[11px] leading-relaxed text-[#202C39]">
              {JSON.stringify(data?.evaluation, null, 2)}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
