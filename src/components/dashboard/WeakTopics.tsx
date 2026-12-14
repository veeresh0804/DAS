'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';
import { ProgressBar } from '@/components/ui/ProgressBar';

export default function WeakTopics({ weak }: { weak: { topic: string; pct: number }[] }) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <span className="icon-chip icon-chip--red" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>⚠️</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Weak Topics
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {weak.map((w) => (
            <div key={w.topic}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-md)', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)' }}>{w.topic}</span>
                <span style={{ color: 'var(--color-danger)', fontFamily: 'var(--font-family-display)', fontWeight: 700 }}>{w.pct}%</span>
              </div>
              <ProgressBar
                value={w.pct}
                max={100}
                height={10}
                color="var(--color-danger)"
              />
            </div>
          ))}
          {weak.length === 0 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-4) 0' }}>
              <div style={{ fontSize: 32, marginBottom: 'var(--space-2)' }} aria-hidden>🎉</div>
              <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-secondary)', margin: 0, fontFamily: 'var(--font-family-display)', fontWeight: 700 }}>
                All caught up!
              </p>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0', fontFamily: 'var(--font-family-primary)' }}>
                No weak topics — you&apos;re on track!
              </p>
            </div>
          )}
        </div>
      </div>
    </ScrollReveal>
  );
}
