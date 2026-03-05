'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DiscoverIcon } from '@/components/icons/nav-icons'

type AppTopDiscoverCtaProps = {
  className?: string
  label?: string
  onClick?: () => void
}

export default function AppTopDiscoverCta({ className = '', label = 'Back to Discover', onClick }: AppTopDiscoverCtaProps) {
  const [target, setTarget] = useState('/discover')

  useEffect(() => {
    const saved = window.localStorage.getItem('connexa_active_pool')
    setTarget(saved === 'B' ? '/discover-b' : '/discover')

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<'A' | 'B'>).detail
      setTarget(next === 'B' ? '/discover-b' : '/discover')
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  return (
    <div className={`app-top-back-wrap ${className}`.trim()}>
      <Link href={target} className="app-top-back-cta" onClick={onClick}>
        <DiscoverIcon size={13} active />
        {label}
      </Link>
    </div>
  )
}
