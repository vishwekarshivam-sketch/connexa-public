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
    <div className="min-h-screen flex items-center justify-center">
      <p style={{ color: 'var(--text-soft)' }}>Loading...</p>
    </div>
  )

  return (
    <div className="flex flex-col min-h-screen pb-24">
      <div className="px-4 py-4 flex items-center justify-between" style={{ background: 'white', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <Link href="/discover" style={{ color: 'var(--text-soft)', fontSize: 22, textDecoration: 'none' }}>←</Link>
          <h1 className="font-serif text-2xl">Profile & Settings</h1>
        </div>
        <button onClick={saveSettings}
          className="text-sm font-semibold px-4 py-1.5 rounded-lg"
          style={{ background: 'var(--maroon)', color: 'white' }}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="mx-4 mt-4 p-4 rounded-2xl flex items-center gap-3"
        style={{ background: 'white', border: '1px solid var(--border)' }}>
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
          <p className="font-semibold text-base">{profile?.name || 'Your Name'}</p>
          <p className="text-sm" style={{ color: 'var(--text-soft)' }}>
            {profile?.department || '—'} · {profile?.year || '—'}
          </p>
          {profile?.looking_for && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--maroon)' }}>
              Looking for: {profile.looking_for}
            </p>
          )}
        </div>
        <Link href="/onboarding/details"
          className="text-sm font-semibold px-3 py-2 rounded-xl"
          style={{ background: 'var(--pill-bg)', color: 'var(--maroon)', textDecoration: 'none' }}>
          Edit
        </Link>
      </div>

      {profile?.bio && (
        <div className="mx-4 mt-3 p-4 rounded-2xl" style={{ background: 'white', border: '1px solid var(--border)' }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-1.5" style={{ color: 'var(--text-soft)' }}>Bio</p>
          <p className="text-sm leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {profile?.interests?.length > 0 && (
        <div className="mx-4 mt-3 p-4 rounded-2xl" style={{ background: 'white', border: '1px solid var(--border)' }}>
          <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--text-soft)' }}>Interests</p>
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((t: string) => (
              <span key={t} className="px-3 py-1 rounded-full text-xs"
                style={{ background: 'var(--pill-bg)', color: 'var(--text-soft)' }}>{t}</span>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs font-bold uppercase tracking-wide px-4 pt-5 pb-2"
        style={{ color: 'var(--text-soft)' }}>Privacy</p>
      <div className="mx-4 rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        {[
          { label: 'Hide from my department', sub: `People in ${profile?.department || 'your dept'} won't see you`, val: hideFromDept, set: setHideFromDept },
          { label: 'Hide from my hostel', sub: 'People in your hostel won\'t see you', val: hideFromHostel, set: setHideFromHostel },
        ].map((item, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3.5"
            style={{ background: 'white', borderBottom: i === 0 ? '1px solid var(--border)' : 'none' }}>
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs" style={{ color: 'var(--text-soft)' }}>{item.sub}</p>
            </div>
            <Toggle on={item.val} onToggle={() => item.set(p => !p)} />
          </div>
        ))}
      </div>

      <div className="mx-4 mt-4 p-4 rounded-2xl" style={{ background: '#F5E8E8' }}>
        <p className="text-xs font-bold mb-1" style={{ color: 'var(--maroon)' }}>Your data is yours</p>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-soft)' }}>
          Your email is never shown to other users. Delete your account anytime to erase all data permanently.
        </p>
      </div>

      <div className="px-4 mt-4 flex flex-col gap-3 pb-8">
        <button onClick={signOut} className="w-full py-3.5 rounded-2xl font-semibold text-sm"
          style={{ background: 'var(--pill-bg)', color: 'var(--text-soft)' }}>Sign Out</button>
        <button className="w-full py-3.5 rounded-2xl font-semibold text-sm"
          style={{ background: '#FEF0F0', color: '#C0392B' }}>Delete Account</button>
      </div>
    </div>
  )
}
