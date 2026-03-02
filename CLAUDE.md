# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## What is Connexa

IIT Bombay-only social matching app (constrained to `25Bxxxx@iitb.ac.in` fresher emails) with:
- OTP-based auth via Supabase email OTP
- Three-step profile onboarding (photos → details → prompts)
- Two matching pools:
  - **Pool A** — weekend drop cadence, no-ghosting close flow
  - **Pool B** — study partner / corridor flow, immediate matches
- Matches list, real-time chat, privacy settings

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.1.6, App Router |
| UI | React 19, Tailwind v4 + custom CSS |
| Auth / DB / Storage / Realtime | Supabase |
| Language | TypeScript strict mode |
| Lint | ESLint 10 + `eslint-config-next` |

---

## Commands

```bash
npm install          # install deps
npm run dev          # dev server
npm run lint         # ESLint
npm run build        # production build (does NOT catch type errors — see caveat below)
npm run start        # serve production build
```

Pool B staging scripts (require env vars in `.env.local`):
```bash
./scripts/poolb-release/01-preflight.sh smoke
./scripts/poolb-release/03-staging-api-smoke.sh
```

---

## Environment Variables

`.env.local` minimum for app runtime:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # for /api/auth/user-exists
```

Pool B staging scripts additionally need:
```
STAGING_BASE_URL=
STAGING_USER_JWT=
STAGING_POOL_ID=
STAGING_PROJECT_REF=            # optional issuer check
SUPABASE_ACCESS_TOKEN=          # DB preflight modes
STAGING_DB_PASSWORD=
```

---

## Directory Map

```
src/
  app/
    page.tsx                          # landing screen
    layout.tsx                        # root layout
    globals.css                       # design tokens, global CSS, all keyframes
    (auth)/login/page.tsx             # OTP register + verify UI
    onboarding/
      photos/page.tsx                 # step 1: identity, DOB, zodiac photo constellation
      details/page.tsx                # step 2: dept / year / interests / bio
      prompts/page.tsx                # step 3: 3 prompts + answers → marks onboarding complete
    (app)/
      layout.tsx                      # 'use client'; renders BottomNav + SideNav
      discover/page.tsx               # Pool A discovery queue (starfield UI)
      matches/page.tsx
      chat/page.tsx                   # inbox
      chat/[matchId]/page.tsx         # thread + Pool A close flow
      profile/[id]/page.tsx
      settings/page.tsx
    api/
      auth/user-exists/route.ts
      pool-b/pools/[id]/boss/route.ts  # imports @/lib/pool-b-server (may be incomplete)
    auth/                             # Supabase auth callback
  middleware.ts                       # session refresh, route protection, onboarding redirects
  components/
    BottomNav.tsx                     # bottom nav + pool switch toggle + pool welcome overlay
    avatar/
    chat-intents/
    match-mode/
    mode-shift/
    routes/
    study-pooling/
    tea/
  lib/
    supabase/
      client.ts
      server.ts
      middleware.ts                   # currently empty
    pool-b-server.ts
    ai/
    api/
    avatar/
    match/
    moderation/
    realtime/
    study/
    tea/
    utils.ts
supabase/
  config.toml
  migrations/
scripts/
  poolb-release/
    01-preflight.sh
    03-staging-api-smoke.sh
```

---

## Route Protection (middleware.ts)

- Protected: `/discover`, `/matches`, `/chat`, `/settings`, `/onboarding/*`
- Unauthenticated → `/login`
- Authenticated + onboarding incomplete + hitting app route → `/onboarding/photos`
- Authenticated + onboarding complete + hitting `/onboarding/*` → `/discover`
- `/login` with active session → `/discover` or `/onboarding/photos`

---

## Data Model (key tables)

`profiles`, `profile_birthdates`, `likes`, `matches`, `messages`, `blocks`, `match_drop_runs`, `pool_a_weekend_assignments`, `compatibility_suggestions`

RPCs used by app: `auth_user_exists`, `auth_user_status`, `run_due_match_drops`, `close_pool_a_match`

Notable behaviors:
- `enforce_iitb_email` DB trigger enforces fresher email format
- Profiles created only for confirmed auth users
- Pool A weekend drops via `pg_cron`
- Cleanup job removes unverified auth users older than 24h

---

## UI / CSS Conventions

- Design tokens are CSS custom properties in `globals.css` (`:root`): `--maroon`, `--gold`, `--cream`, `--warm-white`, `--border`, etc.
- Font stack: DM Sans (body), DM Serif Display (`.font-serif`), Cormorant Garamond (`.font-display-premium`), Caveat (`.font-handwritten`)
- Mobile-first, max-width 430px shell, safe-area bottom padding via `.pb-safe`
- Many screens use inline style objects for nuanced visual control — this is intentional
- Pool A: universe/starfield aesthetic. Pool B: corridor aesthetic
- Connexa has proprietary voice — do not rename: `pulse`, `orbit`, `signals`, `lens`, `corridor`, `tea`, `anchor`, `floater`, etc.

---

## Critical Caveats

- **`typescript.ignoreBuildErrors: true`** — `npm run build` passes even with type errors. Run `npm run lint` intentionally.
- **`src/lib/supabase/middleware.ts` is empty** — not a mistake.
- **`src/app/api/pool-b/.../boss/route.ts` imports `@/lib/pool-b-server`** — treat Pool B server code as potentially incomplete.
- Pool A and Pool B are semantically distinct — never conflate their labels, routes, or close flows.
- Auth email format must stay consistent across: login page frontend validation → `/api/auth/user-exists` → `enforce_iitb_email` DB trigger.

---

## Verification Workflow

1. `npm run lint`
2. `npm run build` (surface bundler errors; does NOT catch TS errors)
3. Manual browser check of affected screen(s)
4. If touching auth/onboarding/matching: verify key route redirects and DB writes
5. If touching Pool B APIs: run preflight + smoke with staging env

When shipping DB changes: create a new idempotent migration — never mutate existing migration files.

---

## Hard Rules (from persistent memory)

**Auth / OTP — never touch:**
- `src/app/(auth)/` — entire folder
- `src/app/api/auth/` — all auth API routes
- `src/app/auth/` — auth callback
- `supabase/templates/magic_link.html`
- `supabase/config.toml` — `[auth]` section

**Design / voice — never change without explicit approval:**
- Nav labels, route names, screen titles
- Colors, typography, spacing, design tokens
- Copy, microcopy, proprietary Connexa terminology

**Deployments:**
- Before any `vercel --prod`: audit `git diff HEAD --name-only`. Auth files in dirty tree = STOP.
