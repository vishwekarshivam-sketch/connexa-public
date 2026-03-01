import { NextResponse } from 'next/server'
import { requirePoolBContext, parsePoolCreateInput, buildPoolBundle, safeDbError } from '@/lib/pool-b-server'

export async function GET() {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { supabase, userId } = ctx

  const { data: memberships } = await supabase
    .from('pool_members')
    .select('pool_id, status, joined_at')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('joined_at', { ascending: false })
    .limit(8)

  const poolIds = (memberships || []).map((row: { pool_id: string }) => row.pool_id)
  if (poolIds.length === 0) return NextResponse.json({ pools: [] }, { status: 200 })

  const bundles = await Promise.all(poolIds.map((poolId) => buildPoolBundle(supabase, poolId)))

  return NextResponse.json({ pools: bundles.filter(Boolean) }, { status: 200 })
}

export async function POST(request: Request) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { supabase, userId } = ctx
  const input = parsePoolCreateInput(await request.json())

  if (!input.name || input.name.length < 3) {
    return NextResponse.json({ error: 'Pool name must be at least 3 characters.' }, { status: 400 })
  }

  const { count: activeMembershipCount } = await supabase
    .from('pool_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'active')

  if ((activeMembershipCount || 0) >= 3) {
    return NextResponse.json({ error: 'You are already in the maximum number of active pools.' }, { status: 400 })
  }

  const { data: created, error: poolError } = await supabase
    .from('study_pools')
    .insert({
      name: input.name,
      max_members: input.maxMembers,
      created_by: userId,
      state: 'forming',
    })
    .select('*')
    .single()

  if (poolError || !created) {
    if (poolError) {
      console.error('[pool-b/pools:create] study_pools insert failed', poolError)
    }
    return NextResponse.json({ error: safeDbError(poolError, 'Could not create pool.') }, { status: 400 })
  }

  const { error: memberError } = await supabase
    .from('pool_members')
    .insert({
      pool_id: created.id,
      user_id: userId,
      role: 'anchor',
      status: 'active',
    })

  if (memberError) {
    console.error('[pool-b/pools:create] pool_members insert failed', memberError)
    return NextResponse.json({ error: safeDbError(memberError) }, { status: 400 })
  }

  const bundle = await buildPoolBundle(supabase, created.id)
  return NextResponse.json({ pool: bundle }, { status: 201 })
}
