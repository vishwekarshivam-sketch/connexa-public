'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { OpenArrowIcon } from '@/components/icons'
import { PoolBAccentChip, PoolBPillButton } from '@/components/poolb'
import { getMatchStatusMeta, getPoolMeta } from '@/lib/app-status'
import styles from './matches.module.css'

type ProfileLite = {
  id: string
  name: string | null
  photos: string[] | null
  department: string | null
  year: string | null
  interests: string[] | null
}

type MessageLite = {
  content: string
  created_at: string
  sender_id: string
}

type MatchRow = {
  id: string
  pool: 'A' | 'B'
  status: 'active' | 'closed'
  closed_reason: string | null
  created_at: string
  profile: ProfileLite | null
  lastMessage: MessageLite | null
  lastSessionAt: string | null
  lastActivityAt: string
  compatibilityScore: number
  recencyOpacity: number
  sharedSubjects: string[]
}

type QuickAction = {
  matchId: string
  name: string
  profileId: string | null
}

type Pool = 'A' | 'B'

const POOL_KEY = 'connexa_active_pool'
const DAY_MS = 24 * 60 * 60 * 1000
const PAGE_SIZE = 20
const MATCHES_LOADING_COPY = 'Gathering your connections…'
const MATCHES_EMPTY_HEADLINE = 'The field is still watching.'
const MATCHES_EMPTY_BODY = 'Your signals are out there. The next drop is Friday — sit tight.'

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  )
}

function formatTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / DAY_MS)
  if (diffDays === 0) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

async function enrichMatch(
  supabase: ReturnType<typeof createClient>,
  match: {
    id: string
    created_at: string
    pool: 'A' | 'B'
    status: 'active' | 'closed'
    closed_reason: string | null
    user1: string
    user2: string
    messages: MessageLite[] | null
  },
  userId: string,
  selfInterests: string[],
  selfDepartment: string | null,
  selfYear: string | null,
): Promise<MatchRow> {
  const otherId = match.user1 === userId ? match.user2 : match.user1

  const [{ data: profile }, { data: latestSession }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, name, photos, department, year, interests')
      .eq('id', otherId)
      .maybeSingle(),
    match.pool === 'B'
      ? supabase
          .from('study_pool_sessions')
          .select('created_at')
          .eq('match_id', match.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null } as { data: null }),
  ])

  const orderedMessages = [...(match.messages || [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
  const lastMessage = orderedMessages[0] || null
  const sessionRow = (latestSession || null) as { created_at: string } | null
  const lastSessionAt = sessionRow?.created_at || null
  const lastActivityAt = lastSessionAt || lastMessage?.created_at || match.created_at

  const profileRow = (profile || null) as ProfileLite | null
  const profileInterests = uniqueSorted(profileRow?.interests || [])
  const sharedSubjects = selfInterests.filter((s) => profileInterests.includes(s))

  let compatibilityScore = sharedSubjects.length * 10
  if (selfDepartment && profileRow?.department && selfDepartment === profileRow.department)
    compatibilityScore += 2
  if (selfYear && profileRow?.year && selfYear === profileRow.year) compatibilityScore += 1

  const daysSince = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastActivityAt).getTime()) / DAY_MS),
  )
  const recencyOpacity = Math.max(0.4, 1 - daysSince * 0.04)

  return {
    id: match.id,
    pool: match.pool,
    status: match.status,
    closed_reason: match.closed_reason,
    created_at: match.created_at,
    profile: profileRow,
    lastMessage,
    lastSessionAt,
    lastActivityAt,
    compatibilityScore,
    recencyOpacity,
    sharedSubjects,
  }
}

export default function MatchesPage() {
  const router = useRouter()
  const supabase = createClient()

  const [matches, setMatches] = useState<MatchRow[]>([])
  const [loading, setLoading] = useState(true)
  const [viewError, setViewError] = useState<string | null>(null)
  const [activeSubject, setActiveSubject] = useState('All')
  const [showSuggestion, setShowSuggestion] = useState(false)
  const [newMatchIds, setNewMatchIds] = useState<Set<string>>(new Set())
  const [quickAction, setQuickAction] = useState<QuickAction | null>(null)
  const [page, setPage] = useState(1)
  const [activePool, setActivePool] = useState<Pool>('A')

  const longPressRef = useRef<number | null>(null)
  const userIdRef = useRef<string | null>(null)
  const selfRef = useRef<{
    interests: string[]
    department: string | null
    year: string | null
  } | null>(null)

  const loadMatches = useCallback(async () => {
    setLoading(true)
    setViewError(null)
    try {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) {
        setLoading(false)
        return
      }
      userIdRef.current = user.id

      await supabase.rpc('run_due_match_drops')

      const [{ data: selfProfile }, { data: rawMatches }] = await Promise.all([
        supabase
          .from('profiles')
          .select('department, year, interests')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('matches')
          .select('id, created_at, pool, status, closed_reason, user1, user2, messages(content, created_at, sender_id)')
          .or(`user1.eq.${user.id},user2.eq.${user.id}`)
          .limit(PAGE_SIZE),
      ])

      const self = (selfProfile || null) as {
        department: string | null
        year: string | null
        interests: string[] | null
      } | null
      const selfInterests = uniqueSorted(self?.interests || [])
      const selfDepartment = self?.department || null
      const selfYear = self?.year || null
      selfRef.current = { interests: selfInterests, department: selfDepartment, year: selfYear }

      if (!rawMatches || rawMatches.length === 0) {
        setMatches([])
        setLoading(false)
        return
      }

      const enriched = await Promise.all(
        (rawMatches as Parameters<typeof enrichMatch>[1][]).map((m) =>
          enrichMatch(supabase, m, user.id, selfInterests, selfDepartment, selfYear),
        ),
      )

      enriched.sort((a, b) => {
        if (b.compatibilityScore !== a.compatibilityScore)
          return b.compatibilityScore - a.compatibilityScore
        const timeDiff =
          new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
        if (timeDiff !== 0) return timeDiff
        return a.id.localeCompare(b.id)
      })

      setMatches(enriched)
      setLoading(false)
    } catch (error) {
      setViewError(error instanceof Error ? error.message : 'Could not load matches.')
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    void loadMatches()
  }, [loadMatches])

  useEffect(() => {
    const saved = window.localStorage.getItem(POOL_KEY)
    if (saved === 'A' || saved === 'B') {
      setActivePool(saved)
    }

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<Pool>).detail
      if (next === 'A' || next === 'B') {
        setActivePool(next)
        setPage(1)
        setActiveSubject('All')
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  // Realtime — new match insert
  useEffect(() => {
    const channel = supabase
      .channel('matches-new')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matches' },
        async (payload: { new: Record<string, unknown> }) => {
          const userId = userIdRef.current
          const self = selfRef.current
          if (!userId || !self) return

          const row = payload.new as {
            id: string
            created_at: string
            pool: 'A' | 'B'
            status: 'active' | 'closed'
            closed_reason: string | null
            user1: string
            user2: string
            messages: MessageLite[] | null
          }

          if (row.user1 !== userId && row.user2 !== userId) return

          const enriched = await enrichMatch(
            supabase,
            { ...row, messages: row.messages || [] },
            userId,
            self.interests,
            self.department,
            self.year,
          )

          setMatches((prev) => {
            if (prev.some((m) => m.id === enriched.id)) return prev
            return [enriched, ...prev]
          })
          setNewMatchIds((prev) => new Set(prev).add(enriched.id))

          // Clear gold ripple after animation
          window.setTimeout(() => {
            setNewMatchIds((prev) => {
              const next = new Set(prev)
              next.delete(enriched.id)
              return next
            })
          }, 700)
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [supabase])

  // Subject filter pills
  const filteredMatches = useMemo(
    () => matches.filter((match) => match.pool === activePool),
    [activePool, matches],
  )

  const subjects = useMemo(() => {
    const counts = new Map<string, number>()
    for (const match of filteredMatches) {
      for (const subject of match.sharedSubjects) {
        counts.set(subject, (counts.get(subject) || 0) + 1)
      }
    }
    const ranked = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([subject]) => subject)
    return ['All', ...ranked]
  }, [filteredMatches])

  const rows = useMemo(() => {
    if (activeSubject === 'All') return filteredMatches.map((row) => ({ row, subjectMatch: true }))
    return filteredMatches.map((row) => ({
      row,
      subjectMatch: row.sharedSubjects.includes(activeSubject),
    }))
  }, [activeSubject, filteredMatches])

  // IntersectionMarker: which row IDs share a subject cluster with at least one other visible row
  const intersectionMatchIds = useMemo(() => {
    const subjectToRowIds = new Map<string, string[]>()
    for (const { row } of rows) {
      for (const subject of row.sharedSubjects) {
        const arr = subjectToRowIds.get(subject) || []
        arr.push(row.id)
        subjectToRowIds.set(subject, arr)
      }
    }
    const ids = new Set<string>()
    for (const rowIds of subjectToRowIds.values()) {
      if (rowIds.length > 1) rowIds.forEach((id) => ids.add(id))
    }
    return ids
  }, [rows])

  // PoolFormationSuggestionBar
  const suggestion = useMemo(() => {
    const candidates = rows
      .filter((item) => item.subjectMatch)
      .map((item) => item.row)
      .filter((item) => item.pool === 'B')
    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const shared = candidates[i].sharedSubjects.find((s) =>
          candidates[j].sharedSubjects.includes(s),
        )
        if (shared) {
          return {
            leftName: candidates[i].profile?.name || 'Match',
            rightName: candidates[j].profile?.name || 'Match',
            subject: shared,
          }
        }
      }
    }
    return null
  }, [rows])

  useEffect(() => {
    setShowSuggestion(false)
    if (!suggestion) return
    const timer = window.setTimeout(() => setShowSuggestion(true), 2000)
    return () => window.clearTimeout(timer)
  }, [suggestion])

  // Displayed rows (pagination)
  const visibleRows = useMemo(() => rows.slice(0, page * PAGE_SIZE), [rows, page])

  // Long-press handlers
  function beginLongPress(matchId: string, name: string, profileId: string | null) {
    longPressRef.current = window.setTimeout(() => {
      setQuickAction({ matchId, name, profileId })
    }, 420)
  }

  function clearLongPress() {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current)
      longPressRef.current = null
    }
  }

  function closeQuickAction() {
    setQuickAction(null)
  }

  return (
    <div className={styles.page}>
      <AppTopDiscoverCta />

      <div className={styles.content}>
        {/* ── Sticky header ── */}
        <header className={styles.headSticky}>
          <div className={styles.headCard}>
            <h1 className={styles.headTitle}>Your intersections</h1>
            <p className={styles.headMeta}>
              {loading ? MATCHES_LOADING_COPY : `${filteredMatches.length} connection${filteredMatches.length !== 1 ? 's' : ''} · ${activePool === 'B' ? 'CORRIDOR' : 'ORBIT'}`}
            </p>
          </div>

          {subjects.length > 1 ? (
            <div className={styles.filterRow} role="tablist" aria-label="Subject filters">
              {subjects.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  role="tab"
                  aria-selected={activeSubject === subject}
                  onClick={() => setActiveSubject(subject)}
                  className={`${styles.filterPill} ${activeSubject === subject ? styles.filterPillActive : ''}`}
                >
                  {subject}
                </button>
              ))}
            </div>
          ) : null}
        </header>

        {/* ── List / skeleton / empty ── */}
        {loading ? (
          <div className={styles.skeletonList}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={styles.skeletonRow}
                style={{ animationDelay: `${i * 80}ms` }}
              />
            ))}
          </div>
        ) : viewError ? (
          <div className={styles.emptyCard}>
            <p className={styles.emptyTitle}>Could not load matches</p>
            <p className={styles.emptyCopy}>{viewError}</p>
            <button type="button" className={styles.emptyLink} onClick={() => void loadMatches()}>
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className={styles.emptyCard}>
            <div className={styles.constellationMark} aria-hidden="true">
              <span className={styles.dotA} />
              <span className={styles.dotB} />
              <span className={styles.dotC} />
              <span className={styles.lineA} />
              <span className={styles.lineB} />
            </div>
            <p className={styles.emptyTitle}>{MATCHES_EMPTY_HEADLINE}</p>
            <p className={styles.emptyCopy}>{MATCHES_EMPTY_BODY}</p>
            <Link className={styles.emptyLink} href={activePool === 'B' ? '/discover-b' : '/discover'}>
              {activePool === 'B' ? 'Go to Frequency' : 'Go to Discover'} <OpenArrowIcon size={12} />
            </Link>
          </div>
        ) : (
          <>
            <main className={styles.list}>
              {visibleRows.map(({ row, subjectMatch }, index) => {
                const isClosedPoolA = row.pool === 'A' && row.status === 'closed'
                const poolMeta = getPoolMeta(row.pool)
                const statusMeta = getMatchStatusMeta(row.status, row.closed_reason)
                const primaryPhoto =
                  typeof row.profile?.photos?.[0] === 'string' ? row.profile.photos[0] : ''
                const initial = (row.profile?.name || '?').trim().slice(0, 1).toUpperCase()
                const rowOpacity = subjectMatch ? row.recencyOpacity : 0.2
                const actionLabel = statusMeta.isInteractive ? 'Open →' : 'View →'
                const poolTone = statusMeta.isInteractive ? poolMeta.accentTone : 'neutral'
                const isNew = newMatchIds.has(row.id)
                const hasIntersection = intersectionMatchIds.has(row.id)

                return (
                  <article
                    key={row.id}
                    className={`${styles.row} ${isNew ? styles.rowNew : ''}`}
                    style={{
                      opacity: isClosedPoolA ? Math.min(0.5, rowOpacity) : rowOpacity,
                      animationDelay: isNew ? '0ms' : `${index * 30}ms`,
                    }}
                    onMouseDown={() => beginLongPress(row.id, row.profile?.name || 'Match', row.profile?.id || null)}
                    onMouseUp={clearLongPress}
                    onMouseLeave={clearLongPress}
                    onTouchStart={() => beginLongPress(row.id, row.profile?.name || 'Match', row.profile?.id || null)}
                    onTouchEnd={clearLongPress}
                    onTouchCancel={clearLongPress}
                  >
                    <span
                      className={`${styles.rowRail} ${
                        row.pool === 'B'
                          ? styles.railB
                          : isClosedPoolA
                          ? styles.railClosed
                          : styles.railA
                      }`}
                    />

                    <Link href={`/chat/${row.id}`} className={styles.rowMain}>
                      <span className={styles.avatarWrap}>
                        {primaryPhoto ? (
                          <img
                            src={primaryPhoto}
                            alt=""
                            className={styles.avatarImg}
                          />
                        ) : (
                          <span className={styles.avatarInitial}>{initial}</span>
                        )}
                      </span>

                      <span className={styles.rowBody}>
                        <span className={styles.topLine}>
                          <span className={styles.name}>{row.profile?.name || 'Match'}</span>
                          <span className={styles.metaTime}>
                            {formatTime(row.lastActivityAt)}
                          </span>
                        </span>

                        <span className={styles.midLine}>
                          <span className={styles.dept}>
                            {row.profile?.department || 'Unknown dept'}
                          </span>
                          {hasIntersection && (
                            <span className={styles.intersectionMark} title="Shared subject cluster">
                              ◆
                            </span>
                          )}
                          <PoolBAccentChip tone={poolTone}>
                            {statusMeta.isInteractive ? poolMeta.shortLabel : statusMeta.label}
                          </PoolBAccentChip>
                        </span>

                        <span className={styles.preview}>
                          {statusMeta.isInteractive ? (row.lastMessage?.content || 'No signals yet') : statusMeta.subtitle}
                        </span>
                      </span>
                    </Link>

                    <PoolBPillButton
                      className={styles.actionPill}
                      onClick={() => router.push(`/chat/${row.id}`)}
                      ghost={isClosedPoolA}
                      aria-label={`${actionLabel} ${row.profile?.name || 'match'} chat`}
                    >
                      {actionLabel}
                    </PoolBPillButton>
                  </article>
                )
              })}
            </main>

            {rows.length > visibleRows.length && (
              <div className={styles.loadMoreWrap}>
                <PoolBPillButton ghost onClick={() => setPage((p) => p + 1)}>
                  Load more
                </PoolBPillButton>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Pool formation suggestion bar ── */}
      {showSuggestion && suggestion ? (
        <div className={styles.suggestionWrap}>
          <div className={styles.suggestionCard}>
            <span className={styles.suggestionDot} />
            <p className={styles.suggestionBody}>
              <span className={styles.suggestionText}>
                {suggestion.leftName} + {suggestion.rightName} share {suggestion.subject} — form a corridor?
              </span>
            </p>
            <Link
              href={`/pool-b?suggest=${encodeURIComponent(suggestion.subject)}`}
              className={styles.suggestionCta}
            >
              Form →
            </Link>
          </div>
        </div>
      ) : null}

      {/* ── Long-press quick actions sheet ── */}
      {quickAction ? (
        <>
          <div
            className={styles.sheetBackdrop}
            onClick={closeQuickAction}
            aria-hidden="true"
          />
          <div className={styles.sheet} role="dialog" aria-label="Quick actions">
            <div className={styles.sheetInner}>
              <div className={styles.sheetHandle} />
              <p className={styles.sheetTitle}>{quickAction.name}</p>

              <Link
                href={`/chat/${quickAction.matchId}`}
                className={styles.sheetAction}
                onClick={closeQuickAction}
              >
                <span className={styles.sheetActionIcon}>✉</span>
                Open chat
              </Link>

              {quickAction.profileId ? (
                <Link
                  href={`/profile/${quickAction.profileId}`}
                  className={styles.sheetAction}
                  onClick={closeQuickAction}
                >
                  <span className={styles.sheetActionIcon}>◉</span>
                  View profile
                </Link>
              ) : null}

              <button
                type="button"
                className={`${styles.sheetAction} ${styles.muted}`}
                disabled
                aria-disabled="true"
              >
                <span className={styles.sheetActionIcon}>🔕</span>
                Mute · coming soon
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
