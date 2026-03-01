'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { OpenArrowIcon } from '@/components/icons'
import { PoolBAccentChip, PoolBGlassPanel, PoolBSectionHeader } from '@/components/poolb'
import styles from './chat-inbox.module.css'

type ChatThread = {
  matchId: string
  name: string
  photo: string
  preview: string
  lastAt: string
  pool: 'A' | 'B'
  status: 'active' | 'closed'
  studyStatus?: 'proposed' | 'active' | 'closed' | 'declined' | 'expired' | null
  studyTopic?: string | null
  unreadCount: number
}

type Pool = 'A' | 'B'

const POOL_KEY = 'connexa_active_pool'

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
  const supabase = createClient()
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [loading, setLoading] = useState(true)
  const [activePool, setActivePool] = useState<Pool>('A')

  const loadThreads = async () => {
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
      setThreads([])
      setLoading(false)
      return
    }

    const built = await Promise.all(matches.map(async (match: {
      id: string
      created_at: string
      user1: string
      user2: string
      pool: 'A' | 'B'
      status: 'active' | 'closed'
    }) => {
      const otherId = match.user1 === user.id ? match.user2 : match.user1

      const [{ data: profile }, { data: lastMessage }, { data: latestSession }, { count: unreadCount }] = await Promise.all([
        supabase
          .from('profiles')
          .select('name, photos')
          .eq('id', otherId)
          .maybeSingle(),
        supabase
          .from('messages')
          .select('content, created_at')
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
      ])

      return {
        matchId: match.id,
        name: profile?.name || 'Someone',
        photo: typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : '',
        preview: match.status === 'closed'
          ? 'Conversation closed'
          : match.pool === 'B' && latestSession?.status === 'active'
            ? `Study live · ${latestSession.topic || 'Topic not set'}`
            : match.pool === 'B' && latestSession?.status === 'proposed'
              ? `Session proposal · ${latestSession.topic || 'Topic not set'}`
              : (
                lastMessage?.content
                || (match.pool === 'B'
                  ? 'The corridor opens. Start with a signal.'
                  : 'Your orbit is open. Start with a signal.')
              ),
        lastAt: lastMessage?.created_at || latestSession?.created_at || match.created_at,
        pool: match.pool,
        status: match.status,
        studyStatus: latestSession?.status || null,
        studyTopic: latestSession?.topic || null,
        unreadCount: unreadCount || 0,
      } as ChatThread
    }))

    built.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime())
    setThreads(built)
    setLoading(false)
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

  const filteredThreads = useMemo(
    () => threads.filter((thread) => thread.pool === activePool),
    [activePool, threads],
  )

  const title = useMemo(() => {
    if (loading) return 'Aligning your signal ledger…'
    return `${filteredThreads.length} active threads`
  }, [filteredThreads.length, loading])

  const chatEyebrow = activePool === 'B' ? 'CLUSTER · CHAT' : 'SIGNAL · CHAT'
  const headerTitle = activePool === 'B' ? 'Cluster threads' : 'Signal threads'
  const emptyBody = activePool === 'B'
    ? 'Your matches appear here once someone sends the first signal.'
    : 'Your orbits appear here once someone sends the first signal.'

  return (
    <div className={styles.page}>
      <AppTopDiscoverCta />

      <header className={styles.header}>
        <PoolBGlassPanel size="md" className={styles.headerPanel}>
          <p className={`${styles.eyebrow} ${activePool === 'B' ? styles.eyebrowB : styles.eyebrowA}`}>{chatEyebrow}</p>
          <PoolBSectionHeader title={headerTitle} meta={title} />
        </PoolBGlassPanel>
      </header>

      <main className={styles.main}>
        {loading ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.emptyCopy}>Syncing conversations…</p>
          </PoolBGlassPanel>
        ) : filteredThreads.length === 0 ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <h2 className={styles.emptyTitle}>No threads yet</h2>
            <p className={styles.emptyCopy}>{emptyBody}</p>
            <Link href="/matches" className={styles.cta}>Go to Matches</Link>
          </PoolBGlassPanel>
        ) : (
          <div className={styles.list}>
            {filteredThreads.map((thread, index) => {
              const isUnread = thread.unreadCount > 0 && thread.status !== 'closed'
              return (
                <Link
                  key={thread.matchId}
                  href={`/chat/${thread.matchId}`}
                  className={`${styles.row} ${isUnread ? styles.rowUnread : ''}`}
                  style={{ animationDelay: `${index * 30}ms` }}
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
                      <PoolBAccentChip tone={thread.pool === 'B' ? 'sage' : 'rose'}>
                        {thread.pool === 'B' ? 'Pool B' : 'Pool A'}
                      </PoolBAccentChip>
                      {thread.pool === 'B' && thread.studyStatus === 'active' && (
                        <PoolBAccentChip tone="aqua">Study Live</PoolBAccentChip>
                      )}
                      {thread.status === 'closed' && <PoolBAccentChip tone="neutral">Closed</PoolBAccentChip>}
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
    </div>
  )
}
