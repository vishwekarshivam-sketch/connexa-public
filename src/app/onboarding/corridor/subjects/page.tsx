'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import styles from '../corridor-onboarding.module.css'
import { BackIcon, OpenArrowIcon } from '@/components/icons'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import { SUBJECT_BELTS } from '@/lib/corridor-onboarding'
import {
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withOnboardingContext,
} from '@/lib/pool-onboarding'

const MAX_TOPICS = 5
const TOPIC_LABEL_OVERRIDES: Record<string, string> = {
  ml: 'ML',
  hci: 'HCI',
}

function formatTopicLabel(topic: string): string {
  if (TOPIC_LABEL_OVERRIDES[topic]) return TOPIC_LABEL_OVERRIDES[topic]
  return topic
    .split('_')
    .map((word) => (word ? `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}` : ''))
    .join(' ')
}

export default function CorridorSubjectsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const reduced = useReducedMotion()

  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [openToGroup, setOpenToGroup] = useState(false)
  const [saving, setSaving] = useState(false)

  const selectedCount = useMemo(() => selected.length, [selected.length])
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

      const { data } = await supabase
        .from('profiles')
        .select('interests, corridor_prefs')
        .eq('id', user.id)
        .maybeSingle()

      const profileData = (data as { interests?: string[] | null; corridor_prefs?: Record<string, unknown> | null } | null) || null

      setSelected(Array.isArray(profileData?.interests) ? profileData.interests.slice(0, MAX_TOPICS) : [])
      setOpenToGroup(Boolean(profileData?.corridor_prefs?.open_to_group))
      setLoading(false)
    }

    void load()
    return () => {
      mounted = false
    }
  }, [router, supabase])

  function toggleTopic(topic: string) {
    setSelected((prev) => {
      if (prev.includes(topic)) return prev.filter((item) => item !== topic)
      if (prev.length >= MAX_TOPICS) return prev
      return [...prev, topic]
    })
  }

  async function continueNext() {
    if (!userId || selected.length < 1) return
    setSaving(true)

    const { data: currentProfile, error: currentProfileError } = await supabase
      .from('profiles')
      .select('corridor_prefs, pool_onboarding, primary_pool, looking_for')
      .eq('id', userId)
      .maybeSingle()

    const currentProfileData = (currentProfile as { corridor_prefs?: Record<string, unknown> | null } | null) || null
    const corridorPrefs = {
      ...(currentProfileData?.corridor_prefs || {}),
      open_to_group: openToGroup,
    }
    const nextPoolOnboarding = markPoolOnboardingStep(
      (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
      'B.subjects',
    )
    const primaryPool = resolvePoolForWrite({
      primary_pool: (currentProfile as { primary_pool?: string | null } | null)?.primary_pool || null,
      looking_for: (currentProfile as { looking_for?: string | null } | null)?.looking_for || null,
      explicit_pool: onboardingContext.pool,
      local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
    })

    const profilePayload: Record<string, unknown> = {
      id: userId,
      interests: selected,
      corridor_prefs: corridorPrefs,
      pool_onboarding: nextPoolOnboarding,
      is_visible: true,
    }
    if (!onboardingContext.isSecondary) {
      profilePayload.primary_pool = primaryPool
      profilePayload.looking_for = 'study_partner'
      profilePayload.onboarding_completed = false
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

    router.push(withOnboardingContext('/onboarding/corridor/cadence', onboardingContext))
  }

  if (loading) {
    return (
      <div className={`onb-corridor-subjects ${styles.scope} ${reduced ? 'reduced-motion' : ''}`}>
        <div className="bg" />
        <div className="grain" />
        <div id="app">
          <div className="phone">
            <section className={styles.card}>
              <h2 className={styles.poolTitle}>Pool B Subjects</h2>
              <p className={styles.poolTheme}>Loading subject belts…</p>
            </section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`onb-corridor-subjects ${styles.scope} ${reduced ? 'reduced-motion' : ''}`}>
      <div className="bg" />
      <div className="grain" />

      <div id="app">
        <div className="phone">
          <div className="topbar motion-enter-1">
            <button
              className="back-btn"
              onClick={() => router.push(withOnboardingContext('/onboarding/corridor/prompts', onboardingContext))}
            >
              <BackIcon size={12} /> Back
            </button>
            <span className="logo">connexa</span>
          </div>

          <div className="stepbar motion-enter-1">
            <span className="step-lbl">Step 5 of 6 · Subjects</span>
            <div className="step-dots">
              <div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot active" />
            </div>
          </div>

          <div className="headline-block">
            <h1 className="motion-enter-2">Choose your<br /><em>topic belts.</em></h1>
            <p className="motion-enter-3">Pick up to 5 subjects. These shape which study signals appear in your Corridor.</p>
          </div>

          <div className="scroll-content motion-enter-4">
            {SUBJECT_BELTS.map((belt) => (
              <section key={belt.id} className={`${styles.card} ${styles.subjectCard}`}>
                <div className={styles.subjectHeader}>
                  <h2 className={styles.poolTitle}>{belt.name}</h2>
                </div>
                <div className={styles.subjectChipGrid}>
                  {belt.topics.map((topic) => {
                    const active = selected.includes(topic)
                    return (
                      <button
                        key={topic}
                        type="button"
                        className={`${styles.subjectChip} ${active ? styles.subjectChipActive : ''}`}
                        onClick={() => toggleTopic(topic)}
                      >
                        {formatTopicLabel(topic)}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}

            <section className={`${styles.card} ${styles.subjectCard}`}>
              <h2 className={styles.poolTitle}>Group Preference</h2>
              <p className={styles.poolTheme}>Enable Topic Belt lobbies in addition to pair sessions.</p>
              <div className={styles.subjectChipGrid}>
                <button
                  type="button"
                  className={`${styles.subjectChip} ${openToGroup ? styles.subjectChipActive : ''}`}
                  onClick={() => setOpenToGroup((prev) => !prev)}
                >
                  {openToGroup ? 'Open to group study: Yes' : 'Open to group study: No'}
                </button>
              </div>
              <p className={styles.helper}>{selectedCount}/{MAX_TOPICS} topics selected</p>
            </section>
          </div>

          <div className="cta-wrap motion-enter-5">
            <button
              className={`cta-btn ${selected.length > 0 ? 'ready' : ''}`}
              onClick={() => void continueNext()}
              disabled={saving || selected.length < 1}
            >
              <div className="cta-bevel" />
              <span>{saving ? 'Saving…' : 'Continue to Cadence'} <OpenArrowIcon size={12} active tone={selected.length > 0 ? 'dark' : 'light'} /></span>
            </button>
            <div className="prog-lbl show">{selected.length < 1 ? 'Select at least 1 topic' : `${selectedCount}/${MAX_TOPICS} topics selected`}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
