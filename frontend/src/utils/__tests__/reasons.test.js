import { describe, expect, it } from "vitest";

import { translate } from "../i18n.js";
import { verdictReason } from "../reasons.js";

function evalFor(status, risk, extra = {}) {
  return {
    status,
    risk,
    data_quality: { max_leg_stale_mins: 45, ...(extra.dq || {}) },
    cedar: { allowed: status !== "ALERT", reasons: extra.reasons || [] },
  };
}

describe("verdictReason — deterministic, backend-fact-only text", () => {
  it("explains SAFE and WATCH against the documented 35% watch level", () => {
    const safe = verdictReason("en", evalFor("SAFE", { risk_percentage: 2.8 }));
    expect(safe).toContain("2.8%");
    expect(safe).toContain("35%");

    const watch = verdictReason("en", evalFor("WATCH", { risk_percentage: 40.1 }));
    expect(watch).toContain("40.1%");
    expect(watch).toContain("watch level");
    expect(watch).not.toMatch(/withheld/i);
  });

  it("surfaces every fired Cedar rule with its exact threshold", () => {
    const text = verdictReason(
      "en",
      evalFor("ALERT", { risk_percentage: 46.7, expected_slack_mins: -3.2 }, {
        reasons: ["negative-expected-slack", "high-miss-probability", "stale-data-moderate-risk"],
        dq: { max_leg_stale_mins: 45 },
      })
    );
    expect(text).toContain("withheld");
    expect(text).toContain("expected spare time is -3.2 min (below 0)");
    expect(text).toContain("estimated miss risk is 46.7% (safety limit 45%)");
    expect(text).toContain("the last update is 45 min old (trusted limit 30 min)");
  });

  it("explains PATCHY with only the stale-data rule and never invents others", () => {
    const text = verdictReason(
      "en",
      evalFor("ALERT", { risk_percentage: 44.3, expected_slack_mins: 3 }, {
        reasons: ["stale-data-moderate-risk"],
        dq: { max_leg_stale_mins: 45 },
      })
    );
    expect(text).toContain("the last update is 45 min old");
    expect(text).not.toContain("safety limit 45%");
    expect(text).not.toContain("below 0");
  });

  it("withholds probability on UNCERTAIN", () => {
    const text = verdictReason("en", evalFor("UNCERTAIN", null, { reasons: [] }));
    expect(text).toMatch(/60 minutes/);
    expect(text).not.toContain("%");
  });

  it("produces Hindi copy with the same numbers", () => {
    const text = verdictReason("hi", evalFor("WATCH", { risk_percentage: 40.1 }));
    expect(text).toContain("40.1%");
    expect(text).toMatch(/[\u0900-\u097F]/);
  });
});

describe("i18n", () => {
  it("interpolates variables and falls back to English for unknown keys", () => {
    expect(translate("hi", "picker.viewing", { title: "Kuhasa" })).toContain("Kuhasa");
    expect(translate("en", "does.not.exist")).toBe("does.not.exist");
    expect(translate("hi", "studio.runSweep")).not.toBe(translate("en", "studio.runSweep"));
  });
});
