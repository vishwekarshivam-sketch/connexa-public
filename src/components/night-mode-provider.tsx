'use client'
import { useEffect } from 'react'

export function NightModeProvider() {
  useEffect(() => {
    const check = () => {
      const h = new Date().getHours()
      const isDay = h >= 6 && h < 20
      document.documentElement.classList.toggle('day-mode', isDay)
      document.documentElement.classList.toggle('night-mode', !isDay)
      document.body.classList.toggle('day-mode', isDay)
      document.body.classList.toggle('night-mode', !isDay)
    }
    check()
    const t = setInterval(check, 60_000)
    return () => clearInterval(t)
  }, [])
  return null
}
