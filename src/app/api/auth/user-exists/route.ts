import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Email format validation — three layers must stay in sync:
//   1. API (here): FRESHER_EMAIL_REGEX guards this route before any RPC call.
//   2. DB trigger: enforce_iitb_email() on auth.users INSERT/UPDATE.
//      Pattern: ^25b[0-9]{4}@iitb\.ac\.in$  (migration 20260220170500)
//   3. RPCs (auth_user_exists, auth_user_status): do NOT re-validate format —
//      they are called only after this route has already validated the email.
const FRESHER_EMAIL_REGEX = /^25b[0-9]{4}@iitb\.ac\.in$/

type AccountStatus = {
  exists: boolean
  emailConfirmed: boolean | null
}

async function checkViaRpcStatus(
  supabaseUrl: string,
  supabaseKey: string,
  normalizedEmail: string,
): Promise<AccountStatus | null> {
  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await client.rpc('auth_user_status', { email_to_check: normalizedEmail })

  if (!error) {
    const row = Array.isArray(data) ? data[0] : data
    const exists = row?.user_exists
    const emailConfirmed = row?.email_confirmed

    if (typeof exists === 'boolean' && typeof emailConfirmed === 'boolean') {
      return { exists, emailConfirmed }
    }
  }

  if (error) {
    console.error('RPC auth_user_status failed:', error)
  }

  return null
}

async function checkViaRpcExists(
  supabaseUrl: string,
  supabaseKey: string,
  normalizedEmail: string,
): Promise<boolean | null> {
  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await client.rpc('auth_user_exists', { email_to_check: normalizedEmail })

  if (!error && typeof data === 'boolean') {
    return data
  }

  if (error) {
    console.error('RPC auth_user_exists failed:', error)
  }

  return null
}

async function checkViaAdminUsers(
  supabaseUrl: string,
  serviceRoleKey: string,
  normalizedEmail: string,
): Promise<AccountStatus | null> {
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const perPage = 200
  const maxPages = 50
  let page = 1

  for (let i = 0; i < maxPages; i += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage })

    if (error) {
      console.error('Admin listUsers fallback failed:', error)
      return null
    }

    const users = data?.users ?? []
    const found = users.find((user) => String(user.email ?? '').toLowerCase() === normalizedEmail)
    if (found) {
      const emailConfirmedAt = (found as { email_confirmed_at?: string | null }).email_confirmed_at
      return {
        exists: true,
        emailConfirmed: Boolean(emailConfirmedAt),
      }
    }

    if (users.length === 0) {
      return { exists: false, emailConfirmed: false }
    }

    const nextPage = data?.nextPage
    if (!nextPage || nextPage === page) {
      return { exists: false, emailConfirmed: false }
    }

    page = nextPage
  }

  return null
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string }
    const normalizedEmail = String(body?.email ?? '').trim().toLowerCase()

    if (!FRESHER_EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json({ code: 'INVALID_EMAIL', message: 'Invalid email format.' }, { status: 400 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || (!anonKey && !serviceRoleKey)) {
      return NextResponse.json({ code: 'SERVICE_UNAVAILABLE', message: 'Account lookup unavailable.' }, { status: 503 })
    }

    if (serviceRoleKey) {
      const rpcStatusByService = await checkViaRpcStatus(supabaseUrl, serviceRoleKey, normalizedEmail)
      if (rpcStatusByService !== null) {
        return NextResponse.json({ ...rpcStatusByService, otpAlreadySent: false }, { status: 200 })
      }

      const adminStatus = await checkViaAdminUsers(supabaseUrl, serviceRoleKey, normalizedEmail)
      if (adminStatus !== null) {
        return NextResponse.json({ ...adminStatus, otpAlreadySent: false }, { status: 200 })
      }
    }

    if (anonKey) {
      const rpcStatusByAnon = await checkViaRpcStatus(supabaseUrl, anonKey, normalizedEmail)
      if (rpcStatusByAnon !== null) {
        return NextResponse.json({ ...rpcStatusByAnon, otpAlreadySent: false }, { status: 200 })
      }

      const rpcExistsByAnon = await checkViaRpcExists(supabaseUrl, anonKey, normalizedEmail)
      if (rpcExistsByAnon !== null) {
        return NextResponse.json({ exists: rpcExistsByAnon, emailConfirmed: null, otpAlreadySent: false }, { status: 200 })
      }
    }

    return NextResponse.json({ code: 'LOOKUP_FAILED', message: 'Could not determine account status.' }, { status: 503 })
  } catch (err) {
    console.error('Unhandled error in user-exists API:', err)
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unexpected server error.' }, { status: 500 })
  }
}
