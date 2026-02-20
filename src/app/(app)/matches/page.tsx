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
      if (!user) {
        setLoading(false)
        return
      }

      await supabase.rpc('run_due_match_drops')

      const { data } = await supabase
        .from('matches')
        .select(`
          id, created_at, pool, status, closed_reason,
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
    <div
      className="flex flex-col min-h-screen pb-24 aurora-shell"
      style={{
        background: 'var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="glass-ticket glass-ticket-head px-4 py-3">
          <h1 className="font-display-premium text-5xl leading-none" style={{ color: '#2f1515' }}>Your Matches</h1>
          <p className="text-sm mt-1" style={{ color: '#755151' }}>{matches.length} connections</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 flex flex-col gap-3">
        {loading ? (
          <div className="flex-1 flex items-center justify-center py-20 rounded-2xl glass-ticket">
            <p style={{ color: '#6f4d4d' }}>Loading matches...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20 rounded-2xl glass-ticket">
            <div className="text-6xl mb-4">💫</div>
            <div className="font-display-premium text-4xl leading-none mb-2" style={{ color: '#2d1414' }}>No matches yet</div>
            <p className="text-sm mb-6" style={{ color: '#6f4d4d' }}>
              Start liking profiles to get your first match!
            </p>
            <Link href="/discover"
              className="pearl-cta px-6 py-3 rounded-xl font-semibold text-sm text-white no-underline">
              Go to Discover →
            </Link>
          </div>
        ) : (
          matches.map(match => {
            const primaryPhoto = typeof match.profile?.photos?.[0] === 'string' ? match.profile.photos[0] : ''
            const isDatingPool = match.pool === 'A'
            const isClosed = match.status === 'closed'
            const profileHref = match.profile?.id ? `/profile/${match.profile.id}` : '/matches'
            return (
            <article key={match.id} className="glass-ticket glass-ticket-row">
              <Link
                href={profileHref}
                className="glass-ticket-main no-underline"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="rounded-full flex items-center justify-center text-3xl flex-shrink-0 overflow-hidden"
                    style={{ width: 64, height: 64, minWidth: 64, minHeight: 64, background: 'linear-gradient(135deg, #C4956A, #7B3F2A)' }}
                  >
                    {primaryPhoto
                      ? <img src={primaryPhoto} alt={`${match.profile?.name || 'Match'} photo`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      : '🧑‍🎓'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5 gap-2">
                      <span className="font-semibold text-sm truncate" style={{ color: '#2f1717' }}>
                        {match.profile?.name || 'Match'}
                      </span>
                      <span className="text-xs whitespace-nowrap" style={{ color: '#775353' }}>
                        {match.lastMessage
                          ? new Date(match.lastMessage.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                          : 'New!'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{
                          background: isDatingPool ? 'rgba(123,28,28,0.12)' : 'rgba(31,63,102,0.12)',
                          color: isDatingPool ? '#7d241d' : '#1f3f66'
                        }}
                      >
                        {isDatingPool ? 'Pool A · Dating/Friendship' : 'Pool B · Study Partner'}
                      </span>
                      {isClosed && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                          style={{ background: 'rgba(0,0,0,0.08)', color: '#5f3f3f' }}>
                          Closed
                        </span>
                      )}
                    </div>
                    <p className="text-xs truncate m-0" style={{ color: '#6f4d4d' }}>
                      {isClosed
                        ? `Closed${match.closed_reason ? ` · ${match.closed_reason}` : ''}`
                        : (match.lastMessage?.content || 'Tap to open profile')}
                    </p>
                    <span className="inline-flex mt-2 text-[10px] font-semibold px-2.5 py-1 rounded-full glass-chip">
                      View profile
                    </span>
                  </div>
                </div>
              </Link>

              <Link
                href={`/chat/${match.id}`}
                className="pearl-cta px-3 py-2 rounded-xl text-xs font-semibold no-underline whitespace-nowrap"
                style={{
                  background: isClosed ? 'rgba(255,247,240,0.95)' : undefined,
                  color: isClosed ? '#6f4b4b' : undefined,
                  border: isClosed ? '1px solid #e3c8b3' : 'none'
                }}
              >
                {isClosed ? 'View' : 'Message'}
              </Link>
            </article>
          )})
        )}
      </div>
    </div>
  )
}
