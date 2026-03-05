# Connexa 3D Avatar Onboarding TODO 01

## Brief Update (2026-03-04)
- Goal: add an optional real-time selfie flow at onboarding step 1 for users who want a Connexa 3D avatar.
- Product requirement: if the user opts in, Connexa should use the selfie as the baseline reference and generate the avatar by the time the user finishes onboarding step 5.
- Product rule: avatar creation is optional. Users who skip it must continue through onboarding normally with no penalty, no hidden lock, and no degraded profile access.
- Locked decisions:
  - avatar style: stylized semi-real 3D likeness
  - astronomy treatment: background-only cosmic layer, not face/body distortion
  - selfie retention: keep privately until final avatar is ready, then delete
  - regeneration: not included in v1 launch
  - launch surfaces: profile screens and chat
  - Connexa label: `Orbit Form`
- This document converts that feature into a concrete execution checklist for the current Next.js + Supabase app.
- Items marked `Inference` are implementation decisions needed because the full avatar engine and exact blueprint artifact are not yet in the repo.

## Context Snapshot
- Target persona: IIT Bombay fresher who wants self-expression without the cringe of a game-like avatar editor.
- Emotional need: feel seen and distinct while staying safe and in control during onboarding.
- Social anxiety level: medium. The feature must feel optional, premium, and low-pressure.
- Platform: iOS and Android first, with web-admin/tooling support.
- Success metric:
  - selfie opt-in rate is healthy without hurting onboarding completion
  - Orbit Form ready rate by onboarding end is high
  - generated avatars are reused on self-profile, other-profile, and chat surfaces
  - failure cases degrade cleanly to normal photo-based onboarding

## Connexa Product Framing
- Treat the avatar as an `Orbit Form`, a resolved celestial identity, not a cartoon skin.
- The selfie is a `signal lock`.
- Avatar generation is `orbit formation`.
- The completion state is `orbit ready`.
- Do not interrupt the main onboarding flow with long generation waits or celebratory noise.
- If generation fails, the user still enters Connexa normally and can retry later from profile settings.

## Blueprint Rules To Enforce
- The optional selfie prompt must feel like an enhancement, not a checkpoint.
- The feature must preserve the current Connexa voice:
  - poet voice for the opt-in and completion moment
  - engineer voice for quality requirements and device permissions
  - friend voice for failures and retries
- Motion must stay restrained:
  - ambient orbit formation only
  - no heavy particles
  - no fake loading theater longer than the actual job progress
- The generated avatar must become a reusable identity asset across profile and chat surfaces, not a one-screen gimmick.

## Current Repo Reality
- Current onboarding photo step lives in:
  - `src/app/onboarding/photos/page.tsx`
- Current common campus step lives in:
  - `src/app/onboarding/campus/CampusClient.tsx`
- Pool A completion currently happens in:
  - `src/app/onboarding/prompts/page.tsx`
- Pool B completion currently happens in:
  - `src/app/onboarding/corridor/cadence/page.tsx`
- Self-profile currently renders from:
  - `src/app/(app)/my-profile/page.tsx`
- Other-user profile currently renders from:
  - `src/app/(app)/profile/[id]/page.tsx`
- Profile photos are currently uploaded to the `avatars` bucket from onboarding and profile edit flows.

## Non-Negotiable System Rules
- Avatar opt-in must be explicit. No automatic selfie capture.
- Camera permission must be requested only after the user taps in.
- The onboarding route must never block on avatar generation if the job stalls or fails.
- The avatar pipeline must be versioned. All output must store a `generation version`.
- The source selfie must be separable from public avatar assets.
- The feature must support:
  - `not_requested`
  - `pending_capture`
  - `queued`
  - `processing`
  - `ready`
  - `failed`
  - `skipped`
- Self-profile and public profile must use one consistent priority order:
  - generated avatar if `ready`
  - normal profile photo if avatar not ready
  - initials fallback last

## Delivery Order
1. Product decision lock
2. Storage and schema
3. Onboarding UX and camera capture
4. Avatar job contract and queueing
5. Generation pipeline integration
6. Self-profile and public-profile rendering
7. Retry, moderation, and support tooling
8. Analytics, rollout, and QA

## Phase 0: Locked Product Decisions
- [x] Lock the user-facing product promise.
  - Canonical term: `Orbit Form`
  - Usage rule:
    - use `Orbit Form` in poet/friend voice surfaces
    - use `3D avatar` only in technical/admin contexts if needed
  - Outcome:
    - one canonical phrase is chosen for onboarding and completion moments

- [x] Lock the avatar style target.
  - Final decision:
    - `stylized semi-real 3D likeness`
  - Styling rule:
    - preserve face identity
    - keep astronomy elements in the background only
    - do not add cosmic materials, rings, or particles over the face itself in v1
  - Outcome:
    - engineering and design share one visual target

- [x] Lock whether the source selfie is retained, deleted, or time-limited after generation.
  - Final decision:
    - keep privately only until the final avatar is successfully ready
    - delete the stored source selfie after success
  - Failure rule:
    - keep private selfie only as long as needed for the current job/retry window
    - do not retain indefinitely in v1
  - Outcome:
    - privacy and storage behavior are defined

- [x] Lock whether users can regenerate later from profile settings.
  - Final decision:
    - no regeneration in v1
  - Outcome:
    - lifecycle is intentionally minimal for launch

- [x] Lock launch surfaces.
  - Final decision:
    - show Orbit Form on self-profile
    - show Orbit Form on public profile
    - show Orbit Form in chat surfaces
    - do not roll into discover or matches in v1
  - Outcome:
    - launch scope stays controlled

## Phase 1: Database And Storage Foundation
- [ ] Add avatar state fields to `profiles`.
  - Directory:
    - `supabase/migrations/`
  - Create:
    - new migration, for example `20260304xxxxxx_add_profile_avatar_pipeline_fields.sql`
  - Add fields:
    - `avatar_opt_in boolean not null default false`
    - `avatar_status text not null default 'not_requested'`
    - `avatar_generation_version text`
    - `avatar_job_id text`
    - `avatar_ready_at timestamptz`
    - `avatar_failed_at timestamptz`
    - `avatar_failure_reason text`
    - `avatar_public_url text`
    - `avatar_thumb_url text`
    - `avatar_glb_url text`
    - `avatar_metadata jsonb not null default '{}'::jsonb`
    - `avatar_source_selfie_url text`
    - `avatar_source_selfie_taken_at timestamptz`
  - Constraints:
    - `avatar_status in ('not_requested','pending_capture','queued','processing','ready','failed','skipped')`
  - Done when:
    - profile reads do not break
    - defaults preserve all existing onboarding flows

- [ ] Separate private selfie storage from public avatar assets.
  - Directory:
    - `supabase/migrations/`
  - Create or update storage buckets:
    - private bucket for raw selfies, for example `avatar-selfies`
    - public or signed-URL bucket for generated assets, for example `generated-avatars`
  - Do not keep using the current public `avatars` bucket for raw selfie input.
  - Add lifecycle rule:
    - private selfie object must be deleted automatically after avatar success
  - Done when:
    - private selfies are not public-readable
    - generated assets can be safely delivered to clients

- [ ] Add storage policies for the new buckets.
  - Private selfie bucket:
    - user can upload only to own folder
    - client cannot list all users
    - read path should be restricted to backend/service role where possible
  - Generated avatar bucket:
    - read rules match chosen delivery mode
    - write rules allow only backend pipeline output
  - Done when:
    - bucket access model matches privacy intent

- [ ] Add `avatar_jobs` table if jobs need separate tracking from `profiles`.
  - Recommendation: add a dedicated table if the job can retry, fail, or fan out to multiple outputs.
  - Suggested columns:
    - `id`
    - `user_id`
    - `status`
    - `input_selfie_url`
    - `payload jsonb`
    - `result jsonb`
    - `attempt_count`
    - `created_at`
    - `started_at`
    - `completed_at`
    - `failed_at`
  - Done when:
    - you can debug a broken generation without mutating the `profiles` row blindly

- [ ] Add a selfie cleanup path.
  - Directory:
    - `src/app/api/avatar/` or worker callback owner
  - Behavior:
    - on successful avatar completion, delete the private selfie object
    - clear or redact `avatar_source_selfie_url` from `profiles` after deletion
    - keep only minimal audit metadata needed for support
  - Done when:
    - v1 honors the delete-after-success product rule

## Phase 2: JSON Job Contract
- [ ] Finalize the avatar job payload.
  - Directory:
    - `docs/` or `src/lib/avatar/`
  - Create:
    - `src/lib/avatar/avatar-job.schema.ts`
    - `src/lib/avatar/avatar-job.example.json`
  - Your example payload is close, but it needs Connexa-specific additions:
    - style theme identifier
    - astronomy treatment settings
    - retry rules
    - output PNGs for profile UI in addition to GLB
  - Done when:
    - frontend, backend, and generation service all agree on one typed payload

- [ ] Extend the job contract for Connexa styling.
  - Add fields such as:
    - `style.theme = 'connexa_orbit_form_v1'`
    - `style.background_cosmic = true`
    - `style.background_nebula_backplate = true`
    - `style.profile_crop = 'bust'`
    - `style.zodiac_binding = true | false`
  - Do not add in v1:
    - face rings
    - floating stars across facial features
    - cosmic material overlays on skin or hair
  - Done when:
    - the generated avatar has a brandable Connexa background layer, not just generic 3D likeness

- [ ] Add job validation.
  - Directory:
    - `src/lib/avatar/`
  - Create/change:
    - shared parser or validation helpers using current repo patterns
  - Done when:
    - malformed payloads fail before queueing

## Phase 3: Onboarding UX And Camera Capture
- [ ] Insert an avatar choice moment into onboarding step 1.
  - Directory:
    - `src/app/onboarding/photos/page.tsx`
  - Add:
    - optional card above or before normal photo upload:
      - title like `Form your Orbit Form`
      - one-line explanation
      - `Take a realtime selfie`
      - `Skip for now`
  - Rule:
    - skip path must keep the current onboarding flow untouched
  - Done when:
    - new users can opt in or skip in one tap

- [ ] Build a real-time selfie capture flow.
  - Directory:
    - `src/app/onboarding/photos/`
    - `src/components/`
  - Create/change:
    - camera modal or full-screen capture component
  - Requirements:
    - front camera default on mobile
    - live framing guide
    - retake support
    - explicit confirm button
    - no auto-submit
  - Quality guidance:
    - keep copy direct and non-judgmental
    - show simple framing hints only
  - Done when:
    - user can capture a compliant selfie without leaving onboarding

- [ ] Run selfie quality gates before upload.
  - Required checks from your payload:
    - minimum image width
    - minimum face size
    - max yaw/pitch
    - no sunglasses
    - single dominant face
  - `Inference`:
    - do quick client-side heuristics if available
    - enforce final truth on backend
  - Done when:
    - bad captures are rejected early with retry guidance

- [ ] Upload the selfie to private storage and persist state.
  - Write:
    - `avatar_opt_in = true`
    - `avatar_status = 'pending_capture'` before capture
    - `avatar_status = 'queued'` after successful upload + queue submit
    - `avatar_source_selfie_url`
    - `avatar_source_selfie_taken_at`
  - Done when:
    - a page refresh does not lose the selfie flow state

- [ ] Add blueprint-consistent onboarding copy for this feature.
  - Suggested working copy:
    - title: `Form your Orbit Form`
    - helper: `Take one live selfie and Connexa will shape your Orbit Form by the time your orbit opens.`
    - quality hint: `Face the camera. Keep one clear face in frame.`
    - skip CTA: `Skip for now`
    - capture CTA: `Take selfie`
    - retake CTA: `Retake`
    - success whisper: `Signal locked. We’ll form the orbit while you continue.`
  - Done when:
    - the copy feels premium and calm rather than gamified

## Phase 4: Queueing And Orchestration
- [ ] Add a backend route to create avatar jobs.
  - Directory:
    - `src/app/api/avatar/`
  - Create:
    - `src/app/api/avatar/job/route.ts`
  - Responsibilities:
    - auth
    - profile ownership
    - selfie existence check
    - payload build from stored selfie + presets
    - queue submit
    - profile/job state updates
  - Done when:
    - the frontend does not directly know queue internals

- [ ] Add a status route for polling.
  - Directory:
    - `src/app/api/avatar/`
  - Create:
    - `src/app/api/avatar/status/route.ts`
  - Return:
    - `avatar_status`
    - `avatar_public_url`
    - `avatar_thumb_url`
    - `ready_at`
    - `failure_reason`
  - Done when:
    - onboarding finale and profile pages can observe progress cleanly

- [ ] Decide where the job runs.
  - Options:
    - external avatar service
    - separate worker service
    - Supabase edge function only if the real 3D work is delegated elsewhere
  - Recommendation:
    - keep heavy avatar generation out of the Next.js request lifecycle
  - Done when:
    - a clear queue worker owner exists

- [ ] Implement webhook or worker callback handling.
  - Directory:
    - `src/app/api/avatar/`
  - Create:
    - callback endpoint or internal admin route
  - Responsibilities:
    - validate service signature if external
    - mark `processing`, `ready`, or `failed`
    - store output URLs and metadata
  - Done when:
    - the system closes the loop without manual intervention

## Phase 5: Final Onboarding Handoff
- [ ] Trigger avatar generation early enough to finish by onboarding step 5.
  - Start the job immediately after selfie upload succeeds at step 1.
  - Do not wait until step 5 to begin generation.
  - Done when:
    - the pipeline has the full onboarding duration as processing budget

- [ ] Add final-step completion logic to check avatar readiness.
  - Pool A completion file:
    - `src/app/onboarding/prompts/page.tsx`
  - Pool B completion file:
    - `src/app/onboarding/corridor/cadence/page.tsx`
  - At completion:
    - if avatar `ready`, show final state with resolved Orbit Form
    - if avatar still `processing`, show graceful “orbit forming” state and continue
    - if avatar `failed`, continue onboarding with standard profile photo fallback
  - Done when:
    - both pools share the same avatar completion contract

- [ ] Add the Connexa finale states.
  - State 1:
    - `Your orbit is forming`
  - State 2:
    - `Your orbit is ready`
  - State 3:
    - fallback: `Your profile is live. Avatar formation can continue in the background.`
  - Motion:
    - soft ring resolve
    - no long blocking interstitial
  - Done when:
    - completion feels elevated without slowing users down

## Phase 6: Profile Rendering And Reuse
- [ ] Update self-profile to use generated avatar assets.
  - Directory:
    - `src/app/(app)/my-profile/page.tsx`
    - `src/lib/my-signal.ts`
  - Read priority:
    - `avatar_public_url` if ready
    - else `photos[0]`
    - else initials
  - Add:
    - small status affordance if avatar processing or failed
  - Done when:
    - users see the Orbit Form as their identity surface once available

- [ ] Update public profile to use generated avatar assets.
  - Directory:
    - `src/app/(app)/profile/[id]/page.tsx`
  - Read same priority order as self-profile.
  - Done when:
    - other users see the same resolved identity asset

- [ ] Add Orbit Form rendering to chat surfaces in v1.
  - Primary surfaces:
    - `src/app/(app)/chat/page.tsx`
    - `src/app/(app)/chat/[matchId]/page.tsx`
    - `src/lib/notifications/*` only if chat-related payloads reuse avatar URLs
  - Read priority:
    - `avatar_thumb_url` if ready
    - else `photos[0]`
    - else initials
  - Done when:
    - profile and chat share one identity system at launch

- [ ] Extend discover, matches, and notifications later if desired.
  - Secondary surfaces:
    - `src/app/(app)/discover/page.tsx`
    - `src/app/(app)/discover-b/page.tsx`
    - `src/app/(app)/matches/page.tsx`
    - `src/lib/notifications/*`
  - Recommendation:
    - leave these out of v1
  - Done when:
    - expansion happens intentionally rather than by asset leakage

## Phase 7: Settings, Retry, And Consent
- [ ] Add an avatar management section in settings or self-profile edit.
  - Features:
    - view current Orbit Form state
    - explain that retake/regeneration is not available in v1
    - optionally allow remove/hide later if product wants it
  - Done when:
    - users are not confused about missing regeneration in v1

- [ ] Add consent copy and privacy controls.
  - User must understand:
    - selfie is used only for avatar generation
    - whether the selfie is retained
    - whether avatar can be regenerated later
  - Done when:
    - legal/privacy review can sign off the flow

- [ ] Add failure recovery UX.
  - Examples:
    - bad selfie quality
    - generation timeout
    - service unavailable
  - Done when:
    - every failure path tells the user what they can do next

## Phase 8: Analytics And Rollout
- [ ] Track the funnel.
  - Events to add:
    - avatar_opt_in_viewed
    - avatar_opt_in_accepted
    - avatar_opt_in_skipped
    - avatar_selfie_capture_started
    - avatar_selfie_capture_succeeded
    - avatar_selfie_capture_failed_quality_gate
    - avatar_job_queued
    - avatar_job_ready_before_onboarding_end
    - avatar_job_ready_after_onboarding_end
    - avatar_job_failed
  - Done when:
    - you can measure opt-in, quality, and completion impact

- [ ] Roll out behind a feature flag.
  - Directory:
    - `src/lib/feature-flags.ts`
  - Create flag:
    - `avatar3d_onboarding_v1`
  - Done when:
    - the feature can be enabled gradually

- [ ] Decide the rollout cohort.
  - Recommendation:
    - internal team first
    - small freshers cohort next
    - wider release after quality and latency are acceptable
  - Done when:
    - launch risk is controlled

## Phase 9: QA And Acceptance
- [ ] Add test coverage for new onboarding state transitions.
  - Likely files:
    - `src/app/onboarding/onboarding-flow.test.tsx`
    - new API route tests under `src/app/api/avatar/*`
  - Verify:
    - opt-in and skip both work
    - state survives refresh
    - step 5 completion works for `ready`, `processing`, and `failed`
  - Done when:
    - onboarding does not regress

- [ ] Run mobile-device QA for camera capture.
  - Test:
    - Android Chrome
    - iPhone Safari
    - permission denied flow
    - front camera mirror behavior
    - low-light capture
  - Done when:
    - camera UX is predictable on real devices

- [ ] Run avatar pipeline QA.
  - Verify:
    - one face only
    - low-quality face rejection
    - sunglasses rejection
    - multiple-face rejection
    - slow job behavior
    - callback retry behavior
  - Done when:
    - pipeline behavior is deterministic under expected bad inputs

- [ ] Add a visual signoff checklist.
  - Verify:
    - onboarding entry card matches blueprint tone
    - capture UI feels Connexa, not generic camera shell
    - final step uses correct `orbit forming` and `orbit ready` behavior
    - self-profile, public-profile, and chat render the same Orbit Form consistently
  - Done when:
    - design and product both sign off

## Suggested File Creation/Change Map
- `supabase/migrations/*add_profile_avatar_pipeline_fields.sql`
- `supabase/migrations/*create_avatar_jobs.sql`
- `src/app/onboarding/photos/page.tsx`
- `src/app/onboarding/prompts/page.tsx`
- `src/app/onboarding/corridor/cadence/page.tsx`
- `src/app/(app)/my-profile/page.tsx`
- `src/app/(app)/profile/[id]/page.tsx`
- `src/app/(app)/chat/page.tsx`
- `src/app/(app)/chat/[matchId]/page.tsx`
- `src/app/api/avatar/job/route.ts`
- `src/app/api/avatar/status/route.ts`
- `src/lib/avatar/*`
- `src/lib/feature-flags.ts`
- `src/app/onboarding/onboarding-flow.test.tsx`

## First Build Slice
- [ ] Ship the smallest end-to-end version first.
  - Scope:
    - optional opt-in card at onboarding step 1
    - selfie capture and private upload
    - queue submit with stored payload
    - `queued/processing/ready/failed` profile states
    - completion message at onboarding end
    - self-profile, public-profile, and chat Orbit Form rendering
  - Do not include in v1:
    - full editor
    - regeneration studio
    - discover or matches rollout
    - heavy 3D preview inside onboarding
  - Outcome:
    - Connexa proves the core user promise before expanding scope

## Locked Answers
1. Avatar style is `stylized semi-real 3D likeness`.
2. Raw selfie is kept privately only until the final avatar is ready, then deleted.
3. Regeneration is not included in v1.
4. Launch surfaces are profile screens and chat.
5. Canonical Connexa term is `Orbit Form`.
