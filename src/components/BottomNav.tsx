'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ComponentType } from 'react'
import { useEffect, useState } from 'react'
import { ClusterIcon, MySignalIcon, OrbitsIcon, PulseIcon, SignalBIcon, SignalsIcon } from '@/components/icons/nav-icons'
import { createClient } from '@/lib/supabase/client'
import { isPoolComplete, isPoolSchemaMissingError, onboardingEntryForPool, poolDescription, poolName, resolvePoolForWrite, type Pool } from '@/lib/pool-onboarding'

const POOL_KEY = 'connexa_active_pool'
const FIRST_SWITCH_SEEN_KEY: Record<Pool, string> = {
  A: 'connexa_pool_first_switch_prompt_A_seen_v1',
  B: 'connexa_pool_first_switch_prompt_B_seen_v1',
}

type NavIconProps = {
  size?: number
  active?: boolean
  className?: string
}

type NavItem = {
  href: string
  icon: ComponentType<NavIconProps>
  label: string
  matchPrefixes: string[]
  tone?: 'sage' | 'aqua' | 'lav' | 'gold'
}

const NAV_ICON_SIZE = 22

const poolANavItems: NavItem[] = [
  { href: '/pulse', icon: PulseIcon, label: 'Pulse', matchPrefixes: ['/pulse'] },
  { href: '/chat', icon: SignalsIcon, label: 'Signals', matchPrefixes: ['/chat'] },
  { href: '/matches', icon: OrbitsIcon, label: 'Orbits', matchPrefixes: ['/matches'] },
  { href: '/my-profile', icon: MySignalIcon, label: 'My Signal', matchPrefixes: ['/my-profile'] },
]

const poolBNavItems: NavItem[] = [
  { href: '/matches', icon: OrbitsIcon, label: 'Orbits', matchPrefixes: ['/matches'], tone: 'sage' },
  { href: '/chat', icon: SignalBIcon, label: 'Clusters', matchPrefixes: ['/chat'], tone: 'aqua' },
  { href: '/pool-b', icon: ClusterIcon, label: 'Pool', matchPrefixes: ['/pool-b'], tone: 'lav' },
  { href: '/my-profile', icon: MySignalIcon, label: 'My Signal', matchPrefixes: ['/my-profile'] },
]

export default function BottomNav() {
  const path = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [pool, setPool] = useState<Pool>('A')
  const [switching, setSwitching] = useState(false)
  const [profilePoolOnboarding, setProfilePoolOnboarding] = useState<unknown>(null)
  const [profileLookingFor, setProfileLookingFor] = useState<string | null>(null)
  const [profileOnboardingCompleted, setProfileOnboardingCompleted] = useState<boolean | null>(null)
  const [welcomePool, setWelcomePool] = useState<Pool | null>(null)

  useEffect(() => {
    const saved = window.localStorage.getItem(POOL_KEY)
    const initialPool: Pool = saved === 'A' || saved === 'B' ? saved : 'A'
    setPool(initialPool)
    document.body.classList.toggle('pool-b', initialPool === 'B')
  }, [])

  useEffect(() => {
    let mounted = true

    async function loadPoolState() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!mounted || !user) return

      const primaryQuery = await supabase
        .from('profiles')
        .select('primary_pool, pool_onboarding, looking_for, onboarding_completed')
        .eq('id', user.id)
        .maybeSingle()

      let row = (primaryQuery.data || null) as {
        primary_pool?: string | null
        pool_onboarding?: unknown
        looking_for?: string | null
        onboarding_completed?: boolean | null
      } | null
      if (isPoolSchemaMissingError(primaryQuery.error)) {
        const fallbackQuery = await supabase
          .from('profiles')
          .select('looking_for, onboarding_completed')
          .eq('id', user.id)
          .maybeSingle()
        row = (fallbackQuery.data || null) as {
          primary_pool?: string | null
          pool_onboarding?: unknown
          looking_for?: string | null
          onboarding_completed?: boolean | null
        } | null
      }

      if (!mounted) return
      setProfilePoolOnboarding(row?.pool_onboarding ?? null)
      setProfileLookingFor(row?.looking_for ?? null)
      setProfileOnboardingCompleted(typeof row?.onboarding_completed === 'boolean' ? row.onboarding_completed : null)
      const localPool = window.localStorage.getItem(POOL_KEY)
      const resolvedFromProfile = resolvePoolForWrite({
        primary_pool: row?.primary_pool ?? null,
        looking_for: row?.looking_for ?? null,
        local_pool: localPool,
      })
      const resolvedPool: Pool = localPool === 'A' || localPool === 'B' ? localPool : resolvedFromProfile
      setPool(resolvedPool)
      window.localStorage.setItem(POOL_KEY, resolvedPool)
      document.body.classList.toggle('pool-b', resolvedPool === 'B')
      window.dispatchEvent(new CustomEvent('connexa:pool-change', { detail: resolvedPool }))

      const onDiscoverA = path === '/discover' || path.startsWith('/discover/')
      const onDiscoverB = path === '/discover-b' || path.startsWith('/discover-b/')
      if (onDiscoverA && resolvedPool === 'B') {
        router.replace('/discover-b')
      } else if (onDiscoverB && resolvedPool === 'A') {
        router.replace('/discover')
      }
    }

    void loadPoolState()
    return () => {
      mounted = false
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, router])

  useEffect(() => {
    function onPoolChange(event: Event) {
      const next = (event as CustomEvent<Pool>).detail
      if (next !== 'A' && next !== 'B') return
      setPool(next)
      document.body.classList.toggle('pool-b', next === 'B')
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  function applyPool(next: Pool) {
    setPool(next)
    window.localStorage.setItem(POOL_KEY, next)
    document.body.classList.toggle('pool-b', next === 'B')
    window.dispatchEvent(new CustomEvent('connexa:pool-change', { detail: next }))
  }

  function poolRootPath(next: Pool): string {
    return next === 'B' ? '/discover-b' : '/discover'
  }

  function onSwitchPool() {
    if (switching) return
    setSwitching(true)
    const nextPool: Pool = pool === 'A' ? 'B' : 'A'
    window.setTimeout(() => {
      applyPool(nextPool)
      const target = poolRootPath(nextPool)
      if (path !== target) {
        router.replace(target)
      }

      const seenKey = FIRST_SWITCH_SEEN_KEY[nextPool]
      const hasSeen = window.localStorage.getItem(seenKey) === '1'
      if (hasSeen) return

      const complete = isPoolComplete(profilePoolOnboarding, nextPool, profileOnboardingCompleted, profileLookingFor)
      if (complete) return

      window.localStorage.setItem(seenKey, '1')
      setWelcomePool(nextPool)
    }, 300)
    window.setTimeout(() => setSwitching(false), 650)
  }

  if (path.startsWith('/chat/')) {
    return null
  }

  const isPoolB = pool === 'B'
  const navItems = isPoolB ? poolBNavItems : poolANavItems
  const leftItems = navItems.slice(0, 2)
  const rightItems = navItems.slice(2)

  function renderItem({ href, icon: Icon, label, matchPrefixes, tone }: NavItem) {
    const active = matchPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
    const toneClass = tone ? `pool-b-tone-${tone}` : ''
    return (
      <Link key={href} href={href} className={`bottom-nav-item ${toneClass} ${active ? 'is-active' : ''}`}>
        <span className="bottom-nav-icon-wrap">
          <Icon size={NAV_ICON_SIZE} active={active} className="bottom-nav-icon" />
        </span>
        <span className="bottom-nav-label">{label}</span>
      </Link>
    )
  }

  function renderPoolSwitch() {
    return (
      <button
        type="button"
        className={`bottom-nav-pool-switch ${switching ? 'is-switching' : ''}`}
        onClick={onSwitchPool}
        aria-label={pool === 'A' ? 'Switch to Pool B' : 'Switch to Pool A'}
        title={pool === 'A' ? 'Switch to Study Orbit' : 'Switch to Orbit Field'}
      >
        <span className="bottom-nav-switch-halo" />
        <span className="bottom-nav-astrolabe" aria-hidden="true">
          <span className="bottom-nav-ring bottom-nav-ring-outer lit" />
          <span className="bottom-nav-ring bottom-nav-ring-mid lit" />
          <span className="bottom-nav-ring bottom-nav-ring-inner" />
          <span className="bottom-nav-ring-center lit">
            <span className="bottom-nav-ring-center-dot" />
          </span>
        </span>
        <span className="bottom-nav-pool-switch-label">{pool}</span>
      </button>
    )
  }

  return (
    <>
      <nav className="bottom-nav">
        <div className={`bottom-nav-shell ${isPoolB ? 'pool-b-shell' : 'pool-a-shell'}`}>
          {leftItems.map((item) => renderItem(item))}
          {renderPoolSwitch()}
          {rightItems.map((item) => renderItem(item))}
        </div>
      </nav>

      {welcomePool ? (
        <div className="pool-welcome-overlay" role="dialog" aria-modal="true" aria-label="Pool onboarding welcome">
          <div className="pool-welcome-card">
            <p className="pool-welcome-eyebrow">{poolName(welcomePool)}</p>
            <h3 className="pool-welcome-title">Welcome to {poolName(welcomePool)}.</h3>
            <p className="pool-welcome-desc">{poolDescription(welcomePool)}</p>
            <p className="pool-welcome-copy">Your profile isn&apos;t created here yet. Click below to complete onboarding in this pool.</p>
            <div className="pool-welcome-actions">
              <button type="button" className="pool-welcome-later" onClick={() => setWelcomePool(null)}>
                Later
              </button>
              <button
                type="button"
                className="pool-welcome-cta"
                onClick={() => {
                  const targetPool = welcomePool
                  setWelcomePool(null)
                  router.push(onboardingEntryForPool(targetPool, true))
                }}
              >
                Complete Onboarding
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
