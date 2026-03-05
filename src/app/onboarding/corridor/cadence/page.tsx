'use client'

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import styles from '../corridor-onboarding.module.css'
import { BackIcon, OpenArrowIcon } from '@/components/icons'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import { CADENCE_MODES, CADENCE_SPOTS, CADENCE_WINDOWS } from '@/lib/corridor-onboarding'
import type { CollabMode } from '@/lib/study'
import {
  discoverSceneRouteForPool,
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withOnboardingContext,
} from '@/lib/pool-onboarding'

type CorridorPrefs = {
  collab_mode?: CollabMode
  study_windows?: string[]
  study_spots?: string[]
  open_to_group?: boolean
  partner_note?: string
  frequency_class?: string
}

const CADENCE_LABEL_OVERRIDES: Record<string, string> = {
  cafe_92: 'Cafe 92',
  vmcc: 'VMCC',
}

function formatCadenceLabel(value: string): string {
  if (CADENCE_LABEL_OVERRIDES[value]) return CADENCE_LABEL_OVERRIDES[value]
  return value
    .split('_')
    .map((word) => (word ? `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}` : ''))
    .join(' ')
}

export default function CorridorCadencePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const reduced = useReducedMotion()

  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [mode, setMode] = useState<CollabMode | null>(null)
  const [windows, setWindows] = useState<string[]>([])
  const [spots, setSpots] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [existingPrefs, setExistingPrefs] = useState<CorridorPrefs>({})
  const onboardingContext = parseOnboardingQueryContext({
    ctx: searchParams.get('ctx'),
    pool: searchParams.get('pool'),
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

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
      setUserId(user.id)

      const primaryQuery = await supabase
        .from('profiles')
        .select('corridor_prefs, pool_onboarding, primary_pool')
        .eq('id', user.id)
        .maybeSingle()

      let data = primaryQuery.data
      if (isPoolSchemaMissingError(primaryQuery.error)) {
        const fallbackQuery = await supabase
          .from('profiles')
          .select('corridor_prefs')
          .eq('id', user.id)
          .maybeSingle()
        data = fallbackQuery.data
      }

      const prefs = ((data as { corridor_prefs?: CorridorPrefs | null } | null)?.corridor_prefs || {})
      setExistingPrefs(prefs)
      setMode((prefs.collab_mode as CollabMode | undefined) || null)
      setWindows(Array.isArray(prefs.study_windows) ? prefs.study_windows : [])
      setSpots(Array.isArray(prefs.study_spots) ? prefs.study_spots : [])
      setNote(typeof prefs.partner_note === 'string' ? prefs.partner_note.slice(0, 100) : '')
      setLoading(false)
    }

    void load()
    return () => {
      mounted = false
    }
  }, [router, supabase])

  function toggleListItem(value: string, setter: Dispatch<SetStateAction<string[]>>) {
    setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]))
  }

  async function finishOnboarding() {
    if (!userId || !mode || windows.length < 1 || spots.length < 1) return
    setSaving(true)

    const corridorPrefs: CorridorPrefs = {
      ...existingPrefs,
      collab_mode: mode,
      study_windows: windows,
      study_spots: spots,
      partner_note: note.trim().slice(0, 100),
    }
    const { data: currentProfile, error: currentProfileError } = await supabase
      .from('profiles')
      .select('pool_onboarding, primary_pool, looking_for')
      .eq('id', userId)
      .maybeSingle()
    const primaryPool = resolvePoolForWrite({
      primary_pool: (currentProfile as { primary_pool?: string | null } | null)?.primary_pool || null,
      looking_for: (currentProfile as { looking_for?: string | null } | null)?.looking_for || null,
      explicit_pool: onboardingContext.pool,
      local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
    })
    const nextPoolOnboarding = markPoolOnboardingStep(
      (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
      'B.cadence',
    )

    const profilePayload: Record<string, unknown> = {
      id: userId,
      corridor_prefs: corridorPrefs,
      pool_onboarding: nextPoolOnboarding,
      is_visible: true,
    }
    if (!onboardingContext.isSecondary) {
      profilePayload.primary_pool = primaryPool
      profilePayload.looking_for = 'study_partner'
      profilePayload.onboarding_completed = true
    }
    const safeProfilePayload = isPoolSchemaMissingError(currentProfileError)
      ? omitPoolSchemaFields(profilePayload)
      : profilePayload

    const { error } = await supabase
      .from('profiles')
      .upsert(safeProfilePayload, { onConflict: 'id' })

    if (error) {
      setSaving(false)
      return
    }

    router.push(discoverSceneRouteForPool(primaryPool))
  }

  if (loading) {
    return (
      <div className={`onb-corridor-cadence ${styles.scope} ${reduced ? 'reduced-motion' : ''}`}>
        <div className="bg" />
        <div className="grain" />
        <div id="app">
          <div className="phone">
            <section className={styles.card}>
              <h2 className={styles.poolTitle}>Pool B Cadence</h2>
              <p className={styles.poolTheme}>Loading orbit cadence…</p>
            </section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`onb-corridor-cadence ${styles.scope} ${reduced ? 'reduced-motion' : ''}`}>
      <div className="bg" />
      <div className="grain" />

      <div id="app">
        <div className="phone">
          <div className="topbar motion-enter-1">
            <button
              className="back-btn"
              onClick={() => router.push(withOnboardingContext('/onboarding/corridor/subjects', onboardingContext))}
            >
              <BackIcon size={12} /> Back
            </button>
            <span className="logo">connexa</span>
          </div>

          <div className="stepbar motion-enter-1">
            <span className="step-lbl">Step 6 of 6 · Cadence</span>
            <div className="step-dots">
              <div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot active" />
            </div>
          </div>

          <div className="headline-block">
            <h1 className="motion-enter-2">Set your final<br /><em>cadence.</em></h1>
            <p className="motion-enter-3">Define your collaboration rhythm before entering the field.</p>
          </div>

          <div className="scroll-content motion-enter-4">
            <section className={`${styles.card} ${styles.subjectCard}`}>
              <h2 className={styles.poolTitle}>Collaboration Mode</h2>
              <div className={styles.subjectChipGrid}>
                {CADENCE_MODES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`${styles.subjectChip} ${mode === item ? styles.subjectChipActive : ''}`}
                    onClick={() => setMode(item)}
                  >
                    {formatCadenceLabel(item)}
                  </button>
                ))}
              </div>
            </section>

            <section className={`${styles.card} ${styles.subjectCard}`}>
              <h2 className={styles.poolTitle}>Study Windows</h2>
              <div className={styles.subjectChipGrid}>
                {CADENCE_WINDOWS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`${styles.subjectChip} ${windows.includes(item) ? styles.subjectChipActive : ''}`}
                    onClick={() => toggleListItem(item, setWindows)}
                  >
                    {formatCadenceLabel(item)}
                  </button>
                ))}
              </div>
            </section>

            <section className={`${styles.card} ${styles.subjectCard}`}>
              <h2 className={styles.poolTitle}>Preferred Study Spots</h2>
              <div className={styles.subjectChipGrid}>
                {CADENCE_SPOTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`${styles.subjectChip} ${spots.includes(item) ? styles.subjectChipActive : ''}`}
                    onClick={() => toggleListItem(item, setSpots)}
                  >
                    {formatCadenceLabel(item)}
                  </button>
                ))}
              </div>
            </section>

            <section className={`${styles.card} ${styles.subjectCard}`}>
              <h2 className={styles.poolTitle}>Partner Note (Optional)</h2>
              <input
                className={styles.cadenceNoteInput}
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 100))}
                placeholder="One thing you need from a study orbit..."
              />
              <p className={styles.helper}>{note.length}/100</p>
            </section>
          </div>

          <div className="cta-wrap motion-enter-5">
            <button
              className={`cta-btn ${mode && windows.length > 0 && spots.length > 0 ? 'ready' : ''}`}
              disabled={saving || !mode || windows.length < 1 || spots.length < 1}
              onClick={() => void finishOnboarding()}
            >
              <div className="cta-bevel" />
              <span>{saving ? 'Saving…' : 'Enter the Corridor'} <OpenArrowIcon size={12} active tone={mode && windows.length > 0 && spots.length > 0 ? 'dark' : 'light'} /></span>
            </button>
            <div className="prog-lbl show">
              {!mode
                ? 'Select collaboration mode'
                : windows.length < 1
                  ? 'Select at least 1 study window'
                  : spots.length < 1
                    ? 'Select at least 1 study spot'
                    : 'Cadence ready'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
