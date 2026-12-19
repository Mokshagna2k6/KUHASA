import React from "react";
import { formatEpochTime } from "../utils/format.js";
import { translate } from "../utils/i18n.js";

export function NotificationList({ alerts, healthMode = "local", lang = "en" }) {
  const dispatchedCount = alerts.filter((a) => a.sns_dispatched).length;
  const awsMode = healthMode === "aws";
  const t = (key, vars) => translate(lang, key, vars);

  return (
    <section className="rail-section p-5 sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA] pb-3">
        <div>
          <div className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            {t("alerts.eyebrow")}
          </div>
          <h2 className="font-display text-base font-semibold text-[#17382D]">
            {t("alerts.title")}
          </h2>
          <p className="text-xs text-[#59665F]">{t("alerts.subtitle")}</p>
        </div>
        <span className="mono text-[10px] text-[#697581]">
          {t("alerts.summary", {
            transitions: alerts.length,
            dispatched: dispatchedCount,
            modeLabel: awsMode ? t("alerts.modeAws") : t("alerts.modeLocal"),
          })}
        </span>
      </div>

      {alerts.length === 0 ? (
        <p className="text-sm text-[#697581]">{t("alerts.empty")}</p>
      ) : (
        <div className="divide-y divide-[#E7E3DA]">
          {alerts.slice(0, 6).map((a, idx) => (
            <div
              key={a.SK || idx}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="mono text-[#697581]">{formatEpochTime(a.evaluated_at)}</span>
                <span className="rounded-sm bg-[#EDE8DE] px-2 py-1 font-mono font-semibold text-[#17382D]">
                  {a.status}
                </span>
                <span className="mono text-[#697581]">
                  {a.risk
                    ? t("alerts.chance", { risk: a.risk.risk_percentage })
                    : t("alerts.missing")}
                </span>
              </div>
              <span
                className={`mono rounded px-2 py-0.5 text-[11px] ${
                  a.sns_dispatched
                    ? "bg-[#26765A]/10 text-[#26765A]"
                    : "bg-[#EDE8DE] text-[#697581]"
                }`}
              >
                {a.sns_dispatched
                  ? awsMode
                    ? t("alerts.dispatched")
                    : t("alerts.logged")
                  : t("alerts.noNew")}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
