'use client'
import BottomNav from '@/components/BottomNav'
import { usePathname } from 'next/navigation'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showBottomNav = !pathname.startsWith('/chat/')

  return (
    <div className="min-h-screen" style={{ background: 'var(--warm-white)' }}>
      {children}
      {showBottomNav ? <BottomNav /> : null}
    </div>
  )
}
