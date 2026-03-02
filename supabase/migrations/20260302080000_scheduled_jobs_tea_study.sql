-- Recompute hot scores with time-decay for active tea posts
CREATE OR REPLACE FUNCTION public.recompute_tea_hot_scores()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Apply 5% decay every 2h for active posts older than 6h
  UPDATE public.tea_posts
  SET hot_score = GREATEST(0, FLOOR(hot_score * 0.95))
  WHERE status = 'active'
    AND created_at < now() - interval '6 hours';
END;
$$;

-- Schedule: every 2 hours
SELECT cron.schedule(
  'connexa_tea_hot_score_decay',
  '0 */2 * * *',
  $$SELECT public.recompute_tea_hot_scores()$$
);
