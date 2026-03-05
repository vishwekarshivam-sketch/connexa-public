'use client'

import type { CSSProperties } from 'react'
import styles from './discover-corridor.module.css'

const PROFILE_SIGNAL_BARS = [
  { lo: 8, hi: 22, dur: 0.82, delay: 0.02 },
  { lo: 10, hi: 28, dur: 0.96, delay: 0.1 },
  { lo: 7, hi: 18, dur: 0.78, delay: 0.18 },
  { lo: 12, hi: 34, dur: 1.04, delay: 0.26 },
  { lo: 8, hi: 20, dur: 0.88, delay: 0.34 },
  { lo: 11, hi: 26, dur: 0.92, delay: 0.42 },
  { lo: 7, hi: 30, dur: 1.08, delay: 0.5 },
  { lo: 9, hi: 21, dur: 0.84, delay: 0.58 },
  { lo: 8, hi: 24, dur: 0.9, delay: 0.66 },
]

export default function ProfileSignalBars() {
  return (
    <div className={styles.profileSignalBars} aria-hidden="true">
      {PROFILE_SIGNAL_BARS.map((bar, idx) => (
        <span
          key={`profile-signal-bar-${idx}`}
          className={styles.profileSignalBar}
          style={
            {
              '--pslo': `${bar.lo}px`,
              '--pshi': `${bar.hi}px`,
              '--psd': `${bar.dur}s`,
              '--psdd': `${bar.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
