import { NextResponse } from 'next/server'
import { buildPoolBundle, ensurePoolMembership, getPoolById, parseRoleAssignInput, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'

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

  const input = parseRoleAssignInput(await request.json())

  if (!input.targetUserId || !input.role) {
    return NextResponse.json({ error: 'A valid userId UUID and role are required' }, { status: 400 })
  }

  const isRoleAdmin = membership.member?.role === 'anchor' || (pool.created_by === ctx.userId && pool.state === 'forming')
  if (!isRoleAdmin) {
    return NextResponse.json({ error: 'Only anchor can assign roles' }, { status: 403 })
  }

  const { error } = await ctx.supabase
    .from('pool_members')
    .update({ role: input.role })
    .eq('pool_id', poolId)
    .eq('user_id', input.targetUserId)
    .eq('status', 'active')

  if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

  const bundle = await buildPoolBundle(ctx.supabase, poolId)
  return NextResponse.json(bundle, { status: 200 })
}
