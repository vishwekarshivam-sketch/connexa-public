# Pool B Implementation TODO (Blueprint-Driven)

## A) Source Design Analysis

### Visual DNA Summary
- Core look: dark astronomical corridor (`--void/#09080c`, `--base/#0d0c11`) with layered radial gradients + grain overlay.
- Surface system: glass cards (`rgba(255,255,255,0.055)` + thin borders + top shine + deep soft shadow).
- Accent logic: sage is primary Pool B action color; gold/aqua/lavender/rose/filament are semantic accents.
- Radius language: rounded-soft system (`6/12/16/20/26/100` in app; blueprints vary slightly but match intent).
- Density: information-rich cards with micro-labels and thin divider rhythm.

### Typography Breakdown
- Primary display: `Cormorant Garamond` (hero/section/card titles, italic emphasis).
- Body: `DM Sans` lightweight (300/400 dominant).
- Micro labels/data: `DM Mono` uppercase, high letter-spacing.
- Existing app aligns broadly, but still mixes legacy families and inconsistent heading scale.

### Grid and Spacing Logic
- Blueprint content width ~`1060–1080px` desktop docs, but product UI should retain mobile shell (`max-width: 430px`) with same token rhythm.
- Spacing cadence is consistent 4/8/12/16/20/24/32/40+.
- Reusable compositional patterns: dual-column explanation blocks, stacked implementation steps, compact status pills.

### Hierarchy Model
- First read: emotional headline and corridor language.
- Second read: functional cards (actions, metrics, states).
- Third read: implementation granularity (data model, edge-case copy, behavior constraints).
- CTAs are subdued and contextual, not loud/primary-button heavy.

### Motion Language
- Easing: smooth-out and spring-like curves (`cubic-bezier(0.16,1,0.3,1)`, `cubic-bezier(0.34,1.4,0.64,1)`).
- Durations: micro ~120ms, fast ~220ms, mid ~380ms, scene ~600ms+.
- Motion tone: ambient and informative, never gamified-chaotic.

## B) Extracted System Rules

- Use Pool B theme tokens from `src/app/globals.css` as canonical runtime source.
- Preserve typography stack: `Cormorant Garamond` + `DM Sans` + `DM Mono` only for Pool B surfaces.
- Keep corridor language in all copy (`light`, `corridor`, `pool`, `signal`) and avoid punitive wording.
- Icons must remain custom line-SVG grammar (terminal dots + anchor dots); avoid emoji as product UI icons.
- Keep glass treatment consistent: no hard flat cards in new Pool B features.
- Respect privacy constraints from blueprints: pool-private accountability, no public leaderboard behavior.

## C) New Screen/Feature Implementation Plan (Step-by-Step)

## Current Status (today)
- `DONE`: Blueprint files copied into repo:
  - `CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-borrowed-ideas-blueprint.html`
  - `CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-study-pooling-blueprint.html`
- `DONE`: Pool B visual token baseline exists in `src/app/globals.css`.
- `DONE`: Custom icon system exists (`src/components/icons/nav-icons.tsx`, `src/components/icons/discover-b-icons.tsx`).
- `PARTIAL`: Discover-B corridor matching/knock flow exists.
- `PARTIAL`: 1:1 study sessions exist (`study_pool_sessions`, checkpoints, presence, rematch, lobbies).
- `MISSING`: True pool architecture (2-4 members), pool lifecycle, streaks, charter, boss, weekly rituals, and weekly analytics tables.

## Execution TODO (real backlog)

1. Lock blueprint sources and implementation guardrails.  
Effort: `0.5 day`
- Treat study-pooling blueprint as architecture source-of-truth (schema + phases).
- Treat borrowed-ideas blueprint as behavior/modules source-of-truth (7 features).
- Add a short `docs/pool-b-source-of-truth.md` mapping each feature to source file sections.

2. Build Pool B V2 data model (new tables + RLS + indexes).  
Effort: `2-3 days`
- Add migrations for `study_pools`, `pool_members`, `pool_sessions` (new pooled sessions), `pool_doubts`, `pool_signals`, `pool_weekly_stats`, `pool_bosses`.
- Keep existing `study_pool_sessions` live as legacy dyad flow; do not break current chat flow.
- Add triggers for pool health/streak updates.

3. Add domain services and API routes for pool lifecycle.  
Effort: `2-3 days`
- APIs: create pool, join/leave pool, assign role, start/close session, post declaration/reflection, create/update boss, signal drop/join.
- Add strict authorization: only pool members can read/update pool-private entities.

4. Ship Phase 1 UX: Minimum Viable Pool (from study-pooling blueprint).  
Effort: `3-4 days`
- Screens: pool card, pool room shell, session start/accept flow, member list, basic session log.
- Use existing chat shell style + corridor variants for visual continuity.

5. Ship Phase 2 UX: Structure + accountability primitives.  
Effort: `4-5 days`
- Pool charter modal (3-question unlock).
- Roles (`anchor/scout/timekeeper/floater`) with visible role chips.
- Per-pool contribution trace (members-only).
- Light-on focus indicator + private session presence.

6. Ship Borrowed Idea modules (priority order).  
Effort: `8-10 days`
- `P0`: Silent co-presence + intent declaration + session reflection.
- `P0`: Shared streak + flame states + at-risk warning copy.
- `P1`: Named pool identity + role-earned titles.
- `P1`: Weekly aggregate visualization (pool-total only; no member ranking).
- `P1`: Monday declaration + Sunday reflection loop.
- `P2`: Corridor Boss challenge and wins archive.

7. Upgrade Discover-B to pool-native discovery (signals + conversions).  
Effort: `3-4 days`
- Add Signal Drop board (`pool_signals`, 24h TTL).
- Add conversion path from signal -> corridor pool creation.
- Add exam-surge contextual prompts.

8. Add scheduled jobs/cron and analytics instrumentation.  
Effort: `1.5-2.5 days`
- Cron jobs: daily streak-risk check, weekly stats aggregation, Monday/Sunday ritual nudges.
- Track north-star metric: sessions logged per active user/week.

9. Copywriting and icon/theming QA pass.  
Effort: `1-1.5 days`
- Replace non-corridor phrasing in all new Pool B surfaces.
- Ensure icon usage follows custom Connexa SVG set only.
- Validate color-contrast on all chips/labels in pool states.

10. Rollout safety + migration plan.  
Effort: `1 day`
- Feature flags for V2 pool flows.
- Legacy dyad session fallback while V2 stabilizes.
- Data migration/backfill where needed (optional, not blocking launch).

## Total Estimate
- Core shippable V2 (Phases 1-2 + top borrowed ideas): `~16-22 engineering days`.
- Full blueprint coverage including boss/surge intelligence: `~22-31 engineering days`.

## Blueprint to Follow for Theme, Palette, Logos, Icons

- Theme + spacing + typography: follow both new Pool B blueprints first, then harmonize with `src/app/globals.css`.
- Color palette (canonical runtime): use `globals.css` token names/values (`--void`, `--base`, `--star-gold`, `--sage`, `--aqua`, `--lavender`, `--rose`, `--filament`, `--t1..t4`).
- Logos/branding: use Connexa typographic wordmark style (`Cormorant Garamond` italic treatment); do not use external app emoji logos in product UI.
- Icons: use `src/components/icons/nav-icons.tsx` and `src/components/icons/discover-b-icons.tsx` grammar as canonical; do not mix in third-party icon packs for Pool B core flows.

## D) Consistency Checklist

- [ ] Spacing scale matches token rhythm across new Pool B screens.
- [ ] Typography strictly uses Cormorant/DM Sans/DM Mono triad.
- [ ] Glass/elevation treatment is consistent with existing Pool B surfaces.
- [ ] Copy uses corridor-safe language and avoids shame framing.
- [ ] No public leaderboard-style member comparison introduced.
- [ ] Icons follow existing Connexa SVG grammar only.
- [ ] New tables/APIs enforce pool-member-only access where required.
