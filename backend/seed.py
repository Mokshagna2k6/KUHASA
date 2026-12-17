# seed.py — two-leg journey + simulated Kanpur (CNB) fallbacks + 7 fixtures

JOURNEY = {
    "journey_id": "demo-1",
    "title": "Varanasi to Delhi via Kanpur",
    "origin_station": "BSB",
    "origin_name": "Varanasi Jn",
    "transfer_station": "CNB",
    "transfer_name": "Kanpur Central",
    "destination_station": "NDLS",
    "destination_name": "New Delhi",
    "leg1_train": "12559 Shiv Ganga Exp (simulated)",
    "leg2_train": "12301 Howrah Rajdhani (simulated)",
    "leg1_arr_min": 190,
    "leg2_dep_min": 235,
    "min_transfer_mins": 12,
    "passenger_buffer_mins": 0,
    "leg1_delay_mean": 10.0,
    "leg2_delay_mean": 0.0,
    "last_status": "NONE",
    "last_notified_status": "NONE",
}

SERVICES = [
    {"dep_min": 280, "label": "Next Delhi-bound express, 04:40 (simulated)", "mode": "train"},
    {"dep_min": 335, "label": "Morning intercity service, 05:35 (simulated)", "mode": "train"},
    {"dep_min": 430, "label": "State bus via clear bypass, 07:10 (simulated)", "mode": "bus"},
]

FIXTURES = {
    "safe": {"d1": 10, "d2": 0, "age1": 2, "age2": 2},
    "watch": {"d1": 30, "d2": 0, "age1": 2, "age2": 2},
    "high_risk": {"d1": 32, "d2": 0, "age1": 2, "age2": 2},
    "patchy": {"d1": 30, "d2": 0, "age1": 45, "age2": 2},
    "missed": {"d1": 50, "d2": 0, "age1": 10, "age2": 2},
    "onward_delay": {"d1": 30, "d2": 25, "age1": 2, "age2": 2},
    "uncertain": {"d1": 30, "d2": 0, "age1": 75, "age2": 2},
}
