'use client'

import AppTopBack from '@/components/AppTopBack'
import { useSFX } from '@/lib/sfx'

export default function TermsPage() {
  const sfx = useSFX()

  return (
    <main style={{ padding: 'calc(88px + env(safe-area-inset-top)) 20px 32px', maxWidth: 760, margin: '0 auto' }}>
      <AppTopBack label="Back to settings" onClick={() => sfx.legalNavigate()} />
      <h1 style={{ marginTop: 20, marginBottom: 8 }}>Terms</h1>
      <p style={{ opacity: 0.8, marginBottom: 20 }}>
        By using Connexa, you agree to follow campus and platform safety rules.
      </p>

      <section style={{ display: 'grid', gap: 12 }}>
        <p>Do not post abusive, threatening, or illegal content.</p>
        <p>Impersonation, harassment, and evasion of moderation actions are prohibited.</p>
        <p>Connexa may limit or suspend access for policy violations.</p>
      </section>
    </main>
  )
}
