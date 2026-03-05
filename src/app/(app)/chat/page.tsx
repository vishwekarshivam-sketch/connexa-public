'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { MotionPage } from '@/components/animation/MotionPage'
import { OpenArrowIcon } from '@/components/icons'
import { PoolBAccentChip, PoolBGlassPanel, PoolBSectionHeader } from '@/components/poolb'
import { getMatchStatusMeta, getPoolMeta } from '@/lib/app-status'
import { useSFX } from '@/lib/sfx/useSFX'
import styles from './chat-inbox.module.css'

type ChatThread = {
  matchId: string
  otherUserId: string
  name: string
  photo: string
  preview: string
  lastAt: string
  pool: 'A' | 'B'
  status: 'active' | 'closed'
  studyStatus?: 'proposed' | 'active' | 'closed' | 'declined' | 'expired' | null
  studyTopic?: string | null
  unreadCount: number
  hasAnchor: boolean
  hasLight: boolean
  isQuiet: boolean
}

type Pool = 'A' | 'B'

const POOL_KEY = 'connexa_active_pool'
const CHAT_EMPTY_EYEBROW = 'Your Transmissions'
const CHAT_EMPTY_HEADLINE = 'Your first transmission is waiting.'
const CHAT_EMPTY_WITH_MATCHES = 'You have open orbits. Send the first transmission to start the thread.'
const CHAT_EMPTY_NO_MATCHES = "Your first orbit hasn't landed yet. Friday night, the field responds."

function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000)
  if (diffDays === 0) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' })
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function ChatInboxPage() {
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [matchesCount, setMatchesCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [viewError, setViewError] = useState<string | null>(null)
  const [activePool, setActivePool] = useState<Pool>('A')
  const [inboxNotice, setInboxNotice] = useState('')
  const lastUnreadCountRef = useRef(0)

  const loadThreads = async () => {
    setLoading(true)
    setViewError(null)
    try {
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user
    if (!user) {
      setLoading(false)
      return
    }

    await supabase.rpc('run_due_match_drops')

    const { data: matches } = await supabase
      .from('matches')
      .select('id, created_at, user1, user2, pool, status')
      .or(`user1.eq.${user.id},user2.eq.${user.id}`)

    if (!matches || matches.length === 0) {
      setMatchesCount(0)
      setThreads([])
      setLoading(false)
      return
    }
    setMatchesCount(matches.length)

    const built = await Promise.all(matches.map(async (match: {
      id: string
      created_at: string
      user1: string
      user2: string
      pool: 'A' | 'B'
      status: 'active' | 'closed'
    }) => {
      const otherId = match.user1 === user.id ? match.user2 : match.user1

      const [{ data: profile }, { data: lastMessage }, { data: latestSession }, { count: unreadCount }, { count: anchorCount }, { count: lightCount }] = await Promise.all([
        supabase
          .from('profiles')
          .select('name, photos')
          .eq('id', otherId)
          .maybeSingle(),
        supabase
          .from('messages')
          .select('content, created_at, signal_type')
          .eq('match_id', match.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        match.pool === 'B'
          ? supabase
              .from('study_pool_sessions')
              .select('status, topic, auto_close_at, created_at')
              .eq('match_id', match.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve({ data: null } as { data: null }),
        supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('match_id', match.id)
          .neq('sender_id', user.id)
          .is('seen_at', null),
        supabase
          .from('message_anchors')
          .select('id', { count: 'exact', head: true })
          .eq('match_id', match.id),
        supabase
          .from('profile_light_signals')
          .select('id', { count: 'exact', head: true })
          .eq('from_user_id', user.id)
          .eq('to_user_id', otherId)
          .is('dismissed_at', null)
          .gt('expires_at', new Date().toISOString()),
      ])

      const latestMsg = (lastMessage || null) as { content?: string; created_at?: string; signal_type?: string } | null
      const lastAt = latestMsg?.created_at || latestSession?.created_at || match.created_at
      const isQuiet = (Date.now() - new Date(lastAt).getTime()) >= 48 * 60 * 60 * 1000

      return {
        matchId: match.id,
        otherUserId: otherId,
        name: profile?.name || 'Someone',
        photo: typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : '',
        preview: match.status === 'closed'
          ? 'Transmission closed'
          : match.pool === 'B' && latestSession?.status === 'active'
            ? `Study live · ${latestSession.topic || 'Topic not set'}`
            : match.pool === 'B' && latestSession?.status === 'proposed'
              ? `Session proposal · ${latestSession.topic || 'Topic not set'}`
              : (
                latestMsg?.signal_type === 'voice'
                ? 'Voice note'
                : latestMsg?.content
                || (match.pool === 'B'
                  ? 'The corridor opens. Start with a signal.'
                  : 'Your orbit is open. Start with a signal.')
              ),
        lastAt,
        pool: match.pool,
        status: match.status,
        studyStatus: latestSession?.status || null,
        studyTopic: latestSession?.topic || null,
        unreadCount: unreadCount || 0,
        hasAnchor: (anchorCount || 0) > 0,
        hasLight: (lightCount || 0) > 0 && !latestMsg,
        isQuiet,
      } as ChatThread
    }))

    built.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime())
    setThreads(built)
    setLoading(false)
    } catch (error) {
      setViewError(error instanceof Error ? error.message : 'Could not load transmission threads.')
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadThreads()

    const channel = supabase
      .channel('chat-inbox-v3-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (_payload: RealtimePostgresInsertPayload<{ [key: string]: unknown }>) => {
        void loadThreads()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  useEffect(() => {
    const saved = window.localStorage.getItem(POOL_KEY)
    if (saved === 'A' || saved === 'B') {
      setActivePool(saved)
    }

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<Pool>).detail
      if (next === 'A' || next === 'B') {
        setActivePool(next)
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  useEffect(() => {
    sfx.chatInboxOpen()
  }, [sfx])

  useEffect(() => {
    const reason = searchParams.get('notice')
    if (reason === 'missing-match') {
      setInboxNotice('That transmission thread is unavailable now. Continue from your active threads below.')
      return
    }
    if (reason === 'load-failed') {
      setInboxNotice('We could not open that transmission right now. Retry from your inbox.')
      return
    }
    if (reason === 'new-match') {
      setInboxNotice('New orbit formed. Your fresh thread is waiting below.')
      return
    }
    setInboxNotice('')
  }, [searchParams])

  useEffect(() => {
    const unread = threads.reduce((sum, thread) => sum + (thread.status !== 'closed' ? thread.unreadCount : 0), 0)
    if (unread > lastUnreadCountRef.current) {
      sfx.chatUnreadPulse()
    }
    lastUnreadCountRef.current = unread
  }, [sfx, threads])

  const filteredThreads = useMemo(
    () => threads.filter((thread) => thread.pool === activePool),
    [activePool, threads],
  )

  const title = useMemo(() => {
    if (loading) return 'Aligning your transmission ledger…'
    return `${filteredThreads.length} active transmissions`
  }, [filteredThreads.length, loading])

  const chatEyebrow = activePool === 'B' ? 'CLUSTER · TRANSMISSIONS' : 'SIGNAL · TRANSMISSIONS'
  const headerTitle = activePool === 'B' ? 'Cluster transmissions' : 'Signal transmissions'
  const emptyBody = matchesCount === 0 ? CHAT_EMPTY_NO_MATCHES : CHAT_EMPTY_WITH_MATCHES

  return (
    <MotionPage className={styles.page} variant="fade-up">
      <AppTopDiscoverCta onClick={() => sfx.chatThreadClose()} />

      <header className={styles.header}>
        <PoolBGlassPanel size="md" className={styles.headerPanel}>
          <p className={`${styles.eyebrow} ${activePool === 'B' ? styles.eyebrowB : styles.eyebrowA}`}>{chatEyebrow}</p>
          <PoolBSectionHeader title={headerTitle} meta={title} />
        </PoolBGlassPanel>
      </header>

      <main className={styles.main}>
        {inboxNotice ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.emptyCopy}>{inboxNotice}</p>
          </PoolBGlassPanel>
        ) : null}
        {loading ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.emptyCopy}>Syncing transmissions…</p>
          </PoolBGlassPanel>
        ) : viewError ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <h2 className={styles.emptyTitle}>Could not load transmissions</h2>
            <p className={styles.emptyCopy}>{viewError}</p>
            <button type="button" className={styles.cta} onClick={() => { sfx.chatAction(); void loadThreads() }}>
              Retry
            </button>
          </PoolBGlassPanel>
        ) : filteredThreads.length === 0 ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.emptyEyebrow}>{CHAT_EMPTY_EYEBROW}</p>
            <h2 className={styles.emptyTitle}>{CHAT_EMPTY_HEADLINE}</h2>
            <p className={styles.emptyCopy}>{emptyBody}</p>
            <Link href="/matches" className={styles.cta} onClick={() => sfx.chatThreadOpen()}>Go to Orbits →</Link>
          </PoolBGlassPanel>
        ) : (
          <div className={styles.list}>
            {filteredThreads.map((thread, index) => {
              const isUnread = thread.unreadCount > 0 && thread.status !== 'closed'
              const poolMeta = getPoolMeta(thread.pool)
              const statusMeta = getMatchStatusMeta(thread.status)
              return (
                <Link
                  key={thread.matchId}
                  href={`/chat/${thread.matchId}?from=inbox`}
                  className={`${styles.row} ${isUnread ? styles.rowUnread : ''}`}
                  style={{ ['--row-delay' as string]: `${index * 30}ms` }}
                  onClick={() => sfx.chatThreadOpen()}
                >
                  <span className={`${styles.rowRail} ${thread.pool === 'B' ? styles.railB : styles.railA}`} />
                  <div className={styles.avatar}>
                    {thread.photo
                      ? <img src={thread.photo} alt={`${thread.name} avatar`} className={styles.avatarImg} />
                      : <span className={styles.avatarInitial}>{(thread.name || '?').trim().slice(0, 1).toUpperCase()}</span>}
                    {isUnread ? <span className={styles.unreadDot} /> : null}
                  </div>

                  <div className={styles.copyBlock}>
                    <div className={styles.rowTop}>
                      <p className={styles.name}>{thread.name}</p>
                      <p className={styles.time}>{formatTime(thread.lastAt)}</p>
                    </div>

                    <div className={styles.badgeRow}>
                      <PoolBAccentChip tone={poolMeta.accentTone}>
                        {poolMeta.shortLabel}
                      </PoolBAccentChip>
                      {thread.hasAnchor && <PoolBAccentChip tone="gold">Anchored</PoolBAccentChip>}
                      {thread.isQuiet && thread.status !== 'closed' && <PoolBAccentChip tone="neutral">Quiet</PoolBAccentChip>}
                      {thread.hasLight && <PoolBAccentChip tone="aqua">Light</PoolBAccentChip>}
                      {thread.pool === 'B' && thread.studyStatus === 'active' && (
                        <PoolBAccentChip tone="aqua">Study Live</PoolBAccentChip>
                      )}
                      {thread.status === 'closed' && <PoolBAccentChip tone="neutral">{statusMeta.label}</PoolBAccentChip>}
                    </div>

                    <p className={styles.preview}>{thread.preview}</p>
                  </div>

                  <span className={styles.openPill}>Open <OpenArrowIcon size={12} /></span>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </MotionPage>
  )
}
