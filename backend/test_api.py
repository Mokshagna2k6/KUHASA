from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["ok"] is True


def test_full_demo_flow_and_dedupe():
    r = client.post("/api/journey/demo-1/reset")
    assert r.status_code == 200
    assert r.json()["evaluation"]["status"] == "SAFE"

    # Transition SAFE -> WATCH -> ALERT (missed) -> re-eval missed (dedupe) -> UNCERTAIN
    r = client.post("/api/journey/demo-1/fixture/watch")
    assert r.json()["evaluation"]["status"] == "WATCH"

    r = client.post("/api/journey/demo-1/fixture/missed")
    ev = r.json()["evaluation"]
    assert ev["status"] == "ALERT"
    assert ev["fallback"] is not None
    assert ev["sns_dispatched"] is True
    assert ev["transition_recorded"] is True
    alert_count_1 = len(r.json()["alerts"])
    sns_count_1 = len(r.json()["sns_log"])

    # Re-evaluate same ALERT state: must NOT record duplicate transition or resend SNS
    r = client.post("/api/journey/demo-1/evaluate")
    ev2 = r.json()["evaluation"]
    assert ev2["status"] == "ALERT"
    assert ev2["sns_dispatched"] is False
    assert ev2["transition_recorded"] is False
    assert len(r.json()["alerts"]) == alert_count_1
    assert len(r.json()["sns_log"]) == sns_count_1

    # Transition to UNCERTAIN
    r = client.post("/api/journey/demo-1/fixture/uncertain")
    ev3 = r.json()["evaluation"]
    assert ev3["status"] == "UNCERTAIN"
    assert ev3["risk"] is None
    assert ev3["sns_dispatched"] is True


def test_multi_journeys_policy_and_verify():
    r = client.get("/api/journeys")
    assert r.status_code == 200
    assert len(r.json()["journeys"]) >= 3

    p = client.get("/api/policy")
    assert p.status_code == 200
    assert "negative-expected-slack" in p.json()["cedar_source"]

    v = client.post("/api/verify")
    assert v.status_code == 200
    assert v.json()["all_passed"] is True
    assert v.json()["passed_count"] == 7
    assert len(v.json()["results"]) == 7
    by_name = {r["fixture"]: r for r in v.json()["results"]}
    assert by_name["patchy"]["cedar_reasons"] == ["stale-data-moderate-risk"]
    assert by_name["high_risk"]["cedar_reasons"] == ["high-miss-probability"]


def test_explanation_source_is_reported():
    r = client.post("/api/journey/demo-1/fixture/patchy")
    ev = r.json()["evaluation"]
    # Patchy is denied by the stale-data rule only (44.3% floors to 44, below 45)
    assert ev["cedar"]["reasons"] == ["stale-data-moderate-risk"]
    assert ev["explanation_source"] in ("bedrock", "template")
    assert ev["explanation"]
