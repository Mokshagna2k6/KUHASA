import math
import cedarpy

from observability import log_event

# Single source of truth for Cedar thresholds. The policy text is rendered from
# these constants, and the reason-name mapping below uses the same constants,
# so changing a threshold in one place can never silently desync the other.
HIGH_RISK_PCT = 45
STALE_MAX_GT_MINS = 30
STALE_RISK_GT_PCT = 40

RULE_IDS = (
    "negative-expected-slack",
    "high-miss-probability",
    "stale-data-moderate-risk",
)


def render_policy():
    """Render policies.cedar from the threshold constants above."""
    return f"""// policies.cedar — generated from the constants in cedar_guard.py; all three forbid rules can fire independently
@id("negative-expected-slack")
forbid (principal, action == Action::"RecommendConnection", resource)
when {{ context.expected_slack_mins < 0 }};

@id("high-miss-probability")
forbid (principal, action == Action::"RecommendConnection", resource)
when {{ context.risk_percentage >= {HIGH_RISK_PCT} }};

@id("stale-data-moderate-risk")
forbid (principal, action == Action::"RecommendConnection", resource)
when {{ context.max_leg_stale_mins > {STALE_MAX_GT_MINS} && context.risk_percentage > {STALE_RISK_GT_PCT} }};

permit (principal, action == Action::"RecommendConnection", resource);
"""


POLICY_SOURCE = render_policy()


def _cedar_int(value, mode):
    """Convert a metric to the integer Cedar sees.

    Values are rounded conservatively:
      - risk_percentage and expected_slack_mins use floor, so a connection must
        actually reach 45.0% to trip the >= 45 rule and must truly be negative
        to trip expected_slack < 0.
      - max_leg_stale_mins uses ceil, so any staleness above 30 minutes trips > 30.
    """
    return math.floor(value) if mode == "floor" else math.ceil(value)


def _fired_rule_names(ctx):
    reasons = []
    if ctx["expected_slack_mins"] < 0:
        reasons.append("negative-expected-slack")
    if ctx["risk_percentage"] >= HIGH_RISK_PCT:
        reasons.append("high-miss-probability")
    if (
        ctx["max_leg_stale_mins"] > STALE_MAX_GT_MINS
        and ctx["risk_percentage"] > STALE_RISK_GT_PCT
    ):
        reasons.append("stale-data-moderate-risk")
    return reasons


def _map_raw_reasons(raw_reasons):
    """cedarpy exposes positional IDs (policy0/policy1/...) rather than @id names."""
    mapped = []
    for raw in raw_reasons:
        text = str(raw)
        if text.startswith("policy") and text[6:].isdigit():
            idx = int(text[6:])
            if 0 <= idx < len(RULE_IDS):
                mapped.append(RULE_IDS[idx])
                continue
        mapped.append(text)
    return mapped


def evaluate_connection_policy(user_id, journey_id, risk, max_leg_stale_mins):
    """Evaluate deterministic Cedar safety gates for a connection."""
    ctx = {
        "expected_slack_mins": _cedar_int(risk["expected_slack_mins"], "floor"),
        "risk_percentage": _cedar_int(risk["risk_percentage"], "floor"),
        "max_leg_stale_mins": _cedar_int(max_leg_stale_mins, "ceil"),
    }
    request = {
        "principal": f'User::"{user_id}"',
        "action": 'Action::"RecommendConnection"',
        "resource": f'Connection::"{journey_id}"',
        "context": ctx,
    }
    result = cedarpy.is_authorized(request, POLICY_SOURCE, [])
    diag = getattr(result, "diagnostics", None)
    raw_reasons = list(getattr(diag, "reasons", ()) or [])

    reasons = []
    if not result.allowed:
        reasons = _fired_rule_names(ctx)
        if not reasons:
            # Should be unreachable while policies.cedar matches render_policy().
            reasons = _map_raw_reasons(raw_reasons)
            log_event(
                "cedar_reason_mapping_fallback",
                level="warning",
                journey_id=journey_id,
                raw_reasons=reasons,
                context=ctx,
            )
    return {
        "allowed": bool(result.allowed),
        "decision": str(result.decision),
        "reasons": reasons,
    }
