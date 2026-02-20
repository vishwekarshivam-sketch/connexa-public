import BottomNav from '@/components/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--warm-white)' }}>
      {children}
      <BottomNav />
    </div>
  )
}
