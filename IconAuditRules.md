# Connexa Icon Audit Rules

## Source of truth
- Allowed UI icons: `@/components/icons` only.
- Allowed exceptions: illustrative/content SVGs (maps, canvas visuals, decorative scene graphics) that are not control/status icons.

## Disallowed in user-facing UI
- `lucide-react` imports in app/auth/onboarding/home/user-facing components.
- Emoji used as control/status/empty-state icons when blueprint icon exists.
- Inline ad-hoc SVG control icons (arrows, chevrons, search, close, etc.).

## Required conventions
- Use centralized icon components with consistent props: `size`, `className`, and `active` where applicable.
- Use blueprint-compatible icons for:
  - Back navigation (`BackIcon`)
  - CTA arrows (`OpenArrowIcon`)
  - Picker chevrons (`ChevronDownIcon`, `ChevronLeftIcon`, `ChevronRightIcon`)
  - Search (`SearchIcon`)
- Keep voice copy intact while replacing only icon primitives.

## Quick audits
- `rg -n "from 'lucide-react'|from \\\"lucide-react\\\"" src`
- `rg -n "→|←|💬|💫|🧑‍🎓|◎|✦|◈|◉|✧|🏃|🎖|🤝|⚙|🎭|♪|🌿" src/app src/components`
