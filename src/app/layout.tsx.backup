import type { Metadata } from "next";
import React from "react";
import "./globals.css";
import { NightModeProvider } from '@/components/night-mode-provider'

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
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet" />
      </head>
      <body>
        <NightModeProvider />
        {children}
      </body>
    </html>
  );
}
