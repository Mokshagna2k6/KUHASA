import os
import time

from cedar_guard import evaluate_connection_policy
from data_quality import assess_data_quality
from explain import explain_result
from risk_engine import calculate_connection_risk
import seed
from storage import dec, get_storage, plain

WATCH_THRESHOLD_PCT = 35.0


def pick_fallback(journey, risk):
    """Select earliest eligible seeded service >= scheduled_leg1_arrival + p90_leg1_delay + buffer."""
    buf = journey["min_transfer_mins"] + journey.get("passenger_buffer_mins", 0)
    earliest_dep = journey["leg1_arr_min"] + risk["p90_leg1_delay_mins"] + buf
    hub = journey.get("transfer_station", "CNB")
    pool = seed.HUB_SERVICES.get(hub, seed.SERVICES)
    eligible = [
        s
        for s in pool
        if s["dep_min"] != journey["leg2_dep_min"] and s["dep_min"] >= earliest_dep
    ]
    if not eligible:
        return None
    chosen = min(eligible, key=lambda s: s["dep_min"])
    return {
        **chosen,
        "required_earliest_dep_min": round(earliest_dep, 1),
    }


def ensure_seeded(table, journey_id="demo-1"):
    """Seed the requested corridor journey if not yet present."""
    res = table.get_item(Key={"PK": f"JOURNEY#{journey_id}", "SK": "META"})
    if "Item" in res:
        return plain(res["Item"])
    now = time.time()
    templates = {j["journey_id"]: j for j in [seed.JOURNEY, *seed.EXTRA_JOURNEYS]}
    base = templates.get(journey_id, seed.JOURNEY)
    if journey_id == "demo-1":
        f = seed.FIXTURES["safe"]
        d1, d2, a1, a2 = float(f["d1"]), float(f["d2"]), f["age1"], f["age2"]
    else:
        d1 = float(base["leg1_delay_mean"])
        d2 = float(base["leg2_delay_mean"])
        a1 = base.get("age1_default", 4)
        a2 = base.get("age2_default", 3)
    item = {
        "PK": f"JOURNEY#{journey_id}",
        "SK": "META",
        **base,
        "journey_id": journey_id,
        "leg1_delay_mean": d1,
        "leg2_delay_mean": d2,
        "leg1_update_ts": now - a1 * 60.0,
        "leg2_update_ts": now - a2 * 60.0,
    }
    table.put_item(Item=dec(item))
    return item


def evaluate(item, table=None, sns_client=None):
    """Core evaluation + transition-only alert history & conditional SNS deduplication."""
    if table is None or sns_client is None:
        default_table, default_sns, _ = get_storage()
        table = table or default_table
        sns_client = sns_client or default_sns

    j = plain(item)
    now = time.time()
    age1 = None if j.get("leg1_update_ts") is None else (now - j["leg1_update_ts"]) / 60.0
    age2 = None if j.get("leg2_update_ts") is None else (now - j["leg2_update_ts"]) / 60.0
    dq = assess_data_quality(j, age1, age2)

    if not dq["usable"]:
        status, risk, verdict, fallback = "UNCERTAIN", None, None, None
    else:
        gap = j["leg2_dep_min"] - j["leg1_arr_min"]
        buf = j["min_transfer_mins"] + j.get("passenger_buffer_mins", 0)
        risk = calculate_connection_risk(
            gap, buf, j["leg1_delay_mean"], j["leg2_delay_mean"], age1, age2
        )
        verdict = evaluate_connection_policy(
            "demo-user", j["journey_id"], risk, dq["max_leg_stale_mins"]
        )
        if not verdict["allowed"]:
            status = "ALERT"
        elif risk["risk_percentage"] >= WATCH_THRESHOLD_PCT:
            status = "WATCH"
        else:
            status = "SAFE"
        fallback = pick_fallback(j, risk) if status == "ALERT" else None

    explanation, explanation_source = explain_result(status, risk, dq, verdict, fallback)
    result = {
        "journey_id": j["journey_id"],
        "title": j["title"],
        "status": status,
        "risk": risk,
        "data_quality": dq,
        "cedar": verdict,
        "fallback": fallback,
        "explanation": explanation,
        "explanation_source": explanation_source,
        "model_version": "mvp-2",
        "evaluated_at": int(now),
    }

    prev_status = j.get("last_status", "NONE")
    changed = status != prev_status
    sns_dispatched = False

    if status in ("ALERT", "UNCERTAIN") and j.get("last_notified_status") != status:
        tid = f"{j['journey_id']}:{status}:{int(now)}"
        try:
            table.update_item(
                Key={"PK": "JOURNEY#" + j["journey_id"], "SK": "META"},
                UpdateExpression="SET last_notified_status = :s, last_transition_id = :t",
                ConditionExpression="attribute_not_exists(last_notified_status) OR last_notified_status <> :s",
                ExpressionAttributeValues={":s": status, ":t": tid},
            )
            topic_arn = os.environ.get("TOPIC_ARN", "arn:aws:sns:local:000000000000:kuhasa-alerts")
            sns_client.publish(
                TopicArn=topic_arn,
                Subject=f"KUHASA: {status}",
                Message=explanation,
            )
            sns_dispatched = True
        except Exception:
            pass  # Already notified on this transition

    # Always update latest snapshot; write ALERT# history ONLY on status transition
    table.update_item(
        Key={"PK": "JOURNEY#" + j["journey_id"], "SK": "META"},
        UpdateExpression="SET last_status = :s, last_result = :r",
        ExpressionAttributeValues={":s": status, ":r": dec(result)},
    )
    if changed:
        table.put_item(
            Item=dec(
                {
                    "PK": "ALERT#" + j["journey_id"],
                    "SK": f"TS#{int(now):010d}",
                    "sns_dispatched": sns_dispatched,
                    **result,
                }
            )
        )

    result["transition_recorded"] = changed
    result["sns_dispatched"] = sns_dispatched
    return result


def lambda_handler(event, context):
    """EventBridge scheduled Lambda entrypoint."""
    table, sns_client, _ = get_storage()
    journey = ensure_seeded(table, "demo-1")
    return evaluate(journey, table=table, sns_client=sns_client)
