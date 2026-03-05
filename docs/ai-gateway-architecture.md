# Connexa AI Gateway Architecture (Groq + Supabase Edge)

## Folder Structure

- `src/lib/ai/types.ts`
  - Shared contracts for all AI methods and metadata.
- `src/lib/ai/client.ts`
  - Provider-agnostic gateway used by app APIs.
  - Uses `AI_EXECUTION_MODE=edge|direct`.
- `src/lib/ai/edge.ts`
  - Supabase Edge Function invoker.
- `src/lib/ai/providers/groq.ts`
  - Direct Groq adapter implementation.
- `src/lib/ai/services/moderation.ts`
  - Tea moderation with local heuristic guardrails + AI fallback.
- `src/lib/ai/services/conversation-quality.ts`
  - Route-unlock scorer with safe fallback.
- `src/lib/ai/services/match-ranking.ts`
  - Consent-aware match ranking with manual fallback.
- `src/lib/ai/services/avatar-traits.ts`
  - Avatar trait generation with preset fallback.

## Supabase Edge Functions

- `supabase/functions/ai-moderate-tea/index.ts`
- `supabase/functions/ai-conversation-quality/index.ts`
- `supabase/functions/ai-rank-matches/index.ts`
- `supabase/functions/ai-avatar-traits/index.ts`

These host Groq calls close to the data plane and keep Next route handlers thin.

## Interface You Asked For

All provider calls are hidden behind these methods:

- `moderateTeaContent()`
- `scoreConversationQuality()`
- `rankMatches()`
- `generateAvatarTraits()`

Swapping providers later is isolated to:

- `src/lib/ai/providers/<new-provider>.ts`
- one line in `src/lib/ai/client.ts` provider initialization.

## Runtime Mode

- `AI_EXECUTION_MODE=edge` (default): use Supabase Edge Functions, fallback to direct provider if edge fails.
- `AI_EXECUTION_MODE=direct`: call provider directly from app backend.

## Deploy Edge Functions

```bash
supabase functions deploy ai-moderate-tea
supabase functions deploy ai-conversation-quality
supabase functions deploy ai-rank-matches
supabase functions deploy ai-avatar-traits
```

Set secrets for the project:

```bash
supabase secrets set GROQ_API_KEY=... GROQ_MODEL=llama-3.3-70b-versatile
```

## Wired Endpoint

`POST /api/tea/post` now uses the gateway:

- `block` -> reject + strike escalation
- `review` -> create post with `status='pending'`
- `allow` -> create post with `status='active'`
