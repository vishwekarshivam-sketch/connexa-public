'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js'

type ChatMessage = {
  id: number
  match_id: string
  sender_id: string
  content: string
  created_at: string
}

const CLOSE_REASONS = [
  'No response',
  'Not compatible',
  'Different expectations',
  'Personal reasons',
  'Safety concern',
]

export default function ChatPage() {
  const params = useParams()
  const matchId = params.matchId as string
  const router = useRouter()
  const supabase = createClient()
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [currentUser, setCurrentUser] = useState('')
  const [otherName, setOtherName] = useState('Chat')
  const [otherPhoto, setOtherPhoto] = useState('')
  const [matchPool, setMatchPool] = useState<'A' | 'B'>('B')
  const [matchStatus, setMatchStatus] = useState<'active' | 'closed'>('active')
  const [closedReason, setClosedReason] = useState('')
  const [selectedCloseReason, setSelectedCloseReason] = useState(CLOSE_REASONS[0])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('id, match_id, sender_id, content, created_at')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true })

    setMessages(prev => {
      const incoming = (data || []) as ChatMessage[]
      if (incoming.length === 0) return prev
      const prevIds = new Set(prev.map(m => m.id))
      const hasTemp = prev.some(m => m.id < 0)
      if (!hasTemp && incoming.length === prev.length && incoming.every((m, i) => prev[i]?.id === m.id)) {
        return prev
      }
      const merged = [...prev.filter(m => m.id < 0), ...incoming.filter(m => !prevIds.has(m.id))]
      const dedupById = new Map<number, ChatMessage>()
      ;[...prev.filter(m => m.id > 0), ...merged].forEach(m => dedupById.set(m.id, m))
      return Array.from(dedupById.values()).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    })
  }

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      setCurrentUser(user.id)

      const { data: match } = await supabase
        .from('matches')
        .select('user1, user2, pool, status, closed_reason')
        .eq('id', matchId)
        .maybeSingle()

      if (!match) {
        router.push('/chat')
        return
      }

      const otherId = match.user1 === user.id ? match.user2 : match.user1
      setMatchPool((match.pool || 'B') as 'A' | 'B')
      setMatchStatus((match.status || 'active') as 'active' | 'closed')
      setClosedReason(match.closed_reason || '')

      const [{ data: profile }, { data: existingMessages }] = await Promise.all([
        supabase
          .from('profiles')
          .select('name, photos')
          .eq('id', otherId)
          .maybeSingle(),
        supabase
          .from('messages')
          .select('id, match_id, sender_id, content, created_at')
          .eq('match_id', matchId)
          .order('created_at', { ascending: true })
      ])

      if (profile?.name) setOtherName(profile.name)
      if (typeof profile?.photos?.[0] === 'string') setOtherPhoto(profile.photos[0])
      setMessages((existingMessages || []) as ChatMessage[])
      setLoading(false)
    }

    load()

    const channel = supabase
      .channel(`match-live-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`
        },
        (payload: RealtimePostgresInsertPayload<{ [key: string]: any }>) => {
          const next = payload.new as ChatMessage
          setMessages(prev => {
            if (prev.some(m => m.id === next.id)) return prev
            return [...prev, next]
          })
        }
      )
      .subscribe()

    const pollId = window.setInterval(() => {
      fetchMessages()
    }, 3000)

    return () => {
      supabase.removeChannel(channel)
      window.clearInterval(pollId)
    }
  }, [matchId, router, supabase])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    const content = input.trim()
    if (!content || !currentUser || sending) return

    if (matchPool === 'A' && matchStatus === 'closed') {
      setNotice('Pool A chat is closed. Wait for next weekend cycle.')
      return
    }

    setSending(true)
    setInput('')

    const tempId = -Date.now()
    const optimistic: ChatMessage = {
      id: tempId,
      match_id: matchId,
      sender_id: currentUser,
      content,
      created_at: new Date().toISOString()
    }

    setMessages(prev => [...prev, optimistic])

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({
        match_id: matchId,
        sender_id: currentUser,
        content
      })
      .select('id, match_id, sender_id, content, created_at')
      .single()

    if (error || !inserted) {
      setMessages(prev => prev.filter(msg => msg.id !== tempId))
      setInput(content)
      setNotice('Message failed. Please retry.')
      setSending(false)
      return
    }

    setMessages(prev => prev.map(msg => msg.id === tempId ? (inserted as ChatMessage) : msg))
    setSending(false)
  }

  async function closePoolAConversation() {
    if (matchPool !== 'A' || matchStatus === 'closed') return

    const { data, error } = await supabase.rpc('close_pool_a_match', {
      p_match_id: matchId,
      p_reason: selectedCloseReason,
    })

    if (error || !data) {
      setNotice('Could not close this chat. Please try again.')
      return
    }

    setMatchStatus('closed')
    setClosedReason(selectedCloseReason)
    setNotice('Chat closed with reason. No ghosting policy respected.')
  }

  const groupedDate = useMemo(() => {
    return (iso: string) =>
      new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }, [])

  if (loading) {
    return (
      <div className="chat-shell min-h-[100dvh] flex items-center justify-center">
        <p className="chat-loading">Loading chat...</p>
      </div>
    )
  }

  return (
    <div className="chat-shell chat-shell-detail min-h-[100dvh]">
      <div className="chat-frame">
        <header className="chat-header">
          <button onClick={() => router.push('/chat')} className="chat-back">
            ← Back
          </button>
          <div className="chat-avatar">
            {otherPhoto
              ? <img src={otherPhoto} alt={`${otherName} avatar`} className="chat-avatar-image" />
              : <span>🧑‍🎓</span>}
          </div>
          <div className="chat-header-copy">
            <h1 className="font-display-premium">{otherName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                style={{
                  background: matchPool === 'A' ? 'rgba(123,28,28,0.12)' : 'rgba(31,63,102,0.12)',
                  color: matchPool === 'A' ? '#7d241d' : '#1f3f66'
                }}
              >
                {matchPool === 'A' ? 'Pool A · Dating/Friendship' : 'Pool B · Study Partner'}
              </span>
              {matchStatus === 'closed' && (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: 'rgba(0,0,0,0.08)', color: '#5f3f3f' }}>
                  Closed
                </span>
              )}
            </div>
          </div>
        </header>

        {(matchPool === 'A' || notice) && (
          <div className="px-3 pt-2">
            {matchPool === 'A' && matchStatus === 'active' && (
              <div className="rounded-xl p-2.5 mb-2"
                style={{ background: 'rgba(255,255,255,0.82)', border: '1px solid #ead8c8' }}>
                <p className="text-xs m-0 mb-2" style={{ color: '#6f4d4d' }}>
                  Strict no-ghosting policy: close with a reason before opening a new Pool A chat.
                </p>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedCloseReason}
                    onChange={e => setSelectedCloseReason(e.target.value)}
                    className="flex-1 rounded-lg px-2 py-2 text-xs"
                    style={{ background: '#fff', border: '1px solid #e3c8b3', color: '#5f3f3f' }}
                  >
                    {CLOSE_REASONS.map(reason => (
                      <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={closePoolAConversation}
                    className="px-3 py-2 rounded-lg text-xs font-semibold"
                    style={{ background: 'rgba(123,28,28,0.1)', border: '1px solid rgba(123,28,28,0.2)', color: '#7d241d' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {matchPool === 'A' && matchStatus === 'closed' && (
              <div className="rounded-xl p-2.5 mb-2"
                style={{ background: 'rgba(255,255,255,0.82)', border: '1px solid #ead8c8' }}>
                <p className="text-xs m-0" style={{ color: '#6f4d4d' }}>
                  This Pool A chat is closed{closedReason ? ` · Reason: ${closedReason}` : ''}.
                </p>
              </div>
            )}

            {notice && (
              <div className="rounded-xl p-2 text-xs font-medium"
                style={{ background: 'rgba(123,28,28,0.1)', border: '1px solid rgba(123,28,28,0.2)', color: '#6e2722' }}>
                {notice}
              </div>
            )}
          </div>
        )}

        <main className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <p className="chat-empty-title font-display-premium">Say hi</p>
              <p className="chat-empty-copy">Start the conversation and keep it real.</p>
            </div>
          ) : (
            <div className="chat-list">
              {messages.map(msg => {
                const isMe = msg.sender_id === currentUser
                return (
                  <div key={msg.id} className={`chat-row ${isMe ? 'is-me' : 'is-other'}`}>
                    <div className={`chat-bubble ${isMe ? 'is-me' : 'is-other'}`}>
                      <p>{msg.content}</p>
                      <span>{groupedDate(msg.created_at)}</span>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        <form onSubmit={sendMessage} className="chat-composer">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={matchPool === 'A' && matchStatus === 'closed' ? 'This Pool A chat is closed' : 'Type a message...'}
            className="chat-input"
            disabled={matchPool === 'A' && matchStatus === 'closed'}
          />
          <button
            type="submit"
            disabled={!input.trim() || sending || (matchPool === 'A' && matchStatus === 'closed')}
            className="chat-send"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  )
}
