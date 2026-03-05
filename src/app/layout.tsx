import type { Metadata } from "next";
import React from "react";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { NightModeProvider } from '@/components/night-mode-provider'
import { SFXProvider } from '@/lib/sfx'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Connexa",
  description: "IITB Dating App",
  manifest: "/manifest.json",
  appleWebApp: { 
    capable: true, 
    title: "Connexa",
    statusBarStyle: "default"
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Fonts used in your UI */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=DM+Serif+Display:ital@0;1&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400;1,600&family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <SFXProvider>
          <NightModeProvider />
          <div className="global-starfield" aria-hidden="true" />
          {children}
          <Analytics />
        </SFXProvider>
      </body>
    </html>
  );
}
