'use client';

import { useState } from 'react';

interface ConfidenceStarsProps {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  disabled?: boolean;
}

export default function ConfidenceStars({ value, onChange, size = 22, disabled }: ConfidenceStarsProps) {
  const [hoverIdx, setHoverIdx] = useState(0);
  const interactive = !!onChange && !disabled;

  return (
    <div style={{ display: 'flex', gap: 4 }} role={interactive ? 'radiogroup' : undefined} aria-label="Confidence">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = interactive ? n <= Math.max(value, hoverIdx) : n <= value;
        return (
          <button
            key={n}
            type="button"
            disabled={!interactive}
            aria-label={`Set confidence ${n} of 5`}
            onMouseEnter={() => interactive && setHoverIdx(n)}
            onMouseLeave={() => interactive && setHoverIdx(0)}
            onClick={() => interactive && onChange?.(n === value ? 0 : n)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: interactive ? 'pointer' : 'default',
              lineHeight: 0,
            }}
          >
            <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                fill={filled ? 'var(--color-accent-yellow)' : 'var(--color-surface-muted)'}
                stroke="var(--color-border-dark)"
                strokeWidth="2"
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
