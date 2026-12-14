'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';
import { Badge } from '@/components/ui/Badge';

const diffColors: Record<string, 'easy' | 'medium' | 'hard'> = {
  Easy: 'easy',
  Medium: 'medium',
  Hard: 'hard',
};

export default function RecentSolved({ items }: { items: { title: string; difficulty: string; date: string }[] }) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <span className="icon-chip icon-chip--green" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>✅</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Recently Solved
          </h3>
        </div>

        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-5) 0' }}>
            <div style={{ fontSize: 36, marginBottom: 'var(--space-2)' }} aria-hidden>🚀</div>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-secondary)', margin: 0, fontFamily: 'var(--font-family-display)', fontWeight: 700 }}>
              Start your coding journey!
            </p>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0', fontFamily: 'var(--font-family-primary)' }}>
              Solve your first problem to see it here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {items.map((item, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-3) var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'background var(--motion-fast) var(--ease-out)',
                  borderBottom: i < items.length - 1 ? '2px solid var(--color-border-default)' : 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-surface-muted)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span className="icon-chip icon-chip--green icon-chip--round" style={{ width: 28, height: 28, fontSize: 14 }} aria-hidden>✓</span>
                <span style={{ flex: 1, fontSize: 'var(--font-size-md)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)' }}>
                  {item.title}
                </span>
                <Badge variant={diffColors[item.difficulty] || 'default'}>
                  {item.difficulty}
                </Badge>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)' }}>
                  {item.date}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </ScrollReveal>
  );
}
