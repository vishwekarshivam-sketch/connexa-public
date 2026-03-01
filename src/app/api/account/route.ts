import { NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'

export async function DELETE() {
  const cid = newCorrelationId()

  try {
    // Authenticate via session cookie
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, reason: 'no_session' })
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = user.id
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

    if (!serviceRoleKey || !supabaseUrl) {
      log.error('account_delete_failed', new Error('service role key not configured'), { cid, userId })
      return NextResponse.json({ error: 'Internal error' }, { status: 500 })
    }

    // Use admin client to hard-delete the auth user.
    // Cascades from auth.users → profiles (deleted).
    // FK ON DELETE SET NULL handles: messages.sender_id, pool_session_participants.user_id.
    const admin = createServiceClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId)

    if (deleteError) {
      log.error('account_delete_failed', deleteError, { cid, userId })
      return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
    }

    log.security(SEC.ACCOUNT_DELETED, { cid, userId })
    return NextResponse.json({ deleted: true }, { status: 200 })
  } catch (err) {
    log.error('account_delete_unhandled', err, { cid })
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
