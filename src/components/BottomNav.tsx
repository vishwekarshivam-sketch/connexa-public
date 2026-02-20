'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/discover', icon: '🔍', label: 'Discover' },
  { href: '/matches', icon: '❤️', label: 'Matches' },
  { href: '/chat', icon: '💬', label: 'Chats' },
  { href: '/settings', icon: '👤', label: 'Profile' },
]

export default function BottomNav() {
  const path = usePathname()
  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: 430, zIndex: 100,
      background: 'white', borderTop: '1px solid var(--border)',
      paddingBottom: 'env(safe-area-inset-bottom)'
    }}>
      <div style={{ display: 'flex' }}>
        {navItems.map(({ href, icon, label }) => {
          const active = path.startsWith(href)
          return (
            <Link key={href} href={href} style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', padding: '10px 0', gap: 3,
              fontSize: 11, fontWeight: 500, textDecoration: 'none',
              color: active ? 'var(--maroon)' : 'var(--text-soft)'
            }}>
              <span style={{ fontSize: 22 }}>{icon}</span>
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
