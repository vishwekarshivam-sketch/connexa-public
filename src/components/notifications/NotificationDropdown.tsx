'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import styles from './notification-dropdown.module.css'
import type { NotificationFeedItemDto, NotificationFeedResponse } from '@/lib/notifications/types'

type NotificationDropdownProps = {
  id: string
  onUnreadCountChange?: (count: number) => void
  onItemNavigate?: () => void
  onFooterNavigate?: () => void
  onRetry?: () => void
}

export default function NotificationDropdown({ id, onUnreadCountChange, onItemNavigate, onFooterNavigate, onRetry }: NotificationDropdownProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<NotificationFeedItemDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let mounted = true

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch('/api/notifications?limit=8&state=all', { cache: 'no-store' })
        const body = await res.json().catch(() => null) as NotificationFeedResponse | { message?: string } | null

        if (!res.ok || !body || !('items' in body)) {
          throw new Error((body as { message?: string } | null)?.message || 'Could not load notifications.')
        }

        if (!mounted) return
        setItems(body.items)
        setUnreadCount(body.unreadCount)
        onUnreadCountChange?.(body.unreadCount)
      } catch (fetchError) {
        if (!mounted) return
        setError(fetchError instanceof Error ? fetchError.message : 'Could not load notifications.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void load()
    return () => { mounted = false }
  }, [onUnreadCountChange])

  async function markRead(item: NotificationFeedItemDto) {
    if (item.state === 'unread') {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: [item.id] }),
      })

      if (res.ok) {
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, state: 'read' } : entry)))
        setUnreadCount((prev) => {
          const next = Math.max(0, prev - 1)
          onUnreadCountChange?.(next)
          return next
        })
      }
    }

    onItemNavigate?.()
    router.push(item.ctaHref || '/matches')
  }

  return (
    <section id={id} className={styles.panel} role="dialog" aria-label="Notifications">
      <header className={styles.head}>
        <h3 className={styles.title}>Notifications</h3>
        <span className={styles.badge}>{unreadCount} unread</span>
      </header>

      {loading ? (
        <p className={styles.statusCopy}>Loading signal feed…</p>
      ) : null}

      {!loading && error ? (
        <div className={styles.errorCard}>
          <p className={styles.statusCopy}>{error}</p>
          <button type="button" className={styles.retryButton} onClick={() => {
            onRetry?.()
            window.location.reload()
          }}>
            Retry
          </button>
        </div>
      ) : null}

      {!loading && !error && items.length ? (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={`${styles.item} ${item.state === 'unread' ? styles.itemUnread : ''}`}>
              <button type="button" className={styles.itemButton} onClick={() => void markRead(item)}>
                <div className={styles.itemTop}>
                  <p className={styles.itemTitle}>{item.title}</p>
                  {item.state === 'unread' ? <span className={styles.unreadDot} aria-hidden="true" /> : null}
                </div>
                <p className={styles.itemBody}>{item.body}</p>
                <p className={styles.itemMeta}>{item.metaLabel}</p>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <p className={styles.empty}>No fresh pulses right now. We will light this feed when activity lands.</p>
      ) : null}

      <footer className={styles.footer}>
        <Link href="/matches" className={styles.footerLink} onClick={onFooterNavigate}>
          View Orbits
        </Link>
      </footer>
    </section>
  )
}
