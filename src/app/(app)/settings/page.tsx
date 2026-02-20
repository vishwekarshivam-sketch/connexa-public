'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [hideFromDept, setHideFromDept] = useState(false)
  const [hideFromHostel, setHideFromHostel] = useState(false)
  const [saving, setSaving] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const primaryPhoto = typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : ''

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (data) {
        setProfile(data)
        setHideFromDept(data.hide_from_dept || false)
        setHideFromHostel(data.hide_from_hostel || false)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function saveSettings() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('profiles').update({
      hide_from_dept: hideFromDept,
      hide_from_hostel: hideFromHostel
    }).eq('id', user.id)
    setSaving(false)
    alert('Saved!')
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
  }

  function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
    return (
      <button onClick={onToggle} style={{
        width: 40, height: 22, borderRadius: 99, border: 'none', cursor: 'pointer', flexShrink: 0,
        background: on ? 'var(--maroon)' : 'var(--border)', position: 'relative'
      }}>
        <div style={{
          position: 'absolute', top: 3, width: 16, height: 16,
          background: 'white', borderRadius: '50%', transition: 'all 0.2s',
          [on ? 'right' : 'left']: 3
        }} />
      </button>
    )
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 10% 2%, rgba(247,185,132,0.26), transparent 24%), radial-gradient(circle at 92% 0%, rgba(123,28,28,0.16), transparent 30%), var(--warm-white)'
      }}>
      <p style={{ color: '#6f4d4d' }}>Loading...</p>
    </div>
  )

  return (
    <div
      className="flex flex-col min-h-screen pb-24"
      style={{
        background:
          'radial-gradient(circle at 10% 2%, rgba(247,185,132,0.26), transparent 24%), radial-gradient(circle at 92% 0%, rgba(123,28,28,0.16), transparent 30%), var(--warm-white)'
      }}
    >
      <div className="px-4 pt-4 pb-3">
        <div className="rounded-2xl px-4 py-3 flex items-center justify-between"
          style={{ background: 'rgba(255,255,255,0.84)', border: '1px solid #ead8c8', backdropFilter: 'blur(10px)' }}>
          <div className="flex items-center gap-3">
            <Link href="/discover"
              className="no-underline font-semibold text-xs px-3 py-1.5 rounded-full"
              style={{ background: 'rgba(255,248,241,0.92)', border: '1px solid #e3c7b2', color: '#7a2b2b' }}>← Back</Link>
            <h1 className="font-display-premium text-5xl leading-none" style={{ color: '#2f1515' }}>Profile</h1>
          </div>
          <button onClick={saveSettings}
            className="text-xs font-semibold px-4 py-2 rounded-xl"
            style={{ background: 'linear-gradient(136deg, #6f1919, #b35f44)', color: '#fff4ea' }}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="mx-4 mt-4 p-4 rounded-2xl flex items-center gap-3"
        style={{
          background: 'linear-gradient(155deg, rgba(255,248,241,0.9), rgba(250,231,216,0.82))',
          border: '1px solid #e7d1bf',
          boxShadow: '0 10px 18px rgba(65, 29, 20, 0.11)'
        }}>
        <div
          className="rounded-full overflow-hidden flex items-center justify-center flex-shrink-0"
          style={{
            width: 64,
            height: 64,
            minWidth: 64,
            minHeight: 64,
            backgroundColor: '#C4956A',
            backgroundImage: primaryPhoto ? `url("${primaryPhoto}")` : 'linear-gradient(135deg, #C4956A, #7B3F2A)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        >
          {!primaryPhoto && <span className="text-3xl">🧑‍🎓</span>}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-base m-0" style={{ color: '#2f1717' }}>{profile?.name || 'Your Name'}</p>
          <p className="text-sm m-0 mt-0.5" style={{ color: '#6f4d4d' }}>
            {profile?.department || '—'} · {profile?.year || '—'}
          </p>
          {profile?.looking_for && (
            <p className="text-xs mt-0.5 m-0" style={{ color: '#7a2a22' }}>
              Looking for: {profile.looking_for}
            </p>
          )}
        </div>
        <Link href="/onboarding/details"
          className="text-xs font-semibold px-3 py-2 rounded-xl no-underline"
          style={{ background: 'rgba(255,245,236,0.95)', border: '1px solid #e3c8b2', color: '#6f4b4b' }}>
          Edit
        </Link>
      </div>

      {profile?.bio && (
        <div className="mx-4 mt-3 p-4 rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.74)', border: '1px solid #ead8c8' }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: '#7a5656' }}>Bio</p>
          <p className="text-sm leading-relaxed m-0" style={{ color: '#4e3232' }}>{profile.bio}</p>
        </div>
      )}

      {profile?.interests?.length > 0 && (
        <div className="mx-4 mt-3 p-4 rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.74)', border: '1px solid #ead8c8' }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: '#7a5656' }}>Interests</p>
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((t: string) => (
              <span key={t} className="px-3 py-1 rounded-full text-xs"
                style={{ background: 'rgba(255,246,236,0.98)', border: '1px solid #e2c8b0', color: '#6f4b4b' }}>{t}</span>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs font-bold uppercase tracking-wide px-4 pt-5 pb-2"
        style={{ color: '#7a5656' }}>Privacy</p>
      <div className="mx-4 rounded-2xl overflow-hidden" style={{ border: '1px solid #ead8c8' }}>
        {[
          { label: 'Hide from my department', sub: `People in ${profile?.department || 'your dept'} won't see you`, val: hideFromDept, set: setHideFromDept },
          { label: 'Hide from my hostel', sub: 'People in your hostel won\'t see you', val: hideFromHostel, set: setHideFromHostel },
        ].map((item, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3.5"
            style={{ background: 'rgba(255,255,255,0.74)', borderBottom: i === 0 ? '1px solid #ead8c8' : 'none' }}>
            <div>
              <p className="text-sm font-medium m-0" style={{ color: '#2f1717' }}>{item.label}</p>
              <p className="text-xs m-0 mt-1" style={{ color: '#6f4d4d' }}>{item.sub}</p>
            </div>
            <Toggle on={item.val} onToggle={() => item.set(p => !p)} />
          </div>
        ))}
      </div>

      <div className="mx-4 mt-4 p-4 rounded-2xl"
        style={{ background: 'rgba(255,235,235,0.72)', border: '1px solid #efd2d2' }}>
        <p className="text-xs font-bold mb-1 m-0" style={{ color: '#7a2a22' }}>Your data is yours</p>
        <p className="text-xs leading-relaxed m-0 mt-2" style={{ color: '#6f4d4d' }}>
          Your email is never shown to other users. Delete your account anytime to erase all data permanently.
        </p>
      </div>

      <div className="px-4 mt-4 flex flex-col gap-3 pb-8">
        <button onClick={signOut} className="w-full py-3.5 rounded-2xl font-semibold text-sm"
          style={{ background: 'rgba(255,245,236,0.95)', border: '1px solid #e3c8b2', color: '#6f4b4b' }}>Sign Out</button>
        <button className="w-full py-3.5 rounded-2xl font-semibold text-sm"
          style={{ background: 'rgba(254,240,240,0.9)', border: '1px solid #f1caca', color: '#b83232' }}>Delete Account</button>
      </div>
    </div>
  )
}
