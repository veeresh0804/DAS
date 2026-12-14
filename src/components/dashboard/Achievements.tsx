'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';

// placeholder locked tiles shown alongside earned badges (UI flavor only)
const lockedTiles = [
  { emoji: '🏅', label: 'First Blood' },
  { emoji: '⚡', label: 'Speedster' },
  { emoji: '🌟', label: '7-Day Streak' },
  { emoji: '👑', label: 'Topic Master' },
];

export default function Achievements({ badges }: { badges: string[] }) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <span className="icon-chip icon-chip--yellow" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>🏆</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Achievements
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-3)' }}>
          {badges.map((b, i) => (
            <Tile key={`earned-${i}`} emoji="🏆" label={b} earned />
          ))}
          {lockedTiles.slice(0, Math.max(4 - badges.length, 0)).map((t, i) => (
            <Tile key={`locked-${i}`} emoji={t.emoji} label={t.label} earned={false} />
          ))}
        </div>

        {badges.length === 0 && (
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-4) 0 0', textAlign: 'center', fontFamily: 'var(--font-family-primary)' }}>
            No badges earned yet. Keep solving to unlock these! 🚀
          </p>
        )}
      </div>
    </ScrollReveal>
  );
}

function Tile({ emoji, label, earned }: { emoji: string; label: string; earned: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-1)',
        padding: 'var(--space-3)',
        borderRadius: 'var(--radius-sm)',
        border: '3px solid var(--color-border-dark)',
        background: earned ? 'var(--tint-yellow)' : 'var(--color-surface-muted)',
        boxShadow: earned ? 'var(--shadow-sm)' : 'none',
        textAlign: 'center',
        opacity: earned ? 1 : 0.55,
      }}
    >
      <span style={{ fontSize: 26, filter: earned ? 'none' : 'grayscale(1)' }} aria-hidden>{earned ? emoji : '🔒'}</span>
      <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)', lineHeight: 1.2 }}>
        {label}
      </span>
    </div>
  );
}
