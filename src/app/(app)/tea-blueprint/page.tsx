'use client'

import Link from 'next/link'
import { useMemo, useState, type CSSProperties } from 'react'
import clsx from 'clsx'
import AppTopDiscoverCta from '@/components/AppTopDiscoverCta'
import { useSFX } from '@/lib/sfx'
import {
  AnonymousPostIcon,
  CommentThreadIcon,
  HostelNodeIcon,
  HotScoreIcon,
  OpenArrowIcon,
  TeaNavIcon,
} from '@/components/icons'
import styles from './tea-blueprint.module.css'

type TeaTheme = 'relationships' | 'academics' | 'campus' | 'humor' | 'rumors'
type TeaType = 'confession' | 'tea'

type InkPost = {
  id: string
  title: string
  body: string
  type: TeaType
  theme: TeaTheme
  heat: number
  timeLabel: string
  location: string
  whispers: number
  echoes: number
  x: number
  y: number
}

const POSTS: InkPost[] = [
  {
    id: 'ink-1',
    title: 'Library Window',
    body: 'I keep sitting on the third-floor edge seat because you always leave your bag there first. It feels less like waiting if I call it routine.',
    type: 'confession',
    theme: 'relationships',
    heat: 92,
    timeLabel: '2h ago',
    location: 'Central Library',
    whispers: 18,
    echoes: 146,
    x: 17,
    y: 20,
  },
  {
    id: 'ink-2',
    title: 'The Quiz Before Dawn',
    body: 'A full wing of people decided 3:10 AM was the ideal time to debate whether the thermo quiz was impossible or just honest.',
    type: 'tea',
    theme: 'academics',
    heat: 76,
    timeLabel: '5h ago',
    location: 'H12 common room',
    whispers: 11,
    echoes: 103,
    x: 57,
    y: 18,
  },
  {
    id: 'ink-3',
    title: 'Auto Stand Treaty',
    body: 'Someone paid for three strangers at the main gate auto line and vanished before anyone could say thank you. That felt very IITB somehow.',
    type: 'tea',
    theme: 'campus',
    heat: 61,
    timeLabel: '7h ago',
    location: 'Main Gate',
    whispers: 6,
    echoes: 74,
    x: 78,
    y: 39,
  },
  {
    id: 'ink-4',
    title: 'Kafka By Lakeside',
    body: 'To the girl annotating Kafka by the water: the page looked calmer after you underlined it. So did the evening.',
    type: 'confession',
    theme: 'relationships',
    heat: 88,
    timeLabel: '9h ago',
    location: 'Lakeside',
    whispers: 21,
    echoes: 132,
    x: 36,
    y: 51,
  },
  {
    id: 'ink-5',
    title: 'Placement Mythology',
    body: 'Whoever started the rumour that one black coffee and a navy hoodie guarantee shortlist energy owes the campus a public correction.',
    type: 'tea',
    theme: 'humor',
    heat: 58,
    timeLabel: '13h ago',
    location: 'SAC steps',
    whispers: 9,
    echoes: 69,
    x: 68,
    y: 66,
  },
  {
    id: 'ink-6',
    title: 'Corridor Weather',
    body: 'The H13 washing machine saga has now achieved oral-history status. At this point the machine deserves its own alumni chapter.',
    type: 'tea',
    theme: 'rumors',
    heat: 81,
    timeLabel: '1d ago',
    location: 'H13 corridor',
    whispers: 14,
    echoes: 121,
    x: 20,
    y: 73,
  },
]

const THEMES: Array<{ key: TeaTheme | 'all'; label: string }> = [
  { key: 'all', label: 'Whole sheet' },
  { key: 'relationships', label: 'Relationships' },
  { key: 'academics', label: 'Academics' },
  { key: 'campus', label: 'Campus' },
  { key: 'humor', label: 'Humor' },
  { key: 'rumors', label: 'Rumors' },
]

const THEME_LABELS: Record<TeaTheme, string> = {
  relationships: 'Relationships',
  academics: 'Academics',
  campus: 'Campus',
  humor: 'Humor',
  rumors: 'Rumors',
}

const LOCATION_OPTIONS = [
  'Library',
  'Lakeside',
  'Main Gate',
  'SAC',
  'H12',
  'H13',
]

function dropSize(heat: number) {
  return 112 + Math.round((heat / 100) * 92)
}

function inkTone(post: InkPost) {
  if (post.type === 'confession') return styles.inkConfession
  if (post.theme === 'academics') return styles.inkAcademics
  if (post.theme === 'campus') return styles.inkCampus
  if (post.theme === 'humor') return styles.inkHumor
  return styles.inkRumors
}

export default function TeaBlueprintPage() {
  const sfx = useSFX()
  const [activeTheme, setActiveTheme] = useState<TeaTheme | 'all'>('all')
  const [selectedId, setSelectedId] = useState<string>(POSTS[0].id)
  const [composeMode, setComposeMode] = useState<TeaType>('confession')
  const [composeText, setComposeText] = useState('')
  const [ghostMode, setGhostMode] = useState(true)
  const [location, setLocation] = useState(LOCATION_OPTIONS[0])

  const visiblePosts = useMemo(
    () => POSTS.filter((post) => activeTheme === 'all' || post.theme === activeTheme),
    [activeTheme],
  )

  const selectedPost = visiblePosts.find((post) => post.id === selectedId) ?? visiblePosts[0] ?? POSTS[0]

  return (
    <main className={styles.page}>
      <AppTopDiscoverCta className={styles.topBack} label="Back to Discover" onClick={() => sfx.legalNavigate()} />

      <div className={styles.chrome}>
        <div className={styles.compareBadge}>Blueprint comparison build</div>
        <Link href="/tea" className={styles.compareLink} onClick={() => sfx.teaComposeOpen()}>
          Compare with current Tea
          <OpenArrowIcon size={14} active tone="dark" />
        </Link>
      </div>

      <div className={styles.paperField}>
        <div className={styles.paperNoise} aria-hidden="true" />
        <div className={styles.paperFoldV} aria-hidden="true" />
        <div className={styles.paperFoldH} aria-hidden="true" />
        <div className={styles.inkSpill} aria-hidden="true" />

        <header className={styles.hero}>
          <div className={styles.heroMeta}>
            <span className={styles.heroKicker}>Connexa Tea · Ink Drop</span>
            <span className={styles.heroStatus}>living paper mode</span>
          </div>
          <div className={styles.heroMain}>
            <div>
              <div className={styles.wordmarkRow}>
                <TeaNavIcon size={18} />
                <h1 className={styles.wordmark}>tea</h1>
                <span className={styles.wordmarkTag}>iit bombay</span>
              </div>
              <p className={styles.heroTitle}>A living sheet of campus feeling.</p>
              <p className={styles.heroCopy}>
                The blueprint version breaks from the dark field on purpose. Confessions land like ink, spread by attention, and gather into a paper map instead of a feed.
              </p>
            </div>

            <div className={styles.heroMetrics}>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Surface logic</span>
                <strong className={styles.metricValue}>Ink-stained map</strong>
              </div>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Heat register</span>
                <strong className={styles.metricValue}>Bleed + spread</strong>
              </div>
            </div>
          </div>
        </header>

        <section className={styles.filterBar}>
          <div className={styles.filterLabel}>theme clusters</div>
          <div className={styles.filterRail}>
            {THEMES.map((theme) => (
              <button
                key={theme.key}
                type="button"
                className={clsx(styles.filterChip, activeTheme === theme.key && styles.filterChipActive)}
                onClick={() => {
                  sfx.teaTabSelect(theme.key === 'all' ? 720 : 800)
                  setActiveTheme(theme.key)
                  const nextSelected = POSTS.find((post) => theme.key === 'all' || post.theme === theme.key)
                  if (nextSelected) setSelectedId(nextSelected.id)
                }}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </section>

        <section className={styles.sheetLayout}>
          <div className={styles.mapCard}>
            <div className={styles.mapHeader}>
              <div>
                <p className={styles.panelEyebrow}>ink surface</p>
                <h2 className={styles.panelTitle}>Posts appear as stains, not cards.</h2>
              </div>
              <p className={styles.mapHint}>Tap any drop to read it in full.</p>
            </div>

            <div className={styles.inkMap}>
              {visiblePosts.map((post) => {
                const size = dropSize(post.heat)

                return (
                  <button
                    key={post.id}
                    type="button"
                    className={clsx(styles.inkDrop, inkTone(post), selectedPost.id === post.id && styles.inkDropActive)}
                    style={
                      {
                        '--drop-size': `${size}px`,
                        '--drop-x': `${post.x}%`,
                        '--drop-y': `${post.y}%`,
                      } as CSSProperties
                    }
                    onClick={() => { sfx.teaReaction(); setSelectedId(post.id) }}
                    aria-label={`Open ${post.title}`}
                  >
                    <span className={styles.dropAura} aria-hidden="true" />
                    <span className={styles.dropCore} aria-hidden="true" />
                    <span className={styles.dropType}>
                      {post.type === 'confession' ? <AnonymousPostIcon size={12} /> : <CommentThreadIcon size={12} />}
                    </span>
                    <span className={styles.dropTheme}>{THEME_LABELS[post.theme]}</span>
                    <span className={styles.dropHeat}>
                      <HotScoreIcon size={12} />
                      {post.heat}
                    </span>
                    <span className={styles.dropTitle}>{post.title}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <aside className={styles.sideColumn}>
            <article className={styles.detailCard}>
              <p className={styles.panelEyebrow}>selected stain</p>
              <h3 className={styles.detailTitle}>{selectedPost.title}</h3>
              <div className={styles.detailMeta}>
                <span>{selectedPost.timeLabel}</span>
                <span>·</span>
                <span>{selectedPost.location}</span>
                <span>·</span>
                <span>{THEME_LABELS[selectedPost.theme]}</span>
              </div>
              <p className={styles.detailBody}>{selectedPost.body}</p>

              <div className={styles.detailStats}>
                <div className={styles.statPill}>
                  <HotScoreIcon size={14} />
                  {selectedPost.echoes} echoes
                </div>
                <div className={styles.statPill}>
                  <CommentThreadIcon size={14} />
                  {selectedPost.whispers} whispers
                </div>
                <div className={styles.statPill}>
                  <HostelNodeIcon size={14} />
                  {selectedPost.location}
                </div>
              </div>
            </article>

            <article className={styles.composeCard}>
              <p className={styles.panelEyebrow}>new ink</p>
              <div className={styles.composeTabs}>
                <button
                  type="button"
                  className={clsx(styles.composeTab, composeMode === 'confession' && styles.composeTabActive)}
                  onClick={() => { sfx.teaTabSelect(760); setComposeMode('confession') }}
                >
                  <AnonymousPostIcon size={12} />
                  Confession
                </button>
                <button
                  type="button"
                  className={clsx(styles.composeTab, composeMode === 'tea' && styles.composeTabActive)}
                  onClick={() => { sfx.teaTabSelect(840); setComposeMode('tea') }}
                >
                  <CommentThreadIcon size={12} />
                  Tea
                </button>
              </div>

              <textarea
                value={composeText}
                onChange={(event) => setComposeText(event.target.value.slice(0, 240))}
                className={styles.composeArea}
                placeholder={
                  composeMode === 'confession'
                    ? 'Write what should stain the page.'
                    : 'Write what the campus is quietly passing around.'
                }
              />

              <div className={styles.composeControls}>
                <label className={styles.ghostToggle}>
                  <input
                    type="checkbox"
                    checked={ghostMode}
                    onChange={(event) => setGhostMode(event.target.checked)}
                  />
                  <span>Ghost mode</span>
                </label>

                <label className={styles.locationSelect}>
                  <HostelNodeIcon size={12} />
                  <select value={location} onChange={(event) => setLocation(event.target.value)}>
                    {LOCATION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button type="button" className={styles.transmitBtn} disabled={!composeText.trim()}>
                Stain the page
                <OpenArrowIcon size={14} active tone="dark" />
              </button>
            </article>
          </aside>
        </section>
      </div>
    </main>
  )
}
