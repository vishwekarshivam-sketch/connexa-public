'use client'

import { useEffect, useState } from 'react'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { OpenArrowIcon, SupportBeaconIcon, TermsLedgerIcon } from '@/components/icons'
import { PoolBAccentChip, PoolBGlassPanel, PoolBSectionHeader } from '@/components/poolb'
import { useSFX } from '@/lib/sfx'
import styles from './contact.module.css'

const SUPPORT_EMAIL = 'connexa.support@iitb.ac.in'
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=Connexa%20Support`
const REPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=Connexa%20Report%20or%20Account%20Issue`
const POOL_KEY = 'connexa_active_pool'

const ISSUE_GUIDE = [
  'Your LDAP or institute email',
  'A one-line issue summary',
  'What screen or flow you were in',
  'A screenshot if the bug is visual',
]

export default function ContactPage() {
  const [activePool, setActivePool] = useState<'A' | 'B'>('A')
  const sfx = useSFX()

  useEffect(() => {
    const saved = window.localStorage.getItem(POOL_KEY)
    if (saved === 'A' || saved === 'B') {
      setActivePool(saved)
    }

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<'A' | 'B'>).detail
      if (next === 'A' || next === 'B') {
        setActivePool(next)
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [])

  return (
    <div className={styles.page}>
      <AppTopDiscoverCta onClick={() => sfx.contactNavigate()} />

      <main className={styles.content}>
        <header className={styles.header}>
          <PoolBGlassPanel size="md" className={styles.headerPanel}>
            <p className={styles.eyebrow}>Support • Contact</p>
            <PoolBSectionHeader title="Contact Us" meta="Connexa support channel · IIT Bombay" />
            <p className={styles.intro}>
              Need help with Connexa, reports, account access, or a broken flow. Use the support
              channel below and include enough context so we can trace the issue fast.
            </p>
          </PoolBGlassPanel>
        </header>

        <section className={styles.stack} aria-label="Support options">
          <PoolBGlassPanel className={styles.card}>
            <div className={styles.cardTop}>
              <div className={styles.iconOrb}>
                <SupportBeaconIcon
                  size={18}
                  active
                  className={activePool === 'B' ? styles.supportGlyphPoolB : undefined}
                />
              </div>
              <div className={styles.cardCopy}>
                <p className={styles.cardEyebrow}>Primary Channel</p>
                <h2 className={styles.cardTitle}>Support mailbox</h2>
              </div>
              <PoolBAccentChip tone={activePool === 'B' ? 'sage' : 'gold'}>Human reply</PoolBAccentChip>
            </div>

            <a href={SUPPORT_MAILTO} className={styles.emailLink} onClick={() => sfx.contactAction()}>
              <span>{SUPPORT_EMAIL}</span>
              <OpenArrowIcon size={14} active />
            </a>

            <p className={styles.body}>
              Best for app issues, login trouble, broken interactions, missing data, or general
              help requests.
            </p>
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <div className={styles.cardTop}>
              <div className={`${styles.iconOrb} ${styles.iconOrbRose}`}>
                <TermsLedgerIcon size={18} active />
              </div>
              <div className={styles.cardCopy}>
                <p className={styles.cardEyebrow}>Reports & Trust</p>
                <h2 className={styles.cardTitle}>Account or safety issue</h2>
              </div>
              <PoolBAccentChip tone="rose">Priority</PoolBAccentChip>
            </div>

            <p className={styles.body}>
              If the issue involves reports, moderation, impersonation, harassment, or account risk,
              flag it clearly in the subject line so it is triaged correctly.
            </p>

            <a href={REPORT_MAILTO} className={styles.secondaryCta} onClick={() => sfx.contactAction()}>
              Report account issue
              <OpenArrowIcon size={14} active />
            </a>
          </PoolBGlassPanel>

          <PoolBGlassPanel className={styles.card}>
            <p className={styles.cardEyebrow}>What to Include</p>
            <h2 className={styles.cardTitle}>Send enough signal</h2>
            <p className={styles.body}>
              Short, concrete reports get resolved faster. Include the essentials below in your mail.
            </p>

            <div className={styles.checklist}>
              {ISSUE_GUIDE.map((item) => (
                <div key={item} className={styles.checkRow}>
                  <span className={styles.checkDot} aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </PoolBGlassPanel>
        </section>
      </main>
    </div>
  )
}
