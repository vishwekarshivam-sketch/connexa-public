'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js'

type ChatThread = {
  matchId: string
  name: string
  photo: string
  preview: string
  lastAt: string
  pool: 'A' | 'B'
  status: 'active' | 'closed'
}

export default function ChatInboxPage() {
  const supabase = createClient()
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUserId, setCurrentUserId] = useState('')

  async function loadThreads() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    setCurrentUserId(user.id)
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

    const built = await Promise.all(matches.map(async (match: any) => {
      const otherId = match.user1 === user.id ? match.user2 : match.user1

      const [{ data: profile }, { data: lastMessage }] = await Promise.all([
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
          .maybeSingle()
      ])

      return {
        matchId: match.id,
        name: profile?.name || 'Someone',
        photo: typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : '',
        preview: match.status === 'closed'
          ? 'Conversation closed'
          : (lastMessage?.content || 'You matched. Start the conversation!'),
        lastAt: lastMessage?.created_at || match.created_at,
        pool: match.pool,
        status: match.status
      } as ChatThread
    }))

    built.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime())
    setThreads(built)
    setLoading(false)
  }

  useEffect(() => {
    loadThreads()

    const channel = supabase
      .channel('chat-inbox-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (_payload: RealtimePostgresInsertPayload<{ [key: string]: any }>) => {
          loadThreads()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const title = useMemo(() => {
    if (loading) return 'Loading chats...'
    return `${threads.length} active conversation${threads.length === 1 ? '' : 's'}`
  }, [loading, threads.length])

  return (
    <div
      className="flex flex-col min-h-screen pb-24"
      style={{
        background:
          'radial-gradient(circle at 10% 2%, rgba(247,185,132,0.26), transparent 24%), radial-gradient(circle at 92% 0%, rgba(123,28,28,0.16), transparent 30%), var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="glass-ticket glass-ticket-head px-4 py-3">
          <h1 className="font-display-premium text-5xl leading-none" style={{ color: '#2f1515' }}>Chats</h1>
          <p className="text-sm mt-1" style={{ color: '#755151' }}>{title}</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-4">
        {loading ? (
          <div className="h-full flex items-center justify-center rounded-2xl glass-ticket">
            <p style={{ color: '#6f4d4d' }}>Syncing conversations...</p>
          </div>
        ) : threads.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center rounded-2xl glass-ticket">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="font-display-premium text-4xl leading-none mb-2" style={{ color: '#2d1414' }}>No chats yet</h2>
            <p className="text-sm mb-6" style={{ color: '#6f4d4d' }}>
              Your matches will appear here once someone sends a message.
            </p>
            <Link
              href="/matches"
              className="pearl-cta px-6 py-3 rounded-xl font-semibold text-sm text-white no-underline"
            >
              Go to Matches
            </Link>
          </div>
        ) : (
          <div className="frosted-conversation-rail flex flex-col gap-2">
            {threads.map(thread => (
              <Link
                key={thread.matchId}
                href={`/chat/${thread.matchId}`}
                className="glass-ticket glass-ticket-row p-3 rounded-2xl flex items-center gap-3 no-underline"
              >
                <div
                  className="rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 text-2xl"
                  style={{
                    width: 54,
                    height: 54,
                    minWidth: 54,
                    minHeight: 54,
                    background: 'linear-gradient(135deg, #C4956A, #7B3F2A)'
                  }}
                >
                  {thread.photo
                    ? <img src={thread.photo} alt={`${thread.name} avatar`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    : '🧑‍🎓'}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm truncate m-0" style={{ color: '#2f1717' }}>{thread.name}</p>
                    <p className="text-xs whitespace-nowrap m-0" style={{ color: '#775353' }}>
                      {new Date(thread.lastAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                      style={{
                        background: thread.pool === 'A' ? 'rgba(123,28,28,0.12)' : 'rgba(31,63,102,0.12)',
                        color: thread.pool === 'A' ? '#7d241d' : '#1f3f66'
                      }}
                    >
                      {thread.pool === 'A' ? 'Pool A' : 'Pool B'}
                    </span>
                    {thread.status === 'closed' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{ background: 'rgba(0,0,0,0.08)', color: '#5f3f3f' }}>
                        Closed
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate mt-0.5 m-0" style={{ color: '#6f4d4d' }}>
                    {thread.preview}
                  </p>
                </div>

                <span className="text-xs font-semibold chat-open-pill">Open →</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {currentUserId ? null : null}
    </div>
  )
}
