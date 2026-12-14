'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';

export default function WeeklySummary({
  solvedCount,
  accuracy,
  consistency,
}: {
  solvedCount: number;
  accuracy: number;
  consistency: number;
}) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <span className="icon-chip icon-chip--green" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>📈</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Weekly Summary
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <MetricRow emoji="✅" chip="green" label="Solved" value={`+${solvedCount}`} color="var(--color-success)" />
          <MetricRow emoji="🎯" chip="blue" label="Accuracy" value={`${accuracy}%`} color="var(--color-accent-blue)" />
          <MetricRow emoji="🔥" chip="yellow" label="Consistency" value={`${consistency}%`} color="var(--color-warning)" />
        </div>
      </div>
    </ScrollReveal>
  );
}

function MetricRow({ emoji, chip, label, value, color }: { emoji: string; chip: string; label: string; value: string; color: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 'var(--space-3)',
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--color-surface-muted)',
        border: '3px solid var(--color-border-dark)',
        boxShadow: 'var(--shadow-sm)',
        fontFamily: 'var(--font-family-primary)',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span className={`icon-chip icon-chip--${chip}`} style={{ width: 28, height: 28, fontSize: 14 }} aria-hidden>{emoji}</span>
        <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 700 }}>{label}</span>
      </span>
      <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color, fontFamily: 'var(--font-family-display)' }}>{value}</span>
    </div>
  );
}
