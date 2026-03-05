'use client'

interface I {
  size?: number
  active?: boolean
  className?: string
}

const d = (size = 18) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const })

// Pool B Discover icon set (Core-First)
// Grammar: 24x24 viewport, semantic dots, and stroke hierarchy.

// F1 · Knock
export const KnockIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="18" y1="5.5" x2="18" y2="18.5" stroke={active ? 'rgba(138,184,122,0.40)' : 'rgba(244,240,232,0.10)'} strokeWidth="0.75" strokeLinecap="round" />
    <path d="M6 16.5 C6 13.5 8 11 10.5 10 C12.5 9.2 14.5 9.5 16 10.5" stroke={active ? 'rgba(138,184,122,1)' : 'rgba(244,240,232,0.34)'} strokeWidth={active ? '1.5' : '1.4'} fill="none" strokeLinecap="round" />
    <path d="M8 15 C8.5 12.8 10 11.2 12 10.5" stroke={active ? 'rgba(138,184,122,0.42)' : 'rgba(244,240,232,0.16)'} strokeWidth="1.0" fill="none" strokeLinecap="round" />
    {/* threshold */}
    <circle cx="16" cy="10.5" r="1.2" fill={active ? '#8ab87a' : 'rgba(244,240,232,0.30)'} />
    {/* anchor */}
    <circle cx="18" cy="12" r="0.9" fill={active ? 'rgba(138,184,122,0.35)' : 'rgba(244,240,232,0.16)'} />
  </svg>
)

// F2 · Walk Past
export const WalkPastIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="10" y1="5.5" x2="10" y2="18.5" stroke={active ? 'rgba(244,240,232,0.18)' : 'rgba(244,240,232,0.06)'} strokeWidth="0.75" strokeLinecap="round" />
    <path d="M3.5 12 C6 12 8.5 10 11.5 10 C14.5 10 17 11.5 20.5 11.5" stroke={active ? 'rgba(244,240,232,0.65)' : 'rgba(244,240,232,0.22)'} strokeWidth={active ? '1.45' : '1.40'} fill="none" strokeLinecap="round" />
    <polyline points="18,9.5 20.5,11.5 18,13.5" stroke={active ? 'rgba(244,240,232,0.75)' : 'rgba(244,240,232,0.28)'} strokeWidth={active ? '1.45' : '1.40'} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {/* terminal */}
    <circle cx="20.5" cy="11.5" r="1.4" fill={active ? 'rgba(244,240,232,0.68)' : 'rgba(244,240,232,0.22)'} />
    {/* threshold */}
    <circle cx="11.5" cy="10" r="1.0" fill={active ? 'rgba(244,240,232,0.30)' : 'rgba(244,240,232,0.12)'} />
    {/* anchor */}
    <circle cx="3.5" cy="12" r="1.2" fill={active ? 'rgba(244,240,232,0.50)' : 'rgba(244,240,232,0.18)'} />
  </svg>
)

// F3 · Light Signal
export const LightSignalIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="17.5" y1="6" x2="17.5" y2="18" stroke={active ? 'rgba(232,201,106,0.30)' : 'rgba(244,240,232,0.08)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="14" y1="18" x2="21" y2="18" stroke={active ? 'rgba(232,201,106,0.55)' : 'rgba(244,240,232,0.12)'} strokeWidth="0.75" strokeLinecap="round" />
    <path d="M5 12 C7 10 10.5 9.5 13.5 10.5" stroke={active ? 'var(--star-gold)' : 'rgba(244,240,232,0.22)'} strokeWidth={active ? '1.45' : '1.35'} fill="none" strokeLinecap="round" strokeDasharray="2 1.8" />
    <path d="M4 10 C3.2 11 3.2 13 4 14" stroke={active ? 'rgba(232,201,106,0.40)' : 'rgba(244,240,232,0.12)'} strokeWidth="0.75" fill="none" strokeLinecap="round" />
    {/* terminal */}
    <circle cx="5" cy="12" r="1.2" fill={active ? 'rgba(232,201,106,0.88)' : 'rgba(244,240,232,0.20)'} />
    {/* threshold */}
    <circle cx="14" cy="10.5" r="1.0" fill={active ? 'rgba(232,201,106,0.42)' : 'rgba(244,240,232,0.12)'} />
  </svg>
)

// F4 · Door Open
export const DoorOpenIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="6" y1="5.5" x2="6" y2="18.5" stroke={active ? 'rgba(138,184,122,0.40)' : 'rgba(244,240,232,0.08)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="6" y1="5.5" x2="18" y2="5.5" stroke={active ? 'rgba(138,184,122,0.32)' : 'rgba(244,240,232,0.06)'} strokeWidth="0.75" strokeLinecap="round" />
    <path d="M6 5.5 L6 18.5 L14 16.5 L14 7.5 Z" stroke={active ? 'var(--sage, #8ab87a)' : 'rgba(244,240,232,0.20)'} strokeWidth={active ? '1.2' : '1.1'} fill={active ? 'rgba(138,184,122,0.09)' : 'transparent'} strokeLinejoin="round" />
    <line x1="14.5" y1="8" x2="19" y2="7" stroke={active ? 'rgba(232,201,106,0.50)' : 'rgba(244,240,232,0.10)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="14.5" y1="10" x2="20" y2="10" stroke={active ? 'rgba(232,201,106,0.65)' : 'rgba(244,240,232,0.14)'} strokeWidth="0.9" strokeLinecap="round" />
    <line x1="14.5" y1="12" x2="19.5" y2="13" stroke={active ? 'rgba(232,201,106,0.50)' : 'rgba(244,240,232,0.10)'} strokeWidth="0.75" strokeLinecap="round" />
    {/* threshold */}
    <circle cx="14" cy="7.5" r="1.2" fill={active ? '#8ab87a' : 'rgba(244,240,232,0.20)'} />
    {/* anchor */}
    <circle cx="12.5" cy="12" r="1.0" fill={active ? 'rgba(138,184,122,0.36)' : 'rgba(244,240,232,0.12)'} />
  </svg>
)

// G · Filter Corridor
export const FilterCorridorIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8" stroke={active ? 'rgba(138,184,122,0.25)' : 'rgba(244,240,232,0.12)'} strokeWidth="0.6" />
    <line x1="5" y1="9" x2="19" y2="9" stroke={active ? 'rgba(138,184,122,0.75)' : 'rgba(244,240,232,0.35)'} strokeWidth="1.2" strokeLinecap="round" />
    <line x1="5" y1="12" x2="19" y2="12" stroke={active ? 'rgba(138,184,122,0.55)' : 'rgba(244,240,232,0.22)'} strokeWidth="1.0" strokeLinecap="round" />
    <line x1="5" y1="15" x2="19" y2="15" stroke={active ? 'rgba(138,184,122,0.38)' : 'rgba(244,240,232,0.14)'} strokeWidth="0.8" strokeLinecap="round" />
    {/* terminal */}
    <circle cx="9" cy="9" r="1.2" fill={active ? '#8ab87a' : 'rgba(244,240,232,0.42)'} />
    {/* anchor */}
    <circle cx="15" cy="12" r="1.0" fill={active ? 'rgba(138,184,122,0.65)' : 'rgba(244,240,232,0.28)'} />
  </svg>
)

// G · Sort Corridor
export const SortCorridorIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="8" y1="5" x2="8" y2="19" stroke={active ? 'rgba(122,184,200,0.62)' : 'rgba(244,240,232,0.28)'} strokeWidth="1.0" strokeLinecap="round" />
    <line x1="16" y1="19" x2="16" y2="5" stroke={active ? 'rgba(122,184,200,0.62)' : 'rgba(244,240,232,0.28)'} strokeWidth="1.0" strokeLinecap="round" />
    <polyline points="6,7 8,5 10,7" stroke={active ? 'rgba(122,184,200,0.95)' : 'rgba(244,240,232,0.40)'} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <polyline points="14,17 16,19 18,17" stroke={active ? 'rgba(122,184,200,0.95)' : 'rgba(244,240,232,0.40)'} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {/* terminal */}
    <circle cx="8" cy="5" r="1.1" fill={active ? '#7ab8c8' : 'rgba(244,240,232,0.44)'} />
    {/* threshold */}
    <circle cx="16" cy="19" r="1.1" fill={active ? '#7ab8c8' : 'rgba(244,240,232,0.44)'} />
  </svg>
)

// F5 · Keep Signal (redesigned to match orbital icon grammar)
export const KeepSignalIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8.1" stroke={active ? 'rgba(122,184,200,0.32)' : 'rgba(244,240,232,0.14)'} strokeWidth="0.75" />
    <path d="M5.2 16.2 C8.1 13.3 11.2 10.3 14.1 7.4" stroke={active ? 'rgba(122,184,200,0.34)' : 'rgba(244,240,232,0.12)'} strokeWidth="0.8" strokeLinecap="round" />
    <path
      d="M12 5.8 L13.3 9.2 L16.9 9.3 L14.1 11.6 L15.1 15.1 L12 13.1 L8.9 15.1 L9.9 11.6 L7.1 9.3 L10.7 9.2 Z"
      stroke={active ? 'rgba(122,184,200,0.96)' : 'rgba(244,240,232,0.62)'}
      strokeWidth={active ? '1.25' : '1.15'}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx="16.9" cy="9.3" r="1.0" fill={active ? 'rgba(122,184,200,0.86)' : 'rgba(244,240,232,0.26)'} />
    <circle cx="6.1" cy="15.3" r="0.9" fill={active ? 'rgba(122,184,200,0.56)' : 'rgba(244,240,232,0.16)'} />
  </svg>
)

// F6 · More Actions
export const MoreActionsIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="5.2" y1="12" x2="18.8" y2="12" stroke={active ? 'rgba(122,184,200,0.26)' : 'rgba(244,240,232,0.10)'} strokeWidth="0.75" strokeLinecap="round" />
    <circle cx="8.2" cy="12" r="1.6" fill={active ? 'rgba(122,184,200,0.90)' : 'rgba(244,240,232,0.62)'} />
    <circle cx="12" cy="12" r="1.6" fill={active ? 'rgba(122,184,200,0.80)' : 'rgba(244,240,232,0.50)'} />
    <circle cx="15.8" cy="12" r="1.6" fill={active ? 'rgba(122,184,200,0.70)' : 'rgba(244,240,232,0.38)'} />
    <circle cx="18.8" cy="12" r="1.0" fill={active ? 'rgba(122,184,200,0.50)' : 'rgba(244,240,232,0.20)'} />
  </svg>
)
