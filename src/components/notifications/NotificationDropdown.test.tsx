import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithAppProviders } from '@/test/test-utils'
import NotificationDropdown from './NotificationDropdown'

const push = vi.fn()
const fetchMock = vi.fn()

vi.stubGlobal('fetch', fetchMock)

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))

describe('notification dropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('loads unread notifications and routes after mark-read', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 'notif-1',
              kind: 'match_drop',
              title: 'Weekend match',
              body: 'Your Pool A drop is ready.',
              ctaHref: '/matches',
              state: 'unread',
              createdAt: new Date().toISOString(),
              sentAt: null,
              metaLabel: 'Pool A · Match Drop',
            },
          ],
          unreadCount: 1,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [],
          unreadCount: 0,
        }),
      })

    const onUnreadCountChange = vi.fn()
    renderWithAppProviders(<NotificationDropdown id="notif-panel" onUnreadCountChange={onUnreadCountChange} />)

    expect(await screen.findByText('Weekend match')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Weekend match/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith('/api/notifications', expect.objectContaining({
        method: 'PATCH',
      }))
    })
    expect(push).toHaveBeenCalledWith('/matches')
    expect(onUnreadCountChange).toHaveBeenCalledWith(0)
  })

  it('renders the empty state when feed is empty', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ items: [], unreadCount: 0 }),
    })

    renderWithAppProviders(<NotificationDropdown id="notif-panel" />)
    expect(await screen.findByText(/No new notifications right now/i)).toBeInTheDocument()
  })
})
