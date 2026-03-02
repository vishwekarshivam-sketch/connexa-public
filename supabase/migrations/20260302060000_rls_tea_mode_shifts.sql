-- ─── tea_posts RLS ────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "tea_posts_select_active" ON public.tea_posts;
CREATE POLICY "tea_posts_select_active"
ON public.tea_posts FOR SELECT
TO authenticated
USING (status = 'active');

DROP POLICY IF EXISTS "tea_posts_insert_own" ON public.tea_posts;
CREATE POLICY "tea_posts_insert_own"
ON public.tea_posts FOR INSERT
TO authenticated
WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "tea_posts_update_own" ON public.tea_posts;
CREATE POLICY "tea_posts_update_own"
ON public.tea_posts FOR UPDATE
TO authenticated
USING (author_id = auth.uid() AND status != 'removed');

DROP POLICY IF EXISTS "tea_posts_delete_own" ON public.tea_posts;
CREATE POLICY "tea_posts_delete_own"
ON public.tea_posts FOR DELETE
TO authenticated
USING (author_id = auth.uid());

-- ─── tea_comments RLS ─────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "tea_comments_select_active" ON public.tea_comments;
CREATE POLICY "tea_comments_select_active"
ON public.tea_comments FOR SELECT
TO authenticated
USING (status = 'active');

DROP POLICY IF EXISTS "tea_comments_insert_own" ON public.tea_comments;
CREATE POLICY "tea_comments_insert_own"
ON public.tea_comments FOR INSERT
TO authenticated
WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "tea_comments_delete_own" ON public.tea_comments;
CREATE POLICY "tea_comments_delete_own"
ON public.tea_comments FOR DELETE
TO authenticated
USING (author_id = auth.uid());

-- ─── tea_votes RLS ────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "tea_votes_select_authenticated" ON public.tea_votes;
CREATE POLICY "tea_votes_select_authenticated"
ON public.tea_votes FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "tea_votes_insert_own" ON public.tea_votes;
CREATE POLICY "tea_votes_insert_own"
ON public.tea_votes FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "tea_votes_update_own" ON public.tea_votes;
CREATE POLICY "tea_votes_update_own"
ON public.tea_votes FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ─── conversation_mode_shifts RLS ────────────────────────────────────────────

DROP POLICY IF EXISTS "mode_shifts_select_participant" ON public.conversation_mode_shifts;
CREATE POLICY "mode_shifts_select_participant"
ON public.conversation_mode_shifts FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.matches
    WHERE id = match_id
      AND (user1 = auth.uid() OR user2 = auth.uid())
  )
);

DROP POLICY IF EXISTS "mode_shifts_insert_participant" ON public.conversation_mode_shifts;
CREATE POLICY "mode_shifts_insert_participant"
ON public.conversation_mode_shifts FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.matches
    WHERE id = match_id
      AND (user1 = auth.uid() OR user2 = auth.uid())
  )
);

DROP POLICY IF EXISTS "mode_shifts_update_participant" ON public.conversation_mode_shifts;
CREATE POLICY "mode_shifts_update_participant"
ON public.conversation_mode_shifts FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.matches
    WHERE id = match_id
      AND (user1 = auth.uid() OR user2 = auth.uid())
  )
);
