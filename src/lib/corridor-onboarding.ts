export type CorridorPoolId = 'ws' | 'dm' | 'co' | 'cf' | 'am'

export type CorridorPromptQuestion = {
  n: number
  text: string
  poolId: CorridorPoolId
  poolName: string
}

export const CORRIDOR_PROMPT_POOLS: Array<{
  id: CorridorPoolId
  name: string
  theme: string
  questions: Array<{ n: number; text: string }>
}> = [
  {
    id: 'ws',
    name: 'Work Style',
    theme: 'How you actually study, not how you wish you did.',
    questions: [
      { n: 1, text: 'Do you need silence to focus, or does ambient noise help?' },
      { n: 2, text: 'Describe a time you truly understood something difficult.' },
      { n: 3, text: 'What is your tell that you are in flow?' },
      { n: 4, text: 'If your study method was a person, would you like them?' },
    ],
  },
  {
    id: 'dm',
    name: 'Depth Mode',
    theme: 'How far down the rabbit hole do you go?',
    questions: [
      { n: 5, text: 'What is the last non-syllabus thing you learned deeply?' },
      { n: 6, text: 'Depth or breadth: which has cost you more?' },
      { n: 7, text: 'What is the best explanation you gave to an outsider?' },
      { n: 8, text: 'A topic you would study with zero career value?' },
    ],
  },
  {
    id: 'co',
    name: 'Collaboration',
    theme: 'What you are actually like to work with.',
    questions: [
      { n: 9, text: 'When stuck, do you think alone first or talk it out?' },
      { n: 10, text: 'What do you contribute that groups rarely notice?' },
      { n: 11, text: 'What made your worst group project fail?' },
      { n: 12, text: 'What is one thing your ideal partner should never do?' },
    ],
  },
  {
    id: 'cf',
    name: 'Campus Flow',
    theme: 'IITB-specific academic texture.',
    questions: [
      { n: 13, text: 'Where on campus do you think best, and when?' },
      { n: 14, text: 'Which course changed how you see life outside class?' },
      { n: 15, text: 'Describe your ideal study session end-to-end.' },
      { n: 16, text: 'What unspoken pressure exists in your department?' },
    ],
  },
  {
    id: 'am',
    name: 'Ambition',
    theme: 'What you are building toward and at what cost.',
    questions: [
      { n: 17, text: 'Master your field, or escape it into something else?' },
      { n: 18, text: 'What does a good CPI mean to you, and what does it cost?' },
      { n: 19, text: 'Would you pick a different branch if you could?' },
      { n: 20, text: 'What should a partner know about your failure cycle?' },
    ],
  },
]

const FREQUENCY_CLASS_MAP: Record<string, string> = {
  'dm,ws': 'Deep Focus',
  'co,dm': 'Orbit Thinker',
  'cf,co': 'Catalyst',
  'am,ws': 'Navigator',
  'am,dm': 'Signal Node',
  'cf,ws': 'Flux State',
}

export function deriveFrequencyClass(poolIds: CorridorPoolId[]): string {
  const unique = [...new Set(poolIds)].sort()
  if (unique.length === 0) return 'Deep Focus'
  if (unique.length === 1) {
    const only = unique[0]
    if (only === 'co') return 'Catalyst'
    if (only === 'cf') return 'Flux State'
    if (only === 'am') return 'Navigator'
    if (only === 'dm') return 'Orbit Thinker'
    return 'Deep Focus'
  }

  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const key = [unique[i], unique[j]].sort().join(',')
      if (FREQUENCY_CLASS_MAP[key]) return FREQUENCY_CLASS_MAP[key]
    }
  }

  return 'Signal Node'
}

export const SUBJECT_BELTS: Array<{ id: string; name: string; topics: string[] }> = [
  {
    id: 'core_sciences',
    name: 'Core Sciences Belt',
    topics: ['pure_maths', 'applied_maths', 'theoretical_physics', 'chemistry', 'statistics', 'biology'],
  },
  {
    id: 'applied_tech',
    name: 'Applied Tech Belt',
    topics: ['algorithms', 'ml', 'systems', 'electronics', 'mechanics', 'control_theory'],
  },
  {
    id: 'humanities_plus',
    name: 'Humanities+ Belt',
    topics: ['economics', 'philosophy', 'psychology', 'policy', 'design', 'communication'],
  },
  {
    id: 'interdisciplinary',
    name: 'Interdisciplinary Belt',
    topics: ['computational_biology', 'hci', 'climate', 'fintech', 'robotics', 'data_storytelling'],
  },
]

export const CADENCE_WINDOWS = ['morning', 'afternoon', 'evening', 'late_night', 'flexible'] as const
export const CADENCE_SPOTS = ['library', 'department_lab', 'hostel_room', 'cafe_92', 'vmcc', 'quiet_corner'] as const
export const CADENCE_MODES = ['solo_presence', 'pair_orbit', 'group_cluster'] as const
