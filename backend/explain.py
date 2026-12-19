import hashlib
import json
import os
import re
from collections import OrderedDict

import boto3
from botocore.config import Config

from observability import log_event

MODEL_ID = os.environ.get("MODEL_ID", "amazon.nova-lite-v1:0")
BEDROCK_REGION = os.environ.get("BEDROCK_REGION", "us-east-1")


def _bedrock_config():
    """Short timeouts: Lambda/API Gateway must fall back to the template, not 503."""
    return Config(
        connect_timeout=2,
        read_timeout=4,
        retries={"max_attempts": 1, "mode": "standard"},
    )


SYSTEM = (
    "You write 2 to 3 short sentences for a train passenger facing winter fog. "
    "Use only facts from the JSON. Never invent trains, times, availability, or routes. "
    "End with: Confirm with station staff."
)

REQUIRED_ENDING = "Confirm with station staff."
STATUS_TOKENS = ("SAFE", "WATCH", "ALERT", "UNCERTAIN")
_CACHE_LIMIT = 128
_cache = OrderedDict()
_bedrock_client = None


def clear_cache():
    _cache.clear()


def _get_bedrock():
    global _bedrock_client
    if _bedrock_client is None:
        _bedrock_client = boto3.client(
            "bedrock-runtime", region_name=BEDROCK_REGION, config=_bedrock_config()
        )
    return _bedrock_client


def template_explanation(facts):
    """Deterministic template explanation used when Bedrock is unavailable."""
    st = facts["status"]
    if st == "UNCERTAIN":
        return (
            "Connection status is UNCERTAIN because required leg data is missing or too stale. "
            "Do not rely on this connection. Confirm with station staff."
        )
    txt = f"Connection status: {st}. Estimated miss risk is about {facts['risk_percentage']}%."
    if facts.get("fallback"):
        txt += f" Simulated alternative: {facts['fallback']['label']}."
    return txt + " Confirm with station staff."


def validate_bedrock_text(text, facts):
    """Deterministic post-check; the LLM must stay inside its non-authoritative role.

    Returns (ok, reason). Rejected text falls back to the deterministic template.
    """
    if not isinstance(text, str):
        return False, "not_a_string"
    cleaned = text.strip()
    if len(cleaned) < 40 or len(cleaned) > 800:
        return False, "length_out_of_bounds"
    if not cleaned.endswith(REQUIRED_ENDING):
        return False, "missing_required_ending"
    allowed_status = facts["status"]
    for token in STATUS_TOKENS:
        if re.search(rf"\b{token}\b", cleaned) and token != allowed_status:
            return False, f"contradictory_status:{token}"
    if not re.search(rf"\b{allowed_status}\b", cleaned):
        return False, "missing_status_reference"
    risk_pct = facts.get("risk_percentage")
    mentioned = [float(v) for v in re.findall(r"(\d+(?:\.\d+)?)\s*%", cleaned)]
    if risk_pct is None:
        if mentioned:
            return False, "percentage_when_risk_unavailable"
    else:
        if any(abs(v - float(risk_pct)) > 0.11 for v in mentioned):
            return False, "contradictory_percentage"
    return True, "ok"


def _cache_key(facts, uses_bedrock):
    payload = json.dumps(
        {"facts": facts, "model": MODEL_ID, "uses_bedrock": uses_bedrock},
        sort_keys=True,
        default=float,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _cached(key, value):
    _cache[key] = value
    _cache.move_to_end(key)
    while len(_cache) > _CACHE_LIMIT:
        _cache.popitem(last=False)


def explain_result(status, risk, dq, verdict, fallback):
    """Generate a passenger-friendly explanation via Bedrock Nova Lite with template fallback.

    Returns (text, source) where source is "bedrock" when Nova Lite answered and passed the
    deterministic output check, or "template" when the deterministic fallback was used.
    Results are cached by the exact facts hash so identical evaluations do not re-invoke
    Bedrock (repeated fixture clicks, polling, and the 5-minute worker tick all benefit).
    """
    facts = {
        "status": status,
        "risk_percentage": risk["risk_percentage"] if risk else None,
        "expected_slack_mins": risk["expected_slack_mins"] if risk else None,
        "leg1_age_mins": dq["leg1_age_mins"],
        "leg2_age_mins": dq["leg2_age_mins"],
        "cedar_allowed": verdict["allowed"] if verdict else False,
        "cedar_reasons": verdict["reasons"] if verdict else dq["reasons"],
        "fallback": fallback,
    }
    disabled = os.environ.get("DISABLE_BEDROCK", "").lower() in ("1", "true", "yes")
    key = _cache_key(facts, uses_bedrock=not disabled)
    if key in _cache:
        _cache.move_to_end(key)
        return _cache[key]

    if disabled:
        result = (template_explanation(facts), "template")
        _cached(key, result)
        return result

    try:
        resp = _get_bedrock().converse(
            modelId=MODEL_ID,
            system=[{"text": SYSTEM}],
            messages=[{"role": "user", "content": [{"text": json.dumps(facts, default=float)}]}],
            inferenceConfig={"maxTokens": 180, "temperature": 0.2},
        )
        text = resp["output"]["message"]["content"][0]["text"]
        ok, reason = validate_bedrock_text(text, facts)
        if not ok:
            log_event("explanation_fallback", level="warning", reason=reason, status=status)
            result = (template_explanation(facts), "template")
        else:
            result = (text.strip(), "bedrock")
    except Exception as exc:  # noqa: BLE001 - any Bedrock failure must degrade safely
        log_event(
            "explanation_fallback",
            level="warning",
            reason=type(exc).__name__,
            status=status,
        )
        result = (template_explanation(facts), "template")
    _cached(key, result)
    return result
