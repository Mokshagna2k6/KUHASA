import math
from pathlib import Path
import cedarpy

POLICIES = (Path(__file__).parent / "policies.cedar").read_text()


def evaluate_connection_policy(user_id, journey_id, risk, max_leg_stale_mins):
    """Evaluate deterministic Cedar safety gates for a connection."""
    ctx = {
        "expected_slack_mins": math.floor(risk["expected_slack_mins"]),
        # Floor (not ceil) keeps the Cedar threshold aligned with the displayed
        # percentage: 44.3% stays 44 and does NOT trip the >= 45 rule, so the
        # stale-data rule fires independently on PATCHY.
        "risk_percentage": math.floor(risk["risk_percentage"]),
        "max_leg_stale_mins": math.ceil(max_leg_stale_mins),
    }
    request = {
        "principal": f'User::"{user_id}"',
        "action": 'Action::"RecommendConnection"',
        "resource": f'Connection::"{journey_id}"',
        "context": ctx,
    }
    result = cedarpy.is_authorized(request, POLICIES, [])
    diag = getattr(result, "diagnostics", None)
    raw_reasons = list(getattr(diag, "reasons", ()) or [])

    # cedarpy returns positional IDs ("policy0", "policy1", ...) rather than @id(...) names.
    # Map fired forbid rules to their @id names when denied.
    reasons = []
    if not result.allowed:
        if ctx["expected_slack_mins"] < 0:
            reasons.append("negative-expected-slack")
        if ctx["risk_percentage"] >= 45:
            reasons.append("high-miss-probability")
        if ctx["max_leg_stale_mins"] > 30 and ctx["risk_percentage"] > 40:
            reasons.append("stale-data-moderate-risk")
        if not reasons:
            reasons = raw_reasons
    return {
        "allowed": bool(result.allowed),
        "decision": str(result.decision),
        "reasons": reasons,
    }
