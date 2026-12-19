import React from "react";
import { formatMinsToClock } from "../utils/format.js";
import { translate } from "../utils/i18n.js";
import { trainName } from "../utils/trainNames.js";

function bandForAge(age) {
  if (age == null || age < 0) return "MISSING";
  if (age <= 15) return "FRESH";
  if (age <= 30) return "AGING";
  if (age <= 60) return "STALE";
  return "EXPIRED";
}

function bandWidthPct(age) {
  if (age == null) return 100;
  return Math.min(100, Math.max(8, Math.round((age / 60) * 100)));
}

function bandColor(band) {
  if (band === "FRESH") return "bg-[#26765A]";
  if (band === "AGING") return "bg-[#D59A35]";
  if (band === "STALE") return "bg-[#C65D3A]";
  return "bg-[#B84038]";
}

export function RiskEvidence({ journey, evaluation, lang = "en", now }) {
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const d1 = journey?.leg1_delay_mean ?? 0;
  const hasSchedArr =
    journey?.leg1_arr_min !== null &&
    journey?.leg1_arr_min !== undefined &&
    Number.isFinite(Number(journey.leg1_arr_min));
  const t = (key, vars) => translate(lang, key, vars);

  // Client-side freshness clock: ages grow in real time between backend polls.
  const nowSec = (now ?? Date.now()) / 1000;
  const elapsedMins = Math.max(0, (nowSec - (evaluation?.evaluated_at ?? nowSec)) / 60);

  function currentLeg(baseAge) {
    if (baseAge == null) return { age: null, band: "MISSING" };
    const age = Math.round((baseAge + elapsedMins) * 10) / 10;
    return { age, band: bandForAge(age) };
  }

  const leg1 = currentLeg(dq.leg1_age_mins);
  const leg2 = currentLeg(dq.leg2_age_mins);
  const expiresIn = (age) => Math.max(0, Math.ceil(60 - age));
  const hasCorrelation =
    risk &&
    typeof risk.delay_correlation === "number" &&
    Math.abs(risk.delay_correlation) > 0.001 &&
    risk.independent_risk_percentage !== risk.risk_percentage;

  return (
    <section className="rail-section p-5 sm:p-7">
      <div className="mb-6 border-b border-[#E7E3DA] pb-4">
        <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
          {t("evidence.eyebrow")}
        </div>
        <h2 className="font-display text-lg font-semibold text-[#17382D]">
          {t("evidence.title")}
        </h2>
        <p className="mt-1 text-sm text-[#59665F]">
          {t("evidence.subtitle", { station: journey?.transfer_name || "Kanpur Central" })}
        </p>
      </div>

      {/* Three Evidence Elements */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="border-l-2 border-[#C65D3A] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">
            {t("evidence.delayLabel")}
          </div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">+{d1} min</div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            {hasSchedArr
              ? t("evidence.delayDesc", {
                  train: trainName(journey?.leg1_train, lang),
                  time: formatMinsToClock(journey.leg1_arr_min),
                })
              : t("evidence.delayDescNoTime", { train: trainName(journey?.leg1_train, lang) })}
          </p>
        </div>

        <div className="border-l-2 border-[#D59A35] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">
            {t("evidence.ageLabel")}
          </div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">
            {leg1.age != null ? `${leg1.age} min` : "—"}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            {t("evidence.ageStatus", {
              band: translate(lang, `evidence.band.${leg1.band}`),
            })}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#697581]">
            {t("evidence.ageRule")}
          </p>
        </div>

        <div className="border-l-2 border-[#697581] bg-[#F8F6F0] p-4">
          <div className="text-xs font-medium text-[#697581]">
            {t("evidence.uncertaintyLabel")}
          </div>
          <div className="mono mt-2 text-2xl font-semibold text-[#202C39]">
            {risk ? `±${risk.uncertainty_sd_mins} min` : "—"}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#697581]">
            {risk ? t("evidence.uncertaintyDesc") : t("evidence.uncertaintyBlocked")}
          </p>
          {hasCorrelation && (
            <p className="mt-1 text-xs leading-relaxed text-[#697581]">
              {t("evidence.chartCorrelation", {
                corr: risk.delay_correlation,
                ind: risk.independent_risk_percentage,
              })}
            </p>
          )}
        </div>
      </div>

      {/* Data-Freshness Visualization with live countdown */}
      <div className="mt-6 border-t border-[#E7E3DA] pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#17382D]">
            {t("evidence.freshness")}
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#697581]">
            <span>{t("evidence.legend.recent")}</span>
            <span>{t("evidence.legend.aging")}</span>
            <span>{t("evidence.legend.stale")}</span>
            <span>{t("evidence.legend.expired")}</span>
          </div>
        </div>

        <div className="space-y-3">
          {[
            { label: t("evidence.leg1"), ...leg1 },
            { label: t("evidence.leg2"), ...leg2 },
          ].map((leg) => (
            <div
              key={leg.label}
              className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[150px_1fr_190px]"
            >
              <span className="text-xs font-medium text-[#202C39]">{leg.label}</span>
              <div
                role="progressbar"
                aria-label={`${leg.label} freshness`}
                aria-valuemin={0}
                aria-valuemax={60}
                aria-valuenow={Math.min(60, Math.round(leg.age ?? 60))}
                className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#E7E3DA]"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${bandColor(leg.band)}`}
                  style={{ width: `${bandWidthPct(leg.age)}%` }}
                />
              </div>
              <span className="mono text-right text-xs text-[#697581]">
                {leg.age != null ? `${leg.age}m` : "NULL"} (
                {translate(lang, `evidence.band.${leg.band}`)}) ·{" "}
                {leg.age == null || leg.age > 60
                  ? t("evidence.expired")
                  : t("evidence.expiresIn", { mins: expiresIn(leg.age) })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
