import { verify } from 'hcaptcha'

export type CaptchaVerification = {
  configured: boolean
  success: boolean
  errorCodes: string[]
}

export function getRequestIp(request: Request): string | undefined {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim()
    if (first) return first
  }

  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp

  return undefined
}

export async function verifyCaptchaToken(token: string, remoteIp?: string): Promise<CaptchaVerification> {
  const secret = process.env.HCAPTCHA_SECRET_KEY
  const siteKey = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY

  if (!secret) {
    return {
      configured: false,
      success: false,
      errorCodes: ['missing-input-secret'],
    }
  }

  try {
    const result = await verify(secret, token, remoteIp, siteKey || undefined)
    return {
      configured: true,
      success: result.success === true,
      errorCodes: result['error-codes'] ?? [],
    }
  } catch (error) {
    console.error('hCaptcha verification failed:', error)
    return {
      configured: true,
      success: false,
      errorCodes: ['verification-error'],
    }
  }
}
