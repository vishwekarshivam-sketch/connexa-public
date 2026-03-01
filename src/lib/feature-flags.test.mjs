import test from 'node:test'
import assert from 'node:assert/strict'
import { isPoolBV2EnabledForUser, isTruthyEnv } from './feature-flags.ts'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function setEnv(overrides = {}) {
  delete process.env.NEXT_PUBLIC_POOL_B_V2_ENABLED
  delete process.env.POOL_B_V2_ROLLOUT_PERCENT
  delete process.env.POOL_B_V2_ALLOWLIST
  for (const [k, v] of Object.entries(overrides)) {
    process.env[k] = v
  }
}

// Replicate the private rolloutBucket function so we can find known-bucket users.
function rolloutBucket(userId) {
  let hash = 5381
  for (let i = 0; i < userId.length; i += 1) {
    hash = ((hash << 5) + hash) + userId.charCodeAt(i)
  }
  return Math.abs(hash) % 100
}

// Find the first two user IDs whose buckets sit on either side of a threshold.
function findUsersAroundThreshold(threshold) {
  let below = null
  let above = null
  for (let i = 0; i < 10000; i++) {
    const uid = `synthetic-user-${i}`
    const bucket = rolloutBucket(uid)
    if (!below && bucket < threshold) below = uid
    if (!above && bucket >= threshold) above = uid
    if (below && above) break
  }
  return { below, above }
}

// ─── isTruthyEnv ─────────────────────────────────────────────────────────────

test('isTruthyEnv: recognises truthy values', () => {
  assert.equal(isTruthyEnv('1'), true)
  assert.equal(isTruthyEnv('true'), true)
  assert.equal(isTruthyEnv('TRUE'), true)
  assert.equal(isTruthyEnv('yes'), true)
  assert.equal(isTruthyEnv('on'), true)
  assert.equal(isTruthyEnv('  1  '), true)
})

test('isTruthyEnv: rejects falsy values', () => {
  assert.equal(isTruthyEnv('0'), false)
  assert.equal(isTruthyEnv('false'), false)
  assert.equal(isTruthyEnv('no'), false)
  assert.equal(isTruthyEnv('off'), false)
  assert.equal(isTruthyEnv(''), false)
  assert.equal(isTruthyEnv(undefined), false)
  assert.equal(isTruthyEnv('random'), false)
})

// ─── Global flag gate ─────────────────────────────────────────────────────────

test('global off: isPoolBV2EnabledForUser returns false for any user', () => {
  setEnv({ NEXT_PUBLIC_POOL_B_V2_ENABLED: '0' })
  assert.equal(isPoolBV2EnabledForUser('user-1'), false)
  assert.equal(isPoolBV2EnabledForUser('user-2'), false)
})

test('global off: overrides allowlist — no one gets through', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '0',
    POOL_B_V2_ALLOWLIST: 'user-special',
    POOL_B_V2_ROLLOUT_PERCENT: '100',
  })
  assert.equal(isPoolBV2EnabledForUser('user-special'), false)
})

// ─── Null / missing userId ────────────────────────────────────────────────────

test('null userId: returns false even when globally enabled', () => {
  setEnv({ NEXT_PUBLIC_POOL_B_V2_ENABLED: '1' })
  assert.equal(isPoolBV2EnabledForUser(null), false)
  assert.equal(isPoolBV2EnabledForUser(undefined), false)
  assert.equal(isPoolBV2EnabledForUser(''), false)
})

// ─── Rollout boundaries ───────────────────────────────────────────────────────

test('rollout 0%: no user passes through', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '0',
  })
  for (let i = 0; i < 50; i++) {
    assert.equal(isPoolBV2EnabledForUser(`user-${i}`), false, `user-${i} should be blocked at 0%`)
  }
})

test('rollout 100%: every user passes through', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '100',
  })
  for (let i = 0; i < 50; i++) {
    assert.equal(isPoolBV2EnabledForUser(`user-${i}`), true, `user-${i} should be enabled at 100%`)
  }
})

// ─── Determinism ─────────────────────────────────────────────────────────────

test('rolloutBucket is deterministic: same userId produces same result', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '50',
  })
  const testUsers = ['user-abc', 'user-xyz', 'user-0', 'synthetic-user-42']
  for (const uid of testUsers) {
    const first = isPoolBV2EnabledForUser(uid)
    const second = isPoolBV2EnabledForUser(uid)
    assert.equal(first, second, `rollout result for ${uid} must be stable across calls`)
  }
})

// ─── Intermediate rollout splits correctly ────────────────────────────────────

test('rollout 50%: users on correct side of bucket threshold', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '50',
  })

  const { below, above } = findUsersAroundThreshold(50)
  assert.ok(below, 'could not find a user with bucket < 50')
  assert.ok(above, 'could not find a user with bucket >= 50')

  assert.equal(isPoolBV2EnabledForUser(below), true,
    `${below} (bucket ${rolloutBucket(below)}) should be enabled at 50%`)
  assert.equal(isPoolBV2EnabledForUser(above), false,
    `${above} (bucket ${rolloutBucket(above)}) should be disabled at 50%`)
})

test('rollout threshold is exclusive — boundary user exactly at threshold is disabled', () => {
  const threshold = 30
  const { above } = findUsersAroundThreshold(threshold)
  assert.ok(above, 'could not find a user with bucket >= threshold')

  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: String(threshold),
  })
  assert.equal(isPoolBV2EnabledForUser(above), false,
    `user at bucket ${rolloutBucket(above)} should be disabled at rollout ${threshold}%`)
})

// ─── Allowlist takes priority ─────────────────────────────────────────────────

test('allowlist: listed user is enabled even at 0% rollout', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '0',
    POOL_B_V2_ALLOWLIST: 'special-user-uuid',
  })
  assert.equal(isPoolBV2EnabledForUser('special-user-uuid'), true)
})

test('allowlist: non-listed user is still subject to rollout at 0%', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '0',
    POOL_B_V2_ALLOWLIST: 'special-user-uuid',
  })
  assert.equal(isPoolBV2EnabledForUser('other-user'), false)
})

test('allowlist: multiple comma-separated entries all pass', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '0',
    POOL_B_V2_ALLOWLIST: 'user-a,user-b, user-c ',
  })
  assert.equal(isPoolBV2EnabledForUser('user-a'), true)
  assert.equal(isPoolBV2EnabledForUser('user-b'), true)
  assert.equal(isPoolBV2EnabledForUser('user-c'), true)
  assert.equal(isPoolBV2EnabledForUser('user-d'), false)
})

// ─── Backward compatibility (no rollout configured) ──────────────────────────

test('backward compat: no rollout + no allowlist → everyone enabled', () => {
  setEnv({ NEXT_PUBLIC_POOL_B_V2_ENABLED: '1' })
  assert.equal(isPoolBV2EnabledForUser('any-user'), true)
  assert.equal(isPoolBV2EnabledForUser('another-user'), true)
})

test('backward compat: no rollout + allowlist set → only listed user enabled', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ALLOWLIST: 'pilot-user',
  })
  assert.equal(isPoolBV2EnabledForUser('pilot-user'), true)
  assert.equal(isPoolBV2EnabledForUser('other-user'), false)
})

// ─── Lockout prevention ───────────────────────────────────────────────────────

test('lockout prevention: allowlisted admin always gets in, even at 0% rollout', () => {
  const adminId = 'admin-uuid-cannot-be-locked-out'
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '0',
    POOL_B_V2_ALLOWLIST: adminId,
  })
  // Try 100 times to confirm this is not flaky
  for (let i = 0; i < 100; i++) {
    assert.equal(isPoolBV2EnabledForUser(adminId), true,
      `admin must always be enabled regardless of rollout`)
  }
})

test('lockout prevention: global off prevents even allowlisted admin — expected behaviour', () => {
  // When the global flag is off, the feature is fully killed.
  // This is intentional: global off is an emergency kill switch, not a rollout knob.
  const adminId = 'admin-uuid'
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '0',
    POOL_B_V2_ALLOWLIST: adminId,
    POOL_B_V2_ROLLOUT_PERCENT: '100',
  })
  assert.equal(isPoolBV2EnabledForUser(adminId), false,
    'global kill switch must override allowlist')
})

// ─── Out-of-range rollout values ─────────────────────────────────────────────

test('rollout > 100 is clamped to 100 — all users pass through', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '999',
  })
  for (let i = 0; i < 20; i++) {
    assert.equal(isPoolBV2EnabledForUser(`user-${i}`), true)
  }
})

test('rollout < 0 is clamped to 0 — no users pass through', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: '-50',
  })
  for (let i = 0; i < 20; i++) {
    assert.equal(isPoolBV2EnabledForUser(`user-${i}`), false)
  }
})

test('non-numeric rollout value is treated as null (backward compat path)', () => {
  setEnv({
    NEXT_PUBLIC_POOL_B_V2_ENABLED: '1',
    POOL_B_V2_ROLLOUT_PERCENT: 'not-a-number',
  })
  // parseRolloutPercent returns null for non-numeric → backward compat
  // no allowlist → everyone enabled
  assert.equal(isPoolBV2EnabledForUser('any-user'), true)
})
