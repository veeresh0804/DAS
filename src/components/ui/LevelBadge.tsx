'use client';

import { memo } from 'react';
import { getLevel, getLevelTitle } from '@/lib/storage';

export const LevelBadge = memo(function LevelBadge({ xp }: { xp: number }) {
  const { level, currentXp, nextXp, progress } = getLevel(xp);
  const title = getLevelTitle(level);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: '4px 10px',
        borderRadius: 'var(--radius-pill)',
        border: '2px solid var(--color-border-dark)',
        background: 'var(--tint-purple)',
        fontFamily: 'var(--font-family-primary)',
        fontWeight: 700,
        fontSize: 'var(--font-size-xs)',
      }}
      title={`${title} — ${currentXp.toLocaleString()} / ${nextXp.toLocaleString()} XP`}
    >
      <span
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          background: 'var(--color-accent-purple)',
          border: '2px solid var(--color-border-dark)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: 11,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {level}
      </span>
      <span style={{ color: 'var(--color-xp)', whiteSpace: 'nowrap' }}>{title}</span>
    </div>
  );
});
