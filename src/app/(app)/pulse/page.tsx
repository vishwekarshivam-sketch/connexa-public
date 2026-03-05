'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { OpenArrowIcon, AvatarOrbIcon } from '@/components/icons'
import { PoolBGlassPanel, PoolBSectionHeader } from '@/components/poolb'
import { useSFX } from '@/lib/sfx'
import styles from './pulse-inbox.module.css'

type IncomingLike = {
  from_user: string
  to_user: string
  pool: 'A' | 'B' | null
  created_at: string
}

type PulseItem = {
  fromUser: string
  senderName: string
  senderPhoto: string
  department: string
  year: string
  pool: 'A' | 'B' | null
  createdAt: string
}

type SenderProfile = {
  id: string
  name: string | null
  photos: string[] | null
  department: string | null
  year: string | null
}

type Pool = 'A' | 'B'

const POOL_KEY = 'connexa_active_pool'
const PULSE_EMPTY_HEADLINE = 'No transmissions received yet.'
const PULSE_EMPTY_BODY = 'Your signal is live. The field takes time to respond.'

export default function PulsePage() {
  const supabase = createClient()
  const router = useRouter()
  const sfx = useSFX()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<PulseItem[]>([])
  const [activePool, setActivePool] = useState<Pool>('A')
  const lastPulseCountRef = useRef(0)

  useEffect(() => {
    async function loadPulse() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        router.replace('/login')
        return
      }

      const { data: likes } = await supabase
        .from('likes')
        .select('from_user,to_user,pool,created_at')
        .eq('to_user', user.id)
        .order('created_at', { ascending: false })

      const incomingLikes = (likes || []) as IncomingLike[]
      if (incomingLikes.length === 0) {
        setItems([])
        setLoading(false)
        return
      }

      const senderIds = [...new Set(incomingLikes.map((item) => item.from_user))]
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id,name,photos,department,year')
        .in('id', senderIds)

      const typedProfiles = (profiles || []) as SenderProfile[]
      const profileMap = new Map(typedProfiles.map((p) => [p.id, p]))

      const nextItems: PulseItem[] = incomingLikes.map((like) => {
        const sender = profileMap.get(like.from_user)
        return {
          fromUser: like.from_user,
          senderName: sender?.name || 'Unknown Signal',
          senderPhoto: typeof sender?.photos?.[0] === 'string' ? sender.photos[0] : '',
          department: sender?.department || 'IIT Bombay',
          year: sender?.year || '',
          pool: like.pool,
          createdAt: like.created_at,
        }
      })

      setItems(nextItems)
      setLoading(false)
    }

    loadPulse()
  }, [router, supabase])

  useEffect(() => {
    const saved = window.localStorage.getItem(POOL_KEY)
    if (saved === 'A' || saved === 'B') {
      setActivePool(saved)
    }

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<Pool>).detail
      if (next === 'A' || next === 'B') {
        setActivePool(next)
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  const filteredItems = useMemo(
    () => items.filter((item) => item.pool === activePool),
    [activePool, items],
  )

  const title = useMemo(() => {
    if (loading) return 'Syncing incoming signals...'
    return `${filteredItems.length} incoming pulse${filteredItems.length === 1 ? '' : 's'}`
  }, [filteredItems.length, loading])

  useEffect(() => {
    if (loading) return
    if (filteredItems.length > 0 && filteredItems.length !== lastPulseCountRef.current) {
      sfx.pulseInboxPresence()
    }
    lastPulseCountRef.current = filteredItems.length
  }, [filteredItems.length, loading, sfx])

  return (
    <div className={styles.scope}>
      <AppTopDiscoverCta onClick={() => sfx.pulseDetailOpen()} />

      <div className={styles.header}>
        <PoolBGlassPanel size="md" className={styles.headerPanel}>
          <p className={styles.eyebrow}>PULSE • LIKES</p>
          <PoolBSectionHeader title="Incoming Pulse" meta={title} />
        </PoolBGlassPanel>
      </div>

      <div className={styles.list}>
        {loading ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.loadingBody}>Reading the field...</p>
          </PoolBGlassPanel>
        ) : filteredItems.length === 0 ? (
          <PoolBGlassPanel className={styles.emptyBox}>
            <p className={styles.emptyEyebrow}>Likes you received</p>
            <h2 className={styles.emptyTitle}>{PULSE_EMPTY_HEADLINE}</h2>
            <p className={styles.emptyBody}>{PULSE_EMPTY_BODY}</p>
            <Link href={activePool === 'B' ? '/discover-b' : '/discover'} className={styles.cta} onClick={() => sfx.pulseDetailOpen()}>
              Return to the Field <OpenArrowIcon size={14} active tone="dark" />
            </Link>
          </PoolBGlassPanel>
        ) : (
          filteredItems.map((item) => (
            <article key={`${item.fromUser}-${item.createdAt}`} className={styles.card}>
              <div className={styles.avatar}>
                {item.senderPhoto ? (
                  <img src={item.senderPhoto} alt={`${item.senderName} avatar`} className={styles.avatarImg} />
                ) : (
                  <span>{item.senderName[0]?.toUpperCase() || <AvatarOrbIcon size={14} />}</span>
                )}
              </div>

              <div className={styles.meta}>
                <div className={styles.rowTop}>
                  <p className={styles.name}>{item.senderName}</p>
                  <p className={styles.time}>
                    {new Date(item.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>

                <div className={styles.chips}>
                  <span className={`${styles.chip} ${item.pool === 'A' ? styles.chipPoolA : styles.chipPoolB}`}>
                    {item.pool === 'A' ? 'Pool A' : item.pool === 'B' ? 'Pool B' : 'Pool'}
                  </span>
                  <span className={`${styles.chip} ${styles.chipPulse}`}>Incoming pulse</span>
                </div>

                <p className={styles.context}>
                  {item.department}
                  {item.year ? ` · ${item.year}` : ''}
                </p>
              </div>

              <Link href={`/profile/${item.fromUser}`} className={styles.openBtn} onClick={() => sfx.pulseDetailOpen()}>
                Open
              </Link>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
