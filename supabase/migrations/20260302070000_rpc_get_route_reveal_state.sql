CREATE OR REPLACE FUNCTION public.rpc_get_route_reveal_state(p_match_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_route_reveal_state text;
  v_route_reveal_unlocked_at timestamptz;
BEGIN
  -- Verify caller is a participant of this match
  IF NOT EXISTS (
    SELECT 1 FROM public.matches
    WHERE id = p_match_id
      AND (user1 = auth.uid() OR user2 = auth.uid())
  ) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;

  SELECT route_reveal_state, route_reveal_unlocked_at
  INTO v_route_reveal_state, v_route_reveal_unlocked_at
  FROM public.matches
  WHERE id = p_match_id;

  RETURN jsonb_build_object(
    'route_reveal_state', v_route_reveal_state,
    'route_reveal_unlocked_at', v_route_reveal_unlocked_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.rpc_get_route_reveal_state(uuid) TO authenticated;
