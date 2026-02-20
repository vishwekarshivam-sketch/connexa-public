'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Compass, Heart, MessageCircle, User } from 'lucide-react'

const navItems = [
  { href: '/discover', icon: Compass, label: 'Discover' },
  { href: '/matches', icon: Heart, label: 'Matches' },
  { href: '/chat', icon: MessageCircle, label: 'Chats' },
  { href: '/settings', icon: User, label: 'Profile' },
]

export default function BottomNav() {
  const path = usePathname()

  if (path.startsWith('/chat/')) {
    return null
  }

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-shell">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = path.startsWith(href)
          return (
            <Link key={href} href={href} className={`bottom-nav-item ${active ? 'is-active' : ''}`}>
              <span className="bottom-nav-icon-wrap">
                <Icon size={17} strokeWidth={2.1} className="bottom-nav-icon" />
              </span>
              <span className="bottom-nav-label">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
