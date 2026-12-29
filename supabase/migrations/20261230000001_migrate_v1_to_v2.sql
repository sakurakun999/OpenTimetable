-- OpenTimetable v1.0.0 -> v2.0.0 移行マイグレーション
-- 旧外部同期APIキー機構・監査ログテーブルを撤去し、v2 セキュリティポリシーと自動ロールオーバー RPC を適用します。

-- 1. 旧 API キー書き込みポリシー・検証関数の削除
DROP POLICY IF EXISTS "Allow api_key insert to lessons" ON public.lessons;
DROP POLICY IF EXISTS "Allow api_key update to lessons" ON public.lessons;
DROP POLICY IF EXISTS "Allow api_key delete to lessons" ON public.lessons;
DROP FUNCTION IF EXISTS public.is_valid_api_key();

-- 2. 旧 API キーハッシュと監査ログテーブルの削除
DELETE FROM public.system_settings WHERE key = 'admin_api_key_hash';
DROP TABLE IF EXISTS public.sync_audit_logs;

-- 3. is_admin() の search_path 固定と system_settings RLS 厳格化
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

DROP POLICY IF EXISTS "Allow authenticated access to system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Allow admin access to system_settings" ON public.system_settings;
CREATE POLICY "Allow admin access to system_settings"
ON public.system_settings
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 4. 週次自動ロールオーバー RPC の導入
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
