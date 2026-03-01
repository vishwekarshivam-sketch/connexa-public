'use client'

/**
 * Connexa · SFX System · Context
 *
 * Defines the shape of the SFX context shared across the app.
 * v2.1 adds astronomy primitives while keeping legacy compatibility.
 */

import { createContext } from 'react'

// ─── v2.1 astronomy primitives ───────────────────────────────────────────────
export type AstroPrimitive =
  | 'stellar_fusion_hum'
  | 'helioseismic_tap'
  | 'magnetosphere_whistler'
  | 'meteor_infrasweep'
  | 'pulsar_beacon'
  | 'solar_flare_rattle'
  | 'supernova_release'
  | 'gravity_chirp'

// ─── legacy v1 primitives (compat aliases) ──────────────────────────────────
export type LegacyPrimitive =
  | 'starTone'       // 528Hz sine — star ignite, OTP success
  | 'corridorTone'   // 196Hz sine — navigation, transitions
  | 'glassTap'       // 880Hz triangle — buttons, chips, tabs
  | 'matchPulse'     // 110+220Hz layered — match reveal, orbit
  | 'errorShake'     // bandpass noise — errors, shake animation
  | 'starShimmer'    // 261+263Hz detuned — ambient loop

export type SFXPrimitive = AstroPrimitive | LegacyPrimitive
export type SFXTier = 'micro' | 'fast' | 'mid' | 'slow' | 'scene' | 'ambient'

// ─── Play options ─────────────────────────────────────────────────────────────
export interface PlayOptions {
  /** Gain override. Each primitive has a default; this scales it. 0–1. */
  gain?: number
  /** Frequency override in Hz. Allows pitch variants (e.g. tab identities). */
  freq?: number
  /** Reverb wet mix. 0 = dry, 1 = full wet. */
  reverb?: number
  /** Delay before sound fires, in milliseconds. */
  delayMs?: number
  /** Forward/backward motion for directional primitives. */
  direction?: 'forward' | 'backward'
  /** Variant intent for route-level mappings. */
  variation?: 'select' | 'deselect' | 'success' | 'warning'
}

// ─── Context shape ────────────────────────────────────────────────────────────
export interface SFXContextValue {
  /** Play a named primitive with optional overrides. Safe to call while muted. */
  play: (primitive: SFXPrimitive, opts?: PlayOptions) => void

  /** Start the ambient star-shimmer loop. Idempotent — won't create duplicate nodes. */
  ambientStart: () => void

  /** Fade out and stop the ambient loop. */
  ambientStop: (fadeMs?: number) => void

  /** Global mute state. */
  muted: boolean

  /** Toggle mute with a 200ms ramp to prevent click artifacts. */
  toggleMute: () => void

  /** True once AudioContext is running (after first user gesture). */
  ready: boolean
}

export const SFXContext = createContext<SFXContextValue>({
  play: () => {},
  ambientStart: () => {},
  ambientStop: () => {},
  muted: false,
  toggleMute: () => {},
  ready: false,
})
