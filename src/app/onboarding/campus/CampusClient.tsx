'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MotionPage } from '@/components/animation/MotionPage'
import { BackIcon, OpenArrowIcon } from '@/components/icons'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import {
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  onboardingEntryForPool,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  type Pool,
  withOnboardingContext,
} from '@/lib/pool-onboarding'
import styles from './onboarding-campus.module.css'

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']
const PROGRAM_OPTIONS = ['BTech', 'BS', 'MTech', 'Dual Degree', 'MSc', 'MBA']
const DEPARTMENT_OPTIONS = [
  'CS & Eng.',
  'EE',
  'Mechanical Engineering',
  'Civil Eng.',
  'Engineering Physics',
  'Chemical Eng.',
  'Economics',
  'MEMS',
  'BS Maths',
  'BS Chemistry',
]
type HostelPoint = {
  key: string
  name: string
  x: number
  y: number
  cluster: string
  walk: string
}

const HOSTEL_POINTS: HostelPoint[] = [
  { key: 'H17', name: 'Hostel 17', x: 356, y: 72, cluster: 'North Campus', walk: '4 min' },
  { key: 'H14', name: 'Hostel 14', x: 386, y: 62, cluster: 'North Campus', walk: '5 min' },
  { key: 'H15', name: 'Hostel 15', x: 332, y: 82, cluster: 'North Campus', walk: '4 min' },
  { key: 'H16', name: 'Hostel 16', x: 370, y: 58, cluster: 'North Campus', walk: '4 min' },
  { key: 'H18', name: 'Hostel 18', x: 404, y: 54, cluster: 'North Campus', walk: '6 min' },
  { key: 'H1', name: 'Hostel 1', x: 118, y: 168, cluster: 'Hostel Hill', walk: '8 min' },
  { key: 'H3', name: 'Hostel 3', x: 96, y: 192, cluster: 'Hostel Hill', walk: '9 min' },
  { key: 'H7', name: 'Hostel 7', x: 132, y: 206, cluster: 'Hostel Hill', walk: '7 min' },
  { key: 'H4', name: 'Hostel 4', x: 172, y: 198, cluster: 'Hostel Hill', walk: '8 min' },
  { key: 'H2', name: 'Hostel 2', x: 220, y: 164, cluster: 'Hostel Hill', walk: '8 min' },
  { key: 'H5', name: 'Hostel 5', x: 256, y: 156, cluster: 'Hostel Hill', walk: '7 min' },
  { key: 'H8', name: 'Hostel 8', x: 240, y: 196, cluster: 'Hostel Hill', walk: '6 min' },
  { key: 'H6', name: 'Hostel 6', x: 304, y: 170, cluster: 'Hostel Hill', walk: '7 min' },
  { key: 'H9', name: 'Hostel 9', x: 332, y: 148, cluster: 'Hostel Hill', walk: '6 min' },
  { key: 'H10', name: 'Hostel 10', x: 318, y: 188, cluster: 'Hostel Hill', walk: '6 min' },
  { key: 'H13', name: 'Hostel 13', x: 366, y: 164, cluster: 'Hostel Hill', walk: '6 min' },
  { key: 'H11', name: 'Hostel 11', x: 344, y: 182, cluster: 'Hostel Hill', walk: '6 min' },
  { key: 'H12', name: 'Hostel 12', x: 296, y: 202, cluster: 'Hostel Hill', walk: '7 min' },
  { key: 'TANSA', name: 'Tansa', x: 248, y: 242, cluster: 'Lake Shore', walk: '10 min' },
]

export default function CampusClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const reduced = useReducedMotion()

  const [userId, setUserId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [activePool, setActivePool] = useState<Pool>('A')

  const [year, setYear] = useState('')
  const [programme, setProgramme] = useState('')
  const [department, setDepartment] = useState('')
  const [hostel, setHostel] = useState('')
  const [touched, setTouched] = useState<{ year: boolean; department: boolean; hostel: boolean }>({
    year: false,
    department: false,
    hostel: false,
  })
  const [submitted, setSubmitted] = useState(false)

  const [toast, setToast] = useState('')
  const [toastType, setToastType] = useState<'gold' | 'err'>('gold')

  const onboardingContext = useMemo(
    () =>
      parseOnboardingQueryContext({
        ctx: searchParams.get('ctx'),
        pool: searchParams.get('pool'),
      }),
    [searchParams],
  )

  const isReady = Boolean(year && department && hostel)
  const selectedHostelPoint = useMemo(
    () => HOSTEL_POINTS.find((point) => point.name === hostel) || null,
    [hostel],
  )
  const occupancyLabel = useMemo(() => {
    if (!selectedHostelPoint) return ''
    const seed = selectedHostelPoint.key.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    return `${42 + (seed % 35)}% active`
  }, [selectedHostelPoint])

  function showToast(message: string, type: 'gold' | 'err' = 'gold') {
    setToastType(type)
    setToast(message)
    window.setTimeout(() => setToast(''), 2400)
  }

  const loadCampus = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) {
        router.replace('/login')
        return
      }

      setUserId(user.id)

      const profileQuery = await supabase
        .from('profiles')
        .select('year, programme, department, hostel, primary_pool, looking_for')
        .eq('id', user.id)
        .maybeSingle()

      const profile = profileQuery.data as {
        year?: string | null
        programme?: string | null
        department?: string | null
        hostel?: string | null
        primary_pool?: string | null
        looking_for?: string | null
      } | null

      if (profile?.year) setYear(profile.year)
      if (profile?.programme) setProgramme(profile.programme)
      if (profile?.department) setDepartment(profile.department)
      if (profile?.hostel) setHostel(profile.hostel)

      const resolvedPool = resolvePoolForWrite({
        primary_pool: profile?.primary_pool ?? null,
        looking_for: profile?.looking_for ?? null,
        explicit_pool: onboardingContext.pool,
        local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
      })
      setActivePool(resolvedPool)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load campus details.')
    } finally {
      setLoading(false)
    }
  }, [onboardingContext.pool, router, supabase])

  useEffect(() => {
    void loadCampus()
  }, [loadCampus])

  async function handleContinue() {
    if (!userId || saving) return
    setSubmitted(true)
    if (!isReady) {
      showToast('Select year, department, and hostel to continue.', 'err')
      return
    }

    setSaving(true)

    try {
      const profileQuery = await supabase
        .from('profiles')
        .select('primary_pool, looking_for, pool_onboarding')
        .eq('id', userId)
        .maybeSingle()

      const currentProfile = profileQuery.data as {
        primary_pool?: string | null
        looking_for?: string | null
        pool_onboarding?: unknown
      } | null

      const primaryPool = resolvePoolForWrite({
        primary_pool: currentProfile?.primary_pool ?? null,
        looking_for: currentProfile?.looking_for ?? null,
        explicit_pool: onboardingContext.pool,
        local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
        fallback_pool: activePool,
      })

      const payload: Record<string, unknown> = {
        id: userId,
        year,
        programme: programme || null,
        department,
        hostel,
        onboarding_completed: false,
        pool_onboarding: markPoolOnboardingStep(currentProfile?.pool_onboarding ?? null, 'common.campus'),
      }

      if (!onboardingContext.isSecondary) {
        payload.primary_pool = primaryPool
        payload.looking_for =
          currentProfile?.looking_for || (primaryPool === 'A' ? 'dating' : 'study_partner')
      }

      let upsertResult = await supabase.from('profiles').upsert(
        isPoolSchemaMissingError(profileQuery.error) ? omitPoolSchemaFields(payload) : payload,
        { onConflict: 'id' },
      )

      if (upsertResult.error && isPoolSchemaMissingError(upsertResult.error)) {
        upsertResult = await supabase.from('profiles').upsert(omitPoolSchemaFields(payload), { onConflict: 'id' })
      }

      if (upsertResult.error) {
        throw new Error(upsertResult.error.message)
      }

      const next = onboardingContext.isSecondary && onboardingContext.pool
        ? onboardingEntryForPool(onboardingContext.pool, true)
        : onboardingEntryForPool(primaryPool, false)

      router.replace(next)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save campus details.'
      showToast(message, 'err')
    } finally {
      setSaving(false)
    }
  }

  const yearError = !year ? 'Pick your year of study.' : ''
  const departmentError = !department ? 'Select a department.' : ''
  const hostelError = !hostel ? 'Choose your hostel from the map.' : ''

  if (loading) {
    return (
      <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', color: 'rgba(244, 240, 232, 0.9)' }}>
          Loading your campus signal...
        </div>
      </MotionPage>
    )
  }

  if (loadError) {
    return (
      <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 420, width: '100%', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, padding: 20, background: 'rgba(17, 10, 20, 0.65)' }}>
            <p style={{ margin: 0, color: '#ffe6e6', fontWeight: 700 }}>Could not load campus details</p>
            <p style={{ margin: '8px 0 16px', color: '#ffd2d2', fontSize: 13 }}>{loadError}</p>
            <button type="button" className="cta-btn ready" onClick={() => void loadCampus()}>
              Retry
            </button>
          </div>
        </div>
      </MotionPage>
    )
  }

  return (
    <MotionPage as="div" className={`onb-campus onb-campus--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
      <canvas id="starCanvas" />
      <div className="bg" />
      <div className="grain" />

      <div id="app">
        <div className="phone">
          <div className="topbar motion-enter-1">
            <button
              className="back-btn"
              onClick={() => router.push(withOnboardingContext('/onboarding/photos', onboardingContext))}
            >
              <BackIcon size={12} /> Back
            </button>
            <span className="logo">connexa</span>
          </div>

          <div className="stepbar motion-enter-1">
            <span className="step-lbl">Step 2 of 5 — Campus</span>
            <div className="step-dots">
              <div className="sdot done" />
              <div className="sdot active" />
              <div className="sdot" />
              <div className="sdot" />
              <div className="sdot" />
            </div>
          </div>

          <div className="headline-block">
            <h1 className="motion-enter-2">
              Plot your
              <br />
              <em>position.</em>
            </h1>
            <p className="motion-enter-3">Tell us where you live and study on campus.</p>
          </div>

          <section className="sec-wrap a1 motion-enter-4">
            <div className="sec-lbl">Year of study</div>
            <div className="pill-row">
              {YEAR_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`pill ${year === option ? 'sel' : ''}`}
                  onClick={() => {
                    setYear(option)
                    setTouched((prev) => ({ ...prev, year: true }))
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            {(submitted || touched.year) && yearError ? (
              <p style={{ color: '#ffbdbd', fontSize: 12, marginTop: 8 }}>{yearError}</p>
            ) : null}
          </section>

          <section className="sec-wrap a2 motion-enter-4">
            <div className="sec-lbl">Programme</div>
            <div className="pill-row wrap">
              {PROGRAM_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`pill ${programme === option ? 'sel' : ''}`}
                  onClick={() => setProgramme(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </section>

          <section className="sec-wrap a3 motion-enter-4">
            <div className="sec-lbl">Department</div>
            <div className="pill-row wrap">
              {DEPARTMENT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`pill ${department === option ? 'sel' : ''}`}
                  onClick={() => {
                    setDepartment(option)
                    setTouched((prev) => ({ ...prev, department: true }))
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            {(submitted || touched.department) && departmentError ? (
              <p style={{ color: '#ffbdbd', fontSize: 12, marginTop: 8 }}>{departmentError}</p>
            ) : null}
          </section>

          <section className="sec-wrap a3 motion-enter-4">
            <div className="sec-lbl">Hostel — tap your cluster on the map</div>
            <div className="map-outer motion-enter-4">
              <div className="map-card">
                <div className="map-ctrl">
                  <div className={`map-badge ${selectedHostelPoint ? 'show' : ''}`}>
                    {selectedHostelPoint ? `${selectedHostelPoint.key} selected` : 'Hostel map'}
                  </div>
                  <div className={`map-occupancy ${selectedHostelPoint ? 'show' : ''}`}>{occupancyLabel}</div>
                  <div className="map-legend">
                    <span className="leg-dot" style={{ background: 'var(--accent-b)' }} />
                    <span className="leg-lbl">Hostels</span>
                  </div>
                </div>

                <svg id="campusSvg" viewBox="0 0 500 280" role="img" aria-label="Campus hostel map">
                  <defs>
                    <radialGradient id="lakeGlow" cx="50%" cy="50%" r="55%">
                      <stop offset="0%" stopColor="var(--svg-lake-core)" />
                      <stop offset="100%" stopColor="var(--svg-lake-mid)" />
                    </radialGradient>
                  </defs>

                  <rect x="0" y="0" width="500" height="280" fill="var(--svg-map-bg)" />
                  <ellipse cx="250" cy="260" rx="280" ry="120" fill="var(--svg-vignette)" />

                  <ellipse cx="250" cy="170" rx="170" ry="90" fill="var(--svg-hill-core)" />
                  <ellipse cx="250" cy="170" rx="150" ry="74" fill="none" stroke="var(--svg-hill-ring-1)" />
                  <ellipse cx="250" cy="170" rx="132" ry="60" fill="none" stroke="var(--svg-hill-ring-2)" />
                  <ellipse cx="360" cy="66" rx="78" ry="40" fill="var(--svg-cluster-fill)" stroke="var(--svg-cluster-stroke)" />
                  <ellipse cx="248" cy="240" rx="54" ry="23" fill="url(#lakeGlow)" stroke="var(--svg-lake-stroke)" />

                  <text x="350" y="28" className="map-text-lake">NORTH CAMPUS</text>
                  <text x="188" y="104" className="map-text-hill">HOSTEL HILL</text>
                  <text x="224" y="276" className="map-text-sac">LAKE SHORE</text>

                  {HOSTEL_POINTS.map((point) => {
                    const selected = hostel === point.name
                    return (
                      <g
                        key={point.key}
                        className={`hd ${selected ? 'selected' : ''}`}
                        onClick={() => {
                          setHostel(point.name)
                          setTouched((prev) => ({ ...prev, hostel: true }))
                        }}
                        tabIndex={0}
                        role="button"
                        aria-label={`Select ${point.name}`}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setHostel(point.name)
                            setTouched((prev) => ({ ...prev, hostel: true }))
                          }
                        }}
                      >
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={selected ? 7.2 : 5.2}
                          fill={selected ? 'var(--svg-dept-dot)' : 'var(--svg-acad-fill)'}
                          stroke={selected ? 'var(--svg-dept-ring-stroke)' : 'var(--svg-acad-stroke)'}
                          strokeWidth={selected ? 2 : 1.2}
                        />
                        <text x={point.x + 8} y={point.y - 6} className="hcluster-label">
                          {point.key}
                        </text>
                      </g>
                    )
                  })}
                </svg>

                <div className={`map-hint ${selectedHostelPoint ? 'hide' : ''}`}>Tap a hostel point to select</div>
              </div>

              <div className="loc-strip">
                <div className={`loc-name ${selectedHostelPoint ? 'show' : ''}`}>
                  {selectedHostelPoint ? selectedHostelPoint.name : 'Select your hostel'}
                </div>
                <div className={`loc-tag ${selectedHostelPoint ? 'show' : ''}`}>
                  {selectedHostelPoint ? selectedHostelPoint.cluster : ''}
                </div>
              </div>

              <div className={`walk-strip ${selectedHostelPoint ? 'show' : ''}`}>
                <div className="walk-time">{selectedHostelPoint ? selectedHostelPoint.walk : '--'}</div>
                <div className="walk-line" />
                <div className="walk-desc">Typical walk to central academic area</div>
              </div>
            </div>
            {(submitted || touched.hostel) && hostelError ? (
              <p style={{ color: '#ffbdbd', fontSize: 12, marginTop: 8 }}>{hostelError}</p>
            ) : null}
          </section>

          <div className="cta-wrap motion-enter-5">
            <button className={`cta-btn ${isReady ? 'ready' : ''}`} onClick={handleContinue} disabled={saving}>
              <i className="cta-bevel" />
              <span>
                {saving ? 'Saving...' : 'Continue'}{' '}
                <span className="arr">
                  <OpenArrowIcon size={12} active tone={isReady ? 'dark' : 'light'} />
                </span>
              </span>
            </button>
            {!submitted && !isReady ? (
              <p style={{ marginTop: 10, marginBottom: 0, color: 'rgba(244,240,232,0.72)', fontSize: 12 }}>
                Select year, department, and hostel to continue.
              </p>
            ) : null}
          </div>

          <div className="spacer" />
        </div>
      </div>

      <div className={`toast ${toast ? 'show' : ''} ${toastType}`}>{toast}</div>
    </MotionPage>
  )
}
