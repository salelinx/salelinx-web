-- Rating requests: ask specific users to rate SaleLinx out of five, with an
-- optional comment, inside their extension. Internal only: the answers are
-- read in /admin/reviews and are never shown on the site.
--
-- A request is an announcement of kind 'rating' (064_announcements.sql), so it
-- rides the same pipeline: specific users picked by email, a popup or banner
-- in the panel, a schedule, four languages and the announcement_signal push.
-- The extension draws five stars and a comment box under the title and text,
-- and sends the answer through submit_review().
--
-- Changes:
--   1. announcements.kind: 'message' (every existing row) or 'rating', fixed
--      when the row is created, plus a CHECK that keeps a rating request to
--      the shape the extension can draw.
--   2. review_responses: one answer per user per request.
--   3. active_announcements(p_kinds) returns kind, and returns rating
--      requests only to a caller that asks for them. Extension builds that
--      cannot draw stars call it with no arguments, which means messages
--      only, so they never show a request as a plain message with no way to
--      answer. It also leaves out a request the caller has already answered,
--      so the answer clears it from their other computers too.
--   4. admin_save_announcement() takes kind. A rating request must have
--      recipients, shows only as a banner or popup, never "always" (it needs
--      its close button), and has no buttons or image. Its body is 065's
--      otherwise.
--   5. submit_review(): the extension's one write.
--   6. prune_review_responses(): answers are kept for 24 months, pruned
--      nightly when pg_cron is there.
--
-- Personal data: review_responses holds the user id with the stars, the
-- comment, the extension version and the display language. It cascades on
-- account deletion, only admins can read it, and the export runbook includes
-- it (docs/GDPR.md). The comment is free text a user wrote: never log it.
-- An answer is not an admin action, so it writes no audit entry.
--
-- Apply by hand (supabase db query --linked -f), never db push. Re-runnable.
-- Apply it before the web deploy (the console reads announcements.kind) and
-- before the extension release that draws stars. Until that release a
-- request reaches nobody, since older builds never ask for one.

BEGIN;

-- =============================================================================
-- 1. announcements.kind
-- =============================================================================

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'message';

ALTER TABLE public.announcements
  DROP CONSTRAINT IF EXISTS announcements_kind_check,
  ADD CONSTRAINT announcements_kind_check CHECK (kind IN ('message', 'rating'));

-- A backstop for direct SQL edits; admin_save_announcement() answers with a
-- specific error first.
ALTER TABLE public.announcements
  DROP CONSTRAINT IF EXISTS announcements_rating_shape,
  ADD CONSTRAINT announcements_rating_shape CHECK (
    kind <> 'rating'
    OR (
      buttons = '[]'::jsonb
      AND image_path IS NULL
      AND placements <@ ARRAY['banner', 'popup']::TEXT[]
      AND frequency <> 'always'
      AND signed_in_only
    )
  );

-- =============================================================================
-- 2. review_responses - the answers
-- =============================================================================
-- One row per user per request (the primary key), written only by
-- submit_review(). Deleting a request deletes its answers; the console says
-- so before it deletes one. Only admins can read the table, through the
-- is_admin() policy, so the AAL2 requirement comes with it.

CREATE TABLE IF NOT EXISTS public.review_responses (
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  -- Trimmed, at most 500 characters, NULL when left blank.
  comment TEXT CHECK (comment IS NULL OR char_length(comment) BETWEEN 1 AND 500),
  -- The extension version and display language at the time of answering.
  version TEXT CHECK (version IS NULL OR version ~ '^[0-9]+(\.[0-9]+){0,3}$'),
  locale TEXT CHECK (locale IS NULL OR locale IN ('en', 'fr', 'es', 'de')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (announcement_id, user_id)
);

-- The cascade from auth.users and the user drawer look rows up by user.
CREATE INDEX IF NOT EXISTS review_responses_user_idx
  ON public.review_responses (user_id);

ALTER TABLE public.review_responses ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.review_responses FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.review_responses TO authenticated;

DROP POLICY IF EXISTS "review_responses admin read" ON public.review_responses;

CREATE POLICY "review_responses admin read"
  ON public.review_responses FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- =============================================================================
-- 3. active_announcements(p_kinds) - what the extension reads
-- =============================================================================
-- 064's function with a list of kinds the caller can draw. No argument (every
-- extension build before rating requests) means messages only. A rating
-- request is always targeted, so the recipient rule already limits it to the
-- people it is for; one the caller has answered is left out.

DROP FUNCTION IF EXISTS public.active_announcements();
DROP FUNCTION IF EXISTS public.active_announcements(TEXT[]);

CREATE FUNCTION public.active_announcements(
  p_kinds TEXT[] DEFAULT ARRAY['message']::TEXT[]
)
RETURNS TABLE (
  id UUID,
  kind TEXT,
  priority TEXT,
  theme TEXT,
  icon TEXT,
  emoji TEXT,
  title JSONB,
  body JSONB,
  image_path TEXT,
  buttons JSONB,
  placements TEXT[],
  frequency TEXT,
  audience_tiers TEXT[],
  audience_platforms TEXT[],
  audience_locales TEXT[],
  audience_tabs TEXT[],
  min_version TEXT,
  max_version TEXT,
  signed_in_only BOOLEAN,
  targeted BOOLEAN,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  revision INTEGER,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.kind, a.priority, a.theme, a.icon, a.emoji, a.title, a.body,
         a.image_path, a.buttons, a.placements, a.frequency,
         a.audience_tiers, a.audience_platforms, a.audience_locales,
         a.audience_tabs, a.min_version, a.max_version, a.signed_in_only,
         r.any_recipient, a.starts_at, a.ends_at, a.revision, a.updated_at
  FROM public.announcements a
  CROSS JOIN LATERAL (
    SELECT EXISTS (
      SELECT 1 FROM public.announcement_recipients x WHERE x.announcement_id = a.id
    ) AS any_recipient
  ) r
  WHERE (a.ends_at IS NULL OR a.ends_at > NOW())
    AND a.starts_at <= NOW() + INTERVAL '1 day'
    AND a.kind = ANY (COALESCE(p_kinds, ARRAY['message']::TEXT[]))
    AND (
      NOT r.any_recipient
      OR EXISTS (
        SELECT 1 FROM public.announcement_recipients x
        WHERE x.announcement_id = a.id AND x.user_id = auth.uid()
      )
    )
    AND NOT (
      a.kind = 'rating'
      AND EXISTS (
        SELECT 1 FROM public.review_responses v
        WHERE v.announcement_id = a.id AND v.user_id = auth.uid()
      )
    )
  ORDER BY a.starts_at, a.id;
$$;

REVOKE ALL ON FUNCTION public.active_announcements(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.active_announcements(TEXT[]) TO anon, authenticated;

-- =============================================================================
-- 4. admin_save_announcement() - now with kind
-- =============================================================================
-- p_data may carry kind ('message' when missing, so the announcements editor
-- is unchanged). Errors added: invalid_kind (an unknown kind, or an edit that
-- would change it) and no_recipients (a rating request for nobody). Same
-- signature, so the grants from 064 stay.

CREATE OR REPLACE FUNCTION public.admin_save_announcement(
  p_id UUID,
  p_is_new BOOLEAN,
  p_data JSONB,
  p_recipient_emails TEXT[],
  p_show_again BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c_tiers CONSTANT TEXT[] := ARRAY['trial', 'starter', 'pro', 'business', 'none'];
  c_platforms CONSTANT TEXT[] := ARRAY['depop', 'vinted', 'ebay'];
  c_locales CONSTANT TEXT[] := ARRAY['en', 'fr', 'es', 'de'];
  c_placements CONSTANT TEXT[] := ARRAY['banner', 'popup', 'launcher', 'login', 'badge', 'toolbar'];
  c_themes CONSTANT TEXT[] := ARRAY['blue', 'green', 'purple', 'amber', 'red', 'grey'];
  c_icons CONSTANT TEXT[] := ARRAY[
    'none', 'info', 'warning', 'alert', 'megaphone', 'sparkles', 'gift',
    'lightbulb', 'wrench', 'bell', 'star', 'heart'
  ];
  c_version CONSTANT TEXT := '^[0-9]+(\.[0-9]+){0,3}$';
  v_data JSONB := COALESCE(p_data, '{}'::jsonb);
  v_kind TEXT := COALESCE(v_data->>'kind', 'message');
  v_previous public.announcements%ROWTYPE;
  v_previous_count INTEGER := 0;
  v_exists BOOLEAN := FALSE;
  v_id UUID;
  v_priority TEXT := COALESCE(v_data->>'priority', 'normal');
  v_theme TEXT := COALESCE(v_data->>'theme', 'blue');
  v_icon TEXT := COALESCE(v_data->>'icon', 'info');
  v_emoji TEXT := NULLIF(btrim(COALESCE(v_data->>'emoji', ''), E' \t\r\n'), '');
  v_title JSONB;
  v_body JSONB;
  v_image TEXT := NULLIF(btrim(COALESCE(v_data->>'image_path', ''), E' \t\r\n'), '');
  v_buttons JSONB := '[]'::jsonb;
  v_button JSONB;
  v_label JSONB;
  v_url TEXT;
  v_placements TEXT[];
  v_frequency TEXT := COALESCE(v_data->>'frequency', 'until_closed');
  v_tiers TEXT[];
  v_platforms TEXT[];
  v_locales TEXT[];
  v_tabs TEXT[];
  v_min TEXT := NULLIF(btrim(COALESCE(v_data->>'min_version', ''), E' \t\r\n'), '');
  v_max TEXT := NULLIF(btrim(COALESCE(v_data->>'max_version', ''), E' \t\r\n'), '');
  v_signed_in_only BOOLEAN := COALESCE((v_data->>'signed_in_only')::BOOLEAN, FALSE);
  v_starts TIMESTAMPTZ;
  v_ends TIMESTAMPTZ;
  v_emails TEXT[];
  v_user_ids UUID[];
  v_unknown TEXT[];
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF v_kind NOT IN ('message', 'rating') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_kind');
  END IF;

  IF v_priority NOT IN ('normal', 'high', 'urgent') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_priority');
  END IF;

  IF NOT v_theme = ANY (c_themes) OR NOT v_icon = ANY (c_icons)
     OR (v_emoji IS NOT NULL
         AND (length(v_emoji) > 16 OR v_emoji ~ '[[:space:][:cntrl:]]')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_look');
  END IF;

  v_title := public.announcement_clean_text(v_data->'title', 120);
  IF v_title IS NULL OR NOT v_title ? 'en' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_title');
  END IF;

  v_body := public.announcement_clean_text(v_data->'body', 600);
  IF v_body IS NULL OR NOT v_body ? 'en' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_body');
  END IF;

  -- The file must be in the bucket: a typo'd path would show a broken image
  -- to every user.
  IF v_image IS NOT NULL AND (
    length(v_image) > 200
    OR v_image !~ '^[a-z0-9][a-z0-9_.-]*(/[a-z0-9][a-z0-9_.-]*)*$'
    OR NOT EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = 'announcement-images' AND o.name = v_image
    )
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_image');
  END IF;

  -- Buttons: a list of at most two { label, url }. A button whose label is
  -- blank in every language and whose URL is blank is no button.
  IF v_data ? 'buttons' AND jsonb_typeof(v_data->'buttons') <> 'null' THEN
    IF jsonb_typeof(v_data->'buttons') <> 'array'
       OR jsonb_array_length(v_data->'buttons') > 2 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
    END IF;
    FOR v_button IN SELECT e FROM jsonb_array_elements(v_data->'buttons') e LOOP
      IF jsonb_typeof(v_button) <> 'object'
         OR (v_button - ARRAY['label', 'url']) <> '{}'::jsonb THEN
        RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
      END IF;
      IF v_button ? 'url' AND jsonb_typeof(v_button->'url') NOT IN ('string', 'null') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
      END IF;
      v_label := public.announcement_clean_text(COALESCE(v_button->'label', '{}'::jsonb), 40);
      v_url := NULLIF(btrim(COALESCE(v_button->>'url', ''), E' \t\r\n'), '');
      IF v_label IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
      END IF;
      CONTINUE WHEN v_label = '{}'::jsonb AND v_url IS NULL;
      IF NOT v_label ? 'en' OR v_url IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
      END IF;
      IF NOT public.announcement_cta_url_ok(v_url) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'invalid_button_url');
      END IF;
      v_buttons := v_buttons || jsonb_build_array(
        jsonb_build_object('label', v_label, 'url', v_url)
      );
    END LOOP;
  END IF;

  -- Lists are stored de-duplicated in a fixed order, so they do not depend on
  -- the order checkboxes were ticked in.
  v_placements := public.announcement_text_list(
    COALESCE(v_data->'placements', '["banner"]'::jsonb)
  );
  IF v_placements IS NULL OR cardinality(v_placements) = 0
     OR NOT v_placements <@ c_placements
     OR ('badge' = ANY (v_placements) AND NOT 'toolbar' = ANY (v_placements)) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_placements');
  END IF;
  SELECT array_agg(p ORDER BY array_position(c_placements, p))
  INTO v_placements FROM unnest(v_placements) p;

  IF v_frequency NOT IN ('until_closed', 'once', 'every_open', 'always') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_frequency');
  END IF;

  -- A rating request: the stars are its action, so no buttons or image; it
  -- shows only in the panel (banner or popup), which is where the extension
  -- draws stars; it always has a close button (Not now); and it is only ever
  -- for people signed in, since an answer belongs to an account.
  IF v_kind = 'rating' THEN
    IF v_buttons <> '[]'::jsonb THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_buttons');
    END IF;
    IF v_image IS NOT NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_image');
    END IF;
    IF NOT v_placements <@ ARRAY['banner', 'popup'] THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_placements');
    END IF;
    IF v_frequency = 'always' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_frequency');
    END IF;
    v_signed_in_only := TRUE;
  END IF;

  v_tiers := public.announcement_text_list(v_data->'audience_tiers');
  v_platforms := public.announcement_text_list(v_data->'audience_platforms');
  v_locales := public.announcement_text_list(v_data->'audience_locales');
  IF v_tiers IS NULL OR NOT v_tiers <@ c_tiers
     OR v_platforms IS NULL OR NOT v_platforms <@ c_platforms
     OR v_locales IS NULL OR NOT v_locales <@ c_locales THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_audience');
  END IF;
  SELECT COALESCE(array_agg(t ORDER BY array_position(c_tiers, t)), '{}')
  INTO v_tiers FROM unnest(v_tiers) t;
  SELECT COALESCE(array_agg(p ORDER BY array_position(c_platforms, p)), '{}')
  INTO v_platforms FROM unnest(v_platforms) p;
  SELECT COALESCE(array_agg(l ORDER BY array_position(c_locales, l)), '{}')
  INTO v_locales FROM unnest(v_locales) l;

  v_tabs := public.announcement_text_list(v_data->'audience_tabs');
  IF v_tabs IS NULL OR cardinality(v_tabs) > 30
     OR EXISTS (SELECT 1 FROM unnest(v_tabs) t WHERE t !~ '^[a-z]{2,30}$')
     OR (cardinality(v_tabs) > 0 AND NOT v_placements <@ ARRAY['banner', 'popup']) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_tabs');
  END IF;
  SELECT COALESCE(array_agg(t ORDER BY t), '{}') INTO v_tabs FROM unnest(v_tabs) t;

  IF (v_min IS NOT NULL AND v_min !~ c_version)
     OR (v_max IS NOT NULL AND v_max !~ c_version) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_version');
  END IF;
  -- Compared as four numbers, padded with zeros, so 1.6 = 1.6.0 and
  -- 1.10 > 1.9. A range with nobody in it is a mistake, not an audience.
  IF v_min IS NOT NULL AND v_max IS NOT NULL
     AND (string_to_array(v_min, '.')::NUMERIC[] || ARRAY[0, 0, 0]::NUMERIC[])[1:4]
       > (string_to_array(v_max, '.')::NUMERIC[] || ARRAY[0, 0, 0]::NUMERIC[])[1:4] THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_version');
  END IF;

  BEGIN
    v_starts := COALESCE(NULLIF(v_data->>'starts_at', '')::TIMESTAMPTZ, NOW());
    v_ends := NULLIF(v_data->>'ends_at', '')::TIMESTAMPTZ;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_schedule');
  END;
  IF v_ends IS NOT NULL AND v_ends <= v_starts THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_schedule');
  END IF;

  -- Recipients by email, matched without regard to case.
  SELECT COALESCE(array_agg(DISTINCT lower(btrim(e))), '{}')
  INTO v_emails
  FROM unnest(COALESCE(p_recipient_emails, '{}')) e
  WHERE btrim(e) <> '';
  IF cardinality(v_emails) > 1000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'too_many_recipients');
  END IF;
  SELECT COALESCE(array_agg(u.id), '{}')
  INTO v_user_ids
  FROM auth.users u
  WHERE lower(u.email) = ANY (v_emails);
  SELECT COALESCE(array_agg(e ORDER BY e), '{}')
  INTO v_unknown
  FROM unnest(v_emails) e
  WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE lower(u.email) = e);
  IF cardinality(v_unknown) > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unknown_recipients', 'emails', to_jsonb(v_unknown));
  END IF;
  -- submit_review() accepts an answer only from a recipient, so a rating
  -- request with nobody on it could never be answered.
  IF v_kind = 'rating' AND cardinality(v_user_ids) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_recipients');
  END IF;

  IF p_is_new THEN
    v_id := COALESCE(p_id, gen_random_uuid());
    IF EXISTS (SELECT 1 FROM public.announcements WHERE id = v_id) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'id_taken');
    END IF;
  ELSE
    SELECT * INTO v_previous FROM public.announcements WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'error', 'not_found');
    END IF;
    -- The kind is fixed when the row is created: the extension keys what it
    -- has drawn and answered on the id.
    IF v_previous.kind <> v_kind THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid_kind');
    END IF;
    v_exists := TRUE;
    v_id := p_id;
    SELECT count(*) INTO v_previous_count
    FROM public.announcement_recipients WHERE announcement_id = v_id;
  END IF;

  IF v_exists THEN
    UPDATE public.announcements
    SET priority = v_priority,
        theme = v_theme,
        icon = v_icon,
        emoji = v_emoji,
        title = v_title,
        body = v_body,
        image_path = v_image,
        buttons = v_buttons,
        placements = v_placements,
        frequency = v_frequency,
        audience_tiers = v_tiers,
        audience_platforms = v_platforms,
        audience_locales = v_locales,
        audience_tabs = v_tabs,
        min_version = v_min,
        max_version = v_max,
        signed_in_only = v_signed_in_only,
        starts_at = v_starts,
        ends_at = v_ends,
        revision = revision + CASE WHEN COALESCE(p_show_again, FALSE) THEN 1 ELSE 0 END,
        updated_at = NOW()
    WHERE id = v_id;
  ELSE
    INSERT INTO public.announcements (
      id, kind, priority, theme, icon, emoji, title, body, image_path, buttons,
      placements, frequency, audience_tiers, audience_platforms,
      audience_locales, audience_tabs, min_version, max_version,
      signed_in_only, starts_at, ends_at, created_by
    )
    VALUES (
      v_id, v_kind, v_priority, v_theme, v_icon, v_emoji, v_title, v_body, v_image,
      v_buttons, v_placements, v_frequency, v_tiers, v_platforms, v_locales,
      v_tabs, v_min, v_max, v_signed_in_only, v_starts, v_ends, auth.uid()
    );
  END IF;

  -- Replace the recipient list, touching only what changed so an unchanged
  -- list does not push a refetch to every install.
  DELETE FROM public.announcement_recipients
  WHERE announcement_id = v_id AND NOT user_id = ANY (v_user_ids);
  INSERT INTO public.announcement_recipients (announcement_id, user_id)
  SELECT v_id, uid FROM unnest(v_user_ids) uid
  ON CONFLICT DO NOTHING;

  PERFORM public.log_admin_action(
    CASE WHEN v_exists THEN 'announcement.update' ELSE 'announcement.create' END,
    'announcements',
    v_id::TEXT,
    jsonb_build_object(
      'old', CASE WHEN v_exists THEN to_jsonb(v_previous) - 'created_by' ELSE NULL END,
      'new', (SELECT to_jsonb(a) - 'created_by' FROM public.announcements a WHERE a.id = v_id),
      'recipients', jsonb_build_object(
        'before', v_previous_count,
        'after', cardinality(v_user_ids)
      ),
      'show_again', v_exists AND COALESCE(p_show_again, FALSE)
    )
  );

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

-- =============================================================================
-- 5. submit_review() - the extension's write
-- =============================================================================
-- Records the signed-in caller's answer to a rating request: stars 1 to 5 and
-- an optional comment. Accepted only while the request is live and only from
-- someone it was sent to; anything else answers not_found, so the reply never
-- says whether a request exists. One answer per request: a second answers
-- already_answered and changes nothing, which the extension treats as done.
--
-- The comment is tidied here rather than refused: line breaks kept, other
-- control characters removed, trimmed, cut to 500 characters, NULL when
-- blank. The version and language are dropped (NULL) rather than refused when
-- they do not look right, since the answer matters more than either.
--
-- Returns {ok: true} or {ok: false, error} with not_signed_in,
-- invalid_rating, not_found or already_answered.

CREATE OR REPLACE FUNCTION public.submit_review(
  p_announcement_id UUID,
  p_rating INTEGER,
  p_comment TEXT DEFAULT NULL,
  p_version TEXT DEFAULT NULL,
  p_locale TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_comment TEXT;
  v_version TEXT := btrim(COALESCE(p_version, ''));
  v_locale TEXT := btrim(COALESCE(p_locale, ''));
  v_inserted INTEGER;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_signed_in');
  END IF;

  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_rating');
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.announcements a
    JOIN public.announcement_recipients r
      ON r.announcement_id = a.id AND r.user_id = v_user
    WHERE a.id = p_announcement_id
      AND a.kind = 'rating'
      AND a.starts_at <= NOW()
      AND (a.ends_at IS NULL OR a.ends_at > NOW())
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  v_comment := replace(COALESCE(p_comment, ''), E'\r\n', E'\n');
  v_comment := regexp_replace(v_comment, E'[\\x01-\\x08\\x0B-\\x1F\\x7F]', '', 'g');
  v_comment := btrim(v_comment, E' \t\n');
  v_comment := NULLIF(btrim(left(v_comment, 500), E' \t\n'), '');

  IF v_version !~ '^[0-9]+(\.[0-9]+){0,3}$' OR length(v_version) > 20 THEN
    v_version := NULL;
  END IF;
  IF v_locale NOT IN ('en', 'fr', 'es', 'de') THEN
    v_locale := NULL;
  END IF;

  INSERT INTO public.review_responses (
    announcement_id, user_id, rating, comment, version, locale
  )
  VALUES (p_announcement_id, v_user, p_rating, v_comment, v_version, v_locale)
  ON CONFLICT (announcement_id, user_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  IF v_inserted = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_answered');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_review(UUID, INTEGER, TEXT, TEXT, TEXT)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_review(UUID, INTEGER, TEXT, TEXT, TEXT)
  TO authenticated;

-- =============================================================================
-- 6. prune_review_responses() - 24-month retention
-- =============================================================================

CREATE OR REPLACE FUNCTION public.prune_review_responses()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM public.review_responses
  WHERE created_at < NOW() - INTERVAL '24 months';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.prune_review_responses()
  FROM PUBLIC, anon, authenticated;

COMMIT;

-- Guarded, same pattern as 012: an unguarded cron.schedule fails the whole
-- migration on a database without pg_cron. Scheduling by the same name again
-- replaces the job, so re-running is safe.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'prune-review-responses',
      '35 3 * * *',
      'SELECT public.prune_review_responses()'
    );
  ELSE
    RAISE NOTICE 'pg_cron not available; schedule prune_review_responses() manually (see docs/GDPR.md)';
  END IF;
END;
$$;
