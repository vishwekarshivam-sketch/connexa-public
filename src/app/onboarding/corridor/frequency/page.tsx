import { redirect } from 'next/navigation'

function stringifySearchValue(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && value.length > 0) return value[0] ?? null
  return null
}

export default async function LegacyCorridorFrequencyPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>
}) {
  const resolved = searchParams || {}
  const query = new URLSearchParams()
  const ctx = stringifySearchValue(resolved.ctx)
  const pool = stringifySearchValue(resolved.pool)

  if (ctx) query.set('ctx', ctx)
  if (pool) query.set('pool', pool)

  const suffix = query.toString()
  redirect(suffix ? `/onboarding/corridor/prompts?${suffix}` : '/onboarding/corridor/prompts')
}
