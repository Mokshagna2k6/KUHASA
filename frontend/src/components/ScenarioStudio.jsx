import React, { useState } from "react";
import { ChevronDown, ChevronUp, Play } from "lucide-react";
import { translate } from "../utils/i18n.js";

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
  lang = "en",
}) {
  const [traceOpen, setTraceOpen] = useState(false);
  const ev = data?.evaluation || {};
  const dq = ev.data_quality || {};
  const risk = ev.risk;
  const cedar = ev.cedar;
  const t = (key, vars) => translate(lang, key, vars);

  const trace = [
    {
      step: t("trace.received"),
      detail: t("trace.receivedDetail", {
        d1: data?.journey?.leg1_delay_mean ?? 0,
        d2: data?.journey?.leg2_delay_mean ?? 0,
        maxAge: dq.max_leg_stale_mins ?? "—",
      }),
    },
    {
      step: t("trace.risk"),
      detail: risk
        ? t("trace.riskDetail", {
            risk: risk.risk_percentage,
            slack: risk.expected_slack_mins,
            sigma: risk.uncertainty_sd_mins,
          })
        : t("trace.riskHalted", { reasons: (dq.reasons || []).join(", ") }),
    },
    {
      step: t("trace.cedar"),
      detail: cedar
        ? cedar.allowed
          ? t("trace.cedarAllowed")
          : cedar.reasons?.length
          ? t("trace.cedarDenied", { reasons: cedar.reasons.join(", ") })
          : t("trace.cedarDeniedPlain")
        : t("trace.cedarBypassed"),
    },
    {
      step: t("trace.fallback"),
      detail: ev.fallback
        ? t("trace.fallbackSelected", { label: ev.fallback.label })
        : ev.status === "ALERT"
        ? t("trace.fallbackNone")
        : t("trace.fallbackNotRequired"),
    },
    {
      step: t("trace.sns"),
      detail: ev.sns_dispatched
        ? healthMode === "aws"
          ? t("trace.snsAws")
          : t("trace.snsLocal")
        : t("trace.snsNone"),
    },
  ];

  return (
    <section className="rail-section p-5 sm:p-7" aria-labelledby="studio-title">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E3DA] pb-5">
        <div>
          <div className="mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            {t("studio.eyebrow")}
          </div>
          <h2 id="studio-title" className="font-display mt-1 text-xl font-semibold text-[#17382D] sm:text-2xl">
            {t("studio.title")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#59665F]">
            {t("studio.subtitle")}
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onRunSweep}
            disabled={busy || sweepState.status === "loading"}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-[#17382D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#285344] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {sweepState.status === "loading"
              ? t("studio.runningSweep")
              : t("studio.runSweep")}
          </button>
          {sweepState.message && (
            <span
              role="status"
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
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FIXTURES.map((f) => {
          const active = activeFixture === f.key;
          return (
            <button
              type="button"
              key={f.key}
              onClick={() => onSelectFixture(f.key)}
              disabled={busy}
              aria-pressed={active}
              className={`min-h-[56px] rounded-lg border p-3.5 text-left transition-colors ${
                active
                  ? "border-[#17382D] bg-[#17382D] text-white"
                  : "border-[#D8D1C4] bg-[#F8F6F0] hover:border-[#C65D3A]"
              }`}
            >
              <div className={`mono text-xs font-semibold ${active ? "text-[#F1B98F]" : "text-[#17382D]"}`}>
                {f.title}
              </div>
              <div className={`mt-1 text-xs ${active ? "text-[#D6E0D8]" : "text-[#697581]"}`}>
                {f.summary}
              </div>
            </button>
          );
        })}
      </div>

      {sweepState.results && (
        <div className="mt-5 border-t border-[#E7E3DA] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
                {t("studio.sweepTitle")}
              </div>
              <div className="text-xs text-[#59665F]">{t("studio.sweepCaption")}</div>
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
              <caption className="sr-only">
                {t("studio.sweepTitle")}: {t("studio.sweepCaption")}
              </caption>
              <thead className="bg-[#F3EBDD] text-[#202C39]">
                <tr className="mono text-[10px] uppercase tracking-wide">
                  <th scope="col" className="px-3 py-2">{t("studio.colFixture")}</th>
                  <th scope="col" className="px-3 py-2">{t("studio.colStatus")}</th>
                  <th scope="col" className="px-3 py-2">{t("studio.colRisk")}</th>
                  <th scope="col" className="px-3 py-2">{t("studio.colReasons")}</th>
                  <th scope="col" className="px-3 py-2">{t("studio.colResult")}</th>
                </tr>
              </thead>
              <tbody>
                {sweepState.results.map((r) => (
                  <tr key={r.fixture} className="border-t border-[#E7E3DA] bg-white">
                    <th scope="row" className="mono px-3 py-2 text-left font-medium text-[#202C39]">
                      {r.fixture}
                    </th>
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

      {/* Technical trace & raw JSON stay collapsed: the passenger verdict above is the primary view */}
      <div className="mt-5 border-t border-[#E7E3DA] pt-4">
        <button
          type="button"
          onClick={() => setTraceOpen(!traceOpen)}
          aria-expanded={traceOpen}
          aria-controls="studio-technical"
          className="flex min-h-[48px] w-full items-center justify-between gap-4 rounded-md text-left"
        >
          <div>
            <span className="text-sm font-semibold text-[#202C39]">
              {traceOpen ? t("studio.traceHide") : t("studio.traceToggle")}
            </span>
            <span className="mt-0.5 block text-xs text-[#59665F]">{t("studio.traceHint")}</span>
          </div>
          {traceOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-[#697581]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-[#697581]" aria-hidden="true" />
          )}
        </button>

        {traceOpen && (
          <div id="studio-technical" className="mt-4 space-y-4">
            <div className="editorial-inset p-4">
              <div className="mono text-[10px] font-bold tracking-[0.14em] text-[#9C4E36]">
                {t("studio.invariantsTitle")}
              </div>
              <ul className="mt-2 grid grid-cols-1 gap-2 text-xs text-[#202C39] sm:grid-cols-3">
                <li className="rounded border border-[#E7E3DA] bg-white px-3 py-2">{t("studio.inv1")}</li>
                <li className="rounded border border-[#E7E3DA] bg-white px-3 py-2">{t("studio.inv2")}</li>
                <li className="rounded border border-[#E7E3DA] bg-white px-3 py-2">{t("studio.inv3")}</li>
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="editorial-inset p-4">
                <h3 className="font-display text-base font-semibold text-[#202C39]">
                  {t("trace.title")}
                </h3>
                <ol className="mt-3 space-y-3">
                  {trace.map((item) => (
                    <li key={item.step} className="rounded border border-[#E7E3DA] bg-white p-3">
                      <div className="text-xs font-semibold text-[#202C39]">{item.step}</div>
                      <div className="mono mt-1 text-[11px] text-[#697581]">{item.detail}</div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="editorial-inset p-4">
                <h3 className="font-display text-base font-semibold text-[#202C39]">
                  Technical JSON inspector
                </h3>
                <p className="text-xs text-[#697581]">
                  Raw backend evaluation, Cedar verdict, and SNS payload
                </p>
                <pre className="mono mt-3 max-h-[320px] overflow-auto rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] p-3 text-[11px] leading-relaxed text-[#202C39]">
                  {JSON.stringify(data?.evaluation, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
