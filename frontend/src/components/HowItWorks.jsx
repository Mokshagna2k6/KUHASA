import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { translate } from "../utils/i18n.js";
import { RiskDistribution } from "./RiskDistribution.jsx";

const CEDAR_CONDITIONS = {
  "negative-expected-slack": "context.expected_slack_mins < 0",
  "high-miss-probability": "context.risk_percentage >= 45",
  "stale-data-moderate-risk":
    "context.max_leg_stale_mins > 30 && context.risk_percentage > 40",
};

export function HowItWorks({ evaluation, defaultOpen = false, lang = "en" }) {
  const [open, setOpen] = useState(defaultOpen);
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const cedar = evaluation?.cedar;
  const status = evaluation?.status || "UNCERTAIN";
  const usedBedrock = evaluation?.explanation_source === "bedrock";
  const t = (key, vars) => translate(lang, key, vars);

  return (
    <section id="how-it-works" className="rail-section overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F6F4EF]/60 sm:px-8"
        aria-expanded={open}
        aria-controls="how-it-works-panel"
      >
        <div>
          <div className="mb-1 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            {t("how.technicalNotes")}
          </div>
          <h2 className="font-display text-lg font-semibold text-[#17382D]">
            {t("how.title")}
          </h2>
          <p className="mt-0.5 text-xs text-[#59665F]">{t("how.subtitle")}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#697581]">
          {open ? t("how.collapse") : t("how.expand")}
          {open ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="how-it-works-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#E7E3DA]"
          >
            <div className="space-y-8 p-6 sm:p-8">
              {/* 0. Decision Pipeline Strip */}
              <div>
                <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#697581]">
                  {t("how.pipelineTitle")}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {[
                    { title: t("how.pipe1"), sub: t("how.pipe1Sub") },
                    { title: t("how.pipe2"), sub: t("how.pipe2Sub") },
                    { title: t("how.pipe3"), sub: t("how.pipe3Sub") },
                    { title: t("how.pipe4"), sub: t("how.pipe4Sub") },
                    { title: t("how.pipe5"), sub: t("how.pipe5Sub") },
                  ].map((step, idx, arr) => (
                    <div
                      key={step.title}
                      className="editorial-inset relative flex flex-col justify-between p-3"
                    >
                      <div className="mono text-xs font-semibold text-[#202C39]">{step.title}</div>
                      <div className="mt-1 text-[11px] leading-snug text-[#697581]">{step.sub}</div>
                      {idx < arr.length - 1 && (
                        <ArrowRight
                          className="absolute -right-2.5 top-1/2 hidden h-3.5 w-3.5 -translate-y-1/2 text-[#C65D3A] sm:block"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 1. Risk Intelligence */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#202C39]">
                    {t("how.part1")}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#697581]">
                    {t("how.part1Body", { base: 8.0, slope: 0.25 })}
                  </p>
                  {risk && (
                    <div className="mono mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div className="editorial-inset p-3">
                        <div className="text-[#697581]">{t("how.slack")}</div>
                        <div className="mt-0.5 font-medium text-[#202C39]">
                          {risk.slack_mins} min
                        </div>
                      </div>
                      <div className="editorial-inset p-3">
                        <div className="text-[#697581]">{t("how.miss")}</div>
                        <div className="mt-0.5 font-medium text-[#202C39]">
                          {risk.risk_percentage}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="editorial-inset p-4 text-[#202C39]">
                  <RiskDistribution risk={risk} status={status} lang={lang} />
                </div>
              </div>

              {/* 2. Cedar Policy & Bedrock Split */}
              <div className="grid grid-cols-1 gap-6 border-t border-[#E7E3DA] pt-6 lg:grid-cols-2">
                {/* Cedar Policy Inspection */}
                <div className="editorial-inset p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#202C39]">
                      {t("how.part2")}
                    </h3>
                    <span
                      className={`mono rounded px-2 py-0.5 text-xs font-medium ${
                        !dq.usable
                          ? "bg-[#697581]/15 text-[#202C39]"
                          : cedar?.allowed
                          ? "bg-[#26765A]/15 text-[#26765A]"
                          : "bg-[#B84038]/15 text-[#B84038]"
                      }`}
                    >
                      {!dq.usable
                        ? t("how.gateData")
                        : cedar?.allowed
                        ? "ALLOWED"
                        : "DENIED"}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#697581]">
                    {t("how.part2Body")}
                  </p>

                  <div className="mt-4 space-y-2">
                    {!dq.usable ? (
                      <div className="rounded border border-[#E7E3DA] bg-white p-3 text-xs text-[#202C39]">
                        {t("how.gateReason", { reasons: (dq.reasons || []).join(", ") })}
                      </div>
                    ) : cedar?.reasons?.length ? (
                      cedar.reasons.map((r) => (
                        <div
                          key={r}
                          className="rounded border border-[#B84038]/25 bg-white p-3 text-xs"
                        >
                          <div className="mono font-medium text-[#B84038]">{r}</div>
                          <div className="mono mt-1 text-[11px] text-[#697581]">
                            {CEDAR_CONDITIONS[r] || t("how.gateRule")}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded border border-[#26765A]/25 bg-white p-3 text-xs text-[#26765A]">
                        {t("how.allClear")}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bedrock Explanation */}
                <div className="editorial-inset p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#202C39]">
                      {t("how.part3")}
                    </h3>
                    <span
                      className={`mono rounded border px-2 py-0.5 text-[11px] ${
                        usedBedrock
                          ? "border-[#C65D3A]/35 bg-[#C65D3A]/10 text-[#9C4E36]"
                          : "border-[#E7E3DA] bg-white text-[#697581]"
                      }`}
                    >
                      {usedBedrock ? t("how.badgeBedrock") : t("how.badgeTemplate")}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#697581]">
                    {t("how.part3Body")}
                  </p>

                  <blockquote className="mt-4 rounded border border-[#E7E3DA] bg-white p-4 text-sm leading-relaxed text-[#202C39]">
                    {evaluation?.explanation}
                  </blockquote>

                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#697581]">
                    {t("how.postCheck")}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
