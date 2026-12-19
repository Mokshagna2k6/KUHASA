import math

BASE_SD_MINS = 8.0
STALE_SD_PER_MIN = 0.25
Z_90 = 1.282


def _norm_cdf(z):
    """Standard normal cumulative distribution function."""
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def _difference_sd(sigma1, sigma2, correlation):
    """SD of (D1 - D2) allowing a shared-fog correlation between legs.

    Var(D1 - D2) = sigma1^2 + sigma2^2 - 2 * rho * sigma1 * sigma2.
    """
    if correlation < -0.99 or correlation > 0.99:
        raise ValueError("delay_correlation must be between -0.99 and 0.99")
    variance = sigma1**2 + sigma2**2 - 2.0 * correlation * sigma1 * sigma2
    return math.sqrt(max(variance, 1e-6))


def _miss_probability_pct(expected_slack, delta_sd):
    return (1.0 - _norm_cdf(expected_slack / delta_sd)) * 100.0


def calculate_connection_risk(
    gap_mins,
    transfer_buffer_mins,
    leg1_delay_mean,
    leg2_delay_mean,
    leg1_age_mins,
    leg2_age_mins,
    base_sd=BASE_SD_MINS,
    stale_sd_per_min=STALE_SD_PER_MIN,
    delay_correlation=0.0,
):
    """Calculate connection miss probability under a bivariate-normal model.

    Each leg's delay SD widens linearly with update age:
        sigma = base_sd + stale_sd_per_min * age_mins.
    The default delay_correlation=0.0 reproduces the independent-leg fixtures.
    Fog profiles pass a positive correlation because fog delays both legs
    together, which narrows Var(D1 - D2) and moves the estimate away from 50%.
    """
    slack = gap_mins - transfer_buffer_mins
    sigma1 = base_sd + stale_sd_per_min * leg1_age_mins
    sigma2 = base_sd + stale_sd_per_min * leg2_age_mins

    delta_mu = leg1_delay_mean - leg2_delay_mean
    delta_sd = _difference_sd(sigma1, sigma2, delay_correlation)
    independent_sd = _difference_sd(sigma1, sigma2, 0.0)
    expected_slack = slack - delta_mu
    risk_pct = _miss_probability_pct(expected_slack, delta_sd)
    independent_risk_pct = _miss_probability_pct(expected_slack, independent_sd)
    p90_leg1_delay = leg1_delay_mean + Z_90 * sigma1

    return {
        "slack_mins": round(slack, 1),
        "expected_delay_difference_mins": round(delta_mu, 1),
        "expected_slack_mins": round(expected_slack, 1),
        "uncertainty_sd_mins": round(delta_sd, 1),
        "independent_uncertainty_sd_mins": round(independent_sd, 1),
        "risk_percentage": round(risk_pct, 1),
        "independent_risk_percentage": round(independent_risk_pct, 1),
        "delay_correlation": round(delay_correlation, 2),
        "p90_leg1_delay_mins": round(p90_leg1_delay, 1),
        "sigma1_mins": round(sigma1, 1),
        "sigma2_mins": round(sigma2, 1),
    }
