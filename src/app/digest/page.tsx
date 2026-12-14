'use client';

import DigestCard from '@/components/digest/DigestCard';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { getMockWeeklyDigest } from '@/lib/mock/userData';

const history = [
  getMockWeeklyDigest(),
  { ...getMockWeeklyDigest(), weekStart: '2026-06-15', weekEnd: '2026-06-21', problemsSolved: 18 },
  { ...getMockWeeklyDigest(), weekStart: '2026-06-08', weekEnd: '2026-06-14', problemsSolved: 12 },
];

export default function DigestPage() {
  const current = getMockWeeklyDigest();

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-7)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
          Reports
        </h1>
        <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
          Weekly performance summaries
        </p>
      </div>

      <DigestCard digest={current} />

      <div style={{ marginTop: 'var(--space-7)' }}>
        <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-5)', color: 'var(--color-text-primary)' }} data-reveal>
          Past Reports
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {history.map((d, i) => {
            const pct = Math.round((d.problemsSolved / d.targetCount) * 100);
            const pctColor = pct >= 80 ? 'var(--color-success)' : pct >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
            return (
              <ScrollReveal key={i} delay={i * 50}>
                <div
                  style={{
                    padding: 'var(--space-5) var(--space-7)',
                    borderBottom: '0.5px solid var(--color-border-muted)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'background var(--motion-instant) var(--ease-out)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--color-surface-muted)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
                    <span style={{
                      fontSize: 'var(--font-size-lg)',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary)',
                      fontFamily: 'var(--font-family-mono)',
                    }}>
                      {d.weekStart}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)' }}>
                      &mdash;
                    </span>
                    <span style={{
                      fontSize: 'var(--font-size-lg)',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary)',
                      fontFamily: 'var(--font-family-mono)',
                    }}>
                      {d.weekEnd}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
                    <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)' }}>
                      {d.problemsSolved} solved
                    </span>
                    <span style={{
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 700,
                      color: pctColor,
                      fontFamily: 'var(--font-family-mono)',
                      padding: 'var(--space-1) var(--space-4)',
                      borderRadius: 'var(--radius-lg)',
                      background: pct >= 80 ? 'rgba(34,197,94,0.15)' : pct >= 50 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                    }}>
                      {pct}%
                    </span>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 'var(--space-7)', padding: 'var(--space-7)', borderRadius: 'var(--radius-sm)', background: 'var(--color-surface-muted)', fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', lineHeight: 1.7, border: '1px solid var(--color-border-muted)' }} data-reveal>
        <strong style={{ color: 'var(--color-text-secondary)' }}>Note:</strong> Weekly digests are currently in-app only. Email delivery is not yet implemented.
      </div>
    </div>
  );
}
