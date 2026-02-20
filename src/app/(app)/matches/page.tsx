'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function MatchesPage() {
  const [matches, setMatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('matches')
        .select(`
          id, created_at,
          user1, user2,
          messages(content, created_at, sender_id)
        `)
        .or(`user1.eq.${user.id},user2.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (!data) { setLoading(false); return }

      // For each match, fetch the other person's profile
      const enriched = await Promise.all(data.map(async (match: any) => {
        const otherId = match.user1 === user.id ? match.user2 : match.user1
        const { data: profile } = await supabase
          .from('profiles')
          .select('id, name, photos, department, year')
          .eq('id', otherId)
          .single()

        const msgs = match.messages || []
        const lastMsg = msgs.sort((a: any, b: any) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]

        return { ...match, profile, lastMessage: lastMsg }
      }))

      setMatches(enriched)
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="flex flex-col min-h-screen pb-24">
      <div className="px-5 py-4" style={{ background: 'white', borderBottom: '1px solid var(--border)' }}>
        <h1 className="font-serif text-2xl">Your Matches</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-soft)' }}>{matches.length} connections</p>
      </div>

      <div className="flex-1 px-4 py-4 flex flex-col gap-2">
        {loading ? (
          <div className="flex-1 flex items-center justify-center py-20">
            <p style={{ color: 'var(--text-soft)' }}>Loading matches...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
            <div className="text-6xl mb-4">💫</div>
            <div className="font-serif text-2xl mb-2">No matches yet</div>
            <p className="text-sm mb-6" style={{ color: 'var(--text-soft)' }}>
              Start liking profiles to get your first match!
            </p>
            <Link href="/discover"
              className="px-6 py-3 rounded-xl font-semibold text-sm text-white"
              style={{ background: 'var(--maroon)' }}>
              Go to Discover →
            </Link>
          </div>
        ) : (
          matches.map(match => (
            <Link href={`/chat/${match.id}`} key={match.id}
              className="flex items-center gap-3 p-3 rounded-2xl"
              style={{ background: 'white' }}>
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-3xl flex-shrink-0 overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #C4956A, #7B3F2A)' }}>
                {match.profile?.photos?.[0]
                  ? <img src={match.profile.photos[0]} className="w-full h-full object-cover" />
                  : '🧑‍🎓'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-semibold text-sm">{match.profile?.name}</span>
                  <span className="text-xs" style={{ color: 'var(--text-soft)' }}>
                    {match.lastMessage
                      ? new Date(match.lastMessage.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                      : 'New!'}
                  </span>
                </div>
                <p className="text-xs truncate" style={{ color: 'var(--text-soft)' }}>
                  {match.lastMessage?.content || 'You matched! Say hello 👋'}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
