'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CloseIcon, MenuFieldIcon, MySignalIcon, PreferenceFilterIcon, SafetyPolicyIcon, TeaNavIcon } from '@/components/icons/nav-icons'
import NotificationDropdown from '@/components/notifications/NotificationDropdown'
import { createClient } from '@/lib/supabase/client'
import { useSFX } from '@/lib/sfx'
import { isPoolComplete, onboardingEntryForPool, poolName, type Pool } from '@/lib/pool-onboarding'

export default function SideNav() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const sfx = useSFX()
  const [open, setOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [incompletePool, setIncompletePool] = useState<Pool | null>(null)
  const notifRef = useRef<HTMLDivElement | null>(null)
  const notifPanelId = 'connexa-notification-panel'

  async function checkPoolCompletion() {
    const activePool = window.localStorage.getItem('connexa_active_pool') as Pool | null
    if (!activePool) return

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('pool_onboarding, onboarding_completed, looking_for')
      .eq('id', user.id)
      .maybeSingle()

    const complete = isPoolComplete(
      profile?.pool_onboarding ?? null,
      activePool,
      profile?.onboarding_completed ?? null,
      profile?.looking_for ?? null,
    )

    setIncompletePool(complete ? null : activePool)
  }

  useEffect(() => {
    void checkPoolCompletion()
    function onPoolChange() { void checkPoolCompletion() }
    window.addEventListener('connexa:pool-change', onPoolChange)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let mounted = true

    async function loadUnreadCount() {
      try {
        const res = await fetch('/api/notifications?limit=1&state=unread', { cache: 'no-store' })
        const body = await res.json().catch(() => null) as { unreadCount?: number } | null
        if (!mounted || !res.ok) return
        setUnreadCount(typeof body?.unreadCount === 'number' ? body.unreadCount : 0)
      } catch {}
    }

    void loadUnreadCount()
    const interval = window.setInterval(() => { void loadUnreadCount() }, 30000)
    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (open) {
      if (notifOpen) sfx.sideNotificationClose()
      setNotifOpen(false)
    }
  }, [open, notifOpen, sfx])

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!notifOpen) return
      if (!notifRef.current?.contains(event.target as Node)) {
        sfx.sideNotificationClose()
        setNotifOpen(false)
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (notifOpen) sfx.sideNotificationClose()
        if (open) sfx.sideMenuClose()
        setNotifOpen(false)
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [notifOpen, open, sfx])

  return (
    <>
      <div ref={notifRef} className={`side-notif-wrap ${open ? 'is-hidden' : ''}`}>
        <button
          type="button"
          className={`side-notif-toggle ${notifOpen ? 'is-active' : ''}`}
          aria-label="Open notifications"
          aria-expanded={notifOpen}
          aria-controls={notifPanelId}
          onClick={() => {
            setNotifOpen((prev) => {
              const next = !prev
              if (next) sfx.sideNotificationOpen()
              else sfx.sideNotificationClose()
              return next
            })
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path className="side-notif-icon-path" d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path className="side-notif-icon-path" d="M13.73 21a2 2 0 0 1-3.46 0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {unreadCount > 0 ? <span className="side-notif-badge" aria-hidden="true">{Math.min(unreadCount, 9)}</span> : null}
        </button>
        {notifOpen ? <NotificationDropdown id={notifPanelId} onUnreadCountChange={setUnreadCount} onItemNavigate={() => sfx.sideMenuNavigate()} onFooterNavigate={() => sfx.sideMenuNavigate()} onRetry={() => sfx.sideNotificationOpen()} /> : null}
      </div>

      <button
        type="button"
        className={`side-menu-toggle ${open ? 'is-active' : ''}`}
        onClick={() => {
          sfx.sideMenuOpen()
          setOpen(true)
        }}
        aria-label="Open side menu"
      >
        <MenuFieldIcon size={16} active={open} />
      </button>

      <div
        className={`side-menu-overlay ${open ? 'open' : ''}`}
        data-state={open ? 'open' : 'closed'}
        onClick={() => {
          sfx.sideMenuClose()
          setOpen(false)
        }}
        aria-hidden={!open}
      >
        <aside
          className={`side-menu-drawer ${open ? 'open' : ''}`}
          data-state={open ? 'open' : 'closed'}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="side-menu-head">
            <p className="side-menu-title">Menu</p>
            <button type="button" className="side-menu-close" onClick={() => {
              sfx.sideMenuClose()
              setOpen(false)
            }} aria-label="Close side menu">
              <CloseIcon size={14} />
            </button>
          </div>

          {incompletePool ? (
            <button
              type="button"
              className="side-menu-onboarding-cta"
              onClick={() => {
                sfx.sideMenuNavigate()
                setOpen(false)
                router.push(onboardingEntryForPool(incompletePool, true))
              }}
            >
              <span className="side-menu-onboarding-dot" />
              Complete {poolName(incompletePool)} onboarding
              <span className="side-menu-onboarding-arrow">→</span>
            </button>
          ) : null}

          <div className="side-menu-links">
            <Link href="/tea" className={`side-menu-item ${pathname.startsWith('/tea') ? 'is-active' : ''}`} onClick={() => {
              sfx.sideMenuNavigate()
              setOpen(false)
            }}>
              <TeaNavIcon size={16} />
              <span>Tea</span>
            </Link>

            <Link href="/my-profile" className={`side-menu-item ${pathname.startsWith('/my-profile') ? 'is-active' : ''}`} onClick={() => {
              sfx.sideMenuNavigate()
              setOpen(false)
            }}>
              <MySignalIcon size={16} active={pathname.startsWith('/my-profile')} />
              <span>My Signal</span>
            </Link>

            <Link href="/settings" className={`side-menu-item ${pathname.startsWith('/settings') ? 'is-active' : ''}`} onClick={() => {
              sfx.sideMenuNavigate()
              setOpen(false)
            }}>
              <PreferenceFilterIcon size={16} />
              <span>Settings</span>
            </Link>

            <Link href="/contact" className={`side-menu-item ${pathname.startsWith('/contact') ? 'is-active' : ''}`} onClick={() => {
              sfx.sideMenuNavigate()
              setOpen(false)
            }}>
              <SafetyPolicyIcon size={16} />
              <span>Contact Us</span>
            </Link>
          </div>
        </aside>
      </div>
    </>
  )
}
