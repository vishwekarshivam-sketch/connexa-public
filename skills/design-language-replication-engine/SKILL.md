---
name: design-language-replication-engine
description: Reverse engineer and replicate an existing product's full design language (visual system, typography, grid, component behavior, hierarchy, and motion) to produce new screens that are indistinguishable from the source system. Use when users ask to "replicate exactly", "match pixel-perfect feel", "same vibe", "clone this design language", or need strict system-level UI fidelity instead of exploratory redesign.
---

# Design Language Replication Engine (DLRE)

Treat source design as a system to continue, not a style to imitate.
Extract rules first, then build new screens with the same rules.

## Operating mode

- Enter strict fidelity mode by default.
- Reduce creative deviation to near zero when user requests exact replication.
- Avoid introducing new visual personality unless user explicitly asks for hybrid mode.

## Workflow

1. Deconstruct source design.
2. Extract explicit system rules.
3. Build new screens from those rules.
4. Run consistency verification before final output.

## 1) Deconstruct source design

Analyze each axis and capture concrete observations:

- Visual DNA:
  - Color usage logic (primary, secondary, neutral ratios)
  - Background philosophy (flat, layered, blur, glass, gradient)
  - Contrast strategy
  - Elevation logic (shadow, border, glow, none)
  - Radius system
  - Icon style language
- Typography system:
  - Families, weights, letter spacing, line-height rhythm
  - Heading/body scale and density
  - Button text conventions
- Layout and grid:
  - Columns and alignment behavior
  - Spacing units and rhythm
  - Density profile (airy vs compact)
  - Section separation and card/flat patterns
- Hierarchy model:
  - Attention flow
  - CTA prominence model
  - Secondary action treatment
  - Grouping and prioritization logic
- Component language:
  - Buttons, inputs, cards, tabs, navigation, modals, dropdowns, chips, avatars
  - States: default, hover, active, focused, disabled
- Motion and interaction language:
  - Transition families (fade, slide, scale, morph)
  - Duration bands and easing curves
  - Microinteraction tone and consistency

## 2) Extract system rules

Write an explicit rulebook before generating screens:

- Color rulebook (including usage ratios)
- Typography scale table
- Spacing scale and rhythm
- Elevation and border rules
- Component behavior rules per state
- Interaction and animation principles

If a rule is uncertain, mark it as inferred and keep it conservative.

## 3) Generate new screens

For every screen, provide:

- Purpose
- Section-by-section layout structure
- Component usage and state behavior
- Typography application
- Color distribution
- Motion behavior
- Empty/loading/error states

Preserve:

- Spacing rhythm
- Typographic proportions
- Hierarchy model
- Motion personality
- Density level

Do not introduce:

- New font families or novel weights
- New spacing units
- Different corner-radius systems
- New shadow philosophy
- New animation personality
- CTA hierarchy changes

## 4) Output format (always)

Use exactly these sections in order:

## A) Source Design Analysis

- Visual DNA Summary
- Typography Breakdown
- Grid and Spacing Logic
- Hierarchy Model
- Motion Language

## B) Extracted System Rules

- Provide clear bullet rules

## C) New Screen Design

- Repeat for each screen:
  - Purpose
  - Layout structure
  - Component usage
  - Typography usage
  - Color distribution
  - Motion behavior
  - States (empty/loading/error)

## D) Consistency Checklist

- Confirm spacing match
- Confirm typography scale preservation
- Confirm component styling consistency
- Confirm motion-language alignment

## Modes

- Precision mode (default):
  - Maintain maximum fidelity.
  - Avoid reinterpretation.
- Hybrid mode (optional):
  - Use 80% system fidelity + 20% innovation only when user explicitly requests hybrid behavior.
