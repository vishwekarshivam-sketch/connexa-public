'use client'
import BottomNav from '@/components/BottomNav'
import SideNav from '@/components/SideNav'
import { MuteButton } from '@/lib/sfx'
import { usePathname } from 'next/navigation'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const hideGlobalChrome = pathname.startsWith('/chat/') || pathname.startsWith('/profile/')
  const showChatChrome = !hideGlobalChrome
  const showBottomNav = !hideGlobalChrome
  const showSideNav = !hideGlobalChrome

  return (
    <div className="app-shell min-h-screen" style={{ background: 'var(--void)' }}>
      {showChatChrome ? (
        <div className="top-mute-wrap" style={{ position: 'fixed', top: 'calc(16px + env(safe-area-inset-top))', right: 16, zIndex: 50 }}>
          <MuteButton />
        </div>
      ) : null}
      {showSideNav ? <SideNav /> : null}
      {children}
      {showBottomNav ? <BottomNav /> : null}
    </div>
  )
}
