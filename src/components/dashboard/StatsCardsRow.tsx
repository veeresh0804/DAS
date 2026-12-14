'use client';

import ScrollReveal from '@/components/ui/ScrollReveal';
import { CountUp } from '@/components/ui/CountUp';

interface StatsCardsRowProps {
  totalSolved: number;
  verifiedSolved: number;
  manualSolved: number;
  currentStreak: number;
  longestStreak: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  lastSolved: string;
}

type Chip = 'red' | 'yellow' | 'blue' | 'purple' | 'green';

export default function StatsCardsRow(props: StatsCardsRowProps) {
  const cards: {
    label: string;
    value: number | string;
    sub: string;
    emoji: string;
    chip: Chip;
    color: string;
  }[] = [
    { label: 'Solved', value: props.totalSolved, sub: 'Total problems', emoji: '✅', chip: 'red', color: 'var(--color-accent-primary)' },
    { label: 'Verified', value: props.verifiedSolved, sub: 'Submission check', emoji: '🛡️', chip: 'green', color: 'var(--color-accent-green)' },
    { label: 'Manual', value: props.manualSolved, sub: 'Self marked', emoji: '✏️', chip: 'yellow', color: 'var(--color-accent-yellow)' },
    { label: 'Streak', value: `${props.currentStreak}d`, sub: `Longest ${props.longestStreak}d`, emoji: '🔥', chip: 'purple', color: 'var(--color-streak)' },
    { label: 'Difficulty', value: `${props.easyCount}E / ${props.mediumCount}M / ${props.hardCount}H`, sub: 'Easy · Medium · Hard', emoji: '🎯', chip: 'blue', color: 'var(--color-accent-blue)' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--space-5)', marginBottom: 'var(--space-7)' }}>
      {cards.map((card, i) => {
        const isNumber = typeof card.value === 'number';
        const isCompact = card.label === 'Difficulty';
        return (
          <ScrollReveal key={card.label} delay={i * 50}>
            <div className="comic-card" style={{ padding: 'var(--space-5)', height: '100%' }}>
              <span
                className={`icon-chip icon-chip--${card.chip}`}
                style={{ width: 44, height: 44, fontSize: 22, marginBottom: 'var(--space-3)' }}
                aria-hidden
              >
                {card.emoji}
              </span>
              <p
                style={{
                  margin: '0 0 var(--space-1)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 700,
                  color: 'var(--color-text-tertiary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontFamily: 'var(--font-family-primary)',
                }}
              >
                {card.label}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: isCompact ? 'var(--font-size-lg)' : 'var(--font-size-2xl)',
                  fontWeight: 700,
                  color: card.color,
                  fontFamily: 'var(--font-family-display)',
                  lineHeight: 1.15,
                }}
              >
                {isNumber ? <CountUp value={card.value as number} /> : card.value}
              </p>
              <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)' }}>{card.sub}</p>
            </div>
          </ScrollReveal>
        );
      })}
    </div>
  );
}
