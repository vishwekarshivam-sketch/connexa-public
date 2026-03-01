'use client'

import { useEffect } from 'react'

export function NightModeProvider() {
  useEffect(() => {
    const root = document.documentElement
    if (!root.hasAttribute('data-theme')) {
      root.setAttribute('data-theme', 'night')
    }
  }, [])

  return null
}
