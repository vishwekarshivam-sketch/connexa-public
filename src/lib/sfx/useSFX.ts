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

  const settingsToggleOn = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 900, gain: 0.12, variation: 'select' }), [play]),
    80,
  )
  const settingsToggleOff = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 680, gain: 0.11, variation: 'deselect' }), [play]),
    80,
  )
  const settingsPanelOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    180,
  )
  const settingsPanelClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const settingsNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.20, reverb: 0.16 }), [play]),
    220,
  )
  const settingsSave = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.22, variation: 'success' }), [play]),
    400,
  )
  const settingsWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.08, variation: 'warning' }), [play]),
    220,
  )
  const bottomNavNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.20, reverb: 0.16 }), [play]),
    220,
  )
  const bottomNavPoolSwitch = useDebounced(
    useCallback((direction: 'forward' | 'backward' = 'forward') => {
      play('magnetosphere_whistler', { direction, gain: 0.22, reverb: 0.18 })
      play('pulsar_beacon', { gain: 0.14, delayMs: 90 })
    }, [play]),
    320,
  )
  const bottomNavDismiss = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 680, gain: 0.09, variation: 'deselect' }), [play]),
    100,
  )
  const sideNotificationOpen = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.16 }), [play]),
    180,
  )
  const sideNotificationClose = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 680, gain: 0.08, variation: 'deselect' }), [play]),
    100,
  )
  const sideMenuOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    180,
  )
  const sideMenuClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const sideMenuNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const pulseInboxPresence = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.14 }), [play]),
    1200,
  )
  const pulseDetailOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const discoverSearchOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    180,
  )
  const discoverSearchClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const discoverProfileOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.20, reverb: 0.18 }), [play]),
    220,
  )
  const discoverProfileClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const discoverSelect = useDebounced(
    useCallback((freq = 820) => play('helioseismic_tap', { freq, gain: 0.10, variation: 'select' }), [play]),
    90,
  )
  const discoverSkip = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 680, gain: 0.10, variation: 'deselect' }), [play]),
    90,
  )
  const discoverFilterChange = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 760, gain: 0.10, variation: 'select' }), [play]),
    100,
  )
  const discoverNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const discoverPoolSwitch = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.16, variation: 'success' }), [play]),
    320,
  )
  const discoverMatchReveal = useDebounced(
    useCallback(() => play('gravity_chirp', { gain: 0.72, reverb: 0.9 }), [play]),
    1400,
  )
  const discoverWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.08, variation: 'warning' }), [play]),
    220,
  )
  const matchesFilterSelect = useDebounced(
    useCallback((freq = 780) => play('helioseismic_tap', { freq, gain: 0.10, variation: 'select' }), [play]),
    90,
  )
  const matchesNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const matchesQuickActionOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.16 }), [play]),
    260,
  )
  const matchesQuickActionClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const matchesNewReveal = useDebounced(
    useCallback(() => play('gravity_chirp', { gain: 0.74, reverb: 0.92 }), [play]),
    1400,
  )
  const matchesSupportAction = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.18, variation: 'success' }), [play]),
    300,
  )
  const chatInboxOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.16, reverb: 0.12 }), [play]),
    300,
  )
  const chatUnreadPulse = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.12 }), [play]),
    1200,
  )
  const chatThreadOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const chatThreadClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.16, reverb: 0.12 }), [play]),
    220,
  )
  const chatMessageSent = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 840, gain: 0.09, variation: 'select' }), [play]),
    120,
  )
  const chatMessageReceived = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.10 }), [play]),
    220,
  )
  const chatFirstThreadSignal = useDebounced(
    useCallback(() => play('gravity_chirp', { gain: 0.36, reverb: 0.4 }), [play]),
    1800,
  )
  const chatPanelOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.16, reverb: 0.12 }), [play]),
    180,
  )
  const chatPanelClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.14, reverb: 0.10 }), [play]),
    180,
  )
  const chatAction = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 760, gain: 0.09, variation: 'select' }), [play]),
    100,
  )
  const chatWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.07, variation: 'warning' }), [play]),
    220,
  )
  const profileNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.17, reverb: 0.13 }), [play]),
    220,
  )
  const profilePanelClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.15, reverb: 0.11 }), [play]),
    180,
  )
  const profileSelect = useDebounced(
    useCallback((freq = 780) => play('helioseismic_tap', { freq, gain: 0.10, variation: 'select' }), [play]),
    100,
  )
  const profilePhotoExpand = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.16, reverb: 0.18, variation: 'success' }), [play]),
    260,
  )
  const profileSave = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.28, reverb: 0.32, variation: 'success' }), [play]),
    600,
  )
  const contactNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.18, reverb: 0.14 }), [play]),
    220,
  )
  const contactAction = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.18, variation: 'success' }), [play]),
    300,
  )
  const teaTabSelect = useDebounced(
    useCallback((freq = 780) => play('helioseismic_tap', { freq, gain: 0.08, variation: 'select' }), [play]),
    100,
  )
  const teaComposeOpen = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.14, reverb: 0.10 }), [play]),
    180,
  )
  const teaComposeClose = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.12, reverb: 0.08 }), [play]),
    180,
  )
  const teaReaction = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 860, gain: 0.07, variation: 'select' }), [play]),
    100,
  )
  const teaWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.06, variation: 'warning' }), [play]),
    220,
  )
  const teaPublish = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.16, variation: 'success' }), [play]),
    350,
  )
  const teaMilestone = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.14, reverb: 0.16, variation: 'success' }), [play]),
    700,
  )
  const poolRoomNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.15, reverb: 0.11 }), [play]),
    220,
  )
  const poolRoomSelect = useDebounced(
    useCallback((freq = 800) => play('helioseismic_tap', { freq, gain: 0.08, variation: 'select' }), [play]),
    100,
  )
  const poolRoomSuccess = useDebounced(
    useCallback(() => play('supernova_release', { gain: 0.19, reverb: 0.2, variation: 'success' }), [play]),
    400,
  )
  const poolRoomWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.06, variation: 'warning' }), [play]),
    220,
  )
  const lensNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'forward', gain: 0.14, reverb: 0.10 }), [play]),
    220,
  )
  const lensToggleOn = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 880, gain: 0.08, variation: 'select' }), [play]),
    90,
  )
  const lensToggleOff = useDebounced(
    useCallback(() => play('helioseismic_tap', { freq: 680, gain: 0.08, variation: 'deselect' }), [play]),
    90,
  )
  const lensAction = useDebounced(
    useCallback(() => play('pulsar_beacon', { gain: 0.15, variation: 'success' }), [play]),
    260,
  )
  const lensWarning = useDebounced(
    useCallback(() => play('solar_flare_rattle', { gain: 0.06, variation: 'warning' }), [play]),
    220,
  )
  const legalNavigate = useDebounced(
    useCallback(() => play('magnetosphere_whistler', { direction: 'backward', gain: 0.13, reverb: 0.09 }), [play]),
    220,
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
    settingsToggleOn,
    settingsToggleOff,
    settingsPanelOpen,
    settingsPanelClose,
    settingsNavigate,
    settingsSave,
    settingsWarning,
    bottomNavNavigate,
    bottomNavPoolSwitch,
    bottomNavDismiss,
    sideNotificationOpen,
    sideNotificationClose,
    sideMenuOpen,
    sideMenuClose,
    sideMenuNavigate,
    pulseInboxPresence,
    pulseDetailOpen,
    discoverSearchOpen,
    discoverSearchClose,
    discoverProfileOpen,
    discoverProfileClose,
    discoverSelect,
    discoverSkip,
    discoverFilterChange,
    discoverNavigate,
    discoverPoolSwitch,
    discoverMatchReveal,
    discoverWarning,
    matchesFilterSelect,
    matchesNavigate,
    matchesQuickActionOpen,
    matchesQuickActionClose,
    matchesNewReveal,
    matchesSupportAction,
    chatInboxOpen,
    chatUnreadPulse,
    chatThreadOpen,
    chatThreadClose,
    chatMessageSent,
    chatMessageReceived,
    chatFirstThreadSignal,
    chatPanelOpen,
    chatPanelClose,
    chatAction,
    chatWarning,
    profileNavigate,
    profilePanelClose,
    profileSelect,
    profilePhotoExpand,
    profileSave,
    contactNavigate,
    contactAction,
    teaTabSelect,
    teaComposeOpen,
    teaComposeClose,
    teaReaction,
    teaWarning,
    teaPublish,
    teaMilestone,
    poolRoomNavigate,
    poolRoomSelect,
    poolRoomSuccess,
    poolRoomWarning,
    lensNavigate,
    lensToggleOn,
    lensToggleOff,
    lensAction,
    lensWarning,
    legalNavigate,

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
