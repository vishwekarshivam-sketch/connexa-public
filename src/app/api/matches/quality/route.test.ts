import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      async json() { return body },
    }),
  },
}))

const mockRequireChatContext = vi.fn()
const mockRequireChatMatchParticipant = vi.fn()
const mockScoreConversationQuality = vi.fn()

vi.mock('@/lib/chat/server', () => ({
  requireChatContext: (...args: Parameters<typeof mockRequireChatContext>) => mockRequireChatContext(...args),
  requireChatMatchParticipant: (...args: Parameters<typeof mockRequireChatMatchParticipant>) =>
    mockRequireChatMatchParticipant(...args),
}))

vi.mock('@/lib/ai/services/conversation-quality', () => ({
  scoreConversationQuality: (...args: Parameters<typeof mockScoreConversationQuality>) => mockScoreConversationQuality(...args),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/matches/quality', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/matches/quality', () => {
  const mockRevealMaybeSingle = vi.fn()
  const mockMessagesLimit = vi.fn()
  const mockUpdateEq = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()

    const adminClient = {
      from: vi.fn((table: string) => {
        if (table === 'matches') {
          return {
            select: () => ({
              eq: () => ({ maybeSingle: mockRevealMaybeSingle }),
            }),
            update: () => ({
              eq: () => ({ eq: mockUpdateEq }),
            }),
          }
        }

        if (table === 'messages') {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  limit: mockMessagesLimit,
                }),
              }),
            }),
          }
        }

        return {}
      }),
    }

    mockRequireChatContext.mockResolvedValue({
      error: null,
      context: {
        userId: 'user-1',
        admin: adminClient,
      },
    })

    mockRequireChatMatchParticipant.mockResolvedValue({
      error: null,
      matchId: '11111111-1111-1111-1111-111111111111',
      match: { id: '11111111-1111-1111-1111-111111111111' },
    })

    mockRevealMaybeSingle.mockResolvedValue({ data: { route_reveal_state: 'locked' }, error: null })
    mockMessagesLimit.mockResolvedValue({
      data: Array.from({ length: 10 }, (_, i) => ({
        sender_id: i % 2 === 0 ? 'user-1' : 'user-2',
        content: `m-${i}`,
      })),
      error: null,
    })
    mockScoreConversationQuality.mockResolvedValue({
      score: 0.88,
      unlockEligible: true,
      reason: 'healthy_reciprocity',
      meta: {
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        latencyMs: 42,
        executionMode: 'direct',
      },
    })
    mockUpdateEq.mockResolvedValue({ error: null })
  })

  it('returns 401 when unauthorized', async () => {
    mockRequireChatContext.mockResolvedValueOnce({ error: 'Unauthorized', context: null })
    const res = await POST(makeRequest({ matchId: '11111111-1111-1111-1111-111111111111' }))
    expect(res.status).toBe(401)
  })

  it('returns locked when not enough messages', async () => {
    mockMessagesLimit.mockResolvedValueOnce({
      data: [{ sender_id: 'user-1', content: 'hi' }],
      error: null,
    })

    const res = await POST(makeRequest({ matchId: '11111111-1111-1111-1111-111111111111' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.routeRevealState).toBe('locked')
    expect(body.reason).toBe('insufficient_message_history')
    expect(mockScoreConversationQuality).not.toHaveBeenCalled()
  })

  it('unlocks route when score passes threshold', async () => {
    const res = await POST(makeRequest({ matchId: '11111111-1111-1111-1111-111111111111' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.routeRevealState).toBe('unlocked')
    expect(body.score).toBe(0.88)
    expect(mockUpdateEq).toHaveBeenCalled()
  })
})
