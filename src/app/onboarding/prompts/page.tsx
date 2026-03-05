'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MotionPage } from '@/components/animation/MotionPage'
import { BackIcon, OpenArrowIcon, HotScoreIcon, IntentDatingIcon, PulseIcon, ChatThemeFriendshipIcon, TopicExchangeIcon } from '@/components/icons'
import { useSFX } from '@/lib/sfx'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import {
  discoverSceneRouteForPool,
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withOnboardingContext,
} from '@/lib/pool-onboarding'
import styles from './onboarding-prompts.module.css'

type PoolId = 'a' | 'b' | 'c' | 'd' | 'e'
type PoolQuestion = { n: number; text: string; whisper: string }
type PoolIconKey = 'self' | 'ambition' | 'connection' | 'campus' | 'depth'
type Pool = { id: PoolId; name: string; theme: string; col: string; icon: PoolIconKey; questions: PoolQuestion[] }
type AnswerEntry = { qNum: number; text: string; poolId: PoolId; poolCol: string; qText: string }
type StarParticle = { x: number; y: number; r: number; al: number; ts: number; td: 1 | -1; dr: number; col: string }
type ShooterParticle = { x: number; y: number; vx: number; vy: number; life: number; dec: number }

const MAX_ANS = 5
const MIN_ANS = 3
const MAX_PER_POOL = 2
const MAX_LEN = 280

const POOLS: Pool[] = [
  {
    id: 'a', name: 'Self & Identity', theme: "Who are you when no one\'s watching?", col: '#a89fd4', icon: 'self',
    questions: [
      { n: 1, text: "What's something you genuinely believe that most people around you don't?", whisper: 'The contrarian opinion you keep quiet at dinner...' },
      { n: 2, text: 'Which version of you do people misread the most?', whisper: "The gap between who you are and who they think you are..." },
      { n: 3, text: "What's the thing you're most proud of that you almost never talk about?", whisper: 'The quiet win. The one that lives only in you...' },
      { n: 4, text: 'If your closest friend described you honestly to a stranger, what would surprise you?', whisper: "What they see that you don't let yourself see..." },
    ],
  },
  {
    id: 'b', name: 'Ambition & Grind', theme: 'The IIT pressure cooker — handled or haunted?', col: '#e09030', icon: 'ambition',
    questions: [
      { n: 5, text: 'Are you here chasing something, or running from something?', whisper: 'Be honest. Both can be true at once...' },
      { n: 6, text: 'What does success look like to you at 30 — and does it scare you or excite you?', whisper: "The version of your life you're quietly building toward..." },
      { n: 7, text: "What's the thing you've sacrificed for your goals that you're still not sure was worth it?", whisper: "The cost you don't mention on your resume..." },
      { n: 8, text: 'If you dropped out tomorrow, what would you actually do?', whisper: 'The life that lives in the parentheses...' },
    ],
  },
  {
    id: 'c', name: 'Connection & Love', theme: 'How you do relationships.', col: '#c87878', icon: 'connection',
    questions: [
      { n: 9, text: 'Do you fall fast or build slow — and has that ever burned you?', whisper: "The pattern you've noticed about yourself..." },
      { n: 10, text: "What's something you need from a partner that you've never been able to just ask for?", whisper: 'The thing you hint at but never say directly...' },
      { n: 11, text: 'When you really like someone, do you pull them closer or find a reason to push them away?', whisper: 'The instinct you fight or surrender to...' },
      { n: 12, text: "What's the most honest thing you've ever said to someone you loved?", whisper: 'The sentence that cost you something to say...' },
    ],
  },
  {
    id: 'd', name: 'Campus & Chaos', theme: 'The IITB-specific lens.', col: '#7ab8c8', icon: 'campus',
    questions: [
      { n: 13, text: '3am at Gulmohar or Cafe 92 — what are you ordering and who are you with?', whisper: 'The scene. The mood. The people who made it...' },
      { n: 14, text: "What's the thing about campus life that hit different from what you expected?", whisper: "What IIT gave you that the brochure didn't mention..." },
      { n: 15, text: 'Describe your ideal Sunday — if assignments and guilt didn\'t exist.', whisper: 'No productivity. No obligations. Just you...' },
      { n: 16, text: "What's the unspoken thing everyone at IIT feels but nobody says out loud?", whisper: 'The thing in the air at every mess table...' },
    ],
  },
  {
    id: 'e', name: 'Depth & Philosophy', theme: 'For people who think too much at 2am.', col: '#8ab87a', icon: 'depth',
    questions: [
      { n: 17, text: "What's a belief you held six months ago that you've quietly let go of?", whisper: 'The idea you outgrew when no one was watching...' },
      { n: 18, text: 'If this app aligned with you perfectly — what would that person actually be like?', whisper: "Build them from scratch. Don't be modest..." },
      { n: 19, text: 'What are you most afraid of becoming?', whisper: 'The future self that keeps you up at 2am...' },
      { n: 20, text: 'What would you do differently if you knew no one would judge you for it?', whisper: 'The version of your life behind the curtain...' },
    ],
  },
]

const CLASS_MAP: Record<string, string> = {
  'a,b': 'Vega-class Signal',
  'a,c': 'Lyra-class Signal',
  'a,e': 'Lyra-class Signal',
  'b,c': 'Orion-class Signal',
  'b,e': 'Void-class Signal',
  'c,d': 'Antares-class Signal',
  'd,e': 'Pulsar-class Signal',
  'a,b,c': 'Orion-class Signal',
  'a,b,e': 'Zenith-class Signal',
  'b,c,e': 'Orion-class Signal',
  'a,c,e': 'Lyra-class Signal',
  'a,d,e': 'Sirius-class Signal',
  'b,c,d': 'Antares-class Signal',
  'a,b,c,d': 'Nova-class Signal',
  'a,b,c,d,e': 'Zenith-class Signal',
}

function findQuestionByNum(qNum: number) {
  for (const p of POOLS) {
    const q = p.questions.find((item) => item.n === qNum)
    if (q) return { pool: p, question: q }
  }
  return null
}

function renderPoolIcon(icon: PoolIconKey) {
  if (icon === 'self') return <HotScoreIcon size={13} />
  if (icon === 'ambition') return <TopicExchangeIcon size={13} />
  if (icon === 'connection') return <PulseIcon size={13} active />
  if (icon === 'campus') return <ChatThemeFriendshipIcon size={13} />
  return <IntentDatingIcon size={13} />
}

export default function OnboardingPromptsStep4() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()
  const reduced = useReducedMotion()

  const [userId, setUserId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [answers, setAnswers] = useState<AnswerEntry[]>([])
  const [currentPool, setCurrentPool] = useState(0)
  const [toast, setToast] = useState<{ msg: string; type: '' | 'gold' | 'err' | 'warn' }>({ msg: '', type: '' })
  const [activeEditorQ, setActiveEditorQ] = useState<number | null>(null)
  const [editorText, setEditorText] = useState('')
  const [finaleActive, setFinaleActive] = useState(false)
  const [finaleDimmed, setFinaleDimmed] = useState(false)
  const [constLabelShow, setConstLabelShow] = useState(false)
  const [constClass, setConstClass] = useState('')
  const [constName, setConstName] = useState('')
  const [profileRevealShow, setProfileRevealShow] = useState(false)
  const [profileInitials, setProfileInitials] = useState('?')
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null)
  const [finalizing, setFinalizing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const finaleCanvasRef = useRef<HTMLCanvasElement>(null)
  const ringCanvasRef = useRef<HTMLCanvasElement>(null)
  const answerTextareaRef = useRef<HTMLTextAreaElement>(null)
  const touchRef = useRef<{ x: number; y: number } | null>(null)
  const mouseRef = useRef<{ x: number; dragging: boolean } | null>(null)
  const starsRef = useRef<StarParticle[]>([])
  const shootersRef = useRef<ShooterParticle[]>([])
  const timersRef = useRef<number[]>([])
  const finaleRafRef = useRef<number | null>(null)
  const ringRafRef = useRef<number | null>(null)
  const editorTypedRef = useRef(false)

  const answersByQ = useMemo(() => {
    const map = new Map<number, AnswerEntry>()
    answers.forEach((a) => map.set(a.qNum, a))
    return map
  }, [answers])

  const ctaReady = answers.length >= MIN_ANS
  const ctaSub = ctaReady
    ? `${answers.length} answer${answers.length !== 1 ? 's' : ''} saved · ${answers.length < MAX_ANS ? `${MAX_ANS - answers.length} more optional` : 'orbit fully mapped'}`
    : `Answer ${MIN_ANS - answers.length} more question${MIN_ANS - answers.length !== 1 ? 's' : ''} to continue`

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        setLoadError(null)
        const { data: { user } } = await supabase.auth.getUser()
        if (!mounted) return
        if (!user) {
          router.replace('/login')
          return
        }
        setUserId(user.id)

        const { data } = await supabase
          .from('profiles')
          .select('name, photos, prompt_responses')
          .eq('id', user.id)
          .maybeSingle()

        if (!mounted || !data) return
        if (typeof data.name === 'string') setName(data.name)
        if (Array.isArray(data.photos)) {
          const firstPhoto = data.photos.find((p: unknown) => typeof p === 'string' && p.trim().length > 0)
          if (typeof firstPhoto === 'string') setProfilePhoto(firstPhoto)
        }

        const loaded: AnswerEntry[] = []
        const seen = new Set<number>()
        if (Array.isArray(data.prompt_responses)) {
          for (const item of data.prompt_responses) {
            const obj = item as Record<string, unknown>
            let qNum = Number(obj.q_num)
            let found = Number.isFinite(qNum) ? findQuestionByNum(qNum) : null
            if (!found && typeof obj.question === 'string') {
              for (const pool of POOLS) {
                const q = pool.questions.find((qq) => qq.text === obj.question)
                if (q) {
                  qNum = q.n
                  found = { pool, question: q }
                  break
                }
              }
            }
            if (!found || seen.has(found.question.n)) continue
            const ans = String(obj.answer || '').trim()
            if (!ans) continue
            seen.add(found.question.n)
            loaded.push({ qNum: found.question.n, text: ans.slice(0, MAX_LEN), poolId: found.pool.id, poolCol: found.pool.col, qText: found.question.text })
            if (loaded.length >= MAX_ANS) break
          }
        }
        setAnswers(loaded)
      } catch (error) {
        if (mounted) {
          setLoadError(error instanceof Error ? error.message : 'Could not load saved prompts.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }
    void load()
    return () => {
      mounted = false
      timersRef.current.forEach((t) => window.clearTimeout(t))
      if (finaleRafRef.current) cancelAnimationFrame(finaleRafRef.current)
      if (ringRafRef.current) cancelAnimationFrame(ringRafRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!toast.msg) return
    const t = window.setTimeout(() => setToast({ msg: '', type: '' }), 3000)
    timersRef.current.push(t)
    return () => clearTimeout(t)
  }, [toast.msg])

  useEffect(() => {
    if (reduced) return
    const canvas = starCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      const cols = ['rgba(244,240,232,', 'rgba(232,201,106,', 'rgba(168,159,212,', 'rgba(122,184,200,']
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
        return {
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.1 + 0.18,
          al: Math.random() * 0.45 + 0.07,
          ts: Math.random() * 0.013 + 0.004,
          td: Math.random() > 0.5 ? 1 : -1,
          dr: (Math.random() - 0.5) * 0.09,
          col: cols[ci],
        }
      })
    }
    resize()

    const onMouse = (e: MouseEvent) => { mouse.x = e.clientX; mouse.y = e.clientY }
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', onMouse)

    let sT = 0
    let raf = 0
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const s of starsRef.current) {
        s.al += s.ts * s.td
        if (s.al > 0.72 || s.al < 0.05) s.td *= -1
        s.x += s.dr
        if (s.x > canvas.width + 4) s.x = -4
        if (s.x < -4) s.x = canvas.width + 4
        const dx = s.x - mouse.x
        const dy = s.y - mouse.y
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
        shootersRef.current.push({
          x: fl ? -20 : canvas.width + 20,
          y: Math.random() * canvas.height * 0.45,
          vx: fl ? 3 + Math.random() * 4.5 : -(3 + Math.random() * 4.5),
          vy: 0.7 + Math.random() * 2,
          life: 1,
          dec: 0.013 + Math.random() * 0.009,
        })
        sT = 0
      }

      for (let i = shootersRef.current.length - 1; i >= 0; i -= 1) {
        const s = shootersRef.current[i]
        const tl = 50
        const sp = Math.abs(s.vx)
        const g2 = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        g2.addColorStop(0, `rgba(232,201,106,${s.life * 0.85})`)
        g2.addColorStop(0.4, `rgba(168,159,212,${s.life * 0.25})`)
        g2.addColorStop(1, 'transparent')
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        ctx.strokeStyle = g2
        ctx.lineWidth = 1.2 * s.life
        ctx.stroke()
        s.x += s.vx
        s.y += s.vy
        s.life -= s.dec
        if (s.life <= 0) shootersRef.current.splice(i, 1)
      }
      raf = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouse)
    }
  }, [reduced])

  useEffect(() => {
    if (!profileRevealShow) return
    const rc = ringCanvasRef.current
    if (!rc) return
    const ctx2 = rc.getContext('2d')
    if (!ctx2) return

    const W = rc.width
    const H = rc.height
    const cx = W / 2
    const cy = H / 2
    let angle = 0
    const rings = [
      { r: 118, speed: 0.004, col: 'rgba(232,201,106,', dash: [4, 8], w: 0.8 },
      { r: 130, speed: -0.006, col: 'rgba(168,159,212,', dash: [2, 12], w: 0.6 },
      { r: 142, speed: 0.003, col: 'rgba(122,184,200,', dash: [6, 6], w: 0.5 },
    ]

    const draw = () => {
      ctx2.clearRect(0, 0, W, H)
      angle += 0.008
      rings.forEach((ring, i) => {
        const a = angle * ring.speed / 0.008
        ctx2.save()
        ctx2.translate(cx, cy)
        ctx2.rotate(a)
        ctx2.beginPath()
        ctx2.arc(0, 0, ring.r, 0, Math.PI * 2)
        ctx2.strokeStyle = `${ring.col}0.18)`
        ctx2.setLineDash(ring.dash)
        ctx2.lineWidth = ring.w
        ctx2.stroke()
        const dx = Math.cos(angle * (i + 1) * 0.4) * ring.r
        const dy = Math.sin(angle * (i + 1) * 0.4) * ring.r
        ctx2.beginPath()
        ctx2.arc(dx, dy, ring.w * 2.5, 0, Math.PI * 2)
        ctx2.fillStyle = `${ring.col}0.7)`
        ctx2.fill()
        ctx2.setLineDash([])
        ctx2.restore()
      })
      ringRafRef.current = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      if (ringRafRef.current) cancelAnimationFrame(ringRafRef.current)
    }
  }, [profileRevealShow])

  function showToast(msg: string, type: '' | 'gold' | 'err' | 'warn' = '') {
    setToast({ msg, type })
  }

  function goToPool(idx: number) {
    setCurrentPool(Math.max(0, Math.min(POOLS.length - 1, idx)))
  }

  function onSwipeStart(x: number, y: number) {
    touchRef.current = { x, y }
  }

  function onSwipeEnd(x: number, y: number) {
    const start = touchRef.current
    if (!start) return
    const dx = x - start.x
    const dy = y - start.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      goToPool(currentPool + (dx < 0 ? 1 : -1))
    }
    touchRef.current = null
  }

  function onMouseDown(x: number) {
    mouseRef.current = { x, dragging: true }
  }

  function onMouseUp(x: number) {
    const start = mouseRef.current
    if (!start?.dragging) return
    const dx = x - start.x
    if (Math.abs(dx) > 45) goToPool(currentPool + (dx < 0 ? 1 : -1))
    mouseRef.current = null
  }

  function openInlineEditor(pool: Pool, q: PoolQuestion) {
    if (!answersByQ.has(q.n) && answers.length >= MAX_ANS) {
      showToast('5 answers maximum', 'warn')
      return
    }
    if (!answersByQ.has(q.n)) {
      const poolCount = answers.filter((a) => a.poolId === pool.id).length
      if (poolCount >= MAX_PER_POOL) {
        showToast(`Max 2 from ${pool.name}`, 'warn')
        return
      }
    }
    if (activeEditorQ === q.n) {
      setActiveEditorQ(null)
      setEditorText('')
      sfx.onboardingPromptsSheetClose()
      return
    }
    setActiveEditorQ(q.n)
    setEditorText(answersByQ.get(q.n)?.text ?? '')
    editorTypedRef.current = false
    sfx.onboardingPromptsSheetOpen()
    const t = window.setTimeout(() => answerTextareaRef.current?.focus(), 160)
    timersRef.current.push(t)
  }

  function closeInlineEditor() {
    setActiveEditorQ(null)
    setEditorText('')
    sfx.onboardingPromptsSheetClose()
  }

  function saveInlineEditor(pool: Pool, q: PoolQuestion) {
    if (activeEditorQ !== q.n) return
    const text = editorText.trim()
    if (text.length < 8) {
      showToast('Write a bit more…', 'warn')
      return
    }
    setAnswers((prev) => {
      const idx = prev.findIndex((a) => a.qNum === q.n)
      const next = [...prev]
      const entry: AnswerEntry = { qNum: q.n, text, poolId: pool.id, poolCol: pool.col, qText: q.text }
      if (idx >= 0) next[idx] = entry
      else next.push(entry)
      return next
    })
    closeInlineEditor()
    showToast('Answer saved', 'gold')
  }

  function deleteInlineAnswer(qNum: number) {
    setAnswers((prev) => prev.filter((entry) => entry.qNum !== qNum))
    closeInlineEditor()
    showToast('Answer removed')
  }

  function removeByIndex(idx: number) {
    if (!answers[idx]) return
    setAnswers((prev) => prev.filter((_, i) => i !== idx))
    showToast('Answer removed')
  }

  function clearAll() {
    setAnswers([])
    setActiveEditorQ(null)
    setEditorText('')
    showToast('All answers cleared')
  }

  function launchFinale(userName: string) {
    const fc = finaleCanvasRef.current
    if (!fc) return
    const ctx = fc.getContext('2d')
    if (!ctx) return

    if (finaleRafRef.current) cancelAnimationFrame(finaleRafRef.current)

    fc.width = window.innerWidth
    fc.height = window.innerHeight
    const W = fc.width
    const H = fc.height
    const cx = W / 2
    const cy = H / 2

    const poolsUsed = [...new Set(answers.map((a) => a.poolId))].sort()
    const key = poolsUsed.join(',')
    const className = CLASS_MAP[key] ?? 'Nova-class Signal'

    setFinaleActive(true)
    setConstClass('signal class identified')
    setConstName(className)
    requestAnimationFrame(() => requestAnimationFrame(() => setFinaleDimmed(true)))

    const PCOLS: Record<PoolId, string> = { a: '#a89fd4', b: '#e09030', c: '#c87878', d: '#7ab8c8', e: '#8ab87a' }
    const nodes = answers.map((a, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 / answers.length) * i
      const dist = Math.min(W, H) * 0.28 * (0.7 + Math.random() * 0.5)
      return {
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        col: PCOLS[a.poolId],
        label: `${a.qText.slice(0, 18)}…`,
        born: i * 320,
        maxR: a.poolId === 'b' || a.poolId === 'e' ? 7 : 5.5,
      }
    })

    const bgDots = Array.from({ length: 220 }).map(() => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 0.8 + 0.08,
      op: Math.random() * 0.2 + 0.03,
      col: ['rgba(244,240,232,', 'rgba(232,201,106,', 'rgba(168,159,212,', 'rgba(122,184,200,'][Math.floor(Math.random() * 4)],
    }))

    const hexR = (hex: string) => {
      const n = parseInt(hex.replace('#', ''), 16)
      return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
    }

    let startT: number | null = null
    let phase: 'forming' | 'imploding' | 'void' | 'done' = 'forming'
    let implodeStart = 0
    let voidStart = 0

    const drawFrame = (ts: number) => {
      if (!startT) startT = ts
      const elapsed = ts - startT
      ctx.clearRect(0, 0, W, H)

      bgDots.forEach((d) => {
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fillStyle = `${d.col}${d.op})`
        ctx.fill()
      })

      if (phase === 'forming') {
        for (let i = 0; i < nodes.length; i += 1) {
          const a = nodes[i]
          const b = nodes[(i + 1) % nodes.length]
          const lineProgress = Math.min(1, Math.max(0, (elapsed - a.born - 200) / 600))
          if (lineProgress <= 0) continue
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
          grad.addColorStop(0, `rgba(${hexR(a.col)},${lineProgress * 0.5})`)
          grad.addColorStop(1, `rgba(${hexR(b.col)},${lineProgress * 0.5})`)
          const ex = a.x + (b.x - a.x) * lineProgress
          const ey = a.y + (b.y - a.y) * lineProgress
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(ex, ey)
          ctx.strokeStyle = grad
          ctx.lineWidth = 0.8
          ctx.setLineDash([3, 4])
          ctx.stroke()
          ctx.setLineDash([])
        }

        nodes.forEach((node) => {
          const age = elapsed - node.born
          if (age < 0) return
          const alpha = Math.min(1, age / 400)
          const r = Math.min(node.maxR, age / 80)
          const rgb = hexR(node.col)
          const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, node.maxR * 4.5)
          glow.addColorStop(0, `rgba(${rgb},${alpha * 0.3})`)
          glow.addColorStop(1, 'transparent')
          ctx.beginPath(); ctx.arc(node.x, node.y, node.maxR * 4.5, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill()
          const pulse = Math.sin(elapsed * 0.003 + node.born) * 0.5 + 0.5
          ctx.beginPath(); ctx.arc(node.x, node.y, node.maxR + 3 + pulse * 4, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${rgb},${alpha * 0.25 * pulse})`; ctx.lineWidth = 0.8; ctx.stroke()
          ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},${alpha * 0.95})`; ctx.fill()
        })

        const lastBorn = Math.max(...nodes.map((n) => n.born))
        if (elapsed > lastBorn + 800) setConstLabelShow(true)
        if (elapsed > lastBorn + 2000) {
          phase = 'imploding'
          implodeStart = ts
          setConstLabelShow(false)
        }
      } else if (phase === 'imploding') {
        const progress = Math.min(1, (ts - implodeStart) / 700)
        const ease = 1 - (1 - progress) ** 3
        nodes.forEach((node) => {
          const nx = node.x + (cx - node.x) * ease
          const ny = node.y + (cy - node.y) * ease
          const rgb = hexR(node.col)
          const fade = 1 - ease * 0.8
          ctx.beginPath(); ctx.moveTo(node.x, node.y); ctx.lineTo(nx, ny)
          ctx.strokeStyle = `rgba(${rgb},${fade * 0.4})`; ctx.lineWidth = 1; ctx.stroke()
          const r = node.maxR * (1 - ease * 0.6)
          ctx.beginPath(); ctx.arc(nx, ny, Math.max(0.5, r), 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb},${fade})`; ctx.fill()
        })
        if (progress >= 1) {
          ctx.fillStyle = 'rgba(255,248,200,0.98)'
          ctx.fillRect(0, 0, W, H)
          phase = 'void'
          voidStart = ts + 80
        }
      } else if (phase === 'void') {
        const vElapsed = ts - voidStart
        if (vElapsed < 0) {
          ctx.fillStyle = 'rgba(255,248,200,0.98)'
          ctx.fillRect(0, 0, W, H)
        } else {
          const fade = Math.max(0, 1 - vElapsed / 500)
          if (fade > 0) {
            ctx.fillStyle = `rgba(255,248,200,${fade})`
            ctx.fillRect(0, 0, W, H)
          }
          if (vElapsed > 900) {
            phase = 'done'
            const initials = userName.split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2)
            setProfileInitials(initials || '?')
            const t = window.setTimeout(() => setProfileRevealShow(true), 400)
            timersRef.current.push(t)
          }
        }
      }

      if (phase !== 'done') {
        finaleRafRef.current = requestAnimationFrame(drawFrame)
      }
    }

    finaleRafRef.current = requestAnimationFrame(drawFrame)
  }

  function handleContinue() {
    setSubmitAttempted(true)
    if (!ctaReady) {
      showToast(`${MIN_ANS - answers.length} more answer${MIN_ANS - answers.length !== 1 ? 's' : ''} needed`, 'err')
      return
    }
    const nm = name.trim()
    if (!nm) {
      showToast('Add your name first', 'warn')
      return
    }
    sfx.onboardingPromptsContinue()
    launchFinale(nm)
  }

  async function handleFinaleSubmit() {
    if (!userId || finalizing) return
    setFinalizing(true)

    const promptResponses = answers.map((a) => {
      const pool = POOLS.find((p) => p.id === a.poolId)
      return {
        q_num: a.qNum,
        pool_id: a.poolId,
        pool_name: pool?.name ?? a.poolId,
        category: pool?.name ?? a.poolId,
        question: a.qText,
        answer: a.text,
      }
    })

    const { data: currentProfile, error: currentProfileError } = await supabase
      .from('profiles')
      .select('pool_onboarding, primary_pool, looking_for')
      .eq('id', userId)
      .maybeSingle()

    const onboardingContext = parseOnboardingQueryContext({
      ctx: searchParams.get('ctx'),
      pool: searchParams.get('pool'),
    })
    const primaryPool = resolvePoolForWrite({
      primary_pool: (currentProfile as { primary_pool?: string | null } | null)?.primary_pool || null,
      looking_for: (currentProfile as { looking_for?: string | null } | null)?.looking_for || null,
      explicit_pool: onboardingContext.pool,
      local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
    })
    const nextPoolOnboarding = markPoolOnboardingStep(
      (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
      'A.prompts',
    )

    const profilePayload: Record<string, unknown> = {
      id: userId,
      name: name.trim(),
      prompt_responses: promptResponses,
      pool_onboarding: nextPoolOnboarding,
      is_visible: true,
    }
    if (!onboardingContext.isSecondary) {
      profilePayload.primary_pool = primaryPool
      profilePayload.looking_for = 'dating'
      profilePayload.onboarding_completed = true
    }
    const safeProfilePayload = isPoolSchemaMissingError(currentProfileError)
      ? omitPoolSchemaFields(profilePayload)
      : profilePayload

    const { error } = await supabase
      .from('profiles')
      .upsert(safeProfilePayload, { onConflict: 'id' })

    if (error) {
      setFinalizing(false)
      showToast('Could not save prompts. Please retry.', 'err')
      return
    }

    router.push(discoverSceneRouteForPool(primaryPool))
  }

  if (loading) {
    return (
      <MotionPage as="div" className={`onb-prompts ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', color: 'rgba(244, 240, 232, 0.9)' }}>
          Loading your saved prompts...
        </div>
      </MotionPage>
    )
  }

  if (loadError) {
    return (
      <MotionPage as="div" className={`onb-prompts ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 420, width: '100%', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, padding: 20, background: 'rgba(17, 10, 20, 0.65)' }}>
            <p style={{ margin: 0, color: '#ffe6e6', fontWeight: 700 }}>Could not load prompts</p>
            <p style={{ margin: '8px 0 0', color: '#ffd2d2', fontSize: 13 }}>{loadError}</p>
          </div>
        </div>
      </MotionPage>
    )
  }

  return (
    <MotionPage as="div" className={`onb-prompts ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
      <canvas id="starCanvas" ref={starCanvasRef} />
      <div className="bg" />
      <div className="grain" />

      <div id="app"><div className="phone">
        <div className="topbar motion-enter-1">
          <button
            className="back-btn"
            onClick={() =>
              router.push(
                withOnboardingContext(
                  '/onboarding/curriculars',
                  parseOnboardingQueryContext({
                    ctx: searchParams.get('ctx'),
                    pool: searchParams.get('pool'),
                  }),
                ),
              )
            }
          >
            <BackIcon size={12} /> Back
          </button>
          <span className="logo">connexa</span>
        </div>

        <div className="stepbar motion-enter-1">
          <span className="step-lbl">Step 4 of 5 — Prompts</span>
          <div className="step-dots">
            <div className="sdot done" /><div className="sdot done" /><div className="sdot done" /><div className="sdot active" /><div className="sdot" />
          </div>
        </div>

        <div className="headline-block">
          <h1 className="motion-enter-2">Answer your<br /><em>stars.</em></h1>
          <p className="motion-enter-3">Pick 3–5 questions. Max 2 from any pool.<br />Your words become your signal.</p>
        </div>

        <div className="name-wrap motion-enter-4">
          <div className="name-input-row">
            <div className={`name-avatar ${name.trim() ? 'filled' : ''}`}>{name.trim() ? name.trim().split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2) : '?'}</div>
            <div className="name-field-wrap">
              <div className="name-label">Your name as it appears on the app</div>
              <input className="name-input" type="text" value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder="e.g. Arjun" maxLength={24} autoComplete="off" spellCheck={false} />
            </div>
          </div>
        </div>

        <div className="tray-wrap motion-enter-4">
          <div className="tray-card">
            <div className="tray-slots">
              {[0, 1, 2, 3, 4].map((i) => {
                const ans = answers[i]
                return (
                  <div className="tslot" key={i} onClick={() => removeByIndex(i)}>
                    <div className={`tslot-gem ${ans ? `filled pool-${ans.poolId}` : ''}`}><span className="tslot-abbr">{ans ? ans.qNum : '+'}</span></div>
                    <span className="tslot-num">{i + 1}</span>
                  </div>
                )
              })}
            </div>
            <div className="tray-status">
              <span className={`tray-count ${answers.length >= MIN_ANS ? 'lit' : ''}`}>{answers.length === 0 ? '0 of 5 · need 3 minimum' : answers.length < MIN_ANS ? `${answers.length} of 5 · ${MIN_ANS - answers.length} more needed` : answers.length < MAX_ANS ? `${answers.length} of 5 · ${MAX_ANS - answers.length} optional left` : '5 of 5 · orbit fully mapped'}</span>
              <span className={`tray-clear ${answers.length > 0 ? 'show' : ''}`} onClick={clearAll}>Clear all</span>
            </div>
            {answers.length === 0 ? (
              <p style={{ margin: '10px 2px 0', fontSize: 12, color: 'rgba(244,240,232,0.75)' }}>
                Start with any prompt to build your signal card.
              </p>
            ) : null}
          </div>
        </div>

        <div className="deck-wrap motion-enter-4" onTouchStart={(e) => onSwipeStart(e.touches[0].clientX, e.touches[0].clientY)} onTouchEnd={(e) => onSwipeEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY)} onMouseDown={(e) => onMouseDown(e.clientX)} onMouseUp={(e) => onMouseUp(e.clientX)}>
          <div className="pool-dots">
            {POOLS.map((pool, i) => <div key={pool.id} className={`pdot ${i === currentPool ? 'active' : ''}`} data-pool={pool.id} onClick={() => goToPool(i)} />)}
          </div>
          <div className="pool-switch-hint">tap bars or swipe to switch categories</div>
          <div className="deck-track" style={{ transform: `translateX(-${currentPool * 100}%)` }}>
            {POOLS.map((pool) => (
              <div className="pool-card" key={pool.id}>
                <div className="pool-header">
                  <div className="pool-dot" style={{ background: pool.col }} />
                  <div className="pool-header-text">
                    <div className="pool-name">{pool.name}</div>
                    <div className="pool-theme">{pool.theme}</div>
                  </div>
                  <div className="pool-count">{answers.filter((a) => a.poolId === pool.id).length > 0 ? `${answers.filter((a) => a.poolId === pool.id).length}/2` : ''}</div>
                </div>

                {pool.questions.map((q) => {
                  const answered = answersByQ.get(q.n)
                  const isEditorOpen = activeEditorQ === q.n
                  const poolAnswerCount = answers.filter((a) => a.poolId === pool.id).length
                  const isPoolMaxed = poolAnswerCount >= MAX_PER_POOL && !answered
                  return (
                    <div key={q.n} className={`q-item ${isEditorOpen ? 'open' : ''}`}>
                      <button
                        type="button"
                        className={`q-card pool-${pool.id} ${answered ? 'answered' : ''} ${isEditorOpen ? 'open' : ''} ${isPoolMaxed ? 'pool-maxed' : ''}`}
                        onClick={() => openInlineEditor(pool, q)}
                      >
                        <div className="q-top">
                          <span className="q-num">Q{q.n}</span>
                          <span className="q-text">{q.text}</span>
                          <span className="q-icon">{renderPoolIcon(pool.icon)}</span>
                        </div>
                        <div className="q-whisper">{q.whisper}</div>
                        <div className="q-answer-preview">
                          <div className="preview-text">{answered?.text ?? ''}</div>
                          <div className="q-edit-hint" style={{ color: pool.col }}>tap to edit <OpenArrowIcon size={10} /></div>
                        </div>
                      </button>
                      {isEditorOpen ? (
                        <div className="q-editor" style={{ borderColor: `${pool.col}66` }}>
                          <textarea
                            className="q-editor-textarea"
                            ref={answerTextareaRef}
                            value={editorText}
                            onChange={(e) => {
                              const nextText = e.target.value.slice(0, MAX_LEN)
                              if (!editorTypedRef.current && nextText.trim().length > 0) {
                                editorTypedRef.current = true
                                sfx.onboardingPromptsFirstType()
                              }
                              setEditorText(nextText)
                            }}
                            placeholder={q.whisper}
                            maxLength={MAX_LEN}
                          />
                          <div className="q-editor-row">
                            <span className={`char-count ${editorText.length >= 280 ? 'full' : editorText.length >= 260 ? 'near' : ''}`}>{editorText.length} / 280</span>
                            <span className="char-save-hint">your words, your signal</span>
                          </div>
                          <div className="q-editor-actions">
                            <button type="button" className={`q-save ${editorText.trim().length >= 8 ? 'ready' : ''}`} onClick={() => saveInlineEditor(pool, q)}>
                              Save answer
                            </button>
                            {answered ? (
                              <button type="button" className="q-delete" onClick={() => deleteInlineAnswer(q.n)}>
                                Delete answer
                              </button>
                            ) : null}
                            <button type="button" className="q-cancel" onClick={closeInlineEditor}>
                              Cancel change
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div></div>

      <div className="cta-wrap motion-enter-5">
        <button className={`cta-btn ${ctaReady ? 'ready' : ''}`} onClick={handleContinue}>
          <div className="cta-bevel" />
          <span>Continue <span className="arr"><OpenArrowIcon size={12} active tone={ctaReady ? 'dark' : 'light'} /></span></span>
        </button>
        <div className={`cta-sub show`} style={ctaReady ? { color: 'var(--star-mid)' } : undefined}>{ctaSub}</div>
        {submitAttempted && !ctaReady ? (
          <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: '#ffd2d2' }}>
            Answer at least 3 prompts before continuing.
          </p>
        ) : null}
      </div>

      <div id="finaleOverlay" className={`${finaleActive ? 'active' : ''} ${finaleDimmed ? 'dimmed' : ''}`}>
        <canvas id="finaleCanvas" ref={finaleCanvasRef} />
        <div id="constLabel" className={constLabelShow ? 'show' : ''}>
          <div id="constClass">{constClass}</div>
          <div id="constName">{constName}</div>
        </div>
        <div id="profileReveal" className={profileRevealShow ? 'show' : ''}>
          <div id="profileRing">
            <canvas id="ringCanvas" width={320} height={320} ref={ringCanvasRef} />
            <div id="profileAvatar">
              {profilePhoto ? <img src={profilePhoto} alt="Signal" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : profileInitials}
            </div>
          </div>
          <div id="profileName">{name.trim()}</div>
          <div id="profileSub">your signal is live</div>
          <button id="finaleCTA" onClick={handleFinaleSubmit}>{finalizing ? 'Saving…' : <><span>Find my orbit</span> <OpenArrowIcon size={12} active tone="dark" /></>}</button>
        </div>
      </div>

      <div className={`toast ${toast.type} ${toast.msg ? 'show' : ''}`}>{toast.msg}</div>
    </MotionPage>
  )
}
