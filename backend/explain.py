import json
import os
import boto3

MODEL_ID = os.environ.get("MODEL_ID", "amazon.nova-lite-v1:0")
BEDROCK_REGION = os.environ.get("BEDROCK_REGION", "us-east-1")

SYSTEM = (
    "You write 2 to 3 short sentences for a train passenger facing winter fog. "
    "Use only facts from the JSON. Never invent trains, times, availability, or routes. "
    "End with: Confirm with station staff."
)

_bedrock_client = None


def _get_bedrock():
    global _bedrock_client
    if _bedrock_client is None:
        _bedrock_client = boto3.client("bedrock-runtime", region_name=BEDROCK_REGION)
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


def explain_result(status, risk, dq, verdict, fallback):
    """Generate a passenger-friendly explanation via Bedrock Nova Lite with template fallback.

    Returns (text, source) where source is "bedrock" when Nova Lite answered and
    "template" when the deterministic fallback was used. The UI must show the
    actual source so a template explanation is never presented as Bedrock.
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
    if os.environ.get("DISABLE_BEDROCK", "").lower() in ("1", "true", "yes"):
        return template_explanation(facts), "template"
    try:
        resp = _get_bedrock().converse(
            modelId=MODEL_ID,
            system=[{"text": SYSTEM}],
            messages=[{"role": "user", "content": [{"text": json.dumps(facts, default=float)}]}],
            inferenceConfig={"maxTokens": 180, "temperature": 0.2},
        )
        return resp["output"]["message"]["content"][0]["text"], "bedrock"
    except Exception:
        return template_explanation(facts), "template"
