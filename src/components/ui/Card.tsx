import { ReactNode } from 'react';

type CardTone = 'accent' | 'yellow' | 'blue' | 'purple' | 'green';

interface CardProps {
  children: ReactNode;
  padding?: string | number;
  style?: React.CSSProperties;
  className?: string;
  accent?: boolean;
  tone?: CardTone;
  hover?: boolean;
}

export function Card({ children, padding = 'var(--space-4)', style, className = '', accent, tone, hover = true }: CardProps) {
  const toneClass = accent ? 'comic-card--accent' : tone ? `comic-card--${tone}` : '';
  return (
    <div
      className={`comic-card ${toneClass} ${hover ? '' : 'comic-card--static'} ${className}`}
      style={{ padding, ...style }}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 'var(--font-size-card)', fontWeight: 700, color: 'inherit', fontFamily: 'var(--font-family-display)' }}>{title}</h3>
        {subtitle && <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
