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

export function MuteButton({ size = 16, className = '' }: MuteButtonProps) {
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
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '6px',
        color: muted ? 'rgba(244,240,232,0.22)' : 'rgba(244,240,232,0.55)',
        transition: 'color 220ms cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 220ms',
        opacity: muted ? 0.55 : 1,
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
