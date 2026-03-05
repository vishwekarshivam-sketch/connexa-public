# Connexa Animation Execution TODO 01

## Brief Update (2026-03-03)
- Source blueprint analyzed: `/Users/shivamvishwekar/Downloads/connexa-animation-blueprint.html`
- This document converts the blueprint into engineering work for the current Next.js app.
- Sections are divided by actual Connexa UI surfaces in `src/app/` and shared shell/components.
- Items marked `Inference` are not explicitly named in the blueprint and are adapted from its motion grammar.

## Phase 1 Status (Completed 2026-03-03)
- Phase 1 implementation slice is complete in code.
- Delivered scope: shared motion tokens and wrappers, reduced-motion contract, shell/pool/nav motion cleanup, intro scene, welcome/auth route motion, onboarding route transitions, onboarding completion ignition handoff, discover A/B entry choreography, discover-to-profile launch continuity, chat inbox-to-thread continuity, and shared drawer/sheet motion for menu + notifications.
- Remaining unchecked items below should now be treated as Phase 2+ refinement backlog unless deliberately reopened.

## Non-Negotiable System Rules
- Use five timing tiers only: `80ms`, `160ms`, `280ms`, `500ms`, `900ms`, plus drift loops around `2000ms+`.
- Use one easing grammar only: `--ease-out`, `--ease-glass`, `--ease-spring`, `--ease-breathe`.
- Ambient motion must be `transform` and `opacity` only. Do not animate layout properties.
- Pool A and Pool B share motion structure. Only color, glow, and accent behavior should differ.
- Day/night mode is automatic and token-driven. Do not implement per-screen ad hoc toggles.
- `prefers-reduced-motion` must degrade every route, not just isolated modules.
- Interaction animations can use motion components later, but ambient layers stay CSS-first.

## Execution Order
- [ ] Build the shared animation foundation before changing route-level animations.
  - Directory: `src/app/`, `src/components/`, `src/lib/`
  - Files to change: `src/app/globals.css`, `src/app/(app)/layout.tsx`, `src/components/BottomNav.tsx`, `src/components/SideNav.tsx`
  - Done when: motion tokens, pool/day-night state, reduced-motion behavior, and shared ambient layers exist in one canonical system.

- [ ] Add a shared route transition and animation utility layer.
  - Directory: `src/lib/` and `src/components/`
  - Files to create/change: `src/lib/animation/*` or equivalent shared module, plus any shared wrappers/hooks needed by routes
  - Done when: routes can consume named presets for `fade-up`, `sheet-up`, `star-ignite`, `glow-breathe`, list stagger, and pool crossfade without redefining timings inline.

## Foundation And Shell
- [ ] Normalize global motion tokens to the blueprint durations and names.
  - Directory: `src/app/`
  - Files to change: `src/app/globals.css`
  - Done when: global CSS exposes canonical duration/easing variables aligned with the blueprint instead of mixed legacy values like `220ms`, `380ms`, `600ms`.

- [ ] Replace the current static global star background with a real layered ambient system.
  - Directory: `src/app/` and `src/components/`
  - Files to change: `src/app/globals.css`, `src/app/(app)/layout.tsx`
  - Done when: the shell has distinct base atmosphere, nebula drift, star field, foreground glow, and cinematic overlay layers with clear z-order and degradation rules.

- [ ] Add automatic day/night token switching based on device time.
  - Directory: `src/app/` and `src/app/(app)/`
  - Files to change: `src/app/globals.css`, `src/app/(app)/layout.tsx`
  - Done when: the app toggles a single class or data attribute that crossfades CSS variables over `2000ms` and adjusts glow strength, star density, and ambient speed.

- [ ] Centralize pool A/B color state so pool switches perform a shell-level color crossfade.
  - Directory: `src/components/` and `src/app/`
  - Files to change: `src/components/BottomNav.tsx`, `src/app/globals.css`
  - Done when: switching pools triggers a `500ms ease-glass` token crossfade without remounting the world or causing route flicker.

- [ ] Add an app-wide reduced-motion contract.
  - Directory: `src/app/`, `src/components/`, `src/lib/`
  - Files to change: `src/app/globals.css`, any route/module CSS with long-running loops
  - Done when: entrance animations collapse to near-instant opacity, ambient loops stop, match reveal has a shortened accessible variant, and no screen keeps infinite decorative motion under reduced-motion mode.

## Navigation, Menus, And Global Chrome
- [ ] Align bottom navigation active states to the blueprint’s breathing-dot grammar.
  - Directory: `src/components/`
  - Files to change: `src/components/BottomNav.tsx`, relevant global nav CSS in `src/app/globals.css`
  - Done when: the active nav item uses one restrained breathing halo, inactive items stay static, and the pool switch feels like a room-light change rather than a spinner gimmick.

- [ ] Rework pool switching to use a proper orchestration sequence.
  - Directory: `src/components/`
  - Files to change: `src/components/BottomNav.tsx`
  - Done when: switch tap produces `micro -> expressive -> settle` behavior, including color drift, halo response, and route replacement with no double-animation.

- [ ] Bring side menu and notification surfaces onto the shared sheet/drawer motion system.
  - Directory: `src/components/notifications/` and `src/components/`
  - Files to change: `src/components/SideNav.tsx`, `src/components/notifications/NotificationDropdown.tsx`, `src/components/notifications/notification-dropdown.module.css`
  - Done when: menu drawer, notification panel, and overlay all use the same sheet-up/fade grammar and respect reduced motion.

## Welcome And Auth
- [ ] Refactor the landing screen to use the same shell-level ambient strategy as the app.
  - Directory: `src/app/`
  - Files to change: `src/app/page.tsx`
  - Done when: the welcome screen no longer owns a one-off canvas star implementation and instead consumes the shared background system, stagger rules, and CTA motion.

- [ ] Add blueprint-consistent parallax and glass-card lift behavior to the welcome screen.
  - Directory: `src/app/`
  - Files to change: `src/app/page.tsx`
  - Done when: campus imagery moves at a lower scroll ratio, the foreground glass layer lifts subtly on scroll, and motion remains below “hero animation” intensity.

- [ ] Align login/auth interactions to the standard auth motion map.
  - Directory: `src/app/(auth)/login/`
  - Files to change: `src/app/(auth)/login/page.tsx`
  - Done when: input focus, validation shake, CTA ripple, and auth-card entry follow the blueprint’s `220-280ms` interaction grammar instead of custom per-element timing.

## Onboarding UIs
- [ ] Unify onboarding step transitions across all onboarding routes.
  - Directory: `src/app/onboarding/`
  - Files to change: `src/app/onboarding/pool/page.tsx`, `src/app/onboarding/photos/page.tsx`, `src/app/onboarding/prompts/page.tsx`, `src/app/onboarding/curriculars/page.tsx`, `src/app/onboarding/campus/page.tsx`, `src/app/onboarding/corridor/page.tsx`, `src/app/onboarding/details/page.tsx`
  - Done when: moving from step `N` to `N+1` consistently uses card-out left and card-in right behavior around `280ms`, with progress indicators lighting using a shared ignite animation.

- [ ] Rebuild onboarding progress affordances around “stars lighting up” instead of ad hoc pulses.
  - Directory: `src/app/onboarding/`
  - Files to change: each onboarding module CSS file that currently defines separate fade/pulse patterns
  - Done when: progress states, incomplete states, and next-step readiness share one visual language across all onboarding surfaces.

- [ ] Add first-entry and first-completion scene-tier moments only where the blueprint permits them.
  - Directory: `src/app/onboarding/` and app entry routes
  - Files to change: onboarding completion handoff route(s)
  - Done when: onboarding completion into discover uses the one-time `900ms` star-field materialization instead of repeated celebratory effects.

- [ ] Bring photo onboarding into the shared card, shimmer, and slot-fill system.
  - Directory: `src/app/onboarding/photos/`
  - Files to change: `src/app/onboarding/photos/page.tsx`, `src/app/onboarding/photos/onboarding-identity.module.css`
  - Done when: slot selection, fill confirmation, and CTA activation use shared motion names instead of bespoke pulses and flashes.

- [ ] `Inference` Apply the same motion grammar to campus and corridor onboarding even though those exact screens are not named in the blueprint.
  - Directory: `src/app/onboarding/campus/`, `src/app/onboarding/corridor/`
  - Files to change: `src/app/onboarding/campus/page.tsx`, `src/app/onboarding/campus/onboarding-campus.module.css`, `src/app/onboarding/corridor/page.tsx`, `src/app/onboarding/corridor/corridor-onboarding.module.css`
  - Done when: campus map pans, corridor room reveals, and educational affordances feel like onboarding extensions of the same universe rather than separate products.

## Discover, Match, And Profile UIs
- [ ] Bring Pool A discover to the blueprint card-stack spec.
  - Directory: `src/app/(app)/discover/`
  - Files to change: `src/app/(app)/discover/page.tsx`, `src/app/(app)/discover/discover-deepfield.module.css`
  - Done when: card entry, swipe drag, like/pass exits, active glow, and stack advancement match the blueprint’s discover behavior and timing.

- [ ] Bring Pool B discover and corridor surfaces onto the same interaction grammar with Pool B light.
  - Directory: `src/app/(app)/discover-b/` and `src/app/(app)/pool-b/`
  - Files to change: `src/app/(app)/discover-b/page.tsx`, `src/app/(app)/discover-b/discover-corridor.module.css`, `src/app/(app)/pool-b/page.tsx`, `src/app/(app)/pool-b/pool-b-room.module.css`
  - Done when: Pool B uses the same card/list/room motion architecture as Pool A, but with sage/aqua accents and corridor-specific mood.

- [ ] Replace any punitive or overly dramatic pass/reject motion with soft continuity.
  - Directory: `src/app/(app)/discover/` and `src/app/(app)/discover-b/`
  - Files to change: discover route code and CSS
  - Done when: left-swipe exits cleanly, next card promotes forward with a calm spring, and no rejection state feels emotionally loud.

- [ ] Implement the shared-element transition from discover card to profile view.
  - Directory: `src/app/(app)/discover/`, `src/app/(app)/discover-b/`, `src/app/(app)/profile/[id]/`
  - Files to change: `src/app/(app)/discover/page.tsx`, `src/app/(app)/discover-b/page.tsx`, `src/app/(app)/profile/[id]/page.tsx`
  - Done when: the card photo becomes the profile header over `500ms` and back navigation reverses the same motion in a shorter duration.

- [ ] Align profile reveal and section-scroll choreography to the profile spec.
  - Directory: `src/app/(app)/profile/[id]/` and `src/app/(app)/my-profile/`
  - Files to change: `src/app/(app)/profile/[id]/page.tsx`, `src/app/(app)/my-profile/page.tsx`, `src/app/(app)/my-profile/my-signal.module.css`
  - Done when: header parallax, section fade-up stagger, status-dot breathing, and constellation/signal layers feel shared across self and other-profile surfaces.

- [ ] `Inference` Decide whether `/matches` is a dedicated orbit inbox or a post-reveal holding area, then align it to one motion identity.
  - Directory: `src/app/(app)/matches/`
  - Files to change: `src/app/(app)/matches/page.tsx`, `src/app/(app)/matches/matches.module.css`
  - Done when: list rows, stat bars, reveal affordances, and any modal/sheet behavior use named orbit/match transitions rather than one-off animations.

- [ ] Engineer the full match reveal as a timeline, not CSS fragments.
  - Directory: `src/app/(app)/matches/` or the route/component that owns match confirmation
  - Files to change: match reveal owner plus shared animation orchestration utility
  - Done when: the `3000ms` sequence includes the `300ms` anticipatory pause, peripheral glow, star brightening, constellation draw, face resolve, name reveal, star scatter, and CTA settle as a deterministic sequence.

## Chat UIs
- [ ] Reduce chat ambient intensity to the blueprint’s intimacy level.
  - Directory: `src/app/(app)/chat/` and `src/app/(app)/chat/[matchId]/`
  - Files to change: `src/app/(app)/chat/page.tsx`, `src/app/(app)/chat/chat-inbox.module.css`, `src/app/(app)/chat/[matchId]/page.tsx`, `src/app/(app)/chat/[matchId]/chat-detail.module.css`
  - Done when: chat uses a lower-density star field, softer background presence, and no screen-level theatrics that compete with conversation.

- [ ] Unify chat inbox row entrance, unread emphasis, and empty-state motion.
  - Directory: `src/app/(app)/chat/`
  - Files to change: `src/app/(app)/chat/page.tsx`, `src/app/(app)/chat/chat-inbox.module.css`
  - Done when: thread rows use shared stagger rules, unread indicators pulse sparingly, and empty/loading/failure states feel like system states rather than placeholder pages.

- [ ] Rework chat-detail message choreography around signal behavior.
  - Directory: `src/app/(app)/chat/[matchId]/`
  - Files to change: `src/app/(app)/chat/[matchId]/page.tsx`, `src/app/(app)/chat/[matchId]/chat-detail.module.css`
  - Done when: sent, received, typing, signal-strength bars, chapter reveals, and reply affordances all fit the same “conversation as signal” model with restrained motion.

- [ ] Add route-level transition logic from inbox to chat detail.
  - Directory: `src/app/(app)/chat/`
  - Files to change: `src/app/(app)/chat/page.tsx`, `src/app/(app)/chat/[matchId]/page.tsx`
  - Done when: entering chat slides from right at standard tier, backing out is faster, and universe background persistence is handled by the shell rather than duplicated.

## Tea, Pulse, Lens, And Settings
- [ ] `Inference` Bring Tea feed interactions under the same motion grammar without making Tea feel like Discover.
  - Directory: `src/app/(app)/tea/`
  - Files to change: `src/app/(app)/tea/page.tsx`, `src/app/(app)/tea/tea-feed.module.css`
  - Done when: post entry, tap responses, counters, and knowledge actions use the canonical micro/standard tiers and fit Connexa’s universe without adding spectacle.

- [ ] `Inference` Define Pulse as a signal-monitoring surface, not a second social feed.
  - Directory: `src/app/(app)/pulse/`
  - Files to change: `src/app/(app)/pulse/page.tsx`, `src/app/(app)/pulse/pulse-inbox.module.css`
  - Done when: pulse states use signal sweeps, muted stagger, and inbox-style hierarchy consistent with chat/matches rather than a novel animation language.

- [ ] `Inference` Bring Lens onto a restrained observational motion system.
  - Directory: `src/app/(app)/lens/`
  - Files to change: `src/app/(app)/lens/page.tsx`, `src/app/(app)/lens/lens.module.css`
  - Done when: scanning, reveal, or focus states feel observational and precise, with no decorative ambient overload.

- [ ] Align settings to the blueprint’s “functional, reduced cosmic intensity” rule.
  - Directory: `src/app/(app)/settings/`
  - Files to change: `src/app/(app)/settings/page.tsx`, `src/app/(app)/settings/settings.module.css`
  - Done when: toggles, accordions, and section entry use shared utility motions, but ambient layers are minimized and settings does not feel emotionally charged.

## Sound Pairing Readiness
- [ ] Add animation-to-sound identifiers where the blueprint already specifies sonic intent.
  - Directory: `src/lib/sfx/` and animation-owning components
  - Files to change: `src/lib/sfx/index.ts`, `src/lib/sfx/useSFX.ts`, relevant routes/components
  - Done when: high-value interactions expose stable hooks for future sound pairing such as match reveal, first message, card like, pool switch, CTA ripple, and corridor entry.

## Testing And Performance
- [ ] Add animation regression checks for reduced-motion and pool switching.
  - Directory: `src/test/` and affected route tests
  - Files to change: existing route tests plus new tests where missing
  - Done when: tests verify pool class switching, reduced-motion fallback behavior, and no route crashes when shared animation providers are active.

- [ ] Run a performance pass against mid-range Android assumptions.
  - Directory: app-wide
  - Files to inspect/change: any route with infinite loops, heavy shadows, or filter animation
  - Done when: ambient loops stay compositor-safe, animated blur is removed, expensive shadows are limited to milestone moments, and star-field density degrades by capability.

- [ ] Add a screen-by-screen verification checklist after implementation.
  - Directory: `docs/` or `docs/todos/`
  - Files to create/change: follow-up QA checklist document
  - Done when: every UI surface has explicit checks for entrance motion, interaction confirmation, back-navigation timing, reduced motion, and Pool A/B parity.

## First Build Slice
- [x] Phase 1 covered the shared foundation plus the highest-leverage screens first.
  - Scope delivered: shell, bottom nav, intro/welcome, login, onboarding step transitions, onboarding completion handoff, discover A/B, discover-to-profile launch continuity, chat route transition, side menu, notifications
  - Outcome: Connexa now behaves like one coherent animated system before Tea, Pulse, Lens, and secondary refinement work.
