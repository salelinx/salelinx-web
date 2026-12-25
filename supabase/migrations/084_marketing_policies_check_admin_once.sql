-- The (SELECT ...) runs is_admin() once per query. Bare, it runs once per row.
ALTER POLICY "Admins can read marketing videos"
  ON public.marketing_videos USING ((SELECT public.is_admin()));
ALTER POLICY "Admins can read marketing video stats"
  ON public.marketing_video_stats USING ((SELECT public.is_admin()));
ALTER POLICY "Admins can read marketing account stats"
  ON public.marketing_account_stats USING ((SELECT public.is_admin()));
ALTER POLICY "Admins can read hourly video stats"
  ON public.marketing_video_hourly USING ((SELECT public.is_admin()));
ALTER POLICY "Admins can read social posts"
  ON public.social_posts USING ((SELECT public.is_admin()));
ALTER POLICY "Admins can read social post targets"
  ON public.social_post_targets USING ((SELECT public.is_admin()));
