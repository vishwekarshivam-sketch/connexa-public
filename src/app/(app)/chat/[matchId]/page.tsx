'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'

export default function ChatPage() {
  const params = useParams()
  const matchId = params.matchId as string
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [currentUser, setCurrentUser] = useState<string>('')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')
      setCurrentUser(user.id)

      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true })
      
      setMessages(data || [])
    }
    load()

    // Listen for new messages instantly
    const channel = supabase
      .channel(`match-${matchId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${matchId}`
      }, (payload) => {
        setMessages(prev => [...prev, payload.new])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [matchId, router, supabase])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim()) return
    
    const tempMsg = input.trim()
    setInput('') // Clear input box instantly
    
    await supabase.from('messages').insert({
      match_id: matchId,
      sender_id: currentUser,
      content: tempMsg
    })
  }

  return (
    <div className="flex flex-col h-screen bg-[var(--warm-white)]">
      <div className="p-4 border-b border-[var(--border)] bg-white flex items-center gap-3">
        <button onClick={() => router.back()} className="text-[var(--maroon)] font-bold text-sm">← Back</button>
        <h1 className="font-['DM_Serif_Display'] text-xl text-[var(--maroon)]">Chat</h1>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {messages.map(msg => {
          const isMe = msg.sender_id === currentUser
          return (
            <div key={msg.id} className={`max-w-[80%] p-3 text-sm ${isMe ? 'bg-[var(--maroon)] text-white self-end rounded-2xl rounded-tr-sm' : 'bg-[var(--pill-bg)] text-[var(--text)] self-start rounded-2xl rounded-tl-sm'}`}>
              {msg.content}
            </div>
          )
        })}
      </div>

      <form onSubmit={sendMessage} className="p-4 bg-white border-t border-[var(--border)] flex gap-2">
        <input 
          value={input} 
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..." 
          className="flex-1 bg-[var(--pill-bg)] rounded-full px-4 py-3 outline-none text-sm"
        />
        <button type="submit" className="bg-[var(--maroon)] text-white px-5 py-3 rounded-full text-sm font-bold">Send</button>
      </form>
    </div>
  )
}
