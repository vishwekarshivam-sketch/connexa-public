import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { renderWithAppProviders } from '@/test/test-utils'
import PromptsPage from './page'

const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  prefetch: vi.fn(async () => undefined),
}

let mockSearchParams = new URLSearchParams()
let authShouldFail = false
let profileData: Record<string, unknown> | null = {
  name: 'Shivam',
  photos: [],
  prompt_responses: [],
}

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockSearchParams,
}))

vi.mock('@/lib/sfx', () => ({
  useSFX: () => ({
    onboardingPromptsContinue: vi.fn(),
    onboardingPromptsSheetOpen: vi.fn(),
    onboardingPromptsSheetClose: vi.fn(),
    onboardingPromptsFirstType: vi.fn(),
  }),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: vi.fn(async () => {
        if (authShouldFail) throw new Error('auth offline')
        return { data: { user: { id: 'user-1' } }, error: null }
      }),
    },
    from: vi.fn((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: profileData, error: null }),
            }),
            maybeSingle: async () => ({ data: profileData, error: null }),
          }),
          upsert: async () => ({ data: {}, error: null }),
        }
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }
    }),
  }),
}))

describe('onboarding prompts states', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchParams = new URLSearchParams()
    authShouldFail = false
    profileData = { name: 'Shivam', photos: [], prompt_responses: [] }
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it('shows direct validation guidance when continuing with too few prompts', async () => {
    renderWithAppProviders(<PromptsPage />)

    await screen.findByText(/Answer your/i)
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    expect(
      await screen.findByText('Answer at least 3 prompts before continuing.'),
    ).toBeInTheDocument()
  })

  it('shows recoverable load error copy when prompt bootstrap fails', async () => {
    authShouldFail = true
    renderWithAppProviders(<PromptsPage />)

    expect(await screen.findByText('Could not load prompts')).toBeInTheDocument()
    expect(screen.getByText('auth offline')).toBeInTheDocument()
  })
})
