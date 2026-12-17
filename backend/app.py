import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from pydantic import BaseModel
from typing import Optional

from handler import ensure_seeded, evaluate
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


@app.get("/api/health")
def health():
    return {"ok": True, "mode": "local" if _IS_LOCAL else "aws", "model_version": "mvp-2"}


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
