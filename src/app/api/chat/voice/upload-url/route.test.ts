import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      async json() { return body },
    }),
  },
}))

const mockAuthGetUser = vi.fn()
const mockMatchMaybeSingle = vi.fn()
const mockCreateSignedUploadUrl = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockAuthGetUser },
    from: vi.fn((table: string) => {
      if (table === 'matches') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: mockMatchMaybeSingle }),
          }),
        }
      }
      return {}
    }),
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    storage: {
      from: () => ({
        createSignedUploadUrl: mockCreateSignedUploadUrl,
      }),
    },
  }),
}))

import { POST } from './route'

describe('chat voice upload-url route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockMatchMaybeSingle.mockResolvedValue({ data: { id: 'match-1', user1: 'user-1', user2: 'user-2', pool: 'A', status: 'active' }, error: null })
    mockCreateSignedUploadUrl.mockResolvedValue({
      data: { signedUrl: 'https://upload.example', token: 'token-1' },
      error: null,
    })
  })

  it('creates a signed upload url for valid voice payloads', async () => {
    const res = await POST(new Request('http://localhost/api/chat/voice/upload-url', {
      method: 'POST',
      body: JSON.stringify({
        matchId: '11111111-1111-1111-1111-111111111111',
        mimeType: 'audio/webm',
        durationMs: 3000,
        bytes: 12000,
        waveform: Array.from({ length: 48 }, (_, index) => (index + 1) / 48),
      }),
      headers: { 'Content-Type': 'application/json' },
    }))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.storagePath).toContain('match/11111111-1111-1111-1111-111111111111/')
    expect(body.uploadToken).toBe('token-1')
  })
})
