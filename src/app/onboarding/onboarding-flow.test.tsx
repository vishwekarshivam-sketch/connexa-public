import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { mockNextRouter, mockSupabaseClient, renderWithAppProviders } from '@/test/test-utils'
import CampusClient from './campus/CampusClient'
import OnboardingDetailsRedirect from './details/page'

const mockRouter = mockNextRouter()
const mockRedirect = vi.fn()
let mockSearchParams = new URLSearchParams()
let mockSupabase = mockSupabaseClient()

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockSearchParams,
  redirect: (path: string) => mockRedirect(path),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => mockSupabase,
}))

describe('onboarding route flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchParams = new URLSearchParams()
    mockSupabase = mockSupabaseClient()
  })

  afterEach(() => {
    cleanup()
  })

  it('redirects /onboarding/details to /onboarding/campus', () => {
    OnboardingDetailsRedirect()
    expect(mockRedirect).toHaveBeenCalledWith('/onboarding/campus')
  })

  it('blocks forward navigation when campus form is incomplete', async () => {
    renderWithAppProviders(<CampusClient />)

    await screen.findByText(/Plot your/i)
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    expect(await screen.findByText('Pick your year of study.')).toBeInTheDocument()
    expect(await screen.findByText('Select a department.')).toBeInTheDocument()
    expect(await screen.findByText('Choose your hostel from the map.')).toBeInTheDocument()
    expect(mockRouter.replace).not.toHaveBeenCalledWith(expect.stringContaining('/onboarding/'))
  })

  it('allows valid navigation and restores data after re-render', async () => {
    mockSupabase = mockSupabaseClient({
      profile: {
        year: '2nd Year',
        programme: 'BTech',
        department: 'EE',
        hostel: 'Hostel 8',
        primary_pool: 'A',
        looking_for: 'dating',
      },
    })

    const view = renderWithAppProviders(<CampusClient />)
    await screen.findByText(/Plot your/i)

    expect(screen.getByText('Hostel 8')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '1st Year' }))
    fireEvent.click(screen.getByRole('button', { name: 'CS & Eng.' }))
    fireEvent.click(screen.getByRole('button', { name: /Select Hostel 17/i }))
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith(expect.stringContaining('/onboarding/'))
    })

    view.unmount()
    renderWithAppProviders(<CampusClient />)
    await screen.findByText(/Plot your/i)
    expect(screen.getByText('Hostel 8')).toBeInTheDocument()
  })
})
