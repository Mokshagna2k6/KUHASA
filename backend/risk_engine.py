import math

BASE_SD_MINS = 8.0
STALE_SD_PER_MIN = 0.25
Z_90 = 1.282


def _norm_cdf(z):
    """Standard normal cumulative distribution function."""
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def calculate_connection_risk(
    gap_mins,
    transfer_buffer_mins,
    leg1_delay_mean,
    leg2_delay_mean,
    leg1_age_mins,
    leg2_age_mins,
    base_sd=BASE_SD_MINS,
    stale_sd_per_min=STALE_SD_PER_MIN,
):
    """Calculate connection miss probability under an independent-normal model."""
    slack = gap_mins - transfer_buffer_mins
    sigma1 = base_sd + stale_sd_per_min * leg1_age_mins
    sigma2 = base_sd + stale_sd_per_min * leg2_age_mins

    delta_mu = leg1_delay_mean - leg2_delay_mean
    delta_sd = math.sqrt(sigma1**2 + sigma2**2)
    expected_slack = slack - delta_mu
    risk_pct = (1.0 - _norm_cdf(expected_slack / delta_sd)) * 100.0
    p90_leg1_delay = leg1_delay_mean + Z_90 * sigma1

    return {
        "slack_mins": round(slack, 1),
        "expected_delay_difference_mins": round(delta_mu, 1),
        "expected_slack_mins": round(expected_slack, 1),
        "uncertainty_sd_mins": round(delta_sd, 1),
        "risk_percentage": round(risk_pct, 1),
        "p90_leg1_delay_mins": round(p90_leg1_delay, 1),
        "sigma1_mins": round(sigma1, 1),
        "sigma2_mins": round(sigma2, 1),
    }
