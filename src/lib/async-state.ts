export type AsyncPhase = 'loading' | 'success' | 'empty' | 'error'

export type AsyncViewState<T> = {
  phase: AsyncPhase
  data?: T
  error?: string
}

export function asLoading<T>(data?: T): AsyncViewState<T> {
  return { phase: 'loading', data }
}

export function asSuccess<T>(data: T): AsyncViewState<T> {
  return { phase: 'success', data }
}

export function asEmpty<T>(data?: T): AsyncViewState<T> {
  return { phase: 'empty', data }
}

export function asError<T>(error: string, data?: T): AsyncViewState<T> {
  return { phase: 'error', error, data }
}
