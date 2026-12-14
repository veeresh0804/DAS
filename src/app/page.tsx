import Link from 'next/link';

export default function Home() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 120px)',
        textAlign: 'center',
        gap: 'var(--space-5)',
        padding: 'var(--space-5) var(--space-4)',
      }}
    >
      <div
        className="animate-float"
        style={{
          width: 88,
          height: 88,
          borderRadius: 'var(--radius-md)',
          background: 'var(--color-accent-primary)',
          border: '3px solid var(--color-border-dark)',
          boxShadow: 'var(--shadow-1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 44,
          fontWeight: 700,
          fontFamily: 'var(--font-family-display)',
          color: '#fff',
        }}
      >
        D
      </div>

      <div style={{ maxWidth: 640 }}>
        <span className="comic-badge comic-badge--streak" style={{ fontSize: 'var(--font-size-sm)', padding: '6px 14px', marginBottom: 'var(--space-3)' }}>
          🔥 Coding Journey
        </span>
        <h1
          style={{
            fontSize: 'var(--font-size-hero)',
            fontWeight: 700,
            margin: 'var(--space-3) 0 0',
            lineHeight: 1.05,
            fontFamily: 'var(--font-family-display)',
            color: 'var(--color-text-primary)',
          }}
        >
          Level up your{' '}
          <span style={{ color: 'var(--color-accent-primary)' }}>Java + DSA</span> skills
        </h1>
        <p
          style={{
            fontSize: 'var(--font-size-lg)',
            color: 'var(--color-text-tertiary)',
            marginTop: 'var(--space-3)',
            lineHeight: 1.6,
            fontWeight: 700,
          }}
        >
          A structured 45-day journey from Java basics to DSA mastery — with verified
          LeetCode practice, streaks, XP, and progress analytics that keep you in the game.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link
          href="/signup"
          className="comic-btn comic-btn--primary"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 54, padding: '0 var(--space-5)', fontSize: 'var(--font-size-lg)' }}
        >
          🚀 Get Started Free
        </Link>
        <Link
          href="/login"
          className="comic-btn comic-btn--secondary"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 54, padding: '0 var(--space-5)', fontSize: 'var(--font-size-lg)' }}
        >
          Sign In
        </Link>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 'var(--space-3)',
          maxWidth: 880,
          width: '100%',
          marginTop: 'var(--space-4)',
        }}
      >
        {features.map((f) => (
          <div key={f.title} className="comic-card" style={{ padding: 'var(--space-4)', textAlign: 'left' }}>
            <span className={`icon-chip icon-chip--${f.color}`} style={{ width: 48, height: 48, fontSize: 26, marginBottom: 'var(--space-2)' }} aria-hidden="true">
              {f.icon}
            </span>
            <h3 style={{ margin: 'var(--space-2) 0 4px', fontSize: 'var(--font-size-lg)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)' }}>{f.title}</h3>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', lineHeight: 1.5, fontWeight: 700 }}>
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const features = [
  { icon: '✅', color: 'green', title: 'Verified Tracking', desc: 'Paste LeetCode submission URLs for automated verification.' },
  { icon: '📊', color: 'purple', title: 'Personal Dashboard', desc: 'Streaks, topic mastery, decay flags, and pace comparison.' },
  { icon: '👥', color: 'yellow', title: 'Group Analytics', desc: 'Admin view with topic heatmaps and per-student drill-down.' },
];
