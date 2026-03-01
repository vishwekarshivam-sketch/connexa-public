import { NextResponse } from 'next/server'
import { buildPoolBundle, ensurePoolMembership, getPoolById, parseCharterInput, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const poolId = String(id || '').trim()

  const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
  if (membership.response) return membership.response

  const pool = await getPoolById(ctx.supabase, poolId)
  if (!pool) return NextResponse.json({ error: 'Pool not found' }, { status: 404 })

  if (membership.member?.role !== 'anchor') {
    return NextResponse.json({ error: 'Only the pool anchor can submit the charter' }, { status: 403 })
  }

  const input = parseCharterInput(await request.json())

  const payload: Record<string, unknown> = {
    charter_answers: input.answers,
  }

  if (input.complete && !pool.charter_completed_at) {
    payload.charter_completed_at = new Date().toISOString()
    if (pool.state === 'forming') payload.state = 'active'
  }

  const { error } = await ctx.supabase
    .from('study_pools')
    .update(payload)
    .eq('id', poolId)

  if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  return NextResponse.json(bundle, { status: 200 })
}
