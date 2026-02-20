'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const CAMPUS_SHOTS = [
  {
    title: 'Main Building',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Main%20building%20in%20IIT%20Bombay.jpg'
  },
  {
    title: 'Main Gate',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/MainGateIITB.JPG'
  },
  {
    title: 'Powai',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Powai%20lake%20iit%20bombay.jpg'
  }
]

const HINT_MESSAGES = [
  'Hmm... maybe a photo from your first day at IIT Bombay?',
  'A convocation click instantly feels iconic.',
  'Got a sunset-at-Powai picture? That one always works.',
  'A candid from Mood Indigo or Techfest can look amazing.'
]

export default function OnboardingPhotos() {
  const router = useRouter()
  const [photos, setPhotos] = useState<string[]>([])
  const [name, setName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [hintIndex, setHintIndex] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const timer = setInterval(() => {
      setHintIndex(prev => (prev + 1) % HINT_MESSAGES.length)
    }, 2800)

    return () => clearInterval(timer)
  }, [])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setUploading(false)
      return
    }
    const ext = file.name.split('.').pop()
    const path = `${user.id}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file)
    if (!error) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      setPhotos(prev => [...prev, data.publicUrl])
    }
    setUploading(false)
  }

  async function handleContinue() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      name: name.trim(),
      photos,
      onboarding_completed: false
    }, { onConflict: 'id' })

    if (error) {
      alert('Could not save your profile. Please retry.')
      return
    }

    router.push('/onboarding/details')
  }

  return (
    <div className="powai-shell min-h-screen flex flex-col px-4 pt-5 pb-6">
      <div className="powai-glow powai-glow-1" />
      <div className="powai-glow powai-glow-2" />

      <header className="relative z-10 mb-5">
        <div className="flex items-center justify-between mb-3">
          <p className="powai-overline">Profile setup</p>
          <p className="powai-progress-pill">Step 1 of 4</p>
        </div>

        <h1 className="font-display-premium powai-title">Build your first impression</h1>
        <p className="powai-subtitle">Sunset Powai energy. Soft, warm, and unmistakably IITB.</p>

        <div className="powai-collage-strip">
          {CAMPUS_SHOTS.map(shot => (
            <figure key={shot.title} className="powai-collage-card">
              <img src={shot.imageUrl} alt={`${shot.title}, IIT Bombay`} />
              <figcaption>{shot.title}</figcaption>
            </figure>
          ))}
        </div>
      </header>

      <main className="relative z-10 powai-card flex-1 flex flex-col">
        <div className="flex gap-2 mb-5 justify-center">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-1.5 rounded-full"
              style={{ background: i === 1 ? '#7D241D' : '#EACFBA', width: i === 1 ? 34 : 16 }} />
          ))}
        </div>

        {/* Name field */}
        <div className="mb-4">
          <p className="powai-label">Your Name</p>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="How should people see you?"
            className="powai-input"
          />
        </div>

        <div className="flex items-center justify-between mb-3">
          <p className="powai-label m-0">Add at least 2 photos</p>
          <p className="powai-counter">{photos.length}/6</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <label
              key={i}
              className={`powai-slot ${i === 0 ? 'col-span-2 powai-slot-main' : 'powai-slot-sub'} ${i < photos.length ? 'is-filled' : ''}`}
            >
              {i < photos.length ? (
                <>
                  <img src={photos[i]} className="w-full h-full object-cover" />
                  <button type="button"
                    onClick={e => { e.preventDefault(); setPhotos(p => p.filter((_,j) => j !== i)) }}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs text-white"
                    style={{ background: '#6A1818' }}
                  >
                    ✕
                  </button>
                  {i === 0 && <span className="powai-main-badge">Main photo</span>}
                </>
              ) : (
                <>
                  <div className="powai-slot-empty">
                    <span className="powai-plus">+</span>
                    <span className="powai-slot-text">{i === 0 ? 'Best solo portrait' : 'Add photo'}</span>
                  </div>
                  {i === photos.length && (
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  )}
                </>
              )}
            </label>
          ))}
        </div>

        {uploading && <p className="text-center text-sm mb-3 powai-uploading">Uploading your moment...</p>}

        <div className="powai-hint-box mb-3">
          <p className="font-handwritten powai-hint-label">Hint</p>
          <p key={hintIndex} className="powai-hint-text">{HINT_MESSAGES[hintIndex]}</p>
        </div>

        <div className="powai-note mb-auto">
          <p className="text-xs">Photos with your face clearly visible get 3x more matches.</p>
        </div>

        <button
          onClick={handleContinue}
          disabled={!name || photos.length < 2 || uploading}
          className="powai-cta w-full py-4 rounded-2xl font-semibold text-base mt-6 disabled:opacity-40"
        >
          Continue
        </button>
      </main>
    </div>
  )
}
