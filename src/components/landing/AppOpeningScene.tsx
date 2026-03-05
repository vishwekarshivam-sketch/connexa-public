'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect } from 'react'

export function AppOpeningScene() {
  const router = useRouter()

  useEffect(() => {
    document.body.classList.add('opening-scene-active')

    return () => {
      document.body.classList.remove('opening-scene-active')
    }
  }, [])

  const goToWelcome = useCallback(() => {
    router.push('/welcome')
  }, [router])

  return (
    <div className="opening-scene-shell">
      <button
        type="button"
        className="opening-scene-hitarea"
        onClick={goToWelcome}
        aria-label="Continue to Connexa welcome screen"
      >
        <div className="opening-scene-frame">
          <div className="opening-scene-logo-wrap" aria-hidden="true">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="600"
              height="600"
              viewBox="0 0 200 200"
              fill="none"
              className="opening-scene-logo"
            >
              <defs>
                <radialGradient id="opening-bg" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e8c96a" stopOpacity="0.13" />
                  <stop offset="100%" stopColor="#e8c96a" stopOpacity="0" />
                </radialGradient>
                <filter id="opening-glow-filter" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="opening-glow-sm" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="1.2" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              <circle cx="100" cy="100" r="99" fill="url(#opening-bg)" />
              <circle cx="100" cy="100" r="78" fill="none" stroke="#e8c96a" strokeWidth="0.2" opacity="0.07" />
              <circle cx="100" cy="100" r="62" fill="none" stroke="#e8c96a" strokeWidth="0.15" opacity="0.04" />

              <circle cx="38" cy="32" r="0.7" fill="#e8c96a" opacity="0.28" className="sat-c" />
              <circle cx="165" cy="44" r="0.9" fill="#e8c96a" opacity="0.32" className="sat-b" />
              <circle cx="172" cy="138" r="0.6" fill="#c9a84c" opacity="0.22" className="sat-c sat-delay-1" />
              <circle cx="28" cy="152" r="0.8" fill="#e8c96a" opacity="0.2" className="sat-b sat-delay-2" />
              <circle cx="96" cy="22" r="0.7" fill="#a89fd4" opacity="0.25" className="sat-c sat-delay-3" />
              <circle cx="148" cy="172" r="0.6" fill="#e8c96a" opacity="0.18" className="sat-b sat-delay-4" />

              <g className="orbit-cw">
                <ellipse cx="100" cy="100" rx="74" ry="33" fill="none" stroke="#e8c96a" strokeWidth="0.85" opacity="0.88" transform="rotate(-30 100 100)" />
                <circle cx="158.5" cy="82" r="3.2" fill="#e8c96a" className="sat-a" filter="url(#opening-glow-sm)" />
              </g>

              <g className="orbit-ccw">
                <ellipse cx="100" cy="100" rx="74" ry="33" fill="none" stroke="#c9a84c" strokeWidth="0.62" opacity="0.52" transform="rotate(30 100 100)" strokeDasharray="6 6" />
                <circle cx="41.5" cy="118" r="2.3" fill="#c9a84c" className="sat-b" />
              </g>

              <circle cx="100" cy="100" r="13" fill="none" stroke="#e8c96a" strokeWidth="0.55" className="glow" />
              <circle cx="100" cy="100" r="10" fill="none" stroke="#e8c96a" strokeWidth="0.3" opacity="0.16" />
              <circle cx="100" cy="100" r="5.5" fill="#e8c96a" className="centre" filter="url(#opening-glow-filter)" />
              <circle cx="100" cy="100" r="3" fill="#f5ebb0" />

              <text x="100" y="163" textAnchor="middle" className="wordmark">
                CONNEXA
              </text>
              <text x="100" y="179" textAnchor="middle" className="tagline">
                IIT BOMBAY
              </text>
            </svg>
          </div>

          <div className="opening-scene-copy">
            <p className="opening-scene-kicker">Opening Transmission</p>
            <p className="opening-scene-cta">Click anywhere to continue</p>
          </div>
        </div>
      </button>

      <style jsx>{`
        .opening-scene-shell {
          min-height: 100vh;
          min-height: 100dvh;
          background:
            radial-gradient(ellipse 65% 55% at 50% 42%, rgba(232, 201, 106, 0.08) 0%, transparent 56%),
            radial-gradient(ellipse 85% 60% at 50% 100%, rgba(192, 104, 32, 0.08) 0%, transparent 60%),
            #09080c;
          color: #f4f0e8;
        }

        .opening-scene-hitarea {
          width: 100%;
          min-height: 100vh;
          min-height: 100dvh;
          border: 0;
          background: transparent;
          color: inherit;
          padding: max(24px, env(safe-area-inset-top)) 24px max(28px, env(safe-area-inset-bottom));
          cursor: pointer;
          display: flex;
          align-items: stretch;
          justify-content: stretch;
          -webkit-tap-highlight-color: transparent;
        }

        .opening-scene-hitarea:focus-visible {
          outline: 2px solid rgba(232, 201, 106, 0.72);
          outline-offset: -8px;
        }

        .opening-scene-frame {
          position: relative;
          width: 100%;
          min-height: calc(100vh - 52px);
          min-height: calc(100dvh - 52px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .opening-scene-logo-wrap {
          width: min(100vw, 760px);
          max-width: 100%;
          height: min(72vh, 760px);
          display: flex;
          align-items: center;
          justify-content: center;
          transform: translateY(-4vh);
          animation: scene-enter 900ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .opening-scene-logo {
          width: 100%;
          height: 100%;
          overflow: visible;
          filter: drop-shadow(0 0 40px rgba(232, 201, 106, 0.08));
        }

        .opening-scene-copy {
          position: absolute;
          left: 0;
          right: 0;
          bottom: max(26px, calc(env(safe-area-inset-bottom) + 18px));
          width: fit-content;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          text-align: center;
          animation: copy-in 700ms cubic-bezier(0.16, 1, 0.3, 1) 900ms both;
        }

        .opening-scene-kicker {
          margin: 0;
          font-family: 'DM Mono', monospace;
          font-size: 9px;
          font-weight: 400;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: rgba(244, 240, 232, 0.32);
        }

        .opening-scene-cta {
          margin: 0;
          font-family: 'DM Mono', monospace;
          font-size: 9px;
          font-weight: 400;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: rgba(244, 240, 232, 0.6);
          animation: continue-breathe 2.8s ease-in-out 1.8s infinite;
        }

        .orbit-cw {
          animation: spin-cw 22s linear infinite;
          transform-origin: 100px 100px;
        }

        .orbit-ccw {
          animation: spin-ccw 34s linear infinite;
          transform-origin: 100px 100px;
        }

        .sat-a { animation: twinkle-a 3.4s ease-in-out infinite; }
        .sat-b { animation: twinkle-b 4.8s ease-in-out infinite 1.6s; }
        .sat-c { animation: twinkle-c 2.9s ease-in-out infinite 0.8s; }
        .sat-delay-1 { animation-delay: 1.2s; }
        .sat-delay-2 { animation-delay: 2.4s; }
        .sat-delay-3 { animation-delay: 0.6s; }
        .sat-delay-4 { animation-delay: 3s; }
        .glow { animation: glow-pulse 4s ease-in-out infinite; }
        .centre {
          animation: star-in 1.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          transform-box: fill-box;
          transform-origin: center;
        }
        .wordmark {
          fill: #f4f0e8;
          font-family: 'Cormorant Garamond', serif;
          font-size: 22px;
          font-weight: 300;
          letter-spacing: -0.015em;
          animation: wordmark-in 1.2s ease-out 0.8s both;
        }
        .tagline {
          fill: #e8c96a;
          font-family: 'DM Mono', monospace;
          font-size: 5px;
          font-weight: 400;
          letter-spacing: 0.28em;
          animation: tagline-in 1s ease-out 1.4s both;
        }

        @keyframes spin-cw {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes spin-ccw {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }

        @keyframes twinkle-a {
          0%, 100% { opacity: 0.88; }
          50% { opacity: 0.28; }
        }

        @keyframes twinkle-b {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 0.12; }
        }

        @keyframes twinkle-c {
          0%, 100% { opacity: 0.32; }
          50% { opacity: 0.08; }
        }

        @keyframes glow-pulse {
          0%, 100% { opacity: 0.22; stroke-width: 0.6; }
          50% { opacity: 0.44; stroke-width: 0.9; }
        }

        @keyframes star-in {
          0% { opacity: 0; transform: scale(0); }
          60% { opacity: 1; transform: scale(1.18); }
          100% { opacity: 1; transform: scale(1); }
        }

        @keyframes wordmark-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 0.94; transform: translateY(0); }
        }

        @keyframes tagline-in {
          from { opacity: 0; }
          to { opacity: 0.38; }
        }

        @keyframes scene-enter {
          from { opacity: 0; transform: translateY(18px) scale(0.98); }
          to { opacity: 1; transform: translateY(-4vh) scale(1); }
        }

        @keyframes copy-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes continue-breathe {
          0%, 100% { opacity: 0.5; text-shadow: 0 0 0 rgba(232, 201, 106, 0); }
          50% { opacity: 0.72; text-shadow: 0 0 10px rgba(232, 201, 106, 0.08); }
        }

        @media (prefers-reduced-motion: reduce) {
          .opening-scene-logo-wrap,
          .opening-scene-copy,
          .orbit-cw,
          .orbit-ccw,
          .sat-a,
          .sat-b,
          .sat-c,
          .glow,
          .centre,
          .wordmark,
          .tagline,
          .opening-scene-cta {
            animation: none !important;
          }

          .opening-scene-logo-wrap,
          .opening-scene-copy,
          .wordmark,
          .tagline {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </div>
  )
}
