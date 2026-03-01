'use client'

/**
 * Connexa · SFX System · Provider
 *
 * Single AudioContext shared across the app.
 * v2.1 astronomy primitives are synthesized via Web Audio.
 * Legacy v1 primitive names are kept as compatibility aliases.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  SFXContext,
  type AstroPrimitive,
  type LegacyPrimitive,
  type PlayOptions,
  type SFXPrimitive,
} from './SFXContext'

const LEGACY_ALIAS: Record<LegacyPrimitive, AstroPrimitive> = {
  starTone: 'supernova_release',
  corridorTone: 'magnetosphere_whistler',
  glassTap: 'helioseismic_tap',
  matchPulse: 'gravity_chirp',
  errorShake: 'solar_flare_rattle',
  starShimmer: 'stellar_fusion_hum',
}

const DEFAULT_GAIN: Record<AstroPrimitive, number> = {
  stellar_fusion_hum: 0.03,
  helioseismic_tap: 0.14,
  magnetosphere_whistler: 0.34,
  meteor_infrasweep: 0.16,
  pulsar_beacon: 0.24,
  solar_flare_rattle: 0.10,
  supernova_release: 0.58,
  gravity_chirp: 0.78,
}

const DEFAULT_REVERB: Record<AstroPrimitive, number> = {
  stellar_fusion_hum: 0.0,
  helioseismic_tap: 0.08,
  magnetosphere_whistler: 0.35,
  meteor_infrasweep: 0.1,
  pulsar_beacon: 0.16,
  solar_flare_rattle: 0.0,
  supernova_release: 0.9,
  gravity_chirp: 1.2,
}

const DEFAULT_FREQ: Record<AstroPrimitive, number> = {
  stellar_fusion_hum: 173,
  helioseismic_tap: 880,
  magnetosphere_whistler: 440,
  meteor_infrasweep: 180,
  pulsar_beacon: 640,
  solar_flare_rattle: 720,
  supernova_release: 528,
  gravity_chirp: 150,
}

function resolvePrimitive(primitive: SFXPrimitive): AstroPrimitive {
  if (primitive in LEGACY_ALIAS) {
    return LEGACY_ALIAS[primitive as LegacyPrimitive]
  }
  return primitive as AstroPrimitive
}

function makeImpulse(ctx: AudioContext, durationSecs: number, decay: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSecs)
  const buf = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  return buf
}

function playNoiseBurst(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  gain: number,
  durationMs: number,
  delayMs: number,
) {
  const startAt = ctx.currentTime + delayMs / 1000
  const bufLen = Math.floor(ctx.sampleRate * 0.3)
  const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1

  const source = ctx.createBufferSource()
  source.buffer = noiseBuf
  source.loop = true

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 0.9

  const gainNode = ctx.createGain()
  gainNode.gain.setValueAtTime(gain, startAt)
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + durationMs / 1000)

  source.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(dest)

  source.start(startAt)
  source.stop(startAt + durationMs / 1000 + 0.02)
}

export function SFXProvider({ children }: { children: React.ReactNode }) {
  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const reverbRef = useRef<ConvolverNode | null>(null)
  const ambientRef = useRef<{
    osc1: OscillatorNode
    osc2: OscillatorNode
    lfo: OscillatorNode
    gain: GainNode
  } | null>(null)
  const ambientActive = useRef(false)

  const [muted, setMuted] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      setMuted(window.localStorage.getItem('cx-sfx-muted') === 'true')
    } catch {
      setMuted(false)
    }
  }, [])

  const ensureCtx = useCallback((): AudioContext | null => {
    if (ctxRef.current) {
      if (ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {})
      }
      return ctxRef.current
    }

    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const master = ctx.createGain()
      master.gain.value = muted ? 0 : 1
      master.connect(ctx.destination)
      masterRef.current = master

      const convolver = ctx.createConvolver()
      convolver.buffer = makeImpulse(ctx, 2.0, 3.0)
      convolver.connect(master)
      reverbRef.current = convolver

      ctxRef.current = ctx
      setReady(true)
      return ctx
    } catch {
      return null
    }
  }, [muted])

  const ambientStart = useCallback(() => {
    if (ambientActive.current) return
    const ctx = ensureCtx()
    if (!ctx || ctx.state !== 'running') return
    const master = masterRef.current
    if (!master) return

    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(0.0001, ctx.currentTime)
    gainNode.gain.linearRampToValueAtTime(DEFAULT_GAIN.stellar_fusion_hum, ctx.currentTime + 2.0)
    gainNode.connect(master)

    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.value = 172

    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.value = 174

    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.06
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.004
    lfo.connect(lfoGain)
    lfoGain.connect(gainNode.gain)

    osc1.connect(gainNode)
    osc2.connect(gainNode)

    osc1.start()
    osc2.start()
    lfo.start()

    ambientRef.current = { osc1, osc2, lfo, gain: gainNode }
    ambientActive.current = true
  }, [ensureCtx])

  const ambientStop = useCallback((fadeMs = 800) => {
    if (!ambientActive.current || !ambientRef.current || !ctxRef.current) return
    const ctx = ctxRef.current
    const { osc1, osc2, lfo, gain } = ambientRef.current
    const fadeSecs = fadeMs / 1000
    gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fadeSecs)

    setTimeout(() => {
      try { osc1.stop() } catch {}
      try { osc2.stop() } catch {}
      try { lfo.stop() } catch {}
      ambientRef.current = null
      ambientActive.current = false
    }, fadeMs + 120)
  }, [])

  const play = useCallback((primitive: SFXPrimitive, opts: PlayOptions = {}) => {
    const ctx = ensureCtx()
    if (!ctx || ctx.state !== 'running') return
    const audioCtx = ctx

    const master = masterRef.current
    const reverb = reverbRef.current
    if (!master || !reverb) return

    const astro = resolvePrimitive(primitive)
    const gain = opts.gain ?? DEFAULT_GAIN[astro]
    const freq = opts.freq ?? DEFAULT_FREQ[astro]
    const wet = opts.reverb ?? DEFAULT_REVERB[astro]
    const direction = opts.direction ?? 'forward'
    const variation = opts.variation
    const delayMs = opts.delayMs ?? 0
    const startAt = audioCtx.currentTime + delayMs / 1000

    if (astro === 'stellar_fusion_hum') {
      ambientStart()
      return
    }

    const dryGain = audioCtx.createGain()
    dryGain.gain.value = 1 - Math.min(Math.max(wet, 0), 1)
    dryGain.connect(master)

    const wetGain = audioCtx.createGain()
    wetGain.gain.value = Math.min(Math.max(wet, 0), 1)
    wetGain.connect(reverb)

    function makeOsc(frequency: number, type: OscillatorType): OscillatorNode {
      const osc = audioCtx.createOscillator()
      osc.type = type
      osc.frequency.value = frequency
      return osc
    }

    function makeEnvGain(
      peakGain: number,
      attackSecs: number,
      decaySecs: number,
      envStart: number,
    ): GainNode {
      const g = audioCtx.createGain()
      g.gain.setValueAtTime(0.0001, envStart)
      g.gain.linearRampToValueAtTime(peakGain, envStart + attackSecs)
      g.gain.exponentialRampToValueAtTime(0.0001, envStart + attackSecs + decaySecs)
      return g
    }

    function wire(
      osc: OscillatorNode,
      envGain: GainNode,
      oscStart: number,
      stopAt: number,
    ) {
      osc.connect(envGain)
      envGain.connect(dryGain)
      envGain.connect(wetGain)
      osc.start(oscStart)
      osc.stop(stopAt)
    }

    switch (astro) {
      case 'helioseismic_tap': {
        const base = variation === 'deselect' ? freq * 0.92 : freq
        const rise = direction === 'backward' ? base * 0.96 : base * 1.03
        const osc = makeOsc(base, 'triangle')
        osc.frequency.setValueAtTime(rise, startAt)
        osc.frequency.exponentialRampToValueAtTime(base, startAt + 0.04)
        const env = makeEnvGain(gain, 0.001, 0.10, startAt)
        wire(osc, env, startAt, startAt + 0.13)
        break
      }

      case 'magnetosphere_whistler': {
        const from = direction === 'backward' ? freq * 1.8 : freq * 0.72
        const to = direction === 'backward' ? freq * 0.72 : freq * 1.8
        const osc = makeOsc(from, 'sine')
        osc.frequency.setValueAtTime(from, startAt)
        osc.frequency.exponentialRampToValueAtTime(to, startAt + 0.22)
        const env = makeEnvGain(gain, 0.01, 0.24, startAt)
        wire(osc, env, startAt, startAt + 0.32)
        break
      }

      case 'meteor_infrasweep': {
        const low = Math.max(90, freq * 0.45)
        const high = Math.max(120, freq * 1.2)
        const from = direction === 'backward' ? high : low
        const to = direction === 'backward' ? low : high
        const osc = makeOsc(from, 'sine')
        osc.frequency.setValueAtTime(from, startAt)
        osc.frequency.exponentialRampToValueAtTime(to, startAt + 0.16)
        const env = makeEnvGain(gain, 0.005, 0.17, startAt)
        wire(osc, env, startAt, startAt + 0.24)
        playNoiseBurst(audioCtx, dryGain, 680, gain * 0.25, 110, delayMs + 24)
        break
      }

      case 'pulsar_beacon': {
        const count = variation === 'success' ? 2 : 1
        for (let i = 0; i < count; i++) {
          const pulseStart = startAt + i * 0.11
          const pulseFreq = freq * (1 + i * 0.03)
          const osc = makeOsc(pulseFreq, 'sine')
          const env = makeEnvGain(gain * (i === 0 ? 1 : 0.85), 0.001, 0.06, pulseStart)
          wire(osc, env, pulseStart, pulseStart + 0.08)
        }
        break
      }

      case 'solar_flare_rattle': {
        const burstMs = variation === 'warning' ? 210 : 150
        playNoiseBurst(audioCtx, dryGain, freq, gain, burstMs, delayMs)
        break
      }

      case 'supernova_release': {
        const burst = makeOsc(freq * 2.0, 'triangle')
        const burstEnv = makeEnvGain(gain * 0.7, 0.003, 0.11, startAt)
        wire(burst, burstEnv, startAt, startAt + 0.18)

        const core = makeOsc(freq, 'sine')
        const coreEnv = makeEnvGain(gain, 0.02, 0.68, startAt)
        wire(core, coreEnv, startAt, startAt + 0.86)

        const harmonic = makeOsc(freq * 1.5, 'sine')
        const harmonicEnv = makeEnvGain(gain * 0.25, 0.05, 0.55, startAt)
        wire(harmonic, harmonicEnv, startAt, startAt + 0.74)
        break
      }

      case 'gravity_chirp': {
        const chirp = makeOsc(Math.max(35, freq * 0.65), 'sine')
        chirp.frequency.setValueAtTime(Math.max(35, freq * 0.65), startAt)
        chirp.frequency.exponentialRampToValueAtTime(freq * 3.0, startAt + 0.56)
        const chirpEnv = makeEnvGain(gain, 0.01, 0.62, startAt)
        wire(chirp, chirpEnv, startAt, startAt + 0.78)

        const ring = makeOsc(freq * 0.95, 'sine')
        const ringStart = startAt + 0.54
        const ringEnv = makeEnvGain(gain * 0.35, 0.005, 0.3, ringStart)
        wire(ring, ringEnv, ringStart, ringStart + 0.42)
        break
      }

      default:
        break
    }
  }, [ambientStart, ensureCtx])

  useEffect(() => {
    const onVisibility = () => {
      if (!ctxRef.current) return
      if (document.hidden) {
        ctxRef.current.suspend().catch(() => {})
      } else {
        ctxRef.current.resume().catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (!masterRef.current || !ctxRef.current) return
    const target = muted ? 0 : 1
    masterRef.current.gain.linearRampToValueAtTime(target, ctxRef.current.currentTime + 0.2)
  }, [muted])

  const toggleMute = useCallback(() => {
    setMuted(prev => {
      const next = !prev
      try {
        window.localStorage.setItem('cx-sfx-muted', String(next))
      } catch {}
      return next
    })
  }, [])

  useEffect(() => {
    const handler = () => {
      ensureCtx()
      if (ctxRef.current?.state === 'running') {
        window.removeEventListener('click', handler)
        window.removeEventListener('touchstart', handler)
        window.removeEventListener('keydown', handler)
      }
    }
    window.addEventListener('click', handler, { passive: true })
    window.addEventListener('touchstart', handler, { passive: true })
    window.addEventListener('keydown', handler, { passive: true })
    return () => {
      window.removeEventListener('click', handler)
      window.removeEventListener('touchstart', handler)
      window.removeEventListener('keydown', handler)
    }
  }, [ensureCtx])

  const value = useMemo(() => ({
    play,
    ambientStart,
    ambientStop,
    muted,
    toggleMute,
    ready,
  }), [play, ambientStart, ambientStop, muted, toggleMute, ready])

  return (
    <SFXContext.Provider value={value}>
      {children}
    </SFXContext.Provider>
  )
}
