'use client'

import type { ReactNode } from 'react'
import { SFXProvider } from './SFXProvider'

export default function SFXLayout({ children }: { children: ReactNode }) {
  return <SFXProvider>{children}</SFXProvider>
}
