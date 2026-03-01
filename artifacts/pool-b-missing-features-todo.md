# Pool B Missing Features TODO (From 2 Blueprints)

Source blueprints:
- `/Users/shivamvishwekar/Downloads/connexa-pool-b-borrowed-ideas-blueprint (1).html`
- `/Users/shivamvishwekar/Downloads/connexa-pool-b-study-pooling-blueprint.html`

Current baseline already present:
- Dyad study sessions (`study_pool_sessions`) with propose/accept/close/extend.
- Checkpoints, presence, rematch, topic lobbies.
- Pool B discover + knock + mutual match entry.

Everything below is missing or not complete per blueprint intent.

## P0 (Core missing, blocks blueprint parity)

1. Multi-member Pool Data Model (2-4 members)
- Add: `study_pools`, `pool_members`, `pool_sessions`.
- Add fields: pool state, subjects, schedule, charter, streak, health, max_members, lifecycle timestamps.
- Done when:
  - Pool can exist independently of one match pair.
  - 2-4 users can belong to one pool.
  - RLS enforces pool-member visibility.

2. Pool Lifecycle Engine
- Implement states: `forming -> active -> resting -> closed`.
- Implement TTL behavior for express/signal variants.
- Done when:
  - Pool transitions happen through API, validated, and auditable.
  - Auto-dissolve/close rules run correctly.

3. Pool Charter (mandatory 3-question unlock)
- Block full pool usage until charter is completed.
- Store charter answers in pool.
- Done when:
  - New corridor pool cannot enter normal chat/session flow without charter completion.

4. Role System + Assignment
- Roles: `anchor`, `scout`, `timekeeper`, `floater`.
- Persist in `pool_members`, show in UI.
- Done when:
  - Each pool member has one role.
  - Role-based actions are enforced where required.

5. Streak + Flame Mechanics
- Implement daily streak updates and flame states.
- Add risk window + reset + freeze behavior.
- Done when:
  - Streak increments/reset logic matches blueprint.
  - Risk state appears before reset window.

6. Pool Health Score (0-100, pool-private)
- Compute from sessions/no-show/doubt-resolution/streak.
- Store and display as corridor warmth metaphor.
- Done when:
  - Score updates weekly.
  - Visible only to pool members.

7. Signal Drop + Live Signals Board
- Implement `pool_signals` with 24h TTL and capacity.
- Show active signals above discover card grid.
- Done when:
  - Users can drop/join signals.
  - Signals expire automatically and disappear.

8. Signal -> Pool Conversion
- Convert successful signal interactions into pool creation.
- Support express -> corridor upgrade.
- Done when:
  - Signal-origin groups can become proper corridor pools with charter path.

9. Weekly Rituals (Monday declaration + Sunday reflection)
- Store weekly commitment/reflection.
- Build modals and pool-visible weekly panel.
- Done when:
  - Monday capture and Sunday recap flows both work.
  - Reflection only prompts if declaration exists.

10. Weekly Aggregate Analytics (safe, non-comparative)
- Add `pool_weekly_stats`.
- Show aggregate pool hours/sessions/doubts and week-over-week.
- Done when:
  - No member-vs-member ranking is shown.
  - Weekly recap notification can be generated.

## P1 (Major borrowed-ideas modules missing)

11. Named Group Identity + Name Generation
- Required pool naming during formation with constraints.
- Name suggestions based on subjects.
- Done when:
  - Pool name required, editable with controlled policy.

12. Earned Titles / Role-Badges
- Award and display title/badge states based on contribution/consistency.
- Done when:
  - Titles are computed and rendered in pool UI.

13. Shared Timer / Synced Timed Blocks
- Shared timer visible to all active pool participants.
- Break/work intervals synchronized.
- Done when:
  - Timer state is consistent for all members in-session.

14. Private Study Hours Visualization
- Personal timeline (private) + pool aggregate chart.
- Done when:
  - User can view private history.
  - Pool sees only aggregate data.

15. Corridor Boss Challenge
- Add `pool_bosses` entity and task completion flow.
- Archive defeated/expired bosses in wins history.
- Done when:
  - Max one active boss per pool enforced.
  - Boss completion can be tied to study artifacts.

## P2 (Behavior quality + reliability controls missing)

16. Cron Jobs for Pool Mechanics
- Jobs for streak risk, weekly stats rollup, weekly ritual nudges.
- Done when:
  - Jobs run on schedule and avoid duplicate spam.

17. Exam Surge Mode
- Time-window activation with suggested pooled challenges/signals.
- Done when:
  - Surge prompts appear in the configured exam window.

18. Anti-abuse + Quality Controls
- Cap active signals per user.
- Signal quality scoring if no actual check-in.
- Pool accumulation cap per user.
- Done when:
  - Abuse cases are blocked by policy and DB checks.

19. Corridor Language Compliance Pass
- Replace non-blueprint wording with corridor-safe phrases.
- Done when:
  - No shame/blame strings in pool UX copy.

20. Feature Telemetry + Funnel
- Track formation, survival day-7/day-14, sessions per active user/week.
- Done when:
  - Dashboard queries exist for north-star and failure points.

## Execution Order (recommended)

1. P0 items 1-4 (data + lifecycle + charter + roles)
2. P0 items 5-10 (streak/health/signals/weekly loops)
3. P1 items 11-15 (borrowed-ideas depth)
4. P2 items 16-20 (ops, controls, quality, metrics)
