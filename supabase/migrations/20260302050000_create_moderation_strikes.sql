CREATE TABLE IF NOT EXISTS public.moderation_strikes (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  strikes integer NOT NULL DEFAULT 0 CHECK (strikes >= 0),
  last_reason text,
  is_banned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.moderation_strikes ENABLE ROW LEVEL SECURITY;
-- No user-facing SELECT policy — only service_role reads/writes (bypasses RLS)
