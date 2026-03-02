import type { SupabaseClient } from '@supabase/supabase-js'

const STRIKE_BAN_THRESHOLD = 3

/**
 * Returns true if the user is currently banned.
 * Uses service_role client — bypasses RLS on moderation_strikes.
 */
export async function checkUserBanned(
  userId: string,
  supabase: SupabaseClient,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('moderation_strikes')
    .select('is_banned')
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !data) return false
  return data.is_banned === true
}

/**
 * Increments strike count for a user and bans them if threshold reached.
 * Uses service_role client — bypasses RLS on moderation_strikes.
 */
export async function evaluateAndWriteStrike(
  userId: string,
  reason: string,
  supabase: SupabaseClient,
): Promise<{ warned: boolean; banned: boolean }> {
  // Fetch existing record
  const { data: existing } = await supabase
    .from('moderation_strikes')
    .select('strikes, is_banned')
    .eq('user_id', userId)
    .maybeSingle()

  const currentStrikes = existing?.strikes ?? 0
  const newStrikes = currentStrikes + 1
  const isBanned = newStrikes >= STRIKE_BAN_THRESHOLD

  const { error } = await supabase
    .from('moderation_strikes')
    .upsert(
      {
        user_id: userId,
        strikes: newStrikes,
        last_reason: reason,
        is_banned: isBanned,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )

  if (error) {
    throw new Error(`Failed to write moderation strike: ${error.message}`)
  }

  return { warned: !isBanned, banned: isBanned }
}
