'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { createClient } from '@/lib/supabase/client'
import {
  buildSignalViewModel,
  resolveVisualPool,
  type LightCurvePoint,
  type OrbitalIntent,
  type SignalFactor,
  type SignalPool,
  type SignalProfileInput,
} from '@/lib/my-signal'
import styles from './my-signal.module.css'

type ProfileRow = SignalProfileInput & {
  id: string
}

type ZoneKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'

const ZONES: ZoneKey[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
const MAX_PROFILE_PHOTOS = 5
const MAX_PROFILE_PHOTO_BYTES = 8 * 1024 * 1024

function seededUnit(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

function curvePath(points: LightCurvePoint[], width: number, height: number, pad: number): string {
  if (points.length === 0) return ''
  const innerW = width - pad * 2
  const innerH = height - pad * 2
  return points
    .map((point, index) => {
      const x = pad + (index / Math.max(points.length - 1, 1)) * innerW
      const y = pad + (1 - point.value) * innerH
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
}

function areaPath(points: LightCurvePoint[], width: number, height: number, pad: number): string {
  if (points.length === 0) return ''
  const line = curvePath(points, width, height, pad)
  const rightX = width - pad
  const leftX = pad
  const baseY = height - pad
  return `${line} L ${rightX.toFixed(2)} ${baseY.toFixed(2)} L ${leftX.toFixed(2)} ${baseY.toFixed(2)} Z`
}

function zoneClass(zone: ZoneKey, visible: Partial<Record<ZoneKey, boolean>>): string {
  const map: Record<ZoneKey, string> = {
    A: styles.zoneA,
    B: styles.zoneB,
    C: styles.zoneC,
    D: styles.zoneD,
    E: styles.zoneE,
    F: styles.zoneF,
    G: styles.zoneG,
  }
  return clsx(styles.zone, map[zone], visible[zone] && styles.zoneVisible)
}

function factorPercentage(factor: SignalFactor): string {
  return `${Math.round(factor.value * 100)}%`
}

export default function MySignalPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const rootRef = useRef<HTMLDivElement | null>(null)
  const intentInitialized = useRef(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [zodiacSign, setZodiacSign] = useState<string | null>(null)
  const [poolKey, setPoolKey] = useState<'A' | 'B'>('B')
  const [orbitalIntent, setOrbitalIntent] = useState<OrbitalIntent>('perihelion')
  const [zoneVisible, setZoneVisible] = useState<Partial<Record<ZoneKey, boolean>>>({})
  const [reduceMotion, setReduceMotion] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [idleNebula, setIdleNebula] = useState(false)
  const [toast, setToast] = useState('')
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false)
  const [editorPhotos, setEditorPhotos] = useState<string[]>([])
  const [editorUploading, setEditorUploading] = useState(false)
  const [editorSaving, setEditorSaving] = useState(false)
  const photoInputRef = useRef<HTMLInputElement | null>(null)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      const [profileRes, birthRes] = await Promise.all([
        supabase
          .from('profiles')
          .select(
            'id,name,photos,department,year,hostel,looking_for,interests,bio,prompt_responses,field_activity_type,field_activity_sub,clubs',
          )
          .eq('id', user.id)
          .maybeSingle(),
        supabase.from('profile_birthdates').select('zodiac_sign').eq('user_id', user.id).maybeSingle(),
      ])

      if (profileRes.error) throw profileRes.error

      const nextProfile = (profileRes.data || { id: user.id }) as ProfileRow
      setProfile({ ...nextProfile, id: user.id })
      setZodiacSign(birthRes.data?.zodiac_sign || null)
      intentInitialized.current = false
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load your signal right now.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [router, supabase])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  useEffect(() => {
    const saved = window.localStorage.getItem('connexa_active_pool')
    if (saved === 'A' || saved === 'B') setPoolKey(saved)

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<'A' | 'B'>).detail
      if (next === 'A' || next === 'B') setPoolKey(next)
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReduceMotion(query.matches)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(timer)
  }, [toast])

  const visualPool = useMemo<SignalPool>(() => resolveVisualPool(poolKey), [poolKey])

  const viewModel = useMemo(
    () => buildSignalViewModel(profile || { id: 'my-signal-fallback' }, zodiacSign, visualPool),
    [profile, visualPool, zodiacSign],
  )

  useEffect(() => {
    if (loading || intentInitialized.current) return
    setOrbitalIntent(viewModel.orbitalIntentDefault)
    intentInitialized.current = true
  }, [loading, viewModel.orbitalIntentDefault])

  useEffect(() => {
    if (loading || !rootRef.current) return

    const defaultVisible: Partial<Record<ZoneKey, boolean>> = { A: true, B: true, C: true }
    if (reduceMotion) {
      ZONES.forEach((zone) => {
        defaultVisible[zone] = true
      })
      setZoneVisible(defaultVisible)
      return
    }
    setZoneVisible(defaultVisible)

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const zone = entry.target.getAttribute('data-zone-id') as ZoneKey | null
          if (!zone) return
          setZoneVisible((prev) => (prev[zone] ? prev : { ...prev, [zone]: true }))
        })
      },
      { threshold: 0.24, rootMargin: '-8% 0px -8% 0px' },
    )

    const nodes = rootRef.current.querySelectorAll<HTMLElement>('[data-zone-id]')
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [loading, reduceMotion, visualPool])

  useEffect(() => {
    if (reduceMotion) {
      setScrollY(0)
      return
    }

    let ticking = false
    const onScroll = () => {
      const latest = window.scrollY
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        setScrollY(latest)
        ticking = false
      })
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [reduceMotion])

  useEffect(() => {
    if (loading || reduceMotion) return

    let timer: number | undefined
    const reset = () => {
      setIdleNebula(false)
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdleNebula(true), 6000)
    }

    reset()
    window.addEventListener('pointerdown', reset)
    window.addEventListener('keydown', reset)
    window.addEventListener('touchstart', reset)

    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('pointerdown', reset)
      window.removeEventListener('keydown', reset)
      window.removeEventListener('touchstart', reset)
    }
  }, [loading, reduceMotion])

  const curveWidth = 312
  const curveHeight = 96
  const curvePad = 10
  const curveLine = curvePath(viewModel.lightCurve, curveWidth, curveHeight, curvePad)
  const curveArea = areaPath(viewModel.lightCurve, curveWidth, curveHeight, curvePad)

  const peakPoint = useMemo(() => {
    let best = viewModel.lightCurve[0]
    viewModel.lightCurve.forEach((point) => {
      if (point.value > best.value) best = point
    })
    return best
  }, [viewModel.lightCurve])

  const peakX = curvePad + ((peakPoint.day - 1) / 29) * (curveWidth - curvePad * 2)
  const peakY = curvePad + (1 - peakPoint.value) * (curveHeight - curvePad * 2)

  const starDots = useMemo(() => {
    if (visualPool !== 'constellation') return []
    return Array.from({ length: 8 }).map((_, index) => {
      const size = 1 + Math.floor(seededUnit(`${viewModel.seed}:star:size:${index}`) * 2)
      return {
        id: index,
        size,
        left: `${(8 + seededUnit(`${viewModel.seed}:star:x:${index}`) * 84).toFixed(1)}%`,
        top: `${(6 + seededUnit(`${viewModel.seed}:star:y:${index}`) * 74).toFixed(1)}%`,
        opacity: 0.24 + seededUnit(`${viewModel.seed}:star:o:${index}`) * 0.62,
        delay: `${(seededUnit(`${viewModel.seed}:star:d:${index}`) * 2.8).toFixed(2)}s`,
      }
    })
  }, [viewModel.seed, visualPool])

  async function handleShare() {
    const url = window.location.href
    const text = `${viewModel.displayName}'s My Signal on Connexa`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My Signal', text, url })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url)
      }
      setToast('Signal shared')
    } catch {
      setToast('Share cancelled')
    }
  }

  function handleMore() {
    setToast('More controls soon')
  }

  function openPhotoEditor() {
    const current = Array.isArray(profile?.photos)
      ? profile.photos.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_PROFILE_PHOTOS)
      : []
    setEditorPhotos(current)
    setPhotoEditorOpen(true)
  }

  function closePhotoEditor() {
    if (editorUploading || editorSaving) return
    setPhotoEditorOpen(false)
  }

  function setMainPhoto(index: number) {
    setEditorPhotos((prev) => {
      if (index <= 0 || index >= prev.length) return prev
      const next = [...prev]
      const [picked] = next.splice(index, 1)
      next.unshift(picked)
      return next
    })
  }

  function removeEditorPhoto(index: number) {
    setEditorPhotos((prev) => prev.filter((_, idx) => idx !== index))
  }

  async function handleEditorPhotoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !profile?.id) return

    if (!file.type.startsWith('image/')) {
      setToast('Select an image file')
      event.target.value = ''
      return
    }
    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      setToast('Photo must be under 8MB')
      event.target.value = ''
      return
    }
    if (editorPhotos.length >= MAX_PROFILE_PHOTOS) {
      setToast('Maximum 5 photos')
      event.target.value = ''
      return
    }

    setEditorUploading(true)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `${profile.id}/profile-edit-${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('avatars').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      })
      if (error) throw error

      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      setEditorPhotos((prev) => [...prev, data.publicUrl])
    } catch {
      setToast('Upload failed')
    } finally {
      setEditorUploading(false)
      event.target.value = ''
    }
  }

  async function saveEditorPhotos() {
    if (!profile?.id) return
    if (editorPhotos.length === 0) {
      setToast('Add at least one photo')
      return
    }
    setEditorSaving(true)
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ photos: editorPhotos })
        .eq('id', profile.id)
      if (updateError) throw updateError

      setProfile((prev) => (prev ? { ...prev, photos: editorPhotos } : prev))
      setPhotoEditorOpen(false)
      setToast('Photos updated')
    } catch {
      setToast('Could not save photos')
    } finally {
      setEditorSaving(false)
    }
  }

  if (loading) {
    return (
      <div className={`${styles.pageShell} pb-safe`} data-pool={visualPool}>
        <AppTopDiscoverCta />
        <header className={styles.pageHead}>
          <p className={styles.eyebrow}>My Signal · Profile Tab</p>
          <h1 className={styles.title}>
            My <em>Signal</em>
          </h1>
          <p className={styles.subtitle}>Syncing your profile transmission…</p>
        </header>
        <div className={styles.loadingWrap}>
          <div className={styles.loadingCard} />
          <div className={styles.loadingCard} />
          <div className={styles.loadingCard} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`${styles.pageShell} pb-safe`} data-pool={visualPool}>
        <AppTopDiscoverCta />
        <div className={styles.errorWrap}>
          <div className={styles.errorCard}>
            <h2 className={styles.errorTitle}>Signal unavailable</h2>
            <p className={styles.errorCopy}>{error}</p>
            <button type="button" className={styles.errorBtn} onClick={loadProfile}>
              Retry sync
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div ref={rootRef} className={`${styles.pageShell} pb-safe`} data-pool={visualPool}>
      <AppTopDiscoverCta />
      <header className={styles.pageHead}>
        <p className={styles.eyebrow}>
          {visualPool === 'corridor' ? 'Pool B · Corridor' : 'Pool A · Constellation'}
        </p>
        <h1 className={styles.title}>
          My <em>Signal</em>
        </h1>
        <p className={styles.subtitle}>You are a broadcasting star.</p>
      </header>

      <section data-zone-id="A" className={zoneClass('A', zoneVisible)}>
        <div className={styles.heroFrame}>
          <div className={styles.heroMedia} style={{ transform: `translateY(${(scrollY * 0.6).toFixed(1)}px)` }}>
            {viewModel.heroPhoto ? (
              <img src={viewModel.heroPhoto} alt={`${viewModel.displayName} profile`} className={styles.heroImage} />
            ) : (
              <div className={styles.heroFallback}>
                <span className={styles.heroFallbackGlyph}>{viewModel.avatarInitial}</span>
              </div>
            )}
            {visualPool === 'constellation' ? (
              <div className={styles.constellationField} style={{ transform: `translateY(${(scrollY * 0.2).toFixed(1)}px)` }}>
                {starDots.map((star) => (
                  <span
                    key={star.id}
                    className={styles.constellationStar}
                    style={{
                      width: star.size,
                      height: star.size,
                      left: star.left,
                      top: star.top,
                      opacity: star.opacity,
                      animationDelay: star.delay,
                    }}
                  />
                ))}
              </div>
            ) : null}
            <div className={styles.heroOverlay} />
            <button type="button" className={styles.heroEditChip} onClick={openPhotoEditor}>
              Edit
            </button>
          </div>
        </div>
      </section>

      <section data-zone-id="B" className={zoneClass('B', zoneVisible)}>
        <div className={styles.card}>
          <div className={styles.avatarRow}>
            <div className={styles.avatarOrb}>
              <span className={styles.avatarRing1} />
              <span className={styles.avatarRing2} />
              <span className={styles.avatarRing3} />
              <span className={styles.avatarLetter}>{viewModel.avatarInitial}</span>
            </div>
            <div className={styles.avatarMeta}>
              <h2 className={styles.name}>{viewModel.displayName}</h2>
              <p className={styles.subline}>{viewModel.subtitle}</p>
            </div>
          </div>

          <div className={styles.classBadge}>
            <div className={styles.classGlyph}>{viewModel.stellarClass.code}</div>
            <div className={styles.classMeta}>
              <p className={styles.classLabel}>Stellar Class · {viewModel.stellarClass.code}-Type</p>
              <p className={styles.className}>{viewModel.stellarClass.name}</p>
              <p className={styles.classDesc}>
                {viewModel.stellarClass.descriptor} · {viewModel.stellarClass.summary}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section data-zone-id="C" className={zoneClass('C', zoneVisible)}>
        <div className={styles.card}>
          <div className={styles.signalBody}>
            <div className={styles.signalLabelRow}>
              <p className={styles.signalLabel}>
                {visualPool === 'corridor' ? 'Signal Strength' : 'Broadcast Frequency'}
              </p>
              <span className={styles.signalScore}>{viewModel.signalStrength.score}%</span>
            </div>

            <div className={styles.signalBars} aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <span
                  key={`bar-${index}`}
                  className={clsx(styles.signalBar, index < viewModel.signalStrength.bars && styles.signalBarLit)}
                />
              ))}
            </div>

            <div className={styles.intentToggle}>
              <button
                type="button"
                className={clsx(styles.intentBtn, orbitalIntent === 'perihelion' && styles.intentActive)}
                onClick={() => setOrbitalIntent('perihelion')}
              >
                ◎ Perihelion
                <span className={styles.intentHint}>Seeking closeness</span>
              </button>
              <button
                type="button"
                className={clsx(styles.intentBtn, orbitalIntent === 'aphelion' && styles.intentActive)}
                onClick={() => setOrbitalIntent('aphelion')}
              >
                ⊙ Aphelion
                <span className={styles.intentHint}>Open orbits</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section data-zone-id="D" className={zoneClass('D', zoneVisible)}>
        <p className={styles.sectionHead}>Emission Spectrum</p>
        <div className={styles.card}>
          <div className={styles.spectrumBody}>
            <div className={styles.spectrumTrack}>
              {viewModel.spectrum.map((band) => (
                <span
                  key={band.id}
                  className={styles.spectrumBand}
                  style={{
                    flex: band.value,
                    background: visualPool === 'corridor' ? band.warmColor : band.coolColor,
                  }}
                />
              ))}
            </div>
            <div className={styles.spectrumLabels}>
              {viewModel.spectrum.map((band) => (
                <span key={`${band.id}-label`} className={styles.spectrumLabel} style={{ flex: band.value }}>
                  {band.shortLabel}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section data-zone-id="E" className={zoneClass('E', zoneVisible)}>
        <p className={styles.sectionHead}>Orbital Shells · Nebulae · Address</p>
        <div className={styles.card}>
          <div className={styles.shellBody}>
            <div className={styles.shellBlock}>
              <div className={styles.shellDiagram}>
                <div className={styles.shellRingOuter}>
                  <span className={clsx(styles.shellNode, styles.outerNode)} />
                  <div className={styles.shellRingMid}>
                    <span className={clsx(styles.shellNode, styles.midNode)} />
                    <div className={styles.shellRingCore}>
                      <span className={styles.coreGlyph}>{viewModel.avatarInitial}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.shellLegend}>
                <div className={styles.legendItem}>
                  <span className={styles.legendDot} />
                  Core (public)
                </div>
                <div className={styles.legendItem}>
                  <span className={clsx(styles.legendDot, styles.legendDotSoft)} />
                  Shell 2 (matched)
                </div>
                <div className={styles.legendItem}>
                  <span className={clsx(styles.legendDot, styles.legendDotDim)} />
                  Shell 3 (trusted)
                </div>
              </div>
            </div>

            <div className={clsx(styles.nebulaCloud, idleNebula && styles.isIdle)}>
              {viewModel.tags.map((tag) => (
                <span key={tag} className={styles.nebulaTag}>
                  {tag}
                </span>
              ))}
            </div>

            <div className={styles.addressCard}>
              <p className={styles.addressLabel}>Cosmic Address</p>
              <p className={styles.addressValue}>{viewModel.cosmicAddress}</p>
            </div>

            <div className={styles.actionBar}>
              <button type="button" className={clsx(styles.actionBtn, styles.actionBtnPrimary)} onClick={openPhotoEditor}>
                {visualPool === 'corridor' ? 'Edit Signal' : 'Tune Signal'}
              </button>
              <button type="button" className={styles.actionBtn} onClick={handleShare}>
                Share
              </button>
              <button type="button" className={styles.actionBtn} onClick={handleMore}>
                More
              </button>
            </div>
          </div>
        </div>
      </section>

      <section data-zone-id="F" className={zoneClass('F', zoneVisible)}>
        <p className={styles.sectionHead}>Resonance History · Private</p>
        <div className={styles.card}>
          <div className={styles.curveBody}>
            <div className={styles.curveHead}>
              <h3 className={styles.curveTitle}>Light Curve</h3>
              <span className={styles.curveMeta}>30-day signal arc</span>
            </div>
            <svg className={styles.curveSvg} viewBox={`0 0 ${curveWidth} ${curveHeight}`} preserveAspectRatio="none">
              <path d={curveArea} className={styles.curveArea} />
              <path d={curveLine} className={styles.curvePath} />
              <circle cx={peakX} cy={peakY} r={3.3} className={styles.curvePeak} />
            </svg>
            <p className={styles.curvePeakText}>Peak resonance around day {peakPoint.day} in the current cycle.</p>
          </div>
        </div>
      </section>

      <section data-zone-id="G" className={zoneClass('G', zoneVisible)}>
        <p className={styles.sectionHead}>Signal Diagnostics · Private</p>
        <div className={styles.card}>
          <div className={styles.diagnosticsBody}>
            <div className={styles.diagnosticsHead}>
              <h3 className={styles.diagnosticsTitle}>Broadcast Readiness</h3>
              <span className={styles.diagnosticsMuted}>
                {viewModel.signalStrength.mutedFactors.length > 0
                  ? `${viewModel.signalStrength.mutedFactors.length} muted`
                  : 'all channels live'}
              </span>
            </div>

            <ul className={styles.diagnosticsList}>
              {viewModel.signalStrength.factors.map((factor) => (
                <li
                  key={factor.id}
                  className={clsx(styles.diagnosticItem, factor.value < 0.35 && styles.diagnosticItemMuted)}
                >
                  <span className={styles.diagnosticDot} />
                  <span className={styles.diagnosticName}>{factor.label}</span>
                  <span className={styles.diagnosticScore}>{factorPercentage(factor)}</span>
                </li>
              ))}
            </ul>

            <p className={styles.diagnosticsFoot}>
              {viewModel.signalStrength.mutedFactors.length > 0
                ? `Muted right now: ${viewModel.signalStrength.mutedFactors.join(' · ')}.`
                : 'Your signal is fully legible across all mapped channels.'}
            </p>
          </div>
        </div>
      </section>

      {photoEditorOpen ? (
        <div className={styles.photoEditorOverlay} role="dialog" aria-modal="true" aria-label="Edit profile photos">
          <div className={styles.photoEditorCard}>
            <div className={styles.photoEditorHead}>
              <h2 className={styles.photoEditorTitle}>Edit Photos</h2>
              <button type="button" className={styles.photoEditorClose} onClick={closePhotoEditor}>
                Close
              </button>
            </div>

            <p className={styles.photoEditorSub}>Set your main photo first. You can upload up to 5 photos.</p>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handleEditorPhotoSelect}
              className={styles.photoEditorInput}
            />

            <div className={styles.photoEditorGrid}>
              {Array.from({ length: MAX_PROFILE_PHOTOS }).map((_, index) => {
                const photo = editorPhotos[index]
                if (!photo) {
                  return (
                    <button
                      key={`slot-${index}`}
                      type="button"
                      className={styles.photoSlot}
                      onClick={() => photoInputRef.current?.click()}
                      disabled={editorUploading || editorSaving}
                    >
                      + Add
                    </button>
                  )
                }
                return (
                  <div key={`photo-${index}`} className={styles.photoCell}>
                    <img src={photo} alt={`Profile photo ${index + 1}`} className={styles.photoCellImg} />
                    <div className={styles.photoCellActions}>
                      <button
                        type="button"
                        className={styles.photoCellBtn}
                        onClick={() => setMainPhoto(index)}
                        disabled={index === 0 || editorSaving}
                      >
                        {index === 0 ? 'Main' : 'Set Main'}
                      </button>
                      <button
                        type="button"
                        className={styles.photoCellBtn}
                        onClick={() => removeEditorPhoto(index)}
                        disabled={editorSaving}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className={styles.photoEditorActions}>
              <button type="button" className={styles.photoEditorGhost} onClick={closePhotoEditor} disabled={editorUploading || editorSaving}>
                Cancel
              </button>
              <button type="button" className={styles.photoEditorSave} onClick={saveEditorPhotos} disabled={editorUploading || editorSaving}>
                {editorSaving ? 'Saving…' : editorUploading ? 'Uploading…' : 'Save Photos'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className={clsx(styles.toast, toast && styles.toastShow)}>{toast}</div>
    </div>
  )
}
