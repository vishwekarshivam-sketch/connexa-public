'use client'

/**
 * Connexa · SFX System · MuteButton
 *
 * Global mute toggle — place in nav/topbar.
 * Animates between speaker and muted icon.
 * Last sound before mute: glass tap. First sound after unmute: glass tap.
 * (blueprint §05 Settings · Mute toggle)
 *
 * Usage: <MuteButton />
 * Or:    <MuteButton size={18} className="..." />
 */

import { useCallback } from 'react'
import { useSFX } from './useSFX'
import { SoundOffIcon, SoundOnIcon } from '@/components/icons'

interface MuteButtonProps {
  size?: number
  className?: string
}

export function MuteButton({ size = 18, className = '' }: MuteButtonProps) {
  const { muted, toggleMute, play } = useSFX()

  const handleToggle = useCallback(() => {
    if (muted) {
      // Unmuting: toggle first, then play so it is audible after ramp.
      toggleMute()
      setTimeout(() => {
        play('helioseismic_tap', { freq: 880, gain: 0.16, variation: 'select' })
      }, 220)
    } else {
      play('helioseismic_tap', { freq: 660, gain: 0.16, variation: 'deselect' })
      setTimeout(toggleMute, 180)
    }
  }, [muted, toggleMute, play])

  return (
    <button
      onClick={handleToggle}
      aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
      title={muted ? 'Sounds off — tap to enable' : 'Sounds on — tap to mute'}
      style={{
        width: '32px',
        height: '32px',
        background: 'rgba(255, 255, 255, 0.055)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        cursor: 'pointer',
        padding: '0',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '999px',
        backdropFilter: 'blur(20px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
        color: muted ? 'rgba(244,240,232,0.44)' : 'rgba(244,240,232,0.9)',
        transition: 'color 220ms cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 220ms, border-color 220ms cubic-bezier(0.16, 1, 0.3, 1), background 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        opacity: 1,
      }}
      className={className}
    >
      {muted ? (
        <SoundOffIcon size={size} />
      ) : (
        <SoundOnIcon size={size} />
      )}
    </button>
  )
}
