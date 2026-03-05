import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isEligibleForCrossPoolDiscover,
  nextRouteForProfile,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withLegacyCompletion,
} from './pool-onboarding.ts'

test('resolvePoolForWrite keeps profile primary over stale local pool', () => {
  const resolved = resolvePoolForWrite({
    primary_pool: 'A',
    looking_for: 'dating',
    explicit_pool: 'B',
    local_pool: 'B',
  })
  assert.equal(resolved, 'A')
})

test('nextRouteForProfile routes common-complete primary A users into A flow only', () => {
  const state = {
    common: { photos: true, campus: true, complete: true },
    A: { curriculars: false, prompts: false, complete: false },
    B: { prompts: true, subjects: true, cadence: true, complete: true },
  }

  const next = nextRouteForProfile({
    primary_pool: 'A',
    looking_for: 'dating',
    onboarding_completed: false,
    pool_onboarding: state,
  })

  assert.equal(next, '/onboarding/curriculars')
})

test('nextRouteForProfile handles partial pool steps deterministically', () => {
  const aCurricularsPending = nextRouteForProfile({
    primary_pool: 'A',
    looking_for: 'dating',
    onboarding_completed: false,
    pool_onboarding: {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: false, prompts: false, complete: false },
      B: { prompts: false, subjects: false, cadence: false, complete: false },
    },
  })
  assert.equal(aCurricularsPending, '/onboarding/curriculars')

  const aPromptsPending = nextRouteForProfile({
    primary_pool: 'A',
    looking_for: 'dating',
    onboarding_completed: false,
    pool_onboarding: {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: true, prompts: false, complete: false },
      B: { prompts: false, subjects: false, cadence: false, complete: false },
    },
  })
  assert.equal(aPromptsPending, '/onboarding/prompts')

  const bPromptsPending = nextRouteForProfile({
    primary_pool: 'B',
    looking_for: 'study_partner',
    onboarding_completed: false,
    pool_onboarding: {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: false, prompts: false, complete: false },
      B: { prompts: false, subjects: false, cadence: false, complete: false },
    },
  })
  assert.equal(bPromptsPending, '/onboarding/corridor/prompts')

  const bSubjectsPending = nextRouteForProfile({
    primary_pool: 'B',
    looking_for: 'study_partner',
    onboarding_completed: false,
    pool_onboarding: {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: false, prompts: false, complete: false },
      B: { prompts: true, subjects: false, cadence: false, complete: false },
    },
  })
  assert.equal(bSubjectsPending, '/onboarding/corridor/subjects')

  const bCadencePending = nextRouteForProfile({
    primary_pool: 'B',
    looking_for: 'study_partner',
    onboarding_completed: false,
    pool_onboarding: {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: false, prompts: false, complete: false },
      B: { prompts: true, subjects: true, cadence: false, complete: false },
    },
  })
  assert.equal(bCadencePending, '/onboarding/corridor/cadence')
})

test('secondary pool completion does not imply primary switch', () => {
  const primaryPool = resolvePoolForWrite({
    primary_pool: 'A',
    looking_for: 'dating',
    explicit_pool: 'B',
    local_pool: 'B',
  })
  assert.equal(primaryPool, 'A')

  const state = withLegacyCompletion(
    {
      common: { photos: true, campus: true, complete: true },
      A: { curriculars: true, prompts: true, complete: true },
      B: { prompts: true, subjects: true, cadence: true, complete: true },
    },
    true,
    'dating',
  )
  assert.equal(state.A.complete, true)
  assert.equal(state.B.complete, true)
})

test('parseOnboardingQueryContext only enables valid secondary context', () => {
  assert.deepEqual(parseOnboardingQueryContext({ ctx: 'secondary', pool: 'B' }), { isSecondary: true, pool: 'B' })
  assert.deepEqual(parseOnboardingQueryContext({ ctx: 'secondary', pool: 'b' }), { isSecondary: true, pool: 'B' })
  assert.deepEqual(parseOnboardingQueryContext({ ctx: 'secondary', pool: null }), { isSecondary: true, pool: null })
  assert.deepEqual(parseOnboardingQueryContext({ ctx: 'primary', pool: 'A' }), { isSecondary: false, pool: null })
})

test('cross-pool discover visibility requires both pool tracks complete', () => {
  const full = {
    common: { photos: true, campus: true, complete: true },
    A: { curriculars: true, prompts: true, complete: true },
    B: { prompts: true, subjects: true, cadence: true, complete: true },
  }
  const onlyA = {
    common: { photos: true, campus: true, complete: true },
    A: { curriculars: true, prompts: true, complete: true },
    B: { prompts: false, subjects: false, cadence: false, complete: false },
  }
  const onlyB = {
    common: { photos: true, campus: true, complete: true },
    A: { curriculars: false, prompts: false, complete: false },
    B: { prompts: true, subjects: true, cadence: true, complete: true },
  }

  assert.equal(isEligibleForCrossPoolDiscover(full, false, 'dating'), true)
  assert.equal(isEligibleForCrossPoolDiscover(onlyA, false, 'dating'), false)
  assert.equal(isEligibleForCrossPoolDiscover(onlyB, false, 'study_partner'), false)
})
