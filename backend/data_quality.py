HARD_STALE_LIMIT_MINS = 60.0


def band_for_age(age_mins):
    """Classify a leg's update age into a freshness band."""
    if age_mins is None or age_mins < 0:
        return "MISSING"
    if age_mins <= 15:
        return "FRESH"
    if age_mins <= 30:
        return "AGING"
    if age_mins <= HARD_STALE_LIMIT_MINS:
        return "STALE"
    return "EXPIRED"


def assess_data_quality(journey, leg1_age_mins, leg2_age_mins):
    """Run deterministic data-quality checks before risk evaluation."""
    reasons = []
    for key in ("leg1_arr_min", "leg2_dep_min", "min_transfer_mins"):
        if journey.get(key) is None:
            reasons.append(f"missing_{key}")
    if journey.get("leg1_delay_mean") is None:
        reasons.append("missing_leg1_delay")
    if journey.get("leg2_delay_mean") is None:
        reasons.append("missing_leg2_delay")

    b1 = band_for_age(leg1_age_mins)
    b2 = band_for_age(leg2_age_mins)
    if b1 in ("MISSING", "EXPIRED"):
        reasons.append(f"leg1_update_{b1.lower()}")
    if b2 in ("MISSING", "EXPIRED"):
        reasons.append(f"leg2_update_{b2.lower()}")

    max_age = (
        max(a for a in (leg1_age_mins, leg2_age_mins) if a is not None)
        if (leg1_age_mins is not None or leg2_age_mins is not None)
        else 999.0
    )

    return {
        "usable": len(reasons) == 0,
        "reasons": reasons,
        "leg1_age_mins": None if leg1_age_mins is None else round(leg1_age_mins, 1),
        "leg2_age_mins": None if leg2_age_mins is None else round(leg2_age_mins, 1),
        "leg1_band": b1,
        "leg2_band": b2,
        "max_leg_stale_mins": round(max_age, 1),
    }
