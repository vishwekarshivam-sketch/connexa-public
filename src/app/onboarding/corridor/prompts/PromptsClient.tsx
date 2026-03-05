'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BackIcon, OpenArrowIcon } from '@/components/icons'
import { useSFX } from '@/lib/sfx'
import styles from '../corridor-onboarding.module.css'
import {
  CORRIDOR_PROMPT_POOLS,
  deriveFrequencyClass,
  type CorridorPoolId,
} from '@/lib/corridor-onboarding'
import {
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withOnboardingContext,
} from '@/lib/pool-onboarding'

type AnswerEntry = {
  q_num: number
  question: string
  answer: string
  pool_id: CorridorPoolId
}

type StarParticle = { x: number; y: number; r: number; al: number; ts: number; td: 1 | -1; dr: number; col: string }
type ShooterParticle = { x: number; y: number; vx: number; vy: number; life: number; dec: number }
const MAX_PER_POOL = 2

function findQuestion(questionNum: number) {
  for (const pool of CORRIDOR_PROMPT_POOLS) {
    const q = pool.questions.find((item) => item.n === questionNum)
    if (q) return { pool, question: q }
  }
  return null
}

export default function CorridorPromptsClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [activeEditorQ, setActiveEditorQ] = useState<number | null>(null)
  const [editorText, setEditorText] = useState('')
  const [answers, setAnswers] = useState<Record<number, AnswerEntry>>({})
  const [activePoolIndex, setActivePoolIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [toastMsg, setToastMsg] = useState('')

  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const starsRef = useRef<StarParticle[]>([])
  const shootersRef = useRef<ShooterParticle[]>([])
  const mousePos = useRef({ x: 0, y: 0 })
  const editorTextareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoadError(null)
        const { data: { user } } = await supabase.auth.getUser()
        if (!mounted) return
        if (!user) {
          router.replace('/login')
          return
        }
        setUserId(user.id)

        const { data: profile } = await supabase
          .from('profiles')
          .select('prompt_responses')
          .eq('id', user.id)
          .maybeSingle()

        const profileData = (profile as { prompt_responses?: unknown[] | null } | null) || null
        const nextAnswers: Record<number, AnswerEntry> = {}
        const promptResponses = Array.isArray(profileData?.prompt_responses) ? profileData.prompt_responses : []
        
        for (const item of promptResponses) {
          const row = item as Record<string, unknown>
          const qNum = Number(row.q_num)
          const answer = String(row.answer || '').trim()
          const poolId = String(row.pool_id || '').trim() as CorridorPoolId
          const found = findQuestion(qNum)
          if (!found || !answer || !poolId) continue
          if (!['ws', 'dm', 'co', 'cf', 'am'].includes(poolId)) continue
          nextAnswers[qNum] = {
            q_num: qNum,
            question: found.question.text,
            answer: answer.slice(0, 280),
            pool_id: poolId,
          }
        }

        setAnswers(nextAnswers)
      } catch {
        if (mounted) setLoadError('Unable to load your signal prompts.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const canvas = starCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const onMouse = (e: MouseEvent) => { mousePos.current = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', onMouse)

    const cols = ['rgba(244,240,232,', 'rgba(138,184,122,', 'rgba(122,184,200,', 'rgba(168,203,174,']
    const w = [0.5, 0.3, 0.13, 0.07]
    const n = Math.floor((canvas.width * canvas.height) / 3800)
    starsRef.current = Array.from({ length: n }).map(() => {
      const r = Math.random()
      let a = 0
      let ci = 0
      for (let i = 0; i < w.length; i += 1) {
        a += w[i]
        if (r <= a) { ci = i; break }
      }
      return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.1 + 0.18, al: Math.random() * 0.45 + 0.07, ts: Math.random() * 0.013 + 0.004, td: Math.random() > 0.5 ? 1 : -1, dr: (Math.random() - 0.5) * 0.09, col: cols[ci] }
    })

    let sT = 0
    let anim = 0
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const s of starsRef.current) {
        s.al += s.ts * s.td
        if (s.al > 0.72 || s.al < 0.05) s.td *= -1
        s.x += s.dr
        if (s.x > canvas.width + 4) s.x = -4
        if (s.x < -4) s.x = canvas.width + 4
        const dx = s.x - mousePos.current.x
        const dy = s.y - mousePos.current.y
        const d = Math.sqrt(dx * dx + dy * dy)
        const g = d < 100 ? (1 - d / 100) * 0.35 : 0
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r + g * 1.6, 0, Math.PI * 2)
        ctx.fillStyle = `${s.col}${Math.min(s.al + g, 0.95)})`
        ctx.fill()
      }
      sT += 1
      if (sT > 320) {
        const fl = Math.random() > 0.5
        shootersRef.current.push({ x: fl ? -20 : canvas.width + 20, y: Math.random() * canvas.height * 0.45, vx: fl ? 3 + Math.random() * 4.5 : -(3 + Math.random() * 4.5), vy: 0.7 + Math.random() * 2, life: 1, dec: 0.013 + Math.random() * 0.009 })
        sT = 0
      }
      for (let i = shootersRef.current.length - 1; i >= 0; i -= 1) {
        const s = shootersRef.current[i]
        const tl = 50
        const sp = Math.abs(s.vx)
        const g2 = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        g2.addColorStop(0, `rgba(138,184,122,${s.life * 0.82})`)
        g2.addColorStop(0.4, `rgba(122,184,200,${s.life * 0.3})`)
        g2.addColorStop(1, 'transparent')
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        ctx.strokeStyle = g2; ctx.lineWidth = 1.2 * s.life; ctx.stroke()
        s.x += s.vx; s.y += s.vy; s.life -= s.dec
        if (s.life <= 0) shootersRef.current.splice(i, 1)
      }
      anim = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(anim)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouse)
    }
  }, [])

  function showToast(msg: string) {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(''), 3000)
  }

  function openQuestionEditor(questionNum: number) {
    const meta = findQuestion(questionNum)
    if (!meta) return

    if (!answers[questionNum] && Object.keys(answers).length >= 5) {
      showToast('5 answers maximum')
      return
    }

    if (!answers[questionNum]) {
      const poolCount = Object.values(answers).filter((entry) => entry.pool_id === meta.pool.id).length
      if (poolCount >= MAX_PER_POOL) {
        showToast('Max 2 from this section')
        return
      }
    }

    if (activeEditorQ === questionNum) {
      setActiveEditorQ(null)
      setEditorText('')
      sfx.onboardingPromptsSheetClose()
      return
    }
    setActiveEditorQ(questionNum)
    setEditorText(answers[questionNum]?.answer || '')
    sfx.onboardingPromptsSheetOpen()
    window.setTimeout(() => editorTextareaRef.current?.focus(), 120)
  }

  function withSavedAnswer(base: Record<number, AnswerEntry>, questionNum: number, rawText: string): Record<number, AnswerEntry> {
    const meta = findQuestion(questionNum)
    if (!meta) return base
    const text = rawText.trim()
    if (text.length < 8) return base

    const samePoolAnswers = Object.values(base).filter(
      (entry) => entry.pool_id === meta.pool.id && entry.q_num !== meta.question.n,
    )
    if (!base[meta.question.n] && samePoolAnswers.length >= 2) return base

    return {
      ...base,
      [meta.question.n]: {
        q_num: meta.question.n,
        question: meta.question.text,
        answer: text.slice(0, 280),
        pool_id: meta.pool.id,
      },
    }
  }

  function saveQuestionAnswer(questionNum: number) {
    const next = withSavedAnswer(answers, questionNum, editorText)
    if (next === answers || !next[questionNum]) {
      const meta = findQuestion(questionNum)
      const poolCount = meta ? Object.values(answers).filter((entry) => entry.pool_id === meta.pool.id && entry.q_num !== questionNum).length : 0
      if (meta && !answers[questionNum] && poolCount >= MAX_PER_POOL) {
        showToast('Max 2 from this section')
        return
      }
      showToast('Write at least 8 characters')
      return
    }
    setAnswers(next)
    setActiveEditorQ(null)
    setEditorText('')
    showToast('Pulse saved')
  }

  function deleteQuestionAnswer(questionNum: number) {
    if (!answers[questionNum]) return
    setAnswers((prev) => {
      const next = { ...prev }
      delete next[questionNum]
      return next
    })
    setActiveEditorQ(null)
    setEditorText('')
    showToast('Answer removed')
  }

  function switchPool(nextIndex: number) {
    setActivePoolIndex(nextIndex)
    if (activeEditorQ !== null) {
      setActiveEditorQ(null)
      setEditorText('')
    }
  }

  async function continueNext() {
    if (!userId) return
    const allAnswers = Object.values(answers)
    if (allAnswers.length < 3) {
      showToast('Answer at least 3 questions')
      return
    }

    const poolIds = allAnswers.map((entry) => entry.pool_id)
    const frequencyClass = deriveFrequencyClass(poolIds)
    setSaving(true)

    const { data: currentProfile, error: currentProfileError } = await supabase
      .from('profiles')
      .select('corridor_prefs, pool_onboarding, primary_pool, looking_for')
      .eq('id', userId)
      .maybeSingle()

    const currentProfileData = (currentProfile as { corridor_prefs?: Record<string, unknown> | null } | null) || null
    const onboardingContext = parseOnboardingQueryContext({
      ctx: searchParams.get('ctx'),
      pool: searchParams.get('pool'),
    })

    const corridorPrefs = {
      ...(currentProfileData?.corridor_prefs || {}),
      frequency_class: frequencyClass,
    }
    const nextPoolOnboarding = markPoolOnboardingStep(
      (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
      'B.prompts',
    )
    const primaryPool = resolvePoolForWrite({
      primary_pool: (currentProfile as { primary_pool?: string | null } | null)?.primary_pool || null,
      looking_for: (currentProfile as { looking_for?: string | null } | null)?.looking_for || null,
      explicit_pool: onboardingContext.pool,
      local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
    })

    const payload = allAnswers.map((entry) => ({
      q_num: entry.q_num,
      question: entry.question,
      answer: entry.answer,
      pool_id: entry.pool_id,
      pool_name: 'Pool B',
      pool: 'b',
    }))

    const profilePayload: Record<string, unknown> = {
      id: userId,
      prompt_responses: payload,
      corridor_prefs: corridorPrefs,
      pool_onboarding: nextPoolOnboarding,
      is_visible: true,
    }
    if (!onboardingContext.isSecondary) {
      profilePayload.primary_pool = primaryPool
      profilePayload.looking_for = 'study_partner'
      profilePayload.onboarding_completed = false
    }
    const safeProfilePayload = isPoolSchemaMissingError(currentProfileError)
      ? omitPoolSchemaFields(profilePayload)
      : profilePayload

    const { error } = await supabase
      .from('profiles')
      .upsert(safeProfilePayload, { onConflict: 'id' })

    if (error) {
      setSaving(false)
      showToast('Could not save prompt signals')
      return
    }

    router.push(withOnboardingContext('/onboarding/corridor/subjects', onboardingContext))
  }

  const readyCount = Object.keys(answers).length
  const isPoolConfigMissing = CORRIDOR_PROMPT_POOLS.length === 0
  const activePool = CORRIDOR_PROMPT_POOLS[activePoolIndex] || null
  const onboardingContext = parseOnboardingQueryContext({
    ctx: searchParams.get('ctx'),
    pool: searchParams.get('pool'),
  })

  return (
    <div className={`onb-corridor-prompts ${styles.scope}`}>
      <canvas id="starCanvas" ref={starCanvasRef} />
      <div className="bg" />
      <div className="grain" />

      <div id="app">
        <div className="phone">
          <div className="topbar">
            <button
              className="back-btn"
              onClick={() => router.push(withOnboardingContext('/onboarding/campus', onboardingContext))}
            >
              <BackIcon size={12} /> Back
            </button>
            <span className="logo">connexa</span>
          </div>

          <div className="stepbar">
            <span className="step-lbl">Step 4 of 6 · Prompts</span>
            <div className="step-dots">
              <div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot active" /><div className="sdot" />
            </div>
          </div>

          <div className="headline-block">
            <h1>Your study<br /><em>frequency.</em></h1>
            <p>Pick 3–5 responses that reflect how you really work. We use these to tune your corridor signal.</p>
          </div>

          <div className="scroll-content">
            {loading ? <section className={styles.card}><p className={styles.poolTheme}>Loading signal prompts…</p></section> : null}
            {loadError ? <section className={styles.card}><p className={styles.poolTheme}>{loadError}</p></section> : null}

            {!loading && !isPoolConfigMissing ? (
              <>
                <div className={styles.poolToggleWrap} role="tablist" aria-label="Prompt categories">
                  {CORRIDOR_PROMPT_POOLS.map((pool, index) => {
                    const selected = index === activePoolIndex
                    const answeredInPool = pool.questions.filter((q) => Boolean(answers[q.n])).length
                    return (
                      <button
                        key={pool.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className={`${styles.poolToggle} ${selected ? styles.poolToggleActive : ''}`}
                        onClick={() => switchPool(index)}
                      >
                        <span className={styles.poolToggleName}>{pool.name}</span>
                        <span className={styles.poolToggleCount}>{answeredInPool}/2</span>
                      </button>
                    )
                  })}
                </div>

                {activePool ? (
                  <div className={styles.poolViewport}>
                    <div
                      className={styles.poolTrack}
                      style={{ transform: `translateX(-${activePoolIndex * 100}%)` }}
                    >
                      {CORRIDOR_PROMPT_POOLS.map((pool) => (
                        <section key={pool.id} className={`${styles.card} ${styles.poolCard}`} aria-hidden={pool.id !== activePool.id}>
                          <h2 className={styles.poolTitle}>{pool.name}</h2>
                          <p className={styles.poolTheme}>{pool.theme}</p>
                          <div className={styles.qGrid}>
                            {pool.questions.map((q) => {
                              const isOpen = activeEditorQ === q.n
                              const answered = answers[q.n]
                              const poolAnswerCount = pool.questions.filter((item) => Boolean(answers[item.n])).length
                              const isPoolMaxed = poolAnswerCount >= MAX_PER_POOL && !answered
                              return (
                                <div key={q.n} className={styles.questionItem}>
                                  <button
                                    type="button"
                                    className={`${styles.questionBtn} ${isOpen ? styles.questionBtnActive : ''} ${answered ? styles.questionBtnAnswered : ''} ${isPoolMaxed ? styles.questionBtnDimmed : ''}`}
                                    onClick={() => openQuestionEditor(q.n)}
                                  >
                                    <span className={styles.questionLabel}>Q{q.n} · {q.text}</span>
                                    {answered ? <span className={styles.questionMeta}>tap to edit</span> : null}
                                  </button>
                                  {isOpen ? (
                                    <div className={styles.questionEditor}>
                                      <textarea
                                        ref={editorTextareaRef}
                                        className={styles.textarea}
                                        value={editorText}
                                        onChange={(e) => setEditorText(e.target.value.slice(0, 280))}
                                        placeholder="Write honestly..."
                                      />
                                      <div className={styles.row}>
                                        <span className={styles.helper}>{editorText.trim().length}/280</span>
                                      </div>
                                      <div className={styles.row}>
                                        <button type="button" className={styles.ctaGhost} onClick={() => saveQuestionAnswer(q.n)}>Save answer</button>
                                        {answered ? <button type="button" className={styles.ctaGhostDelete} onClick={() => deleteQuestionAnswer(q.n)}>Delete answer</button> : null}
                                        <button type="button" className={styles.ctaGhost} onClick={() => { setActiveEditorQ(null); setEditorText('') }}>Cancel change</button>
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              )
                            })}
                          </div>
                        </section>
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="cta-wrap">
        <button className={`cta-btn ${readyCount >= 3 ? 'ready' : ''}`} onClick={() => void continueNext()} disabled={loading || saving}>
          <div className="cta-bevel" />
          <span>{saving ? 'Saving…' : 'Continue to Topic Belts'} <OpenArrowIcon size={12} active tone={readyCount >= 3 ? 'dark' : 'light'} /></span>
        </button>
        <div className="prog-lbl show">{readyCount < 3 ? `Answer ${3 - readyCount} more questions` : 'Frequency locked'}</div>
      </div>

      <div className={`toast ${toastMsg ? 'show' : ''}`}>{toastMsg}</div>
    </div>
  )
}
