# Connexa Pool B Final Implementation Blueprint

Source synthesis:
- `/Users/shivamvishwekar/Downloads/connexa-poolb-synthesis.html`
- `/Users/shivamvishwekar/Downloads/Connexa-poolb-synthesis-incomplete.html`

This blueprint resolves conflicts and defines one final implementation path for `Matches`, `Chat`, `Pool`, and `Settings`.

## 0) System Lock (Do First)

### Layout structure TODO
1. [ ] Lock global spacing scale to 8px rhythm and map component paddings to tokens only.
2. [ ] Use only canonical surface stack: `--void`, `--base`, `--lift`, `--raised`, `--float`.
3. [ ] Keep 5-tab bottom nav as fixed glass pill; auto-hide only on `/chat/[matchId]`.

### Components TODO
1. [ ] Register shared primitives: `GlassPanel`, `AccentChip`, `RoleAvatar`, `PresenceDot`, `SectionHeader`, `PillButton`, `InlineToast`.
2. [ ] Centralize typography: `Cormorant Garamond` for narrative headers, `DM Sans` for body, `DM Mono` for labels/meta.
3. [ ] Enforce radius tokens: `r1=6`, `r2=12`, `r3=16`, `r4=20`, `r5=26`, `r6=100`.

### Motion TODO
1. [ ] Use only duration tokens: `120/220/380/600/900ms`.
2. [ ] Use only easing tokens: `ease-out`, `ease-spring`, `ease-glass`.
3. [ ] Respect reduced motion: disable loops, keep opacity-only transitions <= `120ms`.

### State logic TODO
1. [ ] Define `pool_type` color mapping and never swap: `A=rose`, `B=sage`.
2. [ ] Define interaction color mapping and never swap: `gold=primary`, `aqua=signal/discovery`, `lavender=secondary/charter`.
3. [ ] Add global optimistic state contract: `pending | confirmed | failed`.

### Interaction rules TODO
1. [ ] Keep single primary action per screen fold.
2. [ ] Avoid hidden gestures for critical flows; gestures can only be accelerators.
3. [ ] Do not introduce new icon language or custom shadows outside glass tokens.

### Edge cases TODO
1. [ ] Render all screens correctly at 320px width and at tablet breakpoint.
2. [ ] Handle offline mode with cached read states and retry affordance for writes.
3. [ ] Prevent layout jump when avatars/images fail by reserving fixed slots.

### Scalability notes
1. [ ] Build all lists with virtualization threshold at `>40` rows.
2. [ ] Keep all ambient loops capped to 1 per screen area.
3. [ ] Track UI performance budget: <16ms average frame on entry transitions.

## 1) SPECTRUM — Matches (`/matches`)

Final decision: list-first implementation from the complete file, enriched with constellation logic from the incomplete file. No full-screen graph mode in v1.

### Layout structure TODO
1. [ ] Build page sections in this order: sticky header, subject filter row, matches list, bottom suggestion bar, bottom nav.
2. [ ] Header content: `Your intersections` (Cormorant), count/meta (DM Mono), no icon clutter.
3. [ ] Keep one vertical scroll; rows are full-width with 1px separators and left accent rail.

### Components TODO
1. [ ] Implement `MatchRow` anatomy: 40px avatar, name+dept, pool chip, last-signal preview, timestamp, right pill (`Open →` or `View →`).
2. [ ] Implement `SubjectFilterPills` (`All`, top subjects from data).
3. [ ] Implement `PoolFormationSuggestionBar` (gold glass) triggered by subject overlap rule.
4. [ ] Implement `IntersectionMarker` as a tiny inline glyph near row meta when row shares subject cluster with another visible row.

### Motion TODO
1. [ ] Row entry: `translateY(8px)` + fade with `220ms ease-out`, `30ms` stagger.
2. [ ] Row press: background to `glass-hover` in `120ms`.
3. [ ] Suggestion bar: delay `2s` after screen settle, then slide-up `380ms`.
4. [ ] New match realtime insert: appear from center bias using scale `0.92->1` and gold ripple `600ms` (single-play).

### State logic TODO
1. [ ] Sort rows by `compatibility_score DESC`, tie-breaker `last_session_at DESC`, then stable by `match_id`.
2. [ ] Compute `recency_opacity = max(0.4, 1 - days_since_last_session*0.04)` and apply to row content, not to touch target.
3. [ ] `Pool A closed` rows: `opacity 0.5`, accent -> `--t4`, chip text `Closed`, action becomes `View →`.
4. [ ] Subject filtering dims non-matching rows to `0.2` without reordering.

### Interaction rules TODO
1. [ ] Row tap opens `/chat/[matchId]`; CTA pill tap does same route.
2. [ ] Long-press row opens quick actions sheet (`Open`, `View profile`, `Mute` if supported).
3. [ ] Suggestion bar CTA routes to corridor creation prefill with suggested members/subject.
4. [ ] Keep header and filter sticky; list continues under them with proper safe-area inset.

### Edge cases TODO
1. [ ] `0 matches`: centered 3-dot constellation + copy `The constellation is forming.`
2. [ ] `>20 matches`: fetch first 20, append on scroll with windowing.
3. [ ] Missing avatar/name/subject: fallback initials, fallback `Unknown subject`, no broken chips.
4. [ ] Network failure on load: keep skeleton rows + retry inline action.

### Scalability notes
1. [ ] Keep suggestion rule server-driven where possible, fallback client-side deterministic rule.
2. [ ] Keep row schema extensible for future badges without changing layout widths.
3. [ ] Defer full graph mode behind feature flag; do not block v1 on pan/zoom surface.

## 2) CLUSTER — Chat (`/chat`, `/chat/[matchId]`)

Final decision: combine correspondence layout + optimistic realtime from complete file with typed signal-ledger model from incomplete file. Pool B has no close mechanism; Pool A keeps close panel.

### Layout structure TODO
1. [ ] `/chat` list reuses `MatchRow` shell with unread glow variant.
2. [ ] `/chat/[matchId]` order: thread header, signal tape, composer with signal selector.
3. [ ] Header includes mini-constellation depth indicator (2 dots + connecting line + optional gold mid-dot).
4. [ ] Keep single-column reading flow; no WhatsApp bubble split.

### Components TODO
1. [ ] Implement `SignalCard` with `type` variants: `message`, `doubt`, `resource`, `session_log`, `system`.
2. [ ] Implement `MiniConstellationHeader` driven by `sessions_count`.
3. [ ] Implement composer with 3 selector pills: `message`, `doubt`, `resource`.
4. [ ] Implement `PoolAClosePanel` conditional on pool type and route context.
5. [ ] Implement bottom `new message dot` indicator when user is scrolled away from tail.

### Motion TODO
1. [ ] Thread entry sequence: header `380ms`, tape fade `220ms`, composer up `300ms` with delay.
2. [ ] Send optimistic card: `translateY(8px)->0`, fade `220ms`; send button spring `120ms`.
3. [ ] Signal-type switch: pill fill + input border color transition `120ms`; no layout shift.
4. [ ] Session chapter insertion: center-out horizontal rule reveal `380ms`.
5. [ ] Incoming message: left-edge slide/fade `220ms`, silent if thread at bottom.

### State logic TODO
1. [ ] Extend message model: `signal_type` enum + `metadata` JSON.
2. [ ] Keep optimistic status per message: `pending`, `failed`, `confirmed`.
3. [ ] Compute header line strength from `sessions_count`:
4. [ ] `0: opacity .1 width .4`, `3: .3/.6`, `6: .5/.8 + 1 gold mid-dot`, `10+: .7/1.0 + 2 gold mid-dots`.
5. [ ] Pool rules: `Pool B => no close action`; `Pool A => close panel mandatory`.

### Interaction rules TODO
1. [ ] Default composer mode is `message`; preserve last-used mode per thread in local storage.
2. [ ] `doubt` send creates unresolved marker; resolve action flips marker state and updates style.
3. [ ] `resource` send requires valid URL in metadata; reject invalid URL before post.
4. [ ] Retry action on failed message keeps original position and payload.
5. [ ] Auto-scroll only when user is within 100px of bottom.

### Edge cases TODO
1. [ ] Empty thread: one system line `The corridor opens. Start with a signal.`
2. [ ] Very long messages/resources: clamp preview, expand on tap.
3. [ ] Duplicate realtime events: dedupe by server `message_id`.
4. [ ] Reconnect after offline: merge pending queue with confirmed records.

### Scalability notes
1. [ ] Use virtualized list for signal tape (`react-virtuoso` or equivalent).
2. [ ] Memoize header constellation component; animate only on first mount.
3. [ ] Keep `SignalCard` API open for future signal types without new list renderer.

## 3) B — Pool (`/pool`, `/pool/[poolId]`)

Final decision: keep complete file’s practical corridor architecture and add incomplete file’s ambient state language (filament glow, state sorting, flame tiers, calm presence updates).

### Layout structure TODO
1. [ ] `/pool` list order: `active+session`, `active+streak`, `forming`, `resting`, `create placeholder`.
2. [ ] Corridor cards are full-width glass cards with clear state signatures and one primary CTA (`enter →`).
3. [ ] `/pool/[poolId]` is one vertical instrument surface with zones:
4. [ ] `Zone 1 Header+member strip`, `Zone 2 Session`, `Zone 3 Weekly stats`, `Zone 4 Declaration/Reflection`, `Zone 5 Boss`, `Zone 6 Recent sessions`.
5. [ ] Do not introduce tabs/accordions inside pool room v1.

### Components TODO
1. [ ] Implement `CorridorCard` state variants: `active_session`, `active_risk`, `active_idle`, `forming`, `resting`, `create`.
2. [ ] Implement `CharterGateOverlay` (3-step, one question per step, progress indicator).
3. [ ] Implement `MemberStrip` with role borders and presence dots (`online`, `focused`, `offline`).
4. [ ] Implement `SessionZone` finite-state UI (`no_session`, `active`, `closing`).
5. [ ] Implement `WeeklyStatsGrid` aggregate-only (no member leaderboard).
6. [ ] Implement `DeclarationReflectionCard` day-aware content.
7. [ ] Implement `BossCard` with anchor-only summon, progress bar, defeat/expired states.
8. [ ] Implement `RecentSessionsList` capped to latest 5.

### Motion TODO
1. [ ] Pool list entry: header fade `220ms`, cards stagger `40ms`.
2. [ ] Pool room entry: header slide from left `380ms`, avatar cascade `100ms`.
3. [ ] Session start: zone expand `380ms`, filament glow fade `600ms`.
4. [ ] Streak increment: flame tier crossfade `300ms` + ring pulse `380ms`.
5. [ ] Boss progress: bar width transition `380ms`; defeat scene `600ms`.
6. [ ] Presence changes: dot/border opacity transitions `220ms`, no global page reaction.

### State logic TODO
1. [ ] Corridor state machine: `forming -> active_idle -> active_session -> active_idle`, with risk/resting side states.
2. [ ] Define streak tiers: `1-6 dim`, `7-13 warm`, `14-29 bright`, `30+ blaze`.
3. [ ] At-risk condition: no session logged by local deadline; show amber warning row.
4. [ ] Charter completion flips pool to active and triggers one-time gold flash `600ms`.
5. [ ] Presence mapping: `focused=aqua pulsing`, `online=sage static`, `offline=no dot`.

### Interaction rules TODO
1. [ ] Card tap enters corridor; create placeholder tap opens create flow.
2. [ ] Session primary button text by state: `Light a session`, `Join`, `Close`.
3. [ ] Only anchor sees enabled `Summon new boss`; others see disabled rationale text.
4. [ ] Avatar tap opens member tooltip/sheet with role + earned title.
5. [ ] Weekly declaration behavior by day: Monday prompt, mid-week readback, Sunday reflection prompt.

### Edge cases TODO
1. [ ] No corridors: show empty room state + create placeholder only.
2. [ ] Charter not completed: block room actions behind overlay.
3. [ ] Timer desync/reconnect: reconcile from server authoritative elapsed time.
4. [ ] Boss expired with partial progress: move to archive state and surface next action.
5. [ ] Long corridor names: clamp in list, full name inside room header.

### Scalability notes
1. [ ] Keep list cards data-light; lazy-load heavy room modules on corridor entry.
2. [ ] Use realtime channels per corridor, unsubscribe on route leave.
3. [ ] Preserve aggregate-only stats policy (no individual leaderboard).

## 4) LENS — Settings (`/settings`)

Final decision: use complete file’s three-zone identity calibration architecture; incomplete file has no finished Settings section.

### Layout structure TODO
1. [ ] Build 3 fixed zones in this order: `Identity Surface`, `Privacy Tuning`, `Account Actions`.
2. [ ] Keep top hero identity card with 72px photo, name, dept/year, looking-for tag, `Edit profile →`.
3. [ ] Keep bio/interests as read-only preview below identity card.
4. [ ] Privacy zone contains exactly 2 toggles in v1.

### Components TODO
1. [ ] Implement `IdentitySurfaceCard`.
2. [ ] Implement `PrivacyToggleRow` with subtitle and sage-on active style.
3. [ ] Implement `ReadOnlyInterestChips`.
4. [ ] Implement account action buttons: `Sign out`, `Delete account` (demoted visual weight).

### Motion TODO
1. [ ] Page entry: zone stagger fade-up `220ms` with `40ms` step.
2. [ ] Toggle switch transition: knob slide + bg tint `120ms`.
3. [ ] Save feedback: subtle inline toast fade `220ms`, no modal.

### State logic TODO
1. [ ] Toggle fields map to profile visibility flags (`department`, `hostel`).
2. [ ] Apply optimistic toggles immediately; rollback on failure with inline error.
3. [ ] Keep edit profile route as single source of truth for mutable profile fields.
4. [ ] No inline edit of bio/interests in settings route.

### Interaction rules TODO
1. [ ] `Edit profile →` routes to profile editor screen.
2. [ ] Toggle tap target includes full row, not just switch thumb.
3. [ ] `Delete account` requires confirm flow; keep visual emphasis lower than sign out.

### Edge cases TODO
1. [ ] Missing profile photo/name: show default avatar + onboarding prompt.
2. [ ] Partial profile data: keep layout stable with placeholders.
3. [ ] Toggle API failure: revert visual state and show retry action.

### Scalability notes
1. [ ] If settings grow, insert `Study calibration` zone between privacy and account actions.
2. [ ] Never exceed 4 actions per zone; split zone before exceeding.
3. [ ] Keep route non-admin and psychologically lightweight.

## 5) Cross-Screen Consistency Rules (Hard Constraints)

1. [ ] No Tinder card metaphors in `Matches`.
2. [ ] No WhatsApp bubble UI in `Chat`.
3. [ ] No JS particle/canvas starfield in app runtime.
4. [ ] No generic long settings list.
5. [ ] No per-member leaderboard in Pool.

## 6) Suggested Build Order

1. [ ] `P0` Pool session system + charter gate + presence channel.
2. [ ] `P0` Chat thread ledger + optimistic send + realtime subscribe.
3. [ ] `P1` Matches list + filter + suggestion bar.
4. [ ] `P1` Pool member strip + boss progress + weekly rituals.
5. [ ] `P2` Settings toggles + identity calibration polish.

