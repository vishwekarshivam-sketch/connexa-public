'use client'

import AppTopBack from '@/components/AppTopBack'
import { useSFX } from '@/lib/sfx'

export default function FaqPage() {
  const sfx = useSFX()

  return (
    <main style={{ padding: 'calc(88px + env(safe-area-inset-top)) 20px 32px', maxWidth: 760, margin: '0 auto' }}>
      <AppTopBack label="Back to settings" onClick={() => sfx.legalNavigate()} />
      <h1 style={{ marginTop: 20, marginBottom: 8 }}>FAQs</h1>
      <p style={{ opacity: 0.8, marginBottom: 20 }}>
        Common answers about orbiting, discover, and safety controls.
      </p>

      <section style={{ display: 'grid', gap: 14 }}>
        <article>
          <h2 style={{ marginBottom: 6 }}>How do I appear in Discover?</h2>
          <p>Enable &ldquo;Appear in discover&rdquo; in Settings. If disabled, your signal is hidden from new discovery.</p>
        </article>
        <article>
          <h2 style={{ marginBottom: 6 }}>What does AI guided mode do?</h2>
          <p>It tunes ranking using recent activity patterns. You can switch back to manual mode at any time.</p>
        </article>
        <article>
          <h2 style={{ marginBottom: 6 }}>How do report and block work?</h2>
          <p>Report creates a moderation record. Block removes that signal from your discover flow immediately.</p>
        </article>
      </section>
    </main>
  )
}
