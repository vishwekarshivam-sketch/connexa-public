import { NextResponse } from 'next/server'
import { buildPoolBundle, getPoolById, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const poolId = String(id || '').trim()

  const pool = await getPoolById(ctx.supabase, poolId)
  if (!pool) return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
  if (pool.state === 'closed') return NextResponse.json({ error: 'Pool is closed' }, { status: 400 })

  const { count: activeMembershipCount } = await ctx.supabase
    .from('pool_members')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', ctx.userId)
    .eq('status', 'active')

  if ((activeMembershipCount || 0) >= 3) {
    return NextResponse.json({ error: 'You are already in the maximum number of active pools.' }, { status: 400 })
  }

  const { data: alreadyMember } = await ctx.supabase
    .from('pool_members')
    .select('id')
    .eq('pool_id', poolId)
    .eq('user_id', ctx.userId)
    .eq('status', 'active')
    .maybeSingle<{ id: number }>()

  if (!alreadyMember) {
    const { error } = await ctx.supabase
      .from('pool_members')
      .insert({
        pool_id: poolId,
        user_id: ctx.userId,
        role: 'floater',
        status: 'active',
      })

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })
  }

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  return NextResponse.json(bundle, { status: 200 })
}
