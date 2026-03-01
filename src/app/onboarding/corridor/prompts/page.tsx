import { Suspense } from 'react'
import CorridorPromptsClient from './PromptsClient'

export default function CorridorPromptsPage() {
  return (
    <Suspense fallback={null}>
      <CorridorPromptsClient />
    </Suspense>
  )
}
