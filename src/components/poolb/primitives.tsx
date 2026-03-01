import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './poolb-primitives.module.css'
import type { PoolBAccent } from './constants'

type GlassSize = 'sm' | 'md' | 'lg'

export function PoolBGlassPanel({
  children,
  className,
  size = 'md',
}: {
  children: ReactNode
  className?: string
  size?: GlassSize
}) {
  return (
    <section
      className={clsx(
        styles.glassPanel,
        size === 'sm' && styles.glassPadSm,
        size === 'md' && styles.glassPadMd,
        size === 'lg' && styles.glassPadLg,
        className,
      )}
    >
      {children}
    </section>
  )
}

export function PoolBSectionHeader({
  title,
  meta,
  className,
}: {
  title: string
  meta?: string
  className?: string
}) {
  return (
    <header className={clsx(styles.sectionHead, className)}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {meta ? <p className={styles.sectionMeta}>{meta}</p> : null}
    </header>
  )
}

export function PoolBAccentChip({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: PoolBAccent
  className?: string
}) {
  return <span className={clsx(styles.chip, styles[tone], className)}>{children}</span>
}

export function PoolBPillButton({
  children,
  type = 'button',
  ghost = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  ghost?: boolean
}) {
  return (
    <button type={type} className={clsx(styles.pillButton, ghost && styles.ghost, className)} {...props}>
      {children}
    </button>
  )
}

export function PoolBPresenceDot({
  state,
  className,
}: {
  state: 'focused' | 'online' | 'offline'
  className?: string
}) {
  return <span className={clsx(styles.presenceDot, styles[state], className)} aria-hidden="true" />
}

export function PoolBRoleAvatar({
  role,
  name,
  photoUrl,
  presence,
  className,
}: {
  role: 'anchor' | 'scout' | 'timekeeper' | 'floater'
  name: string
  photoUrl?: string | null
  presence?: 'focused' | 'online' | 'offline'
  className?: string
}) {
  const fallback = (name || '?').trim().slice(0, 1).toUpperCase()

  return (
    <span className={clsx(styles.roleAvatar, styles[role], className)} aria-label={`${name} (${role})`}>
      {photoUrl ? <img src={photoUrl} alt="" className={styles.avatarImage} /> : fallback}
      {presence ? <PoolBPresenceDot className={styles.avatarPresence} state={presence} /> : null}
    </span>
  )
}
