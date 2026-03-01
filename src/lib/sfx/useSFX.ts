'use client'

/**
 * Connexa · SFX System · useSFX Hook
 *
 * v2.1 maps app events to astronomy primitives while preserving
 * legacy method names for incremental rollout.
 */

import { useCallback, useContext, useRef } from 'react'
import { SFXContext } from './SFXContext'

function useDebounced<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  const lastFiredRef = useRef(0)
  return useCallback((...args: Parameters<T>) => {
    const now = Date.now()
    if (now - lastFiredRef.current < ms) return
    lastFiredRef.current = now
    fn(...args)
  }, [fn, ms]) as T
}

export function useSFX() {
  const { play, ambientStart, ambientStop, muted, toggleMute, ready } = useContext(SFXContext)

  // ── Home route (v2.1 production step) ───────────────────────────────────
  const homeAmbientStart = useCallback(() => ambientStart(), [ambientStart])
  const homeAmbientStop = useCallback((fadeMs?: number) => ambientStop(fadeMs), [ambientStop])
  const homeEnter = useDebounced(
    useCallback(() => {
      play('magnetosphere_whistler', { direction: 'forward', gain: 0.30, reverb: 0.35 })
    }, [play]),
    300,
  )

  // ── Login route (v2.1 production step) ──────────────────────────────────
  const loginTabRegister = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 880, gain: 0.12, variation: 'select' }), [play]),
    80,
  )
  const loginTabLogin = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 820, gain: 0.12, variation: 'select' }), [play]),
    80,
  )
  const loginInputFocus = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 660, gain: 0.06 }), [play]),
    300,
  )
  const loginOtpSend = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.22 }), [play]),
    500,
  )
  const loginOtpSuccess = useDebounced(
    useCallback(() => {
      play('supernova_release', { gain: 0.62, reverb: 0.8, variation: 'success' })
      play('magnetosphere_whistler', { direction: 'forward', gain: 0.24, delayMs: 180 })
    }, [play]),
    1000,
  )
  const loginStarRun = useDebounced(
    useCallback(() => {
      play('meteor_infrasweep', { direction: 'forward', gain: 0.10, reverb: 0.08 })
      play('magnetosphere_whistler', { direction: 'forward', gain: 0.14, delayMs: 80 })
    }, [play]),
    700,
  )
  const loginError = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.10, variation: 'warning' }), [play]),
    500,
  )

  // ── Onboarding/photos route (v2.1 production step) ─────────────────────
  const onboardingPhotoUploadSuccess = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.70, reverb: 0.9, variation: 'success' }), [play]),
    600,
  )
  const onboardingPhotoDragMotion = useDebounced(
    useCallback(() => play('meteor_infrasweep', { direction: 'forward', gain: 0.08, reverb: 0.06 }), [play]),
    120,
  )
  const onboardingPhotoRemove = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.06, variation: 'warning' }), [play]),
    180,
  )

  const onboardingCampusSelect = useDebounced(
    useCallback((freq = 820) => play('helioseismic_tap', { freq, gain: 0.11, variation: 'select' }), [play]),
    80,
  )
  const onboardingCampusZoneChange = useDebounced(
    useCallback(() => play('meteor_infrasweep', { direction: 'forward', gain: 0.08, reverb: 0.06 }), [play]),
    180,
  )
  const onboardingCampusContinue = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.58, reverb: 0.7, variation: 'success' }), [play]),
    1000,
  )

  const onboardingCurricularsNebulaTab = useDebounced(
    useCallback((neb: 'technical' | 'arts' | 'frequency' | 'social') => {
      const freqMap = {
        technical: 760,
        arts: 820,
        frequency: 880,
        social: 700,
      } as const
      play('helioseismic_tap', { freq: freqMap[neb], gain: 0.12, variation: 'select' })
    }, [play]),
    90,
  )
  const onboardingCurricularsFieldSelect = useDebounced(
    useCallback(() => {
      play('helioseismic_tap', { freq: 840, gain: 0.11, variation: 'select' })
      play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, delayMs: 50, reverb: 0.18 })
    }, [play]),
    150,
  )
  const onboardingCurricularsOrbitReveal = useDebounced(
    useCallback(() => {
      play('solar_flare_rattle', { gain: 0.10, variation: 'warning' })
      play('gravity_chirp', { gain: 0.62, delayMs: 220 })
    }, [play]),
    1200,
  )

  const onboardingPromptsSheetOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.20, reverb: 0.16 }), [play]),
    180,
  )
  const onboardingPromptsSheetClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const onboardingPromptsFirstType = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 700, gain: 0.07, variation: 'select' }), [play]),
    300,
  )
  const onboardingPromptsContinue = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.60, reverb: 0.75, variation: 'success' }), [play]),
    1200,
  )

  // ── Legacy-friendly wrappers mapped to v2.1 primitives ──────────────────
  const glassTap = useDebounced(
    useCallback(() => play('helioseismic_tap', { variation: 'select' }), [play]),
    80,
  )

  const glassTapLow = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 660, variation: 'deselect' }), [play]),
    80,
  )

  const glassTapAt = useDebounced(
    useCallback((freq: number, gain?: number) =>
      play('helioseismic_tap', { freq, gain }), [play]),
    80,
  )

  const inputFocus = loginInputFocus
  const errorShake = loginError

  const dragStart = useDebounced(
    useCallback(() => play('meteor_infrasweep', { gain: 0.08, direction: 'forward' }), [play]),
    80,
  )

  const dragDrop = useDebounced(
    useCallback(() => play('helioseismic_tap', { gain: 0.15 }), [play]),
    80,
  )

  const removeAction = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.05 }), [play]),
    200,
  )

  const navigateForward = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward' }), [play]),
    300,
  )

  const navigateBack = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.26 }), [play]),
    300,
  )

  const sheetOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.24, reverb: 0.18 }), [play]),
    300,
  )

  const microStar = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.10, reverb: 0.15 }), [play]),
    200,
  )

  const fieldSelect = useDebounced(
    useCallback(() => {
      play('helioseismic_tap', { freq: 820, gain: 0.12 })
      play('magnetosphere_whistler', { gain: 0.20, delayMs: 60 })
    }, [play]),
    300,
  )

  const otpSend = loginOtpSend
  const otpSuccess = loginOtpSuccess

  const stepComplete = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.54, reverb: 0.65 }), [play]),
    800,
  )

  const photoUpload = useDebounced(
    useCallback(() => {
      play('supernova_release', { gain: 0.72, reverb: 1.0 })
      play('helioseismic_tap', { freq: 1056, gain: 0.2, delayMs: 180 })
    }, [play]),
    1200,
  )

  const orbitAnimation = useDebounced(
    useCallback(() => {
      play('solar_flare_rattle', { gain: 0.14, variation: 'warning' })
      play('gravity_chirp', { gain: 0.72, delayMs: 520 })
    }, [play]),
    2000,
  )

  const onboardingComplete = useDebounced(
    useCallback(() => {
      play('supernova_release', { gain: 0.82, reverb: 1.2 })
      play('magnetosphere_whistler', { direction: 'forward', gain: 0.35, delayMs: 110 })
    }, [play]),
    3000,
  )

  const matchReveal = useDebounced(
    useCallback(() => play('gravity_chirp', { gain: 0.82, reverb: 1.2 }), [play]),
    3000,
  )

  return {
    // New home/login route methods (v2.1)
    homeAmbientStart,
    homeAmbientStop,
    homeEnter,
    loginTabRegister,
    loginTabLogin,
    loginInputFocus,
    loginOtpSend,
    loginOtpSuccess,
    loginStarRun,
    loginError,
    onboardingPhotoUploadSuccess,
    onboardingPhotoDragMotion,
    onboardingPhotoRemove,
    onboardingCampusSelect,
    onboardingCampusZoneChange,
    onboardingCampusContinue,
    onboardingCurricularsNebulaTab,
    onboardingCurricularsFieldSelect,
    onboardingCurricularsOrbitReveal,
    onboardingPromptsSheetOpen,
    onboardingPromptsSheetClose,
    onboardingPromptsFirstType,
    onboardingPromptsContinue,

    // Legacy-compatible API (internally mapped to v2.1 primitives)
    glassTap,
    glassTapLow,
    glassTapAt,
    inputFocus,
    errorShake,
    dragStart,
    dragDrop,
    removeAction,
    navigateForward,
    navigateBack,
    sheetOpen,
    microStar,
    fieldSelect,
    otpSend,
    otpSuccess,
    stepComplete,
    photoUpload,
    orbitAnimation,
    onboardingComplete,
    matchReveal,

    // Ambient and state
    ambientStart,
    ambientStop,
    muted,
    toggleMute,
    ready,

    // Escape hatch
    play,
  } as const
}
