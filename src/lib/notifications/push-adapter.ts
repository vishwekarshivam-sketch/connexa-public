import type { PushAdapterResult } from '@/lib/notifications/types'

export async function sendPushNotification(_input: {
  token: string
  title: string
  body: string
  payload?: Record<string, unknown> | null
}): Promise<PushAdapterResult> {
  return {
    ok: true,
    code: 'ADAPTER_STUB',
    retryable: false,
    providerMessageId: crypto.randomUUID(),
  }
}
