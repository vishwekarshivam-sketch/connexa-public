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
        .select('user1, user2')
        .eq('id', matchId)
        .maybeSingle()

      if (!match) {
        router.push('/chat')
        return
      }

      const otherId = match.user1 === user.id ? match.user2 : match.user1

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

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    const content = input.trim()
    if (!content || !currentUser || sending) return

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
      setSending(false)
      return
    }

    setMessages(prev => prev.map(msg => msg.id === tempId ? (inserted as ChatMessage) : msg))
    setSending(false)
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
            <p>Live chat</p>
          </div>
        </header>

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
            placeholder="Type a message..."
            className="chat-input"
          />
          <button type="submit" disabled={!input.trim() || sending} className="chat-send">
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  )
}
