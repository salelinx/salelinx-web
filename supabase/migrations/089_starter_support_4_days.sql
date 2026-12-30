-- The trial row carries Starter's support time, so both move together.
update tier_limits
set limits = limits || '{"support_response_days": 4}'::jsonb
where tier_id in ('starter', 'trial') and effective_until is null;
