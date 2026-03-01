'use client'

import AppTopBack from '@/components/AppTopBack'

export default function ContactPage() {
  return (
    <div
      className="min-h-screen pb-24 px-4 pt-16"
      style={{
        background:
          'radial-gradient(circle at 10% 2%, rgba(247,185,132,0.26), transparent 24%), radial-gradient(circle at 92% 0%, rgba(123,28,28,0.16), transparent 30%), var(--warm-white)',
      }}
    >
      <AppTopBack />

      <section className="glass-ticket glass-ticket-head p-4 rounded-2xl">
        <h1 className="font-display-premium text-5xl leading-none m-0" style={{ color: '#2f1515' }}>
          Contact Us
        </h1>
        <p className="text-sm mt-2 mb-0" style={{ color: '#755151' }}>
          Need help with Connexa, reports, or account issues.
        </p>
      </section>

      <section className="glass-ticket p-4 rounded-2xl mt-3">
        <p className="text-xs uppercase tracking-[0.16em] m-0 mb-2" style={{ color: '#7a5656' }}>
          Support
        </p>
        <a
          href="mailto:connexa.support@iitb.ac.in?subject=Connexa%20Support"
          className="no-underline text-sm font-semibold"
          style={{ color: '#7a2a22' }}
        >
          connexa.support@iitb.ac.in
        </a>
        <p className="text-xs mt-3 mb-0" style={{ color: '#6f4d4d' }}>
          Include your LDAP and a short issue summary for faster help.
        </p>
      </section>
    </div>
  )
}

