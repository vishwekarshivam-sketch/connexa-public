import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

type PoolMemberRow = {
  pool_id: string
  user_id: string
  role: string | null
  status: string | null
}

export type PoolBContext = {
  supabase: SupabaseClient
  userId: string
}

export async function requirePoolBContext(): Promise<PoolBContext | NextResponse> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return {
    supabase: supabase as unknown as SupabaseClient,
    userId: data.user.id,
  }
}

export async function ensurePoolMembership(
  supabase: SupabaseClient,
  poolId: string,
  userId: string,
): Promise<{ member: PoolMemberRow | null; response?: NextResponse }> {
  const { data, error } = await supabase
    .from('pool_members')
    .select('pool_id,user_id,role,status')
    .eq('pool_id', poolId)
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    return {
      member: null,
      response: NextResponse.json({ error: error.message }, { status: 400 }),
    }
  }

  const member = (data || null) as PoolMemberRow | null
  if (!member || member.status !== 'active') {
    return {
      member: null,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return { member }
}
