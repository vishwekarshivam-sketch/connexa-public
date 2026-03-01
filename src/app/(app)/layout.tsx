'use client'
import BottomNav from '@/components/BottomNav'
import SideNav from '@/components/SideNav'
import { MuteButton } from '@/lib/sfx'
import { usePathname } from 'next/navigation'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showBottomNav = !pathname.startsWith('/chat/')
  const showSideNav = !pathname.startsWith('/chat/')

  return (
    <div className="min-h-screen" style={{ background: 'var(--void)' }}>
      <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 50 }}>
        <MuteButton />
      </div>
      {showSideNav ? <SideNav /> : null}
      {children}
      {showBottomNav ? <BottomNav /> : null}
    </div>
  )
}
