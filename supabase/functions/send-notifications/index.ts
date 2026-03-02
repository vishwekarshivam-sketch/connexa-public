// @ts-nocheck
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

serve(async () => {
  const appBaseUrl = Deno.env.get('APP_BASE_URL')
  const secret = Deno.env.get('NOTIFICATION_DISPATCH_SECRET')

  if (!appBaseUrl || !secret) {
    return new Response(JSON.stringify({ error: 'Missing APP_BASE_URL or NOTIFICATION_DISPATCH_SECRET' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const response = await fetch(`${appBaseUrl.replace(/\/$/, '')}/api/internal/notifications/dispatch`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
  })

  const text = await response.text()
  return new Response(text, {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  })
})
