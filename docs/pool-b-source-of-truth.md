# Pool B Source Of Truth

This document maps MVP Pool B V2 features to blueprint intent and implementation owners.

## Blueprint Sources
- Study pooling architecture: `/Users/shivamvishwekar/Documents/connexa-codex/CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-study-pooling-blueprint.html`
- Borrowed ideas modules: `/Users/shivamvishwekar/Documents/connexa-codex/CONNEXA (CLASSFIED) BLUEPRINTS/pool-b/connexa-pool-b-borrowed-ideas-blueprint.html`

## Runtime Theme Guardrails
- Canonical token source: `src/app/globals.css`
- Icon grammar: `src/components/icons/discover-b-icons.tsx`, `src/components/icons/nav-icons.tsx`
- Typography lock: `Cormorant Garamond`, `DM Sans`, `DM Mono`

## MVP Mapping (PB-001 to PB-009)

### PB-001 Source mapping doc
- Blueprint intent: define architecture and behavioral source sections before coding.
- Implementation owner files:
  - `docs/pool-b-source-of-truth.md`

### PB-002 Pool V2 schema
- Blueprint intent:
  - 2-4 member pool primitives.
  - pool-private accountability data.
  - role and streak state.
- Implementation owner files:
  - `supabase/migrations/20260228150000_pool_b_v2_mvp.sql`

### PB-003 Pool lifecycle APIs
- Blueprint intent:
  - forming/active/resting/closed lifecycle.
  - strict member-only access.
- Implementation owner files:
  - `src/app/api/pool-b/pools/route.ts`
  - `src/app/api/pool-b/pools/[id]/route.ts`
  - `src/app/api/pool-b/pools/[id]/join/route.ts`
  - `src/app/api/pool-b/pools/[id]/leave/route.ts`
  - `src/app/api/pool-b/pools/[id]/role/route.ts`
  - `src/app/api/pool-b/pools/[id]/charter/route.ts`

### PB-004 Pool room shell UI
- Blueprint intent:
  - calm glass room with member strip and state chips.
- Implementation owner files:
  - `src/app/(app)/pool-b/page.tsx`
  - `src/app/(app)/pool-b/pool-b-room.module.css`

### PB-005 Pool-native sessions
- Blueprint intent:
  - declaration -> active focus -> reflection closure.
- Implementation owner files:
  - `src/app/api/pool-b/sessions/route.ts`
  - `src/app/api/pool-b/sessions/[id]/action/route.ts`
  - `src/app/(app)/pool-b/page.tsx`

### PB-006 Charter gate
- Blueprint intent:
  - 3-question unlock before normal pool operations.
- Implementation owner files:
  - `src/app/api/pool-b/pools/[id]/charter/route.ts`
  - `src/app/(app)/pool-b/page.tsx`

### PB-007 Roles and assignment
- Blueprint intent:
  - `anchor`, `scout`, `timekeeper`, `floater` as visible and enforceable roles.
- Implementation owner files:
  - `supabase/migrations/20260228150000_pool_b_v2_mvp.sql`
  - `src/app/api/pool-b/pools/[id]/role/route.ts`
  - `src/app/(app)/pool-b/page.tsx`

### PB-008 Presence and focus
- Blueprint intent:
  - private light-on state in active sessions.
- Implementation owner files:
  - `src/app/api/pool-b/sessions/[id]/presence/route.ts`
  - `src/app/(app)/pool-b/page.tsx`

### PB-009 Shared streak + flame states
- Blueprint intent:
  - shared pool streak and at-risk language.
- Implementation owner files:
  - `supabase/migrations/20260228150000_pool_b_v2_mvp.sql`
  - `src/lib/pool-b.ts`
  - `src/app/api/pool-b/pools/[id]/route.ts`
  - `src/app/(app)/pool-b/page.tsx`

## Safety and Copy Constraints
- Pool B copy must use corridor language (`pool`, `signal`, `light`, `corridor`) and avoid shame framing.
- No public member ranking.
- All accountability data remains pool-private under RLS.
