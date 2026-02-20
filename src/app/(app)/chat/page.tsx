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

    const { data: matches } = await supabase
      .from('matches')
      .select('id, created_at, user1, user2')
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
        preview: lastMessage?.content || 'You matched. Start the conversation!',
        lastAt: lastMessage?.created_at || match.created_at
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
        <div className="rounded-2xl px-4 py-3"
          style={{ background: 'rgba(255,255,255,0.84)', border: '1px solid #ead8c8', backdropFilter: 'blur(10px)' }}>
          <h1 className="font-display-premium text-5xl leading-none" style={{ color: '#2f1515' }}>Chats</h1>
          <p className="text-sm mt-1" style={{ color: '#755151' }}>{title}</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-4">
        {loading ? (
          <div className="h-full flex items-center justify-center rounded-2xl"
            style={{ border: '1px solid #e6d3c3', background: 'rgba(255,255,255,0.72)' }}>
            <p style={{ color: '#6f4d4d' }}>Syncing conversations...</p>
          </div>
        ) : threads.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center rounded-2xl"
            style={{ border: '1px solid #e6d3c3', background: 'rgba(255,255,255,0.72)' }}>
            <div className="text-6xl mb-4">💬</div>
            <h2 className="font-display-premium text-4xl leading-none mb-2" style={{ color: '#2d1414' }}>No chats yet</h2>
            <p className="text-sm mb-6" style={{ color: '#6f4d4d' }}>
              Your matches will appear here once someone sends a message.
            </p>
            <Link
              href="/matches"
              className="px-6 py-3 rounded-xl font-semibold text-sm text-white no-underline"
              style={{ background: 'linear-gradient(136deg, #6f1919, #b35f44)' }}
            >
              Go to Matches
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {threads.map(thread => (
              <Link
                key={thread.matchId}
                href={`/chat/${thread.matchId}`}
                className="p-3 rounded-2xl flex items-center gap-3 no-underline"
                style={{
                  background: 'linear-gradient(155deg, rgba(255,248,241,0.9), rgba(250,231,216,0.82))',
                  border: '1px solid #e7d1bf',
                  boxShadow: '0 10px 18px rgba(65, 29, 20, 0.11)'
                }}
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
                  <p className="text-xs truncate mt-0.5 m-0" style={{ color: '#6f4d4d' }}>
                    {thread.preview}
                  </p>
                </div>

                <span className="text-xs font-semibold" style={{ color: '#7a2a22' }}>Open →</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {currentUserId ? null : null}
    </div>
  )
}
