import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ensurePoolMembership, requirePoolBContext } from '@/lib/pool-b-server'

type RouteContext = {
  params: Promise<{ id: string }>
}

type BossRow = {
  id: string
  pool_id: string
  title: string
  state: 'active' | 'defeated' | 'expired' | 'archived'
  target_points: number
  progress_points: number
  summoned_by: string
  summoned_at: string
  expires_at: string | null
  defeated_at: string | null
  closed_at: string | null
  meta: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

type BossInput = {
  action?: string
  title?: string
  targetPoints?: number
  durationHours?: number
  delta?: number
}

function toRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

async function parseBossInput(request: Request): Promise<BossInput> {
  try {
    return (await request.json()) as BossInput
  } catch {
    return {}
  }
}

function sanitizeTitle(value: unknown): string {
  return String(value || '').trim().slice(0, 120)
}

function clampTarget(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 100
  return Math.max(10, Math.min(1000, n))
}

function clampDurationHours(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 72
  return Math.max(1, Math.min(168, n))
}

function clampDelta(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 0
  return Math.max(1, Math.min(500, n))
}

async function getLatestBoss(poolId: string, supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('pool_boss_challenges')
    .select('*')
    .eq('pool_id', poolId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return { boss: (data || null) as BossRow | null, error }
}

async function expireIfNeeded(supabase: SupabaseClient, boss: BossRow | null) {
  if (!boss || boss.state !== 'active' || !boss.expires_at) return boss
  if (new Date(boss.expires_at).getTime() > Date.now()) return boss

  const { data } = await supabase
    .from('pool_boss_challenges')
    .update({
      state: 'expired',
      closed_at: new Date().toISOString(),
    })
    .eq('id', boss.id)
    .eq('state', 'active')
    .select('*')
    .maybeSingle()

  return (data || boss) as BossRow
}

export async function GET(_request: Request, context: RouteContext) {
  let poolId = ''
  try {
    const ctx = await requirePoolBContext()
    if (ctx instanceof NextResponse) return ctx

    const { id } = await context.params
    poolId = String(id || '').trim()
    if (!poolId) {
      console.warn('[pool-b/boss]', { status: 400, reason: 'missing_pool_id' })
      return NextResponse.json({ error: 'pool id is required' }, { status: 400 })
    }

    const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
    if (membership.response) return membership.response

    const fetched = await getLatestBoss(poolId, ctx.supabase)
    if (fetched.error) {
      console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), status: 400, reason: 'get_boss_failed' })
      return NextResponse.json({ error: fetched.error.message }, { status: 400 })
    }
    const boss = await expireIfNeeded(ctx.supabase, fetched.boss)
    return NextResponse.json({ boss }, { status: 200 })
  } catch (error) {
    console.error('Pool B boss GET failed', { poolId, error })
    return NextResponse.json({ error: 'Internal boss GET error' }, { status: 500 })
  }
}

export async function POST(request: Request, context: RouteContext) {
  let poolId = ''
  let action = ''
  try {
    const ctx = await requirePoolBContext()
    if (ctx instanceof NextResponse) return ctx

    const { id } = await context.params
    poolId = String(id || '').trim()
    if (!poolId) {
      console.warn('[pool-b/boss]', { status: 400, reason: 'missing_pool_id' })
      return NextResponse.json({ error: 'pool id is required' }, { status: 400 })
    }

    const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
    if (membership.response) return membership.response

    const body = await parseBossInput(request)
    action = String(body.action || '').trim()
    const role = membership.member?.role || ''

    const latest = await getLatestBoss(poolId, ctx.supabase)
    if (latest.error) {
      console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'get_boss_failed' })
      return NextResponse.json({ error: latest.error.message }, { status: 400 })
    }
    const currentBoss = await expireIfNeeded(ctx.supabase, latest.boss)

    if (action === 'summon') {
      if (role !== 'anchor') {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 403, reason: 'not_anchor' })
        return NextResponse.json({ error: 'Only the anchor can summon a boss.' }, { status: 403 })
      }

      if (currentBoss?.state === 'active') {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 409, reason: 'boss_already_active' })
        return NextResponse.json({ error: 'An active boss already exists for this pool.' }, { status: 409 })
      }

      const title = sanitizeTitle(body.title)
      if (title.length < 3) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'title_too_short' })
        return NextResponse.json({ error: 'Boss title must be at least 3 characters.' }, { status: 400 })
      }

      const targetPoints = clampTarget(body.targetPoints)
      const durationHours = clampDurationHours(body.durationHours)
      const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString()

      const { data, error } = await ctx.supabase
        .from('pool_boss_challenges')
        .insert({
          pool_id: poolId,
          title,
          state: 'active',
          target_points: targetPoints,
          progress_points: 0,
          summoned_by: ctx.userId,
          summoned_at: new Date().toISOString(),
          expires_at: expiresAt,
          meta: {
            summoned_note: 'anchor_summoned',
          },
        })
        .select('*')
        .single()

      if (error || !data) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'summon_insert_failed' })
        return NextResponse.json({ error: error?.message || 'Could not summon boss.' }, { status: 400 })
      }
      return NextResponse.json({ boss: data as BossRow }, { status: 201 })
    }

    if (action === 'progress') {
      if (!currentBoss || currentBoss.state !== 'active') {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'no_active_boss' })
        return NextResponse.json({ error: 'No active boss to update.' }, { status: 400 })
      }

      const delta = clampDelta(body.delta)
      if (delta <= 0) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'invalid_delta' })
        return NextResponse.json({ error: 'Progress delta must be at least 1.' }, { status: 400 })
      }

      const nextProgress = Math.min(currentBoss.target_points, currentBoss.progress_points + delta)
      const defeated = nextProgress >= currentBoss.target_points

      const { data, error } = await ctx.supabase
        .from('pool_boss_challenges')
        .update({
          progress_points: nextProgress,
          state: defeated ? 'defeated' : 'active',
          defeated_at: defeated ? new Date().toISOString() : null,
          closed_at: defeated ? new Date().toISOString() : null,
          meta: {
            ...toRecord(currentBoss.meta),
            last_delta: delta,
            last_updated_by: ctx.userId,
            last_updated_at: new Date().toISOString(),
          },
        })
        .eq('id', currentBoss.id)
        .select('*')
        .single()

      if (error || !data) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'progress_update_failed' })
        return NextResponse.json({ error: error?.message || 'Could not update boss progress.' }, { status: 400 })
      }
      return NextResponse.json({ boss: data as BossRow }, { status: 200 })
    }

    if (action === 'close' || action === 'archive') {
      if (role !== 'anchor') {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 403, reason: 'not_anchor' })
        return NextResponse.json({ error: 'Only the anchor can close or archive boss state.' }, { status: 403 })
      }
      if (!currentBoss) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 404, reason: 'no_boss_record' })
        return NextResponse.json({ error: 'No boss record found.' }, { status: 404 })
      }

      const { data, error } = await ctx.supabase
        .from('pool_boss_challenges')
        .update({
          state: 'archived',
          closed_at: new Date().toISOString(),
        })
        .eq('id', currentBoss.id)
        .select('*')
        .single()

      if (error || !data) {
        console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'archive_failed' })
        return NextResponse.json({ error: error?.message || 'Could not archive boss.' }, { status: 400 })
      }
      return NextResponse.json({ boss: data as BossRow }, { status: 200 })
    }

    console.warn('[pool-b/boss]', { poolId, userId: ctx.userId.slice(0, 8), action, status: 400, reason: 'unsupported_action' })
    return NextResponse.json({ error: 'Unsupported boss action.' }, { status: 400 })
  } catch (error) {
    console.error('Pool B boss POST failed', { poolId, action, error })
    return NextResponse.json({ error: 'Internal boss POST error' }, { status: 500 })
  }
}
