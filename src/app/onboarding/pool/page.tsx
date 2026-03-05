'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MotionPage } from '@/components/animation/MotionPage'
import { OpenArrowIcon } from '@/components/icons'
import { isPoolSchemaMissingError, nextRouteForProfile, poolDescription, type Pool } from '@/lib/pool-onboarding'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import styles from './onboarding-pool.module.css'

const POOL_KEY = 'connexa_active_pool'

type ProfileRow = {
  primary_pool?: string | null
  looking_for?: string | null
  onboarding_completed?: boolean | null
  pool_onboarding?: unknown
  photos?: unknown
  year?: string | null
  department?: string | null
  hostel?: string | null
  interests?: unknown
  prompt_responses?: unknown
  corridor_prefs?: unknown
}

export default function OnboardingPoolPage() {
  const router = useRouter()
  const supabase = createClient()
  const reduced = useReducedMotion()

  const [selectedPool, setSelectedPool] = useState<Pool | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!mounted) return
      if (!user) {
        router.replace('/login')
        return
      }

      const primaryQuery = await supabase
        .from('profiles')
        .select('primary_pool, looking_for, onboarding_completed, pool_onboarding, photos, year, department, hostel, interests, prompt_responses, corridor_prefs')
        .eq('id', user.id)
        .maybeSingle()

      let profile = (primaryQuery.data || null) as ProfileRow | null
      if (isPoolSchemaMissingError(primaryQuery.error)) {
        const fallbackQuery = await supabase
          .from('profiles')
          .select('looking_for, onboarding_completed, photos, year, department, hostel, interests, prompt_responses, corridor_prefs')
          .eq('id', user.id)
          .maybeSingle()
        profile = (fallbackQuery.data || null) as ProfileRow | null
      }

      if (!mounted) return

      const next = nextRouteForProfile({
        primary_pool: profile?.primary_pool ?? null,
        looking_for: profile?.looking_for ?? null,
        onboarding_completed: profile?.onboarding_completed ?? null,
        pool_onboarding: profile?.pool_onboarding ?? null,
        photos: profile?.photos ?? null,
        year: profile?.year ?? null,
        department: profile?.department ?? null,
        hostel: profile?.hostel ?? null,
        interests: profile?.interests ?? null,
        prompt_responses: profile?.prompt_responses ?? null,
        corridor_prefs: profile?.corridor_prefs ?? null,
      })

      if (next !== '/onboarding/pool') {
        router.replace(next)
        return
      }

      setLoading(false)
    }

    void load()
    return () => {
      mounted = false
    }
  }, [router, supabase])

  async function onContinue() {
    if (!selectedPool || saving) return
    setSaving(true)
    setError('')

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setSaving(false)
      router.replace('/login')
      return
    }

    const lookingFor = selectedPool === 'A' ? 'dating' : 'study_partner'
    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          primary_pool: selectedPool,
          looking_for: lookingFor,
          is_visible: true,
        },
        { onConflict: 'id' },
      )

    if (upsertError) {
      if (isPoolSchemaMissingError(upsertError)) {
        // Legacy-schema fallback: keep flow working even if pool columns aren't migrated yet.
        const { error: fallbackError } = await supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              looking_for: lookingFor,
              is_visible: true,
            },
            { onConflict: 'id' },
          )
        if (fallbackError) {
          setSaving(false)
          setError(`Could not save your lane. ${fallbackError.message || 'Please try again.'}`)
          return
        }
      } else {
        setSaving(false)
        setError(`Could not save your lane. ${upsertError.message || 'Please try again.'}`)
        return
      }
    }

    window.localStorage.setItem(POOL_KEY, selectedPool)
    window.dispatchEvent(new CustomEvent('connexa:pool-change', { detail: selectedPool }))
    router.replace('/onboarding/photos')
  }

  if (loading) {
    return (
      <MotionPage className={`${styles.page} ${reduced ? styles.reduced : ''}`} variant="slide-up">
        <div className={styles.card}>
          <p className={`${styles.eyebrow} ${styles.enter1}`}>Connexa</p>
          <h1 className={`${styles.title} ${styles.enter2}`}>Calibrating your route...</h1>
        </div>
      </MotionPage>
    )
  }

  return (
    <MotionPage className={`${styles.page} ${reduced ? styles.reduced : ''}`} variant="slide-up">
      <div className={styles.card}>
        <p className={`${styles.eyebrow} ${styles.enter1}`}>Step 0 · Pool Choice</p>
        <h1 className={`${styles.title} ${styles.enter2}`}>
          Choose your <em>pool.</em>
        </h1>
        <p className={`${styles.subtitle} ${styles.enter3}`}>You can switch later. We will calibrate this lane first.</p>
        <div className={`${styles.blendMeta} ${styles.enter3}`} aria-hidden="true">
          <span className={`${styles.metaChip} ${styles.metaChipA}`}>Pool A warmth</span>
          <span className={`${styles.metaChip} ${styles.metaChipShared}`}>Shared base</span>
          <span className={`${styles.metaChip} ${styles.metaChipB}`}>Pool B clarity</span>
        </div>

        <div className={`${styles.poolGrid} ${styles.enter4}`}>
          <button
            type="button"
            className={`${styles.poolCard} ${styles.poolCardA} ${selectedPool === 'A' ? styles.selectedA : ''}`}
            onClick={() => setSelectedPool('A')}
            aria-pressed={selectedPool === 'A'}
          >
            <span className={styles.poolLabelRow}>
              <span className={styles.poolLabel}>Pool A</span>
              <span className={`${styles.poolTone} ${styles.poolToneA}`}>Warm constellation</span>
            </span>
            <span className={styles.poolText}>{poolDescription('A')}</span>
          </button>

          <button
            type="button"
            className={`${styles.poolCard} ${styles.poolCardB} ${selectedPool === 'B' ? styles.selectedB : ''}`}
            onClick={() => setSelectedPool('B')}
            aria-pressed={selectedPool === 'B'}
          >
            <span className={styles.poolLabelRow}>
              <span className={styles.poolLabel}>Pool B</span>
              <span className={`${styles.poolTone} ${styles.poolToneB}`}>Calm study</span>
            </span>
            <span className={styles.poolText}>{poolDescription('B')}</span>
          </button>
        </div>

        {error ? <p className={`${styles.error} ${styles.enter4}`}>{error}</p> : null}

        <button
          type="button"
          className={`${styles.cta} ${styles.enter5}`}
          disabled={!selectedPool || saving}
          onClick={() => void onContinue()}
        >
          {saving ? 'Saving...' : 'Continue'} <OpenArrowIcon size={12} active={Boolean(selectedPool)} />
        </button>
      </div>
    </MotionPage>
  )
}
