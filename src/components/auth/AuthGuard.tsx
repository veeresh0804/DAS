'use client';

import { useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';

export default function AuthGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="comic-card comic-card--static" style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
          <div className="animate-float" style={{ width: 64, height: 64, borderRadius: 'var(--radius-md)', background: 'var(--color-accent-primary)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
            <span style={{ width: 26, height: 26, border: '4px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
          </div>
          <p style={{ color: 'var(--color-text-primary)', fontSize: 'var(--font-size-lg)', fontFamily: 'var(--font-family-display)', fontWeight: 700 }}>Loading your quest…</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
