export function getRequestHost(request: Request): string | null {
  const forwardedHost = request.headers.get('x-forwarded-host')?.trim()
  if (forwardedHost) return forwardedHost

  const host = request.headers.get('host')?.trim()
  if (host) return host

  try {
    return new URL(request.url).host
  } catch {
    return null
  }
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin')?.trim()
  if (!origin) return true

  const host = getRequestHost(request)
  if (!host) return false

  try {
    const originUrl = new URL(origin)
    return originUrl.host === host
  } catch {
    return false
  }
}
