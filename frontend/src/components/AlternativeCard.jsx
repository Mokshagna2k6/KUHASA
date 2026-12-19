import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";
import { translate } from "../utils/i18n.js";
import { trainName } from "../utils/trainNames.js";

export function AlternativeCard({ journey, evaluation, lang = "en" }) {
  const [expanded, setExpanded] = useState(false);
  const status = evaluation?.status || "UNCERTAIN";
  const fallback = evaluation?.fallback;
  const totalBuf = (journey?.min_transfer_mins ?? 12) + (journey?.passenger_buffer_mins || 0);
  const hubCode = journey?.transfer_station || "CNB";
  const hubName = journey?.transfer_name || "Kanpur Central";
  const t = (key, vars) => translate(lang, key, vars);

  return (
    <section id="alternative-plan" className="rail-section scroll-mt-24 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7E3DA] pb-4">
        <div>
          <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            {t("alt.eyebrow")}
          </div>
          <h2 className="font-display text-lg font-semibold text-[#17382D]">
            {t("alt.title")}
          </h2>
          <p className="mt-0.5 text-sm text-[#59665F]">
            {t("alt.subtitle", { station: hubName })}
          </p>
        </div>

        <span className="mono rounded-sm border border-[#D8D1C4] bg-[#F3EBDD] px-2.5 py-1 text-[10px] font-semibold text-[#79513D]">
          {t("alt.simulated")}
        </span>
      </div>

      {status === "ALERT" && fallback ? (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-semibold text-[#202C39]">
                {fallback.label}
              </div>
              <div className="mono mt-1 text-xs text-[#697581]">
                {t("alt.departs", {
                  station: hubName,
                  code: hubCode,
                  time: formatMinsToClock(fallback.dep_min),
                  dest: journey?.destination_name || "New Delhi",
                  destCode: journey?.destination_station || "NDLS",
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-[#17382D] bg-white px-4 py-2 text-xs font-semibold text-[#17382D] transition-colors hover:bg-[#F3EBDD]"
            >
              <span>{expanded ? t("alt.hideDetails") : t("alt.viewDetails")}</span>
              {expanded ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>

          {expanded && (
            <div className="editorial-inset mt-4 grid grid-cols-1 gap-4 p-4 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[#697581]">{t("alt.mode")}</div>
                <div className="mono mt-1 font-medium text-[#202C39]">
                  {t("alt.modeValue", {
                    mode: String(fallback.mode || "").toUpperCase(),
                    hub: hubCode,
                  })}
                </div>
              </div>
              <div>
                <div className="text-[#697581]">{t("alt.gate")}</div>
                <div className="mono mt-1 font-medium text-[#202C39]">
                  {t("alt.gateValue", {
                    time: formatMinsToClock(fallback.required_earliest_dep_min),
                    buf: totalBuf,
                  })}
                </div>
              </div>
              <div>
                <div className="text-[#697581]">{t("alt.verification")}</div>
                <div className="mt-1 font-medium text-[#202C39]">
                  {t("alt.verificationValue")}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : status === "ALERT" ? (
        <p className="mt-5 text-sm text-[#B84038]">
          {t("alt.noFallback", { station: hubName })}
        </p>
      ) : status === "UNCERTAIN" ? (
        <p className="mt-5 text-sm text-[#697581]">{t("alt.withheld")}</p>
      ) : (
        <p className="mt-5 text-sm text-[#26765A]">
          {t("alt.viable", { train: trainName(journey?.leg2_train, lang) })}
        </p>
      )}
    </section>
  );
}
