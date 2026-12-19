// policies.cedar — generated from the constants in cedar_guard.py; all three forbid rules can fire independently
@id("negative-expected-slack")
forbid (principal, action == Action::"RecommendConnection", resource)
when { context.expected_slack_mins < 0 };

@id("high-miss-probability")
forbid (principal, action == Action::"RecommendConnection", resource)
when { context.risk_percentage >= 45 };

@id("stale-data-moderate-risk")
forbid (principal, action == Action::"RecommendConnection", resource)
when { context.max_leg_stale_mins > 30 && context.risk_percentage > 40 };

permit (principal, action == Action::"RecommendConnection", resource);
