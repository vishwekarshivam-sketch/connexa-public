'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

const DEPT_FILTERS = ['All', 'CSE', 'EE', 'ME', 'ChE', 'Civil', 'Physics', 'Maths', 'Other']

export default function DiscoverPage() {
  const [allProfiles, setAllProfiles] = useState<any[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showMatch, setShowMatch] = useState(false)
  const [matchedName, setMatchedName] = useState('')
  const [userId, setUserId] = useState('')
  const supabase = createClient()

  useEffect(() => { loadProfiles() }, [])

  useEffect(() => {
    let filtered = allProfiles
    if (activeFilter !== 'All') filtered = filtered.filter(p => p.department === activeFilter)
    if (search.trim()) filtered = filtered.filter(p => p.name?.toLowerCase().includes(search.toLowerCase()))
    setProfiles(filtered)
  }, [search, activeFilter, allProfiles])

  async function loadProfiles() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    setUserId(user.id)

    const { data: likes } = await supabase.from('likes').select('to_user').eq('from_user', user.id)
    const { data: blocks } = await supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id)

    const seen = [
      ...(likes?.map((l: any) => l.to_user) || []),
      ...(blocks?.map((b: any) => b.blocked_id) || []),
      user.id
    ]

    let query = supabase
      .from('profiles')
      .select('*')
      .eq('is_visible', true)
      .not('name', 'is', null)
      .not('id', 'eq', user.id)

    // Only apply the 'not in' filter if there are other seen users
    const otherSeen = seen.filter((id: string) => id !== user.id)
    if (otherSeen.length > 0) {
      query = query.not('id', 'in', `(${otherSeen.join(',')})`)
    }

    const { data, error } = await query
    if (error) console.error('Discover error:', error)
    setAllProfiles(data || [])
    setProfiles(data || [])
    setLoading(false)
  }

  async function handleLike() {
    const current = profiles[0]
    if (!current || !userId) return
    await supabase.from('likes').insert({ from_user: userId, to_user: current.id })
    const { data: match } = await supabase.from('matches').select('id')
      .or(`and(user1.eq.${userId},user2.eq.${current.id}),and(user1.eq.${current.id},user2.eq.${userId})`)
      .maybeSingle()
    if (match) { setMatchedName(current.name); setShowMatch(true) }
    setAllProfiles(prev => prev.filter(p => p.id !== current.id))
  }

  function handlePass() {
    const current = profiles[0]
    if (!current) return
    setAllProfiles(prev => prev.filter(p => p.id !== current.id))
  }

  const currentProfile = profiles[0]

  if (showMatch) return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-8"
      style={{ background: 'linear-gradient(160deg, #7B1C1C 0%, #3D0C0C 100%)' }}>
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="font-serif text-4xl mb-3" style={{ color: '#C9A84C' }}>It is a Match!</h1>
      <p className="text-sm mb-10" style={{ color: 'rgba(250,246,239,0.6)' }}>You and {matchedName} liked each other!</p>
      <div className="flex flex-col gap-3 w-full">
        <Link href="/matches" className="w-full py-4 rounded-2xl font-bold text-base text-center" style={{ background: '#C9A84C', color: '#1A0A0A' }}>Send a Message</Link>
        <button onClick={() => setShowMatch(false)} className="w-full py-4 rounded-2xl font-medium text-base" style={{ border: '1.5px solid rgba(250,246,239,0.25)', color: '#FAF6EF' }}>Keep Browsing</button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col min-h-screen pb-24">
      <div className="flex items-center justify-between px-5 py-4" style={{ background: 'white', borderBottom: '1px solid var(--border)' }}>
        <span className="font-serif text-2xl" style={{ color: 'var(--maroon)' }}>connexa</span>
        <Link href="/settings" className="text-xl">⚙️</Link>
      </div>

      <div className="px-4 pt-3 pb-2" style={{ background: 'white' }}>
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl" style={{ background: 'var(--pill-bg)', border: '1.5px solid var(--border)' }}>
          <span style={{ color: 'var(--text-soft)' }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name..."
            className="flex-1 text-sm outline-none bg-transparent" style={{ fontFamily: 'DM Sans, sans-serif' }} />
          {search && <button onClick={() => setSearch('')} style={{ color: 'var(--text-soft)' }}>✕</button>}
        </div>
      </div>

      <div className="flex gap-2 px-4 pb-3 overflow-x-auto" style={{ background: 'white', borderBottom: '1px solid var(--border)' }}>
        {DEPT_FILTERS.map(f => (
          <button key={f} onClick={() => setActiveFilter(f)}
            className="px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0"
            style={{ background: activeFilter === f ? '#F5E8E8' : 'var(--pill-bg)', border: `1.5px solid ${activeFilter === f ? 'var(--maroon)' : 'var(--border)'}`, color: activeFilter === f ? 'var(--maroon)' : 'var(--text-soft)' }}>{f}</button>
        ))}
      </div>

      <div className="flex-1 px-4 py-4 flex flex-col gap-4">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
            <div className="text-4xl">⏳</div>
            <p style={{ color: 'var(--text-soft)' }}>Finding people nearby...</p>
          </div>
        ) : currentProfile ? (
          <>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <div className="h-72 flex items-center justify-center relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #C4956A 0%, #7B3F2A 100%)' }}>
                {currentProfile.photos?.[0] ? <img src={currentProfile.photos[0]} className="w-full h-full object-cover" /> : <span className="text-8xl">🧑‍🎓</span>}
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'rgba(255,255,255,0.92)', color: 'var(--maroon)' }}>{currentProfile.department} · {currentProfile.year}</div>
                <div className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(0,0,0,0.4)', color: 'white' }}>{profiles.length} nearby</div>
              </div>
              <div className="p-4">
                <span className="font-serif text-2xl">{currentProfile.name}</span>
                <p className="text-sm mt-0.5" style={{ color: 'var(--text-soft)' }}>{currentProfile.department} · {currentProfile.year}{currentProfile.hostel ? ` · ${currentProfile.hostel}` : ''}</p>
                {currentProfile.bio && <p className="text-sm mt-3 leading-relaxed">{currentProfile.bio}</p>}
                <div className="flex flex-wrap gap-2 mt-3">
                  {currentProfile.interests?.map((tag: string) => (
                    <span key={tag} className="px-3 py-1 rounded-full text-xs" style={{ background: 'var(--pill-bg)', color: 'var(--text-soft)' }}>{tag}</span>
                  ))}
                  {currentProfile.looking_for && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: '#F5E8E8', color: 'var(--maroon)' }}>{currentProfile.looking_for}</span>
                  )}
                </div>
              </div>
              <div className="flex gap-3 px-4 pb-4">
                <button onClick={handlePass} className="flex-1 py-3 rounded-xl font-semibold text-sm" style={{ background: 'var(--pill-bg)', color: 'var(--text-soft)' }}>Pass</button>
                <button onClick={handleLike} className="flex-1 py-3 rounded-xl font-semibold text-sm" style={{ background: 'var(--maroon)', color: 'white' }}>❤️ Like</button>
              </div>
            </div>
            {profiles[1] && (
              <div className="rounded-2xl px-4 py-3 flex items-center gap-3" style={{ background: 'white', border: '1px solid var(--border)' }}>
                <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0" style={{ background: 'linear-gradient(135deg, #C4956A, #7B3F2A)' }}>
                  {profiles[1].photos?.[0] ? <img src={profiles[1].photos[0]} className="w-full h-full object-cover" /> : <span className="flex items-center justify-center h-full text-xl">🧑‍🎓</span>}
                </div>
                <div><p className="font-semibold text-sm">{profiles[1].name}</p><p className="text-xs" style={{ color: 'var(--text-soft)' }}>{profiles[1].department}</p></div>
                <span className="ml-auto text-xs" style={{ color: 'var(--text-soft)' }}>Up next →</span>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
            <div className="text-6xl mb-4">{search || activeFilter !== 'All' ? '🔍' : '✨'}</div>
            <div className="font-serif text-2xl mb-2">{search || activeFilter !== 'All' ? 'No results found' : "You're all caught up!"}</div>
            <p className="text-sm" style={{ color: 'var(--text-soft)' }}>{search || activeFilter !== 'All' ? 'Try a different name or filter' : 'Check back later for new profiles.'}</p>
            {(search || activeFilter !== 'All') && (
              <button onClick={() => { setSearch(''); setActiveFilter('All') }} className="mt-4 px-6 py-2.5 rounded-xl text-sm font-semibold" style={{ background: 'var(--pill-bg)', color: 'var(--maroon)' }}>Clear filters</button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
