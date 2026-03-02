ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS match_mode text CHECK (match_mode IN ('ai', 'manual')),
  ADD COLUMN IF NOT EXISTS ai_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS avatar_profile jsonb NOT NULL DEFAULT '{}'::jsonb;
-- No GIN index: not yet queried with jsonb operators
