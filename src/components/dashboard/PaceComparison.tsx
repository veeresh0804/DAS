'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';

export default function PaceComparison({ data }: { data: { label: string; user: number; group: number; ahead: boolean | null }[] }) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <span className="icon-chip icon-chip--purple" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>⚡</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Pace Comparison
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {data.map((m, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-4)',
              padding: 'var(--space-3) var(--space-4)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-surface-muted)',
              border: '3px solid var(--color-border-dark)',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{ flex: 1, fontSize: 'var(--font-size-md)', color: 'var(--color-text-secondary)', fontWeight: 700, fontFamily: 'var(--font-family-primary)' }}>{m.label}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span className="comic-badge comic-badge--review">You: {m.user}</span>
                <span className="comic-badge comic-badge--locked">Group: {m.group}</span>
                {m.ahead === true && <span style={{ color: 'var(--color-success)', fontFamily: 'var(--font-family-display)' }} aria-label="ahead">&#9650;</span>}
                {m.ahead === false && <span style={{ color: 'var(--color-danger)', fontFamily: 'var(--font-family-display)' }} aria-label="behind">&#9660;</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
}
