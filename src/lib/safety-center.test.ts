import { describe, expect, it } from 'vitest'
import { buildMutedConversations, deriveModerationStatus } from './safety-center'

describe('safety-center helpers', () => {
  it('deriveModerationStatus returns Clear when reports are zero', () => {
    expect(deriveModerationStatus(0)).toBe('Clear')
  })

  it('deriveModerationStatus returns Monitoring when reports exist', () => {
    expect(deriveModerationStatus(1)).toBe('Monitoring')
    expect(deriveModerationStatus(7)).toBe('Monitoring')
  })

  it('buildMutedConversations maps muted match to other profile name and pool', () => {
    const rows = buildMutedConversations(
      'user-a',
      [{ id: 'm1', user1: 'user-a', user2: 'user-b', pool: 'B' }],
      [{ id: 'user-b', name: 'Riya' }],
    )

    expect(rows).toEqual([{ matchId: 'm1', name: 'Riya', pool: 'B' }])
  })

  it('buildMutedConversations falls back to default name', () => {
    const rows = buildMutedConversations(
      'user-a',
      [{ id: 'm2', user1: 'user-c', user2: 'user-a', pool: 'A' }],
      [],
    )

    expect(rows).toEqual([{ matchId: 'm2', name: 'Muted match', pool: 'A' }])
  })
})
