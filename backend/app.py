from pathlib import Path
import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from pydantic import BaseModel
from typing import Optional

from cedar_guard import evaluate_connection_policy
from data_quality import assess_data_quality
from handler import ensure_seeded, evaluate
from risk_engine import calculate_connection_risk
import seed
from storage import dec, get_storage, plain

app = FastAPI(title="KUHASA Fog Shield API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_TABLE, _SNS, _IS_LOCAL = get_storage()


class SimulateInput(BaseModel):
    d1: float
    d2: float
    age1: Optional[float] = 2.0
    age2: Optional[float] = 2.0
    passenger_buffer_mins: Optional[int] = 0


class CreateJourneyInput(BaseModel):
    title: str
    origin_station: str
    origin_name: str
    transfer_station: str = "CNB"
    transfer_name: str = "Kanpur Central"
    destination_station: str
    destination_name: str
    leg1_train: str
    leg2_train: str
    leg1_arr_min: int
    leg2_dep_min: int
    min_transfer_mins: int = 12
    passenger_buffer_mins: int = 0
    leg1_delay_mean: float = 15.0
    leg2_delay_mean: float = 0.0


class PairEvaluateInput(BaseModel):
    leg1_id: str
    leg2_id: str
    fog_profile: Optional[str] = None


def _get_alerts(journey_id: str):
    if hasattr(_TABLE, "query_alerts"):
        return _TABLE.query_alerts(journey_id)
    from boto3.dynamodb.conditions import Key

    resp = _TABLE.query(
        KeyConditionExpression=Key("PK").eq(f"ALERT#{journey_id}"),
        ScanIndexForward=False,
        Limit=20,
    )
    return plain(resp.get("Items", []))


@app.get("/api/trains")
def list_trains():
    return {
        "leg1_trains": seed.LEG1_TRAINS,
        "leg2_trains": seed.LEG2_TRAINS,
        "fog_profiles": seed.FOG_PROFILES,
    }


@app.post("/api/pair/evaluate")
def evaluate_pair(body: PairEvaluateInput):
    l1 = next((t for t in seed.LEG1_TRAINS if t["id"] == body.leg1_id), None)
    l2 = next((t for t in seed.LEG2_TRAINS if t["id"] == body.leg2_id), None)
    if not l1 or not l2:
        raise HTTPException(status_code=404, detail="Train selection not found")
    if l1["to_code"] != l2["from_code"]:
        raise HTTPException(status_code=400, detail="Leg 2 must depart from Leg 1 arrival station")
    if l2["dep_min"] <= l1["arr_min"]:
        raise HTTPException(status_code=400, detail="Leg 2 departure must be after Leg 1 arrival")

    d1, d2, a1, a2 = float(l1["delay"]), float(l2["delay"]), l1["age"], l2["age"]
    if body.fog_profile and body.fog_profile in seed.FOG_PROFILES:
        prof = seed.FOG_PROFILES[body.fog_profile]
        d1 = round(d1 * prof["d1_mult"], 1)
        d2 = round(d2 * prof["d2_mult"], 1)
        a1 = a1 + prof["age_add"]

    jid = f"pair-{l1['id']}-{l2['id']}"
    now = time.time()
    existing = _TABLE.get_item(Key={"PK": f"JOURNEY#{jid}", "SK": "META"}).get("Item", {})
    item = {
        "PK": f"JOURNEY#{jid}",
        "SK": "META",
        "journey_id": jid,
        "title": f"{l1['from_name']} to {l2['to_name']} via {l1['to_name']}",
        "origin_station": l1["from_code"],
        "origin_name": l1["from_name"],
        "transfer_station": l1["to_code"],
        "transfer_name": l1["to_name"],
        "destination_station": l2["to_code"],
        "destination_name": l2["to_name"],
        "leg1_train": f"{l1['train']} (simulated)",
        "leg2_train": f"{l2['train']} (simulated)",
        "leg1_arr_min": l1["arr_min"],
        "leg2_dep_min": l2["dep_min"],
        "min_transfer_mins": l2["min_buf"],
        "passenger_buffer_mins": 0,
        "leg1_delay_mean": d1,
        "leg2_delay_mean": d2,
        "leg1_update_ts": now - a1 * 60.0,
        "leg2_update_ts": now - a2 * 60.0,
        "last_status": existing.get("last_status", "NONE"),
        "last_notified_status": existing.get("last_notified_status", "NONE"),
    }
    _TABLE.put_item(Item=dec(item))
    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "journey": plain(ensure_seeded(_TABLE, jid)),
        "evaluation": result,
        "alerts": _get_alerts(jid),
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.get("/api/health")
def health():
    return {"ok": True, "mode": "local" if _IS_LOCAL else "aws", "model_version": "mvp-2"}


@app.get("/api/journeys")
def list_journeys():
    ids = [seed.JOURNEY["journey_id"], *[j["journey_id"] for j in seed.EXTRA_JOURNEYS]]
    if hasattr(_TABLE, "items"):
        for k in _TABLE.items.keys():
            if k.startswith("JOURNEY#") and k.endswith("||META"):
                jid = k.split("||")[0].replace("JOURNEY#", "")
                if jid not in ids:
                    ids.append(jid)
    summaries = []
    for jid in ids:
        item = ensure_seeded(_TABLE, jid)
        ev = item.get("last_result")
        if not ev:
            ev = evaluate(item, table=_TABLE, sns_client=_SNS)
            item = ensure_seeded(_TABLE, jid)
        summaries.append({"journey": plain(item), "evaluation": ev})
    return {
        "journeys": summaries,
        "services": seed.SERVICES,
        "fog_profiles": seed.FOG_PROFILES,
    }


@app.post("/api/journeys")
def create_journey(body: CreateJourneyInput):
    if body.leg2_dep_min <= body.leg1_arr_min:
        raise HTTPException(status_code=400, detail="Onward departure must be after arrival")
    jid = f"custom-{int(time.time())}"
    now = time.time()
    item = {
        "PK": f"JOURNEY#{jid}",
        "SK": "META",
        "journey_id": jid,
        "title": body.title,
        "origin_station": body.origin_station.upper(),
        "origin_name": body.origin_name,
        "transfer_station": body.transfer_station.upper(),
        "transfer_name": body.transfer_name,
        "destination_station": body.destination_station.upper(),
        "destination_name": body.destination_name,
        "leg1_train": body.leg1_train,
        "leg2_train": body.leg2_train,
        "leg1_arr_min": body.leg1_arr_min,
        "leg2_dep_min": body.leg2_dep_min,
        "min_transfer_mins": body.min_transfer_mins,
        "passenger_buffer_mins": body.passenger_buffer_mins,
        "leg1_delay_mean": float(body.leg1_delay_mean),
        "leg2_delay_mean": float(body.leg2_delay_mean),
        "leg1_update_ts": now - 120.0,
        "leg2_update_ts": now - 120.0,
        "last_status": "NONE",
        "last_notified_status": "NONE",
    }
    _TABLE.put_item(Item=dec(item))
    ev = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {"journey": plain(ensure_seeded(_TABLE, jid)), "evaluation": ev}


@app.get("/api/policy")
def get_policy():
    cedar_src = (Path(__file__).parent / "policies.cedar").read_text()
    return {
        "cedar_source": cedar_src,
        "watch_threshold_pct": 35.0,
        "hard_stale_limit_mins": 60.0,
        "base_sd_mins": 8.0,
        "stale_sd_per_min": 0.25,
    }


VERIFY_EXPECTED = {
    "safe": ("SAFE", set()),
    "watch": ("WATCH", set()),
    "high_risk": ("ALERT", {"high-miss-probability"}),
    "patchy": ("ALERT", {"stale-data-moderate-risk"}),
    "missed": ("ALERT", {"negative-expected-slack", "high-miss-probability"}),
    "onward_delay": ("SAFE", set()),
    "uncertain": ("UNCERTAIN", set()),
}


@app.post("/api/verify")
def verify_engine():
    """Self-test the 7 blueprint fixtures against the deterministic engine.

    Each row reports the actual status/risk/Cedar result and whether it matches
    the expected status and exact fired forbid rules.
    """
    rows = []
    for name, f in seed.FIXTURES.items():
        exp_status, exp_reasons = VERIFY_EXPECTED[name]
        j = {**seed.JOURNEY, "leg1_delay_mean": f["d1"], "leg2_delay_mean": f["d2"]}
        dq = assess_data_quality(j, f["age1"], f["age2"])
        if not dq["usable"]:
            rows.append(
                {
                    "fixture": name,
                    "expected": exp_status,
                    "status": "UNCERTAIN",
                    "risk_percentage": None,
                    "expected_slack_mins": None,
                    "cedar_allowed": None,
                    "cedar_reasons": dq["reasons"],
                    "passed": exp_status == "UNCERTAIN",
                }
            )
            continue
        risk = calculate_connection_risk(45, 12, f["d1"], f["d2"], f["age1"], f["age2"])
        verdict = evaluate_connection_policy("u", "j", risk, dq["max_leg_stale_mins"])
        if not verdict["allowed"]:
            st = "ALERT"
        elif risk["risk_percentage"] >= 35.0:
            st = "WATCH"
        else:
            st = "SAFE"
        fired = set(verdict["reasons"])
        passed = st == exp_status and fired == exp_reasons
        rows.append(
            {
                "fixture": name,
                "expected": exp_status,
                "status": st,
                "risk_percentage": risk["risk_percentage"],
                "expected_slack_mins": risk["expected_slack_mins"],
                "cedar_allowed": verdict["allowed"],
                "cedar_reasons": verdict["reasons"],
                "passed": passed,
            }
        )
    return {
        "all_passed": all(r["passed"] for r in rows),
        "passed_count": sum(1 for r in rows if r["passed"]),
        "total": len(rows),
        "results": rows,
    }


@app.get("/api/journey/{journey_id}")
def get_journey(journey_id: str):
    item = ensure_seeded(_TABLE, journey_id)
    result = item.get("last_result")
    if not result:
        result = evaluate(item, table=_TABLE, sns_client=_SNS)
        item = ensure_seeded(_TABLE, journey_id)
    return {
        "journey": plain(item),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "services": seed.SERVICES,
        "fixtures": seed.FIXTURES,
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.post("/api/journey/{journey_id}/evaluate")
def evaluate_journey(journey_id: str):
    item = ensure_seeded(_TABLE, journey_id)
    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "journey": plain(ensure_seeded(_TABLE, journey_id)),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.post("/api/journey/{journey_id}/fixture/{fixture_name}")
def apply_fixture(journey_id: str, fixture_name: str):
    if fixture_name not in seed.FIXTURES:
        raise HTTPException(status_code=404, detail=f"Unknown fixture: {fixture_name}")
    f = seed.FIXTURES[fixture_name]
    item = ensure_seeded(_TABLE, journey_id)
    now = time.time()
    item["leg1_delay_mean"] = float(f["d1"])
    item["leg2_delay_mean"] = float(f["d2"])
    item["leg1_update_ts"] = None if f["age1"] is None else now - f["age1"] * 60.0
    item["leg2_update_ts"] = None if f["age2"] is None else now - f["age2"] * 60.0
    _TABLE.put_item(Item=dec(item))

    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "fixture": fixture_name,
        "journey": plain(ensure_seeded(_TABLE, journey_id)),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.post("/api/journey/{journey_id}/fog/{profile_key}")
def apply_fog_profile(journey_id: str, profile_key: str):
    if profile_key not in seed.FOG_PROFILES:
        raise HTTPException(status_code=404, detail=f"Unknown fog profile: {profile_key}")
    prof = seed.FOG_PROFILES[profile_key]
    templates = {j["journey_id"]: j for j in [seed.JOURNEY, *seed.EXTRA_JOURNEYS]}
    base = templates.get(journey_id)
    item = ensure_seeded(_TABLE, journey_id)

    base_d1 = float(base["leg1_delay_mean"]) if base else float(item.get("leg1_delay_mean", 15.0))
    base_d2 = float(base["leg2_delay_mean"]) if base else float(item.get("leg2_delay_mean", 0.0))
    base_a1 = base.get("age1_default", 4) if base else 4
    base_a2 = base.get("age2_default", 3) if base else 3

    now = time.time()
    item["leg1_delay_mean"] = round(base_d1 * prof["d1_mult"], 1)
    item["leg2_delay_mean"] = round(base_d2 * prof["d2_mult"], 1)
    item["leg1_update_ts"] = now - (base_a1 + prof["age_add"]) * 60.0
    item["leg2_update_ts"] = now - base_a2 * 60.0
    _TABLE.put_item(Item=dec(item))

    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "fog_profile": profile_key,
        "journey": plain(ensure_seeded(_TABLE, journey_id)),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.post("/api/journey/{journey_id}/simulate")
def simulate_custom(journey_id: str, body: SimulateInput):
    item = ensure_seeded(_TABLE, journey_id)
    now = time.time()
    item["leg1_delay_mean"] = float(body.d1)
    item["leg2_delay_mean"] = float(body.d2)
    item["leg1_update_ts"] = None if body.age1 is None else now - body.age1 * 60.0
    item["leg2_update_ts"] = None if body.age2 is None else now - body.age2 * 60.0
    item["passenger_buffer_mins"] = int(body.passenger_buffer_mins or 0)
    _TABLE.put_item(Item=dec(item))

    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "journey": plain(ensure_seeded(_TABLE, journey_id)),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "sns_log": getattr(_SNS, "messages", []),
    }


@app.post("/api/journey/{journey_id}/reset")
def reset_journey(journey_id: str):
    if hasattr(_TABLE, "clear_alerts"):
        _TABLE.clear_alerts(journey_id)
    if hasattr(_SNS, "messages"):
        _SNS.messages.clear()
    now = time.time()
    f = seed.FIXTURES["safe"]
    item = {
        "PK": f"JOURNEY#{journey_id}",
        "SK": "META",
        **seed.JOURNEY,
        "leg1_delay_mean": float(f["d1"]),
        "leg2_delay_mean": float(f["d2"]),
        "leg1_update_ts": now - f["age1"] * 60.0,
        "leg2_update_ts": now - f["age2"] * 60.0,
    }
    _TABLE.put_item(Item=dec(item))
    result = evaluate(item, table=_TABLE, sns_client=_SNS)
    return {
        "journey": plain(ensure_seeded(_TABLE, journey_id)),
        "evaluation": result,
        "alerts": _get_alerts(journey_id),
        "sns_log": getattr(_SNS, "messages", []),
    }


handler = Mangum(app)
