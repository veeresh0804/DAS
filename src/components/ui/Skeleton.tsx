export function Skeleton({ height, width, borderRadius }: { height?: string | number; width?: string | number; borderRadius?: string }) {
  return (
    <div
      className="skeleton"
      style={{
        height: height ?? 20,
        width: width ?? '100%',
        borderRadius: borderRadius ?? 'var(--radius-card)',
        minHeight: 20,
      }}
    />
  );
}

export function SkeletonCard({ height }: { height?: string | number }) {
  return (
    <div className="skeleton" style={{ padding: 'var(--space-5)', height, minHeight: 120 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <Skeleton height={24} width="40%" />
        <Skeleton height={16} width="80%" />
        <Skeleton height={14} width="60%" />
      </div>
    </div>
  );
}

export function SkeletonRow({ count = 3 }: { count?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={48} />
      ))}
    </div>
  );
}
