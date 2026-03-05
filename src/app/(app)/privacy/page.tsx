'use client'

import AppTopBack from '@/components/AppTopBack'
import { useSFX } from '@/lib/sfx'

export default function PrivacyPage() {
  const sfx = useSFX()

  return (
    <main style={{ padding: 'calc(88px + env(safe-area-inset-top)) 20px 32px', maxWidth: 760, margin: '0 auto' }}>
      <AppTopBack label="Back to settings" onClick={() => sfx.legalNavigate()} />
      <h1 style={{ marginTop: 20, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ opacity: 0.8, marginBottom: 20 }}>
        Connexa collects only the data needed for onboarding, discovery, and messaging.
      </p>

      <section style={{ display: 'grid', gap: 12 }}>
        <p>Signal fields you provide are used for orbit ranking and discover visibility.</p>
        <p>Safety actions like reports, blocks, and mutes are stored to enforce your preferences and moderation workflows.</p>
        <p>You can request account deletion from Settings. Deletion removes personal signal and related account data.</p>
      </section>
    </main>
  )
}
