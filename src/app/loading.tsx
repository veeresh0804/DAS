export default function Loading() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div
          className="animate-float"
          style={{
            width: 72,
            height: 72,
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-accent-primary)',
            border: '3px solid var(--color-border-dark)',
            boxShadow: 'var(--shadow-1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto var(--space-4)',
          }}
          aria-hidden="true"
        >
          <span
            style={{
              width: 28,
              height: 28,
              border: '4px solid rgba(255,255,255,0.4)',
              borderTopColor: '#fff',
              borderRadius: '50%',
              animation: 'spin 0.7s linear infinite',
              display: 'inline-block',
            }}
          />
        </div>
        <p style={{ color: 'var(--color-text-primary)', fontSize: 'var(--font-size-lg)', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
          Loading your quest…
        </p>
      </div>
    </div>
  );
}
