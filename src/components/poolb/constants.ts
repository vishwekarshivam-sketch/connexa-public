export const POOL_B_MOTION = {
  micro: 'var(--dur-micro)',
  fast: 'var(--dur-fast)',
  mid: 'var(--dur-mid)',
  slow: 'var(--dur-slow)',
  scene: 'var(--dur-scene)',
} as const

export const POOL_B_EASING = {
  out: 'var(--ease-out)',
  spring: 'var(--ease-spring)',
  glass: 'var(--ease-glass)',
} as const

// Pool type mapping — NEVER SWAP: A=rose, B=sage
// Interaction mapping — NEVER SWAP: gold=primary, aqua=signal/discovery, lavender=secondary/charter
export const POOL_B_SEMANTIC = {
  poolA:    'var(--pool-type-a)',   // rose  — Pool A identity
  poolB:    'var(--pool-type-b)',   // sage  — Pool B identity
  primary:  'var(--color-primary)', // gold  — primary actions
  signal:   'var(--color-signal)',  // aqua  — discovery / signals
  charter:  'var(--color-charter)', // lav   — secondary / charter
  match:    'var(--sage)',
  chat:     'var(--aqua)',
  pool:     'var(--lavender)',
  settings: 'var(--star-gold)',
  closed:   'var(--t4)',
} as const

export type PoolBAccent = 'sage' | 'aqua' | 'lav' | 'gold' | 'rose' | 'neutral'
