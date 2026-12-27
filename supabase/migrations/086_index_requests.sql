-- Pages an admin has asked Google to index, ticked off on /admin/search. No user data.
CREATE TABLE IF NOT EXISTS public.index_requests (
  url TEXT PRIMARY KEY,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.index_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage index requests" ON public.index_requests;
CREATE POLICY "Admins manage index requests"
  ON public.index_requests FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.index_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.index_requests TO authenticated;
