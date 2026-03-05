# GEMINI.md - Connexa Project Context

## Project Overview
**Connexa** is an exclusive social matching application for IIT Bombay students, currently restricted to the fresher batch (`25Bxxxx@iitb.ac.in`). It facilitates trusted on-campus discovery through a structured onboarding process and two distinct matching pools.

### Core Features
- **OTP-based Authentication:** Secure sign-in using Supabase email OTP (no magic links).
- **Three-Step Onboarding:**
  1. **Photos:** Identity, DOB, and zodiac-driven photo constellation.
  2. **Details:** Department, year, interests, and bio.
  3. **Prompts:** Selection of 3 personality prompts and answers.
- **Dual Matching Pools:**
  - **Pool A:** Weekend drop cadence with a "no-ghosting" close flow. Features a Starfield/Universe aesthetic.
  - **Pool B:** Immediate matching for study partners and corridor flow. Features a Corridor/Warmth aesthetic.
- **Real-time Interaction:** Integrated chat using Supabase Realtime and privacy-centric settings.

## Technical Stack
- **Framework:** Next.js 16.1.6 (App Router)
- **Library:** React 19.2.3
- **Styling:** Tailwind CSS v4 + Custom CSS (CSS Variables)
- **Backend/Auth/Database:** Supabase (PostgreSQL, Auth, Realtime, Storage)
- **Language:** TypeScript (Strict Mode)
- **Testing:** Vitest

## Key Commands
- `npm run dev`: Start the development server.
- `npm run build`: Create a production build (**Note:** ignores TypeScript errors by configuration).
- `npm run lint`: Run ESLint checks (Mandatory for verifying type safety before deployment).
- `npm test`: Execute Vitest test suite.
- `npm run start`: Serve the production build.
- `npm run notifications:preflight`: Run notification preflight checks.

## Architecture & Directory Structure
- `src/app/`: Next.js App Router pages and layouts.
  - `(auth)/`: Authentication routes (login, OTP).
  - `onboarding/`: Three-step onboarding flow.
  - `(app)/`: Core application routes (discover, matches, chat, profile, settings).
- `src/components/`: Reusable UI components.
  - `BottomNav.tsx`: Primary navigation with pool switching logic.
- `src/lib/`: Core logic, Supabase clients, and utility functions.
  - `supabase/`: Server, client, and middleware configurations.
  - `feature-flags.ts`: Rollout and global toggle logic for Pool B.
- `src/middleware.ts`: Handles route protection, session refresh, and onboarding redirection.
- `supabase/`: Database migrations, configuration, and email templates.
- `scripts/`: Staging and preflight scripts for releases.

## Development Conventions
- **Mobile-First Design:** The application shell is optimized for a maximum width of 430px. Use `.pb-safe` for bottom padding.
- **Design Tokens:** Utilize CSS variables defined in `src/app/globals.css` (e.g., `--maroon`, `--gold`, `--star-gold`).
- **Proprietary Terminology:** Adhere to project-specific terms: *pulse*, *orbit*, *signals*, *lens*, *corridor*, *tea*, *anchor*, *floater*.
- **Pool Integrity:** Never conflate Pool A and Pool B logic, routes, or UI labels. They are semantically and visually distinct.
- **Database Migrations:** All schema changes must be idempotent and provided as new migration files in `supabase/migrations/`.
- **TypeScript & Linting:** Since `next.config.mjs` ignores build errors, always run `npm run lint` to ensure code quality.

## Route Protection Logic (`middleware.ts`)
- **Protected Routes:** `/discover`, `/matches`, `/chat`, `/settings`, `/onboarding/*`.
- **Redirects:**
  - Unauthenticated -> `/login`
  - Authenticated + Incomplete Onboarding -> `/onboarding/photos`
  - Authenticated + Complete Onboarding + Hitting `/onboarding/*` -> `/discover`
  - `/login` + Active Session -> `/discover` or `/onboarding/photos`

## Critical Caveats
- **TypeScript Build Errors:** Ignored during `next build`. Manual linting is required.
- **Auth Hardening:** Do not modify the `(auth)` folder or Supabase email templates without explicit instruction.
- **Pool B Server Logic:** Code in `src/lib/pool-b-server.ts` or related API routes may be incomplete or under refactoring.
