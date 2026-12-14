'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';
import { CountUp } from '@/components/ui/CountUp';

export default function StreakDisplay({ current, longest }: { current: number; longest: number }) {
  return (
    <ScrollReveal>
      <div
        className="comic-card"
        style={{
          padding: 'var(--space-5)',
          display: 'flex',
          gap: 'var(--space-5)',
          alignItems: 'center',
        }}
      >
        <span
          className="icon-chip icon-chip--purple icon-chip--round animate-float"
          style={{ width: 56, height: 56, fontSize: 28 }}
          aria-hidden
        >
          🔥
        </span>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: current > 0 ? 'var(--color-streak)' : 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-display)' }}>
            <CountUp value={current} />
          </div>
          <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)', fontWeight: 700 }}>Current streak</div>
        </div>
        <div style={{ width: 3, height: 40, background: 'var(--color-border-dark)', borderRadius: 'var(--radius-pill)' }} />
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            <CountUp value={longest} />
          </div>
          <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)', fontWeight: 700 }}>Longest streak</div>
        </div>
      </div>
    </ScrollReveal>
  );
}
