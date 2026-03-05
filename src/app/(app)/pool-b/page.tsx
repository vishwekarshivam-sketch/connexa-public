'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { useSFX } from '@/lib/sfx'
import {
  POOL_B_ROLES,
  streakBadgeLabel,
  type PoolBundle,
  type PoolMember,
  type PoolPresenceState,
  type PoolSessionParticipant,
} from '@/lib/pool-b'
import { PoolBAccentChip, PoolBGlassPanel, PoolBPillButton, PoolBRoleAvatar, PoolBSectionHeader } from '@/components/poolb'
import styles from './pool-b-room.module.css'

type WeeklyStats = {
  sessions_touched: number
  sessions_closed: number
  focused_minutes: number
  declarations_logged: number
  reflections_logged: number
  active_days: number
  presence_pulses: number
  closure_rate: number
}

type WeeklySession = {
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

type WeeklyPayload = {
  week: { start: string; end: string }
  stats: WeeklyStats
  recent_sessions: WeeklySession[]
}

type PoolBoss = {
  id: string
  pool_id: string
  title: string
  state: 'active' | 'defeated' | 'expired' | 'archived'
  target_points: number
  progress_points: number
  expires_at: string | null
  defeated_at: string | null
  closed_at: string | null
}

type CorridorVariant = 'active_session' | 'active_risk' | 'active_idle' | 'forming' | 'resting'

type RitualMode = 'monday_prompt' | 'midweek_readback' | 'sunday_reflection' | 'regular'

type ProfileLite = {
  id: string
  name: string | null
  photos: string[] | null
}

const CHARTER_QUESTIONS = [
  'What light are we protecting this week?',
  'How do we signal when we drift?',
  'What closure ritual do we keep after each session?',
] as const

function countdownLabel(autoCloseAt: string | null): string {
  if (!autoCloseAt) return '--:--'
  const ms = new Date(autoCloseAt).getTime() - Date.now()
  if (ms <= 0) return '00:00'
  const total = Math.floor(ms / 1000)
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

function roleTitle(role: PoolMember['role']): string {
  if (role === 'anchor') return 'Anchor'
  if (role === 'scout') return 'Scout'
  if (role === 'timekeeper') return 'Timekeeper'
  return 'Floater'
}

function flameTier(count: number): 'dim' | 'warm' | 'bright' | 'blaze' {
  if (count >= 30) return 'blaze'
  if (count >= 14) return 'bright'
  if (count >= 7) return 'warm'
  return 'dim'
}

function corridorVariant(pool: PoolBundle): CorridorVariant {
  const session = pool.currentSession
  if (session && (session.status === 'active' || session.status === 'proposed')) return 'active_session'
  if (pool.pool.state === 'forming') return 'forming'
  if (pool.pool.state === 'resting') return 'resting'
  if (pool.streak.atRisk) return 'active_risk'
  return 'active_idle'
}

function corridorRank(variant: CorridorVariant): number {
  if (variant === 'active_session') return 0
  if (variant === 'active_risk') return 1
  if (variant === 'active_idle') return 2
  if (variant === 'forming') return 3
  return 4
}

function ritualModeForToday(): RitualMode {
  const day = new Date().getDay()
  if (day === 1) return 'monday_prompt'
  if (day === 0) return 'sunday_reflection'
  if (day >= 2 && day <= 6) return 'midweek_readback'
  return 'regular'
}

function ritualCopy(mode: RitualMode) {
  if (mode === 'monday_prompt') {
    return {
      title: 'Monday declaration',
      hint: 'Set this week\'s focus vector before your next session starts.',
    }
  }
  if (mode === 'sunday_reflection') {
    return {
      title: 'Sunday reflection',
      hint: 'Close the week with a clean reflection pulse before reset.',
    }
  }
  if (mode === 'midweek_readback') {
    return {
      title: 'Mid-week readback',
      hint: 'Review your declaration and adjust if the pool drifted.',
    }
  }
  return {
    title: 'Corridor declaration',
    hint: 'Keep declaration and reflection intentional, short, and concrete.',
  }
}

export default function PoolBRoomPage() {
  const supabase = createClient()
  const sfx = useSFX()

  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(true)
  const [notice, setNotice] = useState('')

  const [pools, setPools] = useState<PoolBundle[]>([])
  const [activePoolId, setActivePoolId] = useState('')
  const [showCreateCard, setShowCreateCard] = useState(false)

  const [poolName, setPoolName] = useState('')
  const [createBusy, setCreateBusy] = useState(false)

  const [charterQ1, setCharterQ1] = useState('')
  const [charterQ2, setCharterQ2] = useState('')
  const [charterQ3, setCharterQ3] = useState('')
  const [charterStep, setCharterStep] = useState(0)
  const [charterBusy, setCharterBusy] = useState(false)

  const [sessionTopic, setSessionTopic] = useState('')
  const [sessionDeclaration, setSessionDeclaration] = useState('')
  const [sessionReflection, setSessionReflection] = useState('')
  const [sessionBusy, setSessionBusy] = useState(false)

  const [weeklyLoading, setWeeklyLoading] = useState(false)
  const [weeklyData, setWeeklyData] = useState<WeeklyPayload | null>(null)

  const [bossLoading, setBossLoading] = useState(false)
  const [bossBusy, setBossBusy] = useState(false)
  const [boss, setBoss] = useState<PoolBoss | null>(null)
  const [bossTitle, setBossTitle] = useState('')
  const [bossTarget, setBossTarget] = useState(100)

  const [profileMap, setProfileMap] = useState<Record<string, ProfileLite>>({})
  const [memberSheetId, setMemberSheetId] = useState('')
  const [clockTick, setClockTick] = useState(0)

  const sortedPools = useMemo(() => {
    return [...pools].sort((a, b) => {
      const leftVariant = corridorVariant(a)
      const rightVariant = corridorVariant(b)
      const rank = corridorRank(leftVariant) - corridorRank(rightVariant)
      if (rank !== 0) return rank

      const streakDiff = (b.pool.streak_count || 0) - (a.pool.streak_count || 0)
      if (streakDiff !== 0) return streakDiff
      return new Date(b.pool.created_at).getTime() - new Date(a.pool.created_at).getTime()
    })
  }, [pools])

  const activePool = useMemo(() => {
    if (activePoolId) return sortedPools.find((item) => item.pool.id === activePoolId) || null
    return sortedPools[0] || null
  }, [activePoolId, sortedPools])

  const myMember = useMemo(() => {
    if (!activePool || !userId) return null
    return activePool.members.find((member) => member.user_id === userId) || null
  }, [activePool, userId])

  const mySessionParticipant = useMemo<PoolSessionParticipant | null>(() => {
    if (!activePool?.currentSession || !userId) return null
    return activePool.participants.find((item) => item.user_id === userId) || null
  }, [activePool?.currentSession, activePool?.participants, userId])

  const acceptedParticipantCount = useMemo(() => {
    if (!activePool?.currentSession) return 0
    return activePool.participants.filter((item) => item.response_state === 'accepted').length
  }, [activePool?.currentSession, activePool?.participants])

  const isAnchor = myMember?.role === 'anchor'
  const canCreatePool = pools.length < 3
  const hasCharter = Boolean(activePool?.pool.charter_completed_at)
  const ritualMode = ritualModeForToday()
  const ritual = ritualCopy(ritualMode)

  const recentReadback = useMemo(() => {
    if (!weeklyData) return ''
    for (const session of weeklyData.recent_sessions) {
      const declaration = String(session.declaration || '').trim()
      if (declaration.length > 0) return declaration
    }
    return ''
  }, [weeklyData])

  const ticker = useMemo(() => countdownLabel(activePool?.currentSession?.auto_close_at || null), [activePool?.currentSession?.auto_close_at, clockTick])

  const selectedMember = useMemo(() => {
    if (!memberSheetId || !activePool) return null
    return activePool.members.find((member) => member.user_id === memberSheetId) || null
  }, [activePool, memberSheetId])

  useEffect(() => {
    void loadPools()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!activePool?.pool.id) return

    const channel = supabase
      .channel(`pool-b-room:${activePool.pool.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'study_pools', filter: `id=eq.${activePool.pool.id}` }, () => {
        void loadPools(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_members', filter: `pool_id=eq.${activePool.pool.id}` }, () => {
        void loadPools(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_sessions', filter: `pool_id=eq.${activePool.pool.id}` }, () => {
        void loadPools(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_session_participants' }, () => {
        void loadPools(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_session_presence' }, () => {
        void loadPools(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_boss_challenges', filter: `pool_id=eq.${activePool.pool.id}` }, () => {
        void loadBoss(activePool.pool.id)
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePool?.pool.id])

  useEffect(() => {
    const interval = window.setInterval(() => setClockTick((tick) => tick + 1), 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!activePool) return
    const answers = (activePool.pool.charter_answers || {}) as Record<string, unknown>
    setCharterQ1(String(answers.q1 || ''))
    setCharterQ2(String(answers.q2 || ''))
    setCharterQ3(String(answers.q3 || ''))
    setCharterStep(0)

    void Promise.all([loadWeekly(activePool.pool.id), loadBoss(activePool.pool.id), loadProfiles(activePool)])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePool?.pool.id])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function loadPools(showLoading = true) {
    if (showLoading) setLoading(true)

    const auth = await supabase.auth.getUser()
    if (!auth.data.user) {
      setLoading(false)
      setEnabled(false)
      setNotice('Sign in to access Pool B room.')
      return
    }

    setUserId(auth.data.user.id)

    const res = await fetch('/api/pool-b/pools', { cache: 'no-store' })
    if (res.status === 404) {
      setEnabled(false)
      setLoading(false)
      return
    }

    const data = (await res.json()) as { pools?: PoolBundle[]; error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not load pools.')
      setLoading(false)
      return
    }

    const nextPools = data.pools || []
    setPools(nextPools)

    if (nextPools.length > 0) {
      const nextId = activePoolId && nextPools.some((item) => item.pool.id === activePoolId)
        ? activePoolId
        : nextPools[0].pool.id
      setActivePoolId(nextId)
      if (!showCreateCard) setShowCreateCard(false)
    }

    setEnabled(true)
    setLoading(false)
  }

  async function loadProfiles(pool: PoolBundle) {
    const ids = Array.from(new Set(pool.members.map((member) => member.user_id)))
    if (ids.length === 0) {
      setProfileMap({})
      return
    }

    const { data } = await supabase
      .from('profiles')
      .select('id, name, photos')
      .in('id', ids)

    const rows = (data || []) as ProfileLite[]
    const map: Record<string, ProfileLite> = {}
    for (const row of rows) map[row.id] = row
    setProfileMap(map)
  }

  async function loadWeekly(poolId: string) {
    setWeeklyLoading(true)
    const res = await fetch(`/api/pool-b/pools/${poolId}/weekly-stats`, { cache: 'no-store' })
    const data = (await res.json()) as WeeklyPayload & { error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not load weekly stats.')
      setWeeklyLoading(false)
      return
    }

    setWeeklyData(data)
    setWeeklyLoading(false)
  }

  async function loadBoss(poolId: string) {
    setBossLoading(true)
    const res = await fetch(`/api/pool-b/pools/${poolId}/boss`, { cache: 'no-store' })
    const data = (await res.json()) as { boss?: PoolBoss | null; error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not load boss state.')
      setBossLoading(false)
      return
    }

    setBoss(data.boss || null)
    setBossLoading(false)
  }

  async function refreshActivePoolView(poolId?: string) {
    const target = poolId || activePool?.pool.id
    if (!target) return
    await Promise.all([loadWeekly(target), loadBoss(target)])
  }

  async function createPool() {
    if (poolName.trim().length < 3) {
      sfx.poolRoomWarning()
      setNotice('Pool name must be at least 3 characters.')
      return
    }

    setCreateBusy(true)
    const res = await fetch('/api/pool-b/pools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: poolName.trim(), maxMembers: 4 }),
    })

    const data = (await res.json()) as { pool?: PoolBundle; error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not create pool.')
      setCreateBusy(false)
      return
    }

    setPoolName('')
    setShowCreateCard(false)
    if (data.pool?.pool.id) setActivePoolId(data.pool.pool.id)
    sfx.poolRoomSuccess()
    setCreateBusy(false)
    await loadPools(false)
    await refreshActivePoolView(data.pool?.pool.id)
  }

  async function saveCharter() {
    if (!activePool) return
    setCharterBusy(true)

    const res = await fetch(`/api/pool-b/pools/${activePool.pool.id}/charter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: {
          q1: charterQ1,
          q2: charterQ2,
          q3: charterQ3,
        },
      }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not save charter.')
      setCharterBusy(false)
      return
    }

    sfx.poolRoomSuccess()
    setCharterBusy(false)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function assignRole(targetUserId: string, role: PoolMember['role']) {
    if (!activePool) return
    const res = await fetch(`/api/pool-b/pools/${activePool.pool.id}/role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: targetUserId, role }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not update role.')
      return
    }

    sfx.poolRoomSelect(840)
    await loadPools(false)
  }

  async function startSession() {
    if (!activePool) return
    if (!hasCharter) {
      sfx.poolRoomWarning()
      setNotice('Complete the charter before session actions unlock.')
      return
    }

    if (sessionTopic.trim().length < 3) {
      sfx.poolRoomWarning()
      setNotice('Add a clear session topic first.')
      return
    }

    setSessionBusy(true)

    const res = await fetch('/api/pool-b/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        poolId: activePool.pool.id,
        topic: sessionTopic,
        declaration: sessionDeclaration,
        minutes: 50,
      }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not propose session.')
      setSessionBusy(false)
      return
    }

    sfx.poolRoomSuccess()
    setSessionTopic('')
    setSessionBusy(false)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function acceptSession() {
    if (!activePool?.currentSession) return
    setSessionBusy(true)
    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'accept_start' }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not accept session.')
      setSessionBusy(false)
      return
    }

    sfx.poolRoomSuccess()
    setSessionBusy(false)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function declineSession() {
    if (!activePool?.currentSession) return
    setSessionBusy(true)
    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decline_start' }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not decline session.')
      setSessionBusy(false)
      return
    }
    sfx.poolRoomSelect(680)
    setSessionBusy(false)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function joinActiveSession() {
    if (!activePool?.currentSession) return
    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'join_active' }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not join active session.')
      return
    }
    sfx.poolRoomSuccess()
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function requestExtend(minutes = 25) {
    if (!activePool?.currentSession) return
    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'request_extend', minutes }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not request extension.')
      return
    }
    sfx.poolRoomSelect(860)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function confirmExtend() {
    if (!activePool?.currentSession) return
    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm_extend' }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not confirm extension.')
      return
    }
    sfx.poolRoomSuccess()
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function closeSession(reason = 'manual_close') {
    if (!activePool?.currentSession) return
    setSessionBusy(true)

    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'close', reason, reflection: sessionReflection }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not close session.')
      setSessionBusy(false)
      return
    }

    sfx.poolRoomSuccess()
    setSessionReflection('')
    setSessionBusy(false)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function updatePresence(state: PoolPresenceState) {
    if (!activePool?.currentSession) return

    const res = await fetch(`/api/pool-b/sessions/${activePool.currentSession.id}/presence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not update presence.')
      return
    }

    sfx.poolRoomSelect(760)
    await loadPools(false)
    await refreshActivePoolView(activePool.pool.id)
  }

  async function summonBoss() {
    if (!activePool) return
    if (!isAnchor) {
      sfx.poolRoomWarning()
      setNotice('Only anchor can summon a new boss.')
      return
    }

    if (bossTitle.trim().length < 3) {
      sfx.poolRoomWarning()
      setNotice('Boss title must be at least 3 characters.')
      return
    }

    setBossBusy(true)
    const res = await fetch(`/api/pool-b/pools/${activePool.pool.id}/boss`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'summon',
        title: bossTitle.trim(),
        targetPoints: bossTarget,
        durationHours: 72,
      }),
    })

    const data = (await res.json()) as { boss?: PoolBoss; error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not summon boss.')
      setBossBusy(false)
      return
    }

    sfx.poolRoomSuccess()
    setBoss(data.boss || null)
    setBossTitle('')
    setBossBusy(false)
  }

  async function progressBoss(delta: number) {
    if (!activePool || !boss || boss.state !== 'active') return

    setBossBusy(true)
    const res = await fetch(`/api/pool-b/pools/${activePool.pool.id}/boss`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'progress', delta }),
    })

    const data = (await res.json()) as { boss?: PoolBoss; error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not update boss progress.')
      setBossBusy(false)
      return
    }

    sfx.poolRoomSelect(820)
    setBoss(data.boss || null)
    setBossBusy(false)
  }

  async function archiveBoss() {
    if (!activePool || !boss) return
    if (!isAnchor) {
      sfx.poolRoomWarning()
      setNotice('Only anchor can archive boss state.')
      return
    }

    setBossBusy(true)
    const res = await fetch(`/api/pool-b/pools/${activePool.pool.id}/boss`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'archive' }),
    })

    const data = (await res.json()) as { boss?: PoolBoss; error?: string }
    if (!res.ok) {
      sfx.poolRoomWarning()
      setNotice(data.error || 'Could not archive boss.')
      setBossBusy(false)
      return
    }

    sfx.poolRoomSelect(680)
    setBoss(data.boss || null)
    setBossBusy(false)
  }

  if (!enabled) {
    return (
      <main className={styles.scope}>
        <AppTopDiscoverCta onClick={() => sfx.poolRoomNavigate()} />
        <PoolBGlassPanel className={styles.card}>
          <p className={styles.eyebrow}>Pool B V2</p>
          <h1 className={styles.title}>Corridor Room is not enabled</h1>
          <p className={styles.body}>Your account is still on the legacy pair-orbit flow. Continue in transmissions while rollout opens.</p>
          <Link href="/chat" className={styles.primaryBtn} onClick={() => sfx.poolRoomNavigate()}>Open Transmissions</Link>
        </PoolBGlassPanel>
      </main>
    )
  }

  if (loading) {
    return (
      <main className={styles.scope}>
        <AppTopDiscoverCta onClick={() => sfx.poolRoomNavigate()} />
        <PoolBGlassPanel className={styles.card}>
          <p className={styles.eyebrow}>Pool B</p>
          <h1 className={styles.title}>Loading corridor room…</h1>
        </PoolBGlassPanel>
      </main>
    )
  }

  return (
    <main className={styles.scope}>
      <AppTopDiscoverCta onClick={() => sfx.poolRoomNavigate()} />
      <PoolBGlassPanel className={styles.card}>
        <p className={styles.eyebrow}>B · /pool-b</p>
        <h1 className={styles.title}>Corridor Room</h1>
        <p className={styles.body}>One instrument surface: session, weekly rituals, and boss progression.</p>
      </PoolBGlassPanel>

      {notice ? <section className={styles.notice}>{notice}</section> : null}

      <PoolBGlassPanel className={styles.card}>
        <PoolBSectionHeader title="Corridors" meta="Sorted: active+session, active+risk, active+idle, forming, resting" />
        <div className={styles.corridorList}>
          {sortedPools.map((bundle) => {
            const variant = corridorVariant(bundle)
            const active = bundle.pool.id === activePool?.pool.id
            const tier = flameTier(bundle.pool.streak_count || 0)
            return (
              <button
                key={bundle.pool.id}
                type="button"
                onClick={() => {
                  sfx.poolRoomSelect()
                  setActivePoolId(bundle.pool.id)
                  setMemberSheetId('')
                }}
                className={`${styles.corridorCard} ${styles[variant]} ${active ? styles.corridorCardActive : ''}`}
              >
                <span className={styles.signatureRail} />
                <div className={styles.corridorHead}>
                  <p className={styles.corridorName}>{bundle.pool.name}</p>
                  <span className={styles.enterPill}>enter →</span>
                </div>
                <div className={styles.corridorMeta}>
                  <PoolBAccentChip tone="sage">{bundle.pool.state}</PoolBAccentChip>
                  <PoolBAccentChip tone={bundle.currentSession ? 'aqua' : 'neutral'}>
                    {bundle.currentSession ? 'session live' : 'idle'}
                  </PoolBAccentChip>
                  <PoolBAccentChip tone={tier === 'blaze' ? 'gold' : tier === 'bright' ? 'lav' : tier === 'warm' ? 'aqua' : 'neutral'}>
                    streak {bundle.pool.streak_count}
                  </PoolBAccentChip>
                </div>
              </button>
            )
          })}

          {canCreatePool ? (
            <button
              type="button"
              className={`${styles.corridorCard} ${styles.create}`}
              onClick={() => { sfx.poolRoomSelect(780); setShowCreateCard((prev) => !prev) }}
            >
              <span className={styles.signatureRail} />
              <div className={styles.corridorHead}>
                <p className={styles.corridorName}>Create new corridor</p>
                <span className={styles.enterPill}>open +</span>
              </div>
              <p className={styles.corridorHint}>Create placeholder stays last by design.</p>
            </button>
          ) : null}
        </div>

        {showCreateCard || pools.length === 0 ? (
          <div className={styles.createZone}>
            <input
              className={styles.input}
              value={poolName}
              onChange={(event) => setPoolName(event.target.value)}
              placeholder="Pool name"
              maxLength={72}
            />
            <PoolBPillButton onClick={() => void createPool()} disabled={createBusy}>
              {createBusy ? 'Creating…' : 'Create Pool'}
            </PoolBPillButton>
          </div>
        ) : null}
      </PoolBGlassPanel>

      {activePool ? (
        <div key={activePool.pool.id}>
          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader
              title="Zone 1 · Header + Member Strip"
              meta={`${activePool.pool.name} · ${activePool.pool.state} · ${streakBadgeLabel(activePool.streak)}`}
            />

            <div className={styles.kvRow}>
              <span className={styles.kvLabel}>Corridor state</span>
              <span className={styles.kvValue}>{corridorVariant(activePool)}</span>
            </div>
            <div className={styles.kvRow}>
              <span className={styles.kvLabel}>Streak tier</span>
              <span className={styles.kvValue}>{flameTier(activePool.pool.streak_count || 0)} · {activePool.pool.streak_count}</span>
            </div>

            <div className={styles.memberStrip}>
              {activePool.members.map((member) => {
                const profile = profileMap[member.user_id]
                const presence = activePool.currentSession
                  ? activePool.presence.find((p) => p.user_id === member.user_id)?.presence_state
                  : null
                const participant = activePool.participants.find((p) => p.user_id === member.user_id)

                const visualPresence = presence === 'focusing'
                  ? 'focused'
                  : participant?.response_state === 'accepted' || !activePool.currentSession
                    ? 'online'
                    : 'offline'

                const displayName = member.user_id === userId ? 'You' : (profile?.name || member.user_id.slice(0, 8))

                return (
                  <button
                    key={member.id}
                    type="button"
                    className={styles.memberChip}
                    onClick={() => { sfx.poolRoomSelect(760); setMemberSheetId((prev) => (prev === member.user_id ? '' : member.user_id)) }}
                  >
                    <PoolBRoleAvatar
                      role={member.role}
                      name={displayName}
                      photoUrl={profile?.photos?.[0] || null}
                      presence={visualPresence}
                    />
                    <span className={styles.memberChipName}>{displayName}</span>
                  </button>
                )
              })}
            </div>

            {selectedMember ? (
              <div className={styles.memberSheet}>
                <p className={styles.memberSheetTitle}>{selectedMember.user_id === userId ? 'You' : (profileMap[selectedMember.user_id]?.name || selectedMember.user_id.slice(0, 8))}</p>
                <p className={styles.memberSheetMeta}>{roleTitle(selectedMember.role)} · {selectedMember.sessions_completed} sessions closed</p>
                {isAnchor ? (
                  <select
                    className={styles.select}
                    value={selectedMember.role}
                    onChange={(event) => void assignRole(selectedMember.user_id, event.target.value as PoolMember['role'])}
                  >
                    {POOL_B_ROLES.map((role) => (
                      <option key={role} value={role}>{roleTitle(role)}</option>
                    ))}
                  </select>
                ) : null}
              </div>
            ) : null}
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader title="Zone 2 · Session" meta="State machine: forming -> active_idle -> active_session -> active_idle" />

            {!hasCharter ? (
              <div className={styles.charterGate}>
                <p className={styles.gateTitle}>Charter gate</p>
                <p className={styles.gateMeta}>Step {charterStep + 1}/3 · one question at a time</p>
                <p className={styles.gatePrompt}>{CHARTER_QUESTIONS[charterStep]}</p>

                <textarea
                  className={styles.textarea}
                  value={charterStep === 0 ? charterQ1 : charterStep === 1 ? charterQ2 : charterQ3}
                  onChange={(event) => {
                    const value = event.target.value
                    if (charterStep === 0) setCharterQ1(value)
                    else if (charterStep === 1) setCharterQ2(value)
                    else setCharterQ3(value)
                  }}
                  maxLength={200}
                />

                <div className={styles.gateActions}>
                  <PoolBPillButton ghost disabled={charterStep === 0} onClick={() => { sfx.poolRoomSelect(700); setCharterStep((step) => Math.max(0, step - 1)) }}>
                    Back
                  </PoolBPillButton>
                  {charterStep < 2 ? (
                    <PoolBPillButton onClick={() => { sfx.poolRoomSelect(820); setCharterStep((step) => Math.min(2, step + 1)) }}>Next</PoolBPillButton>
                  ) : (
                    <PoolBPillButton onClick={() => void saveCharter()} disabled={charterBusy}>
                      {charterBusy ? 'Saving…' : 'Complete charter'}
                    </PoolBPillButton>
                  )}
                </div>
              </div>
            ) : !activePool.currentSession ? (
              <div className={styles.sessionBlock}>
                <input
                  className={styles.input}
                  value={sessionTopic}
                  onChange={(event) => setSessionTopic(event.target.value)}
                  placeholder="Session topic"
                  maxLength={120}
                />
                <textarea
                  className={styles.textarea}
                  value={sessionDeclaration}
                  onChange={(event) => setSessionDeclaration(event.target.value)}
                  placeholder="Declaration for this session"
                  maxLength={280}
                />
                <PoolBPillButton onClick={() => void startSession()} disabled={sessionBusy}>
                  {sessionBusy ? 'Proposing…' : 'Light a session'}
                </PoolBPillButton>
              </div>
            ) : activePool.currentSession.status === 'proposed' ? (
              <div className={styles.sessionBlock}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Proposal</span>
                  <span className={styles.kvValue}>{activePool.currentSession.topic}</span>
                </div>
                <p className={styles.helper}>Accepted: {acceptedParticipantCount}. One member must accept to start.</p>
                {activePool.currentSession.started_by === userId ? (
                  <PoolBPillButton onClick={() => void closeSession('proposal_withdrawn')} disabled={sessionBusy}>
                    {sessionBusy ? 'Withdrawing…' : 'Close'}
                  </PoolBPillButton>
                ) : (
                  <div className={styles.inlineRow}>
                    <PoolBPillButton onClick={() => void acceptSession()} disabled={sessionBusy}>
                      {sessionBusy ? 'Accepting…' : 'Join'}
                    </PoolBPillButton>
                    <PoolBPillButton ghost onClick={() => void declineSession()} disabled={sessionBusy}>Decline</PoolBPillButton>
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.sessionBlock}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Topic</span>
                  <span className={styles.kvValue}>{activePool.currentSession.topic}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Timer</span>
                  <span className={styles.kvValue}>{ticker}</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>In orbit</span>
                  <span className={styles.kvValue}>{acceptedParticipantCount}/{activePool.members.length}</span>
                </div>

                <div className={styles.inlineRow}>
                  {mySessionParticipant?.response_state !== 'accepted' ? (
                    <PoolBPillButton onClick={() => void joinActiveSession()}>Join</PoolBPillButton>
                  ) : (
                    <PoolBPillButton onClick={() => void closeSession()} disabled={sessionBusy}>
                      {sessionBusy ? 'Closing…' : 'Close'}
                    </PoolBPillButton>
                  )}

                  <PoolBPillButton ghost onClick={() => void updatePresence('focusing')}>Focusing</PoolBPillButton>
                  <PoolBPillButton ghost onClick={() => void updatePresence('break')}>Break</PoolBPillButton>
                  <PoolBPillButton ghost onClick={() => void updatePresence('available')}>Available</PoolBPillButton>
                </div>

                <div className={styles.inlineRow}>
                  {activePool.currentSession.extend_requested_by && activePool.currentSession.extend_requested_by !== userId ? (
                    <PoolBPillButton onClick={() => void confirmExtend()}>
                      Confirm +{activePool.currentSession.extend_minutes || 25}m
                    </PoolBPillButton>
                  ) : activePool.currentSession.extend_requested_by ? (
                    <p className={styles.helper}>Waiting for another member to confirm extension.</p>
                  ) : (
                    <PoolBPillButton ghost onClick={() => void requestExtend(25)}>Request +25m</PoolBPillButton>
                  )}
                </div>
              </div>
            )}
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader title="Zone 3 · Weekly Stats" meta="Aggregate only · no member leaderboard" />
            {weeklyLoading || !weeklyData ? (
              <p className={styles.helper}>Syncing weekly aggregates…</p>
            ) : (
              <div className={styles.statsGrid}>
                <article className={styles.statCard}><p>Sessions touched</p><strong>{weeklyData.stats.sessions_touched}</strong></article>
                <article className={styles.statCard}><p>Sessions closed</p><strong>{weeklyData.stats.sessions_closed}</strong></article>
                <article className={styles.statCard}><p>Focused minutes</p><strong>{weeklyData.stats.focused_minutes}</strong></article>
                <article className={styles.statCard}><p>Closure rate</p><strong>{weeklyData.stats.closure_rate}%</strong></article>
                <article className={styles.statCard}><p>Declarations</p><strong>{weeklyData.stats.declarations_logged}</strong></article>
                <article className={styles.statCard}><p>Reflections</p><strong>{weeklyData.stats.reflections_logged}</strong></article>
              </div>
            )}
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader title="Zone 4 · Declaration / Reflection" meta={ritual.title} />
            <p className={styles.helper}>{ritual.hint}</p>

            {ritualMode === 'midweek_readback' ? (
              <div className={styles.readbackCard}>
                <p className={styles.kvLabel}>Readback</p>
                <p className={styles.readbackText}>{recentReadback || 'No declaration logged yet this week.'}</p>
              </div>
            ) : null}

            {ritualMode === 'sunday_reflection' ? (
              <textarea
                className={styles.textarea}
                value={sessionReflection}
                onChange={(event) => setSessionReflection(event.target.value)}
                placeholder="Reflection to attach on close"
                maxLength={320}
              />
            ) : (
              <textarea
                className={styles.textarea}
                value={sessionDeclaration}
                onChange={(event) => setSessionDeclaration(event.target.value)}
                placeholder="Declaration to attach on next start"
                maxLength={280}
              />
            )}

            <p className={styles.helper}>This zone edits the declaration/reflection payload used by session actions.</p>
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader title="Zone 5 · Boss" meta="Anchor-only summon · shared progress updates" />

            {bossLoading ? (
              <p className={styles.helper}>Loading boss state…</p>
            ) : boss && boss.state === 'active' ? (
              <div className={styles.bossCard}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Active boss</span>
                  <span className={styles.kvValue}>{boss.title}</span>
                </div>
                <div className={styles.bossBarTrack}>
                  <span
                    className={styles.bossBarFill}
                    style={{ width: `${Math.min(100, (boss.progress_points / boss.target_points) * 100)}%` }}
                  />
                </div>
                <p className={styles.helper}>{boss.progress_points}/{boss.target_points} progress</p>

                <div className={styles.inlineRow}>
                  <PoolBPillButton ghost onClick={() => void progressBoss(5)} disabled={bossBusy}>+5</PoolBPillButton>
                  <PoolBPillButton ghost onClick={() => void progressBoss(10)} disabled={bossBusy}>+10</PoolBPillButton>
                  <PoolBPillButton ghost onClick={() => void progressBoss(20)} disabled={bossBusy}>+20</PoolBPillButton>
                  {isAnchor ? (
                    <PoolBPillButton ghost onClick={() => void archiveBoss()} disabled={bossBusy}>Archive</PoolBPillButton>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className={styles.bossCard}>
                {boss && boss.state !== 'active' ? (
                  <p className={styles.helper}>Last boss is {boss.state}. Summon the next one when ready.</p>
                ) : null}

                {isAnchor ? (
                  <>
                    <input
                      className={styles.input}
                      value={bossTitle}
                      onChange={(event) => setBossTitle(event.target.value)}
                      placeholder="Boss title"
                      maxLength={120}
                    />
                    <div className={styles.inlineRow}>
                      <label className={styles.kvLabel} htmlFor="boss-target">Target points</label>
                      <input
                        id="boss-target"
                        className={styles.inputSmall}
                        type="number"
                        min={10}
                        max={1000}
                        value={bossTarget}
                        onChange={(event) => setBossTarget(Math.max(10, Math.min(1000, Number(event.target.value) || 100)))}
                      />
                    </div>
                    <PoolBPillButton onClick={() => void summonBoss()} disabled={bossBusy}>
                      {bossBusy ? 'Summoning…' : 'Summon new boss'}
                    </PoolBPillButton>
                  </>
                ) : (
                  <p className={styles.helper}>Only the anchor can summon a new boss.</p>
                )}
              </div>
            )}
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <PoolBSectionHeader title="Zone 6 · Recent Sessions" meta="Latest 5" />
            {!weeklyData || weeklyData.recent_sessions.length === 0 ? (
              <p className={styles.helper}>No recent sessions logged.</p>
            ) : (
              <div className={styles.recentList}>
                {weeklyData.recent_sessions.map((session) => (
                  <article key={session.id} className={styles.recentCard}>
                    <div className={styles.recentHead}>
                      <p className={styles.recentTopic}>{session.topic}</p>
                      <PoolBAccentChip tone={session.status === 'closed' ? 'sage' : 'neutral'}>{session.status}</PoolBAccentChip>
                    </div>
                    <p className={styles.recentMeta}>
                      {session.planned_minutes}m · {new Date(session.created_at).toLocaleString()}
                    </p>
                    {session.close_reason ? <p className={styles.recentMeta}>Reason: {session.close_reason}</p> : null}
                  </article>
                ))}
              </div>
            )}
          </PoolBGlassPanel>
        </div>
      ) : (
        <PoolBGlassPanel className={styles.card}>
          <PoolBSectionHeader title="No corridors yet" meta="Create your first pool from the placeholder card" />
        </PoolBGlassPanel>
      )}
    </main>
  )
}
