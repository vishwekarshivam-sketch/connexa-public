'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BackIcon } from '@/components/icons'
import { useSFX } from '@/lib/sfx/useSFX'

type ProfileRecord = {
  id: string
  name: string | null
  photos: string[] | null
  department: string | null
  year: string | null
  looking_for: string | null
  interests: string[] | null
  bio: string | null
}
const PROFILE_NOT_FOUND_HEADLINE = 'This signal has gone quiet.'
const PROFILE_NOT_FOUND_BODY = 'This signal card may have been removed or set to private.'
const PROFILE_NOT_FOUND_CTA = '← Back to Orbits'

export default function PublicProfilePage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const sfx = useSFX()
  const profileId = params.id as string

  const [profile, setProfile] = useState<ProfileRecord | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('id, name, photos, department, year, looking_for, interests, bio')
        .eq('id', profileId)
        .maybeSingle()

      setProfile((data || null) as ProfileRecord | null)
      setLoading(false)
    }

    load()
  }, [profileId, supabase])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ color: '#6f4d4d' }}>
        Loading signal card...
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
        <p className="font-display-premium text-4xl leading-none mb-2" style={{ color: '#2d1414' }}>{PROFILE_NOT_FOUND_HEADLINE}</p>
        <p className="text-sm mb-6" style={{ color: '#6f4d4d' }}>{PROFILE_NOT_FOUND_BODY}</p>
        <Link href="/matches" className="px-5 py-2 rounded-xl no-underline text-sm font-semibold"
          onClick={() => sfx.profileNavigate()}
          style={{ background: 'linear-gradient(136deg, #6f1919, #b35f44)', color: '#fff4ea' }}>
          {PROFILE_NOT_FOUND_CTA}
        </Link>
      </div>
    )
  }

  const heroPhoto = typeof profile.photos?.[0] === 'string' ? profile.photos[0] : ''

  return (
    <div
      className="min-h-screen pb-24"
      style={{
        background:
          'radial-gradient(circle at 10% 2%, rgba(247,185,132,0.26), transparent 24%), radial-gradient(circle at 92% 0%, rgba(123,28,28,0.16), transparent 30%), var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="rounded-2xl px-4 py-3 flex items-center justify-between"
          style={{ background: 'rgba(255,255,255,0.84)', border: '1px solid #ead8c8' }}>
          <button onClick={() => { sfx.profilePanelClose(); router.back() }}
            className="text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ background: 'rgba(255,248,241,0.92)', border: '1px solid #e3c7b2', color: '#7a2b2b' }}>
            <span style={{ display: 'inline-flex', marginRight: 4, verticalAlign: 'middle' }}><BackIcon size={12} /></span>
            Back
          </button>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] m-0" style={{ color: '#7a5656' }}>Signal preview</p>
        </div>
      </div>

      <div className="px-4">
        <section className="rounded-3xl overflow-hidden"
          style={{ background: 'linear-gradient(155deg, rgba(255,248,241,0.9), rgba(250,231,216,0.82))', border: '1px solid #e7d1bf' }}>
          <div className="h-72" style={{ background: 'linear-gradient(135deg, #C4956A 0%, #7B3F2A 100%)' }}>
            {heroPhoto ? <img src={heroPhoto} alt={`${profile.name || 'Signal'} photo`} className="w-full h-full object-cover" /> : null}
          </div>
          <div className="p-4">
            <h1 className="font-display-premium text-5xl leading-none m-0" style={{ color: '#2f1515' }}>{profile.name || 'Unnamed'}</h1>
            <p className="text-sm mt-1 mb-0" style={{ color: '#6f4d4d' }}>
              {profile.department || '—'} · {profile.year || '—'}
            </p>
            {profile.looking_for && (
              <p className="text-xs mt-2 mb-0" style={{ color: '#7a2a22' }}>Orbit intent: {profile.looking_for}</p>
            )}
            {profile.bio && (
              <p className="text-sm mt-3 mb-0 leading-relaxed" style={{ color: '#4e3232' }}>{profile.bio}</p>
            )}
            {profile.interests?.length ? (
              <div className="flex flex-wrap gap-2 mt-3">
                {profile.interests.map(tag => (
                  <span key={tag} className="px-3 py-1 rounded-full text-xs"
                    style={{ background: 'rgba(255,246,236,0.98)', border: '1px solid #e2c8b0', color: '#6f4b4b' }}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
