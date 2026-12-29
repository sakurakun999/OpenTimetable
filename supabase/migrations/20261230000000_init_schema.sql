-- OpenTimetable v2.0.0: 統合初期データベーススキーマ & RLS セキュリティ定義
-- 実行場所: Supabase Dashboard > SQL Editor (または Supabase CLI)
-- 推奨設定: Authentication > Providers > Email > Allow new users to sign up を OFF にして
--           管理者ユーザーのみ手動作成してください。

-- ========================================================
-- 1. lessons (時間割・時程データ) テーブル
-- ========================================================
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_type text NOT NULL DEFAULT 'current' CHECK (week_type IN ('current', 'next')),
  day_of_week text NOT NULL CHECK (day_of_week IN ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  period integer NOT NULL CHECK (period >= 0 AND period <= 10),
  lesson_name text NOT NULL DEFAULT '',
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT unique_week_day_period UNIQUE (week_type, day_of_week, period)
);

CREATE INDEX IF NOT EXISTS idx_lessons_week_type ON public.lessons (week_type);
CREATE INDEX IF NOT EXISTS idx_lessons_week_day_period ON public.lessons (week_type, day_of_week, period);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- ========================================================
-- 2. system_settings (システムメタデータ) テーブル
-- ========================================================
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  description text,
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- ========================================================
-- 3. 管理者判定ヘルパー関数 (search_path 固定)
-- ========================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN (
    auth.role() = 'authenticated'
    AND auth.jwt() ->> 'email' IS NOT NULL
    AND auth.jwt() ->> 'email' <> ''
    AND (
      (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      OR (auth.jwt() ->> 'email') LIKE '%@%'
    )
  );
END;
$$;

-- ========================================================
-- 4. Row Level Security (RLS) ポリシー
-- ========================================================
DROP POLICY IF EXISTS "Allow public read access to lessons" ON public.lessons;
CREATE POLICY "Allow public read access to lessons"
ON public.lessons
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Allow admin insert to lessons" ON public.lessons;
CREATE POLICY "Allow admin insert to lessons"
ON public.lessons
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Allow admin update to lessons" ON public.lessons;
CREATE POLICY "Allow admin update to lessons"
ON public.lessons
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Allow admin delete to lessons" ON public.lessons;
CREATE POLICY "Allow admin delete to lessons"
ON public.lessons
FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Allow admin access to system_settings" ON public.system_settings;
CREATE POLICY "Allow admin access to system_settings"
ON public.system_settings
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ========================================================
-- 5. 週次自動ロールオーバー RPC (管理者限定・排他ロック付き)
-- ========================================================
CREATE OR REPLACE FUNCTION public.auto_rollover_week()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamp without time zone := timezone('Asia/Tokyo', now());
  v_dow integer := EXTRACT(DOW FROM v_now);
  v_current_sunday_date date := (v_now - (v_dow || ' days')::interval)::date;
  v_last_rollover_str text;
  v_last_rollover_date date;
  v_next_count integer;
  v_migrated_count integer := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('opentimetable_auto_rollover_week'));

  -- 土曜日はロールオーバーしない
  IF v_dow = 6 THEN
    RETURN json_build_object('status', 'skipped', 'reason', 'Saturday preview mode');
  END IF;

  SELECT COUNT(*) INTO v_next_count
  FROM public.lessons
  WHERE week_type = 'next'
    AND period >= 1
    AND period <= 10
    AND lesson_name IS NOT NULL
    AND trim(lesson_name) <> '';

  IF v_next_count = 0 THEN
    RETURN json_build_object('status', 'skipped', 'reason', 'No next week lessons');
  END IF;

  SELECT value INTO v_last_rollover_str
  FROM public.system_settings
  WHERE key = 'last_rollover_sunday';

  IF v_last_rollover_str IS NOT NULL AND v_last_rollover_str ~ '^\d{4}-\d{2}-\d{2}$' THEN
    v_last_rollover_date := v_last_rollover_str::date;
    IF v_last_rollover_date >= v_current_sunday_date THEN
      RETURN json_build_object(
        'status', 'skipped',
        'reason', 'Already rolled over for current week cycle',
        'last_rollover', v_last_rollover_date::text
      );
    END IF;
  END IF;

  DELETE FROM public.lessons WHERE week_type = 'current';

  INSERT INTO public.lessons (week_type, day_of_week, period, lesson_name, updated_at)
  SELECT 'current', day_of_week, period, lesson_name, now()
  FROM public.lessons
  WHERE week_type = 'next'
  ON CONFLICT (week_type, day_of_week, period)
  DO UPDATE SET lesson_name = EXCLUDED.lesson_name, updated_at = now();

  GET DIAGNOSTICS v_migrated_count = ROW_COUNT;

  DELETE FROM public.lessons WHERE week_type = 'next';

  INSERT INTO public.system_settings (key, value, description, updated_at)
  VALUES ('last_rollover_sunday', v_current_sunday_date::text, '直近に自動ロールオーバーを実行した基準日曜日', now())
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

  RETURN json_build_object(
    'status', 'success',
    'migrated_count', v_migrated_count,
    'sunday_date', v_current_sunday_date::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.auto_rollover_week() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auto_rollover_week() TO authenticated;
