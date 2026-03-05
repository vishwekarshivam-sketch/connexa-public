'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon, SearchClearIcon, SearchIcon } from '@/components/icons'
import styles from './discover-search-sheet.module.css'

type DiscoverSearchSheetProps = {
  open: boolean
  eyebrow: string
  title: string
  placeholder: string
  query: string
  status: string
  emptyTitle: string
  emptyBody: string
  accent?: 'gold' | 'sage'
  onQueryChange: (value: string) => void
  onClose: () => void
  children: ReactNode
}

export default function DiscoverSearchSheet({
  open,
  eyebrow,
  title,
  placeholder,
  query,
  status,
  emptyTitle,
  emptyBody,
  accent = 'gold',
  onQueryChange,
  onClose,
  children,
}: DiscoverSearchSheetProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40)
    const previousOverflow = document.body.style.overflow
    document.body.classList.add('discover-search-open')
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.clearTimeout(focusTimer)
      document.body.classList.remove('discover-search-open')
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-accent={accent}
      onClick={onClose}
    >
      <section className={styles.sheet} onClick={(event) => event.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h2 className={styles.title}>{title}</h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close search">
            <CloseIcon size={14} active />
          </button>
        </div>

        <label className={styles.searchField}>
          <SearchIcon size={16} active />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={placeholder}
            className={styles.input}
            autoComplete="off"
            spellCheck={false}
          />
          {query.trim() ? (
            <button
              type="button"
              className={styles.clearBtn}
              aria-label="Clear search"
              onClick={() => {
                onQueryChange('')
                inputRef.current?.focus()
              }}
            >
              <SearchClearIcon size={14} active />
            </button>
          ) : null}
        </label>

        <p className={styles.status}>{status}</p>

        <div className={styles.results}>{query.trim() ? children : null}</div>

        {!query.trim() ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>Start with a name, hostel, interest, or department.</p>
            <p className={styles.emptyBody}>The field responds best when you search with intent.</p>
          </div>
        ) : null}

        {query.trim() ? (
          <div className={styles.emptyState} data-hidden="true">
            <p className={styles.emptyTitle}>{emptyTitle}</p>
            <p className={styles.emptyBody}>{emptyBody}</p>
          </div>
        ) : null}
      </section>
    </div>
  )
}
