'use client'

import Link from 'next/link'
import styles from './notification-dropdown.module.css'

export type NotificationItem = {
  id: string
  title: string
  meta: string
  href?: string
}

type NotificationDropdownProps = {
  id: string
  items?: NotificationItem[]
}

const DEFAULT_ITEMS: NotificationItem[] = [
  {
    id: 'notif-pool',
    title: 'Pool checkpoint is ready',
    meta: 'Pool B · just now',
    href: '/pool-b',
  },
  {
    id: 'notif-chat',
    title: 'New chat activity in your orbit',
    meta: 'Chat · 4 min ago',
    href: '/chat',
  },
]

export default function NotificationDropdown({ id, items = DEFAULT_ITEMS }: NotificationDropdownProps) {
  const unreadCount = items.length
  return (
    <section id={id} className={styles.panel} role="dialog" aria-label="Notifications">
      <header className={styles.head}>
        <h3 className={styles.title}>Notifications</h3>
        <span className={styles.badge}>{unreadCount} new</span>
      </header>

      {items.length ? (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item}>
              {item.href ? (
                <Link href={item.href} className={styles.itemLink}>
                  <p className={styles.itemTitle}>{item.title}</p>
                  <p className={styles.itemMeta}>{item.meta}</p>
                </Link>
              ) : (
                <>
                  <p className={styles.itemTitle}>{item.title}</p>
                  <p className={styles.itemMeta}>{item.meta}</p>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No new notifications right now. We will light this up when activity lands.</p>
      )}

      <footer className={styles.footer}>
        <Link href="/pulse" className={styles.footerLink}>
          View Pulse Inbox
        </Link>
      </footer>
    </section>
  )
}
