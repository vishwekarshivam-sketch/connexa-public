# TODO: Login / OTP

Route: /login

## Blueprint Lock (Strict)
- Use only timing tiers: 80ms, 160ms, 280ms, 400ms, 2000ms+.
- Use only easing grammar: --ease-out, --ease-glass, --ease-spring (rare), --ease-breathe (ambient only).
- Standard entry order is mandatory: 0ms top chrome -> 80ms title -> 160ms supporting text -> 240ms main content -> 320ms CTA/actions.
- Text entry must use fade-up (opacity 0 -> 1, translateY(16px) -> 0).
- Keep motion subtle; no heavy bounce/shake on standard route entry.
- Reduced motion must disable ambient loops and keep content immediately readable.

## Implementation Steps
- [ ] P0 Confirm UI ownership files and selectors for this route.
- [ ] P0 Map elements into blueprint groups.
Top chrome: top brand + step metadata
Title: lane headline
Supporting text: helper/error/instructions
Main content: form fields + captcha + OTP inputs
CTA/actions: Send OTP / Verify / lane switch actions
- [ ] P0 Apply stagger classes/timings exactly.
- [ ] P0 Ensure no group appears before its designated delay.
- [ ] P0 Ensure no more than 5 reveal groups for first paint.
- [ ] P1 Keep existing interaction feedback within 80-280ms unless milestone.
- [ ] P1 Remove any duplicate/ad hoc route-level delays conflicting with blueprint.
- [ ] P1 Add reduced-motion fallback for this route-specific UI.
- [ ] P1 Verify back navigation feels 25% faster than forward entry.

## QA Checklist
- [ ] Hard refresh: elements appear in order, not all at once.
- [ ] In-app navigation into route: same order, lighter feel.
- [ ] Reduced motion: no ambient loop and no hidden content.
- [ ] Mobile viewport (small): no clipped animated content.
- [ ] No distracting motion that draws attention away from primary task.
