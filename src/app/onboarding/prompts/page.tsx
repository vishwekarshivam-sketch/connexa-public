'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type PromptGroup = {
  title: string
  questions: string[]
}

const PROMPT_GROUPS: PromptGroup[] = [
  {
    title: 'MYSELF / LIFE',
    questions: [
      'How do you deal with a failure or setback?',
      'What is one habit that keeps you grounded during a hectic week?',
      'What is the best part of IIT Bombay for you?',
      'What do you hate the most about IIT Bombay?',
      'When people first meet you, what do they usually get wrong about you?',
      'What kind of day instantly makes you feel alive?'
    ]
  },
  {
    title: 'DATING LIFE',
    questions: [
      'What does a genuinely great first date look like to you?',
      'What is your biggest green flag in someone?',
      'What is one dating red flag you never ignore?',
      'Are you more into deep conversations or playful banter first?',
      'How do you show care when you really like someone?',
      'What is your ideal Powai date plan after classes?'
    ]
  },
  {
    title: 'CAREER',
    questions: [
      'What are you optimizing for right now: impact, money, learning, or freedom?',
      'What kind of work would make you excited to wake up early?',
      'Would you pick a stable role or a risky startup bet?',
      'What is one IITB course that genuinely changed your thinking?',
      'How do you reset after an internship or placement rejection?',
      'If you could build one startup from IITB hostels, what would it be?'
    ]
  },
  {
    title: 'FAMILY',
    questions: [
      'What family value do you want to carry forward in your life?',
      'How often do you call home, and who do you talk to the most?',
      'Are you someone who likes big family gatherings or quiet time?',
      'What family tradition matters to you the most?',
      'What is one lesson from home you still follow at IITB?',
      'How do you balance independence and family expectations?'
    ]
  },
  {
    title: 'EXTRA CURRICULAR',
    questions: [
      'Which IITB club or team has shaped your personality the most?',
      'Mood Indigo or Techfest: which vibe feels more like you?',
      'What is one non-academic thing you are proud of this year?',
      'If you had one free evening on campus, where would you go first?',
      'What kind of extracurricular role suits you: lead, build, perform, or support?',
      'Which event memory from IITB still gives you goosebumps?'
    ]
  },
  {
    title: 'CAMPUS VIBE',
    questions: [
      'Hostel wing night-outs or quiet library corners?',
      'Which spot on campus feels like your reset button?',
      'Sunrise walks or late-night chai at Powai side?',
      'What is your comfort food order during a rough week?',
      'What is one small IITB ritual that outsiders never understand?',
      'If a friend visits IITB for one day, what are your top two must-show spots?'
    ]
  }
]

export default function OnboardingPrompts() {
  const router = useRouter()
  const supabase = createClient()
  const [activeCategory, setActiveCategory] = useState(PROMPT_GROUPS[0].title)
  const [selectedPromptIds, setSelectedPromptIds] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const questionItems = useMemo(
    () => PROMPT_GROUPS.flatMap(group =>
      group.questions.map((question, index) => ({
        id: `${group.title}-${index}`,
        category: group.title,
        question
      }))
    ),
    []
  )

  const activeQuestions = questionItems.filter(item => item.category === activeCategory)
  const selectedQuestions = questionItems.filter(item => selectedPromptIds.includes(item.id))
  const allAnswered = selectedQuestions.every(item => (answers[item.id] || '').trim().length > 0)

  function showToast(message: string) {
    setToastMessage(message)
    window.setTimeout(() => setToastMessage(''), 1800)
  }

  function togglePrompt(id: string) {
    setSelectedPromptIds(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(item => item !== id)
        showToast('Prompt removed')
        return next
      }

      if (prev.length >= 3) {
        showToast('Choose exactly 3 prompts')
        return prev
      }

      showToast('Prompt selected')
      return [...prev, id]
    })
  }

  async function handleContinue() {
    if (selectedPromptIds.length !== 3 || !allAnswered) return
    setSaving(true)

    const promptResponses = selectedQuestions.map(item => ({
      category: item.category,
      question: item.question,
      answer: (answers[item.id] || '').trim()
    }))

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        prompt_responses: promptResponses,
        onboarding_completed: true,
        is_visible: true
      }, { onConflict: 'id' })

    if (error) {
      setSaving(false)
      showToast('Could not save prompts. Please retry.')
      return
    }

    router.push('/discover')
  }

  return (
    <div className="powai-shell min-h-screen flex flex-col px-4 pt-5 pb-6">
      <div className="powai-glow powai-glow-1" />
      <div className="powai-glow powai-glow-2" />

      <header className="relative z-10 mb-5">
        <div className="flex items-center justify-between mb-3">
          <p className="powai-overline">Profile setup</p>
          <p className="powai-progress-pill">Step 3 of 4</p>
        </div>
        <h1 className="font-display-premium powai-title">Your personality prompts</h1>
        <p className="powai-subtitle">Choose 3 prompts and answer them. This is what people remember.</p>
      </header>

      <main className="relative z-10 powai-card powai-prompts-card flex-1 flex flex-col overflow-y-auto">
        <div className="flex gap-2 mb-5 justify-center">
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="h-1.5 rounded-full"
              style={{ background: i === 3 ? '#7D241D' : '#EACFBA', width: i === 3 ? 34 : 16 }}
            />
          ))}
        </div>

        <div className="powai-prompts-summary mb-4">
          <p className="powai-label m-0">Selected prompts</p>
          <p className="powai-counter">{selectedPromptIds.length}/3</p>
        </div>

        <div className="powai-category-strip mb-4">
          {PROMPT_GROUPS.map(group => (
            <button
              type="button"
              key={group.title}
              onClick={() => setActiveCategory(group.title)}
              className={`powai-category-pill ${activeCategory === group.title ? 'is-active' : ''}`}
            >
              {group.title}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 mb-4">
          {activeQuestions.map(item => {
            const selected = selectedPromptIds.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePrompt(item.id)}
                className={`powai-question-card ${selected ? 'is-active' : ''}`}
              >
                <span className="powai-question-index">{selected ? '✓' : '?'}</span>
                <span className="powai-question-text">{item.question}</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3">
          {selectedQuestions.map(item => (
            <section key={item.id} className="powai-answer-card">
              <p className="powai-group-title">{item.question}</p>
              <p className="powai-group-subtitle mb-2">{item.category}</p>
              <textarea
                value={answers[item.id] || ''}
                onChange={e => setAnswers(prev => ({ ...prev, [item.id]: e.target.value }))}
                placeholder="Write your answer..."
                rows={3}
                className="powai-input w-full resize-none"
              />
            </section>
          ))}
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={selectedPromptIds.length !== 3 || !allAnswered || saving}
          className="powai-cta w-full py-4 rounded-2xl font-semibold text-base mt-6 disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Complete setup'}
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
