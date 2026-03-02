const DEVICE_TOKEN_KEY = 'connexa_notification_device_token'

export function supportsBrowserPush() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function ensureBrowserPushToken(userId: string) {
  if (!supportsBrowserPush()) {
    throw new Error('Browser notifications are not supported on this device.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted.')
  }

  const existing = window.localStorage.getItem(DEVICE_TOKEN_KEY)
  if (existing) {
    return existing
  }

  const token = `adapter:web:${userId}:${crypto.randomUUID()}`
  window.localStorage.setItem(DEVICE_TOKEN_KEY, token)
  return token
}

export function getStoredBrowserPushToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(DEVICE_TOKEN_KEY)
}

export function clearStoredBrowserPushToken() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(DEVICE_TOKEN_KEY)
}
