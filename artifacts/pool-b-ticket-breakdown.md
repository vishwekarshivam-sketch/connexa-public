# Pool B Blueprint Ticket Breakdown (Stepwise)

## Blueprint Directory (Source Files)
- Blueprint directory: `/Users/shivamvishwekar/Documents/connexa-codex/CONNEXA (CLASSFIED) BLUEPRINTS/pool-b`
- Borrowed ideas blueprint: `/Users/shivamvishwekar/Documents/connexa-codex/CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-borrowed-ideas-blueprint.html`
- Study pooling blueprint: `/Users/shivamvishwekar/Documents/connexa-codex/CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-study-pooling-blueprint.html`

## Design-System Rules (Pool B, enforce for all tickets)

### Theme and Palette
- Use `src/app/globals.css` Pool B tokens as runtime source of truth.
- Core tokens: `--void`, `--base`, `--lift`, `--raised`, `--float`, `--star-gold`, `--sage`, `--aqua`, `--lavender`, `--rose`, `--filament`, `--t1..t4`.
- Preserve dark atmospheric background + grain/ambient layers for Pool B screens.

### Typography
- Display/headlines: `Cormorant Garamond`.
- Body/UI copy: `DM Sans`.
- Metadata/chips/eyebrows/timestamps: `DM Mono` uppercase + letter-spacing.
- No additional font families in Pool B core flows.

### Spacing, Radius, Elevation
- Use token rhythm: `4/8/12/16/20/24/32/40/48/64+`.
- Radius system: `--r1..--r6` only.
- Cards use glass treatment (`--glass-bg`, `--glass-border`, top shine, soft deep shadow).

### Iconography and Branding
- Use existing Connexa custom SVG grammar only:
  - `src/components/icons/nav-icons.tsx`
  - `src/components/icons/discover-b-icons.tsx`
- No third-party icon pack for primary Pool B actions.
- Use Connexa wordmark style; do not use external brand logos/emoji as product UI icons.

### Motion and Interaction
- Easing: `--ease-out`, `--ease-spring`, `--ease-glass`.
- Duration bands: micro/fast/mid/slow tokens from globals.
- Motion should be ambient + informative, not flashy.

### Copy and Behavioral Safety
- Must use corridor language conventions ("light", "corridor", "pool", "signal").
- Never introduce shame copy or public leaderboard/member ranking behavior.
- Accountability visuals remain pool-private unless explicitly designed otherwise.

## Step 0: Baseline
Status: `DONE`
- Blueprint files copied into repo under `CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/`.
- Master plan created in `artifacts/pool-b-implementation-todo.md`.

## Step 1: Foundation Tickets (must ship first)

### PB-001 — Source-of-truth mapping doc
Priority: `P0`  
Estimate: `0.5 day`  
Depends on: none
- Scope:
  - Create `docs/pool-b-source-of-truth.md`.
  - Map each feature to blueprint section + app module.
- Acceptance criteria:
  - Every feature below has exact blueprint source mapping.
  - Theme/icon/copy rules are documented and non-ambiguous.

### PB-002 — Pool B V2 schema migration
Priority: `P0`  
Estimate: `2-3 days`  
Depends on: PB-001
- Scope:
  - Add tables: `study_pools`, `pool_members`, `pool_sessions`, `pool_doubts`, `pool_signals`, `pool_weekly_stats`, `pool_bosses`.
  - Add indexes + RLS + triggers for streak/health updates.
  - Keep legacy `study_pool_sessions` working.
- Acceptance criteria:
  - Migrations apply cleanly.
  - RLS blocks non-members from pool-private data.
  - Existing dyad session flow remains functional.

### PB-003 — Pool lifecycle APIs
Priority: `P0`  
Estimate: `2-3 days`  
Depends on: PB-002
- Scope:
  - APIs for create/join/leave pool, role assignment, pool state transitions.
  - APIs for pooled session start/close + attendance.
- Acceptance criteria:
  - API contracts documented.
  - Auth + pool-member authorization enforced.
  - Basic integration tested with seeded data.

## Step 2: MVP Pool Experience

### PB-004 — Pool room shell UI
Priority: `P0`  
Estimate: `2 days`  
Depends on: PB-003
- Scope:
  - Pool card, room header, member strip, session state block.
  - Reuse existing Connexa glass + corridor theme tokens.
- Acceptance criteria:
  - Mobile layout stable at app width.
  - Visual language matches Pool B discover/chat style.

### PB-005 — Session flow (pool-native)
Priority: `P0`  
Estimate: `2 days`  
Depends on: PB-004
- Scope:
  - Start session modal (intent declaration).
  - Member join states + close/reflection flow.
- Acceptance criteria:
  - Session lifecycle transitions valid end-to-end.
  - Reflections stored and retrievable.

## Step 3: Accountability Structure

### PB-006 — Pool charter unlock
Priority: `P0`  
Estimate: `1 day`  
Depends on: PB-004
- Scope:
  - 3-question charter gate before full pool unlock.
- Acceptance criteria:
  - New pool cannot fully activate before charter completion.
  - Charter answers saved per pool.

### PB-007 — Role system + contribution trace
Priority: `P1`  
Estimate: `2 days`  
Depends on: PB-003, PB-004
- Scope:
  - Roles: `anchor/scout/timekeeper/floater`.
  - Per-member contribution stats visible only inside pool.
- Acceptance criteria:
  - Roles shown in UI + persisted in DB.
  - Contribution metrics are pool-private.

### PB-008 — Light-on presence + focus states
Priority: `P1`  
Estimate: `1.5 days`  
Depends on: PB-005
- Scope:
  - In-session light/focus state propagated to relevant surfaces.
- Acceptance criteria:
  - Presence updates are realtime.
  - Non-members do not see pool-sensitive context.

## Step 4: Borrowed Ideas Feature Pack

### PB-009 — Shared streak + flame states
Priority: `P0`  
Estimate: `2 days`  
Depends on: PB-002, PB-005
- Scope:
  - Daily streak logic and states: dim/warm/bright/blaze.
  - At-risk warning window + safe copy.
- Acceptance criteria:
  - Streak update rules match blueprint.
  - At-risk and reset behaviors tested.

### PB-010 — Weekly aggregate analytics (safe comparison)
Priority: `P1`  
Estimate: `2 days`  
Depends on: PB-002, PB-005
- Scope:
  - Pool weekly totals + subject breakdown.
  - No member-to-member ranking.
- Acceptance criteria:
  - Weekly stats pipeline works.
  - UI shows aggregate-only comparisons.

### PB-011 — Monday declaration / Sunday reflection
Priority: `P1`  
Estimate: `1.5 days`  
Depends on: PB-005
- Scope:
  - Weekly commitment capture + reflection outcome.
- Acceptance criteria:
  - Declaration and reflection persisted by week.
  - Reflection prompt only when declaration exists.

### PB-012 — Named identity + earned titles
Priority: `P1`  
Estimate: `1 day`  
Depends on: PB-004, PB-007
- Scope:
  - Pool naming and role/title visuals.
- Acceptance criteria:
  - Naming constraints enforced.
  - Title display integrated into pool header/member cards.

### PB-013 — Corridor Boss challenge
Priority: `P2`  
Estimate: `2-3 days`  
Depends on: PB-002, PB-005, PB-007
- Scope:
  - Boss creation, task progress, defeat/expiry, wins archive.
- Acceptance criteria:
  - Max one active boss per pool.
  - Boss outcome archived and visible in wins history.

## Step 5: Discovery Expansion

### PB-014 — Signal Drop board
Priority: `P1`  
Estimate: `2 days`  
Depends on: PB-002
- Scope:
  - Create/view/join signal cards with expiry.
- Acceptance criteria:
  - TTL expiry enforced.
  - Discover-B renders active signals in realtime.

### PB-015 — Signal → pool conversion flow
Priority: `P1`  
Estimate: `1.5 days`  
Depends on: PB-014, PB-003
- Scope:
  - Convert successful signal participation into corridor pool formation.
- Acceptance criteria:
  - Conversion path is one-tap from accepted signal context.
  - Membership + initial state created correctly.

## Step 6: Automation + Metrics + QA

### PB-016 — Scheduled jobs (cron)
Priority: `P0`  
Estimate: `1.5 days`  
Depends on: PB-009, PB-010, PB-011
- Scope:
  - Daily streak risk job.
  - Weekly stats aggregation job.
  - Monday/Sunday ritual nudge jobs.
- Acceptance criteria:
  - Jobs run with expected timezone behavior.
  - Duplicate notifications prevented.

### PB-017 — North-star metrics instrumentation
Priority: `P0`  
Estimate: `1 day`  
Depends on: PB-005
- Scope:
  - Track sessions logged per active user/week + survival at day 14.
- Acceptance criteria:
  - Dashboard query validated against production-like data.

### PB-018 — Copy, theme, icon compliance pass
Priority: `P0`  
Estimate: `1 day`  
Depends on: all UI tickets
- Scope:
  - Corridor-safe wording audit.
  - Token and icon grammar consistency check.
- Acceptance criteria:
  - No banned language patterns in Pool B surfaces.
  - No third-party icon pack usage in core Pool B flows.

## Suggested Execution Order
1. `PB-001` → `PB-002` → `PB-003`
2. `PB-004` + `PB-005` + `PB-006`
3. `PB-007` + `PB-008` + `PB-009`
4. `PB-010` + `PB-011` + `PB-012`
5. `PB-014` + `PB-015`
6. `PB-013`
7. `PB-016` + `PB-017` + `PB-018`

## Delivery Targets
- Milestone A (MVP usable): through `PB-009`
- Milestone B (behavior system complete): through `PB-012`
- Milestone C (full blueprint depth): through `PB-018`
