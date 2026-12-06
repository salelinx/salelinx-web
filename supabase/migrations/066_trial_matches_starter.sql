-- The trial is 14 days of Starter: same features and limits.
update tier_limits t
set features = s.features, limits = s.limits
from tier_limits s
where t.tier_id = 'trial' and t.effective_until is null
  and s.tier_id = 'starter' and s.effective_until is null;
