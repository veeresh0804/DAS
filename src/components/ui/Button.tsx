import { ReactNode, ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'yellow' | 'blue' | 'green';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading,
  fullWidth,
  style,
  disabled,
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary: 'comic-btn--primary',
    secondary: 'comic-btn--secondary',
    ghost: 'comic-btn--ghost',
    danger: 'comic-btn--primary',
    yellow: 'comic-btn--yellow',
    blue: 'comic-btn--blue',
    green: 'comic-btn--green',
  };

  const sizes: Record<string, React.CSSProperties> = {
    sm: { minHeight: 36, fontSize: 'var(--font-size-sm)', padding: '0 var(--space-3)' },
    md: { minHeight: 44, fontSize: 'var(--font-size-md)', padding: '0 var(--space-4)' },
    lg: { minHeight: 54, fontSize: 'var(--font-size-lg)', padding: '0 var(--space-5)' },
  };

  return (
    <button
      disabled={disabled || loading}
      className={`comic-btn ${variants[variant]}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-2)',
        width: fullWidth ? '100%' : undefined,
        ...sizes[size],
        ...style,
      }}
      {...props}
    >
      {loading ? (
        <span
          style={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            border: '2.5px solid currentColor',
            borderTopColor: 'transparent',
            animation: 'spin 0.6s linear infinite',
            display: 'inline-block',
          }}
        />
      ) : (
        children
      )}
    </button>
  );
}