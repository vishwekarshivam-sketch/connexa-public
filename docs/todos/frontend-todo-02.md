# Frontend TODO 02 (App Screens: Discover, Matches, Chat)

## Brief Update (2026-03-02)
- Main app shell and pages (`discover`, `matches`, `chat`, `settings`) are present.
- Status/pool behavior alignment across screens needs explicit verification.

## TODO
- [ ] Verify consistent profile/pool state rendering across app tabs.
  - Directory: `src/app/(app)/`
  - Files to change: `src/app/(app)/discover/page.tsx`, `src/app/(app)/matches/page.tsx`, `src/app/(app)/chat/page.tsx`, `src/app/(app)/layout.tsx`
  - Done when: all tabs use the same profile/pool status mapping and no contradictory labels/actions appear.

- [ ] Add UI states for chat loading, no matches, and API failure fallback.
  - Directory: `src/app/(app)/chat/` and `src/app/(app)/matches/`
  - Files to change: `src/app/(app)/chat/page.tsx`, `src/app/(app)/chat/[matchId]/page.tsx`, `src/app/(app)/matches/page.tsx`
  - Done when: users see clear loading skeletons, empty-state CTA, and retry/fallback UI on failed fetches.

- [ ] Run responsive pass for navigation + content density on small screens.
  - Directory: `src/components/` and `src/app/`
  - Files to change: `src/components/BottomNav.tsx`, `src/app/globals.css`, `src/app/(app)/discover/page.tsx`, `src/app/(app)/matches/page.tsx`, `src/app/(app)/chat/page.tsx`
  - Done when: layout is usable at 320-390px widths with no clipped controls, horizontal overflow, or unreadable text blocks.
