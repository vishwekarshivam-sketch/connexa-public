import { NextResponse } from 'next/server'
import { ensurePoolMembership, requirePoolBContext } from '@/lib/pool-b-server'

type RouteContext = {
  params: Promise<{ id: string }>
}

type SessionRow = {
  id: string
  topic: string
  status: string
  planned_minutes: number
  declaration: string | null
  reflection: string | null
  close_reason: string | null
  started_at: string | null
  created_at: string
  updated_at: string
}

function weekBoundsUtc(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const offset = (start.getUTCDay() + 6) % 7
  start.setUTCDate(start.getUTCDate() - offset)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 7)
  return { start, end }
}

function trimText(value: string | null | undefined): string {
  return String(value || '').trim()
}

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const poolId = String(id || '').trim()
  if (!poolId) return NextResponse.json({ error: 'pool id is required' }, { status: 400 })

  const membership = await ensurePoolMembership(ctx.supabase, poolId, ctx.userId)
  if (membership.response) return membership.response

  const { start, end } = weekBoundsUtc()
  const startIso = start.toISOString()
  const endIso = end.toISOString()

  const { data: weeklyRows, error: weeklyError } = await ctx.supabase
    .from('pool_sessions')
    .select('id, topic, status, planned_minutes, declaration, reflection, close_reason, started_at, created_at, updated_at')
    .eq('pool_id', poolId)
    .gte('updated_at', startIso)
    .lt('updated_at', endIso)
    .order('updated_at', { ascending: false })

  if (weeklyError) return NextResponse.json({ error: weeklyError.message }, { status: 400 })

  const rows = (weeklyRows || []) as SessionRow[]
  const closedRows = rows.filter((row) => row.status === 'closed')
  const sessionsTouched = rows.length
  const sessionsClosed = closedRows.length
  const minutesClosed = closedRows.reduce((sum, row) => sum + Number(row.planned_minutes || 0), 0)
  const declarationsLogged = rows.filter((row) => trimText(row.declaration).length > 0).length
  const reflectionsLogged = rows.filter((row) => trimText(row.reflection).length > 0).length
  const activeDays = new Set(
    closedRows.map((row) => {
      const base = row.started_at || row.created_at
      return base.slice(0, 10)
    }),
  ).size

  const sessionIds = rows.map((row) => row.id)
  let presencePulses = 0
  if (sessionIds.length > 0) {
    const { count } = await ctx.supabase
      .from('pool_session_presence')
      .select('id', { count: 'exact', head: true })
      .in('pool_session_id', sessionIds)
      .gte('updated_at', startIso)
      .lt('updated_at', endIso)
    presencePulses = count || 0
  }

  const { data: recentRows, error: recentError } = await ctx.supabase
    .from('pool_sessions')
    .select('id, topic, status, planned_minutes, declaration, reflection, close_reason, started_at, created_at, updated_at')
    .eq('pool_id', poolId)
    .in('status', ['closed', 'cancelled', 'expired'])
    .order('created_at', { ascending: false })
    .limit(5)

  if (recentError) return NextResponse.json({ error: recentError.message }, { status: 400 })

  return NextResponse.json(
    {
      week: {
        start: startIso,
        end: endIso,
      },
      stats: {
        sessions_touched: sessionsTouched,
        sessions_closed: sessionsClosed,
        focused_minutes: minutesClosed,
        declarations_logged: declarationsLogged,
        reflections_logged: reflectionsLogged,
        active_days: activeDays,
        presence_pulses: presencePulses,
        closure_rate: sessionsTouched > 0 ? Math.round((sessionsClosed / sessionsTouched) * 100) : 0,
      },
      recent_sessions: (recentRows || []) as SessionRow[],
    },
    { status: 200 },
  )
}
