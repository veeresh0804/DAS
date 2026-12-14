'use client';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: 'var(--space-4)' }}>
      <div
        className="comic-card comic-card--static animate-pop"
        style={{ textAlign: 'center', padding: 'var(--space-6)', maxWidth: 460 }}
      >
        <div className="animate-float" style={{ fontSize: 64, marginBottom: 'var(--space-3)' }} aria-hidden="true">💥</div>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-section)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)' }}>
          Oops! Something broke
        </h1>
        <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-md)', margin: 'var(--space-2) 0 var(--space-5)', fontWeight: 700 }}>
          {error.message || "Couldn't load this page. Give it another shot."}
        </p>
        <button
          onClick={reset}
          className="comic-btn comic-btn--primary"
          style={{ minHeight: 48, padding: '0 var(--space-5)', fontSize: 'var(--font-size-lg)' }}
        >
          🔄 Try again
        </button>
      </div>
    </div>
  );
}
