-- Business gets a fair-use ceiling instead of unlimited: follows above 1,000 a day risk a Depop flag.
update tier_limits
set limits = limits || '{"crosslists_per_month": 2000, "relists_per_month": 2000, "follows_per_day": 1000, "unfollows_per_day": 1000}'::jsonb
where tier_id = 'business' and effective_until is null;
