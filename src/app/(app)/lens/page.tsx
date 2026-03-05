'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PoolBGlassPanel, PoolBPillButton, PoolBSectionHeader } from '@/components/poolb'
import { useSFX } from '@/lib/sfx'
import styles from './lens.module.css'

type LensProfile = {
  id: string
  name: string | null
  photos: string[] | null
  department: string | null
  year: string | null
  looking_for: string | null
  bio: string | null
  interests: string[] | null
  hide_from_dept: boolean
  hide_from_hostel: boolean
}

const EMPTY_PROFILE: LensProfile = {
  id: '',
  name: null,
  photos: null,
  department: null,
  year: null,
  looking_for: null,
  bio: null,
  interests: null,
  hide_from_dept: false,
  hide_from_hostel: false,
}

function ToggleRow({
  title,
  subtitle,
  checked,
  disabled,
  onToggle,
}: {
  title: string
  subtitle: string
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <div className={styles.toggleRow}>
      <div className={styles.toggleMeta}>
        <p className={styles.toggleTitle}>{title}</p>
        <p className={styles.toggleSubtitle}>{subtitle}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        disabled={disabled}
        className={`${styles.toggle} ${checked ? styles.toggleOn : ''}`}
      >
        <span className={styles.toggleKnob} />
      </button>
    </div>
  )
}

export default function LensPage() {
  const router = useRouter()
  const supabase = createClient()
  const sfx = useSFX()

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<LensProfile>(EMPTY_PROFILE)
  const [userId, setUserId] = useState('')
  const [savingToggle, setSavingToggle] = useState<'hide_from_dept' | 'hide_from_hostel' | ''>('')
  const [signingOut, setSigningOut] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      setUserId(user.id)
      const { data } = await supabase
        .from('profiles')
        .select('id, name, photos, department, year, looking_for, bio, interests, hide_from_dept, hide_from_hostel')
        .eq('id', user.id)
        .maybeSingle()

      if (!data) {
        setProfile({ ...EMPTY_PROFILE, id: user.id })
        setLoading(false)
        return
      }

      setProfile({
        id: data.id,
        name: data.name || null,
        photos: Array.isArray(data.photos) ? data.photos : null,
        department: data.department || null,
        year: data.year || null,
        looking_for: data.looking_for || null,
        bio: data.bio || null,
        interests: Array.isArray(data.interests) ? data.interests : null,
        hide_from_dept: Boolean(data.hide_from_dept),
        hide_from_hostel: Boolean(data.hide_from_hostel),
      })

      setLoading(false)
    }

    void load()
  }, [router, supabase])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2400)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function updateVisibility(field: 'hide_from_dept' | 'hide_from_hostel') {
    if (!userId || savingToggle) return

    const previous = profile[field]
    const next = !previous

    setProfile((prev) => ({ ...prev, [field]: next }))
    setSavingToggle(field)

    const { error } = await supabase
      .from('profiles')
      .update({ [field]: next })
      .eq('id', userId)

    if (error) {
      sfx.lensWarning()
      setProfile((prev) => ({ ...prev, [field]: previous }))
      setNotice('Could not save visibility preference. Restored previous value.')
      setSavingToggle('')
      return
    }

    next ? sfx.lensToggleOn() : sfx.lensToggleOff()
    setSavingToggle('')
  }

  async function signOut() {
    if (signingOut) return
    sfx.lensAction()
    setSigningOut(true)
    await supabase.auth.signOut({ scope: 'local' })
    router.replace('/')
    router.refresh()
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <PoolBGlassPanel className={styles.zone}>
          <p className={styles.loadingText}>Calibrating lens…</p>
        </PoolBGlassPanel>
      </main>
    )
  }

  const name = profile.name || 'Your signal'
  const metaLine = [profile.department, profile.year].filter(Boolean).join(' · ') || 'IIT Bombay'
  const bio = profile.bio || 'No signal note added yet.'
  const interests = (profile.interests || []).slice(0, 8)

  return (
    <main className={styles.page}>
      {notice ? <p className={styles.notice}>{notice}</p> : null}

      <PoolBGlassPanel className={styles.zone}>
        <PoolBSectionHeader title="Identity Surface" meta="Zone 1" />

        <div className={styles.identityCard}>
          <div className={styles.identityHead}>
            <div className={styles.photoWrap}>
              {profile.photos?.[0] ? (
                <img src={profile.photos[0]} alt="Signal" className={styles.photo} />
              ) : (
                <span className={styles.photoFallback}>{name.slice(0, 1).toUpperCase()}</span>
              )}
            </div>

            <div className={styles.identityMeta}>
              <h1 className={styles.name}>{name}</h1>
              <p className={styles.meta}>{metaLine}</p>
              <span className={styles.lookingFor}>{profile.looking_for || 'Open to orbit'}</span>
            </div>
          </div>

          <p className={styles.bio}>{bio}</p>
          <div className={styles.interestRow}>
            {interests.length === 0 ? (
              <span className={styles.interestEmpty}>No interests added</span>
            ) : (
              interests.map((interest) => (
                <span key={interest} className={styles.interestChip}>{interest}</span>
              ))
            )}
          </div>

          <Link href="/my-profile" className={styles.editCta} onClick={() => sfx.lensNavigate()}>Edit signal →</Link>
        </div>
      </PoolBGlassPanel>

      <PoolBGlassPanel className={styles.zone}>
        <PoolBSectionHeader title="Privacy Tuning" meta="Zone 2" />

        <ToggleRow
          title="Hide from department"
          subtitle="Removes your signal from department-only surfaces in Pool B."
          checked={profile.hide_from_dept}
          disabled={Boolean(savingToggle)}
          onToggle={() => void updateVisibility('hide_from_dept')}
        />

        <ToggleRow
          title="Hide from hostel"
          subtitle="Removes your signal from hostel adjacency discovery in Pool B."
          checked={profile.hide_from_hostel}
          disabled={Boolean(savingToggle)}
          onToggle={() => void updateVisibility('hide_from_hostel')}
        />
      </PoolBGlassPanel>

      <PoolBGlassPanel className={styles.zone}>
        <PoolBSectionHeader title="Account Actions" meta="Zone 3" />

        <div className={styles.actionRow}>
          <PoolBPillButton onClick={() => void signOut()} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </PoolBPillButton>
          <Link href="/settings" className={styles.secondaryAction} onClick={() => sfx.lensNavigate()}>Delete account</Link>
        </div>
      </PoolBGlassPanel>
    </main>
  )
}
