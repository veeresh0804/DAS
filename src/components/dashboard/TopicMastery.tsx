'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TopicMasteryItem } from '@/lib/types';

export default function TopicMastery({ items }: { items: TopicMasteryItem[] }) {
  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <span className="icon-chip icon-chip--purple" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>🧠</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Topic Mastery
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {items.map((item, i) => {
            const color =
              item.percentage >= 70 ? 'var(--color-success)' :
              item.percentage >= 40 ? 'var(--color-warning)' : 'var(--color-danger)';
            return (
              <ScrollReveal key={item.topicId} delay={i * 50}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)', gap: 'var(--space-3)' }}>
                    <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)' }}>
                      {item.topicName}
                    </span>
                    <span style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-tertiary)',
                      fontFamily: 'var(--font-family-primary)',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}>
                      {item.solved}/{item.total}
                      <span style={{ color, marginLeft: 'var(--space-2)' }}>
                        ({item.percentage}%)
                      </span>
                    </span>
                  </div>
                  <ProgressBar
                    value={item.solved}
                    max={item.total}
                    height={10}
                    color={color}
                  />
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </ScrollReveal>
  );
}
