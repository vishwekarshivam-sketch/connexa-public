# TODO: App Layout + Globals

Scope: src/app/(app)/layout.tsx, src/app/globals.css

## Blueprint Lock (Strict)
- Use only timing tiers: 80ms, 160ms, 280ms, 400ms, 2000ms+.
- Use only easing grammar: --ease-out, --ease-glass, --ease-spring (rare), --ease-breathe (ambient only).
- Standard entry order is mandatory: 0ms top chrome -> 80ms title -> 160ms supporting text -> 240ms main content -> 320ms CTA/actions.
- Text entry must use fade-up (opacity 0 -> 1, translateY(16px) -> 0).
- Keep motion subtle; no heavy bounce/shake on standard route entry.
- Reduced motion must disable ambient loops and keep content immediately readable.

## Implementation Steps
- [ ] P0 Audit current behavior against blueprint timing/order contract.
- [ ] P0 Remove conflicting custom durations/easings.
- [ ] P0 Apply shared motion utilities so this UI stays consistent across routes.
- [ ] P1 Ensure this shared UI does not force all children to animate at once.
- [ ] P1 Add reduced-motion-safe behavior for mount/open/close.
- [ ] P1 Validate this shared UI does not visually dominate the parent route.
- [ ] P1 Route integration pass in all consuming screens.

## UI-Specific Checks
- [ ] Confirm route wrappers preserve standard stagger groups.
- [ ] Keep ambient layers subtle and behind foreground content.
- [ ] Ensure global keyframes are blueprint-compliant only.

## QA Checklist
- [ ] Open/close/mount behavior matches blueprint tone (felt, not loud).
- [ ] Timing remains inside allowed tiers.
- [ ] No jank or blocking interaction during transitions.
