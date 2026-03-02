#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const cwd = process.cwd()
const envLocalPath = path.join(cwd, '.env.local')
const envExamplePath = path.join(cwd, '.env.example')
const supabaseEnvExamplePath = path.join(cwd, 'supabase', '.env.example')
const migrationPath = path.join(cwd, 'supabase', 'migrations', '20260302100000_create_notifications_foundation.sql')

const requiredAppEnv = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'APP_BASE_URL',
  'NOTIFICATION_DISPATCH_SECRET',
]

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {}
  return Object.fromEntries(
    fs.readFileSync(filePath, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const index = line.indexOf('=')
        return [line.slice(0, index), line.slice(index + 1)]
      }),
  )
}

const envLocal = parseEnvFile(envLocalPath)
const missingAppEnv = requiredAppEnv.filter((key) => !(process.env[key] || envLocal[key]))

const checks = [
  { label: 'Notification migration file', ok: fs.existsSync(migrationPath), hint: migrationPath },
  { label: '.env.example', ok: fs.existsSync(envExamplePath), hint: envExamplePath },
  { label: 'supabase/.env.example', ok: fs.existsSync(supabaseEnvExamplePath), hint: supabaseEnvExamplePath },
  { label: 'App env vars', ok: missingAppEnv.length === 0, hint: missingAppEnv.length ? `Missing: ${missingAppEnv.join(', ')}` : 'All required vars present' },
]

console.log('\nNotifications preflight\n')
for (const check of checks) {
  console.log(`${check.ok ? '[ok]' : '[missing]'} ${check.label} - ${check.hint}`)
}

console.log('\nNext commands')
console.log('1. supabase db push   # remote')
console.log('2. npm run dev')
console.log('3. curl -X POST http://127.0.0.1:3000/api/internal/notifications/dispatch -H "Authorization: Bearer $NOTIFICATION_DISPATCH_SECRET"')
console.log('4. inspect scripts/notifications-verification.sql')
console.log('')
