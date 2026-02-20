import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(160deg, #7B1C1C 0%, #3D0C0C 100%)' }}>

      {/* Background blobs */}
      <div className="absolute top-[-60px] right-[-60px] w-64 h-64 rounded-full"
        style={{ background: 'rgba(201,168,76,0.1)' }} />
      <div className="absolute bottom-[-40px] left-[-40px] w-48 h-48 rounded-full"
        style={{ background: 'rgba(201,168,76,0.07)' }} />

      <div className="relative z-10 flex flex-col items-center text-center px-8 w-full max-w-sm">
        {/* Badge */}
        <div className="mb-8 px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase"
          style={{ background: 'rgba(201,168,76,0.2)', border: '1px solid rgba(201,168,76,0.4)', color: '#C9A84C' }}>
          IIT Bombay Only
        </div>

        {/* Title */}
        <h1 className="font-serif text-5xl leading-tight mb-3"
          style={{ color: '#FAF6EF' }}>
          Find your <em style={{ color: '#C9A84C' }}>person</em><br />on campus
        </h1>

        <p className="text-sm leading-relaxed mb-12"
          style={{ color: 'rgba(250,246,239,0.55)' }}>
          A safe, private space for IITB students to connect — verified by your institute email.
        </p>

        {/* CTA */}
        <div className="flex flex-col gap-3 w-full">
          <Link href="/login"
            className="w-full py-4 rounded-2xl font-bold text-base text-center transition-opacity hover:opacity-90"
            style={{ background: '#C9A84C', color: '#1A0A0A' }}>
            Get Started →
          </Link>
          <Link href="/login"
            className="w-full py-4 rounded-2xl font-medium text-base text-center"
            style={{ border: '1.5px solid rgba(250,246,239,0.25)', color: '#FAF6EF' }}>
            Sign In
          </Link>
        </div>

        <p className="mt-10 text-xs" style={{ color: 'rgba(250,246,239,0.25)' }}>
          Only for @iitb.ac.in email addresses
        </p>
      </div>
    </div>
  )
}
