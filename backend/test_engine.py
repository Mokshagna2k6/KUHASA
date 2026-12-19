from data_quality import assess_data_quality
from risk_engine import calculate_connection_risk, compute_tipping_point
from cedar_guard import evaluate_connection_policy
import seed

EXPECT = {
    "safe": ("SAFE", True, []),
    "watch": ("WATCH", True, []),
    "high_risk": ("ALERT", False, ["high-miss-probability"]),
    "patchy": ("ALERT", False, ["stale-data-moderate-risk"]),
    "missed": ("ALERT", False, ["negative-expected-slack", "high-miss-probability"]),
    "onward_delay": ("SAFE", True, []),
    "uncertain": ("UNCERTAIN", None, None),
}


def test_all_fixtures():
    for name, f in seed.FIXTURES.items():
        j = {**seed.JOURNEY, "leg1_delay_mean": f["d1"], "leg2_delay_mean": f["d2"]}
        dq = assess_data_quality(j, f["age1"], f["age2"])
        if not dq["usable"]:
            assert EXPECT[name][0] == "UNCERTAIN", name
            continue
        risk = calculate_connection_risk(45, 12, f["d1"], f["d2"], f["age1"], f["age2"])
        verdict = evaluate_connection_policy("u", "j", risk, dq["max_leg_stale_mins"])
        assert verdict["allowed"] == EXPECT[name][1], (name, risk, verdict)
        if not verdict["allowed"]:
            assert set(EXPECT[name][2]) == set(verdict["reasons"]), (name, verdict)
        print(f"{name:14s} risk={risk['risk_percentage']:5.1f}%  verdict={verdict}")


def test_tipping_point_boundary():
    tp = compute_tipping_point(
        slack=33.0,
        leg1_delay_mean=30.0,
        leg2_delay_mean=0.0,
        delta_sd=12.0,
        max_leg_stale_mins=2.0,
    )
    assert tp["delay_headroom_mins"] > 0
    assert tp["max_leg1_delay_mins"] > 30.0
    assert tp["limiting_rule"] == "high-miss-probability"


if __name__ == "__main__":
    test_all_fixtures()
    print("ALL 7 FIXTURES PASSED")
