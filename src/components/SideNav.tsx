'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CloseIcon, MySignalIcon, PreferenceFilterIcon, SafetyPolicyIcon, TeaNavIcon } from '@/components/icons/nav-icons'
import NotificationDropdown from '@/components/notifications/NotificationDropdown'
import { createClient } from '@/lib/supabase/client'
import { isPoolComplete, onboardingEntryForPool, poolName, type Pool } from '@/lib/pool-onboarding'

export default function SideNav() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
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
    function onPointerDown(event: MouseEvent) {
      if (!notifOpen) return
      if (!notifRef.current?.contains(event.target as Node)) {
        setNotifOpen(false)
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNotifOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [notifOpen])

  return (
    <>
      <div ref={notifRef} className="side-notif-wrap">
        <button
          type="button"
          className={`side-notif-toggle ${notifOpen ? 'is-active' : ''}`}
          aria-label="Open notifications"
          aria-expanded={notifOpen}
          aria-controls={notifPanelId}
          onClick={() => setNotifOpen((prev) => !prev)}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path className="side-notif-icon-path" d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path className="side-notif-icon-path" d="M13.73 21a2 2 0 0 1-3.46 0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="side-notif-badge" aria-hidden="true" />
        </button>
        {notifOpen ? <NotificationDropdown id={notifPanelId} /> : null}
      </div>

      <button type="button" className="side-menu-toggle" onClick={() => setOpen(true)} aria-label="Open side menu">
        <PreferenceFilterIcon size={14} />
      </button>

      <div className={`side-menu-overlay ${open ? 'open' : ''}`} onClick={() => setOpen(false)} aria-hidden={!open}>
        <aside className={`side-menu-drawer ${open ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
          <div className="side-menu-head">
            <p className="side-menu-title">Menu</p>
            <button type="button" className="side-menu-close" onClick={() => setOpen(false)} aria-label="Close side menu">
              <CloseIcon size={14} />
            </button>
          </div>

          {incompletePool ? (
            <button
              type="button"
              className="side-menu-onboarding-cta"
              onClick={() => {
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
            <Link href="/tea" className={`side-menu-item ${pathname.startsWith('/tea') ? 'is-active' : ''}`} onClick={() => setOpen(false)}>
              <TeaNavIcon size={16} />
              <span>Tea</span>
            </Link>

            <Link href="/my-profile" className={`side-menu-item ${pathname.startsWith('/my-profile') ? 'is-active' : ''}`} onClick={() => setOpen(false)}>
              <MySignalIcon size={16} active={pathname.startsWith('/my-profile')} />
              <span>My Signal</span>
            </Link>

            <Link href="/settings" className={`side-menu-item ${pathname.startsWith('/settings') ? 'is-active' : ''}`} onClick={() => setOpen(false)}>
              <PreferenceFilterIcon size={16} />
              <span>Settings</span>
            </Link>

            <Link href="/contact" className={`side-menu-item ${pathname.startsWith('/contact') ? 'is-active' : ''}`} onClick={() => setOpen(false)}>
              <SafetyPolicyIcon size={16} />
              <span>Contact Us</span>
            </Link>
          </div>
        </aside>
      </div>
    </>
  )
}
