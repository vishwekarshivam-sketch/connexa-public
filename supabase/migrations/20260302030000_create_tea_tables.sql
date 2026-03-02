CREATE TABLE IF NOT EXISTS public.tea_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_anonymous boolean NOT NULL DEFAULT false,
  content text NOT NULL,
  media_url text,
  media_type text CHECK (media_type IN ('image', 'gif')),
  hot_score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'removed'))
);

ALTER TABLE public.tea_posts ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS tea_posts_status_hot_score_idx
  ON public.tea_posts (status, hot_score DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tea_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.tea_posts(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_anonymous boolean NOT NULL DEFAULT false,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'removed'))
);

ALTER TABLE public.tea_comments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS tea_comments_post_created_idx
  ON public.tea_comments (post_id, created_at);

CREATE TABLE IF NOT EXISTS public.tea_votes (
  post_id uuid NOT NULL REFERENCES public.tea_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vote smallint NOT NULL CHECK (vote = 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

ALTER TABLE public.tea_votes ENABLE ROW LEVEL SECURITY;
