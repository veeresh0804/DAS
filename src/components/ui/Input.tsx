import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, style, ...props }, ref) => {
    return (
      <div style={{ width: '100%' }}>
        {label && (
          <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            {label}
          </label>
        )}
        <input
          ref={ref}
          style={{
            width: '100%',
            height: 48,
            padding: '0 var(--space-3)',
            borderRadius: 'var(--radius-input)',
            border: '3px solid var(--color-border-dark)',
            background: 'var(--color-surface-white)',
            color: 'var(--color-text-primary)',
            fontFamily: 'var(--font-family-primary)',
            fontSize: 'var(--font-size-md)',
            fontWeight: 400,
            outline: 'none',
            boxShadow: 'var(--shadow-sm)',
            transition: 'box-shadow var(--motion-instant) var(--ease-out), transform var(--motion-instant) var(--ease-out)',
            ...style,
          }}
          onFocus={(e) => {
            e.currentTarget.style.boxShadow = 'var(--shadow-1), var(--shadow-focus)';
            e.currentTarget.style.transform = 'translate(-1px, -1px)';
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
            e.currentTarget.style.transform = 'none';
            props.onBlur?.(e);
          }}
          {...props}
        />
        {error && (
          <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-danger)', fontWeight: 700 }}>
            {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
