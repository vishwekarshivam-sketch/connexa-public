'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const YEARS = ['1st', '2nd', '3rd', '4th', '5th+', 'PG']
const LOOKING_FOR = ['Friendship', 'Dating', 'Open to both']
const DEPARTMENTS = ['CSE', 'EE', 'ME', 'EP', 'ECO', 'IEOR', 'BS MATHS', 'BS CHEM', 'CHEM', 'MEMS', 'ENERGY SCIENCE', 'OTHERS']

const INTEREST_GROUPS = [
  {
    title: 'Clubs',
    subtitle: 'Cultural circles at IIT Bombay',
    options: ['Fourthwall', 'Literati', 'We Speak', 'InSync', 'SilverScreen']
  },
  {
    title: 'Tech teams',
    subtitle: 'Build-heavy student teams',
    options: ['Team Rakshak', 'AUV IIT Bombay', 'IIT Bombay Racing', 'IITB Rocket Team', 'Team Shunya']
  },
  {
    title: 'NSO sports',
    subtitle: 'Hostel-ground energy',
    options: ['NSO Football', 'NSO Cricket', 'NSO Athletics', 'NSO Basketball', 'NSO Badminton', 'NSO Volleyball', 'NSO Table Tennis']
  }
]

const DETAIL_HINTS = [
  'Pick one club + one tech team. It makes your profile feel balanced.',
  'If you loved Mood Indigo, Fourthwall or InSync can be a perfect signal.',
  'Tech + sports combos usually get better conversation starters.',
  'OTHERS includes Civil and interdisciplinary programs too.'
]

export default function OnboardingDetails() {
  const router = useRouter()
  const [dept, setDept] = useState('')
  const [year, setYear] = useState('')
  const [lookingFor, setLookingFor] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [bio, setBio] = useState('')
  const [hintIndex, setHintIndex] = useState(0)
  const [toastMessage, setToastMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const timer = setInterval(() => {
      setHintIndex(prev => (prev + 1) % DETAIL_HINTS.length)
    }, 3100)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(''), 1800)
    return () => clearTimeout(timer)
  }, [toastMessage])

  function toggleInterest(t: string) {
    setInterests(prev => {
      if (prev.includes(t)) {
        setToastMessage(`${t} removed`)
        return prev.filter(x => x !== t)
      }

      if (prev.length >= 5) {
        setToastMessage('You can add up to 5 interests')
        return prev
      }

      setToastMessage(`${t} added`)
      return [...prev, t]
    })
  }

  function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`powai-chip ${selected ? 'is-active' : ''}`}
      >
        {label}
      </button>
    )
  }

  async function handleFinish() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaving(false)
      return
    }

    await supabase.from('profiles').upsert({
      id: user.id,
      department: dept,
      year,
      looking_for: lookingFor,
      interests,
      bio,
      is_visible: true,
    })

    router.push('/onboarding/prompts')
  }

  return (
    <div className="powai-shell min-h-screen flex flex-col px-4 pt-5 pb-6">
      <div className="powai-glow powai-glow-1" />
      <div className="powai-glow powai-glow-2" />

      <header className="relative z-10 mb-5">
        <div className="flex items-center justify-between mb-3">
          <p className="powai-overline">Profile setup</p>
          <p className="powai-progress-pill">Step 2 of 4</p>
        </div>
        <h1 className="font-display-premium powai-title">About you</h1>
        <p className="powai-subtitle">Sunset Powai mood, but more you.</p>
      </header>

      <main className="relative z-10 powai-card powai-detail-card flex-1 flex flex-col overflow-y-auto">
        <div className="flex gap-2 mb-5 justify-center">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-1.5 rounded-full"
              style={{ background: i === 2 ? '#7D241D' : '#EACFBA', width: i === 2 ? 34 : 16 }} />
          ))}
        </div>

        <div className="mb-4">
          <p className="powai-label">Department</p>
          <div className="flex flex-wrap gap-2">
            {DEPARTMENTS.map(d => <Chip key={d} label={d} selected={dept === d} onClick={() => setDept(d)} />)}
          </div>
          <p className="powai-mini-note">OTHERS also covers Civil and interdisciplinary branches.</p>
        </div>

        <div className="mb-4">
          <p className="powai-label">Year of study</p>
          <div className="flex flex-wrap gap-2">
            {YEARS.map(y => <Chip key={y} label={y} selected={year === y} onClick={() => setYear(y)} />)}
          </div>
        </div>

        <div className="mb-4">
          <p className="powai-label">Looking for</p>
          <div className="flex flex-wrap gap-2">
            {LOOKING_FOR.map(l => <Chip key={l} label={l} selected={lookingFor === l} onClick={() => setLookingFor(l)} />)}
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="powai-label m-0">Interests</p>
            <p className="powai-counter">{interests.length}/5</p>
          </div>

          <div className="powai-detail-hint mb-3">
            <p className="font-handwritten powai-hint-label">Hint</p>
            <p key={hintIndex} className="powai-hint-text">{DETAIL_HINTS[hintIndex]}</p>
          </div>

          <div className="flex flex-col gap-3">
            {INTEREST_GROUPS.map(group => (
              <section key={group.title} className="powai-interest-group">
                <div className="mb-2">
                  <p className="powai-group-title">{group.title}</p>
                  <p className="powai-group-subtitle">{group.subtitle}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.options.map(option => (
                    <Chip
                      key={option}
                      label={option}
                      selected={interests.includes(option)}
                      onClick={() => toggleInterest(option)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div>
          <p className="powai-label">Short bio</p>
          <textarea
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Tell people a bit about yourself..."
            maxLength={200}
            rows={3}
            className="powai-input w-full resize-none"
          />
          <p className="text-xs text-right mt-1" style={{ color: '#845656' }}>{bio.length}/200</p>
        </div>

        <button
          onClick={handleFinish}
          disabled={!dept || !year || !lookingFor || interests.length === 0 || saving}
          className="powai-cta w-full py-4 rounded-2xl font-semibold text-base mt-6 disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>
      </main>

      {toastMessage ? (
        <div className="powai-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      ) : null}
    </div>
  )
}
