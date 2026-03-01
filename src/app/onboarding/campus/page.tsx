import { Suspense } from 'react'
import CampusClient from './CampusClient'

export default function OnboardingCampusPage() {
  return (
    <Suspense fallback={null}>
      <CampusClient />
    </Suspense>
  )
}
