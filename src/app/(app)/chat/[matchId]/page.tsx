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
      <div className="min-h-screen flex items-center justify-center">
        <p style={{ color: 'var(--text-soft)' }}>Loading chat...</p>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col h-[100dvh] w-full max-w-[430px] mx-auto overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 12% 2%, rgba(247,185,132,0.2), transparent 22%), radial-gradient(circle at 88% 10%, rgba(123,28,28,0.16), transparent 28%), var(--warm-white)'
      }}
    >
      <header
        className="px-4 py-3 flex items-center gap-3"
        style={{ background: 'white', borderBottom: '1px solid var(--border)' }}
      >
        <button onClick={() => router.push('/chat')} className="text-sm font-semibold" style={{ color: 'var(--maroon)' }}>
          ← Back
        </button>
        <div
          className="rounded-full overflow-hidden flex items-center justify-center text-xl"
          style={{ width: 40, height: 40, minWidth: 40, minHeight: 40, background: 'linear-gradient(135deg, #C4956A, #7B3F2A)' }}
        >
          {otherPhoto
            ? <img src={otherPhoto} alt={`${otherName} avatar`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            : '🧑‍🎓'}
        </div>
        <div className="min-w-0">
          <h1 className="font-serif text-xl truncate">{otherName}</h1>
          <p className="text-xs" style={{ color: 'var(--text-soft)' }}>Live chat</p>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <p className="font-serif text-2xl mb-2">Say hi</p>
              <p className="text-sm" style={{ color: 'var(--text-soft)' }}>
                Start the conversation and keep it real.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map(msg => {
              const isMe = msg.sender_id === currentUser
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="max-w-[78%] min-w-0 px-3 py-2 rounded-2xl"
                    style={{
                      background: isMe ? 'linear-gradient(140deg, #6b1616, #b25a43)' : 'white',
                      color: isMe ? '#fff' : 'var(--text)',
                      border: isMe ? 'none' : '1px solid var(--border)',
                      borderTopRightRadius: isMe ? 8 : 16,
                      borderTopLeftRadius: isMe ? 16 : 8
                    }}
                  >
                    <p className="m-0 text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                    <p
                      className="m-0 text-[10px] mt-1"
                      style={{ color: isMe ? 'rgba(255,255,255,0.78)' : 'var(--text-soft)', textAlign: isMe ? 'right' : 'left' }}
                    >
                      {groupedDate(msg.created_at)}
                    </p>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </main>

      <form
        onSubmit={sendMessage}
        className="p-3 flex gap-2"
        style={{
          background: 'rgba(255,255,255,0.96)',
          borderTop: '1px solid var(--border)',
          backdropFilter: 'blur(10px)',
          paddingBottom: 'calc(12px + env(safe-area-inset-bottom))'
        }}
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 rounded-full px-4 py-3 outline-none text-sm"
          style={{ background: 'var(--pill-bg)', border: '1px solid transparent' }}
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="px-5 py-3 rounded-full text-sm font-semibold text-white disabled:opacity-50"
          style={{ background: 'var(--maroon)' }}
        >
          Send
        </button>
      </form>
    </div>
  )
}
