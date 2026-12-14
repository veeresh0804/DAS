import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 'var(--space-4)' }}>
      <div className="comic-card comic-card--static animate-pop" style={{ textAlign: 'center', padding: 'var(--space-6)', maxWidth: 460 }}>
        <div
          className="animate-float"
          style={{ fontSize: 'var(--font-size-hero)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: 'var(--color-accent-primary)', lineHeight: 1 }}
        >
          404
        </div>
        <h1 style={{ margin: 'var(--space-3) 0 0', fontSize: 'var(--font-size-2xl)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)' }}>
          Lost in the dungeon 🗺️
        </h1>
        <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-md)', margin: 'var(--space-2) 0 var(--space-5)', fontWeight: 700 }}>
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link
          href="/dashboard"
          className="comic-btn comic-btn--primary"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '0 var(--space-5)', fontSize: 'var(--font-size-lg)' }}
        >
          🏠 Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
