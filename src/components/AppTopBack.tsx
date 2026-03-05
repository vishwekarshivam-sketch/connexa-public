'use client'

import Link from 'next/link'
import { BackIcon } from '@/components/icons'

type AppTopBackProps = {
  className?: string
  label?: string
  onClick?: () => void
}

export default function AppTopBack({ className = '', label = 'Return to the Field', onClick }: AppTopBackProps) {
  return (
    <div className={`app-top-back-wrap ${className}`.trim()}>
      <Link href="/discover" className="app-top-back-cta" onClick={onClick}>
        <BackIcon size={13} active />
        {label}
      </Link>
    </div>
  )
}
