'use client'
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

type MatchPool = 'A' | 'B'

type DropState = {
  is_frozen: boolean
  freeze_until: string | null
  next_drop_at: string | null
  weekend_key: string | null
}

const DEPT_FILTERS = ['All', 'CSE', 'EE', 'ME', 'EP', 'ECO', 'IEOR', 'BS MATHS', 'BS CHEM', 'CHEM', 'MEMS', 'ENERGY SCIENCE', 'OTHERS']

export default function DiscoverPage() {
  const supabase = createClient()
  const [allProfiles, setAllProfiles] = useState<any[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [spotlightProfiles, setSpotlightProfiles] = useState<any[]>([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showMatch, setShowMatch] = useState(false)
  const [matchedName, setMatchedName] = useState('')
  const [matchedPool, setMatchedPool] = useState<MatchPool>('B')
  const [userId, setUserId] = useState('')
  const [notice, setNotice] = useState('')
  const [dropState, setDropState] = useState<DropState>({
    is_frozen: false,
    freeze_until: null,
    next_drop_at: null,
    weekend_key: null,
  })

  useEffect(() => {
    loadProfiles()
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    let filtered = allProfiles
    if (activeFilter !== 'All') filtered = filtered.filter(p => p.department === activeFilter)
    if (search.trim()) filtered = filtered.filter(p => p.name?.toLowerCase().includes(search.toLowerCase()))
    setProfiles(filtered)
  }, [search, activeFilter, allProfiles])

  async function loadProfiles() {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    setUserId(user.id)

    const { data: dropData } = await supabase.rpc('run_due_match_drops')
    const nextState: DropState = {
      is_frozen: Boolean(dropData?.is_frozen),
      freeze_until: dropData?.freeze_until || null,
      next_drop_at: dropData?.next_drop_at || null,
      weekend_key: dropData?.weekend_key || null,
    }

    setDropState(nextState)

    if (typeof window !== 'undefined') {
      const previousFreezeState = window.localStorage.getItem('connexa_pool_a_freeze_state')
      if (nextState.is_frozen) {
        setNotice('Swiping/Exploring freezed till Wednesday')
        window.localStorage.setItem('connexa_pool_a_freeze_state', 'frozen')
      } else {
        if (previousFreezeState === 'frozen') {
          setNotice('Matches are now open, you can swipe profiles')
        }
        window.localStorage.setItem('connexa_pool_a_freeze_state', 'open')
      }
    }

    if (nextState.is_frozen) {
      const { data: suggestions } = await supabase
        .from('compatibility_suggestions')
        .select('suggested_user_id, score, weekend_key')
        .eq('user_id', user.id)
        .eq('weekend_key', nextState.weekend_key || '')
        .order('score', { ascending: false })
        .limit(3)

      if (!suggestions || suggestions.length === 0) {
        setSpotlightProfiles([])
        setAllProfiles([])
        setProfiles([])
        setLoading(false)
        return
      }

      const orderedIds = suggestions.map((item: any) => item.suggested_user_id)
      const scoreById = new Map(suggestions.map((item: any) => [item.suggested_user_id, item.score]))

      const { data: candidateProfiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', orderedIds)

      const profileById = new Map((candidateProfiles || []).map((p: any) => [p.id, p]))
      const merged = orderedIds
        .map((id: string) => {
          const profile = profileById.get(id)
          if (!profile) return null
          return { ...profile, score: scoreById.get(id) || 0 }
        })
        .filter(Boolean)

      setSpotlightProfiles(merged)
      setAllProfiles([])
      setProfiles([])
      setLoading(false)
      return
    }

    setSpotlightProfiles([])

    const [{ data: likes }, { data: blocks }] = await Promise.all([
      supabase.from('likes').select('to_user').eq('from_user', user.id),
      supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id),
    ])

    const seen = [
      ...(likes?.map((l: any) => l.to_user) || []),
      ...(blocks?.map((b: any) => b.blocked_id) || []),
      user.id,
    ]

    let query = supabase
      .from('profiles')
      .select('*')
      .eq('is_visible', true)
      .eq('onboarding_completed', true)
      .not('name', 'is', null)
      .not('id', 'eq', user.id)

    const otherSeen = seen.filter((id: string) => id !== user.id)
    if (otherSeen.length > 0) {
      query = query.not('id', 'in', `(${otherSeen.join(',')})`)
    }

    const { data, error } = await query
    if (error) {
      console.error('Discover error:', error)
    }

    setAllProfiles(data || [])
    setProfiles(data || [])
    setLoading(false)
  }

  async function handleLike(pool: MatchPool) {
    const current = profiles[0]
    if (!current || !userId) return

    const { error } = await supabase
      .from('likes')
      .insert({ from_user: userId, to_user: current.id, pool })

    if (error) {
      setNotice('Could not save your like. Please retry.')
      return
    }

    if (pool === 'A') {
      setNotice('Saved to Dating/Friendship pool for Weekend Match Drop.')
    } else {
      setNotice('Saved to Study Partner pool.')

      const { data: match } = await supabase
        .from('matches')
        .select('id')
        .eq('pool', 'B')
        .or(`and(user1.eq.${userId},user2.eq.${current.id}),and(user1.eq.${current.id},user2.eq.${userId})`)
        .maybeSingle()

      if (match) {
        setMatchedName(current.name)
        setMatchedPool('B')
        setShowMatch(true)
      }
    }

    setAllProfiles(prev => prev.filter(p => p.id !== current.id))
  }

  function handlePass() {
    const current = profiles[0]
    if (!current) return
    setAllProfiles(prev => prev.filter(p => p.id !== current.id))
  }

  const currentProfile = profiles[0]
  const promptPreview = currentProfile?.prompt_responses?.slice(0, 2) || []

  const freezeUntilLabel = useMemo(() => {
    if (!dropState.freeze_until) return ''
    return new Date(dropState.freeze_until).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }, [dropState.freeze_until])

  const nextDropLabel = useMemo(() => {
    if (!dropState.next_drop_at) return ''
    return new Date(dropState.next_drop_at).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }, [dropState.next_drop_at])

  if (showMatch) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-8"
        style={{ background: 'linear-gradient(160deg, #7B1C1C 0%, #3D0C0C 100%)' }}>
        <div className="text-6xl mb-6">🎉</div>
        <h1 className="font-serif text-4xl mb-3" style={{ color: '#C9A84C' }}>It is a Match!</h1>
        <p className="text-sm mb-10" style={{ color: 'rgba(250,246,239,0.6)' }}>
          {matchedPool === 'B'
            ? `You and ${matchedName} are now connected for Study Partner/Group.`
            : `You and ${matchedName} liked each other!`}
        </p>
        <div className="flex flex-col gap-3 w-full">
          <Link href="/chat" className="w-full py-4 rounded-2xl font-bold text-base text-center" style={{ background: '#C9A84C', color: '#1A0A0A' }}>Open Chats</Link>
          <button onClick={() => setShowMatch(false)} className="w-full py-4 rounded-2xl font-medium text-base" style={{ border: '1.5px solid rgba(250,246,239,0.25)', color: '#FAF6EF' }}>Keep Browsing</button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col min-h-screen pb-24 aurora-shell"
      style={{
        background: 'var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="glass-ticket glass-ticket-head px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] m-0" style={{ color: '#8d6262' }}>Weekend Match Drop</p>
              <span className="font-display-premium text-4xl leading-none" style={{ color: '#4a1f1f' }}>Discover</span>
            </div>
            <Link href="/settings"
              className="pearl-cta px-3 py-2 rounded-xl text-xs font-semibold no-underline">
              Settings
            </Link>
          </div>

          <div className="mt-3 rounded-xl px-3 py-2"
            style={{ background: 'rgba(255,246,237,0.8)', border: '1px solid #e9d2bf' }}>
            {dropState.is_frozen ? (
              <p className="text-xs m-0" style={{ color: '#6f4d4d' }}>
                Swiping/Exploring freezed till Wednesday <strong>{freezeUntilLabel || '00:00 IST'}</strong>. Spotlight profiles are shown below.
              </p>
            ) : (
              <p className="text-xs m-0" style={{ color: '#6f4d4d' }}>
                Next Match Drop: <strong>{nextDropLabel || 'Friday/Saturday 9:00 PM IST'}</strong>
              </p>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div className="px-4">
          <div className="rounded-xl px-3 py-2 text-xs font-medium glass-ticket"
            style={{ background: 'rgba(123,28,28,0.1)', border: '1px solid rgba(123,28,28,0.2)', color: '#6e2722' }}>
            {notice}
          </div>
        </div>
      )}

      {!dropState.is_frozen && (
        <>
          <div className="px-4 pb-2">
            <div className="glass-ticket flex items-center gap-2 px-3 py-2.5 rounded-xl">
              <span style={{ color: '#7a5656' }}>🔍</span>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name..."
                className="flex-1 text-sm outline-none bg-transparent"
                style={{ fontFamily: 'DM Sans, sans-serif', color: '#4d2d2d' }}
              />
              {search && <button onClick={() => setSearch('')} style={{ color: '#7a5656' }}>✕</button>}
            </div>
          </div>

          <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
            {DEPT_FILTERS.map(f => (
              <button key={f} onClick={() => setActiveFilter(f)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap flex-shrink-0 transition-all ${activeFilter === f ? 'pearl-cta' : 'glass-chip'}`}
                style={{
                  background: activeFilter === f ? undefined : undefined,
                  border: `1px solid ${activeFilter === f ? '#7f281f' : '#e6d1bf'}`,
                  color: activeFilter === f ? '#fff2e8' : '#775353'
                }}>{f}</button>
            ))}
          </div>
        </>
      )}

      <div className="flex-1 px-4 py-4 flex flex-col gap-4">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
            <div className="text-4xl">⏳</div>
            <p style={{ color: 'var(--text-soft)' }}>Loading your campus queue...</p>
          </div>
        ) : dropState.is_frozen ? (
          spotlightProfiles.length > 0 ? (
            <>
              {spotlightProfiles.map((profile: any, index: number) => {
                const topPhoto = typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : ''
                return (
                  <div key={profile.id}
                    className="rounded-2xl p-4"
                    style={{
                      background: 'linear-gradient(160deg, rgba(255,245,236,0.96), rgba(247,229,214,0.9))',
                      border: '1px solid #e6ccb7',
                      boxShadow: '0 14px 24px rgba(55,25,16,0.16)'
                    }}>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] uppercase tracking-[0.16em] font-semibold m-0" style={{ color: '#8a5f4b' }}>
                        Spotlight {index + 1}
                      </p>
                      <span className="text-[11px] px-2 py-1 rounded-full" style={{ background: 'rgba(122,35,28,0.09)', color: '#7c241d' }}>
                        Compatibility: {Math.round(Number(profile.score || 0))}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="rounded-full overflow-hidden flex items-center justify-center text-3xl"
                        style={{ width: 64, height: 64, minWidth: 64, minHeight: 64, background: 'linear-gradient(135deg, #C4956A 0%, #7B3F2A 100%)' }}>
                        {topPhoto
                          ? <img src={topPhoto} alt={`${profile.name} profile`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          : '🧑‍🎓'}
                      </div>

                      <div className="min-w-0">
                        <p className="font-display-premium text-3xl leading-none m-0" style={{ color: '#2f1515' }}>{profile.name}</p>
                        <p className="text-sm mt-1 mb-0" style={{ color: '#765050' }}>
                          {profile.department || 'IIT Bombay'} {profile.year ? `· ${profile.year}` : ''}
                        </p>
                      </div>
                    </div>

                    {profile.bio && (
                      <p className="text-sm leading-relaxed mt-3 mb-0" style={{ color: '#4e3232' }}>{profile.bio}</p>
                    )}

                    {profile.interests?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {profile.interests.slice(0, 5).map((tag: string) => (
                          <span key={`${profile.id}-${tag}`} className="px-3 py-1 rounded-full text-xs"
                            style={{ background: 'rgba(255,246,236,0.98)', border: '1px solid #e2c8b0', color: '#6f4b4b' }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-14">
              <div className="w-full rounded-3xl p-6"
                style={{
                  background: 'linear-gradient(158deg, rgba(255,247,239,0.95), rgba(247,228,211,0.8))',
                  border: '1px solid #e5ccb9',
                  boxShadow: '0 18px 32px rgba(73,34,22,0.14)'
                }}>
                <p className="text-[11px] uppercase tracking-[0.2em] m-0" style={{ color: '#8e6666' }}>Weekend Freeze</p>
                <h2 className="font-display-premium text-4xl leading-none mt-2 mb-1" style={{ color: '#321717' }}>
                  No spotlight this cycle
                </h2>
                <p className="text-sm m-0" style={{ color: '#6e4d4d' }}>
                  You did not receive a weekend drop match and there are no mutual compatible spotlight profiles yet.
                </p>
              </div>
            </div>
          )
        ) : currentProfile ? (
          <>
            <div className="relative rounded-[22px] overflow-hidden"
              style={{
                background: 'linear-gradient(160deg, rgba(255,245,236,0.96), rgba(247,229,214,0.9))',
                border: '1px solid #e6ccb7',
                boxShadow: '0 20px 34px rgba(55,25,16,0.18), inset 0 1px 0 rgba(255,255,255,0.7)'
              }}>
              <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em] font-semibold" style={{ color: '#8a5f4b' }}>Discovery Queue</span>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: 'rgba(122,35,28,0.09)', color: '#7c241d' }}>
                  {profiles.length} nearby
                </span>
              </div>

              <div className="h-72 flex items-center justify-center relative overflow-hidden rounded-2xl mx-3"
                style={{ background: 'linear-gradient(135deg, #C4956A 0%, #7B3F2A 100%)' }}>
                {currentProfile.photos?.[0]
                  ? <img src={currentProfile.photos[0]} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  : <span className="text-8xl">🧑‍🎓</span>}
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

              <div className="px-4 pb-4 space-y-2">
                <button onClick={handlePass} className="w-full py-3 rounded-xl font-semibold text-sm"
                  style={{ background: 'rgba(255,247,240,0.95)', border: '1px solid #e3c8b3', color: '#755151' }}>
                  Pass for now
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => handleLike('A')} className="py-3 rounded-xl font-semibold text-sm"
                    style={{ background: 'linear-gradient(136deg, #6f1919, #b35f44)', color: '#fff4ec', boxShadow: '0 10px 16px rgba(113,33,24,0.22)' }}>
                    ❤️ Dating/Friendship
                  </button>
                  <button onClick={() => handleLike('B')} className="py-3 rounded-xl font-semibold text-sm"
                    style={{ background: 'linear-gradient(136deg, #1f3f66, #2f6fa6)', color: '#eef7ff', boxShadow: '0 10px 16px rgba(25,53,86,0.22)' }}>
                    📚 Study Partner
                  </button>
                </div>

                <p className="text-[11px] m-0" style={{ color: '#775353' }}>
                  Pool A feeds the Friday/Saturday 9:00 PM IST Match Drop. Pool B can match instantly.
                </p>
              </div>
            </div>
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
                {search || activeFilter !== 'All' ? 'No profiles found' : "You're all caught up"}
              </h2>
              <p className="text-sm m-0" style={{ color: '#6e4d4d' }}>
                {search || activeFilter !== 'All' ? 'Try another filter combo.' : 'Fresh profiles will appear as soon as they join.'}
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
