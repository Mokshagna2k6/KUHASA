import os
import re
import time

from cedar_guard import evaluate_connection_policy
from data_quality import assess_data_quality
from explain import explain_result
from observability import log_event
from risk_engine import calculate_connection_risk
import seed
from storage import dec, get_storage, plain

WATCH_THRESHOLD_PCT = 35.0
DEMO_SESSION_RE = re.compile(r"^demo-[a-z0-9]{6,32}$")


def is_demo_journey_id(journey_id):
    """Allow demo-1 plus per-visitor session IDs such as demo-a1b2c3d4e5f6."""
    return journey_id == "demo-1" or bool(DEMO_SESSION_RE.fullmatch(journey_id or ""))


def pick_fallback(journey, risk):
    """Select the earliest seeded service to the same destination after p90 arrival + buffer."""
    buf = journey["min_transfer_mins"] + journey.get("passenger_buffer_mins", 0)
    earliest_dep = journey["leg1_arr_min"] + risk["p90_leg1_delay_mins"] + buf
    hub = journey.get("transfer_station", "CNB")
    destination = journey.get("destination_station")
    pool = seed.HUB_SERVICES.get(hub, [])
    eligible = [
        s
        for s in pool
        if s.get("dest") == destination
        and s["dep_min"] != journey["leg2_dep_min"]
        and s["dep_min"] >= earliest_dep
    ]
    if not eligible:
        return None
    chosen = min(eligible, key=lambda s: s["dep_min"])
    return {
        **chosen,
        "required_earliest_dep_min": round(earliest_dep, 1),
    }


def ensure_seeded(table, journey_id="demo-1"):
    """Load a journey, seeding known templates and per-session demo IDs only.

    Unknown IDs raise KeyError so public endpoints cannot create unbounded rows.
    """
    res = table.get_item(Key={"PK": f"JOURNEY#{journey_id}", "SK": "META"})
    if "Item" in res:
        return plain(res["Item"])
    now = time.time()
    templates = {j["journey_id"]: j for j in [seed.JOURNEY, *seed.EXTRA_JOURNEYS]}
    if journey_id in templates:
        base = dict(templates[journey_id])
        if journey_id == "demo-1":
            f = seed.FIXTURES["safe"]
            d1, d2, a1, a2 = float(f["d1"]), float(f["d2"]), f["age1"], f["age2"]
            active_fixture = "safe"
        else:
            d1 = float(base["leg1_delay_mean"])
            d2 = float(base["leg2_delay_mean"])
            a1 = base.get("age1_default", 4)
            a2 = base.get("age2_default", 3)
            active_fixture = None
    elif is_demo_journey_id(journey_id):
        base = dict(seed.JOURNEY)
        f = seed.FIXTURES["safe"]
        d1, d2, a1, a2 = float(f["d1"]), float(f["d2"]), f["age1"], f["age2"]
        active_fixture = "safe"
    else:
        raise KeyError(journey_id)

    item = {
        **base,
        "PK": f"JOURNEY#{journey_id}",
        "SK": "META",
        "journey_id": journey_id,
        "leg1_delay_mean": d1,
        "leg2_delay_mean": d2,
        "leg1_update_ts": now - a1 * 60.0,
        "leg2_update_ts": now - a2 * 60.0,
        "leg_correlation": float(base.get("leg_correlation", 0.0) or 0.0),
        "active_fixture": active_fixture,
        "last_status": base.get("last_status", "NONE"),
        "last_notified_status": base.get("last_notified_status", "NONE"),
    }
    table.put_item(Item=dec(item))
    return item


def compute_result(item, now=None):
    """Pure evaluation of a journey snapshot: risk, Cedar, fallback, explanation.

    Performs no writes and never publishes to SNS. Used by the stateless
    what-if pair explorer as well as the persisted evaluate() flow.
    """
    now = time.time() if now is None else now
    j = plain(item)
    journey_id = j["journey_id"]
    age1 = None if j.get("leg1_update_ts") is None else (now - j["leg1_update_ts"]) / 60.0
    age2 = None if j.get("leg2_update_ts") is None else (now - j["leg2_update_ts"]) / 60.0
    dq = assess_data_quality(j, age1, age2)

    if not dq["usable"]:
        status, risk, verdict, fallback = "UNCERTAIN", None, None, None
    else:
        gap = j["leg2_dep_min"] - j["leg1_arr_min"]
        buf = j["min_transfer_mins"] + j.get("passenger_buffer_mins", 0)
        risk = calculate_connection_risk(
            gap,
            buf,
            j["leg1_delay_mean"],
            j["leg2_delay_mean"],
            age1,
            age2,
            delay_correlation=float(j.get("leg_correlation", 0.0) or 0.0),
        )
        verdict = evaluate_connection_policy(
            "demo-user", journey_id, risk, dq["max_leg_stale_mins"]
        )
        if not verdict["allowed"]:
            status = "ALERT"
        elif risk["risk_percentage"] >= WATCH_THRESHOLD_PCT:
            status = "WATCH"
        else:
            status = "SAFE"
        fallback = pick_fallback(j, risk) if status == "ALERT" else None

    explanation, explanation_source = explain_result(status, risk, dq, verdict, fallback)
    return {
        "journey_id": journey_id,
        "title": j["title"],
        "status": status,
        "risk": risk,
        "data_quality": dq,
        "cedar": verdict,
        "fallback": fallback,
        "explanation": explanation,
        "explanation_source": explanation_source,
        "model_version": "mvp-3",
        "evaluated_at": int(now),
    }


def evaluate(item, table=None, sns_client=None, notify=True):
    """Core evaluation + transition-only history and transition-only SNS publishing.

    Alert semantics:
      - An SNS message is published only when status enters ALERT or UNCERTAIN
        from a different status (SAFE/WATCH/NONE/other alert class).
      - Re-evaluating the same status does not re-notify.
      - Returning to SAFE/WATCH clears last_notified_status, so a later fresh
        ALERT/UNCERTAIN transition notifies again.
      - If publish fails after the conditional claim, the claim is reverted and
        the failure is logged so a later evaluation can retry.
    """
    if table is None or sns_client is None:
        default_table, default_sns, _ = get_storage()
        table = table or default_table
        sns_client = sns_client or default_sns

    started = time.time()
    j = plain(item)
    now = started
    journey_id = j["journey_id"]
    result = compute_result(j, now=now)
    status = result["status"]
    risk = result["risk"]
    verdict = result["cedar"]
    dq = result["data_quality"]
    explanation = result["explanation"]
    explanation_source = result["explanation_source"]

    prev_status = j.get("last_status", "NONE")
    changed = status != prev_status
    sns_dispatched = False
    key = {"PK": "JOURNEY#" + journey_id, "SK": "META"}

    should_attempt_alert = (
        notify
        and status in ("ALERT", "UNCERTAIN")
        and changed
        and j.get("last_notified_status") != status
    )
    if should_attempt_alert:
        tid = f"{journey_id}:{status}:{int(now)}"
        claimed = False
        try:
            table.update_item(
                Key=key,
                UpdateExpression="SET last_notified_status = :s, last_transition_id = :t",
                ConditionExpression=(
                    "attribute_not_exists(last_notified_status) OR last_notified_status <> :s"
                ),
                ExpressionAttributeValues={":s": status, ":t": tid},
            )
            claimed = True
        except Exception as exc:  # conditional check = another worker already claimed
            log_event(
                "sns_claim_skipped",
                level="warning",
                journey_id=journey_id,
                status=status,
                reason=type(exc).__name__,
            )
        if claimed:
            try:
                topic_arn = os.environ.get(
                    "TOPIC_ARN", "arn:aws:sns:local:000000000000:kuhasa-alerts"
                )
                sns_client.publish(
                    TopicArn=topic_arn,
                    Subject=f"KUHASA: {status}",
                    Message=explanation,
                )
                sns_dispatched = True
            except Exception as exc:  # publish failure must not permanently silence alerts
                log_event(
                    "sns_publish_failed",
                    level="error",
                    journey_id=journey_id,
                    status=status,
                    reason=type(exc).__name__,
                )
                try:
                    table.update_item(
                        Key=key,
                        UpdateExpression="SET last_notified_status = :n",
                        ExpressionAttributeValues={":n": "NONE"},
                    )
                except Exception as revert_exc:
                    log_event(
                        "sns_claim_revert_failed",
                        level="error",
                        journey_id=journey_id,
                        reason=type(revert_exc).__name__,
                    )

    # Always update the latest snapshot; reset notification state on non-alert statuses.
    if status in ("SAFE", "WATCH"):
        table.update_item(
            Key=key,
            UpdateExpression="SET last_status = :s, last_result = :r, last_notified_status = :n",
            ExpressionAttributeValues={
                ":s": status,
                ":r": dec(result),
                ":n": "NONE",
            },
        )
    else:
        table.update_item(
            Key=key,
            UpdateExpression="SET last_status = :s, last_result = :r",
            ExpressionAttributeValues={":s": status, ":r": dec(result)},
        )

    if changed:
        table.put_item(
            Item=dec(
                {
                    "PK": "ALERT#" + journey_id,
                    "SK": f"TS#{int(now):010d}",
                    "sns_dispatched": sns_dispatched,
                    **result,
                }
            )
        )

    result["transition_recorded"] = changed
    result["sns_dispatched"] = sns_dispatched
    log_event(
        "evaluation",
        journey_id=journey_id,
        status=status,
        risk_percentage=risk["risk_percentage"] if risk else None,
        cedar_allowed=verdict["allowed"] if verdict else None,
        cedar_reasons=verdict["reasons"] if verdict else list(dq["reasons"]),
        explanation_source=explanation_source,
        sns_dispatched=sns_dispatched,
        transition_recorded=changed,
        duration_ms=round((time.time() - started) * 1000, 1),
    )
    return result


def lambda_handler(event, context):
    """EventBridge scheduled Lambda entrypoint."""
    table, sns_client, _ = get_storage()
    journey = ensure_seeded(table, "demo-1")
    return evaluate(journey, table=table, sns_client=sns_client)
