export async function sendNotificationEmail(_input: {
  to: string
  subject: string
  body: string
}): Promise<{ ok: boolean; code: string; retryable: boolean }> {
  return {
    ok: true,
    code: 'SMTP_STUB',
    retryable: false,
  }
}
