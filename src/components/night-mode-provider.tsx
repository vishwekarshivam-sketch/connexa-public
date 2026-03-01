'use client'
import { useEffect } from 'react'

export function NightModeProvider() {
  useEffect(() => {
    const check = () => {
      const h = new Date().getHours()
      document.documentElement.classList.toggle('night-mode', h >= 23 || h < 1)
    }
    check()
    const t = setInterval(check, 60_000)
    return () => clearInterval(t)
  }, [])
  return null
}