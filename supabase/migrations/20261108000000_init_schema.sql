-- OpenTimetable: 初期データベーススキーマ & RLS セキュリティポリシー定義
-- 実行場所: Supabase Dashboard > SQL Editor (または Supabase CLI)
-- 対象: PostgreSQL (Supabase)

-- 拡張機能 pgcrypto の有効化（SHA-256ダイジェスト計算用）
CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

-- RLS 有効化
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- 閲覧ポリシー: 一般公開（未認証・認証済み全ユーザーに許可）
CREATE POLICY "Allow public read access to lessons"
ON public.lessons
FOR SELECT
TO anon, authenticated
USING (true);

-- 管理者判定ヘルパー関数
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN (
    auth.role() = 'authenticated'
    AND auth.jwt() ->> 'email' IS NOT NULL
    AND auth.jwt() ->> 'email' != ''
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 管理者書き込みポリシー (Supabase Auth ログインユーザー)
CREATE POLICY "Allow admin insert to lessons"
ON public.lessons
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Allow admin update to lessons"
ON public.lessons
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Allow admin delete to lessons"
ON public.lessons
FOR DELETE
TO authenticated
USING (public.is_admin());

-- ========================================================
-- 2. system_settings (システム設定・APIキーハッシュ管理) テーブル
-- ========================================================
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  description text,
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated access to system_settings"
ON public.system_settings
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- APIキー検証関数 (SHA-256暗号学的ハッシュ照合・平文非保持)
CREATE OR REPLACE FUNCTION public.is_valid_api_key()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_key text;
  v_key_hash text;
BEGIN
  v_raw_key := nullif(current_setting('request.headers', true), '')::json->>'x-api-key';
  IF v_raw_key IS NULL OR v_raw_key = '' THEN
    RETURN false;
  END IF;

  v_key_hash := encode(digest(v_raw_key, 'sha256'), 'hex');

  RETURN EXISTS (
    SELECT 1 FROM public.system_settings
    WHERE key = 'admin_api_key_hash'
      AND value = v_key_hash
  );
END;
$$;

-- 外部連携APIキーによる lessons テーブルへの書き込みポリシー (x-api-key ヘッダー経由)
CREATE POLICY "Allow api_key insert to lessons"
ON public.lessons
FOR INSERT
TO anon
WITH CHECK (public.is_valid_api_key());

CREATE POLICY "Allow api_key update to lessons"
ON public.lessons
FOR UPDATE
TO anon
USING (public.is_valid_api_key())
WITH CHECK (public.is_valid_api_key());

CREATE POLICY "Allow api_key delete to lessons"
ON public.lessons
FOR DELETE
TO anon
USING (public.is_valid_api_key());

-- ========================================================
-- 3. sync_audit_logs (同期監査ログ) テーブル
-- ========================================================
CREATE TABLE IF NOT EXISTS public.sync_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL CHECK (status IN ('success', 'failed', 'blocked')),
  week_type text CHECK (week_type IN ('current', 'next', 'all')),
  lessons_count integer DEFAULT 0,
  client_ip text,
  user_agent text,
  error_message text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sync_audit_logs_created_at ON public.sync_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sync_audit_logs_status ON public.sync_audit_logs (status);

ALTER TABLE public.sync_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow admin read sync_audit_logs"
ON public.sync_audit_logs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow system insert sync_audit_logs"
ON public.sync_audit_logs
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- ========================================================
-- 【初期設定】APIキーハッシュの登録例
-- 外部連携用APIキーを使用する場合、以下のように任意のAPIキーのSHA-256ハッシュ値を登録してください。
-- 例: キー文字列 'my_secret_token_123' のハッシュ値を登録する場合:
-- INSERT INTO public.system_settings (key, value, description)
-- VALUES ('admin_api_key_hash', encode(digest('my_secret_token_123', 'sha256'), 'hex'), '外部連携APIキーのSHA-256ハッシュ')
-- ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
-- ========================================================
