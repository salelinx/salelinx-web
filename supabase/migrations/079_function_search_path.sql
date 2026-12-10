-- Pin search_path on the two functions the Supabase security advisor flags as
-- "Function Search Path Mutable" (lint 0011). Both only use built-ins from
-- pg_catalog, which is always searched, so an empty search_path changes
-- nothing they return; it only stops a caller's search_path from swapping in
-- a look-alike function or operator. Bodies and grants are untouched.
ALTER FUNCTION public.referral_display_name_problem(TEXT) SET search_path = '';
ALTER FUNCTION public.affiliate_hold() SET search_path = '';
