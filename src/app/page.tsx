'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState, useRef } from 'react'
import { MuteButton, useSFX } from '@/lib/sfx'
import { OpenArrowIcon } from '@/components/icons'

const welcomeShots = [
  '/welcome/iitb-1.jpg',
  '/welcome/iitb-4.jpg',
  '/welcome/iitb-5.jpg',
  '/welcome/iitb-boat.webp',
]

function randomNext(current: number, length: number) {
  if (length <= 1) return 0
  let next = current
  while (next === current) {
    next = Math.floor(Math.random() * length)
  }
  return next
}

export default function Home() {
  const sfx = useSFX()
  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const [last, setLast] = useState(0)
  const [fadeKey, setFadeKey] = useState(0)

  useEffect(() => {
    const canvas = starCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    
    // Subtle, barely perceptible stars
    const stars = [
      { x: Math.random() * 100, y: Math.random() * 100, size: 0.8, speedX: 0.004, speedY: 0.002, opacity: 0.12 },
      { x: Math.random() * 100, y: Math.random() * 100, size: 1.1, speedX: -0.003, speedY: 0.005, opacity: 0.08 },
      { x: Math.random() * 100, y: Math.random() * 100, size: 0.6, speedX: 0.005, speedY: -0.003, opacity: 0.15 },
      { x: Math.random() * 100, y: Math.random() * 100, size: 0.9, speedX: -0.002, speedY: -0.004, opacity: 0.1 },
    ]

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    window.addEventListener('resize', resize)
    resize()

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      stars.forEach(star => {
        star.x += star.speedX
        star.y += star.speedY
        
        if (star.x < 0) star.x = 100
        if (star.x > 100) star.x = 0
        if (star.y < 0) star.y = 100
        if (star.y > 100) star.y = 0
        
        const px = (star.x / 100) * canvas.width
        const py = (star.y / 100) * canvas.height
        
        ctx.beginPath()
        ctx.arc(px, py, star.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(232, 201, 106, ${star.opacity})`
        ctx.fill()
      })
      
      animationFrameId = requestAnimationFrame(animate)
    }
    
    animate()
    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLast(active)
      setActive(prev => randomNext(prev, welcomeShots.length))
      setFadeKey(prev => prev + 1)
    }, 4200)

    return () => window.clearInterval(timer)
  }, [active])

  useEffect(() => {
    sfx.homeAmbientStart()
    return () => sfx.homeAmbientStop()
  }, [sfx])

  const activeImage = useMemo(() => welcomeShots[active], [active])
  const lastImage = useMemo(() => welcomeShots[last], [last])

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=DM+Sans:wght@300;400;500&family=DM+Mono:wght@300;400&display=swap');

        :root {
          /* Exact Motion Tokens from Design System */
          --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
          --ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1);
          --ease-glass: cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }

        /* ── Animations ── */
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes twinkle {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50%      { opacity: 1.0; transform: scale(1.3); }
        }

        @keyframes drift {
          0%, 100% { transform: translate(0px, 0px); }
          25%      { transform: translate(4px, -6px); }
          50%      { transform: translate(-2px, 4px); }
          75%      { transform: translate(-4px, -2px); }
        }

        @keyframes button-breathe {
          0%, 100% { box-shadow: 0 0 14px rgba(232,201,106,0.06), 0 0 0 1px rgba(232,185,80,0.12); }
          50%      { box-shadow: 0 0 28px rgba(232,201,106,0.12), 0 0 0 1px rgba(232,185,80,0.2); }
        }

        @keyframes ripple-out {
          from { transform: scale(0); opacity: 0.5; }
          to   { transform: scale(3); opacity: 0; }
        }

        /* ── Ambient Background Layer ── */
        .ds-overlay {
          position: absolute; inset: 0; z-index: 1;
          background: linear-gradient(to top, #09080c 0%, rgba(9,8,12,0.85) 45%, rgba(9,8,12,0.6) 100%);
        }
        .ds-overlay::before {
          content: ''; position: absolute; inset: 0;
          background:
            radial-gradient(ellipse 70% 50% at 15% 5%, rgba(168,159,212,0.06) 0%, transparent 55%),
            radial-gradient(ellipse 50% 60% at 85% 20%, rgba(232,201,106,0.05) 0%, transparent 55%),
            radial-gradient(ellipse 80% 40% at 50% 100%, rgba(192,104,32,0.07) 0%, transparent 50%);
          pointer-events: none;
        }
        .ds-overlay::after {
          content: ''; position: absolute; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.032'/%3E%3C/svg%3E");
          opacity: 0.5; mix-blend-mode: overlay; pointer-events: none;
        }

        /* ── Staggered Entrance Elements ── */
        .stagger-item {
          opacity: 0;
          animation: fade-up 500ms var(--ease-out) both;
          will-change: transform, opacity;
        }
        .stagger-item:nth-child(1) { animation-delay: 0.04s; }
        .stagger-item:nth-child(2) { animation-delay: 0.08s; }
        .stagger-item:nth-child(3) { animation-delay: 0.12s; }
        .stagger-item:nth-child(4) { animation-delay: 0.16s; }
        .stagger-item:nth-child(5) { animation-delay: 0.20s; }
        .stagger-item:nth-child(6) { animation-delay: 0.24s; }

        /* ── Typography & Components ── */
        .ds-badge {
          font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase;
          padding: 7px 16px; border-radius: 100px;
          border: 1px solid rgba(255,255,255,0.08); color: #c9a84c; background: rgba(255,255,255,0.03);
          backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          margin-bottom: 24px;
        }

        .ds-title {
          font-family: 'Cormorant Garamond', serif; font-size: clamp(64px, 16vw, 94px); font-weight: 300;
          line-height: 0.93; letter-spacing: -0.025em; color: #f4f0e8;
          margin: 0;
        }

        .ds-subtitle {
          font-family: 'Cormorant Garamond', serif; font-size: 20px; font-style: italic; font-weight: 400;
          color: #7a7268;
          margin: 2px 0 32px;
        }

        .ds-headline {
          font-family: 'Cormorant Garamond', serif; font-size: 36px; font-weight: 300;
          line-height: 1.05; letter-spacing: -0.015em; color: #f4f0e8; margin-bottom: 16px;
        }
        .ds-headline em { font-style: italic; color: #e8c96a; }

        .ds-body {
          font-family: 'DM Sans', sans-serif; font-size: 15px; font-weight: 300;
          color: #c8c0b0; line-height: 1.85; margin-bottom: 40px;
          max-width: 280px; margin-left: auto; margin-right: auto;
        }

        /* ── Primary CTA (Breathe + Ripple) ── */
        .ds-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 15px 32px; border-radius: 100px; cursor: pointer; width: min(80%, 260px);
          font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 500;
          letter-spacing: 0.14em; text-transform: uppercase; border: none; outline: none; text-decoration: none;
          color: #1a1510; background: linear-gradient(145deg, #f0d880 0%, #e8b840 40%, #d49020 100%);
          /* Base state uses breathe animation */
          animation: button-breathe 3s ease-in-out infinite;
          transition: transform 220ms var(--ease-spring), box-shadow 220ms var(--ease-glass);
          position: relative; overflow: hidden;
          -webkit-tap-highlight-color: transparent; /* Removes default mobile tap highlight */
        }
        .ds-btn-primary::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%;
          background: linear-gradient(to bottom, rgba(255,255,255,0.18) 0%, transparent 100%);
          border-radius: inherit; pointer-events: none;
        }
        .ds-btn-primary::after {
          content: ''; position: absolute; inset: 0; margin: auto;
          width: 40px; height: 40px; border-radius: 50%;
          background: rgba(255,255,255,0.4); transform: scale(0); opacity: 0; pointer-events: none;
        }
        .ds-btn-primary:active {
          transform: translateY(0px) scale(0.98); /* 120ms micro interaction */
          animation: none; /* Pause breathe on tap */
        }
        .ds-btn-primary:active::after {
          animation: ripple-out 500ms var(--ease-out) forwards;
        }

        .ds-footer-note {
          font-family: 'DM Mono', monospace; font-size: 11px; font-weight: 300;
          color: #7a7268; letter-spacing: 0.08em; margin-top: 32px;
        }

        /* Mobile specific background resets */
        .welcome-shell { height: 100dvh; }
        .welcome-bg-layer { position: absolute; inset: 0; background-size: cover; background-position: center; z-index: 0; }
        .welcome-bg-layer-fade { animation: fade-in 1.4s var(--ease-out) forwards; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }

        /* Drifting Stars Container */
        .star-container { position: absolute; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; }
        .drifting-star { position: absolute; border-radius: 50%; }
      `}} />

      <div className="welcome-shell flex flex-col items-center justify-center relative overflow-hidden bg-[#09080c]">
        <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}>
          <MuteButton />
        </div>
        {/* Dynamic Image Backgrounds */}
        <div className="welcome-bg-layer" style={{ backgroundImage: `url("${lastImage}")` }} />
        <div key={fadeKey} className="welcome-bg-layer welcome-bg-layer-fade" style={{ backgroundImage: `url("${activeImage}")` }} />
        
        {/* Atmosphere Overlay */}
        <div className="ds-overlay" />

        {/* Subtle Canvas Star Field */}
        <canvas ref={starCanvasRef} className="star-container" />

        {/* Content Stack */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 w-full max-w-md">
          
          <div className="stagger-item ds-badge">
            IIT Bombay Only
          </div>

          <h1 className="stagger-item ds-title">
            Connexa
          </h1>
          
          <p className="stagger-item ds-subtitle">
            latin for “to connect”
          </p>

          <h2 className="stagger-item ds-headline">
            Find your <em>person</em><br />on campus
          </h2>

          <p className="stagger-item ds-body">
            A safe, private space for IITB students to connect — verified by your institute email.
          </p>

          <div className="stagger-item flex flex-col gap-3 w-full items-center">
            <Link
              href="/login"
              className="ds-btn-primary"
              onClick={() => {
                sfx.homeEnter()
                if (typeof window !== 'undefined') {
                  window.location.assign('/login')
                }
              }}
            >
              Enter Connexa <OpenArrowIcon size={14} active tone="dark" />
            </Link>
          </div>

          <p className="stagger-item ds-footer-note">
            Only for @iitb.ac.in email addresses
          </p>
        </div>
      </div>
    </>
  )
}
