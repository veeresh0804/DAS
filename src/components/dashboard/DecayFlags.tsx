'use client';

import { DecayFlagItem } from '@/lib/types';
import ScrollReveal from '@/components/ui/ScrollReveal';

export default function DecayFlags({ flags }: { flags: DecayFlagItem[] }) {
  if (flags.length === 0) {
    return (
      <ScrollReveal>
        <div
          className="comic-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-6)',
            textAlign: 'center',
          }}
        >
          <span className="icon-chip icon-chip--green icon-chip--round" style={{ width: 56, height: 56, marginBottom: 'var(--space-3)' }} aria-hidden>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </span>
          <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-secondary)', margin: 0, fontFamily: 'var(--font-family-display)', fontWeight: 700 }}>
            All fresh! 🌱
          </p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0', fontFamily: 'var(--font-family-primary)' }}>
            No topics in decay — great job staying current!
          </p>
        </div>
      </ScrollReveal>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {flags.map((f, i) => (
        <ScrollReveal key={f.topicId} delay={i * 50}>
          <div
            className="comic-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-4)',
              padding: 'var(--space-4) var(--space-5)',
            }}
          >
            <span className="icon-chip icon-chip--yellow" style={{ width: 44, height: 44, flexShrink: 0 }} aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-warning)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </span>
            <div>
              <p style={{ margin: 0, fontSize: 'var(--font-size-md)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)' }}>{f.topicName}</p>
              <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-danger)', fontFamily: 'var(--font-family-primary)', fontWeight: 700 }}>
                {f.daysSinceLastTouch} days since last practice
              </p>
            </div>
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
}
