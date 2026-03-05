import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { renderWithAppProviders } from '@/test/test-utils'
import ChatInboxPage from './page'

let mockSearchParams = new URLSearchParams()
let matchesData: Array<Record<string, unknown>> | null = []
let matchesShouldFail = false

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } }, error: null })),
    },
    rpc: vi.fn(async () => ({ data: null, error: null })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
    from: vi.fn((table: string) => {
      if (table === 'matches') {
        return {
          select: () => ({
            or: async () => {
              if (matchesShouldFail) throw new Error('matches offline')
              return { data: matchesData, error: null }
            },
          }),
        }
      }

      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
          order: () => ({
            limit: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
          neq: () => ({
            is: async () => ({ count: 0, error: null }),
          }),
        }),
      }
    }),
  }),
}))

vi.mock('@/components/AppTopDiscoverCta', () => ({
  default: () => <div data-testid="app-top-discover-cta" />,
}))

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

describe('chat inbox states', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.setItem('connexa_active_pool', 'A')
    mockSearchParams = new URLSearchParams()
    matchesData = []
    matchesShouldFail = false
  })

  afterEach(() => {
    cleanup()
  })

  it('shows the empty state when there are no matches yet', async () => {
    renderWithAppProviders(<ChatInboxPage />)

    expect(await screen.findByText('Your first transmission is waiting.')).toBeInTheDocument()
    expect(
      screen.getByText("Your first orbit hasn't landed yet. Friday night, the field responds."),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Go to Orbits/i })).toBeInTheDocument()
  })

  it('shows the error state and supports retry', async () => {
    matchesShouldFail = true
    renderWithAppProviders(<ChatInboxPage />)

    expect(await screen.findByText('Could not load transmissions')).toBeInTheDocument()
    expect(screen.getByText('matches offline')).toBeInTheDocument()

    matchesShouldFail = false
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }))

    expect(await screen.findByText('Your first transmission is waiting.')).toBeInTheDocument()
  })
})
