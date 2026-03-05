# Connexa Voice Audit 01

Date: 2026-03-05
Blueprint source: `/Users/shivamvishwekar/Documents/CONNEXA (CLASSFIED) BLUEPRINTS/connexa-voice.html`
Scope scanned: `src/app/`, `src/components/`, `src/lib/` (UI-facing strings prioritized)

## Audit Method
- Collected candidate violations via repo-wide grep for banned/default vocabulary and generic CTA patterns.
- Filtered out backend/test-only and internal identifier noise.
- Bucketed visible copy by surface area, intended voice role, and compliance status.
- Prioritized high-impact user paths first: auth, onboarding, discover, matches, chat, settings, notifications.

## Surface Inventory (First Pass)

| Surface | Primary files | Voice role target | Compliance | Notes |
|---|---|---|---|---|
| Auth | `src/app/(auth)/login/page.tsx`, `src/app/api/auth/send-otp/route.ts` | Friend + Engineer | Amber | Auth lane and OTP messaging now shifted to signal/field/pulse language; keep final QA for any low-traffic auth states. |
| Onboarding | `src/app/onboarding/photos/page.tsx`, `src/app/onboarding/campus/CampusClient.tsx`, `src/app/onboarding/corridor/subjects/page.tsx`, `src/app/onboarding/prompts/page.tsx`, `src/app/onboarding/pool/page.tsx`, `src/app/onboarding/curriculars/page.tsx`, `src/app/onboarding/corridor/prompts/PromptsClient.tsx`, `src/app/onboarding/corridor/cadence/page.tsx` | Poet + Friend | Amber | Major onboarding surfaces are now aligned to signal/field/orbit lexicon; final helper-text sweep and visual QA still pending. |
| Discover (Pool A) | `src/app/(app)/discover/page.tsx` | Poet + Engineer | Amber | Long-tail toasts, search-context copy, and overlay/CTA wording now aligned; keep final QA pass for residual edge strings. |
| Discover (Pool B corridor) | `src/app/(app)/discover-b/page.tsx` | Poet + Engineer | Amber | Empty states, block/report language, match toast labels, and CTA wording shifted to signal/orbit/transmission lexicon. |
| Matches | `src/app/(app)/matches/page.tsx` | Engineer + Friend | Amber | Core labels and empty/error states moved to orbit/transmission language; minor long-tail strings may remain. |
| Chat inbox + thread | `src/app/(app)/chat/page.tsx`, `src/app/(app)/chat/[matchId]/page.tsx` | Friend + Engineer | Amber | Inbox and major thread flows updated; remaining long-tail notices and study microcopy still need final pass. |
| Settings + Lens + My Signal | `src/app/(app)/settings/page.tsx`, `src/app/(app)/lens/page.tsx`, `src/app/(app)/my-profile/page.tsx` | Engineer + Friend | Amber | Settings/Lens and my-signal surface wording are now aligned; keep final QA for low-traffic edit-panel states. |
| Public profile route | `src/app/(app)/profile/[id]/page.tsx` | Friend + Engineer | Amber | Public profile route copy is now reframed as signal-card preview; final harmonization with discover naming remains. |
| Notifications UI + templates | `src/components/notifications/NotificationDropdown.tsx`, `src/lib/notifications/templates.ts`, `src/lib/notifications/catalog.ts` | Friend + Engineer | Amber | Core template and meta-label copy is now shifted to orbit/transmission language; settings notification copy still pending. |
| Navigation shell | `src/components/BottomNav.tsx`, `src/components/SideNav.tsx` | Engineer | Amber | Labels mostly aligned (`Signals`, `My Signal`) but onboarding modal copy still uses `profile` language. |

## Concrete Violations (Representative)

### Auth
- Implemented on 2026-03-05:
  - `src/app/(auth)/login/page.tsx`
    - `A signal already exists for this IITB ID. Log in instead.`
    - `No signal found for this IITB ID. Register first.`
    - `Create your Connexa signal with your IITB fresher ID.`
  - `src/app/api/auth/send-otp/route.ts`
    - `Too many pulse requests. Wait 60 seconds and try again.`
    - `Captcha check failed. Try again.`

### Discover and corridor
- Implemented on 2026-03-05:
  - `src/app/(app)/discover/page.tsx`
    - `Walked past ${currentProfile.name || 'this signal'}`
    - `Saved to the weekend orbit queue`
    - `Opening transmission…`
  - `src/app/(app)/discover-b/page.tsx`
    - `Could not block this signal`
    - `View orbits instead`
    - `Mutual study orbit`

### Matches
- Implemented on 2026-03-05:
  - `src/app/(app)/matches/page.tsx`
    - `Your orbits begin here.`
    - `Open transmission`
    - `View signal`

### Chat
- Implemented on 2026-03-05:
  - `src/app/(app)/chat/page.tsx`
    - `Could not load transmission threads.`
    - `That transmission thread is unavailable now...`
  - `src/app/(app)/chat/[matchId]/page.tsx`
    - `Add a reason before closing this orbit.`
    - `Close orbit`
- Remaining:
  - full long-tail pass in `src/app/(app)/chat/[matchId]/page.tsx` for study/lobby edge notices

### Settings and profile surfaces
- Implemented on 2026-03-05:
  - `src/app/(app)/settings/page.tsx`
    - `Edit signal →`
    - `Your signal is visible in the field.`
    - `Orbit alerts`
  - `src/app/(app)/lens/page.tsx`
    - `Edit signal →`
    - visibility descriptions shifted from profile wording to signal wording
  - `src/app/(app)/profile/[id]/page.tsx`
    - `Loading signal card...`
    - `Signal preview`
    - `Orbit intent: ...`

### Notifications
- Implemented on 2026-03-05:
  - `src/lib/notifications/templates.ts`
    - `Your weekend orbit is open`
    - `New Pool B orbit`
    - `New transmission from ...`
  - `src/lib/notifications/catalog.ts`
    - `Pool A · Orbit Window`
    - `Pool B · Live Orbit`
    - `Transmissions · New Pulse`
  - `src/components/notifications/NotificationDropdown.tsx`
    - `View Orbits`
    - `No fresh pulses right now...`
- Remaining notification-adjacent voice work:
  - `src/app/(app)/settings/page.tsx` notification section labels/descriptions

## Voice Role Mapping (Implementation Guide Seed)
- Poet: reveal moments, orbit lock moments, high-emotion transitions.
- Engineer: labels, counters, toggles, settings descriptions, operational metadata.
- Friend: toasts, retries, load failures, notification body/supportive prompts.

## Priority Execution Order
1. Notifications (templates + dropdown + catalog labels)
2. Matches and chat copy
3. Settings/privacy and profile surfaces
4. Auth and onboarding copy normalization
5. Final pass on discover/corridor long-tail strings

## Next Actions
- Continue onboarding deep pass (`src/app/onboarding/`) to remove remaining legacy profile/default-app wording.
- Run final discover/corridor QA for low-traffic edge states and modal subcopy.
- Keep updating tests that assert legacy `match/chat/profile` wording as each slice lands.
- Resolve onboarding test environment gap (`window.matchMedia` in `onboarding-flow` tests) to unblock focused route-flow checks.
