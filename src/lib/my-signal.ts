export type SignalPool = 'corridor' | 'constellation'
export type OrbitalIntent = 'perihelion' | 'aphelion'

export type StellarClassCode = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M'

export type StellarClass = {
  code: StellarClassCode
  name: string
  descriptor: string
  summary: string
}

export type SpectrumBandId =
  | 'intellect'
  | 'social'
  | 'creative'
  | 'vitality'
  | 'emotional'
  | 'spiritual'

export type SpectrumBand = {
  id: SpectrumBandId
  label: string
  shortLabel: string
  value: number
  warmColor: string
  coolColor: string
}

export type SignalFactor = {
  id: string
  label: string
  value: number
  weight: number
}

export type SignalStrength = {
  score: number
  bars: number
  factors: SignalFactor[]
  mutedFactors: string[]
}

export type LightCurvePoint = {
  day: number
  value: number
}

export type SignalProfileInput = {
  id?: string | null
  name?: string | null
  photos?: string[] | null
  department?: string | null
  year?: string | null
  hostel?: string | null
  looking_for?: string | null
  interests?: string[] | null
  bio?: string | null
  prompt_responses?: unknown
  field_activity_type?: string | null
  field_activity_sub?: string | null
  clubs?: string[] | null
}

export type SignalViewModel = {
  seed: string
  displayName: string
  heroPhoto: string | null
  avatarInitial: string
  subtitle: string
  stellarClass: StellarClass
  signalStrength: SignalStrength
  orbitalIntentDefault: OrbitalIntent
  spectrum: SpectrumBand[]
  cosmicAddress: string
  tags: string[]
  lightCurve: LightCurvePoint[]
}

const STELLAR_CLASSES: StellarClass[] = [
  { code: 'O', name: 'The Catalyst', descriptor: 'Rare intensity', summary: 'Revolutionary, fast-burning, decisive.' },
  { code: 'B', name: 'The Pioneer', descriptor: 'Luminous momentum', summary: 'Driven, curious, and socially magnetic.' },
  { code: 'A', name: 'The Radiant', descriptor: 'Bright energy', summary: 'Leaves an afterglow in every room.' },
  { code: 'F', name: 'The Weaver', descriptor: 'Adaptive bridges', summary: 'Connects people, ideas, and worlds.' },
  { code: 'G', name: 'The Steadfast', descriptor: 'Reliable warmth', summary: 'Stable, balanced, and long-horizon.' },
  { code: 'K', name: 'The Anchor', descriptor: 'Quiet magnetism', summary: 'Deep loyalty with grounded presence.' },
  { code: 'M', name: 'The Mystic', descriptor: 'Ancient calm', summary: 'Introspective, deep, and observant.' },
]

const SPECTRUM_META: Array<{
  id: SpectrumBandId
  label: string
  shortLabel: string
  warmColor: string
  coolColor: string
}> = [
  {
    id: 'intellect',
    label: 'Intellect',
    shortLabel: 'Intellect',
    warmColor: 'linear-gradient(90deg, rgba(122,184,200,.92), rgba(90,150,168,.62))',
    coolColor: 'linear-gradient(90deg, rgba(168,159,212,.92), rgba(140,130,180,.62))',
  },
  {
    id: 'social',
    label: 'Social Warmth',
    shortLabel: 'Social',
    warmColor: 'linear-gradient(90deg, rgba(138,184,122,.92), rgba(100,148,88,.62))',
    coolColor: 'linear-gradient(90deg, rgba(122,184,200,.92), rgba(90,150,168,.62))',
  },
  {
    id: 'creative',
    label: 'Creative Energy',
    shortLabel: 'Create',
    warmColor: 'linear-gradient(90deg, rgba(232,201,106,.92), rgba(200,168,80,.62))',
    coolColor: 'linear-gradient(90deg, rgba(200,160,240,.92), rgba(160,120,200,.62))',
  },
  {
    id: 'vitality',
    label: 'Physical Vitality',
    shortLabel: 'Vital',
    warmColor: 'linear-gradient(90deg, rgba(138,184,122,.92), rgba(122,184,200,.62))',
    coolColor: 'linear-gradient(90deg, rgba(138,184,122,.92), rgba(100,148,88,.62))',
  },
  {
    id: 'emotional',
    label: 'Emotional Openness',
    shortLabel: 'Heart',
    warmColor: 'linear-gradient(90deg, rgba(200,120,120,.92), rgba(160,88,88,.62))',
    coolColor: 'linear-gradient(90deg, rgba(200,120,120,.92), rgba(160,88,88,.62))',
  },
  {
    id: 'spiritual',
    label: 'Spiritual Curiosity',
    shortLabel: 'Soul',
    warmColor: 'linear-gradient(90deg, rgba(168,159,212,.92), rgba(122,184,200,.62))',
    coolColor: 'linear-gradient(90deg, rgba(80,140,200,.92), rgba(50,100,160,.62))',
  },
]

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function seededUnit(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

function normalizeList(input: string[] | null | undefined): string[] {
  if (!Array.isArray(input)) return []
  return Array.from(
    new Set(
      input
        .map((item) => item?.trim())
        .filter((item): item is string => Boolean(item)),
    ),
  )
}

function promptCount(promptResponses: unknown): number {
  return Array.isArray(promptResponses) ? promptResponses.length : 0
}

function departmentShort(department: string | null | undefined): string {
  if (!department) return 'General'
  const words = department
    .replace(/&/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .filter(Boolean)
  return words.length > 1 ? words.join('') : department.slice(0, 4).toUpperCase()
}

function hostelToken(hostel: string | null | undefined): string {
  if (!hostel) return 'H?-Wing'
  const digit = hostel.match(/\d+/)?.[0]
  if (digit) return `H${digit}-Wing`
  return hostel.length > 10 ? `${hostel.slice(0, 10)}…` : hostel
}

function batchToken(year: string | null | undefined): string {
  if (!year) return '2026'
  const digits = year.match(/\d+/)?.[0]
  if (digits && digits.length >= 4) return digits.slice(0, 4)
  const y = digits ? Number.parseInt(digits, 10) : 2
  const safeYear = Number.isNaN(y) ? 2 : clamp(y, 1, 6)
  return String(2024 + safeYear)
}

function zodiacSector(zodiac: string | null | undefined): string {
  if (!zodiac) return 'Lyra-Sector'
  const base = zodiac.trim()
  if (!base) return 'Lyra-Sector'
  return `${base[0].toUpperCase()}${base.slice(1).toLowerCase()}-Sector`
}

function firstPhoto(photos: string[] | null | undefined): string | null {
  const list = normalizeList(photos)
  return list[0] ?? null
}

function initialFromName(name: string | null | undefined): string {
  if (!name) return '✦'
  const initials = name
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase())
    .filter(Boolean)
    .join('')
  return initials.slice(0, 2) || '✦'
}

function keywordBoosts(profile: SignalProfileInput): Record<SpectrumBandId, number> {
  const tags = [...normalizeList(profile.interests), ...normalizeList(profile.clubs)]
    .join(' ')
    .toLowerCase()
  const boosts: Record<SpectrumBandId, number> = {
    intellect: 0,
    social: 0,
    creative: 0,
    vitality: 0,
    emotional: 0,
    spiritual: 0,
  }
  if (tags.match(/code|research|math|physics|robot|quiz|systems/)) boosts.intellect += 0.35
  if (tags.match(/dance|music|poetry|design|film|art|writing|theatre/)) boosts.creative += 0.32
  if (tags.match(/run|sports|athletic|fitness|nso|ncc/)) boosts.vitality += 0.32
  if (tags.match(/social|mentorship|nss|debate|community|chai|friends/)) boosts.social += 0.3
  if (tags.match(/philosophy|journal|mind|soul|astro|astronomy|meditation/)) boosts.spiritual += 0.28
  if (tags.match(/story|care|therapy|wellness|empathy|heart/)) boosts.emotional += 0.28
  return boosts
}

export function resolveVisualPool(poolKey: string | null | undefined): SignalPool {
  return poolKey === 'A' ? 'constellation' : 'corridor'
}

export function inferOrbitalIntent(profile: SignalProfileInput): OrbitalIntent {
  const source = (profile.looking_for || '').toLowerCase()
  if (!source) return 'perihelion'
  if (source.match(/casual|friends|network|explore|open|social/)) return 'aphelion'
  return 'perihelion'
}

export function deriveStellarClass(profile: SignalProfileInput, zodiac: string | null): StellarClass {
  const prompts = promptCount(profile.prompt_responses)
  const listCount = normalizeList(profile.interests).length + normalizeList(profile.clubs).length
  const seed = `${profile.id ?? 'anon'}:${zodiac ?? 'none'}:${prompts}:${listCount}`
  const offset = prompts >= 4 ? 1 : 0
  const idx = (Math.floor(seededUnit(seed) * STELLAR_CLASSES.length) + offset) % STELLAR_CLASSES.length
  return STELLAR_CLASSES[idx]
}

export function deriveSignalStrength(profile: SignalProfileInput): SignalStrength {
  const prompts = promptCount(profile.prompt_responses)
  const interests = normalizeList(profile.interests).length
  const clubs = normalizeList(profile.clubs).length

  const factors: SignalFactor[] = [
    { id: 'identity', label: 'Identity', value: profile.name ? 1 : 0, weight: 16 },
    { id: 'photo', label: 'Hero Photo', value: firstPhoto(profile.photos) ? 1 : 0, weight: 18 },
    {
      id: 'campus',
      label: 'Campus Coordinates',
      value: profile.department && profile.year && profile.hostel ? 1 : 0,
      weight: 18,
    },
    { id: 'expressive', label: 'Prompts', value: clamp(prompts / 3, 0, 1), weight: 16 },
    { id: 'interests', label: 'Nebulae', value: clamp((interests + clubs) / 6, 0, 1), weight: 16 },
    { id: 'self-note', label: 'Bio Signal', value: profile.bio ? 1 : 0, weight: 8 },
    {
      id: 'field',
      label: 'Field Activity',
      value: profile.field_activity_type ? 1 : 0,
      weight: 8,
    },
  ]

  const raw = factors.reduce((sum, factor) => sum + factor.weight * factor.value, 0)
  const score = Math.round(clamp(raw, 0, 100))
  const bars = clamp(Math.round(score / 20), 0, 5)
  const mutedFactors = factors.filter((factor) => factor.value < 0.35).map((factor) => factor.label)

  return { score, bars, factors, mutedFactors }
}

export function deriveSpectrum(profile: SignalProfileInput, zodiac: string | null): SpectrumBand[] {
  const boosts = keywordBoosts(profile)
  const zodiacSeed = zodiac ? zodiac.toLowerCase() : 'none'
  const base = SPECTRUM_META.map((band, index) => {
    const seeded = seededUnit(`${profile.id ?? 'anon'}:${band.id}:${zodiacSeed}:${index}`)
    const value = clamp(1.2 + seeded * 1.25 + boosts[band.id], 0.9, 3.35)
    return {
      ...band,
      value,
    }
  })

  const sum = base.reduce((total, band) => total + band.value, 0)
  const target = 12
  return base.map((band) => ({
    ...band,
    value: clamp((band.value / sum) * target, 0.85, 3.8),
  }))
}

export function deriveCosmicAddress(
  profile: SignalProfileInput,
  zodiac: string | null,
  visualPool: SignalPool,
): string {
  const dept = departmentShort(profile.department)
  const batch = batchToken(profile.year)

  if (visualPool === 'corridor') {
    return `${hostelToken(profile.hostel)} · ${dept}-Nebula · ${batch}-Batch · IITB`
  }

  return `${zodiacSector(zodiac)} · ${dept}-Nebula · ${batch}-Batch · IITB-Sky`
}

export function buildLightCurve(seed: string, strength: number): LightCurvePoint[] {
  const points: LightCurvePoint[] = []
  const phase = seededUnit(`${seed}:phase`) * Math.PI * 2
  const baseline = clamp(0.2 + (strength / 100) * 0.5, 0.15, 0.84)
  const peakA = Math.floor(seededUnit(`${seed}:peakA`) * 12) + 8
  const peakB = Math.floor(seededUnit(`${seed}:peakB`) * 10) + 18

  for (let day = 1; day <= 30; day += 1) {
    const wave = Math.sin(day * 0.34 + phase) * 0.12
    const noise = seededUnit(`${seed}:day:${day}`) * 0.12 - 0.06
    let value = baseline + wave + noise
    if (day === peakA || day === peakB) value += 0.2
    value = clamp(value, 0.08, 0.95)
    points.push({ day, value: Number.parseFloat(value.toFixed(4)) })
  }

  return points
}

export function buildSignalViewModel(
  profile: SignalProfileInput,
  zodiac: string | null,
  visualPool: SignalPool,
): SignalViewModel {
  const signalStrength = deriveSignalStrength(profile)
  const stellarClass = deriveStellarClass(profile, zodiac)
  const spectrum = deriveSpectrum(profile, zodiac)
  const safeName = profile.name?.trim() || 'Unnamed Signal'
  const tags = Array.from(new Set([...normalizeList(profile.interests), ...normalizeList(profile.clubs)])).slice(0, 6)
  const seed = `${profile.id ?? safeName}:${visualPool}:${zodiac ?? 'none'}`

  return {
    seed,
    displayName: safeName,
    heroPhoto: firstPhoto(profile.photos),
    avatarInitial: initialFromName(safeName),
    subtitle:
      visualPool === 'corridor'
        ? `${profile.hostel || 'Hostel Wing'} · ${departmentShort(profile.department)} · ${profile.year || 'Year'}`
        : `${zodiac ? zodiac[0].toUpperCase() + zodiac.slice(1).toLowerCase() : 'Lyra'} · ${departmentShort(profile.department)} · ${profile.year || 'Year'}`,
    stellarClass,
    signalStrength,
    orbitalIntentDefault: inferOrbitalIntent(profile),
    spectrum,
    cosmicAddress: deriveCosmicAddress(profile, zodiac, visualPool),
    tags: tags.length > 0 ? tags : ['signal pending', 'new orbit', 'campus frequency'],
    lightCurve: buildLightCurve(seed, signalStrength.score),
  }
}
