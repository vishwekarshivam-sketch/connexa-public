import { NextResponse } from 'next/server'
import { buildPoolBundle, ensurePoolMembership, getPoolById, refreshPoolStateByMembership, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const poolId = String(id || '').trim()

  const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
  if (membership.response) return membership.response

  const { error } = await ctx.supabase
    .from('pool_members')
    .update({
      status: 'left',
      left_at: new Date().toISOString(),
    })
    .eq('pool_id', poolId)
    .eq('user_id', ctx.userId)
    .eq('status', 'active')

  if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

  const pool = await getPoolById(ctx.supabase, poolId)
  if (pool) await refreshPoolStateByMembership(ctx.supabase, pool)

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  return NextResponse.json({ ok: true, pool: bundle }, { status: 200 })
}
