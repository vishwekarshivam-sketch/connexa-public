# Connexa UI Master TODO

Last updated: 2026-03-05
Owner: Product + Frontend + Design Engineering
Scope: Every UI surface currently present in `src/app` + critical shared components in `src/components`

## Legend
- `[ ]` Not started
- `[~]` In progress
- `[x]` Done
- Priority: `P0` (must before launch), `P1` (high), `P2` (polish)

---

## 0) Global Foundations (All UIs)

### Motion System
- [ ] `P0` Enforce one entry sequencing contract across all routes (top chrome -> title -> supporting text -> body -> CTA).
- [ ] `P0` Standardize timing tokens to `80ms`, `160ms`, `280ms`, `400ms`, `2000ms+` only.
- [ ] `P0` Ensure no page reveals all text/elements simultaneously on refresh.
- [ ] `P0` Add shared utility classes (`motion-enter-1..5`) and remove ad hoc per-page delays.
- [ ] `P1` Audit all keyframes to keep non-milestone animations subtle.
- [ ] `P1` Limit simultaneous animated properties to max 2 per element.

### Accessibility + Performance
- [ ] `P0` Verify `prefers-reduced-motion` fallback for every route and overlay.
- [ ] `P0` Remove any expensive blur/filter animations from looping states.
- [ ] `P1` Add performance notes per route (hot paths + low-end Android constraints).
- [ ] `P1` Ensure tab order/focus visibility remains stable after animation refactors.

### Theme/Design System
- [ ] `P0` Ensure typography token usage consistency: display (`Cormorant`), label (`DM Mono`), body (`DM Sans`).
- [ ] `P1` Replace inline color literals with token variables where possible.
- [ ] `P1` Verify Pool A/B color switching remains mood shift, not layout shift.

---

## 1) Entry + Public Routes

### `/` Root Redirect (`src/app/page.tsx`)
- [x] `P0` Keep root redirecting to `/welcome` for launch flow.
- [ ] `P1` Add automated test asserting redirect behavior remains unchanged.

### `/welcome` (`src/app/welcome/page.tsx`, `src/components/landing/WelcomeHome.tsx`)
- [ ] `P0` Apply standard stagger order for all text blocks and CTA.
- [ ] `P0` Ensure CTA tap feedback is subtle (`<= 500ms`, no dramatic scaling).
- [ ] `P1` Validate image/background transitions do not overpower copy.
- [ ] `P1` Ensure mute button and controls are not delayed behind hero text.
- [ ] `P1` Reduced-motion mode: disable ambient loops, keep hierarchy reveal.

### Opening Scene Backup (`src/components/landing/AppOpeningScene.tsx`)
- [ ] `P2` Keep out of launch path unless explicitly reintroduced.
- [ ] `P2` If reused later: align typography and timing tokens to current standard.

---

## 2) Auth Route

### `/login` (`src/app/(auth)/login/page.tsx`)
- [ ] `P0` Hook-order safety pass (no conditional hook execution regressions).
- [ ] `P0` Ensure auth card/field entry follows sequence contract.
- [ ] `P0` Verify OTP state transitions have consistent micro-timing.
- [ ] `P1` Normalize per-state animations (focus, error shake, success) to token tiers.
- [ ] `P1` Confirm hCaptcha loading/error states do not break visual continuity.
- [ ] `P1` Add regression test for route mount + lane switch + OTP flow.

---

## 3) Onboarding Routes

### `/onboarding/details` (`src/app/onboarding/details/page.tsx`)
- [ ] `P0` Verify redirect/entry behavior is deterministic and animated consistently.

### `/onboarding/pool` (`src/app/onboarding/pool/page.tsx`, `onboarding-pool.module.css`)
- [ ] `P0` Ensure pool selection reveal order matches global sequence.
- [ ] `P1` Standardize chip/button interactions to micro timing tokens.

### `/onboarding/photos` (`src/app/onboarding/photos/page.tsx`, `onboarding-identity.module.css`)
- [ ] `P0` Stage uploader, slot labels, and CTA reveal in order.
- [ ] `P0` Keep photo processing states subtle and legible.
- [ ] `P1` Ensure crop/preview actions use micro/fast timings only.

### `/onboarding/prompts` (`src/app/onboarding/prompts/page.tsx`, `onboarding-prompts.module.css`)
- [ ] `P0` Apply sequence for prompt question, helper text, input area, CTA.
- [ ] `P1` Ensure step transitions use horizontal continuity (`~280ms`) not abrupt swaps.

### `/onboarding/curriculars` (`src/app/onboarding/curriculars/page.tsx`, `onboarding-curriculars.module.css`)
- [ ] `P0` Stagger filters/choices/CTA; avoid simultaneous section pop-in.
- [ ] `P1` Standardize selection feedback and deselection behavior.

### `/onboarding/campus` (`src/app/onboarding/campus/page.tsx`, `CampusClient.tsx`, `onboarding-campus.module.css`)
- [ ] `P0` Sequence map header, context copy, map, controls.
- [ ] `P1` Keep map motion low amplitude and non-distracting.

### Corridor Onboarding
- `/onboarding/corridor/subjects` (`subjects/page.tsx`)
- `/onboarding/corridor/frequency` (`frequency/page.tsx`)
- `/onboarding/corridor/cadence` (`cadence/page.tsx`)
- `/onboarding/corridor/prompts` (`prompts/page.tsx`, `PromptsClient.tsx`)
- Shared CSS: `onboarding/corridor/corridor-onboarding.module.css`

Tasks:
- [ ] `P0` Unify entry sequence and transition rhythm across all corridor steps.
- [ ] `P0` Ensure progress indication is consistent and subtle.
- [ ] `P1` Align all CTA/button states with global micro/fast tiers.
- [ ] `P1` Verify reduced-motion support on every corridor screen.

---

## 4) Core App Shell + Navigation

### Shared Layout (`src/app/(app)/layout.tsx`, `src/app/globals.css`)
- [ ] `P0` Validate route motion wrappers are consistently applied.
- [ ] `P0` Ensure global ambient layers donot conflict with per-page overlays.
- [ ] `P1` Audit z-index layering doc for maintainability.

### Bottom Nav (`src/components/BottomNav.tsx`)
- [ ] `P0` Ensure active-state behavior is subtle and consistent.
- [ ] `P1` Confirm pool switch transition is color/mood shift only.

### Side Nav (`src/components/SideNav.tsx`)
- [ ] `P1` Align drawer open/close with shared `slide-up/sheet` grammar.

### Top Controls
- [ ] `P1` `src/components/AppTopBack.tsx` normalize back transition behavior.
- [ ] `P1` `src/components/AppTopDiscoverCta.tsx` align entry order with route headers.

### Notifications
- [ ] `P1` `src/components/notifications/NotificationDropdown.tsx` stage heading/list/actions in order.
- [ ] `P1` `notification-dropdown.module.css` reduce visual noise in idle states.
- [ ] `P1` Keep `NotificationDropdown.test.tsx` updated for interaction timing assumptions.

---

## 5) Discover + Match Surfaces

### `/discover` Pool A (`src/app/(app)/discover/page.tsx`, `discover-deepfield.module.css`)
- [ ] `P0` Ensure top-left identity text and field stats have deliberate staged entry.
- [ ] `P0` Ensure HUD, stats, hint, and interactive field do not appear simultaneously.
- [ ] `P1` Keep ambient galaxy/canvas effects subtle and frame-rate safe.
- [ ] `P1` Profile launch transition consistency (discover -> profile).

### `/discover-b` Pool B (`src/app/(app)/discover-b/page.tsx`, `discover-corridor.module.css`)
- [ ] `P0` Mirror Pool A motion structure while preserving Pool B visual tone.
- [ ] `P1` Ensure corridor-specific cards and overlays follow same sequence contract.

### Shared Search UI (`src/components/discover/DiscoverSearchSheet.tsx`, `discover-search-sheet.module.css`)
- [ ] `P0` Stage search sheet content in order (title -> input -> results -> actions).
- [ ] `P1` Keep open/close transitions concise and non-blocking.

### `/matches` (`src/app/(app)/matches/page.tsx`, `matches.module.css`)
- [ ] `P0` Sequence inbox state text/cards/actions.
- [ ] `P1` Ensure match reveal moments are reserved and not overused.

---

## 6) Chat + Communication

### `/chat` (`src/app/(app)/chat/page.tsx`, `chat-inbox.module.css`)
- [ ] `P0` Stage header, status chips, threads list in order.
- [ ] `P1` Ensure unread indicators are subtle, not pulsing aggressively.

### `/chat/[matchId]` (`src/app/(app)/chat/[matchId]/page.tsx`, `chat-detail.module.css`)
- [ ] `P0` Sequence chat header -> context -> messages -> composer.
- [ ] `P1` Ensure message appearance animation is short and non-intrusive.
- [ ] `P1` Verify keyboard open/close interaction remains smooth.

---

## 7) Profile + Personal Surfaces

### `/profile/[id]` (`src/app/(app)/profile/[id]/page.tsx`)
- [ ] `P0` Ensure profile hero/identity/meta reveal in ordered sequence.
- [ ] `P1` Keep section transitions gentle and consistent with discover launch.

### `/my-profile` (`src/app/(app)/my-profile/page.tsx`, `my-signal.module.css`)
- [ ] `P0` Sequence own identity, metrics, and edit actions.
- [ ] `P1` Normalize component-level transitions (tabs/chips/cards).

### `/pool-b` (`src/app/(app)/pool-b/page.tsx`, `pool-b-room.module.css`)
- [ ] `P0` Stage room entry with subtle hierarchy reveal.
- [ ] `P1` Keep room ambient effects restrained.

---

## 8) Feed / Utility Routes

### `/tea` (`src/app/(app)/tea/page.tsx`, `tea-feed.module.css`)
- [ ] `P0` Sequence feed header -> composer/status -> cards list.
- [ ] `P1` Keep per-post interactions micro and predictable.

### `/tea-blueprint` (`src/app/(app)/tea-blueprint/page.tsx`, `tea-blueprint.module.css`)
- [ ] `P1` Align blueprint preview transitions with same standard for consistency.

### `/pulse` (`src/app/(app)/pulse/page.tsx`, `pulse-inbox.module.css`)
- [ ] `P0` Stage pulse summary -> list -> actions.
- [ ] `P1` Remove any visually noisy idle loops.

### `/lens` (`src/app/(app)/lens/page.tsx`, `lens.module.css`)
- [ ] `P0` Sequence lens intro/context/actions.
- [ ] `P1` Keep scan/focus effects minimal and precise.

### `/settings` (`src/app/(app)/settings/page.tsx`, `settings.module.css`)
- [ ] `P0` Keep settings motion utilitarian (least animated route class).
- [ ] `P1` Ensure section expand/collapse transitions are quick and clear.

### `/contact` (`src/app/(app)/contact/page.tsx`, `contact.module.css`)
- [ ] `P1` Sequence contact header/form/submit feedback.

### Static docs routes
- `/faq` (`src/app/(app)/faq/page.tsx`)
- `/terms` (`src/app/(app)/terms/page.tsx`)
- `/privacy` (`src/app/(app)/privacy/page.tsx`)

Tasks:
- [ ] `P1` Apply lightweight text stagger on initial load.
- [ ] `P2` Keep legal pages nearly static after first reveal.

---

## 9) Shared UI Components (Non-route)

### Animation utilities
- [ ] `P0` `src/components/animation/MotionPage.tsx` ensure variants map cleanly to token durations.
- [ ] `P1` Add docs/examples for when to use each variant.

### Night/day mode
- [ ] `P1` `src/components/night-mode-provider.tsx` verify transitions do not conflict with route entry timing.

### Pool B primitives
- [ ] `P1` `src/components/poolb/primitives.tsx` + `poolb-primitives.module.css` align reveal order for all primitive cards/chips.

### Reusable map and UI widgets
- [ ] `P1` `src/components/ui/HostelMap.tsx` ensure map overlays do not animate too aggressively.

### Icons
- [ ] `P2` `src/components/icons/*` maintain visual consistency in active/inactive animated states.

---

## 10) QA + Regression Matrix

### Functional Checks
- [ ] `P0` Route refresh on each page: verify sequential reveal contract.
- [ ] `P0` Route transitions forward/back: verify duration and order.
- [ ] `P0` Reduced-motion mode: verify no broken hidden content.

### Device Checks
- [ ] `P1` iOS Safari narrow viewport pass.
- [ ] `P1` Android Chrome mid-range pass.
- [ ] `P1` Desktop pass for web preview consistency.

### Test Coverage
- [ ] `P1` Add/extend tests for key route loading states and transitions.
- [ ] `P2` Add visual snapshots for top 8 routes to detect animation/order regressions.

---

## 11) Suggested Execution Order
- [ ] `Phase 1` Global motion utilities + `/welcome` + `/login`
- [ ] `Phase 2` Onboarding routes (all)
- [ ] `Phase 3` Discover A/B + Profile launch continuity
- [ ] `Phase 4` Chat + Matches + Pulse
- [ ] `Phase 5` Settings + static/legal + polish pass

---

## 12) Completion Definition
- [ ] No UI route where text and controls appear all at once on entry.
- [ ] No route violating token timing tiers.
- [ ] Reduced-motion works app-wide.
- [ ] Motion remains subtle: felt, not loud.
