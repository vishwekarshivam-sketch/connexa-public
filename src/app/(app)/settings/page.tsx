'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppTopBack from '@/components/AppTopBack'
import { createClient } from '@/lib/supabase/client'
import { clearStoredBrowserPushToken, ensureBrowserPushToken, getStoredBrowserPushToken, supportsBrowserPush } from '@/lib/notifications/browser-push'
import type { NotificationPreferencesDto } from '@/lib/notifications/types'
import {
  AiConsentOffIcon,
  AiConsentOnIcon,
  AiModeIcon,
  BlockIcon,
  CheckSuccessIcon,
  DeleteIcon,
  FaqIcon,
  ManualModeIcon,
  ModerationShieldIcon,
  MuteActionIcon,
  OpenArrowIcon,
  PrivacyScopeIcon,
  ReportIcon,
  SafetyPolicyIcon,
  SupportBeaconIcon,
  TemporaryRetentionIcon,
  TermsLedgerIcon,
} from '@/components/icons'
import styles from './settings.module.css'

type MatchMode = 'ai' | 'manual'

type UiOnlySettings = {
  aiConsent: boolean
  aiConsentEnabledAt: string | null
  matchMode: MatchMode
  disclosureOpen: boolean
  disclosureGatePassed: boolean
}

type FootprintSummary = {
  profile: string
  clubs: string
  fieldActivity: string
  prompts: string
}

type IdentityData = {
  name: string
  photo: string
  department: string
  programme: string
  bio: string
  interests: string[]
}

type Toast = {
  kind: 'success' | 'error' | 'info'
  message: string
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferencesDto = {
  inAppEnabled: true,
  pushEnabled: false,
  pushMatchDrop: true,
  pushNewMatch: true,
  pushMessages: true,
  emailMatchDrop: true,
  emailDigest: false,
  quietHoursEnabled: true,
  quietHoursStartMinute: 1380,
  quietHoursEndMinute: 480,
  timezone: 'Asia/Kolkata',
}

function minuteToTimeValue(total: number) {
  const hours = String(Math.floor(total / 60) % 24).padStart(2, '0')
  const minutes = String(total % 60).padStart(2, '0')
  return `${hours}:${minutes}`
}

function timeValueToMinute(value: string) {
  const [hours, minutes] = value.split(':').map((part) => Number(part || 0))
  return (hours * 60) + minutes
}

const LOCAL_STORAGE_KEY = 'connexa_settings_ui_v1'

const DEFAULT_UI_ONLY: UiOnlySettings = {
  aiConsent: false,
  aiConsentEnabledAt: null,
  matchMode: 'manual',
  disclosureOpen: false,
  disclosureGatePassed: false,
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  icon,
  synced = true,
  toneVariant,
}: {
  title: string
  description: string
  checked: boolean
  onChange: () => void
  icon: React.ReactNode
  synced?: boolean
  toneVariant?: 'sage'
}) {
  const onClass = toneVariant === 'sage' ? styles.toggleOnSage : styles.toggleOn
  return (
    <div className={styles.toggleRow}>
      <div className={styles.toggleMeta}>
        <div className={styles.toggleTitleWrap}>
          <span className={styles.iconWrap}>{icon}</span>
          <p className={styles.toggleTitle}>{title}</p>
          {!synced ? <span className={styles.unsyncedTag}>local only</span> : null}
        </div>
        <p className={styles.toggleDescription}>{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`${styles.toggle} ${checked ? onClass : ''}`}
        onClick={onChange}
      >
        <span className={styles.toggleKnob} />
      </button>
    </div>
  )
}

function ActionRow({
  label,
  sub,
  icon,
  action,
  href,
  disabled,
}: {
  label: string
  sub: string
  icon: React.ReactNode
  action?: () => void
  href?: string
  disabled?: boolean
}) {
  const content = (
    <>
      <div className={styles.actionLeft}>
        <span className={styles.iconWrap}>{icon}</span>
        <span>
          <p className={styles.actionLabel}>{label}</p>
          <p className={styles.actionSub}>{sub}</p>
        </span>
      </div>
      <span className={styles.actionRight}>
        {disabled ? 'Soon' : 'Open'} <OpenArrowIcon size={12} active={false} />
      </span>
    </>
  )

  if (href && !disabled) {
    return (
      <Link href={href} className={styles.actionRow}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={action} className={styles.actionRow} disabled={disabled}>
      {content}
    </button>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [showAiOffConfirm, setShowAiOffConfirm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const [uiOnly, setUiOnly] = useState<UiOnlySettings>(DEFAULT_UI_ONLY)
  const [initialUiOnly, setInitialUiOnly] = useState<UiOnlySettings>(DEFAULT_UI_ONLY)

  const [footprint, setFootprint] = useState<FootprintSummary>({
    profile: 'Ready',
    clubs: '0 clubs linked',
    fieldActivity: 'Not set',
    prompts: '0 responses',
  })

  const [identity, setIdentity] = useState<IdentityData>({
    name: '',
    photo: '',
    department: '',
    programme: '',
    bio: '',
    interests: [],
  })

  const [hostelVisible, setHostelVisible] = useState(true) // inverted from hide_from_hostel
  const [hostelSaving, setHostelSaving] = useState(false)

  const [isDiscoverable, setIsDiscoverable] = useState(true)
  const [discoverableSaving, setDiscoverableSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferencesDto>(DEFAULT_NOTIFICATION_PREFS)
  const [notificationSaving, setNotificationSaving] = useState(false)

  const disclosureRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    async function bootstrap() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        router.replace('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('clubs,field_activity_type,prompt_responses,name,photos,department,programme,bio,interests,hide_from_hostel,is_discoverable')
        .eq('id', user.id)
        .maybeSingle()

      const localRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
      let storedUi = DEFAULT_UI_ONLY
      if (localRaw) {
        try {
          storedUi = { ...DEFAULT_UI_ONLY, ...JSON.parse(localRaw) }
        } catch {
          storedUi = DEFAULT_UI_ONLY
        }
      }
      setUiOnly(storedUi)
      setInitialUiOnly(storedUi)

      const clubsCount = Array.isArray(profile?.clubs) ? profile.clubs.length : 0
      const promptCount = Array.isArray(profile?.prompt_responses) ? profile.prompt_responses.length : 0

      setIdentity({
        name: profile?.name || '',
        photo: typeof profile?.photos?.[0] === 'string' ? profile.photos[0] : '',
        department: profile?.department || '',
        programme: profile?.programme || '',
        bio: profile?.bio || '',
        interests: Array.isArray(profile?.interests) ? profile.interests : [],
      })

      setHostelVisible(!(profile?.hide_from_hostel ?? false))
      setIsDiscoverable(profile?.is_discoverable ?? true)

      setFootprint({
        profile: profile?.name ? 'Profile complete and active' : 'Profile is partially complete',
        clubs: `${clubsCount} club${clubsCount === 1 ? '' : 's'} linked`,
        fieldActivity: profile?.field_activity_type || 'Not set',
        prompts: `${promptCount} prompt response${promptCount === 1 ? '' : 's'}`,
      })

      try {
        const prefsRes = await fetch('/api/notifications/preferences', { cache: 'no-store' })
        if (prefsRes.ok) {
          const prefs = await prefsRes.json() as NotificationPreferencesDto
          setNotificationPrefs({
            ...DEFAULT_NOTIFICATION_PREFS,
            ...prefs,
          })
        }
      } catch {}

      setLoading(false)
    }

    bootstrap()
  }, [router, supabase])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const uiDirty = JSON.stringify(uiOnly) !== JSON.stringify(initialUiOnly)
  const hasUnsavedChanges = uiDirty

  const aiConsentStatus = uiOnly.aiConsent
    ? `Active${uiOnly.aiConsentEnabledAt ? ` since ${new Date(uiOnly.aiConsentEnabledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}`
    : 'Inactive'

  async function saveChanges() {
    if (!hasUnsavedChanges || saving) return

    setSaving(true)
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(uiOnly))
    setInitialUiOnly(uiOnly)
    setToast({ kind: 'success', message: 'Settings saved.' })

    setSaving(false)
  }

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    await supabase.auth.signOut({ scope: 'local' })
    router.replace('/')
    router.refresh()
  }

  function tryEnableAiConsent() {
    if (!uiOnly.disclosureGatePassed) {
      setToast({ kind: 'info', message: 'Scroll through the disclosure to enable AI guidance.' })
      return
    }

    setUiOnly((prev) => ({
      ...prev,
      aiConsent: true,
      aiConsentEnabledAt: new Date().toISOString(),
      matchMode: 'ai',
      disclosureOpen: true,
    }))
  }

  function onDisclosureScroll() {
    const node = disclosureRef.current
    if (!node) return
    const reachedBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 6
    if (reachedBottom) {
      setUiOnly((prev) => ({ ...prev, disclosureGatePassed: true }))
    }
  }

  function chooseMode(mode: MatchMode) {
    if (mode === 'ai') {
      if (!uiOnly.aiConsent) {
        setUiOnly((prev) => ({ ...prev, disclosureOpen: true }))
        setToast({ kind: 'info', message: 'Enable AI consent to activate AI guided mode.' })
        return
      }
      setUiOnly((prev) => ({ ...prev, matchMode: 'ai' }))
      return
    }

    setUiOnly((prev) => ({ ...prev, matchMode: 'manual' }))
  }

  function requestAiToggleOff() {
    if (!uiOnly.aiConsent) return
    setShowAiOffConfirm(true)
  }

  function confirmAiToggleOff() {
    setUiOnly((prev) => ({
      ...prev,
      aiConsent: false,
      matchMode: 'manual',
      aiConsentEnabledAt: null,
    }))
    setShowAiOffConfirm(false)
  }

  async function toggleHostelVisibility() {
    if (hostelSaving) return
    const next = !hostelVisible
    setHostelVisible(next) // optimistic
    setHostelSaving(true)

    const { error } = await supabase
      .from('profiles')
      .update({ hide_from_hostel: !next })
      .eq('id', (await supabase.auth.getUser()).data.user?.id ?? '')

    if (error) {
      setHostelVisible(!next) // rollback
      setToast({ kind: 'error', message: 'Could not update visibility. Try again.' })
    } else {
      setToast({ kind: 'success', message: next ? 'Visible to hostel mates.' : 'Hidden from hostel mates.' })
    }
    setHostelSaving(false)
  }

  async function toggleDiscoverable() {
    if (discoverableSaving) return
    const next = !isDiscoverable
    setIsDiscoverable(next) // optimistic
    setDiscoverableSaving(true)

    const { error } = await supabase
      .from('profiles')
      .update({ is_discoverable: next })
      .eq('id', (await supabase.auth.getUser()).data.user?.id ?? '')

    if (error) {
      setIsDiscoverable(!next) // rollback
      setToast({ kind: 'error', message: 'Could not update discover visibility. Try again.' })
    } else {
      setToast({ kind: 'success', message: next ? 'Your profile is visible in discover.' : 'Your profile is hidden from discover.' })
    }
    setDiscoverableSaving(false)
  }

  async function deleteAccount() {
    if (deleting) return
    setDeleting(true)

    try {
      const res = await fetch('/api/account', { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setToast({ kind: 'error', message: (body as { error?: string }).error ?? 'Failed to delete account. Try again.' })
        setDeleting(false)
        return
      }
      // Account deleted — sign out and redirect
      await supabase.auth.signOut({ scope: 'local' })
      router.replace('/')
      router.refresh()
    } catch {
      setToast({ kind: 'error', message: 'Network error. Please try again.' })
      setDeleting(false)
    }
  }

  async function persistNotificationPrefs(next: NotificationPreferencesDto, successMessage = 'Notification settings updated.') {
    if (notificationSaving) return
    setNotificationPrefs(next)
    setNotificationSaving(true)

    try {
      const res = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })

      if (!res.ok) {
        throw new Error('Could not save notification settings.')
      }

      setToast({ kind: 'success', message: successMessage })
    } catch (error) {
      setToast({ kind: 'error', message: error instanceof Error ? error.message : 'Could not save notification settings.' })
      const rollbackRes = await fetch('/api/notifications/preferences', { cache: 'no-store' })
      if (rollbackRes.ok) {
        const rollback = await rollbackRes.json() as NotificationPreferencesDto
        setNotificationPrefs({ ...DEFAULT_NOTIFICATION_PREFS, ...rollback })
      }
    } finally {
      setNotificationSaving(false)
    }
  }

  async function togglePushNotifications() {
    const nextEnabled = !notificationPrefs.pushEnabled

    if (nextEnabled) {
      if (!supportsBrowserPush()) {
        setToast({ kind: 'info', message: 'Browser push is not supported on this device.' })
        return
      }

      const userId = (await supabase.auth.getUser()).data.user?.id
      if (!userId) return

      try {
        const token = await ensureBrowserPushToken(userId)
        const res = await fetch('/api/notifications/devices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ platform: 'web', provider: 'adapter', pushToken: token }),
        })

        if (!res.ok) {
          throw new Error('Push registration failed.')
        }
      } catch (error) {
        setToast({ kind: 'error', message: error instanceof Error ? error.message : 'Push registration failed.' })
        return
      }
    } else {
      const token = getStoredBrowserPushToken()
      if (token) {
        await fetch('/api/notifications/devices', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pushToken: token }),
        }).catch(() => null)
        clearStoredBrowserPushToken()
      }
    }

    await persistNotificationPrefs(
      {
        ...notificationPrefs,
        pushEnabled: nextEnabled,
      },
      nextEnabled ? 'Push is ready for notification delivery.' : 'Push notifications turned off.',
    )
  }

  async function updateNotificationField<K extends keyof NotificationPreferencesDto>(
    key: K,
    value: NotificationPreferencesDto[K],
    successMessage = 'Notification settings updated.',
  ) {
    await persistNotificationPrefs(
      {
        ...notificationPrefs,
        [key]: value,
      },
      successMessage,
    )
  }

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <p className={styles.loadingText}>Loading observatory controls...</p>
      </div>
    )
  }

  return (
    <>
      <style jsx global>{`
        .global-starfield {
          display: none;
        }
      `}</style>
      <div className={styles.scope}>
        <AppTopBack label="Return to field" className={styles.leftBackCta} />

      {toast ? (
        <div className={`${styles.toast} ${toast.kind === 'success' ? styles.toastSuccess : toast.kind === 'error' ? styles.toastError : styles.toastInfo}`}>
          {toast.kind === 'success' ? <CheckSuccessIcon size={13} /> : <TemporaryRetentionIcon size={13} />}
          {toast.message}
        </div>
      ) : null}

      <div className={styles.content}>
        <header className={styles.heroCard}>
          <p className={styles.eyebrow}>Settings · observatory controls</p>
          <h1 className={styles.heroTitle}>Settings</h1>
          <p className={styles.heroSub}>
            Shape how your signal behaves in the field with transparent, readable controls.
          </p>
        </header>

        {/* Zone 1 — Identity Surface */}
        <section className={styles.sectionCard}>
          <div className={styles.identityCard}>
            <div className={styles.profilePhotoWrap}>
              {identity.photo
                ? <img src={identity.photo} alt="Profile" className={styles.profilePhoto} />
                : <span className={styles.profileInitial}>{(identity.name || '?').trim().slice(0, 1).toUpperCase()}</span>}
            </div>
            <div className={styles.profileInfo}>
              <p className={styles.profileName}>{identity.name || 'Your name'}</p>
              <p className={styles.profileMeta}>
                {[identity.department, identity.programme].filter(Boolean).join(' · ') || 'No dept set'}
              </p>
              {identity.bio ? <p className={styles.profileBio}>{identity.bio}</p> : null}
              {identity.interests.length > 0 ? (
                <div className={styles.interestChips}>
                  {identity.interests.slice(0, 6).map((tag) => (
                    <span key={tag} className={styles.interestChip}>{tag}</span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <Link href="/my-profile" className={styles.editProfileLink}>
            Edit profile →
          </Link>
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>AI & matching</h2>
            <p>Enable guidance only when you are comfortable with temporary pattern analysis.</p>
          </div>

          <ToggleRow
            title="Let Connexa find signals for you"
            description="When on, temporary activity patterns help improve ordering in discover."
            checked={uiOnly.aiConsent}
            onChange={() => (uiOnly.aiConsent ? requestAiToggleOff() : setUiOnly((prev) => ({ ...prev, disclosureOpen: true })))}
            icon={uiOnly.aiConsent ? <AiConsentOnIcon size={16} /> : <AiConsentOffIcon size={16} />}
            synced={false}
          />

          <div className={styles.statusRow}>
            <span className={styles.statusLabel}>Consent status</span>
            <span className={styles.statusValue}>{aiConsentStatus}</span>
          </div>

          <button
            type="button"
            className={styles.disclosureToggle}
            onClick={() => setUiOnly((prev) => ({ ...prev, disclosureOpen: !prev.disclosureOpen }))}
          >
            <span className={styles.iconWrap}><TemporaryRetentionIcon size={14} /></span>
            What this means
          </button>

          {uiOnly.disclosureOpen ? (
            <div className={styles.disclosurePanel}>
              <div className={styles.disclosureScroll} ref={disclosureRef} onScroll={onDisclosureScroll}>
                <p>
                  When AI guidance is on, Connexa can use temporary discover activity patterns to improve resonance ranking.
                  This data is not treated as permanent profile memory and is used only for match quality behavior.
                </p>
                <p>
                  You can disable this any time, and your field mode will switch back to manual. Safety and moderation rules
                  still apply equally across both modes.
                </p>
                <p>
                  To proceed, scroll through this note once. This disclosure is intentionally plain-language and non-technical.
                </p>
              </div>
              <button
                type="button"
                className={styles.enableAiBtn}
                disabled={!uiOnly.disclosureGatePassed || uiOnly.aiConsent}
                onClick={tryEnableAiConsent}
              >
                {uiOnly.aiConsent ? 'AI guidance enabled' : 'Enable AI guidance'}
              </button>
            </div>
          ) : null}
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Match mode</h2>
            <p>One source of truth shared with discover preferences.</p>
          </div>

          <div className={styles.modeGrid}>
            <button
              type="button"
              className={`${styles.modeCard} ${uiOnly.matchMode === 'ai' ? styles.modeCardActive : ''}`}
              onClick={() => chooseMode('ai')}
            >
              <AiModeIcon size={17} />
              <span>AI guided</span>
              <small>Pattern-aware ranking</small>
            </button>
            <button
              type="button"
              className={`${styles.modeCard} ${uiOnly.matchMode === 'manual' ? styles.modeCardActive : ''}`}
              onClick={() => chooseMode('manual')}
            >
              <ManualModeIcon size={17} />
              <span>Manual</span>
              <small>Open field discovery</small>
            </button>
          </div>
          <p className={styles.localOnlyHint}>Mode selection is local-only in this release.</p>
        </section>

        {/* Zone 2 — Privacy Tuning */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Privacy tuning</h2>
            <p>Control how your profile is visible to others.</p>
          </div>

          <ToggleRow
            title="Appear in discover"
            description="When off, your profile is removed from the discover feed for everyone. You can still view matches you already have."
            checked={isDiscoverable}
            onChange={() => void toggleDiscoverable()}
            icon={<SafetyPolicyIcon size={16} />}
            synced={!discoverableSaving}
            toneVariant="sage"
          />
          <ToggleRow
            title="Visible to hostel mates"
            description="When off, your profile is hidden from discover for people in the same hostel."
            checked={hostelVisible}
            onChange={() => void toggleHostelVisibility()}
            icon={<PrivacyScopeIcon size={16} />}
            synced={!hostelSaving}
            toneVariant="sage"
          />
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Notifications</h2>
            <p>Control what reaches you, and when Connexa should stay quiet.</p>
          </div>

          <ToggleRow
            title="In-app notifications"
            description="Keep the bell feed active inside Connexa."
            checked={notificationPrefs.inAppEnabled}
            onChange={() => void updateNotificationField('inAppEnabled', !notificationPrefs.inAppEnabled)}
            icon={<TemporaryRetentionIcon size={16} />}
            synced={!notificationSaving}
          />
          <ToggleRow
            title="Push notifications"
            description={notificationPrefs.pushEnabled ? 'Permission granted. Device is ready for push delivery.' : 'Ask this browser for permission and register your device.'}
            checked={notificationPrefs.pushEnabled}
            onChange={() => void togglePushNotifications()}
            icon={<SupportBeaconIcon size={16} />}
            synced={!notificationSaving}
          />
          <ToggleRow
            title="Match alerts"
            description="Weekend drops and instant Pool B matches."
            checked={notificationPrefs.pushMatchDrop && notificationPrefs.pushNewMatch}
            onChange={() => void persistNotificationPrefs({
              ...notificationPrefs,
              pushMatchDrop: !(notificationPrefs.pushMatchDrop && notificationPrefs.pushNewMatch),
              pushNewMatch: !(notificationPrefs.pushMatchDrop && notificationPrefs.pushNewMatch),
            })}
            icon={<AiModeIcon size={16} />}
            synced={!notificationSaving}
          />
          <ToggleRow
            title="Message push batches"
            description="Send one push after a 5-minute message batch unless you open the thread first."
            checked={notificationPrefs.pushMessages}
            onChange={() => void updateNotificationField('pushMessages', !notificationPrefs.pushMessages)}
            icon={<ManualModeIcon size={16} />}
            synced={!notificationSaving}
          />
          <ToggleRow
            title="Email for Match Drop"
            description="Send a mailbox fallback when a Pool A match lands."
            checked={notificationPrefs.emailMatchDrop}
            onChange={() => void updateNotificationField('emailMatchDrop', !notificationPrefs.emailMatchDrop)}
            icon={<TermsLedgerIcon size={16} />}
            synced={!notificationSaving}
          />
          <ToggleRow
            title="Quiet hours"
            description="Default quiet window is 11:00 PM to 8:00 AM IST."
            checked={notificationPrefs.quietHoursEnabled}
            onChange={() => void updateNotificationField('quietHoursEnabled', !notificationPrefs.quietHoursEnabled)}
            icon={<MuteActionIcon size={16} />}
            synced={!notificationSaving}
          />

          <div className={styles.timeGrid}>
            <label className={styles.timeField}>
              <span>Quiet starts</span>
              <input
                type="time"
                value={minuteToTimeValue(notificationPrefs.quietHoursStartMinute)}
                onChange={(event) => void updateNotificationField('quietHoursStartMinute', timeValueToMinute(event.target.value))}
              />
            </label>
            <label className={styles.timeField}>
              <span>Quiet ends</span>
              <input
                type="time"
                value={minuteToTimeValue(notificationPrefs.quietHoursEndMinute)}
                onChange={(event) => void updateNotificationField('quietHoursEndMinute', timeValueToMinute(event.target.value))}
              />
            </label>
          </div>
          <p className={styles.localOnlyHint}>
            Push is provider-agnostic in this release. Browser permission and device registration are live; downstream provider delivery stays on the adapter boundary.
          </p>
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Safety center</h2>
            <p>Review safety status, moderation posture, and quiet controls.</p>
          </div>

          <div className={styles.safetyGrid}>
            <div className={styles.statCard}>
              <BlockIcon size={16} />
              <p>Blocked accounts</p>
              <strong>0</strong>
            </div>
            <div className={styles.statCard}>
              <MuteActionIcon size={16} />
              <p>Muted accounts</p>
              <strong>0</strong>
            </div>
            <div className={styles.statCard}>
              <ReportIcon size={16} />
              <p>Reports</p>
              <strong>0</strong>
            </div>
            <div className={styles.statCard}>
              <ModerationShieldIcon size={16} />
              <p>Moderation status</p>
              <strong>Clear</strong>
            </div>
          </div>
          <p className={styles.localOnlyHint}>Safety detail surfaces are staged for upcoming releases.</p>
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Signal footprint</h2>
            <p>Your data map in plain language.</p>
          </div>

          <div className={styles.footprintList}>
            <div className={styles.footprintRow}><span>Profile</span><strong>{footprint.profile}</strong></div>
            <div className={styles.footprintRow}><span>Clubs</span><strong>{footprint.clubs}</strong></div>
            <div className={styles.footprintRow}><span>Field activity</span><strong>{footprint.fieldActivity}</strong></div>
            <div className={styles.footprintRow}><span>Prompt responses</span><strong>{footprint.prompts}</strong></div>
            {uiOnly.aiConsent ? (
              <div className={`${styles.footprintRow} ${styles.footprintAccent}`}>
                <span>Discover activity patterns</span>
                <strong>Temporary while AI guidance is active</strong>
              </div>
            ) : null}
          </div>
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Support & legal</h2>
            <p>Get help and open legal references.</p>
          </div>

          <div className={styles.actionList}>
            <ActionRow
              label="FAQs"
              sub="Common answers about matching and safety"
              icon={<FaqIcon size={16} />}
              action={() => setToast({ kind: 'info', message: 'FAQs page is coming soon.' })}
            />
            <ActionRow
              label="Contact support"
              sub="Reach the Connexa support channel"
              icon={<SupportBeaconIcon size={16} />}
              href="/contact"
            />
            <ActionRow
              label="Privacy policy"
              sub="Read policy terms for data and moderation"
              icon={<PrivacyScopeIcon size={16} />}
              action={() => setToast({ kind: 'info', message: 'Privacy policy page is coming soon.' })}
            />
            <ActionRow
              label="Terms"
              sub="Read product terms and account conditions"
              icon={<TermsLedgerIcon size={16} />}
              action={() => setToast({ kind: 'info', message: 'Terms page is coming soon.' })}
            />
          </div>
        </section>

        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <h2>Account actions</h2>
            <p>Session controls and destructive account entry point.</p>
          </div>

          <div className={styles.accountActions}>
            <button type="button" className={styles.signOutBtn} onClick={signOut} disabled={signingOut}>
              {signingOut ? 'Signing out...' : 'Log out'}
            </button>
            <button type="button" className={styles.deleteBtn} onClick={() => setShowDeleteConfirm(true)}>
              <DeleteIcon size={14} />
              Delete account request
            </button>
          </div>
        </section>
      </div>

      {hasUnsavedChanges ? (
        <div className={styles.saveRail}>
          <div>
            <p className={styles.saveTitle}>Unsaved settings</p>
            <p className={styles.saveSub}>Local preference updates are pending.</p>
          </div>
          <button type="button" className={styles.saveBtn} onClick={saveChanges} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      ) : null}

      {showAiOffConfirm ? (
        <div className={styles.modalWrap}>
          <div className={styles.modalCard}>
            <h3>Turn off AI guidance?</h3>
            <p>Your field will switch to manual mode immediately.</p>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setShowAiOffConfirm(false)} className={styles.modalNeutral}>Keep it on</button>
              <button type="button" onClick={confirmAiToggleOff} className={styles.modalDanger}>Turn off AI guidance</button>
            </div>
          </div>
        </div>
      ) : null}

      {showDeleteConfirm ? (
        <div className={styles.modalWrap}>
          <div className={styles.modalCard}>
            <h3>Delete your account?</h3>
            <p>
              This permanently deletes your profile, matches, pool memberships, and all personal data.
              Your sent messages will remain but will be anonymised. This cannot be undone.
            </p>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setShowDeleteConfirm(false)} className={styles.modalNeutral} disabled={deleting}>Cancel</button>
              <button
                type="button"
                className={styles.modalDanger}
                disabled={deleting}
                onClick={() => void deleteAccount()}
              >
                {deleting ? 'Deleting...' : 'Delete account'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </>
  )
}
