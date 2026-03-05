import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { parseUUID } from '@/lib/api-validation'

export type ChatRouteContext = {
  supabase: Awaited<ReturnType<typeof createServerClient>>
  admin: ReturnType<typeof createAdminClient>
  userId: string
}

export async function requireChatContext() {
  const supabase = await createServerClient()
  const admin = createAdminClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user?.id) return { error: 'Unauthorized' as const, context: null }
  return { error: null, context: { supabase, admin, userId: user.id } satisfies ChatRouteContext }
}

export async function requireChatMatchParticipant(context: ChatRouteContext, rawMatchId: unknown) {
  const matchId = parseUUID(rawMatchId)
  if (!matchId) return { error: 'matchId must be a valid UUID' as const, match: null, matchId: null }

  const { data: match } = await context.supabase
    .from('matches')
    .select('id, user1, user2, pool, status')
    .eq('id', matchId)
    .maybeSingle<{ id: string; user1: string; user2: string; pool: 'A' | 'B'; status: 'active' | 'closed' }>()

  if (!match) return { error: 'Match not found' as const, match: null, matchId }
  if (match.user1 !== context.userId && match.user2 !== context.userId) {
    return { error: 'Forbidden' as const, match: null, matchId }
  }

  return { error: null, match, matchId }
}

export function ensureVoiceStoragePath(matchId: string, storagePath: string) {
  return storagePath.startsWith(`match/${matchId}/`) && storagePath.endsWith('.webm')
}
