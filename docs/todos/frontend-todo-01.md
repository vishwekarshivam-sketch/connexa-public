# Frontend TODO 01 (Onboarding Flow)

## Brief Update (2026-03-02)
- Onboarding photos page redesign and new typography landed recently.
- Core onboarding routes are in place; UX polish and validation coverage remain.

## TODO
- [ ] Add loading/empty/error states across onboarding steps.
  - Directory: `src/app/onboarding/`
  - Files to change: `src/app/onboarding/details/page.tsx`, `src/app/onboarding/prompts/page.tsx`, `src/app/onboarding/photos/page.tsx`
  - Done when: each step has explicit loading UI, empty-state guidance, and recoverable error UI.

- [ ] Tighten client-side validation messaging for prompts/details forms.
  - Directory: `src/app/onboarding/`
  - Files to change: `src/app/onboarding/details/page.tsx`, `src/app/onboarding/prompts/page.tsx`
  - Done when: validation messages are specific per field, non-blocking until submit, and consistent in style/tone.

- [ ] Add route-level tests for onboarding step transitions.
  - Directory: `src/app/onboarding/`
  - Files to change: `src/app/onboarding/details/page.tsx`, `src/app/onboarding/prompts/page.tsx`, `src/app/onboarding/photos/page.tsx`, `src/app/onboarding/onboarding-flow.test.tsx` (create if missing)
  - Done when: tests cover valid forward navigation, blocked navigation on invalid input, and resume behavior after refresh.
