import { NextResponse } from 'next/server'
import {
  buildPoolBundle,
  ensurePoolMembership,
  getPoolById,
  parsePoolLifecycleTarget,
  requirePoolBContext,
  safeDbError,
} from '@/lib/pool-b-server'
import { validateLifecycleTransition } from '@/lib/pool-b'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const poolId = String(id || '').trim()
  if (!poolId) return NextResponse.json({ error: 'pool id is required' }, { status: 400 })

  const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
  if (membership.response) return membership.response

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  if (!bundle) return NextResponse.json({ error: 'Pool not found' }, { status: 404 })

  return NextResponse.json(bundle, { status: 200 })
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

  const targetState = parsePoolLifecycleTarget(await request.json())
  if (!targetState) return NextResponse.json({ error: 'Valid state is required' }, { status: 400 })

  if (!validateLifecycleTransition(pool.state, targetState)) {
    return NextResponse.json({ error: `Invalid lifecycle transition: ${pool.state} -> ${targetState}` }, { status: 400 })
  }

  if (membership.member?.role !== 'anchor' && !(pool.created_by === ctx.userId && pool.state === 'forming')) {
    return NextResponse.json({ error: 'Only pool anchor can transition state' }, { status: 403 })
  }

  const payload: Record<string, string | null> = { state: targetState }
  if (targetState === 'closed') payload.closed_at = new Date().toISOString()

  const { error } = await ctx.supabase
    .from('study_pools')
    .update(payload)
    .eq('id', poolId)

  if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  return NextResponse.json(bundle, { status: 200 })
}
