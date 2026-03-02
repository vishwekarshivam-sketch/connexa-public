# Claude Code Onboarding: Connexa

Purpose: give Claude enough repo-specific context to make safe, high-signal changes quickly without rediscovering core assumptions every session.

## 1) WHAT: Project + Codebase Map

### Product summary
Connexa is an IIT Bombay-only social matching app (currently constrained to fresher emails in `25Bxxxx@iitb.ac.in` format) with:
- OTP-based auth via Supabase email OTP.
- Profile onboarding (identity/photos, details, personality prompts).
- Discover flow with two matching pools:
  - Pool A: Weekend drop workflow.
  - Pool B: Study partner flow (can produce immediate matches).
- Matches list and chat.
- Settings/privacy toggles.

### Runtime stack
- Framework: Next.js App Router (`next@16.1.6`)
- UI: React (`react@19.2.3`), Tailwind v4 + custom CSS
- Auth/DB/Storage/Realtime: Supabase
- Language: TypeScript strict mode (`strict: true`)
- Lint: ESLint 10 + `eslint-config-next`

### High-level directory map
- `src/app/`
  - `page.tsx`: landing screen.
  - `(auth)/login/page.tsx`: register/login + OTP verification UI.
  - `onboarding/photos/page.tsx`: Step 1 (identity, DOB, zodiac-driven photo constellation).
  - `onboarding/details/page.tsx`: Step 2 (dept/year/interests/bio).
  - `onboarding/prompts/page.tsx`: Step 3 (pick 3 prompts + answers, marks onboarding complete).
  - `(app)/discover/page.tsx`: discovery queue, weekend freeze logic, Pool A/B likes.
  - `(app)/matches/page.tsx`: matched users + quick navigation to profile/chat.
  - `(app)/chat/page.tsx`: inbox threads.
  - `(app)/chat/[matchId]/page.tsx`: chat detail + Pool A close flow.
  - `(app)/profile/[id]/page.tsx`: public profile preview.
  - `(app)/settings/page.tsx`: privacy toggles and profile overview.
  - `api/auth/user-exists/route.ts`: backend account existence/confirmation checks.
  - `api/pool-b/pools/[id]/boss/route.ts`: Pool B boss challenge API.
- `src/middleware.ts`
  - Session refresh + route protection + onboarding redirects.
- `src/lib/supabase/`
  - `client.ts`, `server.ts`, `middleware.ts`.
- `src/components/BottomNav.tsx`
- `supabase/`
  - `config.toml`, `migrations/*`, templates.
- `scripts/poolb-release/`
  - preflight and staging API smoke scripts.

### Data model + DB behavior (from migrations)
Core tables:
- `profiles`
- `profile_birthdates`
- `likes`
- `matches`
- `messages`
- `blocks`
- weekend-drop support tables (`match_drop_runs`, `pool_a_weekend_assignments`, `compatibility_suggestions`)

Notable DB behaviors:
- Email restrictions enforced via trigger function `enforce_iitb_email` (freshers format now).
- Profiles are created only for confirmed auth users.
- `likes` + mutual logic create matches (with pool awareness).
- Pool A weekend drop scheduling uses `pg_cron`.
- Cleanup job removes unverified auth users older than 24h.
- RPCs used by app:
  - `auth_user_exists`
  - `auth_user_status`
  - `run_due_match_drops`
  - `close_pool_a_match`

## 2) WHY: Product + System Intent

### Product intent
Connexa is optimized for trusted, on-campus discovery and conversation:
- Tight identity gate (`@iitb.ac.in`, now `25Bxxxx`) to prevent outside signups.
- Structured onboarding to improve profile quality before entering discovery.
- Two intentional pools:
  - Pool A balances quality and pacing (weekend drop cadence + no-ghosting close flow).
  - Pool B supports practical collaboration (study partner orientation).

### Architectural intent
- Heavy logic is pushed into Supabase policies/triggers/RPCs where possible.
- Middleware enforces auth/onboarding path integrity at navigation boundaries.
- Client components perform most UI orchestration with direct Supabase calls.
- Realtime chat uses Supabase Realtime + periodic polling for resilience.

### UX intent
- Mobile-first single-column shell (`body` max width ~430px).
- Distinctive premium visual language (warm maroon/gold palette, glassmorphism, serif display typography).
- Onboarding includes astronomy metaphor and animated constellation interactions.

## 3) HOW: Work Effectively in This Repo

### Prerequisites
- Node >= 18.17.0 (declared in `package.json`)
- npm (project currently uses `package-lock.json`)
- Supabase project/CLI for full backend workflows

### Environment variables (minimum app runtime)
Add to `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Needed for account status checks in API route:
- `SUPABASE_SERVICE_ROLE_KEY` (recommended)

Pool B release smoke scripts additionally use:
- `STAGING_BASE_URL`
- `STAGING_USER_JWT`
- `STAGING_POOL_ID`
- Optional for issuer check: `STAGING_PROJECT_REF`
- For DB preflight modes: `SUPABASE_ACCESS_TOKEN`, `STAGING_DB_PASSWORD`

### Core commands
- Install deps: `npm install`
- Dev server: `npm run dev`
- Lint: `npm run lint`
- Production build: `npm run build`
- Start built app: `npm run start`

Pool B staging helper scripts:
- Preflight: `./scripts/poolb-release/01-preflight.sh smoke`
- Staging API smoke: `./scripts/poolb-release/03-staging-api-smoke.sh`

### Route/access control model
Implemented in `src/middleware.ts`:
- Protected routes: `/discover`, `/matches`, `/chat`, `/settings`, `/onboarding/*`.
- Unauthenticated users hitting protected routes are redirected to `/login`.
- Authenticated users are redirected by onboarding status:
  - not completed -> onboarding flow
  - completed -> app routes
- `/login` auto-redirects if user already authenticated.

### Auth constraints to preserve
- Email format must remain aligned across frontend + backend + DB trigger:
  - frontend validation in login page
  - backend validation in `/api/auth/user-exists`
  - DB trigger `enforce_iitb_email`
- OTP flow expects numeric code verification and lane-aware handling.

### Data and matching semantics to preserve
- Pool A and Pool B are not interchangeable:
  - UI labels, matching behavior, and closure semantics differ.
- `run_due_match_drops` is invoked in key pages; do not remove casually.
- Pool A closed chats should prevent further sends and show explicit reason.

### UI/CSS conventions
- Global design tokens and utility classes live in `src/app/globals.css`.
- Many screens use inline style objects for nuanced visual control.
- Keep mobile-first assumptions (safe areas, bottom nav, narrow shell) intact.

### Expected verification workflow for changes
For most tasks:
1. Run `npm run lint`.
2. Run `npm run build` for production path confidence.
3. Manually verify impacted screen(s) in browser.
4. If touching auth/onboarding/matching, verify key route redirects and DB writes.
5. If touching Pool B APIs, run preflight + smoke script with staging env.

### Known caveats (important for Claude)
- `next.config.mjs` has `typescript.ignoreBuildErrors: true`.
  - Build can pass despite type errors. Run lint/type checks intentionally; do not trust build alone.
- `src/lib/supabase/middleware.ts` currently exists but is empty.
- `src/app/api/pool-b/pools/[id]/boss/route.ts` imports `@/lib/pool-b-server`, but that file is not present in current `src/lib` tree.
  - Treat Pool B server code as potentially incomplete/refactoring-in-progress.

### Safe editing strategy
- Prefer focused, localized edits; avoid broad visual rewrites unless requested.
- When changing auth or onboarding logic, trace all three layers:
  - frontend page logic
  - middleware redirects
  - Supabase SQL constraints/policies
- If editing DB behavior, create idempotent migrations rather than mutating old migration files.

## 4) Quick Task Playbooks for Claude

### Add/modify a UI screen
1. Check if screen is under `(auth)`, `onboarding`, or `(app)` route group.
2. Reuse existing design vocabulary from `globals.css` and nearby pages.
3. Ensure bottom nav behavior is preserved for `/chat/[matchId]` detail screens.
4. Validate mobile layout at narrow width.

### Change auth/login behavior
1. Update login page flow.
2. Update `/api/auth/user-exists` if account state logic changes.
3. Verify middleware redirect behavior still matches desired path rules.
4. Confirm Supabase trigger/RPC assumptions remain valid.

### Change matching behavior
1. Identify whether Pool A, Pool B, or both.
2. Keep DB constraints and UI labels consistent with pool semantics.
3. Verify discover, matches, and chat pages still agree on status/pool behavior.
4. If SQL logic changes, ship via new migration.

## 5) Definition of Done for Claude PRs
- Feature/bug behavior works on affected screens.
- No regression in auth gating and onboarding redirects.
- Lint passes (and any additional checks requested).
- Any new env vars, scripts, or migration steps are documented.
- Change notes explicitly mention affected pool (`A`, `B`, or both) when relevant.
