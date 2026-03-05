import { log } from '@/lib/logger'

export async function invokeSupabaseEdgeFunction<TInput, TOutput>(
  functionName: string,
  input: TInput,
): Promise<TOutput> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }

  const response = await fetch(`${supabaseUrl.replace(/\/$/, '')}/functions/v1/${functionName}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  const text = await response.text()

  if (!response.ok) {
    log.warn('edge_function_invoke_failed', {
      functionName,
      status: response.status,
      body: text.slice(0, 500),
    })
    throw new Error(`Edge function ${functionName} failed: ${response.status}`)
  }

  return JSON.parse(text) as TOutput
}
