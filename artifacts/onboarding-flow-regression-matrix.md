# Onboarding Flow Regression Matrix

Run this checklist after routing/state changes.

## Core Flows
- [ ] New user, Pool A: `/onboarding/pool` -> photos -> campus -> curriculars -> prompts -> `/discover`
- [ ] New user, Pool B: `/onboarding/pool` -> photos -> campus -> corridor prompts -> subjects -> cadence -> `/discover-b`

## Stale Local Storage Guard
- [ ] Existing profile `primary_pool=A`, local `connexa_active_pool=B`: campus continue still routes to A flow (`/onboarding/curriculars`)
- [ ] Existing profile `primary_pool=B`, local `connexa_active_pool=A`: campus continue still routes to B flow (`/onboarding/corridor/prompts`)

## Secondary Onboarding Guard
- [ ] Primary A user opens `.../onboarding/corridor/prompts?ctx=secondary&pool=B`: completes B onboarding without changing `primary_pool`
- [ ] Primary B user opens `.../onboarding/curriculars?ctx=secondary&pool=A`: completes A onboarding without changing `primary_pool`

## Direct URL Guard
- [ ] Hit each onboarding step URL out-of-order and confirm middleware redirects to first incomplete required step
- [ ] Hit common onboarding URLs with `ctx=secondary` and confirm redirect to the correct pool-specific secondary entry

## UX Sanity
- [ ] Corridor prompts/subjects/cadence mount at top of page (no bottom-jump after campus continue)
- [ ] Corridor prompts can proceed when third answer is typed in draft and not manually saved yet
