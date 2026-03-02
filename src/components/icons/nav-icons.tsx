'use client'
// Connexa Icon System · Hybrid Astral Instruments × Constellation Script · v2.0
// All icons on 24×24 viewBox. Pass size prop to scale.
// Implements: DiscoverIcon, OrbitsIcon (Matches), SignalsIcon (Chat),
//             MySignalIcon (Profile), BackIcon, CloseIcon, PulseIcon,
//             HotScoreIcon, AvatarOrbIcon, TeaNavIcon, PoolABadgeIcon,
//             PoolBBadgeIcon, PreferenceFilterIcon, SafetyPolicyIcon,
//             SoundOnIcon, SoundOffIcon, UploadIcon

interface I { size?: number; active?: boolean; className?: string }
const d = (size = 18) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none' })

// ── A1 · DISCOVER (compass needle + orbital rings) ─────────────────────────
export const DiscoverIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="9"
      stroke={active ? 'rgba(232,201,106,0.28)' : 'rgba(244,240,232,0.22)'} strokeWidth="0.75"/>
    <circle cx="12" cy="12" r="5.5"
      stroke={active ? 'rgba(232,201,106,0.16)' : 'rgba(244,240,232,0.14)'} strokeWidth="0.5"/>
    {([['12','3.5','12','5.5'],['12','18.5','12','20.5'],['3.5','12','5.5','12'],['18.5','12','20.5','12']] as const).map(([x1,y1,x2,y2], i) => (
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={active ? 'rgba(232,201,106,0.55)' : 'rgba(244,240,232,0.42)'} strokeWidth="0.75"/>
    ))}
    <polygon points="12,6.5 10.8,12 12,12.8 13.2,12"
      fill={active ? 'var(--star-gold)' : 'rgba(244,240,232,0.72)'}/>
    <polygon points="12,17.5 10.8,12 12,12.8 13.2,12"
      fill={active ? 'rgba(232,201,106,0.32)' : 'rgba(244,240,232,0.34)'}/>
    {/* Terminal — the star navigated toward */}
    <circle cx="12" cy="6.5" r="1.5"
      fill={active ? 'var(--star-gold)' : 'rgba(244,240,232,0.78)'}/>
    {/* Anchor — the fixed self */}
    <circle cx="12" cy="12" r="1.1"
      fill={active ? 'rgba(232,201,106,0.62)' : 'rgba(244,240,232,0.56)'}/>
  </svg>
)

// ── A2 · ORBITS / MATCHES (two overlapping ellipses — orbital resonance) ───
export const OrbitsIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <ellipse cx="9" cy="12" rx="5.5" ry="8"
      stroke={active ? 'rgba(200,120,120,0.80)' : 'rgba(244,240,232,0.46)'} strokeWidth="1.2"/>
    <ellipse cx="15" cy="12" rx="5.5" ry="8"
      stroke={active ? 'rgba(200,120,120,0.45)' : 'rgba(244,240,232,0.28)'} strokeWidth="1.0"/>
    {/* Intersection — primary match moment */}
    <circle cx="12" cy="4.5" r="1.5"
      fill={active ? 'var(--accent-d, #c87878)' : 'rgba(244,240,232,0.74)'}/>
    {/* Intersection — second orbit crossing */}
    <circle cx="12" cy="19.5" r="1.5"
      fill={active ? 'var(--accent-d, #c87878)' : 'rgba(244,240,232,0.50)'} opacity={active ? 0.7 : 1}/>
  </svg>
)

// ── A3 · SIGNALS / CHAT (waveform signal path) ──────────────────────────────
export const SignalsIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <polyline points="2.5,12 5,12 7,7.5 9,16.5 11,9.5 13,14.5 15,12 17.5,12"
      stroke={active ? 'rgba(122,184,200,0.95)' : 'rgba(244,240,232,0.58)'}
      strokeWidth={active ? '1.45' : '1.35'} strokeLinecap="round" strokeLinejoin="round"/>
    <line x1="17.5" y1="12" x2="21.5" y2="12"
      stroke={active ? 'rgba(122,184,200,0.40)' : 'rgba(244,240,232,0.32)'}
      strokeWidth="1.0" strokeDasharray="1.2 1.8" strokeLinecap="round"/>
    {/* Terminal — the message that mattered */}
    <circle cx="7" cy="7.5" r="1.4"
      fill={active ? 'var(--accent-c, #7ab8c8)' : 'rgba(244,240,232,0.70)'}/>
    {/* Terminal — second significant moment */}
    <circle cx="11" cy="9.5" r="1.1"
      fill={active ? 'var(--accent-c, #7ab8c8)' : 'rgba(244,240,232,0.48)'} opacity={active ? 0.75 : 1}/>
  </svg>
)

// ── A4 · MY SIGNAL / PROFILE (globe meridians — the self as a world) ─────────
export const MySignalIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8.5"
      stroke={active ? 'rgba(244,240,232,0.18)' : 'rgba(244,240,232,0.20)'} strokeWidth="0.75"/>
    <path d="M12 3.5 C15 5 16.5 8.5 15.5 12 C18.5 10.5 21 11.5 21.5 12"
      stroke={active ? 'rgba(244,240,232,0.62)' : 'rgba(244,240,232,0.50)'}
      strokeWidth="1.35" strokeLinecap="round"/>
    <path d="M12 3.5 C9 5 7.5 8.5 8.5 12 C5.5 10.5 3 11.5 2.5 12"
      stroke={active ? 'rgba(244,240,232,0.45)' : 'rgba(244,240,232,0.38)'}
      strokeWidth="1.15" strokeLinecap="round"/>
    <path d="M8.5 12 C9 15.5 10.5 18.5 12 20.5 C13.5 18.5 15 15.5 15.5 12"
      stroke={active ? 'rgba(244,240,232,0.52)' : 'rgba(244,240,232,0.40)'}
      strokeWidth="1.2" strokeLinecap="round"/>
    <circle cx="12" cy="12" r="2.5"
      stroke={active ? 'rgba(244,240,232,0.65)' : 'rgba(244,240,232,0.56)'} strokeWidth="1.0"/>
    {/* Anchor — the irreducible self */}
    <circle cx="12" cy="12" r="1.1"
      fill={active ? 'rgba(244,240,232,0.78)' : 'rgba(244,240,232,0.68)'}/>
  </svg>
)

// ── PB1 · FREQUENCY (radar sweep instrument — discovery scan) ────────────────
export const FrequencyIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle
      cx="12"
      cy="12"
      r="9"
      stroke={active ? 'rgba(138,184,122,0.32)' : 'rgba(138,184,122,0.20)'}
      strokeWidth="0.75"
      strokeDasharray="2 3"
    />
    <circle
      cx="12"
      cy="12"
      r="5.5"
      stroke={active ? 'rgba(138,184,122,0.18)' : 'rgba(138,184,122,0.10)'}
      strokeWidth="0.5"
    />
    <line x1="12" y1="3.5" x2="12" y2="5.5" stroke={active ? 'rgba(138,184,122,0.65)' : 'rgba(138,184,122,0.42)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="12" y1="18.5" x2="12" y2="20.5" stroke={active ? 'rgba(138,184,122,0.38)' : 'rgba(138,184,122,0.22)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="3.5" y1="12" x2="5.5" y2="12" stroke={active ? 'rgba(138,184,122,0.45)' : 'rgba(138,184,122,0.28)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="18.5" y1="12" x2="20.5" y2="12" stroke={active ? 'rgba(138,184,122,0.45)' : 'rgba(138,184,122,0.28)'} strokeWidth="0.75" strokeLinecap="round" />
    <line x1="12" y1="12" x2="12" y2="4.5" stroke={active ? 'rgba(138,184,122,1.0)' : 'rgba(138,184,122,0.80)'} strokeWidth={active ? '1.5' : '1.45'} strokeLinecap="round" />
    <line x1="12" y1="12" x2="16.5" y2="7.5" stroke={active ? 'rgba(138,184,122,0.45)' : 'rgba(138,184,122,0.30)'} strokeWidth="1.0" strokeLinecap="round" />
    {/* Terminal — the signal being found */}
    <circle cx="12" cy="4.5" r="1.5" fill={active ? '#8ab87a' : 'rgba(138,184,122,0.92)'} />
    {/* Anchor — the scanning self */}
    <circle cx="12" cy="12" r="1.0" fill={active ? 'rgba(138,184,122,0.62)' : 'rgba(138,184,122,0.52)'} />
  </svg>
)

// ── PB2 · SPECTRUM (spectrograph readout — identity range) ───────────────────
export const SpectrumIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8.5" stroke={active ? 'rgba(122,184,200,0.20)' : 'rgba(122,184,200,0.14)'} strokeWidth="0.75" />
    <line x1="4" y1="7" x2="13" y2="7" stroke={active ? 'rgba(122,184,200,1.0)' : 'rgba(122,184,200,0.90)'} strokeWidth={active ? '1.5' : '1.45'} strokeLinecap="round" />
    <line x1="4" y1="9.5" x2="17" y2="9.5" stroke={active ? 'rgba(122,184,200,0.78)' : 'rgba(122,184,200,0.70)'} strokeWidth={active ? '1.28' : '1.25'} strokeLinecap="round" />
    <line x1="4" y1="12" x2="15" y2="12" stroke={active ? 'rgba(122,184,200,0.62)' : 'rgba(122,184,200,0.55)'} strokeWidth={active ? '1.12' : '1.10'} strokeLinecap="round" />
    <line x1="4" y1="14.5" x2="11" y2="14.5" stroke={active ? 'rgba(122,184,200,0.48)' : 'rgba(122,184,200,0.42)'} strokeWidth={active ? '0.95' : '0.92'} strokeLinecap="round" />
    <line x1="4" y1="17" x2="14" y2="17" stroke={active ? 'rgba(122,184,200,0.35)' : 'rgba(122,184,200,0.30)'} strokeWidth={active ? '0.8' : '0.78'} strokeLinecap="round" />
    {/* Terminal — dominant frequency apex */}
    <circle cx="13" cy="7" r="1.5" fill={active ? '#7ab8c8' : 'rgba(122,184,200,0.92)'} />
    {/* Anchor — fixed self origin */}
    <circle cx="4" cy="12" r="1.1" fill={active ? 'rgba(122,184,200,0.60)' : 'rgba(122,184,200,0.52)'} />
  </svg>
)

// ── PB3 · CLUSTER (node constellation network — study partners) ──────────────
export const ClusterIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="12" y1="12" x2="7" y2="6.5" stroke={active ? 'rgba(168,159,212,0.65)' : 'rgba(168,159,212,0.45)'} strokeWidth="1.0" strokeLinecap="round" />
    <line x1="12" y1="12" x2="17" y2="6.5" stroke={active ? 'rgba(168,159,212,0.48)' : 'rgba(168,159,212,0.32)'} strokeWidth="0.9" strokeLinecap="round" />
    <line x1="12" y1="12" x2="6" y2="15" stroke={active ? 'rgba(168,159,212,0.40)' : 'rgba(168,159,212,0.28)'} strokeWidth="0.8" strokeLinecap="round" />
    <line x1="12" y1="12" x2="18" y2="15" stroke={active ? 'rgba(168,159,212,0.40)' : 'rgba(168,159,212,0.28)'} strokeWidth="0.8" strokeLinecap="round" />
    <line x1="12" y1="12" x2="12" y2="19.5" stroke={active ? 'rgba(168,159,212,0.32)' : 'rgba(168,159,212,0.22)'} strokeWidth="0.75" strokeLinecap="round" />
    {/* Inter-node connection — shared study relationship */}
    <line x1="7" y1="6.5" x2="17" y2="6.5" stroke={active ? 'rgba(168,159,212,0.52)' : 'rgba(168,159,212,0.36)'} strokeWidth="0.8" strokeLinecap="round" strokeDasharray="1.2 1.8" />
    {/* Terminal — primary partner */}
    <circle cx="7" cy="6.5" r="1.5" fill={active ? '#a89fd4' : 'rgba(168,159,212,0.86)'} />
    <circle cx="17" cy="6.5" r="1.4" fill={active ? 'rgba(168,159,212,0.88)' : 'rgba(168,159,212,0.72)'} />
    <circle cx="6" cy="15" r="1.2" fill={active ? 'rgba(168,159,212,0.70)' : 'rgba(168,159,212,0.58)'} />
    <circle cx="18" cy="15" r="1.2" fill={active ? 'rgba(168,159,212,0.62)' : 'rgba(168,159,212,0.50)'} />
    <circle cx="12" cy="19.5" r="1.1" fill={active ? 'rgba(168,159,212,0.50)' : 'rgba(168,159,212,0.40)'} />
    {/* Anchor — self at center */}
    <circle cx="12" cy="12" r="1.5" fill={active ? 'rgba(168,159,212,0.75)' : 'rgba(168,159,212,0.62)'} />
  </svg>
)

// ── PB4 · LENS (optical aperture — focus room entry) ─────────────────────────
export const LensIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8" stroke={active ? 'rgba(232,201,106,0.85)' : 'rgba(232,201,106,0.62)'} strokeWidth={active ? '1.38' : '1.35'} fill="none" />
    <circle cx="12" cy="12" r="4.5" stroke={active ? 'rgba(232,201,106,0.48)' : 'rgba(232,201,106,0.36)'} strokeWidth="1.0" fill="none" />
    <path d="M8.5 8 C9.5 10 10 11 12 12" stroke={active ? 'rgba(232,201,106,0.92)' : 'rgba(232,201,106,0.72)'} strokeWidth={active ? '1.32' : '1.30'} fill="none" strokeLinecap="round" />
    <path d="M15.5 8 C14.5 10 14 11 12 12" stroke={active ? 'rgba(232,201,106,0.72)' : 'rgba(232,201,106,0.55)'} strokeWidth={active ? '1.22' : '1.20'} fill="none" strokeLinecap="round" />
    <path d="M12 16.5 C12 15 12 14 12 12" stroke={active ? 'rgba(232,201,106,0.55)' : 'rgba(232,201,106,0.42)'} strokeWidth={active ? '1.10' : '1.08'} fill="none" strokeLinecap="round" />
    {/* Threshold — room entry point */}
    <circle cx="12" cy="4" r="1.5" fill={active ? '#e8c96a' : 'rgba(232,201,106,0.82)'} />
    {/* Anchor — shared focus center */}
    <circle cx="12" cy="12" r="1.2" fill={active ? 'rgba(232,201,106,0.68)' : 'rgba(232,201,106,0.58)'} />
  </svg>
)

// ── PB5 · SIGNAL (Pool B waveform variant — flatter cadence) ─────────────────
export const SignalBIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <polyline
      points="2.5,12 5,12 7,8.5 9,15.5 11,10 13,13.5 15,11 17,12 19.5,12"
      stroke={active ? 'rgba(122,184,200,0.96)' : 'rgba(122,184,200,0.75)'}
      strokeWidth={active ? '1.42' : '1.40'}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <line x1="19.5" y1="12" x2="22.5" y2="12" stroke={active ? 'rgba(122,184,200,0.42)' : 'rgba(122,184,200,0.28)'} strokeWidth="1.0" strokeDasharray="1.2 1.8" strokeLinecap="round" />
    {/* Terminal — coordination inflection */}
    <circle cx="7" cy="8.5" r="1.4" fill={active ? '#7ab8c8' : 'rgba(122,184,200,0.92)'} />
    {/* Terminal — reply confirmation */}
    <circle cx="11" cy="10" r="1.2" fill={active ? 'rgba(122,184,200,0.78)' : 'rgba(122,184,200,0.68)'} />
  </svg>
)

// ── B1 · BACK (curved arc + arrowhead — return trajectory) ──────────────────
export const BackIcon = ({ size = 18, className }: I) => (
  <svg {...d(size)} className={className}>
    <path d="M19 12 C19 8.5 16.5 5.5 12.5 5.5 C9.5 5.5 7 7 6 9"
      stroke="rgba(244,240,232,0.50)" strokeWidth="1.4" strokeLinecap="round"/>
    <polyline points="3.5,7.5 6,9 8.5,7"
      stroke="rgba(244,240,232,0.70)" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round"/>
    {/* Terminal (receding) — origin screen */}
    <circle cx="19" cy="12" r="1.2" fill="rgba(244,240,232,0.34)"/>
    {/* Threshold — the moment of return */}
    <circle cx="6" cy="9" r="1.1" fill="rgba(244,240,232,0.58)"/>
  </svg>
)

// ── B2 · CLOSE (X cross — star collapsing inward) ───────────────────────────
export const CloseIcon = ({ size = 18, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="7" y1="7" x2="17" y2="17" stroke="rgba(244,240,232,0.65)" strokeWidth="1.45" strokeLinecap="round"/>
    <line x1="17" y1="7" x2="7" y2="17" stroke="rgba(244,240,232,0.65)" strokeWidth="1.45" strokeLinecap="round"/>
    {/* Terminal — four corners of collapse */}
    {([[7,7],[17,17],[17,7],[7,17]] as const).map(([x,y], i) => (
      <circle key={i} cx={x} cy={y} r="1.2" fill="rgba(244,240,232,0.44)"/>
    ))}
    {/* Anchor (collapsing) — dimmest in set */}
    <circle cx="12" cy="12" r="1.5" fill="rgba(244,240,232,0.20)"/>
  </svg>
)

// ── C · PULSE (send like / radial burst — signal broadcast) ─────────────────
export const PulseIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Outer burst arcs */}
    <path d="M5.5 18.5 C3 15.5 3 8.5 5.5 5.5"
      stroke={active ? 'rgba(200,120,120,0.55)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="1.0" strokeLinecap="round"/>
    <path d="M18.5 5.5 C21 8.5 21 15.5 18.5 18.5"
      stroke={active ? 'rgba(200,120,120,0.35)' : 'rgba(244,240,232,0.10)'}
      strokeWidth="0.8" strokeLinecap="round"/>
    {/* Inner arcs */}
    <path d="M8 16 C6 13.5 6 10.5 8 8"
      stroke={active ? 'rgba(200,120,120,0.75)' : 'rgba(244,240,232,0.28)'}
      strokeWidth="1.2" strokeLinecap="round"/>
    <path d="M16 8 C18 10.5 18 13.5 16 16"
      stroke={active ? 'rgba(200,120,120,0.50)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="1.0" strokeLinecap="round"/>
    {/* Core signal dot — the transmission point */}
    <circle cx="12" cy="12" r="2.2"
      stroke={active ? 'rgba(200,120,120,0.90)' : 'rgba(244,240,232,0.35)'}
      strokeWidth="1.3"/>
    {/* Anchor — the self broadcasting */}
    <circle cx="12" cy="12" r="1.0"
      fill={active ? 'var(--accent-d, #c87878)' : 'rgba(244,240,232,0.45)'}/>
  </svg>
)

// ── C · HOT SCORE (upward arrow + heat — rising signal) ─────────────────────
export const HotScoreIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Vertical lift path */}
    <line x1="12" y1="18" x2="12" y2="8"
      stroke={active ? 'rgba(232,201,106,0.72)' : 'rgba(244,240,232,0.30)'}
      strokeWidth="1.4" strokeLinecap="round"/>
    {/* Arrowhead */}
    <polyline points="8.5,11.5 12,8 15.5,11.5"
      stroke={active ? 'rgba(232,201,106,0.88)' : 'rgba(244,240,232,0.45)'}
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Side flare arcs — heat shimmer */}
    <path d="M9 16 C7.5 14 7.5 12 9 10"
      stroke={active ? 'rgba(224,144,48,0.55)' : 'rgba(244,240,232,0.14)'}
      strokeWidth="0.9" strokeLinecap="round"/>
    <path d="M15 10 C16.5 12 16.5 14 15 16"
      stroke={active ? 'rgba(224,144,48,0.40)' : 'rgba(244,240,232,0.10)'}
      strokeWidth="0.9" strokeLinecap="round"/>
    {/* Terminal — the peak */}
    <circle cx="12" cy="8" r="1.4"
      fill={active ? 'var(--star-gold)' : 'rgba(244,240,232,0.50)'}/>
    {/* Anchor — base of signal */}
    <circle cx="12" cy="18" r="1.0"
      fill={active ? 'rgba(232,201,106,0.45)' : 'rgba(244,240,232,0.22)'}/>
  </svg>
)

// ── M1 · AVATAR ORB (orb with center node — the unset self) ─────────────────
export const AvatarOrbIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="7.5"
      stroke={active ? 'rgba(168,159,212,0.65)' : 'rgba(168,159,212,0.35)'}
      strokeWidth="1.2"/>
    <circle cx="12" cy="12" r="4"
      stroke={active ? 'rgba(168,159,212,0.35)' : 'rgba(168,159,212,0.18)'}
      strokeWidth="0.6"/>
    {/* Anchor — the latent self */}
    <circle cx="12" cy="12" r="1.4"
      fill={active ? 'var(--accent-b, #a89fd4)' : 'rgba(168,159,212,0.55)'}/>
  </svg>
)

// ── H · TEA NAV (cup silhouette — the social ritual) ────────────────────────
export const TeaNavIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Cup body */}
    <path d="M7 9 L8.5 17 L15.5 17 L17 9 Z"
      stroke={active ? 'rgba(200,120,120,0.75)' : 'rgba(244,240,232,0.35)'}
      strokeWidth="1.2" strokeLinejoin="round"/>
    {/* Rim */}
    <line x1="6.5" y1="9" x2="17.5" y2="9"
      stroke={active ? 'rgba(200,120,120,0.55)' : 'rgba(244,240,232,0.25)'}
      strokeWidth="1.0" strokeLinecap="round"/>
    {/* Handle arc */}
    <path d="M15.5 11 C18 11 18 15 15.5 15"
      stroke={active ? 'rgba(200,120,120,0.60)' : 'rgba(244,240,232,0.28)'}
      strokeWidth="1.0" strokeLinecap="round" fill="none"/>
    {/* Steam — signal rising */}
    <path d="M10 7 C10 5.5 11 5.5 11 4"
      stroke={active ? 'rgba(200,120,120,0.45)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="0.8" strokeLinecap="round" fill="none"/>
    <path d="M13 7 C13 5.5 14 5.5 14 4"
      stroke={active ? 'rgba(200,120,120,0.35)' : 'rgba(244,240,232,0.14)'}
      strokeWidth="0.7" strokeLinecap="round" fill="none"/>
    {/* Terminal — steam tip */}
    <circle cx="11" cy="4" r="1.0"
      fill={active ? 'var(--accent-d, #c87878)' : 'rgba(244,240,232,0.35)'}/>
  </svg>
)

// ── I · POOL A BADGE (A-glyph + orbital ring — curated drop) ────────────────
export const PoolABadgeIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8"
      stroke={active ? 'rgba(168,159,212,0.55)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="0.8" strokeDasharray="3 2"/>
    {/* A letterform */}
    <line x1="8.5" y1="16" x2="12" y2="8"
      stroke={active ? 'rgba(168,159,212,0.88)' : 'rgba(244,240,232,0.50)'}
      strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="15.5" y1="16" x2="12" y2="8"
      stroke={active ? 'rgba(168,159,212,0.88)' : 'rgba(244,240,232,0.50)'}
      strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="9.8" y1="13" x2="14.2" y2="13"
      stroke={active ? 'rgba(168,159,212,0.65)' : 'rgba(244,240,232,0.32)'}
      strokeWidth="1.0" strokeLinecap="round"/>
    {/* Terminal — apex */}
    <circle cx="12" cy="8" r="1.2"
      fill={active ? 'var(--accent-b, #a89fd4)' : 'rgba(244,240,232,0.45)'}/>
  </svg>
)

// ── I · POOL B BADGE (B-glyph + orbital ring — open pool) ───────────────────
export const PoolBBadgeIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle cx="12" cy="12" r="8"
      stroke={active ? 'rgba(122,184,200,0.55)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="0.8"/>
    {/* B letterform — spine */}
    <line x1="9" y1="8" x2="9" y2="16"
      stroke={active ? 'rgba(122,184,200,0.88)' : 'rgba(244,240,232,0.50)'}
      strokeWidth="1.4" strokeLinecap="round"/>
    {/* B upper bump */}
    <path d="M9 8 C14 8 14 12 9 12"
      stroke={active ? 'rgba(122,184,200,0.75)' : 'rgba(244,240,232,0.40)'}
      strokeWidth="1.2" strokeLinecap="round" fill="none"/>
    {/* B lower bump */}
    <path d="M9 12 C15 12 15 16 9 16"
      stroke={active ? 'rgba(122,184,200,0.60)' : 'rgba(244,240,232,0.32)'}
      strokeWidth="1.1" strokeLinecap="round" fill="none"/>
    {/* Intersection node */}
    <circle cx="9" cy="12" r="1.1"
      fill={active ? 'var(--accent-c, #7ab8c8)' : 'rgba(244,240,232,0.40)'}/>
  </svg>
)

// ── G3 · PREFERENCE FILTER (aperture iris — tuning the field) ───────────────
export const PreferenceFilterIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Outer guide ring */}
    <circle cx="12" cy="12" r="8"
      stroke={active ? 'rgba(122,184,200,0.30)' : 'rgba(244,240,232,0.12)'}
      strokeWidth="0.6"/>
    {/* Iris blades — three slanted lines through center */}
    <line x1="5" y1="9" x2="19" y2="9"
      stroke={active ? 'rgba(122,184,200,0.65)' : 'rgba(244,240,232,0.35)'}
      strokeWidth="1.2" strokeLinecap="round"/>
    <line x1="5" y1="12" x2="19" y2="12"
      stroke={active ? 'rgba(122,184,200,0.45)' : 'rgba(244,240,232,0.22)'}
      strokeWidth="1.0" strokeLinecap="round"/>
    <line x1="5" y1="15" x2="19" y2="15"
      stroke={active ? 'rgba(122,184,200,0.30)' : 'rgba(244,240,232,0.14)'}
      strokeWidth="0.8" strokeLinecap="round"/>
    {/* Notch indicators — adjustment points */}
    <circle cx="9" cy="9" r="1.2"
      fill={active ? 'var(--accent-c, #7ab8c8)' : 'rgba(244,240,232,0.45)'}/>
    <circle cx="15" cy="12" r="1.0"
      fill={active ? 'rgba(122,184,200,0.65)' : 'rgba(244,240,232,0.28)'}/>
    <circle cx="8" cy="15" r="0.9"
      fill={active ? 'rgba(122,184,200,0.45)' : 'rgba(244,240,232,0.20)'}/>
  </svg>
)

// ── G4 · MENU FIELD (drawer trigger — guided aperture with command rails) ──
export const MenuFieldIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    <circle
      cx="12"
      cy="12"
      r="8.5"
      stroke={active ? 'rgba(232,201,106,0.32)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="0.7"
    />
    <path
      d="M6 8.5 H18"
      stroke={active ? 'rgba(232,201,106,0.82)' : 'rgba(244,240,232,0.62)'}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M8 12 H16"
      stroke={active ? 'rgba(232,201,106,0.58)' : 'rgba(244,240,232,0.4)'}
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <path
      d="M9.5 15.5 H14.5"
      stroke={active ? 'rgba(232,201,106,0.36)' : 'rgba(244,240,232,0.24)'}
      strokeWidth="0.95"
      strokeLinecap="round"
    />
    <circle
      cx="8"
      cy="8.5"
      r="1.25"
      fill={active ? 'var(--star-gold)' : 'rgba(244,240,232,0.78)'}
    />
    <circle
      cx="15.5"
      cy="12"
      r="1.05"
      fill={active ? 'rgba(232,201,106,0.68)' : 'rgba(244,240,232,0.42)'}
    />
    <circle
      cx="12"
      cy="15.5"
      r="0.95"
      fill={active ? 'rgba(232,201,106,0.44)' : 'rgba(244,240,232,0.28)'}
    />
  </svg>
)

// ── N3 · SAFETY POLICY (shield doc — trust layer) ───────────────────────────
export const SafetyPolicyIcon = ({ size = 18, active = false, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Shield outline */}
    <path d="M12 3.5 L19 6.5 L19 12 C19 16 15.5 19.5 12 20.5 C8.5 19.5 5 16 5 12 L5 6.5 Z"
      stroke={active ? 'rgba(224,144,48,0.70)' : 'rgba(244,240,232,0.25)'}
      strokeWidth="1.1" strokeLinejoin="round"/>
    {/* Document lines inside shield */}
    <line x1="9" y1="10" x2="15" y2="10"
      stroke={active ? 'rgba(224,144,48,0.55)' : 'rgba(244,240,232,0.22)'}
      strokeWidth="0.9" strokeLinecap="round"/>
    <line x1="9" y1="13" x2="15" y2="13"
      stroke={active ? 'rgba(224,144,48,0.40)' : 'rgba(244,240,232,0.16)'}
      strokeWidth="0.8" strokeLinecap="round"/>
    <line x1="9" y1="16" x2="13" y2="16"
      stroke={active ? 'rgba(224,144,48,0.28)' : 'rgba(244,240,232,0.12)'}
      strokeWidth="0.75" strokeLinecap="round"/>
    {/* Apex node — the trust point */}
    <circle cx="12" cy="7" r="1.2"
      fill={active ? 'var(--filament, #e09030)' : 'rgba(244,240,232,0.40)'}/>
  </svg>
)

// ── E1 · SOUND ON (concentric arcs + anchor dot — transmitting) ─────────────
export const SoundOnIcon = ({ size = 16, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Anchor — sound origin */}
    <circle cx="6" cy="12" r="1.4" fill="rgba(244,240,232,0.65)"/>
    <path d="M8 8.5 C10.5 8.5 12.5 10 12.5 12 C12.5 14 10.5 15.5 8 15.5"
      stroke="rgba(244,240,232,0.40)" strokeWidth="1.2" strokeLinecap="round"/>
    <path d="M9.5 6 C13.5 6 16.5 8.5 16.5 12 C16.5 15.5 13.5 18 9.5 18"
      stroke="rgba(244,240,232,0.25)" strokeWidth="1.0" strokeLinecap="round"/>
    <path d="M11 3.5 C16.5 3.5 20.5 7.2 20.5 12 C20.5 16.8 16.5 20.5 11 20.5"
      stroke="rgba(244,240,232,0.12)" strokeWidth="0.8" strokeLinecap="round"/>
  </svg>
)

// ── E2 · SOUND OFF (dimmed anchor + X cross through wave) ───────────────────
export const SoundOffIcon = ({ size = 16, className }: I) => (
  <svg {...d(size)} className={className}>
    {/* Anchor — dimmed, not transmitting */}
    <circle cx="6" cy="12" r="1.4" fill="rgba(244,240,232,0.30)"/>
    <line x1="8" y1="12" x2="17" y2="12" stroke="rgba(244,240,232,0.25)" strokeWidth="1.1" strokeLinecap="round"/>
    <line x1="15.5" y1="9.5" x2="19" y2="14.5" stroke="rgba(244,240,232,0.42)" strokeWidth="1.3" strokeLinecap="round"/>
    <line x1="19" y1="9.5" x2="15.5" y2="14.5" stroke="rgba(244,240,232,0.42)" strokeWidth="1.3" strokeLinecap="round"/>
    {/* Terminal — Close grammar reused */}
    {([[15.5,9.5],[19,9.5],[15.5,14.5],[19,14.5]] as const).map(([x,y], i) => (
      <circle key={i} cx={x} cy={y} r="1.0" fill="rgba(244,240,232,0.30)"/>
    ))}
  </svg>
)

// ── C1 · UPLOAD (upward shaft + arrowhead — sending into system) ─────────────
export const UploadIcon = ({ size = 18, className }: I) => (
  <svg {...d(size)} className={className}>
    <line x1="5" y1="18" x2="19" y2="18"
      stroke="rgba(244,240,232,0.22)" strokeWidth="1.0" strokeLinecap="round" strokeDasharray="1 2"/>
    <line x1="12" y1="16" x2="12" y2="7"
      stroke="rgba(232,201,106,0.65)" strokeWidth="1.4" strokeLinecap="round"/>
    <line x1="12" y1="7" x2="8.5" y2="11"
      stroke="rgba(232,201,106,0.75)" strokeWidth="1.45" strokeLinecap="round"/>
    <line x1="12" y1="7" x2="15.5" y2="11"
      stroke="rgba(232,201,106,0.75)" strokeWidth="1.45" strokeLinecap="round"/>
    {/* Terminal — new star entering system */}
    <circle cx="12" cy="7" r="1.6" fill="var(--star-gold)" opacity="0.95"/>
    {/* Threshold — crossing into Connexa */}
    <circle cx="12" cy="18" r="1.1" fill="rgba(244,240,232,0.28)"/>
  </svg>
)
