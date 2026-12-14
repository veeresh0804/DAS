'use client';

import { useEffect, useRef, useState } from 'react';

interface ProgressBarProps {
  value: number;
  max?: number;
  height?: number;
  color?: string;
  label?: string;
  showPercent?: boolean;
}

export function ProgressBar({ value, max = 100, height = 14, color, label, showPercent }: ProgressBarProps) {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const pct = Math.min((value / max) * 100, 100);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          requestAnimationFrame(() => setWidth(pct));
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [pct]);

  return (
    <div ref={ref} style={{ width: '100%' }}>
      {(label || showPercent) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
          {label && <span style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>}
          {showPercent && <span style={{ color: 'var(--color-text-primary)' }}>{Math.round(pct)}%</span>}
        </div>
      )}
      <div
        className="comic-progress"
        style={{ height }}
      >
        <div
          className="comic-progress__fill"
          style={{
            width: `${width}%`,
            background: color || 'var(--color-accent-gradient)',
          }}
        />
      </div>
    </div>
  );
}
