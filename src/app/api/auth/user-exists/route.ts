import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string }
    const normalizedEmail = String(body?.email ?? '').trim().toLowerCase()

    if (!/^25b[0-9]{4}@iitb\.ac\.in$/.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Invalid email format.' }, { status: 400 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl) {
      return NextResponse.json({ exists: null }, { status: 200 })
    }

    // Preferred path: call the dedicated RPC function.
    // This works even if the 'auth' schema is not exposed to PostgREST.
    if (serviceRoleKey || anonKey) {
      const client = createClient(supabaseUrl, (serviceRoleKey || anonKey)!, {
        auth: { persistSession: false, autoRefreshToken: false },
      })

      const { data, error } = await client.rpc('auth_user_exists', { email_to_check: normalizedEmail })

      if (!error && typeof data === 'boolean') {
        return NextResponse.json({ exists: data }, { status: 200 })
      }

      // If RPC is missing or fails, log error (optional) and return null to trigger frontend fallback.
      console.error('RPC auth_user_exists failed or missing:', error)
    }

    return NextResponse.json({ exists: null }, { status: 200 })
  } catch (err) {
    console.error('Unhandled error in user-exists API:', err)
    return NextResponse.json({ exists: null }, { status: 200 })
  }
}
