# Connexa Voice TODO 01 (App-Wide Brand Voice Rollout)

## Brief Update (2026-03-02)
- Source blueprint: `/Users/shivamvishwekar/Documents/CONNEXA (CLASSFIED) BLUEPRINTS/connexa-voice.html`
- Goal: hard-run the full app and align every user-facing string with the Connexa voice system.
- This is not a one-screen copy pass. It is an app-wide verbal-system implementation.

## Execution Log
### 2026-03-05
- Started active execution of this rollout.
- Step 1 (inventory + audit) is now in progress with first-pass artifact:
  - `docs/connexa-voice-audit-01.md`
- Completed auth voice rewrite pass:
  - `src/app/(auth)/login/page.tsx`
  - `src/app/api/auth/send-otp/route.ts`
- Completed discover + my-signal long-tail rewrite pass:
  - `src/app/(app)/discover/page.tsx`
  - `src/app/(app)/discover-b/page.tsx`
  - `src/app/(app)/my-profile/page.tsx`
- Started onboarding voice normalization pass:
  - `src/app/onboarding/photos/page.tsx`
  - `src/app/onboarding/campus/CampusClient.tsx`
  - `src/app/onboarding/corridor/subjects/page.tsx`
  - `src/app/onboarding/prompts/page.tsx`
- Expanded onboarding normalization pass:
  - `src/app/onboarding/pool/page.tsx`
  - `src/app/onboarding/curriculars/page.tsx`
  - `src/app/onboarding/corridor/prompts/PromptsClient.tsx`
  - `src/app/onboarding/corridor/cadence/page.tsx`
- Added copy regression checker:
  - `scripts/copy-voice-check.mjs`
  - npm scripts: `copy:check`, `copy:check:strict`
- Execution mode for this rollout:
  1. finish inventory and violation bucketing
  2. rewrite one feature surface at a time
  3. run tests for touched surfaces
  4. update this tracker after each completed surface

## Voice Rules To Enforce
- Poet voice for high-emotion moments, reveal moments, and expressive headlines.
- Engineer voice for labels, counters, system metadata, timestamps, and utility text.
- Friend voice for guidance, toasts, errors, and recoverable fallbacks.
- Zero exclamation marks in product copy.
- Use the Connexa lexicon consistently:
  - `signal`, `field`, `orbit`, `transmission`, `pulse`
- Remove banned default-app vocabulary where the blueprint replaces it:
  - `profile`, `chat`, `user`, `match`, `oops`, generic `loading...` patterns, and similar violations outside technical/settings contexts.

## Implementation Order
1. Establish shared voice rules and string audit.
2. Replace global/system copy.
3. Rewrite feature-area copy screen by screen.
4. Verify toasts, errors, notifications, and empty states.
5. Run a final full-app copy QA pass.

## TODO
- [ ] Create an app-wide copy inventory and violation audit.
  - Directory: `src/app/`, `src/components/`, and `src/lib/`
  - Files to change: new audit doc under `docs/` plus touched UI files as needed
  - Progress:
    - [x] First-pass inventory + hotspot map created in `docs/connexa-voice-audit-01.md`.
    - [ ] Exhaustive pass across remaining low-traffic screens and long-tail components.
  - Done when: every visible string is bucketed by surface area, voice role, and blueprint compliance status.

- [ ] Add a shared Connexa voice implementation guide for engineers.
  - Directory: `docs/`
  - Files to change: new implementation note or appendix linked from this TODO
  - Done when: contributors can tell when to use Poet vs Engineer vs Friend voice without reopening the blueprint every time.

- [ ] Rewrite onboarding copy to blueprint voice.
  - Directory: `src/app/onboarding/`
  - Files to change: onboarding step pages, helper copy, validation strings, finale strings
  - Progress:
    - [x] Updated first-pass onboarding lexicon hotspots in:
      - `src/app/onboarding/photos/page.tsx`
      - `src/app/onboarding/campus/CampusClient.tsx`
      - `src/app/onboarding/corridor/subjects/page.tsx`
      - `src/app/onboarding/prompts/page.tsx`
    - [x] Continued onboarding branch pass in:
      - `src/app/onboarding/pool/page.tsx`
      - `src/app/onboarding/curriculars/page.tsx`
      - `src/app/onboarding/corridor/prompts/PromptsClient.tsx`
      - `src/app/onboarding/corridor/cadence/page.tsx`
    - [ ] Final long-tail onboarding helper-string sweep and visual QA.
  - Done when: headlines, whispers, CTA labels, validation, and completion copy match the onboarding sections of the voice blueprint.

- [ ] Rewrite Discover and profile exploration copy.
  - Directory: `src/app/(app)/discover/` and related components
  - Files to change: action labels, tooltip copy, tab labels, counters, fallback states, detail panels
  - Progress:
    - [x] Long-tail discover copy alignment completed in:
      - `src/app/(app)/discover/page.tsx`
      - `src/app/(app)/discover-b/page.tsx`
    - [x] My-signal/profile-surface wording alignment completed in:
      - `src/app/(app)/my-profile/page.tsx`
  - Done when: discover uses the field/signal/pulse/transmission lexicon consistently and avoids generic dating-app vocabulary.

- [ ] Rewrite Matches and chat/transmission copy.
  - Directory: `src/app/(app)/matches/`, `src/app/(app)/chat/`, and related components
  - Files to change: tab labels, empty states, composer/help copy, loading/failure states, match overlay text
  - Progress:
    - [x] Updated primary Matches surface copy in `src/app/(app)/matches/page.tsx`:
      - headline/empty/loading/error wording moved to orbit/transmission lexicon
      - quick-action labels updated (`Open transmission`, `View signal`, `Mute transmission`)
    - [x] Updated chat inbox surface copy in `src/app/(app)/chat/page.tsx`:
      - header/empty/error/notice copy shifted from chat+matches wording to transmissions+orbits wording
    - [x] Updated key thread-level copy in `src/app/(app)/chat/[matchId]/page.tsx`:
      - close-orbit messaging, empty-state prompt, closed-thread placeholders, and menu labels
    - [x] Completed long-tail thread copy pass in `src/app/(app)/chat/[matchId]/page.tsx` (study/lobby notices, close-orbit copy, empty-state language, edge notices).
    - [x] Updated chat inbox tests for rewritten copy:
      - `src/app/(app)/chat/chat-inbox-state.test.tsx`
  - Done when: orbit/transmission language is used correctly and the match moment follows the blueprint wording hierarchy.

- [ ] Rewrite notification copy to the voice blueprint.
  - Directory: `src/lib/notifications/`, `src/components/notifications/`, and settings surfaces that mention notifications
  - Files to change: template builders, dropdown strings, preference descriptions, any notification-facing helper copy
  - Progress:
    - [x] Updated notification envelope copy and meta labels to orbit/transmission lexicon in:
      - `src/lib/notifications/templates.ts`
      - `src/lib/notifications/catalog.ts`
      - `src/components/notifications/NotificationDropdown.tsx`
    - [x] Updated and passed focused tests for the changed notification UI path:
      - `src/components/notifications/NotificationDropdown.test.tsx`
      - `src/app/api/notifications/route.test.ts`
    - [ ] Rewrite settings notification section wording (`src/app/(app)/settings/page.tsx`) to the same voice system.
  - Done when: in-app notifications, push text, email subject/body text, and notification settings all align with the blueprint.

- [ ] Rewrite toast, validation, loading, and error copy globally.
  - Directory: `src/app/`, `src/components/`, and `src/lib/`
  - Files to change: toast emitters, async-state helpers, page-level fallbacks, inline validation strings
  - Done when: transient system copy is concise, direct, and non-performative across all flows.

- [ ] Rewrite empty states across the app using the blueprint library.
  - Directory: `src/app/(app)/`, `src/components/`, and onboarding/app shell surfaces
  - Files to change: discover, matches, chat, notifications, photos, and any other empty surfaces
  - Done when: every empty state uses blueprint-approved framing instead of generic “nothing here yet” copy.

- [ ] Rewrite Settings, auth, and account-management copy.
  - Directory: `src/app/(app)/settings/` and `src/app/(auth)/`
  - Files to change: settings sections, toggles, descriptions, auth entry copy, account lifecycle messaging
  - Progress:
    - [x] Rewrote settings voice for signal/orbit/transmission language in `src/app/(app)/settings/page.tsx`:
      - privacy visibility copy
      - notification section copy
      - muted-transmission language
      - signal footprint wording
      - account deletion copy language
    - [x] Rewrote Lens copy in `src/app/(app)/lens/page.tsx` to signal/orbit language.
    - [x] Rewrote public signal page copy in `src/app/(app)/profile/[id]/page.tsx`.
    - [x] Auth lane voice rewrite completed in `src/app/(auth)/login/page.tsx` and OTP API message alignment in `src/app/api/auth/send-otp/route.ts`.
  - Done when: technical/system contexts stay clean and precise without breaking the overall brand voice.

- [ ] Rewrite Tea, Corridor, Pool B, and secondary feature copy.
  - Directory: `src/app/(app)/tea/`, `src/app/onboarding/corridor/`, `src/app/(app)/pool-b/`, and related components
  - Files to change: headings, instructional copy, empty states, status messages, action labels
  - Done when: secondary product surfaces feel like the same product, not a separate voice system.

- [ ] Normalize button, CTA, and tab-label language app-wide.
  - Directory: `src/app/` and `src/components/`
  - Files to change: navigation labels, modal CTAs, primary/secondary buttons, inline action text
  - Done when: CTAs follow the blueprint’s naming patterns and no generic leftovers like `Get Started`, `Send Message`, or `View Profile` remain where voice-specific language is required.

- [ ] Add copy regression checks for banned vocabulary.
  - Directory: `src/test/`, optional `scripts/`, and CI config if needed
  - Files to change: lightweight lint/test script and targeted tests
  - Progress:
    - [x] Added lightweight scanner at `scripts/copy-voice-check.mjs`.
    - [x] Added runnable commands in `package.json`:
      - `npm run copy:check` (non-strict rollout mode)
      - `npm run copy:check:strict` (strict failure mode)
    - [ ] Burn down current strict findings baseline (15) and flip strict mode into CI gate.
  - Done when: obvious banned terms and punctuation violations can be caught automatically before merge.

- [ ] Run a full-app manual voice QA pass before signoff.
  - Directory: `docs/` and optional `artifacts/`
  - Files to change: QA checklist/signoff artifact
  - Done when: every primary path is reviewed in running UI and approved against the voice blueprint, including mobile-width states.

## Suggested Review Order
- Auth and onboarding
- Discover and signal detail
- Orbits and transmissions
- Notifications and toasts
- Settings and account states
- Tea, Corridor, Pool B, and long-tail surfaces

## Exit Criteria
- The full app uses one coherent Connexa verbal system.
- Lexicon violations are removed from all user-facing surfaces except explicitly technical contexts.
- Blueprint copy is implemented consistently in notifications, empty states, toasts, onboarding, and match moments.
- Future regressions are catchable via a lightweight copy-check workflow.
