export {}

declare global {
  type HCaptchaRenderOptions = {
    sitekey: string
    theme?: 'light' | 'dark'
    size?: 'normal' | 'compact' | 'invisible'
    callback?: (token: string, ekey?: string) => void
    'error-callback'?: (error: string) => void
    'expired-callback'?: () => void
  }

  interface Window {
    hcaptcha?: {
      render(container: string | HTMLElement, options: HCaptchaRenderOptions): string | number
      reset(widgetId?: string | number): void
      remove?(widgetId?: string | number): void
    }
  }
}
