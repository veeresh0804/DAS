import { ReactNode } from 'react';

type BadgeVariant =
  | 'default' | 'success' | 'warning' | 'danger' | 'accent' | 'info'
  | 'easy' | 'medium' | 'hard'
  | 'xp' | 'streak' | 'solved' | 'review' | 'locked';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  style?: React.CSSProperties;
}

// map legacy + new variants onto the comic-badge modifier classes
const classMap: Record<BadgeVariant, string> = {
  default: 'comic-badge--locked',
  success: 'comic-badge--solved',
  warning: 'comic-badge--medium',
  danger: 'comic-badge--hard',
  accent: 'comic-badge--hard',
  info: 'comic-badge--review',
  easy: 'comic-badge--easy',
  medium: 'comic-badge--medium',
  hard: 'comic-badge--hard',
  xp: 'comic-badge--xp',
  streak: 'comic-badge--streak',
  solved: 'comic-badge--solved',
  review: 'comic-badge--review',
  locked: 'comic-badge--locked',
};

export function Badge({ children, variant = 'default', style }: BadgeProps) {
  return (
    <span className={`comic-badge ${classMap[variant] || 'comic-badge--locked'}`} style={style}>
      {children}
    </span>
  );
}
