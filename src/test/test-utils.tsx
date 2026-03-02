import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { vi } from 'vitest'

type QueryResult<T> = Promise<{ data: T; error: null } | { data: null; error: { message: string } }>

type ChainBuilder = {
  select: (...args: unknown[]) => ChainBuilder
  eq: (...args: unknown[]) => ChainBuilder
  in: (...args: unknown[]) => ChainBuilder
  or: (...args: unknown[]) => ChainBuilder
  order: (...args: unknown[]) => ChainBuilder
  limit: (...args: unknown[]) => ChainBuilder
  maybeSingle: () => QueryResult<any>
  single: () => QueryResult<any>
  upsert: (...args: unknown[]) => QueryResult<any>
  insert: (...args: unknown[]) => QueryResult<any>
}

export type SupabaseMockOptions = {
  user?: { id: string; email?: string } | null
  profile?: Record<string, unknown> | null
  profileBirthdate?: { dob?: string | null } | null
  upsertError?: string | null
}

export function mockSupabaseClient(options: SupabaseMockOptions = {}) {
  const user = options.user ?? { id: 'test-user', email: 'test@iitb.ac.in' }
  const profile = options.profile ?? null
  const profileBirthdate = options.profileBirthdate ?? null

  const chain = (): ChainBuilder => {
    const next: ChainBuilder = {
      select: () => next,
      eq: () => next,
      in: () => next,
      or: () => next,
      order: () => next,
      limit: () => next,
      maybeSingle: async () => ({ data: null, error: null }),
      single: async () => ({ data: null, error: null }),
      upsert: async () =>
        options.upsertError
          ? { data: null, error: { message: options.upsertError } }
          : { data: {}, error: null },
      insert: async () => ({ data: {}, error: null }),
    }
    return next
  }

  const profilesChain = chain()
  profilesChain.maybeSingle = async () => ({ data: profile, error: null })

  const birthdateChain = chain()
  birthdateChain.maybeSingle = async () => ({ data: profileBirthdate, error: null })

  const client = {
    auth: {
      getUser: vi.fn(async () => ({ data: { user }, error: null })),
    },
    rpc: vi.fn(async () => ({ data: null, error: null })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
    from: vi.fn((table: string) => {
      if (table === 'profiles') return profilesChain
      if (table === 'profile_birthdates') return birthdateChain
      return chain()
    }),
  }

  return client
}

export function mockNextRouter() {
  return {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(async () => undefined),
  }
}

export function renderWithAppProviders(element: ReactElement) {
  return render(element)
}
