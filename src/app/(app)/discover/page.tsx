'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

const DEPT_FILTERS = ['All', 'CSE', 'EE', 'ME', 'EP', 'ECO', 'IEOR', 'BS MATHS', 'BS CHEM', 'CHEM', 'MEMS', 'ENERGY SCIENCE', 'OTHERS']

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
  const promptPreview = currentProfile?.prompt_responses?.slice(0, 2) || []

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
    <div
      className="flex flex-col min-h-screen pb-24"
      style={{
        background:
          'radial-gradient(circle at 12% 4%, rgba(239,173,121,0.32), transparent 24%), radial-gradient(circle at 88% 0%, rgba(120,40,34,0.2), transparent 30%), var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="rounded-2xl px-4 py-3 flex items-center justify-between"
          style={{ background: 'rgba(255,255,255,0.82)', border: '1px solid #ecd9c8', backdropFilter: 'blur(10px)' }}>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] m-0" style={{ color: '#8d6262' }}>Luxury Discover</p>
            <span className="font-display-premium text-3xl leading-none" style={{ color: '#4a1f1f' }}>connexa</span>
          </div>
          <Link href="/settings"
            className="px-3 py-2 rounded-xl text-xs font-semibold no-underline"
            style={{ background: 'linear-gradient(132deg, #6b1616, #b25a43)', color: '#fff3e8' }}>
            Settings
          </Link>
        </div>
      </div>

      <div className="px-4 pb-2">
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(255,249,241,0.88)', border: '1px solid #e5ccbb' }}>
          <span style={{ color: '#7a5656' }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name..."
            className="flex-1 text-sm outline-none bg-transparent" style={{ fontFamily: 'DM Sans, sans-serif', color: '#4d2d2d' }} />
          {search && <button onClick={() => setSearch('')} style={{ color: '#7a5656' }}>✕</button>}
        </div>
      </div>

      <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
        {DEPT_FILTERS.map(f => (
          <button key={f} onClick={() => setActiveFilter(f)}
            className="px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap flex-shrink-0 transition-all"
            style={{
              background: activeFilter === f ? 'linear-gradient(132deg, #6d1818, #ae5e44)' : 'rgba(255,246,237,0.9)',
              border: `1px solid ${activeFilter === f ? '#7f281f' : '#e6d1bf'}`,
              color: activeFilter === f ? '#fff2e8' : '#775353'
            }}>{f}</button>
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
            <div className="relative rounded-[22px] overflow-hidden"
              style={{
                background: 'linear-gradient(160deg, rgba(255,245,236,0.96), rgba(247,229,214,0.9))',
                border: '1px solid #e6ccb7',
                boxShadow: '0 20px 34px rgba(55,25,16,0.18), inset 0 1px 0 rgba(255,255,255,0.7)'
              }}>
              <div className="absolute -left-5 top-[45%] w-10 h-10 rounded-full" style={{ background: 'var(--warm-white)', border: '1px solid #ead5c6' }} />
              <div className="absolute -right-5 top-[45%] w-10 h-10 rounded-full" style={{ background: 'var(--warm-white)', border: '1px solid #ead5c6' }} />

              <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em] font-semibold" style={{ color: '#8a5f4b' }}>Exclusive Ticket</span>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: 'rgba(122,35,28,0.09)', color: '#7c241d' }}>
                  {profiles.length} nearby
                </span>
              </div>

              <div className="h-72 flex items-center justify-center relative overflow-hidden rounded-2xl mx-3"
                style={{ background: 'linear-gradient(135deg, #C4956A 0%, #7B3F2A 100%)' }}>
                {currentProfile.photos?.[0] ? <img src={currentProfile.photos[0]} className="w-full h-full object-cover" /> : <span className="text-8xl">🧑‍🎓</span>}
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'rgba(255,255,255,0.9)', color: '#622020' }}>
                  {currentProfile.department} · {currentProfile.year}
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-end justify-between gap-2 pb-3 mb-3" style={{ borderBottom: '1px dashed #dabfa9' }}>
                  <div>
                    <span className="font-display-premium text-4xl leading-none" style={{ color: '#2f1515' }}>{currentProfile.name}</span>
                    <p className="text-sm mt-1" style={{ color: '#765050' }}>
                      {currentProfile.department} · {currentProfile.year}{currentProfile.hostel ? ` · ${currentProfile.hostel}` : ''}
                    </p>
                  </div>
                  {currentProfile.looking_for && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
                      style={{ background: 'rgba(125,36,29,0.12)', color: '#7a201d' }}>
                      {currentProfile.looking_for}
                    </span>
                  )}
                </div>

                {currentProfile.bio && <p className="text-sm leading-relaxed mb-3" style={{ color: '#4e3232' }}>{currentProfile.bio}</p>}

                {promptPreview.length > 0 && (
                  <div className="rounded-xl p-3 mb-3" style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid #ead3c0' }}>
                    <p className="m-0 text-[11px] uppercase tracking-[0.14em] font-semibold" style={{ color: '#8d6262' }}>Personality Snapshot</p>
                    {promptPreview.map((item: any, idx: number) => (
                      <p key={`${item.question}-${idx}`} className="m-0 text-xs mt-2 leading-relaxed" style={{ color: '#5f3f3f' }}>
                        <span style={{ color: '#7f2920', fontWeight: 700 }}>Q:</span> {item.question}
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {currentProfile.interests?.map((tag: string) => (
                    <span key={tag} className="px-3 py-1 rounded-full text-xs"
                      style={{ background: 'rgba(255,246,236,0.98)', border: '1px solid #e2c8b0', color: '#6f4b4b' }}>{tag}</span>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 px-4 pb-4">
                <button onClick={handlePass} className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: 'rgba(255,247,240,0.95)', border: '1px solid #e3c8b3', color: '#755151' }}>
                  Skip Gate
                </button>
                <button onClick={handleLike} className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: 'linear-gradient(136deg, #6f1919, #b35f44)', color: '#fff4ec', boxShadow: '0 10px 16px rgba(113,33,24,0.22)' }}>
                  Entry Approved
                </button>
              </div>
            </div>
            {profiles[1] && (
              <div className="rounded-2xl px-4 py-3 flex items-center gap-3"
                style={{ background: 'rgba(255,255,255,0.74)', border: '1px solid #e9d7c8' }}>
                <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0" style={{ background: 'linear-gradient(135deg, #C4956A, #7B3F2A)' }}>
                  {profiles[1].photos?.[0] ? <img src={profiles[1].photos[0]} className="w-full h-full object-cover" /> : <span className="flex items-center justify-center h-full text-xl">🧑‍🎓</span>}
                </div>
                <div>
                  <p className="font-semibold text-sm m-0">{profiles[1].name}</p>
                  <p className="text-xs m-0" style={{ color: '#6b4c4c' }}>{profiles[1].department}</p>
                </div>
                <span className="ml-auto text-xs" style={{ color: '#6b4c4c' }}>Next ticket →</span>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-14">
            <div className="w-full rounded-3xl p-6"
              style={{
                background: 'linear-gradient(158deg, rgba(255,247,239,0.95), rgba(247,228,211,0.8))',
                border: '1px solid #e5ccb9',
                boxShadow: '0 18px 32px rgba(73,34,22,0.14)'
              }}>
              <p className="text-[11px] uppercase tracking-[0.2em] m-0" style={{ color: '#8e6666' }}>Discover Status</p>
              <h2 className="font-display-premium text-4xl leading-none mt-2 mb-1" style={{ color: '#321717' }}>
                {search || activeFilter !== 'All' ? 'No tickets found' : "You're all caught up"}
              </h2>
              <p className="text-sm m-0" style={{ color: '#6e4d4d' }}>
                {search || activeFilter !== 'All' ? 'Try another filter combo.' : 'Fresh profiles will appear as soon as they join.'}
              </p>

              <div className="mt-5 flex flex-col gap-3 text-left">
                <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.72)', border: '1px solid #e7d0be' }}>
                  <p className="text-xs font-bold uppercase tracking-wide m-0" style={{ color: '#7d241d' }}>Boost Visibility</p>
                  <p className="text-xs mt-1 mb-3" style={{ color: '#6f4d4d' }}>Add sharper personality prompts to increase profile replies.</p>
                  <Link href="/onboarding/prompts"
                    className="inline-block px-4 py-2 rounded-xl text-xs font-semibold no-underline"
                    style={{ background: 'linear-gradient(132deg, #6c1818, #af5c43)', color: '#fff2e8' }}>
                    Update prompt answers
                  </Link>
                </div>

                <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.72)', border: '1px solid #e7d0be' }}>
                  <p className="text-xs font-bold uppercase tracking-wide m-0" style={{ color: '#7d241d' }}>Widen Reach</p>
                  <p className="text-xs mt-1 mb-3" style={{ color: '#6f4d4d' }}>Temporarily reset filters and refresh the queue.</p>
                  <button
                    onClick={() => { setSearch(''); setActiveFilter('All'); loadProfiles() }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold"
                    style={{ background: 'rgba(255,245,236,0.95)', border: '1px solid #e3c8b2', color: '#6f4b4b' }}
                  >
                    Expand filters now
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
