'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

const welcomeShots = [
  '/welcome/iitb-1.jpg',
  '/welcome/iitb-4.jpg',
  '/welcome/iitb-5.jpg',
  '/welcome/iitb-boat.webp',
]

function randomNext(current: number, length: number) {
  if (length <= 1) return 0
  let next = current
  while (next === current) {
    next = Math.floor(Math.random() * length)
  }
  return next
}

export default function Home() {
  const [active, setActive] = useState(0)
  const [last, setLast] = useState(0)
  const [fadeKey, setFadeKey] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLast(active)
      setActive(prev => randomNext(prev, welcomeShots.length))
      setFadeKey(prev => prev + 1)
    }, 4200)

    return () => window.clearInterval(timer)
  }, [active])

  const activeImage = useMemo(() => welcomeShots[active], [active])
  const lastImage = useMemo(() => welcomeShots[last], [last])

  return (
    <div className="welcome-shell min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      <div className="welcome-bg-layer" style={{ backgroundImage: `url("${lastImage}")` }} />
      <div key={fadeKey} className="welcome-bg-layer welcome-bg-layer-fade" style={{ backgroundImage: `url("${activeImage}")` }} />
      <div className="welcome-bg-overlay" />

      <div className="relative z-10 flex flex-col items-center text-center px-8 w-full max-w-sm">
        <div className="mb-8 px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase"
          style={{ background: 'rgba(201,168,76,0.22)', border: '1px solid rgba(201,168,76,0.45)', color: '#f3d07a' }}>
          IIT Bombay Only
        </div>

        <h1 className="font-display-premium text-7xl leading-[0.95] mb-2" style={{ color: '#fff5ea' }}>
          Connexa
        </h1>
        <p className="font-display-premium italic text-sm mb-6" style={{ color: 'rgba(255,234,218,0.85)' }}>
          latin for “to connect”
        </p>

        <h2 className="font-serif text-4xl leading-tight mb-3" style={{ color: '#fff5ea' }}>
          Find your <em style={{ color: '#f0c56a' }}>person</em><br />on campus
        </h2>

        <p className="text-sm leading-relaxed mb-10" style={{ color: 'rgba(255,238,226,0.82)' }}>
          A safe, private space for IITB students to connect — verified by your institute email.
        </p>

        <div className="flex flex-col gap-3 w-full">
          <Link href="/login"
            className="w-full py-4 rounded-2xl font-bold text-base text-center transition-opacity hover:opacity-90 no-underline"
            style={{ background: '#e5b85f', color: '#2c1414' }}>
            Enter Connexa →
          </Link>
        </div>

        <p className="mt-8 text-xs font-medium" style={{ color: 'rgba(255,238,226,0.65)' }}>
          Only for @iitb.ac.in email addresses
        </p>
      </div>
    </div>
  )
}
