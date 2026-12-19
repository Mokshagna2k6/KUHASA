import { translate } from "./i18n.js";

function fmtRisk(risk) {
  return risk?.risk_percentage != null ? Number(risk.risk_percentage).toFixed(1) : "—";
}

/**
 * Deterministic, rule-based "why" text derived only from backend facts.
 * This is intentionally not the LLM explanation: the safety reason stays
 * available even when Bedrock produced the narrative or fell back to template.
 */
export function verdictReason(lang, evaluation) {
  const status = evaluation?.status || "UNCERTAIN";
  const risk = evaluation?.risk;
  const dq = evaluation?.data_quality || {};
  const reasons = evaluation?.cedar?.reasons || [];
  const riskText = fmtRisk(risk);

  if (status === "UNCERTAIN") {
    return translate(lang, "reason.uncertain");
  }
  if (status === "ALERT") {
    const clauses = [];
    if (reasons.includes("negative-expected-slack")) {
      clauses.push(
        translate(lang, "reason.negativeSlack", {
          slack: risk?.expected_slack_mins ?? "—",
        })
      );
    }
    if (reasons.includes("high-miss-probability")) {
      clauses.push(translate(lang, "reason.highRisk", { risk: riskText }));
    }
    if (reasons.includes("stale-data-moderate-risk")) {
      clauses.push(
        translate(lang, "reason.stale", {
          age: dq?.max_leg_stale_mins ?? "—",
        })
      );
    }
    if (clauses.length === 0) return translate(lang, "reason.alertGeneric");
    return translate(lang, "reason.alertLead", { clauses: clauses.join("; ") });
  }
  if (status === "WATCH") {
    return translate(lang, "reason.watch", { risk: riskText });
  }
  return translate(lang, "reason.safe", { risk: riskText });
}
