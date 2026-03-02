CREATE TABLE IF NOT EXISTS public.conversation_mode_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  from_user uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_mode text NOT NULL,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'declined', 'cancelled')),
  acted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.conversation_mode_shifts ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS conversation_mode_shifts_match_status_idx
  ON public.conversation_mode_shifts (match_id, status);

-- One active request per match enforced by partial unique index
CREATE UNIQUE INDEX IF NOT EXISTS conversation_mode_shifts_one_active_idx
  ON public.conversation_mode_shifts (match_id) WHERE status = 'requested';
